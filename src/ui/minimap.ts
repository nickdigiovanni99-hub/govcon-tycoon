// GovCon Tycoon: the city minimap and the full-screen map (GTA-style radar).
// The static map (water, ground, parks, building footprints, roads by class, bridges, tunnels, the freeway) is painted
// once per city into an offscreen canvas; each frame blits a rotated window of it and draws only the moving markers:
// places, the GPS route, the player, the parked car and traffic. city.ts builds the MapData (from the 3D RoadNet, or
// from the 2D grid when WebGL is off) and calls drawMap every frame.
//
// Orientation: the 3D city renders +x to the right and +z toward the bottom of a top-down view (three.js is
// right-handed, y up), so the map is drawn the same way (flip = false) and never mirrored against what the player
// sees; "north" on the compass is screen-up of that view. The 2D sprite city draws +y upward, so it sets flip = true.

type Rect = [number, number, number, number];
export interface MapRoad {
  id: string; a: string; b: string; pts: [number, number][]; ys: number[]; cum: number[]; len: number;
  cls: string; struct: string; width: number; name: string; cover?: [number, number];
}
export interface MapPlace { id: string; name: string; kind: string; x: number; z: number }
export interface MapData {
  key: string; label: string; W: number; H: number; flip: boolean;
  water: Rect[]; ground: { r: Rect; kind: string }[]; circles: { x: number; z: number; r: number; island: number; name: string }[];
  roads: MapRoad[]; nodes: Map<string, { x: number; z: number }>; buildings: Rect[]; paths: { pts: [number, number][]; w: number }[];
  landmarks: { x: number; z: number; name: string; icon: string; id?: string }[]; labels: { x: number; z: number; text: string; kind: string }[];
  /** [cars] extra metres drawn south of z = -MARGIN (the airport) */ oz?: number;
  adj?: Map<string, { r: MapRoad; to: string }[]>; canvas?: HTMLCanvasElement; roadLabels?: { x: number; z: number; a: number; text: string; len: number; major: boolean }[];
}
export interface MapState {
  x: number; z: number; y: number | null; h: number; speed: number; foot: boolean; camH: number | null;
  parked: { x: number; z: number; h: number } | null; places: MapPlace[]; target: MapPlace | null; ai: { x: number; z: number }[];
}

const PX = 2, MARGIN = 80;          // static map resolution (px per metre) and the margin around the map (m)
const COL = {
  bg: '#1a2638', land: '#243248', block: '#2b3a51', plaza: '#344358', park: '#2f5b41', mall: '#386b49', beach: '#6f6650', fill: '#2a384c', mega: '#33425a',
  water: '#1d4a70', waterEdge: '#2d6290', bldg: '#52637d', bldgEdge: '#1f2b3d',
  local: '#7d8a9c', avenue: '#c4ccd8', parkway: '#a7c59b', freeway: '#e0894f', ramp: '#d8a070', casing: '#111b29', tunnel: '#9aa6b6',
  route: '#ffd24a', routeCase: '#5a4310', walk: '#8f8a74',
  apron: '#3a4658', runway: '#121a24', frame: 'rgba(19,40,74,0.92)', gold: '#c9a23a', ink: '#e9eef5', mut: '#9fb0c6',
};
// place kinds: disc colour and glyph
const KIND: Record<string, { c: string; g: string; label: string }> = {
  home: { c: '#2e9e6a', g: 'home', label: 'Home' }, office: { c: '#2f6fc0', g: 'case', label: 'Your office' },
  tower: { c: '#11807e', g: 'tower', label: 'Contractor tower' }, agency: { c: '#21407a', g: 'gov', label: 'Federal agency' },
  fedcenter: { c: '#21407a', g: 'gov', label: 'Federal agency' }, local: { c: '#6a4a9c', g: 'gov', label: 'Local government' },
  gym: { c: '#d06a2a', g: 'dumbbell', label: 'Gym' }, club: { c: '#d06a2a', g: 'dumbbell', label: 'Gym' },
  coffee: { c: '#8a5a3a', g: 'cup', label: 'Coffee' }, restaurant: { c: '#c0453a', g: 'fork', label: 'Restaurant' },
  venue: { c: '#b2407e', g: 'star', label: 'Event venue' }, hotel: { c: '#5a4fb0', g: 'bed', label: 'Hotel' },
  golf: { c: '#3f8f3a', g: 'flag', label: 'Golf' }, dealer: { c: '#56708f', g: 'car', label: 'Car dealer' },
  realty: { c: '#a8862a', g: 'key', label: 'Real estate' }, airport: { c: '#2f8fc0', g: 'plane', label: 'Airport' },
  casino: { c: '#9a2f5a', g: 'diamond', label: 'Casino' }, marina: { c: '#2a7fa8', g: 'anchor', label: 'Marina' },
  landmark: { c: '#b8902a', g: 'monument', label: 'Landmark' },
  gas: { c: '#c8202f', g: 'pump', label: 'Gas station' }, mechanic: { c: '#1f4f8f', g: 'wrench', label: 'Auto shop' },
};
const kindOf = (k: string) => KIND[k] || { c: '#56708f', g: 'dot', label: 'Place' };

// ---------- settings (persisted) ----------
const SKEY = 'govcon-minimap';
const ST: { mode: 'mini' | 'min'; north: boolean; big: boolean; view: { cx: number; cz: number; k: number } | null; hover: MapPlace | null } =
  { mode: 'mini', north: false, big: false, view: null, hover: null };
try { const s = JSON.parse(localStorage.getItem(SKEY) || '{}'); if (s.mode === 'min') ST.mode = 'min'; ST.north = !!s.north; } catch { /* defaults */ }
const save = () => { try { localStorage.setItem(SKEY, JSON.stringify({ mode: ST.mode, north: ST.north })); } catch { /* private mode */ } };
export const mapSettings = ST;
/** N: collapse the minimap to a compass, or bring it back. */
export function toggleMinimap(force?: boolean) { ST.mode = (force ?? ST.mode === 'min') ? 'mini' : 'min'; save(); }
export function toggleNorthUp() { ST.north = !ST.north; save(); }
/** M: open or close the full-screen map. */
export function toggleBigMap(force?: boolean) { ST.big = force ?? !ST.big; ST.view = null; ST.hover = null; drag = null; }
export const bigMapOpen = () => ST.big;

