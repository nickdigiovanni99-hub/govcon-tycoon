// GovCon Tycoon: shell, setup, HUD, input
{
const $ = s => document.querySelector(s);
let MODE = 'desk';
const setup = { bg: null, look: { skin: LOOK.skin[1], hair: 'Short', hairColor: LOOK.hairColor[1], outfit: 'Suit', outfitColor: LOOK.outfitColor[0] }, name: '', company: '', wosb: false };

// ---------- title screen art ----------
let titleRun = true;
const walkers = Array.from({ length: 7 }, (_, i) => ({ x: Math.random(), sp: 0.03 + Math.random() * 0.03, look: randomLookSeed(i * 17 + 3), lane: i % 2 }));
function titleLoop(ts) {
  if (!titleRun) return;
  const cv = $('#titleArt'), ctx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1;
  const w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const t = ts / 1000;
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#16394a'); g.addColorStop(0.55, '#3f7a8a'); g.addColorStop(1, '#e6b98a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,236,190,0.9)'; ctx.beginPath(); ctx.arc(w * 0.78, h * 0.5, Math.min(w, h) * 0.08, 0, 7); ctx.fill();
  const base = h * 0.72;
  // dome
  const dx = w * 0.5, dw = Math.min(w * 0.22, 260);
  ctx.fillStyle = '#21485a';
  ctx.fillRect(dx - dw * 1.3, base - dw * 0.35, dw * 2.6, dw * 0.35);
  ctx.fillRect(dx - dw * 0.5, base - dw * 0.62, dw, dw * 0.3);
  ctx.beginPath(); ctx.ellipse(dx, base - dw * 0.62, dw * 0.38, dw * 0.42, 0, Math.PI, 0); ctx.fill();
  ctx.fillRect(dx - 4, base - dw * 1.16, 8, dw * 0.14);
  for (let i = 0; i < 9; i++) { ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(dx - dw * 0.45 + i * dw * 0.11, base - dw * 0.58, 4, dw * 0.24); }
  // towers
  const seeds = [0.05, 0.12, 0.2, 0.27, 0.68, 0.74, 0.86, 0.93];
  seeds.forEach((s, i) => { const bh = h * (0.18 + hashStr(i) * 0.22), bw = w * 0.06; ctx.fillStyle = i % 2 ? '#1c3f50' : '#234c5e'; ctx.fillRect(w * s, base - bh, bw, bh);
    ctx.fillStyle = 'rgba(255,220,150,0.5)'; for (let y = 0; y < bh / 18 - 1; y++) for (let x = 0; x < 3; x++) if (hashStr(i * 50 + y * 3 + x) > 0.55) ctx.fillRect(w * s + 6 + x * bw / 3.2, base - bh + 10 + y * 18, bw / 5, 8); });
  ctx.fillStyle = '#c9c2b2'; ctx.fillRect(0, base, w, h - base);
  ctx.fillStyle = '#b5ad9b'; ctx.fillRect(0, base, w, 6);
  walkers.forEach(p => { p.x += p.sp * 0.016 * (p.lane ? -1 : 1); if (p.x > 1.08) p.x = -0.08; if (p.x < -0.08) p.x = 1.08;
    drawPerson(ctx, p.x * w, base + 36 + p.lane * 34, p.look, { s: Math.max(1.1, h / 420), dir: p.lane ? 'left' : 'right', t: t + p.x * 5, moving: true }); });
  requestAnimationFrame(titleLoop);
}

// ---------- setup ----------
function showScreen(id) { document.querySelectorAll('.screen').forEach(s => s.hidden = s.id !== id); }
function renderBgCards() {
  $('#bgCards').innerHTML = BACKGROUNDS.map(b => `<button class="bgcard ${setup.bg === b.id ? 'on' : ''}" data-bg="${b.id}">
    <h3>${b.name}</h3><p class="sub">${b.sub}</p><p class="blurb">${b.blurb}</p>
    <dl><div><dt>Cash</dt><dd>${moneyShort(b.cash)}</dd></div><div><dt>Reputation</dt><dd>${b.rep}</dd></div><div><dt>Contacts</dt><dd>${b.contacts}</dd></div></dl>
    <p class="perk">${b.perk}</p></button>`).join('');
}
function renderCreator() {
  const sw = (key, vals, isColor) => `<div class="opt"><span>${{ skin: 'Skin tone', hair: 'Hair', hairColor: 'Hair color', outfit: 'Outfit', outfitColor: 'Outfit color' }[key]}</span><div class="sws">${vals.map(v => isColor
    ? `<button class="sw ${setup.look[key] === v ? 'on' : ''}" style="--c:${v}" data-k="${key}" data-v="${v}" aria-label="${key} ${v}"></button>`
    : `<button class="txt ${setup.look[key] === v ? 'on' : ''}" data-k="${key}" data-v="${v}">${v}</button>`).join('')}</div></div>`;
  $('#creatorOpts').innerHTML = sw('skin', LOOK.skin, 1) + sw('hair', LOOK.hair) + sw('hairColor', LOOK.hairColor, 1) + sw('outfit', LOOK.outfit) + sw('outfitColor', LOOK.outfitColor, 1);
  const bg = BACKGROUNDS.find(b => b.id === setup.bg);
  $('#creatorBg').textContent = bg ? `${bg.name} · ${moneyShort(bg.cash)} starting cash` : '';
}
let previewT = 0;
function previewLoop() { if ($('#s-look').hidden) return; previewT += 0.016; drawAvatarCanvas($('#preview'), setup.look, { full: true, t: previewT }); requestAnimationFrame(previewLoop); }

$('#btnNew').onclick = () => { showScreen('s-bg'); renderBgCards(); };
$('#btnContinue').onclick = () => { if (load()) startGame(); };
$('#bgCards').onclick = e => { const b = e.target.closest('[data-bg]'); if (!b) return; setup.bg = b.dataset.bg; renderBgCards(); $('#bgNext').disabled = false; };
$('#bgNext').onclick = () => { showScreen('s-look'); renderCreator(); if (!$('#company').value) $('#company').value = pick(COMPANY_PREFIX) + ' ' + pick(COMPANY_SUFFIX); previewLoop(); };
$('#lookBack').onclick = () => showScreen('s-bg');
$('#creatorOpts').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; setup.look[b.dataset.k] = b.dataset.v; renderCreator(); };
$('#randomize').onclick = () => { setup.look = randomLook(); renderCreator(); };
$('#founderForm').onsubmit = e => {
  e.preventDefault();
  const name = $('#fname').value.trim() || 'Alex Morgan', company = $('#company').value.trim() || 'Potomac Solutions';
  newGame(setup.bg, { name, company, look: { ...setup.look }, wosb: $('#wosb').checked });
  save(); startGame(); showEvent('Day one', `It is ${dateLabel(1)}, 7:00 AM. You are sitting at your kitchen table with a laptop and ${money(S.cash)}. Nobody in government knows ${company} exists yet.\n\nStart by registering in SAM and scanning for micro-purchases. Press Tab to switch between your desk and the world.`);
};

