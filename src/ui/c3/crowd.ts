// Pedestrians in the 3D city: Rocketbox people (heads and outfits mixed, see people3d.ts) walking the sidewalk loops
// round the blocks. They ease into and out of their stops, round corners in an arc instead of snapping, keep their
// own pace (strollers to brisk commuters, feet matched to speed), and while stopped they do something: check a phone,
// make a call, look around, wait, chat. Far walkers update their animation less often.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { makePerson, clipPack, Motion, type Person3D } from './people3d';
import { RB_OUTFITS } from '../../config/rboutfits';
import { gfxLevel } from './gfx';

/** A soft contact shadow under each pedestrian, so people stand on the pavement instead of floating (they cast no real shadow). */
let blobGeo: THREE.PlaneGeometry | null = null, blobMat: THREE.MeshBasicMaterial | null = null;
export function contactShadow(r = 0.42): THREE.Mesh {
  if (!blobMat) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    blobMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  }
  const m = new THREE.Mesh(blobGeo!, blobMat); m.scale.set(r * 2, 1, r * 2); m.position.y = 0.025; m.renderOrder = 1; m.name = 'contactShadow'; return m;
}

export interface Ped {
  o: THREE.Object3D; mo: Motion; g: string;
  x0: number; z0: number; B: number; t: number; dir: number; v: number; pace: number; pause: number; on: boolean;
  face: number; act: string; bumped?: number; talk?: boolean;
  /** a jogger: runs the loop and never stops to check a phone */ jog?: boolean;
  // older callers poke these: keep them harmless
  walk: { weight: number }; idle: { weight: number }; mix: { clipAction: () => any };
}
const HEADS = {
  m: ['Business_Male_01', 'Business_Male_02', 'Business_Male_03', 'Business_Male_04', 'Business_Male_05', 'Business_Male_06', 'Business_Male_07', 'Male_Adult_01', 'Male_Adult_03',
    'Male_Adult_04', 'Male_Adult_05', 'Male_Adult_07', 'Male_Adult_08', 'Male_Adult_09', 'Male_Adult_11', 'Male_Adult_12', 'Male_Adult_13', 'Male_Adult_14', 'Male_Adult_16', 'Male_Adult_17', 'Male_Adult_18', 'Male_Adult_20'],
  f: ['Business_Female_01', 'Business_Female_02', 'Business_Female_03', 'Business_Female_04', 'Female_Adult_01', 'Female_Adult_02', 'Female_Adult_03', 'Female_Adult_04', 'Female_Adult_05',
    'Female_Adult_07', 'Female_Adult_08', 'Female_Adult_09', 'Female_Adult_11', 'Female_Adult_12', 'Female_Adult_13', 'Female_Adult_14', 'Female_Adult_15', 'Female_Adult_17'],
};
const STOPS = ['Text', 'Phone', 'Look', 'Wait', 'Idle', 'Text', 'Talk2', 'Idle2', 'Drink', 'Listen'];

/** Build n pedestrians from a handful of people (each a head on a body, some in a different outfit). */
export async function loadCrowd(base: string, scene: THREE.Scene, blocks: { i: number; j: number }[], grid: { road: number; pitch: number; block: number }, n: number, kinds = gfxLevel() === 'low' ? 16 : gfxLevel() === 'high' ? 36 : 28, seed = 777): Promise<Ped[]> {
  let r = seed; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const picks: [string, string, string][] = [];
  for (let k = 0; k < kinds; k++) {
    const g = k % 2 ? 'f' : 'm', hs = HEADS[g as 'm' | 'f'], head = hs[Math.floor(rnd() * hs.length)];
    // most wear their own clothes; some are in another outfit (DC is a suit town)
    let body = head;
    if (rnd() < 0.35) { const os = Object.values(RB_OUTFITS).filter(o => o.g === g); body = os[Math.floor(rnd() * os.length)].donor; }
    if (!picks.some(p => p[0] === head)) picks.push([head, body, g]);
  }
  const protos: Person3D[] = [];
  await Promise.all(picks.map(async ([h, b]) => { try { protos.push(await makePerson(base, h, b, { shadow: false })); } catch (e) { console.warn('ped failed', h, b, e); } }));
  if (!protos.length || !blocks.length) return [];
  const packs: Record<string, any> = {};
  for (const g of ['m', 'f']) { try { packs[g] = await clipPack(base, g); } catch (e) { console.warn('clip pack failed', g, e); } }
  const out: Ped[] = [];
  for (let k = 0; k < n; k++) {
    const P = protos[k % protos.length], pack = packs[P.g]; if (!pack) continue;
    const o = SkeletonUtils.clone(P.o) as THREE.Object3D; o.name = P.o.name; o.add(contactShadow()); scene.add(o);
    const ht = (P.g === 'f' ? 0.95 : 0.97) + rnd() * 0.07; o.scale.setScalar(ht);
    const mo = new Motion(o, pack, ht, rnd());
    const b = blocks[Math.floor(rnd() * blocks.length)];
    const jog = rnd() < 0.09, pace = jog ? 2.7 + rnd() * 0.7 : 0.95 + rnd() * 0.55;   // strollers to brisk commuters, and the odd jogger
    out.push({ o, mo, g: P.g, x0: grid.road + b.i * grid.pitch + 1.6, z0: grid.road + b.j * grid.pitch + 1.6, B: grid.block - 3.2, t: rnd() * 4 * (grid.block - 3.2), dir: rnd() < 0.5 ? 1 : -1,
      v: pace, pace, jog, pause: 0, on: true, face: 0, act: 'Idle', walk: { weight: 1 }, idle: { weight: 0 }, mix: { clipAction: () => ({ play() {}, weight: 0 }) } });
  }
  return out;
}

