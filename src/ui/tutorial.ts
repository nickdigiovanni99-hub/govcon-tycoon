// @ts-nocheck
// The interactive tutorial: a run of steps that walks a new player through the basics by having them do each
// thing. Every step points a big arrow at what to click (or at the way there: the dock icon, the sidebar tab, the
// Desk button) and dims the rest of the screen around a spotlight. Steps finish on their own when the game state
// shows the thing was done; steps already done are skipped. Progress lives in the save (G.S.tut), so a reload
// picks up where the player left off.
// Nothing here ever blocks input: the dim layer and the arrow ignore the pointer, and Skip always works.
import * as A from '../api';
import { UI } from './hooks';
import { sfx } from './audio';
import { phoneMode } from './desk';
import { phoneOverlay, phoneVisible } from './phone';
import { CITY } from './city';
const { G } = A as any;
const $ = (s: string) => document.querySelector(s) as HTMLElement;
const $$ = (s: string) => [...document.querySelectorAll(s)] as HTMLElement[];
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- the tutorial's state in the save ----------
type TutState = { v: number; on: boolean; i: number; base: any; clicks: any; end?: string };
const st = (): TutState | null => (G.S && (G.S as any).tut) || null;
const fresh = (i = 0): TutState => ({ v: 1, on: true, i, base: {}, clicks: {} });

// ---------- reading the screen ----------
const mode = () => document.getElementById('s-game')?.dataset.mode || 'desk';
const atComputer = () => mode() === 'desk' && !phoneMode() && document.body.classList.contains('os-on');
const speedIdx = () => { const b = $('#speed button.on'); return b ? +b.dataset.i : 1; };
const LAYERS = '.osw,.os-launch,.os-panel,#phone,#event,#quirk,#mg,#slots,#menu,#keys,#dialog,#storyPop,.os-ctx';
const layerOf = (n: Element) => n.closest(LAYERS);
/** 0: not visible. 1: visible. 2: there, but scrolled out of view inside its own window. */
function vis(el: HTMLElement): number {
  if (!el || !el.isConnected) return 0;
  const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return 0;
  if (el.closest('[hidden]')) return 0;
  if (el.dataset.tutPin) return 1;
  const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') return 0;
  const cx = Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), cy = Math.min(innerHeight - 2, Math.max(1, r.top + r.height / 2));
  const off = r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth;
  // look through the tutorial's own card, arrow and spotlight: they must never decide what counts as covered
  const hit = off ? null : (document.elementsFromPoint(cx, cy).find(h => !h.closest('#tut')) as HTMLElement || null);
  if (hit && (el.contains(hit) || hit.contains(el))) return 1;
  const mine = layerOf(el), theirs = hit && layerOf(hit);
  if (theirs && theirs !== mine) return 0; // another window, the launcher or the phone is on top of it
  // the same window: it is scrolled out of sight (or behind a sticky header)
  return mine && mine.closest('.osw') ? 2 : off ? 0 : 1;
}
const firstVis = (sel: string): HTMLElement => { let two = null; for (const e of $$(sel)) { const v = vis(e); if (v === 1) return e; if (v === 2 && !two) two = e; } return two; };
const winEl = (app: string) => $(`.osw[data-w="${app}"]`);
const winShown = (app: string) => { const w = winEl(app); if (!w || w.hidden) return false; const h = w.querySelector('.osw-tb') as HTMLElement; return vis(h) === 1 || vis(w.querySelector('.osw-main') as HTMLElement) >= 1; };
const tabOn = (app: string, tab: string) => !!winEl(app) && !!$(`.osw[data-w="${app}"] .oside-i[data-v="${tab}"].on`) && winShown(app);

type Route = { el: HTMLElement | null; say: string };
const go = (el: HTMLElement | null, say: string): Route => ({ el, say });
/** The way to an app on the computer (and to one of its sidebar tabs), from wherever the player is. */
function toApp(app: string, name: string, tab?: string, tabName?: string): Route | null {
  if (phoneMode()) return go(null, `You are away from your desk, so only your phone is with you. Head home or to your office to use ${name} on the computer.`);
  if (mode() === 'world') return go($('#tabDesk'), 'First go back to your computer: click Desk at the top, or press the ` key.');
  if (phoneOverlay()) {
    // the phone can sit on top of its own icon: only point at the icon when it can really be clicked
    const ic = $('.hud-tray [data-os="phone"]') as HTMLElement | null, r = ic?.getBoundingClientRect();
    const hit = r && r.width ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
    return ic && hit && ic.contains(hit) ? go(ic, 'Put your phone away first: click the phone icon or press H.') : go(null, 'Put your phone away first: press H.');
  }
  if (winShown(app)) {
    if (tab) { const t = $(`.osw[data-w="${app}"] .oside-i[data-v="${tab}"]`); if (t && !t.classList.contains('on')) return go(t, `Click ${tabName} in the ${name} sidebar.`); }
    return null;
  }
  const lb = $(`.os-launch:not([hidden]) [data-app="${app}"]`); if (lb && vis(lb)) return go(lb, `Click ${name}.`);
  const d = $(`.os-shelf [data-os="dock"][data-v="${app}"]`); if (d) return go(d, `Click the ${name} icon in the dock at the bottom of the screen.`);
  return go($('.os-shelf .os-lb'), `Click the apps button at the left end of the dock, then choose ${name}.`);
}
const pickOr = (sel: string, ...rest: (() => Route | HTMLElement | null)[]) => () => { const e = firstVis(sel); if (e) return e; for (const f of rest) { const r = f(); if (r) return r; } return null; };

