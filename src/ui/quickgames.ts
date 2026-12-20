// Fifteen-second skill games in front of the everyday grind. Skill, not trivia: reflexes, timing and sorting.
//  radar    Scan SAM: listings stream past; grab the ones that fit you, leave the rest.
//  intel    Research and agency visits: documents flash in office windows; grab them before they're gone.
//  room     Customer meetings and networking: land your line when the room is with you.
//  onboard  New hire day one: laptop, badge, training. Route each item to the right desk, fast.
// The score becomes a 0.7x to 1.5x multiplier on the action. Skip gives 0.9x, so the grind stays quick.
import * as A from '../api';
import { UI as UI0 } from './hooks';
import { sfx, mgNote, mgTick, mgThud } from './audio';
import { confetti } from './minigames';
const esc = (t: unknown) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c]);
const UI = UI0 as any;

type Game = { id: string; name: string; verb: string; how: string; run: (host: HTMLElement, done: (score: number) => void) => () => void };
const OFF_KEY = 'govcon-qg';
export const qgOff = () => localStorage.getItem(OFF_KEY) === 'off';
(globalThis as any).__qgSkipping = qgOff;
export function setQgOff(off: boolean) { localStorage.setItem(OFF_KEY, off ? 'off' : 'on'); }
const best = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem('govcon-qg-best') || '{}'); } catch { return {}; } };
const saveBest = (id: string, v: number) => { const b = best(); if (v > (b[id] || 0)) { b[id] = v; localStorage.setItem('govcon-qg-best', JSON.stringify(b)); return true; } return false; };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

// ---------- radar: Scan SAM ----------
const AGENCY_TAGS = ['DHS', 'VA', 'Army', 'Navy', 'GSA', 'NASA', 'HHS', 'IRS', 'DOJ', 'FAA'];
const radar: Game = { id: 'radar', name: 'SAM radar', verb: 'Scan SAM', how: 'Listings stream across. Click the gold ones that fit your company. Gray ones are a waste of time: clicking them costs points.', run(host, done) {
  host.innerHTML = `<div class="qg-lanes">${[0, 1, 2, 3].map(i => `<div class="qg-lane" data-l="${i}"></div>`).join('')}</div>`;
  let hit = 0, wrong = 0, golds = 0, t0 = performance.now(), last = 0, alive = true; const lanes = Array.from(host.querySelectorAll('.qg-lane')) as HTMLElement[];
  const spawn = () => {
    const el = document.createElement('button'), good = Math.random() < 0.42; if (good) golds++;
    el.className = (good ? 'gold' : 'junk'); el.innerHTML = `<b>${pick(AGENCY_TAGS)}</b><span>${good ? pick(['Fits your set-aside', 'Your NAICS', 'Small business', 'Your sweet spot']) : pick(['Construction', 'Janitorial', 'Wrong NAICS', 'Full and open, $900M', 'Overseas only'])}</span>`;
    const lane = pick(lanes), dur = Math.max(1700, 3200 - (performance.now() - t0) / 6);
    el.style.animationDuration = dur + 'ms'; lane.appendChild(el);
    el.onclick = () => { if (el.dataset.x) return; el.dataset.x = '1'; if (good) { hit++; mgNote(hit % 4, true, hit); el.classList.add('got'); } else { wrong++; mgThud(); el.classList.add('bad'); } setTimeout(() => el.remove(), 180); };
    el.addEventListener('animationend', () => el.remove());
  };
  const loop = (ts: number) => { if (!alive) return; const t = ts - t0; if (t - last > Math.max(380, 760 - t / 30)) { last = t; spawn(); } if (t < 14000) requestAnimationFrame(loop); else { alive = false; setTimeout(() => done(Math.max(0, Math.min(1, hit / Math.max(1, golds) - wrong * 0.08))), 300); } };
  requestAnimationFrame(loop); return () => { alive = false; };
} };

// ---------- intel: research and visits ----------
const intel: Game = { id: 'intel', name: 'Intel grab', verb: 'Research', how: 'Budget docs and org charts flash up in the office windows. Grab them before they vanish. Red "do not distribute" folders cost you.', run(host, done) {
  host.innerHTML = `<div class="qg-grid">${Array.from({ length: 12 }, (_, i) => `<button class="qg-win" data-i="${i}" aria-label="Window ${i + 1}"></button>`).join('')}</div>`;
  const wins = Array.from(host.querySelectorAll('.qg-win')) as HTMLElement[];
  let hit = 0, wrong = 0, shown = 0, alive = true; const t0 = performance.now();
  for (const w of wins) w.onclick = () => { const k = w.dataset.k; if (!k) return; w.dataset.k = ''; w.className = 'qg-win'; if (k === 'g') { hit++; mgNote(hit % 4, true, hit); w.classList.add('got'); } else { wrong++; mgThud(); w.classList.add('bad'); } setTimeout(() => w.classList.remove('got', 'bad'), 200); };
  const pop = () => {
    if (!alive) return; const el = (performance.now() - t0) / 1000;
    const free = wins.filter(w => !w.dataset.k); if (free.length) {
      const w = pick(free), good = Math.random() < 0.78; if (good) shown++;
      w.dataset.k = good ? 'g' : 'r'; w.className = 'qg-win on ' + (good ? 'doc' : 'red'); w.textContent = good ? pick(['Budget', 'Org chart', 'Forecast', 'J-book', 'Wish list']) : 'Do not distribute';
      const life = Math.max(520, 1150 - el * 45); setTimeout(() => { if (w.dataset.k) { w.dataset.k = ''; w.className = 'qg-win'; w.textContent = ''; } }, life);
    }
    if (el < 14) setTimeout(pop, Math.max(260, 620 - el * 28)); else { alive = false; setTimeout(() => done(Math.max(0, Math.min(1, hit / Math.max(1, shown) - wrong * 0.1))), 600); }
  };
  pop(); return () => { alive = false; };
} };

// ---------- room: meetings and networking ----------
const LINES = ['Ask about their mission', 'Mention their last win', 'Land your one-liner', 'Name a real result', 'Ask what keeps them up at night', 'Offer a next step'];
const room: Game = { id: 'room', name: 'Read the room', verb: 'Meeting', how: 'The marker swings across the room\'s mood. Click (or press Space) when it is in the green. The window gets smaller and the room gets busier each round.', run(host, done) {
  host.innerHTML = `<p class="qg-line"></p><div class="qg-meter"><i class="qg-zone"></i><i class="qg-mark"></i></div><div class="qg-pips">${Array.from({ length: 6 }, () => '<i></i>').join('')}</div><p class="qg-hint">Click or press Space</p>`;
  const mark = host.querySelector('.qg-mark') as HTMLElement, zone = host.querySelector('.qg-zone') as HTMLElement, line = host.querySelector('.qg-line') as HTMLElement, pips = Array.from(host.querySelectorAll('.qg-pips i')) as HTMLElement[];
  let round = 0, total = 0, x = 0, dir = 1, z = 0, w = 0, alive = true, lastT = performance.now(), lock = false;
  const setup = () => { w = Math.max(0.08, 0.26 - round * 0.035); z = rnd(0.05, 0.95 - w); zone.style.left = z * 100 + '%'; zone.style.width = w * 100 + '%'; line.textContent = LINES[round % LINES.length]; };
  const press = () => {
    if (!alive || lock) return; lock = true;
    const c = z + w / 2, acc = x >= z && x <= z + w ? 1 - Math.abs(x - c) / (w / 2) * 0.5 : 0;
    total += acc; pips[round].className = acc >= 0.85 ? 'perfect' : acc > 0 ? 'ok' : 'miss';
    if (acc > 0) mgNote(round % 4, acc >= 0.85, round); else mgThud();
    round++; if (round >= 6) { alive = false; setTimeout(() => done(total / 6), 450); return; }
    setTimeout(() => { setup(); lock = false; }, 280);
  };
  const key = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); press(); } };
  host.onclick = press; window.addEventListener('keydown', key);
  const loop = (ts: number) => { if (!alive) return; const dt = Math.min(0.05, (ts - lastT) / 1000); lastT = ts; if (!lock) { x += dir * dt * (0.75 + round * 0.22); if (x > 1) { x = 1; dir = -1; } if (x < 0) { x = 0; dir = 1; } mark.style.left = x * 100 + '%'; } requestAnimationFrame(loop); };
  setup(); requestAnimationFrame(loop);
  return () => { alive = false; window.removeEventListener('keydown', key); };
} };

