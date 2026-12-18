// Flying between contracting hubs, hotels, taxis, condos and the casino.
import { G, log, toast, changed, money } from './ctx';
import { post } from '../core/ledger';
import { appBoost, appCredit } from './apps';
import { cityOf, CITIES } from '../config/cities';
import { payPersonal, personal } from './money';

const S_ = () => G.S as any;
export const curCity = () => S_().city || 'dc';
/** Home is D.C. unless the founder started somewhere else (sim/setup.ts homeCity). */
export const homeCity = () => S_().homeCity || 'dc';
export const away = () => curCity() !== homeCity();
export const ownsIn = (id: string) => !!S_().property?.[id];

/** Fly (or drive, for Richmond) to another city. Spends the travel time and the fare as a company travel expense. */
export function fly(to: string, spend: (e: number, h: number) => string): string {
  const S = S_(), from = curCity(); if (to === from) return 'You are already here.';
  const a = cityOf(from), b = cityOf(to);
  const hours = Math.max(a.flightH, b.flightH) + 1, list = to === 'dc' ? a.fare : b.fare, fare = Math.round(list * (1 - appBoost('travel.cost')));
  if (S.cash < fare) return `Not enough cash for the fare (${money(fare)}).`;
  const e = spend(10, hours); if (e) return e;
  if (fare) { post(S, { d: S.day, a: 'bd', pl: -fare, cash: -fare, m: `Airfare to ${b.name}` }); appCredit('travel.saved', list - fare); }
  if (S.rental && S.rental.city !== to) { log(`Returned the rental car in ${cityOf(S.rental.city).name}.`); S.rental = null; }
  S.city = to; S.cx = null; S.cy = null;
  (S.visited ||= {})[to] = (S.visited[to] || 0) + 1;
  log(`${fare ? "You flew" : "You drove"} to ${b.name.replace(/\.$/, "")}.${to !== homeCity() && !ownsIn(to) ? ` Your room at the hotel is ${money(b.hotel)} a night.` : ''}`, 'good'); changed(); return '';
}
/** Called when you sleep: away from home without a condo, you pay for the hotel. */
export function nightAway() {
  rentalDay();
  const S = S_(); if (!away() || ownsIn(curCity()) || S.branches?.[curCity()]) return;
  const c = cityOf(curCity()); post(S, { d: S.day, a: 'bd', pl: -c.hotel, cash: -c.hotel, m: `Hotel night in ${c.name}` });
}
// ---------- rental cars ----------
export const RENTAL_DAY = 74;
export const rentalHere = () => { const S = S_(); return !!(S.rental && S.rental.city === curCity() && away()); };
/** Rent a midsize sedan at the airport counter: a company travel expense, charged per day you keep it. */
export function rentCar(): string {
  const S = S_(); if (!away()) return 'You have your own car at home.';
  if (rentalHere()) return 'You already have a rental here.';
  if (S.cash < RENTAL_DAY) return `Not enough cash (${money(RENTAL_DAY)} a day).`;
  post(S, { d: S.day, a: 'bd', pl: -RENTAL_DAY, cash: -RENTAL_DAY, m: `Rental car in ${cityOf(curCity()).name}` });
  S.rental = { city: curCity(), day: S.day, model: 'sedan', color: '#d9d6cf' };
  log(`Picked up a rental sedan in ${cityOf(curCity()).name}: ${money(RENTAL_DAY)} a day, returned when you fly out. No more taxi fares here.`, 'good'); changed(); return '';
}
/** Each new day away with a rental: another day's charge. */
export function rentalDay() {
  const S = S_(); if (!rentalHere() || S.rental.day === S.day) return;
  S.rental.day = S.day; post(S, { d: S.day, a: 'bd', pl: -RENTAL_DAY, cash: -RENTAL_DAY, m: `Rental car in ${cityOf(curCity()).name}` });
}
export function returnRental(): string { const S = S_(); if (!S.rental) return 'No rental.'; S.rental = null; log('Returned the rental car.'); changed(); return ''; }
/** A taxi ride, charged on arrival: flag drop plus distance. */
export function taxiFare(meters: number) { return Math.round((3.5 + meters / 1000 * 2.35 * 6) * 100) / 100; }
export function payTaxi(meters: number) {
  if (!away() || meters < 30 || rentalHere()) return 0;
  const f = taxiFare(meters); payPersonal(f, `Taxi in ${cityOf(curCity()).name}`); return f;
}

// ---------- real estate ----------
const APPRECIATION = 0.035; // a year
export function condoValue(id: string) {
  const S = S_(), p = S.property?.[id]; if (!p) return cityOf(id).condo;
  return Math.round(p.price * Math.pow(1 + APPRECIATION, (S.day - p.day) / 365));
}
export function buyCondo(id: string): string {
  const S = S_(), c = cityOf(id); if (ownsIn(id)) return 'You already own a place here.';
  if (personal() + S.cash < c.condo) return `A condo in ${c.name} is ${money(c.condo)}. You have ${money(personal())} personally and ${money(S.cash)} in the company.`;
  // personal account first, the rest as an owner draw from the company
  const fromMe = Math.min(personal(), c.condo), fromCo = c.condo - fromMe;
  S.personal = Math.round((personal() - fromMe) * 100) / 100;
  if (fromCo > 0) post(S, { d: S.day, a: 'owner', pl: 0, cash: -fromCo, m: `Owner draw for a condo in ${c.name}` });
  (S.plog ||= []).push({ d: S.day, amt: -c.condo, m: `Condo in ${c.name}` });
  (S.property ||= {})[id] = { price: c.condo, day: S.day };
  log(`You bought a condo in ${c.name} for ${money(c.condo)}. No more hotel bills here.`, 'big'); toast('Keys in hand'); changed(); return '';
}
export function sellCondo(id: string): string {
  const S = S_(); if (!ownsIn(id)) return 'You do not own a place here.';
  const v = condoValue(id), fee = Math.round(v * 0.06); delete S.property[id];
  S.personal = Math.round((personal() + v - fee) * 100) / 100; (S.plog ||= []).push({ d: S.day, amt: v - fee, m: `Sold condo in ${cityOf(id).name}` });
  log(`You sold your ${cityOf(id).name} condo for ${money(v)} (${money(fee)} in fees).`, 'good'); changed(); return '';
}
export function portfolio() { const S = S_(); return Object.keys(S.property || {}).map(id => ({ id, name: cityOf(id).name, paid: S.property[id].price, value: condoValue(id) })); }

// ---------- blackjack (personal money only) ----------
export function casinoSettle(net: number) {
  const S = S_(); S.personal = Math.round((personal() + net) * 100) / 100;
  (S.plog ||= []).push({ d: S.day, amt: net, m: net >= 0 ? 'Blackjack winnings' : 'Blackjack losses' });
  S.casinoNet = (S.casinoNet || 0) + net; changed();
}
export const ALL_CITIES = () => Object.values(CITIES);
