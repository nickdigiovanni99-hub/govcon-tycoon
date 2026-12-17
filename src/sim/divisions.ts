// Divisions: as the portfolio grows, the game suggests splitting a big service area or customer group into a
// division with its own leader, P&L, goals and monthly report. Benefits: specialization (a CPARS lift on its
// contracts and a win bonus on bids in its area) and one accountable leader. Costs: the leader leaves billable work,
// a monthly support cost for duplicated functions, and now and then the divisions fight each other.
import { G, log, toast, money, moneyShort, modal } from './ctx';
import type { Contract, Person, Opp } from '../core/state';
import { BALANCE as B, LEVELS } from '../config/balance';
import { FUNCTIONS } from '../config/content';
import { staffByContract, titleOf, staffChanged, isCOO } from './derived';
import { post, cents } from '../core/ledger';
import { sendMail } from './reports';
import { waterfall } from './books';
import { prog, rnd, health, ptier } from './programs';
import { fireDEvent } from './devents';
import { monthIndex } from '../core/ledger';

export type AreaId = 'cyber' | 'cloud' | 'data' | 'digital' | 'advisory' | 'defense' | 'health' | 'civilian' | 'sled';
type Like = { lcats: { fn: string }[]; agency: string };
const DEF = new Set(['army', 'navy', 'usaf', 'disa', 'dhs', 'dla']), HEALTH = new Set(['va', 'cms', 'nih']);
export const AREAS: Record<AreaId, { name: string; kind: 'service' | 'customer'; match: (c: Like) => boolean }> = {
  cyber: { name: 'Cybersecurity', kind: 'service', match: c => c.lcats[0]?.fn === 'cyber' },
  cloud: { name: 'Cloud and IT operations', kind: 'service', match: c => c.lcats[0]?.fn === 'itops' },
  data: { name: 'AI and data', kind: 'service', match: c => c.lcats[0]?.fn === 'data' },
  digital: { name: 'Digital services', kind: 'service', match: c => c.lcats[0]?.fn === 'swe' },
  advisory: { name: 'Advisory and program management', kind: 'service', match: c => c.lcats[0]?.fn === 'pm' || c.lcats[0]?.fn === 'ba' },
  defense: { name: 'Defense', kind: 'customer', match: c => DEF.has(c.agency) },
  health: { name: 'Health', kind: 'customer', match: c => HEALTH.has(c.agency) },
  civilian: { name: 'Civilian agencies', kind: 'customer', match: c => !DEF.has(c.agency) && !HEALTH.has(c.agency) && c.agency !== 'sled' },
  sled: { name: 'State, local and commercial', kind: 'customer', match: c => c.agency === 'sled' },
};
export const DIV_AT = { heads: 60, annual: 3e6, share: 0.18, staff: 15, setup: 25000, support: 12000, supportShare: 0.005 };
export interface Division { id: string; area: AreaId; lead: string; d: number; goal: { rev: number; cpars: number; by: number }; hist: { m: number; rev: number; op: number; cpars: number; n: number; sup: number }[] }
export const divs = (): Division[] => { const S = G.S as any; return S.prog ? S.prog.divs : []; };
export const divById = (id: string) => divs().find(d => d.id === id) || null;
export const divName = (d: Division | null) => d ? AREAS[d.area].name : '';
export const divLead = (d: Division) => G.S.employees.find(e => e.id === d.lead) || null;

let cache = { k: '', m: new Map<string, Division>() };
/** The division a contract belongs to: the oldest division whose area covers it. */
export function divOf(c: Contract): Division | null {
  const D = divs(); if (!D.length) return null;
  const k = G.S.day + ':' + G.S.contracts.length + ':' + D.length;
  if (cache.k !== k) { cache = { k, m: new Map() }; for (const x of G.S.contracts) { const d = D.find(d => AREAS[d.area].match(x)); if (d) cache.m.set(x.id, d); } }
  return cache.m.get(c.id) || null;
}
export const divContracts = (id: string) => G.S.contracts.filter(c => divOf(c)?.id === id);
export function divStaff(id: string): Person[] { const by = staffByContract(), out = new Set<Person>(); for (const c of divContracts(id)) for (const e of by.get(c.id) || []) out.add(e); const d = divById(id), l = d && divLead(d); if (l) out.add(l); return [...out]; }

