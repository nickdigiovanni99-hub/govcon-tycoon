// Seats, labor categories and the staffing matrix.
//
// Every contract and opportunity breaks its labor mix (lcats: function and FTE) into seats. Each seat has a labor
// category (LCAT) picked deterministically from the contract's id and size, the contract's clearance level and
// where the work happens. People are matched to seats by what their resume shows (function, years, degree,
// certifications), their clearance, where they live and whether they are free. Match scores and gaps feed the
// Staffing app; an under-qualified person in a seat costs a little CPARS.
import { G, log, money } from './ctx';
import { post } from '../core/ledger';
import type { Contract, Opp, Person } from '../core/state';
import type { FnId } from '../config/content';
import { FUNCTIONS } from '../config/content';
import { LCATS, LCAT_BY, lcatsFor, CLR_NAME, CLR_TO_STR, EDU_NAME, clrRank, eduRank, type ClrLvl, type Edu, type Env, type Lcat } from '../config/lcats';
import { contractReq, oppReq, effLevel, secOf, workCity, hs32, clrStatus } from './clearance';
import { altOf, staffChanged, staffVersion, titleOf, coverage } from './derived';
import { netProfile } from './network';
import { cityOf } from '../config/cities';
import { hasSpace, fclGranted } from './fcl';
import { openReq, marketPay, setAssign } from './people';
import { fitLevel } from '../config/positions';

// ---------- people: what the resume shows ----------
export interface Quals { years: number; edu: Edu; degree: string; school: string; certs: string[]; loc: string; metro: string }
const METRO: Record<string, string> = { 'Arlington, VA': 'dc', 'Washington, DC': 'dc', 'Reston, VA': 'dc', 'Bethesda, MD': 'dc', 'Alexandria, VA': 'dc', 'Columbia, MD': 'dc', 'Huntsville, AL': 'hsv', 'San Diego, CA': 'sd', 'Colorado Springs, CO': 'cos', 'Tampa, FL': 'tpa', 'San Antonio, TX': 'sat', 'Dayton, OH': 'day', Remote: 'remote' };
export const metroName = (m: string) => m === 'remote' ? 'Remote' : m === 'dc' ? 'Washington area' : (cityOf(m)?.id === m ? cityOf(m).name : ({ cos: 'Colorado Springs', tpa: 'Tampa', sat: 'San Antonio', day: 'Dayton', hsv: 'Huntsville', sd: 'San Diego' } as Record<string, string>)[m] || m);
const eduOf = (deg: string): Edu => /^(M\.|MBA|J\.D)/.test(deg) ? 'ms' : /^B\./.test(deg) ? 'ba' : 'hs';
let qDay = -1, qCache = new Map<string, Quals>();
/** A person's resume facts, from their professional network profile (so the two always agree). Cached per day. */
export function qualsOf(e: Person): Quals {
  const S = G.S; if (qDay !== S.day) { qDay = S.day; qCache = new Map(); }
  let q = qCache.get(e.id); if (q) return q;
  const p = netProfile('p:' + e.id);
  q = p ? { years: p.years, edu: eduOf(p.degree), degree: p.degree, school: p.school, certs: p.certs, loc: p.loc, metro: METRO[p.loc] || 'dc' }
    : { years: 0, edu: 'hs', degree: '', school: '', certs: [], loc: 'Washington, DC', metro: 'dc' };
  qCache.set(e.id, q); return q;
}
export function qualsChanged() { qDay = -1; }

