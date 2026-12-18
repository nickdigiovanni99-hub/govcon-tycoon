// @ts-nocheck
// GovCon Tycoon: music. A small generative score played live through Web Audio, so there is nothing to license
// and it never loops the same way twice. Each mood has its own key, tempo, chord progression and instruments:
//   title  warm pad and a slow arpeggio          desk   lo-fi electric piano, soft kick and brushed hat
//   day    brighter piano stabs over the city     night  pads and sparse piano, no drums
//   tense  pulsing bass for quick games and deadlines
// The mood follows what is on screen (checked twice a second). Changes crossfade at the next bar. Full-screen
// minigames with their own beat (Orals) mute the score. Volume is the Music channel in the menu (audio.ts).
import { musicBus } from './audio';

const MOODS = {
  // root = MIDI note of the key; chords as semitone offsets from the root; bpm; swing (0..0.3)
  title: { root: 49, bpm: 76, swing: 0, prog: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]], pad: 0.05, ep: 0, arp: 0.022, drums: 0, bass: 0.05 },
  desk: { root: 53, bpm: 78, swing: 0.16, prog: [[0, 4, 7, 11], [-1, 2, 7, 10], [-3, 0, 5, 9], [-5, -1, 2, 7]], pad: 0.018, ep: 0.03, arp: 0, drums: 0.5, bass: 0.055 },
  day: { root: 48, bpm: 92, swing: 0.08, prog: [[0, 4, 7, 11], [-3, 0, 4, 9], [-7, -3, 0, 4], [-5, -1, 2, 5]], pad: 0.016, ep: 0.028, arp: 0.012, drums: 0.35, bass: 0.05 },
  night: { root: 45, bpm: 66, swing: 0, prog: [[0, 3, 7, 10, 14], [-4, 0, 3, 7], [-7, -4, 0, 3, 7], [-5, -2, 2, 5]], pad: 0.045, ep: 0.018, arp: 0, drums: 0, bass: 0.04 },
  tense: { root: 50, bpm: 118, swing: 0, prog: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -1, 2]], pad: 0.025, ep: 0, arp: 0.014, drums: 0.45, bass: 0.07 },
};
const M = { ctx: null, out: null, rev: null, mood: '', want: '', step: 0, bar: 0, next: 0, timer: 0, fade: null, mute: false, last: 0 };
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);

function impulse(ctx, secs = 2.6) {
  const len = Math.floor(ctx.sampleRate * secs), b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  return b;
}
function setup() {
  const b = musicBus(); if (!b) return false;
  if (M.ctx === b.ctx && M.out) return true;
  M.ctx = b.ctx; M.fade = b.ctx.createGain(); M.fade.gain.value = 0; M.fade.connect(b.out);
  const dry = b.ctx.createGain(); dry.gain.value = 0.8; dry.connect(M.fade);
  const conv = b.ctx.createConvolver(); conv.buffer = impulse(b.ctx); const wet = b.ctx.createGain(); wet.gain.value = 0.35; conv.connect(wet); wet.connect(M.fade);
  const lp = b.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; lp.connect(dry); lp.connect(conv);
  M.out = lp; return true;
}
function voice(type, f, t, dur, vol, att = 0.01, rel = 0.3, detune = 0) {
  const c = M.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = detune;
  o.connect(g); g.connect(M.out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att);
  g.gain.setTargetAtTime(0, t + Math.max(att, dur - rel), rel / 3); o.start(t); o.stop(t + dur + rel + 0.1);
}
// a soft electric piano: sine body plus a quick bell partial
function ep(f, t, dur, vol) { voice('sine', f, t, dur, vol, 0.006, 0.5); voice('sine', f * 2, t, 0.25, vol * 0.25, 0.003, 0.2); voice('triangle', f, t, dur * 0.6, vol * 0.2, 0.01, 0.4); }
function pad(f, t, dur, vol) { voice('triangle', f, t, dur, vol, dur * 0.35, dur * 0.4, -7); voice('sawtooth', f, t, dur, vol * 0.18, dur * 0.4, dur * 0.4, 6); }
function kick(t, vol) { const c = M.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); o.connect(g); g.connect(M.out); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25); o.start(t); o.stop(t + 0.3); }
function hat(t, vol) {
  const c = M.ctx, n = c.createBufferSource(), len = Math.floor(c.sampleRate * 0.05), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  n.buffer = b; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000; const g = c.createGain(); g.gain.value = vol;
  n.connect(hp); hp.connect(g); g.connect(M.out); n.start(t);
}

