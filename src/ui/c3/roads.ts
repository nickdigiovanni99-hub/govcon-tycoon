import { registerTrees } from './treehide';
import { seasonalFoliage } from './seasons';
// Road geometry for the 3D city: asphalt, paint, kerbs and sidewalks, the freeway viaduct and its ramps, the
// Mall tunnel, river bridges and banks, the roundabout, the Mall's walks and lawns, and street furniture
// (lamps, signals, signs, hydrants, benches, bins, shelters, news boxes, bollards, street trees), all from the RoadNet.
// Static geometry is merged per material; repeated furniture is instanced. Textures are drawn on canvases.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { addInstances, type InstOpts } from './instancer';
import { gfx } from './gfx';
import { type RoadNet, type RoadEdge, type RoadNode, type SuperBlock, SIDEWALK, KERB, fwPierXs } from './roadnet';
import { weather } from './weathering'; // [surfaces]

type V3 = [number, number, number];
const UP = new THREE.Vector3(0, 1, 0);

// ---------- geometry builder: positions, normals, uvs, vertex colours ----------
class GB {
  p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = []; i: number[] = []; col: V3 = [1, 1, 1]; uvs = 1;
  color(h: string | number) { const k = new THREE.Color(h); this.col = [k.r, k.g, k.b]; return this; }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, w: number) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, w); this.c.push(...this.col); return this.p.length / 3 - 1; }
  /** Quad a-b-c-d, counter-clockwise seen from the front. UVs are planar world projections unless given. */
  quad(a: V3, b: V3, c: V3, d: V3, uv?: number[]) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
    const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    const s = this.uvs, pr = (q: V3) => Math.abs(ny) > 0.7 ? [q[0] / s, q[2] / s] : Math.abs(nx) > Math.abs(nz) ? [q[2] / s, q[1] / s] : [q[0] / s, q[1] / s];
    const U = uv || [...pr(a), ...pr(b), ...pr(c), ...pr(d)];
    const k = this.v(a[0], a[1], a[2], nx, ny, nz, U[0], U[1]); this.v(b[0], b[1], b[2], nx, ny, nz, U[2], U[3]); this.v(c[0], c[1], c[2], nx, ny, nz, U[4], U[5]); this.v(d[0], d[1], d[2], nx, ny, nz, U[6], U[7]);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  /** Axis-aligned box (optionally turned about y), all six faces. */
  box(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw), P = (x: number, y: number, z: number): V3 => [cx + x * c + z * s, cy + y, cz - x * s + z * c];
    const X = sx / 2, Y = sy / 2, Z = sz / 2;
    const q = (a: V3, b: V3, cc: V3, d: V3) => this.quad(P(...a), P(...b), P(...cc), P(...d));
    q([-X, Y, Z], [X, Y, Z], [X, Y, -Z], [-X, Y, -Z]); q([-X, -Y, -Z], [X, -Y, -Z], [X, -Y, Z], [-X, -Y, Z]);
    q([-X, -Y, Z], [X, -Y, Z], [X, Y, Z], [-X, Y, Z]); q([X, -Y, -Z], [-X, -Y, -Z], [-X, Y, -Z], [X, Y, -Z]);
    q([X, -Y, Z], [X, -Y, -Z], [X, Y, -Z], [X, Y, Z]); q([-X, -Y, -Z], [-X, -Y, Z], [-X, Y, Z], [-X, Y, -Z]);
  }
  /** Append another geometry, transformed, in the current colour. */
  geo(g: THREE.BufferGeometry, m: THREE.Matrix4) {
    const gg = g.index ? g.toNonIndexed() : g.clone(); gg.applyMatrix4(m);
    const P = gg.attributes.position, N = gg.attributes.normal, U = gg.attributes.uv, base = this.p.length / 3;
    for (let k = 0; k < P.count; k++) { this.v(P.getX(k), P.getY(k), P.getZ(k), N.getX(k), N.getY(k), N.getZ(k), U ? U.getX(k) : 0, U ? U.getY(k) : 0); this.i.push(base + k); }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
  get empty() { return this.i.length === 0; }
}
const M4 = (x: number, y: number, z: number, yaw = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, yaw, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));

