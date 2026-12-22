// Instanced props for the 3D city, plus the two per-frame hooks every module can use to stay cheap.
//
//   import { addInstances } from './instancer';
//   const set = addInstances(scene, geometry, material, matrices, { maxDist: 250, castShadow: false });
//
// addInstances(scene, geometry, material, matrices, opts?) -> InstanceSet
//   matrices   THREE.Matrix4[] or a Float32Array with 16 numbers per instance (world transforms)
//   opts.colors         THREE.Color[] or Float32Array (3 per instance): per-instance tint (instanceColor)
//   opts.maxDist        draw only instances within this many metres of the player (default 300). It is scaled by
//                       the graphics preset (gfx().propScale). Infinity = always draw everything.
//   opts.lod            { geometry, dist }: a cheaper geometry drawn for instances beyond `dist` m (also scaled)
//   opts.lod2           a third, cheapest geometry beyond its own dist (needs lod)
//   opts.castShadow     default false. Small props should not cast; trees and big things may.
//   opts.shadowDist     casters only within this many metres (default 60, or a function read at each re-pack)
//   opts.shadowGeometry a low-poly stand-in drawn in the shadow pass instead of `geometry`
//   opts.receiveShadow  default true;  opts.name, opts.renderOrder, opts.parent (default: the scene)
// The set re-packs the visible instances into one InstancedMesh (two with a lod) when the player moves, so a
// prop type costs one draw call however many copies the city has. set.setMatrix(i, m) / set.setColor(i, c)
// change an instance later (re-packed on the next frame). set.dispose() removes it.
//
// Hooks (the host, city3d.ts, drives them every frame; modules only register):
//   onCull(scene, (cam, focus) => ...)          runs right before each render: hide / LOD-switch your meshes
//   onShadowPass(scene, before, after)          runs around the sun's shadow pass: swap in cheap casters,
//                                               hide things that should not cast, then restore in `after`
// Host side: updateInstances(scene, cam, focus) once per frame, and installShadowHooks(renderer, scene) once.
import * as THREE from 'three';
import { GPU } from '../gpu/core';
import { hookShadowPass } from '../gpu/renderer';
import { gfx } from './gfx';

export interface InstOpts {
  colors?: THREE.Color[] | Float32Array; maxDist?: number; lod?: { geometry: THREE.BufferGeometry; dist: number }; lod2?: { geometry: THREE.BufferGeometry; dist: number };
  castShadow?: boolean; shadowDist?: number | (() => number); shadowGeometry?: THREE.BufferGeometry; receiveShadow?: boolean;
  name?: string; renderOrder?: number; parent?: THREE.Object3D;
}
interface SceneState {
  sets: InstanceSet[]; cull: ((cam: THREE.Camera, focus: { x: number; z: number }) => void)[];
  shadow: { before: () => void; after: () => void }[]; scale: number;
}
const states = new WeakMap<THREE.Object3D, SceneState>();
function state(scene: THREE.Object3D): SceneState {
  let s = states.get(scene); if (!s) { s = { sets: [], cull: [], shadow: [], scale: -1 }; states.set(scene, s); } return s;
}
const CELL = 48;
const ck = (ix: number, iz: number) => (ix + 4096) * 8192 + (iz + 4096);