// ---------- building the static map ----------
function rasterize(D: MapData) {
  const oz = D.oz || 0, cw = Math.ceil((D.W + MARGIN * 2) * PX), ch = Math.ceil((D.H + MARGIN * 2 + oz) * PX);
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const g = c.getContext('2d')!;
  // world (x, z) -> canvas: ((x + MARGIN) * PX, (z + MARGIN) * PX); the flip for the 2D city is applied when blitting
  g.setTransform(PX, 0, 0, PX, MARGIN * PX, (MARGIN + oz) * PX);
  g.fillStyle = COL.bg; g.fillRect(-MARGIN, -MARGIN - oz, D.W + MARGIN * 2, D.H + MARGIN * 2 + oz);
  g.fillStyle = COL.land; g.fillRect(0, 0, D.W, D.H);
  const rect = (r: Rect, f: string) => { g.fillStyle = f; g.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); };
  for (const q of D.ground) rect(q.r, (COL as any)[q.kind] || COL.block);
  // water, with a lighter shoreline
  g.save(); g.beginPath(); for (const r of D.water) g.rect(r[0], r[1], r[2] - r[0], r[3] - r[1]); g.clip();
  g.fillStyle = COL.water; g.fillRect(-MARGIN, -MARGIN - oz, D.W + MARGIN * 2, D.H + MARGIN * 2 + oz); g.restore();
  g.strokeStyle = COL.waterEdge; g.lineWidth = 1.2;
  for (const r of D.water) g.strokeRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
  for (const r of D.water) { g.fillStyle = COL.water; g.fillRect(r[0] + 0.6, r[1] + 0.6, r[2] - r[0] - 1.2, r[3] - r[1] - 1.2); }
  // walks (riverwalk, Mall gravel walks)
  g.lineCap = 'butt';
  for (const p of D.paths) { g.strokeStyle = COL.walk; g.lineWidth = p.w; g.beginPath(); p.pts.forEach(([x, z], k) => k ? g.lineTo(x, z) : g.moveTo(x, z)); g.stroke(); }
  // building footprints
  g.fillStyle = COL.bldg; g.strokeStyle = COL.bldgEdge; g.lineWidth = 1.4;
  for (const b of D.buildings) g.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
  for (const b of D.buildings) g.strokeRect(b[0] + 0.7, b[1] + 0.7, b[2] - b[0] - 1.4, b[3] - b[1] - 1.4);
  g.fillStyle = 'rgba(255,255,255,0.07)'; for (const b of D.buildings) g.fillRect(b[0] + 1.4, b[1] + 1.4, b[2] - b[0] - 2.8, Math.min(3, b[3] - b[1] - 2.8));
  // roads: a dark casing then the fill, from small to big so the freeway ends on top
  const vis = (r: MapRoad) => r.cls === 'freeway' ? 19 : r.cls === 'ramp' ? 7 : r.cls === 'avenue' || r.cls === 'parkway' ? 12 : 8.5;
  const fill = (r: MapRoad) => (COL as any)[r.cls] || COL.local;
  const line = (r: MapRoad, from = 0, to = r.len) => {
    g.beginPath(); if (to - from < 0.01) return;
    sub(r, from, to).forEach(([x, z], k) => k ? g.lineTo(x, z) : g.moveTo(x, z));
  };
  const order = (r: MapRoad) => r.struct === 'tunnel' ? 0 : r.cls === 'freeway' ? 5 : r.cls === 'ramp' ? 4 : r.struct === 'bridge' ? 3 : r.cls === 'local' ? 1 : 2;
  const roads = [...D.roads].sort((a, b) => order(a) - order(b));
  for (const pass of [0, 1, 2, 3, 4, 5]) {
    const set = roads.filter(r => order(r) === pass); if (!set.length) continue;
    if (pass === 0) {
      // tunnels: open trench solid, covered part dashed
      for (const r of set) {
        const cv = r.cover || [0, r.len];
        g.lineCap = 'butt'; g.strokeStyle = COL.casing; g.lineWidth = vis(r) + 2; line(r, 0, cv[0]); g.stroke(); line(r, cv[1], r.len); g.stroke();
        g.strokeStyle = fill(r); g.lineWidth = vis(r); line(r, 0, cv[0]); g.stroke(); line(r, cv[1], r.len); g.stroke();
        g.setLineDash([6, 5]); g.strokeStyle = COL.tunnel; g.globalAlpha = 0.85; g.lineWidth = vis(r) * 0.55; line(r, cv[0], cv[1]); g.stroke();
        g.setLineDash([]); g.globalAlpha = 1;
      }
      continue;
    }
    g.lineCap = pass >= 4 ? 'butt' : 'square'; g.lineJoin = 'round';
    for (const r of set) { g.strokeStyle = COL.casing; g.lineWidth = vis(r) + (pass >= 3 ? 3.4 : 2); line(r); g.stroke(); }
    for (const r of set) { g.strokeStyle = fill(r); g.lineWidth = vis(r); line(r); g.stroke(); }
    if (pass === 5) for (const r of set) { g.strokeStyle = 'rgba(40,20,10,0.55)'; g.lineWidth = 1; line(r); g.stroke(); }   // freeway median
    if (pass === 2) for (const r of set) if (r.cls === 'parkway') { g.strokeStyle = COL.park; g.lineWidth = 1.6; line(r); g.stroke(); } // planted median
  }
  // junction boxes of grade roads, so the square caps meet cleanly
  for (const [id, n] of D.nodes) {
    const arms = D.adj!.get(id) || []; if (!arms.length) continue;
    if (arms.some(a => a.r.struct === 'viaduct')) continue;
    const big = Math.max(...arms.map(a => vis(a.r)));
    const major = arms.filter(a => a.r.cls === 'avenue' || a.r.cls === 'parkway');
    g.fillStyle = major.length >= 2 ? COL.avenue : COL.local; g.fillRect(n.x - big / 2, n.z - big / 2, big, big);
  }
  // roundabouts
  for (const q of D.circles) {
    g.strokeStyle = COL.casing; g.lineWidth = q.r - q.island + 3; g.beginPath(); g.arc(q.x, q.z, (q.r + q.island) / 2, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = COL.avenue; g.lineWidth = q.r - q.island; g.beginPath(); g.arc(q.x, q.z, (q.r + q.island) / 2, 0, Math.PI * 2); g.stroke();
    g.fillStyle = COL.park; g.beginPath(); g.arc(q.x, q.z, q.island, 0, Math.PI * 2); g.fill();
  }
  // re-stroke the freeway over the junction boxes it passes above
  for (const r of roads) if (r.struct === 'viaduct') { g.lineCap = 'butt'; g.strokeStyle = COL.casing; g.lineWidth = vis(r) + 3.4; line(r); g.stroke(); g.strokeStyle = fill(r); g.lineWidth = vis(r); line(r); g.stroke(); if (r.cls === 'freeway') { g.strokeStyle = 'rgba(40,20,10,0.55)'; g.lineWidth = 1; line(r); g.stroke(); } }
  D.canvas = c;
}

export function ptAt(r: MapRoad, s: number): [number, number] {
  s = Math.max(0, Math.min(r.len, s)); let k = 0; while (k < r.cum.length - 2 && r.cum[k + 1] < s) k++;
  const p = r.pts[k], q = r.pts[k + 1] || p, L = (r.cum[k + 1] - r.cum[k]) || 1, t = (s - r.cum[k]) / L;
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
}
function yAt(r: MapRoad, s: number) {
  let k = 0; while (k < r.cum.length - 2 && r.cum[k + 1] < s) k++;
  const L = (r.cum[k + 1] - r.cum[k]) || 1, t = Math.max(0, Math.min(1, (s - r.cum[k]) / L));
  return r.ys[k] + ((r.ys[k + 1] ?? r.ys[k]) - r.ys[k]) * t;
}
/** Finish a MapData: adjacency, road labels and the static picture. */
export function finishMap(D: MapData) {
  const adj = new Map<string, { r: MapRoad; to: string }[]>();
  const push = (id: string, v: { r: MapRoad; to: string }) => { let l = adj.get(id); if (!l) adj.set(id, l = []); l.push(v); };
  for (const r of D.roads) { push(r.a, { r, to: r.b }); push(r.b, { r, to: r.a }); }
  D.adj = adj;
  // one label per road name: along the longest straight run of edges carrying it
  const byName = new Map<string, MapRoad[]>();
  for (const r of D.roads) if (r.name) { let l = byName.get(r.name); if (!l) byName.set(r.name, l = []); l.push(r); }
  D.roadLabels = [];
  for (const [name, rs] of byName) {
    const major = rs.some(r => r.cls !== 'local' || r.struct !== 'grade');
    const xs = rs.flatMap(r => r.pts.map(p => p[0])), zs = rs.flatMap(r => r.pts.map(p => p[1]));
    const mx = (Math.min(...xs) + Math.max(...xs)) / 2, mz = (Math.min(...zs) + Math.max(...zs)) / 2;
    let best = rs[0], bd = Infinity;
    for (const r of rs) { const p = ptAt(r, r.len / 2), d = Math.hypot(p[0] - mx, p[1] - mz) - r.len * 0.3; if (d < bd) { bd = d; best = r; } }
    const p = ptAt(best, best.len / 2), q0 = ptAt(best, best.len * 0.45), q1 = ptAt(best, best.len * 0.55);
    const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
    D.roadLabels.push({ x: p[0], z: p[1], a: Math.atan2(q1[1] - q0[1], q1[0] - q0[0]), text: name, len: Math.max(best.len, span), major });
  }
  rasterize(D);
  return D;
}