// ---------- onboard: new hire day one ----------
const BINS = [{ k: 'laptop', t: 'Laptop', c: '#3d7bff' }, { k: 'badge', t: 'Badge', c: '#e2b547' }, { k: 'train', t: 'Training', c: '#2fb36b' }];
const onboard: Game = { id: 'onboard', name: 'Badge rush', verb: 'Onboarding', how: 'Day one for your new hire. Each item slides in: send it to the right desk with 1, 2 or 3 (or click the desk). Faster is better; wrong desks cost time.', run(host, done) {
  host.innerHTML = `<div class="qg-belt"><div class="qg-item"></div><div class="qg-timer"><i></i></div></div><div class="qg-bins">${BINS.map((b, i) => `<button class="qg-bin" data-b="${b.k}" style="--c:${b.c}"><kbd>${i + 1}</kbd>${b.t}</button>`).join('')}</div>`;
  const item = host.querySelector('.qg-item') as HTMLElement, bar = host.querySelector('.qg-timer i') as HTMLElement;
  let n = 0, score = 0, cur = BINS[0], born = 0, alive = true; const N = 12;
  const next = () => { cur = pick(BINS); born = performance.now(); item.textContent = cur.t; item.style.setProperty('--c', cur.c); item.classList.remove('in'); void item.offsetWidth; item.classList.add('in'); };
  const answer = (k: string) => {
    if (!alive) return;
    if (k !== cur.k) { mgThud(); item.classList.add('shake'); setTimeout(() => item.classList.remove('shake'), 200); score -= 0.25; return; }
    const t = (performance.now() - born) / 1000; score += Math.max(0.2, 1 - Math.max(0, t - 0.45) * 0.6); mgTick(false); n++;
    if (n >= N) { alive = false; setTimeout(() => done(Math.max(0, Math.min(1, score / N))), 250); return; }
    next();
  };
  host.querySelectorAll('.qg-bin').forEach(b => (b as HTMLElement).onclick = () => answer((b as HTMLElement).dataset.b!));
  const key = (e: KeyboardEvent) => { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (i >= 0) { e.preventDefault(); answer(BINS[i].k); } };
  window.addEventListener('keydown', key);
  const t0 = performance.now(); const loop = () => { if (!alive) return; const left = Math.max(0, 1 - (performance.now() - t0) / 20000); bar.style.width = left * 100 + '%'; if (left <= 0) { alive = false; done(Math.max(0, Math.min(1, score / N))); return; } requestAnimationFrame(loop); };
  next(); loop();
  return () => { alive = false; window.removeEventListener('keydown', key); };
} };


// ---------- redpen: color team reviews ----------
const WEAK = ['synergy', 'best-in-class', 'world-class', 'we believe', 'leverage', 'robust', 'teh', 'recieve', 'TBD', 'insert name', 'cutting-edge', 'paradigm'];
const SENTS = ['Our team stands up the help desk in 30 days with no gap in service.', 'Every ticket is measured against the SLA and reported to the COR weekly.', 'Our program manager has run three programs of this size for the Navy.', 'Cleared engineers are on staff today and can start on award.', 'We cut median resolution time by 41 percent on our VA contract.', 'The transition plan keeps the incumbent staff who want to stay.', 'Risks are tracked in a shared register the government can see.', 'Our cloud migration moved 212 applications without a single outage.', 'Key personnel have signed letters of commitment.', 'Monthly reviews tie every dollar to a mission outcome.'];
const redpen: Game = { id: 'redpen', name: 'Red pen', verb: 'Reviews, RFIs and RFP questions', how: 'Proposal pages scroll past. Weak phrases light up red: click them before they scroll off, and the evaluators never see them. Clicking clean text costs you.', run(host, done) {
  host.innerHTML = `<div class="qg-page"><div class="qg-scroll"></div></div>`;
  const sc = host.querySelector('.qg-scroll') as HTMLElement; let y = 0, bad = 0, fixed = 0, wrong = 0, alive = true, last = performance.now(); const t0 = last;
  const addLine = () => {
    const p = document.createElement('p'), words = pick(SENTS).split(' '), parts: string[] = []; const nb = Math.random() < 0.75 ? 1 + (Math.random() < 0.3 ? 1 : 0) : 0;
    const slots = new Set<number>(); while (slots.size < nb) slots.add(1 + Math.floor(Math.random() * (words.length - 1)));
    for (let i = 0; i < words.length; i++) { if (slots.has(i)) parts.push(`<span class="w">${pick(WEAK)}</span>`); parts.push(`<span>${words[i]}</span>`); }
    bad += nb; p.innerHTML = parts.join(' '); sc.appendChild(p);
  };
  sc.onclick = ev => { const t = ev.target as HTMLElement; if (t.tagName !== 'SPAN' || t.dataset.x) return; t.dataset.x = '1'; if (t.classList.contains('w')) { fixed++; t.classList.add('fixed'); mgNote(fixed % 4, true, fixed); } else { wrong++; t.classList.add('oops'); mgThud(); } };
  for (let i = 0; i < 6; i++) addLine();
  const loop = (ts: number) => {
    if (!alive) return; const dt = Math.min(0.05, (ts - last) / 1000); last = ts; const el = (ts - t0) / 1000;
    y += dt * (34 + el * 3.2); sc.style.transform = `translateY(${-y}px)`;
    const first = sc.firstElementChild as HTMLElement | null; if (first && first.offsetTop + first.offsetHeight < y) { y -= first.offsetHeight + 10; first.remove(); sc.style.transform = `translateY(${-y}px)`; addLine(); }
    if (el < 15) requestAnimationFrame(loop); else { alive = false; done(Math.max(0, Math.min(1, fixed / Math.max(1, bad - 4) - wrong * 0.08))); }
  };
  requestAnimationFrame(loop); return () => { alive = false; };
} };

// ---------- steady: candidate interviews ----------
const steady: Game = { id: 'steady', name: 'Keep it flowing', verb: 'Interviews, one-on-ones and negotiations', how: 'The other person\'s comfort drifts up and down. Hold Space (or hold the mouse) to lift your rapport bar and let go to ease off. Keep it over the green band. The longer you hold it, the more they open up.', run(host, done) {
  host.innerHTML = `<div class="qg-steady"><div class="qg-track"><i class="qg-band"></i><i class="qg-me"></i></div><div class="qg-side"><p class="qg-cand">${pick(['Priya, senior cyber analyst', 'Marcus, cloud architect', 'Dana, proposal manager', 'Luis, program manager', 'Kim, data scientist'])}</p><p class="qg-sub2">Rapport</p><div class="qg-fill"><i></i></div></div></div><p class="qg-hint">Hold Space or the mouse button</p>`;
  const band = host.querySelector('.qg-band') as HTMLElement, me = host.querySelector('.qg-me') as HTMLElement, fill = host.querySelector('.qg-fill i') as HTMLElement;
  let pos = 0.3, vel = 0, bp = 0.5, bv = 0, held = false, inT = 0, alive = true, last = performance.now(); const t0 = last, BH = 0.24, MH = 0.12;
  const dn = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); held = true; } }, up = (e: KeyboardEvent) => { if (e.code === 'Space') held = false; };
  window.addEventListener('keydown', dn); window.addEventListener('keyup', up);
  host.onmousedown = () => { held = true; }; host.onmouseup = host.onmouseleave = () => { held = false; };
  const loop = (ts: number) => {
    if (!alive) return; const dt = Math.min(0.05, (ts - last) / 1000); last = ts; const el = (ts - t0) / 1000;
    vel += (held ? 2.4 : -2.0) * dt; vel *= 0.94; pos = Math.max(0, Math.min(1 - MH, pos + vel * dt));
    if (pos === 0 || pos === 1 - MH) vel *= -0.3;
    if (Math.random() < dt * (0.9 + el * 0.08)) bv = rnd(-0.55, 0.55) * (1 + el * 0.05);
    bp = Math.max(0, Math.min(1 - BH, bp + bv * dt));
    const over = pos + MH > bp && pos < bp + BH; if (over) inT += dt;
    band.style.bottom = bp * 100 + '%'; band.style.height = BH * 100 + '%'; me.style.bottom = pos * 100 + '%'; me.style.height = MH * 100 + '%';
    me.classList.toggle('in', over); fill.style.width = Math.min(100, inT / 12 * 100) + '%';
    if (el < 14) requestAnimationFrame(loop); else { alive = false; done(Math.max(0, Math.min(1, inT / 12))); }
  };
  requestAnimationFrame(loop);
  return () => { alive = false; window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up); };
} };

// ---------- triage: working a contract seat yourself ----------
const TICKETS = ['VPN down for the regional office', 'Password reset for the deputy', 'Printer jam on 3', 'Patch Tuesday rollout', 'Database at 92% disk', 'New hire needs an account', 'Dashboard shows wrong totals', 'Phishing report from finance', 'Certificate expires tonight', 'Badge reader offline', 'Slow wifi in the SCIF hallway', 'Report the COR asked for'];
const PR = [{ p: 1, t: 'P1', c: '#d9473a', life: 4.5 }, { p: 2, t: 'P2', c: '#e2b547', life: 7 }, { p: 3, t: 'P3', c: '#6b7a96', life: 11 }];
const triage: Game = { id: 'triage', name: 'Ticket triage', verb: 'Delivery', how: 'Tickets pile into the queue. Close them by clicking, most urgent first: a P1 that times out breaches the SLA. Closing a P3 while a P1 waits costs you.', run(host, done) {
  host.innerHTML = `<div class="qg-q"></div><div class="qg-sla"><span>Closed <b class="c">0</b></span><span>SLA breaches <b class="x">0</b></span></div>`;
  const q = host.querySelector('.qg-q') as HTMLElement, cEl = host.querySelector('.c') as HTMLElement, xEl = host.querySelector('.x') as HTMLElement;
  type T = { el: HTMLElement; p: number; born: number; life: number };
  let list: T[] = [], closed = 0, pts = 0, breach = 0, wrong = 0, alive = true, last = 0; const t0 = performance.now();
  const add = () => {
    if (list.length >= 7) return; const r = Math.random(), pr = r < 0.28 ? PR[0] : r < 0.62 ? PR[1] : PR[2];
    const el = document.createElement('button'); el.className = 'qg-tk'; el.style.setProperty('--c', pr.c);
    el.innerHTML = `<b>${pr.t}</b><span>${pick(TICKETS)}</span><i></i>`; q.appendChild(el);
    const t: T = { el, p: pr.p, born: performance.now(), life: pr.life * 1000 }; list.push(t);
    el.onclick = () => {
      if (!alive || !list.includes(t)) return; const top = Math.min(...list.map(x => x.p));
      if (t.p > top) { wrong++; mgThud(); el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 200); return; }
      list = list.filter(x => x !== t); closed++; pts += t.p === 1 ? 1.5 : t.p === 2 ? 1 : 0.6; cEl.textContent = String(closed); mgNote(closed % 4, t.p === 1, closed);
      el.classList.add('done'); setTimeout(() => el.remove(), 160);
    };
  };
  const loop = (ts: number) => {
    if (!alive) return; const el = (ts - t0) / 1000;
    if (ts - last > Math.max(520, 1100 - el * 40)) { last = ts; add(); }
    for (const t of list.slice()) { const k = (ts - t.born) / t.life; (t.el.querySelector('i') as HTMLElement).style.width = Math.max(0, 100 - k * 100) + '%';
      if (k >= 1) { list = list.filter(x => x !== t); if (t.p === 1) { breach++; xEl.textContent = String(breach); mgThud(); } t.el.classList.add('gone'); setTimeout(() => t.el.remove(), 200); } }
    if (el < 15) requestAnimationFrame(loop); else { alive = false; done(Math.max(0, Math.min(1, pts / 14 - breach * 0.12 - wrong * 0.05))); }
  };
  add(); requestAnimationFrame(loop); return () => { alive = false; };
} };

