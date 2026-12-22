// Procedural facade textures for the 3D city. Every style is drawn once on a canvas and cached:
//   map  - albedo (sRGB): wall material, window frames, glass with sky reflection, blinds, sills, lintels
//   data - linear: R = window mask (lit at night, per-window hash in the shader), G = roughness, B = metalness
// A texture covers `cols` bays x `rows` floors; buildings map one bay / one floor to one cell, so windows
// always land whole on a face. Materials made here share one shader patch (lit windows that vary per window).
import * as THREE from 'three';
import { GPU } from '../gpu/core';
import { facadeStage, atlasStage, envSkyMaterial } from '../gpu/windows';
import { pmremFor } from '../gpu/renderer';
import { weather } from './weathering';
import { SHOPS, CARD_COLS, CARD_ROWS, LOBBY_CARD, drawShop, shopAtlas } from './shops';

export interface Facade { map: THREE.Texture; data: THREE.Texture; cols: number; rows: number }
type Ctx = CanvasRenderingContext2D;

let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rr = (a: number, b: number) => a + (b - a) * rnd();
function hex(c: string, k = 1, add = 0) { const o = new THREE.Color(c); o.r = Math.min(1, o.r * k + add); o.g = Math.min(1, o.g * k + add); o.b = Math.min(1, o.b * k + add); return '#' + o.getHexString(); }
const g8 = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
/** data colour: window mask, roughness, metalness */
const dc = (mask: number, rough: number, metal: number) => `rgb(${g8(mask)},${g8(rough)},${g8(metal)})`;

// ---------- painters ----------
function noise(g: Ctx, w: number, h: number, base: string, amt: number, n = 6000, size = 2) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let k = 0; k < n; k++) { const v = rr(-amt, amt); g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; g.fillRect(rnd() * w, rnd() * h, rr(1, size), rr(1, size)); }
}
function streaks(g: Ctx, w: number, h: number, a = 0.05) {
  // rain streaks and soot: darker vertical stains under sills and at the top
  for (let k = 0; k < w / 6; k++) { const x = rnd() * w, y = rnd() * h, l = rr(10, h * 0.3); const gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, `rgba(30,25,20,${a * rr(0.5, 1.5)})`); gr.addColorStop(1, 'rgba(30,25,20,0)'); g.fillStyle = gr; g.fillRect(x, y, rr(1, 4), l); }
}
/**
 * Mark the wall of a brick style for the shader: pixels that still have the wall's own hue get roughness 0.97 in the
 * data map (nothing else is that rough), so frames, lintels, doors and sills stay smooth.
 */
function brickMask(g: Ctx, d: Ctx, w: number, h: number, wall: string) {
  const a = g.getImageData(0, 0, w, h).data, o = d.getImageData(0, 0, w, h), b = o.data, n = parseInt(wall.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255], s = c[0] + c[1] + c[2];
  for (let k = 0; k < a.length; k += 4) {
    const q = a[k] + a[k + 1] + a[k + 2]; if (b[k] > 8 || q < s * 0.6 || q > s * 1.03) continue;
    if (Math.abs(a[k] / q - c[0] / s) + Math.abs(a[k + 1] / q - c[1] / s) + Math.abs(a[k + 2] / q - c[2] / s) < 0.02) b[k + 1] = 247;
  }
  d.putImageData(o, 0, 0);
}
function stone(g: Ctx, w: number, h: number, base: string, course: number, blockW: number, joint = 'rgba(0,0,0,0.12)') {
  noise(g, w, h, base, 0.035, w * h / 40);
  g.fillStyle = joint;
  for (let y = 0, row = 0; y < h; y += course, row++) {
    g.fillRect(0, y, w, 1);
    for (let x = (row % 2) * blockW / 2; x < w; x += blockW) g.fillRect(x, y, 1, course);
  }
}
/** glass with a sky reflection gradient, optional blind and a curtain, written to both canvases */
function glass(g: Ctx, d: Ctx, x: number, y: number, w: number, h: number, tint: string, o: { metal?: number; blinds?: boolean; refl?: number; dark?: number } = {}) {
  const k = rr(0.85, 1.12) * (o.dark ?? 1);
  const gr = g.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, hex(tint, 1.55 * k, 0.05 * (o.refl ?? 1))); gr.addColorStop(0.45, hex(tint, 1.0 * k)); gr.addColorStop(1, hex(tint, 0.7 * k));
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  // a diagonal reflection streak now and then
  if (rnd() < 0.35) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = `rgba(255,255,255,${rr(0.04, 0.1)})`; g.beginPath(); const s = rr(-w, w); g.moveTo(x + s, y + h); g.lineTo(x + s + w * 0.5, y + h); g.lineTo(x + s + w * 1.3, y); g.lineTo(x + s + w * 0.8, y); g.fill(); g.restore(); }
  d.fillStyle = dc(rr(0.75, 1), 0.06, o.metal ?? 0.15); d.fillRect(x, y, w, h);
  // interior: blinds pulled down part way, or curtains at the sides
  const r = rnd();
  if ((o.blinds ?? true) && r < 0.4) {
    const bv = rr(185, 230), bh = h * rr(0.15, 0.7); g.fillStyle = `rgba(${bv | 0},${(bv * 0.97) | 0},${(bv * 0.9) | 0},0.8)`; g.fillRect(x, y, w, bh);
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (let yy = y + 2; yy < y + bh; yy += 3) g.fillRect(x, yy, w, 1);
    d.fillStyle = dc(0.55, 0.6, 0); d.fillRect(x, y, w, bh);
  } else if ((o.blinds ?? true) && r < 0.55) {
    const v = rr(150, 225), cw = w * rr(0.15, 0.3), col = `rgba(${v | 0},${(v * rr(0.9, 0.97)) | 0},${(v * rr(0.78, 0.9)) | 0},0.85)`; g.fillStyle = col; g.fillRect(x, y, cw, h); g.fillRect(x + w - cw, y, cw, h);
    d.fillStyle = dc(0.6, 0.7, 0); d.fillRect(x, y, cw, h); d.fillRect(x + w - cw, y, cw, h);
  }
}
function frame(g: Ctx, d: Ctx, x: number, y: number, w: number, h: number, col: string, t: number, metal = 0.2) {
  g.fillStyle = col; d.fillStyle = dc(0, 0.45, metal);
  for (const [a, b, c, e] of [[x - t, y - t, w + 2 * t, t], [x - t, y + h, w + 2 * t, t], [x - t, y, t, h], [x + w, y, t, h]]) { g.fillRect(a, b, c, e); d.fillRect(a, b, c, e); }
}
function bars(g: Ctx, d: Ctx, x: number, y: number, w: number, h: number, col: string, nx: number, ny: number, t = 1.5) {
  g.fillStyle = col; d.fillStyle = dc(0, 0.5, 0.1);
  for (let i = 1; i < nx; i++) { const xx = x + w * i / nx - t / 2; g.fillRect(xx, y, t, h); d.fillRect(xx, y, t, h); }
  for (let j = 1; j < ny; j++) { const yy = y + h * j / ny - t / 2; g.fillRect(x, yy, w, t); d.fillRect(x, yy, w, t); }
}
/** the reveal of a punched window: shadow on the top and left inner edge */
function reveal(g: Ctx, x: number, y: number, w: number, h: number, s: number) {
  g.fillStyle = 'rgba(0,0,0,0.38)'; g.fillRect(x, y, w, s); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x, y, s * 0.8, h);
}
function sill(g: Ctx, d: Ctx, x: number, y: number, w: number, col: string, hgt = 3) {
  g.fillStyle = col; g.fillRect(x - 3, y, w + 6, hgt); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - 3, y + hgt, w + 6, 2); d.fillStyle = dc(0, 0.8, 0); d.fillRect(x - 3, y, w + 6, hgt + 2);
}

