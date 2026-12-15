// @ts-nocheck
// GovCon Tycoon: office life. Staff work at their desks, get up for coffee, chat at the bar or the
// sofa, and walk back. Paths come from a small A* grid over the scene's props.

const CELL = 0.25;
const LOUNGE_KINDS = { coffee_bar: 1.0, sofa: 0.8, water_cooler: 0.6, printer: 0.5, conf_table: 0.4, whiteboard: 0.3 };

function inRect(x, y, r, pad = 0) { return x >= r[0] - pad && x <= r[2] + pad && y >= r[1] - pad && y <= r[3] + pad; }

// A static occupancy grid for a scene (walls, blocks and solid props, padded by body radius).
export function buildGrid(d) {
  const gw = Math.ceil(d.w / CELL), gh = Math.ceil(d.d / CELL);
  const g = new Uint8Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL;
    let bad = x < 0.3 || y < 0.3 || x > d.w - 0.3 || y > d.d - 0.3;
    if (!bad) for (const b of d.blocks) if (inRect(x, y, b, 0.15)) { bad = true; break; }
    if (!bad) for (const p of d.props) if (p.solid && inRect(x, y, p.foot, 0.15)) { bad = true; break; }
    g[j * gw + i] = bad ? 1 : 0;
  }
  return { g, gw, gh };
}
const cellOf = (v) => Math.floor(v / CELL);
const free = (G, i, j) => i >= 0 && j >= 0 && i < G.gw && j < G.gh && !G.g[j * G.gw + i];

function nearestFree(G, x, y) {
  const ci = cellOf(x), cj = cellOf(y);
  if (free(G, ci, cj)) return [ci, cj];
  for (let r = 1; r < 8; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
    if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
    if (free(G, ci + di, cj + dj)) return [ci + di, cj + dj];
  }
  return null;
}
function los(G, a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (CELL / 2));
  for (let k = 1; k < n; k++) { const t = k / n; if (!free(G, cellOf(a.x + (b.x - a.x) * t), cellOf(a.y + (b.y - a.y) * t))) return false; }
  return true;
}
// Path in metres from (sx,sy) to (tx,ty), smoothed; null if unreachable.
export function findPath(G, sx, sy, tx, ty) {
  const s = nearestFree(G, sx, sy), t = nearestFree(G, tx, ty);
  if (!s || !t) return null;
  const N = G.gw * G.gh, si = s[1] * G.gw + s[0], ti = t[1] * G.gw + t[0];
  const gs = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), done = new Uint8Array(N);
  const open = [si]; gs[si] = 0;
  const h = (k) => Math.hypot((k % G.gw) - t[0], Math.floor(k / G.gw) - t[1]);
  let found = false, guard = 0;
  while (open.length && guard++ < 6000) {
    let bi = 0, bf = Infinity;
    for (let q = 0; q < open.length; q++) { const f = gs[open[q]] + h(open[q]); if (f < bf) { bf = f; bi = q; } }
    const cur = open.splice(bi, 1)[0];
    if (cur === ti) { found = true; break; }
    done[cur] = 1;
    const ci = cur % G.gw, cj = Math.floor(cur / G.gw);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const ni = ci + di, nj = cj + dj;
      if (!free(G, ni, nj)) continue;
      if (di && dj && (!free(G, ci + di, cj) || !free(G, ci, cj + dj))) continue; // no corner cutting
      const nk = nj * G.gw + ni; if (done[nk]) continue;
      const ng = gs[cur] + (di && dj ? 1.414 : 1);
      if (ng < gs[nk]) { gs[nk] = ng; from[nk] = cur; if (!open.includes(nk)) open.push(nk); }
    }
  }
  if (!found) return null;
  const cells = []; for (let k = ti; k !== -1; k = from[k]) cells.push({ x: (k % G.gw + 0.5) * CELL, y: (Math.floor(k / G.gw) + 0.5) * CELL });
  cells.reverse();
  const pts = [{ x: sx, y: sy }, ...cells, { x: tx, y: ty }];
  // string-pull: keep only the corners we need
  const out = [pts[0]]; let a = 0;
  while (a < pts.length - 1) {
    let b = pts.length - 1;
    while (b > a + 1 && !los(G, pts[a], pts[b])) b--;
    out.push(pts[b]); a = b;
  }
  return out;
}

