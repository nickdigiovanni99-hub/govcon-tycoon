// @ts-nocheck
// GovOS: the founder's workstation. At a desk (home or office) the desk mode is a computer: a top bar with the
// clock and status, a desktop with shortcuts, a dock, a launcher with search, notifications, and app windows you
// can drag, resize, minimize, maximize and stack. Apps come from os-apps.ts; desk actions still run through
// onDeskClick in desk.ts. Away from a desk the phone takes over and this stays hidden.
import * as A from '../api';
import { UI } from './hooks';
import { onDeskClick, onDeskChange, paintView, applyJumpFocus, jumpItems, setApp, phoneMode } from './desk';
import { openPhone, phoneUnread, phoneOverlay, closeOverlay, phoneStore, ingest, mails, mailUnread } from './phone';
import { spatialMove } from './keynav';
import { FOCUSABLE } from './keynav';
import { OS_CSS } from './os-css';
import { OSAPPS, APP_BY, PINNED, GROUPS, deskRoute, deskIdOf, tileHTML, appRender, appCmd, DESK_ICONS, ic, esc, GL, SEAL, WALLS } from './os-apps';
const { G, clockLabel, dateLabel } = A as any;

type Win = { id: string; x: number; y: number; w: number; h: number; z: number; min: boolean; max: boolean; snap?: string; prev?: any; tab?: string; sub: any; el: HTMLElement; p: any; t: number; scrollTop?: boolean };
const OS = {
  root: null as HTMLElement, wins: new Map<string, Win>(), z: 10, focus: '', launch: false, panel: '', notes: [] as any[], unseen: 0, lastShelf: '', lastIcons: '', lastBar: '',
  prefs: { wall: 'dusk', theme: 'auto', icons: true, dnd: false, dock: 'm', wins: [] as any[] }, booted: false, seenMsgs: -1, seenMail: -1, lastPoll: 0, lastSoft: 0, sel: 0, hits: [] as any[], iconSel: '',
};
const KEY = 'govcon-os';
const SHELF = { s: 52, m: 62, l: 74 };

// ---------- prefs ----------
function loadPrefs() { try { Object.assign(OS.prefs, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {} applyTheme(); }
let saveT = 0;
function savePrefs() {
  clearTimeout(saveT);
  saveT = window.setTimeout(() => {
    OS.prefs.wins = [...OS.wins.values()].sort((a, b) => a.z - b.z).map(w => ({ id: w.id, x: w.x, y: w.y, w: w.w, h: w.h, min: w.min, max: w.max, snap: w.snap, tab: w.tab, sub: subSave(w.sub) }));
    try { localStorage.setItem(KEY, JSON.stringify(OS.prefs)); } catch {}
  }, 300);
}
const subSave = s => { const o = {}; for (const k of ['box', 'folder', 'doc', 'sheet', 'deck', 'slide', 'sec']) if (s[k] != null) o[k] = s[k]; return o; };
function applyTheme() { const t = OS.prefs.theme, r = document.documentElement; if (t === 'light' || t === 'dark') r.dataset.theme = t; else delete r.dataset.theme; }
export function osPrefs() { return OS.prefs; }
function setPref(k: string, v: any) { OS.prefs[k] = v; if (k === 'theme') applyTheme(); savePrefs(); OS.lastIcons = ''; OS.lastShelf = ''; osRender(false); }

// ---------- DOM ----------
const BELL = 'M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 004 0';
const WIFI = 'M2.5 9a14 14 0 0119 0M5.5 12.5a9.5 9.5 0 0113 0M8.7 15.8a5 5 0 016.6 0M12 19.5h.01';
const PHONE = 'M8 2.5h8A1.5 1.5 0 0117.5 4v16a1.5 1.5 0 01-1.5 1.5H8A1.5 1.5 0 016.5 20V4A1.5 1.5 0 018 2.5zM11 18.5h2';
const DOTS = 'M5 5h.01M12 5h.01M19 5h.01M5 12h.01M12 12h.01M19 12h.01M5 19h.01M12 19h.01M19 19h.01';
function build() {
  if (OS.root) return OS.root;
  if (!document.getElementById('os-css')) { const st = document.createElement('style'); st.id = 'os-css'; st.textContent = OS_CSS; document.head.appendChild(st); }
  setInterval(() => { if (active()) bar(); }, 500);
  const el = document.createElement('div'); el.id = 'os'; el.className = 'os';
  el.innerHTML = `<div class="os-bar" role="menubar" aria-label="GovOS">
      <button class="os-logo" data-os="launch" aria-label="Apps and search (Ctrl+K)" title="Apps and search (Ctrl+K)"><span class="os-seal">${SEAL}</span><b>GovOS</b></button>
      <span class="os-cur"></span><span class="osp"></span>
      <div class="os-tray">
        <button class="os-ti" data-os="phone" title="GovPhone (H)" aria-label="GovPhone">${ic(PHONE)}<i class="os-tb" hidden></i></button>
        <button class="os-ti" data-os="panel" data-v="notes" title="Notifications" aria-label="Notifications">${ic(BELL)}<i class="os-tb" hidden></i></button>
        <button class="os-ti os-stat" data-os="panel" data-v="cc" title="Network, energy and appearance" aria-label="Quick settings">${ic(WIFI)}<span class="os-bat"><i></i></span><small></small></button>
        <button class="os-clock" data-os="open" data-v="cal" title="Calendar"><b></b><small></small></button>
      </div></div>
    <div class="os-area"><div class="os-bg"></div><div class="os-icons" role="list" aria-label="Desktop"></div><div class="os-wins"></div><div class="os-snap" hidden></div>
      <div class="os-toasts" aria-live="polite"></div><div class="os-panel" hidden></div>
      <nav class="os-shelf" aria-label="Dock"></nav>
      <div class="os-launch" hidden><div class="os-lbox" role="dialog" aria-label="Apps and search"><label class="os-lq">${ic(GL.search)}<input id="osq" placeholder="Search apps, people, contracts and bids" autocomplete="off" spellcheck="false" aria-label="Search"></label><div class="os-lres"></div><p class="os-lhint"><kbd>↑</kbd><kbd>↓</kbd> move · <kbd>Enter</kbd> open · <kbd>Esc</kbd> close</p></div></div></div>`;
  document.getElementById('s-game').appendChild(el);
  OS.root = el;
  el.addEventListener('click', onClick);
  el.addEventListener('dblclick', onDbl);
  el.addEventListener('change', ev => { const t = ev.target as HTMLElement; if (t.dataset.osChange) { const w = winOf(t); if (w && appCmd(w, t.dataset.osChange, (t as any).value, t)) paint(w, true); return; } onDeskChange(ev); });
  el.addEventListener('input', onInput);
  el.addEventListener('pointerdown', onDown, true);
  el.addEventListener('keydown', onIconKey);
  const q = el.querySelector('#osq') as HTMLInputElement;
  q.addEventListener('input', () => { OS.sel = 0; drawLaunch(); });
  q.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowDown') { OS.sel = Math.min(OS.hits.length - 1, OS.sel + 1); drawLaunch(); ev.preventDefault(); }
    else if (ev.key === 'ArrowUp') { OS.sel = Math.max(0, OS.sel - 1); drawLaunch(); ev.preventDefault(); }
    else if (ev.key === 'Enter') { const h = OS.hits[OS.sel]; if (h) { launcher(false); h.go(); } ev.preventDefault(); }
    else if (ev.key === 'Escape' || ((ev.key === 'k' || ev.key === 'K') && (ev.ctrlKey || ev.metaKey))) { launcher(false); ev.preventDefault(); }
    ev.stopPropagation();
  });
  el.querySelector('.os-launch').addEventListener('mousedown', ev => { if ((ev.target as HTMLElement).classList.contains('os-launch')) launcher(false); });
  addEventListener('resize', () => { for (const w of OS.wins.values()) place(w); });
  return el;
}
const area = () => OS.root.querySelector('.os-area') as HTMLElement;
function bounds() { const a = area(), sh = SHELF[OS.prefs.dock] || 62; return { w: a.clientWidth, h: Math.max(240, a.clientHeight - sh - 10) }; }
const winOf = (el: HTMLElement): Win => { const s = el.closest('.osw') as HTMLElement; return s ? OS.wins.get(s.dataset.w) : null; };

