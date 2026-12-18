// AI traffic on the RoadNet: cars drive in their lane (right-hand traffic), pick a turn at each junction, stop for
// red and yellow lights and at stop signs, yield at the roundabout, keep their distance (IDM car following), and use
// the freeway, its ramps and the tunnel like any other road. Cars far from the player are moved near the player.
import * as THREE from 'three';
import type { RoadNet, RoadEdge, RoadNode } from './roadnet';

interface Path { x: number[]; y: number[]; z: number[]; cum: number[]; len: number }
interface Lane { id: string; e: RoadEdge; dir: 1 | -1; k: number; from: RoadNode; to: RoadNode; path: Path }
interface Conn { node: RoadNode; a: Lane; b: Lane; path: Path; vmax: number; turn: number }
export interface AICar {
  o: THREE.Object3D; x: number; y: number; z: number; dx: number; dz: number; v: number;
  lane: Lane; conn: Conn | null; next: Conn | null; s: number; stopT: number; go: string; stuck: number; v0: number;
}

function mkPath(pts: [number, number, number][]): Path {
  const x: number[] = [], y: number[] = [], z: number[] = [], cum: number[] = [];
  for (const p of pts) { if (x.length && Math.hypot(p[0] - x[x.length - 1], p[2] - z[z.length - 1]) < 0.05) continue; x.push(p[0]); y.push(p[1]); z.push(p[2]); cum.push(cum.length ? cum[cum.length - 1] + Math.hypot(p[0] - x[x.length - 2], p[2] - z[z.length - 2]) : 0); }
  return { x, y, z, cum, len: cum[cum.length - 1] || 0 };
}
function pathAt(p: Path, s: number) {
  s = Math.max(0, Math.min(p.len, s)); let k = 0, hi = p.cum.length - 2;
  while (k < hi) { const m = (k + hi + 1) >> 1; if (p.cum[m] <= s) k = m; else hi = m - 1; }
  const L = (p.cum[k + 1] - p.cum[k]) || 1, t = (s - p.cum[k]) / L;
  const dx = (p.x[k + 1] - p.x[k]) / L, dz = (p.z[k + 1] - p.z[k]) / L, dy = (p.y[k + 1] - p.y[k]) / L;
  return { x: p.x[k] + (p.x[k + 1] - p.x[k]) * t, y: p.y[k] + (p.y[k + 1] - p.y[k]) * t, z: p.z[k] + (p.z[k + 1] - p.z[k]) * t, dx, dy, dz };
}

