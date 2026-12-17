// GovCon Tycoon: benefits and perks. The package you offer sets the fringe cost of every salary dollar
// (finance.ts posts it daily through fringeOf; rates.ts pools it), and it moves offer acceptance, applicant
// flow, morale and attrition (engagement.ts and people.ts read benefitValue).
// Default package for old saves: about 31% fringe at a $115k average salary, the rate the game used before.
import { G, log, money } from './ctx';
import { staffChanged } from './derived';
import type { Person } from '../core/state';

export type HealthTier = 'none' | 'bronze' | 'silver' | 'gold' | 'plat';
export interface BenPlan { health: HealthTier; hc: number; dental: number; vision: number; life: number; dis: number; k401: number; vest: 'now' | 'graded' | 'cliff'; pto: number; hol: number; par: number }
export type PerkId = 'util' | 'home' | 'pets' | 'commute' | 'gym' | 'phone' | 'tuition' | 'cert' | 'reloc';
export interface BenState { v: number; plan: BenPlan; perks: Partial<Record<PerkId, boolean>>; ch?: number; hist?: { d: number; what: string }[]; unl?: boolean }

export const HEALTH: Record<HealthTier, { name: string; prem: number; ded: number; val: number; text: string }> = {
  none: { name: 'No health plan', prem: 0, ded: 0, val: -14, text: 'Employees buy their own insurance. Most candidates with families walk away.' },
  bronze: { name: 'Bronze HDHP', prem: 640, ded: 6000, val: -3, text: 'High deductible plan with a health savings account. Cheap, and people notice.' },
  silver: { name: 'Silver PPO', prem: 880, ded: 3000, val: 0, text: 'The middle of the market for a federal contractor your size.' },
  gold: { name: 'Gold PPO', prem: 1060, ded: 1500, val: 3, text: 'Low deductible, broad network. Recruiters lead with it.' },
  plat: { name: 'Platinum PPO', prem: 1250, ded: 500, val: 5, text: 'Almost nothing out of pocket. Rare outside the big primes.' },
};
export const HEALTH_TIERS: HealthTier[] = ['none', 'bronze', 'silver', 'gold', 'plat'];
export const DENTAL = [{ name: 'None', cost: 0, val: -2 }, { name: 'Basic', cost: 40, val: 0 }, { name: 'Full, with orthodontia', cost: 65, val: 1 }];
export const VISION = [{ name: 'None', cost: 0, val: -1 }, { name: 'Vision plan', cost: 8, val: 0 }];
export const LIFE = [{ name: 'None', pct: 0, val: -0.5 }, { name: '1x salary', pct: 0.002, val: 0 }, { name: '2x salary', pct: 0.004, val: 0.5 }];
export const DIS = [{ name: 'None', pct: 0, val: -1.5 }, { name: 'Short-term only', pct: 0.004, val: -0.5 }, { name: 'Short and long-term', pct: 0.008, val: 0 }];
export const VEST: Record<BenPlan['vest'], { name: string; text: string; cost: number; val: number; keep: number }> = {
  now: { name: 'Immediate', text: 'The match is theirs on day one.', cost: 1, val: 1, keep: 1 },
  graded: { name: 'Six-year graded', text: '20% a year from year two. Some forfeits when people leave early.', cost: 0.93, val: 0, keep: 0.95 },
  cliff: { name: 'Three-year cliff', text: 'Nothing until three years, then all of it. People near the cliff stay; candidates notice.', cost: 0.88, val: -1.5, keep: 0.88 },
};
export interface PerkDef { id: PerkId; name: string; what: string; mo: number; who: string; val: (e: Pick<Person, 'mode' | 'fn' | 'level'>) => number }
const TECH = new Set(['swe', 'cyber', 'data', 'itops', 'pm']);
const EARLY = new Set(['intern', 'junior', 'mid']);
export const PERKS_HR: PerkDef[] = [
  { id: 'util', name: 'Utilities stipend', what: 'Helps remote and hybrid staff with power and heat at home.', mo: 50, who: 'remote and hybrid', val: e => e.mode === 'remote' ? 1 : e.mode === 'hybrid' ? 0.5 : 0 },
  { id: 'home', name: 'Home office', what: 'A desk, chair and monitor for people who work from home, then a small monthly allowance.', mo: 40, who: 'remote and hybrid', val: e => e.mode === 'remote' ? 1 : e.mode === 'hybrid' ? 0.6 : 0 },
  { id: 'pets', name: 'Pet insurance', what: 'Covers vet bills. Cheap, and people mention it in interviews.', mo: 25, who: 'everyone', val: () => 0.6 },
  { id: 'commute', name: 'Commuting and transit', what: 'Metro card, parking or vanpool for people who come in.', mo: 120, who: 'on-site and hybrid', val: e => e.mode === 'onsite' ? 1.5 : e.mode === 'hybrid' ? 0.8 : 0 },
  { id: 'gym', name: 'Gym membership', what: 'A membership at a chain gym near home or the office.', mo: 45, who: 'everyone', val: () => 0.8 },
  { id: 'phone', name: 'Phone and internet', what: 'A monthly allowance for a work phone line and home internet.', mo: 40, who: 'everyone', val: () => 0 },
  { id: 'tuition', name: 'Tuition assistance', what: 'Up to $5,250 a year for a degree. Mostly used by junior and mid-level staff, who then stay longer.', mo: 45, who: 'everyone (cost is average use)', val: e => EARLY.has(e.level) ? 1 : 0.3 },
  { id: 'cert', name: 'Certification reimbursement', what: 'Pays for exams and boot camps (Security+, CISSP, PMP, cloud). Technical staff value it most.', mo: 30, who: 'everyone (cost is average use)', val: e => TECH.has(e.fn) ? 1.2 : 0.4 },
  { id: 'reloc', name: 'Relocation', what: 'Moves senior and cleared hires from other cities. Paid once per hire, so it widens the pool for hard roles.', mo: 0, who: 'new senior and cleared hires', val: () => 0 },
];
/** Days people actually take under an unlimited PTO policy. */
export const UNL_DAYS = 13;
export function setUnlimited(on: boolean) { ben().unl = on; bump(); }
export const RELOC_COST = 9000, RELOC_SHARE = 0.35;
/** Payroll taxes and insurance you cannot change: FICA, unemployment and workers' compensation. */
export const TAX_PCT = 0.0875;
export const PAR_BIRTHS = 0.04; // share of staff who take parental leave in a year
export const K401_TAKE = 0.8;  // share of staff who contribute enough to get the full match