const VENDORS = ['Office rent', 'Payroll run', 'AWS bill', 'Coffee service', 'Laptop order', 'Legal retainer', 'Insurance', 'Travel to Huntsville', 'Recruiter fee', 'Software seats', 'Printer lease', 'Team lunch'];
const ledger: Game = { id: 'ledger', name: 'Balance the books', verb: 'Finance', how: 'Each bank line matches two receipts. Click the pair that adds up to it before the next line posts. A wrong pick costs a second.', run(host, done) {
  host.innerHTML = `<div class="qg-lg"><div class="qg-lgt">Bank line <b></b></div><div class="qg-lgc"></div><div class="qg-sla"><span>Matched <b class="c">0</b></span><span>Misses <b class="x">0</b></span></div></div>`;
  const tEl = host.querySelector('.qg-lgt b') as HTMLElement, cards = host.querySelector('.qg-lgc') as HTMLElement, cEl = host.querySelector('.c') as HTMLElement, xEl = host.querySelector('.x') as HTMLElement;
  let ok = 0, miss = 0, alive = true, sel: HTMLElement | null = null, pen = 0; const t0 = performance.now();
  const money = (n: number) => '$' + n.toLocaleString('en-US');
  const round = () => {
    const a = 120 + Math.floor(Math.random() * 60) * 25, b = 120 + Math.floor(Math.random() * 60) * 25, vals = [a, b];
    while (vals.length < 5) { const v = 120 + Math.floor(Math.random() * 60) * 25; if (!vals.includes(v) && !vals.some(x => x + v === a + b)) vals.push(v); }
    vals.sort(() => Math.random() - 0.5); tEl.textContent = money(a + b); cards.innerHTML = ''; sel = null;
    for (const v of vals) { const el = document.createElement('button'); el.className = 'qg-tk qg-rc'; el.style.setProperty('--c', '#4a8fd9'); el.innerHTML = `<b>${money(v)}</b><span>${pick(VENDORS)}</span>`; el.dataset.v = String(v); cards.appendChild(el);
      el.onclick = () => { if (!alive) return;
        if (!sel) { sel = el; el.classList.add('on'); mgTick(false); return; }
        if (sel === el) { el.classList.remove('on'); sel = null; return; }
        if (+sel.dataset.v! + v === a + b) { ok++; cEl.textContent = String(ok); mgNote(ok % 4, ok % 5 === 0, ok); round(); }
        else { miss++; pen += 1000; xEl.textContent = String(miss); mgThud(); sel.classList.remove('on'); sel = null; el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 200); }
      }; }
  };
  const loop = () => { if (!alive) return; const el = (performance.now() - t0 + pen) / 1000; if (el < 15) requestAnimationFrame(loop); else { alive = false; done(Math.max(0, Math.min(1, ok / 8 - miss * 0.04))); } };
  round(); requestAnimationFrame(loop); return () => { alive = false; };
} };

// ---------- win themes: solution workshops (memory sequence) ----------
const THEMES = ['Cost', 'Speed', 'Security', 'Agile', 'Cloud', 'Staffing', 'Quality', 'Risk', 'Data'];
const matrix: Game = { id: 'matrix', name: 'Win themes', verb: 'Solution workshops', how: 'The customer lights up their hot buttons one at a time. Click them back in the same order. Each round adds one more. A wrong click ends the round.', run(host, done) {
  host.innerHTML = `<div class="qg-mx"><p class="qg-mxs">Watch</p><div class="qg-mxg">${THEMES.map((t, i) => `<button class="qg-mxc" data-i="${i}">${t}</button>`).join('')}</div><div class="qg-sla"><span>Rounds <b class="c">0</b></span><span>Misses <b class="x">0</b></span></div></div>`;
  const cells = Array.from(host.querySelectorAll('.qg-mxc')) as HTMLElement[], st = host.querySelector('.qg-mxs') as HTMLElement, cEl = host.querySelector('.c') as HTMLElement, xEl = host.querySelector('.x') as HTMLElement;
  let seq: number[] = [], pos = 0, ok = 0, miss = 0, alive = true, input = false, len = 3; const t0 = performance.now(); const timers: any[] = [];
  const flash = (i: number, cls = 'lit', ms = 360) => { cells[i].classList.add(cls); timers.push(setTimeout(() => cells[i].classList.remove(cls), ms)); };
  const show = () => {
    input = false; st.textContent = 'Watch'; seq = []; pos = 0;
    while (seq.length < len) { const n = Math.floor(Math.random() * 9); if (n !== seq[seq.length - 1]) seq.push(n); }
    seq.forEach((n, k) => timers.push(setTimeout(() => { if (!alive) return; flash(n); mgTick(true); }, 350 + k * 430)));
    timers.push(setTimeout(() => { if (alive) { input = true; st.textContent = 'Your turn'; } }, 350 + seq.length * 430));
  };
  cells.forEach((c, i) => c.onclick = () => { if (!alive || !input) return;
    if (i === seq[pos]) { flash(i, 'hit', 200); mgNote(pos % 4, false, ok); pos++; if (pos === seq.length) { ok++; len++; cEl.textContent = String(ok); input = false; st.textContent = 'Nice'; timers.push(setTimeout(show, 450)); } }
    else { miss++; xEl.textContent = String(miss); mgThud(); flash(i, 'bad', 300); input = false; st.textContent = 'Missed it'; len = Math.max(3, len - 1); timers.push(setTimeout(show, 600)); }
  });
  const loop = () => { if (!alive) return; if (performance.now() - t0 < 15000) requestAnimationFrame(loop); else { alive = false; done(Math.max(0, Math.min(1, ok / 3 - miss * 0.06))); } };
  show(); requestAnimationFrame(loop); return () => { alive = false; timers.forEach(clearTimeout); };
} };

// ---------- badge in: agency visits ----------
const ALLOWED = ['Badge', 'Notebook', 'Pen', 'Coffee', 'Business cards', 'Laptop (cleared)', 'Folder', 'Reading glasses'];
const BANNED = ['Personal phone', 'Smartwatch', 'USB stick', 'Fitness band', 'Wireless earbuds'];
const badge: Game = { id: 'badge', name: 'Badge in', verb: 'Agency visits', how: 'Your bag rolls through security. Click every item that is not allowed in the building (phones, smartwatches, USB sticks, earbuds) before it reaches the end of the belt. Leave everything else alone.', run(host, done) {
  host.innerHTML = `<div class="qg-belt"></div><div class="qg-sla"><span>Caught <b class="c">0</b></span><span>Slipped through <b class="x">0</b></span></div>`;
  const belt = host.querySelector('.qg-belt') as HTMLElement, cEl = host.querySelector('.c') as HTMLElement, xEl = host.querySelector('.x') as HTMLElement;
  type It = { el: HTMLElement; bad: boolean; x: number; v: number; done?: boolean };
  let items: It[] = [], caught = 0, slip = 0, wrong = 0, bads = 0, alive = true, last = 0, lt = performance.now(); const t0 = lt;
  const add = (el: number) => {
    const bad = Math.random() < 0.38; if (bad) bads++;
    const b = document.createElement('button'); b.className = 'qg-bag' + (bad ? ' bad' : ''); b.textContent = bad ? pick(BANNED) : pick(ALLOWED);
    b.style.top = (8 + Math.floor(Math.random() * 3) * 46) + 'px'; belt.appendChild(b);
    const it: It = { el: b, bad, x: -140, v: 150 + el * 9 + Math.random() * 40 }; items.push(it);
    b.onclick = () => { if (!alive || it.done) return; it.done = true;
      if (it.bad) { caught++; cEl.textContent = String(caught); mgNote(caught % 4, true, caught); b.classList.add('got'); }
      else { wrong++; mgThud(); b.classList.add('oops'); }
      setTimeout(() => b.remove(), 180); };
  };
  const loop = (ts: number) => {
    if (!alive) return; const el = (ts - t0) / 1000, dt = Math.min(0.05, (ts - lt) / 1000); lt = ts;
    if (el < 14 && ts - last > Math.max(380, 820 - el * 30)) { last = ts; add(el); }
    const W = belt.clientWidth || 560;
    for (const it of items) { if (it.done) continue; it.x += it.v * dt; it.el.style.transform = `translateX(${it.x}px)`;
      if (it.x > W) { it.done = true; if (it.bad) { slip++; xEl.textContent = String(slip); mgThud(); } it.el.remove(); } }
    items = items.filter(i => !i.done);
    if (el < 15.5) requestAnimationFrame(loop); else { alive = false; done(Math.max(0, Math.min(1, caught / Math.max(1, bads) - wrong * 0.08))); }
  };
  requestAnimationFrame(loop); return () => { alive = false; };
} };

