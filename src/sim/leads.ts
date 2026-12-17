// Named leads: every pursuit in capture has a capture lead and every proposal a proposal lead.
// The player can pick one (a staff member, or themselves); otherwise the best person with room takes it
// (shown as "Auto: <name>"). A lead's output, skill and workload drive progress and show in the win chance.
import { G, log } from './ctx';
import { levelOf, wsShare, titleOf, staffVersion, areasOf } from './derived';
import type { Opp, Person, Proposal } from '../core/state';
import { working, roleOf } from './roles';

export type LeadKind = 'cap' | 'prop';
export const LEAD_WS = { cap: 'bd', prop: 'prop' } as const;
export const LEAD_NAME = { cap: 'Capture lead', prop: 'Proposal lead' } as const;
/** How many items one full unit of output can lead at once. Pursuits are lighter than proposals. */
const SLOTS_PER_OUTPUT = { cap: 3, prop: 2 } as const;
type Item = Opp | Proposal;
const X = (x: Item) => x as any;

/** People who can lead this kind of work: anyone with time in the capture (bd) or proposal workstream. */
// Pool, output share and slots are cached per day and staff change: big companies have hundreds of people.
const poolCache: Record<string, { k: string; pool: Person[]; share: Map<string, number> }> = {};
let byIdCache: { k: string; arr: Person[]; m: Map<string, Person> } | null = null;
const staffKey = () => { const S = G.S; return `${S.day}|${staffVersion()}|${S.employees.length}`; };
function poolOf(kind: LeadKind) {
  const S = G.S, k = staffKey();
  let c = poolCache[kind];
  if (!c || c.k !== k) {
    const ws = LEAD_WS[kind], share = new Map<string, number>(), pool: Person[] = [];
    for (const e of S.employees) { if (e.assign.startsWith('c:') || !areasOf(e).includes(ws)) continue; const v = wsShare(e, ws); if (v > 0) { pool.push(e); share.set(e.id, v); } }
    c = poolCache[kind] = { k, pool, share };
  }
  return c;
}
function person(id: string) {
  const S = G.S, k = staffKey();
  if (!byIdCache || byIdCache.k !== k || byIdCache.arr !== S.employees) byIdCache = { k, arr: S.employees, m: new Map(S.employees.map(e => [e.id, e])) };
  return byIdCache.m.get(id);
}
export function leadPool(kind: LeadKind) { return poolOf(kind).pool; }

// ---------- autonomy: self-directed people run their own work; others need someone to hand it out ----------
/** True when this person only works on what they are handed: not self-directed, and nobody on the team with
 * delegation authority (a self-directed teammate at mid-level or above) to direct them. See roles.ts. */
export function needsDirection(e: Person, kind: LeadKind) { return !working(e, LEAD_WS[kind]); }
/** Everyone on the team who works without being told: anyone mid-level and up, and juniors with a lead over them. */
export function selfPool(kind: LeadKind) { return leadPool(kind).filter(e => !needsDirection(e, kind)); }
/** The team's output counting only people who pick up work on their own (plus juniors you gave a lead role). */
export function directedOutput(kind: LeadKind) {
  const loads = leadLoads(kind);
  return leadPool(kind).reduce((a, e) => a + (needsDirection(e, kind) && !loads.get(e.id)?.length ? 0 : leadShare(e, kind) * talent(e)), 0);
}

// ---------- hidden talent: every capture and proposal hire is better or worse than their resume says ----------
/** A hidden multiplier on how much business a BD or proposal person actually moves (about 0.45x to 2.2x, most near 1).
 * Rolled once per person from their id; never shown in the game. */
