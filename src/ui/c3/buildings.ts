// Buildings for the 3D city: every lot model id becomes a composed building (base, shaft, top) with
// procedural facades, storefronts, lobbies, cornices, setbacks, rooftop equipment, balconies, stoops and
// bay windows. All geometry goes into a Batcher that merges it per district and material, so the whole
// city is a few hundred draw calls. Landmarks and parks (landmarks.ts) use the same Batcher.
import * as THREE from 'three';
import { facadeMaterial, plainMaterial, STYLES, cityEnv, buildAtlas, type Atlas } from './facade';
import { onCull, onShadowPass } from './instancer';
import { gfx } from './gfx';

export type V3 = [number, number, number];
export interface Box { x0: number; z0: number; x1: number; z1: number }
export interface BuildHost {
  scene: THREE.Scene; renderer: THREE.WebGLRenderer; colliders: Box[]; winMats: THREE.MeshStandardMaterial[];
  map: { grid: { cols: number; rows: number; pitch: number; road: number; block: number }; river?: { x0: number; x1: number; bridges: number[] } | null; megas: { model: string }[]; blocks: any[] };
}

export function rng(seed: number) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const C = (c: string | THREE.Color) => (c instanceof THREE.Color ? c : new THREE.Color(c));
const WHITE = new THREE.Color('#ffffff');

// ---------- geometry batching ----------
class Buf { pos: number[] = []; nrm: number[] = []; uv: number[] = []; col: number[] = []; idx: number[] = []; }
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3();

type Tier = 'all' | 'near' | 'far';
const FAR_ROOF = new THREE.Color('#8a8986');
export class Batcher {
  groups = new Map<string, { buf: Buf; mat: string; chunk: string; tier: Tier }>();
  chunk = '0';
  /** [perf] level-of-detail tier for what is drawn next: 'all' = every LOD (landmarks, parks, ground), 'near' =
   *  full-detail building parts (LOD0 and LOD1), 'far' = the building's shell only (LOD2). While tier is 'near',
   *  walls, boxes and prisms are also mirrored into 'far' automatically (with flat roof caps). */
  tier: Tier = 'all';
  private mirrorDepth = 0;
  mats = new Map<string, THREE.Material>();
  constructor(public env: THREE.Texture | null, public host: BuildHost) {}
  buf(mat: string) { const k = this.chunk + '|' + this.tier + '|' + mat; let g = this.groups.get(k); if (!g) { g = { buf: new Buf(), mat, chunk: this.chunk, tier: this.tier }; this.groups.set(k, g); } return g.buf; }
  /** run draw(far) for the near tier and, mirrored, for the far tier (outermost call only) */
  mirrored(draw: (far: boolean) => void) {
    if (this.tier === 'near' && this.mirrorDepth === 0) {
      this.mirrorDepth++; try { this.tier = 'far'; draw(true); this.tier = 'near'; draw(false); } finally { this.tier = 'near'; this.mirrorDepth--; }
    } else { this.mirrorDepth++; try { draw(this.tier === 'far'); } finally { this.mirrorDepth--; } }
  }
  /** draw f's geometry as building detail (near tier) with its shell mirrored to the far tier */
  building(f: () => void) { const prev = this.tier; this.tier = 'near'; try { f(); } finally { this.tier = prev; } }
  /** 'f:<style>[@lit]' facade texture material, 'p:<kind>' plain vertex-coloured material, 'x:<name>' custom (registered) */
  material(key: string): THREE.Material {
    let m = this.mats.get(key); if (m) return m;
    if (key.startsWith('f:')) { const [st, lit] = key.slice(2).split('@'); const fm = facadeMaterial(st, this.env, lit ? +lit : 0.42); if (!this.host.winMats.includes(fm)) this.host.winMats.push(fm); m = fm; }
    else if (key.startsWith('p:')) { m = plainMaterial(key.slice(2) as any, this.env); if (key === 'p:emissive' && !this.host.winMats.includes(m as any)) this.host.winMats.push(m as any); }
    else throw new Error('unknown material ' + key);
    this.mats.set(key, m); return m;
  }
  register(key: string, m: THREE.Material) { this.mats.set(key, m); }
  /** a planar quad a-b-c-d; winding is fixed to face `n` if given (else computed from the points) */
  quad(mat: string, a: V3, b: V3, c: V3, d: V3, uv: number[], col: THREE.Color = WHITE, n?: V3) {
    const B = this.buf(mat), o = B.pos.length / 3;
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    let flip = false; if (n && nx * n[0] + ny * n[1] + nz * n[2] < 0) { flip = true; nx = -nx; ny = -ny; nz = -nz; }
    for (const p of [a, b, c, d]) { B.pos.push(p[0], p[1], p[2]); B.nrm.push(nx, ny, nz); B.col.push(col.r, col.g, col.b); }
    B.uv.push(...uv);
    if (flip) B.idx.push(o, o + 2, o + 1, o, o + 3, o + 2); else B.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  /** append any BufferGeometry, transformed (uv kept, scaled by uvs) */
  geom(mat: string, g: THREE.BufferGeometry, m: THREE.Matrix4, col: THREE.Color = WHITE, uvs = 1) {
    const B = this.buf(mat), o = B.pos.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, Cc = g.attributes.color;
    _nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P as THREE.BufferAttribute, i).applyMatrix4(m); B.pos.push(_v.x, _v.y, _v.z);
      if (N) { _n.fromBufferAttribute(N as THREE.BufferAttribute, i).applyMatrix3(_nm).normalize(); B.nrm.push(_n.x, _n.y, _n.z); } else B.nrm.push(0, 1, 0);
      if (U) B.uv.push(U.getX(i) * uvs, U.getY(i) * uvs); else B.uv.push(0, 0);
      if (Cc) B.col.push(Cc.getX(i) * col.r, Cc.getY(i) * col.g, Cc.getZ(i) * col.b); else B.col.push(col.r, col.g, col.b);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) B.idx.push(o + g.index.getX(i));
    else for (let i = 0; i < P.count; i++) B.idx.push(o + i);
  }
  /** an axis-aligned solid (no bottom) with world-space UVs of `tile` metres */
  solid(mat: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, col: THREE.Color = WHITE, tile = 4, bottom = false) {
    const t = tile;
    this.quad(mat, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1 / t, y0 / t, x0 / t, y0 / t, x0 / t, y1 / t, x1 / t, y1 / t], col, [0, 0, -1]);
    this.quad(mat, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0 / t, y0 / t, x1 / t, y0 / t, x1 / t, y1 / t, x0 / t, y1 / t], col, [0, 0, 1]);
    this.quad(mat, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [z0 / t, y0 / t, z1 / t, y0 / t, z1 / t, y1 / t, z0 / t, y1 / t], col, [-1, 0, 0]);
    this.quad(mat, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [z1 / t, y0 / t, z0 / t, y0 / t, z0 / t, y1 / t, z1 / t, y1 / t], col, [1, 0, 0]);
    this.quad(mat, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0 / t, z0 / t, x0 / t, z1 / t, x1 / t, z1 / t, x1 / t, z0 / t], col, [0, 1, 0]);
    if (bottom) this.quad(mat, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, 0, 1, 0, 1, 1, 0, 1], col, [0, -1, 0]);
  }
  /**
   * A vertical wall from p (bottom-left seen from outside) along direction r for L metres, facing r x up.
   * Facade styles map one bay x one floor per texture cell; plain styles tile by metres.
   */
  wall(mat: string, px: number, pz: number, rx: number, rz: number, L: number, y0: number, y1: number, f: Fac, col: THREE.Color = WHITE) {
    this.mirrored(() => this.wall0(mat, px, pz, rx, rz, L, y0, y1, f, col));
  }
  private wall0(mat: string, px: number, pz: number, rx: number, rz: number, L: number, y0: number, y1: number, f: Fac, col: THREE.Color) {
    const [cols, rows, plain] = grid(mat);
    let u0: number, u1: number, v0: number, v1: number;
    if (plain) { const t = f.tile ?? 6; u0 = f.s0 / t; u1 = (f.s0 + L) / t; v0 = y0 / t; v1 = y1 / t; }
    else {
      const nb = Math.max(1, Math.round(L / f.bay));
      u0 = f.uOff; u1 = f.uOff + nb / cols;
      v0 = (y0 - f.yBase) / f.floor / rows + f.vOff; v1 = (y1 - f.yBase) / f.floor / rows + f.vOff;
    }
    const n: V3 = [-rz, 0, rx];
    this.quad(mat, [px, y0, pz], [px + rx * L, y0, pz + rz * L], [px + rx * L, y1, pz + rz * L], [px, y1, pz], [u0, v0, u1, v0, u1, v1, u0, v1], col, n);
  }
  /** a box with a facade on its four sides (S, E, N, W) and an optional roof */
  fbox(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, sides: (string | null)[], top: string | null, f: Fac, col: THREE.Color = WHITE, topCol?: THREE.Color) {
    const w = x1 - x0, d = z1 - z0;
    const S: [number, number, number, number, number][] = [[x1, z0, -1, 0, w], [x1, z1, 0, -1, d], [x0, z1, 1, 0, w], [x0, z0, 0, 1, d]];
    this.mirrored(far => {
      S.forEach(([px, pz, rx, rz, L], k) => { const m = sides[k]; if (m) this.wall(m, px, pz, rx, rz, L, y0, y1, { ...f, s0: 0, uOff: f.uOff + k * 0.37 }, col); });
      const tp = top || (far ? 'f:roof' : null);
      if (tp) this.quad(tp, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0 / 8, z0 / 8, x0 / 8, z1 / 8, x1 / 8, z1 / 8, x1 / 8, z0 / 8], topCol || (top ? WHITE : FAR_ROOF), [0, 1, 0]);
    });
  }
  /** extruded polygon (CCW seen from above) with facade walls and a flat cap */
  prism(pts: [number, number][], y0: number, y1: number, side: string, top: string | null, f: Fac, col: THREE.Color = WHITE, holes: [number, number][][] = []) {
    const area = (P: [number, number][]) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a; };
    const ccw = (P: [number, number][]) => (area(P) < 0 ? P.slice().reverse() : P);
    pts = ccw(pts); holes = holes.map(ccw);
    const ring = (P: [number, number][], inner: boolean) => {
      let s = 0;
      for (let i = 0; i < P.length; i++) {
        const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue;
        // outer ring CCW from above: walking a->b, the outside is on the right; wall faces right
        const [p, q] = inner ? [a, b] : [b, a];
        this.wall(side, p[0], p[1], (q[0] - p[0]) / L, (q[1] - p[1]) / L, L, y0, y1, { ...f, s0: s }, col); s += L;
      }
    };
    this.mirrored(far => {
    ring(pts, false); for (const h of holes) ring(h, true);
    const tp = top || (far ? 'f:roof' : null);
    if (tp) {
      const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1])));
      for (const h of holes) sh.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], -p[1]))));
      const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y1, 0);
      const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 8, uv.getY(i) / 8);
      this.geom(tp, g, new THREE.Matrix4(), top ? col : FAR_ROOF); g.dispose();
    }
    });
  }
  /**
   * [perf] Build the meshes. Per chunk (one city block) there are three levels of detail:
   *   LOD0  full detail, one draw call per material (geometry groups over one shared buffer)
   *   LOD1  the same geometry with one atlased material: one draw call for the whole block
   *   LOD2  building shells only (walls + roofs, no trim or rooftop clutter) plus landmarks, atlased, one draw call
   * LOD1 meshes are also the block's shadow casters (only they cast, swapped in during the shadow pass).
   * Switching happens per frame in cull() by distance from the camera (gfx().lod0 / lod1).
   */
  chunks: Chunk[] = [];
  atlas: Atlas | null = null;
  flush(): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    const isAtlas = (k: string) => { if (k === 'p:railglass' || k.startsWith('x:noshadow')) return false; const m = this.material(k) as any; return !m.transparent && !!m.isMeshStandardMaterial; };
    const all = [...this.groups.values()].filter(g => g.buf.idx.length);
    const atlas = this.atlas = buildAtlas([...new Set(all.filter(g => isAtlas(g.mat)).map(g => g.mat))], k => this.material(k), this.env);
    if (!this.host.winMats.includes(atlas.material)) this.host.winMats.push(atlas.material);
    const byChunk = new Map<string, typeof all>();
    for (const g of all) { let a = byChunk.get(g.chunk); if (!a) byChunk.set(g.chunk, a = []); a.push(g); }
    const mk = (name: string, gs: typeof all, single: THREE.Material | null, cast = false) => {
      if (!gs.length) return null;
      gs.sort((a, b) => (a.mat < b.mat ? -1 : a.mat > b.mat ? 1 : 0));
      let nv = 0, ni = 0; for (const g of gs) { nv += g.buf.pos.length / 3; ni += g.buf.idx.length; }
      const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), Cc = new Float32Array(nv * 3), A = new Float32Array(nv * 4), L = new Float32Array(nv);
      const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), geo = new THREE.BufferGeometry(), mats: THREE.Material[] = [];
      let v = 0, i = 0;
      for (const g of gs) {
        const B = g.buf, n = B.pos.length / 3; P.set(B.pos, v * 3); N.set(B.nrm, v * 3); U.set(B.uv, v * 2); Cc.set(B.col, v * 3);
        if (isAtlas(g.mat)) { const c = atlas.cell(g.mat); for (let k = 0; k < n; k++) { A[(v + k) * 4] = c.u; A[(v + k) * 4 + 1] = c.v; A[(v + k) * 4 + 2] = c.cols; A[(v + k) * 4 + 3] = c.rows; L[v + k] = c.lit; } }
        for (let k = 0; k < B.idx.length; k++) I[i + k] = B.idx[k] + v;
        const m = this.material(g.mat), last = geo.groups[geo.groups.length - 1];
        if (last && mats[last.materialIndex!] === m) last.count += B.idx.length; else { geo.addGroup(i, B.idx.length, mats.length); mats.push(m); }
        v += n; i += B.idx.length;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); geo.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
      geo.setAttribute('aAtl', new THREE.BufferAttribute(A, 4)); geo.setAttribute('aLit', new THREE.BufferAttribute(L, 1));
      geo.setIndex(new THREE.BufferAttribute(I, 1)); geo.computeBoundingSphere(); geo.computeBoundingBox();
      const mesh = new THREE.Mesh(geo, single || (mats.length === 1 ? mats[0] : mats));
      mesh.castShadow = cast; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); mesh.name = name;
      this.host.scene.add(mesh); out.push(mesh); return mesh;
    };
    for (const [key, gs] of byChunk) {
      const pick = (tier: Tier, atl: boolean) => gs.filter(g => g.tier === tier && isAtlas(g.mat) === atl);
      const ga = pick('all', true), gn = pick('near', true), gf = pick('far', true);
      const A0 = mk('bld:' + key + ':a0', ga, null), N0 = mk('bld:' + key + ':n0', gn, null);
      const share = (m: THREE.Mesh | null, name: string) => { if (!m) return null; const s = new THREE.Mesh(m.geometry, atlas.material); s.name = name; s.castShadow = true; s.receiveShadow = true; s.matrixAutoUpdate = false; s.updateMatrix(); this.host.scene.add(s); out.push(s); return s; };
      const c: Chunk = { key, A0, N0, A1: share(A0, 'bld:' + key + ':a1'), N1: share(N0, 'bld:' + key + ':n1'), F: mk('bld:' + key + ':f', gn.length ? gf.concat(ga) : [], atlas.material), // LOD2: shells + everything else, one draw
        Xa: mk('bld:' + key + ':xa', pick('all', false), null), Xn: mk('bld:' + key + ':xn', pick('near', false), null), box: new THREE.Box3(), lod: -1, atlasOnly: key.startsWith('~'), dist: 1e9 };
      for (const m of [c.A0, c.N0, c.F, c.Xa, c.Xn]) if (m) c.box.union(m.geometry.boundingBox!);
      this.chunks.push(c);
    }
    // dim sky reflections at night: the host drives emissiveIntensity on winMats with its night factor
    const mats = [...this.mats.values(), atlas.material].filter((m: any) => m.envMap) as THREE.MeshStandardMaterial[], wins = this.host.winMats;
    const base = new Map(mats.map(m => [m, m.envMapIntensity]));
    onFrame(this.host.scene, () => {
      let n = 0; for (const w of wins) if (w.emissiveIntensity > n) n = w.emissiveIntensity; n = Math.min(1, n / 1.4);
      for (const m of mats) m.envMapIntensity = base.get(m)! * (1 - 0.85 * n);
    });
    onCull(this.host.scene, cam => this.cull(cam.position.x, cam.position.z));
    const saved: [THREE.Mesh, boolean][] = [];
    onShadowPass(this.host.scene, () => {
      const p = gfx(), reach = p.shadowBox * 2 + 140;
      for (const c of this.chunks) for (const m of [c.A0, c.N0, c.A1, c.N1, c.F, c.Xa, c.Xn]) if (m) {
        saved.push([m, m.visible]);
        m.visible = (m === c.A1 || m === c.N1) && c.dist < reach;
      }
    }, () => { for (const [m, v] of saved) m.visible = v; saved.length = 0; });
    this.groups.clear(); return out;
  }
  /** pick each chunk's level of detail by its distance from (x, z) */
  cull(x: number, z: number) {
    const p = gfx(), H = 4;
    for (const c of this.chunks) {
      const dx = Math.max(c.box.min.x - x, 0, x - c.box.max.x), dz = Math.max(c.box.min.z - z, 0, z - c.box.max.z), d = c.dist = Math.hypot(dx, dz);
      // a little hysteresis so a block on the threshold doesn't flicker between levels
      const t0 = p.lod0 + (c.lod === 0 ? H : -H), t1 = p.lod1 + (c.lod <= 1 ? H : -H);
      const lod = d < t0 && !c.atlasOnly ? 0 : d < t1 ? 1 : 2;
      if (lod === c.lod) continue; c.lod = lod;
      const vis = (m: THREE.Mesh | null, on: boolean) => { if (m) m.visible = on; };
      vis(c.A0, lod === 0); vis(c.A1, lod === 1 || (lod === 2 && !c.F)); vis(c.N0, lod === 0); vis(c.N1, lod === 1); vis(c.F, lod === 2); vis(c.Xa, true); vis(c.Xn, lod === 0);
    }
  }
}
interface Chunk { key: string; A0: THREE.Mesh | null; N0: THREE.Mesh | null; A1: THREE.Mesh | null; N1: THREE.Mesh | null; F: THREE.Mesh | null; Xa: THREE.Mesh | null; Xn: THREE.Mesh | null; box: THREE.Box3; lod: number; atlasOnly: boolean; dist: number }
export interface Fac { bay: number; floor: number; yBase: number; uOff: number; vOff: number; s0: number; tile?: number }
let shopAt = 0;
const FAC0: Fac = { bay: 3, floor: 3.8, yBase: 0, uOff: 0, vOff: 0, s0: 0 };
function grid(mat: string): [number, number, boolean] {
  if (!mat.startsWith('f:')) return [1, 1, true];
  const st = STYLES[mat.slice(2).split('@')[0]]; if (!st || st.kind === 'plain') return [1, 1, true];
  return [st.cols ?? 4, st.rows ?? 4, false];
}