// ---------- GPS routing on the road graph ----------
type Hit = { r: MapRoad; s: number; d: number; x: number; z: number };
export function nearestRoad(D: MapData, x: number, z: number, y: number | null): Hit | null {
  let best: Hit | null = null;
  for (const r of D.roads) {
    for (let k = 0; k + 1 < r.pts.length; k++) {
      const p = r.pts[k], q = r.pts[k + 1], dx = q[0] - p[0], dz = q[1] - p[1], L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / L2)), px = p[0] + dx * t, pz = p[1] + dz * t;
      let d = Math.hypot(x - px, z - pz); if (best && d > best.d + 20) continue;
      const s = r.cum[k] + t * Math.sqrt(L2);
      if (y != null) d += Math.abs(yAt(r, s) - y) * 4;
      if (!best || d < best.d) best = { r, s, d, x: px, z: pz };
    }
  }
  return best;
}
function sub(r: MapRoad, s0: number, s1: number): [number, number][] {
  const out: [number, number][] = [ptAt(r, s0)];
  if (s0 < s1) { for (let k = 0; k < r.pts.length; k++) if (r.cum[k] > s0 && r.cum[k] < s1) out.push(r.pts[k]); }
  else for (let k = r.pts.length - 1; k >= 0; k--) if (r.cum[k] < s0 && r.cum[k] > s1) out.push(r.pts[k]);
  out.push(ptAt(r, s1)); return out;
}
/** Shortest drive from (x, z, y) to a place entrance along the road graph: polyline and length (m). */
export function routeTo(D: MapData, x: number, z: number, y: number | null, tx: number, tz: number): { pts: [number, number][]; len: number } | null {
  const A = nearestRoad(D, x, z, y), B = nearestRoad(D, tx, tz, D.flip ? null : 0); if (!A || !B) return null;
  const dist = new Map<string, number>(), prev = new Map<string, { from: string; r: MapRoad }>(), done = new Set<string>();
  dist.set(A.r.a, A.s); dist.set(A.r.b, Math.min(dist.get(A.r.b) ?? Infinity, A.r.len - A.s));
  for (;;) {
    let u: string | null = null, du = Infinity;
    for (const [id, d] of dist) if (!done.has(id) && d < du) { du = d; u = id; }
    if (u == null) break; done.add(u);
    if (done.has(B.r.a) && done.has(B.r.b)) break;
    for (const { r, to } of D.adj!.get(u) || []) { const nd = du + r.len; if (nd < (dist.get(to) ?? Infinity)) { dist.set(to, nd); prev.set(to, { from: u, r }); } }
  }
  const viaA = (dist.get(B.r.a) ?? Infinity) + B.s, viaB = (dist.get(B.r.b) ?? Infinity) + (B.r.len - B.s);
  const direct = A.r === B.r ? Math.abs(A.s - B.s) : Infinity;
  let pts: [number, number][], len: number;
  if (direct <= Math.min(viaA, viaB)) { pts = sub(A.r, A.s, B.s); len = direct; }
  else {
    const end = viaA <= viaB ? B.r.a : B.r.b; len = Math.min(viaA, viaB); if (!isFinite(len)) return null;
    const chain: { from: string; to: string; r: MapRoad }[] = [];
    let n = end; while (prev.has(n)) { const p = prev.get(n)!; chain.unshift({ from: p.from, to: n, r: p.r }); n = p.from; }
    const first = n;   // A.r.a or A.r.b
    pts = sub(A.r, A.s, first === A.r.a ? 0 : A.r.len);
    for (const c of chain) { const seg = c.r.a === c.from ? c.r.pts : [...c.r.pts].reverse(); pts.push(...seg); }
    pts.push(...sub(B.r, end === B.r.a ? 0 : B.r.len, B.s));
  }
  pts.unshift([x, z]); pts.push([tx, tz]);
  return { pts, len: len + A.d + Math.hypot(B.x - tx, B.z - tz) };
}

// ---------- icons ----------
const iconCache = new Map<string, HTMLCanvasElement>();
function glyph(g: CanvasRenderingContext2D, name: string, s: number) {
  // drawn in a box of -1..1 scaled by s, white
  g.save(); g.scale(s, s); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 0.18; g.lineCap = 'round'; g.lineJoin = 'round';
  const P = (pts: number[][], close = true, fill = true) => { g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); if (fill) g.fill(); else g.stroke(); };
  switch (name) {
    case 'home': P([[-0.62, -0.02], [0, -0.6], [0.62, -0.02], [0.45, -0.02], [0.45, 0.58], [-0.45, 0.58], [-0.45, -0.02]]); break;
    case 'case': g.fillRect(-0.62, -0.3, 1.24, 0.85); g.lineWidth = 0.16; g.strokeRect(-0.22, -0.52, 0.44, 0.24); break;
    case 'tower': g.fillRect(-0.36, -0.68, 0.72, 1.36); g.fillStyle = 'rgba(0,0,0,0.45)'; for (let y = -0.5; y < 0.5; y += 0.27) { g.fillRect(-0.24, y, 0.18, 0.13); g.fillRect(0.06, y, 0.18, 0.13); } break;
    case 'gov': P([[-0.7, -0.22], [0, -0.66], [0.7, -0.22]]); for (const x of [-0.5, -0.17, 0.17, 0.5]) g.fillRect(x - 0.07, -0.15, 0.14, 0.58); g.fillRect(-0.7, 0.46, 1.4, 0.16); break;
    case 'dumbbell': g.fillRect(-0.55, -0.08, 1.1, 0.16); g.fillRect(-0.72, -0.4, 0.24, 0.8); g.fillRect(0.48, -0.4, 0.24, 0.8); break;
    case 'cup': g.fillRect(-0.5, -0.28, 0.72, 0.7); g.lineWidth = 0.16; g.beginPath(); g.arc(0.3, 0.05, 0.22, -Math.PI / 2, Math.PI / 2); g.stroke(); g.fillRect(-0.6, 0.48, 0.92, 0.12); break;
    case 'fork': g.lineWidth = 0.15; g.beginPath(); g.moveTo(-0.3, -0.62); g.lineTo(-0.3, 0.62); g.moveTo(-0.5, -0.62); g.lineTo(-0.5, -0.15); g.lineTo(-0.1, -0.15); g.lineTo(-0.1, -0.62); g.stroke(); P([[0.25, 0.62], [0.25, -0.62], [0.55, -0.3], [0.55, 0.05], [0.35, 0.05], [0.35, 0.62]]); break;
    case 'star': { const pts: number[][] = []; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 0.3 : 0.7; pts.push([Math.cos(a) * rr, Math.sin(a) * rr + 0.05]); } P(pts); break; }
    case 'bed': g.fillRect(-0.68, -0.05, 1.36, 0.36); g.fillRect(-0.68, -0.45, 0.16, 0.95); g.fillRect(0.52, 0.2, 0.16, 0.3); g.beginPath(); g.arc(-0.3, -0.2, 0.16, 0, 7); g.fill(); break;
    case 'flag': g.fillRect(-0.32, -0.66, 0.12, 1.3); P([[-0.2, -0.66], [0.55, -0.42], [-0.2, -0.18]]); g.fillRect(-0.6, 0.56, 0.7, 0.1); break;
    case 'car': P([[-0.7, 0.25], [-0.6, -0.1], [-0.35, -0.42], [0.35, -0.42], [0.6, -0.1], [0.7, 0.25], [0.7, 0.42], [-0.7, 0.42]]); g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.arc(-0.38, 0.45, 0.16, 0, 7); g.arc(0.38, 0.45, 0.16, 0, 7); g.fill(); break;
    case 'key': g.lineWidth = 0.17; g.beginPath(); g.arc(-0.3, 0, 0.28, 0, 7); g.stroke(); g.beginPath(); g.moveTo(-0.02, 0); g.lineTo(0.66, 0); g.moveTo(0.42, 0); g.lineTo(0.42, 0.25); g.moveTo(0.6, 0); g.lineTo(0.6, 0.22); g.stroke(); break;
    case 'plane': P([[0, -0.72], [0.1, -0.2], [0.7, 0.12], [0.7, 0.25], [0.1, 0.08], [0.08, 0.45], [0.28, 0.62], [-0.28, 0.62], [-0.08, 0.45], [-0.1, 0.08], [-0.7, 0.25], [-0.7, 0.12], [-0.1, -0.2]]); break;
    case 'pump': g.fillRect(-0.5, -0.62, 0.62, 1.2); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(-0.38, -0.48, 0.38, 0.3); g.fillStyle = '#fff'; g.lineWidth = 0.14; g.beginPath(); g.moveTo(0.12, -0.3); g.lineTo(0.5, -0.1); g.lineTo(0.5, 0.35); g.stroke(); break;
    case 'wrench': g.lineWidth = 0.2; g.beginPath(); g.moveTo(-0.45, 0.45); g.lineTo(0.2, -0.2); g.stroke(); g.beginPath(); g.arc(0.32, -0.32, 0.3, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0.28, -0.7, 0.2, 0.36); break;
    case 'diamond': P([[0, -0.68], [0.5, 0], [0, 0.68], [-0.5, 0]]); break;
    case 'anchor': g.lineWidth = 0.15; g.beginPath(); g.moveTo(0, -0.45); g.lineTo(0, 0.58); g.moveTo(-0.3, -0.2); g.lineTo(0.3, -0.2); g.stroke(); g.beginPath(); g.arc(0, 0.12, 0.48, 0.2, Math.PI - 0.2); g.stroke(); g.beginPath(); g.arc(0, -0.56, 0.13, 0, 7); g.stroke(); break;
    case 'monument': P([[-0.14, 0.5], [-0.08, -0.45], [0, -0.68], [0.08, -0.45], [0.14, 0.5]]); g.fillRect(-0.48, 0.48, 0.96, 0.16); break;
    case 'dome': g.beginPath(); g.arc(0, 0.05, 0.42, Math.PI, 0); g.fill(); g.fillRect(-0.06, -0.62, 0.12, 0.3); g.fillRect(-0.66, 0.05, 1.32, 0.18); for (const x of [-0.5, -0.2, 0.2, 0.5]) g.fillRect(x - 0.06, 0.2, 0.12, 0.32); g.fillRect(-0.7, 0.5, 1.4, 0.14); break;
    case 'pentagon': { const pts: number[][] = []; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 5; pts.push([Math.cos(a) * 0.66, Math.sin(a) * 0.66 + 0.05]); } g.lineWidth = 0.2; P(pts, true, false); break; }
    case 'castle': g.fillRect(-0.6, -0.1, 1.2, 0.68); for (const x of [-0.6, 0.36]) g.fillRect(x, -0.55, 0.24, 0.5); P([[-0.12, -0.1], [0, -0.66], [0.12, -0.1]]); break;
    case 'museum': case 'memorial': P([[-0.7, -0.2], [0, -0.6], [0.7, -0.2]]); for (const x of [-0.45, -0.15, 0.15, 0.45]) g.fillRect(x - 0.07, -0.12, 0.14, 0.55); g.fillRect(-0.7, 0.45, 1.4, 0.16); break;
    case 'church': g.fillRect(-0.4, -0.05, 0.8, 0.65); P([[-0.18, -0.05], [0, -0.7], [0.18, -0.05]]); g.fillRect(-0.04, -0.9, 0.08, 0.2); break;
    case 'train': g.fillRect(-0.5, -0.55, 1, 0.95); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(-0.36, -0.42, 0.72, 0.36); g.fillStyle = '#fff'; g.fillRect(-0.55, 0.5, 0.25, 0.12); g.fillRect(0.3, 0.5, 0.25, 0.12); break;
    case 'fountain': g.lineWidth = 0.16; g.beginPath(); g.arc(0, 0.2, 0.5, 0, Math.PI); g.stroke(); g.beginPath(); g.moveTo(0, 0.2); g.lineTo(0, -0.5); g.stroke(); g.beginPath(); g.arc(-0.22, -0.3, 0.22, Math.PI, 0); g.arc(0.22, -0.3, 0.22, Math.PI, 0); g.stroke(); break;
    case 'tower2': g.fillRect(-0.08, -0.3, 0.16, 0.95); g.beginPath(); g.ellipse(0, -0.42, 0.5, 0.18, 0, 0, 7); g.fill(); g.fillRect(-0.03, -0.8, 0.06, 0.3); break;
    default: g.beginPath(); g.arc(0, 0, 0.35, 0, 7); g.fill();
  }
  g.restore();
}
/** A round icon (disc + glyph) as a cached bitmap, drawn centred at (x, y) with radius r CSS px. */
function icon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, gname: string, ring: string | null = null) {
  const dpr = Math.min(3, window.devicePixelRatio || 1), key = `${col}|${gname}|${r}|${ring}|${dpr}`;
  let c = iconCache.get(key);
  if (!c) {
    const pad = 3, S = Math.ceil((r + pad) * 2 * dpr); c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d')!; g.scale(dpr, dpr); g.translate(r + pad, r + pad);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(0, 0.8, r + 0.6, 0, 7); g.fill();
    g.fillStyle = col; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.lineWidth = ring ? 2.2 : 1.2; g.strokeStyle = ring || 'rgba(255,255,255,0.9)'; g.stroke();
    glyph(g, gname, r * 0.68);
    iconCache.set(key, c); if (iconCache.size > 300) iconCache.delete(iconCache.keys().next().value!);
  }
  const s = c.width / dpr; ctx.drawImage(c, x - s / 2, y - s / 2, s, s);
}