export const DEFAULT_PLAN = (): BenPlan => ({ health: 'silver', hc: 75, dental: 1, vision: 1, life: 1, dis: 2, k401: 4, vest: 'graded', pto: 15, hol: 11, par: 6 });
export function ben(): BenState {
  const S = G.S as any;
  if (!S.ben) S.ben = { v: 1, plan: DEFAULT_PLAN(), perks: { phone: true }, ch: 0, hist: [] };
  return S.ben;
}
let ver = 1; const bump = () => { ver++; cache.clear(); };
export const benVersion = () => ver;
const cache = new Map<string, number>();

/** Percent-of-salary part of fringe (taxes, leave, retirement, life and disability, parental leave). */
export function pctPart(p = ben().plan) {
  return TAX_PCT + ((ben().unl ? UNL_DAYS : p.pto) + p.hol) / 260 + p.k401 / 100 * K401_TAKE * VEST[p.vest].cost + LIFE[p.life].pct + DIS[p.dis].pct + p.par / 52 * PAR_BIRTHS;
}
/** Flat monthly dollars per person (health, dental, vision, perks), by work mode. */
export function flatPart(mode: Person['mode'], p = ben().plan, perks = ben().perks) {
  let m = (p.health === 'none' ? 0 : HEALTH[p.health].prem * p.hc / 100) + DENTAL[p.dental].cost + VISION[p.vision].cost;
  for (const d of PERKS_HR) if (perks[d.id] && d.mo) {
    if (d.id === 'util' || d.id === 'home') { if (mode !== 'onsite') m += d.mo * (mode === 'hybrid' ? 0.6 : 1); }
    else if (d.id === 'commute') { if (mode !== 'remote') m += d.mo * (mode === 'hybrid' ? 0.6 : 1); }
    else m += d.mo;
  }
  return m;
}
/** Fringe as a share of this person's salary (interns get taxes, holidays and perks only). Cached per package. */
export function fringeOf(e: Pick<Person, 'mode' | 'level' | 'salary'>) {
  const sal = Math.max(20000, e.salary || 0);
  const k = e.mode + (e.level === 'intern' ? 'i' : '') + '|' + Math.round(sal / 1000);
  let v = cache.get(k); if (v != null) return v;
  const p = ben().plan;
  if (e.level === 'intern') v = TAX_PCT + p.hol / 260 + flatPart(e.mode, { ...p, health: 'none', dental: 0, vision: 0 }) * 12 / sal;
  else v = pctPart(p) + flatPart(e.mode) * 12 / sal;
  if (cache.size > 4000) cache.clear();
  cache.set(k, v); return v;
}
/** Company fringe rate on today's payroll, for forecasts and runway. */
export function fringeRate() {
  const S = G.S; if (!S || !S.employees.length) return pctPart() + flatPart('remote') * 12 / 115000;
  let f = 0, s = 0; for (const e of S.employees) { f += e.salary * fringeOf(e); s += e.salary; }
  return s ? f / s : 0.31;
}
/** Monthly cost of the whole package today, split into its parts. */
export function packageCost() {
  const S = G.S, p = ben().plan, out: Record<string, number> = { taxes: 0, leave: 0, retire: 0, health: 0, dental: 0, vision: 0, lifedis: 0, parental: 0, perks: 0 };
  for (const e of S.employees) {
    const m = e.salary / 12, intern = e.level === 'intern';
    out.taxes += m * TAX_PCT; out.leave += m * ((intern ? 0 : ben().unl ? UNL_DAYS : p.pto) + p.hol) / 260;
    if (intern) { out.perks += flatPart(e.mode, { ...p, health: 'none', dental: 0, vision: 0 }); continue; }
    out.retire += m * p.k401 / 100 * K401_TAKE * VEST[p.vest].cost; out.lifedis += m * (LIFE[p.life].pct + DIS[p.dis].pct); out.parental += m * p.par / 52 * PAR_BIRTHS;
    out.health += p.health === 'none' ? 0 : HEALTH[p.health].prem * p.hc / 100; out.dental += DENTAL[p.dental].cost; out.vision += VISION[p.vision].cost;
    out.perks += flatPart(e.mode) - (p.health === 'none' ? 0 : HEALTH[p.health].prem * p.hc / 100) - DENTAL[p.dental].cost - VISION[p.vision].cost;
  }
  const total = Object.values(out).reduce((a, b) => a + b, 0);
  return { ...out, total };
}

