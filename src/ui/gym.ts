// @ts-nocheck
// GovCon Tycoon: the gym. A workout is a short circuit of three exercises, each a small timing game.
// How well you move decides how much fitness the session earns (sim: workout 'gym:<q>:<mix>').
// Cardio: treadmill intervals (hold to hit a heart-rate zone), rowing (time the catch).
// Strength: back squat (release at depth), bench press (keep the bar level), deadlift (brace on the ring),
// dumbbell curls (tempo).
import * as A from '../api';
import { UI } from './hooks';
import { MG, mgRoot, makeFx, confetti, MGHooks } from './minigames';
import { sfx, mgNote, mgKick, mgHat, mgTick, mgThud } from './audio';

const { G } = A as any;
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SERIF = '"Source Serif 4", Georgia, serif';

const EX = [
  { id: 'tread', name: 'Treadmill intervals', kind: 'cardio', blurb: 'Hold to speed up, let go to ease off. Keep your heart rate inside the green zone as it moves.', how: 'Hold Space, or press and hold the screen, to speed up. Let go to slow down.' },
  { id: 'row', name: 'Rowing machine', kind: 'cardio', blurb: 'Drive the moment the seat slides into the catch. Rushed or late strokes slow the boat.', how: 'Press Space or tap when the seat reaches the green catch zone.' },
  { id: 'squat', name: 'Back squat', kind: 'strength', blurb: 'Hold to sink, release at depth. Too shallow does not count, too deep and you get stuck.', how: 'Hold Space or press the screen to go down. Let go inside the green depth band.' },
  { id: 'bench', name: 'Bench press', kind: 'strength', blurb: 'The bar wants to tip. Push the low side up and keep it level all the way to lockout.', how: 'Hold Left/Right (or A/D), or press the left or right half of the screen, to level the bar.' },
  { id: 'dead', name: 'Deadlift', kind: 'strength', blurb: 'Brace before you pull. Hit the moment the ring closes on the target circle.', how: 'Press Space or tap when the shrinking ring lines up with the gold circle.' },
  { id: 'curl', name: 'Dumbbell curls', kind: 'strength', blurb: 'Slow and controlled. Curl on the beat as each rep reaches the line.', how: 'Press Space or tap when each beat crosses the line.' },
];
const ICON = {
  tread: '<svg viewBox="0 0 48 48"><path d="M6 38h36" /><path d="M10 38l6-18h22" /><circle cx="27" cy="11" r="4" /><path d="M25 16l-4 10 6 4-2 8M23 22l8 2 4-4" /></svg>',
  row: '<svg viewBox="0 0 48 48"><path d="M4 38h40" /><circle cx="38" cy="30" r="6" /><circle cx="16" cy="14" r="4" /><path d="M16 18l2 10h8l4 6M18 22l14 4" /></svg>',
  squat: '<svg viewBox="0 0 48 48"><path d="M6 16h36M8 11v10M40 11v10" /><circle cx="24" cy="9" r="3.5" /><path d="M24 16v10l-8 4 6 10M24 26l8 4-4 10" /></svg>',
  bench: '<svg viewBox="0 0 48 48"><path d="M6 14h36M9 9v10M39 9v10" /><path d="M8 34h32M14 34v8M34 34v8" /><circle cx="12" cy="30" r="3.5" /><path d="M16 30h18l4 4M24 30l-4-14M30 30l4-14" /></svg>',
  dead: '<svg viewBox="0 0 48 48"><path d="M6 40h36M9 35v10M39 35v10" /><circle cx="24" cy="8" r="3.5" /><path d="M24 12v14l-6 6 2 8M24 26l6 6-2 8M24 16l-6 22M24 16l6 22" /></svg>',
  curl: '<svg viewBox="0 0 48 48"><circle cx="20" cy="8" r="3.5" /><path d="M20 12v18l-4 12M20 30l4 12M20 16l8 8 6-10" /><path d="M30 10l8 8M28 12l4-4M36 20l4-4" /></svg>',
};

const GYM = { where: 'gym', done: [], stop: null, finished: false, allow: null };
// At home you can only do what your equipment allows, and you may repeat an exercise to make three sets.
const exList = () => GYM.allow ? EX.filter(e => GYM.allow.includes(e.id)) : EX;