// ---------- names: networking nights ----------
const FIRST = ['Dana', 'Marcus', 'Priya', 'Tom', 'Keisha', 'Raj', 'Ellen', 'Victor', 'Grace', 'Omar', 'Lena', 'Hank', 'Mei', 'Carlos', 'Beth', 'Andre'];
const TELLS = ['Navy lanyard', 'Red tie', 'Bow tie', 'Big glasses', 'Army polo', 'NASA pin', 'Gray beard', 'Pearl necklace', 'Orange scarf', 'Cowboy boots', 'VA badge', 'Running watch', 'Denim jacket', 'Yellow lanyard'];
const HUES = ['#3d7bff', '#e2b547', '#2fb36b', '#d9534f', '#9b6bff', '#22b8c8', '#f08a3c', '#c75fa8'];
const names: Game = { id: 'names', name: 'Name game', verb: 'Networking', how: 'A few new faces say hello. Remember who is who. Then each one walks back up: pick their name before the drink in their hand runs dry. Three waves, each bigger than the last.', run(host, done) {
  host.innerHTML = `<p class="qg-line"></p><div class="qg-guests"></div><div class="qg-picks"></div><div class="qg-belt" style="height:6px;margin-top:14px"><div class="qg-timer"><i></i></div></div>`;
  const line = host.querySelector('.qg-line') as HTMLElement, gs = host.querySelector('.qg-guests') as HTMLElement, pk = host.querySelector('.qg-picks') as HTMLElement, bar = host.querySelector('.qg-timer i') as HTMLElement;
  let alive = true, score = 0, asked = 0, wave = 0, timer = 0, raf = 0; const used = new Set<string>();
  const face = (g: { c: string; t: string }, name?: string) => `<div class="qg-guest"><i style="background:${g.c}">${name ? name[0] : '?'}</i><b>${name || '&nbsp;'}</b><span>${g.t}</span></div>`;
  const runWave = () => {
    if (!alive) return; const n = 3 + wave; const crowd: { n: string; c: string; t: string }[] = [];
    const tells = [...TELLS].sort(() => Math.random() - 0.5), hues = [...HUES].sort(() => Math.random() - 0.5);
    while (crowd.length < n) { const nm = pick(FIRST); if (used.has(nm)) continue; used.add(nm); crowd.push({ n: nm, c: hues[crowd.length % hues.length], t: tells[crowd.length] }); }
    line.textContent = `Wave ${wave + 1}: say hi`; pk.innerHTML = ''; gs.innerHTML = crowd.map(g => face(g, g.n)).join(''); bar.style.width = '100%';
    const look = 2200 + n * 650, t0 = performance.now();
    const tick = () => { if (!alive) return; const l = 1 - (performance.now() - t0) / look; bar.style.width = Math.max(0, l) * 100 + '%'; if (l > 0) raf = requestAnimationFrame(tick); };
    tick();
    timer = window.setTimeout(() => quiz([...crowd].sort(() => Math.random() - 0.5), crowd), look);
  };
  const quiz = (left: { n: string; c: string; t: string }[], crowd: { n: string; c: string; t: string }[]) => {
    if (!alive) return; cancelAnimationFrame(raf);
    const g = left.shift(); if (!g) { wave++; if (wave >= 3) { alive = false; setTimeout(() => done(Math.max(0, Math.min(1, score / Math.max(1, asked)))), 300); } else runWave(); return; }
    asked++; line.textContent = 'Who is this?'; gs.innerHTML = face(g);
    const opts = [g.n, ...crowd.filter(x => x !== g).map(x => x.n).sort(() => Math.random() - 0.5).slice(0, 2)]; if (opts.length < 3) opts.push(pick(FIRST.filter(f => !opts.includes(f))));
    opts.sort(() => Math.random() - 0.5);
    pk.innerHTML = opts.map((o, i) => `<button class="qg-bin" style="--c:#3d7bff" data-n="${o}"><kbd>${i + 1}</kbd>${o}</button>`).join('');
    const t0 = performance.now(), lim = Math.max(1700, 3200 - wave * 450); let answered = false;
    const answer = (nm: string) => { if (answered || !alive) return; answered = true; window.removeEventListener('keydown', key); cancelAnimationFrame(raf);
      const t = (performance.now() - t0) / lim, ok = nm === g.n;
      if (ok) { score += Math.max(0.4, 1 - t * 0.6); mgNote(asked % 4, t < 0.4, asked); } else mgThud();
      pk.querySelectorAll('button').forEach(b => { const e = b as HTMLElement; if (e.dataset.n === g.n) e.style.borderColor = '#2fb36b'; else if (e.dataset.n === nm) e.style.borderColor = '#d9534f'; });
      timer = window.setTimeout(() => quiz(left, crowd), ok ? 260 : 650); };
    const key = (e: KeyboardEvent) => { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (i >= 0) { e.preventDefault(); answer(opts[i]); } };
    window.addEventListener('keydown', key);
    pk.querySelectorAll('button').forEach(b => (b as HTMLElement).onclick = () => answer((b as HTMLElement).dataset.n!));
    const tick = () => { if (!alive || answered) return; const l = 1 - (performance.now() - t0) / lim; bar.style.width = Math.max(0, l) * 100 + '%'; if (l <= 0) answer(''); else raf = requestAnimationFrame(tick); };
    tick();
  };
  runWave();
  return () => { alive = false; clearTimeout(timer); cancelAnimationFrame(raf); };
} };

// ---------- replies: LinkedIn ----------
const RKEYS = ['A', 'S', 'D', 'F', 'J', 'K', 'L'];
const GOODC = ['Contracting officer: "Great point on agile delivery"', 'Program manager: "Can we talk next week?"', 'Prime BD lead: "Teaming on this?"', 'Agency CIO liked your post', 'Old colleague: "Congrats on the win!"', 'Small business office: "Come to our vendor day"'];
const BADC = ['Troll: "Beltway bandits!!"', 'Crypto guy wants to connect', 'Rival: "Interesting take..."', 'Bot: "Buy 10k followers"', 'Reply-all argument'];
const replies: Game = { id: 'replies', name: 'Reply fast', verb: 'LinkedIn', how: 'Comments pop up under your post, each with a key. Press that key to reply before it fades. Leave trolls and bots alone: answering them costs you. It speeds up as the post takes off.', run(host, done) {
  host.innerHTML = `<div class="qg-rp">${RKEYS.map(k => `<div class="qg-rs" data-k="${k}"><kbd>${k}</kbd><span></span></div>`).join('')}</div><div class="qg-sla"><span>Replied <b class="c">0</b></span><span>Missed <b class="x">0</b></span></div>`;
  const slots = new Map<string, HTMLElement>(); host.querySelectorAll('.qg-rs').forEach(e => slots.set((e as HTMLElement).dataset.k!, e as HTMLElement));
  const cEl = host.querySelector('.c') as HTMLElement, xEl = host.querySelector('.x') as HTMLElement;
  type C = { good: boolean; born: number; life: number };
  const live = new Map<string, C>(); let hit = 0, miss = 0, wrong = 0, goods = 0, alive = true; const t0 = performance.now();
  const clear = (k: string) => { live.delete(k); const e = slots.get(k)!; e.className = 'qg-rs'; (e.querySelector('span') as HTMLElement).textContent = ''; e.style.removeProperty('--l'); };
  const press = (k: string) => { if (!alive) return; const c = live.get(k); const e = slots.get(k)!;
    if (!c) { e.classList.add('oops'); setTimeout(() => e.classList.remove('oops'), 150); return; }
    clear(k); if (c.good) { hit++; cEl.textContent = String(hit); mgNote(hit % 4, true, hit); e.classList.add('got'); } else { wrong++; mgThud(); e.classList.add('bad'); }
    setTimeout(() => e.classList.remove('got', 'bad'), 200); };
  const key = (ev: KeyboardEvent) => { const k = ev.code.replace('Key', ''); if (RKEYS.includes(k)) { ev.preventDefault(); press(k); } };
  window.addEventListener('keydown', key);
  slots.forEach((e, k) => e.onclick = () => press(k));
  let last = 0;
  const loop = (ts: number) => { if (!alive) return; const el = (ts - t0) / 1000;
    if (el < 15 && ts - last > Math.max(330, 900 - el * 40)) { last = ts; const free = RKEYS.filter(k => !live.has(k)); if (free.length) { const k = pick(free), good = Math.random() < 0.7; if (good) goods++;
      const c: C = { good, born: ts, life: Math.max(1100, 2300 - el * 70) }; live.set(k, c); const e = slots.get(k)!; e.className = 'qg-rs on ' + (good ? 'gd' : 'bd'); (e.querySelector('span') as HTMLElement).textContent = good ? pick(GOODC) : pick(BADC); } }
    live.forEach((c, k) => { const l = 1 - (ts - c.born) / c.life; slots.get(k)!.style.setProperty('--l', String(Math.max(0, l))); if (l <= 0) { if (c.good) { miss++; xEl.textContent = String(miss); } clear(k); } });
    if (el < 16.5) requestAnimationFrame(loop); else { alive = false; window.removeEventListener('keydown', key); done(Math.max(0, Math.min(1, hit / Math.max(1, goods) - wrong * 0.1))); } };
  requestAnimationFrame(loop);
  return () => { alive = false; window.removeEventListener('keydown', key); };
} };

