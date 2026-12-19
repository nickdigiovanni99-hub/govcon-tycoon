import { hybridShare, workMorale, workPolicy, WORK } from './culture';
import { aspirationMorale } from './bio';
import { tzMorale, tzOf } from './presence';
import { politicsMorale, traitOf } from './politics';
import { hrMorale, moraleWork } from './engagement';
import { fringeRate } from './benefits';
import { clrFit } from './clearance';
import { execOutMult, execMorale } from './execs';
import { appBoost, softwareMonthly } from './apps';
import { rapportMorale } from './hosting';
import { dressMorale } from './culture';
import { hasCap } from './capabilities';
import { loanPayments } from './loans';
import { hasAmenity, amenityList } from './amenities';
import { hasPerk } from './perks';
import { G } from './ctx';
import { officeStats, seatMorale } from './rooms';
import { hoursOutputMult, hoursMorale } from './schedule';
import { BALANCE as B, LEVELS, OFFICES } from '../config/balance';
import { defaultTitle } from '../config/positions';
import { FUNCTIONS, ADJACENT, type WsId, type FnId } from '../config/content';
import type { Contract, Person } from '../core/state';
import { Breakdown } from '../core/modifiers';
import { teamStat, tidyMorale, tidyOutput, upkeepDiscount } from './roles';
import { itMorale } from './itops';

export const levelOf = (id: string) => LEVELS.find(l => l.id === id)!;
export const office = () => OFFICES.find(o => o.id === G.S.office)!;
/** Branch offices in other cities: city id -> lease. */
export const branchList = (): { city: string; seats: number; rent: number; opened: number }[] => Object.entries((G.S as any).branches || {}).map(([city, b]: any) => ({ city, ...b }));
export const branchSeats = () => branchList().reduce((a, b) => a + b.seats, 0);
export const branchRent = () => branchList().reduce((a, b) => a + b.rent, 0);
export const totalSeats = () => office().seats + branchSeats();
// ---------- the lead's personality ----------
/** How a team lead's trait (politics.ts; set monthly by growth.ts updateSpans) feels to the people under them, as a morale line in derived.ts. */
export const BOSS: Record<string, [string, number]> = { mentor: ['Lead who invests in the team', 2], teamPlayer: ['Easygoing team lead', 1], hothead: ['Hotheaded team lead', -2.5], perfectionist: ['Exacting team lead', -1] };

export function ttm() { return G.S.months.slice(-12).reduce((a, m) => a + (m.pl.revenue || 0), 0); }
export function pastPerfCount() { const S = G.S; return S.pastPerf.filter(p => !p.bad).length + S.contracts.filter(c => c.monthsDone >= 3 && c.avgCpars >= 3).length; }
export function hasCert(c: string) {
  const p = G.S.player;
  if (!p.certs.includes(c)) return false;
  if (c === '8(a)' && p.eightAEnds && G.S.day > p.eightAEnds) return false;
  return true;
}
/** Average annual revenue over the last three years (or since founding): what the SBA size standard looks at. */
export function sizeReceipts() { const m = G.S.months.slice(-36); if (!m.length) return 0; return m.reduce((a, x) => a + (x.pl.revenue || 0), 0) / Math.max(1, m.length / 12); }
export function isSmall() { return sizeReceipts() < (B as any).size.standard; }
/**
 * Change reputation. Gains shrink as reputation climbs (it takes years of good work to be a known name),
 * losses land in full.
 */
