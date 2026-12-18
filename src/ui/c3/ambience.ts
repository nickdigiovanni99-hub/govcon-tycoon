// City ambience for the 3D city, mixed by where you are: traffic rumble that swells near avenues and the
// freeway and drops away in parks, water lapping and gulls by the river, birds in parks by day, cicadas on
// summer evenings, rain patter on the street or drumming on the car roof, wind in snow and storms, thunder after
// lightning, and now and then a siren downtown, a helicopter over the Mall, or the Metro chime near a station.
// All synthesized with Web Audio on the game's shared audio graph (src/ui/audio.ts), so the sound toggle and
// master volume apply. No recorded samples: nothing to download or license.
import { audioBus, setCityBedScale } from '../audio';
import { G } from '../../api';
import type { City3D } from '../city3d';
import type { Weather3D } from './weather3d';

type Bus = { ctx: AudioContext; master: GainNode; noise: AudioBuffer };
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Metro station entrances (block i, j): Smithsonian, Federal Triangle, Union Station, Foggy Bottom, Dupont, Crystal City, Rosslyn
const STATIONS: [number, number][] = [[8, 2], [9, 4], [11, 5], [6, 5], [7, 7], [1, 0], [2, 6]];

export class Ambience {
  c3: City3D; wx: Weather3D; bus: Bus | null = null; out: GainNode | null = null;
  L: Record<string, { g: GainNode; [k: string]: any }> = {};
  segs: { ax: number; az: number; bx: number; bz: number; w: number }[] = [];
  sampleT = 0; lastTick = 0; watch: any = 0; lastBolt = 0;
  lvl = { traffic: 0, park: 0, water: 0, mall: 0, station: 0, downtown: 0, people: 0 };
  next = { gull: 4, bird: 3, siren: 25, heli: 60, chime: 8, horn: 10 };
  constructor(c3: City3D, wx: Weather3D) {
    this.c3 = c3; this.wx = wx;
    // road segments weighted by how much traffic they carry
    const net = c3.net; if (net) for (const e of net.edges) {
      const w = e.cls === 'freeway' ? 1.4 : e.cls === 'avenue' || e.cls === 'parkway' ? 1 : e.cls === 'ramp' ? 0.7 : 0.35;
      for (let i = 1; i < e.pts.length; i++) this.segs.push({ ax: e.pts[i - 1][0], az: e.pts[i - 1][2], bx: e.pts[i][0], bz: e.pts[i][2], w });
    }
    this.lastBolt = wx.bolt.n;
  }
  /** Build the looping layers once the audio graph is unlocked. */
  init(b: Bus) {
    const ctx = b.ctx; this.bus = b;
    const out = this.out = ctx.createGain(); out.gain.value = 1; out.connect(b.master);
    const noise = () => { const s = ctx.createBufferSource(); s.buffer = b.noise; s.loop = true; s.start(0, Math.random() * 2); return s; };
    const filt = (type: BiquadFilterType, f: number, q = 0.7) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
    const gain = (v: number, to: AudioNode) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    const lfo = (f: number, depth: number, to: AudioParam, type: OscillatorType = 'sine') => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = depth; o.connect(g); g.connect(to); o.start(); return o; };
    const layer = (name: string) => { const g = gain(0, out); this.L[name] = { g }; return g; };
    // traffic: low rumble plus tyre hiss, slowly breathing
    { const g = layer('traffic'), n1 = noise(), lp = filt('lowpass', 260), n2 = noise(), bp = filt('bandpass', 900, 0.5), g2 = gain(0.22, g), g1 = gain(1, g);
      n1.connect(lp); lp.connect(g1); n2.connect(bp); bp.connect(g2); lfo(0.07, 0.25, g1.gain); lfo(0.11, 0.08, g2.gain); }
    // river: lapping water
    { const g = layer('water'), n = noise(), bp = filt('bandpass', 420, 0.9), g1 = gain(0.8, g), n2 = noise(), hp = filt('bandpass', 2200, 1.2), g2 = gain(0.12, g);
      n.connect(bp); bp.connect(g1); lfo(0.35, 0.45, g1.gain); n2.connect(hp); hp.connect(g2); lfo(0.53, 0.1, g2.gain); }
    // cicadas: a buzzing band that pulses fast and swells slowly
    { const g = layer('cicada'), n = noise(), bp = filt('bandpass', 4600, 9), bp2 = filt('bandpass', 5200, 12), pulse = gain(0.5, g);
      n.connect(bp); bp.connect(bp2); bp2.connect(pulse); lfo(31, 0.5, pulse.gain, 'square'); lfo(0.09, 0.4, pulse.gain); }
    // rain patter: a loop of sparse random drops, high on the street, low and boomy on the car roof
    { const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let k = 0; k < 1100; k++) { const at = Math.floor(Math.random() * (len - 600)), a = (0.3 + Math.random() * 0.7) * (Math.random() < 0.1 ? 1.6 : 1), dec = 60 + Math.random() * 200; for (let i = 0; i < 500; i++) d[at + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / dec); }
      const street = layer('patter'), roof = layer('roof');
      const s1 = ctx.createBufferSource(); s1.buffer = buf; s1.loop = true; s1.start(); const hp = filt('highpass', 1800); s1.connect(hp); hp.connect(street);
      const s2 = ctx.createBufferSource(); s2.buffer = buf; s2.loop = true; s2.playbackRate.value = 0.73; s2.start(); const lp = filt('lowpass', 1400, 1.5); s2.connect(lp); lp.connect(roof); }
    // people: the murmur of voices from passers-by and café tables (a voice band with an uneven syllable rhythm)
    { const g = layer('crowd'), n = noise(), bp = filt('bandpass', 620, 1.1), bp2 = filt('peaking', 1500, 1.4), m = gain(0.5, g);
      bp2.gain.value = 5; n.connect(bp); bp.connect(bp2); bp2.connect(m); lfo(3.7, 0.22, m.gain); lfo(5.3, 0.16, m.gain); lfo(1.1, 0.12, m.gain); lfo(0.07, 90, bp.frequency); }
    // wind for snow and storms
    { const g = layer('wind'), n = noise(), bp = filt('bandpass', 380, 0.6); n.connect(bp); bp.connect(g); lfo(0.13, 160, bp.frequency); }
  }
  set(name: string, v: number, tc = 0.6) { const l = this.L[name]; if (l && this.bus) l.g.gain.setTargetAtTime(v, this.bus.ctx.currentTime, tc); }

  /** Where the player is, sampled a couple of times a second. */
  sample() {
    const c3 = this.c3, f = c3.focus(), net = c3.net, M = c3.map, Gd = M.grid;
    let road = 0;
    for (const s of this.segs) {
      const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((f.x - s.ax) * dx + (f.z - s.az) * dz) / L2));
      const d = Math.hypot(f.x - s.ax - dx * t, f.z - s.az - dz * t); if (d > 140) continue;
      road = Math.max(road, s.w * (1 - sm(6, 140, d)));
    }
    const gk = net && net.groundAt ? net.groundAt(f.x, f.z) : null, park = gk && (gk.kind === 'park' || gk.kind === 'mall' || gk.kind === 'riverwalk') ? 1 : 0;
    let water = 0; const rx = net && net.riverX;
    if (rx) { const d = f.x < rx[0] ? rx[0] - f.x : f.x > rx[1] ? f.x - rx[1] : 0; water = 1 - sm(10, 130, d); }
    if (net) for (const r of net.waterRects) { const dx = Math.max(r[0] - f.x, 0, f.x - r[2]), dz = Math.max(r[1] - f.z, 0, f.z - r[3]); water = Math.max(water, 1 - sm(10, 110, Math.hypot(dx, dz))); }
    const mr = net && net.mallRect; let mall = 0;
    if (mr) { const dx = Math.max(mr[0] - f.x, 0, f.x - mr[2]), dz = Math.max(mr[1] - f.z, 0, f.z - mr[3]); mall = 1 - sm(0, 160, Math.hypot(dx, dz)); }
    let station = 0;
    for (const [i, j] of STATIONS) { const x = Gd.road + i * Gd.pitch + Gd.block / 2, z = Gd.road + j * Gd.pitch + Gd.block / 2; station = Math.max(station, 1 - sm(30, 80, Math.hypot(f.x - x, f.z - z))); }
    const ci = (f.x - Gd.road) / Gd.pitch, downtown = ci > 6 && ci < 12.5 ? 1 : 0.4;
    // how many people are close: walkers within 14 m, café patrons count a bit more (they talk)
    let people = 0;
    for (const p of c3.peds || []) if (p.on && Math.abs(p.o.position.x - f.x) < 14 && Math.abs(p.o.position.z - f.z) < 14) people += 1;
    const pt = (c3 as any).patrons; if (pt) for (const p of pt.seat.keys()) if (Math.hypot(p.o.position.x - f.x, p.o.position.z - f.z) < 16) people += 1.6;
    Object.assign(this.lvl, { traffic: road, park, water, mall, station, downtown, people: Math.min(1, people / 9) });
  }
  voice(pan: number, lp = 20000) {
    const ctx = this.bus!.ctx, g = ctx.createGain(); g.gain.value = 0; let node: AudioNode = g;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; node.connect(f); f.connect(this.out!); return g;
  }
  // ---------- one-shots ----------
  gull() {
    const ctx = this.bus!.ctx, t = ctx.currentTime, n = 2 + Math.floor(Math.random() * 3), g = this.voice(Math.random() * 1.4 - 0.7, 5000), base = 1300 + Math.random() * 400;
    for (let k = 0; k < n; k++) {
      const t0 = t + k * (0.32 + Math.random() * 0.15), o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), eg = ctx.createGain();
      o.type = 'sawtooth'; bp.type = 'bandpass'; bp.frequency.value = 2100; bp.Q.value = 2.5; o.connect(bp); bp.connect(eg); eg.connect(g);
      o.frequency.setValueAtTime(base, t0); o.frequency.linearRampToValueAtTime(base * 1.55, t0 + 0.06); o.frequency.exponentialRampToValueAtTime(base * 0.8, t0 + 0.28);
      eg.gain.setValueAtTime(0, t0); eg.gain.linearRampToValueAtTime(1, t0 + 0.03); eg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3); o.start(t0); o.stop(t0 + 0.32);
    }
    g.gain.value = 0.05;
  }
  bird() {
    const ctx = this.bus!.ctx, t = ctx.currentTime, g = this.voice(Math.random() * 1.6 - 0.8, 9000), n = 3 + Math.floor(Math.random() * 5), f0 = 2800 + Math.random() * 1800;
    for (let k = 0; k < n; k++) {
      const t0 = t + k * (0.09 + Math.random() * 0.06), o = ctx.createOscillator(), eg = ctx.createGain(); o.type = 'sine'; o.connect(eg); eg.connect(g);
      o.frequency.setValueAtTime(f0 * (1 + (k % 2) * 0.18), t0); o.frequency.exponentialRampToValueAtTime(f0 * (0.75 + Math.random() * 0.6), t0 + 0.06);
      eg.gain.setValueAtTime(0, t0); eg.gain.linearRampToValueAtTime(1, t0 + 0.01); eg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.07); o.start(t0); o.stop(t0 + 0.08);
    }
    g.gain.value = 0.025;
  }
  siren() {
    const ctx = this.bus!.ctx, t = ctx.currentTime, dur = 10 + Math.random() * 6, g = this.voice(Math.random() * 1.6 - 0.8, 2600);
    const o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(); o.type = 'triangle'; o.frequency.value = 950;
    l.type = Math.random() < 0.5 ? 'sine' : 'triangle'; l.frequency.value = Math.random() < 0.5 ? 0.22 : 2.6; lg.gain.value = 380; l.connect(lg); lg.connect(o.frequency); o.connect(g);
    const peak = 0.035 + Math.random() * 0.025;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + dur * 0.45); g.gain.linearRampToValueAtTime(0, t + dur);
    o.start(t); l.start(t); o.stop(t + dur + 0.1); l.stop(t + dur + 0.1);
  }
  heli() {
    const b = this.bus!, ctx = b.ctx, t = ctx.currentTime, dur = 18 + Math.random() * 8, g = this.voice(Math.random() * 1.2 - 0.6, 1500);
    const n = ctx.createBufferSource(); n.buffer = b.noise; n.loop = true; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    const chop = ctx.createGain(); chop.gain.value = 0.5; const l = ctx.createOscillator(); l.type = 'square'; l.frequency.value = 17 + Math.random() * 3; const lg = ctx.createGain(); lg.gain.value = 0.5; l.connect(lg); lg.connect(chop.gain);
    n.connect(lp); lp.connect(chop); chop.connect(g);
    const w = ctx.createOscillator(), wg = ctx.createGain(); w.frequency.value = 1650; wg.gain.value = 0.015; w.connect(wg); wg.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + dur * 0.5); g.gain.linearRampToValueAtTime(0, t + dur);
    n.start(t); l.start(t); w.start(t); for (const s of [n, l, w]) s.stop(t + dur + 0.1);
  }
  chime() {
    const ctx = this.bus!.ctx, t = ctx.currentTime, g = this.voice(Math.random() * 0.8 - 0.4, 6000); g.gain.value = 0.05;
    [[659.3, 0], [523.3, 0.55]].forEach(([f, d]) => {
      for (const [m, a] of [[1, 1], [2, 0.25], [3, 0.08]]) { const o = ctx.createOscillator(), e = ctx.createGain(); o.frequency.value = f * m; o.connect(e); e.connect(g);
        e.gain.setValueAtTime(0, t + d); e.gain.linearRampToValueAtTime(a, t + d + 0.01); e.gain.exponentialRampToValueAtTime(0.001, t + d + 1.1); o.start(t + d); o.stop(t + d + 1.2); }
    });
  }
  thunder(dist: number) {
    const b = this.bus!, ctx = b.ctx, t = ctx.currentTime + Math.min(6, dist / 343), near = 1 - sm(300, 1800, dist), dur = 3 + Math.random() * 3;
    const g = this.voice(Math.random() * 1.2 - 0.6, 300 + near * 2500), n = ctx.createBufferSource(); n.buffer = b.noise; n.loop = true; n.playbackRate.value = 0.6; n.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35 + near * 0.4, t + 0.05 + (1 - near) * 0.4);
    let tt = t + 0.4; while (tt < t + dur) { g.gain.linearRampToValueAtTime((0.12 + Math.random() * 0.3) * (1 - (tt - t) / dur) * (0.6 + near), tt); tt += 0.15 + Math.random() * 0.35; }
    g.gain.linearRampToValueAtTime(0, t + dur + 0.5); n.start(t); n.stop(t + dur + 0.6);
  }
  /** A car passing close by: a band of road noise that sweeps down in pitch as it goes past (a cheap Doppler), panned to its side. */
  passBy(pan: number, vol: number, fast: number) {
    const b = this.bus!, ctx = b.ctx, t = ctx.currentTime, dur = 1.1 - fast * 0.4;
    const g = this.voice(pan, 4200), n = ctx.createBufferSource(); n.buffer = b.noise; n.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.1; bp.frequency.setValueAtTime(700 + fast * 500, t); bp.frequency.exponentialRampToValueAtTime(320 + fast * 200, t + dur);
    n.connect(bp); bp.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    n.start(t, Math.random() * 2); n.stop(t + dur + 0.05);
  }
  private passD = new WeakMap<object, number>(); private passT = 0;
  /** Listen for AI cars passing the camera (3D positional sound). */
  passes(dt: number) {
    this.passT -= dt; const ai = (this.c3 as any).ai as any[] | undefined, cam = this.c3.cam; if (!ai || !cam) return;
    const e = cam.matrixWorld.elements, rl = Math.hypot(e[0], e[2]) || 1, rx = e[0] / rl, rz = e[2] / rl; // camera right vector on the ground
    for (const a of ai) {
      if (!a || !a.o || !a.o.visible) continue;
      const ddx = a.x - cam.position.x, ddz = a.z - cam.position.z, d = Math.hypot(ddx, ddz); if (d > 40) { this.passD.delete(a); continue; }
      const prev = this.passD.get(a); this.passD.set(a, d);
      if (prev != null && prev < d && prev < 14 && a.v > 4 && this.passT <= 0) { // it just went past its closest point
        this.passT = 0.35; const pan = Math.max(-0.9, Math.min(0.9, (ddx * rx + ddz * rz) / Math.max(1, d)));
        const fast = Math.min(1, a.v / 20); this.passBy(pan, (0.05 + 0.09 * fast) * (1 - prev / 16), fast);
      }
    }
  }
  // ---------- per frame ----------
  update(dt: number) {
    const b = audioBus() as Bus | null; if (!b) return;
    if (!this.bus) this.init(b);
    this.lastTick = performance.now();
    if (!this.watch) this.watch = setInterval(() => this.idle(), 700);
    if ((this.sampleT -= dt) <= 0) { this.sampleT = 0.45; this.sample(); }
    let hour = 12, month = 5; try { hour = G.S.hour ?? 12; } catch { /* tests */ }
    hour = this.c3.sky ? this.c3.sky.hour : hour; month = this.c3.sky ? this.c3.sky.month() : month;
    const lv = this.lvl, w = this.wx, foot = !!(this.c3.foot && this.c3.foot.active);
    const busy = hour < 5 ? 0.25 : hour < 7 ? 0.25 + (hour - 5) * 0.3 : hour < 20 ? 1 : hour < 23 ? 1 - (hour - 20) * 0.2 : 0.35;
    const traffic = (0.12 + 0.88 * lv.traffic) * busy * (1 - lv.park * 0.55);
    this.set('traffic', traffic * 0.42, 1.2);
    setCityBedScale(0.35 + 0.65 * (1 - lv.park * 0.7) * (0.4 + 0.6 * lv.traffic));
    this.set('water', lv.water * 0.18, 1.5);
    const summer = month >= 5 && month <= 7 ? 1 : month === 4 || month === 8 ? 0.4 : 0;
    const eve = sm(16.5, 18.5, hour) * (1 - sm(21.5, 23, hour)) + 0.35 * sm(11, 13, hour) * (1 - sm(16, 17.5, hour));
    this.set('cicada', summer * eve * (0.35 + 0.65 * Math.max(lv.park, 0.3)) * (1 - w.rain) * 0.05, 2);
    const inCar = !foot && !(this.c3.net?.ceilingAt?.(this.c3.st.x, this.c3.st.z, this.c3.carY ?? 0) != null);
    const rain = w.rain * (1 - w.under);
    this.set('patter', rain * (foot ? 0.16 : 0.05), 0.8); this.set('roof', inCar ? rain * 0.22 : 0, 0.5);
    this.set('crowd', lv.people * (foot ? 0.05 : 0.012), 1.2);
    this.set('wind', Math.max(w.snow * 0.08, w.kind === 'storm' ? 0.1 : 0, w.cloud * 0.015), 2);
    this.passes(dt);
    // thunder follows each lightning bolt
    if (w.bolt.n !== this.lastBolt) { this.lastBolt = w.bolt.n; this.thunder(w.bolt.dist); }
    // occasional events
    const N = this.next; for (const k in N) (N as any)[k] -= dt;
    const day = hour > 6 && hour < 20;
    if (N.gull <= 0) { N.gull = 6 + Math.random() * 14; if (lv.water > 0.3 && day && rain < 0.3) this.gull(); }
    if (N.bird <= 0) { N.bird = 2 + Math.random() * 6; if (lv.park > 0.5 && hour > 5.5 && hour < 19.5 && rain < 0.2 && month >= 2 && month <= 9) this.bird(); }
    if (N.siren <= 0) { N.siren = 45 + Math.random() * 90; if (Math.random() < 0.35 + 0.4 * lv.downtown) this.siren(); }
    if (N.heli <= 0) { N.heli = 90 + Math.random() * 120; if (lv.mall > 0.2 && w.kind !== 'storm' && Math.random() < 0.7) this.heli(); }
    if (N.chime <= 0) { N.chime = 25 + Math.random() * 40; if (lv.station > 0.2 && hour > 5 && hour < 24) this.chime(); }
  }
  /** Leaving the 3D city (no more frames): fade the layers and give the generic city bed back its level. */
  idle() {
    if (performance.now() - this.lastTick < 600 || !this.bus) return;
    for (const k in this.L) this.set(k, 0, 0.3);
    setCityBedScale(1);
  }
  dispose() { if (this.watch) clearInterval(this.watch); this.watch = 0; for (const k in this.L) this.set(k, 0, 0.2); setCityBedScale(1); }
}
