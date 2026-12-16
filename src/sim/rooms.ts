// GovCon Tycoon: build mode. The furniture in your home and office, what it costs, and what it does.
// Rooms are keyed 'apartment' (the studio), 'home_<size>' or 'office_<type>'. Each starts with the layout it was rendered with.
import { G, log, toast, money, changed } from './ctx';
import { FURN_BY_ID, type Furn } from '../config/furniture';
import { DEFAULT_ROOMS } from '../config/rooms_default';
import { post } from '../core/ledger';
import { payPersonal, personal } from './money';
import { homeKey, isHomeKey, homeDef, myHome, homePrestige, DINING_RE } from './homes';

export interface Placed { u: string; f: string; x: number; y: number; r: number }
const rooms = (): Record<string, { items: Placed[] }> => ((G.S as any).rooms ||= {});
export function roomKey(scene: string) { return scene === 'office' ? 'office_' + (G.S as any).office : scene === 'apartment' ? homeKey() : scene; }
export function roomItems(key: string): Placed[] {
  const R = rooms();
  if (!R[key]) {
    const d = DEFAULT_ROOMS[key]; if (!d) return [];
    R[key] = { items: d.filter(([f]) => FURN_BY_ID[f]).map(([f, x, y, r], i) => ({ u: key + '-' + i, f, x, y, r })) };
  }
  return R[key].items;
}
const isHome = (key: string) => isHomeKey(key);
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
export function homeComfort() { const c = homeDef(myHome().id).comfort + roomItems(homeKey()).reduce((a, i) => a + (FURN_BY_ID[i.f]?.comfort || 0), 0); return Math.round(c * 10) / 10; }
// The starter apartment scores about 9: only what you add beyond that counts.
export const BASE_COMFORT = 9;
// bigger homes raise the ceiling: more room for comfort, a better night's sleep
export function comfortEnergy() { return Math.max(0, Math.min(15 + 2 * homePrestige(), Math.round(homeComfort() - BASE_COMFORT))); }
export function comfortRelief() { return Math.max(0, Math.min(4 + 0.5 * homePrestige(), (homeComfort() - BASE_COMFORT) / 5)); }
/** Somewhere to seat guests for dinner at home. */
export function hasDiningTable() { return roomItems(homeKey()).some(i => DINING_RE.test(i.f)); }

// ---------- moving house: what comes along ----------
/** Built-ins stay with the home they came with; everything else is yours and moves. */
export const FIXTURES = new Set(['kitchen', 'kitchen_run', 'fridge', 'fridge2', 'island', 'range', 'toilet', 'bath_vanity', 'shower', 'clawfoot', 'fireplace']);
export interface Stored { f: string; x?: number; y?: number; r?: number }
export const storage = (): Stored[] => ((G.S as any).homeStore ||= []);
/** Empty a home you are leaving: its built-ins stay, your furniture goes on the truck (into storage, with where it stood). */
export function packHome(key: string): number {
  const items = roomItems(key), keep = items.filter(i => i.u.startsWith(key + '-') && FIXTURES.has(i.f)), go = items.filter(i => !keep.includes(i));
  for (const i of go) storage().push({ f: i.f, x: i.x, y: i.y, r: i.r });
  rooms()[key] = { items: keep }; changed(); return go.length;
}
/** Take a piece out of storage and put it down (free: you already own it). */
export function placeStored(key: string, idx: number, x: number, y: number, r: number): string {
  const st = storage(), s = st[idx]; if (!s || !FURN_BY_ID[s.f]) return 'That is not in storage.';
  st.splice(idx, 1); roomItems(key).push({ u: G.rng.id(), f: s.f, x, y, r }); changed(); return '';
}
export function sellStored(idx: number): string {
  const S = G.S as any, st = storage(), s = st[idx]; if (!s) return ''; const f = FURN_BY_ID[s.f], back = Math.round((f?.price || 0) * 0.5);
  st.splice(idx, 1); S.personal = Math.round(((S.personal || 0) + back) * 100) / 100; toast(`Sold the ${(f?.name || 'piece').toLowerCase()} from storage for ${money(back)}`); changed(); return '';
}
/** Send a placed piece back to storage (at home). */
export function storeFurniture(key: string, u: string): string {
  const items = roomItems(key), it = items.find(i => i.u === u); if (!it) return '';
  if (FIXTURES.has(it.f) && it.u.startsWith(key + '-')) return 'Built-ins stay with the home.';
  rooms()[key].items = items.filter(i => i !== it); storage().push({ f: it.f }); changed(); return '';
}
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

/** Walk-in rooms that count as someone's own office when you assign them. */
export const OFFICE_ROOMS = ['private_office', 'walled_office', 'exec_office'];
// ---- desk and office assignments (office rooms only) ----
// S.seatAsg maps "<item uid>#<seat index>" to an employee id. Your own executive desk is never assignable.
const asg = (): Record<string, string> => ((G.S as any).seatAsg ||= {});
export interface SeatRef { key: string; u: string; k: number; f: Furn }
export function assignableSeats(key: string): SeatRef[] {
  const out: SeatRef[] = []; let mine = false;
  for (const it of roomItems(key)) {
    const f = FURN_BY_ID[it.f]; if (!f || !f.seats) continue;
    if (f.act === 'mydesk' && !mine) { mine = true; continue; }
    f.seats.forEach((_, k) => out.push({ key: it.u + '#' + k, u: it.u, k, f }));
  }
  return out;
}
export function seatHolder(seatKey: string) {
  const id = asg()[seatKey]; return id && G.S.employees.some(e => e.id === id) ? id : '';
}
export function seatOf(eid: string, key = roomKey('office')) {
  const valid = new Set(assignableSeats(key).map(s => s.key));
  for (const [k, v] of Object.entries(asg())) if (v === eid && valid.has(k)) return k;
  return '';
}
export function assignSeat(seatKey: string, eid: string) {
  const A = asg();
  for (const k of Object.keys(A)) if (A[k] === eid || k === seatKey) delete A[k];
  if (eid) {
    A[seatKey] = eid;
    const e = G.S.employees.find(x => x.id === eid), u = seatKey.split('#')[0];
    const it = Object.values(rooms()).flatMap(r => r.items).find(i => i.u === u), f = it && FURN_BY_ID[it.f];
    if (e && f) log(`${e.name} now has the ${f.id === 'private_office' ? 'glass office' : f.name.toLowerCase()}.`);
  }
  changed();
}
// Morale from having a place of your own: a private office matters a lot, a named desk a little.
export function seatMorale(eid: string): [string, number] | null {
  const k = seatOf(eid); if (!k) return null;
  const it = roomItems(roomKey('office')).find(i => i.u === k.split('#')[0]);
  return it && OFFICE_ROOMS.includes(it.f) ? ['Has their own office', it.f === 'exec_office' ? 5 : 4] : ['Has their own desk', 1];
}