export function addRep(d: number) {
  const S = G.S, R = B.rep;
  if (d > 0) d *= Math.max(R.minGain, Math.min(1, (100 - S.rep) / (100 - R.softFrom)));
  S.rep = Math.max(0, Math.min(100, S.rep + d));
}
/** Overhead multiplier for big companies: more layers, more process. */
export function bureaucracy() { const n = G.S.employees.length, Z = (B as any).size; return n > Z.bureaucracyFrom ? 1 + Z.bureaucracyPerDoubling * Math.log2(n / Z.bureaucracyFrom) : 1; }
export function eligibleSetAside(sa: string) {
  if (['SDVOSB', 'WOSB', 'EDWOSB', 'HUBZone', '8(a)', 'SB'].includes(sa) && !isSmall()) return false;
  if (['SDVOSB', 'WOSB', 'EDWOSB', 'HUBZone', '8(a)'].includes(sa)) return hasCert(sa);
  return true;
}
/** Extra max energy from fitness points, read off the curve in balance.ts. */
export function fitnessBonus(f: number) {
  const c = B.energy.curve;
  for (let i = 1; i < c.length; i++) if (f <= c[i][0]) { const [x0, y0] = c[i - 1], [x1, y1] = c[i]; return Math.round(y0 + (y1 - y0) * (f - x0) / (x1 - x0)); }
  return c[c.length - 1][1];
}
export function baseEnergy() { return G.S.player.bg === 'grad' ? B.energy.grad : B.energy.base; }
export function nextEnergyTier(f: number) { const c = B.energy.curve; const n = c.find(p => p[0] > f); return n ? { at: n[0], energy: baseEnergy() + n[1] } : null; }
export function personOutput(e: Person) { const mt = (e as any).mtees; return levelOf(e.level).out * (0.6 + e.skill * 0.08) * execOutMult(e) * (mt ? 1 - 0.04 * mt : 1); } // mentors give up a little time (growth.ts)
/** A person's second competency: seeded from their id (about half have one), or set by cross-training. */
export function altOf(e: Person): FnId | null {
  const x = e as any; if (x.alt !== undefined) return x.alt;
  let h = 11; for (const c of e.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const adj = ADJACENT[e.fn] || [];
  return (x.alt = h % 100 < 50 && adj.length ? adj[(h >>> 8) % adj.length] : null);
}
/** How much of a full person they count for when doing work in function fn. */
export function fnCredit(e: Person, fn: FnId) { return e.fn === fn ? 1 : altOf(e) === fn ? B.delivery.altFunctionCredit : B.delivery.offFunctionCredit; }
const wsFnCredit = (e: Person, ws: WsId) => FUNCTIONS[e.fn].ws === ws ? 1 : (() => { const a = altOf(e); return a && FUNCTIONS[a].ws === ws ? B.delivery.altFunctionCredit : 0.6; })();
/** Focus: one area = full effort; spreading someone over 2 or 3 areas gives each a smaller share (total effort rises a little). */
export const FOCUS = [1, 0.6, 0.45];
export const OPS_WS: WsId[] = ['contracts', 'finance', 'hr', 'recruit', 'ops'];
export function areasOf(e: Person): string[] { const x = e as any; return x.areas?.length && e.assign !== 'bench' && !e.assign.startsWith('c:') ? [e.assign, ...x.areas] : [e.assign]; }
export function focusShare(e: Person) { return FOCUS[areasOf(e).length - 1] || 0.45; }
/** A COO runs operations: half of a full person in every operations area, on top of their own seat. */
export function isCOO(e: Person) { return e.level === 'c' && (e.fn === 'pm' || /operating/i.test(String((e as any).title || ''))); }
/** Working in the office: collaboration and focus from the build-out lift output. Hybrid gets half. */
export function inOfficeMult(e: Person) {
  if (e.mode === 'remote') return 1 + appBoost('del.remote');
  const o = officeStats(), k = e.mode === 'onsite' ? 1 : hybridShare();
  return (1 + k * (o.collabPct + o.focusPct) / 100) * (1 + k * (tidyOutput() - 1)) * (1 + k * teamTogether(e));
}
/** Teammates who share an area and come in together work faster: +2% per in-office teammate, up to +10%. */
let ttKey = '', ttMap = new Map<string, number>();
export function teamTogether(e: Person) {
  const S = G.S; if (S.office === 'home' || e.mode === 'remote') return 0;
  const k = `${S.day}|${S.employees.length}|${staffVer}|${S.office}`;
  if (k !== ttKey) { ttKey = k; ttMap = new Map(); for (const x of S.employees) if (x.mode !== 'remote' && x.assign !== 'bench') ttMap.set(x.assign, (ttMap.get(x.assign) || 0) + (x.mode === 'onsite' ? 1 : hybridShare())); }
  const n = (ttMap.get(e.assign) || 0) - (e.mode === 'onsite' ? 1 : hybridShare());
  return Math.min(0.10, 0.02 * Math.max(0, n));
}
export function wsShare(e: Person, ws: WsId) {
  if ((e as any).pre) return 0; // hired, not started (src/sim/lifecycle.ts)
  let v = areasOf(e).includes(ws) ? personOutput(e) * wsFnCredit(e, ws) * focusShare(e) * inOfficeMult(e) * hoursOutputMult() * ((e as any).mtD === G.S.day ? Math.max(0.4, 1 - ((e as any).mtH || 0) / 8) : 1) * ((e as any).pu >= G.S.day ? 1.05 : 1) : 0;
  if (isCOO(e) && !e.assign.startsWith('c:') && OPS_WS.includes(ws) && e.assign !== ws) v += personOutput(e) * 0.5;
  return v;
}
export function wsCount(ws: WsId) { let a = 0; for (const e of G.S.employees) a += wsShare(e, ws); return a; }
export function wsPeople(ws: WsId) { return G.S.employees.filter(e => wsShare(e, ws) > 0); }
export function seatsUsed() { return G.S.employees.filter(e => e.mode !== 'remote').length; }
export function creditLimit() { return (B.finance.creditBase + G.S.ar * B.finance.creditAr + ttm() * B.finance.creditTtm) * (hasPerk('banker') ? 1.25 : 1) * (hasCap('treasury') ? 1.15 : 1); }
export function capacity() { return B.win.capacityBase + ttm() * B.win.capacityTtm + G.S.employees.length * B.win.capacityPerHead; }
export function overheadSavings() {
  const f = B.finance;
  return appBoost('fin.indirect') + (hasCap('erp') ? 0.05 : 0) + (hasCap('shared') ? 0.05 : 0) + Math.min(f.financeWsMax + (G.S.player.bg === 'finance' ? f.financePerk : 0), teamStat('f.indirect') * f.financeWsDiscount + (G.S.player.bg === 'finance' ? f.financePerk : 0));
}
export function titleOf(e: Person) {
  if (e.title) return e.title;
  const dt = defaultTitle(e.fn, e.level); if (dt) return dt;
  const F = FUNCTIONS[e.fn];
  switch (e.level) {
    case 'c': return F.c;
    case 'svp': return 'SVP, ' + F.name;
    case 'director': return 'Director of ' + F.name;
    case 'manager': return F.name + ' Manager';
    case 'senior': return 'Senior ' + F.noun;
    case 'junior': return 'Junior ' + F.noun;
    case 'intern': return F.noun + ' Intern';
    default: return F.noun;
  }
}
/** Bump whenever someone's assignment changes so the staff index is rebuilt. */
let staffVer = 0, staffKey = '', staffMap: Map<string, Person[]> | null = null, staffArr: Person[] | null = null;
export function staffChanged() { staffVer++; }
export const staffVersion = () => staffVer;
function staffIndex() { const S = G.S, k = `${S.day}|${S.employees.length}|${staffVer}`; if (k !== staffKey || !staffMap || staffArr !== S.employees) { staffMap = staffByContract(); staffKey = k; staffArr = S.employees; } return staffMap; }
/** Staff grouped by contract, for callers that check many contracts in one go. */
export function staffByContract() { const m = new Map<string, Person[]>(); const put = (k: string, e: Person) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(e); }; for (const e of G.S.employees) if (e.assign.startsWith('c:')) { put(e.assign.slice(2), e); const sp = (e as any).split; if (sp) put(sp, e); } return m; }
/** Share of a person's time on a contract: half each when split across two. */
export const timeShare = (e: Person) => { const x = e as any; return x.plv && x.plv >= G.S.day ? 0 : x.split && e.assign.startsWith('c:') ? 0.5 : 1; }; // parental leave (benefits.ts) takes the person off the seat
export function coverage(c: Contract, byC?: Map<string, Person[]>) {
  const S = G.S, D = B.delivery;
  const req = c.lcats.reduce((a, l) => a + l.n, 0);
  const fns = c.lcats.map(l => l.fn);
  let have = c.selfDays / D.fteDays;
  let skill = c.selfDays ? (S.player.skills.tech + S.player.skills.lead) / 2 * have : 0, w = have;
  const staff = (byC || staffIndex()).get(c.id) || [];
  const pods = hasAmenity('pods');
  for (const e of staff) { if ((e as any).pre) continue; const mw = moraleWork(e), m = inOfficeMult(e), f = clrFit(e, c) * timeShare(e) * (0.5 + mw / 2) * (pods && e.mode !== 'remote' ? 1.05 : 1) * (e.level === 'intern' ? D.internCredit : 1) * Math.max(...fns.map(fn => fnCredit(e, fn))) * (1 + (m - 1) * 0.5); have += f; skill += Math.min(10, e.skill * m) * mw * f; w += f; }
  return { req, have, cov: Math.min(1, have / req), skill: w ? skill / w : 0, staff };
}
export function burn() {
  const S = G.S, P = B.people;
  return S.employees.reduce((a, e) => a + e.salary / 12, 0) * (1 + fringeRate()) + office().rent + branchRent() + loanPayments() + amenityList().reduce((a, x) => a + x.upkeep, 0) * (1 - upkeepDiscount()) + B.finance.baseMonthlyOverhead + S.employees.length * P.otherOverheadPerHead * bureaucracy() * (1 - overheadSavings()) + (S.months[S.months.length - 1]?.pl.revenue || 0) * B.finance.gaRevenueShare * bureaucracy() + softwareMonthly();
}
export function monthlyBilling() { return G.S.contracts.reduce((a, c) => a + c.annual / 12 * coverage(c).cov, 0); }
/** HR's lift on morale. One full HR person per 50 staff gives the base lift (moraleHr); more HR helps less and less,
 *  up to +12. Before v0.19.14 this grew without limit, so big HR teams pinned everyone at 100. */
