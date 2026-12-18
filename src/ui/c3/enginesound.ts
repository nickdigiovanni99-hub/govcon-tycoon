// Synthesized engine and car sounds for the player's car (Web Audio), driven by the powertrain in vehicle.ts.
// The engine is built from its firing frequency (rpm / 60 x cylinders / 2): a sawtooth "exhaust" tone through a
// waveshaper for growl, a square sub-harmonic for the rumble, band-passed noise for intake roar that opens with
// throttle, a turbo whistle and blow-off on the turbo engines, and crackles on the overrun for the sports car.
// Gear changes dip the note and clunk; the rev limiter stutters. Tyres squeal from band-passed noise plus a
// wavering tone, impacts are a thump with crunch (and glass for big hits), wind rises with speed, ABS buzzes,
// and the starter cranks when the engine starts. Everything goes through the game's master bus, so the menu's
// sound toggle (src/ui/audio.ts) mutes it.
import { audioBus } from '../audio';

type Bus = { ctx: AudioContext; master: GainNode; noise: AudioBuffer };
export interface EngineIn { rpm: number; thr: number; redline: number; idle: number; cyl: number; turbo: boolean; sport: boolean; on: boolean; speed: number; squeal: number; limiter: boolean; shifts: number; abs: boolean; inCar: boolean; brk: number }