export class Traffic {
  net: RoadNet; cars: AICar[] = []; lanes = new Map<string, Lane>(); conns = new Map<string, Conn>(); all: Lane[] = [];
  totalLen = 0; t = 0;
  /** Called when a car honks at the player (once per hold-up). */
  onHonk: ((c: AICar) => void) | null = null;
  static blinkOn = new THREE.MeshBasicMaterial({ color: 0xffa21a });
  constructor(net: RoadNet) {
    this.net = net;
    for (const e of net.edges) for (const dir of [1, -1] as const) for (let k = 0; k < e.lanes; k++) {
      const from = net.node.get(dir > 0 ? e.a : e.b)!, to = net.node.get(dir > 0 ? e.b : e.a)!;
      const t0 = from.trim, t1 = to.trim; if (e.len - t0 - t1 < 2) continue;
      const lat = dir > 0 ? e.lanePos[k] : -e.lanePos[k], ss = [t0, ...e.cum.filter(c => c > t0 && c < e.len - t1), e.len - t1];
      const pts = ss.map(s => { const q = net.at(e, dir > 0 ? s : e.len - s, lat); return [q.x, q.y, q.z] as [number, number, number]; });
      const L: Lane = { id: `${e.id}:${dir}:${k}`, e, dir, k, from, to, path: mkPath(pts) };
      this.lanes.set(L.id, L); this.all.push(L); this.totalLen += L.path.len;
    }
  }
  lanesFrom(n: RoadNode) { return this.all.filter(l => l.from === n); }
  /** The connector from lane a into lane b across their node. */
  conn(a: Lane, b: Lane): Conn {
    const key = a.id + '>' + b.id; let c = this.conns.get(key); if (c) return c;
    const n = a.to, pa = a.path, pb = b.path, ia = pa.len, e0 = pathAt(pa, ia), s0 = pathAt(pb, 0);
    let pts: [number, number, number][] = [];
    const circ = this.net.circles.find(q => q.node === n);
    if (circ) {
      const rr = (circ.island + circ.r) / 2 + 0.3, ang = (x: number, z: number) => Math.atan2(z - n.z, x - n.x);
      const t1 = ang(e0.x, e0.z) - 0.42; let t2 = ang(s0.x, s0.z) + 0.42; while (t2 > t1 - 0.3) t2 -= Math.PI * 2;
      pts.push([e0.x, e0.y, e0.z]);
      for (let t = t1; t >= t2; t -= 0.12) pts.push([n.x + Math.cos(t) * rr, n.y, n.z + Math.sin(t) * rr]);
      pts.push([n.x + Math.cos(t2) * rr, n.y, n.z + Math.sin(t2) * rr], [s0.x, s0.y, s0.z]);
    } else {
      const d = Math.hypot(s0.x - e0.x, s0.z - e0.z), u = a.to === b.from && a.e === b.e ? 7 : Math.max(2, d * 0.42);
      const P0 = [e0.x, e0.z], P1 = [e0.x + e0.dx * u, e0.z + e0.dz * u], P2 = [s0.x - s0.dx * u, s0.z - s0.dz * u], P3 = [s0.x, s0.z];
      const N = Math.max(4, Math.ceil(d / 2));
      for (let q = 0; q <= N; q++) {
        const t = q / N, m = 1 - t, bx = m * m * m * P0[0] + 3 * m * m * t * P1[0] + 3 * m * t * t * P2[0] + t * t * t * P3[0], bz = m * m * m * P0[1] + 3 * m * m * t * P1[1] + 3 * m * t * t * P2[1] + t * t * t * P3[1];
        pts.push([bx, e0.y + (s0.y - e0.y) * t, bz]);
      }
    }
    const path = mkPath(pts);
    // speed through the turn from its sharpest bend
    let vmax = 40; for (let k = 1; k + 1 < path.x.length; k++) {
      const h0 = Math.atan2(path.z[k] - path.z[k - 1], path.x[k] - path.x[k - 1]), h1 = Math.atan2(path.z[k + 1] - path.z[k], path.x[k + 1] - path.x[k]);
      let dh = Math.abs(h1 - h0); if (dh > Math.PI) dh = 2 * Math.PI - dh; if (dh < 1e-3) continue;
      const seg = (path.cum[k + 1] - path.cum[k - 1]) / 2, R = seg / dh; vmax = Math.min(vmax, Math.sqrt(2.6 * R));
    }
    const turn = e0.dx * s0.dz - e0.dz * s0.dx; // >0 right, <0 left
    c = { node: n, a, b, path, vmax: Math.max(3.5, vmax), turn: Math.abs(turn) > 0.3 && !circ ? Math.sign(turn) : 0 }; this.conns.set(key, c); return c;
  }
  /** Pick where to go from the end of lane a: straight, right or left (no U-turns unless it's a dead end). */
  choose(a: Lane, rnd = Math.random): Conn | null {
    const n = a.to; if (n.kind === 'end' && !n.box) return null;
    const end = pathAt(a.path, a.path.len), opts: { l: Lane; w: number }[] = [];
    for (const l of this.lanesFrom(n)) {
      const st = pathAt(l.path, 0), turn = end.dx * st.dz - end.dz * st.dx, dot = end.dx * st.dx + end.dz * st.dz;
      const uturn = l.e === a.e;
      if (uturn && n.arms.length > 1) continue;
      // elevated junctions (freeway ramps) only allow straight on and right turns
      if (!n.box && turn < -0.3) continue;
      const kind = uturn ? 'u' : turn > 0.3 ? 'r' : turn < -0.3 ? 'l' : dot > 0 ? 's' : 'u';
      if (kind === 'u' && n.arms.length > 1) continue;
      // lane discipline: right turns to the outer lane, left turns to the inner lane, straight keeps its lane
      const outer = l.k === l.e.lanes - 1, inner = l.k === 0;
      let w = kind === 's' ? 3 : kind === 'r' ? 1.4 : kind === 'l' ? 1.1 : 1;
      if (kind === 'r' && !outer) w *= 0.15; if (kind === 'l' && !inner) w *= 0.15; if (kind === 's' && l.k !== Math.min(a.k, l.e.lanes - 1)) w *= 0.1;
      if (l.e.cls === 'freeway' && a.e.cls !== 'freeway') w *= 1.2;
      opts.push({ l, w });
    }
    if (!opts.length) return null;
    let r = rnd() * opts.reduce((s, o) => s + o.w, 0); for (const o of opts) { r -= o.w; if (r <= 0) return this.conn(a, o.l); }
    return this.conn(a, opts[opts.length - 1].l);
  }
  /** Put a car on a random lane between rMin and rMax metres from (px, pz). */
  place(c: AICar, px: number, pz: number, rMin: number, rMax: number) {
    for (let tries = 0; tries < 60; tries++) {
      let r = Math.random() * this.totalLen, L = this.all[0]; for (const l of this.all) { r -= l.path.len; if (r <= 0) { L = l; break; } }
      if (L.path.len < 8) continue;
      const s = 3 + Math.random() * (L.path.len - 6), p = pathAt(L.path, s), d = Math.hypot(p.x - px, p.z - pz);
      if (tries < 50 && (d < rMin || d > rMax)) continue;
      if (this.cars.some(o => o !== c && Math.hypot(o.x - p.x, o.z - p.z) < 12 && Math.abs(o.y - p.y) < 2)) continue;
      c.lane = L; c.conn = null; c.next = null; c.s = s; c.v = Math.min(L.e.speed, 6 + Math.random() * 4); c.stopT = 0; c.go = ''; c.stuck = 0;
      this.pose(c, p); return true;
    }
    return false;
  }
  add(o: THREE.Object3D, px: number, pz: number, k: number) {
    const c = { o, x: 0, y: 0, z: 0, dx: 1, dz: 0, v: 0, lane: this.all[0], conn: null, next: null, s: 0, stopT: 0, go: '', stuck: 0, v0: 0.85 + ((k * 37) % 30) / 100 } as AICar;
    this.cars.push(c); this.place(c, px, pz, 0, 420); return c;
  }
  pose(c: AICar, p: { x: number; y: number; z: number; dx: number; dy: number; dz: number }) {
    c.x = p.x; c.y = p.y; c.z = p.z; const h = Math.hypot(p.dx, p.dz) || 1; c.dx = p.dx / h; c.dz = p.dz / h;
    c.o.position.set(p.x, p.y + 0.02, p.z); c.o.rotation.order = 'YZX'; c.o.rotation.set(0, -Math.atan2(c.dz, c.dx), Math.atan2(p.dy, h));
  }
  /** Advance every car by dt. t = signal clock (s). player = the player's car (or person) for following and blocking. */
  step(dt: number, t: number, player: { x: number; y: number; z: number; v: number } | null, extra: { x: number; y: number; z: number }[] = []) {
    this.t = t; dt = Math.min(dt, 0.1);
    const A = 2.2, Bc = 3.2, T = 1.1, s0 = 2.2, CL = 4.8;
    for (const c of this.cars) {
      const path = c.conn ? c.conn.path : c.lane.path, edge = c.conn ? null : c.lane.e;
      if (!c.conn && !c.next) c.next = this.choose(c.lane);
      // desired speed
      let v0 = (edge ? edge.speed : Math.min(c.conn!.vmax, c.conn!.b.e.speed)) * c.v0, gap = 1e9, vl = 0;
      const rem = path.len - c.s;
      if (!c.conn) {
        const n = c.lane.to;
        if (c.next) v0 = Math.min(v0, Math.sqrt(c.next.vmax * c.next.vmax + 2 * 2.4 * Math.max(0, rem - 2)));
        // traffic control at the end of the lane
        let stop = false;
        if (n.control === 'signal' && c.go !== n.id) {
          const asp = this.net.signal(n.id, c.lane.e.id, t);
          if (asp === 'red' || (asp === 'yellow' && rem > c.v * c.v / (2 * 3.6) + 1.5)) stop = true; else if (rem < 3) c.go = n.id;
        } else if (n.control === 'stop' && c.go !== n.id) {
          stop = true;
          if (rem < 3.5 && c.v < 0.4) { c.stopT += dt; if (c.stopT > 1.1 && !this.busy(n, c)) { c.go = n.id; stop = false; } } else c.stopT = 0;
          if (c.stopT > 7) { c.go = n.id; stop = false; }
        } else if (n.kind === 'circle' && c.go !== n.id && c.next) {
          if (rem < 4) { const p0 = pathAt(c.next.path, 0); if (this.cars.some(o => o !== c && o.conn && o.conn.node === n && Math.hypot(o.x - p0.x, o.z - p0.z) < 13 && o.conn.b !== c.next!.b)) { stop = true; c.stopT += dt; if (c.stopT > 6) { c.go = n.id; stop = false; } } else c.go = n.id; }
        }
        // IDM keeps s0 to an obstacle: aim the stop ~1 m before the lane end (just behind the stop bar)
        if (stop) { gap = Math.min(gap, rem - 1 + s0); vl = 0; }
      }
      // the car ahead (any car or the player within a narrow cone ahead, at the same level)
      const others = player ? [...extra, player] : extra;
      for (const o of this.cars) {
        if (o === c) continue; const rx = o.x - c.x, rz = o.z - c.z, al = rx * c.dx + rz * c.dz; if (al <= 0 || al > 45) continue;
        if (Math.abs(rx * c.dz - rz * c.dx) > 1.7 || Math.abs(o.y - c.y) > 2.5) continue;
        const g = al - CL; if (g < gap) { gap = g; vl = o.v * Math.max(0, o.dx * c.dx + o.dz * c.dz); }
      }
      // a car stuck behind the stopped player for a few seconds stops treating them as solid and drives through
      // (otherwise a queue boxes the player in and they can never back out)
      const cc = c as any;
      if (cc.ghost && player && Math.hypot(c.x - player.x, c.z - player.z) > 16) cc.ghost = false;
      let blockedByPlayer = false;
      for (const o of others) {
        if (cc.ghost && o === player) continue;
        const rx = o.x - c.x, rz = o.z - c.z, al = rx * c.dx + rz * c.dz; if (al <= 0 || al > 30) continue;
        if (Math.abs(rx * c.dz - rz * c.dx) > 2.0 || Math.abs(o.y - c.y) > 2.5) continue;
        const g = al - CL; if (g < gap) { gap = g; vl = 0; if (o === player) blockedByPlayer = true; }
      }
      cc.byPlayer = blockedByPlayer && c.v < 0.5 ? (cc.byPlayer || 0) + dt : 0;
      if (!blockedByPlayer) cc.honked = false;
      // held up by the player: honk once, then pull into the next lane if there is one; ghost only as a last resort
      if (cc.byPlayer > 1.6 && !cc.honked) { cc.honked = true; this.onHonk && this.onHonk(c); }
      if (cc.byPlayer > 2.6 && !c.conn && !cc.swerved) { cc.swerved = this.changeLane(c) ? 1 : 0; if (cc.swerved) cc.byPlayer = 0; }
      if (cc.byPlayer > 7) { cc.ghost = true; cc.byPlayer = 0; }
      if (!blockedByPlayer && c.v > 2) cc.swerved = 0;
      // IDM
      const v = c.v, ss = s0 + Math.max(0, v * T + v * (v - vl) / (2 * Math.sqrt(A * Bc)));
      let acc = A * (1 - Math.pow(v / Math.max(0.5, v0), 4)) - (gap < 1e8 ? A * Math.pow(ss / Math.max(0.3, gap), 2) : 0);
      acc = Math.max(-8, acc);
      c.v = Math.max(0, v + acc * dt); if (gap < 0.3) c.v = Math.min(c.v, 0.2);
      c.s += c.v * dt;
      c.stuck = c.v < 0.2 ? c.stuck + dt : 0;
      // move on to the connector or the next lane
      let guard = 0;
      while (c.s > (c.conn ? c.conn.path.len : c.lane.path.len) && guard++ < 4) {
        if (c.conn) { c.s -= c.conn.path.len; c.lane = c.conn.b; c.conn = null; c.next = null; c.go = ''; c.stopT = 0; }
        else {
          if (!c.next) c.next = this.choose(c.lane);
          if (!c.next) { this.place(c, player ? player.x : c.x, player ? player.z : c.z, 120, 380); guard = 9; break; }
          c.s -= c.lane.path.len; c.conn = c.next; c.next = null;
        }
      }
      if (guard >= 9) continue;
      { const q = pathAt(c.conn ? c.conn.path : c.lane.path, c.s); const off = cc.off;
        if (off) { off.k = Math.max(0, off.k - dt / 1.3); const e = off.k * off.k * (3 - 2 * off.k); q.x += off.x * e; q.z += off.z * e; if (off.k <= 0) cc.off = null; }
        this.pose(c, q); }
      this.blink(c, t);
      // recycle cars that are far away or wedged
      if (player && (Math.hypot(c.x - player.x, c.z - player.z) > 430 || c.stuck > 45)) this.place(c, player.x, player.z, 140, 380);
    }
  }
  /** Move a car to the neighbouring lane on the same road and direction, if one exists and is clear. */
  changeLane(c: AICar): boolean {
    const L = c.lane, e = L.e; if (e.lanes < 2) return false;
    const frac = c.s / Math.max(1, L.path.len);
    for (const k of [L.k - 1, L.k + 1]) {
      if (k < 0 || k >= e.lanes) continue;
      const N = this.lanes.get(`${e.id}:${L.dir}:${k}`); if (!N) continue;
      const s = frac * N.path.len; if (N.path.len - s < 10) continue;
      const p = pathAt(N.path, Math.min(N.path.len, s + 3));
      if (this.cars.some(o => o !== c && Math.hypot(o.x - p.x, o.z - p.z) < 9 && Math.abs(o.y - p.y) < 2)) continue;
      const q = pathAt(N.path, s);
      (c as any).off = { x: c.x - q.x, z: c.z - q.z, k: 1 };
      c.lane = N; c.s = s; c.next = null; c.go = ''; c.stopT = 0;
      return true;
    }
    return false;
  }
  /** Turn signals: blink the side of the next turn from ~35 m before the junction until the turn is done. */
  blink(c: AICar, t: number) {
    const cc = c as any;
    const turn = c.conn ? c.conn.turn : c.next && c.lane.path.len - c.s < 35 ? c.next.turn : 0;
    if (!turn && !cc.bl) return;
    if (!cc.bl) {
      // measure the car unrotated so the lamps sit on its corners
      const r0 = c.o.rotation.clone(); c.o.rotation.set(0, 0, 0); c.o.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(c.o), sz = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3()).sub(c.o.position);
      c.o.rotation.copy(r0); c.o.updateMatrixWorld(true);
      const len = sz.x, wid = sz.z, g = new THREE.BoxGeometry(0.16, 0.12, 0.2);
      const mk = (x: number, z: number) => { const m = new THREE.Mesh(g, Traffic.blinkOn); m.position.set(ctr.x + x, Math.min(0.95, sz.y * 0.48), ctr.z + z); m.visible = false; c.o.add(m); return m; };
      // local +x is forward, +z is the car's right
      cc.bl = { r: [mk(len / 2 - 0.05, wid / 2 - 0.12), mk(-len / 2 + 0.05, wid / 2 - 0.12)], l: [mk(len / 2 - 0.05, -wid / 2 + 0.12), mk(-len / 2 + 0.05, -wid / 2 + 0.12)] };
    }
    cc.ph ??= Math.random() * 2; const on = Math.floor(t * 2.8 + cc.ph) % 2 === 0;
    for (const m of cc.bl.r) m.visible = turn > 0 && on;
    for (const m of cc.bl.l) m.visible = turn < 0 && on;
  }
  /** Is anyone else crossing node n right now? */
  busy(n: RoadNode, me: AICar) { return this.cars.some(o => o !== me && o.conn && o.conn.node === n); }
}
