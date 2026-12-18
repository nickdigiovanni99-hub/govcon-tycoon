import { clearTreesFor, restoreTrees } from './treehide';
// On foot in the 3D city: get out of the car anywhere (F), walk or run as your own Rocketbox avatar (in the outfit
// you chose in the wardrobe) with an over-the-shoulder camera, and get back in (F or E by the car).
// Getting in and out is acted out: you walk round to the driver's door, it swings open, you sit down into the seat
// and swing your legs in, the door shuts; getting out plays it backwards. While you drive you stay visible in the
// driver's seat. The parked car blinks its hazards and blocks you like any other obstacle.
// City3D owns the scene and calls frame() from render(); city.ts drives update() from the frame loop.
import * as THREE from 'three';
import type { City3D } from '../city3d';
import { makePerson, clipPack, Motion, peopleBase, retarget as retargetClip, fixSkin as fixSkinMat, type Person3D } from './people3d';
import { rbBody } from '../../config/rboutfits';

export const WALK = 1.45, RUN = 4.3;   // metres per second
const RADIUS = 0.33;
// kept for older callers
export { fixSkinMat as fixSkin, retargetClip as retarget };
export function extraClips(base: string, g: string) { return clipPack(base.replace('people3d', 'car3d'), g).then(p => [...p.clips.values()]).catch(() => [] as THREE.AnimationClip[]); }
/** 'm' or 'f' from a Rocketbox avatar's mesh name (m016_hipoly..., f020_hipoly...). */
export function genderOf(o: THREE.Object3D) { let g = 'm'; o.traverse((m: any) => { if (m.isSkinnedMesh && /^f\d/.test(m.name)) g = 'f'; }); if ((o as any).userData?.g) g = (o as any).userData.g; return g; }

type Door = { pivot: THREE.Object3D; ang: number; car: THREE.Object3D; side: number; x0: number; x1: number; seat: THREE.Vector3; hw: number; hl: number; roof?: number };
type Step = { kind: 'walk'; to: [number, number]; run?: boolean } | { kind: 'turn'; face: number; dur: number } | { kind: 'door'; open: boolean; dur: number }
  | { kind: 'sitIn'; dur: number } | { kind: 'standOut'; dur: number } | { kind: 'swing'; inward: boolean; dur: number } | { kind: 'wait'; dur: number };

export class OnFoot {
  c3: City3D; active = false;
  o: THREE.Object3D | null = null; mo: Motion | null = null; person: Person3D | null = null;
  avatar = ''; loading: Promise<void> | null = null;
  x = 0; z = 0; y = 0; face = 0; speed = 0; walked = 0; lastFace = 0;
  yaw = 0; pitch = 0.32; dist = 4.4; dragT = 0; camInit = false; camP = new THREE.Vector3(); camL = new THREE.Vector3();
  talking = 0;                        // seconds left of a scripted conversation (street events): stand still and gesture
  parked: { x: number; z: number; h: number; hl: number; hw: number } | null = null;
  hazards: THREE.Group | null = null; hazMat: THREE.MeshStandardMaterial | null = null; hazT = 0;
  // getting in and out
  seated = false;                     // in the driver's seat (driving, or about to)
  seq: Step[] = []; st0 = 0; stT = 0; seqDone: (() => void) | null = null; seqFrom = new THREE.Vector3(); seqFace0 = 0;
  door: Door | null = null; doorCar: THREE.Object3D | null = null;
  constructor(c3: City3D) { this.c3 = c3; }
  get busy() { return this.seq.length > 0; }

  // ---------- avatar ----------
  /** Load the player: Rocketbox avatar id (their head), gender, and the outfit they wear ('own' or an RB_OUTFITS id). */
  load(id: string, g: string, outfit?: string | null, ht = 1) {
    ht = Math.max(0.9, Math.min(1.1, ht || 1));
    const body = rbBody(id, outfit || null), key = id + '/' + body + '/' + ht;
    if (this.avatar === key && this.loading) return this.loading;
    this.avatar = key;
    const base = this.c3.base || 'assets/car3d/';
    return (this.loading = (async () => {
      const [p, pack] = await Promise.all([makePerson(base, id, body), clipPack(base, g)]);
      if (this.avatar !== key) return;
      const o = p.o; o.userData.g = p.g;
      o.scale.setScalar(ht); // the founder's height from the creator
      const mo = new Motion(o, pack, ht, 0.3); mo.variants = true;
      const old = this.o;
      if (old) old.removeFromParent();
      this.o = o; this.mo = mo; this.person = p;
      o.visible = this.active || this.seated;
      if (this.seated) this.sitInCar(); else { this.c3.scene.add(o); if (this.active) this.place(); }
    })().catch(e => { console.warn('player avatar failed', e); this.loading = null; }));
  }

