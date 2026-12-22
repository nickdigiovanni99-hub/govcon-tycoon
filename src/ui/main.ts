// @ts-nocheck
import './keymap';
import { show3dLook, look3dFailed } from './look3d';
// GovCon Tycoon: shell, setup, HUD, input. Talks to the sim only through the api and the event bus.
import { openGym } from './gym';
import * as A from '../api';
import { sfx, setSound, soundOn, unlockAudio, audioTick, getVol, setVol } from './audio';
import { musicTick, musicMood } from './music';
import { VERSION } from '../config/version';
import { weatherFor } from './weather';
import { UI } from './hooks';
import { portrait } from './people';
import { W, enterScene, refreshScene, interact, worldLoop, randomLookSeed, loadWorldData } from './world';
import { initBuild, buildKey } from './build';
import { PLACES } from '../config/city';
import { portrait as spritePortrait, drawChar, onSpritesReady, walkFrame, loadRB, RB, rbOf, rbPool } from './sprites';
import { RB_OUTFITS, RB_KINDS } from '../config/rboutfits';
import { renderDesk, onDeskClick, onDeskChange, openJump, closeJump, jumpOpen, deskOpen, phoneMode, dockKey, dockOrder, focusDock, focusPane } from './desk';
import { phoneKey, phoneAway, openPhone, phoneOverlay, phoneVisible, closeOverlay, focusPhone, PHONE_KEYS, phoneUnread } from './phone';
import { spatialMove, activate } from './keynav';
import { MG, openMinigame, closeMinigame, confetti } from './minigames';
import { bigAlertOpen } from './bigalert';
import { qgOpen } from './quickgames';
import { CITY, cityTarget, cityZoom, unreachablePlaces, useCity, cityLoading, use3d, set3d, cityFoot, cityMapClick, cityMapWheel, cityMapKey, cityMapOpen } from './city';
import { initHudTips } from './hudtips';
import { osKey } from './os';
import { gfxLevel, setGfx, postOn, setPost } from './c3/gfx';
import { gpuChosen, chooseGPU } from './gpu/core';
import { VIEWS, holdView, runBench, benchText } from './c3/bench';
import { showReveal } from './reveal';
import { xpFly, levelBurst } from './juice';
import { initStory, storyIntro, storyRefresh } from './story';
import { initTutorial, offerTutorial } from './tutorial';
import { initNewGame, openStart, showClosing } from './newgame';
import './founders'; // Co-founders, Company value and Legacy apps
import './os-it';
import './os-hr';
import { openSandbox, initSandbox } from './sandbox';
import './os-matrix';
import './os-programs';
// Programs dashboard groups staffing by the seat each person holds
(A as any).setLcatSource((e: any, c: any) => { const m = (A as any).seatMatch(c).find((x: any) => x.e && x.e.id === e.id); return m ? { key: m.seat.lcat.id, name: m.seat.lcat.name } : null; });
import './os-certs';
import './os-marketing';
const { G, BACKGROUNDS, COMPANY_PREFIX, COMPANY_SUFFIX, money, moneyShort, dateLabel, clockLabel } = A;
const hashStr = A.hash01;
const pick = a => a[Math.floor(Math.random() * a.length)];
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const $ = s => document.querySelector(s);
let MODE = 'desk';
const setup = { bg: null, look: A.makeLook(Math.random, { business: true }), name: '', company: '', wosb: false };

// ---------- title screen art: the Blender street render, slowly panning ----------
let titleRun = true, gameOn = false;
const titleImg = new Image(); titleImg.src = 'assets/scenes/title.webp';
function titleLoop(ts) {
  if (!titleRun) return;
  const cv = $('#titleArt'), ctx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1;
  const w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#13284a'; ctx.fillRect(0, 0, w, h);
  if (titleImg.complete && titleImg.naturalWidth) {
    const iw = titleImg.naturalWidth, ih = titleImg.naturalHeight;
    const sc = Math.max(w / iw, h / ih) * 1.12;
    const t = (ts / 1000) * 0.012, ph = (Math.sin(t) + 1) / 2;
    const ox = -(iw * sc - w) * ph, oy = -(ih * sc - h) * 0.5;
    ctx.drawImage(titleImg, ox, oy, iw * sc, ih * sc);
  }
  const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(19,40,74,0.92)'); g.addColorStop(0.45, 'rgba(19,40,74,0.55)'); g.addColorStop(1, 'rgba(19,40,74,0.05)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  requestAnimationFrame(titleLoop);
}

