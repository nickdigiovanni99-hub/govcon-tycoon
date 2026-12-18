// Mail, weekly reports and staff deliverables.
// - Every weekday each person's day is recorded: billed on a contract, worked their corporate role, sat on the
//   bench, or had nothing assigned. Work the sim attributes to a person (proposal progress, leads, hires, issues)
//   lands in the same per-person tally. On Friday the week is closed into a compact record per person.
// - Direct reports mail you their report; everyone else's is filed under Weekly reports and rolled up by their manager.
// - Corporate functions send deliverables on a cadence (pipeline deck, HR pack, contracts sheet, monthly close,
//   program status, hiring funnel). Each is a snapshot of numbers taken from game state at send time.
// - Customers and partners send attachments (kudos, CPARS notices, signed mods, teaming agreements) that wait to
//   be filed, unless an office administrator files them for you.
import { appBoost } from './apps';
import { G, money, moneyShort, dateLabel, isWeekend, gameDate } from './ctx';
import { BALANCE as B, LEVELS } from '../config/balance';
import { FUNCTIONS, WORKSTREAMS, FIRST, LAST, type WsId } from '../config/content';
import { fileDoc, provide, docById, folderPath, type Doc, type FolderDef } from './docs';
import { titleOf, isCOO, coverage, wsShare, wsPeople, areasOf, staffVersion, pastPerfCount } from './derived';
import { roleOf, working } from './roles';
import { buyer, rel, winChance } from './opps';
import { isStopped, cevents } from './delivery';
import { profileOf } from './partners';
import { pnl } from '../core/ledger';
import { leadPerson } from './leads';
import { CHORES } from './backoffice';
import { hiringBandwidth, hiringLoad, exitReasons } from './people';
import { fudgeWeek, fudgeRec, weeklyExecs, xt, FUDGE_NAME } from './execs';
import type { Person, Contract } from '../core/state';
/** File names for a contract's documents: add the customer when another contract has the same title, so Recent files stay unambiguous. */
function cdocName(c: any) { const dup = (G.S.contracts || []).some((x: any) => x.id !== c.id && x.title === c.title); const b = dup && c.office ? buyer(c.office) : null; return b ? `${c.title} (${b.short || b.name})` : c.title; }

const CPARS = ['', 'Unsatisfactory', 'Marginal', 'Satisfactory', 'Very Good', 'Exceptional'];
const LV = LEVELS.map(l => l.id);
export const lvi = (e: Person) => LV.indexOf(e.level);
const rank = (e: Person) => lvi(e) * 10 + e.skill;
/** How much detail a sender puts in: 0 junior, 1 mid, 2 senior and up. By level only, never by hidden talent. */
const depth = (e: Person) => lvi(e) < 2 ? 0 : lvi(e) < 3 ? 1 : 2;
export function h01(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; }
const days = (n: number) => `${n} day${n === 1 ? '' : 's'}`;
const plural = (n: number, w: string) => `${n} ${n === 1 ? w : w === 'person' ? 'people' : w + 's'}`;
const wkEnd = (d: number) => dateLabel(d, { month: 'short', day: 'numeric' });

// ---------- who reports to whom ----------
// The most senior person on each team leads it and everyone else on the team reports to them. A team's lead reports
// to the nearest executive (director and up) whose remit covers that team and who outranks them: a CFO over
// finance, a Chief People Officer over HR and recruiting, growth executives over capture and proposals, delivery
// and technology executives over contracts, and the COO over every contract and the back office. C-level
// executives, and any lead with no executive above them, report to you.
interface Org { k: string; groups: Map<string, Person[]>; lead: Map<string, Person>; mgr: Map<string, string> }
let orgC: Org | null = null;
const OPS = new Set(['contracts', 'finance', 'hr', 'recruit', 'ops']);
const TECH_FNS: Record<string, string[]> = { 'd.techx': ['swe', 'data'], 'd.cyberx': ['cyber'], 'd.itx': ['itops'], 'd.aix': ['data', 'swe'] };
/** The teams an executive oversees. */
function remit(e: Person, cfns: Map<string, Set<string>>): ((a: string) => boolean) | null {
  if (lvi(e) < 5) return null;
  if (isCOO(e)) return a => a.startsWith('c:') || a === 'bench' || OPS.has(a);
  const r = roleOf(e).id, ctr = (fns?: string[]) => (a: string) => a.startsWith('c:') && (!fns || [...(cfns.get(a) || [])].some(f => fns.includes(f)));
  if (r === 'd.svp' || (r === 'd.exec' && (e.fn === 'pm' || e.fn === 'ba'))) return a => ctr()(a) || a === 'bench';
  if (r === 'd.exec') return ctr([e.fn]);
  if (TECH_FNS[r]) return ctr(TECH_FNS[r]);
  const W: Record<string, string[]> = { 'f.cfo': ['finance'], 'f.lead': ['finance'], 'h.cpo': ['hr', 'recruit'], 'h.lead': ['hr'], 'r.lead': ['recruit'], 'k.svp': ['contracts'], 'k.mgr': ['contracts'], 'l.gc': ['contracts'], 'l.counsel': ['contracts'],
    'c.svp': ['bd', 'prop'], 'c.cro': ['bd', 'prop'], 'c.dir': ['bd'], 'c.cso': ['bd'], 'c.strat': ['bd'], 'p.svp': ['prop', 'bd'], 'p.dir': ['prop'], 'm.cmo': ['bd'], 'm.lead': ['bd'], 'a.fac': ['ops'], 'a.cos': ['ops'], 's.fso': ['ops'] };
  const ws = W[r]; return ws ? (a => ws.includes(a)) : null;
}
export function org(): Org {
  const S = G.S, k = `${S.day}|${staffVersion()}|${S.employees.length}`;
  if (orgC && orgC.k === k) return orgC;
  const groups = new Map<string, Person[]>(), lead = new Map<string, Person>(), mgr = new Map<string, string>();
  for (const e of S.employees) { let g = groups.get(e.assign); if (!g) groups.set(e.assign, g = []); g.push(e); }
  const coo = S.employees.filter(e => isCOO(e) && !e.assign.startsWith('c:')).sort((a, b) => rank(b) - rank(a))[0];
  for (const [a, g] of groups) {
    g.sort((x, y) => rank(y) - rank(x));
    // on a contract, the program manager runs the team unless someone sits two levels above them
    if (a.startsWith('c:')) { const pm = g.find(e => e.fn === 'pm'); if (pm && pm !== g[0] && lvi(pm) >= lvi(g[0]) - 1) { g.splice(g.indexOf(pm), 1); g.unshift(pm); } }
    if (a !== 'bench' && g.length > 1) lead.set(a, g[0]);
  }
  const hr = lead.get('hr') || groups.get('hr')?.[0];
  const cfns = new Map<string, Set<string>>(); for (const c of S.contracts) cfns.set('c:' + c.id, new Set(c.lcats.map(l => l.fn)));
  const execs: [Person, (a: string) => boolean][] = [];
  for (const e of S.employees) { if (e.assign.startsWith('c:')) continue; const f = remit(e, cfns); if (f) execs.push([e, f]); }
  execs.sort((x, y) => rank(x[0]) - rank(y[0]));
  /** The nearest executive above this person whose remit covers team a. */
  const boss = (a: string, h: Person) => { if (h.level === 'c') return ''; const rh = rank(h); for (const [x, f] of execs) if (x !== h && rank(x) > rh && f(a)) return x.id; return ''; };
  for (const [a, g] of groups) {
    const l = lead.get(a);
    const old = a === 'bench' ? (hr ? hr.id : coo ? coo.id : '') : coo && (a.startsWith('c:') || OPS.has(a)) ? coo.id : '';
    if (l) { const b = boss(a, l) || (old !== l.id && l !== coo && l.level !== 'c' ? old : ''); for (const e of g) mgr.set(e.id, e === l ? b : l.id); }
    else for (const e of g) { const b = boss(a, e) || (old !== e.id && e !== coo && e.level !== 'c' ? old : ''); mgr.set(e.id, b); }
  }
  return (orgC = { k, groups, lead, mgr });
}
/** The id of this person's manager, or '' when they report to you. */
export const managerOf = (e: Person) => org().mgr.get(e.id) || '';
export const directReports = () => G.S.employees.filter(e => !managerOf(e));

// ---------- this week's tallies ----------
type Rec = Record<string, number | string>;
/** Per-person tallies for the week in progress. personTally() in leads.ts writes here too. */
export function wt(): Record<string, Rec> { const S = G.S as any; return (S.wt ||= {}); }
export function pt(eid: string, key: string, n = 1) { const w = wt(), r = (w[eid] ||= {}); r[key] = ((r[key] as number) || 0) + n; }
function wc(cid: string): Record<string, number> { const S = G.S as any; return ((S.wtc ||= {})[cid] ||= {}); }
interface Week { d: number; g: Record<string, { l?: string; m?: string; q: [Rec, string][] }>; c: Record<string, any>; t: Record<string, Record<string, number>>; co: Record<string, number> }
interface WR { w: Week[]; old: Record<string, number>[] }
export function weeklyStore(): WR { const S = G.S as any; return (S.wr ||= { w: [], old: [] }); }
const FULL_WEEKS = 8, OLD_WEEKS = 208;

