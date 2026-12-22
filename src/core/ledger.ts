// Ledger: every dollar is a dated transaction with an account and optional contract tag.
// pl = effect on the income statement (accrual), cash = effect on the bank balance.
import type { GameState } from './state';

export type Account =
  | 'revenue' | 'directLabor' | 'fringe' | 'overhead' | 'bench' | 'facilities' | 'ga' | 'bp' | 'bd'
  | 'recruiting' | 'training' | 'severance' | 'interest' | 'collections' | 'acquisition' | 'personal' | 'owner' | 'bonus' | 'equity' | 'fees' | 'loan' | 'software' | 'subs' | 'capex' | 'depreciation';
export const ACCOUNT_NAMES: Record<Account, string> = {
  capex: 'Furniture and build-out (capitalized)', depreciation: 'Depreciation',
  revenue: 'Contract revenue', directLabor: 'Direct labor', fringe: 'Fringe benefits', overhead: 'Overhead (IT, insurance, support)',
  bench: 'Unbilled bench labor', facilities: 'Rent and facilities', ga: 'G&A labor', bp: 'Bid and proposal', bd: 'Business development',
  recruiting: 'Recruiting and placement fees', training: 'Training', severance: 'Severance', interest: 'Interest',
  collections: 'Customer payments received', acquisition: 'Acquisitions', personal: 'Founder expenses', owner: 'Owner distributions', bonus: 'Employee bonuses', equity: 'Equity investment', fees: 'Placement fees received', loan: 'Loan proceeds and principal', software: 'Software and subscriptions', subs: 'Subcontractor workshare',
};
export interface Txn { d: number; a: Account; pl: number; cash: number; c?: string; m?: string }
export interface MonthSummary {
  m: number; pl: Partial<Record<Account, number>>; cash: Partial<Record<Account, number>>;
  byContract: Record<string, { title: string; rev: number; cost: number }>; endCash: number; ar: number; heads: number;
}

export const cents = (x: number) => Math.round(x * 100) / 100;
export function post(S: GameState, t: Txn) {
  t.pl = cents(t.pl); t.cash = cents(t.cash);
  if (!t.pl && !t.cash) return;
  S.ledger.push(t);
  S.cash = cents(S.cash + t.cash);
  const f = (S as any).fin; if (f) { f.fl = cents((f.fl || 0) + t.pl); if (t.a === 'owner') f.fo = cents((f.fo || 0) + t.cash); else if (t.a === 'equity') f.fe = cents((f.fe || 0) + t.cash); else if (t.a === 'acquisition') f.fa = cents((f.fa || 0) - t.cash); } // running totals for the balance sheet
}
/** Buy something that lasts: cash goes out now, the cost reaches the income statement as monthly depreciation. */
export function capex(S: GameState, d: number, cost: number, months: number, m: string) {
  cost = cents(cost); if (cost <= 0) return;
  post(S, { d, a: 'capex', pl: 0, cash: -cost, m });
  ((S as any).ppe ||= []).push({ c: cost, left: cost, per: cents(cost / Math.max(1, months)), m });
}
/** Straight-line depreciation for the month, posted on its first day. */
export function depreciate(S: GameState, d: number) {
  let dep = 0;
  for (const a of ((S as any).ppe || []) as { left: number; per: number }[]) { const x = Math.min(a.left, a.per); a.left = cents(a.left - x); dep += x; }
  (S as any).ppe = ((S as any).ppe || []).filter((a: any) => a.left > 0.005);
  if (dep) post(S, { d, a: 'depreciation', pl: -dep, cash: 0, m: 'Depreciation: furniture, IT and build-out' });
}
/** Net book value of furniture, IT and build-out. */
export const ppeNet = (S: GameState) => cents((((S as any).ppe || []) as { left: number }[]).reduce((a, x) => a + x.left, 0));
// One row per closed day: what came in, what went out, where the bank balance ended.
export interface DayCash { d: number; in: number; out: number; end: number; r?: number }
export function closeDay(S: GameState, d: number) {
  let i = 0, o = 0;
  for (let k = S.ledger.length - 1; k >= 0 && S.ledger[k].d >= d; k--) { const t = S.ledger[k]; if (t.d !== d) continue; if (t.cash > 0) i += t.cash; else o -= t.cash; }
  (S.days ||= []).push({ d, in: cents(i), out: cents(o), end: cents(S.cash), r: Math.round(S.rep * 10) / 10 });
  if (S.days.length > 400) S.days.splice(0, S.days.length - 400);
  if (d % 3 === 0) compactOpen(S, d);
}
/**
 * Every three days, inside the open month: lines older than three days fold into one accrual line per account and contract
 * (dated the first of the month) and one cash line per day and account. Month totals, contract P&L and the daily
 * cash view come out the same; only the line-by-line detail of older days goes. Without this a 600-person firm
 * carried 20,000+ lines (3 MB) by month-end.
 */
