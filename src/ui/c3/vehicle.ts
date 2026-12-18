// Player car physics for the 3D city: an arcade-sim "bicycle" model with a detailed powertrain.
//
// - Engine: a torque curve per engine type (naturally aspirated, turbo plateau, high-revving sports engine,
//   low-down truck V8) stretched to each car's redline, idle and rev limiter (fuel cut that bounces the needle),
//   engine braking that grows in the low gears, misfires from a sick engine, stalls when the tank runs dry.
// - Gearbox: per-model ratios (6-, 7- and 8-speed), an automatic with throttle-dependent shift points and
//   kick-down, a torque converter that flares the revs at launch, dual-clutch quick shifts on the coupe, and an
//   optional manual mode (s.manual, shift requests in s.shiftReq) with an automatic clutch and a money-shift guard.
// - Tyres: front and rear axles with slip angles and a smooth saturating lateral force, longitudinal load
//   transfer under braking and acceleration, lateral load transfer that costs grip (less with a stiffer
//   suspension), friction circles on both axles so FWD cars push wide under power and RWD cars step out, an AWD
//   split, a handbrake that drops rear grip, traction control (cuts torque, flashes the TCS light) and ABS
//   (holds the brakes just under lock so you can still steer).
// - Wear and damage (CarMods, from the ownership sim in src/sim/carcare.ts): worn tyres lose grip, worn pads fade,
//   a bent front end pulls the steering and adds drag, a damaged engine loses power and misfires.
// - Collisions: the car is three circles along its length; contacts push it out and apply an impulse with a
//   little restitution and friction. Each hit is reported in s.hits with its zone (front/rear/left/right) and
//   change of speed, for damage, dents and sounds.
// - Ground: an optional surface function gives the height under each axle (ramps, bridges, tunnels); no
//   surface means a wall. The car pitches to the slope, goes airborne over crests and lands on its springs.
// - Visuals: pitch, roll and bob come out of spring-dampers fed by the accelerations, plus wheel spin and steer.

export interface DriveKeys { up: boolean; down: boolean; left: boolean; right: boolean; brake: boolean }

export type Curve = [number, number][];
export interface CarSpec {
  mass: number; wb: number; a: number; b: number; cgH: number; rw: number; iz: number;
  idle: number; redline: number; tq: number; gears: number[]; final: number; rev: number; vmax: number;
  cdA: number; crr: number; brakeG: number; mu: number; vrev: number; drive: 'f' | 'r' | 'a';
  len: number; wid: number;
  /** torque curve (rpm at a 6600 rpm redline, share of peak), shift time (s), driver aids, engine label */
  curve: Curve; shiftT: number; tcs: boolean; abs: boolean; engine: string; cyl: number; track: number;
}

export interface Hit { zone: 'front' | 'rear' | 'left' | 'right'; dv: number; lx: number; lz: number }
export interface VehState {
  x: number; z: number; h: number; vx: number; vz: number; steer: number; speed: number;
  y: number; vy: number; air: boolean; r: number; rpm: number; gear: number; thr: number; brk: number; hb: number; inp: number;
  shiftT: number; ax: number; ay: number; pitch: number; pitchV: number; roll: number; rollV: number; bob: number; bobV: number;
  grade: number; bank: number; spinF: number; spinR: number; slip: number; braking: boolean; reverse: boolean; bump: number; dist: number; revHold: number;
  // powertrain and aids
  manual: boolean; shiftReq: number; shifts: number; limiter: boolean; engineOn: boolean; pwr: number; tcsT: number; absT: number;
  squeal: number; lockup: boolean; misfire: number; denied: number;
  /** collisions since the host last read them */
  hits: Hit[];
}

export function newVehState(): VehState {
  return { x: 0, z: 0, h: 0, vx: 0, vz: 0, steer: 0, speed: 0, y: 0, vy: 0, air: false, r: 0, rpm: 800, gear: 1, thr: 0, brk: 0, hb: 0, inp: 0,
    shiftT: 0, ax: 0, ay: 0, pitch: 0, pitchV: 0, roll: 0, rollV: 0, bob: 0, bobV: 0, grade: 0, bank: 0, spinF: 0, spinR: 0, slip: 0,
    braking: false, reverse: false, bump: 0, dist: 0, revHold: 0,
    manual: false, shiftReq: 0, shifts: 0, limiter: false, engineOn: true, pwr: 0, tcsT: 0, absT: 0, squeal: 0, lockup: false, misfire: 0, denied: 0, hits: [] };
}