/** Customer events on a contract since the last look: a new CPARS rating, a signed modification, a complaint. */
function watchContracts() {
  const S = G.S as any, day = S.day;
  for (const ev of cevents() as any[]) if (!ev.wr) { ev.wr = 1; if (ev.kind === 'escalation') wc(ev.cid).comp = (wc(ev.cid).comp || 0) + 1; }
  for (const c of S.contracts as (Contract & any)[]) {
    if (c.rn == null) { c.rn = c.cpars.length; c.a0 = c.annual; continue; }
    const off = c.office || c.agency;
    if (c.annual > c.a0 + 1) {
      const add = Math.round(c.annual - c.a0); c.mn = (c.mn || 0) + 1; wc(c.id).mod = (wc(c.id).mod || 0) + add;
      outside('o:' + off, { k: 'mod', c: c.id, ct: c.title }, { n: `${c.title}, modification P${String(c.mn).padStart(5, '0')} (signed).pdf`, k: 'pdf', f: 'ctr/' + c.id, t: 'Modification', b: { t: 'mod', c: c.id, ct: c.title, o: off, n: c.mn, add, an: Math.round(c.annual) } }, 'co');
    }
    c.a0 = c.annual;
    if (c.cpars.length > c.rn) {
      const score = c.cpars[c.cpars.length - 1], prev = c.cpars.length > 1 ? c.cpars[c.cpars.length - 2] : 0;
      c.rn = c.cpars.length; wc(c.id).cp = score;
      if (score !== prev) outside('o:' + off, { k: 'cparsn', c: c.id, ct: c.title, cp: score }, { n: `${cdocName(c)}, CPARS interim rating, month ${c.monthsDone}.pdf`, k: 'pdf', f: 'ctr/' + c.id, t: 'CPARS ' + CPARS[score], b: { t: 'cparsn', c: c.id, ct: c.title, o: off, cp: score, prev, mo: c.monthsDone } }, 'co');
      // a customer who rates you well sometimes says so in writing
      if (score >= 4 && h01(`kd${c.id}${day}`) < (score === 5 ? 0.14 : 0.06)) {
        c.kd = (c.kd || 0) + 1; wc(c.id).kd = (wc(c.id).kd || 0) + 1;
        const staff = S.employees.filter((e: Person) => e.assign === 'c:' + c.id);
        for (const e of staff) e.morale = Math.min(100, e.morale + 1.5);
        const named = staff.length ? staff[Math.floor(h01(`kn${c.id}${day}`) * staff.length)] : null;
        outside('o:' + off, { k: 'kudos', c: c.id, ct: c.title }, { n: `${cdocName(c)}, letter of appreciation ${c.kd}.pdf`, k: 'pdf', f: 'ctr/' + c.id, t: 'Kudos', b: { t: 'kudos', c: c.id, ct: c.title, o: off, cp: score, who: named ? named.name : '', v: Math.floor(h01(`kv${c.id}${day}`) * 3) } }, 'cor');
      }
    }
  }
  // teaming agreements: a partner signs onto a pursuit
  for (const o of S.opps as any[]) if (o.team && o.ta !== o.team) {
    const first = o.ta == null && o.rfpDay < day - 40 && !S.mail; o.ta = o.team; // old saves: do not mail agreements signed long ago
    if (!first) outside('p:' + o.team, { k: 'ta', ct: o.title, co: o.team }, { n: `Teaming agreement, ${o.team}, ${o.title}.pdf`, k: 'pdf', f: 'part', t: 'Signed', b: { t: 'ta', co: o.team, ct: o.title, o: o.office, v: Math.round(o.value || 0) } }, '');
  }
}
/** One weekday in everyone's week. */
function recordDay() {
  const S = G.S as any, w = wt(), stop = new Map<string, boolean>();
  for (const c of S.contracts) stop.set(c.id, c.terminated ? true : isStopped(c));
  for (const e of S.employees as (Person & any)[]) {
    if (e.o0 == null) e.o0 = Math.round(e.salary);
    const r = (w[e.id] ||= {}) as Record<string, number>, a = e.assign;
    if (a.startsWith('c:')) { const s = stop.get(a.slice(2)); if (s == null) r.bn = (r.bn || 0) + 1; else if (s) r.st = (r.st || 0) + 1; else r.b = (r.b || 0) + 1; }
    else if (a === 'bench') r.bn = (r.bn || 0) + 1;
    else if (working(e, a)) r.wk = (r.wk || 0) + 1; else r.nd = (r.nd || 0) + 1;
    if (e.xtrain) r.tr = (r.tr || 0) + 1;
  }
  // invoices sent and cash collected yesterday, from the ledger (dailyFinance posts with yesterday's date)
  const f = (S.wtf ||= { n: 0, a: 0, c: 0 }), L = S.ledger;
  for (let i = L.length - 1; i >= 0 && L[i].d >= S.day - 1; i--) { const t = L[i]; if (t.d !== S.day - 1) continue; if (t.a === 'revenue' && t.pl > 0) { f.n++; f.a += t.pl; } else if (t.a === 'collections') f.c += t.cash; }
}

const CH_CODE: Record<string, string> = { payroll: 'p', books: 'b', hr: 'h', benefits: 'n', admin: 'a' };
const CH_NAME: Record<string, string> = { p: 'ran payroll', b: 'closed the weekly books', h: 'cleared the HR paperwork', n: 'ran benefits administration', a: 'handled office admin' };
function closeWeek() {
  const S = G.S as any, w = wt(), tt = (S.wtt || {}) as Record<string, Record<string, number>>, O = org(), day = S.day;
  const share = (ws: WsId, fn: (e: Person, sh: number) => void) => { const ps = wsPeople(ws).filter(e => !e.assign.startsWith('c:')), tot = ps.reduce((a, e) => a + wsShare(e, ws), 0); if (tot > 0) for (const e of ps) fn(e, wsShare(e, ws) / tot); };
  const F = S.wtf || { n: 0, a: 0, c: 0 };
  if (F.n || F.c) share('finance', (e, sh) => { const r = (w[e.id] ||= {}); r.iv = Math.round(F.n * sh); r.ia = Math.round(F.a * sh); r.ca = Math.round(F.c * sh); });
  if (tt.recruit?.apps) share('recruit', (e, sh) => { (w[e.id] ||= {}).ap = Math.round(tt.recruit.apps * sh); });
  for (const c of CHORES) {
    if (tt['chore:team']?.[c.id]) for (const e of wsPeople(c.team)) if (!e.assign.startsWith('c:')) { const r = (w[e.id] ||= {}); r.ch = String(r.ch || '') + CH_CODE[c.id]; }
    if (tt['chore:coo']?.[c.id]) { const coo = S.employees.find((e: Person) => isCOO(e) && !e.assign.startsWith('c:')); if (coo) { const r = (w[coo.id] ||= {}); r.ch = String(r.ch || '') + CH_CODE[c.id]; } }
  }
  const W: Week = { d: day, g: {}, c: {}, t: {}, co: {} }, co = W.co, add = (k: string, v: number) => { if (v) co[k] = (co[k] || 0) + v; };
  co.n = S.employees.length;
  for (const [a, ppl] of O.groups) {
    const g: Week['g'][string] = { q: [] }, l = O.lead.get(a), same = new Map<string, [Rec, string]>();
    if (l) g.l = l.id;
    const up = O.mgr.get((l || ppl[0]).id); if (up) g.m = up;
    for (const e of ppl) {
      const src = (w[e.id] || {}) as Rec, r: Rec = {};
      for (const k in src) { if (k === 'acts') continue; const v = src[k]; if (typeof v === 'number') { const x = k === 'pts' || k === 'cap' || k === 'mh' ? Math.round(v * 10) / 10 : Math.round(v); if (x) r[k] = x; } else if (v) r[k] = v; }
      for (const k of ['b', 'bn', 'nd', 'st', 'wk', 'pts', 'found', 'qualified', 'hires', 'mg']) add(k, (r[k] as number) || 0);
      // why a proposal or BD person has no number this week
      if (r.wk && a === 'prop' && !r.pts && !r.reviews && !r.submitted) r.y = S.props.some((p: any) => !p.submitted) ? 'crew' : 'noprop'; else if (r.wk && a === 'bd' && !r.found && !r.qualified && !r.cap && !r.meets && !r.rfi && !r.intro) r.y = S.opps.some((o: any) => o.tracked) ? 'nolead' : 'nopipe';
      // people with the same week share one record: most of a contract team billed five days and nothing else
      const key = JSON.stringify(r), q = same.get(key);
      if (q) q[1] += ' ' + e.id; else { const n: [Rec, string] = [r, e.id]; same.set(key, n); g.q.push(n); }
    }
    W.g[a] = g;
    if (a.startsWith('c:')) { const c = S.contracts.find((x: Contract) => x.id === a.slice(2)); if (c) W.c[c.id] = { t: c.title, v: Math.round(coverage(c).cov * 100), ...(S.wtc?.[c.id] || {}) }; }
  }
  for (const cid in (S.wtc || {})) if (!W.c[cid]) { const c = S.contracts.find((x: Contract) => x.id === cid); if (c) W.c[cid] = { t: c.title, v: Math.round(coverage(c).cov * 100), ...S.wtc[cid] }; }
  for (const k of ['bd', 'prop', 'recruit', 'pm']) if (tt[k]) { const o: Record<string, number> = {}; for (const x in tt[k]) { const v = Math.round(tt[k][x] * 10) / 10; if (v) o[x] = v; } W.t[k] = o; }
  co.iv = Math.round(F.a); co.ca = Math.round(F.c);
  for (const k in co) co[k] = Math.round(co[k]);
  fudgeWeek(W); // marks executives who pad this week's report (src/sim/execs.ts)
  const st = weeklyStore(); st.w.push(W);
  while (st.w.length > FULL_WEEKS) { const o = st.w.shift()!; st.old.push({ d: o.d, ...o.co }); }
  if (st.old.length > OLD_WEEKS) st.old.splice(0, st.old.length - OLD_WEEKS);
  // names for the reports on file, so a report still reads right after someone leaves
  const keep = new Set<string>(); for (const x of st.w) for (const a in x.g) for (const q of x.g[a].q) for (const id of q[1].split(' ')) keep.add(id);
  const names = (S.wn ||= {}); for (const e of S.employees) names[e.id] = `${e.name}|${titleOf(e)}`;
  for (const id in names) if (!keep.has(id)) delete names[id];
  S.wt = {}; S.wtc = {}; S.wtt = {}; S.wtf = { n: 0, a: 0, c: 0 };
  idxC = new WeakMap();
  // direct reports mail you; everyone else is filed and rolled up
  for (const e of S.employees) if (!O.mgr.get(e.id)) sendMail({ t: 'wr', f: 'e:' + e.id, w: day, h: 16.4 + h01('wr' + e.id + day) * 1.4, th: 'wr' + day });
  weeklyExecs();
}

