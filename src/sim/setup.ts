// New-game options: where you start, how hard the world is, and who starts with you.
// The setup screen (src/ui/newgame.ts) reads these tables; newGame (sim/game.ts) calls applyStart() with the picks.
// applyFounding() turns the saved picks into balance knobs every time a game starts or loads.
import { G, log } from './ctx';
import { BALANCE as B, LEVELS, FN_PAY_MULT } from '../config/balance';
import { BACKGROUNDS, BUYERS, PRIMES, FIRST, LAST, FUNCTIONS, type FnId } from '../config/content';
import { makeLook, type Look } from '../config/looks';
import { titlesFor, fitLevel } from '../config/positions';
import { cityOf } from '../config/cities';
import type { GameState, Person } from '../core/state';
import { post } from '../core/ledger';

// ---------- cities ----------
/** access: how easily D.C. headquarters buyers see you (1 = next door). talent: hiring pool size. col: cost of living. */
export interface CityStart { id: string; access: number; talent: number; col: number; diff: number; note: string }
export const CITY_START: Record<string, CityStart> = {
  dc: { id: 'dc', access: 1, talent: 1, col: 1, diff: 0, note: 'Every agency headquarters is a short drive. The deepest cleared talent pool. High rent.' },
  ric: { id: 'ric', access: 0.85, talent: 0.8, col: 0.75, diff: 2, note: 'Two hours from D.C. by car. Virginia state IT and DLA Aviation are in town.' },
  hsv: { id: 'hsv', access: 0.7, talent: 0.85, col: 0.65, diff: 3, note: 'Redstone Arsenal and NASA Marshall next door, a cleared engineering workforce, cheap living. D.C. is a flight away.' },
  sd: { id: 'sd', access: 0.6, talent: 0.8, col: 1.15, diff: 4, note: 'A Navy town with NIWC Pacific. Expensive, and five hours from headquarters buyers.' },
  nyc: { id: 'nyc', access: 0.65, talent: 0.9, col: 1.4, diff: 4, note: 'Big talent pool and FEMA Region 2, but little federal IT and the highest rent anywhere.' },
  la: { id: 'la', access: 0.55, talent: 0.85, col: 1.2, diff: 5, note: 'Space Systems Command and the space primes. Expensive and a long way from D.C.' },
  mia: { id: 'mia', access: 0.55, talent: 0.7, col: 0.95, diff: 5, note: 'SOUTHCOM and Miami-Dade County. A small cleared workforce.' },
  sea: { id: 'sea', access: 0.5, talent: 0.8, col: 1.1, diff: 5, note: 'Cloud talent and the Puget Sound shipyard. Very few federal buyers in town.' },
  las: { id: 'las', access: 0.45, talent: 0.6, col: 0.8, diff: 6, note: 'Nellis AFB and Clark County. Cheap, but a thin talent pool and a long flight to D.C.' },
  cle: { id: 'cle', access: 0.4, talent: 0.6, col: 0.6, diff: 7, note: 'NASA Glenn and Ohio state IT. Cheap rent, a thin cleared talent pool, and a flight to every D.C. meeting.' },
};
export const START_CITIES = Object.keys(CITY_START);
export const cityStart = (id?: string) => CITY_START[id || 'dc'] || CITY_START.dc;
export const homeCityOf = () => ((G.S as any)?.homeCity as string) || 'dc';
/** Buying offices in a city (federal and state). */
export const localBuyers = (city: string) => BUYERS.filter((b: any) => (b.city || 'dc') === city);
/** Win-chance line for being based far from D.C. headquarters buyers, until you lease an office. Hooked from opps.ts winChance. */
export function remoteHQPenalty(office: string): [string, number] | null {
  const S: any = G.S, home = homeCityOf(); if (home === 'dc' || S.office !== 'home') return null;
  const b: any = BUYERS.find(x => x.id === office); if (!b || b.city) return null;
  const v = -Math.round((1 - cityStart(home).access) * 10); if (!v) return null;
  return [`Based in ${cityOf(home).name}, far from ${b.short}`, v];
}