// done-checks that need a "since this step started" baseline
const acted = (k: string) => { const s = st(), S = G.S; const n = S.story ? (S.story.act?.[k] || 0) : (s.clicks[k] || 0); return n > (s.base['a:' + k] || 0); };
const snapAct = (k: string) => () => { const s = st(), S = G.S; s.base['a:' + k] = S.story ? (S.story.act?.[k] || 0) : (s.clicks[k] || 0); };

// ---------- the steps ----------
type Step = { id: string; title: string; text: string; target?: () => any; done?: () => boolean; skip?: () => boolean; enter?: () => void; next?: string };
const S_ = () => G.S;
// a see-through box over a spot on the world canvas, so the arrow can point at things drawn there (exit signs)
const pins: Record<string, HTMLElement> = {};
function pin(id: string, box: number[] | null): HTMLElement | null {
  const cv = document.getElementById('world') as HTMLCanvasElement;
  if (!box || !cv) return null;
  const r = cv.getBoundingClientRect(), k = r.width / (cv.width || 1);
  const x = r.left + box[0] * k, y = r.top + box[1] * k, w = box[2] * k, h = box[3] * k;
  if (x + w < r.left || y + h < r.top || x > r.right || y > r.bottom) return null;
  let el = pins[id]; if (!el) { el = pins[id] = document.createElement('div'); el.style.cssText = 'position:fixed;pointer-events:none;opacity:0'; el.dataset.tutPin = '1'; document.body.appendChild(el); }
  Object.assign(el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  return el;
}
function exitPin() {
  const xb = (globalThis as any).__exitBox; if (!xb || performance.now() - xb.at > 1500 || !xb.boxes.length) return null;
  const cv = document.getElementById('world') as HTMLCanvasElement, cx = cv.width / 2, cy = cv.height / 2;
  const b = xb.boxes.filter(b => b[0] + b[2] > 0 && b[1] + b[3] > 0 && b[0] < cv.width && b[1] < cv.height).sort((a, c) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(c[0] - cx, c[1] - cy))[0];
  return pin('exit', b || null);
}
const dlgOpen = (name: string) => { const d = document.getElementById('dialog'); return !!d && !d.hidden && document.getElementById('dlgName')?.textContent === name; };

export const STEPS: Step[] = [
  { id: 'welcome', title: 'Welcome to GovCon Tycoon', text: 'You just started a company that sells to the federal government. This short tutorial shows you the basics: you do each thing yourself, and an arrow shows you where to click. It takes about ten minutes.', next: 'Show me around' },
  // the top bar
  { id: 'pause', title: 'The clock', text: 'Time runs on its own, hour by hour, and each day ends at midnight. Click the pause button to stop the clock while you read.',
    target: () => $('#speed [data-i="0"]'), done: () => speedIdx() === 0 },
  { id: 'speed', title: 'Speed controls', text: 'Click 1× to start time again. 5× and 20× fast-forward when you are waiting for something. You can also press P to pause.',
    target: () => $('#speed [data-i="1"]'), done: () => speedIdx() > 0 },
  { id: 'money', title: 'Cash and reputation', text: 'Cash is your company’s bank balance. Reputation, from 0 to 100, is how government buyers see you, and it grows as you win and deliver good work.',
    target: () => [$('.hud .stat[data-tip="cash"]'), $('.hud .stat.rep')], next: 'Next' },
  { id: 'energy', title: 'Your energy', text: 'Energy is your own stamina. Every task you do yourself costs energy and game hours, so plan your day around it.',
    target: () => $('.hud .stat.energy'), next: 'Next' },
  // SAM
  { id: 'sam', title: 'Register in SAM', text: 'SAM (the System for Award Management) is the government’s list of approved vendors. You must register before you can bid as a prime contractor or get paid. Click the gold Register in SAM button on your Dashboard.',
    target: pickOr('[data-act="do"][data-id="register"]', () => toApp('overview', 'Dashboard'), () => go(null, 'Scroll your Dashboard to find the Register in SAM button.')),
    done: () => !!S_().registered },
  { id: 'setaside', title: 'Set-asides', text: 'Many bids are set aside for small businesses, or for firms with a status like 8(a), WOSB (women-owned), HUBZone or SDVOSB (service-disabled veteran-owned). Open Certifications and choose Set-aside status to see which ones you hold.',
    target: () => toApp('creds', 'Certifications') || $('.osw[data-w="creds"] [data-os="crtab"][data-v="sb"]'),
    done: () => !!$('.osw[data-w="creds"] [data-os="crtab"][data-v="sb"].on') && winShown('creds') },
  // finding work
  { id: 'pipe', title: 'Find opportunities', text: 'The CRM is where you find and follow government work. Open CRM and go to its Pipeline.',
    target: () => toApp('crm', 'CRM', 'pipe', 'Pipeline'), done: () => tabOn('crm', 'pipe') },
  { id: 'scan', title: 'Scan SAM for leads', text: 'Click Scan SAM to search the government’s postings for new leads. A 15-second radar game plays first: click the gold listings that fit you (or skip it). The better you do, the more leads you find.',
    target: () => toApp('crm', 'CRM', 'pipe', 'Pipeline') || firstVis('.osw[data-w="crm"] [data-act="do"][data-id="scan"]'),
    enter: snapAct('scan'), done: () => acted('scan') },
  { id: 'track', title: 'Track a lead', text: 'Click Track on a lead that fits. Tracked leads become pursuits you work on. An open RFP (a request for proposals) is the quickest first bid.',
    target: () => toApp('crm', 'CRM', 'pipe', 'Pipeline') || firstVis('.osw[data-w="crm"] [data-act="track"]') || ((b => b ? go(b, 'Click New leads to see them.') : null)($('.osw[data-w="crm"] [data-act="pipetab"][data-id="leads"]:not(.on)'))) || go(null, 'Click Scan SAM again to find more leads.'),
    done: () => S_().opps.some(o => o.tracked) },
  { id: 'research', title: 'Get to know a buyer', text: 'Bids are won before the RFP comes out, by getting to know the office that buys. This is called capture. Open Accounts and click Research on an office to read its forecast and start a relationship.',
    target: () => toApp('crm', 'CRM', 'offices', 'Accounts') || firstVis('.osw[data-w="crm"] [data-act="research"]'),
    enter: snapAct('research'), done: () => acted('research') },
  // proposals
  { id: 'pursue', title: 'Start a proposal', text: 'A proposal is your written offer to do the work. In the Pipeline, under Pursuits, click Start the proposal on an open RFP you track.',
    target: () => toApp('crm', 'CRM', 'pipe', 'Pipeline') || firstVis('.osw[data-w="crm"] [data-act="pursue"]') || ((b => b ? go(b, 'Click Pursuits to see the leads you track.') : null)($('.osw[data-w="crm"] [data-act="pipetab"][data-id="tracked"]:not(.on)'))) || ((b => b ? go(b, 'None of your pursuits has an open RFP yet. Track one that says RFP open.') : null)($('.osw[data-w="crm"] [data-act="pipetab"][data-id="leads"]'))),
    done: () => S_().props.length > 0 || S_().stats.bids > 0 },
  { id: 'write', title: 'Write the proposal', text: 'Proposals open in Documents. Click Type page to type it yourself for a better page, or Draft this page quickly to skip the typing. Keep going until every page is written.',
    target: () => { const a = firstVis('.osw[data-w="quill"] [data-act="write"]'), b = firstVis('.osw[data-w="quill"] [data-act="qdraft"]');
      if (a && b && a.closest('.prw-next') && a.closest('.prw-next') === b.closest('.prw-next')) return [a, b];
      return a || b || toApp('quill', 'Documents') || ((d => d ? go(d, 'Click your proposal in the sidebar.') : null)(firstVis('.osw[data-w="quill"] [data-os="doc"]'))); },
    done: () => S_().stats.bids > 0 || S_().props.some(p => p.progress >= 100) },
  { id: 'submit', title: 'Submit it', text: 'Every page is written. Click Submit the proposal before the due date. The buyer picks a winner in a few weeks.',
    target: () => firstVis('.osw[data-w="quill"] [data-act="submit"]:not([disabled])') || toApp('quill', 'Documents') || ((b => b ? go(b, 'Click your proposal in the sidebar.') : null)(firstVis('.osw[data-w="quill"] [data-os="doc"]'))),
    done: () => S_().stats.bids > 0 },
  { id: 'funnel', title: 'Your pipeline at a glance', text: 'The CRM Overview shows every pursuit by stage: forecast, sources sought, RFP open, writing and submitted. Open Overview in the CRM sidebar. Work pursuits early: a bid you first see when its RFP drops rarely wins.',
    target: () => toApp('crm', 'CRM', 'home', 'Overview'), done: () => tabOn('crm', 'home') },
  // people
  { id: 'hire', title: 'Hire your first person', text: 'Staff do the work you win, and they multiply what you can get done. Open People and choose Hiring.',
    target: () => toApp('roster', 'People', 'hire', 'Hiring'), done: () => tabOn('roster', 'hire') },
  { id: 'req', title: 'Post a requisition', text: 'A requisition is a job posting. Click Post requisition on a position, check the pay and work mode, then click Post requisition again to publish it.',
    target: () => toApp('roster', 'People', 'hire', 'Hiring') || firstVis('.osw[data-w="roster"] .hx-form [data-act="hx"][data-id^="post|"]') || firstVis('.osw[data-w="roster"] .hx-go [data-act="hx"][data-id^="form|"]') || ((b => b ? go(b, 'Click Positions to see the jobs you can post.') : null)($('.osw[data-w="roster"] [data-act="hx"][data-id="view|pos"]'))),
    done: () => S_().reqs.length > 0 || S_().employees.length > 0 },
  { id: 'offer', title: 'Make an offer', text: 'Normally applicants trickle in over a few days. For the tutorial, your first one is already here under Open requisitions. Click Offer to hire them.',
    enter: () => { A.tutorialApplicant(); },
    target: () => (A.tutorialApplicant(), toApp('roster', 'People', 'hire', 'Hiring')) || firstVis('.osw[data-w="roster"] [data-act="offer"]') || ((b => b ? go(b, 'Click Open requisitions to see who applied.') : null)($('.osw[data-w="roster"] [data-act="hx"][data-id="view|reqs"]:not(.on)'))) || go(null, 'No applicants yet. They trickle in over the next few days.'),
    done: () => S_().employees.length > 0 },
  { id: 'contracts', title: 'Staff your contracts', text: 'Work you win shows up in Contracts. Each contract needs a number of full-time people (FTE). Short staffing lowers your revenue and your CPARS rating, the government’s report card on your work. Open Contracts.',
    target: () => toApp('contracts', 'Contracts') || winEl('contracts')?.querySelector('.osw-tb'), done: () => winShown('contracts') },
  { id: 'finance', title: 'Watch your cash', text: 'Open Finance. Payroll and rent go out at the end of each month, but agencies pay invoices about 30 days after the work. Stay over your credit line for three months and the bank shuts you down.',
    target: () => toApp('books', 'Finance') || winEl('books')?.querySelector('.osw-tb'), done: () => winShown('books') },
  { id: 'sleep', title: 'Sleep and the gym', text: 'Sleep refills your energy. Use your bed, or the moon button at the top right, after 8 PM, and try to be asleep by midnight. Working out at the gym raises your maximum energy over time.',
    target: () => $('.hud .stat.energy'), next: 'Next' },
  // the world
  { id: 'world', title: 'Go out into the world', text: 'The desk is half the game. Click World, or press the ` key (backquote), to walk around as your founder.',
    target: () => $('#tabWorld'), done: () => mode() === 'world' },
  { id: 'walk', title: 'Walk around', text: 'Walk with W A S D or the arrow keys, and press E to talk to people or use things. Walk onto the glowing EXIT doorway to head out to the street.',
    target: () => mode() !== 'world' ? go($('#tabWorld'), 'Click World (or press `) to go back out.') : G.S.scene === 'city' ? null
      : ((p => p ? go(p, 'Walk to this EXIT sign with W A S D.') : null)(exitPin()) || (vis($('#keysHint')) ? $('#keysHint') : null)),
    enter: () => { st().base.scene = G.S.scene; }, done: () => G.S.scene !== st().base.scene, next: 'Skip step' },
  { id: 'gps', title: 'Pick a destination', text: 'In the city, press G to open the GPS and pick a place, like the gym or Daily Grind Coffee. Then follow the gold route on the minimap.',
    target: () => mode() !== 'world' ? go($('#tabWorld'), 'Click World (or press `) to go back out.')
      : dlgOpen('Where to?') ? go($('#dlgChoices'), 'Click a place, like a gym or a coffee shop.')
      : go(vis($('#keysHint')) ? $('#keysHint') : null, 'Press G to open the GPS.'),
    skip: () => G.S.scene !== 'city', done: () => { if (CITY.target) st().base.gps = 1; return !!st().base.gps; } },
  { id: 'desk', title: 'Back to the desk', text: 'Press ` or click Desk to come back. At home or at your office the desk is your computer. Anywhere else it is your phone.',
    target: () => $('#tabDesk'), done: () => mode() === 'desk' },
  { id: 'phone', title: 'Your phone', text: 'Your phone has texts, mail, calls and the company apps, even away from the desk. Click the phone icon or press H to take it out.',
    target: () => mode() === 'world' ? $('#phoneFab') : $('.hud-tray [data-os="phone"]') || $('#tabDesk'),
    done: () => phoneOverlay() || (phoneMode() && phoneVisible() && mode() === 'desk') },
  { id: 'help', title: 'Help is always here', text: 'Open Help for how each part of the game works. Press ? for every keyboard shortcut. You can restart this tutorial from the menu (☰) or from Help.',
    target: () => { if (winShown('guide')) return winEl('guide').querySelector('.osw-tb');
      if (phoneMode() && mode() === 'desk') { const p = firstVis('#phone [data-pk="open"][data-v="guide"]'); return p ? go(p, 'Tap Guide on your phone.') : go(null, 'Out here your phone is your desk. Open Guide on the second page of its home screen (Page Down).'); }
      const r = toApp('guide', 'Help');
      if (r && r.el && r.el.closest('.os-shelf')) { const ic = $('.os-icons [data-di="guide"]'); if (ic && vis(ic) === 1) return go(ic, 'Double-click Help on the desktop, or find it under the apps button in the dock.'); }
      return r; },
    done: () => winShown('guide') || !!firstVis('#phone .guide'), next: 'Skip step' },
  { id: 'end', title: 'You are ready', text: 'That is the basics. Your next goals are in the bar at the top: win a first contract, hire your first person, and grow from there. Good luck.', next: 'Finish' },
];

// ---------- the overlay ----------
const CSS = `
#tut{position:fixed;inset:0;z-index:2147483000;pointer-events:none;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
#tut[hidden]{display:none}
#tut .tut-spot{position:fixed;border-radius:12px;box-shadow:0 0 0 200vmax rgba(6,12,26,.5);transition:left .18s,top .18s,width .18s,height .18s,opacity .2s;pointer-events:none}
#tut .tut-spot::after{content:"";position:absolute;inset:-4px;border-radius:14px;border:3px solid #f0be50;animation:tutRing 1.4s ease-in-out infinite}
#tut .tut-spot.none{box-shadow:0 0 0 200vmax rgba(6,12,26,.32);opacity:1;width:0!important;height:0!important}
#tut .tut-spot.none::after{display:none}
#tut .tut-spot.off{display:none}
#tut .tut-spot.off::after{display:none}
#tut .tut-scroll{position:fixed;pointer-events:none;background:#f0be50;color:#13223d;font:700 13px system-ui,-apple-system,"Segoe UI",sans-serif;padding:8px 14px;border-radius:999px;box-shadow:0 8px 22px rgba(3,8,20,.45);animation:tutScroll 1s ease-in-out infinite;white-space:nowrap}
#tut .tut-scroll[hidden]{display:none}
#tut .tut-scroll b{display:inline-block;margin-left:4px}
@keyframes tutScroll{0%,100%{transform:translateY(0)}50%{transform:translateY(6px)}}
#tut .tut-scroll.up{animation-direction:reverse}
@keyframes tutRing{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(1.04)}}
#tut .tut-arrow{position:fixed;width:64px;height:84px;transform-origin:32px 0;pointer-events:none;filter:drop-shadow(0 6px 10px rgba(0,0,0,.45))}
#tut .tut-arrow[hidden]{display:none}
#tut .tut-arrow svg{width:64px;height:84px;display:block;animation:tutBob .9s ease-in-out infinite}
@keyframes tutBob{0%,100%{transform:translateY(4px)}50%{transform:translateY(18px)}}
#tut .tut-card{position:fixed;width:min(370px,calc(100vw - 24px));box-sizing:border-box;pointer-events:auto;background:#13223d;color:#fff;border-radius:14px;padding:14px 16px 12px;box-shadow:0 18px 50px rgba(3,8,20,.55);border:1px solid rgba(240,190,80,.55);font-size:14px;line-height:1.45;transition:left .2s,top .2s}
#tut .tut-card.center{left:50%!important;top:50%!important;transform:translate(-50%,-50%);width:min(460px,calc(100vw - 24px));padding:20px 22px 16px}
#tut .tut-k{display:flex;justify-content:space-between;font:650 11px system-ui;letter-spacing:.06em;text-transform:uppercase;color:#f0be50}
#tut .tut-card h3{margin:4px 0 6px;font:700 18px var(--serif,Georgia,serif);color:#fff}
#tut .tut-card.center h3{font-size:24px}
#tut .tut-card p{margin:0 0 8px;color:#dbe4f1}
#tut .tut-go{display:flex;gap:8px;align-items:flex-start;padding:8px 10px;border-radius:10px;background:rgba(240,190,80,.16);color:#ffe2a0!important;font-weight:600}
#tut .tut-go b{flex:none;color:#f0be50}
#tut .tut-wait{color:#9fb3cf!important;font-size:12.5px}
#tut .tut-bar{height:4px;border-radius:2px;background:rgba(255,255,255,.12);margin:10px 0 10px;overflow:hidden}
#tut .tut-bar i{display:block;height:100%;background:#f0be50;transition:width .3s}
#tut .tut-row{display:flex;gap:8px;align-items:center}
#tut .tut-row .sp{flex:1}
#tut .tut-row button{border:1px solid rgba(255,255,255,.28);background:transparent;color:#fff;border-radius:9px;padding:7px 12px;font:600 12.5px system-ui;cursor:pointer}
#tut .tut-row button:hover{background:rgba(255,255,255,.1)}
#tut .tut-row button.pri{background:#f0be50;border-color:#f0be50;color:#1b2a44}
#tut .tut-row button.pri:hover{background:#ffd26e}
#tut .tut-row button[disabled]{opacity:.35;cursor:default}
#tut .tut-row button:focus-visible{outline:2px solid #f0be50;outline-offset:2px}
#tut .tut-ok{position:fixed;left:50%;top:84px;transform:translateX(-50%);padding:8px 16px;border-radius:18px;background:#2f9e6b;color:#fff;font:650 13px system-ui;box-shadow:0 8px 24px rgba(0,0,0,.35);animation:tutOk 1.4s ease forwards}
@keyframes tutOk{0%{opacity:0;transform:translate(-50%,-8px)}15%,75%{opacity:1;transform:translate(-50%,0)}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){#tut .tut-scroll,#tut .tut-arrow svg,#tut .tut-spot::after,#tut .tut-ok{animation:none}#tut .tut-spot,#tut .tut-card{transition:none}}
`;
const ARROW = `<svg viewBox="0 0 64 84" aria-hidden="true"><path d="M32 2 L60 36 L42 36 L42 82 L22 82 L22 36 L4 36 Z" fill="#f0be50" stroke="#1b2a44" stroke-width="3.5" stroke-linejoin="round"/></svg>`;

let root: HTMLElement = null, spot: HTMLElement, arrow: HTMLElement, card: HTMLElement, scrollTag: HTMLElement;
let cur = -1, armed = true, lastKey = '', route: Route | null = null, tgtEls: HTMLElement[] = [], scrolledFor: any = null, raf = 0;
function build() {
  if (root) return;
  const s = document.createElement('style'); s.id = 'tut-css'; s.textContent = CSS; document.head.appendChild(s);
  root = document.createElement('div'); root.id = 'tut'; root.hidden = true;
  root.innerHTML = `<div class="tut-spot none"></div><div class="tut-arrow" hidden>${ARROW}</div><div class="tut-scroll" hidden></div><div class="tut-card" role="dialog" aria-label="Tutorial" aria-live="polite"></div>`;
  document.body.appendChild(root);
  spot = root.querySelector('.tut-spot'); arrow = root.querySelector('.tut-arrow'); scrollTag = root.querySelector('.tut-scroll'); card = root.querySelector('.tut-card');
  card.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('[data-tut]') as HTMLElement; if (!b) return;
    e.stopPropagation();
    const c = b.dataset.tut;
    if (c === 'next') advance(true);
    else if (c === 'back') back();
    else if (c === 'skip') skipTutorial();
  });
}