// ---------- reading a week ----------
let idxC = new WeakMap<Week, Map<string, { a: string; r: Rec }>>();
function widx(W: Week) {
  let m = idxC.get(W); if (m) return m; m = new Map();
  for (const a in W.g) for (const q of W.g[a].q) for (const id of q[1].split(' ')) m.set(id, { a, r: q[0] });
  idxC.set(W, m); return m;
}
export const weekByDay = (d: number) => weeklyStore().w.find(x => x.d === d) || null;
export const lastWeek = () => { const w = weeklyStore().w; return w[w.length - 1] || null; };
export function personName(id: string): { name: string; title: string; here: boolean } {
  const S = G.S as any, e = S.employees.find((x: Person) => x.id === id);
  if (e) return { name: e.name, title: titleOf(e), here: true };
  const n = String(S.wn?.[id] || 'Former employee|').split('|'); return { name: n[0], title: n[1] || '', here: false };
}
const teamName = (W: Week | null, a: string) => a.startsWith('c:') ? (W?.c[a.slice(2)]?.t || G.S.contracts.find(c => c.id === a.slice(2))?.title || 'A finished contract') : (WORKSTREAMS as any)[a]?.name || a;
export interface WeekReport { id: string; name: string; title: string; team: string; a: string; mgr: string; lines: string[]; idle: boolean; short: string; rec: Rec; padded?: { k: string; real: number; said: number }[] }
/** One person's week in their own words, built only from what the sim recorded. */
export function weekReport(W: Week, id: string): WeekReport | null {
  const x = widx(W).get(id); if (!x) return null;
  const fk = (W as any).f?.[id], fz = fk ? fudgeRec(x.r, fk) : null; // a padding executive's own numbers, overstated
  const r = (fz ? fz.r : x.r) as Record<string, any>, a = x.a, g = W.g[a], who = personName(id), L: string[] = [], isLead = g.l === id, n = (k: string) => (r[k] as number) || 0;
  const e = G.S.employees.find(p => p.id === id), ws = (WORKSTREAMS as any)[a]?.name as string | undefined;
  let short = '';
  if (a.startsWith('c:')) {
    const C = W.c[a.slice(2)] || {}, t = C.t || 'my contract';
    if (n('b')) { L.push(`Billed ${days(n('b'))} on ${t}.`); short = `${days(n('b'))} billed on ${t}`; }
    if (n('st')) { L.push(`${days(n('st'))} under the stop-work order on ${t}. Nothing was billed on those days.`); short ||= `stop-work on ${t}`; }
    if (n('bn')) L.push(`${days(n('bn'))} with no active contract to bill to.`);
    if (C.cp) L.push(`The customer rated the contract ${CPARS[C.cp]} for the month.`);
    if (C.comp) L.push(`The customer filed ${C.comp === 1 ? 'a complaint' : C.comp + ' complaints'} about the contract.`);
    if (C.kd) L.push('The customer sent a letter of appreciation.');
    if (C.mod) L.push(`A signed modification added ${money(C.mod)} a year.`);
    if (isLead && C.v != null) L.push(C.v >= 99 ? 'Every seat on the contract is filled.' : `The contract is ${C.v}% staffed. ${C.v < 90 ? 'Empty seats are the main risk to the rating.' : ''}`.trim());
  } else if (a === 'bench') {
    L.push(`On the bench for ${days(n('bn'))}: no contract seat and no corporate assignment.`); short = 'on the bench';
  } else if (n('wk')) {
    const did: string[] = [];
    if (n('pts')) did.push(`Wrote ${n('pts') >= 100 ? (n('pts') / 100).toFixed(1) + ' proposals\' worth of volumes' : n('pts') + '% of a proposal'}, counting my share of every bid I am on.`);
    if (n('started')) did.push(`Picked up ${plural(n('started'), 'new RFP')} to lead.`);
    if (n('reviews')) did.push(`Ran ${plural(n('reviews'), 'color team review')}.`);
    if (n('submitted')) did.push(`Submitted ${plural(n('submitted'), 'proposal')}.`);
    if (n('found')) did.push(`Found ${plural(n('found'), 'new lead')} on agency forecasts.`);
    if (n('qualified')) did.push(`Qualified ${plural(n('qualified'), 'pursuit')} and took the lead on ${n('qualified') === 1 ? 'it' : 'them'}.`);
    if (n('rfi')) did.push(`Answered ${plural(n('rfi'), 'sources sought notice')}.`);
    if (n('intro')) did.push(`Worked the phones at ${plural(n('intro'), 'buying office')} to open the door.`);
    if (n('meets')) did.push(`Held ${plural(n('meets'), 'customer meeting')}.`);
    if (n('cap')) did.push(`Added ${n('cap')} capture points on the pursuits I lead.`);
    if (n('opened')) did.push(`Opened ${plural(n('opened'), 'requisition')}.`);
    if (n('ap')) did.push(`Sourced and screened about ${plural(n('ap'), 'applicant')}, by my share of the recruiting team's work.`);
    if (n('hires')) did.push(`Closed ${plural(n('hires'), 'hire')}.`);
    if (n('iv') || n('ca')) did.push(`My share of the finance team's week: ${plural(n('iv'), 'invoice')} sent for ${moneyShort(n('ia'))}, ${moneyShort(n('ca'))} collected.`);
    if (r.ch) did.push(`The team ${[...new Set(String(r.ch).split(''))].map(c => CH_NAME[c]).filter(Boolean).join(', ')}.`);
    if (n('issues')) did.push(`Handled ${plural(n('issues'), 'customer issue')} without you.`);
    if (did.length) { L.push(...did); short = did[0].replace(/[.,].*$/, '').replace(/^./, c => c.toLowerCase()); }
    else { const role = e ? roleOf(e) : null, why = ({ noprop: ' No proposal was in writing, so there was nothing for me to write.', crew: ' I was not on the crew of any proposal in writing. Add me to one in Quill.', nolead: ' I do not lead a pursuit, so none of the capture work was mine. Make me capture lead on one.', nopipe: ' No pursuits are tracked. Qualify some leads in Beacon and I can work them.' } as any)[r.y] || ''; L.push(`Worked ${days(n('wk'))} in ${ws || 'my role'}${role ? ` as ${role.name.toLowerCase()}` : ''}. Nothing this week that I can put a number on.${why || (role ? ' The job: ' + role.does : '')}`); short = `${days(n('wk'))} in ${ws || 'my role'}`; }
    const T = W.t[a === 'bd' ? 'bd' : a === 'prop' ? 'prop' : a === 'recruit' ? 'recruit' : ''];
    if (isLead && T) { const tl = [T.found ? plural(T.found, 'lead') + ' found' : '', T.tracked ? T.tracked + ' qualified' : '', T.cap ? Math.round(T.cap) + ' capture points' : '', T.pts ? Math.round(T.pts) + ' points of proposal progress' : '', T.reviews ? plural(T.reviews, 'review') : '', T.submitted ? T.submitted + ' submitted' : '', T.apps ? plural(T.apps, 'applicant') : '', T.hires ? plural(T.hires, 'hire') : ''].filter(Boolean); if (tl.length) L.push(`The whole team: ${tl.join(', ')}.`); }
  }
  if (n('nd')) { L.push(`${n('nd') >= 5 ? 'Nothing assigned all week' : `Nothing assigned on ${days(n('nd'))}`}. I only work on what I am handed, and nobody with authority on the ${ws || 'team'} team handed me anything. Make me lead a proposal or pursuit, turn on self-direction for me, or hire someone mid-level or above to direct the team.`); short ||= 'nothing assigned'; }
  if (n('issues') && a.startsWith('c:')) L.push(`Handled ${plural(n('issues'), 'customer issue')} without you.`);
  if (n('tr')) L.push(`Cross-training on ${days(n('tr'))}.`);
  if (n('mg')) L.push(`Sat in ${plural(n('mg'), 'meeting')}${n('mh') ? ` (${n('mh')} hours)` : ''}.`);
  if (n('co')) L.push(`Coaching: ${n('co')} point${n('co') === 1 ? '' : 's'} toward my next skill level.`);
  const idle = !(n('b') || n('wk'));
  if (idle) L.unshift(a === 'bench' ? 'I did no billable or corporate work this week.' : n('st') ? 'I billed nothing this week.' : 'I did nothing useful this week.');
  if (!L.length) { L.push('Nothing on record for me this week. I joined after the week started.'); short = 'joined this week'; }
  if (fz && fz.changed.length && caughtNote(id)) L.push(caughtNote(id) + ' ' + fz.changed.map(c => `${FUDGE_NAME[c.k]}: reported ${c.said}, records show ${c.real}`).join('; ') + '.');
  return { id, name: who.name, title: who.title, team: teamName(W, a), a, mgr: isLead || !g.l ? g.m || '' : g.l, lines: L, idle, short: short || 'nothing to report', rec: r, ...(fz && fz.changed.length ? { padded: fz.changed } : {}) };
}
/** Everyone under a manager that week: their own team, and the teams whose leads report to them. */
export function teamIds(W: Week, mgr: string): string[] {
  // everyone under them at any depth: an executive's report covers their whole organization
  const out: string[] = [], bosses = new Set([mgr]), done = new Set<string>();
  for (let grew = true; grew;) {
    grew = false;
    for (const a in W.g) { if (done.has(a)) continue; const g = W.g[a]; if (!(g.l && bosses.has(g.l)) && !(g.m && bosses.has(g.m))) continue; done.add(a); grew = true; if (g.l) bosses.add(g.l); for (const q of g.q) for (const id of q[1].split(' ')) if (id !== mgr) out.push(id); }
  }
  return out;
}
export interface Roll { n: number; lines: string[]; idle: { id: string; name: string; why: string }[]; teams: string[]; padded?: { k: string; real: number; said: number }[]; audit?: string }
/** A manager's roll-up of their team's week: totals, and by name anyone who did nothing useful. */
export function teamRoll(W: Week, mgr: string): Roll | null {
  const ids = teamIds(W, mgr); if (!ids.length) return null;
  const ix = widx(W), tot0: Record<string, number> = {}, idle: Roll['idle'] = [], teams = new Set<string>(), mine = new Set(ids);
  for (const id of ids) {
    const x = ix.get(id)!; teams.add(teamName(W, x.a));
    for (const k in x.r) if (typeof x.r[k] === 'number') tot0[k] = (tot0[k] || 0) + (x.r[k] as number);
    if (!((x.r.b as number) || (x.r.wk as number))) idle.push({ id, name: personName(id).name, why: x.r.nd ? 'nothing assigned' : x.r.st ? 'stop-work' : x.r.bn ? 'on the bench' : 'joined this week' });
  }
  // a padding executive overstates their organization's numbers (the true figures stay in each person's report)
  const fk = (W as any).f?.[mgr], fz = fk ? fudgeRec(tot0, fk) : null, tot = fz ? fz.r : tot0;
  const n = ids.length, L: string[] = [], t = (k: string) => Math.round(tot[k] || 0);
  if (t('b') || t('st')) L.push(`${t('b')} of ${n * 5} possible days billed${t('st') ? `, ${t('st')} lost to stop-work` : ''}.`);
  if (t('wk')) L.push(`${t('wk')} days of corporate work.`);
  const out = [t('pts') ? `${t('pts')} points of proposal progress` : '', t('reviews') ? plural(t('reviews'), 'color review') : '', t('submitted') ? plural(t('submitted'), 'proposal') + ' submitted' : '', t('found') ? plural(t('found'), 'lead') + ' found' : '', t('qualified') ? plural(t('qualified'), 'pursuit') + ' qualified' : '', t('meets') ? plural(t('meets'), 'customer meeting') : '', t('cap') ? `${t('cap')} capture points` : '', t('opened') ? plural(t('opened'), 'requisition') + ' opened' : '', t('hires') ? plural(t('hires'), 'hire') : '', t('issues') ? plural(t('issues'), 'customer issue') + ' handled' : ''].filter(Boolean);
  if (out.length) L.push(out.join(', ') + '.');
  if (t('nd')) L.push(`${t('nd')} person-days with nothing assigned.`);
  if (t('bn')) L.push(`${t('bn')} person-days on the bench.`);
  if (t('mh')) L.push(`${t('mh')} hours in meetings.`);
  // customer events on the team's contracts
  for (const a in W.g) { const g = W.g[a]; if (!a.startsWith('c:') || !g.q.some(q => q[1].split(' ').some(id => mine.has(id)))) continue; const C = W.c[a.slice(2)]; if (!C) continue; const ev = [C.cp ? `rated ${CPARS[C.cp]}` : '', C.comp ? 'a customer complaint' : '', C.kd ? 'a letter of appreciation' : '', C.mod ? `a modification worth ${money(C.mod)} a year` : '', C.v < 90 ? `${C.v}% staffed` : ''].filter(Boolean); if (ev.length) L.push(`${C.t}: ${ev.join(', ')}.`); }
  if (L.length > 14) { const more = L.length - 13; L.length = 13; L.push(`And ${more} more contract notes in the reports on file.`); }
  if (fz && fz.changed.length && caughtNote(mgr)) L.push(caughtNote(mgr) + ' ' + fz.changed.map(c => `${FUDGE_NAME[c.k]}: reported ${c.said}, records show ${c.real}`).join('; ') + '.');
  return { n, lines: L, idle, teams: [...teams], ...(fz && fz.changed.length ? { padded: fz.changed } : {}) };
}
/** Once padding is caught, reports on file carry an audit note. */
function caughtNote(eid: string) { const e = G.S.employees.find(x => x.id === eid), t = e && xt(e); return t && t.caught ? 'Audit note: these figures were padded.' : ''; }
/** The company's week in one line of numbers, for old weeks too. */
export function companyWeek(d: number): { d: number; co: Record<string, number>; lines: string[] } | null {
  const st = weeklyStore(), W = st.w.find(x => x.d === d), co = W ? W.co : st.old.find(x => x.d === d); if (!co) return null;
  const n = (k: string) => (co as any)[k] || 0, L = [`${n('n')} people on the payroll.`];
  if (n('b')) L.push(`${n('b')} days billed on contracts${n('st') ? `, ${n('st')} lost to stop-work orders` : ''}.`);
  if (n('wk')) L.push(`${n('wk')} days of corporate work.`);
  if (n('bn')) L.push(`${n('bn')} person-days on the bench.`);
  if (n('nd')) L.push(`${n('nd')} person-days with nothing assigned.`);
  const out = [n('pts') ? `${n('pts')} points of proposal progress` : '', n('found') ? plural(n('found'), 'lead') + ' found' : '', n('qualified') ? plural(n('qualified'), 'pursuit') + ' qualified' : '', n('hires') ? plural(n('hires'), 'hire') + ' closed by recruiting' : ''].filter(Boolean);
  if (out.length) L.push(out.join(', ') + '.');
  if (n('iv') || n('ca')) L.push(`${moneyShort(n('iv'))} invoiced, ${moneyShort(n('ca'))} collected.`);
  if (n('mg')) L.push(`${n('mg')} meeting seats filled.`);
  return { d, co: co as any, lines: L };
}
/** A person's reports on file, newest first. */
export function personWeeks(id: string): { d: number; rep: WeekReport }[] {
  const out: { d: number; rep: WeekReport }[] = [];
  for (const W of weeklyStore().w.slice().reverse()) { const r = weekReport(W, id); if (r) out.push({ d: W.d, rep: r }); }
  return out;
}