// ---------- sandbox ----------
export type Sandbox = { events: 'rare' | 'normal' | 'frequent'; compliance: 'lenient' | 'normal' | 'strict'; patience: 'patient' | 'normal' | 'impatient' };
export const SANDBOX_DEFAULT: Sandbox = { events: 'normal', compliance: 'normal', patience: 'normal' };
export const SANDBOX_OPTS: { k: keyof Sandbox; name: string; what: string; opts: [string, string, number][] }[] = [
  { k: 'events', name: 'Random events', what: 'Office surprises, partner calls and walk-ins.', opts: [['rare', 'Rare', -1], ['normal', 'Normal', 0], ['frequent', 'Frequent', 1]] },
  { k: 'compliance', name: 'Compliance', what: 'How hard CPARS and contracting officers hit an understaffed contract.', opts: [['lenient', 'Lenient', -1], ['normal', 'Normal', 0], ['strict', 'Strict', 2]] },
  { k: 'patience', name: 'Customer patience', what: 'How often buyers take meetings and how much a relationship counts.', opts: [['patient', 'Patient', -1], ['normal', 'Normal', 0], ['impatient', 'Impatient', 2]] },
];

// ---------- backgrounds: who you start knowing ----------
export const BG_START: Record<string, { offices: [string, number][]; primes: [string, number][]; age: number; diff: number }> = {
  co: { offices: [['gsa.fas', 18], ['va.tac', 15], ['dhs.uscis', 12]], primes: [], age: 46, diff: 2 },
  military: { offices: [['army.eis', 16], ['usaf.hanscom', 12]], primes: [[PRIMES[0], 8]], age: 44, diff: 2 },
  consulting: { offices: [['cms.oagm', 15], ['irs.itpa', 12]], primes: [[PRIMES[1], 10]], age: 36, diff: 3 },
  engineer: { offices: [['gsa.tts', 8]], primes: [], age: 33, diff: 4 },
  finance: { offices: [], primes: [[PRIMES[4], 8]], age: 40, diff: 3 },
  sales: { offices: [['dhs.cisa', 14], ['nih.cit', 14], ['state.irm', 12]], primes: [[PRIMES[2], 10], [PRIMES[3], 8]], age: 38, diff: 3 },
  capture: { offices: [['navy.navwar', 6]], primes: [[PRIMES[1], 12], [PRIMES[5], 8]], age: 37, diff: 3 },
  grad: { offices: [], primes: [], age: 23, diff: 8 },
};