/** How the package compares with the market, in points (0 = typical). Positive draws applicants and keeps people. */
export function planValue(p = ben().plan) {
  return (p.health === 'none' ? HEALTH.none.val : HEALTH[p.health].val + (p.hc - 75) / 5 * 0.6) + DENTAL[p.dental].val + VISION[p.vision].val + LIFE[p.life].val + DIS[p.dis].val
    + (p.k401 - 4) * 1.2 + VEST[p.vest].val + (ben().unl ? 2.5 : (p.pto - 15) * 0.35) + (p.hol - 11) * 0.3 + (p.par - 6) * 0.25;
}
export function perkValue(e: Pick<Person, 'mode' | 'fn' | 'level'>, perks = ben().perks) {
  let v = perks.phone ? 0 : -1;
  for (const d of PERKS_HR) if (perks[d.id]) v += d.val(e);
  return v;
}
/** Benefits plus perks for one person (or a prospective hire), in points. */
export function benefitValue(e: Pick<Person, 'mode' | 'fn' | 'level'>) {
  const k = 'v|' + e.mode + e.fn + e.level; let v = cache.get(k); if (v != null) return v;
  v = planValue() + perkValue(e); cache.set(k, v); return v;
}
/** Retention from the 401(k) vesting schedule: a cliff holds people with under three years. */
export function vestKeep(e: Person) { const p = ben().plan, t = G.S.day - (e.hiredDay ?? -9999); return p.vest === 'cliff' ? (t < 3 * 365 ? 0.85 : 1) : p.vest === 'graded' ? (t < 6 * 365 ? 0.95 : 1) : 1; }

