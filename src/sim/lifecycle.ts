// GovCon Tycoon: the employee lifecycle. An accepted offer becomes an onboarding case: background check and
// clearance verification hold the start date, IT sets up the laptop and accounts (itops.ts), then orientation
// and a 90-day probation that ends in a decision. Departures become offboarding cases: exit interview,
// equipment return and access revocation (a late revocation on a privileged account can be misused).
// Transfers and promotions run here too. Until you have HR staff (or a PEO), the paperwork is a founder
// chore in backoffice.ts; an HR generalist automates it; an HR team and a Chief People Officer unlock
// analytics, retention programs and policies (engagement.ts, os-hr.ts).
import { promoTitle } from './roles';
import { G, log, toast, money } from './ctx';
import { BALANCE as B, LEVELS } from '../config/balance';
import { FUNCTIONS, WORKSTREAMS } from '../config/content';
import { titlesFor, nextLevel } from '../config/positions';
import { post } from '../core/ledger';
import type { Person } from '../core/state';
import { addChore, vendorOn } from './backoffice';
import { staffChanged, titleOf, staffVersion } from './derived';
import { itRevoke, itAccessOpen, itSetupOpen, staleIncident, itLeave } from './itops';
import { relocates, RELOC_COST, RELOC_SHARE } from './benefits';
import { marketMid } from './comp';
import { isExecLevel, execOrg } from './execs';

export interface Step { o?: number; done?: number; miss?: number }
export interface OnCase { id: number; k: 'on'; eid: string; name: string; d0: number; bg: Step & { f?: BgFind; hold?: number }; clr?: Step; it?: number; wait?: number; start?: number; ori: Step; probEnd?: number; reloc?: number }
export interface OffCase { id: number; k: 'off'; eid: string; name: string; title: string; fn: Person['fn']; d0: number; why: string; kind: 'resign' | 'fire' | 'prob' | 'rescind'; ei: Step; eq: Step; acc: Step; priv: boolean; mgr?: string; hit?: number }
export interface TrCase { id: number; k: 'tr'; eid: string; name: string; d0: number; from: string; to: string; due?: number; done?: number }
export type Case = OnCase | OffCase | TrCase;
/** What a background check can turn up. Most come back clean. */
export type BgFind = 'minor' | 'resume' | 'clear';
export const BG_FIND: Record<BgFind, { name: string; text: string }> = {
  minor: { name: 'Old minor item', text: 'An old minor item that they disclosed on the form. Nothing that affects the job.' },
  resume: { name: 'Resume does not match', text: 'The degree or the employment dates on the resume do not match what the references and the school report.' },
  clear: { name: 'Clearance not active', text: 'The clearance on the resume has lapsed. It is not active in the government system, so they cannot work a cleared seat until it is reinstated.' } };
export interface ProbDec { id: number; eid: string; name: string; d: number; until: number; rec: 'pass' | 'extend' | 'let go'; why: string }
export interface LifeState { v: number; n: number; cases: Case[]; dec: ProbDec[]; prog: { stay?: boolean; rec?: number; career?: boolean; careerSince?: number; stayLast?: number; flags?: Record<string, number> }; pol: { remote?: 'flex' | 'remote' | 'office'; pto?: 'accrued' | 'unlimited'; coc?: number }; stats: { hires: number; starts: number; delays: number; missedOri: number; late: number; incidents: number; passed: number; cut: number; days: number } }
export function life(): LifeState {
  const S = G.S as any;
  if (!S.life) S.life = { v: 1, n: 0, cases: [], dec: [], prog: {}, pol: {}, stats: { hires: 0, starts: 0, delays: 0, missedOri: 0, late: 0, incidents: 0, passed: 0, cut: 0, days: 0 } };
  return S.life;
}
const day = () => G.S.day;
const emp = (id: string) => G.S.employees.find(e => e.id === id);
export const PROBATION = 90;

