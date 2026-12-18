// Things in the air around you: autumn leaves drifting down and tumbling along the pavement while the street
// trees turn (seasons.ts), cherry blossom petals in D.C.'s early spring, and on dry days a few scraps of paper
// skittering in the wind. One InstancedMesh of small quads kept in a box around the camera; each piece falls with
// its own flutter, settles on the ground for a while, then respawns upwind. Costs nothing when out of season.
import * as THREE from 'three';
import { SEASON } from './seasons';

const N = 260, R = 22;
const LEAF = ['#c8641e', '#d98b23', '#b0391f', '#e0b23a', '#8a4a1c', '#a35a1a'], PETAL = ['#f7d3de', '#fbe4ea', '#f1bfd0'], PAPER = ['#efece4', '#e4ddcf', '#d7e0e8'];

interface Bit { x: number; y: number; z: number; vy: number; ph: number; sp: number; rest: number; kind: 0 | 1 | 2; spin: number; tilt: number; on: boolean; g: number }

export class Air {
  mesh: THREE.InstancedMesh; bits: Bit[] = []; m = new THREE.Matrix4(); q = new THREE.Quaternion(); e = new THREE.Euler(); p = new THREE.Vector3(); s = new THREE.Vector3(); col = new THREE.Color();
  wind = { x: 0.8, z: 0.3 }; t = 0; doy = () => 170; ground: (x: number, z: number) => number;
  constructor(scene: THREE.Scene, doy: () => number, ground: (x: number, z: number) => number) {
    this.doy = doy; this.ground = ground;
    const g = new THREE.PlaneGeometry(0.16, 0.12); g.translate(0, 0, 0);
    const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: false, emissive: new THREE.Color('#3a2a1c') }); // a little self-light so leaves never read as black specks at night
    this.mesh = new THREE.InstancedMesh(g, mat, N); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.name = 'air';
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
    scene.add(this.mesh);
    for (let i = 0; i < N; i++) this.bits.push({ x: 0, y: -10, z: 0, vy: 0, ph: Math.random() * 6.28, sp: 0.7 + Math.random() * 0.6, rest: 0, kind: 0, spin: 0, tilt: 0, on: false, g: 0.2 });
  }
  /** How many pieces of each kind the season and weather call for. */
  amounts(wet: number, snow: number) {
    const fall = SEASON.uFall.value, bare = SEASON.uBare.value, d = this.doy();
    const leaves = fall > 0.25 && bare < 0.98 ? Math.round(N * 0.85 * Math.min(1, fall) * (0.35 + 0.65 * Math.min(1, bare * 2 + 0.3))) : 0;
    const petals = d >= 80 && d <= 102 ? Math.round(N * 0.6 * Math.sin((d - 80) / 22 * Math.PI)) : 0;
    const paper = wet < 0.2 && snow < 0.1 ? 6 : 0;
    return { leaves, petals, paper };
  }
  spawn(b: Bit, cx: number, cz: number, kind: 0 | 1 | 2, top: boolean) {
    const a = Math.random() * 6.28, r = Math.pow(Math.random(), 0.8) * R;
    b.kind = kind; b.x = cx + Math.cos(a) * r - this.wind.x * 4; b.z = cz + Math.sin(a) * r - this.wind.z * 4;
    b.y = kind === 2 ? 0.05 : top ? 4 + Math.random() * 7 : Math.random() * 10; b.vy = kind === 1 ? 0.35 : 0.7; b.rest = 0; b.on = true;
    b.spin = (Math.random() - 0.5) * 6; b.tilt = Math.random() * 6.28; b.g = this.ground(b.x, b.z);
    const pal = kind === 0 ? LEAF : kind === 1 ? PETAL : PAPER; this.col.set(pal[(Math.random() * pal.length) | 0]);
    this.mesh.setColorAt(this.bits.indexOf(b), this.col);
  }
  update(dt: number, cam: THREE.Vector3, wet: number, snow: number, wind = 1) {
    dt = Math.min(dt, 0.1); this.t += dt;
    const want = this.amounts(wet, snow), total = want.leaves + want.petals + want.paper;
    if (!total && !this.mesh.count) return;
    // the wind veers slowly and gusts now and then
    const gust = 0.6 + 0.5 * Math.max(0, Math.sin(this.t * 0.37) * Math.sin(this.t * 0.13 + 1));
    const ang = 0.4 + Math.sin(this.t * 0.02) * 0.8; this.wind.x = Math.cos(ang) * gust * wind; this.wind.z = Math.sin(ang) * gust * wind;
    let used = 0, colours = false;
    for (let i = 0; i < N; i++) {
      const b = this.bits[i];
      const kind: 0 | 1 | 2 | -1 = i < want.leaves ? 0 : i < want.leaves + want.petals ? 1 : i < total ? 2 : -1;
      if (kind < 0) { b.on = false; continue; }
      const far = Math.abs(b.x - cam.x) > R * 1.2 || Math.abs(b.z - cam.z) > R * 1.2;
      if (!b.on || b.kind !== kind || far) { this.spawn(b, cam.x, cam.z, kind as 0 | 1 | 2, b.on && !far); colours = true; }
      b.ph += dt * 3 * b.sp;
      if (b.kind === 2) {
        // paper: skitters along the ground in gusts, hops now and then
        const push = Math.max(0, gust - 0.75) * 2.2;
        b.x += this.wind.x * push * dt * b.sp; b.z += this.wind.z * push * dt * b.sp;
        b.y = 0.03 + Math.max(0, Math.sin(b.ph * 1.7)) * 0.18 * push; b.tilt += b.spin * push * dt;
      } else if (b.y > 0.02) {
        // falling: a slow sway side to side and a tumble
        const sway = Math.sin(b.ph) * (b.kind === 1 ? 0.5 : 0.8);
        b.x += (this.wind.x * 0.9 + sway * Math.cos(b.tilt)) * dt; b.z += (this.wind.z * 0.9 + sway * Math.sin(b.tilt)) * dt;
        b.y -= b.vy * b.sp * dt * (0.7 + 0.5 * Math.abs(Math.cos(b.ph))); b.tilt += b.spin * dt;
        if (b.y <= 0.02) { b.y = 0.02; b.g = this.ground(b.x, b.z); b.rest = 15 + Math.random() * 20; }
      } else {
        // on the ground: lies flat, sometimes skids in a gust, then goes
        if (gust > 0.95) { b.x += this.wind.x * dt * 0.8; b.z += this.wind.z * dt * 0.8; }
        b.rest -= dt; if (b.rest <= 0) { this.spawn(b, cam.x, cam.z, b.kind, true); colours = true; }
      }
      const flat = b.y <= 0.021 || b.kind === 2;
      this.e.set(flat ? -Math.PI / 2 : Math.sin(b.ph) * 1.2, b.tilt, flat ? 0 : Math.cos(b.ph * 0.7) * 0.9);
      this.q.setFromEuler(this.e); this.p.set(b.x, b.y + b.g + 0.01, b.z);
      const sc = b.kind === 1 ? 0.6 : b.kind === 2 ? 1.6 : 1; this.s.set(sc, sc, sc);
      this.m.compose(this.p, this.q, this.s); this.mesh.setMatrixAt(used++, this.m);
      if (used - 1 !== i) { this.mesh.getColorAt(i, this.col); this.mesh.setColorAt(used - 1, this.col); }
    }
    this.mesh.count = used; this.mesh.instanceMatrix.needsUpdate = true;
    if (colours || used) this.mesh.instanceColor!.needsUpdate = true;
  }
}