  // ---------- getting out and back in ----------
  /**
   * Out of the car. With (atX, atZ): you come out of a door there (the car stays parked where it is). Otherwise you
   * climb out of the driver's door: the door opens, you swing your legs out and stand up, the door shuts.
   */
  exit(atX?: number, atZ?: number) {
    const c3 = this.c3, s = c3.st;
    this.parkCar();
    const fx = Math.cos(s.h), fz = Math.sin(s.h), lx = fz, lz = -fx;   // the driver's left, for a car facing +x at heading h
    const side = this.parked!.hw + 0.6, end = this.parked!.hl + 0.7;
    const tries = [[lx * side, lz * side], [-lx * side, -lz * side], [-fx * end, -fz * end], [fx * end, fz * end]];
    let spot = [s.x + tries[0][0], s.z + tries[0][1]];
    for (const [ax, az] of tries) if (this.free(s.x + ax, s.z + az)) { spot = [s.x + ax, s.z + az]; break; }
    const walkOut = atX != null && atZ != null;
    if (walkOut) {
      spot = [atX!, atZ!];
      outer: for (let r = 0; r <= 8; r += 0.75) for (let a = 0; a < 16; a++) { const px = atX! + Math.cos(a / 16 * 6.283) * r, pz = atZ! + Math.sin(a / 16 * 6.283) * r; if (this.free(px, pz) && this.carDist(px, pz) > 0.6) { spot = [px, pz]; break outer; } if (!r) break; }
    }
    this.x = spot[0]; this.z = spot[1]; this.y = this.ground(this.x, this.z, 0) ?? 0;
    this.face = walkOut ? Math.atan2(spot[0] - s.x, spot[1] - s.z) || 0 : Math.atan2(lx, lz); this.speed = 0;
    this.yaw = s.h; this.pitch = 0.3; this.camInit = false; this.active = true; this.talking = 0;
    s.vx = s.vz = 0; s.speed = 0; s.steer = 0;
    this.seq = []; this.seqDone = null;
    if (!walkOut && this.o && this.mo) { this.climbOut(); return; }
    this.seated = false;
    if (this.o) { this.unseat(); this.o.visible = true; this.place(); }
    if (this.mo) { this.mo.cancel(); this.mo.sit(null); }
  }
  /** Is the parked car within reach of the door? */
  nearCar(r = 3.2) { const p = this.parked; if (!p) return false; return this.carDist(this.x, this.z) < r; }
  /** Back into the car. animated: walk to the driver's door and climb in first; done() runs once you are in. */
  enter(done?: () => void, animated = false) {
    if (animated && this.o && this.mo && this.parked && this.c3.car) { this.climbIn(done); return; }
    this.finishEnter(); done && done();
  }
  private finishEnter() {
    this.active = false; this.talking = 0; this.seq = [];
    this.unparkCar();
    this.closeDoor();
    restoreTrees(); if (this.fill) this.fill.intensity = 0;
    // let the chase camera glide back from where the walking camera was
    this.c3.camPos.copy(this.c3.cam.position);
    this.seated = !!this.o; if (this.o) this.sitInCar();
  }
  parkCar() {
    const c3 = this.c3, s = c3.st; let hl = 2.4, hw = 0.95;
    if (c3.car) {
      const o = c3.car, r = o.rotation.y, p = o.position.clone(); o.rotation.y = 0; o.position.set(0, 0, 0); o.updateMatrixWorld(true);
      const kids = this.o && this.o.parent === o ? (o.remove(this.o), true) : false;
      const b = new THREE.Box3().setFromObject(o); if (kids && this.o) o.add(this.o);
      o.rotation.y = r; o.position.copy(p); o.updateMatrixWorld(true);
      if (isFinite(b.min.x)) { hl = Math.max(1.5, (b.max.x - b.min.x) / 2); hw = Math.max(0.7, Math.min(1.15, (b.max.z - b.min.z) / 2)); }
      const info = o.userData.car; if (info && info.len) { hl = info.len / 2; hw = Math.min(1.15, (info.wid || 1.9) / 2); }
    }
    this.parked = { x: s.x, z: s.z, h: s.h, hl, hw };
    // hazard lights: four amber lamps at the corners, blinking about 1.5 times a second
    if (!this.hazards) {
      this.hazMat = new THREE.MeshStandardMaterial({ color: '#ffb020', emissive: '#ff9a00', emissiveIntensity: 0 });
      const g = new THREE.Group(), geo = new THREE.SphereGeometry(0.06, 10, 8).scale(1, 0.7, 1.4);
      for (let k = 0; k < 4; k++) g.add(new THREE.Mesh(geo, this.hazMat));
      this.hazards = g; c3.scene.add(g);
    }
    const g = this.hazards; g.visible = true; g.position.set(s.x, s.y || 0, s.z); g.rotation.y = -s.h;
    [[hl - 0.12, hw - 0.12], [hl - 0.12, -hw + 0.12], [-hl + 0.1, hw - 0.12], [-hl + 0.1, -hw + 0.12]].forEach(([a, b], k) => g.children[k].position.set(a, 0.78, b));
  }
  unparkCar() { this.parked = null; if (this.hazards) this.hazards.visible = false; }