// ---------- changes ----------
const PLAN_KEYS: (keyof BenPlan)[] = ['health', 'hc', 'dental', 'vision', 'life', 'dis', 'k401', 'vest', 'pto', 'hol', 'par'];
const LIMITS: Partial<Record<keyof BenPlan, [number, number]>> = { hc: [50, 100], dental: [0, 2], vision: [0, 1], life: [0, 2], dis: [0, 2], k401: [0, 8], pto: [10, 30], hol: [8, 13], par: [0, 16] };
/** Open enrollment: health, dental and vision changes take effect now but you can only switch once a quarter. */
export function setPlan(k: keyof BenPlan, v: any): string {
  const S = G.S, b = ben(); if (!PLAN_KEYS.includes(k)) return 'Unknown benefit.';
  if (k === 'health' && !HEALTH_TIERS.includes(v)) return 'Unknown plan.';
  if (k === 'vest' && !VEST[v as BenPlan['vest']]) return 'Unknown schedule.';
  if (LIMITS[k]) { const [a, z] = LIMITS[k]!; v = Math.max(a, Math.min(z, Math.round(+v))); }
  if ((b.plan as any)[k] === v) return '';
  const before = fringeRate(), oldV = planValue();
  const was = (b.plan as any)[k]; (b.plan as any)[k] = v; bump();
  const after = fringeRate(), dv = planValue() - oldV;
  // cutting benefits stings: a one-time morale hit beyond the lower target
  if (dv < -0.5) for (const e of S.employees) e.morale = Math.max(0, e.morale + Math.max(-6, dv * 0.8));
  note(`${LABEL[k]}: ${fmt(k, was)} to ${fmt(k, v)}. Fringe ${(before * 100).toFixed(1)}% to ${(after * 100).toFixed(1)}%.`);
  return '';
}
export function setPerk(id: PerkId, on: boolean): string {
  const S = G.S, b = ben(), d = PERKS_HR.find(x => x.id === id); if (!d) return 'Unknown perk.';
  if (!!b.perks[id] === on) return '';
  const before = fringeRate(); b.perks[id] = on; bump();
  if (!on) for (const e of S.employees) { const v = d.val(e); if (v > 0) e.morale = Math.max(0, e.morale - Math.min(4, v * 2)); }
  note(`${on ? 'Added' : 'Dropped'} ${d.name.toLowerCase()}. Fringe ${(before * 100).toFixed(1)}% to ${(fringeRate() * 100).toFixed(1)}%.`);
  return '';
}
export function resetPlan() { const b = ben(); b.plan = DEFAULT_PLAN(); b.perks = { phone: true }; bump(); note('Reset benefits to the standard package.'); return ''; }
const LABEL: Record<keyof BenPlan, string> = { health: 'Health plan', hc: 'Employer share of premiums', dental: 'Dental', vision: 'Vision', life: 'Life insurance', dis: 'Disability', k401: '401(k) match', vest: 'Vesting', pto: 'Paid time off', hol: 'Paid holidays', par: 'Parental leave' };
export function fmt(k: keyof BenPlan, v: any) {
  switch (k) { case 'health': return HEALTH[v as HealthTier].name; case 'hc': return v + '%'; case 'dental': return DENTAL[v].name; case 'vision': return VISION[v].name; case 'life': return LIFE[v].name; case 'dis': return DIS[v].name;
    case 'k401': return v ? `${v}% match` : 'No match'; case 'vest': return VEST[v as BenPlan['vest']].name; case 'pto': return `${v} days`; case 'hol': return `${v} days`; case 'par': return v ? `${v} weeks` : 'None'; }
  return String(v);
}
function note(what: string) { const b = ben(); (b.hist ||= []).unshift({ d: G.S.day, what }); if (b.hist.length > 20) b.hist.length = 20; b.ch = G.S.day; log(what); }
/** Relocation paid on a hire (called by lifecycle.ts when a senior or cleared person starts). */
export function relocates(e: Person) { return !!ben().perks.reloc && (['senior', 'manager', 'director', 'vp', 'svp', 'c'].includes(e.level) || e.clearance !== 'None'); }
/** Applicant flow for a requisition: benefits draw people; relocation widens the pool for senior and cleared roles. */
export function appealMult(r: { mode: Person['mode']; fn: Person['fn']; level: string; clearance: string }) {
  const v = benefitValue(r as any), reloc = relocates(r as any) ? 1.15 : 1;
  return Math.max(0.55, Math.min(1.6, 1 + v * 0.025)) * reloc;
}
export const benMoney = money;

// ---------- parental leave as it happens ----------
/** Days someone is out on parental leave, or 0. Leave takes them off their contract seat (derived.ts timeShare). */
export const onLeave = (e: Person) => { const x = (e as any).plv; return x && x >= G.S.day ? x : 0; };
/** A new baby: paid leave from the plan (or the six unpaid weeks the law allows when the plan offers none).
 * A generous plan earns loyalty; none at all sends some people back to the job market. Deterministic per person and year. */
export function dailyParental() {
  const S = G.S, p = ben().plan, yr = Math.floor(S.day / 360); let moved = false;
  for (const e of S.employees) {
    const x = e as any; if (x.plv && x.plv === S.day - 1) { moved = true; log(`${e.name} is back from parental leave.`); }
    if (x.pre || x.cof || onLeave(e)) continue;
    let h = yr * 2654435761 >>> 0; for (const ch of e.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    if (h % 360 !== S.day % 360 || (h >>> 9) % 1000 >= PAR_BIRTHS * 1000) continue;
    const weeks = p.par || 6; x.plv = S.day + weeks * 7; moved = true;
    if (p.par >= 12) { e.morale = Math.min(100, e.morale + 8); log(`${e.name} is out on ${weeks} weeks of paid parental leave. They told the team the policy is why they will stay.`, 'good'); }
    else if (p.par > 0) { e.morale = Math.min(100, e.morale + 3); log(`${e.name} is out on ${weeks} weeks of paid parental leave.`); }
    else { e.morale = Math.max(0, e.morale - 15); log(`${e.name} had a baby and took six unpaid weeks, because the plan has no paid parental leave. They are not happy about it.`, 'bad'); }
  }
  if (moved) staffChanged();
}
