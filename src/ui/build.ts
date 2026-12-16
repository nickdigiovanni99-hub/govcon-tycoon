// @ts-nocheck
// GovCon Tycoon: build mode. Buy, place, move, turn and sell furniture in your home and office.
// Pick something from the catalog (or click a piece in the room), move the mouse, R turns it, click places it.
import * as A from '../api';
import { W, BUILD, isLayoutScene, itemProps, refreshScene, catImg } from './world';
const { G, money } = A;

const B = { key: '', fid: '', u: '', r: 0, x: 0, y: 0, ok: false, why: '', group: '' };
const GRID = 0.25;
const $ = (s) => document.querySelector(s);

function panel() {
  let el = $('#build');
  if (!el) {
    el = document.createElement('div'); el.id = 'build'; el.hidden = true;
    document.querySelector('.worldwrap').appendChild(el);
    el.addEventListener('click', onPanelClick); el.addEventListener('change', onPanelChange);
  }
  return el;
}
function btn() {
  let b = $('#buildBtn');
  if (!b) {
    b = document.createElement('button'); b.id = 'buildBtn'; b.className = 'buildbtn';
    b.innerHTML = '<kbd>B</kbd> Build mode';
    b.onclick = () => toggleBuild();
    document.querySelector('.worldwrap').appendChild(b);
  }
  return b;
}
/** Called every frame by the world loop: shows the button only where you can build. */
export function buildTick() {
  const can = !!(W.scene && G.S.scene !== 'city' && isLayoutScene(W.scene.id));
  const b = btn(); b.hidden = !can || BUILD.on;
  const ww = document.querySelector('.worldwrap'); if (ww) ww.classList.toggle('building', !!BUILD.on);
  if (!can && BUILD.on) toggleBuild(false);
}
export function toggleBuild(on = !BUILD.on) {
  if (on && !(W.scene && isLayoutScene(W.scene.id))) return;
  BUILD.on = on; B.fid = ''; B.u = ''; BUILD.hide = null;
  if (on) { B.key = W.scene.d.layout; }
  panel().hidden = !on; btn().hidden = on;
  if (on) renderPanel();
}