/** Does this person meet the labor category? Gaps say what is missing. */
export function qualify(e: Person, l: Lcat): { ok: boolean; gaps: string[]; lieu?: boolean } {
  const q = qualsOf(e), gaps: string[] = []; let lieu = false;
  if (e.fn !== l.fn) { if (altOf(e) === l.fn && l.grade <= 2) gaps.push(`Second skill only (${FUNCTIONS[l.fn].name.toLowerCase()})`); else return { ok: false, gaps: [`Works in ${FUNCTIONS[e.fn].name.toLowerCase()}, not ${FUNCTIONS[l.fn].name.toLowerCase()}`] }; }
  if (q.years < l.years) gaps.push(`Needs ${l.years} years; has ${q.years}`);
  if (eduRank(q.edu) < eduRank(l.edu)) { if (q.years >= l.years + 4) lieu = true; else gaps.push(`Needs a ${l.edu === 'ms' ? "master's" : "bachelor's"} degree, or ${l.years + 4} years in lieu`); }
  if (l.certs.length && !l.certs.some(c => q.certs.includes(c))) gaps.push(`Needs ${l.certs.join(' or ')}`);
  return { ok: !gaps.length || (gaps.length === 1 && gaps[0].startsWith('Second skill')), gaps, lieu };
}
/** The labor categories someone qualifies for, highest grade first. */
export function lcatsQualified(e: Person): Lcat[] { const alt = altOf(e); return LCATS.filter(l => (l.fn === e.fn || l.fn === alt) && qualify(e, l).ok).sort((a, b) => b.grade - a.grade || (a.fn === e.fn ? -1 : 1)); }
/** The next labor category up in their own function they do not meet yet, and what is missing. */
export function nextLcat(e: Person): { l: Lcat; gaps: string[] } | null {
  const have = lcatsQualified(e).filter(l => l.fn === e.fn), top = have.length ? have[0].grade : 0;
  const n = lcatsFor(e.fn).filter(l => l.grade > top && clrRank(l.clr) === 0).sort((a, b) => a.grade - b.grade || a.years - b.years)[0];
  return n ? { l: n, gaps: qualify(e, n).gaps } : null;
}

// ---------- seats ----------
export interface Seat { i: number; fn: FnId; lcat: Lcat; share: number; clr: ClrLvl; env: Env; city: string }
const seatCache = new Map<string, { k: string; seats: Seat[] }>();
const GRADE_W: Record<string, number[]> = { micro: [0.5, 0.5, 0, 0], sub: [0.35, 0.55, 0.1, 0], sb: [0.25, 0.55, 0.2, 0], socio: [0.25, 0.55, 0.2, 0], fo: [0.15, 0.5, 0.3, 0.05], to: [0.15, 0.5, 0.3, 0.05] };
function pickLcat(fn: FnId, id: string, i: number, tier: string, clr: ClrLvl, total: number, firstOfFn: boolean): Lcat {
  const pool = lcatsFor(fn).filter(l => clrRank(l.clr) <= clrRank(clr));
  if (!pool.length) return { id: 'gen.' + fn, name: FUNCTIONS[fn].noun, fn, grade: 2, years: 2, edu: 'hs', certs: [], clr: 'none', what: '' };
  if (fn === 'pm' && firstOfFn && total >= 4) return LCAT_BY.pm3;
  const w = GRADE_W[tier] || GRADE_W.sb, u = hs32(id + ':' + i, 31) / 4294967296; let g = 1, t = 0;
  for (let k = 0; k < 4; k++) { t += w[k]; if (u < t) { g = k + 1; break; } }
  let at = pool.filter(l => l.grade === g); while (!at.length && g > 1) at = pool.filter(l => l.grade === --g);
  if (!at.length) at = pool;
  return at[hs32(id + ':' + i, 32) % at.length];
}
/** A contract's or opportunity's seats, one per whole FTE (the last one of a category may be part-time). */
export function seatsOf(x: Contract | Opp): Seat[] {
  const isOpp = 'stage' in x, r = isOpp ? oppReq(x as Opp) : contractReq(x as Contract), k = x.lcats.map(l => l.fn + l.n).join(',') + r.clr + r.env;
  const hit = seatCache.get(x.id); if (hit && hit.k === k) return hit.seats;
  const total = x.lcats.reduce((a, l) => a + l.n, 0), city = workCity((x as any).office || x.agency), seats: Seat[] = [];
  for (const l of x.lcats) { let left = l.n, first = true; while (left > 0.001) { const share = Math.min(1, left), i = seats.length; const lc = pickLcat(l.fn, x.id, i, x.tier, r.clr, total, first); seats.push({ i, fn: l.fn, lcat: lc, share, clr: clrRank(lc.clr) > clrRank(r.clr) ? lc.clr : r.clr, env: r.env, city }); left -= share; first = false; } }
  seatCache.set(x.id, { k, seats }); if (seatCache.size > 600) seatCache.clear();
  return seats;
}