/** Whatever is covering the game right now and should not have a tutorial card on top of it. */
function blocked() {
  const sg = document.getElementById('s-game');
  if (!G.S || !sg || sg.hidden) return true;
  if (document.getElementById('storyIntro')) return true;
  if (document.querySelector('#qg:not([hidden]), #bigAlert:not([hidden])')) return true; // a quick game or partner alert is up: step aside
  for (const id of ['event', 'quirk', 'mg', 'slots', 'keys']) { const e = document.getElementById(id); if (e && !e.hidden) return true; }
  return false;
}

function stepIdx(i: number, dir: number) {
  // the next step in this direction that applies (forward: skip steps that do not apply or are already done)
  while (i >= 0 && i < STEPS.length) {
    const s = STEPS[i];
    if (s.skip && s.skip()) { i += dir; continue; }
    if (dir > 0 && s.done && !s.enter && safe(s.done)) { i += dir; continue; } // steps with a baseline only count what happens after they start
    return i;
  }
  return i;
}
const safe = (f: () => any) => { try { return f(); } catch { return false; } };
function enter(i: number, how: 'fwd' | 'back' | 'load') {
  const s = st(); if (!s) return;
  if (i >= STEPS.length) { finish(); return; }
  s.i = Math.max(0, i); cur = s.i; lastKey = ''; scrolledFor = null;
  const step = STEPS[cur];
  if (step.enter && how !== 'load') safe(step.enter);
  else if (step.enter && how === 'load' && !Object.keys(s.base).length) safe(step.enter);
  armed = how !== 'back' || !(step.done && safe(step.done));
  try { A.save(); } catch {}
  tick(true);
}
function advance(manual = false) {
  const s = st(); if (!s) return;
  if (!manual) { sfx('good'); okFlash(); }
  enter(stepIdx(cur + 1, 1), 'fwd');
}
function back() { const s = st(); if (!s) return; let i = cur - 1; while (i > 0 && STEPS[i].skip && safe(STEPS[i].skip)) i--; enter(Math.max(0, i), 'back'); }
function finish() {
  const s = st(); if (s) { s.on = false; s.end = 'done'; s.i = STEPS.length; }
  hide(); cur = -1; try { A.save(); } catch {}
  UI.toast && UI.toast('Tutorial complete. Restart it any time from the menu or from Help.', 'good');
}
export function skipTutorial() {
  const s = st(); if (s) { s.on = false; s.end = 'skip'; }
  hide(); cur = -1; try { A.save(); } catch {}
  UI.toast && UI.toast('Tutorial skipped. Restart it any time from the menu (☰) or from Help.');
}
function okFlash() { if (!root) return; const d = document.createElement('div'); d.className = 'tut-ok'; d.textContent = 'Done'; root.appendChild(d); setTimeout(() => d.remove(), 1500); }
function hide() { if (root) root.hidden = true; cancelAnimationFrame(raf); raf = 0; }

