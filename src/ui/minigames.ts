// @ts-nocheck
// GovCon Tycoon: replayable minigames. Short, skill-based, no quizzes.
// Proposal sprint (type against a rival shop), three-hole golf (drag to shoot, mind the wind),
// power lift (time each rep). The sim side lives in sim/minigames.ts; this file is the play.
import * as A from '../api';
import { UI } from './hooks';
import { drawChar, preload, walkFrame } from './sprites';
import { sfx, mgNote, mgKick, mgHat, mgTick, mgThud } from './audio';

// ---------- shared juice: particles, screen shake, pop text ----------
export function makeFx(cv) {
  const P = [], T = []; let shake = 0;
  return {
    burst(x, y, c, n = 16, sp = 260) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (0.35 + Math.random() * 0.65); P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.3, life: 0.5 + Math.random() * 0.5, t: 0, c, r: 2 + Math.random() * 3 }); } },
    pop(x, y, txt, c, size = 30) { T.push({ x, y, txt, c, size, t: 0 }); },
    shake(v) { shake = Math.max(shake, v); },
    draw(ctx, dt) {
      for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t >= p.life) { P.splice(i, 1); continue; } p.vy += 520 * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = 1 - p.t / p.life; ctx.fillStyle = p.c; ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); }
      ctx.textAlign = 'center';
      for (let i = T.length - 1; i >= 0; i--) { const q = T[i]; q.t += dt; if (q.t > 1.1) { T.splice(i, 1); continue; } const k = Math.min(1, q.t / 0.12), sc = 0.6 + 0.4 * k + (q.t < 0.2 ? 0.15 * Math.sin(q.t / 0.2 * Math.PI) : 0); ctx.globalAlpha = q.t > 0.7 ? 1 - (q.t - 0.7) / 0.4 : 1; ctx.font = `800 ${Math.round(q.size * sc)}px "Source Serif 4", Georgia, serif`; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(8,14,26,.75)'; ctx.strokeText(q.txt, q.x, q.y - q.t * 24); ctx.fillStyle = q.c; ctx.fillText(q.txt, q.x, q.y - q.t * 24); }
      ctx.globalAlpha = 1; ctx.textAlign = 'left';
      if (shake > 0.3) { cv.style.transform = `translate(${(Math.random() - 0.5) * shake}px,${(Math.random() - 0.5) * shake}px)`; shake *= Math.pow(0.02, dt); } else if (shake) { shake = 0; cv.style.transform = ''; }
    },
  };
}
// DOM confetti over the results ring for a personal best or a great run
export function confetti(host, n = 46) {
  if (!host || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'confetti';
  const cs = ['#c9a23a', '#5cc995', '#1f5fae', '#ef7d72', '#f6f3ea'];
  for (let i = 0; i < n; i++) { const b = document.createElement('i'); b.style.cssText = `left:${Math.random() * 100}%;background:${cs[i % 5]};animation-delay:${Math.random() * 0.4}s;--dx:${(Math.random() - 0.5) * 160}px;--r:${Math.random() * 720 - 360}deg`; box.appendChild(b); }
  host.appendChild(box); setTimeout(() => box.remove(), 2600);
}
const { G, MINIGAMES } = A as any;
const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const MG = { open: false };
export const MGHooks = { onClose: null };
let cur = null, stopFn = null;

// ---------- shell ----------
export function mgRoot() { return root(); }
function root() {
  let el = $('#mg');
  if (!el) {
    el = document.createElement('div'); el.id = 'mg'; el.hidden = true;
    el.innerHTML = `<div class="mgbox" role="dialog" aria-modal="true" aria-labelledby="mgTitle"><header><div><h2 id="mgTitle"></h2><p id="mgSub"></p></div><button class="mgx" id="mgClose" aria-label="Close">×</button></header><div id="mgBody"></div></div>`;
    document.body.appendChild(el);
    $('#mgClose').onclick = closeMinigame;
  }
  return el;
}
export function closeMinigame() {
  const h = MGHooks.onClose; MGHooks.onClose = null; if (h) h();
  if (stopFn) { stopFn(); stopFn = null; }
  root().hidden = true; MG.open = false; cur = null; UI.afterAction && UI.afterAction();
}
function masteryBar(id) {
  const s = A.mgState(id), need = A.levelNeed(s.level);
  return `<div class="mgmast"><span>Mastery ${s.level}/10</span><i><b style="width:${s.level >= 10 ? 100 : Math.round(s.xp / need * 100)}%"></b></i></div>`;
}
export function openMinigame(id) {
  if (id === 'blackjack') return openBlackjack();
  const d = MINIGAMES[id]; if (!d) return;
  cur = id; MG.open = true; const el = root(); el.hidden = false; el.dataset.game = id;
  $('#mgTitle').textContent = d.name;
  $('#mgSub').textContent = `${d.where} · ${d.e} energy · ${d.h < 1 ? d.h * 60 + ' min' : d.h + ' h'}`;
  const s = A.mgState(id), played = s.day === G.S.day ? s.today : 0;
  const best = s.plays ? (id === 'sprint' ? `${s.best} WPM` : id === 'golf' ? `${30 - s.best} strokes` : id === 'pitch' ? `${s.best} best streak` : id === 'quiz' ? `${s.best} of 10 right` : `${s.best} clean reps`) : 'Not played yet';
  $('#mgBody').innerHTML = `<div class="mgintro">
    <div class="mghero" data-g="${id}">${HERO[id]}</div>
    <div class="mgtext">
      <p class="lead">${HOWTO[id]}</p>
      ${id === 'pitch' && A.oralsPending()[0] ? `<p class="buff"><b>This run is your real orals</b> for ${esc(A.oralsPending()[0].opp.title)}. Your score moves its win chance by up to 8 points either way.</p>` : ''}
      ${masteryBar(id)}
      <dl><div><dt>Permanent perk</dt><dd>${esc(d.perk)}</dd></div><div><dt>Great run (70%+)</dt><dd>${esc(d.buff.label)}: ${esc(d.buff.text)} for ${d.buff.days === 1 ? 'the rest of today' : d.buff.days + ' days'}.</dd></div><div><dt>Personal best</dt><dd>${best}</dd></div></dl>
      ${played >= 3 ? '<p class="warn">You have played this 3 times today. More runs still count, but earn less mastery.</p>' : ''}
      <button class="btn gold big" id="mgPlay">Play</button>
    </div></div>`;
  $('#mgPlay').onclick = () => play(id);
  $('#mgPlay').focus();
}
function play(id) {
  const err = A.startMinigame(id);
  if (err) return; // the sim already toasted the reason
  UI.afterAction && UI.afterAction();
  const body = $('#mgBody'); body.innerHTML = '';
  const run = { sprint: sprint, golf: golf, lift: lift, pitch: pitch, quiz: quiz }[id];
  stopFn = run(body, (score, raw, lines) => { stopFn = null; results(id, score, raw, lines); });
}
function results(id, score, raw, lines) {
  const prevBest = (A.mgState(id) as any).bestRun || 0;
  const r = A.finishMinigame(id, clamp(score, 0, 1), raw), d = MINIGAMES[id];
  const pct = Math.round(clamp(score, 0, 1) * 100), pb = pct > prevBest && A.mgState(id).plays > 1;
  (A.mgState(id) as any).bestRun = Math.max(prevBest, pct);
  sfx(pct >= 70 ? 'win' : pct >= 40 ? 'good' : 'bad');
  $('#mgBody').innerHTML = `<div class="mgres">
    <div class="ring" style="--p:${pct}"><strong>${pct}</strong><span>run score</span></div>
    <div class="mgtext">
      <h3>${pct >= 90 ? 'Outstanding.' : pct >= 70 ? 'Strong run.' : pct >= 40 ? 'Decent.' : 'Rough one.'}</h3>
      ${pb ? `<p class="pb">New personal best, up from ${prevBest}.</p>` : prevBest ? `<p class="sub">Personal best ${Math.max(prevBest, pct)}.</p>` : ''}
      <ul class="mglines">${lines.map(l => `<li>${l}</li>`).join('')}</ul>
      <p>+${r.gain} mastery${r.fresh ? '' : ' (reduced, played a lot today)'}${r.up ? ` · <b>Mastery ${r.level}!</b>` : ''}</p>
      ${masteryBar(id)}
      ${r.buff ? `<p class="buff"><b>${esc(d.buff.label)}</b> ${esc(d.buff.text)}.</p>` : `<p class="sub">Score 70 or more for ${esc(d.buff.label.toLowerCase())}.</p>`}
      <div class="row"><button class="btn gold" id="mgAgain">Play again</button><button class="btn" id="mgDone">Done</button></div>
    </div></div>`;
  if (pb || pct >= 90) confetti($('#mgBody .mgres'));
  $('#mgAgain').onclick = () => play(id);
  $('#mgDone').onclick = closeMinigame;
  $('#mgDone').focus();
}

const QUIZ: [string, string, string, string, string][] = [
  ['What does LPTA stand for?', 'Lowest Price Technically Acceptable', 'Least Pain, Then Award', 'Lowest Price, Totally Awesome', 'Long Proposal, Tiny Award'],
  ['Which part of an RFP tells you how to write the proposal?', 'Section L', 'Section M', 'Section K', 'The cover letter'],
  ['Which section explains how proposals are evaluated?', 'Section M', 'Section L', 'Section C', 'Section Z'],
  ['When does the federal fiscal year start?', 'October 1', 'January 1', 'July 1', 'Whenever Congress feels like it'],
  ['What is a CPARS?', 'A contractor performance report card', 'A Pentagon parking permit', 'A small business set-aside', 'A cyber standard'],
  ['What does a continuing resolution do?', 'Keeps the government funded at last year\'s levels', 'Ends a GAO protest', 'Settles an invoice dispute', 'Continues your lunch meeting'],
  ['Outside the agency, who usually decides bid protests?', 'GAO', 'GSA', 'SBA', 'Your mom'],
  ['What does "set-aside" mean?', 'Only certain kinds of businesses may bid', 'Money saved for lunch', 'A delayed RFP', 'A cancelled contract'],
  ['What does SAM.gov registration give you?', 'A Unique Entity ID', 'A security clearance', 'A free tote bag', 'A contract'],
  ['Who does the 8(a) program help?', 'Socially and economically disadvantaged small businesses', 'Companies with exactly 8 employees', 'Firms bidding on 8 contracts', 'Section 8 landlords'],
  ['A HUBZone certification is about...', 'Where your business and staff are located', 'Wi-Fi hubs', 'Airline hubs', 'Bike-share hubs'],
  ['What is a "sources sought" notice?', 'Market research before an RFP', 'A lost and found', 'A recruiter\'s job post', 'A protest filing'],
  ['In color team reviews, what does red team do?', 'Scores the draft like an evaluator', 'Checks the fonts only', 'Attacks your network', 'Orders lunch'],
  ['What does an IDIQ contract fix in advance?', 'The terms, not the exact quantity', 'Every order and price', 'Only the font', 'The weather'],
  ['Who can legally commit the government to a contract?', 'A contracting officer', 'The program manager', 'Any federal employee with a pen', 'The receptionist'],
  ['What does a "wrap rate" measure?', 'Total cost per dollar of direct labor', 'How fast you wrap gifts', 'Win rate on recompetes', 'Proposal page count'],
  ['What is a teaming agreement?', 'A prime and a sub agreeing to pursue work together', 'A softball league', 'A non-compete', 'A union contract'],
  ['Which agency runs the Multiple Award Schedule?', 'GSA', 'NASA', 'DOJ', 'The DMV'],
  ['What is FedRAMP about?', 'Security authorization for cloud services', 'A highway on-ramp', 'Wheelchair ramps in federal buildings', 'Proposal formatting'],
  ['What does CMMC assess?', 'Cybersecurity of defense contractors', 'Coffee machine maintenance', 'Contract margins', 'Clearance levels'],
  ['What is "past performance" in a proposal?', 'Proof you have done similar work well', 'Your high school GPA', 'Last year\'s revenue', 'A pension plan'],
  ['What is a recompete?', 'A new competition for work that has an incumbent', 'A sports rematch', 'A second proposal for the same RFP', 'A protest'],
  ['On a firm-fixed-price contract, who eats cost overruns?', 'The contractor', 'The government', 'Nobody, prices never move', 'The intern'],
  ['T&M stands for...', 'Time and Materials', 'Talk and Meet', 'Tests and Measures', 'Tired and Miserable'],
  ['Who is the incumbent?', 'The contractor doing the work today', 'A government employee', 'A type of vegetable', 'The lowest bidder'],
  ['GAO generally decides a protest within how many days?', '100', '10', '365', 'Until the heat death of the universe'],
  ['What is the RFP Q&A period for?', 'Asking the CO to clarify the solicitation', 'Trivia night', 'Asking about salaries', 'Pitching your product'],
  ['What are "key personnel" in a proposal?', 'Named people the government requires on the team', 'Staff with office keys', 'The receptionist', 'Anyone in a suit'],
  ['What is an option year?', 'An extra year the government may choose to buy', 'A gap year', 'A leap year', 'A year with no work'],
  ['SDVOSB stands for...', 'Service-Disabled Veteran-Owned Small Business', 'Small Defense Vendor Of Software Builds', 'Super Duper Very Official Small Business', 'Some Dudes\' Very Old Software Business'],
];
// ---------- 5. Q&A lightning round: ten questions, eight seconds each ----------
function quiz(body, done) {
  const lvl = A.mastery('quiz'), LIM = 8 + lvl * 0.3;
  const order = QUIZ.map((q, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).slice(0, 10).map(x => QUIZ[x[1]]);
  let qi = 0, right = 0, streak = 0, best = 0, points = 0, t0 = 0, raf = 0, over = false, locked = false;
  body.innerHTML = `<div class="quiz"><div class="ghud"><span id="qzN"></span><span id="qzStreak">Streak 0</span><span id="qzPts">0 points</span></div>
    <div class="qztimer"><i id="qzBar"></i></div><h3 id="qzQ" class="qzq"></h3><div class="qzopts" id="qzOpts"></div><p class="sub">Click an answer or press 1 to 4. Faster answers and streaks score more.</p></div>`;
  function show() {
    const q = order[qi], opts = [q[1], q[2], q[3], q[4]].map(o => [Math.random(), o]).sort((a, b) => (a[0] as number) - (b[0] as number)).map(x => x[1] as string);
    $('#qzN').textContent = `Question ${qi + 1} of 10`; $('#qzQ').textContent = q[0];
    $('#qzOpts').innerHTML = opts.map((o, i) => `<button class="qzo" data-v="${esc(o)}"><b>${i + 1}</b>${esc(o)}</button>`).join('');
    t0 = performance.now(); locked = false;
  }
  function answer(v) {
    if (locked || over) return; locked = true;
    const q = order[qi], ok = v === q[1], dt = (performance.now() - t0) / 1000;
    $('#qzOpts').querySelectorAll('.qzo').forEach(b => { if (b.dataset.v === q[1]) b.classList.add('right'); else if (b.dataset.v === v) b.classList.add('wrong'); });
    if (ok) { right++; streak++; best = Math.max(best, streak); const m = streak >= 6 ? 3 : streak >= 3 ? 2 : 1; points += Math.round((100 + Math.max(0, LIM - dt) * 25) * m); mgNote(streak % 5, dt < 3, streak); if (streak === 3 || streak === 6) sfx('good'); }
    else { streak = 0; mgTick(true); }
    $('#qzStreak').textContent = `Streak ${streak}${streak >= 6 ? ' · ×3' : streak >= 3 ? ' · ×2' : ''}`; $('#qzPts').textContent = `${points.toLocaleString()} points`;
    setTimeout(() => { if (over) return; qi++; if (qi >= 10) finish(); else show(); }, ok ? 650 : 1300);
  }
  $('#qzOpts').onclick = e => { const b = e.target.closest('.qzo'); if (b) answer(b.dataset.v); };
  const onKey = e => { const n = +e.key; if (n >= 1 && n <= 4) { const b = $('#qzOpts').querySelectorAll('.qzo')[n - 1]; if (b) { e.preventDefault(); answer(b.dataset.v); } } };
  addEventListener('keydown', onKey);
  function tick() {
    if (over) return;
    const left = Math.max(0, 1 - (performance.now() - t0) / 1000 / LIM), bar = $('#qzBar');
    if (bar) { bar.style.width = (locked ? bar.style.width : left * 100 + '%'); bar.className = left < 0.3 ? 'low' : ''; }
    if (!locked && left <= 0) answer('');
    raf = requestAnimationFrame(tick);
  }
  function finish() {
    over = true; cancelAnimationFrame(raf); removeEventListener('keydown', onKey);
    const score = clamp(right / 10 * 0.8 + Math.min(1, points / 3600) * 0.2, 0, 1);
    done(score, right, [`${right} of 10 right, ${points.toLocaleString()} points, best streak ${best}.`, right >= 9 ? 'The CO asked if you wanted to write the next RFP.' : right >= 6 ? 'Solid. You know your Section L from your Section M.' : 'Some of those answers were technically creative.']);
  }
  show(); raf = requestAnimationFrame(tick);
  return () => { over = true; cancelAnimationFrame(raf); removeEventListener('keydown', onKey); };
}

const HOWTO = {
  sprint: 'A rival shop is racing you to the submission portal. Type the passage exactly. Mistakes turn red and must be fixed before you move on.',
  golf: 'Three short holes with a client. Drag back from the ball to aim and set power, release to swing. Watch the wind, stay out of the water.',
  pitch: 'You are presenting orals to the evaluation panel. Beats slide down four lanes; hit D, F, J or K (or tap the lane) as each one crosses the line. Keep the streak going and the panel leans in.',
  quiz: 'Ten GovCon questions, eight seconds each. Answer fast and keep a streak going for bonus points. Wrong answers are sometimes funnier than right ones.',
  lift: 'Eight reps. A marker sweeps the bar; press Space or tap when it is inside the green band. The band tightens each rep. Three misses and you rack it.',
};
const HERO = {
  quiz: `<svg viewBox="0 0 200 120"><rect x="30" y="18" width="140" height="84" rx="10" fill="#f6f3ea"/><text x="100" y="78" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="56" fill="#13284a">Q&amp;A</text><circle cx="160" cy="26" r="16" fill="#c9a23a"/><path d="M160 17v9l6 4" stroke="#13284a" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  sprint: `<svg viewBox="0 0 200 120"><rect x="28" y="14" width="144" height="92" rx="6" fill="#f6f3ea"/><path d="M44 36h96M44 50h112M44 64h80M44 78h104" stroke="#13284a" stroke-width="5" stroke-linecap="round" opacity=".18"/><path d="M44 36h60" stroke="#1f5fae" stroke-width="5" stroke-linecap="round"/><rect x="106" y="29" width="3" height="14" fill="#c9a23a"/></svg>`,
  golf: `<svg viewBox="0 0 200 120"><ellipse cx="100" cy="92" rx="88" ry="22" fill="#3f8a4f"/><ellipse cx="128" cy="88" rx="38" ry="11" fill="#6fbf6a"/><ellipse cx="128" cy="88" rx="4" ry="2" fill="#13284a"/><path d="M128 88V34" stroke="#f6f3ea" stroke-width="3"/><path d="M128 34l26 8-26 8z" fill="#c9a23a"/><circle cx="54" cy="96" r="5" fill="#fff"/></svg>`,
  pitch: `<svg viewBox="0 0 200 120"><rect x="40" y="16" width="120" height="70" rx="5" fill="#f6f3ea"/><rect x="52" y="52" width="14" height="22" fill="#1f5fae"/><rect x="72" y="42" width="14" height="32" fill="#1f5fae"/><rect x="92" y="32" width="14" height="42" fill="#c9a23a"/><path d="M52 28h48" stroke="#13284a" stroke-width="5" stroke-linecap="round"/><circle cx="30" cy="98" r="9" fill="#13284a"/><rect x="22" y="106" width="16" height="14" rx="4" fill="#13284a"/><circle cx="150" cy="100" r="7" fill="#9aa5b4"/><circle cx="170" cy="100" r="7" fill="#9aa5b4"/><circle cx="130" cy="100" r="7" fill="#9aa5b4"/></svg>`,
  lift: `<svg viewBox="0 0 200 120"><rect x="20" y="56" width="160" height="8" rx="4" fill="#9aa5b4"/><rect x="34" y="34" width="14" height="52" rx="3" fill="#13284a"/><rect x="50" y="40" width="10" height="40" rx="3" fill="#1f5fae"/><rect x="152" y="34" width="14" height="52" rx="3" fill="#13284a"/><rect x="140" y="40" width="10" height="40" rx="3" fill="#1f5fae"/></svg>`,
};

// ---------- 1. Proposal sprint ----------
const PASSAGES = [
  'Our team will stand up the new case management system in ninety days, migrate every record without downtime, and train each regional office in person.',
  'We have run this help desk before. Calls get answered in under a minute, tickets close the same day, and the dashboard shows it all in real time.',
  'The transition plan is simple: our people shadow the incumbent for two weeks, take the keys on day fifteen, and nothing the users see will break.',
  'Every analyst we propose already holds the clearance, knows the mission, and can start the Monday after award. No ramp, no excuses.',
  'Our approach puts one accountable lead on site, a small senior team behind them, and a weekly status the program office can read in five minutes.',
  'We modernized a nearly identical portal for another agency last year. It went live early, came in under budget, and the customer asked us back.',
  'Security is not a phase at the end. It is built into each sprint, scanned every night, and signed off by the same engineer who wrote the code.',
  'If the requirement changes, we change with it. Our pricing holds, our staffing flexes, and the contracting officer never hears the word scope creep.',
  'The data center move happens over one long weekend. Friday at six we start, Monday at six the agency logs in, and nobody notices a thing.',
  'We are small enough that the founder answers the phone and large enough that the work never stops when someone takes a vacation.',
  'Quality control is a named person with real authority, a checklist the government can audit, and a habit of catching problems before they ship.',
  'Our training team turns a thick manual into short videos, quick guides, and a help line staffed by people who have actually used the system.',
];
const RIVALS = ['Beltway Dynamics', 'Capital Sigma Group', 'Pentagon Row Partners', 'Ironbridge Federal', 'Meridian Mission Systems'];
function sprint(body, done) {
  const lvl = A.mastery('sprint');
  const text = PASSAGES[Math.floor(Math.random() * PASSAGES.length)];
  const rival = RIVALS[Math.floor(Math.random() * RIVALS.length)];
  const rivalWpm = 34 + lvl * 2.2 + G.S.player.skills.prop * 1.6 + Math.random() * 8;
  body.innerHTML = `<div class="spr">
    <div class="lanes">
      <div class="lane you"><span>${esc(G.S.player.company)}</span><i><b id="sprYou"></b></i><em id="sprWpm">0 WPM</em></div>
      <div class="lane rival"><span>${esc(rival)}</span><i><b id="sprRiv"></b></i><em>${Math.round(rivalWpm)} WPM</em></div>
    </div>
    <div class="spcount" id="sprCount">3</div>
    <p class="sptext" id="sprText" aria-live="off"></p>
    <input id="sprIn" class="spin" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Type the passage here">
    <div class="spstreak" id="sprStreak" aria-live="polite"></div>
    <p class="sub" id="sprHint">Start typing when the count hits zero. Click the passage if typing stops working.</p>
  </div>`;
  let pos = 0, typedWrong = '', keys = 0, errs = 0, t0 = 0, raf = 0, over = false, started = false, rivalAt = 0, clean = 0, bestClean = 0, taunted = 0;
  const TAUNTS_AHEAD = [`${rival} is still on their cover letter.`, `${rival}'s pink team just found a compliance gap.`, `${rival} is waiting on a teammate's resume.`];
  const TAUNTS_BEHIND = [`${rival} is formatting the price volume already.`, `${rival} just uploaded volume one.`, `${rival}'s capture manager is smiling.`];
  const streakEl = () => $('#sprStreak');
  const showStreak = () => { const e = streakEl(); if (!e) return; e.textContent = clean >= 20 ? `${clean} clean keys${clean >= 60 ? ': unstoppable' : clean >= 40 ? ': on fire' : ''}` : ''; e.className = 'spstreak' + (clean >= 60 ? ' hot3' : clean >= 40 ? ' hot2' : clean >= 20 ? ' hot1' : ''); textEl.classList.toggle('flow', clean >= 40); };
  const inp = $('#sprIn'), textEl = $('#sprText');
  const render = () => {
    const ok = esc(text.slice(0, pos)), bad = esc(text.slice(pos, pos + typedWrong.length)), rest = text.slice(pos + typedWrong.length);
    textEl.innerHTML = `<span class="ok">${ok}</span><span class="bad">${bad || ''}</span><span class="cur">${esc(rest[0] || '')}</span>${esc(rest.slice(1))}`;
  };
  render();
  textEl.onclick = () => inp.focus();
  let n = 3; const cd = setInterval(() => {
    n--; $('#sprCount').textContent = n > 0 ? n : 'Go';
    if (n <= 0) { clearInterval(cd); started = true; t0 = performance.now(); inp.focus(); setTimeout(() => { const c = $('#sprCount'); if (c) c.classList.add('gone'); }, 500); raf = requestAnimationFrame(tick); }
  }, 650);
  inp.focus();
  inp.addEventListener('keydown', e => {
    if (!started || over) { e.preventDefault(); return; }
    if (e.key === 'Backspace') { e.preventDefault(); if (typedWrong) typedWrong = typedWrong.slice(0, -1); render(); return; }
    if (e.key.length !== 1) return;
    e.preventDefault(); keys++;
    if (!typedWrong && e.key === text[pos]) { pos++; clean++; bestClean = Math.max(bestClean, clean); mgTick(false); if (pos >= text.length) finish(); }
    else { errs++; if (clean >= 20) { textEl.classList.remove('shake'); void textEl.offsetWidth; textEl.classList.add('shake'); } clean = 0; mgTick(true); if (typedWrong.length < 8) typedWrong += text[pos + typedWrong.length] || ' '; }
    render(); showStreak();
  });
  inp.addEventListener('input', () => { inp.value = ''; });
  const wpm = () => { const m = (performance.now() - t0) / 60000; return m > 0.02 ? (pos / 5) / m : 0; };
  function tick() {
    if (over) return;
    const m = (performance.now() - t0) / 60000;
    rivalAt = Math.min(1, (rivalWpm * 5 * m) / text.length);
    $('#sprRiv').style.width = rivalAt * 100 + '%';
    $('#sprYou').style.width = pos / text.length * 100 + '%';
    $('#sprWpm').textContent = Math.round(wpm()) + ' WPM';
    const prog = pos / text.length;
    for (const mark of [0.33, 0.66]) if (taunted < mark && prog >= mark) { taunted = mark; const ahead = prog > rivalAt, L = ahead ? TAUNTS_AHEAD : TAUNTS_BEHIND; $('#sprHint').textContent = L[Math.floor(Math.random() * L.length)]; $('#sprHint').className = 'sub ' + (ahead ? 'good' : 'bad'); }
    if (m > 1.5) { finish(); return; }
    raf = requestAnimationFrame(tick);
  }
  function finish() {
    if (over) return; over = true; cancelAnimationFrame(raf);
    const w = Math.round(wpm()), acc = keys ? (keys - errs) / keys : 0, prog = pos / text.length;
    const beat = prog >= 1 && rivalAt < 1;
    const score = clamp(prog * (0.35 + 0.5 * clamp(w / (rivalWpm * 1.1), 0, 1.2)) * (acc * acc) + (beat ? 0.15 : 0), 0, 1);
    if (beat) sfx('win');
    setTimeout(() => done(score, w, [
      beat ? `You hit submit before ${esc(rival)}.` : prog >= 1 ? `${esc(rival)} submitted first.` : 'Time ran out before you finished.',
      `${w} words per minute, ${Math.round(acc * 100)}% accuracy, longest clean run ${bestClean} keys.`,
    ]), 500);
  }
  return () => { over = true; clearInterval(cd); cancelAnimationFrame(raf); };
}

// ---------- 2. Three-hole golf ----------
// World units: the canvas is 960x560 logical. Surfaces: fairway, rough (default), sand, water, green.
const HOLES = [
  { par: 2, tee: [130, 400], cup: [780, 210], wind: [0.6, -0.2],
    fair: [[[90, 440], [300, 330], [560, 260], [820, 160], [880, 250], [620, 330], [340, 430], [140, 480]]],
    green: [[780, 210, 80, 56]], sand: [[650, 300, 54, 26]], water: [] },
  { par: 3, tee: [120, 120], cup: [820, 430], wind: [-0.4, 0.5],
    fair: [[[80, 80], [380, 70], [520, 180], [560, 320], [760, 380], [900, 470], [780, 520], [520, 420], [400, 260], [110, 170]]],
    green: [[820, 430, 84, 58]], sand: [[700, 350, 40, 22], [900, 390, 30, 40]], water: [[[400, 330], [520, 300], [560, 380], [520, 500], [380, 520], [330, 430]]] },
  { par: 3, tee: [480, 500], cup: [470, 90], wind: [0.8, 0.1],
    fair: [[[400, 540], [560, 540], [610, 380], [560, 230], [560, 120], [400, 110], [360, 260], [420, 400]]],
    green: [[470, 92, 90, 54]], sand: [[360, 120, 34, 26], [590, 140, 30, 30]], water: [[[180, 220], [330, 200], [380, 300], [330, 400], [200, 410], [140, 320]]] },
];
function inPoly(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; }
const inEll = (p, e) => ((p[0] - e[0]) / e[2]) ** 2 + ((p[1] - e[1]) / e[3]) ** 2 <= 1;
function surface(h, p) {
  if (p[0] < 10 || p[1] < 10 || p[0] > 950 || p[1] > 550) return 'out';
  if (h.water.some(w => inPoly(p, w))) return 'water';
  if (h.green.some(g => inEll(p, g))) return 'green';
  if (h.sand.some(s => inEll(p, s))) return 'sand';
  if (h.fair.some(f => inPoly(p, f))) return 'fair';
  return 'rough';
}
const FRICTION = { green: 0.985, fair: 0.972, rough: 0.94, sand: 0.86, water: 0.9, out: 0.9 };
function golf(body, done) {
  const lvl = A.mastery('golf');
  body.innerHTML = `<div class="golf"><div class="ghud"><span id="gHole"></span><span id="gStrokes"></span><span id="gWind"></span><span id="gLie"></span></div><canvas id="gCv" width="960" height="560" aria-label="Golf hole. Drag back from the ball to aim, release to swing."></canvas><p class="sub" id="gMsg">Drag back from the ball. The dotted line shows where you are aiming.</p></div>`;
  const cv = $('#gCv'), ctx = cv.getContext('2d');
  let hi = 0, h = HOLES[0], ball, last, vel = [0, 0], z = 0, vz = 0, strokes = 0, total = 0, perHole = [], drag = null, moving = false, raf = 0, over = false, sunk = 0, msgT = 0, acc = 0, lastTs = 0, wasAir = false;
  const fxg = makeFx(cv), trail = [];
  const wind = () => { const s = 1 - lvl * 0.04; return [h.wind[0] * s, h.wind[1] * s]; };
  // the static course layer is painted once per hole
  const bg = document.createElement('canvas'); bg.width = 960; bg.height = 560; const bx = bg.getContext('2d');
  function paintHole() {
    bx.fillStyle = '#2f6b3c'; bx.fillRect(0, 0, 960, 560);
    // rough mottling, deterministic per hole
    let seed = hi * 977 + 13; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) { bx.fillStyle = rnd() > 0.5 ? 'rgba(20,60,30,.18)' : 'rgba(90,150,80,.12)'; bx.beginPath(); bx.arc(rnd() * 960, rnd() * 560, 6 + rnd() * 18, 0, 7); bx.fill(); }
    // trees around the edges
    for (let i = 0; i < 34; i++) { const x = rnd() * 960, y = rnd() * 560; if (surface(h, [x, y]) !== 'rough') continue; const r = 14 + rnd() * 12; bx.fillStyle = 'rgba(0,0,0,.18)'; bx.beginPath(); bx.ellipse(x + 6, y + 8, r, r * 0.7, 0, 0, 7); bx.fill(); const g = bx.createRadialGradient(x - r * 0.3, y - r * 0.4, 2, x, y, r); g.addColorStop(0, '#5f9a4c'); g.addColorStop(1, '#1f4f2a'); bx.fillStyle = g; bx.beginPath(); bx.arc(x, y, r, 0, 7); bx.fill(); }
    const poly = (pts, fill) => { bx.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = pts[(i - 1 + pts.length) % pts.length]; if (!i) bx.moveTo((x + px) / 2, (y + py) / 2); bx.quadraticCurveTo(x, y, (x + pts[(i + 1) % pts.length][0]) / 2, (y + pts[(i + 1) % pts.length][1]) / 2); }); bx.closePath(); bx.fillStyle = fill; bx.fill(); };
    h.fair.forEach(f => {
      poly(f, '#4f9a4f');
      bx.save(); bx.clip(); bx.globalAlpha = 0.12; bx.fillStyle = '#fff'; for (let x = -560; x < 960; x += 44) { bx.beginPath(); bx.moveTo(x, 0); bx.lineTo(x + 22, 0); bx.lineTo(x + 22 + 560, 560); bx.lineTo(x + 560, 560); bx.fill(); } bx.restore();
    });
    h.water.forEach(w => { poly(w, '#2a6f9e'); bx.save(); bx.clip(); const g = bx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(0,30,60,.25)'); bx.fillStyle = g; bx.fillRect(0, 0, 960, 560); bx.restore(); });
    h.sand.forEach(s => { bx.fillStyle = '#e2cf9a'; bx.beginPath(); bx.ellipse(s[0], s[1], s[2], s[3], 0.2, 0, 7); bx.fill(); bx.strokeStyle = 'rgba(120,90,40,.35)'; bx.lineWidth = 2; bx.stroke(); });
    h.green.forEach(g => { bx.fillStyle = '#7cc671'; bx.beginPath(); bx.ellipse(g[0], g[1], g[2], g[3], 0, 0, 7); bx.fill(); bx.strokeStyle = 'rgba(255,255,255,.25)'; bx.lineWidth = 2; bx.stroke(); });
    // tee box
    bx.fillStyle = '#6fb365'; bx.fillRect(h.tee[0] - 22, h.tee[1] - 14, 44, 28); bx.fillStyle = '#fff'; [[-16, 0], [16, 0]].forEach(([dx]) => { bx.beginPath(); bx.arc(h.tee[0] + dx, h.tee[1] - 10, 3, 0, 7); bx.fill(); });
    // cup
    bx.fillStyle = '#10202e'; bx.beginPath(); bx.ellipse(h.cup[0], h.cup[1], 7, 5, 0, 0, 7); bx.fill();
  }
  function startHole() {
    h = HOLES[hi]; ball = [...h.tee]; last = [...ball]; vel = [0, 0]; z = 0; vz = 0; strokes = 0; moving = false; paintHole(); hud();
  }
  function hud() {
    const w = wind(), sp = Math.hypot(...w);
    $('#gHole').textContent = `Hole ${hi + 1} of 3 · par ${h.par}`;
    $('#gStrokes').textContent = `Strokes ${strokes} · round ${total + strokes}`;
    $('#gWind').innerHTML = `Wind <svg viewBox="-10 -10 20 20" width="18" height="18" style="vertical-align:-4px"><path transform="rotate(${Math.atan2(w[1], w[0]) * 57.3})" d="M-7 0h12M2-4l4 4-4 4" stroke="currentColor" stroke-width="2.2" fill="none"/></svg> ${Math.round(sp * 10)} mph`;
    $('#gLie').textContent = { fair: 'Fairway', rough: 'Rough', sand: 'Bunker', green: 'Green', water: 'Water', out: 'Out' }[surface(h, ball)];
  }
  const msg = t => { $('#gMsg').textContent = t; msgT = performance.now(); };
  const toLocal = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 960, (e.clientY - r.top) / r.height * 560]; };
  cv.addEventListener('pointerdown', e => { if (moving || over) return; const p = toLocal(e); if (Math.hypot(p[0] - ball[0], p[1] - ball[1]) > 60) return; drag = { from: p, to: p }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (drag) drag.to = toLocal(e); });
  cv.addEventListener('pointerup', () => {
    if (!drag) return; const dx = drag.from[0] - drag.to[0], dy = drag.from[1] - drag.to[1]; drag = null;
    const pull = Math.min(160, Math.hypot(dx, dy)); if (pull < 8) return;
    const lie = surface(h, ball), putt = lie === 'green';
    let power = pull / 160 * (putt ? 9 : 17) * (lie === 'sand' ? 0.6 : lie === 'rough' ? 0.82 : 1);
    // a little hand shake: mastery steadies it
    const ang = Math.atan2(dy, dx) + (Math.random() - 0.5) * (putt ? 0.02 : 0.09) * (1 - lvl * 0.06);
    vel = [Math.cos(ang) * power, Math.sin(ang) * power];
    vz = putt ? 0 : power * 0.55; z = 0.01; last = [...ball]; strokes++; moving = true; hud(); trail.length = 0;
    if (putt) mgTick(false); else { mgThud(); if (lie === 'sand') fxg.burst(ball[0], ball[1], '#e2cf9a', 22, 200); else fxg.burst(ball[0], ball[1], '#6fb365', 8, 140); }
  });
  function step() {
    if (!moving) return;
    if (z > 0) { // in the air: wind pushes, no friction
      const w = wind(); vel[0] += w[0] * 0.04; vel[1] += w[1] * 0.04;
      z += vz * 0.3; vz -= 0.55; if (z <= 0) { z = 0; vz = 0; vel[0] *= 0.6; vel[1] *= 0.6; const s = surface(h, ball); if (s === 'sand') fxg.burst(ball[0], ball[1], '#e2cf9a', 14, 120); else if (s !== 'water') fxg.burst(ball[0], ball[1], 'rgba(120,200,110,.8)', 5, 80); }
    } else {
      const s = surface(h, ball); const f = FRICTION[s] - (s === 'rough' ? 0 : 0); vel[0] *= f; vel[1] *= f;
      // cup: near and slow enough drops in
      const dc = Math.hypot(ball[0] - h.cup[0], ball[1] - h.cup[1]), sp = Math.hypot(vel[0], vel[1]);
      if (dc < 9 && sp < 5.5) { moving = false; ball = [...h.cup]; holeDone(); return; }
      if (dc < 7 && sp < 8) { vel[0] *= 0.7; vel[1] *= 0.7; }
      if (s === 'water' || s === 'out') { if (s === 'water') { fxg.burst(ball[0], ball[1], '#bfe3ff', 26, 240); fxg.shake(4); sfx('bad'); } moving = false; strokes++; ball = [...last]; vel = [0, 0]; msg(s === 'water' ? 'Splash. One stroke penalty, playing from where you were.' : 'Out of bounds. One stroke penalty.'); hud(); return; }
    }
    ball[0] += vel[0]; ball[1] += vel[1]; trail.push([ball[0], ball[1] - z]); if (trail.length > 26) trail.shift();
    if (z === 0 && Math.hypot(vel[0], vel[1]) < 0.08) { moving = false; vel = [0, 0]; hud(); if (strokes >= h.par + 4) { msg('Picking up. Max strokes for this hole.'); holeDone(); } }
  }
  function holeDone() {
    total += strokes; perHole.push(strokes); sunk = performance.now();
    const d = strokes - h.par; msg(strokes === 1 ? 'Hole in one!' : d <= -2 ? 'Eagle!' : d === -1 ? 'Birdie!' : d === 0 ? 'Par. Solid.' : d === 1 ? 'Bogey.' : `${d} over on that one.`);
    mgNote(2, true, 0); setTimeout(() => mgNote(4, true, 0), 120);
    if (strokes === 1) A.markFun('ace');
    if (d <= -1) { sfx('win'); fxg.burst(h.cup[0], h.cup[1] - 20, '#c9a23a', strokes === 1 ? 70 : 36, 380); fxg.burst(h.cup[0], h.cup[1] - 20, '#f6f3ea', 24, 300); fxg.shake(strokes === 1 ? 12 : 6); }
    setTimeout(() => { if (over) return; if (hi < 2) { hi++; startHole(); } else finish(); }, 1300);
  }
  function finish() {
    over = true; cancelAnimationFrame(raf);
    const par = HOLES.reduce((a, x) => a + x.par, 0), d = total - par;
    const score = clamp((5 - d) / 6, 0, 1);
    done(score, 30 - total, [`${total} strokes on a par ${par} (${d === 0 ? 'even' : d > 0 ? '+' + d : d}).`, `Holes: ${perHole.map((s, i) => `${s}/${HOLES[i].par}`).join(', ')}.`, score >= 0.7 ? 'Your guest is still talking about that round.' : 'Good conversation, at least.']);
  }
  function draw(ts) {
    // fixed 60 Hz physics so the ball flies the same on a 120 Hz screen
    const dt = lastTs ? Math.min(0.1, (ts - lastTs) / 1000) : 1 / 60; lastTs = ts; acc += dt;
    while (acc >= 1 / 60) { step(); acc -= 1 / 60; }
    ctx.drawImage(bg, 0, 0);
    if (trail.length > 1) { for (let i = 1; i < trail.length; i++) { ctx.strokeStyle = `rgba(255,255,255,${i / trail.length * 0.45})`; ctx.lineWidth = 1 + i / trail.length * 3; ctx.beginPath(); ctx.moveTo(trail[i - 1][0], trail[i - 1][1]); ctx.lineTo(trail[i][0], trail[i][1]); ctx.stroke(); } if (!moving && trail.length) trail.shift(); }
    // flag (waves unless reduced motion)
    const fx = h.cup[0], fy = h.cup[1], wv = reduced() ? 0 : Math.sin(ts / 260) * 3;
    ctx.strokeStyle = '#f6f3ea'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 56); ctx.stroke();
    const w = wind(), dir = Math.sign(w[0]) || 1;
    ctx.fillStyle = '#c9a23a'; ctx.beginPath(); ctx.moveTo(fx, fy - 56); ctx.quadraticCurveTo(fx + dir * 14, fy - 52 + wv, fx + dir * 28, fy - 47 + wv); ctx.lineTo(fx, fy - 38); ctx.fill();
    // aim guide
    if (drag) {
      const dx = drag.from[0] - drag.to[0], dy = drag.from[1] - drag.to[1], pull = Math.min(160, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
      const putt = surface(h, ball) === 'green', reach = pull / 160 * (putt ? 150 : 420);
      ctx.setLineDash([6, 8]); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ball[0], ball[1]); ctx.lineTo(ball[0] + Math.cos(a) * reach, ball[1] + Math.sin(a) * reach); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = pull > 140 ? '#ef7d72' : '#c9a23a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ball[0], ball[1]); ctx.lineTo(ball[0] - Math.cos(a) * pull * 0.4, ball[1] - Math.sin(a) * pull * 0.4); ctx.stroke();
    }
    // ball and shadow
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(ball[0] + z * 0.5, ball[1] + 3 + z * 0.3, 6, 3.5, 0, 0, 7); ctx.fill();
    const r = 6 + z * 0.05; const g = ctx.createRadialGradient(ball[0] - 2, ball[1] - z - 2, 1, ball[0], ball[1] - z, r); g.addColorStop(0, '#fff'); g.addColorStop(1, '#cfd6de');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ball[0], ball[1] - z, r, 0, 7); ctx.fill();
    if (!moving && !drag && !over && !reduced()) { ctx.strokeStyle = `rgba(255,255,255,${0.35 + Math.sin(ts / 300) * 0.25})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ball[0], ball[1], 16, 0, 7); ctx.stroke(); }
    fxg.draw(ctx, dt);
    if (sunk && ts - sunk < 1200) { ctx.globalAlpha = 1 - (ts - sunk) / 1200; ctx.font = '700 44px "Source Serif 4", Georgia, serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText($('#gMsg').textContent, 480, 290); ctx.globalAlpha = 1; ctx.textAlign = 'left'; }
    if (!over) raf = requestAnimationFrame(draw);
  }
  startHole(); raf = requestAnimationFrame(draw);
  return () => { over = true; cancelAnimationFrame(raf); };
}

// ---------- 3. Power lift ----------
function lift(body, done) {
  const lvl = A.mastery('lift');
  body.innerHTML = `<div class="lift"><div class="ghud"><span id="lRep">Rep 1 of 8</span><span id="lMiss">Misses 0 of 3</span><span id="lWeight"></span></div><canvas id="lCv" width="960" height="460" aria-label="Lift meter. Press Space or tap when the marker is in the green band."></canvas><button class="btn gold big" id="lBtn">Lift (Space)</button></div>`;
  const cv = $('#lCv'), ctx = cv.getContext('2d');
  const weight = 135 + Math.round(Math.min(450, G.S.fitness || 0) / 2 / 5) * 5 + lvl * 10;
  $('#lWeight').textContent = `${weight} lb`;
  let rep = 0, hits = 0, perfect = 0, miss = 0, t = 0, lastTs = 0, raf = 0, over = false, flash = null, lifted = 0, liftT = -9, chain = 0, goal = 8, pr = 0;
  const fx = makeFx(cv);
  const band = () => ({ c: 0.5 + Math.sin(rep * 2.3) * 0.25, w: pr === 1 ? 0.045 : Math.max(0.05, (0.2 - rep * 0.018) * (1 + lvl * 0.05)) });
  const speed = () => 0.55 + rep * 0.09;
  const marker = () => (Math.sin(t * speed() * Math.PI) + 1) / 2;
  function press() {
    if (over || performance.now() - liftT < 380) return;
    const m = marker(), b = band(), d = Math.abs(m - b.c);
    if (d <= b.w / 2) {
      hits++; rep++; const p = d <= b.w * 0.15; if (p) { perfect++; chain++; } else chain = 0; flash = { ok: true, p, at: performance.now() }; liftT = performance.now();
      setTimeout(mgThud, 420); fx.burst(480, 250, p ? '#f6f3ea' : 'rgba(246,243,234,.6)', p ? 26 : 10, p ? 320 : 200); fx.shake(p ? 10 : 5);
      if (p) mgNote(rep % 5, true, rep * 2); if (chain >= 2) fx.pop(480, 170, `Perfect ×${chain}`, '#c9a23a', 30);
      if (pr === 1 && rep >= 9) { pr = 2; A.markFun('pr'); fx.pop(480, 130, 'New PR!', '#c9a23a', 48); fx.burst(480, 200, '#c9a23a', 40, 420); sfx('win'); }
    }
    else if (pr === 1) { pr = 3; flash = { ok: false, at: performance.now() }; fx.shake(16); sfx('bad'); }
    else { miss++; chain = 0; flash = { ok: false, at: performance.now() }; fx.shake(12); mgTick(true); }
    // a clean set earns one PR attempt: +25 lb and the band nearly closes
    if (rep === 8 && miss <= 1 && !pr) { pr = 1; goal = 9; $('#lWeight').textContent = `${weight + 25} lb · PR attempt`; fx.pop(480, 130, 'PR attempt: +25 lb', '#ef7d72', 36); }
    $('#lRep').textContent = pr ? 'PR attempt' : `Rep ${Math.min(8, rep + 1)} of 8`; $('#lMiss').textContent = `Misses ${miss} of 3`;
    if (rep >= goal || miss >= 3 || pr >= 2) { over = true; setTimeout(finish, pr >= 2 ? 1100 : 700); }
  }
  const onKey = e => { if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); press(); } };
  addEventListener('keydown', onKey);
  $('#lBtn').onclick = press; cv.onpointerdown = press;
  function finish() {
    cancelAnimationFrame(raf); removeEventListener('keydown', onKey);
    const clean = Math.min(8, hits), score = clamp(clean / 8 * 0.85 + Math.min(8, perfect) / 8 * 0.15 - miss * 0.04 + (pr === 2 ? 0.06 : 0), 0, 1);
    done(score, hits, [`${clean} clean reps at ${weight} lb${perfect ? `, ${perfect} perfect` : ''}.`, ...(pr === 2 ? [`Then you hit a personal record at ${weight + 25} lb.`] : pr === 3 ? [`The PR attempt at ${weight + 25} lb did not go up. Next time.`] : []), miss >= 3 ? 'You racked it after three misses.' : miss ? `${miss} missed timing.` : 'Not a single missed rep.']);
  }
  function draw(ts) {
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0; lastTs = ts; if (!over) t += dt;
    ctx.clearRect(0, 0, 960, 460);
    // stage: dark gym floor, a pool of light
    const g = ctx.createRadialGradient(480, 240, 40, 480, 240, 520); g.addColorStop(0, '#22324a'); g.addColorStop(1, '#0e1726'); ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 460);
    ctx.fillStyle = '#18263b'; ctx.fillRect(0, 340, 960, 120);
    // barbell: rises on a good rep
    const since = (performance.now() - liftT) / 1000, up = since < 0.9 ? Math.sin(Math.min(1, since / 0.9) * Math.PI) : 0;
    const by = 250 - up * 120;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(480, 352, 300 - up * 40, 14, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#b8c1cc'; ctx.fillRect(150, by - 5, 660, 10);
    const plate = (x, h, w, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x - w / 2, by - h / 2, w, h, 4); ctx.fill(); };
    [[205, 150, 26, '#13284a'], [235, 124, 22, '#1f5fae'], [262, 96, 18, '#c9a23a']].forEach(([x, h, w, c]) => { plate(x, h, w, c); plate(960 - x, h, w, c); });
    ctx.fillStyle = '#8c96a3'; ctx.fillRect(176, by - 9, 10, 18); ctx.fillRect(774, by - 9, 10, 18);
    // meter
    const mx = 180, mw = 600, my = 400, b = band();
    ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.beginPath(); ctx.roundRect(mx, my, mw, 22, 11); ctx.fill();
    ctx.fillStyle = '#5cc995'; ctx.beginPath(); ctx.roundRect(mx + (b.c - b.w / 2) * mw, my, b.w * mw, 22, 11); ctx.fill();
    ctx.fillStyle = '#c9f2dc'; ctx.fillRect(mx + (b.c - b.w * 0.075) * mw, my, b.w * 0.15 * mw, 22);
    const m = marker(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(mx + m * mw - 4, my - 8, 8, 38, 4); ctx.fill();
    // rep pips
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i < hits ? '#c9a23a' : 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(480 - 7 * 18 / 2 * 2 + i * 36, 40, 9, 0, 7); ctx.fill(); }
    fx.draw(ctx, dt);
    if (flash && performance.now() - flash.at < 700) { const a = 1 - (performance.now() - flash.at) / 700; ctx.globalAlpha = a; ctx.font = '700 40px "Source Serif 4", Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = flash.ok ? (flash.p ? '#c9a23a' : '#5cc995') : '#ef7d72'; ctx.fillText(flash.ok ? (flash.p ? 'Perfect' : 'Good') : 'Miss', 480, 110); ctx.globalAlpha = 1; ctx.textAlign = 'left'; }
    raf = requestAnimationFrame(draw);
  }
  raf = requestAnimationFrame(draw);
  cv.tabIndex = 0; setTimeout(() => cv.focus(), 0);
  return () => { over = true; cancelAnimationFrame(raf); removeEventListener('keydown', onKey); };
}

// ---------- 4. Orals pitch: a four-lane rhythm game ----------
function pitch(body, done) {
  const lvl = A.mastery('pitch');
  body.innerHTML = `<div class="lift"><div class="ghud"><span id="pStreak">Streak 0</span><span id="pPanel">Panel interest 50%</span><span id="pLeft"></span></div><canvas id="pCv" width="960" height="460" aria-label="Rhythm lanes. Press D, F, J or K as each beat crosses the line."></canvas></div>`;
  const cv = $('#pCv'), ctx = cv.getContext('2d');
  const KEYS = ['d', 'f', 'j', 'k'], COLORS = ['#1f5fae', '#5cc995', '#c9a23a', '#ef7d72'];
  const BPM = 96 + lvl * 4, beat = 60 / BPM, LEN = 44, travel = 1.5 - lvl * 0.03;
  // a pattern with rests, doubles and runs, seeded so each run differs
  const notes = []; let tb = 2, rnd = Math.random() * 1000;
  const r = () => { rnd = (rnd * 9301 + 49297) % 233280; return rnd / 233280; };
  while (notes.length < LEN) {
    const lane = Math.floor(r() * 4);
    notes.push({ t: tb * beat, lane, hit: 0 });
    if (r() < 0.12 + lvl * 0.012) notes.push({ t: tb * beat, lane: (lane + 1 + Math.floor(r() * 3)) % 4, hit: 0 });
    tb += r() < 0.25 ? 0.5 : r() < 0.15 ? 2 : 1;
  }
  const total = notes.length;
  let t = -0.6, lastTs = 0, raf = 0, over = false, streak = 0, best = 0, perfect = 0, good = 0, miss = 0, panel = 0.5, points = 0, hitN = 0, lastBeat = -1;
  const flashes = [], press = [0, 0, 0, 0], fx = makeFx(cv);
  const mult = () => streak >= 24 ? 4 : streak >= 16 ? 3 : streak >= 8 ? 2 : 1;
  const MILESTONES = { 8: 'The panel leans in', 16: 'Evaluators taking notes', 24: 'They stopped checking email', 36: 'Standing ovation territory' };
  let k = 0; const panelLooks = [0, 1, 2].map(i => A.makeLook(() => { const x = Math.sin((G.S.day * 13 + i * 101 + (k++) * 7.31) * 12.9898) * 43758.5453; return x - Math.floor(x); }));
  preload([G.S.player.look, ...panelLooks]);
  const LX = (i) => 300 + i * 90, HIT = 380;
  function judge(lane) {
    if (over) return; press[lane] = performance.now();
    let bi = -1, bd = 1;
    for (let i = 0; i < notes.length; i++) { const n = notes[i]; if (n.hit || n.lane !== lane) continue; const d = Math.abs(n.t - t); if (d < bd) { bd = d; bi = i; } if (n.t - t > 0.3) break; }
    if (bi < 0 || bd > 0.17) { if (streak >= 8) fx.shake(8); streak = 0; panel = Math.max(0, panel - 0.03); flashes.push({ lane, txt: 'Off beat', c: '#ef7d72', at: performance.now() }); mgTick(true); return; }
    const n = notes[bi]; n.hit = bd <= 0.07 ? 2 : 1;
    if (n.hit === 2) { perfect++; panel = Math.min(1, panel + 0.03); } else { good++; panel = Math.min(1, panel + 0.015); }
    streak++; best = Math.max(best, streak); points += (n.hit === 2 ? 100 : 60) * mult();
    mgNote(lane, n.hit === 2, hitN++);
    fx.burst(LX(lane), HIT, COLORS[lane], n.hit === 2 ? 18 : 8, n.hit === 2 ? 300 : 180);
    if (streak === 24) A.markFun('x4');
    if (MILESTONES[streak]) { fx.pop(480, 150, MILESTONES[streak], '#f6f3ea', 34); fx.shake(5); sfx('good'); }
    flashes.push({ lane, txt: n.hit === 2 ? 'Perfect' : 'Good', c: n.hit === 2 ? '#c9a23a' : '#5cc995', at: performance.now() });
  }
  const onKey = e => { const i = KEYS.indexOf(e.key.toLowerCase()); const j = ['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight'].indexOf(e.key); const L = i >= 0 ? i : j; if (L >= 0) { e.preventDefault(); if (!e.repeat) judge(L); } };
  addEventListener('keydown', onKey);
  cv.onpointerdown = (e) => { const rc = cv.getBoundingClientRect(), x = (e.clientX - rc.left) / rc.width * 960; const L = Math.round((x - 300) / 90); if (L >= 0 && L < 4) judge(L); };
  function finish() {
    over = true; cancelAnimationFrame(raf); removeEventListener('keydown', onKey);
    const acc = (perfect + good * 0.6) / total;
    const score = clamp(acc * 0.8 + best / total * 0.2, 0, 1);
    done(score, best, [`${points.toLocaleString()} points. ${perfect} perfect, ${good} good, ${miss} missed out of ${total} beats.`, `Longest streak ${best}. The panel ended ${Math.round(panel * 100)}% engaged.`, panel > 0.8 ? 'Two evaluators were nodding along by the end.' : panel < 0.35 ? 'Someone on the panel checked their phone.' : 'Polite interest from the panel.']);
  }
  function draw(ts) {
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0; lastTs = ts; if (!over) t += dt;
    for (const n of notes) if (!n.hit && n.t < t - 0.17) { n.hit = -1; miss++; if (streak >= 8) fx.shake(8); streak = 0; panel = Math.max(0, panel - 0.05); }
    // backing beat: a kick on every beat, accent on the one, hats on the off-beats once the streak builds
    const bt = Math.floor(t / (beat / 2)); if (!over && t >= 0 && bt !== lastBeat) { lastBeat = bt; if (bt % 2 === 0) mgKick(bt % 8 === 0); else if (streak >= 8) mgHat(); }
    const pulse = t >= 0 ? Math.pow(1 - ((t / beat) % 1), 3) : 0;
    // stage: a dim briefing room and a glowing slide
    const g = ctx.createLinearGradient(0, 0, 0, 460); g.addColorStop(0, '#1a2a42'); g.addColorStop(1, '#0d1524'); ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 460);
    ctx.fillStyle = `rgba(246,243,234,${0.05 + pulse * (0.03 + mult() * 0.012)})`; ctx.beginPath(); ctx.roundRect(260, 20, 440, 420, 14); ctx.fill();
    if (mult() > 1) { const gl = ctx.createLinearGradient(0, HIT, 0, 30); gl.addColorStop(0, `rgba(201,162,58,${0.08 * mult() * (0.6 + pulse * 0.4)})`); gl.addColorStop(1, 'rgba(201,162,58,0)'); ctx.fillStyle = gl; ctx.fillRect(264, 30, 432, HIT - 30); }
    // panel of evaluators on the right, leaning in with interest
    const spot = ctx.createRadialGradient(150, 400, 10, 150, 400, 170); spot.addColorStop(0, 'rgba(255,226,170,0.22)'); spot.addColorStop(1, 'rgba(255,226,170,0)'); ctx.fillStyle = spot; ctx.fillRect(0, 200, 330, 260);
    for (let i = 0; i < 3; i++) drawChar(ctx, panelLooks[i], 'sw', 7, 800 + i * 55, 384 - (panel > 0.7 ? 3 : 0), 0.42);
    ctx.fillStyle = '#3a4e6d'; ctx.fillRect(748, 372, 208, 8); ctx.fillStyle = '#24344d'; ctx.fillRect(756, 380, 192, 34); ctx.fillStyle = 'rgba(201,162,58,0.8)'; ctx.fillRect(830, 388, 44, 10);
    // presenter on the left: walks the stage when the streak is going
    const walking = streak > 4, fr = walking ? walkFrame(t * 1.3) : 0, px = 150 + (walking ? Math.sin(t * 0.9) * 30 : 0);
    drawChar(ctx, G.S.player.look, walking && Math.cos(t * 0.9) < 0 ? 'sw' : 'se', fr, px, 420, 0.5);
    // lanes
    for (let i = 0; i < 4; i++) {
      const x = LX(i), lit = performance.now() - press[i] < 120;
      ctx.fillStyle = lit ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)'; ctx.fillRect(x - 36, 30, 72, 400);
      ctx.strokeStyle = COLORS[i]; ctx.lineWidth = lit ? 5 : 3; ctx.beginPath(); ctx.roundRect(x - 32, HIT - 14, 64, 28, 14); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.font = '600 15px "Public Sans", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(KEYS[i].toUpperCase(), x, HIT + 46);
    }
    for (const n of notes) {
      if (n.hit > 0) continue; const y = HIT - (n.t - t) / travel * 340; if (y < 10 || y > 470) continue;
      ctx.globalAlpha = n.hit === -1 ? 0.25 : 1; ctx.fillStyle = COLORS[n.lane]; ctx.beginPath(); ctx.roundRect(LX(n.lane) - 30, y - 11, 60, 22, 11); ctx.fill(); ctx.globalAlpha = 1;
    }
    const now = performance.now();
    for (const f of flashes) { const a = 1 - (now - f.at) / 600; if (a <= 0) continue; ctx.globalAlpha = a; ctx.fillStyle = f.c; ctx.font = '700 22px "Source Serif 4", Georgia, serif'; ctx.fillText(f.txt, LX(f.lane), HIT - 30 - (1 - a) * 20); ctx.globalAlpha = 1; }
    while (flashes.length && now - flashes[0].at > 600) flashes.shift();
    // score and multiplier, top-left of the slide
    ctx.textAlign = 'left'; ctx.fillStyle = '#f6f3ea'; ctx.font = '700 26px "Source Serif 4", Georgia, serif'; ctx.fillText(points.toLocaleString(), 24, 44);
    if (mult() > 1) { ctx.fillStyle = '#c9a23a'; ctx.font = `800 ${Math.round(30 + pulse * 6)}px "Source Serif 4", Georgia, serif`; ctx.fillText('×' + mult(), 24, 84); }
    fx.draw(ctx, dt);
    // panel interest bar
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(760, 428, 190, 10); ctx.fillStyle = panel > 0.7 ? '#5cc995' : panel > 0.35 ? '#c9a23a' : '#ef7d72'; ctx.fillRect(760, 428, 190 * panel, 10);
    $('#pStreak').textContent = `Streak ${streak}`; $('#pPanel').textContent = `Panel interest ${Math.round(panel * 100)}%`;
    const left = notes.filter(n => !n.hit).length; $('#pLeft').textContent = `${left} beats left`;
    if (!over && left === 0 && t > notes[notes.length - 1].t + 0.4) { finish(); return; }
    raf = requestAnimationFrame(draw);
  }
  raf = requestAnimationFrame(draw);
  cv.tabIndex = 0; setTimeout(() => cv.focus(), 0);
  return () => { over = true; cancelAnimationFrame(raf); removeEventListener('keydown', onKey); };
}

// ---------- desk card list ----------
export function minigameCards() {
  const buffs = A.activeBuffs();
  return `<section class="mgcards">${Object.values(MINIGAMES).map(d => {
    const s = A.mgState(d.id), on = buffs.find(b => b.id === d.buff.id);
    return `<article class="mgcard" data-g="${d.id}"><div class="mghero sm">${HERO[d.id]}</div><div><h3>${d.name}</h3><p class="sub">${d.where} · ${d.e} energy · ${d.h < 1 ? d.h * 60 + ' min' : d.h + ' h'}</p>${masteryBar(d.id)}<p class="sub">${esc(d.perk)}</p>${on ? `<p class="buff on">${esc(on.label)} active</p>` : ''}<button class="btn pri" data-act="mg" data-id="${d.id}">Play</button></div></article>`;
  }).join('')}</section>`;
}


// ---------- blackjack: personal money, no perks, just a table ----------
const SUITS = ['♠', '♥', '♦', '♣'], RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const BJ = { shoe: [], player: [], dealer: [], bet: 0, state: 'bet', msg: '', seenP: 0, seenD: 0, streak: 0, busy: false, net: 0 };
const cardVal = c => c.r === 'A' ? 11 : ['J', 'Q', 'K'].includes(c.r) ? 10 : +c.r;
function total(h) { let t = h.reduce((a, c) => a + cardVal(c), 0), aces = h.filter(c => c.r === 'A').length; while (t > 21 && aces--) t -= 10; return t; }
function draw() { if (BJ.shoe.length < 15) { BJ.shoe = []; for (let d = 0; d < 6; d++) for (const s of SUITS) for (const r of RANKS) BJ.shoe.push({ s, r }); for (let i = BJ.shoe.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [BJ.shoe[i], BJ.shoe[j]] = [BJ.shoe[j], BJ.shoe[i]]; } } return BJ.shoe.pop(); }
const cardHTML = (c, hide, i, fresh = true, flip = false) => hide ? `<div class="pcard back ${fresh ? '' : 'old'}" style="--i:${i}"></div>` : `<div class="pcard ${'♥♦'.includes(c.s) ? 'red' : ''} ${fresh ? '' : 'old'} ${flip ? 'flip' : ''}" style="--i:${i}"><b>${c.r}</b><span>${c.s}</span><em>${c.r}</em></div>`;
function bjRender() {
  const bank = A.personal(), hideHole = BJ.state === 'play';
  const flipHole = !hideHole && BJ.hidWas; BJ.hidWas = hideHole && BJ.dealer.length > 1;
  const seenD = BJ.seenD, seenP = BJ.seenP; BJ.seenD = BJ.dealer.length; BJ.seenP = BJ.player.length;
  const dTot = hideHole ? cardVal(BJ.dealer[0] || { r: '2' }) : total(BJ.dealer), pTot = total(BJ.player);
  const bets = [100, 500, 2500, 10000].filter(b => b <= bank);
  $('#mgBody').innerHTML = `<div class="bj">
    <div class="felt">
      <div class="bjrow"><span class="bjlab">Dealer${BJ.dealer.length ? ` · ${dTot}${hideHole ? '+' : ''}` : ''}</span><div class="hand">${BJ.dealer.map((c, i) => cardHTML(c, hideHole && i === 1, i - seenD, i >= seenD, flipHole && i === 1)).join('')}</div></div>
      ${BJ.net ? `<div class="bjchips ${BJ.net > 0 ? 'in' : 'out'}" aria-hidden="true">${'<i></i>'.repeat(Math.min(8, 2 + Math.round(Math.log10(Math.abs(BJ.net)))))}</div>` : ''}
      <div class="bjmsg ${BJ.msg.startsWith('You win') || BJ.msg.startsWith('Blackjack') ? 'win' : BJ.msg.startsWith('Dealer wins') || BJ.msg.startsWith('Bust') ? 'lose' : ''}">${esc(BJ.msg || 'Blackjack pays 3 to 2. Dealer stands on 17.')}</div>
      <div class="bjrow"><span class="bjlab">You${BJ.player.length ? ` · ${pTot}` : ''}${BJ.bet ? ` · bet ${A.money(BJ.bet)}` : ''}</span><div class="hand">${BJ.player.map((c, i) => cardHTML(c, false, i - seenP, i >= seenP)).join('')}</div></div>
    </div>
    <div class="bjside"><p class="bjbank">Personal account<strong>${A.money(bank)}</strong></p>
      ${BJ.streak >= 2 ? `<p class="bjhot">${BJ.streak} wins in a row${BJ.streak >= 4 ? '. The pit boss is watching.' : '.'}</p>` : BJ.streak <= -3 ? `<p class="sub">${-BJ.streak} losses in a row. Maybe call it a night.</p>` : ''}
      <p class="sub">Tonight: <b class="${(G.S.casinoTonight || 0) >= 0 ? 'pos' : 'neg'}">${(G.S.casinoTonight || 0) >= 0 ? '+' : ''}${A.money(G.S.casinoTonight || 0)}</b></p>
      ${BJ.busy ? '<p class="sub">Dealer is drawing…</p>' : BJ.state === 'play' ? `<div class="bjact"><button class="btn gold big" data-bj="hit">Hit</button><button class="btn big" data-bj="stand">Stand</button>${BJ.player.length === 2 && bank >= BJ.bet ? '<button class="btn big" data-bj="double">Double</button>' : ''}</div>`
        : bets.length ? `<p class="sub">Place a bet</p><div class="bjact">${bets.map(b => `<button class="btn ${b >= 2500 ? 'gold' : 'pri'}" data-bj="bet" data-v="${b}">${A.money(b)}</button>`).join('')}</div>`
        : '<p class="warn">Your personal account is empty. Pay yourself from the Founder screen if you want to keep playing.</p>'}
      <button class="btn ghost" data-bj="leave">Cash out and leave</button></div></div>`;
  $('#mgBody').onclick = e => { const b = e.target.closest('[data-bj]'); if (b) bjAct(b.dataset.bj, +b.dataset.v); };
}
function bjSettle(mult, msg) {
  const net = BJ.bet * mult; A.casinoSettle(net); G.S.casinoTonight = (G.S.casinoTonight || 0) + net; BJ.msg = msg; BJ.state = 'bet'; BJ.net = net;
  if (net > 0) { BJ.streak = Math.max(0, BJ.streak) + 1; sfx(mult >= 1.5 ? 'win' : 'cash'); } else if (net < 0) { BJ.streak = Math.min(0, BJ.streak) - 1; sfx('bad'); }
}
// the dealer flips the hole card, then draws one card at a time so you can sweat each one
function dealerPlay() {
  BJ.state = 'reveal'; BJ.busy = true; BJ.net = 0; bjRender(); mgTick(false);
  const stepD = () => {
    if (MG.open === false || cur !== 'blackjack') return;
    if (total(BJ.dealer) < 17) { BJ.dealer.push(draw()); mgTick(false); bjRender(); setTimeout(stepD, 650); return; }
    BJ.busy = false; const d = total(BJ.dealer), p = total(BJ.player);
    if (d > 21 || p > d) bjSettle(1, `You win ${A.money(BJ.bet)}. Dealer ${d > 21 ? 'busts' : 'has ' + d}.`); else if (p === d) bjSettle(0, `Push at ${p}. Your bet comes back.`); else bjSettle(-1, `Dealer wins with ${d}.`);
    bjRender();
  };
  setTimeout(stepD, 700);
}
function bjAct(a, v) {
  if (a === 'leave') { closeMinigame(); return; }
  if (BJ.busy) return;
  if (a === 'bet') { BJ.seenP = BJ.seenD = 0; BJ.net = 0; mgTick(false); }
  if (a === 'hit' || a === 'double') mgTick(false);
  if (a === 'bet') { if (v > A.personal()) return; BJ.bet = v; BJ.player = [draw(), draw()]; BJ.dealer = [draw(), draw()]; BJ.msg = ''; BJ.state = 'play';
    const pb = total(BJ.player) === 21, db = total(BJ.dealer) === 21;
    if (pb || db) { BJ.state = 'done'; if (pb && db) bjSettle(0, 'Both blackjack. Push.'); else if (pb) bjSettle(1.5, `Blackjack! You win ${A.money(BJ.bet * 1.5)}.`); else bjSettle(-1, 'Dealer wins with blackjack.'); } }
  if (a === 'hit') { BJ.player.push(draw()); if (total(BJ.player) > 21) bjSettle(-1, `Bust at ${total(BJ.player)}.`); else if (total(BJ.player) === 21) { dealerPlay(); return; } }
  if (a === 'stand') { dealerPlay(); return; }
  if (a === 'double') { BJ.bet *= 2; BJ.player.push(draw()); if (total(BJ.player) > 21) bjSettle(-1, `Bust at ${total(BJ.player)}.`); else { dealerPlay(); return; } }
  bjRender();
}
function openBlackjack() {
  cur = 'blackjack'; MG.open = true; const el = root(); el.hidden = false; el.dataset.game = 'blackjack';
  $('#mgTitle').textContent = 'Blackjack'; $('#mgSub').textContent = 'The Golden Mirage · your personal money only';
  if (G.S.casinoDay !== G.S.day) { G.S.casinoDay = G.S.day; G.S.casinoTonight = 0; }
  BJ.player = []; BJ.dealer = []; BJ.bet = 0; BJ.state = 'bet'; BJ.msg = ''; BJ.busy = false; BJ.net = 0; BJ.streak = 0; BJ.seenP = BJ.seenD = 0; bjRender();
}

// ---------- Proposal pages: type one page of a proposal ----------
// Not a replayable minigame: it is how you write a proposal page yourself. Accuracy sets the page's quality,
// speed adds a little. The sim action is writeProp with "id|accuracy|wpm"; a bare id is the quick draft.
const PAGE_LINES = [
  'We understand the mission, the users and the deadline. This section restates the requirement in our own words and shows where the risk sits.',
  'Our approach breaks the work into clear tasks, names an owner for each one, and reports progress to the program office every week.',
  'One program manager is accountable for cost, schedule and staffing. Problems reach the customer within one business day, with a fix attached.',
  'The staffing plan maps every labor category to a named person or an open requisition, with a bench behind them to cover turnover.',
  'We have done this work before. The references below are the same size, for a similar customer, and each one finished on time.',
  'Our price reflects real salaries, an honest wrap rate and a fee we can live with for the full period of performance.',
];
export function openPageTyping(pid) {
  const p = G.S.props.find(x => x.id === pid); if (!p) return;
  const why = A.pageBlock(p); if (why) { A.toast(why, 'bad'); return; }
  cur = 'page'; MG.open = true; const el = root(); el.hidden = false; el.dataset.game = 'page';
  const n = A.pageCount(p), i = A.pagesDone(p) + 1, c = A.pageCost(p);
  $('#mgTitle').textContent = `Page ${i} of ${n}`;
  $('#mgSub').textContent = `${p.opp.title} · ${c.e} energy · ${c.h} h of game time`;
  const pool = [...PAGE_LINES, ...PASSAGES]; let h = 7; for (const ch of p.id + i) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const text = pool[h % pool.length];
  const body = $('#mgBody');
  body.innerHTML = `<div class="spr pgt">
    <p class="sub pgt-how">Type the page. Typos turn red: fix them with Backspace and keep going. Fewer mistakes make a better page; speed adds a little. The game clock waits while you type.</p>
    <div class="pgt-stats"><span>Accuracy <b id="pgAcc">100%</b></span><span>Speed <b id="pgWpm">0</b> words a minute</span><span>Page quality <b id="pgQ">–</b></span><span>Time left <b id="pgT">90</b>s</span></div>
    <p class="sptext" id="sprText" aria-live="off"></p>
    <input id="sprIn" class="spin" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Type the page here">
    <div class="row pgt-row"><button class="btn" id="pgQuick">Draft this page quickly instead</button><span class="sub">Quick draft: quality ${Math.round(A.pageQuality(p).raw())}, no typing.</span></div>
  </div>`;
  let pos = 0, wrong = '', keys = 0, errs = 0, t0 = 0, raf = 0, over = false;
  const inp = $('#sprIn'), textEl = $('#sprText'), LIMIT = 90;
  const render = () => { const rest = text.slice(pos + wrong.length); textEl.innerHTML = `<span class="ok">${esc(text.slice(0, pos))}</span><span class="bad">${esc(text.slice(pos, pos + wrong.length))}</span><span class="cur">${esc(rest[0] || '')}</span>${esc(rest.slice(1))}`; };
  const acc = () => keys ? (keys - errs) / keys : 1;
  const wpm = () => { const m = (performance.now() - t0) / 60000; return t0 && m > 0.02 ? (pos / 5) / m : 0; };
  const stats = () => { $('#pgAcc').textContent = Math.round(acc() * 100) + '%'; $('#pgWpm').textContent = String(Math.round(wpm())); $('#pgQ').textContent = keys ? String(Math.round(A.pageQuality(p, acc(), wpm()).raw())) : '–'; };
  render(); textEl.onclick = () => inp.focus(); inp.focus();
  const stop = () => { over = true; cancelAnimationFrame(raf); };
  stopFn = stop;
  function tick() {
    if (over) return;
    const left = LIMIT - (performance.now() - t0) / 1000; $('#pgT').textContent = String(Math.max(0, Math.ceil(left)));
    stats(); if (left <= 0) { finish(); return; }
    raf = requestAnimationFrame(tick);
  }
  function finish() {
    if (over) return; stop(); stopFn = null;
    // an unfinished page counts the missing part as mistakes
    const done = pos / text.length, a = acc() * (0.5 + 0.5 * done), w = wpm();
    const err = A.doAction('writeProp', `${p.id}|${a.toFixed(3)}|${Math.round(w)}`);
    UI.afterAction && UI.afterAction();
    if (err) { closeMinigame(); return; }
    pageResult(p, done < 1 ? 'Time ran out before the page was finished, so the rest reads rough.' : '');
  }
  inp.addEventListener('keydown', e => {
    if (over) { e.preventDefault(); return; }
    if (e.key === 'Backspace') { e.preventDefault(); if (wrong) wrong = wrong.slice(0, -1); render(); return; }
    if (e.key.length !== 1) return;
    e.preventDefault(); keys++;
    if (!t0) { t0 = performance.now(); raf = requestAnimationFrame(tick); }
    if (!wrong && e.key === text[pos]) { pos++; mgTick(false); if (pos >= text.length) { render(); stats(); finish(); return; } }
    else { errs++; mgTick(true); if (wrong.length < 8) wrong += text[pos + wrong.length] || ' '; }
    render(); stats();
  });
  inp.addEventListener('input', () => { inp.value = ''; });
  $('#pgQuick').onclick = () => { stop(); stopFn = null; const err = A.doAction('writeProp', p.id); UI.afterAction && UI.afterAction(); if (err) { closeMinigame(); return; } pageResult(p, ''); };
}
function pageResult(p, note) {
  const pg = A.pagesOf(p), g = pg[pg.length - 1], n = A.pageCount(p), left = n - pg.length, S = G.S;
  sfx(g.q >= 60 ? 'win' : 'good');
  $('#mgTitle').textContent = `Page ${pg.length} of ${n} written`;
  $('#mgBody').innerHTML = `<div class="mgres">
    <div class="ring" style="--p:${g.q}"><strong>${g.q}</strong><span>page quality</span></div>
    <div class="mgtext">
      <h3>${g.k === 'quick' ? 'Drafted quickly.' : g.acc >= 98 ? 'Clean page.' : g.acc >= 94 ? 'Solid page.' : g.acc >= 88 ? 'A few typos made it in.' : 'Rough page.'}</h3>
      <ul class="mglines">${g.k === 'quick' ? '<li>No typing, no proofreading. Typing the page yourself can score up to 13 points higher.</li>' : `<li>${g.acc}% accuracy${g.wpm ? ` at ${g.wpm} words a minute` : ''}.</li>`}${note ? `<li>${esc(note)}</li>` : ''}<li>The proposal is at quality ${p.quality} with ${pg.length} of ${n} pages written.</li><li>${left ? `${left} page${left === 1 ? '' : 's'} to go.` : 'Every page is written. Submit it from Documents.'}${S.busy ? ` You are writing until ${esc(A.clockLabel(S.busy.until))}.` : ''}</li></ul>
      <p class="sub">An editor on the proposal's crew cleans up pages you wrote, one a day.</p>
      <div class="row"><button class="btn gold" id="mgDone">Done</button></div>
    </div></div>`;
  $('#mgDone').onclick = closeMinigame; $('#mgDone').focus();
}
