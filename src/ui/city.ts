// @ts-nocheck
// GovCon Tycoon: the drivable D.C. map. The ground (roads, water, parks) is painted on the canvas
// in cached chunks; buildings, landmarks, trees and cars are Blender sprites from assets/city.
import { startGPU } from './gpu/renderer';
import { benchRunning } from './c3/bench';
import * as A from '../api';
import { sfx, audioTick, footstep } from './audio';
import { currentWeather } from './weather';
import { UI } from './hooks';
import { drawChar, preload, walkFrame, rbOf } from './sprites';
import { City3D } from './city3d';
import { airportLayout, DC_PLAN, planFor } from '../config/cityplan';
import { openDealer } from './dealer';
import { carPlace } from './c3/carshop';
import { OnFoot } from './c3/onfoot';
import { StreetEvents } from './c3/streetevents';
import { drawMap, mapFrom3D, mapFromGrid, mapClick, mapHover, mapDragStart, mapDragEnd, mapWheel, bigMapOpen, toggleBigMap, toggleMinimap, currentRoute, setTravelHook } from './minimap';
const { G, CAR_MODELS, CAR_COLORS, BUYERS, AGENCIES } = A as any;
let BLOCKS, MEGAS, PLACES, GRID, MAP, RIVER, CUR = null;
/** Switch the map to a city. Rebuilds roads, sprites and places, and drops cached ground tiles. */
export function useCity(id) {
  const c = A.cityOf(id); if (CUR === c && C.places) return c;
  CUR = c; ({ blocks: BLOCKS, megas: MEGAS, places: PLACES, grid: GRID, map: MAP, river: RIVER } = c);
  C.chunks.clear(); C.ai = []; C.peds = [];
  if (C.meta) build(); return c;
}

const ROOT = 'assets/city/';
const C: any = { meta: null, imgs: new Map(), cars: new Map(), chunks: new Map(), zoom: 0.4, keys: {}, t: 0 };
export const CITY = C;
const S2 = Math.SQRT1_2, KX = S2, KY = 0.35355, KZ = 0.866;
let PPM = 20;
const P = (x, y, z = 0) => [(x + y) * KX * PPM, (x - y) * KY * PPM - z * KZ * PPM];
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- loading ----------
export async function loadCity() {
  if (C.meta) return C.meta;
  try { C.meta = await (await fetch(ROOT + 'city.json')).json(); } catch { C.meta = { ppm: 20, buildings: {}, cars: {} }; }
  PPM = C.meta.ppm || 20; useCity(G.S?.city); if (!C.places) build(); return C.meta;
}
function img(name) {
  let im = C.imgs.get(name);
  if (!im) { im = new Image(); im.src = ROOT + name + '.webp'; C.imgs.set(name, im); }
  return im.complete && im.naturalWidth ? im : null;
}

// ---------- map geometry ----------
const bx0 = i => 18 + i * GRID.pitch, by0 = j => 18 + j * GRID.pitch;
const node = (i, j) => [i * GRID.pitch + 9, j * GRID.pitch + 9];
function megaRect(m) { return [bx0(m.i0), by0(m.j0), bx0(m.i1) + 72, by0(m.j1) + 72]; }
function lotRect(b, k) {
  const x0 = bx0(b.i), y0 = by0(b.j);
  if (k < 0) return [x0, y0, x0 + 72, y0 + 72];
  if (b.wide) return [x0, y0 + k * 36, x0 + 72, y0 + k * 36 + 36];
  return [x0 + (k & 1) * 36, y0 + (k >> 1) * 36, x0 + (k & 1) * 36 + 36, y0 + (k >> 1) * 36 + 36];
}
const blockAt = (i, j) => BLOCKS.find(b => b.i === i && b.j === j);
const inR = (x, y, r, pad = 0) => x >= r[0] - pad && x <= r[2] + pad && y >= r[1] - pad && y <= r[3] + pad;

function build() {
  // open water: water blocks grow over the roads between them (and past the map edge)
  const wet = (i, j) => i < 0 || j < 0 || i >= GRID.cols || j >= GRID.rows || blockAt(i, j)?.kind === 'water';
  C.water = [];
  for (const b of BLOCKS) if (b.kind === 'water') {
    const r = lotRect(b, -1), ext = (i, j) => wet(i, j) ? (i < 0 || j < 0 || i >= GRID.cols || j >= GRID.rows ? 80 : 18) : 0;
    C.water.push([r[0] - ext(b.i - 1, b.j), r[1] - ext(b.i, b.j - 1), r[2] + ext(b.i + 1, b.j), r[3] + ext(b.i, b.j + 1)]);
  }
  for (let i = 0; i <= GRID.cols; i++) for (let j = 0; j <= GRID.rows; j++) if (wet(i - 1, j - 1) && wet(i, j - 1) && wet(i - 1, j) && wet(i, j) && [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]].some(([a, b]) => blockAt(a, b)?.kind === 'water')) {
    const [x, y] = node(i, j); C.water.push([x - 10, y - 10, x + 10, y + 10]);
  }
  // road graph
  const edges = new Map(), adj = new Map();
  const key = (a, b) => a + '|' + b;
  const blocked = (x, y) => MEGAS.some(m => inR(x, y, megaRect(m), -1));
  for (let i = 0; i <= GRID.cols; i++) for (let j = 0; j <= GRID.rows; j++) {
    const [x, y] = node(i, j);
    const tryEdge = (i2, j2) => {
      if (i2 > GRID.cols || j2 > GRID.rows) return;
      const [x2, y2] = node(i2, j2), mx = (x + x2) / 2, my = (y + y2) / 2;
      if (blocked(mx, my)) return;
      const river = mx > RIVER.x0 && mx < RIVER.x1;
      if (river && (j2 !== j || !RIVER.bridges.includes(j))) return;
      if ([x, x2].some(xx => xx > RIVER.x0 && xx < RIVER.x1) && !river) return;
      if (!(river && RIVER.bridges.includes(j)) && C.water.some(r => inR(mx, my, r, -0.5))) return;
      const a = i + ',' + j, b = i2 + ',' + j2;
      edges.set(key(a, b), { a, b, x, y, x2, y2, bridge: river });
      (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a);
    };
    tryEdge(i + 1, j); tryEdge(i, j + 1);
  }
  C.edges = [...edges.values()]; C.adj = adj;
  // solids: buildings and landmarks
  const solids = [], sprites = [];
  const addB = (model, r, inset = 2) => {
    const cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2;
    sprites.push({ model, x: cx, y: cy, foot: [r[0] + inset, r[1] + inset, r[2] - inset, r[3] - inset] });
    solids.push([r[0] + inset + 1, r[1] + inset + 1, r[2] - inset - 1, r[3] - inset - 1]);
  };
  const TREES = (CUR && CUR.trees) || ['tree_a', 'tree_b', 'tree_c'];
  const addTree = (x, y, n) => sprites.push({ model: TREES[Math.abs(n) % TREES.length], x, y, foot: [x - 1, y - 1, x + 1, y + 1], tree: true });
  for (const b of BLOCKS) {
    if (b.kind === 'water') continue;
    if (b.kind === 'beach') { if (b.monument) { const r = lotRect(b, -1); addB(b.monument, [r[0] + 18, r[1] + 4, r[2] - 18, r[3] - 4], 2); } continue; }
    if (b.kind === 'park') {
      const n = b.trees || 8, r = lotRect(b, -1);
      for (let t = 0; t < n; t++) { if (b.monument) { const h1 = hash(b.i * 97 + b.j * 13 + t), h2 = hash(b.i * 31 + b.j * 71 + t * 7), x = r[0] + 6 + h1 * 60, y = r[1] + 6 + h2 * 60; if (Math.hypot(x - r[0] - 36, y - r[1] - 36) < 24) continue; } const h1 = hash(b.i * 97 + b.j * 13 + t), h2 = hash(b.i * 31 + b.j * 71 + t * 7); const x = r[0] + 6 + h1 * 60, y = r[1] + 6 + h2 * 60; if (Math.abs(x - (r[0] + 36)) < 5 || Math.abs(y - (r[1] + 36)) < 5) continue; if (b.name === 'The Monument' && Math.hypot(x - r[0] - 36, y - r[1] - 36) < 24) continue; if (b.name === 'Potomac Links' && b.j === 3 && Math.hypot(x - r[0] - 36, y - r[1] - 36) < 22) continue; addTree(x, y, t); }
      if (b.name === 'The Monument') addB('obelisk', [r[0] + 16, r[1] + 16, r[2] - 16, r[3] - 16], 12);
      if (b.monument) addB(b.monument, [r[0] + 18, r[1] + 18, r[2] - 18, r[3] - 18], 4);
      if (b.name === 'Potomac Links' && b.j === 3) addB('clubhouse', [r[0] + 18, r[1] + 18, r[2] - 18, r[3] - 18], 2);
      continue;
    }
    (b.lots || []).forEach((m, k) => {
      const r = lotRect(b, k);
      if (!m) { for (let t = 0; t < 3; t++) addTree(r[0] + 8 + hash(b.i + k * 5 + t) * 20, r[1] + 8 + hash(b.j + k * 3 + t * 9) * 20, t + k); return; }
      if (m.endsWith('_w')) { addB(m.slice(0, -2), [r[0], r[1], r[0] + 36, r[3]]); addTree(r[0] + 50, r[1] + 12, k); addTree(r[0] + 62, r[1] + 24, k + 1); return; }
      addB(m, r);
    });
    // street trees along the camera-facing sidewalks
    const r = lotRect(b, -1);
    for (let t = 0; t < 4; t++) addTree(r[0] + 6 + t * 20, r[1] + 1.2, t + b.i);
  }
  for (const m of MEGAS) { const r = megaRect(m), cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2, bd = C.meta.buildings[m.model] || { fw: 120, fd: 80 };
    addB(m.model, [cx - bd.fw / 2, cy - bd.fd / 2, cx + bd.fw / 2, cy + bd.fd / 2], m.id === 'pentagon' ? 22 : 12);
    if (m.id === 'capitol') for (let t = 0; t < 14; t++) addTree(r[0] + 4 + hash(t) * 154, r[1] + (t % 2 ? 4 : 158), t); }
  C.solids = solids;
  C.sprites = sprites.sort((a, b) => (a.x - a.y) - (b.x - b.y));
  // places: entrance points on the road beside each lot
  setTimeout(() => { if (C.wantTarget) { const t = C.wantTarget; C.wantTarget = null; cityTarget(t); } }, 0);
  syncHomeDef();
  C.places = PLACES.map(placeOf);
  buildMinimap();
}
// [homes] the 'home' place follows wherever you live now (src/sim/homes.ts): Clarendon studio, Dupont, the Wharf, Capitol Hill, Kalorama
function syncHomeDef() {
  const h = PLACES && PLACES.find(p => p.id === 'home'); if (!h || !G.S || (CUR && CUR.id !== 'dc')) return false;
  const d = A.homeDef(A.myHome().id); if (h.at[0] === d.at[0] && h.at[1] === d.at[1] && h.at[2] === d.at[2] && h.name === d.place) return false;
  h.at = d.at.slice(); h.name = d.place; h.blurb = `Your home: ${d.name}, ${d.hood}.`; return true;
}
export function syncHomePlace() {
  if (!syncHomeDef() || !C.places) return;
  const i = C.places.findIndex(p => p.id === 'home'); if (i < 0) return;
  Object.assign(C.places[i], placeOf(PLACES.find(p => p.id === 'home')));
  C.mapPlacesSrc = null;
  const r = C3 && C3.places && C3.places.find(q => q.id === 'home'); if (r) { r.x = C.places[i].ex; r.z = C.places[i].ey; r.name = C.places[i].name; r.ring.position.set(r.x, 0.25, r.z); }
}
function placeOf(p) {
  {
    let r, side = 'S';
    // [cars] the 3D airport sits beyond the map edge, at the terminal curb (src/config/cityplan.ts airportLayout); the 2D map keeps the old terminal lot
    // other cities: their 3D airport sits north of the map like D.C.'s
    if (p.kind === 'airport' && p.at !== 'airport' && CUR && CUR.id !== 'dc' && use3d() && !C.no3d) {
      const pl = planFor({ id: CUR.id, grid: GRID, river: RIVER, megas: MEGAS || [] } as any), ap = pl.airport ? airportLayout(pl.airport) : null;
      if (ap) return { ...p, ex: ap.curb[0], ey: ap.curb[1], cx: ap.curb[0], cy: ap.curb[1] - 30, side: 'S' };
    }
    if (p.at === 'airport') { const ap = (CUR?.id === 'dc' || !CUR) && use3d() && !C.no3d ? airportLayout(DC_PLAN.airport) : null; if (ap) return { ...p, ex: ap.curb[0], ey: ap.curb[1], cx: ap.curb[0], cy: ap.curb[1] - 30, side: 'S' }; r = lotRect(blockAt(0, 1), 1); }
    else if (typeof p.at === 'string') { const m = MEGAS.find(q => q.id === p.at); r = megaRect(m); }
    else { const [i, j, k] = p.at, b = blockAt(i, j); r = lotRect(b, k); if (k >= 0) side = b.wide ? (k === 0 ? 'S' : 'E') : (k < 2 ? 'S' : k === 3 ? 'E' : 'W'); }
    const cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2;
    const e = side === 'S' ? [cx, r[1] - 6] : side === 'E' ? [r[2] + 6, cy] : [r[0] - 6, cy];
    return { ...p, ex: e[0], ey: e[1], cx, cy, side };
  }
}
function solidAt(x, y) {
  if (x < 1 || y < 1 || x > MAP.w - 1 || y > MAP.h - 1) return true;
  const onBridge = RIVER.bridges.some(j => y > j * GRID.pitch + 1 && y < j * GRID.pitch + 17) && x > RIVER.x0 - 20 && x < RIVER.x1 + 20;
  if (x > RIVER.x0 && x < RIVER.x1 && !onBridge) return true;
  if (!onBridge && C.water.some(r => inR(x, y, r))) return true;
  for (const r of C.solids) if (inR(x, y, r)) return true;
  return false;
}

