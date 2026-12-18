// Friday drinks with an old friend: a real plan with a time and a place, a reminder that evening,
// and a consequence if you say yes and never show.
import { G, log, changed } from './ctx';
import { post } from '../core/ledger';

export const DRINKS_PLACE = { id: 'tavern', name: 'Ebbitt Row Tavern', short: 'Ebbitt Row' };
export const DRINKS_FROM = 19, DRINKS_UNTIL = 22, DRINKS_CAB = 24;
type Drinks = { d: number; f: string; st: 'yes' | 'no' | 'done' | 'stood' };
const S_ = () => G.S as any;

export function drinksToday(): Drinks | null { const d = S_().drinks as Drinks | undefined; return d && d.d === S_().day ? d : null; }
export function drinksAnswer(friend: string, yes: boolean) {
  const S = S_(); S.drinks = { d: S.day, f: friend, st: yes ? 'yes' : 'no' };
  log(yes ? `Drinks with ${friend} tonight at ${DRINKS_PLACE.name}, 7 PM. It is on your map.` : `You passed on drinks with ${friend}.`); changed();
}
/** Why you can't go right now ('' when you can). */
export function drinksBlock(): string {
  const d = drinksToday(), h = S_().hour;
  if (!d || d.st !== 'yes') return 'Nobody is expecting you for drinks tonight.';
  if (h < DRINKS_FROM - 0.5) return 'Drinks are at 7 PM. Come back after 6:30.';
  if (h >= DRINKS_UNTIL) return `${d.f} went home.`;
  return '';
}
/** Go. how = 'here' when you walked into the tavern, 'cab' when you head over from wherever you are. */
export function drinksGo(how: string, spend: (e: number, h: number) => string): string {
  const why = drinksBlock(); if (why) return why;
  const S = S_(), d = drinksToday()!, cab = how === 'cab' ? DRINKS_CAB : 0, late = S.hour - DRINKS_FROM;
  const err = spend(0, 2); if (err) return err;
  const bill = 38 + cab;
  if ((S.personal || 0) >= bill) S.personal -= bill; else post(S, { d: S.day, a: 'personal', pl: -bill, cash: -bill, m: `Drinks with ${d.f}` });
  const wb = S.wb; if (wb) { if (wb.day) wb.day.rec = true; wb.burn = Math.max(0, wb.burn - 8); }
  d.st = 'done'; S.energy = Math.min(S.maxEnergy, S.energy + 6);
  const lines = [`${d.f} had a booth in the back. Two hours of old stories and zero talk about contracts.`, `${d.f} ordered for you, like always. You laughed more than you have in a month.`, `You talked ${d.f} out of starting a company. Then into it. Then out of it again.`];
  log(`${late > 0.4 ? 'A little late, but you made it. ' : ''}${lines[S.day % lines.length]} Burnout down, energy up ($${bill}).`, 'good');
  changed(); return '';
}
/** Said yes and never came: it counts against you a little. Runs from the phone and the daily tick. */
export function drinksCheck() {
  const S = S_(), d = S.drinks as Drinks | undefined; if (!d || d.st !== 'yes') return;
  if (S.day > d.d || S.hour >= DRINKS_UNTIL) { d.st = 'stood'; const wb = S.wb; if (wb) wb.burn = Math.min(100, wb.burn + 2); log(`You never showed up for drinks with ${d.f}.`, 'bad'); changed(); }
}
