// Player car physics for the 3D city: an arcade-sim "bicycle" model.
//
// - Engine: a torque curve over rpm, an automatic gearbox with shift times and kick-down, a torque converter
//   that lets the engine rev at launch, a rev limiter and engine braking. Per-car torque is solved so that the
//   car's 0-60 mph time matches its rating (sedan ~8 s, coupe ~6 s), and drag is set so it tops out at its
//   governed top speed with a natural taper rather than a wall.
// - Tyres: front and rear axles with slip angles and a smooth saturating lateral force, load transfer under
//   braking and acceleration, a friction circle on the rear axle and a handbrake that drops rear grip.
//   At walking pace the model blends into kinematic steering so parking is calm and nothing jitters.
// - Steering: input ramps in and out, the lock shrinks with speed so you can't spin it by tapping a key.
// - Collisions: the car is three circles along its length; contacts push it out and apply an impulse with a
//   little restitution and friction, so hits stop you, spin you a bit and never jitter.
// - Ground: an optional surface function gives the height under each axle (ramps, bridges, tunnels); no
//   surface means a wall. The car pitches to the slope, goes airborne over crests and lands on its springs.
// - Visuals: pitch, roll and bob come out of spring-dampers fed by the accelerations, plus wheel spin and steer.

export interface DriveKeys { up: boolean; down: boolean; left: boolean; right: boolean; brake: boolean }

export interface CarSpec {
  mass: number; wb: number; a: number; b: number; cgH: number; rw: number; iz: number;
  idle: number; redline: number; tq: number; gears: number[]; final: number; vmax: number;
  cdA: number; crr: number; brakeG: number; mu: number; vrev: number; drive: 'f' | 'r' | 'a';
  len: number; wid: number;
}

export interface VehState {
  x: number; z: number; h: number; vx: number; vz: number; steer: number; speed: number;
  y: number; vy: number; air: boolean; r: number; rpm: number; gear: number; thr: number; brk: number; hb: number; inp: number;
  shiftT: number; ax: number; ay: number; pitch: number; pitchV: number; roll: number; rollV: number; bob: number; bobV: number;
  grade: number; bank: number; spinF: number; spinR: number; slip: number; braking: boolean; reverse: boolean; bump: number; dist: number; revHold: number;
}

export function newVehState(): VehState {
  return { x: 0, z: 0, h: 0, vx: 0, vz: 0, steer: 0, speed: 0, y: 0, vy: 0, air: false, r: 0, rpm: 800, gear: 1, thr: 0, brk: 0, hb: 0, inp: 0,
    shiftT: 0, ax: 0, ay: 0, pitch: 0, pitchV: 0, roll: 0, rollV: 0, bob: 0, bobV: 0, grade: 0, bank: 0, spinF: 0, spinR: 0, slip: 0,
    braking: false, reverse: false, bump: 0, dist: 0, revHold: 0 };
}

/** What the car can touch. All optional; positions are world metres (x, z). */
export interface DriveWorld {
  /** Deepest contact of a circle with solid things: outward normal and depth, or null. */
  contact?(x: number, z: number, R: number): { nx: number; nz: number; d: number } | null;
  /** Height of the drivable surface near yHint, or null where a car can't be (a wall). */
  surface?(x: number, z: number, yHint: number): number | null;
}

const G = 9.81, MPH60 = 26.822;
const GEARS = [3.1, 2.05, 1.48, 1.14, 0.9, 0.74];

// normalised torque curve (rpm, share of peak): fat mid-range, falling off toward the limiter
const TQ: [number, number][] = [[0, 0.5], [800, 0.55], [1800, 0.78], [2800, 0.93], [3800, 1.0], [4800, 0.98], [5600, 0.9], [6200, 0.8], [6600, 0.66], [7000, 0.4]];
function torqueAt(rpm: number, redline: number) {
  const k = rpm * 6600 / redline;   // stretch the curve to the engine's redline
  for (let i = 1; i < TQ.length; i++) if (k <= TQ[i][0]) { const [r0, t0] = TQ[i - 1], [r1, t1] = TQ[i]; return t0 + (t1 - t0) * (k - r0) / (r1 - r0); }
  return 0.4;
}