// ---------- styles ----------
export interface Style {
  kind: 'punched' | 'curtain' | 'ribbon' | 'grid' | 'garage' | 'row' | 'classical' | 'deco' | 'store' | 'lobby' | 'plain' | 'arched' | 'gothic' | 'hotel' | 'modern';
  wall: string; glass?: string; frame?: string; trim?: string; mat?: 'brick' | 'stone' | 'concrete' | 'stucco' | 'panel' | 'metal' | 'tiles' | 'shingle' | 'patina';
  cols?: number; rows?: number; px?: number; rough?: number; metal?: number;
}
export const STYLES: Record<string, Style> = {
  // curtain walls (Rosslyn, Crystal City)
  cw_blue: { kind: 'curtain', wall: '#2b4058', glass: '#2e4a66', frame: '#8a96a2', cols: 8, rows: 8, metal: 0.55 },
  cw_teal: { kind: 'curtain', wall: '#24484a', glass: '#2b5a5c', frame: '#9aa6a8', cols: 8, rows: 8, metal: 0.55 },
  cw_dark: { kind: 'curtain', wall: '#1d2329', glass: '#232c36', frame: '#3a4148', cols: 8, rows: 8, metal: 0.6 },
  cw_silver: { kind: 'curtain', wall: '#6d7884', glass: '#4b6178', frame: '#c4c9ce', cols: 8, rows: 8, metal: 0.5 },
  cw_gold: { kind: 'curtain', wall: '#5d4a22', glass: '#6b5526', frame: '#b89a52', cols: 8, rows: 8, metal: 0.7 },
  // masonry offices (D.C.)
  limestone: { kind: 'punched', wall: '#d3c7ae', glass: '#2f3a46', frame: '#5a5f63', trim: '#e2d8c2', mat: 'stone', cols: 8, rows: 8 },
  limestone_w: { kind: 'classical', wall: '#d8cfba', glass: '#323d48', frame: '#3e4348', trim: '#e6dfcd', mat: 'stone', cols: 6, rows: 6 },
  granite: { kind: 'punched', wall: '#a9a39a', glass: '#2a333c', frame: '#2d3135', trim: '#bdb7ad', mat: 'stone', cols: 8, rows: 8 },
  precast: { kind: 'ribbon', wall: '#b9b7b0', glass: '#2c3a48', frame: '#6c7176', mat: 'concrete', cols: 8, rows: 8 },
  precast_warm: { kind: 'ribbon', wall: '#c8bca6', glass: '#30404e', frame: '#7a7468', mat: 'concrete', cols: 8, rows: 8 },
  brick_red: { kind: 'punched', wall: '#8e4634', glass: '#28313a', frame: '#e8e2d4', trim: '#d9cdb4', mat: 'brick', cols: 8, rows: 8 },
  brick_brown: { kind: 'punched', wall: '#6e4a3a', glass: '#28313a', frame: '#d8d0c0', trim: '#cdbf9f', mat: 'brick', cols: 8, rows: 8 },
  brick_tan: { kind: 'punched', wall: '#b59a74', glass: '#2a333c', frame: '#4a4844', trim: '#d8ccb2', mat: 'brick', cols: 8, rows: 8 },
  gov: { kind: 'grid', wall: '#c4bba8', glass: '#2c3742', frame: '#4c5156', mat: 'stone', cols: 8, rows: 8 },
  brutal: { kind: 'grid', wall: '#a9a397', glass: '#262c32', frame: '#3a3e42', mat: 'concrete', cols: 8, rows: 8 },
  hotel: { kind: 'hotel', wall: '#d8c9ab', glass: '#33404c', frame: '#ece6d8', trim: '#e8dcc2', mat: 'stone', cols: 8, rows: 8 },
  apt_brick: { kind: 'punched', wall: '#9a5240', glass: '#2a3138', frame: '#ebe6da', trim: '#d4c6aa', mat: 'brick', cols: 8, rows: 8 },
  apt_modern: { kind: 'modern', wall: '#d6d2c8', glass: '#2d3d4c', frame: '#4a4f55', trim: '#8a6a52', mat: 'panel', cols: 8, rows: 8 },
  apt_gray: { kind: 'modern', wall: '#8d9196', glass: '#2a3846', frame: '#3a3e44', trim: '#c9c2b4', mat: 'panel', cols: 8, rows: 8 },
  garage: { kind: 'garage', wall: '#a8a6a0', glass: '#1a1c1f', frame: '#8a8984', mat: 'concrete', cols: 8, rows: 4 },
  deco: { kind: 'deco', wall: '#e3dac6', glass: '#2e3944', frame: '#4c4a44', trim: '#c9bfa6', mat: 'stone', cols: 8, rows: 8 },
  deco_brick: { kind: 'deco', wall: '#9c6a4e', glass: '#2a323a', frame: '#3c3a36', trim: '#d6c8a8', mat: 'brick', cols: 8, rows: 8 },
  stucco: { kind: 'punched', wall: '#e6d6b8', glass: '#33404c', frame: '#f4f0e6', trim: '#f0e8d6', mat: 'stucco', cols: 8, rows: 8 },
  stucco_white: { kind: 'modern', wall: '#efece4', glass: '#30404e', frame: '#d0ccc2', trim: '#a8a296', mat: 'stucco', cols: 8, rows: 8 },
  // rowhouse fronts: one house = one tile (3 bays x 3 floors)
  row_brick: { kind: 'row', wall: '#9a4b38', glass: '#262c33', frame: '#f2eee4', trim: '#efe9dc', mat: 'brick', cols: 3, rows: 3 },
  row_paint: { kind: 'row', wall: '#f1ede4', glass: '#262c33', frame: '#fbfaf6', trim: '#ffffff', mat: 'brick', cols: 3, rows: 3 },
  row_brown: { kind: 'row', wall: '#6a4636', glass: '#262c33', frame: '#e8e0cc', trim: '#d7c9a8', mat: 'stone', cols: 3, rows: 3 },
  // ground floors
  store: { kind: 'store', wall: '#3a3a3a', glass: '#3a4a56', frame: '#2a2c2e', cols: 8, rows: 1, px: 4096 },
  lobby: { kind: 'lobby', wall: '#c9c1b0', glass: '#34495c', frame: '#2c2f33', cols: 4, rows: 1, px: 1024 },
  lobby_dark: { kind: 'lobby', wall: '#3c434b', glass: '#34495c', frame: '#1c2024', cols: 4, rows: 1, px: 1024 },
  // landmarks
  arched_sand: { kind: 'arched', wall: '#9a4a3c', glass: '#2a2e33', frame: '#3a2a26', trim: '#b2604e', mat: 'stone', cols: 6, rows: 4 },
  arched_lime: { kind: 'arched', wall: '#dcd4c2', glass: '#2c343c', frame: '#3a3c3e', trim: '#ebe5d6', mat: 'stone', cols: 6, rows: 4 },
  gothic: { kind: 'gothic', wall: '#c6c0b2', glass: '#3a3550', frame: '#5a5650', trim: '#d4cec0', mat: 'stone', cols: 4, rows: 2 },
  // blank walls, roofs and materials
  party_brick: { kind: 'plain', wall: '#8a4c3c', mat: 'brick' },
  party_conc: { kind: 'plain', wall: '#a7a49d', mat: 'concrete' },
  marble: { kind: 'plain', wall: '#ece7dc', mat: 'stone', rough: 0.55 },
  marble_shade: { kind: 'plain', wall: '#ddd5c4', mat: 'stone', rough: 0.55 },
  sandstone: { kind: 'plain', wall: '#9a4a3c', mat: 'stone' },
  limestone_plain: { kind: 'plain', wall: '#d6ccb6', mat: 'stone' },
  roof: { kind: 'plain', wall: '#5d5e5c', mat: 'concrete', rough: 0.95 },
  roof_tile: { kind: 'plain', wall: '#f0d2c0', mat: 'tiles', rough: 0.8 },
  slate: { kind: 'plain', wall: '#c4c8cc', mat: 'shingle', rough: 0.7 },
  copper: { kind: 'plain', wall: '#e4f0ea', mat: 'patina', rough: 0.55, metal: 0.2 },
  metal: { kind: 'plain', wall: '#9a9fa4', mat: 'metal', rough: 0.45, metal: 0.6 },
  dark_metal: { kind: 'plain', wall: '#2e3236', mat: 'metal', rough: 0.5, metal: 0.5 },
};

