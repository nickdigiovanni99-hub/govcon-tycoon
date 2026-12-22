// Landmarks, parks and trees for the 3D city. Original designs that read as Washington without copying
// any real building: a domed capitol on its hill, a five-sided defense headquarters, an obelisk ringed by
// flags, a red-sandstone museum castle, a colonnaded memorial over a reflecting pool, a beaux-arts rail
// station, a gothic cathedral. Everything is merged through the Buildings batcher; trees are instanced
// per species with a little wind sway in the vertex shader.
import * as THREE from 'three';
import { GPU } from '../gpu/core';
import { windStage } from '../gpu/stages';
import { Buildings, rng, onFrame, type Box, type V3 } from './buildings';
import { STYLES } from './facade';
import { addInstances } from './instancer';
import { gfx } from './gfx';
import { seasonalFoliage } from './seasons';

const W = new THREE.Color('#ffffff');
const M = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
const col = (c: string) => new THREE.Color(c);
const FAC = { bay: 3, floor: 4, yBase: 0, uOff: 0, vOff: 0, s0: 0 };

// ---------- ground textures ----------
let texs: { grass: THREE.Texture; gravel: THREE.Texture; leaf: THREE.Texture; bark: THREE.Texture; park: THREE.Texture } | null = null;
function groundTex() {
  if (texs) return texs;
  let s = 99; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const mk = (w: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) => {
    const c = document.createElement('canvas'); c.width = c.height = w; draw(c.getContext('2d')!);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const grass = mk(512, g => {
    g.fillStyle = '#5b7f3f'; g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 40; k++) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${r() < 0.5 ? '120,140,60' : '50,80,40'},0.18)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(r() * 512, r() * 512); g.scale(40 + r() * 80, 30 + r() * 60); g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore(); }
    for (let k = 0; k < 26000; k++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(40,70,25,${0.25 + r() * 0.3})` : `rgba(140,170,80,${0.15 + r() * 0.3})`; g.fillRect(r() * 512, r() * 512, 1, 2 + r() * 3); }
  });
  const gravel = mk(256, g => {
    g.fillStyle = '#cbbd9e'; g.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 9000; k++) { const v = 150 + r() * 90; g.fillStyle = `rgba(${v},${v * 0.93},${v * 0.8},0.7)`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }
  });
  // leaf clusters on a transparent card, 2 x 2 variants; grey so the instance colour sets the species
  const leaf = mk(512, g => {
    g.clearRect(0, 0, 512, 512);
    for (let cell = 0; cell < 4; cell++) {
      const ox = (cell % 2) * 256 + 128, oy = Math.floor(cell / 2) * 256 + 128;
      for (let k = 0; k < 170; k++) {
        const a = r() * Math.PI * 2, d = Math.pow(r(), 0.6) * 112, x = ox + Math.cos(a) * d, y = oy + Math.sin(a) * d;
        const L = 7 + r() * 9, v = 120 + r() * 135, ang = a + (r() - 0.5) * 1.2;
        g.fillStyle = `rgb(${v * 0.92 | 0},${v | 0},${v * 0.85 | 0})`;
        g.beginPath(); g.ellipse(x, y, L, L * 0.45, ang, 0, 7); g.fill();
        g.strokeStyle = 'rgba(40,40,30,0.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - Math.cos(ang) * L, y - Math.sin(ang) * L); g.lineTo(x + Math.cos(ang) * L, y + Math.sin(ang) * L); g.stroke();
      }
      // twigs
      g.strokeStyle = 'rgba(70,55,40,0.8)'; g.lineWidth = 2; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + (r() - 0.5) * 200, oy + (r() - 0.5) * 200); g.stroke(); }
    }
    g.fillStyle = 'rgb(150,165,130)'; g.fillRect(500, 0, 12, 12);
  });
  const bark = mk(128, g => { g.fillStyle = '#6d5c4c'; g.fillRect(0, 0, 128, 128); for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(30,22,16,${0.2 + r() * 0.4})`; g.fillRect(r() * 128, r() * 128, 1 + r() * 2, 6 + r() * 20); } });
  const park = mk(256, g => {
    // asphalt parking with stall lines (two rows of 2.6 m stalls per 256 px = 16 m)
    g.fillStyle = '#4a4d52'; g.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 6000; k++) { const v = 60 + r() * 40; g.fillStyle = `rgba(${v},${v},${v + 4},0.5)`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }
    g.fillStyle = '#e8e6df'; for (let x = 0; x < 256; x += 256 / 6) { g.fillRect(x, 0, 2, 80); g.fillRect(x, 176, 2, 80); }
    g.fillRect(0, 80, 256, 2); g.fillRect(0, 174, 256, 2);
  });
  texs = { grass, gravel, leaf, bark, park }; return texs;
}

// ---------- trees ----------
// Crowns are clusters of alpha-tested leaf cards around a dark core, with normals bent outward from the
// crown centre so the whole crown shades like a soft volume. The leaf texture is grey; species colour
// comes from the instance colour.
type Species = { trunkH: number; trunkR: number; crown: (r: () => number) => THREE.BufferGeometry; tint: string[]; branches: number };
let cardScale = 1; // [perf] < 1 builds a lighter crown (fewer, bigger cards) for distant trees and shadows
function cards(r: () => number, n: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, size: number, cone = false) {
  if (cardScale < 1) { size *= Math.min(1.8, 1 / Math.sqrt(cardScale)); n = Math.max(8, Math.round(n * cardScale)); }
  const pos: number[] = [], nrm: number[] = [], uv: number[] = [], colr: number[] = [], idx: number[] = [];
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const push = (x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, w: number, k: number) => { pos.push(x, y, z); nrm.push(nx, ny, nz); uv.push(u, w); colr.push(k, k, k); };
  for (let i = 0; i < n; i++) {
    // a point in the envelope, biased toward its surface
    let px: number, py: number, pz: number;
    const t = Math.pow(r(), 0.35);
    if (cone) { const h = r(); const rad = (1 - h) * t; const a = r() * Math.PI * 2; px = Math.cos(a) * rad * rx; pz = Math.sin(a) * rad * rz; py = (h - 0.5) * 2 * ry; }
    else { v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize().multiplyScalar(t); px = v.x * rx; py = v.y * ry; pz = v.z * rz; }
    const nx0 = px / rx, ny0 = py / ry + 0.35, nz0 = pz / rz, nl = Math.hypot(nx0, ny0, nz0) || 1;
    const s = size * (0.75 + r() * 0.5);
    q.setFromEuler(e.set(r() * Math.PI, r() * Math.PI, r() * Math.PI));
    const ax = new THREE.Vector3(1, 0, 0).applyQuaternion(q).multiplyScalar(s / 2), ay = new THREE.Vector3(0, 1, 0).applyQuaternion(q).multiplyScalar(s / 2);
    // occlusion: deeper and lower cards are darker
    const ao = Math.max(0.35, Math.min(1.15, 0.55 + 0.45 * t + 0.25 * (py / ry)));
    const o = pos.length / 3, X = cx + px, Y = cy + py, Z = cz + pz, cell = Math.floor(r() * 4), u0 = (cell % 2) * 0.5, v0 = Math.floor(cell / 2) * 0.5;
    const N = [nx0 / nl, ny0 / nl, nz0 / nl];
    push(X - ax.x - ay.x, Y - ax.y - ay.y, Z - ax.z - ay.z, N[0], N[1], N[2], u0, v0, ao);
    push(X + ax.x - ay.x, Y + ax.y - ay.y, Z + ax.z - ay.z, N[0], N[1], N[2], u0 + 0.5, v0, ao);
    push(X + ax.x + ay.x, Y + ax.y + ay.y, Z + ax.z + ay.z, N[0], N[1], N[2], u0 + 0.5, v0 + 0.5, ao);
    push(X - ax.x + ay.x, Y - ax.y + ay.y, Z - ax.z + ay.z, N[0], N[1], N[2], u0, v0 + 0.5, ao);
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  // a dark core so the crown never looks hollow (uv into the solid corner of the texture)
  const core = new THREE.IcosahedronGeometry(1, 1); core.scale(rx * 0.5, ry * 0.5, rz * 0.5);
  const P = core.attributes.position, Nn = core.attributes.normal, o = pos.length / 3;
  for (let i = 0; i < P.count; i++) push(cx + P.getX(i), cy + P.getY(i), cz + P.getZ(i), Nn.getX(i), Nn.getY(i), Nn.getZ(i), 0.99, 0.99, 0.62);
  for (let i = 0; i < P.count; i++) idx.push(o + i);
  core.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(idx);
  return g;
}
function mergeG(gs: THREE.BufferGeometry[]) {
  const pos: number[] = [], nrm: number[] = [], uv: number[] = [], colr: number[] = [], idx: number[] = [];
  for (const g of gs) {
    const o = pos.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, Cc = g.attributes.color;
    for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nrm.push(N.getX(i), N.getY(i), N.getZ(i)); uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); if (Cc) colr.push(Cc.getX(i), Cc.getY(i), Cc.getZ(i)); else colr.push(1, 1, 1); }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(o + g.index.getX(i)); else for (let i = 0; i < P.count; i++) idx.push(o + i);
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(idx);
  return g;
}
const SPECIES: Species[] = [
  // 0 oak: broad, lumpy, low-branching; a few sub-crowns
  { trunkH: 3.2, trunkR: 0.34, branches: 4, tint: ['#6a8f45', '#5c8040', '#76924c'], crown: r => mergeG([cards(r, 60, 0, 6.6, 0, 3.6, 2.6, 3.6, 2.3), cards(r, 26, 1.8, 5.6, 0.8, 2.2, 1.8, 2.2, 2.0), cards(r, 26, -1.6, 5.9, -1.1, 2.2, 1.8, 2.2, 2.0)]) },
  // 1 elm: vase shape, crown high and wide
  { trunkH: 5.0, trunkR: 0.3, branches: 5, tint: ['#678c46', '#739652'], crown: r => mergeG([cards(r, 70, 0, 9.2, 0, 4.4, 2.6, 4.4, 2.4), cards(r, 20, 0, 6.8, 0, 2.6, 1.6, 2.6, 2.0)]) },
  // 2 maple: round and dense
  { trunkH: 2.6, trunkR: 0.25, branches: 3, tint: ['#76984a', '#86a046', '#6a8a42', '#b8583a'], crown: r => cards(r, 64, 0, 5.4, 0, 2.9, 3.0, 2.9, 2.0) },
  // 3 pine / cedar: a cone
  { trunkH: 1.4, trunkR: 0.25, branches: 0, tint: ['#3d5c36', '#47663c'], crown: r => cards(r, 80, 0, 7.4, 0, 2.9, 5.8, 2.9, 1.7, true) },
  // 4 cherry: small, wide and pink
  { trunkH: 1.8, trunkR: 0.2, branches: 4, tint: ['#f4c4d2', '#f8d6e0', '#ecb6c8'], crown: r => cards(r, 54, 0, 3.6, 0, 3.0, 1.6, 3.0, 1.8) },
];
function trunkGeo(sp: Species, r: () => number) {
  const parts: THREE.BufferGeometry[] = [];
  const t = new THREE.CylinderGeometry(sp.trunkR * 0.65, sp.trunkR, sp.trunkH + 2, 7); t.translate(0, (sp.trunkH + 2) / 2, 0); parts.push(t);
  for (let k = 0; k < sp.branches; k++) {
    const len = 2 + r() * 1.5, b = new THREE.CylinderGeometry(sp.trunkR * 0.25, sp.trunkR * 0.45, len, 5); b.translate(0, len / 2, 0);
    b.rotateZ(0.5 + r() * 0.4); b.rotateY(k / sp.branches * Math.PI * 2 + r()); b.translate(0, sp.trunkH * (0.75 + r() * 0.3), 0); parts.push(b);
  }
  return mergeG(parts);
}

