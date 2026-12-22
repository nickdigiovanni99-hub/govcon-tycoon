// @ts-nocheck
// The opening story on screen: an objective chip in the top bar (world and computer), a short banner when a beat
// starts or completes, a "Story so far" log (chip popover and a Story app on the computer), story texts and mail for
// the phone, the "Free play" switch in the menu, and the title card for a new game. The rules live in sim/story.ts.
// Nothing here ever blocks input: every surface can be closed, skipped, or switched off.
import * as A from '../api';
import { UI } from './hooks';
import { sfx } from './audio';
import { deskOpen, deskJump } from './desk';
import { registerApp } from './os';
const { G } = A;
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = s => document.querySelector(s);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const CSS = `
#storyChip{position:relative;display:flex;align-items:center;gap:8px;min-width:120px;flex:0 20 340px;margin-right:auto;height:38px;padding:0 6px 0 10px;border-radius:19px;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.16);color:#fff;font-size:13px;transition:background .2s,border-color .2s,transform .25s}
#storyChip[hidden]{display:none}
#storyChip.pulse{animation:stPulse 1.2s ease 2}
@keyframes stPulse{0%,100%{box-shadow:0 0 0 0 rgba(240,190,80,0)}40%{box-shadow:0 0 0 6px rgba(240,190,80,.35)}}
#storyChip .st-main{display:flex;align-items:center;gap:8px;min-width:0;flex:1;border:0;background:none;color:inherit;padding:0;text-align:left;cursor:pointer;font:inherit;height:100%}
#storyChip .st-dot{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font:700 11px/1 system-ui;color:#fff;background:hsl(var(--h,40) 55% 46%);box-shadow:0 0 0 2px rgba(255,255,255,.25)}
#storyChip .st-txt{min-width:0;display:flex;flex-direction:column;line-height:1.15}
#storyChip .st-txt b{font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#storyChip .st-txt small{color:#b9c8dc;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#storyChip .st-go{flex:none;border:0;border-radius:14px;height:28px;padding:0 11px;background:#f0be50;color:#1b2a44;font:650 12px system-ui;cursor:pointer;white-space:nowrap}
#storyChip .st-go:hover{background:#ffd26e}
#storyChip .st-prog{flex:none;font:650 11px system-ui;color:#f0be50}
#storyChip button:focus-visible{outline:2px solid #f0be50;outline-offset:2px}
.hud .who.st-on{margin-right:0}
.hud.st-has{flex-wrap:nowrap}.hud.st-has>*{flex-shrink:0}.hud.st-has>#storyChip{flex-shrink:1}.hud.st-has .who b,.hud.st-has .who small{white-space:nowrap}.hud.st-has .who b{overflow:hidden;text-overflow:ellipsis;max-width:20ch}.hud.st-has{gap:12px}
#storyPop{position:fixed;z-index:76;width:min(400px,calc(100vw - 24px));max-height:min(560px,calc(100vh - 90px));overflow:auto;background:var(--card,#fff);color:var(--ink,#1b2a44);border-radius:14px;box-shadow:0 18px 50px rgba(8,18,38,.38);padding:14px;font-size:13.5px;animation:stIn .18s ease}
#storyPop[hidden]{display:none}
@keyframes stIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
#storyPop h3{margin:0 0 2px;font:700 16px var(--serif,Georgia,serif)}
#storyPop .st-from{display:flex;align-items:center;gap:8px;margin-bottom:8px;color:#5b6b82;font-size:12px}
#storyPop .st-av,.st-ban .st-av,.st-log .st-av{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font:700 13px system-ui;color:#fff;background:hsl(var(--h,40) 50% 45%)}
#storyPop p{margin:6px 0}
#storyPop .st-rw{display:inline-block;margin:4px 0 10px;padding:3px 9px;border-radius:10px;background:#f6ecd0;color:#6b4d05;font-size:12px;font-weight:600}
#storyPop .st-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
#storyPop .st-row button,.st-app button.stb{border:1px solid #c9d2df;background:#fff;color:#1b2a44;border-radius:9px;padding:7px 12px;font:600 12.5px system-ui;cursor:pointer}
#storyPop .st-row button.pri,.st-app button.stb.pri{background:#1f3a66;border-color:#1f3a66;color:#fff}
#storyPop .st-row button:hover,.st-app button.stb:hover{filter:brightness(.96)}
#storyPop .st-more{margin-top:10px;border-top:1px solid #e3e8ef;padding-top:8px}
#storyPop .st-more button{display:flex;gap:8px;align-items:center;width:100%;border:0;background:none;padding:6px 4px;border-radius:8px;text-align:left;font:inherit;color:inherit;cursor:pointer}
#storyPop .st-more button:hover{background:#eef2f7}
#storyPop .st-bar,.st-app .st-bar{height:6px;border-radius:3px;background:#e3e8ef;overflow:hidden;margin:8px 0 2px}
#storyPop .st-bar i,.st-app .st-bar i{display:block;height:100%;background:#2f9e6b;border-radius:3px;transition:width .4s}
.st-ck{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:2px;font-size:13px}.st-ck li{display:flex;align-items:center;gap:7px;padding:2px 0;color:#2a3442}.st-ck i{font-style:normal;width:14px;text-align:center;flex:none}
.st-ck li.done{color:#58708a}.st-ck li.done i{color:#2f9e63;font-weight:800}.st-ck li.skip{color:#9aa6b4;text-decoration:line-through}.st-ck li.later{color:#9aa6b4}.st-ck li small{margin-left:auto;font-size:11px}
.st-ck li.open button{all:unset;cursor:pointer;display:flex;gap:7px;align-items:center;font-weight:700;color:#14406e}.st-ck li.open i{color:#d39b1f}.st-ck li.open button:hover,.st-ck li.open button:focus-visible{text-decoration:underline}
.st-log{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:10px}
.st-log li{display:flex;gap:9px;align-items:flex-start}
.st-log li>div{min-width:0}
.st-log .st-when{font-size:11px;color:#6d7c92}
.st-log .st-when b{color:inherit;font-weight:650}
.st-log p{margin:2px 0 0;line-height:1.4}
.st-log li.done p{color:#1f6b47}
.st-log li.skip p{color:#6d7c92;font-style:italic}
.st-app{padding:18px 22px;max-width:760px;margin:0 auto;font-size:13.5px}
.st-app h2{margin:0 0 4px;font:700 20px var(--serif,Georgia,serif)}
.st-app .st-cast{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;margin:12px 0}
.st-app .st-cast div{display:flex;gap:9px;align-items:center;padding:8px 10px;border-radius:10px;background:rgba(127,140,160,.12)}
.st-app .st-cast small{display:block;opacity:.7;font-size:11.5px}
.st-app .st-now{padding:12px 14px;border-radius:12px;background:rgba(240,190,80,.16);border:1px solid rgba(240,190,80,.5);margin:10px 0}
.st-app .st-now h3{margin:0 0 4px;font-size:15px}
.os[data-theme=dark] .st-app button.stb{background:#27303f;border-color:#3a4558;color:#e7ecf3}
.os[data-theme=dark] .st-app .st-log .st-when{color:#9aa8bd}
.os[data-theme=dark] .st-app .st-log li.done p{color:#6fd3a3}
#storyBan{position:fixed;left:50%;top:70px;z-index:75;transform:translateX(-50%);display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none;width:min(520px,calc(100vw - 24px))}
.st-ban{pointer-events:auto;display:flex;gap:12px;align-items:flex-start;width:100%;box-sizing:border-box;padding:12px 14px;border-radius:14px;background:rgba(18,30,52,.96);color:#fff;box-shadow:0 16px 44px rgba(5,12,28,.45);border:1px solid rgba(255,255,255,.14);font-size:13.5px;line-height:1.4;cursor:pointer;animation:stDrop .45s cubic-bezier(.2,.9,.25,1.15)}
.st-ban.out{opacity:0;transform:translateY(-14px);transition:opacity .3s,transform .3s}
@keyframes stDrop{from{opacity:0;transform:translateY(-22px) scale(.97)}to{opacity:1;transform:none}}
.st-ban .st-k{font:650 11px system-ui;letter-spacing:.06em;text-transform:uppercase;color:#f0be50}
.st-ban.done .st-k{color:#7ee0ae}
.st-ban b.st-t{display:block;font:700 15px var(--serif,Georgia,serif);margin:1px 0 3px}
.st-ban p{margin:0;color:#d7e0ee}
.st-ban .st-rw{display:inline-block;margin-top:6px;padding:2px 8px;border-radius:9px;background:rgba(126,224,174,.16);color:#9cebc3;font-size:12px;font-weight:600}
.st-ban .st-x{margin-left:auto;flex:none;border:0;background:none;color:#9fb0c8;font-size:16px;line-height:1;cursor:pointer;padding:2px 4px}
.st-ban.done .st-av{background:#2f9e6b}
#storyIntro{position:fixed;inset:0;z-index:90;background:radial-gradient(120% 90% at 50% 40%,#1b3157 0%,#0c1830 70%,#070e1e 100%);color:#fff;display:grid;place-items:center;text-align:center;cursor:pointer;transition:opacity .6s}
#storyIntro.out{opacity:0;pointer-events:none}
#storyIntro .si-box{max-width:640px;padding:24px}
#storyIntro .si-l{opacity:0;transform:translateY(10px);transition:opacity .7s,transform .7s;font:400 19px/1.5 var(--serif,Georgia,serif);color:#cfd9e8;margin:0 0 10px}
#storyIntro .si-l.on{opacity:1;transform:none}
#storyIntro .si-l.big{font:700 40px/1.15 var(--serif,Georgia,serif);color:#fff;margin:14px 0 6px}
#storyIntro .si-l.gold{color:#f0be50;font-size:15px;letter-spacing:.14em;text-transform:uppercase;font-family:system-ui}
#storyIntro .si-skip{position:absolute;right:22px;bottom:20px;border:1px solid rgba(255,255,255,.3);background:none;color:#fff;border-radius:18px;padding:8px 16px;font:600 13px system-ui;cursor:pointer}
#storyIntro .si-skip:hover{background:rgba(255,255,255,.12)}
@media (max-width:1180px){#storyChip{flex-basis:230px}#storyChip .st-txt small{display:none}}
@media (max-width:920px){#storyChip .st-txt{display:none}#storyChip{flex:none;margin-right:auto}}
@media (prefers-reduced-motion:reduce){.st-ban,#storyPop,#storyChip.pulse{animation:none}#storyIntro .si-l{transition:none}}
`;