// ---------- pause: lunches and partner time ----------
const TALK = ['...so the program office wants it by spring...', '...and honestly the incumbent has been slipping...', '...my boss keeps asking about cloud costs...', '...we tried agile once, it was a mess...', '...the budget might move to next year...', '...our last vendor never returned calls...', '...the kids are in travel soccer now...'];
const YOU = ['"How can we help with that?"', '"What would good look like?"', '"Who else should I talk to?"', '"Can I send you a one-pager?"', '"That sounds rough. What changed?"', '"Want to grab coffee next month?"', '"What does your boss care about most?"'];
const pause: Game = { id: 'pause', name: 'Wait for it', verb: 'Lunches and partner time', how: 'Let them talk. When they pause (the bubble turns green), jump in with Space or a click, fast. Jump in while they are still talking, or on an "um...", and you have interrupted them.', run(host, done) {
  host.innerHTML = `<div class="qg-talk"><p class="qg-say"></p></div><p class="qg-line qg-you" style="min-height:28px;font-size:16px"></p><div class="qg-pips">${Array.from({ length: 7 }, () => '<i></i>').join('')}</div><p class="qg-hint">Space or click when the bubble turns green</p>`;
  const bub = host.querySelector('.qg-talk') as HTMLElement, say = host.querySelector('.qg-say') as HTMLElement, you = host.querySelector('.qg-you') as HTMLElement, pips = Array.from(host.querySelectorAll('.qg-pips i')) as HTMLElement[];
  let round = 0, total = 0, alive = true, state: 'talk' | 'um' | 'pause' | 'wait' = 'wait', since = 0; const timers: number[] = [];
  const later = (f: () => void, ms: number) => { timers.push(window.setTimeout(() => alive && f(), ms)); };
  const finish = (acc: number) => { state = 'wait'; total += Math.max(0, acc); pips[round].className = acc >= 0.85 ? 'perfect' : acc > 0 ? 'ok' : 'miss';
    round++; if (round >= 7) { alive = false; setTimeout(() => done(Math.max(0, Math.min(1, total / 7))), 450); } else later(start, 650); };
  const start = () => {
    bub.className = 'qg-talk on'; say.textContent = TALK[round % TALK.length]; you.textContent = ''; state = 'talk';
    let t = rnd(1100, 2400); const ums = round >= 2 ? Math.floor(rnd(0, Math.min(3, round))) : 0;
    for (let i = 0; i < ums; i++) { const at = rnd(500, t - 300); later(() => { if (state !== 'talk') return; state = 'um'; bub.className = 'qg-talk um'; say.textContent = 'um...'; later(() => { if (state !== 'um') return; state = 'talk'; bub.className = 'qg-talk on'; say.textContent = TALK[round % TALK.length]; }, 320); }, at); }
    later(() => { if (state === 'wait') return; state = 'pause'; since = performance.now(); bub.className = 'qg-talk go'; say.textContent = '...';
      const win = Math.max(420, 900 - round * 75); later(() => { if (state !== 'pause') return; mgThud(); you.textContent = 'They moved on.'; bub.className = 'qg-talk'; finish(0); }, win); }, t);
  };
  const press = () => {
    if (!alive) return;
    if (state === 'talk' || state === 'um') { mgThud(); bub.className = 'qg-talk bad'; say.textContent = '"Sorry, go ahead..."'; you.textContent = 'You cut them off.'; finish(-0.2); return; }
    if (state !== 'pause') return;
    const rt = performance.now() - since, acc = Math.max(0.3, 1 - Math.max(0, rt - 180) / 700);
    mgNote(round % 4, acc >= 0.85, round); bub.className = 'qg-talk'; say.textContent = '"Mm-hm."'; you.textContent = YOU[round % YOU.length]; finish(acc);
  };
  const key = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); press(); } };
  host.onclick = press; window.addEventListener('keydown', key);
  later(start, 400);
  return () => { alive = false; timers.forEach(clearTimeout); window.removeEventListener('keydown', key); };
} };

// ---------- notes: industry days ----------
const HOT = ['zero trust', 'cloud migration', 'small business goals', 'agile delivery', 'data platform', 'help desk refresh', 'cyber workforce', 'AI pilots'];
const FLUFF2 = ['housekeeping', 'parking validation', 'coffee in the back', 'slide 47', 'acronym soup', 'next slide please', 'hold questions', 'mic check', 'lunch at noon', 'org chart from 2019'];
const notes: Game = { id: 'notes', name: 'Take notes', verb: 'Industry days', how: 'The speaker\'s words scroll past. Press Space (or click) when a hot topic you are listening for is inside the box. Writing down fluff wastes your notes.', run(host, done) {
  host.innerHTML = `<p class="qg-hint qg-want"></p><div class="qg-tick"><div class="qg-tbox"></div><div class="qg-trow"></div></div><div class="qg-sla"><span>Noted <b class="c">0</b></span><span>Missed <b class="x">0</b></span></div>`;
  const row = host.querySelector('.qg-trow') as HTMLElement, box = host.querySelector('.qg-tbox') as HTMLElement, want = host.querySelector('.qg-want') as HTMLElement, cEl = host.querySelector('.c') as HTMLElement, xEl = host.querySelector('.x') as HTMLElement;
  const hot = [...HOT].sort(() => Math.random() - 0.5).slice(0, 3); want.textContent = 'Listening for: ' + hot.join(', ');
  type W = { el: HTMLElement; x: number; hot: boolean; done?: boolean };
  let words: W[] = [], hit = 0, miss = 0, wrong = 0, hots = 0, alive = true, lt = performance.now(), nextX = 0; const t0 = lt;
  const add = () => { const h = Math.random() < 0.35; if (h) hots++; const el = document.createElement('span'); el.className = 'qg-word' + (h ? ' hot' : ''); el.textContent = h ? pick(hot) : pick(FLUFF2); row.appendChild(el); const w: W = { el, x: nextX, hot: h }; words.push(w); nextX += 0; return w; };
  const W0 = () => row.clientWidth || 560; let spawnAt = 0;
  const press = () => { if (!alive) return; const bx = box.offsetLeft, bw = box.offsetWidth; const w = words.find(w => !w.done && w.x + w.el.offsetWidth / 2 >= bx && w.x + w.el.offsetWidth / 2 <= bx + bw);
    if (!w) { wrong++; mgThud(); box.classList.add('bad'); setTimeout(() => box.classList.remove('bad'), 150); return; }
    w.done = true; if (w.hot) { hit++; cEl.textContent = String(hit); mgNote(hit % 4, true, hit); w.el.classList.add('got'); } else { wrong++; mgThud(); w.el.classList.add('oops'); } };
  const key = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); press(); } };
  host.onclick = press; window.addEventListener('keydown', key);
  const loop = (ts: number) => { if (!alive) return; const el = (ts - t0) / 1000, dt = Math.min(0.05, (ts - lt) / 1000); lt = ts; const v = 120 + el * 7;
    if (el < 15 && ts > spawnAt) { const w = add(); w.x = W0(); spawnAt = ts + (w.el.offsetWidth + 40) / v * 1000 + Math.random() * 300; }
    const bx = box.offsetLeft;
    for (const w of words) { w.x -= v * dt; w.el.style.transform = `translateX(${w.x}px)`; if (!w.done && w.x + w.el.offsetWidth < bx) { w.done = true; if (w.hot) { miss++; xEl.textContent = String(miss); } } }
    words = words.filter(w => { if (w.x + w.el.offsetWidth < -20) { w.el.remove(); return false; } return true; });
    if (el < 15 || words.some(w => !w.done && w.hot)) requestAnimationFrame(loop); else { alive = false; window.removeEventListener('keydown', key); setTimeout(() => done(Math.max(0, Math.min(1, hit / Math.max(1, hots) - wrong * 0.08))), 250); } };
  requestAnimationFrame(loop);
  return () => { alive = false; window.removeEventListener('keydown', key); };
} };

// ---------- pairs: courses ----------
const CERTS = ['PMP', 'CISSP', 'ITIL', 'AWS', 'CMMI', 'Sec+', 'Scrum', 'Azure'];
const pairs: Game = { id: 'pairs', name: 'Cram session', verb: 'Courses', how: 'Flip two cards at a time and find the matching pairs before the clock runs out. Fewer wrong flips is better.', run(host, done) {
  const deck = [...CERTS.slice(0, 6), ...CERTS.slice(0, 6)].sort(() => Math.random() - 0.5);
  host.innerHTML = `<div class="qg-pairs">${deck.map((c, i) => `<button class="qg-card2" data-i="${i}" aria-label="Card ${i + 1}"><span>${c}</span></button>`).join('')}</div><div class="qg-belt" style="height:6px;margin-top:14px"><div class="qg-timer"><i></i></div></div>`;
  const cards = Array.from(host.querySelectorAll('.qg-card2')) as HTMLElement[], bar = host.querySelector('.qg-timer i') as HTMLElement;
  let open: number[] = [], found = 0, misses = 0, alive = true, lock = false; const t0 = performance.now(), LIM = 30000;
  const end = () => { if (!alive) return; alive = false; const left = Math.max(0, 1 - (performance.now() - t0) / LIM); done(Math.max(0, Math.min(1, found / 6 - misses * 0.05 + (found === 6 ? left * 0.25 : 0)))); };
  cards.forEach((c, i) => c.onclick = () => {
    if (!alive || lock || c.classList.contains('up') || c.classList.contains('done')) return;
    c.classList.add('up'); open.push(i); mgTick(false);
    if (open.length === 2) { const [a, b] = open; open = [];
      if (deck[a] === deck[b]) { found++; mgNote(found % 4, true, found); cards[a].classList.add('done'); cards[b].classList.add('done'); if (found === 6) setTimeout(end, 350); }
      else { misses++; lock = true; setTimeout(() => { mgThud(); cards[a].classList.remove('up'); cards[b].classList.remove('up'); lock = false; }, 520); } }
  });
  const loop = () => { if (!alive) return; const l = 1 - (performance.now() - t0) / LIM; bar.style.width = Math.max(0, l) * 100 + '%'; if (l <= 0) end(); else requestAnimationFrame(loop); };
  loop(); return () => { alive = false; };
} };