// ---------- building specs ----------
type Form = 'block' | 'tower' | 'rows' | 'retail' | 'garage' | 'classical' | 'brutal' | 'pavilion' | 'terminal' | 'hangar' | 'low';
interface Spec {
  form: Form; fac: string[]; floor: number; bay: number;
  h: [number, number]; hDC?: [number, number];
  base?: 'store' | 'lobby' | 'mixed' | 'none' | 'rustic'; top?: 'cornice' | 'parapet' | 'crown' | 'mansard' | 'tile' | 'deco';
  tank?: boolean; balcony?: boolean; trim?: string; tint?: string[]; wide?: boolean;
}
const SPECS: Record<string, Spec> = {
  tower_blue: { form: 'tower', fac: ['cw_blue', 'cw_silver'], floor: 3.9, bay: 1.6, h: [88, 118], hDC: [36, 40], base: 'lobby', top: 'crown' },
  tower_teal: { form: 'tower', fac: ['cw_teal'], floor: 3.9, bay: 1.6, h: [70, 95], hDC: [36, 40], base: 'lobby', top: 'crown' },
  tower_dark: { form: 'tower', fac: ['cw_dark'], floor: 3.9, bay: 1.6, h: [78, 108], hDC: [36, 40], base: 'lobby', top: 'crown' },
  glass_mid: { form: 'tower', fac: ['cw_silver'], floor: 3.9, bay: 1.6, h: [30, 44], base: 'lobby', top: 'parapet' },
  glass_mid_b: { form: 'tower', fac: ['cw_teal', 'cw_blue'], floor: 3.9, bay: 1.6, h: [36, 54], base: 'lobby', top: 'crown' },
  casino_tower: { form: 'tower', fac: ['cw_gold'], floor: 3.4, bay: 1.6, h: [95, 125], base: 'store', top: 'crown' },
  deco_tower: { form: 'tower', fac: ['deco'], floor: 3.7, bay: 2.4, h: [100, 125], base: 'lobby', top: 'deco' },
  deco_tower_b: { form: 'tower', fac: ['deco_brick'], floor: 3.7, bay: 2.4, h: [80, 100], base: 'lobby', top: 'deco' },
  office_stone: { form: 'block', fac: ['limestone', 'limestone', 'precast_warm'], floor: 3.9, bay: 3.0, h: [36, 52], hDC: [33, 40], base: 'mixed', top: 'cornice', trim: '#e4dac4' },
  office_gray: { form: 'block', fac: ['precast', 'granite', 'precast_warm'], floor: 3.9, bay: 3.0, h: [30, 44], hDC: [30, 39], base: 'mixed', top: 'parapet', trim: '#c8c6c0' },
  office_brick: { form: 'block', fac: ['brick_red', 'brick_brown', 'brick_tan'], floor: 3.8, bay: 3.0, h: [22, 32], hDC: [22, 32], base: 'mixed', top: 'cornice', tank: true, trim: '#d9cdb4' },
  gov_tower: { form: 'block', fac: ['gov', 'granite'], floor: 3.9, bay: 2.6, h: [46, 62], hDC: [36, 40], base: 'lobby', top: 'parapet', trim: '#c9c0ad' },
  hotel: { form: 'block', fac: ['hotel'], floor: 3.4, bay: 3.0, h: [45, 62], hDC: [34, 40], base: 'lobby', top: 'mansard', trim: '#ece2cc' },
  apartments: { form: 'block', fac: ['apt_modern', 'apt_gray', 'apt_brick'], floor: 3.2, bay: 3.4, h: [30, 46], hDC: [24, 34], base: 'store', top: 'parapet', balcony: true, trim: '#ddd6c8' },
  rowhouses: { form: 'rows', fac: ['row_brick', 'row_paint', 'row_paint', 'row_brick'], floor: 3.6, bay: 2, h: [11, 13], top: 'cornice' },
  brownstones: { form: 'rows', fac: ['row_brown', 'row_brick'], floor: 3.7, bay: 2, h: [13, 15], top: 'cornice' },
  retail: { form: 'retail', fac: ['brick_tan', 'stucco', 'brick_red'], floor: 3.6, bay: 3, h: [8.5, 12], base: 'store', top: 'cornice', trim: '#e0d6c0' },
  garage: { form: 'garage', fac: ['garage'], floor: 3.1, bay: 4, h: [12.5, 16], base: 'none', top: 'parapet' },
  brutalist: { form: 'brutal', fac: ['brutal', 'gov'], floor: 3.9, bay: 2.4, h: [26, 33], base: 'none', top: 'parapet', wide: true },
  civic: { form: 'classical', fac: ['limestone_w'], floor: 4.6, bay: 3.4, h: [24, 28], base: 'rustic', top: 'tile', wide: true, trim: '#e8e1d0' },
  civic_wide: { form: 'classical', fac: ['limestone_w'], floor: 4.6, bay: 3.4, h: [28, 32], base: 'rustic', top: 'tile', wide: true, trim: '#e8e1d0' },
  pavilion: { form: 'pavilion', fac: ['cw_silver'], floor: 5, bay: 2, h: [10, 12], wide: true },
  terminal: { form: 'terminal', fac: ['cw_silver'], floor: 5, bay: 2, h: [16, 18] },
  hangar: { form: 'hangar', fac: ['precast'], floor: 4, bay: 4, h: [15, 17], wide: true },
  clubhouse: { form: 'low', fac: ['stucco'], floor: 3.6, bay: 3, h: [7.5, 8], base: 'lobby', top: 'tile' },
  stucco: { form: 'low', fac: ['stucco'], floor: 3.4, bay: 3.2, h: [11, 15], base: 'store', top: 'tile' },
  stucco_b: { form: 'block', fac: ['stucco', 'stucco_white'], floor: 3.4, bay: 3.2, h: [16, 21], base: 'store', top: 'tile', balcony: true },
  deco_mint: { form: 'block', fac: ['stucco_white'], floor: 3.4, bay: 3, h: [20, 26], base: 'store', top: 'deco', tint: ['#cdeedd'], balcony: true },
  deco_pink: { form: 'block', fac: ['stucco_white'], floor: 3.4, bay: 3, h: [24, 30], base: 'store', top: 'deco', tint: ['#f6d2d6'], balcony: true },
  deco_yellow: { form: 'block', fac: ['stucco_white'], floor: 3.4, bay: 3, h: [26, 33], base: 'store', top: 'deco', tint: ['#f6e5a6'], balcony: true },
};
export const SPEC_IDS = Object.keys(SPECS);

