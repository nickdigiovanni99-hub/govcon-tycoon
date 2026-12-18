// Beltway Motors: buying, financing, trading in and selling cars. A car loses value with age, miles and body
// damage; trade-ins and sales pay its value into your personal account. Financing is a 60-month auto loan with 10%
// down, paid monthly from your personal account at month close (sim/carcare.ts carMonth calls autoLoanMonth).
import { G, log, toast, money, changed } from './ctx';
import { payPersonal, personal } from './money';
import { CAR_MODELS } from '../config/city';

const S_ = () => G.S as any;
export const LOAN = { apr: 0.069, months: 60, down: 0.1 };
const YEAR = 360;

export interface AutoLoan { model: string; bal: number; pay: number; left: number }
export const autoLoans = (): AutoLoan[] => S_().autoLoans || [];

/** What a car you own is worth to the dealer today. */
export function carValue(model: string): number {
  const S = S_(), m = (CAR_MODELS as any)[model]; if (!m) return 0;
  const g = (S.garage || []).find((x: any) => x.model === model) || {};
  const yrs = g.bought != null ? Math.max(0, (S.day - g.bought) / YEAR) : 3;
  const c = S.carSim?.[model], odo = c ? c.odo : 38000, dmg = c ? (c.dmg.front + c.dmg.rear + c.dmg.left + c.dmg.right) / 4 : 0;
  // a new car loses ~15% driving off the lot, then ~12% a year; heavy miles and dents cost more
  const v = m.price * 0.85 * Math.pow(0.88, yrs) * Math.max(0.6, 1 - Math.max(0, odo - 12000 * Math.max(1, yrs)) / 400000) * (1 - 0.5 * dmg);
  return Math.round(Math.max(m.price * 0.2, v) / 50) * 50;
}
/** Monthly payment on a loan of p at the dealer rate. */
export function loanPayment(p: number) { const r = LOAN.apr / 12, n = LOAN.months; return Math.round(p * r / (1 - Math.pow(1 + r, -n)) * 100) / 100; }
/** Loan still owed on a car. */
export const owedOn = (model: string) => autoLoans().filter(l => l.model === model).reduce((a, l) => a + l.bal, 0);

/** Price breakdown for buying model, optionally trading in a car you own. */
export function dealQuote(model: string, trade = '') {
  const m = (CAR_MODELS as any)[model]; if (!m) return null;
  const tv = trade ? carValue(trade) - owedOn(trade) : 0, net = Math.max(0, m.price - tv);
  const down = Math.round(net * LOAN.down), fin = net - down;
  return { price: m.price, trade: tv, net, down, fin, pay: loanPayment(fin) };
}

function dropCar(model: string) {
  const S = S_();
  S.garage = (S.garage || []).filter((g: any) => g.model !== model);
  S.autoLoans = autoLoans().filter(l => l.model !== model);
  if (S.carSim) delete S.carSim[model];
  if (S.car?.model === model) S.car = { ...(S.garage[0] || { model: 'sedan', color: '#2f4a6b' }) };
}