const GAMES: Record<string, Game> = { radar, intel, room, onboard, redpen, steady, triage, ledger, badge, matrix, names, replies, pause, notes, pairs };
const ACT_NAME: Record<string, string> = { scan: 'Scan SAM', research: 'Research the office', visit: 'Agency visit', meet: 'Customer meeting', network: 'Networking', mixer: 'Networking night', lunch: 'Customer lunch', partner: 'Time with a partner executive', rebut: 'CPARS rebuttal', review: 'Color team review', interview: 'Candidate interview', deliver: 'A day on the contract', books: 'Doing the books', linkedin: 'LinkedIn', talk: 'One-on-one check-in', rfi: 'Answering a sources sought', solution: 'Solution workshop', compIntel: 'Competitive research', industryDay: 'Industry day', course: 'Online course', teamUp: 'Teaming agreement', qa: 'RFP questions', teaming: 'Teaming talks', vehicleProp: 'Vehicle proposal' };

// ---------- the shell: intro, play, result ----------
let root: HTMLElement | null = null, stop: (() => void) | null = null;
export const qgOpen = () => !!root && !root.hidden;
function shell() {
  if (root) return root;
  root = document.createElement('div'); root.id = 'qg'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); document.body.appendChild(root);
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); return root;
}
/** Intro tag: is today's warmup XP still on the table for this game? */
function warmTag(gid: string) {
  const S = A.G.S as any; if (gid === 'onboard') return '';
  if ((S.qgDay || {})[gid] === S.day) return '<span class="qg-best done">Warmed up today</span>';
  return gid === A.qgFeatured() ? '<span class="qg-best feat">Featured: double warmup XP</span>' : '<span class="qg-best warm">Warmup XP ready</span>';
}
const multOf = (s: number) => Math.round((0.7 + s * 0.8) * 100) / 100;
function open(gid: string, title: string, onDone: (mult: number) => void, practice = false) {
  const g = GAMES[gid], r = shell(), b = best()[gid], rec = A.qgRecord(gid), mast = gid === 'onboard' ? null : A.qgMastery(gid);
  r.innerHTML = `<div class="qg-card"><header><p>${title}</p><h2>${g.name}</h2></header>
    <p class="qg-how">${g.how}</p><div class="qg-stage" hidden></div>
    <div class="qg-acts"><button class="qg-go">Play (15 seconds)</button><button class="qg-skip">Skip <small>0.9x result · Esc</small></button>${mast && !practice ? `<button class="qg-skip qg-auto-play">Auto-play <small>×${mast.toFixed(2)}, your recent average</small></button>` : ''}${b ? `<span class="qg-best">Best ${Math.round(multOf(b) * 100)}%</span>` : ''}${rec ? `<span class="qg-best rec">Office record ${Math.round(rec.v * 100)}% · ${rec.who === 'You' ? 'yours' : rec.who}</span>` : ''}${practice ? '' : warmTag(gid)}${rec && rec.who !== 'You' && A.qgFriday() ? '<span class="qg-best hot">Friday showdown: beat the record for +2 team morale</span>' : ''}${((A.G.S as any).qgStreak || 0) >= 2 ? `<span class="qg-best hot">Streak ${(A.G.S as any).qgStreak}</span>` : ''}
    <label class="qg-off"><input type="checkbox"> Always skip</label></div></div>`;
  r.hidden = false; (r.querySelector('.qg-go') as HTMLElement).focus();
  const finish = (m: number) => { r.hidden = true; stop?.(); stop = null; onDone(m); };
  (r.querySelector('.qg-skip:not(.qg-auto-play)') as HTMLElement).onclick = () => finish(0.9);
  { const ap = r.querySelector('.qg-auto-play') as HTMLElement | null; if (ap && mast) ap.onclick = () => finish(mast); }
  // Esc skips from the intro; it does nothing mid-game so a stray key never throws a run
  r.onkeydown = (ev: KeyboardEvent) => { if (ev.key === 'Escape' && !(r.querySelector('.qg-acts') as HTMLElement)?.hidden) { ev.preventDefault(); ev.stopPropagation(); finish(0.9); } };
  (r.querySelector('.qg-off input') as HTMLInputElement).onchange = e => { setQgOff((e.target as HTMLInputElement).checked); if ((e.target as HTMLInputElement).checked) finish(0.9); };
  (r.querySelector('.qg-go') as HTMLElement).onclick = () => {
    const stage = r.querySelector('.qg-stage') as HTMLElement; stage.hidden = false; (r.querySelector('.qg-acts') as HTMLElement).hidden = true; (r.querySelector('.qg-how') as HTMLElement).hidden = true;
    stop = g.run(stage, score => {
      stop?.(); stop = null; const m0 = multOf(score), pb = saveBest(gid, score);
      const grade = m0 >= 1.35 ? 'Flawless' : m0 >= 1.15 ? 'Sharp' : m0 >= 0.95 ? 'Solid' : 'Rough';
      // Hot streak: back-to-back Sharp or better runs add +0.02 each (max +0.10); a Rough run breaks it.
      const S = A.G.S as any, prev = S.qgStreak || 0;
      const streak = practice ? prev : m0 >= 1.15 ? prev + 1 : m0 >= 0.95 ? prev : 0; if (!practice) { S.qgStreak = streak; S.qgStreakBest = Math.max(S.qgStreakBest || 0, streak); }
      const bonus = Math.min(0.1, Math.max(0, streak - 1) * 0.02), m = Math.min(1.6, m0 + bonus);
      const rec0 = A.qgRecord(gid), dxp = practice ? 0 : A.qgDaily(gid, m0), _h = practice ? 0 : A.qgLogRun(gid, m0, g.name), beat = A.qgBeatRecord(gid, score);
      const gap = !beat && rec0 && rec0.who !== 'You' ? Math.ceil((rec0.v - score) * 100) : 99;
      const feat = dxp && gid === A.qgFeatured();
      const sl = (gap >= 1 && gap <= 6 ? `<em class="qg-streak near">So close: ${gap} point${gap > 1 ? 's' : ''} off ${rec0!.who}'s office record</em>` : '') + (beat ? `<em class="qg-streak rec">${beat === 'You' ? 'You beat your own office record' : `${A.qgFriday() ? 'Friday showdown! ' : 'Office record! '}You beat ${beat}. Team morale +${A.qgFriday() ? 2 : 1}`}</em>` : '') + (dxp ? `<em class="qg-streak daily">${feat ? 'Featured game, double ' : 'Daily '}warmup +${dxp} XP${A.qgDayStreak() >= 2 ? ` · ${A.qgDayStreak()}-day warmup streak` : ''}</em>` : '') + (dxp && (A.qgVariety() === 3 || A.qgVariety() === 5) ? `<em class="qg-streak daily">${A.qgVariety()} different games today: variety bonus +${A.qgVariety() === 3 ? 15 : 30} XP (included)</em>` : '') + (streak >= 2 ? `<em class="qg-streak">Hot streak ${streak}${bonus ? ` · +${bonus.toFixed(2)}` : ''}</em>` : prev >= 2 && streak === 0 ? `<em class="qg-streak off">Streak of ${prev} ended</em>` : '');
      stage.innerHTML = `<div class="qg-res"><b class="g-${grade.toLowerCase()}">${grade}</b><span>${Math.round(score * 100)}% · result ×${m.toFixed(2)}${pb ? ' · new best' : ''}</span>${sl}<button class="qg-go">Continue</button></div>`;
      sfx(m >= 1.15 ? 'win' : m >= 0.95 ? 'good' : 'bad'); if (m >= 1.35 || (beat && beat !== 'You')) confetti(r.querySelector('.qg-card'), 50);
      const c = stage.querySelector('.qg-go') as HTMLElement; c.focus(); let done = false; const go = () => { if (done) return; done = true; finish(m); }; c.onclick = go;
      // keep the grind snappy: the result moves on by itself after a few seconds unless you are reading it
      c.insertAdjacentHTML('afterend', '<i class="qg-auto"></i>'); let hold = false; stage.onmouseenter = () => { hold = true; stage.querySelector('.qg-auto')?.remove(); };
      setTimeout(() => { if (!hold && !r.hidden) go(); }, 3200);
    });
  };
}
/** Called by the sim before a gated action. true = we took over and will run the action when the game ends. */
function gate(name: string, arg: any): boolean {
  if (qgOff() || qgOpen() || document.hidden) return false;
  const gid = A.QG_FOR[name]; if (!gid || !GAMES[gid]) return false;
  const S = A.G.S as any, cost = (A.BALANCE.actions as any)[name]?.e || 0;
  if (S.busy || S.energy < cost) return false; // let the action explain why it can't run
  if (name === 'partner' || name === 'lunch') { const k = name === 'lunch' ? 'lunch' : String(arg).split('|')[1]; if (A.mealBlock(k)) return false; }
  // the first week is not a minigame marathon: each game plays once a day, then the task just runs at par
  if (S.day <= 7) { const E = S.qgEarly && S.qgEarly.day === S.day ? S.qgEarly : (S.qgEarly = { day: S.day, seen: [] as string[] }); if (E.seen.includes(gid)) return false; E.seen.push(gid); }
  open(gid, ACT_NAME[name] || GAMES[gid].verb, m => { A.setQG(name, m); const err = A.doAction(name, arg); UI.afterAction && UI.afterAction(); if (!err && m !== 1) A.toast(`${ACT_NAME[name] || 'Done'}: ${A.qgBonusText(m)} (×${m.toFixed(2)})`, ''); });
  return true;
}
function hireGame(eid: string) {
  if (qgOff()) return; const e = A.G.S.employees.find((x: any) => x.id === eid); if (!e) return;
  setTimeout(() => { if (qgOpen()) return; open('onboard', `Onboarding ${e.name}`, m => A.onboardResult(eid, m)); }, 350);
}
(globalThis as any).__qgGate = gate;
(globalThis as any).__qgHire = hireGame;

