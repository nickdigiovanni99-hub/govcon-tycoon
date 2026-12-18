// Owning a car: fuel, oil, tyres, brakes, battery, coolant, body damage by zone, upgrades, breakdowns, and the
// bills that come with it (gas, the auto shop, insurance, registration), all paid from your personal account
// (the company covers the shortfall as a founder expense, like every personal cost in the game).
//
// One CarCond per model you own, kept in S.carSim[model]. The 3D city calls carTick() every frame while you
// drive, with what the physics did (src/ui/c3/vehicle.ts), and carHits() after collisions. Rates are
// "game time": wear runs about 25x faster than in real life so maintenance comes up in normal play.
import { G, log, toast, money } from './ctx';
import { payPersonal, personal } from './money';
import { CAR_MODELS } from '../config/city';
import { autoLoanMonth } from './dealer';

export type Zone = 'front' | 'rear' | 'left' | 'right';
export interface Dent { zone: Zone; lx: number; lz: number; r: number; d: number }
export interface CarUpgrades { engine: number; tyres: number; brakes: number; susp: number; tint: number }
export interface CarCond {
  model: string;
  /** odometer, miles */ odo: number;
  /** fuel in the tank, US gallons */ fuel: number;
  /** oil life left 0..1 (the dash's oil-life %) */ oil: number;
  /** tyre tread left 0..1 */ tyres: number;
  /** brake pads left 0..1 */ pads: number;
  /** battery charge 0..1 and health 0..1 (old batteries hold less) */ batt: number; battH: number;
  /** engine health 0..1 (oil starvation, overheating, crashes) */ engine: number;
  /** body damage per zone 0..1 */ dmg: Record<Zone, number>;
  /** dents for the 3D body, in the car's frame */ dents: Dent[];
  up: CarUpgrades;
  /** a flat tyre or another breakdown that needs fixing ('' = fine) */ broken: string;
  /** coolant temperature, deg F */ temp: number;
  /** insurance claims in the last year, and the day of the last one */ claims: number; claimDay: number;
  /** day the registration renews */ regDue: number;
  /** service log: day, miles, what */ log: { d: number; mi: number; m: string }[];
  /** last day the clock ran on this car (idle battery drain, oil ageing) */ day: number;
  trans: 'auto' | 'manual';
}

export const TANK: Record<string, number> = { hatch: 12.4, sedan: 14.5, suv: 15.9, pickup: 26, van: 19.5, coupe: 15.6, lux: 21.9 };
export const GAS_PRICE = 3.49;          // $ per gallon, regular (premium for the coupe and the luxury SUV)
export const gasPrice = (model: string) => model === 'coupe' || model === 'lux' ? GAS_PRICE + 0.8 : GAS_PRICE;
const WEAR = 25;                         // game wear vs real life
const REG: Record<string, number> = { hatch: 72, sedan: 72, coupe: 115, suv: 115, van: 155, pickup: 155, lux: 155 };
const ZONES: Zone[] = ['front', 'rear', 'left', 'right'];

const S_ = () => G.S as any;
const price = (model: string) => (CAR_MODELS as any)[model]?.price || 31500;
const costK = (model: string) => Math.pow(price(model) / 31500, 0.7);
const r2 = (x: number) => Math.round(x * 100) / 100;