// ---------- windows ----------
function create(id: string, saved?: any): Win {
  const a = APP_BY[id], B = bounds(), n = OS.wins.size;
  const ww = Math.min(a.w, B.w - 24), hh = Math.min(a.h, B.h - 16);
  const w: Win = { id, w: ww, h: hh, x: Math.max(0, Math.min(B.w - ww, Math.max(8, Math.round((B.w - ww) / 2 + (n % 6) * 26 - 60)))), y: Math.max(0, Math.min(B.h - hh, Math.max(8, Math.round((B.h - hh) / 2 + (n % 6) * 22 - 30)))), z: ++OS.z, min: false, max: false, sub: {}, el: null, p: {}, t: 0 };
  if (saved) Object.assign(w, { x: saved.x, y: saved.y, w: saved.w, h: saved.h, min: !!saved.min, max: !!saved.max, snap: saved.snap, tab: saved.tab, sub: { ...(saved.sub || {}) } });
  const el = document.createElement('section'); el.className = 'osw'; el.dataset.w = id; el.dataset.app = id; el.setAttribute('role', 'region'); el.setAttribute('aria-label', a.name);
  el.innerHTML = `<header class="osw-tb"><span class="osw-ic">${tileHTML(id, 'xs')}</span><b class="osw-t">${esc(a.name)}</b><span class="osw-st"></span><span class="osp"></span>
    <div class="osw-ctl"><button data-os="min" aria-label="Minimize" title="Minimize">${ic('M6 12.5h12')}</button><button data-os="max" aria-label="Maximize" title="Maximize">${ic('M6.5 6.5h11v11h-11z')}</button><button data-os="close" class="x" aria-label="Close" title="Close (Esc)">${ic('M7 7l10 10M17 7L7 17')}</button></div></header>
    <div class="osw-tool" hidden></div><div class="osw-cols"><nav class="osw-side" hidden data-scroll></nav><div class="osw-main" data-scroll tabindex="-1"></div></div><footer class="osw-foot" hidden></footer>
    ${['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map(d => `<i class="osw-rz ${d}" data-rz="${d}"></i>`).join('')}`;
  w.el = el; OS.root.querySelector('.os-wins').appendChild(el);
  OS.wins.set(id, w); place(w);
  return w;
}
function place(w: Win) {
  const B = bounds(), s = w.el.style;
  if (w.max) { s.left = '0px'; s.top = '0px'; s.width = B.w + 'px'; s.height = B.h + 'px'; }
  else if (w.snap === 'l' || w.snap === 'r') { const hw = Math.floor(B.w / 2); s.left = (w.snap === 'l' ? 0 : B.w - hw) + 'px'; s.top = '0px'; s.width = hw + 'px'; s.height = B.h + 'px'; }
  else {
    w.w = Math.max(360, Math.min(w.w, B.w)); w.h = Math.max(240, Math.min(w.h, B.h));
    w.x = Math.max(-w.w + 120, Math.min(w.x, B.w - 120)); w.y = Math.max(0, Math.min(w.y, B.h - 40));
    s.left = w.x + 'px'; s.top = w.y + 'px'; s.width = w.w + 'px'; s.height = w.h + 'px';
  }
  w.el.classList.toggle('max', w.max || !!w.snap); w.el.hidden = w.min; s.zIndex = String(w.z);
  const mb = w.el.querySelector('[data-os="max"]'); if (mb) { const m = w.max || !!w.snap; mb.setAttribute('aria-label', m ? 'Restore' : 'Maximize'); mb.innerHTML = ic(m ? 'M8.5 8.5h9v9h-9zM6 15.5V6h9.5' : 'M6.5 6.5h11v11h-11z'); }
}
function focusWin(id: string) {
  const w = OS.wins.get(id); if (!w) return;
  if (OS.focus !== id || w.z !== OS.z) { w.z = ++OS.z; w.el.style.zIndex = String(w.z); }
  OS.focus = id;
  for (const x of OS.wins.values()) x.el.classList.toggle('on', x.id === id);
  setApp(deskIdOf(w));
  bar(); shelf(); savePrefs();
}
function topWin(): Win { let b = null; for (const w of OS.wins.values()) if (!w.min && (!b || w.z > b.z)) b = w; return b; }
export function osOpen(id: string, opts: { tab?: string; sub?: any } = {}) {
  if (!APP_BY[id]) return;
  build(); markOn();
  let w = OS.wins.get(id), fresh = !w;
  if (!w) w = create(id);
  if (w.min) { w.min = false; place(w); w.el.classList.add('opening'); setTimeout(() => w.el.classList.remove('opening'), 220); }
  else if (fresh) { w.el.classList.add('opening'); setTimeout(() => w.el.classList.remove('opening'), 220); }
  if (opts.tab && opts.tab !== w.tab) { w.tab = opts.tab; w.scrollTop = true; }
  if (opts.sub) Object.assign(w.sub, opts.sub);
  focusWin(id); paint(w, true);
  applyJumpFocus(w.el.querySelector('.osw-main'));
  if (fresh || !w.el.contains(document.activeElement)) setTimeout(() => (w.el.querySelector('.osw-main') as HTMLElement)?.focus({ preventScroll: true }), 30);
  return w;
}
export function osOpenDesk(deskId: string, arg?: string) { const r = deskRoute(deskId, arg); osOpen(r.app, r); }
function closeWin(id: string) {
  const w = OS.wins.get(id); if (!w) return;
  w.el.classList.add('closing'); OS.wins.delete(id);
  const po = (w.el.querySelector('.osw-main') as any).__po; if (po) po.disconnect();
  setTimeout(() => w.el.remove(), 140);
  if (OS.focus === id) { OS.focus = ''; const t = topWin(); if (t) focusWin(t.id); else { bar(); shelf(); } }
  else shelf();
  savePrefs();
}
function minWin(id: string) {
  const w = OS.wins.get(id); if (!w) return;
  w.el.classList.add('minimizing');
  setTimeout(() => { w.el.classList.remove('minimizing'); w.min = true; place(w); }, 160);
  if (OS.focus === id) { OS.focus = ''; let b = null; for (const x of OS.wins.values()) if (x !== w && !x.min && (!b || x.z > b.z)) b = x; if (b) focusWin(b.id); else { bar(); } }
  shelf(); savePrefs();
}
function toggleMax(id: string) { const w = OS.wins.get(id); if (!w) return; if (w.max || w.snap) { w.max = false; w.snap = ''; } else w.max = true; place(w); savePrefs(); }
function closeAll() { for (const id of [...OS.wins.keys()]) closeWin(id); }