// ---------- session shell ----------
export function openGym(where = 'gym', first = null) {
  const why = A.workoutBlock();
  if (why) { UI.toast(why, 'bad'); return; }
  if (GYM.stop) { GYM.stop(); GYM.stop = null; }
  const allow = where === 'home' ? A.homeGymExercises() : null;
  if (allow && G.S.scene !== 'apartment') { UI.toast('Your home gym is at home. Head back to your apartment first.', 'bad'); return; }
  if (allow && !allow.length) { UI.toast('You have no gym equipment at home yet. Buy some in build mode (B).', 'bad'); return; }
  if (allow && first && !allow.includes(first)) first = null;
  Object.assign(GYM, { where, done: [], stop: null, finished: false, allow });
  MG.open = true; const el = mgRoot(); el.hidden = false; el.dataset.game = 'gym';
  MGHooks.onClose = onClose;
  $('#mgTitle').textContent = where === 'club' ? 'Club workout' : where === 'home' ? 'Home gym' : 'Iron District Gym';
  const W = (A.BALANCE as any).actions.workout;
  $('#mgSub').textContent = where === 'home' ? `Three sets on your own equipment · ${W.e} energy · 90 min · about ${Math.round(A.HOME_GYM_MULT * 100)}% of a full gym's fitness, no drive`
    : `Three exercises · ${W.e} energy · 90 min · your form decides the fitness you earn`;
  if (first) startEx(first); else menu();
}
function onClose() {
  if (GYM.stop) { GYM.stop(); GYM.stop = null; }
  // walking out early still logs what you did; a session with nothing done costs nothing
  if (!GYM.finished && GYM.done.length) finish(true);
}
function sessionQ() { return GYM.done.reduce((a, d) => a + d.score, 0) / 3; }
function menu() {
  const left = 3 - GYM.done.length, kinds = new Set(GYM.done.map(d => EX.find(e => e.id === d.id).kind)), home = !!GYM.allow;
  const homeKinds = home ? new Set(exList().map(e => e.kind)) : null;
  const S = G.S, streak = S.lastWorkout === S.day - 1 ? (S.streak || 0) : 0;
  $('#mgBody').innerHTML = `<div class="gym">
    <div class="gymtop">
      <div class="gymsteps">${[0, 1, 2].map(i => { const d = GYM.done[i]; return `<span class="${d ? 'on' : i === GYM.done.length ? 'next' : ''}">${d ? `${EX.find(e => e.id === d.id).name} <b>${Math.round(d.score * 100)}</b>` : `Exercise ${i + 1}`}</span>`; }).join('')}</div>
      <p class="sub">${left === 3 ? `Pick your first exercise. Mix cardio and strength for a 10% bonus.${home && homeKinds.size < 2 ? ` Your home gym is all ${[...homeKinds][0]}: add ${homeKinds.has('cardio') ? 'a bench or dumbbells' : 'a treadmill or a rower'} in build mode for the mix bonus.` : ''}${streak ? ` You are on a ${streak}-day streak.` : ''}` : `${left} to go.${kinds.size === 1 ? ` Add some ${kinds.has('cardio') ? 'strength' : 'cardio'} for the mix bonus.` : ' Mix bonus earned.'}`}</p>
      ${home ? `<p class="sub">At home you can repeat an exercise. ${EX.length - exList().length ? `Not in your home gym: ${EX.filter(e => !exList().includes(e)).map(e => e.name.toLowerCase()).join(', ')}.` : 'You own the full set.'}</p>` : ''}
    </div>
    <div class="gymgrid">${exList().map(e => { const d = GYM.done.find(x => x.id === e.id); return `<button class="gymex" data-ex="${e.id}" ${d && !home ? 'disabled' : ''}>
      <i class="gico ${e.kind}">${ICON[e.id]}</i><span><b>${e.name}</b><em>${e.kind === 'cardio' ? 'Cardio' : 'Strength'}${d ? ` · done, ${Math.round(d.score * 100)}` : ''}</em><small>${e.blurb}</small></span></button>`; }).join('')}</div>
    ${GYM.done.length ? '<div class="row"><button class="btn" id="gymEnd">Finish early</button></div>' : ''}
  </div>`;
  document.querySelectorAll('.gymex').forEach(b => b.onclick = () => startEx(b.dataset.ex));
  const end = $('#gymEnd'); if (end) end.onclick = () => finish(false);
  const firstBtn = document.querySelector('.gymex:not([disabled])'); firstBtn && firstBtn.focus();
}
function startEx(id) {
  const ex = EX.find(e => e.id === id), body = $('#mgBody');
  GYM.stop = runEx(body, ex, (score, lines) => {
    GYM.stop = null; GYM.done.push({ id, score, lines });
    sfx(score >= 0.7 ? 'good' : score >= 0.4 ? 'click' : 'bad');
    if (GYM.done.length >= 3) finish(false); else between(ex, score, lines);
  });
}
function between(ex, score, lines) {
  const pct = Math.round(score * 100);
  $('#mgBody').innerHTML = `<div class="mgres"><div class="ring" style="--p:${pct}"><strong>${pct}</strong><span>${ex.name.toLowerCase()}</span></div>
    <div class="mgtext"><h3>${pct >= 90 ? 'Textbook form.' : pct >= 70 ? 'Good set.' : pct >= 40 ? 'Got through it.' : 'Ugly, but it counts.'}</h3>
    <ul class="mglines">${lines.map(l => `<li>${l}</li>`).join('')}</ul>
    <div class="row"><button class="btn gold" id="gymNext">Next exercise</button><button class="btn" id="gymEnd">Finish early</button></div></div></div>`;
  $('#gymNext').onclick = menu; $('#gymEnd').onclick = () => finish(false); $('#gymNext').focus();
}
function finish(silent) {
  if (GYM.finished) return; GYM.finished = true;
  const S = G.S, q = clamp(sessionQ(), 0, 1), kinds = new Set(GYM.done.map(d => EX.find(e => e.id === d.id).kind)), mix = kinds.size === 2;
  const f0 = S.fitness || 0, m0 = S.maxEnergy, arg = `${q.toFixed(3)}:${mix ? 1 : 0}`;
  const err = GYM.where === 'club' ? A.doAction('clubWorkout', arg) : A.doAction('workout', (GYM.where === 'home' ? 'home:' : 'gym:') + arg);
  UI.afterAction && UI.afterAction();
  if (silent) return;
  const pct = Math.round(q * 100), gain = (S.fitness || 0) - f0;
  if (err) { $('#mgBody').innerHTML = `<div class="mgres"><div class="mgtext"><h3>Workout not logged.</h3><p>${err}</p><div class="row"><button class="btn" id="gymDone">Done</button></div></div></div>`; $('#gymDone').onclick = () => { MGHooks.onClose = null; UI.closeMinigame(); }; return; }
  const nx = (A as any).nextEnergyTier(S.fitness || 0);
  $('#mgBody').innerHTML = `<div class="mgres"><div class="ring" style="--p:${pct}"><strong>${pct}</strong><span>session</span></div>
    <div class="mgtext"><h3>${pct >= 85 ? 'Great session.' : pct >= 60 ? 'Solid session.' : pct >= 35 ? 'You showed up. That counts.' : GYM.where === 'home' ? 'Rough one. The couch was right there.' : 'Rough day at the gym.'}</h3>
    <ul class="mglines">${GYM.done.map(d => `<li><b>${EX.find(e => e.id === d.id).name}</b> ${Math.round(d.score * 100)}</li>`).join('')}
      <li>Fitness +${gain.toFixed(2)}, now ${(S.fitness || 0).toFixed(1)}${mix ? ' (mix bonus)' : ''}.</li>
      <li>Streak ${S.streak || 1} day${(S.streak || 1) > 1 ? 's' : ''}.${S.maxEnergy > m0 ? ` <b>Max energy ${S.maxEnergy}!</b>` : nx ? ` Max energy ${nx.energy} at fitness ${nx.at}.` : ''}</li>
      ${GYM.done.length < 3 ? '<li>Short session: unfinished exercises score zero.</li>' : ''}</ul>
    <p class="sub">Working out also takes the edge off burnout tonight.</p>
    <div class="row"><button class="btn gold" id="gymDone">Done</button></div></div></div>`;
  if (pct >= 85 || S.maxEnergy > m0) confetti($('#mgBody .mgres'));
  $('#gymDone').onclick = () => { MGHooks.onClose = null; UI.closeMinigame(); }; $('#gymDone').focus();
}