// ---------- setup ----------
function showScreen(id) { document.querySelectorAll('.screen').forEach(s => s.hidden = s.id !== id); }
function renderBgCards() {
  const card = (b, small) => `<button class="bgcard ${small ? 'small' : ''} ${setup.bg === b.id ? 'on' : ''}" data-bg="${b.id}">
    <h3>${b.name}</h3><p class="sub">${b.sub}</p><p class="blurb">${b.blurb}</p>
    <dl><div><dt>Cash</dt><dd>${moneyShort(b.cash)}</dd></div><div><dt>Reputation</dt><dd>${b.rep}</dd></div><div><dt>Contacts</dt><dd>${b.contacts}</dd></div></dl>
    <p class="perk">${b.perk}</p>${b.weak ? `<p class="weak"><b>Weak spot:</b> ${b.weak}</p>` : ''}</button>`;
  $('#bgCards').innerHTML = BACKGROUNDS.filter(b => b.main).map(b => card(b, false)).join('') + `<h2 class="bgmore">Other ways in</h2>` + BACKGROUNDS.filter(b => !b.main).map(b => card(b, true)).join('');
}
let CT = 'body', WARD = 'business', RBK = 'own', spinT = 0, spinRaf = 0;
const gOf = () => setup.look.body[0];
function renderCreator() {
  const L = setup.look;
  const sw = (key, vals, cur, idx) => `<div class="sws">${vals.map(v => `<button type="button" class="sw ${cur === v ? 'on' : ''}" style="--c:${v}" data-k="${key}" data-v="${v}" ${idx !== undefined ? `data-i="${idx}"` : ''} aria-label="${key} colour ${v}"></button>`).join('')}</div>`;
  const chip = (key, v, label, on) => `<button type="button" class="txt ${on ? 'on' : ''}" data-k="${key}" data-v="${v}">${label}</button>`;
  const tabs = RB.ready ? [['person', 'Person'], ['clothes', 'Clothes']] : [['body', 'Body'], ['hair', 'Hair'], ['wardrobe', 'Wardrobe']];
  if (RB.ready && CT !== 'person' && CT !== 'clothes') CT = CT === 'wardrobe' ? 'clothes' : 'person';
  let body = '';
  if (CT === 'person') {
    const cur = rbOf(L), pool = rbPool(gOf());
    body = `<div class="opt"><span>Body</span><div class="sws">${chip('g', 'm', 'Man', gOf() === 'm')}${chip('g', 'f', 'Woman', gOf() === 'f')}</div></div>
      <div class="opt"><span>Height <em class="mut">${heightLabel(L)}</em></span><input type="range" id="htR" min="0.92" max="1.08" step="0.01" value="${L.ht}" aria-label="Height"></div>
      <div class="opt"><span>Who are you?</span><div class="rbgrid">${pool.map(a => `<button type="button" class="rbpick ${cur && cur.id === a.id ? 'on' : ''}" data-k="rb" data-v="${a.id}" aria-label="${a.id.replace(/_/g, ' ')}"><canvas width="84" height="112" data-rb="${a.id}"></canvas></button>`).join('')}</div></div>`;
  } else if (CT === 'clothes') {
    // outfits: your own head on another outfit (src/config/rboutfits.ts), seen in rooms and on the street
    const cur = rbOf(L), g = cur ? cur.g : gOf(), mine = Object.entries(RB_OUTFITS).filter(([, o]) => o.g === g && RB.outfits[o.donor]);
    const kinds = [['own', 'Own clothes'], ...RB_KINDS.filter(([k]) => mine.some(([, o]) => o.kind === k))];
    if (!kinds.some(([k]) => k === RBK)) RBK = 'own';
    const list = RBK === 'own' ? [['', 'Your own clothes']] : mine.filter(([, o]) => o.kind === RBK).map(([k, o]) => [k, o.label]);
    body = `<div class="opt"><div class="seg small">${kinds.map(([k, n]) => `<button type="button" class="${RBK === k ? 'on' : ''}" data-k="rbk" data-v="${k}">${n}</button>`).join('')}</div></div>
      <div class="opt"><span>Wear</span><div class="rbgrid">${list.map(([k, n]) => `<button type="button" class="rbpick ${(L.rbo || '') === k ? 'on' : ''}" data-k="rbo" data-v="${k}" aria-label="${n}" title="${n}"><canvas width="84" height="112" data-rbo="${k}"></canvas><small>${n}</small></button>`).join('')}</div></div>
      <p class="mut small">Your clothes show in every room and on the street.</p>`;
  } else if (CT === 'body') {
    body = `<div class="opt"><span>Body</span><div class="sws">${chip('g', 'm', 'Man', gOf() === 'm')}${chip('g', 'f', 'Woman', gOf() === 'f')}</div></div>
      <div class="opt"><span>Build</span><div class="sws">${A.BODIES.filter(b => b.g === gOf()).map(b => chip('body', b.id, b.label, L.body === b.id)).join('')}</div></div>
      <div class="opt"><span>Height <em class="mut">${heightLabel(L)}</em></span><input type="range" id="htR" min="0.9" max="1.1" step="0.01" value="${L.ht}" aria-label="Height"></div>
      <div class="opt"><span>Skin tone</span>${sw('skin', A.PALETTE.skin, L.skin)}</div>
      <div class="opt"><span>Eyes</span>${sw('eye', A.PALETTE.eye, L.eye)}</div>`;
  } else if (CT === 'hair') {
    body = `<div class="opt"><span>Style</span><div class="sws">${Object.entries(A.HAIRS).filter(([, h]) => h.mf.includes(gOf())).map(([k, h]) => chip('hair', k, h.label, L.hair === k)).join('')}</div></div>
      <div class="opt"><span>Colour</span>${sw('hairColor', A.PALETTE.hairColor, L.hairColor)}</div>`;
  } else {
    const mine = Object.entries(A.OUTFITS).filter(([, x]) => x.mf.includes(gOf()));
    const kinds = [['business', 'Business'], ['casual', 'Casual'], ['formal', 'Evening'], ['active', 'Active']].filter(([k]) => mine.some(([, x]) => x.kind === k));
    if (!kinds.some(([k]) => k === WARD)) WARD = kinds[0][0];
    const o = A.OUTFITS[L.outfit];
    body = `<div class="opt"><div class="seg small">${kinds.map(([k, n]) => `<button type="button" class="${WARD === k ? 'on' : ''}" data-k="ward" data-v="${k}">${n}</button>`).join('')}</div>
      <div class="sws ward">${mine.filter(([, x]) => x.kind === WARD).map(([k, x]) => chip('outfit', k, x.label, L.outfit === k)).join('')}</div></div>
      ${L.oc.slice(0, regionCount(L.outfit)).map((c, i) => `<div class="opt"><span>${regionCount(L.outfit) === 1 ? 'Colour' : ['Main colour', 'Second colour', 'Accent'][i]}</span>${sw('oc', A.PALETTE.cloth, c, i)}</div>`).join('')}
      <div class="opt"><span>Shoes</span>${sw('shoe', A.PALETTE.shoe, L.shoe)}</div>`;
  }
  $('#creatorOpts').innerHTML = `<div class="seg ctabs">${tabs.map(([k, n]) => `<button type="button" class="${CT === k ? 'on' : ''}" data-k="tab" data-v="${k}">${n}</button>`).join('')}</div><div class="ctbody">${body}</div>`;
  document.querySelectorAll('#creatorOpts canvas[data-rb]').forEach(cv => spritePortrait(cv, { ...setup.look, rb: cv.dataset.rb }, { bg: '#e9e6df' }));
  document.querySelectorAll('#creatorOpts canvas[data-rbo]').forEach(cv => spritePortrait(cv, { ...setup.look, rbo: cv.dataset.rbo || undefined }, { bg: '#e9e6df', full: true }));
  const r = $('#htR'); if (r) r.oninput = () => { setup.look.ht = +r.value; r.previousElementSibling.querySelector('em').textContent = heightLabel(setup.look); previewLoop(); };
  const bg = BACKGROUNDS.find(b => b.id === setup.bg);
  $('#creatorBg').textContent = NEXT_CO ? `Same founder, new company. ${A.legacy()?.companies?.length || 1} ${A.legacy()?.companies?.length === 1 ? 'company' : 'companies'} sold so far.` : bg ? `${bg.name} · ${moneyShort(bg.cash)} starting cash` : '';
}
function regionCount(o) { const c = (A.WARDROBE.outfits[o] || {}).colors || {}; return Math.max(1, Object.keys(c).length); }
function heightLabel(L) { const base = L.body[0] === 'm' ? 70 : 64.5, inch = Math.round(base * L.ht); return `${Math.floor(inch / 12)}′${inch % 12}″`; }
function pickLookOpt(k, v, i) {
  const L = setup.look;
  if (k === 'tab') { CT = v; return; }
  if (k === 'ward') { WARD = v; return; }
  if (k === 'g') { setup.look = A.swapGender(L, v); if (RB.ready) { const p = rbPool(v); if (p.length) setup.look.rb = p[Math.floor(Math.random() * p.length)].id; } return; }
  if (k === 'rb') { L.rb = v; return; }
  if (k === 'rbo') { if (v) L.rbo = v; else delete L.rbo; return; }
  if (k === 'rbk') { RBK = v; return; }
  if (k === 'outfit') { const prev = L.oc[0]; L.outfit = v; L.oc = [...A.OUTFITS[v].colors]; if (prev && L.oc.length) L.oc[0] = prev; return; }
  if (k === 'oc') { L.oc[+i] = v; return; }
  L[k] = v;
}
// preview: big front portrait plus a small figure turning on the spot
const DIRS4 = ['se', 'sw', 'nw', 'ne'];
function previewLoop() {
  if ($('#s-look').hidden) return;
  { const c3 = $('#preview3d'), on = !!c3 && !look3dFailed() && show3dLook(c3, setup.look);
    if (c3) { c3.hidden = !on; $('#p3dHint').hidden = !on; c3.parentElement.classList.toggle('is3d', on); } }
  spritePortrait($('#preview'), setup.look, { full: true });
  const cv = $('#turn'); if (!cv) return;
  cancelAnimationFrame(spinRaf);
  const step = ts => {
    if ($('#s-look').hidden) return;
    const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
    const t = ts / 1000, dir = DIRS4[Math.floor(t / 1.6) % 4], fr = walkFrame(t * 1.3);
    drawChar(ctx, setup.look, dir, fr, cv.width / 2, cv.height - 14, 0.62);
    spinRaf = requestAnimationFrame(step);
  };
  spinRaf = requestAnimationFrame(step);
}
onSpritesReady(() => { if (!$('#s-look').hidden) spritePortrait($('#preview'), setup.look, { full: true }); });