// ---------- per-frame drawing ----------
let route: { pts: [number, number][]; len: number } | null = null, routeT = 0, routeKey = '';
const angLerp = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
const view = { rot: 0, k: 1, init: false };
let buttons: { r: Rect; fn: () => void }[] = [], bigHits: { x: number; y: number; r: number; p: MapPlace }[] = [];
let drag: { x: number; y: number; cx: number; cz: number; moved: boolean } | null = null;
/** Current GPS route (for the distance readout). */
export const currentRoute = () => route;

function updateRoute(D: MapData, S: MapState, dt: number) {
  if (!S.target) { route = null; routeKey = ''; return; }
  const key = D.key + '|' + S.target.id + '|' + (S.foot ? 'f' : 'c');
  routeT -= dt;
  if (key !== routeKey || routeT <= 0) {
    routeKey = key; routeT = 0.4;
    const dd = Math.hypot(S.target.x - S.x, S.target.z - S.z);
    route = (S.foot && dd < 60 ? null : routeTo(D, S.x, S.z, S.foot ? null : S.y, S.target.x, S.target.z)) || { pts: [[S.x, S.z], [S.target.x, S.target.z]], len: dd };
  }
}

/** Draw the minimap (or the compass when minimized, or the full map when open). cw, ch in CSS px; ctx in CSS px. */
export function drawMap(ctx: CanvasRenderingContext2D, cw: number, ch: number, D: MapData, S: MapState, dt: number) {
  updateRoute(D, S, dt);
  buttons = []; bigHits = [];
  ctx.save();
  if (ST.big) drawBig(ctx, cw, ch, D, S);
  else if (ST.mode === 'min') drawCompass(ctx, cw, ch, D, S);
  else drawMini(ctx, cw, ch, D, S, dt);
  ctx.restore();
}

/** Landmarks not already shown as a place (the Capitol, the Monument...). */
const markCache = new WeakMap<MapData, MapData['landmarks']>();
function marks(D: MapData, S: MapState) {
  let m = markCache.get(D);
  if (!m) { m = D.landmarks.filter(l => !S.places.some(p => (l.id && p.id === l.id && p.kind === 'landmark') || (p.kind === 'landmark' && Math.hypot(p.x - l.x, p.z - l.z) < 50))); markCache.set(D, m); }
  return m;
}
/** Screen-space heading angle of a world heading h (car: forward = (cos h, sin h)). */
const scrAng = (D: MapData, h: number) => Math.atan2((D.flip ? -1 : 1) * Math.sin(h), Math.cos(h));