// ---------- canvas textures ----------
let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function ctex(S: number, draw: (g: CanvasRenderingContext2D, S: number) => void, srgb = true) {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!; seed = 1 + S * 7 + draw.length; draw(g, S);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const speck = (g: CanvasRenderingContext2D, S: number, n: number, base: number, spread: number, a: number, sz = 2, tint: V3 = [0, 0, 0]) => {
  for (let k = 0; k < n; k++) { const v = base + (rnd() - 0.5) * spread; g.fillStyle = `rgba(${v + tint[0] | 0},${v + tint[1] | 0},${v + tint[2] | 0},${a})`; const s = 0.6 + rnd() * sz; g.fillRect(rnd() * S, rnd() * S, s, s); }
};
const blotch = (g: CanvasRenderingContext2D, S: number, n: number, col: string, r0: number, r1: number) => {
  for (let k = 0; k < n; k++) { const x = rnd() * S, y = rnd() * S, r = r0 + rnd() * (r1 - r0), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
};
function texAsphalt() { // 10 m tile: fine aggregate, soft stains, a few thin sealed cracks
  return ctex(1024, (g, S) => {
    g.fillStyle = '#4a4d52'; g.fillRect(0, 0, S, S);
    blotch(g, S, 60, 'rgba(34,35,38,0.07)', 80, 260); blotch(g, S, 40, 'rgba(110,110,108,0.05)', 60, 220);
    speck(g, S, 120000, 74, 46, 0.5, 1.5); speck(g, S, 14000, 118, 50, 0.45, 1.6, [4, 2, 0]); speck(g, S, 14000, 38, 20, 0.5, 1.4);
    g.lineCap = 'round';
    for (let k = 0; k < 4; k++) { g.strokeStyle = `rgba(28,29,31,${0.25 + rnd() * 0.2})`; g.lineWidth = 1 + rnd() * 1.5; g.beginPath(); let x = rnd() * S, y = rnd() * S; g.moveTo(x, y); for (let q = 0; q < 10; q++) { x += (rnd() - 0.5) * 50; y += (rnd() - 0.3) * 40; g.lineTo(x, y); } g.stroke(); }
  });
}
function texGrime() { // soft dark band across the width (u), for oil drips down the middle of each lane
  // alpha map: white = dark grime (read from the green channel)
  return ctex(128, (g, S) => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); const gr = g.createLinearGradient(0, 0, S, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(255,255,255,${rnd() * 0.4})`; g.fillRect(S * 0.3 + rnd() * S * 0.4, rnd() * S, 2 + rnd() * 5, 2 + rnd() * 8); } }, false);
}
function texConcrete(base = '#bdb8ae', joint = 256) { // sidewalk panels: 3 m tile, 1.5 m panels
  return ctex(512, (g, S) => {
    g.fillStyle = base; g.fillRect(0, 0, S, S);
    for (let a = 0; a < S; a += joint) for (let b = 0; b < S; b += joint) { g.fillStyle = `rgba(${rnd() < 0.5 ? 255 : 0},${rnd() < 0.5 ? 255 : 0},${200},${0.03 * rnd()})`; g.fillRect(a, b, joint, joint); }
    blotch(g, S, 14, 'rgba(90,85,78,0.08)', 20, 80); speck(g, S, 26000, 170, 60, 0.35, 1.4);
    g.fillStyle = 'rgba(70,66,60,0.75)'; for (let a = 0; a < S; a += joint) { g.fillRect(a, 0, 2, S); g.fillRect(0, a, S, 2); }
    g.fillStyle = 'rgba(255,255,255,0.18)'; for (let a = 0; a < S; a += joint) { g.fillRect(a + 2, 0, 1, S); g.fillRect(0, a + 2, S, 1); }
  });
}
function texBrick() { // 2 m tile of 0.2 x 0.1 m bricks, running bond
  return ctex(512, (g, S) => {
    g.fillStyle = '#6e5a50'; g.fillRect(0, 0, S, S); const bw = S / 10, bh = S / 20;
    for (let r = 0; r < 20; r++) for (let k = -1; k < 11; k++) {
      const x = k * bw + (r % 2) * bw / 2, y = r * bh, v = rnd();
      g.fillStyle = `rgb(${130 + v * 40 | 0},${66 + v * 22 | 0},${52 + v * 16 | 0})`; g.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);
    }
    speck(g, S, 12000, 110, 60, 0.25, 1.3); blotch(g, S, 10, 'rgba(40,30,25,0.10)', 20, 70);
  });
}
function texGranite() { return ctex(256, (g, S) => { g.fillStyle = '#b3b0a9'; g.fillRect(0, 0, S, S); speck(g, S, 9000, 160, 90, 0.5, 1.6); g.fillStyle = 'rgba(60,58,55,0.6)'; g.fillRect(0, 0, 2, S); }); }
function texStruct() { // cast concrete: 4 m tile, formwork joints every 1.2 m
  return ctex(512, (g, S) => {
    g.fillStyle = '#a9a59c'; g.fillRect(0, 0, S, S); blotch(g, S, 26, 'rgba(70,68,62,0.10)', 20, 120); blotch(g, S, 10, 'rgba(255,255,250,0.07)', 30, 90);
    speck(g, S, 20000, 160, 50, 0.3, 1.3);
    g.fillStyle = 'rgba(80,78,72,0.45)'; for (let y = 0; y < S; y += S * 0.3) g.fillRect(0, y, S, 2);
    g.fillStyle = 'rgba(60,58,54,0.5)'; for (let y = S * 0.15; y < S; y += S * 0.3) for (let x = S * 0.1; x < S; x += S * 0.25) { g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); }
    for (let k = 0; k < 18; k++) { const x = rnd() * S; const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, 'rgba(50,48,44,0.10)'); gr.addColorStop(1, 'rgba(50,48,44,0)'); g.fillStyle = gr; g.fillRect(x, 0, 6 + rnd() * 14, S * (0.3 + rnd() * 0.6)); }
  });
}
function texTile() { return ctex(256, (g, S) => { g.fillStyle = '#a49c8a'; g.fillRect(0, 0, S, S); const t = S / 4; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const v = rnd() * 10; g.fillStyle = `rgb(${228 + v | 0},${222 + v | 0},${204 + v | 0})`; g.fillRect(a * t + 2, b * t + 2, t - 4, t - 4); } speck(g, S, 3000, 150, 40, 0.15); }); }
function texGravel() { return ctex(512, (g, S) => { g.fillStyle = '#c7b48f'; g.fillRect(0, 0, S, S); blotch(g, S, 20, 'rgba(120,100,70,0.12)', 30, 100); speck(g, S, 60000, 175, 70, 0.6, 2.2, [10, 4, -12]); speck(g, S, 8000, 90, 40, 0.4, 1.6); }); }
function texLawn() { // 8 m tile with mowing stripes
  return ctex(512, (g, S) => {
    for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#5f8f41' : '#6a9a48'; g.fillRect(0, k * S / 4, S, S / 4); }
    blotch(g, S, 30, 'rgba(60,80,30,0.15)', 20, 90); blotch(g, S, 14, 'rgba(150,160,70,0.10)', 20, 70);
    for (let k = 0; k < 70000; k++) { const v = rnd(); g.fillStyle = `rgba(${60 + v * 70 | 0},${110 + v * 60 | 0},${40 + v * 30 | 0},0.5)`; g.fillRect(rnd() * S, rnd() * S, 1, 1 + rnd() * 2); }
  });
}
function texStone() { // ashlar: 4 m tile, 1.0 x 0.5 m blocks
  return ctex(512, (g, S) => {
    g.fillStyle = '#8f877a'; g.fillRect(0, 0, S, S); const bw = S / 4, bh = S / 8;
    for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) { const v = rnd(); g.fillStyle = `rgb(${196 + v * 24 | 0},${186 + v * 22 | 0},${166 + v * 20 | 0})`; g.fillRect(k * bw + (r % 2) * bw / 2 + 2, r * bh + 2, bw - 4, bh - 4); }
    speck(g, S, 16000, 150, 70, 0.3, 1.5); blotch(g, S, 14, 'rgba(60,62,50,0.12)', 20, 90);
  });
}
function texTimber() { return ctex(256, (g, S) => { const n = 13; for (let k = 0; k < n; k++) { const v = rnd(); g.fillStyle = `rgb(${120 + v * 30 | 0},${92 + v * 22 | 0},${66 + v * 16 | 0})`; g.fillRect(0, k * S / n, S, S / n - 2); } g.fillStyle = 'rgba(30,20,10,0.6)'; for (let k = 0; k < n; k++) g.fillRect(0, (k + 1) * S / n - 2, S, 2); speck(g, S, 5000, 90, 40, 0.25, 1.2); }); }
function texWear() { return ctex(256, (g, S) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S); speck(g, S, 9000, 200, 80, 0.5, 2); blotch(g, S, 12, 'rgba(120,120,120,0.35)', 8, 30); }); }
function texWaterNormal() {
  const S = 256, h = new Float32Array(S * S); seed = 77;
  for (let k = 0; k < 60; k++) { const fx = 1 + Math.floor(rnd() * 7), fy = 1 + Math.floor(rnd() * 7), ph = rnd() * 7, a = 1 / (fx + fy); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) h[y * S + x] += a * Math.sin((x * fx + y * fy) / S * Math.PI * 2 + ph); }
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!, im = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = h[y * S + (x + 1) % S] - h[y * S + (x + S - 1) % S], dy = h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x];
    const nx = -dx * 2, ny = -dy * 2, nz = 1, L = Math.hypot(nx, ny, nz), o = (y * S + x) * 4;
    im.data[o] = (nx / L * 0.5 + 0.5) * 255; im.data[o + 1] = (ny / L * 0.5 + 0.5) * 255; im.data[o + 2] = (nz / L * 0.5 + 0.5) * 255; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function signTex(draw: (g: CanvasRenderingContext2D) => void, w = 256, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const texRep = (t: THREE.Texture, metres: number) => { const k = t.clone(); k.needsUpdate = true; k.repeat.set(1 / metres, 1 / metres); return k; };

// ---------- outlines of kerbed blocks ----------
/** Outline of a superblock inset by d metres: rounded corners (r 3), roundabout cuts, and the Mall's trench notch. */
function outline(b: SuperBlock, d: number): [number, number][] {
  const c: [number, number][] = [[b.x0 + d, b.z0 + d], [b.x1 - d, b.z0 + d], [b.x1 - d, b.z1 - d], [b.x0 + d, b.z1 - d]];
  const dirs: [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // side k runs from corner k to corner k+1
  const out: [number, number][] = [];
  for (let k = 0; k < 4; k++) {
    const p = c[k], din = dirs[(k + 3) % 4], dout = dirs[k], cut = b.cut && b.cut[k];
    let done = false;
    if (cut) {
      const R = cut.r + d, w = [p[0] - cut.x, p[1] - cut.z], ww = w[0] * w[0] + w[1] * w[1];
      if (ww < R * R) {
        const wi = w[0] * din[0] + w[1] * din[1], wo = w[0] * dout[0] + w[1] * dout[1];
        const u = wi + Math.sqrt(wi * wi - ww + R * R), v = -wo + Math.sqrt(wo * wo - ww + R * R);
        const s = [p[0] - din[0] * u, p[1] - din[1] * u], e = [p[0] + dout[0] * v, p[1] + dout[1] * v];
        let a0 = Math.atan2(s[1] - cut.z, s[0] - cut.x), a1 = Math.atan2(e[1] - cut.z, e[0] - cut.x);
        while (a1 - a0 > Math.PI) a1 -= Math.PI * 2; while (a0 - a1 > Math.PI) a1 += Math.PI * 2;
        for (let q = 0; q <= 8; q++) { const a = a0 + (a1 - a0) * q / 8; out.push([cut.x + Math.cos(a) * R, cut.z + Math.sin(a) * R]); }
        done = true;
      }
    }
    if (!done) {
      const rr = Math.max(0.05, 3 - d), cx = p[0] - din[0] * rr + dout[0] * rr, cz = p[1] - din[1] * rr + dout[1] * rr;
      const a0 = Math.atan2(-dout[1] * 1 + 0, -dout[0]) ; // start: direction from centre to the tangent point on the incoming side = -dout
      for (let q = 0; q <= 5; q++) { const a = a0 + (Math.PI / 2) * q / 5; out.push([cx + Math.cos(a) * rr, cz + Math.sin(a) * rr]); }
    }
    // the trench notch sits on the first side (z0)
    if (k === 0 && b.notch) { const n = b.notch; out.push([n[0] - d, b.z0 + d], [n[0] - d, n[3] + d], [n[2] + d, n[3] + d], [n[2] + d, b.z0 + d]); }
  }
  return out;
}
/** Flat polygon (with holes) at height y, facing up. */
function flat(gb: GB, contour: [number, number][], holes: [number, number][][], y: number) {
  const C = contour.map(([x, z]) => new THREE.Vector2(x, z)), Hs = holes.map(h => h.map(([x, z]) => new THREE.Vector2(x, z)));
  if (THREE.ShapeUtils.isClockWise(C)) C.reverse(); for (const h of Hs) if (!THREE.ShapeUtils.isClockWise(h)) h.reverse();
  const tris = THREE.ShapeUtils.triangulateShape(C, Hs), all = [...C, ...Hs.flat()], s = gb.uvs, base = gb.p.length / 3;
  for (const q of all) gb.v(q.x, y, q.y, 0, 1, 0, q.x / s, q.y / s);
  // shape space (x, z) is counter-clockwise seen from below the xz plane, so flip each triangle to face up
  for (const t of tris) gb.i.push(base + t[0], base + t[2], base + t[1]);
}
/** Vertical skirt along a closed outline from y0 to y1, facing outward. */
function skirt(gb: GB, pts: [number, number][], y0: number, y1: number) {
  const C = pts.map(([x, z]) => new THREE.Vector2(x, z)), cw = THREE.ShapeUtils.isClockWise(C);
  for (let k = 0; k < pts.length; k++) {
    const a = pts[k], b = pts[(k + 1) % pts.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-3) continue;
    const [p, q] = cw ? [a, b] : [b, a];
    gb.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]);
  }
}

// ---------- furniture shapes (merged, vertex-coloured; local +x faces the street) ----------
function shapes() {
  const S: Record<string, THREE.BufferGeometry> = {};
  const cyl = (r0: number, r1: number, h: number, n = 10) => new THREE.CylinderGeometry(r1, r0, h, n);
  { // Washington globe lamp post (the globe is a separate, emissive mesh)
    const g = new GB(); g.color('#1d2420');
    g.geo(cyl(0.24, 0.19, 0.75, 8), M4(0, 0.375, 0)); g.geo(cyl(0.2, 0.15, 0.12, 8), M4(0, 0.8, 0)); g.geo(cyl(0.075, 0.06, 3.0, 8), M4(0, 2.35, 0));
    g.geo(cyl(0.1, 0.16, 0.22, 8), M4(0, 3.92, 0)); g.geo(cyl(0.05, 0.05, 0.2, 6), M4(0, 4.86, 0)); g.geo(new THREE.SphereGeometry(0.06, 6, 4), M4(0, 5.0, 0));
    S.acorn = g.build();
    S.globe = new THREE.SphereGeometry(0.33, 12, 8).scale(1, 1.25, 1).translate(0, 4.4, 0);
  }
  { // cobra-head lamp: galvanised pole, arm over the road (+x), head
    const g = new GB(); g.color('#8c9196');
    g.geo(cyl(0.16, 0.1, 9, 10), M4(0, 4.5, 0)); g.geo(cyl(0.22, 0.22, 0.5, 10), M4(0, 0.25, 0));
    g.geo(cyl(0.05, 0.05, 2.6, 6), M4(1.25, 8.95, 0, 0, 1, 1, 1, 0, -Math.PI / 2 + 0.12));
    g.color('#9aa0a6'); g.geo(new THREE.SphereGeometry(0.4, 10, 6).scale(1.6, 0.42, 0.85), M4(2.75, 9.1, 0));
    S.cobra = g.build();
    S.cobraLens = new THREE.SphereGeometry(0.3, 10, 6).scale(1.5, 0.2, 0.7).translate(2.75, 8.98, 0);
  }
  { // signal pole with base
    const g = new GB(); g.color('#3b3f43'); g.geo(cyl(0.2, 0.15, 7.2, 10), M4(0, 3.6, 0)); g.geo(cyl(0.32, 0.3, 0.5, 10), M4(0, 0.25, 0)); g.geo(cyl(0.17, 0.17, 0.25, 10), M4(0, 7.25, 0));
    // pedestrian push-button box
    g.color('#2b2d30'); g.box(0.12, 1.1, 0, 0.1, 0.2, 0.14);
    S.signalPole = g.build();
    const a = new GB(); a.color('#3b3f43'); a.box(0.5, 0, 0, 1, 0.16, 0.16); S.mast = a.build();   // unit length along +x
    const h = new GB(); h.color('#16181a'); h.box(0, 0, 0, 0.3, 1.05, 0.36); h.color('#0d0e0f'); h.box(-0.02, 0, 0, 0.04, 1.3, 0.62);
    h.color('#d4b23a'); for (const s of [-1, 1]) h.box(-0.02, 0, s * 0.31, 0.05, 1.3, 0.02);
    h.color('#121314'); for (const y of [0.33, 0, -0.33]) h.box(0.2, y + 0.11, 0, 0.18, 0.03, 0.26);
    S.head = h.build();
    S.lamp = new THREE.SphereGeometry(0.1, 8, 5).scale(0.5, 1, 1);
  }
  { // stop / yield sign post with grey sign backs
    const g = new GB(); g.color('#9b9fa3'); g.box(0, 1.25, 0, 0.06, 2.5, 0.06); g.color('#8a8d90');
    g.geo(new THREE.CircleGeometry(0.38, 8, Math.PI / 8).rotateY(-Math.PI / 2), M4(-0.035, 2.2, 0)); S.stopPost = g.build();
    S.stopFace = new THREE.CircleGeometry(0.38, 8, Math.PI / 8).rotateY(Math.PI / 2).translate(0.0, 2.2, 0);
    const y = new GB(); y.color('#9b9fa3'); y.box(0, 1.2, 0, 0.06, 2.4, 0.06); S.yieldPost = y.build();
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([0.035, 2.45, -0.45, 0.035, 2.45, 0.45, 0.035, 1.67, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([1, 1, 0, 1, 0.5, 0], 2)); tri.computeVertexNormals(); S.yieldFace = tri;
  }
  { // fire hydrant
    const g = new GB(); const pts = [[0, 0], [0.17, 0], [0.17, 0.06], [0.12, 0.09], [0.12, 0.52], [0.15, 0.55], [0.15, 0.6], [0.11, 0.64], [0.07, 0.74], [0, 0.78]].map(([r, y]) => new THREE.Vector2(r, y));
    g.color('#b3261e'); g.geo(new THREE.LatheGeometry(pts, 12), M4(0, 0, 0)); g.color('#c9c9c4'); g.geo(cyl(0.06, 0.06, 0.12, 8), M4(0, 0.8, 0));
    g.color('#b3261e'); for (const s of [-1, 1]) g.geo(cyl(0.055, 0.055, 0.12, 8), M4(0, 0.42, s * 0.15, 0, 1, 1, 1, Math.PI / 2)); g.geo(cyl(0.08, 0.08, 0.12, 8), M4(0.15, 0.36, 0, 0, 1, 1, 1, 0, Math.PI / 2));
    g.color('#d8d6cf'); for (const s of [-1, 1]) g.geo(cyl(0.06, 0.06, 0.03, 8), M4(0, 0.42, s * 0.22, 0, 1, 1, 1, Math.PI / 2));
    S.hydrant = g.build();
  }
  { // bench: wooden slats on cast-iron frame, faces +x
    const g = new GB(); g.color('#7b5436'); for (let k = 0; k < 4; k++) g.box(0.25 - k * 0.12, 0.45, 0, 0.09, 0.04, 1.8); for (let k = 0; k < 3; k++) g.box(-0.21, 0.6 + k * 0.13, 0, 0.03, 0.09, 1.8);
    g.color('#1e2220'); for (const s of [-0.75, 0.75]) { g.box(0.05, 0.22, s, 0.55, 0.44, 0.05); g.box(-0.22, 0.6, s, 0.05, 0.5, 0.05); g.box(0.05, 0.62, s, 0.5, 0.04, 0.05); }
    S.bench = g.build();
  }
  { // litter bin
    const g = new GB(); g.color('#22362b'); g.geo(cyl(0.3, 0.3, 0.86, 14), M4(0, 0.45, 0)); g.color('#1b1d1c'); g.geo(new THREE.SphereGeometry(0.31, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1), M4(0, 0.88, 0)); g.color('#121313'); g.box(0.27, 0.78, 0, 0.06, 0.12, 0.3);
    S.bin = g.build();
  }
  { // newspaper box: the body is white so the instance colour paints it
    const g = new GB(); g.color('#ffffff'); g.box(0, 0.7, 0, 0.45, 0.85, 0.5); g.box(0, 1.16, 0, 0.47, 0.06, 0.52);
    g.color('#1d2a33'); g.box(-0.23, 0.85, 0, 0.02, 0.35, 0.4); g.color('#202020'); for (const s of [-0.18, 0.18]) g.box(0, 0.14, s, 0.4, 0.28, 0.04);
    S.newsbox = g.build();
  }
  { // bollard
    const g = new GB(); g.color('#262a2c'); g.geo(cyl(0.12, 0.1, 0.9, 10), M4(0, 0.45, 0)); g.geo(new THREE.SphereGeometry(0.1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), M4(0, 0.9, 0)); g.color('#d9d4c4'); g.geo(cyl(0.106, 0.106, 0.06, 10), M4(0, 0.75, 0));
    S.bollard = g.build();
  }
  { // bus shelter frame (glass is separate), open side +x
    const g = new GB(); g.color('#2a2f33');
    for (const [x, z] of [[-0.7, -1.9], [-0.7, 1.9], [0.6, -1.9], [0.6, 1.9]]) g.box(x, 1.25, z, 0.08, 2.5, 0.08);
    g.box(0, 2.55, 0, 1.6, 0.1, 4.1); g.color('#c9ccce'); g.box(0, 2.62, 0, 1.5, 0.04, 4.0);
    g.color('#7b5436'); g.box(-0.45, 0.48, 0, 0.35, 0.05, 2.6); g.color('#2a2f33'); g.box(-0.45, 0.24, 0, 0.3, 0.46, 0.05);
    g.color('#e9edf0'); g.box(-0.68, 1.35, 1.5, 0.06, 1.6, 0.9);   // lit ad panel
    S.shelter = g.build();
    const gl = new GB(); gl.color('#ffffff'); gl.box(-0.7, 1.4, -0.4, 0.02, 1.9, 3.0); gl.box(-0.05, 1.4, -1.9, 1.3, 1.9, 0.02); gl.box(-0.05, 1.4, 1.9, 1.3, 1.9, 0.02); S.glass = gl.build();
    const bs = new GB(); bs.color('#9b9fa3'); bs.box(0, 1.4, 0, 0.06, 2.8, 0.06); S.busPost = bs.build();
    S.busFace = new THREE.PlaneGeometry(0.5, 0.65).rotateY(Math.PI / 2).translate(0.04, 2.55, 0);
  }
  { // tree pit grate and street tree
    const g = new GB(); g.color('#4a3826'); g.box(0, 0.002, 0, 1.3, 0.02, 1.3); // mulch
    g.color('#5d5b55'); for (const [x, z, w, d] of [[0, -0.62, 1.3, 0.06], [0, 0.62, 1.3, 0.06], [-0.62, 0, 0.06, 1.3], [0.62, 0, 0.06, 1.3]]) g.box(x, 0.02, z, w, 0.03, d); // cast-iron frame
    g.color('#55524c'); for (let k = -2; k <= 2; k++) { if (k === 0) continue; g.box(k * 0.2, 0.018, 0, 0.035, 0.025, 1.2); } g.box(0, 0.018, -0.4, 1.2, 0.025, 0.035); g.box(0, 0.018, 0.4, 1.2, 0.025, 0.035); // grate bars
    g.color('#3a3630'); g.box(0, 0.012, 0, 0.5, 0.03, 0.5); S.pit = g.build();
    const t = new GB(); t.color('#4d3b2e'); t.geo(cyl(0.2, 0.13, 3.2, 7), M4(0, 1.6, 0)); t.geo(cyl(0.09, 0.05, 1.4, 5), M4(0.35, 3.3, 0, 0, 1, 1, 1, 0, -0.5)); t.geo(cyl(0.09, 0.05, 1.4, 5), M4(-0.3, 3.3, 0.2, 0, 1, 1, 1, 0.3, 0.5));
    S.trunk = t.build();
    // [perf] the same five-lobe crown at three densities: full near, lighter far, and a coarse shadow caster
    const crown = (detail: number) => {
      const c = new GB(); seed = 4242;
      for (const [x, y, z, r] of [[0, 4.7, 0, 1.95], [1.1, 4.2, 0.45, 1.45], [-1.05, 4.3, -0.5, 1.5], [0.1, 4.1, -1.15, 1.4], [-0.3, 4.0, 1.15, 1.35]]) {
        const s = mergeVertices(new THREE.IcosahedronGeometry(r, detail).deleteAttribute('uv').deleteAttribute('normal')), P = s.attributes.position;
        for (let k = 0; k < P.count; k++) { const px = P.getX(k), py = P.getY(k), pz = P.getZ(k), f = 0.86 + 0.14 * Math.sin(px * 3.1 + pz * 2.3) * Math.cos(py * 2.7 + px) + rnd() * 0.1; P.setXYZ(k, px * f, py * f * 0.88, pz * f); }
        s.computeVertexNormals(); s.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.count * 2), 2));
        const v = 0.85 + rnd() * 0.3, base = c.p.length / 3; c.col = [0.16 * v, 0.29 * v, 0.1 * v]; c.geo(s, M4(x, y, z));
        // darker underneath, lighter on top: cheap ambient occlusion
        for (let k = base; k < c.p.length / 3; k++) { const t = Math.max(0, Math.min(1, (c.p[k * 3 + 1] - 2.8) / 4)); const f = 0.55 + 0.6 * t; c.c[k * 3] *= f; c.c[k * 3 + 1] *= f; c.c[k * 3 + 2] *= f; }
      }
      return c.build();
    };
    S.crown = crown(2); S.crownLo = crown(0); S.crownShadow = S.crownLo;
  }
  { // freeway light: double-arm on the median barrier (arms both ways)
    const g = new GB(); g.color('#8c9196'); g.geo(cyl(0.18, 0.11, 11, 10), M4(0, 5.5, 0));
    for (const s of [1, -1]) { g.geo(cyl(0.05, 0.05, 3.2, 6), M4(s * 1.55, 11.1, 0, 0, 1, 1, 1, 0, s * (-Math.PI / 2 + 0.1))); g.color('#9aa0a6'); g.geo(new THREE.SphereGeometry(0.4, 10, 6).scale(1.7, 0.42, 0.9), M4(s * 3.3, 11.25, 0)); g.color('#8c9196'); }
    S.fwLight = g.build();
    S.fwLens = mergeGeometries([new THREE.SphereGeometry(0.3, 10, 6).scale(1.6, 0.2, 0.75).translate(3.3, 11.12, 0), new THREE.SphereGeometry(0.3, 10, 6).scale(1.6, 0.2, 0.75).translate(-3.3, 11.12, 0)])!;
  }
  return S;
}

type Item = { x: number; y: number; z: number; yaw: number; s?: number; sx?: number; c?: string };
// [perf] furniture goes through the shared instancer (src/ui/c3/instancer.ts): one draw call per prop type,
// only instances near the player, small props never cast shadows. `stable` keeps every instance at a fixed
// index (signal heads recolour instances by index), drawn everywhere.
function instanced(scene: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, items: Item[], shadow: boolean | InstOpts = false, lod = 0, stable = false): THREE.InstancedMesh | null {
  if (!items.length) return null;
  if (stable) {
    const m = new THREE.InstancedMesh(geo, mat, items.length); const col = new THREE.Color();
    items.forEach((it, k) => { m.setMatrixAt(k, M4(it.x, it.y, it.z, it.yaw, (it.sx ?? 1) * (it.s ?? 1), it.s ?? 1, it.s ?? 1)); if (it.c) m.setColorAt(k, col.set(it.c)); });
    if (items.some(i => i.c)) items.forEach((it, k) => { if (!it.c) m.setColorAt(k, col.set('#ffffff')); });
    m.castShadow = false; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); return m;
  }
  const mats = new Float32Array(items.length * 16), cols = items.some(i => i.c) ? new Float32Array(items.length * 3) : undefined, col = new THREE.Color();
  items.forEach((it, k) => { M4(it.x, it.y, it.z, it.yaw, (it.sx ?? 1) * (it.s ?? 1), it.s ?? 1, it.s ?? 1).toArray(mats, k * 16); if (cols) col.set(it.c || '#ffffff').toArray(cols, k * 3); });
  const o: InstOpts = typeof shadow === 'object' ? shadow : {};
  const set = addInstances(scene, geo, mat, mats, { maxDist: lod || 380, colors: cols, parent: scene, name: 'roads-inst', ...o }); (set.near as any).__set = set; return set.near;
}
const yawOf = (dx: number, dz: number) => -Math.atan2(dz, dx);

export interface RoadsView { lampMat: THREE.MeshStandardMaterial; poolMat: THREE.MeshBasicMaterial; update(t: number, dt: number, px?: number, pz?: number): void; group: THREE.Group }

export function buildRoads(scene: THREE.Scene, net: RoadNet, opts: { skipMallBlocks?: boolean } = {}): RoadsView {
  const root = new THREE.Group(); root.name = 'roads'; scene.add(root);
  const add = (o: THREE.Object3D) => { root.add(o); return o; };
  const P = 90, R = 18, plan = net.plan, W = net.W, H = net.H, WY = net.waterY;
  const S = shapes();
  // ---------- materials ----------
  const mAsphalt = new THREE.MeshStandardMaterial({ map: texRep(texAsphalt(), 10), roughness: 0.93, metalness: 0, vertexColors: true });
  const grimeTex = texGrime(); const mGrime = new THREE.MeshBasicMaterial({ color: '#000000', alphaMap: grimeTex, transparent: true, opacity: 0.16, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const wear = texRep(texWear(), 2);
  const mPaint = new THREE.MeshStandardMaterial({ vertexColors: true, map: wear, roughness: 0.7, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mWalk = new THREE.MeshStandardMaterial({ map: texRep(texConcrete(), 3), roughness: 0.9 });
  const mBrick = new THREE.MeshStandardMaterial({ map: texRep(texBrick(), 2), roughness: 0.9 });
  const mKerb = new THREE.MeshStandardMaterial({ map: texRep(texGranite(), 1), roughness: 0.75 });
  const mStruct = new THREE.MeshStandardMaterial({ map: texRep(texStruct(), 4), roughness: 0.9, side: THREE.DoubleSide });
  const mStone = new THREE.MeshStandardMaterial({ map: texRep(texStone(), 4), roughness: 0.85, side: THREE.DoubleSide });
  const mTile = new THREE.MeshStandardMaterial({ map: texRep(texTile(), 1.2), roughness: 0.5, emissive: '#ffe9c4', emissiveIntensity: 0.18, side: THREE.DoubleSide });
  const mTileTex = mTile.map!; mTile.emissiveMap = mTileTex;
  const mGravel = new THREE.MeshStandardMaterial({ map: texRep(texGravel(), 4), roughness: 1 });
  const mLawn = new THREE.MeshStandardMaterial({ map: texRep(texLawn(), 8), roughness: 1 });
  const mTimber = new THREE.MeshStandardMaterial({ map: texRep(texTimber(), 2), roughness: 0.85 });
  const mVC = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 });
  const mVCmatte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const mGlass = new THREE.MeshStandardMaterial({ color: '#b5cfdb', transparent: true, opacity: 0.28, roughness: 0.1, metalness: 0.1, depthWrite: false });
  const waterN = texWaterNormal(); waterN.repeat.set(1 / 6, 1 / 6);
  const mWater = new THREE.MeshStandardMaterial({ color: '#2e5468', roughness: 0.08, metalness: 0.15, normalMap: waterN, normalScale: new THREE.Vector2(0.12, 0.12), envMapIntensity: 1.0 });
  const lampMat = new THREE.MeshStandardMaterial({ color: '#f3efe4', emissive: '#ffcf8a', emissiveIntensity: 0, roughness: 0.25 });
  const mRailing = new THREE.MeshStandardMaterial({ color: '#2b302e', roughness: 0.5, metalness: 0.6 });
  // [surfaces] weathering, asphalt ages, worn paint and wet-weather patch (src/ui/c3/weathering.ts)
  weather(mAsphalt, 'asphalt'); weather(mPaint, 'paint'); weather(mWalk, 'walk'); weather(mBrick, 'walk'); weather(mKerb, 'kerb');

  // ---------- asphalt, kerbed sidewalks, paint ----------
  const asph = new GB(); asph.uvs = 1; const grime = new GB();
  let tintSeed = 7; const tint = () => { tintSeed = (tintSeed * 16807) % 2147483647; const v = 0.9 + (tintSeed / 2147483647) * 0.14; asph.col = [v, v, v * 1.01]; };
  const paint = new GB(); paint.uvs = 1;
  const walk = new GB(), brick = new GB(), kerbTop = new GB(), kerbFace = new GB(), fill = new GB();
  const struct = new GB(), stone = new GB(), timber = new GB(), gravel = new GB(), lawn = new GB(), tile = new GB(), railing = new GB();
  const WHITE = '#ecebe4', YELLOW = '#e3b53c', GREEN = '#4b7d5a';
  const right = (e: RoadEdge, s: number) => { const a = net.at(e, s); return { x: a.x, y: a.y, z: a.z, rx: -a.dz, rz: a.dx, dx: a.dx, dz: a.dz }; };
  /** Ribbon along an edge between along-distances s0..s1 and laterals l0..l1 (l to the right of a→b), facing up. */
  const ribbon = (gb: GB, e: RoadEdge, s0: number, s1: number, l0: number, l1: number, dy = 0, step = 3, uv?: (s: number, l: number) => [number, number]) => {
    if (s1 - s0 < 0.01) return;
    const n = Math.max(1, Math.ceil((s1 - s0) / step));
    for (let k = 0; k < n; k++) {
      const sa = s0 + (s1 - s0) * k / n, sb = s0 + (s1 - s0) * (k + 1) / n, A = right(e, sa), B = right(e, sb);
      const pa0: V3 = [A.x + A.rx * l0, A.y + dy, A.z + A.rz * l0], pa1: V3 = [A.x + A.rx * l1, A.y + dy, A.z + A.rz * l1];
      const pb1: V3 = [B.x + B.rx * l1, B.y + dy, B.z + B.rz * l1], pb0: V3 = [B.x + B.rx * l0, B.y + dy, B.z + B.rz * l0];
      gb.quad(pa0, pa1, pb1, pb0, uv ? [...uv(sa, l0), ...uv(sa, l1), ...uv(sb, l1), ...uv(sb, l0)] : undefined);
    }
  };
  /** Vertical wall along an edge at lateral l, from y(s)+y0 to y(s)+y1 (or absolute heights), facing side `face` (+1 right). */
  const wallAlong = (gb: GB, e: RoadEdge, s0: number, s1: number, l: number, y0: (s: number, y: number) => number, y1: (s: number, y: number) => number, face: number, step = 3) => {
    const n = Math.max(1, Math.ceil((s1 - s0) / step));
    for (let k = 0; k < n; k++) {
      const sa = s0 + (s1 - s0) * k / n, sb = s0 + (s1 - s0) * (k + 1) / n, A = right(e, sa), B = right(e, sb);
      const a0: V3 = [A.x + A.rx * l, y0(sa, A.y), A.z + A.rz * l], a1: V3 = [A.x + A.rx * l, y1(sa, A.y), A.z + A.rz * l];
      const b0: V3 = [B.x + B.rx * l, y0(sb, B.y), B.z + B.rz * l], b1: V3 = [B.x + B.rx * l, y1(sb, B.y), B.z + B.rz * l];
      if (face > 0) gb.quad(a0, b0, b1, a1); else gb.quad(b0, a0, a1, b1);
    }
  };
  const paintLine = (e: RoadEdge, s0: number, s1: number, l: number, w: number, col: string, dash = 0, gap = 0, dy = 0.012) => {
    paint.color(col);
    if (!dash) { ribbon(paint, e, s0, s1, l - w / 2, l + w / 2, dy, 6); return; }
    for (let s = s0; s < s1; s += dash + gap) ribbon(paint, e, s, Math.min(s1, s + dash), l - w / 2, l + w / 2, dy, 6);
  };
  const nodeOf = (id: string) => net.node.get(id)!;
  const hasXwalk = (n: RoadNode) => n.box && n.kind === 'junction' && n.arms.length >= 3;

  // grade streets
  for (const e of net.edges) {
    if (e.struct !== 'grade' && e.struct !== 'bridge') continue;
    const A = nodeOf(e.a), B = nodeOf(e.b), s0 = A.box ? R / 2 : 0, s1 = e.len - (B.box ? R / 2 : 0);
    if (e.struct === 'bridge') {
      // carriageway ±6, raised sidewalks to ±8.6 (the stone bridge itself is built further down)
      ribbon(asph, e, s0, s1, -6, 6, 0, 3);
      for (const sg of [-1, 1]) { ribbon(walk, e, s0, s1, sg > 0 ? 6.3 : -8.7, sg > 0 ? 8.7 : -6.3, KERB, 3); ribbon(kerbTop, e, s0, s1, sg > 0 ? 6 : -6.3, sg > 0 ? 6.3 : -6, KERB, 3); wallAlong(kerbFace, e, s0, s1, sg * 6, (_s, y) => y - 0.02, (_s, y) => y + KERB, -sg); }
      paintLine(e, s0, s1, -0.12, 0.1, YELLOW); paintLine(e, s0, s1, 0.12, 0.1, YELLOW); paintLine(e, s0, s1, -5.5, 0.15, WHITE); paintLine(e, s0, s1, 5.5, 0.15, WHITE);
      continue;
    }
    tint(); ribbon(asph, e, s0, s1, -R / 2, R / 2, 0, 200);
    for (const lp of e.lanePos) for (const sg of [-1, 1]) ribbon(grime, e, s0, s1, sg * lp - 0.7, sg * lp + 0.7, 0.006, 200, (s, l) => [(l - (sg * lp - 0.7)) / 1.4, s / 7]);
    const ta = hasXwalk(A) ? 13.9 : A.kind === 'circle' ? A.trim : s0, tb = e.len - (hasXwalk(B) ? 13.9 : B.kind === 'circle' ? B.trim : R / 2);
    // centre line or median edges
    if (e.median > 0) { for (const sg of [-1, 1]) paintLine(e, ta, tb, sg * (e.median + 0.2), 0.12, YELLOW); }
    else { paintLine(e, ta, tb, -0.12, 0.1, YELLOW); paintLine(e, ta, tb, 0.12, 0.1, YELLOW); }
    for (const sg of [-1, 1]) {
      if (e.cls === 'avenue') { paintLine(e, ta, tb, sg * 3.45, 0.12, WHITE, 3, 9); paintLine(e, ta, tb, sg * 6.75, 0.12, WHITE); }
      else if (e.cls === 'parkway') { paintLine(e, ta, tb, sg * 4.8, 0.12, WHITE, 3, 9); paintLine(e, ta, tb, sg * 8.3, 0.15, WHITE); }
      else if (e.median > 0) { paintLine(e, ta, tb, sg * 5.6, 0.12, WHITE); }
      else {
        // buffered bike lane: travel 0..3.6, bike 3.6..5.4 (green on even streets), buffer hatch to 6.6, parking to the kerb
        paintLine(e, ta, tb, sg * 3.6, 0.15, WHITE); paintLine(e, ta, tb, sg * 5.4, 0.12, WHITE); paintLine(e, ta, tb, sg * 6.6, 0.12, WHITE);
        if (((e.grid?.[0] || 0) * 2 + (e.grid?.[1] || 0)) % 3 === 0) { paint.color(GREEN); ribbon(paint, e, ta, tb, sg > 0 ? 3.68 : -5.32, sg > 0 ? 5.32 : -3.68, 0.011, 8); }
        paint.color(WHITE);
        for (let s = ta + 2; s < tb - 1; s += 4) { const a = right(e, s), b = right(e, s + 1.4); paint.quad(...(sg > 0
          ? [[a.x + a.rx * 5.45, 0.012, a.z + a.rz * 5.45], [a.x + a.rx * 5.75, 0.012, a.z + a.rz * 5.75], [b.x + b.rx * 6.55, 0.012, b.z + b.rz * 6.55], [b.x + b.rx * 6.25, 0.012, b.z + b.rz * 6.25]]
          : [[b.x - b.rx * 6.25, 0.012, b.z - b.rz * 6.25], [b.x - b.rx * 6.55, 0.012, b.z - b.rz * 6.55], [a.x - a.rx * 5.75, 0.012, a.z - a.rz * 5.75], [a.x - a.rx * 5.45, 0.012, a.z - a.rz * 5.45]]) as [V3, V3, V3, V3]); }
      }
      // parking stall ticks
      const pk = e.cls === 'avenue' ? 6.75 : e.cls === 'local' ? 6.6 : 0;
      if (pk) for (let s = ta + 5; s < tb - 3; s += 6.5) paintLine(e, s, s + 0.12, sg * (pk + 0.35), 0.7, WHITE);
    }
    // stop bars and crosswalks
    for (const [n, atEnd] of [[A, false], [B, true]] as [RoadNode, boolean][]) {
      if (!hasXwalk(n)) continue;
      const sx = (d: number) => atEnd ? e.len - d : d, sg = atEnd ? 1 : -1;   // traffic arriving at B drives on the right (+l)
      const edgeL = e.cls === 'avenue' ? 6.75 : e.cls === 'parkway' ? 8.3 : e.median > 0 ? 5.6 : 3.6;
      if (n.control !== 'none') { const a = Math.min(sx(13.5), sx(13.95)), b = Math.max(sx(13.5), sx(13.95)); paint.color(WHITE); ribbon(paint, e, a, b, sg > 0 ? Math.max(0.25, e.median + 0.1) : -edgeL, sg > 0 ? edgeL : -Math.max(0.25, e.median + 0.1), 0.013, 6); }
      const c0 = Math.min(sx(9.7), sx(12.7)), c1 = Math.max(sx(9.7), sx(12.7));
      paint.color(WHITE); for (let l = -8.1; l <= 8.2; l += 1.2) ribbon(paint, e, c0, c1, l - 0.3, l + 0.3, 0.013, 6);
    }
  }
  // junction boxes and roundabouts
  for (const n of net.nodes) {
    if (!n.box || !n.arms.length) continue;
    if (n.kind === 'circle') {
      const c = net.circles.find(q => q.node === n)!, N = 56;
      for (let k = 0; k < N; k++) { const a0 = k / N * Math.PI * 2, a1 = (k + 1) / N * Math.PI * 2, r = c.r + 0.5; asph.quad([n.x, 0, n.z], [n.x + Math.cos(a1) * r, 0, n.z + Math.sin(a1) * r], [n.x + Math.cos(a0) * r, 0, n.z + Math.sin(a0) * r], [n.x, 0, n.z]); }
      continue;
    }
    tint(); asph.quad([n.x - 9, 0, n.z + 9], [n.x + 9, 0, n.z + 9], [n.x + 9, 0, n.z - 9], [n.x - 9, 0, n.z - 9]);
  }
  // kerbed blocks: granite kerb, brick furniture strip, concrete walk; fills are paved right across
  for (const b of net.blocks) {
    // asphalt under the rounded kerb corners (the road strips stop at the block edge)
    for (const [cx, cz, sx, sz] of [[b.x0, b.z0, 1, 1], [b.x1, b.z0, -1, 1], [b.x1, b.z1, -1, -1], [b.x0, b.z1, 1, -1]]) {
      const a0: V3 = [cx, 0, cz], a1: V3 = [cx + sx * 3.2, 0, cz], a2: V3 = [cx + sx * 3.2, 0, cz + sz * 3.2], a3: V3 = [cx, 0, cz + sz * 3.2];
      if (sx * sz > 0) asph.quad(a0, a3, a2, a1); else asph.quad(a0, a1, a2, a3);
    }
    const o0 = outline(b, 0), o1 = outline(b, 0.3), o2 = outline(b, 1.9), o4 = outline(b, SIDEWALK);
    skirt(kerbFace, o0, -0.05, KERB);
    flat(kerbTop, o0, [o1], KERB);
    if (b.kind === 'fill') { flat(fill, o1, [], KERB); continue; }
    if (b.kind === 'mall') { flat(walk, o1, [o4], KERB); continue; }
    flat(brick, o1, [o2], KERB); flat(walk, o2, [o4], KERB);
  }

  // ---------- countryside around the map, with holes for the river and the sea ----------
  {
    const g = new GB(), FAR = 1600, xs = new Set([-FAR, 0, W, W + FAR]), zs = new Set([-FAR, 0, H, H + FAR]);
    if (net.riverX) { xs.add(net.riverX[0]); xs.add(net.riverX[1]); }
    for (const r of net.waterRects) { xs.add(Math.max(-FAR, Math.min(W + FAR, r[0]))); xs.add(Math.max(-FAR, Math.min(W + FAR, r[2]))); zs.add(Math.max(-FAR, Math.min(H + FAR, r[1]))); zs.add(Math.max(-FAR, Math.min(H + FAR, r[3]))); }
    const X = [...xs].sort((a, b) => a - b), Z = [...zs].sort((a, b) => a - b);
    for (let a = 0; a + 1 < X.length; a++) for (let b = 0; b + 1 < Z.length; b++) {
      const x0 = X[a], x1 = X[a + 1], z0 = Z[b], z1 = Z[b + 1], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (x1 - x0 < 0.01 || z1 - z0 < 0.01 || (cx > 0 && cx < W && cz > 0 && cz < H)) continue;
      if (net.isWater(cx, cz) || (net.riverX && cx > net.riverX[0] && cx < net.riverX[1])) continue;
      g.quad([x0, -0.02, z1], [x1, -0.02, z1], [x1, -0.02, z0], [x0, -0.02, z0]);
    }
    const lt = texLawn(); lt.repeat.set(1 / 30, 1 / 30);
    const m = new THREE.Mesh(g.build(), new THREE.MeshStandardMaterial({ map: lt, color: '#a9b89a', roughness: 1 })); m.receiveShadow = true; add(m);
  }
  // ---------- river: water, banks, riverwalk ----------
  {
    const wg = new GB(); wg.uvs = 1;
    const rx = net.riverX || undefined;
    for (const r of net.waterRects) wg.quad([r[0], WY, r[3]], [r[2], WY, r[3]], [r[2], WY, r[1]], [r[0], WY, r[1]]);
    if (rx) wg.quad([rx[0], WY, H + 1600], [rx[1], WY, H + 1600], [rx[1], WY, -1600], [rx[0], WY, -1600]);
    if (!wg.empty) { const w = new THREE.Mesh(wg.build(), mWater); w.receiveShadow = true; add(w); }
    // bed under the water so the banks don't float
    const bed = new GB(); for (const r of net.waterRects) bed.quad([r[0], WY - 2, r[3]], [r[2], WY - 2, r[3]], [r[2], WY - 2, r[1]], [r[0], WY - 2, r[1]]);
    if (!bed.empty) add(new THREE.Mesh(bed.build(), new THREE.MeshStandardMaterial({ color: '#2a3530', roughness: 1 })));
    // stone seawalls wherever land meets water
    const isW = (x: number, z: number) => net.isWater(x, z) || (rx ? x > rx[0] && x < rx[1] : false);
    for (const r of net.waterRects) {
      const sides: [number, number, number, number, number, number][] = [[r[0], r[1], r[0], r[3], -1, 0], [r[2], r[1], r[2], r[3], 1, 0], [r[0], r[1], r[2], r[1], 0, -1], [r[0], r[3], r[2], r[3], 0, 1]];
      for (const [x0, z0, x1, z1, nx, nz] of sides) {
        const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 6);
        for (let k = 0; k < n; k++) {
          const ax = x0 + (x1 - x0) * k / n, az = z0 + (z1 - z0) * k / n, bx = x0 + (x1 - x0) * (k + 1) / n, bz = z0 + (z1 - z0) * (k + 1) / n;
          const mx = (ax + bx) / 2 + nx * 1.5, mz = (az + bz) / 2 + nz * 1.5;
          if (isW(mx, mz) || mx < -1 || mz < -1 || mx > W + 1 || mz > H + 1) continue;
          stone.quad([ax, WY - 1, az], [bx, WY - 1, bz], [bx, KERB, bz], [ax, KERB, az]);
        }
      }
    }
    if (rx) for (const x of rx) stone.quad([x, WY - 1, -1600], [x, WY - 1, H + 1600], [x, KERB, H + 1600], [x, KERB, -1600]);
    // the riverwalk (east bank boardwalk on piles) and a narrow walk on the west bank, both with railings
    if (plan.riverwalk && rx) {
      const segs: [number, number][] = []; let z = 0; const brs = plan.bridges.map(b => b.row * P).sort((a, b) => a - b);
      for (const bz of brs) { segs.push([z, bz]); z = bz + R; } segs.push([z, H]);
      const walks: [number, number][] = [[rx[1] - plan.riverwalk.width, rx[1]], [rx[0], rx[0] + 2.5]];
      for (const [x0, x1] of walks) for (const [z0, z1] of segs) {
        timber.quad([x0, KERB, z1], [x1, KERB, z1], [x1, KERB, z0], [x0, KERB, z0]);
        struct.box((x0 + x1) / 2, KERB - 0.25, (z0 + z1) / 2, x1 - x0, 0.4, z1 - z0);
        const xr = x0 < (rx[0] + rx[1]) / 2 ? x1 - 0.1 : x0 + 0.1;
        railing.box(xr, KERB + 1.05, (z0 + z1) / 2, 0.06, 0.06, z1 - z0); railing.box(xr, KERB + 0.5, (z0 + z1) / 2, 0.03, 0.03, z1 - z0);
        for (let zz = z0 + 1; zz < z1; zz += 2.4) railing.box(xr, KERB + 0.53, zz, 0.05, 1.05, 0.05);
        if (x1 - x0 > 4) for (let zz = z0 + 3; zz < z1; zz += 6) for (const xx of [x0 + 0.6, x1 - 0.6]) struct.geo(new THREE.CylinderGeometry(0.25, 0.25, KERB - WY + 1, 8), M4(xx, (KERB + WY - 1) / 2, zz));
      }
    }
  }

  // ---------- bridges: stone arches with balustrades ----------
  const balusters: Item[] = [];
  for (const e of net.edges) if (e.struct === 'bridge') {
    const z = e.pts[0][2], xA = e.pts[0][0] + R / 2, xB = e.pts[e.pts.length - 1][0] - R / 2, spanEnd = plan.riverwalk ? xB - plan.riverwalk.width : xB;
    const yDeck = (x: number) => net.at(e, x - e.pts[0][0]).y;
    const nA = 3, sw = (spanEnd - xA) / nA, spring = WY + 0.6;
    for (const sg of [-1, 1]) {
      const zf = z + sg * 9;
      // spandrel face with three segmental arches
      const shape = new THREE.Shape(); shape.moveTo(xA, WY - 1.2); shape.lineTo(xB, WY - 1.2);
      for (let x = xB; x >= xA - 0.01; x -= 2) shape.lineTo(x, yDeck(x) - 0.05);
      shape.lineTo(xA, WY - 1.2);
      for (let k = 0; k < nA; k++) {
        const a = xA + k * sw + 1.6, b = xA + (k + 1) * sw - 1.6, crown = yDeck((a + b) / 2) - 1.0, hole = new THREE.Path();
        hole.moveTo(a, WY - 0.8); for (let q = 0; q <= 16; q++) { const t = q / 16, x = a + (b - a) * t; hole.lineTo(x, spring + (crown - spring) * Math.sin(Math.PI * t)); } hole.lineTo(b, WY - 0.8);
        shape.holes.push(hole);
        // barrel vault under the arch
        for (let q = 0; q < 16; q++) {
          const t0 = q / 16, t1 = (q + 1) / 16, x0 = a + (b - a) * t0, x1 = a + (b - a) * t1, y0 = spring + (crown - spring) * Math.sin(Math.PI * t0), y1 = spring + (crown - spring) * Math.sin(Math.PI * t1);
          if (sg > 0) stone.quad([x0, y0, z - 9], [x1, y1, z - 9], [x1, y1, z + 9], [x0, y0, z + 9]);
        }
        if (sg > 0) { stone.quad([a, WY - 0.5, z - 9], [a, spring, z - 9], [a, spring, z + 9], [a, WY - 0.5, z + 9]); stone.quad([b, spring, z - 9], [b, WY - 0.5, z - 9], [b, WY - 0.5, z + 9], [b, spring, z + 9]); }
      }
      const sg2 = new THREE.ShapeGeometry(shape, 6); const pos = sg2.attributes.position, uv = sg2.attributes.uv;
      for (let k = 0; k < pos.count; k++) { const x = pos.getX(k), y = pos.getY(k); pos.setXYZ(k, x, y, zf); uv.setXY(k, x / 4, y / 4); }
      sg2.computeVertexNormals(); stone.geo(sg2, new THREE.Matrix4());
      // cutwaters at the piers
      for (let k = 1; k < nA; k++) { const px = xA + k * sw; if (sg > 0) { stone.box(px, (WY - 0.5 + spring + 1.2) / 2, z, 3.4, spring + 1.2 - WY + 0.5, 18.4); stone.geo(new THREE.CylinderGeometry(1.7, 1.7, spring + 1.2 - WY + 0.5, 3), M4(px, (WY - 0.5 + spring + 1.2) / 2, z - 9.2, Math.PI / 2)); stone.geo(new THREE.CylinderGeometry(1.7, 1.7, spring + 1.2 - WY + 0.5, 3), M4(px, (WY - 0.5 + spring + 1.2) / 2, z + 9.2, -Math.PI / 2)); } }
      // balustrade: base, rail, balusters, and lamp plinths on the pier lines
      for (let x = xA; x < xB - 0.01; x += 3) {
        const x1 = Math.min(xB, x + 3), y0 = yDeck(x) + KERB, y1 = yDeck(x1) + KERB, zz = z + sg * 8.8;
        stone.quad([x, y0, zz - sg * 0.2], [x1, y1, zz - sg * 0.2], [x1, y1 + 0.25, zz - sg * 0.2], [x, y0 + 0.25, zz - sg * 0.2]);
        stone.quad([x, y0 + 0.95, zz - 0.22], [x1, y1 + 0.95, zz - 0.22], [x1, y1 + 0.95, zz + 0.22], [x, y0 + 0.95, zz + 0.22]);
        stone.quad([x, y0 + 0.95, zz - sg * 0.22], [x1, y1 + 0.95, zz - sg * 0.22], [x1, y1 + 1.1, zz - sg * 0.22], [x, y0 + 1.1, zz - sg * 0.22]);
        stone.quad([x, y0 + 1.1, zz - 0.22], [x1, y1 + 1.1, zz - 0.22], [x1, y1 + 1.1, zz + 0.22], [x, y0 + 1.1, zz + 0.22]);
        for (let q = 0.2; q < 3; q += 0.32) balusters.push({ x: x + q, y: yDeck(x + q) + KERB + 0.25, z: zz, yaw: 0 });
      }
    }
  }
  const balMesh = balusters.length ? instanced(root, new THREE.LatheGeometry([[0.08, 0], [0.1, 0.3], [0.05, 0.55], [0.07, 0.65], [0, 0.7]].map(([r, y]) => new THREE.Vector2(r, y)), 6), mStone, balusters, false, 320) : null; void balMesh;

  // ---------- street furniture ----------
  const it: Record<string, Item[]> = { acorn: [], cobra: [], signalPole: [], mast: [], head: [], stopPost: [], stopFace: [], yieldPost: [], yieldFace: [], hydrant: [], bench: [], bin: [], newsbox: [], bollard: [], shelter: [], busPost: [], pit: [], tree: [], pool: [], fwLight: [] };
  const heads: { node: string; edge: string; x: number; y: number; z: number; yaw: number }[] = [];
  const names: string[] = []; const nameIdx = (s: string) => { let k = names.indexOf(s); if (k < 0) { names.push(s); k = names.length - 1; } return k; };
  const blades: { x: number; y: number; z: number; yaw: number; name: number }[] = [];
  const ob = (x: number, z: number, r: number, y1 = 4) => net.addObstacle(x - r, z - r, x + r, z + r, -1, y1);
  const okWalk = (x: number, z: number) => { const g = net.groundAt(x, z); return !!g && (g.kind === 'sidewalk' || g.kind === 'mega' || g.kind === 'mall'); };
  const kindAt = (x: number, z: number) => net.groundAt(x, z)?.kind;
  const bare = (x: number, z: number) => net.blocks.some(b => b.bare && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
  // along each grade street: lamps, trees, hydrants, bins, benches, shelters, news boxes, bollards
  let rr = 99; const rn = () => ((rr = (rr * 16807) % 2147483647) / 2147483647);
  for (const e of net.edges) {
    if (e.struct !== 'grade' || e.len < 40) continue;
    const downtown = e.pts[0][0] > 450, avenue = e.cls === 'avenue' || e.cls === 'parkway';
    for (const sg of [-1, 1]) {
      const used: [number, number][] = [];
      const free = (s: number, w: number) => !used.some(([a, b]) => s + w > a && s - w < b);
      const take = (s: number, w: number) => used.push([s - w, s + w]);
      const spot = (s: number, d: number) => { const a = right(e, s), l = sg * (R / 2 + d); return { x: a.x + a.rx * l, z: a.z + a.rz * l, inx: -sg * a.rx, inz: -sg * a.rz, dx: a.dx, dz: a.dz }; };
      const can = (s: number, d: number) => { const p = spot(s, d); return okWalk(p.x, p.z) && !bare(p.x, p.z); };
      const s0 = 14.5, s1 = e.len - 14.5;
      const mall = kindAt(spot(e.len / 2, 2).x, spot(e.len / 2, 2).z) === 'mall';
      // lamps
      const sp = avenue ? 30 : 20, nL = Math.max(1, Math.round((s1 - s0 - 4) / sp)), off = sg > 0 ? 0 : sp / 2;
      for (let k = 0; k <= nL; k++) {
        const s = s0 + 2 + (s1 - s0 - 4) * k / nL + (avenue ? 0 : off * (k < nL ? 1 : 0)); if (s > s1 || !can(s, 0.7) || !free(s, 1)) continue;
        const p = spot(s, 0.7); take(s, 1.5);
        (avenue ? it.cobra : it.acorn).push({ x: p.x, y: KERB, z: p.z, yaw: yawOf(p.inx, p.inz) }); ob(p.x, p.z, 0.25);
        const q = avenue ? spot(s, -2.0) : spot(s, 0.7); it.pool.push({ x: q.x, y: 0.2, z: q.z, yaw: 0, s: avenue ? 1.25 : 0.85 });
      }
      // bus shelter on avenues, every other block on the right side
      if (avenue && sg > 0 && ((e.grid?.[0] || 0) + (e.grid?.[1] || 0)) % 2 === 0 && !mall) {
        const s = e.len * 0.62; if (can(s, 1.4) && free(s, 3)) { const p = spot(s, 1.5); take(s, 3); it.shelter.push({ x: p.x, y: KERB, z: p.z, yaw: yawOf(-p.inx, -p.inz) }); net.addObstacle(p.x - 1.1, p.z - 2.1, p.x + 1.1, p.z + 2.1, -1, 3); const q = spot(s + 3.4, 0.5); it.busPost.push({ x: q.x, y: KERB, z: q.z, yaw: yawOf(q.dx, q.dz) }); }
      }
      // hydrant near one corner, a bin near the other
      if (!mall && rn() < 0.75) { const s = sg > 0 ? s0 + 1.5 : s1 - 1.5; if (can(s, 0.7) && free(s, 0.6)) { const p = spot(s, 0.7); take(s, 0.8); it.hydrant.push({ x: p.x, y: KERB, z: p.z, yaw: yawOf(-p.inx, -p.inz) }); ob(p.x, p.z, 0.25, 1); } }
      { const s = sg > 0 ? s1 - 1.0 : s0 + 1.0; if (can(s, 0.8) && free(s, 0.5)) { const p = spot(s, 0.8); take(s, 0.7); it.bin.push({ x: p.x, y: KERB, z: p.z, yaw: rn() * 6 }); ob(p.x, p.z, 0.3, 1.2); } }
      // news boxes near a downtown corner
      if (downtown && !mall && rn() < 0.55) { const s = sg > 0 ? s1 - 3.5 : s0 + 3.5, cols = ['#2a5d9c', '#c0392b', '#f0c419', '#e8e8e2', '#2f7d4f']; for (let q = 0; q < 3; q++) { const ss = s + (sg > 0 ? -q : q) * 0.55; if (!can(ss, 0.8) || !free(ss, 0.3)) break; const p = spot(ss, 0.8); take(ss, 0.3); it.newsbox.push({ x: p.x, y: KERB, z: p.z, yaw: yawOf(p.inx, p.inz), c: cols[(q + (e.grid?.[0] || 0)) % cols.length] }); ob(p.x, p.z, 0.3, 1.2); } }
      // benches mid-block on avenues, by parks and along the Mall
      if ((avenue || mall || rn() < 0.25)) { const s = e.len / 2 + (sg > 0 ? 4 : -4); if (can(s, 1.3) && free(s, 1.1)) { const p = spot(s, 1.3); take(s, 1.2); it.bench.push({ x: p.x, y: KERB, z: p.z, yaw: yawOf(-p.inx, -p.inz) }); } }
      // street trees in tree pits, between everything else
      for (let s = s0 + 3; s < s1 - 2; s += mall ? 7 : 8) {
        if (!can(s, 1.4) || !free(s, 1.4)) continue; const p = spot(s, 1.4); take(s, 0.9);
        it.pit.push({ x: p.x, y: KERB, z: p.z, yaw: 0 }); it.tree.push({ x: p.x, y: KERB, z: p.z, yaw: rn() * 6.28, s: (mall ? 1.15 : 0.9) + rn() * 0.25, c: `hsl(${88 + rn() * 30},${35 + rn() * 15}%,${62 + rn() * 18}%)` }); ob(p.x, p.z, 0.3, 4);
      }
      if (mall) for (let s = s0; s < s1; s += 3.2) { if (!free(s, 0.2)) continue; const p = spot(s, 0.45); if (okWalk(p.x, p.z)) it.bollard.push({ x: p.x, y: KERB, z: p.z, yaw: 0 }); }
    }
  }
  // corners: signals (far-side mast arms), stop signs, yield signs, street-name blades
  for (const n of net.nodes) {
    if (!n.box || n.arms.length < 2) continue;
    for (const a of n.arms) {
      const ux = a.ux, uz = a.uz, rx = uz, rz = -ux; // right of traffic arriving along this arm
      const e = a.edge, lanes = e.lanePos, lw = e.lanePos[e.lanePos.length - 1];
      if (n.control === 'signal') {
        // far-right corner for this approach
        const cx = n.x - ux * 9 + rx * 9, cz = n.z - uz * 9 + rz * 9, px = cx - ux * 1.4 + rx * 1.4, pz = cz - uz * 1.4 + rz * 1.4;
        if (!okWalk(px, pz)) continue;
        it.signalPole.push({ x: px, y: KERB, z: pz, yaw: yawOf(ux, uz) }); ob(px, pz, 0.3, 6);
        const reach = 9 + 1.4 - (lanes[0] - 0.5) + 0.6; // pole to the innermost lane head
        it.mast.push({ x: px, y: KERB + 6.3, z: pz, yaw: yawOf(-rx, -rz), sx: reach });
        for (const lp of lanes) { const hx = n.x - ux * 10.4 + rx * lp, hz = n.z - uz * 10.4 + rz * lp; heads.push({ node: n.id, edge: e.id, x: hx, y: KERB + 5.55, z: hz, yaw: yawOf(ux, uz) }); }
        heads.push({ node: n.id, edge: e.id, x: px + ux * 0.25, y: KERB + 3.2, z: pz + uz * 0.25, yaw: yawOf(ux, uz) });
        blades.push({ x: px, y: KERB + 7.55, z: pz, yaw: yawOf(ux, uz) + Math.PI / 2, name: nameIdx(e.name) });
        const cross = n.arms.find(b => Math.abs(b.ux * ux + b.uz * uz) < 0.5); if (cross) blades.push({ x: px, y: KERB + 7.8, z: pz, yaw: yawOf(ux, uz), name: nameIdx(cross.edge.name) });
        void lw;
      } else if (n.control === 'stop') {
        const px = n.x + ux * 13.6 + rx * 9.7, pz = n.z + uz * 13.6 + rz * 9.7;
        if (!okWalk(px, pz)) continue;
        it.stopPost.push({ x: px, y: KERB, z: pz, yaw: yawOf(ux, uz) }); it.stopFace.push({ x: px, y: KERB, z: pz, yaw: yawOf(ux, uz) }); ob(px, pz, 0.15, 3);
        blades.push({ x: px, y: KERB + 2.75, z: pz, yaw: yawOf(ux, uz) + Math.PI / 2, name: nameIdx(e.name) });
        const cross = n.arms.find(b => Math.abs(b.ux * ux + b.uz * uz) < 0.5); if (cross) blades.push({ x: px, y: KERB + 2.95, z: pz, yaw: yawOf(ux, uz), name: nameIdx(cross.edge.name) });
      } else if (n.kind === 'circle') {
        const c = net.circles.find(q => q.node === n)!, d = c.r + 3.5, px = n.x + ux * d + rx * 9.7, pz = n.z + uz * d + rz * 9.7;
        if (okWalk(px, pz)) { it.yieldPost.push({ x: px, y: KERB, z: pz, yaw: yawOf(ux, uz) }); it.yieldFace.push({ x: px, y: KERB, z: pz, yaw: yawOf(ux, uz) }); ob(px, pz, 0.15, 3); }
        // yield teeth across the entry lanes
        const e2 = a.edge, atEnd = a.end === 'b', ss = atEnd ? e2.len - (c.r + 1.2) : c.r + 1.2, sgn = atEnd ? 1 : -1;
        paint.color(WHITE); for (let l = 0.6; l < 8; l += 1.0) { const p = right(e2, ss), q = right(e2, ss + (atEnd ? 0.9 : -0.9)), L = sgn * l; paint.quad([p.x + p.rx * (L - 0.35), 0.013, p.z + p.rz * (L - 0.35)], [p.x + p.rx * (L + 0.35), 0.013, p.z + p.rz * (L + 0.35)], [q.x + q.rx * L, 0.013, q.z + q.rz * L], [q.x + q.rx * L, 0.013, q.z + q.rz * L]); }
      }
    }
  }

  // ---------- freeway viaduct ----------
  const fw = plan.freeway;
  if (fw) {
    const z = fw.row * P + R / 2, y = fw.y, hw = fw.width / 2, X0 = -420, X1 = W + 420;
    const fe: RoadEdge = { id: 'fwvis', a: '', b: '', pts: [[X0, y, z], [X1, y, z]], lanes: 3, width: fw.width, cls: 'freeway', struct: 'viaduct', name: fw.name, lanePos: [], median: 0.6, speed: 0, len: X1 - X0, cum: [0, X1 - X0] };
    ribbon(asph, fe, 0, fe.len, -hw + 0.6, hw - 0.6, 0, 200);
    // deck slab edges and girders
    struct.box((X0 + X1) / 2, y - 0.25, z - hw + 0.3, X1 - X0, 0.5, 0.6); struct.box((X0 + X1) / 2, y - 0.25, z + hw - 0.3, X1 - X0, 0.5, 0.6);
    struct.quad([X0, y - 0.5, z + hw], [X1, y - 0.5, z + hw], [X1, y - 0.5, z - hw], [X0, y - 0.5, z - hw]);
    for (const gz of [-8.5, 0, 8.5]) { struct.box((X0 + X1) / 2, y - 1.2, z + gz, X1 - X0, 1.4, 2.2); }
    // jersey barriers: both edges and the median
    const prof: [number, number][] = [[-0.3, 0], [-0.3, 0.08], [-0.13, 0.33], [-0.09, 0.82], [0.09, 0.82], [0.13, 0.33], [0.3, 0.08], [0.3, 0]];
    for (const bz of [z - hw + 0.35, z, z + hw - 0.35]) for (let k = 0; k + 1 < prof.length; k++) struct.quad([X0, y + prof[k][1], bz + prof[k][0]], [X1, y + prof[k][1], bz + prof[k][0]], [X1, y + prof[k + 1][1], bz + prof[k + 1][0]], [X0, y + prof[k + 1][1], bz + prof[k + 1][0]]);
    // lane paint
    paint.color(YELLOW); for (const sg of [-1, 1]) ribbon(paint, fe, 0, fe.len, sg * 1.0 - 0.08, sg * 1.0 + 0.08, 0.012, 200);
    paint.color(WHITE); for (const sg of [-1, 1]) { ribbon(paint, fe, 0, fe.len, sg * 11.8 - 0.08, sg * 11.8 + 0.08, 0.012, 200); for (const l of [4.5, 8.1]) for (let s = 0; s < fe.len; s += 12) ribbon(paint, fe, s, s + 3, sg * l - 0.075, sg * l + 0.075, 0.012, 6); }
    // hammerhead piers (in the median of the street below, in the river where it crosses)
    for (const px of fwPierXs(W, P, R)) {
      if (px < X0 + 10 || px > X1 - 10) continue;
      const wet = net.isWater(px, z) || (!!net.riverX && px > net.riverX[0] && px < net.riverX[1]), base = wet ? WY - 0.5 : 0;
      struct.geo(new THREE.CylinderGeometry(0.95, 1.05, 5.2 - base, 14), M4(px, (5.2 + base) / 2, z));
      struct.box(px, 5.55, z, 2.2, 0.7, 2.6); struct.box(px, 5.85, z, 2.4, 0.5, hw * 1.6);
      if (wet) struct.box(px, WY + 0.2, z, 4, 1.2, 6);
    }
    // median lights
    for (let x = X0 + 20; x < X1; x += 45) { it.fwLight.push({ x, y: y + 0.82, z, yaw: Math.PI / 2 }); it.pool.push({ x, y: y + 0.03, z: z - 6, yaw: 0, s: 1.3 }); it.pool.push({ x, y: y + 0.03, z: z + 6, yaw: 0, s: 1.3 }); }
  }
  // raised medians (parkway: grass and trees; under the freeway: paved)
  for (const e of net.edges) {
    if (e.struct !== 'grade' || e.median <= 0) continue;
    const s0 = 13.5, s1 = e.len - 13.5, m = e.median, under = fw && e.grid && e.grid[2] === 'h' && e.grid[1] === fw.row;
    ribbon(kerbTop, e, s0, s1, -m, -m + 0.3, KERB, 30); ribbon(kerbTop, e, s0, s1, m - 0.3, m, KERB, 30);
    ribbon(under ? walk : lawn, e, s0, s1, -m + 0.3, m - 0.3, KERB + 0.01, 30);
    wallAlong(kerbFace, e, s0, s1, -m, () => -0.02, () => KERB, -1, 30); wallAlong(kerbFace, e, s0, s1, m, () => -0.02, () => KERB, 1, 30);
    for (const s of [s0, s1]) { const p = right(e, s); kerbFace.quad([p.x - p.rx * m, -0.02, p.z - p.rz * m], [p.x + p.rx * m, -0.02, p.z + p.rz * m], [p.x + p.rx * m, KERB, p.z + p.rz * m], [p.x - p.rx * m, KERB, p.z - p.rz * m]); }
    if (!under) for (let s = s0 + 5; s < s1 - 3; s += 10) { const p = right(e, s); it.tree.push({ x: p.x, y: KERB, z: p.z, yaw: rn() * 6, s: 1.0 + rn() * 0.2, c: `hsl(${95 + rn() * 20},40%,${65 + rn() * 15}%)` }); ob(p.x, p.z, 0.3, 4); }
  }

  // ---------- ramps ----------
  for (const e of net.edges) if (e.cls === 'ramp') {
    const fwTop = fw ? fw.row * P + R / 2 + fw.width / 2 : 0, sDeck = fwTop - e.pts[0][2], sEnd = e.len - R / 2, hw = 8;
    ribbon(asph, e, sDeck - 0.5, sEnd, -hw + 0.4, hw - 0.4, 0.0, 2);
    paint.color(YELLOW); for (const sg of [-1, 1]) ribbon(paint, e, sDeck, sEnd - 4, sg * 0.75 - 0.07, sg * 0.75 + 0.07, 0.012, 2);
    paint.color(WHITE); for (const sg of [-1, 1]) ribbon(paint, e, sDeck, sEnd - 4, sg * 6.9 - 0.08, sg * 6.9 + 0.08, 0.012, 2);
    // barriers: outer edges and centre, following the grade; end where the ramp meets the street
    const prof: [number, number][] = [[-0.3, 0], [-0.3, 0.08], [-0.13, 0.33], [-0.09, 0.82], [0.09, 0.82], [0.13, 0.33], [0.3, 0.08], [0.3, 0]];
    const lastS = (() => { for (let s = sDeck; s < e.len; s += 1) if (net.at(e, s).y < 0.3) return s; return sEnd; })();
    for (const bl of [-hw + 0.35, 0, hw - 0.35]) for (let k = 0; k + 1 < prof.length; k++) {
      const n = Math.ceil((lastS - sDeck) / 2);
      for (let q = 0; q < n; q++) {
        const sa = sDeck + (lastS - sDeck) * q / n, sb = sDeck + (lastS - sDeck) * (q + 1) / n, A = right(e, sa), B = right(e, sb);
        const P0 = (p: typeof A, i: number): V3 => [p.x + p.rx * (bl + prof[i][0]), p.y + prof[i][1], p.z + p.rz * (bl + prof[i][0])];
        struct.quad(P0(A, k), P0(B, k), P0(B, k + 1), P0(A, k + 1));
      }
    }
    // deck underside and fascias where elevated, retaining walls where low
    const step = 2;
    for (let s = sDeck; s < lastS; s += step) {
      const A = right(e, s), B = right(e, Math.min(lastS, s + step)); const low = A.y < 4.6;
      for (const sg of [-1, 1]) {
        const l = sg * hw;
        const a0: V3 = [A.x + A.rx * l, low ? -0.05 : A.y - 1.1, A.z + A.rz * l], a1: V3 = [A.x + A.rx * l, A.y + 0.02, A.z + A.rz * l];
        const b0: V3 = [B.x + B.rx * l, low ? -0.05 : B.y - 1.1, B.z + B.rz * l], b1: V3 = [B.x + B.rx * l, B.y + 0.02, B.z + B.rz * l];
        struct.quad(a0, b0, b1, a1);
      }
      if (!low) struct.quad([B.x - B.rx * hw, B.y - 1.1, B.z - B.rz * hw], [B.x + B.rx * hw, B.y - 1.1, B.z + B.rz * hw], [A.x + A.rx * hw, A.y - 1.1, A.z + A.rz * hw], [A.x - A.rx * hw, A.y - 1.1, A.z - A.rz * hw]);
    }
    // piers under the high part, clear of the street the ramp passes over; an abutment where the fill starts
    let abut = -1;
    for (let s = sDeck + 10; s < lastS; s += 1) { const p = net.at(e, s); if (p.y < 4.6) { abut = s; break; } }
    for (let s = sDeck + 12; s < (abut > 0 ? abut - 4 : lastS); s += 22) {
      const p = net.at(e, s); const zz = p.z; if (plan.ramps.some(r => zz > r.overRow * P - 4 && zz < r.overRow * P + R + 4)) continue;
      struct.geo(new THREE.CylinderGeometry(0.8, 0.9, p.y - 1.1, 12), M4(p.x, (p.y - 1.1) / 2, p.z)); struct.box(p.x, p.y - 1.4, p.z, 12, 0.6, 1.6);
      net.addObstacle(p.x - 1, p.z - 1, p.x + 1, p.z + 1, -1, p.y - 2);
    }
    if (abut > 0) { const p = net.at(e, abut); struct.quad([p.x - hw, -0.05, p.z], [p.x + hw, -0.05, p.z], [p.x + hw, p.y, p.z], [p.x - hw, p.y, p.z]); }
  }

  // ---------- tunnel ----------
  for (const e of net.edges) if (e.struct === 'tunnel') {
    const sA = R / 2, sB = e.len - R / 2, hw = 7, cov = e.cover || [0, 0], CL = 5.2;
    ribbon(asph, e, sA, sB, -hw, hw, 0, 2);
    paint.color(YELLOW); ribbon(paint, e, sA + 2, sB - 2, -0.2, -0.1, 0.012, 2); ribbon(paint, e, sA + 2, sB - 2, 0.1, 0.2, 0.012, 2);
    paint.color(WHITE); for (const sg of [-1, 1]) ribbon(paint, e, sA + 2, sB - 2, sg * 5.4 - 0.08, sg * 5.4 + 0.08, 0.012, 2);
    // open trenches: retaining walls up to a parapet; covered part: tiled walls, ceiling and lights
    for (const sg of [-1, 1]) {
      // the walls face the roadway: on the right side (+l) they face left (-1)
      wallAlong(struct, e, sA, cov[0], sg * hw, (_s, y) => y - 0.05, () => KERB + 1.05, -sg, 2);
      wallAlong(struct, e, cov[1], sB, sg * hw, (_s, y) => y - 0.05, () => KERB + 1.05, -sg, 2);
      wallAlong(tile, e, cov[0], cov[1], sg * hw, (_s, y) => y - 0.05, (_s, y) => y + CL, -sg, 2);
      // parapet tops and outer faces above ground
      for (const [a, b] of [[sA, cov[0]], [cov[1], sB]]) { ribbon(struct, e, a, b, sg > 0 ? hw : -hw - 1.0, sg > 0 ? hw + 1.0 : -hw, KERB + 1.05 - 0.0, 3); wallAlong(struct, e, a, b, sg * (hw + 1), () => KERB - 0.05, () => KERB + 1.05, sg, 3); }
    }
    ribbon(struct, e, cov[0], cov[1], -hw - 1, hw + 1, CL + 0.6, 2);   // roof slab top, under the Mall
    // ceiling faces down: draw it flipped
    { const n = Math.ceil((cov[1] - cov[0]) / 2); for (let k = 0; k < n; k++) { const A = right(e, cov[0] + (cov[1] - cov[0]) * k / n), B = right(e, cov[0] + (cov[1] - cov[0]) * (k + 1) / n); tile.quad([B.x - B.rx * hw, B.y + CL, B.z - B.rz * hw], [B.x + B.rx * hw, B.y + CL, B.z + B.rz * hw], [A.x + A.rx * hw, A.y + CL, A.z + A.rz * hw], [A.x - A.rx * hw, A.y + CL, A.z - A.rz * hw]); } }
    // portal headwalls with the name band
    for (const s of cov) { const p = right(e, s), top = KERB + 1.05; struct.quad([p.x - p.rx * (hw + 1), p.y + CL, p.z - p.rz * (hw + 1)], [p.x + p.rx * (hw + 1), p.y + CL, p.z + p.rz * (hw + 1)], [p.x + p.rx * (hw + 1), top + 0.4, p.z + p.rz * (hw + 1)], [p.x - p.rx * (hw + 1), top + 0.4, p.z - p.rz * (hw + 1)]); }
    // lights along both upper corners
    const lt: Item[] = []; for (let s = cov[0] + 2; s < cov[1]; s += 4) for (const sg of [-1, 1]) { const p = right(e, s); lt.push({ x: p.x + p.rx * sg * (hw - 0.4), y: p.y + CL - 0.15, z: p.z + p.rz * sg * (hw - 0.4), yaw: yawOf(p.dx, p.dz) }); }
    instanced(root, new THREE.BoxGeometry(1.6, 0.12, 0.35), new THREE.MeshBasicMaterial({ color: '#ffd9a0' }), lt);
    const tunnelSign = signTex(g => { g.fillStyle = '#20262b'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#e8e4d8'; g.font = 'bold 72px "Public Sans", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e.name.toUpperCase(), 512, 68); }, 1024, 128);
    for (const s of cov) { const p = right(e, s), out = s === cov[0] ? -1 : 1; const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.1), new THREE.MeshStandardMaterial({ map: tunnelSign, roughness: 0.6 })); m.position.set(p.x + p.dx * out * 0.06, p.y + CL + 0.75, p.z + p.dz * out * 0.06); m.rotation.y = Math.atan2(p.dx * out, p.dz * out); add(m); }
    // paving between the north trench parapets and the kerbs of the blocks beside it
    for (const sg of [-1, 1]) ribbon(walk, e, cov[1], sB, sg > 0 ? hw + 1 : -R / 2, sg > 0 ? R / 2 : -hw - 1, KERB, 6);
    // railings around the open trench
    for (const sg of [-1, 1]) for (const [a, b] of [[sA + 1, cov[0]], [cov[1], sB - 1]]) { ribbon(railing, e, a, b, sg * (hw + 0.45) - 0.04, sg * (hw + 0.45) + 0.04, KERB + 2.05, 3); }
  }

  // ---------- roundabout island and fountain ----------
  const fountainWater: THREE.Mesh[] = [];
  for (const c of net.circles) {
    const isl = new GB(); isl.uvs = 1; const N = 48;
    for (let k = 0; k < N; k++) {
      const a0 = k / N * Math.PI * 2, a1 = (k + 1) / N * Math.PI * 2, r0 = c.island, r1 = c.island + 1.6;
      brick.quad([c.x + Math.cos(a0) * r1, 0.05, c.z + Math.sin(a0) * r1], [c.x + Math.cos(a0) * r0, 0.05, c.z + Math.sin(a0) * r0], [c.x + Math.cos(a1) * r0, 0.05, c.z + Math.sin(a1) * r0], [c.x + Math.cos(a1) * r1, 0.05, c.z + Math.sin(a1) * r1]);
      kerbFace.quad([c.x + Math.cos(a1) * r0, 0.05, c.z + Math.sin(a1) * r0], [c.x + Math.cos(a0) * r0, 0.05, c.z + Math.sin(a0) * r0], [c.x + Math.cos(a0) * r0, 0.3, c.z + Math.sin(a0) * r0], [c.x + Math.cos(a1) * r0, 0.3, c.z + Math.sin(a1) * r0]);
      lawn.quad([c.x, 0.3, c.z], [c.x + Math.cos(a1) * r0, 0.3, c.z + Math.sin(a1) * r0], [c.x + Math.cos(a0) * r0, 0.3, c.z + Math.sin(a0) * r0], [c.x, 0.3, c.z]);
    }
    void isl;
    stone.geo(new THREE.CylinderGeometry(4.0, 4.2, 0.7, 40, 1, true), M4(c.x, 0.65, c.z)); stone.geo(new THREE.CylinderGeometry(3.6, 3.6, 0.7, 40, 1, true), M4(c.x, 0.65, c.z));
    stone.geo(new THREE.RingGeometry(3.6, 4.0, 40).rotateX(-Math.PI / 2), M4(c.x, 1.0, c.z));
    stone.geo(new THREE.CylinderGeometry(0.45, 0.6, 1.9, 16), M4(c.x, 1.25, c.z)); stone.geo(new THREE.CylinderGeometry(1.5, 0.5, 0.35, 24), M4(c.x, 2.3, c.z)); stone.geo(new THREE.CylinderGeometry(0.2, 0.3, 0.9, 12), M4(c.x, 2.9, c.z)); stone.geo(new THREE.CylinderGeometry(0.7, 0.25, 0.22, 18), M4(c.x, 3.4, c.z));
    const wm = new THREE.Mesh(new THREE.CircleGeometry(3.6, 40).rotateX(-Math.PI / 2), mWater); wm.position.set(c.x, 0.85, c.z); add(wm);
    const sprayMat = new THREE.MeshStandardMaterial({ color: '#dfeef5', transparent: true, opacity: 0.35, roughness: 0.2, depthWrite: false });
    const sp1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 1.6, 10, 1, true), sprayMat); sp1.position.set(c.x, 4.3, c.z); add(sp1);
    const sp2 = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 0.5, 0.9, 24, 1, true), sprayMat); sp2.position.set(c.x, 2.0, c.z); add(sp2); fountainWater.push(sp1, sp2);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.3; it.bench.push({ x: c.x + Math.cos(a) * 5.2, y: 0.3, z: c.z + Math.sin(a) * 5.2, yaw: yawOf(-Math.cos(a), -Math.sin(a)) }); }
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.PI / 4; it.acorn.push({ x: c.x + Math.cos(a) * 5.9, y: 0.3, z: c.z + Math.sin(a) * 5.9, yaw: 0 }); }
  }

  // ---------- the Mall: lawns, gravel walks, elms, lamps ----------
  if (net.mallRect) {
    const [x0, z0, x1, z1] = net.mallRect, n = net.mallNotch, i0 = x0 + SIDEWALK, i1 = x1 - SIDEWALK, j0 = z0 + SIDEWALK, j1 = z1 - SIDEWALK;
    const inNotch = (x: number, z: number, pad = 0) => !!n && x > n[0] - pad && x < n[2] + pad && z < n[3] + pad;
    const rect = (gb: GB, a: number, b: number, c: number, d: number, y: number) => { if (c - a > 0.01 && d - b > 0.01) gb.quad([a, y, d], [c, y, d], [c, y, b], [a, y, b]); };
    const cutRect = (gb: GB, a: number, b: number, c: number, d: number, y: number, pad: number) => {
      if (!n || c <= n[0] - pad || a >= n[2] + pad || b >= n[3] + pad) { rect(gb, a, b, c, d, y); return; }
      rect(gb, a, b, n[0] - pad, d, y); rect(gb, n[2] + pad, b, c, d, y); rect(gb, Math.max(a, n[0] - pad), n[3] + pad, Math.min(c, n[2] + pad), d, y);
    };
    cutRect(lawn, i0, j0, i1, j1, KERB + 0.01, SIDEWALK);
    const zm = (j0 + j1) / 2, walks: [number, number][] = [[zm - 40, zm - 30], [zm + 22, zm + 32]];
    for (const [a, b] of walks) cutRect(gravel, i0, a, i1, b, KERB + 0.02, SIDEWALK + 0.5);
    const mp = plan.mall!, cross: number[] = []; for (let c = mp.i0 + 1; c <= mp.i1; c++) if (!(n && plan.tunnel && c === plan.tunnel.col)) cross.push(c * P + R / 2);
    for (const cx of cross) rect(gravel, cx - 5, j0, cx + 5, j1, KERB + 0.025);
    if (n) rect(gravel, (n[0] + n[2]) / 2 - 5, n[3] + SIDEWALK + 0.5, (n[0] + n[2]) / 2 + 5, j1, KERB + 0.025);
    // elm rows along the long walks, lamps and benches on them
    for (const [a, b] of walks) for (const zz of [a - 3, b + 3]) for (let x = i0 + 8; x < i1 - 6; x += 12) {
      if (inNotch(x, zz, SIDEWALK + 3) || cross.some(cx => Math.abs(x - cx) < 8)) continue;
      it.tree.push({ x, y: KERB, z: zz, yaw: rn() * 6, s: 1.35 + rn() * 0.25, c: `hsl(${95 + rn() * 25},38%,${60 + rn() * 15}%)` }); ob(x, zz, 0.35, 4);
    }
    for (const [a, b] of walks) for (let x = i0 + 14; x < i1 - 6; x += 24) for (const zz of [a + 0.5, b - 0.5]) {
      if (inNotch(x, zz, SIDEWALK + 2) || cross.some(cx => Math.abs(x - cx) < 7)) continue;
      it.acorn.push({ x, y: KERB, z: zz, yaw: 0 }); it.pool.push({ x, y: KERB + 0.06, z: zz, yaw: 0, s: 0.85 }); ob(x, zz, 0.25);
      if ((x / 24 | 0) % 2) it.bench.push({ x: x + 6, y: KERB, z: zz + (zz < zm ? -0.3 : 0.3) * 0, yaw: zz < zm ? Math.PI / 2 : -Math.PI / 2 });
    }
    // railings around the trench notch
    if (n) { railing.box(n[0] - 0.1, KERB + 1.05, (n[1] + n[3]) / 2, 0.06, 0.06, n[3] - n[1]); railing.box(n[2] + 0.1, KERB + 1.05, (n[1] + n[3]) / 2, 0.06, 0.06, n[3] - n[1]); }
  }

  // ---------- build meshes ----------
  const mesh = (gb: GB, mat: THREE.Material, shadow = false, recv = true) => { if (gb.empty) return; const m = new THREE.Mesh(gb.build(), mat); m.castShadow = shadow; m.receiveShadow = recv; add(m); return m; };
  mesh(asph, mAsphalt); mesh(paint, mPaint); { const gm = mesh(grime, mGrime, false, false); if (gm) gm.renderOrder = 1; } mesh(walk, mWalk); mesh(brick, mBrick); mesh(kerbTop, mKerb); mesh(kerbFace, mKerb); mesh(fill, mWalk);
  mesh(struct, mStruct, true); mesh(stone, mStone, true); mesh(timber, mTimber); mesh(gravel, mGravel); mesh(lawn, mLawn); mesh(tile, mTile); mesh(railing, mRailing, true);

  // furniture instances
  // [perf] small props never cast shadows; street trees cast as coarse proxies near the player (gfx().treeShadow)
  const treeSh = (): InstOpts => ({ castShadow: true, shadowDist: () => gfx().treeShadow });
  instanced(root, S.acorn, mVC, it.acorn, false, 280); instanced(root, S.globe, lampMat, it.acorn, false, 320);
  instanced(root, S.cobra, mVC, it.cobra, false, 520); instanced(root, S.cobraLens, lampMat, it.cobra, false, 520);
  instanced(root, S.fwLight, mVC, it.fwLight, false, 600); instanced(root, S.fwLens, lampMat, it.fwLight, false, 600);
  instanced(root, S.signalPole, mVC, it.signalPole, false, 380); instanced(root, S.mast, mVC, it.mast, false, 380);
  instanced(root, S.hydrant, mVC, it.hydrant, false, 200); instanced(root, S.bench, mVCmatte, it.bench, false, 220); instanced(root, S.bin, mVCmatte, it.bin, false, 200); instanced(root, S.newsbox, mVC, it.newsbox, false, 180);
  instanced(root, S.bollard, mVC, it.bollard, false, 200); instanced(root, S.shelter, mVC, it.shelter, false, 350); instanced(root, S.glass, mGlass, it.shelter, false, 350);
  instanced(root, S.pit, mVCmatte, it.pit, false, 220); const trunks = instanced(root, S.trunk, mVCmatte, it.tree.map(t => ({ ...t, c: undefined })), treeSh(), 300);
  const crownMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, emissive: new THREE.Color('#1f3a22'), emissiveIntensity: 0 }); (globalThis as any).__crownMat = crownMat; seasonalFoliage(crownMat); // sky.ts lifts it after dark, as if lit by the street lamps
  const crowns = instanced(root, S.crown, crownMat, it.tree, { ...treeSh(), shadowGeometry: S.crownShadow, lod: { geometry: S.crownLo, dist: 100 } }, 450);
  registerTrees([(trunks as any)?.__set, (crowns as any)?.__set]);
  const stopTex = signTex(g => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256); g.save(); g.translate(128, 128); g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2; g.lineTo(Math.cos(a) * 124, Math.sin(a) * 124); } g.closePath(); g.fillStyle = '#b71c1c'; g.fill(); g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2; g.lineTo(Math.cos(a) * 112, Math.sin(a) * 112); } g.closePath(); g.strokeStyle = '#fff'; g.lineWidth = 7; g.stroke(); g.fillStyle = '#fff'; g.font = 'bold 74px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 0, 4); g.restore(); });
  const sf = S.stopFace.clone(); { const pos = sf.attributes.position, uv = sf.attributes.uv; for (let k = 0; k < pos.count; k++) uv.setXY(k, 0.5 - pos.getZ(k) / 0.78, (pos.getY(k) - 2.2) / 0.78 + 0.5); }
  instanced(root, sf, new THREE.MeshStandardMaterial({ map: stopTex, roughness: 0.5 }), it.stopFace); instanced(root, S.stopPost, mVC, it.stopPost);
  const yieldTex = signTex(g => { g.fillStyle = '#b71c1c'; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(128, 222); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(40, 22); g.lineTo(216, 22); g.lineTo(128, 175); g.closePath(); g.fill(); g.fillStyle = '#b71c1c'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.fillText('YIELD', 128, 80); });
  instanced(root, S.yieldFace, new THREE.MeshStandardMaterial({ map: yieldTex, roughness: 0.5, side: THREE.DoubleSide }), it.yieldFace); instanced(root, S.yieldPost, mVC, it.yieldPost);
  const busTex = signTex(g => { g.fillStyle = '#c8102e'; g.fillRect(0, 0, 256, 332); g.fillStyle = '#fff'; g.font = 'bold 70px Arial'; g.textAlign = 'center'; g.fillText('BUS', 128, 110); g.font = 'bold 34px Arial'; g.fillText('STOP', 128, 170); g.fillRect(40, 210, 176, 6); g.font = '28px Arial'; g.fillText('Metrobus', 128, 270); }, 256, 332);
  instanced(root, S.busPost, mVC, it.busPost); instanced(root, S.busFace, new THREE.MeshStandardMaterial({ map: busTex, roughness: 0.5, side: THREE.DoubleSide }), it.busPost);
  // street-name blades: one merged mesh over a texture atlas
  if (blades.length) {
    const rows = names.length, atlas = signTex(g => {
      for (let k = 0; k < rows; k++) { const y = k * 64; g.fillStyle = '#1f6b45'; g.fillRect(0, y, 512, 64); g.strokeStyle = '#f2f2ee'; g.lineWidth = 3; g.strokeRect(4, y + 4, 504, 56); g.fillStyle = '#f7f7f2'; g.font = 'bold 38px "Public Sans", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(names[k].toUpperCase(), 256, y + 34, 480); }
    }, 512, rows * 64);
    const bg = new GB(); bg.color('#ffffff');
    for (const b of blades) {
      const c = Math.cos(b.yaw), s = Math.sin(b.yaw), L = 1.05, Hh = 0.13, v0 = 1 - (b.name + 1) / rows, v1 = 1 - b.name / rows;
      const P = (x: number, y: number, z: number): V3 => [b.x + x * c + z * s, b.y + y, b.z - x * s + z * c];
      // both faces read left-to-right
      bg.quad(P(0.02, -Hh, L), P(0.02, -Hh, -L), P(0.02, Hh, -L), P(0.02, Hh, L), [0, v0, 1, v0, 1, v1, 0, v1]);
      bg.quad(P(-0.02, -Hh, -L), P(-0.02, -Hh, L), P(-0.02, Hh, L), P(-0.02, Hh, -L), [0, v0, 1, v0, 1, v1, 0, v1]);
    }
    const m = new THREE.Mesh(bg.build(), new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.5 })); add(m);
  }
  // light pools on the ground under the lamps (faded in at night)
  const pc = document.createElement('canvas'); pc.width = pc.height = 128; const pg = pc.getContext('2d')!;
  const gr = pg.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,200,130,1)'); gr.addColorStop(0.45, 'rgba(255,180,110,0.45)'); gr.addColorStop(1, 'rgba(255,170,100,0)'); pg.fillStyle = gr; pg.fillRect(0, 0, 128, 128);
  const poolMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pc), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  instanced(root, new THREE.PlaneGeometry(16, 16).rotateX(-Math.PI / 2), poolMat, it.pool, { renderOrder: 2 }, 300);

  // signal heads: housings plus red / yellow / green lamps that follow net.signal()
  const lampOn = ['#ff2b1c', '#ffb000', '#1dff7a'], lampOff = ['#3a0f0c', '#3a2b0a', '#0a3018'];
  const headMesh = instanced(root, S.head, mVC, heads.map(h => ({ x: h.x, y: h.y, z: h.z, yaw: h.yaw })));
  const lamps = [0, 1, 2].map(k => instanced(root, S.lamp, new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), heads.map(h => ({ x: h.x + Math.cos(h.yaw) * 0.16, y: h.y + 0.33 - k * 0.33, z: h.z - Math.sin(h.yaw) * 0.16, yaw: h.yaw, c: lampOff[k] })), false, 0, true));
  void headMesh;
  const state = heads.map(() => -1), col = new THREE.Color();
  let waterT = 0;
  const update = (t: number, dt: number, px = 0, pz = 0) => {
    waterT += dt; waterN.offset.set(waterT * 0.012, waterT * 0.02);
    for (const f of fountainWater) f.rotation.y += dt * 0.6;
    if (!lamps[0]) return;
    let dirty = false;
    heads.forEach((h, k) => {
      const a = net.signal(h.node, h.edge, t), s = a === 'red' ? 0 : a === 'yellow' ? 1 : 2; if (state[k] === s) return; state[k] = s; dirty = true;
      for (let q = 0; q < 3; q++) lamps[q]!.setColorAt(k, col.set(q === s ? lampOn[q] : lampOff[q]));
    });
    if (dirty) for (const l of lamps) l!.instanceColor!.needsUpdate = true;
  };
  return { lampMat, poolMat, update, group: root };
}
