// Executives: hidden traits, the leadership layer and its story.
// - Everyone hired at director and above has a profile: competence, integrity, ambition, loyalty and a leadership
//   style, plus a rare hidden flag (shady, toxic, cuts corners). Candidates show only hints. An interview reveals
//   competence and style, a reference check reveals integrity and loyalty (and sometimes the flag), and time on
//   the job reveals the rest.
// - A strong executive makes their own function stronger and lifts the people under them (reporting lines come
//   from org() in reports.ts). A weak or flagged one drags them down: toxic managers cost morale, shady ones pad
//   their weekly reports (the padded lines are recorded so a CFO, a controller, an audit or an HR investigation
//   can catch them), people who cut corners cause compliance findings, and a disloyal one takes people with them.
// - Executives bring requests, disagreements and personal moments as mail plus a decision in People, Leadership.
// - The COO is the one mandatory hire: once delivery is too big to run yourself, quality slips each month until
//   you hire one. Hiring the COO is a scripted moment.
// - Level locks for senior hiring, position types (corporate, contract, proposal) and the talent bench from lost
//   proposals also live here.
import { G, log, money, toast, isWeekend, changed, modal } from './ctx';
import { LEVELS } from '../config/balance';
import { LEVEL_IDS, titlesFor, nextLevel } from '../config/positions';
import { FUNCTIONS, type FnId } from '../config/content';
import { roleOf } from './roles';
import { org, sendMail, h01, weeklyStore } from './reports';
import { titleOf, isCOO, staffChanged, levelOf } from './derived';
import { adminTask } from './actions';
import { openReq, fire, joinHooks, offboard } from './people';
import { post } from '../core/ledger';
import { teamStat } from './roles';
import type { Person, Req } from '../core/state';

const LVI = (l: string) => LEVEL_IDS.indexOf(l as 'mid');
const DIR = LVI('director');
export const isExecLevel = (lv: string) => LVI(lv) >= DIR;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const first = (e: { name: string }) => e.name.split(' ')[0];

// ---------- traits ----------
export type Style = 'coach' | 'driver' | 'visionary' | 'steady' | 'micro' | 'political';
export type Flag = 'shady' | 'toxic' | 'corners';
export interface XT { c: number; i: number; a: number; l: number; st: Style; flag?: Flag; rv: Record<string, number>; ref?: number; refq?: number; int?: number; pip?: { s: number; u: number }; caught?: number; warned?: number; fud?: { d: number; k: string; real: number; said: number }[]; hook?: number; leave?: number }
export const STYLE: Record<Style, { name: string; text: string; out: number; mor: number }> = {
  coach: { name: 'Coach', text: 'Develops people. Their team is happier and grows a little faster.', out: 0.01, mor: 3 },
  driver: { name: 'Driver', text: 'Pushes hard. Their team gets more done and is a little less happy.', out: 0.04, mor: -2 },
  visionary: { name: 'Visionary', text: 'Sets a clear direction. Their own work is stronger and the team follows.', out: 0.02, mor: 1 },
  steady: { name: 'Steady hand', text: 'Calm and predictable. A small lift in output and morale.', out: 0.02, mor: 1 },
  micro: { name: 'Micromanager', text: 'Checks everything. Their team gets less done and resents it.', out: -0.03, mor: -2 },
  political: { name: 'Political', text: 'Manages up. Good with you, less so with their team, and keeps an eye on a bigger title.', out: 0, mor: -1 },
};
export const FLAG_TEXT: Record<Flag, string> = {
  shady: 'Shady: pads their weekly numbers and may take money that is not theirs.',
  toxic: 'Toxic: their team is miserable and people quit.',
  corners: 'Cuts corners: skips the boring compliance steps, which leads to findings and fines.',
};
export const TRAIT_NAME: Record<string, string> = { c: 'Competence', i: 'Integrity', a: 'Ambition', l: 'Loyalty', st: 'Leadership style', flag: 'Red flags' };
/** Traits are set at hire from the person's id, so a candidate's profile is fixed and old saves get one too. */
function gen(e: Person): XT {
  const u = (k: string) => h01(e.id + '|x' + k);
  const c = clamp(Math.round(e.skill + (u('c') - 0.5) * 4), 1, 10);
  const i = clamp(Math.round(3 + u('i') * 7.4 - (u('i2') < 0.12 ? 3 : 0)), 1, 10);
  const a = clamp(Math.round(2 + u('a') * 8.5), 1, 10), l = clamp(Math.round(2 + u('l') * 8.5), 1, 10);
  const st = (['coach', 'driver', 'visionary', 'steady', 'steady', 'micro', 'political', 'coach'] as Style[])[Math.floor(u('s') * 8)];
  let flag: Flag | undefined;
  if (i <= 3 && u('f') < 0.7) flag = 'shady'; else if (i <= 4 && u('f') < 0.55) flag = 'corners';
  else if (u('t') < (st === 'driver' || st === 'micro' ? 0.14 : 0.04)) flag = 'toxic';
  return { c, i, a, l, st, ...(flag ? { flag } : {}), rv: {} };
}
/** The profile of a director-and-up person, created on first look. Null for everyone else. */
export function xt(e: Person | null | undefined): XT | null {
  if (!e || !isExecLevel(e.level)) return null;
  const x = e as any; if (x.xt) return x.xt;
  const t = gen(e);
  // people already on staff in an old save: time on the job has shown what it shows
  if (e.hiredDay != null && G.S && G.S.employees.includes(e)) for (const [k, d] of Object.entries(REVEAL_DAYS)) if (G.S.day - e.hiredDay >= d) t.rv[k] = G.S.day;
  return (x.xt = t);
}
const REVEAL_DAYS: Record<string, number> = { st: 14, c: 30, a: 60, l: 90, i: 120 };
export const xknows = (e: Person, k: string) => { const t = xt(e); return !!t && t.rv[k] != null; };
function reveal(e: Person, ...ks: string[]) { const t = xt(e); if (!t) return; for (const k of ks) if (t.rv[k] == null) t.rv[k] = G.S.day; }
/** What you can see of a profile: known traits by value, unknown ones as a hint. */
export function profileView(e: Person) {
  const t = xt(e); if (!t) return null;
  const word = (v: number) => v >= 8 ? 'high' : v >= 6 ? 'good' : v >= 4 ? 'middling' : 'low';
  const rows: { k: string; name: string; known: boolean; value: string; hint: string; bad?: boolean }[] = [];
  for (const k of ['c', 'st', 'i', 'a', 'l']) {
    const known = t.rv[k] != null;
    const value = k === 'st' ? STYLE[t.st].name : `${(t as any)[k]} of 10 (${word((t as any)[k])})`;
    rows.push({ k, name: TRAIT_NAME[k], known, value: known ? value : '', hint: known ? (k === 'st' ? STYLE[t.st].text : '') : hintFor(e, t, k), bad: known && (k === 'st' ? t.st === 'micro' : (t as any)[k] <= 3) });
  }
  const flagKnown = t.rv.flag != null;
  return { rows, flag: flagKnown ? (t.flag ? FLAG_TEXT[t.flag] : 'None found') : '', flagKnown, hasFlag: !!t.flag && flagKnown, pip: t.pip, caught: t.caught, refDone: t.ref != null, refQueued: t.refq != null && t.ref == null, intDone: t.int != null };
}
function hintFor(e: Person, t: XT, k: string): string {
  const u = (s: string) => h01(e.id + '|h' + s), noisy = (v: number) => v + (u(k) - 0.5) * 4;
  if (k === 'c') { const v = noisy(t.c); return v >= 7 ? 'Resume: led a large team at a well-known prime' : v >= 4.5 ? 'Resume: solid track record at mid-size firms' : 'Resume: titles grew faster than the teams they ran'; }
  if (k === 'st') { const v = u('st'); return t.st === 'micro' || t.st === 'coach' ? (v < 0.5 ? 'Calls themself very hands-on' : 'Talks a lot about their people') : t.st === 'driver' || t.st === 'political' ? (v < 0.5 ? 'Talks a lot about results and wins' : 'Knows everyone, mentions it often') : 'Comes across calm and organized'; }
  if (k === 'l') { const v = noisy(t.l); return v >= 6.5 ? 'Long tenures: 6 to 9 years per job' : v >= 4 ? 'Average tenures: about 4 years per job' : 'Short stints: four jobs in eight years'; }
  if (k === 'a') { const v = noisy(t.a); return v >= 6.5 ? 'Asked twice about the path to the next title' : 'Did not ask about promotion'; }
  if (k === 'i') { const v = noisy(t.i); return v >= 6 ? 'Gave specific, checkable numbers' : 'Numbers on the resume are round and hard to check'; }
  return '';
}