const av = (who, done = false) => { const c = A.CAST[who] || { name: '?', hue: 40 }; return `<span class="st-av" style="--h:${c.hue}">${done ? '✓' : esc(c.name.replace(/^Mrs?\. /, '')[0])}</span>`; };
const when = (d, h) => `${A.dateLabel(d, { month: 'short', day: 'numeric' })}, ${A.clockLabel(Math.min(h, 23.99))}`;

// ---------- phone: story texts and mail ----------
UI.storyTexts = () => {
  const out = [];
  for (const l of A.storyLog()) {
    const b = A.storyBeat(l.beat); if (!b || b.via === 'door' || l.k === 'skip' || (b.via === 'mail' && l.k === 'start')) continue;
    out.push({ key: `st:${l.beat}:${l.k}`, t: 's:' + l.who, name: A.CAST[l.who].name, text: l.text });
  }
  return out;
};
UI.storyMails = () => {
  const s = G.S.story, out = [];
  for (const b of A.BEATS) if (b.via === 'mail' && s.beats[b.id] && s.on) out.push({ id: 'st:' + b.id, from: A.CAST[b.who].name, subj: b.subj || b.title, body: b.say, d: s.beats[b.id].s, tag: '', app: 'pipe' });
  return out;
};

// ---------- objective chip ----------
let chipKey = '', popBeat = '', popOpen = false;
function chip() {
  let c = $('#storyChip'); if (c) return c;
  const who = $('.hud .who'); if (!who) return null;
  c = document.createElement('div'); c.id = 'storyChip'; c.hidden = true; c.setAttribute('role', 'group'); c.setAttribute('aria-label', 'Current objective');
  who.after(c);
  c.addEventListener('click', e => {
    const go = e.target.closest('.st-go'); if (go) { e.stopPropagation(); if (go.dataset.adv != null) goAdv(+go.dataset.adv); else goBeat(go.dataset.b); return; }
    if (e.target.closest('.st-main')) { e.stopPropagation(); togglePop(); }
  });
  return c;
}
function renderChip() {
  const c = chip(); if (!c) return;
  const S = G.S, list = S && S.story ? A.activeBeats() : [], b = list[0];
  const show = !!b || advShow(); if (c.hidden === show) c.hidden = !show;
  $('.hud .who').classList.toggle('st-on', show); $('.hud').classList.toggle('st-has', show);
  if (!b) { renderAdvisor(c); return; }
  advMode = false;
  const pr = A.beatProgress(b), cast = A.CAST[b.who];
  const key = b.id + '|' + (pr ? pr.join('/') : '') + '|' + list.length;
  if (key === chipKey) return; chipKey = key;
  c.innerHTML = `<button class="st-main" aria-haspopup="dialog" aria-expanded="${popOpen}" title="Objective: ${esc(b.title)}. Click for details."><span class="st-dot" style="--h:${cast.hue}">${esc(cast.name.replace(/^Mrs?\. /, '')[0])}</span><span class="st-txt"><b>${esc(b.title)}</b><small>From ${esc(cast.name)}${list.length > 1 ? ` · +${list.length - 1} more` : ''}</small></span></button>${pr ? `<span class="st-prog" aria-label="Progress ${pr[0]} of ${pr[1]}">${pr[0]}/${pr[1]}</span>` : ''}${b.go ? `<button class="st-go" data-b="${b.id}" title="${esc(b.go.label)}">${b.go.kind === 'gps' ? 'GPS' : b.go.kind === 'world' ? 'Go' : 'Open'}</button>` : ''}`;
  if (popOpen) renderPop();
}
function goBeat(id) {
  const b = A.storyBeat(id); if (!b || !b.go) return;
  closePop();
  if (b.go.kind === 'gps') UI.gpsTo(b.go.id);
  else if (b.go.kind === 'app') { UI.setMode('desk'); deskOpen(b.go.id); }
  else if (b.go.id === 'sleep') { if (G.S.hour < 20) UI.toast('Too early for bed. Come back after 8 PM and be asleep before midnight.'); else { UI.setMode('world'); UI.confirmSleep(); } }
}
function logHTML(n = 40) {
  const L = A.storyLog().slice(-n).reverse();
  if (!L.length) return '<p>Nothing yet. Somebody will be in touch soon.</p>';
  return `<ul class="st-log">${L.map(l => `<li class="${l.k}">${av(l.who, l.k === 'done')}<div><span class="st-when"><b>${esc(A.CAST[l.who].name)}</b> · ${when(l.d, l.h)}</span><p>${esc(l.text)}</p></div></li>`).join('')}</ul>`;
}
/** The whole opening as one checklist: done, open now (click to see it), still ahead. */
function checklistHTML() {
  const S = G.S; if (!S || !S.story) return '';
  const cnt = A.storyCounts(), all = A.storyChecklist(); if (!all.length || cnt.done >= cnt.total) return '';
  const CK = { done: '✓', skip: '–', open: '●', later: '○' } as Record<string, string>;
  const ck = all.map(x => x.state === 'open' ? `<li class="open"><button data-st="pick" data-b="${x.id}"><i>${CK.open}</i>${esc(x.title)}</button></li>` : `<li class="${x.state}"><i>${CK[x.state]}</i>${esc(x.title)}${x.state === 'later' && x.day > S.day ? `<small>day ${x.day}</small>` : ''}</li>`).join('');
  return `<div class="st-more"><small>Your first steps · ${cnt.done} of ${cnt.total} done</small><div class="st-bar"><i style="width:${cnt.done / cnt.total * 100}%"></i></div><ol class="st-ck">${ck}</ol></div>`;
}
function popHTML() {
  const list = A.activeBeats(), b = list.find(x => x.id === popBeat) || list[0], cnt = A.storyCounts();
  let h = '';
  if (b) {
    const cast = A.CAST[b.who], pr = A.beatProgress(b), rw = rewardText(b.reward);
    h += `<div class="st-from">${av(b.who)}<span><b>${esc(cast.name)}</b><br>${esc(cast.role)}</span></div><h3>${esc(b.title)}</h3><p>${esc(b.how)}</p>${pr ? `<div class="st-bar"><i style="width:${pr[0] / pr[1] * 100}%"></i></div><small>${pr[0]} of ${pr[1]}</small><br>` : ''}${rw ? `<span class="st-rw">Reward: ${esc(rw)}</span>` : ''}
      <div class="st-row">${b.go ? `<button class="pri" data-st="go" data-b="${b.id}">${esc(b.go.label)}</button>` : ''}<button data-st="skip" data-b="${b.id}" title="No reward, and the story moves on">Skip this one</button></div>`;
    const more = list.filter(x => x.id !== b.id);
    if (more.length) h += `<div class="st-more"><small>Also open</small>${more.map(x => `<button data-st="pick" data-b="${x.id}">${av(x.who)}<span>${esc(x.title)}</span></button>`).join('')}</div>`;
  }
  h += checklistHTML();
  h += `<div class="st-more"><small>Story so far</small>${logHTML(12)}<div class="st-row"><button data-st="free" title="Turn the guide off. You can turn it back on from the menu.">Switch to free play</button></div></div>`;
  return h;
}
function rewardText(r) { const bits = []; if (r.cash) bits.push(A.money(r.cash)); if (r.rep) bits.push(`+${r.rep} reputation`); if (r.contacts) bits.push(`+${r.contacts} contact${r.contacts > 1 ? 's' : ''}`); if (r.energy) bits.push(`+${r.energy} energy`); if (r.xp) bits.push(`+${r.xp} XP`); return bits.join(', '); }
function pop() {
  let p = $('#storyPop'); if (p) return p;
  p = document.createElement('div'); p.id = 'storyPop'; p.hidden = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Objective and story'); p.tabIndex = -1;
  document.body.appendChild(p);
  p.addEventListener('click', e => {
    const b = e.target.closest('[data-st]'); if (!b) return;
    const c = b.dataset.st, id = b.dataset.b;
    if (c === 'go') goBeat(id);
    else if (c === 'skip') { A.skipBeat(id); popBeat = ''; chipKey = ''; renderChip(); if (!A.activeBeats().length) closePop(); else renderPop(); }
    else if (c === 'pick') { popBeat = id; renderPop(); }
    else if (c === 'free') { setFree(true); closePop(); }
    else if (c === 'advgo') goAdv(+id);
    else if (c === 'advoff') { A.setAdvisorOff(true); closePop(); chipKey = ''; renderChip(); menuLabel(); UI.toast('Next-step tips are off. Turn them back on from the menu.'); }
  });
  addEventListener('pointerdown', e => { if (popOpen && !e.target.closest('#storyPop,#storyChip')) closePop(); }, true);
  addEventListener('keydown', e => { if (popOpen && e.key === 'Escape') { e.stopPropagation(); closePop(); $('#storyChip .st-main')?.focus(); } }, true);
  return p;
}
function renderPop() {
  const p = pop(), c = $('#storyChip'); p.innerHTML = advMode ? advPopHTML() : popHTML();
  const r = c.getBoundingClientRect(); p.style.left = Math.max(12, Math.min(innerWidth - p.offsetWidth - 12, r.left)) + 'px'; p.style.top = (r.bottom + 8) + 'px';
}
function togglePop() { if (popOpen) closePop(); else { popOpen = true; pop().hidden = false; renderPop(); pop().focus(); $('#storyChip .st-main')?.setAttribute('aria-expanded', 'true'); } }
function closePop() { popOpen = false; const p = $('#storyPop'); if (p) p.hidden = true; $('#storyChip .st-main')?.setAttribute('aria-expanded', 'false'); }