/** Start (or restart) the tutorial. Used by a new game, the menu and the Help app. */
export function startTutorial(from = 0) {
  if (!G.S) return;
  (G.S as any).tut = fresh(from); build(); cur = -1; enter(stepIdx(from, 1), 'fwd');
}
/** A brand new company: the tutorial is on, and its first card offers to show you around or skip. */
export function offerTutorial() { if (!G.S) return; (G.S as any).tut = fresh(0); cur = -1; }

// resolve the step's target into elements to spotlight, plus a "where to go" line when the player is elsewhere
function resolve(step: Step): { els: HTMLElement[]; say: string } {
  if (!step.target) return { els: [], say: '' };
  let r = safe(step.target);
  if (!r) return { els: [], say: '' };
  if (Array.isArray(r)) return { els: r.filter(e => e && vis(e) >= 1), say: '' };
  if (r instanceof HTMLElement) return { els: vis(r) ? [r] : [], say: '' };
  return { els: r.el && vis(r.el) ? [r.el] : [], say: r.say || '' };
}
function tick(force = false) {
  const s = st();
  if (!s || !s.on) { if (root && !root.hidden) hide(); if (cur !== -1) cur = -1; return; }
  build();
  if (cur !== s.i) { cur = -1; enter(s.i, 'load'); return; }
  if (blocked()) { root.hidden = true; return; }
  const step = STEPS[cur]; if (!step) { finish(); return; }
  if (step.skip && safe(step.skip)) { enter(stepIdx(cur + 1, 1), 'fwd'); return; }
  if (step.done) { const d = safe(step.done); if (!d) armed = true; else if (armed) { advance(); return; } }
  const { els, say } = resolve(step);
  tgtEls = els;
  // a target inside a window but scrolled out of sight: bring it into view once
  const t0 = els[0];
  if (t0 && vis(t0) === 2 && scrolledFor !== t0) { scrolledFor = t0; t0.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }); }
  const busy = G.S.busy && els.some(e => (e as any).disabled) ? `You are busy: ${G.S.busy.label} until ${A.clockLabel(G.S.busy.until)}. Wait, or speed up time with 5×.` : '';
  const key = `${cur}|${say}|${busy}|${armed}`;
  if (force || key !== lastKey) { lastKey = key; drawCard(step, say, busy); }
  root.hidden = false;
  place();
  if (!raf) raf = requestAnimationFrame(frame);
}
function frame() { raf = 0; const s = st(); if (!root || root.hidden || !s || !s.on) return; place(); raf = requestAnimationFrame(frame); }

