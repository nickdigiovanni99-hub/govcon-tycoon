// Roles: what each person's job title does, whether they run their own work, and how roles combine.
// - roleOf(e): the role behind a title (config/roles.ts); old saves get one from title, function and level.
// - Autonomy: a self-directed person picks up work and makes their role's decisions (which RFPs to bid, which
//   leads to chase, who to hire). Anyone else only works on what you assign, or what a self-directed teammate
//   at mid-level or above hands them. Seniors default on, juniors off; the player can flip it per person.
// - teamStat(stat): each team's summed effects, cached per day and staff change.
// - Proposal crews: every open proposal gets a crew from the proposal team, one role per gap first. Several
//   complementary roles beat any one role stacked (diminishing returns per role, a bonus per role covered).
// - Office upkeep: on-site people make a mess, office staff keep it tidy; a tidy office lifts morale and output.
import { G, log } from './ctx';
import { ROLE, roleIdFor, LEVEL_TAG, DECISION_TEXT, STAT_TEXT, type RoleDef, type Decision } from '../config/roles';
import { LEVEL_IDS, titlesFor } from '../config/positions';
import { BALANCE as B, LEVELS, FN_PAY_MULT } from '../config/balance';
import { FUNCTIONS, PRIMES, type FnId, type WsId } from '../config/content';
import { wsShare, areasOf, staffVersion, staffChanged, titleOf, personOutput, coverage, staffByContract, onsiteCount, hrMoraleLine } from './derived';
import { talent, leadShare, leadSlots, leadLoads, leadPool, leadOf, teamLog } from './leads';
import { hasAmenity, amenityList } from './amenities';
import { hasCap } from './capabilities';
import { moraleWork } from './engagement';
import { addPrel, prel } from './partners';
import { evalOf } from './opps';
import type { Person, Proposal, Opp, Contract } from '../core/state';
import { statMult, appBoost } from './apps';
import { cooSlip, committed } from './execs';

const LVI = (l: string) => LEVEL_IDS.indexOf(l as 'mid');
const MID = LVI('mid');
export function roleOf(e: Person): RoleDef { return ROLE[roleIdFor(e.fn, e.level, e.title)] || ROLE['d.staff']; }
/** The workstream a role's effects count in (marketing works in Capture and BD, legal in Contracts). */
export function roleWs(r: RoleDef): WsId | null { return r.fn === 'delivery' ? null : FUNCTIONS[r.fn].ws; }

// ---------- autonomy and delegation ----------
export const autoDefault = (e: Person) => LVI(e.level) >= MID;
/** Runs their own work and makes their role's decisions. */
export function selfDirected(e: Person) { const a = (e as any).auto; return a == null ? autoDefault(e) : !!a; }
/** Delegation authority: self-directed and mid-level or above, so they can hand work to teammates who need direction. */
export function canDirect(e: Person) { return selfDirected(e) && LVI(e.level) >= MID; }
export function setAutonomy(eid: string, on: boolean) {
  const e = G.S.employees.find(x => x.id === eid); if (!e) return 'They no longer work here.';
  (e as any).auto = on; staffChanged();
  const r = roleOf(e), dec = (r.decides || []).map(d => DECISION_TEXT[d].toLowerCase());
  log(on ? `${e.name} now runs their own work${dec.length ? ` and ${dec.join(' and ')}` : ''}.${LVI(e.level) < MID ? ' They are junior, so expect weaker calls.' : ''}` : `${e.name} now only works on what you or a team lead hand them.`);
  return '';
}

// ---------- team stats ----------
/** The standard role for someone working an area outside their own function (first function whose home is that area). */
function areaRole(ws: WsId, level: string): RoleDef | null {
  const fn = (Object.keys(FUNCTIONS) as FnId[]).find(f => FUNCTIONS[f].ws === ws); if (!fn) return null;
  const r = ROLE[roleIdFor(fn, level)]; return r && r.fn !== 'delivery' ? r : null;
}
type Stats = Record<string, number>;
let cache: { k: string; real: Stats; shown: Stats; directed: Set<string>; deciders: Map<string, Person[]>; roles: Set<string> } | null = null;
const TALENT_FN = new Set(['prop', 'bd', 'mkt']);
/** Office upkeep needs someone in the building: remote office staff do not count toward it. */
const ONSITE_STATS = new Set(['a.tidy', 'a.upkeep']);
function key() { const S = G.S; return `${S.day}|${staffVersion()}|${S.employees.length}`; }
function build() {
  const S = G.S, k = key(); if (cache && cache.k === k) return cache;
  const real: Stats = {}, shown: Stats = {}, directed = new Set<string>(), deciders = new Map<string, Person[]>(), roles = new Set<string>();
  for (const e of S.employees) if (!e.assign.startsWith('c:') && canDirect(e)) for (const ws of areasOf(e)) directed.add(ws);
  for (const e of S.employees) {
    const r = roleOf(e);
    if ((e as any).leaveUntil > S.day || (e as any).pre) continue; // on leave or not started: their work waits
    // delivery roles bill on contracts; their leaders' company-wide effects (oversight, technical direction, IT) count wherever they sit
    if (r.fn === 'delivery') { let v = 0; for (const [s, f] of Object.entries(r.fx)) { if (s === 'd.cpars' || s === 'd.staff') continue; v ||= personOutput(e); real[s] = (real[s] || 0) + v * f; shown[s] = (shown[s] || 0) + v * f; } continue; }
    if (e.assign.startsWith('c:')) continue;
    // every area they work counts: their own role in their home area, that area's standard role anywhere else
    // (a capture manager helping out in HR onboards like an HR generalist, at their cross-function credit)
    const home = roleWs(r)!;
    for (const ws of new Set([home, ...areasOf(e)]) as Set<WsId>) {
      const v = wsShare(e, ws); if (v <= 0) continue;
      const own = ws === home, rr = own ? r : areaRole(ws, e.level); if (!rr) continue;
      if (own) roles.add(r.id);
      const working = selfDirected(e) || directed.has(ws), m = (working ? 1 : 0.4) * (0.5 + moraleWork(e) / 2), t = own && TALENT_FN.has(r.fn) ? talent(e) : 1;
      for (const [s, f] of Object.entries(rr.fx)) { if (e.mode === 'remote' && ONSITE_STATS.has(s)) continue; real[s] = (real[s] || 0) + v * m * f * t; shown[s] = (shown[s] || 0) + v * m * f; }
      if (own && selfDirected(e)) for (const d of r.decides || []) { let a = deciders.get(d); if (!a) deciders.set(d, a = []); a.push(e); }
    }
  }
  return (cache = { k, real, shown, directed, deciders, roles });
}
/** A team's summed effect (hidden talent included). shown=true leaves talent out, for anything the player sees. */
export function teamStat(s: string, shown = false) { const c = build(), v = (shown ? c.shown : c.real)[s] || 0; return v ? v * statMult(s) : 0; }
/** True when someone with delegation authority works in this workstream, so juniors there get work handed to them. */
export function wsDirected(ws: string) { return build().directed.has(ws); }
/** Working: self-directed, or directed by a teammate. Otherwise they only do what you hand them. */
export function working(e: Person, ws: string) { return selfDirected(e) || wsDirected(ws); }

