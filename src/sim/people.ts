import { workAccept } from './culture';
import { pd, pdNeeds, pdAdd, pdRunner, pdReqSeats, pdPrune } from './peopledesk';
import { hasPerk } from './perks';
import { hasCap } from './capabilities';
import { hasAmenity } from './amenities';
import { appBoost, appCredit } from './apps';
import { G, log, toast, money, changed } from './ctx';
import { BALANCE as B, FN_PAY_MULT, LEVELS } from '../config/balance';
import { defaultTitle, titlesFor, fitLevel } from '../config/positions';
import { FIRST, LAST, FUNCTIONS, FN_IDS, ADJACENT, WORKSTREAMS } from '../config/content';
import { makeLook, type Look } from '../config/looks';
import type { Contract, Person, Req } from '../core/state';
import { clamp } from '../core/modifiers';
import { coverage, levelOf, moraleTarget, office, seatsUsed, titleOf, totalSeats, wsCount, wsPeople, wsShare, staffChanged, altOf, timeShare, fnCredit, creditLimit, burn } from './derived';
import { post } from '../core/ledger';
import { agency, addRel } from './opps';
import { counterIssue, openIssues, resolveIssue } from './politics';
import { openDecisions, decide } from './partners';
import { RIVALS, BUYERS } from '../config/content';
import { tally } from './backoffice';
import { teamLog, personTally, leadLoads, leadPool, needsDirection } from './leads';
import { teamStat, decider, roleOf } from './roles';
import { levelLock, execPayFactor, benchBoost, pullFromBench, isExecLevel, execHired } from './execs';
import { itJoin, itLeave } from './itops';
import { lifeJoin, lifeLeave } from './lifecycle';
import { hrQuit, quitCurve } from './engagement';
import { appealMult, benefitValue } from './benefits';
import { typeAccept } from './comp';
/** Offer acceptance from the benefits package and the position's pay type (benefits.ts, comp.ts). */
const hrAccept = (r: Req, a: Person) => Math.max(-0.2, Math.min(0.12, benefitValue({ mode: r.mode, fn: r.fn, level: r.level }) * 0.012)) + typeAccept(r);
import { candClearance, clrFit, reqClrFor, canSit } from './clearance';
import { org } from './reports';
import { spanCap } from './growth';
const rivalName = () => { const r: any = G.rng.pick(RIVALS as any); return r.name || r; };

export function randomLook(): Look { return makeLook(() => G.rng.next()); }
export const randomName = () => G.rng.pick(FIRST) + ' ' + G.rng.pick(LAST);

export function salaryFor(fn: Person['fn'], level: string, clearance: string) {
  const L = levelOf(level);
  return Math.round(G.rng.range(L.min, L.max) * FN_PAY_MULT[fn] * execPayFactor(level) * (B.people.clearancePremium[clearance] || 1) / 1000) * 1000;
}
// Half the market is people who fit roles you are trying to fill (open contract seats); recruiters raise that share.
function neededFunctions() { return G.S.contracts.flatMap(c => coverage(c).cov < 1 ? c.lcats.map(l => l.fn) : []); }
export function genCandidate(): Person {
  const S = G.S, rng = G.rng, rq = wsCount('recruit');
  const need = neededFunctions();
  const fn = need.length && rng.chance(0.5 + Math.min(0.3, rq * 0.1)) ? rng.pick(need) : rng.pick(FN_IDS);
  const maxIdx = clamp(2 + Math.floor(S.rep / 11) + Math.floor(rq), 2, LEVELS.length - 1);
  const lvIdx = Math.min(maxIdx, Math.floor(Math.pow(rng.next(), 1.6) * (maxIdx + 1)));
  const L = levelOf(fitLevel(fn, LEVELS[lvIdx].id));
  const clear = candClearance(() => rng.next(), rq); // cleared people are scarce (clearance.ts)
  const tl = titlesFor(fn, L.id);
  return withContacts({ id: rng.id(), name: randomName(), fn, level: L.id, title: tl.length ? rng.pick(tl) : undefined, skill: clamp(rng.int(L.skill[0], L.skill[1]) + (rq > 1 ? 1 : 0), 1, 10),
    salary: salaryFor(fn, L.id, clear), clearance: clear, look: randomLook(), morale: 70, mode: 'remote', assign: FUNCTIONS[fn].ws,
    wantsMode: rng.pick(['remote', 'hybrid', 'hybrid', 'onsite', 'any']) });
}
/** A passer-by who does this kind of work (street recruiting): junior to mid, rarely cleared. */
export function streetCandidate(fn?: Person['fn']): Person {
  const rng = G.rng, need = staffingGaps().map(g => g.fn);
  const f = fn || (need.length && rng.chance(0.7) ? rng.pick(need) : rng.pick(FN_IDS));
  const lv = rng.pick(['junior', 'junior', 'mid', 'mid', 'senior'].filter(id => LEVELS.some(L => L.id === id)));
  const L = levelOf(fitLevel(f, lv)), clear = rng.chance(0.12) ? 'Secret' : 'None', tl = titlesFor(f, L.id);
  return withContacts({ id: rng.id(), name: randomName(), fn: f, level: L.id, title: tl.length ? rng.pick(tl) : undefined,
    skill: clamp(rng.int(L.skill[0], L.skill[1]) - (rng.chance(0.4) ? 1 : 0), 1, 10), salary: Math.round(salaryFor(f, L.id, clear) * 0.95 / 1000) * 1000,
    clearance: clear, look: randomLook(), morale: 72, mode: 'remote', assign: FUNCTIONS[f].ws, wantsMode: rng.pick(['hybrid', 'onsite', 'any', 'remote']) });
}
/** Hire someone you met on the street straight onto a contract seat (or the bench): no placement fee, no reputation gate below senior. */
export function hireOffStreet(c: Person, contractId: string | null) {
  const S = G.S;
  if (S.cash < c.salary / 26) return `You can't cover ${c.name}'s first paycheck right now.`;
  if (hiringLoad() >= hiringBandwidth()) return `Your team has onboarded ${hiringLoad()} people in 30 days and is at capacity (${hiringBandwidth()}). Put someone on HR or recruiting, or use a staffing agency.`;
  const ct = contractId ? S.contracts.find(x => x.id === contractId && !x.terminated) : null;
  c.mode = c.wantsMode === 'onsite' || c.wantsMode === 'hybrid' ? (seatsUsed() < totalSeats() ? c.wantsMode as any : 'remote') : 'remote';
  c.assign = ct ? 'c:' + ct.id : 'bench'; c.hiredDay = S.day; c.morale = 76; (c as any).street = true;
  S.employees.push(c); S.stats.hires++; bringContacts(c); staffChanged(); itJoin(c); lifeJoin(c);
  log(`You recruited ${c.name} off the street as ${titleOf(c)} at ${money(c.salary)}${ct ? `, starting on ${ct.title}` : ''}. No placement fee.`, 'good');
  return '';
}
export function refreshCandidates() {
  const P = B.people, n = Math.min(P.candidatesMax, P.candidatesBase + Math.floor(teamStat('r.vol') * P.candidatesPerRecruiter));
  const met = G.S.candidates.filter(c => c.met);
  G.S.candidates = [...met, ...Array.from({ length: n }, genCandidate)];
}
export function hireFee(c: Person) { return c.level === 'intern' ? 0 : Math.round(c.salary * (wsCount('recruit') >= 1 ? B.people.placementFeeWithRecruiter : B.people.placementFee) * (1 - appBoost('rec.fee'))); }