// ---------- painting ----------
function setPart(el: HTMLElement, html: string | undefined, key: string, w: Win) {
  if (w.p[key] === html) return false;
  w.p[key] = html; el.hidden = !html; if (html) el.innerHTML = html; else el.innerHTML = '';
  return true;
}
function paint(w: Win, force = false) {
  if (!G.S) return;
  let r; try { r = appRender(w); } catch (e) { console.error(e); r = { main: `<div class="oempty"><p>This app hit a snag: ${esc(e.message)}</p></div>` }; }
  const el = w.el, main = el.querySelector('.osw-main') as HTMLElement;
  const st = r.sub || ''; if (w.p.st !== st) { w.p.st = st; (el.querySelector('.osw-st') as HTMLElement).textContent = st ? '· ' + st : ''; }
  setPart(el.querySelector('.osw-tool'), r.tool, 'tool', w);
  const side = el.querySelector('.osw-side') as HTMLElement, ss = side.scrollTop;
  if (setPart(side, r.side, 'side', w)) side.scrollTop = ss;
  setPart(el.querySelector('.osw-foot'), r.foot, 'foot', w);
  if (w.p.cls !== (r.cls || '')) { w.p.cls = r.cls || ''; main.className = 'osw-main ' + w.p.cls; }
  if (force || w.p.main !== r.main) {
    const keep = {}; main.querySelectorAll('[data-keep]').forEach((n: HTMLElement) => { keep[n.dataset.keep] = [n.scrollTop, n.dataset.bottom || '']; });
    w.p.main = r.main; paintView(main, r.main);
    main.querySelectorAll('[data-keep]').forEach((n: HTMLElement) => { const k = keep[n.dataset.keep]; if (n.dataset.bottom != null && (!k || k[1] !== n.dataset.bottom)) n.scrollTop = n.scrollHeight; else if (k) n.scrollTop = k[0]; });
  }
  if (w.scrollTop) { w.scrollTop = false; main.scrollTop = 0; main.querySelectorAll('[data-keep]').forEach((n: HTMLElement) => { if (n.dataset.bottom == null) n.scrollTop = 0; }); }
  w.t = performance.now();
}
/** Called by renderDesk while the OS is up. Soft renders come from the running clock: only redraw what changed,
 *  the focused window at most 5 times a second and the others once a second. */
