// Finance staff: who is on the finance team, which reports and tools each one unlocks, and how they cut error risk.
// Keyed off function and title (config/positions.ts, config/roles.ts), so new finance titles slot in by name.
import { G } from './ctx';
import type { Person } from '../core/state';
import { roleOf } from './roles';
import { titleOf } from './derived';
import { vendorOn } from './backoffice';
import { appBoost } from './apps';

export type FinKey = 'acct' | 'bill' | 'analyst' | 'fpa' | 'cost' | 'controller' | 'cfo' | 'pricing';
export const FIN_ROLES: Record<FinKey, { name: string; titles: string; does: string }> = {
  acct: { name: 'Accountant', titles: 'Staff Accountant, Accountant, Senior Accountant, Revenue Accountant', does: 'Closes the books monthly. Unlocks the cash flow statement and quarterly and annual views. Halves the chance of invoice errors.' },
  bill: { name: 'Billing and AP', titles: 'Billing Specialist, Project Accountant, Timekeeping Analyst, Accounts Payable Specialist, Payroll Specialist', does: 'Runs the invoice cycle. Unlocks receivables aging. Invoices go out on time and are rarely rejected.' },
  analyst: { name: 'Financial analyst', titles: 'Financial Analyst, Senior Financial Analyst', does: 'Unlocks scenario modeling (win rate and hiring sliders) and sensitivity tables.' },
  fpa: { name: 'FP&A lead', titles: 'FP&A Manager, Director of Finance', does: 'Sets an annual plan each fiscal year and unlocks variance analysis, plan against actual. Forecasts next year\'s provisional rates from the run rate instead of last year.' },
  cost: { name: 'Cost accountant', titles: 'Cost Accountant, Indirect Rates Analyst', does: 'Unlocks indirect rate pools and the headcount what-if. Fewer cost-plus billing errors.' },
  controller: { name: 'Controller', titles: 'Accounting Manager, Assistant Controller, Controller', does: 'Owns audits: audit readiness, incurred cost submissions and corrective actions. Cuts every finance error risk by a third.' },
  cfo: { name: 'CFO', titles: 'VP of Finance, Chief Financial Officer', does: 'Unlocks investor term sheets, negotiates a cheaper credit line, and sees every report.' },
  pricing: { name: 'Contracts finance', titles: 'Pricing Analyst, Senior Pricing Analyst, Pricing Manager, Cost Volume Analyst', does: 'Unlocks the labor category pricing tool with competitor rate comparison.' },
};
const TITLE: [FinKey, RegExp][] = [
  ['cfo', /^(VP of Finance|Chief Financial Officer)$/], ['controller', /Controller|Accounting Manager/], ['fpa', /FP&A|Director of Finance/],
  ['cost', /Cost Accountant|Indirect Rates/], ['analyst', /Financial Analyst/], ['bill', /Billing|Project Accountant|Timekeeping|Accounts Payable|Payroll/],
  ['acct', /Accountant|Accounting Intern/], ['pricing', /Pricing|Cost Volume/],
];
function keyOf(e: Person): FinKey | null {
  const t = titleOf(e);
  for (const [k, re] of TITLE) if (re.test(t)) return k === 'pricing' && e.fn !== 'contracts' && e.fn !== 'prop' && e.fn !== 'bd' ? null : k;
  if (e.fn !== 'fin') return null;
  const r = roleOf(e).id;
  return r === 'f.lead' ? (['vp', 'c'].includes(e.level) ? 'cfo' : 'controller') : r === 'f.fpa' ? 'analyst' : r === 'f.cost' ? 'cost' : r === 'f.bill' ? 'bill' : 'acct';
}
let cache = { day: -1, n: -1, by: {} as Record<FinKey, Person[]> };
/** Finance people by what they unlock. Cached per day. */
export function finTeam(): Record<FinKey, Person[]> {
  const S = G.S; if (cache.day === S.day && cache.n === S.employees.length) return cache.by;
  const by = { acct: [], bill: [], analyst: [], fpa: [], cost: [], controller: [], cfo: [], pricing: [] } as Record<FinKey, Person[]>;
  for (const e of S.employees) { if (e.fn !== 'fin' && e.fn !== 'contracts' && e.fn !== 'prop' && e.fn !== 'bd') continue; const k = keyOf(e); if (k) by[k].push(e); }
  // seniors cover the jobs below them
  if (by.cfo.length) for (const k of ['controller', 'fpa'] as FinKey[]) if (!by[k].length) by[k] = by.cfo.slice(0, 1);
  if (by.controller.length && !by.acct.length) by.acct = by.controller.slice(0, 1);
  if (by.fpa.length && !by.analyst.length) by.analyst = by.fpa.slice(0, 1);
  cache = { day: S.day, n: S.employees.length, by }; return by;
}
const founderFin = () => G.S.player.bg === 'finance';
/** Report and tool gates. Each returns true when someone on staff (or the founder's background, or a vendor) covers it. */
export const UNLOCK = {
  statements: () => { const t = finTeam(); return founderFin() || vendorOn('books') || !!(t.acct.length || t.controller.length || t.cfo.length); },
  aging: () => { const t = finTeam(); return !!(t.bill.length || t.acct.length || t.controller.length) || vendorOn('books'); },
  scenarios: () => { const t = finTeam(); return !!(t.analyst.length || t.fpa.length || t.cfo.length) || founderFin(); },
  variance: () => { const t = finTeam(); return !!(t.fpa.length || t.cfo.length); },
  rates: () => { const t = finTeam(); return !!(t.cost.length || t.controller.length || t.cfo.length) || founderFin(); },
  pricing: () => { const t = finTeam(); return !!(t.pricing.length || t.cost.length || t.cfo.length); },
  audit: () => { const t = finTeam(); return !!(t.controller.length || t.cfo.length); },
  capital: () => { const t = finTeam(); return !!t.cfo.length; },
};
export const UNLOCK_NEEDS: Record<keyof typeof UNLOCK, string> = {
  statements: 'an accountant, a controller, the outsourced bookkeeper, or a founder with a finance background',
  aging: 'a billing specialist, project accountant or accountant',
  scenarios: 'a financial analyst',
  variance: 'an FP&A manager or director of finance',
  rates: 'a cost accountant or indirect rates analyst, or a controller',
  pricing: 'a pricing analyst (Contracts) or a cost accountant',
  audit: 'a controller or accounting manager',
  capital: 'a VP of Finance or CFO',
};
/** Chance an invoice run on one contract has an error (wrong rate, missing timesheet, wrong line item). */
export function billErrRate() {
  const t = finTeam(); let p = 0.06;
  if (founderFin()) p *= 0.7;
  if (vendorOn('books')) p *= 0.6;
  if (t.acct.length) p *= 0.6;
  if (t.bill.length) p *= 0.4;
  if (t.controller.length) p *= 0.67;
  if (t.cfo.length) p *= 0.85;
  return p * (1 - Math.min(0.6, appBoost('fin.billing') * 2));
}
/** Chance the invoice run slips a few days: nobody owns billing in a company past a handful of people. */
export function lateRunRate() {
  const t = finTeam(), n = G.S.employees.length;
  if (t.bill.length || t.acct.length || t.controller.length) return 0.01;
  if (vendorOn('books')) return 0.04;
  return n >= 8 ? 0.2 : n >= 3 ? 0.08 : 0.03;
}
/** Error multiplier for audits and cost-type billing: 1 is a founder alone. Lower is better. */
export function controlRisk() {
  const t = finTeam(); let r = 1;
  if (t.acct.length) r *= 0.8; if (t.cost.length) r *= 0.75; if (t.controller.length) r *= 0.67; if (t.cfo.length) r *= 0.85;
  if (founderFin()) r *= 0.85;
  return r * (1 - Math.min(0.5, appBoost('fin.dcaa') * 1.5));
}