export function hrMoraleLine(hr: number, heads: number) { if (hr <= 0) return 0; const r = hr / Math.max(1, heads / 50); return Math.round(12 * (1 - Math.exp(-r * B.people.moraleHr / 12 * 1.3)) * 10) / 10; }
export function moraleTarget(e: Person, ctx?: { hr: number; ops: number }) {
  const S = G.S, P = B.people, hr = ctx ? ctx.hr : teamStat('h.morale'), ops = ctx ? ctx.ops : wsCount('ops');
  const b = new Breakdown('Morale target').add('Baseline', P.moraleBase).add('HR team', hrMoraleLine(hr, S.employees.length));
  if (hasPerk('mentor')) b.add('Your leadership (Mentor perk)', 4);
  { const x = e as any; if (x.mentor) b.add('Has a mentor', 2); if (x.mtees) b.add(`Mentoring ${x.mtees === 1 ? 'a colleague' : 'two colleagues'}`, 1 + x.mtees * 0.5); }
  { const bt = (e as any).boss && BOSS[(e as any).boss]; if (bt) b.add(bt[0], bt[1]); }
  { const sp = (e as any).span; if (sp) b.add(sp > 0 ? 'Good manager with time for the team' : sp < -2 ? 'Team lead has far too many people' : 'Team lead stretched thin', sp); }
  { const ps = (e as any).passed; if (ps) b.add(ps > 1 ? 'Passed over for promotion (8+ months)' : 'Waiting on a promotion (4+ months)', ps > 1 ? -4 : -2); }
  { const dm = dressMorale(); if (dm) b.add('Dress code', dm); }
  for (const [l, v] of politicsMorale(e)) b.add(l, v);
  { const rm = rapportMorale(e); if (rm) b.add(rm[0], rm[1]); }
  { const xm = execMorale(e); if (xm) b.add(xm[0], xm[1]); } // the executives above them (src/sim/execs.ts)
  if (traitOf(e) === 'mentor') b.add('Mentor: enjoys helping others', 2);
  { const am = aspirationMorale(e); if (am) b.add(am[0], am[1]); }
  for (const [l, v] of hoursMorale()) b.add(l, v);
  if (e.mode !== 'remote') { const sm = seatMorale(e.id); if (sm) b.add(sm[0], sm[1]); }
  if (S.office === 'floor' || S.office === 'hq') b.add('Nice office', P.moraleBigOffice);
  if (S.office === 'penthouse') b.add('Penthouse views', P.moraleBigOffice * 1.6);
  if (e.mode !== 'remote') { const o = officeStats(); if (o.morale) b.add('Office build-out', Math.round(o.morale * 10) / 10); if (o.desks && onsiteCount() > o.desks + Object.values((G.S as any).branches || {}).reduce((a: number, x: any) => a + (x.seats || 0), 0)) b.add('Hot-desking: not enough desks', -4); }
  if (e.mode !== 'remote') { const tm = tidyMorale(); if (tm) b.add(tm[0], tm[1]); }
  if (e.mode !== 'remote') { if (hasAmenity('coffee')) b.add('Espresso bar', 2); if (hasAmenity('lounge')) b.add('Break room and lounge', 3); if (hasAmenity('gym')) b.add('Fitness center', 3); }
  if (hasAmenity('train')) b.add('Training classroom', 1);
  if (hasCap('career')) b.add('Career ladders', 3);
  { const it = itMorale(); if (it) b.add(it[0], it[1]); }
  if (S.employees.length > 25 && ops < S.employees.length / 40) b.add('No operations support', P.moraleNoOps);
  if (e.assign === 'bench') b.add('Sitting on the bench', P.moraleBench);
  if (e.mode === 'remote' && e.wantsMode === 'onsite') b.add('Wants to be in the office', P.moraleWrongMode);
  if (e.wantsMode !== 'any' && e.wantsMode !== e.mode && !(e.mode === 'remote' && e.wantsMode === 'onsite')) b.add('Not their preferred work mode', -4);
  { const wm = workMorale(e.wantsMode || 'any', e.mode); if (wm) b.add(`Work policy: ${WORK[workPolicy()].name.toLowerCase()}`, wm); }
  { const tz = tzMorale(e); if (tz) b.add(`Works Eastern hours from ${tzOf(e).name} time`, tz); }
  for (const [l, v] of hrMorale(e)) b.add(l, v); // benefits, pay, programs and incidents (src/sim/engagement.ts)
  return b;
}

export function onsiteCount() { return G.S.employees.filter(e => e.mode === 'onsite' || e.mode === 'hybrid').length; }