type Base = { mass: number; wb: number; fw: number; cgH: number; rw: number; len: number; wid: number; redline: number; drive: 'f' | 'r' | 'a'; mu: number; gears: number };
const BASES: Record<string, Base> = {
  sedan: { mass: 1520, wb: 2.83, fw: 0.58, cgH: 0.52, rw: 0.345, len: 4.85, wid: 1.86, redline: 6600, drive: 'f', mu: 1.0, gears: 6 },
  coupe: { mass: 1480, wb: 2.84, fw: 0.53, cgH: 0.46, rw: 0.35, len: 4.7, wid: 1.89, redline: 7200, drive: 'r', mu: 1.1, gears: 6 },
  hatch: { mass: 1320, wb: 2.63, fw: 0.6, cgH: 0.52, rw: 0.33, len: 4.25, wid: 1.8, redline: 6500, drive: 'f', mu: 0.98, gears: 6 },
  suv: { mass: 1720, wb: 2.69, fw: 0.57, cgH: 0.64, rw: 0.37, len: 4.7, wid: 1.88, redline: 6200, drive: 'a', mu: 0.95, gears: 6 },
  lux: { mass: 2450, wb: 3.15, fw: 0.53, cgH: 0.7, rw: 0.4, len: 5.15, wid: 2.0, redline: 6000, drive: 'a', mu: 0.97, gears: 6 },
  van: { mass: 2050, wb: 3.16, fw: 0.56, cgH: 0.68, rw: 0.36, len: 5.1, wid: 1.99, redline: 6000, drive: 'f', mu: 0.92, gears: 6 },
  pickup: { mass: 2300, wb: 3.66, fw: 0.57, cgH: 0.72, rw: 0.41, len: 5.8, wid: 2.03, redline: 5800, drive: 'r', mu: 0.92, gears: 6 },
  box: { mass: 5200, wb: 4.16, fw: 0.45, cgH: 1.0, rw: 0.42, len: 6.4, wid: 2.2, redline: 4200, drive: 'r', mu: 0.85, gears: 5 },
};
const TYPE_OF: Record<string, string> = { taxi: 'sedan', police: 'sedan', delivery: 'box', ambulance: 'box' };

/** Straight-line launch at full throttle; returns seconds to 60 mph (99 if it never gets there). */
function launch(sp: CarSpec) {
  const s = newVehState(), k = { up: true, down: false, left: false, right: false, brake: false }; let t = 0;
  while (t < 30) { stepVehicle(s, sp, k, 1 / 30); t += 1 / 30; if (s.speed >= MPH60) return t; }
  return 99;
}

const specCache = new Map<string, CarSpec>();
/** Car spec from its type and the game's ratings: top (m/s, the old arcade cap) and accel (m/s^2 rating). */
export function specFor(model: string, top = 22, acc = 8.5): CarSpec {
  const key = model + '|' + top + '|' + acc; let sp = specCache.get(key); if (sp) return sp;
  const B = BASES[TYPE_OF[model] || model] || BASES.sedan;
  // ratings to real numbers: the old 22 m/s sedan becomes an 86 mph car that does 0-60 in about 8 s
  const vmax = top * 1.75, t60 = Math.max(4.2, 8.0 * Math.pow(8.5 / acc, 0.9) * (B.mass > 4000 ? 2.2 : 1));
  const gears = GEARS.slice(0, B.gears);
  const final = B.redline * 0.96 * 2 * Math.PI / 60 * B.rw / (vmax * gears[gears.length - 1]);
  sp = { mass: B.mass, wb: B.wb, a: B.wb * (1 - B.fw), b: B.wb * B.fw, cgH: B.cgH, rw: B.rw, iz: B.mass * B.wb * B.wb * 0.26,
    idle: 800, redline: B.redline, tq: 300, gears, final, vmax, cdA: 0.4, crr: 0.013, brakeG: 0.95, mu: B.mu, vrev: 9, drive: B.drive, len: B.len, wid: B.wid };
  // solve peak torque for the 0-60 time, then drag so the car settles at vmax in top gear near the limiter
  for (let it = 0; it < 3; it++) {
    let lo = 50, hi = 3000;
    for (let k = 0; k < 18; k++) { const mid = (lo + hi) / 2; sp.tq = mid; if (launch(sp) > t60) lo = mid; else hi = mid; }
    sp.tq = (lo + hi) / 2;
    const g = gears[gears.length - 1], rpm = vmax / sp.rw * g * final * 60 / (2 * Math.PI);
    const fTop = torqueAt(rpm, sp.redline) * sp.tq * g * final * 0.9 / sp.rw;
    sp.cdA = Math.max(0.3, (fTop * 0.62 - sp.crr * sp.mass * G) / (vmax * vmax));
  }
  specCache.set(key, sp); return sp;
}