// ---------- who does HR ----------
let tierKey = '', tierVal = { tier: 0, n: 0, lead: null as Person | null, people: [] as Person[] };
/** 0: you do HR. 1: an HR generalist. 2: an HR team (three people, or two with a manager). 3: a Chief People Officer or VP of People. */
export function hrOrg() {
  const S = G.S, k = `${S.day}|${staffVersion()}|${S.employees.length}`; if (k === tierKey) return tierVal;
  const people = S.employees.filter(e => e.fn === 'hr' && !(e as any).pre && !e.assign.startsWith('c:') && e.assign !== 'bench');
  const LV = (l: string) => LEVELS.findIndex(x => x.id === l), mgr = people.some(e => LV(e.level) >= LV('manager')), cpo = people.find(e => LV(e.level) >= LV('vp')) || null;
  const lead = cpo || people.slice().sort((a, b) => LV(b.level) - LV(a.level) || b.skill - a.skill)[0] || null;
  const tier = !people.length ? 0 : cpo ? 3 : people.length >= 3 || (people.length >= 2 && mgr) ? 2 : 1;
  tierKey = k; tierVal = { tier, n: people.length, lead, people }; return tierVal;
}
export const hrTier = () => hrOrg().tier;
export const TIER_NAME = ['You do HR', 'HR generalist', 'HR team', 'Chief People Officer'];
/** Who runs the paperwork today: 'hr' (staff), 'peo' (the outsourced PEO) or '' (it waits for you). */
export function runner(): '' | 'hr' | 'peo' { return hrTier() >= 1 ? 'hr' : vendorOn('peo') ? 'peo' : ''; }
const BG_DAYS = { hr: 3, peo: 4, you: 5 } as Record<string, number>;
const hasFSO = () => G.S.employees.some(e => e.fn === 'fso' && !(e as any).pre);

// ---------- onboarding ----------
/** An accepted offer: the person is on the books but not working until the checks clear. Called from people.ts. */
export function lifeJoin(e: Person) {
  if (!G.S) return; const L = life();
  (e as any).pre = 1;
  const c: OnCase = { id: ++L.n, k: 'on', eid: e.id, name: e.name, d0: day(), bg: {}, ori: {} };
  if (e.clearance && e.clearance !== 'None') c.clr = {};
  L.cases.push(c); L.stats.hires++;
  if (runner()) orderChecks(c, runner());
}
function orderChecks(c: OnCase, by: string) {
  const S = G.S; if (c.bg.o != null) return;
  const d = BG_DAYS[by] ?? 5; c.bg.o = day(); c.bg.done = day() + d;
  post(S, { d: S.day, a: 'recruiting', pl: -85, cash: -85, m: `Background check: ${c.name}` });
  if (c.clr) { const e = emp(c.eid); c.clr.o = day(); c.clr.done = day() + (hasFSO() ? 2 : e?.clearance === 'TS/SCI' ? 7 : 5); }
  // the result is fixed by who the person is, so reloading does not change it
  let h = 0; for (const ch of c.eid) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const r = h % 100;
  c.bg.f = r < 3 ? 'resume' : r < 6 && c.clr ? 'clear' : r < 11 ? 'minor' : undefined;
}
/** Findings that need a decision before the person can start. */
export const bgHolds = () => life().cases.filter((c): c is OnCase => c.k === 'on' && c.bg.f != null && c.bg.f !== 'minor' && c.bg.done != null && day() >= c.bg.done && !c.bg.hold && c.start == null);
/** Decide on a finding: hire them anyway, or rescind the offer. */
export function decideBg(caseId: number, pick: 'hire' | 'rescind', by = 'you'): string {
  const L = life(), c = L.cases.find(x => x.id === caseId && x.k === 'on') as OnCase | undefined; if (!c || !c.bg.f) return 'Already decided.';
  const e = emp(c.eid); if (!e) return '';
  if (pick === 'rescind') { const S = G.S; S.employees = S.employees.filter(x => x.id !== e.id); staffChanged(); itLeave(e); lifeLeave(e, 'rescind', BG_FIND[c.bg.f].name); log(`${by === 'you' ? 'You' : by} rescinded ${e.name}'s offer after the background check (${BG_FIND[c.bg.f].name.toLowerCase()}).`, 'bad'); return ''; }
  c.bg.hold = day();
  if (c.bg.f === 'clear') { const was = e.clearance; e.clearance = 'None' as any; if (c.clr) c.clr.done = day(); staffChanged(); log(`${e.name} starts without a clearance (${was} lapsed). They can only work uncleared seats until it is reinstated.`, 'bad'); }
  else { e.morale = Math.max(0, e.morale - 3); log(`${by === 'you' ? 'You' : by} cleared ${e.name} to start despite the resume mismatch. Their manager has been told.`); }
  return '';
}
/** Planned start: the later of the checks, or unknown until someone orders them. */
export function startEta(c: OnCase) { if (c.bg.done == null || (c.bg.f && c.bg.f !== 'minor' && !c.bg.hold)) return null; return Math.max(c.bg.done, c.clr?.done ?? 0); }
function startNow(c: OnCase, e: Person, noKit: boolean) {
  const S = G.S, L = life();
  delete (e as any).pre; c.start = day(); c.probEnd = day() + PROBATION; staffChanged(); L.stats.starts++;
  const late = day() - c.d0 - 3; if (late > 0) { L.stats.delays++; L.stats.days += late; }
  if (noKit) { e.morale = Math.max(0, e.morale - 4); log(`${e.name} started as ${titleOf(e)} without a laptop or accounts. IT has not finished the setup.`, 'bad'); }
  else log(`${e.name} started as ${titleOf(e)}${e.assign.startsWith('c:') ? ` on ${S.contracts.find(x => 'c:' + x.id === e.assign)?.title || 'a contract'}` : ''}.`, 'good');
  if (relocates(e) && G.rng.chance(RELOC_SHARE)) { c.reloc = RELOC_COST; post(S, { d: S.day, a: 'recruiting', pl: -RELOC_COST, cash: -RELOC_COST, m: `Relocation: ${e.name}` }); }
}
function doOrientation(c: OnCase, e: Person) { c.ori.done = day(); e.morale = Math.min(100, e.morale + 3); }