export function osRender(soft = false) {
  if (!G.S) return;
  build(); markOn();
  if (!OS.booted) boot();
  const now = performance.now();
  bar(); shelf(); icons(); poll(now);
  for (const w of OS.wins.values()) {
    if (w.min) continue;
    if (soft) {
      const f = document.activeElement as HTMLElement;
      if (f && w.el.contains(f) && /^(INPUT|SELECT|TEXTAREA)$/.test(f.tagName)) continue;
      if (w.id !== OS.focus && now - w.t < 1000) continue;
      if (dragging) continue;
    }
    paint(w);
  }
}
function markOn() { if (OS.root.dataset.wall !== OS.prefs.wall) OS.root.dataset.wall = OS.prefs.wall; const s = document.getElementById('s-game'); if (s && !s.hasAttribute('data-gos')) s.setAttribute('data-gos', ''); document.body.classList.add('os-on'); }
function boot() {
  OS.booted = true; loadPrefs();
  const saved = (OS.prefs.wins || []).filter(x => APP_BY[x.id]);
  if (saved.length) { for (const s of saved) create(s.id, s); for (const w of OS.wins.values()) paint(w, true); const t = topWin(); if (t) focusWin(t.id); }
  else { osOpen('overview'); const w = OS.wins.get('overview'); if (w) { const B = bounds(); w.w = Math.min(1100, B.w - 220); w.h = B.h - 30; w.x = Math.round((B.w - w.w) / 2) + 40; w.y = 12; place(w); } }
  const st = phoneStore(); OS.seenMsgs = st.msgs.length; OS.seenMail = mailUnread();
}

// ---------- top bar, shelf, desktop icons ----------
function bar() {
  const S = G.S, b = OS.root.querySelector('.os-bar') as HTMLElement;
  const f = OS.wins.get(OS.focus), name = f ? APP_BY[f.id].name : 'Desktop';
  const pct = Math.max(0, Math.min(100, Math.round(S.energy / S.maxEnergy * 100))), pu = phoneUnread();
  const key = `${name}|${S.hour.toFixed(2)}|${S.day}|${pct}|${pu}|${OS.unseen}`;
  if (key === OS.lastBar) return; OS.lastBar = key;
  (b.querySelector('.os-cur') as HTMLElement).textContent = name;
  const ck = b.querySelector('.os-clock'); ck.querySelector('b').textContent = clockLabel(S.hour); ck.querySelector('small').textContent = dateLabel(S.day, { weekday: 'short', month: 'short', day: 'numeric' });
  const stat = b.querySelector('.os-stat'); (stat.querySelector('.os-bat i') as HTMLElement).style.width = pct + '%'; stat.querySelector('small').textContent = pct + '%'; stat.classList.toggle('low', pct < 20); stat.setAttribute('title', `Agency VPN connected · energy ${Math.round(S.energy)} of ${S.maxEnergy}`);
  const [ph, bell] = b.querySelectorAll('.os-tb') as any; ph.hidden = !pu; ph.textContent = pu > 9 ? '9+' : pu; bell.hidden = !OS.unseen; bell.textContent = OS.unseen > 9 ? '9+' : OS.unseen;
  b.querySelector('[data-os="phone"]').classList.toggle('on', phoneOverlay());
}
let shelfT = 0;
function shelf() {
  const now = performance.now(); if (now - shelfT < 250 && OS.lastShelf) { clearTimeout((shelf as any).t); (shelf as any).t = setTimeout(shelf, 260); return; } shelfT = now;
  const open = [...OS.wins.values()].filter(w => !PINNED.includes(w.id)).map(w => w.id);
  const item = (id: string) => { const a = APP_BY[id], w = OS.wins.get(id), b = a.badge ? a.badge() : { n: 0, hot: false };
    return `<button class="os-dk ${w ? 'run' : ''} ${OS.focus === id ? 'on' : ''}" data-os="dock" data-v="${id}" aria-label="${esc(a.name)}${b.n ? `, ${b.n} need attention` : ''}"><span class="os-dkl">${esc(a.name)}</span>${tileHTML(id)}${b.n ? `<b class="os-badge ${b.hot ? 'hot' : ''}">${b.n > 99 ? '99+' : b.n}</b>` : ''}<i class="os-run"></i></button>`; };
  const html = `<div class="os-shelfin sz-${OS.prefs.dock}"><button class="os-dk os-lb ${OS.launch ? 'on' : ''}" data-os="launch" aria-label="All apps (Ctrl+K)"><span class="os-dkl">All apps</span><span class="otile lb">${ic(DOTS)}</span></button><i class="os-sep"></i>${PINNED.map(item).join('')}${open.length ? `<i class="os-sep"></i>${open.map(item).join('')}` : ''}</div>`;
  if (html === OS.lastShelf) return; OS.lastShelf = html;
  const sh = OS.root.querySelector('.os-shelf') as HTMLElement, f = document.activeElement as HTMLElement, had = f && sh.contains(f) ? f.dataset.v || f.dataset.os : '';
  sh.innerHTML = html;
  if (had) (sh.querySelector(`[data-v="${had}"]`) || sh.querySelector(`[data-os="${had}"]`) as HTMLElement)?.focus({ preventScroll: true });
}
function icons() {
  const key = OS.prefs.icons + '|' + OS.iconSel; if (key === OS.lastIcons) return; OS.lastIcons = key;
  const el = OS.root.querySelector('.os-icons') as HTMLElement;
  el.hidden = !OS.prefs.icons;
  el.innerHTML = DESK_ICONS.map(d => `<button class="os-di ${OS.iconSel === d.id ? 'on' : ''}" role="listitem" data-os="icon" data-v="${d.id}" title="Double-click to open"><span class="os-dii" style="--c:${d.c}">${ic(d.glyph)}</span><span>${esc(d.label)}</span></button>`).join('');
}