// ---------- mail ----------
export interface SimMail { id: string; d: number; h: number; f: string; t: string; th?: string; [k: string]: any }
function mailStore(): SimMail[] { const S = G.S as any; return (S.mail ||= []); }
export function sendMail(m: Partial<SimMail> & { t: string; f: string }): SimMail {
  const S = G.S as any, list = mailStore();
  const mail = { id: 'm' + (S.mailN = (S.mailN || 0) + 1).toString(36), d: S.day, h: S.hour, ...m } as SimMail;
  mail.h = Math.round(mail.h * 100) / 100;
  list.push(mail); return mail;
}
export const mailById = (id: string) => mailStore().find(m => m.id === id) || null;
/** Mail that has arrived: a message sent for later today shows up when the clock gets there. */
export function simMails(): SimMail[] { const S = G.S, out: SimMail[] = []; for (const m of mailStore()) if (m.d < S.day || (m.d === S.day && m.h <= S.hour + 0.001)) out.push(m); return out; }
const CONTACT_TITLES = ['Contracting Officer\'s Representative', 'Program Manager', 'Contracting Officer', 'Branch Chief'];
/** The person behind a sender code: e:<employee>, o:<buying office>, p:<partner company>, x:<name>|<title>. */
export function sender(code: string, role = ''): { name: string; title: string; org: string; kind: 'team' | 'customer' | 'partner' | 'outside'; eid?: string } {
  const k = code.slice(0, 2), v = code.slice(2);
  if (k === 'e:') { const p = personName(v); return { name: p.name, title: p.title + (p.here ? '' : ' (left the company)'), org: G.S.player.company, kind: 'team', eid: v }; }
  if (k === 'o:') { const b = buyer(v), co = role === 'co'; const s = v + (co ? 'co' : ''); return { name: `${FIRST[Math.floor(h01('f' + s) * FIRST.length)]} ${LAST[Math.floor(h01('l' + s) * LAST.length)]}`, title: co ? 'Contracting Officer' : CONTACT_TITLES[Math.floor(h01('t' + v) * 2)], org: b ? b.name : v, kind: 'customer' }; }
  if (k === 'p:') { const p = profileOf(v); return { name: p ? p.exec : v, title: p ? p.title : 'Partner', org: v, kind: 'partner' }; }
  const [name, title, orgn] = v.split('|'); return { name, title: title || '', org: orgn || '', kind: 'outside' };
}
export const customerContact = (office: string) => sender('o:' + office);