/** The condition of a car you own; created on first use (old saves, new purchases). */
export function carCond(want?: string): CarCond {
  const S = S_(), model: string = want || S.car?.model || 'sedan';
  S.carSim ||= {};
  let c = S.carSim[model] as CarCond;
  if (!c) {
    // your first car has some miles on it; cars from the dealer are new
    const used = !S.carSim.__any && model === (S.car?.model || 'sedan') && !(S.garage || []).some((g: any) => g.model !== model);
    c = S.carSim[model] = {
      model, odo: used ? 38412 : 12, fuel: (TANK[model] || 15) * (used ? 0.62 : 0.9), oil: used ? 0.42 : 1, tyres: used ? 0.58 : 1, pads: used ? 0.64 : 1,
      batt: 0.92, battH: used ? 0.78 : 1, engine: 1, dmg: { front: 0, rear: 0, left: 0, right: 0 }, dents: [],
      up: { engine: 0, tyres: 0, brakes: 0, susp: 0, tint: 0 }, broken: '', temp: 70, claims: 0, claimDay: -999,
      regDue: (S.day || 1) + (used ? 140 : 365), log: [], day: S.day || 1, trans: 'auto' as const,
    };
    S.carSim.__any = 1;
  }
  migrateCond(c, model, S.day || 1);
  return c;
}
/** Fill in fields added after a car was first saved. */
function migrateCond(c: any, model: string, day: number) {
  c.model ||= model; c.dmg ||= { front: 0, rear: 0, left: 0, right: 0 }; c.dents ||= []; c.log ||= [];
  c.up = { engine: 0, tyres: 0, brakes: 0, susp: 0, tint: 0, ...(c.up || {}) };
  for (const k of ['odo', 'fuel', 'oil', 'tyres', 'pads', 'batt', 'battH', 'engine', 'temp', 'claims']) if (!isFinite(c[k])) c[k] = k === 'temp' ? 70 : k === 'odo' || k === 'claims' ? 0 : 1;
  c.trans ||= 'auto'; c.broken ||= ''; if (!isFinite(c.regDue)) c.regDue = day + 200; if (!isFinite(c.day)) c.day = day;
}
/** Save migration (src/sim/game.ts): make sure the car you drive has a condition record. */
export function migrateCars(raw: any) {
  raw.car ||= { model: 'sedan', color: '#2f4a6b' }; raw.garage ||= [{ ...raw.car }];
  raw.carSim ||= {};
  for (const m of Object.keys(raw.carSim)) if (m !== '__any') migrateCond(raw.carSim[m], m, raw.day || 1);
}

/** What the physics needs to know about the car's condition and upgrades (src/ui/c3/vehicle.ts CarMods). */
export function carMods(c: CarCond) {
  const flat = c.broken === 'flat';
  return {
    tq: 1 + [0, 0.08, 0.16, 0.25][c.up.engine], mu: [0, 0.04, 0.08, 0.13][c.up.tyres], brake: [1, 1.08, 1.18][c.up.brakes], susp: c.up.susp,
    tyres: flat ? 0.02 : c.tyres, pads: c.pads, engine: c.engine,
    dmg: flat ? { ...c.dmg, right: Math.max(c.dmg.right, 0.9) } : c.dmg,
  };
}

