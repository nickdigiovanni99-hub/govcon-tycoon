// @ts-nocheck
// Blender-rendered people (Quaternius modular characters, see art/qpeople.py). Each person is two layered sheets:
//   assets/people/{body}__o_{outfit}.webp  body + outfit + shoes
//   assets/people/{body}__h_{hair}.webp    hair only (rendered with the body as a holdout)
// Channels: R = shade, G = part id x 20, A = alpha. Parts are tinted from the look's palette at
// runtime, so one render serves every skin tone and clothing colour.
// Layout per sheet: 16 frames of 176x344 (se: idle, walk 1-6, sit; then ne: same), then a
// 300x600 high-res portrait. sw/nw are mirrored.
import { upgradeLook } from '../config/looks';

export const META = { w: 176, h: 344, anchor: 304, ppm: 156, perDir: 8, pw: 300, ph: 600, panchor: 572, px: 176 * 16 };
const ROOT = 'assets/people/';
const REF = 196;
const raw = new Map();      // file -> ImageData | 'loading' | 'missing'
const comp = new Map();     // look key -> composed canvas
const tops = new Map();     // look key -> first opaque row of the portrait
const waiters = new Set();
export function onSpritesReady(fn) { waiters.add(fn); }

function hex(h) { h = String(h || '#888').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
export const normLook = l => (l && l.v === 3 ? l : upgradeLook(l, l ? hashLook(l) : 0.5));
function hashLook(l) { const s = JSON.stringify(l); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; }

function load(file) {
  if (raw.has(file)) return raw.get(file);
  raw.set(file, 'loading');
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    raw.set(file, x.getImageData(0, 0, img.width, img.height));
    const fns = [...waiters]; waiters.clear(); fns.forEach(f => f());
  };
  img.onerror = () => { raw.set(file, 'missing'); };
  img.src = ROOT + file;
  return 'loading';
}
const files = L => [`${L.body}__o_${L.outfit}.webp`, L.hair && L.hair !== 'none' ? `${L.body}__h_${L.hair}.webp` : null];
const keyOf = L => [L.body, L.outfit, L.hair, L.skin, L.hairColor, L.eye, L.shoe, ...(L.oc || [])].join('|');

function lutFor(L) {
  const skin = hex(L.skin), hair = hex(L.hairColor);
  const P = [];
  P[1] = skin; P[2] = mix(hair, [20, 16, 14], 0.25); P[3] = hex(L.eye || '#4a3a2a');
  (L.oc || []).forEach((c, i) => P[5 + i] = hex(c));
  P[6] ||= P[5]; P[7] ||= P[6];
  P[8] = hex(L.shoe || '#1b1b1d'); P[9] = hair;
  for (let i = 0; i < 13; i++) P[i] ||= [128, 128, 128];
  return P;
}
function compose(L) {
  const key = keyOf(L); const hit = comp.get(key); if (hit) return hit;
  const [fb, fh] = files(L);
  const b = load(fb), h = fh ? load(fh) : null;
  if (typeof b === 'string' || (h && typeof h === 'string' && h !== 'missing')) return null;
  const W = b.width, H = b.height, out = new ImageData(W, H), d = out.data, P = lutFor(L);
  const paint = (src) => {
    const s = src.data;
    for (let i = 0; i < s.length; i += 4) {
      const a = s[i + 3]; if (!a) continue;
      const col = P[Math.round(s[i + 1] / 20)] || P[0], k = s[i] / REF;
      const r = Math.min(255, col[0] * k), g = Math.min(255, col[1] * k), bl = Math.min(255, col[2] * k);
      if (a === 255 || !d[i + 3]) { d[i] = r; d[i + 1] = g; d[i + 2] = bl; d[i + 3] = a; }
      else { const t = a / 255; d[i] = d[i] * (1 - t) + r * t; d[i + 1] = d[i + 1] * (1 - t) + g * t; d[i + 2] = d[i + 2] * (1 - t) + bl * t; d[i + 3] = Math.max(d[i + 3], a); }
    }
  };
  paint(b); if (h && typeof h !== 'string' && h.width === W) paint(h);
  const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(out, 0, 0);
  // portrait head top, for head-and-shoulders crops
  let top = 40; outer: for (let y = 0; y < META.ph; y++) for (let x = META.px; x < META.px + META.pw; x += 2) if (d[(y * W + x) * 4 + 3] > 40) { top = y; break outer; }
  tops.set(key, top);
  if (comp.size > 90) comp.delete(comp.keys().next().value);
  comp.set(key, c);
  return c;
}

// dir: 'se' | 'ne' | 'sw' | 'nw'. frame: 0 idle, 1-6 walk, 7 sit. (x, y) = feet on screen.
export function drawChar(ctx, look, dir, frame, x, y, scale, breathe = 0) {
  const L = normLook(look), sheet = compose(L);
  const s = scale, w = META.w, h = META.h, ht = L.ht || 1, wide = L.body.endsWith('large') ? 1.08 : L.body.endsWith('heavy') ? 1.04 : 1;
  ctx.save(); ctx.fillStyle = 'rgba(20,24,32,0.22)'; ctx.beginPath(); ctx.ellipse(x, y, 26 * s * wide, 11 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  if (!sheet) return false;
  const flip = dir === 'sw' || dir === 'nw', row = dir === 'ne' || dir === 'nw' ? 1 : 0;
  const sx = (row * META.perDir + Math.min(7, frame)) * w;
  ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -1 : 1, 1);
  const sxs = s * (1 + (ht - 1) * 0.35), sys = s * ht * (1 + breathe * 0.011); // idle breathing: a slight rise from the feet
  ctx.drawImage(sheet, sx, 0, w, h, -w / 2 * sxs, -META.anchor * sys, w * sxs, h * sys);
  ctx.restore();
  return true;
}

// Portrait into a canvas. opts.full draws the whole figure; otherwise head and shoulders.
export function portrait(cv, look, opts = {}) {
  if (!cv) return;
  const L = normLook(look);
  const ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
  const sheet = compose(L);
  ctx.clearRect(0, 0, W, H);
  if (opts.bg) { ctx.fillStyle = opts.bg; ctx.fillRect(0, 0, W, H); }
  if (!sheet) { if (raw.get(files(L)[0]) !== 'missing') onSpritesReady(() => { if (cv.isConnected) portrait(cv, look, opts); }); return; }
  const top = tops.get(keyOf(L)) || 40;
  if (opts.full) {
    // whole figure, scaled so the tallest body fits; shorter people really look shorter
    const ht = L.ht || 1, span = META.panchor - 30;
    const s = Math.min(W / META.pw, (H - 24) / (span * 1.1));
    const dw = META.pw * s * (1 + (ht - 1) * 0.35), foot = H - 22;
    ctx.save(); ctx.fillStyle = 'rgba(20,24,32,0.18)'; ctx.beginPath(); ctx.ellipse(W / 2, foot + 4, 90 * s, 18 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.drawImage(sheet, META.px, 0, META.pw, META.ph, (W - dw) / 2, foot - META.panchor * s * ht, dw, META.ph * s * ht);
    return;
  }
  const cw = 150, ch = cw * (H / W), cx = META.px + (META.pw - cw) / 2, cy = Math.max(0, top - 14);
  ctx.drawImage(sheet, cx, cy, cw, ch, 0, 0, W, H);
}

export function preload(looks) { looks.forEach(l => { if (!l) return; const L = normLook(l); files(L).forEach(f => f && load(f)); }); }