export function compactOpen(S: GameState, day: number) {
  if (S.ledger.length < 1500) return;
  const open = monthIndex(day), start = (open - 1) * 30 + 1, cut = day - 3;
  const rest: Txn[] = [], acc = new Map<string, Txn>(), cash = new Map<string, Txn & { n: number }>();
  for (const t of S.ledger) {
    if (t.d < start || t.d > cut) { rest.push(t); continue; }
    if (t.pl) {
      const k = t.a + '|' + (t.c || ''), m = acc.get(k);
      if (!m) acc.set(k, { d: start, a: t.a, pl: t.pl, cash: 0, c: t.c, m: t.m }); else m.pl = cents(m.pl + t.pl);
    }
    if (t.cash) {
      const k = t.d + '|' + t.a + '|' + (t.cash > 0 ? 1 : 0), m = cash.get(k);
      if (!m) cash.set(k, { d: t.d, a: t.a, pl: 0, cash: t.cash, m: t.m, n: 1 }); else { m.cash = cents(m.cash + t.cash); m.n++; }
    }
  }
  const folded: Txn[] = [...acc.values(), ...[...cash.values()].map(m => ({ d: m.d, a: m.a, pl: 0, cash: m.cash, m: m.n > 1 ? `${ACCOUNT_NAMES[m.a]} (${m.n} items)` : m.m }))];
  const before = rest.filter(t => t.d < start), after = rest.filter(t => t.d >= start);
  folded.sort((x, y) => x.d - y.d);
  S.ledger = before.concat(folded, after);
}
export const monthIndex = (day: number) => Math.floor((day - 1) / 30) + 1;

export function summarize(S: GameState, month: number): MonthSummary {
  const sum: MonthSummary = { m: month, pl: {}, cash: {}, byContract: {}, endCash: Math.round(S.cash), ar: Math.round(S.ar), heads: S.employees.length };
  for (const t of S.ledger) {
    if (monthIndex(t.d) !== month) continue;
    sum.pl[t.a] = (sum.pl[t.a] || 0) + t.pl;
    sum.cash[t.a] = (sum.cash[t.a] || 0) + t.cash;
    if (t.c) {
      const k = (sum.byContract[t.c] ||= { title: t.m || t.c, rev: 0, cost: 0 });
      if (t.a === 'revenue') { k.rev += t.pl; k.title = t.m || k.title; } else k.cost -= t.pl;
    }
  }
  return sum;
}
// Closed months live on as summaries. Keep every line item of the open month, and 45 days of cash
// movements for the daily cash view; accrual-only lines of closed months are already in the summary.
// (A 500-person company posted ~20,000 lines a quarter, which pushed saves past browser storage limits.)
export function compact(S: GameState) {
  const open = monthIndex(S.day), from = S.day - 45;
  const keep: Txn[] = [], merged = new Map<string, Txn & { n: number }>();
  for (const t of S.ledger) {
    if (monthIndex(t.d) >= open) { keep.push(t); continue; }
    if (!t.cash || t.d <= from) continue;
    // Closed days only need their cash story: fold per-contract lines into one line per account per day.
    const k = t.d + '|' + t.a + '|' + (t.cash > 0 ? 1 : 0);
    const m = merged.get(k);
    if (!m) merged.set(k, { d: t.d, a: t.a, pl: 0, cash: t.cash, m: t.m, n: 1 });
    else { m.cash = cents(m.cash + t.cash); m.n++; }
  }
  const folded: Txn[] = [...merged.values()].map(m => ({ d: m.d, a: m.a, pl: 0, cash: m.cash, m: m.n > 1 ? `${ACCOUNT_NAMES[m.a]} (${m.n} items)` : m.m }));
  folded.sort((x, y) => x.d - y.d);
  S.ledger = folded.concat(keep);
  const old = S.months.length - 13;
  for (let i = 0; i < old; i++) if (Object.keys(S.months[i].byContract).length) S.months[i].byContract = {};
}

export function pnl(m: MonthSummary) {
  const g = (a: Account) => -(m.pl[a] || 0);
  const revenue = m.pl.revenue || 0;
  const direct = g('directLabor') + g('subs');
  const fringe = g('fringe'), overhead = g('overhead') + g('bench') + g('facilities') + g('software');
  const ga = g('ga') + g('recruiting') + g('training') + g('severance') + g('personal') + g('bonus');
  const bpbd = g('bp') + g('bd');
  const grossProfit = revenue - direct - fringe * (direct / Math.max(1, direct + g('ga') + g('bp') + g('bd') + g('bench')));
  // other income and charges (fees, acquisition costs) count the same way as in books.ts incomeStatement, so every app agrees
  const other = ((m.pl as any).fees || 0) + ((m.pl as any).acquisition || 0);
  const operating = revenue - direct - fringe - overhead - ga - bpbd + other;
  const interest = g('interest');
  return { revenue, direct, fringe, overhead, ga, bpbd, other, grossProfit, operating, ebitda: operating, interest, net: operating - interest };
}
export function rates(m: MonthSummary) {
  const g = (a: string) => -((m.pl as any)[a] || 0);
  const labor = g('directLabor') + g('ga') + g('bp') + g('bd') + g('bench');
  const direct = g('directLabor');
  const fringeRate = labor ? g('fringe') / labor : 0;
  const overheadRate = direct ? (g('overhead') + g('software') + g('bench') + g('facilities') + g('fringe') * (direct / Math.max(1, labor))) / direct - fringeRate : 0;
  const costInput = direct * (1 + fringeRate) + direct * overheadRate;
  const gaRate = costInput ? (g('ga') + g('bp') + g('bd') + g('recruiting') + g('training') + g('severance') + g('personal')) / costInput : 0;
  return { direct, fringeRate, overheadRate: Math.max(0, overheadRate), gaRate, wrap: (1 + fringeRate) * (1 + Math.max(0, overheadRate)) * (1 + gaRate) };
}