/** Revenue share and staff per area, for suggestions and the Divisions view. */
export function areaStats() {
  const S = G.S, by = staffByContract(), tot = S.contracts.reduce((a, c) => a + c.annual, 0) || 1;
  return (Object.keys(AREAS) as AreaId[]).map(a => {
    const cs = S.contracts.filter(c => AREAS[a].match(c)); let staff = 0; for (const c of cs) staff += (by.get(c.id) || []).length;
    const annual = cs.reduce((x, c) => x + c.annual, 0), has = divs().find(d => d.area === a) || null;
    return { a, name: AREAS[a].name, kind: AREAS[a].kind, n: cs.length, annual, share: annual / tot, staff, has, ready: !has && S.employees.length >= DIV_AT.heads && annual >= DIV_AT.annual && annual / tot >= DIV_AT.share && staff >= DIV_AT.staff };
  }).sort((x, y) => y.annual - x.annual);
}
export const LEAD_LEVELS = ['director', 'vp', 'svp', 'c'];
/** People who could lead a division: directors and up, or senior people of skill 7+ you would promote. */
export function leaderCandidates(): { e: Person; promote: boolean }[] {
  const taken = new Set(divs().map(d => d.lead));
  return G.S.employees.filter(e => !taken.has(e.id) && !isCOO(e) && FUNCTIONS[e.fn].bill && (LEAD_LEVELS.includes(e.level) || (['senior', 'manager'].includes(e.level) && e.skill >= 7)))
    .map(e => ({ e, promote: !LEAD_LEVELS.includes(e.level) })).sort((a, b) => (a.promote ? 1 : 0) - (b.promote ? 1 : 0) || b.e.skill - a.e.skill).slice(0, 24);
}
const ADV = () => { const S = G.S as any, coo = S.employees.find(isCOO); return coo ? 'e:' + coo.id : S.story ? 'x:Dana Whitfield|Your mentor' : 'x:Ray Okafor|Board advisor'; };

export function createDivision(area: AreaId, eid: string): string {
  const S = G.S, A = AREAS[area], e = S.employees.find(x => x.id === eid); if (!A || !e) return 'Pick a leader.';
  if (divs().some(d => d.area === area)) return 'That division already exists.';
  if (divs().some(d => d.lead === eid)) return `${e.name} already leads a division.`;
  if (!leaderCandidates().some(x => x.e.id === eid)) return 'A division needs a director or above, or a senior person of skill 7+ to promote.';
  if (S.cash < DIV_AT.setup) return `Setting up a division costs ${money(DIV_AT.setup)}.`;
  const promote = !LEAD_LEVELS.includes(e.level);
  if (promote) { e.level = 'director'; e.salary = Math.max(Math.round(e.salary * 1.15 / 1000) * 1000, LEVELS.find(l => l.id === 'director')!.min); delete e.title; e.morale = Math.min(100, e.morale + 12); }
  const wasBilling = e.assign.startsWith('c:'); e.assign = 'ops'; delete (e as any).split; staffChanged();
  post(S, { d: S.day, a: 'overhead', pl: -DIV_AT.setup, cash: -DIV_AT.setup, m: `Division setup: ${A.name} (reporting, systems, reorganization)` });
  const st = areaStats().find(x => x.a === area)!;
  const d: Division = { id: 'd' + (++prog().n).toString(36), area, lead: e.id, d: S.day, goal: { rev: Math.round(st.annual * 1.15 / 1e5) * 1e5, cpars: 4, by: S.day + 360 }, hist: [] };
  prog().divs.push(d); prog().dsug = prog().dsug.filter((s: any) => s.a !== area);
  log(`You created the ${A.name} division under ${e.name}${promote ? ', promoted to director' : ''}. ${st.n} contracts and ${st.staff} people now report through it.${wasBilling ? ` ${e.name.split(' ')[0]} leaves billable work to run it.` : ''}`, 'big');
  sendMail({ t: 'note', f: 'e:' + e.id, s: `${A.name} division: my first week`, h: Math.min(18, S.hour + 0.5), b: `Thank you for the trust. Here is the plan.\n\nThe division has ${st.n} contracts worth ${moneyShort(st.annual)} a year and ${st.staff} people. Our goals for the year: grow to ${moneyShort(d.goal.rev)} a year and keep average CPARS at ${d.goal.cpars.toFixed(1)} or better.\n\nYou will get a report from me at the start of every month with the division's P&L, ratings and the programs I am worried about.\n\n${e.name}` });
  if (!G.instant) modal(`${A.name} division`, `${e.name} now runs ${A.name}: ${st.n} contracts, ${st.staff} people, ${moneyShort(st.annual)} a year.\n\nWhat you get: a CPARS lift on every contract in the division, a few points of win chance on bids in its area, and one person accountable for its P&L with a monthly report.\n\nWhat it costs: ${money(DIV_AT.setup)} to set up, ${e.name.split(' ')[0]}'s time off billable work, and about ${money(DIV_AT.support + st.annual / 12 * DIV_AT.supportShare)} a month for duplicated support. Divisions also compete with each other for people and pursuits.`, true);
  return '';
}
export function dissolveDivision(id: string): string {
  const d = divById(id); if (!d) return 'Gone.';
  prog().divs = divs().filter(x => x !== d);
  log(`You folded the ${divName(d)} division back into the company. Its contracts report to delivery again.`, 'bad');
  return '';
}
export function setDivLead(id: string, eid: string): string {
  const d = divById(id), e = G.S.employees.find(x => x.id === eid); if (!d || !e) return 'Not found.';
  if (!leaderCandidates().some(x => x.e.id === eid)) return 'Not eligible to lead a division.';
  if (!LEAD_LEVELS.includes(e.level)) { e.level = 'director'; e.salary = Math.max(Math.round(e.salary * 1.15 / 1000) * 1000, LEVELS.find(l => l.id === 'director')!.min); delete e.title; }
  e.assign = 'ops'; delete (e as any).split; staffChanged(); d.lead = e.id;
  log(`${e.name} now leads the ${divName(d)} division.`, 'good'); return '';
}