const SW = 4.5;   // sidewalk setback from the block edge
const GAP = 0.12; // between neighbours on an interior lot line

interface Lot { x0: number; z0: number; x1: number; z1: number; street: boolean[]; seed: number; r: () => number; region: 'dc' | 'arl' | 'any' }

export class Buildings {
  B: Batcher; dc: boolean;
  constructor(public host: BuildHost) {
    const env = cityEnv(host.renderer);
    this.B = new Batcher(env, host);
    this.dc = host.map.megas.some(m => m.model === 'capitol') && !!host.map.river;
  }
  region(x: number): Lot['region'] {
    const w = this.host.map.river; if (!this.dc || !w) return 'any';
    return x > w.x1 ? 'dc' : 'arl';
  }
  setChunk(x: number, z: number) { const P = this.host.map.grid.pitch; this.B.chunk = Math.floor(x / P) + ',' + Math.floor(z / P); } // [perf] one chunk per city block
  /** [perf] a flat block plate (sidewalk / lawn / plaza slab) merged into the block's chunk */
  plate(x0: number, z0: number, x1: number, z1: number, h: number, mat: THREE.Material) {
    const key = 'x:plate-' + mat.uuid; if (!this.B.mats.has(key)) this.B.register(key, mat);
    this.setChunk((x0 + x1) / 2, (z0 + z1) / 2); this.B.solid(key, x0, 0, z0, x1, h, z1, WHITE, 4);
  }
  /** one lot: model id at x..x+w, z..z+d (36 x 36 or 72 x 36) */
  building(id: string, x: number, z: number, w: number, d: number, seed: number) {
    const Gd = this.host.map.grid, road = Gd.road, P = Gd.pitch, B = Gd.block;
    const onEdge = (v: number) => { const m = (((v - road) % P) + P) % P; return m < 0.5 || Math.abs(m - B) < 0.5 || m > P - 0.5; };
    const street = [onEdge(z), onEdge(x + w), onEdge(z + d), onEdge(x)];
    const base = id.replace(/_w$/, '');
    const r = rng(seed * 7919 + x * 13 + z * 7);
    let lot: Lot = { x0: x, z0: z, x1: x + w, z1: z + d, street, seed, r, region: this.region(x + w / 2) };
    this.setChunk(x + w / 2, z + d / 2);
    const spec = SPECS[base] || SPECS.office_gray;
    if (/_w$/.test(id) && w > d + 1) {
      // a 36 x 36 building on one end of the wide half; the rest is a small plaza
      const left = street[3] || !street[1];
      const sub: Lot = { ...lot, x0: left ? x : x + w - d, x1: left ? x + d : x + w, street: [street[0], left ? false : street[1], street[2], left ? street[3] : false] };
      this.plaza(left ? x + d : x, z, left ? x + w : x + w - d, z + d, street);
      lot = sub;
    }
    // [perf] building detail is the near tier; its shell is mirrored into the far tier. The odd forms keep everything.
    if (spec.form === 'pavilion' || spec.form === 'terminal' || spec.form === 'hangar') this.compose(base, spec, lot);
    else this.B.building(() => this.compose(base, spec, lot));
  }
  footprint(L: Lot, sw = SW) {
    return { x0: L.x0 + (L.street[3] ? sw : GAP), z0: L.z0 + (L.street[0] ? sw : GAP), x1: L.x1 - (L.street[1] ? sw : GAP), z1: L.z1 - (L.street[2] ? sw : GAP) };
  }
  collide(b: Box, pad = 0.3) { this.host.colliders.push({ x0: b.x0 - pad, z0: b.z0 - pad, x1: b.x1 + pad, z1: b.z1 + pad }); }
  height(spec: Spec, L: Lot) {
    const rg = L.region === 'dc' && spec.hDC ? spec.hDC : spec.h;
    let h = rg[0] + (rg[1] - rg[0]) * L.r();
    if (L.region === 'dc') h = Math.min(h, 40);
    return h;
  }
  compose(id: string, spec: Spec, L: Lot) {
    switch (spec.form) {
      case 'rows': return this.rows(id, spec, L);
      case 'garage': return this.garage(spec, L);
      case 'classical': return this.classical(id, spec, L);
      case 'brutal': return this.brutal(spec, L);
      case 'pavilion': return this.pavilion(L);
      case 'terminal': return this.terminal(L);
      case 'hangar': return this.hangar(L);
      default: return this.office(id, spec, L);
    }
  }

  /** low-detail but textured buildings beyond the map edge so the city doesn't just stop */
  farSkyline(W: number, H: number) {
    const b = this.B, r = rng(4242), prev = b.chunk;
    const facs = ['precast', 'limestone', 'brick_red', 'apt_modern', 'precast_warm', 'apt_brick', 'granite'], glassy = ['cw_blue', 'cw_silver', 'cw_teal', 'cw_dark'];
    for (let t = 0; t < 260; t++) {
      const side = t % 4, u = r(), d = 70 + r() * 260, w = 18 + r() * 30, dd = w * (0.7 + r() * 0.6);
      const x = side === 0 ? -d : side === 1 ? W + d : u * W, z = side === 2 ? -d : side === 3 ? H + d : u * H;
      b.chunk = '~' + Math.floor(x / 360) + ',' + Math.floor(z / 360); // [perf] beyond the map: atlased levels only
      // Virginia (west) gets the odd glass tower; the District side stays low
      const tall = this.dc ? side === 0 && r() < 0.3 : r() < 0.25;
      const h = tall ? 40 + r() * 70 : 10 + r() * r() * 30;
      const fac = 'f:' + (tall ? glassy[Math.floor(r() * glassy.length)] : facs[Math.floor(r() * facs.length)]);
      const fl = tall ? 3.9 : 3.6, bay = tall ? 1.6 : 3;
      if ((this.dc || (this.host as any).net?.airport) && side === 2 && x < 420 && x > -40) continue; // [cars] the airport sits south of Arlington
      b.fbox(x - w / 2, z - dd / 2, x + w / 2, z + dd / 2, -0.6, Math.round(h / fl) * fl - 0.6, [fac, fac, fac, fac], 'f:roof', { ...FAC0, bay, floor: fl, yBase: -0.6, uOff: Math.floor(r() * 8), vOff: Math.floor(r() * 8) }, new THREE.Color().setHSL(0.1, 0.05, 0.85 + r() * 0.15), roofTone(t));
    }
    b.chunk = prev;
  }