// ---------- offboarding ----------
const PRIV_FN = new Set(['itops', 'cyber', 'fin', 'fso', 'legal']);
/** A departure: exit interview, equipment and access. Called from people.ts (resignations and firing). */
export function lifeLeave(e: Person, kind: OffCase['kind'], why = '') {
  if (!G.S) return; const L = life();
  const on = L.cases.find(c => c.k === 'on' && c.eid === e.id && c.start == null) as OnCase | undefined;
  if (on || (e as any).pre) { L.cases = L.cases.filter(c => c !== on); kind = 'rescind'; }
  const c: OffCase = { id: ++L.n, k: 'off', eid: e.id, name: e.name, title: titleOf(e), fn: e.fn, d0: day(), why: why || (kind === 'fire' ? 'Let go' : kind === 'prob' ? 'Did not pass probation' : ''), kind,
    ei: kind === 'resign' ? {} : { miss: -1 }, eq: kind === 'rescind' ? { miss: -1 } : {}, acc: {}, priv: isExecLevel(e.level) || PRIV_FN.has(e.fn) || (e.clearance !== 'None' && e.clearance !== undefined) };
  const m = managerOf(e); if (m) c.mgr = m.id;
  L.cases.push(c);
  if (runner() === 'hr') runOff(c, 'hr');
  // the probation decision is moot
  L.dec = L.dec.filter(d => d.eid !== e.id);
}
function managerOf(e: Person): Person | null {
  for (const x of G.S.employees) if (x.id !== e.id && isExecLevel(x.level) && execOrg(x.id).includes(e.id)) return x;
  return null;
}
function runOff(c: OffCase, by: string) {
  if (c.ei.done == null && c.ei.miss == null) c.ei.done = day();
  if (c.eq.done == null && c.eq.miss == null && by !== 'peo-skip') c.eq.done = day();
  // the PEO does not touch your systems: only your HR staff, IT, or you revoke access
  if (c.acc.done == null && by !== 'peo') { if (itAccessOpen(c.name)) itRevoke(c.name); c.acc.done = day(); }
}