// ---------- fit ----------
export interface Fit { score: number; gaps: string[]; ok: boolean; why: string; qual: boolean; clrOk: boolean }
/** How well a person fits a seat, 0 to 100, with gaps; ok says whether a one-click assign is allowed. */
export function seatFit(e: Person, s: Seat, cid?: string): Fit {
  const S = G.S, gaps: string[] = []; let score = 0;
  const fnOk = e.fn === s.fn, alt = altOf(e) === s.fn;
  score += fnOk ? 30 : alt ? 18 : 0; if (!fnOk && !alt) gaps.push(`Works in ${FUNCTIONS[e.fn].name.toLowerCase()}`);
  const q = fnOk || alt ? qualify(e, s.lcat) : { ok: false, gaps: [] as string[] };
  if (fnOk || alt) { const g = q.gaps.filter(x => !x.startsWith('Second skill')); score += Math.max(0, 30 - g.length * 11); gaps.push(...g); }
  const el = effLevel(e), sec = secOf(e), clrOk = clrRank(el) >= clrRank(s.clr);
  if (clrOk) score += 25;
  else if (sec.p && clrRank(sec.p.t) >= clrRank(s.clr)) { score += 10; gaps.push(`${CLR_NAME[sec.p.t]} in process`); }
  else gaps.push(`Needs ${CLR_NAME[s.clr]}; ${el === 'none' ? (clrStatus(e) === 'lapsed' ? 'clearance lapsed' : 'holds none') : 'holds ' + CLR_NAME[el]}`);
  if (s.env === 'remote') score += 10;
  else { const m = qualsOf(e).metro; if (m === s.city || (s.env === 'office' && e.mode !== 'remote')) score += 10; else { score += m === 'remote' ? 0 : 3; gaps.push(m === 'remote' ? `Works remote; the work is on site in ${metroName(s.city)}` : `Lives in ${metroName(m)}; the work is in ${metroName(s.city)}`); } }
  const here = cid && (e.assign === 'c:' + cid || (e as any).split === cid);
  if (here || e.assign === 'bench') score += 5;
  else if (e.assign.startsWith('c:')) { const c = S.contracts.find(k => 'c:' + k.id === e.assign); gaps.push(`On ${c ? c.title : 'another contract'}`); }
  else { score += 2; gaps.push('On a corporate team'); }
  const why = !fnOk && !alt ? `${e.name.split(' ')[0]} does not work in ${FUNCTIONS[s.fn].name.toLowerCase()}.` : !clrOk ? `This seat needs ${CLR_NAME[s.clr]}. ${e.name.split(' ')[0]} ${el === 'none' ? 'has no active clearance' : 'holds ' + CLR_NAME[el]}${sec.p ? ` (${CLR_NAME[sec.p.t]} in process)` : ''}.` : '';
  return { score: Math.round(score), gaps, ok: !why, why, qual: q.ok && (fnOk || alt), clrOk };
}