  // ---------- shared pieces ----------
  /** ground floor: storefronts and a lobby on the street sides, a plain base elsewhere */
  groundFloor(fp: Box, L: Lot, gh: number, kind: Spec['base'], wallMat: string, f: Fac, col: THREE.Color, trim: THREE.Color, lobbyStyle = 'lobby') {
    const b = this.B, r = L.r, LB = 'f:' + lobbyStyle + '@0.9';
    const S: [number, number, number, number, number][] = [[fp.x1, fp.z0, -1, 0, fp.x1 - fp.x0], [fp.x1, fp.z1, 0, -1, fp.z1 - fp.z0], [fp.x0, fp.z1, 1, 0, fp.x1 - fp.x0], [fp.x0, fp.z0, 0, 1, fp.z1 - fp.z0]];
    let lobbyDone = false;
    S.forEach(([px, pz, rx, rz, len], k) => {
      if (!L.street[k] || kind === 'none') { b.wall(wallMat, px, pz, rx, rz, len, 0, gh, { ...f, yBase: 0, vOff: 0, floor: gh / Math.max(1, Math.round(gh / f.floor)) }, col); return; }
      // segments along the face: [store | lobby | store] or all stores, each a whole number of shop bays
      const segs: [string, number][] = [];
      const lob = (kind === 'lobby' || kind === 'mixed') && !lobbyDone && len > 14;
      if (kind === 'rustic') segs.push(['f:limestone_w', len]);
      else if (lob) { const lw = Math.min(len * 0.4, 10 + r() * 4), a = (len - lw) * (0.3 + r() * 0.4); if (kind === 'lobby') segs.push([LB, len]); else segs.push(['f:store@0.85', a], [LB, lw], ['f:store@0.85', len - lw - a]); lobbyDone = true; }
      else segs.push([kind === 'lobby' ? LB : 'f:store@0.85', len]);
      let s = 0;
      for (const [m, sl] of segs) {
        if (sl < 0.5) continue;
        shopAt = (shopAt + 3) % 8; // the next run of shops starts somewhere else in the row
        const x = px + rx * s, z = pz + rz * s, bay = m.includes('store') ? 6.5 : 4.5;
        b.wall(m, x, z, rx, rz, sl, 0, gh, { ...FAC0, bay, floor: m.includes('limestone') ? gh / 2 : gh, yBase: 0, uOff: (r(), shopAt) / 8 + Math.floor(r() * 9), vOff: Math.floor(r() * 7) }, m.includes('limestone') ? col : WHITE);
        const nx = -rz, nz = rx;
        if (m.includes('store')) {
          // awnings over some shops, a sign band ledge over all
          const nb = Math.max(1, Math.round(sl / bay)), bw = sl / nb;
          for (let q = 0; q < nb; q++) {
            if (r() < 0.55) {
              const ax = x + rx * (q * bw + 0.4), az = z + rz * (q * bw + 0.4), ax2 = ax + rx * (bw - 0.8), az2 = az + rz * (bw - 0.8), y1 = gh * 0.74, y0 = y1 - 0.7, out = 1.5;
              const ac = new THREE.Color(AWN[Math.floor(r() * AWN.length)]);
              b.quad('p:stone', [ax, y1, az], [ax2, y1, az2], [ax2 + nx * out, y0, az2 + nz * out], [ax + nx * out, y0, az + nz * out], [0, 0, 1, 0, 1, 1, 0, 1], ac, [nx, 1, nz]);
              b.quad('p:stone', [ax + nx * out, y0, az + nz * out], [ax2 + nx * out, y0, az2 + nz * out], [ax2 + nx * out, y0 - 0.35, az2 + nz * out], [ax + nx * out, y0 - 0.35, az + nz * out], [0, 0, 1, 0, 1, 1, 0, 1], ac.clone().multiplyScalar(0.85), [nx, 0, nz]);
            }
          }
        } else if (m.includes('lobby')) {
          // a metal canopy over the entrance
          const cx = x + rx * sl / 2, cz = z + rz * sl / 2, hw = Math.min(4, sl / 2 - 0.5);
          const a0x = cx - rx * hw, a0z = cz - rz * hw, a1x = cx + rx * hw, a1z = cz + rz * hw, yc = gh * 0.68;
          const xs = [a0x, a1x, a0x + nx * 3, a1x + nx * 3], zs = [a0z, a1z, a0z + nz * 3, a1z + nz * 3];
          b.solid('p:metal', Math.min(...xs), yc, Math.min(...zs), Math.max(...xs), yc + 0.35, Math.max(...zs), new THREE.Color('#3a3f45'));
        }
        s += sl;
      }
      // sign band / belt course over the ground floor
      const out = 0.35, x2 = px + rx * len, z2 = pz + rz * len;
      const xs = [px, x2, px - rz * out, x2 - rz * out], zs = [pz, z2, pz + rx * out, z2 + rx * out];
      b.solid('p:stone', Math.min(...xs) - 0.2, gh - 0.1, Math.min(...zs) - 0.2, Math.max(...xs) + 0.2, gh + 0.5, Math.max(...zs) + 0.2, trim);
    });
  }
  cornice(fp: Box, y: number, out: number, h: number, col: THREE.Color, mat = 'p:stone') {
    // a projecting cornice: a deep top slab over a thinner bed mould
    this.B.solid(mat, fp.x0 - out * 0.5, y, fp.z0 - out * 0.5, fp.x1 + out * 0.5, y + h * 0.4, fp.z1 + out * 0.5, col.clone().multiplyScalar(0.92), 4, true);
    this.B.solid(mat, fp.x0 - out, y + h * 0.4, fp.z0 - out, fp.x1 + out, y + h, fp.z1 + out, col, 4, true);
  }
  parapet(fp: Box, y: number, h: number, t: number, col: THREE.Color, mat = 'p:stone') {
    const b = this.B;
    b.solid(mat, fp.x0, y, fp.z0, fp.x1, y + h, fp.z0 + t, col); b.solid(mat, fp.x0, y, fp.z1 - t, fp.x1, y + h, fp.z1, col);
    b.solid(mat, fp.x0, y, fp.z0 + t, fp.x0 + t, y + h, fp.z1 - t, col); b.solid(mat, fp.x1 - t, y, fp.z0 + t, fp.x1, y + h, fp.z1 - t, col);
    // roof membrane just inside: grey gravel, black EPDM or white TPO
    b.quad('f:roof', [fp.x0, y + 0.05, fp.z0], [fp.x0, y + 0.05, fp.z1], [fp.x1, y + 0.05, fp.z1], [fp.x1, y + 0.05, fp.z0], [fp.x0 / 6, fp.z0 / 6, fp.x0 / 6, fp.z1 / 6, fp.x1 / 6, fp.z1 / 6, fp.x1 / 6, fp.z0 / 6], roofTone(fp.x0 * 3.1 + fp.z0 * 7.7), [0, 1, 0]);
  }
  /** HVAC units, an elevator overrun, a cooling tower, sometimes a water tank */
  rooftop(fp: Box, y: number, r: () => number, o: { tank?: boolean; many?: boolean } = {}) {
    const b = this.B, w = fp.x1 - fp.x0, d = fp.z1 - fp.z0; if (w < 6 || d < 6) return;
    const metal = new THREE.Color('#a9adb1'), dark = new THREE.Color('#6d7176');
    // elevator / stair overrun
    const ox = fp.x0 + w * (0.25 + r() * 0.3), oz = fp.z0 + d * (0.25 + r() * 0.3), ow = Math.min(7, w * 0.25), od = Math.min(5, d * 0.2);
    b.fbox(ox, oz, ox + ow, oz + od, y, y + 3.6, ['f:party_conc', 'f:party_conc', 'f:party_conc', 'f:party_conc'], 'f:roof', { ...FAC0, tile: 6 }, WHITE);
    const n = o.many ? 5 : 3;
    for (let k = 0; k < n; k++) {
      const ux = fp.x0 + 2 + r() * (w - 6), uz = fp.z0 + 2 + r() * (d - 5), uw = 1.6 + r() * 2.4, ud = 1.2 + r() * 1.6, uh = 1 + r() * 1.2;
      b.solid('p:metal', ux, y, uz, ux + uw, y + uh, uz + ud, k % 2 ? metal : dark);
      if (r() < 0.5) { const fan = new THREE.CylinderGeometry(0.5, 0.5, 0.25, 10); b.geom('p:dark', fan, new THREE.Matrix4().makeTranslation(ux + uw / 2, y + uh + 0.12, uz + ud / 2), new THREE.Color('#2a2c2e')); fan.dispose(); }
    }
    if (o.tank) {
      // a wooden water tank on steel legs
      const tx = fp.x0 + w * (0.6 + r() * 0.25), tz = fp.z0 + d * (0.55 + r() * 0.3), wood = new THREE.Color('#7a5a3e');
      for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.solid('p:dark', tx + a * 1.3 - 0.1, y, tz + c * 1.3 - 0.1, tx + a * 1.3 + 0.1, y + 3, tz + c * 1.3 + 0.1, new THREE.Color('#2b2b2b'));
      const cyl = new THREE.CylinderGeometry(1.9, 1.9, 3.6, 14, 1, true); b.geom('p:stone', cyl, new THREE.Matrix4().makeTranslation(tx, y + 4.8, tz), wood); cyl.dispose();
      const cap = new THREE.ConeGeometry(2.05, 1.3, 14); b.geom('p:stone', cap, new THREE.Matrix4().makeTranslation(tx, y + 7.25, tz), new THREE.Color('#4a3a2e')); cap.dispose();
      for (let k = 0; k < 3; k++) { const hoop = new THREE.TorusGeometry(1.92, 0.05, 4, 16); hoop.rotateX(Math.PI / 2); b.geom('p:dark', hoop, new THREE.Matrix4().makeTranslation(tx, y + 3.4 + k * 1.2, tz), new THREE.Color('#333')); hoop.dispose(); }
      const bot = new THREE.CircleGeometry(1.9, 14); bot.rotateX(Math.PI / 2); b.geom('p:stone', bot, new THREE.Matrix4().makeTranslation(tx, y + 3, tz), wood); bot.dispose();
    }
  }
  plaza(x0: number, z0: number, x1: number, z1: number, street: boolean[]) {
    // a paved forecourt with planters and a couple of trees (the trees come from landmarks' tree system)
    const b = this.B, px0 = x0 + (street[3] ? SW : 0), pz0 = z0 + (street[0] ? SW : 0), px1 = x1 - (street[1] ? SW : 0), pz1 = z1 - (street[2] ? SW : 0);
    b.quad('f:limestone_plain', [px0, 0.22, pz0], [px0, 0.22, pz1], [px1, 0.22, pz1], [px1, 0.22, pz0], [px0 / 3, pz0 / 3, px0 / 3, pz1 / 3, px1 / 3, pz1 / 3, px1 / 3, pz0 / 3], new THREE.Color('#d8d2c4'), [0, 1, 0]);
    const cx = (px0 + px1) / 2, cz = (pz0 + pz1) / 2;
    for (const [dx, dz] of [[-0.25, -0.25], [0.25, 0.25], [-0.25, 0.25], [0.25, -0.25]]) {
      const x = cx + dx * (px1 - px0), z = cz + dz * (pz1 - pz0);
      b.solid('p:stone', x - 1.6, 0.2, z - 1.6, x + 1.6, 0.75, z + 1.6, new THREE.Color('#bdb6a8'));
      b.quad('p:stone', [x - 1.4, 0.76, z - 1.4], [x - 1.4, 0.76, z + 1.4], [x + 1.4, 0.76, z + 1.4], [x + 1.4, 0.76, z - 1.4], [0, 0, 0, 1, 1, 1, 1, 0], new THREE.Color('#3e5a2c'), [0, 1, 0]);
      this.treeSpots.push([x, z, 0.8 + (Math.abs(x * 7 + z) % 1) * 0.3, 0]);
    }
    this.host.colliders.push({ x0: cx - 0.25 * (px1 - px0) - 1.7, z0: cz - 0.25 * (pz1 - pz0) - 1.7, x1: cx - 0.25 * (px1 - px0) + 1.7, z1: cz - 0.25 * (pz1 - pz0) + 1.7 });
  }
  treeSpots: [number, number, number, number][] = []; // x, z, scale, species (planted by landmarks' tree system)