// ---------- effects ----------
function leadLift(d: Division) { const l = divLead(d); return l ? Math.max(0.04, Math.min(0.2, 0.06 + 0.025 * (l.skill - 5))) : 0; }
export function divCparsLine(c: Contract): [string, number] | null {
  const d = divOf(c); if (!d) return null; const v = leadLift(d);
  return v ? [`${divName(d)} division oversight (${divLead(d)!.name})`, Math.round(v * 100) / 100] : null;
}
export function divWinLine(o: Opp): [string, number] | null {
  if (!divs().length) return null;
  const like = { lcats: [{ fn: o.domain }], agency: o.agency }, d = divs().find(d => AREAS[d.area].match(like)); if (!d) return null;
  const l = divLead(d); if (!l) return null;
  return [`Specialized ${divName(d)} division`, l.skill >= 7 ? 3 : 2];
}

// ---------- P&L ----------
/** A division's P&L over closed months, from the Finance waterfall rows of its contracts. */
export function divPL(id: string, months = 12) {
  const S = G.S, ms = S.months.slice(-Math.max(1, months)), ids = new Set(divContracts(id).map(c => c.id));
  const z = { rev: 0, dl: 0, fringe: 0, oh: 0, ga: 0, gm: 0, op: 0, rows: [] as any[] };
  if (!ms.length) return z;
  const wf = waterfall({ key: 'd', label: '', months: ms, first: ms[0].m, last: ms[ms.length - 1].m }, 'contract');
  for (const r of wf.rows) if (ids.has(r.key)) { z.rows.push(r); for (const k of ['rev', 'dl', 'fringe', 'oh', 'ga', 'gm', 'op'] as const) (z as any)[k] += r[k]; }
  const d = divById(id); const sup = d ? d.hist.filter(h => ms.some(m => m.m === h.m)).reduce((a, h) => a + h.sup, 0) : 0;
  return { ...z, sup, net: z.op - sup };
}
function avgCpars(cs: Contract[]) { const r = cs.filter(c => c.cpars.length); return r.length ? r.reduce((a, c) => a + c.avgCpars, 0) / r.length : 0; }

