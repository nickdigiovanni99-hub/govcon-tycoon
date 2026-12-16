// Street events: now and then a passer-by stops you for a few seconds of D.C. life. A speech bubble over their
// head, a small card with the keys to press and a timer bar. Quick, skippable, and every outcome goes through
// the sim (rep, energy, personal cash, relationships, intel) with a log line so you see what it did.
// Rules: never in the first minute in the city, never more than once every two game hours, mostly on foot
// (a stopped car gets the occasional knock on the window).
import * as THREE from 'three';
import * as A from '../../api';
import type { City3D } from '../city3d';
import type { OnFoot } from './onfoot';

const S = () => (A as any).G.S;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const QTE_KEYS = ['H', 'J', 'K', 'L', 'U', 'I', 'O', 'Y', 'N', 'V', 'X', 'C', 'T'];   // nothing else in the city uses these

// ---------- effects: everything goes through the sim ----------
const fx = {
  rep(d: number) { const s = S(); s.rep = clamp(s.rep + d, 0, 100); },
  energy(d: number) { const s = S(); s.energy = clamp(s.energy + d, 0, s.maxEnergy); },
  /** Personal money out (the company covers it if your wallet is empty). */
  pay(amt: number, why: string) { return (A as any).payPersonal(amt, why); },
  minutes(m: number) { (A as any).advance(m); },
  office() { return pick((A as any).BUYERS.filter((b: any) => !b.city)) as any; },
  prime() { return pick((A as any).PRIME_PROFILES) as any; },
};
// the card shows the outcome; the log keeps it (bad news also pops a toast so it can't be missed)
function done(text: string, kind: '' | 'good' | 'bad' = '') { A.log(text, kind); if (kind === 'bad') A.toast(text, 'bad'); (A as any).changed(); return text; }