/** Condition of the car from the ownership sim. All optional; 1 = new. */
export interface CarMods {
  /** engine tune: torque multiplier */ tq?: number;
  /** tyre compound: grip added to mu */ mu?: number;
  /** brake upgrade: brake force multiplier */ brake?: number;
  /** suspension upgrade 0..2: less roll, less grip lost to lateral load transfer */ susp?: number;
  /** tyre tread left 0..1 */ tyres?: number;
  /** brake pads left 0..1 */ pads?: number;
  /** engine health 0..1 */ engine?: number;
  /** body damage per zone 0..1 */ dmg?: { front: number; rear: number; left: number; right: number };
}

/** What the car can touch. All optional; positions are world metres (x, z). */
export interface DriveWorld {
  /** Deepest contact of a circle with solid things: outward normal and depth, or null. */
  contact?(x: number, z: number, R: number): { nx: number; nz: number; d: number } | null;
  /** Height of the drivable surface near yHint, or null where a car can't be (a wall). */
  surface?(x: number, z: number, yHint: number): number | null;
  /** Road grip from the weather: 1 dry, about 0.85 wet, about 0.65 on snow. */
  grip?: number;
}

const G = 9.81, MPH60 = 26.822, RPM = 60 / (2 * Math.PI);

// normalised torque curves (rpm at a 6600 redline, share of peak)
export const CURVES: Record<string, Curve> = {
  // naturally aspirated four or six: fat mid-range, falling off toward the limiter
  na: [[0, 0.5], [800, 0.55], [1800, 0.78], [2800, 0.93], [3800, 1.0], [4800, 0.98], [5600, 0.9], [6200, 0.8], [6600, 0.66], [7000, 0.4]],
  // small turbo: a flat plateau from just off idle, fading at the top
  turbo: [[0, 0.42], [800, 0.5], [1500, 0.82], [1900, 1.0], [4500, 1.0], [5400, 0.9], [6000, 0.78], [6600, 0.62], [7000, 0.35]],
  // high-revving sports engine: builds all the way to the top
  sport: [[0, 0.45], [800, 0.5], [2000, 0.7], [3200, 0.84], [4400, 0.95], [5400, 1.0], [6200, 0.97], [6600, 0.88], [7000, 0.5]],
  // big truck V8: torque right off idle
  truck: [[0, 0.62], [800, 0.72], [1600, 0.92], [2600, 1.0], [3600, 0.97], [4600, 0.86], [5600, 0.72], [6600, 0.55], [7000, 0.3]],
  // diesel box truck
  diesel: [[0, 0.6], [800, 0.75], [1300, 0.95], [1800, 1.0], [2600, 0.92], [3400, 0.75], [4200, 0.55], [6600, 0.3], [7000, 0.2]],
};
export function torqueAt(rpm: number, redline: number, curve: Curve = CURVES.na) {
  const k = rpm * 6600 / redline;   // stretch the curve to the engine's redline
  for (let i = 1; i < curve.length; i++) if (k <= curve[i][0]) { const [r0, t0] = curve[i - 1], [r1, t1] = curve[i]; return t0 + (t1 - t0) * (k - r0) / (r1 - r0); }
  return curve[curve.length - 1][1];
}

type Base = { mass: number; wb: number; fw: number; cgH: number; rw: number; len: number; wid: number; track: number; redline: number; idle: number; drive: 'f' | 'r' | 'a'; mu: number;
  gears: number[]; rev: number; curve: string; shiftT: number; tcs: boolean; engine: string; cyl: number; brakeG: number };