// ---------- ground painting ----------
const COL = { grass: '#6f8d55', park: '#78a35b', road: '#4a4e54', walk: '#cbc5b8', pad: '#b9b3a6', water: '#3d6f91', bank: '#a59d86', lane: '#e9e3cf', yellow: '#d9b545', plaza: '#d4cdbd', lot: '#5d6168', bridge: '#8a8f96' };
function poly(ctx, pts, fill) { ctx.beginPath(); pts.forEach(([x, y], i) => { const [sx, sy] = P(x, y); i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); }); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
const rect = (ctx, r, fill) => poly(ctx, [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]], fill);
function paintGround(ctx, view) {
  // view: [sx0, sy0, sx1, sy1] in 1x screen px; skip shapes far outside
  const vis = (r) => { const c = [P(r[0], r[1]), P(r[2], r[1]), P(r[2], r[3]), P(r[0], r[3])]; const xs = c.map(q => q[0]), ys = c.map(q => q[1]); return Math.max(...xs) >= view[0] && Math.min(...xs) <= view[2] && Math.max(...ys) >= view[1] && Math.min(...ys) <= view[3]; };
  rect(ctx, [-60, -60, MAP.w + 60, MAP.h + 60], COL.grass);
  // river with banks
  const rv = [RIVER.x0, -60, RIVER.x1, MAP.h + 60];
  if (vis(rv)) {
    rect(ctx, [RIVER.x0 - 2, -60, RIVER.x1 + 2, MAP.h + 60], COL.bank); rect(ctx, rv, COL.water);
    ctx.globalAlpha = 0.16; for (let k = 0; k < 40; k++) { const y = (k * 37) % (MAP.h + 100) - 50, x = RIVER.x0 + 8 + hash(k) * 56; rect(ctx, [x, y, x + 9, y + 1.2], '#d6e6f0'); } ctx.globalAlpha = 1;
  }
  // open water (coasts, lakes)
  for (const r of C.water) if (vis(r)) rect(ctx, [r[0] - 2, r[1] - 2, r[2] + 2, r[3] + 2], COL.bank);
  for (const r of C.water) if (vis(r)) rect(ctx, r, COL.water);
  ctx.globalAlpha = 0.14; for (const r of C.water) if (vis(r) && r[2] - r[0] > 40) for (let k = 0; k < 6; k++) { const x = r[0] + 6 + hash(r[0] + k) * (r[2] - r[0] - 20), y = r[1] + 6 + hash(r[1] + k * 3) * (r[3] - r[1] - 12); rect(ctx, [x, y, x + 9, y + 1.2], '#d6e6f0'); } ctx.globalAlpha = 1;
  // blocks
  for (const b of BLOCKS) {
    if (b.kind === 'water') continue;
    if (b.kind === 'beach') { const r = lotRect(b, -1); if (!vis(r)) continue; rect(ctx, [r[0] - 9, r[1] - 9, r[2] + 9, r[3] + 9], '#e6d6a8'); ctx.globalAlpha = 0.25; for (let k = 0; k < 8; k++) { const x = r[0] + hash(b.i * 7 + k) * 66, y = r[1] + hash(b.j * 11 + k) * 66; rect(ctx, [x, y, x + 2.5, y + 2.5], k % 2 ? '#d9583d' : '#3f7fb5'); } ctx.globalAlpha = 1; continue; }
    const r = lotRect(b, -1); if (!vis(r)) continue;
    rect(ctx, r, COL.walk);
    const inner = [r[0] + 3, r[1] + 3, r[2] - 3, r[3] - 3];
    if (b.kind === 'park') {
      rect(ctx, inner, b.name === 'Potomac Links' ? '#83b062' : COL.park);
      if (b.name === 'Potomac Links') { ctx.globalAlpha = 0.18; for (let s = 0; s < 6; s++) rect(ctx, [inner[0], inner[1] + s * 11, inner[2], inner[1] + s * 11 + 5.5], '#ffffff'); ctx.globalAlpha = 1; }
      else { rect(ctx, [r[0] + 34, inner[1], r[0] + 38, inner[3]], COL.plaza); rect(ctx, [inner[0], r[1] + 34, inner[2], r[1] + 38], COL.plaza); }
      if (b.name === 'The Monument') { ctx.beginPath(); for (let a = 0; a <= 24; a++) { const [sx, sy] = P(r[0] + 36 + Math.cos(a / 24 * 6.283) * 22, r[1] + 36 + Math.sin(a / 24 * 6.283) * 22); a ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); } ctx.fillStyle = COL.plaza; ctx.fill(); }
    } else {
      rect(ctx, inner, COL.pad);
      (b.lots || []).forEach((m, k) => { if (!m) { const q = lotRect(b, k); rect(ctx, [q[0] + 4, q[1] + 4, q[2] - 4, q[3] - 4], COL.park); } else if (m.endsWith('_w')) { const q = lotRect(b, k); rect(ctx, [q[0] + 38, q[1] + 3, q[2] - 3, q[3] - 3], COL.plaza); } });
    }
  }
  for (const m of MEGAS) { const r = megaRect(m); if (!vis(r)) continue; rect(ctx, r, COL.walk); rect(ctx, [r[0] + 3, r[1] + 3, r[2] - 3, r[3] - 3], m.ground === 'lot' ? COL.lot : COL.park);
    if (m.ground === 'lot') { ctx.globalAlpha = 0.35; for (let s = 0; s < 30; s++) rect(ctx, [r[0] + 6 + s * 5.4, r[1] + 6, r[0] + 6.25 + s * 5.4, r[1] + 16], '#e9e3cf'); ctx.globalAlpha = 1; }
    else { rect(ctx, [r[0] + 70, r[1] + 3, r[0] + 92, r[3] - 3], COL.plaza); } }
  // roads: node squares and edges
  for (const e of C.edges) {
    const h = e.y === e.y2, r = h ? [e.x - 9, e.y - 9, e.x2 + 9, e.y + 9] : [e.x - 9, e.y - 9, e.x + 9, e.y2 + 9];
    if (!vis(r)) continue;
    if (e.bridge) { rect(ctx, [r[0], r[1] - 1.5, r[2], r[3] + 1.5], COL.bridge); }
    rect(ctx, r, COL.road);
  }
  for (const e of C.edges) {
    const h = e.y === e.y2, r = h ? [e.x - 9, e.y - 9, e.x2 + 9, e.y + 9] : [e.x - 9, e.y - 9, e.x + 9, e.y2 + 9];
    if (!vis(r)) continue;
    // centre line (double yellow) and white lane dashes
    if (h) { rect(ctx, [e.x + 11, e.y - 0.35, e.x2 - 11, e.y - 0.1], COL.yellow); rect(ctx, [e.x + 11, e.y + 0.1, e.x2 - 11, e.y + 0.35], COL.yellow);
      for (let x = e.x + 13; x < e.x2 - 13; x += 9) { rect(ctx, [x, e.y - 4.6, x + 3, e.y - 4.4], COL.lane); rect(ctx, [x, e.y + 4.4, x + 3, e.y + 4.6], COL.lane); }
      for (const xx of [e.x + 10, e.x2 - 13]) for (let s = 0; s < 7; s++) rect(ctx, [xx, e.y - 8 + s * 2.4, xx + 3, e.y - 7 + s * 2.4], COL.lane);
    } else { rect(ctx, [e.x - 0.35, e.y + 11, e.x - 0.1, e.y2 - 11], COL.yellow); rect(ctx, [e.x + 0.1, e.y + 11, e.x + 0.35, e.y2 - 11], COL.yellow);
      for (let y = e.y + 13; y < e.y2 - 13; y += 9) { rect(ctx, [e.x - 4.6, y, e.x - 4.4, y + 3], COL.lane); rect(ctx, [e.x + 4.4, y, e.x + 4.6, y + 3], COL.lane); }
      for (const yy of [e.y + 10, e.y2 - 13]) for (let s = 0; s < 7; s++) rect(ctx, [e.x - 8 + s * 2.4, yy, e.x - 7 + s * 2.4, yy + 3], COL.lane);
    }
  }
}
const CH = 512;
function chunk(cx, cy, z) {
  const k = cx + ',' + cy + ',' + z;
  let c = C.chunks.get(k); if (c) { C.chunks.delete(k); C.chunks.set(k, c); return c; }
  c = document.createElement('canvas'); c.width = CH; c.height = CH;
  const ctx = c.getContext('2d'), s = z; // chunk in zoomed screen px
  ctx.setTransform(s, 0, 0, s, -cx * CH, -cy * CH);
  paintGround(ctx, [cx * CH / s - 20, cy * CH / s - 20, (cx + 1) * CH / s + 20, (cy + 1) * CH / s + 20]);
  C.chunks.set(k, c); while (C.chunks.size > 90) C.chunks.delete(C.chunks.keys().next().value);
  return c;
}

