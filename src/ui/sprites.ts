// @ts-nocheck
// Blender-rendered people (Quaternius modular characters, see art/qpeople.py). Each person is two layered sheets:
//   assets/people/{body}__o_{outfit}.webp  body + outfit + shoes
//   assets/people/{body}__h_{hair}.webp    hair only (rendered with the body as a holdout)
// Channels: R = shade, G = part id x 20, A = alpha. Parts are tinted from the look's palette at
// runtime, so one render serves every skin tone and clothing colour.
// Layout per sheet: 16 frames of 176x344 (se: idle, walk 1-6, sit; then ne: same), then a
// 300x600 high-res portrait. sw/nw are mirrored.
import { upgradeLook } from '../config/looks';
import { RB_OUTFITS } from '../config/rboutfits';

export const META = { w: 176, h: 344, anchor: 304, ppm: 156, perDir: 8, pw: 300, ph: 600, panchor: 572, px: 176 * 16 };
const ROOT = 'assets/people/';
const REF = 196;
const raw = new Map();      // file -> ImageData | 'loading' | 'missing'
const comp = new Map();     // look key -> composed canvas
const tops = new Map();     // look key -> first opaque row of the portrait
const waiters = new Set();
export function onSpritesReady(fn) { waiters.add(fn); }
// One pending repaint per canvas. portrait() can ask twice per call (Rocketbox image and the legacy sheet),
// and every load re-runs the waiters, so without this the waiter set doubled on each image load and a big
// org chart blew past the Set size limit and hung the page.
const pendingCv = new WeakSet();
function repaintLater(cv, look, opts) {
  if (pendingCv.has(cv)) return;
  pendingCv.add(cv);
  onSpritesReady(() => { pendingCv.delete(cv); if (cv.isConnected) portrait(cv, look, opts); });
}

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

