// Car looks for the 3D city: shared PBR materials (clear-coat paint with a sky/skyline reflection map, tinted
// glass, LED lamps), a light "AI" level of detail that merges a car into four or five draw calls, instanced
// wheels that spin for all AI cars, soft contact shadows, and the player car's lamps (brake lights, headlights).
// Models come from art/cars3d.py: front faces +x, node 'body' plus 'wheel_fl/fr/rl/rr', material names below.
import * as THREE from 'three';
import { GPU, moves } from '../gpu/core';
import { lampStage } from '../gpu/stages';
import { pmremFor } from '../gpu/renderer';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const INFO = new WeakMap<THREE.Object3D, CarInfo>();
export const carInfo = (o: THREE.Object3D) => INFO.get(o);
export interface CarInfo {
  file: string; len: number; wid: number; r: number;
  wheels: { pos: THREE.Vector3; front: boolean; right: boolean }[];
  lod: THREE.Group;                   // merged meshes for AI cars (no wheels)
  wheelGeo: { dark: THREE.BufferGeometry; bright: THREE.BufferGeometry } | null;
  paintHex: string;
}

// ---------- environment for reflections: sky, bright horizon, a ring of skyline, dark ground ----------
let envTex: THREE.Texture | null = null;
export function carEnv(renderer: THREE.WebGLRenderer) {
  if (envTex) return envTex;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, 256); sky.addColorStop(0, '#5d7fae'); sky.addColorStop(0.7, '#b9cde2'); sky.addColorStop(1, '#eef3f7');
  g.fillStyle = sky; g.fillRect(0, 0, 1024, 256);
  let r = 99; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let x = 0; x < 1024;) { const w = 10 + rnd() * 40, h = 8 + rnd() * 46; g.fillStyle = `hsl(${205 + rnd() * 20},${8 + rnd() * 10}%,${34 + rnd() * 22}%)`; g.fillRect(x, 256 - h, w, h); x += w + rnd() * 6; }
  const gr = g.createLinearGradient(0, 256, 0, 512); gr.addColorStop(0, '#6b6e72'); gr.addColorStop(0.2, '#47494c'); gr.addColorStop(1, '#2c2d2f');
  g.fillStyle = gr; g.fillRect(0, 256, 1024, 256);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const pm = pmremFor(renderer); envTex = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
  return envTex;
}