/** Buy a car: pay in full or finance it, optionally trading one in. Returns an error message or ''. */
export function buyCarDeal(model: string, color: string, finance: boolean, trade = ''): string {
  const S = S_(), m = (CAR_MODELS as any)[model]; if (!m) return 'Unknown car.';
  if ((S.garage || []).some((g: any) => g.model === model)) return `You already own a ${m.name}.`;
  if (trade && !(S.garage || []).some((g: any) => g.model === trade)) return 'You do not own that car.';
  const q = dealQuote(model, trade)!, due = finance ? q.down : q.net;
  if (personal() < due && S.cash < due) return `You need ${money(due)} ${finance ? 'down' : ''} for the ${m.name}.`;
  if (due > 0 && !payPersonal(due, finance ? `Down payment: ${m.name}` : `Bought a ${m.name}`)) return `You need ${money(due)}.`;
  if (trade) { const tn = (CAR_MODELS as any)[trade]?.name || 'car'; dropCar(trade); log(`Traded in your ${tn} for ${money(q.trade)}.`); }
  S.garage = [...(S.garage || []), { model, color, bought: S.day }]; S.car = { model, color };
  if (finance && q.fin > 0) (S.autoLoans ||= []).push({ model, bal: q.fin, pay: q.pay, left: LOAN.months });
  log(`You drove a new ${m.name} off the lot at Beltway Motors${finance ? `: ${money(q.down)} down, ${money(q.pay)} a month for ${LOAN.months} months` : ''}.`, 'good');
  changed(); return '';
}
/** Sell a car to the dealer. The loan on it is paid off from the proceeds first. */
export function sellCar(model: string): string {
  const S = S_(), m = (CAR_MODELS as any)[model];
  if (!(S.garage || []).some((g: any) => g.model === model)) return 'You do not own that car.';
  if ((S.garage || []).length < 2) return 'That is your only car. Buy or trade for another first.';
  const v = carValue(model), owed = owedOn(model), net = v - owed;
  if (net < 0 && !payPersonal(-net, `Paid off the loan on the ${m.name}`)) return `You owe ${money(owed)} on it, more than it is worth. You need ${money(-net)} to sell.`;
  if (net > 0) { S.personal = Math.round((personal() + net) * 100) / 100; (S.plog ||= []).push({ d: S.day, amt: net, m: `Sold the ${m.name}` }); }
  dropCar(model);
  log(`Sold your ${m.name} to Beltway Motors for ${money(v)}${owed ? ` (${money(owed)} went to pay off the loan)` : ''}.`, 'good');
  toast(`Sold the ${m.name}: ${money(net)} to you`); changed(); return '';
}
/** Pay off a car loan early. */
export function payoffCarLoan(model: string): string {
  const owed = owedOn(model); if (!owed) return 'Nothing owed.';
  if (!payPersonal(owed, `Paid off the car loan`)) return `You need ${money(owed)}.`;
  S_().autoLoans = autoLoans().filter(l => l.model !== model); log(`Paid off the loan on your ${(CAR_MODELS as any)[model]?.name || 'car'}.`, 'good'); changed(); return '';
}
/** Month close: one payment on each auto loan. */
export function autoLoanMonth() {
  const S = S_(); if (!S.autoLoans?.length) return;
  const r = LOAN.apr / 12;
  for (const l of S.autoLoans as AutoLoan[]) {
    const intr = l.bal * r, pay = Math.min(l.pay, l.bal + intr);
    payPersonal(pay, `Car loan: ${(CAR_MODELS as any)[l.model]?.name || l.model}`);
    l.bal = Math.max(0, Math.round((l.bal + intr - pay) * 100) / 100); l.left--;
    if (l.bal <= 0.5 || l.left <= 0) { l.bal = 0; log(`Your ${(CAR_MODELS as any)[l.model]?.name || 'car'} is paid off. It is all yours.`, 'good'); }
  }
  S.autoLoans = S.autoLoans.filter((l: AutoLoan) => l.bal > 0);
}

// ---------- what you arrive in ----------
/** Called when you walk into a place: remembers whether you drove your own car there, and which one. */
export function arriveBy(model: string | null) { const S = S_(); S.arrived = model ? { m: model, d: S.day, h: S.hour } : null; }
const recentCar = (): string | null => { const S = S_(), a = S.arrived; return a && a.d === S.day && S.hour - a.h < 3 ? a.m : null; };
/** Government buyers notice a flashy car in the visitor lot; prime executives notice a nice one. */
export function carImpression(kind: 'gov' | 'partner'): number {
  const m = recentCar(); if (!m) return 1;
  if (kind === 'gov') return m === 'coupe' ? 0.95 : m === 'lux' ? 0.97 : m === 'hatch' || m === 'sedan' ? 1.03 : 1;
  return m === 'lux' ? 1.1 : m === 'coupe' ? 1.08 : m === 'suv' || m === 'pickup' ? 1.02 : m === 'hatch' ? 0.97 : 1;
}
export function carImpressionNote(kind: 'gov' | 'partner'): string {
  const m = recentCar(); if (!m) return '';
  const f = carImpression(kind), n0 = (CAR_MODELS as any)[m]?.name || 'car', n = n0[0].toLowerCase() + n0.slice(1);
  if (f > 1.04) return ` They noticed you pull up in the ${n}.`;
  if (f > 1) return kind === 'gov' ? ` Pulling up in a sensible ${n} reads as careful with taxpayer money.` : '';
  if (f < 1) return kind === 'gov' ? ` Someone made a crack about the ${n} in the visitor lot. Contractors who drive those must be charging too much.` : ` Nobody was impressed by the ${n}.`;
  return '';
}