// ---------- realistic people (Microsoft Rocketbox avatars, see art/rbpeople.py and art/rbpack.py) ----------
// Per person and clip (idle, walk, sit, type, talk, drink) a cropped strip of se then ne frames, rendered from the
// same mocap the 3D city plays. Anyone can wear any outfit of their gender (src/config/rboutfits.ts): the outfit
// donor's headless strip is drawn with its bare skin recoloured, then the person's own head (face and hair, cut out
// by its head mask) goes on top. Strips load per clip, on first use.
export const RB = { list: [] as any[], byId: {} as any, outfits: {} as any, ready: false, PER: 0, FW: 176, FH: 344 };
const RB_ROOT = 'assets/rb2/';
const ANCHOR_RB = 304;
export function loadRB() {
  if (RB.ready || (RB as any).loading) return; (RB as any).loading = true;
  fetch(RB_ROOT + 'rb.json').then(r => r.ok ? r.json() : null).then(j => {
    if (!j) return; RB.list = j.list; RB.byId = Object.fromEntries(j.list.map(a => [a.id, a])); RB.outfits = j.outfits || {}; RB.ready = true;
    const fns = [...waiters]; waiters.clear(); fns.forEach(f => f());
  }).catch(() => {});
}
const BIZ_OUTFITS = /suit|shirt|blouse|blazer|vest|dress/;
/** Which avatar a look is: its own pick, else one chosen from its gender and a hash of the rest of the look. */
export function rbOf(look) {
  if (!RB.ready || !look) return null;
  if (look.rb && RB.byId[look.rb]) return RB.byId[look.rb];
  const L = normLook(look), g = (L.body || 'm')[0], biz = BIZ_OUTFITS.test(L.outfit || '');
  let pool = RB.list.filter(a => a.g === g && (!biz || a.biz)); if (!pool.length) pool = RB.list.filter(a => a.g === g);
  if (!pool.length) return null;
  return pool[Math.floor(hashLook({ b: L.body, s: L.skin, h: L.hair, c: L.hairColor, e: L.eye }) * pool.length) % pool.length];
}
export function rbPool(g, biz) { return RB.list.filter(a => a.g === g && (biz === undefined || !!a.biz === biz)); }
/** The outfit donor a look wears (or null for the person's own clothes). */
export function rbDonor(look, a = rbOf(look)) {
  const o = look && look.rbo && RB_OUTFITS[look.rbo];
  if (!o || !a || o.g !== a.g || o.donor === a.id) return null;
  return RB.outfits[o.donor] || null;
}
const notify = () => { const fns = [...waiters]; waiters.clear(); fns.forEach(f => f()); };
const rbImgs = new Map();
// strips are packed per person as assets/rb2/<dir>.json ({clip: data URL}; art/rb2pack.py) to keep the file count low
const rbPacks = new Map<string, any>();
function rbPack(dir) {
  let pk = rbPacks.get(dir);
  if (!pk) { pk = { data: null }; rbPacks.set(dir, pk); fetch(RB_ROOT + dir + '.json').then(r => r.ok ? r.json() : null).then(j => { pk.data = j || {}; notify(); }).catch(() => { pk.data = {}; }); }
  return pk.data;
}
function rbImage(path) {
  let im = rbImgs.get(path);
  if (!im) {
    const i = path.indexOf('/'), dir = path.slice(0, i), name = path.slice(i + 1).replace(/\.webp$/, ''), pk = rbPack(dir);
    if (!pk) return null;
    im = new Image(); im.onload = notify; im.onerror = () => { im.failed = true; };
    im.src = pk[name] || (RB_ROOT + path); rbImgs.set(path, im);
  }
  return im.complete && im.naturalWidth ? im : null;
}
function pixels(im, w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return x.getImageData(0, 0, w, h); }
// head on outfit: one composed strip per (person, outfit, clip)
const comps = new Map();
function composite(a, o, clip, portraitMode = false) {
  const key = a.id + '|' + o.id + '|' + clip; if (comps.has(key)) return comps.get(key);
  const dA = portraitMode ? null : a.clips[clip], dB = portraitMode ? null : o.clips[clip];
  if (!portraitMode && (!dA || !dB)) return null;
  const fa = portraitMode ? 'portrait' : clip;
  const ca = rbImage(a.id + '/' + fa + '.webp'), ma = rbImage(a.id + '/' + fa + '_m.webp'), cb = rbImage('o_' + o.id + '/' + fa + '.webp'), mb = rbImage('o_' + o.id + '/' + fa + '_m.webp');
  if (!ca || !ma || !cb || !mb) return null;
  // frames placed by their crops inside one shared rectangle
  const full = portraitMode ? [0, 0, ca.naturalWidth, ca.naturalHeight] : null;
  const A0 = dA ? dA.crop : full, B0 = dB ? dB.crop : full, n2 = portraitMode ? 1 : dA.n * 2;
  const x0 = Math.min(A0[0], B0[0]), y0 = Math.min(A0[1], B0[1]), x1 = Math.max(A0[0] + A0[2], B0[0] + B0[2]), y1 = Math.max(A0[1] + A0[3], B0[1] + B0[3]);
  const W = x1 - x0, H = y1 - y0;
  const lay = (src, C) => { const c = document.createElement('canvas'); c.width = W * n2; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); for (let k = 0; k < n2; k++) x.drawImage(src, k * C[2], 0, C[2], C[3], k * W + C[0] - x0, C[1] - y0, C[2], C[3]); return x.getImageData(0, 0, c.width, c.height); };
  const body = lay(cb, B0), skin = lay(mb, B0), head = lay(ca, A0), hm = lay(ma, A0);
  const from = o.skin, to = a.skin, d = body.data, sk = skin.data, h = head.data, m = hm.data;
  const k = from && to ? [0, 1, 2].map(i => Math.max(0.25, Math.min(3, (to[i] + 4) / (from[i] + 4)))) : [1, 1, 1];
  for (let i = 0; i < d.length; i += 4) {
    const s = sk[i] / 255;
    if (s > 0.02 && d[i + 3]) for (let c = 0; c < 3; c++) d[i + c] = Math.min(255, d[i + c] * (1 + (k[c] - 1) * s));
    const ha = h[i + 3] * m[i] / 255;
    if (ha > 1) { const t = ha / 255, ba = d[i + 3] / 255, oa = t + ba * (1 - t); for (let c = 0; c < 3; c++) d[i + c] = (h[i + c] * t + d[i + c] * ba * (1 - t)) / oa; d[i + 3] = oa * 255; }
  }
  const c = document.createElement('canvas'); c.width = W * n2; c.height = H; c.getContext('2d').putImageData(body, 0, 0);
  const r = { src: c, crop: [x0, y0, W, H], n: portraitMode ? 1 : dA.n, dur: dA ? dA.dur : 1 };
  if (comps.size > 40) comps.delete(comps.keys().next().value);
  comps.set(key, r); return r;
}
/** The strip for a look and clip: { src, crop, n, dur }, or null while it loads. */
function rbStrip(look, clip) {
  const a = rbOf(look); if (!a) return null;
  if (!a.clips[clip]) clip = 'idle';
  const o = rbDonor(look, a);
  if (o) { const c = composite(a, o, clip); if (c) return c; rbImage(a.id + '/' + clip + '.webp'); return null; }
  const im = rbImage(a.id + '/' + clip + '.webp'), d = a.clips[clip];
  return im && d ? { src: im, crop: d.crop, n: d.n, dur: d.dur } : null;
}
// legacy frame numbers: 0 idle, 7 sit, 1-6 the old six-step walk, 100+k a step of a twelve-step walk cycle
function frameSpec(frame) {
  if (typeof frame === 'string') return { clip: frame };
  if (frame && typeof frame === 'object') return frame;
  if (frame === 7) return { clip: 'sit' };
  if (frame >= 100) return { clip: 'walk', ph: ((frame - 100) % 12) / 12 };
  if (frame >= 1 && frame <= 6) return { clip: 'walk', ph: (frame - 1) / 6 };
  return { clip: 'idle' };
}
/** The walk frame for a walker who has covered `metres`: the cycle advances with distance, so feet never slide. */
export function walkFrame(metres, stride = 1.3) { return { clip: 'walk', ph: (((metres / stride) % 1) + 1) % 1 }; }
const seedOf = (look) => { const s = (look && (look.rb || '') + (look.name || '') + (look.skin || '')) || ''; let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return (h % 1000) / 97; };