interface Choice { label: string; run: () => string }
interface Ev {
  id: string; car?: boolean; title: string; line: string; who: string;
  /** quick-time: press `key` before the bar runs out */
  qte?: { prompt: string; time: number; hit: () => string; miss: () => string };
  /** pick 1, 2 or 3; when the bar runs out the last choice happens */
  choices?: Choice[]; time?: number;
}
// The cast. Each builds a fresh event so numbers and names vary.
const EVENTS: (() => Ev)[] = [
  () => recruitEv(false),
  () => ({ id: 'binders', who: 'Contracting staffer', title: 'Binder avalanche', line: 'Oh no. Oh no no no. That was Section L.',
    qte: { prompt: 'Help pick them up', time: 2.6,
      hit: () => { const b = fx.office(); fx.energy(-3); fx.rep(0.5); (A as any).addRel(b.id, 2); return done(`You helped a ${b.short} staffer restack fourteen binders of RFP. They noticed your lanyard. Rep up, relationship with ${b.short} +2, energy -3.`, 'good'); },
      miss: () => done('Four hundred pages of Section M blow down the avenue. You keep walking. Somewhere, an evaluator sighs.') } }),
  () => { const p = fx.prime(); return { id: 'lobbyist', car: true, who: 'Lobbyist', title: 'Cornered by a lobbyist', line: `Got ninety seconds? ${p.co} is building a coalition. Very exclusive. Very teaming.`,
    time: 6, choices: [
      { label: 'Hear the pitch (energy -5)', run: () => { fx.energy(-5); if (Math.random() < 0.55) { (A as any).addPrel(p.co, 4); return done(`The pitch was mostly acronyms, but ${p.exec}'s people at ${p.co} now know your name. Partner relationship +4, energy -5.`, 'good'); } return done('Nine minutes on a "transformational synergy vehicle." Nothing came of it. Energy -5.'); } },
      { label: 'Trade cards', run: () => { S().contacts = (S().contacts || 0) + 1; return done('You traded business cards. His is heavier than yours, which you will think about all day. Contacts +1.'); } },
      { label: '"Running late for a meeting"', run: () => done('You were not running late for a meeting. He knows. You know. Everyone in D.C. knows.') },
    ] }; },
  () => ({ id: 'tourist', who: 'Tourist', title: 'Lost tourist', line: 'Excuse me! Which way to the big pointy monument?',
    time: 6, choices: [
      { label: 'Point the right way', run: () => { fx.energy(2); return done('You pointed at the obelisk. It is very tall. They thanked you anyway. A small glow of civic pride: energy +2.'); } },
      { label: 'Walk them partway (energy -4, 15 min)', run: () => { fx.energy(-4); fx.minutes(15); fx.rep(0.5); return done('You walked them two blocks and explained the Federal Acquisition Regulation on the way. They tipped you a souvenir pin. Rep up a little, energy -4.', 'good'); } },
      { label: '"Sorry, not from here"', run: () => done('You have lived here eleven years. The tourist finds it on their phone.') },
    ] }),
  () => ({ id: 'pickpocket', who: 'Stranger', title: 'Bump on the sidewalk', line: 'Whoa, sorry pal, my bad—',
    qte: { prompt: 'Grab your wallet', time: 1.5,
      hit: () => { fx.energy(-2); return done('You clamp a hand on your wallet before it leaves. He mumbles something about a lost dog and vanishes. Energy -2, wallet intact.', 'good'); },
      miss: () => { const amt = 40 + Math.round(Math.random() * 80); fx.pay(amt, 'Pickpocketed on the street'); return done(`Your wallet is ${A.money(amt)} lighter. The cards are still there. He was, at least, a professional.`, 'bad'); } } }),
  () => ({ id: 'colleague', car: true, who: 'Former colleague', title: 'An old colleague', line: 'No way! You left to start your own shop, right? We should talk.',
    time: 7, choices: [
      { label: 'Grab a quick coffee (energy -6, $6, 30 min)', run: () => { const b = fx.office(); fx.energy(-6); fx.pay(6.25, 'Coffee with a former colleague'); fx.minutes(30); (A as any).addRel(b.id, 5); const tip = (A as any).learnIntel(b.id); return done(`Over coffee they mention an opening at ${b.short}. Relationship +5.${tip || ''}`, 'good'); } },
      { label: 'Swap numbers', run: () => { S().contacts = (S().contacts || 0) + 1; return done('Numbers swapped. You promise to "circle back." You might even mean it. Contacts +1.'); } },
      { label: 'Pretend you didn\'t see them', run: () => done('You squint at your phone until they pass. Smooth. Very smooth.') },
    ] }),
  () => ({ id: 'foodtruck', who: 'Food truck', title: 'Food truck window', line: 'Half-smoke, chili, onions. Last one before the lunch rush!',
    time: 6, choices: [
      { label: 'Half-smoke ($9, energy +12)', run: () => { fx.pay(9, 'Half-smoke from a food truck'); fx.energy(12); return done('A half-smoke with everything. Your shirt survives, barely. Energy +12, $9.', 'good'); } },
      { label: 'Just a coffee ($4, energy +5)', run: () => { fx.pay(4, 'Food truck coffee'); fx.energy(5); return done('Food truck coffee: hot, brown, technically coffee. Energy +5, $4.'); } },
      { label: 'Keep walking', run: () => done('You resist. Your stomach files a formal protest.') },
    ] }),
  () => ({ id: 'protest', who: 'March marshal', title: 'March on the avenue', line: 'Street\'s closed, folks! Permitted march coming through!',
    time: 6, choices: [
      { label: 'Wait it out (20 min)', run: () => { fx.minutes(20); return done('Twenty minutes of chanting about appropriations. You learned three new rhymes for "continuing resolution."'); } },
      { label: 'Detour around the block (energy -3)', run: () => { fx.energy(-3); fx.minutes(6); return done('You loop around the block, past two more marches and one very confused tour group. Energy -3.'); } },
      { label: 'March along for a block', run: () => { fx.energy(-4); if (Math.random() < 0.5) { fx.rep(1); return done('A news crew films you chanting "Small business, fair shake!" It plays well. Rep +1, energy -4.', 'good'); } fx.rep(-1); return done('A news crew films you chanting the wrong march\'s slogan. Rep -1, energy -4.', 'bad'); } },
    ] }),
  () => ({ id: 'reporter', car: true, who: 'Reporter', title: 'Reporter with a mic', line: 'Quick quote for Federal Week? How\'s the contracting climate?',
    time: 6, choices: [
      { label: '"Small business is the backbone of the mission."', run: () => { fx.rep(1); return done('Safe, quotable, a little boring. It runs on page six. Rep +1.', 'good'); } },
      { label: 'A spicy take on lowest-price awards', run: () => { if (Math.random() < 0.5) { fx.rep(3); return done('Your take goes viral among contracting officers. Three of them forward it to their bosses. Rep +3.', 'good'); } fx.rep(-2); return done('Your take goes viral among contracting officers, for the wrong reasons. Rep -2.', 'bad'); } },
      { label: '"No comment."', run: () => done('"No comment." The reporter looks crushed. Somewhere an editor cuts the paragraph.') },
    ] }),
];