// Gear ratios from real gearboxes of each class (6-speed hatch, 8-speed sedans and SUVs, 7-speed dual clutch, 10-speed truck)
const BASES: Record<string, Base> = {
  sedan: { mass: 1520, wb: 2.83, fw: 0.58, cgH: 0.52, rw: 0.345, len: 4.85, wid: 1.86, track: 1.6, redline: 6600, idle: 750, drive: 'f', mu: 1.0, gears: [4.71, 3.14, 2.11, 1.67, 1.29, 1.0, 0.84, 0.67], rev: 3.3, curve: 'na', shiftT: 0.26, tcs: true, engine: '2.5L inline-4', cyl: 4, brakeG: 0.95 },
  coupe: { mass: 1480, wb: 2.84, fw: 0.53, cgH: 0.46, rw: 0.35, len: 4.7, wid: 1.89, track: 1.62, redline: 7400, idle: 850, drive: 'r', mu: 1.1, gears: [3.91, 2.29, 1.58, 1.18, 0.94, 0.79, 0.63], rev: 3.5, curve: 'sport', shiftT: 0.11, tcs: false, engine: '3.0L twin-turbo inline-6', cyl: 6, brakeG: 1.05 },
  hatch: { mass: 1320, wb: 2.63, fw: 0.6, cgH: 0.52, rw: 0.33, len: 4.25, wid: 1.8, track: 1.55, redline: 6500, idle: 800, drive: 'f', mu: 0.98, gears: [3.46, 1.95, 1.28, 0.97, 0.76, 0.62], rev: 3.2, curve: 'turbo', shiftT: 0.3, tcs: true, engine: '1.5L turbo inline-4', cyl: 4, brakeG: 0.92 },
  suv: { mass: 1720, wb: 2.69, fw: 0.57, cgH: 0.64, rw: 0.37, len: 4.7, wid: 1.88, track: 1.6, redline: 6200, idle: 700, drive: 'a', mu: 0.95, gears: [4.71, 3.14, 2.11, 1.67, 1.29, 1.0, 0.84, 0.67], rev: 3.3, curve: 'turbo', shiftT: 0.28, tcs: true, engine: '2.0L turbo inline-4', cyl: 4, brakeG: 0.92 },
  lux: { mass: 2450, wb: 3.15, fw: 0.53, cgH: 0.7, rw: 0.4, len: 5.15, wid: 2.0, track: 1.7, redline: 6000, idle: 650, drive: 'a', mu: 0.97, gears: [5.0, 3.2, 2.14, 1.72, 1.31, 1.0, 0.82, 0.64], rev: 3.46, curve: 'turbo', shiftT: 0.22, tcs: true, engine: '4.4L twin-turbo V8', cyl: 8, brakeG: 0.98 },
  van: { mass: 2050, wb: 3.16, fw: 0.56, cgH: 0.68, rw: 0.36, len: 5.1, wid: 1.99, track: 1.7, redline: 6000, idle: 700, drive: 'f', mu: 0.92, gears: [4.48, 2.87, 1.84, 1.41, 1.0, 0.74], rev: 2.88, curve: 'na', shiftT: 0.32, tcs: true, engine: '3.5L V6', cyl: 6, brakeG: 0.88 },
  pickup: { mass: 2300, wb: 3.66, fw: 0.57, cgH: 0.72, rw: 0.41, len: 5.8, wid: 2.03, track: 1.72, redline: 5800, idle: 600, drive: 'r', mu: 0.92, gears: [4.7, 2.99, 2.15, 1.8, 1.52, 1.28, 1.0, 0.85, 0.69, 0.64], rev: 4.87, curve: 'truck', shiftT: 0.25, tcs: true, engine: '5.0L V8', cyl: 8, brakeG: 0.88 },
  box: { mass: 5200, wb: 4.16, fw: 0.45, cgH: 1.0, rw: 0.42, len: 6.4, wid: 2.2, track: 1.9, redline: 4200, idle: 600, drive: 'r', mu: 0.85, gears: [4.3, 2.3, 1.47, 1.0, 0.75], rev: 4.1, curve: 'diesel', shiftT: 0.4, tcs: true, engine: '6.7L turbo-diesel', cyl: 6, brakeG: 0.8 },
};
const TYPE_OF: Record<string, string> = { taxi: 'sedan', police: 'sedan', delivery: 'box', ambulance: 'box' };

/** Straight-line launch at full throttle; returns seconds to 60 mph (99 if it never gets there). */
function launch(sp: CarSpec) {
  const s = newVehState(), k = { up: true, down: false, left: false, right: false, brake: false }; let t = 0;
  while (t < 30) { stepVehicle(s, sp, k, 1 / 30); t += 1 / 30; if (s.speed >= MPH60) return t; }
  return 99;
}

const specCache = new Map<string, CarSpec>();
/** Game rating to top speed in m/s. The dealer lists top x 5.2 mph, so this makes the car do what the sheet says
 * (the sedan about 114 mph, the sports coupe about 146 mph). */
