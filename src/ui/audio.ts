// @ts-nocheck
// GovCon Tycoon: sound. Recorded samples (CC0: Kenney interface and impact sounds, Lumea/Freesound keystrokes,
// packed in assets/sfx.json) for clicks, doors, footsteps and office typing; Web Audio synthesis for the car
// engine, tyre squeal, city and office room tone, and the chimes for good and bad news.

const KEY = 'govcon-sound';
const A = { ctx: null, master: null, bus: null, on: localStorage.getItem(KEY) !== 'off', vol: 0.55, scene: '', layers: {}, noise: null };
// Mixer: master plus effects, ambience and music channels (0..1 each), saved in localStorage 'govcon-vol'.
const VKEY = 'govcon-vol', VDEF = { master: 0.8, sfx: 1, amb: 0.9, music: 0.55 };
const V = (() => { try { return { ...VDEF, ...JSON.parse(localStorage.getItem(VKEY) || '{}') }; } catch { return { ...VDEF }; } })();
export function getVol(ch) { return V[ch] ?? 1; }
export function setVol(ch, v) {
  V[ch] = Math.max(0, Math.min(1, +v || 0)); try { localStorage.setItem(VKEY, JSON.stringify(V)); } catch { /* ignore */ }
  if (!A.ctx) return; const t = A.ctx.currentTime;
  if (ch === 'master') A.master.gain.setTargetAtTime(A.on ? A.vol * V.master * 1.25 : 0, t, 0.05); else if (A.bus && A.bus[ch]) A.bus[ch].gain.setTargetAtTime(V[ch], t, 0.05);
}
/** The music channel (src/ui/music.ts), or null while sound is off or locked. */
export function musicBus() { return A.on && ensure() && A.ctx.state === 'running' ? { ctx: A.ctx, out: A.bus.music } : null; }

function ensure() {
  if (A.ctx || !A.on) return A.ctx;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  A.ctx = new AC();
  A.master = A.ctx.createGain(); A.master.gain.value = A.vol * V.master * 1.25;
  A.bus = {}; for (const ch of ['sfx', 'amb', 'music']) { const g = A.ctx.createGain(); g.gain.value = V[ch]; g.connect(A.master); A.bus[ch] = g; }
  const comp = A.ctx.createDynamicsCompressor(); A.master.connect(comp); comp.connect(A.ctx.destination);
  // a shared buffer of brown-ish noise for ambience
  const len = A.ctx.sampleRate * 3, buf = A.ctx.createBuffer(1, len, A.ctx.sampleRate), d = buf.getChannelData(0);
  let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
  A.noise = buf;
  loadSamples();
  return A.ctx;
}
export function soundOn() { return A.on; }
/** The shared audio graph for the 3D city ambience (src/ui/c3/ambience.ts): null while sound is off or locked. cityScale ducks the generic city bed. */
export function audioBus() { return A.on && ensure() && A.ctx.state === 'running' ? { ctx: A.ctx, master: A.bus.amb, sfx: A.bus.sfx, noise: A.noise } : null; }
export function setCityBedScale(v) { A.cityScale = v; }
export function setSound(on) {
  A.on = on; localStorage.setItem(KEY, on ? 'on' : 'off');
  if (!on && A.ctx) { A.master.gain.setTargetAtTime(0, A.ctx.currentTime, 0.05); }
  if (on) { ensure(); if (A.ctx) { A.ctx.resume(); A.master.gain.setTargetAtTime(A.vol * V.master * 1.25, A.ctx.currentTime, 0.05); } }
}
// browsers only allow audio after a gesture
export function unlockAudio() { if (!A.on) return; ensure(); if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume(); }

function noiseSrc() { const s = A.ctx.createBufferSource(); s.buffer = A.noise; s.loop = true; s.loopStart = Math.random(); s.start(0, Math.random() * 2); return s; }
function gain(v, to) { const g = A.ctx.createGain(); g.gain.value = v; g.connect(to || A.bus.sfx); return g; }
function filt(type, f, q = 0.7) { const b = A.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }

// ---------- one-shots ----------
function tone(freq, t0, dur, type = 'sine', vol = 0.15, to) {
  const o = A.ctx.createOscillator(), g = gain(0, to); o.type = type; o.frequency.value = freq; o.connect(g);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
  o.start(t0); o.stop(t0 + dur + 0.05);
}
export function sfx(name) {
  if (!A.on || !ensure() || A.ctx.state !== 'running') return;
  const t = A.ctx.currentTime;
  if (name === 'click') { if (!play('click', 0.35)) tone(1800, t, 0.035, 'triangle', 0.035); }
  else if (name === 'select') { play('select', 0.35); }
  else if (name === 'door') { if (!play('door', 0.35) && !play('open', 0.4)) { const s = noiseSrc(), f = filt('lowpass', 500), g = gain(0); s.connect(f); f.connect(g); g.gain.setValueAtTime(0.0, t); g.gain.linearRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4); s.stop(t + 0.45); } play('close', 0.3, 0, 1, 0.35); }
  else if (name === 'good') { play('good', 0.3); tone(784, t, 0.35, 'sine', 0.05); tone(1175, t + 0.09, 0.45, 'sine', 0.045); } // recorded chime with a soft tonal tail
  else if (name === 'trophy') { [659, 880, 1319].forEach((f, i) => tone(f, t + i * 0.07, 0.5, 'sine', 0.07)); tone(1760, t + 0.24, 0.7, 'triangle', 0.03); } // a bright three-note sparkle for challenges and achievements
  else if (name === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.09, 0.6, 'triangle', 0.08)); }
  else if (name === 'bad') { if (!play('bad', 0.32)) { tone(330, t, 0.25, 'sine', 0.09); tone(262, t + 0.12, 0.35, 'sine', 0.08); } }
  else if (name === 'door') { const s = noiseSrc(), f = filt('lowpass', 500), g = gain(0); s.connect(f); f.connect(g); g.gain.setValueAtTime(0.0, t); g.gain.linearRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4); s.stop(t + 0.5); tone(140, t + 0.02, 0.18, 'sine', 0.12); }
  else if (name === 'bump') { tone(70, t, 0.3, 'sine', 0.3); const s = noiseSrc(), f = filt('lowpass', 900), g = gain(0); s.connect(f); f.connect(g); g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25); s.stop(t + 0.3); }
  else if (name === 'cash') { tone(2093, t, 0.12, 'square', 0.025); tone(2637, t + 0.06, 0.25, 'square', 0.022); }
  else if (name === 'horn') { const o1 = A.ctx.createOscillator(), o2 = A.ctx.createOscillator(), f = filt('lowpass', 1400), g = gain(0); o1.type = o2.type = 'sawtooth'; o1.frequency.value = 392; o2.frequency.value = 494; o1.connect(f); o2.connect(f); f.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.02); g.gain.setValueAtTime(0.05, t + 0.32); g.gain.linearRampToValueAtTime(0, t + 0.38); o1.start(t); o2.start(t); o1.stop(t + 0.4); o2.stop(t + 0.4); }
}

// ---------- minigame instruments ----------
// A pentatonic pluck per lane so hitting beats in the orals game plays a melody, a soft kick for the backing
// beat, and tiny key ticks for the typing race.
const PENTA = [392, 440, 523.25, 587.33, 659.25, 783.99, 880];
function live() { return A.on && ensure() && A.ctx.state === 'running'; }
export function mgNote(lane, perfect, step = 0) {
  if (!live()) return; const t = A.ctx.currentTime, f = PENTA[(lane + step) % PENTA.length] * (step % 14 >= 7 ? 2 : 1);
  tone(f, t, perfect ? 0.5 : 0.32, 'triangle', perfect ? 0.08 : 0.055); if (perfect) tone(f * 2, t, 0.25, 'sine', 0.025);
}
export function mgKick(accent) {
  if (!live()) return; const t = A.ctx.currentTime, o = A.ctx.createOscillator(), g = gain(0); o.type = 'sine';
  o.frequency.setValueAtTime(accent ? 120 : 95, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); o.connect(g);
  g.gain.setValueAtTime(accent ? 0.22 : 0.13, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.start(t); o.stop(t + 0.2);
}
export function mgHat() {
  if (!live()) return; const t = A.ctx.currentTime, s = noiseSrc(), f = filt('highpass', 7000), g = gain(0); s.connect(f); f.connect(g);
  g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05); s.stop(t + 0.07);
}
export function mgTick(bad) { if (!live()) return; const t = A.ctx.currentTime; if (bad) tone(180, t, 0.09, 'square', 0.03); else tone(2400 + Math.random() * 600, t, 0.025, 'triangle', 0.02); }
export function mgThud() { if (!live()) return; const t = A.ctx.currentTime; tone(60, t, 0.35, 'sine', 0.28); tone(90, t, 0.2, 'triangle', 0.08); }