type Render = (m: SimMail) => { subj: string; body: string; cat: string };
function R(): Record<string, Render> { const g = globalThis as any; return g.__mailRender ||= {}; }
export function mailRenderer(t: string, fn: Render) { R()[t] = fn; }
/** Subject, plain-text body and category for a message. Text is built here, at read time. */
export function mailText(m: SimMail): { subj: string; body: string; cat: string } { const r = R()[m.t]; return r ? r(m) : { subj: m.s || 'Message', body: m.b || '', cat: 'team' }; }

/** How an executive opens their weekly note (by leadership style) and the one thing they ask of you, drawn from today's numbers. */
const VOICE: Record<string, string[]> = {
  coach: ['The team carried this week. Credit where it is due below.', 'Proud of this group. Here is the week.'],
  driver: ['Numbers first, then what I need.', 'Short version: we moved. Details below.'],
  visionary: ['Big picture: we are building something here. This week, in detail:', 'Zooming out for a second before the details.'],
  steady: ['A steady week. Nothing on fire.', 'Here is the week, plainly.'],
  micro: ['I went through every line of this myself.', 'I checked each of these numbers twice.'],
  political: ['Wanted you to hear this from me first.', 'Before you hear it in the hallway, here is the week.'] };
function execVoice(e: Person): { open: string; ask: string } | null {
  const t = xt(e); if (!t || !['director', 'vp', 'svp', 'c'].includes(e.level)) return null;
  const S = G.S as any, lines = VOICE[t.st] || VOICE.steady, open = lines[(S.day / 7 | 0) % lines.length];
  let ask = '';
  const fn = isCOO(e) ? 'coo' : e.fn;
  if (fn === 'bd' || fn === 'mkt') { const n = S.opps.filter((o: any) => o.tracked).length; ask = !n ? 'No pursuits tracked yet. Let me hire a capture manager and start working the forecasts.' : n < 5 ? `Only ${n} pursuit${n === 1 ? '' : 's'} tracked. I want another capture manager so the pipeline does not dry up.` : `${n} pursuits tracked. Back me on the ones we qualify and say no to the rest.`; }
  else if (fn === 'prop') { const open2 = S.props.filter((p: any) => !p.submitted).length; ask = open2 >= 3 ? `${open2} proposals in writing at once. Please do not approve another bid until one goes out the door.` : open2 ? `${open2} in writing. We have room for one more good one.` : 'Nothing in writing. Send me a bid.'; }
  else if (fn === 'coo' || fn === 'pm') { const short = S.contracts.filter((c: Contract) => !c.terminated && coverage(c).cov < 0.9).length; ask = short ? `${short} contract${short === 1 ? ' is' : 's are'} under 90% staffed. Approve the requisitions and I will fill them.` : 'Every contract is staffed. Keep the bench small.'; }
  else if (fn === 'fin') { const lm = S.months[S.months.length - 1], P = lm ? pnl(lm) : null, burn = Math.max(1000, P ? P.revenue - P.operating : 0, S.employees.reduce((a: number, x: Person) => a + x.salary, 0) / 12 * 1.3); const mo = S.cash / burn; ask = mo < 2 ? `Cash covers about ${mo.toFixed(1)} months of costs. Slow hiring or draw on the line of credit.` : `Cash covers about ${Math.round(mo)} months of costs. We can afford the next investment.`; }
  else if (fn === 'hr') { const low = S.employees.filter((x: Person) => x.morale < 45).length; ask = low ? `${low} ${low === 1 ? 'person is' : 'people are'} below 45 morale. A one-on-one from you would go a long way.` : 'Morale is holding. Nothing needs you this week.'; }
  else if (fn === 'recruit') { const seats = S.reqs.reduce((a: number, r: any) => a + r.seats, 0); ask = seats ? `${seats} open seat${seats === 1 ? '' : 's'}. Approve offers quickly and we close them.` : 'No open requisitions. Tell me what is next.'; }
  else { const bench = S.employees.filter((x: Person) => x.assign === 'bench').length; ask = bench ? `${bench} ${bench === 1 ? 'person is' : 'people are'} on the bench. Let us find them seats.` : ''; }
  if (t.st === 'political' && ask) ask += ' Happy to discuss over lunch.';
  if (t.st === 'driver' && ask) ask = ask.replace(/^Please /, '');
  return { open, ask };
}
const DOC_KIND: Record<string, string> = { pipe: 'pipeline deck', hr: 'HR stats pack', ctr: 'contracts status sheet', fin: 'monthly close', prog: 'program status', port: 'delivery portfolio status', rec: 'hiring funnel' };
mailRenderer('wr', m => {
  const W = weekByDay(m.w), id = m.f.slice(2), r = W && weekReport(W, id); if (!W || !r) return { subj: `Weekly report, week ending ${wkEnd(m.w)}`, body: 'This report has been archived. Older weeks keep only the company summary in Bindery.', cat: 'reports' };
  const roll = teamRoll(W, id);
  const ex = G.S.employees.find(x => x.id === id), xv = ex && execVoice(ex);
  let body = `${xv ? xv.open + '\n\n' : ''}What I did, week ending ${wkEnd(W.d)}\n${r.lines.join(' ')}`;
  if (roll) body += `\n\nMy team, ${plural(roll.n, 'person')}${roll.teams.length > 1 ? ` across ${roll.teams.length} teams` : ''}\n${roll.lines.join(' ')}` + (roll.idle.length ? `\n\nDid nothing useful\n${roll.idle.slice(0, 12).map(x => `${x.name} (${x.why})`).join(', ')}${roll.idle.length > 12 ? ` and ${roll.idle.length - 12} more` : ''}.` : '') + `\n\nTheir individual reports are filed in Bindery under Weekly reports.`;
  if (xv && xv.ask) body += `\n\nWhat I need from you\n${xv.ask}`;
  return { subj: `Weekly report: ${r.short}${roll ? `, plus my team of ${roll.n}` : ''}`, body, cat: 'reports' };
});
mailRenderer('del', m => {
  const d = docById(m.doc), b = d?.body || {}, kind = DOC_KIND[b.t] || 'deliverable';
  if (!d) return { subj: `The ${DOC_KIND[m.k] || 'deliverable'}`, body: 'This file has been replaced by a newer one. Open Bindery, Deliverables for the current version.', cat: 'deliverables' };
  return { subj: d.name.replace(/\.\w+$/, ''), body: `Attached is the ${kind}. ${delSummary(b)}\n\nIt is filed in ${folderPath(d.folder).replace(/^/, 'Bindery > ')}.`, cat: 'deliverables' };
});
const ATT_TEXT: Record<string, (m: SimMail) => [string, string]> = {
  kudos: m => [`Thank you: ${m.ct}`, `I wanted to put in writing how well your team has performed on ${m.ct}. The letter is attached. Please share it with them.`],
  cparsn: m => [`CPARS interim rating: ${m.ct}`, `The interim rating for ${m.ct} is posted: ${CPARS[m.cp]}. The notice is attached for your records. You have 14 days to comment in the system.`],
  mod: m => [`Signed modification: ${m.ct}`, `The fully executed modification for ${m.ct} is attached. Please staff the added work from the effective date.`],
  ta: m => [`Signed teaming agreement: ${m.ct}`, `Our countersigned teaming agreement for ${m.ct} is attached. Looking forward to working this one together.`],
};
mailRenderer('att', m => {
  const [subj, text] = (ATT_TEXT[m.k] || (() => [m.s || 'Attachment', m.b || '']))(m);
  const d = m.doc ? docById(m.doc) : null, by = m.by ? personName(m.by).name : '';
  return { subj, body: text + (d ? `\n\nFiled in Bindery > ${folderPath(d.folder)}${by ? ` by ${by}` : ''}.` : m.att ? `\n\nAttachment: ${m.att.n}. Not filed yet.` : ''), cat: 'outside' };
});
mailRenderer('note', m => ({ subj: m.s, body: m.b, cat: m.f.startsWith('e:') ? 'team' : 'outside' }));