// GTA-style radar: small in the corner, click it to expand in place, the expand button (or M) for the full map
let miniExpanded = (() => { try { return localStorage.getItem('govcon-mini-exp') === '1'; } catch { return false; } })();
let miniGrow = miniExpanded ? 1 : 0;
export function toggleMiniExpand(v = !miniExpanded) { miniExpanded = v; try { localStorage.setItem('govcon-mini-exp', v ? '1' : '0'); } catch { /* ignore */ } }
function drawMini(ctx: CanvasRenderingContext2D, cw: number, ch: number, D: MapData, S: MapState, dt: number) {
  miniGrow += ((miniExpanded ? 1 : 0) - miniGrow) * (1 - Math.exp(-Math.min(0.1, dt) * 10));
  const small = Math.max(120, Math.min(165, cw * 0.12)), big = Math.max(220, Math.min(340, cw * 0.26, ch * 0.45));
  const size = Math.round(small + (big - small) * miniGrow), cap = 20;
  const x0 = cw - size - 16, y0 = ch - size - cap - 16;
  // zoom widens with speed; on foot it closes in
  const span = (S.foot ? 65 : 95 + Math.min(1, Math.abs(S.speed) / 24) * 175) * (1 + miniGrow * 0.7);
  const kWant = size / 2 / span;
  const headUp = !ST.north;
  const hh = S.camH ?? S.h;
  const rWant = headUp ? -Math.PI / 2 - scrAng(D, hh) : 0;
  const a = 1 - Math.exp(-dt * 4), ar = 1 - Math.exp(-dt * 8);
  if (!view.init) { view.k = kWant; view.rot = rWant; view.init = true; }
  view.k += (kWant - view.k) * a; view.rot = angLerp(view.rot, rWant, ar);
  const k = view.k, rot = view.rot, fy = D.flip ? -1 : 1;
  const ox = x0 + size / 2, oy = y0 + size * (headUp ? 0.62 : 0.5);
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const T = (x: number, z: number): [number, number] => { const u = (x - S.x) * k, v = (z - S.z) * k * fy; return [ox + u * cs - v * sn, oy + u * sn + v * cs]; };
  // frame
  ctx.fillStyle = COL.frame; ctx.beginPath(); ctx.roundRect(x0 - 5, y0 - 5, size + 10, size + cap + 10, 12); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.roundRect(x0, y0, size, size, 8); ctx.clip();
  // the static map, rotated around the player
  ctx.save(); ctx.translate(ox, oy); ctx.rotate(rot); ctx.scale(k / PX, k * fy / PX);
  ctx.imageSmoothingEnabled = true; ctx.drawImage(D.canvas!, -(S.x + MARGIN) * PX, -(S.z + MARGIN + (D.oz || 0)) * PX);
  ctx.restore();
  // traffic
  ctx.fillStyle = 'rgba(230,236,245,0.75)';
  for (const c of S.ai) { const d = Math.hypot(c.x - S.x, c.z - S.z); if (d > span * 1.6) continue; const [u, v] = T(c.x, c.z); ctx.fillRect(u - 1.5, v - 1.5, 3, 3); }
  // GPS route
  if (route) drawRoute(ctx, route.pts, T, 4);
  // landmarks and places
  const inBox = (u: number, v: number, m = 0) => u > x0 + m && v > y0 + m && u < x0 + size - m && v < y0 + size - m;
  for (const l of marks(D, S)) { const [u, v] = T(l.x, l.z); if (inBox(u, v, -8)) icon(ctx, u, v, 6, '#7a6a3a', l.icon); }
  for (const p of S.places) { if (p === S.target) continue; const [u, v] = T(p.x, p.z); if (!inBox(u, v, -8)) continue; const K = kindOf(p.kind); icon(ctx, u, v, 7, K.c, K.g); }
  // parked car
  if (S.foot && S.parked) { const [u, v] = T(S.parked.x, S.parked.z); const cl = clampTo(u, v, ox, oy, x0, y0, size, 10); carMark(ctx, cl[0], cl[1], rot + scrAng(D, S.parked.h)); }
  // target: on the map, or pinned to the edge in its direction
  if (S.target) {
    const [u, v] = T(S.target.x, S.target.z), K = kindOf(S.target.kind), cl = clampTo(u, v, ox, oy, x0, y0, size, 11);
    if (cl[2]) { ctx.fillStyle = COL.route; ctx.beginPath(); ctx.arc(cl[0], cl[1], 12, 0, 7); ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1; }
    icon(ctx, cl[0], cl[1], 8.5, K.c, K.g, COL.route);
  }
  // the player
  playerMark(ctx, ox, oy, S.foot, rot + scrAng(D, S.foot ? S.h : S.h));
  ctx.restore();
  // compass: an N bubble on the rim (click to switch heading-up / north-up)
  const na = rot - Math.PI / 2, R = size / 2 - 2;
  let nx = ox + Math.cos(na) * size, ny = oy + Math.sin(na) * size;
  [nx, ny] = clampTo(nx, ny, ox, oy, x0, y0, size, 0);
  nx = Math.max(x0 + 2, Math.min(x0 + size - 2, nx)); ny = Math.max(y0 + 2, Math.min(y0 + size - 2, ny)); void R;
  ctx.fillStyle = ST.north ? COL.gold : '#13284a'; ctx.strokeStyle = COL.gold; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(nx, ny, 9, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = ST.north ? '#13284a' : '#fff'; ctx.font = '800 11px "Public Sans", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('N', nx, ny + 0.5);
  buttons.push({ r: [nx - 11, ny - 11, nx + 11, ny + 11], fn: toggleNorthUp });
  // buttons: minimize and full map
  const bw = 22, by = y0 + 6;
  btn(ctx, x0 + size - bw - 6, by, bw, 'min', () => toggleMinimap(false));
  btn(ctx, x0 + size - bw * 2 - 10, by, bw, 'big', () => toggleBigMap(true));
  // caption: the road you are on, or the GPS distance
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = '600 11.5px "Public Sans", sans-serif';
  const here = S.foot ? null : nearestRoad(D, S.x, S.z, S.y);
  const road = here && here.d < 14 ? here.r.name : S.foot ? 'On foot' : '';
  ctx.fillStyle = COL.ink; ctx.fillText(fit(ctx, road, size - (route ? 70 : 4)), x0 + 2, y0 + size + cap / 2 + 2);
  if (route && S.target) { ctx.textAlign = 'right'; ctx.fillStyle = COL.route; ctx.fillText(dist(route.len), x0 + size - 2, y0 + size + cap / 2 + 2); }
  // the whole minimap area: click grows or shrinks it in its corner
  buttons.push({ r: [x0, y0, x0 + size, y0 + size + cap], fn: () => toggleMiniExpand() });
  lastMini = [x0 - 5, y0 - 5, size + 10, size + cap + 10];
}
let lastMini: number[] = [0, 0, 0, 0];
/** The minimap's screen rectangle [x, y, w, h] (CSS px), for hit tests elsewhere. */
export const miniRect = () => lastMini;

function drawCompass(ctx: CanvasRenderingContext2D, cw: number, ch: number, D: MapData, S: MapState) {
  const R = 22, cx = cw - R - 18, cy = ch - R - 18;
  const rot = ST.north ? 0 : -Math.PI / 2 - scrAng(D, S.camH ?? S.h);
  ctx.fillStyle = COL.frame; ctx.beginPath(); ctx.arc(cx, cy, R + 4, 0, 7); ctx.fill();
  ctx.strokeStyle = COL.gold; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
  // north needle
  const na = rot - Math.PI / 2;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(na + Math.PI / 2);
  ctx.fillStyle = '#ef7d72'; ctx.beginPath(); ctx.moveTo(0, -R + 5); ctx.lineTo(5, 0); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9d3df'; ctx.beginPath(); ctx.moveTo(0, R - 5); ctx.lineTo(5, 0); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff'; ctx.font = '800 9px "Public Sans", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('N', cx + Math.cos(na) * (R + 10), cy + Math.sin(na) * (R + 10));
  // GPS bearing tick
  if (S.target) {
    const fy = D.flip ? -1 : 1, u = S.target.x - S.x, v = (S.target.z - S.z) * fy, ta = Math.atan2(v, u) + rot;
    ctx.fillStyle = COL.route; ctx.beginPath(); ctx.arc(cx + Math.cos(ta) * R, cy + Math.sin(ta) * R, 4, 0, 7); ctx.fill();
  }
  buttons.push({ r: [cx - R - 4, cy - R - 4, cx + R + 4, cy + R + 4], fn: () => toggleMinimap(true) });
  lastMini = [cx - R - 4, cy - R - 4, R * 2 + 8, R * 2 + 8];
}

function drawBig(ctx: CanvasRenderingContext2D, cw: number, ch: number, D: MapData, S: MapState) {
  const pad = 28, top = 96, bottom = 34, legW = cw > 900 ? 190 : 0;
  const z0 = D.oz ? -150 : 0; // [cars] fit the airport terminal in too (the runway is a drag away)
  const fitK = Math.min((cw - pad * 2 - legW) / D.W, (ch - top - bottom) / (D.H - z0));
  if (!ST.view) ST.view = { cx: D.W / 2, cz: (D.H + z0) / 2, k: fitK };
  const V = ST.view, fy = D.flip ? -1 : 1, k = V.k, ox = (cw - legW) / 2, oy = top + (ch - top - bottom) / 2;
  const T = (x: number, z: number): [number, number] => [ox + (x - V.cx) * k, oy + (z - V.cz) * k * fy];
  bigT = { ox, oy, k, fy };
  ctx.fillStyle = 'rgba(10,18,32,0.94)'; ctx.fillRect(0, 0, cw, ch);
  ctx.save(); ctx.beginPath(); ctx.rect(0, top - 6, cw, ch - top - bottom + 12); ctx.clip();
  ctx.save(); ctx.translate(ox, oy); ctx.scale(k / PX, k * fy / PX); ctx.drawImage(D.canvas!, -(V.cx + MARGIN) * PX, -(V.cz + MARGIN + (D.oz || 0)) * PX); ctx.restore();
  // labels: water and districts, then roads
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const l of D.labels) {
    const [u, v] = T(l.x, l.z);
    ctx.font = l.kind === 'water' ? 'italic 600 13px "Source Serif 4", Georgia, serif' : l.kind === 'park' ? 'italic 600 11px "Public Sans", sans-serif' : '700 11px "Public Sans", sans-serif';
    ctx.fillStyle = l.kind === 'water' ? '#8fbce0' : l.kind === 'park' ? '#a9d7a0' : 'rgba(233,238,245,0.55)';
    if (l.kind === 'water') { ctx.save(); ctx.translate(u, v); ctx.rotate(-Math.PI / 2); ctx.fillText(l.text, 0, 0); ctx.restore(); }
    else ctx.fillText(l.kind === 'district' ? l.text.toUpperCase() : l.text, u, v);
  }
  for (const L of D.roadLabels || []) {
    if (!L.major && k < 1.15) continue;
    ctx.font = (L.major ? '700 10.5px' : '600 9.5px') + ' "Public Sans", sans-serif';
    const w = ctx.measureText(L.text).width; if (w > L.len * k * 0.95) continue;
    const [u, v] = T(L.x, L.z); let a = Math.atan2(Math.sin(L.a) * fy, Math.cos(L.a)); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI;
    ctx.save(); ctx.translate(u, v); ctx.rotate(a);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(12,20,34,0.85)'; ctx.strokeText(L.text, 0, 0); ctx.fillStyle = L.major ? '#ffffff' : '#d5dde8'; ctx.fillText(L.text, 0, 0);
    ctx.restore();
  }
  if (route) drawRoute(ctx, route.pts, T, 5);
  // landmarks
  for (const l of marks(D, S)) {
    const [u, v] = T(l.x, l.z); icon(ctx, u, v, 8, '#7a6a3a', l.icon);
    if (l.name && k > 0.55) { ctx.font = '600 10px "Public Sans", sans-serif'; label(ctx, l.name, u, v + 15, '#e9dcb0'); }
  }
  // places
  const r = 10;
  for (const p of S.places) {
    const [u, v] = T(p.x, p.z), K = kindOf(p.kind), on = p === S.target, hov = ST.hover === p;
    icon(ctx, u, v, on || hov ? r + 2 : r, K.c, K.g, on ? COL.route : hov ? '#fff' : null);
    bigHits.push({ x: u, y: v, r: r + 4, p });
  }
  // player and parked car
  if (S.foot && S.parked) { const [u, v] = T(S.parked.x, S.parked.z); carMark(ctx, u, v, scrAng(D, S.parked.h)); }
  const [pu, pv] = T(S.x, S.z); playerMark(ctx, pu, pv, S.foot, scrAng(D, S.h), 1.3);
  // hovered place name
  if (ST.hover) { const [u, v] = T(ST.hover.x, ST.hover.z); ctx.font = '700 12.5px "Public Sans", sans-serif'; tip(ctx, `${ST.hover.name} · ${kindOf(ST.hover.kind).label}`, u, v - 22, cw); }
  ctx.restore();
  // header, legend and hints
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#fff'; ctx.font = '600 22px "Source Serif 4", Georgia, serif'; ctx.fillText(D.label, pad, 80); const lw = ctx.measureText(D.label).width;
  ctx.font = '600 12px "Public Sans", sans-serif'; ctx.fillStyle = COL.mut;
  const tgt = S.target ? `GPS: ${S.target.name}${route ? ' · ' + dist(route.len) : ''}` : 'No GPS destination';
  ctx.fillText(tgt, pad + lw + 18, 79);
  legend(ctx, cw, ch, D, S, top);
  ctx.textAlign = 'center'; ctx.fillStyle = COL.mut; ctx.font = '600 12px "Public Sans", sans-serif';
  ctx.fillText('Click a place to set the GPS, then travel there with the gold button · drag to pan · wheel to zoom · M or Esc to close', cw / 2, ch - 15);
  // fast travel to the GPS destination
  if (S.target && route && travelHook) {
    const t = travelHook(S.target, route.len);
    if (t) {
      ctx.font = '700 14px "Public Sans", sans-serif'; const w = ctx.measureText(t.label).width + 36, h = 38, x = cw / 2 - w / 2, y = ch - 72;
      ctx.fillStyle = t.ok ? '#c9a23a' : 'rgba(19,40,74,0.92)'; ctx.strokeStyle = 'rgba(201,162,58,0.9)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = t.ok ? '#13284a' : COL.mut; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t.label, cw / 2, y + h / 2 + 1);
      ctx.textBaseline = 'alphabetic';
      if (t.ok) { const tg = S.target, len = route.len; buttons.push({ r: [x, y, x + w, y + h], fn: () => t.go(tg, len) }); }
    }
  }
  // close button
  btn(ctx, cw - pad - 26, 60, 26, 'close', () => toggleBigMap(false));
}
/** The city sets this: what the big map's fast-travel button says and does for a GPS destination. */
export type TravelOffer = { label: string; ok: boolean; go: (t: MapPlace, len: number) => void } | null;
let travelHook: ((t: MapPlace, len: number) => TravelOffer) | null = null;
export function setTravelHook(f: typeof travelHook) { travelHook = f; }
let bigT = { ox: 0, oy: 0, k: 1, fy: 1 };

