// Street utilities (city detail bible, section 4): wooden power poles with crossarms, insulators and pole-top
// transformers, sagging catenary wires between them, service drops to the houses and guy wires at the ends,
// along residential, poor and industrial streets (downtown has its lines buried: pad-mount transformers
// instead); telecom cabinets, water-meter lids, and one cell tower disguised as a pine. Poles, cabinets and
// lids are instanced and distance-culled; wires are merged per 90 m cell and culled by cell.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit, M4, Scatter, Chunks, Districts, streetCtx, vcMat, shade, yawOf, rng, chainLink, wallQuad, canvasTex, type StreetHost, type V3, type Side } from './streetkit';

/** A wire span birds can sit on: endpoints and mid-span sag (m). */
export interface WireSpan { a: V3; b: V3; sag: number }
/** y on a span at t (0..1), parabolic sag */
export const wireAt = (w: WireSpan, t: number): V3 => [w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t - w.sag * 4 * t * (1 - t), w.a[2] + (w.b[2] - w.a[2]) * t];

const POLE_H = 11;
// attachment points in pole space: +x toward the road, +z along the street
const PRIMARY: [number, number][] = [[-1.05, 10.62], [-0.32, 10.62], [1.05, 10.62]];
const NEUTRAL: [number, number] = [0.2, 8.7], TELECOM: [number, number] = [0.19, 6.1];

