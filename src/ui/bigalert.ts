// Full-screen partner alerts. A prime asking you onto a bid is a big moment; a prime offering seats on a program
// that is already funded is bigger. Seat offers open a negotiation right here: how many seats, and at what rate.
import * as A from '../api';
import { UI as UI0 } from './hooks';
const UI = UI0 as any;
import { sfx } from './audio';
import { confetti } from './minigames';
import { playQG, qgOff } from './quickgames';

const esc = (s: any) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const queue: { level: 'bid' | 'seats'; data: any }[] = [];
let root: HTMLElement | null = null, cur: { level: 'bid' | 'seats'; data: any } | null = null;
let terms = { n: 1, pct: 0 }, note = '';

function host() {
  if (root) return root;
  root = document.createElement('div'); root.id = 'bigAlert'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
  document.body.appendChild(root);
  // Esc is "Decide later"; Tab stays inside the card (report bug 37)
  root.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (cur) act('later', ''); return; }
    if (ev.key === 'Tab') { const bs = Array.from(root!.querySelectorAll('button')) as HTMLElement[]; if (!bs.length) return; const i = bs.indexOf(document.activeElement as HTMLElement);
      if (ev.shiftKey && i <= 0) { ev.preventDefault(); bs[bs.length - 1].focus(); } else if (!ev.shiftKey && i === bs.length - 1) { ev.preventDefault(); bs[0].focus(); } }
  });
  root.addEventListener('click', ev => { const b = (ev.target as HTMLElement).closest('[data-ba]') as HTMLElement | null; if (b) act(b.dataset.ba!, b.dataset.v || ''); });
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  return root;
}
const blocked = () => !!(UI.dialogOpen && UI.dialogOpen()) || !!document.querySelector('#event:not([hidden]), #quirk:not([hidden])');
export function bigAlert(level: 'bid' | 'seats', data: any) { queue.push({ level, data }); pump(); }
function pump() {
  if (cur || !queue.length) return;
  if (blocked()) { setTimeout(pump, 1200); return; }
  cur = queue.shift()!; note = '';
  const d = cur.data.id && A.openDecisions().find((x: any) => x.id === cur!.data.id);
  if (cur.data.id && !d) { cur = null; pump(); return; } // expired or already answered
  if (d && d.kind === 'seat') terms = { n: d.data.n, pct: 0 };
  render(); host().hidden = false; (A.G as any).pausedBy = 'alert'; setTimeout(() => (host().querySelector('.ba-go, button') as HTMLElement | null)?.focus(), 50);
  sfx(cur.level === 'seats' ? 'win' : 'good');
  if (cur.level === 'seats') setTimeout(() => confetti(host().querySelector('.ba-card'), 70), 80);
}
function close() { cur = null; host().hidden = true; if ((A.G as any).pausedBy === 'alert') (A.G as any).pausedBy = null; A.changed(); setTimeout(pump, 600); }
export const bigAlertOpen = () => !!cur;