// ---------- cars ----------
function hexc(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
function carSheet(model, color) {
  const k = model + color; let c = C.cars.get(k); if (c) return c === 'loading' ? null : c;
  const im = img('car_' + model); if (!im) return null;
  const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, im.width, im.height), p = d.data, body = hexc(color);
  const pal = { 5: body, 3: [70, 92, 112], 8: [34, 35, 38], 2: [255, 248, 228], 7: [196, 44, 36], 9: [246, 243, 236] };
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue; const id = Math.round(p[i + 1] / 20);
    if (!id) { p[i] = 18; p[i + 1] = 22; p[i + 2] = 30; continue; } // baked shadow
    const col = pal[id] || [128, 128, 128], k2 = p[i] / 196;
    p[i] = Math.min(255, col[0] * k2); p[i + 1] = Math.min(255, col[1] * k2); p[i + 2] = Math.min(255, col[2] * k2);
  }
  x.putImageData(d, 0, 0); C.cars.set(k, cv); return cv;
}
// Kenney kit sheets: colour render on top, paint mask below. Untinted models draw straight from the
// image; tinted ones are recoloured one frame at a time (a whole sheet per colour costs too much memory).
const kitFrames = new Map();
const kitRef = new Map();
function kitFrame(im, m, model, color, i) {
  if (!m.tint) return { src: im, sx: i * m.w };
  const key = model + color + i; let f = kitFrames.get(key);
  if (f) { kitFrames.delete(key); kitFrames.set(key, f); return f; }
  const w = m.w, h = m.h;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h * 2; const x = cv.getContext('2d', { willReadFrequently: true });
  x.drawImage(im, i * w, 0, w, h * 2, 0, 0, w, h * 2);
  const all = x.getImageData(0, 0, w, h * 2).data, d = x.getImageData(0, 0, w, h), p = d.data, off = w * h * 4, body = hexc(color);
  let ref = kitRef.get(model);
  if (!ref) {   // the bright end of the painted pixels
    const ls = []; for (let j = 0; j < off; j += 16) if (all[off + j] > 128 && p[j + 3] > 200) ls.push(Math.max(p[j], p[j + 1], p[j + 2]));
    ls.sort((a, b) => a - b); ref = ls.length ? ls[Math.floor(ls.length * 0.8)] : 220; kitRef.set(model, ref);
  }
  for (let j = 0; j < off; j += 4) {
    const t = all[off + j] / 255; if (!t || !p[j + 3]) continue;
    const k2 = Math.max(p[j], p[j + 1], p[j + 2]) / ref;
    for (let c = 0; c < 3; c++) p[j + c] = p[j + c] * (1 - t) + Math.min(255, body[c] * k2 * 1.04) * t;
  }
  cv.height = h; x.putImageData(d, 0, 0);
  f = { src: cv, sx: 0 }; kitFrames.set(key, f);
  while (kitFrames.size > 140) kitFrames.delete(kitFrames.keys().next().value);
  return f;
}
// Is (x, y) inside the convex hull of these screen points (grown by pad pixels)? Used to fade only buildings that really cover the car.
function inHull(pts, x, y, pad = 0) {
  const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  const H = lo.slice(0, -1).concat(up.slice(0, -1));
  for (let i = 0; i < H.length; i++) { const a = H[i], b = H[(i + 1) % H.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (cr(a, b, [x, y]) / L < -pad) return false; }
  return true;
}
const CAR_SCALE = 1.45; // cars and people are drawn larger than life so they read next to tall buildings
function drawCar(ctx, car, sx, sy, z, d = 0) {
  const m = C.meta.cars[car.model]; if (!m) return;
  // frame i shows heading -90 - 22.5 i degrees (world)
  const deg = car.a * 180 / Math.PI; const i = ((Math.round((-90 - deg) / 22.5) % 16) + 16) % 16;
  const s = z * PPM / m.ppm * CAR_SCALE;
  let src, fx;
  if (m.kit) {
    const im = img('car_' + car.model); if (!im) return; const f = kitFrame(im, m, car.model, car.color, i); src = f.src; fx = f.sx;
    if (d) { src = dimmed('c' + car.model + (m.tint ? car.color : '') + i, m.w, m.h, d, c => c.drawImage(f.src, f.sx, 0, m.w, m.h, 0, 0, m.w, m.h)); fx = 0; }
  }
  else { src = carSheet(car.model, car.color); if (!src) return; fx = i * m.w; }
  ctx.drawImage(src, fx, 0, m.w, m.h, sx - m.ox * s, sy - m.oy * s, m.w * s, m.h * s);
}

// ---------- traffic ----------
const TRAFFIC = ['sedan', 'sedan', 'sedan', 'suv', 'suv', 'lux', 'hatch', 'pickup', 'van', 'coupe', 'taxi', 'taxi', 'delivery', 'police', 'sedan', 'suv', 'delivery', 'hatch', 'sedan', 'lux', 'van', 'suv', 'garbage', 'ambulance', 'fire'];
function spawnTraffic(n) {
  C.ai = [];
  for (let k = 0; k < n; k++) newAI(true);
}
function newAI(anywhere) {
  const near = C.edges.filter(e => { const d = Math.hypot((e.x + e.x2) / 2 - C.car.x, (e.y + e.y2) / 2 - C.car.y); const dp = Math.hypot((e.x + e.x2) / 2 - C.car.x, (e.y + e.y2) / 2 - C.car.y); return dp > 30 && (anywhere ? d < 240 : d > 170 && d < 260); });
  const e = near[Math.floor(Math.random() * near.length)]; if (!e) return;
  const fwd = Math.random() < 0.5, model = TRAFFIC[Math.floor(Math.random() * TRAFFIC.length)];
  C.ai.push({ from: fwd ? e.a : e.b, to: fwd ? e.b : e.a, t: Math.random() * 60, v: 0, vmax: ['garbage', 'fire', 'delivery'].includes(model) ? 8 : 9 + Math.random() * 4, model, color: model === 'taxi' ? '#e0b62e' : CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)] });
}
const nodeXY = k => { const [i, j] = k.split(',').map(Number); return node(i, j); };
function aiPos(c) {
  const [x0, y0] = nodeXY(c.from), [x1, y1] = nodeXY(c.to), L = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / L, dy = (y1 - y0) / L;
  // drive on the right: right of heading (dx, dy) is (dy, -dx)
  return { x: x0 + dx * c.t + dy * 4.5, y: y0 + dy * c.t - dx * 4.5, a: Math.atan2(dy, dx), L, dx, dy };
}
function updateAI(dt) {
  for (const c of C.ai) {
    const p = aiPos(c);
    // brake for the player or a car ahead in the same lane
    let blocked = false;
    const ahead = (x, y) => { const rx = x - p.x, ry = y - p.y, f = rx * p.dx + ry * p.dy, side = Math.abs(rx * p.dy - ry * p.dx); return f > 0 && f < (['garbage', 'fire', 'delivery'].includes(c.model) ? 16 : 12) && side < 2.6; };
    if (ahead(C.car.x, C.car.y)) blocked = true;
    else if (C.peds.some(q => q.cross && ahead(q.x, q.y))) blocked = true; // let people finish crossing
    else for (const o of C.ai) { if (o === c) continue; const q = o.p || aiPos(o); if (ahead(q.x, q.y)) { blocked = true; break; } }
    c.wait = blocked ? (c.wait || 0) + dt : 0; if (c.wait > 5) { blocked = false; c.ghost = 2.5; } // stuck too long: slip past instead of shoving
    if (c.ghost > 0) c.ghost -= dt;
    c.v = blocked ? Math.max(0, c.v - 14 * dt) : Math.min(c.vmax, c.v + 4 * dt);
    c.t += c.v * dt;
    if (c.t >= p.L) {
      const opts = (C.adj.get(c.to) || []).filter(n => n !== c.from);
      const next = opts.length ? opts[Math.floor(Math.random() * opts.length)] : c.from;
      c.from = c.to; c.to = next; c.t = 0;
    }
    c.p = aiPos(c);
    if (Math.hypot(c.p.x - C.car.x, c.p.y - C.car.y) > 290) { c.dead = true; }
  }
  const before = C.ai.length; C.ai = C.ai.filter(c => !c.dead);
  for (let k = C.ai.length; k < before; k++) newAI(false);
}

// ---------- pedestrians ----------
// How busy the sidewalks are: rush hours and lunch are crowded, late night is nearly empty, bad weather thins it out.
function crowdTarget() {
  const h = G.S.hour, wx = currentWeather();
  let f = h < 6 ? 0.12 : h < 7.5 ? 0.45 : h < 9.5 ? 1.25 : h < 11.5 ? 0.85 : h < 13.5 ? 1.2 : h < 16.5 ? 0.85 : h < 18.5 ? 1.3 : h < 21 ? 0.75 : h < 23 ? 0.4 : 0.18;
  if (wx.kind === 'rain' || wx.kind === 'snow') f *= 0.6; else if (wx.kind === 'storm') f *= 0.35;
  return Math.round(90 * f);
}
function spawnPeds(n) {
  C.looks = C.looks || Array.from({ length: 28 }, (_, k) => A.makeLook(() => hash(k * 13.1 + (C.lk = (C.lk || 0) + 1))));
  preload(C.looks);
  C.peds = [];
  const t = Math.min(n, crowdTarget());
  for (let k = 0; k < t; k++) newPed(true);
}
function newPed(anywhere) {
  const bs = BLOCKS.filter(b => b.kind !== 'water' && Math.hypot(bx0(b.i) + 36 - C.car.x, by0(b.j) + 36 - C.car.y) < (anywhere ? 170 : 220));
  const b = bs[Math.floor(Math.random() * bs.length)]; if (!b) return;
  const r = lotRect(b, -1), side = Math.floor(Math.random() * 4), t = Math.random() * 72;
  const pts = [[r[0] + t, r[1] + 1.3, 1, 0], [r[2] - 1.3, r[1] + t, 0, 1], [r[0] + t, r[3] - 1.3, -1, 0], [r[0] + 1.3, r[1] + t, 0, -1]][side];
  const sgn = Math.random() < 0.5 ? 1 : -1, sp = 1.0 + Math.random() * 0.7;
  const look = C.looks[Math.floor(Math.random() * C.looks.length)];
  C.peds.push({ x: pts[0], y: pts[1], vx: pts[2] * sgn * sp, vy: pts[3] * sgn * sp, r, bi: b.i, bj: b.j, look, wt: Math.random() * 3, stop: 0, next: 4 + Math.random() * 20 });
  // sometimes two people walk together
  if (Math.random() < 0.18) { const q = C.peds[C.peds.length - 1]; C.peds.push({ ...q, x: q.x - Math.sign(q.vx) * 0.9 + Math.abs(Math.sign(q.vy)) * 0.7, y: q.y - Math.sign(q.vy) * 0.9 + Math.abs(Math.sign(q.vx)) * 0.7, look: C.looks[Math.floor(Math.random() * C.looks.length)], wt: q.wt + 0.4, buddy: true }); }
}
function updatePeds(dt) {
  for (const p of C.peds) {
    // pause now and then: a phone call, a shop window, waiting on a friend
    if (p.stop > 0) { p.stop -= dt; continue; }
    p.next -= dt; if (p.next <= 0) { p.next = 8 + Math.random() * 25; if (!p.buddy && Math.random() < 0.5) { p.stop = 1.5 + Math.random() * 4; continue; } }
    // step aside for your car instead of walking into it
    const dc = Math.hypot(p.x - C.car.x, p.y - C.car.y);
    if (dc < 4 && Math.abs(C.car.v) > 2) { p.stop = 0.8; continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.wt += dt;
    if (p.cross) { if (inR(p.x, p.y, p.r)) { p.cross = false; p.vx /= 1.15; p.vy /= 1.15; } }
    else if (p.x < p.r[0] || p.x > p.r[2] || p.y < p.r[1] || p.y > p.r[3]) {
      // at the end of the block: usually cross the street at the crosswalk to the next block, sometimes turn back
      const di = Math.sign(p.vx), dj = Math.sign(p.vy), nb = p.bi != null ? blockAt(p.bi + di, p.bj + dj) : null;
      if (nb && nb.kind !== 'water' && hash(p.bi * 7.3 + p.bj * 13.1 + di * 3.7 + dj * 1.9 + Math.floor(G.S.hour * 4)) < 0.6) { p.cross = true; p.bi = nb.i; p.bj = nb.j; p.r = lotRect(nb, -1); p.vx *= 1.15; p.vy *= 1.15; }
      else { p.vx *= -1; p.vy *= -1; p.x = Math.max(p.r[0], Math.min(p.r[2], p.x)); p.y = Math.max(p.r[1], Math.min(p.r[3], p.y)); }
    }
    if (dc > 240) p.dead = true;
  }
  C.peds = C.peds.filter(p => !p.dead);
  // drift toward the crowd size for this hour, a few people at a time
  const want = crowdTarget();
  if (C.peds.length < want) for (let k = 0; k < Math.min(3, want - C.peds.length); k++) newPed(false);
  else if (C.peds.length > want + 4) { const far = C.peds.reduce((m, p, i) => { const d = Math.hypot(p.x - C.car.x, p.y - C.car.y); return d > m[0] ? [d, i] : m; }, [0, -1]); if (far[0] > 120) C.peds.splice(far[1], 1); }
}
const pedDir = p => Math.abs(p.vx) >= Math.abs(p.vy) ? (p.vx > 0 ? 'se' : 'nw') : (p.vy > 0 ? 'ne' : 'sw');

// ---------- real-time 3D (Three.js) ----------
// The 3D view owns the car physics and traffic; the 2D canvas above it stays transparent and draws
// labels, the GPS banner, minimap and speedometer. Falls back to the sprite city without WebGL.
let C3 = null, C3city = null;
export function use3d() { if (C.no3d) return false; try { return localStorage.getItem('govcon-3d') !== '0'; } catch { return true; } }
export function set3d(on) { try { localStorage.setItem('govcon-3d', on ? '1' : '0'); } catch {} C.no3d = false; if (!on) hide3d(); }
export function hide3d() { const cv = document.getElementById('world3d'); if (cv) cv.style.display = 'none'; }
{ const w = document.getElementById('world'); if (w) startGPU(w); } // [gpu] the new renderer starts asynchronously, long before anyone reaches the city
function get3d() {
  const id = G.S.city || 'dc';
  if (C3 && C3city === id) return C3;
  let cv = document.getElementById('world3d');
  if (!cv) { cv = document.createElement('canvas'); cv.id = 'world3d'; const w = document.getElementById('world'); w.parentNode.insertBefore(cv, w); }
  cv.style.display = 'block';
  try {
    if (C3) C3.dispose();
    C3 = new City3D(cv, { id: G.S.city || 'dc', grid: GRID, river: RIVER, blocks: BLOCKS, megas: MEGAS, dims: C.meta.buildings, places: C.places.map(p => ({ id: p.id, name: p.name, x: p.ex, y: p.ey })) },
      { base: 'assets/car3d/', car: C.car.model, color: C.car.color, traffic: 46 });
    C3city = id; C3.carKey = C.car.model + C.car.color; (window as any).__c3 = C3;
    C3.foot = new OnFoot(C3); C3.events = new StreetEvents(C3, C3.foot); C.foot = false; hookDrag();
    // fetch your own avatar in the background so stepping out of the car is instant
    setTimeout(() => { if (C3 && C3.foot && !C3.foot.loading) C3.foot.load(...footAvatar()); }, 5000);
  } catch (e) { console.error('3D city unavailable', e); C.no3d = true; C3 = null; cv.style.display = 'none'; }
  return C3;
}
function sync3dIn() {
  const c3 = get3d(); if (!c3) return;
  if (!isFinite(C.car.x) || !isFinite(C.car.y)) { const h = C.places.find(p => p.id === 'home') || C.places[0]; if (h) { C.car.x = h.ex; C.car.y = h.ey; } }
  if (!isFinite(C.car.a)) C.car.a = 0;
  const st = c3.st as any; st.x = C.car.x; st.z = C.car.y; st.h = C.car.a; st.vx = st.vz = 0; st.vy = 0; st.r = 0; st.air = false; st.steer = 0; c3.camPos.set(0, 0, 0);
  // start on the road surface under the car (it may have been parked on the viaduct or in the tunnel)
  { const sf = c3.net && c3.net.surfaceAt(st.x, st.z, isFinite(st.y) ? st.y + 0.6 : 0.6); st.y = sf ? sf.y : 0; c3.carY = st.y; }
  if (c3.car) c3.car.visible = true;
  c3.carSys.enter(); // [cars] battery, crank, gearbox mode
  const key = C.car.model + C.car.color; if (c3.ready && c3.carKey !== key) { c3.carKey = key; c3.setPlayerCar(C.car.model, C.car.color); }
}
function update3d(dt, keys) {
  if (benchRunning()) return true; // the speed test holds the city still and draws it itself
  const c3 = get3d(); if (!c3) return false;
  const m = CAR_MODELS[C.car.model] || CAR_MODELS.sedan, s = c3.st, x0 = s.x, z0 = s.z;
  if (c3.ready) { c3.drive(dt, keys, m.top, m.accel); c3.stepAI(dt); } c3.stepPeds(dt);
  const car = C.car; car.x = s.x; car.y = s.z; car.a = s.h; car.v = s.vx * Math.cos(s.h) + s.vz * Math.sin(s.h);
  car.rpm = s.rpm; car.thr = s.thr; car.gear = s.gear;   // the engine sound follows the gearbox
  C.meter = (C.meter || 0) + Math.hypot(s.x - x0, s.z - z0);
  return true;
}
function draw3d(ctx, cw, ch, dpr) {
  if (benchRunning()) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height); return true; }
  const c3 = get3d(); if (!c3) return false;
  document.getElementById('world3d').style.display = 'block';
  c3.camDist = 7 + (1.1 - C.zoom) * 9;
  { const w = currentWeather(); c3.wx = w.kind === 'clear' ? 0 : w.kind === 'cloudy' ? 0.45 : w.kind === 'fog' ? 0.3 : w.kind === 'storm' ? 1 : 0.7; }
  c3.setTarget(C.target ? C.target.ex : null, C.target ? C.target.ey : 0);
  { const rt = C.target ? currentRoute() : null; if (rt !== C.route3d) { C.route3d = rt; c3.setRoute(rt ? rt.pts.slice(1) : null); } }
  c3.render(C.dt || 0.016, G.S.hour);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, cw, ch);
  const car = here(), v = new c3.cam.position.constructor();
  const toS = (x, y, h) => { v.set(x, h, y).project(c3.cam); return v.z < 1 ? [(v.x + 1) / 2 * cw, (1 - v.y) / 2 * ch] : null; };
  ctx.font = '600 12px "Public Sans", sans-serif'; ctx.textAlign = 'center';
  for (const p of C.places) {
    const d = Math.hypot(p.ex - car.x, p.ey - car.y); if (d > 120 && C.target !== p) continue;
    const s = toS(p.ex, p.ey, 4.5); if (!s || s[0] < -80 || s[1] < -80 || s[0] > cw + 80 || s[1] > ch + 80) continue;
    const on = C.near === p, t = p.name, tw = ctx.measureText(t).width + 14;
    ctx.globalAlpha = Math.max(0.35, Math.min(1, 1.4 - d / 120));
    ctx.fillStyle = on || C.target === p ? '#c9a23a' : 'rgba(19,40,74,0.88)'; ctx.beginPath(); ctx.roundRect(s[0] - tw / 2, s[1] - 22, tw, 20, 4); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(t, s[0], s[1] - 8); ctx.globalAlpha = 1;
  }
  if (C.target) {
    const dist = Math.hypot(C.target.ex - car.x, C.target.ey - car.y);
    const S = G.S as any, driving = !C.foot && (S.car || A.rentalHere());
    if (C.run && (C.run.id !== C.target.id || !driving)) C.run = null;
    if (dist < 12) { if (C.run) C.runMsg = { t: 4, msg: A.finishRun(C.target.id, C.target.name, C.run.el, C.run.par, C.run.tk) }; C.run = null; C.target = null; }
    else {
      if (!C.run && driving && !C.runDone?.[C.target.id + ':' + S.day]) { const len = currentRoute()?.len ?? dist; if (len > 150) { C.run = { id: C.target.id, el: 0, par: A.parFor(len), tk: A.ticketCount() }; (C.runDone ||= {})[C.target.id + ':' + S.day] = 1; } }
      if (C.run) C.run.el += C.dt || 0;
      ctx.fillStyle = 'rgba(19,40,74,0.88)'; const t = `${C.target.name} · ${Math.round(currentRoute()?.len ?? dist)} m` + (C.run ? ` · ${Math.floor(C.run.el)}s / par ${C.run.par}s` : ''), tw = ctx.measureText(t).width + 16; ctx.beginPath(); ctx.roundRect(cw / 2 - tw / 2, 50, tw, 24, 5); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(t, cw / 2, 66); }
  }
  if (C.runMsg) { C.runMsg.t -= C.dt || 0.016; if (C.runMsg.t <= 0) C.runMsg = null; else { ctx.font = '600 13px "Public Sans", sans-serif'; const t = C.runMsg.msg, tw = ctx.measureText(t).width + 20; ctx.fillStyle = 'rgba(19,40,74,0.92)'; ctx.beginPath(); ctx.roundRect(cw / 2 - tw / 2, 80, tw, 26, 6); ctx.fill(); ctx.fillStyle = '#f3d98a'; ctx.fillText(t, cw / 2, 97); } }
  ctx.textAlign = 'left'; ctx.font = '700 22px "Public Sans", sans-serif'; ctx.fillStyle = 'rgba(19,40,74,0.85)';
  if (C.foot) { const f = c3.foot, run = f.speed > 2.4; ctx.beginPath(); ctx.roundRect(16, ch - 58, 132, 42, 8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '700 15px "Public Sans", sans-serif'; ctx.fillText(run ? 'Running' : f.speed > 0.2 ? 'Walking' : 'On foot', 28, ch - 32); ctx.font = '600 11px "Public Sans", sans-serif'; ctx.fillStyle = '#c9d3df'; ctx.fillText(`Car ${Math.round(Math.hypot(C.car.x - car.x, C.car.y - car.y))} m away`, 28, ch - 19); return true; }
  c3.carSys.drawHud(ctx, cw, ch); // [cars] dashboard: tach, speed, gear, fuel, temp, warning lights, damage (c3/carhud.ts)
  return true;
}

