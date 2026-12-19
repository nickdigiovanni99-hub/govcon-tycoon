// The founder's legacy: every company you sold, what it sold for, and what you learned. After an exit you start
// over with the same founder (older, more famous), the proceeds as starting capital, and the relationships you
// built (customers, partners, the people you met on the professional network) at a reduced but warm level.
// Contracts, staff, certifications and the facility clearance stay with the buyer. The non-compete in the deal
// keeps you from bidding against the buyer at its agencies for a few years. Former key people turn up later.
import { G, log, toast, money, gameDate } from './ctx';
import { AGENCIES, BACKGROUNDS } from '../config/content';
import type { GameState, Person } from '../core/state';
import { netState } from './network';
import { dayRoll } from './setup';

export interface LegacyRec { gen: number; company: string; buyer: string; kind: string; foundedYear: number; years: number; price: number; proceeds: number; peakRev: number; wins: number; heads: number; cofs: string[]; lesson: string[] }
export interface Alumnus { name: string; look: any; fn: any; level: string; title?: string; skill: number; clearance: string; was: string; company: string }
export interface Legacy {
  gen: number; fame: number; age: number; companies: LegacyRec[]; alumni: Alumnus[];
  carry?: { rel: Record<string, number>; prel: Record<string, number>; net: Record<string, number>; rep: number; personal: number; skills: any; xp: any; clearance: string; look: any; name: string; bg: string; proceeds: number; ownedYears: number; epoch: number };
  nonCompete?: { buyer: string; agencies: string[]; until: number; years: number };
  earn?: { buyer: string; total: number; paid: number; n: number; next: number };
  /** Achievements earned at any company you founded: id -> the company it was first earned with. */
  trophies?: Record<string, string>;
  /** Personal bests that follow the founder: minigame best runs and driving par records. */
  bests?: { mg?: any; drv?: any };
}
const yearOf = (day: number) => gameDate(day).getFullYear();
export const legacy = (): Legacy | undefined => (G.S as any)?.legacy;
export const fameLevel = (f: number) => f >= 120 ? 'A household name in the industry' : f >= 70 ? 'Well known in federal contracting' : f >= 35 ? 'Known around the Beltway' : f > 0 ? 'A founder people have heard of' : 'Unknown';

function lessons(sum: any, S: any): string[] {
  const out: string[] = [];
  const bidRate = sum.bids ? sum.wins / sum.bids : 0;
  if (sum.bids >= 5) out.push(bidRate >= 0.4 ? `You won ${Math.round(bidRate * 100)}% of your bids: capture before the RFP worked.` : `You won ${Math.round(bidRate * 100)}% of your bids. Fewer, warmer pursuits would have saved a lot of nights.`);
  const conc = (sum as any).conc; void conc;
  const byAg: Record<string, number> = {}; let tot = 0; for (const c of S.contracts) { byAg[c.agency] = (byAg[c.agency] || 0) + c.annual; tot += c.annual; }
  const top = Object.entries(byAg).sort((a, b) => b[1] - a[1])[0];
  if (top && tot && top[1] / tot > 0.5) out.push(`${Math.round(top[1] / tot * 100)}% of the work came from ${AGENCIES.find(a => a.id === top[0])?.name || top[0]}. The buyer priced in that risk.`);
  if (sum.earnout > 0) out.push(sum.earnPaid >= sum.earnout ? 'The earnout paid in full: the backlog carried it.' : `Only ${money(sum.earnPaid)} of the ${money(sum.earnout)} earnout paid. Cash at close is worth more than a promise.`);
  const dr: { name: string; eff: number; detail: string }[] = sum.drivers || [];
  const best = dr.slice().sort((a, b) => b.eff - a.eff)[0], worst = dr.slice().sort((a, b) => a.eff - b.eff)[0];
  if (best && best.eff > 0) out.push(`Buyers paid most for your ${best.name.toLowerCase()} (+${best.eff.toFixed(2)}x on the multiple).`);
  if (worst && worst.eff <= 0) out.push(`${worst.name} held the price back${worst.eff < 0 ? ` (${worst.eff.toFixed(2)}x)` : ''}: ${worst.detail.charAt(0).toLowerCase() + worst.detail.slice(1)}`);
  if (sum.cofs?.length) out.push(`${sum.cofs.join(' and ')} shared the ride and the payout.`);
  return out.slice(0, 5);
}