function render() {
  const r = host(); if (!cur) return;
  const d = cur.data.id ? A.openDecisions().find((x: any) => x.id === cur!.data.id) : null;
  const co = d ? d.co : cur.data.co, p = A.PRIME_PROFILES.find((x: any) => x.co === co), rel = Math.round(A.prel(co));
  const who = p ? `${esc(p.exec)}, ${esc(p.title)}` : esc(co);
  let body = '', acts = '';
  if (cur.level === 'seats' && d) {
    const x = d.data, odds = A.seatOdds(d.id, terms.n, terms.pct), asked = terms.n !== x.n || terms.pct > 0;
    const annual = x.counter ? x.counter.annual : A.seatAnnual(d.id, terms.n, terms.pct), seats = x.counter ? x.counter.n : terms.n;
    const fn = (A.FUNCTIONS as any)[x.fn]?.noun || 'specialist';
    body = `<p class="ba-kicker">Seats on a funded program</p><h2>${esc(co)} wants you on their ${esc(A.buyer(x.office)?.short || '')} program</h2>
      <p class="ba-sub">${who} · relationship ${rel}</p>
      <div class="ba-big"><b>${A.money(annual)}</b><span>a year for ${x.months} months · ${seats} ${esc(fn.toLowerCase())}${seats > 1 ? 's' : ''}${x.counter ? ' (their counter)' : asked ? ' (your ask)' : ''}</span></div>
      <p class="ba-quote">“${esc(d.text.replace(/^[^"]*"/, '').replace(/"$/, ''))}”</p>
      ${x.counter ? `<p class="ba-note">Their counter: ${x.counter.n} seat${x.counter.n > 1 ? 's' : ''} at ${A.money(x.counter.annual)} a year.</p>` : x.negd ? '' : `
      <div class="ba-neg">
        <div class="ba-step"><span>Seats</span><button data-ba="n" data-v="-1" aria-label="Fewer seats">−</button><b>${terms.n}</b><button data-ba="n" data-v="1" aria-label="More seats">+</button><small>they offered ${x.n}</small></div>
        <div class="ba-step"><span>Your rate</span><button data-ba="pct" data-v="-0.05" aria-label="Lower rate">−</button><b>${terms.pct > 0 ? '+' : ''}${Math.round(terms.pct * 100)}%</b><button data-ba="pct" data-v="0.05" aria-label="Higher rate">+</button><small>more margin for you</small></div>
        <div class="ba-odds"><i style="--p:${Math.round(odds * 100)}%"></i><span>${asked ? `${Math.round(odds * 100)}% chance ${esc(p ? p.exec.split(' ')[0] : co)} agrees${qgOff() ? '' : '. A sharp pitch adds up to 25 points.'}` : 'Their offer as it stands'}</span></div>
      </div>`}
      ${note && !x.counter ? `<p class="ba-note">${esc(note)}</p>` : ''}`;
    acts = x.counter ? `<button class="ba-go" data-ba="counterYes">Take their counter</button><button data-ba="pass">Pass</button>`
      : `<button class="ba-go" data-ba="take">${asked && !x.negd ? 'Counter with these terms' : `Take ${x.n > 1 ? `the ${x.n} seats` : 'the seat'}`}</button>${asked && !x.negd ? `<button data-ba="takeAsIs">Take their offer</button>` : ''}<button data-ba="pass">Pass</button><button data-ba="later" class="ba-ghost">Decide later</button>`;
  } else if (d) { // data call: bid with them
    body = `<p class="ba-kicker">Teaming invitation</p><h2>${esc(co)} wants you on their bid</h2><p class="ba-sub">${who} · relationship ${rel}</p>
      <div class="ba-big"><b>${A.money(d.data.value)}</b><span>${esc(A.buyer(d.data.office)?.short || '')} recompete · due in ${Math.max(0, d.data.due - A.G.S.day)} days</span></div><p>${esc(d.text)}</p>`;
    acts = d.options.map((o: any, i: number) => `<button class="${i === 0 ? 'ba-go' : ''}" data-ba="opt" data-v="${i}" title="${esc(o.note || '')}">${esc(o.label)}</button>`).join('') + `<button data-ba="later" class="ba-ghost">Decide later</button>`;
  } else { // invited onto a pursuit
    const o = A.G.S.opps.find((x: any) => x.id === cur!.data.oid);
    body = `<p class="ba-kicker">Teaming invitation</p><h2>${esc(co)} wants you on their team</h2><p class="ba-sub">${who} · relationship ${rel}</p>
      ${o ? `<div class="ba-big"><b>${A.money(o.value)}</b><span>${esc(o.title)} · proposal due in ${Math.max(0, o.due - A.G.S.day)} days</span></div>` : ''}<p>It is already on your pipeline and tracked. Write your part of the proposal before it is due.</p>`;
    acts = `<button class="ba-go" data-ba="pipeline">Open the pursuit</button><button data-ba="later" class="ba-ghost">Later</button>`;
  }
  r.className = cur.level;
  r.innerHTML = `<div class="ba-card"><div class="ba-glow"></div>${body}<div class="ba-acts">${acts}</div></div>`;
  (r.querySelector('.ba-go') as HTMLElement | null)?.focus();
}

function act(k: string, v: string) {
  if (!cur) return; const id = cur.data.id;
  const d = id && A.openDecisions().find((x: any) => x.id === id);
  if (k === 'n' && d) { terms.n = Math.max(1, Math.min(d.data.n + 3, terms.n + +v)); render(); return; }
  if (k === 'pct') { terms.pct = Math.max(0, Math.min(0.25, Math.round((terms.pct + +v) * 100) / 100)); render(); return; }
  if (k === 'later') { close(); return; }
  if (k === 'pipeline') { close(); UI.setMode && UI.setMode('desk'); (window as any).__os?.osOpenDesk('pipe'); return; }
  if (!d) { close(); return; }
  if (k === 'opt') { const o = d.options[+v], c = o?.cost; const e = c ? A.adminTask(d.title, c[0], c[1]) : ''; if (e) { note = e; render(); return; }
    if (d.kind === 'datacall' && d.data?.acts?.[+v] === 'self') { const h = host(); h.hidden = true; playQG('redpen', `Answering ${d.co}'s data call`, m => { h.hidden = false; A.decide(id, +v, m); sfx(m >= 1.15 ? 'win' : 'good'); close(); }); return; }
    A.decide(id, +v); sfx('good'); close(); return; }
  if (k === 'pass') { A.decide(id, d.options.length - 1); close(); return; }
  if (k === 'takeAsIs') { A.decide(id, 0); sfx('win'); close(); return; }
  if (k === 'counterYes') { A.acceptCounter(id); sfx('win'); close(); return; }
  if (k === 'take') {
    if (terms.n === d.data.n && terms.pct === 0) { A.decide(id, 0); sfx('win'); close(); return; }
    const who = (A.profileOf(d.co)?.exec || d.co).split(' ')[0], h = host(); h.hidden = true;
    playQG('steady', `Negotiating with ${who}`, m => { h.hidden = false; settle(A.negotiateSeat(id, terms.n, terms.pct, m)); });
    return;
  }
  function settle(res: { ok: boolean; msg: string; counter?: any }) {
    if (res.ok) { sfx('win'); UI.toast && UI.toast(res.msg, 'good'); close(); return; }
    note = res.msg; if (!res.counter) { sfx('bad'); setTimeout(close, 2200); } render(); return;
  }
}