// ---------- launcher ----------
function launcher(on: boolean) {
  build(); OS.launch = on; const l = OS.root.querySelector('.os-launch') as HTMLElement; l.hidden = !on;
  if (on) { closePanel(); const q = l.querySelector('#osq') as HTMLInputElement; q.value = ''; OS.sel = 0; drawLaunch(); setTimeout(() => q.focus(), 10); }
  OS.lastShelf = ''; shelf();
}
export const osLauncher = (on = true) => launcher(on === undefined ? !OS.launch : on);
export const osLauncherOpen = () => OS.launch;
function score(q: string, t: string) { t = t.toLowerCase(); const i = t.indexOf(q); if (i === 0) return 3; if (i > 0) return t[i - 1] === ' ' ? 2 : 1; let j = 0; for (const ch of t) if (ch === q[j]) j++; return j === q.length ? 0.5 : 0; }
function drawLaunch() {
  const q = (OS.root.querySelector('#osq') as HTMLInputElement).value.trim().toLowerCase(), res = OS.root.querySelector('.os-lres') as HTMLElement;
  if (!q) {
    OS.hits = [];
    res.innerHTML = GROUPS.map(g => `<section><h3>${g}</h3><div class="os-lgrid">${OSAPPS.filter(a => a.grp === g && !(a.hide && a.hide())).map(a => { OS.hits.push({ go: () => osOpen(a.id) }); const i = OS.hits.length - 1; return `<button class="os-la ${i === OS.sel ? 'sel' : ''}" data-os="lhit" data-v="${i}">${tileHTML(a.id)}<b>${esc(a.name)}</b><small>${esc(a.what)}</small></button>`; }).join('')}</div></section>`).join('');
    return;
  }
  const apps = OSAPPS.filter(a => !(a.hide && a.hide())).map(a => ({ k: 'App', label: a.name, sub: a.what, id: a.id, go: () => osOpen(a.id), s: Math.max(score(q, a.name) + 0.5, score(q, a.what) * 0.6) })).filter(x => x.s > 0.5);
  const more = jumpItems().filter(i => i.k !== 'App').map(i => ({ ...i, s: score(q, i.label) + score(q, i.sub) * 0.3 })).filter(x => x.s > 0);
  OS.hits = [...apps, ...more].sort((a, b) => b.s - a.s).slice(0, 14);
  OS.sel = Math.min(OS.sel, Math.max(0, OS.hits.length - 1));
  res.innerHTML = OS.hits.length ? `<ul class="os-lhits">${OS.hits.map((h, i) => `<li><button class="${i === OS.sel ? 'sel' : ''}" data-os="lhit" data-v="${i}">${h.id ? tileHTML(h.id, 'xs') : `<i class="os-lk">${esc(h.k)}</i>`}<b>${esc(h.label)}</b>${h.sub ? `<small>${esc(h.sub)}</small>` : ''}</button></li>`).join('')}</ul>` : '<p class="os-lnone">Nothing matches. Try part of a name or a contract title.</p>';
  (res.querySelector('.sel') as HTMLElement)?.scrollIntoView({ block: 'nearest' });
}