/** Position on the loop round a block (perimeter parameter in metres), with corners rounded off (radius 1.2 m). */
export function loopAt(p: { x0: number; z0: number; B: number; t: number; dir: number }) {
  const B = p.B, L = B * 4, d = ((p.t % L) + L) % L, side = Math.floor(d / B), f = d - side * B, R = 1.2;
  const pt = (s: number, u: number): [number, number] => [[u, 0], [B, u], [B - u, B], [0, B - u]][s] as [number, number];
  let [x, z] = pt(side, f);
  // near a corner: blend along a quarter circle between this side and the next/previous
  if (f > B - R) { const a = (f - (B - R)) / (2 * R), [x1, z1] = pt(side, B - R), [x2, z2] = pt((side + 1) % 4, R), [cx, cz] = pt(side, B); x = (1 - a) * (1 - a) * x1 + 2 * (1 - a) * a * cx + a * a * x2; z = (1 - a) * (1 - a) * z1 + 2 * (1 - a) * a * cz + a * a * z2; }
  else if (f < R) { const a = 0.5 + f / (2 * R), ps = (side + 3) % 4, [x1, z1] = pt(ps, B - R), [x2, z2] = pt(side, R), [cx, cz] = pt(side, 0); x = (1 - a) * (1 - a) * x1 + 2 * (1 - a) * a * cx + a * a * x2; z = (1 - a) * (1 - a) * z1 + 2 * (1 - a) * a * cz + a * a * z2; }
  return { x: p.x0 + x, z: p.z0 + z };
}

/**
 * One frame for every pedestrian. focus: where the player is (walkers recycle onto blocks near it); cam: the camera
 * (animation level of detail); dens: share of people out at this hour.
 */