export const VMAX_K = 5.2 / 2.237;
/** Car spec from its type and the game's ratings: top (m/s, the old arcade cap) and accel (m/s^2 rating). */
export function specFor(model: string, top = 22, acc = 8.5): CarSpec {
  const key = model + '|' + top + '|' + acc; let sp = specCache.get(key); if (sp) return sp;
  const B = BASES[TYPE_OF[model] || model] || BASES.sedan;
  // ratings to real numbers: the old 22 m/s sedan becomes a 114 mph car that does 0-60 in about 8 s
  const vmax = top * VMAX_K, t60 = Math.max(4.2, 8.0 * Math.pow(8.5 / acc, 0.9) * (B.mass > 4000 ? 2.2 : 1));
  const gears = B.gears.slice();
  // final drive: governed top speed in top gear just under the redline (the tall overdrive gears are economy gears,
  // so the car tops out in the gear that reaches it nearest the limiter)
  const topG = gears.length >= 8 ? gears[gears.length - 3] : gears[gears.length - 1];
  const final = B.redline * 0.96 / RPM * B.rw / (vmax * topG);
  sp = { mass: B.mass, wb: B.wb, a: B.wb * (1 - B.fw), b: B.wb * B.fw, cgH: B.cgH, rw: B.rw, iz: B.mass * B.wb * B.wb * 0.26,
    idle: B.idle, redline: B.redline, tq: 300, gears, final, rev: B.rev, vmax, cdA: 0.4, crr: 0.013, brakeG: B.brakeG, mu: B.mu, vrev: 9, drive: B.drive, len: B.len, wid: B.wid,
    curve: CURVES[B.curve] || CURVES.na, shiftT: B.shiftT, tcs: B.tcs, abs: true, engine: B.engine, cyl: B.cyl, track: B.track };
  // solve peak torque for the 0-60 time, then drag so the car settles at vmax near the limiter
  for (let it = 0; it < 3; it++) {
    let lo = 50, hi = 3000;
    for (let k = 0; k < 18; k++) { const mid = (lo + hi) / 2; sp.tq = mid; if (launch(sp) > t60) lo = mid; else hi = mid; }
    sp.tq = (lo + hi) / 2;
    const rpm = vmax / sp.rw * topG * final * RPM;
    const fTop = torqueAt(rpm, sp.redline, sp.curve) * sp.tq * topG * final * 0.9 / sp.rw;
    sp.cdA = Math.max(0.3, (fTop * 0.62 - sp.crr * sp.mass * G) / (vmax * vmax));
  }
  specCache.set(key, sp); return sp;
}
/** Peak power (hp) and its rpm, peak torque (lb-ft) for spec sheets. */
export function ratings(sp: CarSpec, tqMul = 1) {
  let best = 0, bestR = 0;
  for (let r = 1000; r <= sp.redline; r += 50) { const p = torqueAt(r, sp.redline, sp.curve) * sp.tq * tqMul * r / RPM; if (p > best) { best = p; bestR = r; } }
  return { hp: Math.round(best / 745.7), hpRpm: bestR, lbft: Math.round(sp.tq * tqMul * 0.7376), mph: Math.round(sp.vmax * 2.237) };
}

/** Engine + gearbox: updates rpm, gear and shift timer, returns drive force at the wheels (N, along travel). */
function engineForce(sp: CarSpec, s: VehState, thr: number, dt: number, M: Required<Pick<CarMods, 'tq' | 'engine'>>) {
  const u = Math.abs(fwd(s)), n = sp.gears.length;
  // ---- gear changes ----
  if (s.shiftT > 0) s.shiftT -= dt;
  const ratioOf = (g: number) => (g < 0 ? sp.rev : sp.gears[Math.max(1, Math.min(n, g)) - 1]) * sp.final;
  const rpmIn = (g: number) => u / sp.rw * RPM * ratioOf(g);
  if (s.manual && s.gear > 0) {
    if (s.shiftReq > 0 && s.gear < n) { s.gear++; s.shiftT = sp.shiftT * 0.8; s.shifts++; }
    else if (s.shiftReq < 0 && s.gear > 1) {
      if (rpmIn(s.gear - 1) < sp.redline * 1.03) { s.gear--; s.shiftT = sp.shiftT * 0.7; s.shifts++; } else s.denied = 0.6;   // money-shift guard
    }
  } else if (s.gear > 0 && s.shiftT <= 0) {
    // automatic: shift points rise with throttle (short-shifting when cruising, to the limiter flat out); kick-down
    const wheelRpm = rpmIn(s.gear);
    const up = sp.idle + (sp.redline * 0.94 - sp.idle) * (0.22 + 0.78 * Math.pow(thr, 1.3));
    const down = sp.idle + 500 + thr * sp.redline * 0.36;
    if (wheelRpm > up && s.gear < n && rpmIn(s.gear + 1) > sp.idle * 1.15) { s.gear++; s.shiftT = sp.shiftT; s.shifts++; }
    else if (s.gear > 1) {
      if (wheelRpm < down && rpmIn(s.gear - 1) < sp.redline * 0.84) { s.gear--; s.shiftT = sp.shiftT * 0.75; s.shifts++; }
    }
  }
  s.shiftReq = 0;
  const ratio = ratioOf(s.gear), wheelRpm = rpmIn(s.gear);
  if (!s.engineOn) { s.rpm += (0 - s.rpm) * Math.min(1, dt * 2.5); s.pwr = 0; s.limiter = false; return u > 1 ? -0.02 * sp.mass * Math.sign(fwd(s)) : 0; }
  // ---- revs: torque converter (auto) or slipping automatic clutch (manual) at launch, otherwise locked to the wheels ----
  const low = Math.abs(s.gear) === 1 || (s.manual && wheelRpm < sp.idle * 1.2);
  const stall = sp.idle + thr * (sp.redline * (sp.shiftT < 0.15 ? 0.5 : 0.42) - sp.idle);
  let target = Math.max(sp.idle, wheelRpm, low ? stall : 0);
  const tc = low ? 1 + (s.manual ? 0.15 : 0.35) * Math.max(0, 1 - wheelRpm / stall) : 1;
  // the needle blips up during a downshift and dips during an upshift
  s.limiter = wheelRpm > sp.redline * 1.005;
  if (s.limiter) target = sp.redline * (1 - 0.04 * (0.5 + 0.5 * Math.sin(performance.now() * 0.045)));
  s.rpm += (target - s.rpm) * Math.min(1, dt * (s.shiftT > 0 ? 9 : 14));
  // ---- torque ----
  const health = M.engine;
  if (health < 0.45 && thr > 0.2 && Math.random() < dt * (0.45 - health) * 6) s.misfire = 0.12;
  if (s.misfire > 0) s.misfire -= dt;
  const eng = torqueAt(s.rpm, sp.redline, sp.curve) * sp.tq * M.tq * (0.55 + 0.45 * Math.min(1, health / 0.6)) * (s.misfire > 0 ? 0.25 : 1);
  let f = eng * thr * tc * ratio * 0.9 / sp.rw;
  if (s.shiftT > 0) f *= sp.shiftT < 0.15 ? 0.6 : 0.2;    // torque cut while the box changes gear (a dual clutch barely interrupts)
  if (s.limiter) f = 0;                                   // fuel cut at the limiter
  s.pwr = Math.max(1800 * (s.rpm / 800), eng * thr * s.rpm / RPM);   // crank power (W) for the fuel model; idle burns a little
  // engine braking off throttle (stronger in low gears and at high revs)
  if (thr < 0.05 && u > 1) f -= (0.04 + 0.09 * s.rpm / sp.redline) * ratio / sp.final * sp.mass * 0.35;
  return f;
}
function fwd(s: VehState) { return s.vx * Math.cos(s.h) + s.vz * Math.sin(s.h); }