/** The office administrator or executive assistant who files incoming attachments, if you have one. */
export function filer(): Person | null {
  return G.S.employees.filter(e => !e.assign.startsWith('c:') && e.assign !== 'bench' && (roleOf(e).fx['a.chores'] || roleOf(e).fx['a.ea']) && working(e, e.assign)).sort((a, b) => rank(b) - rank(a))[0] || null;
}
interface Att { n: string; k: Doc['kind']; f: string; t?: string; b: any }
function outside(from: string, extra: Record<string, any>, att: Att, role: string) {
  const m = sendMail({ t: 'att', f: from, r: role || undefined, h: 9 + h01(att.n + G.S.day) * 6, att, ...extra });
  const who = filer(); if (who) fileAttachment(m.id, att.f, who.id);
}
/** File a mail attachment into the repository. Returns the new document id. */
export function fileAttachment(mailId: string, folder?: string, by?: string): string {
  const m = mailById(mailId); if (!m || !m.att) return m?.doc || '';
  const a = m.att as Att, id = fileDoc({ folder: folder || a.f, name: a.n, kind: a.k, day: m.d, from: m.f, body: a.b, tag: a.t });
  m.doc = id; delete m.att; if (by) m.by = by;
  return id;
}
/** Filing software (DraftDeck, Shelfmark, SignSeal) files attachments for you a day or two after they arrive. */
function autoFile() {
  const f = appBoost('docs.filing'); if (f <= 0) return;
  const wait = Math.max(1, Math.round(3 - f * 10)); // 2 days with one small tool, next day with a stack
  for (const m of simMails()) if (m.att && G.S.day - m.d >= wait) fileAttachment(m.id);
}
/** Messages that still carry an attachment nobody has filed. */
export const unfiled = () => simMails().filter(m => m.att);
function pruneMail() {
  const S = G.S as any, list = mailStore(), day = S.day, ph = S.phone;
  const keep = list.filter(m => m.att && day - m.d < 120 || day - m.d <= (m.t === 'wr' ? 20 : m.t === 'inv' ? 21 : 60));
  if (keep.length > 320) keep.splice(0, keep.length - 320);
  if (keep.length !== list.length) { const ids = new Set(keep.map(m => m.id)); if (ph) for (const m of list) if (!ids.has(m.id)) { if (ph.read) delete ph.read[m.id]; if (ph.arch) delete ph.arch[m.id]; } S.mail = keep; }
  // the inbox holds 120 messages; past that last week's reports go first (they are all in Bindery), then the oldest
  { const p2 = (S.phone ||= {}); p2.arch ||= {}; p2.read ||= {}; let inbox = S.mail.filter((m: SimMail) => !p2.arch[m.id] && !m.att); if (inbox.length > 120) { for (const m of inbox) if (m.t === 'wr' && day - m.d >= 8) { p2.arch[m.id] = day; p2.read[m.id] = 1; } inbox = inbox.filter((m: SimMail) => !p2.arch[m.id]); } for (const m of inbox.slice(0, Math.max(0, inbox.length - 120))) { p2.arch[m.id] = day; p2.read[m.id] = 1; } }
  // read mail older than two weeks leaves the inbox
  if (ph?.read) { ph.arch ||= {}; for (const m of keep) if (ph.read[m.id] && !ph.arch[m.id] && !m.att && day - m.d > 14) ph.arch[m.id] = day; }
}