// ---------- interviews and reference checks ----------
export const EXEC_INT = { e: 10, h: 1.5 }, EXEC_REF = { e: 6, h: 1 };
const findApplicant = (id: string): Person | null => { const S = G.S; for (const r of S.reqs) { const a = r.applicants.find(x => x.id === id); if (a) return a; } return S.candidates.find(x => x.id === id) || S.employees.find(x => x.id === id) || null; };
/** A founder interview with a senior candidate: real skill, competence and leadership style. */
export function execInterview(id: string) {
  const a = findApplicant(id), t = xt(a); if (!a || !t) return 'They are no longer in your pipeline.';
  if (t.int != null) return 'You already interviewed them.';
  const err = adminTask('Executive interview', EXEC_INT.e, EXEC_INT.h); if (err) return err;
  t.int = G.S.day; a.known = true; reveal(a, 'c', 'st');
  log(`You interviewed ${a.name} for ${titleOf(a)}: skill ${a.skill}/10, competence ${t.c}/10, leadership style ${STYLE[t.st].name.toLowerCase()}.`);
  changed(); return '';
}
/** Who on staff can run reference checks for you: anyone working in HR or recruiting. */
export function refChecker(): Person | null {
  return G.S.employees.filter(e => (e.assign === 'hr' || e.assign === 'recruit') && LVI(e.level) >= 1).sort((a, b) => LVI(b.level) * 10 + b.skill - (LVI(a.level) * 10 + a.skill))[0] || null;
}
/** Reference checks: you call them yourself (energy, an hour) or HR and recruiting staff do it in two days. */
export function refCheck(id: string, self = false) {
  const a = findApplicant(id), t = xt(a); if (!a || !t) return 'They are no longer in your pipeline.';
  if (t.ref != null) return 'References are already checked.';
  const hr = refChecker();
  if (!self && hr) { if (t.refq != null) return 'Already in progress.'; t.refq = G.S.day + 2; log(`${hr.name} (${titleOf(hr)}) is calling ${a.name}'s references. Results in two days.`); changed(); return ''; }
  const err = adminTask('Reference calls', EXEC_REF.e, EXEC_REF.h); if (err) return err;
  doRefs(a, t, null); changed(); return '';
}
function doRefs(a: Person, t: XT, by: Person | null) {
  t.ref = G.S.day; reveal(a, 'i', 'l');
  const skill = by ? by.skill : G.S.player.skills.lead;
  const catchP = 0.45 + skill * 0.04;
  let flagLine = '';
  if (t.flag && h01(a.id + 'refflag') < catchP) { reveal(a, 'flag'); flagLine = { shady: ' One former colleague hinted at expense reports that did not add up.', toxic: ' Two references said people left their team in droves.', corners: ' A former boss said they skipped compliance steps to hit dates.' }[t.flag]; }
  else if (!t.flag && h01(a.id + 'refclean') < catchP) { reveal(a, 'flag'); flagLine = ' Nobody had a bad word to say.'; }
  const txt = `References for ${a.name}: integrity ${t.i}/10, loyalty ${t.l}/10.${flagLine}`;
  log(by ? `${by.name} finished reference checks. ${txt}` : `You called the references. ${txt}`, t.flag && t.rv.flag != null ? 'bad' : '');
  if (by) sendMail({ t: 'note', f: 'e:' + by.id, s: `References: ${a.name}`, b: `${txt}\n\nThe full profile is on their application in People, Hiring.`, h: Math.min(17.5, G.S.hour + 1) });
}

// ---------- reporting lines and what leaders do to their people ----------
interface Lead { k: string; out: Map<string, number>; mor: Map<string, [string, number]>; own: Map<string, number>; under: Map<string, string[]> }
let leadC: Lead | null = null;
function leadership(): Lead {
  const S = G.S, O = org(); if (leadC && leadC.k === O.k) return leadC;
  const out = new Map<string, number>(), mor = new Map<string, [string, number]>(), own = new Map<string, number>(), under = new Map<string, string[]>();
  const byId = new Map(S.employees.map(e => [e.id, e]));
  // company-wide: an IT executive keeps tools and accounts working for everyone
  let it = 0; for (const e of S.employees) { const f = roleOf(e).fx['x.it']; if (f) it += f * levelOf(e.level).out * (0.6 + e.skill * 0.08); }
  const itBoost = Math.min(0.04, 0.008 * it);
  for (const e of S.employees) {
    const t = xt(e); if (t) own.set(e.id, (0.7 + t.c * 0.06 + (t.st === 'visionary' ? 0.05 : 0)) * (t.pip ? 0.9 : 1));
    // walk up the chain: the nearest executive counts fully, the next one half
    let m = O.mgr.get(e.id) || '', w = 1, o = 0, mo = 0, lbl = '', hops = 0;
    while (m && hops < 6) {
      const b = byId.get(m); if (!b) break; const bt = xt(b);
      if (bt) {
        const s = STYLE[bt.st]; o += w * ((bt.c - 5) * 0.01 + s.out); const mm = w * (s.mor + (bt.flag === 'toxic' ? -6 : 0) + (bt.pip ? -1 : 0));
        if (Math.abs(mm) > Math.abs(mo)) lbl = `Working under ${b.name} (${STYLE[bt.st].name.toLowerCase()}${bt.flag === 'toxic' && bt.rv.flag != null ? ', toxic' : ''})`;
        mo += mm; w *= 0.5; let u = under.get(b.id); if (!u) under.set(b.id, u = []); u.push(e.id);
      }
      m = O.mgr.get(m) || ''; hops++;
    }
    const v = clamp(o, -0.08, 0.08) + itBoost; if (v) out.set(e.id, v);
    if (Math.round(mo)) mor.set(e.id, [lbl, clamp(Math.round(mo * 10) / 10, -8, 6)]);
  }
  return (leadC = { k: O.k, out, mor, own, under });
}
/** Output multiplier for a person: their own competence if they are an executive, plus what their bosses add. */
export function execOutMult(e: Person) { if (!G.S || !G.S.employees.length) return 1; const L = leadership(); return (L.own.get(e.id) ?? 1) * (1 + (L.out.get(e.id) || 0)); }
/** Morale from the executives above this person (a coach lifts it, a toxic boss drags it down). */
export function execMorale(e: Person): [string, number] | null { if (!G.S || !G.S.employees.length) return null; return leadership().mor.get(e.id) || null; }
/** Everyone under an executive, at any depth. */
export const execOrg = (eid: string) => leadership().under.get(eid) || [];
/** What an executive is doing to the people under them, in numbers, for the Leadership view. */
export function execImpact(e: Person) {
  const t = xt(e); if (!t) return null; const L = leadership(), ids = L.under.get(e.id) || [];
  const s = STYLE[t.st], o = (t.c - 5) * 0.01 + s.out, m = s.mor + (t.flag === 'toxic' ? -6 : 0) + (t.pip ? -1 : 0);
  return { n: ids.length, own: L.own.get(e.id) ?? 1, out: o, mor: m };
}

