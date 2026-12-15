// GovCon Tycoon: build mode. The furniture in your home and office, what it costs, and what it does.
// Rooms are keyed 'apartment' or 'office_<type>'. Each starts with the layout it was rendered with.
import { G, log, toast, money, changed } from './ctx';
import { FURN_BY_ID, type Furn } from '../config/furniture';
import { DEFAULT_ROOMS } from '../config/rooms_default';
import { post } from '../core/ledger';
import { payPersonal, personal } from './money';

export interface Placed { u: string; f: string; x: number; y: number; r: number }
const rooms = (): Record<string, { items: Placed[] }> => ((G.S as any).rooms ||= {});
export function roomKey(scene: string) { return scene === 'office' ? 'office_' + (G.S as any).office : scene === 'apartment' ? 'apartment' : scene; }
export function roomItems(key: string): Placed[] {
  const R = rooms();
  if (!R[key]) {
    const d = DEFAULT_ROOMS[key]; if (!d) return [];
    R[key] = { items: d.filter(([f]) => FURN_BY_ID[f]).map(([f, x, y, r], i) => ({ u: key + '-' + i, f, x, y, r })) };
  }
  return R[key].items;
}
const isHome = (key: string) => key === 'apartment';
export function canPlaceHere(f: Furn, key: string) { return f.where === 'any' || (f.where === 'home') === isHome(key); }
/** Buy a piece and put it down. Home furniture comes out of your personal account, office build-out from the company. */
export function buyFurniture(key: string, fid: string, x: number, y: number, r: number): string {
  const S = G.S as any, f = FURN_BY_ID[fid]; if (!f) return 'Unknown item.';
  if (!canPlaceHere(f, key)) return isHome(key) ? `${f.name} is office furniture.` : `${f.name} belongs at home.`;
  if (isHome(key)) { if (personal() + S.cash < f.price || !payPersonal(f.price, `Bought: ${f.name}`)) return `${f.name} costs ${money(f.price)}.`; }
  else { if (S.cash < f.price) return `The company needs ${money(f.price)} for the ${f.name.toLowerCase()}.`; post(S, { d: S.day, a: 'facilities', pl: -f.price, cash: -f.price, m: `Office build-out: ${f.name}` }); }
  const items = roomItems(key); items.push({ u: G.rng.id(), f: fid, x, y, r });
  log(`You bought a ${f.name.toLowerCase()} for ${money(f.price)}.`); changed(); return '';
}
/** Move or turn a piece. Built-ins (counters, plumbing, glass rooms) cost a contractor to move. */
export function moveFurniture(key: string, u: string, x: number, y: number, r: number): string {
  const S = G.S as any, it = roomItems(key).find(i => i.u === u); if (!it) return '';
  const f = FURN_BY_ID[it.f], fee = f && f.moveFee && (it.x !== x || it.y !== y || it.r !== r) ? f.moveFee : 0;
  if (fee) {
    if (isHome(key)) { if (personal() + S.cash < fee || !payPersonal(fee, `Moved: ${f.name}`)) return `Moving the ${f.name.toLowerCase()} costs ${money(fee)}.`; }
    else { if (S.cash < fee) return `Moving the ${f.name.toLowerCase()} costs ${money(fee)}.`; post(S, { d: S.day, a: 'facilities', pl: -fee, cash: -fee, m: `Moved: ${f.name}` }); }
    toast(`A contractor moved the ${f.name.toLowerCase()} for ${money(fee)}`);
  }
  it.x = x; it.y = y; it.r = r; changed(); return '';
}
/** Sell back at half price. */
export function sellFurniture(key: string, u: string) {
  const S = G.S as any, items = roomItems(key), it = items.find(i => i.u === u); if (!it) return '';
  const f = FURN_BY_ID[it.f], back = Math.round(f.price * 0.5);
  rooms()[key].items = items.filter(i => i !== it);
  if (isHome(key)) { S.personal = Math.round(((S.personal || 0) + back) * 100) / 100; }
  else post(S, { d: S.day, a: 'facilities', pl: back, cash: back, m: `Sold: ${f.name}` });
  toast(`Sold the ${f.name.toLowerCase()} for ${money(back)}`); changed(); return '';
}
export function hasFurniture(key: string, act: string) { return roomItems(key).some(i => FURN_BY_ID[i.f]?.act === act); }

// ---------- effects ----------
/** Home comfort: better sleep (morning energy) and a little burnout relief every night at home. */
export function homeComfort() { const c = roomItems('apartment').reduce((a, i) => a + (FURN_BY_ID[i.f]?.comfort || 0), 0); return Math.round(c * 10) / 10; }
// The starter apartment scores about 9: only what you add beyond that counts.
export const BASE_COMFORT = 9;
export function comfortEnergy() { return Math.max(0, Math.min(15, Math.round(homeComfort() - BASE_COMFORT))); }
export function comfortRelief() { return Math.max(0, Math.min(4, (homeComfort() - BASE_COMFORT) / 5)); }
export interface OfficeStats { desks: number; collab: number; focus: number; morale: number; collabPct: number; focusPct: number }
let OSC: { k: string; v: OfficeStats } | null = null;
export function officeStats(): OfficeStats {
  const S = G.S as any, key = 'office_' + S.office;
  if (S.office === 'home' || !DEFAULT_ROOMS[key]) return { desks: 0, collab: 0, focus: 0, morale: 0, collabPct: 0, focusPct: 0 };
  const items = roomItems(key), k = key + ':' + items.length + ':' + items.reduce((a, i) => a + i.f.length + i.x, 0);
  if (OSC && OSC.k === k) return OSC.v;
  let desks = 0, collab = 0, focus = 0, morale = 0, mine = false;
  for (const i of items) { const f = FURN_BY_ID[i.f]; if (!f) continue; collab += f.collab || 0; focus += f.focus || 0; morale += f.morale || 0;
    if (f.act === 'mydesk' && !mine) { mine = true; continue; } desks += f.desks || 0; }
  const v = { desks, collab, focus, morale: Math.min(8, morale), collabPct: Math.round(25 * (1 - Math.exp(-collab / 12))), focusPct: Math.round(12 * (1 - Math.exp(-focus / 8))) };
  OSC = { k, v }; return v;
}
