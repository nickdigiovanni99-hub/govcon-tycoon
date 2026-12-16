// Shared helpers for the street-life modules (utilities.ts, clutter.ts, fauna.ts): a vertex-coloured geometry
// builder, distance-culled static instancing, district classification of blocks (city detail bible, density
// table) and the sidewalk zones along every grade street. World units are metres, +x east, +z north, y up.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { RoadNet, RoadEdge } from './roadnet';
import { SIDEWALK, KERB } from './roadnet';

export { SIDEWALK, KERB };
export type V3 = [number, number, number];

/** What the street modules need from City3D. */
export interface StreetHost {
  scene: THREE.Scene; net: RoadNet; renderer: THREE.WebGLRenderer; cam: THREE.Camera;
  map: { grid: { cols: number; rows: number; pitch: number; road: number; block: number }; blocks: any[]; megas: any[] };
  colliders: { x0: number; z0: number; x1: number; z1: number }[];
  focus(): { x: number; z: number };
  st: { x: number; z: number; speed: number };
  foot: { active: boolean } | null;
  lastHour: number;
}

export function rng(seed: number) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const hash2 = (i: number, j: number, k = 0) => rng(i * 7919 + j * 104729 + k * 1299709 + 17)();

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
/** Translation, yaw (about y), uniform-or-per-axis scale and extra pitch/roll. */
export function M4(x: number, y: number, z: number, yaw = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) {
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, yaw, rz, 'YXZ')), _s.set(sx, sy, sz));
}
/** yaw that turns local +x to face direction (dx, dz) */
export const yawOf = (dx: number, dz: number) => -Math.atan2(dz, dx);

type ColorFn = (p: THREE.Vector3, n: THREE.Vector3) => THREE.Color;
/**
 * Geometry builder: adds transformed parts with a vertex colour (a colour, or a function of the transformed
 * position and normal), and optionally a rig attribute (part id and pivot) for the animal vertex shader.
 */
export class Kit {
  parts: THREE.BufferGeometry[] = [];
  rig = false;
  add(g: THREE.BufferGeometry, m: THREE.Matrix4 | null, col: string | THREE.Color | ColorFn, part = 0, pivot: V3 = [0, 0, 0]) {
    let gg = g.index ? g.toNonIndexed() : g.clone();
    if (m) gg.applyMatrix4(m);
    for (const k of Object.keys(gg.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') gg.deleteAttribute(k);
    if (!gg.attributes.normal) gg.computeVertexNormals();
    if (!gg.attributes.uv) gg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(gg.attributes.position.count * 2), 2));
    const P = gg.attributes.position, N = gg.attributes.normal, n = P.count, c = new Float32Array(n * 3), r = new Float32Array(n * 4);
    const fixed = typeof col === 'function' ? null : new THREE.Color(col as any), vp = new THREE.Vector3(), vn = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      let cc = fixed; if (!cc) { vp.fromBufferAttribute(P, i); vn.fromBufferAttribute(N, i); cc = (col as ColorFn)(vp, vn); }
      c[i * 3] = cc.r; c[i * 3 + 1] = cc.g; c[i * 3 + 2] = cc.b;
      r[i * 4] = part; r[i * 4 + 1] = pivot[0]; r[i * 4 + 2] = pivot[1]; r[i * 4 + 3] = pivot[2];
    }
    gg.setAttribute('color', new THREE.BufferAttribute(c, 3));
    gg.setAttribute('aRig', new THREE.BufferAttribute(r, 4));
    if (part) this.rig = true;
    this.parts.push(gg); return this;
  }
  /** box centred at (x, y, z), turned by yaw */
  box(x: number, y: number, z: number, sx: number, sy: number, sz: number, col: string | THREE.Color | ColorFn, yaw = 0, rx = 0, rz = 0, part = 0, pivot: V3 = [0, 0, 0]) {
    return this.add(new THREE.BoxGeometry(sx, sy, sz), M4(x, y, z, yaw, 1, 1, 1, rx, rz), col, part, pivot);
  }
  /** cylinder from radius r0 (bottom) to r1 (top), centred at (x, y, z) */
  cyl(x: number, y: number, z: number, r0: number, r1: number, h: number, col: string | THREE.Color | ColorFn, seg = 10, rx = 0, rz = 0, yaw = 0, part = 0, pivot: V3 = [0, 0, 0]) {
    return this.add(new THREE.CylinderGeometry(r1, r0, h, seg), M4(x, y, z, yaw, 1, 1, 1, rx, rz), col, part, pivot);
  }
  /** a tube along points */
  tube(pts: V3[], r: number, col: string | THREE.Color | ColorFn, seg = 6, rs = 6, part = 0, pivot: V3 = [0, 0, 0]) {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    return this.add(new THREE.TubeGeometry(curve, seg, r, rs, false), null, col, part, pivot);
  }
  /** an ellipsoid */
  ell(x: number, y: number, z: number, rx: number, ry: number, rz: number, col: string | THREE.Color | ColorFn, ws = 10, hs = 7, yaw = 0, pitch = 0, roll = 0, part = 0, pivot: V3 = [0, 0, 0]) {
    return this.add(new THREE.SphereGeometry(1, ws, hs), M4(x, y, z, yaw, rx, ry, rz, pitch, roll), col, part, pivot);
  }
  build(keepRig = this.rig) {
    const g = mergeGeometries(this.parts, false)!;
    if (!keepRig) g.deleteAttribute('aRig');
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
/** vertex colour that is lighter on top and darker underneath (cheap ambient occlusion) */
export const shade = (top: string, bottom?: string, k = 0.55): ColorFn => {
  const a = new THREE.Color(top), b = new THREE.Color(bottom || top).multiplyScalar(bottom ? 1 : k), c = new THREE.Color();
  return (_p, n) => c.copy(b).lerp(a, Math.max(0, Math.min(1, n.y * 0.5 + 0.5)));
};

// ---------- materials ----------
const matCache = new Map<string, THREE.Material>();
/** shared vertex-coloured PBR materials: 'matte', 'paint', 'metal', 'steel', 'plastic' */
export function vcMat(kind: 'matte' | 'paint' | 'metal' | 'steel' | 'plastic' | 'wood'): THREE.MeshStandardMaterial {
  let m = matCache.get(kind) as THREE.MeshStandardMaterial | undefined; if (m) return m;
  const p: Record<string, [number, number]> = { matte: [0.92, 0], paint: [0.5, 0.15], metal: [0.38, 0.75], steel: [0.28, 0.9], plastic: [0.6, 0], wood: [0.85, 0] };
  m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: p[kind][0], metalness: p[kind][1] });
  matCache.set(kind, m); return m;
}

