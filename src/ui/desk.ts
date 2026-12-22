// @ts-nocheck
// GovCon Tycoon: desk mode (the CEO's workstation)
import * as A from '../api';
import { UI } from './hooks';
import { towerFor } from '../config/city';
import { portrait } from './people';
import { openMinigame, minigameCards } from './minigames';
import { arcadeCard, qgOff, qgName, playQG } from './quickgames';
import { FOCUSABLE } from './keynav';
import { homesView } from './homes';
import { syncPhone, phonePaneShown, phoneUnread, openPhone, phoneOverlay, closeOverlay } from './phone';
import { ctrTermsHTML } from './os-finance';
import { roleCss, catalogHTML, briefHTML, personRoleHTML, propCrewHTML, tidyCardHTML } from './roleui';
const { G, money, moneyShort, valueLabel, dateLabel, clockLabel, agency, buyer, vehicle, rel, winChance, winBreakdown, canBid, eligibleSetAside, pastPerfCount, seatsUsed, office, levelOf, titleOf,
  coverage: contractCoverage, burn, monthlyBilling: monthlyRev, creditLimit, ttm, ACHIEVEMENTS, CPARS, FUNCTIONS, FN_IDS, WORKSTREAMS, OFFICES, LEVELS, SKILL_NAMES, BACKGROUNDS,
  AGENCIES, BUYERS, VEHICLES, CERTS, BALANCE, doAction, pursue, submitProp, dropProp, setPrice, hire, fire, setAssign, setMode, leaseOffice, acquire, isBlueBird, hasCert,
  marketPay, reqRate, openReq, closeReq, offer, acceptChance, skillGuess, applyForVehicle, fitnessBonus, nextEnergyTier, baseEnergy, evalOf, evalVisible, EVAL_NAME } = A as any;
const TIERS = A.BALANCE.tiers;
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const afterAction = () => UI.afterAction();
const ACT = BALANCE.actions;
const cost = (k, extra) => `<small>${ACT[k].e} energy${A.clockKind(k) === 'instant' ? '' : ` · ${ACT[k].h}h`}${extra ? ' · ' + extra : ''}</small>`;
const day = d => dateLabel(d, { month: 'short', day: 'numeric' });