// ---------- exercise runner: canvas, input, loop ----------
function runEx(body, ex, done) {
  body.innerHTML = `<div class="gymx"><div class="ghud"><b class="gxname">${ex.name}</b><span id="gxA"></span><span id="gxB"></span><span id="gxC"></span></div>
    <canvas id="gxCv" width="960" height="460" tabindex="0" aria-label="${ex.name}. ${ex.how}"></canvas><p class="gxhow">${ex.how}</p></div>`;
  const cv = $('#gxCv'), ctx = cv.getContext('2d'), fx = makeFx(cv);
  let raf = 0, last = 0, over = false, dead = false;
  const api = {
    fx, cv,
    hud(a, b, c) { $('#gxA').textContent = a || ''; $('#gxB').textContent = b || ''; $('#gxC').textContent = c || ''; $('#gxC').hidden = !c; },
    end(score, lines) { if (over) return; over = true; setTimeout(() => { if (dead) return; stop(); done(clamp(score, 0, 1), lines); }, 950); },
    get over() { return over; },
  };
  const g = MAKERS[ex.id](api);
  const keyOf = e => (e.code === 'Space' || e.key === 'Enter') ? 'act' : (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') ? 'L' : (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') ? 'R' : null;
  const onDown = e => { const k = keyOf(e); if (!k) return; e.preventDefault(); if (e.repeat) return; if (!over) g.down && g.down(k); };
  const onUp = e => { const k = keyOf(e); if (!k) return; e.preventDefault(); if (!over) g.up && g.up(k); };
  const side = e => { const r = cv.getBoundingClientRect(); return (e.clientX - r.left) / r.width < 0.5 ? 'L' : 'R'; };
  let ptrKey = null;
  cv.onpointerdown = e => { e.preventDefault(); cv.setPointerCapture && cv.setPointerCapture(e.pointerId); ptrKey = g.lr ? side(e) : 'act'; if (!over) g.down && g.down(ptrKey); };
  const ptrUp = () => { if (ptrKey && !over) g.up && g.up(ptrKey); ptrKey = null; };
  cv.onpointerup = ptrUp; cv.onpointercancel = ptrUp;
  addEventListener('keydown', onDown); addEventListener('keyup', onUp);
  const blur = () => { ['act', 'L', 'R'].forEach(k => g.up && g.up(k)); };
  addEventListener('blur', blur);
  function frame(ts) {
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
    if (!over) g.step(dt); else g.idle && g.idle(dt);
    ctx.clearRect(0, 0, 960, 460); stage(ctx); g.draw(ctx); fx.draw(ctx, dt);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  setTimeout(() => cv.focus(), 0);
  function stop() { dead = true; cancelAnimationFrame(raf); removeEventListener('keydown', onDown); removeEventListener('keyup', onUp); removeEventListener('blur', blur); }
  return stop;
}
function stage(ctx) {
  const g = ctx.createRadialGradient(480, 220, 40, 480, 220, 560); g.addColorStop(0, '#23344d'); g.addColorStop(1, '#0d1625');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 460);
  ctx.fillStyle = '#16233a'; ctx.fillRect(0, 372, 960, 88);
  ctx.fillStyle = 'rgba(255,255,255,.04)'; for (let x = 0; x < 960; x += 64) ctx.fillRect(x, 372, 1, 88);
}
function label(ctx, txt, x, y, size = 40, color = '#f6f3ea', align = 'center') {
  ctx.font = `700 ${size}px ${SERIF}`; ctx.textAlign = align; ctx.fillStyle = color; ctx.fillText(txt, x, y); ctx.textAlign = 'left';
}
function flashText(ctx, f, y = 90) {
  if (!f) return; const age = (performance.now() - f.at) / 1000; if (age > 0.8) return;
  ctx.globalAlpha = 1 - age / 0.8; label(ctx, f.txt, 480, y - age * 20, 38, f.c); ctx.globalAlpha = 1;
}
function rr(ctx, x, y, w, h, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
function barbell(ctx, cx, y, tilt = 0, span = 640) {
  ctx.save(); ctx.translate(cx, y); ctx.rotate(tilt);
  ctx.fillStyle = '#b8c1cc'; ctx.fillRect(-span / 2, -5, span, 10);
  const plate = (x, h, w, c) => rr(ctx, x - w / 2, -h / 2, w, h, 4, c);
  [[span / 2 - 55, 150, 26, '#13284a'], [span / 2 - 85, 124, 22, '#1f5fae'], [span / 2 - 112, 96, 18, '#c9a23a']].forEach(([x, h, w, c]) => { plate(x, h, w, c); plate(-x, h, w, c); });
  ctx.fillStyle = '#8c96a3'; ctx.fillRect(span / 2 - 140, -9, 10, 18); ctx.fillRect(-span / 2 + 130, -9, 10, 18);
  ctx.restore();
}
// A front-view lifter: legs, torso, head, arms out to the bar. knee 0 = standing, 1 = deep squat.
function figure(ctx, o) {
  const cx = 480, footY = 372, hipY = o.hipY, sh = o.sh != null ? o.sh : o.by + 16, kneeY = (hipY + footY) / 2 + o.knee * 10, kx = o.spread + 14 + o.knee * 40;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // legs: thighs splay out at the knee as you sink
  ctx.strokeStyle = '#d8d2c4'; ctx.lineWidth = 22;
  [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(cx + s * 22, hipY); ctx.lineTo(cx + s * kx, kneeY); ctx.lineTo(cx + s * (o.spread + 4), footY - 6); ctx.stroke(); });
  rr(ctx, cx - 82 - o.spread / 2, footY - 10, 40, 12, 5, '#c9a23a'); rr(ctx, cx + 42 + o.spread / 2, footY - 10, 40, 12, 5, '#c9a23a');
  // shorts and torso
  rr(ctx, cx - 36, hipY - 14, 72, 34, 10, '#13284a');
  ctx.fillStyle = '#f6f3ea'; ctx.beginPath(); ctx.moveTo(cx - 44, sh); ctx.lineTo(cx + 44, sh); ctx.lineTo(cx + 32, hipY - 8); ctx.lineTo(cx - 32, hipY - 8); ctx.closePath(); ctx.fill();
  // arms out to the bar
  ctx.strokeStyle = '#f6f3ea'; ctx.lineWidth = 14;
  if (o.hang) [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(cx + s * 42, sh + 6); ctx.lineTo(cx + s * 66, (sh + o.by) / 2); ctx.lineTo(cx + s * 78, o.by); ctx.stroke(); });
  else [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(cx + s * 42, sh + 6); ctx.lineTo(cx + s * 92, sh + 26); ctx.lineTo(cx + s * 112, o.by); ctx.stroke(); });
  ctx.fillStyle = '#f6f3ea'; ctx.beginPath(); ctx.arc(cx, sh - 46, 22, 0, 7); ctx.fill();
  ctx.fillStyle = '#2a2420'; ctx.beginPath(); ctx.arc(cx, sh - 54, 22, Math.PI, 0); ctx.fill();
  ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
}
function liftWeight(base) { const f = G.S.fitness || 0; return base + Math.round(Math.min(400, f) / 2 / 5) * 5; }
function timeBar(ctx, frac) { rr(ctx, 40, 24, 880, 8, 4, 'rgba(255,255,255,.1)'); rr(ctx, 40, 24, 880 * clamp(frac, 0, 1), 8, 4, '#c9a23a'); }
function pips(ctx, n, hits, misses) { for (let i = 0; i < n; i++) { ctx.fillStyle = i < hits ? '#c9a23a' : i < hits + misses ? '#ef7d72' : 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(480 - (n - 1) * 18 + i * 36, 52, 9, 0, 7); ctx.fill(); } }