// ---------- distance-culled static instancing ----------
interface Group { geo: THREE.BufferGeometry; mat: THREE.Material; shadow: boolean; radius: number; items: { m: THREE.Matrix4; c?: THREE.Color }[]; mesh?: THREE.InstancedMesh; all?: Float32Array; cols?: Float32Array | null; xs?: Float32Array; zs?: Float32Array }
/**
 * Collects instances per (geometry, material) and builds one InstancedMesh each. update() re-packs each mesh
 * with the instances within its radius of the player when the player has moved far enough.
 */
export class Scatter {
  groups = new Map<string, Group>();
  root = new THREE.Group(); lx = 1e9; lz = 1e9;
  constructor(scene: THREE.Object3D, name: string) { this.root.name = name; scene.add(this.root); }
  kind(key: string, geo: () => THREE.BufferGeometry, mat: THREE.Material, shadow = false, radius = 220) {
    let g = this.groups.get(key); if (!g) { g = { geo: geo(), mat, shadow, radius, items: [] }; this.groups.set(key, g); } return g;
  }
  add(key: string, m: THREE.Matrix4, c?: string | THREE.Color) { const g = this.groups.get(key); if (!g) throw new Error('no kind ' + key); g.items.push({ m, c: c == null ? undefined : new THREE.Color(c as any) }); }
  count(key: string) { return this.groups.get(key)?.items.length || 0; }
  finish() {
    for (const g of this.groups.values()) {
      if (!g.items.length) continue;
      const n = g.items.length, mesh = new THREE.InstancedMesh(g.geo, g.mat, n), white = new THREE.Color(1, 1, 1), hasC = g.items.some(i => i.c);
      g.items.forEach((it, k) => { mesh.setMatrixAt(k, it.m); if (hasC) mesh.setColorAt(k, it.c || white); });
      mesh.castShadow = g.shadow; mesh.receiveShadow = true; mesh.frustumCulled = false;
      g.mesh = mesh; g.all = (mesh.instanceMatrix.array as Float32Array).slice(); g.cols = mesh.instanceColor ? (mesh.instanceColor.array as Float32Array).slice() : null;
      g.xs = new Float32Array(n); g.zs = new Float32Array(n); for (let k = 0; k < n; k++) { g.xs[k] = g.all[k * 16 + 12]; g.zs[k] = g.all[k * 16 + 14]; }
      mesh.count = 0; this.root.add(mesh); g.items = [];
    }
  }
  update(px: number, pz: number, force = false) {
    if (!force && Math.hypot(px - this.lx, pz - this.lz) < 24) return; this.lx = px; this.lz = pz;
    for (const g of this.groups.values()) {
      const m = g.mesh; if (!m) continue;
      const A = m.instanceMatrix.array as Float32Array, C = m.instanceColor ? m.instanceColor.array as Float32Array : null, r2 = g.radius * g.radius; let k = 0;
      for (let i = 0; i < g.xs!.length; i++) {
        const dx = g.xs![i] - px, dz = g.zs![i] - pz; if (dx * dx + dz * dz > r2) continue;
        if (k !== i) { A.set(g.all!.subarray(i * 16, i * 16 + 16), k * 16); if (C && g.cols) C.set(g.cols.subarray(i * 3, i * 3 + 3), k * 3); }
        k++;
      }
      m.count = k; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.visible = k > 0;
    }
  }
  get total() { let n = 0; for (const g of this.groups.values()) n += g.xs?.length || 0; return n; }
}