/** Engine + gearbox: updates rpm, gear and shift timer, returns drive force at the wheels (N, along travel). */
function engineForce(sp: CarSpec, s: VehState, thr: number, dt: number) {
  const u = Math.abs(fwd(s));
  const gi = Math.max(1, Math.abs(s.gear)) - 1, ratio = (s.gear < 0 ? 3.3 : sp.gears[gi]) * sp.final;
  const wheelRpm = u / sp.rw * 60 / (2 * Math.PI) * ratio;
  // torque converter: in first and reverse the engine flares toward a stall speed under throttle and the
  // converter multiplies torque until the wheels catch up
  const stall = sp.idle + thr * (sp.redline * 0.42 - sp.idle), low = Math.abs(s.gear) === 1;
  const rpm = Math.max(sp.idle, wheelRpm, low ? stall : 0);
  const tc = low ? 1 + 0.35 * Math.max(0, 1 - wheelRpm / stall) : 1;
  s.rpm += (rpm - s.rpm) * Math.min(1, dt * 14);
  if (s.shiftT > 0) s.shiftT -= dt;
  // automatic shifting (not in reverse)
  if (s.gear > 0 && s.shiftT <= 0) {
    const up = sp.idle + (sp.redline * 0.93 - sp.idle) * (0.25 + 0.75 * thr);
    const down = 1300 + thr * sp.redline * 0.35;
    if (wheelRpm > up && s.gear < sp.gears.length) { s.gear++; s.shiftT = 0.24; }
    else if (s.gear > 1) {
      const lower = wheelRpm * sp.gears[s.gear - 2] / sp.gears[s.gear - 1];
      if (wheelRpm < down && lower < sp.redline * 0.82) { s.gear--; s.shiftT = 0.18; }
    }
  }
  let f = torqueAt(s.rpm, sp.redline) * sp.tq * thr * tc * ratio * 0.9 / sp.rw;
  if (s.shiftT > 0) f *= 0.2;                           // torque cut while the box changes gear
  if (wheelRpm > sp.redline) f = 0;                     // limiter
  // engine braking off throttle (stronger in low gears)
  if (thr < 0.05 && u > 1) f -= (0.04 + 0.08 * s.rpm / sp.redline) * ratio / sp.final * sp.mass * 0.35;
  return f;
}
function fwd(s: VehState) { return s.vx * Math.cos(s.h) + s.vz * Math.sin(s.h); }

const sat = (x: number) => Math.tanh(x);
const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x;

/** Advance the car by dt seconds. */
export function stepVehicle(s: VehState, sp: CarSpec, k: DriveKeys, dt: number, world: DriveWorld = {}) {
  dt = Math.min(dt, 0.1);
  const n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
  for (let i = 0; i < n; i++) substep(s, sp, k, h, world);
  // visual suspension: spring-dampers driven by the accelerations
  const w = 9, z = 0.5;
  const pT = clamp(s.ax * 0.0055, -0.065, 0.045), rT = clamp(-s.ay * 0.0065, -0.07, 0.07);
  s.pitchV += (w * w * (pT - s.pitch) - 2 * z * w * s.pitchV) * dt; s.pitch += s.pitchV * dt;
  s.rollV += (w * w * (rT - s.roll) - 2 * z * w * s.rollV) * dt; s.roll += s.rollV * dt;
  const road = 0.004 * Math.sin(s.dist * 1.9) * Math.min(1, s.speed / 8) + 0.0025 * Math.sin(s.dist * 4.3 + 1) * Math.min(1, s.speed / 15);
  s.bobV += (14 * 14 * (road - s.bob) - 2 * 0.35 * 14 * s.bobV) * dt; s.bob += s.bobV * dt;
  s.bump = Math.max(0, s.bump - dt * 2.5);
}