// ---------- driving ----------
export interface TickIn { dt: number; speed: number; pwr: number; thr: number; brk: number; squeal: number; slip: number; hb: number; rpm: number; redline: number; limiter: boolean; hour: number; lights: boolean; engineOn: boolean }
export interface TickOut { stall?: string; warn?: string }
/** Called every frame while driving. Returns a breakdown ('fuel', 'engine', 'flat', 'overheat') when one happens. */
export function carTick(c: CarCond, t: TickIn): TickOut {
  const out: TickOut = {}, dt = t.dt, mi = t.speed * dt / 1609.34;
  c.odo += mi;
  // fuel: brake-specific consumption about 250 g/kWh at load, worse at light load; 6.2 lb a gallon. The engine
  // tune burns a bit more. Rate x4 so a tank lasts an in-game week or two of errands rather than months.
  if (t.engineOn) {
    const kw = t.pwr / 1000, bsfc = 250 + 180 * (1 - Math.min(1, t.thr + 0.15)) + c.up.engine * 12;
    c.fuel = Math.max(0, c.fuel - kw * bsfc / 1000 / 2.81 / 3600 * dt * 4);
    if (c.fuel <= 0) out.stall = 'fuel';
  }
  // oil: life drops with miles, faster at high revs; an empty sump kills the engine
  c.oil = Math.max(0, c.oil - mi * WEAR / 7500 * (1 + Math.max(0, t.rpm / t.redline - 0.7) * 2));
  // tyres: tread wears with miles and much faster when they squeal, spin or slide
  c.tyres = Math.max(0, c.tyres - (mi * WEAR / 45000) * (1 - c.up.tyres * 0.12) - (t.squeal * 0.6 + t.slip * 0.8 + (t.hb > 0.5 ? 0.4 : 0)) * t.speed * dt / 1609.34 * WEAR / 900);
  // pads: braking energy
  c.pads = Math.max(0, c.pads - t.brk * t.speed * dt * WEAR / 3.2e6 * (1 - c.up.brakes * 0.15));
  // battery: the alternator charges it while the engine runs; lights drain it otherwise
  if (t.engineOn) c.batt = Math.min(c.battH, c.batt + dt * 0.0015); else if (t.lights) c.batt = Math.max(0, c.batt - dt * 0.0006);
  // coolant: warms toward 195 F under load; a smashed radiator (front damage) can't hold temperature
  const amb = 55 + 20 * Math.sin((t.hour - 9) / 24 * Math.PI * 2);
  const target = t.engineOn ? 195 + t.pwr / 1000 * 0.12 + Math.max(0, c.dmg.front - 0.55) * 160 + (c.oil < 0.05 ? 30 : 0) : amb;
  const cool = t.engineOn ? 0.03 + Math.min(1, t.speed / 20) * 0.02 : 0.004;
  c.temp += (target - c.temp) * Math.min(1, dt * cool);
  // engine damage: overheating, running without oil, bouncing off the limiter
  if (c.temp > 240) c.engine = Math.max(0, c.engine - dt * (c.temp - 240) * 0.00025);
  if (c.oil <= 0.02 && t.engineOn) c.engine = Math.max(0, c.engine - dt * 0.002 * (t.rpm / 3000));
  if (t.limiter) c.engine = Math.max(0, c.engine - dt * 0.00012);
  if (c.temp > 262 && t.engineOn) { out.stall = 'overheat'; }
  if (c.engine < 0.12 && t.engineOn) out.stall = 'engine';
  // bald tyres blow out now and then at speed
  if (!c.broken && c.tyres < 0.06 && t.speed > 12 && Math.random() < dt * 0.02) { c.broken = 'flat'; out.stall = 'flat'; }
  return out;
}

/** Collisions from the physics: damage the zone, add a dent, and say how bad it was (0..1) for sounds. */
export function carHits(c: CarCond, hits: { zone: Zone; dv: number; lx: number; lz: number }[]) {
  let worst = 0;
  for (const h of hits) {
    if (h.dv < 2.2) continue;   // parking taps leave nothing
    const sev = Math.min(1, (h.dv - 2.2) / 16);
    c.dmg[h.zone] = Math.min(1, c.dmg[h.zone] + sev * 0.45);
    if (h.zone === 'front' && sev > 0.25) c.engine = Math.max(0, c.engine - sev * 0.12);
    if (sev > 0.05) {
      // merge with a dent close by, else start a new one (at most 24)
      const near = c.dents.find(d => Math.hypot(d.lx - h.lx, d.lz - h.lz) < 0.5);
      if (near) { near.d = Math.min(0.22, near.d + sev * 0.08); near.r = Math.min(0.9, near.r + sev * 0.1); }
      else { c.dents.push({ zone: h.zone, lx: h.lx, lz: h.lz, r: 0.35 + sev * 0.4, d: 0.03 + sev * 0.14 }); if (c.dents.length > 24) c.dents.shift(); }
    }
    worst = Math.max(worst, sev);
  }
  return worst;
}

/** Warning lights for the dash. */
export function carWarnings(c: CarCond) {
  const w: string[] = [];
  const tank = TANK[c.model] || 15;
  if (c.fuel / tank < 0.12) w.push('fuel');
  if (c.oil < 0.15) w.push('oil');
  if (c.engine < 0.6 || c.oil < 0.05) w.push('engine');
  if (c.batt < 0.3 || c.battH < 0.45) w.push('battery');
  if (c.temp > 235) w.push('temp');
  if (c.pads < 0.15) w.push('brake');
  if (c.tyres < 0.18 || c.broken === 'flat') w.push('tyre');
  if (c.oil > 0.05 && c.oil < 0.25) w.push('service');
  return w;
}