type Ped = any;
// Street recruiting: anyone on the sidewalk might do the work an open contract seat needs. 'pitch' is you walking up (T);
// 'jobseeker' is them hearing you run a contracting shop.
function recruitEv(pitch: boolean): Ev {
  const a = A as any, gaps = a.staffingGaps() as { c: any; fn: string; short: number }[];
  const g = gaps.length ? gaps[Math.floor(Math.random() * Math.min(3, gaps.length))] : null;
  const c = a.streetCandidate(g ? g.fn : undefined), fnName = a.FUNCTIONS[c.fn].name.toLowerCase(), title = a.titleOf(c);
  const sal = a.money(c.salary), lines = pitch
    ? [`Me? I'm a ${title.toLowerCase()}, actually. Between gigs. Why, are you hiring?`, `I do ${fnName} work. Contracting? Tell me more.`, `Funny you ask. My program just got cut in the CR.`]
    : [`Sorry, are you the one starting a contracting firm? I'm a ${title.toLowerCase()} looking for my next seat.`, `I overheard you on the phone. I do ${fnName}, ${c.clearance === 'None' ? 'no clearance yet' : 'Secret clearance'}. Any openings?`];
  const ch: Choice[] = [];
  if (g) ch.push({ label: `Hire for ${g.c.title.slice(0, 34)} (${sal}/yr, skill ${c.skill}, 20 min)`, run: () => { fx.minutes(20); fx.energy(-4); const err = a.hireOffStreet(c, g.c.id); return err ? done(err, 'bad') : done(`${c.name} shakes on it. They start on ${g.c.title} tomorrow.`, 'good'); } });
  else ch.push({ label: `Hire them now for the bench (${sal}/yr, skill ${c.skill})`, run: () => { fx.minutes(20); fx.energy(-4); const err = a.hireOffStreet(c, null); return err ? done(err, 'bad') : done(`${c.name} is on the team. They're on the bench until a seat opens.`, 'good'); } });
  ch.push({ label: 'Take their résumé (shows up in Hiring)', run: () => { c.met = true; const S = a.G.S; S.candidates = [c, ...S.candidates]; return done(`${c.name}'s résumé is in your Hiring app, marked as met.`); } });
  ch.push({ label: 'Not right now', run: () => done(pitch ? 'You wish them luck and keep walking.' : 'You say you\'ll keep them in mind. You probably won\'t.') });
  return { id: pitch ? 'pitch' : 'jobseeker', who: title, title: pitch ? 'You pitch a stranger' : 'A job seeker', line: pick(lines), time: 10, choices: ch };
}
export class StreetEvents {
  c3: City3D; foot: OnFoot;
  ev: Ev | null = null; npc: Ped | null = null; t = 0; tMax = 1; key = ''; result = ''; resT = 0;
  inCity = 0; walkT = 0; stopT = 0; lastId = '';
  box: HTMLDivElement | null = null; bubble: HTMLDivElement | null = null;
  constructor(c3: City3D, foot: OnFoot) {
    this.c3 = c3; this.foot = foot;
    addEventListener('keydown', e => this.onKey(e), true);
  }
  /** A fresh arrival in the city: the one-minute grace period starts now. */
  reset() { this.inCity = 0; this.walkT = 0; this.stopT = 0; this.end(true); }
  get busy() { return !!this.ev; }
  gameH() { const s = S(); return s.day * 24 + s.hour; }
  /** Called once a frame after the people have moved. */
  last = 0;
  update(_dt: number, o: { onFoot: boolean; carSpeed: number; paused: boolean }) {
    // real seconds, not the frame loop's capped dt: a quick-time window has to mean the same on a slow GPU
    const now = performance.now(), dt = this.last ? Math.min(0.25, (now - this.last) / 1000) : 0; this.last = now;
    if (this.ev) { this.step(dt, o.paused); return; }
    if (o.paused) return;
    this.inCity += dt;
    if (o.onFoot) { if (this.foot.speed > 0.3) this.walkT += dt; this.stopT = 0; }
    else this.stopT = o.carSpeed < 0.5 ? this.stopT + dt : 0;
    const s = S(); if (!s || s.busy) return;
    const last = s.streetEvAt ?? -1e9;
    if (this.inCity < 60 || this.gameH() - last < 2) return;
    // on foot: after a couple of minutes of walking, about one in forty chance a second; in a stopped car, rarely
    const chance = o.onFoot ? (this.walkT > 100 ? dt / 40 : 0) : (this.stopT > 6 ? dt / 500 : 0);
    if (Math.random() < chance) this.start(!o.onFoot);
  }
  /** Start an event now (also used by tests: window.__c3.events.start()). */
  start(inCar = false, id?: string) {
    const who = inCar ? this.c3.st : this.foot;
    if (!id && !inCar && (A as any).staffingGaps().length && Math.random() < 0.35) id = 'jobseeker';   // open seats: people find you
    const list = id === 'pitch' ? [recruitEv(true)] : EVENTS.map(f => f()).filter(e => (!inCar || e.car) && e.id !== this.lastId && (!id || e.id === id));
    if (!list.length) return false;
    // the speaker: the nearest pedestrian a few steps away
    let best: Ped = null, bd = 16;
    for (const p of this.c3.peds as Ped[]) { if (!p.on) continue; const q = p.o.position, d = Math.hypot(q.x - who.x, q.z - who.z); if (d > 1.2 && d < bd) { bd = d; best = p; } }
    if (!best) best = this.summon(who);
    if (!best) return false;
    const ev =list[Math.floor(Math.random() * list.length)];
    this.ev = ev; this.npc = best; this.lastId = ev.id; this.result = ''; this.resT = 0; this.walkT = 0;
    S().streetEvAt = this.gameH();
    this.tMax = this.t = ev.qte ? ev.qte.time + 0.9 : (ev.time || 6);   // a beat to read before a quick-time key counts down
    this.key = ev.qte ? pick(QTE_KEYS) : '';
    // stop them, turn them to you, and let them talk with their hands
    best.pause = 1e9; best.v = 0; if (best.mo) best.mo.stance('Talk');
    if (!inCar) { this.foot.talking = this.t + 3; this.foot.faceTo(best.o.position.x, best.o.position.z); }
    this.render(); (A as any).changed();
    // if you leave the street mid-conversation (a door, the desk, bed), the moment passes
    const watch = () => { if (!this.ev) return; const sc = S() && S().scene; if (sc !== 'city') { this.end(); return; } requestAnimationFrame(watch); };
    requestAnimationFrame(watch);
    return true;
  }
  /** Nobody close by: bring an off-screen walker round the nearest block so they come up to you. */
  summon(who: { x: number; z: number }): Ped | null {
    const c3 = this.c3, Gd = c3.map.grid, peds = c3.peds as Ped[];
    const blocks = (c3 as any).pedBlocks as { i: number; j: number }[]; if (!blocks || !blocks.length) return null;
    let bb: any = null, bd = 1e9;
    for (const b of blocks) { const cx = Gd.road + b.i * Gd.pitch + Gd.block / 2, cz = Gd.road + b.j * Gd.pitch + Gd.block / 2, d = Math.max(Math.abs(cx - who.x), Math.abs(cz - who.z)); if (d < bd) { bd = d; bb = b; } }
    if (!bb || bd > Gd.block / 2 + 14) return null;
    const v = new THREE.Vector3(), seen = (p: Ped) => { if (!p.on) return false; v.copy(p.o.position).project(c3.cam); return v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; };
    const p = peds.find(q => !seen(q) && q.pause <= 0) || null; if (!p) return null;
    p.x0 = Gd.road + bb.i * Gd.pitch + 1.6; p.z0 = Gd.road + bb.j * Gd.pitch + 1.6;
    // the point on the block's sidewalk loop closest to you, then a few steps along it
    let bt = 0, bdd = 1e9;
    for (let t = 0; t < p.B * 4; t += 0.5) { p.t = t; const q = c3.pedAt(p), d = Math.hypot(q.x - who.x, q.z - who.z); if (d < bdd) { bdd = d; bt = t; } }
    if (bdd > 14) return null;
    p.t = bt + 3.5 * (Math.random() < 0.5 ? 1 : -1); const q = c3.pedAt(p);
    p.on = true; p.o.visible = true; p.o.position.set(q.x, 0.2, q.z);
    return p;
  }
  step(dt: number, paused: boolean) {
    const p = this.npc;
    if (p) {
      const who = this.foot.active ? this.foot : this.c3.st; p.o.rotation.y = Math.atan2(who.x - p.o.position.x, who.z - p.o.position.z);
      // swing the walking camera round behind you so the speaker is in view
      if (this.foot.active && this.foot.talking > 0) { const want = Math.atan2(p.o.position.z - this.foot.z, p.o.position.x - this.foot.x) + 0.25; let d = want - this.foot.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.foot.yaw += d * Math.min(1, dt * 4); this.foot.faceTo(p.o.position.x, p.o.position.z); }
    }
    if (this.result) { this.resT -= dt; if (this.resT <= 0) this.end(); else this.place(); return; }
    if (!paused) this.t -= dt;
    // walked or drove off: the moment passes
    if (p) { const who = this.foot.active ? this.foot : this.c3.st, d = Math.hypot(p.o.position.x - who.x, p.o.position.z - who.z); if (d > 22) { this.resolve(-1); return; } }
    if (this.t <= 0) { this.resolve(-1); return; }
    this.render();
  }
  /** -1: time ran out, 0..2: a choice, 9: the quick-time key */
  resolve(i: number) {
    const ev = this.ev; if (!ev || this.result) return;
    let r = '';
    if (ev.qte) r = i === 9 ? ev.qte.hit() : ev.qte.miss();
    else if (ev.choices) r = ev.choices[i < 0 ? ev.choices.length - 1 : i].run();
    this.result = r || '…'; this.resT = 3.2; this.foot.talking = Math.min(this.foot.talking, 1.2);
    this.render();
  }
  end(silent = false) {
    const p = this.npc;
    if (p) { p.pause = 0.01; if (p.mo) p.mo.stance('Idle'); }
    this.ev = null; this.npc = null; this.result = '';
    if (this.box) this.box.hidden = true; if (this.bubble) this.bubble.hidden = true;
    if (!silent) this.foot.talking = 0;
  }
  onKey(e: KeyboardEvent) {
    if (!this.ev && (e.key === 't' || e.key === 'T') && this.foot.active && !(e.target as any)?.matches?.('input,select,textarea')) {
      // walk up to the nearest passer-by and ask what they do
      const near = (this.c3.peds as Ped[]).some(p => p.on && Math.hypot(p.o.position.x - this.foot.x, p.o.position.z - this.foot.z) < 6);
      if (near && this.start(false, 'pitch')) { e.preventDefault(); e.stopPropagation(); }
      else (A as any).toast('Walk up to someone on the sidewalk, then press T to ask what they do.');
      return;
    }
    if (!this.ev || this.result) return;
    if ((e.target as any)?.matches?.('input,select,textarea')) return;
    const k = e.key.length === 1 ? e.key.toUpperCase() : e.key;
    let i = -2;
    if (this.ev.qte && k === this.key && this.t <= this.tMax - 0.15) i = 9;
    else if (this.ev.choices && ['1', '2', '3'].includes(k) && +k <= this.ev.choices.length) i = +k - 1;
    if (i === -2) return;
    // these keys also set the game speed: swallow them while a choice is on screen
    e.preventDefault(); e.stopImmediatePropagation();
    this.resolve(i);
  }