const CSS = `
.qg-pairs{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.qg-card2{height:64px;border-radius:12px;border:2px solid #2a3b5c;background:#1c2a45;cursor:pointer;font:800 16px "Public Sans",sans-serif;color:transparent;transition:transform .15s,background .15s}.qg-card2.up{background:#2a4a85;color:#fff;transform:rotateY(0)}.qg-card2.done{background:#173d2a;border-color:#2fb36b;color:#bff0d2}
.qg-want{margin-bottom:10px;color:#ffd76a}.qg-tick{position:relative;height:64px;border-radius:12px;background:#121d33;overflow:hidden;border:1px solid #23324f}.qg-trow{position:absolute;inset:0}.qg-word{position:absolute;top:20px;left:0;white-space:nowrap;font:600 16px "Public Sans",sans-serif;color:#8a98b3}.qg-word.hot{color:#fff}.qg-word.got{color:#4fd18b}.qg-word.oops{color:#e0574a;text-decoration:line-through}.qg-tbox{position:absolute;top:6px;bottom:6px;left:22%;width:130px;border:2px solid #e2b547;border-radius:10px;z-index:1;pointer-events:none}.qg-tbox.bad{border-color:#e0574a}
.qg-talk{margin:18px auto 6px;max-width:440px;padding:18px 20px;border-radius:18px;background:#1c2a45;border:2px solid #2a3b5c;text-align:center;transition:background .08s,border-color .08s}.qg-talk.on{border-color:#5a6b8c}.qg-talk.um{border-color:#e2b547;background:#3a3320}.qg-talk.go{border-color:#2fb36b;background:#173d2a}.qg-talk.bad{border-color:#d9534f;background:#3d1b1b}.qg-say{margin:0;font:600 17px "Public Sans",sans-serif;color:#e6ecf6;min-height:24px}
.qg-rp{display:flex;flex-direction:column;gap:6px}.qg-rs{display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:10px;background:rgba(255,255,255,.03);border:1px solid #23324f;min-height:34px;cursor:pointer;position:relative;overflow:hidden}.qg-rs kbd{min-width:24px;text-align:center}.qg-rs span{font-size:13px;color:#dfe6f2}.qg-rs.on.gd{border-color:#3d7bff;background:rgba(61,123,255,.12)}.qg-rs.on.bd{border-color:#d9534f;background:rgba(217,83,79,.1)}.qg-rs.on::after{content:"";position:absolute;left:0;bottom:0;height:3px;width:calc(var(--l,0)*100%);background:currentColor;opacity:.5}.qg-rs.got{background:rgba(47,179,107,.25)}.qg-rs.bad,.qg-rs.oops{background:rgba(217,83,79,.25)}
.qg-guests{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;min-height:120px}.qg-guest{width:108px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:3px}.qg-guest i{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;font:800 22px "Public Sans",sans-serif;color:#fff;font-style:normal}.qg-guest b{font-size:15px;color:#fff}.qg-guest span{font-size:12px;color:#aab6cc}.qg-picks{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:12px}
.qg-best.rec{background:rgba(120,190,255,.16);color:#bfe0ff}.qg-streak.rec{color:#9fd3ff}
.qg-mx{display:grid;gap:10px;justify-items:center}.qg-mxs{margin:0;font-weight:700;color:#bfe0ff}.qg-mxg{display:grid;grid-template-columns:repeat(3,96px);gap:8px}.qg-mxc{height:64px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#dfe8f5;font:600 14px system-ui;cursor:pointer;transition:background .12s,transform .12s}.qg-mxc.lit{background:#4a8fd9;color:#fff;transform:scale(1.06)}.qg-mxc.hit{background:#3fa96b;color:#fff}.qg-mxc.bad{background:#c4453c;color:#fff}
.qg-auto{display:block;height:3px;border-radius:2px;background:rgba(255,255,255,.35);margin-top:8px;transform-origin:left;animation:qgAuto 3.2s linear forwards}@keyframes qgAuto{from{transform:scaleX(1)}to{transform:scaleX(0)}}
#qg{position:fixed;inset:0;z-index:58;display:grid;place-items:center;padding:16px;background:rgba(4,10,20,.6)}
#qg[hidden]{display:none}
#qg .qg-card{position:relative;overflow:hidden;width:min(640px,100%);background:#101d35;color:#eef2f8;border:1px solid #2c4470;border-radius:16px;padding:22px 24px;font:15px/1.5 "Public Sans",system-ui,sans-serif;box-shadow:0 30px 80px rgba(0,0,0,.5)}
#qg header p{margin:0;color:#8fb3ff;font-weight:700;font-size:13px}#qg h2{margin:0 0 8px;font:700 26px/1.2 "Source Serif 4",Georgia,serif}
#qg .qg-how{color:#c5d0e2;margin:0 0 14px}
#qg .qg-acts{display:flex;align-items:center;gap:10px;flex-wrap:wrap}#qg .qg-acts[hidden]{display:none}
#qg button.qg-go{padding:11px 20px;border-radius:10px;border:0;background:#e2b547;color:#1b1405;font:700 15px "Public Sans",sans-serif;cursor:pointer}
#qg button.qg-skip{padding:10px 14px;border-radius:10px;border:1px solid #3a5585;background:transparent;color:#c5d0e2;font:600 14px "Public Sans",sans-serif;cursor:pointer}#qg .qg-skip small{opacity:.7;font-weight:400}
#qg .qg-best{color:#e2b547;font-size:13px}#qg .qg-best.hot{color:#ff9a4a}#qg .qg-best.warm{color:#6fd39a}#qg .qg-best.feat{color:#ffd76a;font-weight:600}#qg .qg-best.done{color:#8090aa}#qg .qg-streak{display:block;font-style:normal;color:#ff9a4a;font-weight:600;margin:4px 0 8px;animation:qgPulse .9s ease-in-out 2}#qg .qg-streak.daily{color:#6fd39a;animation:none}#qg .qg-streak.near{color:#bfe0ff;animation:none}#qg .qg-streak.off{color:#8090aa;font-weight:400;animation:none}@keyframes qgPulse{50%{transform:scale(1.08)}}#qg .qg-off{margin-left:auto;font-size:12.5px;color:#8090aa;display:flex;gap:6px;align-items:center}
#qg button:focus-visible{outline:2px solid #fff;outline-offset:2px}
#qg .qg-stage{min-height:260px;position:relative;user-select:none}
#qg .qg-lanes{display:grid;gap:8px}#qg .qg-lane{position:relative;height:54px;background:rgba(255,255,255,.04);border-radius:10px;overflow:hidden}
#qg .qg-lane>button{position:absolute;top:6px;left:100%;height:42px;padding:0 12px;border-radius:8px;display:flex;gap:8px;align-items:center;white-space:nowrap;cursor:pointer;font:600 13px "Public Sans",sans-serif;border:0;animation:qgSlide linear forwards}
#qg .qg-lane>button.gold{background:#e2b547;color:#1b1405}#qg .qg-lane>button.junk{background:#33415c;color:#aeb9cc}
#qg .qg-lane>button.got{background:#2fb36b;color:#fff;transform:scale(1.1)}#qg .qg-lane>button.bad{background:#d9473a;color:#fff}
@keyframes qgSlide{from{left:100%}to{left:-220px}}
#qg .qg-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
#qg .qg-win{height:72px;border-radius:8px;border:2px solid #24385e;background:linear-gradient(#1a2c4d,#142440);color:#fff;font:700 13px "Public Sans",sans-serif;cursor:pointer;transition:transform .08s}
#qg .qg-win.on.doc{background:#f3e7c4;color:#3a2a05;border-color:#e2b547;transform:scale(1.04)}#qg .qg-win.on.red{background:#7a1f1a;color:#ffd9d4;border-color:#d9473a}
#qg .qg-win.got{background:#2fb36b}#qg .qg-win.bad{background:#d9473a}
#qg .qg-line{font:700 20px "Source Serif 4",Georgia,serif;text-align:center;margin:20px 0}
#qg .qg-meter{position:relative;height:38px;border-radius:19px;background:linear-gradient(90deg,#3a1f2c,#23314f,#3a1f2c);cursor:pointer}
#qg .qg-zone{position:absolute;top:0;bottom:0;background:rgba(47,179,107,.55);border-radius:19px;box-shadow:0 0 18px rgba(47,179,107,.6)}
#qg .qg-mark{position:absolute;top:-6px;bottom:-6px;width:6px;margin-left:-3px;background:#fff;border-radius:3px;box-shadow:0 0 10px #fff}
#qg .qg-pips{display:flex;gap:8px;justify-content:center;margin:18px 0 6px}#qg .qg-pips i{width:16px;height:16px;border-radius:50%;background:#2a3b5c}
#qg .qg-pips i.perfect{background:#e2b547}#qg .qg-pips i.ok{background:#2fb36b}#qg .qg-pips i.miss{background:#d9473a}
#qg .qg-hint{text-align:center;color:#8090aa;font-size:13px}
#qg .qg-belt{position:relative;height:120px;display:grid;place-items:center}
#qg .qg-item{padding:18px 28px;border-radius:12px;background:var(--c);color:#fff;font:800 24px "Public Sans",sans-serif}
#qg .qg-item.in{animation:qgIn .18s ease-out}#qg .qg-item.shake{animation:qgShake .2s}
@keyframes qgIn{from{transform:translateX(60px);opacity:0}}@keyframes qgShake{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
#qg .qg-timer{position:absolute;left:0;right:0;bottom:0;height:5px;background:#2a3b5c;border-radius:3px}#qg .qg-timer i{display:block;height:100%;background:#e2b547;border-radius:3px}
#qg .qg-bins{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:16px}
#qg .qg-bin{padding:16px 8px;border-radius:12px;border:2px solid var(--c);background:rgba(255,255,255,.04);color:#fff;font:700 16px "Public Sans",sans-serif;cursor:pointer}
#qg .qg-bin kbd{display:inline-block;margin-right:8px;padding:1px 7px;border-radius:5px;background:var(--c);color:#fff;font:700 12px monospace}
#qg .qg-res{display:grid;place-items:center;gap:8px;min-height:240px;text-align:center}
#qg .qg-res b{font:800 44px "Source Serif 4",Georgia,serif}#qg .qg-res .g-flawless{color:#e2b547}#qg .qg-res .g-sharp{color:#2fb36b}#qg .qg-res .g-solid{color:#8fb3ff}#qg .qg-res .g-rough{color:#d98a7a}
#qg .qg-res span{color:#c5d0e2}
#qg .qg-page{height:260px;overflow:hidden;background:#f6f3ea;border-radius:10px;padding:0 18px;position:relative;mask-image:linear-gradient(transparent,#000 12%,#000 88%,transparent)}
#qg .qg-scroll{will-change:transform;padding-top:20px}#qg .qg-scroll p{margin:0 0 10px;color:#2a2f3a;font:17px/1.55 "Source Serif 4",Georgia,serif}
#qg .qg-scroll span{cursor:pointer;border-radius:3px;padding:0 1px}#qg .qg-scroll span.w{color:#b3261e;text-decoration:underline wavy #d9473a;background:rgba(217,71,58,.08)}
#qg .qg-scroll span.fixed{color:#1d7a46;text-decoration:line-through;background:rgba(47,179,107,.15)}#qg .qg-scroll span.oops{background:#d9473a;color:#fff}
#qg .qg-steady{display:grid;grid-template-columns:80px 1fr;gap:18px;align-items:end;height:240px;cursor:pointer}
#qg .qg-track{position:relative;height:100%;border-radius:12px;background:#1a2b4a;overflow:hidden}
#qg .qg-band{position:absolute;left:0;right:0;background:rgba(47,179,107,.45);box-shadow:inset 0 0 0 2px #2fb36b}
#qg .qg-me{position:absolute;left:12px;right:12px;background:#8fb3ff;border-radius:6px}#qg .qg-me.in{background:#e2b547;box-shadow:0 0 14px #e2b547}
#qg .qg-side{align-self:center}#qg .qg-cand{font:700 20px "Source Serif 4",Georgia,serif;margin:0 0 14px}#qg .qg-sub2{margin:0 0 6px;color:#a9b6cc;font-size:13px}#qg .qg-fill{height:14px;border-radius:7px;background:#2a3b5c}#qg .qg-fill i{display:block;height:100%;border-radius:7px;background:linear-gradient(90deg,#2fb36b,#e2b547)}
#qg .qg-q{display:grid;gap:6px;min-height:236px;align-content:start}
#qg .qg-belt{position:relative;height:150px;overflow:hidden;border-radius:10px;background:repeating-linear-gradient(90deg,#14223d 0 38px,#182a4a 38px 40px);margin-bottom:10px}#qg .qg-bag{position:absolute;left:0;padding:8px 12px;border-radius:8px;border:0;background:#24406e;color:#eef2f8;font:600 13.5px "Public Sans",sans-serif;cursor:pointer;white-space:nowrap}#qg .qg-bag.got{background:#2fb36b}#qg .qg-bag.oops{background:#d9473a}#qg .qg-lgt{font-size:15px;color:#a9b6cc;margin-bottom:10px}#qg .qg-lgt b{color:#e2b547;font-size:24px;margin-left:8px}#qg .qg-lgc{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-bottom:10px}#qg .qg-rc.on{background:#2a4a7a;outline:2px solid #e2b547}#qg .qg-tk{position:relative;overflow:hidden;display:flex;gap:10px;align-items:center;padding:9px 12px;border-radius:8px;border:0;border-left:5px solid var(--c);background:#18294a;color:#eef2f8;font:600 14px "Public Sans",sans-serif;text-align:left;cursor:pointer;animation:qgIn .15s ease-out}
#qg .qg-tk b{color:var(--c);min-width:24px}#qg .qg-tk i{position:absolute;left:0;bottom:0;height:3px;background:var(--c);opacity:.8}
#qg .qg-tk.done{background:#1d6b45;opacity:0;transition:opacity .16s}#qg .qg-tk.gone{background:#5a1d1a;opacity:0;transition:opacity .2s}#qg .qg-tk.shake{animation:qgShake .2s}
#qg .qg-sla{display:flex;gap:18px;justify-content:flex-end;color:#a9b6cc;font-size:13px;margin-top:8px}#qg .qg-sla b{color:#fff}
@media (prefers-reduced-motion:reduce){#qg .qg-item.in,#qg .qg-item.shake{animation:none}}
`;