// Standing spots next to the lounge props, best first.
export function loungeSpots(d, G) {
  const spots = [];
  for (const p of d.props) {
    const w = LOUNGE_KINDS[p.kind]; if (!w) continue;
    const f = p.foot, cx = (f[0] + f[2]) / 2, cy = (f[1] + f[3]) / 2;
    const cands = [[cx, f[1] - 0.45], [cx, f[3] + 0.45], [f[0] - 0.45, cy], [f[2] + 0.45, cy], [cx - 0.6, f[1] - 0.45], [cx + 0.6, f[1] - 0.45]];
    for (const [x, y] of cands) if (free(G, cellOf(x), cellOf(y))) spots.push({ x, y, kind: p.kind, fx: cx, fy: cy, w });
  }
  return spots.sort((a, b) => b.w - a.w);
}

export function dirOf(vx, vy) { return Math.abs(vx) >= Math.abs(vy) ? (vx > 0 ? 'se' : 'nw') : (vy > 0 ? 'ne' : 'sw'); }

const ACTIVITIES = {
  typing: { w: 5 }, call: { w: 2 }, think: { w: 1.5 }, coffee: { w: 1 }, idea: { w: 0.6 },
};
function pickActivity(seed) {
  let tot = 0; for (const k in ACTIVITIES) tot += ACTIVITIES[k].w;
  let r = seed * tot; for (const k in ACTIVITIES) { r -= ACTIVITIES[k].w; if (r <= 0) return k; }
  return 'typing';
}

// Called once when the office scene is built.
export function initOfficeLife(sc) {
  const d = sc.d; if (!d.spots || !d.spots.seats) return;
  sc.grid = buildGrid(d);
  sc.lounge = loungeSpots(d, sc.grid);
  sc.loungeUsed = new Set();
  for (const n of sc.npcs) {
    if (!n.office) continue;
    n.state = n.sit ? 'seat' : 'lounge';
    n.timer = 6 + Math.random() * 40;
    n.act = pickActivity(Math.random()); n.actT = 4 + Math.random() * 10;
    if (!n.sit) claimLounge(sc, n, true);
  }
}
function claimLounge(sc, n, place) {
  const opts = sc.lounge.filter((s, i) => !sc.loungeUsed.has(i));
  if (!opts.length) return false;
  const pickI = sc.lounge.indexOf(opts[Math.floor(Math.random() * Math.min(opts.length, 4))]);
  sc.loungeUsed.add(pickI); n.loungeI = pickI;
  const s = sc.lounge[pickI];
  if (place) { n.x = s.x; n.y = s.y; n.dir = dirOf(s.fx - s.x, s.fy - s.y); }
  return s;
}
function releaseLounge(sc, n) { if (n.loungeI != null) sc.loungeUsed.delete(n.loungeI); n.loungeI = null; }