  // ---------- offices, hotels, apartments, towers ----------
  office(id: string, spec: Spec, L: Lot) {
    const b = this.B, r = L.r, fp = this.footprint(L);
    let H = this.height(spec, L);
    const facName = spec.fac[Math.floor(r() * spec.fac.length)] as string;
    const tint = spec.tint ? new THREE.Color(spec.tint[Math.floor(r() * spec.tint.length)]) : new THREE.Color().setHSL(0, 0, 0.93 + r() * 0.07);
    const trim = new THREE.Color(spec.trim || STYLES[facName]?.trim || '#d8d0c0');
    const fac = 'f:' + facName + (id === 'apartments' || id.startsWith('deco_') || id === 'stucco_b' ? '@0.55' : id === 'hotel' ? '@0.5' : '');
    const f: Fac = { ...FAC0, bay: spec.bay, floor: spec.floor, uOff: Math.floor(r() * 8) + Math.floor(r() * 8) / 8, vOff: Math.floor(r() * 9), yBase: 0 };
    const low = spec.form === 'low' || spec.form === 'retail';
    const gh = low ? 4.6 : spec.form === 'tower' ? 6.5 : 5.2;
    if (spec.form === 'retail') H = Math.max(H, gh + spec.floor * (1 + Math.floor(r() * 2)));
    // snap the height to whole floors above the ground floor
    const nf = Math.max(1, Math.round((H - gh) / spec.floor)); H = gh + nf * spec.floor;
    f.yBase = gh;
    const side4 = [fac, fac, fac, fac];
    this.groundFloor(fp, L, gh, spec.base || 'store', fac, f, tint, trim, spec.form === 'tower' && facName.startsWith('cw') ? 'lobby_dark' : 'lobby');

    if (spec.form === 'tower' && H > 45) {
      // podium (3-4 floors), a slimmer shaft, a setback near the top and a crown
      const pf = 2 + Math.floor(r() * 2), ph = gh + pf * spec.floor;
      b.fbox(fp.x0, fp.z0, fp.x1, fp.z1, gh, ph, side4, 'f:roof', f, tint);
      this.parapet(fp, ph, 1.1, 0.35, new THREE.Color('#5c636b'), 'p:metal');
      const inset = 2.5 + r() * 2.5, w = fp.x1 - fp.x0, d = fp.z1 - fp.z0;
      // pull the shaft toward the street corner so it holds the corner like Rosslyn towers do
      const sx = L.street[3] ? 0 : L.street[1] ? 1 : 0.5, sz = L.street[0] ? 0 : L.street[2] ? 1 : 0.5;
      const tw = w - inset * 2 - r() * 4, td = d - inset * 2 - r() * 4;
      const tx0 = fp.x0 + inset + (w - inset * 2 - tw) * (sx * 0.8 + 0.1), tz0 = fp.z0 + inset + (d - inset * 2 - td) * (sz * 0.8 + 0.1);
      const sh: Box = { x0: tx0, z0: tz0, x1: tx0 + tw, z1: tz0 + td };
      const setAt = ph + Math.round((H - ph) * (0.7 + r() * 0.12) / spec.floor) * spec.floor;
      const s2 = 1.6 + r() * 1.5, sh2: Box = { x0: sh.x0 + s2, z0: sh.z0 + s2, x1: sh.x1 - s2, z1: sh.z1 - s2 };
      const shape = spec.top === 'deco' ? 1 : r();
      const cut = 2.5 + r() * 2.5, grow = (q: Box, d: number): Box => ({ x0: q.x0 - d, z0: q.z0 - d, x1: q.x1 + d, z1: q.z1 + d });
      const poly = (q: Box): [number, number][] => shape < 0.35 ? [[q.x0 + cut, q.z0], [q.x1 - cut, q.z0], [q.x1, q.z0 + cut], [q.x1, q.z1 - cut], [q.x1 - cut, q.z1], [q.x0 + cut, q.z1], [q.x0, q.z1 - cut], [q.x0, q.z0 + cut]] : [[q.x0, q.z0], [q.x1, q.z0], [q.x1, q.z1], [q.x0, q.z1]];
      if (shape < 0.35) {
        // a chamfered-corner tower: an octagonal plan built as a prism
        b.prism(poly(sh), ph, setAt, fac, 'f:roof', f, tint);
        b.prism(poly(sh2), setAt, H, fac, null, f, tint);
      } else if (shape < 0.55) {
        // two interlocking slabs of different heights
        const mx = (sh.x0 + sh.x1) / 2, hi = H, lo = setAt;
        b.fbox(sh.x0, sh.z0, mx + 2, sh.z1, ph, lo, side4, 'f:roof', f, tint);
        b.fbox(mx - 2, sh.z0 + s2, sh.x1, sh.z1 - s2, ph, hi, side4, null, { ...f, uOff: f.uOff + 3 }, tint.clone().multiplyScalar(0.94));
        sh2.x0 = mx - 2;
      } else {
        b.fbox(sh.x0, sh.z0, sh.x1, sh.z1, ph, setAt, side4, 'f:roof', f, tint);
        b.fbox(sh2.x0, sh2.z0, sh2.x1, sh2.z1, setAt, H, side4, null, f, tint);
      }
      const metalC = new THREE.Color('#8c949c');
      if (shape >= 0.35 && shape < 0.55) this.parapet({ x0: sh.x0, z0: sh.z0, x1: sh2.x0, z1: sh.z1 }, setAt, 1.1, 0.3, metalC, 'p:metal');
      else b.prism(poly(sh), setAt, setAt + 1.1, 'f:metal', 'f:metal', f, metalC, [poly(grow(sh, -0.3))]);
      if (spec.top === 'deco') this.decoTop(sh2, H, r, trim);
      else {
        // crown: the curtain wall carried up past the roof as a screen around the plant, with a metal cap
        const cr = 4 + r() * 3;
        this.rooftop({ x0: sh2.x0 + 1, z0: sh2.z0 + 1, x1: sh2.x1 - 1, z1: sh2.z1 - 1 }, H + 0.1, r, { many: true });
        b.prism(poly(sh2), H, H + cr, fac, null, { ...f, vOff: f.vOff + 0.37 }, tint.clone().multiplyScalar(0.8), [poly(grow(sh2, -0.25))]);
        b.prism(poly(grow(sh2, 0.3)), H + cr, H + cr + 0.5, 'f:metal', 'f:metal', f, new THREE.Color('#9aa2aa'), [poly(grow(sh2, -0.6))]);
        b.prism(poly(sh2), H + 0.05, H + 0.06, 'f:roof', 'f:roof', f, roofTone(sh2.x0));
        if (r() < 0.35) { const g = new THREE.CylinderGeometry(0.15, 0.3, 14, 6); b.geom('p:metal', g, new THREE.Matrix4().makeTranslation((sh2.x0 + sh2.x1) / 2, H + cr + 7, (sh2.z0 + sh2.z1) / 2), new THREE.Color('#c8ccd0')); g.dispose(); }
      }
      this.collide(fp);
      return;
    }
    // a masonry block: shaft to a cornice, sometimes a setback penthouse floor above
    const pent = !low && H > 24 && r() < 0.65 && spec.top !== 'mansard';
    const shaftTop = pent ? H - spec.floor : H;
    b.fbox(fp.x0, fp.z0, fp.x1, fp.z1, gh, shaftTop, side4, null, f, tint);
    if (spec.balcony) this.balconies(fp, L, gh, shaftTop, spec, r, tint);
    if (spec.form !== 'low' && !low && L.region !== 'arl' && facName.match(/limestone|granite|hotel|gov/)) {
      // a belt course two floors up: base / shaft / top
      const by = gh + spec.floor * 1 - 0.1; b.solid('p:stone', fp.x0 - 0.15, by, fp.z0 - 0.15, fp.x1 + 0.15, by + 0.3, fp.z1 + 0.15, trim, 4, true);
    }
    if (spec.top === 'cornice' || spec.top === 'deco') { this.cornice(fp, shaftTop, 0.9, 1.3, trim); this.parapet(fp, shaftTop + 1.3, 0.6, 0.3, trim); }
    else if (spec.top === 'mansard') this.mansard(fp, shaftTop, r, trim);
    else if (spec.top === 'tile') this.hipRoof(fp, shaftTop, 0.2, '#a0604a', trim);
    else this.parapet(fp, shaftTop, 1.1, 0.35, trim.clone().multiplyScalar(0.9));
    if (pent) {
      const ins = 3.2, pf: Box = { x0: fp.x0 + (L.street[3] ? ins : 0.5), z0: fp.z0 + (L.street[0] ? ins : 0.5), x1: fp.x1 - (L.street[1] ? ins : 0.5), z1: fp.z1 - (L.street[2] ? ins : 0.5) };
      const pm = facName.startsWith('brick') || facName.startsWith('apt_brick') ? 'f:precast' : 'f:' + facName;
      b.fbox(pf.x0, pf.z0, pf.x1, pf.z1, shaftTop, H, [pm, pm, pm, pm], null, { ...f, yBase: shaftTop, vOff: f.vOff + 3 }, tint);
      this.parapet(pf, H, 0.9, 0.25, new THREE.Color('#a8acb0'), 'p:metal');
      this.rooftop({ x0: pf.x0 + 1, z0: pf.z0 + 1, x1: pf.x1 - 1, z1: pf.z1 - 1 }, H + 0.05, r, { tank: spec.tank && r() < 0.6 });
    } else if (spec.top !== 'tile' && spec.top !== 'mansard') this.rooftop({ x0: fp.x0 + 1, z0: fp.z0 + 1, x1: fp.x1 - 1, z1: fp.z1 - 1 }, H + (spec.top === 'cornice' ? 1.35 : 0.05), r, { tank: spec.tank && r() < 0.7 });
    if (id === 'hotel') this.flags(fp, L, gh, r);
    this.collide(fp);
  }
  decoTop(fp: Box, y: number, r: () => number, trim: THREE.Color) {
    // stepped wedding-cake crown with a spire
    const b = this.B; let box = { ...fp }, yy = y;
    for (let k = 0; k < 3; k++) {
      const ins = 2 + k * 0.5; box = { x0: box.x0 + ins, z0: box.z0 + ins, x1: box.x1 - ins, z1: box.z1 - ins }; if (box.x1 - box.x0 < 3) break;
      const hh = 5 - k; b.fbox(box.x0, box.z0, box.x1, box.z1, yy, yy + hh, ['f:deco', 'f:deco', 'f:deco', 'f:deco'], 'f:roof', { ...FAC0, bay: 2.4, floor: 3.7, yBase: yy }, WHITE);
      b.solid('p:stone', box.x0 - 0.3, yy + hh, box.z0 - 0.3, box.x1 + 0.3, yy + hh + 0.5, box.z1 + 0.3, trim); yy += hh + 0.5;
    }
    const sp = new THREE.ConeGeometry(1.2, 16 + r() * 8, 8); sp.translate(0, 8, 0);
    b.geom('p:metal', sp, new THREE.Matrix4().makeTranslation((box.x0 + box.x1) / 2, yy, (box.z0 + box.z1) / 2), new THREE.Color('#c9ccd0')); sp.dispose();
  }
  mansard(fp: Box, y: number, r: () => number, trim: THREE.Color) {
    // a slate mansard with dormers over a cornice
    const b = this.B; this.cornice(fp, y, 0.8, 1.1, trim);
    const y0 = y + 1.1, h = 4.5, ins = 1.6, slate = new THREE.Color('#5a5f66');
    const t = { x0: fp.x0 + ins, z0: fp.z0 + ins, x1: fp.x1 - ins, z1: fp.z1 - ins };
    const P = (x: number, yy: number, z: number): V3 => [x, yy, z];
    const faces: [V3, V3, V3, V3, V3][] = [
      [P(fp.x1, y0, fp.z0), P(fp.x0, y0, fp.z0), P(t.x0, y0 + h, t.z0), P(t.x1, y0 + h, t.z0), [0, 0.4, -1]],
      [P(fp.x1, y0, fp.z1), P(fp.x1, y0, fp.z0), P(t.x1, y0 + h, t.z0), P(t.x1, y0 + h, t.z1), [1, 0.4, 0]],
      [P(fp.x0, y0, fp.z1), P(fp.x1, y0, fp.z1), P(t.x1, y0 + h, t.z1), P(t.x0, y0 + h, t.z1), [0, 0.4, 1]],
      [P(fp.x0, y0, fp.z0), P(fp.x0, y0, fp.z1), P(t.x0, y0 + h, t.z1), P(t.x0, y0 + h, t.z0), [-1, 0.4, 0]]];
    b.mirrored(() => {
    for (const [a, c, d, e, n] of faces) { const L = Math.hypot(c[0] - a[0], c[2] - a[2]); b.quad('f:slate', a, c, d, e, [0, 0, L / 4, 0, L / 4, 1.2, 0, 1.2], slate, n); }
    b.quad('f:roof', [t.x0, y0 + h, t.z0], [t.x0, y0 + h, t.z1], [t.x1, y0 + h, t.z1], [t.x1, y0 + h, t.z0], [0, 0, 0, 3, 3, 3, 3, 0], WHITE, [0, 1, 0]);
    });
    // dormers along the two longest street faces
    const step = 4.2;
    for (let x = fp.x0 + 3; x < fp.x1 - 3; x += step) for (const [zz, dir] of [[fp.z0, -1], [fp.z1, 1]] as [number, number][]) {
      const z = zz - dir * 0.9; b.fbox(x - 0.8, Math.min(z, z - dir * 1.2), x + 0.8, Math.max(z, z - dir * 1.2), y0 + 0.4, y0 + 2.6, dir < 0 ? ['f:hotel@0.5', null, null, null] : [null, null, 'f:hotel@0.5', null], 'f:slate', { ...FAC0, bay: 1.6, floor: 2.2, yBase: y0 + 0.4, vOff: 2 }, WHITE, slate);
    }
    for (let z = fp.z0 + 3; z < fp.z1 - 3; z += step) for (const [xx, dir] of [[fp.x0, -1], [fp.x1, 1]] as [number, number][]) {
      const x = xx - dir * 0.9; b.fbox(Math.min(x, x - dir * 1.2), z - 0.8, Math.max(x, x - dir * 1.2), z + 0.8, y0 + 0.4, y0 + 2.6, dir < 0 ? [null, null, null, 'f:hotel@0.5'] : [null, 'f:hotel@0.5', null, null], 'f:slate', { ...FAC0, bay: 1.6, floor: 2.2, yBase: y0 + 0.4, vOff: 2 }, WHITE, slate);
    }
    void slate; void r;
  }
  hipRoof(fp: Box, y: number, over: number, color: string, trim: THREE.Color) {
    // a red clay tile hip roof over a deep eave (Federal Triangle, Spanish revival)
    const b = this.B; this.cornice(fp, y, 0.7, 0.9, trim);
    const e = { x0: fp.x0 - 0.6 - over, z0: fp.z0 - 0.6 - over, x1: fp.x1 + 0.6 + over, z1: fp.z1 + 0.6 + over }, y0 = y + 0.9;
    const w = e.x1 - e.x0, d = e.z1 - e.z0, rh = Math.min(w, d) * 0.28, ridgeIn = Math.min(w, d) / 2;
    const r0x = w > d ? e.x0 + ridgeIn : (e.x0 + e.x1) / 2, r1x = w > d ? e.x1 - ridgeIn : (e.x0 + e.x1) / 2;
    const r0z = w > d ? (e.z0 + e.z1) / 2 : e.z0 + ridgeIn, r1z = w > d ? (e.z0 + e.z1) / 2 : e.z1 - ridgeIn;
    const c = new THREE.Color(color), T = 'f:roof_tile', Y = y0 + rh;
    const uvq = (L: number, H: number) => [0, 0, L / 3, 0, L / 3, H / 3, 0, H / 3];
    b.mirrored(() => { // [perf] the roof shape stays in the far level of detail
    b.quad(T, [e.x1, y0, e.z0], [e.x0, y0, e.z0], [r0x, Y, r0z], [r1x, Y, r1z], uvq(w, rh * 1.4), c, [0, 1, -1]);
    b.quad(T, [e.x0, y0, e.z1], [e.x1, y0, e.z1], [r1x, Y, r1z], [r0x, Y, r0z], uvq(w, rh * 1.4), c, [0, 1, 1]);
    b.quad(T, [e.x0, y0, e.z0], [e.x0, y0, e.z1], [r0x, Y, r0z], [r0x, Y, r0z], uvq(d, rh * 1.4), c, [-1, 1, 0]);
    b.quad(T, [e.x1, y0, e.z1], [e.x1, y0, e.z0], [r1x, Y, r1z], [r1x, Y, r1z], uvq(d, rh * 1.4), c, [1, 1, 0]);
    });
    b.quad('p:stone', [e.x0, y0, e.z0], [e.x1, y0, e.z0], [e.x1, y0, e.z1], [e.x0, y0, e.z1], [0, 0, 1, 0, 1, 1, 0, 1], trim.clone().multiplyScalar(0.6), [0, -1, 0]);
  }
  balconies(fp: Box, L: Lot, y0: number, y1: number, spec: Spec, r: () => number, tint: THREE.Color) {
    // slab balconies with glass or iron railings on the street faces, in stacked columns
    const b = this.B, glassRail = r() < 0.6, rail = 'p:railglass', rc = glassRail ? new THREE.Color('#b4c8d4') : new THREE.Color('#2a2c30');
    const slab = tint.clone().multiplyScalar(0.95);
    const sides: [number, number, number, number, number][] = [[fp.x1, fp.z0, -1, 0, fp.x1 - fp.x0], [fp.x1, fp.z1, 0, -1, fp.z1 - fp.z0], [fp.x0, fp.z1, 1, 0, fp.x1 - fp.x0], [fp.x0, fp.z0, 0, 1, fp.z1 - fp.z0]];
    sides.forEach(([px, pz, rx, rz, len], k) => {
      if (!L.street[k]) return;
      const nb = Math.max(1, Math.round(len / spec.bay)), bw = len / nb, nx = -rz, nz = rx, dep = 1.5;
      for (let q = 0; q < nb; q++) {
        if ((q + k) % 3 === 1) continue;
        for (let y = y0 + spec.floor; y < y1 - 0.5; y += spec.floor) {
          const a = q * bw + 0.25, c = (q + 1) * bw - 0.25;
          const ax = px + rx * a, az = pz + rz * a, cx = px + rx * c, cz = pz + rz * c;
          const xs = [ax, cx, ax + nx * dep, cx + nx * dep], zs = [az, cz, az + nz * dep, cz + nz * dep];
          b.solid('p:concrete', Math.min(...xs), y - 0.22, Math.min(...zs), Math.max(...xs), y, Math.max(...zs), slab, 4, true);
          // railing on the outer edge
          const ox = nx * dep, oz = nz * dep, t = 0.05;
          const rx0 = Math.min(ax + ox, cx + ox) - (nx ? t : 0), rx1 = Math.max(ax + ox, cx + ox) + (nx ? t : 0), rz0 = Math.min(az + oz, cz + oz) - (nz ? t : 0), rz1 = Math.max(az + oz, cz + oz) + (nz ? t : 0);
          b.solid(rail, rx0, y, rz0, rx1, y + 1.05, rz1, rc);
        }
      }
    });
  }
  flags(fp: Box, L: Lot, gh: number, r: () => number) {
    const b = this.B, k = L.street.findIndex(s => s); if (k < 0) return;
    const cols = ['#b22234', '#1f3a6b', '#2a6a3a', '#c9a23a'];
    for (let q = 0; q < 3; q++) {
      const t = 0.3 + q * 0.2;
      let x = 0, z = 0, nx = 0, nz = 0;
      if (k === 0) { x = fp.x0 + (fp.x1 - fp.x0) * t; z = fp.z0; nz = -1; } else if (k === 1) { x = fp.x1; z = fp.z0 + (fp.z1 - fp.z0) * t; nx = 1; }
      else if (k === 2) { x = fp.x0 + (fp.x1 - fp.x0) * t; z = fp.z1; nz = 1; } else { x = fp.x0; z = fp.z0 + (fp.z1 - fp.z0) * t; nx = -1; }
      const y = gh + 1.2, L2 = 2.6;
      b.solid('p:metal', Math.min(x, x + nx * L2) - 0.04, y, Math.min(z, z + nz * L2) - 0.04, Math.max(x, x + nx * L2) + 0.04, y + 0.08, Math.max(z, z + nz * L2) + 0.04, new THREE.Color('#c0c4c8'));
      const fx = x + nx * L2, fz = z + nz * L2, c = new THREE.Color(cols[(q + Math.floor(r() * 4)) % 4]);
      b.quad('p:stone', [x + nx * 0.6, y, z + nz * 0.6], [fx, y, fz], [fx, y - 1.4, fz], [x + nx * 0.6, y - 1.4, z + nz * 0.6], [0, 0, 1, 0, 1, 1, 0, 1], c, [nz || 1, 0, -nx || 0]);
      b.quad('p:stone', [x + nx * 0.6, y, z + nz * 0.6], [fx, y, fz], [fx, y - 1.4, fz], [x + nx * 0.6, y - 1.4, z + nz * 0.6], [0, 0, 1, 0, 1, 1, 0, 1], c, [-(nz || 1), 0, nx || 0]);
    }
  }