function drawCard(step: Step, say: string, busy: string) {
  const n = STEPS.length - 2, k = Math.max(0, Math.min(n, cur)); // welcome and the final card are not counted as steps
  const first = cur === 0, last = cur === STEPS.length - 1;
  const nextLabel = step.next || 'Skip step';
  const nextCls = step.next && step.next !== 'Skip step' ? 'pri' : '';
  card.classList.toggle('center', !step.target);
  card.innerHTML = `<div class="tut-k"><span>${first ? 'Tutorial' : last ? 'Tutorial complete' : `Step ${k} of ${n}`}</span><span>${first || last ? '' : 'Tutorial'}</span></div>
    <h3>${esc(step.title)}</h3><p>${esc(step.text)}</p>
    ${say ? `<p class="tut-go"><b>➜</b><span>${esc(say)}</span></p>` : ''}${busy ? `<p class="tut-wait">${esc(busy)}</p>` : ''}
    ${first || last ? '' : `<div class="tut-bar"><i style="width:${k / n * 100}%"></i></div>`}
    <div class="tut-row">${first ? `<button data-tut="skip">No thanks</button>` : last ? '' : `<button data-tut="back" ${cur <= 1 ? 'disabled' : ''}>Back</button><button data-tut="skip">Skip tutorial</button>`}<span class="sp"></span><button data-tut="next" class="${nextCls}">${esc(nextLabel)}</button></div>`;
}