// ---------- ambience beds ----------
// ---------- recorded samples ----------
const SMP = { buf: {} as Record<string, AudioBuffer[]>, loading: false };
function loadSamples() {
  if (SMP.loading || !A.ctx) return; SMP.loading = true;
  fetch('assets/sfx.json').then(r => r.json()).then(async (j) => {
    for (const [k, list] of Object.entries(j) as any) {
      SMP.buf[k] = [];
      for (const b64 of list) {
        const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        try { SMP.buf[k].push(await A.ctx.decodeAudioData(u.buffer)); } catch (e) { /* skip */ }
      }
    }
  }).catch(() => {});
}
/** Play one take of a sample group: a little random pitch and level so repeats never sound identical. */
function play(name, vol = 0.5, pan = 0, rate = 1, when = 0, to = null) {
  const list = SMP.buf[name]; if (!list || !list.length || !A.ctx) return false;
  const s = A.ctx.createBufferSource(); s.buffer = list[Math.floor(Math.random() * list.length)];
  s.playbackRate.value = rate * (0.96 + Math.random() * 0.08);
  const g = gain(vol * (0.85 + Math.random() * 0.3), to || A.bus.sfx);
  if (pan && A.ctx.createStereoPanner) { const p = A.ctx.createStereoPanner(); p.pan.value = pan; s.connect(p); p.connect(g); } else s.connect(g);
  s.start(A.ctx.currentTime + when); return true;
}
export function footstep(surface = 'carpet') { if (!live()) return; play('step_' + surface, 0.22); }
function bed(name, build, ch = 'amb') {
  if (A.layers[name]) return A.layers[name];
  const out = gain(0, A.bus[ch]); const L = { out, ...build(out) }; A.layers[name] = L; return L;
}
function cityBed() {
  return bed('city', (out) => {
    const s = noiseSrc(), lp = filt('lowpass', 420); s.connect(lp); lp.connect(out);
    const s2 = noiseSrc(), bp = filt('bandpass', 1400, 0.4), g2 = gain(0.12, out); s2.connect(bp); bp.connect(g2);
    return { next: 0 };
  });
}
function officeBed() {
  return bed('office', (out) => {
    // HVAC hum plus a murmur of voices (band-passed noise with a slow wobble)
    const s = noiseSrc(), lp = filt('lowpass', 220); s.connect(lp); lp.connect(gain(0.5, out));
    const v = noiseSrc(), bp = filt('bandpass', 520, 1.8), vg = gain(0.0, out); v.connect(bp); bp.connect(vg);
    const lfo = A.ctx.createOscillator(), lg = A.ctx.createGain(); lfo.frequency.value = 0.37; lg.gain.value = 0.16; lfo.connect(lg); lg.connect(vg.gain); lfo.start();
    vg.gain.value = 0.07;
    // typing reaches you through the room: a gentle low-pass and a separate level for the keystrokes
    const keys = filt('lowpass', 5200); keys.connect(gain(1, out));
    return { next: 0, keys, typists: [] };
  });
}
function rainBed() {
  return bed('rain', (out) => { const s = noiseSrc(), hp = filt('highpass', 900), lp = filt('lowpass', 6000); s.connect(hp); hp.connect(lp); lp.connect(out); return {}; });
}
function engine() {
  return bed('engine', (out) => {
    const o = A.ctx.createOscillator(), o2 = A.ctx.createOscillator(); o.type = 'sawtooth'; o2.type = 'square';
    const lp = filt('lowpass', 380, 1.2), g = gain(0.5, out), g2 = gain(0.18, out);
    o.connect(lp); lp.connect(g); o2.connect(g2); o.start(); o2.start();
    const sq = noiseSrc(), sbp = filt('bandpass', 2600, 6), sg = gain(0, A.bus.sfx); sq.connect(sbp); sbp.connect(sg);
    return { o, o2, lp, sg };
  }, 'sfx');
}
function setLevel(L, v, tc = 0.4) { if (L) L.out.gain.setTargetAtTime(v, A.ctx.currentTime, tc); }