// dir: 'se' | 'ne' | 'sw' | 'nw'. frame: a clip name ('idle', 'walk', 'sit', 'type', 'talk', 'drink'), { clip, t } or
// { clip: 'walk', ph } (0..1 of a stride), or a legacy number (0 idle, 1-6 / 100+k walk, 7 sit). (x, y) = feet on screen.
export function drawChar(ctx, look, dir, frame, x, y, scale, breathe = 0) {
  const a = rbOf(look);
  if (a) {
    const s = scale, ht = look.ht || 1, spec = frameSpec(frame);
    ctx.save(); ctx.fillStyle = 'rgba(20,24,32,0.22)'; ctx.beginPath(); ctx.ellipse(x, y, (spec.clip === 'sit' || spec.clip === 'type' ? 30 : 22) * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    let st = rbStrip(look, spec.clip), clip = spec.clip;
    if (!st && clip !== 'idle' && clip !== 'walk') { st = rbStrip(look, clip === 'type' ? 'sit' : 'idle'); }
    if (!st) { rbStrip(look, 'idle'); return false; }
    const flip = dir === 'sw' || dir === 'nw', row = dir === 'ne' || dir === 'nw' ? 1 : 0, n = st.n, [cx, cy, cw, chh] = st.crop;
    // where in the clip: walkers by stride phase, everything else by the clock (each person a little out of step)
    let f, blend = true;
    if (spec.ph != null) { f = spec.ph * n; blend = false; }
    else { const t = spec.t != null ? spec.t : performance.now() / 1000 + seedOf(look); f = ((t / (st.dur || 1)) * n) % n; }
    const i0 = Math.floor(f) % n, i1 = (i0 + 1) % n, fr = f - Math.floor(f);
    const sxs = s * (1 + (ht - 1) * 0.35), sys = s * ht;
    ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -1 : 1, 1);
    const dx = (cx - RB.FW / 2) * sxs, dy = (cy - ANCHOR_RB) * sys, dw = cw * sxs, dh = chh * sys;
    const draw = (i, al) => { if (al <= 0) return; ctx.globalAlpha = al; ctx.drawImage(st.src, (row * n + i) * cw, 0, cw, chh, dx, dy, dw, dh); };
    if (!blend) draw(Math.round(f) % n, 1);
    else { draw(i0, 1); draw(i1, fr); }   // soft step between frames for the slow clips
    ctx.restore();
    void breathe;
    return true;
  }
  if (frame && typeof frame === 'object') frame = frame.clip === 'walk' ? 1 + Math.floor((frame.ph || 0) * 6) % 6 : frame.clip === 'sit' || frame.clip === 'type' ? 7 : 0;
  else if (typeof frame === 'string') frame = frame === 'sit' || frame === 'type' ? 7 : 0;
  if (frame >= 100) frame = 1 + Math.floor(((frame - 100) % 12) / 2);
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
  const ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
  { const a = rbOf(look), o = a && rbDonor(look, a);
    let im = null;
    if (a) { if (o) { const c = composite(a, o, 'portrait', true); im = c ? c.src : null; } else im = rbImage(a.id + '/portrait.webp'); }
    if (a && !im) repaintLater(cv, look, opts);
    if (im) {
      ctx.clearRect(0, 0, W, H); if (opts.bg) { ctx.fillStyle = opts.bg; ctx.fillRect(0, 0, W, H); }
      if (opts.full) {
        const ht = look.ht || 1, span = META.panchor - 30, s = Math.min(W / META.pw, (H - 24) / (span * 1.1));
        const dw = META.pw * s * (1 + (ht - 1) * 0.35), foot = H - 22;
        ctx.save(); ctx.fillStyle = 'rgba(20,24,32,0.18)'; ctx.beginPath(); ctx.ellipse(W / 2, foot + 4, 70 * s, 14 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.drawImage(im, 0, 0, META.pw, META.ph, (W - dw) / 2, foot - META.panchor * s * ht, dw, META.ph * s * ht);
        return;
      }
      const top = a.top || 50, cw = 130, ch = cw * (H / W);
      ctx.drawImage(im, (META.pw - cw) / 2, Math.max(0, top - 12), cw, ch, 0, 0, W, H);
      return;
    } }
  const L = normLook(look);
  const sheet = compose(L);
  ctx.clearRect(0, 0, W, H);
  if (opts.bg) { ctx.fillStyle = opts.bg; ctx.fillRect(0, 0, W, H); }
  if (!sheet) { if (raw.get(files(L)[0]) !== 'missing') repaintLater(cv, look, opts); return; }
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

export function preload(looks) {
  loadRB();
  looks.forEach(l => { if (!l) return; const a = rbOf(l); if (a) { for (const c of ['idle', 'walk', 'sit']) rbStrip(l, c); return; } const L = normLook(l); files(L).forEach(f => f && load(f)); });
}
