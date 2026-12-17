// @ts-nocheck
// GovCon Tycoon: build mode. Buy, place, move, turn and sell furniture in your home and office.
// Pick something from the catalog (or click a piece in the room), move the mouse, R turns it, click places it.
import * as A from '../api';
import { W, BUILD, isLayoutScene, itemProps, refreshScene, catImg } from './world';
const { G, money } = A;

const B: any = { key: '', fid: '', u: '', r: 0, x: 0, y: 0, ok: false, why: '', group: '', q: '' };
const GRID = 0.25;
const $ = (s) => document.querySelector(s);

function panel() {
  let el = $('#build');
  if (!el) {
    el = document.createElement('div'); el.id = 'build'; el.hidden = true;
    document.querySelector('.worldwrap').appendChild(el);
    el.addEventListener('click', onPanelClick); el.addEventListener('change', onPanelChange);
    el.addEventListener('input', (e) => { if (e.target.id === 'bsearch') { B.q = e.target.value; renderPanel(); } });
    el.addEventListener('keydown', (e) => {
      if (e.target.id === 'bsearch') {
        if (e.key === 'Escape') { e.preventDefault(); if (B.q) { B.q = ''; renderPanel(); } else { e.target.blur(); document.getElementById('world').focus(); } }
        else if (e.key === 'Enter') { const first = el.querySelector('.bgrid .bitem'); if (first) { e.preventDefault(); pickFurn(first.dataset.f); } }
        e.stopPropagation(); return;
      }
      const it = e.target.closest && e.target.closest('.bitem');
      if (it && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); if (it.dataset.st != null) pickStored(+it.dataset.st); else pickFurn(it.dataset.f); }
    });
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
// A category rail on the left, a searchable grid of cards on the right; both scroll on their own so nothing is
// ever cut off, however small the window. Color variants show as swatches on their base piece.
const pageH = {};
function pageHeight(i) {
  if (pageH[i]) return pageH[i];
  let h = 1; for (const k in W.cat) { const m = W.cat[k]; if ((m.i || 0) === i) h = Math.max(h, m.a[1] + m.a[3]); }
  return (pageH[i] = h);
}
const thumb = (s, r, box = 74) => {
  const key = (W.cat[s + '_' + r] ? s + '_' + r : Object.keys(W.cat).find(k => k.startsWith(s + '_'))); const m = W.cat[key]; if (!m) return '';
  const i = m.i || 0, sc = Math.min(box / m.a[2], box / m.a[3], 1.1);
  return `<span class="bthw"><i class="bth" style="width:${Math.round(m.a[2] * sc)}px;height:${Math.round(m.a[3] * sc)}px;background-image:url(assets/catalog/catalog__atlas${i}.webp);background-position:-${(m.a[0] * sc).toFixed(1)}px -${(m.a[1] * sc).toFixed(1)}px;background-size:${(4096 * sc).toFixed(1)}px ${(pageHeight(i) * sc).toFixed(1)}px"></i></span>`;
};
function statsLine() {
  const home = A.isHomeKey(B.key);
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
const home = () => A.isHomeKey(B.key);
const ACT_WORD = { sleep: 'sleep here', laptop: 'work here', coffee: 'coffee', cook: 'cook here', tv: 'watch TV', play: 'play (eases burnout)', nap: 'power naps', wardrobe: 'change clothes', mydesk: 'your desk', relax: 'relax (eases burnout)' };
function effects(f) {
  const e = [];
  if (f.desks) e.push(`${f.desks} desk${f.desks > 1 ? 's' : ''}`);
  if (f.comfort && home()) e.push(`comfort +${f.comfort}`);
  if (f.collab && !home()) e.push(`collab +${f.collab}`);
  if (f.focus && !home()) e.push(`focus +${f.focus}`);
  if (f.morale && !home()) e.push(`morale +${f.morale}`);
  if (f.space && !home()) e.push({ meet: 'hosts formal meetings', lounge: 'guests, team socials', play: 'team socials', kitchen: 'feeds guests and staff', private: 'one-on-ones' }[f.space]);
  if (f.gym) e.push(home() ? 'home workouts' : 'fitness perk');
  else if (f.act === 'stretch') e.push('daily stretch');
  else if (f.act && home() && ACT_WORD[f.act] && f.act !== 'mydesk') e.push(ACT_WORD[f.act]);
  else if (f.act === 'coffee' && !home()) e.push('free coffee');
  return e.join(', ');
}
const norm = (t) => (t || '').toLowerCase();
function matches(f, q) {
  if (!q) return true;
  const hay = norm(`${f.name} ${f.group} ${f.desc} ${f.tags || ''} ${f.id.replace(/_/g, ' ')}`);
  return q.split(/\s+/).filter(Boolean).every(w => hay.includes(w));
}
/** The pieces you can place here, base pieces only (variants hang off their base). */
function catalog() {
  const all = A.FURN.filter(f => A.canPlaceHere(f, B.key));
  const vars = {}; for (const f of all) if (f.variantOf) (vars[f.variantOf] ||= []).push(f);
  return { bases: all.filter(f => !f.variantOf || !all.some(g => g.id === f.variantOf)), vars };
}
function card(f, vars) {
  const fam = [f, ...(vars[f.id] || [])], pick = fam.find(v => v.id === B.fid) || f, on = fam.some(v => v.id === B.fid);
  const sw = fam.length > 1 ? `<span class="bsw">${fam.map(v => `<button class="${v.id === pick.id ? 'on' : ''}" data-f="${v.id}" style="background:${v.swatch || '#ccc'}" title="${v.name}" aria-label="${v.name}"></button>`).join('')}</span>` : '';
  const fx = effects(pick);
  return `<div class="bitem${on ? ' on' : ''}" data-f="${pick.id}" role="button" tabindex="0" title="${pick.desc.replace(/"/g, '&quot;')}">
    ${thumb(pick.parts[0].s, pick.rots[0])}<b>${pick.name}</b><small>${money(pick.price)}</small>${fx ? `<em>${fx}</em>` : ''}${sw}</div>`;
}
export function renderPanel() {
  const el = panel(); if (!BUILD.on) return;
  const isHome = home(), { bases, vars } = catalog();
  const cats = A.CATEGORIES.filter(c => bases.some(f => f.group === c)), st = isHome ? A.storage() : [];
  if (st.length) cats.unshift('In storage');
  if (!cats.includes(B.group)) B.group = cats[0];
  const q = norm(B.q).trim();
  const storeView = !q && B.group === 'In storage';
  const shown = q ? bases.filter(f => matches(f, q) || (vars[f.id] || []).some(v => matches(v, q))) : bases.filter(f => f.group === B.group);
  const sel = B.u ? A.roomItems(B.key).find(i => i.u === B.u) : null, sf = A.FURN_BY_ID[sel ? sel.f : B.fid];
  const gridScroll = el.querySelector('.bgrid')?.scrollTop || 0, railScroll = el.querySelector('.brail')?.scrollTop || 0;
  const hadFocus = document.activeElement && document.activeElement.id === 'bsearch';
  el.innerHTML = `<header><h3>${isHome ? 'Furnish your home' : 'Build out the office'}</h3><button class="bx" data-b="close" aria-label="Close build mode">Done</button></header>
    ${statsLine()}
    <div class="bsearch"><input id="bsearch" type="search" placeholder="Search ${bases.length} pieces: sofa, desk, plant..." value="${(B.q || '').replace(/"/g, '&quot;')}" autocomplete="off" spellcheck="false" aria-label="Search the catalog"></div>
    <div class="bbody">
      <nav class="brail" aria-label="Categories">${cats.map(c => `<button data-g="${c}" class="${!q && c === B.group ? 'on' : ''}">${c}<i>${c === 'In storage' ? st.length : bases.filter(f => f.group === c).length}</i></button>`).join('')}</nav>
      <div class="bgrid">${storeView ? st.map((x, i) => storeCard(x, i)).join('') : shown.length ? shown.map(f => card(f, vars)).join('') : `<p class="bnone">Nothing matches "${B.q}".</p>`}</div>
    </div>
    <div class="bsel">${sf ? `<b>${sel ? 'Moving' : 'Placing'}: ${sf.name}</b><span>${sf.desc}</span>${sel && sf.moveFee ? `<span>Built in: moving it costs ${money(sf.moveFee)}.</span>` : ''}
      <div class="bacts"><button class="btn sm" data-b="rot">Turn (R)</button>${sel ? `<button class="btn sm" data-b="sell">Sell for ${money(Math.round(sf.price / 2))} (Del)</button>` : ''}${sel && isHome && !(A.FIXTURES.has(sel.f) && sel.u.startsWith(B.key + '-')) ? '<button class="btn sm" data-b="store">To storage</button>' : ''}${!sel && B.sidx != null ? '<button class="btn sm" data-b="sellst">Sell from storage</button>' : ''}<button class="btn sm ghost" data-b="cancel">Cancel (Esc)</button></div>
      ${sel && !isHome ? assignUI(sel) : ''}
      ${B.why ? `<span class="bad">${B.why}</span>` : ''}`
      : `<span>Pick something to buy, or click a piece in the room to move it. Walk with WASD to see more of the room.</span>`}</div>`;
  const g = el.querySelector('.bgrid'); if (g) g.scrollTop = gridScroll; const r = el.querySelector('.brail'); if (r) r.scrollTop = railScroll;
  if (hadFocus) { const i = el.querySelector('#bsearch'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
}
// Who sits here: one picker per seat. Your own executive desk is not assignable.
function assignUI(sel) {
  const seats = A.assignableSeats(B.key).filter(st => st.u === sel.u); if (!seats.length) return '';
  const people = G.S.employees.filter(e => e.mode !== 'remote').slice().sort((a, b) => a.name.localeCompare(b.name));
  return `<div class="bassign"><b>${A.OFFICE_ROOMS.includes(sel.f) ? 'Whose office is this?' : 'Who sits here?'}</b>${seats.map((st, i) => {
    const cur = A.seatHolder(st.key);
    return `<label>${seats.length > 1 ? `Seat ${i + 1}` : 'Assigned to'} <select data-seat="${st.key}"><option value="">Open seat (anyone)</option>${people.map(e => `<option value="${e.id}"${e.id === cur ? ' selected' : ''}>${e.name}, ${A.titleOf(e)}</option>`).join('')}</select></label>`;
  }).join('')}<small>${A.OFFICE_ROOMS.includes(sel.f) ? 'Their own office: +4 morale and better focus.' : 'A desk of their own: +1 morale.'} Remote staff are not listed.</small></div>`;
}
function onPanelChange(e) {
  const t = e.target; if (!t.dataset || !t.dataset.seat) return;
  A.assignSeat(t.dataset.seat, t.value); refreshScene(); renderPanel();
}
// your own furniture waiting in storage after a move: place it for free
function storeCard(x, i) {
  const f = A.FURN_BY_ID[x.f]; if (!f) return '';
  return `<div class="bitem${B.sidx === i ? ' on' : ''}" data-st="${i}" role="button" tabindex="0" title="${f.desc.replace(/"/g, '&quot;')}">${thumb(f.parts[0].s, f.rots[0])}<b>${f.name}</b><small>Yours: free to place</small></div>`;
}
function pickStored(i) { const s = A.storage()[i]; if (!s) return; cancelMove(); B.fid = s.f; B.sidx = i; B.r = A.FURN_BY_ID[s.f].rots[0]; B.why = ''; check(); renderPanel(); document.getElementById('world').focus(); }
function pickFurn(fid) { cancelMove(); B.fid = fid; B.r = A.FURN_BY_ID[B.fid].rots[0]; B.why = ''; check(); renderPanel(); document.getElementById('world').focus(); }
function onPanelClick(e) {
  const t = e.target.closest('button, .bitem'); if (!t) return;
  if (t.dataset.g) { B.group = t.dataset.g; B.q = ''; renderPanel(); const g = panel().querySelector('.bgrid'); if (g) g.scrollTop = 0; return; }
  if (t.dataset.st != null) { pickStored(+t.dataset.st); return; }
  if (t.dataset.f) { pickFurn(t.dataset.f); return; }
  const b = t.dataset.b;
  if (b === 'close') toggleBuild(false);
  else if (b === 'rot') turn();
  else if (b === 'sell') sell();
  else if (b === 'store' && B.u) { const err = A.storeFurniture(B.key, B.u); if (err) A.toast(err, 'bad'); cancelMove(); refreshScene(); renderPanel(); }
  else if (b === 'sellst' && B.sidx != null) { A.sellStored(B.sidx); B.sidx = null; B.fid = ''; renderPanel(); }
  else if (b === 'cancel') { cancelMove(); B.fid = ''; renderPanel(); }
  document.getElementById('world').focus();
}

// ---------- placing ----------
function cur() { const f = A.FURN_BY_ID[B.u ? (A.roomItems(B.key).find(i => i.u === B.u) || {}).f : B.fid]; return f; }
function turn() { const f = cur(); if (!f) return; const rs = f.rots, i = rs.indexOf(B.r); B.r = rs[(i + 1) % rs.length]; check(); }
function cancelMove() { B.u = ''; BUILD.hide = null; B.why = ''; B.sidx = null; }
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
  if (!B.u && f && B.sidx == null) {
    const home = A.isHomeKey(B.key), have = home ? A.personal() + G.S.cash : G.S.cash;
    if (have < f.price) { B.why = `You need ${money(f.price)}.`; return; }
  }
  B.ok = true;
}
// ---------- picking what you clicked: the piece's visible pixels, not just the floor under it ----------
// alpha channel of each atlas page, read once on first use (alpha only, to keep memory down)
const ALPHA = {};
function alphaAt(i, x, y) {
  let A_ = ALPHA[i];
  if (!A_) {
    const im = catImg(i); if (!(im.complete && im.naturalWidth)) return 255;
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const rgba = g.getImageData(0, 0, c.width, c.height).data, a = new Uint8Array(c.width * c.height);
    for (let k = 0; k < a.length; k++) a[k] = rgba[k * 4 + 3];
    A_ = ALPHA[i] = { w: c.width, d: a };
  }
  x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= A_.w) return 0;
  return A_.d[y * A_.w + x] || 0;
}
const depth = (p) => p.flat ? -1e9 : (p.foot[0] + p.foot[2]) - (p.foot[1] + p.foot[3]);
/** The front-most piece whose sprite is under this screen point (scene pixels). */
function pickAt(sx, sy) {
  let best = null, bd = -Infinity;
  for (const p of W.scene.d.props) {
    if (!p.cat) continue; const a = p.a, x = sx - p.px[0], y = sy - p.px[1];
    if (x < 0 || y < 0 || x >= a[2] || y >= a[3]) continue;
    if (alphaAt(p.ai || 0, a[0] + x, a[1] + y) < 40) continue;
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
const room3d = () => W.basis3d ? (window as any).__room3d : null;
function onMove(ev) {
  if (!BUILD.on || !W.scene) return;
  const r = ev.currentTarget.getBoundingClientRect(), iv = room3d(), mx = ev.clientX - r.left, my = ev.clientY - r.top;
  const p = iv ? iv.floorAt(mx, my, r.width, r.height) : toFloor(mx, my); if (!p) return;
  B.mx = p[0]; B.my = p[1];
  if (!cur()) { const sp = iv ? null : scenePx(ev), h = iv ? { u: iv.pickU(mx, my, r.width, r.height) } : sp && pickAt(sp[0], sp[1]); BUILD.hover = h && h.u ? h.u : null; ev.currentTarget.style.cursor = BUILD.hover ? 'grab' : ''; return; }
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
    else if (B.sidx != null) { const err = A.placeStored(B.key, B.sidx, B.x, B.y, B.r); if (err) { A.toast(err, 'bad'); return; } B.sidx = null; B.fid = ''; }
    else { const err = A.buyFurniture(B.key, B.fid, B.x, B.y, B.r); if (err) { A.toast(err, 'bad'); return; } }
    refreshScene(); check(); renderPanel(); return;
  }
  // pick up the piece you clicked on: its visible pixels, front-most first
  const iv = room3d(), rr = ev.currentTarget.getBoundingClientRect(); let hit;
  if (iv) { const u = iv.pickU(ev.clientX - rr.left, ev.clientY - rr.top, rr.width, rr.height); hit = u ? { u } : null; } else { const sp = scenePx(ev); hit = sp && pickAt(sp[0], sp[1]); }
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
BUILD.draw = (ctx, d, P, iv = null) => {
  if (BUILD.hover && !cur()) {
    for (const p of d.props) if (p.u === BUILD.hover) {
      const f = p.foot, q = [P(d, f[0], f[1]), P(d, f[2], f[1]), P(d, f[2], f[3]), P(d, f[0], f[3])];
      ctx.fillStyle = 'rgba(201,162,58,0.22)'; ctx.strokeStyle = '#c9a23a'; ctx.lineWidth = 2.5;
      ctx.beginPath(); q.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  const gp = ghost(); if (iv) iv.setGhost(gp.length ? gp.map(p => ({ s: p.s, r: p.r, x: p.x, y: p.y })) : null, B.ok); if (!gp.length) return;
  for (const p of gp) {
    const f = p.foot, q = [P(d, f[0], f[1]), P(d, f[2], f[1]), P(d, f[2], f[3]), P(d, f[0], f[3])];
    ctx.fillStyle = B.ok ? 'rgba(70,190,120,0.30)' : 'rgba(220,70,60,0.34)'; ctx.strokeStyle = B.ok ? '#3fbf78' : '#e0483c'; ctx.lineWidth = 2;
    ctx.beginPath(); q.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (iv) return; // the 3D room shows the ghost as a model
  ctx.globalAlpha = 0.78;
  for (const p of gp) { const im = catImg(p.ai || 0); if (im.complete && im.naturalWidth) ctx.drawImage(im, p.a[0], p.a[1], p.a[2], p.a[3], p.px[0], p.px[1], p.a[2], p.a[3]); }
  ctx.globalAlpha = 1;
};
export function initBuild() {
  BUILD.tick = buildTick;
  const cv = document.getElementById('world');
  cv.addEventListener('pointermove', onMove);
  cv.addEventListener('click', onClick);
}