$('#btnNew').onclick = () => { showScreen('s-bg'); renderBgCards(); };
$('#btnContinue').onclick = () => { if (A.load()) startGame(); else toast('That save could not be loaded', 'bad'); };
$('#bgCards').onclick = e => { const b = e.target.closest('[data-bg]'); if (!b) return; setup.bg = b.dataset.bg; renderBgCards(); $('#bgNext').disabled = false; };
$('#bgNext').onclick = () => { showScreen('s-look'); renderCreator(); if (!$('#company').value) $('#company').value = pick(COMPANY_PREFIX) + ' ' + pick(COMPANY_SUFFIX); previewLoop(); };
// The same creator doubles as a wardrobe once the game is running: change clothes, hair or body any time.
let EDIT_LOOK = false;
function setEditLook(on) {
  EDIT_LOOK = on;
  const sc = $('#s-look'); sc.classList.toggle('editlook', on);
  sc.querySelector('.step').textContent = on ? 'Wardrobe' : NEXT_CO ? 'Your next company' : 'Step 2 of 3';
  sc.querySelector('h1').textContent = on ? 'Change your look' : 'Your founder and company';
  for (const el of [$('#creatorBg'), $('.creator .fields')]) el.style.display = on ? 'none' : '';
  $('#founderForm button[type=submit]').textContent = on ? 'Save look' : 'Next: where and with whom';
  $('#fname').disabled = !on && NEXT_CO;
  $('#lookBack').textContent = on ? 'Cancel' : 'Back';
}
function openWardrobe() {
  if (!G.S) return;
  const cur = G.S.player.look; setup.look = cur && (cur as any).body ? JSON.parse(JSON.stringify(cur)) : A.makeLook(Math.random); setEditLook(true); CT = 'wardrobe';
  showScreen('s-look'); renderCreator(); previewLoop(); onSpritesReady(previewLoop);
}
function closeWardrobe(save) {
  if (save) { G.S.player.look = JSON.parse(JSON.stringify(setup.look)); A.save(); toast('New look saved'); }
  setEditLook(false); showScreen('s-game'); renderHUD.av = 0; afterAction();
}
$('#lookBack').onclick = () => { if (EDIT_LOOK) closeWardrobe(false); else if (NEXT_CO) showClosing(); else showScreen('s-bg'); };
$('#creatorOpts').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; pickLookOpt(b.dataset.k, b.dataset.v, b.dataset.i); renderCreator(); previewLoop(); onSpritesReady(previewLoop); };
$('#randomize').onclick = () => { setup.look = A.makeLook(Math.random); renderCreator(); previewLoop(); onSpritesReady(previewLoop); };
$('#founderForm').onsubmit = e => {
  e.preventDefault();
  if (EDIT_LOOK) { closeWardrobe(true); return; }
  const name = $('#fname').value.trim() || 'Alex Morgan', company = $('#company').value.trim() || 'Potomac Solutions';
  openStart({ bg: setup.bg, name, company, look: { ...setup.look } }, NEXT_CO); // step 3: city, set-asides, co-founders, sandbox (src/ui/newgame.ts)
};
// After an exit: the same founder, a new company name, then step 3 with the legacy carried in.
let NEXT_CO = false;
function openNextCompany() {
  const L = A.legacy(), c = L && L.carry; if (!c) return;
  NEXT_CO = true; setup.bg = c.bg; setup.look = c.look && c.look.body ? JSON.parse(JSON.stringify(c.look)) : A.makeLook(Math.random, { business: true });
  $('#fname').value = c.name; $('#company').value = pick(COMPANY_PREFIX) + ' ' + pick(COMPANY_SUFFIX);
  setEditLook(false); showScreen('s-look'); renderCreator(); previewLoop(); onSpritesReady(previewLoop);
  $('#s-look h1').textContent = 'Your next company';
}
function launchNew(fn) {
  // fn builds the new state (newGame or nextCompany); then the story opening plays for a first company only
  const first = !NEXT_CO; fn(); NEXT_CO = false; $('#fname').disabled = false;
  A.startStory(); if (first) offerTutorial(); // the tutorial's first card offers to show you around (src/ui/tutorial.ts)
  A.save(); startGame(); if (first) storyIntro(() => { storyRefresh(); }); else storyRefresh();
  // a new company starts with the clock stopped, so nothing slips while you look around
  setSpeed(0); setTimeout(() => toast('The clock is paused. Press 1 or click 1× when you are ready to start the day.'), 1200);
}
initNewGame({ showScreen, launchNew, openNextCompany, toast: (t, k) => toast(t, k), back: () => showScreen('s-look'), title: () => { titleRun = true; showScreen('s-title'); requestAnimationFrame(titleLoop); $('#btnContinue').hidden = !A.hasSave(); } });

