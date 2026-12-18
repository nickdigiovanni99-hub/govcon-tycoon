// Driving cameras for the player's car (C cycles them; the choice is kept in localStorage 'govcon-carcam'):
// - near: a low racing-game chase cam a few metres behind the bumper, looking slightly ahead and into the turn,
//   pulling back and widening the field of view with speed, leaning a touch with the car in corners;
// - far:  the same rig, higher and further back;
// - hood: on the bonnet, looking down the road, moving with the body's pitch and roll;
// - overhead: the old high follow camera (its distance follows the zoom keys).
// The chase rigs ride a critically damped spring, pull in when a building stands between the car and the lens,
// and stay under freeway decks and tunnel ceilings (RoadNet.ceilingAt).
import * as THREE from 'three';
import type { City3D } from '../city3d';

export type CamMode = 'near' | 'far' | 'hood' | 'overhead';
export const CAM_MODES: CamMode[] = ['near', 'far', 'hood', 'overhead'];
export const CAM_NAMES: Record<CamMode, string> = { near: 'Chase camera', far: 'Chase camera (far)', hood: 'Hood camera', overhead: 'Overhead camera' };
const KEY = 'govcon-carcam';

export class CarCam {
  c3: City3D; mode: CamMode = 'near';
  pos = new THREE.Vector3(); vel = new THREE.Vector3(); look = new THREE.Vector3(); yaw = 0; roll = 0; fov = 55; clip = 1; snap = true;
  constructor(c3: City3D) {
    this.c3 = c3;
    try { const m = localStorage.getItem(KEY) as CamMode; if (CAM_MODES.includes(m)) this.mode = m; const v = JSON.parse(localStorage.getItem(KEY + '-view') || 'null'); if (v) { this.zoom = v[0]; this.orbPitch = v[1]; } } catch { /* private mode */ }
  }
  /** C: next camera. Returns its name for a toast. */
  cycle() {
    this.mode = CAM_MODES[(CAM_MODES.indexOf(this.mode) + 1) % CAM_MODES.length]; this.snap = true;
    try { localStorage.setItem(KEY, this.mode); } catch { /* ignore */ }
    return CAM_NAMES[this.mode];
  }
  ovh = false; hoodFor = ''; hoodY = 1.15;
  // player look-around: drag to swing the chase camera around the car, scroll to zoom; it eases back behind you once you drive on
  orbYaw = 0; orbPitch = 0.18; zoom = 1; lastLook = -1e9;
  orbit(dx: number, dy: number) {
    if (this.mode === 'hood' || this.mode === 'overhead') return;
    this.orbYaw -= dx * 0.006; this.orbYaw = Math.atan2(Math.sin(this.orbYaw), Math.cos(this.orbYaw));
    this.orbPitch = Math.max(-0.05, Math.min(0.85, this.orbPitch + dy * 0.004)); this.lastLook = performance.now(); this.saveView();
  }
  zoomBy(dy: number) { this.zoom = Math.max(0.6, Math.min(2.4, this.zoom * Math.exp(dy * 0.0012))); this.saveView(); }
  saveView() { try { localStorage.setItem(KEY + '-view', JSON.stringify([this.zoom, this.orbPitch])); } catch { /* ignore */ } }
  reset() { this.snap = true; }
  /** Distance along the segment car -> (x, z) at which a building is hit, as a fraction 0..1 (1 = clear). */
  clearance(px: number, pz: number, dx: number, dz: number) {
    let tmin = 1;
    for (const c of this.c3.colliders) {
      if (Math.max(px, px + dx) < c.x0 - 0.5 || Math.min(px, px + dx) > c.x1 + 0.5 || Math.max(pz, pz + dz) < c.z0 - 0.5 || Math.min(pz, pz + dz) > c.z1 + 0.5) continue;
      let t0 = 0, t1 = 1;
      for (const [p, q, lo, hi] of [[px, dx, c.x0 - 0.5, c.x1 + 0.5], [pz, dz, c.z0 - 0.5, c.z1 + 0.5]]) {
        if (Math.abs(q) < 1e-6) { if (p < lo || p > hi) { t0 = 2; break; } continue; }
        let a = (lo - p) / q, b = (hi - p) / q; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) break;
      }
      if (t0 <= t1 && t0 < tmin) tmin = t0;
    }
    return tmin;
  }
  update(dt: number) {
    const c3 = this.c3, s = c3.st, cam = c3.cam;
    if (this.mode === 'overhead') {
      if (this.snap) { c3.camPos.set(0, 0, 0); (c3 as any).camFov = -1; this.snap = false; this.fov = 50; } // a fresh start for the old camera
      if (cam.near !== 0.5) { cam.near = 0.5; cam.updateProjectionMatrix(); } c3.overheadCam(dt); this.ovh = true; return;
    }
    if (this.ovh) { this.ovh = false; this.snap = true; }
    const snap = this.snap || c3.camPos.lengthSq() === 0; this.snap = false; dt = Math.min(dt, 0.1);
    const fwdV = s.vx * Math.cos(s.h) + s.vz * Math.sin(s.h), sp = Math.min(1, Math.abs(fwdV) / 55);
    const len = (c3.car?.userData.car?.len || 4.8);
    if (this.mode === 'hood') {
      // on the bonnet just ahead of the windscreen; the body's pitch and roll move the view
      // in front of the windscreen (looking through the tinted glass from inside made the view dark)
      const car = c3.car; if (car && this.hoodFor !== car.uuid) { this.hoodFor = car.uuid; const b = new THREE.Box3().setFromObject(car); this.hoodY = Math.max(0.9, (b.max.y - car.position.y) * 0.8); }
      const ch = Math.cos(s.h), sh = Math.sin(s.h), fx = len * 0.2;
      const p = new THREE.Vector3(s.x + ch * fx, s.y + this.hoodY + s.bob, s.z + sh * fx);
      cam.position.copy(p);
      const ahead = 30, pitch = s.grade + s.pitch * 0.6;
      cam.up.set(0, 1, 0);
      this.look.set(p.x + ch * ahead, p.y - 0.9 + Math.tan(pitch) * ahead, p.z + sh * ahead);
      cam.lookAt(this.look);
      cam.rotateZ(-s.roll * 0.8);
      if (s.bump > 0) { const b = s.bump * s.bump * 0.06; cam.position.y += (Math.random() - 0.5) * b; }
      this.setLens(66 + sp * 10, 0.08);
      c3.camPos.copy(cam.position); this.pos.copy(cam.position); this.vel.set(0, 0, 0); this.yaw = s.h;
      return;
    }
    const far = this.mode === 'far';
    // the heading the camera trails: the nose, swung toward the direction of travel when sliding forward; in
    // reverse it keeps looking forward
    let want = s.h; if (fwdV > 3) { const vh = Math.atan2(s.vz, s.vx); let dv = vh - s.h; dv = Math.atan2(Math.sin(dv), Math.cos(dv)); want += dv * 0.55; }
    let d = want - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    this.yaw = snap ? want : this.yaw + d * (1 - Math.exp(-dt * (3.2 + sp * 3)));
    // swing back behind the car 1.5 s after the last drag, once moving
    if (performance.now() - this.lastLook > 1500 && Math.abs(fwdV) > 2) this.orbYaw *= Math.exp(-dt * 2.5);
    const d0 = ((far ? 8.2 : len / 2 + 3.6) + sp * (far ? 2.6 : 1.8)) * this.zoom;
    const dist = d0 * Math.cos(this.orbPitch), hgt = 1.1 + d0 * Math.sin(this.orbPitch) + sp * (far ? 0.3 : 0.15);
    const oy = this.yaw + this.orbYaw, cy = Math.cos(oy), sy = Math.sin(oy);
    let dx = -cy * dist, dz = -sy * dist;
    // pull in when a building stands between the car and the camera
    const f = Math.max(0.25, this.clearance(s.x, s.z, dx, dz) - 0.06);
    this.clip = snap || f < this.clip ? f : this.clip + (f - this.clip) * (1 - Math.exp(-dt * 1.5));
    dx *= this.clip; dz *= this.clip;
    const target = new THREE.Vector3(s.x + dx, s.y + hgt + (1 - this.clip) * 1.2, s.z + dz);
    // keep under the freeway deck or the tunnel ceiling when the car is below one
    const net = c3.net;
    if (net && net.ceilingAt) { const c1 = net.ceilingAt(s.x, s.z, s.y), c2 = net.ceilingAt(target.x, target.z, s.y), c = Math.min(c1 ?? 1e9, c2 ?? 1e9); if (c < 1e8) target.y = Math.min(target.y, c - 0.5); }
    // never under the road: the camera stays above the ground at its own spot
    if (net) { const g = net.surfaceAt(target.x, target.z, s.y + 1); if (g && target.y < g.y + 0.6) target.y = g.y + 0.6; }
    // critically damped spring (stiffer sideways so the car stays centred, softer in height)
    if (snap) { this.pos.copy(target); this.vel.set(0, 0, 0); }
    else {
      const w = far ? 8 : 10;
      const ax = w * w * (target.x - this.pos.x) - 2 * w * this.vel.x, ay = 49 * (target.y - this.pos.y) - 14 * this.vel.y, az = w * w * (target.z - this.pos.z) - 2 * w * this.vel.z;
      this.vel.x += ax * dt; this.vel.y += ay * dt; this.vel.z += az * dt;
      this.pos.addScaledVector(this.vel, dt);
      // hard limit: never more than a metre off the target (fast crashes, teleports)
      const off = this.pos.distanceTo(target); if (off > 3) this.pos.lerp(target, 1 - 3 / off);
    }
    // look a little ahead and into the turn
    const ahead = ((far ? 4 : 5) + Math.min(9, Math.max(0, fwdV) * 0.22)) * Math.max(0, Math.cos(this.orbYaw)), turn = Math.max(-2.5, Math.min(2.5, s.r * 2.6));
    const look = new THREE.Vector3(s.x + Math.cos(s.h) * ahead - Math.sin(s.h) * turn, s.y + (far ? 1.1 : 0.95), s.z + Math.sin(s.h) * ahead + Math.cos(s.h) * turn);
    if (snap) this.look.copy(look); else this.look.lerp(look, 1 - Math.exp(-dt * 9));
    cam.position.copy(this.pos);
    if (s.bump > 0) { const b = s.bump * s.bump * 0.16; cam.position.x += (Math.random() - 0.5) * b; cam.position.y += (Math.random() - 0.5) * b; }
    // buffeting at real speed: a faint shake above about 80 mph, so speed reads as speed
    const fast = Math.max(0, Math.abs(fwdV) - 36) / 30; if (fast > 0) { const b = Math.min(0.05, fast * 0.035); cam.position.x += (Math.random() - 0.5) * b; cam.position.y += (Math.random() - 0.5) * b; }
    cam.up.set(0, 1, 0); cam.lookAt(this.look);
    // lean slightly with the cornering force
    const rollT = Math.max(-0.045, Math.min(0.045, -s.ay * 0.0035));
    this.roll += (rollT - this.roll) * (1 - Math.exp(-dt * 4)); cam.rotateZ(this.roll);
    this.setLens((far ? 52 : 58) + sp * (far ? 8 : 14), 0.3);
    c3.camPos.copy(this.pos);
  }
  setLens(fov: number, near: number) {
    const cam = this.c3.cam;
    if (Math.abs(fov - this.fov) > 0.05 || cam.near !== near) { this.fov += (fov - this.fov) * 0.25; cam.fov = this.fov; cam.near = near; cam.updateProjectionMatrix(); }
  }
}