// ---------- entering and leaving ----------
export function enterCity(spot) {
  const S = G.S; syncHomePlace();
  S.car ||= { model: 'sedan', color: '#2f4a6b' }; S.garage ||= [{ ...S.car }];
  const city = useCity(S.city); toggleBigMap(false);
  if (spot === 'restaurant_door') spot = (S as any).restAt || spot;
  if (spot === 'ballroom_door') spot = (S as any).ballAt || spot;
  if (spot === 'tower_door') spot = (S as any).towerAt || spot;
  const p = (C.places || []).find(q => q.spot === spot || q.id === spot);
  if (p) { S.cx = p.ex; S.cy = p.ey; S.ca = p.side === 'S' ? Math.PI / 2 * -1 + Math.PI : p.side === 'E' ? 0 : Math.PI; }
  if (S.cx == null) { const h = C.places.find(q => q.id === 'home') || C.places.find(q => q.kind === 'airport'); S.cx = h.ex; S.cy = h.ey; S.ca = 0; }
  // face along the road, not into the building
  if (p) S.ca = p.side === 'S' ? 0 : Math.PI / 2;
  const away = (S.city || 'dc') !== A.homeCityOf(); // your car lives in your home city; elsewhere you ride taxis
  // [onfoot] went into a place on foot: come back out on foot at its door, with the car where you parked it
  const rf = C.resumeFoot; C.resumeFoot = null;
  let walkOut = rf && rf.city === (S.city || 'dc') && use3d() && !C.no3d ? { x: S.cx, y: S.cy } : null;
  if (walkOut) { S.cx = rf.x; S.cy = rf.y; S.ca = rf.a; }
  // [chars] out of a building into the 3D city: you come out of its door onto the sidewalk; your car waits at the curb
  else if (p && !away && use3d() && !C.no3d && C.meta) {
    if (!C.car || !C.car.model) C.car = { x: S.cx, y: S.cy, a: S.ca, v: 0, model: S.car.model, color: S.car.color };
    const c3 = get3d(), cs = c3 && curbSpot(c3, p);
    if (cs) { S.cx = cs.x; S.cy = cs.y; S.ca = cs.a; walkOut = { x: cs.dx, y: cs.dy }; }
  }
  { const rent = away && A.rentalHere(); C.car = { x: S.cx, y: S.cy, a: S.ca, v: 0, model: rent ? S.rental.model : away ? 'taxi' : S.car.model, color: rent ? S.rental.color : away ? '#e0b62e' : S.car.color }; }
  C.meter = 0;
  S.scene = 'city';
  if (use3d() && C.meta) { C.loading = null; sync3dIn(); if (C3) { C.ai = []; C.peds = []; } }
  if (C3) { if (C3.foot && C3.foot.active) C3.foot.enter(); C.foot = false; if (C3.events) C3.events.reset(); }
  if (walkOut && C3 && C3.foot) { C.foot = true; C3.foot.load(...footAvatar()); C3.foot.exit(walkOut.x, walkOut.y); if (p && p.side && !rf) { const ox = p.side === 'E' ? 1 : p.side === 'W' ? -1 : 0, oz = p.side === 'S' ? -1 : 0; C3.foot.yaw = Math.atan2(oz, ox); C3.foot.face = Math.atan2(ox, oz); C3.foot.place(); } }
  if (!C3 || C.no3d || !use3d()) { hide3d(); spawnTraffic(70); spawnPeds(80); startLoading(city.label); }
  const pn = document.getElementById('placeName'); if (pn) { pn.textContent = city.label + (away ? ', by taxi' : ''); pn.dataset.base = pn.textContent; }
}
export function placeNear() { return C.near; }
/**
 * [chars] Where to stand and park when you come out of a place: its door (the lot edge behind the entrance point),
 * and a curbside spot on the road in front, facing so the curb is on the passenger side (traffic keeps right).
 */
function curbSpot(c3, p) {
  const out = p.side === 'S' ? [0, -1] : p.side === 'E' ? [1, 0] : [-1, 0], net = c3.net;
  if (!net || !net.surfaceAt || !net.walkableAt) return null;
  // walk out from inside the lot: the first sidewalk is the door step, the first road the curb
  const x0 = p.ex - out[0] * 14, y0 = p.ey - out[1] * 14;
  let walk = null, road = null;
  for (let t = 0; t < 34; t += 0.25) {
    const x = x0 + out[0] * t, y = y0 + out[1] * t, w = net.walkableAt(x, y, 0.5);
    if (w && w.kind === 'sidewalk' && !walk) walk = { x, y };
    if (w && w.kind === 'road') { const sf = net.surfaceAt(x, y, 0.5); if (sf && sf.edge) { road = { x, y }; break; } }
  }
  if (!road) return null;
  const cx = road.x + out[0] * 1.35, cy = road.y + out[1] * 1.35;
  // heading h (car faces (cos h, sin h)); its right side (-sin h, cos h) points back at the building
  const a = Math.atan2(out[0], -out[1]);
  const st = walk ? { x: walk.x + out[0] * 0.8, y: walk.y + out[1] * 0.8 } : { x: road.x - out[0] * 1.5, y: road.y - out[1] * 1.5 };
  return { x: cx, y: cy, a, dx: st.x, dy: st.y };
}

// ---------- loading: fetch every picture this city needs before the first frame ----------
function startLoading(label) {
  const names = new Set();
  for (const sp of C.sprites || []) if (sp.model) { names.add('b_' + sp.model); if (C.meta.buildings[sp.model]?.night && (G.S.hour >= sunTimes().set - 1 || G.S.hour < sunTimes().rise + 0.5)) names.add('b_' + sp.model + '_n'); }
  for (const c of [C.car, ...C.ai]) names.add('car_' + c.model);
  const list = [...names], L = { label, total: list.length, done: 0, t0: performance.now() };
  C.loading = L;
  for (const n of list) {
    let im = C.imgs.get(n);
    if (!im) { im = new Image(); im.src = ROOT + n + '.webp'; C.imgs.set(n, im); }
    const fin = () => { L.done++; if (L.done >= L.total && C.loading === L) C.loading = null; };
    if (im.complete) fin(); else { im.addEventListener('load', fin, { once: true }); im.addEventListener('error', fin, { once: true }); }
  }
  // people on the sidewalks load in the background
  preload(C.looks || []);
  // never hold the player for more than 25 seconds on a slow connection
  setTimeout(() => { if (C.loading === L) C.loading = null; }, 25000);
}
function drawLoading(ctx, cw, ch) {
  const L = C.loading, f = L.total ? L.done / L.total : 1;
  ctx.fillStyle = '#121a2a'; ctx.fillRect(0, 0, cw, ch);
  ctx.fillStyle = '#e9e6df'; ctx.font = '600 22px "Source Serif 4", Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(L.label, cw / 2, ch / 2 - 26);
  ctx.font = '14px Inter, system-ui, sans-serif'; ctx.fillStyle = '#9aa6b8';
  ctx.fillText(`Loading the streets  ${Math.round(f * 100)}%`, cw / 2, ch / 2 + 2);
  const w = Math.min(320, cw * 0.5); ctx.fillStyle = '#263247'; ctx.fillRect(cw / 2 - w / 2, ch / 2 + 18, w, 6);
  ctx.fillStyle = '#d9a441'; ctx.fillRect(cw / 2 - w / 2, ch / 2 + 18, w * f, 6);
  ctx.textAlign = 'start';
}
export const cityLoading = () => !!C.loading;