const sat = (x: number) => Math.tanh(x);
const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x;

/** Advance the car by dt seconds. */
export function stepVehicle(s: VehState, sp: CarSpec, k: DriveKeys, dt: number, world: DriveWorld = {}, mods: CarMods = {}) {
  dt = Math.min(dt, 0.1);
  const n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
  s.lockup = false;
  for (let i = 0; i < n; i++) substep(s, sp, k, h, world, mods);
  if (s.tcsT > 0) s.tcsT -= dt; if (s.absT > 0) s.absT -= dt; if (s.denied > 0) s.denied -= dt;
  // visual suspension: spring-dampers driven by the accelerations (a stiffer suspension rolls and dives less)
  const stiff = 1 - 0.22 * (mods.susp || 0), w = 9 + 2 * (mods.susp || 0), z = 0.5;
  const pT = clamp(s.ax * 0.0055 * stiff, -0.065, 0.045), rT = clamp(-s.ay * 0.0065 * stiff, -0.07, 0.07);
  s.pitchV += (w * w * (pT - s.pitch) - 2 * z * w * s.pitchV) * dt; s.pitch += s.pitchV * dt;
  s.rollV += (w * w * (rT - s.roll) - 2 * z * w * s.rollV) * dt; s.roll += s.rollV * dt;
  const road = 0.004 * Math.sin(s.dist * 1.9) * Math.min(1, s.speed / 8) + 0.0025 * Math.sin(s.dist * 4.3 + 1) * Math.min(1, s.speed / 15);
  s.bobV += (14 * 14 * (road - s.bob) - 2 * 0.35 * 14 * s.bobV) * dt; s.bob += s.bobV * dt;
  s.bump = Math.max(0, s.bump - dt * 2.5);
}