// ---------- shared materials ----------
const lib = new Map<string, THREE.Material>();
export const lampMats = { head: [] as THREE.MeshStandardMaterial[], tail: [] as THREE.MeshStandardMaterial[], ai: null as THREE.MeshStandardMaterial | null };
const envMats: THREE.MeshStandardMaterial[] = [];
let env: THREE.Texture | null = null;
function std(o: THREE.MeshStandardMaterialParameters, name: string) { const m = new THREE.MeshStandardMaterial({ envMap: env, ...o }); m.name = name; envMats.push(m); return m; }
const PLATE_STATES: Record<string, string> = { nyc: 'NEW YORK', la: 'CALIFORNIA', sd: 'CALIFORNIA', mia: 'FLORIDA', hsv: 'ALABAMA', ric: 'VIRGINIA', las: 'NEVADA', sea: 'WASHINGTON', cle: 'OHIO' };
/** Cars carry the plates of the city you are in. */
function plateState() { const id = (globalThis as any).__game?.G?.S?.city || 'dc'; return PLATE_STATES[id] || 'DISTRICT OF COLUMBIA'; }
function plateTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d')!;
  g.fillStyle = '#f4f5f2'; g.fillRect(0, 0, 256, 64); g.strokeStyle = '#2b3d6b'; g.lineWidth = 3; g.strokeRect(3, 3, 250, 58);
  g.fillStyle = '#c0282c'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.fillText(plateState(), 128, 17);
  g.fillStyle = '#1d2a55'; g.font = 'bold 34px sans-serif'; g.fillText('GC 4821', 128, 53);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.flipY = false; return t;   // glTF UVs are top-down
}
export function paintMat(color: string) {
  const key = 'paint' + color; let m = lib.get(key) as THREE.MeshPhysicalMaterial; if (m) return m;
  m = new THREE.MeshPhysicalMaterial({ color, metalness: 0.4, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.06, envMap: env, envMapIntensity: 1 });
  m.name = 'paint'; envMats.push(m); lib.set(key, m); return m;
}
/** The game material for a material name from the GLB. */
export function carMat(src: THREE.Material): THREE.Material {
  const name = src.name || 'trim', col = '#' + ((src as THREE.MeshStandardMaterial).color?.getHexString() || '808080');
  if (name === 'paint') return paintMat(col);
  const key = ['cargo', 'stripe', 'livery', 'caliper'].includes(name) ? name + col : name === 'plate' ? 'plate' + plateState() : name;
  let m = lib.get(key); if (m) return m;
  switch (name) {
    case 'trim': m = std({ color: '#0c0d0f', roughness: 0.32, metalness: 0.2 }, name); break;
    case 'tyre': m = std({ color: '#1b1b1d', roughness: 0.92, metalness: 0 }, name); break;
    case 'glass': m = std({ color: '#091017', roughness: 0.03, metalness: 0.2, transparent: true, opacity: 0.8, side: THREE.DoubleSide, envMapIntensity: 1.6 }, name); break;
    case 'alloy': m = std({ color: '#c9cdd3', roughness: 0.26, metalness: 1 }, name); break;
    case 'head': { const h = std({ color: '#d4dbe4', roughness: 0.1, metalness: 0.3, emissive: '#fff2dc', emissiveIntensity: 0.6 }, name); lampMats.head.push(h); m = h; break; }
    case 'tail': { const t = std({ color: '#4a0306', roughness: 0.12, metalness: 0.1, emissive: '#ff0000', emissiveIntensity: 0.35 }, name); lampMats.tail.push(t); m = t; break; }
    case 'seat': case 'interior': m = std({ color: '#2b2c2f', roughness: 0.85, metalness: 0 }, name); break;
    case 'plate': m = std({ color: '#ffffff', roughness: 0.5, metalness: 0, map: plateTex() }, name); break;
    case 'lbred': m = std({ color: '#c01010', emissive: '#ff2020', emissiveIntensity: 2.2 }, name); break;
    case 'lbblue': m = std({ color: '#1a3ad8', emissive: '#3050ff', emissiveIntensity: 2.2 }, name); break;
    case 'signw': m = std({ color: '#fff6d0', emissive: '#fff0b0', emissiveIntensity: 0.9 }, name); break;
    case 'livery': m = std({ color: col, roughness: 0.3, metalness: 0.3 }, name); break;
    default: m = std({ color: col, roughness: 0.5, metalness: 0 }, name);
  }
  lib.set(key, m); return m;
}
const LAMP_COL: Record<string, string> = { head: '#fff3e0', tail: '#ff2010', lbred: '#ff2020', lbblue: '#3050ff', signw: '#fff0b0' };
function aiMats() {
  let misc = lib.get('ai_misc') as THREE.MeshStandardMaterial, lamp = lampMats.ai;
  if (!misc) { misc = std({ vertexColors: true, roughness: 0.5, metalness: 0.15 }, 'ai_misc'); lib.set('ai_misc', misc); }
  if (!lamp) {
    lamp = lampMats.ai = std({ vertexColors: true, roughness: 0.2, metalness: 0.1, emissive: '#ffffff', emissiveIntensity: 0.5 }, 'ai_lamp');
    if (GPU.on) lampStage(lamp);
    else lamp.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;'); };
    if (!GPU.on) lamp.customProgramCacheKey = () => 'ai_lamp';
  }
  return { misc, lamp };
}

// ---------- preparing a loaded model ----------
function bare(o: THREE.Mesh, rel: THREE.Matrix4, color?: THREE.Color) {
  const src = o.geometry, g = new THREE.BufferGeometry();
  g.setAttribute('position', src.attributes.position.clone()); g.setAttribute('normal', src.attributes.normal.clone());
  if (src.index) g.setIndex(src.index.clone()); else g.setIndex([...Array(src.attributes.position.count).keys()]);
  g.applyMatrix4(rel);
  if (color) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = color.r; a[i * 3 + 1] = color.g; a[i * 3 + 2] = color.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
  return g;
}
// userData that must not be JSON-copied when three clones an object
function hide(o: THREE.Object3D, kv: Record<string, unknown>) { for (const k of Object.keys(kv)) Object.defineProperty(o.userData, k, { value: kv[k], enumerable: false, configurable: true, writable: true }); }
const isWheel = (o: THREE.Object3D | null): THREE.Object3D | null => { for (; o; o = o.parent) if (/^wheel_/.test(o.name)) return o; return null; };

