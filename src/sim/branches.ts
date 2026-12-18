// Branch offices: lease space in another contracting hub. A branch adds seats, wins local
// credibility with that city's buyers, and lets you sleep at the office instead of a hotel.
import { G, log, toast, changed, money } from './ctx';
import { post } from '../core/ledger';
import { cityOf } from '../config/cities';
import { branchList, seatsUsed, office, branchSeats } from './derived';

export const BRANCH = { seats: 12, baseRent: 4000, rentPerCondoDollar: 0.006, setupMonths: 1.5 };
export const branchCost = (city: string) => Math.round((BRANCH.baseRent + cityOf(city).condo * BRANCH.rentPerCondoDollar) / 100) * 100;
export const hasBranch = (city?: string) => !!city && !!(G.S as any).branches?.[city];
export { branchList };

export function leaseBranch(city: string): string {
  const S: any = G.S; const home = (S.homeCity as string) || 'dc'; if (city === home) return `Your headquarters is in ${cityOf(home).name}.`;
  if (hasBranch(city)) return 'You already have a branch here.';
  const rent = branchCost(city), setup = Math.round(rent * BRANCH.setupMonths);
  if (S.cash < setup) return `Furniture, IT and the deposit come to ${money(setup)}. Not enough cash.`;
  post(S, { d: S.day, a: 'facilities', pl: -setup, cash: -setup, m: `${cityOf(city).name} branch setup and deposit` });
  (S.branches ||= {})[city] = { seats: BRANCH.seats, rent, opened: S.day };
  log(`You opened a ${cityOf(city).name} branch: ${BRANCH.seats} seats at ${money(rent)} a month. Local buyers take you more seriously now.`, 'good');
  toast(`${cityOf(city).name} branch open`); changed(); return '';
}
export function closeBranch(city: string): string {
  const S: any = G.S; if (!hasBranch(city)) return 'No branch there.';
  if (seatsUsed() > office().seats + branchSeats() - S.branches[city].seats) return 'Move people to remote work first: there would not be enough seats.';
  delete S.branches[city]; log(`You closed the ${cityOf(city).name} branch.`); changed(); return '';
}
