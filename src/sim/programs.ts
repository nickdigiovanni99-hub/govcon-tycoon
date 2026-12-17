// Programs: the delivery side of every contract, as the COO sees it. Per contract: a project tier, the program
// manager, a performance score with history, a risk register built from real conditions, a light deliverables
// schedule (deliverables.ts), delivery events with decisions (devents.ts) and, for the biggest work, a storyline arc.
// Per buying office: a named relationship tier (detractor to advocate) that moves option exercise, references on
// bids and, for advocates, rare sole-source offers. Divisions live in divisions.ts.
// State: S.prog, created lazily. Old saves get it on first use. Randomness comes from hr() hashes, not G.rng, so the
// main random stream of the rest of the game is untouched.
import { G, log, toast, money, moneyShort, modal, dateLabel } from './ctx';
import { waterfall } from './books';
import type { Contract, Person, Opp } from '../core/state';
import { coverage, titleOf, staffChanged, isCOO, pastPerfCount, ttm, isSmall } from './derived';
import { rel, addRel, buyer, agency, genOpp, officesOf } from './opps';
import { terms, ceilingOf, ctypeOf, hr, isFrozen, typeShort } from './contracttypes';
import { roleOf, selfDirected, issueOwner, teamStat } from './roles';
import { isStopped, openCEvents } from './delivery';
import { post, cents, monthIndex } from '../core/ledger';
import { sendMail } from './reports';
import { BALANCE as B } from '../config/balance';
import { FUNCTIONS, BUYERS, SERVICES, NAICS, type ServiceDomain } from '../config/content';
import { setAssign, setSplit, openReq, marketPay, staffingGaps } from './people';
import { scheduleMeeting, nextSlot, meetingBlock } from './meetings';
import { dailyDeliverables, ensureSchedule, onTimeRate, type DItem } from './deliverables';
import { dailyDEvents, monthlyDEventRoll, openDEvents, fireArc } from './devents';
import { divisionsDaily, divisionsMonthly, divCparsLine, divWinLine } from './divisions';

// ---------- state ----------
export interface StoryInfo { k: StoryKind; ph: number; step: number; next: number; won: number }
export interface PMeta { pm?: string; perf: [number, number][]; dl: DItem[]; gk?: number; nd?: number; story?: StoryInfo; rev?: number; esc?: number; fx: [string, number, number][]; ask?: { d: number; k: 'mod' | 'ceil' }; last?: number }
export interface ProgState { v: number; c: Record<string, PMeta>; ev: any[]; sto: Record<string, { k: StoryKind; t: string; off: string; d: number }>; storyWon?: number; gr: Record<string, number>; divs: any[]; dsug: any[]; lm?: number; n: number; arcN?: number }
export function prog(): ProgState {
  const S = G.S as any; const P = (S.prog ||= { v: 1, c: {}, ev: [], sto: {}, gr: {}, divs: [], dsug: [], n: 0 });
  P.c ||= {}; P.ev ||= []; P.sto ||= {}; P.gr ||= {}; P.divs ||= []; P.dsug ||= [];
  return P;
}
export function meta(c: Contract): PMeta {
  const P = prog(); let m = P.c[c.id];
  if (!m) {
    // contracts from before Programs existed: the score history starts from their CPARS history
    const mi = monthIndex(G.S.day) - 1, cp = c.cpars.slice(-12);
    m = P.c[c.id] = { perf: cp.map((v, i) => [mi - cp.length + 1 + i, Math.round((v - 1) / 4 * 60 + 25 + 14)] as [number, number]), dl: [], fx: [] };
  }
  m.fx ||= []; m.perf ||= []; m.dl ||= []; return m;
}
const emp = (id?: string) => id ? G.S.employees.find(e => e.id === id) || null : null;
export const officeOfC = (c: Contract) => c.office || c.agency;
/** Counters for tuning (events fired, who decided, deliverables, storylines). */
export function pstat(k: string, n = 1) { const P: any = prog(); (P.st ||= {})[k] = (P.st[k] || 0) + n; }
/** Stable random number in [0, 1) for a key. */
export const rnd = (key: string) => hr(key + '|' + (G.S.seed || 0));
export const monthsLeft = (c: Contract) => Math.max(0, c.months - c.monthsDone);
/** The month close at which the contract reaches k months done (each close adds one month). */
export function closeDayFor(c: Contract, k: number) { const S = G.S, md = B.time.monthDays, next = S.day - ((S.day - 1) % md) + md; return k <= c.monthsDone ? c.startDay + k * md : next + (k - c.monthsDone - 1) * md; }
export const endDay = (c: Contract) => closeDayFor(c, c.months);

// ---------- project tiers ----------
export type PTier = 'task' | 'staff' | 'program';
export const PTIERS: Record<PTier, { name: string; what: string }> = {
  task: { name: 'Small task', what: 'Low-value, short work with one product at the end. Few people, little risk, little upside.' },
  staff: { name: 'Staff augmentation', what: 'Butts in seats: your people work inside the customer\'s team, billed by the hour. Staffing is everything; deliverables are timesheets and status reports.' },
  program: { name: 'Program', what: 'Large or fixed-price work with milestones, reviews and a real program office. Delivery events hit harder, and good delivery wins the next phase.' },
};
export function ptier(c: Contract): PTier {
  const m = meta(c); if (m.story) return 'program';
  const t = ctypeOf(c);
  if (c.tier !== 'micro' && (c.annual >= 4e6 || (c.annual >= 1.5e6 && (t === 'ffp' || t === 'cpff')))) return 'program';
  if (c.tier !== 'micro' && (t === 'tm' || t === 'lh')) return 'staff';
  return 'task';
}

