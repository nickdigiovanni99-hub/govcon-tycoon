// The 3D city's road graph (docs/city-plan.md, "The road network"): the grid roads plus the authored freeway,
// ramps, tunnel, roundabout and bridges of src/config/cityplan.ts. Everything that drives, walks or draws roads
// asks this module where the surfaces are. World units are metres, +x east, +z north, y up.
import type { CityMap } from '../city3d';
import { planFor, airportLayout, type CityPlan, type RoadClass } from '../../config/cityplan';

export interface RoadArm { edge: RoadEdge; end: 'a' | 'b'; ux: number; uz: number }
export interface RoadNode {
  id: string; x: number; z: number; y: number; kind: 'junction' | 'circle' | 'end'; control: 'signal' | 'stop' | 'none';
  /** Grid indices for grade junctions (road column i, road row j); -1 for authored nodes. */
  i: number; j: number;
  /** Edges that meet here, with the outward direction of each. */
  arms: RoadArm[];
  /** Signal phase offset in seconds (green waves along the avenues). */
  offset: number;
  /** Distance from the node centre to the stop bar / where lanes end (m). */
  trim: number;
  /** Elevated or authored nodes have no junction box at grade. */
  box: boolean;
}
export interface RoadEdge {
  id: string; a: string; b: string;
  /** Polyline from node a to node b, each point [x, y, z]. */
  pts: [number, number, number][];
  lanes: number; width: number;
  cls: RoadClass; struct: 'grade' | 'bridge' | 'viaduct' | 'tunnel'; name: string;
  /** Lateral offsets (m, to the right of the direction of travel) of the lane centres of one direction. */
  lanePos: number[];
  /** Half-width of the raised median (0 = painted centre line). */
  median: number;
  /** Speed limit for AI (m/s). */
  speed: number;
  /** Horizontal length and cumulative distances along pts. */
  len: number; cum: number[];
  /** For tunnels: along-distance range [s0, s1] that is covered (outside it the trench is open). */
  cover?: [number, number];
  /** Grid edge key, for grade roads: 'h' row j from column i to i+1, 'v' column i from row j to j+1. */
  grid?: [number, number, 'h' | 'v'];
}
export type Ground = { kind: 'sidewalk' | 'lot' | 'park' | 'plaza' | 'mega' | 'mall' | 'riverwalk' | 'fill' | 'island'; y: number };
export interface RoadNet {
  nodes: RoadNode[]; edges: RoadEdge[];
  /** Height of the drivable surface under (x, z) nearest to yHint, or null where a car cannot be (water, walls, the Mall,
   *  a drop or climb of more than 0.8 m from yHint: barriers, trench walls and viaduct edges read as walls). */
  surfaceAt(x: number, z: number, yHint: number): { y: number; edge: RoadEdge | null } | null;
  /** Walkable surface for people (sidewalks, plazas, parks, crosswalks, bridge sidewalks, the riverwalk; never freeways,
   *  ramps or tunnels). Grade streets are walkable too (kind 'road') so a person can cross mid-block. */
  walkableAt(x: number, z: number, yHint: number): { y: number; kind: string } | null;
  /** Signal aspect for traffic arriving at a node along an edge, at sim time t seconds. */
  signal(nodeId: string, fromEdgeId: string, t: number): 'green' | 'yellow' | 'red';
  // ---- helpers for the road, traffic, vehicle and on-foot modules ----
  plan: CityPlan; W: number; H: number; waterY: number;
  node: Map<string, RoadNode>; edge: Map<string, RoadEdge>;
  /** Point and horizontal heading at along-distance s on an edge (from a), shifted `lat` metres to the right of a→b. */
  at(e: RoadEdge, s: number, lat?: number): { x: number; y: number; z: number; dx: number; dz: number };
  /** What the ground is at (x, z), ignoring roads: null for water and outside the map. */
  groundAt(x: number, z: number): Ground | null;
  /** True where (x, z) is open water (no bridge or deck considered). */
  isWater(x: number, z: number): boolean;
  /** Underside of the lowest structure above height y at (x, z) (viaduct girders, ramp decks, tunnel ceiling), or null. Cameras use it. */
  ceilingAt(x: number, z: number, y: number): number | null;
  /** Register something solid (lamp post, pier) for surfaceAt between heights y0 and y1. */
  addObstacle(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number): void;
  /** Superblocks: the kerbed areas whose outer 4 m is sidewalk. */
  blocks: SuperBlock[];
  waterRects: [number, number, number, number][];
  mallRect: [number, number, number, number] | null; mallNotch: [number, number, number, number] | null;
  circles: { x: number; z: number; r: number; island: number; node: RoadNode; name: string }[];
  /** x range of the river (the whole column is water, bridges cross it), or null. */
  riverX: [number, number] | null;
  /** [cars] the airport south of the map (plan.airport): its layout, or null */
  airport: ReturnType<typeof airportLayout> | null;
}
export interface SuperBlock {
  x0: number; z0: number; x1: number; z1: number;
  kind: 'block' | 'mega' | 'mall' | 'fill';
  /** Rectangular notch cut from the outline (the Mall's tunnel trench). */
  notch?: [number, number, number, number];
  /** Corners [x0z0, x1z0, x1z1, x0z1] that a roundabout cuts: circle centre and radius. */
  cut?: ({ x: number; z: number; r: number } | null)[];
  /** No street furniture (fills under ramps, pocket plazas). */
  bare?: boolean;
  /** [cars] an airport block (beyond the map edge) */
  air?: boolean;
}