/** Who sits in which seat on a contract: greedy best fit, people on the contract only. Cached per day and staffing change. */
const matchCache = new Map<string, { k: string; v: { seat: Seat; e: Person | null; fit: Fit | null }[] }>();
export function seatMatch(c: Contract) {
  const S = G.S, k = `${S.day}|${staffVersion()}|${S.employees.length}|${c.lcats.map(l => l.n).join(',')}`, hit = matchCache.get(c.id); if (hit && hit.k === k) return hit.v;
  const staff = coverage(c).staff as Person[], seats = seatsOf(c), used = new Set<string>(), out: { seat: Seat; e: Person | null; fit: Fit | null }[] = [];
  for (const s of seats.slice().sort((a, b) => b.lcat.grade - a.lcat.grade)) {
    let best: Person | null = null, bf: Fit | null = null;
    for (const e of staff) { if (used.has(e.id)) continue; const f = seatFit(e, s, c.id); const v = f.score + (e.fn === s.fn ? 40 : 0); if (!bf || v > bf.score + (best!.fn === s.fn ? 40 : 0)) { best = e; bf = f; } }
    if (best) used.add(best.id); out.push({ seat: s, e: best, fit: bf });
  }
  out.sort((a, b) => a.seat.i - b.seat.i);
  matchCache.set(c.id, { k, v: out }); if (matchCache.size > 600) matchCache.clear();
  return out;
}

/** CPARS lines: people below their seat's labor category, and classified work at an office with no secure space. */
export function secCparsLines(c: Contract): [string, number][] {
  const out: [string, number][] = [], m = seatMatch(c).filter(x => x.e), under = m.filter(x => x.fit && !x.fit.qual && x.e!.fn === x.seat.fn).length;
  if (m.length && under) out.push([`Staff below their labor category (${under} of ${m.length} seats)`, -Math.round(0.25 * under / m.length * 100) / 100]);
  const r = contractReq(c);
  if (r.env === 'office' && clrRank(r.clr) >= clrRank('s') && !hasSpace(r.clr)) out.push([`No ${r.clr === 'sci' ? 'SCIF' : 'closed area'} at your office for the classified work`, -0.4]);
  if (r.fcl && !fclGranted()) out.push(['No facility clearance for classified work at your office', -0.3]);
  return out;
}

// ---------- the matrix ----------
export interface MFilter { lcat?: string; clr?: string; cert?: string; loc?: string; avail?: string; q?: string }
/** Everyone against one seat, best first, after filters. */
export function matrixFor(s: Seat, cid: string | undefined, f: MFilter = {}) {
  const S = G.S, lc = f.lcat ? LCAT_BY[f.lcat] : null, q = (f.q || '').toLowerCase();
  const out: { e: Person; fit: Fit }[] = [];
  for (const e of S.employees) {
    if (f.avail === 'bench' && e.assign !== 'bench') continue;
    if (f.avail === 'contract' && !e.assign.startsWith('c:')) continue;
    if (f.avail === 'free' && !(e.assign === 'bench' || (cid && e.assign === 'c:' + cid))) continue;
    if (f.clr && clrRank(effLevel(e)) < clrRank(f.clr)) continue;
    if (lc && !qualify(e, lc).ok) continue;
    if (f.cert && !qualsOf(e).certs.includes(f.cert)) continue;
    if (f.loc && qualsOf(e).metro !== f.loc) continue;
    if (q && !(e.name.toLowerCase().includes(q) || titleOf(e).toLowerCase().includes(q))) continue;
    out.push({ e, fit: seatFit(e, s, cid) });
  }
  return out.sort((a, b) => b.fit.score - a.fit.score || b.e.skill - a.e.skill);
}
/** For bidding: which seats you could fill today from the bench (or people already on it), and which need a hire. */
export function fillPlan(x: Contract | Opp) {
  const S = G.S, isC = !('stage' in x), seats = seatsOf(x), used = new Set<string>();
  if (isC) for (const m of seatMatch(x as Contract)) if (m.e && m.fit?.clrOk) used.add('seat' + m.seat.i);
  const pool = S.employees.filter(e => e.assign === 'bench'), taken = new Set<string>();
  return seats.map(s => {
    if (used.has('seat' + s.i)) { const m = seatMatch(x as Contract).find(k => k.seat.i === s.i)!; return { seat: s, e: m.e, fit: m.fit, now: true, held: true }; }
    let best: Person | null = null, bf: Fit | null = null;
    for (const e of pool) { if (taken.has(e.id)) continue; const f = seatFit(e, s); if (f.ok && (!bf || f.score > bf.score)) { best = e; bf = f; } }
    if (best && bf!.score >= 60) { taken.add(best.id); return { seat: s, e: best, fit: bf, now: true, held: false }; }
    return { seat: s, e: null as Person | null, fit: null as Fit | null, now: false, held: false };
  });
}