// ---------- 1. Treadmill intervals: hold to speed up, stay in the heart-rate zone ----------
function tread(api) {
  const DUR = 26, PLAN = [[0.42, 0.2], [0.58, 0.17], [0.82, 0.13], [0.5, 0.17], [0.68, 0.15], [0.88, 0.12], [0.55, 0.16]];
  let t = 0, pace = 0.3, v = 0, held = false, good = 0, run = 0, best = 0, zc = PLAN[0][0], zw = PLAN[0][1], belt = 0, stepT = 0, foot = 0, f = null, lastPop = 0;
  return {
    down() { held = true; }, up() { held = false; },
    step(dt) {
      t += dt; const seg = PLAN[Math.min(PLAN.length - 1, Math.floor(t / (DUR / PLAN.length)))];
      zc += (seg[0] - zc) * Math.min(1, dt * 1.6); zw += (seg[1] - zw) * Math.min(1, dt * 2);
      v += ((held ? 0.5 : -0.42) - v) * Math.min(1, dt * 4); pace = clamp(pace + v * dt, 0, 1);
      const inZ = Math.abs(pace - zc) <= zw / 2;
      if (inZ) { good += dt; run += dt; best = Math.max(best, run); if (run - lastPop > 3) { lastPop = run; api.fx.pop(480, 120, `In the zone ${Math.floor(run)}s`, '#5cc995', 28); mgNote(Math.floor(run) % 5, true, 2); } }
      else { if (run > 1) f = { txt: pace > zc ? 'Too hard' : 'Pick it up', c: '#ef7d72', at: performance.now() }; run = 0; lastPop = 0; }
      belt += (3 + pace * 14) * dt * 60; stepT += dt;
      const cad = 0.62 - pace * 0.34; if (stepT > cad) { stepT = 0; foot ^= 1; mgHat && mgHat(); }
      api.hud(`${Math.max(0, Math.ceil(DUR - t))}s left`, `In zone ${Math.round(good / Math.max(0.01, t) * 100)}%`, zc > 0.78 ? 'Sprint interval!' : '');
      if (t >= DUR) { const score = Math.min(1, good / (DUR * 0.82)); api.end(score, [`${Math.round(good)} of ${DUR} seconds in the target zone.`, `Longest zone streak ${best.toFixed(1)} s.`]); }
    },
    draw(ctx) {
      timeBar(ctx, t / DUR);
      const cx = 480, cy = 300, R = 200, a0 = Math.PI, ang = p => a0 + p * Math.PI;
      ctx.lineCap = 'round'; ctx.lineWidth = 26;
      ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.beginPath(); ctx.arc(cx, cy, R, a0, 2 * Math.PI); ctx.stroke();
      ctx.strokeStyle = zc > 0.78 ? '#ef7d72' : '#5cc995'; ctx.beginPath(); ctx.arc(cx, cy, R, ang(zc - zw / 2), ang(zc + zw / 2)); ctx.stroke();
      ctx.lineCap = 'butt';
      const na = ang(pace); ctx.strokeStyle = '#f6f3ea'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(na) * (R - 30), cy + Math.sin(na) * (R - 30)); ctx.stroke();
      ctx.fillStyle = '#f6f3ea'; ctx.beginPath(); ctx.arc(cx, cy, 14, 0, 7); ctx.fill();
      label(ctx, `${Math.round(95 + pace * 95)}`, cx, cy - 60, 64); label(ctx, 'bpm', cx, cy - 30, 18, 'rgba(246,243,234,.6)');
      label(ctx, `${(4 + pace * 12).toFixed(1)} mph`, cx, cy + 50, 22, 'rgba(246,243,234,.8)');
      // belt
      rr(ctx, 170, 390, 620, 36, 10, '#0a111c'); ctx.save(); ctx.beginPath(); ctx.roundRect(170, 390, 620, 36, 10); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,.12)'; for (let x = -(belt % 48); x < 640; x += 48) ctx.fillRect(170 + x, 392, 18, 32); ctx.restore();
      ctx.fillStyle = foot ? '#c9a23a' : 'rgba(201,162,58,.35)'; ctx.beginPath(); ctx.ellipse(460, 382, 22, 6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = foot ? 'rgba(201,162,58,.35)' : '#c9a23a'; ctx.beginPath(); ctx.ellipse(500, 382, 22, 6, 0, 0, 7); ctx.fill();
      flashText(ctx, f, 110);
    },
  };
}