// ---------- transfers and promotions ----------
export function transferTo(eid: string, to: string): string {
  const S = G.S, e = emp(eid), L = life(); if (!e) return 'Gone.';
  if ((e as any).pre) return `${e.name} has not started yet.`;
  if (e.assign === to) return 'That is where they work now.';
  if (to.startsWith('c:') ? !S.contracts.some(c => 'c:' + c.id === to && !c.terminated) : !(WORKSTREAMS as any)[to]) return 'No such team or contract.';
  if (L.cases.some(c => c.k === 'tr' && c.eid === eid && c.done == null)) return 'A transfer is already in progress.';
  const c: TrCase = { id: ++L.n, k: 'tr', eid, name: e.name, d0: day(), from: e.assign, to };
  if (runner() === 'hr') c.due = day() + 2;
  L.cases.push(c);
  log(`Transfer started: ${e.name} moves to ${placeName(to)} after a handoff${runner() === 'hr' ? ' of two days' : ' once the paperwork is done'}.`);
  return '';
}
export function placeName(a: string) { if (a.startsWith('c:')) return G.S.contracts.find(c => 'c:' + c.id === a)?.title || 'a contract'; return (WORKSTREAMS as any)[a]?.name || a; }
/** Promotion: one rung up the ladder, a new title and pay at least 95% of the new market midpoint. */
export function promoBlock(e: Person) {
  const nx = nextLevel(e.level, e.fn); if (!nx) return 'Top of the ladder.';
  if (nx === 'c') return 'You appoint the C-suite yourself, from Hiring.';
  if ((e as any).pre) return 'Has not started yet.';
  const t = day() - (e.hiredDay ?? -9999), last = (e as any).promoted ?? -9999;
  if (t < 300) return 'Less than ten months here.';
  if (day() - last < 365) return 'Promoted in the last year.';
  const need = LEVELS.find(l => l.id === nx)!.skill[0]; if (e.skill < need) return `Needs skill ${need} for ${LEVELS.find(l => l.id === nx)!.name.toLowerCase()}.`;
  return '';
}
export function promote(eid: string, quiet = false): string {
  const e = emp(eid); if (!e) return 'Gone.'; const b = promoBlock(e); if (b) return b;
  const nx = nextLevel(e.level, e.fn)!, tl = titlesFor(e.fn, nx), from = titleOf(e);
  const nt = promoTitle(e, nx); e.level = nx; e.title = nt || tl[0] || e.title; // keep their role (a writer stays a writer, report bug 11) (e as any).promoted = day(); delete (e as any).ready; delete (e as any).passed; (G.S as any).promos = ((G.S as any).promos || 0) + 1;
  const to = Math.max(Math.round(e.salary * 1.08 / 1000) * 1000, Math.round(marketMid(e.fn, nx, e.clearance) * 0.95 / 1000) * 1000);
  e.salary = to; e.morale = Math.min(100, e.morale + 10); staffChanged();
  if (!quiet) log(`You promoted ${e.name} from ${from} to ${titleOf(e)} at ${money(to)}.`, 'good');
  return '';
}

// ---------- probation ----------
function recFor(e: Person): [ProbDec['rec'], string] {
  const floor = LEVELS.find(l => l.id === e.level)?.skill[0] || 1;
  if (e.skill < floor - 1 && e.morale < 55) return ['let go', `Skill ${e.skill} for a ${LEVELS.find(l => l.id === e.level)?.name.toLowerCase()} role and not settling in.`];
  if (e.skill < floor) return ['extend', `Skill ${e.skill} is under what the role needs. Thirty more days would tell.`];
  return ['pass', e.morale >= 65 ? 'Doing the job and settling in well.' : 'Doing the job, though morale is middling.'];
}
export function decideProbation(id: number, pick: 'pass' | 'extend' | 'let go', by = 'you'): string {
  const L = life(), d = L.dec.find(x => x.id === id); if (!d) return 'Already decided.';
  const e = emp(d.eid); L.dec = L.dec.filter(x => x !== d); if (!e) return '';
  const c = L.cases.find(x => x.k === 'on' && x.eid === e.id) as OnCase | undefined;
  if (pick === 'pass') { e.morale = Math.min(100, e.morale + 3); L.stats.passed++; log(`${by === 'you' ? 'You' : by} passed ${e.name} out of probation.`, 'good'); }
  else if (pick === 'extend') { if (c) c.probEnd = day() + 30; log(`${by === 'you' ? 'You' : by} extended ${e.name}'s probation by 30 days.`); e.morale = Math.max(0, e.morale - 4); }
  else { letGoInProbation(e); L.stats.cut++; }
  return '';
}
function letGoInProbation(e: Person) {
  const S = G.S; S.employees = S.employees.filter(x => x.id !== e.id); staffChanged();
  itLeave(e); lifeLeave(e, 'prob');
  log(`You let ${e.name} go at the end of probation. No severance is owed.`, 'bad');
}