export const APPS = [
  { g: 'Company' },
  { id: 'dash', name: 'Dashboard', ic: 'M3 13h8V3H3zm0 8h8v-6H3zm10 0h8V11h-8zm0-18v6h8V3z' },
  { id: 'fin', name: 'Finance', ic: 'M4 20V10m6 10V4m6 16v-7m4 7H2' },
  { id: 'caps', name: 'Capabilities', ic: 'M12 2v6m0 0l-6 5m6-5l6 5M6 13v4m12-4v4M4 17h4v4H4zm12 0h4v4h-4zM10 2h4' },
  { g: 'Growth' },
  { id: 'pipe', name: 'Pipeline', ic: 'M3 5h18l-7 8v6l-4 2v-8z' },
  { id: 'props', name: 'Proposals', ic: 'M6 2h9l5 5v15H6zm8 1.5V8h4.5M9 12h8M9 16h8' },
  { id: 'partners', name: 'Partners', ic: 'M8 12l3 3 5-6M2 12l5-5 4 2 4-2 5 5-9 9z' },
  { id: 'rivals', name: 'Competitors', ic: 'M4 20l5-9 4 5 3-4 4 8zM7 6a2 2 0 104 0 2 2 0 00-4 0z' },
  { id: 'offices', name: 'Customers', ic: 'M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6M9 11h.01M15 11h.01' },
  { id: 'sled', name: 'State and local', ic: 'M4 21V10l8-6 8 6v11M9 21v-6h6v6M2 21h20' },
  { id: 'vehicles', name: 'Vehicles', ic: 'M4 6h16v12H4zM4 10h16M8 14h3' },
  { id: 'creds', name: 'Certifications', ic: 'M12 2l7 3v6c0 5-3 9-7 11-4-2-7-6-7-11V5zm-3 10l2 2 4-4' },
  { id: 'contracts', name: 'Contracts', ic: 'M4 4h16v16H4zM8 9h8M8 13h8M8 17h5' },
  { g: 'People' },
  { id: 'team', name: 'Team', ic: 'M9 11a4 4 0 100-8 4 4 0 000 8zm8 0a3 3 0 100-6 3 3 0 000 6zM1 21c0-4 4-7 8-7s8 3 8 7zm16 0c0-2-1-4-2.5-5.5C19 15 23 17 23 21z' },
  { id: 'org', name: 'Org chart', ic: 'M10 3h4v4h-4zM4 17h4v4H4zm12 0h4v4h-4zm-6 0h4v4h-4zM12 7v5M6 17v-3h12v3M12 12v5' },
  { id: 'hire', name: 'Hiring', ic: 'M15 12a4 4 0 100-8 4 4 0 000 8zM7 21c0-4 4-7 8-7s8 3 8 7zM5 8V5H3v3H0v2h3v3h2v-3h3V8z' },
  { id: 'office', name: 'Office', ic: 'M3 21V5l9-3 9 3v16h-7v-5h-4v5zM7 8h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2zM7 12h2v2H7zm8 0h2v2h-2z' },
  { id: 'acq', name: 'Acquisitions', ic: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z' },
  { g: 'You' },
  { id: 'me', name: 'Founder', ic: 'M12 12a5 5 0 100-10 5 5 0 000 10zm-9 10c0-5 4-8 9-8s9 3 9 8z' },
  { id: 'homes', name: 'Homes', ic: 'M3 11l9-8 9 8M5 9.5V21h5v-6h4v6h5V9.5' },
  { id: 'breaks', name: 'Breaks', ic: 'M12 2a10 10 0 100 20 10 10 0 000-20zm-1 5h2v6h-2zm0 8h2v2h-2z' },
  { id: 'ach', name: 'Achievements', ic: 'M7 2h10v3h4c0 4-2 7-5 7.5A5 5 0 0113 15v3h4v3H7v-3h4v-3a5 5 0 01-3-2.5C5 12 3 9 3 5h4z' },
  { id: 'guide', name: 'Guide', ic: 'M4 4h7a3 3 0 013 3v14a2 2 0 00-2-2H4zm16 0h-7a3 3 0 00-3 3v14a2 2 0 012-2h8z' },
  { id: 'log', name: 'Activity log', ic: 'M4 4h16v2H4zm0 5h16v2H4zm0 5h10v2H4zm0 5h16v2H4z' },
];
export let APP = 'dash';
// Away from your desk you only have your phone: a few apps, and nothing that needs the laptop.
export const PHONE_APPS = new Set(['dash', 'pipe', 'props', 'partners', 'offices', 'rivals', 'contracts', 'team', 'hire', 'fin', 'me', 'homes', 'ach', 'guide', 'log']);
const LAPTOP_ACTS = new Set(['do', 'research', 'industry', 'rfi', 'solution', 'sole', 'write', 'review', 'submit', 'price', 'chore', 'sellprop', 'lease', 'stReg', 'stCert',
  'acquire', 'acqnote', 'acqdd', 'integ', 'course', 'cred', 'amen', 'cap', 'loan', 'factor', 'applyveh', 'reqopen', 'hiredept', 'dress', 'workpol', 'deskstyle', 'tzflex', 'rebalance', 'bonusall', 'hire', 'fire', 'mg', 'cevent', 'ohours']);
export function phoneMode() { const sc = G.S && G.S.scene; return !!sc && sc !== 'apartment' && sc !== 'office'; }
const PHONE_NO = 'That needs your laptop. Head to your desk at home or at the office.';
let PIPE_ALL = false, PIPE_ST = '', TEAM_F = 'all', TEAM_P = 0, CTR_F = 'all', CTR_P = 0, LOG_F = 'all', LOG_P = 0, PIPE_STG = '';
const CTR_PAGE = 12, LOG_PAGE = 60;
/** Filter chips and a pager, shared by the long lists (Team, Contracts, Activity log). */
function chips(act: string, cur: string, items: [string, string, number][]) { return `<div class="wsum teamf" role="group">${items.map(([k, l, n]) => `<button class="${cur === k ? 'on' : ''}" data-act="${act}" data-id="${k}" aria-pressed="${cur === k}"><b>${n}</b> ${l}</button>`).join('')}</div>`; }
function pagerHTML(act: string, page: number, pages: number, total: number, size: number, noun: string) { if (pages <= 1) return ''; const a = page * size + 1, b = Math.min(total, (page + 1) * size); return `<div class="pager">${btn('Previous', act, String(page - 1), 'sm ghost', page === 0)}<span>${a}–${b} of ${total} ${noun}</span>${btn('Next', act, String(page + 1), 'sm ghost', page >= pages - 1)}</div>`; } let JUMP_FOCUS = ''; const TEAM_PAGE_SIZE = 40;
export function setApp(a) { APP = a; }
/** Open an app and flash the row whose data-id matches focus. */
export function deskJump(app: string, focus = '') { JUMP_FOCUS = focus; deskOpen(app); }
const svgIc = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

/** Badge count for a desk app, and whether it needs attention. */
export function appBadge(id: string): { n: number; hot: boolean } {
  const S = G.S; let n = 0, hot = false;
  if (id === 'pipe') { n = S.opps.filter(o => o.tracked).length; hot = S.opps.some(o => o.tracked && o.stage === 'rfp'); }
  if (id === 'props') { n = S.props.filter(p => !p.submitted).length; hot = n > 0; }
  if (id === 'hire') { n = S.reqs.reduce((a, r) => a + r.applicants.length, 0); hot = n > 0; }
  if (id === 'caps') { n = Math.max(0, A.capPoints()); hot = n > 0; }
  if (id === 'partners') { n = A.openDecisions().length; hot = n > 0; }
  if (id === 'contracts') { n = S.contracts.filter(c => contractCoverage(c).cov < 0.9).length + A.openCEvents().length; hot = n > 0; }
  if (id === 'team') { n = A.openIssues().length; hot = n > 0; }
  if (id === 'lead') { n = A.execDecisions().length; hot = n > 0; }
  return { n, hot };
}
/** The dock apps in order, as the number keys 1 to 9 open them. */
export function dockOrder() { return APPS.filter(a => a.id && !(phoneMode() && !PHONE_APPS.has(a.id))).map(a => a.id); }
export function renderDock() {
  if (phoneMode()) return;
  let k = 0;
  const html = APPS.map(a => {
    if (a.g) return `<div class="dockgrp" role="presentation">${a.g}</div>`;
    const { n, hot } = appBadge(a.id), num = ++k <= 9 ? k : 0;
    const badge = n > 99 ? '99+' : n || '', sel = APP === a.id;
    const attrs = `role="tab" aria-selected="${sel}" aria-controls="pane" tabindex="${sel ? 0 : -1}" data-act="app" data-id="${a.id}"${num ? ` aria-keyshortcuts="${num}"` : ''}`;
    const kb = num ? `<kbd class="dk" aria-hidden="true">${num}</kbd>` : '';
    if (a.id === 'acq' && ttm() < BALANCE.acquisitions.unlockTtm) return `<button class="app locked" ${attrs} title="Unlocks at $2M trailing revenue">${svgIc(a.ic)}<span>${a.name}</span>${kb}</button>`;
    return `<button class="app${sel ? ' on' : ''}" ${attrs}>${svgIc(a.ic)}<span>${a.name}</span>${badge ? `<b class="${hot ? 'hot' : ''}" aria-label="${badge} need attention">${badge}</b>` : ''}${kb}</button>`;
  }).join('');
  const pu = phoneUnread();
  const tools = `<div class="docktools" role="presentation"><button class="app jumpbtn" data-act="jump" title="Quick jump (Ctrl+K or /)" aria-keyshortcuts="Control+K /">${svgIc('M10 4a6 6 0 104.5 10l5 5 1.5-1.5-5-5A6 6 0 0010 4zm0 2a4 4 0 110 8 4 4 0 010-8z')}<span>Jump to…</span><kbd>/</kbd></button>
    <button class="app phonebtn${phoneOverlay() ? ' on' : ''}" data-act="phone" title="Your phone (H)" aria-keyshortcuts="H" aria-pressed="${phoneOverlay()}">${svgIc('M8 2h8a2 2 0 012 2v16a2 2 0 01-2 2H8a2 2 0 01-2-2V4a2 2 0 012-2zm3 17h2')}<span>Phone</span>${pu ? `<b class="hot" aria-label="${pu} unread">${pu}</b>` : '<kbd>H</kbd>'}</button></div>`;
  const dock = document.getElementById('dock');
  const full = tools + `<div class="docktabs" role="tablist" aria-orientation="vertical" aria-label="Desk apps">${html}</div>`;
  if (dock.dataset.h === full) return;
  const f = document.activeElement as HTMLElement, had = f && dock.contains(f) ? (f.dataset.id || f.dataset.act) : '';
  dock.innerHTML = full; dock.dataset.h = full;
  if (had) { const n = [...dock.querySelectorAll('button')].find(b => (b.dataset.id || b.dataset.act) === had) as HTMLElement; if (n) n.focus({ preventScroll: true }); }
}
/** Arrow keys inside the dock (a vertical tab list with a roving tab stop). */
export function dockKey(e: KeyboardEvent): boolean {
  const dock = document.getElementById('dock'), t = e.target as HTMLElement;
  if (!dock || !dock.contains(t)) return false;
  const bs = [...dock.querySelectorAll('button')] as HTMLElement[], i = bs.indexOf(t);
  let j = -1;
  if (e.key === 'ArrowDown') j = Math.min(bs.length - 1, i + 1);
  else if (e.key === 'ArrowUp') j = Math.max(0, i - 1);
  else if (e.key === 'Home') j = 0;
  else if (e.key === 'End') j = bs.length - 1;
  else if (e.key === 'ArrowRight') { focusPane(); return true; }
  else return false;
  bs[j]?.focus(); return true;
}
export function focusDock() { const d = document.getElementById('dock'); const b = (d?.querySelector('[role=tab][tabindex="0"]') || d?.querySelector('button')) as HTMLElement; b?.focus(); }
export function focusPane() {
  const el = document.getElementById('pane'); if (!el) return;
  const top = el.getBoundingClientRect().top, ok = (n: HTMLElement) => { const r = n.getBoundingClientRect(); return r.height > 0 && r.bottom > top; };
  const c = ([...el.querySelectorAll('button:not([disabled]), [role=button]')].find(ok) || [...el.querySelectorAll(FOCUSABLE)].find(ok)) as HTMLElement;
  c?.focus({ preventScroll: true });
}
let LAST_HTML = '', LAST_APP = '';
// Big companies put thousands of <option>s on a page (every row has staff/contract pickers), and parsing them
// was most of a redraw. Long selects render with only their current option and fill in when touched.
function stepper(label, val, act, field, step = 1) {
  return `<div class="stepper"><span>${label}</span><button class="btn sm ghost" data-act="${act}" data-id="${field}|${-step}" aria-label="Earlier">−</button><b>${val}</b><button class="btn sm ghost" data-act="${act}" data-id="${field}|${step}" aria-label="Later">+</button></div>`;
}
function officeHoursCard() {
  const h = A.officeHours(), L = h.end - h.start, m = A.hoursOutputMult(), mor = A.hoursMorale().reduce((a, x) => a + x[1], 0);
  return `<section class="card hourscard"><h2>Office hours</h2><p class="sub">When your staff are expected at work. Longer days get more done but wear people down.</p>
    <div class="steppers">${stepper('Start', A.fmtHour(h.start), 'ohours', 'start')}${stepper('End', A.fmtHour(h.end), 'ohours', 'end')}</div>
    <p class="hfx"><span class="${m >= 1 ? 'good' : 'bad'}">Output ${m >= 1 ? '+' : ''}${Math.round((m - 1) * 100)}%</span> <span class="${mor >= 0 ? 'good' : 'bad'}">Morale ${mor >= 0 ? '+' : ''}${mor}</span> <span>${L}-hour day</span></p>
    ${hoursNowLine()}</section>`;
}
function presDot(e) { const p = A.presenceOf(e), tz = A.tzOf(e); return `<i class="pres ${p}" title="${A.PRESENCE_TEXT[p]}${tz.d ? ` (works ${tz.name} hours)` : ''}" style="margin-right:6px"></i>`; }
/** Who is working right now, and the remote time-zone switch. */
function hoursNowLine() {
  const S = G.S, c = { online: 0, meeting: 0, away: 0, offline: 0, leave: 0 }; for (const e of S.employees) c[A.presenceOf(e)]++;
  const west = S.employees.filter(e => A.tzOf(e).d > 0).length, flex = A.tzFlex();
  return `<p class="hnow"><span><i class="pres online"></i>${c.online} online</span> <span><i class="pres meeting"></i>${c.meeting} in meetings</span> <span><i class="pres away"></i>${c.away} away</span> <span><i class="pres offline"></i>${c.offline + c.leave} offline</span></p>
    <label class="hflex"><input type="checkbox" data-act="tzflex" data-id="${flex ? 0 : 1}" ${flex ? 'checked' : ''}> Remote staff keep their own local hours${west ? ` <small>(${west} remote ${west === 1 ? 'person lives' : 'people live'} west of you; ${flex ? 'they stay online into your evening' : 'they start at dawn their time and like it less'})</small>` : ''}</label>`;
}
function scheduleCard() {
  const s = A.sched(), sl = A.plannedSleep();
  return `<section class="card hourscard"><h2>Your schedule</h2><p class="sub">When you wake up, and when you go to bed. About 8 hours fills your energy. Short nights build sleep debt that lowers your top energy until you catch up; bed after 1 AM, late coffee and stress make sleep worse.</p>
    <div class="steppers">${stepper('Wake up', A.fmtHour(s.wake), 'sched', 'wake', 0.5)}${stepper('Bedtime', A.fmtHour(s.bed), 'sched', 'bed', 0.5)}</div>
    <p class="hfx"><span class="${sl >= 7 ? 'good' : 'bad'}">${sl} hours of sleep</span> <button class="btn sm ${s.auto ? 'gold' : 'ghost'}" data-act="sched" data-id="auto|0" aria-pressed="${s.auto}">${s.auto ? 'Auto bedtime: on' : 'Auto bedtime: off'}</button></p></section>`;
}

function lazySelects(html: string, LAZY: string[]) {
  return html.replace(/<select([^>]*)>([\s\S]*?)<\/select>/g, (m, attrs, inner) => {
    const n = inner.split('<option').length - 1;
    if (n <= 6) return m;
    const sel = inner.match(/<option[^>]*\sselected[^>]*>[\s\S]*?<\/option>/) || inner.match(/<option[\s\S]*?<\/option>/);
    LAZY.push(inner);
    return `<select${attrs} data-lz="${LAZY.length - 1}">${sel ? sel[0] : ''}</select>`;
  });
}
function fillLazy(ev) {
  const t = ev.target;
  if (!t || t.tagName !== 'SELECT' || t.dataset.lz === undefined) return;
  const inner = (ev.currentTarget.__lz || [])[+t.dataset.lz]; delete t.dataset.lz;
  if (inner !== undefined) { const v = t.value; t.innerHTML = inner; if ([...t.options].some(o => o.selected && o.hasAttribute('selected'))) return; t.value = v; }
}
// Keyboard: clickable rows and tiles that are not buttons still need a tab stop and Enter/Space.
function keyable(root: HTMLElement) {
  for (const n of root.querySelectorAll('[data-act]:not(button):not(select):not(input):not(a):not([tabindex])') as any) { n.tabIndex = 0; if (!n.getAttribute('role')) n.setAttribute('role', 'button'); }
}
// A redraw replaces the pane's DOM; put keyboard focus back on the same control afterwards.
function paneFocusKey(el: HTMLElement) {
  const f = document.activeElement as HTMLElement; if (!f || !el.contains(f) || f === el) return null;
  const sel = f.id ? '#' + CSS.escape(f.id) : f.dataset.act ? `[data-act="${f.dataset.act}"]` : f.tagName.toLowerCase();
  const all = [...el.querySelectorAll(sel)] as HTMLElement[];
  const same = all.filter(n => n.dataset.id === f.dataset.id && n.textContent === f.textContent);
  return { sel, id: f.dataset.id, text: f.textContent, i: Math.max(0, same.indexOf(f)), j: all.indexOf(f) };
}
function restorePaneFocus(el: HTMLElement, k) {
  const all = [...el.querySelectorAll(k.sel)] as HTMLElement[];
  const same = all.filter(n => n.dataset.id === k.id && n.textContent === k.text);
  const n = same[k.i] || same[0] || all.find(n => n.dataset.id === k.id) || all[Math.min(k.j, all.length - 1)];
  if (n) n.focus({ preventScroll: true });
}
// The OS shell (os.ts) takes over the desk when the player is at a desk: it hosts these apps in windows.
const osOn = () => !phoneMode() && !!(UI as any).osRender;
export function renderDesk(soft = false) {
  if (osOn()) { document.getElementById('s-game')?.toggleAttribute('data-phone', false); syncPhone(); (UI as any).osRender(soft); return; }
  const el = document.getElementById('pane');
  if (soft) {
    const f = document.activeElement;
    if (f && (el.contains(f) || document.getElementById('phone')?.contains(f)) && /^(INPUT|SELECT|TEXTAREA)$/.test(f.tagName)) return;
  }
  const ph = phoneMode();
  if (ph && !PHONE_APPS.has(APP)) APP = 'dash';
  document.getElementById('s-game')?.toggleAttribute('data-phone', ph);
  renderDock();
  syncPhone();
  // On the phone, desk apps only draw when one is open inside the device.
  if (ph && !phonePaneShown()) { LAST_HTML = ''; return; }
  const html = viewHTML(APP);
  if (soft && html === LAST_HTML && APP === LAST_APP) return;
  LAST_HTML = html; LAST_APP = APP;
  paintView(el, html);
  applyJumpFocus(el);
}
/** The HTML of one desk app. Used by the dock pane, the phone and the OS windows. */
export function viewHTML(id: string) { SEND_OPTS = null; return (VIEWS[id] || VIEWS.dash)(); }
/** Put app HTML into an element: lazy selects, keyboard focus, drag and drop, portraits. */
export function paintView(el: HTMLElement, html: string) {
  const y = el.scrollTop;
  const fk = paneFocusKey(el);
  const lz: string[] = [];
  el.innerHTML = lazySelects(html, lz); (el as any).__lz = lz;
  el.scrollTop = y;
  keyable(el);
  if (fk) { restorePaneFocus(el, fk); if (!el.contains(document.activeElement) && el.id === 'pane') focusPane(); }
  if (!el.dataset.dnd) {
    el.dataset.dnd = '1';
    for (const k of ['pointerdown', 'mousedown', 'focusin', 'keydown', 'touchstart']) el.addEventListener(k, fillLazy, true);
    el.addEventListener('dragstart', ev => { const c = ev.target.closest && ev.target.closest('[data-eid]'); if (c) { ev.dataTransfer.setData('text/plain', c.dataset.eid); c.classList.add('dragging'); } });
    el.addEventListener('dragover', ev => { const z = ev.target.closest && ev.target.closest('[data-drop]'); if (z) { ev.preventDefault(); z.classList.add('over'); } });
    el.addEventListener('dragleave', ev => { const z = ev.target.closest && ev.target.closest('[data-drop]'); if (z) z.classList.remove('over'); });
    el.addEventListener('drop', ev => { const z = ev.target.closest && ev.target.closest('[data-drop]'); if (!z) return; ev.preventDefault(); const id = ev.dataTransfer.getData('text/plain'); if (id) { setAssign(id, z.dataset.drop); afterAction(); } });
  }
  const S0 = G.S; let byId = null;
  const paintCv = cv => {
    const id = cv.dataset.look, S = G.S;
    if (id.startsWith('exec:')) { const pr = A.profileOf(id.slice(5)); let x = pr.seed; portrait(cv, A.makeLook(() => (x = (x * 16807) % 2147483647) / 2147483647, { business: true })); return; }
    if (!byId) byId = new Map(S0.employees.map(e => [e.id, e]));
    const p = id === 'me' ? { look: S.player.look } : byId.get(id) || S.candidates.find(x => x.id === id) || S.reqs.flatMap(r => r.applicants).find(x => x.id === id);
    if (p) portrait(cv, p.look);
  };
  // Paint portraits as they scroll into view: big companies have hundreds of them.
  const cvs = el.querySelectorAll('canvas[data-look]');
  const po = (el as any).__po; if (po) { po.disconnect(); (el as any).__po = null; }
  if (cvs.length <= 30 || typeof IntersectionObserver === 'undefined') { cvs.forEach(paintCv); return; }
  const obs = new IntersectionObserver(es => { for (const en of es) if (en.isIntersecting) { obs.unobserve(en.target); paintCv(en.target); } }, { rootMargin: '200px' });
  (el as any).__po = obs;
  cvs.forEach(cv => obs.observe(cv));
}
/** After a quick jump, flash the row it was about. */
export function applyJumpFocus(el: HTMLElement) {
  if (!JUMP_FOCUS) return;
  const f = JUMP_FOCUS; JUMP_FOCUS = '';
  const hit = [...el.querySelectorAll('[data-id]')].find(n => (n as HTMLElement).dataset.id === f || (n as HTMLElement).dataset.id.split('|')[0] === f) as HTMLElement;
  const box = hit && (hit.closest('tr, .card, .opp, .ctr, li') as HTMLElement || hit);
  if (box) { box.scrollIntoView({ block: 'center' }); box.classList.add('jumpflash'); setTimeout(() => box.classList.remove('jumpflash'), 1600); }
}
let GUIDE_T = 'win';
const GUIDE: Record<string, { name: string, steps: [string, string][] , intro: string }> = {
  win: { name: 'How a win happens', intro: 'Most awards are decided before the RFP comes out. Each step below adds to your win chance, and every number shows up in the win breakdown when you hover a chance badge.', steps: [
    ['Forecast', 'An agency posts what it plans to buy. Open "The work" on the card to see the job and the program contact. Track it in Pipeline, research the office, and book a customer meeting; after two meetings you know their pain points. The first meeting reveals how the buy will be evaluated (LPTA, best value or HTRO).'],
    ['Sources sought (RFI)', 'Answer the RFI. It raises capture, tells the CO you exist, and can push a small business set-aside. A solution workshop written to the evaluation criteria adds +3 later.'],
    ['RFP released', 'Pursue it to open a proposal. Ask the CO questions during Q&A (+1, and it reveals the evaluation method if you missed it). Bids need a proposal team or your own hours.'],
    ['Write and review', 'You write a proposal page by page: type a page (fewer typos make a better page) or draft it quickly. Staff on the crew write pages on their own, and an editor cleans up the ones you wrote. Pink team at 30% checks compliance (+2, and big set-aside bids without one risk being thrown out unscored). Red team at 70% fixes what evaluators would mark down (+3, +4 on technical buys). Gold team at 100% is final polish (+1).'],
    ['Price', 'How much price matters depends on the evaluation. On LPTA, quality is pass or fail and the lowest acceptable price wins, so aggressive pricing pays. On HTRO (highest technically rated), price barely moves the odds; quality and key personnel decide. On best value, both count. Balanced is safe when unsure.'],
    ['Orals', 'Set-aside and full-and-open bids of $3M or more call you in the day after the due date. Play the pitch game to present yourself, or your team presents at award.'],
    ['Award', 'Win and the contract starts billing once you staff it. Lose and the debrief names the weakest line in your breakdown so you know what to fix next time.'],
    ['Deliver and recompete', 'Staff every seat. Coverage and skill drive your monthly CPARS; three bad months bring a letter of concern, a cure notice, then termination. Good CPARS earns option years and a strong position when the recompete comes. A Marginal or Unsatisfactory month can be rebutted once from the contract card. The follow-on opens about six months before the end: a rival may go after your incumbency (research names them, a solution workshop answers them), and if the award slips past the end date the agency bridges you for three months.'],
    ['Where to network', 'Contractor towers (Rosslyn, Crystal City, K Street) have lobbies: the front desk sends you up only if a tenant invited you. The Mayflower Grand runs industry conferences Tuesdays and Thursdays 9 to 4 and a networking night Wednesdays; the Wharf Pavilion hosts networking nights Tuesdays and Thursdays. Federal buildings need a visitor badge from security.'],
    ['Vehicle seats', 'A seat on a contract vehicle (GSA MAS, SeaPort, OASIS+...) lasts ten years. A year before it ends the vehicle is recompeted: bid again to keep getting task orders. Task orders you already won keep running either way.'],
  ] },
  money: { name: 'Money', intro: 'Revenue arrives 30 to 60 days after you bill, but payroll is every two weeks. Watch the daily cash card in Finance.', steps: [
    ['Line of credit', 'Negative cash draws on your line. Interest is charged monthly and the limit grows with your backlog.'],
    ['Factoring', 'Sell unpaid invoices for cash now, at a fee. Good for a payroll crunch, expensive as a habit.'],
    ['Term loans', 'SBA 7(a) is cheaper and longer; a bank loan is faster to qualify for. Both add a fixed monthly payment.'],
    ['Size standard', 'Set-asides close when your three-year average revenue passes $34M. Plan to win full-and-open and vehicle work before you graduate.'],
    ['Buying a firm', 'Acquisitions open at $2M of trailing revenue. Run diligence first: it finds overstated revenue, contracts the agency must approve, and key people about to leave, and the price drops to match. A seller note pays 70% now and the rest over a year. Then finish the four integration steps within six months, or their people never quite settle in.'],
  ] },
  people: { name: 'People', intro: 'Every person bills against a seat. Benched staff cost salary and earn nothing.', steps: [
    ['Hiring', 'Open a requisition, wait for applicants, interview, offer. Founders can onboard 5 people a month; recruiters and HR raise that cap.'],
    ['Counteroffers', 'A candidate who turns you down over pay or work mode often comes back with terms: a salary, maybe a sign-on bonus, and how they want to work. Accept or pass within three days. Your recruiter leaves these to you.'],
    ['Morale', 'Everyone works harder when morale is high and slower when it is low. Below about 55 people start looking elsewhere, and the lower it goes the more of them leave. Skilled unhappy people bring you a rival offer first: counter it or wish them well.'],
    ['Annual reviews', 'Every Dec 1, HR → Compensation opens the review cycle. Ratings run 1 to 5 on a curve from each person\'s year. Adjust any rating, set the merit budget, and approve. Ones go on a performance plan; a second one a year later means a hard conversation. Unapproved reviews go out as proposed on Jan 31.'],
    ['Delegation', 'Every pursuit and proposal has a lead. Capture managers qualify and work pursuits, proposal staff write, review and submit, recruiters fill open seats, and program managers answer customers. Leave a lead on Auto or pick one in Pipeline and Proposals. Anything you lead yourself waits for your hours.'],
    ['Growth and mentoring', 'People get better on the job: contract work, stronger teammates and the career paths program add up to a skill step every few months (Team shows the pace). Pair a junior with a stronger colleague in the same skill as their mentor: they grow much faster and both are happier, for about 4% of the mentor\'s time. Someone whose skill outgrows their level is ready for promotion: promote them in HR, or after four months they feel it. An HR team runs a promotion cycle for you.'],
    ['Office moments', 'Little events pop up as you run the company: a reply-all, a fire drill, a seatmate on a flight. Pick how to handle each one. Your staff remember what you chose and bring it up later. The Achievements app keeps a log of every moment you have handled, and every 10 different ones earns +1 reputation.'],
    ['Name tags in the office', 'Walk near people to see their name tags. Red "wants a word" means a raise ask, a rival offer or a feud is waiting on you: press E to settle it. Green "ready to move up" means they are ready for a promotion. Blue "champ" holds an office quick-game record: talk to them to challenge it. Gold is employee of the month.'],
    ['Span of control', 'The most senior person on each team leads it. A manager handles about ten people, a senior about six, anyone else about four. Bigger teams feel neglected and morale slips; a manager within span is a morale lift. Dashboard warns you when a team outgrows its lead, and the org chart offers to promote the best senior on that team into the lead.'],
    ['The lead\'s personality', 'People feel their lead. A Mentor lead lifts the whole team (+2 morale), a Team player helps a little, a Perfectionist wears on people (-1) but catches mistakes on a contract (+0.15 CPARS) and a Hothead drags everyone down (-2.5). Put your hotheads where they work alone, give their team a different lead, or coach them: three one-on-ones, a week apart, cool a hothead into a team player.'],
    ['Promotions', 'Someone whose skill passes the top of their level has outgrown it. Four months without a promotion and they feel passed over; eight and it gets worse, and that is what rivals use to poach them. Promote one at a time in HR, Workflows, or use Promote all. An HR team of three runs a monthly promotion cycle for you.'],
    ['Work anniversaries', 'Each year someone stays, the Team page shows their anniversary for a week. Thank them for a morale lift that grows with years served. Miss the week and they take a small hit. HR with the recognition program sends cards for you.'],
    ['Exit interviews', 'The Team app lists why people left. Fix the top reason first.'],
  ] },
  office: { name: 'Your office and home', intro: 'Furniture is not just decor. Press B in your home or office to build, and what you place decides what you can do there.', steps: [
    ['Desks and build-out', 'On-site staff need desks. Collaboration pieces raise output, focus pieces help deep work, and comfy things lift morale.'],
    ['SBA mentor-protege', 'A prime with a relationship of 30 or more may offer to be your mentor for two years. Bids you team with them get a joint-venture bonus (+4 win), and their mentors coach two of your people each month. Active agreements show at the top of Partners.'],
    ['Things that happen on contracts', 'Programs shows delivery calls: scope creep, defects, urgent requests, system outages on IT work, VIP visits, and customer kudos for your best people. Your PM decides in three days if you do not. Options that cost energy are hands-on and play a quick game.'],
    ['Host partners', 'With a leased office and somewhere to sit a guest, invite a prime executive over from Partners or from the furniture itself. It costs your time and energy but little cash. A conference table makes it a formal meeting (more teaming offers), a lounge or pool table relaxes everyone, a coffee bar or kitchen cuts catering, and a glass office gets them talking.'],
    ['Time with your team', 'Walk up to someone in the office to hang out, grab coffee or have lunch. It lifts their morale and your rapport, counts as time for yourself, and lands much better with a lounge, a pool table, a coffee bar or a kitchen.'],
    ['Team social', 'Once a week, gather everyone in the office at the lounge or the pool table. Morale for all, new friendships, and a little less burnout for you.'],
    ['Home gym', 'A treadmill, rower, bench or dumbbells at home let you work out without driving to the gym, on the equipment you own, for a bit less fitness. A yoga mat adds a daily stretch.'],
  ] },
  calendar: { name: 'The federal calendar', intro: 'The government buys on a fiscal year that starts October 1.', steps: [
    ['September surge', 'Offices you are warm with (relationship 15+) rush out small, quick awards to spend their budget. Watch for year-end tags.'],
    ['Continuing resolution', 'On October 1 Congress usually passes a CR, and about half of upcoming new starts slip two to six weeks.'],
    ['CO turnover', 'Contracting officers rotate. A close office can lose a third of its relationship when a new CO arrives.'],
    ['Quarterly review', 'Every three months the Dashboard closes the quarter so you can compare revenue, wins and headcount.'],
  ] },  life: { name: 'Your life outside work', intro: 'The people in your life are in the Founder app and on your phone. Close bonds ease burnout every day; a neglected partner becomes trouble at home.', steps: [
    ['Bonds fade', 'Every relationship drifts a little each day you only work. A call, a dinner, a game or a weekend away brings it back. Birthdays show up in Coming up: miss one and it costs you.'],
    ['Dating and marriage', 'Single? Ask your best friend to set you up, or meet someone at a mixer. Date, make it official, propose, and plan the wedding from the Founder app. Rings and weddings come out of your personal account.'],
    ['Family', 'Married founders can start a family. When the baby arrives you choose how long you are out: on leave you do no work and your team runs the company.'],
    ['At home', 'Your partner and kids are home in the evenings and on weekends. Walk up to them in your apartment to catch up or plan a date.'],
    ['Work policy', 'In Facilities, pick how often hybrid staff come in. More office days lift output from your build-out, and teammates who share an area work 2% faster for each teammate in the office with them (up to +10%). Looser policies lift morale and help candidates say yes.'],
  ] },
  career: { name: 'Career and challenges', intro: 'Your career level and tier show on the Dashboard career card and the bar under your name. They measure how far the company has come, not how hard you work.', steps: [
    ['Career tiers', 'Eleven tiers, from Kitchen-table startup to Beltway giant, unlock on revenue, wins, headcount and past performance. Each one pays out reputation, contacts, a cash award or permanent max energy.'],
    ['Career picks', 'From Small shop up, every tier you reach earns a pick: unlock any founder perk early, without waiting for the skill level. Picks show on the career card, and picked perks get a star in the Founder app.'],
    ['Weekly challenges', 'Every Monday brings three challenges drawn from forty kinds, matched to where you are: customer meetings and proposals, gym and family time, hiring sprees once you are big. Each pays XP.'],
    ['Sweeps and streaks', 'Clear all three in a week for a sweep: contacts, reputation and bonus XP. Sweeps in a row build a streak that multiplies challenge XP by up to 1.5x.'],
    ['Across exits', 'Sell the company and your achievements, minigame bests and driving records follow you to the next one. Achievements from earlier companies show as dashed cards with the company name.'],
  ] },
  games: { name: 'Quick games', intro: 'Everyday work you do yourself runs through a 15-second skill game. Your score turns into a result from 0.7x to 1.5x for that one action. Skipping (Esc) always gives 0.9x, and you can turn the games off in the Founder app. In your first week each game plays once a day; after that, the same task runs at par so you can learn the ropes.', steps: [
    ['SAM radar', 'Scanning SAM. Grab the gold listings as the sweep passes them. A sharp run finds more leads.'],
    ['Intel grab', 'Researching an office. Grab the useful documents as they flash up and leave the red folders alone. A sharp run builds more relationship and intel.'],
    ['Cram session', 'Online courses. Flip two cards at a time and match the pairs before time runs out. A sharp run means the course sticks: more skill XP.'],
    ['Take notes', 'Industry days. The speaker\'s words scroll past; press Space when one of your hot topics is in the box, and skip the fluff. A sharp run means better notes for capture.'],
    ['Wait for it', 'Lunches and time with partner executives. Let them talk, and jump in the moment they pause (the bubble turns green). Jump in early, or on an "um...", and you have cut them off.'],
    ['Reply fast', 'LinkedIn. Comments pop up under your post, each with a key (A S D F J K L). Press it to reply before the comment fades, and leave trolls and bots alone. A sharp run means more reach.'],
    ['Name game', 'Networking and networking nights. A few new faces say hello; remember who is who, then pick each name as they walk back up. Three waves, each bigger. A sharp run makes more contacts stick.'],
    ['Win themes', 'Solution workshops. The customer lights up their hot buttons in order; click them back. Each clean round adds one more. A sharp run builds more capture and a bigger proposal head start.'],
    ['Partner data calls and contract calls', 'Answering a partner data call yourself plays Red pen, and stepping in yourself on a contract problem plays Ticket triage. A sharp run means a stronger answer and extra goodwill.'],
    ['Keep it flowing (negotiations)', 'Countering a partner seat offer plays the same calm-conversation game. A sharp run raises the odds they agree by up to 25 points.'],
    ['Badge in', 'Visiting an agency. Pull phones, smartwatches, USB sticks and earbuds off the security belt before they reach the end. A sharp run builds more relationship.'],
    ['Read the room', 'Meetings, lunches, networking, partners and LinkedIn. Land your line while the marker is in the green zone.'],
    ['Red pen', 'Color team reviews and sources sought answers. Click the weak phrases before the page scrolls past the evaluators.'],
    ['Keep it flowing', 'Interviews and one-on-ones. Hold Space to keep rapport in the green band. Good interviews make candidates likelier to accept; good check-ins lift morale more.'],
    ['Ticket triage', 'A day on a contract seat. Close tickets most urgent first before a P1 breaches its SLA.'],
    ['Balance the books', 'Doing the books. Pick the two receipts that add up to each bank line.'],
    ['Badge rush', 'Every new hire. Sort their onboarding items fast to get them productive sooner.'],
    ['Streaks and rewards', 'Back-to-back Sharp runs build a hot streak worth up to +0.10. The first good run of each game every day earns warmup XP. Bests and streaks live on the Arcade card in the Founder app.'],
    ['Variety bonus', 'Warm up on 3 different quick games in one day for +15 XP, and on 5 for +30 XP more. Five in a day also unlocks Jack of all trades. Your daily warmup streak only breaks on a skipped weekday: weekends are free.'],
    ['Office records and featured game', 'Every game has an office record held by someone on staff. Beat it for a small team morale boost (double on Fridays, showdown day), or rematch them for free from the Arcade card (rematches earn no XP). Each day one game is featured and pays double warmup XP. Warm up every day to build a streak worth up to +7 XP a game.'],
  ] },
};
function guideLive(t: string) {
  const S = G.S;
  if (t !== 'win') return [];
  const tr = S.opps.filter(o => o.tracked), open = S.props.filter(p => !p.submitted), sub = S.props.filter(p => p.submitted);
  return [tr.filter(o => o.stage === 'forecast').length, tr.filter(o => o.stage === 'sources').length, tr.filter(o => o.stage === 'rfp').length, open.length, 0, sub.filter(p => (p as any).orals).length, sub.length, S.contracts.length];
}

// ---------- hosting, team life and the home gym ----------
function hostBtn(co, r, seen) {
  const why = A.hostBlock(co), R = A.hostReadiness(); if (!R.ok) return '';
  return btn(`Host at office ${money(R.cost)}`, 'host', co, 'sm', !!why || seen || !!G.S.busy, `title="${esc(why || `${A.HOST.e} energy, ${A.HOST.h}h. They come to your office. Relationship about +${Math.round(R.gain)}.`)}"`);
}
function spaceList(R) {
  return `<ul class="gaps">${R.have.map(k => `<li><b>${esc(R.sp[k])}</b>: ${esc(A.SPACE_INFO[k].does)}</li>`).join('')}${R.missing.map(k => `<li class="sub">${esc(A.SPACE_INFO[k].add)}</li>`).join('')}</ul>`;
}
function hostCard() {
  const R = A.hostReadiness();
  return `<section class="card"><h2>Host at your office</h2><p class="sub">${R.ok ? `Have an executive over: ${A.HOST.e} energy, ${A.HOST.h} hours, ${money(R.cost)} for ${R.sp.kitchen ? 'snacks' : 'catering'}, about +${Math.round(R.gain)} relationship before your BD skill. Cheaper than golf, but it is your afternoon. Once a week per partner, on weekdays.` : esc(R.why)}</p>${G.S.office === 'home' ? '' : spaceList(R)}</section>`;
}
function deskStyleCard() {
  if (G.S.office === 'home') return '';
  const now = A.deskStyleNow(); if (!now) return '';
  const opts = Object.entries(A.DESK_STYLES).map(([k, d]: [string, any]) => {
    const q = A.deskStyleQuote(k); if (!q) return '';
    const cost = q.now ? 'Your floor now' : q.cost > 0 ? money(q.cost) : q.cost < 0 ? `You get ${money(-q.cost)} back` : 'No cost';
    return `<button class="btn ${q.now ? 'gold' : ''}" data-act="deskstyle" data-id="${k}"><b>${d.name}</b><small>${d.text}</small><small><b>${q.after} seats</b> (now ${q.before}) · ${cost}</small></button>`;
  }).join('');
  return `<section class="card dress"><h2>Desk style</h2><p class="sub">Refit every work desk on the floor in one go. Old desks sell back at half price, and desk assignments are cleared. Fine-tune anything after in Build mode.</p><div class="dopts">${opts}</div></section>`;
}
function spacesCard() {
  const S = G.S, R = A.hostReadiness(), here = S.employees.filter(A.inOfficeNow).length, ts = A.teamSocialBlock();
  if (S.office === 'home') return `<section class="card"><h2>Having people over</h2><p class="sub">Lease an office to host partner executives, hang out with your staff and throw team socials. The furniture you place in build mode decides how well it lands.</p></section>`;
  return `<section class="card"><h2>Having people over</h2><p class="sub">${R.ok ? 'Your office can host partners (Partners app, or walk up to the furniture).' : esc(R.why)} Walk up to someone in the office to hang out, grab coffee or have lunch. Dedicated spaces make all of it land better.</p>
    ${spaceList(R)}
    <p class="sub">${here} in the office right now. Team social: ${ts ? esc(ts) : 'ready, at the lounge or the pool table.'}</p></section>`;
}
function homeGymLine() {
  const ex = A.homeGymExercises();
  if (!ex.length) return '<p class="sub">No home gym yet. A treadmill, rower, bench or dumbbells from build mode let you work out at home without the drive.</p>';
  const names = { tread: 'treadmill', row: 'rowing', squat: 'squats', bench: 'bench press', dead: 'deadlifts', curl: 'curls' };
  return `<p class="sub">Home gym: ${ex.map(x => names[x]).join(', ')}. About ${Math.round(A.HOME_GYM_MULT * 100)}% of a full gym's fitness, no drive. ${btn('Work out at home', 'homegym', '', 'sm', !!A.workoutBlock() || !!G.S.busy || G.S.scene !== 'apartment', G.S.scene !== 'apartment' ? 'title="Go home first: your equipment is in your apartment."' : '')}</p>`;
}
const kpi = (label, val, note, cls) => `<div class="fig ${cls || ''}"><span>${label}</span><strong>${val}</strong>${note ? `<small>${note}</small>` : ''}</div>`;
const tag = (t, cls, attr = '') => `<i class="tag ${cls || ''}" ${attr}>${esc(t)}</i>`;
// The delegate list is the same for every select on a page: build it once per render, best 30 people first.
let SEND_OPTS = null;
const SEND_LABEL: Record<string, string> = { visit: 'Send to visit…', lunch: 'Send to lunch…', meet: 'Send to meet…' };
function sendSel(kind, target, dis) {
  if (SEND_OPTS == null) {
    const ds = A.delegates().map(e => [e, A.fieldSkill(e)]).sort((a, b) => b[1] - a[1]).slice(0, 30);
    SEND_OPTS = ds.map(([e, f]) => `<option value="${e.id}" ${A.busyToday(e) ? 'disabled' : ''}>${esc(e.name)}, ${esc(titleOf(e))} (field ${f.toFixed(1)})${A.busyToday(e) ? ', out today' : ''}</option>`).join('');
  }
  if (!SEND_OPTS) return '';
  return `<select class="send" data-act="send" data-id="${kind}|${target}" ${dis ? 'disabled' : ''} title="Send someone in your place. Costs them the day and ${money(A.TRIP_COST[kind] ?? A.PARTNER_OUTINGS[kind.slice(2)]?.cost ?? 0)}, not your energy."><option value="">${SEND_LABEL[kind] || 'Send someone…'}</option>${SEND_OPTS}</select>`;
}
const GOAL_GO = { sam: ['Register now', 'do', 'register'], office: ['Open Customers', 'app', 'offices'], track: ['Open the pipeline', 'app', 'pipe'], bid: ['Open the pipeline', 'app', 'pipe'], win: ['See proposals', 'app', 'props'], hire: ['Open Hiring', 'app', 'hire'] };
/** Dashboard cards the player chose to hide (Customize on the Dashboard header). */
const DASH_CARDS: [string, string][] = [['career', 'Career and challenges'], ['well', 'Wellbeing'], ['plate', 'On your plate'], ['team', 'Team'], ['report', 'Weekly report'], ['soon', 'Coming up'], ['pipe', 'Pipeline band'], ['news', 'The Beltway Ledger'], ['qbr', 'Quarterly review'], ['figs', 'Key figures'], ['cols', 'Contracts and activity']];
const dashHidden = (): string[] => { try { return JSON.parse(localStorage.getItem('govcon-dash-hide') || '[]'); } catch { return []; } };
let DASH_EDIT = false;
const dc = (id: string, html: string) => dashHidden().includes(id) ? '' : html;
const btn = (label, act, id, cls, dis, extra = '') => `<button class="btn ${cls || ''}" data-act="${act}" ${id !== undefined ? `data-id="${id}"` : ''} ${dis ? 'disabled' : ''} ${extra}>${label}</button>`;
/** The work in a sentence, who runs it, and the customer's pain points once you have met them twice. */
function briefHTML(o) {
  const b = A.oppBrief(o); if (!b) return '';
  const known = (o.meets || 0) >= 2;
  return `<details class="obrief"><summary>The work</summary><p>${esc(b.sow)}</p><p class="sub">Program contact: ${esc(b.poc)}, ${esc(b.pocTitle)}</p>${known ? `<p class="sub"><b>Pain points:</b> ${b.pains.map(esc).join('; ')}.</p>` : '<p class="sub">Meet the customer twice to learn their pain points (and write to them for a better score).</p>'}</details>`;
}
function chanceCls(c) { return c >= 40 ? 'good' : c >= 15 ? 'mid' : 'bad'; }
const STAGES = { forecast: 'Forecast', sources: 'Sources sought', rfp: 'RFP open' };
function stageLine(o) {
  if (o.stage === 'forecast') return `Forecast · RFP expected ${dateLabel(o.rfpDay, { month: 'short', year: 'numeric' })}`;
  if (o.stage === 'sources') return `Sources sought · RFP around ${day(o.rfpDay)}`;
  return `RFP open · due ${day(o.due)} (${o.due - G.S.day} days)`;
}
function staffTag(o) {
  if (o.tier === 'vehicle' || !o.lcats || !o.lcats.length) return '';
  const need = o.lcats.reduce((a, l) => a + l.n, 0), can = A.fieldableFor(o.lcats.map(l => l.fn));
  return need > can + 0.01 ? tag(`Needs ${need} FTE, you can field ${Math.round(can * 10) / 10}`, 'warn', `title="If you win, you must staff it within about a month or get a cure notice. Hire first, or plan requisitions now."`) : '';
}
function oppTags(o) {
  const sa = o.sole ? '8(a) sole source' : o.setAside === 'F&O' ? 'Full and open' : o.setAside;
  const tn = o.vehicle && o.tier === 'to' ? vehicle(o.vehicle).name + ' task order' : TIERS[o.tier].name;
  return `${tag(tn)} ${o.tier !== 'vehicle' ? tag(A.CTYPES[A.oppCType(o)].short, 'ghost', `title="${esc(A.CTYPES[A.oppCType(o)].name)}: ${esc(A.CTYPES[A.oppCType(o)].billing)}"`) : ''} ${staffTag(o)} ${o.tier !== 'vehicle' && sa !== tn ? tag(sa, o.sole ? 'gold' : eligibleSetAside(o.setAside) || o.sole ? '' : 'bad') : ''} ${o.reqClear ? tag('Clearance', G.S.player.clearance === 'None' ? 'bad' : '') : ''} ${o.recompete ? tag('Recompete', 'good') : ''} ${o.tier !== 'vehicle' && evalVisible(o) ? tag(evalOf(o) === 'lpta' ? 'LPTA' : evalOf(o) === 'tech' ? 'HTRO' : 'Best value', evalOf(o) === 'lpta' ? 'warn' : '', `title="${EVAL_NAME[evalOf(o)]}"`) : o.tier !== 'vehicle' ? tag('Eval method unknown: meet them', 'ghost') : ''} ${isBlueBird(o) && o.stage === 'rfp' ? tag('Blue bird', 'bad') : ''}`;
}
// Generic explainer: any Breakdown renders as an expandable list of named parts.
function bdHTML(b, summary, total, totalLabel) {
  const fmt = p => p.kind === 'mul' ? '×' + p.value.toFixed(2) : (p.value > 0 ? '+' : '') + (Math.abs(p.value) < 10 ? p.value.toFixed(1).replace(/\.0$/, '') : Math.round(p.value));
  return `<details class="bd"><summary>${summary}</summary>${b.parts.map(p => `<div><span>${esc(p.label)}</span><b>${fmt(p)}</b></div>`).join('')}<div class="tot"><span>${totalLabel}</span><b>${total}</b></div></details>`;
}
const valOf = o => o.tier === 'vehicle' ? 'Vehicle' : valueLabel(o.value, o.months);
let FIN = 'daily', FIN_DAY = null;
const usd = v => (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ACC = A.ACCOUNT_NAMES;
function finView() {
  const S = G.S, months = S.months, last = months[months.length - 1];
  const tabs = [['daily', 'Daily cash'], ['overview', 'Overview'], ['pnl', 'Income statement'], ['contracts', 'By contract'], ['ledger', 'Transactions']];
  const head = `<header class="ph"><div><h1>Finance</h1><p>Every cent is a tagged transaction. Contract work accrues daily, goes out on the invoice runs (the 3rd and 18th), and agencies pay about 30 days after the work. Payroll is paid in arrears on the 1st and 16th; rent and insurance post on the 1st.</p></div></header>
    <div class="seg fin-tabs">${tabs.map(([k, n]) => `<button class="${FIN === k ? 'on' : ''}" data-act="fin" data-id="${k}">${n}</button>`).join('')}</div>`;
  if (FIN === 'daily') {
    const today = S.ledger.filter(t => t.d === S.day && t.cash);
    const tin = today.filter(t => t.cash > 0).reduce((a, t) => a + t.cash, 0), tout = -today.filter(t => t.cash < 0).reduce((a, t) => a + t.cash, 0);
    const days = (S.days || []).slice(-30).reverse();
    const dueSoon = (S.arq || []).filter(x => x.due <= S.day + 7).reduce((a, x) => a + x.amt, 0);
    const txRows = list => list.map(t => `<tr class="sub"><td></td><td>${esc(t.m || ACC[t.a])}</td><td class="num">${t.cash > 0 ? usd(t.cash) : ''}</td><td class="num">${t.cash < 0 ? usd(-t.cash) : ''}</td><td></td></tr>`).join('');
    return head + `<section class="figs">
      ${kpi('Cash right now', usd(S.cash), S.cash < 0 ? 'Drawing on the credit line' : 'In the bank', S.cash < 0 ? 'neg' : '')}
      ${kpi('In today', usd(tin), today.length + ' transactions so far')}
      ${kpi('Out today', usd(tout), 'Payroll goes out on the 1st and 16th')}
      ${kpi('Invoices outstanding', usd(S.ar), usd(dueSoon) + ' due in the next 7 days')}
    </section>
    ${(() => { const q = A.factorQuote(); return q.face >= 1000 ? `<section class="card factor"><div><h2>Need cash before the government pays?</h2><p class="sub">Sell your ${q.n} unpaid invoice${q.n > 1 ? 's' : ''} (${usd(q.face)}) to a factoring company and get ${usd(q.face - q.fee)} today. The fee is ${usd(q.fee)}, ${(q.fee / q.face * 100).toFixed(1)}% of face value. Cheaper than missing payroll, more expensive than your credit line.</p></div>${btn('Factor invoices for ' + usd(q.face - q.fee), 'factor', '', 'gold')}</section>` : ''; })()}
    <section class="card loans"><h2>Term loans</h2><p class="sub">Borrow for growth instead of riding the credit line. Payments come out on the first of each month.</p>
      ${A.loanList().length ? `<table class="fin"><thead><tr><th>Loan</th><th>Borrowed</th><th>Still owed</th><th>Monthly payment</th><th></th></tr></thead><tbody>${A.loanList().map(l => `<tr><td>${esc(l.name)} <small class="sub">${(l.rate * 100).toFixed(1)}%</small></td><td class="num">${usd(l.principal)}</td><td class="num">${usd(l.bal)}</td><td class="num">${usd(l.pay)}</td><td>${btn('Pay off', 'payoff', l.id, 'ghost sm', S.cash < l.bal)}</td></tr>`).join('')}</tbody></table>` : ''}
      <div class="loanoffers">${A.LOAN_TYPES.map(t => { const o = A.loanOffer(t.id); return `<div class="loanoffer"><b>${esc(t.name)}</b> <small class="sub">${(t.rate * 100).toFixed(1)}% · ${t.months / 12} years</small><p class="sub">${esc(t.text)}</p>${o.why ? `<em class="why">${esc(o.why)}</em>` : `<div class="acts">${[0.25, 0.5, 1].map(f => Math.floor(o.max * f / 5000) * 5000).filter((v, i, a) => v >= 25000 && a.indexOf(v) === i).map(v => btn('Borrow ' + moneyShort(v), 'loan', t.id + '|' + v, 'sm')).join('')}</div>`}</div>`; }).join('')}</div></section>
    <section class="card scroll"><h2>Cash by day</h2><table class="fin daily"><thead><tr><th>Day</th><th>Biggest item</th><th class="num">In</th><th class="num">Out</th><th class="num">Ending balance</th></tr></thead><tbody>
      ${days.map(d => { const tx = S.ledger.filter(t => t.d === d.d && t.cash); const big = tx.slice().sort((a, b) => Math.abs(b.cash) - Math.abs(a.cash))[0];
        const open = FIN_DAY === d.d;
        return `<tr class="dayrow ${open ? 'open' : ''}" data-act="finday" data-id="${d.d}"><td>${dateLabel(d.d, { weekday: 'short', month: 'short', day: 'numeric' })}</td><td>${big ? esc(big.m || ACC[big.a]) : 'No cash movement'}</td><td class="num good">${d.in ? usd(d.in) : ''}</td><td class="num">${d.out ? usd(d.out) : ''}</td><td class="num ${d.end < 0 ? 'bad' : ''}">${usd(d.end)}</td></tr>${open ? txRows(tx) : ''}`; }).join('') || '<tr><td colspan="5">Your first day closes when you sleep tonight.</td></tr>'}
    </tbody></table><p class="sub">Click a day to see every transaction.${S.days && S.days.length > 30 ? ' Older days roll into the monthly statements.' : ''}</p></section>`;
  }
  if (!last) return head + `<p class="empty big">Your first month closes on ${dateLabel(31, { month: 'short', day: 'numeric' })}. Financial statements start then.</p>`;
  const P = A.pnl(last), R = A.rates(last);
  const t12 = months.slice(-12).map(A.pnl);
  const sum = k => t12.reduce((a, p) => a + p[k], 0);
  const pctf = v => (v * 100).toFixed(1) + '%';
  if (FIN === 'overview') {
    const max = Math.max(1, ...t12.map(p => Math.max(p.revenue, p.revenue - p.net)));
    return head + `<section class="figs">
      ${kpi('Cash', moneyShort(S.cash), S.cash < 0 ? 'Drawing on the credit line' : 'In the bank', S.cash < 0 ? 'neg' : '')}
      ${kpi('Invoices outstanding', moneyShort(S.ar), 'Paid at next month end')}
      ${kpi('Credit line available', moneyShort(Math.max(0, creditLimit() + Math.min(0, S.cash))), 'Limit ' + moneyShort(creditLimit()) + ', grows with receivables')}
      ${kpi('Revenue, month ' + last.m, moneyShort(P.revenue), 'Trailing 12 months ' + moneyShort(sum('revenue')))}
      ${kpi('Operating income', moneyShort(P.operating), P.revenue ? pctf(P.operating / P.revenue) + ' margin' : 'No revenue yet', P.operating < 0 ? 'neg' : '')}
      ${R.direct ? kpi('Wrap rate', R.wrap.toFixed(2) + 'x', 'Fringe ' + pctf(R.fringeRate) + ', overhead ' + pctf(R.overheadRate) + ', G&A ' + pctf(R.gaRate)) : kpi('Wrap rate', '–', 'Needs billable labor on a contract to calculate')}
    </section>
    <section class="card"><h2>Revenue and total costs by month</h2><div class="bars">${t12.map((p, i) => `<div class="bar" title="Month ${months.slice(-12)[i].m}: revenue ${money(p.revenue)}, net ${money(p.net)}"><i class="rev" style="height:${p.revenue / max * 100}%"></i><i class="cost" style="height:${(p.revenue - p.net) / max * 100}%"></i><em>M${months.slice(-12)[i].m}</em></div>`).join('')}</div><p class="legend"><i class="sw rev"></i>Revenue <i class="sw cost"></i>Total costs</p></section>
    <section class="card"><h2>What the wrap rate means</h2><p class="sub">For every $1 of salary on a contract you carry ${'$'}${R.wrap.toFixed(2)} of total cost once fringe, overhead and G&A are spread over it. Corporate hires and a nicer office raise it; billable growth spreads it thinner. Phase 4 pricing will use these rates to build your bid prices.</p></section>`;
  }
  if (FIN === 'pnl') {
    const prev = months.length > 1 ? A.pnl(months[months.length - 2]) : null;
    const rows = [['Revenue', 'revenue'], ['Direct labor', 'direct'], ['Fringe benefits', 'fringe'], ['Overhead, rent, software and bench', 'overhead'], ['G&A', 'ga'], ['Bid, proposal and BD', 'bpbd'], ['Operating income (EBITDA)', 'operating'], ['Interest', 'interest'], ['Net income', 'net']];
    const neg = new Set(['direct', 'fringe', 'overhead', 'ga', 'bpbd', 'interest']);
    const cell = (v, k) => `<td class="num ${['operating', 'net'].includes(k) && v < 0 ? 'bad' : ''}">${neg.has(k) && v ? '(' + money(v) + ')' : money(v)}</td>`;
    return head + `<section class="card scroll"><table class="fin"><thead><tr><th>Line</th><th class="num">Month ${last.m}</th><th class="num">${prev ? 'Month ' + months[months.length - 2].m : 'Prior'}</th><th class="num">Last 12 months</th></tr></thead><tbody>
      ${rows.map(([n, k]) => `<tr class="${['operating', 'net', 'revenue'].includes(k) ? 'strong' : ''}"><td>${n}</td>${cell(P[k], k)}${cell(prev ? prev[k] : 0, k)}${cell(sum(k), k)}</tr>`).join('')}
      <tr><td>Operating margin</td><td class="num">${P.revenue ? pctf(P.operating / P.revenue) : '–'}</td><td class="num">${prev && prev.revenue ? pctf(prev.operating / prev.revenue) : '–'}</td><td class="num">${sum('revenue') ? pctf(sum('operating') / sum('revenue')) : '–'}</td></tr>
    </tbody></table></section>`;
  }
  if (FIN === 'contracts') {
    const agg = {};
    months.slice(-12).forEach(m => Object.entries(m.byContract).forEach(([id, v]) => { const a = (agg[id] ||= { title: v.title, rev: 0, cost: 0, lastRev: 0, lastCost: 0 }); a.rev += v.rev; a.cost += v.cost; if (m === last) { a.lastRev = v.rev; a.lastCost = v.cost; } if (v.rev) a.title = v.title; }));
    const list = Object.values(agg).sort((a, b) => b.rev - a.rev);
    return head + `<section class="card scroll"><p class="sub">Direct cost is the salary and fringe of the people you assigned. Overhead and G&A are not spread here yet.</p><table class="fin"><thead><tr><th>Contract</th><th class="num">Revenue, month ${last.m}</th><th class="num">Direct cost</th><th class="num">Revenue, 12 months</th><th class="num">Direct margin</th></tr></thead><tbody>
      ${list.map(a => `<tr><td>${esc(a.title)}</td><td class="num">${money(a.lastRev)}</td><td class="num">${money(a.lastCost)}</td><td class="num">${money(a.rev)}</td><td class="num ${a.rev - a.cost < 0 ? 'bad' : ''}">${a.rev ? pctf((a.rev - a.cost) / a.rev) : '–'}</td></tr>`).join('') || '<tr><td colspan="5">No contract activity yet.</td></tr>'}
    </tbody></table></section>`;
  }
  const tx = S.ledger.slice(-80).reverse();
  const sw = S.ledger.filter(t => t.a === 'software' && t.d > S.day - 31), swT = -sw.reduce((a, t) => a + t.cash, 0);
  return head + `${swT ? `<section class="card"><h2>Software and subscriptions</h2><p class="sub">${usd(swT)} in the last 30 days across ${A.ownedApps().length} installed tool${A.ownedApps().length === 1 ? '' : 's'}; ${usd(A.softwareMonthly())} bills on the 1st. <button class="btn ghost sm" data-os="open" data-v="depot">Manage in Depot</button></p><table class="fin"><tbody>${sw.slice(-14).reverse().map(t => `<tr><td>${dateLabel(t.d, { month: 'short', day: 'numeric' })}</td><td>${esc(t.m || '')}</td><td class="num">${usd(t.cash)}</td></tr>`).join('')}</tbody></table></section>` : ''}<section class="card scroll"><table class="fin"><thead><tr><th>Date</th><th>Account</th><th>Description</th><th class="num">Income statement</th><th class="num">Cash</th></tr></thead><tbody>
    ${tx.map(t => `<tr><td>${dateLabel(t.d, { month: 'short', day: 'numeric' })}</td><td>${ACC[t.a]}</td><td>${esc(t.m || '')}</td><td class="num">${t.pl ? usd(t.pl) : ''}</td><td class="num">${t.cash ? usd(t.cash) : ''}</td></tr>`).join('')}
  </tbody></table></section>`;
}

let PIPE = 'tracked', HIRE_FORM = null, HIRE_DEPT = '';
let PIPE_VIEW = (() => { try { return localStorage.getItem('govcon-pipeview') || 'table'; } catch { return 'board'; } })();
function pipeToggle() { return `<div class="pvt" role="group" aria-label="Pipeline view"><button class="${PIPE_VIEW === 'board' ? 'on' : ''}" data-act="pipeview" data-id="board">Board</button><button class="${PIPE_VIEW === 'table' ? 'on' : ''}" data-act="pipeview" data-id="table">Table</button></div>`; }
// Table view of every live pursuit, like a capture management report.
function pipelineTable() {
  const S = G.S, saOf = o => o.sole ? '8(a) sole source' : o.setAside === 'F&O' ? 'Full and open' : o.setAside;
  const rows = [
    ...S.opps.filter(o => o.tracked && !S.props.some(p => p.opp.id === o.id)).map(o => ({ o, p: null, stage: o.stage === 'forecast' ? 'Forecast' : o.stage === 'sources' ? 'Sources sought' : 'RFP open', next: o.stage === 'rfp' ? ['Proposal due', o.due] : ['RFP release', o.rfpDay] })),
    ...S.props.map(p => ({ o: p.opp, p, stage: p.submitted ? 'Submitted' : 'Writing', next: p.submitted ? ((p as any).orals && !(p as any).orals.done && S.day <= (p as any).orals.day ? ['Orals', (p as any).orals.day] : ['Award', p.awardDay]) : ['Proposal due', p.opp.due] })),
  ].sort((a, b) => (a.next[1] as number) - (b.next[1] as number));
  if (!rows.length) return '';
  const order = ['Forecast', 'Sources sought', 'RFP open', 'Writing', 'Submitted'];
  const valOfRow = r => r.o.tier === 'vehicle' ? 0 : r.o.value;
  const funnel = `<div class="pfun" role="group" aria-label="Filter by stage">${order.map(st => { const rs = rows.filter(r => r.stage === st), on = PIPE_STG === st;
    return `<button class="pf s-${st.split(' ')[0].toLowerCase()}${on ? ' on' : ''}" data-act="pipestg" data-id="${on ? '' : st}" aria-pressed="${on}" ${rs.length || on ? '' : 'disabled'}><span>${st}</span><b>${rs.length}</b><small>${rs.length ? moneyShort(rs.reduce((a, r) => a + valOfRow(r), 0)) : '–'}</small></button>`; }).join('')}</div>`;
  const all = rows.length, inStage = PIPE_STG ? rows.filter(r => r.stage === PIPE_STG) : rows, PT_MAX = 12, shownRows = PIPE_ALL ? inStage : inStage.slice(0, PT_MAX);
  const tot = rows.reduce((a, r) => a + (r.o.tier === 'vehicle' ? 0 : r.o.value), 0);
  const wtd = rows.reduce((a, r) => { const ch = r.p ? (r.p.submitted ? r.p.chance : winChance(r.o, r.p)) : winChance(r.o, null); return a + (r.o.tier === 'vehicle' ? 0 : r.o.value * (ch || 0) / 100); }, 0);
  return `<section class="card ptab"><header class="soonh"><h2>Pipeline</h2><p class="sub">${all} pursuits · ${moneyShort(tot)} total · ${moneyShort(wtd)} weighted by Pwin</p>${pipeToggle()}</header>
    ${funnel}${PIPE_STG ? `<p class="sub pfnote">Showing ${shownRows.length} in ${PIPE_STG}. <button class="linkbtn" data-act="pipestg" data-id="">Show all stages</button></p>` : ''}
    <div class="soonw"><table class="fin soont ptable"><thead><tr><th>Opportunity / buyer</th><th class="num">Value</th><th class="sa">Set-aside</th><th class="vp">Vehicle / prime</th><th class="st">Stage</th><th class="ld">Lead</th><th>Next milestone</th><th class="num cp">Capture</th><th class="num">Pwin</th></tr></thead><tbody>
    ${shownRows.map(({ o, p, stage, next }) => { const ch = p ? (p.submitted ? p.chance : winChance(o, p)) : winChance(o, null); const d = next[1] as number;
      return `<tr data-act="app" data-id="${p ? 'props' : 'pipe'}" class="${d - S.day <= 3 && stage !== 'Submitted' && stage !== 'Forecast' ? 'hot' : ''}"><td class="sopp"><span>${esc(o.title)}</span><small>${esc(buyer(o.office)?.name || '')}</small></td>
      <td class="num v">${o.tier === 'vehicle' ? 'IDIQ' : moneyShort(o.value)}</td><td class="sa">${esc(saOf(o) || '–')}</td><td class="vp">${o.vehicle ? esc(vehicle(o.vehicle).name) : o.prime ? 'Sub to ' + esc(o.prime) : o.team ? 'Teamed: ' + esc(o.team) : 'Prime'}</td>
      <td class="st"><i class="sstage s-${stage.split(' ')[0].toLowerCase()}">${stage}</i></td><td class="ld">${o.tier === 'vehicle' ? '–' : esc(p ? A.leadLabel(p, 'prop') : A.leadLabel(o, 'cap')).replace(/^No lead: .*/, 'No lead')}</td><td class="dt">${esc(next[0] as string)}<small>${d === S.day ? 'today' : d < S.day ? 'passed' : dateLabel(d, { month: 'short', day: 'numeric' }) + ' · ' + (d - S.day) + 'd'}</small></td>
      <td class="num cp"><span class="mbar" style="--v:${Math.round(p ? p.progress : o.capture)}%"></span>${p ? Math.round(p.progress) + '% written' : Math.round(o.capture) + '%'}</td><td class="num pw">${ch != null ? `<span class="${chanceCls(ch)}">${ch}%</span>` : '–'}</td></tr>`; }).join('')}
    </tbody></table></div>${inStage.length > PT_MAX ? `<p class="sub">${PIPE_ALL ? `Showing all ${inStage.length}.` : `Showing the next ${PT_MAX} by date of ${inStage.length}.`} ${btn(PIPE_ALL ? 'Show fewer' : `Show all ${inStage.length}`, 'pipeall', '', 'sm ghost')}</p>` : ''}</section>`;
}
function pipelineBand() {
  const S = G.S;
  if (PIPE_VIEW === 'table') { const t = pipelineTable(); if (t) return t; }
  const cols = [
    { k: 'forecast', name: 'Forecast', c: 'color-mix(in srgb,var(--teal) 45%,transparent)', items: S.opps.filter(o => o.tracked && o.stage === 'forecast') },
    { k: 'sources', name: 'Sources sought', c: 'color-mix(in srgb,var(--teal) 70%,transparent)', items: S.opps.filter(o => o.tracked && o.stage === 'sources') },
    { k: 'rfp', name: 'RFP open', c: 'var(--teal)', items: S.opps.filter(o => o.tracked && o.stage === 'rfp') },
    { k: 'writing', name: 'Writing', c: 'var(--gold)', items: S.props.filter(p => !p.submitted).map(p => ({ ...p.opp, _p: p })) },
    { k: 'sub', name: 'Submitted', c: 'var(--blue)', items: S.props.filter(p => p.submitted).map(p => ({ ...p.opp, _p: p })) },
  ];
  return `<div class="pipehd">${pipeToggle()}</div><section class="pipe" aria-label="Capture pipeline">${cols.map(col => {
    const total = col.items.reduce((a, o) => a + (o.tier === 'vehicle' ? 0 : o.value * Math.min(5, o.months / 12 || 1)), 0);
    const show = col.items.slice(0, 4);
    return `<div class="stg" style="--c:${col.c}"><header><h3>${col.name}</h3><span>${col.items.length}</span></header>
      <div class="val">${total ? moneyShort(total) : '–'}<small>${total ? 'total value' : ''}</small></div>
      ${show.map(o => {
        const p = o._p, ch = p ? (p.submitted ? p.chance : winChance(o, p)) : winChance(o, null);
        const meta = col.k === 'writing' ? `${Math.round(p.progress)}% · due ${day(o.due)}` : col.k === 'sub' ? `award ~${day(p.awardDay)}` : col.k === 'rfp' ? `due ${day(o.due)}` : `RFP ${day(o.rfpDay)}`;
        return `<button class="pc" data-act="app" data-id="${p ? 'props' : 'pipe'}"><b>${esc(o.title)}</b><small><span>${esc(buyer(o.office).short)} · ${meta}</span><span class="${chanceCls(ch)}">${ch}%</span></small>${p ? '' : `<div class="cap"><i style="width:${o.capture}%"></i></div>`}</button>`;
      }).join('') || `<p class="empty" style="font-size:12.5px">${col.k === 'forecast' ? 'Research buying offices to find forecasts.' : col.k === 'rfp' ? 'Worked pursuits land here when the RFP drops.' : 'Nothing here yet.'}</p>`}
      ${col.items.length > 4 ? `<button class="more" data-act="app" data-id="${col.k === 'writing' || col.k === 'sub' ? 'props' : 'pipe'}">+${col.items.length - 4} more</button>` : ''}</div>`;
  }).join('')}</section>`;
}
// Two weeks ahead, laid out like a capture pipeline report: every dated milestone with the
// opportunity's buyer, value, set-aside, stage and win probability.
type Mile = { d: number; k: string; title: string; office?: string; value?: number; sa?: string; stage: string; pwin?: number | null; app: string; hot?: boolean };
export function comingUpEvents(): Mile[] {
  const S = G.S, until = S.day + 14, ev: Mile[] = [];
  const saOf = o => o.sole ? '8(a) sole source' : o.setAside === 'F&O' ? 'Full and open' : o.setAside;
  const tcv = o => o.tier === 'vehicle' ? 0 : o.value;
  for (const o of S.opps) if (o.tracked) {
    const p = S.props.find(x => x.opp.id === o.id);
    const base = { title: o.title, office: o.office, value: tcv(o), sa: saOf(o) };
    if (o.stage !== 'rfp' && o.rfpDay >= S.day && o.rfpDay <= until) ev.push({ ...base, d: o.rfpDay, k: 'RFP release', stage: o.stage === 'forecast' ? 'Forecast' : 'Sources sought', pwin: winChance(o, null), app: 'pipe' });
    if (o.stage === 'rfp' && o.due >= S.day && o.due <= until && (!p || !p.submitted)) ev.push({ ...base, d: o.due, k: p ? `Proposal due · ${Math.round(p.progress)}% written` : 'Proposal due · not started', stage: p ? 'Writing' : 'RFP open', pwin: winChance(o, p || null), app: p ? 'props' : 'pipe', hot: !p || p.progress < 100 && o.due - S.day <= 3 });
  }
  for (const p of S.props) if (p.submitted) {
    const o = p.opp, base = { title: o.title, office: o.office, value: tcv(o), sa: saOf(o), stage: 'Submitted', pwin: p.chance ?? null, app: 'props' };
    const or = (p as any).orals; if (or && !or.done && or.day >= S.day && or.day <= until) ev.push({ ...base, d: or.day, k: 'Oral presentation', hot: true });
    if (p.awardDay >= S.day && p.awardDay <= until) ev.push({ ...base, d: p.awardDay, k: 'Award decision' });
  }
  const close = S.day + (30 - ((S.day - 1) % 30));
  if (close <= until) {
    ev.push({ d: close, k: 'Month close', title: 'Statements, collections and loan payments', stage: 'Finance', app: 'fin' });
    for (const c of S.contracts) if (!c.terminated) {
      const left = c.months - c.monthsDone, base = { title: c.title, office: c.office || c.agency, value: c.annual * c.months / 12, sa: c.setAside === 'F&O' ? 'Full and open' : c.setAside, stage: 'Active contract', pwin: null, app: 'contracts' };
      if (left <= 1) ev.push({ ...base, d: close, k: 'Period of performance ends', hot: true });
      else if ((c.monthsDone + 1) % 12 === 0) ev.push({ ...base, d: close, k: 'Option year exercise' });
    }
  }
  for (const w of A.annivSoon(14)) ev.push({ d: S.day + w.in, k: `Work anniversary · ${w.yrs} year${w.yrs > 1 ? 's' : ''}`, title: w.in ? w.e.name : `${w.e.name}: thank them this week`, stage: 'People', app: 'team', hot: w.in === 0 });
  for (const b of A.birthdaysSoon(14)) ev.push({ d: S.day + b.in, k: 'Birthday', title: b.p.rel === 'mom' || b.p.rel === 'dad' ? `${b.p.name}'s birthday` : `${b.p.name.split(' ')[0]}'s birthday`, stage: 'Personal', app: 'me', hot: b.in === 0 });
  { const P = (S as any).hparty; if (P && !P.done && P.day >= S.day && P.day <= until) ev.push({ d: P.day, k: 'Holiday party · 6 PM', title: 'Hotel ballroom. Go and give the toast.', stage: 'People', app: 'team', hot: P.day === S.day }); }
  ev.sort((a, b) => a.d - b.d || (b.value || 0) - (a.value || 0));
  return ev;
}
function comingUp() {
  const S = G.S, ev = comingUpEvents();
  if (ev.length <= 1) return '';
  const when = d => d === S.day ? 'Today' : d === S.day + 1 ? 'Tomorrow' : dateLabel(d, { weekday: 'short', month: 'short', day: 'numeric' });
  const total = ev.reduce((a, e) => a + (e.stage !== 'Active contract' && e.stage !== 'Finance' ? e.value || 0 : 0), 0);
  const rows = ev.slice(0, 10).map(e => `<tr data-act="app" data-id="${e.app}" class="${e.hot ? 'hot' : ''}">
      <td class="dt">${when(e.d)}<small>${e.d === S.day ? '' : `in ${e.d - S.day}d`}</small></td>
      <td class="ms"><b>${esc(e.k)}</b></td>
      <td class="sopp"><span>${esc(e.title)}</span>${e.office ? `<small>${esc(buyer(e.office)?.name || '')}</small>` : ''}</td>
      <td class="num v">${e.value ? moneyShort(e.value) : '–'}</td>
      <td class="sa">${e.sa ? esc(e.sa) : '–'}</td>
      <td class="st"><i class="sstage s-${e.stage.split(' ')[0].toLowerCase()}">${esc(e.stage)}</i></td>
      <td class="num pw">${e.pwin != null ? `<span class="${chanceCls(e.pwin)}">${e.pwin}%</span>` : '–'}</td></tr>`).join('');
  return `<section class="card soon"><header class="soonh"><h2>Coming up</h2><p class="sub">Next 14 days · ${ev.length} milestone${ev.length > 1 ? 's' : ''}${total ? ` · ${moneyShort(total)} in pursuits` : ''}</p></header>
    <div class="soonw"><table class="fin soont cu"><thead><tr><th>Date</th><th>Milestone</th><th>Opportunity / buyer</th><th class="num">Value</th><th class="sa">Set-aside</th><th class="st">Stage</th><th class="num">Pwin</th></tr></thead><tbody>${rows}</tbody></table></div>
    ${ev.length > 10 ? `<p class="sub">And ${ev.length - 10} more. Open the Pipeline for everything.</p>` : ''}</section>`;
}
function todayStrip() {
  const S = G.S;
  const tips = [];
  if (!S.registered) tips.push(['Register in SAM', 'do', 'register']);
  const rfp = S.opps.filter(o => o.tracked && o.stage === 'rfp' && !canBid(o)).sort((a, b) => winChance(b, null) - winChance(a, null))[0];
  if (rfp) tips.push([`Bid on ${rfp.title}`, 'pursue', rfp.id]);
  const writing = S.props.filter(p => !p.submitted).sort((a, b) => a.opp.due - b.opp.due)[0];
  if (writing) tips.push([writing.progress >= 100 ? `Submit ${writing.opp.title}` : `Write ${writing.opp.title}`, writing.progress >= 100 ? 'submit' : 'write', writing.id]);
  const meet = S.opps.find(o => o.tracked && o.stage !== 'rfp' && rel(o.office) >= BALANCE.capture.meetMinRel && (!o.lastMeet || S.day - o.lastMeet >= BALANCE.capture.meetCooldown));
  if (meet) tips.push([`Meet ${buyer(meet.office).short}`, 'meet', meet.id]);
  const msg = S.busy ? `<b>${esc(S.busy.label)}</b> until ${clockLabel(S.busy.until)}.` : `<b>${Math.round(S.energy)} energy</b> and <b>${Math.max(0, Math.floor(24 - S.hour))} hours</b> before midnight.`;
  const qd = (S as any).qgDay || {}, warm = qgOff() ? 0 : A.QG_IDS.filter(g => qd[g] !== S.day).length;
  const wm = warm > 0 && !S.busy ? ` <small style="color:rgba(255,255,255,.72);margin-left:6px" title="The first good run of each quick game today earns bonus XP">${warm} quick-game warmup${warm > 1 ? 's' : ''} left today${qd[A.qgFeatured()] !== S.day ? `, ${esc(qgName(A.qgFeatured()))} pays double` : ''}${A.qgFriday() ? ', Friday showdown on office records' : ''}${A.qgDayStreak() >= 2 ? `, ${A.qgDayStreak()}-day streak${(G.S as any).qgDayStreak?.last !== S.day ? ' (warm up to keep it)' : ''}` : ''}</small>` : '';
  return `<div class="today"><p>${msg}${wm}</p>${tips.slice(0, 3).map(([l, a, id], i) => btn(esc(l), a, id, i === 0 ? 'gold sm' : 'sm', !!S.busy)).join('')}</div>`;
}
const VIEWS = {
  fin: finView,
  breaks() {
    const b = A.activeBuffs();
    return `<header class="ph"><div><h1>Breaks</h1><p>Short games that sharpen you. Each run builds permanent mastery, and a great run gives a buff for a day or two. The first three plays each day earn full mastery.</p></div></header>
      ${b.length ? `<section class="buffs">${b.map(x => `<span class="buff on"><b>${esc(x.label)}</b> ${esc(x.text)} · until ${day(x.until)}</span>`).join('')}</section>` : ''}
      ${minigameCards()}`;
  },
  dash() {
    const S = G.S;
    const hist = S.months.slice(-12).map(m => { const p = A.pnl(m); return { m: m.m, rev: p.revenue, cost: p.revenue - p.net }; });
    const max = Math.max(1, ...hist.map(m => Math.max(m.rev, m.cost)));
    const chart = hist.length ? `<div class="bars">${hist.map(m => `<div class="bar" title="Month ${m.m}: revenue ${money(m.rev)}, costs ${money(m.cost)}"><i class="rev" style="height:${m.rev / max * 100}%"></i><i class="cost" style="height:${m.cost / max * 100}%"></i><em>M${m.m}</em></div>`).join('')}</div><p class="legend"><i class="sw rev"></i>Revenue <i class="sw cost"></i>Costs</p>` : `<p class="empty">Your first month closes on ${day(31)}. Revenue and costs will chart here.</p>`;
    const runway = burn() > monthlyRev() ? Math.max(0, S.cash / (burn() - monthlyRev())) : null;
    const backlog = S.contracts.reduce((a, c) => a + c.annual / 12 * (c.months - c.monthsDone), 0);
    const wr = S.stats.bids ? Math.round(S.stats.wins / Math.max(1, S.stats.wins + S.stats.losses) * 100) : null;
    const fig = (l, v, n, cls) => `<div class="fig ${cls || ''}"><span>${l}</span><strong>${v}</strong><small>${n}</small></div>`;
    const held = Object.entries(S.vehicles).filter(([, v]) => v.status === 'held').map(([k]) => vehicle(k).name);
    return `
      <header class="ph"><div><h1>${esc(S.player.company)}</h1><p>${dateLabel(S.day)} · ${office().name} · ${A.isSmall() ? S.player.certs.filter(c => hasCert(c)).join(', ') : 'Other than small business'}${held.length ? ' · holds ' + held.join(', ') : ' · open market only'}</p></div>
        <div class="ph-act">${btn(DASH_EDIT ? 'Done' : 'Customize', 'dashedit', undefined, 'ghost')} ${btn('Scan SAM ' + cost('scan'), 'do', 'scan')} ${btn('Open the pipeline', 'app', 'pipe', 'pri')}</div></header>
      ${DASH_EDIT ? `<section class="card dashcust"><h2>Show on the Dashboard</h2><p class="sub">Hidden cards stay one click away in their apps.</p><div class="dashcust-l">${DASH_CARDS.map(([k, l]) => btn(`${dashHidden().includes(k) ? '○' : '●'} ${l}`, 'dashhide', k, dashHidden().includes(k) ? 'ghost sm' : 'sm')).join('')}</div></section>` : ''}
      ${todayStrip()}
      ${dc('career', careerCard())}
      ${(() => { const q = A.quirkView(); return q ? `<section class="card quirkc"><div><h2>${esc(q.title)}</h2><p class="sub">Something came up at the office. Decide by tomorrow or it sorts itself out.</p></div>${btn('See what happened', 'quirk', '', 'sm pri')}</section>` : ''; })()}
      ${dc('well', wellCard())}
      ${(UI as any).hrCard?.('dash') || ''}
      ${dc('plate', plateCard())}
      ${dc('team', teamCard())}
      ${dc('report', reportCard(false))}
      ${(() => { const a = A.attention(); return a.length ? `<section class="card attn"><h2>Needs your attention</h2><ul>${a.slice(0, 5).map(x => `<li class="${x.kind}"><span>${esc(x.text)}</span>${btn('Open', 'app', x.app, 'sm ghost')}</li>`).join('')}</ul></section>` : ''; })()}
      ${(() => { const left = A.goalsLeft(); if (!left.length || S.day > 400 || (S as any).story) return ''; const g = left[0];
        return `<section class="card goals"><div><h2>Getting started: ${A.goalsDone()} of ${A.GOALS.length}</h2><p><b>Next: ${esc(g.name)}.</b> ${esc(g.how)}</p>${GOAL_GO[g.id] ? `<p>${btn(GOAL_GO[g.id][0], GOAL_GO[g.id][1], GOAL_GO[g.id][2], 'sm pri')}</p>` : ''}</div><ol>${A.GOALS.map(x => `<li class="${left.includes(x) ? '' : 'ok'}${x === g ? ' now' : ''}">${esc(x.name)}</li>`).join('')}</ol></section>`; })()}
      ${dc('soon', comingUp())}
      ${dc('pipe', pipelineBand())}
      ${dc('news', newsCard())}
      ${dc('qbr', quarterCard())}
      ${dashHidden().includes('figs') ? '' : `<section class="figs">
        ${fig('Cash', moneyShort(S.cash), S.cash < 0 ? `Credit line ${moneyShort(-S.cash)} of ${moneyShort(creditLimit())}` : runway === null ? 'Cash positive' : `${runway.toFixed(1)} months runway`, S.cash < 0 ? 'neg' : '')}
        ${fig('Backlog', moneyShort(backlog), `${S.contracts.length} active contract${S.contracts.length === 1 ? '' : 's'}`)}
        ${fig('Revenue, 12 months', moneyShort(ttm()), A.isSmall() ? `${moneyShort(monthlyRev())} now, ${Math.round(A.sizeReceipts() / A.BALANCE.size.standard * 100)}% of SB cap` : `${moneyShort(monthlyRev())} now, other than small`)}
        ${fig('Win rate', wr === null ? '–' : wr + '%', `${S.stats.wins} won, ${S.stats.losses} lost`)}
        ${fig('Reputation', Math.round(S.rep), `${pastPerfCount()} past performance`)}
        ${fig('People', S.employees.length + 1, `${moneyShort(burn())} monthly burn`)}
      </section>`}
      ${dashHidden().includes('cols') ? '' : `<div class="cols">
        <section class="card"><header class="soonh"><h2>Contracts</h2>${S.contracts.length ? `<p class="sub">${S.contracts.length} active · ${moneyShort(S.contracts.reduce((a, c) => a + c.annual, 0))}/yr</p>` : ''}</header>${S.contracts.length ? (() => { const DASH_CTR = 8, cs = S.contracts.map(c => ({ c, k: contractCoverage(c) })).sort((a, b) => a.k.cov - b.k.cov || (a.c.months - a.c.monthsDone) - (b.c.months - b.c.monthsDone)).slice(0, DASH_CTR);
          return `<div class="soonw"><table class="fin soont dctr"><thead><tr><th>Contract / buyer</th><th class="num">Annual</th><th class="num">Left</th><th class="num">Staffed</th></tr></thead><tbody>${cs.map(({ c, k }) => `<tr data-act="app" data-id="contracts" class="${k.cov < 0.5 ? 'hot' : ''}"><td class="sopp"><span>${esc(c.title)}</span><small>${esc(buyer(c.office || c.agency).short)}</small></td><td class="num">${moneyShort(c.annual)}</td><td class="num">${c.months - c.monthsDone} mo</td><td class="num"><span class="pill ${k.cov >= 0.9 ? 'good' : k.cov >= 0.5 ? 'mid' : 'bad'}">${Math.round(k.cov * 100)}%</span></td></tr>`).join('')}</tbody></table></div>${S.contracts.length > DASH_CTR ? `<p class="sub">Least staffed first. ${btn(`See all ${S.contracts.length} contracts`, 'app', 'contracts', 'sm ghost')}</p>` : ''}`; })() : `<p class="empty">No contracts yet. Cold bids almost never win: pick a buying office in Customers, research its forecast, and work capture before the RFP drops.</p>`}
          <h2 class="mt">Revenue and costs</h2>${chart}</section>
        <section class="card"><h2>Recent activity</h2>${S.log.length ? S.log.slice(0, 9).map(logRow).join('') : '<p class="empty">Nothing yet. Wins, hires and payments show up here.</p>'}${S.log.length > 9 ? `<p class="sub">${btn('Open the activity log', 'app', 'log', 'sm ghost')}</p>` : ''}</section>
      </div>`}`;
  },
  pipe() {
    const S = G.S;
    const tracked = S.opps.filter(o => o.tracked), leads = S.opps.filter(o => !o.tracked);
    const base = PIPE === 'tracked' ? tracked : leads, stN = k => base.filter(o => o.stage === k).length;
    if (PIPE_ST && !stN(PIPE_ST)) PIPE_ST = '';
    const list = base.filter(o => !PIPE_ST || o.stage === PIPE_ST).sort((a, b) => (a.stage === 'rfp' ? a.due : a.rfpDay) - (b.stage === 'rfp' ? b.due : b.rfpDay));
    const stChips = base.length > 6 ? chips('pipest', PIPE_ST, [['', 'All stages', base.length], ...([['forecast', 'Forecast'], ['sources', 'Sources sought'], ['rfp', 'RFP open']] as [string, string][]).filter(([k]) => stN(k)).map(([k, l]) => [k, l, stN(k)] as [string, string, number])]) : '';
    const C = BALANCE.capture;
    return `<header class="ph"><div><h1>Pipeline</h1><p>Win chance comes from capture work done before the RFP: meetings with the program office, answering the sources sought, solutioning. A bid you first see when the RFP drops is a blue bird and almost never wins.</p></div>
      <div class="ph-act">${btn('Scan SAM ' + cost('scan'), 'do', 'scan')} ${btn('Research offices', 'app', 'offices', 'pri')}</div></header>
      ${(() => { const inv = (S.invites || []).filter(i => i.until >= S.day); return inv.length ? `<section class="card invites"><h2>Teaming invitations</h2>${inv.map(i => `<div class="invrow"><span><b>${esc(i.co)}</b> invited you in, until ${day(i.until)}.${(() => { const t = towerFor(i.co); return t ? ` Their office is in <b>${esc(t.name)}</b>.` : ''; })()}</span><span class="invacts">${(() => { const t = towerFor(i.co); return t ? `<button class="btn sm" data-act="gpsto" data-id="${t.id}">Drive there</button><i>or</i>` : ''; })()}${sendSel('teaming', i.co)}</span></div>`).join('')}</section>` : ''; })()}
      ${(() => { const r = A.bidRules(), team = A.wsCount('prop') > 0; return `<section class="card rules"><div><h2>Bid rules</h2><p class="sub">${team ? `Your proposal team starts bids on its own: the best RFPs that clear your bar and can be written in time, priced to the evaluation method. Right now they will run up to ${A.bidLimit()} at once.` : 'Put someone on the Proposals team and they will start bids on their own. Capture managers on Capture and BD qualify and work pursuits for you.'}</p></div>
        <div class="rulectl"><label><input type="checkbox" data-act="rule" data-id="on" ${r.on ? 'checked' : ''} ${team ? '' : 'disabled'}> Auto-bid</label>
        <label>Minimum win chance <select data-act="rule" data-id="minChance">${[10, 15, 25, 35, 50].map(v => `<option value="${v}" ${r.minChance === v ? 'selected' : ''}>${v}%</option>`).join('')}</select></label>
        <label>At most <select data-act="rule" data-id="maxOpen">${[0, 1, 2, 3, 5, 8, 12].map(v => `<option value="${v}" ${r.maxOpen === v ? 'selected' : ''}>${v || 'what the team can lead'}</option>`).join('')}</select> open proposals</label>
        <label><input type="checkbox" data-act="rule" data-id="tracked" ${r.tracked ? 'checked' : ''}> Only pursuits you track</label></div></section>`; })()}
      ${leadStrip('cap')}
      <div class="tabs"><button class="${PIPE === 'tracked' ? 'on' : ''}" data-act="pipetab" data-id="tracked">Pursuits<b>${tracked.length}</b></button><button class="${PIPE === 'leads' ? 'on' : ''}" data-act="pipetab" data-id="leads">New leads<b>${leads.length}</b></button></div>${stChips}
      ${list.length ? `<div class="list">${list.map(o => {
        const ch = winChance(o, null), why = canBid(o), r = Math.round(rel(o.office)), v = o.vehicle ? vehicle(o.vehicle) : null;
        const meetWhy = r < C.meetMinRel ? `needs relationship ${C.meetMinRel}` : o.lastMeet && S.day - o.lastMeet < C.meetCooldown ? `again ${day(o.lastMeet + C.meetCooldown)}` : '';
        const acts = [];
        if (!o.tracked) acts.push(btn('Track', 'track', o.id, 'pri sm'));
        if (o.stage === 'rfp' && o.tier !== 'vehicle') acts.push(why ? `<em class="why bad">${why}</em>` : btn('Start the proposal', 'pursue', o.id, o.tracked ? 'gold sm' : 'sm'));
        if (o.tier === 'vehicle') {
          const short = pastPerfCount() < v.minPP || S.rep < v.minRep;
          acts.push(o.stage === 'rfp' ? (why ? `<em class="why bad">${why}</em>` : btn('Start the vehicle proposal', 'pursue', o.id, short ? 'sm' : 'gold sm')) : `<em class="why">Final RFP ${day(o.rfpDay)}</em>`);
        } else if (o.stage !== 'rfp') {
          acts.push(btn('Meet in person ' + cost('meet'), 'meet', o.id, 'sm', !!meetWhy, meetWhy ? `title="${meetWhy}"` : ''));
          acts.push(btn('Video call ' + cost('zoom', 'half the effect'), 'zoom', o.id, 'sm ghost', !!meetWhy, meetWhy ? `title="${meetWhy}"` : ''));
          acts.push(sendSel('meet', o.id, !!meetWhy));
          if (o.stage === 'sources') acts.push(btn(o.rfiDone ? 'RFI answered' : 'Answer the sources sought ' + cost('rfi'), 'rfi', o.id, 'sm', o.rfiDone));
          acts.push(btn('Solution workshop ' + cost('solution'), 'solution', o.id, 'sm'));
          if (hasCert('8(a)') && !o.sole && o.value <= C.soleSourceMax && !['micro', 'sub'].includes(o.tier)) acts.push(btn('Pitch 8(a) sole source', 'sole', o.id, 'sm', r < C.soleSourceMinRel, `title="Needs relationship ${C.soleSourceMinRel}+"`));
        }
        const stIdx = { forecast: 0, sources: 1, rfp: 2 }[o.stage];
        return `<article class="opp"><div><h3>${esc(o.title)}</h3>
          <p class="sub">${esc(buyer(o.office).name)} (${agency(o.agency).name})${o.prime ? ` · teaming with ${esc(o.prime)}` : ''} · ${stageLine(o)}</p>
          <p>${oppTags(o)}</p>${briefHTML(o)}
          <div class="stagebar">${[0, 1, 2].map(i => `<i class="${i <= stIdx ? 'on' : ''}"></i>`).join('')}</div>
          ${o.tier === 'vehicle' ? `<p class="sub">${esc(v.blurb)} Needs ${v.minPP} past performance and reputation ${v.minRep}${v.cert ? ', ' + v.cert + ' only' : ''}.</p>` : `<p class="sub">Needs ${o.lcats.map(l => `${l.n} FTE ${FUNCTIONS[l.fn].name.toLowerCase()}`).join(', ')}${o.reqPP ? ` · ${o.reqPP}+ past performance` : ''} · relationship with ${esc(buyer(o.office).short)}: ${r}</p>`}
          ${o.tier === 'vehicle' || !o.tracked ? '' : leadSel('cap', o)}
          <div class="acts">${acts.join(' ')}</div>${o.tier === 'vehicle' || !o.tracked ? '' : capPlan(o)}</div>
          <div class="opp-side"><strong>${o.tier === 'vehicle' ? 'Vehicle' : valueLabel(o.value, o.months).replace(/(\/yr| total)/, '<small>$1</small>')}${o.months ? `<small> · ${o.months} mo</small>` : ''}</strong>
          ${o.tier === 'vehicle' ? '' : `<label class="lbl" style="text-align:right">Capture ${Math.round(o.capture)}/100</label><div class="meter big c"><i style="width:${o.capture}%"></i></div>`}
          ${bdHTML(winBreakdown(o, null), `<span class="chance ${chanceCls(ch)}">${ch}% win chance</span>`, ch + '%', 'Total, if you bid today')}</div></article>`;
      }).join('')}</div>` : `<p class="empty big">${PIPE === 'tracked' ? 'No pursuits yet. Track a lead, or research a buying office in Customers to read its forecast.' : 'No new leads. Scan SAM, research offices, or go to an industry day at the Federal Center.'}</p>`}`;
  },
  props() {
    const S = G.S;
    return `<header class="ph"><div><h1>Proposals</h1><p>Write every page before the due date, then submit. Each one has a lead: your proposal staff write, review and submit on their own; you can step in on any of them.</p></div></header>
      ${leadStrip('prop')}
      ${A.protestable().map(x => `<section class="card protest"><h2>Protest the award of ${esc(x.p.opp.title)}?</h2><p class="sub">It went to ${esc(x.rival)}. You have until ${day(x.until)} to file at GAO. Outside counsel costs ${usd(A.PROTEST_COST)}, the buying office will not love it, and about one protest in six is sustained. If it is, the agency re-awards the work to you.</p>${btn('File a protest <small>6 energy · 1h</small>', 'protest', x.p.id, 'sm')}</section>`).join('')}
      ${S.props.length ? `<div class="list">${S.props.slice().sort((a, b) => (+a.submitted - +b.submitted) || (a.submitted ? a.awardDay - b.awardDay : a.opp.due - b.opp.due)).map(p => {
        const o = p.opp, ch = winChance(o, p);
        return `<article class="prop ${p.submitted ? 'done' : ''}">${oppTags(o)}<h3>${esc(o.title)}</h3><p class="sub">${esc(buyer(o.office).name)} · ${valOf(o)} · due ${day(o.due)}</p>
          ${p.submitted ? `<p class="stamp">Submitted</p>${(() => { const en = (p as any).en; if (!en || S.day < en.day) return ''; return en.done ? `<p class="sub">Evaluation notice answered ${day(en.done)}.</p>` : S.day <= en.by ? `<div class="enbox"><b>Evaluation notice</b><p class="sub">The panel wants a clarification on a weakness by ${day(en.by)}. A good answer lifts your score; no answer and they score it as written.</p>${btn('Answer it <small>8 energy · 1h</small>', 'en', p.id, 'pri sm', !!S.busy)}</div>` : ''; })()}<p class="sub">Decision around ${day(p.awardDay)}. Evaluated win chance ${Math.round(p.chance)}%.${(() => { const w = A.leadOf(p, 'prop').who; return w ? ` Led by ${w === 'you' ? 'you' : esc(w.name)}.` : ''; })()}</p>${(p as any).orals ? ((p as any).orals.done ? `<p class="sub">Orals presented: ${(p as any).orals.delta >= 0 ? '+' : ''}${(p as any).orals.delta} win chance.</p>` : A.oralsOpen(p) ? `<p class="orals"><b>Orals are open.</b> Present before ${day(p.awardDay - 1)}. ${btn('Present orals', 'mg', 'pitch', 'gold sm')}</p>` : `<p class="sub">Oral presentation on ${day((p as any).orals.day)}.</p>`) : ''}` : `
          ${leadSel('prop', p)}${(() => { const c = A.leadPerson(o, 'cap'); return c ? `<p class="sub">Capture lead: ${esc(c.name)}</p>` : ''; })()}
          ${(UI as any).deskPagesHTML ? (UI as any).deskPagesHTML(p) : ''}
          <label class="lbl">Quality ${p.quality}/100</label><div class="meter big q"><i style="width:${p.quality}%"></i></div>
          ${(roleCss(), propCrewHTML(p))}
          ${o.tier === 'vehicle' ? '' : (() => { const ptw = A.priceToWin(o); const pb = A.priceBuild(o, p.price); return `<div class="seg price3">${['aggressive', 'balanced', 'premium'].map(x => { const q = A.priceBuild(o, x); return `<button class="${p.price === x ? 'on' : ''}" data-act="price" data-id="${p.id}" data-v="${x}"><b>${x[0].toUpperCase() + x.slice(1)}${ptw === x ? ' <i class="ptw">Price to win</i>' : ''}</b><small>${o.months < 12 ? moneyShort(q.bid * o.months / 12) + ' total' : moneyShort(q.bid) + '/yr'}${o.tier === 'micro' ? '' : ` · ${Math.round(q.fee * 100)}% before G&amp;A`}</small></button>`; }).join('')}</div>
          <p class="sub pricebuild">${o.tier === 'micro' ? '' : `Direct labor ${moneyShort(pb.labor)} for ${+pb.fte.toFixed(1)} FTE, fringe and overhead bring cost to ${moneyShort(pb.cost)}. Wrap rate ${pb.wrap.toFixed(2)}, before G&amp;A (rent, corporate staff, BD). ${pb.fee < 0 ? '<b class="bad">This price loses money on every hour.</b>' : pb.fee < 0.12 ? 'Thin once G&amp;A comes out.' : ''}`} ${evalVisible(o) ? EVAL_NAME[evalOf(o)] + '.' : ''} ${ptw ? '' : 'Run a solution workshop during capture to learn the price to win.'}</p>`; })()}
          ${bdHTML(winBreakdown(o, p), `Win chance now <b class="${chanceCls(ch)}">${ch}%</b>. See why`, ch + '%', 'Total (kept between 1 and 90)')}
          <div class="reviews">${p.opp.tier === 'micro' || p.opp.tier === 'vehicle' ? '' : `<button class="rv qa ${(p as any).qa ? 'done' : ''}" data-act="qa" data-id="${p.id}" ${!A.qaReady(p) || S.busy ? 'disabled' : ''} title="Ask the contracting officer questions about the RFP. Reveals how it will be evaluated."><b>RFP questions</b><small>${(p as any).qa ? 'Asked' : A.qaReady(p) ? cost('qa') : 'Closed'}</small></button>`}${Object.entries(A.REVIEWS).map(([k, r]) => { const done = (p.reviews || []).includes(k); return `<button class="rv ${k} ${done ? 'done' : ''}" data-act="review" data-id="${p.id}|${k}" ${done || !A.reviewReady(p, k) || S.busy ? 'disabled' : ''} title="${esc(r.blurb)}"><b>${r.name}</b><small>${done ? 'Done' : p.progress < r.at ? `At ${r.at}%` : cost('review')}</small></button>`; }).join('')}</div>
          ${A.complianceRisk(p) ? `<p class="sub warnline">No pink team yet: about ${Math.round(A.complianceRisk(p) * 100)}% of big bids without one get rejected as non-compliant.</p>` : ''}
          <div class="acts">${btn('Submit', 'submit', p.id, 'gold', p.progress < 100)} ${btn('Drop', 'drop', p.id, 'ghost')}</div>`}</article>`;
      }).join('')}</div>` : `<p class="empty big">No proposals in progress. Start one from a pursuit in the Pipeline once its RFP is out.</p>`}`;
  },
  offices() {
    const S = G.S, C = BALANCE.capture;
    return `<header class="ph"><div><h1>Customers</h1><p>Relationships are with buying offices, not whole departments. At ${C.meetMinRel} they take meetings. At ${C.warmOfficeRel} they start telling you about work before it is public. At ${C.soleSourceMinRel} an 8(a) firm can ask for a sole-source award. Each office also has habits worth learning: how it likes to evaluate, what it hates, its favorite vehicle and how it treats small firms.</p></div></header>
      <div class="agencies">${AGENCIES.map(a => `<article class="agency" style="--c:${a.color}"><h3>${a.name}</h3>${BUYERS.filter(b => b.agency === a.id).map(b => {
        const r = Math.round(rel(b.id)), n = S.opps.filter(o => o.office === b.id && o.tracked).length;
        return `<div class="office"><div><b>${esc(b.short)} <span class="relnum">${r}</span>${r >= 1 || S.contracts.some(c => c.office === b.id) ? ` <span class="pill rtier r${A.relTier(b.id).i}" title="${esc(A.relTier(b.id).what)}">${A.relTier(b.id).name}</span>` : ''}</b><small>${esc(b.name)}${b.city ? ` · in ${A.cityOf(b.city).name}` : ''}${n ? ` · ${n} pursuit${n > 1 ? 's' : ''}` : ''}</small><div class="meter" style="width:100%;margin-top:5px"><i style="width:${r}%;background:${r >= C.warmOfficeRel ? 'var(--teal)' : 'var(--blue)'}"></i></div>${(() => { const ls = A.intelLines(b.id), k = ls.filter(l => l[1] != null);
          return `<ul class="intel">${k.map(([l, v]) => `<li><span>${l}</span> ${esc(v)}</li>`).join('')}${k.length < ls.length ? `<li class="unk">${ls.length - k.length} of ${ls.length} habits unknown</li>` : ''}</ul>`; })()}</div>
          <div class="acts" style="margin:0">${btn('Research', 'research', b.id, 'sm', !!S.busy, `title="${ACT.research.e} energy, ${ACT.research.h}h: read their forecast and org chart"`)}${btn('Industry day', 'industry', b.id, 'sm', !!S.busy || A.isWeekend(S.day) || S.hour < 8 || S.hour > 15, `title="${ACT.industryDay.e} energy, ${ACT.industryDay.h}h, weekdays 8 AM to 3 PM"`)}${sendSel('visit', b.id, !A.badgeFor(b.agency).ok)}${rel(b.id) >= 15 ? sendSel('lunch', b.id) : ''}</div></div>`;
      }).join('')}</article>`).join('')}</div>`;
  },
  sled() {
    const S: any = G.S;
    const rows = A.STATE_IDS.map(id => {
      const R = A.STATES[id], r = A.stateReg(id), offs = A.BUYERS.filter(b => b.state === id);
      const opps = S.opps.filter(o => o.agency === 'sled' && offs.some(b => b.id === o.office)).length;
      const local = A.branchList().some(b => A.cityOf(b.city).state === id) || id === 'DC';
      const status = !r ? '<span class="pill">Not registered</span>' : r.status === 'pending' ? `<span class="pill">In review until ${day(r.day)}</span>` : '<span class="pill good">Registered</span>';
      const cert = !R.cert ? '<p class="sub">No state certification program.</p>'
        : r?.cert === 'active' ? `<p class="sub"><b>${esc(R.cert.name)}</b>: certified. +win chance on ${esc(R.name)} bids.</p>`
        : r?.cert === 'pending' ? `<p class="sub"><b>${esc(R.cert.name)}</b>: decision by ${day(r.certDay)}.</p>`
        : `<p class="sub"><b>${esc(R.cert.name)}</b>. Eligible: ${esc(R.cert.who)}.</p>`;
      const acts = !r ? btn(`Register on ${esc(R.portal)}`, 'stReg', id, 'pri sm', !S.registered)
        : r.status === 'active' && R.cert && !r.cert ? btn('Apply for certification', 'stCert', id, 'sm', !R.cert.ok(S)) : '';
      return `<article class="card st"><div class="req-head"><div><h3>${esc(R.name)}</h3><p class="sub">${esc(offs.map(b => b.short).join(', '))} · paid in ${R.netDays} days${R.txFee ? `, ${Math.round(R.txFee * 100)}% portal fee` : ''} · ${opps} open ${opps === 1 ? 'bid' : 'bids'}${local ? ' · you have a local office' : ''}</p></div><span>${status}</span></div>
        ${cert}<p class="sub">${esc(R.note)}</p>${acts ? `<div class="acts">${acts}</div>` : ''}</article>`;
    }).join('');
    return `<header class="ph"><div><h1>State and local</h1><p>States and counties buy billions in IT, but every state runs its own vendor portal, small business program and payment terms. Register state by state before you bid there. A local branch office and a state certification both raise your odds.${S.registered ? '' : ' <b>Register in SAM first: every state portal asks for your UEI.</b>'}</p></div></header>
      <div class="stgrid">${rows}</div>`;
  },
  vehicles() {
    const S = G.S, pp = pastPerfCount();
    return `<header class="ph"><div><h1>Contract vehicles</h1><p>You start on the open market, bidding through SAM against everyone. Vehicles are contracts to compete for task orders: fewer rivals and bigger work. GSA MAS takes applications any time. The others open on-ramps every year or few, and the boutique ones admit only a handful of firms.</p></div></header>
      <div class="vehs">${VEHICLES.map(v => {
        const h = S.vehicles[v.id], ok = pp >= v.minPP, okR = S.rep >= v.minRep, okC = !v.cert || hasCert(v.cert);
        const open = S.opps.find(o => o.vehicle === v.id && o.tier === 'vehicle') || S.props.find(p => p.opp.vehicle === v.id && p.opp.tier === 'vehicle');
        const next = S.onramps[v.id];
        let status;
        if (h?.status === 'held') status = `<span class="pill ${(h as any).recomp && !(h as any).rePend ? 'mid' : 'good'}">Holder since ${dateLabel(h.day, { month: 'short', year: 'numeric' })}${(h as any).until ? `, ends ${dateLabel((h as any).until, { month: 'short', year: 'numeric' })}` : ''}${(h as any).rePend ? ' · follow-on offer in review' : (h as any).recomp ? ' · recompete open' : ''}</span>`;
        else if (h?.status === 'pending') status = `<span class="pill mid">Offer under review</span>`;
        else if (open) status = `<span class="pill teal">${open.opp ? 'Proposal in progress' : 'Competition open, see Pipeline'}</span>`;
        else if (v.how === 'apply') status = btn('Start an offer', 'applyveh', v.id, ok && okR && okC ? 'gold' : '', !(okC && S.registered));
        else status = `<span class="pill">Next on-ramp expected ${next ? dateLabel(next, { month: 'short', year: 'numeric' }) : 'unknown'}</span>`;
        return `<article class="veh ${h?.status === 'held' ? 'held' : ''}"><h3>${v.name}</h3><p class="sub">${esc(v.owner)} · ${v.awardees.toLocaleString()} holders${v.how === 'onramp' ? ` · about ${v.slots} new seats per on-ramp` : ''}</p><p style="margin:2px 0;font-size:13.5px">${esc(v.blurb)}</p>
          <dl><dt>Past performance</dt><dd class="${ok ? 'req-ok' : 'req-no'}">${v.minPP}+ (you have ${pp})</dd><dt>Reputation</dt><dd class="${okR ? 'req-ok' : 'req-no'}">${v.minRep}+ (you have ${Math.round(S.rep)})</dd>${v.cert ? `<dt>Certification</dt><dd class="${okC ? 'req-ok' : 'req-no'}">${v.cert}</dd>` : ''}<dt>Task orders</dt><dd>${moneyShort(v.toValue[0])}–${moneyShort(v.toValue[1])}, ${v.agencies === 'all' ? 'any agency' : v.agencies.map(a => agency(a).name).join(', ')}</dd></dl>
          <div>${status}</div></article>`;
      }).join('')}</div>`;
  },
  contracts() {
    const S = G.S;
    return `<header class="ph"><div><h1>Contracts</h1><p>Monthly revenue is the annual value divided by 12, times how well the contract is staffed. Staffing and skill set your CPARS rating. Contracts of two years or more are a base year plus option years: strong CPARS keep the options coming.</p></div></header>
      ${A.openCEvents().map(d => `<section class="card decision"><h2>${esc(d.title)}</h2><p>${esc(d.text)}</p><div class="dopts">${d.options.map((o, i) => `<button class="btn ${i ? '' : 'gold'}" data-act="cevent" data-id="${d.id}|${i}"><b>${esc(o.label)}</b><small>${esc(o.note)}</small></button>`).join('')}</div><p class="sub">Answer by ${day(d.until)}.</p></section>`).join('')}
      ${(() => { if (S.contracts.length <= 4) return ''; const short = S.contracts.filter(c => contractCoverage(c).cov < 0.9).length, ending = S.contracts.filter(c => c.months - c.monthsDone <= 6).length, stop = S.contracts.filter(c => A.isStopped(c)).length;
        return chips('ctrf', CTR_F, [['all', 'All contracts', S.contracts.length], ['short', 'Under 90% staffed', short], ['ending', 'Ending within 6 months', ending], ...(stop ? [['stopped', 'Stop-work', stop]] as [string, string, number][] : [])]); })()}
      ${(() => { const pool = CTR_F === 'short' ? S.contracts.filter(c => contractCoverage(c).cov < 0.9).sort((a, b) => contractCoverage(a).cov - contractCoverage(b).cov) : CTR_F === 'ending' ? S.contracts.filter(c => c.months - c.monthsDone <= 6).sort((a, b) => (a.months - a.monthsDone) - (b.months - b.monthsDone)) : CTR_F === 'stopped' ? S.contracts.filter(c => A.isStopped(c)) : S.contracts;
        const pages = Math.max(1, Math.ceil(pool.length / CTR_PAGE)); if (CTR_P >= pages) CTR_P = pages - 1;
        const pg = pagerHTML('ctrp', CTR_P, pages, pool.length, CTR_PAGE, 'contracts');
        if (S.contracts.length && !pool.length) return `<p class="empty big">No contracts in this view. ${btn('Show all contracts', 'ctrf', 'all', 'sm ghost')}</p>`;
        return pg + (S.contracts.length ? `<div class="list">${pool.slice(CTR_P * CTR_PAGE, (CTR_P + 1) * CTR_PAGE).map(c => {
        const k = contractCoverage(c), staff = k.staff, cp = A.cparsBreakdown(c);
        return `<article class="ctr"><div class="ctr-head"><div><h3>${esc(c.title)}</h3><p class="sub">${esc(buyer(c.office || c.agency).name)}${c.prime ? ` via ${esc(c.prime)}` : ''}${c.ws ? ` · ${esc(c.teamCo)} performs ${Math.round(c.ws * 100)}% as your sub` : ''}${c.vehicle ? ` · ${vehicle(c.vehicle).name} task order` : ''} · ${valueLabel(c.annual, c.months)} · month ${c.monthsDone + 1} of ${c.months}</p></div>
          <div>${A.isStopped(c) ? `<span class="pill bad">Stop-work until ${day(c.stopUntil)}</span> ` : ''}${c.months >= 24 ? `<span class="pill">${c.monthsDone < 12 ? `Base year, ${Math.ceil(c.months / 12) - 1} option years` : `Option year ${Math.floor(c.monthsDone / 12)} of ${Math.ceil(c.months / 12) - 1}`}</span> ` : ''}${c.cpars.length ? `<span class="pill ${c.avgCpars >= 4 ? 'good' : c.avgCpars >= 3 ? 'mid' : 'bad'}">CPARS ${CPARS[Math.round(c.avgCpars)]}</span>` : '<span class="pill">First rating after transition</span>'}</div></div>
          <div class="cov"><div><label class="lbl">Staffing ${k.have.toFixed(1)} of ${k.req} FTE${k.have - k.req >= 0.5 ? ` <small class="over" title="The extra time is paid but not billed. Rebalance staff in Team, or move someone to a contract that is short.">${(k.have - k.req).toFixed(1)} FTE more than the contract pays for</small>` : ''}</label><div class="meter big"><i style="width:${k.cov * 100}%"></i></div></div><strong>${money(A.monthOwed(c, k, 0) || c.annual / 12 * k.cov)}<small> this month</small></strong></div>
          ${ctrTermsHTML(c)}
          <p class="sub">Needs ${c.lcats.map(l => `${l.n} FTE of ${FUNCTIONS[l.fn].name.toLowerCase()}`).join(' and ')}.${c.selfDays ? ` You have delivered ${c.selfDays} founder day${c.selfDays === 1 ? '' : 's'} this month (20 days = 1 FTE).` : ''}</p>
          ${bdHTML(cp, `Projected CPARS this month: <b>${CPARS[Math.round(cp.clamped(1, 5))]}</b>. See why`, Math.round(cp.clamped(1, 5)) + ' of 5', 'Score (rounded, 1 to 5)')}
          <div class="chips">${staff.map(e => `<span class="chip">${esc(e.name)} · ${esc(titleOf(e))}${e.split ? ' · half-time' : ''}</span>`).join('') || '<span class="sub">No employees assigned. Assign people from Team or open a requisition in Hiring.</span>'}</div>
          <div class="acts">${btn('Deliver work yourself ' + cost('deliver'), 'deliver', c.id, 'pri', !!S.busy)}${(() => { const l = c.cpars[c.cpars.length - 1]; return l != null && l <= 2 && (c as any).rebutAt !== c.cpars.length ? ' ' + btn('Rebut the ' + A.CPARS[l] + ' rating ' + cost('rebut'), 'rebut', c.id, 'gold', !!S.busy) : ''; })()} ${A.founderSeat() === c.id ? btn('Step off your seat', 'seat', c.id, 'ghost') : btn(`Take a full-time seat (${A.SEAT.e} energy every weekday)`, 'seat', c.id)}</div>${A.founderSeat() === c.id ? `<p class="sub">You are working this contract full time: one FTE billed, ${A.SEAT.e} energy and about ${A.SEAT.h} hours of your weekday.</p>` : ''}</article>`;
      }).join('')}</div>${pg}` : `<p class="empty big">No contracts yet. Win a bid from the Pipeline and it shows up here with its staffing, billing and CPARS. ${btn('Open the pipeline', 'app', 'pipe', 'sm pri')}</p>`); })()}
      ${S.pastPerf.length ? `<section class="card"><h2>Past performance</h2>${S.pastPerf.map(p => `<div class="row"><div><b>${esc(p.title)}</b><small>${agency(p.agency).name}</small></div><span class="pill ${p.bad ? 'bad' : ''}">${CPARS[p.rating]}</span></div>`).join('')}</section>` : ''}`;
  },
  team() {
    const S = G.S;
    const opts = e => Object.entries(WORKSTREAMS).map(([k, v]) => `<option value="${k}" ${e.assign === k ? 'selected' : ''}>${v.name}</option>`).join('') + S.contracts.map(c => `<option value="c:${c.id}" ${e.assign === 'c:' + c.id ? 'selected' : ''}>Contract: ${esc(c.title)}</option>`).join('');
    const counts = Object.keys(WORKSTREAMS).map(k => ({ k, n: S.employees.filter(e => e.assign === k).length })).filter(x => x.n);
    const nC = S.employees.filter(e => e.assign.startsWith('c:')).length;
    const covOk = new Map(S.contracts.map(c => [c.id, contractCoverage(c).cov < 1]));
    const pool = TEAM_F.startsWith('one:') ? S.employees.filter(e => e.id === TEAM_F.slice(4)) : TEAM_F === 'all' ? S.employees : TEAM_F === 'contracts' ? S.employees.filter(e => e.assign.startsWith('c:')) : S.employees.filter(e => e.assign === TEAM_F);
    const pages = Math.max(1, Math.ceil(pool.length / TEAM_PAGE_SIZE)); if (TEAM_P >= pages) TEAM_P = pages - 1;
    const shown = pool.slice(TEAM_P * TEAM_PAGE_SIZE, (TEAM_P + 1) * TEAM_PAGE_SIZE);
    const chip = (k, label, n) => `<button class="${TEAM_F === k ? 'on' : ''}" data-act="teamf" data-id="${k}"><b>${n}</b> ${label}</button>`;
    const pager = pages > 1 ? `<div class="pager">${btn('Previous', 'teamp', String(TEAM_P - 1), 'sm ghost', TEAM_P === 0)}<span>Page ${TEAM_P + 1} of ${pages}</span>${btn('Next', 'teamp', String(TEAM_P + 1), 'sm ghost', TEAM_P >= pages - 1)}</div>` : '';
    return `<header class="ph"><div><h1>Team</h1><p>${S.employees.length} employees · payroll ${money(S.employees.reduce((a, e) => a + e.salary, 0))} a year before fringe.${hasCert('HUBZone') ? ` · ${S.employees.filter(e => e.hub).length} of ${S.employees.length} live in a HUBZone (35% required)` : ''}</p></div><div class="ph-act">${S.contracts.length && S.employees.length > 2 ? `<button class="btn" data-act="rebalance" title="Take people off contracts that have more staff than seats (billing stops at 100%) and put bench people into open seats.">Rebalance staff</button>` : ''} ${S.employees.length ? btn('Bonus everyone $1,000', 'bonusall', 1000) : ''} ${btn('Open a requisition', 'app', 'hire', 'pri')}</div></header>
      ${TEAM_F.startsWith('one:') && UI.personProfile ? `<p class="sub jumpnote">Showing one person. <button class="linkbtn" data-act="teamf" data-id="all">Show everyone</button></p>${UI.personProfile(TEAM_F.slice(4))}` : ''}
      ${reportCard(true)}
      ${(UI as any).hrCard?.('team') || ''}
      ${(() => { const ds = A.annivDue(); if (!ds.length) return ''; return `<section class="card talent"><h2>Work anniversaries</h2><p class="sub">A word of thanks lands harder the longer someone has stayed. Let the week pass and they notice.</p><ul>${ds.map(d => `<li><b>${esc(d.e.name)}</b> <small>${d.yrs} year${d.yrs > 1 ? 's' : ''}, ${d.left <= 1 ? 'last day to say something' : d.left + ' days left'}</small> ${btn('Thank them', 'anniv', d.e.id, 'sm')}</li>`).join('')}</ul></section>`; })()}
      ${(() => { if (!A.eotmReady()) return ''; const ch = A.eotmChoices(); if (!ch.length) return ''; return `<section class="card talent"><h2>Employee of the month</h2><p class="sub">Name one person each month. They get a big morale lift, and the whole team a small one.</p><ul>${ch.map(e => `<li><b>${esc(e.name)}</b> <small>${esc(titleOf(e))}, skill ${e.skill}${S.day - (e.cpUp ?? -999) < 60 ? ', just grew a step' : ''}${e.mtees ? `, mentoring ${e.mtees}` : ''}</small> ${btn('Name them', 'eotm', e.id, 'sm')}</li>`).join('')}</ul></section>`; })()}
      ${(() => { const t = A.talentSummary(); if (t.n < 3) return ''; return `<section class="card talent"><h2>Talent development</h2><p class="sub">People grow about ${t.pace} points a month on average (ten points is a skill step). ${t.grew ? `${t.grew} skill step${t.grew === 1 ? '' : 's'} earned so far, ${t.promos} promotion${t.promos === 1 ? '' : 's'}.` : 'Nobody has grown a step yet.'}</p><ul>${[t.pairs ? `<li><b>${t.pairs}</b> mentoring pair${t.pairs === 1 ? '' : 's'}</li>` : '', t.lone ? `<li><b>${t.lone}</b> junior${t.lone === 1 ? '' : 's'} could use a mentor (pick one in the table below)</li>` : '', t.ready ? `<li><b>${t.ready}</b> ready for promotion${t.passed ? `, <span style="color:#b0412e">${t.passed} feeling passed over</span>` : ''} (HR, Workflows)</li>` : ''].join('') || '<li>Nothing needs you here right now.</li>'}</ul></section>`; })()}
      ${backOffice()}
      ${(roleCss(), tidyCardHTML())}
      ${(() => { const r = A.exitReasons(), n = r.reduce((a, x) => a + x[1], 0); return n >= 2 ? `<section class="card exits"><h2>Why people left</h2><p class="sub">${n} resignation${n > 1 ? 's' : ''} in the last 12 months. From exit interviews:</p><ul>${r.slice(0, 4).map(([w, k]) => `<li><b>${k}</b> ${esc(w)}</li>`).join('')}</ul></section>` : ''; })()}
      ${A.openIssues().map(d => `<section class="card decision"><h2>${esc(d.title)}</h2><p>${esc(d.text)}</p><div class="dopts">${d.options.map((o, i) => `<button class="btn ${i ? '' : 'gold'}" data-act="issue" data-id="${d.id}|${i}"><b>${esc(o.label)}</b><small>${esc(o.note)}</small></button>`).join('')}</div><p class="sub">Answer by ${day(d.until)}.</p></section>`).join('')}
      ${TEAM_F.startsWith('one:') ? `<p class="sub jumpnote">Showing one person. <button class="linkbtn" data-act="teamf" data-id="all">Show everyone</button></p>` : ''}${S.employees.length ? `<div class="wsum teamf">${chip('all', 'Everyone', S.employees.length)}${nC ? chip('contracts', 'On contracts', nC) : ''}${counts.map(x => chip(x.k, WORKSTREAMS[x.k].name, x.n)).join('')}</div>` : ''}${pager}
      ${S.employees.length ? `<div class="table staff"><div class="tr th"><span></span><span>Person</span><span>Skill</span><span>Morale</span><span>Work mode</span><span>Assignment</span><span><span class="vh">Actions</span></span></div>
      ${shown.map(e => { const mt = A.moraleTarget(e); return `<div class="tr"><canvas width="88" height="88" data-look="${e.id}" class="av"></canvas>
        <span class="c-person">${presDot(e)}<b title="${esc(A.bioOf(e))}">${esc(e.name)}</b> <i class="tag" title="${esc(A.TRAITS[A.traitOf(e)].text)}">${A.TRAITS[A.traitOf(e)].name}</i>${(() => { const a = A.ASPIRATIONS[A.aspirationOf(e)], ok = a.met(e); return `<i class="tag ${ok ? 'good' : ''}" title="${esc(A.bioOf(e))}${ok ? ' Living it: +3 morale.' : ' Not yet: after a year without it, morale dips a little.'}">Wants to ${esc(a.name)}${ok ? ' ✓' : ''}</i>`; })()}${UI.cofTag ? UI.cofTag(e) : ''}${A.onLeave(e) ? `<i class="tag gold" title="Off their seat until they return">Parental leave to ${day(A.onLeave(e))}</i>` : ''}<small>${esc(titleOf(e))} · ${money(e.salary)}${A.contactsText(e) ? ` · knows ${esc(A.contactsText(e))}` : ''}${e.clearance !== 'None' ? ' · ' + e.clearance : ''}${e.hub ? ' · HUBZone' : ''}</small>${personRoleHTML(e)}${(() => { const l = A.leading(e), items = [...l.cap.map(o => o.title), ...l.prop.map(p => p.opp.title + ' (proposal)')]; if (!items.length) { const k = A.needsDirection(e, 'prop') && A.leadPool('prop').includes(e) ? 'prop' : A.needsDirection(e, 'cap') && A.leadPool('cap').includes(e) ? 'cap' : ''; return k ? `<small class="leading bad" title="Juniors only work on what they are handed until you hire someone mid-level or above on their team.">Waiting on you: make them lead a ${k === 'prop' ? 'proposal' : 'pursuit'}</small>` : ''; } const n = l.cap.length + l.prop.length, over = (l.cap.length && A.overloaded(e, 'cap')) || (l.prop.length && A.overloaded(e, 'prop')); return `<small class="leading ${over ? 'bad' : ''}">Leading: ${esc(items.slice(0, 3).join(', '))}${items.length > 3 ? ` and ${items.length - 3} more` : ''}${over ? ' (stretched thin)' : ''}</small>`; })()}${(() => { const t = A.ties(e.id), nm = id => esc((S.employees.find(x => x.id === id) || {}).name || ''); return t.f.length || t.r.length ? `<small class="ties">${t.f.length ? `Friends: ${t.f.map(nm).join(', ')}` : ''}${t.f.length && t.r.length ? ' · ' : ''}${t.r.length ? `<b class="bad">Rivals: ${t.r.map(nm).join(', ')}</b>` : ''}</small>` : ''; })()}</span>
        <span class="c-skill" data-l="Skill">${e.skill}/10${(() => { const g = A.growthOf(e), m = A.monthsToStep(e); const mo = A.mentorOf(e), ch = ['intern', 'junior', 'mid'].includes(e.level) && e.skill < 8 ? A.mentorChoices(e) : [], mt = (e as any).mtees;
          return (m ? `<small class="grow" title="${esc('Growing on the job: ' + g.parts.map(p => p[0] + ' ' + (p[1] > 0 ? '+' : '') + p[1]).join(', ') + '. Ten points make a skill step.')}">Next step in ~${m} mo</small>` : '')
            + (mt ? `<small class="grow">Mentoring ${mt}</small>` : '')
            + ((e as any).ready != null ? `<small class="grow" style="color:${(e as any).passed ? '#b0412e' : '#2f7a4a'}">${(e as any).passed ? 'Waiting on a promotion' : 'Ready for promotion'}</small>` : '')
            + (mo || ch.length ? `<select class="xtrain" data-act="mentor" data-id="${e.id}" aria-label="Mentor for ${esc(e.name)}" title="A mentor in the same skill speeds up growth and lifts morale for both. The mentor gives up about 4% of their output per mentee."><option value="">${mo ? 'No mentor' : 'Mentor…'}</option>${(mo && !ch.includes(mo) ? [mo, ...ch] : ch).map(o => `<option value="${o.id}" ${mo === o ? 'selected' : ''}>Mentor: ${esc(o.name)} (${o.skill}${A.traitOf(o) === 'mentor' ? ', loves teaching' : ''})</option>`).join('')}</select>` : ''); })()}${(() => { const a = A.altOf(e), x = e.xtrain, adj = (A.ADJACENT[e.fn] || []).filter(f => f !== a);
          return (a ? `<small class="alt" title="Counts as ${Math.round(BALANCE.delivery.altFunctionCredit * 100)}% of a full ${esc(FUNCTIONS[a].noun.toLowerCase())}">Also ${esc(FUNCTIONS[a].name.toLowerCase())}</small>` : '')
            + (x ? `<small class="alt">Training in ${esc(FUNCTIONS[x.fn].name.toLowerCase())} until ${day(x.done)}</small>` : adj.length ? `<select class="xtrain" data-act="xtrain" data-id="${e.id}" aria-label="Cross-train ${esc(e.name)}" title="Cross-training costs ${money(BALANCE.delivery.crossTrainCost)} and takes ${BALANCE.delivery.crossTrainDays} days"><option value="">Train…</option>${adj.map(f => `<option value="${f}">${esc(FUNCTIONS[f].name)}</option>`).join('')}</select>` : ''); })()}</span><span class="c-mor" data-l="Morale" title="${esc(mt.parts.map(p => p.label + ' ' + (p.value > 0 ? '+' : '') + Math.round(p.value)).join(', '))}"><i class="mood" style="--m:${e.morale}"></i>${Math.round(e.morale)} ${Math.round(mt.clamped(0, 100)) !== Math.round(e.morale) ? `<small>→ ${Math.round(mt.clamped(0, 100))}</small>` : ""}</span>
        <span class="c-mode"><select data-act="mode" data-id="${e.id}" aria-label="Work mode for ${esc(e.name)}">${['remote', 'hybrid', 'onsite'].map(m => `<option ${e.mode === m ? 'selected' : ''} value="${m}">${m === 'onsite' ? 'On-site' : m[0].toUpperCase() + m.slice(1)}</option>`).join('')}</select></span>
        <span class="c-asg"><select data-act="assign" data-id="${e.id}" aria-label="Assignment for ${esc(e.name)}">${opts(e)}</select>${areasHTML(e)}${e.assign.startsWith('c:') ? (() => { const others = S.contracts.filter(c => !c.terminated && 'c:' + c.id !== e.assign && (e.split === c.id || covOk.get(c.id)));
          return others.length || e.split ? `<select class="xtrain" data-act="split" data-id="${e.id}" title="Split their time 50/50 with a second contract. Good for small jobs that need half a person."><option value="">${e.split ? 'Stop splitting' : 'Also half-time on…'}</option>${others.map(c => `<option value="${c.id}" ${e.split === c.id ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}</select>` : ''; })() : ''}</span>
        <span class="c-act">${btn('Bonus $2,500', 'bonus', e.id + '|2500', 'sm', false, `aria-label="Bonus ${esc(e.name)} $2,500"`)}${btn('Let go', 'fire', e.id, 'ghost sm danger', false, `aria-label="Let ${esc(e.name)} go"`)}</span></div>`; }).join('')}</div>${pager}` : `<p class="empty big">It is just you for now. Open a requisition when you have work to staff.</p>`}
      <section class="card"><h2>Workstreams</h2><div class="wsgrid">${Object.entries(WORKSTREAMS).map(([k, v]) => `<div><b>${v.name}</b><small>${v.desc}</small></div>`).join('')}</div></section>`;
  },
  org() {
    const S = G.S, LV = LEVELS.map(l => l.id);
    const rank = e => LV.indexOf(e.level) * 10 + e.skill;
    const groups = [...Object.keys(WORKSTREAMS).filter(k => k !== 'bench').map(k => ({ id: k, name: WORKSTREAMS[k].name, sub: 'Corporate', kind: 'corp' })),
      ...S.contracts.map(c => ({ id: 'c:' + c.id, name: c.title, sub: `${agency(c.agency).name} · ${Math.round(contractCoverage(c).cov * 100)}% staffed`, kind: 'contract', cov: contractCoverage(c).cov })),
      { id: 'bench', name: WORKSTREAMS.bench.name, sub: 'Not billing', kind: 'bench' }];
    const by = new Map(); for (const e of S.employees) { const g = by.get(e.assign) || []; g.push(e); by.set(e.assign, g); }
    const card = (e, lead) => `<div class="oc ${lead ? 'lead' : ''}" draggable="true" data-eid="${e.id}" title="${esc(A.TRAITS[A.traitOf(e)].name)} · morale ${Math.round(e.morale)} · drag to reassign"><canvas width="56" height="56" data-look="${e.id}" class="av"></canvas><span><b>${esc(e.name)}</b><small>${e.cof ? `Co-founder, ${Math.round(e.cof.equity * 100)}% · ` : ''}${esc(titleOf(e))}</small></span><i class="mood" style="--m:${e.morale}"></i></div>`;
    const col = g => { const ps = (by.get(g.id) || []).sort((a, b) => rank(b) - rank(a)), ld = A.org().lead.get(g.id); if (ld && ps.includes(ld) && ps[0] !== ld) { ps.splice(ps.indexOf(ld), 1); ps.unshift(ld); } const shown = ps.slice(0, 14);
      return `<section class="ocol ${g.kind}${g.cov != null && g.cov < 0.9 ? ' short' : ''}" data-drop="${g.id}"><header><b>${esc(g.name)}</b><small>${esc(g.sub)} · ${ps.length} ${ps.length === 1 ? 'person' : 'people'}</small>${(() => { if (g.id === 'bench' || ps.length < 3) return ''; const cap = A.spanCap(ps[0]), n = ps.length - 1; const bt = A.BOSS[A.traitOf(ps[0])], bl = bt ? `<small class="span ${bt[1] < 0 ? 'bad' : 'good'}" title="How ${esc(ps[0].name)}'s personality feels to the team: ${bt[1] > 0 ? '+' : ''}${bt[1]} morale">${esc(bt[0])}</small>` : ''; if (n <= cap) return bl; const pk = A.leadPick(ps); return bl + `<small class="span bad" title="A lead at this level manages about ${cap}. Hire or promote a manager.">${n} under one lead (span ${cap})</small>${pk ? `<button class="btn sm ghost" style="margin-top:4px;align-self:flex-start" data-act="promolead" data-id="${pk.id}" title="Promote ${esc(pk.name)} to manager so they can lead this team">Promote ${esc(pk.name.split(' ')[0])} to lead</button>` : ''}`; })()}</header>
        ${shown.length ? shown.map((e, i) => card(e, i === 0 && ps.length > 1)).join('') : '<p class="sub drop">Drop someone here</p>'}${ps.length > shown.length ? `<p class="sub">and ${ps.length - shown.length} more</p>` : ''}</section>`; };
    return `<header class="ph"><div><h1>Org chart</h1><p>Your whole company at a glance. The most senior person on each team leads it; on a contract, the program manager does. Drag a person onto another team to reassign them. Contracts under 90% staffed are outlined in red, and a team with more people than its lead can manage says so.</p></div></header>
      <div class="ceo"><canvas width="72" height="72" data-look="me" class="av"></canvas><span><b>${esc(S.player.name)}</b><small>Founder and CEO${UI.ownerLine ? UI.ownerLine() : ''} · ${S.employees.length} people</small></span></div>
      ${S.employees.length ? orgBody(groups, by, col) + `<h3 class="mini">Corporate teams you have not staffed</h3><div class="orgrid small">${groups.filter(g => g.kind === 'corp' && !by.get(g.id)).map(col).join('')}</div>` : '<p class="empty big">No one to organize yet. Hire someone first.</p>'}`;
  },
  caps() {
    const pts = A.capPoints();
    return `<header class="ph"><div><h1>Capabilities</h1><p>Your company's own skill tree. Each branch unlocks in order, and every capability shows up by name in the numbers it changes.</p></div><div class="ptsbox"><b>${pts}</b><small>point${pts === 1 ? '' : 's'} to spend</small></div></header>
      <section class="card"><h2>Earning points</h2><ul class="gaps">${A.capSources().map(([l, n]) => `<li>${esc(l)}: <b>${n}</b></li>`).join('')}</ul></section>
      <div class="captree">${A.CAP_BRANCHES.map(br => `<section class="card capcol"><h2>${br}</h2>${A.CAPS.filter(c => c.branch === br).map((c, i) => { const own = A.hasCap(c.id), why = A.capBlock(c);
        return `<article class="capnode ${own ? 'own' : why && !why.startsWith('No capability') ? 'locked' : ''}"><i>${i + 1}</i><div><h3>${esc(c.name)}</h3><p class="sub">${esc(c.text)}</p>${own ? '<span class="pill good">Built</span>' : why ? `<em class="why">${esc(why)}</em>` : btn('Build', 'cap', c.id, 'sm gold')}</div></article>`; }).join('')}</section>`).join('')}</div>`;
  },
  creds() {
    const S = G.S;
    return `<header class="ph"><div><h1>Certifications</h1><p>Quality and security credentials cost real money and months of work, and evaluators reward them on the bids where they matter. Each one shows up by name in a bid's win-chance breakdown.</p></div></header>
      <div class="list">${A.CREDS.map(c => { const st = A.credStatus(c.id), why = A.credBlocker(c);
        return `<article class="opp"><div><h3>${esc(c.name)}</h3><p class="sub">${esc(c.blurb)}</p><p class="sub">${money(c.cost)} for consultants and the audit · about ${Math.round(c.days / 30)} months · needs ${c.minHeads}+ employees${c.minTtm ? ` and ${moneyShort(c.minTtm)} yearly revenue` : ''}.</p>
          <div class="acts">${st ? (st.status === 'held' ? '<i class="tag good">Certified</i>' : `<i class="tag gold">Audit ${day(st.done)}</i>`) : why ? `<em class="why bad">${esc(why)}</em>` : btn('Start for ' + money(c.cost), 'cred', c.id, 'gold sm')}</div></div></article>`; }).join('')}</div>`;
  },
  lead() { return (UI as any).leadView ? (UI as any).leadView() : ''; },
  hire() {
    if ((UI as any).hireView) return (UI as any).hireView(); // the hiring menu (src/ui/os-hire.ts)
    const S = G.S, o = { ...office(), seats: A.totalSeats() }, free = o.seats - seatsUsed();
    const f = HIRE_FORM || (HIRE_FORM = { fn: (S.contracts.find(c => contractCoverage(c).cov < 1)?.lcats[0].fn) || 'swe', level: 'mid', clearance: 'None', mode: 'remote', posting: 'boards', salary: 0 });
    if (!f.title) f.title = A.defaultTitle(f.fn, f.level);
    const dept = HIRE_DEPT || (A.DEPARTMENTS.find(d => d.fns.includes(f.fn)) || A.DEPARTMENTS[0]).id;
    const D = A.DEPARTMENTS.find(d => d.id === dept);
    const lvName = id => levelOf(id).name;
    roleCss();
    const catalog = `<section class="card"><h2>Position catalog</h2><p class="sub">Every job does something different. Titles are grouped by role: what the role adds, and a rough target for what a typical hire delivers. Pay is the market midpoint with no clearance. Senior roles only apply to companies with enough reputation. Juniors need direction from a self-directed teammate at mid-level or above.</p>
      <div class="tabs">${A.DEPARTMENTS.map(d => `<button class="${d.id === dept ? 'on' : ''}" data-act="hiredept" data-id="${d.id}">${d.name}</button>`).join('')}</div>
      ${catalogHTML(D, f)}</section>`;
    const mkt = marketPay(f.fn, f.level, f.clearance); if (!f.salary || f._k !== f.fn + f.level + f.clearance) { f.salary = mkt; f._k = f.fn + f.level + f.clearance; }
    const rate = reqRate({ ...f, applicants: [] });
    const sel = (k, opts) => `<select data-act="reqf" data-id="${k}">${opts.map(([v, l]) => `<option value="${v}" ${f[k] === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
    const L = levelOf(f.level), locked = S.rep < L.rep;
    return `<header class="ph"><div><h1>Hiring</h1><p>Post a requisition and applicants trickle in. Pay above market, a better reputation, job boards and recruiters on staff all bring more of them. Resumes only hint at skill until you interview, or until a recruiter screens them. Seats free: ${free} of ${o.seats}${o.seats === 0 ? ' (home office, remote only)' : ''}.</p></div></header>
      ${staffPlan()}
      ${catalog}
      <section class="card" id="reqform"><h2>New requisition: ${esc(f.title)}</h2><p class="sub">${esc(FUNCTIONS[f.fn].name)} · ${lvName(f.level)}</p>${briefHTML(f.fn, f.level, f.title)}<div class="reqform">
        <label>Clearance${sel('clearance', [['None', 'None'], ['Secret', 'Secret'], ['TS/SCI', 'TS/SCI']])}</label>
        <label>Work mode${sel('mode', [['remote', 'Remote'], ['hybrid', 'Hybrid'], ['onsite', 'On-site']])}</label>
        <label>Posting${sel('posting', [['free', 'Company site and LinkedIn'], ['boards', 'Job boards, $400/month'], ['agency', 'Recruiting firm, 20% fee']])}</label>
        <label>Salary offered<input type="number" step="1000" min="20000" value="${f.salary}" data-act="reqf" data-id="salary"></label>
        <div class="wide"><p class="payhint">Market for this role: ${money(mkt)}. About ${(rate * 7).toFixed(1)} applicants a week at this offer.${locked ? ` <b class="bad">${L.name} candidates want a company with reputation ${L.rep}+.</b>` : ''}</p></div>
        <div>${btn('Post requisition', 'reqopen', '', 'pri', locked)}</div></div></section>
      ${S.reqs.map(r => `<article class="req"><div class="req-head"><div><h3>${esc(titleOf(r))}</h3><p class="sub">${money(r.salary)} · ${r.mode} · ${r.clearance === 'None' ? 'no clearance' : r.clearance} · ${{ free: 'company site', boards: 'job boards', agency: 'recruiting firm' }[r.posting]} · open since ${day(r.opened)} · about ${(reqRate(r) * 7).toFixed(1)} applicants a week</p>${A.wsCount && A.wsCount('recruit') >= 1 ? `<p class="sub">${r.auto === false ? 'You are running this one yourself.' : 'Your recruiter screens applicants and makes offers to anyone rated 5 or better.'}</p>` : '<p class="sub">Hire a full-time recruiter and they will run requisitions for you.</p>'}</div><span>${A.wsCount && A.wsCount('recruit') >= 1 ? btn(r.auto === false ? 'Let recruiter run it' : 'Run it myself', 'reqauto', r.id, 'ghost sm') : ''} ${btn('Close', 'reqclose', r.id, 'ghost sm')}</span></div>
        ${r.applicants.length ? `<div class="apps">${r.applicants.map(a => {
          const ac = Math.round(acceptChance(r, a) * 100);
          return `<div class="appl"><canvas width="112" height="112" data-look="${a.id}" class="av big"></canvas><div><h4>${esc(a.name)}</h4>
            ${A.contactsText(a) ? `<p class="knows">Knows people at ${esc(A.contactsText(a))}</p>` : ''}<p>Skill ${skillGuess(a)}${a.known ? '' : ' (from resume)'} · asks ${money(a.ask)} · wants ${a.wantsMode === 'any' ? 'any mode' : a.wantsMode}${a.hub ? ' · lives in a HUBZone' : ''}</p>
            <p class="sub">Applied ${day(a.applied)}, moves on ${day(a.applied + BALANCE.people.applicantDays)}</p>
            <div class="acts" style="margin-top:6px">${a.known ? '' : btn('Interview ' + cost('interview'), 'interview', r.id + ':' + a.id, 'sm', !!S.busy)} ${a.counter ? `<span class="ctr-note">Countered: ${money(a.counter.pay)}${a.counter.sign ? ` + ${money(a.counter.sign)} sign-on` : ''}, ${a.counter.mode}, answer by ${day(a.counter.until)}</span> ${btn('Accept their terms', 'ctake', r.id + ':' + a.id, 'pri sm')} ${btn('Pass', 'cpass', r.id + ':' + a.id, 'ghost sm')}` : btn(`Offer (${ac}% yes)`, 'offer', r.id + ':' + a.id, 'pri sm')} <button class="btn ghost sm" data-os="open" data-v="web:rolodeck.web/p/p:${a.id}" title="See their Rolodeck profile before you interview">Profile</button></div></div></div>`;
        }).join('')}</div>` : `<p class="empty">No applicants yet.</p>`}</article>`).join('')}
      ${S.candidates.length ? `<section class="card"><h2>People you have met</h2>${S.candidates.map(c => `<div class="row"><div><b>${esc(c.name)}</b><small>${esc(titleOf(c))} · skill ${c.skill} · ${money(c.salary)}${A.contactsText(c) ? ` · knows people at ${esc(A.contactsText(c))}` : ''}</small></div><div class="acts" style="margin:0"><button class="btn ghost sm" data-os="open" data-v="web:rolodeck.web/p/p:${c.id}">Profile</button>${btn('Hire remote', 'hire', c.id + '|remote', 'sm')}${btn('On-site', 'hire', c.id + '|onsite', 'sm', free <= 0)}</div></div>`).join('')}</section>` : ''}
      <section class="card"><h2>Pay bands by level</h2><p class="sub">Before the function multiplier (engineering and cyber 1.15x, legal 1.25x, admin 0.75x) and clearance premium (Secret +10%, TS/SCI +25%).</p>
      <div class="bands">${LEVELS.map(l => `<div><span>${l.name}</span><i style="margin-left:${l.min / 4500}%;width:${Math.max(1.2, (l.max - l.min) / 4500)}%"></i><small>${moneyShort(l.min)}${l.max !== l.min ? '–' + moneyShort(l.max) : ''}</small></div>`).join('')}</div></section>`;
  },
  office() {
    const S = G.S;
    return `<header class="ph"><div><h1>Office</h1><p>On-site and hybrid employees need a seat. Moving costs two months of rent as a deposit. Walk to your office in World mode.</p></div></header>
      <div class="offices">${OFFICES.map(o => `<article class="off ${S.office === o.id ? 'on' : ''}"><img alt="" class="offthumb" src="assets/scenes/${o.id === 'home' ? 'apartment' : 'office_' + o.id}.webp" onerror="this.remove()"><h3>${o.name}</h3><p class="sub">${o.desc}</p><p><b>${o.price ? money(o.price) + ' to buy' : o.rent ? money(o.rent) + '/month' : 'Free'}</b>${o.price ? ` · ${money(o.rent)}/month to run` : ''} · ${o.seats} seats</p>
        ${S.office === o.id ? '<span class="pill good">Current office</span>' : btn(o.price ? `Buy (${money(o.price)})` : o.rent ? `Lease (${money(o.rent * 2)} deposit)` : 'Move back home', 'lease', o.id, 'pri')}</article>`).join('')}</div>
      ${officeHoursCard()}
      <section class="card dress"><h2>Work policy</h2><p class="sub">How often hybrid staff come in. More office days lift output from your build-out; looser policies make people happier.</p>${(() => { const inn = G.S.employees.filter((e: any) => e.mode !== 'remote' && e.assign !== 'bench'); if (!inn.length || G.S.office === 'home') return ''; const avg = inn.reduce((t: number, e: any) => t + A.teamTogether(e), 0) / inn.length; return `<p class="sub">Teams that come in together: +${(avg * 100).toFixed(1)}% output on average (up to +10% for a team of six in the office).</p>`; })()}<div class="dopts">${Object.entries(A.WORK).map(([k, d]: [string, any]) => `<button class="btn ${A.workPolicy() === k ? 'gold' : ''}" data-act="workpol" data-id="${k}"><b>${d.name}</b><small>${d.text}</small></button>`).join('')}</div></section>
      ${deskStyleCard()}
      <section class="card dress"><h2>Dress code</h2><p class="sub">Sets what your staff wear at the office and in front of customers.</p><div class="dopts">${Object.entries(A.DRESS).map(([k, d]: [string, any]) => `<button class="btn ${A.dressCode() === k ? 'gold' : ''}" data-act="dress" data-id="${k}"><b>${d.name}</b><small>${d.text}</small></button>`).join('')}</div></section>
      ${spacesCard()}
      ${(roleCss(), tidyCardHTML())}
      <section class="card"><h2>Build-out</h2><p class="sub">Upgrades for your current office. They stay behind if you move.${A.amenityList().length ? ` Upkeep now ${money(A.amenityList().reduce((a, x) => a + x.upkeep, 0))} a month.` : ''}</p>
        <div class="amens">${A.AMENITIES.map(a => { const why = A.amenityBlock(a), own = A.hasAmenity(a.id); return `<article class="amen ${own ? 'own' : ''}"><h3>${esc(a.name)}</h3><p class="sub">${esc(a.text)}</p><p class="price"><b>${money(a.cost)}</b> + ${money(a.upkeep)}/mo</p>${own ? '<span class="pill good">Installed</span>' : why && !why.startsWith('Costs') ? `<em class="why">${esc(why)}</em>` : btn('Build it', 'amen', a.id, 'sm', !!why)}</article>`; }).join('')}</div></section>
      <section class="card"><h2>Branch offices</h2>${A.branchList().length ? `<ul class="gaps">${A.branchList().map(b => `<li><b>${esc(A.cityOf(b.city).name)}</b>: ${b.seats} seats, ${money(b.rent)} a month, open since ${day(b.opened)}</li>`).join('')}</ul>` : '<p class="empty">No branches yet. Fly to another city and visit its commercial realty office to lease one. A branch adds seats, helps you win with local buyers, and saves hotel bills.</p>'}</section>`;
  },
  acq() {
    const S = G.S;
    if (ttm() < BALANCE.acquisitions.unlockTtm) return `<header class="ph"><div><h1>Acquisitions</h1><p>Locked until your trailing 12-month revenue reaches $2M. You are at ${moneyShort(ttm())}.</p></div></header>`;
    return `<header class="ph"><div><h1>Acquisitions</h1><p>Buying a firm brings its people, a contract and past performance at once. Diligence finds overstated revenue, contracts that need the agency's approval, and key people about to walk, and the price comes down to match. A seller note pays 70% at close and the rest over 12 months.</p></div></header>
      ${A.integrations().filter(I => !I.over).map(I => `<section class="card"><h2>Integrating ${esc(I.co)} <small class="sub">${I.done.length} of ${A.INTEG_TASKS.length} done · ${Math.max(0, 180 - (S.day - I.day))} days left</small></h2><div class="integ">${A.INTEG_TASKS.map(T => `<article class="${I.done.includes(T.id) ? 'done' : ''}"><b>${esc(T.name)}</b><p class="sub">${esc(T.text)}</p>${I.done.includes(T.id) ? '<span class="pill good">Done</span>' : btn(`Do it (${moneyShort(T.cost)})`, 'integ', I.co + '|' + T.id, 'sm', S.cash < T.cost)}</article>`).join('')}</div></section>`).join('')}
      ${A.sellerNotes().length ? `<section class="card"><h2>Seller notes</h2><ul class="gaps">${A.sellerNotes().map(n => `<li><b>${esc(n.co)}</b>: ${money(n.left)} left, ${money(n.mo)} a month</li>`).join('')}</ul></section>` : ''}
      ${S.acqTargets.length ? `<div class="list">${S.acqTargets.map(t => `<article class="opp acqt"><div><h3>${esc(t.name)}</h3><p class="sub">${t.size} employees · ${FUNCTIONS[t.domain].name} · mostly ${agency(t.agency).name}</p><p>${t.cert ? tag(t.cert, 'good') : ''}</p></div>
        <div class="opp-side"><strong>${moneyShort(t.price)}<small> asking</small></strong><span class="sub">${moneyShort(t.rev)} revenue · ${(t.price / t.rev).toFixed(2)}x</span><span class="acq-acts">${(t as any).dd ? '' : btn(`Run diligence (${moneyShort(A.ddQuote(t.id))})`, 'acqdd', t.id, 'sm ghost', S.cash < A.ddQuote(t.id))}${btn(S.cash < t.price ? `Need ${moneyShort(t.price - S.cash)} more` : 'Buy with cash', 'acquire', t.id, 'gold sm', S.cash < t.price)}${btn(`Seller note: ${moneyShort(Math.round(t.price * 0.7))} now`, 'acqnote', t.id, 'sm', S.cash < Math.round(t.price * 0.7))}</span></div>
        ${(t as any).dd ? `<ul class="acq-dd">${(t as any).dd.f.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p class="sub acq-dd">No diligence yet. The deck looks great. Decks always do.</p>`}</article>`).join('')}</div>` : '<p class="empty big">No firms for sale right now. Brokers call every couple of weeks.</p>'}`;
  },
  homes() { return homesView(); },
  me() {
    const S = G.S, p = S.player, bg = BACKGROUNDS.find(b => b.id === p.bg), nx = nextEnergyTier(S.fitness);
    const curve = BALANCE.energy.curve;
    return `<header class="ph"><div><h1>${esc(p.name)}</h1><p>Founder and CEO · ${bg.name} background · clearance ${p.clearance} · ${p.certs.map(c => hasCert(c) ? c : c + ' (expired)').join(', ')}</p></div><div class="ph-act">${btn('Change your look', 'wardrobe', '')}</div></header>
      ${scheduleCard()}
      ${lifeCard()}
      ${arcadeCard()}
      <section class="card money"><h2>Your money</h2><div class="figs">${kpi('Personal account', usd(A.personal()), 'Yours, separate from the company')}${kpi('Company cash', usd(S.cash), 'What the business can spend')}${kpi('Your ownership', Math.round((S.ownership ?? 1) * 100) + '%', S.ownership < 1 ? 'Partners own the rest' : 'All yours')}</div>
      ${A.portfolio().length || A.holdings().length ? `<h3 class="mini">Real estate${A.holdings().length ? `, ${usd(A.equity())} equity in rentals` : ''}</h3>${A.portfolio().map(r => `<div class="re"><span>Condo in ${esc(r.name)}</span><span>Paid ${usd(r.paid)}</span><b>Worth ${usd(r.value)}</b></div>`).join('')}${A.holdings().map(h => `<div class="re"><span>${esc(h.name)}<small class="sub"> ${h.occ >= 1 ? 'fully leased' : h.occ > 0 ? Math.round(h.occ * 100) + '% leased' : 'vacant'}, ${usd(h.rentMo)}/mo rent</small></span><span>Owe ${usd(h.loan)}</span><b>Worth ${usd(h.value)}</b>${btn('Sell', 'sellprop', h.id)}</div>`).join('')}` : ''}
        ${A.holdings().length ? '' : '<p class="sub">Investment property: visit a realty office in any city to buy rentals or a small office building with a mortgage.</p>'}
        <p class="sub">Pay yourself whenever you like. It is an owner distribution: no effect on profit, but the cash leaves the company. Coffee, meals, cars and club dues come out of your personal account first.</p>
        <div class="acts payrow">${[1000, 5000, 25000, 100000].map(v => btn('Pay yourself ' + moneyShort(v), 'payme', v, '', S.cash < v)).join(' ')}</div>
        ${(S.plog || []).length ? `<table class="fin"><tbody>${S.plog.slice(-6).reverse().map(t => `<tr><td>${day(t.d)}</td><td>${esc(t.m)}</td><td class="num ${t.amt < 0 ? '' : 'good'}">${usd(t.amt)}</td></tr>`).join('')}</tbody></table>` : ''}</section>
      <div class="cols"><section class="card me"><canvas width="340" height="440" data-look="me" class="portrait"></canvas>
        <div><h2>Skills</h2>${Object.keys(SKILL_NAMES).map(k => `<div class="skill"><span>${SKILL_NAMES[k]}</span><div class="pips">${Array.from({ length: 10 }, (_, i) => `<i class="${i < p.skills[k] ? 'on' : ''}"></i>`).join('')}</div><small>${Math.round(p.xp[k])}/${p.skills[k] * 30} XP</small></div><div class="perks">${A.perksFor(k).map(pk => `<span class="perk ${A.hasPerk(pk.id) ? 'on' : ''}" title="${esc(pk.text)}${p.skills[k] < pk.at && A.careerPicked(pk.id) ? ' (unlocked early with a career pick)' : ''}"><b>${p.skills[k] < pk.at && A.careerPicked(pk.id) ? '★' : pk.at}</b>${esc(pk.name)}</span>`).join('')}</div>`).join('')}
        <p class="sub">Skills grow with practice and courses. Each one unlocks a perk at levels 3, 6 and 9: hover a perk to see what it does.</p>
        <p class="sub">Perk: ${bg.perk}.</p>
        <h2 class="mt">Fitness</h2><p class="sub">Max energy ${S.maxEnergy}. Fitness ${S.fitness.toFixed(1)}, workout streak ${S.streak || 0} day${S.streak === 1 ? '' : 's'}. ${nx ? `Reach fitness ${nx.at} for ${nx.energy} max energy.` : 'Peak conditioning.'} Streaks of 3 and 14 days count extra; two days off and fitness starts to slip.</p>
        ${homeGymLine()}
        <div class="fitline" aria-hidden="true">${curve.slice(1).map(([f, e]) => `<i class="${S.fitness >= f ? 'on' : ''}" style="height:${20 + e / 6}%" title="Fitness ${f}: ${baseEnergy() + e} energy"></i>`).join('')}</div></div></section>
      <section class="card"><h2>Things you can do from your desk</h2>
        <div class="acts col">
        ${S.registered ? '' : btn('Register in SAM ' + cost('register'), 'do', 'register', 'gold')}
        ${btn('Post on LinkedIn ' + cost('linkedin'), 'do', 'linkedin')}
        ${btn('Do the bookkeeping ' + cost('books'), 'do', 'books')}
        ${Object.keys(SKILL_NAMES).map(k => btn(`Course: ${SKILL_NAMES[k]} ` + cost('course', '$300'), 'course', k)).join('')}
        </div><p class="sub">Out in the world: the gym builds max energy (or furnish a home gym in build mode), the coffee shop is for networking, the Federal Center hosts industry days on weekdays.</p></section></div>`;
  },
  ach() {
    const S = G.S, n = Object.keys(S.achievements).length, PT: Record<string, string> = Object.fromEntries(A.pastTrophies().map(x => [x.id, x.company]));
    return `<header class="ph"><div><h1>Achievements</h1><p>${n} of ${ACHIEVEMENTS.length} unlocked. Each one adds a point of reputation.${(() => { const P = A.pastTrophies(); const all = new Set([...Object.keys(S.achievements), ...P.map(x => x.id)]).size; return P.length ? ` Across your whole career: ${all} of ${ACHIEVEMENTS.length}.` : ''; })()}</p></div></header>
      <div class="achs">${ACHIEVEMENTS.map(a => `<article class="ach ${S.achievements[a.id] ? 'on' : PT[a.id] ? 'past' : ''}"><div class="medal">${svgIc(APPS.find(x => x.id === 'ach').ic)}</div><div><h3>${a.name}</h3><p class="sub">${a.how}${!S.achievements[a.id] && PT[a.id] ? ` · earned with ${esc(PT[a.id])}` : ''}${S.achievements[a.id] ? ` · unlocked ${dateLabel(S.achievements[a.id], { month: 'short', day: 'numeric', year: 'numeric' })}` : PT[a.id] ? '' : a.prog ? (([n, g]) => { const f = (a as any).fmt || (x => x.toLocaleString()); return ` · ${f(Math.min(n, g))} of ${f(g)}`; })(a.prog(S)) : ''}</p></div></article>`).join('')}</div>${(() => { const L = A.quirkLog(); return `<section class="card" style="margin-top:16px"><h2>Office moments <small class="sub">${L.seen.length} of ${L.total} seen · +1 reputation at ${(Math.floor(L.seen.length / 10) + 1) * 10}</small></h2><p class="sub">${L.seen.length ? L.seen.map(esc).join(' · ') : 'None yet. They pop up as you run the company.'}</p></section>`; })()}`;
  },
  partners() {
    const S = G.S, O = A.PARTNER_OUTINGS;
    const rows = A.PRIME_PROFILES.map(p => ({ p, r: A.prel(p.co) })).sort((a, b) => b.r - a.r);
    return `<header class="ph"><div><h1>Partners</h1><p>The big primes win the large contracts and need small businesses on their teams. Their growth executives decide who gets the work share. Spend time with them: a call keeps you on their radar, a lunch or a round of golf builds real trust. Relationships cool off after three quiet weeks.</p></div></header>
      ${A.openDecisions().map(d => `<section class="card decision"><h2>${esc(d.title)}</h2><p>${esc(d.text)}</p><div class="dopts">${d.options.map((o, i) => `<button class="btn ${i ? '' : 'gold'}" data-act="decide" data-id="${d.id}|${i}"><b>${esc(o.label)}</b><small>${esc(o.note)}</small></button>`).join('')}</div><p class="sub">Answer by ${day(d.until)}.</p></section>`).join('')}
      ${(() => { const mp = (S as any).mpp, ex = (S as any).exclusive; const ls: string[] = []; if (mp && mp.until > S.day) ls.push(`<b>SBA mentor:</b> ${esc(mp.co)} until ${day(mp.until)}. Team with them on a bid for a joint-venture bonus (+4 win). Their mentors coach two of your people each month.`); if (ex && ex.until > S.day) ls.push(`<b>Exclusive with</b> ${esc(ex.co)} until ${day(ex.until)}.`); return ls.length ? `<section class="card"><h2>Agreements</h2>${ls.map(l => `<p>${l}</p>`).join('')}</section>` : ''; })()}
      <div class="tiers">${A.TIERS.map(t => `<div><b>${t.at}+ ${t.name}</b><span>${t.perk}</span></div>`).join('')}</div>
      ${hostCard()}
      <div class="partners">${rows.map(({ p, r }) => {
        const t = A.tierOf(r), met = S.partners?.[p.co]?.met || 0, seen = S.partners?.[p.co]?.touch === S.day;
        const acts = Object.entries(O).filter(([k]) => ['call', 'lunch', 'golf', 'dinner'].includes(k)).map(([k, o]) => btn(`${o.label}${o.cost ? ' ' + money(o.cost) : ''}`, 'partner', p.co + '|' + k, k === 'call' ? 'sm ghost' : 'sm', r < o.min || seen || !!S.busy, `title="${o.why} ${o.e} energy, ${o.h}h.${r < o.min ? ' Needs relationship ' + o.min + '.' : ''}"`)).join('');
        return `<article class="partner"><canvas width="96" height="96" data-look="exec:${esc(p.co)}" class="av big"></canvas>
          <div class="pinfo"><h3>${esc(p.exec)}</h3><p class="sub">${esc(p.title)}, <b>${esc(p.co)}</b> · ${p.size}</p>${(() => { const t = towerFor(p.co); return t ? `<p class="sub">Office: ${esc(t.name)} <button class="btn sm ghost" data-act="gpsto" data-id="${t.id}">Drive there</button></p>` : ''; })()}<p class="sub">Focus: ${p.focus}${met >= 2 ? `. Loves ${p.likes === 'golf' ? 'golf' : p.likes === 'dinner' ? 'a long dinner' : 'a working lunch with real data'}.` : met ? '. Meet once more to learn what they enjoy.' : ''}</p>
          <div class="pbar"><i style="width:${r}%"></i></div><p class="sub"><b>${t.name}</b> · relationship ${Math.round(r)}${seen ? ' · seen today' : ''}</p>
          <div class="acts">${acts}${hostBtn(p.co, r, seen)}${['call', 'lunch', 'golf', 'dinner'].filter(k => r >= O[k].min).length ? sendSel('p:' + (r >= 10 ? 'lunch' : 'call'), p.co, seen) : ''}</div></div></article>`;
      }).join('')}</div>`;
  },
  rivals() {
    const S = G.S, rs = A.rivals().slice().sort((a, b) => b.rev - a.rev);
    const mine = ttm();
    const rows = rs.map(r => {
      const vs = r.beatYou || r.lostToYou ? `${r.lostToYou}–${r.beatYou}` : '';
      const bucket = r.rev >= 1e8 ? 'Over $100M' : r.rev >= 3e7 ? '$30M–$100M' : r.rev >= 1e7 ? '$10M–$30M' : r.rev >= 3e6 ? '$3M–$10M' : 'Under $3M';
      return `<tr><td><b>${esc(r.name)}</b>${r.since ? ' <i class="tag good">New</i>' : ''}${r.cert ? ` <i class="tag">${esc(r.cert)}</i>` : ''}</td><td>${esc(agency(r.focus).name)}</td><td class="num">${bucket}</td>
        <td class="str"><div class="meter"><i style="width:${Math.round(r.str)}%"></i></div><small>${Math.round(r.str)}</small></td><td class="num">${r.wins}</td><td class="num">${vs ? `<b class="${r.lostToYou >= r.beatYou ? 'good' : 'bad'}">${vs}</b>` : '<small>never met</small>'}</td></tr>`;
    }).join('');
    const nem = rs.filter(r => r.beatYou).sort((a, b) => b.beatYou - a.beatYou)[0];
    return `<header class="ph"><div><h1>Competitors</h1><p>The firms you keep running into. Strong ones defend their incumbent work harder, and they get stronger every time they beat you. Beating an incumbent takes its revenue and knocks its strength down. Revenue is an estimate from public award data.</p></div></header>
      ${nem ? `<section class="card"><h2>Your nemesis: ${esc(nem.name)}</h2><p>They have beaten you ${nem.beatYou} time${nem.beatYou > 1 ? 's' : ''}${nem.lostToYou ? ` and lost to you ${nem.lostToYou}` : ''}. They mostly work ${esc(agency(nem.focus).name)}. Map the competition on a pursuit and do a solution workshop to ghost them.</p></section>` : ''}
      <section class="card scroll"><table class="fin rivals"><thead><tr><th>Firm</th><th>Main customer</th><th class="num">Revenue</th><th>Strength</th><th class="num">Awards</th><th class="num" title="Your wins against them, then theirs against you">You vs. them</th></tr></thead><tbody>
      <tr class="you"><td><b>${esc(S.player.company)}</b> (you)</td><td>–</td><td class="num">${moneyShort(mine)}</td><td></td><td class="num">${S.stats.wins}</td><td></td></tr>${rows}</tbody></table></section>`;
  },
  guide() {
    const g = GUIDE[GUIDE_T] || GUIDE.win, live = guideLive(GUIDE_T);
    const tabs = Object.entries(GUIDE).map(([k, v]) => `<button class="tab ${k === GUIDE_T ? 'on' : ''}" data-act="guidetab" data-id="${k}">${v.name}</button>`).join('');
    const ordered = GUIDE_T === 'win';
    const steps = g.steps.map(([h, p], i) => `<li class="gstep">${ordered ? `<span class="gn">${i + 1}</span>` : ''}<div><h3>${h}${live[i] ? ` <i class="tag">${live[i]} now</i>` : ''}</h3><p>${p}</p></div></li>`).join('');
    return `<header class="ph"><div><h1>Guide</h1><p>${g.intro}</p></div><div class="ph-act"><button class="btn" data-tut="restart" title="Walk through the basics again, with arrows">Restart the tutorial</button></div></header><div class="tabs">${tabs}</div><section class="card"><${ordered ? 'ol' : 'ul'} class="guide ${ordered ? 'seq' : ''}">${steps}</${ordered ? 'ol' : 'ul'}></section>`;
  },
  log() {
    const L = G.S.log, good = L.filter(l => l.kind === 'good'), bad = L.filter(l => l.kind === 'bad');
    if (!L.length) return `<header class="ph"><div><h1>Activity log</h1></div></header><p class="empty big">Nothing has happened yet. Wins, hires, payments and problems are recorded here as they happen.</p>`;
    const pool = LOG_F === 'good' ? good : LOG_F === 'bad' ? bad : L, pages = Math.max(1, Math.ceil(pool.length / LOG_PAGE));
    if (LOG_P >= pages) LOG_P = pages - 1;
    const pg = pagerHTML('logp', LOG_P, pages, pool.length, LOG_PAGE, 'entries');
    return `<header class="ph"><div><h1>Activity log</h1><p>Everything that happened at the company, newest first.</p></div></header>
      ${chips('logf', LOG_F, [['all', 'Everything', L.length], ['good', 'Good news', good.length], ['bad', 'Problems', bad.length]])}${pg}
      <section class="card">${pool.length ? pool.slice(LOG_P * LOG_PAGE, (LOG_P + 1) * LOG_PAGE).map(logRow).join('') : '<p class="empty">Nothing in this view.</p>'}</section>${pg}`;
  },
};
function logRow(l) { return `<div class="log ${l.kind}"><time>${day(l.day)}</time><p>${esc(l.text)}</p></div>`; }

// Management work you do yourself from the desk: [energy, hours, what you are doing]
const ADMIN = {
  track: [2, 0.25, 'Reading the opportunity'], pursue: [4, 0.5, 'Bid/no-bid decision'], submit: [5, 0.5, 'Submitting the proposal'],
  decide: [5, 0.5, 'Partner call'], hire: [6, 1, 'Onboarding a new hire'], offer: [5, 0.5, 'Making an offer'],
  reqopen: [4, 0.5, 'Writing a job posting'], hiredept: [4, 0.5, 'Writing a job posting'], bonus: [2, 0.25, 'Bonus paperwork'], bonusall: [3, 0.5, 'Bonus paperwork'],
  payme: [2, 0.25, 'Moving money'], rebalance: [6, 1, 'Reshuffling staff'], lease: [8, 1.5, 'Signing a lease'], stReg: [6, 1, 'State registration paperwork'],
  stCert: [8, 1.5, 'Certification paperwork'], acquire: [10, 2, 'Acquisition talks'], acqnote: [10, 2, 'Acquisition talks'], acqdd: [6, 1, 'Diligence calls'], integ: [8, 1.5, 'Integration work'], cred: [8, 1.5, 'Certification paperwork'], amen: [4, 0.5, 'Office build-out'],
  loan: [6, 1, 'Loan paperwork'], payoff: [2, 0.25, 'Paying off a loan'], issue: [6, 1, 'Sorting out a people issue'], factor: [3, 0.5, 'Invoice financing'],
  ctake: [5, 0.5, 'Agreeing terms with a candidate'], en: [8, 1, 'Answering an evaluation notice'], protest: [6, 1, 'Briefing outside counsel'], applyveh: [10, 2, 'Vehicle application'], cap: [6, 1, 'Planning a new capability'], dress: [3, 0.5, 'Writing a dress code memo'], xtrain: [4, 0.5, 'Setting up training'],
};
let CLICK_ROOT: HTMLElement = null;
/** Scroll the app that was clicked back to the top (the dock pane, or an OS window). */
function paneTop() { const el = CLICK_ROOT || document.getElementById('pane'); if (el) el.scrollTop = 0; }
export function onDeskClick(ev) {
  const b = ev.target.closest('[data-act]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
  const id = b.dataset.id, a = b.dataset.act, S = G.S, before = APP;
  CLICK_ROOT = b.closest('[data-scroll]') || document.getElementById('pane');
  if (phoneMode() && (LAPTOP_ACTS.has(a) || (a === 'app' && !PHONE_APPS.has(id)))) { A.toast(PHONE_NO, 'bad'); return; }
  const adm = ADMIN[a]; if (adm) { const r = A.adminTask(adm[2], adm[0], adm[1]); if (r) { A.toast(r, 'bad'); renderDesk(); return; } }
  if ((UI as any).propAct && (UI as any).propAct(a, id, b)) { afterAction(); return; } // proposal pages and crews (os-proposals.ts)
  if ((UI as any).hireAct && (UI as any).hireAct(a, id, b)) { afterAction(); return; } // hiring menu and leadership (os-hire.ts)
  switch (a) {
    case 'cpick': { const r = A.pickCareerPerk(id); if (r) A.toast(r, 'bad'); else { const p = A.PERKS.find(x => x.id === id); A.toast(`Perk unlocked: ${p.name}`, 'trophy' as any); } renderDesk(); return; }
    case 'dashedit': DASH_EDIT = !DASH_EDIT; renderDesk(); return;
    case 'dashhide': { const h = dashHidden(), k = id; localStorage.setItem('govcon-dash-hide', JSON.stringify(h.includes(k) ? h.filter(x => x !== k) : [...h, k])); renderDesk(); return; }
    case 'app': APP = id; if (id === 'team' && TEAM_F.startsWith('one:')) TEAM_F = 'all'; if (osOn()) { (UI as any).osOpenDesk(id); return; } paneTop(); break;
    case 'jump': openJump(); return;
    case 'phone': if (phoneOverlay()) closeOverlay(); else openPhone(); return;
    case 'gpsto': UI.gpsTo(id); return;
    case 'do': doAction(id); break;
    case 'life': doAction('life', id); break;
    case 'lifestep': doAction('lifeStep', id); break;
    case 'research': doAction('research', id); break;
    case 'industry': doAction('industryDay', id); break;
    case 'track': { const o = S.opps.find(x => x.id === id); if (o) { o.tracked = true; A.log(`You added ${o.title} to your pursuits.`); } break; }
    case 'pipetab': PIPE = id; PIPE_ST = ''; break;
    case 'autonomy': { const [eid, on] = id.split('|'); const r = A.setAutonomy(eid, on === '1'); if (r) A.toast(r, 'bad'); break; }
    case 'guidetab': GUIDE_T = id; paneTop(); break;
    case 'meet': doAction('meet', id); break;
    case 'zoom': doAction('zoom', id); break;
    case 'partner': doAction('partner', id); break;
    case 'movehome': { const before = A.myHome().id + A.myHome().own; doAction('moveHome', id); if (A.myHome().id + A.myHome().own !== before) (UI as any).afterHomeMove(); break; }
    case 'host': doAction('host', id); break;
    case 'homegym': UI.openGym && UI.openGym('home'); return;
    case 'decide': { const [i, c] = id.split('|'); { const g = A.openDecisions().find(x => x.id === i) as any; if (g?.kind === 'gala' && +c === 0 && !qgOff() && (G.S as any).energy >= 25) { playQG('room', g.title, m => { const r = A.decide(i, 0, m); if (r) A.toast(r, 'bad'); }); break; } } const d = A.openDecisions().find(x => x.id === i), cost = d?.options[+c]?.cost; const r = (cost ? A.adminTask(d!.title, cost[0], cost[1]) : '') || A.decide(i, +c); if (r) A.toast(r, 'bad'); break; }
    case 'rfi': doAction('rfi', id); break;
    case 'solution': doAction('solution', id); break;
    case 'sole': doAction('soleSource', id); break;
    case 'pursue': pursue(id); if (S.props.some(p => p.opp.id === id)) APP = 'props'; break;
    case 'write': doAction('writeProp', id); break;
    case 'review': doAction('review', id); break;
    case 'qa': doAction('qa', id); break;
    case 'submit': submitProp(id); break;
    case 'drop': dropProp(id); break;
    case 'price': setPrice(id, b.dataset.v); break;
    case 'deliver': doAction('deliver', id); break;
    case 'rebut': doAction('rebut', id); break;
    case 'hire': { const [cid, m] = id.split('|'); hire(cid, m); break; }
    case 'fire': (globalThis as any).__showFire ? (globalThis as any).__showFire(id) : fire(id); break;
    case 'chore': { const err = A.doChore(id); if (err) A.toast(err, 'bad'); break; }
    case 'vendor': A.setVendor(id, !A.vendorOn(id)); break;
    case 'rep': REPORT_I = +id; break;
    case 'seat': A.setSeat(A.founderSeat() === id ? '' : id); break;
    case 'unarea': { const [eid, a] = id.split('|'); const e = S.employees.find(x => x.id === eid); if (e) A.setAreas(eid, ((e as any).areas || []).filter(x => x !== a)); break; }
    case 'bonus': { const [eid, amt] = id.split('|'); A.bonus(eid, +amt); break; }
    case 'payme': A.payOwner(+id); break;
    case 'sellprop': { const r = A.sellProperty(id); if (r) A.toast(r, 'bad'); break; }
    case 'bonusall': A.bonusEveryone(+id); break;
    case 'rebalance': { const r = A.rebalanceStaff(); UI.toast && UI.toast(r.freed || r.filled ? `Moved ${r.freed} off overstaffed contracts, filled ${r.filled} seats` : 'Staffing already balanced'); break; }
    case 'lease': leaseOffice(id); break;
    case 'stReg': { const r = A.registerState(id); if (r) A.toast(r, 'bad'); break; }
    case 'stCert': { const r = A.applyStateCert(id); if (r) A.toast(r, 'bad'); break; }
    case 'acquire': acquire(id); break;
    case 'acqnote': acquire(id, true); break;
    case 'integ': { const [co, t] = String(id).split('|'); const r = A.integrate(co, t); if (r) A.toast(r, 'bad'); break; }
    case 'acqdd': { const r = A.runDiligence(id); if (r) A.toast(r, 'bad'); break; }
    case 'course': doAction('course', id); break;
    case 'fin': FIN = id; break;
    case 'cevent': { const [i, c] = id.split('|'); const r = A.resolveCEvent(i, +c); if (r) A.toast(r, 'bad'); break; }
    case 'cred': { const r = A.startCred(id); if (r) A.toast(r, 'bad'); break; }
    case 'amen': A.buyAmenity(id); break;
    case 'autoon': A.setAutopilot('on', !A.autopilot().on); break;
    case 'teamf': TEAM_F = id; TEAM_P = 0; break;
    case 'teamp': TEAM_P = Math.max(0, +id); break;
    case 'ctrf': CTR_F = id; CTR_P = 0; if (APP !== 'contracts') { APP = 'contracts'; paneTop(); } break;
    case 'ctrp': CTR_P = Math.max(0, +id); paneTop(); break;
    case 'logf': LOG_F = id; LOG_P = 0; break;
    case 'logp': LOG_P = Math.max(0, +id); paneTop(); break;
    case 'pipestg': PIPE_STG = id; break;
    case 'pipest': PIPE_ST = id; break;
    case 'pipeall': PIPE_ALL = !PIPE_ALL; break;
    case 'cap': { const r = A.buildCap(id); if (r) A.toast(r, 'bad'); break; }
    case 'loan': { const [t, v] = id.split('|'); const r = A.takeLoan(t, +v); if (r) A.toast(r, 'bad'); break; }
    case 'payoff': { const r = A.payoffLoan(id); if (r) A.toast(r, 'bad'); break; }
    case 'issue': { const [i, c] = id.split('|'); const r = A.resolveIssue(i, +c); if (r) A.toast(r, 'bad'); break; }
    case 'factor': { const m = A.factorInvoices(id || undefined); if (m) A.toast(m, 'bad'); break; }
    case 'mg': openMinigame(id); return;
    case 'finday': FIN_DAY = FIN_DAY === +id ? null : +id; break;
    case 'applyveh': applyForVehicle(id); APP = 'pipe'; break;
    case 'reqopen': if (HIRE_FORM) openReq({ ...HIRE_FORM, salary: Math.max(20000, +HIRE_FORM.salary || 0) }); break;
    case 'reqclose': closeReq(id); break;
    case 'hiredept': HIRE_DEPT = id; break;
    case 'quirk': UI.showQuirk && UI.showQuirk(); return;
    case 'dress': A.setDressCode(id); break;
    case 'workpol': A.setWorkPolicy(id); break;
    case 'deskstyle': { const r = A.setDeskStyle(id); if (r) A.toast(r, 'bad'); break; }
    case 'eotm': { const r = A.giveEotm(id); if (r) A.toast(r, 'bad'); break; }
    case 'anniv': { const r = A.recognizeAnniv(id); if (r) A.toast(r, 'bad'); break; }
    case 'promolead': { const r = A.promote(id); if (r) A.toast(r, 'bad'); break; }
    case 'tzflex': A.setTzFlex(id === '1'); break;
    case 'ohours': { const [f, d] = id.split('|'); A.setOfficeHours(f, +d); break; }
    case 'sched': { const [f, d] = id.split('|'); A.setSched(f, +d); break; }
    case 'pipeview': PIPE_VIEW = id; try { localStorage.setItem('govcon-pipeview', id); } catch {} break;
    case 'wardrobe': UI.openWardrobe && UI.openWardrobe(); return;
    case 'pickpos': { const P = A.POSITIONS.find(x => x.id === id); if (P && HIRE_FORM) { Object.assign(HIRE_FORM, { fn: P.fn, level: P.level, title: P.title, salary: 0 }); HIRE_DEPT = (A.DEPARTMENTS.find(d => d.fns.includes(P.fn)) || {}).id || HIRE_DEPT; setTimeout(() => document.getElementById('reqform')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 30); } break; }
    case 'compIntel': doAction('compIntel', id); break;
    case 'autostaff': A.setAutoStaff((S as any).autoStaff === false); break;
    case 'reqauto': { const r = S.reqs.find(x => x.id === id); if (r) A.setReqAuto(id, r.auto === false); break; }
    case 'interview': doAction('interview', id); break;
    case 'offer': { const [rid, aid] = id.split(':'); offer(rid, aid); break; }
    case 'en': { const m = A.answerEN(id); if (m) A.toast(m, 'bad'); break; }
    case 'protest': { const m = A.fileProtest(id); if (m) A.toast(m, 'bad'); break; }
    case 'ctake': { const [rid, aid] = id.split(':'); const m = A.takeCounter(rid, aid); if (m) A.toast(m, 'bad'); break; }
    case 'cpass': { const [rid, aid] = id.split(':'); A.passCounter(rid, aid); break; }
  }
  if (osOn() && APP !== before) { const to = APP; APP = before; (UI as any).osOpenDesk(to, id); }
  afterAction();
}
export function onDeskChange(ev) {
  const s = ev.target; if (!s.dataset.act) return;
  if ((UI as any).hireChange && (UI as any).hireChange(s)) { afterAction(); return; }
  if (s.dataset.act === 'assign') setAssign(s.dataset.id, s.value);
  if (s.dataset.act === 'mode') setMode(s.dataset.id, s.value);
  if (s.dataset.act === 'area' && s.value) { const e = G.S.employees.find(x => x.id === s.dataset.id); if (e) A.setAreas(e.id, [...((e as any).areas || []), s.value]); }
  if (s.dataset.act === 'send' && s.value) { const [k, t] = s.dataset.id.split('|'); const err = A.sendDelegate(s.value, k, t); if (err) A.toast(err, 'bad'); }
  if (s.dataset.act === 'auto') A.setAutopilot(s.dataset.id, s.type === 'checkbox' ? s.checked : +s.value);
  if (s.dataset.act === 'split') { const err = A.setSplit(s.dataset.id, s.value); if (err) A.toast(err, 'bad'); }
  if (s.dataset.act === 'mentor') { const err = A.setMentor(s.dataset.id, s.value); if (err) A.toast(err, 'bad'); }
  if (s.dataset.act === 'xtrain' && s.value) { const err = A.crossTrain(s.dataset.id, s.value); if (err) A.toast(err, 'bad'); }
  if ((s.dataset.act === 'teamUp' || s.dataset.act === 'keyPerson' || s.dataset.act === 'workshare') && s.value) doAction(s.dataset.act, s.dataset.id + '|' + s.value);
  if (s.dataset.act === 'reqf') { HIRE_FORM[s.dataset.id] = s.dataset.id === 'salary' ? +s.value : s.value; }
  if (s.dataset.act === 'lead') { const [k, id] = s.dataset.id.split('|'); const err = A.setLead(k, id, s.value); if (err) A.toast(err, 'bad'); }
  if (s.dataset.act === 'rule') A.setBidRule(s.dataset.id, s.type === 'checkbox' ? s.checked : +s.value);
  afterAction();
}
/** Who leads a pursuit or proposal: Auto (shows who the system picked), you, or a named person with their load. */
function leadSel(kind, x) {
  const pool = A.leadPool(kind), cur = x.lead || '', loads = A.leadLoads(kind), lab = A.leadLabel(x, kind);
  const who = A.leadPerson(x, kind), over = who && A.overloaded(who, kind);
  return `<div class="leadsel"><label><span>${kind === 'cap' ? 'Capture lead' : 'Proposal lead'}</span><select data-act="lead" data-id="${kind}|${x.id}">
    <option value="" ${!cur ? 'selected' : ''}>${esc(cur ? 'Auto' : lab)}</option><option value="you" ${cur === 'you' ? 'selected' : ''}>You (costs your energy)</option>
    ${pool.map(e => `<option value="${e.id}" ${cur === e.id ? 'selected' : ''}>${esc(e.name)}, ${esc(titleOf(e))} (${loads.get(e.id)?.length || 0} of ${A.leadSlots(e, kind)})</option>`).join('')}</select></label>
    ${over ? `<small class="warnline">${esc(who.name)} is stretched thin: ${A.leadLoad(who, kind)} leads with room for ${A.leadSlots(who, kind)}. Everything they lead slows down.</small>` : cur === 'you' ? '<small>Your team chips in, but it moves when you put in the hours.</small>' : !who && pool.length ? '<small>Everyone on the team is at capacity. Hire, or take it yourself.</small>' : ''}</div>`;
}
/** Who is on what: each lead's load against their room. */
function leadStrip(kind) {
  const pool = A.leadPool(kind); if (!pool.length) return '';
  const loads = A.leadLoads(kind), used = pool.reduce((a, e) => a + Math.min(loads.get(e.id)?.length || 0, A.leadSlots(e, kind)), 0), tot = A.totalSlots(kind);
  const ppl = [...pool].sort((a, b) => (loads.get(b.id)?.length || 0) - (loads.get(a.id)?.length || 0)).slice(0, 8);
  return `<p class="leadstrip"><b>${kind === 'cap' ? 'Capture team' : 'Proposal team'}: ${used} of ${tot} lead slots in use.</b> ${ppl.map(e => { const n = loads.get(e.id)?.length || 0, sl = A.leadSlots(e, kind); return `<span class="${n > sl ? 'bad' : n === 0 ? 'idle' : ''}">${esc(e.name)} ${n}/${sl}</span>`; }).join('')}${pool.length > 8 ? `<span class="idle">and ${pool.length - 8} more</span>` : ''}</p>`;
}
/** Dashboard: what the team did this week without you. */
function teamCard() {
  const S = G.S; if (!S.employees.length) return '';
  const wk = A.teamWeek(), fd = A.feed().filter(f => S.day - f.day <= 7).slice(0, 6);
  if (!wk.length && !fd.length) return '';
  return `<section class="card teamwk"><h2>Your team this week</h2>${wk.length ? `<ul class="twk">${wk.map(x => `<li><b>${esc(x.team)}</b><span>${esc(x.text)}</span></li>`).join('')}</ul>` : ''}
    ${fd.length ? `<h3>Done without you</h3>${fd.map(f => `<div class="log ${f.kind === 'bad' ? 'bad' : 'good'}"><time>${day(f.day)}</time><p>${esc(f.text)}</p></div>`).join('')}` : ''}</section>`;
}
/** The capture plan on a pursuit: what's done, what's left, and the two picks (teaming partner, key personnel). */
function capPlan(o) {
  const S: any = G.S, f = A.field(o), C = BALANCE.capture, step = (done, label, act = '') => `<li class="${done ? 'ok' : ''}"><i>${done ? '✓' : ''}</i><span>${label}</span>${done ? '' : act}</li>`;
  const partners = A.PRIMES.filter(co => (A.prel(co) >= 35 || ((G.S as any).mpp?.co === co && (G.S as any).mpp.until > G.S.day)) && co !== o.prime);
  const teamSel = partners.length ? `<select data-act="teamUp" data-id="${o.id}"><option value="">${o.team ? esc(o.team) : 'Pick a partner'}</option>${partners.filter(co => co !== o.team).map(co => `<option value="${esc(co)}">${esc(co)} (${Math.round(A.prel(co))})</option>`).join('')}</select>` : '<em class="why">Needs a partner at relationship 35+ (Partners app)</em>';
  const staff = S.employees.filter(e => !['admin', 'hr', 'fin', 'legal'].includes(e.fn)).sort((a, b) => b.skill - a.skill).slice(0, 12);
  const kp = o.kp && S.employees.find(e => e.id === o.kp);
  const kpSel = staff.length ? `<select data-act="keyPerson" data-id="${o.id}"><option value="">${kp ? esc(kp.name) : 'Name someone'}</option>${staff.map(e => `<option value="${e.id}">${esc(e.name)}, ${esc(FUNCTIONS[e.fn].noun)} (skill ${e.skill})</option>`).join('')}</select>` : '<em class="why">Hire someone to name</em>';
  const rfp = o.stage === 'rfp';
  return `<ul class="capplan">
    ${step((o.meets || 0) >= 2, `Learn the customer's pain points: ${Math.min(2, o.meets || 0)} of 2 meetings`)}
    ${o.tier === 'micro' ? '' : step(evalVisible(o), evalVisible(o) ? `Evaluation: ${EVAL_NAME[evalOf(o)].toLowerCase()}${evalOf(o) === 'lpta' ? ', so price aggressively' : evalOf(o) === 'tech' ? ', so quality and key personnel decide it and price barely matters' : ''}` : 'Learn how they will evaluate (one meeting)')}
    ${o.stage === 'sources' || o.rfiDone ? step(o.rfiDone, 'Answer the sources sought') : ''}
    ${step(o.compKnown, o.compKnown ? `Competition mapped: ${f.n} bidders${f.rival ? `, ${esc(f.rival)} is the incumbent` : ', no incumbent'}` : 'Map the competition', btn('Research ' + cost('compIntel'), 'compIntel', o.id, 'sm ghost'))}
    ${step(!!o.lastSolution, f.rival && o.compKnown ? 'Solution and price-to-win that ghosts the incumbent' : 'Solution and price-to-win')}
    ${step(!!o.team, o.team ? `Teamed with ${esc(o.team)}` : 'Line up a teaming partner', teamSel)}${o.team ? `<li class="ok"><i></i><span>Workshare: ${esc(o.team)} does ${Math.round((o.ws ?? 0.3) * 100)}% of the work. A bigger share makes the team stronger with evaluators; a smaller one leaves you more seats and margin.</span><select data-act="workshare" data-id="${o.id}" aria-label="Partner workshare"><option value="">Change</option>${[20, 25, 30, 35, 40, 49].map(v => `<option value="${v}">${v}% to them</option>`).join('')}</select></li>` : ''}
    ${step(!!kp, kp ? `Key personnel: ${esc(kp.name)}` : 'Name key personnel', kpSel)}
  </ul>`;
}

function quarterCard() {
  const qs = A.quarters().slice(-4); if (!qs.length) return '';
  const yr = q => `${(A as any).monthName(q.q * 3 - 2).split(' ')[0]}–${(A as any).monthName(q.q * 3)}`;
  return `<section class="card qbr"><h2>Quarterly business review</h2><div class="qtable"><div class="qr qh"><span>Quarter</span><span>Revenue</span><span>Operating margin</span><span>Bids won of decided</span><span>Hired / left</span><span>People</span></div>
    ${qs.map((q, i) => { const p = qs[i - 1], g = p && p.rev > 0 ? Math.round((q.rev / p.rev - 1) * 100) : null, m = q.rev ? Math.round(q.op / q.rev * 1000) / 10 : 0;
      return `<div class="qr"><span>${yr(q)}</span><span>${moneyShort(q.rev)}${g != null ? ` <small class="${g >= 0 ? 'up' : 'down'}">${g >= 0 ? '+' : ''}${g}%</small>` : ''}</span><span class="${m < 0 ? 'down' : ''}">${m}%</span><span>${q.bids >= 0 ? `${q.wins} of ${q.bids}` : '–'}</span><span>${q.hires >= 0 ? `${q.hires} / ${q.quits}` : '–'}</span><span>${q.heads}</span></div>`; }).reverse().join('')}</div></section>`;
}
function newsCard() {
  if (G.S.day < 8) return '';
  const n = A.weeklyNews(); if (!n.lead) return '';
  return `<section class="card paper"><header><b>The Beltway Ledger</b><small>Week ${n.week} · ${dateLabel(G.S.day, { month: 'long', day: 'numeric', year: 'numeric' })}</small></header>
    <article class="lead ${n.lead.kind}"><h2>${esc(n.lead.head)}</h2><p>${esc(n.lead.body)}</p></article>
    ${n.briefs.length ? `<div class="briefs">${n.briefs.map(s => `<article class="${s.kind}"><h3>${esc(s.head)}</h3><p>${esc(s.body)}</p></article>`).join('')}</div>` : ''}</section>`;
}
// Chores the back office has not covered: they wait on you.
function plateCard() {
  const due = A.choresDue(), S = G.S;
  if (!due.length) return '';
  return `<section class="card plate"><div class="plh"><h2>On your plate</h2><p class="sub">Back-office work nobody else covers yet. Hire for it, outsource it in Team, or do it yourself.</p></div>
    <ul>${due.map(d => `<li class="${d.overdue > 0 ? 'late' : ''}"><span><b>${esc(d.c.name)}</b><small>${d.overdue > 0 ? `${d.overdue} day${d.overdue > 1 ? 's' : ''} late` : 'Due today'} · ${d.e} energy · ${d.h} h</small></span>${btn('Do it', 'chore', d.c.id, 'sm pri', !!S.busy)}</li>`).join('')}</ul>
    ${btn('Back office options', 'app', 'team', 'sm ghost')}</section>`;
}
let REPORT_I = -1;
function reportCard(full) {
  const S: any = G.S, all = S.reports || []; if (!all.length) return '';
  const i = REPORT_I < 0 || REPORT_I >= all.length ? all.length - 1 : REPORT_I, r = all[i];
  const secs = r.sections.map(s => `<div class="rsec"><h3>${esc(s.title)}</h3>${s.lines.map(l => `<p>${esc(l)}</p>`).join('')}${s.people.length ? `<ul class="rppl">${s.people.map(p => `<li><b>${esc(p.name)}</b> ${esc(p.title)} <span class="pct">${p.pct}%</span>${p.note ? `<small>${esc(p.note)}</small>` : ''}</li>`).join('')}</ul>` : ''}</div>`).join('');
  return `<section class="card report"><div class="rhead"><h2>Weekly team report</h2><span class="sub">${A.reportLabel(r)}</span>${full && all.length > 1 ? `<span class="rnav">${btn('Older', 'rep', String(i - 1), 'sm ghost', i === 0)}${btn('Newer', 'rep', String(i + 1), 'sm ghost', i === all.length - 1)}</span>` : ''}</div>
    <div class="rgrid ${full ? '' : 'short'}">${secs}</div>${full ? '' : btn('All reports', 'app', 'team', 'sm ghost')}</section>`;
}
function backOffice() {
  const S: any = G.S, n = S.employees.length;
  const rows = A.CHORES.map(c => { const cv = A.choreCover(c), k = A.choreCost(c), need = c.need(n);
    return `<div class="tr"><span><b>${esc(c.name)}</b><small>every ${c.every === 7 ? 'week' : c.every === 14 ? 'two weeks' : 'month'}</small></span><span>${!need ? '<span class="sub">Not needed yet</span>' : cv.by ? `<span class="pill good">${esc(cv.who)}</span>` : `<span class="pill bad">You: ${k.e} energy, ${k.h} h</span>${cv.who ? `<small>${esc(cv.who)}</small>` : ''}`}</span><span class="sub">${A.WORKSTREAMS[c.team].name} team covers ${c.perCap} people per full person</span></div>`; }).join('');
  const vend = Object.entries(A.VENDORS).map(([id, v]) => { const on = A.vendorOn(id);
    return `<div class="tr"><span><b>${esc(v.name)}</b><small>${esc(v.what)}</small></span><span>${money(A.vendorCost(id))}/mo</span><span>${btn(on ? 'Cancel' : 'Sign up', 'vendor', id, on ? 'sm ghost' : 'sm pri')}</span></div>`; }).join('');
  return `<section class="card backoff"><h2>Back office</h2><p class="sub">Payroll, books, HR and admin come due on a schedule. A staffed team, an outsourced vendor or a COO handles them. Otherwise they land on your plate.</p>
    <div class="table bo">${rows}</div><h3>Outsource it</h3><div class="table bo">${vend}</div></section>`;
}
function areasHTML(e) {
  if (e.assign === 'bench' || e.assign.startsWith('c:')) return '';
  const cur = e.areas || [], left = Object.keys(A.WORKSTREAMS).filter(k => k !== 'bench' && k !== e.assign && !cur.includes(k));
  const chips = cur.map(a => `<span class="achip">+ ${esc(A.WORKSTREAMS[a].name)} <button class="linkbtn" data-act="unarea" data-id="${e.id}|${a}" aria-label="Remove">×</button></span>`).join('');
  const f = Math.round(A.focusShare(e) * 100);
  return `${chips}${cur.length < 2 ? `<select class="xtrain" data-act="area" data-id="${e.id}" title="Spread them over up to three areas. Each area gets less of their focus."><option value="">Also covers…</option>${left.map(k => `<option value="${k}">${esc(A.WORKSTREAMS[k].name)}</option>`).join('')}</select>` : ''}${cur.length ? `<small class="alt">${f}% focus on each area</small>` : ''}${A.isCOO(e) ? '<small class="alt">COO: also covers every operations area at half strength</small>' : ''}`;
}
function careerCard() {
  const t = A.careerTier(), nx = A.nextCareerTier(), needs = A.careerNeeds(), x = A.careerXp(), sk = A.careerStreak(), ch = A.challenges();
  const prog = Math.round(A.careerProgress() * 100);
  return `<section class="card career" id="career"><div class="ctier"><b>${esc(t.name)}</b><span class="sub">Career level ${x.lvl} · ${x.xp} of ${x.need} XP${sk.now ? ` · ${sk.now}-week sweep streak` : ''}</span></div>
    <div class="cbar" title="${x.xp} of ${x.need} XP"><i style="width:${(x.xp / x.need * 100).toFixed(1)}%"></i></div>
    ${nx ? `<p class="sub">Next tier: <b>${esc(nx.name)}</b> (${prog}% there)</p><ul class="needs">${needs.map(n => `<li class="${n.p >= 1 ? 'ok' : ''}">${n.p >= 1 ? '✓ ' : ''}${esc(n.label)}<small>${esc(n.have)}</small></li>`).join('')}</ul>` : '<p class="sub">You are at the top. Keep the streak going.</p>'}
    ${A.careerPicksLeft() > 0 ? `<div class="cpick"><h3>Career pick: unlock a perk early</h3><p class="sub">Reaching ${esc(t.name)} earned you ${A.careerPicksLeft() === 1 ? 'a pick' : `${A.careerPicksLeft()} picks`}. Choose any founder perk you have not unlocked yet. It is yours for good.</p><div class="cpick-l">${A.PERKS.filter(p => !A.hasPerk(p.id)).map(p => btn(`${esc(p.name)}<small>${esc(p.text)}</small>`, 'cpick', p.id, 'sm ghost')).join('')}</div></div>` : ''}
    <h3>This week's challenges</h3><div class="chal">${ch.map(c => { const p = A.challengeProgress(c); return `<div class="${c.done ? 'done' : ''}"><span>${esc(c.text)}</span><small>${c.done ? 'Done' : `${p}/${c.goal} · +${c.xp} XP`}</small><div class="cbar"><i style="width:${Math.min(100, p / c.goal * 100)}%"></i></div></div>`; }).join('') || '<p class="sub">New challenges arrive Monday.</p>'}</div>
    <p class="sub" style="margin-top:8px">Clear all three for a sweep: contacts, reputation and bonus XP, and a bigger XP multiplier each week in a row.</p></section>`;
}
/** Founder app: the people outside the company (sim/life.ts). */
function lifeCard() {
  const S = G.S as any, L = A.myLife(), st = A.nextStep(), soon = A.birthdaysSoon(14), mood = A.lifeMood();
  const who = (p) => p.rel === 'mom' || p.rel === 'dad' ? p.name : p.name;
  const age = (p) => p.born != null ? Math.max(0, Math.floor((S.day - p.born) / 365)) : null;
  const row = (p) => {
    const acts = A.LIFE_ACTS.filter(a => a.who(p) && !(p.rel === 'kid' && a.id === 'call' && (age(p) ?? 9) < 4));
    const bday = soon.find(x => x.p === p);
    return `<div class="lp"><span class="lp-who"><b>${esc(who(p))}</b><small>${p.rel === 'kid' ? `Your kid${age(p) != null ? `, ${age(p) === 0 ? 'newborn' : age(p) + ' years old'}` : ''}` : p.rel === 'partner' ? A.STATUS_NAME[L.status] : p.rel === 'mom' || p.rel === 'dad' ? 'Parent' : A.REL_NAME[p.rel]}${bday ? ` · <span class="${bday.in === 0 ? 'bad' : ''}">${bday.in === 0 ? 'birthday today' : `birthday in ${bday.in} day${bday.in === 1 ? '' : 's'}`}</span>` : ''}</small></span>
      <span class="lp-bond" title="Bond ${Math.round(p.bond)} of 100"><i style="width:${Math.round(p.bond)}%" class="${p.bond < 40 ? 'low' : p.bond >= 60 ? 'hi' : ''}"></i></span><small class="lp-word">${A.bondWord(p.bond)}</small>
      <span class="lp-acts">${acts.map(a => { const why = A.lifeBlock(p.id, a.id); return `<button class="btn sm ${a.id === 'call' ? '' : 'ghost'}" data-act="life" data-id="${p.id}|${a.id}" ${why ? `disabled title="${esc(why)}"` : `title="${a.e} energy · ${a.h >= 1 ? a.h + 'h' : Math.round(a.h * 60) + ' min'}${a.cost ? ' · $' + a.cost.toLocaleString() : ''}"`}>${a.label}</button>`; }).join('')}</span></div>`;
  };
  const crush = L.crush ? `<p class="sub">You met <b>${esc(L.crush.name)}</b> at ${esc(L.crush.where)}. Call them within three weeks or it goes cold.</p>` : '';
  return `<section class="card lifec"><h2>Family and friends <small class="sub">${A.STATUS_NAME[L.status]} · ${mood >= 62 ? 'your people have your back' : mood >= 45 ? 'could use more of you' : 'you have been a ghost'}</small></h2>
    ${A.founderOnLeave() ? `<div class="lnext"><span><b>On parental leave until ${A.dateLabel(S.leaveUntil)}</b><small>You do no work while you are out. Your team runs the company.</small></span>${btn('Come back early', 'do', 'endLeave', 'ghost')}</div>` : ''}
    <p class="sub">Bonds fade when you only work. Call, show up and remember birthdays: close bonds ease burnout every day, and a partner you ignore becomes trouble at home.</p>
    <div class="lpl">${L.ppl.map(row).join('')}</div>${crush}
    ${st ? `<div class="lnext"><span><b>${esc(st.label)}</b><small>${esc(st.why)}</small></span>${st.act ? btn(st.ok ? 'Do it' : 'Not yet', 'lifestep', st.act, st.ok ? 'gold' : 'ghost', !st.ok) : ''}</div>` : ''}</section>`;
}

function wellCard() {
  const b = A.burnout(), d = A.wellbeingNotes(), S = G.S;
  const state = b >= 85 ? 'Burned out' : b >= 60 ? 'Running on fumes' : b >= 30 ? 'Stretched' : 'Fresh';
  const tips = [];
  if (!d.lunch && S.hour < 15) tips.push('take a lunch break (11 AM to 3 PM)');
  if (!d.rec) tips.push('do something for yourself: coffee, golf, a night out');
  if (S.lastWorkout !== S.day) tips.push(A.hasHomeGym() ? 'work out, at the gym or on your home gym' : 'get to the gym');
  { const low = A.myLife().ppl.filter(p => p.bond < 40); if (low.length) tips.push(`reconnect with ${low.slice(0, 2).map(p => p.rel === 'mom' || p.rel === 'dad' ? 'your ' + p.name.toLowerCase() : p.name.split(' ')[0]).join(' and ')} (Founder app)`); }
  if (S.hour > 21) tips.push('get to bed before 11 PM');
  return `<section class="card well"><h2>You: ${state}</h2><p class="sub">${A.sleepSummary() ? esc(A.sleepSummary()) + ' ' : ''}Burnout <b>${b}</b> of 100. Today: ${d.work.toFixed(1)} hours of work${d.lunch ? ', lunch taken' : ''}${d.rec ? ', some time for yourself' : ''}. Every task you do yourself costs energy and time${b > 20 ? `, and right now ${Math.round((A.burnoutCostMult() - 1) * 100)}% more energy than usual` : ''}. Long days, late nights, skipped lunches and no gym build burnout; hire people to take work off your plate.</p>
    <div class="bar"><i style="width:${b}%;background:${b >= 60 ? 'var(--red)' : b >= 30 ? '#d9a441' : 'var(--green)'}"></i></div>
    ${tips.length ? `<p class="sub">To recover: ${tips.join('; ')}.</p>` : ''}</section>`;
}
function autoCard() {
  const a = A.autopilot(), nx = A.nextAutoAction();
  const box = (k, l) => `<label><input type="checkbox" data-act="auto" data-id="${k}" ${a[k] ? 'checked' : ''}> ${l}</label>`;
  return `<section class="card autop ${a.on ? 'on' : ''}"><div><h2>Autopilot ${a.on ? 'is on' : 'is off'}</h2><p class="sub">${a.on ? `While you sit at your desk on weekdays from 7:30 AM to 6 PM, your day runs itself and stops at ${a.keep} energy. You go to bed at 10:30 PM. ${G.S.busy ? '' : nx ? `Next: ${esc(nx[2])}.` : 'Nothing to do right now.'} Deciding which RFPs to bid stays with you, or with your bid rules in Pipeline.` : 'Let the founder work through the day without clicking: deliver short contracts, write proposals, answer RFIs, meet customers and scan SAM. Pause any time.'}</p>
    ${a.on ? `<div class="autobox">${box('deliver', 'Deliver contract work')}${box('write', 'Write proposals')}${box('capture', 'Capture work')}${box('gym', 'Morning workout')}${box('scan', 'Scan SAM')}<label><input type="checkbox" data-act="auto" data-id="hire" ${a.hire !== false ? 'checked' : ''}> Hire for unstaffed contracts</label><label>Stop at <select data-act="auto" data-id="keep">${[10, 25, 40, 60].map(v => `<option ${a.keep === v ? 'selected' : ''}>${v}</option>`).join('')}</select> energy</label></div>` : ''}</div>
    ${btn(a.on ? 'Turn off' : 'Turn on autopilot', 'autoon', '', a.on ? 'ghost' : 'pri')}</section>`;
}
function staffPlan() {
  const S: any = G.S, gaps = A.staffingGaps(), rec = A.wsCount('recruit'), cap = A.reqCapacity(), on = S.autoStaff !== false;
  const GAP_MAX = 8;
  const rows = gaps.slice(0, GAP_MAX).map(g => `<li><b>${esc(g.c.title)}</b> needs ${g.short} more ${FUNCTIONS[g.fn].noun.toLowerCase()}${g.short > 1 ? 's' : ''}${S.reqs.some(r => r.forC === g.c.id && r.fn === g.fn) ? ' <span class="tag">requisition open</span>' : ''}</li>`).join('');
  const lead = rec < 1
    ? 'Hire a full-time recruiter and they will keep your contracts staffed: they move people off the bench, open requisitions for the gaps, screen applicants and make offers.'
    : on ? `Your recruiting team checks every Monday. They fill gaps from the bench first, then open requisitions. They can run ${cap} requisitions at once (${S.reqs.length} open).`
    : 'The staffing plan is off. Your recruiters only work requisitions you open.';
  const load = A.hiringLoad(), bw = A.hiringBandwidth();
  const bwLine = `<p class="sub ${load >= bw ? 'warnline' : ''}">Onboarding: ${load} of ${bw} new hires in the last 30 days (you 5, each recruiter about 8 and each HR person about 3, more for senior people).${load >= bw ? ' Your team is at capacity: offers wait until someone frees up, unless you post through a staffing agency.' : ''}</p>`;
  return `<section class="card staffplan"><div class="req-head"><div><h2>Staffing plan</h2><p class="sub">${lead}</p>${bwLine}</div>${rec >= 1 ? `<span>${btn(on ? 'Turn off' : 'Turn on', 'autostaff', '', 'ghost sm')}</span>` : ''}</div>
    ${gaps.length ? `<ul class="gaps">${rows}</ul>${gaps.length > GAP_MAX ? `<p class="sub">and ${gaps.length - GAP_MAX} more gaps, ${gaps.slice(GAP_MAX).reduce((a, g) => a + g.short, 0)} people in all. ${btn('See contracts that need people', 'ctrf', 'short', 'sm ghost')}</p>` : ''}` : '<p class="empty">Every contract seat filled. Nothing to recruit for right now.</p>'}</section>`;
}



// Quick jump (Ctrl+K or /): type a few letters to open any app, person, contract, bid or partner.
type JumpItem = { k: string; label: string; sub: string; go: () => void };
export function jumpItems(): JumpItem[] {
  const S = G.S, out: JumpItem[] = [];
  const open = (app: string, focus = '') => () => { JUMP_FOCUS = focus; deskOpen(app); };
  for (const a of APPS) if (a.id) out.push({ k: 'App', label: a.name, sub: '', go: open(a.id) });
  for (const e of S.employees) out.push({ k: 'Person', label: e.name, sub: titleOf(e), go: () => { TEAM_F = 'one:' + e.id; TEAM_P = 0; open('team')(); } });
  for (const c of S.contracts) if (!c.terminated) out.push({ k: 'Contract', label: c.title, sub: agency(c.agency)?.name || '', go: open('contracts', c.id) });
  for (const o of S.opps) if (o.tracked) out.push({ k: 'Bid', label: o.title, sub: o.stage === 'rfp' ? 'RFP out' : o.stage, go: open('pipe', o.id) });
  for (const p of S.props) if (!p.submitted) out.push({ k: 'Proposal', label: p.opp.title, sub: 'writing', go: open('props', p.id) });
  for (const co of Object.keys(S.partners || {})) out.push({ k: 'Partner', label: co, sub: '', go: open('partners') });
  return out;
}
function score(q: string, t: string) {
  t = t.toLowerCase(); const i = t.indexOf(q);
  if (i === 0) return 3; if (i > 0) return t[i - 1] === ' ' ? 2 : 1;
  let j = 0; for (const ch of t) if (ch === q[j]) j++; return j === q.length ? 0.5 : 0;
}
export function openJump() {
  if (osOn()) { (UI as any).osLauncher(true); return; }
  let box = document.getElementById('jump');
  if (!box) {
    box = document.createElement('div'); box.id = 'jump';
    box.innerHTML = `<div class="jbox" role="dialog" aria-label="Quick jump"><input id="jumpq" placeholder="Jump to an app, person, contract or bid" autocomplete="off" spellcheck="false"><ul id="jumpl"></ul><p class="jhint"><kbd>↑</kbd><kbd>↓</kbd> move · <kbd>Enter</kbd> open · <kbd>Esc</kbd> close</p></div>`;
    document.body.appendChild(box);
    box.addEventListener('mousedown', ev => { if (ev.target === box) closeJump(); });
  }
  const items = jumpItems(), q = box.querySelector('#jumpq') as HTMLInputElement, ul = box.querySelector('#jumpl') as HTMLElement;
  let sel = 0, hits: JumpItem[] = [];
  const draw = () => {
    const t = q.value.trim().toLowerCase();
    hits = !t ? items.filter(i => i.k === 'App') : items.map(i => [i, score(t, i.label) + score(t, i.sub) * 0.3] as [JumpItem, number]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 12).map(x => x[0]);
    sel = Math.min(sel, Math.max(0, hits.length - 1));
    ul.innerHTML = hits.length ? hits.map((h, i) => `<li class="${i === sel ? 'on' : ''}" data-i="${i}"><i>${h.k}</i><b>${esc(h.label)}</b>${h.sub ? `<small>${esc(h.sub)}</small>` : ''}</li>`).join('') : '<li class="none">Nothing matches. Try part of a name or a contract title.</li>';
    const on = ul.querySelector('li.on') as HTMLElement; if (on) on.scrollIntoView({ block: 'nearest' });
  };
  const go = (i: number) => { const h = hits[i]; if (!h) return; closeJump(); h.go(); };
  q.oninput = () => { sel = 0; draw(); };
  q.onkeydown = ev => {
    if (ev.key === 'ArrowDown') { sel = Math.min(hits.length - 1, sel + 1); draw(); ev.preventDefault(); }
    else if (ev.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); ev.preventDefault(); }
    else if (ev.key === 'Enter') { go(sel); ev.preventDefault(); }
    else if (ev.key === 'Escape' || ((ev.key === 'k' || ev.key === 'K') && (ev.ctrlKey || ev.metaKey))) { closeJump(); ev.preventDefault(); }
    ev.stopPropagation();
  };
  ul.onclick = ev => { const li = (ev.target as HTMLElement).closest('li[data-i]') as HTMLElement; if (li) go(+li.dataset.i); };
  box.hidden = false; q.value = ''; draw(); q.focus();
}
export function deskOpen(app: string) { if (osOn()) { (UI as any).osOpenDesk(app); return; } APP = app; document.getElementById('pane').scrollTop = 0; renderDesk(); }
export function closeJump() { if (osOn()) (UI as any).osLauncher(false); const b = document.getElementById('jump'); if (b) { b.hidden = true; (b.querySelector('#jumpq') as HTMLElement).blur(); } }
export function jumpOpen() { if (osOn()) return !!(UI as any).osLauncherOpen(); const b = document.getElementById('jump'); return !!b && !b.hidden; }

// Building blocks the OS apps (src/ui/os*.ts) reuse, so each action keeps one source of truth.
export { staffPlan, btn, cost, leadSel, bdHTML, chanceCls, oppTags, sendSel, capPlan, quarterCard, reportCard, valOf, kpi, tag, esc as escHTML, STAGES, stageLine, careerCard, wellCard, todayStrip, newsCard, officeHoursCard, scheduleCard };
export const deskState = { get fin() { return FIN; }, set fin(v) { FIN = v; }, get pipe() { return PIPE; }, set pipe(v) { PIPE = v; } };

/** Org chart body: with divisions, contract teams sit under their division's banner. */
function orgBody(groups: any[], by: Map<string, any[]>, col: (g: any) => string): string {
  const shown = groups.filter(g => g.kind !== 'corp' || by.get(g.id)), dv = A.divs();
  if (!dv.length) return `<div class="orgrid">${shown.map(col).join('')}</div>`;
  const corp = shown.filter(g => g.kind !== 'contract'), ctr = shown.filter(g => g.kind === 'contract');
  const ofC = (g: any) => { const c = G.S.contracts.find(x => 'c:' + x.id === g.id); return c ? A.divOf(c) : null; };
  const band = (d: any) => { const gs = ctr.filter(g => (ofC(g)?.id || null) === (d ? d.id : null)); if (!gs.length) return '';
    const lead = d ? A.divLead(d) : null, heads = gs.reduce((a, g) => a + (by.get(g.id) || []).length, 0);
    return `<section class="odiv"><header><b>${d ? esc(A.divName(d)) + ' division' : 'Contracts outside a division'}</b><small>${lead ? 'Led by ' + esc(lead.name) + ' · ' : ''}${gs.length} contract${gs.length === 1 ? '' : 's'} · ${heads} ${heads === 1 ? 'person' : 'people'}</small></header><div class="orgrid">${gs.map(col).join('')}</div></section>`; };
  return `${dv.map(band).join('')}${band(null)}<h3 class="mini">Corporate and bench</h3><div class="orgrid">${corp.map(col).join('')}</div>`;
}