// ---------- game shell ----------
// ---------- clock: time runs on its own; actions fast-forward while the CEO is busy ----------
let SPEED = 1, lastTs = 0, hudAcc = 0;
const SPEEDS = A.BALANCE.time.speeds;
function renderSpeed() {
  $('#speed').innerHTML = SPEEDS.map((v, i) => `<button class="${SPEED === i ? 'on' : ''}" data-i="${i}" aria-label="${v ? v + 'x speed' : 'Pause'}" title="${v ? v + 'x (key ' + (i + 1) + ')' : 'Pause (P)'}">${v ? v + '×' : '<svg viewBox="0 0 12 12"><path d="M2 1h3v10H2zm5 0h3v10H7z"/></svg>'}</button>`).join('');
}
function setSpeed(i) { SPEED = i; renderSpeed(); }
// HUD cash rolls to its new value; a big jump flashes green (money in) or red (money out)
let cashShown = null, cashFrom = 0, cashGoal = 0, cashT0 = 0, cashRaf = 0;
const fmtCash = v => (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function cashTo(v) {
  const el = $('#hudCash'); el.classList.toggle('neg', v < 0);
  if (cashShown === null || matchMedia('(prefers-reduced-motion: reduce)').matches) { cashShown = cashGoal = v; el.textContent = fmtCash(v); return; }
  if (v === cashGoal) return;
  const d = v - cashShown;
  if (Math.abs(d) >= 1000) { el.classList.remove('up', 'down'); void el.offsetWidth; el.classList.add(d > 0 ? 'up' : 'down'); }
  cashFrom = cashShown; cashGoal = v; cashT0 = performance.now(); cancelAnimationFrame(cashRaf);
  const T = Math.min(900, 250 + Math.log10(Math.abs(d) + 1) * 110);
  const step = now => { const k = Math.min(1, (now - cashT0) / T), e = 1 - Math.pow(1 - k, 3); cashShown = k >= 1 ? cashGoal : cashFrom + (cashGoal - cashFrom) * e; el.textContent = fmtCash(Math.round(cashShown * 100) / 100); if (k < 1) cashRaf = requestAnimationFrame(step); };
  cashRaf = requestAnimationFrame(step);
}
function paused() { return bigAlertOpen() || qgOpen() || MG.open || !$('#event').hidden || ($('#quirk') && !$('#quirk').hidden) || W.dialogOpen || !$('#sandbox').hidden || ($('#reveal') && !$('#reveal').hidden) || ($('#dealer') && !$('#dealer').hidden) || ($('#slots') && !$('#slots').hidden) || ($('#credits') && !$('#credits').hidden) || $('#s-game').hidden || G.S.gameOver; }
function clockLoop(ts) {
  const dt = Math.min(0.25, lastTs ? (ts - lastTs) / 1000 : 0); lastTs = ts;
  if (G.S && !paused()) {
    const rate = G.S.busy && !G.S.busy.rt ? Math.max(A.BALANCE.time.busyRate, SPEEDS[SPEED]) : SPEEDS[SPEED]; // meetings skip ahead; writing runs in real time
    if (rate) {
      const before = G.S.day; A.advance(dt * rate * (A.BALANCE.time.minPerSec || 1));
      if (G.S.day !== before) { if (MODE === 'world' && G.S.scene !== 'apartment') enterScene('apartment', 'sleep'); W.fade = 1; toast(`Good morning. ${dateLabel(G.S.day)}`); A.save(); afterAction(); }
      hudAcc += dt; if (hudAcc > 0.1 || G.S.busy) { hudAcc = 0; renderHUD(); }
    }
  }
  requestAnimationFrame(clockLoop);
}
$('#speed').onclick = e => { const b = e.target.closest('[data-i]'); if (b) setSpeed(+b.dataset.i); };

function startGame() {
  gameOn = true; titleRun = false; showScreen('s-game'); storyRefresh();
  if (G.S.sold) { setTimeout(showClosing, 50); }
  W.scene = null; enterScene(G.S.scene || 'apartment', G.S.px, G.S.py);
  renderHUD.av = 0; setMode("desk"); afterAction(); renderSpeed();
  if (!clockLoop.on) { clockLoop.on = 1; requestAnimationFrame(clockLoop); }
}
function setMode (m) {
  MODE = m; $('#s-game').dataset.mode = m; G.deskMode = m === 'desk';
  $('#tabDesk').classList.toggle('on', m === 'desk'); $('#tabWorld').classList.toggle('on', m === 'world');
  if (m === 'world') { phoneAway(); if (!W.running) { W.running = true; W.last = 0; requestAnimationFrame(worldLoop); } $('#world').focus(); }
  else { W.running = false; audioTick('desk', {}); renderDesk(); deskFocus(); }
};
// Coming to the desk by keyboard: land on the phone's home screen or the current dock app.
function deskFocus() {
  const a = document.activeElement;
  if (a && a !== document.body && a !== $('#world') && $('#s-game').contains(a) && !a.closest('.hud')) return;
  if (phoneVisible()) focusPhone(); else focusDock();
}
function afterAction () {
  if (!G.S) return;
  renderHUD();
  if (MODE === 'desk') renderDesk();
  if (W.scene && G.S.scene === 'office' && MODE === 'world') refreshScene();
};
document.addEventListener('click', e => { if ((e.target as HTMLElement).closest?.('#phoneFab')) { setMode('desk'); openPhone(); return; } if ((e.target as HTMLElement).closest?.('#hudCareer')) { setMode('desk'); deskOpen('dash'); setTimeout(() => document.getElementById('career')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120); } });
let fabT = 0, fabU = 0;
function renderHUD() {
  { const t = $('#tabDesk'), ph = phoneMode(); if (t && t.textContent !== (ph ? 'Phone' : 'Desk')) { t.textContent = ph ? 'Phone' : 'Desk'; t.title = ph ? 'Away from your desk you only have your phone' : ''; } }
  $('#hudCompany').textContent = G.S.player.company;
  $('#hudDate').textContent = dateLabel(G.S.day, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  $('#hudClock').textContent = clockLabel(G.S.hour);
  { const ob = document.querySelector('.os-clock b'); if (ob) { const t = clockLabel(G.S.hour); if (ob.textContent !== t) ob.textContent = t; } }
  cashTo(G.S.cash);
  $('#hudRep').textContent = Math.round(G.S.rep);
  { const k = (G.S as any).qgStreak || 0, el = $('#hudStreak') as HTMLElement | null; if (el) { el.hidden = k < 2; if (k >= 2) el.textContent = `Hot streak ${k}`; } }
  { const f = $('#phoneFab'); if (f) { const show = MODE === 'world' && !W.dialogOpen; if (f.hidden === show) f.hidden = !show; const now = performance.now(); if (now - fabT > 1000) { fabT = now; fabU = show ? phoneUnread() : 0; } const u = fabU; const bb = f.querySelector('b'); const t = u ? String(u) : ''; if (bb.textContent !== t) bb.textContent = t; } }
  { const x = A.careerXp(), el = $('#hudCareer'); if (el) { (el.firstElementChild as HTMLElement).style.width = (x.xp / x.need * 100).toFixed(1) + '%'; el.title = `${A.careerTier().name} · career level ${x.lvl} (${x.xp}/${x.need} XP). Click for your progress.`; } }
  const pct = G.S.energy / G.S.maxEnergy * 100;
  $('#energyBar').style.width = pct + '%'; $('#energyBar').dataset.low = pct < 25 ? '1' : '';
  $('#energyTxt').textContent = `${Math.round(G.S.energy)}/${G.S.maxEnergy}`;
  const b = G.S.busy; $('#busy').hidden = !b;
  if (b) { $('#busyTxt').textContent = b.rt ? `${b.label} (desk tasks still work)` : b.label; $('#busyBar').style.setProperty('--p', Math.min(100, (G.S.hour - b.from) / Math.max(0.01, b.until - b.from) * 100) + '%'); }
  if (!renderHUD.av) { renderHUD.av = 1; portrait($('#hudAvatar'), G.S.player.look, {}); }
}
const TOAST_APPS: [RegExp, string, string][] = [
  [/\b(hired|accepted|declined your offer|applicant|requisition|candidate)\b/i, 'hire', 'Hiring'],
  [/\b(quit|resigned|counteroffer|promot|feud|morale|bench)/i, 'team', 'Team'],
  [/\b(won|award|lost|debrief)\b/i, 'pipe', 'Pipeline'],
  [/\b(proposal|submitted|RFP|sources sought|bid)\b/i, 'props', 'Proposals'],
  [/\b(CPARS|contract|stop-work|option year|cure notice|letter of concern)\b/i, 'contracts', 'Contracts'],
  [/\b(partner|teaming|prime)\b/i, 'partners', 'Partners'],
  [/\b(cash|loan|invoice|credit|payroll|factoring|paid)\b/i, 'fin', 'Finance'],
  [/\b(achievement|unlocked)\b/i, 'ach', 'Achievements'],
];
function toastApp(text: string) { for (const [re, id, name] of TOAST_APPS) if (re.test(text)) return { id, name }; return null; }
const KEYS: [string, string][][] = [
  [['Ctrl K or /', 'Jump to an app, person, contract or bid'], ['`', 'Switch between Desk and World'], ['H', 'Take out your phone (home screen)'], ['P', 'Pause or resume time'], ['Shift+1 to Shift+4', 'Pause, 1×, 5× or 20× speed'], ['Esc', 'Back, or close a pop-up'], ['?', 'Show this sheet']],
  [['Tab or Shift+Tab', 'Move between controls'], ['Arrows', 'Move to the nearest app, card, row or button'], ['Enter or Space', 'Open or press'], ['1 to 9', 'Open the app in dock slot 1 to 9: Dashboard, Mail, Chat, CRM, Documents, Sheets, Slides, Finance, Files unless you re-pinned them (on the phone: Phone, Messages, Mail, Huddle, Calendar, Maps…)'], ['Right-click or Shift+F10', 'Menu for the icon, window, file or desktop under the pointer or focus'], ['Alt+`', 'Switch between open windows'], ['Alt+Shift+Left or Alt+Shift+Right', 'Snap the window to half the screen (Up maximizes, Down minimizes)'], ['Alt+Shift+D', 'Show the desktop. Settings, Keyboard lists and rebinds the rest'], ['Esc', 'Back to the dock, or back to the home screen'], ['Page Up or Page Down', 'Phone: previous or next home screen page'], ['0 to 9', 'Phone keypad: dial']],
  [['W A S D or arrows', 'Walk, or drive in the city'], ['Tab', 'Open your desk'], ['1 to 4', 'Pause, 1×, 5× or 20× speed'], ['E, Enter or Space', 'Talk, use or enter'], ['Space (driving)', 'Handbrake'], ['C (driving)', 'Camera: chase, far chase, hood, overhead'], ['T (driving)', 'Gearbox: automatic or manual'], ['E / Q (manual gearbox)', 'Shift up / down'], ['F', 'Get out of the car and walk, or back in'], ['Shift (on foot)', 'Run'], ['Q or R (on foot)', 'Turn the camera (or drag)'], ['1 to 3 (street events)', 'Answer a passer-by'], ['T (on foot)', 'Ask a passer-by what they do (recruit them)'], ['G', 'GPS: pick a destination'], ['M', 'Full city map (click a place for GPS)'], ['N', 'Minimize or restore the minimap'], ['+ and -', 'Zoom the city']],
];
function toggleKeys() {
  let k = $('#keys');
  if (!k) { k = document.createElement('div'); k.id = 'keys'; k.hidden = true; document.body.appendChild(k); k.addEventListener('mousedown', ev => { if (ev.target === k) k.hidden = true; }); }
  if (!k.hidden) { k.hidden = true; return; }
  const col = (h, rows) => `<div><h3>${h}</h3><dl>${rows.map(([a, b]) => `<dt>${a.split(' or ').map(x => x.split(' to ').map(y => `<kbd>${y}</kbd>`).join(' to ')).join(' or ')}</dt><dd>${b}</dd>`).join('')}</dl></div>`;
  k.innerHTML = `<div class="kbox" role="dialog" aria-label="Keyboard shortcuts"><h2>Keyboard shortcuts</h2><div class="kcols">${col('Everywhere', KEYS[0])}${col('Desk and phone', KEYS[1])}${col('World', KEYS[2])}</div><p class="sub">Press <kbd>?</kbd> or <kbd>Esc</kbd> to close.</p></div>`;
  k.hidden = false;
}
function toast (text, kind) {
  const box = $('#toasts'), last = box.lastElementChild;
  if (last && last.dataset.text === text && !last.classList.contains('out')) { last.dataset.n = String(+(last.dataset.n || 1) + 1); last.textContent = `${text} (×${last.dataset.n})`; return; }
  const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = text; t.dataset.text = text;
  if (kind === 'good') sfx('good'); else if (kind === 'bad') sfx('bad'); else if (kind === 'trophy') sfx('trophy');
  // At a desk the computer shows its own notifications
  if (MODE === 'desk' && UI.osNotify && UI.osNotify(text, kind, toastApp(text))) { if (G.S) renderHUD(); return; }
  // Click a toast to open the app it is about; hovering keeps it on screen. Bad news stays up longer.
  const app = toastApp(text); if (app) { t.classList.add('link'); t.title = 'Open ' + app.name; t.onclick = () => { t.remove(); if (MODE !== 'desk') setMode('desk'); deskOpen(app.id); }; }
  box.appendChild(t); while (box.children.length > 4) box.firstElementChild.remove();
  let left = kind === 'bad' ? 5200 : 3200, held = false, t0 = performance.now();
  const tick = () => { if (!t.isConnected) return; if (!held) { left -= performance.now() - t0; } t0 = performance.now(); if (left <= 0) { t.classList.add('out'); setTimeout(() => t.remove(), 450); } else setTimeout(tick, 200); };
  t.onmouseenter = () => { held = true; }; t.onmouseleave = () => { held = false; t0 = performance.now(); left = Math.max(left, 1200); };
  setTimeout(tick, 200);
  if (G.S) renderHUD();
};
function showEvent (title, text, celebrate) {
  $('#evTitle').textContent = title; $('#evText').textContent = text;
  if (celebrate) { sfx('win'); setTimeout(() => confetti($('#event'), /first contract|Promotion/.test(title) ? 140 : 46), 60); }
  $('#event').classList.toggle('win', !!celebrate); $('#event').hidden = false; $('#evOk').focus();
};
$('#evOk').onclick = () => { $('#event').hidden = true; };
function showDialog (d) {
  W.dialogOpen = true; const box = $('#dialog');
  $('#dlgName').textContent = d.name; $('#dlgRole').textContent = d.role || ''; $('#dlgText').textContent = d.text;
  $('#dlgChoices').innerHTML = (d.choices || []).map((c, i) => `<button class="btn pri" data-i="${i}">${esc(c.label)}</button>`).join('') + `<button class="btn ghost" data-i="x">Leave</button>`;
  $('#dlgChoices').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; closeDialog(); if (b.dataset.i !== 'x') d.choices[+b.dataset.i].fn(); };
  const cv = $('#dlgFace'); cv.hidden = !d.look; if (d.look) spritePortrait(cv, d.look, { bg: '#dfe6ee' });
  box.hidden = false; setTimeout(() => $('#dlgChoices button').focus(), 0);
};
// a funny office moment waiting for your call: shown when nothing else is on screen
/** Letting someone go is a short conversation with three ways to handle it (uses the office-moment modal). */
function showFire(eid) {
  const e = G.S.employees.find(x => x.id === eid); if (!e) return;
  const box = $('#quirk'), kick = box.querySelector('.qkkicker'), k0 = kick.textContent;
  kick.textContent = 'A hard conversation'; $('#qkTitle').textContent = `Letting ${e.name} go`; $('#qkRole').textContent = A.titleOf(e);
  $('#qkText').textContent = `${e.name.split(' ')[0]} sits down across from you. ${e.morale < 45 ? 'They look like they saw this coming.' : 'They have no idea what this is about.'} How do you handle it?`;
  const cv = $('#qkFace'); cv.hidden = !e.look; if (e.look) spritePortrait(cv, e.look, { bg: '#dfe6ee' });
  const notes = { kind: 'Everyone else takes a small morale hit (-3).', generous: 'Costs more. The team barely flinches (-1), and they will send people your way.', cold: 'Cheapest. The office notices (-6), and they may vent online.' };
  $('#qkChoices').innerHTML = Object.entries(A.FIRE_STYLES).map(([k, v]) => { const o = A.fireOutcome(eid, k); return `<button data-i="${k}"><b>${esc(v.label)}</b><small>${o.weeks} weeks severance, ${A.money(o.sev)}. ${notes[k]}</small></button>`; }).join('') + '<button class="later" data-i="x">Not yet</button>';
  const close = () => { box.hidden = true; kick.textContent = k0; afterAction(); };
  $('#qkChoices').onclick = ev => {
    const b = ev.target.closest('[data-i]'); if (!b) return;
    if (b.dataset.i === 'x' || b.dataset.i === 'ok') { close(); return; }
    const err = A.adminTask('Letting someone go', 8, 1); if (err) { A.toast(err, 'bad'); close(); return; }
    const r = A.fire(eid, b.dataset.i); sfx('bad');
    $('#qkText').textContent = r; $('#qkChoices').innerHTML = '<button data-i="ok"><b>Back to work</b></button>'; $('#qkChoices button').focus();
  };
  box.hidden = false; setTimeout(() => $('#qkChoices button').focus(), 0);
}
(globalThis as any).__showFire = showFire;
function showQuirk() {
  const v = A.quirkView(); if (!v) return;
  if (W.dialogOpen || MG.open || !$('#event').hidden) { setTimeout(showQuirk, 1500); return; }
  const box = $('#quirk'); $('#qkTitle').textContent = v.title; $('#qkRole').textContent = v.role || ''; $('#qkText').textContent = v.text;
  const cv = $('#qkFace'); cv.hidden = !v.look; if (v.look) spritePortrait(cv, v.look, { bg: '#dfe6ee' });
  $('#qkChoices').innerHTML = v.choices.map((c, i) => `<button data-i="${i}"><b>${esc(c.label)}</b><small>${esc(c.note)}</small></button>`).join('') + '<button class="later" data-i="x">Decide later</button>';
  $('#qkChoices').onclick = e => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    if (b.dataset.i === 'x' || b.dataset.i === 'ok') { box.hidden = true; afterAction(); return; }
    const r = A.answerQuirk(+b.dataset.i); sfx(/[-]\d|took it hard|forgot|noticed/.test(r) ? 'bad' : 'good');
    $('#qkText').textContent = r; $('#qkChoices').innerHTML = '<button data-i="ok"><b>Back to work</b></button>'; $('#qkChoices button').focus();
  };
  box.hidden = false; setTimeout(() => $('#qkChoices button').focus(), 0);
}
function closeDialog() { $('#dialog').hidden = true; W.dialogOpen = false; $('#world').focus(); }
function confirmSleep () {
  const blk = A.sleepBlock(); if (blk) { toast(blk, 'bad'); return; }
  showDialog({ name: 'Bedtime', role: clockLabel(G.S.hour), text: G.S.day % 30 === 0 ? 'Tomorrow is month end: payroll and rent go out, contract revenue comes in. Sleep now?' : `Call it a day? Energy comes back by the hour: about 8 hours for a full tank. After 1 AM, late coffee or stress make sleep worse, and short nights build sleep debt.${(G.S as any).sleepDebt >= 1 ? ` You owe ${((G.S as any).sleepDebt).toFixed(1)} hours right now.` : ''}` + (A.away() && !A.ownsIn(A.curCity()) ? ` You are in ${A.cityOf(A.curCity()).name}: the hotel charges ${A.money(A.cityOf(A.curCity()).hotel)} tonight.` : ''), choices: [{ label: 'Sleep', fn: doSleep }] });
};
function doSleep() {
  const blk = A.sleepBlock(); if (blk) { toast(blk, 'bad'); return; }
  A.sleep(); A.save(); afterAction();
  if (A.away()) { if (MODE === 'world') enterScene('city', A.curCity() + (A.ownsIn(A.curCity()) ? '_realty' : '_hotel')); }
  else if (G.S.scene !== 'apartment' && MODE === 'world') { enterScene('apartment', 'sleep'); }
  W.fade = 1; toast(`Good morning. ${dateLabel(G.S.day)}`);
  refreshScene();
}
$('#btnSleep').onclick = () => { if (G.S.hour >= 24) { doSleep(); return; } setMode('world'); confirmSleep(); };
$('#tabDesk').onclick = () => setMode('desk');
$('#tabWorld').onclick = () => setMode('world');
initHudTips(); initStory(); initTutorial();
$('#btnMenu').onclick = () => { $('#menu').hidden = !$('#menu').hidden; };
const soundLabel = () => { $('#mSound').textContent = soundOn() ? 'Sound: on' : 'Sound: off'; };
soundLabel();
$('#mSound').onclick = () => { setSound(!soundOn()); soundLabel(); };
const c3Label = () => { $('#m3d').textContent = use3d() ? '3D graphics: on' : '3D graphics: off (classic 2D)'; };
$('#m3d').onclick = () => { set3d(!use3d()); c3Label(); if (G.S?.scene === 'city') enterScene('city'); }; c3Label();
// [gpu] the new renderer is chosen when the page loads, so switching saves and reloads
$('#mGpu').textContent = `New renderer (preview): ${gpuChosen() ? 'on' : 'off'}`;
$('#mGpu').onclick = () => { if (gameOn && !A.save()) { toast('Could not save, so the renderer was not changed', 'bad'); return; } chooseGPU(!gpuChosen()); location.reload(); };
// graphics preset for the 3D city (Low / Medium / High), saved in localStorage 'govcon-gfx'; the city applies it live
// speed test: fixed views of the 3D city at the current preset, with a result the player can copy
$('#mBench').onclick = async () => {
  $('#menu').hidden = true; const c3 = (window as any).__c3;
  if (G.S?.scene !== 'city' || !c3 || !c3.ready || !use3d()) { toast('Go outside into the 3D city first, then run the speed test', 'bad'); return; }
  const box = $('#bench'), body = $('#bnBody'), copy = $('#bnCopy'), close = $('#bnClose'); box.hidden = false; box.classList.add('run'); copy.hidden = close.hidden = true;
  close.onclick = () => { box.hidden = true; };
  try {
    const res = await runBench(c3, (label, k, n) => { body.textContent = `View ${k + 1} of ${n}: ${label}. Leave this window in front, it takes about half a minute.`; });
    const text = benchText(res); console.log(text); body.textContent = ''; const pre = document.createElement('pre'); pre.textContent = text; body.append(pre);
    copy.hidden = false; copy.textContent = 'Copy results'; copy.onclick = async () => { try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; } catch { getSelection()?.selectAllChildren(pre); copy.textContent = 'Selected: press Ctrl+C'; } };
  } catch (e) { console.warn('speed test failed', e); body.textContent = 'The speed test could not finish. Close this and try again from the street.'; }
  box.classList.remove('run'); close.hidden = false; close.focus();
}; (window as any).__bench = { VIEWS, holdView, runBench };
$('#mGfx').value = gfxLevel(); $('#mGfx').onchange = (e) => { setGfx(e.target.value); postLabel(); };
// mixer sliders in the menu (Master, Effects, Ambience, Music), saved in localStorage 'govcon-vol'
for (const el of document.querySelectorAll('#menu input[data-vol]')) { const ch = el.dataset.vol; el.value = String(Math.round(getVol(ch) * 100)); el.oninput = () => setVol(ch, +el.value / 100); }
setInterval(() => { try { musicTick(G); } catch (e) { /* audio is optional */ } }, 150); (globalThis as any).__musicMood = musicMood;
const postLabel = () => { $('#mPost').textContent = `Post effects: ${postOn() ? 'on' : 'off'}`; };
$('#mPost').onclick = () => { setPost(!postOn()); postLabel(); }; postLabel();
addEventListener('pointerdown', unlockAudio, true); addEventListener('keydown', unlockAudio, true);
addEventListener('click', (e) => { if (e.target.closest && e.target.closest('button')) sfx('click'); }, true);
$('#mSave').onclick = () => { { const ok = A.save(); toast(ok ? 'Game saved in this browser' : 'Could not save in this browser', ok ? '' : 'bad'); } $('#menu').hidden = true; };
$('#mHelp').onclick = () => { $('#menu').hidden = true; showEvent('How to play', 'Every day you get energy and hours until midnight. Spend them at your desk (find bids, write proposals, deliver work) or out in the world (gym, coffee shop networking, industry days at the Federal Center).\n\nWin small work first to build past performance and reputation. Then hire people, assign them to contracts and workstreams, lease an office, and grow.\n\nKeys: Tab goes from the world to your desk, ` (backquote) switches back and forth, H takes out your phone, ? lists every shortcut. WASD or arrows to walk, E or Space to interact. Sleep in your bed or with the moon button.'); };
$('#mQuit').onclick = () => { A.save(); location.reload(); };
// save slots: from the menu you can save or load; from the title screen, load only
function showSlots(canSave) {
  const fmt = i => i ? `<b>${i.company}</b><small>${A.dateLabel(i.day, { month: 'short', day: 'numeric', year: 'numeric' })} · ${A.money(i.cash)} · saved ${new Date(i.at).toLocaleString()}</small>` : '<b>Empty</b><small>Nothing saved here yet</small>';
  $('#slotList').innerHTML = [1, 2, 3].map(n => { const i = A.slotInfo(n); return `<div class="slot"><div>Slot ${n}: ${fmt(i)}</div><div class="acts">${canSave ? `<button class="btn sm" data-slot-save="${n}">Save here</button>` : ''}${i ? `<button class="btn sm gold" data-slot-load="${n}">Load</button><button class="btn sm ghost" data-slot-del="${n}" title="Delete this save">Delete</button>` : ''}</div></div>`; }).join('');
  $('#slotExport').hidden = !canSave;
  $('#slots').hidden = false;
}
$('#slotExport').onclick = () => {
  const blob = new Blob([A.exportSave()], { type: 'application/json' }), a = document.createElement('a');
  const nm = String(G.S.player.company || 'govcon').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  a.href = URL.createObjectURL(blob); a.download = `${nm}-day${G.S.day}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Save exported to your downloads');
};
$('#slotImport').onclick = () => $('#slotFile').click();
$('#slotFile').onchange = async () => {
  const f = $('#slotFile').files[0]; $('#slotFile').value = ''; if (!f) return;
  const ok = A.importSave(await f.text());
  if (ok) { $('#slots').hidden = true; startGame(); toast(`Loaded ${G.S.player.company}`); } else toast('That file is not a GovCon Tycoon save', 'bad');
};
$('#mSlots').onclick = () => { $('#menu').hidden = true; showSlots(true); };
$('#btnSlots').onclick = () => showSlots(false);
// credits and licence notices (title screen and menu)
const openCredits = () => { $('#crVer').textContent = `GovCon Tycoon ${VERSION}`; $('#credits').hidden = false; setTimeout(() => $('#crClose').focus(), 30); };
initSandbox(); $('#mSandbox').onclick = () => { $('#menu').hidden = true; openSandbox(); };
$('#btnCredits').onclick = openCredits; $('#mCredits').onclick = () => { $('#menu').hidden = true; openCredits(); };
$('#mVer').textContent = `Version ${VERSION.replace(/^v/, '')}`;
$('#crClose').onclick = () => { $('#credits').hidden = true; };
$('#credits').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); $('#credits').hidden = true; } });
$('#credits').addEventListener('click', (e) => { if (e.target === $('#credits')) $('#credits').hidden = true; });
$('#slotClose').onclick = () => { $('#slots').hidden = true; };
$('#slotList').onclick = ev => {
  const t = ev.target.closest('button'); if (!t) return;
  if (t.dataset.slotSave) { const ok = A.saveSlot(+t.dataset.slotSave); toast(ok ? `Saved to slot ${t.dataset.slotSave}` : 'Could not save', ok ? '' : 'bad'); showSlots(true); }
  if (t.dataset.slotDel) { if (t.dataset.armed) { A.deleteSlot(+t.dataset.slotDel); toast(`Slot ${t.dataset.slotDel} deleted`); showSlots(!!G.S); } else { t.dataset.armed = '1'; t.textContent = 'Really delete?'; } return; }
  if (t.dataset.slotLoad) { if (A.loadSlot(+t.dataset.slotLoad)) { $('#slots').hidden = true; startGame(); } else toast('That slot could not be loaded', 'bad'); }
};
$('#pane').addEventListener('click', onDeskClick);
initBuild();
$('#dock').addEventListener('click', onDeskClick);
$('#pane').addEventListener('change', onDeskChange);

// keyboard
const keyMap = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, w: 1, a: 1, s: 1, d: 1, W: 1, A: 1, S: 1, D: 1, ' ': 1, Shift: 1, q: 1, Q: 1, r: 1, R: 1 };
const overlayOpen = () => MG.open || !$('#event').hidden || ($('#keys') && !$('#keys').hidden) || jumpOpen() || !$('#quirk').hidden || !$('#slots').hidden || ($('#mg') && !$('#mg').hidden);
const plainKey = e => !e.ctrlKey && !e.metaKey && !e.altKey;
addEventListener('keydown', e => {
  if ($('#s-game').hidden) return;
  if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey) && !MG.open) { e.preventDefault(); if (jumpOpen()) closeJump(); else { if (MODE !== 'desk') setMode('desk'); openJump(); } return; }
  // the phone (home screen, apps, keypad, Esc to go back) gets first say on the desk
  if (MODE === 'desk' && !overlayOpen() && phoneKey(e)) { e.preventDefault(); return; }
  // the computer (GovOS): Esc closes the launcher or the focused window, arrows move inside a window, 1 to 9 open dock apps
  if (MODE === 'desk' && !MG.open && $('#event').hidden && $('#quirk').hidden && !($('#keys') && !$('#keys').hidden) && osKey(e)) { e.preventDefault(); return; }
  // a field typed in on the desk can keep focus after switching to the world (or after clicking back into the
  // window); hidden fields must never swallow driving keys
  if (e.target.matches('input,select,textarea')) { if (MODE === 'world' && !e.target.closest('#dialog,#quirk,#event,#jump,#build') ) { e.target.blur(); $('#world').focus(); } else { if (e.key === 'Escape' && MODE === 'desk' && $('#pane').contains(e.target)) { e.target.blur(); focusDock(); } return; } }
  if (e.key === '/' && !MG.open && !W.dialogOpen && MODE === 'desk') { e.preventDefault(); openJump(); return; }
  if (e.key === '?') { e.preventDefault(); toggleKeys(); return; }
  if (e.key === 'Escape' && $('#keys') && !$('#keys').hidden) { $('#keys').hidden = true; return; }
  if (MG.open) { if (e.key === 'Escape') closeMinigame(); return; }
  if (e.key === '`' && plainKey(e)) { e.preventDefault(); if (W.dialogOpen) closeDialog(); setMode(MODE === 'desk' ? 'world' : 'desk'); return; }
  // Tab opens the desk from the world; on the desk it moves focus like any web page
  if (e.key === 'Tab' && MODE === 'world') { e.preventDefault(); if (W.dialogOpen) closeDialog(); setMode('desk'); return; }
  if (e.key === 'Tab') return;
  if ((e.key === 'p' || e.key === 'P') && plainKey(e)) { setSpeed(SPEED ? 0 : 1); return; }
  if ((e.key === 'h' || e.key === 'H') && plainKey(e) && $('#event').hidden && !W.dialogOpen && !(MODE === 'world' && G.S.scene === 'city' && cityMapOpen())) { e.preventDefault(); if (MODE === 'desk' && phoneOverlay()) { closeOverlay(); return; } if (MODE !== 'desk') setMode('desk'); openPhone(); return; }
  // speed: 1 to 4 in the world, Shift+1 to 4 anywhere. On the desk the number keys open apps.
  const dig = /^Digit([1-9])$/.exec(e.code || '');
  if (dig && e.shiftKey && +dig[1] <= 4 && plainKey(e)) { setSpeed(+dig[1] - 1); return; }
  if (MODE === 'desk' && dig && plainKey(e) && !e.shiftKey && $('#event').hidden) {
    const id = dockOrder()[+dig[1] - 1]; if (id) { e.preventDefault(); deskOpen(id); focusDock(); } return;
  }
  if (['1', '2', '3', '4'].includes(e.key)) { setSpeed(+e.key - 1); return; }
  if (MODE === 'world' && !W.dialogOpen && $('#event').hidden && buildKey(e)) { e.preventDefault(); return; }
  if (e.key === 'Escape' && MODE === 'world' && G.S.scene === 'city' && cityMapKey('Escape')) return;
  if (e.key === 'Escape') {
    if (!$('#event').hidden) $('#event').hidden = true; else if (W.dialogOpen) closeDialog();
    else if (MODE === 'desk' && $('#pane').contains(document.activeElement)) focusDock();
    return;
  }
  if (MODE === 'desk') {
    if (overlayOpen()) return;
    if (activate(e)) { e.preventDefault(); return; }
    if (e.key.startsWith('Arrow') && plainKey(e) && !e.shiftKey) {
      if (dockKey(e)) { e.preventDefault(); return; }
      const t = document.activeElement, ph = $('#phone .pscr');
      if (ph && ph.contains(t)) { if (spatialMove(ph, t, e.key)) e.preventDefault(); return; }
      if ($('#pane').contains(t) && t !== $('#pane')) { if (spatialMove($('#pane'), t, e.key)) e.preventDefault(); else if (e.key === 'ArrowLeft') { e.preventDefault(); focusDock(); } return; }
      if (!t || t === document.body) { e.preventDefault(); deskFocus(); }
    }
    return;
  }
  if (MODE !== 'world') return;
  if (keyMap[e.key]) { W.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true; e.preventDefault(); }
  if ((e.key === 'e' || e.key === 'E' || e.key === 'Enter' || (e.key === ' ' && G.S.scene !== 'city')) && !W.dialogOpen && $('#event').hidden) { e.preventDefault(); interact(); }
  if (G.S.scene === 'city' && !W.dialogOpen) {
    if (e.key === 'g' || e.key === 'G') { if (cityMapOpen()) cityMapKey('Escape'); openGps(); }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && cityMapKey(e.key)) e.preventDefault();
    if ((e.key === 'f' || e.key === 'F') && $('#event').hidden && !e.ctrlKey && !e.metaKey) { e.preventDefault(); cityFoot(); }
    if (e.key === '+' || e.key === '=') cityZoom(1); if (e.key === '-' || e.key === '_') cityZoom(-1);
  }
});
addEventListener('keyup', e => { if (keyMap[e.key]) W.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; });
addEventListener('blur', () => { for (const k in W.keys) W.keys[k] = false; });
addEventListener('focus', () => { if (MODE === 'world' && !W.dialogOpen) $('#world').focus(); });
document.addEventListener('visibilitychange', () => { for (const k in W.keys) W.keys[k] = false; if (document.hidden) autoSave(); });
// Autosave: every 2 real minutes while playing and whenever the tab or window goes away, so closing the game mid-day
// no longer loses everything since you last slept.