// ---------- banners ----------
const queue = []; let hold = false;
function banner(kind, who, k, title, text, reward) {
  if (hold) { queue.push([kind, who, k, title, text, reward]); return; }
  let box = $('#storyBan'); if (!box) { box = document.createElement('div'); box.id = 'storyBan'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
  const el = document.createElement('div'); el.className = 'st-ban ' + kind; el.setAttribute('role', 'status');
  el.innerHTML = `${av(who, kind === 'done')}<div><span class="st-k">${esc(k)}</span><b class="st-t">${esc(title)}</b><p>${esc(text)}</p>${reward ? `<span class="st-rw">${esc(reward)}</span>` : ''}</div><button class="st-x" aria-label="Dismiss">×</button>`;
  box.appendChild(el); while (box.children.length > 2) box.firstElementChild.remove();
  let left = 6500 + text.length * 28, t0 = performance.now(), held = false;
  const close = () => { if (!el.isConnected) return; el.classList.add('out'); setTimeout(() => el.remove(), reduced() ? 0 : 320); };
  const tick = () => { if (!el.isConnected) return; if (!held) left -= performance.now() - t0; t0 = performance.now(); if (left <= 0) close(); else setTimeout(tick, 200); };
  el.onmouseenter = () => { held = true; }; el.onmouseleave = () => { held = false; t0 = performance.now(); };
  el.onclick = close; setTimeout(tick, 200);
}
function flush() { hold = false; while (queue.length) banner(...queue.shift()); }
A.setStoryHandler(e => {
  const b = e.beat, cast = A.CAST[b.who], via = b.via === 'mail' ? 'New mail' : b.via === 'door' ? 'At the door' : 'New text';
  if (e.kind === 'start') { banner('start', b.who, `${via} · ${cast.name}`, b.title, b.via === 'mail' ? 'There is a message waiting in Mail on your computer.' : e.text, ''); sfx('click'); const c = $('#storyChip'); if (c) { c.classList.remove('pulse'); void c.offsetWidth; c.classList.add('pulse'); } }
  else if (e.kind === 'done' || e.kind === 'milestone') { banner('done', b.who, e.kind === 'done' ? `Done · ${b.title}` : cast.name, e.kind === 'done' ? cast.name : b.title, e.text, e.reward); sfx('good'); }
  chipKey = ''; renderChip(); if (popOpen) { if (A.activeBeats().length) renderPop(); else closePop(); }
  UI.osPaintApp && UI.osPaintApp('story');
});

// ---------- free play switch (menu) ----------
function setFree(free) { A.setStoryOn(!free); menuLabel(); chipKey = ''; renderChip(); UI.toast(free ? 'Free play: the story guide is off. Turn it back on from the menu.' : 'Story guide is back on.'); UI.osPaintApp && UI.osPaintApp('story'); }
function menuLabel() {
  let m = $('#mStory');
  if (!m) { const q = $('#mQuit'); if (!q) return; m = document.createElement('button'); m.id = 'mStory'; q.before(m); m.onclick = () => { setFree(!!G.S.story.on); $('#menu').hidden = true; }; }
  let t = $('#mTips');
  if (!t) { t = document.createElement('button'); t.id = 'mTips'; m.before(t); t.onclick = () => { A.setAdvisorOff(!A.advisorOff()); chipKey = ''; renderChip(); menuLabel(); $('#menu').hidden = true; UI.toast(A.advisorOff() ? 'Next-step tips are off.' : 'Next-step tips are on.'); }; }
  if (G.S) { t.textContent = A.advisorOff() ? 'Next-step tips: off' : 'Next-step tips: on'; t.title = 'The top bar suggests the most useful thing to do next'; }
  const s = G.S && G.S.story; m.hidden = !s; if (s) { m.textContent = s.on ? 'Story guide: on' : 'Story guide: off (free play)'; m.title = s.on ? 'Switch to free play: no objectives, no story messages' : 'Turn the story guide back on'; }
}

// ---------- Story app on the computer ----------
function storyParts(w) {
  const s = G.S.story;
  if (!s) return { main: `<div class="st-app"><h2>Story</h2><p>This company was founded before the story guide existed, so there is nothing to show here. You are on your own, and doing fine.</p></div>` };
  const cnt = A.storyCounts(), list = A.activeBeats();
  const now = list.map(b => { const pr = A.beatProgress(b), rw = rewardText(b.reward); return `<div class="st-now"><h3>${esc(b.title)}</h3><p>${esc(b.how)}</p><p><small>From ${esc(A.CAST[b.who].name)}${pr ? ` · ${pr[0]} of ${pr[1]}` : ''}${rw ? ` · Reward: ${esc(rw)}` : ''}</small></p>${b.go ? `<button class="stb pri" data-os="stgo" data-v="${b.id}">${esc(b.go.label)}</button> ` : ''}<button class="stb" data-os="stskip" data-v="${b.id}">Skip this one</button></div>`; }).join('');
  return { sub: `${cnt.done} of ${cnt.total}`, main: `<div class="st-app"><h2>Story</h2><p>The first weeks of ${esc(G.S.player.company)}, as told by the people texting you. Objectives are optional and complete on their own when you do the thing.</p>
    <div class="st-bar"><i style="width:${cnt.done / cnt.total * 100}%"></i></div><small>${cnt.done} of ${cnt.total} objectives done</small>
    <div class="st-cast">${Object.entries(A.CAST).map(([k, c]) => `<div>${av(k)}<span><b>${esc(c.name)}</b><small>${esc(c.role)}</small></span></div>`).join('')}</div>
    ${s.on ? (now || (cnt.done >= cnt.total ? '<p>The opening story is finished. The cast will still get in touch when something big happens.</p>' : '<p>Nothing to do right now. Somebody will be in touch.</p>')) : '<p>Free play is on: no objectives and no story messages.</p>'}
    <p><button class="stb" data-os="stfree">${s.on ? 'Switch to free play' : 'Turn the story guide back on'}</button></p>
    <h3>So far</h3>${logHTML(80)}</div>` };
}
function storyCmd(w, c, v) {
  if (c === 'stgo') { goBeat(v); return true; }
  if (c === 'stskip') { A.skipBeat(v); chipKey = ''; renderChip(); return true; }
  if (c === 'stfree') { setFree(!!G.S.story.on); return true; }
  return false;
}
registerApp({ id: 'story', name: 'Story', what: 'Your objectives and the story so far', glyph: 'M6 4h11a2 2 0 012 2v14l-4-2.5L11 20V6a2 2 0 00-2-2H6zM6 4a2 2 0 00-2 2v12h7', c: ['#f0be50', '#c98a1c'], w: 640, h: 600, grp: 'You', render: storyParts, cmd: storyCmd });

// ---------- title card for a new game ----------
export function storyIntro(done) {
  hold = true;
  const S = G.S, first = S.player.name.split(' ')[0];
  const lines = [['gold', A.dateLabel(1, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })], ['', `Yesterday ${esc(first)} had a badge, a boss and a dental plan.`], ['', `Today there is a kitchen table, a laptop and ${A.money(S.cash)}.`], ['big', esc(S.player.company)], ['', 'Nobody in government has heard of it. Yet.'], ['gold', 'Time runs on its own · P pauses · ? shows every key']];
  const el = document.createElement('div'); el.id = 'storyIntro'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Opening');
  el.innerHTML = `<div class="si-box">${lines.map(([c, t]) => `<p class="si-l ${c}">${t}</p>`).join('')}</div><button class="si-skip">Skip</button>`;
  document.body.appendChild(el);
  const ps = [...el.querySelectorAll('.si-l')], timers = [];
  let over = false;
  const end = () => { if (over) return; over = true; timers.forEach(clearTimeout); removeEventListener('keydown', onKey, true); el.classList.add('out'); setTimeout(() => el.remove(), reduced() ? 0 : 600); flush(); done && done(); };
  const onKey = e => { e.preventDefault(); e.stopPropagation(); end(); };
  const step = reduced() ? 0 : 950;
  ps.forEach((p, i) => timers.push(setTimeout(() => p.classList.add('on'), 150 + i * step)));
  timers.push(setTimeout(end, 150 + ps.length * step + 2200));
  el.onclick = end; addEventListener('keydown', onKey, true);
  el.querySelector('.si-skip').focus();
}

