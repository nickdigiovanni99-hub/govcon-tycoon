import { hasPerk } from './perks';
// The founder's own money: a personal account separate from the company, owner draws and bonuses.
import { hasCap } from './capabilities';
import { G, log, toast, changed, money } from './ctx';
import { post } from '../core/ledger';
import { clamp } from '../core/modifiers';

const S_ = () => G.S as any;
export const personal = () => S_().personal || 0;
/** Move company cash into your personal account (an owner distribution: not an expense). */
export function payOwner(amt: number, label = 'Owner distribution') {
  const S = S_(); amt = Math.round(amt * 100) / 100;
  if (amt <= 0) return 'Enter an amount.';
  if (S.cash < amt) return `The company only has ${money(S.cash)}.`;
  post(S, { d: S.day, a: 'owner', pl: 0, cash: -amt, m: label });
  S.personal = Math.round((personal() + amt) * 100) / 100;
  (S.plog ||= []).push({ d: S.day, amt, m: label }); if (S.plog.length > 200) S.plog.shift();
  log(`${label}: ${money(amt)} moved to your personal account.`); changed(); return '';
}
/** Pay something from your personal account; if it is short, the company covers it as a founder expense. */
export function payPersonal(amt: number, m: string) {
  const S = S_();
  if (personal() >= amt) { S.personal = Math.round((personal() - amt) * 100) / 100; (S.plog ||= []).push({ d: S.day, amt: -amt, m }); if (S.plog.length > 200) S.plog.shift(); return true; }
  if (S.cash < amt) return false;
  post(S, { d: S.day, a: 'personal', pl: -amt, cash: -amt, m }); return true;
}
/** One-off bonus to an employee: costs cash now, lifts morale by how big it is next to their salary. */
export function bonus(eid: string, amt: number) {
  const S = S_(), e = S.employees.find((x: any) => x.id === eid); if (!e) return 'They no longer work here.';
  if (S.cash < amt) return `The company only has ${money(S.cash)}.`;
  post(S, { d: S.day, a: 'bonus', pl: -amt * 1.0765, cash: -amt * 1.0765, m: `Bonus: ${e.name} (incl. payroll tax)` });
  const lift = clamp(amt / e.salary * 220, 2, 30);
  e.morale = clamp(e.morale + lift, 0, 100); e.lastBonus = S.day;
  log(`You gave ${e.name} a ${money(amt)} bonus. Morale +${Math.round(lift)}.`, 'good'); toast(`${e.name.split(' ')[0]} is thrilled`); changed(); return '';
}
export function bonusEveryone(amt: number) {
  const S = S_(); const total = amt * S.employees.length * 1.0765;
  if (!S.employees.length) return 'You have no employees yet.';
  if (S.cash < total) return `That would cost ${money(total)}.`;
  for (const e of S.employees) bonus(e.id, amt); return '';
}

// Invoice factoring: sell unpaid government invoices to a factor for cash today.
// The fee is 1.5% plus 1% per 10 days the invoice still had to run. Common for small contractors bridging payroll.
/** The customer an invoice bills: its contract's buying office, or its agency. */
function invCust(x: any) { const c = S_().contracts.find((k: any) => k.id === x.c) as any; return c ? (c.office || c.agency || '') : ''; }
/** A factoring quote for every open invoice, or only one customer's (cust = buying office or agency id). */
export function factorQuote(cust?: string) {
  const S = S_(), open = (S.arq || []).filter((x: any) => x.due > S.day && !x.u && (!cust || invCust(x) === cust));
  let face = 0, fee = 0;
  for (const x of open) { face += x.amt; fee += x.amt * (0.015 + 0.01 * (x.due - S.day) / 10) * (hasPerk('cleanBooks') ? 0.5 : 1) * (hasCap('treasury') ? 0.7 : 1); }
  return { face: Math.round(face * 100) / 100, fee: Math.round(fee * 100) / 100, n: open.length };
}
/** Open invoices grouped by customer, biggest first, each with its own factoring quote. */
export function factorByCustomer() {
  const S = S_(), ids = new Set<string>(); for (const x of (S.arq || []) as any[]) if (x.due > S.day && !x.u) ids.add(invCust(x));
  return [...ids].map(id => ({ id, ...factorQuote(id) })).filter(q => q.face >= 1000).sort((a, b) => b.face - a.face);
}
export function factorInvoices(cust?: string) {
  const S = S_(), q = factorQuote(cust || undefined);
  if (q.face < 1000) return cust ? 'That customer has no unpaid invoices worth factoring.' : 'There are no unpaid invoices worth factoring.';
  S.arq = (S.arq || []).filter((x: any) => x.due <= S.day || x.u || (!!cust && invCust(x) !== cust));
  S.ar = Math.round(S.arq.reduce((a: number, x: any) => a + x.amt, 0) * 100) / 100;
  post(S, { d: S.day, a: 'collections', pl: 0, cash: q.face, m: `Invoices sold to a factor (${q.n})` });
  post(S, { d: S.day, a: 'interest', pl: -q.fee, cash: -q.fee, m: 'Factoring fee' });
  S.factored = (S.factored || 0) + 1;
  log(`You sold ${money(q.face)} of unpaid invoices to a factor and got ${money(q.face - q.fee)} today. The fee was ${money(q.fee)}.`, 'good');
  changed(); return '';
}
