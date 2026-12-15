// Term loans: an SBA 7(a) loan for small firms with some history, and a bank term loan once you are bigger.
// Money arrives at once; a fixed monthly payment (interest to the P&L, principal off the balance) runs until it is paid off.
import { G, log, money, changed } from './ctx';
import { post } from '../core/ledger';
import { ttm, isSmall } from './derived';

export interface LoanDef { id: string; name: string; rate: number; months: number; text: string }
export const LOAN_TYPES: LoanDef[] = [
  { id: 'sba', name: 'SBA 7(a) loan', rate: 0.105, months: 120, text: 'Government-backed, ten years, for small businesses with six months of history and some revenue. Up to $5M.' },
  { id: 'bank', name: 'Bank term loan', rate: 0.085, months: 60, text: 'Five years at a better rate, once your trailing revenue passes $5M.' },
];
export interface Loan { id: string; type: string; name: string; principal: number; bal: number; pay: number; rate: number; day: number }
const loans = (): Loan[] => ((G.S as any).loans ||= []);
export const loanList = () => loans();
export const loanBalance = () => loans().reduce((a, l) => a + l.bal, 0);
export const loanPayments = () => loans().reduce((a, l) => a + l.pay, 0);
const pmt = (amt: number, rate: number, n: number) => { const r = rate / 12; return amt * r / (1 - Math.pow(1 + r, -n)); };

/** Largest new loan of this type you can take today, or a reason you cannot. */
export function loanOffer(type: string): { max: number; why: string } {
  const S = G.S, t = ttm(), owed = loanBalance();
  if (type === 'sba') {
    if (S.day < 180) return { max: 0, why: 'The SBA wants six months of operating history.' };
    if (!isSmall()) return { max: 0, why: 'Only small businesses qualify.' };
    if (t < 250000) return { max: 0, why: `Lenders want $250k in yearly revenue first (you have ${money(Math.round(t))}).` };
    const max = Math.min(5e6, t * 0.4) - loans().filter(l => l.type === 'sba').reduce((a, l) => a + l.bal, 0);
    return max >= 25000 ? { max: Math.floor(max / 5000) * 5000, why: '' } : { max: 0, why: 'You are at your SBA limit.' };
  }
  if (t < 5e6) return { max: 0, why: `Needs $5M in yearly revenue (you have ${money(Math.round(t))}).` };
  if ((S as any).debtMonths > 0 || S.cash < 0) return { max: 0, why: 'Banks will not lend while you are over your credit line.' };
  const max = t * 0.3 - owed;
  return max >= 100000 ? { max: Math.floor(max / 10000) * 10000, why: '' } : { max: 0, why: 'Your debt is already high for your size.' };
}
export function takeLoan(type: string, amt: number) {
  const S = G.S, d = LOAN_TYPES.find(x => x.id === type)!, o = loanOffer(type);
  if (o.why) return o.why;
  amt = Math.min(Math.round(amt), o.max); if (amt <= 0) return 'Pick an amount.';
  const fee = type === 'sba' ? Math.round(amt * 0.02) : Math.round(amt * 0.01);
  const l: Loan = { id: 'l' + G.rng.id(), type, name: d.name, principal: amt, bal: amt, pay: Math.round(pmt(amt, d.rate, d.months) * 100) / 100, rate: d.rate, day: S.day };
  loans().push(l);
  post(S, { d: S.day, a: 'loan', pl: 0, cash: amt, m: `${d.name} proceeds` });
  post(S, { d: S.day, a: 'interest', pl: -fee, cash: -fee, m: `${d.name} origination fee` });
  log(`You closed a ${money(amt)} ${d.name}. Payments are ${money(l.pay)} a month for ${d.months / 12} years.`, 'good'); changed(); return '';
}
/** First of the month: interest to the P&L, the rest of the payment pays down principal. */
export function monthlyLoans(day: number) {
  const S = G.S;
  for (const l of loans()) {
    const interest = Math.round(l.bal * l.rate / 12 * 100) / 100, pay = Math.min(l.pay, l.bal + interest), princ = Math.round((pay - interest) * 100) / 100;
    post(S, { d: day, a: 'interest', pl: -interest, cash: -interest, m: `${l.name} interest` });
    post(S, { d: day, a: 'loan', pl: 0, cash: -princ, m: `${l.name} principal` });
    l.bal = Math.max(0, Math.round((l.bal - princ) * 100) / 100);
    if (l.bal <= 0.01) log(`You paid off your ${l.name}.`, 'good');
  }
  (S as any).loans = loans().filter(l => l.bal > 0.01);
}
export function payoffLoan(id: string) {
  const S = G.S, l = loans().find(x => x.id === id); if (!l) return 'No such loan.';
  if (S.cash < l.bal) return `You need ${money(l.bal)} in the bank to pay it off.`;
  post(S, { d: S.day, a: 'loan', pl: 0, cash: -l.bal, m: `${l.name} payoff` });
  (S as any).loans = loans().filter(x => x !== l);
  log(`You paid off your ${l.name} early (${money(l.bal)}).`, 'good'); changed(); return '';
}
