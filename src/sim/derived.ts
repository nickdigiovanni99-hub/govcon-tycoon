import { G } from './ctx';
import { BALANCE as B, LEVELS, OFFICES } from '../config/balance';
import { FUNCTIONS, type WsId } from '../config/content';
import type { Contract, Person } from '../core/state';
import { Breakdown } from '../core/modifiers';

export const levelOf = (id: string) => LEVELS.find(l => l.id === id)!;
export const office = () => OFFICES.find(o => o.id === G.S.office)!;
/** Branch offices in other cities: city id -> lease. */
export const branchList = (): { city: string; seats: number; rent: number; opened: number }[] => Object.entries((G.S as any).branches || {}).map(([city, b]: any) => ({ city, ...b }));
export const branchSeats = () => branchList().reduce((a, b) => a + b.seats, 0);
export const branchRent = () => branchList().reduce((a, b) => a + b.rent, 0);
export const totalSeats = () => office().seats + branchSeats();
export function ttm() { return G.S.months.slice(-12).reduce((a, m) => a + (m.pl.revenue || 0), 0); }
export function pastPerfCount() { const S = G.S; return S.pastPerf.filter(p => !p.bad).length + S.contracts.filter(c => c.monthsDone >= 3 && c.avgCpars >= 3).length; }
export function hasCert(c: string) {
  const p = G.S.player;
  if (!p.certs.includes(c)) return false;
  if (c === '8(a)' && p.eightAEnds && G.S.day > p.eightAEnds) return false;
  return true;
}
export function eligibleSetAside(sa: string) {
  if (['SDVOSB', 'WOSB', 'HUBZone', '8(a)'].includes(sa)) return hasCert(sa);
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
export function personOutput(e: Person) { return levelOf(e.level).out * (0.6 + e.skill * 0.08); }
export function wsCount(ws: WsId) { return G.S.employees.filter(e => e.assign === ws).reduce((a, e) => a + personOutput(e), 0); }
export function seatsUsed() { return G.S.employees.filter(e => e.mode !== 'remote').length; }
export function creditLimit() { return B.finance.creditBase + G.S.ar * B.finance.creditAr + ttm() * B.finance.creditTtm; }
export function capacity() { return B.win.capacityBase + ttm() * B.win.capacityTtm + G.S.employees.length * B.win.capacityPerHead; }
export function overheadSavings() {
  const f = B.finance;
  return Math.min(f.financeWsMax + (G.S.player.bg === 'finance' ? f.financePerk : 0), wsCount('finance') * f.financeWsDiscount + (G.S.player.bg === 'finance' ? f.financePerk : 0));
}
export function titleOf(e: Person) {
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
export function coverage(c: Contract) {
  const S = G.S, D = B.delivery;
  const req = c.lcats.reduce((a, l) => a + l.n, 0);
  const fns = c.lcats.map(l => l.fn);
  let have = c.selfDays / D.fteDays;
  let skill = c.selfDays ? (S.player.skills.tech + S.player.skills.lead) / 2 * have : 0, w = have;
  const staff = S.employees.filter(e => e.assign === 'c:' + c.id);
  for (const e of staff) { const f = (e.level === 'intern' ? D.internCredit : 1) * (fns.includes(e.fn) ? 1 : D.offFunctionCredit); have += f; skill += e.skill * f; w += f; }
  return { req, have, cov: Math.min(1, have / req), skill: w ? skill / w : 0, staff };
}
export function burn() {
  const S = G.S, P = B.people;
  return S.employees.reduce((a, e) => a + e.salary / 12, 0) * (1 + P.fringe) + office().rent + branchRent() + B.finance.baseMonthlyOverhead + S.employees.length * P.otherOverheadPerHead * (1 - overheadSavings());
}
export function monthlyBilling() { return G.S.contracts.reduce((a, c) => a + c.annual / 12 * coverage(c).cov, 0); }
export function moraleTarget(e: Person) {
  const S = G.S, P = B.people;
  const b = new Breakdown('Morale target').add('Baseline', P.moraleBase).add('HR team', wsCount('hr') * P.moraleHr);
  if (S.office === 'floor' || S.office === 'hq') b.add('Nice office', P.moraleBigOffice);
  if (S.employees.length > 25 && wsCount('ops') < S.employees.length / 40) b.add('No operations support', P.moraleNoOps);
  if (e.assign === 'bench') b.add('Sitting on the bench', P.moraleBench);
  if (e.mode === 'remote' && e.wantsMode === 'onsite') b.add('Wants to be in the office', P.moraleWrongMode);
  if (e.wantsMode !== 'any' && e.wantsMode !== e.mode && !(e.mode === 'remote' && e.wantsMode === 'onsite')) b.add('Not their preferred work mode', -4);
  return b;
}