// Per-frame update for office staff.
export function tickOfficeLife(sc, dt, hour) {
  if (!sc.grid) return;
  for (const n of sc.npcs) {
    if (!n.office) continue;
    n.t += dt;
    if (n.state === 'seat') {
      n.actT -= dt; if (n.actT <= 0) { n.act = pickActivity(Math.random()); n.actT = 5 + Math.random() * 12; }
      n.timer -= dt;
      const lunch = hour >= 12 && hour < 13;
      if (n.timer <= 0) {
        n.timer = 25 + Math.random() * 60;
        if (Math.random() < (lunch ? 0.5 : 0.22)) {
          const s = claimLounge(sc, n, false);
          const path = s && findPath(sc.grid, n.x, n.y, s.x, s.y);
          if (path) { n.path = path; n.pi = 1; n.state = 'walk'; n.sit = false; n.next = 'lounge'; n.walking = true; }
          else releaseLounge(sc, n);
        }
      }
    } else if (n.state === 'walk') {
      const p = n.path[n.pi];
      const dx = p.x - n.x, dy = p.y - n.y, dist = Math.hypot(dx, dy), sp = 1.25 * dt;
      if (dist <= sp) { n.x = p.x; n.y = p.y; n.pi++; if (n.pi >= n.path.length) arrive(sc, n); }
      else { n.x += dx / dist * sp; n.y += dy / dist * sp; n.dir = dirOf(dx, dy); }
      n.moving = n.state === 'walk';
    } else if (n.state === 'lounge') {
      n.moving = false; n.timer -= dt;
      if (n.timer <= 0 && n.seat) {
        releaseLounge(sc, n);
        const path = findPath(sc.grid, n.x, n.y, n.seat.x, n.seat.y);
        if (path) { n.path = path; n.pi = 1; n.state = 'walk'; n.next = 'seat'; n.walking = true; }
        else { n.x = n.seat.x; n.y = n.seat.y; n.state = 'seat'; n.sit = true; n.dir = n.seat.face || 'se'; }
      } else if (n.timer <= 0) n.timer = 20 + Math.random() * 30;
    }
  }
}
function arrive(sc, n) {
  n.walking = false; n.moving = false; n.path = null;
  if (n.next === 'lounge') {
    const s = sc.lounge[n.loungeI]; n.state = 'lounge'; n.timer = 10 + Math.random() * 18;
    if (s) n.dir = dirOf(s.fx - s.x, s.fy - s.y);
    n.act = Math.random() < 0.6 ? 'coffee' : 'chat';
  } else {
    n.state = 'seat'; n.sit = true; n.dir = n.seat.face || 'se'; n.timer = 30 + Math.random() * 60;
    n.act = pickActivity(Math.random()); n.actT = 6 + Math.random() * 10;
  }
}

// A small bubble over a person's head showing what they're doing.
export function drawActivity(ctx, n, x, y, t) {
  if (!n.office || n.walking) return;
  const vis = n.state === 'lounge' || ((Math.sin(n.t * 0.5 + (n.x * 7 + n.y * 3)) + 1) / 2 > 0.62);
  if (!vis) return;
  const a = n.act || 'typing';
  ctx.save();
  const bx = x + 16, by = y - 10, w = 34, h = 20;
  ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.strokeStyle = 'rgba(19,40,74,0.25)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(bx - w / 2, by - h / 2, w, h, 10); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx - 8, by + h / 2 - 1); ctx.lineTo(bx - 13, by + h / 2 + 6); ctx.lineTo(bx - 2, by + h / 2 - 1); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1d3557'; ctx.strokeStyle = '#1d3557'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  if (a === 'typing' || a === 'chat') {
    for (let k = 0; k < 3; k++) { const ph = (t * 3 - k * 0.35) % 1.2; const up = ph < 0.4 ? Math.sin(ph / 0.4 * Math.PI) * 3 : 0; ctx.beginPath(); ctx.arc(bx - 8 + k * 8, by - up, 2.3, 0, 7); ctx.fill(); }
  } else if (a === 'call') {
    ctx.beginPath(); ctx.moveTo(bx - 6, by - 4); ctx.quadraticCurveTo(bx - 7, by + 5, bx + 2, by + 6); ctx.stroke();
    const r = 4 + ((t * 2) % 1) * 4; ctx.globalAlpha = 1 - ((t * 2) % 1); ctx.beginPath(); ctx.arc(bx + 2, by - 2, r, -1.2, 0.2); ctx.stroke(); ctx.globalAlpha = 1;
  } else if (a === 'think') {
    ctx.font = '700 13px "Public Sans", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('?', bx, by + 5);
  } else if (a === 'idea') {
    ctx.fillStyle = '#e0a526'; ctx.beginPath(); ctx.arc(bx, by - 2, 5, 0, 7); ctx.fill(); ctx.fillRect(bx - 2.5, by + 3, 5, 3);
  } else if (a === 'coffee') {
    ctx.strokeRect(bx - 6, by - 4, 9, 9); ctx.beginPath(); ctx.arc(bx + 4, by + 0.5, 3, -1.4, 1.4); ctx.stroke();
    ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(bx - 3, by - 6); ctx.quadraticCurveTo(bx - 1 + Math.sin(t * 3) * 2, by - 9, bx - 2, by - 12); ctx.stroke(); ctx.globalAlpha = 1;
  }
  ctx.restore();
}
