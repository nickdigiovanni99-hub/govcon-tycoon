// @ts-nocheck
// Small rewards you can feel: "+15 XP" floats up from the career bar in the top bar, and a career level-up gets a
// short burst in the middle of the screen. Both are purely visual; the sim already paid out.
import { sfx } from './audio';

const CSS = `
.xpfly{position:fixed;z-index:70;pointer-events:none;font:800 13px system-ui;color:#ffd26e;text-shadow:0 1px 0 rgba(0,0,0,.5),0 0 10px rgba(240,190,80,.6);animation:xpFly 1.3s ease-out forwards;white-space:nowrap}
@keyframes xpFly{0%{opacity:0;transform:translateY(6px) scale(.8)}15%{opacity:1;transform:translateY(0) scale(1.08)}100%{opacity:0;transform:translateY(-34px) scale(1)}}
#hudCareer.bump i{filter:brightness(1.6) saturate(1.3);transition:filter .1s}
#lvlBurst{position:fixed;left:50%;top:38%;z-index:71;pointer-events:none;transform:translate(-50%,-50%);text-align:center;color:#fff;padding:18px 34px 16px;border-radius:20px;background:rgba(14,26,46,.9);box-shadow:0 18px 50px rgba(0,0,0,.45),inset 0 0 0 1px rgba(240,190,80,.35);animation:lvlIn 2.2s cubic-bezier(.2,1.3,.4,1) forwards}
#lvlBurst b{display:block;font:800 54px/1 var(--serif,Georgia,serif);color:#ffd26e;text-shadow:0 0 30px rgba(240,190,80,.7),0 3px 0 rgba(0,0,0,.35)}
#lvlBurst small{display:block;margin-top:6px;font:650 14px system-ui;letter-spacing:.05em;text-shadow:0 2px 6px rgba(0,0,0,.6)}
#lvlBurst::before{content:"";position:absolute;left:50%;top:50%;width:340px;height:340px;margin:-170px 0 0 -170px;border-radius:50%;background:radial-gradient(circle,rgba(240,190,80,.45),rgba(240,190,80,0) 65%);z-index:-1;animation:lvlGlow 2.2s ease-out forwards}
@keyframes lvlIn{0%{opacity:0;transform:translate(-50%,-50%) scale(.5)}14%{opacity:1;transform:translate(-50%,-50%) scale(1.06)}24%{transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-60%) scale(1)}}
@keyframes lvlGlow{0%{transform:scale(.3);opacity:1}100%{transform:scale(1.5);opacity:0}}
@media (prefers-reduced-motion: reduce){.xpfly,#lvlBurst,#lvlBurst::before{animation-duration:.01s}}
`;
let css = false, lastFly = 0, pend = 0, flyT = 0;
const ensure = () => { if (css) return; css = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); };
const hidden = () => !document.getElementById('s-game') || document.getElementById('s-game').hidden;
/** XP gained: batch bursts that land within a moment into one number. */
export function xpFly(n) {
  if (hidden()) return; ensure(); pend += n;
  clearTimeout(flyT); flyT = setTimeout(() => {
    const v = pend; pend = 0; if (!v) return;
    const bar = document.getElementById('hudCareer'); const r = bar ? bar.getBoundingClientRect() : { left: 20, top: 60, width: 100 };
    const el = document.createElement('div'); el.className = 'xpfly'; el.textContent = `+${v} XP`;
    el.style.left = (r.left + Math.min(r.width, 120) / 2 - 20) + 'px'; el.style.top = (r.top - 4) + 'px';
    document.body.appendChild(el); setTimeout(() => el.remove(), 1400);
    if (bar) { bar.classList.add('bump'); setTimeout(() => bar.classList.remove('bump'), 260); }
    lastFly = performance.now();
  }, 120);
}
export function levelBurst(lvl) {
  if (hidden()) return; ensure();
  document.getElementById('lvlBurst')?.remove();
  const el = document.createElement('div'); el.id = 'lvlBurst'; el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<b>Level ${lvl}</b><small>Career level up${lvl % 5 === 0 ? ': +2 contacts, +5 energy' : lvl % 2 === 0 ? ': +1 contact' : ''}</small>`;
  document.body.appendChild(el); sfx('trophy'); setTimeout(() => el.remove(), 2300);
}