export function hire(cid: string, mode: Person['mode']) {
  const S = G.S, c = S.candidates.find(x => x.id === cid); if (!c) return;
  { const lk = levelLock(c.fn, c.level, c.title); if (lk) { toast(`${c.name}: ${lk}`, 'bad'); return; } }
  if (mode !== 'remote' && seatsUsed() >= totalSeats()) { toast('No free seats. Lease a bigger office or hire remote.', 'bad'); return; }
  if (hiringLoad() >= hiringBandwidth()) { toast(`Your team has onboarded ${hiringLoad()} people in 30 days and is at capacity (${hiringBandwidth()}). Put someone on HR or recruiting, or use a staffing agency.`, 'bad'); return; }
  if (c.wantsMode !== 'any' && c.wantsMode !== mode && G.rng.chance(0.5)) { toast(`${c.name} turned it down. They wanted ${c.wantsMode}.`, 'bad'); S.candidates = S.candidates.filter(x => x.id !== cid); return; }
  const fee = hireFee(c);
  if (S.cash < fee) { toast(`The placement fee is ${money(fee)}. Not enough cash.`, 'bad'); return; }
  if (fee) post(S, { d: S.day, a: 'recruiting', pl: -fee, cash: -fee, m: 'Placement fee: ' + c.name });
  c.mode = mode; c.hiredDay = S.day; c.morale = c.wantsMode === mode || c.wantsMode === 'any' ? 78 : 62; execSeat(c);
  S.candidates = S.candidates.filter(x => x.id !== cid);
  S.employees.push(c); S.stats.hires++; bringContacts(c); execHired(c); itJoin(c); lifeJoin(c);
  log(`You hired ${c.name} as ${titleOf(c)} at ${money(c.salary)}${fee ? ` (placement fee ${money(fee)})` : ''}.`, 'good');
}
/** Everything a new hire goes through (contacts, IT kit and accounts, background check, onboarding, probation).
 *  Hires that skip hire() (committed proposal hires) call this too (report bug 5). */
export function joinHooks(c: Person) { bringContacts(c); itJoin(c); lifeJoin(c); }
/** Off-boarding for anyone who leaves outside fire()/quits: IT access revoked, exit case opened (report bug 6). */
export function offboard(e: Person, why = '') { itLeave(e); lifeLeave(e, 'resign', why); }
/** How you handle letting someone go. Kind is the default; generous costs more and stings less; cold is cheap and stings more. */
export const FIRE_STYLES = {
  kind: { label: 'Tell them straight, with respect', weeks: 0, hit: 3 },
  generous: { label: 'Be generous: four extra weeks and a reference', weeks: 4, hit: 1 },
  cold: { label: 'Keep it short: badge, laptop, door', weeks: -1, hit: 6 },
} as const;
export function fireOutcome(eid: string, style: keyof typeof FIRE_STYLES = 'kind') {
  const e = G.S.employees.find(x => x.id === eid); if (!e) return null;
  const st = FIRE_STYLES[style] || FIRE_STYLES.kind, weeks = Math.max(1, B.people.severanceWeeks + st.weeks);
  return { weeks, sev: Math.round(e.salary / 52 * weeks), hit: st.hit };
}
export function fire(eid: string, style: keyof typeof FIRE_STYLES = 'kind') {
  const S = G.S, e = S.employees.find(x => x.id === eid); if (!e) return '';
  const o = fireOutcome(eid, style)!;
  S.employees = S.employees.filter(x => x.id !== eid); itLeave(e); lifeLeave(e, 'fire');
  post(S, { d: S.day, a: 'severance', pl: -o.sev, cash: -o.sev, m: 'Severance: ' + e.name });
  S.employees.forEach(x => x.morale = clamp(x.morale - o.hit, 0, 100));
  let tail = '';
  if (style === 'generous') { S.contacts += 1; tail = ` ${e.name.split(' ')[0]} thanked you and promised to send people your way.`; }
  if (style === 'cold' && G.rng.next() < 0.25) { S.rep = Math.max(0, S.rep - 1); tail = ` ${e.name.split(' ')[0]} posted about it online. Reputation -1.`; }
  const msg = `You let ${e.name} go with ${o.weeks} weeks severance (${money(o.sev)}).${style === 'cold' ? ' The office went quiet for the rest of the day.' : ''}${tail}`;
  log(msg, 'bad'); return msg;
}
export function setAssign(eid: string, a: string) { staffChanged(); const e = G.S.employees.find(x => x.id === eid); if (e) { e.assign = a; if ((e as any).split === a.slice(2) || !a.startsWith('c:')) delete (e as any).split; } }
/** Put someone half-time on a second contract (or '' to undo). Only for people already on a contract. */
/** Extra areas (up to 2 more) for someone on a corporate workstream; focus drops with each one. */
export function setAreas(eid: string, areas: string[]) {
  const e: any = G.S.employees.find(x => x.id === eid); if (!e) return;
  if (e.assign === 'bench' || e.assign.startsWith('c:')) { e.areas = []; staffChanged(); return; }
  e.areas = [...new Set(areas.filter(a => a && a !== 'bench' && a !== e.assign && !a.startsWith('c:')))].slice(0, 2); staffChanged();
}
export function setSplit(eid: string, cid: string) {
  const S = G.S, e = S.employees.find(x => x.id === eid) as any; if (!e) return 'Gone.';
  if (!cid) { delete e.split; staffChanged(); return ''; }
  if (!e.assign.startsWith('c:')) return 'Put them on a contract first.';
  if (e.assign === 'c:' + cid) return 'That is already their contract.';
  if (!S.contracts.some(c => c.id === cid && !c.terminated)) return 'No such contract.';
  e.split = cid; staffChanged(); return '';
}
export function setMode(eid: string, m: Person['mode']) {
  const e = G.S.employees.find(x => x.id === eid); if (!e) return;
  if (m !== 'remote' && e.mode === 'remote' && seatsUsed() >= totalSeats()) { toast('No free seats.', 'bad'); return; }
  e.mode = m; e.morale = clamp(e.morale + (e.wantsMode === m ? 5 : e.wantsMode === 'any' ? 0 : -8), 0, 100);
}
export function dailyPeople() {
  const S = G.S, P = B.people, ctx = { hr: teamStat('h.morale'), ops: wsCount('ops') }, quitP = P.quitChance * (1 - Math.min(0.5, 0.15 * teamStat('h.retain'))) * (1 - appBoost('hr.quit'));
  for (const e of S.employees) {
    if ((e as any).pre) continue; // hired, not started (lifecycle.ts)
    const target = moraleTarget(e, ctx).raw();
    e.morale = clamp(e.morale + (target - e.morale) * P.moraleDrift + G.rng.range(-1.5, 1.5), 0, 100);
    const ex = e as any;
    if (ex.flight && S.day > ex.flight) { delete ex.flight; ex.quit = true; S.stats.quits++; const xs: any[] = ((S as any).exits ||= []); xs.push({ d: S.day, why: 'Took a competing offer', fn: e.fn }); if (xs.length > 60) xs.shift(); log(`${e.name} left for a competitor. Nobody countered.`, 'bad'); continue; }
    if (ex.flight) continue;
    if (e.morale < 55 && e.skill >= 7 && !(ex.countered && S.day - ex.countered < 365) && openIssues().length < 3 && G.rng.chance(quitP * hrQuit(e) * quitCurve(e.morale))) { counterIssue(e, rivalName()); continue; }
    if (e.morale < 55 && G.rng.chance(quitP * hrQuit(e) * quitCurve(e.morale))) {
      (e as any).quit = true; S.stats.quits++;
      const worst = moraleTarget(e, ctx).parts.filter(p => p.kind === 'add' && p.value < 0).sort((a, b) => a.value - b.value)[0];
      const why = worst ? worst.label : 'Pay and growth elsewhere';
      const ex: any[] = ((S as any).exits ||= []); ex.push({ d: S.day, why, fn: e.fn }); if (ex.length > 60) ex.shift();
      log(`${e.name} (${titleOf(e)}) resigned. Morale was ${Math.round(e.morale)}. Exit interview: ${why.toLowerCase()}.`, 'bad');
    }
  }
  for (const e of S.employees) if ((e as any).quit) { itLeave(e); lifeLeave(e, 'resign', ((S as any).exits || []).filter((x: any) => x.d === S.day && x.fn === e.fn).slice(-1)[0]?.why); }
  S.employees = S.employees.filter(e => !(e as any).quit);
}