/** Founder app card: personal bests, streaks and today's warmups. */
/** Play a quick game for a UI flow outside the action gate (e.g. negotiating). With games off, the result is neutral. */
export function playQG(gid: string, title: string, onDone: (mult: number) => void) {
  if (qgOff() || qgOpen() || !GAMES[gid]) { onDone(1); return; }
  open(gid, title, onDone);
}
export const qgName = (gid: string) => GAMES[gid]?.name || gid;
/** Rematch a game for its office record (no XP), e.g. when a staffer challenges you. */
export function playPractice(gid: string, title = 'Rematch for the office record') { if (GAMES[gid] && !qgOpen()) open(gid, title, () => A.changed(), true); }
(globalThis as any).__qgName = qgName;
(globalThis as any).__playPractice = (gid: string, title?: string) => setTimeout(() => playPractice(gid, title), 400);
export function arcadeCard(): string {
  const S = A.G.S as any, b = best(), d = S.qgDay || {};
  const order = Object.values(GAMES).sort((a, z) => { const k = (g: Game) => g.id === A.qgFeatured() ? 0 : d[g.id] === S.day ? 2 : 1; return k(a) - k(z); });
  const rowsArr = order.map(g => {
    const v = b[g.id], warm = d[g.id] === S.day, rc = (S.qgRec || {})[g.id], ft = g.id === A.qgFeatured();
    return `<div class="arc-r"><span><b>${g.name}${ft ? ' <i class="arc-ft">Featured today</i>' : ''}</b><small>${g.verb}</small></span><span class="arc-b">${v != null ? `Best ${Math.round(v * 100)}%` : '<small>Not played yet</small>'}${rc ? `<small class="arc-rec">Record ${Math.round(rc.v * 100)}%, ${rc.who === 'You' ? 'yours' : rc.who}${rc.who !== 'You' ? ` <button class="arc-rm" data-qgprac="${g.id}">Rematch</button>` : ''}</small>` : ''}</span><span class="arc-w ${warm ? 'on' : ''}">${warm ? 'Warmed up today' : ft ? 'Double warmup XP ready' : 'Warmup XP ready'}</span></div>`;
  });
  const rows = rowsArr.slice(0, 6).join('') + (rowsArr.length > 6 ? `<details class="arc-more"><summary>Show ${rowsArr.length - 6} more games</summary>${rowsArr.slice(6).join('')}</details>` : '');
  return `<section class="card arcade"><h2>Arcade <small class="sub">Hot streak ${S.qgStreak || 0} · best streak ${S.qgStreakBest || 0} · warmup days in a row ${A.qgDayStreak()} · different games today ${A.qgVariety()} of 5 for the variety bonus</small></h2>
    <p class="sub">Everyday work runs through 15-second skill games. Sharp runs in a row stack up to +0.10, and the first good run of each game every day earns warmup XP. Warm up every day for a streak bonus of up to +7 XP a game.</p>
    <div class="arc">${rows}</div>
    ${(() => { const cnt: Record<string, number> = {}; for (const r of Object.values(S.qgRec || {}) as any[]) if (r && r.who) cnt[r.who] = (cnt[r.who] || 0) + 1; const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3); return top.length ? `<p class="sub" style="margin-top:8px">Office leaderboard: ${top.map(([w, n], i) => `${i + 1}. ${w === 'You' ? '<b>You</b>' : w} (${n} record${n > 1 ? 's' : ''})`).join(' · ')}</p>` : ''; })()}
    ${(() => { const rec = S.drvRec || {}, ids = Object.keys(rec); if (!ids.length) return '<p class="sub">Driving: set the GPS and drive yourself to race the par time. Beat it for XP and a personal best for each destination.</p>';
      const nm = (id: string) => (A.PLACES || []).find((p: any) => p.id === id)?.name || id;
      return `<h3 class="mini">Driving bests (${S.drvWins || 0} runs under par)</h3><div class="arc">${ids.sort((a, z) => rec[a] - rec[z]).slice(0, 6).map(id => `<div class="arc-r"><span><b>${esc(nm(id))}</b></span><span class="arc-b">${rec[id]}s</span></div>`).join('')}</div>`; })()}
    <label class="arc-off"><input type="checkbox" data-qgoff ${qgOff() ? 'checked' : ''}> Always skip the games (0.9x result)</label></section>`;
}
document.addEventListener('click', e => { const b = (e.target as HTMLElement)?.closest?.('[data-qgprac]') as HTMLElement | null; if (!b || qgOpen()) return; const gid = b.dataset.qgprac!; if (GAMES[gid]) open(gid, 'Rematch for the office record', () => A.changed(), true); });
document.addEventListener('change', e => { const t = e.target as HTMLInputElement; if (t?.matches?.('[data-qgoff]')) setQgOff(t.checked); });