export function talent(e: Person) {
  const x = e as any; if (x.tal != null) return x.tal;
  let h = 2166136261; for (const c of e.id + 'tal') { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const u1 = ((h & 0xffff) + 1) / 65537, u2 = ((h >>> 16) + 1) / 65537;
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); // normal
  return (x.tal = Math.round(Math.max(0.45, Math.min(2.2, Math.exp(z * 0.38))) * 100) / 100);
}
/** A person's output in the workstream (0 if they are not on it). */
export function leadShare(e: Person, kind: LeadKind) { return poolOf(kind).share.get(e.id) || 0; }
export function leadSlots(e: Person, kind: LeadKind) { return Math.max(e.level === 'intern' ? 0 : 1, Math.round(leadShare(e, kind) * SLOTS_PER_OUTPUT[kind])); }
/** Pursuits a capture lead can work: tracked, not a vehicle competition. */
export function leadItems(kind: LeadKind): Item[] {
  const S = G.S;
  return kind === 'cap' ? S.opps.filter(o => o.tracked && o.tier !== 'vehicle') : S.props.filter(p => !p.submitted);
}
/** Who leads it: an employee, 'you' (the founder), or null. auto is true when the system picked. */
export function leadOf(x: Item, kind: LeadKind): { who: Person | 'you' | null; auto: boolean } {
  const S = G.S, d = X(x);
  if (d.lead === 'you') return { who: 'you', auto: false };
  if (d.lead) { const e = person(d.lead); if (e && leadShare(e, kind) > 0) return { who: e, auto: false }; }
  if (d.autoLead) { const e = person(d.autoLead); if (e) return { who: e, auto: true }; }
  return { who: null, auto: true };
}
export function leadPerson(x: Item, kind: LeadKind): Person | null { const w = leadOf(x, kind).who; return w && w !== 'you' ? w : null; }
/** Items each person leads right now. */
let ver = 0; const cache: Record<string, { k: string; m: Map<string, Item[]> }> = {};
export function leadsChanged() { ver++; }
export function leadLoads(kind: LeadKind) {
  const S = G.S, k = `${S.day}|${ver}|${staffVersion()}|${S.employees.length}|${S.opps.reduce((a, o) => a + (o.tracked ? 1 : 0), 0)}|${S.opps.length}|${S.props.length}|${S.props.filter(p => p.submitted).length}`;
  const c = cache[kind]; if (c && c.k === k) return c.m;
  const m = new Map<string, Item[]>(); cache[kind] = { k, m };
  for (const x of leadItems(kind)) { const e = leadPerson(x, kind); if (e) { let a = m.get(e.id); if (!a) m.set(e.id, a = []); a.push(x); } }
  return m;
}
export function leadLoad(e: Person, kind: LeadKind) { return leadLoads(kind).get(e.id)?.length || 0; }
/** Work speed for one of their items: their share of the team's output, split over what they lead. Overloaded people lose time to switching. */
export function leadOutput(e: Person, kind: LeadKind, load = leadLoad(e, kind)) {
  const share = leadShare(e, kind) * talent(e), slots = leadSlots(e, kind), n = Math.max(1, load);
  return share / n * (n > slots ? 0.85 : 1);
}
export const overloaded = (e: Person, kind: LeadKind, load = leadLoad(e, kind)) => load > leadSlots(e, kind);

/** Daily: keep valid auto picks, drop the ones that no longer work, and give unled items the person with the most room. */
export function assignLeads(kind: LeadKind) {
  leadsChanged();
  const pool = leadPool(kind); const items = leadItems(kind);
  const load = new Map<string, number>(), slots = new Map(pool.map(e => [e.id, leadSlots(e, kind)]));
  const ok = (id: string) => slots.has(id);
  // explicit picks count first, then existing auto picks that still fit
  for (const x of items) { const d = X(x); if (d.lead && d.lead !== 'you' && ok(d.lead)) load.set(d.lead, (load.get(d.lead) || 0) + 1); }
  for (const x of items) {
    const d = X(x); if (d.lead && (d.lead === 'you' || ok(d.lead))) { delete d.autoLead; continue; }
    if (d.lead) delete d.lead; // that person left or moved off the team: fall back to auto
    if (d.autoLead && ok(d.autoLead) && (load.get(d.autoLead) || 0) < slots.get(d.autoLead)!) load.set(d.autoLead, (load.get(d.autoLead) || 0) + 1);
    else delete d.autoLead;
  }
  // most urgent first: proposals by due date, pursuits by RFP date
  const open = items.filter(x => !X(x).lead && !X(x).autoLead).sort((a, b) => due(a, kind) - due(b, kind));
  for (const x of open) {
    const e = bestFree(pool, kind, load, slots); if (!e) break;
    X(x).autoLead = e.id; load.set(e.id, (load.get(e.id) || 0) + 1);
  }
}
function due(x: Item, kind: LeadKind) { return kind === 'prop' ? (x as Proposal).opp.due : (x as Opp).stage === 'rfp' ? (x as Opp).due : (x as Opp).rfpDay; }
function bestFree(pool: Person[], kind: LeadKind, load: Map<string, number>, slots: Map<string, number>) {
  let best: Person | null = null, bs = -1;
  for (const e of pool) {
    const free = slots.get(e.id)! - (load.get(e.id) || 0); if (free <= 0 || needsDirection(e, kind)) continue;
    const r = roleOf(e), fit = r.lead ? 6 : (r.fx[kind === 'prop' ? 'p.write' : 'c.cap'] || 0) >= 0.75 ? 3 : 0;
    const s = free * 10 + fit + e.skill + levelOf(e.level).out;
    if (s > bs) { bs = s; best = e; }
  }
  return best;
}
/** Free lead slots on a team (after explicit and auto picks). */
export function freeSlots(kind: LeadKind) {
  const loads = leadLoads(kind);
  return selfPool(kind).reduce((a, e) => a + Math.max(0, leadSlots(e, kind) - (loads.get(e.id)?.length || 0)), 0);
}
export function totalSlots(kind: LeadKind) { return selfPool(kind).reduce((a, e) => a + leadSlots(e, kind), 0); }
/** The person with the most room, for a new pursuit or proposal. */
export function nextLead(kind: LeadKind) {
  const pool = leadPool(kind), loads = leadLoads(kind);
  return bestFree(pool, kind, new Map(pool.map(e => [e.id, loads.get(e.id)?.length || 0])), new Map(pool.map(e => [e.id, leadSlots(e, kind)])));
}
/** Output that is not tied to a lead: people with no items share their time across everything open. */
export function supportOutput(kind: LeadKind) {
  const loads = leadLoads(kind);
  return leadPool(kind).filter(e => !loads.get(e.id)?.length && !needsDirection(e, kind)).reduce((a, e) => a + leadShare(e, kind) * talent(e), 0);
}