function legend(ctx: CanvasRenderingContext2D, cw: number, ch: number, D: MapData, S: MapState, top: number) {
  const kinds: string[] = []; for (const p of S.places) { const g = kindOf(p.kind).label; if (!kinds.includes(g)) kinds.push(g); }
  const rows: [string, (x: number, y: number) => void][] = [];
  const has = (c: string) => D.roads.some(r => r.cls === c), hasS = (s: string) => D.roads.some(r => r.struct === s);
  const swatch = (col: string, w: number, dash = false) => (x: number, y: number) => { ctx.strokeStyle = COL.casing; ctx.lineWidth = w + 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 22, y); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = w; if (dash) ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 22, y); ctx.stroke(); ctx.setLineDash([]); };
  if (has('freeway')) rows.push(['Freeway', swatch(COL.freeway, 6)]);
  if (has('parkway')) rows.push(['Parkway', swatch(COL.parkway, 4.5)]);
  if (has('avenue')) rows.push(['Avenue', swatch(COL.avenue, 4.5)]);
  rows.push(['Street', swatch(COL.local, 3)]);
  if (hasS('tunnel')) rows.push(['Tunnel', swatch(COL.tunnel, 2.5, true)]);
  rows.push(['GPS route', swatch(COL.route, 4)]);
  const seen = new Set<string>();
  for (const p of S.places) { const K = kindOf(p.kind); if (seen.has(K.label)) continue; seen.add(K.label); rows.push([K.label, (x, y) => icon(ctx, x + 11, y, 7, K.c, K.g)]); }
  rows.push(['You', (x, y) => playerMark(ctx, x + 11, y, false, -Math.PI / 2, 0.9)]);
  const lh = 19, w = 160, h = rows.length * lh + 30, x = cw - w - 24, y = Math.max(top, ch - h - 44);
  ctx.fillStyle = 'rgba(19,40,74,0.9)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = COL.gold; ctx.font = '700 11px "Public Sans", sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('LEGEND', x + 12, y + 15);
  ctx.font = '600 11.5px "Public Sans", sans-serif';
  rows.forEach(([t, draw], i) => { const yy = y + 34 + i * lh; draw(x + 12, yy); ctx.fillStyle = COL.ink; ctx.fillText(t, x + 44, yy); });
}