  // ---------- drawing ----------
  ensureDom() {
    if (this.box) return;
    const host = document.querySelector('.worldwrap') || document.body;
    const css = document.createElement('style'); css.textContent = `
#streetEv{position:absolute;left:16px;bottom:76px;width:min(400px,60%);background:rgba(19,40,74,.94);color:#fff;border-radius:12px;padding:12px 14px 12px;font:14px "Public Sans",Inter,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.4);z-index:6}
#streetEv[hidden],#streetBubble[hidden]{display:none}
#streetEv h4{margin:0 0 6px;font:700 12px "Public Sans",sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#e9c766}
#streetEv .se-row{display:flex;align-items:center;justify-content:flex-start;gap:9px;margin:6px 0;line-height:1.3;text-align:left}
#streetEv .se-row[data-i]:hover span{text-decoration:underline}
#streetEv kbd{display:inline-block;min-width:24px;text-align:center;background:#fff;color:#13284a;border-radius:6px;padding:3px 7px;font:800 13px "Public Sans",sans-serif}
#streetEv kbd.big{font-size:18px;min-width:34px;padding:5px 9px;animation:sePulse .5s infinite alternate}
@keyframes sePulse{from{transform:scale(1)}to{transform:scale(1.12)}}
#streetEv .se-bar{height:6px;border-radius:3px;background:rgba(255,255,255,.15);margin-top:10px;overflow:hidden;padding:0;border:0}
#streetEv .se-bar i{display:block;height:6px;background:#c9a23a;border-radius:3px}
#streetEv .se-bar i.hot{background:#e0573c}
#streetEv .se-res{line-height:1.4}
#streetBubble{position:absolute;max-width:260px;background:#fff;color:#17202b;border-radius:14px;padding:8px 12px;font:600 13.5px "Public Sans",sans-serif;line-height:1.3;box-shadow:0 6px 18px rgba(0,0,0,.3);transform:translate(-50%,-100%);pointer-events:none;z-index:5}
#streetBubble:after{content:"";position:absolute;left:50%;bottom:-8px;margin-left:-8px;border:8px solid transparent;border-bottom:0;border-top-color:#fff}
#streetBubble b{display:block;font:700 11px "Public Sans",sans-serif;color:#6a7686;text-transform:uppercase;letter-spacing:.06em;margin-bottom:2px}`;
    document.head.appendChild(css);
    this.box = document.createElement('div'); this.box.id = 'streetEv'; this.box.hidden = true; host.appendChild(this.box);
    this.box.addEventListener('click', ev => { const b = (ev.target as HTMLElement).closest('[data-i]') as HTMLElement | null; if (b) this.resolve(+b.dataset.i!); });
    this.bubble = document.createElement('div'); this.bubble.id = 'streetBubble'; this.bubble.hidden = true; host.appendChild(this.bubble);
  }
  render() {
    const ev = this.ev; if (!ev) return; this.ensureDom();
    const box = this.box!, esc = (t: string) => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as any)[c]);
    let html = `<h4>${esc(ev.title)}</h4>`;
    if (this.result) html += `<div class="se-res">${esc(this.result)}</div>`;
    else {
      if (ev.qte) html += `<div class="se-row"><kbd class="big">${this.key}</kbd><span>${esc(ev.qte.prompt)}, quick!</span></div>`;
      else html += ev.choices!.map((c, i) => `<div class="se-row" data-i="${i}" style="cursor:pointer"><kbd>${i + 1}</kbd><span>${esc(c.label)}</span></div>`).join('');
      const f = Math.max(0, this.t / this.tMax);
      html += `<div class="se-bar"><i class="${f < 0.3 ? 'hot' : ''}" style="width:${(f * 100).toFixed(1)}%"></i></div>`;
    }
    if (box.innerHTML !== html) box.innerHTML = html;
    box.hidden = false;
    const b = this.bubble!, bh = `<b>${esc(ev.who)}</b>${esc(ev.line)}`; if (b.innerHTML !== bh) b.innerHTML = bh;
    this.place();
  }
  /** Keep the speech bubble over the speaker's head. */
  place() {
    const b = this.bubble, p = this.npc; if (!b || !p) return;
    const cv = this.c3.renderer.domElement, host = b.parentElement!, r = cv.getBoundingClientRect(), hr = host.getBoundingClientRect();
    const v = new THREE.Vector3(p.o.position.x, p.o.position.y + 2.05, p.o.position.z).project(this.c3.cam);
    if (v.z > 1 || Math.abs(v.x) > 1.2 || Math.abs(v.y) > 1.2) { b.hidden = true; return; }
    b.hidden = false;
    b.style.left = (r.left - hr.left + (v.x + 1) / 2 * r.width) + 'px';
    b.style.top = (r.top - hr.top + (1 - v.y) / 2 * r.height) + 'px';
  }
}
