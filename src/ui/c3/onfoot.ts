// On foot in the 3D city: get out of the car anywhere (F), walk or run as your own Rocketbox avatar with an
// over-the-shoulder camera, and get back in (F by the car). The car stays parked with its hazards blinking and
// blocks you like any other obstacle. City3D owns the scene and calls camera() from render(); city.ts drives
// update() from the frame loop and decides what the keys mean.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { City3D } from '../city3d';

// avatars exported to assets/people3d (art/rb3d.py); anything else falls back to a business avatar of the same gender
export const AVATARS_3D = ['Business_Female_01', 'Business_Female_02', 'Business_Female_03', 'Business_Female_04', 'Business_Male_01', 'Business_Male_02', 'Business_Male_03',
  'Business_Male_04', 'Business_Male_05', 'Business_Male_06', 'Business_Male_07', 'Female_Adult_02', 'Female_Adult_05', 'Female_Adult_09', 'Male_Adult_03', 'Male_Adult_08', 'Male_Adult_12'];
export const WALK = 1.6, RUN = 5.0;   // metres per second
const RADIUS = 0.33, HEIGHT = 1.72;

async function loadPacked(url: string): Promise<any> {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const j = await r.json(), bin = atob(j.glb), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new GLTFLoader().parseAsync(u8.buffer, '');
}
const clipCache = new Map<string, Promise<THREE.AnimationClip[]>>();
/** The Run and Talk clips for a gender ('m' | 'f'), shared by every avatar of that gender. */
export function extraClips(base: string, g: string) {
  let p = clipCache.get(g);
  if (!p) { p = loadPacked(base + 'rb_clips_' + g + '.json').then(x => x.animations as THREE.AnimationClip[]).catch(e => { console.warn('clip pack failed', e); return []; }); clipCache.set(g, p); }
  return p;
}
/**
 * Retarget a clip from the clip pack onto an avatar: every Rocketbox rig shares the Bip01 bone names, so keep the
 * rotations, drop scale and per-bone offsets (proportions differ), and shift the hips so the feet stay on the ground.
 */
export function retarget(clip: THREE.AnimationClip, root: THREE.Object3D) {
  const tracks: THREE.KeyframeTrack[] = [];
  for (const t of clip.tracks) {
    const [node, prop] = t.name.split('.');
    if (prop === 'quaternion') { tracks.push(t); continue; }
    if (prop !== 'position' || !/Pelvis$/.test(node)) continue;
    const bone = root.getObjectByName(node); if (!bone) continue;
    const v = t.values.slice(), dx = bone.position.x - v[0], dy = bone.position.y - v[1], dz = bone.position.z - v[2];
    for (let i = 0; i < v.length; i += 3) { v[i] += dx; v[i + 1] += dy; v[i + 2] += dz; }
    tracks.push(new THREE.VectorKeyframeTrack(t.name, Array.from(t.times), Array.from(v)));
  }
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}
/** 'm' or 'f' from a Rocketbox avatar's mesh name (m016_hipoly..., f020_hipoly...). */
export function genderOf(o: THREE.Object3D) { let g = 'm'; o.traverse((m: any) => { if (m.isSkinnedMesh && /^f\d/.test(m.name)) g = 'f'; }); return g; }

type Act = THREE.AnimationAction;
export class OnFoot {
  c3: City3D; active = false;
  o: THREE.Object3D | null = null; mix: THREE.AnimationMixer | null = null;
  acts: { idle?: Act; walk?: Act; run?: Act; talk?: Act } = {};
  avatar = ''; loading: Promise<void> | null = null;
  x = 0; z = 0; y = 0; face = 0; speed = 0; walked = 0;
  yaw = 0; pitch = 0.32; dist = 4.4; dragT = 0; camInit = false; camP = new THREE.Vector3(); camL = new THREE.Vector3();
  talking = 0;                        // seconds left of a scripted conversation (street events): stand still and gesture
  parked: { x: number; z: number; h: number; hl: number; hw: number } | null = null;
  hazards: THREE.Group | null = null; hazMat: THREE.MeshStandardMaterial | null = null; hazT = 0;
  constructor(c3: City3D) { this.c3 = c3; }