// ---------- 2. Rowing: press at the catch ----------
function row(api) {
  const N = 12; let h = 1, phase = 'recover', drive = 0, strokes = 0, qsum = 0, perfect = 0, late = 0, boat = 0, spin = 0, f = null, wait = 0, chain = 0;
  const rate = () => 0.75 + strokes * 0.06;
  function stroke(q, txt, c) {
    strokes++; qsum += q; if (q >= 0.9) { perfect++; chain++; } else chain = 0;
    f = { txt, c, at: performance.now() }; phase = 'drive'; drive = 0; boat += 0.2 + q;
    if (q >= 0.9) { api.fx.burst(700, 300, '#5cc995', 18, 260); mgNote(strokes % 5, true, strokes); if (chain >= 3) api.fx.pop(480, 150, `Rhythm ×${chain}`, '#c9a23a', 30); } else if (q > 0.4) mgNote(strokes % 5, false, strokes); else mgTick(true);
    api.fx.shake(q >= 0.9 ? 6 : 3);
    if (strokes >= N) api.end(qsum / N, [`${perfect} perfect catches out of ${N}.`, `Average split ${split()} per 500 m.`]);
  }
  const split = () => { const a = strokes ? qsum / strokes : 0.5, s = Math.round(150 - a * 45); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  return {
    down() {
      if (phase !== 'recover' && phase !== 'stall') return;
      if (phase === 'stall') { const q = clamp(0.85 - wait * 3.2, 0.25, 0.85); stroke(q, q > 0.6 ? 'A touch late' : 'Late', '#e7b75a'); return; }
      if (h <= 0.14) { const q = h <= 0.05 ? 1 : 1 - (h - 0.05) / 0.09 * 0.35; stroke(q, q >= 0.9 ? 'Perfect catch' : 'Good', q >= 0.9 ? '#c9a23a' : '#5cc995'); }
      else { late++; stroke(0.15, 'Rushed the slide', '#ef7d72'); }
    },
    step(dt) {
      spin += (2 + boat * 0.6) * dt; boat *= Math.pow(0.7, dt);
      if (phase === 'drive') { drive += dt / 0.45; h = clamp(drive, 0, 1); if (drive >= 1) { phase = 'recover'; h = 1; } }
      else if (phase === 'recover') { h -= dt * rate(); if (h <= 0) { h = 0; phase = 'stall'; wait = 0; } }
      else if (phase === 'stall') { wait += dt; if (wait > 0.28) { stroke(0.1, 'Missed the catch', '#ef7d72'); } }
      api.hud(`Stroke ${Math.min(N, strokes + 1)} of ${N}`, `Split ${split()}`, chain >= 3 ? `Rhythm ×${chain}` : '');
    },
    idle(dt) { spin += 2 * dt; },
    draw(ctx) {
      pips(ctx, N, perfect, 0);
      // water and boat
      rr(ctx, 120, 90, 720, 60, 12, '#122c4a'); ctx.fillStyle = 'rgba(255,255,255,.1)'; for (let x = 0; x < 720; x += 60) ctx.fillRect(120 + ((x - spin * 40) % 720 + 720) % 720, 118, 26, 3);
      ctx.fillStyle = '#f6f3ea'; ctx.beginPath(); ctx.ellipse(160 + (strokes / N) * 640, 120, 34, 7, 0, 0, 7); ctx.fill();
      // machine: rail, flywheel on the right, seat moves between catch (right) and finish (left)
      ctx.fillStyle = '#3a4a63'; ctx.fillRect(220, 330, 520, 10);
      const sx = 700 - h * 420; rr(ctx, 680, 312, 70, 18, 9, phase === 'stall' ? '#ef7d72' : 'rgba(92,201,149,.35)');
      ctx.save(); ctx.translate(790, 290); ctx.rotate(spin); ctx.strokeStyle = '#8c96a3'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, 46, 0, 7); ctx.stroke();
      for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); ctx.fillStyle = '#b8c1cc'; ctx.fillRect(-3, 0, 6, 40); } ctx.restore();
      // rower: seat, torso leaning with phase, arms to the handle
      const lean = phase === 'drive' ? -0.35 + h * 0.2 : 0.35 - h * 0.6, hx = sx + 40 + Math.sin(lean) * 90 + (phase === 'drive' ? -h * 60 : 0), hy = 250;
      rr(ctx, sx - 22, 312, 44, 16, 6, '#c9a23a');
      ctx.strokeStyle = '#f6f3ea'; ctx.lineWidth = 12; ctx.lineCap = 'round';
      const shx = sx + Math.sin(lean) * 90, shy = 312 - Math.cos(lean) * 90;
      ctx.beginPath(); ctx.moveTo(sx, 312); ctx.lineTo(shx, shy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx, 316); ctx.lineTo((sx + 720) / 2, 316 - (1 - h) * 50 - 10); ctx.lineTo(720, 325); ctx.stroke();
      ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(shx, shy + 8); ctx.lineTo(hx, hy + 20); ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(hx, hy + 20); ctx.lineTo(760, 290); ctx.stroke();
      ctx.fillStyle = '#f6f3ea'; ctx.beginPath(); ctx.arc(shx + Math.sin(lean) * 22, shy - 22, 17, 0, 7); ctx.fill(); ctx.lineCap = 'butt';
      label(ctx, 'catch', 715, 360, 15, 'rgba(92,201,149,.9)');
      flashText(ctx, f, 200);
    },
  };
}