/** Schedule one eighth note of the current mood. */
function eighth(t, len) {
  const m = MOODS[M.mood]; if (!m) return;
  const s = M.step % 8, chord = m.prog[M.bar % m.prog.length], notes = chord.map(x => m.root + x), barLen = len * 8;
  if (s === 0) {
    if (m.pad) for (const n of notes) pad(hz(n), t, barLen * 1.02, m.pad / notes.length * 2);
    if (m.bass) voice('sine', hz(m.root + chord[0] - 24 + (chord[0] < -4 ? 12 : 0)), t, barLen * 0.48, m.bass, 0.01, 0.2);
  }
  if (s === 4 && m.bass && M.mood !== 'night') voice('sine', hz(m.root + chord[0] - 24 + (chord[0] < -4 ? 12 : 0) + (Math.random() < 0.3 ? 7 : 0)), t, barLen * 0.45, m.bass * 0.85, 0.01, 0.2);
  if (M.mood === 'tense' && m.bass && s % 2 === 1) voice('triangle', hz(m.root + chord[0] - 12), t, len * 0.8, m.bass * 0.35, 0.005, 0.08);
  // piano: a chord on 1 and on the "and" of 2, plus the odd melody note from the chord's pentatonic
  if (m.ep) {
    if (s === 0 || (s === 3 && Math.random() < 0.7)) for (const n of notes.slice(0, 4)) ep(hz(n + 12), t + Math.random() * 0.012, len * (s === 0 ? 2.6 : 1.6), m.ep / 3);
    if ((s === 5 || s === 6 || s === 7) && Math.random() < 0.35) { const pent = [0, 2, 4, 7, 9], n = m.root + 24 + pent[Math.floor(Math.random() * pent.length)] + (chord[0] < -4 ? -2 : 0); ep(hz(n), t, len * 1.8, m.ep * 0.55); }
  }
  if (m.arp) { const n = notes[(M.step + (M.bar % 2)) % notes.length] + 24; voice('triangle', hz(n), t, len * 1.4, m.arp, 0.004, 0.25); }
  if (m.drums) {
    if (s === 0 || (s === 5 && Math.random() < 0.5)) kick(t, 0.22 * m.drums);
    if (s === 4) hat(t, 0.06 * m.drums); // a brushed "snare"
    hat(t, (s % 2 ? 0.018 : 0.03) * m.drums);
  }
}
function pump() {
  if (!M.ctx || !M.mood) return;
  const m = MOODS[M.mood], len = 60 / m.bpm / 2, now = M.ctx.currentTime;
  if (M.next < now) M.next = now + 0.05;
  while (M.next < now + 0.35) {
    const sw = M.step % 2 ? m.swing * len : 0;
    eighth(M.next + sw, len); M.next += len; M.step++;
    if (M.step % 8 === 0) {
      M.bar++;
      if (M.want !== M.mood) { // change mood on the bar line: fade down, switch, fade up
        const t = M.next; M.fade.gain.setTargetAtTime(0, t - 0.6, 0.25);
        M.mood = M.want; M.bar = 0; if (!M.mood) return;
        M.fade.gain.setTargetAtTime(1, t + 0.1, 0.8);
      }
    }
  }
}
function moodNow(G) {
  const vis = (id) => { const e = document.getElementById(id); return e && !e.hidden; };
  if (vis('s-title') || vis('s-look') || vis('s-bg') || vis('s-start')) return 'title';
  if (vis('mg')) return ''; // full-screen minigames bring their own beat
  if (vis('qg')) return 'tense';
  const S = G && G.S; if (!S) return 'title';
  if (G.deskMode) return S.hour >= 20 || S.hour < 6 ? 'night' : 'desk';
  if (S.scene === 'city') return S.hour >= 19.5 || S.hour < 6 ? 'night' : 'day';
  return S.hour >= 21 || S.hour < 6 ? 'night' : 'desk';
}
/** Call often (it throttles itself): picks the mood for what is on screen and keeps the score scheduled. */
export function musicTick(G) {
  const now = performance.now(); if (now - M.last < 120) return; M.last = now;
  if (!setup()) return;
  const want = moodNow(G);
  if (!M.mood && want) { M.mood = M.want = want; M.step = 0; M.bar = 0; M.next = M.ctx.currentTime + 0.1; M.fade.gain.cancelScheduledValues(M.ctx.currentTime); M.fade.gain.setTargetAtTime(1, M.ctx.currentTime, 1.2); }
  M.want = want;
  pump();
}
/** The mood that is playing (for tests). */
export const musicMood = () => M.mood;