// ---------- deliverables ----------
function delSummary(b: any): string {
  switch (b.t) {
    case 'pipe': return `${b.n} pursuits worth ${moneyShort(b.wv)} weighted by win chance. Win rate ${b.wr == null ? 'not known yet' : b.wr + '%'}.${b.ask?.length ? ` ${b.ask.length} thing${b.ask.length === 1 ? '' : 's'} I need from you, on the last slide.` : ''}`;
    case 'hr': return `${b.n} people, average morale ${b.mo}, ${b.x30} left and ${b.h30} joined in the last 30 days.${b.fl ? ` ${plural(b.fl, 'person')} at risk of leaving.` : ''}`;
    case 'ctr': return `${b.n} active contracts worth ${moneyShort(b.an)} a year, ${moneyShort(b.bl)} of backlog.${b.opt ? ` ${plural(b.opt, 'option decision')} in the next 60 days.` : ''}`;
    case 'fin': return `Month ${b.m}: revenue ${moneyShort(b.p[0])}, operating income ${moneyShort(b.p[6])} (${b.p[0] ? (b.p[6] / b.p[0] * 100).toFixed(1) : '0'}%). Cash ${moneyShort(b.cash)}.`;
    case 'prog': return `${b.ct}: ${b.cov}% staffed, ${b.cp?.length ? 'last rating ' + CPARS[b.cp[b.cp.length - 1]] : 'no rating yet'}.${b.risk?.length ? ` ${plural(b.risk.length, 'risk')} flagged.` : ' No risks flagged.'}`;
    case 'port': return `${b.n} contracts, ${b.cov}% of seats filled, ${b.red} need attention.`;
    case 'rec': return `${b.reqs} open requisitions for ${plural(b.seats, 'seat')}, ${b.apps} applicants in the pile, ${b.h30} hired in the last 30 days.`;
  }
  return '';
}
const top = (ws: string) => G.S.employees.filter(e => !e.assign.startsWith('c:') && areasOf(e).includes(ws) && working(e, ws)).sort((a, b) => rank(b) - rank(a))[0] || null;
const val = (o: any) => o.tier === 'vehicle' ? 0 : o.value;
function pipeSnap(e: Person) {
  const S = G.S, d = depth(e), prop = (o: any) => S.props.find(p => p.opp.id === o.id), tr = S.opps.filter(o => o.tracked);
  const groups = [tr.filter(o => o.stage === 'forecast' && !prop(o)), tr.filter(o => o.stage === 'sources' && !prop(o)), tr.filter(o => o.stage === 'rfp' && !prop(o)), S.props.filter(p => !p.submitted).map(p => p.opp), S.props.filter(p => p.submitted).map(p => p.opp)];
  const all = [...new Set(groups.flat())].filter(o => o.tier !== 'vehicle'), pw = new Map(all.map(o => [o.id, winChance(o, prop(o) || null)]));
  const stIdx = (o: any) => groups.findIndex(g => g.includes(o));
  const ask: [string, string][] = [];
  if (d > 0) for (const o of all.slice().sort((a, b) => val(b) - val(a))) {
    if (ask.length >= (d > 1 ? 4 : 2)) break;
    if (o.stage === 'rfp' && !prop(o)) ask.push(['bid', o.title]);
    else if (o.stage !== 'rfp' && rel(o.office) < B.capture.meetMinRel) ask.push(['door', o.title]);
    else if (val(o) >= B.win.kpMinValue && !o.kp) ask.push(['kp', o.title]);
    else if (o.reqPP > pastPerfCount() && !o.team) ask.push(['team', o.title]);
    else if (o.stage !== 'rfp' && !leadPerson(o, 'cap') && (o as any).lead !== 'you') ask.push(['lead', o.title]);
  }
  return { t: 'pipe', lv: d, n: all.length, st: groups.map(g => [g.length, Math.round(g.reduce((a, o) => a + val(o), 0) / 1e3)]), wr: S.stats.wins + S.stats.losses ? Math.round(S.stats.wins / (S.stats.wins + S.stats.losses) * 100) : null, w: S.stats.wins, l: S.stats.losses,
    wv: Math.round(all.reduce((a, o) => a + val(o) * (pw.get(o.id) || 0) / 100, 0)), top: all.slice().sort((a, b) => val(b) * pw.get(b.id)! - val(a) * pw.get(a.id)!).slice(0, 3 + d).map(o => [o.title, buyer(o.office)?.short || '', Math.round(val(o) / 1e3), pw.get(o.id), Math.round(o.capture), stIdx(o)]), ask };
}
function hrSnap(e: Person) {
  const S = G.S as any, E = S.employees as (Person & any)[], d = depth(e), day = S.day, n = E.length;
  const xs = (S.exits || []) as { d: number; why: string }[], x30 = xs.filter(x => day - x.d <= 30).length, x365 = xs.filter(x => day - x.d <= 365).length;
  const fresh = E.filter(p => p.hiredDay != null && day - p.hiredDay <= 90 && p.applied != null), ttf = fresh.length ? Math.round(fresh.reduce((a, p) => a + Math.max(0, p.hiredDay - p.applied), 0) / fresh.length) : null;
  const teams = new Map<string, [number, number]>(); for (const p of E) { const k = p.assign.startsWith('c:') ? 'On contracts' : (WORKSTREAMS as any)[p.assign]?.name || p.assign; const t = teams.get(k) || [0, 0]; t[0] += p.morale; t[1]++; teams.set(k, t); }
  return { t: 'hr', lv: d, n, h30: E.filter(p => p.hiredDay != null && day - p.hiredDay <= 30).length, x30, x365, att: n ? Math.round(x365 / Math.max(1, n) * 100) : 0, ttf,
    reqs: S.reqs.length, seats: S.reqs.reduce((a: number, r: any) => a + r.seats, 0), age: S.reqs.length ? Math.round(S.reqs.reduce((a: number, r: any) => a + (day - r.opened), 0) / S.reqs.length) : 0,
    mo: n ? Math.round(E.reduce((a, p) => a + p.morale, 0) / n) : 0, md: [E.filter(p => p.morale < 40).length, E.filter(p => p.morale >= 40 && p.morale < 70).length, E.filter(p => p.morale >= 70).length],
    fl: E.filter(p => p.morale < B.people.quitBelow + 8).length, bench: E.filter(p => p.assign === 'bench').length,
    tm: d > 0 ? [...teams.entries()].map(([k, [s, c]]) => [k, Math.round(s / c), c]).sort((a: any, b: any) => a[1] - b[1]).slice(0, d > 1 ? 9 : 5) : [],
    why: exitReasons().slice(0, d > 1 ? 5 : 3), low: d > 1 ? E.slice().sort((a, b) => a.morale - b.morale).slice(0, 4).filter(p => p.morale < 55).map(p => [p.name, Math.round(p.morale)]) : [] };
}
function ctrSnap(e: Person) {
  const S = G.S, live = S.contracts.filter(c => !c.terminated), d = depth(e);
  const rows = live.slice().sort((a, b) => (a.months - a.monthsDone) - (b.months - b.monthsDone)).slice(0, d > 1 ? 30 : d ? 20 : 12).map((c: any) => {
    const left = c.months - c.monthsDone, toOpt = c.months >= 24 ? 12 - (c.monthsDone % 12) : 0;
    const fl = (isStopped(c) ? 's' : '') + (left <= 3 ? 'e' : '') + (toOpt && toOpt <= 2 && left > toOpt ? 'o' : '') + (cevents().some(v => v.cid === c.id && v.kind === 'mod') ? 'm' : '') + (!c.cpars.length ? 'n' : '');
    return [c.title, buyer(c.office || c.agency)?.short || '', Math.round(c.annual / 1e3), c.monthsDone, c.months, Math.round(c.avgCpars * 10), c.cpars[c.cpars.length - 1] || 0, Math.round(coverage(c).cov * 100), fl, c.mn || 0, toOpt];
  });
  return { t: 'ctr', lv: d, n: live.length, an: Math.round(live.reduce((a, c) => a + c.annual, 0)), bl: Math.round(live.reduce((a, c) => a + c.annual * (c.months - c.monthsDone) / 12, 0)), opt: live.filter(c => c.months >= 24 && 12 - (c.monthsDone % 12) <= 2 && c.months - c.monthsDone > 2).length, end: live.filter(c => c.months - c.monthsDone <= 3).length, rows };
}
function finSnap(e: Person) {
  const S = G.S, ms = S.months, m = ms[ms.length - 1]; if (!m) return null;
  const arr = (x: any) => { const p = pnl(x); return [p.revenue, p.direct, p.fringe, p.overhead, p.ga, p.bpbd, p.operating, p.interest, p.net].map(Math.round); };
  const prev = ms[ms.length - 2], d = depth(e), q = S.arq || [], late = q.filter(x => x.due < S.day);
  const by = Object.values(m.byContract || {}).sort((a: any, b: any) => b.rev - a.rev).slice(0, d > 1 ? 8 : d ? 5 : 0).map((c: any) => [String(c.title).replace(/^Month-end billing adjustment: /, ''), Math.round(c.rev), Math.round(c.cost)]);
  const p = arr(m);
  return { t: 'fin', lv: d, m: m.m, p, pp: prev ? arr(prev) : null, cash: Math.round(S.cash), ar: Math.round(S.ar), dso: p[0] ? Math.round(S.ar / (p[0] / 30)) : 0, late: [late.length, Math.round(late.reduce((a, x) => a + x.amt, 0))], heads: m.heads, by };
}
function recSnap(e: Person) {
  const S = G.S as any, d = depth(e), day = S.day, reqs = S.reqs as any[];
  const open = S.contracts.reduce((a: number, c: Contract) => { if (c.terminated) return a; const k = coverage(c); return a + Math.max(0, k.req - k.have); }, 0);
  return { t: 'rec', lv: d, reqs: reqs.length, seats: reqs.reduce((a, r) => a + r.seats, 0), apps: reqs.reduce((a, r) => a + r.applicants.length, 0), scr: reqs.reduce((a, r) => a + r.applicants.filter((x: any) => x.known).length, 0),
    h30: S.employees.filter((p: any) => p.hiredDay != null && day - p.hiredDay <= 30).length, load: hiringLoad(), bw: hiringBandwidth(), open: Math.round(open * 10) / 10, bench: S.employees.filter((p: Person) => p.assign === 'bench').length,
    rows: reqs.slice().sort((a, b) => a.opened - b.opened).slice(0, d > 1 ? 12 : d ? 8 : 5).map(r => [r.title || FUNCTIONS[r.fn as keyof typeof FUNCTIONS].noun, r.seats, r.applicants.length, r.applicants.filter((x: any) => x.known).length, day - r.opened, r.posting]) };
}
function risksOf(c: Contract & any, cov: number, staff: Person[]) {
  const left = c.months - c.monthsDone, r: string[] = [];
  if (isStopped(c)) r.push('stop'); if (cov < 0.9) r.push('under'); if (c.cpars.length && c.cpars[c.cpars.length - 1] <= 2) r.push('cpars');
  if (cevents().some(v => v.cid === c.id && v.kind === 'escalation')) r.push('compl'); if (left <= 3) r.push('end');
  if (c.months >= 24 && 12 - (c.monthsDone % 12) <= 2 && left > 2) r.push('opt'); if (staff.filter(p => p.morale < 40).length) r.push('morale');
  return r;
}
function progSnap(c: Contract & any, e: Person) {
  const k = coverage(c), staff = G.S.employees.filter(p => p.assign === 'c:' + c.id);
  return { t: 'prog', lv: depth(e), c: c.id, ct: c.title, o: c.office || c.agency, an: Math.round(c.annual), done: c.monthsDone, mo: c.months, cov: Math.round(k.cov * 100), have: Math.round(k.have * 10) / 10, req: k.req, cp: c.cpars.slice(-6), avg: Math.round(c.avgCpars * 10), kd: c.kd || 0, mods: c.mn || 0, risk: risksOf(c, k.cov, staff), n: staff.length, mor: staff.length ? Math.round(staff.reduce((a, p) => a + p.morale, 0) / staff.length) : 0, low: staff.filter(p => p.morale < 40).length };
}
function portSnap(e: Person) {
  const S = G.S, live = S.contracts.filter(c => !c.terminated), by = new Map<string, Person[]>(); for (const p of S.employees) if (p.assign.startsWith('c:')) { const a = by.get(p.assign.slice(2)) || []; a.push(p); by.set(p.assign.slice(2), a); }
  let have = 0, req = 0, red = 0;
  const rows = live.map((c: any) => { const k = coverage(c), r = risksOf(c, k.cov, by.get(c.id) || []); have += Math.min(k.have, k.req); req += k.req; if (r.length) red++; return [c.title, Math.round(k.cov * 100), Math.round(c.avgCpars * 10), c.cpars[c.cpars.length - 1] || 0, Math.round(c.annual / 1e3), r.join(' '), c.kd || 0]; }).sort((a: any, b: any) => (b[5] ? 1 : 0) - (a[5] ? 1 : 0) || a[1] - b[1]).slice(0, 24);
  return { t: 'port', lv: depth(e), n: live.length, cov: req ? Math.round(have / req * 100) : 100, red, an: Math.round(live.reduce((a, c) => a + c.annual, 0)), kd: live.reduce((a, c: any) => a + (c.kd || 0), 0), rows };
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const PINGS: Record<string, string[]> = {
  pipe: ['Pipeline deck is in your inbox. The last slide is what I need from you.', 'Sent the pipeline deck. Worth five minutes before our next review.'],
  hr: ['HR stats pack is in your inbox. Morale and exits are on page one.'], ctr: ['Contracts status sheet sent. Option dates are in column F.'],
  fin: ['The monthly close is in your inbox. Cash and receivables are at the bottom.'], prog: ['Program status deck sent. Risks are on slide three.'], port: ['Delivery portfolio status is in your inbox. The contracts that need you are at the top.'], rec: ['Hiring funnel sent. Oldest requisitions first.'],
};
function deliver(e: Person, folder: string, name: string, kind: Doc['kind'], body: any, key: string, mail = true) {
  const S = G.S as any, id = fileDoc({ folder, name, kind, day: S.day, from: 'e:' + e.id, body, key });
  if (!mail) return;
  const h = 8.4 + h01(key + S.day) * 3;
  sendMail({ t: 'del', f: 'e:' + e.id, doc: id, k: body.t, h });
  if (S.phone && h01('pg' + key) < 0.6) { const ph = S.phone, t = 'e:' + e.id, lines = PINGS[body.t] || []; if (lines.length) { (ph.names ||= {})[t] = e.name; (ph.msgs ||= []).push({ t, k: 'dl:' + key, from: 'them', text: lines[Math.floor(h01('pl' + key) * lines.length)], d: S.day, h: Math.min(18, h + 0.2) }); } }
}
/** True on the first working day on or after day t of the month, so a date that falls on a weekend moves to Monday. */
export function monthDay(t: number, day = G.S.day): boolean { if (isWeekend(day)) return false; for (let k = 0; k < 3; k++) { if ((day - k - 1) % 30 + 1 === t) return true; if (!isWeekend(day - k - 1)) return false; } return false; }
/** Each function's deliverable goes out on its own day of the month, when someone holds the role. */
function deliverables() {
  const S = G.S as any, day = S.day, dm = (day - 1) % 30 + 1, mon = Math.floor((day - 1) / 30) + 1, when = dateLabel(day, { month: 'short', day: 'numeric', year: 'numeric' });
  const period = (d0 = day) => { const g = gameDate(d0); return `${MONTHS[g.getMonth()]} ${g.getFullYear()}`; };
  if (isWeekend(day)) return;
  const bd = top('bd');
  if (bd && (bd.fn === 'bd' || bd.fn === 'mkt') && S.opps.some((o: any) => o.tracked)) {
    const weekly = !!roleOf(bd).lead;
    if (weekly ? day % 7 === 1 : monthDay(3)) deliver(bd, 'del/bd', `Pipeline review, ${when}.deck`, 'slides', pipeSnap(bd), `pipe:${weekly ? Math.floor(day / 7) % 14 : 'm' + mon % 14}`);
  }
  if (monthDay(4)) { const e = top('hr'); if (e && S.employees.length >= 3) deliver(e, 'del/hr', `HR stats pack, ${period()}.qdoc`, 'doc', hrSnap(e), `hr:${mon % 12}`); }
  if (monthDay(5)) { const e = top('contracts'); if (e && S.contracts.length) deliver(e, 'del/contracts', `Contracts status, ${period()}.tab`, 'sheet', ctrSnap(e), `ctr:${mon % 6}`); }
  if (monthDay(2)) { const e = top('finance'), b = e && finSnap(e); if (e && b) { deliver(e, 'del/finance', `Monthly close, month ${b.m}.tab`, 'sheet', b, `fin:${b.m % 12}`); } }
  if (monthDay(8)) { const e = top('recruit'); if (e && (S.reqs.length || S.contracts.length)) deliver(e, 'del/recruit', `Hiring funnel, ${period()}.tab`, 'sheet', recSnap(e), `rec:${mon % 12}`); }
  if (monthDay(6) && S.contracts.length) {
    const O = org(), coo = S.employees.find((e: Person) => isCOO(e) && !e.assign.startsWith('c:'));
    if (coo) deliver(coo, 'del/delivery', `Delivery portfolio status, ${period()}.deck`, 'slides', portSnap(coo), `port:${mon % 12}`);
    // program managers on a contract send their own status; the five largest reach your inbox, the rest are filed
    const pms = (S.contracts as Contract[]).filter(c => !c.terminated).map(c => ({ c, e: (O.groups.get('c:' + c.id) || []).find(p => p.fn === 'pm' && lvi(p) >= 2) })).filter(x => x.e).sort((a, b) => b.c.annual - a.c.annual).slice(0, 12);
    pms.forEach((x, i) => deliver(x.e!, 'ctr/' + x.c.id, `Program status, ${period()}.deck`, 'slides', progSnap(x.c, x.e!), `prog:${x.c.id}:${mon % 4}`, i < (coo ? 2 : 5)));
  }
}

// ---------- the daily pass ----------
export function dailyReports() {
  const S = G.S as any;
  if (!S.employees.length && !S.contracts.length && !S.mail) return;
  watchContracts();
  if (!isWeekend(S.day)) recordDay();
  if (S.day % 7 === 5 && S.employees.length) closeWeek();
  deliverables();
  autoFile();
  if (S.day % 3 === 0) pruneMail();
}

// ---------- virtual folders: weeks, people, contracts ----------
const wrName = (d: number) => `Week ending ${dateLabel(d, { month: 'short', day: 'numeric', year: 'numeric' })}`;
let listC: { k: string; v: Doc[] } | null = null;
provide({
  folders(parent) {
    const S = G.S;
    if (parent === 'wr') return weeklyStore().w.slice().reverse().map(W => ({ id: 'wr/' + W.d, name: wrName(W.d), parent: 'wr', what: `${W.co.n} reports` }));
    if (parent === 'people') return S.employees.slice().sort((a, b) => a.name.localeCompare(b.name)).map(e => ({ id: 'people/' + e.id, name: e.name, parent: 'people', what: titleOf(e) }));
    if (parent === 'ctr') return S.contracts.map(c => ({ id: 'ctr/' + c.id, name: c.title, parent: 'ctr', what: buyer(c.office || c.agency)?.short || '' }));
    return [] as FolderDef[];
  },
  name(f) {
    if (f.startsWith('wr/')) return wrName(+f.slice(3));
    if (f.startsWith('people/')) return personName(f.slice(7)).name;
    if (f.startsWith('ctr/')) return G.S.contracts.find(c => c.id === f.slice(4))?.title || 'Finished contract';
    return null;
  },
  list(folder) {
    const S = G.S as any, k = `${folder}|${S.day}|${weeklyStore().w.length}|${S.employees.length}`;
    if (listC && listC.k === k) return listC.v;
    let v: Doc[] = [];
    if (folder === 'wr') v = weeklyStore().old.slice(-60).map(o => wrcDoc(o.d as number, 'wr'));
    else if (folder.startsWith('wr/')) {
      const W = weekByDay(+folder.slice(3));
      if (W) {
        v.push(wrcDoc(W.d, folder));
        const mgrs = new Set<string>(); for (const a in W.g) { const g = W.g[a]; if (g.l) mgrs.add(g.l); if (g.m) mgrs.add(g.m); }
        for (const m of mgrs) v.push({ id: `wrt:${W.d}:${m}`, folder, name: `Team roll-up, ${personName(m).name}.qdoc`, kind: 'doc', day: W.d, from: 'e:' + m, body: { t: 'wrt', w: W.d, m }, tag: 'Roll-up' });
        for (const id of widx(W).keys()) v.push(wrDoc(W, id, folder));
      }
    } else if (folder.startsWith('people/')) {
      const id = folder.slice(7), e = S.employees.find((x: Person) => x.id === id);
      if (e) { const hd = e.hiredDay ?? 1; v.push({ id: 'offer:' + id, folder, name: `Offer letter, ${e.name}.pdf`, kind: 'pdf', day: hd, body: { t: 'offer', e: id }, tag: 'Signed' }, { id: 'onb:' + id, folder, name: `Onboarding paperwork, ${e.name}.pdf`, kind: 'pdf', day: hd, body: { t: 'onb', e: id }, tag: S.day - hd >= 7 ? 'Complete' : 'In progress' }); }
      for (const W of weeklyStore().w) if (widx(W).has(id)) v.push(wrDoc(W, id, folder));
    } else if (folder.startsWith('ctr/')) {
      const c = S.contracts.find((x: Contract) => x.id === folder.slice(4));
      if (c) { v.push({ id: 'award:' + c.id, folder, name: `Notice of award, ${c.title}.pdf`, kind: 'pdf', day: c.startDay, from: 'o:' + (c.office || c.agency), body: { t: 'award', c: c.id }, tag: 'Award' }, { id: 'dstat:' + c.id, folder, name: `Delivery statistics, ${c.title}.tab`, kind: 'sheet', day: S.day, body: { t: 'dstat', c: c.id }, tag: 'Live' });
        if (c.cpars.length) v.push({ id: 'cparsh:' + c.id, folder, name: `CPARS history, ${c.title}.pdf`, kind: 'pdf', day: S.day, body: { t: 'cparsh', c: c.id }, tag: 'CPARS ' + CPARS[Math.round(c.avgCpars)] }); }
    }
    listC = { k, v }; return v;
  },
  get(id) {
    const [p, a, b] = id.split(':');
    if (p === 'wr') { const W = weekByDay(+a); return W && widx(W).has(b) ? wrDoc(W, b, 'wr/' + a) : null; }
    if (p === 'wrt') return weekByDay(+a) ? { id, folder: 'wr/' + a, name: `Team roll-up, ${personName(b).name}.qdoc`, kind: 'doc', day: +a, from: 'e:' + b, body: { t: 'wrt', w: +a, m: b } } : null;
    if (p === 'wrc') return companyWeek(+a) ? wrcDoc(+a, weekByDay(+a) ? 'wr/' + a : 'wr') : null;
    if (p === 'offer' || p === 'onb') { const e: any = G.S.employees.find(x => x.id === a); return e ? { id, folder: 'people/' + a, name: `${p === 'offer' ? 'Offer letter' : 'Onboarding paperwork'}, ${e.name}.pdf`, kind: 'pdf', day: e.hiredDay ?? 1, body: { t: p, e: a } } : null; }
    if (p === 'award' || p === 'dstat' || p === 'cparsh') { const c = G.S.contracts.find(x => x.id === a); return c ? { id, folder: 'ctr/' + a, name: `${p === 'award' ? 'Notice of award' : p === 'dstat' ? 'Delivery statistics' : 'CPARS history'}, ${c.title}.${p === 'dstat' ? 'tab' : 'pdf'}`, kind: p === 'dstat' ? 'sheet' : 'pdf', day: p === 'award' ? c.startDay : G.S.day, body: { t: p, c: a } } : null; }
    return null;
  },
});
function wrDoc(W: Week, id: string, folder: string): Doc { const x = widx(W).get(id)!, idle = !((x.r.b as number) || (x.r.wk as number)); return { id: `wr:${W.d}:${id}`, folder, name: `${personName(id).name}, weekly report.qdoc`, kind: 'doc', day: W.d, from: 'e:' + id, body: { t: 'wr', w: W.d, e: id }, tag: idle ? 'Idle' : undefined }; }
function wrcDoc(d: number, folder: string): Doc { return { id: 'wrc:' + d, folder, name: `Company summary, ${wrName(d).toLowerCase()}.qdoc`, kind: 'doc', day: d, body: { t: 'wrc', w: d }, tag: 'Summary' }; }