// ---------- notifications and quick settings ----------
export function osNotify(text: string, kind = '', app: { id: string; name: string } | null = null, quiet = false) {
  if (!active()) return false;
  build();
  const r = app ? deskRoute(app.id) : null, aid = r ? r.app : '';
  const t = G.S ? `${clockLabel(G.S.hour)}` : '';
  if (!quiet) { OS.notes.unshift({ text, kind, app: app?.id || '', aid, t }); if (OS.notes.length > 60) OS.notes.length = 60; if (OS.panel !== 'notes') OS.unseen++; }
  if (OS.panel === 'notes') drawPanel();
  if (OS.prefs.dnd && !quiet && kind !== 'bad') { OS.lastBar = ''; bar(); return true; }
  const box = OS.root.querySelector('.os-toasts') as HTMLElement, last = box.lastElementChild as HTMLElement;
  if (last && last.dataset.text === text && !last.classList.contains('out')) { const n = +(last.dataset.n || 1) + 1; last.dataset.n = String(n); last.querySelector('p').textContent = `${text} (×${n})`; return true; }
  const el = document.createElement('div'); el.className = 'os-toast ' + (kind || ''); el.dataset.text = text; el.setAttribute('role', 'status');
  const an = aid ? APP_BY[aid].name : kind === 'good' ? 'Good news' : kind === 'bad' ? 'Heads up' : 'GovOS';
  el.innerHTML = `${aid ? tileHTML(aid, 'xs') : `<span class="os-seal sm">${SEAL}</span>`}<div><b>${esc(an)}</b><p>${esc(text)}</p></div>`;
  if (app) { el.classList.add('link'); el.title = 'Open ' + app.name; el.onclick = () => { el.remove(); osOpenDesk(app.id); }; }
  box.appendChild(el); while (box.children.length > 4) box.firstElementChild.remove();
  let left = kind === 'bad' ? 5200 : 3600, held = false, t0 = performance.now();
  const tick = () => { if (!el.isConnected) return; if (!held) left -= performance.now() - t0; t0 = performance.now(); if (left <= 0) { el.classList.add('out'); setTimeout(() => el.remove(), 300); } else setTimeout(tick, 200); };
  el.onmouseenter = () => { held = true; }; el.onmouseleave = () => { held = false; t0 = performance.now(); left = Math.max(left, 1200); };
  setTimeout(tick, 200); OS.lastBar = ''; bar();
  return true;
}
/** New texts and mail become notifications, like on any computer. Checked about once a second. */
function poll(now: number) {
  if (now - OS.lastPoll < 1000 || OS.seenMsgs < 0) return; OS.lastPoll = now;
  ingest(); const st = phoneStore();
  if (st.msgs.length > OS.seenMsgs) { const fresh = st.msgs.slice(OS.seenMsgs).filter(m => m.from === 'them').slice(-2); for (const m of fresh) osNote('relay', (st.names[m.t] || m.t).replace(/ \(.*\)$/, ''), m.text, { t: 't:' + m.t }); }
  OS.seenMsgs = st.msgs.length;
  const mu = mailUnread(); if (mu > OS.seenMail) { const m = mails().find(x => !st.read[x.id] && !st.arch[x.id]); if (m) osNote('mail', m.from, m.subj, { mail: m.id }); } OS.seenMail = mu;
}
function osNote(aid: string, title: string, text: string, sub: any) {
  OS.notes.unshift({ text: `${title}: ${text}`, kind: '', aid, sub, t: clockLabel(G.S.hour) }); if (OS.panel !== 'notes') OS.unseen++;
  if (OS.prefs.dnd) return;
  const box = OS.root.querySelector('.os-toasts') as HTMLElement, el = document.createElement('div'); el.className = 'os-toast link msg';
  el.innerHTML = `${tileHTML(aid, 'xs')}<div><b>${esc(title)}</b><p>${esc(text.length > 140 ? text.slice(0, 137) + '...' : text)}</p></div>`;
  el.onclick = () => { el.remove(); osOpen(aid, { sub }); };
  box.appendChild(el); while (box.children.length > 4) box.firstElementChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 4200);
}
function closePanel() { OS.panel = ''; const p = OS.root.querySelector('.os-panel') as HTMLElement; p.hidden = true; }
function openPanel(k: string) { if (OS.panel === k) { closePanel(); return; } OS.panel = k; if (k === 'notes') OS.unseen = 0; OS.lastBar = ''; bar(); drawPanel(); const p = OS.root.querySelector('.os-panel') as HTMLElement; p.hidden = false; setTimeout(() => (p.querySelector('button') as HTMLElement)?.focus({ preventScroll: true }), 10); }
function drawPanel() {
  const p = OS.root.querySelector('.os-panel') as HTMLElement, S = G.S;
  if (OS.panel === 'notes') {
    p.className = 'os-panel notes';
    p.innerHTML = `<header><b>Notifications</b>${OS.notes.length ? '<button class="obtn" data-os="clearnotes">Clear all</button>' : ''}</header><div class="os-nl">${OS.notes.length ? OS.notes.map((n, i) => `<button class="os-n ${n.kind}" data-os="note" data-v="${i}">${n.aid ? tileHTML(n.aid, 'xs') : `<span class="os-seal sm">${SEAL}</span>`}<span><b>${esc(n.aid ? APP_BY[n.aid].name : 'GovOS')}<time>${esc(n.t)}</time></b><small>${esc(n.text)}</small></span></button>`).join('') : '<p class="os-nnone">You are all caught up.</p>'}</div>`;
  } else if (OS.panel === 'cc') {
    const pr = OS.prefs, pct = Math.round(S.energy / S.maxEnergy * 100);
    const seg = (k, cur, opts) => `<div class="oseg">${opts.map(([v, l]) => `<button class="${cur === v ? 'on' : ''}" data-os="pref" data-v="${k}|${v}">${l}</button>`).join('')}</div>`;
    p.className = 'os-panel cc';
    p.innerHTML = `<div class="os-cc-r"><span class="os-cc-i on">${ic(WIFI)}</span><span><b>Agency VPN</b><small>Connected · ${esc(S.scene === 'office' ? 'office network' : 'home network')}</small></span></div>
      <div class="os-cc-r"><span class="os-cc-i ${pct < 20 ? 'low' : 'on'}"><span class="os-bat"><i style="width:${pct}%"></i></span></span><span><b>Energy ${pct}%</b><small>${Math.round(S.energy)} of ${S.maxEnergy}. Sleep, food and the gym refill it.</small></span></div>
      <p class="os-cc-h">Appearance</p>${seg('theme', pr.theme, [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']])}
      <p class="os-cc-h">Wallpaper</p><div class="os-cc-walls">${WALLS.map(([k, n]) => `<button class="${pr.wall === k ? 'on' : ''}" data-os="pref" data-v="wall|${k}" title="${n}" aria-label="${n}"><i class="os-wall w-${k}"></i></button>`).join('')}</div>
      <div class="os-cc-row2"><button class="obtn ${pr.dnd ? 'pri' : ''}" data-os="pref" data-v="dnd|${pr.dnd ? '0' : '1'}">${ic('M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z')}Do not disturb ${pr.dnd ? 'on' : 'off'}</button><button class="obtn" data-os="showdesk">${ic('M3 5h18v12H3zM8 21h8')}Show desktop</button><button class="obtn" data-os="open" data-v="settings">${ic(GL.settings)}Settings</button></div>`;
  }
}

// ---------- input ----------
function onClick(ev: MouseEvent) {
  const t = ev.target as HTMLElement, o = t.closest('[data-os]') as HTMLElement, da = t.closest('[data-act]') as HTMLElement;
  if (!o || (da && o.contains(da))) { if (da) { onDeskClick(ev); return; } if (OS.panel && !t.closest('.os-panel')) closePanel(); if (!t.closest('.os-di') && OS.iconSel) { OS.iconSel = ''; icons(); } return; }
  const c = o.dataset.os, v = o.dataset.v, w = winOf(o);
  if (c !== 'panel' && c !== 'pref' && OS.panel && !o.closest('.os-panel')) closePanel();
  switch (c) {
    case 'launch': launcher(!OS.launch); return;
    case 'lhit': { const h = OS.hits[+v]; launcher(false); h?.go(); return; }
    case 'dock': { const x = OS.wins.get(v); if (x && !x.min && OS.focus === v) minWin(v); else osOpen(v); return; }
    case 'close': closeWin(w.id); return;
    case 'min': minWin(w.id); return;
    case 'max': toggleMax(w.id); return;
    case 'phone': if (phoneOverlay()) closeOverlay(); else openPhone(); bar(); return;
    case 'panel': openPanel(v); return;
    case 'pref': { const [k, x] = v.split('|'); setPref(k, k === 'icons' || k === 'dnd' ? x === '1' : x); if (OS.panel) drawPanel(); for (const x2 of OS.wins.values()) if (x2.id === 'settings') paint(x2, true); return; }
    case 'clearnotes': OS.notes = []; drawPanel(); return;
    case 'note': { const n = OS.notes[+v]; closePanel(); if (n?.app) osOpenDesk(n.app); else if (n?.aid) osOpen(n.aid, { sub: n.sub }); return; }
    case 'showdesk': closePanel(); for (const x of OS.wins.values()) if (!x.min) minWin(x.id); return;
    case 'icon': OS.iconSel = v; icons(); return;
    case 'open': {
      if (!v) return; const i = v.indexOf(':');
      if (i > 0) { const app = v.slice(0, i), rest = v.slice(i + 1); osOpen(app, { sub: app === 'podium' ? { deck: rest, slide: 0 } : app === 'grid' ? { sheet: rest } : app === 'quill' ? { doc: rest } : APP_BY[app]?.link ? APP_BY[app].link(rest) : {} }); }
      else if (APP_BY[v] && !APP_BY[v].desk) osOpen(v); else osOpenDesk(v);
      if (o.closest('.os-panel')) closePanel(); return;
    }
  }
  if (w && appCmd(w, c, v, o)) { paint(w, true); bar(); savePrefs(); }
}
function onDbl(ev: MouseEvent) {
  const t = ev.target as HTMLElement, d = t.closest('.os-di') as HTMLElement;
  if (d) { openIcon(d.dataset.v); return; }
  const tb = t.closest('.osw-tb'); if (tb && !t.closest('button')) { const w = winOf(tb as HTMLElement); if (w) toggleMax(w.id); }
}
function openIcon(id: string) { const d = DESK_ICONS.find(x => x.id === id); if (!d) return; if (APP_BY[d.app]?.desk && !d.sub) osOpen(d.app); else osOpen(d.app, { sub: d.sub }); }
function onIconKey(ev: KeyboardEvent) { const d = (ev.target as HTMLElement).closest?.('.os-di') as HTMLElement; if (d && ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); openIcon(d.dataset.v); } }
let inT = 0;
function onInput(ev: Event) {
  const t = ev.target as HTMLInputElement; if (!t.dataset.osInput) return;
  const w = winOf(t); if (!w) return;
  w.sub[t.dataset.osInput] = t.value; clearTimeout(inT); inT = window.setTimeout(() => paint(w), 90);
}

