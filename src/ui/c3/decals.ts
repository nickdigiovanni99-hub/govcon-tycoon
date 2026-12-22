// [surfaces] Decals: a 64-cell atlas drawn on a canvas at load (cracks, oil stains, gum, manhole covers and rust
// halos, tire marks, posters, stickers, tags, leaf litter, puddle outlines, tar snakes, splatter, litter, chalk),
// scattered on roads, sidewalks and the lower walls of buildings as two instanced meshes (ground and wall: two draw
// calls for the whole city). Density follows district wealth: poor blocks get more grime and tags, rich blocks
// stay clean. Decals take the wet-weather patch from weathering.ts and fade out with distance.
import * as THREE from 'three';
import { GPU } from '../gpu/core';
import { decalStage } from '../gpu/stages';
import { weather, type SurfHost } from './weathering';

const N = 8, CELL = 128, PAD = 5;   // 8 x 8 cells of 128 px
// cell ranges by kind
export const D = {
  crack: [0, 6], oil: [6, 12], gum: [12, 15], manhole: [15, 16], halo: [16, 17], drain: [17, 18], tire: [18, 22],
  poster: [22, 30], sticker: [30, 34], tag: [34, 42], leaves: [42, 48], puddle: [48, 52], tar: [52, 54],
  splat: [54, 56], litter: [56, 58], chalk: [58, 60], stain: [60, 62], dirt: [62, 64],
} as const;
type Kind = keyof typeof D;

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rr = (a: number, b: number) => a + (b - a) * rnd();
const pick = <T>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];