// ---------- the program manager ----------
const isLeadRole = (e: Person) => { const r = roleOf(e); return (r.decides || []).includes('issues') && !isCOO(e); };
const onC = (e: Person, c: Contract) => e.assign === 'c:' + c.id || (e as any).split === c.id;
/** The contract's program manager: the one you named, else the best project or program manager on it. */
export function pmOf(c: Contract): Person | null {
  const m = meta(c), e = emp(m.pm);
  if (e && onC(e, c)) return e;
  if (m.pm && !e) delete m.pm;
  const by = coverage(c).staff;
  return by.filter(isLeadRole).sort((a, b) => b.skill - a.skill)[0] || issueOwner(c) || null;
}
/** 0 to 1: how good the program management on this contract is. Nobody: 0. */
export function pmQuality(c: Contract): number {
  const p = pmOf(c); if (!p) return 0;
  const r = roleOf(p), lift = (r.fx['d.cpars'] || 0.2);
  return Math.max(0.1, Math.min(1, (p.skill - 2) / 8 * (selfDirected(p) ? 1 : 0.7) + (lift >= 0.4 ? 0.1 : 0) + ((p as any).split && p.assign !== 'c:' + c.id ? -0.1 : 0)));
}
/** People who could run this contract: project, program and delivery managers who are not the COO. */
export function pmCandidates(c: Contract): Person[] {
  return G.S.employees.filter(e => isLeadRole(e) && !(e as any).flight).sort((a, b) => (onC(b, c) ? 1 : 0) - (onC(a, c) ? 1 : 0) || b.skill - a.skill).slice(0, 30);
}
/** Make someone the program manager. Bench or corporate staff move onto the contract; someone on another contract splits their time. */
export function assignPM(cid: string, eid: string): string {
  const S = G.S, c = S.contracts.find(x => x.id === cid), e = emp(eid); if (!c || !e) return 'Not found.';
  if (!isLeadRole(e)) return `${e.name} is not a project or program manager.`;
  const m = meta(c), old = pmOf(c);
  if (!onC(e, c)) {
    if (e.assign.startsWith('c:')) { const err = setSplit(e.id, c.id); if (err) return err; }
    else setAssign(e.id, 'c:' + c.id);
  }
  m.pm = e.id; staffChanged();
  log(`${e.name} (${titleOf(e)}) is now the program manager on ${c.title}${old && old.id !== e.id ? `, replacing ${old.name}` : ''}.${(e as any).split === c.id ? ' They split their time with their other contract.' : ''}`, 'good');
  return '';
}

// ---------- money: burn, funding, margin ----------
let wfCache: { k: string; rows: Map<string, any> } | null = null;
/** Revenue and margin per contract over the last twelve closed months (from the Finance waterfall). */
export function marginRows(): Map<string, { rev: number; dl: number; fringe: number; oh: number; ga: number; gm: number; op: number }> {
  const S = G.S, ms = S.months.slice(-12), k = S.months.length + ':' + (ms[ms.length - 1]?.m || 0);
  if (wfCache && wfCache.k === k) return wfCache.rows;
  const rows = new Map<string, any>();
  if (ms.length) {
    const wf = waterfall({ key: 'p', label: '', months: ms, first: ms[0].m, last: ms[ms.length - 1].m }, 'contract');
    for (const r of wf.rows) rows.set(r.key, r);
  }
  wfCache = { k, rows }; return rows;
}
/** Monthly labor cost of the people on a contract (salary and benefits) and what it bills at today's staffing. */
export function burnOf(c: Contract) {
  const staff = coverage(c).staff, fr = B.people.fringe;
  let cost = 0; for (const e of staff) cost += e.salary / 12 * (1 + fr) * ((e as any).split ? 0.5 : 1);
  const k = coverage(c), T = terms(c), ceil = ceilingOf(c);
  const bill = c.annual / 12 * (T.t === 'ffp' ? Math.min(1, k.cov / 0.95) : Math.min(T.t === 'tm' ? 1.05 : 1, k.req ? k.have / k.req : 0));
  const used = T.billed + T.held, fundLeft = Math.max(0, T.funded - used), ceilLeft = Math.max(0, ceil - used);
  return { cost, bill, staff, cov: k.cov, have: k.have, req: k.req, skill: k.skill, T, ceil, used, fundLeft, ceilLeft, ceilPct: ceil ? used / ceil : 0, fundMonths: bill > 0 ? fundLeft / bill : 99, ceilMonths: bill > 0 ? ceilLeft / bill : 99 };
}