const PAD = 6;
function unionRect(els: HTMLElement[]) {
  let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
  for (const e of els) { const q = e.getBoundingClientRect(); l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); }
  return { left: l - PAD, top: t - PAD, right: r + PAD, bottom: b + PAD, width: r - l + PAD * 2, height: b - t + PAD * 2 };
}
const overlap = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
/** The nearest ancestor that scrolls, if the target sits inside one. */
function scroller(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY; if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight + 4) return p;
  }
  return null;
}
/** A bouncing "Scroll down" (or up) tag on the edge of the panel when the thing to click is out of sight inside it. */
function placeScroll(t: HTMLElement | undefined) {
  const sc = t && scroller(t);
  if (!t) { scrollTag.hidden = true; return false; }
  const r = t.getBoundingClientRect(), c = sc ? sc.getBoundingClientRect() : { top: 0, bottom: innerHeight, left: 0, width: innerWidth };
  const dir = r.top > c.bottom - 12 ? 'down' : r.bottom < c.top + 12 ? 'up' : '';
  if (!dir) { scrollTag.hidden = true; return false; }
  scrollTag.hidden = false; scrollTag.className = 'tut-scroll ' + dir;
  scrollTag.innerHTML = dir === 'down' ? 'Scroll down <b>↓</b>' : 'Scroll up <b>↑</b>';
  const w = scrollTag.offsetWidth || 130;
  scrollTag.style.left = Math.round(c.left + c.width / 2 - w / 2) + 'px';
  scrollTag.style.top = Math.round(dir === 'down' ? Math.min(innerHeight - 50, c.bottom - 52) : Math.max(8, c.top + 12)) + 'px';
  return true;
}
function place() {
  const els = tgtEls.filter(e => e.isConnected);
  const W = innerWidth, H = innerHeight;
  // when the target is scrolled out of sight, the spotlight and arrow go to the "Scroll down" tag instead
  const scrolling = placeScroll(els[0]);
  if (!els.length) {
    spot.className = 'tut-spot ' + (STEPS[cur] && !STEPS[cur].target ? 'none' : 'off'); arrow.hidden = true;
    if (!card.classList.contains('center')) { card.style.left = Math.max(12, W - card.offsetWidth - 16) + 'px'; card.style.top = Math.min(130, Math.max(12, H - card.offsetHeight - 12)) + 'px'; }
    return;
  }
  const R = scrolling ? scrollTag.getBoundingClientRect() : unionRect(els);
  spot.className = 'tut-spot'; Object.assign(spot.style, { left: R.left + 'px', top: R.top + 'px', width: R.width + 'px', height: R.height + 'px' });
  // the arrow goes on the side with the most room, its tip 8px from the spotlight
  const room = { top: R.top, bottom: H - R.bottom, left: R.left, right: W - R.right };
  let side = R.top + R.height / 2 > H * 0.55 ? 'top' : 'bottom';
  if (room[side] < 100) side = room.left > room.right ? 'left' : 'right';
  const AL = 84, gap = 8;
  let tx = 0, ty = 0, rot = 0;
  if (side === 'bottom') { tx = R.left + R.width / 2; ty = R.bottom + gap; rot = 0; }
  if (side === 'top') { tx = R.left + R.width / 2; ty = R.top - gap; rot = 180; }
  if (side === 'left') { tx = R.left - gap; ty = R.top + R.height / 2; rot = 90; }
  if (side === 'right') { tx = R.right + gap; ty = R.top + R.height / 2; rot = -90; }
  tx = Math.max(10, Math.min(W - 10, tx)); ty = Math.max(4, Math.min(H - 4, ty));
  arrow.hidden = false; arrow.style.left = (tx - 32) + 'px'; arrow.style.top = ty + 'px'; arrow.style.transform = `rotate(${rot}deg)`;
  const ar = side === 'bottom' ? { left: tx - 32, right: tx + 32, top: ty, bottom: ty + AL } : side === 'top' ? { left: tx - 32, right: tx + 32, top: ty - AL, bottom: ty } : side === 'left' ? { left: tx - AL, right: tx, top: ty - 32, bottom: ty + 32 } : { left: tx, right: tx + AL, top: ty - 32, bottom: ty + 32 };
  // the card: past the arrow on the same side, else a corner that covers neither the target nor the arrow
  const cw = card.offsetWidth, ch = card.offsetHeight, m = 12;
  const clampX = x => Math.max(m, Math.min(W - cw - m, x)), clampY = y => Math.max(m, Math.min(H - ch - m, y));
  const cands = [
    side === 'bottom' ? [clampX(tx - cw / 2), ar.bottom + 6] : side === 'top' ? [clampX(tx - cw / 2), ar.top - ch - 6] : side === 'left' ? [ar.left - cw - 6, clampY(ty - ch / 2)] : [ar.right + 6, clampY(ty - ch / 2)],
    [clampX(R.right + 24), clampY(R.top)], [clampX(R.left - cw - 24), clampY(R.top)],
    [m, H - ch - 96], [W - cw - m, H - ch - 96], [m, 70], [W - cw - m, 70], [W / 2 - cw / 2, H / 2 - ch / 2],
  ];
  let best = cands[cands.length - 1];
  for (const [x, y] of cands) {
    const r = { left: x, top: y, right: x + cw, bottom: y + ch };
    if (x < m - 1 || y < m - 1 || r.right > W - m + 1 || r.bottom > H - m + 1) continue;
    if (overlap(r, R) || overlap(r, ar)) continue;
    best = [x, y]; break;
  }
  card.style.left = Math.round(best[0]) + 'px'; card.style.top = Math.round(best[1]) + 'px';
}

