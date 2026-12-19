// GovCon Tycoon: compensation. Pay type per position (salaried or hourly, exempt or non-exempt), overtime on
// long office days (schedule.ts), the market benchmark per title (levels and function multipliers, as in
// people.ts marketPay), raises and market adjustments.
// finance.ts multiplies each day's pay by payMult(e); engagement.ts reads payMorale and payFlight.
import { G, log, money } from './ctx';
import { BALANCE as B, FN_PAY_MULT, LEVELS } from '../config/balance';
import { execPayFactor } from './execs';
import { defaultTitle } from '../config/positions';
import { hoursLen } from './schedule';
import { post } from '../core/ledger';
import type { Person } from '../core/state';

export interface PayType { h: boolean; x: boolean } // hourly; exempt from overtime
export interface CompState { v: number; types: Record<string, PayType>; dol?: number; raises?: { d: number; eid: string; name: string; from: number; to: number; why: string }[]; claims?: { d: number; amt: number; title: string }[] }
export function comp(): CompState { const S = G.S as any; return (S.comp ||= { v: 1, types: {}, raises: [], claims: [] }); }

/** Roles the overtime rules treat as non-exempt by their duties: front desk, office support, help desk, interns. */
const NONEX_TITLES = /receptionist|front desk|office assistant|administrative assistant|mailroom|facilities assistant|office services assistant|help desk|service desk|desktop support|support associate|noc technician|intern/i;
export function titleKey(e: Pick<Person, 'fn' | 'level' | 'title'>) { return e.title || defaultTitle(e.fn, e.level) || `${e.fn}:${e.level}`; }
/** What the duties test says: these titles cannot be exempt, whatever you call them. */
export function mustBeNonExempt(e: Pick<Person, 'fn' | 'level' | 'title'>) { return e.level === 'intern' || NONEX_TITLES.test(titleKey(e)); }
/** What usually fits: hourly for front desk, help desk, office support and junior lower-rate delivery staff; salary for the rest. */
export function suggestType(e: Pick<Person, 'fn' | 'level' | 'title'>): PayType {
  if (mustBeNonExempt(e)) return { h: true, x: false };
  if (e.level === 'junior' && ['admin', 'itops', 'ba'].includes(e.fn)) return { h: true, x: false };
  return { h: false, x: true };
}
/** The pay type for a person's position. Positions nobody set stay salaried and exempt (how pay worked before). */
export function payType(e: Pick<Person, 'fn' | 'level' | 'title'>): PayType { return comp().types[titleKey(e)] || { h: false, x: true }; }
export function setPayType(title: string, t: Partial<PayType>): string {
  const C = comp(), cur = C.types[title] || { h: false, x: true }, nx = { ...cur, ...t };
  if (nx.h) nx.x = false; // hourly is always non-exempt
  C.types[title] = nx; ver++;
  log(`${title}: now ${nx.h ? 'hourly' : 'salaried'}, ${nx.x ? 'exempt' : 'non-exempt (overtime paid)'}.`);
  return '';
}
let ver = 1;
/** Overtime hours a week for non-exempt staff: anything past 8 a day on the office schedule, five days a week. */
export function otHours() { return Math.max(0, (hoursLen() - 8) * 5); }
/** Today's pay as a multiple of base salary: overtime at time and a half for non-exempt; hourly staff paid for the hours the office runs. */
export function payMult(e: Person) {
  const t = payType(e); if (t.x && !t.h) return 1;
  const L = hoursLen();
  if (L > 8) return (40 + 1.5 * (L - 8) * 5) / 40;
  return t.h ? Math.max(0.5, L / 8) : 1;
}
/** Market midpoint for a title (same as people.ts marketPay). */
export function marketMid(fn: Person['fn'], level: string, clearance: string) {
  const L = LEVELS.find(l => l.id === level); if (!L) return 100000;
  return Math.round((L.min + L.max) / 2 * FN_PAY_MULT[fn] * execPayFactor(level) * (B.people.clearancePremium[clearance] || 1) / 1000) * 1000;
}
const execFactor = (lv: string) => execPayFactor(lv);
/** The market band for a title: 10th to 90th percentile around the midpoint. */
export function marketBand(fn: Person['fn'], level: string, clearance: string) {
  const L = LEVELS.find(l => l.id === level)!, m = FN_PAY_MULT[fn] * execFactor(level) * (B.people.clearancePremium[clearance] || 1);
  const mid = marketMid(fn, level, clearance), lo = Math.min(L.min * m, mid * 0.88), hi = Math.max(L.max * m, mid * 1.12);
  return { lo: Math.round(lo / 1000) * 1000, mid, hi: Math.round(hi / 1000) * 1000 };
}
/** Pay against the market midpoint (compa-ratio). 1.00 is market. */
export function compa(e: Person) { if ((e as any).cof) return 1; return e.salary / Math.max(1, marketMid(e.fn, e.level, e.clearance)); }
/** Morale from pay: under about 88% of market hurts, well over market helps a little. */
export function payMorale(e: Person): number {
  const c = compa(e);
  if (c < 0.88) return Math.max(-10, Math.round((c - 0.88) * 50 * 10) / 10);
  if (c > 1.08) return Math.min(4, Math.round((c - 1.08) * 30 * 10) / 10);
  return 0;
}
/** Flight risk from pay: recruiters call people paid under market. */
export function payFlight(e: Person) { const c = compa(e); return c < 0.92 ? 1 + Math.min(1.2, (0.92 - c) * 4) : c > 1.1 ? 0.9 : 1; }
/** Hourly pay for senior people reads as a demotion; overtime for non-exempt people on long days softens the hours. */
export function typeMorale(e: Person): [string, number] | null {
  const t = payType(e), L = hoursLen();
  if (t.h && ['senior', 'manager', 'director', 'vp', 'svp', 'c'].includes(e.level)) return ['Hourly pay for a senior role', -3];
  if (!t.x && L > 9) return ['Paid overtime for long days', Math.round((L - 9) * 1.5 * 10) / 10];
  if (t.h && L < 8) return ['Short days cut hourly pay', -Math.round((8 - L) * 2)];
  return null;
}
/** Offer acceptance for a requisition: hourly offers put off senior candidates. */
export function typeAccept(r: { fn: Person['fn']; level: string; title?: string }) { const t = payType(r as any); return t.h && !['intern', 'junior', 'mid'].includes(r.level) ? -0.15 : 0; }