// ---------- staffing by role ----------
/** A person's labor category on a contract. When the LCAT catalog exists (config/lcats.ts) it can supply this; until then, function and level. */
let lcatFn: ((e: Person, c: Contract) => { key: string; name: string } | null) | null = null;
export function setLcatSource(f: typeof lcatFn) { lcatFn = f; }
const LV_BAND: Record<string, string> = { intern: 'Junior', junior: 'Junior', mid: 'Mid-level', senior: 'Senior', manager: 'Lead', director: 'Principal', vp: 'Principal', svp: 'Principal', c: 'Principal' };
export function lcatOf(e: Person, c: Contract): { key: string; name: string } {
  const x = lcatFn && lcatFn(e, c); if (x) return x;
  if (isLeadRole(e)) return { key: 'pm:' + (e.level === 'manager' || e.level === 'senior' || e.level === 'mid' ? 'pm' : 'prog'), name: e.level === 'mid' || e.level === 'senior' || e.level === 'manager' ? 'Project Manager' : 'Program Manager' };
  const F = FUNCTIONS[e.fn]; return { key: e.fn + ':' + (LV_BAND[e.level] || 'Mid-level'), name: `${F.noun}, ${(LV_BAND[e.level] || 'Mid-level').toLowerCase()}` };
}
/** Seats by labor category: planned seats per function from the contract, filled seats by category. */
export function staffingTable(c: Contract) {
  const staff = coverage(c).staff, groups = new Map<string, { key: string; name: string; fn: string; people: Person[]; fte: number }>();
  for (const e of staff) { const l = lcatOf(e, c); let g = groups.get(l.key); if (!g) groups.set(l.key, g = { key: l.key, name: l.name, fn: e.fn, people: [], fte: 0 }); g.people.push(e); g.fte += (e as any).split ? 0.5 : 1; }
  const plan = c.lcats.map(l => { const have = staff.filter(e => e.fn === l.fn).reduce((a, e) => a + ((e as any).split ? 0.5 : 1), 0); return { fn: l.fn, name: FUNCTIONS[l.fn].name, n: l.n, have }; });
  return { plan, groups: [...groups.values()].sort((a, b) => b.fte - a.fte), staff };
}

// ---------- health and risks ----------
export interface Risk { lvl: 3 | 2 | 1; k: string; t: string; x: string; act?: [string, string] }
export function risks(c: Contract): Risk[] {
  const S = G.S, out: Risk[] = [], b = burnOf(c), m = meta(c), T = b.T, off = officeOfC(c), short = buyer(off)?.short || 'the customer';
  if (isStopped(c)) out.push({ lvl: 3, k: 'stop', t: 'Stop-work order', x: `Nothing bills until ${dayLabel((c as any).stopUntil)}. Your staff are still paid.` });
  if (c.badMonths > 0) out.push({ lvl: 3, k: 'cure', t: c.badMonths >= 2 ? 'Cure notice' : 'Letter of concern', x: `${c.badMonths} unacceptable month${c.badMonths > 1 ? 's' : ''} in a row. A third means termination for default.`, act: ['Escalate staffing', 'pesc'] });
  if (b.req > 0 && b.cov < 0.999) out.push({ lvl: b.cov < 0.7 ? 3 : 2, k: 'staff', t: 'Understaffed', x: `${round1(b.have)} of ${round1(b.req)} seats filled (${Math.round(b.cov * 100)}%). Empty seats lose revenue${T.t === 'ffp' ? ' and put the fixed price at risk' : ''} and drag CPARS.`, act: ['Escalate staffing', 'pesc'] });
  if (T.t !== 'ffp' && b.ceilPct >= 0.85 && monthsLeft(c) > 1) out.push({ lvl: b.ceilPct >= 0.97 ? 3 : 2, k: 'ceil', t: 'Ceiling near', x: `${Math.round(b.ceilPct * 100)}% of the ${money(b.ceil)} ceiling used with ${monthsLeft(c)} months left. Hours past it are not paid.`, act: T.ceilAsk || m.ask ? undefined : ['Request a ceiling increase', 'pceil'] });
  if (T.held > 1) out.push({ lvl: 2, k: 'fund', t: 'Funding gap', x: `${money(T.held)} of work is waiting to be billed (${isFrozen(c) ? 'billing hold' : 'not yet funded'}).` });
  else if (T.funded < b.ceil - 1 && b.fundMonths < 1.5 && monthsLeft(c) > 1) out.push({ lvl: 1, k: 'fund', t: 'Funding runs low', x: `About ${Math.max(0, Math.round(b.fundMonths * 30))} days of funded work left. The next increment is ${T.fundDay ? 'expected ' + dayLabel(T.fundDay) : 'requested at 80% used'}.` });
  for (const e of b.staff) { const x = e as any; if (x.flight || (e.morale < 35 && e.skill >= 7)) { out.push({ lvl: 2, k: 'kp', t: 'Key person may leave', x: `${e.name} (${titleOf(e)}, skill ${e.skill}) ${x.flight ? 'has a competing offer' : `is unhappy (morale ${Math.round(e.morale)})`}. Losing them hurts delivery and the customer will notice.` }); break; } }
  const comp = openCEvents().filter(e => e.cid === c.id), dev = openDEvents().filter(e => e.cid === c.id);
  if (comp.length) out.push({ lvl: 2, k: 'cust', t: comp[0].kind === 'escalation' ? 'Customer complaint open' : 'Scope offer waiting', x: comp[0].title + '. Answer it in Contracts.' });
  for (const e of dev) out.push({ lvl: 2, k: 'ev', t: e.t, x: 'A decision is waiting in the Decisions tab.', act: ['Decide', 'pdec'] });
  const late = m.dl.filter(d => d.st === 'late' && S.day - (d.d || d.due) <= 60).length;
  if (late) out.push({ lvl: late >= 2 ? 2 : 1, k: 'late', t: `${late} late deliverable${late > 1 ? 's' : ''}`, x: 'Late deliverables cost CPARS for two months and annoy the customer.' });
  if (!pmOf(c) && (ptier(c) === 'program' || b.staff.length >= 5)) out.push({ lvl: ptier(c) === 'program' ? 2 : 1, k: 'pm', t: 'No program manager', x: 'Nobody owns this contract day to day: deliverables slip more and customer issues wait for you.', act: ['Assign a PM', 'ptabstaff'] });
  const nx = nextOption(c);
  if (nx && nx.day - S.day <= 75 && c.avgCpars < 3.5 && c.cpars.length) out.push({ lvl: c.avgCpars < 3 ? 3 : 2, k: 'opt', t: 'Option year at risk', x: `${agency(c.agency).name} decides on the next option ${dayLabel(nx.day)}. Average CPARS ${c.avgCpars.toFixed(1)}: below 3 they usually let it lapse.` });
  const rt = relTier(off);
  if (rt.i <= 1 && c.monthsDone >= 2) out.push({ lvl: rt.i === 0 ? 2 : 1, k: 'rel', t: `${short} is ${rt.name.toLowerCase()}`, x: rt.i === 0 ? 'They are unhappy with you. Renewals and references are at risk.' : 'You barely know them. Check-ins and good delivery build the relationship.' });
  if (monthsLeft(c) <= 2 && c.months >= 6) out.push({ lvl: 1, k: 'end', t: 'Ending soon', x: `The period of performance ends ${dayLabel(endDay(c))}. ${c.avgCpars >= 3 ? 'A recompete will show up in the pipeline.' : 'With these ratings there may be no recompete.'}` });
  return out.sort((a, b) => b.lvl - a.lvl);
}
export type Health = 'green' | 'yellow' | 'red';
const hcache = { d: -1, n: 0, m: new Map<string, Health>() };
export function health(c: Contract): Health {
  const S = G.S; if (hcache.d !== S.day || hcache.n !== S.contracts.length) { hcache.d = S.day; hcache.n = S.contracts.length; hcache.m.clear(); }
  let h = hcache.m.get(c.id); if (h) return h;
  const r = risks(c), last = c.cpars[c.cpars.length - 1] || 0;
  h = r.some(x => x.lvl === 3) || (last && last <= 2) ? 'red' : r.some(x => x.lvl === 2) || (c.cpars.length && c.avgCpars < 3.3) ? 'yellow' : 'green';
  hcache.m.set(c.id, h); return h;
}
export const HEALTH_NAME: Record<Health, string> = { green: 'On track', yellow: 'Watch', red: 'At risk' };