// ---------- co-founder candidates ----------
export type Pers = 'cautious' | 'bold' | 'steady' | 'restless';
export const PERS: Record<Pers, { name: string; text: string }> = {
  cautious: { name: 'Cautious', text: 'Guards the cash. Objects to risky bids and big hires.' },
  bold: { name: 'Bold', text: 'Wants to chase bigger work. Gets restless when you sit on cash.' },
  steady: { name: 'Steady', text: 'Rarely objects. Wants a clear role and fair pay.' },
  restless: { name: 'Restless', text: 'Brilliant and impatient. Will take an outside offer if they feel stuck.' },
};
export interface CofCand { id: string; name: string; look: Look; bg: string; fn: FnId; level: string; skill: number; pers: Pers; capital: number; equity: number; clearance: string; offices: string[]; prime?: string; story: string }
const BG_FN: Record<string, FnId[]> = { co: ['contracts'], military: ['pm', 'cyber'], consulting: ['ba', 'pm'], engineer: ['swe', 'cyber', 'data'], finance: ['fin'], sales: ['bd'], capture: ['prop', 'bd'] };
const STORIES: Record<string, string[]> = {
  co: ['Left a contracting shop at {ag} after fifteen years. Knows every clause by heart.', 'Ran source selections at {ag}. Wants to be on the other side of the table.'],
  military: ['Retired lieutenant colonel. Ran a signal battalion and still gets calls from {ag}.', 'Former intelligence officer with a TS/SCI and friends at {ag}.'],
  consulting: ['Ran a big-four practice serving {ag}. Tired of billing hours for someone else.', 'A turnaround consultant who has rescued three failing programs at {ag}.'],
  engineer: ['Built the platform half of {ag} runs on, as a subcontractor. Writes code on weekends for fun.', 'A security architect who led a red team that broke into {ag} (with permission).'],
  finance: ['A controller who took a contractor through a DCAA audit without a finding.', 'Former private equity associate who priced deals for defense services firms.'],
  sales: ['Sold cloud contracts to {ag} for eight years. Has the CIO on speed dial.', 'A channel partner manager who knows every prime\'s small business liaison.'],
  capture: ['Capture director at a big prime. Won a $400M recompete at {ag}.', 'Proposal manager with a 60% win rate and a color team checklist for everything.'],
};
// first names that read as one gender, so a co-founder's name matches their portrait (the rest of FIRST is either)
const FIRST_F = ['Priya', 'Elena', 'Mei', 'Grace', 'Hannah', 'Sofia', 'Aisha', 'Chloe', 'Tessa', 'Nadia', 'Leah', 'Yuki', 'Imani', 'Zara', 'Rosa'];
const FIRST_M = ['Marcus', 'Andre', 'Omar', 'Diego', 'Kwame', 'Liam', 'Noah', 'Raj', 'Victor', 'Ben', 'Hector', 'Owen', 'Caleb', 'Ethan'];
// a small seeded generator so the setup screen can deal candidates before the game (and its rng) exists
function prng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function cofEquityAsk(skill: number, capital: number, level: string) {
  return Math.round(Math.max(0.06, Math.min(0.35, 0.07 + (skill - 6) * 0.035 + capital / 1e6 * 0.12 + (level === 'vp' ? 0.03 : 0))) * 100) / 100;
}
export function genCofCands(seed: number, n = 6, exclude: string[] = []): CofCand[] {
  const r = prng(seed), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length) % a.length];
  const bgs = ['co', 'military', 'consulting', 'engineer', 'finance', 'sales', 'capture'].filter(b => !exclude.includes(b));
  const out: CofCand[] = [];
  for (let i = 0; i < n; i++) {
    const bg = bgs[i % bgs.length], fn = pick(BG_FN[bg]), level = fitLevel(fn, r() < 0.45 ? 'vp' : 'director');
    const skill = 6 + Math.floor(r() * 4), pers = pick(['cautious', 'bold', 'steady', 'restless', 'steady', 'cautious'] as Pers[]);
    const capital = Math.round((r() < 0.3 ? 0 : 15000 + r() * (bg === 'finance' ? 220000 : 110000)) / 5000) * 5000;
    const fed = BUYERS.filter((b: any) => b.agency !== 'sled' && !b.city), offs = [pick(fed).id]; if (r() < 0.5) offs.push(pick(fed).id);
    const ag = (BUYERS.find((b: any) => b.id === offs[0]) as any).short;
    const look = makeLook(r, { business: true }), fem = String((look as any).body || '').startsWith('f');
    out.push({ id: 'cf' + seed.toString(36) + i, name: pick(FIRST.filter(n => !(fem ? FIRST_M : FIRST_F).includes(n))) + ' ' + pick(LAST), look, bg, fn, level, skill, pers, capital,
      equity: cofEquityAsk(skill, capital, level), clearance: bg === 'military' ? (r() < 0.5 ? 'TS/SCI' : 'Secret') : r() < 0.2 ? 'Secret' : 'None',
      offices: [...new Set(offs)], prime: bg === 'sales' || bg === 'capture' || r() < 0.25 ? pick(PRIMES) : undefined, story: pick(STORIES[bg]).replace('{ag}', ag) });
  }
  return out;
}
/** A daily chance roll that does not draw from the game's main random stream, so rare founder events (a buy-in offer,
 *  an inbound acquirer, an old colleague calling) leave the rest of the simulation unchanged on days they do not fire. */