// ---------- the founder's chore ----------
/** Steps waiting on someone right now. */
export function lifeWork() {
  const L = life(), out: { c: Case; what: string }[] = [];
  for (const c of L.cases) {
    if (c.k === 'on') { if (c.bg.o == null) out.push({ c, what: `Order ${c.name}'s background check${c.clr ? ' and clearance verification' : ''}` }); else if (c.start != null && c.ori.done == null && c.ori.miss == null) out.push({ c, what: `Run orientation for ${c.name}` }); }
    else if (c.k === 'off') { if (c.ei.done == null && c.ei.miss == null) out.push({ c, what: `Exit interview with ${c.name}` }); if (c.eq.done == null && c.eq.miss == null) out.push({ c, what: `Collect ${c.name}'s laptop and badge` }); if (c.acc.done == null && itAccessOpen(c.name)) out.push({ c, what: `Revoke ${c.name}'s accounts` }); }
    else if (c.k === 'tr' && c.due == null && c.done == null) out.push({ c, what: `Transfer paperwork for ${c.name}` });
  }
  return out;
}
/** Run every waiting step now (the founder doing the chore, the COO, or HR covering it). */
export function runLife(by: string) {
  const L = life(), who = by === 'you' ? 'you' : by === 'vendor' ? 'peo' : 'hr';
  for (const c of L.cases) {
    if (c.k === 'on') { const e = emp(c.eid); if (!e) continue; if (c.bg.o == null) orderChecks(c, who); else if (c.start != null && c.ori.done == null && c.ori.miss == null) doOrientation(c, e); }
    else if (c.k === 'off') runOff(c, who);
    else if (c.k === 'tr' && c.due == null && c.done == null) c.due = day() + 1;
  }
}
addChore({ id: 'life', name: 'Onboarding and offboarding', every: 1, team: 'hr', vendor: 'peo', perCap: 60,
  e: () => Math.min(24, 2 + lifeWork().length * 3), h: () => Math.min(3, 0.25 + lifeWork().length * 0.3),
  need: () => !runner() && lifeWork().length > 0, run: by => runLife(by),
  late: 'New hires are waiting at home on paperwork and a former employee still has a working badge.' });