// ---------- schedule ----------
export function options(c: Contract): { n: number; day: number; st: 'base' | 'done' | 'next' | 'later' }[] {
  if (c.months < 24) return [];
  const out: { n: number; day: number; st: 'base' | 'done' | 'next' | 'later' }[] = [];
  let nextSet = false;
  for (let k = 12; k < c.months; k += 12) { const done = c.monthsDone >= k; const st = done ? 'done' : !nextSet ? 'next' : 'later'; if (st === 'next') nextSet = true; out.push({ n: k / 12, day: closeDayFor(c, k), st }); }
  return out;
}
export const nextOption = (c: Contract) => options(c).find(o => o.st === 'next') || null;

// ---------- performance score ----------
/** 0 to 100: last rating, deliverables on time, staffing and open problems. Recorded each month. */
export function perfScore(c: Contract): number {
  const last = c.cpars[c.cpars.length - 1] || 3, k = coverage(c), on = onTimeRate(c);
  const open = openDEvents().filter(e => e.cid === c.id).length + openCEvents().filter(e => e.cid === c.id && e.kind === 'escalation').length;
  return Math.round(Math.max(0, Math.min(100, (last - 1) / 4 * 60 + on * 25 + k.cov * 15 - open * 5)));
}
export const perfLabel = (v: number) => v >= 85 ? 'Excellent' : v >= 70 ? 'Good' : v >= 55 ? 'Fair' : v >= 40 ? 'Poor' : 'Failing';