/** One-click assign from the matrix: only where the person can legally and sensibly sit in the seat. */
export function assignToSeat(eid: string, cid: string, seatI: number): string {
  const S = G.S, e = S.employees.find(x => x.id === eid), c = S.contracts.find(x => x.id === cid && !x.terminated);
  if (!e) return 'They no longer work here.'; if (!c) return 'That contract has ended.';
  if (e.assign === 'c:' + cid) return `${e.name} is already on ${c.title}.`;
  const s = seatsOf(c)[seatI] || seatsOf(c)[0]; if (!s) return 'No seats on that contract.';
  const f = seatFit(e, s, cid); if (!f.ok) return f.why;
  setAssign(e.id, 'c:' + c.id); staffChanged();
  log(`You put ${e.name} on ${c.title} as ${s.lcat.name}.${f.qual ? '' : ' They are below that labor category; expect a slightly lower CPARS until someone qualified takes the seat.'}`);
  return '';
}
const LEVEL_FOR_GRADE = ['', 'junior', 'mid', 'senior', 'manager'];
/** Open a requisition shaped like the seat: its function, a level that fits its grade, its clearance and its location. */
export function reqForSeat(kind: 'c' | 'o', id: string, seatI: number): string {
  const S = G.S, x = kind === 'c' ? S.contracts.find(c => c.id === id) : (S.opps.find(o => o.id === id) || S.props.find(p => p.opp.id === id)?.opp);
  if (!x) return 'It is gone.';
  const s = seatsOf(x)[seatI]; if (!s) return 'No such seat.';
  const level = fitLevel(s.fn, LEVEL_FOR_GRADE[s.lcat.grade] || 'mid'), clearance = CLR_TO_STR[s.clr];
  const prop = kind === 'o' ? S.props.find(p => p.opp.id === id) : null;
  const r = openReq({ fn: s.fn, level, clearance, mode: s.env === 'remote' ? 'remote' : 'hybrid', salary: marketPay(s.fn, level, clearance), posting: 'boards', ...(kind === 'c' ? { forC: id } : prop ? { forP: prop.id } : {}) });
  return r ? '' : 'Could not open that requisition.';
}
export { EDU_NAME };

// ---------- certifications the company pays for ----------
export const CERT_COST = 3500, CERT_DAYS = 45;
/** Certifications this person could study for: the ones their own labor categories ask for that they lack. */
export function certOptions(e: Person): string[] {
  const have = qualsOf(e).certs, out = new Set<string>();
  for (const l of lcatsFor(e.fn)) for (const c of l.certs) if (!have.includes(c)) out.add(c);
  return [...out];
}
/** Pay for a certification: the course and exam fee now, the credential in about six weeks. */
export function sponsorCert(eid: string, name: string): string {
  const S = G.S, e: any = S.employees.find(x => x.id === eid); if (!e) return 'They no longer work here.';
  if (e.certT) return `${e.name} is already studying for the ${e.certT.name}.`;
  if (!certOptions(e).includes(name)) return 'Not a certification for their work.';
  if (S.cash < CERT_COST) return `The course and exam cost ${money(CERT_COST)}.`;
  post(S, { d: S.day, a: 'training', pl: -CERT_COST, cash: -CERT_COST, m: `Certification: ${e.name}, ${name}` });
  e.certT = { name, done: S.day + CERT_DAYS }; e.morale = Math.min(100, e.morale + 3);
  log(`${e.name} started studying for the ${name}. Exam in about ${CERT_DAYS} days.`); return '';
}