function poleGeo() {
  const k = new Kit();
  // the wooden pole itself is a separate textured mesh; this is the hardware
  const steel = '#6d6f6f', wood = '#5d4c3b';
  k.box(0, 10.32, 0, 2.45, 0.095, 0.1, shade(wood));                       // crossarm
  for (const s of [-1, 1]) k.box(s * 0.36, 10.02, 0, 0.75, 0.04, 0.045, steel, 0, 0, s * -0.68);   // braces
  for (const [x] of PRIMARY) { k.cyl(x, 10.42, 0, 0.022, 0.022, 0.12, steel, 6); for (let q = 0; q < 3; q++) k.cyl(x, 10.47 + q * 0.045, 0, 0.065 - q * 0.008, 0.06 - q * 0.008, 0.03, '#8fa39a', 10); }
  k.box(0.13, NEUTRAL[1], 0, 0.1, 0.32, 0.06, steel); k.cyl(NEUTRAL[0], NEUTRAL[1], 0, 0.045, 0.045, 0.06, '#d8d4c8', 8, Math.PI / 2);   // secondary rack
  k.box(0.14, TELECOM[1], 0, 0.06, 0.1, 0.1, steel);                       // telecom clamp
  k.cyl(0, POLE_H + 0.02, 0, 0.11, 0.1, 0.05, '#3c3f40', 10);             // pole cap
  k.box(-0.13, 2.4, 0, 0.012, 0.09, 0.07, '#c9c2a0', 0, 0, 0);            // pole tag
  return k.build();
}
function transformerGeo() {
  const k = new Kit(), g = shade('#8a9196', '#5c6266');
  k.box(-0.19, 8.95, 0, 0.12, 0.5, 0.1, '#6d6f6f');                       // bracket
  k.cyl(-0.5, 8.95, 0, 0.27, 0.27, 0.95, g, 16); k.cyl(-0.5, 9.45, 0, 0.27, 0.22, 0.08, g, 16);
  for (let q = 0; q < 4; q++) k.cyl(-0.5, 8.62 + q * 0.2, 0, 0.285, 0.285, 0.03, '#7c8388', 16);   // cooling rings
  k.cyl(-0.5, 9.58, 0, 0.04, 0.035, 0.22, '#7e958c', 8);                  // HV bushing
  k.box(-0.5, 8.45, 0, 0.12, 0.04, 0.12, '#55595c');
  // cutout fuse on the crossarm and the lead down to the can, ground wire down the pole
  k.cyl(-0.65, 10.05, 0.06, 0.025, 0.025, 0.4, '#9a9a90', 6, 0, 0.3);
  k.tube([[-0.68, 10.2, 0.06], [-0.6, 9.9, 0.04], [-0.5, 9.68, 0]], 0.01, '#222', 6, 4);
  k.cyl(-0.13, 4.4, 0.05, 0.016, 0.016, 8.8, '#555a5c', 5);
  k.box(-0.14, 1.2, 0.05, 0.05, 2.4, 0.05, '#7d7f80');                    // ground-wire guard
  return k.build();
}
function poleTexture() {
  return canvasTex(64, 256, g => {
    g.fillStyle = '#6a5a49'; g.fillRect(0, 0, 64, 256);
    const r = rng(77);
    for (let k = 0; k < 180; k++) { const x = r() * 64, v = 60 + r() * 60; g.fillStyle = `rgba(${v + 30 | 0},${v + 18 | 0},${v | 0},${0.15 + r() * 0.25})`; g.fillRect(x, 0, 1 + r() * 2, 256); }
    for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(30,22,15,${0.2 + r() * 0.3})`; g.fillRect(r() * 64, r() * 256, 1, 8 + r() * 40); }   // checks
    const gr = g.createLinearGradient(0, 200, 0, 256); gr.addColorStop(0, 'rgba(40,32,24,0)'); gr.addColorStop(1, 'rgba(40,32,24,0.6)'); g.fillStyle = gr; g.fillRect(0, 200, 64, 56);
  });
}
function cabinetGeo() {
  const k = new Kit(), body = shade('#9aa397', '#6f776d');
  k.box(0, 0.06, 0, 0.62, 0.12, 1.28, '#a7a39a');                          // concrete plinth
  k.box(0, 0.78, 0, 0.5, 1.32, 1.12, body); k.box(0, 1.47, 0, 0.56, 0.06, 1.18, '#8d968b');
  k.box(0.252, 0.8, -0.28, 0.01, 1.15, 0.52, '#8f988c'); k.box(0.252, 0.8, 0.28, 0.01, 1.15, 0.52, '#8f988c');   // doors
  k.box(0.262, 0.85, 0, 0.02, 0.18, 0.04, '#3c3f3c');                    // handle
  for (let q = 0; q < 5; q++) k.box(-0.252, 1.2 - q * 0.05, 0, 0.012, 0.02, 0.6, '#5a6158');   // vents
  k.box(0.262, 1.15, -0.3, 0.012, 0.12, 0.2, '#e7e2cf');                  // sticker
  return k.build();
}
function padmountGeo() {
  const k = new Kit(), body = shade('#4f6b55', '#35473a');
  k.box(0, 0.07, 0, 1.4, 0.14, 1.9, '#a9a59c');
  k.box(0, 0.72, 0, 1.15, 1.16, 1.6, body); k.box(0.1, 1.32, 0, 1.3, 0.05, 1.7, '#466150');
  k.box(0.585, 0.7, 0, 0.01, 0.9, 1.4, '#47614c'); k.box(0.595, 0.95, 0.5, 0.02, 0.16, 0.16, '#d8c23c');   // door, warning label
  k.box(0.595, 0.7, -0.5, 0.03, 0.12, 0.06, '#2d2f2d');
  return k.build();
}
function meterGeo() {
  const k = new Kit();
  k.cyl(0, 0.004, 0, 0.17, 0.17, 0.012, '#3b3a37', 18); k.cyl(0, 0.011, 0, 0.12, 0.12, 0.004, '#4a4843', 18);
  for (let q = -2; q <= 2; q++) k.box(0, 0.013, q * 0.04, 0.18, 0.003, 0.012, '#2c2b29');
  return k.build();
}
function valveGeo() { const k = new Kit(); k.box(0, 0.006, 0, 0.26, 0.012, 0.26, '#4b4a45'); k.box(0, 0.012, 0, 0.18, 0.004, 0.18, '#3a3935'); return k.build(); }

export class Utilities {
  scatter: Scatter; wires: Chunks;
  spans: WireSpan[] = [];
  /** pole tops (where crows and pigeons can land) */
  poleTops: V3[] = [];
  poles = 0;
  D: Districts;
  constructor(public host: StreetHost) {
    const { D, sides: all } = streetCtx(host); this.D = D;
    const net = host.net, sc = this.scatter = new Scatter(host.scene, 'utilities');
    const wireMat = new THREE.MeshStandardMaterial({ color: '#1c1d1e', roughness: 0.55, metalness: 0.4 });
    const wireMatAl = new THREE.MeshStandardMaterial({ color: '#5d6163', roughness: 0.35, metalness: 0.85 });
    this.wires = new Chunks(host.scene, 'wires', 90, 240);
    const poleMat = new THREE.MeshStandardMaterial({ map: poleTexture(), roughness: 0.95 });
    sc.kind('pole', () => new THREE.CylinderGeometry(0.105, 0.155, POLE_H, 10, 1).translate(0, POLE_H / 2, 0), poleMat, true, 300);
    sc.kind('hw', poleGeo, vcMat('paint'), true, 260);
    sc.kind('xfmr', transformerGeo, vcMat('paint'), true, 260);
    sc.kind('cab', cabinetGeo, vcMat('paint'), false, 200);
    sc.kind('pad', padmountGeo, vcMat('paint'), false, 200);
    sc.kind('meter', meterGeo, vcMat('metal'), false, 90);
    sc.kind('valve', valveGeo, vcMat('metal'), false, 90);
    const r = rng(4021);
    // ---------- pole lines: one side of each residential / poor / industrial street ----------
    const lined = new Set<string>();
    const wantPoles = (s: Side) => s.dist === 'residential' || s.dist === 'poor' || s.dist === 'industrial';
    for (const sd of all) {
      if (!wantPoles(sd) || sd.mall || lined.has(sd.e.id)) continue;
      const other = all.find(o => o.e === sd.e && o.sg !== sd.sg);
      // the pole side alternates by street; fall back to the other side when that one is not eligible
      const pref = (sd.e.id.length + (sd.e.grid?.[0] || 0) + (sd.e.grid?.[1] || 0)) % 2 ? 1 : -1;
      if (sd.sg !== pref && other && wantPoles(other) && !other.mall) continue;
      lined.add(sd.e.id); this.poleLine(sd, other || null, r, wireMat, wireMatAl);
    }
    // ---------- cabinets, pad-mount transformers, water meters ----------
    // keep boxes off the doorsteps of places you visit (you step out right there)
    const doors: { x: number; y: number }[] = ((host as any).map?.places || []);
    const byDoor = (x: number, z: number, r: number) => doors.some(q => (q.x - x) ** 2 + (q.y - z) ** 2 < r * r);
    for (const sd of all) {
      if (sd.mall) continue;
      const d = sd.dist;
      if ((d === 'residential' || d === 'poor' || d === 'downtown' || d === 'tourist') && r() < 0.3) {
        const s = r() < 0.5 ? sd.s0 + 6 + r() * 4 : sd.s1 - 6 - r() * 4;
        const kerb = sd.stoop(s), dd = kerb ? 1.3 : 3.45, zn = kerb ? 1 : 3;
        if (sd.ok(s, dd, 0.7) && sd.free(s, 0.8, zn) && !byDoor(sd.spot(s, dd).x, sd.spot(s, dd).z, 6)) { const p = sd.spot(s, dd); sd.take(s, 0.9, zn); sc.add('cab', M4(p.x, p.y, p.z, yawOf(p.inx, p.inz) + (r() - 0.5) * 0.04)); net.addObstacle(p.x - 0.5, p.z - 0.5, p.x + 0.5, p.z + 0.5, -1, 1.6); }
      }
      if ((d === 'downtown' || d === 'federal' || d === 'luxury') && r() < 0.22) {
        const s = sd.s0 + 12 + r() * (sd.s1 - sd.s0 - 24);
        if (sd.ok(s, 3.2, 1.1) && sd.free(s, 1.1, 3) && !byDoor(sd.spot(s, 3.2).x, sd.spot(s, 3.2).z, 10)) { const p = sd.spot(s, 3.2); sd.take(s, 1.2, 3); sc.add('pad', M4(p.x, p.y, p.z, yawOf(p.inx, p.inz))); net.addObstacle(p.x - 0.8, p.z - 0.8, p.x + 0.8, p.z + 0.8, -1, 1.5); }
      }
      if (d === 'residential' || d === 'poor' || d === 'luxury') {
        for (let s = sd.s0 + 4 + r() * 3; s < sd.s1 - 2; s += 6 + r() * 3) { if (!sd.ok(s, 3.55, 0.25)) continue; const p = sd.spot(s, 3.55); sc.add(r() < 0.8 ? 'meter' : 'valve', M4(p.x, p.y + 0.001, p.z, yawOf(p.dx, p.dz) + r() * 0.3)); }
      }
    }
    this.cellTower(r);
    sc.finish(); this.wires.finish(false);
    const f = host.focus(); sc.update(f.x, f.z, true); this.wires.update(f.x, f.z);
  }
  /** Poles every 30-38 m along one side, wires between them, drops to houses, guys at the ends. */
  poleLine(sd: Side, other: Side | null, r: () => number, wireMat: THREE.Material, wireMatAl: THREE.Material) {
    const net = this.host.net, sc = this.scatter, a0 = sd.s0 + 5.5, a1 = sd.s1 - 5.5, n = Math.max(1, Math.round((a1 - a0) / 34));
    const pts: { x: number; y: number; z: number; yaw: number; ix: number; iz: number; dx: number; dz: number; s: number }[] = [];
    for (let k = 0; k <= n; k++) {
      let s = a0 + (a1 - a0) * k / n, ok = false;
      for (const o of [0, 1.4, -1.4, 2.8, -2.8]) { if (sd.free(s + o, 0.5, 0) && sd.ok(s + o, 0.42, 0.2)) { s += o; ok = true; break; } }
      if (!ok) continue;
      const p = sd.spot(s, 0.42); sd.take(s, 0.6, 0);
      const yaw = yawOf(p.inx, p.inz) + (r() - 0.5) * 0.06, lean = (r() - 0.5) * 0.03;
      sc.add('pole', M4(p.x, p.y - 0.02, p.z, yaw, 1, 1, 1, lean, (r() - 0.5) * 0.02)); sc.add('hw', M4(p.x, p.y - 0.02, p.z, yaw));
      if (r() < 0.3) sc.add('xfmr', M4(p.x, p.y - 0.02, p.z, yaw));
      net.addObstacle(p.x - 0.2, p.z - 0.2, p.x + 0.2, p.z + 0.2, -1, 11);
      pts.push({ x: p.x, y: p.y, z: p.z, yaw, ix: p.inx, iz: p.inz, dx: p.dx, dz: p.dz, s });
      this.poleTops.push([p.x, p.y + POLE_H + 0.05, p.z]); this.poles++;
    }
    if (pts.length < 2) return;
    // pole space to world: +x toward the road (inx, inz), +z along the street
    const W = (q: typeof pts[number], lx: number, y: number): V3 => [q.x + q.ix * lx, q.y + y, q.z + q.iz * lx];
    const wire = (a: V3, b: V3, sag: number, rad: number, mat: THREE.Material, seg = 9, perch = false) => {
      const k = this.wires.kit((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, mat), w: WireSpan = { a, b, sag };
      const path: V3[] = []; for (let q = 0; q <= seg; q++) path.push(wireAt(w, q / seg));
      k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p))), seg * 2, rad, 3, false), null, '#ffffff');
      if (perch) this.spans.push(w);
    };
    for (let k = 0; k + 1 < pts.length; k++) {
      const A = pts[k], B = pts[k + 1], L = Math.hypot(A.x - B.x, A.z - B.z), sg0 = 0.012 * L + r() * 0.15;
      for (const [lx, y] of PRIMARY) wire(W(A, lx, y), W(B, lx, y), sg0, 0.011, wireMatAl, 9, true);
      wire(W(A, NEUTRAL[0], NEUTRAL[1]), W(B, NEUTRAL[0], NEUTRAL[1]), sg0 * 1.4, 0.016, wireMat, 9, true);
      wire(W(A, TELECOM[0], TELECOM[1]), W(B, TELECOM[0], TELECOM[1]), sg0 * 1.6, 0.027, wireMat, 9);
      if (r() < 0.5) wire(W(A, TELECOM[0], TELECOM[1] - 0.35), W(B, TELECOM[0], TELECOM[1] - 0.35), sg0 * 1.9, 0.018, wireMat, 9);
    }
    // service drops to the buildings behind the pole line and across the street
    const hit = (x: number, z: number, ux: number, uz: number, d0: number, d1: number) => { for (let d = d0; d < d1; d += 0.5) { const qx = x + ux * d, qz = z + uz * d; if (this.host.colliders.some(c => qx > c.x0 && qx < c.x1 && qz > c.z0 && qz < c.z1)) return d - 0.3; } return -1; };
    for (const P of pts) {
      const from = W(P, NEUTRAL[0] - 0.1, NEUTRAL[1] - 0.15);
      for (const along of [-5 - r() * 4, 5 + r() * 4]) {
        if (r() < 0.35) continue;
        const bx = P.x + P.dx * along, bz = P.z + P.dz * along, d = hit(bx, bz, -P.ix, -P.iz, 3, 14);
        if (d < 0) continue;
        wire(from, [bx - P.ix * d, P.y + 4.6 + r() * 1.2, bz - P.iz * d], 0.25, 0.012, wireMat, 6);
      }
      if (other && r() < 0.45) {
        const along = (r() - 0.5) * 10, bx = P.x + P.dx * along, bz = P.z + P.dz * along, d = hit(bx, bz, P.ix, P.iz, 19, 34);
        if (d > 0) wire(from, [bx + P.ix * d, P.y + 4.8 + r(), bz + P.iz * d], 0.5, 0.012, wireMat, 8);
      }
    }
    // guy wires on the two end poles, anchored on the sidewalk beyond them
    for (const [E, dir] of [[pts[0], -1], [pts[pts.length - 1], 1]] as [typeof pts[number], number][]) {
      const s = E.s + dir * 4.5; if (!sd.ok(s, 0.5, 0.1)) continue;
      const g = sd.spot(s, 0.5), top = W(E, 0, 10.0);
      wire(top, [g.x, g.y + 0.25, g.z], 0.02, 0.009, wireMat, 3);
      const k = this.wires.kit(g.x, g.z, vcMat('paint')); k.cyl(g.x, g.y + 0.9, g.z, 0.04, 0.04, 1.8, '#e8d23a', 8);   // yellow guard
    }
  }
  /** A cell tower disguised as a pine ("monopine") in a fenced compound, in the first suitable park. */
  cellTower(r: () => number) {
    const net = this.host.net, Gd = this.host.map.grid;
    const parks = this.host.map.blocks.filter((b: any) => b.kind === 'park' && !this.D.isMall(Gd.road + b.i * Gd.pitch + 30, Gd.road + b.j * Gd.pitch + 30, net));
    let spot: [number, number] | null = null;
    for (const b of parks) {
      const x0 = Gd.road + b.i * Gd.pitch, z0 = Gd.road + b.j * Gd.pitch;
      for (const [cx, cz] of [[x0 + 11, z0 + 11], [x0 + Gd.block - 11, z0 + 11], [x0 + 11, z0 + Gd.block - 11], [x0 + Gd.block - 11, z0 + Gd.block - 11]]) {
        const ok = [[-4, -4], [4, -4], [-4, 4], [4, 4], [0, 0]].every(([a, c]) => { const g = net.groundAt(cx + a, cz + c); return g && (g.kind === 'park' || g.kind === 'lot'); });
        if (ok) { spot = [cx, cz]; break; }
      }
      if (spot) break;
    }
    if (!spot) return;
    const [cx, cz] = spot, y = net.walkableAt(cx, cz, 0)?.y ?? 0.15, k = new Kit();
    // trunk, bark-brown, slightly tapered; antenna panels and a ring of fake branches
    k.cyl(cx, y + 14, cz, 0.45, 0.26, 28, shade('#5b4636', '#3d2f25'), 14);
    for (let q = 0; q < 3; q++) { const a = q / 3 * Math.PI * 2; k.box(cx + Math.cos(a) * 0.75, y + 24.5, cz + Math.sin(a) * 0.75, 0.15, 2.2, 0.4, '#8c958c', -a); }
    const rr = rng(911);
    for (let lv = 0; lv < 16; lv++) {
      const h = 9 + lv * 1.25, f = 1 - lv / 17, len = 1.2 + f * 4.2, n = 7 + Math.round(f * 5);
      for (let q = 0; q < n; q++) {
        const a = q / n * Math.PI * 2 + lv * 0.7 + rr() * 0.3, droop = 0.35 + rr() * 0.2;
        k.add(new THREE.ConeGeometry(0.5 + f * 0.6, len, 6).rotateZ(-Math.PI / 2).translate(len / 2, 0, 0), M4(cx, y + h, cz, -a, 1, 0.35, 1, 0, -droop), new THREE.Color().setHSL(0.3 + rr() * 0.04, 0.32, 0.17 + rr() * 0.05));
      }
    }
    k.add(new THREE.ConeGeometry(0.9, 3, 7), M4(cx, y + 29.2, cz), '#2c4a2a');
    // compound: equipment cabinets on a slab, gravel
    k.box(cx, y + 0.05, cz, 8, 0.1, 8, '#9b978d');
    for (const [a, c] of [[-2.2, 2.4], [-0.6, 2.4], [1.6, 2.2]]) { k.box(cx + a, y + 0.9, cz + c, 1.1, 1.6, 0.8, shade('#c4c6c0', '#8d8f8a')); k.box(cx + a, y + 1.75, cz + c, 1.2, 0.08, 0.9, '#9fa29c'); }
    k.box(cx + 2.5, y + 0.5, cz - 2.4, 0.9, 0.8, 0.6, shade('#a5aaa4'));
    const m = new THREE.Mesh(k.build(false), vcMat('matte')); m.castShadow = true; m.receiveShadow = true; this.scatter.root.add(m);
    // chain-link fence with posts
    const fk = new Kit(), fg: THREE.BufferGeometry[] = [];
    const c4: [number, number][] = [[-4, -4], [4, -4], [4, 4], [-4, 4]];
    for (let q = 0; q < 4; q++) {
      const [ax, az] = c4[q], [bx, bz] = c4[(q + 1) % 4];
      fg.push(wallQuad(cx + ax, cz + az, cx + bx, cz + bz, y, y + 2.4));
      for (let t = 0; t < 4; t++) fk.cyl(cx + ax + (bx - ax) * t / 4, y + 1.3, cz + az + (bz - az) * t / 4, 0.035, 0.035, 2.6, '#9da3a6', 8);
      fk.tube([[cx + ax, y + 2.45, cz + az], [cx + bx, y + 2.45, cz + bz]], 0.02, '#9da3a6', 2, 5);
      fk.tube([[cx + ax, y + 2.6, cz + az], [cx + bx, y + 2.6, cz + bz]], 0.006, '#777', 2, 3);   // barbed strand
    }
    const posts = new THREE.Mesh(fk.build(false), vcMat('steel')); this.scatter.root.add(posts);
    this.scatter.root.add(new THREE.Mesh(mergeGeometries(fg)!, chainLink()));
    net.addObstacle(cx - 4, cz - 4, cx + 4, cz + 4, -1, 30);
    this.host.colliders.push({ x0: cx - 4.1, z0: cz - 4.1, x1: cx + 4.1, z1: cz + 4.1 });
    this.poleTops.push([cx, y + 29.5, cz]);
    void r;
  }
  update(_dt: number) { const f = this.host.focus(); this.scatter.update(f.x, f.z); if (Math.abs(f.x - this.wires_lx) + Math.abs(f.z - this.wires_lz) > 20) { this.wires_lx = f.x; this.wires_lz = f.z; this.wires.update(f.x, f.z); } }
  wires_lx = 1e9; wires_lz = 1e9;
}