// ---------- level locks: what a senior hire needs from the company ----------
const LOCKS: Record<string, [number, number]> = { director: [15, 35], vp: [25, 45], svp: [40, 55], c: [50, 70] }; // [employees, or reputation]
export const isCOOTitle = (fn: FnId, level: string, title?: string) => level === 'c' && (fn === 'pm' || /operating/i.test(title || ''));
/** Why you cannot hire at this level yet, in plain words, or '' when you can. */
export function levelLock(fn: FnId, level: string, title?: string): string {
  const S = G.S, L = levelOf(level), n = S.employees.length, rep = Math.floor(S.rep);
  if (isCOOTitle(fn, level, title)) {
    if (S.employees.some(e => isCOO(e))) return 'You already have a COO.';
    if (cooNeeded() || rep >= 70 || n >= LOCKS.c[0]) return '';
    const b = billable();
    return `Unlocks when delivery outgrows you: ${COO_AT.staff} people billing on contracts, or ${COO_AT.contracts} active contracts with ${COO_AT.withStaff} billing. You have ${b} billing on ${liveContracts()} contracts.`;
  }
  const lk = LOCKS[level];
  if (lk) { if (n >= lk[0] || rep >= lk[1]) return ''; return `Needs ${lk[0]} employees (you have ${n}) or reputation ${lk[1]} (you have ${rep}).`; }
  if (S.rep < L.rep) return `Needs reputation ${L.rep} (you have ${rep}).`;
  return '';
}
/** Small firms pay executives less than big ones: a first COO at 30 people earns about half of a big firm's. */
export function execPayFactor(level: string) {
  const n = G.S ? G.S.employees.length : 100;
  if (level === 'c' || level === 'svp') return Math.min(1, 0.35 + n / 200);
  if (level === 'vp') return Math.min(1, 0.7 + n / 300);
  return 1;
}

// ---------- the COO: the one mandatory hire ----------
export const COO_AT = { staff: 30, contracts: 16, withStaff: 24, slip: 0.05, slipMax: 0.3 };
const billable = () => G.S.employees.filter(e => e.assign.startsWith('c:')).length;
const liveContracts = () => G.S.contracts.filter(c => !c.terminated).length;
export const cooNeeded = () => billable() >= COO_AT.staff || (liveContracts() >= COO_AT.contracts && billable() >= COO_AT.withStaff);
export const hasCOO = () => G.S.employees.some(e => isCOO(e));
export function cooState(): { need?: number; done?: number; slip: number; shown?: number; nag?: number; who?: string } { const S = G.S as any; return (S.coo ||= { slip: 0 }); }
/** CPARS lost on every contract each month you run delivery yourself past the threshold. */
export const cooSlip = () => (G.S as any).coo?.slip || 0;
const ADVISOR = () => (G.S as any).story ? 'x:Dana Whitfield|Your mentor' : 'x:Ray Okafor|Board advisor';
function cooDaily() {
  const S = G.S, st = cooState();
  if (st.done) return;
  if (hasCOO()) { onCOO(S.employees.find(e => isCOO(e))!); return; }
  if (!st.need && cooNeeded()) {
    st.need = S.day; st.nag = S.day;
    sendMail({ t: 'note', f: ADVISOR(), s: 'You need a COO', h: 9.2, b: `You have ${billable()} people billing on ${liveContracts()} contracts. That is past the point where one founder can watch delivery and still sell. From here, every month without a chief operating officer costs you a little quality on every contract: customers notice the gaps before you do.\n\nPost the job in People, Hiring: Program delivery, Chief Operating Officer. The role is unlocked now. A good COO takes delivery off your plate, covers contracts, finance, HR, recruiting and operations at half strength, and fills open seats from the bench.` });
    log('Delivery has outgrown you. Hire a chief operating officer: until you do, quality slips a little every month.', 'big');
  }
  if (st.need && (S.day - st.need) % 30 === 29) {
    st.slip = Math.min(COO_AT.slipMax, Math.round((st.slip + COO_AT.slip) * 100) / 100);
    if (S.day - (st.nag || 0) >= 58) { st.nag = S.day; sendMail({ t: 'note', f: ADVISOR(), s: 'Still no COO', h: 9.4, b: `Your contracts are now ${st.slip.toFixed(2)} CPARS points worse every month than they would be with someone running delivery. It stops the day a COO starts. People, Hiring, Program delivery.` }); }
  }
}
/** Called when anyone joins: a new COO is the scripted moment, right away. */
export function execHired(e: Person) { if (isCOO(e) && !cooState().done) onCOO(e); }
/** The scripted moment: delivery moves under the new COO. */
function onCOO(e: Person) {
  const S = G.S, st = cooState(); if (st.done) return;
  st.done = S.day; st.who = e.id; const lost = st.slip; st.slip = 0;
  if (e.assign === 'bench' || e.assign.startsWith('c:')) { e.assign = 'ops'; staffChanged(); }
  const n = billable(), c = liveContracts();
  log(`${e.name} is your chief operating officer. Delivery now runs through them: ${n} people on ${c} contracts report up to ${first(e)}.`, 'big');
  sendMail({ t: 'note', f: 'e:' + e.id, s: 'First week as COO', h: Math.min(17, S.hour + 0.5), b: `Thanks for bringing me on. Here is how I will run it.\n\nEvery contract lead reports to me now, and so do contracts, finance, HR, recruiting and operations. I cover those teams at half strength until each has a leader of its own. I will move bench people into open seats myself and handle customer issues before they reach you.${lost ? `\n\nWe have been losing about ${lost.toFixed(2)} CPARS points a month on every contract. That stops now.` : ''}\n\nYou will hear from me in a weekly report that covers the whole delivery organization. Your time is better spent on customers and growth.\n\n${e.name}` });
  if (!G.instant) modal(`${e.name} is your COO`, `Delivery has a leader who is not you. Every contract lead now reports to ${first(e)}, and so do contracts, finance, HR, recruiting and operations until each has an executive of its own. The org chart has been reorganized around them.\n\nWhat changes: ${first(e)} oversees every contract (CPARS rise everywhere), moves bench staff into open seats, handles customer issues, and covers the back office at half strength.${lost ? ` The ${lost.toFixed(2)} CPARS a month you were losing without one stops today.` : ''} You will hear about delivery from ${first(e)}'s weekly report instead of from every program.\n\nYour job now: customers, growth and the people you hire next.`, true);
}