function substep(s: VehState, sp: CarSpec, k: DriveKeys, dt: number, world: DriveWorld, mods: CarMods) {
  const ch = Math.cos(s.h), sh = Math.sin(s.h);
  let u = s.vx * ch + s.vz * sh, v = -s.vx * sh + s.vz * ch;
  const m = sp.mass, L = sp.wb;
  // ---- condition ----
  const dmg = mods.dmg || { front: 0, rear: 0, left: 0, right: 0 };
  const tread = mods.tyres ?? 1, pads = mods.pads ?? 1, susp = mods.susp || 0;
  // wet roads take grip away, and worn tread loses much more of it in the wet (water can't clear the grooves)
  const wg = world.grip ?? 1, wetLoss = wg < 1 ? (1 - wg) * (1 + 0.8 * (1 - Math.min(1, tread / 0.6))) : 0;
  const mu = (sp.mu + (mods.mu || 0)) * (0.8 + 0.2 * Math.min(1, tread / 0.3)) * Math.max(0.35, 1 - wetLoss);
  const brakeG = sp.brakeG * (mods.brake || 1) * (0.5 + 0.5 * Math.min(1, pads / 0.2));
  const M = { tq: mods.tq || 1, engine: mods.engine ?? 1 };
  // ---- inputs: gear selection, throttle and brake ramps ----
  if (s.gear > 0 && k.down && !k.up && u < 0.6) { s.revHold += dt; if (s.revHold > 0.15) { s.gear = -1; s.revHold = 0; } } else if (s.gear > 0) s.revHold = 0;
  if (s.gear < 0 && k.up && !k.down && u > -0.6) s.gear = 1;
  const rev = s.gear < 0; s.reverse = rev;
  const gas = rev ? k.down : k.up, stop = rev ? k.up : (k.down && u > 0.3);
  s.thr += clamp((gas ? 1 : 0) - s.thr, -dt * 7, dt * 3.2);
  s.brk += clamp((stop ? 1 : 0) - s.brk, -dt * 8, dt * 4.5);
  s.hb += clamp((k.brake ? 1 : 0) - s.hb, -dt * 6, dt * 10);
  s.braking = s.brk > 0.15 || (s.hb > 0.3 && Math.abs(u) > 1);
  // steering: ramp the input, scale the lock down with speed so the front tyres stay near their grip limit.
  // A bent front end or a bashed side knocks the alignment out: the car pulls.
  const want = (k.right ? 1 : 0) - (k.left ? 1 : 0);
  const rate = want === 0 ? 4.5 : Math.sign(want) !== Math.sign(s.inp) && s.inp !== 0 ? 6 : 2.6;
  s.inp += clamp(want - s.inp, -dt * rate, dt * rate);
  const au = Math.abs(u), lock = clamp(mu * G * L / Math.max(1, u * u) * 1.35 + 0.045, 0.07, 0.5);
  const pull = ((dmg.right - dmg.left) * 0.012 + dmg.front * 0.006) * Math.min(1, au / 10);
  s.steer = s.inp * lock + pull;
  const d = s.steer;
  // ---- loads (with load transfer from the last accelerations) ----
  const Fz = m * G, tr = clamp(m * s.ax * sp.cgH / L, -0.3 * Fz, 0.3 * Fz);
  const Fzf = Fz * sp.b / L - tr, Fzr = Fz * sp.a / L + tr;
  // lateral load transfer: the outside tyres can't make up what the inside ones lose
  const latK = 1 - 0.07 * Math.min(1.4, Math.abs(s.ay) / G) * (1 - 0.3 * susp);
  // ---- longitudinal: drive, traction control ----
  // electronic speed governor at the listed top speed (an engine tune lifts it a little); fades the throttle out
  const gov = sp.vmax * (1 + 0.4 * (M.tq - 1)), govThr = rev ? s.thr : s.thr * clamp((gov + 0.9 - u) / 1.5, 0, 1);
  let Fdrive = engineForce(sp, s, govThr, dt, M) * (rev ? -1 : 1);
  const frontShare = sp.drive === 'f' ? 1 : sp.drive === 'r' ? 0 : 0.4;
  const driveLoad = sp.drive === 'f' ? Fzf : sp.drive === 'r' ? Fzr : Fz;
  const tracCap = mu * driveLoad * 1.05;
  s.slip = Math.max(0, Math.abs(Fdrive) / tracCap - 1);
  if (sp.tcs && s.slip > 0.08 && au > 0.5) { Fdrive *= 1 / (1 + s.slip); s.tcsT = 0.25; s.slip *= 0.2; }
  Fdrive = clamp(Fdrive, -tracCap, tracCap);
  const roll = sp.crr * Fz * Math.tanh(u / 0.4) * (1 + (1 - tread) * 0.1), drag = sp.cdA * (1 + dmg.front * 0.12) * u * Math.abs(u);
  // ---- brakes with ABS: each axle is held just under its grip limit ----
  const want_b = s.brk * brakeG * Fz * (0.35 + 0.65 * Math.min(1, s.brk * 1.4));
  let FbF = want_b * 0.66, FbR = want_b * 0.34;
  const capF = mu * Fzf * 0.97, capR = mu * Fzr * 0.97;
  if (sp.abs) { if (FbF > capF || FbR > capR) { if (au > 2) s.absT = 0.2; FbF = Math.min(FbF, capF * (0.9 + 0.1 * Math.sin(performance.now() * 0.08))); FbR = Math.min(FbR, capR); } }
  else if (FbF > capF * 1.03 && au > 1) s.lockup = true;
  const sgn = Math.tanh(u / 0.25);
  const Fhb = s.hb * 0.55 * Fzr * Math.tanh(u / 0.3);
  const Fgrade = -Fz * Math.sin(s.grade);
  let Fx = Fdrive - roll - drag - (FbF + FbR) * sgn - Fhb + Fgrade;
  // ---- lateral: tyre slip angles with a smooth saturating force and friction circles ----
  const muF = mu * latK, muR = mu * latK * 1.06 * (1 - 0.6 * s.hb);
  const kS = 16;      // cornering stiffness per unit load (1/rad)
  const cd = Math.cos(d), sd = Math.sin(d);
  const vfy = v + sp.a * s.r, vfLat = -u * sd + vfy * cd, vfLon = u * cd + vfy * sd;
  const vrLat = v - sp.b * s.r, vrLon = u;
  const aF = Math.atan2(vfLat, Math.max(0.6, Math.abs(vfLon))), aR = Math.atan2(vrLat, Math.max(0.6, Math.abs(vrLon)));
  // front axle: drive (FWD/AWD) and braking eat into cornering grip, so a FWD car pushes wide on the power
  const frontX = Math.min(0.9, (Math.abs(Fdrive) * frontShare + FbF) / (muF * Fzf + 1));
  let Fyf = -muF * Fzf * Math.sqrt(1 - frontX * frontX) * sat(kS * aF / muF);
  // rear axle: drive (RWD/AWD), braking and the handbrake; RWD cars oversteer when you floor it mid-corner
  const rearX = Math.min(0.95, (Math.abs(Fhb + Fdrive * (1 - frontShare)) + FbR) / (muR * Fzr + 1));
  let Fyr = -muR * Fzr * Math.sqrt(1 - rearX * rearX) * sat(kS * aR / Math.max(0.2, muR));
  if (s.air) { Fx = -drag; Fyf = 0; Fyr = 0; }
  // tyre noise: how close each axle runs to its limit, plus wheelspin and lock-up
  const satF = Math.abs(sat(kS * aF / muF)), satR = Math.abs(sat(kS * aR / Math.max(0.2, muR)));
  s.squeal = s.air ? 0 : clamp(Math.max(satF - 0.82, satR - 0.8) * 5 + s.slip * 2 + (s.hb > 0.5 && au > 3 ? 0.6 : 0) + (s.absT > 0 ? 0.3 : 0), 0, 1) * Math.min(1, au / 4);
  // ---- integrate in the car frame (at walking pace the kinematic blend below owns the lateral motion) ----
  const wDyn = clamp((au - 1.5) / 4, 0, 1);
  let du = (Fx - Fyf * sd * wDyn) / m + v * s.r * wDyn, dv = (Fyf * cd + Fyr) / m - u * s.r, dr = (sp.a * Fyf * cd - sp.b * Fyr) / sp.iz;
  let nu = u + du * dt, nv = v + dv * dt, nr = s.r + dr * dt;
  // brakes and resistance must not drive the car backwards through zero
  if (!gas && Math.sign(nu) !== Math.sign(u) && Math.abs(u) < 2) nu = 0;
  // low speed: blend toward kinematic steering (no slip), so manoeuvring is calm
  if (wDyn < 1 && !s.air) {
    const rk = nu * Math.tan(d) / L, vk = rk * sp.b * 0.5;
    nr = nr * wDyn + rk * (1 - wDyn); nv = nv * wDyn + vk * (1 - wDyn);
  }
  // reverse speed cap
  if (rev && nu < -sp.vrev) nu += (-sp.vrev - nu) * Math.min(1, dt * 4);
  s.ax = s.ax + ((nu - u) / dt - s.ax) * Math.min(1, dt * 10);
  s.ay = s.ay + (nu * nr - s.ay) * Math.min(1, dt * 10);
  s.h += nr * dt; s.r = nr;
  const c2 = Math.cos(s.h), s2 = Math.sin(s.h);
  s.vx = nu * c2 - nv * s2; s.vz = nu * s2 + nv * c2;
  // ---- move, then resolve contacts ----
  const px = s.x, pz = s.z;
  s.x += s.vx * dt; s.z += s.vz * dt;
  collide(s, sp, world);
  // ---- ground ----
  if (world.surface) {
    const hx = Math.cos(s.h) * sp.wb / 2, hz = Math.sin(s.h) * sp.wb / 2;
    let yf = world.surface(s.x + hx, s.z + hz, s.y + 0.6), yr = world.surface(s.x - hx, s.z - hz, s.y + 0.6);
    // already off the road (pushed onto a curb or into a corner)? never trap the car: let it move out freely
    const was = (px !== s.x || pz !== s.z) && (world.surface(px + hx, pz + hz, s.y + 0.6) == null || world.surface(px - hx, pz - hz, s.y + 0.6) == null);
    if (was) { yf ??= s.y; yr ??= s.y; }
    if (yf == null || yr == null || (!s.air && !was && Math.max(yf, yr) > s.y + 0.6)) {
      // no road there (or a step too tall to climb): a wall. Step back and bounce off along the travel direction
      s.x = px; s.z = pz; const sp2 = Math.hypot(s.vx, s.vz), fu = s.vx * Math.cos(s.h) + s.vz * Math.sin(s.h);
      if (sp2 > 6) s.bump = Math.min(1, sp2 / 20);
      if (sp2 > 1.2) s.hits.push({ zone: fu >= 0 ? 'front' : 'rear', dv: sp2 * 0.85, lx: fu >= 0 ? sp.len / 2 : -sp.len / 2, lz: 0 });
      s.vx *= -0.15; s.vz *= -0.15; s.r *= 0.5;
    } else {
      const yg = (yf + yr) / 2, grade = Math.atan2(yf - yr, sp.wb);
      if (s.air || s.y > yg + 0.35) {
        s.air = true; s.vy -= G * dt; s.y += s.vy * dt;
        if (s.y <= yg) { const vy = s.vy; s.bobV += vy * 0.6; s.y = yg; s.vy = 0; s.air = false; if (vy < -4) s.bump = 0.6; }
      } else {
        const ny = yg; s.vy = (ny - s.y) / dt; s.y = ny;
        // leaving a ramp lip fast: keep the upward speed and fly
        if (s.vy > 0.5 && grade < s.grade - 0.04 && au > 12) { s.air = true; }
        s.grade = grade;
      }
    }
  } else { s.y = 0; s.vy = 0; s.air = false; s.grade = 0; }
  s.speed = Math.hypot(s.vx, s.vz);
  const fu = s.vx * Math.cos(s.h) + s.vz * Math.sin(s.h);
  s.dist += Math.abs(fu) * dt;
  // wheel spin (radians): driven wheels spin up with wheelspin, rears lock with the handbrake
  const spinX = Math.sign(fu || 1) * s.slip * 8;
  s.spinF += (fu + (sp.drive !== 'r' ? spinX : 0)) / sp.rw * dt;
  s.spinR += (s.hb > 0.5 ? 0 : (fu + (sp.drive !== 'f' ? spinX : 0)) / sp.rw) * dt;
}