// ---------- temporary CPARS effects ----------
export function addFx(c: Contract, label: string, v: number, days: number) { const m = meta(c); m.fx = m.fx.filter(f => f[0] !== label && f[2] >= G.S.day); m.fx.push([label, Math.round(v * 100) / 100, G.S.day + days]); }
/** Extra CPARS lines from programs: event aftermath, deliverables and divisions. Read by cparsBreakdown. */
export function programCparsLines(c: Contract): [string, number][] {
  const S = G.S as any; if (!S.prog) return [];
  const m = (S.prog.c || {})[c.id], out: [string, number][] = [];
  if (m) {
    for (const f of m.fx || []) if (f[2] >= S.day) out.push([f[0], f[1]]);
    let late = 0, pen = 0; for (const d of (m.dl || []) as DItem[]) if (d.st === 'late' && S.day - (d.d || d.due) <= 60) { late++; pen += d.k === 'msr' ? 0.05 : 0.12; }
    if (late) out.push([`Late deliverables in the last two months (${late})`, -Math.min(0.3, Math.round(pen * 100) / 100)]);
  }
  const dv = divCparsLine(c); if (dv) out.push(dv);
  return out;
}
/** Bid lines from programs: references from other offices, detractors, divisions, storyline fit, sole-source asks. */
export function programWinLines(o: Opp): [string, number][] {
  const S = G.S as any; if (!S.prog || o.tier === 'vehicle' || o.tier === 'micro') return [];
  const out: [string, number][] = [], t = relTier(o.office);
  if (t.i === 0) out.push([`${buyer(o.office)?.short || 'This office'} counts you as a detractor`, -5]);
  else if (o.tier !== 'sub') {
    let best: { b: any; t: RelTier } | null = null;
    for (const b of officesOf(o.agency)) if (b.id !== o.office) { const tt = relTier(b.id); if (tt.i >= 4 && (!best || tt.i > best.t.i) && (S.contracts.some((c: Contract) => c.office === b.id) || S.pastPerf.some((p: any) => p.agency === o.agency && !p.bad))) best = { b, t: tt }; }
    if (best) out.push([`Reference from ${best.b.short} (${best.t.name.toLowerCase()})`, best.t.i >= 5 ? 3 : 2]);
  }
  if ((o as any).adv) out.push(['The customer asked for you by name: sole-source justification', 30]);
  const dv = divWinLine(o); if (dv) out.push(dv);
  return out;
}

// ---------- customer relationship ladder ----------
export interface RelTier { i: number; id: string; name: string; what: string }
export const REL_TIERS: RelTier[] = [
  { i: 0, id: 'detractor', name: 'Detractor', what: 'Unhappy with your work. Options are at risk and they mark down your bids.' },
  { i: 1, id: 'unknown', name: 'Unknown', what: 'They barely know you.' },
  { i: 2, id: 'neutral', name: 'Neutral', what: 'They know your name and take your calls.' },
  { i: 3, id: 'supportive', name: 'Supportive', what: 'Satisfied. Option years come a little easier.' },
  { i: 4, id: 'ally', name: 'Ally', what: 'Trusts you. They give references on bids at their agency and exercise options readily.' },
  { i: 5, id: 'advocate', name: 'Strong advocate', what: 'Champions you. Strong references, near-certain options, and now and then a sole-source offer.' },
];
export function relTier(office: string): RelTier {
  const r = rel(office), g = prog().gr[office] || 0;
  if (g > G.S.day && r < 40) return REL_TIERS[0];
  return REL_TIERS[r >= 80 ? 5 : r >= 58 ? 4 : r >= 35 ? 3 : r >= 12 ? 2 : 1];
}
/** Mark an office as unhappy with you for a while (a bad rating, a hard no). */
export function grieve(office: string, days: number) { const P = prog(); P.gr[office] = Math.max(P.gr[office] || 0, G.S.day + days); }
/** Change in the odds the government exercises an option, from the relationship. */
export function optionOdds(c: Contract) { const t = relTier(officeOfC(c)).i; return [-0.15, 0, 0, 0.02, 0.04, 0.06][t]; }

// ---------- actions ----------
const dayLabel = (d: number) => dateLabel(d, { month: 'short', day: 'numeric', year: 'numeric' });
const round1 = (v: number) => Math.round(v * 10) / 10;
/** Move bench staff into this contract's open seats now, then post jobs for what is still short. */
export function escalateStaffing(cid: string): string {
  const S = G.S, c = S.contracts.find(x => x.id === cid); if (!c) return 'Not found.';
  if (S.energy < 4) return 'Too tired: escalating staffing takes 4 energy.';
  S.energy -= 4; let moved = 0, posted = 0;
  for (const g of staffingGaps().filter(g => g.c.id === cid)) {
    let n = 0;
    for (const e of S.employees) { if (n >= g.short) break; if (e.assign === 'bench' && e.fn === g.fn) { e.assign = 'c:' + c.id; n++; moved++; } }
    if (n) staffChanged();
    const left = g.short - n;
    if (left > 0 && !S.reqs.some(r => (r as any).forC === c.id && r.fn === g.fn)) { const r = openReq({ fn: g.fn, level: 'mid', clearance: 'None', mode: 'hybrid', salary: Math.round(marketPay(g.fn, 'mid', 'None') * 1.05), seats: left, posting: 'boards', forC: c.id }); if (r) posted += left; }
  }
  meta(c).esc = S.day + 30;
  log(`Staffing escalated on ${c.title}: ${moved} moved off the bench${posted ? `, ${posted} seat${posted > 1 ? 's' : ''} posted on job boards at 5% over market` : ''}.${!moved && !posted ? ' Nothing to fill: every seat is covered or already posted.' : ''}`, moved ? 'good' : '');
  return '';
}
/** Ask the contracting officer for a ceiling increase (time and materials, labor hour, cost-plus) or a scope modification. */
export function requestMod(cid: string, k: 'mod' | 'ceil'): string {
  const S = G.S, c = S.contracts.find(x => x.id === cid); if (!c) return 'Not found.';
  const m = meta(c), T = terms(c);
  if (m.ask || T.ceilAsk) return 'A request is already with the contracting officer.';
  if (S.energy < 6) return 'Too tired: a request takes 6 energy.';
  if (k === 'ceil' && T.t === 'ffp') return 'Fixed-price work has no ceiling. Ask for a scope modification instead.';
  if (k === 'mod' && monthsLeft(c) < 3) return 'Too close to the end of the contract for a modification.';
  S.energy -= 6; m.ask = { d: S.day + 10, k };
  log(`You asked the contracting officer for a ${k === 'ceil' ? 'ceiling increase' : 'scope modification'} on ${c.title}. Expect an answer in about ten days.`);
  return '';
}
/** Put a program review on the calendar: the quality review meeting with the contract team. */
export function programReview(cid: string, kind: 'quality' | 'risk' = 'quality'): string {
  const S = G.S, c = S.contracts.find(x => x.id === cid); if (!c) return 'Not found.';
  const pm = pmOf(c), staff = coverage(c).staff;
  const pick: any = kind === 'risk' ? { t: 'risk', tg: c.id, who: [pm, ...staff.filter(e => e !== pm).sort((a, b) => b.skill - a.skill)].filter(Boolean).slice(0, 4).map((e: any) => e.id) } : { t: 'quality', tg: c.id };
  const err = meetingBlock(pick); if (err) return err;
  const sl = nextSlot(S.day, kind === 'risk' ? 1 : 1, c.id, 9);
  const r = scheduleMeeting({ ...pick, d: sl.d, h: sl.h }); if (r) return r;
  meta(c).rev = S.day;
  log(`${kind === 'risk' ? 'Risk review' : 'Program review'} on ${c.title} is on your calendar for ${dayLabel(sl.d)}.`);
  return '';
}