// ---------- weekly reports that do not add up ----------
const FUDGE_KEYS = ['pts', 'found', 'qualified', 'cap', 'hires', 'submitted', 'reviews', 'meets', 'issues', 'opened'];
export const FUDGE_NAME: Record<string, string> = { pts: 'points of proposal progress', found: 'leads found', qualified: 'pursuits qualified', cap: 'capture points', hires: 'hires', submitted: 'proposals submitted', reviews: 'color reviews', meets: 'customer meetings', issues: 'customer issues handled', opened: 'requisitions opened' };
/** Is this person padding their reports right now? Shady executives do it every week, corner-cutters some weeks. */
function fudges(e: Person, d: number) { const t = xt(e); if (!t || !t.flag || t.flag === 'toxic' || t.pip || (t.caught && d - t.caught < 365)) return 0; if (t.flag === 'corners' && h01(e.id + 'fw' + d) < 0.5) return 0; return Math.round((1.3 + h01(e.id + 'fk' + d) * 0.5) * 100) / 100; }
/** Called by closeWeek with the new week record: mark who padded it and by how much (W.f), and keep the evidence. */
export function fudgeWeek(W: any) {
  const S = G.S; const f: Record<string, number> = {};
  for (const e of S.employees) { if (!isExecLevel(e.level)) continue; const k = fudges(e, W.d); if (k) f[e.id] = k; }
  if (Object.keys(f).length) W.f = f;
}
/** Inflate a record the way a padding executive would report it. Returns the inflated copy and what changed. */
export function fudgeRec(r: Record<string, any>, k: number): { r: Record<string, any>; changed: { k: string; real: number; said: number }[] } {
  const out = { ...r }, ch: { k: string; real: number; said: number }[] = [];
  for (const key of FUDGE_KEYS) { const v0 = r[key]; if (typeof v0 === 'number' && v0 > 0) { const v = Math.round(v0 * 10) / 10; const s = key === 'cap' || key === 'pts' ? Math.round(v * k * 10) / 10 : Math.max(v + 1, Math.round(v * k)); out[key] = s; ch.push({ k: key, real: v, said: s }); } }
  return { r: out, changed: ch };
}
/** Evidence: what each padding executive said against what the system recorded, from the weeks on file. */
export function fudgeEvidence(eid: string) {
  const out: { d: number; k: string; real: number; said: number }[] = [];
  for (const W of weeklyStore().w as any[]) {
    const k = W.f?.[eid]; if (!k) continue;
    const tot: Record<string, number> = {};
    for (const a in W.g) { const g = W.g[a]; if (g.l !== eid && g.m !== eid && !g.q.some((q: any) => q[1].split(' ').includes(eid))) continue; for (const q of g.q) { const n = q[1].split(' ').length; for (const key of FUDGE_KEYS) if (typeof q[0][key] === 'number') tot[key] = (tot[key] || 0) + q[0][key] * n; } }
    for (const c of fudgeRec(tot, k).changed) out.push({ d: W.d, ...c });
  }
  return out;
}
function pctRange(ev: { real: number; said: number }[]) {
  const p = ev.filter(x => x.real > 0).map(x => Math.round((x.said / x.real - 1) * 100)); if (!p.length) return 'a wide margin';
  const lo = Math.min(...p), hi = Math.max(...p); return lo === hi ? `${lo} percent` : `${lo} to ${hi} percent`;
}
function catchFudge(e: Person, by: string, how: string) {
  const t = xt(e)!, ev = fudgeEvidence(e.id); if (!ev.length) return false;
  t.caught = G.S.day; reveal(e, 'flag', 'i');
  const ex = ev.slice(-3).map(x => `${FUDGE_NAME[x.k]}: reported ${x.said}, the records show ${x.real}`).join('; ');
  sendMail({ t: 'note', f: by, s: `${e.name}'s numbers do not match`, h: Math.min(17.5, G.S.hour + 1), b: `${how} ${e.name}'s weekly reports overstate their team's results. ${ex}. Across ${new Set(ev.map(x => x.d)).size} week${new Set(ev.map(x => x.d)).size === 1 ? '' : 's'} on file they overstated by ${pctRange(ev)}.\n\nThe padded lines are marked in their reports in Files, Weekly reports. Your call on what happens next: it is waiting in People, Leadership.` });
  log(`${how} ${e.name} (${titleOf(e)}) has been padding their weekly reports.`, 'bad');
  addHook(e, 'caught', 21);
  return true;
}
/** Founder audit: go through an executive's numbers yourself. */
export const AUDIT = { e: 12, h: 2 };
export function auditExec(eid: string) {
  const e = G.S.employees.find(x => x.id === eid), t = xt(e); if (!e || !t) return 'They no longer work here.';
  if ((t as any).aud === G.S.day) return 'You already went through their numbers today.';
  const err = adminTask('Auditing a weekly report', AUDIT.e, AUDIT.h); if (err) return err;
  (t as any).aud = G.S.day;
  if (catchFudge(e, 'x:Audit notes|Your own review', 'You checked their reports against the records.')) return '';
  log(`You checked ${e.name}'s weekly reports against the records. Everything adds up.`, 'good'); reveal(e, 'i'); changed(); return '';
}