// ---------- the side panel ----------
const thumb = (s, r) => {
  const key = (W.cat[s + '_' + r] ? s + '_' + r : Object.keys(W.cat).find(k => k.startsWith(s + '_'))); const m = W.cat[key]; if (!m) return '';
  const sc = Math.min(54 / m.a[2], 54 / m.a[3]);
  return `<span class="bthw"><i class="bth" style="width:${Math.round(m.a[2] * sc)}px;height:${Math.round(m.a[3] * sc)}px;background-position:-${(m.a[0] * sc).toFixed(1)}px -${(m.a[1] * sc).toFixed(1)}px;background-size:${(4096 * sc).toFixed(1)}px ${((catImg().naturalHeight || 1580) * sc).toFixed(1)}px"></i></span>`;
};
function statsLine() {
  const home = B.key === 'apartment';
  if (home) {
    const c = A.homeComfort(), e = A.comfortEnergy();
    return `<div class="bst"><b>Home comfort ${c}</b><span>${e ? `+${e} energy each morning, less burnout every night at home` : 'Add comfort to wake up with more energy'}</span>
      <span>Personal account ${money(A.personal())}</span></div>`;
  }
  const o = A.officeStats(), on = A.onsiteCount();
  return `<div class="bst"><b>${o.desks} desks for ${on} on site</b>${on > o.desks ? '<span class="bad">Hot-desking hurts morale: add desks</span>' : ''}
    <span>Collaboration +${o.collabPct}% output for people in the office</span><span>Focus +${o.focusPct}%</span><span>Morale +${o.morale.toFixed(1)}</span>
    <span>Company cash ${money(G.S.cash)}</span></div>`;
}
const home = () => B.key === 'apartment';
function effects(f) {
  const e = [];
  if (f.desks) e.push(`${f.desks} desk${f.desks > 1 ? 's' : ''}`);
  if (f.comfort) e.push(`comfort +${f.comfort}`);
  if (f.collab) e.push(`collab +${f.collab}`);
  if (f.focus) e.push(`focus +${f.focus}`);
  if (f.morale) e.push(`morale +${f.morale}`);
  if (f.space && !home()) e.push({ meet: 'hosts formal meetings', lounge: 'guests, team socials', play: 'team socials', kitchen: 'feeds guests and staff', private: 'one-on-ones' }[f.space]);
  if (f.gym) e.push('home workouts');
  if (f.act === 'stretch') e.push('daily stretch');
  return e.join(', ');
}
export function renderPanel() {
  const el = panel(); if (!BUILD.on) return;
  const home = B.key === 'apartment';
  const list = A.FURN.filter(f => A.canPlaceHere(f, B.key));
  const groups = [...new Set(list.map(f => f.group))];
  if (!groups.includes(B.group)) B.group = groups[0];
  const sel = B.u ? A.roomItems(B.key).find(i => i.u === B.u) : null, sf = A.FURN_BY_ID[sel ? sel.f : B.fid];
  el.innerHTML = `<header><h3>${home ? 'Furnish your home' : 'Build out the office'}</h3><button class="bx" data-b="close" aria-label="Close build mode">Done</button></header>
    ${statsLine()}
    <div class="btabs">${groups.map(g => `<button data-g="${g}" class="${g === B.group ? 'on' : ''}">${g}</button>`).join('')}</div>
    <div class="bgrid">${list.filter(f => f.group === B.group).map(f => `<button class="bitem${B.fid === f.id ? ' on' : ''}" data-f="${f.id}" title="${f.desc}">
      ${thumb(f.parts[0].s, f.rots[0])}<b>${f.name}</b><small>${money(f.price)}</small><em>${effects(f)}</em></button>`).join('')}</div>
    <div class="bsel">${sf ? `<b>${sel ? 'Moving' : 'Placing'}: ${sf.name}</b><span>${sf.desc}</span>${sel && sf.moveFee ? `<span>Built in: moving it costs ${money(sf.moveFee)}.</span>` : ''}
      <div class="bacts"><button class="btn sm" data-b="rot">Turn (R)</button>${sel ? `<button class="btn sm" data-b="sell">Sell for ${money(Math.round(sf.price / 2))} (Del)</button>` : ''}<button class="btn sm ghost" data-b="cancel">Cancel (Esc)</button></div>
      ${sel && !home ? assignUI(sel) : ''}
      ${B.why ? `<span class="bad">${B.why}</span>` : ''}`
      : `<span>Pick something to buy, or click a piece in the room to move it. Walk with WASD to see more of the room.</span>`}</div>`;
}
// Who sits here: one picker per seat. Your own executive desk is not assignable.
function assignUI(sel) {
  const seats = A.assignableSeats(B.key).filter(st => st.u === sel.u); if (!seats.length) return '';
  const people = G.S.employees.filter(e => e.mode !== 'remote').slice().sort((a, b) => a.name.localeCompare(b.name));
  return `<div class="bassign"><b>${sel.f === 'private_office' ? 'Whose office is this?' : 'Who sits here?'}</b>${seats.map((st, i) => {
    const cur = A.seatHolder(st.key);
    return `<label>${seats.length > 1 ? `Seat ${i + 1}` : 'Assigned to'} <select data-seat="${st.key}"><option value="">Open seat (anyone)</option>${people.map(e => `<option value="${e.id}"${e.id === cur ? ' selected' : ''}>${e.name}, ${A.titleOf(e)}</option>`).join('')}</select></label>`;
  }).join('')}<small>${sel.f === 'private_office' ? 'Their own office: +4 morale and better focus.' : 'A desk of their own: +1 morale.'} Remote staff are not listed.</small></div>`;
}
function onPanelChange(e) {
  const t = e.target; if (!t.dataset || !t.dataset.seat) return;
  A.assignSeat(t.dataset.seat, t.value); refreshScene(); renderPanel();
}
function onPanelClick(e) {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.g) { B.group = t.dataset.g; renderPanel(); return; }
  if (t.dataset.f) { cancelMove(); B.fid = t.dataset.f; B.r = A.FURN_BY_ID[B.fid].rots[0]; B.why = ''; renderPanel(); document.getElementById('world').focus(); return; }
  const b = t.dataset.b;
  if (b === 'close') toggleBuild(false);
  else if (b === 'rot') turn();
  else if (b === 'sell') sell();
  else if (b === 'cancel') { cancelMove(); B.fid = ''; renderPanel(); }
  document.getElementById('world').focus();
}