const cache = new Map<string, Facade>();
export function facade(name: string): Facade {
  let f = cache.get(name); if (f) return f;
  const st = STYLES[name] || STYLES.limestone;
  const cols = st.cols ?? 4, rows = st.rows ?? 4, W = st.px ?? (st.kind === 'plain' ? 256 : 512), H = st.kind === 'store' || st.kind === 'lobby' ? W / cols : W;
  const c = document.createElement('canvas'), e = document.createElement('canvas'); c.width = e.width = W; c.height = e.height = H;
  const g = c.getContext('2d')!, d = e.getContext('2d')!;
  seed = 1 + [...name].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 100000;
  const cw = W / cols, ch = H / rows;
  // wall material
  const wallBase = () => {
    if (st.mat === 'brick') { g.fillStyle = st.wall; g.fillRect(0, 0, W, H); } // the courses are a scan laid on in the shader (brickMask)
    else if (st.mat === 'stone') stone(g, W, H, st.wall, ch / 6, cw / 1.5);
    else if (st.mat === 'concrete') { noise(g, W, H, st.wall, 0.05, W * H / 25); g.fillStyle = 'rgba(0,0,0,0.08)'; for (let x = 0; x < W; x += cw) g.fillRect(x, 0, 1, H); }
    else if (st.mat === 'panel') { noise(g, W, H, st.wall, 0.03, W * H / 50); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let x = 0; x < W; x += cw / 2) g.fillRect(x, 0, 1, H); for (let y = 0; y < H; y += ch / 2) g.fillRect(0, y, W, 1); }
    else if (st.mat === 'metal') { noise(g, W, H, st.wall, 0.04, W * H / 30); }
    else if (st.mat === 'tiles') {
      // barrel tiles: rows of rounded courses, each tile lit on one side
      noise(g, W, H, st.wall, 0.05, W * H / 30); const tw = W / 16, th = H / 12;
      for (let y = 0; y < H; y += th) for (let x = 0; x < W; x += tw) { const gr = g.createLinearGradient(x, 0, x + tw, 0); const k = rr(0.85, 1.1); gr.addColorStop(0, hex(st.wall, 0.7 * k)); gr.addColorStop(0.4, hex(st.wall, 1.05 * k)); gr.addColorStop(1, hex(st.wall, 0.75 * k)); g.fillStyle = gr; g.fillRect(x + 1, y, tw - 2, th - 2); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, y + th - 2, tw, 2); }
    } else if (st.mat === 'shingle') {
      noise(g, W, H, st.wall, 0.05, W * H / 30); const tw = W / 12, th = H / 16;
      for (let y = 0, row = 0; y < H; y += th, row++) for (let x = (row % 2) * tw / 2 - tw; x < W; x += tw) { g.fillStyle = hex(st.wall, rr(0.82, 1.08)); g.fillRect(x + 1, y, tw - 2, th - 1); g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x, y + th - 1.5, tw, 1.5); }
    } else if (st.mat === 'patina') {
      noise(g, W, H, st.wall, 0.06, W * H / 20); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let x = 0; x < W; x += W / 12) g.fillRect(x, 0, 2, H);
      for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '90,70,50' : '255,255,255'},${rr(0.04, 0.12)})`; g.fillRect(rnd() * W, rnd() * H, rr(2, 10), rr(20, 80)); }
    }
    else noise(g, W, H, st.wall, 0.04, W * H / 30);
    d.fillStyle = dc(0, st.rough ?? 0.88, st.metal ?? 0); d.fillRect(0, 0, W, H);
  };
  wallBase();
  const G = st.glass || '#2c3640', F = st.frame || '#444', T = st.trim || hex(st.wall, 1.12);
  if (st.kind === 'curtain') {
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const x = k * cw, y = r * ch, sp = ch * 0.26;
      // spandrel (opaque) at the slab, vision glass above
      g.fillStyle = hex(st.wall, rr(0.9, 1.1)); g.fillRect(x, y + ch - sp, cw, sp); d.fillStyle = dc(0, 0.3, st.metal ?? 0.5); d.fillRect(x, y + ch - sp, cw, sp);
      glass(g, d, x, y, cw, ch - sp, G, { metal: st.metal ?? 0.5, refl: 1.4, blinds: rnd() < 0.22 });
    }
    // mullions and transoms
    g.fillStyle = F; d.fillStyle = dc(0, 0.35, 0.8);
    for (let k = 0; k <= cols; k++) { g.fillRect(k * cw - 1.5, 0, 3, H); d.fillRect(k * cw - 1.5, 0, 3, H); }
    for (let r = 0; r <= rows; r++) { g.fillRect(0, r * ch - 1.5, W, 3); d.fillRect(0, r * ch - 1.5, W, 3); g.fillRect(0, r * ch + ch * 0.74 - 1, W, 2); }
    // the panel edge catches light
    g.fillStyle = 'rgba(255,255,255,0.18)'; for (let k = 0; k <= cols; k++) g.fillRect(k * cw - 1.5, 0, 1, H);
  } else if (st.kind === 'punched' || st.kind === 'hotel' || st.kind === 'modern') {
    const brick = st.mat === 'brick', modern = st.kind === 'modern';
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const x0 = k * cw, y0 = r * ch;
      const ww = cw * (modern ? 0.62 : st.kind === 'hotel' ? 0.42 : brick ? 0.42 : 0.48), wh = ch * (modern ? 0.62 : 0.58);
      const x = x0 + (cw - ww) / 2, y = y0 + ch * 0.17;
      if (modern) { // colored panel beside each window
        g.fillStyle = hex(T, rr(0.9, 1.1)); if ((k + r) % 3 === 0) g.fillRect(x0 + 1, y0 + 1, cw * 0.18, ch - 2);
      }
      glass(g, d, x, y, ww, wh, G, { dark: modern ? 1.05 : 0.95 });
      reveal(g, x, y, ww, wh, Math.max(2, cw * 0.05));
      frame(g, d, x, y, ww, wh, F, modern ? 1.5 : 2);
      if (!modern) bars(g, d, x, y, ww, wh, F, 2, brick ? 3 : 2, 1.5);
      else bars(g, d, x, y, ww, wh, F, 2, 1, 1.5);
      if (!modern) {
        sill(g, d, x, y + wh + 2, ww, T, brick ? 3 : 4);
        // lintel: a stone header over brick, a soldier course or keystone
        g.fillStyle = brick ? T : hex(T, 1.04); g.fillRect(x - 3, y - 7, ww + 6, 5);
        if (brick && r % 2 === 0) { g.fillStyle = hex(T, 0.95); g.fillRect(x + ww / 2 - 3, y - 9, 6, 8); }
      }
      if (st.kind === 'hotel' && r % 2 === 1) { // small iron balconet
        g.fillStyle = '#26282a'; g.fillRect(x - 4, y + wh * 0.62, ww + 8, 2); for (let b = x - 4; b < x + ww + 4; b += 4) g.fillRect(b, y + wh * 0.62, 1, wh * 0.38);
      }
    }
    // floor bands
    if (!brick && !modern) { g.fillStyle = 'rgba(0,0,0,0.06)'; for (let r = 0; r < rows; r++) g.fillRect(0, r * ch, W, 2); }
    if (modern) { g.fillStyle = hex(st.wall, 0.82); for (let r = 0; r < rows; r++) g.fillRect(0, r * ch, W, 3); }
    streaks(g, W, H, brick ? 0.04 : 0.06);
  } else if (st.kind === 'ribbon') {
    for (let r = 0; r < rows; r++) {
      const y0 = r * ch, wy = y0 + ch * 0.12, wh = ch * 0.52;
      for (let k = 0; k < cols * 2; k++) glass(g, d, k * cw / 2, wy, cw / 2, wh, G, {});
      bars(g, d, 0, wy, W, wh, F, cols * 2, 1, 2);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, wy, W, 3); // shadow of the spandrel above
      g.fillStyle = hex(st.wall, 1.08); g.fillRect(0, wy + wh, W, 2);
    }
    streaks(g, W, H, 0.05);
  } else if (st.kind === 'grid') {
    // deep precast frames: thick piers and spandrels with recessed glass in shadow
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const x0 = k * cw, y0 = r * ch, px = cw * 0.18, sp = ch * 0.3;
      const x = x0 + px / 2, y = y0 + sp * 0.4, ww = cw - px, wh = ch - sp;
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x, y, ww, wh); // the recess
      glass(g, d, x + 3, y + 5, ww - 6, wh - 8, G, { dark: 0.85 });
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x, y, ww, 5); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, y, 3, wh);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + ww - 2, y, 2, wh); g.fillRect(x, y + wh - 2, ww, 2);
      bars(g, d, x + 3, y + 5, ww - 6, wh - 8, F, 2, 1, 1.5);
    }
    streaks(g, W, H, 0.07);
  } else if (st.kind === 'garage') {
    for (let r = 0; r < rows; r++) {
      const y0 = r * ch, op = ch * 0.55, oy = y0 + ch * 0.08;
      const gr = g.createLinearGradient(0, oy, 0, oy + op); gr.addColorStop(0, '#0d0e10'); gr.addColorStop(1, '#2a2b2d'); g.fillStyle = gr; g.fillRect(0, oy, W, op);
      d.fillStyle = dc(0.25, 0.9, 0); d.fillRect(0, oy, W, op);
      // parked cars seen through the openings
      for (let x = rr(0, 20); x < W; x += rr(26, 60)) { g.fillStyle = hex(['#7a2a26', '#2c3e58', '#c8c8c4', '#1e2024', '#6d7278', '#3d5a44'][Math.floor(rnd() * 6)], 0.55); g.fillRect(x, oy + op * 0.55, rr(18, 24), op * 0.4); g.fillStyle = 'rgba(160,180,200,0.25)'; g.fillRect(x + 3, oy + op * 0.42, 13, op * 0.16); }
      // ceiling lights
      g.fillStyle = '#d8d6c8'; d.fillStyle = dc(1, 0.3, 0); for (let x = 10; x < W; x += cw) { g.fillRect(x, oy + 2, 10, 2); d.fillRect(x - 2, oy + 1, 14, 5); }
      // columns
      g.fillStyle = hex(st.wall, 0.9); for (let k = 0; k < cols; k++) g.fillRect(k * cw, oy, 6, op);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, oy + op, W, 3);
      // cable rail
      g.fillStyle = 'rgba(40,40,40,0.6)'; for (let yy = oy + op * 0.35; yy < oy + op; yy += 5) g.fillRect(0, yy, W, 1);
    }
    streaks(g, W, H, 0.08);
  } else if (st.kind === 'row') {
    // one rowhouse: bottom row is the parlour floor with the door, two floors of tall windows above
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const x0 = k * cw, y0 = r * ch, ground = r === rows - 1;
      if (ground && k === 0) {
        const dw = cw * 0.55, dh = ch * 0.78, x = x0 + (cw - dw) / 2, y = y0 + ch - dh;
        g.fillStyle = T; g.fillRect(x - 6, y - 10, dw + 12, dh + 10);
        g.fillStyle = ['#1e2a3a', '#3a1e1e', '#1e3324', '#202020', '#5a3a1a'][Math.floor(rnd() * 5)]; g.fillRect(x, y + ch * 0.12, dw, dh - ch * 0.12);
        glass(g, d, x, y, dw, ch * 0.1, G, { blinds: false }); // transom
        g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x + 3, y + ch * 0.18, dw / 2 - 4, dh * 0.3); g.fillRect(x + dw / 2 + 1, y + ch * 0.18, dw / 2 - 4, dh * 0.3);
        g.fillStyle = '#c9a23a'; g.fillRect(x + dw * 0.8, y + dh * 0.55, 3, 3);
        continue;
      }
      const ww = cw * 0.5, wh = ch * (ground ? 0.62 : 0.66), x = x0 + (cw - ww) / 2, y = y0 + ch * (ground ? 0.2 : 0.14);
      glass(g, d, x, y, ww, wh, G, {});
      reveal(g, x, y, ww, wh, 3);
      frame(g, d, x, y, ww, wh, st.frame!, 2.5);
      bars(g, d, x, y, ww, wh, st.frame!, 2, 3, 1.5);
      sill(g, d, x, y + wh + 2, ww, T, 4);
      g.fillStyle = T; g.fillRect(x - 5, y - 10, ww + 10, 7); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x - 5, y - 3, ww + 10, 2);
      if (!ground && rnd() < 0.5) { // shutters
        const sc = ['#1f3a2c', '#222', '#2c3e5a', '#5a2222'][Math.floor(rnd() * 4)]; g.fillStyle = sc; g.fillRect(x - ww * 0.42, y, ww * 0.36, wh); g.fillRect(x + ww * 1.06, y, ww * 0.36, wh);
        g.fillStyle = 'rgba(0,0,0,0.25)'; for (let yy = y + 3; yy < y + wh; yy += 4) { g.fillRect(x - ww * 0.42, yy, ww * 0.36, 1); g.fillRect(x + ww * 1.06, yy, ww * 0.36, 1); }
      }
    }
    // base course of stone at the bottom
    g.fillStyle = hex(T, 0.8); g.fillRect(0, H - ch * 0.08, W, ch * 0.08);
    streaks(g, W, H, 0.03);
  } else if (st.kind === 'classical') {
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const x0 = k * cw, y0 = r * ch, ww = cw * 0.4, wh = ch * 0.62, x = x0 + (cw - ww) / 2, y = y0 + ch * 0.2;
      // pilaster between bays
      g.fillStyle = hex(st.wall, 1.06); g.fillRect(x0, y0, cw * 0.1, ch); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x0 + cw * 0.1, y0, 2, ch);
      glass(g, d, x, y, ww, wh, G, {}); reveal(g, x, y, ww, wh, 3); frame(g, d, x, y, ww, wh, F, 2); bars(g, d, x, y, ww, wh, F, 2, 3, 1.5);
      sill(g, d, x, y + wh + 2, ww, T, 4);
      // alternating triangular and flat hoods
      g.fillStyle = T;
      if ((k + r) % 2 === 0) { g.beginPath(); g.moveTo(x - 6, y - 4); g.lineTo(x + ww / 2, y - 16); g.lineTo(x + ww + 6, y - 4); g.fill(); }
      else g.fillRect(x - 6, y - 9, ww + 12, 6);
      g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x - 6, y - 4, ww + 12, 2);
    }
    streaks(g, W, H, 0.04);
  } else if (st.kind === 'deco') {
    for (let k = 0; k < cols; k++) {
      const x0 = k * cw, pw = cw * 0.22;
      for (let r = 0; r < rows; r++) {
        const y0 = r * ch, x = x0 + pw / 2 + 2, ww = cw - pw - 4, wh = ch * 0.64, y = y0 + ch * 0.1;
        glass(g, d, x, y, ww, wh, G, {}); bars(g, d, x, y, ww, wh, F, 2, 2, 1.5);
        g.fillStyle = hex(T, 0.75); g.fillRect(x, y + wh, ww, ch - wh - ch * 0.1); // recessed spandrel
        g.fillStyle = hex(T, 0.9); for (let z = 0; z < 3; z++) g.fillRect(x + ww * (0.2 + z * 0.3), y + wh + 4, ww * 0.1, ch * 0.14);
      }
      // continuous vertical pier with a highlight edge
      g.fillStyle = hex(st.wall, 1.04); g.fillRect(x0 - pw / 2, 0, pw, H); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x0 - pw / 2, 0, 2, H); g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x0 + pw / 2 - 2, 0, 2, H);
      d.fillStyle = dc(0, 0.8, 0); d.fillRect(x0 - pw / 2, 0, pw, H);
    }
  } else if (st.kind === 'store') {
    // shop fronts: a named sign band, the shop's interior behind glass, a door (up close the shader opens the room)
    for (let k = 0; k < cols; k++) {
      const x0 = k * cw, pier = cw * 0.05, shop = SHOPS[k % SHOPS.length];
      g.fillStyle = hex(['#3b3d40', '#5a4a3c', '#2a2c30', '#7a6a58'][k % 4], rr(0.9, 1.1)); g.fillRect(x0, 0, cw, H);
      const sb = H * 0.17, sy = H * 0.04, sw = cw - pier * 2;
      g.fillStyle = shop.band; g.fillRect(x0 + pier, sy, sw, sb); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x0 + pier, sy, sw, 2); g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x0 + pier, sy + sb - 3, sw, 3);
      // sign letters (glow at night)
      let px = sb * 0.62; const set = () => { const v = shop.font.replace('{s}', String(Math.round(px))); g.font = v; d.font = v; };
      set(); const tw = g.measureText(shop.name).width; if (tw > sw * 0.86) { px *= sw * 0.86 / tw; set(); }
      for (const [q, col] of [[g, shop.ink], [d, dc(1, 0.4, 0)]] as [Ctx, string][]) { q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = col; q.fillText(shop.name, x0 + cw / 2, sy + sb * 0.53); }
      const gy = sy + sb + H * 0.02, gh = H * 0.92 - gy, gx = x0 + pier;
      drawShop(g, k % SHOPS.length, gx, gy, sw, gh); g.fillStyle = 'rgba(24,32,40,0.45)'; g.fillRect(gx, gy, sw, gh);
      d.fillStyle = dc(0.55, 0.05, 0.1); d.fillRect(gx, gy, sw, gh);
      // mullions, a transom and the door frame
      bars(g, d, gx, gy, sw, gh, '#1d1f21', 4, 1, cw * 0.012); g.fillStyle = '#1d1f21'; d.fillStyle = dc(0, 0.45, 0.3); for (const q of [g, d]) q.fillRect(gx, gy + gh * 0.17, sw, cw * 0.01);
      const dx = gx + sw * (k % 2 ? 0.25 : 0.5), dw = sw * 0.25, dy = gy + gh * 0.17;
      frame(g, d, dx + dw * 0.08, dy + 4, dw * 0.84, gh * 0.83 - 4, '#17181a', cw * 0.014, 0.4);
      g.fillStyle = '#b9bcbe'; d.fillStyle = dc(0, 0.3, 0.8); for (const q of [g, d]) q.fillRect(dx + dw * 0.8, dy + gh * 0.32, cw * 0.008, gh * 0.2);
      // bulkhead below the glass and stone piers
      d.fillStyle = dc(0, 0.7, 0); g.fillStyle = hex(shop.band, 0.8); g.fillRect(x0, H * 0.92, cw, H * 0.08); g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(x0, H * 0.92, cw, 2); d.fillRect(x0, H * 0.92, cw, H * 0.08);
      g.fillStyle = hex('#8a8178', rr(0.9, 1.1)); g.fillRect(x0, 0, pier, H); g.fillRect(x0 + cw - pier, 0, pier, H); d.fillRect(x0, 0, pier, H); d.fillRect(x0 + cw - pier, 0, pier, H);
    }
  } else if (st.kind === 'lobby') {
    // a tall glass lobby with a stone surround, revolving door and a lit ceiling
    for (let k = 0; k < cols; k++) {
      const x0 = k * cw, pier = cw * 0.06;
      g.fillStyle = hex(st.wall, rr(0.95, 1.05)); g.fillRect(x0, 0, cw, H);
      const gy = H * 0.08, gh = H * 0.86;
      drawShop(g, LOBBY_CARD + k % 2, x0 + pier, gy, cw - pier * 2, gh);
      const gr = g.createLinearGradient(0, gy, 0, gy + gh); gr.addColorStop(0, 'rgba(170,200,225,0.6)'); gr.addColorStop(1, 'rgba(50,62,75,0.45)'); g.fillStyle = gr; g.fillRect(x0 + pier, gy, cw - pier * 2, gh);
      d.fillStyle = dc(0.55, 0.05, 0.2); d.fillRect(x0 + pier, gy, cw - pier * 2, gh);
      bars(g, d, x0 + pier, gy, cw - pier * 2, gh, F, 4, 2, 3);
      if (k === 1) { g.fillStyle = 'rgba(20,24,28,0.5)'; g.beginPath(); g.ellipse(x0 + cw / 2, gy + gh * 0.62, cw * 0.12, gh * 0.38, 0, 0, 7); g.fill(); g.fillStyle = F; g.fillRect(x0 + cw / 2 - 2, gy + gh * 0.24, 4, gh * 0.76); }
    }
  } else if (st.kind === 'arched') {
    // round-arched windows in pairs (Romanesque and Beaux-Arts)
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const x0 = k * cw, y0 = r * ch, ww = cw * 0.42, wh = ch * 0.6, x = x0 + (cw - ww) / 2, y = y0 + ch * 0.22;
      g.fillStyle = T; g.beginPath(); g.arc(x + ww / 2, y, ww / 2 + 5, Math.PI, 0); g.fill(); g.fillRect(x - 5, y, ww + 10, wh + 4);
      g.save(); g.beginPath(); g.arc(x + ww / 2, y, ww / 2, Math.PI, 0); g.rect(x, y, ww, wh); g.clip();
      glass(g, d, x, y - ww / 2, ww, wh + ww / 2, G, { blinds: false }); g.restore();
      d.fillStyle = dc(0.9, 0.08, 0.1); d.beginPath(); d.arc(x + ww / 2, y, ww / 2, Math.PI, 0); d.fill();
      bars(g, d, x, y - ww / 2, ww, wh + ww / 2, F, 2, 3, 2);
      sill(g, d, x, y + wh + 2, ww, T, 4);
    }
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (let r = 0; r < rows; r++) g.fillRect(0, r * ch, W, 3);
    streaks(g, W, H, 0.05);
  } else if (st.kind === 'gothic') {
    // tall lancet windows with tracery, buttress piers between bays
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const x0 = k * cw, y0 = r * ch, ww = cw * 0.4, wh = ch * 0.66, x = x0 + (cw - ww) / 2, y = y0 + ch * 0.24;
      g.save(); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - ww * 0.7, x + ww / 2, y - ww * 0.95); g.quadraticCurveTo(x + ww, y - ww * 0.7, x + ww, y); g.lineTo(x + ww, y + wh); g.lineTo(x, y + wh); g.closePath(); g.clip();
      g.fillStyle = '#2a2440'; g.fillRect(x, y - ww, ww, wh + ww);
      for (let t = 0; t < 30; t++) { g.fillStyle = ['#7a2a3a', '#2a4a8a', '#8a7a2a', '#2a6a4a', '#5a2a7a'][Math.floor(rnd() * 5)]; g.globalAlpha = 0.6; g.fillRect(x + rnd() * ww, y - ww + rnd() * (wh + ww), 5, 5); }
      g.globalAlpha = 1; g.restore();
      d.fillStyle = dc(0.7, 0.1, 0); d.fillRect(x, y - ww * 0.8, ww, wh + ww * 0.8);
      bars(g, d, x, y - ww * 0.8, ww, wh + ww * 0.8, F, 2, 4, 2);
      g.fillStyle = hex(st.wall, 0.85); g.fillRect(x0, y0, cw * 0.12, ch); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x0 + cw * 0.12, y0, 3, ch);
    }
    streaks(g, W, H, 0.06);
  }
  if (st.mat === 'brick') brickMask(g, d, W, H, st.wall);
  const map = new THREE.CanvasTexture(c), data = new THREE.CanvasTexture(e);
  map.colorSpace = THREE.SRGBColorSpace; data.colorSpace = THREE.NoColorSpace;
  for (const t of [map, data]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  f = { map, data, cols, rows }; cache.set(name, f); return f;
}

// ---------- night interiors [surfaces] ----------
/**
 * Interior cards for lit windows, 4 x 2 cards of 256 px, each the back wall of a room seen through a window:
 *   0 office cubicles, 1 open office, 2 office with a late worker, 3 living room with TV,
 *   4 kitchen, 5 bedroom, 6 plants and bookshelf, 7 someone standing at a lamp.
 * The facade shader ray-casts a room box behind every window (interior mapping) and puts the card on its back wall.
 */
let interiorTex: THREE.CanvasTexture | null = null;
export function interiorAtlas(): THREE.CanvasTexture {
  if (interiorTex) return interiorTex;
  const S = 256, c = document.createElement('canvas'); c.width = S * 4; c.height = S * 2; const g = c.getContext('2d')!;
  seed = 4242;
  const R = (x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const glow = (x: number, y: number, r: number, col: string) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const person = (x: number, y: number, s: number, col = '#141210') => { g.fillStyle = col; g.beginPath(); g.arc(x, y - 52 * s, 11 * s, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 20 * s, y); g.lineTo(x - 17 * s, y - 36 * s); g.quadraticCurveTo(x, y - 46 * s, x + 17 * s, y - 36 * s); g.lineTo(x + 20 * s, y); g.fill(); };
  const wallGrad = (x: number, top: string, bot: string) => { const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(x, 0, S, S); };
  for (let k = 0; k < 8; k++) {
    const x0 = (k % 4) * S, y0 = Math.floor(k / 4) * S; g.save(); g.translate(x0, y0); g.beginPath(); g.rect(0, 0, S, S); g.clip();
    if (k <= 2) {
      // office: pale walls, fluorescent strips, carpet
      wallGrad(0, '#e8ecef', '#b9bec4');
      R(0, 0, S, 16, '#f4f6f8'); for (let t = 0; t < 3; t++) { R(20 + t * 80, 4, 56, 8, '#ffffff'); glow(48 + t * 80, 12, 60, 'rgba(255,255,255,0.35)'); }
      R(0, S - 40, S, 40, '#5d636b');
      if (k === 0) { // cubicle partitions with monitors peeking over
        for (let t = 0; t < 4; t++) { R(t * 66 + 4, 150, 60, 70, '#7a8796'); R(t * 66 + 4, 150, 60, 5, '#4d5660'); R(t * 66 + 18, 128, 30, 22, '#1c2228'); R(t * 66 + 20, 130, 26, 17, '#9cc6ec'); }
        R(30, 40, 70, 46, '#f0f0ee'); R(34, 44, 62, 38, '#ffffff'); g.fillStyle = '#3a6ac0'; g.fillRect(40, 52, 30, 3); g.fillRect(40, 60, 44, 3);
      } else if (k === 1) { // open plan: desks, screens, a whiteboard and a plant
        R(140, 36, 100, 60, '#fafafa'); g.strokeStyle = '#c33'; g.lineWidth = 2; g.beginPath(); g.moveTo(150, 60); g.lineTo(190, 50); g.lineTo(220, 75); g.stroke();
        for (let t = 0; t < 3; t++) { R(10 + t * 82, 168, 74, 8, '#d9cdb5'); R(16 + t * 82, 176, 4, 40, '#555'); R(70 + t * 82, 176, 4, 40, '#555'); R(28 + t * 82, 138, 40, 28, '#1a1f25'); R(30 + t * 82, 140, 36, 23, '#a8d0f0'); }
        g.fillStyle = '#2f5a2a'; for (let t = 0; t < 9; t++) { g.beginPath(); g.ellipse(24 + rr(-12, 12), 110 + rr(-20, 20), 10, 18, rr(-1, 1), 0, 7); g.fill(); } R(16, 128, 16, 30, '#6a4a30');
      } else { // late worker: dimmer room, one desk lamp, one screen, a person at the desk
        g.fillStyle = 'rgba(10,14,22,0.55)'; g.fillRect(0, 0, S, S);
        glow(90, 150, 110, 'rgba(255,214,150,0.55)'); glow(170, 150, 70, 'rgba(150,200,255,0.45)');
        R(40, 180, 190, 10, '#3a3530'); R(150, 136, 50, 34, '#12161b'); R(153, 139, 44, 28, '#bfe0ff'); R(70, 150, 6, 30, '#2a2a2a'); R(60, 144, 26, 8, '#e8c890');
        person(118, 215, 1.05);
      }
    } else {
      const walls = ['#d9b98c', '#e7d7b4', '#c9a8a0', '#d4c8a4', '#e0c49a'];
      wallGrad(0, walls[k - 3], '#6b5a48'); R(0, S - 34, S, 34, '#5a3c26');
      glow(S * 0.5, 30, 170, 'rgba(255,210,150,0.35)');
      if (k === 3) { // living room: framed pictures, sofa, TV glow on the side
        R(40, 60, 46, 34, '#3a2a20'); R(44, 64, 38, 26, '#8aa0b0'); R(100, 70, 30, 40, '#3a2a20'); R(103, 73, 24, 34, '#c09060');
        R(20, 160, 170, 56, '#4a3a5a'); R(10, 150, 26, 66, '#3f3150'); R(174, 150, 26, 66, '#3f3150'); R(30, 140, 150, 28, '#54426a');
        person(110, 175, 0.8, '#1a1418');
        R(206, 120, 46, 34, '#0a0c10'); R(209, 123, 40, 28, '#6a9ad8'); glow(230, 137, 80, 'rgba(110,160,255,0.45)');
      } else if (k === 4) { // kitchen: upper and lower cabinets, under-cabinet light, fridge
        R(0, 40, 180, 64, '#efe8da'); for (let t = 0; t < 4; t++) R(4 + t * 44, 44, 40, 56, '#f7f2e8');
        R(0, 104, 180, 10, '#fff3d0'); glow(90, 112, 90, 'rgba(255,236,180,0.6)');
        R(0, 150, 180, 70, '#e8e0d0'); R(0, 146, 180, 6, '#6a6a6a'); for (let t = 0; t < 4; t++) R(8 + t * 44, 160, 34, 50, '#f3ece0');
        R(196, 30, 56, 190, '#d8dcde'); R(196, 100, 56, 3, '#a0a4a8'); R(244, 50, 3, 30, '#888');
        R(60, 120, 30, 26, '#c06030');
      } else if (k === 5) { // bedroom: headboard, bedside lamp, curtains
        R(50, 150, 160, 70, '#e8e2d8'); R(44, 120, 172, 40, '#6a4a34'); R(60, 140, 60, 22, '#f4f0e8'); R(140, 140, 60, 22, '#f4f0e8');
        R(220, 160, 30, 40, '#5a4030'); R(228, 130, 14, 30, '#f8e0b0'); glow(235, 140, 70, 'rgba(255,200,130,0.7)');
        R(0, 0, 30, S, '#8a3a3a'); R(30, 0, 6, S, '#6a2a2a');
      } else if (k === 6) { // bookshelf behind, plants on the sill in front
        R(30, 30, 196, 170, '#5a3c24'); for (let t = 0; t < 4; t++) { R(34, 40 + t * 42, 188, 4, '#3a2414'); for (let b = 36; b < 218; b += rr(6, 12)) R(b, 44 + t * 42 + rr(0, 8), rr(4, 9), 34 - rr(0, 8), ['#8a2a2a', '#2a4a7a', '#c9a23a', '#3a6a3a', '#e0d8c8', '#4a3a5a'][Math.floor(rnd() * 6)]); }
        for (let p = 0; p < 4; p++) { const px = 30 + p * 60; R(px - 12, 200, 24, 24, '#a0522d'); g.fillStyle = '#1e3a1a'; for (let t = 0; t < 10; t++) { g.beginPath(); g.ellipse(px + rr(-16, 16), 190 + rr(-30, 6), 6, 14, rr(-1.2, 1.2), 0, 7); g.fill(); } }
      } else { // someone standing by a floor lamp
        R(170, 70, 8, 150, '#2a2622'); R(156, 52, 36, 24, '#f6dcae'); glow(174, 64, 110, 'rgba(255,205,140,0.7)');
        R(20, 160, 110, 56, '#6a5040'); person(95, 228, 1.6);
        R(30, 50, 60, 44, '#2a2420'); R(34, 54, 52, 36, '#a07a50');
      }
    }
    g.restore();
  }
  const t = interiorTex = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  return t;
}
/** 0 = garages (glow as drawn); 1 = offices; 2 = homes and hotels; 3 = shops; 4 = lobbies */
function windowMode(name: string) {
  const st = STYLES[name]; if (!st || st.kind === 'garage') return 0;
  if (st.kind === 'store') return 3; if (st.kind === 'lobby') return 4;
  return /^(apt_|row_|hotel|stucco)/.test(name) ? 2 : 1;
}
const INTERIOR_GLSL = /* glsl */`
#ifdef USE_EMISSIVEMAP
  { float msk = texture2D(emissiveMap, vEmissiveMapUv).r;
    vec2 cu = vEmissiveMapUv * uGrid, cell = floor(cu), f = fract(cu);
    vec3 nW = normalize(vSurfN);
    vec2 bq = floor((vSurfW.xz - nW.xz * 0.8) / 36.0); float bs = sh21(bq + 0.5);   // one seed per building
    float h = bh21(cell + bs * 91.0), h2 = bh21(cell + 17.3 + bs * 13.0), h3 = bh21(cell * 1.7 + 5.1 + bs * 7.0);
    float hr = uHour, share = uLit;
    if (uMode > 0.5 && uMode < 1.5) { // offices: busy by day, dim after 7 PM but for a few late workers
      share = hr >= 7.0 && hr < 18.0 ? 0.55 : hr >= 18.0 && hr < 19.0 ? mix(0.55, 0.3, hr - 18.0) : hr >= 19.0 && hr < 21.0 ? mix(0.3, 0.05, (hr - 19.0) / 2.0) : (hr >= 21.0 || hr < 6.0) ? 0.05 : mix(0.05, 0.55, hr - 6.0);
      share *= uLit / 0.42;
    } else if (uMode > 1.5 && uMode < 2.5) { // homes: 30-60% lit by hour
      share = hr >= 17.0 && hr < 23.0 ? 0.6 : hr >= 23.0 ? mix(0.6, 0.45, hr - 23.0) : hr < 1.0 ? 0.45 : hr < 5.0 ? mix(0.45, 0.3, (hr - 1.0) / 4.0) : hr < 7.0 ? mix(0.3, 0.45, (hr - 5.0) / 2.0) : 0.35;
      share *= uLit / 0.42;
    }
    float lit = step(h, share);
    vec3 wc = h2 < 0.55 ? vec3(1.0, 0.72, 0.42) : (h2 < 0.85 ? vec3(0.95, 0.9, 0.78) : vec3(0.72, 0.84, 1.0));
    vec3 col = wc * (0.16 + 0.4 * fract(h * 37.1));
    if (uMode > 2.5) { // shops and lobbies: a deep room behind the glass, seen by day too
      bool shop = uMode < 3.5; float sign = smoothstep(0.7, 0.92, msk), pane = smoothstep(0.25, 0.5, msk) * (1.0 - sign);
      vec3 V = normalize(vSurfW - cameraPosition), T = vec3(nW.z, 0.0, -nW.x);
      vec3 size = shop ? vec3(6.5, 4.4, 6.0) : vec3(4.5, 4.8, 7.0);
      vec3 d = vec3(dot(V, T), V.y, max(1e-3, -dot(V, nW))) / size;
      vec2 lo = shop ? vec2(0.0, 0.05) : vec2(0.0, 0.03), hi = shop ? vec2(1.0, 0.82) : vec2(1.0, 0.95);
      vec3 p0 = vec3(f, 0.0);
      vec3 tt = vec3(((d.x > 0.0 ? hi.x : lo.x) - p0.x) / (abs(d.x) < 1e-4 ? (d.x > 0.0 ? 1e-4 : -1e-4) : d.x), ((d.y > 0.0 ? hi.y : lo.y) - p0.y) / (abs(d.y) < 1e-4 ? (d.y > 0.0 ? 1e-4 : -1e-4) : d.y), 1.0 / d.z);
      float t = min(tt.x, min(tt.y, tt.z)); vec3 hit = p0 + d * t; vec2 q = clamp((hit.xy - lo) / (hi - lo), 0.004, 0.996);
      float id = shop ? mod(cell.x, 8.0) : ${LOBBY_CARD}.0 + mod(cell.x, 2.0); vec2 at = vec2(mod(id, ${CARD_COLS}.0), ${CARD_ROWS - 1}.0 - floor(id / ${CARD_COLS}.0));
      vec2 gx = dFdx(f) / vec2(${CARD_COLS}.0, ${CARD_ROWS}.0), gy = dFdy(f) / vec2(${CARD_COLS}.0, ${CARD_ROWS}.0); if (max(length(gx), length(gy)) > 0.02) { gx = vec2(0.002); gy = vec2(0.002); }
      #define SHOPTEX(u) textureGrad(uInterior, (at + (u)) / vec2(${CARD_COLS}.0, ${CARD_ROWS}.0), gx, gy).rgb
      vec3 room;
      if (t == tt.z) room = SHOPTEX(q);
      else if (t == tt.y) room = d.y < 0.0 ? SHOPTEX(vec2(q.x, 0.05)) * (0.7 + 0.3 * hit.z) : mix(SHOPTEX(vec2(0.5, 0.97)), vec3(0.8), 0.3 + 0.6 * step(0.35, fract(hit.z * 3.0)) * step(0.6, fract(hit.x * 3.0)));
      else room = SHOPTEX(vec2(0.04 + 0.5 * hit.z, q.y)) * 0.75;
      // open late, some closed at night; by day the glass shows the room under the reflected sky
      float open = hr >= 7.0 && hr < 21.5 ? 1.0 : (shop ? step(h, 0.3) : 0.8), glassy = 1.0 - 0.75 * pow(1.0 - max(0.0, -dot(V, nW)), 3.0), dayK = 1.0 - clamp(emissive.r, 0.0, 1.0);
      totalEmissiveRadiance = room * pane * glassy * mix(0.1, mix(0.85, 0.42, dayK), open) + diffuseColor.rgb * sign * emissive.r * (0.5 + 0.7 * open);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.006, 0.008, 0.01), pane);
    } else if (uMode > 0.5) {
      bool office = uMode < 1.5;
      if (office) wc = h2 < 0.7 ? vec3(0.86, 0.93, 1.0) : vec3(1.0, 0.9, 0.74);
      // interior mapping: cast the view ray into a room box behind the window (one cell wide, ~1 bay deep)
      vec3 V = normalize(vSurfW - cameraPosition), T = vec3(nW.z, 0.0, -nW.x);
      vec3 d = vec3(dot(V, T) / 3.0, V.y / 3.6, max(1e-3, -dot(V, nW)) / 3.4);
      vec3 p0 = vec3(f, 0.0);
      vec3 tt = vec3(d.x > 0.0 ? (1.0 - p0.x) / d.x : -p0.x / min(d.x, -1e-4), d.y > 0.0 ? (1.0 - p0.y) / d.y : -p0.y / min(d.y, -1e-4), 1.0 / d.z);
      float t = min(tt.x, min(tt.y, tt.z)); vec3 hit = p0 + d * t;
      float card = office ? (share < 0.12 ? 2.0 : floor(h3 * 2.0)) : 3.0 + floor(fract(h3 * 3.7) * 5.0);
      vec3 room;
      vec3 wallC = office ? vec3(0.62, 0.64, 0.67) : vec3(0.62, 0.48, 0.32), floorC = office ? vec3(0.16, 0.17, 0.19) : vec3(0.26, 0.15, 0.08), ceilC = office ? vec3(0.95) : vec3(0.42, 0.36, 0.3);
      if (t == tt.z) room = texture2D(uInterior, (vec2(mod(card, 4.0), 1.0 - floor(card / 4.0)) + clamp(hit.xy, 0.004, 0.996)) / vec2(4.0, 2.0)).rgb;
      else if (t == tt.y) room = d.y < 0.0 ? floorC * (0.6 + 0.4 * hit.z) : ceilC * (office ? (0.6 + 0.4 * step(0.5, fract(hit.x * 2.0 + 0.25)) * step(0.3, fract(hit.z * 1.5))) : 1.0 - 0.4 * hit.z);
      else room = wallC * (1.0 - 0.45 * hit.z);
      // TV glow flickers across the living room
      if (card == 3.0) room += vec3(0.2, 0.35, 0.85) * (0.55 + 0.45 * sin(uSurfTime * 7.0 + h * 50.0) * sin(uSurfTime * 2.3 + h * 20.0)) * 0.35;
      // blinds half down on some windows, lit from behind
      if (h3 > 0.74) { float bl = mix(0.9, 0.5, fract(h3 * 7.3)); if (f.y > bl) room = vec3(0.72, 0.66, 0.55) * (0.7 + 0.3 * step(0.4, fract(f.y * 40.0))); }
      col = room * wc * (0.85 + 0.5 * fract(h * 37.1));
    }
    if (uMode < 2.5) totalEmissiveRadiance *= msk * lit * col; }