// ---------- storyline programs ----------
export type StoryKind = 'itmod' | 'ai' | 'cyber' | 'cloud' | 'ship';
export const STORY: Record<StoryKind, { name: string; title: string; dom: ServiceDomain; alt: ServiceDomain; agencies: string[]; blurb: string }> = {
  itmod: { name: 'IT modernization', title: 'Enterprise IT Modernization', dom: 'swe', alt: 'ba', agencies: ['va', 'irs', 'cms', 'state', 'faa'], blurb: 'Replace a decades-old mission system in phases, without dropping the mission while you do it.' },
  ai: { name: 'AI initiative', title: 'Mission AI Initiative', dom: 'data', alt: 'swe', agencies: ['nih', 'cms', 'dhs', 'usaf', 'nasa'], blurb: 'Put machine learning to work on a real mission problem, from data access to a model people trust.' },
  cyber: { name: 'Cyber program', title: 'Zero Trust Cyber Program', dom: 'cyber', alt: 'itops', agencies: ['disa', 'dhs', 'army', 'doj', 'state'], blurb: 'Move an agency to zero trust: inventory, identity, segmentation and continuous monitoring.' },
  cloud: { name: 'Cloud migration', title: 'Enterprise Cloud Migration', dom: 'itops', alt: 'swe', agencies: ['gsa', 'irs', 'va', 'faa', 'dla'], blurb: 'Move hundreds of applications out of an aging data center in waves.' },
  ship: { name: 'Shipbuilding support', title: 'Shipbuilding Program Support', dom: 'pm', alt: 'data', agencies: ['navy'], blurb: 'Program management, engineering data and schedule analytics for a new ship class.' },
};
/** Can the company be considered for storyline work? */
export function storyQualified() { const S = G.S; return pastPerfCount() >= 4 && S.employees.length >= 20 && S.rep >= 30 && ttm() >= 2e6; }
export function storyOpps(): Opp[] { const P = prog(); return G.S.opps.filter(o => P.sto[o.id]); }
/** A storyline opportunity appears as a forecast. Exported so tests can force one. */
export function spawnStoryOpp(kind?: StoryKind): Opp | null {
  const S = G.S, P = prog(), ks = Object.keys(STORY) as StoryKind[];
  const k = kind || ks[Math.floor(rnd('sk' + S.day) * ks.length)], K = STORY[k];
  const ag = K.agencies[Math.floor(rnd('sa' + S.day) * K.agencies.length)];
  const o = genOpp({ tier: isSmall() ? 'sb' : 'fo', agency: ag, stage: 'forecast', seen: 'forecast' });
  const annual = Math.round(Math.max(2.5e6, Math.min(60e6, ttm() * 0.22)) / 1e5) * 1e5;
  const fte = annual / B.delivery.billPerFte;
  Object.assign(o, { title: `${K.title}, Phase 1`, domain: K.dom, naics: NAICS[K.dom], value: annual, months: 36 + Math.floor(rnd('sm' + S.day) * 3) * 12, tracked: true,
    lcats: [{ fn: K.dom, n: Math.max(2, Math.round(fte * 0.72)) }, { fn: K.alt, n: Math.max(1, Math.round(fte * 0.16)) }, { fn: 'pm', n: Math.max(1, Math.round(fte * 0.12)) }] });
  o.effort *= 1.25; (o as any).story = k; delete (o as any).ctype; delete (o as any).sla;
  if (o.setAside !== 'F&O' && o.setAside !== 'SB') o.setAside = isSmall() ? 'SB' : 'F&O';
  S.opps.push(o); P.sto[o.id] = { k, t: o.title, off: o.office, d: S.day }; pstat('story');
  const b = buyer(o.office);
  sendMail({ t: 'note', f: 'o:' + o.office, s: `Industry notice: ${o.title}`, h: Math.min(17, S.hour + 0.4), b: `${b?.name || 'Our office'} is planning a multi-phase ${K.name.toLowerCase()} program and is inviting qualified firms to follow it.\n\n${K.blurb}\n\nPhase 1 is about ${moneyShort(annual)} a year for ${o.months / 12} years, roughly ${Math.round(fte)} people. Later phases go to whoever delivers Phase 1 well. The RFP is expected ${dayLabel(o.rfpDay)}.\n\nIt is tracked in your pipeline. Capture work before the RFP matters more than usual on a program this size.` });
  log(`Storyline opportunity: ${o.title} (${b?.short || ''}), about ${moneyShort(annual)} a year. It is in your pipeline as a forecast.`, 'big');
  toast('New storyline program in the pipeline');
  return o;
}
function storyMonthly() {
  const S = G.S, P = prog();
  for (const id of Object.keys(P.sto)) if (!S.opps.some(o => o.id === id) && !S.props.some(p => p.opp.id === id) && S.day - P.sto[id].d > 30 && !S.contracts.some(c => c.title === P.sto[id].t)) delete P.sto[id];
  if (Object.keys(P.sto).length || !storyQualified()) return;
  const live = S.contracts.filter(c => meta(c).story).length; if (live >= 3) return;
  if (rnd('so' + monthIndex(S.day)) < (P.storyWon ? 0.06 : 0.1)) spawnStoryOpp();
}
/** New contracts: tag storyline awards and start their arc. */
function tagAwards() {
  const S = G.S, P = prog(); if (!Object.keys(P.sto).length) return;
  for (const c of S.contracts) {
    const m = meta(c); if (m.story) continue;
    const id = Object.keys(P.sto).find(k => P.sto[k].t === c.title && P.sto[k].off === officeOfC(c) && c.startDay >= P.sto[k].d); if (!id) continue;
    const k = P.sto[id].k; delete P.sto[id];
    m.story = { k, ph: 1, step: 0, next: c.startDay + 3 * B.time.monthDays, won: S.day };
    const first = !P.storyWon; if (first) P.storyWon = S.day; pstat('storyWon');
    const coo = S.employees.find(isCOO);
    sendMail({ t: 'note', f: coo ? 'e:' + coo.id : 'o:' + officeOfC(c), s: `${c.title}: what comes next`, h: Math.min(18, S.hour + 0.5), b: `${first ? 'This is the first program of this size we have won. ' : ''}${STORY[k].blurb}\n\nThe customer will judge Phase 1 on three moments: the first few months of discovery, a hard middle stretch, and a phase review with their program executive. Deliver well and Phase 2 comes to us as a modification, not a new competition.\n\nIt shows up in Programs with its own arc. Put a strong program manager on it.\n\n${coo ? coo.name : buyer(officeOfC(c))?.short || ''}` });
    log(`${c.title} is a storyline program. Its arc is in Programs.`, 'big');
  }
}
function storyDaily() {
  const S = G.S;
  for (const c of S.contracts) { const m = meta(c), st = m.story; if (!st || st.step >= 3 || S.day < st.next) continue; fireArc(c, st.k, st.step); st.step++; st.next = S.day + (st.step === 1 ? 5 : 6) * B.time.monthDays; }
}
/** Phase review outcome: the next phase comes as a modification when delivery was good. */
export function phaseOutcome(c: Contract, boost: number) {
  const S = G.S, m = meta(c), st = m.story; if (!st) return;
  const t = relTier(officeOfC(c)).i, score = (c.avgCpars || 3) + boost + (t >= 3 ? 0.3 : t === 0 ? -0.6 : 0);
  if (score >= 3.6) {
    const add = Math.round(c.annual * 0.3); c.annual += add; c.months += 12;
    for (const l of c.lcats) l.n = Math.round(l.n * 1.3 * 2) / 2; staffChanged();
    st.ph++; pstat('phase'); st.step = 2; if (/Phase \d+$/.test(c.title)) c.title = c.title.replace(/Phase \d+$/, `Phase ${st.ph}`); st.next = S.day + 8 * B.time.monthDays; addRel(officeOfC(c), 6);
    modal(`Phase ${st.ph} awarded`, `${buyer(officeOfC(c))?.short || 'The customer'} awarded Phase ${st.ph} of ${c.title.replace(/, Phase \d+$/, '')} as a modification: ${money(add)} a year more and another year of work. ${Math.round(c.lcats.reduce((a, l) => a + l.n, 0))} seats now. Staff the new ones.`, true);
    log(`Phase ${st.ph} of ${c.title.replace(/, Phase \d+$/, '')} awarded as a modification: +${moneyShort(add)} a year, +12 months.`, 'big');
  } else {
    st.step = 3;
    log(`The program executive closed out Phase ${st.ph} of ${c.title} without a follow-on phase. Ratings and the relationship were not strong enough.`, 'bad');
  }
}