export function stepCrowd(peds: Ped[], dt: number, focus: { x: number; z: number }, cam: THREE.Vector3, dens: number, blocks: { i: number; j: number }[], grid: { road: number; pitch: number; block: number }) {
  const N = peds.length;
  peds.forEach((p, k) => {
    const want = k < N * dens;
    if (want && (Math.abs(p.x0 - focus.x) > 200 || Math.abs(p.z0 - focus.z) > 200)) {
      const ci = Math.floor((focus.x - grid.road) / grid.pitch), cj = Math.floor((focus.z - grid.road) / grid.pitch);
      const opts = blocks.filter(b => Math.abs(b.i - ci) <= 2 && Math.abs(b.j - cj) <= 2);
      if (opts.length) { const b = opts[Math.floor(Math.random() * opts.length)]; p.x0 = grid.road + b.i * grid.pitch + 1.6; p.z0 = grid.road + b.j * grid.pitch + 1.6; p.t = Math.random() * p.B * 4; }
    }
    const near = want && Math.abs(p.x0 - focus.x) < 200 && Math.abs(p.z0 - focus.z) < 200;
    if (near !== p.on) { p.on = near; p.o.visible = near; }
    if (!near) { p.t += p.dir * p.pace * dt; return; }
    // stop now and then for something to do; ease in and out of the stop
    if (p.pause > 0) {
      p.pause -= dt; p.v = Math.max(0, p.v - 2.2 * dt);
      if (p.pause <= 0) { p.mo.stance('Idle'); p.talk = false; }
    } else {
      p.v = Math.min(p.pace, p.v + 1.2 * dt);
      if (!p.jog && Math.random() < dt * 0.02) { p.pause = 3 + Math.random() * 6; p.act = STOPS[Math.floor(Math.random() * STOPS.length)]; p.mo.stance(p.act); }
    }
    const before = loopAt(p);
    p.t += p.dir * p.v * dt;
    const q = loopAt(p), dx = q.x - before.x, dz = q.z - before.z, m = Math.hypot(dx, dz);
    const f0 = p.face;
    if (m > 1e-4) { const tf = Math.atan2(dx, dz); let d = tf - p.face; d = Math.atan2(Math.sin(d), Math.cos(d)); p.face += d * Math.min(1, dt * 7); }
    p.o.position.set(q.x, 0.2, q.z); p.o.rotation.y = p.face;
    const cd = Math.hypot(q.x - cam.x, q.z - cam.z), lod = cd < 28 ? 0 : cd < 70 ? 1 : 2;
    p.mo.update(dt, m / Math.max(dt, 1e-4), (p.face - f0) / Math.max(dt, 1e-4), lod);
  });
}

/**
 * People at the sidewalk café tables: a small pool seated at the tables nearest the player while cafés are open
 * (7 AM to 10 PM, dry weather). Each table seats nobody, one or two, decided per table and per hour so it changes
 * through the day but doesn't flicker. Seated people face the table and get the seated loop.
 */
export interface Cafe { x: number; y: number; z: number; yaw: number }
const SIT_BACK = 0.2;
export class Patrons {
  seat = new Map<Ped, string>(); t = 0;
  constructor(public pool: Ped[]) { for (const p of pool) { p.o.visible = false; p.on = false; p.mo.sit('SitTable'); } }
  step(dt: number, cafes: Cafe[], focus: { x: number; z: number }, cam: THREE.Vector3, hour: number, wet: number, warm = 1) {
    this.t -= dt;
    if (this.t <= 0) {
      this.t = 1;
      const open = hour >= 7 && hour < 22 && wet < 0.3, busy = hour >= 11.5 && hour < 14 ? 1 : hour >= 17 && hour < 20 ? 0.85 : 0.55;
      const busyW = busy * warm;
      const want: { key: string; x: number; z: number; y: number; face: number }[] = [];
      if (open) {
        const near = cafes.map((c, i) => ({ c, i, d: Math.hypot(c.x - focus.x, c.z - focus.z) })).filter(o => o.d < 60).sort((a, b) => a.d - b.d);
        for (const { c, i } of near) {
          const h = Math.abs(Math.sin(i * 12.9898 + Math.floor(hour) * 78.233) * 43758.5453) % 1, n = h < 1 - busyW ? 0 : h < 1 - busyW * 0.45 ? 1 : 2;
          for (const sg of [1, -1].slice(0, n)) {
            const cx = c.x + Math.sin(c.yaw) * 0.52 * sg, cz = c.z + Math.cos(c.yaw) * 0.52 * sg, face = Math.atan2(-Math.sin(c.yaw) * sg, -Math.cos(c.yaw) * sg);
            want.push({ key: i + ':' + sg, x: cx - Math.sin(face) * SIT_BACK, z: cz - Math.cos(face) * SIT_BACK, y: c.y, face });
          }
          if (want.length >= this.pool.length) break;
        }
      }
      const keys = new Set(want.map(w => w.key));
      for (const [p, k] of this.seat) if (!keys.has(k)) { this.seat.delete(p); p.o.visible = false; p.on = false; }
      const taken = new Set(this.seat.values());
      for (const w of want) {
        if (taken.has(w.key)) continue;
        const p = this.pool.find(q => !this.seat.has(q)); if (!p) break;
        this.seat.set(p, w.key); p.o.position.set(w.x, w.y, w.z); p.o.rotation.y = p.face = w.face; p.o.visible = p.on = true;
      }
    }
    for (const p of this.seat.keys()) {
      const d = Math.hypot(p.o.position.x - cam.x, p.o.position.z - cam.z);
      p.mo.update(dt, 0, 0, d < 28 ? 0 : d < 70 ? 1 : 2);
    }
  }
}