// Called every frame with where you are and, in the city, your car.
export function audioTick(where, info) {
  if (!A.on || !A.ctx || A.ctx.state !== 'running') return;
  const t = A.ctx.currentTime, hour = info.hour ?? 12;
  const inCity = where === 'city', inOffice = where === 'office' || where === 'agency' || where === 'coffee';
  // city: louder in the day, a quiet hush at night
  const cityVol = (inCity ? (hour >= 7 && hour < 20 ? 0.22 : 0.1) : (where === 'street' ? 0.16 : 0)) * (inCity ? A.cityScale ?? 1 : 1);
  if (cityVol || A.layers.city) setLevel(cityBed(), cityVol);
  if (inOffice || A.layers.office) setLevel(officeBed(), inOffice ? (info.people ? Math.min(0.34, 0.08 + info.people * 0.02) : 0.06) : 0);
  if (inCity && A.layers.city) {
    const L = A.layers.city;
    if (t > L.next) { L.next = t + 6 + Math.random() * 14; if (hour >= 7 && hour < 22 && Math.random() < 0.45) setTimeout(() => sfx('horn'), Math.random() * 400); }
  }
  if (inOffice && A.layers.office && info.people) {
    const L = A.layers.office;
    // a few people typing in bursts at their own pace, each from their own side of the room
    const want = Math.min(4, Math.ceil(info.people / 4));
    while (L.typists.length < want) L.typists.push({ pan: Math.random() * 1.4 - 0.7, vol: 0.18 + Math.random() * 0.25, next: t + Math.random() * 3, left: 0, cps: 5 + Math.random() * 4 });
    L.typists.length = Math.min(L.typists.length, want);
    // now and then a desk phone rings somewhere across the room (a soft two-tone trill, twice), then someone picks up
    if (where === 'office' && info.people >= 4) { if (!L.ring) L.ring = t + 20 + Math.random() * 40;
      else if (t > L.ring) { L.ring = t + 35 + Math.random() * 70; for (let r = 0; r < 2; r++) for (let i = 0; i < 10; i++) tone(i % 2 ? 1180 : 940, t + r * 1.6 + i * 0.05, 0.06, 'sine', 0.012); } }
    for (const p of L.typists) {
      if (t < p.next) continue;
      if (p.left <= 0) { p.left = 6 + Math.floor(Math.random() * 30); p.next = t + 1.5 + Math.random() * 6; continue; }
      p.left--; const r = Math.random(), k = p.left === 0 ? (r < 0.5 ? 'enter' : 'key') : r < 0.16 ? 'space' : 'key';
      play(k, p.vol * (k === 'key' ? 1 : 0.8), p.pan, 1, 0, L.keys);
      p.next = t + (1 / p.cps) * (0.55 + Math.random() * 0.9);
    }
  }
  // small room sounds: the coffee shop's espresso machine steams milk, gym weights clank back onto the rack
  if (where === 'coffee' || where === 'gym') { const L = (A.layers.amb ||= {});
    if (L.where !== where) { L.where = where; L.next = t + 4 + Math.random() * 10; }
    else if (t > L.next) {
      if (where === 'coffee') { L.next = t + 25 + Math.random() * 35; const n = noiseSrc(), f = filt('highpass', 2500), g = gain(0); n.connect(f); f.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.035, t + 0.3); g.gain.setValueAtTime(0.035, t + 2.4); g.gain.linearRampToValueAtTime(0, t + 3); n.stop(t + 3.1); }
      else { L.next = t + 6 + Math.random() * 14; const p0 = 0.7 + Math.random() * 0.6; tone(180 * p0, t, 0.25, 'square', 0.02); tone(410 * p0, t, 0.18, 'triangle', 0.03); tone(1270 * p0, t + 0.005, 0.12, 'sine', 0.015); const n = noiseSrc(), f = filt('bandpass', 1800, 2), g = gain(0); n.connect(f); f.connect(g); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); n.stop(t + 0.2); }
    } }
  if (info.rain || A.layers.rain) setLevel(rainBed(), inCity && info.rain ? 0.12 + info.rain * 0.22 : 0, 0.8);
  // the engine follows the car's speed; the handbrake squeals
  if (inCity && info.car) {
    const E = engine(), sp = Math.abs(info.car.v), top = info.top || 30;
    const r = sp / top;
    if (info.car.rpm) {
      // 3D city: real revs from the gearbox (firing note of a four-cylinder = rpm / 30 Hz), load opens the filter
      const rpm = info.car.rpm, thr = info.car.thr || 0, f = rpm / 30;
      E.o.frequency.setTargetAtTime(f, t, 0.04); E.o2.frequency.setTargetAtTime(f / 2, t, 0.04);
      E.lp.frequency.setTargetAtTime(240 + rpm * 0.12 + thr * 900, t, 0.06);
      setLevel(E, 0.06 + Math.min(1, rpm / 6500) * 0.07 + thr * 0.06, 0.08);
    } else {
      const gear = Math.min(4, Math.floor(r * 4.2)), inGear = r * 4.2 - gear;
      const f = 38 + 30 * gear * 0.35 + inGear * 55 + (info.gas ? 12 : 0);
      E.o.frequency.setTargetAtTime(f, t, 0.08); E.o2.frequency.setTargetAtTime(f / 2, t, 0.08);
      E.lp.frequency.setTargetAtTime(260 + r * 900 + (info.gas ? 300 : 0), t, 0.1);
      setLevel(E, 0.07 + r * 0.09 + (info.gas ? 0.04 : 0), 0.15);
    }
    E.sg.gain.setTargetAtTime(info.skid && sp > 5 ? 0.05 : 0, t, 0.05);
  } else if (A.layers.engine) { setLevel(A.layers.engine, 0, 0.2); A.layers.engine.sg.gain.setTargetAtTime(0, t, 0.05); }
}