// ---------- sole-source offers for advocates ----------
function advocateOffers() {
  const S = G.S, mo = monthIndex(S.day);
  const P: any = prog(); if (S.opps.some(o => (o as any).adv) || S.day - (P.advLast ?? -999) < 180) return;
  for (const off of new Set(S.contracts.map(officeOfC))) {
    if (relTier(off).i < 5 || rnd('adv' + off + mo) > 0.025) continue;
    const ref = S.contracts.filter(c => officeOfC(c) === off).sort((a, b) => b.annual - a.annual)[0]; if (!ref) continue;
    const o = genOpp({ tier: isSmall() ? 'sb' : 'fo', office: off, stage: 'rfp' });
    const dom = (ref.lcats[0]?.fn as ServiceDomain) in SERVICES ? ref.lcats[0].fn as ServiceDomain : o.domain;
    const annual = Math.round(ref.annual * (1 + rnd('advv' + off + mo) * 0.5) / 1000) * 1000, fte = annual / B.delivery.billPerFte;
    Object.assign(o, { title: `${SERVICES[dom][Math.floor(rnd('advt' + off) * SERVICES[dom].length)]} (sole-source)`, domain: dom, naics: NAICS[dom], value: annual, months: 24, setAside: isSmall() ? 'SB' : 'F&O', tracked: true, capture: 60, comp: 1, rival: undefined,
      lcats: fte > 3 ? [{ fn: dom, n: Math.round(fte * 0.85 * 2) / 2 }, { fn: 'pm', n: Math.max(1, Math.round(fte * 0.15)) }] : [{ fn: dom, n: Math.max(1, Math.round(fte * 2) / 2) }] });
    (o as any).adv = 1; P.advLast = S.day; pstat('adv'); delete (o as any).ctype; delete (o as any).sla; S.opps.push(o);
    sendMail({ t: 'note', f: 'o:' + off, s: `Sole-source request: ${o.title}`, h: Math.min(17, S.hour + 0.3), b: `We have new work and we would rather not run a competition for it. Your team on ${ref.title} has earned that.\n\nWe are writing a sole-source justification for about ${moneyShort(annual)} a year over two years. The RFP is in your pipeline now. Send us a proposal by ${dayLabel(o.due)}.` });
    log(`${buyer(off)?.short} offered you sole-source work because they are strong advocates: ${o.title}.`, 'big'); toast('Sole-source offer from an advocate');
    return;
  }
}