#endif
`;

// ---------- materials ----------
const hashGLSL = 'float bh21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\n';
const matCache = new Map<string, THREE.MeshStandardMaterial>();
/**
 * A facade material: lit windows at night vary per window (hash of the window cell and building), warm or cool,
 * with a ray-cast room behind offices and homes. emissiveIntensity is the host's night factor (0 by day).
 * [surfaces] every facade also gets the weathering patch (weathering.ts).
 */
export function facadeMaterial(name: string, env: THREE.Texture | null, litShare = 0.36): THREE.MeshStandardMaterial {
  const key = name + litShare + (env ? env.uuid : ''); let m = matCache.get(key); if (m) return m;
  const f = facade(name), st = STYLES[name] || STYLES.limestone;
  m = new THREE.MeshStandardMaterial({ map: f.map, roughnessMap: f.data, metalnessMap: f.data, roughness: 1, metalness: 1, vertexColors: true,
    // plain styles (roofs, blank walls) have no windows: no emission (they used to glow white at night)
    emissive: st.kind === 'plain' ? '#000000' : '#ffffff', emissiveMap: st.kind === 'plain' ? null : f.data, emissiveIntensity: 0, envMap: env, envMapIntensity: 1 });
  const grid = new THREE.Vector2(f.cols, f.rows);
  if (st.kind !== 'plain') {
    const share = { value: litShare }, mode = { value: windowMode(name) }, interior = { value: mode.value > 2.5 ? shopAtlas() : interiorAtlas() };
    if (GPU.on) facadeStage(m, { grid, lit: litShare, mode: mode.value, interior: interior.value, cols: CARD_COLS, rows: CARD_ROWS, lobby: LOBBY_CARD });
    else m.onBeforeCompile = (sh) => {
      sh.uniforms.uGrid = { value: grid }; sh.uniforms.uLit = share; sh.uniforms.uMode = mode; sh.uniforms.uInterior = interior;
      sh.fragmentShader = 'uniform vec2 uGrid; uniform float uLit; uniform float uMode; uniform sampler2D uInterior;\n' + hashGLSL + sh.fragmentShader.replace('#include <emissivemap_fragment>', INTERIOR_GLSL);
    };
    if (!GPU.on) m.customProgramCacheKey = () => 'facade';
    weather(m, 'wall', { facade: true, brick: st.mat === 'brick' }, ':' + name + litShare);
  } else weather(m, name === 'roof' || name === 'roof_tile' || name === 'slate' || name === 'copper' ? 'trim' : 'wall', { brick: st.mat === 'brick' }, st.mat === 'brick' ? ':' + name : '');
  matCache.set(key, m); return m;
}
const plainCache = new Map<string, THREE.MeshStandardMaterial>();
/** Untextured shared material with vertex colours (trim, cornices, columns, metal). */
export function plainMaterial(key: 'stone' | 'metal' | 'glass' | 'dark' | 'emissive' | 'concrete' | 'railglass', env: THREE.Texture | null) {
  const ck = key + (env ? env.uuid : ''); let m = plainCache.get(ck); if (m) return m;
  const o: any = { color: '#ffffff', vertexColors: true, envMap: env };
  if (key === 'stone') Object.assign(o, { roughness: 0.82 });
  if (key === 'concrete') Object.assign(o, { roughness: 0.92 });
  if (key === 'metal') Object.assign(o, { roughness: 0.4, metalness: 0.75 });
  if (key === 'dark') Object.assign(o, { roughness: 0.6, metalness: 0.2 });
  if (key === 'glass') Object.assign(o, { roughness: 0.05, metalness: 0.6, envMapIntensity: 1.3 });
  if (key === 'railglass') Object.assign(o, { roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.45, depthWrite: false });
  if (key === 'emissive') Object.assign(o, { roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0 });
  m = new THREE.MeshStandardMaterial(o);
  if (key === 'stone' || key === 'concrete' || key === 'dark') weather(m, 'trim'); // [surfaces]
  plainCache.set(ck, m); return m;
}

/** A sky-and-city environment for reflections in glass (a gradient sky with a ring of dark towers). */
const envs = new WeakMap<THREE.WebGLRenderer, THREE.Texture | null>();
export function cityEnv(renderer: THREE.WebGLRenderer): THREE.Texture | null {
  if (envs.has(renderer)) return envs.get(renderer)!;
  let envTex: THREE.Texture | null = null;
  try {
    const sc = new THREE.Scene();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), GPU.on ? envSkyMaterial() : new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec3 vP; void main(){ float y = vP.y;
        vec3 top = vec3(0.32, 0.5, 0.78), hor = vec3(0.86, 0.9, 0.94), gnd = vec3(0.24, 0.24, 0.23);
        vec3 c = y > 0.0 ? mix(hor, top, pow(y, 0.55)) : mix(hor * 0.7, gnd, pow(-y, 0.4));
        float sun = pow(max(0.0, dot(vP, normalize(vec3(0.5, 0.6, 0.3)))), 200.0);
        gl_FragColor = vec4(c + sun * vec3(4.0, 3.6, 3.0), 1.0); }` }));
    sc.add(sky);
    let s = 77; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const bm = new THREE.MeshBasicMaterial({ color: '#4c5560' }), bm2 = new THREE.MeshBasicMaterial({ color: '#79828c' });
    for (let k = 0; k < 40; k++) {
      const a = r() * Math.PI * 2, d = 40 + r() * 30, h = 4 + r() * r() * 30, w = 4 + r() * 10;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), k % 3 ? bm : bm2); b.position.set(Math.cos(a) * d, h / 2 - 3, Math.sin(a) * d); b.lookAt(0, h / 2 - 3, 0); sc.add(b);
    }
    const pm = pmremFor(renderer); envTex = pm.fromScene(sc, 0.02).texture; pm.dispose();
  } catch { envTex = null; }
  envs.set(renderer, envTex); return envTex;
}

