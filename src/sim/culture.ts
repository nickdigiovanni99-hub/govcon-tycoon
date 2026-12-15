// Company dress code: a small culture lever. Looser codes lift morale; sharper ones impress customers.
// The office scene dresses staff to match (ui/world.ts dressFor).
import { G, log } from './ctx';

export type DressCode = 'none' | 'casual' | 'bizcas' | 'suits';
export const DRESS: Record<DressCode, { name: string; text: string; morale: number; meet: number }> = {
  none: { name: 'No dress code', text: 'Everyone wears what they like. No effect either way.', morale: 0, meet: 1 },
  casual: { name: 'Casual', text: 'Jeans and hoodies. Morale +3, but customers take your meetings a little less seriously (relationship gains -5%).', morale: 3, meet: 0.95 },
  bizcas: { name: 'Business casual', text: 'Shirts and slacks. Relationship gains from customer meetings +3%.', morale: 0, meet: 1.03 },
  suits: { name: 'Suits', text: 'Full suits every day. Customers notice (relationship gains +8%), staff grumble (morale -3).', morale: -3, meet: 1.08 },
};
export function dressCode(): DressCode { return ((G.S as any).dress as DressCode) || 'none'; }
export function setDressCode(c: DressCode) {
  if (!DRESS[c] || dressCode() === c) return;
  (G.S as any).dress = c;
  log(c === 'suits' ? 'New policy: suits every day. Someone printed "casual Friday" on a sign and taped it to the break room door.' : c === 'casual' ? 'New policy: casual dress. Hoodie sales in Arlington spike.' : `New dress code: ${DRESS[c].name.toLowerCase()}.`);
}
export const dressMeetMult = () => DRESS[dressCode()].meet;
export const dressMorale = () => DRESS[dressCode()].morale;