// ---------- raises ----------
export function giveRaise(eid: string, pct: number, why = 'Raise', quiet = false): string {
  const S = G.S, e = S.employees.find(x => x.id === eid); if (!e) return 'Gone.';
  if ((e as any).cof) return 'Co-founder pay is set in the Co-founders app.';
  const to = pct > 0 ? Math.round(e.salary * (1 + pct) / 1000) * 1000 : Math.max(e.salary, Math.round(marketMid(e.fn, e.level, e.clearance) / 1000) * 1000);
  if (to <= e.salary) return `${e.name} is already at or above market.`;
  recordRaise(e, to, why);
  e.morale = Math.min(100, e.morale + Math.min(10, 2 + (to / e.salary - 1) * 80));
  if (!quiet) log(`${why}: ${e.name} now earns ${money(to)}.`, 'good');
  return '';
}
function recordRaise(e: Person, to: number, why: string) { const C = comp(); (C.raises ||= []).unshift({ d: G.S.day, eid: e.id, name: e.name, from: e.salary, to, why }); if (C.raises.length > 40) C.raises.length = 40; e.salary = to; }
/** Bring everyone under a threshold up to it (default 95% of market). Returns the people and the annual cost. */
export function adjustPlan(min = 0.95) {
  const out: { e: Person; to: number }[] = [];
  for (const e of G.S.employees) { if ((e as any).cof || (e as any).pre) continue; const m = marketMid(e.fn, e.level, e.clearance); if (e.salary < m * min) out.push({ e, to: Math.round(m * min / 1000) * 1000 }); }
  return { list: out, cost: out.reduce((a, x) => a + x.to - x.e.salary, 0) };
}
export function marketAdjust(min = 0.95): string {
  const p = adjustPlan(min); if (!p.list.length) return 'Nobody is under that line.';
  for (const x of p.list) { recordRaise(x.e, x.to, 'Market adjustment'); x.e.morale = Math.min(100, x.e.morale + 5); }
  log(`Market adjustment: ${p.list.length} ${p.list.length === 1 ? 'person' : 'people'} raised to ${Math.round(min * 100)}% of market, ${money(p.cost)} a year.`, 'good');
  return '';
}
/** Monthly: staff misclassified as exempt who work long days can file a wage claim. */
export function monthlyComp() {
  const S = G.S, C = comp(), L = hoursLen(); if (L <= 8) return;
  const bad = S.employees.filter(e => !(e as any).pre && payType(e).x && mustBeNonExempt(e)); if (!bad.length) return;
  if (!G.rng.chance(Math.min(0.5, bad.length * 0.02 * (L - 8)))) return;
  const e = G.rng.pick(bad), weeks = 52, amt = Math.round(e.salary / 2080 * 1.5 * otHours() * weeks * 2); // two years back pay, doubled
  post(S, { d: S.day, a: 'ga', pl: -amt, cash: -amt, m: `Wage claim settlement: ${titleKey(e)}` });
  (C.claims ||= []).unshift({ d: S.day, amt, title: titleKey(e) });
  log(`${e.name} filed a wage claim: as a ${titleKey(e)} they should have been paid overtime for ${L}-hour days. You settled for ${money(amt)}. Make the position non-exempt in HR, Compensation.`, 'bad');
}
export const compVersion = () => ver;