function autoSave() { if (gameOn && G.S && !MG.open) A.save(); }
let lastAuto = Date.now();
setInterval(() => { const m = (globalThis as any).__autosaveMin ?? 2; if (m > 0 && Date.now() - lastAuto >= m * 60000) { lastAuto = Date.now(); autoSave(); } }, 15000);
addEventListener('pagehide', autoSave);
document.querySelector('.worldwrap')?.addEventListener('pointerdown', e => { if (!e.target.closest('button,input,select,textarea,#dialog')) $('#world').focus(); });
// touch pad
document.querySelectorAll('#pad [data-k]').forEach(b => {
  const k = b.dataset.k;
  const on = e => { e.preventDefault(); W.keys[k] = true; }, off = e => { e.preventDefault(); W.keys[k] = false; };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
});
$('#padAct').onclick = () => interact();
$('#world').addEventListener('wheel', e => { if (G.S && G.S.scene === 'city') { e.preventDefault(); const r = $('#world').getBoundingClientRect(); if (!cityMapWheel(e.clientX - r.left, e.clientY - r.top, e.deltaY)) cityZoom(-e.deltaY); } }, { passive: false });
$('#world').addEventListener('click', e => { if (!G.S || G.S.scene !== 'city') return; const r = $('#world').getBoundingClientRect(); cityMapClick(e.clientX - r.left, e.clientY - r.top); });
function openGps() {
  const groups = { home: 'Home', gym: 'Gyms', club: 'Gyms', coffee: 'Food', restaurant: 'Food', office: 'Offices', tower: 'Contractor offices', agency: 'Federal agencies', fedcenter: 'Federal agencies', local: 'Local government', venue: 'Events', hotel: 'Events', golf: 'Sport', landmark: 'Sights', dealer: 'Cars' };
  showDialog({ name: 'Where to?', role: 'GPS · press G any time', text: 'Pick a destination and follow the gold route on the minimap. Press M for the full city map, where you can click any place.', choices: CITY.places.map(p => ({ p, g: groups[p.kind] || 'Other places' })).sort((a, b) => a.g === b.g ? a.p.name.localeCompare(b.p.name) : a.g === 'Home' ? -1 : b.g === 'Home' ? 1 : a.g.localeCompare(b.g)).map(({ p, g }) => ({ label: `${p.name} · ${g}`, fn: () => cityTarget(p.id) })) });
}
$('#prompt').onclick = () => interact();