// ---------- game shell ----------
function startGame() {
  titleRun = false; showScreen('s-game');
  W.scene = null; enterScene(S.scene || 'apartment', S.px, S.py);
  setMode('desk'); afterAction();
}
window.setMode = function (m) {
  MODE = m; $('#s-game').dataset.mode = m;
  $('#tabDesk').classList.toggle('on', m === 'desk'); $('#tabWorld').classList.toggle('on', m === 'world');
  if (m === 'world') { if (!W.running) { W.running = true; W.last = 0; requestAnimationFrame(worldLoop); } $('#world').focus(); }
  else { W.running = false; renderDesk(); }
};
window.afterAction = function () {
  if (!S) return;
  renderHUD();
  if (MODE === 'desk') renderDesk();
  if (W.scene && S.scene === 'office' && MODE === 'world') W.scene = SCENES.office();
};
function renderHUD() {
  $('#hudCompany').textContent = S.player.company;
  $('#hudDate').textContent = dateLabel(S.day, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  $('#hudClock').textContent = clockLabel(S.hour);
  $('#hudCash').textContent = money(S.cash); $('#hudCash').classList.toggle('neg', S.cash < 0);
  $('#hudRep').textContent = Math.round(S.rep);
  const pct = S.energy / S.maxEnergy * 100;
  $('#energyBar').style.width = pct + '%'; $('#energyBar').dataset.low = pct < 25 ? '1' : '';
  $('#energyTxt').textContent = `${Math.round(S.energy)}/${S.maxEnergy}`;
  const hav = $('#hudAvatar'); drawAvatarCanvas(hav, S.player.look, {});
}
window.toast = function (text, kind) {
  const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = text;
  $('#toasts').appendChild(t); setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3100);
  if (S) renderHUD();
};
window.showEvent = function (title, text, celebrate) {
  $('#evTitle').textContent = title; $('#evText').textContent = text;
  $('#event').classList.toggle('win', !!celebrate); $('#event').hidden = false; $('#evOk').focus();
};
$('#evOk').onclick = () => { $('#event').hidden = true; };
window.showDialog = function (d) {
  W.dialogOpen = true; const box = $('#dialog');
  $('#dlgName').textContent = d.name; $('#dlgRole').textContent = d.role || ''; $('#dlgText').textContent = d.text;
  $('#dlgChoices').innerHTML = (d.choices || []).map((c, i) => `<button class="btn pri" data-i="${i}">${esc(c.label)}</button>`).join('') + `<button class="btn ghost" data-i="x">Leave</button>`;
  $('#dlgChoices').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; closeDialog(); if (b.dataset.i !== 'x') d.choices[+b.dataset.i].fn(); };
  const cv = $('#dlgFace'); cv.hidden = !d.look; if (d.look) drawAvatarCanvas(cv, d.look, { bg: '#dfe9ee' });
  box.hidden = false; setTimeout(() => $('#dlgChoices button').focus(), 0);
};
function closeDialog() { $('#dialog').hidden = true; W.dialogOpen = false; $('#world').focus(); }
window.confirmSleep = function () {
  showDialog({ name: 'Bedtime', role: clockLabel(S.hour), text: S.day % 30 === 0 ? 'Tomorrow is month end: payroll and rent go out, contract revenue comes in. Sleep now?' : 'Call it a day? Energy refills overnight. Going to bed after 11 PM costs 15 energy tomorrow.', choices: [{ label: 'Sleep', fn: doSleep }] });
};
function doSleep() {
  const before = S.day; sleep();
  if (S.scene !== 'apartment' && MODE === 'world') { enterScene('apartment', 2, 5.6); }
  W.fade = 1; toast(`Good morning. ${dateLabel(S.day)}`);
  if (W.scene) { const id = S.scene; W.scene = SCENES[id](); }
}
$('#btnSleep').onclick = () => { if (S.hour >= 24) { doSleep(); return; } setMode('world'); confirmSleep(); };
$('#tabDesk').onclick = () => setMode('desk');
$('#tabWorld').onclick = () => setMode('world');
$('#btnMenu').onclick = () => { $('#menu').hidden = !$('#menu').hidden; };
$('#mSave').onclick = () => { toast(save() ? 'Game saved in this browser' : 'Could not save in this browser', save() ? '' : 'bad'); $('#menu').hidden = true; };
$('#mHelp').onclick = () => { $('#menu').hidden = true; showEvent('How to play', 'Every day you get energy and hours until midnight. Spend them at your desk (find bids, write proposals, deliver work) or out in the world (gym, coffee shop networking, industry days at the Federal Center).\n\nWin small work first to build past performance and reputation. Then hire people, assign them to contracts and workstreams, lease an office, and grow.\n\nKeys: Tab switches desk and world. WASD or arrows to walk, E or Space to interact. Sleep in your bed or with the moon button.'); };
$('#mQuit').onclick = () => { save(); location.reload(); };
$('#pane').addEventListener('click', onDeskClick);
$('#dock').addEventListener('click', onDeskClick);
$('#pane').addEventListener('change', onDeskChange);