// ---------- story hooks: requests, disagreements and personal moments ----------
export interface XD { id: string; eid: string; k: string; title: string; text: string; opts: { label: string; note: string }[]; until: number; d: number; e2?: string; data?: any }
export const execDecisions = (): XD[] => ((G.S as any).xd ||= []);
function addHook(e: Person, k: string, days = 10, e2?: Person) {
  const S = G.S, L = execDecisions(); if (L.some(d => d.eid === e.id && d.k === k)) return;
  const h = HOOKS[k]; if (!h) return;
  const ctx = { e, e2, t: xt(e)! };
  const d: XD = { id: G.rng.id(), eid: e.id, k, title: h.title(ctx), text: h.text(ctx), opts: h.opts(ctx), until: S.day + days, d: S.day, ...(e2 ? { e2: e2.id } : {}) };
  L.push(d); xt(e)!.hook = S.day;
  sendMail({ t: 'note', f: h.from === 'hr' ? (refChecker() ? 'e:' + refChecker()!.id : 'e:' + e.id) : 'e:' + e.id, s: d.title, h: Math.min(17.5, Math.max(9, S.hour + 0.3)), b: `${d.text}\n\nYour options are in People, Leadership. If you do not decide within ${d.until - S.day} days, the last option happens on its own.` });
}
type HCtx = { e: Person; e2?: Person; t: XT };
const HOOKS: Record<string, { from?: 'hr'; title: (c: HCtx) => string; text: (c: HCtx) => string; opts: (c: HCtx) => { label: string; note: string }[]; go: (c: HCtx, i: number, d: XD) => string }> = {
  raise: { title: c => `${first(c.e)} wants a raise`, text: c => `${c.e.name} asked for 12% more (${money(Math.round(c.e.salary * 0.12))} a year). They point to their team's results and say they have been approached by a competitor.`,
    opts: () => [{ label: 'Give the full 12%', note: 'Morale up, loyalty up.' }, { label: 'Counter at 6%', note: 'Usually accepted, a little grumbling.' }, { label: 'Say no for now', note: 'Morale down. An ambitious one may start looking.' }],
    go: (c, i) => { const e = c.e; if (i === 0) { e.salary = Math.round(e.salary * 1.12 / 1000) * 1000; e.morale = clamp(e.morale + 12, 0, 100); c.t.l = Math.min(10, c.t.l + 1); return `${first(e)} is happy. New pay ${money(e.salary)}.`; } if (i === 1) { e.salary = Math.round(e.salary * 1.06 / 1000) * 1000; e.morale = clamp(e.morale + 3, 0, 100); return `${first(e)} took 6%. New pay ${money(e.salary)}.`; } e.morale = clamp(e.morale - 12, 0, 100); if (c.t.a >= 7) c.t.leave = G.S.day + 60 + Math.floor(h01(e.id + 'lv') * 60); return `${first(e)} said they understand. They did not look like they did.`; } },
  title: { title: c => `${first(c.e)} wants a bigger title`, text: c => `${c.e.name} asked to be promoted to ${nextTitle(c.e) || 'the next level'}. It comes with about 12% more pay. They say it would help them recruit and sell.`,
    opts: () => [{ label: 'Promote them', note: 'Pay up 12%, morale up, more output.' }, { label: 'Not yet: in six months', note: 'Small morale hit.' }, { label: 'No', note: 'Big morale hit. They may leave.' }],
    go: (c, i) => { const e = c.e; if (i === 0) { const nx = nextLevel(e.level, e.fn); if (nx) { const tl = titlesFor(e.fn, nx); e.level = nx; e.title = (tl.find(t => roleOf({ ...e, title: t } as Person).id === roleOf(e).id) || tl[0]); e.salary = Math.round(e.salary * 1.12 / 1000) * 1000; staffChanged(); } e.morale = clamp(e.morale + 10, 0, 100); return `${e.name} is now ${titleOf(e)}.`; } if (i === 1) { e.morale = clamp(e.morale - 4, 0, 100); return `${first(e)} will ask again in six months.`; } e.morale = clamp(e.morale - 14, 0, 100); c.t.leave = G.S.day + 45 + Math.floor(h01(e.id + 'lt') * 60); return `${first(e)} took it badly.`; } },
  budget: { title: c => `${first(c.e)} wants to add to the team`, text: c => `${c.e.name} wants to hire a ${hireAsk(c.e).title} to take load off the team. They would open the requisition and run the interviews themselves.`,
    opts: c => [{ label: `Approve the hire (about ${money(hireAsk(c.e).pay)} a year)`, note: 'Opens a requisition on their team.' }, { label: 'Not this quarter', note: 'Small morale hit.' }],
    go: (c, i) => { if (i === 0) { const h = hireAsk(c.e); const r = openReqQuiet(c.e.fn, h.level, h.title, h.pay); if (r) { (r as any).byExec = c.e.id; return `${first(c.e)} posted the requisition for ${h.title}.`; } return 'The requisition could not be opened.'; } c.e.morale = clamp(c.e.morale - 4, 0, 100); return `${first(c.e)} will make do.`; } },
  clash: { title: c => `${first(c.e)} and ${first(c.e2!)} disagree`, text: c => `${c.e.name} and ${c.e2!.name} are fighting over who gets the best people for the next big pursuit. Both came to you. Whoever loses will not be pleased.`,
    opts: c => [{ label: `Back ${first(c.e)}`, note: `${first(c.e2!)} loses morale.` }, { label: `Back ${first(c.e2!)}`, note: `${first(c.e)} loses morale.` }, { label: 'Make them work it out', note: 'Both lose a little; a coach would handle it, a political one will not.' }],
    go: (c, i) => { const a = c.e, b = c.e2!; if (!b || !G.S.employees.includes(b)) return 'One of them is gone, so it settled itself.'; if (i === 0) { a.morale = clamp(a.morale + 5, 0, 100); b.morale = clamp(b.morale - 12, 0, 100); return `${first(a)} won that one.`; } if (i === 1) { b.morale = clamp(b.morale + 5, 0, 100); a.morale = clamp(a.morale - 12, 0, 100); return `${first(b)} won that one.`; } a.morale = clamp(a.morale - 4, 0, 100); b.morale = clamp(b.morale - 4, 0, 100); return 'They worked it out, grudgingly.'; } },
  family: { title: c => `${first(c.e)} needs time off`, text: c => `${c.e.name}'s parent is seriously ill. They asked for three weeks of leave to be with family. Their team can cover, at reduced output.`,
    opts: () => [{ label: 'Paid leave, take what you need', note: 'They come back loyal. Their team runs lighter for three weeks.' }, { label: 'One week, then remote', note: 'A middle path.' }, { label: 'We need you here', note: 'Big morale and loyalty hit.' }],
    go: (c, i) => { const e = c.e as any; if (i === 0) { e.leaveUntil = G.S.day + 21; c.t.l = Math.min(10, c.t.l + 2); e.morale = clamp(e.morale + 8, 0, 100); return `${first(c.e)} is out for three weeks and grateful.`; } if (i === 1) { e.leaveUntil = G.S.day + 7; c.t.l = Math.min(10, c.t.l + 1); return `${first(c.e)} is out a week, then remote.`; } c.t.l = Math.max(1, c.t.l - 3); e.morale = clamp(e.morale - 20, 0, 100); return `${first(c.e)} stayed. They will remember it.`; } },
  burnout: { title: c => `${first(c.e)} is running on empty`, text: c => `${c.e.name} has been working weekends for months and it shows: short with the team, missing details. Their morale is ${Math.round(c.e.morale)}.`,
    opts: () => [{ label: 'Send them on a week of paid vacation', note: 'Morale back up. A week of lighter output.' }, { label: 'Hire them a deputy', note: 'Opens a requisition one level below them.' }, { label: 'Leave it', note: 'They may quit.' }],
    go: (c, i) => { const e = c.e as any; if (i === 0) { e.leaveUntil = G.S.day + 7; e.morale = clamp(e.morale + 22, 0, 100); return `${first(c.e)} came back rested.`; } if (i === 1) { const lv = LEVEL_IDS[Math.max(0, LVI(c.e.level) - 1)], tl = titlesFor(c.e.fn, lv)[0]; if (tl) openReqQuiet(c.e.fn, lv, tl, 0); c.e.morale = clamp(c.e.morale + 10, 0, 100); return `A requisition for ${tl || 'a deputy'} is open.`; } c.e.morale = clamp(c.e.morale - 6, 0, 100); return `${first(c.e)} kept going.`; } },
  offer: { title: c => `A competitor is courting ${first(c.e)}`, text: c => `${c.e.name} told you a rival offered them a bigger job at 20% more. They have not decided. If they leave, some of their people may follow.`,
    opts: () => [{ label: 'Match it: 20% raise', note: 'They stay.' }, { label: 'Counter at 10% and a better title later', note: 'Coin flip, better with loyal people.' }, { label: 'Wish them well', note: 'They leave in two weeks.' }],
    go: (c, i) => { const e = c.e; if (i === 0) { e.salary = Math.round(e.salary * 1.2 / 1000) * 1000; e.morale = clamp(e.morale + 10, 0, 100); return `${first(e)} stays at ${money(e.salary)}.`; } if (i === 1) { if (h01(e.id + 'oc' + G.S.day) < 0.25 + c.t.l * 0.06) { e.salary = Math.round(e.salary * 1.1 / 1000) * 1000; return `${first(e)} took the counter.`; } c.t.leave = G.S.day + 14; return `${first(e)} took the other job. They leave in two weeks.`; } c.t.leave = G.S.day + 14; return `${first(e)} leaves in two weeks.`; } },
  complaint: { from: 'hr', title: c => `Complaints about ${first(c.e)}`, text: c => `Three people on ${c.e.name}'s team filed complaints: shouting in meetings, credit taken for others' work. People are asking to transfer.`,
    opts: () => [{ label: 'Open an HR investigation', note: 'Finds the truth. The flag shows if there is one.' }, { label: 'Talk to them yourself', note: 'Costs you nothing now. Sometimes helps.' }, { label: 'Ignore it', note: 'Their team keeps suffering.' }],
    go: (c, i) => { const e = c.e; if (i === 0) { reveal(e, 'flag', 'st'); return c.t.flag === 'toxic' ? `HR confirmed it: ${e.name} is a toxic manager. Their team has been paying for it.` : `HR found nothing that rises to misconduct. ${first(e)} was told to watch it.`; } if (i === 1) { if (c.t.flag === 'toxic' && h01(e.id + 'tk' + G.S.day) < 0.4) { c.t.st = 'steady'; return `${first(e)} listened. Things are calmer.`; } return `${first(e)} said all the right things.`; } for (const id of execOrg(e.id)) { const p = G.S.employees.find(x => x.id === id); if (p) p.morale = clamp(p.morale - 4, 0, 100); } return 'Nothing changed. The team noticed.'; } },
  caught: { title: c => `What to do about ${first(c.e)}`, text: c => `${c.e.name} padded their weekly reports. The evidence is in their reports on file. You can let them go, put them on a 60-day performance plan, or keep them with a warning.`,
    opts: () => [{ label: 'Let them go', note: 'Severance, and some of their people may follow.' }, { label: '60-day performance plan', note: 'They stop padding. They pass or leave.' }, { label: 'A warning', note: 'Most stop. Some do not.' }],
    go: (c, i) => { if (i === 0) { fireExec(c.e.id, true); return `You let ${c.e.name} go.`; } if (i === 1) { startPip(c.e.id); return `${first(c.e)} is on a performance plan.`; } c.t.warned = G.S.day; if (c.t.flag === 'corners' || h01(c.e.id + 'warn') < 0.5) { c.t.flag = undefined; c.t.i = Math.min(10, c.t.i + 2); return `${first(c.e)} apologized. The numbers look honest since.`; } return `${first(c.e)} apologized.`; } },
  scandal: { title: c => `${first(c.e)}: ${c.t.flag === 'shady' ? 'expense problem' : 'compliance finding'}`, text: c => c.t.flag === 'shady' ? `An auditor found that ${c.e.name} billed personal travel to the company and steered a subcontract to a friend's firm. It is ${(G.S as any).xdScandal || 'a five-figure'} problem and the customer heard about it.` : `A compliance review found that ${c.e.name}'s team skipped required steps on a contract deliverable. The customer issued a finding.`,
    opts: () => [{ label: 'Let them go', note: 'Clean break. The customer sees you act.' }, { label: '60-day performance plan', note: 'Second chance, closely watched.' }, { label: 'Stand by them', note: 'Customers and staff notice.' }],
    go: (c, i) => { if (i === 0) { fireExec(c.e.id, true); G.S.rep = Math.min(100, G.S.rep + 1); return `You let ${c.e.name} go. The customer appreciated the quick action.`; } if (i === 1) { startPip(c.e.id); return `${first(c.e)} is on a performance plan.`; } G.S.rep = Math.max(0, G.S.rep - 2); for (const e of G.S.employees) e.morale = clamp(e.morale - 1, 0, 100); return 'You stood by them. Reputation -2, morale -1.'; } },
};
const nextTitle = (e: Person) => { const nx = nextLevel(e.level, e.fn); return nx ? titlesFor(e.fn, nx)[0] : ''; };
function hireAsk(e: Person) { const lv = LVI(e.level) >= LVI('vp') ? 'manager' : 'senior', tl = titlesFor(e.fn, lv); const title = tl[Math.floor(h01(e.id + 'ha') * tl.length)] || tl[0]; const L = levelOf(lv); return { level: lv, title, pay: Math.round((L.min + L.max) / 2 * 1.0 / 1000) * 1000 }; }
function openReqQuiet(fn: FnId, level: string, title: string, pay: number) { return openReq({ fn, level, title, clearance: 'None', mode: 'remote', salary: pay || 0, posting: 'boards' }); }
/** Answer an executive decision. */
export function decideExec(id: string, i: number, lapsed = false) {
  const L = execDecisions(), d = L.find(x => x.id === id); if (!d) return 'Already settled.';
  L.splice(L.indexOf(d), 1);
  const e = G.S.employees.find(x => x.id === d.eid), h = HOOKS[d.k]; if (!e || !h) return '';
  const e2 = d.e2 ? G.S.employees.find(x => x.id === d.e2) : undefined;
  const r = h.go({ e, e2, t: xt(e)! }, Math.max(0, Math.min(d.opts.length - 1, i)), d);
  log(`${d.title}: ${lapsed ? `you did not decide in time, so it went to "${d.opts[d.opts.length - 1].label.toLowerCase()}". ` : ''}${r}`); changed(); return '';
}

