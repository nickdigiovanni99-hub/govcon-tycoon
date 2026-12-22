// Grow the street trees and pack them for the 3D city: assets/pbr/trees.json (geometry) and leaf_*.webp.
//
//   node art/trees.mjs && python3 art/leaves.py
//
// Branches and leaf cards come from ez-tree (MIT, Daniel Greenheck). Each variant is scaled to metres, gets leaf
// normals that bend outward from the crown (so it shades as one soft volume) and darker inner leaves, and is stored
// with a light version for distance and shadows. src/ui/c3/trees3d.ts reads the file.
import fs from 'node:fs';
const el = () => ({ addEventListener() {}, removeEventListener() {}, style: {} });
globalThis.document = { createElementNS: el, createElement: el }; // ez-tree loads its textures on import
const { Tree } = await import('@dgreenheck/ez-tree');

// height in metres; `clear` = height of the lowest leaves (signs, vans and people pass below)
const VARIANTS = [
  { leaf: 'oak', preset: 'Oak Medium', seed: 1207, height: 8.6, clear: 2.7, leaves: 15, size: 3.1 },
  { leaf: 'oak', preset: 'Oak Medium', seed: 88, height: 8.0, clear: 2.7, leaves: 15, size: 3.1 },
  { leaf: 'ash', preset: 'Ash Medium', seed: 412, height: 9.0, clear: 2.8, leaves: 13, size: 4.4 },
  { leaf: 'ash', preset: 'Ash Medium', seed: 9034, height: 8.4, clear: 2.8, leaves: 13, size: 4.4 },
];
const LITE = 6; // the light crown keeps one card in this many, enlarged

const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
function pack(p, n, uv, idx, ao) {
  const s = p.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const q = (a, k, T) => T.from(a, v => Math.max(-k, Math.min(k, Math.round(v * k))));
  return { s, n: p.length / 3, p: b64(q(p.map(v => v / s), 32767, Int16Array)), nm: b64(q(n, 127, Int8Array)), uv: b64(Float32Array.from(uv)),
    i: b64(Uint16Array.from(idx)), ...(ao ? { ao: b64(Uint8Array.from(ao, v => Math.round(v * 255))) } : {}) };
}
const out = [];
for (const V of VARIANTS) {
  const t = new Tree(); t.loadPreset(V.preset);
  const o = t.options; o.seed = V.seed; o.leaves.count = V.leaves; o.leaves.size = V.size; o.leaves.sizeVariance = 0.35;
  o.branch.start[1] = Math.max(o.branch.start[1], 0.42); o.branch.segments[0] = 9; o.branch.segments[1] = 5; o.branch.segments[2] = 4; o.branch.segments[3] = 3;
  o.branch.sections[2] = Math.min(o.branch.sections[2], 4); o.branch.sections[3] = Math.min(o.branch.sections[3], 2);
  t.generate();
  const L = t.leaves, B = t.branches;
  // scale to the height, then slide the trunk so the crown starts at `clear`
  let top = 0; for (let k = 1; k < L.verts.length; k += 3) top = Math.max(top, L.verts[k]);
  const k = V.height / top, P = L.verts.map(v => v * k), T = B.verts.map(v => v * k);
  const quads = P.length / 12, low = []; for (let q = 0; q < quads; q++) low.push(Math.min(P[q * 12 + 1], P[q * 12 + 4], P[q * 12 + 7], P[q * 12 + 10]));
  const keep = []; for (let q = 0; q < quads; q++) if (low[q] > V.clear) keep.push(q);
  const c = [0, 0, 0]; let r = 0;
  for (const q of keep) for (let a = 0; a < 3; a++) c[a] += P[q * 12 + 3 + a] / keep.length;
  for (const q of keep) r = Math.max(r, Math.hypot(P[q * 12 + 3] - c[0], P[q * 12 + 5] - c[2]));
  const build = (list, grow) => {
    const p = [], n = [], uv = [], idx = [], ao = [];
    for (const q of list) {
      const b = p.length / 3, base = [0, 1, 2].map(a => (P[q * 12 + 3 + a] + P[q * 12 + 6 + a]) / 2);
      for (let v = 0; v < 4; v++) {
        const x = [0, 1, 2].map(a => base[a] + (P[q * 12 + v * 3 + a] - base[a]) * grow), d = x.map((w, a) => (w - c[a]) / (a === 1 ? (V.height - V.clear) / 2 : r));
        const len = Math.hypot(...d), card = [0, 1, 2].map(a => L.normals[q * 12 + v * 3 + a]), out = d.map(w => w / (len || 1)); out[1] += 0.3;
        const m = out.map((w, a) => w + card[a] * 0.35), ml = Math.hypot(...m);
        p.push(...x); n.push(...m.map(w => w / ml)); uv.push(...[[0, 1], [0, 0], [1, 0], [1, 1]][v]);
        ao.push(Math.max(0.3, Math.min(1, 0.32 + 0.6 * Math.min(1, len) + 0.18 * d[1])));
      }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    return pack(p, n, uv, idx, ao);
  };
  // bark uv in metres (the texture is a 1 m tile): around the trunk, and up it
  const uv = B.uvs.map((v, i) => i % 2 ? T[(i >> 1) * 3 + 1] / 1.2 : v * 2);
  const crown = build(keep, 1), lite = build(keep.filter((_, i) => i % LITE === 0), 2.1);
  // the light trunk: the stem and main limbs are generated first
  const cut = Math.floor(B.indices.length * 0.12 / 3) * 3;
  out.push({ leaf: V.leaf, h: V.height, r, trunk: pack(T, B.normals, uv, B.indices), trunkLite: { i: b64(Uint16Array.from(B.indices.slice(0, cut))) }, crown, lite });
  console.log(V.leaf, V.seed, 'radius', r.toFixed(1), 'trunk r', Math.max(...T.slice(0, 30)).toFixed(2), 'tris: trunk', B.indices.length / 3, 'crown', keep.length * 2, 'of', quads * 2, 'lite', Math.ceil(keep.length / LITE) * 2, 'verts', T.length / 3, keep.length * 4);
}
fs.mkdirSync('assets/pbr', { recursive: true });
fs.writeFileSync('assets/pbr/trees.json', JSON.stringify(out));
console.log((fs.statSync('assets/pbr/trees.json').size / 1e6).toFixed(2), 'MB');