/** Static merged meshes binned into cells, shown only within a radius of the player. */
export class Chunks {
  cells = new Map<string, Map<THREE.Material, Kit>>(); meshes: { m: THREE.Mesh; x: number; z: number }[] = []; size: number;
  root = new THREE.Group();
  constructor(scene: THREE.Object3D, name: string, size = 90, public radius = 260) { this.size = size; this.root.name = name; scene.add(this.root); }
  kit(x: number, z: number, mat: THREE.Material) {
    const key = Math.floor(x / this.size) + ',' + Math.floor(z / this.size); let c = this.cells.get(key); if (!c) { c = new Map(); this.cells.set(key, c); }
    let k = c.get(mat); if (!k) { k = new Kit(); c.set(mat, k); } return k;
  }
  finish(shadow = false) {
    for (const [key, c] of this.cells) {
      const [i, j] = key.split(',').map(Number);
      for (const [mat, k] of c) { if (!k.parts.length) continue; const m = new THREE.Mesh(k.build(false), mat); m.castShadow = shadow; m.receiveShadow = true; this.root.add(m); this.meshes.push({ m, x: (i + 0.5) * this.size, z: (j + 0.5) * this.size }); }
    }
    this.cells.clear();
  }
  update(px: number, pz: number) { const r = this.radius + this.size * 0.71; for (const c of this.meshes) c.m.visible = Math.hypot(c.x - px, c.z - pz) < r; }
}

// ---------- districts (city detail bible: clutter / trash density 1-10) ----------
export type District = 'luxury' | 'downtown' | 'residential' | 'industrial' | 'tourist' | 'poor' | 'federal' | 'park' | 'none';
export const DENSITY: Record<District, [number, number]> = {
  luxury: [3, 1], downtown: [6, 4], residential: [6, 3], industrial: [7, 6], tourist: [7, 5], poor: [9, 8], federal: [5, 2], park: [3, 2], none: [0, 0],
};
const FED = /^(civic|brutalist|gov_tower|state_capitol)/, TOWER = /^(tower|glass|office|deco_tower|casino)/, RES = /^(rowhouses|apartments|brownstones|stucco|deco_(mint|pink|yellow))/, IND = /^(garage|terminal|hangar)/, TOUR = /^(hotel|retail|pavilion|marina|pier)/;
export class Districts {
  grid = new Map<string, District>(); P: number; R: number;
  constructor(public map: StreetHost['map'], net: RoadNet) {
    const Gd = map.grid; this.P = Gd.pitch; this.R = Gd.road;
    const by = new Map<string, any>(); for (const b of map.blocks) by.set(b.i + ',' + b.j, b);
    const near = (i: number, j: number, f: (b: any) => boolean) => { for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const b = by.get((i + a) + ',' + (j + c)); if ((a || c) && b && f(b)) return true; } return false; };
    for (const b of map.blocks) {
      let d: District;
      if (b.kind === 'water') d = 'none';
      else if (b.kind === 'park') d = 'park';
      else if (b.kind === 'plaza' || b.kind === 'beach') d = 'tourist';
      else {
        const lots: string[] = (b.lots || []).filter(Boolean), n = (re: RegExp) => lots.filter(l => re.test(l)).length;
        const fed = n(FED), tow = n(TOWER), res = n(RES), ind = n(IND), tour = n(TOUR), h = hash2(b.i, b.j, 3);
        const name = String(b.name || '');
        if (/georgetown/i.test(name) || near(b.i, b.j, q => /georgetown/i.test(String(q.name || ''))) && res >= 2) d = 'luxury';
        else if (/wharf/i.test(name)) d = 'tourist';
        else if (fed >= 2 || (b.wide && fed >= 1)) d = 'federal';
        else if (ind >= 2 || (ind >= 1 && lots.length <= 2)) d = 'industrial';
        else if (tow >= 2 && tow >= res) d = 'downtown';
        else if (tour >= 2 && (near(b.i, b.j, q => q.kind === 'water' || q.kind === 'park' || q.kind === 'beach'))) d = 'tourist';
        else if (res >= 2) d = ind >= 1 || h < 0.3 ? 'poor' : h > 0.86 ? 'luxury' : 'residential';
        else d = tow >= 1 ? 'downtown' : tour >= 2 ? 'tourist' : 'residential';
      }
      this.grid.set(b.i + ',' + b.j, d);
    }
    for (const m of map.megas) for (let i = m.i0; i <= m.i1; i++) for (let j = m.j0; j <= m.j1; j++) this.grid.set(i + ',' + j, 'federal');
    if (net.mallRect) { const r = net.mallRect; for (const b of map.blocks) { const x = this.R + b.i * this.P + 1, z = this.R + b.j * this.P + 1; if (x > r[0] - 1 && x < r[2] && z > r[1] - 1 && z < r[3]) this.grid.set(b.i + ',' + b.j, 'park'); } }
  }
  block(x: number, z: number) { return [Math.floor((x - this.R) / this.P), Math.floor((z - this.R) / this.P)] as [number, number]; }
  at(x: number, z: number): District { const [i, j] = this.block(x, z); return this.grid.get(i + ',' + j) || 'none'; }
  /** the building model on the lot at (x, z), or null */
  lot(x: number, z: number): string | null {
    const [i, j] = this.block(x, z), b = this.map.blocks.find((q: any) => q.i === i && q.j === j); if (!b || !b.lots) return null;
    const fx = (x - this.R - i * this.P) / this.map.grid.block, fz = (z - this.R - j * this.P) / this.map.grid.block;
    if (b.wide) return b.lots[fz < 0.5 ? 0 : 1] || null;
    return b.lots[(fx < 0.5 ? 0 : 1) + (fz < 0.5 ? 0 : 2)] || null;
  }
  isMall(x: number, z: number, net: RoadNet) { const r = net.mallRect; return !!r && x > r[0] && x < r[2] && z > r[1] && z < r[3]; }
}