  // ---------- avatar ----------
  /** Load the player's avatar (Rocketbox id like 'Business_Male_03') once; later calls reuse it. */
  load(id: string, g: string) {
    if (!AVATARS_3D.includes(id)) { const pool = AVATARS_3D.filter(a => a.startsWith('Business_' + (g === 'f' ? 'Female' : 'Male'))); id = pool[Math.abs(hashS(id)) % pool.length]; }
    if (this.avatar === id && this.loading) return this.loading;
    this.avatar = id;
    const base = (this.c3.base || 'assets/car3d/').replace('car3d', 'people3d');
    return (this.loading = (async () => {
      const gl = await loadPacked(base + 'rb_' + id + '.json');
      const h = new THREE.Box3().setFromObject(gl.scene).getSize(new THREE.Vector3()).y, o = SkeletonUtils.clone(gl.scene); o.scale.setScalar(HEIGHT / h);
      o.traverse((m: any) => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; fixSkin(m); } });
      const mix = new THREE.AnimationMixer(o), clip = (n: string) => gl.animations.find((c: any) => c.name === n);
      const acts: any = { idle: mix.clipAction(clip('Idle') || gl.animations[0]), walk: mix.clipAction(clip('Walk') || gl.animations[0]) };
      for (const c of await extraClips(base, genderOf(o))) { if (c.name === 'Run' || c.name === 'Talk') acts[c.name.toLowerCase()] = mix.clipAction(retarget(c, o)); }
      for (const a of Object.values(acts) as Act[]) { a.play(); a.weight = 0; }
      acts.idle.weight = 1;
      if (this.o) this.c3.scene.remove(this.o);
      this.o = o; this.mix = mix; this.acts = acts; o.visible = this.active; this.c3.scene.add(o);
      if (this.active) this.place();
    })().catch(e => { console.warn('player avatar failed', e); this.loading = null; }));
  }

  // ---------- getting out and back in ----------
  /** Step out of the car on the driver's side (or the other side if that is blocked), or start at (atX, atZ) with the car parked. */
  exit(atX?: number, atZ?: number) {
    const c3 = this.c3, s = c3.st;
    this.parkCar();
    const fx = Math.cos(s.h), fz = Math.sin(s.h), lx = fz, lz = -fx;   // the driver's left, for a car facing +x at heading h
    const side = this.parked!.hw + 0.6, end = this.parked!.hl + 0.7;
    // driver's door, passenger door, behind the car, in front of it
    const tries = [[lx * side, lz * side], [-lx * side, -lz * side], [-fx * end, -fz * end], [fx * end, fz * end]];
    let spot = [s.x + tries[0][0], s.z + tries[0][1]];
    for (const [ax, az] of tries) if (this.free(s.x + ax, s.z + az)) { spot = [s.x + ax, s.z + az]; break; }
    if (atX != null && atZ != null) {
      // come out of a door: the nearest free spot to it (it may be where the car is parked)
      spot = [atX, atZ];
      outer: for (let r = 0; r <= 8; r += 0.75) for (let a = 0; a < 16; a++) { const px = atX + Math.cos(a / 16 * 6.283) * r, pz = atZ + Math.sin(a / 16 * 6.283) * r; if (this.free(px, pz) && this.carDist(px, pz) > 0.6) { spot = [px, pz]; break outer; } if (!r) break; }
    }
    this.x = spot[0]; this.z = spot[1]; this.y = this.ground(this.x, this.z, 0) ?? 0;
    this.face = Math.atan2(spot[0] - s.x, spot[1] - s.z) || 0; this.speed = 0;
    this.yaw = s.h; this.pitch = 0.3; this.camInit = false; this.active = true; this.talking = 0;
    s.vx = s.vz = 0; s.speed = 0; s.steer = 0;
    if (this.o) { this.o.visible = true; this.place(); }
  }
  /** Is the parked car within reach of the door? */
  nearCar(r = 3.2) { const p = this.parked; if (!p) return false; return this.carDist(this.x, this.z) < r; }
  enter() {
    this.active = false; this.talking = 0; if (this.o) this.o.visible = false;
    this.unparkCar();
    // let the chase camera glide back from where the walking camera was
    this.c3.camPos.copy(this.c3.cam.position);
  }
  parkCar() {
    const c3 = this.c3, s = c3.st; let hl = 2.4, hw = 0.95;
    if (c3.car) {
      const o = c3.car, r = o.rotation.y, p = o.position.clone(); o.rotation.y = 0; o.position.set(0, 0, 0); o.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(o); o.rotation.y = r; o.position.copy(p); o.updateMatrixWorld(true);
      if (isFinite(b.min.x)) { hl = Math.max(1.5, (b.max.x - b.min.x) / 2); hw = Math.max(0.7, (b.max.z - b.min.z) / 2); }
    }
    this.parked = { x: s.x, z: s.z, h: s.h, hl, hw };
    // hazard lights: four amber lamps at the corners, blinking about 1.5 times a second
    if (!this.hazards) {
      this.hazMat = new THREE.MeshStandardMaterial({ color: '#ffb020', emissive: '#ff9a00', emissiveIntensity: 0 });
      const g = new THREE.Group(), geo = new THREE.SphereGeometry(0.06, 10, 8).scale(1, 0.7, 1.4);
      for (let k = 0; k < 4; k++) g.add(new THREE.Mesh(geo, this.hazMat));
      this.hazards = g; c3.scene.add(g);
    }
    const g = this.hazards; g.visible = true; g.position.set(s.x, 0, s.z); g.rotation.y = -s.h;
    [[hl - 0.12, hw - 0.12], [hl - 0.12, -hw + 0.12], [-hl + 0.1, hw - 0.12], [-hl + 0.1, -hw + 0.12]].forEach(([a, b], k) => g.children[k].position.set(a, 0.78, b));
  }
  unparkCar() { this.parked = null; if (this.hazards) this.hazards.visible = false; }

  // ---------- movement ----------
  /** Height of the ground a person can stand on at (x, z), or null where they cannot be. */
  ground(x: number, z: number, yHint: number): number | null {
    const net = (this.c3 as any).net;
    if (net && typeof net.walkableAt === 'function') { const w = net.walkableAt(x, z, yHint); return w ? w.y : null; }
    const Gd = this.c3.map.grid, W = 18 + Gd.cols * Gd.pitch, H = 18 + Gd.rows * Gd.pitch;
    if (x < 1 || z < 1 || x > W - 1 || z > H - 1) return null;
    if (this.c3.inRiver(x, z)) return null;
    // the old grid: roads at 0, block plates (sidewalks, plazas) are 18 cm curbs, park lawns sit a little higher
    const i = Math.floor((x - Gd.road) / Gd.pitch), j = Math.floor((z - Gd.road) / Gd.pitch), u = x - Gd.road - i * Gd.pitch, v = z - Gd.road - j * Gd.pitch;
    if (u < 0 || v < 0 || u > Gd.block || v > Gd.block) {
      const inMega = this.c3.map.megas.some(m => x > Gd.road + m.i0 * Gd.pitch && x < m.i1 * Gd.pitch + Gd.pitch && z > Gd.road + m.j0 * Gd.pitch && z < m.j1 * Gd.pitch + Gd.pitch);
      return inMega ? 0.18 : 0;
    }
    const b = this.c3.map.blocks.find(q => q.i === i && q.j === j);
    if (!b) return 0.18;
    if (b.kind === 'water') return null;
    if (b.kind === 'park' && u > 3 && v > 3 && u < Gd.block - 3 && v < Gd.block - 3) return 0.33;
    return 0.18;
  }
  carDist(x: number, z: number) {
    const p = this.parked; if (!p) return 1e9;
    const fx = Math.cos(p.h), fz = Math.sin(p.h), rx = x - p.x, rz = z - p.z;
    const a = Math.abs(rx * fx + rz * fz) - p.hl, b = Math.abs(-rx * fz + rz * fx) - p.hw;
    return Math.hypot(Math.max(0, a), Math.max(0, b)) + Math.min(0, Math.max(a, b));
  }
  free(x: number, z: number) {
    if (this.ground(x, z, this.y) == null) return false;
    for (const c of this.c3.colliders) if (x > c.x0 - RADIUS && x < c.x1 + RADIUS && z > c.z0 - RADIUS && z < c.z1 + RADIUS) return false;
    if (this.carDist(x, z) < RADIUS) return false;
    return true;
  }
  /**
   * One frame of walking. keys are as the player sees them: up/down/left/right relative to the camera, run held.
   * Returns metres covered.
   */
  update(dt: number, k: { up: boolean; down: boolean; left: boolean; right: boolean; run: boolean; turnL?: boolean; turnR?: boolean }) {
    if (!this.active) return 0;
    if (k.turnL) this.yaw -= 1.9 * dt; if (k.turnR) this.yaw += 1.9 * dt;
    let ix = (k.right ? 1 : 0) - (k.left ? 1 : 0), iz = (k.up ? 1 : 0) - (k.down ? 1 : 0);
    if (this.talking > 0) { this.talking -= dt; ix = iz = 0; }
    const fx = Math.cos(this.yaw), fz = Math.sin(this.yaw), rx = -fz, rz = fx;
    let mx = fx * iz + rx * ix, mz = fz * iz + rz * ix; const ml = Math.hypot(mx, mz);
    const want = ml > 0 ? (k.run ? RUN : WALK) : 0;
    // ease into and out of a walk; a run takes a moment to build
    this.speed += (want - this.speed) * Math.min(1, dt * (want > this.speed ? 5 : 8));
    if (this.speed < 0.02 && !want) this.speed = 0;
    if (ml > 0) { mx /= ml; mz /= ml; const tf = Math.atan2(mx, mz); let d = tf - this.face; d = Math.atan2(Math.sin(d), Math.cos(d)); this.face += d * Math.min(1, dt * 10); }
    const dirx = Math.sin(this.face), dirz = Math.cos(this.face);
    const step = this.speed * dt, x0 = this.x, z0 = this.z;
    if (step > 0) {
      let nx = this.x + dirx * step, nz = this.z + dirz * step;
      // push out of buildings and trees; slide along walls instead of sticking
      for (const c of this.c3.colliders) {
        if (nx + RADIUS < c.x0 || nx - RADIUS > c.x1 || nz + RADIUS < c.z0 || nz - RADIUS > c.z1) continue;
        const pl = nx + RADIUS - c.x0, pr = c.x1 - (nx - RADIUS), pt = nz + RADIUS - c.z0, pb = c.z1 - (nz - RADIUS), m = Math.min(pl, pr, pt, pb);
        if (m === pl) nx = c.x0 - RADIUS; else if (m === pr) nx = c.x1 + RADIUS; else if (m === pt) nz = c.z0 - RADIUS; else nz = c.z1 + RADIUS;
      }
      // the parked car
      if (this.parked && this.carDist(nx, nz) < RADIUS) { if (this.carDist(nx, this.z) >= RADIUS) nz = this.z; else if (this.carDist(this.x, nz) >= RADIUS) nx = this.x; else { nx = this.x; nz = this.z; } }
      // traffic: cars shove you aside (they also stop for you)
      for (const a of this.c3.ai) { const dx = nx - a.x, dz = nz - a.z, d = Math.hypot(dx, dz); if (d < 2.2 && d > 0.01) { nx = a.x + dx / d * 2.2; nz = a.z + dz / d * 2.2; } }
      // walkable ground: try the full step, then each axis alone
      let gy = this.ground(nx, nz, this.y);
      if (gy == null) { gy = this.ground(nx, this.z, this.y); if (gy != null) nz = this.z; else { gy = this.ground(this.x, nz, this.y); if (gy != null) nx = this.x; else { nx = this.x; nz = this.z; gy = this.y; } } }
      this.x = nx; this.z = nz; this.y += (gy - this.y) * Math.min(1, dt * 12);
    } else {
      // cars still shove you while you stand
      for (const a of this.c3.ai) { const dx = this.x - a.x, dz = this.z - a.z, d = Math.hypot(dx, dz); if (d < 2.2 && d > 0.01) { this.x = a.x + dx / d * 2.2; this.z = a.z + dz / d * 2.2; } }
    }
    const moved = Math.hypot(this.x - x0, this.z - z0); this.walked += moved;
    this.animate(dt, moved / Math.max(dt, 1e-4));
    this.place();
    // hazards blink
    if (this.hazards && this.hazards.visible && this.hazMat) { this.hazT += dt; const on = (this.hazT * 1.5) % 1 < 0.5; this.hazMat.emissiveIntensity = on ? 4 : 0; this.hazMat.color.set(on ? '#ffd27a' : '#7a4a10'); }
    return moved;
  }
  /** Blend idle, walk and run by actual ground speed, and play the clips at a rate that keeps the feet planted. */
  animate(dt: number, v: number) {
    const A = this.acts; if (!this.mix || !A.idle || !A.walk) return;
    const talk = this.talking > 0 && A.talk ? 1 : 0;
    const moveW = Math.min(1, v / 0.9) * (1 - talk), runW = A.run ? Math.max(0, Math.min(1, (v - WALK - 0.3) / (RUN - WALK - 0.8))) : 0;
    const set = (a: Act | undefined, w: number) => { if (a) a.weight += (w - a.weight) * Math.min(1, dt * 8); };
    set(A.idle, (1 - moveW) * (1 - talk)); set(A.walk, moveW * (1 - runW)); set(A.run, moveW * runW); set(A.talk, talk);
    A.walk.timeScale = Math.max(0.5, v / 1.3); if (A.run) A.run.timeScale = Math.max(0.6, v / 3.9);
    this.mix.update(dt);
  }
  place() { if (!this.o) return; this.o.position.set(this.x, this.y + 0.02, this.z); this.o.rotation.y = this.face; }
  /** Turn to face a point (a street event's speaker). */
  faceTo(x: number, z: number) { this.face = Math.atan2(x - this.x, z - this.z); this.place(); }

  // ---------- camera ----------
  /** Over-the-shoulder camera; mouse drag or Q / R orbit it. Called from City3D.render() after the car camera. */
  camera(dt: number) {
    const c = this.c3.cam, head = new THREE.Vector3(this.x, this.y + 1.55, this.z);
    const fx = Math.cos(this.yaw), fz = Math.sin(this.yaw), rx = -fz, rz = fx;
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    let d = this.dist;
    // pull in so walls never come between you and the camera (only big colliders count; trees are fine)
    for (let t = 0.8; t <= this.dist; t += 0.4) {
      const px = head.x - fx * cp * t + rx * 0.55, pz = head.z - fz * cp * t + rz * 0.55;
      if (this.c3.colliders.some(c => c.x1 - c.x0 > 3 && px > c.x0 - 0.3 && px < c.x1 + 0.3 && pz > c.z0 - 0.3 && pz < c.z1 + 0.3)) { d = Math.max(0.8, t - 0.4); break; }
    }
    const want = new THREE.Vector3(head.x - fx * cp * d + rx * 0.55, head.y + sp * d, head.z - fz * cp * d + rz * 0.55);
    want.y = Math.max(want.y, this.y + 0.4);
    const look = new THREE.Vector3(head.x + fx * 4 + rx * 0.3, head.y - 0.15, head.z + fz * 4 + rz * 0.3);
    if (!this.camInit) { this.camP.copy(c.position); this.camL.copy(look); this.camInit = true; }
    const k = 1 - Math.exp(-dt * 9); this.camP.lerp(want, k); this.camL.lerp(look, k);
    c.position.copy(this.camP); c.lookAt(this.camL);
    // the sun's shadow box follows you, not the parked car
    const az = (this.c3 as any).sunAz || 0; this.c3.sun.position.set(this.x + Math.cos(az) * 120, 160, this.z + 90 + Math.sin(az) * 60); this.c3.sun.target.position.set(this.x, 0, this.z);
  }
  orbit(dx: number, dy: number) { this.yaw += dx * 0.006; this.pitch = Math.max(-0.15, Math.min(1.1, this.pitch + dy * 0.004)); this.dragT = 1.5; }
}
/** Rocketbox materials come out of the FBX exporter fully metallic, which renders as a black silhouette: make them skin and cloth. */
export function fixSkin(m: any) { for (const mt of [].concat(m.material)) { const x: any = mt; if (x && x.metalness !== undefined) { x.metalness = 0; x.roughness = Math.max(0.6, x.roughness || 0.8); if (x.specularIntensity !== undefined) x.specularIntensity = 0.3; x.needsUpdate = true; } } }
function hashS(s: string) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }
