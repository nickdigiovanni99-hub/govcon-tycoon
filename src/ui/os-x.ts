// @ts-nocheck
// GovOS desktop extras: right-click menus, hover tooltips, movable desktop icons with folders and sticky notes,
// desktop widgets, the lock screen, screen savers, the window switcher, UI sounds, live wallpapers and the boot splash.
// os.ts owns windows, the dock and the top bar and fills in K (the kernel handle) before calling xBuild.
//
// For other apps:
//   openContextMenu(x, y, items)        x, y in client pixels. items: { label, icon?, hint?, run?, disabled?, checked?, danger?, sub?: items[] } or { sep: true }
//   registerContextMenu(name, fn)       any element with data-ctx="name" gets fn(el, ev) => items on right-click, the context-menu key or Shift+F10
//   data-tip="text"                     any element inside the OS shows a tooltip on hover (after a short delay) and on keyboard focus. title="" works too.
//   registerDesktopWidget({ id, name, what, w, render: () => html, open?: appId })   adds a widget the player can switch on in Settings, Widgets
import * as A from '../api';
import { UI } from './hooks';
import { OSAPPS, APP_BY, PINNED, DESK_ICONS, tileHTML, ic, esc, GL, appCmd, SEAL } from './os-apps';
import { audioBus } from './audio';
import { currentWeather, weatherLabel } from './weather';
const { G, clockLabel, dateLabel, money, moneyShort } = A as any;

export const K: any = {};
export const ACCENTS: [string, string, string][] = [['blue', 'Federal blue', '#2f6fed'], ['teal', 'Tidal teal', '#0f9d94'], ['green', 'Greenback', '#2f9e5b'], ['gold', 'Seal gold', '#c9962a'], ['orange', 'Safety orange', '#e0762f'], ['red', 'Red tape', '#d9484d'], ['pink', 'Cherry blossom', '#d6508a'], ['purple', 'Purple book', '#7a5be6'], ['graphite', 'Graphite', '#5b6878']];
export const WALLS2: [string, string, string][] = [
  ['dc', 'D.C. live', 'The skyline at the game\'s time of day, with today\'s weather'], ['dusk', 'Capitol dusk', ''], ['tide', 'Potomac tide', ''], ['slate', 'Slate', ''], ['dawn', 'First light', ''], ['ledger', 'Ledger paper', ''],
  ['aurora', 'Aurora', 'Animated'], ['petals', 'Cherry blossoms', 'Animated'], ['stars', 'Night sky', 'Animated'], ['radar', 'Ops radar', 'Animated'], ['contour', 'Contour map', ''], ['blueprint', 'Blueprint', ''], ['accent', 'Accent color', 'Follows your accent color'],
];
export const X_PREFS = {
  accent: 'blue', labels: true, isize: 'm', grid: 'm', dockPos: 'bottom', dockHide: false, dockMag: true, font: 'm', glass: 0, trail: false, cb: false, autosave: 2,
  dndSched: false, dndFrom: 22, dndTo: 7, noteOff: {} as Record<string, boolean>, pack: 'soft', vol: 60, keys: {} as Record<string, string>,
  saver: 'stars', saverMin: 3, lockSaver: false, boot: true, startMode: 'last', startup: ['overview'] as string[], pinned: null as string[] | null,
  desk: { items: null as any[] | null, pos: {} as Record<string, [number, number]>, hide: {} as Record<string, boolean>, notes: [] as any[] },
  widgets: {} as Record<string, any>, geo: {} as Record<string, any>, cache: 0, hi: 0, machine: -1, user: '',
};
const P = () => K.OS.prefs;
const q = (s: string) => K.OS.root.querySelector(s) as HTMLElement;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const uid = () => Math.random().toString(36).slice(2, 9);

// ---------- UI sounds ----------
const PACKS: Record<string, Record<string, [number, number, number, string, number][]>> = {
  // [frequency, start offset s, length s, wave, volume]
  soft: { open: [[660, 0, .09, 'sine', .05], [880, .05, .12, 'sine', .04]], close: [[740, 0, .08, 'sine', .04], [520, .05, .1, 'sine', .035]], min: [[600, 0, .07, 'sine', .04], [420, .04, .09, 'sine', .03]], menu: [[1200, 0, .03, 'sine', .025]], notify: [[784, 0, .14, 'sine', .05], [1047, .1, .22, 'sine', .045]], lock: [[440, 0, .1, 'sine', .05], [330, .08, .18, 'sine', .045]], unlock: [[523, 0, .08, 'sine', .05], [784, .07, .16, 'sine', .045]], error: [[220, 0, .16, 'sine', .06]], snap: [[900, 0, .04, 'sine', .03]], drop: [[380, 0, .06, 'sine', .04]] },
  keys: { open: [[1400, 0, .025, 'triangle', .05], [1900, .03, .025, 'triangle', .04]], close: [[1500, 0, .02, 'triangle', .05], [900, .03, .03, 'triangle', .04]], min: [[1100, 0, .025, 'triangle', .04]], menu: [[2200, 0, .015, 'triangle', .03]], notify: [[1568, 0, .05, 'triangle', .05], [1568, .09, .05, 'triangle', .05]], lock: [[700, 0, .03, 'triangle', .06], [500, .05, .04, 'triangle', .05]], unlock: [[900, 0, .03, 'triangle', .05], [1300, .05, .04, 'triangle', .05]], error: [[300, 0, .05, 'triangle', .06], [300, .08, .05, 'triangle', .06]], snap: [[1800, 0, .02, 'triangle', .04]], drop: [[800, 0, .03, 'triangle', .04]] },
  retro: { open: [[523, 0, .05, 'square', .025], [659, .05, .05, 'square', .025], [784, .1, .08, 'square', .025]], close: [[784, 0, .05, 'square', .025], [523, .05, .08, 'square', .025]], min: [[659, 0, .04, 'square', .02], [440, .04, .06, 'square', .02]], menu: [[988, 0, .025, 'square', .015]], notify: [[880, 0, .06, 'square', .025], [1175, .07, .06, 'square', .025], [1568, .14, .1, 'square', .025]], lock: [[392, 0, .08, 'square', .025], [262, .08, .12, 'square', .025]], unlock: [[262, 0, .06, 'square', .025], [392, .06, .06, 'square', .025], [523, .12, .1, 'square', .025]], error: [[147, 0, .18, 'square', .03]], snap: [[1319, 0, .03, 'square', .02]], drop: [[330, 0, .05, 'square', .02]] },
};
export const SOUND_PACKS: [string, string][] = [['soft', 'Soft chimes'], ['keys', 'Mechanical'], ['retro', 'Retro console'], ['off', 'Silent']];
export function uiSound(name: string) {
  const p = PACKS[P().pack]; if (!p || !p[name] || !P().vol) return false;
  const b = audioBus(); if (!b) return false;
  const t = b.ctx.currentTime, v = P().vol / 60;
  for (const [f, at, len, type, vol] of p[name]) {
    const o = b.ctx.createOscillator(), g = b.ctx.createGain(); o.type = type as any; o.frequency.value = f; o.connect(g); g.connect((b as any).sfx || b.master);
    g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(vol * v, t + at + 0.008); g.gain.exponentialRampToValueAtTime(0.0006, t + at + len);
    o.start(t + at); o.stop(t + at + len + 0.04);
  }
  X.lastSound = name; return true;
}

// ---------- state ----------
export const X = { sel: new Set<string>(), lastDesk: '', fold: '', rename: '', menus: [] as any[], menuBack: null as HTMLElement, tipT: 0, tipFor: null as HTMLElement, locked: false, saver: '', saverRaf: 0, lastInput: performance.now(), sw: null as any, rec: '', lastSound: '', wallRaf: 0, wallT: 0, wallKey: '', trail: [] as any[], trailRaf: 0, lastWg: {} as Record<string, string>, booted: false, dragging: false };

// ---------- context menus ----------
const CTX: Record<string, (el: HTMLElement, ev: any) => any[]> = {};
export function registerContextMenu(name: string, fn: (el: HTMLElement, ev: any) => any[]) { CTX[name] = fn; }
export function closeContextMenu(from = 0) {
  if (!X.menus.length) return;
  for (const m of X.menus.splice(from)) m.el.remove();
  if (!X.menus.length && X.menuBack) { const b = X.menuBack; X.menuBack = null; if (b.isConnected) b.focus({ preventScroll: true }); }
}
function menuLevel(items: any[], x: number, y: number, parent?: HTMLElement) {
  const root = K.OS.root as HTMLElement, rr = root.getBoundingClientRect(), lvl = X.menus.length;
  const el = document.createElement('div'); el.className = 'os-ctx'; el.setAttribute('role', 'menu'); el.tabIndex = -1; el.dataset.lvl = String(lvl);
  el.innerHTML = items.map((it, i) => it.sep ? '<i class="os-ctx-sep" role="separator"></i>' : it.head ? `<p class="os-ctx-h">${esc(it.head)}</p>` :
    `<button role="${it.checked != null ? 'menuitemcheckbox' : 'menuitem'}" ${it.checked != null ? `aria-checked="${!!it.checked}"` : ''} class="${it.danger ? 'danger' : ''}" data-i="${i}" ${it.disabled ? 'disabled aria-disabled="true"' : ''} ${it.sub ? 'aria-haspopup="true"' : ''}><span class="os-ctx-ic">${it.checked ? ic(GL.check) : it.icon ? ic(it.icon) : ''}</span><span class="os-ctx-l">${esc(it.label)}</span>${it.hint ? `<kbd>${esc(it.hint)}</kbd>` : ''}${it.sub ? ic(GL.right) : ''}</button>`).join('');
  root.appendChild(el);
  const w = el.offsetWidth, h = el.offsetHeight;
  let lx = x - rr.left, ly = y - rr.top;
  if (parent) { const pr = parent.getBoundingClientRect(); lx = pr.right - rr.left - 4; ly = y - rr.top - 6; if (lx + w > rr.width - 4) lx = pr.left - rr.left - w + 4; }
  else if (lx + w > rr.width - 4) lx = Math.max(4, lx - w);
  if (ly + h > rr.height - 4) ly = Math.max(4, rr.height - h - 4);
  lx = Math.max(4, Math.min(lx, rr.width - w - 4));
  el.style.left = lx + 'px'; el.style.top = ly + 'px';
  const m = { el, items }; X.menus.push(m);
  const openSub = (b: HTMLElement, focus: boolean) => { const it = items[+b.dataset.i]; closeContextMenu(lvl + 1); if (!it || !it.sub || it.disabled) return; const r = b.getBoundingClientRect(); const s = menuLevel(it.sub, r.right, r.top, el); b.classList.add('open'); if (focus) (s.el.querySelector('button:not(:disabled)') as HTMLElement)?.focus(); };
  const pick = (b: HTMLElement) => { const it = items[+b.dataset.i]; if (!it || it.disabled) return; if (it.sub) { openSub(b, true); return; } closeContextMenu(); uiSound('menu'); try { it.run && it.run(); } catch (e) { console.error(e); } };
  el.addEventListener('click', ev => { const b = (ev.target as HTMLElement).closest('button') as HTMLElement; if (b) { ev.stopPropagation(); pick(b); } });
  let hoverT = 0;
  el.addEventListener('pointermove', ev => { const b = (ev.target as HTMLElement).closest('button') as HTMLElement; if (!b || b === document.activeElement) return; b.focus({ preventScroll: true }); clearTimeout(hoverT); el.querySelectorAll('.open').forEach(n => n.classList.remove('open')); hoverT = window.setTimeout(() => { if (items[+b.dataset.i]?.sub) openSub(b, false); else closeContextMenu(lvl + 1); }, 160); });
  el.addEventListener('keydown', ev => {
    const bs = [...el.querySelectorAll('button:not(:disabled)')] as HTMLElement[], i = bs.indexOf(document.activeElement as HTMLElement);
    let used = true;
    if (ev.key === 'ArrowDown') bs[(i + 1) % bs.length]?.focus();
    else if (ev.key === 'ArrowUp') bs[(i - 1 + bs.length) % bs.length]?.focus();
    else if (ev.key === 'Home') bs[0]?.focus(); else if (ev.key === 'End') bs[bs.length - 1]?.focus();
    else if (ev.key === 'Enter' || ev.key === ' ') { if (i >= 0) pick(bs[i]); }
    else if (ev.key === 'ArrowRight') { if (i >= 0 && items[+bs[i].dataset.i]?.sub) openSub(bs[i], true); }
    else if (ev.key === 'ArrowLeft') { if (lvl > 0) { closeContextMenu(lvl); (X.menus[lvl - 1].el.querySelector('.open') as HTMLElement)?.focus(); } }
    else if (ev.key === 'Escape') { if (lvl > 0) { closeContextMenu(lvl); (X.menus[lvl - 1].el.querySelector('.open') as HTMLElement)?.focus(); } else closeContextMenu(); }
    else if (ev.key === 'Tab') closeContextMenu();
    else if (ev.key.length === 1) { const n = bs.find((b, j) => j > i && b.textContent.trim().toLowerCase().startsWith(ev.key.toLowerCase())) || bs.find(b => b.textContent.trim().toLowerCase().startsWith(ev.key.toLowerCase())); n?.focus(); }
    else used = false;
    if (used) { ev.preventDefault(); ev.stopPropagation(); }
  });
  return m;
}
/** Open a menu at client coordinates. Stays on screen, closes on click-away or Esc, works from the keyboard. */
export function openContextMenu(x: number, y: number, items: any[], opts: { keyboard?: boolean } = {}) {
  closeContextMenu(); hideTip();
  items = (items || []).filter(Boolean); while (items.length && items[items.length - 1].sep) items.pop(); while (items.length && items[0].sep) items.shift();
  if (!items.length) return;
  const a = document.activeElement as HTMLElement; X.menuBack = a && a !== document.body && K.OS.root.contains(a) ? a : null;
  const m = menuLevel(items, x, y);
  if (opts.keyboard) (m.el.querySelector('button:not(:disabled)') as HTMLElement)?.focus(); else m.el.focus({ preventScroll: true });
  uiSound('menu');
}
export const menuOpen = () => X.menus.length > 0;

// ---------- tooltips ----------
function tipText(el: HTMLElement) {
  if (el.hasAttribute('title')) { const t = el.getAttribute('title'); el.removeAttribute('title'); if (t) { el.dataset.tip = t; if (!el.getAttribute('aria-label') && !el.textContent.trim()) el.setAttribute('aria-label', t); } }
  return el.dataset.tip || '';
}
function showTip(el: HTMLElement) {
  const text = tipText(el); if (!text || !el.isConnected || X.menus.length || X.dragging) return;
  const tip = q('.os-tip'), rr = K.OS.root.getBoundingClientRect(), r = el.getBoundingClientRect();
  tip.textContent = text; tip.hidden = false; tip.classList.remove('in'); void tip.offsetWidth;
  const w = tip.offsetWidth, h = tip.offsetHeight;
  const pos = el.dataset.tipPos || (el.closest('.os-shelf') ? (P().dockPos === 'left' ? 'right' : P().dockPos === 'right' ? 'left' : 'top') : el.closest('.os-bar,.hud-tray') ? 'bottom' : 'auto');
  let x = r.left + r.width / 2 - w / 2 - rr.left, y = r.bottom + 8 - rr.top;
  if (pos === 'top' || (pos === 'auto' && r.bottom + h + 12 > rr.bottom)) y = r.top - h - 8 - rr.top;
  if (pos === 'right') { x = r.right + 10 - rr.left; y = r.top + r.height / 2 - h / 2 - rr.top; }
  if (pos === 'left') { x = r.left - w - 10 - rr.left; y = r.top + r.height / 2 - h / 2 - rr.top; }
  tip.style.left = Math.max(4, Math.min(x, rr.width - w - 4)) + 'px'; tip.style.top = Math.max(4, Math.min(y, rr.height - h - 4)) + 'px';
  tip.classList.add('in'); X.tipFor = el;
}
export function hideTip() { clearTimeout(X.tipT); X.tipFor = null; const t = K.OS.root && q('.os-tip'); if (t) t.hidden = true; }
function tipEvents(root: HTMLElement) {
  root.addEventListener('mouseover', ev => {
    const el = (ev.target as HTMLElement).closest?.('[data-tip],[title]') as HTMLElement;
    if (el === X.tipFor) return; hideTip(); if (!el) return;
    tipText(el); X.tipT = window.setTimeout(() => showTip(el), 420);
  });
  root.addEventListener('mouseleave', hideTip);
  root.addEventListener('pointerdown', hideTip, true);
  root.addEventListener('wheel', hideTip, { passive: true, capture: true });
  root.addEventListener('focusin', ev => { const el = (ev.target as HTMLElement).closest?.('[data-tip],[title]') as HTMLElement; hideTip(); if (el && el.matches(':focus-visible') && !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) { tipText(el); X.tipT = window.setTimeout(() => showTip(el), 260); } });
  root.addEventListener('focusout', hideTip);
}

// ---------- desktop items ----------
const PC_IC = 'M3 4.5h18v11.5H3zM8.5 20h7M12 16v4';
const SYS_ICONS = () => [...DESK_ICONS, { id: 'pc', label: 'This computer', app: 'settings', sub: { sec: 'about' }, glyph: PC_IC, c: '#41566f' }];
const FOLD_COLORS = ['#e0a530', '#3c6fb4', '#2f9e5b', '#d6508a', '#7a5be6', '#5b6878'];
export function deskItems(): any[] { const d = P().desk; if (!d.items) d.items = SYS_ICONS().map(x => ({ id: x.id, kind: 'sys' })); for (const s of SYS_ICONS()) if (!d.items.some(i => i.id === s.id) && !d.gone?.[s.id]) d.items.push({ id: s.id, kind: 'sys' }); return d.items; }
const itemBy = (id: string) => deskItems().find(i => i.id === id);
const FILE_C = { doc: '#4352c9', sheet: '#0f7a5a', slides: '#c4532b', pdf: '#b3322a' };
const FILE_G = { doc: GL.quill, sheet: GL.grid, slides: GL.podium, pdf: GL.doc };
export function itemInfo(it: any): { label: string; icon: string; type: string } {
  if (it.kind === 'sys') { const s = SYS_ICONS().find(x => x.id === it.id) || { label: it.id, glyph: GL.doc, c: '#5d6b7e' }; return { label: it.label || s.label, icon: `<span class="os-dii" style="--c:${s.c}">${ic(s.glyph)}</span>`, type: s.glyph === GL.folder ? '1folder' : '3file' }; }
  if (it.kind === 'app') { const a = APP_BY[it.app]; return { label: it.label || (a ? a.name : it.app), icon: `<span class="os-dia">${tileHTML(it.app)}</span>`, type: '2app' }; }
  if (it.kind === 'folder') { const n = deskItems().filter(x => x.in === it.id).length; return { label: it.label, icon: `<span class="os-dii fold" style="--c:${it.c || FOLD_COLORS[0]}">${ic(GL.folder)}${n ? `<b>${n}</b>` : ''}</span>`, type: '0folder' }; }
  return { label: it.label, icon: `<span class="os-dii file" style="--c:${FILE_C[it.fk] || '#5d6b7e'}">${ic(FILE_G[it.fk] || GL.doc)}</span>`, type: '3file' };
}
export function openItem(id: string) {
  const it = itemBy(id); if (!it) return;
  if (it.kind === 'folder') { X.fold = X.fold === id ? '' : id; drawFolder(); return; }
  if (it.kind === 'sys') { const d = SYS_ICONS().find(x => x.id === id); if (d) K.osOpen(d.app, d.sub ? { sub: { ...d.sub } } : {}); return; }
  if (it.kind === 'app') { K.osOpen(it.app); return; }
  if (it.kind === 'file') { const w = K.osOpen(it.app || 'bindery', { sub: { ...(it.sub || {}) } }); if (w && it.sub?.file && appCmd(w, 'openfile', it.sub.file, null)) K.paint(w); }
}
const CELL = { s: [84, 84], m: [96, 96], l: [112, 108] };
const cell = () => { const c = CELL[P().grid] || CELL.m; return P().labels ? c : [c[0], c[1] - 22]; };
function gridDims() { const el = q('.os-icons'), [cw, ch] = cell(); return { cols: Math.max(1, Math.floor((el.clientWidth - 12) / cw)), rows: Math.max(1, Math.floor((el.clientHeight - 12) / ch)), cw, ch }; }
/** Where every top-level icon sits right now: saved cells when they fit, otherwise the next free cell. */
function layout() {
  const { cols, rows } = gridDims(), pos = P().desk.pos, used = new Set<string>(), eff: Record<string, [number, number]> = {};
  const top = deskItems().filter(i => !i.in && !P().desk.hide[i.id]);
  const free = (c0 = 0, r0 = 0): [number, number] => { for (let c = c0; c < cols + 40; c++) for (let r = c === c0 ? r0 : 0; r < rows; r++) if (!used.has(c + ',' + r)) return [c, r]; return [0, 0]; };
  for (const it of top) { const p = pos[it.id]; if (p && p[0] < cols && p[1] < rows && p[0] >= 0 && p[1] >= 0 && !used.has(p[0] + ',' + p[1])) { eff[it.id] = [p[0], p[1]]; used.add(p[0] + ',' + p[1]); } }
  for (const it of top) if (!eff[it.id]) { const p = free(); eff[it.id] = p; used.add(p[0] + ',' + p[1]); }
  return { eff, used, top, cols, rows };
}
function nearestFree(want: [number, number], used: Set<string>, cols: number, rows: number): [number, number] {
  const c0 = Math.max(0, Math.min(cols - 1, want[0])), r0 = Math.max(0, Math.min(rows - 1, want[1]));
  let best: [number, number] = null, bd = 1e9;
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) if (!used.has(c + ',' + r)) { const d = (c - c0) ** 2 + (r - r0) ** 2; if (d < bd) { bd = d; best = [c, r]; } }
  return best || [c0, r0];
}
const iconHTML = (it: any, style = '', extra = '') => { const f = itemInfo(it); return `<button class="os-di ${X.sel.has(it.id) ? 'on' : ''} ${extra}" role="listitem" data-di="${esc(it.id)}" data-ctx-kind="${it.kind}" style="${style}" aria-label="${esc(f.label)}" data-tip="${esc(f.label)}${it.kind === 'folder' ? '. Folder' : it.kind === 'app' ? '. App' : ''}">${f.icon}${X.rename === it.id ? `<input class="os-dir" value="${esc(f.label)}" maxlength="40" aria-label="Name">` : `<span class="os-dil">${esc(f.label)}</span>`}</button>`; };
export function drawDesktop(force = false) {
  const el = q('.os-icons'); if (!el) return;
  const pr = P(), d = pr.desk;
  el.hidden = !pr.icons;
  if (!pr.icons) { X.lastDesk = ''; return; }
  const { eff, top, cw, ch } = { ...layout(), ...gridDims() } as any;
  const key = JSON.stringify([top.map(i => [i.id, i.label, eff[i.id]]), [...X.sel], X.rename, pr.labels, pr.isize, pr.grid, deskItems().length, G.S?.day]);
  if (!force && key === X.lastDesk) return; X.lastDesk = key;
  const f = document.activeElement as HTMLElement, had = f && el.contains(f) && !f.matches('input') ? (f as any).dataset.di : '';
  el.innerHTML = top.map(it => iconHTML(it, `left:${6 + eff[it.id][0] * cw}px;top:${6 + eff[it.id][1] * ch}px;width:${cw - 4}px;height:${ch - 4}px`)).join('');
  if (had) (el.querySelector(`[data-di="${had}"]`) as HTMLElement)?.focus({ preventScroll: true });
  const inp = el.querySelector('.os-dir') as HTMLInputElement; if (inp) { inp.focus(); inp.select(); }
  if (X.fold) drawFolder();
}
function drawFolder() {
  const p = q('.os-fold'), it = itemBy(X.fold);
  if (!it || it.kind !== 'folder') { X.fold = ''; p.hidden = true; return; }
  const kids = deskItems().filter(x => x.in === it.id), ie = q(`.os-icons [data-di="${it.id}"]`), rr = K.OS.root.getBoundingClientRect();
  p.innerHTML = `<header><span class="os-dii fold sm" style="--c:${it.c || FOLD_COLORS[0]}">${ic(GL.folder)}</span><b>${esc(it.label)}</b><small>${kids.length} item${kids.length === 1 ? '' : 's'}</small><button class="os-fold-x" data-x="foldclose" aria-label="Close folder" data-tip="Close">${ic('M7 7l10 10M17 7L7 17')}</button></header>
    <div class="os-fold-g" role="list">${kids.map(k => iconHTML(k, '', 'in')).join('') || '<p>Empty. Drag icons from the desktop onto this folder to file them.</p>'}</div>${kids.length ? '<footer>Drag an icon out to put it back on the desktop.</footer>' : ''}`;
  p.hidden = false;
  const w = p.offsetWidth, h = p.offsetHeight, r = ie ? ie.getBoundingClientRect() : { right: rr.left + 120, top: rr.top + 80, left: rr.left + 20 } as any;
  let x = r.right + 8 - rr.left, y = r.top - rr.top; if (x + w > rr.width - 8) x = Math.max(8, r.left - rr.left - w - 8); if (y + h > rr.height - 80) y = Math.max(38, rr.height - 80 - h);
  p.style.left = x + 'px'; p.style.top = y + 'px';
}
function saveDesk(force = true) { K.save(); drawDesktop(force); }
export function newFolder(at?: [number, number]) { const n = deskItems().filter(i => i.kind === 'folder').length; const it = { id: 'f' + uid(), kind: 'folder', label: n ? `New folder ${n + 1}` : 'New folder', c: FOLD_COLORS[n % FOLD_COLORS.length] }; deskItems().push(it); if (at) placeAt(it.id, at); X.sel = new Set([it.id]); X.rename = it.id; saveDesk(); return it; }
function placeAt(id: string, want: [number, number]) { const L = layout(); L.used.delete((L.eff[id] || []).join(',')); P().desk.pos[id] = nearestFree(want, L.used, L.cols, L.rows); }
export function addDeskApp(app: string) { if (deskItems().some(i => i.kind === 'app' && i.app === app && !i.in)) return; deskItems().push({ id: 'a' + uid(), kind: 'app', app }); saveDesk(); K.notify(`${APP_BY[app].name} added to the desktop.`); }
export function addDeskFile(label: string, sub: any, fk: string) { deskItems().push({ id: 'd' + uid(), kind: 'file', label, app: 'bindery', sub, fk }); saveDesk(); K.notify(`${label} pinned to the desktop.`); }
export function removeItem(id: string) {
  const d = P().desk, it = itemBy(id); if (!it) return;
  if (it.kind === 'sys') d.hide[id] = true;
  else { for (const k of deskItems()) if (k.in === id) delete k.in; d.items = deskItems().filter(i => i.id !== id); delete d.pos[id]; }
  X.sel.delete(id); if (X.fold === id) X.fold = ''; q('.os-fold').hidden = !X.fold; saveDesk();
}
function commitRename(v: string | null) { const it = itemBy(X.rename); X.rename = ''; if (it && v != null && v.trim()) it.label = v.trim().slice(0, 40); saveDesk(); (q(`.os-icons [data-di="${it?.id}"]`) as HTMLElement)?.focus({ preventScroll: true }); }
export function sortIcons(by: 'name' | 'type' | 'tidy') {
  const L = layout(), list = [...L.top];
  if (by === 'tidy') list.sort((a, b) => L.eff[a.id][0] - L.eff[b.id][0] || L.eff[a.id][1] - L.eff[b.id][1]);
  else list.sort((a, b) => { const x = itemInfo(a), y = itemInfo(b); return (by === 'type' ? x.type.localeCompare(y.type) : 0) || x.label.localeCompare(y.label); });
  list.forEach((it, i) => { P().desk.pos[it.id] = [Math.floor(i / L.rows), i % L.rows]; });
  saveDesk(); uiSound('snap');
}
const cellAt = (cx: number, cy: number): [number, number] => { const r = q('.os-icons').getBoundingClientRect(), { cw, ch } = gridDims(); return [Math.floor((cx - r.left - 6) / cw), Math.floor((cy - r.top - 6) / ch)]; };
let swallowClick = 0;
function iconDown(ev: PointerEvent, el: HTMLElement) {
  const id = el.dataset.di, inFolder = !!el.closest('.os-fold');
  if (ev.ctrlKey || ev.metaKey || ev.shiftKey) { if (X.sel.has(id)) X.sel.delete(id); else X.sel.add(id); drawDesktop(true); return; }
  if (!X.sel.has(id) || inFolder) { X.sel = new Set([id]); K.OS.root.querySelectorAll('.os-di').forEach((n: HTMLElement) => n.classList.toggle('on', n.dataset.di === id)); X.lastDesk = ''; }
  const x0 = ev.clientX, y0 = ev.clientY, ids = inFolder ? [id] : [...X.sel];
  let moved = false, over = '', ghost: HTMLElement = null;
  const L0 = layout();
  const move = (e: PointerEvent) => {
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (!moved && Math.abs(dx) + Math.abs(dy) < 6) return;
    if (!moved) { moved = true; X.dragging = true; hideTip(); document.body.classList.add('os-dragging');
      if (inFolder) { const r = el.getBoundingClientRect(), rr = K.OS.root.getBoundingClientRect(); ghost = el.cloneNode(true) as HTMLElement; ghost.classList.add('ghost'); Object.assign(ghost.style, { left: r.left - rr.left + 'px', top: r.top - rr.top + 'px', width: r.width + 'px', position: 'absolute' }); K.OS.root.appendChild(ghost); el.style.opacity = '.3'; }
      else for (const i of ids) q(`.os-icons [data-di="${i}"]`)?.classList.add('drag'); }
    if (ghost) ghost.style.transform = `translate(${dx}px,${dy}px)`;
    else for (const i of ids) { const n = q(`.os-icons [data-di="${i}"]`); if (n) n.style.transform = `translate(${dx}px,${dy}px)`; }
    const c = cellAt(e.clientX, e.clientY), occ = L0.top.find(t => L0.eff[t.id][0] === c[0] && L0.eff[t.id][1] === c[1]);
    const o = occ && occ.kind === 'folder' && !ids.includes(occ.id) && ids.every(i => itemBy(i)?.kind !== 'folder') ? occ.id : '';
    if (o !== over) { over = o; K.OS.root.querySelectorAll('.os-di.drop').forEach(n => n.classList.remove('drop')); if (o) q(`.os-icons [data-di="${o}"]`)?.classList.add('drop'); }
  };
  const up = (e: PointerEvent) => {
    removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    document.body.classList.remove('os-dragging'); X.dragging = false; if (ghost) ghost.remove();
    if (!moved) return;
    swallowClick = performance.now();
    const d = P().desk;
    if (over) { for (const i of ids) { const it = itemBy(i); if (it && it.kind !== 'folder') { it.in = over; delete d.pos[i]; X.sel.delete(i); } } uiSound('drop'); }
    else if (inFolder) {
      const fr = q('.os-fold').getBoundingClientRect();
      if (e.clientX < fr.left || e.clientX > fr.right || e.clientY < fr.top || e.clientY > fr.bottom) { const it = itemBy(id); delete it.in; const L = layout(); L.used.delete(L.eff[id].join(',')); d.pos[id] = nearestFree(cellAt(e.clientX, e.clientY), L.used, L.cols, L.rows); uiSound('drop'); }
    } else {
      const dc = Math.round((e.clientX - x0) / (L0 as any).cw0), dr = Math.round((e.clientY - y0) / (L0 as any).ch0);
      const used = new Set(L0.used); for (const i of ids) used.delete(L0.eff[i].join(','));
      for (const i of [id, ...ids.filter(x => x !== id)]) { const p = nearestFree([L0.eff[i][0] + dc, L0.eff[i][1] + dr], used, L0.cols, L0.rows); d.pos[i] = p; used.add(p.join(',')); }
      uiSound('snap');
    }
    saveDesk();
  };
  const g = gridDims(); (L0 as any).cw0 = g.cw; (L0 as any).ch0 = g.ch;
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
function bandDown(ev: PointerEvent) {
  if (X.sel.size || X.rename) { if (X.rename) commitRename((q('.os-dir') as HTMLInputElement)?.value ?? null); X.sel.clear(); drawDesktop(true); }
  if (X.fold) { X.fold = ''; q('.os-fold').hidden = true; }
  const band = q('.os-band'), rr = K.OS.root.getBoundingClientRect(), x0 = ev.clientX, y0 = ev.clientY; let moved = false;
  const move = (e: PointerEvent) => {
    if (!moved && Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) < 6) return; moved = true; band.hidden = false;
    const x = Math.min(x0, e.clientX), y = Math.min(y0, e.clientY), w = Math.abs(e.clientX - x0), h = Math.abs(e.clientY - y0);
    Object.assign(band.style, { left: x - rr.left + 'px', top: y - rr.top + 'px', width: w + 'px', height: h + 'px' });
    K.OS.root.querySelectorAll('.os-icons .os-di').forEach((n: HTMLElement) => { const r = n.getBoundingClientRect(), hit = r.left < x + w && r.right > x && r.top < y + h && r.bottom > y; n.classList.toggle('on', hit); if (hit) X.sel.add(n.dataset.di); else X.sel.delete(n.dataset.di); });
  };
  const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); band.hidden = true; if (moved) { X.lastDesk = ''; swallowClick = performance.now(); } };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}

// ---------- sticky notes and widgets ----------
const NOTE_COLORS: [string, string][] = [['yellow', '#ffe680'], ['pink', '#ffc4d6'], ['blue', '#bfe0ff'], ['green', '#c9efc0']];
export function newNote(x?: number, y?: number) {
  const a = q('.os-widgets').getBoundingClientRect(), n = P().desk.notes;
  const note = { id: 'n' + uid(), x: Math.round(x ?? a.width / 2 - 100 + n.length * 18), y: Math.round(y ?? 60 + n.length * 18), w: 210, h: 150, c: NOTE_COLORS[n.length % NOTE_COLORS.length][0], title: 'Note', text: '' };
  n.push(note); if (P().widgets.notes?.on === false) P().widgets.notes = { on: true }; K.save(); drawWidgets(true);
  setTimeout(() => (q(`.os-note[data-note="${note.id}"] textarea`) as HTMLElement)?.focus(), 30);
  return note;
}
type Widget = { id: string; name: string; what: string; w: number; render: () => string; open?: string };
const WIDGETS: Widget[] = [];
export function registerDesktopWidget(w: Widget) { const i = WIDGETS.findIndex(x => x.id === w.id); if (i >= 0) WIDGETS[i] = w; else WIDGETS.push(w); X.lastWg = {}; }
export const widgetList = () => WIDGETS;
const wgState = (id: string) => (P().widgets[id] ||= { on: false });
function fakeTemp() { const S = G.S, d = A.gameDate(S.day), doy = (d.getMonth() * 30.4 + d.getDate()), base = 57 + 23 * Math.sin((doy - 105) / 365 * Math.PI * 2), w = currentWeather(); return Math.round(base - 8 + 12 * Math.sin((S.hour - 9) / 24 * Math.PI * 2) - (w.kind === 'clear' ? 0 : 5) + ((S.day * 7) % 5 - 2)); }
const WX_IC = { clear: 'M12 7a5 5 0 110 10 5 5 0 010-10zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4', cloudy: 'M7 18a4.5 4.5 0 01-.6-9 6 6 0 0111.5 1.6A3.8 3.8 0 0117.5 18z', rain: 'M7 15a4.5 4.5 0 01-.6-9 6 6 0 0111.5 1.6A3.8 3.8 0 0117.5 15zM8 18l-1 3M12 18l-1 3M16 18l-1 3', storm: 'M7 15a4.5 4.5 0 01-.6-9 6 6 0 0111.5 1.6A3.8 3.8 0 0117.5 15zM13 14l-3 4h3l-2 4', snow: 'M7 15a4.5 4.5 0 01-.6-9 6 6 0 0111.5 1.6A3.8 3.8 0 0117.5 15zM8 19h.01M12 19h.01M16 19h.01M10 22h.01M14 22h.01' };
function builtinWidgets() {
  registerDesktopWidget({ id: 'clock', name: 'Clock', what: 'Time and date in D.C.', w: 190, open: 'cal', render: () => { const S = G.S, h = S.hour % 12 / 12 * 360 + 0, m = (S.hour % 1) * 360; return `<div class="wg-clock"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18"/><path d="M20 20V10" transform="rotate(${h.toFixed(0)} 20 20)"/><path class="m" d="M20 20V6" transform="rotate(${m.toFixed(0)} 20 20)"/></svg><div><b>${clockLabel(S.hour)}</b><small>${dateLabel(S.day, { weekday: 'long', month: 'short', day: 'numeric' })}</small></div></div>`; } });
  registerDesktopWidget({ id: 'cash', name: 'Cash', what: 'Bank balance, receivables and the next payroll', w: 210, open: 'books', render: () => { const S = G.S, left = 30 - (S.day % 30 || 30); return `<p class="wg-h">Cash</p><b class="wg-big ${S.cash < 0 ? 'bad' : ''}">${money(S.cash)}</b><dl><dt>Owed to you</dt><dd>${money(S.ar || 0)}</dd><dt>Month end</dt><dd>${left === 0 ? 'today' : `in ${left} day${left === 1 ? '' : 's'}`}</dd></dl>`; } });
  registerDesktopWidget({ id: 'energy', name: 'Energy', what: 'Your energy and sleep debt', w: 190, open: 'me', render: () => { const S = G.S as any, p = Math.round(S.energy / S.maxEnergy * 100); return `<div class="wg-ring" style="--p:${p}"><b>${p}%</b></div><div class="wg-rt"><p class="wg-h">Energy</p><b>${Math.round(S.energy)} of ${S.maxEnergy}</b><small>${(S.sleepDebt || 0) >= 1 ? `Sleep debt ${S.sleepDebt.toFixed(1)} h` : p < 25 ? 'Running on fumes' : 'Rested enough'}</small></div>`; } });
  registerDesktopWidget({ id: 'today', name: 'Today', what: 'Deadlines and what is on your calendar', w: 240, open: 'cal', render: () => {
    const S = G.S as any, rows: [number, string, string][] = [];
    for (const p of S.props) if (!p.submitted) rows.push([p.opp.due - S.day, `Proposal due: ${p.opp.title}`, p.opp.due - S.day <= 2 ? 'hot' : '']);
    for (const o of S.opps) if (o.tracked && o.stage === 'rfp' && !S.props.some(p => p.opp.id === o.id)) rows.push([o.due - S.day, `RFP closes: ${o.title}`, '']);
    for (const p of S.props) if (p.submitted && p.awardDay) rows.push([p.awardDay - S.day, `Decision expected: ${p.opp.title}`, '']);
    rows.push([30 - (S.day % 30 || 30), 'Month end: payroll, rent and invoices', '']);
    rows.sort((a, b) => a[0] - b[0]);
    return `<p class="wg-h">${dateLabel(S.day, { weekday: 'long' })}</p>${S.busy ? `<p class="wg-now">${esc(S.busy.label)} until ${clockLabel(S.busy.until)}</p>` : ''}<ul class="wg-list">${rows.filter(r => r[0] >= 0).slice(0, 4).map(r => `<li class="${r[2]}"><time>${r[0] === 0 ? 'Today' : r[0] === 1 ? 'Tomorrow' : r[0] + ' days'}</time><span>${esc(r[1])}</span></li>`).join('')}</ul>`; } });
  registerDesktopWidget({ id: 'weather', name: 'Weather', what: 'Today\'s weather outside, from the city', w: 190, open: 'atlas', render: () => { const w = currentWeather(), S = G.S as any, city = S.city && S.city !== 'dc' && A.cityOf ? A.cityOf(S.city)?.name : 'Washington, D.C.'; return `<div class="wg-wx k-${w.kind}">${ic(WX_IC[w.kind] || WX_IC.clear)}<div><b>${fakeTemp()}°</b><small>${esc(weatherLabel(w))}</small></div></div><p class="wg-f">${esc(city || 'Washington, D.C.')}${w.kind === 'rain' || w.kind === 'storm' ? ' · roads are slick' : w.kind === 'snow' ? ' · drive slowly' : ''}</p>`; } });
  registerDesktopWidget({ id: 'pipeline', name: 'Pipeline', what: 'Pursuits, proposals and your win rate', w: 230, open: 'crm', render: () => { const S = G.S, tr = S.opps.filter(o => o.tracked).length, rfp = S.opps.filter(o => o.stage === 'rfp').length, wr = S.props.filter(p => !p.submitted).length, wait = S.props.filter(p => p.submitted).length, tot = S.stats.wins + S.stats.losses; return `<p class="wg-h">Pipeline</p><div class="wg-kp"><div><b>${tr}</b><small>tracked</small></div><div><b>${rfp}</b><small>open RFPs</small></div><div><b>${wr}</b><small>writing</small></div><div><b>${wait}</b><small>awaiting</small></div></div><p class="wg-f">${tot ? `Win rate ${Math.round(S.stats.wins / tot * 100)}% (${S.stats.wins} of ${tot})` : 'No decisions yet'}</p>`; } });
}
export function drawWidgets(force = false) {
  const layer = q('.os-widgets'); if (!layer || !G.S) return;
  const pr = P(), aw = layer.clientWidth, ah = layer.clientHeight;
  // widgets
  const on = WIDGETS.filter(w => wgState(w.id).on);
  let col = 0;
  for (const w of on) {
    const st = wgState(w.id); let el = layer.querySelector(`.os-wg[data-wg="${w.id}"]`) as HTMLElement;
    if (!el) { el = document.createElement('div'); el.className = 'os-wg'; el.dataset.wg = w.id; el.setAttribute('role', 'group'); el.setAttribute('aria-label', w.name + ' widget'); el.dataset.tip = w.open ? `${w.name}. Double-click to open ${APP_BY[w.open]?.name || ''}. Drag to move.` : w.name; layer.appendChild(el); force = true; }
    if (st.x == null) { st.x = Math.max(8, aw - w.w - 16 - Math.floor(col / 4) * 250); st.y = 14 + (col % 4) * 118; } col++;
    el.style.width = w.w + 'px'; el.style.left = Math.max(0, Math.min(st.x, aw - 60)) + 'px'; el.style.top = Math.max(0, Math.min(st.y, ah - 40)) + 'px';
    let html = ''; try { html = w.render(); } catch (e) { html = '<p class="wg-f">Unavailable</p>'; }
    if (force || X.lastWg[w.id] !== html) { X.lastWg[w.id] = html; el.innerHTML = html; }
  }
  layer.querySelectorAll('.os-wg').forEach((n: HTMLElement) => { if (!on.some(w => w.id === n.dataset.wg)) { n.remove(); delete X.lastWg[n.dataset.wg]; } });
  // sticky notes
  const show = pr.widgets.notes?.on !== false, notes = show ? pr.desk.notes : [];
  for (const n of notes) {
    let el = layer.querySelector(`.os-note[data-note="${n.id}"]`) as HTMLElement;
    if (!el) { el = document.createElement('div'); el.className = 'os-note'; el.dataset.note = n.id; el.innerHTML = `<header><input class="os-note-t" maxlength="30" aria-label="Note title"><button data-x="notedel" aria-label="Delete note" data-tip="Delete note">${ic('M7 7l10 10M17 7L7 17')}</button></header><textarea aria-label="Note text" placeholder="Type a note" spellcheck="false"></textarea>`; layer.appendChild(el); (el.querySelector('input') as HTMLInputElement).value = n.title; (el.querySelector('textarea') as HTMLTextAreaElement).value = n.text; }
    el.dataset.c = n.c; el.style.left = Math.max(0, Math.min(n.x, aw - 60)) + 'px'; el.style.top = Math.max(0, Math.min(n.y, ah - 40)) + 'px'; el.style.width = n.w + 'px'; el.style.height = n.h + 'px';
    const ti = el.querySelector('input') as HTMLInputElement; if (document.activeElement !== ti && ti.value !== n.title) ti.value = n.title;
  }
  layer.querySelectorAll('.os-note').forEach((n: HTMLElement) => { if (!notes.some(x => x.id === n.dataset.note)) n.remove(); });
}
function widgetDown(ev: PointerEvent, el: HTMLElement) {
  const t = ev.target as HTMLElement, isNote = el.classList.contains('os-note');
  if (t.closest('button,textarea') || (t.closest('input') && document.activeElement === t)) return;
  const st = isNote ? P().desk.notes.find(n => n.id === el.dataset.note) : wgState(el.dataset.wg); if (!st) return;
  const x0 = ev.clientX, y0 = ev.clientY, sx = el.offsetLeft, sy = el.offsetTop, layer = q('.os-widgets'); let moved = false;
  const move = (e: PointerEvent) => { if (!moved && Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) < 5) return; if (!moved) { moved = true; X.dragging = true; hideTip(); el.classList.add('drag'); document.body.classList.add('os-dragging'); }
    st.x = Math.max(0, Math.min(layer.clientWidth - 60, sx + e.clientX - x0)); st.y = Math.max(0, Math.min(layer.clientHeight - 40, sy + e.clientY - y0)); el.style.left = st.x + 'px'; el.style.top = st.y + 'px'; };
  const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.classList.remove('drag'); document.body.classList.remove('os-dragging'); X.dragging = false; if (moved) { swallowClick = performance.now(); K.save(); } };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}

// ---------- menus for each surface ----------
const I = { open: 'M5 12h13M13 6l6 6-6 6', pin: 'M9 3h6l-1 6 4 3v2H6v-2l4-3zM12 14v7', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', folder: GL.folder, note: 'M5 4h14v11l-5 5H5zM14 20v-5h5', wall: 'M3 5h18v14H3zM3 15l5-5 4 4 3-3 6 6', sort: 'M4 7h12M4 12h9M4 17h6M18 6v12M15 15l3 3 3-3', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 110 6 3 3 0 010-6z', gear: GL.settings, min: 'M6 12.5h12', max: 'M6.5 6.5h11v11h-11z', close: 'M7 7l10 10M17 7L7 17', left: 'M4 5h7v14H4zM14 5h6v14h-6', right: 'M13 5h7v14h-7zM4 5h6v14H4', copy: 'M9 9h10v11H9zM5 15V4h10', lock: 'M6 11h12v9H6zM9 11V8a3 3 0 016 0v3', desk: 'M3 5h18v12H3zM8 21h8', plus: 'M12 5v14M5 12h14', arrowL: 'M15 5l-7 7 7 7', arrowR: 'M9 5l7 7-7 7', bell: 'M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 004 0', term: 'M4 5h16v14H4zM7 9l3 3-3 3M12 15h5' };
export const pinnedList = (): string[] => { const p = P(); if (!p.pinned) p.pinned = [...PINNED]; p.pinned = p.pinned.filter(id => APP_BY[id]); return p.pinned; };
export function pinToggle(id: string) { const l = pinnedList(), i = l.indexOf(id); if (i >= 0) l.splice(i, 1); else l.push(id); K.save(); K.redraw(); }
function pinMove(id: string, d: number) { const l = pinnedList(), i = l.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; K.save(); K.redraw(); }
function copyText(t: string) { try { navigator.clipboard?.writeText(t).catch(() => {}); } catch {} const ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch {} ta.remove(); X.clip = t; K.notify('Copied.', '', true); }
function appMenu(id: string, extra: any[] = []) {
  const a = APP_BY[id]; if (!a) return [];
  return [{ label: `Open ${a.name}`, icon: I.open, run: () => K.osOpen(id) }, ...extra, { sep: true },
    { label: pinnedList().includes(id) ? 'Unpin from dock' : 'Pin to dock', icon: I.pin, run: () => pinToggle(id) }, { label: 'Add to desktop', icon: I.desk, run: () => addDeskApp(id), disabled: deskItems().some(i => i.kind === 'app' && i.app === id) }];
}
function winMenu(id: string) {
  const w = K.OS.wins.get(id); if (!w) return [];
  return [{ label: 'Minimize', icon: I.min, run: () => K.minWin(id) }, { label: w.max ? 'Restore' : 'Maximize', icon: I.max, run: () => K.toggleMax(id) },
    { label: 'Snap left', icon: I.left, hint: keyLabel('snapL'), run: () => K.snapWin(id, 'l') }, { label: 'Snap right', icon: I.right, hint: keyLabel('snapR'), run: () => K.snapWin(id, 'r') },
    { label: 'Snap to a corner', icon: I.max, sub: [['tl', 'Top left'], ['tr', 'Top right'], ['bl', 'Bottom left'], ['br', 'Bottom right']].map(([k, l]) => ({ label: l, run: () => K.snapWin(id, k) })) },
    { sep: true }, { label: pinnedList().includes(id) ? 'Unpin from dock' : 'Pin to dock', icon: I.pin, run: () => pinToggle(id) }, { sep: true }, { label: 'Close', icon: I.close, hint: 'Esc', danger: true, run: () => K.closeWin(id) }];
}
function deskMenu(x: number, y: number) {
  const pr = P(), a = q('.os-widgets').getBoundingClientRect();
  return [{ label: 'New folder', icon: I.folder, run: () => newFolder(cellAt(x, y)) }, { label: 'New note', icon: I.note, run: () => newNote(x - a.left - 20, y - a.top - 10) }, { sep: true },
    { label: 'Change wallpaper', icon: I.wall, sub: WALLS2.map(([k, n]) => ({ label: n, checked: pr.wall === k, run: () => K.setPref('wall', k) })) },
    { label: 'Sort icons', icon: I.sort, sub: [{ label: 'By name', run: () => sortIcons('name') }, { label: 'By type', run: () => sortIcons('type') }] },
    { label: 'Tidy up', icon: I.sort, run: () => sortIcons('tidy') },
    { label: pr.labels ? 'Hide icon labels' : 'Show icon labels', icon: I.eye, run: () => K.setPref('labels', !pr.labels) },
    { label: 'Widgets', icon: I.plus, sub: [...WIDGETS.map(w => ({ label: w.name, checked: !!wgState(w.id).on, run: () => { wgState(w.id).on = !wgState(w.id).on; K.save(); drawWidgets(true); } })), { label: 'Sticky notes', checked: pr.widgets.notes?.on !== false, run: () => { pr.widgets.notes = { on: pr.widgets.notes?.on === false }; K.save(); drawWidgets(true); } }] },
    { sep: true }, { label: 'Show desktop', icon: I.desk, hint: keyLabel('desk'), run: () => K.showDesktop() }, { label: 'Lock screen', icon: I.lock, hint: keyLabel('lock'), run: () => lock() }, { label: 'Open Settings', icon: I.gear, run: () => K.osOpen('settings', { sub: { sec: 'look' } }) }];
}
function iconMenu(id: string) {
  const it = itemBy(id); if (!it) return [];
  const many = X.sel.size > 1 && X.sel.has(id), ids = many ? [...X.sel] : [id], f = itemInfo(it), app = it.kind === 'app' ? it.app : it.kind === 'sys' ? SYS_ICONS().find(x => x.id === id)?.app : '';
  const folders = deskItems().filter(x => x.kind === 'folder' && x.id !== id);
  const moveTo = (fid: string) => { for (const i of ids) { const k = itemBy(i); if (k && k.kind !== 'folder') { if (fid) k.in = fid; else delete k.in; delete P().desk.pos[i]; } } X.sel.clear(); saveDesk(); if (X.fold) drawFolder(); };
  return [{ label: many ? `Open ${ids.length} items` : 'Open', icon: I.open, hint: 'Enter', run: () => ids.forEach(openItem) },
    it.kind === 'folder' ? { label: 'Rename', icon: I.edit, hint: 'F2', run: () => { X.rename = id; drawDesktop(true); } } : it.kind === 'file' || it.kind === 'app' ? { label: 'Rename shortcut', icon: I.edit, hint: 'F2', run: () => { if (it.in) { delete it.in; } X.rename = id; drawDesktop(true); } } : null,
    it.kind === 'folder' ? { label: 'Folder color', icon: I.wall, sub: FOLD_COLORS.map((c, i) => ({ label: ['Manila', 'Navy', 'Green', 'Pink', 'Purple', 'Gray'][i], checked: it.c === c, run: () => { it.c = c; saveDesk(); } })) } : null,
    app && APP_BY[app] ? { label: pinnedList().includes(app) ? `Unpin ${APP_BY[app].name} from dock` : `Pin ${APP_BY[app].name} to dock`, icon: I.pin, run: () => pinToggle(app) } : null,
    it.kind !== 'folder' ? { label: 'Move to folder', icon: I.folder, sub: [...folders.map(fo => ({ label: fo.label, checked: it.in === fo.id, run: () => moveTo(fo.id) })), folders.length ? { sep: true } : null, { label: 'New folder', icon: I.plus, run: () => { const nf = newFolder(); moveTo(nf.id); } }, it.in ? { label: 'Back to the desktop', run: () => moveTo('') } : null].filter(Boolean) } : null,
    { sep: true }, { label: many ? `Remove ${ids.length} from desktop` : it.kind === 'folder' ? 'Delete folder' : 'Remove from desktop', icon: I.trash, hint: 'Del', danger: true, run: () => ids.forEach(removeItem) }].filter(Boolean);
}
function dockMenu(id: string) {
  if (!id) return [{ label: 'Open all apps', icon: I.open, hint: 'Ctrl K', run: () => K.launcher(true) }, { sep: true }, ...dockPrefs()];
  const a = APP_BY[id], w = K.OS.wins.get(id), l = pinnedList(), i = l.indexOf(id), pos = P().dockPos, vert = pos !== 'bottom';
  return [{ label: w ? `Show ${a.name}` : `Open ${a.name}`, icon: I.open, run: () => K.osOpen(id) },
    { label: 'New window', icon: I.plus, disabled: true, hint: 'one window per app' },
    { sep: true }, { label: i >= 0 ? 'Unpin from dock' : 'Pin to dock', icon: I.pin, run: () => pinToggle(id) },
    i >= 0 ? { label: vert ? 'Move up' : 'Move left', icon: I.arrowL, disabled: i === 0, run: () => pinMove(id, -1) } : null, i >= 0 ? { label: vert ? 'Move down' : 'Move right', icon: I.arrowR, disabled: i === l.length - 1, run: () => pinMove(id, 1) } : null,
    { label: 'Add to desktop', icon: I.desk, run: () => addDeskApp(id), disabled: deskItems().some(x => x.kind === 'app' && x.app === id) },
    { sep: true }, w ? { label: w.min ? 'Restore' : 'Minimize', icon: I.min, run: () => w.min ? K.osOpen(id) : K.minWin(id) } : null, w ? { label: 'Close', icon: I.close, danger: true, run: () => K.closeWin(id) } : null,
    { label: 'Close all windows', icon: I.close, disabled: !K.OS.wins.size, run: () => K.closeAll() }, { sep: true }, { label: 'Dock', icon: I.gear, sub: dockPrefs() }].filter(Boolean);
}
const dockPrefs = () => { const pr = P(); return [{ head: 'Position' }, ...[['bottom', 'Bottom'], ['left', 'Left'], ['right', 'Right']].map(([k, l]) => ({ label: l, checked: pr.dockPos === k, run: () => K.setPref('dockPos', k) })), { sep: true }, { label: 'Hide automatically', checked: !!pr.dockHide, run: () => K.setPref('dockHide', !pr.dockHide) }, { label: 'Magnify on hover', checked: !!pr.dockMag, run: () => K.setPref('dockMag', !pr.dockMag) }, { label: 'Dock settings', icon: I.gear, run: () => K.osOpen('settings', { sub: { sec: 'desk' } }) }]; };
function fileMenu(row: HTMLElement) {
  const w = K.winOf(row), id = row.dataset.v, name = row.querySelector('.bn-n b')?.textContent || 'File', kind = (/k-(\w+)/.exec(row.querySelector('.bn-ic')?.className || '') || [])[1] || 'pdf';
  const target = { doc: 'quill', sheet: 'grid', slides: 'podium' }[kind];
  const sel = () => { if (w.sub.file !== id) { appCmd(w, 'file', id, row); } };
  return [{ label: 'Open', icon: I.open, run: () => { sel(); appCmd(w, 'openfile', id, row); K.paint(w); } },
    { label: 'Open in', icon: I.open, sub: [{ label: 'Files preview', run: () => { sel(); K.paint(w); } }, target ? { label: APP_BY[target].name, run: () => { sel(); appCmd(w, 'openfile', id, row); K.paint(w); } } : null].filter(Boolean) },
    { sep: true }, { label: 'Copy name', icon: I.copy, run: () => copyText(name) }, { label: 'Pin to desktop', icon: I.pin, run: () => addDeskFile(name.replace(/\.(pdf|qdoc|tab|deck)$/, ''), { folder: w.sub.folder || 'pp', file: id }, kind) }];
}
function textMenu(t: HTMLElement) {
  const selText = String(getSelection() || ''), inp = t.closest('input,textarea') as HTMLInputElement;
  if (inp) { const has = inp.selectionStart !== inp.selectionEnd, cut = () => { const s = inp.selectionStart, e = inp.selectionEnd; copyText(inp.value.slice(s, e)); inp.setRangeText('', s, e, 'end'); inp.dispatchEvent(new Event('input', { bubbles: true })); };
    return [{ label: 'Cut', disabled: !has, run: cut }, { label: 'Copy', icon: I.copy, disabled: !has, run: () => copyText(inp.value.slice(inp.selectionStart, inp.selectionEnd)) }, { label: 'Paste', disabled: !X.clip, run: () => { inp.focus(); inp.setRangeText(X.clip || '', inp.selectionStart, inp.selectionEnd, 'end'); inp.dispatchEvent(new Event('input', { bubbles: true })); } }, { sep: true }, { label: 'Select all', run: () => { inp.focus(); inp.select(); } }]; }
  const block = t.closest('p,li,td,th,h1,h2,h3,h4,dd,dt,b,small,span,time,.ml-row,.bn-row,.oside-i,button') as HTMLElement, txt = (block?.innerText || '').trim();
  const act = t.closest('[data-os],[data-act]') as HTMLElement, clickable = act && act.closest('.osw-main,.osw-side,.osw-tool');
  return [clickable ? { label: 'Open', icon: I.open, run: () => act.click() } : null, clickable ? { sep: true } : null,
    { label: selText ? 'Copy' : 'Copy text', icon: I.copy, hint: selText ? 'Ctrl C' : '', disabled: !selText && !txt, run: () => copyText(selText || txt) },
    { label: 'Select all in this window', disabled: !t.closest('.osw-main'), run: () => { const r = document.createRange(); r.selectNodeContents(t.closest('.osw-main')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } }].filter(Boolean);
}
function menuFor(t: HTMLElement, x: number, y: number, ev: any): any[] {
  const c = t.closest('[data-ctx]') as HTMLElement; if (c && CTX[c.dataset.ctx]) return CTX[c.dataset.ctx](c, ev);
  let e: HTMLElement;
  if ((e = t.closest('.os-ctx'))) return null;
  if ((e = t.closest('.os-lock,.os-saver,.os-switch'))) return null;
  if ((e = t.closest('.os-note'))) { const n = P().desk.notes.find(z => z.id === e.dataset.note); if (t.closest('textarea')) { const tm = textMenu(t); return [...tm, { sep: true }, { label: 'Delete note', icon: I.trash, danger: true, run: () => delNote(n.id) }]; }
    return [{ label: 'Rename', icon: I.edit, run: () => { const i = e.querySelector('input') as HTMLInputElement; i.focus(); i.select(); } }, { label: 'Color', icon: I.wall, sub: NOTE_COLORS.map(([k]) => ({ label: k[0].toUpperCase() + k.slice(1), checked: n.c === k, run: () => { n.c = k; K.save(); drawWidgets(true); } })) }, { label: 'New note', icon: I.note, run: () => newNote(n.x + 24, n.y + 24) }, { sep: true }, { label: 'Delete note', icon: I.trash, danger: true, run: () => delNote(n.id) }]; }
  if ((e = t.closest('.os-wg'))) { const w = WIDGETS.find(z => z.id === e.dataset.wg); return [w.open ? { label: `Open ${APP_BY[w.open]?.name}`, icon: I.open, run: () => K.osOpen(w.open) } : null, { label: 'Remove widget', icon: I.trash, danger: true, run: () => { wgState(w.id).on = false; K.save(); drawWidgets(true); K.paintApp('settings'); } }, { sep: true }, { label: 'Widget settings', icon: I.gear, run: () => K.osOpen('settings', { sub: { sec: 'widgets' } }) }].filter(Boolean); }
  if ((e = t.closest('.os-di'))) { const id = e.dataset.di; if (!X.sel.has(id)) { X.sel = new Set([id]); drawDesktop(true); } return iconMenu(id); }
  if ((e = t.closest('.os-fold'))) return [{ label: 'Close folder', run: () => { X.fold = ''; q('.os-fold').hidden = true; } }];
  if ((e = t.closest('.os-dk'))) return dockMenu(e.dataset.v || '');
  if ((e = t.closest('.os-shelf'))) return dockPrefs();
  if ((e = t.closest('.os-la,[data-os="lhit"]'))) { const id = e.dataset.app; return id ? appMenu(id) : null; }
  if ((e = t.closest('.os-switch,.os-launch'))) return null;
  if ((e = t.closest('.os-toast'))) { const aid = e.dataset.aid; return [{ label: 'Dismiss', run: () => e.remove() }, aid && APP_BY[aid] ? { label: `Turn off ${APP_BY[aid].name} notifications`, icon: I.bell, run: () => { P().noteOff[aid] = true; K.save(); e.remove(); } } : null, { label: 'Notification settings', icon: I.gear, run: () => K.osOpen('settings', { sub: { sec: 'note' } }) }].filter(Boolean); }
  if ((e = t.closest('.osw-tb'))) return winMenu(K.winOf(e).id);
  if ((e = t.closest('.bn-row'))) return fileMenu(e);
  if ((e = t.closest('.osw'))) return textMenu(t);
  if ((e = t.closest('.os-bar,.hud-tray,.os-panel'))) { const pr = P(); return [{ label: 'About this computer', icon: PC_IC, run: () => K.osOpen('settings', { sub: { sec: 'about' } }) }, { label: 'Settings', icon: I.gear, hint: keyLabel('settings'), run: () => K.osOpen('settings') }, { sep: true }, { label: 'Do not disturb', icon: I.bell, checked: !!pr.dnd, run: () => K.setPref('dnd', !pr.dnd) }, { label: 'Show desktop', icon: I.desk, hint: keyLabel('desk'), run: () => K.showDesktop() }, { label: 'Start screen saver', icon: I.eye, disabled: pr.saver === 'none', run: () => startSaver() }, { label: 'Lock screen', icon: I.lock, hint: keyLabel('lock'), run: () => lock() }]; }
  return deskMenu(x, y);
}
function delNote(id: string) { P().desk.notes = P().desk.notes.filter(n => n.id !== id); K.save(); drawWidgets(true); }
function onContext(ev: MouseEvent) {
  const t = ev.target as HTMLElement;
  ev.preventDefault();
  const kb = ev.button !== 2 && ev.detail === 0;
  let x = ev.clientX, y = ev.clientY;
  if (kb || (!x && !y)) { const r = ((document.activeElement && K.OS.root.contains(document.activeElement) ? document.activeElement : t) as HTMLElement).getBoundingClientRect(); x = r.left + Math.min(r.width / 2, 40); y = r.top + Math.min(r.height / 2, 24); }
  const items = menuFor(t, x, y, ev); if (items && items.length) openContextMenu(x, y, items, { keyboard: kb });
}
/** Context-menu key or Shift+F10 on whatever has focus (or the desktop). */
export function keyboardMenu() {
  const f = (document.activeElement && K.OS.root.contains(document.activeElement) ? document.activeElement : q('.os-icons')) as HTMLElement, r = f.getBoundingClientRect();
  const x = f.classList.contains('os-icons') ? r.left + 200 : r.left + Math.min(r.width / 2, 40), y = f.classList.contains('os-icons') ? r.top + 120 : r.top + Math.min(r.height / 2, 24);
  const items = menuFor(f, x, y, null); if (items && items.length) openContextMenu(x, y, items, { keyboard: true });
  return true;
}

// ---------- keyboard shortcuts ----------
export const SHORTCUTS: [string, string, string][] = [
  ['switch', 'Switch between windows', 'Alt+`'], ['desk', 'Show the desktop', 'Alt+Shift+D'], ['lock', 'Lock the screen', 'Alt+Shift+L'], ['settings', 'Open Settings', 'Alt+Shift+S'], ['term', 'Open Terminal', 'Alt+Shift+T'], ['files', 'Open Files', 'Alt+Shift+F'],
  ['snapL', 'Snap window left', 'Alt+Shift+ArrowLeft'], ['snapR', 'Snap window right', 'Alt+Shift+ArrowRight'], ['max', 'Maximize, or snap up', 'Alt+Shift+ArrowUp'], ['min', 'Restore, snap down or minimize', 'Alt+Shift+ArrowDown'], ['close', 'Close window', 'Alt+Shift+W'], ['dnd', 'Do not disturb on or off', 'Alt+Shift+N'],
];
export const FIXED_KEYS: [string, string][] = [['Ctrl+K', 'Apps and search'], ['Esc', 'Close the menu, panel or window'], ['1 to 9', 'Open dock app 1 to 9'], ['Menu key or Shift+F10', 'Right-click menu for whatever has focus'], ['Enter, F2, Delete', 'Desktop icon: open, rename, remove'], ['Ctrl+click or drag a box', 'Select several desktop icons'], ['Double-click a title bar', 'Maximize or restore']];
export const keyOf = (a: string) => P().keys[a] || SHORTCUTS.find(s => s[0] === a)?.[2] || '';
export const keyLabel = (a: string) => keyOf(a).replace(/Arrow/g, '').replace(/\+/g, ' ').replace('Left', '←').replace('Right', '→').replace('Up', '↑').replace('Down', '↓');
export function combo(e: KeyboardEvent) {
  let k = e.code || e.key; if (/^Key[A-Z]$/.test(k)) k = k.slice(3); else if (/^Digit\d$/.test(k)) k = k.slice(5); else if (k === 'Backquote') k = '`'; else if (k === 'Space') k = 'Space';
  if (/^(Control|Shift|Alt|Meta)/.test(k)) return '';
  return (e.ctrlKey || e.metaKey ? 'Ctrl+' : '') + (e.altKey ? 'Alt+' : '') + (e.shiftKey ? 'Shift+' : '') + k;
}
function runShortcut(a: string) {
  const f = K.OS.wins.get(K.OS.focus), w = f && !f.min ? f : null;
  switch (a) {
    case 'switch': switcher(1); break;
    case 'desk': K.showDesktop(); break;
    case 'lock': lock(); break;
    case 'settings': K.osOpen('settings'); break;
    case 'term': K.osOpen('terminal'); break;
    case 'files': K.osOpen('bindery'); break;
    case 'dnd': K.setPref('dnd', !P().dnd); K.notify(`Do not disturb is ${P().dnd ? 'on' : 'off'}.`, '', true); break;
    case 'close': if (w) K.closeWin(w.id); break;
    case 'snapL': case 'snapR': if (w) { const s = a === 'snapL' ? 'l' : 'r'; K.snapWin(w.id, w.snap === (s === 'l' ? 'r' : 'l') ? '' : s); } break;
    case 'max': if (w) { if (w.snap === 'l' || w.snap === 'r') K.snapWin(w.id, 't' + w.snap); else if (w.snap === 'bl' || w.snap === 'br') K.snapWin(w.id, w.snap[1]); else if (!w.max) K.toggleMax(w.id); } break;
    case 'min': if (w) { if (w.max) K.toggleMax(w.id); else if (w.snap === 'l' || w.snap === 'r') K.snapWin(w.id, 'b' + w.snap); else if (w.snap === 'tl' || w.snap === 'tr') K.snapWin(w.id, w.snap[1]); else if (w.snap) K.snapWin(w.id, ''); else K.minWin(w.id); } break;
  }
}
/** First look at every key while the OS is up. True when the key was used. */
export function xKey(e: KeyboardEvent): boolean {
  X.lastInput = performance.now();
  if (X.saver) { stopSaver(); return true; }
  if (X.locked) { const t = e.target as HTMLElement; if (t.closest?.('.os-lock') && t.tagName === 'INPUT') { if (e.key === 'Enter') unlock(); return e.key === 'Enter'; } if (e.key === '`' || e.key === 'p' || e.key === 'P' || e.key === 'Tab') return false; (q('.os-lock input') as HTMLElement)?.focus(); return true; }
  if (X.rec) { if (e.key === 'Escape') { X.rec = ''; K.paintApp('settings'); return true; } const c = combo(e); if (!c) return true; if (!/Ctrl|Alt/.test(c) && !/^F\d+$/.test(c)) { K.notify('Shortcuts need Ctrl or Alt so they do not clash with typing.', 'bad', true); return true; }
    const clash = SHORTCUTS.find(s => s[0] !== X.rec && keyOf(s[0]) === c); if (c === 'Ctrl+K' || clash) { K.notify(`${c} is already used for ${clash ? clash[1].toLowerCase() : 'apps and search'}.`, 'bad', true); return true; }
    P().keys[X.rec] = c; X.rec = ''; K.save(); K.paintApp('settings'); uiSound('snap'); return true; }
  if (X.menus.length) { if (e.key === 'Escape') { closeContextMenu(); return true; } return !!(e.target as HTMLElement).closest?.('.os-ctx'); }
  if (X.sw) { if (e.key === 'Escape') { switcherEnd(false); return true; } if (e.key === 'Enter') { switcherEnd(true); return true; } if (e.key === 'ArrowRight' || e.key === 'Tab' || e.code === 'Backquote') { switcher(e.shiftKey ? -1 : 1); return true; } if (e.key === 'ArrowLeft') { switcher(-1); return true; } return true; }
  if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) return keyboardMenu();
  if (e.altKey && e.key === 'Tab') { switcher(e.shiftKey ? -1 : 1); return true; }
  const t = e.target as HTMLElement;
  if (t.closest?.('.os-dir')) { if (e.key === 'Enter') { commitRename((t as HTMLInputElement).value); return true; } if (e.key === 'Escape') { commitRename(null); return true; } return false; }
  if (X.fold && e.key === 'Escape') { X.fold = ''; q('.os-fold').hidden = true; return true; }
  const di = t.closest?.('.os-di') as HTMLElement;
  if (di && !e.ctrlKey && !e.altKey) { const id = di.dataset.di, it = itemBy(id);
    if (e.key === 'Enter') { openItem(id); return true; } if (e.key === 'F2' && it && it.kind !== 'sys') { if (it.in) return true; X.rename = id; drawDesktop(true); return true; } if (e.key === 'Delete' || e.key === 'Backspace') { removeItem(id); return true; } }
  if (e.ctrlKey || e.altKey || e.metaKey || /^F\d+$/.test(e.key)) { const c = combo(e); if (c) { const s = SHORTCUTS.find(x => keyOf(x[0]) === c); if (s) { runShortcut(s[0]); return true; } } }
  return false;
}

// ---------- window switcher ----------
function switcher(dir: number) {
  const list = [...K.OS.wins.values()].sort((a, b) => (b.min ? -1e6 : 0) + b.z - ((a.min ? -1e6 : 0) + a.z));
  const el = q('.os-switch');
  if (!list.length) { K.notify('No windows are open.', '', true); return; }
  if (!X.sw) { X.sw = { i: 0, list }; el.hidden = false; }
  X.sw.i = (X.sw.i + dir + X.sw.list.length) % X.sw.list.length;
  el.innerHTML = `<div class="os-swin" role="listbox" aria-label="Open windows">${X.sw.list.map((w, i) => `<button role="option" aria-selected="${i === X.sw.i}" class="${i === X.sw.i ? 'on' : ''}" data-x="swpick" data-v="${w.id}">${tileHTML(w.id)}<b>${esc(APP_BY[w.id].name)}</b>${w.min ? '<small>minimized</small>' : ''}</button>`).join('')}</div><p>Keep Alt held and press the key again to move. Let go to switch.</p>`;
}
function switcherEnd(go: boolean) { const s = X.sw; if (!s) return; X.sw = null; q('.os-switch').hidden = true; if (go && s.list[s.i]) K.osOpen(s.list[s.i].id); }

// ---------- lock screen ----------
export function lock() {
  if (X.locked) return; X.locked = true; closeContextMenu(); hideTip(); uiSound('lock');
  const el = q('.os-lock'), S = G.S, name = P().user || S.player.name;
  el.innerHTML = `<div class="os-lock-c"><b class="os-lock-t"></b><small class="os-lock-d"></small></div><div class="os-lock-u"><span class="os-lock-av">${esc(name.split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase())}</span><b>${esc(name)}</b><small>${esc(S.player.company)}</small>
    <label><input type="password" placeholder="Password" autocomplete="off" aria-label="Password"><button data-x="unlock" aria-label="Unlock" data-tip="Unlock">${ic(I.open)}</button></label><p class="os-lock-h">Any password works. IT gave up on the policy years ago.</p></div>`;
  el.hidden = false; lockClock(); setTimeout(() => (el.querySelector('input') as HTMLElement)?.focus(), 60);
}
function lockClock() { if (!X.locked) return; const el = q('.os-lock'), S = G.S; (el.querySelector('.os-lock-t') as HTMLElement).textContent = clockLabel(S.hour); (el.querySelector('.os-lock-d') as HTMLElement).textContent = dateLabel(S.day, { weekday: 'long', month: 'long', day: 'numeric' }); }
export function unlock() {
  if (!X.locked) return; const el = q('.os-lock'), inp = el.querySelector('input') as HTMLInputElement;
  if (!inp.value) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); (el.querySelector('.os-lock-h') as HTMLElement).textContent = 'Type anything at all. Even "password" works.'; uiSound('error'); inp.focus(); return; }
  X.locked = false; uiSound('unlock'); el.classList.add('out'); setTimeout(() => { el.hidden = true; el.classList.remove('out', 'shake'); el.innerHTML = ''; }, reduced() ? 0 : 260);
  (K.topWin()?.el.querySelector('.osw-main') as HTMLElement)?.focus({ preventScroll: true });
}
export const isLocked = () => X.locked;

// ---------- screen savers ----------
export const SAVERS: [string, string, string][] = [['stars', 'Warp to the deadline', 'Stars streak past like a proposal due date'], ['bounce', 'Bouncing seal', 'Counts every perfect corner hit'], ['tape', 'Red tape', 'It grows until it fills the screen. Then it starts over.'], ['none', 'Off', '']];
export function startSaver(kind?: string) {
  kind = kind || P().saver; if (!kind || kind === 'none' || X.saver) return;
  const cv = q('.os-saver') as HTMLCanvasElement, r = K.OS.root.getBoundingClientRect(); cv.width = r.width; cv.height = r.height; cv.hidden = false; X.saver = kind; closeContextMenu(); hideTip();
  const ctx = cv.getContext('2d'), W = cv.width, H = cv.height; let last = performance.now();
  ctx.fillStyle = '#04070d'; ctx.fillRect(0, 0, W, H);
  const stars = Array.from({ length: 220 }, () => ({ x: (Math.random() - .5) * W, y: (Math.random() - .5) * H, z: Math.random() * W }));
  const b = { x: W * .3, y: H * .4, vx: 150, vy: 115, hue: 45, hits: 0, w: 150, h: 64 };
  const tp = { cells: new Set<string>(), heads: [] as any[], g: 22, n: 0 };
  const newHead = () => tp.heads.push({ x: Math.floor(Math.random() * W / tp.g), y: Math.floor(Math.random() * H / tp.g), d: Math.floor(Math.random() * 4), c: ['#d9484d', '#b3322a', '#e7b54a', '#f08a5b'][tp.heads.length % 4], t: 0 });
  for (let i = 0; i < 4; i++) newHead();
  const step = (ts: number) => {
    if (!X.saver) return; const dt = Math.min(.05, (ts - last) / 1000); last = ts;
    if (kind === 'stars') { ctx.fillStyle = 'rgba(4,7,13,.35)'; ctx.fillRect(0, 0, W, H); ctx.lineCap = 'round';
      for (const s of stars) { const pz = s.z; s.z -= dt * 520; if (s.z < 1) { s.x = (Math.random() - .5) * W; s.y = (Math.random() - .5) * H; s.z = W; continue; } const k = 300 / s.z, pk = 300 / pz, x = W / 2 + s.x * k, y = H / 2 + s.y * k; ctx.strokeStyle = `rgba(${200 + (s.x & 55)},${220},255,${Math.min(1, 1.2 - s.z / W)})`; ctx.lineWidth = Math.max(.6, 2.4 - s.z / W * 2.2); ctx.beginPath(); ctx.moveTo(W / 2 + s.x * pk, H / 2 + s.y * pk); ctx.lineTo(x, y); ctx.stroke(); }
    } else if (kind === 'bounce') { ctx.fillStyle = '#04070d'; ctx.fillRect(0, 0, W, H); b.x += b.vx * dt; b.y += b.vy * dt; let hx = false, hy = false;
      if (b.x < 0) { b.x = 0; b.vx *= -1; hx = true; } if (b.x + b.w > W) { b.x = W - b.w; b.vx *= -1; hx = true; } if (b.y < 0) { b.y = 0; b.vy *= -1; hy = true; } if (b.y + b.h > H) { b.y = H - b.h; b.vy *= -1; hy = true; }
      if (hx || hy) b.hue = (b.hue + 67) % 360; if (hx && hy) b.hits++;
      ctx.fillStyle = `hsl(${b.hue} 75% 60%)`; ctx.font = '800 34px "Public Sans",sans-serif'; ctx.textBaseline = 'top'; ctx.fillText('GovOS', b.x + 46, b.y + 6); ctx.font = '600 13px "Public Sans",sans-serif'; ctx.fillText(G.S.player.company.slice(0, 22), b.x + 47, b.y + 44);
      ctx.lineWidth = 3; ctx.strokeStyle = ctx.fillStyle; ctx.beginPath(); ctx.arc(b.x + 20, b.y + 26, 17, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(b.x + 10, b.y + 33); ctx.lineTo(b.x + 30, b.y + 33); ctx.moveTo(b.x + 11, b.y + 23); ctx.lineTo(b.x + 20, b.y + 16); ctx.lineTo(b.x + 29, b.y + 23); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.font = '600 13px "Public Sans",sans-serif'; ctx.fillText(`Perfect corner hits: ${b.hits}`, 18, H - 30);
    } else { tp.n += dt; if (tp.n > .045) { tp.n = 0; ctx.lineWidth = 7; ctx.lineCap = 'round';
        for (const h of tp.heads) { if (Math.random() < .28) h.d = (h.d + (Math.random() < .5 ? 1 : 3)) % 4; const nx = h.x + [1, 0, -1, 0][h.d], ny = h.y + [0, 1, 0, -1][h.d];
          if (nx < 0 || ny < 0 || nx > W / tp.g || ny > H / tp.g || tp.cells.has(nx + ',' + ny)) { h.d = (h.d + 1) % 4; if (++h.t > 6) { h.x = Math.floor(Math.random() * W / tp.g); h.y = Math.floor(Math.random() * H / tp.g); h.t = 0; } continue; }
          h.t = 0; ctx.strokeStyle = h.c; ctx.beginPath(); ctx.moveTo(h.x * tp.g, h.y * tp.g); ctx.lineTo(nx * tp.g, ny * tp.g); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(h.x * tp.g - 1, h.y * tp.g - 2); ctx.lineTo(nx * tp.g - 1, ny * tp.g - 2); ctx.stroke(); ctx.lineWidth = 7; h.x = nx; h.y = ny; tp.cells.add(nx + ',' + ny); }
        if (tp.cells.size > (W / tp.g) * (H / tp.g) * .55) { tp.cells.clear(); ctx.fillStyle = '#04070d'; ctx.fillRect(0, 0, W, H); } } }
    X.saverRaf = requestAnimationFrame(step);
  };
  X.saverRaf = requestAnimationFrame(step);
}
export function stopSaver() { if (!X.saver) return; X.saver = ''; cancelAnimationFrame(X.saverRaf); q('.os-saver').hidden = true; X.lastInput = performance.now(); if (P().lockSaver) lock(); }

// ---------- wallpaper canvas: D.C. live, cherry blossoms, night sky ----------
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (a: number[], b: number[], t: number) => `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
const SKY: [number, number[], number[]][] = [[0, [5, 9, 22], [14, 22, 46]], [5, [10, 16, 38], [40, 40, 72]], [6.5, [54, 78, 130], [244, 160, 110]], [8, [96, 150, 214], [214, 226, 240]], [12, [70, 136, 214], [190, 220, 245]], [17, [86, 140, 206], [236, 214, 180]], [19, [58, 62, 120], [246, 138, 84]], [20.5, [22, 26, 62], [88, 60, 96]], [22, [8, 12, 30], [20, 28, 56]], [24, [5, 9, 22], [14, 22, 46]]];
function skyAt(h: number) { h = ((h % 24) + 24) % 24; let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] <= h) i++; const a = SKY[i], b = SKY[i + 1], t = (h - a[0]) / (b[0] - a[0]); return [mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function drawDC(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const S = G.S, h = S.hour % 24, [top, bot] = skyAt(h), wx = currentWeather(), night = h < 6 || h > 20, dusk = !night && (h < 7.5 || h > 18.5);
  const g = ctx.createLinearGradient(0, 0, 0, H * .8); g.addColorStop(0, top); g.addColorStop(1, bot); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const hz = H * .74;
  if (night || dusk) { ctx.fillStyle = '#fff'; for (let i = 0; i < 130; i++) { ctx.globalAlpha = (night ? .75 : .25) * (0.3 + rnd(i) * .7); ctx.fillRect(rnd(i + 9) * W, rnd(i + 77) * hz * .9, rnd(i + 5) > .9 ? 2 : 1.2, rnd(i + 5) > .9 ? 2 : 1.2); } ctx.globalAlpha = 1; }
  // sun by day, moon by night, on an arc
  const sunT = (h - 6) / 14, mx = night ? ((h < 6 ? h + 24 : h) - 20) / 10 : sunT, cx = W * (.12 + .76 * mx), cy = hz - Math.sin(mx * Math.PI) * hz * .72;
  if (wx.kind === 'clear' || night) { const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, night ? 60 : 150); rg.addColorStop(0, night ? 'rgba(220,230,255,.5)' : 'rgba(255,236,170,.9)'); rg.addColorStop(1, 'rgba(255,236,170,0)'); ctx.fillStyle = rg; ctx.fillRect(cx - 160, cy - 160, 320, 320); ctx.fillStyle = night ? '#e8ecf6' : '#fff3c4'; ctx.beginPath(); ctx.arc(cx, cy, night ? 15 : 24, 0, 7); ctx.fill(); if (night) { ctx.fillStyle = top; ctx.beginPath(); ctx.arc(cx + 7, cy - 4, 13, 0, 7); ctx.fill(); } }
  if (wx.kind !== 'clear') { ctx.fillStyle = night ? 'rgba(40,46,66,.75)' : wx.kind === 'cloudy' ? 'rgba(236,240,246,.7)' : 'rgba(120,130,150,.78)'; for (let i = 0; i < 9; i++) { const x = ((rnd(i) * 1.3 * W + S.hour * 14 * (1 + rnd(i + 3))) % (W * 1.3)) - W * .15, y = hz * (.1 + rnd(i + 40) * .45), s = 60 + rnd(i + 2) * 90; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(x + (k - 2) * s * .45, y + (k % 2) * 10, s * .5, s * .22, 0, 0, 7); ctx.fill(); } } if (wx.kind !== 'cloudy') { ctx.fillStyle = night ? 'rgba(10,14,28,.28)' : 'rgba(60,70,90,.22)'; ctx.fillRect(0, 0, W, H); } }
  // far skyline, then the mall with its dome and obelisk
  const lit = night ? 1 : dusk ? .6 : 0, far = night ? '#0c1226' : dusk ? '#3b3a5e' : '#8fa5c4', near = night ? '#070b18' : dusk ? '#221f3a' : '#5d7290';
  ctx.fillStyle = far; for (let i = 0, x = -10; x < W; i++) { const bw = 34 + rnd(i + 200) * 60, bh = 26 + rnd(i + 300) * 62; ctx.fillRect(x, hz - bh, bw, bh + 4); if (lit) { ctx.fillStyle = `rgba(255,214,130,${.55 * lit})`; for (let k = 0; k < bw * bh / 260; k++) if (rnd(i * 31 + k) > .45) ctx.fillRect(x + 4 + Math.floor(rnd(i * 17 + k + 1) * (bw - 10) / 6) * 6, hz - bh + 5 + Math.floor(rnd(i * 13 + k + 2) * (bh - 8) / 7) * 7, 3, 4); ctx.fillStyle = far; } x += bw + 2; }
  ctx.fillStyle = near; const dx = W * .68, dw = Math.min(260, W * .22);
  ctx.fillRect(dx - dw / 2, hz - 34, dw, 40); ctx.fillRect(dx - dw * .22, hz - 52, dw * .44, 20); ctx.beginPath(); ctx.ellipse(dx, hz - 52, dw * .15, 44, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(dx - 3, hz - 112, 6, 20); ctx.fillRect(dx - dw * .2, hz - 58, dw * .4, 5);
  const ox = W * .3; ctx.beginPath(); ctx.moveTo(ox - 9, hz + 4); ctx.lineTo(ox - 6, hz - 150); ctx.lineTo(ox, hz - 164); ctx.lineTo(ox + 6, hz - 150); ctx.lineTo(ox + 9, hz + 4); ctx.fill();
  if (lit) { ctx.fillStyle = `rgba(255,230,170,${.8 * lit})`; for (let k = 0; k < 9; k++) ctx.fillRect(dx - dw / 2 + 12 + k * (dw - 24) / 8.2, hz - 26, 5, 16); ctx.fillStyle = `rgba(255,80,70,${lit})`; ctx.fillRect(ox - 1.5, hz - 152, 3, 3); }
  for (let i = 0; i < 26; i++) { ctx.fillStyle = near; const x = rnd(i + 500) * W, s = 9 + rnd(i + 600) * 9; ctx.beginPath(); ctx.arc(x, hz - s * .5, s, 0, 7); ctx.fill(); }
  // the river with a soft reflection
  const rv = ctx.createLinearGradient(0, hz, 0, H); rv.addColorStop(0, night ? '#0a1124' : dusk ? '#4a3d5e' : '#6f93bd'); rv.addColorStop(1, night ? '#050912' : dusk ? '#1d1a33' : '#3f6694'); ctx.fillStyle = rv; ctx.fillRect(0, hz + 2, W, H - hz);
  ctx.globalAlpha = .28; ctx.fillStyle = bot; for (let i = 0; i < 26; i++) ctx.fillRect(rnd(i + 900) * W, hz + 10 + rnd(i + 950) * (H - hz - 16), 40 + rnd(i + 3) * 120, 1.5); ctx.globalAlpha = 1;
  if (wx.kind === 'clear' || night) { ctx.globalAlpha = .22; ctx.fillStyle = night ? '#dfe6ff' : '#ffe9a8'; for (let i = 0; i < 12; i++) ctx.fillRect(cx - 26 + rnd(i + 44) * 20, hz + 8 + i * (H - hz) / 13, 30 + rnd(i) * 34, 2); ctx.globalAlpha = 1; }
  if (wx.kind === 'rain' || wx.kind === 'storm' || wx.kind === 'snow') { const sn = wx.kind === 'snow', t = performance.now() / 1000; ctx.strokeStyle = sn ? 'rgba(255,255,255,.8)' : 'rgba(200,215,240,.4)'; ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i < 170 * wx.amt; i++) { const x = (rnd(i) * W + t * (sn ? 12 : 40)) % W, y = (rnd(i + 70) * H + t * (sn ? 46 : 520) * (.7 + rnd(i + 8) * .6)) % H; if (sn) ctx.fillRect(x, y, 2, 2); else { ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 12); } } ctx.stroke(); }
}
const PET: any[] = [], STR: any[] = [];
function drawPetals(ctx: CanvasRenderingContext2D, W: number, H: number, dt: number) {
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#f7dbe6'); g.addColorStop(.5, '#f2c4d6'); g.addColorStop(1, '#c9d8ee'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#5a3a3a'; ctx.lineCap = 'round'; const br = (x: number, y: number, a: number, l: number, w: number, n: number) => { if (w < 1.2) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke(); if (w < 4) { ctx.fillStyle = `rgba(255,${170 + (n * 37) % 60},${200 + (n * 13) % 40},.9)`; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x2 + rnd(n + k) * 22 - 11, y2 + rnd(n + k + 5) * 22 - 11, 5 + rnd(n + k + 9) * 5, 0, 7); ctx.fill(); } } br(x2, y2, a - .35 - rnd(n) * .3, l * .74, w * .68, n * 2 + 1); br(x2, y2, a + .3 + rnd(n + 1) * .3, l * .7, w * .64, n * 2 + 2); };
  br(W + 10, H * .12, Math.PI * .82, W * .13, 13, 1); br(-10, H * .68, -.25, W * .11, 10, 5);
  while (PET.length < 46) PET.push({ x: Math.random() * W, y: Math.random() * H, s: 4 + Math.random() * 5, v: 22 + Math.random() * 34, p: Math.random() * 7, r: Math.random() * 7 });
  for (const p of PET) { p.y += p.v * dt; p.p += dt * 1.4; p.x += Math.sin(p.p) * 26 * dt - 9 * dt; p.r += dt * 1.6; if (p.y > H + 10) { p.y = -10; p.x = Math.random() * (W + 80); } ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = 'rgba(255,196,214,.92)'; ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * .55, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(232,120,160,.55)'; ctx.beginPath(); ctx.ellipse(-p.s * .3, 0, p.s * .35, p.s * .2, 0, 0, 7); ctx.fill(); ctx.restore(); }
}
function drawStars(ctx: CanvasRenderingContext2D, W: number, H: number, dt: number) {
  const t = performance.now() / 1000, g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#050816'); g.addColorStop(.7, '#101b3c'); g.addColorStop(1, '#27224a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const mw = ctx.createLinearGradient(0, H, W, 0); mw.addColorStop(.3, 'rgba(120,130,220,0)'); mw.addColorStop(.5, 'rgba(150,150,230,.13)'); mw.addColorStop(.7, 'rgba(120,130,220,0)'); ctx.fillStyle = mw; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { const tw = .45 + .55 * Math.sin(t * (.6 + rnd(i) * 1.8) + i); ctx.globalAlpha = (0.25 + rnd(i + 3) * .75) * tw; ctx.fillStyle = rnd(i + 8) > .85 ? '#ffe2b0' : rnd(i + 8) < .15 ? '#b9cfff' : '#fff'; const s = rnd(i + 5) > .93 ? 2.2 : 1.2; ctx.fillRect(rnd(i + 11) * W, rnd(i + 23) * H * .92, s, s); } ctx.globalAlpha = 1;
  if (!STR.length && Math.random() < dt * .12) STR.push({ x: Math.random() * W * .8, y: Math.random() * H * .4, l: 0 });
  for (const s of STR) { s.l += dt; const k = s.l / .9; ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 1 - k)})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(s.x + k * 260, s.y + k * 120); ctx.lineTo(s.x + k * 260 - 70, s.y + k * 120 - 32); ctx.stroke(); } if (STR.length && STR[0].l > .9) STR.length = 0;
  ctx.fillStyle = '#060a16'; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 40) ctx.lineTo(x, H - 40 - rnd(Math.floor(x / 40) + 70) * 46 - Math.sin(x / W * 3) * 22); ctx.lineTo(W, H); ctx.fill();
}
const CANVAS_WALLS = { dc: 1, petals: 1, stars: 1 };
function wallLoop(ts: number) {
  X.wallRaf = 0;
  const cv = q('.os-bgc') as HTMLCanvasElement, wall = P().wall; if (!cv || !CANVAS_WALLS[wall] || !K.active()) { if (cv) cv.hidden = !CANVAS_WALLS[wall]; return; }
  cv.hidden = false;
  const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) { X.wallRaf = requestAnimationFrame(wallLoop); return; }
  const wet = wall === 'dc' && /rain|storm|snow/.test(currentWeather().kind), still = reduced() || (wall === 'dc' && !wet), gap = still ? 1000 : 1000 / 30;
  const key = `${wall}|${W}|${H}|${G.S.hour.toFixed(1)}|${G.S.day}`;
  if (ts - X.wallT >= gap && (!still || key !== X.wallKey)) {
    const dt = Math.min(.1, (ts - X.wallT) / 1000); X.wallT = ts; X.wallKey = key;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; PET.length = 0; }
    const ctx = cv.getContext('2d'); if (wall === 'dc') drawDC(ctx, W, H); else if (wall === 'petals') drawPetals(ctx, W, H, reduced() ? 0 : dt); else drawStars(ctx, W, H, dt);
  }
  X.wallRaf = requestAnimationFrame(wallLoop);
}
export function wallKick() { X.wallKey = ''; const cv = q('.os-bgc'); if (cv) cv.hidden = !CANVAS_WALLS[P().wall]; if (!X.wallRaf) X.wallRaf = requestAnimationFrame(wallLoop); }

// ---------- cursor trail ----------
function trailMove(ev: PointerEvent) {
  if (!P().trail || reduced() || X.saver) return;
  const cv = q('.os-trail') as HTMLCanvasElement, r = K.OS.root.getBoundingClientRect();
  X.trail.push({ x: ev.clientX - r.left, y: ev.clientY - r.top, t: performance.now() }); if (X.trail.length > 40) X.trail.shift();
  if (X.trailRaf) return;
  const acc = getComputedStyle(K.OS.root).getPropertyValue('--os-acc').trim() || '#2f6fed';
  const step = () => {
    const now = performance.now(); X.trail = X.trail.filter(p => now - p.t < 420);
    if (cv.width !== r.width || cv.height !== r.height) { cv.width = r.width; cv.height = r.height; }
    const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
    for (const p of X.trail) { const k = 1 - (now - p.t) / 420; ctx.globalAlpha = k * .55; ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(p.x, p.y, 2 + k * 5, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1; cv.hidden = !X.trail.length;
    X.trailRaf = X.trail.length ? requestAnimationFrame(step) : 0;
  };
  X.trailRaf = requestAnimationFrame(step);
}

// ---------- this computer: the machine grows with the company ----------
export const MACHINES = [
  { name: 'Hand-me-down laptop', model: 'Brickbook 14 (2014)', cpu: 'Dual-core 1.6 GHz', ram: 4, disk: 120, gpu: 'Integrated, barely', screen: '14 inch, 1366 by 768, one dead pixel', boot: 1500, bootSay: '48 seconds', note: 'Your old manager found it in a supply closet. The battery lasts about 40 minutes and the fan has opinions.', spd: 1.3 },
  { name: 'Refurbished business laptop', model: 'Worksmith T4 (refurbished)', cpu: 'Quad-core 2.4 GHz', ram: 8, disk: 256, gpu: 'Integrated', screen: '14 inch, full HD', boot: 1200, bootSay: '26 seconds', note: 'Bought with the first award. It still has someone else\'s asset tag on the bottom.', spd: 1.15 },
  { name: 'New ultrabook', model: 'Aerolite 15', cpu: '8-core 3.2 GHz', ram: 16, disk: 512, gpu: 'Integrated, decent', screen: '15 inch, 2.5K', boot: 950, bootSay: '14 seconds', note: 'The first computer the company bought new. You kept the box.', spd: 1 },
  { name: 'Desk tower with two monitors', model: 'Northgate Pro Tower', cpu: '12-core 3.8 GHz', ram: 32, disk: 1000, gpu: 'Mid-range card', screen: 'Two 27 inch monitors', boot: 750, bootSay: '9 seconds', note: 'A real desk setup. Spreadsheets on the left, mail on the right, like a grown-up company.', spd: .92 },
  { name: 'Engineering workstation', model: 'Atlas Forge Z6', cpu: '16-core 4.4 GHz', ram: 64, disk: 2000, gpu: 'Workstation card, 16 GB', screen: 'Ultrawide 38 inch and a vertical side monitor', boot: 550, bootSay: '5 seconds', note: 'IT insisted. It opens the pricing model before you finish clicking it.', spd: .85 },
  { name: 'Serious workstation', model: 'Atlas Forge Titan', cpu: '32-core 5.0 GHz', ram: 128, disk: 4000, gpu: 'Two workstation cards, 48 GB', screen: 'Three 32 inch 4K monitors', boot: 380, bootSay: '3 seconds', note: 'It has its own cooling loop and a support contract. Nobody is sure what you do with all of it.', spd: .78 },
];
export const machineIdx = () => { const t = A.careerTierIdx ? A.careerTierIdx() : 0; return t <= 0 ? 0 : t <= 2 ? 1 : t <= 4 ? 2 : t <= 6 ? 3 : t <= 8 ? 4 : 5; };
export const machine = () => MACHINES[machineIdx()];
function bootSplash() {
  const m = machine(), el = q('.os-boot'); if (!P().boot) return;
  el.innerHTML = `<span class="os-seal big">${SEAL}</span><b>GovOS</b><i><u style="animation-duration:${m.boot}ms"></u></i><small>${esc(m.model)}</small>`; el.hidden = false; el.style.setProperty('--bt', m.boot + 'ms');
  setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.hidden = true; el.classList.remove('out'); }, 260); }, reduced() ? 200 : m.boot);
}

// ---------- applying preferences ----------
export function quietHours() { const p = P(); if (p.dnd) return true; if (!p.dndSched || !G.S) return false; const h = G.S.hour % 24; return p.dndFrom <= p.dndTo ? h >= p.dndFrom && h < p.dndTo : h >= p.dndFrom || h < p.dndTo; }
/** Should a banner for this app pop up right now? Bad news always does. */
export function bannerOk(aid: string, kind = '') { const p = P(); if (aid && p.noteOff[aid]) return false; if (kind === 'bad') return true; return !quietHours(); }
export function applyPrefs() {
  const p = P(), r = K.OS.root as HTMLElement, doc = document.documentElement;
  let th = p.theme; if (th === 'time' && G.S) { const h = G.S.hour % 24; th = h >= 19 || h < 6.5 ? 'dark' : 'light'; }
  if (th === 'light' || th === 'dark') { if (doc.dataset.theme !== th) doc.dataset.theme = th; } else if (doc.dataset.theme) delete doc.dataset.theme;
  doc.classList.toggle('cb', !!p.cb); (globalThis as any).__cb = !!p.cb; (globalThis as any).__autosaveMin = p.autosave ?? 2;
  if (!r) return;
  const acc = (ACCENTS.find(a => a[0] === p.accent) || ACCENTS[0])[2];
  r.style.setProperty('--os-acc', acc);
  const set = (k: string, v: string) => { if (r.dataset[k] !== v) r.dataset[k] = v; };
  set('wall', p.wall); set('dock', p.dockPos); set('dsz', p.dock); set('hide', p.dockHide ? '1' : '0'); set('mag', p.dockMag ? '1' : '0'); set('isz', p.isize); set('font', p.font); set('labels', p.labels ? '1' : '0'); set('glass', p.glass > 0 ? '1' : '0');
  r.style.setProperty('--os-glassa', String(1 - Math.min(40, p.glass) / 100)); r.style.setProperty('--os-spd', String(machine().spd));
  wallKick();
}
let tickN = 0;
/** Twice a second while the OS is up: live theme, widgets, lock clock, idle screen saver, machine upgrades. */
export function xTick() {
  if (!G.S || !K.OS.root) return; tickN++;
  if (P().theme === 'time') applyPrefs();
  drawWidgets(); lockClock(); if (!X.wallRaf) wallKick();
  if (tickN % 2 === 0) drawDesktop();
  const p = P();
  if (!X.saver && p.saver !== 'none' && p.saverMin > 0 && performance.now() - X.lastInput > p.saverMin * 60000 && document.hasFocus()) startSaver();
  const mi = machineIdx(); if (p.machine !== mi) { const was = p.machine; p.machine = mi; K.save(); r_setSpd(); if (was >= 0 && mi > was) K.notify(`IT upgraded your computer: ${MACHINES[mi].name}. See Settings, About this computer.`, 'good'); }
}
function r_setSpd() { K.OS.root.style.setProperty('--os-spd', String(machine().spd)); }

// ---------- build ----------
export function xBuild(root: HTMLElement) {
  const area = root.querySelector('.os-area') as HTMLElement;
  const add = (cls: string, tag = 'div', into: HTMLElement = root, attrs = '') => { const el = document.createElement(tag); el.className = cls; if (attrs) for (const a of attrs.split(';')) { const [k, v] = a.split('='); el.setAttribute(k, v ?? ''); } into.appendChild(el); return el; };
  const bg = area.querySelector('.os-bg') as HTMLElement;
  bg.insertAdjacentHTML('afterend', '<canvas class="os-bgc" hidden aria-hidden="true"></canvas><div class="os-bgfx" aria-hidden="true"></div>');
  const wl = add('os-widgets', 'div', area); area.insertBefore(wl, area.querySelector('.os-wins'));
  add('os-fold', 'div', root, 'hidden;role=dialog;aria-label=Folder').hidden = true;
  add('os-band', 'div', root).hidden = true;
  add('os-switch', 'div', root).hidden = true;
  add('os-lock', 'div', root, 'role=dialog;aria-label=Lock screen').hidden = true;
  (add('os-saver', 'canvas', root, 'aria-hidden=true') as HTMLElement).hidden = true;
  (add('os-trail', 'canvas', root, 'aria-hidden=true') as HTMLElement).hidden = true;
  add('os-tip', 'div', root, 'role=tooltip').hidden = true;
  add('os-boot', 'div', root, 'aria-hidden=true').hidden = true;
  builtinWidgets(); tipEvents(root);
  root.addEventListener('contextmenu', onContext);
  root.addEventListener('pointerdown', ev => {
    X.lastInput = performance.now();
    const t = ev.target as HTMLElement;
    if (X.saver) { stopSaver(); ev.stopPropagation(); ev.preventDefault(); return; }
    if (X.menus.length && !t.closest('.os-ctx')) closeContextMenu();
    if (X.sw && !t.closest('.os-switch')) switcherEnd(false);
    if (X.rename && !t.closest('.os-dir')) commitRename((q('.os-dir') as HTMLInputElement)?.value ?? null);
    if (X.fold && !t.closest('.os-fold') && !t.closest(`[data-di="${X.fold}"]`) && !t.closest('.os-ctx')) { X.fold = ''; q('.os-fold').hidden = true; }
    if (ev.button !== 0 || X.locked) return;
    const di = t.closest('.os-di') as HTMLElement; if (di && !t.closest('input')) { iconDown(ev, di); return; }
    const wg = t.closest('.os-wg,.os-note') as HTMLElement; if (wg) { widgetDown(ev, wg); return; }
    if (t.classList.contains('os-icons') || t.classList.contains('os-widgets') || t.classList.contains('os-bg') || t.classList.contains('os-bgc') || t.classList.contains('os-bgfx')) bandDown(ev);
  }, true);
  root.addEventListener('pointermove', ev => { X.lastInput = performance.now(); if (X.saver) stopSaver(); trailMove(ev); });
  root.addEventListener('click', ev => {
    if (performance.now() - swallowClick < 80) { ev.stopPropagation(); ev.preventDefault(); return; }
    const t = (ev.target as HTMLElement).closest('[data-x]') as HTMLElement; if (!t) return;
    const c = t.dataset.x, v = t.dataset.v;
    if (c === 'foldclose') { X.fold = ''; q('.os-fold').hidden = true; }
    else if (c === 'notedel') delNote((t.closest('.os-note') as HTMLElement).dataset.note);
    else if (c === 'unlock') unlock();
    else if (c === 'swpick') { const i = X.sw?.list.findIndex(w => w.id === v); if (i >= 0) { X.sw.i = i; switcherEnd(true); } }
    ev.stopPropagation();
  }, true);
  root.addEventListener('dblclick', ev => { const t = ev.target as HTMLElement, wg = t.closest('.os-wg') as HTMLElement; if (wg) { const w = WIDGETS.find(z => z.id === wg.dataset.wg); if (w?.open) K.osOpen(w.open); } const di = t.closest('.os-di') as HTMLElement; if (di && !t.closest('input')) { ev.stopPropagation(); openItem(di.dataset.di); if (di.closest('.os-fold') && itemBy(di.dataset.di)?.kind !== 'folder') { X.fold = ''; q('.os-fold').hidden = true; } } }, true);
  let noteT = 0;
  root.addEventListener('input', ev => { const t = ev.target as HTMLInputElement, ne = t.closest('.os-note') as HTMLElement; if (!ne) return; const n = P().desk.notes.find(z => z.id === ne.dataset.note); if (!n) return; if (t.tagName === 'TEXTAREA') n.text = t.value; else n.title = t.value; clearTimeout(noteT); noteT = window.setTimeout(() => K.save(), 300); });
  root.addEventListener('pointerup', ev => { const ne = (ev.target as HTMLElement).closest?.('.os-note') as HTMLElement; if (ne) { const n = P().desk.notes.find(z => z.id === ne.dataset.note); if (n && (Math.abs(ne.offsetWidth - n.w) > 2 || Math.abs(ne.offsetHeight - n.h) > 2)) { n.w = ne.offsetWidth; n.h = ne.offsetHeight; K.save(); } } });
  addEventListener('keyup', ev => { if (X.sw && (ev.key === 'Alt' || ev.key === 'Control' || ev.key === 'Meta')) switcherEnd(true); });
  addEventListener('blur', () => { closeContextMenu(); hideTip(); if (X.sw) switcherEnd(false); });
  addEventListener('resize', () => { closeContextMenu(); hideTip(); X.lastDesk = ''; X.wallKey = ''; });
  addEventListener('keydown', () => { X.lastInput = performance.now(); if (X.saver && !K.active()) stopSaver(); }, true);
  applyPrefs();
  if (!X.booted) { X.booted = true; bootSplash(); }
}
