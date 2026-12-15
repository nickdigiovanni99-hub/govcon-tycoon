// Investment real estate: rentals and commercial buildings in any city, bought with a mortgage
// from your personal account. Rent comes in monthly, tenants come and go, values drift with the market.
import { G, log, changed, money } from './ctx';
import { post } from '../core/ledger';
import { cityOf } from '../config/cities';
import { personal } from './money';

const S_ = () => G.S as any;

export interface PropType { id: string; name: string; mult: number; yield: number; upkeep: number; vacancy: number; units: string; blurb: string }
export const PROP_TYPES: PropType[] = [
  { id: 'rental', name: 'Rental condo', mult: 0.85, yield: 0.07, upkeep: 0.014, vacancy: 0.05, units: '1 unit', blurb: 'A one-bedroom near the metro. Easy to rent to young consultants.' },
  { id: 'town', name: 'Townhouse', mult: 1.5, yield: 0.066, upkeep: 0.016, vacancy: 0.05, units: '1 family', blurb: 'Three floors and a patio. Families sign long leases.' },
  { id: 'fourplex', name: 'Fourplex', mult: 2.6, yield: 0.082, upkeep: 0.022, vacancy: 0.04, units: '4 units', blurb: 'Four apartments under one roof. One empty unit is only a quarter of the rent.' },
  { id: 'retail', name: 'Retail strip', mult: 4.2, yield: 0.092, upkeep: 0.02, vacancy: 0.08, units: '5 shops', blurb: 'A coffee shop, a dry cleaner, a sandwich place and two more storefronts.' },
  { id: 'officebldg', name: 'Small office building', mult: 9, yield: 0.097, upkeep: 0.024, vacancy: 0.1, units: '12 suites', blurb: 'Twelve suites, mostly small contractors. Your kind of tenant.' },
];
export const DOWN = 0.25, RATE = 0.0699, TERM_MONTHS = 360, SELL_FEE = 0.06;

const base = (city: string) => cityOf(city).condo || 640000;
// each city's market has its own long-run trend
const TREND: Record<string, number> = { dc: 0.032, nyc: 0.035, la: 0.045, sd: 0.042, mia: 0.05, hsv: 0.055, ric: 0.04, las: 0.045, sea: 0.04, cle: 0.025 };
function h01(n: number) { const x = Math.sin(n * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); }

export function listPrice(city: string, type: string) {
  const t = PROP_TYPES.find(p => p.id === type)!;
  // the market moves a little every month, so listings drift
  const m = Math.floor((S_().day || 1) / 30), wob = 1 + (h01(m * 7 + city.length * 3 + t.mult) - 0.5) * 0.06;
  return Math.round(base(city) * t.mult * wob / 1000) * 1000;
}
export const listings = (city: string) => PROP_TYPES.map(t => ({ ...t, price: listPrice(city, t.id), rentMo: Math.round(listPrice(city, t.id) * t.yield / 12) }));
export function payment(loan: number) { const r = RATE / 12; return loan > 0 ? loan * r / (1 - Math.pow(1 + r, -TERM_MONTHS)) : 0; }
export const holdings = () => (S_().holdings || []) as any[];

export function buyProperty(city: string, type: string, cash = false): string {
  const S = S_(), t = PROP_TYPES.find(p => p.id === type); if (!t) return 'Unknown property.';
  const price = listPrice(city, type), closing = Math.round(price * 0.02), down = cash ? price : Math.round(price * DOWN);
  const need = down + closing;
  if (personal() < need) return `You need ${money(need)} in your personal account (${cash ? 'the full price' : '25% down'} plus 2% closing). You have ${money(personal())}. Pay yourself from the company first.`;
  S.personal = Math.round((personal() - need) * 100) / 100;
  (S.plog ||= []).push({ d: S.day, amt: -need, m: `${cash ? 'Bought' : 'Down payment on'} ${t.name.toLowerCase()} in ${cityOf(city).name}` });
  const loan = price - down;
  (S.holdings ||= []).push({ id: 'h' + G.rng.id(), city, type, price, value: price, day: S.day, loan, pay: Math.round(payment(loan) * 100) / 100, occ: 1, rentMo: Math.round(price * t.yield / 12), name: `${t.name}, ${cityOf(city).name}` });
  log(`You bought a ${t.name.toLowerCase()} in ${cityOf(city).name} for ${money(price)}${loan ? ` with a ${money(loan)} mortgage` : ' in cash'}.`, 'big'); changed(); return '';
}
export function sellProperty(hid: string): string {
  const S = S_(), h = holdings().find(x => x.id === hid); if (!h) return 'You do not own that.';
  const fee = Math.round(h.value * SELL_FEE), net = Math.round((h.value - fee - h.loan) * 100) / 100;
  S.holdings = holdings().filter(x => x.id !== hid);
  S.personal = Math.round((personal() + net) * 100) / 100;
  (S.plog ||= []).push({ d: S.day, amt: net, m: `Sold ${h.name} (after the mortgage and 6% fees)` });
  log(`You sold the ${h.name} for ${money(h.value)}. After paying off ${money(h.loan)} and ${money(fee)} in fees, ${money(net)} went to your account.`, net >= 0 ? 'good' : 'bad'); changed(); return '';
}
export function equity() { return holdings().reduce((a, h) => a + h.value - h.loan, 0); }

