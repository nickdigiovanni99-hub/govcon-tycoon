// @ts-nocheck
// Award day reveal: before the win or loss letter, a short suspense moment. A bar shows your win chance as a green
// zone, a marker sweeps back and forth and slows down, and where it stops is the verdict. The result was already
// decided by the sim; this only shows it, so the odds you saw on the proposal feel real. Click or any key skips it.
import { sfx, mgTick } from './audio';

const CSS = `
#reveal{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:radial-gradient(90% 80% at 50% 45%,rgba(16,32,60,.96),rgba(4,10,20,.98));color:#fff;cursor:pointer}
#reveal[hidden]{display:none}
#reveal .rv-box{width:min(560px,calc(100vw - 40px));text-align:center}
#reveal .rv-k{font:600 13px system-ui;color:#f0be50;letter-spacing:.04em}
#reveal h2{font:700 26px/1.2 var(--serif,Georgia,serif);margin:6px 0 4px}
#reveal .rv-ag{color:#b9c8dc;font-size:14px;margin-bottom:26px}
#reveal .rv-bar{position:relative;height:34px;border-radius:17px;background:#3a2330;overflow:hidden;box-shadow:inset 0 0 0 2px rgba(255,255,255,.12)}
#reveal .rv-zone{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#1f8a5a,#38c486);box-shadow:inset -2px 0 0 #9ff0c6}
#reveal .rv-zone span{position:absolute;right:10px;top:50%;transform:translateY(-50%);font:700 13px system-ui;color:#06291a;white-space:nowrap}
#reveal .rv-pin{position:absolute;top:-7px;bottom:-7px;width:6px;margin-left:-3px;border-radius:3px;background:#fff;box-shadow:0 0 14px 3px rgba(255,255,255,.75)}
#reveal .rv-wrap{position:relative;padding:8px 0}
#reveal .rv-out{height:44px;margin-top:22px;font:800 30px/44px var(--serif,Georgia,serif);opacity:0;transform:scale(.8);transition:opacity .25s,transform .35s cubic-bezier(.2,1.6,.4,1)}
#reveal .rv-out.on{opacity:1;transform:none}
#reveal .rv-out.win{color:#7ee0ae;text-shadow:0 0 22px rgba(126,224,174,.55)}
#reveal .rv-out.lose{color:#ff9a9a}
#reveal .rv-skip{margin-top:18px;color:#7f90a8;font-size:12px}
@media (prefers-reduced-motion: reduce){#reveal .rv-out{transition:none}}
`;
let css = false;
/** Shows the reveal, then calls done(). r = { chance, win, title, agency } */
export function showReveal(r, done) {
  if (!css) { const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); css = true; }
  let el = document.getElementById('reveal');
  if (!el) { el = document.createElement('div'); el.id = 'reveal'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); document.body.appendChild(el); }
  const ch = Math.max(1, Math.min(99, Math.round(r.chance || 0)));
  // where the marker stops: inside the green zone on a win, outside on a loss (never right on the edge)
  const stop = r.win ? Math.max(2, ch * (0.15 + Math.random() * 0.75)) : ch + (100 - ch) * (0.12 + Math.random() * 0.8);
  el.innerHTML = `<div class="rv-box"><div class="rv-k">Award decision</div><h2></h2><div class="rv-ag"></div>
    <div class="rv-wrap"><div class="rv-bar"><div class="rv-zone" style="width:${ch}%"><span>${ch}% win chance</span></div></div><div class="rv-pin" style="left:0%"></div></div>
    <div class="rv-out" aria-live="assertive"></div><div class="rv-skip">Click to skip</div></div>`;
  el.querySelector('h2').textContent = r.title; el.querySelector('.rv-ag').textContent = r.agency || '';
  el.hidden = false;
  const pin = el.querySelector('.rv-pin'), out = el.querySelector('.rv-out');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = reduced ? 300 : 2600, t0 = performance.now();
  // the marker bounces end to end, slowing as it goes, and ends exactly on "stop"
  let lastCell = -1, finished = false, raf = 0, closeT = 0;
  const posAt = (k) => {
    // distance along a ping-pong path, eased out: two full round trips, then it lands on stop
    const d = (400 + stop) * (1 - Math.pow(1 - k, 3));
    const m = d % 200; return m <= 100 ? m : 200 - m;
  };
  const finish = () => {
    if (finished) return; finished = true; cancelAnimationFrame(raf);
    pin.style.left = stop + '%';
    out.textContent = r.win ? 'You won!' : 'Not this time';
    out.className = 'rv-out on ' + (r.win ? 'win' : 'lose');
    sfx(r.win ? 'win' : 'bad');
    closeT = setTimeout(close, r.win ? 1300 : 1500);
  };
  const close = () => { clearTimeout(closeT); if (el.hidden) return; el.hidden = true; removeEventListener('keydown', key, true); done && done(); };
  const step = (now) => {
    const k = Math.min(1, (now - t0) / T), x = posAt(k);
    pin.style.left = x + '%';
    const cell = Math.floor(x / 4); if (cell !== lastCell) { lastCell = cell; if (k < 0.97) mgTick(false); }
    if (k >= 1) finish(); else raf = requestAnimationFrame(step);
  };
  const key = (e) => { e.preventDefault(); e.stopPropagation(); if (!finished) finish(); else close(); };
  el.onclick = () => { if (!finished) finish(); else close(); };
  addEventListener('keydown', key, true);
  raf = requestAnimationFrame(step);
}