export function setLead(kind: LeadKind, id: string, who: string) {
  const S = G.S, x: Item | undefined = kind === 'cap' ? S.opps.find(o => o.id === id) : S.props.find(p => p.id === id);
  if (!x) return 'That is gone.';
  leadsChanged();
  const d = X(x), title = kind === 'cap' ? (x as Opp).title : (x as Proposal).opp.title;
  if (!who) { delete d.lead; assignLeads(kind); const e = leadPerson(x, kind); log(`${title}: ${LEAD_NAME[kind].toLowerCase()} back on auto${e ? ` (${e.name})` : ''}.`); return ''; }
  if (who === 'you') { d.lead = 'you'; delete d.autoLead; log(`You are leading ${title} yourself. Your team will help, but it moves when you put in the hours.`); return ''; }
  const e = S.employees.find(p => p.id === who); if (!e) return 'They no longer work here.';
  if (leadShare(e, kind) <= 0) return `${e.name} is not on the ${kind === 'cap' ? 'business development' : 'proposal'} team.`;
  if (kind === 'cap' && !(x as Opp).tracked) (x as Opp).tracked = true;
  d.lead = e.id; delete d.autoLead;
  const n = leadLoad(e, kind), sl = leadSlots(e, kind);
  log(`${e.name} is now the ${LEAD_NAME[kind].toLowerCase()} on ${title}.${n > sl ? ` That makes ${n} for someone with room for ${sl}: everything they lead slows down.` : ''}`);
  return '';
}

/** Win chance from who leads: skill and seniority help, a stretched lead helps less. */
export function leadBonus(kind: LeadKind, x: Item): [string, number] | null {
  const l = leadOf(x, kind); if (!l.who) return null;
  if (l.who === 'you') return null; // your own skill already shows up in what your meetings and writing sessions add
  const e = l.who, lv = levelOf(e.level).out;
  let v = (e.skill - 5) * 0.8 + (lv >= 2 ? 2 : lv >= 1.4 ? 1 : lv < 0.8 ? -1 : 0) + (talent(e) - 1) * 5;
  const over = overloaded(e, kind);
  if (over) v = Math.min(v, 0) - 2;
  v = Math.max(-4, Math.min(kind === 'prop' ? 9 : 7, Math.round(v)));
  return [`${LEAD_NAME[kind]}: ${e.name} (${titleOf(e)})${over ? ', stretched thin' : ''}`, v];
}

/** Short label for the UI: "Auto: Dana Ruiz", "Dana Ruiz", "You", or why nobody has it. */
export function leadLabel(x: Item, kind: LeadKind) {
  const l = leadOf(x, kind);
  if (l.who === 'you') return 'You';
  if (l.who) { const n = leadLoad(l.who, kind), sl = leadSlots(l.who, kind); return `${l.auto ? 'Auto: ' : ''}${l.who.name}${n > sl ? ` (stretched: ${n} for ${sl})` : ''}`; }
  return leadPool(kind).length ? (selfPool(kind).length ? 'No lead: the team is full' : 'No lead: nobody on the team runs their own work, so assign one') : kind === 'cap' ? 'No lead: hire a capture manager' : 'No lead: hire a proposal writer';
}
/** What one person is leading, for their Team row. */
export function leading(e: Person) {
  return { cap: (leadLoads('cap').get(e.id) || []) as Opp[], prop: (leadLoads('prop').get(e.id) || []) as Proposal[] };
}

// ---------- team activity feed: what your people did on their own ----------
export interface FeedItem { day: number; text: string; who?: string; kind?: string }
export function feed(): FeedItem[] { return ((G.S as any).feed ||= []); }
/** Log something a staff member did without you, and keep it in the team feed for the Dashboard. */
export function teamLog(text: string, who?: Person | null, kind: '' | 'good' | 'bad' | 'big' = '', alsoLog = true) {
  if (alsoLog) log(text, kind);
  const f = feed(); f.unshift({ day: G.S.day, text, who: who?.id, kind }); if (f.length > 40) f.length = 40;
  if (who) personTally(who.id, 'acts', 1);
}
/** Per-person weekly tallies, for the Monday report. */
export function personTally(eid: string, key: string, n = 1) { const S = G.S as any, w = (S.wkp ||= {}); (w[eid] ||= {})[key] = (w[eid][key] || 0) + n; const u = (S.wt ||= {}); (u[eid] ||= {})[key] = (u[eid][key] || 0) + n; }
export const first = (e: Person) => e.name.split(' ')[0];