export class InstanceSet {
  n: number; mat: Float32Array; col: Float32Array | null; x: Float32Array; z: Float32Array;
  near: THREE.InstancedMesh; far: THREE.InstancedMesh | null = null; far2: THREE.InstancedMesh | null = null;
  cells = new Map<number, number[]>();
  /** stand-in casters, drawn only in the shadow pass (when opts.shadowGeometry is set) */
  cast: THREE.InstancedMesh | null = null;
  nShadow = 0; lx = 1e9; lz = 1e9; dirty = true; scale = 1;
  constructor(public scene: THREE.Object3D, public geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], matrices: THREE.Matrix4[] | Float32Array, public opts: InstOpts) {
    const n = this.n = matrices instanceof Float32Array ? matrices.length / 16 : matrices.length;
    this.mat = new Float32Array(n * 16);
    if (matrices instanceof Float32Array) this.mat.set(matrices); else matrices.forEach((m, k) => m.toArray(this.mat, k * 16));
    const c = opts.colors; this.col = null;
    if (c) { this.col = new Float32Array(n * 3); if (c instanceof Float32Array) this.col.set(c.subarray(0, n * 3)); else c.forEach((cc, k) => cc.toArray(this.col!, k * 3)); }
    this.x = new Float32Array(n); this.z = new Float32Array(n);
    for (let k = 0; k < n; k++) { this.x[k] = this.mat[k * 16 + 12]; this.z[k] = this.mat[k * 16 + 14]; }
    this.index();
    const mk = (g: THREE.BufferGeometry) => {
      const m = new THREE.InstancedMesh(g, material, Math.max(1, n)); m.count = 0;
      if (this.col) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3), 3);
      m.receiveShadow = opts.receiveShadow ?? true; m.castShadow = false; if (opts.renderOrder) m.renderOrder = opts.renderOrder;
      m.name = opts.name || 'inst'; m.matrixAutoUpdate = false; (opts.parent || scene).add(m); return m;
    };
    this.near = mk(geometry); this.near.castShadow = !!opts.castShadow && !opts.shadowGeometry;
    if (opts.castShadow && opts.shadowGeometry) { this.cast = mk(opts.shadowGeometry); this.cast.castShadow = true; this.cast.visible = false; }
    if (opts.lod) this.far = mk(opts.lod.geometry);
    if (opts.lod && opts.lod2) this.far2 = mk(opts.lod2.geometry);
  }
  index() {
    this.cells.clear();
    for (let k = 0; k < this.n; k++) { const key = ck(Math.floor(this.x[k] / CELL), Math.floor(this.z[k] / CELL)); let a = this.cells.get(key); if (!a) this.cells.set(key, a = []); a.push(k); }
  }
  setMatrix(i: number, m: THREE.Matrix4) { m.toArray(this.mat, i * 16); const ox = this.x[i], oz = this.z[i]; this.x[i] = this.mat[i * 16 + 12]; this.z[i] = this.mat[i * 16 + 14]; if (Math.floor(ox / CELL) !== Math.floor(this.x[i] / CELL) || Math.floor(oz / CELL) !== Math.floor(this.z[i] / CELL)) this.index(); this.dirty = true; }
  setColor(i: number, c: THREE.Color) { if (this.col) { c.toArray(this.col, i * 3); this.dirty = true; } }
  /** re-pack the instances near (px, pz) into the meshes */
  pack(px: number, pz: number, scale: number) {
    const o = this.opts, R = (o.maxDist ?? 300) * scale, L = o.lod ? o.lod.dist * scale : Infinity, sd = this.shadowDist(), S = o.castShadow && sd > 0 ? Math.min(sd, R) : -1;
    const R2 = R * R, L2 = L * L, S2 = S * S, near0: number[] = [], near1: number[] = [], far: number[] = [], cast: number[] = [];
    const put = this.cast ? (k: number, d2: number) => { if (d2 < S2 && S > 0) cast.push(k); (d2 < L2 ? near1 : far).push(k); } : (k: number, d2: number) => { (d2 < S2 && S > 0 ? near0 : d2 < L2 ? near1 : far).push(k); };
    if (!isFinite(R)) { for (let k = 0; k < this.n; k++) { const dx = this.x[k] - px, dz = this.z[k] - pz, d2 = dx * dx + dz * dz; put(k, d2); } }
    else {
      const c0x = Math.floor((px - R) / CELL), c1x = Math.floor((px + R) / CELL), c0z = Math.floor((pz - R) / CELL), c1z = Math.floor((pz + R) / CELL);
      for (let ix = c0x; ix <= c1x; ix++) for (let iz = c0z; iz <= c1z; iz++) {
        const a = this.cells.get(ck(ix, iz)); if (!a) continue;
        for (const k of a) { const dx = this.x[k] - px, dz = this.z[k] - pz, d2 = dx * dx + dz * dz; if (d2 > R2) continue; put(k, d2); }
      }
    }
    if (!this.far) { near1.push(...far); far.length = 0; }
    const write = (m: THREE.InstancedMesh, lists: number[][]) => {
      const A = m.instanceMatrix.array as Float32Array, C = m.instanceColor ? m.instanceColor.array as Float32Array : null; let j = 0;
      for (const list of lists) for (const k of list) { A.set(this.mat.subarray(k * 16, k * 16 + 16), j * 16); if (C && this.col) C.set(this.col.subarray(k * 3, k * 3 + 3), j * 3); j++; }
      m.count = j; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.boundingSphere = null; m.boundingBox = null; if (j) m.computeBoundingSphere();
      m.visible = j > 0;
    };
    write(this.near, [near0, near1]); this.nShadow = near0.length;
    if (this.cast) { write(this.cast, [cast]); this.nShadow = cast.length; this.cast.visible = false; }
    if (this.far && this.far2) {
      const M = o.lod2!.dist * scale, M2 = M * M, mid: number[] = [], last: number[] = [];
      for (const k of far) ((this.x[k] - px) ** 2 + (this.z[k] - pz) ** 2 < M2 ? mid : last).push(k);
      write(this.far, [mid]); write(this.far2, [last]);
    } else if (this.far) write(this.far, [far]);
    this.lx = px; this.lz = pz; this.dirty = false; this.scale = scale;
  }
  shadowDist() { const d = this.opts.shadowDist; return typeof d === 'function' ? d() : d ?? 60; }
  update(px: number, pz: number, scale: number) {
    const R = (this.opts.maxDist ?? 300) * scale, sd = this.opts.castShadow ? this.shadowDist() : 0, step = Math.max(4, Math.min(30, (isFinite(R) ? R : 300) * 0.06, sd > 0 ? sd * 0.25 : 30));
    if (this.dirty || scale !== this.scale || Math.abs(px - this.lx) > step || Math.abs(pz - this.lz) > step) this.pack(px, pz, scale);
  }
  shadowBefore() {
    if (this.far) this.far.visible = false; if (this.far2) this.far2.visible = false;
    if (this.cast) { this.cast.visible = this.nShadow > 0; return; }
    if (!this.opts.castShadow) return;
    this.near.userData.cnt = this.near.count; this.near.count = this.nShadow;
  }
  shadowAfter() {
    if (this.far) this.far.visible = this.far.count > 0; if (this.far2) this.far2.visible = this.far2.count > 0;
    if (this.cast) { this.cast.visible = false; return; }
    if (this.opts.castShadow) this.near.count = this.near.userData.cnt;
  }
  dispose() {
    for (const m of [this.near, this.far, this.far2, this.cast]) if (m) { m.removeFromParent(); m.dispose(); }
    const s = state(this.scene), i = s.sets.indexOf(this); if (i >= 0) s.sets.splice(i, 1);
  }
}