// ---------- the atlas ----------
type G = CanvasRenderingContext2D;
function drawCell(g: G, k: number) {
  const S = CELL - PAD * 2, c = S / 2;
  const kind = (Object.keys(D) as Kind[]).find(n => k >= D[n][0] && k < D[n][1])!, v = k - D[kind][0];
  g.lineCap = 'round'; g.lineJoin = 'round';
  const blob = (x: number, y: number, r: number, col: string, a0 = 1) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col.replace('A', String(a0))); gr.addColorStop(1, col.replace('A', '0')); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  if (kind === 'crack') {
    // branching hairline cracks, darker core with a lighter broken edge
    const walk = (x: number, y: number, a: number, len: number, w: number, depth: number) => {
      g.beginPath(); g.moveTo(x, y);
      for (let t = 0; t < len; t += 4) { a += rr(-0.5, 0.5); x += Math.cos(a) * 4; y += Math.sin(a) * 4; g.lineTo(x, y);
        if (depth < 2 && rnd() < 0.06) { g.stroke(); walk(x, y, a + rr(-1.4, 1.4), len * 0.4, w * 0.6, depth + 1); g.beginPath(); g.moveTo(x, y); } }
      g.lineWidth = w; g.stroke();
    };
    g.strokeStyle = 'rgba(12,12,12,0.85)';
    if (v < 3) walk(4, c + rr(-20, 20), rr(-0.3, 0.3), S * 1.1, 1.6 + v * 0.4, 0);
    else for (let q = 0; q < 3 + v; q++) walk(c + rr(-10, 10), c + rr(-10, 10), rnd() * 6.28, S * 0.35, 1.3, 1); // alligator star
  } else if (kind === 'oil') {
    for (let q = 0; q < 5 + v * 2; q++) blob(c + rr(-c * 0.4, c * 0.4), c + rr(-c * 0.4, c * 0.4), rr(c * 0.2, c * 0.55), 'rgba(8,8,10,A)', rr(0.35, 0.6));
    if (v % 2) { g.strokeStyle = 'rgba(70,40,90,0.08)'; g.lineWidth = 3; g.beginPath(); g.arc(c, c, c * 0.5, 0, 7); g.stroke(); } // a sheen ring
  } else if (kind === 'gum') {
    for (let q = 0; q < 26 + v * 14; q++) { const x = rr(4, S - 4), y = rr(4, S - 4), r = rr(2.5, 6); const t = rr(40, 75); g.fillStyle = `rgba(${t | 0},${t | 0},${(t - 4) | 0},${rr(0.6, 0.9)})`; g.beginPath(); g.ellipse(x, y, r, r * rr(0.7, 1), rnd() * 3, 0, 7); g.fill(); }
  } else if (kind === 'manhole') {
    const R = S * 0.46; g.fillStyle = '#2b2a28'; g.beginPath(); g.arc(c, c, R, 0, 7); g.fill();
    g.strokeStyle = '#4b4843'; g.lineWidth = 3; g.beginPath(); g.arc(c, c, R - 2, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(95,90,82,0.9)'; g.lineWidth = 2.2;
    for (let r = R * 0.2; r < R - 6; r += 7) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }
    for (let a = 0; a < 16; a++) { g.beginPath(); g.moveTo(c + Math.cos(a * 0.3927) * R * 0.2, c + Math.sin(a * 0.3927) * R * 0.2); g.lineTo(c + Math.cos(a * 0.3927) * (R - 6), c + Math.sin(a * 0.3927) * (R - 6)); g.stroke(); }
    g.fillStyle = '#5a564f'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillText('SEWER', c, c + 5);
    blob(c + 12, c - 8, R * 0.6, 'rgba(120,60,20,A)', 0.35);
  } else if (kind === 'halo') {
    blob(c, c, c * 0.98, 'rgba(110,62,28,A)', 0.55); blob(c, c, c * 0.6, 'rgba(30,26,22,A)', 0.5);
  } else if (kind === 'drain') {
    g.fillStyle = '#1e1d1b'; g.fillRect(c - S * 0.42, c - S * 0.2, S * 0.84, S * 0.4); g.fillStyle = '#4a4640';
    for (let x = c - S * 0.4; x < c + S * 0.4; x += 7) g.fillRect(x, c - S * 0.18, 3, S * 0.36);
    blob(c, c + S * 0.3, S * 0.3, 'rgba(20,20,18,A)', 0.4);
  } else if (kind === 'tire') {
    // a pair of curved skid marks
    const bend = (v - 1.5) * 0.012;
    for (const off of [-S * 0.2, S * 0.2]) {
      g.strokeStyle = `rgba(6,6,6,${rr(0.45, 0.7)})`; g.lineWidth = 9; g.beginPath();
      for (let t = 0; t <= 1.001; t += 0.05) { const y = 4 + t * (S - 8), x = c + off + bend * (y - c) * (y - c); if (t === 0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.stroke();
    }
  } else if (kind === 'poster') {
    // paste-up posters, layered and torn
    const cols = [['#d8cdb4', '#b5272a'], ['#f2e8d0', '#1d3d6e'], ['#e9d23a', '#222'], ['#2b2b2b', '#e8e2d0'], ['#c9502c', '#f3ead6'], ['#e6e6e2', '#3a6a3a'], ['#6a2a6a', '#f0d0f0'], ['#dfe3e6', '#c0392b']][v];
    for (let q = 0; q < 2; q++) {
      const w = S * rr(0.5, 0.75), h = S * rr(0.68, 0.92), x = rr(0, S - w), y = rr(0, S - h);
      g.fillStyle = cols[0]; g.fillRect(x, y, w, h);
      g.fillStyle = cols[1]; g.fillRect(x + w * 0.1, y + h * 0.08, w * 0.8, h * 0.22);
      for (let t = 0; t < 5; t++) g.fillRect(x + w * 0.1, y + h * (0.4 + t * 0.09), w * rr(0.4, 0.8), h * 0.04);
      if (rnd() < 0.6) { g.fillStyle = cols[1]; g.beginPath(); g.arc(x + w * 0.5, y + h * 0.55, w * 0.18, 0, 7); g.fill(); }
      // torn corner and weathering
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(x + w, y + h); g.lineTo(x + w - rr(10, 30), y + h); g.lineTo(x + w, y + h - rr(10, 40)); g.fill(); g.globalCompositeOperation = 'source-over';
      g.fillStyle = 'rgba(80,70,50,0.12)'; g.fillRect(x, y + h * 0.7, w, h * 0.3);
    }
  } else if (kind === 'sticker') {
    for (let q = 0; q < 6 + v * 2; q++) { g.fillStyle = pick(['#e33', '#fff', '#ffd400', '#2a6ad8', '#111', '#5c2']); const w = rr(10, 26), h = rr(8, 18); g.save(); g.translate(rr(10, S - 10), rr(10, S - 10)); g.rotate(rr(-0.4, 0.4)); if (rnd() < 0.3) { g.beginPath(); g.arc(0, 0, w / 2, 0, 7); g.fill(); } else g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(-w / 3, -2, w * 0.6, 3); g.restore(); }
  } else if (kind === 'tag') {
    // spray-paint tags: a few looping strokes with a soft overspray
    const col = pick(['#111', '#c8262b', '#2a5bd7', '#e9e9e9', '#f2c230', '#25a35a', '#9b3bd1']);
    g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 4;
    for (let w = 0; w < 2 + (v % 3); w++) {
      g.lineWidth = rr(3, 6); g.beginPath(); let x = rr(8, 30), y = c + rr(-20, 20); g.moveTo(x, y);
      while (x < S - 10) { const nx = x + rr(6, 18), ny = c + rr(-S * 0.3, S * 0.3); g.quadraticCurveTo(x + rr(-10, 10), y + rr(-30, 30), nx, ny); x = nx; y = ny; }
      g.stroke();
    }
    if (v > 4) { g.lineWidth = 2; g.beginPath(); g.moveTo(10, c + 28); g.lineTo(S - 10, c + 24); g.stroke(); }
    g.shadowBlur = 0;
    for (let d = 0; d < 6; d++) { g.fillStyle = col; g.fillRect(rr(10, S - 10), c + rr(10, 40), 1.5, rr(6, 20)); } // drips
  } else if (kind === 'leaves') {
    const pal = v < 3 ? ['#8a5a22', '#a8742a', '#6f4a1c', '#b5862e', '#5d6a2a'] : ['#7a4a1e', '#5a3a1a', '#8d6a2a', '#4a3a20'];
    for (let q = 0; q < 50 + v * 12; q++) {
      const x = rr(6, S - 6), y = rr(6, S - 6), r = rr(3, 7); if (Math.hypot(x - c, y - c) > c * rr(0.6, 1)) continue;
      g.fillStyle = pick(pal); g.save(); g.translate(x, y); g.rotate(rnd() * 6.3); g.beginPath(); g.ellipse(0, 0, r, r * 0.5, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(40,25,10,0.5)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.stroke(); g.restore();
    }
  } else if (kind === 'puddle') {
    // dried puddle outline: a silt ring and a darker damp centre
    g.save(); g.translate(c, c); g.scale(1, rr(0.5, 0.8)); g.beginPath();
    for (let a = 0; a <= 6.3; a += 0.3) { const r = c * (0.75 + 0.2 * Math.sin(a * 3 + v)); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath(); g.fillStyle = 'rgba(20,20,22,0.28)'; g.fill(); g.strokeStyle = 'rgba(150,130,100,0.45)'; g.lineWidth = 3; g.stroke(); g.restore();
  } else if (kind === 'tar') {
    g.strokeStyle = 'rgba(5,5,6,0.85)'; g.lineWidth = 6; g.beginPath(); let x = 4, y = c;
    g.moveTo(x, y); while (x < S - 4) { x += 8; y += rr(-6, 6); g.lineTo(x, y); if (rnd() < 0.15) { g.moveTo(x, y); } } g.stroke();
    g.lineWidth = 4; g.beginPath(); g.moveTo(c, 4); for (let yy = 4; yy < S - 4; yy += 8) g.lineTo(c + rr(-8, 8) + v * 6, yy); g.stroke();
  } else if (kind === 'splat') {
    const col = v ? 'rgba(235,235,230,A)' : 'rgba(220,180,40,A)';
    blob(c, c, c * 0.35, col, 0.9); for (let q = 0; q < 30; q++) blob(c + rr(-c, c) * 0.9, c + rr(-c, c) * 0.9, rr(1, 5), col, 0.9);
  } else if (kind === 'litter') {
    for (let q = 0; q < 14; q++) { const x = rr(8, S - 8), y = rr(8, S - 8); g.fillStyle = pick(['#e8e0c8', '#d8d4cc', '#c49a6c', '#fff']); g.save(); g.translate(x, y); g.rotate(rnd() * 6); g.fillRect(-1.5, -6, 3, 12); g.fillStyle = '#c7773a'; g.fillRect(-1.5, 3, 3, 3); g.restore(); }
    if (v) { g.fillStyle = 'rgba(240,240,236,0.9)'; g.save(); g.translate(c, c); g.rotate(0.5); g.fillRect(-14, -10, 28, 20); g.fillStyle = '#c33'; g.fillRect(-14, -3, 28, 5); g.restore(); }
  } else if (kind === 'chalk') {
    g.strokeStyle = pick(['rgba(240,180,200,0.8)', 'rgba(170,210,250,0.8)', 'rgba(250,240,170,0.8)']); g.lineWidth = 3;
    if (v === 0) { for (let q = 0; q < 6; q++) g.strokeRect(c - 16 + (q % 2) * 0, 6 + q * 18, 32, 18); }
    else { g.beginPath(); g.arc(c, c - 10, 22, 0, 7); g.stroke(); for (let a = 0; a < 8; a++) { g.beginPath(); g.moveTo(c + Math.cos(a * 0.8) * 28, c - 10 + Math.sin(a * 0.8) * 28); g.lineTo(c + Math.cos(a * 0.8) * 38, c - 10 + Math.sin(a * 0.8) * 38); g.stroke(); } }
  } else if (kind === 'stain') {
    for (let q = 0; q < 8; q++) blob(c + rr(-20, 20), c + rr(-c * 0.7, c * 0.7), rr(12, 30), 'rgba(30,26,20,A)', 0.4);
  } else {
    for (let q = 0; q < 10; q++) blob(c + rr(-c * 0.6, c * 0.6), c + rr(-c * 0.6, c * 0.6), rr(8, 26), v ? 'rgba(50,45,38,A)' : 'rgba(80,74,64,A)', 0.42);
  }
}
let atlasTex: THREE.CanvasTexture | null = null;
export function decalAtlas() {
  if (atlasTex) return atlasTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = N * CELL; const g = cv.getContext('2d')!;
  for (let k = 0; k < N * N; k++) { seed = 11 + k * 131; g.save(); g.translate((k % N) * CELL + PAD, Math.floor(k / N) * CELL + PAD); g.beginPath(); g.rect(0, 0, CELL - 2 * PAD, CELL - 2 * PAD); g.clip(); drawCell(g, k); g.restore(); }
  const t = atlasTex = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// ---------- district wealth ----------
const WEALTH: Record<string, number> = {
  tower_blue: 0.9, tower_teal: 0.9, tower_dark: 0.9, glass_mid: 0.85, glass_mid_b: 0.85, casino_tower: 0.7, deco_tower: 0.8, deco_tower_b: 0.75,
  office_stone: 0.85, office_gray: 0.7, office_brick: 0.55, gov_tower: 0.8, hotel: 0.85, apartments: 0.55, rowhouses: 0.5, brownstones: 0.75,
  retail: 0.35, garage: 0.25, brutalist: 0.5, civic: 0.85, civic_wide: 0.85, pavilion: 0.8, terminal: 0.7, hangar: 0.3, clubhouse: 0.9,
  stucco: 0.45, stucco_b: 0.5, deco_mint: 0.6, deco_pink: 0.6, deco_yellow: 0.6,
};

interface Inst { x: number; y: number; z: number; yaw: number; sx: number; sz: number; cell: number; a: number; wall?: boolean }

export class Decals {
  manholes: { x: number; y: number; z: number }[] = [];
  ground: THREE.InstancedMesh | null = null; walls: THREE.InstancedMesh | null = null;
  wealth = new Map<string, number>();
  constructor(public host: SurfHost) {
    const M = host.map, Gd = M.grid;
    for (const b of M.blocks) {
      let w = b.kind === 'park' ? 0.8 : b.kind === 'plaza' ? 0.7 : 0.5;
      if (b.kind === 'lots' && b.lots) { const ids = b.lots.filter(Boolean).map((id: string) => WEALTH[id.replace(/_w$/, '')] ?? 0.5); if (ids.length) w = ids.reduce((a: number, c: number) => a + c, 0) / ids.length; }
      this.wealth.set(b.i + ',' + b.j, w);
    }
    const wAt = (x: number, z: number) => this.wealth.get(Math.floor((x - Gd.road) / Gd.pitch) + ',' + Math.floor((z - Gd.road) / Gd.pitch)) ?? 0.55;
    seed = 4711; const items: Inst[] = [];
    const cellOf = (k: Kind) => D[k][0] + Math.floor(rnd() * (D[k][1] - D[k][0]));
    const choose = (w: [Kind, number][]) => { let t = rnd() * w.reduce((a, c) => a + c[1], 0); for (const [k, p] of w) { if ((t -= p) <= 0) return k; } return w[0][0]; };
    const net = host.net;
    // ---- roads ----
    for (const e of net.edges) {
      if (e.struct !== 'grade' || !(e.cls === 'local' || e.cls === 'avenue' || e.cls === 'parkway')) continue;
      const halfW = e.cls === 'local' ? 8.6 : 8.6, lp: number[] = e.lanePos || [1.8];
      // manholes down the lanes, about one per 45 m, each with a rust halo
      for (let s = 20 + rnd() * 20; s < e.len - 15; s += 35 + rnd() * 30) {
        const sg = rnd() < 0.5 ? -1 : 1, lat = sg * (lp[Math.floor(rnd() * lp.length)] + rr(-0.4, 0.4)), p = net.at(e, s, lat);
        if (!this.onRoad(p.x, p.z, p.y)) continue;
        this.manholes.push({ x: p.x, y: p.y, z: p.z });
        items.push({ x: p.x, y: p.y + 0.017, z: p.z, yaw: rnd() * 6.28, sx: 2.1, sz: 2.1, cell: D.halo[0], a: rr(0.5, 0.9) });
        items.push({ x: p.x, y: p.y + 0.02, z: p.z, yaw: rnd() * 6.28, sx: 0.78, sz: 0.78, cell: D.manhole[0], a: 1 });
      }
      // storm drains at the gutters near the ends
      for (const s of [16, e.len - 16]) for (const sg of [-1, 1]) if (rnd() < 0.6) { const p = net.at(e, s, sg * (halfW - 0.35)); if (this.onRoad(p.x, p.z, p.y)) items.push({ x: p.x, y: p.y + 0.02, z: p.z, yaw: -Math.atan2(p.dz, p.dx), sx: 1.0, sz: 0.5, cell: D.drain[0], a: 1 }); }
      for (let s = 14; s < e.len - 14;) {
        const p0 = net.at(e, s), w = wAt(p0.x, p0.z), dens = 0.55 + (1 - w) * 1.2;
        s += rr(4, 11) / dens;
        const k = choose([['crack', 3 + 3 * (1 - w)], ['oil', 3], ['tire', 1], ['tar', 1.5 * (1 - w) + 0.3], ['puddle', 1.2], ['stain', 1], ['leaves', 0.8], ['splat', 0.15], ['dirt', 0.8]]);
        let lat: number;
        if (k === 'oil') lat = (rnd() < 0.5 ? -1 : 1) * (lp[Math.floor(rnd() * lp.length)] + rr(-0.3, 0.3));
        else if (k === 'leaves' || k === 'puddle' || k === 'dirt') lat = (rnd() < 0.5 ? -1 : 1) * rr(halfW - 1.6, halfW - 0.3);
        else lat = rr(-halfW + 0.5, halfW - 0.5);
        const p = net.at(e, s, lat); if (!this.onRoad(p.x, p.z, p.y)) continue;
        const roadYaw = -Math.atan2(p.dz, p.dx);
        const sz = k === 'tire' ? [rr(1.8, 2.4), rr(5, 9)] : k === 'crack' ? [rr(1.5, 4), rr(1.5, 4)] : k === 'tar' ? [rr(2, 4), rr(2, 4)] : k === 'oil' ? [rr(0.9, 1.8), rr(1.2, 2.4)] : k === 'puddle' ? [rr(1.5, 3), rr(2, 4)] : [rr(1, 2.2), rr(1, 2.2)];
        items.push({ x: p.x, y: p.y + 0.014 + rnd() * 0.004, z: p.z, yaw: k === 'tire' || k === 'oil' ? roadYaw + Math.PI / 2 + rr(-0.15, 0.15) : rnd() * 6.28, sx: sz[0], sz: sz[1], cell: cellOf(k), a: rr(0.55, 1) });
      }
    }
    // ---- sidewalks: along each kerbed block's outer band ----
    const KERB = 0.15, SW = 4;
    for (const b of net.blocks) {
      if (b.kind !== 'block') continue;
      const sides: [number, number, number, number, number][] = [[b.x0, b.z0, 1, 0, b.x1 - b.x0], [b.x1, b.z0, 0, 1, b.z1 - b.z0], [b.x1, b.z1, -1, 0, b.x1 - b.x0], [b.x0, b.z1, 0, -1, b.z1 - b.z0]];
      for (const [px, pz, rx, rz, L] of sides) {
        const ix = -rz, iz = rx;   // inward
        for (let s = 4; s < L - 4;) {
          const w = wAt(px + rx * s + ix * 2, pz + rz * s + iz * 2), dens = 0.45 + (1 - w) * 1.3; s += rr(3, 8) / dens;
          const d = rr(0.6, SW - 0.4), x = px + rx * s + ix * d, z = pz + rz * s + iz * d;
          const wk = net.walkableAt(x, z, 0.5); if (!wk || wk.kind !== 'sidewalk' || Math.abs(wk.y - KERB) > 0.1) continue;
          const k = choose([['gum', 3 * (1.2 - w)], ['stain', 1.2], ['crack', 1], ['leaves', 1.4], ['litter', 1.2 * (1 - w)], ['puddle', 0.6], ['dirt', 1.2], ['chalk', 0.2], ['splat', 0.2], ['oil', 0.3]]);
          const sc = k === 'gum' ? rr(1.2, 2.2) : k === 'chalk' ? rr(0.9, 1.4) : k === 'litter' ? rr(0.7, 1.1) : rr(0.8, 1.8);
          items.push({ x, y: wk.y + 0.012 + rnd() * 0.004, z, yaw: rnd() * 6.28, sx: sc, sz: sc * rr(0.8, 1.25), cell: cellOf(k), a: rr(0.5, 1) });
        }
      }
    }
    // ---- lower walls: posters, stickers and tags on street faces ----
    for (const c of host.colliders) {
      const w0 = c.x1 - c.x0, d0 = c.z1 - c.z0; if (w0 < 8 || d0 < 8 || w0 > 120 || d0 > 120) continue;   // rowhouse colliders include stoops: skip them
      const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, w = wAt(cx, cz); if (w > 0.8) continue;
      const faces: [number, number, number, number, number][] = [[c.x0 + 0.3, c.z0 + 0.3, 1, 0, w0 - 0.6], [c.x1 - 0.3, c.z0 + 0.3, 0, 1, d0 - 0.6], [c.x1 - 0.3, c.z1 - 0.3, -1, 0, w0 - 0.6], [c.x0 + 0.3, c.z1 - 0.3, 0, -1, d0 - 0.6]];
      for (const [px, pz, rx, rz, L] of faces) {
        const nx = rz, nz = -rx;   // outward (the face runs clockwise seen from above)
        const ox = px + rx * L / 2 + nx * 1.5, oz = pz + rz * L / 2 + nz * 1.5, wk = net.walkableAt(ox, oz, 0.5);
        if (!wk || wk.kind !== 'sidewalk') continue;
        if (L < 8) continue;
        const n = Math.round(L / 9 * (1 - w) * 1.6 * rnd() + (1 - w) * 1.2 * rnd());
        for (let q = 0; q < n; q++) {
          const k = choose([['poster', 2 * (1 - w)], ['tag', 3 * (1 - w) * (1 - w)], ['sticker', 1.2], ['stain', 0.8], ['dirt', 0.6]]);
          const s = rr(1, L - 1), x = px + rx * s + nx * 0.03, z = pz + rz * s + nz * 0.03;
          const sw = k === 'tag' ? rr(1.4, 2.8) : k === 'poster' ? rr(1.0, 1.8) : k === 'sticker' ? rr(0.4, 0.6) : rr(1, 2);
          const y = k === 'tag' ? rr(0.5, 1.4) + sw * 0.25 : k === 'poster' ? rr(1.0, 1.6) : k === 'stain' || k === 'dirt' ? rr(0.4, 0.9) : rr(1.1, 1.6);
          items.push({ x, y: KERB + y, z, yaw: Math.atan2(nx, nz), sx: sw, sz: k === 'tag' ? sw * 0.6 : sw, cell: cellOf(k), a: rr(0.75, 1), wall: true });
        }
      }
    }
    this.ground = this.mesh(items.filter(i => !i.wall), false);
    this.walls = this.mesh(items.filter(i => i.wall), true);
  }
  onRoad(x: number, z: number, y: number) { const s = this.host.net.surfaceAt(x, z, y + 0.3); return !!s && !!s.edge && Math.abs(s.y - y) < 0.3; }
  mesh(list: Inst[], wall: boolean) {
    if (!list.length) return null;
    const geo = new THREE.PlaneGeometry(1, 1); if (!wall) geo.rotateX(-Math.PI / 2);
    const cell = new Float32Array(list.length * 2);
    const mat = new THREE.MeshStandardMaterial({ map: decalAtlas(), transparent: true, depthWrite: false, roughness: 0.85, metalness: 0,
      polygonOffset: true, polygonOffsetFactor: wall ? -2 : -3, polygonOffsetUnits: wall ? -2 : -3 });
    if (GPU.on) decalStage(mat, N);
    else mat.onBeforeCompile = (sh) => {
      sh.vertexShader = 'attribute vec2 aCell;\nvarying float vDecalA;\n' + sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        vMapUv = (uv + vec2(mod(aCell.x, ${N}.0), ${N - 1}.0 - floor(aCell.x / ${N}.0))) / ${N}.0; vDecalA = aCell.y;`);
      sh.fragmentShader = 'varying float vDecalA;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a *= vDecalA;');
    };
    if (!GPU.on) mat.customProgramCacheKey = () => 'decal';
    weather(mat, 'decal');
    const m = new THREE.InstancedMesh(geo, mat, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    list.forEach((it, k) => {
      q.setFromAxisAngle(up, it.yaw); m4.compose(new THREE.Vector3(it.x, it.y, it.z), q, new THREE.Vector3(it.sx, 1, wall ? 1 : it.sz));
      if (wall) m4.compose(new THREE.Vector3(it.x, it.y, it.z), q, new THREE.Vector3(it.sx, it.sz, 1));
      m.setMatrixAt(k, m4); cell[k * 2] = it.cell; cell[k * 2 + 1] = it.a;
    });
    geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 2));
    m.receiveShadow = true; m.castShadow = false; m.renderOrder = 1; m.name = wall ? 'decals:wall' : 'decals:ground';
    m.computeBoundingSphere(); m.frustumCulled = false; this.host.scene.add(m);
    return m;
  }
}