// ---------- ticks ----------
export function divisionsDaily() { /* divisions act monthly; kept for symmetry with the other program ticks */ }
export function divisionsMonthly() {
  const S = G.S, P = prog(), last = S.months[S.months.length - 1], mo = monthIndex(S.day);
  for (const d of divs()) {
    const cs = divContracts(d.id), l = divLead(d), annual = cs.reduce((a, c) => a + c.annual, 0);
    const sup = cents(DIV_AT.support + annual / 12 * DIV_AT.supportShare);
    post(S, { d: S.day, a: 'overhead', pl: -sup, cash: -sup, m: `Division support: ${divName(d)} (duplicated admin and reporting)` });
    let rev = 0, op = 0;
    if (last) { const pl = divPL(d.id, 1); rev = pl.rev; op = pl.op; }
    const cp = avgCpars(cs);
    if (last && !d.hist.some(h => h.m === last.m)) { d.hist.push({ m: last.m, rev: Math.round(rev), op: Math.round(op), cpars: Math.round(cp * 100) / 100, n: cs.length, sup }); if (d.hist.length > 24) d.hist.shift(); }
    if (!l) { if (S.day - d.d > 20) sendMail({ t: 'note', f: ADV(), s: `${divName(d)} has no leader`, h: 9.1, b: `The ${divName(d)} division lost its leader. Its contracts still cost the support overhead, but nobody is driving them. Name a new leader in Programs, Divisions, or fold the division back in.` }); continue; }
    const red = cs.filter(c => health(c) === 'red'), yel = cs.filter(c => health(c) === 'yellow');
    const lines = [
      `Last month: revenue ${money(rev)}, operating profit ${money(op)}${rev ? ` (${Math.round(op / rev * 100)}%)` : ''}, division support ${money(sup)}.`,
      `Portfolio: ${cs.length} contracts worth ${moneyShort(annual)} a year, ${divStaff(d.id).length} people. Average CPARS ${cp ? cp.toFixed(2) : 'not rated yet'}.`,
      `Goals: ${moneyShort(annual)} of ${moneyShort(d.goal.rev)} a year in annual value (${Math.round(annual / Math.max(1, d.goal.rev) * 100)}%), CPARS ${cp ? cp.toFixed(1) : '-'} against a goal of ${d.goal.cpars.toFixed(1)}. ${Math.max(0, Math.round((d.goal.by - S.day) / 30))} months left in the year.`,
      red.length ? `At risk: ${red.slice(0, 4).map(c => c.title).join('; ')}.` : yel.length ? `Watching: ${yel.slice(0, 4).map(c => c.title).join('; ')}.` : 'Every program is on track.',
    ];
    if (S.day >= d.goal.by) { const hit = annual >= d.goal.rev && cp >= d.goal.cpars; lines.push(hit ? 'We hit both goals for the year. Thank you for the backing.' : 'We missed at least one goal this year. I have a plan to close the gap.'); if (hit) l.morale = Math.min(100, l.morale + 8); else l.morale = Math.max(0, l.morale - 6); d.goal = { rev: Math.round(Math.max(annual, d.goal.rev) * 1.12 / 1e5) * 1e5, cpars: d.goal.cpars, by: S.day + 360 }; }
    sendMail({ t: 'note', f: 'e:' + l.id, s: `${divName(d)} division: monthly report`, h: 8.6, div: d.id, b: lines.join('\n\n') + `\n\n${l.name}, ${titleOf(l)}` });
  }
  // advisory prompts when an area grows big enough
  for (const st of areaStats()) {
    if (!st.ready) continue;
    const prev = P.dsug.find((s: any) => s.a === st.a); if (prev && S.day - prev.d < 360) continue;
    P.dsug = P.dsug.filter((s: any) => s.a !== st.a); P.dsug.push({ a: st.a, d: S.day, share: st.share, staff: st.staff, annual: st.annual }); (P as any).st = (P as any).st || {}; (P as any).st.dsug = ((P as any).st.dsug || 0) + 1;
    sendMail({ t: 'note', f: ADV(), s: `Consider a ${st.name} division`, h: 9.3, b: `Your ${st.name.toLowerCase()} ${st.kind === 'service' ? 'work' : 'business'} has grown large: ${st.n} contracts worth ${moneyShort(st.annual)} a year (${Math.round(st.share * 100)}% of the company) and ${st.staff} people. Consider a ${st.name} division.\n\nBenefits: a leader with their own P&L and goals, a CPARS lift on every contract in it from closer oversight, and a few points of win chance on bids in that area.\n\nCosts: ${money(DIV_AT.setup)} to set up, the leader's time off billable work, about ${money(DIV_AT.support + st.annual / 12 * DIV_AT.supportShare)} a month for duplicated support, and some internal competition with other divisions.\n\nYou can set it up in Programs, Divisions.` });
    log(`Your advisor suggests a ${st.name} division (Programs, Divisions).`);
    break; // one suggestion a month at most
  }
  // internal competition
  const D = divs().filter(d => divLead(d) && divContracts(d.id).length);
  if (D.length >= 2 && rnd('riv' + mo) < 0.05) { const a = D[Math.floor(rnd('riva' + mo) * D.length)], b = D.filter(x => x !== a)[Math.floor(rnd('rivb' + mo) * (D.length - 1))]; const c = divContracts(a.id)[0]; if (c) fireDEvent(c, 'rivalry', { a: a.id, b: b.id }); }
}
export const divSuggestions = () => (prog().dsug as any[]).filter(s => !divs().some(d => d.area === s.a));