// ---------- the shop and the gas station ----------
const pay = (amt: number, what: string) => {
  amt = r2(amt);
  if (!payPersonal(amt, what)) return `That costs ${money(amt)}. You have ${money(personal())} personally and ${money(S_().cash)} in the company.`;
  return '';
};
const note = (c: CarCond, m: string) => { c.log.push({ d: S_().day, mi: Math.round(c.odo), m }); if (c.log.length > 40) c.log.shift(); };

export function fillQuote(c: CarCond, upTo = Infinity) {
  const tank = TANK[c.model] || 15, gal = Math.max(0, Math.min(tank - c.fuel, upTo / gasPrice(c.model)));
  return { gal: r2(gal), cost: r2(gal * gasPrice(c.model)) };
}
export function refuel(c: CarCond, dollars = Infinity) {
  const q = fillQuote(c, dollars); if (q.gal < 0.05) return 'The tank is full.';
  const e = pay(q.cost, `Gas: ${q.gal.toFixed(1)} gal`); if (e) return e;
  c.fuel += q.gal; if (c.broken === 'fuel') c.broken = '';
  toast(`Pumped ${q.gal.toFixed(1)} gal for ${money(q.cost)}`); return '';
}
/** Prices at the auto shop for this car. */
export function shopPrices(c: CarCond) {
  const k = costK(c.model), body = ZONES.reduce((a, z) => a + c.dmg[z], 0);
  return {
    oil: r2(79 * (k > 1.5 ? 1.6 : 1)), tyres: r2(4 * [165, 210, 285, 390][c.up.tyres] * k), pads: r2(289 * k), battery: r2(189 * Math.min(1.6, k)),
    body: r2(body * 3600 * k + c.dents.length * 45), engine: r2((1 - c.engine) * 7200 * k), flat: 35, tow: 185, roadside: 95,
    up: {
      engine: [0, 850, 2400, 5200].map(x => r2(x * k)), tyres: [0, 720, 1180, 1900].map(x => r2(x * k)), brakes: [0, 1350, 3200].map(x => r2(x * k)),
      susp: [0, 1600, 3800].map(x => r2(x * k)), tint: [0, 220, 260, 300], paint: r2(2900 * k),
    },
  };
}
export const UP_NAMES = {
  engine: ['Stock', 'Stage 1 tune (+8% torque)', 'Stage 2: intake, exhaust and tune (+16%)', 'Stage 3: turbo upgrade (+25%)'],
  tyres: ['All-season', 'Sport tyres', 'Performance tyres', 'Track tyres (semi-slick)'],
  brakes: ['Stock', 'Performance pads and rotors', 'Big brake kit'],
  susp: ['Stock', 'Sport springs and dampers', 'Coilovers'],
  tint: ['None', 'Light tint (50%)', 'Medium tint (35%)', 'Limo tint (5%)'],
};
const INS_DEDUCT = 500;
/** Auto shop jobs. Each returns '' on success or why not. */
export function shopJob(c: CarCond, job: string, arg?: any): string {
  const P = shopPrices(c), S = S_();
  const done = (m: string) => { note(c, m); log(`Potomac Auto Care: ${m}.`, 'good'); return ''; };
  switch (job) {
    case 'oil': { const e = pay(P.oil, 'Oil change'); if (e) return e; c.oil = 1; return done('oil and filter changed'); }
    case 'tyres': { const e = pay(P.tyres, 'New tyres'); if (e) return e; c.tyres = 1; if (c.broken === 'flat') c.broken = ''; return done('four new tyres, balanced and aligned'); }
    case 'pads': { const e = pay(P.pads, 'Brake pads and rotors'); if (e) return e; c.pads = 1; return done('brake pads and rotors replaced'); }
    case 'battery': { const e = pay(P.battery, 'New battery'); if (e) return e; c.batt = 1; c.battH = 1; return done('new battery'); }
    case 'flat': { const e = pay(P.flat, 'Flat tyre repair'); if (e) return e; c.broken = ''; c.tyres = Math.max(c.tyres, 0.25); return done('flat tyre patched'); }
    case 'engine': { if (c.engine > 0.97) return 'The engine is healthy.'; const e = pay(P.engine, 'Engine repair'); if (e) return e; c.engine = 1; c.temp = 195; return done('engine rebuilt'); }
    case 'body': case 'bodyIns': {
      if (P.body < 1) return 'The body is straight.';
      const ins = job === 'bodyIns', cost = ins ? Math.min(INS_DEDUCT, P.body) : P.body;
      const e = pay(cost, ins ? 'Collision repair: insurance deductible' : 'Collision repair'); if (e) return e;
      if (ins) { c.claims++; c.claimDay = S.day; }
      for (const z of ZONES) c.dmg[z] = 0; c.dents = [];
      return done(ins ? `body repaired through insurance (you paid the ${money(cost)} deductible; premiums go up)` : 'body straightened and painted');
    }
    case 'service': {
      // full service: oil, fluids, inspection; tops up the battery charge
      const cost = P.oil + 129; const e = pay(cost, 'Full service'); if (e) return e;
      c.oil = 1; c.batt = c.battH; c.temp = Math.min(c.temp, 195); return done('full service: oil, filters, fluids, inspection');
    }
    case 'up': {
      const [kind, lvl] = String(arg).split(':') as [keyof CarUpgrades, string]; const n = +lvl, list = (P.up as any)[kind] as number[];
      if (!list || !(n > 0) || n >= list.length) return 'Unknown upgrade.';
      if (c.up[kind] === n) return 'Already fitted.';
      const e = pay(list[n], `Upgrade: ${(UP_NAMES as any)[kind][n]}`); if (e) return e;
      c.up[kind] = n; if (kind === 'tyres') c.tyres = 1;
      return done(`fitted ${(UP_NAMES as any)[kind][n].toLowerCase()}`);
    }
    case 'paint': {
      const e = pay(P.up.paint, 'Respray'); if (e) return e;
      const col = String(arg); S.car.color = col; const g = (S.garage || []).find((x: any) => x.model === c.model); if (g) g.color = col;
      for (const z of ZONES) c.dmg[z] = Math.min(c.dmg[z], 0.1);
      return done('resprayed in a new color');
    }
  }
  return 'Unknown job.';
}
/** Roadside help where you broke down. */
export function roadside(c: CarCond, kind: 'fuel' | 'jump' | 'tow' | 'spare'): string {
  const P = shopPrices(c);
  if (kind === 'fuel') { const e = pay(P.roadside, 'Roadside assistance: fuel delivery'); if (e) return e; c.fuel = Math.max(c.fuel, 2); c.broken = ''; return ''; }
  if (kind === 'jump') { const e = pay(65, 'Roadside assistance: jump start'); if (e) return e; c.batt = Math.max(c.batt, 0.5); return ''; }
  if (kind === 'spare') { c.broken = ''; c.tyres = Math.max(c.tyres, 0.3); note(c, 'changed to the spare'); return ''; }
  const e = pay(P.tow, 'Tow to Potomac Auto Care'); if (e) return e; return '';
}