// ---------- placing ----------
function cur() { const f = A.FURN_BY_ID[B.u ? (A.roomItems(B.key).find(i => i.u === B.u) || {}).f : B.fid]; return f; }
function turn() { const f = cur(); if (!f) return; const rs = f.rots, i = rs.indexOf(B.r); B.r = rs[(i + 1) % rs.length]; check(); }
function cancelMove() { B.u = ''; BUILD.hide = null; B.why = ''; }
function sell() { if (!B.u) return; A.sellFurniture(B.key, B.u); cancelMove(); refreshScene(); renderPanel(); }
const overlap = (a, b, pad = 0) => a[0] < b[2] - pad && a[2] > b[0] + pad && a[1] < b[3] - pad && a[3] > b[1] + pad;
function ghost() { const f = cur(); if (!f) return []; return itemProps(W.scene.d, { u: 'ghost', f: f.id, x: B.x, y: B.y, r: B.r }); }
function check() {
  const d = W.scene.d, gp = ghost(), f = cur(); B.ok = false; B.why = '';
  if (!f || !gp.length) return;
  for (const p of gp) { const ft = p.foot; if (ft[0] < -0.05 || ft[1] < -0.05 || ft[2] > d.w + 0.05 || ft[3] > d.d + 0.05) { B.why = 'That is outside the room.'; return; } }
  for (const e of d.exits) { const r = [e.rect[0] - 0.2, e.rect[1], e.rect[2] + 0.2, e.rect[3] + 1.0]; if (gp.some(p => overlap(p.foot, r))) { B.why = 'Keep the doorway clear.'; return; } }
  for (const p of gp) if (p.solid) {
    for (const q of d.props) if (q.solid && q.u !== B.u && overlap(p.foot, q.foot, 0.03)) { B.why = 'Something is in the way.'; return; }
    for (const b of d.blocks || []) if (overlap(p.foot, b, 0.02)) { B.why = 'Something is in the way.'; return; }
    if (G.S.px > p.foot[0] - 0.2 && G.S.px < p.foot[2] + 0.2 && G.S.py > p.foot[1] - 0.2 && G.S.py < p.foot[3] + 0.2) { B.why = 'You are standing there.'; return; }
  }
  if (!B.u && f) {
    const home = B.key === 'apartment', have = home ? A.personal() + G.S.cash : G.S.cash;
    if (have < f.price) { B.why = `You need ${money(f.price)}.`; return; }
  }
  B.ok = true;
}
// ---------- picking what you clicked: the piece's visible pixels, not just the floor under it ----------
let ALPHA = null;
function alphaAt(x, y) {
  if (!ALPHA) {
    const im = catImg(); if (!(im.complete && im.naturalWidth)) return 255;
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    ALPHA = { w: c.width, d: g.getImageData(0, 0, c.width, c.height).data };
  }
  x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= ALPHA.w) return 0;
  return ALPHA.d[(y * ALPHA.w + x) * 4 + 3] || 0;
}
const depth = (p) => p.flat ? -1e9 : (p.foot[0] + p.foot[2]) - (p.foot[1] + p.foot[3]);
/** The front-most piece whose sprite is under this screen point (scene pixels). */
function pickAt(sx, sy) {
  let best = null, bd = -Infinity;
  for (const p of W.scene.d.props) {
    if (!p.cat) continue; const a = p.a, x = sx - p.px[0], y = sy - p.px[1];
    if (x < 0 || y < 0 || x >= a[2] || y >= a[3]) continue;
    if (alphaAt(a[0] + x, a[1] + y) < 40) continue;
    const dd = depth(p); if (dd > bd) { bd = dd; best = p; }
  }
  return best;
}
function scenePx(ev) { const cam = W.cam; if (!cam) return null; const r = ev.currentTarget.getBoundingClientRect(); return [(ev.clientX - r.left) / cam.z + cam.cx, (ev.clientY - r.top) / cam.z + cam.cy]; }
/** Screen point (CSS pixels on the world canvas) to floor coordinates in metres. */
function toFloor(mx, my) {
  const d = W.scene.d, cam = W.cam; if (!cam) return null;
  const sx = mx / cam.z + cam.cx, sy = my / cam.z + cam.cy, m = d.proj;
  const a = m[0][0], b = m[0][1], c = m[1][0], e = m[1][1], u = sx - m[0][3], v = sy - m[1][3], det = a * e - b * c;
  return [(u * e - b * v) / det, (a * v - c * u) / det];
}
function onMove(ev) {
  if (!BUILD.on || !W.scene) return;
  const r = ev.currentTarget.getBoundingClientRect(), p = toFloor(ev.clientX - r.left, ev.clientY - r.top); if (!p) return;
  B.mx = p[0]; B.my = p[1];
  if (!cur()) { const sp = scenePx(ev), h = sp && pickAt(sp[0], sp[1]); BUILD.hover = h ? h.u : null; ev.currentTarget.style.cursor = h ? 'grab' : ''; return; }
  ev.currentTarget.style.cursor = 'grabbing';
  const nx = Math.round(p[0] / GRID) * GRID, ny = Math.round(p[1] / GRID) * GRID;
  if (nx !== B.x || ny !== B.y) { B.x = nx; B.y = ny; const was = B.why; check(); if (was !== B.why) renderPanel(); }
}
function onClick(ev) {
  if (!BUILD.on || !W.scene) return;
  onMove(ev);
  const f = cur();
  if (f) {
    check();
    if (!B.ok) { A.toast(B.why || 'Cannot place that here.', 'bad'); renderPanel(); return; }
    if (B.u) { const err = A.moveFurniture(B.key, B.u, B.x, B.y, B.r); if (err) { A.toast(err, 'bad'); return; } cancelMove(); }
    else { const err = A.buyFurniture(B.key, B.fid, B.x, B.y, B.r); if (err) { A.toast(err, 'bad'); return; } }
    refreshScene(); check(); renderPanel(); return;
  }
  // pick up the piece you clicked on: its visible pixels, front-most first
  const sp = scenePx(ev); const hit = sp && pickAt(sp[0], sp[1]);
  if (!hit) return;
  BUILD.hover = null;
  const it = A.roomItems(B.key).find(i => i.u === hit.u); if (!it) return;
  B.u = it.u; B.fid = ''; B.r = it.r; B.x = it.x; B.y = it.y; BUILD.hide = it.u; check(); renderPanel();
}
export function buildKey(e) {
  if ((e.key === 'b' || e.key === 'B') && !e.ctrlKey && !e.metaKey) { if (BUILD.on || (W.scene && isLayoutScene(W.scene.id))) { toggleBuild(); return true; } return false; }
  if (!BUILD.on) return false;
  if (e.key === 'r' || e.key === 'R') { turn(); renderPanel(); return true; }
  if (e.key === 'Escape') { if (B.u || B.fid) { cancelMove(); B.fid = ''; renderPanel(); } else toggleBuild(false); return true; }
  if ((e.key === 'Delete' || e.key === 'Backspace') && B.u) { sell(); return true; }
  return false;
}
// the ghost of what you are placing, tinted green where it fits and red where it does not
BUILD.draw = (ctx, d, P) => {
  if (BUILD.hover && !cur()) {
    for (const p of d.props) if (p.u === BUILD.hover) {
      const f = p.foot, q = [P(d, f[0], f[1]), P(d, f[2], f[1]), P(d, f[2], f[3]), P(d, f[0], f[3])];
      ctx.fillStyle = 'rgba(201,162,58,0.22)'; ctx.strokeStyle = '#c9a23a'; ctx.lineWidth = 2.5;
      ctx.beginPath(); q.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  const gp = ghost(); if (!gp.length) return;
  const im = catImg(); if (!(im.complete && im.naturalWidth)) return;
  for (const p of gp) {
    const f = p.foot, q = [P(d, f[0], f[1]), P(d, f[2], f[1]), P(d, f[2], f[3]), P(d, f[0], f[3])];
    ctx.fillStyle = B.ok ? 'rgba(70,190,120,0.30)' : 'rgba(220,70,60,0.34)'; ctx.strokeStyle = B.ok ? '#3fbf78' : '#e0483c'; ctx.lineWidth = 2;
    ctx.beginPath(); q.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = 0.78;
  for (const p of gp) ctx.drawImage(im, p.a[0], p.a[1], p.a[2], p.a[3], p.px[0], p.px[1], p.a[2], p.a[3]);
  ctx.globalAlpha = 1;
};
export function initBuild() {
  BUILD.tick = buildTick;
  const cv = document.getElementById('world');
  cv.addEventListener('pointermove', onMove);
  cv.addEventListener('click', onClick);
}