// ---------- sidewalk zones along grade streets ----------
/** A point on the sidewalk on one side of a street: d metres in from the kerb, s metres along the edge.
 *  (inx, inz) points from the sidewalk toward the road, (dx, dz) along the edge from a to b. */
export interface Spot { x: number; y: number; z: number; inx: number; inz: number; dx: number; dz: number }
export interface Side {
  e: RoadEdge; sg: number; dist: District; avenue: boolean; s0: number; s1: number; mall: boolean;
  spot(s: number, d: number): Spot;
  /** true where (s, d) is on a public sidewalk, clear of buildings and of what roads.ts put there */
  ok(s: number, d: number, r?: number): boolean;
  /** true where the building behind (s) is a rowhouse with a stoop reaching ~2.2 m into the sidewalk */
  stoop(s: number): boolean;
  /** reserve a stretch [s-w, s+w] of a lateral zone so later items avoid it */
  take(s: number, w: number, zone: number): void; free(s: number, w: number, zone: number): boolean;
}
/** Sidewalk zones: 0 kerb (d < 1), 1 furniture strip (1..2.1), 2 walkway (2.1..2.9), 3 frontage (2.9..4) */
export const zoneOf = (d: number) => d < 1 ? 0 : d < 2.1 ? 1 : d < 2.9 ? 2 : 3;
export function sides(net: RoadNet, D: Districts, colliders: StreetHost['colliders']): Side[] {
  const out: Side[] = [], R = 18;
  const bare = (x: number, z: number) => net.blocks.some(b => b.bare && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
  const inBld = (x: number, z: number, r: number) => colliders.some(c => x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1);
  for (const e of net.edges) {
    if (e.struct !== 'grade' || e.len < 40) continue;
    const avenue = e.cls === 'avenue' || e.cls === 'parkway';
    for (const sg of [-1, 1]) {
      const spot = (s: number, d: number): Spot => { const a = net.at(e, s, sg * (R / 2 + d)); return { x: a.x, y: a.y + KERB, z: a.z, inx: -sg * -a.dz, inz: -sg * a.dx, dx: a.dx, dz: a.dz }; };
      const mid = spot(e.len / 2, 7), dist = D.at(mid.x, mid.z), m2 = spot(e.len / 2, 2), mall = net.groundAt(m2.x, m2.z)?.kind === 'mall';
      if (dist === 'none') continue;
      // what roads.ts already placed: lamps (zone 0, every 20-30 m), hydrant / bin / news boxes near the corners,
      // benches mid-block, the bus stop, and trees in zone 1 every 8 m
      const used: [number, number, number][] = [];
      const s0 = 14.5, s1 = e.len - 14.5;
      { const sp = avenue ? 30 : 20, nL = Math.max(1, Math.round((s1 - s0 - 4) / sp)), off = sg > 0 ? 0 : sp / 2;
        for (let k = 0; k <= nL; k++) { const s = s0 + 2 + (s1 - s0 - 4) * k / nL + (avenue ? 0 : off * (k < nL ? 1 : 0)); used.push([s - 1, s + 1, 0]); } }
      used.push([s0, s0 + 4.5, 0], [s1 - 4.5, s1, 0], [e.len / 2 - 5.5, e.len / 2 + 5.5, 1]);
      if (avenue && sg > 0) used.push([e.len * 0.62 - 3, e.len * 0.62 + 4.2, 0], [e.len * 0.62 - 3, e.len * 0.62 + 3, 1]);
      for (let s = s0 + 3; s < s1 - 2; s += 8) used.push([s - 0.8, s + 0.8, 1]);
      const side: Side = {
        e, sg, dist, avenue, s0, s1, mall, spot,
        ok(s, d, r = 0.4) { const p = spot(s, d), g = net.groundAt(p.x, p.z); return !!g && (g.kind === 'sidewalk' || g.kind === 'mega') && !bare(p.x, p.z) && !inBld(p.x, p.z, Math.max(0.02, r - 0.3)) && !(d + r > 1.75 && side.stoop(s)); },
        stoop(s) { const p = spot(s, 6); return /^(rowhouses|brownstones)/.test(D.lot(p.x, p.z) || ''); },
        take(s, w, zone) { used.push([s - w, s + w, zone]); },
        free(s, w, zone) { return !used.some(([a, b, z]) => z === zone && s + w > a && s - w < b); },
      };
      out.push(side);
    }
  }
  return out;
}

/** a soft round contact shadow texture (for blob shadows under small things) */
let blobTex: THREE.Texture | null = null;
export function blobTexture() {
  if (blobTex) return blobTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); blobTex = new THREE.CanvasTexture(c); return blobTex;
}
/** a canvas texture */
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** chain-link fence: a tiling alpha-tested diamond mesh (1 texture repeat = 1 m) */
let fenceMat: THREE.MeshStandardMaterial | null = null;
export function chainLink() {
  if (fenceMat) return fenceMat;
  const t = canvasTex(64, 64, g => { g.clearRect(0, 0, 64, 64); g.strokeStyle = 'rgba(190,196,198,1)'; g.lineWidth = 2.2; for (let k = -64; k <= 128; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.stroke(); g.beginPath(); g.moveTo(k, 64); g.lineTo(k + 64, 0); g.stroke(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4);
  fenceMat = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.45, metalness: 0.7, color: '#c8cdd0' });
  return fenceMat;
}
/** a vertical quad from (x0, z0) to (x1, z1), y0..y1, uv in metres (for tiling fence / netting materials) */
export function wallQuad(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number) {
  const L = Math.hypot(x1 - x0, z1 - z0), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0], 3));
  const nx = (z1 - z0) / L, nz = -(x1 - x0) / L;
  g.setAttribute('normal', new THREE.Float32BufferAttribute([nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, y0 / 4, L / 4, y0 / 4, L / 4, y1 / 4, 0, y1 / 4], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]); return g;
}

/** districts and street sides, computed once per host and shared by the street modules (so later modules see
 *  what earlier ones reserved on the sidewalk) */
const ctxCache = new WeakMap<object, { D: Districts; sides: Side[] }>();
export function streetCtx(host: StreetHost) {
  let c = ctxCache.get(host); if (c) return c;
  const D = new Districts(host.map, host.net); c = { D, sides: sides(host.net, D, host.colliders) }; ctxCache.set(host, c); (host as any).__street = c; return c;
}

/** a smooth-shaded lumpy blob: an icosphere welded, displaced per vertex by f(x, y, z) -> scale, with smooth normals */
export function blob(r: number, detail: number, f: (x: number, y: number, z: number) => number) {
  const g = mergeVertices(new THREE.IcosahedronGeometry(r, detail).deleteAttribute('normal').deleteAttribute('uv')), P = g.attributes.position;
  for (let q = 0; q < P.count; q++) { const x = P.getX(q), y = P.getY(q), z = P.getZ(q), k = f(x, y, z); P.setXYZ(q, x * k, y * k, z * k); }
  g.computeVertexNormals(); return g;
}
