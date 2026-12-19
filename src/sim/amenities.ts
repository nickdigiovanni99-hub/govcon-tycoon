// Office upgrades: buy them for your current office. They raise morale, speed proposals or open doors,
// and they stay behind when you move (a new office starts bare).
import { G, log, money, toast } from './ctx';
import { post } from '../core/ledger';
import { checkAchievements } from './achievements';
import { upkeepDiscount } from './roles';

export interface Amenity { id: string; name: string; cost: number; upkeep: number; min: string; text: string }
const SIZE = ['home', 'cowork', 'suite', 'floor', 'hq', 'penthouse'];
export const AMENITIES: Amenity[] = [
  { id: 'coffee', name: 'Espresso bar', cost: 6000, upkeep: 350, min: 'suite', text: 'Morale +2 for people who come in, and coffee chats make friends faster. Your coffee is free and gives +4 more energy.' },
  { id: 'lounge', name: 'Break room and game lounge', cost: 18000, upkeep: 500, min: 'suite', text: 'Morale +3 for people who come in. A place to unwind, where coworkers become friends faster.' },
  { id: 'pods', name: 'Focus pods', cost: 24000, upkeep: 400, min: 'suite', text: 'Quiet rooms for deep work. Contract delivery counts 5% more staff on site.' },
  { id: 'war', name: 'Proposal war room', cost: 30000, upkeep: 600, min: 'suite', text: 'Your proposal team writes 15% faster with +4 quality. Pages you write get +3 quality.' },
  { id: 'gym', name: 'Fitness center', cost: 55000, upkeep: 1200, min: 'floor', text: 'Morale +3 for people who come in. Your own workouts build 10% more fitness.' },
  { id: 'train', name: 'Training classroom', cost: 40000, upkeep: 700, min: 'floor', text: 'Cross-training takes half as long. Morale +1 for everyone.' },
  { id: 'closed', name: 'Closed area', cost: 60000, upkeep: 900, min: 'suite', text: 'A locked, alarmed room DCSA approves for Secret and Top Secret work at your office. Needs a facility clearance to use.' },
  { id: 'scif', name: 'Accredited SCIF', cost: 350000, upkeep: 6000, min: 'floor', text: 'A secure room for classified work. +5 on bids that need cleared staff.' },
];
export const amenity = (id: string) => AMENITIES.find(a => a.id === id)!;
const list = (): string[] => ((G.S as any).amen ||= []);
export const hasAmenity = (id: string) => list().includes(id);
export const amenityList = () => list().map(amenity);
export function amenityBlock(a: Amenity) {
  const S = G.S;
  if (hasAmenity(a.id)) return 'Installed.';
  if (SIZE.indexOf(S.office) < SIZE.indexOf(a.min)) return `Needs a ${a.min === 'suite' ? 'small office suite' : 'corporate floor'} or bigger.`;
  if (S.cash < a.cost) return `Costs ${money(a.cost)}.`;
  return '';
}
export function buyAmenity(id: string) {
  const S = G.S, a = amenity(id), why = amenityBlock(a); if (why) { toast(why, 'bad'); return why; }
  post(S, { d: S.day, a: 'facilities', pl: -a.cost, cash: -a.cost, m: 'Office build-out: ' + a.name });
  list().push(id); log(`Contractors finished the ${a.name.toLowerCase()}. ${a.text}`, 'good'); checkAchievements(); return '';
}
/** Called on the first of the month with the other fixed bills. */
export function amenityUpkeep(day: number) {
  const S = G.S, total = Math.round(amenityList().reduce((s, a) => s + a.upkeep, 0) * (1 - upkeepDiscount()));
  if (total) post(S, { d: day, a: 'facilities', pl: -total, cash: -total, m: 'Office amenities upkeep' });
}
/** Moving out leaves the build-out behind. */
export function clearAmenities() { const n = list().length; (G.S as any).amen = []; return n; }