function openPlace(p) {
  const S = G.S, doA = (n, a) => { const r = A.doAction(n, a); UI.afterAction(); return r; };
  const dlg = (text, choices = [], role) => UI.showDialog({ name: p.name, role: role || ({ agency: 'Federal agency', tower: 'Office tower', restaurant: 'Restaurant', venue: 'Event venue', hotel: 'Hotel', golf: 'Golf course', club: 'Private gym', local: 'Local government', landmark: 'Landmark', dealer: 'Car dealership', fedcenter: 'Federal building' }[p.kind] || ''), text, choices });
  const dow = A.gameDate(S.day).getDay(), h = S.hour;
  const fare = A.payTaxi(C.meter || 0); C.meter = 0; if (fare) A.toast(`Taxi fare ${A.money(fare)}`);
  { const c3 = C3 as any, own = (S.city || 'dc') === A.homeCityOf() && !fare; let near = own;
    if (c3 && c3.foot && c3.foot.active && c3.st) near = own && Math.hypot(c3.foot.x - c3.st.x, c3.foot.z - c3.st.z) < 80;
    A.arriveBy(near && S.car ? S.car.model : null); }
  if (p.scene) { UI.enterScene(p.scene, 'spawn'); return; }
  const execs = (min) => A.PRIME_PROFILES.filter(x => A.prel(x.co) >= min).sort((a, b) => A.prel(b.co) - A.prel(a.co)).slice(0, 3);
  if (p.kind === 'airport') {
    const here = A.curCity();
    const rentOpt = here !== A.homeCityOf() && !A.rentalHere() ? [{ label: `Rent a car here (${A.money(A.RENTAL_DAY)} a day, no more taxi fares)`, fn: () => { if (!doA('rentCar')) { C.car.model = S.rental.model; C.car.color = S.rental.color; if (C3) { C3.carKey = C.car.model + C.car.color; C3.setPlayerCar(C.car.model, C.car.color); } } } }] : [];
    return dlg(`${p.blurb}\n\nWhere to? Fares are a company travel expense. Away from home you pay for a hotel each night unless you own a place.`,
      [...rentOpt, ...(A.ALL_CITIES().filter(c => c.id !== here).map(c => ({ label: `${c.name}: ${c.id === 'ric' || here === 'ric' && c.id === 'dc' ? 'drive' : A.money(c.id === 'dc' ? A.cityOf(here).fare : c.fare)}, ${Math.max(A.cityOf(here).flightH, c.flightH) + 1}h${A.ownsIn(c.id) ? ', you own a condo' : ''}  ·  ${c.perks}`, fn: () => { if (!doA('fly', c.id)) { UI.enterScene('city', c.id + '_airport'); } } })))], 'Departures');
  }
  if (p.kind === 'realty') {
    const id = A.curCity(), c = A.cityOf(id), own = A.ownsIn(id), br = A.hasBranch(id), rent = A.branchCost(id);
    const condoTxt = own ? `You own a condo here, worth about ${A.money(A.condoValue(id))} today. You sleep here for free.` : `A two-bedroom condo lists at ${A.money(c.condo)}. Paid from your personal account first, then as an owner draw from the company. You would stop paying ${A.money(c.hotel)} a night for hotels here, and the condo gains value over time.`;
    const branchTxt = id === A.homeCityOf() ? '' : br ? `Your ${c.name} branch has ${A.BRANCH.seats} seats at ${A.money(rent)} a month.` : `Commercial space: a ${A.BRANCH.seats}-seat branch office for ${A.money(rent)} a month, plus ${A.money(Math.round(rent * A.BRANCH.setupMonths))} up front. Local buyers score firms with an office in town higher, state agencies much higher, and you can sleep at the office instead of a hotel.`;
    const run = (f) => () => { const r = f(); if (r) A.toast(r, 'bad'); UI.afterAction(); };
    if (id === A.homeCityOf()) return dlg(`${p.blurb}\n\nYou already live here. Rentals and small office buildings pay rent every month and grow in value; a mortgage covers 75% of the price.`, [{ label: 'Look at investment properties', fn: () => investDialog(p, id) }], 'Real estate');
    const ch = [own ? { label: 'Sell the condo (6% fees)', fn: run(() => A.sellCondo(id)) } : { label: `Buy the condo for ${A.money(c.condo)}`, fn: run(() => A.buyCondo(id)) }];
    ch.push({ label: 'Look at investment properties', fn: () => investDialog(p, id) });
    if (id !== A.homeCityOf()) ch.push(br ? { label: 'Close the branch office', fn: run(() => A.closeBranch(id)) } : { label: `Lease a branch office, ${A.money(rent)}/month`, fn: run(() => A.leaseBranch(id)) });
    return dlg(`${p.blurb}\n\n${condoTxt}${branchTxt ? '\n\n' + branchTxt : ''}`, ch);
  }
  if (p.kind === 'casino') {
    return dlg(`${p.blurb}\n\nYou have ${A.money(A.personal())} in your personal account. The company's money stays out of this.`,
      [{ label: 'Play blackjack', fn: () => UI.openMinigame('blackjack') }, ...execs(15).map(x => ({ label: `Host ${x.exec} (${x.co}) for a night out, $850`, fn: () => doA('partner', x.co + '|casino') }))]);
  }
  if (p.kind === 'marina') {
    const yachts = execs(60), charter = execs(30).filter(x => !yachts.includes(x));
    return dlg(`${p.blurb}${yachts.length || charter.length ? '' : '\n\nExecutives bring partners out here once they trust them (relationship 30+ to charter together, 60+ and they invite you on their own yacht).'}`,
      [...yachts.map(x => ({ label: `${x.exec} invited you aboard (${x.co})`, fn: () => doA('partner', x.co + '|yacht') })), ...charter.map(x => ({ label: `Charter a boat with ${x.exec}, ${x.co}: $1,240`, fn: () => doA('partner', x.co + '|charter') }))]);
  }
  if (p.kind === 'agency') {
    const offices = p.offices ? BUYERS.filter(b => p.offices.includes(b.id)) : BUYERS.filter(b => p.agencies.includes(b.agency) && !b.city);
    const ok = p.agencies.map(a => A.badgeFor(a)).find(x => x.ok);
    if (dow === 0 || dow === 6) return dlg('The building is closed for the weekend. A guard waves you off.');
    if (!ok) return dlg(`${p.blurb}\n\n${A.badgeFor(p.agencies[0]).why}`, [], 'Security checkpoint');
    return dlg(`${p.blurb}\n\n${ok.why} Who are you here to see?`, offices.map(b => ({ label: `${b.short} (relationship ${Math.round(A.rel(b.id))})`, fn: () => doA('visit', b.id) })), 'Security checkpoint');
  }
  if (p.kind === 'tower') {
    if (dow === 0 || dow === 6 || h < 7 || h >= 19) return dlg(`${p.blurb}\n\nThe lobby doors are locked. Business hours are 7 AM to 7 PM on weekdays.`);
    // walk into the lobby: front desk, directory and the elevators
    { const X = S as any; X.towerAt = p.id; X.towerName = p.name; X.towerTenants = p.tenants; UI.enterScene('tower_lobby', 'spawn'); return; }
  }
  if (p.kind === 'restaurant') {
    if (h < 11 || h > 22) return dlg('Closed. Lunch starts at 11.');
    // walk in: the maitre d' at the host stand has the menu (restaurantMenu below)
    (S as any).restAt = p.id; (S as any).restName = p.name; UI.enterScene('restaurant', 'spawn'); return;
  }
  if (p.kind === 'venue' || p.kind === 'hotel') {
    if (p.kind === 'hotel' && A.away()) return dlg(A.ownsIn(A.curCity()) ? 'You own a condo in town, so you sleep there instead.' : `${p.blurb}\n\nTonight costs ${A.money(A.cityOf(A.curCity()).hotel)}, charged when you sleep.`, [{ label: 'Go to your room and sleep', fn: () => UI.confirmSleep() }]);
    const nights = p.kind === 'venue' ? [2, 4] : [3];
    const on = nights.includes(dow) && h >= 17 && h < 22;
    // the hotel ballroom is a real room now: walk in, check in, work the crowd
    { const X = S as any; X.ballAt = p.id; X.ballName = p.name; X.ballOn = on; X.ballNights = p.kind === 'venue' ? 'Tuesdays and Thursdays' : 'Wednesdays'; X.ballConf = p.kind === 'hotel' && (dow === 2 || dow === 4) && h >= 9 && h < 16; X.ballParty = p.kind === 'hotel' && A.partyTonight(); UI.enterScene('ballroom', 'spawn'); return; }
  }
  if (p.kind === 'golf') {
    const execs = A.PRIME_PROFILES.filter(x => A.prel(x.co) >= A.PARTNER_OUTINGS.golf.min).slice(0, 4);
    return dlg(`${p.blurb}${execs.length ? '' : '\n\nPartner executives come out here once they trust you (relationship 30+).'}`,
      [{ label: 'Play three holes', fn: () => UI.openMinigame('golf') }, ...execs.map(x => ({ label: `Golf with ${x.exec}, ${x.co} ($265)`, fn: () => doA('partner', x.co + '|golf') }))]);
  }
  if (p.kind === 'club') {
    const id = A.curCity(), until = A.clubUntil(id), member = until >= S.day, pass = S.passes?.[id] === S.day, price = id === 'dc' ? 180 : 95;
    const ok = member || pass;
    return dlg(member ? `Membership active until ${A.dateLabel(until, { month: 'short', day: 'numeric' })}.` : pass ? 'Day pass active.' : p.blurb,
      ok ? [{ label: 'Work out (three exercises)', fn: () => UI.openGym('club') }, { label: 'Power lift challenge', fn: () => UI.openMinigame('lift') }]
         : [{ label: `Join for 30 days (${A.money(price)})`, fn: () => doA('clubJoin', id) }, ...(id === 'dc' ? [] : [{ label: 'Day pass ($35)', fn: () => doA('dayPass') }])]);
  }
  if (p.kind === 'local') {
    const offs = BUYERS.filter(b => (p.offices || []).includes(b.id));
    return dlg(`${p.blurb}\n\nPublic building: sign in at the front desk.`, [...offs.map(b => ({ label: `Meet ${b.short} procurement staff (relationship ${Math.round(A.rel(b.id))})`, fn: () => doA('visit', b.id) })), { label: 'Network in the lobby', fn: () => doA('network') }]);
  }
  if (p.kind === 'dealer') {
    openDealer(() => { C.car.model = S.car.model; C.car.color = S.car.color; if (C3) { C3.carKey = S.car.model + S.car.color; C3.setPlayerCar(S.car.model, S.car.color); } UI.afterAction && UI.afterAction(); });
    return;
  }
  if (p.kind === 'gas' || p.kind === 'mechanic') return carPlace(p, { onPaint: (col) => { C.car.color = col; if (C3) { C3.carKey = C.car.model + col; C3.setPlayerCar(C.car.model, col); } } }); // [cars] c3/carshop.ts
  if (p.kind === 'landmark') return dlg(p.blurb);
  if (p.kind === 'fedcenter') { UI.enterScene('agency', 'spawn'); return; }
}