function substep(s: VehState, sp: CarSpec, k: DriveKeys, dt: number, world: DriveWorld) {
  const ch = Math.cos(s.h), sh = Math.sin(s.h);
  let u = s.vx * ch + s.vz * sh, v = -s.vx * sh + s.vz * ch;
  const m = sp.mass, L = sp.wb;
  // ---- inputs: gear selection, throttle and brake ramps ----
  if (s.gear > 0 && k.down && !k.up && u < 0.6) { s.revHold += dt; if (s.revHold > 0.15) { s.gear = -1; s.revHold = 0; } } else if (s.gear > 0) s.revHold = 0;
  if (s.gear < 0 && k.up && !k.down && u > -0.6) s.gear = 1;
  const rev = s.gear < 0; s.reverse = rev;
  const gas = rev ? k.down : k.up, stop = rev ? k.up : (k.down && u > 0.3);
  s.thr += clamp((gas ? 1 : 0) - s.thr, -dt * 7, dt * 3.2);
  s.brk += clamp((stop ? 1 : 0) - s.brk, -dt * 8, dt * 4.5);
  s.hb += clamp((k.brake ? 1 : 0) - s.hb, -dt * 6, dt * 10);
  s.braking = s.brk > 0.15 || (s.hb > 0.3 && Math.abs(u) > 1);
  // steering: ramp the input, scale the lock down with speed so the front tyres stay near their grip limit
  const want = (k.right ? 1 : 0) - (k.left ? 1 : 0);
  const rate = want === 0 ? 4.5 : Math.sign(want) !== Math.sign(s.inp) && s.inp !== 0 ? 6 : 2.6;
  s.inp += clamp(want - s.inp, -dt * rate, dt * rate);
  const au = Math.abs(u), lock = clamp(sp.mu * G * L / Math.max(1, u * u) * 1.35 + 0.045, 0.07, 0.5);
  s.steer = s.inp * lock;
  const d = s.steer;
  // ---- loads (with load transfer from the last longitudinal accel) ----
  const Fz = m * G, tr = clamp(m * s.ax * sp.cgH / L, -0.3 * Fz, 0.3 * Fz);
  const Fzf = Fz * sp.b / L - tr, Fzr = Fz * sp.a / L + tr;
  // ---- longitudinal ----
  // engine reads forward speed from s via fwd(); keep s.vx/vz current
  let Fdrive = engineForce(sp, s, s.thr, dt) * (rev ? -1 : 1);
  const driveLoad = sp.drive === 'f' ? Fzf : sp.drive === 'r' ? Fzr : Fz;
  const tracCap = sp.mu * driveLoad * 1.05;
  s.slip = Math.max(0, Math.abs(Fdrive) / tracCap - 1);
  Fdrive = clamp(Fdrive, -tracCap, tracCap);
  const roll = sp.crr * Fz * Math.tanh(u / 0.4), drag = sp.cdA * u * Math.abs(u);
  const Fbrake = s.brk * sp.brakeG * Fz * Math.tanh(u / 0.25) * (0.35 + 0.65 * Math.min(1, s.brk * 1.4));
  const Fhb = s.hb * 0.55 * Fzr * Math.tanh(u / 0.3);
  const Fgrade = -Fz * Math.sin(s.grade);
  let Fx = Fdrive - roll - drag - Fbrake - Fhb + Fgrade;
  // ---- lateral: tyre slip angles with a smooth saturating force ----
  const muF = sp.mu, muR = sp.mu * 1.06 * (1 - 0.6 * s.hb);
  const kS = 16;      // cornering stiffness per unit load (1/rad)
  const cd = Math.cos(d), sd = Math.sin(d);
  const vfy = v + sp.a * s.r, vfLat = -u * sd + vfy * cd, vfLon = u * cd + vfy * sd;
  const vrLat = v - sp.b * s.r, vrLon = u;
  const aF = Math.atan2(vfLat, Math.max(0.6, Math.abs(vfLon))), aR = Math.atan2(vrLat, Math.max(0.6, Math.abs(vrLon)));
  let Fyf = -muF * Fzf * sat(kS * aF / muF);
  const rearX = Math.min(0.95, Math.abs(Fhb + (sp.drive !== 'f' ? Fdrive * (sp.drive === 'a' ? 0.5 : 1) : 0)) / (muR * Fzr + 1));
  let Fyr = -muR * Fzr * Math.sqrt(1 - rearX * rearX) * sat(kS * aR / Math.max(0.2, muR));
  if (s.air) { Fx = Fgrade * 0 - drag; Fyf = 0; Fyr = 0; }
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
      s.x = px; s.z = pz; const sp2 = Math.hypot(s.vx, s.vz);
      if (sp2 > 6) s.bump = Math.min(1, sp2 / 20);
      s.vx *= -0.15; s.vz *= -0.15; s.r *= 0.5;
    } else {
      const yg = (yf + yr) / 2, grade = Math.atan2(yf - yr, sp.wb);
      if (s.air || s.y > yg + 0.35) {
        s.air = true; s.vy -= G * dt; s.y += s.vy * dt;
        if (s.y <= yg) { s.bobV += s.vy * 0.6; s.y = yg; s.vy = 0; s.air = false; if (s.vy < -4) s.bump = 0.6; }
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
  // wheel spin (radians): rear spins up with wheelspin, locks with the handbrake
  s.spinF += fu / sp.rw * dt;
  s.spinR += (s.hb > 0.5 ? 0 : (fu + (sp.drive !== 'f' ? Math.sign(fu || 1) * s.slip * 8 : 0)) / sp.rw) * dt;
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
    }
  }
}