// ---------- decisions: who makes the call, and how well ----------
const DECIDE_WS: Record<Decision, WsId> = { bids: 'prop', qualify: 'bd', offers: 'recruit', issues: 'bench', mods: 'contracts', staffing: 'bench' };
/** The self-directed person who makes this call, and their effective skill. Without a role made for it, any
 * self-directed teammate decides, with a 3-point skill penalty. Null if nobody on the team runs their own work. */
export function decider(d: Decision): { e: Person; skill: number; fit: boolean } | null {
  const c = build(), ds = c.deciders.get(d) || [];
  const best = (a: Person[]) => a.slice().sort((x, y) => (y.skill + LVI(y.level) * 0.3) - (x.skill + LVI(x.level) * 0.3))[0];
  if (ds.length) { const e = best(ds); return { e, skill: e.skill - (LVI(e.level) < MID ? 1 : 0), fit: true }; }
  const ws = DECIDE_WS[d];
  const any = G.S.employees.filter(e => !e.assign.startsWith('c:') && selfDirected(e) && areasOf(e).includes(ws) && wsShare(e, ws) > 0);
  if (!any.length) return null;
  const e = best(any); return { e, skill: Math.max(1, e.skill - 3), fit: false };
}
/** How far off a decider's read of a win chance is: steady per item, wider for weaker deciders. */
export function judgment(itemId: string, d: { e: Person; skill: number }) {
  let h = 2166136261; for (const c of itemId + d.e.id + 'j') { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const u1 = ((h & 0xffff) + 1) / 65537, u2 = ((h >>> 16) + 1) / 65537;
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return Math.round(z * Math.max(1.5, (10 - d.skill) * 1.6));
}

// ---------- proposal crews ----------
export const SEATS: { id: string; stat: string; min: number; name: string; missing: string }[] = [
  { id: 'manage', stat: 'p.comply', min: 0.45, name: 'Proposal manager', missing: 'No proposal manager: nobody runs the pink team, so big bids carry compliance risk, and the schedule slips.' },
  { id: 'write', stat: 'p.write', min: 0.75, name: 'Writer', missing: 'No dedicated writer: progress is slow.' },
  { id: 'tech', stat: 'p.tech', min: 0.45, name: 'Technical writer', missing: 'No technical writer: the technical volume is thinner.' },
  { id: 'edit', stat: 'p.edit', min: 0.45, name: 'Editor', missing: 'No editor: quality varies more from page to page, and nobody cleans up the pages you write.' },
  { id: 'present', stat: 'p.present', min: 0.45, name: 'Graphics and production', missing: 'No desktop publisher: no presentation bonus, and final production is slower.' },
  { id: 'price', stat: 'p.price', min: 0.45, name: 'Cost volume', missing: 'No pricing analyst: the price to win stays unknown unless capture found it.' },
];
const covers = (r: RoleDef, seat: typeof SEATS[0]) => (r.fx[seat.stat] || 0) >= seat.min;
let crewKey = '';
const crewOf = (p: Proposal): string[] => ((p as any).crew ||= []);
/** Daily, and whenever stale: give every open proposal a crew from the proposal team's free slots. */
export function assignCrews(force = false) {
  const S = G.S, k = `${S.day}|${staffVersion()}|${S.employees.length}|${S.props.length}|${S.props.filter(p => p.submitted).length}`;
  if (!force && k === crewKey) return; crewKey = k;
  const open = S.props.filter(p => !p.submitted).sort((a, b) => a.opp.due - b.opp.due);
  for (const p of S.props) if (p.submitted) delete (p as any).crew;
  if (!open.length) return;
  const loads = leadLoads('prop'), pool = leadPool('prop').filter(e => working(e, 'prop'));
  const free = new Map(pool.map(e => [e.id, leadSlots(e, 'prop') - (loads.get(e.id)?.length || 0)]));
  const lead = new Map(open.map(p => [p.id, leadOf(p, 'prop').who]));
  // people you put on a proposal by hand stay on it; people you took off stay off
  for (const p of open) {
    const pins = ((p as any).crewPin || []).filter((id: string) => S.employees.some(e => e.id === id) && (lead.get(p.id) as any)?.id !== id);
    if ((p as any).crewPin) (p as any).crewPin = pins;
    (p as any).crew = pins.slice();
    for (const id of pins) if (free.has(id)) free.set(id, free.get(id)! - 1);
  }
  const has = (p: Proposal, e: Person) => lead.get(p.id) === e || crewOf(p).includes(e.id) || ((p as any).crewOff || []).includes(e.id);
  const roleSet = (p: Proposal) => { const out: RoleDef[] = []; const l = lead.get(p.id); if (l && l !== 'you') out.push(roleOf(l)); for (const id of crewOf(p)) { const e = pool.find(x => x.id === id); if (e) out.push(roleOf(e)); } return out; };
  // pass 1: fill each gap with the best free person whose role covers it, most urgent proposal first
  for (const seat of SEATS) for (const p of open) {
    if (roleSet(p).some(r => covers(r, seat))) continue;
    const c = pool.filter(e => (free.get(e.id) || 0) > 0 && covers(roleOf(e), seat) && !has(p, e)).sort((a, b) => personOutput(b) - personOutput(a))[0];
    if (c) { crewOf(p).push(c.id); free.set(c.id, free.get(c.id)! - 1); }
  }
  // pass 2: everyone with room left helps where the crew is smallest (writers first: they move progress)
  const rest = pool.filter(e => (free.get(e.id) || 0) > 0).sort((a, b) => (roleOf(b).fx['p.write'] || 0) - (roleOf(a).fx['p.write'] || 0));
  for (const e of rest) while ((free.get(e.id) || 0) > 0) {
    const p = open.filter(x => !has(x, e)).sort((a, b) => crewOf(a).length - crewOf(b).length || a.opp.due - b.opp.due)[0]; if (!p) break;
    crewOf(p).push(e.id); free.set(e.id, free.get(e.id)! - 1);
  }
}
// ---------- crew by hand: put anyone on a proposal, or take someone off ----------
const HELP_SHARE = 0.5, HELP_MAX = 3;
const pinsOf = (p: Proposal): string[] => ((p as any).crewPin ||= []);
const offOf = (p: Proposal): string[] => ((p as any).crewOff ||= []);
/** How well someone outside the proposal team fits this bid: 'strong' knows the work or the customer, 'some' has a related desk job, 'low' is just a pair of hands. */
export function helperFit(e: Person, o: Opp): 'team' | 'strong' | 'some' | 'low' {
  if (leadShare(e, 'prop') > 0) return 'team';
  if (e.fn === 'bd' || e.fn === 'mkt' || o.lcats.some(l => l.fn === e.fn)) return 'strong';
  if (['fin', 'contracts', 'legal', 'prop'].includes(e.fn)) return 'some';
  return 'low';
}
/** The part an outside helper plays: subject matter experts add to the technical volume, capture people to the
 * story, finance to the cost volume, contracts to compliance. Everyone else just writes, slowly. */
export function helperRole(e: Person, o: Opp): RoleDef {
  const fit = helperFit(e, o), sme = o.lcats.some(l => l.fn === e.fn), w = fit === 'strong' ? 0.55 : fit === 'some' ? 0.45 : 0.35;
  const fx: Record<string, number> = { 'p.write': w };
  let name = 'Helping out', does = 'Writes what they can alongside their own job.';
  if (sme) { fx['p.tech'] = 2; name = 'Subject matter expert'; does = 'Does this kind of work every day, so the technical volume is more concrete.'; }
  else if (e.fn === 'bd' || e.fn === 'mkt') { fx['p.qual'] = 1.5; name = 'Customer voice'; does = 'Knows the customer, so the proposal speaks to what they asked for.'; }
  else if (e.fn === 'fin') { fx['p.price'] = 0.35; name = 'Cost volume help'; does = 'Checks the numbers in the cost volume.'; }
  else if (e.fn === 'contracts' || e.fn === 'legal') { fx['p.comply'] = 0.5; name = 'Compliance check'; does = 'Reads the draft against the RFP instructions.'; }
  return { id: 'x.help.' + e.fn, fn: e.fn, name, does, fx } as RoleDef;
}
/** Put someone on a proposal's crew. Anyone can help; how much depends on their job, level and skill. */
export function pinCrew(pid: string, eid: string) {
  const S = G.S, p = S.props.find(x => x.id === pid), e = S.employees.find(x => x.id === eid);
  if (!p || p.submitted) return 'That proposal is closed.'; if (!e) return 'They no longer work here.';
  if (leadOf(p, 'prop').who === e) return `${e.name} already leads this proposal.`;
  const pins = pinsOf(p); if (pins.includes(eid)) return '';
  const outside = leadShare(e, 'prop') <= 0;
  if (outside) {
    if (e.level === 'intern' && personOutput(e) <= 0) return `${e.name} cannot help yet.`;
    if (pins.filter(id => { const x = S.employees.find(y => y.id === id); return x && leadShare(x, 'prop') <= 0; }).length >= HELP_MAX) return `Only ${HELP_MAX} people from outside the proposal team can help on one proposal.`;
    for (const q of S.props) if (q !== p && !q.submitted) { const a = pinsOf(q), i = a.indexOf(eid); if (i >= 0) a.splice(i, 1); } // they help on one at a time
  }
  pins.push(eid); const off = offOf(p), i = off.indexOf(eid); if (i >= 0) off.splice(i, 1);
  crewKey = ''; staffChanged();
  log(outside ? `${e.name} (${titleOf(e)}) is helping on ${p.opp.title} alongside their own job.` : `You put ${e.name} on ${p.opp.title}.${!selfDirected(e) ? ' You are directing them on this one.' : ''}`);
  return '';
}
/** Take someone off a proposal's crew. They stay off it until you put them back. */
export function unpinCrew(pid: string, eid: string) {
  const S = G.S, p = S.props.find(x => x.id === pid), e = S.employees.find(x => x.id === eid);
  if (!p || p.submitted) return 'That proposal is closed.';
  const pins = pinsOf(p), i = pins.indexOf(eid); if (i >= 0) pins.splice(i, 1);
  if (e && leadShare(e, 'prop') > 0 && !offOf(p).includes(eid)) offOf(p).push(eid);
  crewKey = ''; staffChanged();
  if (e) log(`You took ${e.name} off ${p.opp.title}.`);
  return '';
}
/** Whether you put this person on the proposal by hand. */
export const crewPinned = (p: Proposal, eid: string) => ((p as any).crewPin || []).includes(eid);

/** Items a person works on: proposals they lead plus crews they are on. */
function propItems(e: Person) { return (leadLoads('prop').get(e.id)?.length || 0) + G.S.props.filter(p => !p.submitted && crewOf(p).includes(e.id)).length; }
export interface CrewMember { e: Person; role: RoleDef; share: number; lead: boolean; helper?: boolean }
export interface PropTeam { members: CrewMember[]; stats: Stats; seats: string[]; missing: string[]; perDay: number; qualTarget: number; noise: number; skill: number; parts: [string, number][] }
const DIM_W = [1, 0.8, 0.65, 0.5], DIM = [1, 0.5, 0.25, 0.15];
/** Who is on a proposal, what each adds, and the daily progress and quality the team produces.
 * shown=true leaves hidden talent out (for the UI); the daily simulation uses shown=false. */
export function propTeam(p: Proposal, shown = false): PropTeam {
  assignCrews();
  const S = G.S, members: CrewMember[] = [], items = new Map<string, number>();
  const n = (e: Person) => { let v = items.get(e.id); if (v == null) items.set(e.id, v = propItems(e)); return v; };
  const add = (e: Person, lead: boolean) => {
    const it = Math.max(1, n(e)), sl = leadSlots(e, 'prop'), own = leadShare(e, 'prop');
    // someone from outside the proposal team helps part time, in a role that depends on what they do all day
    const share = own > 0 ? own * (shown ? 1 : talent(e)) / it * (it > sl ? 0.85 : 1) : HELP_SHARE * personOutput(e) * (shown ? 1 : talent(e)) / it;
    if (share > 0) members.push({ e, role: own > 0 ? roleOf(e) : helperRole(e, p.opp), share, lead, ...(own > 0 ? {} : { helper: true }) });
  };
  const l = leadOf(p, 'prop').who; if (l && l !== 'you') add(l, true);
  for (const id of crewOf(p)) { const e = S.employees.find(x => x.id === id); if (e && e !== l) add(e, false); }
  // per-stat sums with diminishing returns for a second or third person in the same role
  const stats: Stats = {}, byRole = new Map<string, number>(), parts: [string, number][] = [];
  for (const m of members.slice().sort((a, b) => b.share - a.share)) {
    const i = byRole.get(m.role.id) || 0; byRole.set(m.role.id, i + 1);
    const q = Math.min(1, 0.4 + m.share);
    for (const [s, f] of Object.entries(m.role.fx)) stats[s] = (stats[s] || 0) + (s === 'p.write' ? m.share * f * (DIM_W[i] ?? 0.4) : f * q * (DIM[i] ?? 0.1));
  }
  // the proposal executive coaches every proposal, crew or not; marketing designers lend polish
  stats['p.mentor'] = Math.max(stats['p.mentor'] || 0, Math.min(2, teamStat('p.mentor', shown)));
  if (build().roles.has('m.design')) stats['p.present'] = (stats['p.present'] || 0) + 0.3;
  // proposal software (src/sim/apps.ts): only sharpens the work of people actually on the crew
  if (members.length) for (const [s, k] of [['p.write', 'prop.write'], ['p.comply', 'prop.comply'], ['p.present', 'prop.present'], ['p.price', 'prop.price']] as const) if (stats[s]) stats[s] *= 1 + appBoost(k);
  const seats = SEATS.filter(s => (stats[s.stat] || 0) >= s.min * 0.6).map(s => s.id);
  const missing = members.length ? SEATS.filter(s => !seats.includes(s.id)).map(s => s.missing) : [];
  // progress per day
  const P = B.proposal, war = hasAmenity('war');
  let mult = (1 + 0.2 * Math.min(1.5, stats['p.sched'] || 0)) * (war ? 1.15 : 1) * (hasCap('library') ? 1.1 : 1);
  if (p.progress >= 70) mult *= 1 + 0.4 * Math.min(1, stats['p.present'] || 0);
  const late = p.opp.due - S.day <= 5 && p.progress < 85 && (stats['p.comply'] || 0) >= 0.45; if (late) mult *= 1.25; // the proposal manager calls a crunch
  if (members.length) mult *= 1 + appBoost('prop.speed');
  { const ai = teamStat('x.ai', shown); if (ai > 0) mult *= 1 + Math.min(0.2, 0.05 * ai); } // AI drafting tools from your AI executive
  const perDay = (stats['p.write'] || 0) * P.sessionPower * P.staffPower / p.opp.effort * 100 * mult;
  // quality: team skill, then what each role adds, then a bonus for every distinct role covered
  const w = members.reduce((a, m) => a + m.share * (m.lead ? 2 : 1), 0) || 1;
  let skill = members.reduce((a, m) => a + m.e.skill * m.share * (m.lead ? 2 : 1), 0) / w;
  if (!shown && l && l !== 'you') skill += (talent(l) - 1) * 4;
  const ev = p.opp.tier === 'micro' ? 'lpta' : evalOf(p.opp), techW = ev === 'lpta' ? 0.4 : ev === 'tech' ? 1.3 : 1;
  const qp = (label: string, v: number) => { if (Math.abs(v) >= 0.5) parts.push([label, Math.round(v * 10) / 10]); return v; };
  let q = 0;
  q += qp('Writers', 1 * (stats['p.qual'] || 0));
  q += qp('Technical volume', (stats['p.tech'] || 0) * techW);
  q += qp('Graphics and layout', 3 * Math.min(1.2, stats['p.present'] || 0));
  q += qp('Coaching from the proposal executive', 2 * (stats['p.mentor'] || 0));
  q += qp(`${seats.length} of ${SEATS.length} roles covered`, seats.length >= 2 ? 1.5 * (seats.length - 1) : 0);
  if (war) q += qp('Proposal war room', 4);
  { const tx = teamStat('x.tech', shown); if (tx > 0 && members.length) q += qp('Technical direction from your technology executive', Math.min(4, 0.8 * tx) * techW); }
  const noise = 5 - 3 * Math.min(1, stats['p.edit'] || 0);
  return { members, stats, seats, missing, perDay, qualTarget: 30 + skill * 6.5 + q, noise, skill, parts };
}

/** Win chance lines from the proposal team, for winBreakdown. */
export function teamWinLines(p: Proposal): [string, number][] {
  if (!p.id || !p.opp || p.opp.tier === 'vehicle' || p.opp.tier === 'micro') return [];
  const t = propTeam(p, true), out: [string, number][] = [];
  if (t.seats.length >= 3) out.push([`Proposal team covers ${t.seats.length} of ${SEATS.length} roles`, Math.min(4, t.seats.length - 2)]);
  if ((t.stats['p.price'] || 0) >= 0.3) { const m = t.members.find(m => m.role.fx['p.price']); out.push([`Cost volume built by ${m ? m.e.name : 'your pricing team'}`, 1.5]); }
  for (const l of execWinLines(p.opp)) out.push(l);
  { const n = committed(p.id).length; if (n) out.push([`${n} key ${n === 1 ? 'hire' : 'hires'} committed by letter`, Math.min(3, n * 1.2)]); }
  return out;
}
/** Win chance from executives who lead the whole company's approach to a kind of bid. */
export function execWinLines(o: Opp): [string, number][] {
  const out: [string, number][] = [], r1 = (v: number) => Math.round(v * 10) / 10, fns = o.lcats.map(l => l.fn);
  const tech = teamStat('x.tech', true), cy = teamStat('x.cyber', true), ai = teamStat('x.ai', true), st = teamStat('x.strat', true);
  const ev = o.tier === 'micro' ? 'lpta' : evalOf(o);
  if (tech >= 0.3 && ev !== 'lpta') out.push(['Technical direction from your technology executive', r1(Math.min(3, 0.6 * tech))]);
  if (cy >= 0.3 && (fns.includes('cyber') || o.reqClear)) out.push(['Security leadership on a cyber or cleared bid', r1(Math.min(3, 0.7 * cy))]);
  if (ai >= 0.3 && (fns.includes('data') || fns.includes('swe'))) out.push(['AI and data leadership', r1(Math.min(2.5, 0.6 * ai))]);
  if (st >= 0.3 && o.value >= 2e6) out.push(['Strategy: a market you chose to own', r1(Math.min(3, 0.6 * st))]);
  return out;
}
/** Compliance risk multiplier from the crew: a coordinator or manager tracking the compliance matrix halves it. */
export function crewComply(p: Proposal) { return propTeam(p, true).stats['p.comply'] || 0; }
/** Price to win known without a solution workshop: a pricing analyst on the proposal, or a price-to-win analyst in capture. */
export function ptwKnown(o: Opp) {
  if (o.tracked && teamStat('c.ptw', true) + teamStat('k.ptw', true) >= 0.5) return true;
  const p = G.S.props.find(x => x.opp === o || x.opp.id === o.id);
  return !!p && !p.submitted && (propTeam(p, true).stats['p.price'] || 0) >= 0.3;
}
/** Extra award value from pricing staff: rates built with care hold more margin. */
export function marginBoost(p?: Proposal) { return Math.min(0.015, 0.006 * (teamStat('k.margin') + (p ? (p as any).priceCrew ?? (propTeam(p).stats['p.price'] || 0) : 0))); }

// ---------- delivery: project and program managers on a contract ----------
const DIM_C = [1, 0.5, 0.25];
/** CPARS lines from leadership roles on a contract, and from delivery executives across the company. */
export function deliveryLines(c: Contract, staff: Person[]): [string, number][] {
  const vals = staff.map(e => ({ e, v: (roleOf(e).fx['d.cpars'] || 0) * (selfDirected(e) ? 1 : 0.5) * Math.min(1.3, 0.6 + e.skill * 0.08) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
  const out: [string, number][] = [];
  vals.slice(0, 3).forEach((x, i) => out.push([`${roleOf(x.e).name}: ${x.e.name}`, Math.round(x.v * DIM_C[i] * 100) / 100]));
  const ex = Math.min(0.4, 0.1 * teamStat('d.exec')); if (ex >= 0.05) out.push(['Delivery executives overseeing every program', Math.round(ex * 100) / 100]);
  { const tx = teamStat('x.tech') + (c.lcats.some(l => l.fn === 'cyber') ? teamStat('x.cyber') : 0); const v = Math.min(0.15, 0.04 * tx); if (v >= 0.03) out.push(['Technical direction from your technology leaders', Math.round(v * 100) / 100]); }
  const slip = cooSlip(); if (slip) out.push(['No COO: you are stretched too thin to watch delivery', -slip]);
  return out;
}
/** The person on a contract who handles customer issues: a self-directed project or program manager. */
export function issueOwner(c: Contract): Person | null {
  return G.S.employees.filter(e => (e.assign === 'c:' + c.id || (e as any).split === c.id) && selfDirected(e) && (roleOf(e).decides || []).includes('issues')).sort((a, b) => b.skill - a.skill)[0] || null;
}

// ---------- office upkeep ----------
export function tidy() { const S = G.S as any; return S.tidy ?? (S.tidy = 80); }
/** Mess made and cleaned per day at the current office. */
export function tidyFlow() {
  const S = G.S, n = S.office === 'home' ? 0 : onsiteCount();
  const mess = n ? 0.6 + n * 0.15 + amenityList().length * 0.4 : 0;
  const crew = n ? 2 + n * 0.04 : 0; // the building's nightly cleaning crew
  const staff = teamStat('a.tidy') * 5;
  return { mess, crew, staff, net: crew + staff - mess, onsite: n };
}
export function tidyLabel(t = tidy()) { return t >= 75 ? 'Tidy' : t >= 50 ? 'Lived in' : t >= 25 ? 'Cluttered' : 'A mess'; }
/** Morale from the state of the office, for people who come in. */
export function tidyMorale(): [string, number] | null {
  if (G.S.office === 'home') return null;
  const t = tidy();
  if (t >= 75) return ['Tidy, well-kept office', 2];
  if (t >= 50) return null;
  if (t >= 25) return ['Cluttered office: nobody keeps it up', -2];
  return ['Messy office: dirty kitchen, broken chairs', -5];
}
/** Output multiplier from the office's state, for people who come in (about -4% to +2%). */
export function tidyOutput() { return G.S.office === 'home' ? 1 : 1 + Math.max(-0.04, Math.min(0.02, (tidy() - 60) / 1000)); }
/** Amenity upkeep discount from office and facilities managers maintaining things themselves. */
export function upkeepDiscount() { return Math.min(0.25, 0.08 * teamStat('a.upkeep')); }
/** Energy discount on chores you do yourself, from an executive assistant. */
export function eaDiscount() { return Math.min(0.4, 0.25 * teamStat('a.ea')); }

// ---------- daily: office upkeep, program managers filling seats, solutioning, teaming ----------
export function dailyRoles() {
  const S = G.S as any, rng = G.rng;
  { const f = tidyFlow(), t0 = tidy(); S.tidy = Math.max(0, Math.min(100, f.onsite ? t0 + f.net : t0 + (85 - t0) * 0.1));
    if (t0 >= 50 && S.tidy < 50 && f.onsite >= 8) log(`The office is getting cluttered: ${f.onsite} people come in and nobody keeps it up. An office administrator or office manager fixes that.`, 'bad'); }
  // program managers pull bench staff into open seats on their own contract
  const bench = S.employees.filter((e: Person) => e.assign === 'bench');
  if (bench.length) {
    const byC = staffByContract();
    for (const c of S.contracts as Contract[]) {
      if (c.terminated) continue;
      const staff = byC.get(c.id) || [], pm = staff.find(e => selfDirected(e) && (roleOf(e).decides || []).includes('staffing')) || S.employees.find((e: Person) => !e.assign.startsWith('c:') && (roleOf(e).fx['d.staff'] || 0) > 0 && selfDirected(e) && !((e as any).leaveUntil > S.day));
      if (!pm) continue;
      const k = coverage(c, byC); if (k.cov >= 1) continue;
      const b = bench.find((e: Person) => e.assign === 'bench' && c.lcats.some(l => l.fn === e.fn)); if (!b) continue;
      b.assign = 'c:' + c.id; staffChanged();
      teamLog(`${pm.name} (${titleOf(pm)}) pulled ${b.name} off the bench onto an open seat on ${c.title}.`, pm, 'good');
      break; // one a day is plenty, and keeps the staff index fresh
    }
  }
  // capture specialists work tracked pursuits on their own
  const sol = teamStat('c.sol'), ci = teamStat('c.ci'), team = teamStat('c.team');
  if (sol || ci || team) {
    const tracked = (S.opps as Opp[]).filter(o => o.tracked && o.tier !== 'vehicle' && o.stage !== 'rfp');
    for (const o of tracked) {
      if (sol && !o.lastSolution && o.capture >= 20 && rng.chance(Math.min(0.25, 0.04 * sol))) {
        o.lastSolution = S.day; o.qualityBoost = (o.qualityBoost || 0) + B.capture.solutionQuality; o.capture = Math.min(100, o.capture + 3);
        const who = S.employees.find((e: Person) => roleOf(e).id === 'c.sol' && wsShare(e, 'bd') > 0);
        teamLog(`${who ? who.name : 'Your solutions architect'} ran a solution workshop on ${o.title}: the proposal starts stronger and the price to win is known.`, who, '', false);
      }
      if (ci && !o.compKnown && rng.chance(Math.min(0.25, 0.05 * ci))) { o.compKnown = true; o.capture = Math.min(100, o.capture + 2); }
      if (team && !o.team && o.reqPP > 0 && rng.chance(Math.min(0.15, 0.03 * team))) {
        const co = (PRIMES as string[]).filter(c => prel(c) >= 35 && c !== o.prime).sort((a, b) => prel(b) - prel(a))[0];
        if (co) { o.team = co; addPrel(co, 1); teamLog(`Your teaming manager signed ${co} as a teammate on ${o.title}. Their past performance now backs the bid.`, null, 'good', false); }
      }
    }
    if (team && rng.chance(0.5)) addPrel(rng.pick(PRIMES as string[]), 0.25 * team);
  }
  const subk = teamStat('k.subk'); if (subk && rng.chance(0.3)) { const primes = [...new Set((S.contracts as Contract[]).map(c => c.prime).filter(Boolean))] as string[]; if (primes.length) addPrel(rng.pick(primes), 0.3 * subk); }
}

// ---------- briefs: what the hiring catalog and the Team app show ----------
const fmt1 = (v: number) => (Math.round(v * 10) / 10).toString();
const rng2 = (a: number, b: number, d = 0) => { const f = (v: number) => d ? v.toFixed(d) : String(Math.round(v)); return f(a) === f(b) ? f(a) : `${f(a)} to ${f(b)}`; };
/** Typical yearly contract value won per $100k of growth pay, from balance runs (careful bots, years 4 to 10). */
export const GROWTH_YIELD: [number, number] = [0.5, 3];
export interface Brief { level: string; levelTag: string; role: RoleDef; auto: boolean; delegates: boolean; decides: string[]; does: string; lines: string[]; target: string }
export function brief(fn: FnId, level: string, title?: string, e?: Person): Brief {
  const r = ROLE[roleIdFor(fn, level, title)] || ROLE['d.staff'];
  const L = LEVELS.find(l => l.id === level) || LEVELS[2];
  const auto = e ? selfDirected(e) : LVI(level) >= MID, delegates = auto && LVI(level) >= MID;
  // output range for a typical person at this level: low skill to high skill (talent stays hidden)
  const o0 = L.out * (0.6 + L.skill[0] * 0.08), o1 = L.out * (0.6 + L.skill[1] * 0.08);
  const lo = e ? personOutput(e) * 0.75 : o0 * 0.75, hi = e ? personOutput(e) * 1.3 : o1 * 1.3;
  const fx = r.fx, lines: string[] = [];
  const pay = Math.round((L.min + L.max) / 2 * FN_PAY_MULT[fn] / 1000) * 1000;
  if (fx['p.write']) { const k = B.proposal.sessionPower * B.proposal.staffPower / 140 * 5; lines.push(`Writing: about ${rng2(fx['p.write'] * lo * k, fx['p.write'] * hi * k, 1)} pages a day on a typical five-page set-aside proposal`); }
  if (fx['p.qual']) lines.push(`Quality: +${fmt1(fx['p.qual'])} on each proposal they work`);
  if (fx['p.tech']) lines.push(`Technical volume: +${rng2(fx['p.tech'] * 0.4, fx['p.tech'] * 1.3, 1)} quality (most on technical buys)`);
  if (fx['p.edit']) lines.push(`Editing: quality swings ${fx['p.edit'] >= 1 ? 'plus or minus 2' : 'plus or minus 3'} a page instead of 5, and one page you wrote gets cleaned up each day`);
  if (fx['p.present']) lines.push(`Graphics: +${fmt1(3 * Math.min(1, fx['p.present']))} quality, and the last 30% of a proposal goes up to ${Math.round(40 * Math.min(1, fx['p.present']))}% faster`);
  if (fx['p.price']) lines.push('Pricing: the price to win is known on their proposals, +1.5 win chance, and awards hold a little more margin');
  if (fx['p.comply']) lines.push(fx['p.comply'] >= 0.7 ? 'Compliance: runs the pink team, so big bids are not thrown out as non-compliant' : 'Compliance: keeps the compliance matrix, so the team runs its pink team');
  if (fx['p.sched']) lines.push(`Schedule: the whole crew writes ${Math.round(20 * Math.min(1.5, fx['p.sched']))}% faster${fx['p.comply'] >= 0.45 ? ', with a crunch in the last five days' : ''}`);
  if (fx['p.mentor']) lines.push(`Coaching: +${rng2(2 * Math.min(2, fx['p.mentor'] * lo), 2 * Math.min(2, fx['p.mentor'] * hi))} quality on every proposal`);
  if (fx['c.find'] || fx['c.cap']) { const f = (fx['c.find'] || 0) + 0.4 * (fx['c.cap'] || 0); lines.push(`Leads: about ${rng2(f * lo * B.capture.bdForecastChance * 30, f * hi * B.capture.bdForecastChance * 30, 1)} new opportunities a month off agency forecasts`); }
  if (fx['c.cap']) lines.push(`Capture: about ${rng2(fx['c.cap'] * lo * B.capture.bdDailyCapture * 30 / 2, fx['c.cap'] * hi * B.capture.bdDailyCapture * 30 / 2)} capture points a month on each pursuit they lead (with two)`);
  if (fx['c.rel']) lines.push(`Relationships: warms up agency offices about ${rng2(fx['c.rel'] * lo * 9 * B.capture.bdRelMult, fx['c.rel'] * hi * 9 * B.capture.bdRelMult)} points a month`);
  if (fx['c.sol']) lines.push('Solutioning: runs solution workshops on tracked pursuits (+4 starting quality, price to win, ghosting the incumbent)');
  if (fx['c.ptw'] || fx['k.ptw']) lines.push('Price to win: known on every tracked pursuit once your pricing people add up to one full person');
  if (fx['c.ci']) lines.push('Competition: maps the field and the incumbent on tracked pursuits');
  if (fx['c.team']) lines.push('Teaming: warms up primes and signs teaming agreements where you lack past performance');
  if (fx['m.brand']) lines.push(`Brand: +${rng2(10 * fx['m.brand'] * lo, Math.min(30, 10 * fx['m.brand'] * hi))}% applicants on every requisition and a little reputation each month`);
  if (fx['k.comply']) lines.push(`Compliance: +${rng2(fx['k.comply'] * lo * B.cpars.contractsWeight, fx['k.comply'] * hi * B.cpars.contractsWeight, 2)} CPARS on every contract`);
  if (fx['k.cure']) lines.push(`Cure defense: ${rng2(Math.min(50, 20 * fx['k.cure'] * lo), Math.min(50, 20 * fx['k.cure'] * hi))}% of failing months do not count toward a cure notice`);
  if (fx['k.mods']) lines.push(`Modifications: scope growth comes in ${rng2(Math.min(25, 10 * fx['k.mods'] * lo), Math.min(25, 10 * fx['k.mods'] * hi))}% richer`);
  if (fx['k.subk']) lines.push('Subcontracts: primes you work with warm up to you over time');
  if (fx['k.margin']) lines.push(`Margin: awards come in up to ${(Math.min(1.5, 0.6 * fx['k.margin'] * hi)).toFixed(1)}% richer`);
  if (fx['f.indirect']) lines.push(`Indirect rates: overhead about ${rng2(fx['f.indirect'] * lo * 2, Math.min(8, fx['f.indirect'] * hi * 2), 1)}% lower`);
  if (fx['f.billing']) lines.push(`Billing: agencies pay about ${rng2(Math.min(12, fx['f.billing'] * lo * 4), Math.min(12, fx['f.billing'] * hi * 4))} days sooner`);
  if (fx['f.dcaa']) lines.push('DCAA readiness: +1 win chance on bids of $10M a year or more');
  if (fx['h.morale']) lines.push(`Morale: about +${rng2(hrMoraleLine(fx['h.morale'] * lo, 50), hrMoraleLine(fx['h.morale'] * hi, 50), 1)} for everyone per 50 staff (more HR helps less, up to +12)`);
  if (fx['h.retain']) lines.push(`Retention: ${rng2(Math.min(50, 15 * fx['h.retain'] * lo), Math.min(50, 15 * fx['h.retain'] * hi))}% fewer resignations`);
  if (fx['h.onboard'] || fx['r.onboard']) { const v = (fx['h.onboard'] || 0) * B.people.onboardHr + (fx['r.onboard'] || 0) * B.people.onboardRecruiter; lines.push(`Onboarding: about ${rng2(v * lo, v * hi)} more hires a month`); }
  if (fx['r.vol']) lines.push(`Candidate volume: +${rng2(fx['r.vol'] * lo * B.people.reqRecruiter * 100, Math.min(180, fx['r.vol'] * hi * B.people.reqRecruiter * 100))}% applicants on every requisition`);
  if (fx['r.qual']) lines.push(`Candidate quality: about ${rng2(Math.min(60, 25 * fx['r.qual'] * lo), Math.min(60, 25 * fx['r.qual'] * hi))}% of applicants rate a point higher`);
  if (fx['r.accept']) lines.push(`Offers: +${rng2(Math.min(12, 6 * fx['r.accept'] * lo), Math.min(12, 6 * fx['r.accept'] * hi))} points of acceptance on every offer`);
  if (fx['s.clear']) lines.push(`Clearances: cleared requisitions fill ${rng2(Math.min(150, 60 * fx['s.clear'] * lo), Math.min(150, 60 * fx['s.clear'] * hi))}% faster`);
  if (fx['a.tidy']) lines.push(`Office upkeep: keeps an office of about ${Math.round(fx['a.tidy'] * lo * 5 / 0.11 / 5) * 5} to ${Math.round(fx['a.tidy'] * hi * 5 / 0.11 / 5) * 5} on-site people tidy (morale and output); has to come in to do it`);
  if (fx['a.upkeep']) lines.push(`Upkeep: amenity upkeep about ${rng2(Math.min(25, 8 * fx['a.upkeep'] * lo), Math.min(25, 8 * fx['a.upkeep'] * hi))}% cheaper`);
  if (fx['a.ea']) lines.push(`Your time: chores you do yourself cost ${rng2(Math.min(40, 25 * fx['a.ea'] * lo), Math.min(40, 25 * fx['a.ea'] * hi))}% less energy`);
  if (fx['a.chores']) lines.push('Admin chores: helps cover supplies, mail and office admin');
  if (r.fn === 'delivery') lines.push(level === 'intern' ? 'Billing: fills half a seat on a contract' : `Billing: fills one seat on a matching contract (up to ${Math.round(B.delivery.billPerFte / 1000)}k a year)`);
  if (fx['d.cpars']) lines.push(`CPARS: +${rng2(fx['d.cpars'] * 0.8, fx['d.cpars'] * 1.3, 2)} on the contract they work`);
  if (fx['d.staff'] && LVI(level) < LVI('svp')) lines.push('Staffing: moves bench people with the right skills into open seats on their contract');
  if (fx['d.exec']) lines.push(`Oversight: +${rng2(Math.min(0.4, 0.1 * fx['d.exec'] * o0), Math.min(0.4, 0.1 * fx['d.exec'] * o1), 2)} CPARS on every contract`);
  if (fx['d.staff'] && r.fn === 'delivery' && LVI(level) >= LVI('svp')) lines.push('Staffing: moves bench people into open seats on any contract, one a day');
  if (r.id === 'x.coo') lines.push('Back office: covers contracts, finance, HR, recruiting and operations at half strength, and every contract lead reports to them');
  if (fx['x.tech']) lines.push(`Technical direction: +${rng2(Math.min(4, 0.8 * fx['x.tech'] * lo), Math.min(4, 0.8 * fx['x.tech'] * hi), 1)} quality on every proposal (most on technical buys), +${rng2(Math.min(3, 0.6 * fx['x.tech'] * lo), Math.min(3, 0.6 * fx['x.tech'] * hi), 1)} win chance on best-value bids`);
  if (fx['x.cyber']) lines.push(`Security: +${rng2(Math.min(3, 0.7 * fx['x.cyber'] * lo), Math.min(3, 0.7 * fx['x.cyber'] * hi), 1)} win chance on cyber and cleared bids, and better CPARS on cyber contracts`);
  if (fx['x.it']) lines.push(`Internal IT: everyone in the company gets up to ${rng2(Math.min(4, 0.8 * fx['x.it'] * lo), Math.min(4, 0.8 * fx['x.it'] * hi), 1)}% more done`);
  if (fx['x.ai']) lines.push(`AI tools: proposals write up to ${rng2(Math.min(20, 5 * fx['x.ai'] * lo), Math.min(20, 5 * fx['x.ai'] * hi))}% faster, +${rng2(Math.min(2.5, 0.6 * fx['x.ai'] * lo), Math.min(2.5, 0.6 * fx['x.ai'] * hi), 1)} win chance on software and data bids`);
  if (fx['x.strat']) lines.push(`Strategy: +${rng2(Math.min(3, 0.6 * fx['x.strat'] * lo), Math.min(3, 0.6 * fx['x.strat'] * hi), 1)} win chance on bids worth $2M or more`);
  if (fx['x.audit']) lines.push('Audits: reconciles weekly reports against the books, so padded numbers get caught');
  if (fx['x.legal']) lines.push(`Legal cover: scandals and compliance findings cost up to ${rng2(Math.min(50, 25 * fx['x.legal'] * lo), Math.min(50, 25 * fx['x.legal'] * hi))}% less`);
  if (fx['x.train']) lines.push('Training: people build skill faster through coaching and courses');
  if (LVI(level) >= LVI('director')) lines.push('Leadership: lifts or drags the output and morale of everyone who reports to them, depending on their competence and style (hidden until you interview, check references or work with them)');
  const tgt = (() => {
    const money = `about $${GROWTH_YIELD[0]}M to $${GROWTH_YIELD[1]}M of contract value won a year for each $100k of growth-team pay. At ${Math.round(pay / 1000)}k, roughly $${fmt1(GROWTH_YIELD[0] * pay / 1e5)}M to $${fmt1(GROWTH_YIELD[1] * pay / 1e5)}M a year`;
    const T: Record<string, string> = {
      'p.coord': 'Target: one coordinator for every three or four people writing',
      'p.writer': 'Target: one writer for each proposal in flight; ' + money,
      'p.tech': 'Target: one for every two or three proposals on technical or best-value buys',
      'p.editor': 'Target: one editor for every four to six proposals in flight',
      'p.design': 'Target: one for every four to six proposals in flight',
      'p.price': 'Target: one for every four or five proposals. One extra point of margin on a $5M award covers a year of their pay',
      'p.pm': 'Target: one proposal manager for every two or three proposals in flight; ' + money,
      'p.volume': 'Target: one per big bid (full and open, or $10M and up); ' + money,
      'p.prod': 'Target: once you run five or more proposals at a time',
      'p.dir': 'Target: once the proposal team passes about six people',
      'c.analyst': 'Target: one for every two or three capture managers',
      'c.ci': 'Target: once you track ten or more pursuits',
      'c.mgr': 'Target: one capture manager for every three to five pursuits; ' + money,
      'c.acct': 'Target: one for every four to six agency offices you sell to; ' + money,
      'c.sol': 'Target: one for every eight to ten tracked pursuits',
      'c.ptw': 'Target: one covers every tracked pursuit',
      'c.team': 'Target: once you chase full-and-open work that needs past performance you lack',
      'c.dir': 'Target: once the capture team passes about five people; ' + money,
      'x.coo': 'Target: the one mandatory hire after you. Needed once about 30 people bill on contracts, or you run 16 contracts with 24 billing; until then delivery quality slips each month',
      'd.svp': 'Target: once you run ten or more contracts', 'd.techx': 'Target: once technical bids are a big share of what you chase', 'd.cyberx': 'Target: once you chase cyber or cleared work regularly',
      'd.itx': 'Target: once you pass about 60 people', 'd.aix': 'Target: once you bid software and data work most months',
      'c.svp': 'Target: once BD and proposals together pass about ten people; ' + money, 'c.cro': 'Target: once revenue passes about $20M a year; ' + money, 'c.cso': 'Target: once you chase $2M+ bids regularly', 'c.strat': 'Target: once you track twenty or more pursuits',
      'p.svp': 'Target: once proposals and capture together pass about eight people', 'm.cmo': 'Target: once you hire every month and marketing passes three people',
      'f.cfo': 'Target: once revenue passes about $10M a year, or you have executives whose numbers you want checked', 'l.gc': 'Target: once you hold more than ten contracts or bid big full-and-open work',
      'k.svp': 'Target: once you hold more than fifteen contracts', 'h.cpo': 'Target: once you pass about 80 people', 'h.ld': 'Target: once you pass about 40 people', 'a.cos': 'Target: once your own calendar is the bottleneck',
      'm.gen': 'Target: once you have open requisitions most months', 'm.events': 'Target: once you go to industry days most months',
      'm.design': 'Target: once you have open requisitions and several proposals a quarter', 'm.lead': 'Target: once marketing passes two or three people',
    };
    if (T[r.id]) return T[r.id];
    if (r.fn === 'prop' || r.fn === 'bd' || r.fn === 'mkt') return `Target: about $${GROWTH_YIELD[0]}M to $${GROWTH_YIELD[1]}M of contract value won a year for each $100k of growth-team pay. At ${Math.round(pay / 1000)}k, roughly $${fmt1(GROWTH_YIELD[0] * pay / 1e5)}M to $${fmt1(GROWTH_YIELD[1] * pay / 1e5)}M a year`;
    if (r.fn === 'delivery') return `Target: pays for itself when billed at about ${Math.round(pay * (1 + B.people.fringe) * 1.25 / 1000)}k a year or more`;
    if (r.fn === 'recruit') return `Target: supports about ${rng2(((fx['r.onboard'] || 0) * B.people.onboardRecruiter + 1) * lo, ((fx['r.onboard'] || 0) * B.people.onboardRecruiter + 1) * hi)} hires a month`;
    if (r.fn === 'admin') return 'Target: one office administrator for every 50 to 100 people who come in';
    if (r.fn === 'hr') return 'Target: one HR person for every 50 employees';
    if (r.fn === 'fin') return 'Target: pays for itself once revenue passes about $3M a year';
    if (r.fn === 'contracts' || r.fn === 'legal') return 'Target: one contracts person for every 10 to 15 active contracts';
    if (r.fn === 'fso') return 'Target: one FSO once you bid cleared work';
    return '';
  })();
  const dec = (r.decides || []).map(d => DECISION_TEXT[d]);
  return { level, levelTag: LEVEL_TAG[level] || level, role: r, auto, delegates, decides: dec, does: r.does, lines, target: tgt };
}
/** Short role tag for a person, e.g. "Proposal manager". */
export function roleName(e: Person) { return roleOf(e).name; }
/** Promotion title: stay in the same role when the next level has a title for it. */
export function promoTitle(e: Person, nx: string) {
  const r = roleOf(e).id, tl = titlesFor(e.fn, nx), same = tl.filter(t => roleIdFor(e.fn, nx, t) === r);
  return same.length ? G.rng.pick(same) : tl.length ? G.rng.pick(tl) : undefined;
}
export { STAT_TEXT };