// ---------- 3. Back squat: hold to sink, release in the depth band ----------
function squat(api) {
  const N = 6, W = liftWeight(135); let rep = 0, d = 0, phase = 'stand', held = false, rise = 0, good = 0, qsum = 0, miss = 0, f = null, chain = 0;
  const band = () => ({ c: 0.74, w: Math.max(0.08, 0.2 - rep * 0.022) });
  const speed = () => 0.62 + rep * 0.1;
  function release() {
    if (phase !== 'down') return; const b = band(), lo = b.c - b.w / 2, hi = b.c + b.w / 2;
    if (d < lo) { miss++; chain = 0; f = { txt: 'Too shallow', c: '#ef7d72', at: performance.now() }; api.fx.shake(8); mgTick(true); }
    else if (d > hi) { miss++; chain = 0; f = { txt: 'Stuck in the hole', c: '#ef7d72', at: performance.now() }; api.fx.shake(14); mgThud(); }
    else { const q = 1 - Math.abs(d - b.c) / (b.w / 2) * 0.4; good++; qsum += q; const p = q > 0.88; chain = p ? chain + 1 : 0;
      f = { txt: p ? 'Perfect depth' : 'Good rep', c: p ? '#c9a23a' : '#5cc995', at: performance.now() };
      setTimeout(mgThud, 300); api.fx.burst(480, 260, p ? '#f6f3ea' : 'rgba(246,243,234,.6)', p ? 24 : 10, 300); api.fx.shake(p ? 9 : 5); if (p) mgNote(rep % 5, true, rep * 2); if (chain >= 2) api.fx.pop(480, 150, `Perfect ×${chain}`, '#c9a23a', 28); }
    rep++; phase = 'rise'; rise = 0;
    if (rep >= N) api.end(qsum / N, [`${good} of ${N} reps to depth at ${W} lb.`, miss ? `${miss} missed rep${miss > 1 ? 's' : ''}.` : 'No missed reps.']);
  }
  return {
    down() { held = true; if (phase === 'stand') phase = 'down'; }, up() { held = false; release(); },
    step(dt) {
      if (phase === 'down') { d += speed() * dt * (0.6 + d); if (d >= 1.02) { d = 1.02; release(); } }
      else if (phase === 'rise') { rise += dt / 0.7; d = Math.max(0, d - dt * 1.6); if (rise >= 1) { phase = held ? 'down' : 'stand'; d = 0; } }
      api.hud(`Rep ${Math.min(N, rep + 1)} of ${N}`, `${W} lb`, miss ? `Misses ${miss}` : '');
    },
    draw(ctx) {
      pips(ctx, N, good, miss);
      const b = band(), gy = 90, gh = 280, gx = 840;
      rr(ctx, gx, gy, 26, gh, 13, 'rgba(255,255,255,.1)');
      rr(ctx, gx, gy + (b.c - b.w / 2) * gh, 26, b.w * gh, 8, '#5cc995'); ctx.fillStyle = '#c9f2dc'; ctx.fillRect(gx, gy + (b.c - b.w * 0.06) * gh, 26, b.w * 0.12 * gh);
      rr(ctx, gx - 8, gy + Math.min(1, d) * gh - 4, 42, 8, 4, '#fff');
      label(ctx, 'depth', gx + 13, gy + gh + 26, 15, 'rgba(246,243,234,.6)');
      // rack posts and the lifter
      ctx.fillStyle = '#3a4a63'; ctx.fillRect(170, 90, 14, 282); ctx.fillRect(776, 90, 14, 282);
      const dd = Math.min(1, d), by = 160 + dd * 110;
      figure(ctx, { front: true, by, hipY: by + 120 - dd * 20, spread: 60 + dd * 50, knee: dd });
      barbell(ctx, 480, by, 0, 620);
      flashText(ctx, f, 80 + 0);
    },
  };
}