/** Three circles along the car against the world; impulses with restitution and friction. */
function collide(s: VehState, sp: CarSpec, world: DriveWorld) {
  if (!world.contact) return;
  const R = sp.wid / 2, off = sp.len / 2 - R;
  for (let it = 0; it < 2; it++) {
    const ch = Math.cos(s.h), sh = Math.sin(s.h);
    for (const o of [off, 0, -off]) {
      const cx = s.x + ch * o, cz = s.z + sh * o;
      const c = world.contact(cx, cz, R); if (!c) continue;
      s.x += c.nx * c.d; s.z += c.nz * c.d;
      if (it > 0) continue;
      // contact point on the circle edge, relative to the centre of mass
      const rx = ch * o - c.nx * R, rz = sh * o - c.nz * R;
      const pvx = s.vx - s.r * rz, pvz = s.vz + s.r * rx;
      const vn = pvx * c.nx + pvz * c.nz; if (vn >= 0) continue;
      const rn = rx * c.nz - rz * c.nx, e = 0.12;
      const j = -(1 + e) * vn / (1 / sp.mass + rn * rn / sp.iz);
      s.vx += j * c.nx / sp.mass; s.vz += j * c.nz / sp.mass; s.r += rn * j / sp.iz;
      // friction along the wall
      const tx = -c.nz, tz = c.nx, vt = pvx * tx + pvz * tz, rt = rx * tz - rz * tx;
      const jt = clamp(-vt / (1 / sp.mass + rt * rt / sp.iz), -0.35 * j, 0.35 * j);
      s.vx += jt * tx / sp.mass; s.vz += jt * tz / sp.mass; s.r += rt * jt / sp.iz;
      s.r = clamp(s.r, -2.5, 2.5);
      if (-vn > 3) s.bump = Math.max(s.bump, Math.min(1, -vn / 14));
      // where on the car it hit, in the car's frame (lx forward, lz to the right side of the model)
      const lx = rx * ch + rz * sh, lz = -rx * sh + rz * ch, dvh = -vn;
      if (dvh > 0.8 && s.hits.length < 16) {
        const zone: Hit['zone'] = Math.abs(lx) > sp.len / 2 - R * 0.6 ? (lx > 0 ? 'front' : 'rear') : lz > 0 ? 'right' : 'left';
        s.hits.push({ zone, dv: dvh, lx, lz });
      }
    }
  }
}