// ---------- update ----------
export function updateCity(dt) {
  const S = G.S, car = C.car, k = UI.keys || {};
  if (C.loading) { car.v = 0; return; }
  if (UI.dialogOpen() || bigMapOpen()) { car.v *= 0.9; if (C3) { C3.st.vx *= 0.8; C3.st.vz *= 0.8; } return; }
  const m = CAR_MODELS[car.model] || CAR_MODELS.sedan;
  const up = k.ArrowUp || k.w || k.up, dn = k.ArrowDown || k.s || k.down, lf = k.ArrowLeft || k.a || k.left, rt = k.ArrowRight || k.d || k.right;
  if (C3 && use3d() && !C.no3d && C.foot && C3.foot) return walk(dt, k, m, { up: !!up, down: !!dn, left: !!lf, right: !!rt });
  if (C3 && use3d() && !C.no3d) return after(dt, k, m, up, update3d(dt, { up: !!up, down: !!dn, left: !!lf, right: !!rt, brake: !!(k[' '] || k.Shift), q: !!k.q }));
  // Car controls: W gas, S brake then reverse, A/D steer (left and right as the driver sees it).
  // Steering needs speed, eases off at top speed, and flips in reverse like a real car.
  const steer = (lf ? 1 : 0) - (rt ? 1 : 0);
  if (up) car.v += (car.v < 0 ? 22 : m.accel) * dt;
  else if (dn) car.v -= (car.v > 0.5 ? 22 : m.accel * 0.6) * dt;
  else car.v *= Math.pow(0.5, dt);
  if (steer) {
    const sp = Math.abs(car.v), grip = Math.min(1, sp / 4) * (1 - 0.45 * Math.min(1, sp / m.top));
    car.a += steer * 2.4 * grip * Math.sign(car.v || 1) * dt;
  }
  if (k[' '] || k.Shift) car.v *= Math.pow(0.05, dt);                    // handbrake
  car.v = Math.max(-7, Math.min(m.top, car.v));
  const nx = car.x + Math.cos(car.a) * car.v * dt, ny = car.y + Math.sin(car.a) * car.v * dt;
  const hit = (x, y) => [[2.1, 0], [-2.1, 0], [0, 0.9], [0, -0.9]].some(([f, s]) => solidAt(x + Math.cos(car.a) * f - Math.sin(car.a) * s, y + Math.sin(car.a) * f + Math.cos(car.a) * s));
  if (!hit(nx, ny)) { C.meter = (C.meter || 0) + Math.hypot(nx - car.x, ny - car.y); car.x = nx; car.y = ny; }
  else if (!hit(nx, car.y)) { car.x = nx; car.v *= Math.pow(0.4, dt * 4); }
  else if (!hit(car.x, ny)) { car.y = ny; car.v *= Math.pow(0.4, dt * 4); }
  else { if (Math.abs(car.v) > 12) bump(); car.v *= -0.15; }
  for (const c of C.ai) { const p = c.p; if (!p || c.ghost > 0) continue; const d = Math.hypot(p.x - car.x, p.y - car.y); if (d < 3.6) { const ux = (car.x - p.x) / (d || 1), uy = (car.y - p.y) / (d || 1); car.x += ux * (3.6 - d); car.y += uy * (3.6 - d); if (Math.abs(car.v) > 7) bump(); car.v *= 0.4; } }
  after(dt, k, m, up, false);
}
function after(dt, k, m, up, is3d) {
  const S = G.S, car = C.car, me = here();
  S.cx = car.x; S.cy = car.y; S.ca = car.a;
  const wx = currentWeather();
  audioTick('city', { hour: S.hour, car: C.foot || is3d ? null : car, top: m.top, gas: !!up && !C.foot, skid: !C.foot && !is3d && !!(k[' '] || k.Shift), rain: wx.kind === 'rain' || wx.kind === 'storm' ? wx.amt : 0 });
  if (!is3d) { updateAI(dt); updatePeds(dt); }
  // nearby place (on foot: the walker reaching its entrance)
  let best = null;
  for (const p of C.places) { const d = Math.hypot(p.ex - me.x, p.ey - me.y); if (d < 11 && (!best || d < best.d)) best = { p, d }; }
  C.near = best ? best.p : null;
  if (C.foot && C3 && is3d && C3.foot && (C3.foot.busy || C3.foot.nearCar(2.6))) C.near = null;   // right by your car: get in, not the door behind you
  // [onfoot] F prompts: back to the car, or park and walk where cars can't go
  C.promptF = null;
  if (!C.near && C3 && is3d) {
    if (C.foot && C3.foot.busy) C.promptF = null;
    else if (C.foot && C3.foot.nearCar(4)) C.promptF = 'Get in the car';
    else if (!C.foot && Math.abs(car.v) < 3 && pedZone(car.x, car.y)) C.promptF = `${pedZone(car.x, car.y)} is for walkers: park and walk`;
  }
  const pr = document.getElementById('prompt');
  if (pr) {
    const kb = pr.querySelector('kbd'), want = C.near ? 'E' : 'F'; if (kb && kb.textContent !== want) kb.textContent = want;
    if (C.near) { pr.hidden = false; pr.querySelector('span').textContent = !C.foot && Math.abs(car.v) > 4 ? `Slow down to stop at ${C.near.name}` : `Go to ${C.near.name}`; }
    else if (C.promptF) { pr.hidden = false; pr.querySelector('span').textContent = C.promptF; }
    else pr.hidden = true;
  }
  // street events: mostly on foot, now and then at a standstill in the car
  if (C3 && is3d && C3.events) { const paused = S.hour === C.lastHour; C.lastHour = S.hour; C3.events.update(dt, { onFoot: !!C.foot, carSpeed: Math.abs(car.v), paused }); }
}
// ---------- on foot ----------
/** Where the player is: the walker on foot, otherwise the car. */
function here() { return C.foot && C3 && C3.foot && C3.foot.active ? { x: C3.foot.x, y: C3.foot.z, v: 0, a: C3.foot.face } : C.car; }
/** Your own avatar for walking: the Rocketbox id your look maps to, and its gender. */
function footAvatar(): [string, string, string, number] {
  const look = G.S.player.look || {}, a = rbOf(look), g = a ? a.g : String(look.body || 'm')[0] === 'f' ? 'f' : 'm';
  // every Rocketbox head ships in 3D even when its room sprites are not loaded yet
  const id = a ? a.id : /^(Business|Male|Female)_/.test(look.rb || '') ? look.rb : g === 'f' ? 'Business_Female_01' : 'Business_Male_01';
  return [id, g, look.rbo || '', look.ht || 1];
}
// The Mall (blocks 7-10, rows 2-3) and the riverwalk along the east bank are for people, not cars.
const MALL = { i0: 7, i1: 10, j0: 2, j1: 3 };
function pedZone(x, y) {
  if ((G.S.city || 'dc') !== 'dc') return '';
  const x0 = 18 + MALL.i0 * GRID.pitch, x1 = MALL.i1 * GRID.pitch + GRID.pitch, y0 = 18 + MALL.j0 * GRID.pitch, y1 = MALL.j1 * GRID.pitch + GRID.pitch, pad = 22;
  if (x > x0 - pad && x < x1 + pad && y > y0 - pad && y < y1 + pad) return 'The Mall';
  if (RIVER && x > RIVER.x1 - 2 && x < RIVER.x1 + 24) return 'The riverwalk';
  return '';
}
function walk(dt, k, m, keys) {
  const S = G.S, f = C3.foot, run = !!k.Shift && S.energy > 1;
  const moved = f.update(dt, { ...keys, run, turnL: !!k.q, turnR: !!k.r });
  if (C3.ready) C3.stepAI(dt); C3.stepPeds(dt);
  C.car.v = 0;
  // walking costs time (the clock keeps running, and feet are slower than wheels) and a little energy; running costs more
  C.walkE = (C.walkE || 0) + moved / (run ? 160 : 450);
  if (C.walkE >= 1) { C.walkE -= 1; S.energy = Math.max(0, S.energy - 1); }
  C.stepAcc = (C.stepAcc || 0) + moved; if (C.stepAcc > (run ? 1.15 : 0.72)) { C.stepAcc = 0; footstep('concrete'); }
  after(dt, k, m, false, true);
}
/** F: get out of the car here, or back in when you are next to it. */
export function cityFoot() {
  if (!C3 || !use3d() || C.no3d || !C3.foot || C.loading) { UI.toast && UI.toast('Walking around needs the 3D city (menu: City: 3D).'); return; }
  const f = C3.foot;
  if (C3.events && C3.events.busy) return;
  if (f.busy) return;   // already climbing in or out
  if (!C.foot) {
    const v = Math.abs(C.car.v); if (v > 2.5) { UI.toast && UI.toast('Stop the car first.'); return; }
    f.load(...footAvatar()); f.exit(); C.foot = true; sfx('door'); C3.st.engineOn = false; // [cars] engine off when you get out
    setTimeout(() => sfx('door'), 1900);
  } else {
    if (!f.nearCar(4)) { UI.toast && UI.toast(`Your car is ${Math.round(f.carDist(f.x, f.z))} m away. Walk back to it (the red dot on the minimap).`); return; }
    // walk to the driver's door, open it, sit in, shut it; then drive
    f.enter(() => { C.foot = false; sfx('door'); C3.carSys.enter(); }, true); // [cars] start it up again
    setTimeout(() => { if (f.busy) sfx('door'); }, 900);
  }
}
export const cityOnFoot = () => !!C.foot;
/** The key hint line under the city view. */
export function cityKeysHint() {
  return C.foot ? 'WASD walk · Shift run · drag or Q/R look around · E enter a place · F car · G GPS · M map · ? all keys'
    : 'W gas · S brake/reverse · A/D steer · Space handbrake · C camera · drag to look, scroll to zoom · T auto/manual (Q/E shift) · F get out · E stop at a place · G GPS · M map · ? all keys';
}
// drag the city view to look around while walking
let dragHooked = false;
function hookDrag() {
  if (dragHooked) return; const cv = document.getElementById('world'); if (!cv) return; dragHooked = true;
  let last = null;
  cv.addEventListener('pointerdown', e => { if (!bigMapOpen()) last = [e.clientX, e.clientY]; });
  addEventListener('pointerup', () => { last = null; });
  addEventListener('pointermove', e => {
    if (!last || !C3) return; const dx = e.clientX - last[0], dy = e.clientY - last[1]; last = [e.clientX, e.clientY];
    if (C.foot && C3.foot) C3.foot.orbit(dx, dy); else if (!C.foot && C3.carSys?.cam) C3.carSys.cam.orbit(dx, dy);
  });
  cv.addEventListener('wheel', e => { if (C.foot || bigMapOpen() || !C3?.carSys?.cam) return; e.preventDefault(); C3.carSys.cam.zoomBy(e.deltaY); }, { passive: false });
}
let lastBump = 0;
function bump() { const t = performance.now(); if (t - lastBump < 1500) return; lastBump = t; sfx('bump'); UI.toast && UI.toast('Bump. Careful out there.', 'bad'); }
function investDialog(p, id) {
  const c = A.cityOf(id), mine = A.holdings().filter(h => h.city === id);
  const run = (f) => () => { const r = f(); if (r) A.toast(r, 'bad'); UI.afterAction(); };
  const L = A.listings(id);
  const lines = L.map(t => `${t.name} (${t.units}): ${A.money(t.price)}, rents for about ${A.money(t.rentMo)} a month. ${t.blurb}`).join('\n');
  const ch = [];
  for (const t of L) {
    const down = Math.round(t.price * A.DOWN + t.price * 0.02), mort = A.payment(t.price * (1 - A.DOWN));
    ch.push({ label: `Buy the ${t.name.toLowerCase()}: ${A.money(down)} down, ${A.money(Math.round(mort))}/mo mortgage`, fn: run(() => A.buyProperty(id, t.id)) });
  }
  for (const h of mine) ch.push({ label: `Sell your ${h.name.split(',')[0].toLowerCase()} (worth ${A.money(h.value)}, owe ${A.money(h.loan)})`, fn: run(() => A.sellProperty(h.id)) });
  UI.showDialog({ name: `${c.name} listings`, role: 'Commercial and residential real estate', text: `Mortgages are 25% down at ${(A.RATE * 100).toFixed(2)}% for 30 years, paid from your personal account. Rent comes in monthly; tenants come and go.\n\n${lines}`, choices: ch });
}
export const city3dOn = () => !!(C3 && use3d() && !C.no3d);
export function cityInteract() {
  if (C.near && (C.foot || Math.abs(C.car.v) <= 4)) {
    C.car.v = 0; if (C3) { C3.st.vx = C3.st.vz = 0; }
    // [onfoot] remember the parked car: you come back out of this place on foot
    if (C.foot && C3 && C3.foot && C3.foot.parked) { const pk = C3.foot.parked; C.resumeFoot = { city: G.S.city || 'dc', x: pk.x, y: pk.z, a: pk.h }; }
    openPlace(C.near); return;
  }
  if (C.promptF) { cityFoot(); return; }
  if (C3 && !C.foot) C3.carSys.upshift(); // [cars] E shifts up in manual
}
export function cityTarget(id) { if (!C.places) { C.wantTarget = id; return; } C.target = id ? C.places.find(p => p.id === id) : null; }
export function cityZoom(d) { C.zoom = Math.max(0.26, Math.min(1.1, C.zoom * (d > 0 ? 1.12 : 1 / 1.12))); }