// drag, resize and snap
let dragging = false;
function onDown(ev: PointerEvent) {
  const t = ev.target as HTMLElement, s = t.closest('.osw') as HTMLElement;
  if (s) { const w = OS.wins.get(s.dataset.w); if (w && OS.focus !== w.id) focusWin(w.id); }
  if (ev.button !== 0) return;
  const rz = t.closest('[data-rz]') as HTMLElement, tb = t.closest('.osw-tb') as HTMLElement;
  if (!(rz || (tb && !t.closest('button'))) || !s) return;
  const w = OS.wins.get(s.dataset.w); if (!w) return;
  ev.preventDefault();
  const B = bounds(), ar = area().getBoundingClientRect(), x0 = ev.clientX, y0 = ev.clientY;
  const st = { x: w.x, y: w.y, w: w.w, h: w.h }, dir = rz ? rz.dataset.rz : '';
  let moved = false, snap = '';
  const ghost = OS.root.querySelector('.os-snap') as HTMLElement;
  const move = (e: PointerEvent) => {
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    if (!moved) { moved = true; dragging = true; s.classList.add('drag'); document.body.classList.add('os-dragging');
      if (!dir && (w.max || w.snap)) { const r = st.w / (s.offsetWidth || 1); w.max = false; w.snap = ''; const rx = (x0 - ar.left) / B.w; st.x = Math.round(x0 - ar.left - st.w * Math.min(0.9, Math.max(0.1, rx))); st.y = 0; place(w); }
    }
    if (dir) {
      let { x, y, w: ww, h } = st;
      if (dir.includes('e')) ww = st.w + dx; if (dir.includes('s')) h = st.h + dy;
      if (dir.includes('w')) { ww = st.w - dx; x = st.x + dx; } if (dir.includes('n')) { h = st.h - dy; y = st.y + dy; }
      if (ww < 360) { if (dir.includes('w')) x -= 360 - ww; ww = 360; } if (h < 240) { if (dir.includes('n')) y -= 240 - h; h = 240; }
      if (y < 0) { h += y; y = 0; }
      Object.assign(w, { x, y, w: ww, h }); place(w);
    } else {
      w.x = st.x + dx; w.y = st.y + dy; place(w);
      const px = e.clientX - ar.left, py = e.clientY - ar.top;
      snap = py < 6 ? 'max' : px < 6 ? 'l' : px > B.w - 6 ? 'r' : '';
      ghost.hidden = !snap;
      if (snap) { const hw = Math.floor(B.w / 2); Object.assign(ghost.style, { left: (snap === 'r' ? B.w - hw : 0) + 'px', top: '0px', width: (snap === 'max' ? B.w : hw) + 'px', height: B.h + 'px' }); }
    }
  };
  const up = () => {
    removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    s.classList.remove('drag'); document.body.classList.remove('os-dragging'); ghost.hidden = true; dragging = false;
    if (snap === 'max') { w.max = true; w.snap = ''; } else if (snap) { w.snap = snap; w.max = false; }
    if (moved) { place(w); savePrefs(); }
  };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}

// ---------- keyboard (called from main.ts) ----------
const active = () => !!OS.root && !!G.S && !phoneMode() && document.getElementById('s-game')?.dataset.mode === 'desk';
export const osActive = () => active();
export function osKey(e: KeyboardEvent): boolean {
  if (!active()) return false;
  const t = e.target as HTMLElement, typing = t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName);
  if (e.key === 'Escape') {
    if (OS.launch) { launcher(false); return true; }
    if (OS.panel) { closePanel(); return true; }
    if (typing && OS.root.contains(t)) { if ((t as HTMLInputElement).value && t.tagName === 'INPUT') { (t as HTMLInputElement).value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); } else t.blur(); return true; }
    const w = OS.wins.get(OS.focus);
    if (w && w.id === 'podium' && w.sub.present) { w.sub.present = false; paint(w, true); return true; }
    if (w && !w.min) { closeWin(w.id); const n = topWin(); if (n) (n.el.querySelector('.osw-main') as HTMLElement)?.focus({ preventScroll: true }); else (OS.root.querySelector('.os-dk') as HTMLElement)?.focus(); return true; }
    return false;
  }
  if (typing) return false;
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  const w = OS.wins.get(OS.focus);
  // Podium: arrow keys and space move through the deck
  if (w && w.id === 'podium' && !w.min && (w.el.contains(t) || t === document.body) && ['ArrowRight', 'ArrowLeft', 'PageDown', 'PageUp'].includes(e.key) && !t.closest?.('.osw-side')) {
    w.sub.slide = Math.max(0, (w.sub.slide || 0) + (e.key === 'ArrowRight' || e.key === 'PageDown' ? 1 : -1)); paint(w, true); return true;
  }
  const dig = /^Digit([1-9])$/.exec(e.code || '');
  if (dig && !e.shiftKey && !OS.launch) { const id = PINNED[+dig[1] - 1]; if (id) { osOpen(id); return true; } }
  if (e.key.startsWith('Arrow') && !e.shiftKey) {
    const root = (t && t.closest && (t.closest('.osw') || t.closest('.os-shelf') || t.closest('.os-icons'))) as HTMLElement;
    if (root) { if (spatialMove(root, t, e.key)) return true; return false; }
    if (!t || t === document.body) { const f = topWin(); const n = f && [...f.el.querySelectorAll('.osw-main ' + FOCUSABLE.split(',').join(', .osw-main '))][0] as HTMLElement; if (n) { n.focus(); return true; } }
  }
  return false;
}

// ---------- hooks ----------
(window as any).__os = { OS, osOpen, osOpenDesk, closeWin, minWin, toggleMax };
Object.assign(UI, { osRender, osOpen, osOpenDesk, osLauncher, osLauncherOpen, osNotify, osPrefs, osSetPref: setPref, osCloseAll: closeAll });