// ---------- performance plans and letting executives go ----------
export function startPip(eid: string) {
  const e = G.S.employees.find(x => x.id === eid), t = xt(e); if (!e || !t) return 'They no longer work here.';
  if (t.pip) return 'Already on a plan.';
  t.pip = { s: G.S.day, u: G.S.day + 60 }; e.morale = clamp(e.morale - 10, 0, 100); reveal(e, 'c');
  log(`${e.name} is on a 60-day performance plan. Padding stops while they are watched; at the end they pass or leave.`);
  changed(); return '';
}
/** Let an executive go. A disloyal or flagged one takes some of their people with them. */
export function fireExec(eid: string, quiet = false) { const e = G.S.employees.find(x => x.id === eid); if (!e) return; const ids = execOrg(eid).slice(); roster.delete(eid); fire(eid); poach(e, ids, true); if (!quiet) changed(); }
/** When an executive leaves, people loyal to them may follow. */
function poach(e: Person, ids: string[], fired: boolean) {
  const t = xt(e); if (!t || !ids.length) return;
  const risk = (t.l <= 4 ? 1 : 0) + (t.flag === 'shady' || t.flag === 'corners' ? 1 : 0) + (fired ? 0 : 1);
  if (risk < 2 && !(t.flag === 'shady' && fired)) return;
  const S = G.S, pool = ids.map(id => S.employees.find(x => x.id === id)).filter((p): p is Person => !!p && !isCOO(p)).sort((a, b) => a.morale - b.morale);
  const n = Math.min(pool.length, 1 + Math.floor(h01(e.id + 'pn') * (risk + 1)));
  const gone = pool.filter(p => p.morale < 75 || h01(p.id + 'pp') < 0.3).slice(0, n);
  if (!gone.length) return;
  const goneIds = new Set(gone.map(p => p.id)); S.employees = S.employees.filter(p => !goneIds.has(p.id)); for (const p of gone) offboard(p, `Followed ${e.name} out`); S.stats.quits += gone.length; staffChanged();
  const xs: any[] = ((S as any).exits ||= []); for (const p of gone) xs.push({ d: S.day, why: `Followed ${e.name} out`, fn: p.fn });
  log(`${e.name} took ${gone.map(p => p.name).join(', ')} with them.`, 'bad');
  sendMail({ t: 'note', f: 'x:HR notice|Exit paperwork', s: `${gone.length} ${gone.length === 1 ? 'person' : 'people'} followed ${e.name} out`, h: Math.min(17.5, S.hour + 1), b: `${gone.map(p => `${p.name} (${titleOf(p)})`).join(', ')} resigned this week to join ${e.name} at their new firm. Exit interviews all named ${first(e)}.` });
}