/** Police-written speeding tickets in the last year (camera tickets are fines only and never touch insurance). */
export function recentStops(): number { const S = S_() as any; return (S.tickets || []).filter((t: any) => t.k === 'police' && S.day - t.d < 365).length; }
/** Insurance premium per month for a car. */
export function insurance(c: CarCond) {
  const S = S_(), recent = c.claims > 0 && S.day - c.claimDay < 365 ? c.claims : 0;
  return r2(58 + price(c.model) * 0.0011 * (1 + c.up.engine * 0.08) + recent * 32 + recentStops() * 24);
}
/** D.C.-style fines by how far over the limit you were. */
export function ticketFine(over: number, kind: 'camera' | 'police') { const f = over <= 15 ? 100 : over <= 20 ? 150 : over <= 25 ? 250 : 400; return kind === 'police' ? f + 50 : f; }
/** A speeding ticket from a speed camera (mailed, fine only) or a police stop (fine plus higher insurance). */
export function speedTicket(kind: 'camera' | 'police', mph: number, limit: number) {
  const S = S_() as any, over = Math.round(mph - limit), fine = ticketFine(over, kind);
  (S.tickets ||= []).push({ d: S.day, k: kind, mph: Math.round(mph), lim: limit, fine }); if (S.tickets.length > 40) S.tickets.shift();
  payPersonal(fine, kind === 'camera' ? `Speed camera ticket: ${Math.round(mph)} in a ${limit}` : `Speeding ticket: ${Math.round(mph)} in a ${limit}`);
  const n = recentStops();
  if (kind === 'camera') { log(`Speed camera ticket in the mail: ${Math.round(mph)} mph in a ${limit} zone, ${money(fine)}.`, 'bad'); toast(`Speed camera flash: ${Math.round(mph)} in a ${limit}. ${money(fine)} ticket.`, 'bad'); }
  else { log(`Pulled over for ${Math.round(mph)} mph in a ${limit}: ${money(fine)} fine. Car insurance goes up $24 a month for a year${n >= 2 ? ` (${n} stops this year)` : ''}.`, 'bad');
    toast(`Pulled over: ${Math.round(mph)} in a ${limit}. ${money(fine)} fine, insurance up.`, 'bad'); }
  return fine;
}
export const registration = (model: string) => REG[model] || 95;
/** Month close: insurance on every car you own, registrations that came due. */
export function carMonth() {
  autoLoanMonth();
  const S = S_(); if (!S.carSim) return;
  for (const g of (S.garage || [{ ...(S.car || { model: 'sedan' }) }])) {
    const c = carCond(g.model), ins = insurance(c);
    payPersonal(ins, `Car insurance: ${(CAR_MODELS as any)[g.model]?.name || g.model}`);
    if (S.day >= c.regDue) { payPersonal(registration(g.model), `DMV registration: ${(CAR_MODELS as any)[g.model]?.name || g.model}`); c.regDue += 365; log(`Renewed the registration on your ${(CAR_MODELS as any)[g.model]?.name || 'car'} (${money(registration(g.model))}).`); }
    if (c.claims && S.day - c.claimDay > 365) c.claims = 0;
  }
}
/** Days pass while the car sits: the battery self-discharges and oil ages. Call when you get in. */
export function carIdle(c: CarCond) {
  const S = S_(), days = Math.max(0, (S.day || 1) - c.day); c.day = S.day || 1; if (!days) return;
  c.batt = Math.max(0, c.batt - days * 0.004); c.oil = Math.max(0, c.oil - days / 365 * WEAR / 10);
  c.battH = Math.max(0.2, c.battH - days / 1500); c.temp = 70;
}
/** A one-paragraph inspection report. */
export function carReport(c: CarCond) {
  const pc = (x: number) => Math.round(x * 100) + '%';
  const tank = TANK[c.model] || 15, body = ZONES.filter(z => c.dmg[z] > 0.04).map(z => `${z} ${pc(c.dmg[z])}`);
  return `Odometer ${Math.round(c.odo).toLocaleString('en-US')} mi. Fuel ${c.fuel.toFixed(1)} of ${tank} gal. Oil life ${pc(c.oil)}. Tyre tread ${pc(c.tyres)}${c.broken === 'flat' ? ' (one flat)' : ''}. Brake pads ${pc(c.pads)}. Battery ${pc(c.battH)} health. Engine ${pc(c.engine)}.` +
    (body.length ? ` Body damage: ${body.join(', ')}${c.dents.length ? `, ${c.dents.length} dents` : ''}.` : ' Body straight.') +
    ` Insurance ${money(insurance(c))}/month. Registration renews ${c.regDue - (S_().day || 1)} days from now.`;
}