// ---------- draw ----------
function inFront(c, f) {
  const ahead = c.x >= f[2] - 0.05 || c.y <= f[1] + 0.05, behind = c.x <= f[0] + 0.05 || c.y >= f[3] - 0.05;
  if (ahead && !behind) return true; if (behind && !ahead) return false;
  return c.x - c.y >= (f[0] + f[2]) / 2 - (f[1] + f[3]) / 2;
}
export function drawCity(ctx, cw, ch, dpr) {
  if (C3 && use3d() && !C.no3d && !C.loading && draw3d(ctx, cw, ch, dpr)) return;
  if (C.loading) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); drawLoading(ctx, cw, ch); return; }
  const z = C.zoom, car = C.car;
  const [px, py] = P(car.x, car.y);
  // camera leads the car a little
  const lead = Math.max(-1, Math.min(1, car.v / 18));
  const [lx, ly] = P(car.x + Math.cos(car.a) * 40 * lead, car.y + Math.sin(car.a) * 40 * lead);
  C.camX = C.camX == null ? lx : C.camX + (lx - C.camX) * 0.08; C.camY = C.camY == null ? ly : C.camY + (ly - C.camY) * 0.08;
  const ox = Math.round(cw / 2 - C.camX * z), oy = Math.round(ch / 2 - C.camY * z);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = COL.grass; ctx.fillRect(0, 0, cw, ch);
  // ground chunks (painted at this zoom)
  const zk = Math.round(z * 100) / 100;
  const c0 = Math.floor(-ox / CH), c1 = Math.floor((cw - ox) / CH), r0 = Math.floor(-oy / CH), r1 = Math.floor((ch - oy) / CH);
  for (let cx = c0; cx <= c1; cx++) for (let cy = r0; cy <= r1; cy++) ctx.drawImage(chunk(cx, cy, zk), ox + cx * CH, oy + cy * CH);
  const dark = darkness(G.S.hour); C.dark = dark;
  if (dark > 0) { ctx.fillStyle = `rgba(10,16,44,${0.62 * dark})`; ctx.fillRect(0, 0, cw, ch); }
  const toS = (x, y, zz = 0) => { const [sx, sy] = P(x, y, zz); return [ox + sx * z, oy + sy * z]; };
  C.ox = ox; C.oy = oy; C.cw = cw; C.ch = ch;
  if (dark > 0) groundLights(ctx, cw, ch, dark, ox, oy, z);
  // place markers on the ground
  for (const p of C.places) {
    const [sx, sy] = toS(p.ex, p.ey); if (sx < -60 || sy < -60 || sx > cw + 60 || sy > ch + 60) continue;
    const on = C.near === p, pulse = 0.5 + Math.sin(C.t * 3) * 0.2;
    ctx.save(); ctx.translate(sx, sy); ctx.scale(1, 0.5);
    ctx.strokeStyle = on ? `rgba(240,200,90,${0.6 + pulse * 0.4})` : 'rgba(240,200,90,0.55)'; ctx.lineWidth = 3 / 0.5 * Math.min(1, z + 0.2);
    ctx.beginPath(); ctx.arc(0, 0, 6 * PPM * z * 0.5, 0, 7); ctx.stroke(); ctx.restore();
  }
  // depth-sorted sprites: buildings, trees, cars, people
  const view = [(-ox) / z - 1400, (-oy) / z - 900, (cw - ox) / z + 1400, (ch - oy) / z + 1800];
  const items = [];
  for (const s of C.sprites) { const [sx, sy] = P(s.x, s.y); if (sx < view[0] || sx > view[2] || sy < view[1] || sy > view[3]) continue; items.push(s); }
  const movers = [{ car: car, x: car.x, y: car.y, me: true }];
  for (const c of C.ai) if (c.p) movers.push({ car: { ...c.p, model: c.model, color: c.color }, x: c.p.x, y: c.p.y });
  for (const p of C.peds) movers.push({ ped: p, x: p.x, y: p.y });
  const list = items.slice();
  for (const mv of movers) {
    const [sx, sy] = P(mv.x, mv.y); if (sx < view[0] || sx > view[2] || sy < view[1] || sy > view[3]) continue;
    // only sprites that overlap this mover on screen decide its order
    const X = mv.x + mv.y;
    let at = 0; for (let i = 0; i < list.length; i++) { const it = list[i]; if (!it.foot) { if ((it.x - it.y) < (mv.x - mv.y)) at = i + 1; continue; } const f = it.foot; if (X < f[0] + f[1] - 3 || X > f[2] + f[3] + 3) continue; if (inFront(mv, f)) at = i + 1; }
    list.splice(at, 0, mv);
  }
  const pscale = z * PPM / 144;
  const [csx, csy] = toS(car.x, car.y);
  let passed = false, hidden = false;
  for (const it of list) {
    if (it.me) passed = true;
    if (it.model) {
      const b = C.meta.buildings[it.model], im = b && img('b_' + it.model); if (!im) continue;
      const [sx, sy] = toS(it.x, it.y), x0 = sx - b.ox * z, y0 = sy - b.oy * z;
      // skip pictures that fall wholly off screen (the sort margin is generous for tall towers)
      if (x0 > cw || y0 > ch || x0 + b.w * z < 0 || y0 + b.h * z < 0) continue;
      // a building standing between the camera and your car fades out so you can see the street
      // anything drawn after your car whose picture covers the car (or the place you're stopping at) turns see-through
      let want = 1;
      if (passed) {
        // the building's own silhouette: its footprint corners from the ground to the roof
        const f = it.foot, top = it.tree ? 9 : (b.top || 20);
        const pts = [[f[0], f[1]], [f[2], f[1]], [f[2], f[3]], [f[0], f[3]]].flatMap(([x, y]) => [toS(x, y, 0), toS(x, y, top)]);
        const X0 = Math.min(...pts.map(q => q[0])), X1 = Math.max(...pts.map(q => q[0])), Y0 = Math.min(...pts.map(q => q[1])), Y1 = Math.max(...pts.map(q => q[1]));
        if (csx > X0 - 6 && csx < X1 + 6 && csy - 12 > Y0 && csy - 12 < Y1 && inHull(pts, csx, csy - 12, 6)) { want = it.tree ? 0.45 : 0.2; hidden = true; }
      }
      it.fa = it.fa == null ? want : it.fa + (want - it.fa) * Math.min(1, C.dt * 10 || 0.2);
      const fade = it.fa;
      if (fade < 0.99) ctx.globalAlpha = fade;
      const nim = dark > 0.02 && b.night ? img('b_' + it.model + '_n') : null;
      if (nim) {
        // day picture underneath at full strength, night picture blended on top: two half-transparent layers would let the street show through at dusk
        if (dark < 0.98) { ctx.globalAlpha = fade; ctx.drawImage(im, x0, y0, b.w * z, b.h * z); }
        ctx.globalAlpha = fade * dark; ctx.drawImage(nim, x0, y0, b.w * z, b.h * z);
      } else if (dark > 0.1) { const d = dstep(dark); ctx.drawImage(dimmed('b' + it.model, im.width, im.height, d, c => c.drawImage(im, 0, 0)), x0, y0, b.w * z, b.h * z); }
      else ctx.drawImage(im, x0, y0, b.w * z, b.h * z);
      ctx.globalAlpha = 1;
    } else if (it.car) {
      const [sx, sy] = toS(it.x, it.y);
      if (!it.me && (sx < -120 || sx > cw + 120 || sy < -120 || sy > ch + 120)) continue;
      if (it.me) { ctx.save(); ctx.translate(sx, sy); ctx.scale(1, 0.5); ctx.strokeStyle = 'rgba(240,200,90,0.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 3.6 * PPM * z, 0, 7); ctx.stroke(); ctx.restore(); }
      drawCar(ctx, it.car, sx, sy, z, dark > 0.1 ? dstep(dark) : 0);
    }
    else if (it.ped) {
      const [sx, sy] = toS(it.x, it.y);
      if (sx < -60 || sx > cw + 60 || sy < -10 || sy > ch + 140) continue;
      const fr = it.ped.stop > 0 ? 0 : walkFrame(it.ped.wt * 1.3);
      if (dark > 0.1) {
        const d = dstep(dark), L = it.ped.look, dir = pedDir(it.ped);
        if (!it.ped.key) it.ped.key = JSON.stringify(L);
        try {
          const cv = dimmed('p' + it.ped.key + dir + fr, 240, 420, d, c => { if (!drawChar(c, L, dir, fr, 120, 380, 1)) throw 0; });
          ctx.drawImage(cv, sx - 120 * pscale, sy - 380 * pscale, 240 * pscale, 420 * pscale);
        } catch (e) { /* sprites still loading */ }
      } else drawChar(ctx, it.ped.look, pedDir(it.ped), fr, sx, sy, pscale);
    }
  }
  // if anything still covers your car, draw a faint ghost of it on top so you never lose it
  if (hidden) { ctx.globalAlpha = 0.5; drawCar(ctx, car, csx, csy, z, dark > 0.1 ? dstep(dark) : 0); ctx.globalAlpha = 1; }
  // drifting cloud shadows give the streets a little weather
  if (C.dark < 0.05) {
    ctx.save();
    for (let k = 0; k < 5; k++) {
      const wx = ((hash(k * 7.3) * 2200 + C.t * 6 * (1 + hash(k) * 0.6)) % 2400) - 300, wy = hash(k * 3.1) * 1600 - 200;
      const [sx, sy] = [ox + (wx - 900) * z + (C.camX || 0) * z * 0, oy + wy * z];
      const R = (380 + hash(k * 5.7) * 420) * z, g = ctx.createRadialGradient(sx, sy, R * 0.15, sx, sy, R);
      g.addColorStop(0, 'rgba(28,38,60,0.13)'); g.addColorStop(1, 'rgba(28,38,60,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(sx, sy, R, R * 0.55, 0, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  // pins and labels for places
  ctx.font = '600 12px "Public Sans", sans-serif'; ctx.textAlign = 'center';
  for (const p of C.places) {
    const [sx, sy] = toS(p.ex, p.ey, 7); if (sx < -80 || sy < -80 || sx > cw + 80 || sy > ch + 80) continue;
    const d = Math.hypot(p.ex - car.x, p.ey - car.y), on = C.near === p, show = on || d < 70 || z < 0.55 || (C.target === p);
    ctx.fillStyle = on || C.target === p ? '#c9a23a' : 'rgba(19,40,74,0.88)';
    ctx.beginPath(); ctx.arc(sx, sy, 7, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    if (show) { const t = p.name, tw = ctx.measureText(t).width + 14; ctx.fillStyle = 'rgba(19,40,74,0.88)'; ctx.beginPath(); ctx.roundRect(sx - tw / 2, sy - 32, tw, 20, 4); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(t, sx, sy - 18); }
  }
  // GPS arrow
  if (C.target) {
    const [tx, ty] = toS(C.target.ex, C.target.ey), [cx, cy] = toS(car.x, car.y);
    const dx = tx - cx, dy = ty - cy, dist = Math.hypot(C.target.ex - car.x, C.target.ey - car.y);
    if (dist < 12) C.target = null;
    else { const a = Math.atan2(dy, dx); ctx.save(); ctx.translate(cx + Math.cos(a) * 60, cy - 20 + Math.sin(a) * 60); ctx.rotate(a); ctx.fillStyle = '#c9a23a'; ctx.strokeStyle = '#13284a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-8, -10); ctx.lineTo(-3, 0); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      ctx.fillStyle = 'rgba(19,40,74,0.88)'; const t = `${C.target.name} · ${Math.round(dist)} m`, tw = ctx.measureText(t).width + 16; ctx.beginPath(); ctx.roundRect(cw / 2 - tw / 2, 50, tw, 24, 5); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(t, cw / 2, 66); }
  }
  // speedometer
  ctx.textAlign = 'left'; ctx.font = '700 22px "Public Sans", sans-serif'; ctx.fillStyle = 'rgba(19,40,74,0.85)';
  ctx.beginPath(); ctx.roundRect(16, ch - 58, 112, 42, 8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(`${Math.round(Math.abs(car.v) * 2.237)}`, 28, ch - 29); ctx.font = '600 12px "Public Sans", sans-serif'; ctx.fillText('mph', 72, ch - 29);
}
// ---------- minimap and full map (src/ui/minimap.ts) ----------
function buildMinimap() { C.mapData = null; C.mapPlaces = null; }
/** The static map for what is on screen: the 3D city's road graph, or the 2D grid without WebGL. */
function mapData() {
  const is3d = !!(C3 && use3d() && !C.no3d && C3.net), id = G.S.city || 'dc', key = (is3d ? '3d:' : '2d:') + id;
  const src = is3d ? C3 : C.edges;
  if (C.mapData && C.mapData.key === key && C.mapSrc === src) return C.mapData;
  const label = (CUR && (CUR.label || CUR.name)) || 'Washington, D.C.';
  try {
    C.mapData = is3d ? mapFrom3D(key, label, C3, { blocks: BLOCKS, megas: MEGAS, grid: GRID })
      : mapFromGrid(key, label, { W: MAP.w, H: MAP.h, edges: C.edges, water: C.water, river: RIVER, blocks: BLOCKS, megas: MEGAS, solids: C.solids, grid: GRID });
  } catch (e) { console.error('map build failed', e); C.mapData = null; }
  C.mapSrc = src; return C.mapData;
}
function mapState() {
  if (!C.mapPlaces || C.mapPlacesSrc !== C.places) { C.mapPlaces = C.places.map(p => ({ id: p.id, name: p.name, kind: p.kind, x: p.ex, z: p.ey })); C.mapPlacesSrc = C.places; }
  const f = C.foot && C3 && C3.foot && C3.foot.active ? C3.foot : null, is3d = !!(C3 && use3d() && !C.no3d);
  return {
    x: f ? f.x : C.car.x, z: f ? f.z : C.car.y, y: f ? null : is3d ? C3.st.y ?? 0 : null,
    h: f ? Math.PI / 2 - f.face : C.car.a, camH: f ? f.yaw : null, speed: f ? f.speed : C.car.v, foot: !!f,
    parked: f && f.parked ? { x: f.parked.x, z: f.parked.z, h: f.parked.h } : null,
    places: C.mapPlaces, target: C.target ? (C.target.id === 'wp' ? (C.wpMap && C.wpMap.x === C.target.ex && C.wpMap.z === C.target.ey ? C.wpMap : (C.wpMap = { id: 'wp:' + Math.round(C.target.ex) + ':' + Math.round(C.target.ey), name: 'Waypoint', kind: 'wp', x: C.target.ex, z: C.target.ey })) : C.mapPlaces.find(p => p.id === C.target.id) || null) : null,
    ai: is3d ? C3.ai : C.ai.map(c => c.p).filter(Boolean).map(p => ({ x: p.x, z: p.y })),
  };
}
/** Minimap, compass or full map: drawn last, over the weather and the day tint. */
export function drawCityMap(ctx, cw, ch, dpr) {
  if (C.loading || !C.places || !C.car) return;
  const D = mapData(); if (!D) return;
  hookMap();
  if (bigMapOpen()) { const pr = document.getElementById('prompt'); if (pr) pr.hidden = true; }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawMap(ctx, cw, ch, D, mapState(), Math.min(0.1, C.dt || 0.016));
}
let mapHooked = false;
function hookMap() {
  if (mapHooked) return; const cv = document.getElementById('world'); if (!cv) return; mapHooked = true;
  const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { if (bigMapOpen()) { const [x, y] = xy(e); mapDragStart(x, y); } });
  addEventListener('pointerup', () => mapDragEnd());
  cv.addEventListener('pointermove', e => { if (bigMapOpen()) { const [x, y] = xy(e); mapHover(x, y); cv.style.cursor = 'pointer'; } else cv.style.cursor = ''; });
}
/** A click on the world canvas: minimap buttons, or picking a GPS destination on the full map. True when handled. */
export function cityMapClick(x, y) {
  if (!C.mapData) return false;
  const r = mapClick(x, y); if (!r.handled) return false;
  if (r.at) {
    if (C.target && C.target.id === 'wp' && Math.hypot(C.target.ex - r.at[0], C.target.ey - r.at[1]) < 25) { C.target = null; UI.toast && UI.toast('Waypoint cleared.'); }
    else { C.target = { id: 'wp', name: 'Waypoint', kind: 'wp', ex: r.at[0], ey: r.at[1] }; UI.toast && UI.toast('Waypoint set. Follow the gold line.'); }
    sfx('click');
  }
  if (r.place) {
    if (C.target && C.target.id === r.place.id) { C.target = null; UI.toast && UI.toast('GPS cleared.'); }
    else { cityTarget(r.place.id); UI.toast && UI.toast(`GPS set to ${r.place.name}.`); }
    sfx('click');
  }
  return true;
}
/** Fast travel from the full map: skip the drive (your own car or a rental) or take a taxi there, paying in time and fare. */
function travelOffer(t, len) {
  const S = G.S; if (!t || String(t.id).startsWith('wp') || len < 250) return null;
  if (S.gameOver) return null;
  if (S.busy) return { label: 'Busy right now: you can travel once this finishes', ok: false, go: () => {} };
  const away = (S.city || 'dc') !== A.homeCityOf(), drive = !away || A.rentalHere();
  const mins = Math.round((drive ? 2 : 5) + len / 450), fare = drive ? 0 : A.taxiFare(len);
  if (fare && A.personal() < fare) return { label: `A taxi there costs ${A.money(fare)}. You have ${A.money(A.personal())}`, ok: false, go: () => {} };
  const label = drive ? `Skip the drive · ${mins} min` : `Take a taxi · ${mins} min · ${A.money(fare)}`;
  return { label, ok: true, go: (tg) => {
    const p = (C.places || []).find(q => q.id === tg.id); if (!p) return;
    toggleBigMap(false);
    if (fare) A.payPersonal(fare, `Taxi ride`);
    A.advance(mins); C.target = null; C.meter = 0;
    enterCity(p.id); sfx('click');
    UI.toast && UI.toast(`${drive ? 'Drove' : 'Took a taxi'} to ${p.name} (${mins} min${fare ? ', ' + A.money(fare) : ''}). Press E at the door.`);
    UI.afterAction && UI.afterAction();
  } };
}
setTravelHook(travelOffer);
export function cityMapWheel(x, y, dy) { return mapWheel(x, y, dy, C.mapData); }
/** M: full-screen map. N: minimize or restore the minimap. */
export function cityMapKey(k) {
  if (k === 'm' || k === 'M') { toggleBigMap(); return true; }
  if (C3 && use3d() && !C.no3d && !C.foot && !bigMapOpen() && C3.carSys.key(k)) return true; // [cars] C camera, T gearbox
  if (k === 'n' || k === 'N') { if (bigMapOpen()) toggleBigMap(false); toggleMinimap(); return true; }
  if (k === 'Escape' && bigMapOpen()) { toggleBigMap(false); return true; }
  return false;
}
export const cityMapOpen = () => bigMapOpen();
export function tickCity(dt) { C.t += dt; C.dt = dt; }
/** Test hook: which places can't be reached by road from the first entrance. */
export function unreachablePlaces() {
  const st = 2, W = Math.ceil(MAP.w / st), H = Math.ceil(MAP.h / st), seen = new Uint8Array(W * H);
  const start = C.places.find(p => !solidAt(p.ex, p.ey)); if (!start) return C.places.map(p => p.id);
  const q = [[Math.round(start.ex / st), Math.round(start.ey / st)]]; seen[q[0][1] * W + q[0][0]] = 1;
  while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen[ny * W + nx]) continue; if (solidAt(nx * st, ny * st)) continue; seen[ny * W + nx] = 1; q.push([nx, ny]); } }
  return C.places.filter(p => { const x = Math.round(p.ex / st), y = Math.round(p.ey / st); for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) if (seen[(y + dy) * W + x + dx]) return false; return true; }).map(p => p.id + (solidAt(p.ex, p.ey) ? ' (solid)' : ''));
}

/** Evening and night: streetlights at intersections, headlights, and a soft vignette. Drawn over the day tint. */
// Sunrise and sunset follow the season (Washington's latitude): about 5:45 AM to 8:35 PM in June,
// 7:25 AM to 4:50 PM in December. Dusk and dawn each take a little over an hour.
let SUN = { day: -1, rise: 6.6, set: 18.7 };
export function sunTimes() {
  const S = G.S; if (S && SUN.day !== S.day) {
    const d = A.gameDate(S.day), doy = (d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 864e5, k = Math.cos((doy - 172) / 365.25 * 2 * Math.PI);
    SUN = { day: S.day, rise: 6.6 - 0.85 * k, set: 18.7 + 1.9 * k };
  }
  return SUN;
}
export const darkness = (h) => { const { rise, set } = sunTimes(); return h >= set + 0.2 ? Math.min(1, (h - set - 0.2) / 1.2) : h < rise - 1 ? 1 : h < rise + 0.2 ? (rise + 0.2 - h) / 1.2 : 0; };
// Light pools on the ground at night: street lamps at the sidewalk corners and headlight beams.
// Drawn before the sprites so buildings in front hide them.
// Night dimming without per-draw ctx.filter (very slow): sprites are darkened once per darkness
// step on a small canvas and cached.
const dimC = new Map();
const dstep = d => Math.round(d * 4) / 4;
function dimmed(key, w, h, d, paint) {
  const k = key + '@' + d; let c = dimC.get(k);
  if (c) { dimC.delete(k); dimC.set(k, c); return c; }
  c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); const x = c.getContext('2d');
  paint(x);
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(14,20,46,${(0.55 * d).toFixed(3)})`; x.fillRect(0, 0, c.width, c.height);
  dimC.set(k, c); while (dimC.size > 420) dimC.delete(dimC.keys().next().value);
  return c;
}
let poolImg = null;
function poolSprite() {   // one soft white disc, tinted and squashed when drawn
  if (poolImg) return poolImg;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return (poolImg = c);
}
const tinted = new Map();
function poolTint(col) {
  let c = tinted.get(col); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.drawImage(poolSprite(), 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = `rgb(${col})`; x.fillRect(0, 0, 128, 128);
  tinted.set(col, c); return c;
}
function groundLights(ctx, cw, ch, dark, ox, oy, z) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const lamp = poolTint('255,178,96'), head = poolTint('255,238,200');
  const pool = (spr, x, y, r, a) => {
    const [sx, sy] = P(x, y); const X = ox + sx * z, Y = oy + sy * z, R = r * PPM * z;
    if (X < -R || Y < -R || X > cw + R || Y > ch + R) return;
    ctx.globalAlpha = a; ctx.drawImage(spr, X - R, Y - R / 2, R * 2, R);
  };
  for (let i = 0; i <= GRID.cols; i++) for (let j = 0; j <= GRID.rows; j++) {
    const [x, y] = node(i, j);
    for (const [dx, dy] of [[9, 9], [-9, -9], [9, -9], [-9, 9]]) pool(lamp, x + dx, y + dy, 7, 0.34 * dark);
  }
  for (const c of [C.car, ...C.ai.map(c => c.p).filter(Boolean)]) {
    for (const d of [5, 9, 13]) pool(head, c.x + Math.cos(c.a) * d, c.y + Math.sin(c.a) * d, 2.2 + d * 0.22, 0.16 * dark);
  }
  ctx.restore();
}
export function drawCityLights(ctx, cw, ch) {
  const h = G.S.hour, z = C.zoom, ox = C.ox, oy = C.oy; if (ox == null) return;
  const dark = darkness(h);
  // a warm grade by day keeps the city from looking flat and gray
  if (dark < 1) { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(255,196,140,${0.35 * (1 - dark)})`; ctx.fillRect(0, 0, cw, ch); ctx.restore(); }
  // vignette
  const g = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.45, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);
  g.addColorStop(0, 'rgba(10,16,30,0)'); g.addColorStop(1, `rgba(10,16,30,${0.28 + dark * 0.2})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
}

/** What the restaurant host offers: drinks you planned, lunches and dinners with people who know you, or a meal alone. */
export function restaurantMenu() {
  const S = G.S, h = S.hour, p = (C.places || []).find(q => q.id === (S as any).restAt) || { id: '', name: 'the restaurant', blurb: '' };
  const doA = (n, a) => { const r = A.doAction(n, a); UI.afterAction(); return r; };
  const mk = (text, choices = []) => ({ text, choices });
    const dk = A.drinksToday();
    if (p.id === A.DRINKS_PLACE.id && dk && dk.st === 'yes' && !A.drinksBlock()) return mk(`${dk.f} waves you over to a booth in the back.`, [{ label: `Drinks with ${dk.f} (2 hours)`, fn: () => doA('drinks', 'here') }]);
    const known = BUYERS.filter(b => A.rel(b.id) >= 15).sort((a, b) => A.rel(b.id) - A.rel(a.id)).slice(0, 4);
    return mk(`${p.blurb}${known.length ? '' : '\n\nNobody in government knows you well enough for lunch yet. Build relationships (15+) first.'}`,
      [...known.map(b => ({ label: `Take ${b.short} to lunch ($92.40)`, fn: () => doA('lunch', b.id) })),
       ...A.PRIME_PROFILES.filter(x => A.prel(x.co) >= 10).slice(0, 3).map(x => ({ label: `Lunch with ${x.exec}, ${x.co} ($138.60)`, fn: () => doA('partner', x.co + '|lunch') })), ...(h >= 17 ? A.myLife().ppl.filter(x => x.rel !== 'kid').sort((a, b) => (b.rel === 'partner' ? 1 : 0) - (a.rel === 'partner' ? 1 : 0) || a.bond - b.bond).slice(0, 3).map(x => x.rel === 'partner' ? { label: `Date night with ${x.name.split(' ')[0]} ($260)`, fn: () => doA('life', x.id + '|date|out') } : { label: `Dinner with ${x.rel === 'mom' || x.rel === 'dad' ? 'your ' + x.name.toLowerCase() : x.name.split(' ')[0]} ($140)`, fn: () => doA('life', x.id + '|dinner|out') }) : []), { label: 'Eat here ($18.75)', fn: () => doA('eat') }]);
}