// ---------- 4. Bench press: keep the bar level while it goes up ----------
function bench(api) {
  const N = 5, W = liftWeight(115); let rep = 0, t = 0, phase = 'press', b = 0, v = 0, drift = 0, dir = 0, L = false, R = false, errSum = 0, errN = 0, qsum = 0, good = 0, miss = 0, f = null, rest = 0, seed = 1;
  const DUR = 3.1;
  return {
    lr: true,
    down(k) { if (k === 'L') L = true; else if (k === 'R') R = true; }, up(k) { if (k === 'L') L = false; else if (k === 'R') R = false; },
    step(dt) {
      if (phase === 'rest') { rest -= dt; b *= Math.pow(0.05, dt); if (rest <= 0) { phase = 'press'; t = 0; errSum = 0; errN = 0; b = 0; v = 0; } }
      else {
        t += dt; seed += dt;
        const k = 0.9 + rep * 0.35; drift = Math.sin(seed * 1.7 + rep) * 0.6 + Math.sin(seed * 3.1 + rep * 2) * 0.4;
        v += (drift * k + (R ? 2.6 : 0) - (L ? 2.6 : 0)) * dt; v *= Math.pow(0.35, dt); b += v * dt;
        errSum += Math.abs(b) * dt; errN += dt;
        if (Math.abs(b) > 1) { miss++; phase = 'rest'; rest = 1.1; rep++; f = { txt: 'Spotter!', c: '#ef7d72', at: performance.now() }; api.fx.shake(16); mgThud(); }
        else if (t >= DUR) { const q = clamp(1 - errSum / errN * 1.6, 0, 1); qsum += q; good++; rep++; phase = 'rest'; rest = 0.8; const p = q > 0.82;
          f = { txt: p ? 'Dead level' : q > 0.5 ? 'Good rep' : 'Ugly rep', c: p ? '#c9a23a' : q > 0.5 ? '#5cc995' : '#e7b75a', at: performance.now() };
          api.fx.burst(480, 140, p ? '#c9a23a' : 'rgba(246,243,234,.6)', p ? 24 : 10, 280); api.fx.shake(p ? 8 : 4); setTimeout(mgThud, 120); if (p) mgNote(rep % 5, true, rep); }
        if (rep >= N) api.end(qsum / N, [`${good} of ${N} reps locked out at ${W} lb.`, miss ? `The spotter saved ${miss}.` : 'No help from the spotter.']);
      }
      api.hud(`Rep ${Math.min(N, rep + 1)} of ${N}`, `${W} lb`, miss ? `Spotted ${miss}` : '');
    },
    draw(ctx) {
      pips(ctx, N, good, miss);
      const up = phase === 'press' ? Math.min(1, t / DUR) : 0, y = 300 - up * 150 - (phase === 'rest' ? 0 : 0);
      // uprights and the guide
      ctx.fillStyle = '#3a4a63'; ctx.fillRect(196, 120, 12, 252); ctx.fillRect(752, 120, 12, 252);
      ctx.strokeStyle = 'rgba(92,201,149,.35)'; ctx.setLineDash([8, 10]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(140, y); ctx.lineTo(820, y); ctx.stroke(); ctx.setLineDash([]);
      // arms from the bench up to the bar
      ctx.strokeStyle = '#f6f3ea'; ctx.lineWidth = 14; ctx.lineCap = 'round';
      [-1, 1].forEach(s => { const hx = 480 + s * 130, hy = y + Math.sin(b * 0.32) * 130 * s; ctx.beginPath(); ctx.moveTo(480 + s * 70, 350); ctx.lineTo(480 + s * 150, (350 + hy) / 2 + 20); ctx.lineTo(hx, hy); ctx.stroke(); });
      ctx.lineCap = 'butt'; rr(ctx, 330, 344, 300, 26, 10, '#2c3c55');
      barbell(ctx, 480, y, b * 0.32, 600);
      // level gauge
      rr(ctx, 330, 400, 300, 16, 8, 'rgba(255,255,255,.1)'); rr(ctx, 480 - 0.3 * 150, 400, 0.6 * 150, 16, 8, 'rgba(92,201,149,.6)');
      rr(ctx, 480 + clamp(b, -1, 1) * 150 - 4, 394, 8, 28, 4, Math.abs(b) > 0.7 ? '#ef7d72' : '#fff');
      label(ctx, '◀ A', 290, 414, 16, L ? '#c9a23a' : 'rgba(246,243,234,.5)'); label(ctx, 'D ▶', 670, 414, 16, R ? '#c9a23a' : 'rgba(246,243,234,.5)');
      flashText(ctx, f, 100);
    },
  };
}

// ---------- 5. Deadlift: brace on the closing ring, then pull ----------
function dead(api) {
  const N = 5, W = liftWeight(185), TARGET = 72; let rep = 0, r = 190, phase = 'brace', pull = 0, q = 0, qsum = 0, good = 0, miss = 0, f = null, chain = 0;
  const shrink = () => 120 + rep * 26;
  function judge(rr) {
    const err = Math.abs(rr - TARGET); q = clamp(1 - err / 46, 0, 1);
    if (q < 0.2) { miss++; chain = 0; f = { txt: 'Lost your brace', c: '#ef7d72', at: performance.now() }; phase = 'fail'; pull = 0; api.fx.shake(12); mgTick(true); }
    else { good++; qsum += q; const p = q > 0.85; chain = p ? chain + 1 : 0; phase = 'pull'; pull = 0;
      f = { txt: p ? 'Locked in' : q > 0.5 ? 'Good pull' : 'Grinder', c: p ? '#c9a23a' : q > 0.5 ? '#5cc995' : '#e7b75a', at: performance.now() };
      if (p) mgNote(rep % 5, true, rep * 3); if (chain >= 2) api.fx.pop(480, 150, `Perfect ×${chain}`, '#c9a23a', 28); }
    rep++;
  }
  return {
    down() { if (phase === 'brace') judge(r); },
    step(dt) {
      if (phase === 'brace') { r -= shrink() * dt; if (r <= 14) { miss++; rep++; phase = 'fail'; pull = 0; f = { txt: 'Too slow', c: '#ef7d72', at: performance.now() }; mgTick(true); } }
      else if (phase === 'pull') { pull += dt * (0.6 + q * 1.4); if (pull >= 1.6) { if (rep >= N) { phase = 'done'; api.end(qsum / N, [`${good} of ${N} pulls at ${W} lb.`, miss ? `${miss} lost brace${miss > 1 ? 's' : ''}.` : 'Every brace on time.']); } else { phase = 'brace'; r = 190; } } if (pull >= 1 && pull - dt * (0.6 + q * 1.4) < 1) { mgThud(); api.fx.shake(10); api.fx.burst(480, 370, 'rgba(246,243,234,.5)', 14, 220); } }
      else if (phase === 'fail') { pull += dt; if (pull >= 1) { if (rep >= N) { phase = 'done'; api.end(qsum / N, [`${good} of ${N} pulls at ${W} lb.`, `${miss} lost brace${miss > 1 ? 's' : ''}.`]); } else { phase = 'brace'; r = 190; } } }
      api.hud(`Pull ${Math.min(N, rep + (phase === 'brace' ? 1 : 0))} of ${N}`, `${W} lb`, miss ? `Misses ${miss}` : '');
    },
    draw(ctx) {
      pips(ctx, N, good, miss);
      const lift = phase === 'pull' ? (pull < 1 ? Math.sin(Math.min(1, pull) * Math.PI / 2) : 1 - Math.max(0, pull - 1.2) * 2.5) : phase === 'fail' ? Math.sin(Math.min(1, pull) * Math.PI) * 0.25 : 0;
      const by = 345 - clamp(lift, 0, 1) * 105;
      const L = clamp(lift, 0, 1); figure(ctx, { hang: true, by, sh: by - 112 + (1 - L) * 22, hipY: 300 - L * 70, spread: 40 + (1 - L) * 12, knee: 0.55 * (1 - L) });
      barbell(ctx, 480, by, 0, 620);
      // brace ring (drawn over the lifter's chest)
      if (phase === 'brace') {
        const cx = 480, cy = by - 70;
        ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(201,162,58,.9)'; ctx.beginPath(); ctx.arc(cx, cy, TARGET, 0, 7); ctx.stroke();
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(201,162,58,.35)'; ctx.beginPath(); ctx.arc(cx, cy, TARGET + 12, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, TARGET - 12, 0, 7); ctx.stroke();
        ctx.lineWidth = 6; ctx.strokeStyle = Math.abs(r - TARGET) < 8 ? '#5cc995' : '#f6f3ea'; ctx.beginPath(); ctx.arc(cx, cy, Math.max(4, r), 0, 7); ctx.stroke();
        label(ctx, 'brace', cx, cy + 7, 20, 'rgba(246,243,234,.7)');
      }
      flashText(ctx, f, 100);
    },
  };
}

// ---------- 6. Curls: tempo beats ----------
function curl(api) {
  const N = 14, X = 220; let t = 0, beats = [], idx = 0, perfect = 0, good = 0, miss = 0, f = null, armT = -9, chain = 0;
  let at = 1.4; for (let i = 0; i < N; i++) { beats.push({ t: at, hit: false, gone: false }); at += Math.max(0.5, 0.82 - i * 0.022); }
  const PX = 360; // pixels per second of scroll
  function hit() {
    const b = beats[idx]; if (!b) return; const dtB = t - b.t;
    if (Math.abs(dtB) <= 0.07) { perfect++; chain++; b.hit = true; idx++; armT = performance.now(); f = { txt: 'Perfect', c: '#c9a23a', at: performance.now() }; mgNote(idx % 5, true, idx); api.fx.burst(X, 250, '#c9a23a', 16, 240); if (chain >= 4) api.fx.pop(480, 150, `Tempo ×${chain}`, '#c9a23a', 28); }
    else if (Math.abs(dtB) <= 0.16) { good++; chain = 0; b.hit = true; idx++; armT = performance.now(); f = { txt: dtB < 0 ? 'Early' : 'Late', c: '#5cc995', at: performance.now() }; mgNote(idx % 5, false, idx); }
    else if (dtB < 0 && dtB > -0.35) { miss++; chain = 0; b.gone = true; idx++; f = { txt: 'Jerked it', c: '#ef7d72', at: performance.now() }; mgTick(true); api.fx.shake(6); }
  }
  return {
    down() { hit(); },
    step(dt) {
      t += dt;
      while (beats[idx] && t - beats[idx].t > 0.16) { beats[idx].gone = true; miss++; chain = 0; idx++; f = { txt: 'Missed', c: '#ef7d72', at: performance.now() }; }
      if (idx >= N) api.end((perfect + good * 0.65) / N, [`${perfect} reps right on tempo, ${good} close.`, miss ? `${miss} off the beat.` : 'Never broke tempo.']);
      api.hud(`Rep ${Math.min(N, idx + 1)} of ${N}`, `${perfect} perfect`, chain >= 4 ? `Tempo ×${chain}` : '');
    },
    draw(ctx) {
      timeBar(ctx, idx / N);
      rr(ctx, 120, 220, 760, 60, 30, 'rgba(255,255,255,.07)');
      ctx.fillStyle = 'rgba(201,162,58,.25)'; ctx.fillRect(X - 26, 214, 52, 72); ctx.fillStyle = '#c9a23a'; ctx.fillRect(X - 2, 210, 4, 80);
      beats.forEach(b => { if (b.hit) return; const x = X + (b.t - t) * PX; if (x < 100 || x > 900) return; ctx.fillStyle = b.gone ? 'rgba(239,125,114,.5)' : '#f6f3ea'; ctx.beginPath(); ctx.arc(x, 250, 18, 0, 7); ctx.fill(); });
      // the arm: curls up on a hit
      const s = (performance.now() - armT) / 1000, c = s < 0.5 ? Math.sin(Math.min(1, s / 0.5) * Math.PI) : 0, ex = 600, ey = 360, ang = -0.2 - c * 1.9;
      ctx.strokeStyle = '#f6f3ea'; ctx.lineCap = 'round'; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(ex - 10, ey - 90); ctx.lineTo(ex, ey); ctx.stroke();
      const hx = ex + Math.cos(ang) * 100, hy = ey + Math.sin(ang) * 100; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang + Math.PI / 2); rr(ctx, -34, -5, 68, 10, 4, '#b8c1cc'); rr(ctx, -42, -16, 14, 32, 4, '#13284a'); rr(ctx, 28, -16, 14, 32, 4, '#13284a'); ctx.restore();
      flashText(ctx, f, 170);
    },
  };
}
const MAKERS = { tread, row, squat, bench, dead, curl };