// ---------- [perf] texture atlas for merged levels of detail ----------
// Every material the building batcher uses gets one cell of a shared atlas (albedo + data), so a whole city
// block can be drawn with one material. Cells keep a wrapped gutter so mipmaps don't bleed; the shader wraps
// the original (repeating) UVs inside the cell and keeps the per-window night lighting of facadeMaterial.
export interface AtlasCell { u: number; v: number; cols: number; rows: number; lit: number }
export interface Atlas { map: THREE.Texture; data: THREE.Texture; cell(key: string): AtlasCell; material: THREE.MeshStandardMaterial }
const CELL = 256, PAD = 16;
/**
 * keys: batcher material keys ('f:<style>[@lit]', 'p:<kind>', 'x:<name>'); mat(key) gives the batcher's material
 * (used for plain colours, roughness / metalness and 'x:' textures).
 */
export function buildAtlas(keys: string[], mat: (key: string) => THREE.Material, env: THREE.Texture | null): Atlas {
  const base = (k: string) => k.split('@')[0];
  const uniq = [...new Set(keys.map(base))];
  const per = Math.max(1, Math.ceil(Math.sqrt(uniq.length))), S = per * CELL;
  const c = document.createElement('canvas'), e = document.createElement('canvas'); c.width = e.width = S; c.height = e.height = S;
  const g = c.getContext('2d')!, d = e.getContext('2d')!;
  const pos = new Map<string, [number, number]>(), info = new Map<string, { cols: number; rows: number; plain: boolean; emissive: boolean }>();
  // draw `src` into the cell at (cx, cy) with a wrapped gutter
  const blit = (ctx: CanvasRenderingContext2D, src: CanvasImageSource | null, fill: string, cx: number, cy: number) => {
    const IN = CELL - PAD * 2;
    if (!src) { ctx.fillStyle = fill; ctx.fillRect(cx, cy, CELL, CELL); return; }
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      ctx.save(); ctx.beginPath(); ctx.rect(cx, cy, CELL, CELL); ctx.clip();
      ctx.drawImage(src, cx + PAD + ox * IN, cy + PAD + oy * IN, IN, IN); ctx.restore();
    }
  };
  const g8 = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  uniq.forEach((k, i) => {
    const cx = (i % per) * CELL, cy = Math.floor(i / per) * CELL; pos.set(k, [cx, cy]);
    if (k.startsWith('f:')) {
      const name = k.slice(2), f = facade(name), st = STYLES[name] || STYLES.limestone;
      blit(g, f.map.image as CanvasImageSource, '#888', cx, cy); blit(d, f.data.image as CanvasImageSource, '#000', cx, cy);
      info.set(k, { cols: st.kind === 'plain' ? 0 : f.cols, rows: st.kind === 'plain' ? 0 : f.rows, plain: st.kind === 'plain', emissive: false });
    } else {
      const m = mat(k) as THREE.MeshStandardMaterial, img = (m.map && (m.map.image as CanvasImageSource)) || null;
      blit(g, img, img ? '#fff' : '#' + (m.color ? m.color.getHexString() : 'ffffff'), cx, cy);
      const emissive = k === 'p:emissive';
      d.fillStyle = `rgb(${emissive ? 255 : 0},${g8(m.roughness ?? 0.9)},${g8(m.metalness ?? 0)})`; d.fillRect(cx, cy, CELL, CELL);
      info.set(k, { cols: 0, rows: 0, plain: true, emissive });
    }
  });
  const map = new THREE.CanvasTexture(c), data = new THREE.CanvasTexture(e);
  map.colorSpace = THREE.SRGBColorSpace; data.colorSpace = THREE.NoColorSpace;
  for (const t of [map, data]) { t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; }
  const cell = (key: string): AtlasCell => {
    const b = base(key), p = pos.get(b) || [0, 0], inf = info.get(b) || { cols: 0, rows: 0, plain: true, emissive: false };
    const lit = inf.emissive ? 1 : inf.plain ? 0 : key.includes('@') ? +key.split('@')[1] : 0.42;
    return { u: p[0] / S, v: 1 - (p[1] + CELL) / S, cols: inf.cols, rows: inf.rows, lit };
  };
  const material = new THREE.MeshStandardMaterial({ map, roughnessMap: data, metalnessMap: data, emissiveMap: data, roughness: 1, metalness: 1, vertexColors: true,
    emissive: '#ffffff', emissiveIntensity: 0, envMap: env, envMapIntensity: 1 });
  const uIn = { value: (CELL - PAD * 2) / S }, uPad = { value: PAD / S }, uMax = { value: 12 / S };
  if (GPU.on) { atlasStage(material, uIn.value, uPad.value, uMax.value); return { map, data, cell, material }; }
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uIn, uPad, uMax });
    sh.vertexShader = 'attribute vec4 aAtl; attribute float aLit; varying vec4 vAtl; varying float vLitA;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vAtl = aAtl; vLitA = aLit;');
    const tex = (s: string, ch: string) => `textureGrad(${s}, aUv, gx, gy)${ch}`;
    sh.fragmentShader = 'uniform float uIn, uPad, uMax; varying vec4 vAtl; varying float vLitA;\n' + hashGLSL + sh.fragmentShader
      .replace('#include <map_fragment>', `
        vec2 aUv = vAtl.xy + uPad + fract(vMapUv) * uIn;
        vec2 gx = dFdx(vMapUv) * uIn, gy = dFdy(vMapUv) * uIn;
        float gl = max(length(gx), length(gy)); if (gl > uMax) { gx *= uMax / gl; gy *= uMax / gl; }
        diffuseColor *= ${tex('map', '')};`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness * ${tex('roughnessMap', '.g')};`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = metalness * ${tex('metalnessMap', '.b')};`)
      .replace('#include <emissivemap_fragment>', `
        { float msk = ${tex('emissiveMap', '.r')};
          if (vAtl.z > 0.5) {
            vec2 cell = floor(vMapUv * vAtl.zw);
            float h = bh21(cell), h2 = bh21(cell + 17.3), lit = step(h, vLitA);
            vec3 wc = h2 < 0.55 ? vec3(1.0, 0.72, 0.42) : (h2 < 0.85 ? vec3(0.95, 0.9, 0.78) : vec3(0.72, 0.84, 1.0));
            if (vAtl.w < 1.5) totalEmissiveRadiance *= msk * diffuseColor.rgb * 1.6; // ground floors show the shop, not a blank panel
            else totalEmissiveRadiance *= msk * lit * wc * (0.16 + 0.4 * fract(h * 37.1));
          } else totalEmissiveRadiance *= msk * vLitA * vColor.rgb * 0.7; }`);
  };
  material.customProgramCacheKey = () => 'facade-atlas';
  return { map, data, cell, material };
}