/** Exit interview reasons over the last year, most common first. */
export function exitReasons() {
  const S: any = G.S, m = new Map<string, number>();
  for (const x of S.exits || []) if (S.day - x.d <= 365) m.set(x.why, (m.get(x.why) || 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}
// ---------- Requisitions: post a job, applicants trickle in, interview, offer ----------
export function marketPay(fn: Person['fn'], level: string, clearance: string) {
  const L = levelOf(level); return Math.round((L.min + L.max) / 2 * FN_PAY_MULT[fn] * execPayFactor(level) * (B.people.clearancePremium[clearance] || 1) / 1000) * 1000;
}
export function reqRate(r: Req) {
  const P = B.people, S = G.S;
  return P.reqBaseRate * Math.pow(r.salary / marketPay(r.fn, r.level, r.clearance), P.reqSalaryExp) * (1 + S.rep / P.reqRepDiv)
    * (1 + Math.min(P.reqRecruiterMax, teamStat('r.vol')) * P.reqRecruiter) * (1 + Math.min(0.3, 0.1 * teamStat('m.brand'))) * (hasPerk('magnet') ? 1.2 : 1) * (hasCap('brand') ? 1.2 : 1) * (r.posting === 'boards' ? P.reqBoards : r.posting === 'agency' ? P.reqAgency : 1)
    * (P.reqClearance[r.clearance] ?? 1) * (r.clearance !== 'None' ? 1 + Math.min(1.5, 0.6 * teamStat('s.clear')) : 1) * (P.reqLevel[r.level] ?? 1) * (1 + benchBoost(r.fn)) * appealMult(r); // benefits.ts
}
/** New hires your own team can onboard in 30 days. Staffing-agency placements do not count against it. */
export const hiringBandwidth = () => Math.floor((hasCap('onboard') ? 3 : 0) + B.people.onboardFounder + teamStat('r.onboard') * B.people.onboardRecruiter + teamStat('h.onboard') * B.people.onboardHr);
export const hiringLoad = () => G.S.employees.filter(e => e.hiredDay != null && e.hiredDay > G.S.day - 30 && !(e as any).viaAgency).length;
/** Staffing firms add hands, but not without limit: they can place about as many people a month as your own team can onboard, plus a few. */
export const agencyBandwidth = () => Math.floor(B.people.agencyBase + hiringBandwidth() * B.people.agencyShare);
export const agencyLoad = () => G.S.employees.filter(e => e.hiredDay != null && e.hiredDay > G.S.day - 30 && (e as any).viaAgency).length;
export function openReq(spec: { fn: Person['fn']; level: string; clearance: string; mode: Person['mode']; salary: number; seats?: number; posting?: Req['posting']; title?: string; forC?: string; forP?: string }) {
  const S = G.S;
  { const lk = levelLock(spec.fn, spec.level, spec.title); if (lk) { toast(lk, 'bad'); return null; } }
  const r: Req = { id: G.rng.id(), fn: spec.fn, level: spec.level, clearance: spec.clearance, mode: spec.mode, salary: spec.salary || marketPay(spec.fn, spec.level, spec.clearance), seats: spec.seats || 1,
    posting: spec.posting || 'free', opened: S.day, applicants: [], acc: 0, title: spec.title || defaultTitle(spec.fn, spec.level) || undefined };
  if (spec.forC) (r as any).forC = spec.forC;
  if (spec.forP) { const p = S.props.find(x => x.id === spec.forP); if (p) { (r as any).forP = p.id; (r as any).forT = p.opp.title; } }
  S.reqs.push(r);
  log(`You posted a requisition for ${titleOf(r as any)} at ${money(r.salary)}.`);
  return r;
}
/** Delivery executives (directors and up in a billable skill) run the business from the office, not from the bench. */
function execSeat(a: Person) { if (FUNCTIONS[a.fn].ws === 'bench' && isExecLevel(a.level) && roleOf(a).fn === 'delivery' && !roleOf(a).fx['d.cpars']) { a.assign = 'ops'; staffChanged(); } }
/** Every offer made from a requisition, for the recruiting metrics (os-hire.ts). Kept for 400 days. */
interface RecRow { d: number; ok: 0 | 1; days: number; p: Req['posting']; fee: number; fn: Person['fn'] }
function recLog(r: Req, ok: 0 | 1, fee: number) { const S = G.S as any, L: RecRow[] = (S.recLog ||= []); L.push({ d: S.day, ok, days: S.day - r.opened, p: r.posting, fee, fn: r.fn }); while (L.length && S.day - L[0].d > 400) L.shift(); }
/** The last 12 months of recruiting: offers, acceptance, days to fill, agency use and fees. */
export function recMetrics() {
  const S = G.S as any, L: RecRow[] = (S.recLog || []).filter((x: RecRow) => S.day - x.d <= 360), ok = L.filter(x => x.ok);
  const days = ok.map(x => x.days).sort((a, b) => a - b), med = days.length ? days[Math.floor(days.length / 2)] : 0;
  const by: Record<string, { n: number; d: number }> = {}; for (const x of ok) { const b = by[x.fn] ||= { n: 0, d: 0 }; b.n++; b.d += x.days; }
  const aged = S.reqs.filter((r: Req) => S.day - r.opened > 45).length;
  return { offers: L.length, hires: ok.length, accept: L.length ? ok.length / L.length : 0, medDays: med, agency: ok.filter(x => x.p === 'agency').length, fees: ok.reduce((a, x) => a + x.fee, 0),
    byFn: Object.entries(by).map(([fn, v]) => ({ fn, n: v.n, avg: Math.round(v.d / v.n) })).sort((a, b) => b.n - a.n), aged, open: S.reqs.reduce((a: number, r: Req) => a + r.seats, 0) };
}
export function closeReq(rid: string) { G.S.reqs = G.S.reqs.filter(r => r.id !== rid); }
// Senior hires come with a rolodex: customer relationships they bring with them. BD people bring more.
const LV_CONTACTS: Record<string, [number, number]> = { senior: [0.5, 8], manager: [1, 10], director: [1.5, 13], vp: [2, 15], svp: [2.5, 17], c: [3, 20] };
export function withContacts(p: Person): Person {
  const L = LV_CONTACTS[p.level]; if (!L) return p;
  const rng = G.rng, bd = p.fn === 'bd' || p.fn === 'mkt', n = Math.floor(L[0] + (bd ? 1 : 0) + rng.next());
  const pool = BUYERS.filter(b => b.agency !== 'sled'), out: { office: string; str: number }[] = [];
  for (let i = 0; i < n; i++) { const b = rng.pick(pool); if (!out.some(x => x.office === b.id)) out.push({ office: b.id, str: Math.round(L[1] * (bd ? 1.5 : 1) * rng.range(0.7, 1.2)) }); }
  if (out.length) (p as any).contacts = out;
  return p;
}
export function contactsText(p: Person) { const c = (p as any).contacts as { office: string }[] | undefined; return c && c.length ? c.map(x => buyerShort(x.office)).join(', ') : ''; }
function buyerShort(id: string) { const b = BUYERS.find(x => x.id === id); return b ? b.short : id; }
function bringContacts(p: Person) {
  const c = (p as any).contacts as { office: string; str: number }[] | undefined; if (!c || !c.length) return;
  for (const x of c) addRel(x.office, x.str);
  log(`${p.name} brought relationships with ${c.map(x => buyerShort(x.office)).join(', ')}.`, 'good');
}
/** A BD person who knows the office: capture there goes faster and win chance is a little higher. */
export function bdInsider(office: string) { return G.S.employees.find(e => (e.fn === 'bd' || e.fn === 'mkt') && ((e as any).contacts || []).some((x: any) => x.office === office)) || null; }
function genApplicant(r: Req): Person {
  const S = G.S, rng = G.rng, L = levelOf(r.level), mid = marketPay(r.fn, r.level, r.clearance);
  const tb = pullFromBench(r); // someone from a lost bid's talent bench: already known to you, and keen
  if (tb) return withContacts({ id: tb.id, name: tb.name, fn: r.fn, level: r.level, title: r.title, skill: tb.skill, salary: r.salary, clearance: r.clearance, look: randomLook(), morale: 74, mode: r.mode,
    assign: FUNCTIONS[r.fn].ws, wantsMode: 'any', hub: rng.chance(B.people.hubShare), known: true, ask: Math.round(mid * 0.97 / 1000) * 1000, applied: S.day, ...({ bench: tb.from } as any) });
  const skill = clamp(rng.int(L.skill[0] - 1, L.skill[1]) + (S.rep > 50 && rng.chance(0.3) ? 1 : 0) + (rng.chance(Math.min(0.6, 0.25 * teamStat('r.qual'))) ? 1 : 0), 1, 10);
  return withContacts({ id: rng.id(), name: randomName(), fn: r.fn, level: r.level, title: r.title, skill, salary: r.salary, clearance: r.clearance, look: randomLook(), morale: 72, mode: r.mode,
    assign: FUNCTIONS[r.fn].ws, wantsMode: rng.pick(['remote', 'hybrid', 'hybrid', 'onsite', 'any']), hub: rng.chance(B.people.hubShare), known: false,
    ask: Math.round(mid * rng.range(0.9, 1.15) / 1000) * 1000, applied: S.day });
}
/** The tutorial does not make a new player wait days: one keen, well-matched applicant turns up on the first open job at once. */
export function tutorialApplicant(): boolean {
  const S = G.S as any; if (S.tutApp) return false;
  const r = S.reqs.find((x: Req) => !x.applicants.length) || S.reqs[0]; if (!r) return false;
  const a: any = genApplicant(r); a.known = true; a.wantsMode = 'any'; a.ask = Math.min(a.ask || r.salary, r.salary); a.sure = true; a.skill = Math.max(a.skill, levelOf(r.level).skill[0]);
  r.applicants.unshift(a); S.tutApp = 1; changed(); return true;
}
/** What you can tell from a resume: a skill range until someone interviews them. */
export function skillGuess(p: Person) { return p.known ? String(p.skill) : `${Math.max(1, p.skill - 2)}–${Math.min(10, p.skill + 2)}`; }
export function interview(rid: string, aid: string) {
  const S = G.S, r = S.reqs.find(x => x.id === rid), a = r?.applicants.find(x => x.id === aid); if (!a) return 'Gone.';
  if (a.known) return 'Already interviewed.';
  return '';
}
export function acceptChance(r: Req, a: Person) {
  if ((a as any).sure || (a as any).ctOk) return 1;
  const rap = (a as any).rap ? ((a as any).rap - 1) * 0.3 : 0; // how the interview went (quick game)
  const modeOk = a.wantsMode === 'any' || a.wantsMode === r.mode;
  return clamp(0.55 + (r.salary - (a.ask || r.salary)) / (a.ask || r.salary) * 3 + (modeOk ? 0.15 : -0.25) + hrAccept(r, a) + workAccept(a.wantsMode, r.mode) + G.S.rep / 400 + Math.min(0.12, 0.06 * teamStat('r.accept')) + rap, 0.05, 0.97);
}
export function offer(rid: string, aid: string) {
  const S = G.S, r = S.reqs.find(x => x.id === rid), a = r?.applicants.find(x => x.id === aid); if (!r || !a) return;
  const sure = !!(a as any).sure;
  if (r.mode !== 'remote' && seatsUsed() >= totalSeats() && !sure) { toast('No free seats. Lease a bigger office or make it remote.', 'bad'); return; }
  const fee = r.posting === 'agency' && r.level !== 'intern' ? Math.round(r.salary * B.people.reqAgencyFee * (1 - appBoost('rec.fee'))) : 0;
  if (S.cash < fee) { toast(`The recruiting firm's fee is ${money(fee)}. Not enough cash.`, 'bad'); return; }
  if (!sure && r.posting === 'agency' && agencyLoad() >= agencyBandwidth()) { toast(`The staffing firms placed ${agencyLoad()} people with you in 30 days and have nobody else cleared and ready. Grow your own recruiting team.`, 'bad'); return; }
  if (!sure && r.posting !== 'agency' && hiringLoad() >= hiringBandwidth()) { toast(`Your team has onboarded ${hiringLoad()} people in 30 days and is at capacity (${hiringBandwidth()}). Hire a recruiter or HR, or use a staffing agency.`, 'bad'); return; }
  r.applicants = r.applicants.filter(x => x.id !== aid);
  const ct = (a as any).ctOk ? (a as any).counter : null;
  if (!(a as any).sure && !ct && !G.rng.chance(acceptChance(r, a))) {
    // a declined candidate who wanted more money or another work mode often comes back with terms (once)
    const wantsPay = (a.ask || 0) > r.salary, wantsMode = a.wantsMode !== 'any' && a.wantsMode !== r.mode;
    if (!(a as any).counter && (wantsPay || wantsMode) && G.rng.chance(0.65)) {
      const pay = Math.max(r.salary, Math.round((a.ask || r.salary) * (1 + G.rng.range(0, 0.04)) / 500) * 500);
      const sign = pay > r.salary * 1.06 || G.rng.chance(0.3) ? Math.round(pay * G.rng.range(0.03, 0.08) / 500) * 500 : 0;
      (a as any).counter = { pay, sign, mode: wantsMode ? a.wantsMode : r.mode, until: S.day + 3 };
      r.applicants.push(a);
      log(`${a.name} countered your offer: ${money(pay)}${sign ? ` plus a ${money(sign)} sign-on bonus` : ''}${wantsMode ? `, working ${a.wantsMode}` : ''}. They will wait three days.`);
      toast(`${a.name} countered your offer`); changed(); return;
    }
    recLog(r, 0, 0); log(`${a.name} declined your offer${(a.ask || 0) > r.salary ? ` (they wanted ${money(a.ask!)})` : a.wantsMode !== r.mode && a.wantsMode !== 'any' ? ` (they wanted ${a.wantsMode})` : ''}.`, 'bad'); toast(`${a.name} declined`, 'bad'); return; }
  if (fee) { post(S, { d: S.day, a: 'recruiting', pl: -fee, cash: -fee, m: 'Recruiting firm fee: ' + a.name }); appCredit('rec.saved', r.salary * B.people.reqAgencyFee - fee); }
  if (ct && ct.sign) post(S, { d: S.day, a: 'recruiting', pl: -ct.sign, cash: -ct.sign, m: 'Sign-on bonus: ' + a.name });
  a.salary = ct ? ct.pay : r.salary; const rmode = ct ? ct.mode : r.mode; if (ct) { delete (a as any).counter; delete (a as any).ctOk; }
  a.mode = sure && rmode !== 'remote' && seatsUsed() >= totalSeats() ? 'remote' : rmode; delete (a as any).sure; a.hiredDay = S.day; if (r.posting === 'agency') (a as any).viaAgency = true; a.morale = a.wantsMode === rmode || a.wantsMode === 'any' ? 78 : 64; a.known = true;
  if ((r as any).forC && S.contracts.some(c => c.id === (r as any).forC && !c.terminated)) { a.assign = 'c:' + (r as any).forC; staffChanged(); } else execSeat(a);
  S.employees.push(a); S.stats.hires++; if (!(G as any).instant) (globalThis as any).__qgHire?.(a.id); bringContacts(a); execHired(a); itJoin(a); lifeJoin(a); recLog(r, 1, fee);
  log(`${a.name} accepted: ${titleOf(a)} at ${money(a.salary)}${fee ? ` (firm fee ${money(fee)})` : ''}.`, 'good');
  toast(`${a.name} accepted your offer`);
  r.seats--; if (r.seats <= 0) closeReq(r.id);
}
/** Accept a candidate's counteroffer: they join on their terms. */
export function takeCounter(rid: string, aid: string) {
  const S = G.S, r = S.reqs.find(x => x.id === rid), a: any = r?.applicants.find(x => x.id === aid);
  if (!r || !a || !a.counter) return 'That counteroffer is gone.';
  if (a.counter.sign && S.cash < a.counter.sign) return `The sign-on bonus is ${money(a.counter.sign)}. Not enough cash.`;
  a.ctOk = true; const n0 = S.employees.length; offer(rid, aid); if (S.employees.length === n0) delete a.ctOk; return '';
}
/** Turn a counteroffer down: the candidate moves on. */
export function passCounter(rid: string, aid: string) {
  const S = G.S, r = S.reqs.find(x => x.id === rid), a: any = r?.applicants.find(x => x.id === aid); if (!r || !a) return '';
  r.applicants = r.applicants.filter(x => x.id !== aid); recLog(r, 0, 0); log(`You passed on ${a.name}'s counteroffer.`); changed(); return '';
}
export function dailyReqs() {
  const S = G.S, P = B.people, screen = wsCount('recruit') >= 0.5;
  for (const r of S.reqs) {
    r.acc += reqRate(r);
    while (r.acc >= 1) { r.acc -= 1; r.applicants.push(genApplicant(r)); if (screen) tally('recruit', 'apps', 1); }
    if (G.rng.chance(r.acc)) { r.acc = 0; r.applicants.push(genApplicant(r)); if (screen) tally('recruit', 'apps', 1); }
    for (const a of r.applicants) if (screen && !a.known && S.day - (a.applied || 0) >= P.screenDays) a.known = true;
    const gone = r.applicants.filter(a => S.day - (a.applied || 0) > P.applicantDays || ((a as any).counter && S.day > (a as any).counter.until));
    if (gone.length) r.applicants = r.applicants.filter(a => !gone.includes(a));
    // a popular posting stops taking resumes once the pile is full (older ones are the screened ones; keep those)
    if (r.applicants.length > P.applicantsMax) r.applicants.length = P.applicantsMax;
  }
  // A full-time recruiter runs your requisitions for you: screens, then offers the best fit.
  const dc = decider('offers');
  if (wsCount('recruit') >= 1 && dc) {
    for (const r of [...S.reqs]) {
      if ((r as any).auto === false) continue;
      if ((r as any).forP || (isExecLevel(r.level) && (r as any).auto !== true)) continue; // proposal positions wait on the award; you pick your own leaders
      if (r.posting !== 'agency' ? hiringLoad() >= hiringBandwidth() : agencyLoad() >= agencyBandwidth()) continue;
      const min = (r as any).minSkill || 5;
      const best = r.applicants.filter(a => a.known && a.skill >= min && !(a as any).counter).sort((a, b) => b.skill - a.skill)[0];
      if (best && r.mode !== 'remote' && seatsUsed() >= totalSeats() && (r as any).forC) r.mode = 'remote'; // no desk free: the recruiter offers remote rather than stall
      if (best && pdNeeds('offer')) { pdAdd('offer', 'offer:' + r.id, dc.e.name, `Offer ${best.name} the ${(r as any).title || FUNCTIONS[r.fn].noun} job`, `Best of ${r.applicants.length} applicants: skill ${best.skill}, asking ${money((best as any).ask || r.salary)}.`, { rid: r.id, aid: best.id }); continue; }
      if (best) { const rc = dc.e; const n0 = S.employees.length; offer(r.id, best.id); if (S.employees.length > n0) { tally('recruit', 'hires', 1); if (rc) personTally(rc.id, 'hires'); teamLog(`${rc ? rc.name : 'Your recruiter'} hired ${best.name} as ${titleOf(best)}${(r as any).forC ? ` for ${S.contracts.find(c => c.id === (r as any).forC)?.title || 'a contract'}` : ''}.`, rc, 'good', false); } }
    }
  }
}
pdRunner('offer', d => { const S = G.S, r = S.reqs.find(x => x.id === d.rid); if (!r) return 'The requisition is closed.'; const n0 = S.employees.length; const m = offer(d.rid, d.aid) as any; return S.employees.length > n0 ? '' : (typeof m === 'string' && m) || 'They turned it down.'; });
pdRunner('req', d => { const S: any = G.S; if (S.reqs.length >= reqCapacity()) return 'Your recruiters are at capacity.'; S.reqs.push({ ...d, opened: S.day, applicants: [], acc: 0 }); tally('recruit', 'opened', 1); return ''; });
pdRunner('move', d => { const e = G.S.employees.find(x => x.id === d.eid); if (!e || e.assign !== 'bench') return 'They are no longer on the bench.'; e.assign = 'c:' + d.cid; staffChanged(); tally('recruit', 'bench', 1); return ''; });
export function setReqAuto(rid: string, on: boolean) { const r: any = G.S.reqs.find(x => x.id === rid); if (r) r.auto = on; }

// ---------- Staffing plan: recruiters keep your contracts staffed ----------
/** Open seats on each active contract, by labor category. */
export function staffingGaps() {
  const S = G.S, out: { c: Contract; fn: Person['fn']; short: number }[] = [];
  for (const c of S.contracts) {
    if (c.terminated) continue;
    // billing and CPARS use pooled coverage: a fully covered contract has no gap, whatever its seat mix
    if (coverage(c).cov >= 0.999) continue;
    const staff = S.employees.filter(e => e.assign === 'c:' + c.id || (e as any).split === c.id), sh = (e: Person) => timeShare(e) * (clrFit(e, c) > 0 ? 1 : 0); // someone waiting on a clearance is not a hiring gap
    const used = new Set<string>();
    for (const l of c.lcats) for (const e of staff) if (e.fn === l.fn) used.add(e.id);
    for (const l of c.lcats) {
      let have = staff.filter(e => e.fn === l.fn).reduce((a, e) => a + sh(e), 0) + (l === c.lcats[0] ? Math.floor(c.selfDays / B.delivery.fteDays) : 0);
      for (const e of staff) if (have < l.n && !used.has(e.id) && altOf(e) === l.fn) { used.add(e.id); have += sh(e); }
      if (have < l.n - 0.01) out.push({ c, fn: l.fn, short: Math.ceil(l.n - have) });
    }
  }
  return out.sort((x, y) => (y.c.badMonths || 0) - (x.c.badMonths || 0));
}
/** Cross-train someone into a neighboring skill: costs money and takes weeks, then it counts as their second competency. */
export function crossTrain(eid: string, fn: Person['fn']) {
  const S = G.S, e = S.employees.find(x => x.id === eid), D = B.delivery; if (!e) return 'Gone.';
  if (!(ADJACENT[e.fn] || []).includes(fn)) return 'Too far from what they do now.';
  if ((e as any).xtrain) return 'Already in training.';
  if (S.cash < D.crossTrainCost) return `Training costs ${money(D.crossTrainCost)}.`;
  post(S, { d: S.day, a: 'training', pl: -D.crossTrainCost, cash: -D.crossTrainCost, m: `Cross-training: ${e.name}` });
  const days = Math.round(D.crossTrainDays * (hasAmenity('train') ? 0.5 : 1) * (1 - appBoost('train.speed')));
  (e as any).xtrain = { fn, done: S.day + days };
  log(`${e.name} started cross-training in ${FUNCTIONS[fn].name.toLowerCase()}. Done in ${days} days.`);
  return '';
}
/** People you could put on a new job quickly: bench staff in the right skill plus the founder's spare delivery days. */
export function fieldableFor(fns: Person['fn'][]) {
  const S = G.S, D = B.delivery;
  const bench = S.employees.filter(e => e.assign === 'bench' && (fns.includes(e.fn) || fns.includes(altOf(e) as any))).length;
  const used = S.contracts.reduce((a, c) => a + c.selfDays, 0);
  return bench + Math.max(0, D.founderMaxDays - used) / D.fteDays;
}
/** Tracks how long each person has sat on the bench, for the Dashboard's attention list. */
export function dailyBench() { const S = G.S; for (const e of S.employees as any[]) { if (e.assign === 'bench') e.benchSince ??= S.day; else delete e.benchSince; } }
/** Things the player should act on now: cure notices, understaffed contracts, idle bench, thin runway. */
export function attention() {
  const S = G.S, out: { kind: 'bad' | 'warn'; text: string; app: string }[] = [];
  { const q = pd().q.length; if (q) out.push({ kind: 'warn', text: `${q} people move${q > 1 ? 's' : ''} waiting on your sign-off in the People desk (HR).`, app: 'hr' }); }
  for (const c of S.contracts) {
    if (c.terminated) continue;
    const k = coverage(c);
    if (c.badMonths >= 2) out.push({ kind: 'bad', text: `Cure notice on ${c.title}: ${Math.round(k.cov * 100)}% staffed. Staff it before the month closes or it is terminated for default.`, app: 'contracts' });
    else if (c.badMonths === 1) out.push({ kind: 'bad', text: `Letter of concern on ${c.title}: ${Math.round(k.cov * 100)}% staffed. One more bad month brings a cure notice.`, app: 'contracts' });
    else if (c.monthsDone >= 1 && k.cov < 0.7) out.push({ kind: 'warn', text: `${c.title} is only ${Math.round(k.cov * 100)}% staffed. CPARS will suffer.`, app: 'contracts' });
  }
  { const big = [...org().groups.entries()].filter(([a, g]) => { const l = org().lead.get(a); return l && a !== 'bench' && g.length >= 3 && g.length - 1 > spanCap(l); });
    if (big.length) { const nm = (a: string) => a.startsWith('c:') ? (S.contracts.find(c => 'c:' + c.id === a)?.title || 'a contract') : (WORKSTREAMS as any)[a]?.name || a;
      out.push({ kind: 'warn', text: `${big.length === 1 ? 'One team has' : `${big.length} teams have`} more people than its lead can manage (${big.slice(0, 2).map(([a, g]) => `${nm(a)}: ${g.length - 1} under ${org().lead.get(a)!.name.split(' ')[0]}`).join('; ')}). Hire or promote a manager to lead it, or morale slips.`, app: 'roster' }); } }
  { const po = S.employees.filter(e => (e as any).passed); if (po.length) out.push({ kind: po.some(e => (e as any).passed > 1) ? 'bad' : 'warn', text: `${po.slice(0, 3).map(e => e.name.split(' ')[0]).join(', ')}${po.length > 3 ? ` and ${po.length - 3} more` : ''} ${po.length > 1 ? 'have' : 'has'} outgrown their level and ${po.length > 1 ? 'are' : 'is'} still waiting on a promotion. Promote them in HR, under Workflows.`, app: 'hr' }); }
  // juniors with nobody to direct them sit idle until you hand them a pursuit or proposal
  for (const k of ['prop', 'cap'] as const) {
    const loads = leadLoads(k), idle = leadPool(k).filter(e => needsDirection(e, k) && !loads.get(e.id)?.length);
    if (idle.length) out.push({ kind: 'warn', text: `${idle.map(e => e.name.split(' ')[0]).join(', ')} ${idle.length > 1 ? 'are' : 'is'} waiting on you: juniors on ${k === 'prop' ? 'proposals' : 'capture'} only work what you hand them. Make them lead a ${k === 'prop' ? 'proposal' : 'pursuit'}, or hire someone mid-level or above to run the team.`, app: k === 'prop' ? 'props' : 'pipe' });
  }
  // Overstaffing: billing caps at 100% staffed, so people beyond the seats are paid but earn nothing.
  { let extra = 0, cost = 0, n = 0;
    for (const c of S.contracts) { if (c.terminated) continue; const x = extraStaff(c); if (x.length) { n++; extra += x.length; cost += x.reduce((a, e) => a + e.salary / 12 * (1 + B.people.fringe), 0); } }
    if (extra >= 1) out.push({ kind: 'warn', text: `${n} contract${n > 1 ? 's are' : ' is'} overstaffed by ${extra} ${extra === 1 ? 'person' : 'people'} in total. Billing stops at 100%, so that costs about ${money(Math.round(cost))} a month. Use Rebalance staff on the Team page.`, app: 'team' }); }
  const idle = S.employees.filter((e: any) => e.assign === 'bench' && e.benchSince != null && S.day - e.benchSince >= 30);
  if (idle.length) out.push({ kind: 'warn', text: `${idle.length} ${idle.length === 1 ? 'person has' : 'people have'} sat on the bench 30+ days, costing ${money(Math.round(idle.reduce((a, e) => a + e.salary / 12, 0) * (1 + B.people.fringe)))} a month. Put them on a contract, cross-train them, or let them go.`, app: 'team' });
  return out;
}
/**
 * Founder autopilot hiring, for when you have no recruiter yet: opens a requisition for each unstaffed
 * contract seat and makes an offer to the strongest applicant once a few have applied.
 */
/** Move bench people (main skill first, then second skill) onto a contract gap. Returns how many seats were filled. */
function fillFromBench(c: Contract, fn: Person['fn'], short: number, who: string) {
  const S = G.S; let n = 0;
  const order = (S.employees as Person[]).filter(e => e.assign === 'bench' && canSit(e, c)).sort((a, b) => clrFit(b, c) - clrFit(a, c)); // cleared people first on cleared work
  for (const pass of [0, 1]) for (const e of order) {
    if (n >= short) return n;
    if (e.assign === 'bench' && (pass ? altOf(e) === fn : e.fn === fn)) { e.assign = 'c:' + c.id; staffChanged(); n++; log(`${who}: ${e.name} moved from the bench onto ${c.title}${pass ? ', using their second skill' : ''}.`); }
  }
  return n;
}
/** Whole people a contract can lose and still be fully staffed (weakest fit first). Half-time people are left alone. */
export function extraStaff(c: Contract): Person[] {
  const k = coverage(c), fns = c.lcats.map(l => l.fn), out: Person[] = [];
  const credit = (e: Person) => timeShare(e) * (e.level === 'intern' ? B.delivery.internCredit : 1) * Math.max(...fns.map(fn => fnCredit(e, fn)));
  let have = k.have;
  for (const e of (k.staff as Person[]).filter(e => !(e as any).split).sort((a, b) => credit(a) - credit(b) || a.skill - b.skill)) {
    const f = credit(e); if (have - f >= k.req - 1e-9) { out.push(e); have -= f; }
  }
  return out;
}
/**
 * One-click rebalance: take whole people beyond each labor category's seats off their contract
 * (weakest first), then fill open seats from the bench by main skill, then second skill.
 */
export function rebalanceStaff(quiet = false) {
  const S = G.S; let freed = 0, filled = 0;
  for (const c of S.contracts) {
    if (c.terminated) continue;
    for (const e of extraStaff(c)) { e.assign = 'bench'; (e as any).benchSince = S.day; freed++; }
  }
  if (freed) staffChanged();
  for (const g of staffingGaps()) filled += fillFromBench(g.c, g.fn, g.short, 'Rebalance');
  if (filled) { let back = 0; for (const c of S.contracts) if (!c.terminated) for (const e of extraStaff(c)) { e.assign = 'bench'; (e as any).benchSince = S.day; back++; } if (back) { staffChanged(); filled -= Math.min(filled, back); } }
  if (!quiet || freed || filled) log(freed || filled ? `${quiet ? 'Your recruiters r' : 'R'}ebalanced staff: ${freed} ${freed === 1 ? 'person' : 'people'} came off overstaffed contracts, ${filled} open seat${filled === 1 ? '' : 's'} filled from the bench.` : 'Rebalance found nothing to move.', freed || filled ? 'good' : '');
  return { freed, filled };
}
/**
 * Autopilot hiring for a founder with no recruiter: use the bench first, then post jobs for real gaps
 * (at least most of a full-time seat, and only when the company can carry the salary), and let go of
 * delivery staff who have sat on the bench for 45 days.
 */
export function founderHiring() {
  const S: any = G.S;
  if (!S.auto?.on || S.auto.hire === false) return;
  if ((S.day - 1) % 30 === 15) rebalanceStaff(true);
  for (const i of openIssues().filter(i => i.kind === 'counter')) {
    const e = S.employees.find((x: Person) => x.id === i.data.eid);
    if (e && S.day >= i.until - 1) { const keep = e.skill >= 8 && S.cash > i.data.raise * 2; log(`Autopilot: ${keep ? 'countered to keep' : 'let go of'} ${e.name}.`); resolveIssue(i.id, keep ? 0 : 1); }
  }
  for (const d of openDecisions().filter(d => d.kind === 'favor')) {
    const e: any = S.employees.find((x: Person) => x.id === d.data.eid);
    if (e && e.assign === 'bench' && e.benchSince != null && S.day - e.benchSince >= 10) { log(`Autopilot: lent ${e.name} to ${d.co}.`); decide(d.id, 0); }
  }
  if (wsCount('recruit') >= 1) return;
  const headroom = () => S.cash + creditLimit() - burn() * 2;
  for (const g of staffingGaps()) {
    const filled = fillFromBench(g.c, g.fn, g.short, 'Autopilot');
    const short = g.short - filled; if (short <= 0) continue;
    const seat = g.c.lcats.filter(l => l.fn === g.fn).reduce((a, l) => a + l.n, 0);
    if (seat < 0.75 || g.c.months - g.c.monthsDone < 3) continue; // part-time or ending soon: the founder covers it
    if (S.reqs.some((r: any) => r.forC === g.c.id && r.fn === g.fn)) continue;
    if (S.reqs.length >= 4) break;
    const clearance = reqClrFor(g.c);
    const salary = Math.round(marketPay(g.fn, 'mid', clearance) * 1.05 / 1000) * 1000;
    if (headroom() < salary / 4) { if (!S._autoCashWarn || S.day - S._autoCashWarn > 30) { S._autoCashWarn = S.day; log('Autopilot held off hiring: not enough cash or credit to carry another salary.', 'bad'); } break; }
    S.reqs.push({ id: G.rng.id(), fn: g.fn, level: 'mid', clearance, mode: seatsUsed() < totalSeats() ? 'hybrid' : 'remote', salary, seats: short, posting: 'boards', opened: S.day, applicants: [], acc: 0, forC: g.c.id, auto: true, founder: true });
    log(`Autopilot: you posted a job for a ${FUNCTIONS[g.fn].noun.toLowerCase()} to staff ${g.c.title}.`);
  }
  for (const r of [...S.reqs] as any[]) {
    if (!r.founder) continue;
    if (!S.contracts.some((c: Contract) => c.id === r.forC && !c.terminated)) { closeReq(r.id); continue; }
    if (!staffingGaps().some(g => g.c.id === r.forC && g.fn === r.fn)) { closeReq(r.id); continue; }
    const ready = r.applicants.filter((a: Person) => S.day - (a.applied || 0) >= 3);
    if (ready.length < Math.min(3, r.applicants.length) && S.day - r.opened < 10) continue;
    const best = [...ready].sort((a: Person, b: Person) => b.skill - a.skill)[0];
    if (r.mode !== 'remote' && seatsUsed() >= totalSeats()) r.mode = 'remote';
    if (best && hiringLoad() < hiringBandwidth()) { log(`Autopilot: you made an offer to ${best.name} for ${S.contracts.find((c: Contract) => c.id === r.forC)?.title}.`); offer(r.id, best.id); }
  }
  if (S.day % 7 === 0) for (const e of [...S.employees] as any[]) {
    if (e.assign === 'bench' && e.benchSince != null && S.day - e.benchSince >= 45 && FUNCTIONS[e.fn as Person['fn']].bill) { log(`Autopilot: no contract work for ${e.name} in 45 days.`); fire(e.id); }
  }
}
export function dailyCrossTrain() {
  const S = G.S;
  for (const e of S.employees as any[]) if (e.xtrain && S.day >= e.xtrain.done) { e.alt = e.xtrain.fn; delete e.xtrain; staffChanged(); log(`${e.name} finished cross-training: now also a ${FUNCTIONS[e.alt as Person['fn']].noun.toLowerCase()}.`, 'good'); }
}
/** Requisitions a recruiting team can run at once. */
export const reqCapacity = () => Math.floor(wsCount('recruit') * B.people.reqsPerRecruiter);

/**
 * Weekly: with recruiters on staff and the staffing plan on, fill contract gaps from the bench first,
 * then open requisitions for what is left, up to what the team can run.
 */
export function weeklyStaffing() {
  const S: any = G.S;
  pdPrune();
  if (wsCount('recruit') < 1) return;
  // the first full-time recruiter switches the staffing plan on (once; after that it is the player's call)
  // (an explicit choice the player made before then, or since, is respected: see setAutoStaff)
  if (!S.staffInit) { S.staffInit = true; if (S.autoStaff === false && !S.autoStaffSet) { S.autoStaff = true; log('Your recruiters will now keep contracts staffed on their own: bench first, then requisitions. Turn it off in Hiring, Staffing plan.', 'good'); } }
  if (S.autoStaff === false) return;
  const rc = (wsPeople('recruit') as Person[]).sort((a, b) => wsShare(b, 'recruit') - wsShare(a, 'recruit'))[0], rn = rc ? rc.name : 'Your recruiter';
  rebalanceStaff(true);
  for (const g of staffingGaps()) {
    let short = g.short;
    const half = (c: Contract, fn: Person['fn']) => c.lcats.filter(l => l.fn === fn).reduce((a, l) => a + l.n, 0) <= 0.5;
    if (half(g.c, g.fn)) {
      const e = (S.employees as Person[]).find(x => x.fn === g.fn && !(x as any).split && x.assign.startsWith('c:') && (() => { const c = S.contracts.find((c: Contract) => 'c:' + c.id === x.assign); return c && half(c, g.fn); })());
      if (e) { (e as any).split = g.c.id; staffChanged(); short--; log(`Staffing: ${e.name} now splits their time with ${g.c.title}.`); }
    }
    for (const e of S.employees as Person[]) {
      if (short <= 0) break;
      if (e.assign === 'bench' && e.fn === g.fn && pdNeeds('move')) { if (pdAdd('move', 'move:' + e.id, rn, `Move ${e.name} onto ${g.c.title}`, `${g.c.title} is short ${short} ${FUNCTIONS[g.fn].noun.toLowerCase()}${short > 1 ? 's' : ''}; ${e.name} is on the bench.`, { eid: e.id, cid: g.c.id })) {} short--; continue; }
      if (e.assign === 'bench' && e.fn === g.fn) { e.assign = 'c:' + g.c.id; staffChanged(); short--; tally('recruit', 'bench', 1); log(`Staffing: ${rn} moved ${e.name} from the bench onto ${g.c.title}.`); }
    }
    for (const e of S.employees as Person[]) {
      if (short <= 0) break;
      if (e.assign === 'bench' && altOf(e) === g.fn && pdNeeds('move')) { pdAdd('move', 'move:' + e.id, rn, `Move ${e.name} onto ${g.c.title} (second skill)`, `${g.c.title} is short a ${FUNCTIONS[g.fn].noun.toLowerCase()}; ${e.name} can cover it with their second skill.`, { eid: e.id, cid: g.c.id }); short--; continue; }
      if (e.assign === 'bench' && altOf(e) === g.fn) { e.assign = 'c:' + g.c.id; staffChanged(); short--; log(`Staffing: ${e.name} moved from the bench onto ${g.c.title}, using their second skill.`); }
    }
    if (short <= 0) continue;
    const open = S.reqs.filter((r: any) => r.forC === g.c.id && r.fn === g.fn).reduce((a: number, r: Req) => a + r.seats, 0);
    const need = short - open - pdReqSeats(g.c.id, g.fn); if (need <= 0) continue;
    if (S.reqs.length >= reqCapacity()) { if (!S._capWarned || S.day - S._capWarned > 30) { S._capWarned = S.day; log('Your recruiters are at capacity. Hire another recruiter to open more requisitions.', 'bad'); } return; }
    const clearance = reqClrFor(g.c);
    const level = 'mid', salary = Math.round(marketPay(g.fn, level, clearance) * 1.03 / 1000) * 1000;
    const L = levelOf(level); if (S.rep < L.rep) continue;
    const r: any = { id: G.rng.id(), fn: g.fn, level, clearance, mode: seatsUsed() < totalSeats() ? 'hybrid' : 'remote', salary, seats: need, posting: 'boards', opened: S.day, applicants: [], acc: 0, forC: g.c.id, auto: true };
    if (pdNeeds('req')) { pdAdd('req', `req:${g.c.id}:${g.fn}:${S.day}`, rn, `Open a requisition: ${need} ${FUNCTIONS[g.fn].noun.toLowerCase()}${need > 1 ? 's' : ''} for ${g.c.title}`, `${g.c.title} is short ${short}. Posting at ${money(salary)} a year (market plus 3%).`, r); continue; }
    S.reqs.push(r);
    tally('recruit', 'opened', 1); if (rc) personTally(rc.id, 'opened'); teamLog(`${rn} opened a requisition for ${need} ${FUNCTIONS[g.fn].noun.toLowerCase()}${need > 1 ? 's' : ''} on ${g.c.title}.`, rc);
  }
}
export function setAutoStaff(on: boolean) { const S = G.S as any; S.autoStaff = on; S.autoStaffSet = true; S.staffInit = true; }