/** Called from exit.ts when a deal closes: update fame, write the record, and pack what carries over. */
export function recordExit(sum: any) {
  const S: any = G.S;
  const L: Legacy = S.legacy ||= { gen: 0, fame: 0, age: 0, companies: [], alumni: [] };
  L.gen = (L.gen || 0) + 1; L.age = (L.age || ({ grad: 23, engineer: 34, sales: 33, consulting: 35, capture: 38, finance: 39, co: 42, military: 41 } as any)[S.player?.bg] || 38) + Math.round(sum.years);
  L.fame = Math.round((L.fame || 0) + Math.max(5, Math.log10(Math.max(1, sum.price) / 1e5 + 1) * 22));
  L.companies.push({ gen: L.gen, company: sum.company, buyer: sum.buyer, kind: sum.kind, foundedYear: yearOf(S.founding?.day || 1), years: sum.years, price: sum.price, proceeds: sum.proceeds, peakRev: sum.peakRev, wins: sum.wins, heads: sum.heads, cofs: sum.cofs, lesson: lessons(sum, S) });
  const net = S.net?.conn || {}, keepNet: Record<string, number> = {};
  for (const id of Object.keys(net)) if (!id.startsWith('p:')) keepNet[id] = net[id];
  const prel: Record<string, number> = {}; for (const [co, p] of Object.entries<any>(S.partners || {})) if (p.rel > 0) prel[co] = p.rel;
  L.carry = { rel: { ...S.relations }, prel, net: keepNet, rep: S.rep, personal: S.personal || 0, skills: { ...S.player.skills }, xp: { ...S.player.xp }, clearance: S.player.clearance, look: S.player.look, name: S.player.name, bg: S.player.bg, proceeds: sum.proceedsClose ?? sum.proceeds, ownedYears: sum.years, epoch: (S.epoch || 0) + Math.round(Math.ceil(S.day / 365) * 365.25 / 7) * 7 };
  // your family and friends come with you: same people, same bonds (sim/life.ts)
  if (S.plife) (L.carry as any).plife = { at: S.day, life: JSON.parse(JSON.stringify(S.plife)) };
  // the people you would hire again
  const keep = (S.employees as Person[]).filter(e => !(e as any).cof && ['manager', 'director', 'vp', 'svp', 'c'].includes(e.level) && e.skill >= 6).sort((a, b) => b.skill - a.skill).slice(0, 6);
  L.alumni = [...(L.alumni || []), ...keep.map(e => ({ name: e.name, look: e.look, fn: e.fn, level: e.level, title: e.title, skill: e.skill, clearance: e.clearance, was: e.title || e.fn, company: sum.company }))].slice(-12);
  // trophies and personal bests follow the founder from company to company
  L.trophies ||= {}; for (const id of Object.keys(S.achievements || {})) L.trophies[id] ||= sum.company;
  L.bests = { mg: JSON.parse(JSON.stringify(S.mg || {})), drv: JSON.parse(JSON.stringify(S.drvRec || {})) };
  L.nonCompete = { buyer: sum.buyer, agencies: sum.agencies || [], until: 0, years: sum.nonCompete || 3 };
  L.earn = sum.earnMine > 0 ? { buyer: sum.buyer, total: sum.earnMine, paid: 0, n: 0, next: 0 } : undefined;
}

/** The new company: apply what carries over. Call right after newGame() for the next company. */
export function applyLegacy(S: GameState, L: Legacy) {
  const s: any = S, c = L.carry; s.legacy = { ...L, carry: undefined };
  if (!c) return;
  s.epoch = c.epoch || 0;
  // the proceeds replace the savings you started the first company with
  const savings = BACKGROUNDS.find(b => b.id === S.player.bg)?.cash || 0;
  S.cash = Math.round(Math.max(10000, S.cash - savings + Math.max(0, c.proceeds)));
  s.personal = c.personal;
  S.player.skills = { ...c.skills }; S.player.xp = { ...c.xp }; if (c.clearance && c.clearance !== 'None') S.player.clearance = c.clearance;
  for (const [o, v] of Object.entries(c.rel)) if (v > 0) S.relations[o] = Math.max(S.relations[o] || 0, Math.round(v * 0.4)); else if (v < 0) S.relations[o] = Math.round(v * 0.5);
  s.partners ||= {}; for (const [co, v] of Object.entries(c.prel)) s.partners[co] = { rel: Math.max(s.partners[co]?.rel || 0, Math.round(v * 0.5)), last: S.day, met: 0 };
  // standing carries forward, good or bad, plus the press that comes with an exit
  S.rep = Math.max(0, Math.round(S.rep + (c.rep - 20) * 0.3 + L.fame / 5));
  Object.assign(netState().conn, c.net);
  if (L.nonCompete) s.legacy.nonCompete = { ...L.nonCompete, until: S.day + L.nonCompete.years * 360 };
  if (L.earn && L.earn.paid < L.earn.total) s.legacy.earn = { ...L.earn, next: S.day + 90 };
  const pl = (c as any).plife;
  if (pl?.life) { // day numbers restart with the new company: shift every date by the same amount
    const sh = S.day - pl.at, f = (d?: number) => d == null ? d : d + sh, life = pl.life;
    for (const p of life.ppl || []) { p.seen = f(p.seen); if (p.born != null) p.born = f(p.born); }
    life.since = f(life.since); life.wedding = f(life.wedding); life.baby = f(life.baby); life.newborn = undefined;
    if (life.crush) life.crush.day = f(life.crush.day); for (const m of life.miles || []) m.d = f(m.d);
    s.plife = life;
  }
  s.legacy.alumniSeen = {};
  if (L.bests?.mg) s.mg = { ...L.bests.mg, ...(s.mg || {}) };
  if (L.bests?.drv) s.drvRec = { ...L.bests.drv, ...(s.drvRec || {}) };
  log(`Your new company starts with ${money(S.cash)} from your last exit, a reputation of ${S.rep}, and the people who still take your calls.`, 'big');
}