export function addInstances(scene: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], matrices: THREE.Matrix4[] | Float32Array, opts: InstOpts = {}): InstanceSet {
  let top = scene; while (top.parent) top = top.parent; // register with the scene even when given a group in it
  const set = new InstanceSet(top, geometry, material, matrices, { parent: scene, ...opts });
  state(top).sets.push(set); return set;
}
export function onCull(scene: THREE.Object3D, fn: (cam: THREE.Camera, focus: { x: number; z: number }) => void) { state(scene).cull.push(fn); }
export function onShadowPass(scene: THREE.Object3D, before: () => void, after: () => void) { state(scene).shadow.push({ before, after }); }

/** Host: once per frame before rendering. focus = where the player is (car or walker). */
export function updateInstances(scene: THREE.Object3D, cam: THREE.Camera, focus: { x: number; z: number }) {
  const s = state(scene), scale = gfx().propScale;
  for (const set of s.sets) set.update(focus.x, focus.z, scale);
  for (const f of s.cull) f(cam, focus);
}
/** Host: wrap the renderer's shadow pass so registered hooks can swap casters in and out. */
export function installShadowHooks(renderer: THREE.WebGLRenderer, scene: THREE.Object3D) {
  const sm = renderer.shadowMap as any; if (sm.__hooked) { sm.__scene = scene; return; }
  sm.__hooked = true; sm.__scene = scene;
  if (GPU.on) {
    hookShadowPass(renderer, () => sm.__scene,
      () => { const s = state(sm.__scene); for (const set of s.sets) set.shadowBefore(); for (const h of s.shadow) h.before(); },
      () => { const s = state(sm.__scene); for (const h of s.shadow) h.after(); for (const set of s.sets) set.shadowAfter(); });
    return;
  }
  const orig = sm.render.bind(sm);
  sm.render = (lights: any, sc: any, cam: any) => {
    const s = states.get(sm.__scene); if (!s || sc !== sm.__scene || !sm.enabled) return orig(lights, sc, cam);
    for (const set of s.sets) set.shadowBefore();
    for (const h of s.shadow) h.before();
    try { orig(lights, sc, cam); } finally {
      for (const h of s.shadow) h.after();
      for (const set of s.sets) set.shadowAfter();
    }
  };
}