// ---------- ticks ----------
/** Daily, from dailyDelivery: deliverables, delivery events, story arcs, requests to the CO, divisions. */
export function programsDaily() {
  const S = G.S; if (!S.contracts.length && !(S as any).prog) return;
  const P = prog(), mo = monthIndex(S.day);
  tagAwards(); dailyDeliverables(); dailyDEvents(); storyDaily(); answerAsks(); divisionsDaily();
  if (P.lm !== mo) { P.lm = mo; programsMonthly(); }
}
function programsMonthly() {
  const S = G.S, P = prog();
  for (const id of Object.keys(P.c)) if (!S.contracts.some(c => c.id === id)) delete P.c[id];
  for (const k of Object.keys(P.gr)) if (P.gr[k] < S.day) delete P.gr[k];
  storyMonthly(); advocateOffers(); divisionsMonthly();
}
/** Monthly per contract, from monthlyDelivery right after the CPARS rating: score history, grievances, event roll. */
export function programsMonthContract(c: Contract) {
  const S = G.S, m = meta(c), last = c.cpars[c.cpars.length - 1];
  if (last) { m.perf.push([monthIndex(S.day - 1), perfScore(c)]); if (m.perf.length > 24) m.perf.shift(); }
  if (last && last <= 2) grieve(officeOfC(c), 150);
  // the feedback loop: customers warm to good delivery and cool on bad
  if (last) addRel(officeOfC(c), [0, -3, -1.5, 0, 0.1, 0.2][last]);
  m.fx = m.fx.filter(f => f[2] >= S.day);
  ensureSchedule(c);
  monthlyDEventRoll(c);
}
function answerAsks() {
  const S = G.S;
  for (const c of S.contracts) {
    const m = (prog().c[c.id]); if (!m || !m.ask || S.day < m.ask.d) continue;
    const k = m.ask.k; delete m.ask;
    const t = relTier(officeOfC(c)).i, p = Math.max(0.1, Math.min(0.92, 0.35 + (c.avgCpars - 3) * 0.2 + t * 0.08 + pmQuality(c) * 0.15));
    const yes = rnd('ask' + c.id + S.day) < p, T = terms(c);
    if (k === 'ceil') {
      if (yes) { T.ceilAdd = cents(T.ceilAdd + c.annual * 0.12); T.told = 0; log(`The CO raised the ceiling on ${c.title} by ${money(c.annual * 0.12)}.`, 'good'); }
      else { log(`The CO declined a ceiling increase on ${c.title}. Keep staffing at plan or the extra hours go unpaid.`, 'bad'); addRel(officeOfC(c), -1); }
    } else {
      if (yes) { const add = Math.round(c.annual * 0.1); c.annual += add; for (const l of c.lcats) l.n = Math.round(l.n * 1.1 * 2) / 2; T.funded = cents(T.funded + add / 2); staffChanged(); log(`Modification signed on ${c.title}: +${money(add)} a year and about 10% more seats. Staff them.`, 'good'); toast('Modification signed: ' + c.title); }
      else { log(`The CO said no to a modification on ${c.title}: ${c.avgCpars < 3 ? 'they want better delivery first' : 'no money this year'}.`, 'bad'); }
    }
  }
}

// ---------- portfolio ----------
export function programPortfolio() {
  return G.S.contracts.filter(c => !c.terminated).map(c => ({ c, h: health(c), t: ptier(c), pm: pmOf(c), b: burnOf(c), rel: relTier(officeOfC(c)), perf: meta(c).perf }));
}