/** Win/bid hook (opps.ts canBid): the deal's non-compete blocks bidding at the buyer's agencies until it runs out. */
export function nonCompeteBlock(agency: string, prime?: string | null): string {
  const L: any = legacy(), nc = L?.nonCompete; if (!nc || !nc.until || G.S.day >= nc.until || !nc.agencies.includes(agency) || prime === nc.buyer) return '';
  return `Your non-compete with ${nc.buyer} covers ${AGENCIES.find(a => a.id === agency)?.name || agency} until ${yearOf(nc.until)}.`;
}
export function dailyLegacy() {
  const S: any = G.S, L: any = legacy(); if (!L) return;
  // earnout installments from the last sale land in your personal account each quarter
  const ea = L.earn; if (ea && ea.n < 4 && S.day >= ea.next) {
    const amt = ea.n === 3 ? ea.total - ea.paid : Math.round(ea.total / 4); ea.paid += amt; ea.n++; ea.next = S.day + 90;
    S.personal = Math.round(((S.personal || 0) + amt) * 100) / 100; (S.plog ||= []).push({ d: S.day, amt, m: `Earnout from ${ea.buyer}` }); if (S.plog.length > 200) S.plog.shift();
    log(`${ea.buyer} paid earnout installment ${ea.n} of 4: ${money(amt)} to your personal account.`, 'good'); toast(`Earnout payment: ${money(amt)}`);
    if (ea.n >= 4) L.earn = undefined;
  }
  const nc = L.nonCompete; if (nc?.until && S.day === nc.until) { log(`Your non-compete with ${nc.buyer} ended. Every agency is open to you again.`, 'good'); toast('Non-compete over'); }
  // people from your last company look you up
  if (S.day > 30 && L.alumni?.length && dayRoll('alum', 1 / 75)) {
    L.alumniSeen ||= {}; const a = L.alumni.find((x: Alumnus) => !L.alumniSeen[x.name]); if (!a) return; L.alumniSeen[a.name] = S.day;
    const p: any = { id: G.rng.id(), name: a.name, fn: a.fn, level: a.level, title: a.title, skill: a.skill, salary: 0, clearance: a.clearance, look: a.look, morale: 80, mode: 'hybrid', assign: '', wantsMode: 'any', met: true, known: true, alum: a.company };
    const lv = ({ manager: 155000, director: 190000, vp: 230000, svp: 275000, c: 340000 } as any)[a.level] || 150000; p.salary = Math.round(lv * 0.95 / 1000) * 1000; p.ask = p.salary;
    S.candidates.unshift(p);
    log(`${a.name}, who was ${a.was} at ${a.company}, heard about your new company and wants to talk. They are in your candidates list.`, 'big'); toast(`${a.name} wants to work with you again`);
  }
}
/** Past companies as jobs on your professional network profile (network.ts meProfile). */
export function legacyJobs(): { title: string; org: string; from: number; to: number | null }[] {
  const L = legacy(); if (!L?.companies?.length) return [];
  return L.companies.slice().reverse().map(r => ({ title: 'Founder and CEO', org: `${r.company} (sold to ${r.buyer})`, from: r.foundedYear, to: Math.round(r.foundedYear + r.years) }));
}

/** Achievements from companies you founded before this one (not yet earned here). */
export function pastTrophies(): { id: string; company: string }[] {
  const T = legacy()?.trophies || {}, now = G.S.achievements || {};
  return Object.entries(T).filter(([id]) => !now[id]).map(([id, company]) => ({ id, company }));
}