/** Monthly: rent in, mortgage and upkeep out, tenants move, values drift. */
export function realEstateMonth() {
  const S = S_(); if (!holdings().length) return;
  let net = 0; const notes: string[] = [];
  for (const h of holdings()) {
    const t = PROP_TYPES.find(p => p.id === h.type)!;
    // tenants: an empty place fills again after a while, a full one sometimes empties
    if (h.occ >= 1 && G.rng.next() < t.vacancy) { h.occ = t.id === 'fourplex' ? 0.75 : t.id === 'retail' ? 0.8 : t.id === 'officebldg' ? 0.83 : 0; notes.push(`a tenant moved out of your ${h.name}`); }
    else if (h.occ < 1 && G.rng.next() < 0.45) h.occ = 1;
    const rent = Math.round(h.rentMo * h.occ * 100) / 100;
    const upkeep = Math.round(h.value * t.upkeep / 12 * 100) / 100;
    let repair = 0; if (G.rng.next() < 0.04) { repair = Math.round(h.value * (0.004 + G.rng.next() * 0.012)); notes.push(`a ${pick(['roof', 'HVAC', 'water heater', 'parking lot', 'elevator'])} repair at your ${h.name} cost ${money(repair)}`); }
    // mortgage: interest and principal
    let pay = 0;
    if (h.loan > 0) { const interest = h.loan * RATE / 12; pay = Math.min(h.pay, h.loan + interest); h.loan = Math.max(0, Math.round((h.loan - (pay - interest)) * 100) / 100); }
    net += rent - upkeep - repair - pay;
    // market drift: trend plus noise
    const drift = (TREND[h.city] ?? 0.035) / 12 + (G.rng.next() - 0.5) * 0.02;
    h.value = Math.round(h.value * (1 + drift));
    h.rentMo = Math.round(h.rentMo * (1 + (TREND[h.city] ?? 0.035) / 24));
  }
  net = Math.round(net * 100) / 100;
  S.personal = Math.round((personal() + net) * 100) / 100;
  (S.plog ||= []).push({ d: S.day, amt: net, m: `Real estate: rent less mortgage and upkeep` });
  // can't cover the mortgages: the company bails you out with an owner draw, or the bank takes the smallest property
  if (S.personal < 0) {
    const short = -S.personal;
    if (S.cash > short) { post(S, { d: S.day, a: 'owner', pl: 0, cash: -short, m: 'Owner draw to cover mortgages' }); S.personal = 0; log(`Your properties ran ${money(short)} short this month; the company covered it as an owner draw.`, 'bad'); }
    else { const h = holdings().slice().sort((a, b) => a.value - b.value)[0]; if (h) { h.value = Math.round(h.value * 0.85); sellProperty(h.id); log(`Foreclosure: the bank sold your ${h.name} at a discount.`, 'bad'); } }
  }
  log(`Real estate this month: ${net >= 0 ? '+' : ''}${money(net)} after mortgages and upkeep.${notes.length ? ' ' + notes.map(n => n[0].toUpperCase() + n.slice(1)).join('. ') + '.' : ''}`, net >= 0 ? 'good' : 'bad');
}
const pick = <T,>(a: T[]) => G.rng.pick(a);