/** Converts materials in place and builds the AI level of detail; keeps the result in a WeakMap (carInfo()). */
export function prepareCar(root: THREE.Object3D, file: string, renderer: THREE.WebGLRenderer): CarInfo {
  env = carEnv(renderer);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3());
  const buckets: Record<string, THREE.BufferGeometry[]> = { paint: [], glass: [], misc: [], lamp: [] };
  const wd: THREE.BufferGeometry[] = [], wb: THREE.BufferGeometry[] = [];
  const wheels: CarInfo['wheels'] = []; let r = 0.35, paintHex = '#808080', wheelRef: THREE.Object3D | null = null;
  root.traverse((o) => {
    if (/^wheel_/.test(o.name)) {
      const p = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      wheels.push({ pos: p, front: /^wheel_f/.test(o.name), right: p.z > 0 }); r = p.y;
      if (!wheelRef || o.name === 'wheel_fl') wheelRef = o;
    }
  });
  root.traverse((o: any) => {
    if (!o.isMesh) return;
    const src = o.material as THREE.Material, name = src.name;
    o.material = carMat(src); o.castShadow = true; o.receiveShadow = true;
    if (name === 'paint') paintHex = '#' + (src as THREE.MeshStandardMaterial).color.getHexString();
    const w = isWheel(o);
    if (w) {
      if (w !== wheelRef) return;
      const rel = new THREE.Matrix4().copy(w.matrixWorld).invert().multiply(o.matrixWorld);
      (name === 'alloy' || name === 'caliper' ? wb : wd).push(bare(o, rel));
      return;
    }
    if (name === 'seat') return;   // seats, steering wheel: player car only
    const key = name === 'paint' ? 'paint' : name === 'glass' ? 'glass' : LAMP_COL[name] ? 'lamp' : 'misc';
    const col = key === 'lamp' ? new THREE.Color(LAMP_COL[name]) : key === 'misc' ? (o.material as THREE.MeshStandardMaterial).color.clone() : undefined;
    if (col && key === 'misc' && name === 'alloy') col.multiplyScalar(0.8);
    buckets[key].push(bare(o, o.matrixWorld, col));
  });
  const lod = new THREE.Group(); const am = aiMats();
  for (const k of Object.keys(buckets)) {
    if (!buckets[k].length) continue;
    const g = mergeGeometries(buckets[k]); if (!g) continue;
    const m = new THREE.Mesh(g, k === 'paint' ? paintMat(paintHex) : k === 'glass' ? carMat(Object.assign(new THREE.MeshStandardMaterial(), { name: 'glass' })) : k === 'lamp' ? am.lamp : am.misc);
    m.name = 'lod_' + k; m.castShadow = k === 'paint'; m.receiveShadow = k !== 'lamp'; lod.add(m);
  }
  const wheelGeo = wd.length && wb.length ? { dark: mergeGeometries(wd)!, bright: mergeGeometries(wb)! } : null;
  const info: CarInfo = { file, len: size.x, wid: Math.min(size.z, 2.3), r, wheels, lod, wheelGeo, paintHex };
  INFO.set(root, info); return info;
}

/** A car object: the AI level of detail by default, or the full model with live wheels for the player. */
export function cloneCar(root: THREE.Object3D, color: string | null, full: boolean) {
  const info = INFO.get(root)!, w = new THREE.Group();
  if (!full) {
    const c = info.lod.clone(true);
    if (color) c.traverse((m: any) => { if (m.isMesh && m.name === 'lod_paint') m.material = paintMat(color); });
    w.add(c); hide(w, { car: info }); return w;
  }
  const c = root.clone(true); w.add(c);
  let body: THREE.Object3D | null = null; const wheels: THREE.Object3D[] = [];
  const head = (carMat(Object.assign(new THREE.MeshStandardMaterial(), { name: 'head' })) as THREE.MeshStandardMaterial).clone();
  const tail = (carMat(Object.assign(new THREE.MeshStandardMaterial(), { name: 'tail' })) as THREE.MeshStandardMaterial).clone();
  c.traverse((o: any) => {
    if (o.name === 'body') body = o;
    if (/^wheel_/.test(o.name)) { o.rotation.order = 'YZX'; o.userData.front = /^wheel_f/.test(o.name); wheels.push(o); }
    if (o.isMesh) {
      if (o.material.name === 'paint' && color) o.material = paintMat(color);
      else if (o.material.name === 'head') o.material = head;
      else if (o.material.name === 'tail') o.material = tail;
    }
  });
  if (body) { (body as THREE.Object3D).userData.y0 = (body as THREE.Object3D).position.y; (body as THREE.Object3D).rotation.order = 'YZX'; }
  hide(w, { car: info, body, wheels, head, tail, full: true });
  return w;
}

