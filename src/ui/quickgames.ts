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
const UI = UI0 as any;

type Game = { id: string; name: string; verb: string; how: string; run: (host: HTMLElement, done: (score: number) => void) => () => void };
const OFF_KEY = 'govcon-qg';
export const qgOff = () => localStorage.getItem(OFF_KEY) === 'off';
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

const GAMES: Record<string, Game> = { radar, intel, room, onboard };
const ACT_NAME: Record<string, string> = { scan: 'Scan SAM', research: 'Research the office', visit: 'Agency visit', meet: 'Customer meeting', network: 'Networking', mixer: 'Networking night' };

// ---------- the shell: intro, play, result ----------
let root: HTMLElement | null = null, stop: (() => void) | null = null;
export const qgOpen = () => !!root && !root.hidden;
function shell() {
  if (root) return root;
  root = document.createElement('div'); root.id = 'qg'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); document.body.appendChild(root);
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); return root;
}
const multOf = (s: number) => Math.round((0.7 + s * 0.8) * 100) / 100;
function open(gid: string, title: string, onDone: (mult: number) => void) {
  const g = GAMES[gid], r = shell(), b = best()[gid];
  r.innerHTML = `<div class="qg-card"><header><p>${title}</p><h2>${g.name}</h2></header>
    <p class="qg-how">${g.how}</p><div class="qg-stage" hidden></div>
    <div class="qg-acts"><button class="qg-go">Play (15 seconds)</button><button class="qg-skip">Skip <small>0.9x result</small></button>${b ? `<span class="qg-best">Best ${Math.round(multOf(b) * 100)}%</span>` : ''}
    <label class="qg-off"><input type="checkbox"> Always skip</label></div></div>`;
  r.hidden = false; (r.querySelector('.qg-go') as HTMLElement).focus();
  const finish = (m: number) => { r.hidden = true; stop?.(); stop = null; onDone(m); };
  (r.querySelector('.qg-skip') as HTMLElement).onclick = () => finish(0.9);
  (r.querySelector('.qg-off input') as HTMLInputElement).onchange = e => { setQgOff((e.target as HTMLInputElement).checked); if ((e.target as HTMLInputElement).checked) finish(0.9); };
  (r.querySelector('.qg-go') as HTMLElement).onclick = () => {
    const stage = r.querySelector('.qg-stage') as HTMLElement; stage.hidden = false; (r.querySelector('.qg-acts') as HTMLElement).hidden = true; (r.querySelector('.qg-how') as HTMLElement).hidden = true;
    stop = g.run(stage, score => {
      stop?.(); stop = null; const m = multOf(score), pb = saveBest(gid, score);
      const grade = m >= 1.35 ? 'Flawless' : m >= 1.15 ? 'Sharp' : m >= 0.95 ? 'Solid' : 'Rough';
      stage.innerHTML = `<div class="qg-res"><b class="g-${grade.toLowerCase()}">${grade}</b><span>${Math.round(score * 100)}% · result ×${m.toFixed(2)}${pb ? ' · new best' : ''}</span><button class="qg-go">Continue</button></div>`;
      sfx(m >= 1.15 ? 'win' : m >= 0.95 ? 'good' : 'bad'); if (m >= 1.35) confetti(r.querySelector('.qg-card'), 50);
      const c = stage.querySelector('.qg-go') as HTMLElement; c.focus(); c.onclick = () => finish(m);
    });
  };
}
/** Called by the sim before a gated action. true = we took over and will run the action when the game ends. */
function gate(name: string, arg: any): boolean {
  if (qgOff() || qgOpen() || document.hidden) return false;
  const gid = A.QG_FOR[name]; if (!gid || !GAMES[gid]) return false;
  const S = A.G.S as any, cost = (A.BALANCE.actions as any)[name]?.e || 0;
  if (S.busy || S.energy < cost) return false; // let the action explain why it can't run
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
#qg{position:fixed;inset:0;z-index:58;display:grid;place-items:center;padding:16px;background:rgba(4,10,20,.6)}
#qg[hidden]{display:none}
#qg .qg-card{position:relative;overflow:hidden;width:min(640px,100%);background:#101d35;color:#eef2f8;border:1px solid #2c4470;border-radius:16px;padding:22px 24px;font:15px/1.5 "Public Sans",system-ui,sans-serif;box-shadow:0 30px 80px rgba(0,0,0,.5)}
#qg header p{margin:0;color:#8fb3ff;font-weight:700;font-size:13px}#qg h2{margin:0 0 8px;font:700 26px/1.2 "Source Serif 4",Georgia,serif}
#qg .qg-how{color:#c5d0e2;margin:0 0 14px}
#qg .qg-acts{display:flex;align-items:center;gap:10px;flex-wrap:wrap}#qg .qg-acts[hidden]{display:none}
#qg button.qg-go{padding:11px 20px;border-radius:10px;border:0;background:#e2b547;color:#1b1405;font:700 15px "Public Sans",sans-serif;cursor:pointer}
#qg button.qg-skip{padding:10px 14px;border-radius:10px;border:1px solid #3a5585;background:transparent;color:#c5d0e2;font:600 14px "Public Sans",sans-serif;cursor:pointer}#qg .qg-skip small{opacity:.7;font-weight:400}
#qg .qg-best{color:#e2b547;font-size:13px}#qg .qg-off{margin-left:auto;font-size:12.5px;color:#8090aa;display:flex;gap:6px;align-items:center}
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
@media (prefers-reduced-motion:reduce){#qg .qg-item.in,#qg .qg-item.shake{animation:none}}
`;