// ---------- menu and Help entries ----------
function menuEntry() {
  let m = document.getElementById('mTut');
  if (!m) { const q = document.getElementById('mQuit'); if (!q) return; m = document.createElement('button'); m.id = 'mTut'; q.before(m); m.onclick = () => { document.getElementById('menu').hidden = true; startTutorial(1); }; }
  const t = st() ? 'Restart tutorial' : 'Start the tutorial';
  if (m.textContent !== t) m.textContent = t;
}

export function initTutorial() {
  build();
  setInterval(() => { if (G.S && !document.getElementById('s-game')?.hidden) { menuEntry(); tick(); } else if (root && !root.hidden) hide(); }, 200);
  addEventListener('resize', () => { if (root && !root.hidden) place(); });
  addEventListener('scroll', () => { if (root && !root.hidden) place(); }, true);
  // a fallback for saves without the story: count the actions the tutorial waits for
  addEventListener('click', e => {
    const t = e.target as HTMLElement, b = t.closest && t.closest('[data-act]') as HTMLElement, s = st();
    if (t.closest && t.closest('[data-tut="restart"]')) { startTutorial(1); return; }
    if (!b || !s || !s.on || (b as any).disabled) return;
    const k = b.dataset.act === 'do' ? b.dataset.id : b.dataset.act;
    s.clicks[k] = (s.clicks[k] || 0) + 1;
    setTimeout(() => tick(), 30);
  }, true);
}
(window as any).__tut = { STEPS, start: startTutorial, skip: skipTutorial, state: () => st(), cur: () => cur, tgts: () => tgtEls, say: () => route };