export class Trees {
  pts: [number, number, number, number][] = [];
  add(x: number, z: number, s: number, sp: number) { this.pts.push([x, z, s, sp]); }
  build(scene: THREE.Scene, colliders: Box[]) {
    const T = groundTex(), uTime = { value: 0 }, r = rng(4321);
    const wind = (m: THREE.Material, amt: number) => {
      if (GPU.on) { windStage(m, uTime, amt); return; }
      m.onBeforeCompile = sh => {
        sh.uniforms.uTime = uTime;
        sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
          { vec3 ip = instanceMatrix[3].xyz; float k = max(0.0, position.y - 2.0) * ${amt.toFixed(3)};
            transformed.x += sin(uTime * 1.3 + ip.x * 0.11 + ip.z * 0.07) * k + sin(uTime * 3.1 + ip.z) * k * 0.25;
            transformed.z += cos(uTime * 1.1 + ip.z * 0.09) * k * 0.6; }
          #endif`);
      };
      m.customProgramCacheKey = () => 'wind' + amt;
    };
    const barkM = new THREE.MeshStandardMaterial({ map: T.bark, roughness: 0.95 });
    const leafM = new THREE.MeshStandardMaterial({ map: T.leaf, vertexColors: true, roughness: 0.85, alphaTest: 0.45, side: THREE.DoubleSide, color: '#ffffff' });
    wind(leafM, 0.02); seasonalFoliage(leafM);
    const out: THREE.Object3D[] = [];
    // [perf] instanced through the shared instancer: near trees full, far trees a light crown, shadows from
    // the light crown within gfx().treeShadow metres only
    SPECIES.forEach((sp, si) => {
      const mine = this.pts.filter(p => p[3] === si); if (!mine.length) return;
      // two crown variants per species so neighbours differ, each with a light version
      const crowns = [sp.crown(r), sp.crown(r)];
      cardScale = 0.22; const r2 = rng(99 + si), lite = [sp.crown(r2), sp.crown(r2)]; cardScale = 1;
      const tmat = new Float32Array(mine.length * 16), cmat = [new Float32Array(mine.length * 16), new Float32Array(mine.length * 16)], ccol = [new Float32Array(mine.length * 3), new Float32Array(mine.length * 3)];
      const counts = [0, 0], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
      mine.forEach(([x, z, s], k) => {
        const rot = q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28), sc = new THREE.Vector3(s, s * (0.9 + r() * 0.2), s);
        m4.compose(new THREE.Vector3(x, 0.2, z), rot, sc); m4.toArray(tmat, k * 16);
        const v = k % 2, i = counts[v]++; m4.toArray(cmat[v], i * 16);
        c.set(sp.tint[Math.floor(r() * sp.tint.length)]).multiplyScalar(0.9 + r() * 0.2); c.toArray(ccol[v], i * 3);
        colliders.push({ x0: x - 0.5 * s, z0: z - 0.5 * s, x1: x + 0.5 * s, z1: z + 0.5 * s });
      });
      const sh = { castShadow: true, shadowDist: () => gfx().treeShadow };
      const tm = addInstances(scene, trunkGeo(sp, r), barkM, tmat, { ...sh, maxDist: 420, name: 'tree-trunk' });
      out.push(tm.near);
      crowns.forEach((g, v) => {
        if (!counts[v]) return;
        const set = addInstances(scene, g, leafM, cmat[v].subarray(0, counts[v] * 16), { ...sh, colors: ccol[v].subarray(0, counts[v] * 3), maxDist: 900, lod: { geometry: lite[v], dist: 120 }, shadowGeometry: lite[v], name: 'tree-crown' });
        out.push(set.near);
      });
    });
    // advance the wind clock once per frame, before the first tree draws
    onFrame(scene, () => { uTime.value = performance.now() / 1000; });
    this.pts = [];
  }
}