// ---------- daily ----------
export function dailyLife() {
  const S = G.S; if (!S) return; const L = life(), r = runner(), t = day();
  for (const c of L.cases) {
    if (c.k === 'on') {
      const e = emp(c.eid); if (!e) { c.start ??= -1; continue; }
      if (c.bg.o == null && r) orderChecks(c, r);
      if (c.bg.f && c.bg.done != null && t === c.bg.done) { const F = BG_FIND[c.bg.f]; if (c.bg.f === 'minor') log(`${e.name}'s background check came back with ${F.name.toLowerCase()}: ${F.text}`); else { log(`${e.name}'s background check found a problem: ${F.text} Decide in HR.`, 'bad'); toast(`Background check: ${e.name}`); } }
      if (c.bg.f && c.bg.f !== 'minor' && !c.bg.hold && c.bg.done != null && c.start == null) { const w = t - c.bg.done; if (r === 'hr' && hrTier() >= 2 && w >= 2) decideBg(c.id, c.bg.f === 'resume' && e.skill < 6 ? 'rescind' : 'hire', 'HR'); else if (w >= 7) decideBg(c.id, 'hire', 'HR policy'); if (!emp(c.eid)) continue; }
      const eta = startEta(c);
      if (c.start == null && eta != null && t >= eta) {
        const kit = !itSetupOpen(e.id);
        if (kit) startNow(c, e, false); else { c.wait = (c.wait || 0) + 1; if (c.wait > 2) startNow(c, e, true); }
      }
      if (c.start != null && c.start >= 0 && c.ori.done == null && c.ori.miss == null) {
        if (r) doOrientation(c, e);
        else if (t - c.start > 7) { c.ori.miss = t; e.morale = Math.max(0, e.morale - 5); (e as any).noOri = t; L.stats.missedOri++; log(`${e.name} never got an orientation. They are still figuring out where things are and who to ask.`, 'bad'); }
      }
      if (c.probEnd != null && t >= c.probEnd && !L.dec.some(d => d.eid === e.id)) {
        const [rec, why] = recFor(e); L.dec.push({ id: ++L.n, eid: e.id, name: e.name, d: t, until: t + 10, rec, why }); c.probEnd = undefined as any;
        if (hrTier() < 2) toast(`${e.name}'s 90-day probation is up. Decide in HR.`);
      }
    } else if (c.k === 'off') {
      if (r === 'hr') runOff(c, 'hr'); else if (r === 'peo') runOff(c, 'peo');
      if (c.ei.done == null && c.ei.miss == null && t - c.d0 > 5) c.ei.miss = t;
      if (c.eq.done == null && c.eq.miss == null && t - c.d0 > 10) { c.eq.miss = t; post(S, { d: t, a: 'overhead', pl: -1600, cash: -1600, m: `Unreturned laptop: ${c.name}` }); log(`${c.name} never returned their laptop. Written off for $1,600.`, 'bad'); }
      if (c.acc.done == null) {
        if (!itAccessOpen(c.name)) c.acc.done = t;
        else if (t - c.d0 >= 3) {
          if (!c.acc.miss) { c.acc.miss = t; L.stats.late++; }
          if (c.priv && !c.hit && G.rng.chance(0.012)) { c.hit = t; L.stats.incidents++; staleIncident(c.name); }
        }
      }
    } else if (c.k === 'tr') {
      if (c.done == null && c.due == null && r) c.due = t + 2;
      if (c.done == null && c.due != null && t >= c.due) {
        const e = emp(c.eid); c.done = t;
        if (e) { if (e.assign === 'bench') e.morale = Math.min(100, e.morale + 4); e.assign = c.to; delete (e as any).split; staffChanged(); log(`${e.name} moved to ${placeName(c.to)}.`); }
      }
    }
  }
  // HR with a team makes the probation calls you leave open; otherwise people pass by default after ten days
  for (const d of [...L.dec]) {
    const by = hrTier() >= 2 ? hrOrg().lead?.name || 'HR' : '';
    if (by && t - d.d >= 5) decideProbation(d.id, d.rec, by);
    else if (t >= d.until) decideProbation(d.id, 'pass', 'HR policy');
  }
  // closed cases fall off after 60 days
  L.cases = L.cases.filter(c => !(closed(c) && t - closedDay(c) > 60));
  if (L.cases.length > 400) L.cases = L.cases.slice(-400);
}
export function closed(c: Case) {
  if (c.k === 'on') return c.start != null && (c.start < 0 || ((c.ori.done != null || c.ori.miss != null) && c.probEnd == null));
  if (c.k === 'off') return (c.ei.done != null || c.ei.miss != null) && (c.eq.done != null || c.eq.miss != null) && c.acc.done != null;
  return c.done != null;
}
function closedDay(c: Case) { return c.k === 'on' ? (c.start ?? c.d0) + PROBATION : c.k === 'tr' ? c.done ?? c.d0 : Math.max(c.d0, c.acc.done ?? 0, c.eq.done ?? c.eq.miss ?? 0); }
export const pendingStarts = () => life().cases.filter(c => c.k === 'on' && c.start == null) as OnCase[];
export const openOff = () => life().cases.filter(c => c.k === 'off' && !closed(c)) as OffCase[];
export const inProbation = () => (life().cases.filter(c => c.k === 'on' && c.start != null && c.start >= 0 && c.probEnd != null) as OnCase[]);
export const lifeFns = FUNCTIONS;