export class EngineSound {
  bus: Bus | null = null; n: any = null; lastShift = 0; boost = 0; lastThr = 0; popT = 0; started = false;
  private build(b: Bus) {
    const c = b.ctx, out = c.createGain(); out.gain.value = 0; out.connect(((b as any).sfx || b.master));
    const noise = () => { const s = c.createBufferSource(); s.buffer = b.noise; s.loop = true; s.start(0, Math.random() * 2); return s; };
    const filt = (type: BiquadFilterType, f: number, q = 0.7) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
    const g = (v: number, to: AudioNode) => { const x = c.createGain(); x.gain.value = v; x.connect(to); return x; };
    // engine: exhaust tone + sub + intake
    const eng = g(1, out);
    const shaper = c.createWaveShaper(); const curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 2.6); } shaper.curve = curve;
    const lp = filt('lowpass', 600, 1.4); shaper.connect(lp); lp.connect(eng);
    const o1 = c.createOscillator(); o1.type = 'sawtooth'; const o1g = g(0.55, shaper); o1.connect(o1g);
    const o2 = c.createOscillator(); o2.type = 'square'; const o2g = g(0.28, shaper); o2.connect(o2g);
    const o3 = c.createOscillator(); o3.type = 'triangle'; const o3g = g(0.22, eng); o3.connect(o3g);   // second harmonic, smooth
    // a slow wobble on the exhaust tone so idle lopes a little
    const lfo = c.createOscillator(); lfo.frequency.value = 7; const lfoG = c.createGain(); lfoG.gain.value = 0.08; lfo.connect(lfoG); lfoG.connect(o1g.gain);
    const intake = noise(), ibp = filt('bandpass', 500, 1.2), ig = g(0, eng); intake.connect(ibp); ibp.connect(ig);
    o1.start(); o2.start(); o3.start(); lfo.start();
    // turbo whistle
    const tw = c.createOscillator(); tw.type = 'sine'; const twg = g(0, out); tw.connect(twg); tw.start();
    // tyres: noise band + wavering tone
    const tyre = g(0, ((b as any).sfx || b.master)), tn = noise(), tbp = filt('bandpass', 2200, 4); tn.connect(tbp); tbp.connect(tyre);
    const to = c.createOscillator(); to.type = 'triangle'; to.frequency.value = 980; const tog = g(0.25, tyre); to.connect(tog); to.start();
    const vib = c.createOscillator(); vib.frequency.value = 11; const vibG = c.createGain(); vibG.gain.value = 60; vib.connect(vibG); vibG.connect(to.frequency); vib.start();
    // wind
    const wind = g(0, ((b as any).sfx || b.master)), wn = noise(), wlp = filt('lowpass', 700, 0.5); wn.connect(wlp); wlp.connect(wind);
    // ABS buzz
    const absF = filt('lowpass', 220); absF.connect(((b as any).sfx || b.master));
    const abs = c.createOscillator(); abs.type = 'square'; abs.frequency.value = 24; const absG = g(0, absF); abs.connect(absG); abs.start();
    this.n = { out, eng, lp, o1, o2, o3, o1g, o2g, ig, ibp, tw, twg, tyre, tbp, to, wind, absG, noise };
  }
  private bus1() {
    const b = audioBus() as Bus | null;
    // audioBus() hands out a fresh wrapper each call: compare the graph itself
    if (!b) return null;
    if (!this.bus || ((b as any).sfx || b.master) !== this.bus.master || !this.n) { if (this.n && this.bus && ((b as any).sfx || b.master) !== this.bus.master) this.dispose(); this.bus = b; this.started = false; this.build(b); }
    return this.bus;
  }
  /** One-shot noise burst through a filter. */
  private burst(type: BiquadFilterType, f: number, vol: number, dur: number, q = 0.8, delay = 0) {
    const b = this.bus; if (!b || !this.n) return; const c = b.ctx, t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = b.noise; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    s.connect(fl); fl.connect(g); g.connect(((b as any).sfx || b.master)); s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
  }
  private thump(f0: number, vol: number, dur: number, delay = 0) {
    const b = this.bus; if (!b) return; const c = b.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f0 * 0.35), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); o.connect(g); g.connect(((b as any).sfx || b.master)); o.start(t); o.stop(t + dur + 0.05);
  }
  /** A collision: sev 0..1. */
  impact(sev: number) {
    if (!this.bus1() || !this.n) return;
    this.thump(90 + sev * 40, 0.25 + sev * 0.5, 0.25 + sev * 0.3);
    this.burst('lowpass', 900 + sev * 1500, 0.2 + sev * 0.5, 0.18 + sev * 0.35, 0.6);
    this.burst('bandpass', 3200, 0.08 + sev * 0.25, 0.12 + sev * 0.25, 1.5, 0.02);   // metal crunch
    if (sev > 0.45) for (let k = 0; k < 5; k++) this.burst('highpass', 5000 + k * 900, 0.05 * sev, 0.09, 2, 0.05 + k * 0.035);   // glass
  }
  /** The starter motor cranking for `dur` seconds (then the engine catches if `catches`). */
  crank(dur = 0.7) {
    const b = this.bus1(); if (!b || !this.n) return; const c = b.ctx, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
    o.type = 'sawtooth'; o.frequency.setValueAtTime(38, t); o.frequency.linearRampToValueAtTime(52, t + dur);
    const am = c.createOscillator(), amg = c.createGain(); am.frequency.value = 9; amg.gain.value = 0.06; am.connect(amg); amg.connect(g.gain);
    g.gain.setValueAtTime(0.09, t); g.gain.setValueAtTime(0.09, t + dur - 0.05); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(lp); lp.connect(g); g.connect(((b as any).sfx || b.master)); o.start(t); am.start(t); o.stop(t + dur + 0.05); am.stop(t + dur + 0.05);
  }
  click() { this.burst('highpass', 2500, 0.12, 0.04, 1); }
  update(dt: number, e: EngineIn) {
    const b = this.bus1(), n = this.n; if (!b || !n) return;
    const t = b.ctx.currentTime, set = (p: AudioParam, v: number, tc: number) => p.setTargetAtTime(v, t, tc);
    if (!e.inCar) { set(n.out.gain, 0, 0.15); set(n.tyre.gain, 0, 0.1); set(n.wind.gain, 0, 0.2); set(n.absG.gain, 0, 0.05); return; }
    const rpm = e.on ? Math.max(e.rpm, 1) : Math.max(0, e.rpm), fire = rpm / 60 * e.cyl / 2;
    const run = e.on && rpm > 200 ? 1 : 0;
    set(n.o1.frequency, fire, 0.03); set(n.o2.frequency, fire / 2, 0.03); set(n.o3.frequency, fire * 2, 0.03);
    const load = e.thr, r = rpm / e.redline;
    set(n.lp.frequency, 260 + r * 1400 + load * 1600 + (e.sport ? 500 : 0), 0.05);
    set(n.ibp.frequency, 300 + r * 1500, 0.05); set(n.ig.gain, run * load * (0.12 + r * 0.25), 0.06);
    // level: idle purr, louder with revs and load; dips during a shift; the limiter stutters
    if (e.shifts !== this.lastShift) {
      const up = e.shifts > this.lastShift; this.lastShift = e.shifts;
      if (this.started) { n.eng.gain.setValueAtTime(0.35, t); n.eng.gain.setTargetAtTime(1, t + 0.06, 0.08); if (up) this.thump(70, 0.06, 0.08); }
    }
    const lim = e.limiter ? 0.55 + 0.45 * Math.sign(Math.sin(t * 60)) : 1;
    const vol = run * (0.07 + r * 0.1 + load * 0.08) * lim * (e.sport ? 1.15 : 1);
    set(n.out.gain, vol, e.limiter ? 0.005 : 0.05);
    this.started = run > 0;
    // turbo: spool with boost, blow-off when the throttle snaps shut
    if (e.turbo) {
      const want = run * Math.max(0, load - 0.25) * Math.min(1, r * 1.6); this.boost += (want - this.boost) * Math.min(1, dt * (want > this.boost ? 2.2 : 6));
      set(n.tw.frequency, 2400 + this.boost * 5200, 0.05); set(n.twg.gain, this.boost * 0.018, 0.05);
      if (this.lastThr > 0.6 && load < 0.1 && this.boost > 0.3) this.burst('highpass', 1800, 0.12 * this.boost, 0.45, 0.6);
    }
    // overrun crackle on the sports engine
    if (e.sport && run && load < 0.05 && r > 0.45 && e.speed > 5) { this.popT -= dt; if (this.popT <= 0) { this.popT = 0.05 + Math.random() * 0.18; this.burst('bandpass', 700 + Math.random() * 900, 0.18 * Math.random(), 0.05, 2); } }
    this.lastThr = load;
    // tyres, wind, ABS
    set(n.tyre.gain, Math.min(0.11, e.squeal * 0.12), 0.04); set(n.tbp.frequency, 1700 + e.squeal * 900, 0.05); set(n.to.frequency, 860 + e.squeal * 260, 0.05);
    set(n.wind.gain, Math.min(0.12, (e.speed / 40) ** 2 * 0.12), 0.2);
    set(n.absG.gain, e.abs ? 0.05 : 0, 0.02);
  }
  dispose() { if (this.n && this.bus) { this.n.out.disconnect(); this.n.tyre.disconnect(); this.n.wind.disconnect(); this.n.absG.disconnect(); } this.n = null; }
}