// ---------- per-frame effects: instanced AI wheels, contact shadows, lamps at night ----------
function blobTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
export class CarFx {
  scene: THREE.Scene; cars: { o: THREE.Object3D; info: CarInfo; spin: number; px: number; pz: number }[] = [];
  wheelSets = new Map<string, { dark: THREE.InstancedMesh; bright: THREE.InstancedMesh; n: number }>();
  blobs: THREE.InstancedMesh;
  constructor(scene: THREE.Scene) {
    this.scene = scene;
    const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.blobs = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 256);
    this.blobs.count = 0; this.blobs.frustumCulled = false; this.blobs.renderOrder = 1; scene.add(this.blobs);
  }
  track(o: THREE.Object3D) { const info = o.userData.car as CarInfo; if (info) this.cars.push({ o, info, spin: 0, px: NaN, pz: NaN }); }
  set(info: CarInfo) {
    let s = this.wheelSets.get(info.file); if (s || !info.wheelGeo) return s;
    const mk = (g: THREE.BufferGeometry, mat: THREE.Material) => { if (GPU.on) moves(mat); const m = new THREE.InstancedMesh(g, mat, 4 * 96); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; this.scene.add(m); return m; };
    s = { dark: mk(info.wheelGeo.dark, carMat(Object.assign(new THREE.MeshStandardMaterial(), { name: 'tyre' }))), bright: mk(info.wheelGeo.bright, carMat(Object.assign(new THREE.MeshStandardMaterial(), { name: 'alloy' }))), n: 0 };
    this.wheelSets.set(info.file, s); return s;
  }
  update(dt: number, night: number, cam: THREE.Camera) {
    this.cars = this.cars.filter(c => c.o.parent);
    for (const s of this.wheelSets.values()) s.n = 0;
    let nb = 0; const m = new THREE.Matrix4(), t = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YZX'), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
    const cp = cam.position;
    for (const c of this.cars) {
      if (!c.o.visible) continue;
      c.o.updateMatrixWorld();
      const me = c.o.matrixWorld.elements, x = me[12], y = me[13], z = me[14];
      const far = (x - cp.x) ** 2 + (z - cp.z) ** 2 > 420 * 420;
      if (nb < 256 && !far) {
        t.compose(v.set(0, 0.035, 0), q.identity(), v.clone().set(c.info.len * 1.12, 1, c.info.wid * 1.35));
        m.multiplyMatrices(c.o.matrixWorld, t); this.blobs.setMatrixAt(nb++, m);
      }
      if (c.o.userData.full || far) { c.px = x; c.pz = z; continue; }
      const fx = me[0], fz = me[2];
      if (!isNaN(c.px)) c.spin += ((x - c.px) * fx + (z - c.pz) * fz) / Math.hypot(fx, fz) / c.info.r;
      c.px = x; c.pz = z;
      const s = this.set(c.info); if (!s) continue;
      for (const w of c.info.wheels) {
        if (s.n >= 4 * 96) break;
        e.set(0, w.right ? Math.PI : 0, w.right ? c.spin : -c.spin); q.setFromEuler(e);
        t.compose(w.pos, q, one); m.multiplyMatrices(c.o.matrixWorld, t);
        s.dark.setMatrixAt(s.n, m); s.bright.setMatrixAt(s.n, m); s.n++;
      }
    }
    for (const s of this.wheelSets.values()) { s.dark.count = s.bright.count = s.n; s.dark.instanceMatrix.needsUpdate = s.bright.instanceMatrix.needsUpdate = true; }
    this.blobs.count = nb; this.blobs.instanceMatrix.needsUpdate = true;
    (this.blobs.material as THREE.MeshBasicMaterial).opacity = 1 - night * 0.4;
    // lamps and reflections follow the time of day
    for (const h of lampMats.head) h.emissiveIntensity = 0.6 + night * 3.2;
    for (const h of lampMats.tail) h.emissiveIntensity = 0.35 + night * 0.9;
    if (lampMats.ai) lampMats.ai.emissiveIntensity = 0.5 + night * 2.6;
    const ei = 1 - night * 0.75; for (const mm of envMats) mm.envMapIntensity = (mm.name === 'glass' ? 1.6 : 1) * ei;
  }
}
