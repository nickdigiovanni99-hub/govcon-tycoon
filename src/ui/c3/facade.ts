// Procedural facade textures for the 3D city. Every style is drawn once on a canvas and cached:
//   map  - albedo (sRGB): wall material, window frames, glass with sky reflection, blinds, sills, lintels
//   data - linear: R = window mask (lit at night, per-window hash in the shader), G = roughness, B = metalness
// A texture covers `cols` bays x `rows` floors; buildings map one bay / one floor to one cell, so windows
// always land whole on a face. Materials made here share one shader patch (lit windows that vary per window).
import * as THREE from 'three';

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
function bricks(g: Ctx, w: number, h: number, base: string, mortar: string, ch: number, cw: number, vary = 0.12) {
  g.fillStyle = mortar; g.fillRect(0, 0, w, h);
  for (let y = 0, row = 0; y < h; y += ch, row++) for (let x = (row % 2) * -cw / 2; x < w; x += cw) {
    g.fillStyle = hex(base, 1 + rr(-vary, vary), rnd() < 0.06 ? -0.04 : 0); g.fillRect(x + 0.6, y + 0.6, cw - 1.2, ch - 1.2);
  }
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
  store: { kind: 'store', wall: '#3a3a3a', glass: '#3a4a56', frame: '#2a2c2e', cols: 4, rows: 1, px: 1024 },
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
  const cols = st.cols ?? 4, rows = st.rows ?? 4, W = st.px ?? (st.kind === 'plain' ? 256 : 512), H = st.kind === 'store' || st.kind === 'lobby' ? W / 4 : W;
  const c = document.createElement('canvas'), e = document.createElement('canvas'); c.width = e.width = W; c.height = e.height = H;
  const g = c.getContext('2d')!, d = e.getContext('2d')!;
  seed = 1 + [...name].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 100000;
  const cw = W / cols, ch = H / rows;
  // wall material
  const wallBase = () => {
    if (st.mat === 'brick') bricks(g, W, H, st.wall, hex(st.wall, 0.6, 0.22), Math.max(3, ch / 18), Math.max(8, cw / 5));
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
    // shop fronts: sign band, glass with mullions, a door, interiors that glow at night
    const signs = ['#1c3d5a', '#7a1f1f', '#1f4a36', '#2b2b2b', '#5a3a1a', '#3a2a5a', '#0f4f4f', '#6a5a2a'];
    for (let k = 0; k < cols; k++) {
      const x0 = k * cw, pier = cw * 0.05;
      noise(g, 0, 0, '#000', 0); // keeps rng in step
      g.fillStyle = hex(['#3b3d40', '#5a4a3c', '#2a2c30', '#7a6a58'][k % 4], rr(0.9, 1.1)); g.fillRect(x0, 0, cw, H);
      const sb = H * 0.2, sc = signs[Math.floor(rnd() * signs.length)];
      g.fillStyle = sc; g.fillRect(x0 + pier, H * 0.04, cw - pier * 2, sb);
      // sign letters (glow at night)
      const lc = rnd() < 0.5 ? '#f4ead2' : '#f6d58a', n = 4 + Math.floor(rnd() * 6), lw = (cw * 0.6) / n;
      for (let t = 0; t < n; t++) { const lx = x0 + cw * 0.2 + t * lw, lh = sb * rr(0.35, 0.5); g.fillStyle = lc; g.fillRect(lx, H * 0.04 + (sb - lh) / 2, lw * 0.7, lh); d.fillStyle = dc(1, 0.4, 0); d.fillRect(lx, H * 0.04 + (sb - lh) / 2, lw * 0.7, lh); }
      const gy = H * 0.04 + sb + 4, gh = H - gy - H * 0.06;
      // interior: shelves and warm light, then glass over it
      g.fillStyle = '#3d3a36'; g.fillRect(x0 + pier, gy, cw - pier * 2, gh);
      for (let s = 0; s < 3; s++) { g.fillStyle = `rgba(${rr(120, 220) | 0},${rr(100, 200) | 0},${rr(80, 170) | 0},0.5)`; g.fillRect(x0 + pier + rr(4, 20), gy + gh * (0.3 + s * 0.22), cw * rr(0.3, 0.6), gh * 0.08); }
      const gr = g.createLinearGradient(0, gy, 0, gy + gh); gr.addColorStop(0, 'rgba(180,205,225,0.55)'); gr.addColorStop(0.5, 'rgba(90,110,130,0.35)'); gr.addColorStop(1, 'rgba(40,50,60,0.5)'); g.fillStyle = gr; g.fillRect(x0 + pier, gy, cw - pier * 2, gh);
      d.fillStyle = dc(0.55, 0.05, 0.1); d.fillRect(x0 + pier, gy, cw - pier * 2, gh);
      // door
      const dx = x0 + cw * (rnd() < 0.5 ? 0.12 : 0.68), dw = cw * 0.2; g.fillStyle = 'rgba(20,22,26,0.55)'; g.fillRect(dx, gy + gh * 0.12, dw, gh * 0.88);
      g.fillStyle = '#8a8c8e'; g.fillRect(dx + dw * 0.8, gy + gh * 0.5, 2, gh * 0.18);
      bars(g, d, x0 + pier, gy, cw - pier * 2, gh, '#222426', 3, 1, 3);
      frame(g, d, dx, gy + gh * 0.12, dw, gh * 0.88, '#1e2022', 3, 0.5);
      // bulkhead and pier
      g.fillStyle = '#2a2a2a'; g.fillRect(x0, H - H * 0.06, cw, H * 0.06); d.fillStyle = dc(0, 0.7, 0); d.fillRect(x0, H - H * 0.06, cw, H * 0.06);
      g.fillStyle = hex('#8a8178', rr(0.9, 1.1)); g.fillRect(x0, 0, pier, H); g.fillRect(x0 + cw - pier, 0, pier, H); d.fillRect(x0, 0, pier, H); d.fillRect(x0 + cw - pier, 0, pier, H);
    }
  } else if (st.kind === 'lobby') {
    // a tall glass lobby with a stone surround, revolving door and a lit ceiling
    for (let k = 0; k < cols; k++) {
      const x0 = k * cw, pier = cw * 0.06;
      g.fillStyle = hex(st.wall, rr(0.95, 1.05)); g.fillRect(x0, 0, cw, H);
      const gy = H * 0.08, gh = H * 0.86;
      g.fillStyle = '#4a4640'; g.fillRect(x0 + pier, gy, cw - pier * 2, gh);
      g.fillStyle = '#e8dcc0'; for (let t = 0; t < 4; t++) g.fillRect(x0 + pier + (cw - 2 * pier) * (t + 0.3) / 4, gy + 6, 14, 3); // ceiling lights
      g.fillStyle = '#7a6a58'; g.fillRect(x0 + pier, gy + gh * 0.75, cw - pier * 2, gh * 0.25);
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
  const map = new THREE.CanvasTexture(c), data = new THREE.CanvasTexture(e);
  map.colorSpace = THREE.SRGBColorSpace; data.colorSpace = THREE.NoColorSpace;
  for (const t of [map, data]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  f = { map, data, cols, rows }; cache.set(name, f); return f;
}

// ---------- materials ----------
const hashGLSL = 'float bh21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\n';
const matCache = new Map<string, THREE.MeshStandardMaterial>();
/**
 * A facade material: lit windows at night vary per window (hash of the window cell), warm or cool.
 * emissiveIntensity is the host's night factor (0 by day).
 */
export function facadeMaterial(name: string, env: THREE.Texture | null, litShare = 0.36): THREE.MeshStandardMaterial {
  const key = name + litShare + (env ? env.uuid : ''); let m = matCache.get(key); if (m) return m;
  const f = facade(name), st = STYLES[name] || STYLES.limestone;
  m = new THREE.MeshStandardMaterial({ map: f.map, roughnessMap: f.data, metalnessMap: f.data, roughness: 1, metalness: 1, vertexColors: true,
    // plain styles (roofs, blank walls) have no windows: no emission (they used to glow white at night)
    emissive: st.kind === 'plain' ? '#000000' : '#ffffff', emissiveMap: st.kind === 'plain' ? null : f.data, emissiveIntensity: 0, envMap: env, envMapIntensity: 1 });
  if (st.kind !== 'plain') {
    const grid = new THREE.Vector2(f.cols, f.rows), share = { value: litShare };
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uGrid = { value: grid }; sh.uniforms.uLit = share;
      sh.fragmentShader = 'uniform vec2 uGrid; uniform float uLit;\n' + hashGLSL + sh.fragmentShader.replace('#include <emissivemap_fragment>', `
        #ifdef USE_EMISSIVEMAP
          { float msk = texture2D(emissiveMap, vEmissiveMapUv).r;
            vec2 cell = floor(vEmissiveMapUv * uGrid);
            float h = bh21(cell), h2 = bh21(cell + 17.3);
            float lit = step(h, uLit);
            vec3 wc = h2 < 0.55 ? vec3(1.0, 0.72, 0.42) : (h2 < 0.85 ? vec3(0.95, 0.9, 0.78) : vec3(0.72, 0.84, 1.0));
            totalEmissiveRadiance *= msk * lit * wc * (0.16 + 0.4 * fract(h * 37.1)); }
        #endif`);
    };
    m.customProgramCacheKey = () => 'facade';
  }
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
  m = new THREE.MeshStandardMaterial(o); plainCache.set(ck, m); return m;
}

/** A sky-and-city environment for reflections in glass (a gradient sky with a ring of dark towers). */
const envs = new WeakMap<THREE.WebGLRenderer, THREE.Texture | null>();
export function cityEnv(renderer: THREE.WebGLRenderer): THREE.Texture | null {
  if (envs.has(renderer)) return envs.get(renderer)!;
  let envTex: THREE.Texture | null = null;
  try {
    const sc = new THREE.Scene();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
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
    const pm = new THREE.PMREMGenerator(renderer); envTex = pm.fromScene(sc, 0.02).texture; pm.dispose();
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
            totalEmissiveRadiance *= msk * lit * wc * (0.16 + 0.4 * fract(h * 37.1));
          } else totalEmissiveRadiance *= msk * vLitA * vColor.rgb * 0.7; }`);
  };
  material.customProgramCacheKey = () => 'facade-atlas';
  return { map, data, cell, material };
}