// ---------- the daily and weekly pass ----------
let roster: Map<string, string[]> = new Map(), ghosts = new Map<string, Person>(), rosterOf: any = null;
export function dailyExecs() {
  const S = G.S as any; if (!S.employees) return;
  cooDaily();
  const day = S.day, execs = S.employees.filter((e: Person) => isExecLevel(e.level)) as Person[];
  // reference checks HR finished
  const pending: Person[] = [...S.reqs.flatMap((r: Req) => r.applicants), ...S.candidates];
  for (const a of pending) { const t = (a as any).xt as XT | undefined; if (t && t.refq != null && t.ref == null && day >= t.refq) doRefs(a, t, refChecker()); }
  // executives who left since yesterday: their people may follow
  const now = new Map<string, string[]>(); for (const e of execs) now.set(e.id, execOrg(e.id));
  if (rosterOf !== S) { roster = new Map(); rosterOf = S; }
  if (roster.size) for (const [id, ids] of roster) if (!now.has(id) && !S.employees.some((x: Person) => x.id === id)) { const g = ghosts.get(id); if (g) poach(g, ids, false); }
  roster = now; ghosts = new Map(); for (const e of execs) if (xt(e)!.l <= 4 || xt(e)!.flag) ghosts.set(e.id, e);
  for (const e of execs) {
    const t = xt(e)!, ten = day - (e.hiredDay ?? day);
    for (const [k, d] of Object.entries(REVEAL_DAYS)) if (ten >= d && t.rv[k] == null) { t.rv[k] = day; if (k === 'i' && t.i <= 3) log(`After ${Math.round(ten / 30)} months working with ${e.name}, you have a sense of their integrity: ${t.i}/10.`, 'bad'); }
    if ((e as any).leaveUntil && day >= (e as any).leaveUntil) delete (e as any).leaveUntil;
    if (t.pip && day >= t.pip.u) {
      const pass = t.c >= 5 && t.flag !== 'toxic';
      if (pass) { delete t.pip; t.c = Math.min(10, t.c + 1); t.flag = t.flag === 'toxic' ? t.flag : undefined; e.morale = clamp(e.morale + 6, 0, 100); log(`${e.name} passed their performance plan. Competence now ${t.c}/10.`, 'good'); }
      else { log(`${e.name} did not pass their performance plan and resigned.`, 'bad'); const ids = execOrg(e.id).slice(); S.employees = S.employees.filter((x: Person) => x !== e); offboard(e, 'Did not pass a performance plan'); roster.delete(e.id); staffChanged(); poach(e, ids, true); continue; }
    }
    if (t.leave && day >= t.leave) { log(`${e.name} (${titleOf(e)}) left for a competitor.`, 'bad'); const ids = execOrg(e.id).slice(); S.employees = S.employees.filter((x: Person) => x !== e); offboard(e, 'Took a bigger job elsewhere'); S.stats.quits++; ((S.exits ||= []) as any[]).push({ d: day, why: 'Took a bigger job elsewhere', fn: e.fn }); roster.delete(e.id); staffChanged(); poach(e, ids, false); continue; }
  }
  // decisions nobody made by the deadline: the last option happens on its own
  for (const d of execDecisions().slice()) if (day > d.until) decideExec(d.id, d.opts.length - 1, true);
  if (isWeekend(day) || day % 3) return;
  // at most one new story moment every two weeks, picked from what this group of executives would actually do
  if (day - (S.xdLast || 0) < 14 || execDecisions().length >= 3) return;
  const live = execs.filter(e => !execDecisions().some(d => d.eid === e.id) && day - (xt(e)!.hook || e.hiredDay || 0) >= 75 && day - (e.hiredDay || 0) >= 45);
  if (!live.length || !G.rng.chance(0.35)) return;
  const e = G.rng.pick(live), t = xt(e)!;
  const opts: [string, number][] = [];
  if (t.flag === 'toxic' && t.rv.flag == null) opts.push(['complaint', 3]);
  if ((t.flag === 'shady' || t.flag === 'corners') && !t.pip && G.rng.chance(0.3)) opts.push(['scandal', 2]);
  if (t.a >= 7) { opts.push(['raise', 2]); if (nextLevel(e.level, e.fn)) opts.push(['title', 2]); }
  if (t.l <= 4) opts.push(['offer', 2]);
  if (e.morale < 55) opts.push(['burnout', 2]);
  opts.push(['budget', 1.5], ['family', 0.6]);
  const other = execs.filter(x => x !== e && (t.st === 'political' || xt(x)!.st === 'political' || t.st === 'driver'));
  if (other.length) opts.push(['clash', 1.5]);
  let tot = opts.reduce((a, o) => a + o[1], 0), pick = G.rng.next() * tot, k = opts[0][0];
  for (const o of opts) { pick -= o[1]; if (pick <= 0) { k = o[0]; break; } }
  if (k === 'scandal') scandal(e);
  addHook(e, k, k === 'complaint' || k === 'scandal' ? 7 : 10, k === 'clash' ? G.rng.pick(other) : undefined);
  S.xdLast = day;
}
function scandal(e: Person) {
  const S = G.S as any, t = xt(e)!, legal = Math.min(0.5, 0.25 * teamStat('x.legal'));
  const cost = Math.round((t.flag === 'shady' ? 18000 + h01(e.id + 'sc' + S.day) * 40000 : 9000 + h01(e.id + 'sc' + S.day) * 20000) * (1 - legal) / 100) * 100;
  post(S, { d: S.day, a: 'overhead', pl: -cost, cash: -cost, m: `${t.flag === 'shady' ? 'Recovered expenses and audit' : 'Compliance finding'}: ${e.name}` });
  S.rep = Math.max(0, S.rep - (t.flag === 'shady' ? 3 : 2) * (1 - legal)); S.xdScandal = money(cost);
  reveal(e, 'flag', 'i');
  log(`${t.flag === 'shady' ? 'Expense scandal' : 'Compliance finding'} under ${e.name}: ${money(cost)} and reputation -${((t.flag === 'shady' ? 3 : 2) * (1 - legal)).toFixed(1)}${legal ? ' (your legal team limited the damage)' : ''}.`, 'bad');
}
/** Weekly, after the reports close: finance and HR may notice numbers that do not add up. */
export function weeklyExecs() {
  const S = G.S;
  const audit = teamStat('x.audit'), hr = teamStat('h.morale');
  for (const e of S.employees) {
    const t = xt(e); if (!t || !t.flag || t.flag === 'toxic' || t.caught) continue;
    const ev = fudgeEvidence(e.id); if (!ev.length) continue;
    const weeks = new Set(ev.map(x => x.d)).size;
    const p = Math.min(0.5, 0.01 * weeks + 0.09 * Math.min(2.5, audit) + 0.01 * Math.min(3, hr));
    if (h01(e.id + 'catch' + S.day) < p) {
      const cfo = S.employees.filter(x => (roleOf(x).fx['x.audit'] || 0) > 0 && x !== e).sort((a, b) => LVI(b.level) - LVI(a.level))[0];
      catchFudge(e, cfo ? 'e:' + cfo.id : 'x:Outside accountant|Spot check', cfo ? `${cfo.name} (${titleOf(cfo)}) reconciled the weekly reports against the books.` : 'Your outside accountant spot-checked the weekly reports.');
    }
  }
}