// boot
loadRB(); onSpritesReady(function again() { if (RB.ready && !$('#s-look').hidden) renderCreator(); });
$('#btnContinue').hidden = !A.hasSave();
$('#btnSlots').hidden = ![1, 2, 3].some(n => A.slotInfo(n));
showScreen('s-title'); requestAnimationFrame(titleLoop);

// wire the shell into the sim and the other UI modules
function gpsTo(id) {
  const p = (CITY.places || []).find(x => x.id === id) || PLACES.find(x => x.id === id);
  if (A.curCity() !== 'dc' && !(CITY.places || []).some(x => x.id === id)) { toast(`You are out of town. ${p ? p.name : 'Their office'} is in D.C.`, 'bad'); return; }
  cityTarget(id); setMode('world');
  if (G.S.scene !== 'city') toast(`GPS set to ${p ? p.name : 'their office'}. Head outside and follow the gold arrow.`);
}
Object.assign(UI, { gpsTo, openGym, closeMinigame, openWardrobe: () => openWardrobe(), showQuirk: () => showQuirk(), afterAction, setMode, confirmSleep, showDialog, openMinigame, toast, enterScene: (id, sp) => enterScene(id, sp), dialogOpen: () => { // self-heal: flags left set by a dialog or minigame that closed some other way must never freeze driving
    if (W.dialogOpen && $('#dialog').hidden) W.dialogOpen = false;
    if (MG.open && $('#mg') && $('#mg').hidden) MG.open = false;
    return W.dialogOpen || !$('#event').hidden || MG.open; }, get keys() { return W.keys; } });