export const SIDEWALK = 4;          // sidewalk width inside each block edge (the kerb is the block edge)
export const KERB = 0.15;           // kerb height
export const CYCLE = 60;            // signal cycle: 25 s green, 4 s yellow, 1 s all-red per direction

const smooth = (pts: [number, number][], win: number) => {
  // moving average of y over a window (m) of a profile sampled as [s, y]; keeps the end values
  return pts.map(([s, y], k) => {
    if (k === 0 || k === pts.length - 1) return [s, y] as [number, number];
    let sum = 0, n = 0; for (const [s2, y2] of pts) if (Math.abs(s2 - s) <= win / 2) { sum += y2; n++; }
    return [s, sum / n] as [number, number];
  });
};
const lerpProfile = (keys: [number, number][], s: number) => {
  if (s <= keys[0][0]) return keys[0][1];
  for (let k = 1; k < keys.length; k++) if (s <= keys[k][0]) { const [s0, y0] = keys[k - 1], [s1, y1] = keys[k]; return y0 + (y1 - y0) * (s - s0) / (s1 - s0); }
  return keys[keys.length - 1][1];
};

export function buildRoadNet(map: CityMap): RoadNet {
  const plan = planFor(map), Gd = map.grid, P = Gd.pitch, R = Gd.road, B = Gd.block;
  const W = R + Gd.cols * P, H = R + Gd.rows * P, waterY = -3;
  const river = map.river && map.river.x1 > 0 ? map.river : null;
  const blockAt = new Map<string, CityMap['blocks'][number]>(); for (const b of map.blocks) blockAt.set(b.i + ',' + b.j, b);
  const out = (i: number, j: number) => i < 0 || j < 0 || i >= Gd.cols || j >= Gd.rows;
  const wet = (i: number, j: number) => out(i, j) || blockAt.get(i + ',' + j)?.kind === 'water';
  const megaR = map.megas.map(m => [R + m.i0 * P, R + m.j0 * P, m.i1 * P + P, m.j1 * P + P] as [number, number, number, number]);
  const inR = (x: number, z: number, r: number[], pad = 0) => x > r[0] - pad && x < r[2] + pad && z > r[1] - pad && z < r[3] + pad;
  const mall = plan.mall, mallRect = mall ? [R + mall.i0 * P, R + mall.j0 * P, mall.i1 * P + P, mall.j1 * P + P] as [number, number, number, number] : null;
  const tun = plan.tunnel, fw = plan.freeway;
  const tunX = tun ? tun.col * P + R / 2 : 0;
  // the tunnel's open trench in the Mall: from the Mall's south kerb to the south portal
  const portalS = tun && mallRect ? mallRect[1] + 67 : 0, portalN = tun ? (tun.toRow - 1) * P + R : 0;
  const mallNotch = tun && mallRect ? [tunX - 8, mallRect[1], tunX + 8, portalS] as [number, number, number, number] : null;

  // ---------- water ----------
  const waterRects: [number, number, number, number][] = [];
  for (const b of map.blocks) if (b.kind === 'water') {
    const x0 = R + b.i * P, z0 = R + b.j * P;
    const ext = (i: number, j: number) => (wet(i, j) ? (out(i, j) ? 400 : R) : 0);
    const br = (row: number) => !!river && plan.bridges.some(q => q.row === row) && x0 + B > river.x0 && x0 < river.x1;
    waterRects.push([x0 - ext(b.i - 1, b.j), z0 - (br(b.j) ? 0 : ext(b.i, b.j - 1)), x0 + B + ext(b.i + 1, b.j), z0 + B + (br(b.j + 1) ? 0 : ext(b.i, b.j + 1))]);
  }
  const isWater = (x: number, z: number) => waterRects.some(r => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]);
  const rw = plan.riverwalk && river ? plan.riverwalk : null;

  // ---------- nodes and edges ----------
  const nodes: RoadNode[] = [], edges: RoadEdge[] = [], node = new Map<string, RoadNode>(), edge = new Map<string, RoadEdge>();
  const addNode = (id: string, x: number, z: number, y: number, i = -1, j = -1, box = true) => {
    const n: RoadNode = { id, x, z, y, kind: 'junction', control: 'none', i, j, arms: [], offset: 0, trim: 9, box }; nodes.push(n); node.set(id, n); return n;
  };
  const gid = (i: number, j: number) => `g${i}_${j}`;
  const inMall = (x: number, z: number) => !!mallRect && inR(x, z, mallRect, -0.5);
  const rampCols = new Set(plan.ramps.map(r => r.col));
  const rampOver = (i: number, j: number) => plan.ramps.some(r => r.col === i && fw && j > fw.row && j < r.toRow);
  for (let i = 0; i <= Gd.cols; i++) for (let j = 0; j <= Gd.rows; j++) {
    const x = i * P + R / 2, z = j * P + R / 2;
    if (megaR.some(r => inR(x, z, r, -1)) || inMall(x, z)) continue;
    if (wet(i - 1, j - 1) && wet(i, j - 1) && wet(i - 1, j) && wet(i, j)) continue;
    if (river && x > river.x0 && x < river.x1) continue;
    addNode(gid(i, j), x, z, 0, i, j);
  }
  const SPEED: Record<RoadClass, number> = { local: 11, avenue: 13.5, parkway: 16, freeway: 24, ramp: 14 };
  const LANES: Record<RoadClass, number[]> = { local: [1.85], avenue: [1.8, 5.1], parkway: [3.15, 6.45], freeway: [2.7, 6.3, 9.9], ramp: [2.6] };
  const addEdge = (id: string, a: string, b: string, pts: [number, number, number][], cls: RoadClass, struct: RoadEdge['struct'], name: string, o: Partial<RoadEdge> = {}) => {
    const cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][2] - pts[k - 1][2]));
    const lanePos = o.lanePos || LANES[cls];
    const e: RoadEdge = { id, a, b, pts, lanes: lanePos.length, width: R, cls, struct, name, lanePos, median: 0, speed: SPEED[cls], len: cum[cum.length - 1], cum, ...o };
    edges.push(e); edge.set(id, e); return e;
  };
  const removed = new Set(plan.removed.map(k => k.join(',')));
  const bridgeRows = new Map(plan.bridges.map(q => [q.row, q.name]));
  const hump = (s: number) => (s > R / 2 && s < P - R / 2 ? 1.2 * Math.sin(Math.PI * (s - R / 2) / B) : 0);
  for (let i = 0; i <= Gd.cols; i++) for (let j = 0; j <= Gd.rows; j++) {
    for (const dir of ['h', 'v'] as const) {
      const i2 = dir === 'h' ? i + 1 : i, j2 = dir === 'v' ? j + 1 : j;
      const A = node.get(gid(i, j)), Bn = node.get(gid(i2, j2)); if (!A || !Bn) continue;
      if (removed.has([i, j, dir].join(','))) continue;
      const mx = (A.x + Bn.x) / 2, mz = (A.z + Bn.z) / 2;
      if (megaR.some(r => inR(mx, mz, r, -1)) || inMall(mx, mz)) continue;
      // the road between two wet blocks is open water, except the river bridges
      const crossesRiver = !!river && dir === 'h' && mx > river.x0 && mx < river.x1;
      const bridge = crossesRiver && bridgeRows.has(j);
      const sides = dir === 'h' ? [[i, j - 1], [i, j]] : [[i - 1, j], [i, j]];
      if (!bridge && sides.every(([a, b]) => wet(a, b))) continue;
      if (crossesRiver && !bridge) continue;
      if (dir === 'v' && rampCols.has(i) && fw && j >= fw.row && plan.ramps.some(r => r.col === i && j < r.toRow)) continue;
      if (dir === 'v' && tun && i === tun.col && j >= tun.fromRow && j < tun.toRow) continue;
      let cls: RoadClass = 'local';
      if (dir === 'h' && plan.avenueRows.includes(j)) cls = 'avenue';
      if (dir === 'v' && plan.avenueCols.includes(i)) cls = 'avenue';
      if (dir === 'v' && plan.parkwayCols.includes(i)) cls = 'parkway';
      const name = bridge ? bridgeRows.get(j)! : dir === 'h' ? plan.rowName(j, mx) : plan.colName(i);
      let pts: [number, number, number][] = [[A.x, 0, A.z], [Bn.x, 0, Bn.z]];
      if (bridge) { pts = []; for (let s = 0; s <= P + 0.01; s += 3) pts.push([A.x + s, hump(s), A.z]); }
      const o: Partial<RoadEdge> = { grid: [i, j, dir] };
      if (cls === 'parkway') o.median = 1.5;
      if (fw && dir === 'h' && j === fw.row) { o.median = 1.5; o.lanePos = [3.45]; }
      addEdge(`${dir}${i}_${j}`, A.id, Bn.id, pts, cls, bridge ? 'bridge' : 'grade', name, o);
    }
  }
  // freeway viaduct with its ramp junctions
  if (fw) {
    const z = fw.row * P + R / 2, xs = [0, ...plan.ramps.map(r => r.col * P + R / 2).sort((a, b) => a - b), W];
    const ids = xs.map((x, k) => { const n = addNode(k === 0 ? 'fwW' : k === xs.length - 1 ? 'fwE' : 'fn' + k, x, z, fw.y, -1, -1, false); n.trim = 16; if (k === 0 || k === xs.length - 1) { n.kind = 'end'; n.trim = 0; } return n.id; });
    for (let k = 0; k + 1 < ids.length; k++) addEdge('fw' + k, ids[k], ids[k + 1], [[xs[k], fw.y, z], [xs[k + 1], fw.y, z]], 'freeway', 'viaduct', fw.name, { width: fw.width, median: 0.6 });
    plan.ramps.forEach(rp => {
      const x = rp.col * P + R / 2, top = ids[xs.indexOf(x)], foot = node.get(gid(rp.col, rp.toRow)); if (!foot || !top) return;
      const zDeck = z + fw.width / 2, zo0 = rp.overRow * P, zo1 = rp.overRow * P + R, zFoot = rp.toRow * P;
      const keys: [number, number][] = [[z, fw.y], [zDeck, fw.y], [zo0 - 2, 6.1], [zo1 + 2, 5.6], [zFoot, 0], [foot.z, 0]];
      let prof: [number, number][] = []; for (let s = z; s <= foot.z + 0.01; s += 2) prof.push([s, lerpProfile(keys, s)]);
      prof = smooth(prof, 14);
      addEdge('ramp' + rp.col, top, foot.id, prof.map(([s, y]) => [x, y, s] as [number, number, number]), 'ramp', 'viaduct', rp.name, { width: 16, median: 0.4 });
    });
  }
  // the tunnel
  if (tun) {
    const A = node.get(gid(tun.col, tun.fromRow)), Bn = node.get(gid(tun.col, tun.toRow));
    if (A && Bn) {
      const zs = A.z + R / 2, ze = Bn.z - R / 2, low = tun.low;
      const keys: [number, number][] = [[A.z, 0], [zs, 0], [portalS, -5.5], [portalS + 24, low], [portalN - 22, low], [portalN, -5.5], [ze, 0], [Bn.z, 0]];
      let prof: [number, number][] = []; for (let s = A.z; s <= Bn.z + 0.01; s += 2) prof.push([s, lerpProfile(keys, s)]);
      prof = smooth(prof, 12).map(([s, y]) => [s, s < zs + 1 || s > ze - 1 ? 0 : y] as [number, number]);
      addEdge('tunnel' + tun.col, A.id, Bn.id, prof.map(([s, y]) => [tunX, y, s] as [number, number, number]), 'local', 'tunnel', tun.name, { width: 14, speed: 13, cover: [portalS - A.z, portalN - A.z] });
    }
  }
  // [cars] the airport: an avenue south from the map edge, then the terminal drive west along the curb
  const ap = plan.airport ? airportLayout(plan.airport, P, R) : null;
  if (ap && plan.airport) {
    const top = node.get(gid(plan.airport.col, 0));
    if (top) {
      const nN = addNode('apN', ap.accessX, ap.frontZ, 0), nW = addNode('apW', ap.endX, ap.frontZ, 0);
      addEdge('ap0', nN.id, top.id, [[nN.x, 0, nN.z], [top.x, 0, top.z]], 'avenue', 'grade', plan.airport.road);
      addEdge('ap1', nW.id, nN.id, [[nW.x, 0, nW.z], [nN.x, 0, nN.z]], 'avenue', 'grade', plan.airport.drive);
    }
  }
  // arms, kinds and controls
  for (const e of edges) {
    const A = node.get(e.a)!, Bn = node.get(e.b)!, p0 = e.pts[0], p1 = e.pts[1], q0 = e.pts[e.pts.length - 1], q1 = e.pts[e.pts.length - 2];
    const la = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) || 1, lb = Math.hypot(q1[0] - q0[0], q1[2] - q0[2]) || 1;
    A.arms.push({ edge: e, end: 'a', ux: (p1[0] - p0[0]) / la, uz: (p1[2] - p0[2]) / la });
    Bn.arms.push({ edge: e, end: 'b', ux: (q1[0] - q0[0]) / lb, uz: (q1[2] - q0[2]) / lb });
  }
  // junctions left with no road at all (under a ramp) are not junctions
  for (let k = nodes.length - 1; k >= 0; k--) if (!nodes[k].arms.length) { node.delete(nodes[k].id); nodes.splice(k, 1); }
  const circles: RoadNet['circles'] = [];
  for (const c of plan.circles) { const n = node.get(gid(c.col, c.row)); if (n) { n.kind = 'circle'; n.trim = c.r + 3; circles.push({ x: n.x, z: n.z, r: c.r, island: c.island, node: n, name: c.name }); } }
  for (const n of nodes) {
    if (!n.box) continue;
    if (n.arms.length === 1) n.kind = 'end';
    if (n.kind !== 'junction') continue;
    const major = n.arms.some(a => a.edge.cls === 'avenue' || a.edge.cls === 'parkway' || a.edge.cls === 'ramp');
    // a 2-arm node is a bend or a pass-through: no control. Otherwise avenues get signals, locals all-way stops.
    if (n.arms.length >= 3) { n.control = major ? 'signal' : 'stop'; n.trim = 13.5; }
    else n.trim = 9;
    n.offset = ((n.x * 0.11 + n.z * 0.07) % CYCLE + CYCLE) % CYCLE;
  }

  // ---------- superblocks (kerbed areas) ----------
  const blocks: SuperBlock[] = [];
  const cutFor = (x: number, z: number) => { for (const c of circles) if (Math.hypot(c.x - x, c.z - z) < c.r + 0.01) return { x: c.x, z: c.z, r: c.r }; return null; };
  const corners = (r: number[]) => [cutFor(r[0], r[1]), cutFor(r[2], r[1]), cutFor(r[2], r[3]), cutFor(r[0], r[3])];
  for (const b of map.blocks) {
    if (b.kind === 'water') continue;
    const x0 = R + b.i * P, z0 = R + b.j * P;
    if (mallRect && inR(x0 + 1, z0 + 1, mallRect)) continue;
    if (megaR.some(r => inR(x0 + 1, z0 + 1, r))) continue;
    const r = [x0, z0, x0 + B, z0 + B]; blocks.push({ x0, z0, x1: x0 + B, z1: z0 + B, kind: 'block', cut: corners(r) });
  }
  for (const r of megaR) blocks.push({ x0: r[0], z0: r[1], x1: r[2], z1: r[3], kind: 'mega' });
  if (ap && node.get('apN')) for (const r of Object.values(ap.blocks)) blocks.push({ x0: r[0], z0: r[1], x1: r[2], z1: r[3], kind: 'block', air: true });
  if (mallRect) blocks.push({ x0: mallRect[0], z0: mallRect[1], x1: mallRect[2], z1: mallRect[3], kind: 'mall', notch: mallNotch || undefined });
  // road strips with no road left in them (removed stubs, under the ramps) become kerbed fills
  const stripRect = (i: number, j: number, dir: 'h' | 'v') => dir === 'h' ? [i * P + R, j * P, i * P + P, j * P + R] : [i * P, j * P + R, i * P + R, j * P + P];
  for (const k of plan.removed) { const r = stripRect(k[0], k[1], k[2]); blocks.push({ x0: r[0], z0: r[1], x1: r[2], z1: r[3], kind: 'fill', bare: true }); }
  // under each ramp: the column strips it replaces, and any junction under it that has no road left
  for (const rp of plan.ramps) if (fw) for (let j = fw.row; j < rp.toRow; j++) {
    const r = stripRect(rp.col, j, 'v'); blocks.push({ x0: r[0], z0: r[1], x1: r[2], z1: r[3], kind: 'fill', bare: true });
    if (j + 1 < rp.toRow && !node.get(gid(rp.col, j + 1))) blocks.push({ x0: r[0], z0: r[3], x1: r[2], z1: r[3] + R, kind: 'fill', bare: true });
  }

  // ---------- spatial hash of road corridors ----------
  const CELL = 20;
  type Seg = { e: RoadEdge; k: number; last: boolean; x0: number; z0: number; y0: number; x1: number; z1: number; y1: number; len: number; s0: number; half: number };
  const segHash = new Map<number, Seg[]>();
  const hkey = (cx: number, cz: number) => (cx + 1000) * 4096 + (cz + 1000);
  const insert = <T>(hash: Map<number, T[]>, item: T, x0: number, z0: number, x1: number, z1: number, cell = CELL) => {
    for (let cx = Math.floor(x0 / cell); cx <= Math.floor(x1 / cell); cx++) for (let cz = Math.floor(z0 / cell); cz <= Math.floor(z1 / cell); cz++) {
      const k = hkey(cx, cz); let l = hash.get(k); if (!l) hash.set(k, l = []); l.push(item);
    }
  };
  for (const e of edges) for (let k = 0; k + 1 < e.pts.length; k++) {
    const p = e.pts[k], q = e.pts[k + 1], half = e.width / 2;
    const sg: Seg = { e, k, last: k + 2 === e.pts.length, x0: p[0], z0: p[2], y0: p[1], x1: q[0], z1: q[2], y1: q[1], len: Math.hypot(q[0] - p[0], q[2] - p[2]), s0: e.cum[k], half };
    insert(segHash, sg, Math.min(p[0], q[0]) - half, Math.min(p[2], q[2]) - half, Math.max(p[0], q[0]) + half, Math.max(p[2], q[2]) + half);
  }
  const OB = 8; type Obs = [number, number, number, number, number, number];
  const obsHash = new Map<number, Obs[]>();
  const addObstacle = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number) => insert(obsHash, [x0, z0, x1, z1, y0, y1] as Obs, x0, z0, x1, z1, OB);
  const blockedAt = (x: number, z: number, y: number) => {
    const l = obsHash.get(hkey(Math.floor(x / OB), Math.floor(z / OB))); if (!l) return false;
    for (const o of l) if (x >= o[0] && x <= o[2] && z >= o[1] && z <= o[3] && y + 0.3 >= o[4] && y + 0.3 <= o[5]) return true;
    return false;
  };
  // freeway piers in the median of the street below, ramp piers in the fill under the ramps
  if (fw) {
    const z = fw.row * P + R / 2;
    for (const px of fwPierXs(W, P, R)) addObstacle(px - 1.1, z - 1.1, px + 1.1, z + 1.1, -5, fw.y - 1.5);
  }

  // ---------- queries ----------
  type Cand = { y: number; e: RoadEdge | null; blocked: boolean; walk?: string; noGround?: boolean };
  const corridor = (x: number, z: number, outArr: Cand[], walking: boolean) => {
    const l = segHash.get(hkey(Math.floor(x / CELL), Math.floor(z / CELL))); if (!l) return false;
    let noGround = false;
    for (const sg of l) {
      const dx = sg.x1 - sg.x0, dz = sg.z1 - sg.z0, L = sg.len || 1;
      const tu = ((x - sg.x0) * dx + (z - sg.z0) * dz) / (L * L);
      if ((sg.k === 0 && tu < 0) || (sg.last && tu > 1)) continue;
      const t = Math.max(0, Math.min(1, tu)), lat = ((x - sg.x0) * -dz + (z - sg.z0) * dx) / L;
      if (Math.abs(lat) > sg.half || tu < -0.5 || tu > 1.5) continue;
      const e = sg.e, y = sg.y0 + (sg.y1 - sg.y0) * t, s = sg.s0 + t * sg.len, al = Math.abs(lat);
      // where a depressed or low elevated roadway is, the ground is a trench or an embankment
      if (e.struct === 'tunnel' && y < -0.3 && !(e.cover && s > e.cover[0] && s < e.cover[1])) noGround = true;
      if (e.cls === 'ramp' && y > 0.3 && y < 4.6) noGround = true;
      if (walking) {
        if (e.struct === 'grade') {
          const nA = node.get(e.a)!, nB = node.get(e.b)!, cw = (n: RoadNode, d: number) => n.box && n.arms.length >= 3 && d > 9.4 && d < 12.8;
          outArr.push({ y, e, blocked: false, walk: cw(nA, s) || cw(nB, e.len - s) ? 'crosswalk' : e.median > 0 && al < e.median && s > 13.5 && s < e.len - 13.5 ? 'median' : 'road' });
        } else if (e.struct === 'bridge') outArr.push({ y: y + (al > 6 ? KERB : 0), e, blocked: al > 8.6, walk: al > 6 ? 'sidewalk' : 'road' });
        continue;
      }
      let blocked = false;
      if (e.struct !== 'grade' && al > sg.half - 0.5 && Math.abs(y) > 0.3) blocked = true;          // barriers, parapets, tunnel walls
      if (e.median > 0 && al < e.median && s > 13.5 && s < e.len - 13.5 && e.struct === 'grade') blocked = true; // raised median
      outArr.push({ y: y + (e.struct === 'bridge' && al > 6 ? KERB : 0), e, blocked });
    }
    return noGround;
  };
  const junction = (x: number, z: number, outArr: Cand[], walking: boolean) => {
    if (z < 0) for (const id of ['apN', 'apW']) { const q = node.get(id); if (q && Math.abs(x - q.x) <= R / 2 && Math.abs(z - q.z) <= R / 2) { outArr.push({ y: 0, e: null, blocked: false, walk: 'road' }); return; } } // [cars] airport corners
    const i = Math.round((x - R / 2) / P), j = Math.round((z - R / 2) / P), n = node.get(gid(i, j));
    if (!n || !n.box) return;
    const dx = x - n.x, dz = z - n.z;
    if (n.kind === 'circle') {
      const c = circles.find(q => q.node === n)!, r = Math.hypot(dx, dz);
      if (r <= c.island) { outArr.push({ y: walking ? 0.3 : 0.3, e: null, blocked: !walking, walk: 'island' }); return; }
      if (r <= c.r) { outArr.push({ y: 0, e: null, blocked: false, walk: 'road' }); return; }
    }
    if (Math.abs(dx) <= R / 2 && Math.abs(dz) <= R / 2 && n.arms.length) outArr.push({ y: 0, e: null, blocked: false, walk: 'road' });
  };
  const apOn = !!(ap && node.get('apN'));
  const inAirport = (x: number, z: number) => apOn && x >= ap!.land[0] && x <= ap!.land[2] && z >= ap!.land[1] && z < 0;
  const groundAt = (x: number, z: number): Ground | null => {
    if (inAirport(x, z)) {
      for (const r of Object.values(ap!.blocks)) if (x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) {
        const edgeD = Math.min(x - r[0], z - r[1], r[2] - x, r[3] - z);
        return { kind: edgeD < SIDEWALK && !(z - r[1] < SIDEWALK && r[1] === ap!.fenceZ) ? 'sidewalk' : 'lot', y: KERB + (edgeD < SIDEWALK ? 0 : 0.02) };
      }
      return { kind: 'fill', y: KERB };
    }
    if (x < 0 || z < 0 || x > W || z > H) return null;
    if (mallRect && inR(x, z, mallRect, 0.001) && !(mallNotch && inR(x, z, mallNotch))) return { kind: 'mall', y: KERB };
    if (rw && river) { const a = rw.side === 'east' ? river.x1 - rw.width : river.x0, b = rw.side === 'east' ? river.x1 : river.x0 + rw.width; if (x >= a && x <= b) return { kind: 'riverwalk', y: KERB }; }
    if (rw && river && x >= river.x0 && x <= river.x0 + 2.5) return { kind: 'riverwalk', y: KERB };   // narrow walk on the other bank
    if (isWater(x, z) || (river && x > river.x0 && x < river.x1)) return null;
    for (const r of megaR) if (inR(x, z, r, 0.001)) return { kind: 'mega', y: KERB };
    const i = Math.floor((x - R) / P), j = Math.floor((z - R) / P), lx = x - R - i * P, lz = z - R - j * P;
    if (lx >= 0 && lx <= B && lz >= 0 && lz <= B && !out(i, j)) {
      const b = blockAt.get(i + ',' + j); if (!b) return { kind: 'plaza', y: KERB };
      const edgeD = Math.min(lx, lz, B - lx, B - lz);
      if (edgeD < SIDEWALK) return { kind: 'sidewalk', y: KERB };
      return { kind: b.kind === 'park' ? 'park' : b.kind === 'plaza' ? 'plaza' : 'lot', y: KERB + 0.02 };
    }
    return { kind: 'fill', y: KERB };
  };
  const pick = (c: Cand[], yHint: number, step: number) => {
    if (!c.length) return null;
    let best = c[0]; for (const q of c) if (Math.abs(q.y - yHint) < Math.abs(best.y - yHint)) best = q;
    if (Math.abs(best.y - yHint) > step) return null;
    const near = c.filter(q => Math.abs(q.y - best.y) < 0.35);
    const free = near.find(q => !q.blocked); if (!free) return null;
    // prefer a road over the ground it sits on
    return near.find(q => !q.blocked && q.e) || free;
  };
  const roadUnder = (x: number, z: number) => {
    const c: Cand[] = []; const noGround = corridor(x, z, c, false); junction(x, z, c, false); return { c, noGround };
  };
  const surfaceAt = (x: number, z: number, yHint: number) => {
    if ((x < 0 || z < 0 || x > W || z > H) && !inAirport(x, z)) return null;
    const { c, noGround } = roadUnder(x, z);
    if (!noGround && !c.some(q => Math.abs(q.y) < 0.05)) {
      const g = groundAt(x, z);
      if (g && g.kind !== 'mall' && g.kind !== 'riverwalk') c.push({ y: g.y, e: null, blocked: false });
    }
    for (const q of c) if (!q.blocked && blockedAt(x, z, q.y)) q.blocked = true;
    const p = pick(c, yHint, 0.8); return p ? { y: p.y, edge: p.e } : null;
  };
  const walkableAt = (x: number, z: number, yHint: number) => {
    if ((x < 0 || z < 0 || x > W || z > H) && !inAirport(x, z)) return null;
    const c: Cand[] = []; const noGround = corridor(x, z, c, true); junction(x, z, c, true);
    if (!noGround) { const g = groundAt(x, z); if (g) c.push({ y: g.y, e: null, blocked: false, walk: g.kind }); }
    const p = pick(c, yHint, 0.8); return p ? { y: p.y, kind: p.walk || 'road' } : null;
  };
  const ceilingAt = (x: number, z: number, y: number) => {
    const l = segHash.get(hkey(Math.floor(x / CELL), Math.floor(z / CELL))); if (!l) return null;
    let best: number | null = null;
    for (const sg of l) {
      const e = sg.e; if (e.struct !== 'viaduct' && e.struct !== 'tunnel') continue;
      const dx = sg.x1 - sg.x0, dz = sg.z1 - sg.z0, L = sg.len || 1, tu = ((x - sg.x0) * dx + (z - sg.z0) * dz) / (L * L);
      if (tu < 0 || tu > 1 || Math.abs(((x - sg.x0) * -dz + (z - sg.z0) * dx) / L) > sg.half) continue;
      const ey = sg.y0 + (sg.y1 - sg.y0) * tu, s = sg.s0 + tu * sg.len;
      let c: number | null = null;
      if (e.struct === 'tunnel') { if (e.cover && s > e.cover[0] && s < e.cover[1] && ey < y + 1) c = ey + 5.2; }
      else { const under = ey - (e.cls === 'freeway' ? 1.95 : 1.15); if (under > y + 1) c = under; }
      if (c != null && (best == null || c < best)) best = c;
    }
    return best;
  };
  const signal = (nodeId: string, fromEdgeId: string, t: number): 'green' | 'yellow' | 'red' => {
    const n = node.get(nodeId); if (!n || n.control !== 'signal') return 'green';
    const arm = n.arms.find(a => a.edge.id === fromEdgeId), axisX = arm ? Math.abs(arm.ux) > Math.abs(arm.uz) : true;
    const ph = (((t + n.offset) % CYCLE) + CYCLE) % CYCLE, p = axisX ? ph : (ph + CYCLE / 2) % CYCLE;
    return p < 25 ? 'green' : p < 29 ? 'yellow' : 'red';
  };
  const at = (e: RoadEdge, s: number, lat = 0) => {
    s = Math.max(0, Math.min(e.len, s));
    let k = 0; while (k < e.cum.length - 2 && e.cum[k + 1] < s) k++;
    const p = e.pts[k], q = e.pts[k + 1], L = (e.cum[k + 1] - e.cum[k]) || 1, t = (s - e.cum[k]) / L;
    const dx = (q[0] - p[0]) / L, dz = (q[2] - p[2]) / L;
    return { x: p[0] + (q[0] - p[0]) * t - dz * lat, y: p[1] + (q[1] - p[1]) * t, z: p[2] + (q[2] - p[2]) * t + dx * lat, dx, dz };
  };
  return { nodes, edges, surfaceAt, walkableAt, signal, ceilingAt, plan, W, H, waterY, node, edge, at, groundAt, isWater, addObstacle, blocks, waterRects, mallRect, mallNotch, circles, riverX: river ? [river.x0, river.x1] : null, airport: apOn ? ap : null };
}

/** x positions of the freeway piers: three per block span, none in a cross street. */
export function fwPierXs(W: number, P: number, R: number) {
  const xs: number[] = [];
  for (let x0 = -5 * P; x0 < W + 5 * P; x0 += P) for (const o of [R + 12, R + 36, R + 60]) xs.push(x0 + o);
  return xs;
}
