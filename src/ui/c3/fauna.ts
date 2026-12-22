// City animals (city detail bible, section 8): pigeon flocks that burst into flight when you come close (4 m on
// foot, 8 m by car), circle and land on wires or roof edges; rows of small birds on the wires; crows that hop
// about and flee to pole tops; gulls by the water; stray cats napping on dumpsters that slink away; dogs that
// run along their yard fence and bark; squirrels that dart up trees and geese grazing on the Mall; rats at
// night. Every species is one InstancedMesh with a bone-free vertex-shader rig (wing flaps, folding, head pecks,
// leg swing, tail wag driven by per-instance attributes). Animals only exist and animate within ~65 m of the
// player, and each keeps to its time of day.
import * as THREE from 'three';
import { GPU, moves } from '../gpu/core';
import { rigStage } from '../gpu/stages';
import { Kit, M4, Districts, streetCtx, rng, hash2, blobTexture, shade, type StreetHost, type Side, type V3 } from './streetkit';
import { wireAt, type Utilities, type WireSpan } from './utilities';
import type { Clutter } from './clutter';

const LIVE = 65, DROP = 85;   // materialise within LIVE m of the player, release beyond DROP m

// ---------- the rig shader ----------
const uTime = { value: 0 };
interface RigOpts { rate: number; stride: number; peck: number; headRate: number; nod: number; wag: number; rough?: number }
function rigMaterial(o: RigOpts, colorInst: boolean) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? 0.85, metalness: 0 });
  if (GPU.on) { rigStage(m, uTime, o); moves(m); return m; }
  const U = { uTime, uRate: { value: o.rate }, uStride: { value: o.stride }, uPeck: { value: o.peck }, uHeadRate: { value: o.headRate }, uNod: { value: o.nod }, uWag: { value: o.wag } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = `attribute vec4 aRig; attribute vec4 aAnim;
uniform float uTime, uRate, uStride, uPeck, uHeadRate, uNod, uWag;
mat3 rigRX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 rigRZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
mat3 rigRY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
` + sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
  vec3 rigP = position; mat3 rigR = mat3(1.0);
  {
    float part = aRig.x; vec3 pv = aRig.yzw; vec3 d = position - pv;
    float ph = aAnim.x, fly = aAnim.y, walk = aAnim.z, amp = aAnim.w, t = uTime;
    if (part > 0.5 && part < 1.5) {            // wing: folded along the body on the ground, flapping in the air
      float side = pv.z >= 0.0 ? 1.0 : -1.0;
      float a = -side * (sin(t * uRate + ph) * 0.95 * amp + 0.1 - 0.25 * (1.0 - amp) * 0.0);
      mat3 R = rigRX(a);
      vec3 ext = R * d;
      vec3 fold = vec3(d.x * 0.85 - abs(d.z) * 0.55, d.y + 0.25 * abs(pv.z) - abs(d.z) * 0.08, pv.z * 0.85 + d.z * 0.05);
      rigP = pv + mix(fold, ext, fly);
      if (fly > 0.5) rigR = R;
    } else if (part > 1.5 && part < 2.5) {     // head: pecks / grazes / barks when still, nods when walking
      float k = (1.0 - fly) * (1.0 - walk);
      float a = -uPeck * k * pow(max(0.0, sin(t * uHeadRate * (1.0 + amp * 3.0) + ph * 3.0)), 6.0);
      mat3 R = rigRZ(a);
      rigP = pv + R * d; rigR = R;
      rigP.x += walk * uNod * sin(t * uStride + ph);
      rigP.y += walk * uNod * 0.4 * cos(t * uStride * 2.0 + ph);
    } else if (part > 2.5 && part < 4.5) {     // legs: two diagonal pairs swing about the hip
      float a = sin(t * uStride + ph + (part > 3.5 ? 3.14159 : 0.0)) * 0.6 * walk;
      mat3 R = rigRZ(a); rigP = pv + R * d; rigR = R;
    } else if (part > 4.5 && part < 5.5) {     // tail: sway, faster when excited (amp)
      float a = sin(t * uWag * (1.0 + amp * 3.0) + ph) * (0.25 + amp * 0.35);
      mat3 R = rigRY(a); rigP = pv + R * d; rigR = R;
    }
  }
  objectNormal = rigR * objectNormal;`).replace('#include <begin_vertex>', 'vec3 transformed = rigP;');
  };
  m.customProgramCacheKey = () => 'c3rig' + (colorInst ? 'c' : '');
  return m;
}

// ---------- species geometry (forward +x, feet at y = 0) ----------
type WingCols = { base: string; tip: string; bar?: string };
function wing(k: Kit, x: number, y: number, len: number, chord: number, cols: WingCols, sweep = 0.25) {
  for (const s of [-1, 1]) {
    const piv: V3 = [x + 0.01, y, s * 0.04 * len / 0.3];
    const g = new THREE.SphereGeometry(1, 8, 4);
    k.add(g, M4(x - chord * 0.15, y, s * (piv[2] + len / 2), s * sweep, chord, 0.09 * chord, len / 2), (p) => {
      const tip = Math.abs(p.z) > Math.abs(piv[2]) + len * 0.78, bar = cols.bar && Math.abs(p.z) > Math.abs(piv[2]) + len * 0.2 && Math.abs(p.z) < Math.abs(piv[2]) + len * 0.4 && p.x < x - chord * 0.25;
      return new THREE.Color(tip ? cols.tip : bar ? cols.bar! : cols.base);
    }, 1, piv);
  }
}
function bird(o: { len: number; body: string; belly: string; head: string; chest?: string; beak: string; legs: string; wing: WingCols; span: number; tail: string; eye?: string }) {
  const k = new Kit(), L = o.len, s = L / 0.32, hy = 0.245 * s;
  k.ell(0, 0.14 * s, 0, 0.13 * s, 0.083 * s, 0.078 * s, shade(o.body, o.belly), 10, 6, 0, 0.15);
  k.ell(0.08 * s, 0.185 * s, 0, 0.066 * s, 0.07 * s, 0.06 * s, (p, n) => new THREE.Color(o.chest || o.body).lerp(new THREE.Color(o.belly), Math.max(0, -n.y) * 0.6), 8, 6);
  const hp: V3 = [0.075 * s, 0.2 * s, 0];
  k.ell(0.125 * s, hy, 0, 0.044 * s, 0.041 * s, 0.037 * s, o.head, 8, 6, 0, 0, 0, 2, hp);
  k.add(new THREE.ConeGeometry(0.011 * s, 0.04 * s, 6).rotateZ(-Math.PI / 2), M4(0.178 * s, hy - 0.006 * s, 0, 0, 1, 1, 1, 0, -0.15), o.beak, 2, hp);
  for (const z of [-1, 1]) k.ell(0.14 * s, hy + 0.009 * s, z * 0.03 * s, 0.009 * s, 0.009 * s, 0.006 * s, o.eye || '#c8602a', 4, 3, 0, 0, 0, 2, hp);
  k.add(new THREE.BoxGeometry(0.13 * s, 0.012 * s, 0.075 * s), M4(-0.17 * s, 0.135 * s, 0, 0, 1, 1, 1, 0, 0.2), (p) => new THREE.Color(p.x < -0.21 * s ? '#2a2b2f' : o.tail));
  wing(k, -0.005 * s, 0.175 * s, o.span, 0.1 * s, o.wing);
  for (const z of [-1, 1]) {
    const pv: V3 = [0.01 * s, 0.07 * s, z * 0.025 * s];
    k.cyl(0.01 * s, 0.035 * s, z * 0.025 * s, 0.006 * s, 0.006 * s, 0.07 * s, o.legs, 4, 0, 0, 0, z > 0 ? 3 : 4, pv);
    k.box(0.025 * s, 0.003, z * 0.025 * s, 0.04 * s, 0.006, 0.02 * s, o.legs, 0, 0, 0, z > 0 ? 3 : 4, pv);
  }
  return k.build(true);
}
const GEO = {
  pigeon: () => bird({ len: 0.32, body: '#8b909a', belly: '#a2a6ae', chest: '#6e6a80', head: '#7d838e', beak: '#3a3533', legs: '#c0655c', wing: { base: '#9196a0', tip: '#3d4047', bar: '#45484f' }, span: 0.3, tail: '#7f848e' }),
  gull: () => bird({ len: 0.5, body: '#eef0f0', belly: '#f6f6f4', head: '#f4f5f4', beak: '#e8c43a', legs: '#e0a68a', wing: { base: '#a9b3bb', tip: '#1d1e20' }, span: 0.62, tail: '#f0f1f0', eye: '#e8d27a' }),
  crow: () => bird({ len: 0.44, body: '#17181b', belly: '#1d1e22', head: '#141518', beak: '#111214', legs: '#151517', wing: { base: '#1b1c21', tip: '#101114' }, span: 0.46, tail: '#141519', eye: '#1a1410' }),
  sparrow: () => bird({ len: 0.15, body: '#6b5848', belly: '#b9ad98', chest: '#8a7864', head: '#5e4e40', beak: '#3a3430', legs: '#8a6a58', wing: { base: '#7a6450', tip: '#3d3128', bar: '#e6dccb' }, span: 0.12, tail: '#5a4a3c', eye: '#111' }),
  goose: () => {
    const k = new Kit(), body = shade('#7a7266', '#cfc8b8');
    k.ell(0, 0.4, 0, 0.32, 0.17, 0.17, body, 14, 9, 0, 0.12);
    k.ell(-0.3, 0.44, 0, 0.1, 0.06, 0.09, (p) => new THREE.Color(p.y < 0.42 ? '#efeee8' : '#1b1b1c'));
    const hp: V3 = [0.22, 0.46, 0];
    k.tube([[0.2, 0.45, 0], [0.3, 0.6, 0], [0.32, 0.72, 0], [0.34, 0.8, 0]], 0.04, '#18181a', 10, 8, 2, hp);
    k.ell(0.37, 0.82, 0, 0.075, 0.048, 0.046, (p) => new THREE.Color(p.y < 0.83 && p.x < 0.4 && Math.abs(p.z) > 0.015 ? '#f2f1ec' : '#18181a'), 10, 7, 0, 0, 0, 2, hp);
    k.add(new THREE.ConeGeometry(0.02, 0.08, 6).rotateZ(-Math.PI / 2), M4(0.46, 0.81, 0), '#202022', 2, hp);
    k.ell(0.14, 0.4, 0, 0.12, 0.13, 0.13, '#d8d2c4');
    wing(k, -0.02, 0.48, 0.75, 0.22, { base: '#6c6458', tip: '#3d3832', bar: '#8a8274' }, 0.15);
    for (const z of [-1, 1]) { const pv: V3 = [0.02, 0.22, z * 0.07]; k.cyl(0.02, 0.12, z * 0.07, 0.016, 0.016, 0.24, '#232323', 6, 0, 0, 0, z > 0 ? 3 : 4, pv); k.box(0.05, 0.008, z * 0.07, 0.1, 0.012, 0.07, '#232323', 0, 0, 0, z > 0 ? 3 : 4, pv); }
    return k.build(true);
  },
  cat: () => quad({ len: 0.46, h: 0.26, coat: (p) => { const st = 0.5 + 0.5 * Math.sin(p.x * 70 + Math.sin(p.z * 30) * 2); return new THREE.Color().setScalar(0.62 + 0.38 * Math.pow(st, 3)); }, belly: '#f2efe8', ears: 'pointy', muzzle: 0.035, tail: 'up', eye: '#9cc13a', nose: '#d58a8a' }),
  dog: () => quad({ len: 0.72, h: 0.5, coat: () => new THREE.Color('#ffffff'), belly: '#f4efe2', ears: 'floppy', muzzle: 0.09, tail: 'dog', eye: '#2a1a10', nose: '#141414' }),
  squirrel: () => {
    const k = new Kit(), fur = shade('#7a7064', '#cfc6b6');
    k.ell(0, 0.09, 0, 0.1, 0.06, 0.055, fur, 10, 7, 0, 0.35); k.ell(0.075, 0.12, 0, 0.055, 0.055, 0.05, fur);
    const hp: V3 = [0.08, 0.13, 0];
    k.ell(0.12, 0.155, 0, 0.042, 0.038, 0.035, shade('#857d72', '#cfc6b6'), 10, 7, 0, 0, 0, 2, hp);
    for (const z of [-1, 1]) { k.add(new THREE.ConeGeometry(0.01, 0.025, 5), M4(0.11, 0.195, z * 0.018), '#6e665c', 2, hp); k.ell(0.145, 0.165, z * 0.022, 0.006, 0.007, 0.005, '#0d0d0d', 6, 4, 0, 0, 0, 2, hp); }
    const tp: V3 = [-0.06, 0.08, 0];
    k.tube([[-0.06, 0.08, 0], [-0.12, 0.1, 0], [-0.16, 0.17, 0], [-0.15, 0.26, 0], [-0.1, 0.31, 0]], 0.036, (p) => new THREE.Color(Math.sin(p.y * 90) > 0.6 ? '#b3aa9c' : '#6f665b'), 14, 7, 5, tp);
    k.ell(-0.15, 0.2, 0, 0.045, 0.09, 0.05, '#7a7166', 8, 6, 0, 0, 0, 5, tp);   // bushy fill
    for (const [x, z, part] of [[0.06, 0.03, 3], [0.06, -0.03, 4], [-0.05, 0.035, 4], [-0.05, -0.035, 3]] as [number, number, number][]) k.cyl(x, 0.03, z, 0.009, 0.011, 0.06, '#6e665c', 5, 0, 0, 0, part, [x, 0.06, z]);
    return k.build(true);
  },
  rat: () => {
    const k = new Kit(), fur = shade('#5a524a', '#8b8277');
    k.ell(0, 0.05, 0, 0.1, 0.045, 0.045, fur, 10, 7); k.ell(-0.04, 0.052, 0, 0.07, 0.048, 0.05, fur);
    const hp: V3 = [0.07, 0.05, 0];
    k.add(new THREE.ConeGeometry(0.032, 0.09, 8).rotateZ(-Math.PI / 2), M4(0.12, 0.045, 0), fur, 2, hp);
    for (const z of [-1, 1]) { k.ell(0.1, 0.075, z * 0.022, 0.012, 0.014, 0.006, '#b88a86', 6, 4, 0, 0, 0, 2, hp); k.ell(0.135, 0.056, z * 0.015, 0.005, 0.005, 0.004, '#050505', 5, 4, 0, 0, 0, 2, hp); }
    k.tube([[-0.09, 0.04, 0], [-0.17, 0.02, 0.02], [-0.25, 0.01, -0.01], [-0.3, 0.008, 0.02]], 0.007, '#a08a86', 10, 4, 5, [-0.09, 0.04, 0]);
    for (const [x, z, part] of [[0.05, 0.03, 3], [0.05, -0.03, 4], [-0.05, 0.03, 4], [-0.05, -0.03, 3]] as [number, number, number][]) k.cyl(x, 0.015, z, 0.007, 0.007, 0.03, '#c09a92', 4, 0, 0, 0, part, [x, 0.03, z]);
    return k.build(true);
  },
};
/** a four-legged animal: body, chest, haunch, head with muzzle and ears, four legs in diagonal pairs, tail */
function quad(o: { len: number; h: number; coat: (p: THREE.Vector3) => THREE.Color; belly: string; ears: 'pointy' | 'floppy'; muzzle: number; tail: 'up' | 'dog'; eye: string; nose: string }) {
  const k = new Kit(), s = o.len / 0.46, H = o.h, by = H * 0.92;
  const coat = (p: THREE.Vector3, n: THREE.Vector3) => o.coat(p).lerp(new THREE.Color(o.belly), Math.max(0, -n.y) * 0.8);
  k.ell(0, by, 0, 0.2 * s, 0.09 * s, 0.085 * s, coat, 14, 9);
  k.ell(0.13 * s, by + 0.01 * s, 0, 0.1 * s, 0.1 * s, 0.085 * s, coat, 12, 8);
  k.ell(-0.12 * s, by + 0.005 * s, 0, 0.1 * s, 0.1 * s, 0.088 * s, coat, 12, 8);
  const hp: V3 = [0.19 * s, by + 0.06 * s, 0], hx = 0.25 * s, hy = by + 0.1 * s;
  k.ell(0.2 * s, by + 0.07 * s, 0, 0.06 * s, 0.07 * s, 0.06 * s, coat, 10, 7, 0, 0, 0.5, 2, hp);   // neck
  k.ell(hx, hy, 0, 0.068 * s, 0.062 * s, 0.064 * s, coat, 12, 8, 0, 0, 0, 2, hp);
  k.ell(hx + 0.05 * s + o.muzzle * 0.4 * s, hy - 0.016 * s, 0, (0.03 + o.muzzle * 0.5) * s, 0.03 * s, 0.036 * s, coat, 10, 7, 0, 0, 0, 2, hp);
  k.ell(hx + 0.07 * s + o.muzzle * 0.9 * s, hy - 0.006 * s, 0, 0.012 * s, 0.01 * s, 0.014 * s, o.nose, 6, 4, 0, 0, 0, 2, hp);
  for (const z of [-1, 1]) {
    k.ell(hx + 0.045 * s, hy + 0.018 * s, z * 0.034 * s, 0.011 * s, 0.01 * s, 0.006 * s, o.eye, 6, 4, 0, 0, 0, 2, hp);
    if (o.ears === 'pointy') k.add(new THREE.ConeGeometry(0.024 * s, 0.055 * s, 5), M4(hx - 0.01 * s, hy + 0.06 * s, z * 0.036 * s, 0, 1, 1, 1, z * 0.25, 0), coat, 2, hp);
    else k.ell(hx - 0.02 * s, hy - 0.005 * s, z * 0.062 * s, 0.03 * s, 0.05 * s, 0.01 * s, (p) => o.coat(p).multiplyScalar(0.7), 8, 5, 0, z * 0.2, 0, 2, hp);
  }
  // legs: front-left & back-right (3), front-right & back-left (4)
  for (const [x, z, part] of [[0.14, 1, 3], [0.14, -1, 4], [-0.14, 1, 4], [-0.14, -1, 3]] as [number, number, number][]) {
    const pv: V3 = [x * s, by - 0.02 * s, z * 0.05 * s], lh = by - 0.01 * s;
    k.cyl(x * s, lh / 2, z * 0.05 * s, 0.02 * s, 0.026 * s, lh, coat, 7, 0, 0, 0, part, pv);
    k.ell(x * s + 0.012 * s, 0.012 * s, z * 0.05 * s, 0.028 * s, 0.014 * s, 0.022 * s, o.belly, 6, 4, 0, 0, 0, part, pv);
  }
  const tp: V3 = [-0.2 * s, by + 0.03 * s, 0];
  const tl: V3[] = o.tail === 'up' ? [[-0.2, by / s + 0.03, 0], [-0.3, by / s + 0.05, 0], [-0.38, by / s + 0.14, 0.02], [-0.4, by / s + 0.24, 0]] : [[-0.2, by / s + 0.03, 0], [-0.27, by / s + 0.1, 0], [-0.3, by / s + 0.17, 0]];
  k.tube(tl.map(p => [p[0] * s, p[1] * s, p[2] * s] as V3), (o.tail === 'up' ? 0.017 : 0.022) * s, coat, 10, 6, 5, tp);
  return k.build(true);
}

// ---------- species renderer ----------
interface Anim { x: number; y: number; z: number; yaw: number; pitch: number; roll: number; s: number; ph: number; fly: number; walk: number; amp: number; col: THREE.Color | null; sy?: number; shadow?: number; on?: boolean }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YZX'), _p = new THREE.Vector3(), _s = new THREE.Vector3();
class Species {
  mesh: THREE.InstancedMesh; anim: THREE.InstancedBufferAttribute; n = 0;
  constructor(scene: THREE.Object3D, geo: THREE.BufferGeometry, public cap: number, o: RigOpts, colors = false) {
    this.anim = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.anim.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aAnim', this.anim);
    this.mesh = new THREE.InstancedMesh(geo, rigMaterial(o, colors), cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (colors) { this.mesh.setColorAt(0, new THREE.Color(1, 1, 1)); this.mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage); }
    this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.count = 0;
    scene.add(this.mesh);
  }
  push(a: Anim) {
    if (this.n >= this.cap) return; const k = this.n++;
    _e.set(a.roll, a.yaw, a.pitch, 'YZX'); _q.setFromEuler(_e);
    _m.compose(_p.set(a.x, a.y, a.z), _q, _s.set(a.s, a.s * (a.sy ?? 1), a.s)); this.mesh.setMatrixAt(k, _m);
    this.anim.setXYZW(k, a.ph, a.fly, a.walk, a.amp);
    if (this.mesh.instanceColor && a.col) this.mesh.setColorAt(k, a.col);
  }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; this.anim.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; this.n = 0; }
}

// ---------- behaviour ----------
type Kind = 'pigeon' | 'gull' | 'crow' | 'sparrow' | 'goose' | 'cat' | 'dog' | 'squirrel' | 'rat';
interface Critter extends Anim {
  kind: Kind; st: string; t: number; vx: number; vy: number; vz: number;
  tx: number; ty: number; tz: number; hx: number; hz: number; gy: number;   // target, home, ground height
  delay: number; cx?: number; cz?: number; rad?: number; alt?: number; w?: number;
}
interface Group { kind: Kind; spot: Spot; members: Critter[]; st: string; t: number; cx: number; cz: number; span?: number; landing?: V3[]; on: boolean }
interface Spot { x: number; y: number; z: number; kind: Kind; n: number; seed: number; yard?: any; perch?: { yaw: number; kind: string }; tree?: [number, number, number]; cool: number }

const SPEED: Partial<Record<Kind, number>> = { pigeon: 6, gull: 7, crow: 6.5, sparrow: 5, goose: 7.5 };
const clampAng = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class Fauna {
  sp: Record<Kind, Species>; blobs: THREE.InstancedMesh; nb = 0;
  spots: Spot[] = []; groups: Group[] = []; spanUse = new Map<number, number>();
  roofCache = new Map<number, number>(); roofMeshes: THREE.Mesh[] | null = null;
  ray = new THREE.Raycaster(); r = rng(31337); scan = 0; time = 0;
  trees: [number, number, number][] = [];
  wireRows: { span: number; birds: Critter[] }[] = []; wireScan = 0;
  D: Districts;
  constructor(public host: StreetHost, public util: Utilities | null = null, public clutter: Clutter | null = null) {
    const { D, sides: sds } = streetCtx(host); this.D = D;
    const sc = host.scene, bird: RigOpts = { rate: 15, stride: 14, peck: 0.9, headRate: 1.7, nod: 0.012, wag: 2 };
    this.sp = {
      pigeon: new Species(sc, GEO.pigeon(), 160, bird, true),
      gull: new Species(sc, GEO.gull(), 40, { ...bird, rate: 7, peck: 0.5 }),
      crow: new Species(sc, GEO.crow(), 24, { ...bird, rate: 10, peck: 0.8, rough: 0.45 }),
      sparrow: new Species(sc, GEO.sparrow(), 220, { ...bird, rate: 26, peck: 0.35, headRate: 1.1 }),
      goose: new Species(sc, GEO.goose(), 40, { ...bird, rate: 6, stride: 6, peck: 1.25, headRate: 0.5, nod: 0.02 }),
      cat: new Species(sc, GEO.cat(), 20, { rate: 0, stride: 8, peck: 0.25, headRate: 0.4, nod: 0.008, wag: 1.2 }, true),
      dog: new Species(sc, GEO.dog(), 14, { rate: 0, stride: 9, peck: 0.3, headRate: 1.5, nod: 0.015, wag: 4 }, true),
      squirrel: new Species(sc, GEO.squirrel(), 24, { rate: 0, stride: 18, peck: 0.6, headRate: 1.2, nod: 0.006, wag: 3 }),
      rat: new Species(sc, GEO.rat(), 24, { rate: 0, stride: 20, peck: 0.3, headRate: 2.5, nod: 0.004, wag: 1.5 }),
    };
    const bm = new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, color: '#000' });
    bm.color.set('#ffffff'); bm.opacity = 0.75;
    this.blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), bm, 400); this.blobs.count = 0; this.blobs.frustumCulled = false; this.blobs.renderOrder = 2; sc.add(this.blobs);
    // park trees: landmarks.ts registers each as a small square collider of side = tree scale
    this.trees = host.colliders.filter(c => { const w = c.x1 - c.x0, d = c.z1 - c.z0; return w < 2.2 && Math.abs(w - d) < 0.01; }).map(c => [(c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, c.x1 - c.x0] as [number, number, number]);
    this.makeSpots(sds);
  }
  // ---------- where animals live ----------
  makeSpots(sds: Side[]) {
    const net = this.host.net, r = rng(2024), S = this.spots;
    const ground = (x: number, z: number) => { const g = net.groundAt(x, z); return g && g.kind !== 'fill' ? g : null; };
    const add = (x: number, z: number, kind: Kind, n: number, extra: Partial<Spot> = {}) => { const g = net.walkableAt(x, z, 0.2); if (!g) return; S.push({ x, y: g.y, z, kind, n, seed: (r() * 1e6) | 0, cool: 0, ...extra }); };
    for (const sd of sds) {
      const d = sd.dist, len = sd.s1 - sd.s0;
      const pPig = sd.mall ? 0.5 : ({ downtown: 0.45, tourist: 0.6, federal: 0.45, poor: 0.5, residential: 0.2, luxury: 0.12, industrial: 0.25, park: 0.35 } as any)[d] || 0;
      if (r() < pPig) { const s = sd.s0 + 4 + r() * (len - 8); if (sd.ok(s, 2.4, 0.1)) { const p = sd.spot(s, 2.4); add(p.x, p.z, 'pigeon', 6 + Math.floor(r() * 15)); } }
      const pCrow = ({ residential: 0.18, luxury: 0.2, park: 0.3, poor: 0.12, industrial: 0.15 } as any)[d] || 0.04;
      if (r() < pCrow) { const s = sd.s0 + 4 + r() * (len - 8); if (sd.ok(s, 2.6, 0.1)) { const p = sd.spot(s, 2.6); add(p.x, p.z, 'crow', 1 + Math.floor(r() * 3)); } }
    }
    // plazas and the Mall's walks: pigeons; lawns: geese and squirrels
    const Gd = this.host.map.grid;
    for (const b of this.host.map.blocks) {
      const x0 = Gd.road + b.i * Gd.pitch, z0 = Gd.road + b.j * Gd.pitch, B = Gd.block;
      if (b.kind === 'plaza') for (let q = 0; q < 2; q++) add(x0 + 12 + r() * (B - 24), z0 + 12 + r() * (B - 24), 'pigeon', 10 + Math.floor(r() * 10));
    }
    const mr = net.mallRect;
    if (mr) {
      for (let q = 0; q < 26; q++) { const x = mr[0] + 10 + r() * (mr[2] - mr[0] - 20), z = mr[1] + 8 + r() * (mr[3] - mr[1] - 16); if (ground(x, z)?.kind === 'mall') add(x, z, q % 3 ? 'pigeon' : 'goose', q % 3 ? 8 + Math.floor(r() * 12) : 5 + Math.floor(r() * 7)); }
    }
    // squirrels at park and Mall trees
    for (const t of this.trees) { const g = ground(t[0], t[1]); if (g && (g.kind === 'park' || g.kind === 'mall' || g.kind === 'mega') && r() < 0.22) add(t[0] + 1.5, t[1] + 0.8, 'squirrel', 1 + (r() < 0.3 ? 1 : 0), { tree: [t[0], t[1], t[2]] }); }
    // gulls along the water's edge
    for (const w of net.waterRects) {
      const edges: [number, number, number, number][] = [[w[0], w[1], w[2], w[1]], [w[2], w[1], w[2], w[3]], [w[2], w[3], w[0], w[3]], [w[0], w[3], w[0], w[1]]];
      for (const [ax, az, bx, bz] of edges) {
        const L = Math.hypot(bx - ax, bz - az); if (L < 1) continue;
        const ux = (bx - ax) / L, uz = (bz - az) / L, nx = uz, nz = -ux;
        for (let s = 10 + r() * 20; s < L; s += 35 + r() * 30) {
          let done = false;
          for (let o = 2; o < 34 && !done; o += 1.5) for (const sg of [1, -1]) { const x = ax + ux * s + nx * o * sg, z = az + uz * s + nz * o * sg, w = net.walkableAt(x, z, 0.2); if (!net.isWater(x, z) && ground(x, z) && w && w.kind !== 'road') { add(x, z, 'gull', 2 + Math.floor(r() * 5)); done = true; break; } }
        }
      }
    }
    // cats on dumpsters, roll-offs and planters; dogs in yards; rats where the trash is
    if (this.clutter) {
      for (const p of this.clutter.perches) if (r() < (p.kind === 'planter' ? 0.12 : 0.45)) S.push({ x: p.x, y: p.y, z: p.z, kind: 'cat', n: 1, seed: (r() * 1e6) | 0, perch: { yaw: p.yaw, kind: p.kind }, cool: 0 });
      for (const y of this.clutter.yards) if (y.run || r() < 0.65) S.push({ x: y.x, y: y.y, z: y.z, kind: 'dog', n: y.run ? 1 + Math.floor(r() * 3) : 1, seed: (r() * 1e6) | 0, yard: y, cool: 0 });
      for (const l of this.clutter.litter) { const d = this.D.at(l[0], l[2]); if ((d === 'poor' || d === 'industrial' || d === 'downtown' || d === 'tourist') && r() < 0.3) S.push({ x: l[0], y: l[1], z: l[2], kind: 'rat', n: 1 + Math.floor(r() * 3), seed: (r() * 1e6) | 0, cool: 0 }); }
    }
    // the odd cat on a stoop or a sidewalk in the residential blocks
    for (const sd of sds) if ((sd.dist === 'residential' || sd.dist === 'poor') && r() < 0.08) { const s = sd.s0 + 5 + r() * (sd.s1 - sd.s0 - 10); if (sd.ok(s, 3.6, 0.2)) { const p = sd.spot(s, 3.6); S.push({ x: p.x, y: p.y, z: p.z, kind: 'cat', n: 1, seed: (r() * 1e6) | 0, perch: { yaw: Math.atan2(p.inx, p.inz), kind: 'walk' }, cool: 0 }); } }
  }
  /** is this kind out at this hour? */
  awake(kind: Kind, h: number) {
    switch (kind) {
      case 'rat': return h >= 20.5 || h < 5.5;
      case 'cat': return true;
      case 'dog': return h >= 7 && h < 21.5;
      case 'gull': return h >= 5.8 && h < 20;
      default: return h >= 6.2 && h < 19.6;
    }
  }
  // ---------- spawning ----------
  spawn(sp: Spot): Group {
    const r = rng(sp.seed + Math.floor(this.time / 600)), members: Critter[] = [], net = this.host.net;
    const mk = (x: number, y: number, z: number, extra: Partial<Critter> = {}): Critter => ({ kind: sp.kind, x, y, z, yaw: r() * 6.28, pitch: 0, roll: 0, s: 1, ph: r() * 100, fly: 0, walk: 0, amp: 0, col: null, st: 'idle', t: r() * 3, vx: 0, vy: 0, vz: 0, tx: x, ty: y, tz: z, hx: x, hz: z, gy: y, delay: 0, ...extra });
    const okGround = (x: number, z: number) => { const g = net.groundAt(x, z); if (!g || g.kind === 'fill') return null; const w = net.walkableAt(x, z, sp.y + 0.3); return w && w.kind !== 'road' ? w.y : null; };
    if (sp.kind === 'pigeon' || sp.kind === 'goose' || sp.kind === 'crow' || sp.kind === 'gull') {
      const rad = sp.kind === 'goose' ? 3.5 : sp.kind === 'crow' ? 2 : 2.2;
      for (let q = 0; q < sp.n; q++) {
        for (let tries = 0; tries < 6; tries++) {
          const a = r() * 6.28, d = Math.sqrt(r()) * rad, x = sp.x + Math.cos(a) * d, z = sp.z + Math.sin(a) * d, y = okGround(x, z); if (y == null) continue;
          const c = mk(x, y, z, { s: (sp.kind === 'pigeon' ? 0.92 : sp.kind === 'goose' ? 0.95 : 0.95) + r() * 0.15 });
          if (sp.kind === 'pigeon') c.col = new THREE.Color().setHSL(0.6, 0.05 + r() * 0.05, r() < 0.12 ? 0.92 : r() < 0.2 ? 0.45 : 0.72 + r() * 0.1).multiplyScalar(1.15);
          members.push(c); break;
        }
      }
    } else if (sp.kind === 'cat') {
      const pal = ['#d08a4a', '#8d8d8d', '#2a2a2c', '#7a5a3e', '#e6e0d4', '#b8a48a'];
      const c = mk(sp.x, sp.y, sp.z, { yaw: sp.perch!.yaw + (r() - 0.5) * 0.6, col: new THREE.Color(pal[(r() * pal.length) | 0]), st: 'nap', s: 0.9 + r() * 0.2 });
      if (sp.perch!.kind === 'walk') { c.st = 'sit'; c.gy = sp.y; }
      else c.gy = net.walkableAt(sp.x + 1, sp.z, 0.2)?.y ?? 0.15;
      members.push(c);
    } else if (sp.kind === 'dog') {
      const y = sp.yard, pal = ['#d9b77a', '#2a2522', '#7a4f2e', '#e8e2d6', '#9a8f84', '#c48a4a'];
      for (let q = 0; q < sp.n; q++) members.push(mk(y.x + (r() - 0.5) * y.len * 0.6, y.y, y.z + (r() - 0.5) * y.depth * 0.6, { col: new THREE.Color(pal[(r() * pal.length) | 0]), s: 0.7 + r() * 0.5, st: r() < 0.5 ? 'lie' : 'idle' }));
    } else if (sp.kind === 'squirrel') {
      for (let q = 0; q < sp.n; q++) { const a = r() * 6.28, x = sp.tree![0] + Math.cos(a) * 2, z = sp.tree![1] + Math.sin(a) * 2, y = okGround(x, z) ?? sp.y; members.push(mk(x, y, z, { s: 1 + r() * 0.15 })); }
    } else if (sp.kind === 'rat') {
      for (let q = 0; q < sp.n; q++) { const x = sp.x + (r() - 0.5) * 2, z = sp.z + (r() - 0.5) * 2, y = okGround(x, z); if (y != null) members.push(mk(x, y, z, { s: 0.9 + r() * 0.3 })); }
    }
    const g: Group = { kind: sp.kind, spot: sp, members, st: 'ground', t: 0, cx: sp.x, cz: sp.z, on: true };
    return g;
  }
  release(g: Group) { if (g.span != null) this.spanUse.set(g.span, Math.max(0, (this.spanUse.get(g.span) || 0) - g.members.length)); g.on = false; }
  // ---------- per frame ----------
  update(dt: number) {
    dt = Math.min(dt, 0.1); this.time += dt; uTime.value = this.time;
    const h = this.host.lastHour < 0 ? 12 : this.host.lastHour, f = this.host.focus(), onFoot = !!(this.host.foot && this.host.foot.active);
    const px = f.x, pz = f.z, threatR = onFoot ? 4 : 8;
    // every half second: release far groups, materialise near spots
    this.scan -= dt;
    if (this.scan <= 0) {
      this.scan = 0.5;
      for (const g of this.groups) { const far = Math.hypot(g.cx - px, g.cz - pz) > DROP && g.members.every(m => Math.hypot(m.x - px, m.z - pz) > DROP); if (far || !this.awake(g.kind, h)) this.release(g); }
      this.groups = this.groups.filter(g => g.on);
      const live = new Set(this.groups.map(g => g.spot));
      for (const sp of this.spots) {
        if (live.has(sp) || sp.cool > this.time || !this.awake(sp.kind, h)) continue;
        if (Math.abs(sp.x - px) > LIVE || Math.abs(sp.z - pz) > LIVE || Math.hypot(sp.x - px, sp.z - pz) > LIVE) continue;
        // don't pop animals in right next to the player
        if (Math.hypot(sp.x - px, sp.z - pz) < 14 && sp.kind !== 'dog') continue;
        this.groups.push(this.spawn(sp));
      }
      this.wireBirds(px, pz, h);
    }
    // gulls circling over the water near the player
    for (const g of this.groups) this.step(g, dt, px, pz, threatR, onFoot);
    this.draw(px, pz);
  }
  /** rows of small birds on the wires near the player */
  wireBirds(px: number, pz: number, h: number) {
    const spans = this.util?.spans || [];
    const day = this.awake('sparrow', h);
    this.wireRows = this.wireRows.filter(w => { const s = spans[w.span], mx = (s.a[0] + s.b[0]) / 2, mz = (s.a[2] + s.b[2]) / 2; return day && Math.hypot(mx - px, mz - pz) < DROP; });
    if (!day) return;
    const have = new Set(this.wireRows.map(w => w.span));
    spans.forEach((s, i) => {
      if (have.has(i)) return;
      const mx = (s.a[0] + s.b[0]) / 2, mz = (s.a[2] + s.b[2]) / 2; if (Math.hypot(mx - px, mz - pz) > LIVE) return;
      const hsh = hash2(Math.round(mx), Math.round(mz), i); if (hsh > 0.22) return;
      const r = rng(i * 31 + 7), n = 3 + Math.floor(r() * 10), L = Math.hypot(s.b[0] - s.a[0], s.b[2] - s.a[2]), t0 = 0.2 + r() * 0.4, yaw = Math.atan2(s.b[0] - s.a[0], s.b[2] - s.a[2]);
      const birds: Critter[] = [];
      for (let q = 0; q < n; q++) {
        const t = t0 + q * (0.22 + r() * 0.12) / L; if (t > 0.92) break;
        const p = wireAt(s, t);
        birds.push({ kind: 'sparrow', x: p[0], y: p[1] + 0.01, z: p[2], yaw: yaw + (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.3, pitch: 0, roll: 0, s: 0.9 + r() * 0.25, ph: r() * 100, fly: 0, walk: 0, amp: 0, col: null, st: 'wire', t: 0, vx: 0, vy: 0, vz: 0, tx: 0, ty: 0, tz: 0, hx: 0, hz: 0, gy: 0, delay: 0 });
      }
      this.wireRows.push({ span: i, birds });
    });
  }
  threat(c: { x: number; z: number }, px: number, pz: number) { return Math.hypot(c.x - px, c.z - pz); }
  /** steer a flier toward a target point; returns the remaining distance */
  fly(c: Critter, tx: number, ty: number, tz: number, speed: number, dt: number, arrive = true) {
    const dx = tx - c.x, dy = ty - c.y, dz = tz - c.z, d = Math.hypot(dx, dy, dz) || 1e-6;
    const v = arrive ? Math.min(speed, d * 1.6 + 0.3) : speed, wx = dx / d * v, wy = dy / d * v, wz = dz / d * v;
    const k = Math.min(1, dt * 3.2), ox = c.vx, oz = c.vz;
    c.vx += (wx - c.vx) * k; c.vy += (wy - c.vy) * k; c.vz += (wz - c.vz) * k;
    c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
    const hv = Math.hypot(c.vx, c.vz);
    if (hv > 0.25) { const ny = -Math.atan2(c.vz, c.vx); const turn = clampAng(ny - c.yaw); c.yaw += turn * Math.min(1, dt * 8); c.roll += ((Math.max(-0.7, Math.min(0.7, turn * 3)) * (hv > 2 ? 1 : 0)) - c.roll) * Math.min(1, dt * 4); }
    c.pitch += (Math.atan2(c.vy, Math.max(0.5, hv)) * 0.6 - c.pitch) * Math.min(1, dt * 5);
    // flap hard when climbing or slow, glide when descending fast
    const want = c.vy > 0.4 || hv < 3 ? 1 : c.vy < -0.8 ? 0.12 : 0.45 + 0.4 * Math.max(0, Math.sin(this.time * 0.9 + c.ph));
    c.amp += (want - c.amp) * Math.min(1, dt * 4); c.fly = Math.min(1, c.fly + dt * 6);
    void ox; void oz;
    return d;
  }
  landOn(c: Critter, dt: number) { c.fly = Math.max(0, c.fly - dt * 5); c.vx = c.vy = c.vz = 0; c.pitch *= 0.8; c.roll *= 0.8; c.amp = 0; }
  /** pick landing slots for a flock: a wire span, a roof edge or a patch of ground away from the player */
  landing(g: Group, px: number, pz: number): { pts: V3[]; yaws: number[]; span?: number; ground: boolean } {
    const n = g.members.length, r = this.r, spans = this.util?.spans || [];
    // crows like the top of a pole (or the cell tower)
    if (g.kind === 'crow' && this.util?.poleTops.length) {
      const tops = this.util.poleTops.filter(t => Math.hypot(t[0] - g.cx, t[2] - g.cz) < 45 && Math.hypot(t[0] - px, t[2] - pz) > 12);
      if (tops.length) { const t = tops[(r() * tops.length) | 0]; return { pts: g.members.map((_, k) => [t[0] + (k - (n - 1) / 2) * 0.32, t[1], t[2] + (k % 2) * 0.1] as V3), yaws: g.members.map(() => r() * 6.28), ground: false }; }
    }
    // wire spans within 45 m, away from the player
    if (r() < 0.55 && spans.length && g.kind !== 'goose') {
      const cands: number[] = [];
      spans.forEach((s, i) => { const mx = (s.a[0] + s.b[0]) / 2, mz = (s.a[2] + s.b[2]) / 2, d = Math.hypot(mx - g.cx, mz - g.cz); if (d < 45 && Math.hypot(mx - px, mz - pz) > 14 && (this.spanUse.get(i) || 0) === 0 && !this.wireRows.some(w => w.span === i)) cands.push(i); });
      if (cands.length) {
        const i = cands[(r() * cands.length) | 0], s = spans[i], L = Math.hypot(s.b[0] - s.a[0], s.b[2] - s.a[2]), gap = g.kind === 'pigeon' ? 0.3 : 0.6;
        const m = Math.min(n, Math.floor(L * 0.8 / gap)), t0 = 0.5 - m * gap / L / 2, yaw = Math.atan2(s.b[0] - s.a[0], s.b[2] - s.a[2]);
        const pts: V3[] = [], yaws: number[] = [];
        for (let q = 0; q < n; q++) { const t = t0 + (q % Math.max(1, m)) * gap / L + (q >= m ? 0.05 : 0); const p = wireAt(s, Math.min(0.95, t)); pts.push([p[0], p[1] + 0.02, p[2]]); yaws.push(yaw + (r() < 0.7 ? 0 : Math.PI)); }
        this.spanUse.set(i, n); return { pts, yaws, span: i, ground: false };
      }
    }
    // a roof edge of a nearby building (one raycast, cached per building)
    if (g.kind !== 'goose' && r() < 0.75) {
      const C = this.host.colliders; let best = -1, bd = 1e9;
      C.forEach((c, i) => { const w = c.x1 - c.x0, d0 = c.z1 - c.z0; if (w < 8 || d0 < 8 || w > 80 || d0 > 80) return; const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, d = Math.hypot(cx - g.cx, cz - g.cz); if (d < 50 && d < bd && Math.hypot(cx - px, cz - pz) > 12) { bd = d; best = i; } });
      if (best >= 0) {
        const c = C[best];
        // the face nearest the flock
        const faces: [number, number, number, number, number, number][] = [[c.x0, c.z0 + 0.6, c.x1, c.z0 + 0.6, 0, -1], [c.x0, c.z1 - 0.6, c.x1, c.z1 - 0.6, 0, 1], [c.x0 + 0.6, c.z0, c.x0 + 0.6, c.z1, -1, 0], [c.x1 - 0.6, c.z0, c.x1 - 0.6, c.z1, 1, 0]];
        faces.sort((a, b) => Math.hypot((a[0] + a[2]) / 2 - g.cx, (a[1] + a[3]) / 2 - g.cz) - Math.hypot((b[0] + b[2]) / 2 - g.cx, (b[1] + b[3]) / 2 - g.cz));
        const [ax, az, bx, bz, nx, nz] = faces[0], mx = (ax + bx) / 2, mz = (az + bz) / 2;
        const y = this.roofY(best, mx, mz);
        if (y > 4 && y < 42) {
          const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, pts: V3[] = [], yaws: number[] = [];
          const fy = -Math.atan2(nz, nx), start = (r() - 0.5) * L * 0.4;
          for (let q = 0; q < n; q++) { const o = start + (q - n / 2) * 0.34 + (r() - 0.5) * 0.08; if (Math.abs(o) > L / 2 - 0.5) continue; pts.push([mx + ux * o + nx * 0.25, y, mz + uz * o + nz * 0.25]); yaws.push(fy + (r() - 0.5) * 0.8); }
          if (pts.length >= n * 0.6) { while (pts.length < n) { pts.push(pts[pts.length - 1]); yaws.push(yaws[yaws.length - 1]); } return { pts, yaws, ground: false }; }
        }
      }
    }
    // ground: 12-25 m away from the player, near home
    const net = this.host.net, pts: V3[] = [], yaws: number[] = [];
    let cx = g.spot.x, cz = g.spot.z;
    if (Math.hypot(cx - px, cz - pz) < 14) { const ax = cx - px, az = cz - pz, d = Math.hypot(ax, az) || 1; for (const k of [16, 22, 12]) { const x = px + ax / d * k, z = pz + az / d * k, w = net.walkableAt(x, z, 0.2); if (w && w.kind !== 'road') { cx = x; cz = z; break; } } }
    for (let q = 0; q < n; q++) { let ok = false; for (let tries = 0; tries < 6 && !ok; tries++) { const a = r() * 6.28, d = Math.sqrt(r()) * (g.kind === 'goose' ? 3.5 : 2.4), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, w = net.walkableAt(x, z, 0.2); if (w && w.kind !== 'road') { pts.push([x, w.y, z]); yaws.push(r() * 6.28); ok = true; } } if (!ok) { pts.push([g.spot.x, g.spot.y, g.spot.z]); yaws.push(0); } }
    g.cx = cx; g.cz = cz;
    return { pts, yaws, ground: true };
  }
  roofY(i: number, x: number, z: number) {
    const key = i * 4 + (x > (this.host.colliders[i].x0 + this.host.colliders[i].x1) / 2 ? 1 : 0) + (z > (this.host.colliders[i].z0 + this.host.colliders[i].z1) / 2 ? 2 : 0);
    const hit = this.roofCache.get(key); if (hit != null) return hit;
    if (!this.roofMeshes) { this.roofMeshes = []; this.host.scene.traverse((o: any) => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry?.attributes?.position?.count > 400 && o.visible !== false && !(o.material?.transparent)) this.roofMeshes!.push(o); }); }
    const cands = this.roofMeshes.filter(m => { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!; return x >= b.min.x && x <= b.max.x && z >= b.min.z && z <= b.max.z && b.max.y > 4; });
    this.ray.set(new THREE.Vector3(x, 120, z), new THREE.Vector3(0, -1, 0)); this.ray.far = 125;
    const hits = this.ray.intersectObjects(cands, false), y = hits.length ? hits[0].point.y : -1;
    this.roofCache.set(key, y); return y;
  }
  // ---------- behaviours ----------
  step(g: Group, dt: number, px: number, pz: number, threatR: number, onFoot: boolean) {
    const r = this.r, net = this.host.net, carFast = !onFoot && this.host.st.speed > 0.5;
    const near = Math.min(...g.members.map(m => this.threat(m, px, pz)));
    switch (g.kind) {
      case 'pigeon': case 'crow': case 'gull': case 'goose': return this.stepBirds(g, dt, px, pz, near, threatR, onFoot, carFast);
      case 'cat': return this.stepCat(g, dt, px, pz, onFoot ? 5 : 8);
      case 'dog': return this.stepDog(g, dt, px, pz);
      case 'squirrel': return this.stepSquirrel(g, dt, px, pz, onFoot ? 5 : 8);
      case 'rat': return this.stepRat(g, dt, px, pz, onFoot ? 5 : 7);
    }
    void r; void net;
  }
  /** ground birds: wander and peck; burst into flight; circle; land on wires, roofs or the ground; come back down later */
  stepBirds(g: Group, dt: number, px: number, pz: number, near: number, threatR: number, onFoot: boolean, carFast: boolean) {
    const r = this.r, net = this.host.net, sp = SPEED[g.kind] || 6;
    const fleeR = g.kind === 'goose' ? (onFoot ? 2.6 : 7) : g.kind === 'crow' ? threatR + 2 : threatR;
    g.t += dt;
    if (g.st === 'ground') {
      if (near < fleeR && (onFoot || carFast || near < 3.5)) {
        // take off: nearest birds first
        g.st = 'burst'; g.t = 0;
        const ax = g.cx - px, az = g.cz - pz, d = Math.hypot(ax, az) || 1;
        g.cx = g.cx + ax / d * (g.kind === 'gull' ? 4 : 7); g.cz = g.cz + az / d * (g.kind === 'gull' ? 4 : 7);
        for (const c of g.members) { c.delay = Math.max(0, (this.threat(c, px, pz) - near) * 0.06) + r() * 0.18; c.st = 'up'; c.rad = (g.kind === 'gull' ? 12 : 7) + r() * 5; c.alt = (g.kind === 'goose' ? 5 : g.kind === 'gull' ? 13 : 9) + r() * 5; c.w = (g.kind === 'gull' ? 0.35 : 0.65) * (g.members.indexOf(c) % 7 === 0 ? -1 : 1) * (1 + r() * 0.2); }
        g.members.forEach(c => { if ((c.w || 0) < 0) c.w = -c.w!; });
        return;
      }
      if (g.kind === 'goose' && near < (onFoot ? 6 : 10)) {
        // geese walk off rather than fly, unless pressed
        for (const c of g.members) { const ax = c.x - px, az = c.z - pz, d = Math.hypot(ax, az) || 1; this.walkTo(c, c.x + ax / d * 3, c.z + az / d * 3, 0.9, dt); }
        return;
      }
      for (const c of g.members) this.wander(c, g, dt, g.kind === 'goose' ? 0.35 : g.kind === 'crow' ? 0.8 : 0.45, g.kind === 'goose' ? 4 : 2.4);
      return;
    }
    if (g.st === 'burst' || g.st === 'circle') {
      if (g.st === 'burst' && g.t > 1.2) { g.st = 'circle'; g.t = 0; }
      const dur = g.kind === 'gull' ? 14 : g.kind === 'goose' ? 4 : 7 + (g.spot.seed % 5);
      for (const c of g.members) {
        if (c.delay > 0) { c.delay -= dt; this.wander(c, g, dt, 0.45, 2.4); continue; }
        if (c.st === 'up') { // launch: straight up and away
          if (c.fly < 0.05) { const ax = c.x - px, az = c.z - pz, d = Math.hypot(ax, az) || 1; c.vx = ax / d * 2.5 + (r() - 0.5); c.vz = az / d * 2.5 + (r() - 0.5); c.vy = 3.5 + r() * 1.5; c.amp = 1; c.walk = 0; }
          c.st = 'air';
        }
        const ang = this.time * (c.w || 0.6) + c.ph;
        const R = g.kind === 'goose' ? 30 : (c.rad || 8), tx = g.cx + Math.cos(ang) * R, tz = g.cz + Math.sin(ang) * R, ty = (c.gy + (c.alt || 10)) + Math.sin(this.time * 0.7 + c.ph) * 1.2;
        this.fly(c, g.kind === 'goose' ? g.cx + (g.cx - px) * 2 : tx, ty, g.kind === 'goose' ? g.cz + (g.cz - pz) * 2 : tz, sp, dt, false);
      }
      if (g.st === 'circle' && g.t > dur) {
        if (g.kind === 'gull' && r() < 0.5) { g.t = 0; return; }   // gulls keep soaring a while longer
        const L = this.landing(g, px, pz); g.landing = L.pts; g.span = L.span; g.st = 'landing'; g.t = 0;
        g.members.forEach((c, k) => { c.tx = L.pts[k][0]; c.ty = L.pts[k][1]; c.tz = L.pts[k][2]; c.w = L.yaws[k]; c.st = 'in'; c.delay = r() * 0.8; });
        (g as any).toGround = L.ground;
      }
      return;
    }
    if (g.st === 'landing') {
      let all = true;
      for (const c of g.members) {
        if (c.st === 'sat') { c.yaw += clampAng(c.w! - c.yaw) * Math.min(1, dt * 6); this.landOn(c, dt); continue; }
        all = false;
        if (c.delay > 0) { c.delay -= dt; const ang = this.time * 0.6 + c.ph; this.fly(c, g.cx + Math.cos(ang) * 8, c.y, g.cz + Math.sin(ang) * 8, sp, dt, false); continue; }
        // approach from above, then flare
        const dh = Math.hypot(c.tx - c.x, c.tz - c.z), ty = c.ty + Math.min(3, dh * 0.25);
        const d = this.fly(c, c.tx, dh < 1.5 ? c.ty : ty, c.tz, sp, dt, true);
        if (dh < 2) c.amp = 1;
        if (d < 0.12 || (dh < 0.15 && Math.abs(c.y - c.ty) < 0.3)) { c.x = c.tx; c.y = c.ty; c.z = c.tz; c.st = 'sat'; c.gy = c.ty; }
      }
      if (all || g.t > 25) {
        for (const c of g.members) { c.x = c.tx; c.y = c.ty; c.z = c.tz; c.gy = c.ty; c.st = 'idle'; this.landOn(c, 1); c.fly = 0; c.hx = c.x; c.hz = c.z; }
        g.st = (g as any).toGround ? 'ground' : 'perched'; g.t = 0;
        if ((g as any).toGround) { g.cx = g.members.reduce((a, c) => a + c.x, 0) / g.members.length; g.cz = g.members.reduce((a, c) => a + c.z, 0) / g.members.length; }
      }
      return;
    }
    if (g.st === 'perched') {
      for (const c of g.members) { c.fly = 0; c.walk = 0; c.amp = 0; }
      // after a while, when the player has moved off, come back down to the home patch
      if (g.t > 18 + (g.spot.seed % 20) && Math.hypot(g.spot.x - px, g.spot.z - pz) > 16) {
        if (g.span != null) { this.spanUse.set(g.span, 0); g.span = undefined; }
        const rr = rng(g.spot.seed), pts = g.members.map(() => { for (let k = 0; k < 6; k++) { const a = rr() * 6.28, d = Math.sqrt(rr()) * 2.4, x = g.spot.x + Math.cos(a) * d, z = g.spot.z + Math.sin(a) * d, w = net.walkableAt(x, z, 0.2); if (w && w.kind !== 'road') return [x, w.y, z] as V3; } return [g.spot.x, g.spot.y, g.spot.z] as V3; });
        g.members.forEach((c, k) => { c.tx = pts[k][0]; c.ty = pts[k][1]; c.tz = pts[k][2]; c.w = r() * 6.28; c.st = 'in'; c.delay = r() * 2; c.vy = 1.5; });
        g.cx = g.spot.x; g.cz = g.spot.z; g.st = 'landing'; g.t = 0; (g as any).toGround = true;
      }
    }
  }
  /** a bird or small animal pottering around its group's centre */
  wander(c: Critter, g: Group, dt: number, speed: number, rad: number) {
    const net = this.host.net;
    c.fly = Math.max(0, c.fly - dt * 5); c.amp *= 0.9; c.pitch *= 0.9; c.roll *= 0.9;
    if (c.st === 'idle') {
      c.walk = Math.max(0, c.walk - dt * 6); c.t -= dt;
      if (c.t <= 0) {
        const a = this.r() * 6.28, d = Math.sqrt(this.r()) * rad, x = g.cx + Math.cos(a) * d, z = g.cz + Math.sin(a) * d, w = net.walkableAt(x, z, c.gy + 0.3);
        if (w && w.kind !== 'road' && Math.abs(w.y - c.gy) < 0.3) { c.tx = x; c.tz = z; c.ty = w.y; c.st = 'walk'; } else c.t = 0.5;
      }
    } else if (c.st === 'walk') {
      if (this.walkTo(c, c.tx, c.tz, speed, dt) < 0.08) { c.st = 'idle'; c.t = 1 + this.r() * 4; }
      if (c.kind === 'crow') c.y = c.gy + Math.abs(Math.sin(this.time * 9 + c.ph)) * 0.05 * c.walk;
    } else { c.st = 'idle'; c.t = this.r() * 2; }
  }
  walkTo(c: Critter, tx: number, tz: number, speed: number, dt: number) {
    const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz);
    if (d > 0.02) {
      const ny = -Math.atan2(dz, dx); c.yaw += clampAng(ny - c.yaw) * Math.min(1, dt * 7);
      const v = Math.min(speed, d * 3), w = this.host.net.walkableAt(c.x + dx / d * v * dt, c.z + dz / d * v * dt, c.gy + 0.3);
      if (w && (w.kind !== 'road' || c.kind === 'cat' || c.kind === 'rat') && Math.abs(w.y - c.gy) < 0.35) { c.x += dx / d * v * dt; c.z += dz / d * v * dt; c.gy = w.y; c.y = w.y; c.walk = Math.min(1, c.walk + dt * 6); }
      else { c.walk = Math.max(0, c.walk - dt * 6); return 0; }
    } else c.walk = Math.max(0, c.walk - dt * 6);
    return d;
  }
  stepCat(g: Group, dt: number, px: number, pz: number, R: number) {
    const c = g.members[0]; if (!c) return; const d = this.threat(c, px, pz), net = this.host.net;
    c.t += dt; c.amp = 0;
    if ((c.st === 'nap' || c.st === 'sit') && d < R) {
      const ax = c.x - px, az = c.z - pz, L = Math.hypot(ax, az) || 1;
      // run-off target: along the sidewalk away from the player, 10-18 m off
      let tx = c.x + ax / L * 14, tz = c.z + az / L * 14;
      for (const k of [14, 9, 18]) { const x = c.x + ax / L * k, z = c.z + az / L * k, w = net.walkableAt(x, z, 0.2); if (w && w.kind !== 'road') { tx = x; tz = z; break; } }
      c.tx = tx; c.tz = tz;
      if (c.st === 'nap' && c.y > c.gy + 0.3) { c.st = 'jump'; c.t = 0; c.hx = c.x; c.hz = c.z; c.ty = c.y; c.cx = c.x + ax / L * 1.3; c.cz = c.z + az / L * 1.3; c.yaw = -Math.atan2(az, ax); }
      else { c.st = 'slink'; c.gy = c.y; }
    }
    if (c.st === 'jump') {
      const t = Math.min(1, c.t / 0.45); c.x = c.hx + (c.cx! - c.hx) * t; c.z = c.hz + (c.cz! - c.hz) * t; c.y = c.ty + (c.gy - c.ty) * t + Math.sin(t * Math.PI) * 0.35; c.walk = 0.5; c.pitch = -0.5 * Math.sin(t * Math.PI);
      if (t >= 1) { const w = net.walkableAt(c.x, c.z, c.gy + 0.3); c.gy = w ? w.y : c.gy; c.y = c.gy; c.st = 'slink'; c.pitch = 0; }
    } else if (c.st === 'slink') {
      c.sy = 0.82; const left = this.walkTo(c, c.tx, c.tz, 1.9, dt);
      if (left < 0.2) { c.st = 'sit'; c.t = 0; }
    } else if (c.st === 'sit') { c.sy = 1; c.walk = Math.max(0, c.walk - dt * 5); if (c.t > 3) c.st = 'loaf'; }
    else if (c.st === 'loaf' || c.st === 'nap') { c.walk = 0; c.sy = 0.62; }
    if (c.st === 'loaf' && d < R) { c.st = 'sit'; c.t = -2; const ax = c.x - px, az = c.z - pz, L = Math.hypot(ax, az) || 1; c.tx = c.x + ax / L * 12; c.tz = c.z + az / L * 12; c.st = 'slink'; }
  }
  stepDog(g: Group, dt: number, px: number, pz: number) { for (const c of g.members) this.stepOneDog(g, c, dt, px, pz); }
  stepOneDog(g: Group, c: Critter, dt: number, px: number, pz: number) {
    const y = g.spot.yard, d = this.threat(c, px, pz);
    c.t += dt;
    // yard frame: along (ux, uz) from -len/2..len/2, out from the fence (ox, oz) 0..depth
    const fx = y.x - y.ox * y.depth / 2, fz = y.z - y.oz * y.depth / 2;   // fence midpoint (the fence is at the sidewalk side)
    if (d < 15) {
      // run to the fence at the point nearest the player and bark (yard frame: u along, o across, centred on the yard)
      const a = Math.max(-y.len / 2 + 0.4, Math.min(y.len / 2 - 0.4, (px - y.x) * y.ux + (pz - y.z) * y.uz));
      const b = Math.max(-y.depth / 2 + 0.4, Math.min(y.depth / 2 - 0.4, (px - y.x) * y.ox + (pz - y.z) * y.oz));
      const tx = y.x + y.ux * a + y.ox * b + (c.ph % 1 - 0.5) * 0.8 * y.ux, tz = y.z + y.uz * a + y.oz * b + (c.ph % 1 - 0.5) * 0.8 * y.uz;
      const left = this.walkToFree(c, tx, tz, 3.2, dt);
      c.sy = 1;
      if (left < 0.3) { c.yaw += clampAng(-Math.atan2(pz - c.z, px - c.x) - c.yaw) * Math.min(1, dt * 6); c.amp = 1; c.pitch = 0.08 * Math.max(0, Math.sin(this.time * 9 + c.ph)); }
      else c.amp = 0.6;
      c.st = 'alert';
    } else {
      c.amp = Math.max(0, c.amp - dt * 0.5); c.pitch *= 0.9;
      if (c.st === 'alert') { c.st = 'idle'; c.t = 0; }
      if (c.st === 'idle' && c.t > 3) { const a = (this.r() - 0.5) * (y.len - 1), b = 0.5 + this.r() * (y.depth - 1); c.tx = fx + y.ux * a + y.ox * b; c.tz = fz + y.uz * a + y.oz * b; c.st = this.r() < 0.3 ? 'run' : 'walk'; }
      if (c.st === 'run' && this.walkToFree(c, c.tx, c.tz, 3, dt) < 0.2) { c.st = 'idle'; c.t = 0; }
      if (c.st === 'walk' && this.walkToFree(c, c.tx, c.tz, 0.9, dt) < 0.2) { c.st = this.r() < 0.5 ? 'lie' : 'idle'; c.t = 0; }
      c.sy = c.st === 'lie' ? 0.72 : 1; if (c.st === 'lie') { c.walk = 0; if (c.t > 25) { c.st = 'idle'; c.t = 0; } }
    }
  }
  /** walk inside a yard (no walkability checks: yards are not sidewalks) */
  walkToFree(c: Critter, tx: number, tz: number, speed: number, dt: number) {
    const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz);
    if (d > 0.05) { const v = Math.min(speed, d * 3); c.x += dx / d * v * dt; c.z += dz / d * v * dt; c.yaw += clampAng(-Math.atan2(dz, dx) - c.yaw) * Math.min(1, dt * 8); c.walk = Math.min(1, c.walk + dt * 5); }
    else c.walk = Math.max(0, c.walk - dt * 5);
    return d;
  }
  stepSquirrel(g: Group, dt: number, px: number, pz: number, R: number) {
    const tr = g.spot.tree!;
    for (const c of g.members) {
      const d = this.threat(c, px, pz); c.t -= dt;
      if (c.st === 'climb' || c.st === 'cling') {
        // on the trunk, head up, facing the bark
        c.pitch = Math.PI / 2 * 0.92; const top = c.gy + 2.2 + (c.ph % 1.5);
        if (c.st === 'climb') { c.y = Math.min(top, c.y + dt * 2.2); c.walk = 1; if (c.y >= top) { c.st = 'cling'; c.t = 4 + this.r() * 6; } }
        else { c.walk = 0; if (d > 12 && c.t <= 0) { c.y -= dt * 1.6; c.walk = 1; c.pitch = -Math.PI / 2 * 0.9; if (c.y <= c.gy) { c.y = c.gy; c.pitch = 0; c.st = 'idle'; c.t = 1; } } }
        continue;
      }
      if (d < R) {
        // dash to the trunk and up
        const ax = tr[0] - c.x, az = tr[1] - c.z, L = Math.hypot(ax, az) || 1, rr = 0.33 * tr[2];
        const tx = tr[0] - ax / L * rr, tz = tr[1] - az / L * rr;
        c.walk = 1; if (this.walkToFree(c, tx, tz, 4, dt) < 0.1) { c.st = 'climb'; c.yaw = -Math.atan2(tr[1] - c.z, tr[0] - c.x); }
        continue;
      }
      // stop-and-go foraging around the tree
      if (c.st === 'idle') { c.walk = 0; c.pitch = c.t > 1 ? -0.0 : 0.35; if (c.t <= 0) { const a = this.r() * 6.28, rr = 1.2 + this.r() * 3; c.tx = tr[0] + Math.cos(a) * rr; c.tz = tr[1] + Math.sin(a) * rr; c.st = 'dash'; } }
      else if (c.st === 'dash') { c.pitch = 0; if (this.walkTo(c, c.tx, c.tz, 2.6, dt) < 0.1) { c.st = 'idle'; c.t = 0.6 + this.r() * 2.5; } }
      else c.st = 'idle';
      c.y = c.gy + (c.st === 'dash' ? Math.abs(Math.sin(this.time * 16 + c.ph)) * 0.03 : 0);
    }
  }
  stepRat(g: Group, dt: number, px: number, pz: number, R: number) {
    for (const c of g.members) {
      const d = this.threat(c, px, pz); c.t -= dt;
      if (c.st === 'gone') continue;
      if (d < R && c.st !== 'flee') { const ax = c.x - px, az = c.z - pz, L = Math.hypot(ax, az) || 1; c.tx = c.x + ax / L * 9; c.tz = c.z + az / L * 9; c.st = 'flee'; }
      if (c.st === 'flee') { if (this.walkTo(c, c.tx, c.tz, 3.6, dt) < 0.3 || c.walk === 0 && this.r() < dt * 3) { c.st = 'gone'; } continue; }   // into a drain
      if (c.st === 'idle') { c.walk = 0; if (c.t <= 0) { const a = this.r() * 6.28; c.tx = g.spot.x + Math.cos(a) * 2.5; c.tz = g.spot.z + Math.sin(a) * 2.5; c.st = 'walk'; } }
      else if (c.st === 'walk') { if (this.walkTo(c, c.tx, c.tz, 2.2, dt) < 0.1) { c.st = 'idle'; c.t = 0.4 + this.r() * 2; } }
      else c.st = 'idle';
    }
    if (g.members.every(c => c.st === 'gone')) { g.spot.cool = this.time + 120; this.release(g); }
  }
  // ---------- drawing ----------
  draw(px: number, pz: number) {
    const B = this.blobs; let nb = 0; const bm = new THREE.Matrix4();
    const blob = (c: Critter, size: number) => { if (nb >= 400) return; const h = c.y - c.gy; if (h > 1.5) return; bm.makeScale(size * (1 - h * 0.4), 1, size * (1 - h * 0.4)); bm.setPosition(c.x, c.gy + 0.012, c.z); B.setMatrixAt(nb++, bm); };
    const size: Record<Kind, number> = { pigeon: 0.32, gull: 0.5, crow: 0.4, sparrow: 0, goose: 0.85, cat: 0.55, dog: 0.9, squirrel: 0.28, rat: 0.26 };
    for (const g of this.groups) {
      const S = this.sp[g.kind];
      for (const c of g.members) {
        if (c.st === 'gone') continue;
        if (Math.hypot(c.x - px, c.z - pz) > DROP) continue;
        const sy = c.sy ?? 1, yo = (g.kind === 'cat' || g.kind === 'dog') && sy < 0.9 ? -(1 - sy) * c.s * (g.kind === 'dog' ? 0.78 : 0.21) : 0;
        const y0 = c.y; c.y += yo; S.push(c); c.y = y0;
        if (size[g.kind] && c.st !== 'climb' && c.st !== 'cling' && g.st !== 'perched' && !(g.kind === 'cat' && c.st === 'nap')) blob(c, size[g.kind] * c.s);
      }
    }
    for (const w of this.wireRows) for (const c of w.birds) this.sp.sparrow.push(c);
    for (const k of Object.keys(this.sp) as Kind[]) this.sp[k].end();
    B.count = nb; B.instanceMatrix.needsUpdate = true;
  }
  /** how many animals are out (for tests) */
  stats() { const o: Record<string, number> = {}; for (const g of this.groups) o[g.kind] = (o[g.kind] || 0) + g.members.filter(c => c.st !== 'gone').length; o.wire = this.wireRows.reduce((a, w) => a + w.birds.length, 0); return o; }
}
void M4;
