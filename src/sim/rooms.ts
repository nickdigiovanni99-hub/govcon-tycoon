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

// ---------- desk style: swap every work seat on the floor for one kind ----------
// Sizes are the catalog footprints (local width along x, depth along y); `aisle` is the walkway in front, which
// for open desks and low cubicles has to hold the chair too.
export const DESK_STYLES: Record<string, { name: string; text: string; w: number; d: number; aisle: number }> = {
  workstation: { name: 'Open desks', text: 'The most seats. Easy to collaborate, noisy to focus.', w: 1.4, d: 0.75, aisle: 1.75 },
  cubicle: { name: 'Low-wall cubicles', text: 'A panel behind each desk. A little focus, still most of the seats.', w: 1.4, d: 0.83, aisle: 1.67 },
  cube_modern: { name: 'Full cubicles', text: 'Three fabric walls, an L-shaped desk, a pedestal. Real focus, fewer seats.', w: 1.65, d: 1.63, aisle: 0.9 },
  cube_quad: { name: 'Cube pods (4)', text: 'Four full cubes on a shared spine. Dense and quiet.', w: 3.3, d: 3.26, aisle: 0.9 },
};
const DESK_KINDS = new Set([...Object.keys(DESK_STYLES), 'cubicle_pod', 'standing_desk', 'bench_desks']);
const sizeOf = (f: string) => DESK_STYLES[f] || (f === 'cubicle_pod' ? { w: 1.6, d: 3.0 } : f === 'bench_desks' ? { w: 2.8, d: 1.5 } : { w: 1.5, d: 0.75 });
/** The work desks on an office floor and the block of floor they take up. */
function deskBlock(key: string) {
  const items = roomItems(key).filter(i => DESK_KINDS.has(i.f));
  if (!items.length) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const votes: Record<number, number> = {};
  for (const i of items) {
    const s = sizeOf(i.f), side = i.r % 180 === 0, hw = (side ? s.w : s.d) / 2, hd = (side ? s.d : s.w) / 2;
    x0 = Math.min(x0, i.x - hw); x1 = Math.max(x1, i.x + hw); y0 = Math.min(y0, i.y - hd); y1 = Math.max(y1, i.y + hd);
    votes[i.r] = (votes[i.r] || 0) + 1;
  }
  const r = +Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
  return { items, x0, y0, x1, y1, r };
}
/** Where the desks of a style would go: a grid in the same block, every desk facing the same way as now. */
function deskPlan(key: string, style: string) {
  const B = deskBlock(key), st = DESK_STYLES[style]; if (!B || !st) return null;
  const side = B.r % 180 === 0; // facing along y (0/180) or along x (90/270)
  // u runs along the row (shared walls), v runs front to back (desk depth plus the aisle)
  const [u0, u1, v0, v1] = side ? [B.x0, B.x1, B.y0, B.y1] : [B.y0, B.y1, B.x0, B.x1];
  const pu = st.w, pv = st.d + st.aisle;
  // the old rows had an aisle in front of the last row too; count it so the same block fits as many rows
  const old = sizeOf(B.items[0].f) as any, span = v1 - v0 + (old.aisle ?? 1.7);
  const nu = Math.max(1, Math.floor((u1 - u0 + 0.02) / pu)), nv = Math.max(1, Math.floor(span / pv));
  const cu = (u0 + u1) / 2, out: { x: number; y: number }[] = [];
  // rows sit at the back of each band, so the aisle ends up in front of each desk (on the chair side)
  const back = B.r === 0 || B.r === 270 ? 1 : -1; // which way "behind the desk" points along v
  for (let j = 0; j < nv; j++) {
    const vc = back > 0 ? v1 - st.d / 2 - j * pv : v0 + st.d / 2 + j * pv;
    for (let i = 0; i < nu; i++) { const uc = cu + (i - (nu - 1) / 2) * pu; out.push(side ? { x: uc, y: vc } : { x: vc, y: uc }); }
  }
  return { B, at: out, r: B.r };
}
/** What switching to a style would mean: seats before and after, and the net cost (new desks, old ones sold at half). */
export function deskStyleQuote(style: string, key = roomKey('office')) {
  const P = deskPlan(key, style); if (!P) return null;
  const f = FURN_BY_ID[style], seatsOf = (fid: string) => (FURN_BY_ID[fid]?.seats || []).length;
  const before = P.B.items.reduce((a, i) => a + seatsOf(i.f), 0), after = P.at.length * seatsOf(style);
  const buy = P.at.length * f.price, sell = P.B.items.reduce((a, i) => a + Math.round((FURN_BY_ID[i.f]?.price || 0) * 0.5), 0);
  const now = P.B.items.every(i => i.f === style);
  return { before, after, cost: buy - sell, n: P.at.length, now };
}
/** The current style, when every work desk is one kind. */
export function deskStyleNow(key = roomKey('office')) { const B = deskBlock(key); if (!B) return ''; const f = B.items[0].f; return B.items.every(i => i.f === f) ? f : 'mixed'; }
export function setDeskStyle(style: string, key = roomKey('office')): string {
  const S = G.S as any, P = deskPlan(key, style), q = deskStyleQuote(style, key), f = FURN_BY_ID[style];
  if (!P || !q || !f) return 'There are no work desks on this floor to change.';
  if (q.now) return '';
  if (q.cost > 0 && S.cash < q.cost) return `Refitting the floor costs ${money(q.cost)}.`;
  const gone = new Set(P.B.items.map(i => i.u)), A = asg();
  for (const k of Object.keys(A)) if (gone.has(k.split('#')[0])) delete A[k];
  rooms()[key].items = roomItems(key).filter(i => !gone.has(i.u)).concat(P.at.map(p => ({ u: G.rng.id(), f: style, x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100, r: P.r })));
  post(S, { d: S.day, a: 'facilities', pl: -q.cost, cash: -q.cost, m: `Office refit: ${DESK_STYLES[style].name.toLowerCase()}` });
  log(`The office was refitted with ${DESK_STYLES[style].name.toLowerCase()}: ${q.after} seats (was ${q.before}) for ${money(q.cost)}.`);
  toast(`Refitted with ${DESK_STYLES[style].name.toLowerCase()}`);
  changed(); return '';
}