  // ---------- the driver's door ----------
  /**
   * Cut the front door on the driver's side (-z, cars face +x) out of the player car's shell into its own mesh hinged
   * at its front edge, and find the driver's seat. Done once per car model.
   */
  prepDoor(): Door | null {
    const car = this.c3.car; if (!car) return null;
    if (this.door && this.doorCar === car) return this.door;
    const info = car.userData.car || {}; const wheels: { pos: THREE.Vector3; front: boolean }[] = info.wheels || [];
    const r0 = car.rotation.y, p0 = car.position.clone(); car.rotation.y = 0; car.position.set(0, 0, 0);
    const me = this.o && this.o.parent === car ? this.o : null; if (me) car.remove(me);
    car.updateMatrixWorld(true);
    const hw = (info.wid || 1.9) / 2, hl = (info.len || 4.8) / 2;   // (a bounding box would include the headlight pool)
    const fx = wheels.filter(w => w.front).map(w => w.pos.x), rx = wheels.filter(w => !w.front).map(w => w.pos.x), wr = info.r || 0.35;
    const xf = fx.length ? Math.max(...fx) : hl * 0.58, xr = rx.length ? Math.min(...rx) : -hl * 0.58;
    const x1 = xf - wr - 0.12, x0 = x1 - Math.min(1.2, (xf - xr) * 0.42);   // door: from behind the front arch, about 1.1 m long
    const body = (car.getObjectByName('body') || car) as THREE.Object3D;
    const inv = new THREE.Matrix4().copy(body.matrixWorld).invert();
    const pivot = new THREE.Group(); pivot.name = 'driverDoor';
    // seat: the 'seat' material's triangles on the driver's side
    const seatPts: THREE.Vector3[] = [];
    const tmp = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], n = new THREE.Vector3(), cen = new THREE.Vector3();
    let zEdge = 0, inner = 0; const roofs: number[] = [];
    const jobs: [THREE.Mesh, number[]][] = [];
    car.traverse((o: any) => {
      if (!o.isMesh || !o.geometry || o.parent === pivot) return;
      const nm = (o.material && o.material.name) || '';
      if (/^wheel_/.test(o.parent?.name || '') || /^wheel_/.test(o.name)) return;
      const g = o.geometry as THREE.BufferGeometry, pos = g.getAttribute('position'); if (!pos) return;
      const idx = g.index, tri = idx ? idx.count / 3 : pos.count / 3, mw = o.matrixWorld;
      const take: number[] = [];
      for (let t = 0; t < tri; t++) {
        for (let k = 0; k < 3; k++) { const i = idx ? idx.getX(t * 3 + k) : t * 3 + k; tmp[k].fromBufferAttribute(pos, i).applyMatrix4(mw); }
        cen.copy(tmp[0]).add(tmp[1]).add(tmp[2]).multiplyScalar(1 / 3);
        if (nm === 'seat') { if (cen.z < -0.12 && cen.x < x1 && cen.x > x0 - 0.9) seatPts.push(cen.clone()); continue; }
        if ((nm === 'paint' || nm === 'interior') && cen.x > x0 - 0.6 && cen.x < x1 && Math.abs(cen.z + 0.38) < 0.3 && cen.y > 0.9) roofs.push(cen.y);
        if (nm !== 'paint' && nm !== 'glass' && nm !== 'trim' && nm !== 'chrome' && nm !== 'alloy' && nm !== 'interior') continue;
        if (cen.x < x0 || cen.x > x1 || cen.y < 0.28 || cen.z > -hw * (nm === 'interior' ? 0.62 : 0.45)) continue;
        if (nm === 'interior') inner++;
        n.subVectors(tmp[1], tmp[0]).cross(new THREE.Vector3().subVectors(tmp[2], tmp[0])).normalize();
        if (n.y > 0.75 || n.y < -0.6) continue;   // roof and underside stay
        take.push(t); zEdge = Math.min(zEdge, cen.z);
      }
      if (take.length) jobs.push([o, take]);
    });
    const hinge = new THREE.Vector3(x1, 0, 0).applyMatrix4(inv);
    for (const [o, take] of jobs) {
      // the door's triangles move to a new mesh (in the body's frame, relative to the hinge); the shell loses them
      const g = o.geometry as THREE.BufferGeometry, pos = g.getAttribute('position'), idx = g.index;
      const set = new Set(take), m2 = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      const outP: number[] = [], outN: number[] = [], nor = g.getAttribute('normal'), uv = g.getAttribute('uv'), outU: number[] = [];
      const nm3 = new THREE.Matrix3().getNormalMatrix(m2), v = new THREE.Vector3();
      for (const t of take) for (let k = 0; k < 3; k++) {
        const i = idx ? idx.getX(t * 3 + k) : t * 3 + k;
        v.fromBufferAttribute(pos, i).applyMatrix4(m2).sub(hinge); outP.push(v.x, v.y, v.z);
        if (nor) { v.fromBufferAttribute(nor, i).applyMatrix3(nm3).normalize(); outN.push(v.x, v.y, v.z); }
        if (uv) outU.push(uv.getX(i), uv.getY(i));
      }
      const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(outP, 3));
      if (outN.length) dg.setAttribute('normal', new THREE.Float32BufferAttribute(outN, 3)); else dg.computeVertexNormals();
      if (outU.length) dg.setAttribute('uv', new THREE.Float32BufferAttribute(outU, 2));
      const dm = new THREE.Mesh(dg, o.material); dm.castShadow = true; pivot.add(dm);
      // the shell without them (a copy: other cars share the geometry)
      const ng = g.clone();
      if (idx) { const keep: number[] = []; for (let t = 0; t < idx.count / 3; t++) if (!set.has(t)) keep.push(idx.getX(t * 3), idx.getX(t * 3 + 1), idx.getX(t * 3 + 2)); ng.setIndex(keep); }
      else { const p = ng.getAttribute('position') as THREE.BufferAttribute; for (const t of take) for (let k = 1; k < 3; k++) p.setXYZ(t * 3 + k, p.getX(t * 3), p.getY(t * 3), p.getZ(t * 3)); }
      o.geometry = ng;
    }
    // the inside of the door: a dark trim panel so the open door is not hollow
    if (jobs.length && inner < 4) {
      const L = x1 - x0, card = new THREE.Mesh(new THREE.BoxGeometry(L * 0.94, 0.62, 0.05), new THREE.MeshStandardMaterial({ color: '#1d1f23', roughness: 0.8 }));
      card.position.set(-L / 2, 0.72 - hinge.y, zEdge + 0.1 - hinge.z); pivot.add(card);
    }
    pivot.position.copy(hinge); body.add(pivot);
    let seat = new THREE.Vector3((x0 + x1) / 2 - 0.35, 0.05, -0.38);
    if (seatPts.length > 6) {
      // the cushion: the lowest seat triangles (the back, headrest and steering wheel are higher)
      const minY = Math.min(...seatPts.map(p => p.y)), cush = seatPts.filter(p => p.y < minY + 0.16);
      const mx = cush.reduce((s, p) => s + p.x, 0) / cush.length, mz = cush.reduce((s, p) => s + p.z, 0) / cush.length;
      seat = new THREE.Vector3(mx - 0.02, Math.max(0, minY + 0.13 - 0.5), mz);
    }
    // keep the driver's head under the headliner (a seated adult's head top is ~1.38 m above their feet)
    const roofTop = roofs.length ? Math.max(...roofs) : 9;   // the top of the cabin over the driver (the fitHead pass below does the exact fit)
    if (roofTop < 9 && roofTop > seat.y + 1.0) seat.y = Math.min(seat.y, roofTop - 0.08 - 1.38);
    if (me) car.add(me);
    car.rotation.y = r0; car.position.copy(p0); car.updateMatrixWorld(true);
    this.doorCar = car; this.door = { pivot, ang: 0, car, side: -1, x0, x1, seat, hw, hl, roof: roofTop < 9 && roofTop > seat.y + 0.9 ? roofTop : undefined };
    return this.door;
  }
  setDoor(a: number) { const d = this.prepDoor(); if (!d) return; d.ang = a; d.pivot.rotation.y = -a; }
  closeDoor() { if (this.door && this.doorCar === this.c3.car) this.setDoor(0); }
  /** A point in the parked car's frame (x forward, z right) to world (x, z). */
  carToWorld(lx: number, lz: number): [number, number] {
    const p = this.parked || { x: this.c3.st.x, z: this.c3.st.z, h: this.c3.st.h };
    const c = Math.cos(p.h), s = Math.sin(p.h);
    return [p.x + c * lx - s * lz, p.z + s * lx + c * lz];
  }
  worldToCar(x: number, z: number): [number, number] {
    const p = this.parked || { x: this.c3.st.x, z: this.c3.st.z, h: this.c3.st.h };
    const c = Math.cos(p.h), s = Math.sin(p.h), dx = x - p.x, dz = z - p.z;
    return [c * dx + s * dz, -s * dx + c * dz];
  }
  /** Facing (our convention: direction (sin f, cos f)) for a direction given in the car's frame. */
  carFace(lx: number, lz: number) { const [wx, wz] = this.carToWorld(lx, lz), p = this.parked!; return Math.atan2(wx - p.x, wz - p.z); }

  climbIn(done?: () => void) {
    const d = this.prepDoor(); if (!d || !this.parked) { this.finishEnter(); done && done(); return; }
    const side = d.hw + 0.5, mid = (d.x0 + d.x1) / 2;
    // walk round the car to the driver's door
    const [lx, lz] = this.worldToCar(this.x, this.z), path: [number, number][] = [];
    if (lz > -d.hw) {
      const endX = lx > 0 ? d.hl + 0.8 : -d.hl - 0.8;
      if (lz > -d.hw * 0.3) path.push([endX, Math.max(lz, d.hw + 0.6)]);
      path.push([endX, -side]);
    }
    path.push([mid - 0.15, -side]);
    this.seq = [...path.map(p => ({ kind: 'walk' as const, to: this.carToWorld(p[0], p[1]) })),
      { kind: 'turn', face: this.carFace(1, 0), dur: 0.35 },
      { kind: 'door', open: true, dur: 0.75 },
      { kind: 'turn', face: this.carFace(0, -1), dur: 0.45 },
      { kind: 'sitIn', dur: 1.5 },
      { kind: 'swing', inward: true, dur: 0.9 },
      { kind: 'door', open: false, dur: 0.5 }];
    this.seqDone = () => { this.finishEnter(); done && done(); };
    this.startStep();
  }
  climbOut() {
    const d = this.prepDoor(); if (!d || !this.o || !this.mo) { this.seated = false; return; }
    this.seated = true; this.unseat(); this.o.visible = true;
    const [sx, sz] = this.carToWorld(d.seat.x, d.seat.z); this.x = sx; this.z = sz; this.face = this.carFace(1, 0);
    this.y = (this.c3.st.y || 0) + d.seat.y; this.place();
    this.mo.sit('SitTable');
    const side = d.hw + 0.5, mid = (d.x0 + d.x1) / 2;
    this.seq = [{ kind: 'door', open: true, dur: 0.7 }, { kind: 'swing', inward: false, dur: 0.8 }, { kind: 'standOut', dur: 1.6 },
      { kind: 'walk', to: this.carToWorld(mid - 0.6, -side - 0.3) }, { kind: 'door', open: false, dur: 0.45 }];
    this.seqDone = () => { this.seated = false; };
    this.startStep();
  }
  private startStep() {
    this.stT = 0; const s = this.seq[0]; if (!s || !this.mo || !this.o) return;
    this.seqFrom.set(this.x, this.y, this.z); this.seqFace0 = this.face;
    const d = this.door;
    if (s.kind === 'sitIn') {
      this.mo.play('SitDown', undefined, { speed: (this.mo.meta.SitDown?.dur || 4.9) * 0.62 / s.dur, to: 0.62, hold: true, fade: 0.2 });
    } else if (s.kind === 'standOut') {
      this.mo.sit(null); this.mo.play('StandUp', undefined, { from: 0.22, speed: (this.mo.meta.StandUp?.dur || 3.3) * 0.78 / s.dur, fade: 0.2 });
    } else if (s.kind === 'swing') {
      if (s.inward) { this.mo.cancel(); this.mo.sit('SitTable'); }
    }
    void d;
  }
  /** One frame of the getting-in/out script. */
  private stepSeq(dt: number) {
    const s = this.seq[0], d = this.door, mo = this.mo!; if (!s) return;
    this.stT += dt; const t = Math.min(1, this.stT / ('dur' in s ? s.dur : 1)), e = t * t * (3 - 2 * t);
    let v = 0, turn = 0, next = false;
    const seatW = () => { const [sx, sz] = this.carToWorld(d!.seat.x, d!.seat.z); return [sx, sz, (this.c3.st.y || 0) + d!.seat.y]; };
    if (s.kind === 'walk') {
      const dx = s.to[0] - this.x, dz = s.to[1] - this.z, L = Math.hypot(dx, dz);
      if (L < (this.seq[1]?.kind === 'walk' ? 0.35 : 0.08)) next = true;
      else {
        const want = Math.atan2(dx, dz); let a = want - this.face; a = Math.atan2(Math.sin(a), Math.cos(a));
        turn = a * 8; this.face += a * Math.min(1, dt * 8);
        // brisk walk round the car; slow down only at the last waypoint, corners are taken at pace
        const last = this.seq[1]?.kind !== 'walk', sp = last ? Math.min(1.85, L * 2.2 + 0.4) : 1.85, st = Math.min(L, sp * dt);
        this.x += dx / L * st; this.z += dz / L * st; v = st / Math.max(dt, 1e-4);
        const gy = this.ground(this.x, this.z, this.y); if (gy != null) this.y += (gy - this.y) * Math.min(1, dt * 12);
        if (this.stT > 8) { this.x = s.to[0]; this.z = s.to[1]; next = true; }
      }
    } else if (s.kind === 'turn') {
      let a = s.face - this.seqFace0; a = Math.atan2(Math.sin(a), Math.cos(a));
      const prev = this.face; this.face = this.seqFace0 + a * e; turn = (this.face - prev) / Math.max(dt, 1e-4);
      if (t >= 1) next = true;
    } else if (s.kind === 'door') {
      this.setDoor((s.open ? e : 1 - e) * 1.15);
      if (t >= 1) next = true;
    } else if (s.kind === 'sitIn') {
      // back down onto the seat edge, facing out of the car
      const [sx, sz, sy] = seatW(), [ex, ez] = this.carToWorld(d!.seat.x + 0.05, -d!.hw + 0.12);
      void sx; void sz;
      this.x = this.seqFrom.x + (ex - this.seqFrom.x) * e; this.z = this.seqFrom.z + (ez - this.seqFrom.z) * e;
      this.y = this.seqFrom.y + (sy - this.seqFrom.y) * Math.max(0, (t - 0.4) / 0.6);
      if (t >= 1) next = true;
    } else if (s.kind === 'swing') {
      // swivel on the seat: legs in (or out), slide across to the wheel
      const [sx, sz, sy] = seatW(), [ex, ez] = this.carToWorld(d!.seat.x + 0.05, -d!.hw + 0.12);
      const a0 = s.inward ? this.carFace(0, -1) : this.carFace(1, 0), a1 = s.inward ? this.carFace(1, 0) : this.carFace(0, -1);
      let da = a1 - a0; da = Math.atan2(Math.sin(da), Math.cos(da));
      const f = s.inward ? e : e, fx = s.inward ? [ex, sx] : [sx, ex], fz = s.inward ? [ez, sz] : [sz, ez];
      this.x = fx[0] + (fx[1] - fx[0]) * f; this.z = fz[0] + (fz[1] - fz[0]) * f; this.y = sy; this.face = a0 + da * f;
      if (!s.inward && t > 0.5) mo.sit('Sit');
      if (t >= 1) next = true;
    } else if (s.kind === 'standOut') {
      const [ox, oz] = this.carToWorld((d!.x0 + d!.x1) / 2 - 0.25, -d!.hw - 0.42);
      this.x = this.seqFrom.x + (ox - this.seqFrom.x) * e; this.z = this.seqFrom.z + (oz - this.seqFrom.z) * e;
      const gy = this.ground(this.x, this.z, this.y) ?? this.c3.st.y ?? 0;
      this.y = this.seqFrom.y + (gy - this.seqFrom.y) * Math.min(1, t / 0.55);
      if (t >= 1) next = true;
    } else if (s.kind === 'wait') { if (t >= 1) next = true; }
    this.speed = v;
    mo.update(dt, v, turn, 0);
    this.place();
    if (next) {
      this.seq.shift();
      if (this.seq.length) this.startStep();
      else { const f = this.seqDone; this.seqDone = null; if (f) f(); }
    }
  }
  /** While driving: sit in the driver's seat of the player's car. */
  sitInCar() {
    const o = this.o, car = this.c3.car; if (!o || !car) return;
    const d = this.prepDoor(); if (!d) return;
    if (o.parent !== car) { o.removeFromParent(); car.add(o); }
    o.position.set(d.seat.x, d.seat.y + 0.02, d.seat.z); o.rotation.set(0, Math.PI / 2, 0); o.visible = true;
    o.traverse((m: any) => { if (m.isMesh) m.castShadow = false; });   // the cabin hides the driver's shadow anyway
    if (this.mo) { this.mo.cancel(); this.mo.sit('SitTable'); }
  }
  /** Measure the seated driver's head against the headliner and sink them into the seat until it clears. */
  headDrop = 0; headBone: THREE.Object3D | null = null;
  fitHead() {
    const o = this.o, car = this.c3.car, d = this.door; if (!o || !car || !d || d.roof === undefined) return;
    if (!this.headBone || !o.getObjectById(this.headBone.id)) { this.headBone = null; o.traverse((b: any) => { if (!this.headBone && b.isBone && /head$/i.test(b.name)) this.headBone = b; }); }
    if (!this.headBone) return;
    const v = new THREE.Vector3(); this.headBone.getWorldPosition(v); car.worldToLocal(v);
    const sy = car.scale.y || 1, top = v.y + 0.13 / sy + this.headDrop, roof = (d.roof - 0.05) / sy;
    const want = Math.max(0, Math.min(0.45 / sy, top - roof));
    this.headDrop += (want - this.headDrop) * 0.5;
    o.position.y = d.seat.y + 0.02 - this.headDrop;
  }
  unseat() { const o = this.o; if (o && o.parent !== this.c3.scene) { o.removeFromParent(); this.c3.scene.add(o); } if (o) o.traverse((m: any) => { if (m.isMesh) m.castShadow = true; }); }
  /** Called every frame from City3D.render(): the walking camera, and the driver in the car. */
  frame(dt: number) {
    if (this.active) { this.camera(dt); return; }
    if (this.seated && this.o && this.mo) {
      if (this.o.parent !== this.c3.car) this.sitInCar();
      if (this.door && this.doorCar !== this.c3.car) { this.door = null; this.sitInCar(); }
      const d = Math.hypot(this.c3.cam.position.x - this.c3.st.x, this.c3.cam.position.z - this.c3.st.z);
      this.mo.update(dt, 0, 0, d > 30 ? 2 : 1);
      if (!this.seq.length) this.fitHead();
    }
  }

  // ---------- movement ----------
  /** Height of the ground a person can stand on at (x, z), or null where they cannot be. */
  ground(x: number, z: number, yHint: number): number | null {
    const net = (this.c3 as any).net;
    if (net && typeof net.walkableAt === 'function') { const w = net.walkableAt(x, z, yHint); if (w) return w.y; const sf = net.surfaceAt(x, z, yHint); return sf && this.parked && Math.hypot(x - this.parked.x, z - this.parked.z) < 4 ? sf.y : null; }
    const Gd = this.c3.map.grid, W = 18 + Gd.cols * Gd.pitch, H = 18 + Gd.rows * Gd.pitch;
    if (x < 1 || z < 1 || x > W - 1 || z > H - 1) return null;
    if (this.c3.inRiver(x, z)) return null;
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
    this.blink(dt);
    if (this.seq.length && this.mo) { const x0 = this.x, z0 = this.z; this.stepSeq(dt); return Math.hypot(this.x - x0, this.z - z0); }
    let ix = (k.right ? 1 : 0) - (k.left ? 1 : 0), iz = (k.up ? 1 : 0) - (k.down ? 1 : 0);
    if (this.talking > 0) { this.talking -= dt; ix = iz = 0; }
    const fx = Math.cos(this.yaw), fz = Math.sin(this.yaw), rx = -fz, rz = fx;
    let mx = fx * iz + rx * ix, mz = fz * iz + rz * ix; const ml = Math.hypot(mx, mz);
    const want = ml > 0 ? (k.run ? RUN : WALK) : 0;
    // momentum: a walk builds in about half a second, a sprint takes a second, stopping is quicker
    const acc = want > this.speed ? (this.speed < WALK ? 3.2 : 4.5) : 7.5;
    this.speed = want > this.speed ? Math.min(want, this.speed + acc * dt) : Math.max(want, this.speed - acc * dt);
    // turning: quick on the spot, wider arcs at speed
    const f0 = this.face;
    if (ml > 0) { mx /= ml; mz /= ml; const tf = Math.atan2(mx, mz); let d = tf - this.face; d = Math.atan2(Math.sin(d), Math.cos(d)); const rate = this.speed > 3 ? 5 : this.speed > 0.5 ? 8 : 11; this.face += d * Math.min(1, dt * rate); }
    let turnRate = (this.face - f0) / Math.max(dt, 1e-4);
    // a sharp turn from standing: slow the start so the body turns before it goes
    if (ml > 0 && this.speed < 1) { const tf = Math.atan2(mx, mz); let d = tf - this.face; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); if (d > 1.2) this.speed = Math.min(this.speed, 0.25); }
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
      for (const a of this.c3.ai) { const dx = this.x - a.x, dz = this.z - a.z, d = Math.hypot(dx, dz); if (d < 2.2 && d > 0.01) { this.x = a.x + dx / d * 2.2; this.z = a.z + dz / d * 2.2; } }
    }
    const moved = Math.hypot(this.x - x0, this.z - z0); this.walked += moved;
    // blocked by a wall: the legs stop too
    if (step > 0 && moved < step * 0.3) this.speed = Math.max(0, this.speed - 10 * dt);
    if (!(ml > 0)) turnRate = 0;
    this.animate(dt, moved / Math.max(dt, 1e-4), turnRate);
    this.place();
    return moved;
  }
  blink(dt: number) { if (this.hazards && this.hazards.visible && this.hazMat) { this.hazT += dt; const on = (this.hazT * 1.5) % 1 < 0.5; this.hazMat.emissiveIntensity = on ? 4 : 0; this.hazMat.color.set(on ? '#ffd27a' : '#7a4a10'); } }
  /** Speed-matched gait, idle variations, gestures while talking. */
  animate(dt: number, v: number, turn = 0) {
    const mo = this.mo; if (!mo) return;
    mo.stance(this.talking > 0 ? 'Talk' : 'Idle');
    mo.update(dt, this.talking > 0 ? 0 : v, turn, 0);
  }
  place() { if (!this.o) return; if (this.o.parent !== this.c3.scene && !this.seated) this.unseat(); if (this.o.parent === this.c3.scene) { this.o.position.set(this.x, this.y + 0.02, this.z); this.o.rotation.set(0, this.face, 0); } }
  /** Turn to face a point (a street event's speaker). */
  faceTo(x: number, z: number) { this.face = Math.atan2(x - this.x, z - this.z); this.place(); }

  // ---------- camera ----------
  /** Over-the-shoulder camera; mouse drag or Q / R orbit it. Called from City3D.render() after the car camera. */
  fill: THREE.PointLight | null = null;
  camera(dt: number) {
    const c = this.c3.cam, head = new THREE.Vector3(this.x, this.y + 1.55, this.z);
    const fx = Math.cos(this.yaw), fz = Math.sin(this.yaw), rx = -fz, rz = fx;
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    let d = this.dist;
    for (let t = 0.8; t <= this.dist; t += 0.4) {
      const px = head.x - fx * cp * t + rx * 0.55, pz = head.z - fz * cp * t + rz * 0.55;
      if (this.c3.colliders.some(c => c.x1 - c.x0 > 3 && px > c.x0 - 0.7 && px < c.x1 + 0.7 && pz > c.z0 - 0.7 && pz < c.z1 + 0.7)) { d = Math.max(0.8, t - 0.4); break; }
    }
    const want = new THREE.Vector3(head.x - fx * cp * d + rx * 0.55, head.y + sp * d, head.z - fz * cp * d + rz * 0.55);
    want.y = Math.max(want.y, this.y + 0.4);
    // pinned against a wall (leaving your front door, say): rise and look down over your shoulder instead of
    // hugging the facade, so stoops and planters beside the camera stay out of the shot
    const lift = d < this.dist * 0.7 ? (1 - d / this.dist) * 1.0 : 0; if (lift) want.y = Math.max(want.y, head.y + lift);
    // and step out to the side along the wall, so you see yourself in three-quarter view instead of the back of your head
    if (lift) { const side = lift * 1.1; want.x += rx * side; want.z += rz * side; }
    // small street props (benches, kiosks, hydrants, planters) are not worth pulling the camera in for,
    // but the camera must not sit inside one: lift it over the prop instead (trees are hidden by treehide)
    for (const b of this.c3.colliders) {
      const w = b.x1 - b.x0, dd = b.z1 - b.z0;
      if (w > 3 || dd > 3 || (w < 2.2 && Math.abs(w - dd) < 0.01)) continue;
      if (want.x > b.x0 - 0.45 && want.x < b.x1 + 0.45 && want.z > b.z0 - 0.45 && want.z < b.z1 + 0.45) { want.y = Math.max(want.y, this.y + 2.6); break; }
    }
    const ahead = 4 - lift * 0.8; // raised camera: aim nearer and lower so you stay in the shot
    const lo = 0.3 - lift * 0.9; // when stepped out to the side, aim back across so you sit nearer the middle of the shot
    const look = new THREE.Vector3(head.x + fx * ahead + rx * lo, head.y - 0.15 - lift * 0.6, head.z + fz * ahead + rz * lo);
    if (!this.camInit) { this.camP.copy(c.position); this.camL.copy(look); this.camInit = true; }
    const k = 1 - Math.exp(-dt * 9); this.camP.lerp(want, k); this.camL.lerp(look, k);
    c.position.copy(this.camP); c.lookAt(this.camL);
    if (c.near !== 0.15) { c.near = 0.15; c.updateProjectionMatrix(); } // close to walls and stoops on foot: a short near plane stops props being sliced open
    clearTreesFor(this.camP.x, this.camP.z, this.x, this.z);
    // a soft fill from the shop windows and street lamps so you are not a silhouette after dark
    const nk = (this.c3 as any).nightK || 0;
    if (!this.fill) { this.fill = new THREE.PointLight('#ffdcb0', 0, 9, 1.4); this.c3.scene.add(this.fill); }
    this.fill.intensity = nk > 0.05 ? nk * 7 : 0; // stays in the scene: toggling a light's visibility recompiles every shader
    this.fill.position.set(this.x + (this.camP.x - this.x) * 0.45, this.y + 2.6, this.z + (this.camP.z - this.z) * 0.45);
    const az = (this.c3 as any).sunAz || 0; this.c3.sun.position.set(this.x + Math.cos(az) * 120, 160, this.z + 90 + Math.sin(az) * 60); this.c3.sun.target.position.set(this.x, 0, this.z);
  }
  orbit(dx: number, dy: number) { this.yaw += dx * 0.006; this.pitch = Math.max(-0.15, Math.min(1.1, this.pitch + dy * 0.004)); this.dragT = 1.5; }
}
export { peopleBase };