  // ---------- rowhouses ----------
  rows(id: string, spec: Spec, L: Lot) {
    const b = this.B, r = L.r, fp = this.footprint(L, SW + 0.3), depth = 11 + r() * 2;
    // houses line the street sides; the interior is back gardens
    const painted = ['#e9d6b0', '#c9dbe3', '#e8c4b4', '#d8e2c8', '#f0e6c8', '#c4c9d8', '#e3b9a3', '#f4f1ea', '#b9cbb0', '#e6d0dc'];
    const bricks = ['#ffffff', '#f0d8cc', '#e2c6b8', '#fff0e4'];
    const sides = [0, 1, 2, 3].filter(k => L.street[k]);
    const taken: Box[] = [];
    const ground = 0.2;
    for (const k of sides) {
      // the run along side k; corner overlaps are skipped by the second run
      const horiz = k === 0 || k === 2, len = horiz ? fp.x1 - fp.x0 : fp.z1 - fp.z0;
      let s = 0;
      while (len - s > 4.5) {
        let hw = 5.2 + r() * 1.6; if (len - s - hw < 4.5) hw = len - s;
        const a = s, c = s + hw; s = c;
        let box: Box;
        if (k === 0) box = { x0: fp.x0 + a, z0: fp.z0, x1: fp.x0 + c, z1: fp.z0 + depth };
        else if (k === 2) box = { x0: fp.x0 + a, z0: fp.z1 - depth, x1: fp.x0 + c, z1: fp.z1 };
        else if (k === 1) box = { x0: fp.x1 - depth, z0: fp.z0 + a, x1: fp.x1, z1: fp.z0 + c };
        else box = { x0: fp.x0, z0: fp.z0 + a, x1: fp.x0 + depth, z1: fp.z0 + c };
        if (taken.some(t => t.x0 < box.x1 - 0.5 && t.x1 > box.x0 + 0.5 && t.z0 < box.z1 - 0.5 && t.z1 > box.z0 + 0.5)) continue;
        taken.push(box);
        const style = spec.fac[Math.floor(r() * spec.fac.length)];
        const col = new THREE.Color(style === 'row_paint' ? painted[Math.floor(r() * painted.length)] : bricks[Math.floor(r() * bricks.length)]);
        const floors = id === 'brownstones' ? 4 : 3, fh = spec.floor, H = ground + floors * fh + (r() < 0.3 ? 0.6 : 0);
        const front = 'f:' + style + '@0.5';
        const f: Fac = { ...FAC0, bay: hw / 3, floor: fh, yBase: ground, uOff: Math.floor(r() * 9), vOff: Math.floor(r() * 9) * (floors === 3 ? 1 : 0.75) };
        const sideMats: (string | null)[] = [null, null, null, null];
        sideMats[k] = front; sideMats[(k + 2) % 4] = 'f:' + style + '@0.5';
        // side walls: blank party walls, except a corner house's side on a street gets windows
        const edge = [Math.abs(box.z0 - fp.z0) < 0.01, Math.abs(box.x1 - fp.x1) < 0.01, Math.abs(box.z1 - fp.z1) < 0.01, Math.abs(box.x0 - fp.x0) < 0.01];
        for (const q of [1, 3]) { const sd = (k + q) % 4; sideMats[sd] = edge[sd] && L.street[sd] ? 'f:' + style + '@0.5' : 'f:party_brick'; }
        b.fbox(box.x0, box.z0, box.x1, box.z1, ground, H, sideMats, 'f:roof', f, col);
        // basement band, cornice with brackets, stoop and sometimes a bay window
        const nx = k === 1 ? 1 : k === 3 ? -1 : 0, nz = k === 2 ? 1 : k === 0 ? -1 : 0;
        const fx = k === 1 ? box.x1 : k === 3 ? box.x0 : 0, fz = k === 2 ? box.z1 : k === 0 ? box.z0 : 0;
        const along = (t: number): [number, number] => horiz ? [box.x0 + t, fz] : [fx, box.z0 + t];
        const trimC = new THREE.Color(r() < 0.5 ? '#f2efe8' : '#2e2f31');
        // projecting metal cornice
        const co = 0.7;
        const cb: Box = { x0: box.x0 - (nx < 0 ? co : 0), z0: box.z0 - (nz < 0 ? co : 0), x1: box.x1 + (nx > 0 ? co : 0), z1: box.z1 + (nz > 0 ? co : 0) };
        b.solid('p:stone', cb.x0, H - 0.75, cb.z0, cb.x1, H, cb.z1, trimC);
        b.solid('p:stone', box.x0 + 0.05, H, box.z0 + 0.05, box.x1 - 0.05, H + 0.35, box.z1 - 0.05, col.clone().multiplyScalar(0.7));
        // brackets
        for (const t of [0.3, hw / 2, hw - 0.3]) { const [px, pz] = along(t); const ex = px + nx * co * 0.8, ez = pz + nz * co * 0.8; b.solid('p:stone', Math.min(px, ex) - 0.12, H - 1.3, Math.min(pz, ez) - 0.12, Math.max(px, ex) + 0.12, H - 0.75, Math.max(pz, ez) + 0.12, trimC); }
        // stoop: steps up to the parlour door on the first third of the front
        const [sx, sz] = along(hw / 6);
        for (let q = 0; q < 4; q++) {
          const out = 2.2 - q * 0.45, y = ground + q * 0.32;
          const x0 = sx - (horiz ? 0.75 : 0) + (nx < 0 ? -out : 0), x1 = sx + (horiz ? 0.75 : 0) + (nx > 0 ? out : 0);
          const z0 = sz - (horiz ? 0 : 0.75) + (nz < 0 ? -out : 0), z1 = sz + (horiz ? 0 : 0.75) + (nz > 0 ? out : 0);
          b.solid('p:stone', x0, y, z0, x1, y + 0.32, z1, new THREE.Color('#b8b0a2'));
        }
        // iron railings either side of the stoop
        for (const off of [-0.8, 0.8]) {
          // a sloping handrail on three posts
          const ax = sx + (horiz ? off : 0), az = sz + (horiz ? 0 : off), iron = new THREE.Color('#1c1d1f');
          for (const t of [0.15, 1.1, 2.05]) { const px = ax + nx * t, pz = az + nz * t, top = ground + 1.28 * (1 - t / 2.2) + 0.9; b.solid('p:dark', px - 0.03, ground, pz - 0.03, px + 0.03, top + 0.05, pz + 0.03, iron); }
          const a: V3 = [ax + nx * 0.15, ground + 2.1, az + nz * 0.15], c: V3 = [ax + nx * 2.05, ground + 1.05, az + nz * 2.05];
          b.quad('p:dark', a, c, [c[0], c[1] - 0.06, c[2]], [a[0], a[1] - 0.06, a[2]], [0, 0, 1, 0, 1, 1, 0, 1], iron, horiz ? [1, 0, 0] : [0, 0, 1]);
          b.quad('p:dark', a, c, [c[0], c[1] - 0.06, c[2]], [a[0], a[1] - 0.06, a[2]], [0, 0, 1, 0, 1, 1, 0, 1], iron, horiz ? [-1, 0, 0] : [0, 0, -1]);
        }
        if (r() < 0.55) {
          // a two-storey bay window over the right two thirds
          const bw = hw * 0.5, t0 = hw * 0.42, out = 0.9, y0 = ground + fh, y1 = H - 0.9;
          const [p0x, p0z] = along(t0), [p1x, p1z] = along(t0 + bw);
          const bx0 = Math.min(p0x, p1x, p0x + nx * out), bx1 = Math.max(p0x, p1x, p1x + nx * out), bz0 = Math.min(p0z, p1z, p0z + nz * out), bz1 = Math.max(p0z, p1z, p1z + nz * out);
          const bs: (string | null)[] = [null, null, null, null]; bs[k] = front;
          b.fbox(bx0, bz0, bx1, bz1, y0, y1, bs, null, { ...f, bay: bw / 1.6, uOff: f.uOff + 1 / 3, yBase: ground }, col);
          for (const q of [1, 3]) { const m: (string | null)[] = [null, null, null, null]; m[(k + q) % 4] = 'f:' + style; b.fbox(bx0, bz0, bx1, bz1, y0, y1, m, null, { ...f, bay: out, uOff: f.uOff + 2 / 3 }, col); }
          b.solid('p:stone', bx0 - 0.1, y1, bz0 - 0.1, bx1 + 0.1, y1 + 0.3, bz1 + 0.1, trimC);
          b.solid('p:stone', bx0, y0 - 0.4, bz0, bx1, y0, bz1, trimC);
        }
        if (id === 'brownstones' || r() < 0.2) {
          // a little mansard with a dormer
          b.quad('f:slate', [box.x0, H + 0.35, box.z0], [box.x1, H + 0.35, box.z0], [box.x1, H + 2.2, box.z0 + (nz < 0 ? 1.2 : 0)], [box.x0, H + 2.2, box.z0 + (nz < 0 ? 1.2 : 0)], [0, 0, 2, 0, 2, 0.6, 0, 0.6], new THREE.Color('#646a72'));
        }
        this.collide(box, 0.2);
      }
    }
    // back gardens: grass in the interior of the lot
    const g = new THREE.Color('#5d7f45');
    b.quad('p:stone', [fp.x0, 0.21, fp.z0], [fp.x0, 0.21, fp.z1], [fp.x1, 0.21, fp.z1], [fp.x1, 0.21, fp.z0], [0, 0, 0, 1, 1, 1, 1, 0], g, [0, 1, 0]);
    for (let k = 0; k < 3; k++) this.treeSpots.push([fp.x0 + (fp.x1 - fp.x0) * (0.4 + r() * 0.3), fp.z0 + (fp.z1 - fp.z0) * (0.4 + r() * 0.3), 0.7 + r() * 0.3, Math.floor(r() * 3)]);
  }

  // ---------- garage ----------
  garage(spec: Spec, L: Lot) {
    const b = this.B, r = L.r, fp = this.footprint(L), H = Math.round(this.height(spec, L) / spec.floor) * spec.floor;
    const gh = 4.2, f: Fac = { ...FAC0, bay: spec.bay, floor: spec.floor, yBase: gh, uOff: Math.floor(r() * 9), vOff: Math.floor(r() * 9) };
    const s4 = ['f:garage@0.9', 'f:garage@0.9', 'f:garage@0.9', 'f:garage@0.9'];
    this.groundFloor(fp, L, gh, 'store', 'f:party_conc', f, WHITE, new THREE.Color('#b8b6b0'));
    b.fbox(fp.x0, fp.z0, fp.x1, fp.z1, gh, gh + H - spec.floor, s4, 'f:roof', f, WHITE);
    const top = gh + H - spec.floor;
    this.parapet(fp, top, 1.1, 0.3, new THREE.Color('#b0aea8'), 'p:concrete');
    // stair tower and roof light poles
    b.fbox(fp.x1 - 6, fp.z1 - 6, fp.x1 - 1, fp.z1 - 1, top, top + 4, ['f:party_conc', 'f:party_conc', 'f:party_conc', 'f:party_conc'], 'f:roof', { ...FAC0, tile: 6 });
    for (let k = 0; k < 4; k++) { const x = fp.x0 + 6 + (k % 2) * (fp.x1 - fp.x0 - 12), z = fp.z0 + 6 + Math.floor(k / 2) * (fp.z1 - fp.z0 - 12); b.solid('p:metal', x - 0.1, top, z - 0.1, x + 0.1, top + 6, z + 0.1, new THREE.Color('#888')); b.solid('p:emissive', x - 0.5, top + 6, z - 0.25, x + 0.5, top + 6.25, z + 0.25, new THREE.Color('#ddd')); }
    // a few cars parked on the roof
    for (let k = 0; k < 7; k++) { const x = fp.x0 + 3 + r() * (fp.x1 - fp.x0 - 8), z = fp.z0 + 3 + r() * (fp.z1 - fp.z0 - 6); b.solid('p:metal', x, top + 0.1, z, x + 4.4, top + 1.3, z + 1.8, new THREE.Color(['#7a2a26', '#2c3e58', '#c8c8c4', '#1e2024', '#6d7278'][k % 5])); }
    this.collide(fp);
  }

  // ---------- Federal Triangle classical ----------
  classical(id: string, spec: Spec, L: Lot) {
    const b = this.B, r = L.r, fp = this.footprint(L);
    const H = this.height(spec, L), fh = spec.floor, gh = fh * 2, nf = Math.max(2, Math.round((H - gh) / fh)), top = gh + nf * fh;
    const trim = new THREE.Color(spec.trim!), stone = new THREE.Color().setHSL(0.11, 0.18, 0.8 + r() * 0.06);
    const f: Fac = { ...FAC0, bay: spec.bay, floor: fh, yBase: gh, uOff: Math.floor(r() * 9), vOff: Math.floor(r() * 9) };
    const s4 = ['f:limestone_w', 'f:limestone_w', 'f:limestone_w', 'f:limestone_w'];
    // rusticated base: the classical facade texture at double scale reads as heavy masonry
    b.fbox(fp.x0, fp.z0, fp.x1, fp.z1, 0, gh, ['f:granite', 'f:granite', 'f:granite', 'f:granite'], null, { ...f, bay: spec.bay, floor: gh / 2, yBase: 0 }, stone);
    b.solid('p:stone', fp.x0 - 0.4, gh - 0.3, fp.z0 - 0.4, fp.x1 + 0.4, gh + 0.4, fp.z1 + 0.4, trim);
    b.fbox(fp.x0, fp.z0, fp.x1, fp.z1, gh, top, s4, null, f, stone);
    this.hipRoof(fp, top, 0.1, '#9a5e48', trim);
    // a portico of giant columns in the middle of the longest street face
    const longSide = (fp.x1 - fp.x0) >= (fp.z1 - fp.z0) ? (L.street[0] ? 0 : 2) : (L.street[3] ? 3 : 1);
    if (L.street[longSide] || id === 'civic_wide') this.portico(fp, longSide, Math.min(36, (longSide % 2 ? fp.z1 - fp.z0 : fp.x1 - fp.x0) * 0.5), top, gh * 0.25, trim, true);
    this.collide(fp);
  }
  /** a columned portico on side k of box fp, with a pediment if `ped` */
  portico(fp: Box, k: number, width: number, top: number, base: number, trim: THREE.Color, ped: boolean, depth = 4.5, ncol = 0) {
    const b = this.B, horiz = k === 0 || k === 2, n = ncol || Math.max(4, Math.round(width / 4.2) | 1 ? Math.round(width / 4.2) : 6);
    const cx = (fp.x0 + fp.x1) / 2, cz = (fp.z0 + fp.z1) / 2, out = k === 0 || k === 3 ? -1 : 1;
    const face = k === 0 ? fp.z0 : k === 2 ? fp.z1 : k === 1 ? fp.x1 : fp.x0;
    const colH = top - base - 2.2, rad = Math.min(0.75, width / n * 0.18);
    const col = new THREE.CylinderGeometry(rad * 0.86, rad, colH, 14, 1); col.translate(0, colH / 2, 0);
    // fluting via vertex colour variation is too subtle; use more segments and a capital
    const cap = new THREE.BoxGeometry(rad * 2.6, 0.5, rad * 2.6); cap.translate(0, colH + 0.25, 0);
    const plinth = new THREE.BoxGeometry(rad * 2.5, 0.5, rad * 2.5); plinth.translate(0, 0.25, 0);
    const c = new THREE.Color('#f1ece0');
    for (let q = 0; q < n; q++) {
      const t = -width / 2 + width * (q + 0.5) / n, d = face + out * (depth - rad - 0.4);
      const x = horiz ? cx + t : d, z = horiz ? d : cz + t, M = new THREE.Matrix4().makeTranslation(x, base, z);
      b.geom('p:stone', col, M, c); b.geom('p:stone', cap, M, c); b.geom('p:stone', plinth, M, c);
    }
    col.dispose(); cap.dispose(); plinth.dispose();
    // stylobate and steps
    const a0 = horiz ? cx - width / 2 - 1 : face, a1 = horiz ? cx + width / 2 + 1 : face + out * depth;
    const c0 = horiz ? face : cz - width / 2 - 1, c1 = horiz ? face + out * depth : cz + width / 2 + 1;
    for (let s = 0; s * 0.3 < base; s++) {
      const grow = (Math.floor(base / 0.3) - s) * 0.45;
      const X0 = Math.min(a0, a1) - (horiz ? 0 : (out < 0 ? grow : 0)), X1 = Math.max(a0, a1) + (horiz ? 0 : (out > 0 ? grow : 0));
      const Z0 = Math.min(c0, c1) - (horiz ? (out < 0 ? grow : 0) : 0), Z1 = Math.max(c0, c1) + (horiz ? (out > 0 ? grow : 0) : 0);
      b.solid('p:stone', X0, s * 0.3, Z0, X1, Math.min(base, (s + 1) * 0.3), Z1, new THREE.Color('#e2dccd'));
    }
    // entablature
    const eb = top - 2.2;
    b.solid('p:stone', Math.min(a0, a1) - 0.3, eb, Math.min(c0, c1) - 0.3, Math.max(a0, a1) + 0.3, top, Math.max(c0, c1) + 0.3, trim);
    if (ped) {
      // triangular pediment, its gable facing out
      const ph = width * 0.16, y = top;
      const p0: V3 = horiz ? [cx - width / 2 - 1.3, y, face + out * (depth + 0.3)] : [face + out * (depth + 0.3), y, cz - width / 2 - 1.3];
      const p1: V3 = horiz ? [cx + width / 2 + 1.3, y, face + out * (depth + 0.3)] : [face + out * (depth + 0.3), y, cz + width / 2 + 1.3];
      const ap: V3 = horiz ? [cx, y + ph, face + out * (depth + 0.3)] : [face + out * (depth + 0.3), y + ph, cz];
      const back = (p: V3): V3 => horiz ? [p[0], p[1], face - out * 0.5] : [face - out * 0.5, p[1], p[2]];
      const nrm: V3 = horiz ? [0, 0, out] : [out, 0, 0];
      b.quad('p:stone', p0, p1, ap, ap, [0, 0, 1, 0, 0.5, 1, 0.5, 1], trim, nrm);
      // the tympanum is slightly recessed and darker
      b.quad('p:stone', [p0[0] * 0.98 + ap[0] * 0.02, y + 0.35, p0[2] * 0.98 + ap[2] * 0.02], [p1[0] * 0.98 + ap[0] * 0.02, y + 0.35, p1[2] * 0.98 + ap[2] * 0.02], [ap[0], ap[1] - 0.6, ap[2]], [ap[0], ap[1] - 0.6, ap[2]], [0, 0, 1, 0, .5, 1, .5, 1], trim.clone().multiplyScalar(0.88), nrm);
      const rs = (a: V3, c2: V3, n2: V3) => b.quad('f:slate', a, c2, back(c2), back(a), [0, 0, 3, 0, 3, 1, 0, 1], new THREE.Color('#c4bcae'), n2);
      rs(p0, ap, horiz ? [-1, 2, 0] : [0, 2, -1]); rs(ap, p1, horiz ? [1, 2, 0] : [0, 2, 1]);
    }
  }

  // ---------- brutalist federal building ----------
  brutal(spec: Spec, L: Lot) {
    const b = this.B, r = L.r, fp = this.footprint(L), H = Math.round(this.height(spec, L) / spec.floor) * spec.floor;
    const fac = 'f:' + spec.fac[Math.floor(r() * spec.fac.length)], s4 = [fac, fac, fac, fac];
    // raised on pilotis: a recessed glass ground floor under a heavy precast body
    const gh = 6, ins = 3;
    const g: Box = { x0: fp.x0 + ins, z0: fp.z0 + ins, x1: fp.x1 - ins, z1: fp.z1 - ins };
    b.fbox(g.x0, g.z0, g.x1, g.z1, 0, gh, ['f:lobby_dark@0.9', 'f:lobby_dark@0.9', 'f:lobby_dark@0.9', 'f:lobby_dark@0.9'], null, { ...FAC0, bay: 5, floor: gh });
    const c = new THREE.Color('#b0aa9e');
    for (let x = fp.x0 + 1.2; x <= fp.x1 - 1.2; x += (fp.x1 - fp.x0 - 2.4) / Math.round((fp.x1 - fp.x0) / 7.5)) for (const z of [fp.z0 + 1.2, fp.z1 - 1.2]) b.solid('p:concrete', x - 0.6, 0, z - 0.6, x + 0.6, gh, z + 0.6, c);
    for (let z = fp.z0 + 1.2; z <= fp.z1 - 1.2; z += (fp.z1 - fp.z0 - 2.4) / Math.round((fp.z1 - fp.z0) / 7.5)) for (const x of [fp.x0 + 1.2, fp.x1 - 1.2]) b.solid('p:concrete', x - 0.6, 0, z - 0.6, x + 0.6, gh, z + 0.6, c);
    b.mirrored(() => b.solid('p:concrete', fp.x0, gh - 0.01, fp.z0, fp.x1, gh + 1.2, fp.z1, c, 4, true));
    const f: Fac = { ...FAC0, bay: spec.bay, floor: spec.floor, yBase: gh + 1.2, uOff: Math.floor(r() * 9), vOff: Math.floor(r() * 9) };
    b.fbox(fp.x0, fp.z0, fp.x1, fp.z1, gh + 1.2, gh + 1.2 + H - gh, s4, null, f, new THREE.Color().setHSL(0.1, 0.06, 0.88 + r() * 0.08));
    const top = H + 1.2;
    // a deep blank attic band
    b.mirrored(() => b.solid('p:concrete', fp.x0 - 0.5, top, fp.z0 - 0.5, fp.x1 + 0.5, top + 2.4, fp.z1 + 0.5, c));
    this.parapet({ x0: fp.x0 - 0.5, z0: fp.z0 - 0.5, x1: fp.x1 + 0.5, z1: fp.z1 + 0.5 }, top + 2.4, 0.01, 0.01, c, 'p:concrete');
    this.rooftop({ x0: fp.x0 + 2, z0: fp.z0 + 2, x1: fp.x1 - 2, z1: fp.z1 - 2 }, top + 2.45, r, { many: true });
    this.collide(fp);
  }

  // ---------- Wharf pavilion ----------
  pavilion(L: Lot) {
    const b = this.B, r = L.r, fp = this.footprint(L);
    // two glass halls under one big folded steel roof, a timber deck between them
    const w = fp.x1 - fp.x0, d = fp.z1 - fp.z0, h = 9;
    const halls: Box[] = [{ x0: fp.x0 + 1, z0: fp.z0 + 3, x1: fp.x0 + w * 0.42, z1: fp.z1 - 3 }, { x0: fp.x0 + w * 0.58, z0: fp.z0 + 3, x1: fp.x1 - 1, z1: fp.z1 - 3 }];
    for (const hb of halls) {
      b.fbox(hb.x0, hb.z0, hb.x1, hb.z1, 0, h, ['f:lobby@0.95', 'f:lobby@0.95', 'f:lobby@0.95', 'f:lobby@0.95'], 'f:roof', { ...FAC0, bay: 4.5, floor: h });
      this.collide(hb);
    }
    b.quad('p:stone', [fp.x0, 0.24, fp.z0], [fp.x0, 0.24, fp.z1], [fp.x1, 0.24, fp.z1], [fp.x1, 0.24, fp.z0], [0, 0, 0, 1, 1, 1, 1, 0], new THREE.Color('#9a7656'), [0, 1, 0]);
    // the folded roof: two tilted planes meeting in a valley, with deep overhangs
    const o = 3, y0 = h + 2.5, y1 = h + 5.5, steel = new THREE.Color('#c9ccd0');
    const X0 = fp.x0 - o, X1 = fp.x1 + o, Z0 = fp.z0 - o, Z1 = fp.z1 + o, xm = (fp.x0 + fp.x1) / 2;
    for (const [xa, xb, ya, yb] of [[X0, xm, y1, y0], [xm, X1, y0, y1]] as [number, number, number, number][]) {
      b.quad('p:metal', [xa, ya, Z0], [xa, ya, Z1], [xb, yb, Z1], [xb, yb, Z0], [0, 0, 0, 1, 1, 1, 1, 0], steel, [0, 1, 0]);
      b.quad('p:metal', [xa, ya - 0.5, Z0], [xb, yb - 0.5, Z0], [xb, yb - 0.5, Z1], [xa, ya - 0.5, Z1], [0, 0, 0, 1, 1, 1, 1, 0], new THREE.Color('#8a7a68'), [0, -1, 0]);
      for (const z of [Z0, Z1]) b.quad('p:metal', [xa, ya - 0.5, z], [xb, yb - 0.5, z], [xb, yb, z], [xa, ya, z], [0, 0, 1, 0, 1, 1, 0, 1], steel, [0, 0, z === Z0 ? -1 : 1]);
      for (const x of [xa]) if (x === X0) b.quad('p:metal', [x, ya - 0.5, Z1], [x, ya - 0.5, Z0], [x, ya, Z0], [x, ya, Z1], [0, 0, 1, 0, 1, 1, 0, 1], steel, [-1, 0, 0]);
    }
    b.quad('p:metal', [X1, y1 - 0.5, Z0], [X1, y1 - 0.5, Z1], [X1, y1, Z1], [X1, y1, Z0], [0, 0, 1, 0, 1, 1, 0, 1], steel, [1, 0, 0]);
    // slim steel columns
    for (let x = fp.x0; x <= fp.x1 + 0.1; x += w / 4) for (const z of [fp.z0 - 1, fp.z1 + 1]) {
      const yy = x < xm ? y1 + (y0 - y1) * (x - X0) / (xm - X0) : y0 + (y1 - y0) * (x - xm) / (X1 - xm);
      b.solid('p:metal', x - 0.18, 0, z - 0.18, x + 0.18, yy - 0.5, z + 0.18, new THREE.Color('#5a5e62'));
    }
    // string lights and a few umbrellas on the deck
    for (let k = 0; k < 4; k++) { const x = xm - 3 + r() * 6, z = fp.z0 + 6 + k * (d - 12) / 3; const u = new THREE.ConeGeometry(1.8, 0.7, 8); b.geom('p:stone', u, new THREE.Matrix4().makeTranslation(x, 2.7, z), new THREE.Color(k % 2 ? '#e8e2d4' : '#2f5d50')); u.dispose(); b.solid('p:dark', x - 0.04, 0.2, z - 0.04, x + 0.04, 2.4, z + 0.04, new THREE.Color('#222')); }
    void d;
  }

  // ---------- airport terminal ----------
  terminal(L: Lot) {
    const b = this.B, fp = this.footprint(L), h = 11;
    b.fbox(fp.x0, fp.z0, fp.x1, fp.z1, 0, h, ['f:lobby@0.95', 'f:lobby@0.95', 'f:lobby@0.95', 'f:lobby@0.95'], 'f:roof', { ...FAC0, bay: 4.5, floor: h });
    // a row of shallow domes on a grid of columns, like a classic national airport
    const n = 3, w = (fp.x1 - fp.x0) / n, dpt = (fp.z1 - fp.z0) / 2;
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
      const cx = fp.x0 + w * (i + 0.5), cz = fp.z0 + dpt * (j + 0.5), R = Math.min(w, dpt) * 0.5;
      const dome = new THREE.SphereGeometry(R, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.32); dome.scale(1, 0.9, 1);
      b.geom('p:stone', dome, new THREE.Matrix4().makeTranslation(cx, h - R * Math.cos(Math.PI * 0.32) * 0.9 + 0.3, cz), new THREE.Color('#e8e4da')); dome.dispose();
    }
    this.parapet(fp, h, 1, 0.3, new THREE.Color('#d6d2c8'));
    // a control tower
    const tx = fp.x1 - 4, tz = fp.z1 - 4;
    const sh = new THREE.CylinderGeometry(1.6, 2, 30, 12); b.geom('p:concrete', sh, new THREE.Matrix4().makeTranslation(tx, 15, tz), new THREE.Color('#d8d6d0')); sh.dispose();
    const cab = new THREE.CylinderGeometry(4, 3, 4, 12); b.geom('p:glass', cab, new THREE.Matrix4().makeTranslation(tx, 32, tz), new THREE.Color('#5a7890')); cab.dispose();
    const rf = new THREE.CylinderGeometry(4.3, 4.3, 0.6, 12); b.geom('p:metal', rf, new THREE.Matrix4().makeTranslation(tx, 34.3, tz), new THREE.Color('#ccc')); rf.dispose();
    this.collide(fp);
  }
  hangar(L: Lot) {
    const b = this.B, fp = this.footprint(L), w = fp.x1 - fp.x0, d = fp.z1 - fp.z0, R = Math.min(w, d) / 2;
    // a barrel-vaulted hangar
    const vault = new THREE.CylinderGeometry(R, R, w, 24, 1, false, 0, Math.PI); vault.rotateZ(Math.PI / 2); vault.rotateX(Math.PI / 2);
    b.geom('f:metal', vault, new THREE.Matrix4().makeTranslation((fp.x0 + fp.x1) / 2, 4, (fp.z0 + fp.z1) / 2).multiply(new THREE.Matrix4().makeScale(1, 0.6, d / (2 * R))), new THREE.Color('#c0c6cc'), 8);
    vault.dispose();
    b.fbox(fp.x0, fp.z0, fp.x1, fp.z1, 0, 4, ['f:precast', 'f:party_conc', 'f:precast', 'f:party_conc'], null, { ...FAC0, bay: 4, floor: 4 });
    this.collide(fp);
  }
}
/** run f once per rendered frame (chained on the scene's onBeforeRender) */
export function onFrame(scene: THREE.Scene, f: () => void) {
  const prev = scene.onBeforeRender;
  scene.onBeforeRender = function (this: any, ...a: any[]) { (prev as any).apply(this, a); f(); } as any;
}
function roofTone(h: number) {
  const t = Math.abs(Math.sin(h * 12.9898) * 43758.5453) % 1;
  if (t < 0.2) return new THREE.Color('#b4b4ae'); // white membrane, weathered
  if (t < 0.45) return new THREE.Color('#4a4a48'); // black
  return new THREE.Color().setHSL(0.08, 0.05, 0.5 + t * 0.22);
}
const AWN = ['#2f6f5e', '#8e2f2a', '#2f4f7a', '#b07a2a', '#1f1f1f', '#6a2a4a', '#3a5a2a', '#c9c2b0'];