export function dayRoll(salt: string, p: number) {
  const S: any = G.S; let h = ((S.seed >>> 0) ^ Math.imul(S.day + 1, 0x9e3779b1)) >>> 0;
  for (let i = 0; i < salt.length; i++) h = Math.imul(h ^ salt.charCodeAt(i), 0x01000193) >>> 0;
  return prng(h)() < p;
}
export const bgName = (id: string) => BACKGROUNDS.find(b => b.id === id)?.name || id;

// ---------- difficulty ----------
export interface StartPicks { bg: string; city: string; certs: string[]; cofs: CofCand[]; sandbox: Sandbox; legacy?: boolean }
export function difficulty(p: StartPicks): { score: number; label: string; parts: [string, number][] } {
  const parts: [string, number][] = [];
  parts.push([`Background: ${bgName(p.bg)}`, BG_START[p.bg]?.diff ?? 3]);
  parts.push([`Home: ${cityOf(p.city).name}`, cityStart(p.city).diff]);
  const sa = p.certs.filter(c => c !== 'SB').length; if (sa) parts.push([`Set-asides you claim (${sa})`, -Math.min(3, sa)]); else parts.push(['No set-aside designations', 1]);
  if (p.cofs.length) parts.push([`Co-founders (${p.cofs.length})`, -Math.min(3, p.cofs.length * 1.2)]);
  for (const o of SANDBOX_OPTS) { const v = o.opts.find(x => x[0] === p.sandbox[o.k])![2]; if (v) parts.push([`${o.name}: ${p.sandbox[o.k]}`, v]); }
  if (p.legacy) parts.push(['Starting capital and contacts from your last company', -2]);
  const raw = parts.reduce((a, x) => a + x[1], 0), score = Math.max(1, Math.min(10, Math.round((raw + 3) * 10 / 18)));
  return { score, label: score <= 2 ? 'Relaxed' : score <= 4 ? 'Standard' : score <= 6 ? 'Hard' : score <= 8 ? 'Very hard' : 'Brutal', parts };
}

// ---------- applying the picks to a new state ----------
/** Turn a candidate into a co-founder on staff. Used at setup and when someone buys in later. */
export function cofPerson(c: CofCand, day: number): Person {
  const lv = c.level, tl = titlesFor(c.fn, lv), market = marketSalary(c.fn, lv);
  const p: any = { id: c.id, name: c.name, fn: c.fn, level: lv, title: tl[0], skill: c.skill, salary: 0, clearance: c.clearance,
    look: c.look, morale: 86, mode: 'hybrid', assign: FUNCTIONS[c.fn].ws, wantsMode: 'any', hiredDay: day, met: true, known: true,
    contacts: c.offices.map(o => ({ office: o })),
    cof: { equity: c.equity, capital: c.capital, pers: c.pers, bg: c.bg, trust: 72, joined: day, market, beats: 0, story: c.story, prime: c.prime } };
  return p;
}
export function marketSalary(fn: FnId, level: string) { const L = LEVELS.find(l => l.id === level) || LEVELS[5]; return Math.round((L.min + L.max) / 2 * (FN_PAY_MULT[fn] || 1) / 1000) * 1000; }