// ---------- boot ----------
// ---------- the advisor: next steps after the story ----------
let advMode = false, advList = [];
const TONE = { bad: 0, warn: 32, good: 150 };
const advShow = () => { const S = G.S; return !!S && !A.advisorOff() && !(S.story && A.activeBeats().length) && advList.length > 0 && !document.querySelector('#tut:not([hidden])'); };
function renderAdvisor(c) {
  advMode = true;
  if (!advList.length || !advShow()) { c.hidden = true; $('.hud .who').classList.remove('st-on'); $('.hud').classList.remove('st-has'); if (popOpen) closePop(); chipKey = ''; return; }
  const s = advList[0], key = 'adv|' + advList.map(x => x.id).join(',');
  if (key === chipKey) return; chipKey = key;
  c.innerHTML = `<button class="st-main" aria-haspopup="dialog" aria-expanded="${popOpen}" title="Next step: ${esc(s.title)}. Click for details."><span class="st-dot" style="--h:${TONE[s.tone]}">${s.tone === 'bad' ? '!' : '→'}</span><span class="st-txt"><b>${esc(s.title)}</b><small>Next step${advList.length > 1 ? ` · +${advList.length - 1} more` : ''}${s.xp ? ` · ${s.xp} XP` : ''}</small></span></button>${s.go ? `<button class="st-go" data-adv="0" title="${esc(s.go.label)}">Show me</button>` : ''}`;
  if (popOpen) renderPop();
}
function advPopHTML() {
  const s = advList[0]; if (!s) return '<p>Nothing urgent. Keep building.</p>';
  let h = `<div class="st-from"><span class="st-av" style="--h:${TONE[s.tone]}">${s.tone === 'bad' ? '!' : '→'}</span><span><b>Next step</b><br>${s.tone === 'bad' ? 'Needs you now' : s.tone === 'warn' ? 'Worth doing soon' : 'A good move right now'}</span></div><h3>${esc(s.title)}</h3><p>${esc(s.how)}</p>${s.xp ? `<span class="st-rw">+${s.xp} XP when it's done</span>` : ''}
    <div class="st-row">${s.go ? `<button class="pri" data-st="advgo" data-b="0">${esc(s.go.label)}</button>` : ''}</div>`;
  if (advList.length > 1) h += `<div class="st-more"><small>Also worth doing</small>${advList.slice(1, 6).map((x, i) => `<button data-st="advgo" data-b="${i + 1}"><span class="st-av" style="--h:${TONE[x.tone]}">${x.tone === 'bad' ? '!' : '→'}</span><span>${esc(x.title)}</span></button>`).join('')}</div>`;
  h += checklistHTML();
  const a = G.S.adv; h += `<div class="st-more"><small>${a && a.done ? `${a.done} next step${a.done === 1 ? '' : 's'} done so far` : 'Each step you clear pays a little XP.'}</small><div class="st-row"><button data-st="advoff" title="You can turn tips back on from the menu">Hide tips</button></div></div>`;
  return h;
}
function goAdv(i) {
  const s = advList[i]; if (!s || !s.go) return;
  closePop();
  if (s.go.kind === 'gps') UI.gpsTo(s.go.id);
  else if (s.go.kind === 'app') { UI.setMode('desk'); deskJump(s.go.id, s.go.focus || ''); }
  else if (s.go.id === 'sleep') { if (G.S.hour < 20) UI.toast('Too early for bed. Come back after 8 PM.'); else { UI.setMode('world'); UI.confirmSleep(); } }
}
export function initStory() {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  setInterval(() => {
    if (!G.S || $('#s-game')?.hidden) return;
    if (G.S.story) A.checkStory();
    try { advList = A.advisorTick(); } catch (e) { advList = []; }
    renderChip(); menuLabel();
  }, 1000);
}
export function storyRefresh() { chipKey = ''; renderChip(); menuLabel(); }