// ---------- position types: corporate, contract seats, proposal positions; and the talent bench ----------
export type PosType = 'corp' | 'contract' | 'proposal';
export const posType = (r: Req): PosType => (r as any).forP ? 'proposal' : (r as any).forC ? 'contract' : 'corp';
export interface BenchP { id: string; name: string; fn: FnId; level: string; skill: number; from: string; d: number; title?: string }
export const talentBench = (): BenchP[] => ((G.S as any).tbench ||= []);
/** Same-skill people on the talent bench make a requisition fill faster: +30% each, up to +90%. */
export function benchBoost(fn: FnId) { const n = talentBench().filter(b => b.fn === fn).length; return Math.min(0.9, 0.3 * n); }
export function benchFor(fn: FnId) { return talentBench().filter(b => b.fn === fn); }
/** The next applicant on a requisition comes from the talent bench when someone fits (and leaves the bench). */
export function pullFromBench(r: Req): BenchP | null {
  const L = talentBench(), i = L.findIndex(b => b.fn === r.fn && Math.abs(LVI(b.level) - LVI(r.level)) <= 1); if (i < 0) return null;
  if (h01(r.id + 'bp' + G.S.day + r.applicants.length) > 0.5) return null;
  return L.splice(i, 1)[0];
}
/** Commit an applicant on a proposal position: a contingent offer, named in the bid, hired only if you win. */
export function commitApplicant(rid: string, aid: string) {
  const r = G.S.reqs.find(x => x.id === rid), a = r?.applicants.find(x => x.id === aid) as any; if (!r || !a) return 'They moved on.';
  if (posType(r) !== 'proposal') return 'Only proposal positions take contingent commitments.';
  a.commit = !a.commit; if (a.commit) a.applied = G.S.day + 400; // committed people wait for the award
  log(a.commit ? `${a.name} signed a letter of commitment for ${(r as any).forT}. They join if you win.` : `${a.name} is no longer committed to ${(r as any).forT}.`); changed(); return '';
}
/** Committed people on a proposal, for its win chance. */
export function committed(pid: string) { const r = G.S.reqs.find(x => (x as any).forP === pid); return r ? r.applicants.filter((a: any) => a.commit) : []; }
/** Daily: settle proposal positions once the award is out. Winners join the new contract; the rest go to the talent bench. */
function settleProposalReqs() {
  const S = G.S;
  for (const r of [...S.reqs] as any[]) {
    if (!r.forP) continue;
    if (S.props.some(p => p.id === r.forP)) continue;
    const won = S.contracts.find(c => c.title === r.forT && c.startDay >= r.opened);
    const keep = r.applicants.filter((a: any) => a.commit), rest = r.applicants.filter((a: any) => !a.commit).sort((a: Person, b: Person) => b.skill - a.skill).slice(0, 2);
    S.reqs = S.reqs.filter(x => x !== r);
    if (won) {
      let n = 0; for (const a of keep) { if (!G.rng.chance(0.9)) continue; a.salary = r.salary; a.mode = r.mode; a.hiredDay = S.day; a.morale = 80; a.known = true; a.assign = 'c:' + won.id; delete a.commit; S.employees.push(a); S.stats.hires++; joinHooks(a); n++; }
      if (n) { staffChanged(); log(`${n} committed ${n === 1 ? 'hire' : 'hires'} from the ${r.forT} proposal joined the new contract.`, 'good'); }
      for (const a of rest) addBench(a, r.forT);
    } else {
      for (const a of [...keep, ...rest]) addBench(a, r.forT);
      if (keep.length || rest.length) log(`${keep.length + rest.length} candidates from the ${r.forT} bid stay on your talent bench. Similar requisitions fill faster.`);
    }
  }
  const L = talentBench(); for (let i = L.length - 1; i >= 0; i--) if (S.day - L[i].d > 365) L.splice(i, 1);
  if (L.length > 40) L.splice(0, L.length - 40);
}
function addBench(a: Person, from: string) { talentBench().push({ id: a.id, name: a.name, fn: a.fn, level: a.level, skill: a.skill, from, d: G.S.day, title: a.title }); }
export function dailyExecsAll() { dailyExecs(); settleProposalReqs(); }
export { cooDaily };