export function applyStart(S: GameState, p: { city?: string; cofs?: CofCand[]; sandbox?: Sandbox }) {
  const s: any = S, city = p.city && CITY_START[p.city] ? p.city : 'dc', cs = cityStart(city);
  s.homeCity = city; if (city !== 'dc') { s.city = city; s.cx = null; s.cy = null; }
  s.founding = { city, sandbox: { ...SANDBOX_DEFAULT, ...(p.sandbox || {}) }, bg: S.player.bg, day: S.day };
  // cost of living: a cheap city stretches your savings, an expensive one eats them
  S.cash = Math.round(S.cash + (1 - cs.col) * 20000);
  // who you know from your old job, and the buyers in your own town
  const st = BG_START[S.player.bg]; if (st) {
    for (const [o, v] of st.offices) S.relations[o] = Math.max(S.relations[o] || 0, Math.round(v * (city === 'dc' ? 1 : 0.8)));
    s.partners ||= {}; for (const [co, v] of st.primes) s.partners[co] = { rel: v, last: S.day, met: 0 };
  }
  if (city !== 'dc') for (const b of localBuyers(city)) S.relations[b.id] = Math.max(S.relations[b.id] || 0, 12);
  // co-founders: their money goes in, their stake comes out of yours
  const cofs = p.cofs || []; let eq = 0;
  for (const c of cofs) {
    const e = cofPerson(c, S.day); S.employees.push(e); eq += c.equity;
    if (c.capital) post(S, { d: S.day, a: 'equity', pl: 0, cash: c.capital, m: `Capital from co-founder ${c.name}` });
    for (const o of c.offices) S.relations[o] = Math.max(S.relations[o] || 0, 10);
    if (c.prime) { s.partners ||= {}; s.partners[c.prime] = { rel: Math.max(s.partners[c.prime]?.rel || 0, 12), last: S.day, met: 0 }; }
  }
  s.ownership = Math.max(0.2, 1 - eq);
}

// ---------- balance knobs from the picks (applied on new game and on load) ----------
const BASE = { reqBaseRate: B.people.reqBaseRate, candidatesBase: B.people.candidatesBase, understaffed: B.cpars.understaffed, badRep: B.cpars.badRep, meetCooldown: B.capture.meetCooldown, meetMinRel: B.capture.meetMinRel, relWeight: B.win.relWeight };
export function applyFounding() {
  const S: any = G.S, f = S?.founding, sb: Sandbox = { ...SANDBOX_DEFAULT, ...(f?.sandbox || {}) }, cs = cityStart(S?.homeCity);
  const fame = S?.legacy?.fame || 0;
  B.people.reqBaseRate = BASE.reqBaseRate * cs.talent * (1 + Math.min(0.3, fame / 300));
  B.people.candidatesBase = Math.max(3, Math.round(BASE.candidatesBase * cs.talent));
  const cm = sb.compliance === 'lenient' ? 0.6 : sb.compliance === 'strict' ? 1.5 : 1;
  B.cpars.understaffed = BASE.understaffed * cm; B.cpars.badRep = BASE.badRep * cm;
  B.capture.meetCooldown = Math.round(BASE.meetCooldown * (sb.patience === 'patient' ? 0.75 : sb.patience === 'impatient' ? 1.4 : 1));
  B.capture.meetMinRel = BASE.meetMinRel + (sb.patience === 'patient' ? -3 : sb.patience === 'impatient' ? 4 : 0);
  B.win.relWeight = BASE.relWeight * (sb.patience === 'patient' ? 1.15 : sb.patience === 'impatient' ? 0.85 : 1);
}
/** Random-event frequency: nudges the office-surprise cooldown each day (sim/quirks.ts keeps its own clock in quirkLast). */
export function dailySandbox() {
  const S: any = G.S, ev = S.founding?.sandbox?.events; if (!ev || ev === 'normal') return;
  if (ev === 'rare' && G.rng.chance(0.6)) S.quirkLast = Math.max(S.quirkLast ?? -99, S.day - 3);
  if (ev === 'frequent' && G.rng.chance(0.5)) S.quirkLast = -99;
}
export function foundingSummary() {
  const S: any = G.S, f = S.founding; if (!f) return null;
  return { city: cityOf(S.homeCity).name, sandbox: f.sandbox as Sandbox, rating: f.rating as number | undefined, label: f.label as string | undefined };
}
void log;