let pendingRender = false, lastSoft = 0;
A.bus.on(e => {
  if (e.type === 'toast') toast(e.text, e.kind);
  else if (e.type === 'xp') xpFly(e.n);
  else if (e.type === 'levelup') levelBurst(e.lvl);
  else if (e.type === 'modal') { if (e.reveal && !((globalThis as any).__qgSkipping?.())) showReveal(e.reveal, () => showEvent(e.title, e.text, e.celebrate)); else showEvent(e.title, e.text, e.celebrate); }
  else if (e.type === 'quirk') setTimeout(showQuirk, 400);
  else if (e.type === 'changed' && G.S && !pendingRender) {
    pendingRender = true;
    // While the clock runs, sim ticks can fire many changes a second: redraw the desk at most ~5 times a second
    // and never under the player's cursor (a focused field or open select). Player actions still redraw at once.
    const running = !paused() && SPEEDS[SPEED] > 0;
    if (!running) queueMicrotask(() => { pendingRender = false; afterAction(); });
    else { const wait = Math.max(0, 200 - (performance.now() - lastSoft)); setTimeout(() => { pendingRender = false; lastSoft = performance.now(); renderHUD(); if (MODE === 'desk') renderDesk(true); else if (W.scene && G.S.scene === 'office') refreshScene(); }, wait); }
  }
});
// exposed for automated browser tests
window.__game = A;
window.__ui = { deskOpen, openGym, openWardrobe, W, CITY, enterScene, afterAction, unreachablePlaces, useCity, cityLoading, weatherFor, setMode };
loadWorldData();

// keyboard-only focus rings: set on Tab/arrows, cleared by the mouse
addEventListener('keydown', e => { if (/^(Tab|Arrow|Page|Home|End)/.test(e.key)) document.documentElement.dataset.kbd = '1'; }, true);
addEventListener('pointerdown', () => { delete document.documentElement.dataset.kbd; }, true);