// keyboard
const keyMap = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, w: 1, a: 1, s: 1, d: 1, W: 1, A: 1, S: 1, D: 1 };
addEventListener('keydown', e => {
  if ($('#s-game').hidden) return;
  if (e.target.matches('input,select,textarea')) return;
  if (e.key === 'Tab') { e.preventDefault(); if (W.dialogOpen) closeDialog(); setMode(MODE === 'desk' ? 'world' : 'desk'); return; }
  if (e.key === 'Escape') { if (!$('#event').hidden) $('#event').hidden = true; else if (W.dialogOpen) closeDialog(); return; }
  if (MODE !== 'world') return;
  if (keyMap[e.key]) { W.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true; e.preventDefault(); }
  if ((e.key === 'e' || e.key === 'E' || e.key === ' ') && !W.dialogOpen && $('#event').hidden) { e.preventDefault(); interact(); }
});
addEventListener('keyup', e => { if (keyMap[e.key]) W.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; });
addEventListener('blur', () => W.keys = {});
// touch pad
document.querySelectorAll('#pad [data-k]').forEach(b => {
  const k = b.dataset.k;
  const on = e => { e.preventDefault(); W.keys[k] = true; }, off = e => { e.preventDefault(); W.keys[k] = false; };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
});
$('#padAct').onclick = () => interact();
$('#prompt').onclick = () => interact();

// boot
$('#btnContinue').hidden = !hasSave();
showScreen('s-title'); requestAnimationFrame(titleLoop);
}