// ---------- small drawing helpers ----------
function drawRoute(ctx: CanvasRenderingContext2D, pts: [number, number][], T: (x: number, z: number) => [number, number], w: number) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const path = () => { ctx.beginPath(); pts.forEach(([x, z], i) => { const [u, v] = T(x, z); i ? ctx.lineTo(u, v) : ctx.moveTo(u, v); }); };
  path(); ctx.strokeStyle = COL.routeCase; ctx.lineWidth = w + 2.5; ctx.stroke();
  path(); ctx.strokeStyle = COL.route; ctx.lineWidth = w; ctx.stroke();
}
function playerMark(ctx: CanvasRenderingContext2D, x: number, y: number, foot: boolean, a: number, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2); ctx.scale(s, s);
  if (foot) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 16, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd76a'; ctx.strokeStyle = '#13284a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#13284a'; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(3.5, -4.5); ctx.lineTo(-3.5, -4.5); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#13284a'; ctx.lineWidth = 2; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 7); ctx.lineTo(0, 3.5); ctx.lineTo(-7, 7); ctx.closePath(); ctx.stroke(); ctx.fill();
  }
  ctx.restore();
}
function carMark(ctx: CanvasRenderingContext2D, x: number, y: number, a: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2);
  ctx.fillStyle = '#ef7d72'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(-4, -7, 8, 14, 2.5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(19,40,74,0.8)'; ctx.fillRect(-2.8, -4, 5.6, 2.6);
  ctx.restore();
}
function btn(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, kind: string, fn: () => void) {
  ctx.fillStyle = 'rgba(19,40,74,0.92)'; ctx.strokeStyle = 'rgba(201,162,58,0.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(x, y, s, s, 5); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.beginPath();
  const c = s / 2, q = s * 0.26;
  if (kind === 'min') { ctx.moveTo(x + c - q, y + c + q * 0.6); ctx.lineTo(x + c + q, y + c + q * 0.6); }
  else if (kind === 'close') { ctx.moveTo(x + c - q, y + c - q); ctx.lineTo(x + c + q, y + c + q); ctx.moveTo(x + c + q, y + c - q); ctx.lineTo(x + c - q, y + c + q); }
  else { ctx.moveTo(x + c - q, y + c - q + 3); ctx.lineTo(x + c - q, y + c - q); ctx.lineTo(x + c - q + 3, y + c - q); ctx.moveTo(x + c + q, y + c + q - 3); ctx.lineTo(x + c + q, y + c + q); ctx.lineTo(x + c + q - 3, y + c + q); ctx.moveTo(x + c - q, y + c - q); ctx.lineTo(x + c + q, y + c + q); }
  ctx.stroke();
  buttons.unshift({ r: [x - 2, y - 2, x + s + 2, y + s + 2], fn });
}
function clampTo(u: number, v: number, ox: number, oy: number, x0: number, y0: number, size: number, m: number): [number, number, boolean] {
  const lo = [x0 + m, y0 + m], hi = [x0 + size - m, y0 + size - m];
  if (u >= lo[0] && u <= hi[0] && v >= lo[1] && v <= hi[1]) return [u, v, false];
  const dx = u - ox, dy = v - oy; let t = 1;
  if (dx > 0) t = Math.min(t, (hi[0] - ox) / dx); if (dx < 0) t = Math.min(t, (lo[0] - ox) / dx);
  if (dy > 0) t = Math.min(t, (hi[1] - oy) / dy); if (dy < 0) t = Math.min(t, (lo[1] - oy) / dy);
  return [ox + dx * t, oy + dy * t, true];
}
function fit(ctx: CanvasRenderingContext2D, t: string, w: number) { if (ctx.measureText(t).width <= w) return t; while (t.length > 1 && ctx.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
const dist = (m: number) => m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
function label(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, col: string) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(12,20,34,0.85)'; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y);
}
function tip(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, cw: number) {
  const w = ctx.measureText(t).width + 18; x = Math.max(w / 2 + 6, Math.min(cw - w / 2 - 6, x));
  ctx.fillStyle = 'rgba(19,40,74,0.95)'; ctx.strokeStyle = COL.gold; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 13, w, 26, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y + 0.5);
}

// ---------- input (CSS px relative to the world canvas) ----------
/** A click on the map UI. Returns the place picked on the full map (undefined = nothing), or true when a button handled it. */
export function mapClick(x: number, y: number): { handled: boolean; place?: MapPlace | null; at?: [number, number] } {
  if (ST.big) {
    if (drag && drag.moved) return { handled: true };
    for (const b of buttons) if (x >= b.r[0] && x <= b.r[2] && y >= b.r[1] && y <= b.r[3]) { b.fn(); return { handled: true }; }
    let best: { p: MapPlace; d: number } | null = null;
    for (const h of bigHits) { const d = Math.hypot(h.x - x, h.y - y); if (d < h.r && (!best || d < best.d)) best = { p: h.p, d }; }
    if (best) return { handled: true, place: best.p };
    // empty map: drop a waypoint there (GTA style)
    const V = ST.view; if (V && y > 96) return { handled: true, at: [(x - bigT.ox) / bigT.k + V.cx, (y - bigT.oy) / (bigT.k * bigT.fy) + V.cz] };
    return { handled: true };
  }
  for (const b of buttons) if (x >= b.r[0] && x <= b.r[2] && y >= b.r[1] && y <= b.r[3]) { b.fn(); return { handled: true }; }
  return { handled: false };
}
export function mapHover(x: number, y: number) {
  if (!ST.big) return;
  if (drag) {
    const V = ST.view; if (!V) return;
    if (Math.hypot(x - drag.x, y - drag.y) > 4) drag.moved = true;
    V.cx = drag.cx - (x - drag.x) / bigT.k; V.cz = drag.cz - (y - drag.y) / (bigT.k * bigT.fy); return;
  }
  let best: { p: MapPlace; d: number } | null = null;
  for (const h of bigHits) { const d = Math.hypot(h.x - x, h.y - y); if (d < h.r && (!best || d < best.d)) best = { p: h.p, d }; }
  ST.hover = best ? best.p : null;
}
export function mapDragStart(x: number, y: number) { if (ST.big && ST.view) drag = { x, y, cx: ST.view.cx, cz: ST.view.cz, moved: false }; }
export function mapDragEnd() { setTimeout(() => { drag = null; }, 0); }
/** Wheel over the full map: zoom around the cursor. */
export function mapWheel(x: number, y: number, dy: number, D: MapData | null) {
  if (!ST.big || !ST.view || !D) return false;
  const V = ST.view, f = dy < 0 ? 1.15 : 1 / 1.15, k0 = V.k, fitK = bigT.k && V.k ? V.k : 1;
  const k1 = Math.max(0.3, Math.min(4, k0 * f)); void fitK;
  const wx = V.cx + (x - bigT.ox) / k0, wz = V.cz + (y - bigT.oy) / (k0 * bigT.fy);
  V.k = k1; V.cx = wx - (x - bigT.ox) / k1; V.cz = wz - (y - bigT.oy) / (k1 * bigT.fy);
  return true;
}

// ---------- map data builders ----------
const LANDMARK_NAMES: Record<string, string> = { obelisk: 'The Monument', obs_tower: 'Observation Tower', rocket: 'Rocket Park', pier: 'The Pier', marina: 'Marina' };
const LANDMARK_ICONS: Record<string, string> = { obelisk: 'monument', obs_tower: 'tower2', rocket: 'monument', pier: 'anchor', marina: 'anchor' };
type Blk = { i: number; j: number; kind: string; name?: string; monument?: string };
type Mega = { id: string; model: string; i0: number; j0: number; i1: number; j1: number; ground: string };

function megaLandmarks(megas: Mega[], R: number, P: number, out: MapData['landmarks']) {
  for (const m of megas) {
    const cx = (R + m.i0 * P + m.i1 * P + P) / 2, cz = (R + m.j0 * P + m.j1 * P + P) / 2;
    out.push({ id: m.id, x: cx, z: cz, name: m.id === 'pentagon' ? 'The Pentagon' : m.id === 'capitol' ? 'The Capitol' : '', icon: m.id === 'pentagon' ? 'pentagon' : 'dome' });
  }
}
function blockLabels(blocks: Blk[], R: number, P: number, B: number, river: [number, number] | null, H: number, waterName: string, out: MapData['labels']) {
  const seen = new Set<string>();
  const groups = new Map<string, Blk[]>();
  for (const b of blocks) if (b.name) { let l = groups.get(b.name); if (!l) groups.set(b.name, l = []); l.push(b); }
  for (const [name, bs] of groups) {
    if (seen.has(name)) continue; seen.add(name);
    const x = bs.reduce((s, b) => s + R + b.i * P + B / 2, 0) / bs.length, z = bs.reduce((s, b) => s + R + b.j * P + B / 2, 0) / bs.length;
    out.push({ x, z: bs[0].kind === 'park' ? z : z, text: name, kind: bs[0].kind === 'park' ? 'park' : 'district' });
  }
  if (river) out.push({ x: (river[0] + river[1]) / 2, z: H * 0.66, text: waterName, kind: 'water' });
}