const CSS = `
#bigAlert{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:18px;background:radial-gradient(ellipse at center,rgba(8,20,40,.55),rgba(3,8,16,.82));animation:baIn .25s ease-out}
#bigAlert[hidden]{display:none}
#bigAlert .ba-card{position:relative;overflow:hidden;width:min(560px,100%);background:#0f1c33;color:#eef2f8;border-radius:16px;padding:26px 28px 22px;border:1px solid #2c4470;box-shadow:0 30px 80px rgba(0,0,0,.5);font:15px/1.5 "Public Sans",system-ui,sans-serif}
#bigAlert.seats .ba-card{width:min(620px,100%);border:2px solid #e2b547;box-shadow:0 0 0 6px rgba(226,181,71,.18),0 40px 100px rgba(0,0,0,.6);animation:baPop .45s cubic-bezier(.2,1.4,.4,1)}
#bigAlert .ba-glow{position:absolute;inset:-40% -20% auto;height:200px;background:radial-gradient(closest-side,rgba(90,150,255,.25),transparent);pointer-events:none}
#bigAlert.seats .ba-glow{background:radial-gradient(closest-side,rgba(226,181,71,.32),transparent)}
#bigAlert .ba-kicker{margin:0 0 4px;color:#8fb3ff;font-weight:700;font-size:13px;letter-spacing:.02em}
#bigAlert.seats .ba-kicker{color:#e2b547;font-size:14px}
#bigAlert h2{margin:0;font:700 24px/1.2 "Source Serif 4",Georgia,serif}#bigAlert.seats h2{font-size:28px}
#bigAlert .ba-sub{margin:4px 0 14px;color:#a9b6cc;font-size:13.5px}
#bigAlert .ba-big{display:flex;flex-direction:column;margin:0 0 12px}#bigAlert .ba-big b{font:800 34px/1.1 "Public Sans",sans-serif;font-variant-numeric:tabular-nums;color:#fff}#bigAlert.seats .ba-big b{font-size:44px;color:#f3cf6e}
#bigAlert .ba-big span{color:#c5d0e2;font-size:14px}
#bigAlert p{margin:0 0 12px}#bigAlert .ba-quote{color:#c5d0e2;font-style:italic}
#bigAlert .ba-neg{display:grid;gap:10px;background:rgba(255,255,255,.05);border-radius:12px;padding:12px 14px;margin:4px 0 12px}
#bigAlert .ba-step{display:flex;align-items:center;gap:10px}#bigAlert .ba-step>span{min-width:76px;color:#a9b6cc}#bigAlert .ba-step b{min-width:46px;text-align:center;font-size:18px;font-variant-numeric:tabular-nums}
#bigAlert .ba-step button{width:32px;height:32px;border-radius:8px;border:1px solid #3a5585;background:#18294a;color:#fff;font-size:18px;cursor:pointer}#bigAlert .ba-step small{color:#8090aa}
#bigAlert .ba-odds{display:grid;gap:4px}#bigAlert .ba-odds i{height:6px;border-radius:3px;background:linear-gradient(90deg,#e2b547 var(--p),rgba(255,255,255,.12) var(--p))}#bigAlert .ba-odds span{font-size:13px;color:#c5d0e2}
#bigAlert .ba-note{background:rgba(226,181,71,.12);border-left:3px solid #e2b547;padding:8px 10px;border-radius:6px}
#bigAlert .ba-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}
#bigAlert .ba-acts button{padding:10px 16px;border-radius:10px;border:1px solid #3a5585;background:#18294a;color:#eef2f8;font:600 14px "Public Sans",sans-serif;cursor:pointer}
#bigAlert .ba-acts .ba-go{background:#3d7bff;border-color:#3d7bff}#bigAlert.seats .ba-acts .ba-go{background:#e2b547;border-color:#e2b547;color:#1b1405}
#bigAlert .ba-acts .ba-ghost{background:transparent;border-color:transparent;color:#a9b6cc;margin-left:auto}
#bigAlert button:focus-visible{outline:2px solid #fff;outline-offset:2px}
@keyframes baIn{from{opacity:0}}@keyframes baPop{from{transform:scale(.86);opacity:0}}
@media (prefers-reduced-motion:reduce){#bigAlert,#bigAlert .ba-card{animation:none}}
`;
(globalThis as any).__bigAlert = bigAlert;