// ---------- the landmark and park builder ----------
export class Landmarks {
  trees = new Trees();
  constructor(public bld: Buildings) {
    const T = groundTex(), env = bld.B.env;
    bld.B.register('x:grass', new THREE.MeshStandardMaterial({ map: T.grass, vertexColors: true, roughness: 1 }));
    bld.B.register('x:gravel', new THREE.MeshStandardMaterial({ map: T.gravel, vertexColors: true, roughness: 1 }));
    bld.B.register('x:parking', new THREE.MeshStandardMaterial({ map: T.park, vertexColors: true, roughness: 0.95 }));
    bld.B.register('x:noshadow-water', new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.04, metalness: 0.2, envMap: env, envMapIntensity: 1.2 }));
  }
  get B() { return this.bld.B; }
  get colliders() { return this.bld.host.colliders; }
  block(x0: number, z0: number, x1: number, z1: number) { this.colliders.push({ x0, z0, x1, z1 }); }
  /** a flat ground patch at height y with a texture tiled every `t` metres */
  patch(mat: string, x0: number, z0: number, x1: number, z1: number, y: number, t: number, c = W) {
    this.B.quad(mat, [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0 / t, z0 / t, x0 / t, z1 / t, x1 / t, z1 / t, x1 / t, z0 / t], c, [0, 1, 0]);
  }
  /** a straight path strip from a to b, w metres wide */
  path(ax: number, az: number, bx: number, bz: number, w: number, y = 0.31, mat = 'x:gravel') {
    const L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L * w / 2, nz = (bx - ax) / L * w / 2;
    this.B.quad(mat, [ax + nx, y, az + nz], [bx + nx, y, bz + nz], [bx - nx, y, bz - nz], [ax - nx, y, az - nz], [0, 0, 0, L / 4, w / 4, L / 4, w / 4, 0], W, [0, 1, 0]);
  }
  disc(mat: string, x: number, z: number, R: number, y: number, c = W, seg = 40, R0 = 0) {
    const g = R0 > 0 ? new THREE.RingGeometry(R0, R, seg, 1) : new THREE.CircleGeometry(R, seg); g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + x) / 4, (p.getZ(i) + z) / 4);
    this.B.geom(mat, g, M(x, y, z), c); g.dispose();
  }
  bench(x: number, z: number, rot: number) {
    const g = new THREE.BoxGeometry(1.8, 0.08, 0.5); const m = new THREE.Matrix4().makeRotationY(rot).premultiply(M(x, 0.65, z));
    this.B.geom('p:stone', g, m, col('#6a4a32')); g.dispose();
    const l = new THREE.BoxGeometry(1.7, 0.4, 0.06); this.B.geom('p:dark', l, new THREE.Matrix4().makeRotationY(rot).premultiply(M(x, 0.42, z)), col('#222')); l.dispose();
  }

  // ---------- parks ----------
  park(b: { i: number; j: number; name?: string; trees?: number; monument?: string }, x0: number, z0: number, B: number) {
    const bld = this.bld; bld.setChunk(x0 + B / 2, z0 + B / 2);
    const SW = 4.5, L0 = x0 + SW, L1 = x0 + B - SW, K0 = z0 + SW, K1 = z0 + B - SW, cx = x0 + B / 2, cz = z0 + B / 2;
    const r = rng(b.i * 131 + b.j * 17 + 5), dc = bld.dc, name = b.name || '';
    const lawn = () => this.patch('x:grass', L0, K0, L1, K1, 0.3, 12);
    const mon = b.monument || (name === 'The Monument' ? 'obelisk' : null);
    const scatter = (n: number, sp: number[], avoid: (x: number, z: number) => boolean = () => false, sc = [0.85, 1.25]) => {
      for (let k = 0, tries = 0; k < n && tries < n * 8; tries++) {
        const x = L0 + 3 + r() * (L1 - L0 - 6), z = K0 + 3 + r() * (K1 - K0 - 6); if (avoid(x, z)) continue;
        this.trees.add(x, z, sc[0] + r() * (sc[1] - sc[0]), sp[Math.floor(r() * sp.length)]); k++;
      }
    };
    if (mon) { lawn(); this.landmark(mon, cx, cz); return; }
    if (dc && name === 'The Mall') {
      // the Mall: open lawn in the middle, gravel walks and rows of elms along the long sides
      lawn();
      const south = b.j === 2, wz = south ? K0 + 7 : K1 - 7;
      this.path(x0, wz, x0 + B, wz, 9, 0.32);
      for (const tz of [wz - 7.5, wz + 7.5]) for (let x = x0 + 4; x < x0 + B; x += 9) this.trees.add(x + (r() - 0.5), tz, 1.15 + r() * 0.2, 1);
      if (b.i === 9 && south) this.castle(cx, K0 + 22);
      else if (b.i === 8 && south) this.museum(cx, K0 + 20, '#d6cdb8');
      else if (b.i === 8 && !south) this.museum(cx, K1 - 20, '#cfc6b4');
      else if (b.i === 10) { this.disc('x:noshadow-water', cx, cz, 7, 0.45, col('#5a7f9a')); this.disc('p:stone', cx, cz, 7.8, 0.42, col('#d8d2c4'), 40, 7); }
      return;
    }
    if (dc && name === 'West Potomac Park') { lawn(); this.memorial(cx, K0 + 20); scatter(14, [4, 4, 4, 2], (x, z) => Math.abs(x - cx) < 26 && z < K1 - 2); return; }
    if (dc && b.i === 10 && b.j === 8) { lawn(); this.cathedral(cx, cz); scatter(10, [0, 1, 2], (x, z) => Math.abs(x - cx) < 34 && Math.abs(z - cz) < 18); return; }
    if (name === 'Potomac Links') {
      // golf: fairway stripes, a green with a flag, sand bunkers
      lawn();
      for (let k = 0; k < 6; k++) this.patch('x:grass', L0, K0 + k * (K1 - K0) / 6, L1, K0 + (k + 0.5) * (K1 - K0) / 6, 0.31, 12, col('#cfe0b0'));
      this.disc('x:grass', cx + 10, cz - 8, 7, 0.33, col('#c8e8a8'));
      this.B.solid('p:metal', cx + 10, 0.3, cz - 8, cx + 10.06, 2.6, cz - 7.94, col('#ddd'));
      this.B.quad('p:stone', [cx + 10.06, 2.6, cz - 7.97], [cx + 11.2, 2.4, cz - 7.97], [cx + 11.2, 2.0, cz - 7.97], [cx + 10.06, 2.2, cz - 7.97], [0, 0, 1, 0, 1, 1, 0, 1], col('#c0392b'));
      for (let k = 0; k < 3; k++) { const g = new THREE.CircleGeometry(3 + r() * 2, 20); g.rotateX(-Math.PI / 2); g.scale(1.4, 1, 1); this.B.geom('x:gravel', g, M(cx - 14 + k * 9, 0.34, cz + 10 - k * 6), col('#f2e8cc')); g.dispose(); }
      scatter(b.trees || 8, [0, 3, 2], (x, z) => Math.abs(x - cx) < 20 && Math.abs(z - cz) < 22);
      return;
    }
    // a neighbourhood park: lawn, a cross and diagonal walks, a fountain or a gazebo in the middle
    lawn();
    this.path(cx, K0, cx, K1, 3.2); this.path(L0, cz, L1, cz, 3.2);
    this.path(L0 + 1, K0 + 1, L1 - 1, K1 - 1, 2.6, 0.315); this.path(L0 + 1, K1 - 1, L1 - 1, K0 + 1, 2.6, 0.315);
    this.disc('x:gravel', cx, cz, 9, 0.33);
    if (name === 'Dupont Circle' || r() < 0.5) {
      // a two-tier fountain
      this.disc('p:stone', cx, cz, 5, 0.34, col('#d8d2c4'), 32);
      const rim = new THREE.CylinderGeometry(5, 5, 0.7, 32, 1, true); this.B.geom('p:stone', rim, M(cx, 0.65, cz), col('#e2dccd')); rim.dispose();
      this.disc('x:noshadow-water', cx, cz, 4.8, 0.85, col('#6a8fa8'));
      const st = new THREE.CylinderGeometry(0.5, 0.8, 2.4, 12); this.B.geom('p:stone', st, M(cx, 1.6, cz), col('#e2dccd')); st.dispose();
      const bowl = new THREE.CylinderGeometry(2.2, 0.6, 0.6, 20); this.B.geom('p:stone', bowl, M(cx, 3, cz), col('#e2dccd')); bowl.dispose();
      this.block(cx - 5, cz - 5, cx + 5, cz + 5);
    } else {
      // gazebo
      const roof = new THREE.ConeGeometry(4.6, 2.4, 8); this.B.geom('f:slate', roof, M(cx, 4.9, cz), col('#3f6a5a')); roof.dispose();
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; this.B.solid('p:stone', cx + Math.cos(a) * 3.8 - 0.12, 0.4, cz + Math.sin(a) * 3.8 - 0.12, cx + Math.cos(a) * 3.8 + 0.12, 3.7, cz + Math.sin(a) * 3.8 + 0.12, col('#f2efe8')); }
      const fl = new THREE.CylinderGeometry(4.4, 4.4, 0.5, 8); this.B.geom('p:stone', fl, M(cx, 0.55, cz), col('#d8d2c4')); fl.dispose();
    }
    for (const [bx, bz, rot] of [[cx - 7, cz + 2.4, 0], [cx + 7, cz - 2.4, Math.PI], [cx + 2.4, cz + 7, Math.PI / 2], [cx - 2.4, cz - 7, -Math.PI / 2]] as [number, number, number][]) this.bench(bx, bz, rot);
    const nearPath = (x: number, z: number) => Math.abs(x - cx) < 4 || Math.abs(z - cz) < 4 || Math.abs((x - L0) - (z - K0)) < 3.5 || Math.abs((x - L0) + (z - K0) - (L1 - L0)) < 3.5 || Math.hypot(x - cx, z - cz) < 11;
    scatter(b.trees || 10, dc ? [0, 1, 2, 2, 3] : [0, 2, 3], nearPath);
  }

  landmark(id: string, cx: number, cz: number) {
    if (id === 'obelisk') return this.obelisk(cx, cz);
    const B = this.B, r = rng(cx + cz);
    if (id === 'obs_tower') {
      const sh = new THREE.CylinderGeometry(1.4, 3.4, 150, 12); B.geom('p:concrete', sh, M(cx, 75, cz), col('#ece9e2')); sh.dispose();
      const disc = new THREE.CylinderGeometry(15, 7, 6, 32); B.geom('p:stone', disc, M(cx, 150, cz), col('#f0eee8')); disc.dispose();
      const ring = new THREE.CylinderGeometry(14.6, 14.6, 2.4, 32, 1, true); B.geom('p:glass', ring, M(cx, 151, cz), col('#6a8aa4')); ring.dispose();
      const hat = new THREE.CylinderGeometry(4, 15, 3, 32); B.geom('p:metal', hat, M(cx, 154.5, cz), col('#d9a441')); hat.dispose();
      const sp = new THREE.CylinderGeometry(0.15, 0.4, 18, 6); B.geom('p:metal', sp, M(cx, 165, cz), col('#ccc')); sp.dispose();
      this.block(cx - 4, cz - 4, cx + 4, cz + 4);
    } else if (id === 'rocket') {
      const body = new THREE.CylinderGeometry(3, 3, 85, 20); B.geom('p:stone', body, M(cx, 44, cz), col('#f2f2ee')); body.dispose();
      const nose = new THREE.ConeGeometry(3, 12, 20); B.geom('p:stone', nose, M(cx, 92.5, cz), col('#e9e6df')); nose.dispose();
      for (let a = 0; a < 4; a++) { const g = new THREE.CylinderGeometry(1.4, 1.4, 30, 12); B.geom('p:stone', g, M(cx + Math.cos(a * Math.PI / 2) * 4.6, 16, cz + Math.sin(a * Math.PI / 2) * 4.6), col('#f2f2ee')); g.dispose(); }
      const band = new THREE.CylinderGeometry(3.05, 3.05, 6, 20); B.geom('p:dark', band, M(cx, 60, cz), col('#1d1f23')); band.dispose();
      this.block(cx - 7, cz - 7, cx + 7, cz + 7);
    } else if (id === 'liberty') {
      // a harbour statue on a stepped granite pedestal, torch held high
      B.solid('p:stone', cx - 11, 0.3, cz - 11, cx + 11, 6, cz + 11, col('#b9b3a6'));
      B.solid('p:stone', cx - 6.5, 6, cz - 6.5, cx + 6.5, 26, cz + 6.5, col('#cfc8b8'));
      B.solid('p:stone', cx - 7.5, 26, cz - 7.5, cx + 7.5, 28, cz + 7.5, col('#bdb6a7'));
      const cu = col('#6fa58f');
      const robe = new THREE.CylinderGeometry(2.6, 4.2, 24, 14); B.geom('p:metal', robe, M(cx, 40, cz), cu); robe.dispose();
      const head = new THREE.SphereGeometry(2.1, 14, 10); B.geom('p:metal', head, M(cx, 54, cz), cu); head.dispose();
      for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.42, sp = new THREE.ConeGeometry(0.35, 3, 5); const m = M(cx + Math.cos(a) * 2, 56.2, cz + Math.sin(a) * 2); B.geom('p:metal', sp, m, cu); sp.dispose(); }
      const arm = new THREE.CylinderGeometry(0.9, 1.1, 13, 8); B.geom('p:metal', arm, M(cx + 2.6, 58, cz), cu); arm.dispose();
      const torch = new THREE.ConeGeometry(1.6, 3.2, 12); B.geom('p:metal', torch, M(cx + 2.6, 65.5, cz), col('#e0b13a')); torch.dispose();
      const tab = new THREE.BoxGeometry(1.2, 6, 4); B.geom('p:stone', tab, M(cx - 3.6, 44, cz), cu); tab.dispose();
      this.block(cx - 11, cz - 11, cx + 11, cz + 11);
    } else if (id === 'lighthouse') {
      for (let k = 0; k < 6; k++) { const g = new THREE.CylinderGeometry(3.6 - (k + 1) * 0.3, 3.6 - k * 0.3, 7, 20); B.geom('p:stone', g, M(cx, 3.8 + k * 7, cz), col(k % 2 ? '#c0392b' : '#f4f2ec')); g.dispose(); }
      const lamp = new THREE.CylinderGeometry(2.2, 2.2, 3, 16); B.geom('p:glass', lamp, M(cx, 46, cz), col('#ffe9a8')); lamp.dispose();
      const cap = new THREE.ConeGeometry(2.8, 3, 16); B.geom('p:metal', cap, M(cx, 49, cz), col('#2b2d31')); cap.dispose();
      B.solid('p:stone', cx - 6, 0.3, cz - 4, cx - 3.4, 4.5, cz + 4, col('#f4f2ec'));
      this.block(cx - 6, cz - 4.5, cx + 4.5, cz + 4.5);
    } else if (id === 'vegas_sign') {
      // the diamond welcome sign on two posts, with coloured bulbs: built at 2.4x so it reads across the park
      const k = 2.4, X = (v: number) => cx + v * k, Y = (v: number) => v * k;
      B.solid('p:stone', cx - 14, 0.3, cz - 6, cx + 14, 0.6, cz + 6, col('#c9bfa8'));
      B.solid('p:metal', X(-3.4), 0.3, cz - 0.8, X(-2.6), Y(7), cz + 0.8, col('#d8d8d8')); B.solid('p:metal', X(2.6), 0.3, cz - 0.8, X(3.4), Y(7), cz + 0.8, col('#d8d8d8'));
      const d = new THREE.BoxGeometry(7.5 * k, 7.5 * k, 1.2); d.rotateZ(Math.PI / 4); d.scale(1.25, 0.62, 1); B.geom('p:stone', d, M(cx, Y(10), cz), col('#f6f3ea')); d.dispose();
      const st = new THREE.OctahedronGeometry(1.1 * k); B.geom('p:metal', st, M(cx, Y(15.5), cz), col('#e23b3b')); st.dispose();
      for (let n = 0; n < 4; n++) B.solid('p:stone', X(-4 + n * 2.4), Y(9.4), cz - 0.8, X(-2.4 + n * 2.4), Y(10.6), cz - 0.6, col(['#e23b3b', '#2d7fd1', '#f2b632', '#2fa36b'][n]));
      this.block(cx - 15, cz - 6, cx + 15, cz + 6);
    } else if (id === 'bell_tower') {
      // a Spanish Colonial bell tower with a tiled dome
      B.solid('p:stone', cx - 7, 0.3, cz - 7, cx + 7, 22, cz + 7, col('#efe3cc'));
      B.solid('p:stone', cx - 5.5, 22, cz - 5.5, cx + 5.5, 38, cz + 5.5, col('#f3e8d2'));
      B.solid('p:stone', cx - 4.2, 38, cz - 4.2, cx + 4.2, 48, cz + 4.2, col('#eadcc0'));
      const oct = new THREE.CylinderGeometry(3.2, 3.6, 6, 8); B.geom('p:stone', oct, M(cx, 51, cz), col('#f0e4cc')); oct.dispose();
      const dome = new THREE.SphereGeometry(3.4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2); B.geom('p:stone', dome, M(cx, 54, cz), col('#2f7f9d')); dome.dispose();
      const lan = new THREE.ConeGeometry(0.8, 5, 8); B.geom('p:metal', lan, M(cx, 59.5, cz), col('#d9a441')); lan.dispose();
      for (const [ox, oz] of [[0, -5.6], [0, 5.6], [-5.6, 0], [5.6, 0]]) B.solid('p:dark', cx + ox - (ox ? 0.1 : 1.4), 28, cz + oz - (oz ? 0.1 : 1.4), cx + ox + (ox ? 0.1 : 1.4), 34, cz + oz + (oz ? 0.1 : 1.4), col('#2a2622'));
      this.block(cx - 7, cz - 7, cx + 7, cz + 7);
    } else if (id === 'observatory') {
      // a hilltop observatory: long white hall, a big central dome and two small ones
      B.solid('p:stone', cx - 30, 0.3, cz - 14, cx + 30, 3, cz + 14, col('#c9bfa8'));
      B.solid('p:stone', cx - 24, 3, cz - 6, cx + 24, 14, cz + 6, col('#f2efe6'));
      const big = new THREE.SphereGeometry(10, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); B.geom('p:metal', big, M(cx, 14, cz), col('#3c4652')); big.dispose();
      for (const ox of [-21, 21]) { const sm = new THREE.SphereGeometry(4.6, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2); B.geom('p:metal', sm, M(cx + ox, 14, cz), col('#3c4652')); sm.dispose(); B.solid('p:stone', cx + ox - 5, 3, cz - 5, cx + ox + 5, 14, cz + 5, col('#f2efe6')); }
      this.block(cx - 26, cz - 8, cx + 26, cz + 8);
    } else if (id === 'glass_pyramid') {
      // a lakefront music hall: glass pyramid against a white tower
      const py = new THREE.ConeGeometry(26, 34, 4); py.rotateY(Math.PI / 4); B.geom('p:glass', py, M(cx - 6, 17.3, cz), col('#9fbfd6')); py.dispose();
      B.solid('p:stone', cx + 10, 0.3, cz - 8, cx + 22, 48, cz + 8, col('#f3f2ee'));
      B.solid('p:stone', cx + 2, 30, cz - 5, cx + 16, 38, cz + 5, col('#e6e4de'));
      this.block(cx - 24, cz - 19, cx + 22, cz + 19);
    } else if (id === 'pier' || id === 'marina') {
      const pier = id === 'pier';
      B.solid('p:stone', cx - (pier ? 4 : 25), 0.3, cz - (pier ? 30 : 5), cx + (pier ? 4 : 25), 1, cz + (pier ? 30 : 5), col('#8b6b4a'));
      if (!pier) for (let k = 0; k < 6; k++) { const bx = cx - 20 + k * 8; B.solid('p:stone', bx - 1.3, 0.3, cz + 5, bx + 1.3, 1.5, cz + 13, col('#f4f2ec')); B.solid('p:metal', bx - 0.05, 1.5, cz + 9, bx + 0.05, 10, cz + 9.1, col('#d0d0d0')); }
      else { const w = new THREE.TorusGeometry(9, 0.6, 6, 24); B.geom('p:metal', w, M(cx, 14, cz - 20), col('#c0392b')); w.dispose(); }
      void r;
    }
  }

  // ---------- the obelisk ----------
  obelisk(cx: number, cz: number) {
    const B = this.B;
    // a low grass mound with a round paved plaza and a ring of flags
    const mound = new THREE.CylinderGeometry(24, 34, 1.6, 48, 1); B.geom('x:grass', mound, M(cx, 1.05, cz), W); mound.dispose();
    this.disc('p:stone', cx, cz, 24, 1.86, col('#ddd6c6'), 48);
    this.disc('x:gravel', cx, cz, 34, 0.32, col('#e6dcc6'), 48, 28);
    for (let k = 0; k < 50; k++) {
      const a = k / 50 * Math.PI * 2, x = cx + Math.cos(a) * 21, z = cz + Math.sin(a) * 21;
      B.solid('p:metal', x - 0.06, 1.85, z - 0.06, x + 0.06, 11, z + 0.06, col('#e8e8e8'));
      // flags stream out with the wind, east
      B.quad('p:stone', [x, 11, z], [x + 2.2, 10.9, z + 0.3], [x + 2.2, 9.6, z + 0.3], [x, 9.7, z], [0, 0, 1, 0, 1, 1, 0, 1], col(k % 2 ? '#b22234' : '#f4f2ee'), [0, 0, 1]);
      B.quad('p:stone', [x, 11, z], [x + 2.2, 10.9, z + 0.3], [x + 2.2, 9.6, z + 0.3], [x, 9.7, z], [0, 0, 1, 0, 1, 1, 0, 1], col(k % 2 ? '#1f3a6b' : '#f4f2ee'), [0, 0, -1]);
    }
    // the shaft: tapered, its lower third a shade warmer (built in two campaigns)
    const y0 = 1.86, H = 150, b0 = 8.6, b1 = 5.4, split = 46;
    const ring = (ya: number, yb: number, ra: number, rb: number, c: THREE.Color) => {
      const P = (rad: number, y: number, k: number): V3 => [cx + [-1, 1, 1, -1][k] * rad, y, cz + [-1, -1, 1, 1][k] * rad];
      for (let k = 0; k < 4; k++) {
        const k2 = (k + 1) % 4, a = P(ra, ya, k), b = P(ra, ya, k2), c2 = P(rb, yb, k2), d = P(rb, yb, k);
        const L = ra * 2, nx = [0, 1, 0, -1][k], nz = [-1, 0, 1, 0][k];
        B.quad('f:marble', a, b, c2, d, [0, ya / 6, L / 6, ya / 6, L / 6, yb / 6, 0, yb / 6], c, [nx, 0.03, nz]);
      }
    };
    const rad = (y: number) => (b0 + (b1 - b0) * (y / H)) / 2;
    ring(y0, y0 + split, rad(0), rad(split), col('#efe3cf'));
    ring(y0 + split, y0 + H, rad(split), rad(H), col('#f6f2ea'));
    const py = new THREE.ConeGeometry(b1 / 2 * Math.SQRT2, 9, 4, 1); py.rotateY(Math.PI / 4);
    B.geom('f:marble', py, M(cx, y0 + H + 4.5, cz), col('#f6f2ea')); py.dispose();
    // two red aircraft lights near the top
    B.solid('p:emissive', cx - 0.3, y0 + H - 3, cz - b1 / 2 - 0.05, cx + 0.3, y0 + H - 2.4, cz - b1 / 2 + 0.05, col('#ff3a2a'));
    this.block(cx - 31, cz - 31, cx + 31, cz + 31);
  }

  // ---------- the capitol ----------
  capitol(cx: number, cz: number, scale = 1) {
    const B = this.B, s = scale, marble = col('#f2efe6'), trim = col('#f6f3ec');
    this.bld.setChunk(cx, cz);
    // the hill: a raised lawn terrace with a stone retaining wall and grand stairs on the west front
    const hill = 4.5 * s, tw = 72 * s, td = 150 * s;
    if (s >= 1) {
      const g = new THREE.PlaneGeometry(162, 162, 48, 48); g.rotateX(-Math.PI / 2);
      const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), d = Math.max(Math.abs(x) / (tw / 2 + 4), Math.abs(z) / (td / 2 + 4));
        const t = Math.max(0, Math.min(1, (1.4 - d) / 0.4)); p.setY(i, 0.3 + hill * t * t * (3 - 2 * t));
      }
      g.computeVertexNormals();
      const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 13, uv.getY(i) * 13);
      B.geom('x:grass', g, M(cx, 0, cz), W); g.dispose();
      // terrace paving
      this.patch('p:stone', cx - tw / 2 - 2, cz - td / 2 - 2, cx + tw / 2 + 2, cz + td / 2 + 2, hill + 0.31, 4, col('#d8d1c0'));
      // retaining wall with balustrade
      B.fbox(cx - tw / 2 - 2, cz - td / 2 - 2, cx + tw / 2 + 2, cz + td / 2 + 2, 0.2, hill + 0.3, ['f:marble_shade', 'f:marble_shade', 'f:marble_shade', 'f:marble_shade'], null, { ...FAC, tile: 4 }, W);
      B.solid('p:stone', cx - tw / 2 - 2.3, hill + 0.3, cz - td / 2 - 2.3, cx + tw / 2 + 2.3, hill + 1.3, cz - td / 2 - 1.7, trim);
      B.solid('p:stone', cx - tw / 2 - 2.3, hill + 0.3, cz + td / 2 + 1.7, cx + tw / 2 + 2.3, hill + 1.3, cz + td / 2 + 2.3, trim);
      B.solid('p:stone', cx + tw / 2 + 1.7, hill + 0.3, cz - td / 2 - 2.3, cx + tw / 2 + 2.3, hill + 1.3, cz + td / 2 + 2.3, trim);
      // grand stairs down the west side to the Mall
      for (let k = 0; k < 15; k++) { const y = k * 0.3, out = (15 - k) * 0.55; B.solid('p:stone', cx - tw / 2 - 2 - out, y, cz - 20, cx - tw / 2 - 1.9, y + 0.3, cz + 20, col('#e4ddcc')); }
      B.solid('p:stone', cx - tw / 2 - 2.3, hill + 0.3, cz - td / 2 - 2.3, cx - tw / 2 - 1.7, hill + 1.3, cz - 20, trim);
      B.solid('p:stone', cx - tw / 2 - 2.3, hill + 0.3, cz + 20, cx - tw / 2 - 1.7, hill + 1.3, cz + td / 2 + 2.3, trim);
      // walks across the grounds and some big old trees
      this.path(cx - 81, cz, cx - tw / 2 - 10, cz, 10, 0.33);
      this.path(cx + tw / 2 + 3, cz, cx + 81, cz, 8, 0.33);
      const r = rng(77);
      for (let k = 0; k < 40; k++) {
        const a = r() * Math.PI * 2, x = cx + Math.cos(a) * (60 + r() * 18), z = cz + Math.sin(a) * (70 + r() * 8);
        if (Math.abs(x - cx) > 76 || Math.abs(z - cz) > 76 || (Math.abs(z - cz) < 12)) continue;
        if (Math.abs(x - cx) < tw / 2 + 8 && Math.abs(z - cz) < td / 2 + 8) continue;
        this.trees.add(x, z, 1.1 + r() * 0.4, k % 4 === 0 ? 1 : 0);
      }
    }
    const y0 = s >= 1 ? hill + 0.3 : 0.2;
    const f = (yb: number) => ({ ...FAC, bay: 3.6 * s, floor: 5.5 * s, yBase: yb, uOff: 0.25, vOff: 0 });
    const S4 = ['f:limestone_w', 'f:limestone_w', 'f:limestone_w', 'f:limestone_w'];
    // central block, connectors and two wings; long axis north-south (z), the main front faces west (-x)
    const parts: [number, number, number, number, number][] = [[0, 0, 44, 60, 24], [0, -40, 30, 20, 20], [0, 40, 30, 20, 20], [0, -60, 40, 34, 22], [0, 60, 40, 34, 22]];
    for (const [ox, oz, w, d, h] of parts) {
      const x0 = cx + (ox - w / 2) * s, x1 = cx + (ox + w / 2) * s, z0 = cz + (oz - d / 2) * s, z1 = cz + (oz + d / 2) * s, hh = h * s;
      // a rusticated ground storey, a giant-order main storey, an attic with a balustrade
      B.fbox(x0, z0, x1, z1, y0, y0 + 6 * s, ['f:granite', 'f:granite', 'f:granite', 'f:granite'], null, { ...f(y0), floor: 3 * s }, col('#f4efe4'));
      B.fbox(x0, z0, x1, z1, y0 + 6 * s, y0 + hh - 3 * s, S4, null, f(y0 + 6 * s), marble);
      B.solid('p:stone', x0 - 0.6 * s, y0 + hh - 3 * s, z0 - 0.6 * s, x1 + 0.6 * s, y0 + hh - 1.8 * s, z1 + 0.6 * s, trim);
      B.solid('p:stone', x0 - 0.2, y0 + hh - 1.8 * s, z0 - 0.2, x1 + 0.2, y0 + hh, z1 + 0.2, marble);
      this.patch('f:roof', x0, z0, x1, z1, y0 + hh + 0.01, 6, col('#c8c2b4'));
      // balusters as a row of small posts on the attic edge
      for (const [ax, az, bx, bz] of [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]]) {
        const L = Math.hypot(bx - ax, bz - az), n = Math.floor(L / 1.2);
        for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; B.solid('p:stone', x - 0.15, y0 + hh, z - 0.15, x + 0.15, y0 + hh + 1.1 * s, z + 0.15, trim); }
        B.solid('p:stone', Math.min(ax, bx) - 0.2, y0 + hh + 1.1 * s, Math.min(az, bz) - 0.2, Math.max(ax, bx) + 0.2, y0 + hh + 1.4 * s, Math.max(az, bz) + 0.2, trim);
      }
    }
    // porticos: the central one on the west front and on each wing
    const P = (oz: number, w: number, d: number, h: number, wid: number, n: number) => this.bld.portico({ x0: cx - w / 2 * s, z0: cz + (oz - d / 2) * s, x1: cx + w / 2 * s, z1: cz + (oz + d / 2) * s }, 3, wid * s, y0 + (h - 3) * s, y0, trim, true, 7 * s, n);
    P(0, 44, 60, 24, 34, 8); P(-60, 40, 34, 22, 22, 6); P(60, 40, 34, 22, 22, 6);
    // east front portico too
    this.bld.portico({ x0: cx - 22 * s, z0: cz - 30 * s, x1: cx + 22 * s, z1: cz + 30 * s }, 1, 40 * s, y0 + 21 * s, y0, trim, true, 6 * s, 10);
    // the rotunda: a drum ringed by a peristyle, an attic drum, a ribbed dome, a lantern and a statue
    const dy = y0 + 24 * s, R = 16 * s;
    const drum = new THREE.CylinderGeometry(R, R, 18 * s, 48, 1, true);
    const dUV = drum.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < dUV.count; i++) dUV.setXY(i, dUV.getX(i) * 4, dUV.getY(i) * 0.75);
    B.geom('f:arched_lime', drum, M(cx, dy + 9 * s, cz), marble); drum.dispose();
    B.geom('p:stone', new THREE.CylinderGeometry(R + 4 * s, R + 4.5 * s, 1.2 * s, 48), M(cx, dy + 0.6 * s, cz), trim);
    const nc = 32, cyl = new THREE.CylinderGeometry(0.55 * s, 0.65 * s, 14 * s, 10);
    for (let k = 0; k < nc; k++) { const a = k / nc * Math.PI * 2; B.geom('p:stone', cyl, M(cx + Math.cos(a) * (R + 3 * s), dy + 1.2 * s + 7 * s, cz + Math.sin(a) * (R + 3 * s)), trim); }
    cyl.dispose();
    B.geom('p:stone', new THREE.CylinderGeometry(R + 4 * s, R + 4 * s, 2.2 * s, 48), M(cx, dy + 16.3 * s, cz), trim);
    // balustrade ring on top of the peristyle
    B.geom('p:stone', new THREE.CylinderGeometry(R + 3.8 * s, R + 3.8 * s, 1.2 * s, 48, 1, true), M(cx, dy + 18 * s, cz), trim);
    const attic = new THREE.CylinderGeometry(R * 0.9, R * 0.92, 7 * s, 48, 1, true);
    const aUV = attic.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < aUV.count; i++) aUV.setXY(i, aUV.getX(i) * 5, aUV.getY(i) * 0.5);
    B.geom('f:arched_lime', attic, M(cx, dy + 21.5 * s, cz), marble); attic.dispose();
    B.geom('p:stone', new THREE.CylinderGeometry(R * 0.95, R * 0.95, 1 * s, 48), M(cx, dy + 25.4 * s, cz), trim);
    // dome profile: a slightly pointed ogive with ribs from vertex shading
    const prof: THREE.Vector2[] = [];
    for (let k = 0; k <= 24; k++) { const t = k / 24, a = t * Math.PI / 2; prof.push(new THREE.Vector2(R * 0.9 * Math.cos(a) * (1 - 0.06 * t), 20 * s * Math.sin(a) + 0)); }
    const dome = new THREE.LatheGeometry(prof, 64);
    const dc: number[] = []; const dp = dome.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < dp.count; i++) { const a = Math.atan2(dp.getZ(i), dp.getX(i)); const rib = Math.abs(Math.sin(a * 16)); const k = rib > 0.93 ? 1.04 : 0.95; dc.push(k, k, k); }
    dome.setAttribute('color', new THREE.Float32BufferAttribute(dc, 3));
    B.geom('p:stone', dome, M(cx, dy + 25.9 * s, cz), col('#f6f4ee')); dome.dispose();
    // small dormer windows ring in the dome
    for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * Math.PI * 2, rr2 = R * 0.78; B.solid('p:dark', cx + Math.cos(a) * rr2 - 0.5 * s, dy + 33 * s, cz + Math.sin(a) * rr2 - 0.5 * s, cx + Math.cos(a) * rr2 + 0.5 * s, dy + 35 * s, cz + Math.sin(a) * rr2 + 0.5 * s, col('#3a4048')); }
    const lan = new THREE.CylinderGeometry(3 * s, 3.2 * s, 7 * s, 16); B.geom('f:arched_lime', lan, M(cx, dy + 49 * s, cz), marble); lan.dispose();
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; B.solid('p:stone', cx + Math.cos(a) * 3.6 * s - 0.2, dy + 45.5 * s, cz + Math.sin(a) * 3.6 * s - 0.2, cx + Math.cos(a) * 3.6 * s + 0.2, dy + 52 * s, cz + Math.sin(a) * 3.6 * s + 0.2, trim); }
    const cap = new THREE.SphereGeometry(3.6 * s, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2); B.geom('p:stone', cap, M(cx, dy + 52.5 * s, cz), trim); cap.dispose();
    const ped = new THREE.CylinderGeometry(0.8 * s, 1 * s, 2.5 * s, 10); B.geom('p:stone', ped, M(cx, dy + 56.5 * s, cz), trim); ped.dispose();
    const fig = new THREE.CylinderGeometry(0.35 * s, 0.75 * s, 5 * s, 8); B.geom('p:metal', fig, M(cx, dy + 60 * s, cz), col('#4a5048')); fig.dispose();
    const head = new THREE.SphereGeometry(0.55 * s, 8, 6); B.geom('p:metal', head, M(cx, dy + 63 * s, cz), col('#4a5048')); head.dispose();
    // flags over each wing
    for (const oz of [-60, 60]) { const x = cx, z = cz + oz * s; B.solid('p:metal', x - 0.08, y0 + 22 * s, z - 0.08, x + 0.08, y0 + 32 * s, z + 0.08, col('#ddd')); B.quad('p:stone', [x, y0 + 32 * s, z], [x + 4 * s, y0 + 31.8 * s, z], [x + 4 * s, y0 + 29.6 * s, z], [x, y0 + 29.8 * s, z], [0, 0, 1, 0, 1, 1, 0, 1], col('#b22234')); }
    // the hill and everything on it (cars cannot climb it)
    if (s >= 1) this.block(cx - (tw / 2 + 4) * 1.4 - 8.5, cz - Math.min(81, (td / 2 + 4) * 1.4), cx + (tw / 2 + 4) * 1.4, cz + Math.min(81, (td / 2 + 4) * 1.4));
    else this.block(cx - (tw / 2 + 3), cz - (td / 2 + 3), cx + tw / 2 + 3, cz + td / 2 + 3);
  }

  // ---------- the five-sided headquarters ----------
  pentagon(cx: number, cz: number, R: number) {
    const B = this.B; this.bld.setChunk(cx, cz);
    const poly = (rad: number, rot = -Math.PI / 2): [number, number][] => { const p: [number, number][] = []; for (let k = 0; k < 5; k++) { const a = rot - k / 5 * Math.PI * 2; p.push([cx + Math.cos(a) * rad, cz + Math.sin(a) * rad]); } return p; };
    // pentagon(k) above is clockwise in x/z (z down when seen from above = CCW on screen): build CCW from above for prism()
    const ccw = (rad: number) => poly(rad).reverse();
    // parking around it
    const half = R / 0.42 / 2;
    this.patch('x:parking', cx - half + 4.5, cz - half + 4.5, cx + half - 4.5, cz + half - 4.5, 0.22, 16);
    // a ring road / lawn band hugging the building
    const lawnR = R * 1.12;
    { const sh = new THREE.Shape(poly(lawnR).map(p => new THREE.Vector2(p[0] - cx, -(p[1] - cz)))); const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2);
      const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 12, uv.getY(i) / 12); B.geom('x:grass', g, M(cx, 0.26, cz), W); g.dispose(); }
    const H = 23, rings = [[1, 0.885], [0.84, 0.725], [0.68, 0.565], [0.52, 0.405]] as [number, number][];
    const f = { ...FAC, bay: 2.9, floor: H / 5, yBase: 0.25 };
    rings.forEach(([o, i], k) => {
      const outer = ccw(R * o), inner = ccw(R * i);
      B.prism(outer, 0.25, H, k === 0 ? 'f:limestone@0.5' : 'f:precast@0.5', null, f, k === 0 ? col('#f0ebe0') : col('#e6e2da'), [inner]);
      // pitched slate roof band: a flat roof with a darker centre strip reads like the real thing from above
      const sh = new THREE.Shape(poly(R * o).map(p => new THREE.Vector2(p[0] - cx, -(p[1] - cz)))); sh.holes.push(new THREE.Path(poly(R * i).map(p => new THREE.Vector2(p[0] - cx, -(p[1] - cz)))));
      const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv as THREE.BufferAttribute; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) / 6, uv.getY(q) / 6);
      B.geom('f:slate', g, M(cx, H, cz), col('#8a9098')); g.dispose();
      const mid = (o + i) / 2, sh2 = new THREE.Shape(poly(R * (mid + 0.02)).map(p => new THREE.Vector2(p[0] - cx, -(p[1] - cz)))); sh2.holes.push(new THREE.Path(poly(R * (mid - 0.02)).map(p => new THREE.Vector2(p[0] - cx, -(p[1] - cz)))));
      const g2 = new THREE.ShapeGeometry(sh2); g2.rotateX(-Math.PI / 2); B.geom('f:slate', g2, M(cx, H + 1.4, cz), col('#6a7078')); g2.dispose();
      // light-well walls are plain: the outer face of inner rings
    });
    // ten radial corridors tie the rings together across the light wells
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 - (k / 10) * Math.PI * 2 - Math.PI / 10 * (k % 2 ? 0 : 1);
      const ca = Math.cos(a), sa = Math.sin(a), w = 4;
      const p0 = R * 0.405 * Math.cos(Math.PI / 5), p1 = R * 0.885 * Math.cos(Math.PI / 5);
      const pts: [number, number][] = [[cx + ca * p0 - sa * w / 2, cz + sa * p0 + ca * w / 2], [cx + ca * p1 - sa * w / 2, cz + sa * p1 + ca * w / 2], [cx + ca * p1 + sa * w / 2, cz + sa * p1 - ca * w / 2], [cx + ca * p0 + sa * w / 2, cz + sa * p0 - ca * w / 2]];
      B.prism(pts, 0.25, H - 4, 'f:precast@0.5', 'f:roof', f, col('#e2ded6'));
    }
    // the central courtyard: lawn, walks and a little pavilion
    const ci = poly(R * 0.405);
    { const sh = new THREE.Shape(ci.map(p => new THREE.Vector2(p[0] - cx, -(p[1] - cz)))); const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 12, uv.getY(i) / 12); B.geom('x:grass', g, M(cx, 0.3, cz), W); g.dispose(); }
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 - k / 5 * Math.PI * 2 + Math.PI / 5; this.path(cx, cz, cx + Math.cos(a) * R * 0.33, cz + Math.sin(a) * R * 0.33, 2.4, 0.34); }
    B.fbox(cx - 3, cz - 3, cx + 3, cz + 3, 0.3, 3.2, ['f:stucco', 'f:stucco', 'f:stucco', 'f:stucco'], null, { ...FAC, bay: 2, floor: 3 }, W);
    const roof = new THREE.ConeGeometry(4.6, 2, 4); roof.rotateY(Math.PI / 4); B.geom('f:roof_tile', roof, M(cx, 4.2, cz), col('#3f6a5a')); roof.dispose();
    const rnd = rng(55); for (let k = 0; k < 12; k++) { const a = rnd() * 6.28, d = 8 + rnd() * R * 0.18; this.trees.add(cx + Math.cos(a) * d, cz + Math.sin(a) * d, 0.9 + rnd() * 0.3, k % 3 ? 0 : 2); }
    // a columned entrance on the side facing the river (west)
    const a = Math.PI; const ex = cx + Math.cos(a) * R * Math.cos(Math.PI / 5), ez = cz;
    void ex; void ez;
    // trees around the lawn band
    for (let k = 0; k < 30; k++) { const t = k / 30 * Math.PI * 2, d = R * 1.07; this.trees.add(cx + Math.cos(t) * d, cz + Math.sin(t) * d, 0.9, 2); }
    // parked cars in the lots: simple boxes in rows
    const cc = ['#7a2a26', '#2c3e58', '#c8c8c4', '#1e2024', '#6d7278', '#e8e6e0', '#3d5a44'];
    for (let x = cx - half + 8; x < cx + half - 8; x += 2.67) for (const zz of [cz - half + 8, cz + half - 12]) for (const dz of [0, 5, 16 / 256 * 176 - 0, 16 / 256 * 176 + 5]) {
      const z = zz + dz - 2; if (rnd() < 0.35) continue; if (Math.hypot(x - cx, z - cz) < R * 1.15) continue;
      B.solid('p:metal', x - 0.9, 0.25, z - 2.1, x + 0.9, 1.6, z + 2.1, col(cc[Math.floor(rnd() * cc.length)]));
    }
    this.block(cx - R * 0.98, cz - R * 0.98, cx + R * 0.98, cz + R * 0.98);
  }

  // ---------- the museum castle ----------
  castle(cx: number, cz: number) {
    const B = this.B, sand = col('#ffffff'), S4 = ['f:arched_sand', 'f:arched_sand', 'f:arched_sand', 'f:arched_sand'];
    const f = (yb: number) => ({ ...FAC, bay: 3.2, floor: 4.5, yBase: yb, uOff: 0.1, vOff: 0 });
    const roofC = col('#5a5f66');
    // main hall with a steep gable roof (long axis east-west)
    const hall = (x0: number, z0: number, x1: number, z1: number, h: number, ridge: number) => {
      B.fbox(x0, z0, x1, z1, 0.3, h, S4, null, f(0.3), sand);
      const zm = (z0 + z1) / 2, Y = h + ridge;
      B.quad('f:slate', [x1 + 0.4, h, z0 - 0.4], [x0 - 0.4, h, z0 - 0.4], [x0 - 0.4, Y, zm], [x1 + 0.4, Y, zm], [0, 0, (x1 - x0) / 4, 0, (x1 - x0) / 4, 2, 0, 2], roofC, [0, 1, -1]);
      B.quad('f:slate', [x0 - 0.4, h, z1 + 0.4], [x1 + 0.4, h, z1 + 0.4], [x1 + 0.4, Y, zm], [x0 - 0.4, Y, zm], [0, 0, (x1 - x0) / 4, 0, (x1 - x0) / 4, 2, 0, 2], roofC, [0, 1, 1]);
      for (const x of [x0, x1]) B.quad('f:sandstone', [x, h, z0], [x, h, z1], [x, Y, zm], [x, Y, zm], [z0 / 6, h / 6, z1 / 6, h / 6, zm / 6, Y / 6, zm / 6, Y / 6], sand, [x === x0 ? -1 : 1, 0, 0]);
      this.block(x0, z0, x1, z1);
    };
    const tower = (x: number, z: number, w: number, h: number, spire: number, oct = false) => {
      if (oct) {
        const pts: [number, number][] = []; for (let k = 0; k < 8; k++) { const a = -(k + 0.5) / 8 * Math.PI * 2; pts.push([x + Math.cos(a) * w / 2, z + Math.sin(a) * w / 2]); }
        B.prism(pts, 0.3, h, 'f:arched_sand', null, f(0.3), sand);
        const sp = new THREE.ConeGeometry(w / 2 + 0.4, spire, 8); sp.rotateY(Math.PI / 8); B.geom('f:slate', sp, M(x, h + spire / 2, z), roofC); sp.dispose();
      } else {
        B.fbox(x - w / 2, z - w / 2, x + w / 2, z + w / 2, 0.3, h, S4, null, f(0.3), sand);
        if (spire > 0) { const sp = new THREE.ConeGeometry(w / 2 * Math.SQRT2 + 0.3, spire, 4); sp.rotateY(Math.PI / 4); B.geom('f:slate', sp, M(x, h + spire / 2, z), roofC); sp.dispose(); }
        else { // crenellated top
          B.solid('p:stone', x - w / 2 - 0.4, h, z - w / 2 - 0.4, x + w / 2 + 0.4, h + 0.6, z + w / 2 + 0.4, col('#8e4436'));
          for (let k = 0; k < 4; k++) for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const t = -w / 2 + (k + 0.5) * w / 4, px = x + (dx ? dx * (w / 2) : t), pz = z + (dz ? dz * (w / 2) : t); B.solid('p:stone', px - 0.5, h + 0.6, pz - 0.5, px + 0.5, h + 1.8, pz + 0.5, col('#8e4436')); }
          this.patch('f:roof', x - w / 2, z - w / 2, x + w / 2, z + w / 2, h + 0.62, 4);
        }
      }
      this.block(x - w / 2, z - w / 2, x + w / 2, z + w / 2);
    };
    hall(cx - 26, cz - 8, cx + 14, cz + 8, 13, 8);
    hall(cx + 14, cz - 6, cx + 30, cz + 6, 10, 6);
    hall(cx - 34, cz - 6, cx - 26, cz + 6, 9, 5);
    tower(cx - 6, cz - 9.5, 8, 30, 12);              // the tall front tower over the entrance
    tower(cx + 6, cz + 9, 6.5, 36, 0);               // the keep, crenellated
    tower(cx - 26, cz + 7, 6, 22, 8, true);          // octagonal stair tower
    tower(cx + 14, cz - 8, 4.5, 20, 7);
    tower(cx + 30, cz + 5, 5, 18, 0);
    tower(cx - 34, cz - 6, 4, 15, 6, true);
    // a carriage porch at the entrance
    B.fbox(cx - 9, cz - 15, cx - 3, cz - 13.5, 0.3, 5.5, ['f:arched_sand', 'f:arched_sand', 'f:arched_sand', 'f:arched_sand'], 'f:roof', { ...FAC, bay: 3, floor: 5.5, yBase: 0.3, vOff: 0.5 }, sand);
    // a parterre garden in front
    this.patch('x:gravel', cx - 30, cz - 22, cx + 30, cz - 16, 0.32, 4);
    for (let k = 0; k < 6; k++) { const x = cx - 25 + k * 10; this.patch('x:grass', x - 3.5, cz - 21, x + 3.5, cz - 17, 0.33, 6, col('#b8d090')); this.disc('p:stone', x, cz - 19, 1.1, 0.34, col(['#c0392b', '#e8a03a', '#d86a9a'][k % 3])); }
  }

  /** a plain classical museum block on the Mall */
  museum(cx: number, cz: number, c: string) {
    const B = this.B, w = 56, d = 26, h = 17;
    const fp = { x0: cx - w / 2, z0: cz - d / 2, x1: cx + w / 2, z1: cz + d / 2 };
    B.fbox(fp.x0, fp.z0, fp.x1, fp.z1, 0.3, h, ['f:limestone_w', 'f:limestone_w', 'f:limestone_w', 'f:limestone_w'], null, { ...FAC, bay: 4, floor: 5.4, yBase: 0.3 }, col(c));
    this.bld.cornice(fp, h, 0.8, 1.2, col('#ece6d8')); this.bld.parapet(fp, h + 1.2, 0.8, 0.3, col('#ece6d8'));
    // a low dome over the centre and a portico facing the Mall
    const dome = new THREE.SphereGeometry(9, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(1, 0.6, 1); B.geom('f:copper', dome, M(cx, h + 1.4, cz), col('#86a898')); dome.dispose();
    const drum = new THREE.CylinderGeometry(9.2, 9.2, 2.4, 32); B.geom('p:stone', drum, M(cx, h + 1.2, cz), col('#ece6d8')); drum.dispose();
    this.bld.portico(fp, cz < 279 ? 2 : 0, 22, h, 1.5, col('#f0ebe0'), true, 5, 8);
    this.block(fp.x0, fp.z0, fp.x1, fp.z1);
  }

  // ---------- the memorial ----------
  memorial(cx: number, cz: number) {
    const B = this.B, w = 44, d = 28, base = 4.2, colH = 13, marble = col('#f4f1ea');
    // stepped platform
    for (let k = 0; k < 12; k++) { const g = (12 - k) * 0.5, y = k * base / 12; B.solid('p:stone', cx - w / 2 - g, y + 0.3, cz - d / 2 - g, cx + w / 2 + g, y + 0.3 + base / 12, cz + d / 2 + g, col('#e8e2d4')); }
    const y0 = base + 0.3;
    // cella
    B.fbox(cx - w / 2 + 5, cz - d / 2 + 5, cx + w / 2 - 5, cz + d / 2 - 5, y0, y0 + colH + 2.5, ['f:marble', 'f:marble', 'f:marble', 'f:marble'], null, { ...FAC, tile: 4 }, marble);
    // the open front: a dark recess where the statue sits, facing +z (toward the obelisk)
    B.solid('p:dark', cx - 7, y0, cz + d / 2 - 5.02, cx + 7, y0 + colH - 1, cz + d / 2 - 4.98, col('#4a463e'));
    B.solid('p:stone', cx - 2, y0, cz + 1, cx + 2, y0 + 2, cz + 4, col('#e2dccd'));
    B.solid('p:stone', cx - 1.6, y0 + 2, cz + 1.4, cx + 1.6, y0 + 7, cz + 3.6, col('#d8d2c4'));
    // peristyle: columns all round
    const cyl = new THREE.CylinderGeometry(0.85, 1.0, colH, 16); cyl.translate(0, colH / 2, 0);
    const capG = new THREE.BoxGeometry(2.3, 0.6, 2.3); capG.translate(0, colH, 0);
    const nx = 12, nz = 8;
    for (let i = 0; i < nx; i++) for (const z of [cz - d / 2 + 1.6, cz + d / 2 - 1.6]) { const x = cx - w / 2 + 1.6 + i * (w - 3.2) / (nx - 1); B.geom('p:stone', cyl, M(x, y0, z), marble); B.geom('p:stone', capG, M(x, y0, z), marble); }
    for (let k = 1; k < nz - 1; k++) for (const x of [cx - w / 2 + 1.6, cx + w / 2 - 1.6]) { const z = cz - d / 2 + 1.6 + k * (d - 3.2) / (nz - 1); B.geom('p:stone', cyl, M(x, y0, z), marble); B.geom('p:stone', capG, M(x, y0, z), marble); }
    cyl.dispose(); capG.dispose();
    // entablature, frieze band and a tall attic set back
    const ey = y0 + colH + 0.6;
    B.solid('p:stone', cx - w / 2, ey, cz - d / 2, cx + w / 2, ey + 1.4, cz + d / 2, col('#f0ece4'));
    B.solid('p:stone', cx - w / 2 - 0.2, ey + 1.4, cz - d / 2 - 0.2, cx + w / 2 + 0.2, ey + 2.8, cz + d / 2 + 0.2, col('#e6e0d2'));
    B.solid('p:stone', cx - w / 2 - 0.5, ey + 2.8, cz - d / 2 - 0.5, cx + w / 2 + 0.5, ey + 3.4, cz + d / 2 + 0.5, col('#f4f1ea'));
    B.solid('p:stone', cx - w / 2 + 3, ey + 3.4, cz - d / 2 + 3, cx + w / 2 - 3, ey + 7, cz + d / 2 - 3, marble);
    B.solid('p:stone', cx - w / 2 + 2.6, ey + 7, cz - d / 2 + 2.6, cx + w / 2 - 2.6, ey + 7.6, cz + d / 2 - 2.6, col('#f0ece4'));
    // reflecting pool toward the obelisk
    const pz0 = cz + d / 2 + 9, pz1 = cz + 48;
    B.solid('p:stone', cx - 9, 0.2, pz0, cx + 9, 0.55, pz1, col('#d8d2c4'));
    this.patch('x:noshadow-water', cx - 8, pz0 + 0.8, cx + 8, pz1 - 0.8, 0.5, 8, col('#58809e'));
    this.path(cx - 13, pz0, cx - 13, pz1, 4, 0.33); this.path(cx + 13, pz0, cx + 13, pz1, 4, 0.33);
    for (let z = pz0 + 2; z < pz1; z += 7) { this.trees.add(cx - 18, z, 1.1, 1); this.trees.add(cx + 18, z, 1.1, 1); }
    this.block(cx - w / 2 - 6, cz - d / 2 - 6, cx + w / 2 + 6, cz + d / 2 + 6);
    this.block(cx - 9, pz0, cx + 9, pz1);
  }

  // ---------- the rail station ----------
  station(x0: number, z0: number, B0: number) {
    const B = this.B, SW = 4.5, X0 = x0 + SW, X1 = x0 + B0 - SW, Z0 = z0 + SW, Z1 = z0 + B0 - SW;
    this.bld.setChunk(x0 + B0 / 2, z0 + B0 / 2);
    const cx = (X0 + X1) / 2, stone = col('#ece6d8'), trim = col('#f4efe4');
    const A4 = ['f:arched_lime@0.7', 'f:arched_lime@0.7', 'f:arched_lime@0.7', 'f:arched_lime@0.7'];
    const front = Z0 + 6; // the main front faces south (-z), toward the Capitol
    // wings: two storeys of arches
    B.fbox(X0, front, X1, front + 22, 0.25, 16, A4, null, { ...FAC, bay: 4.2, floor: 7.8, yBase: 0.25 }, stone);
    this.bld.cornice({ x0: X0, z0: front, x1: X1, z1: front + 22 }, 16, 0.8, 1.2, trim);
    this.bld.parapet({ x0: X0, z0: front, x1: X1, z1: front + 22 }, 17.2, 1.2, 0.4, trim);
    // central pavilion: a triumphal arch front with three giant arches
    const pw = 30, ph = 26;
    const LP = 'f:limestone_plain', archTop = 18 - 3.5 + 0.25;
    B.fbox(cx - pw / 2, front - 4, cx + pw / 2, front + 22, 0.25, ph, [null, LP, LP, LP], 'f:roof', { ...FAC, tile: 6 }, stone);
    // the front: a spandrel wall over three arches, piers between them
    B.wall(LP, cx + pw / 2, front - 4, -1, 0, pw, archTop, ph, { ...FAC, tile: 6 }, stone);
    const edges = [cx - pw / 2, cx - 9.5 - 3.5, cx - 9.5 + 3.5, cx - 3.5, cx + 3.5, cx + 9.5 - 3.5, cx + 9.5 + 3.5, cx + pw / 2];
    for (let k = 0; k < edges.length; k += 2) B.wall(LP, edges[k + 1], front - 4, -1, 0, edges[k + 1] - edges[k], 0.25, archTop, { ...FAC, tile: 6, s0: edges[k] }, stone);
    for (let k = -1; k <= 1; k++) {
      const ax = cx + k * 9.5, aw = 7, ah = 18, y = 0.25;
      // the arch opening: a dark recess with a lit lunette window
      // a deep arch: the lit concourse glass set back inside it, with an arched lunette of mullioned glass
      B.wall('f:lobby@0.9', ax + aw / 2, front - 2.5, -1, 0, aw, y, y + ah - aw / 2, { ...FAC, bay: aw, floor: ah - aw / 2 }, W);
      for (const sx of [-1, 1]) B.solid('p:stone', ax + sx * aw / 2 - (sx > 0 ? 0 : 0.01), y, front - 4.1, ax + sx * aw / 2 + (sx > 0 ? 0.01 : 0), y + ah, front - 2.5, col('#d8d2c4'));
      B.solid('p:stone', ax - aw / 2, y + ah - aw / 2 - 0.01, front - 4.1, ax + aw / 2, y + ah - aw / 2, front - 2.5, col('#c8c2b4'), 4, true);
      const lun = new THREE.CircleGeometry(aw / 2, 20, 0, Math.PI); B.geom('f:arched_lime@0.8', lun, M(ax, y + ah - aw / 2, front - 4.06).multiply(new THREE.Matrix4().makeRotationY(Math.PI)), W); lun.dispose();
    }
    // free-standing columns in front of the pavilion piers
    const cyl = new THREE.CylinderGeometry(0.75, 0.85, 18, 14);
    for (const k of [-14, -5, 5, 14]) B.geom('p:stone', cyl, M(cx + k, 9.25, front - 5.6), trim);
    cyl.dispose();
    B.solid('p:stone', cx - pw / 2 - 0.6, 18.2, front - 6.6, cx + pw / 2 + 0.6, 20.2, front + 22, trim);
    B.solid('p:stone', cx - pw / 2, ph, front - 4.6, cx + pw / 2, ph + 0.6, front + 22, trim);
    // the great hall behind: a barrel vault in copper
    const vault = new THREE.CylinderGeometry(11, 11, 46, 32, 1, false, -Math.PI / 2, Math.PI); vault.rotateZ(Math.PI / 2); vault.scale(1, 0.55, 1);
    B.geom('f:copper', vault, M(cx, ph - 4, front + 11), col('#7aa292'), 3); vault.dispose();
    // the train shed: long low canopies over the platforms to the north
    for (let k = 0; k < 4; k++) {
      const x = X0 + 6 + k * (X1 - X0 - 12) / 3, sz0 = front + 24, sz1 = Z1 - 1;
      const c = new THREE.CylinderGeometry(4.5, 4.5, sz1 - sz0, 12, 1, true, 0, Math.PI); c.rotateX(Math.PI / 2); c.rotateZ(0); c.rotateY(0);
      const m = new THREE.Matrix4().makeRotationZ(Math.PI / 2).premultiply(new THREE.Matrix4().makeRotationY(0));
      void m;
      B.geom('p:metal', c, M(x, 7, (sz0 + sz1) / 2).multiply(new THREE.Matrix4().makeScale(1, 0.35, 1)).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 2 + Math.PI / 2)), col('#6a7480')); c.dispose();
      for (let z = sz0 + 2; z < sz1; z += 8) B.solid('p:metal', x - 0.2, 0.25, z - 0.2, x + 0.2, 7, z + 0.2, col('#3a3e42'));
    }
    // forecourt with a fountain and flags
    this.patch('p:stone', X0, Z0, X1, front - 4, 0.24, 4, col('#d8d2c4'));
    this.disc('p:stone', cx, Z0 + 1.5, 2.5, 0.3, col('#e2dccd'));
    for (const k of [-1, 1]) { const x = cx + k * 22; B.solid('p:metal', x - 0.1, 0.25, Z0 + 1, x + 0.1, 14, Z0 + 1.2, col('#ddd')); B.quad('p:stone', [x, 14, Z0 + 1.1], [x + 3, 13.8, Z0 + 1.1], [x + 3, 12, Z0 + 1.1], [x, 12.2, Z0 + 1.1], [0, 0, 1, 0, 1, 1, 0, 1], col('#b22234')); }
    this.block(X0, front - 7, X1, Z1);
  }

  // ---------- the cathedral ----------
  cathedral(cx: number, cz: number) {
    const B = this.B, stone = col('#ffffff'), G4 = ['f:gothic@0.6', 'f:gothic@0.6', 'f:gothic@0.6', 'f:gothic@0.6'];
    const roofC = col('#5c6268');
    const f = (yb: number, fl: number) => ({ ...FAC, bay: 5, floor: fl, yBase: yb, uOff: 0.125, vOff: 0 });
    const gable = (x0: number, z0: number, x1: number, z1: number, h: number, rise: number, alongX: boolean) => {
      if (alongX) {
        const zm = (z0 + z1) / 2, Y = h + rise;
        B.quad('f:slate', [x1 + 0.3, h, z0 - 0.3], [x0 - 0.3, h, z0 - 0.3], [x0 - 0.3, Y, zm], [x1 + 0.3, Y, zm], [0, 0, (x1 - x0) / 4, 0, (x1 - x0) / 4, 3, 0, 3], roofC, [0, 1, -1]);
        B.quad('f:slate', [x0 - 0.3, h, z1 + 0.3], [x1 + 0.3, h, z1 + 0.3], [x1 + 0.3, Y, zm], [x0 - 0.3, Y, zm], [0, 0, (x1 - x0) / 4, 0, (x1 - x0) / 4, 3, 0, 3], roofC, [0, 1, 1]);
        for (const x of [x0, x1]) B.quad('f:limestone_plain', [x, h, z0], [x, h, z1], [x, Y, zm], [x, Y, zm], [z0 / 6, h / 6, z1 / 6, h / 6, zm / 6, Y / 6, zm / 6, Y / 6], col('#c6c0b2'), [x === x0 ? -1 : 1, 0, 0]);
      } else {
        const xm = (x0 + x1) / 2, Y = h + rise;
        B.quad('f:slate', [x0 - 0.3, h, z0 - 0.3], [x0 - 0.3, h, z1 + 0.3], [xm, Y, z1 + 0.3], [xm, Y, z0 - 0.3], [0, 0, (z1 - z0) / 4, 0, (z1 - z0) / 4, 3, 0, 3], roofC, [-1, 1, 0]);
        B.quad('f:slate', [x1 + 0.3, h, z1 + 0.3], [x1 + 0.3, h, z0 - 0.3], [xm, Y, z0 - 0.3], [xm, Y, z1 + 0.3], [0, 0, (z1 - z0) / 4, 0, (z1 - z0) / 4, 3, 0, 3], roofC, [1, 1, 0]);
        for (const z of [z0, z1]) B.quad('f:limestone_plain', [x1, h, z], [x0, h, z], [xm, Y, z], [xm, Y, z], [x1 / 6, h / 6, x0 / 6, h / 6, xm / 6, Y / 6, xm / 6, Y / 6], col('#c6c0b2'), [0, 0, z === z0 ? -1 : 1]);
      }
    };
    // nave (east-west), lower aisles, transept
    const nx0 = cx - 32, nx1 = cx + 30, nz0 = cz - 7, nz1 = cz + 7, nh = 24;
    B.fbox(nx0, nz0, nx1, nz1, 0.3, nh, G4, null, f(0.3, 12), stone); gable(nx0, nz0, nx1, nz1, nh, 9, true);
    for (const [z0, z1] of [[nz0 - 6, nz0], [nz1, nz1 + 6]]) {
      B.fbox(nx0 + 8, z0, nx1 - 6, z1, 0.3, 12, G4, null, f(0.3, 12), stone);
      // lean-to aisle roofs
      const zin = z0 === nz0 - 6 ? z1 : z0, zout = z0 === nz0 - 6 ? z0 : z1, dir = zout < zin ? -1 : 1;
      B.quad('f:slate', [nx0 + 8, 12, zout + dir * 0.3], [nx1 - 6, 12, zout + dir * 0.3], [nx1 - 6, 15, zin], [nx0 + 8, 15, zin], [0, 0, 12, 0, 12, 1, 0, 1], roofC, [0, 1, dir]);
      // flying buttresses as slim piers with a sloped strut
      for (let x = nx0 + 12; x < nx1 - 6; x += 6) {
        B.solid('p:stone', x - 0.6, 0.3, zout - (dir < 0 ? 1.6 : 0), x + 0.6, 15, zout + (dir > 0 ? 1.6 : 0), col('#c2bcae'));
        const strut = new THREE.BoxGeometry(0.7, 0.8, 7.5); strut.rotateX(dir * 0.55);
        B.geom('p:stone', strut, M(x, 17.8, (zout + zin) / 2 + dir * 0.6 - dir * 1.5), col('#c2bcae')); strut.dispose();
        const pin = new THREE.ConeGeometry(0.6, 3, 4); B.geom('p:stone', pin, M(x, 16.5, zout + dir * 0.8), col('#c2bcae')); pin.dispose();
      }
    }
    const tx0 = cx + 6, tx1 = cx + 20;
    B.fbox(tx0, cz - 22, tx1, cz + 22, 0.3, nh, G4, null, f(0.3, 12), stone); gable(tx0, cz - 22, tx1, cz + 22, nh, 9, false);
    // apse at the east end
    const apse: [number, number][] = []; for (let k = 0; k <= 6; k++) { const a = Math.PI / 2 - k / 6 * Math.PI; apse.push([nx1 + Math.cos(a) * 7, cz - Math.sin(a) * 7]); }
    B.prism(apse.reverse(), 0.3, nh - 4, 'f:gothic@0.6', null, f(0.3, 10), stone);
    const ac = new THREE.ConeGeometry(7.6, 7, 12, 1, false, -Math.PI / 2, Math.PI); B.geom('f:slate', ac, M(nx1, nh - 4 + 3.5, cz), roofC); ac.dispose();
    // central tower over the crossing with corner pinnacles
    const ctx = (tx0 + tx1) / 2, tw = 13, th = 64;
    B.fbox(ctx - tw / 2, cz - tw / 2, ctx + tw / 2, cz + tw / 2, nh, th, G4, 'f:roof', f(nh, 10), stone);
    for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = ctx + dx * tw / 2, z = cz + dz * tw / 2; B.solid('p:stone', x - 1, nh, z - 1, x + 1, th + 1, z + 1, col('#cfc9bb')); const p = new THREE.ConeGeometry(1.2, 9, 4); p.rotateY(Math.PI / 4); B.geom('p:stone', p, M(x, th + 5.5, z), col('#cfc9bb')); p.dispose(); }
    for (let k = 0; k < 3; k++) { const x = ctx - tw / 2 + (k + 1) * tw / 4; for (const z of [cz - tw / 2, cz + tw / 2]) { const p = new THREE.ConeGeometry(0.5, 4, 4); B.geom('p:stone', p, M(x, th + 2, z), col('#cfc9bb')); p.dispose(); } }
    // west towers flanking the entrance
    for (const z of [nz0 - 3, nz1 + 3]) {
      B.fbox(nx0 - 9, z - 5, nx0 + 1, z + 5, 0.3, 46, G4, 'f:roof', f(0.3, 11.5), stone);
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = nx0 - 4 + dx * 5, zz = z + dz * 5; const p = new THREE.ConeGeometry(1, 7, 4); p.rotateY(Math.PI / 4); B.geom('p:stone', p, M(x, 49.5, zz), col('#cfc9bb')); p.dispose(); B.solid('p:stone', x - 0.8, 40, zz - 0.8, x + 0.8, 46, zz + 0.8, col('#cfc9bb')); }
    }
    // west front between the towers with a rose window and a deep portal
    B.fbox(nx0 - 4, nz0, nx0, nz1, 0.3, nh + 4, ['f:limestone_plain', 'f:limestone_plain', 'f:limestone_plain', 'f:limestone_plain'], null, { ...FAC, tile: 6 }, col('#c6c0b2'));
    const rose = new THREE.CircleGeometry(4.2, 24); rose.rotateY(-Math.PI / 2); B.geom('p:emissive', rose, M(nx0 - 4.05, 17, cz), col('#4a3a6a')); rose.dispose();
    const rr = new THREE.TorusGeometry(4.4, 0.35, 6, 24); rr.rotateY(Math.PI / 2); B.geom('p:stone', rr, M(nx0 - 4.1, 17, cz), col('#d4cec0')); rr.dispose();
    B.solid('p:dark', nx0 - 4.1, 0.3, cz - 2.2, nx0 - 4.0, 8, cz + 2.2, col('#3a2e26'));
    this.block(nx0 - 10, cz - 24, nx1 + 8, cz + 24);
    // a close: paths and lawn
    this.path(nx0 - 30, cz, nx0 - 9, cz, 5, 0.33);
  }
  /** plant trees queued by buildings (plazas, gardens) and parks, then flush everything */
  finish() {
    for (const [x, z, s, sp] of this.bld.treeSpots) this.trees.add(x, z, s, sp);
    this.bld.treeSpots = [];
    this.trees.build(this.bld.host.scene, this.bld.host.colliders);
    return this.B.flush();
  }
}
void STYLES;