/** MapData from the 3D city: its RoadNet, colliders and the block map. */
export function mapFrom3D(key: string, label: string, c3: any, map: { blocks: Blk[]; megas: Mega[]; grid: { pitch: number; road: number; block: number } }): MapData {
  const net = c3.net, P = map.grid.pitch, R = map.grid.road, B = map.grid.block, W = net.W, H = net.H;
  const D: MapData = { key, label, W, H, flip: false, water: [], ground: [], circles: [], roads: [], nodes: new Map(), buildings: [], paths: [], landmarks: [], labels: [] };
  D.water = net.waterRects.map((r: Rect) => [...r] as Rect);
  if (net.riverX) D.water.push([net.riverX[0], -MARGIN * 2 - 700, net.riverX[1], H + MARGIN * 2]);
  const mall = net.mallRect as Rect | null;
  const inMall = (x: number, z: number) => !!mall && x > mall[0] - 1 && x < mall[2] && z > mall[1] - 1 && z < mall[3];
  for (const b of map.blocks) {
    if (b.kind === 'water') continue;
    const x0 = R + b.i * P, z0 = R + b.j * P; if (inMall(x0 + 1, z0 + 1)) continue;
    D.ground.push({ r: [x0, z0, x0 + B, z0 + B], kind: b.kind === 'park' ? 'park' : b.kind === 'plaza' ? 'plaza' : b.kind === 'beach' ? 'beach' : 'block' });
  }
  for (const m of map.megas) D.ground.push({ r: [R + m.i0 * P, R + m.j0 * P, m.i1 * P + P, m.j1 * P + P], kind: m.ground === 'park' ? 'park' : 'mega' });
  for (const sb of net.blocks) if (sb.kind === 'fill') D.ground.push({ r: [sb.x0, sb.z0, sb.x1, sb.z1], kind: 'fill' });
  if (mall) {
    D.ground.push({ r: mall, kind: 'mall' });
    // the Mall's gravel walks along its long sides and the tunnel trench
    const plan = net.plan;
    if (plan.mall) for (const j of [plan.mall.j0, plan.mall.j1]) { const south = j === plan.mall.j0, z = R + j * P + (south ? 4.5 + 7 : B - 4.5 - 7); D.paths.push({ pts: [[mall[0], z], [mall[2], z]], w: 7 }); }
    if (plan.mall) for (let i = plan.mall.i0; i < plan.mall.i1; i++) { const x = (i + 1) * P + R / 2; D.paths.push({ pts: [[x, mall[1]], [x, mall[3]]], w: 4 }); }
    D.labels.push({ x: (mall[0] + mall[2]) / 2, z: (mall[1] + mall[3]) / 2, text: plan.mall ? plan.mall.name : 'The Mall', kind: 'park' });
  }
  if (net.plan.riverwalk && net.riverX) { const rw = net.plan.riverwalk, x = rw.side === 'east' ? net.riverX[1] - rw.width / 2 : net.riverX[0] + rw.width / 2; D.paths.push({ pts: [[x, 0], [x, H]], w: rw.width * 0.8 }); }
  for (const c of net.circles) D.circles.push({ x: c.x, z: c.z, r: c.r, island: c.island, name: c.name });
  // [cars] the airport south of the map: kerbed blocks, apron, taxiway and the runway, and the map grows to show them
  if (net.airport) {
    const ap = net.airport; D.oz = -ap.runwayZ + ap.runwayW / 2 + 20 - MARGIN;
    for (const sb of net.blocks) if (sb.air) D.ground.push({ r: [sb.x0, sb.z0, sb.x1, sb.z1], kind: 'plaza' });
    D.ground.push({ r: [ap.apron[0], ap.apron[1], ap.apron[2], ap.apron[3]], kind: 'apron' });
    D.ground.push({ r: [-MARGIN, ap.taxiZ - 9, ap.runway[1] - 20, ap.taxiZ + 9], kind: 'runway' }, { r: [-MARGIN, ap.runwayZ - ap.runwayW / 2, ap.runway[1], ap.runwayZ + ap.runwayW / 2], kind: 'runway' });
    D.labels.push({ x: 120, z: ap.runwayZ + 34, text: 'Reagan National Airport', kind: 'park' });
  }
  for (const n of net.nodes) D.nodes.set(n.id, { x: n.x, z: n.z });
  for (const e of net.edges) D.roads.push({ id: e.id, a: e.a, b: e.b, pts: e.pts.map((p: number[]) => [p[0], p[2]]), ys: e.pts.map((p: number[]) => p[1]), cum: e.cum, len: e.len, cls: e.cls, struct: e.struct, width: e.width, name: e.name, cover: e.cover });
  // building footprints: the big colliders (trees, posts and benches are small)
  for (const c of c3.colliders) { const w = c.x1 - c.x0, d = c.z1 - c.z0; if (w > 4 && d > 4 && w * d > 40 && c.x0 > -5 && c.z0 > (net.airport ? net.airport.fenceZ - 5 : -5) && c.x1 < W + 5 && c.z1 < H + 5) D.buildings.push([c.x0, c.z0, c.x1, c.z1]); }
  // landmarks
  megaLandmarks(map.megas, R, P, D.landmarks);
  const dc = !!net.plan.mall;
  for (const b of map.blocks) {
    const x0 = R + b.i * P, z0 = R + b.j * P, cx = x0 + B / 2, cz = z0 + B / 2, K0 = z0 + 4.5, K1 = z0 + B - 4.5;
    const mon = b.monument || (b.name === 'The Monument' ? 'obelisk' : null);
    if (mon && LANDMARK_ICONS[mon]) D.landmarks.push({ x: cx, z: cz, name: LANDMARK_NAMES[mon] || '', icon: LANDMARK_ICONS[mon] });
    if (!dc) continue;
    if (b.name === 'The Mall' && b.i === 9 && b.j === 2) D.landmarks.push({ x: cx, z: K0 + 22, name: 'The Castle', icon: 'castle' });
    if (b.name === 'The Mall' && b.i === 8 && b.j === 2) D.landmarks.push({ x: cx, z: K0 + 20, name: 'Natural History', icon: 'museum' });
    if (b.name === 'The Mall' && b.i === 8 && b.j === 3) D.landmarks.push({ x: cx, z: K1 - 20, name: 'American History', icon: 'museum' });
    if (b.name === 'The Mall' && b.i === 10 && b.j === 2) D.landmarks.push({ x: cx, z: cz, name: '', icon: 'fountain' });
    if (b.name === 'West Potomac Park') D.landmarks.push({ x: cx, z: K0 + 20, name: 'The Memorial', icon: 'memorial' });
    if (b.i === 10 && b.j === 8 && b.kind === 'park') D.landmarks.push({ x: cx, z: cz, name: 'The Cathedral', icon: 'church' });
    if (b.i === 11 && b.j === 5 && c3.bld && c3.bld.dc) D.landmarks.push({ x: cx, z: cz, name: 'Union Station', icon: 'train' });
  }
  for (const c of net.circles) D.landmarks.push({ x: c.x, z: c.z, name: c.name, icon: 'fountain' });
  blockLabels(map.blocks.filter(b => !inMall(R + b.i * P + 1, R + b.j * P + 1) && b.name !== 'The Monument'), R, P, B, net.riverX, H, dc ? 'Potomac River' : 'River', D.labels);
  return finishMap(D);
}

/** MapData from the 2D sprite city (no WebGL): grid roads, water, blocks and the lot footprints. y is drawn upward. */
export function mapFromGrid(key: string, label: string, g: { W: number; H: number; edges: any[]; water: Rect[]; river: { x0: number; x1: number } | null; blocks: Blk[]; megas: Mega[]; solids: Rect[]; grid: { pitch: number; road: number; block: number } }): MapData {
  const P = g.grid.pitch, R = g.grid.road, B = g.grid.block;
  const D: MapData = { key, label, W: g.W, H: g.H, flip: true, water: g.water.map(r => [...r] as Rect), ground: [], circles: [], roads: [], nodes: new Map(), buildings: g.solids.map(r => [...r] as Rect), paths: [], landmarks: [], labels: [] };
  if (g.river && g.river.x1 > 0) D.water.push([g.river.x0, -MARGIN * 2, g.river.x1, g.H + MARGIN * 2]);
  for (const b of g.blocks) { if (b.kind === 'water') continue; const x0 = R + b.i * P, z0 = R + b.j * P; D.ground.push({ r: [x0, z0, x0 + B, z0 + B], kind: b.kind === 'park' ? 'park' : b.kind === 'plaza' ? 'plaza' : b.kind === 'beach' ? 'beach' : 'block' }); }
  for (const m of g.megas) D.ground.push({ r: [R + m.i0 * P, R + m.j0 * P, m.i1 * P + P, m.j1 * P + P], kind: m.ground === 'park' ? 'park' : 'mega' });
  g.edges.forEach((e, k) => {
    D.nodes.set(e.a, { x: e.x, z: e.y }); D.nodes.set(e.b, { x: e.x2, z: e.y2 });
    const len = Math.hypot(e.x2 - e.x, e.y2 - e.y);
    D.roads.push({ id: 'e' + k, a: e.a, b: e.b, pts: [[e.x, e.y], [e.x2, e.y2]], ys: [0, 0], cum: [0, len], len, cls: 'local', struct: e.bridge ? 'bridge' : 'grade', width: 18, name: '' });
  });
  megaLandmarks(g.megas, R, P, D.landmarks);
  for (const b of g.blocks) { const mon = b.monument || (b.name === 'The Monument' ? 'obelisk' : null); if (mon && LANDMARK_ICONS[mon]) D.landmarks.push({ x: R + b.i * P + B / 2, z: R + b.j * P + B / 2, name: LANDMARK_NAMES[mon] || '', icon: LANDMARK_ICONS[mon] }); }
  blockLabels(g.blocks.filter(b => b.name !== 'The Monument'), R, P, B, g.river && g.river.x1 > 0 ? [g.river.x0, g.river.x1] : null, g.H, 'River', D.labels);
  return finishMap(D);
}
