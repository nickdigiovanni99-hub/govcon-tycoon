// What the company is worth, and selling it. companyValue() breaks the valuation into the drivers a buyer looks at:
// a revenue multiple moved by margin, backlog, growth, past performance, certifications, a facility clearance,
// leadership depth and brand, less a discount for leaning on one customer, plus net cash. Offers come two ways:
// a larger firm calls out of the blue now and then once you are big enough, or you hire a banker to run a sale
// process (months, a retainer, a success fee, and several bids). Accepting a deal ends this company; legacy.ts
// carries the founder, the money and the relationships into the next one.
import { fclGranted } from './fcl';
import { G, log, toast, money, changed } from './ctx';
import { post } from '../core/ledger';
import { ttm } from './derived';
import { hasCred, CREDS } from './credentials';
import { loanBalance } from './loans';
import { rivals } from './rivals';
import { PRIMES, AGENCIES } from '../config/content';
import { cofs, capTable } from './cofounders';
import { recordExit } from './legacy';
import { dayRoll } from './setup';

export interface Driver { k: string; name: string; eff: number; detail: string }
export interface Valuation { value: number; equity: number; ttm: number; mult: number; base: number; cash: number; debt: number; margin: number; backlog: number; growth: number; drivers: Driver[]; day: number; small: boolean }
let cache: Valuation | null = null, cacheKey = '';

const NON_OP = new Set(['personal', 'owner', 'equity', 'loan']);
function marginOf(months: any[]) {
  let rev = 0, cost = 0;
  for (const m of months) for (const [k, v] of Object.entries(m.pl || {})) { if (k === 'revenue') rev += (v as number) || 0; else if (!NON_OP.has(k)) cost -= (v as number) || 0; }
  return rev > 0 ? (rev - cost) / rev : 0;
}
export const backlogValue = () => G.S.contracts.filter(c => !c.terminated).reduce((a, c) => a + c.annual * Math.max(0, c.months - c.monthsDone) / 12, 0);
/** A cleared facility: a security officer on staff and cleared people to protect. */
export const hasFacilityClearance = () => fclGranted();

const CRED_SHORT: Record<string, string> = { iso9001: 'ISO 9001', iso27001: 'ISO 27001', dcaa: 'DCAA accounting', cmmc2: 'CMMC Level 2', cmmi3: 'CMMI Level 3' };
export function companyValue(): Valuation {
  const S: any = G.S, key = S.day + ':' + S.months.length + ':' + S.employees.length + ':' + Math.round(S.cash / 1e4);
  if (cache && cacheKey === key) return cache;
  const t = ttm(), prev = S.months.slice(-24, -12).reduce((a: number, m: any) => a + (m.pl.revenue || 0), 0);
  const margin = marginOf(S.months.slice(-12)), backlog = backlogValue(), growth = prev > 0 ? t / prev - 1 : 0;
  const d: Driver[] = [], add = (k: string, name: string, eff: number, detail: string) => d.push({ k, name, eff: Math.round(eff * 100) / 100, detail });
  const base = 0.75;
  add('margin', 'Margin', t > 0 ? Math.max(-0.35, Math.min(0.3, (margin - 0.08) * 2.5)) : 0, t > 0 ? `${(margin * 100).toFixed(1)}% over the last year. Buyers pay up for profit above 8%.` : 'No revenue yet, so no margin to show.');
  const by = t > 0 ? backlog / t : 0;
  add('backlog', 'Backlog', Math.min(0.35, by * 0.1), `${money(backlog)} of signed work left, ${by.toFixed(1)} years of revenue.`);
  add('growth', 'Growth', prev > 0 ? Math.max(-0.25, Math.min(0.25, growth * 0.4)) : 0, prev > 0 ? `${growth >= 0 ? '+' : ''}${Math.round(growth * 100)}% year over year.` : 'Not enough history to show growth yet.');
  const pp = S.pastPerf.filter((p: any) => !p.bad), avg = pp.length ? pp.reduce((a: number, p: any) => a + (p.rating || 3), 0) / pp.length : 0;
  add('pp', 'Past performance', pp.length ? Math.max(-0.15, Math.min(0.2, (avg - 3) * 0.12 + Math.min(0.08, pp.length * 0.01))) : -0.05, pp.length ? `${pp.length} references, average CPARS ${avg.toFixed(1)}.` : 'No completed contracts to point to.');
  const held = CREDS.filter(c => hasCred(c.id));
  add('certs', 'Certifications', Math.min(0.15, held.length * 0.035), held.length ? held.map(c => CRED_SHORT[c.id] || c.name).join(', ') : 'No ISO, CMMI or CMMC credentials.');
  const fcl = hasFacilityClearance();
  add('fcl', 'Facility clearance', fcl ? 0.2 : 0, fcl ? 'Cleared facility with a security officer: classified work transfers to a buyer.' : 'No facility clearance. Buyers who do classified work pay less.');
  const leaders = S.employees.filter((e: any) => ['manager', 'director', 'vp', 'svp', 'c'].includes(e.level));
  const lead = leaders.length ? Math.min(0.22, leaders.reduce((a: number, e: any) => a + ((e.skill - 5) * 0.012 + 0.012) * (e.level === 'manager' ? 0.5 : 1), 0)) : -0.12;
  add('lead', 'Leadership team', lead, leaders.length ? `${leaders.length} managers and above. A buyer wants a company that runs without you.` : 'No managers or directors: the company runs through you, and a buyer prices in that key-person risk.');
  add('brand', 'Brand', Math.max(-0.1, Math.min(0.15, (S.rep - 30) / 300)), `Reputation ${Math.round(S.rep)}.`);
  const byAg: Record<string, number> = {}; let tot = 0; for (const c of S.contracts.filter((c: any) => !c.terminated)) { byAg[c.agency] = (byAg[c.agency] || 0) + c.annual; tot += c.annual; }
  const top = Object.entries(byAg).sort((a, b) => b[1] - a[1])[0], share = top && tot ? top[1] / tot : 0;
  add('conc', 'Customer concentration', share > 0.4 ? -Math.min(0.3, (share - 0.4) * 0.6) : 0, top ? `${Math.round(share * 100)}% of contract value is ${AGENCIES.find(a => a.id === top[0])?.name || top[0]}.` : 'No contracts yet.');
  const mult = Math.max(0.25, base + d.reduce((a, x) => a + x.eff, 0));
  const debt = loanBalance(), cash = Math.max(0, S.cash);
  // a very young company sells for its backlog and its cash, not a multiple of almost nothing
  const small = t < 500000, op = small ? Math.max(t * mult, backlog * 0.25) : t * mult;
  const value = Math.max(0, Math.round((op + cash - debt) / 1000) * 1000);
  cache = { value, equity: value, ttm: t, mult, base, cash, debt, margin, backlog, growth, drivers: d, day: S.day, small }; cacheKey = key;
  return cache;
}

// ---------- offers ----------
export interface Offer { id: string; buyer: string; kind: 'acquire' | 'merge'; price: number; cashPct: number; earnout: number; earnTarget: number; retention: number; retain: string[]; nonCompete: number; agencies: string[]; until: number; via: 'inbound' | 'banker'; countered?: boolean; note: string }
interface ExitState { offers: Offer[]; banker?: { start: number; until: number; retainer: number }; lastInbound?: number; declined: number; done?: any }
const xs = (): ExitState => { const S: any = G.S; const x = (S.exitx ||= { offers: [], declined: 0 }); x.offers ||= []; return x; };
export const exitOffers = () => xs().offers.filter(o => o.until >= G.S.day);
export const bankerState = () => xs().banker;
export const soldSummary = () => (G.S as any).sold;
export const EXIT_MIN_TTM = 3e6;
export const BANKER = { retainer: 75000, success: 0.02, minTtm: 2e6 };

function buyers(n: number) {
  const t = ttm(), big = rivals().filter(r => r.rev > t * 1.2).map(r => r.name);
  const pool = [...PRIMES, ...big]; const out: string[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(G.rng.next() * pool.length), 1)[0]);
  return out;
}
function makeOffer(buyer: string, via: Offer['via'], strength: number): Offer {
  const S: any = G.S, v = companyValue(), rng = G.rng;
  const price = Math.round(Math.max(v.value, 250000) * strength / 10000) * 10000;
  const cashPct = Math.round((0.6 + rng.next() * 0.35) * 20) / 20, earn = Math.round(price * (1 - cashPct) / 10000) * 10000;
  const byAg: Record<string, number> = {}; for (const c of S.contracts) byAg[c.agency] = (byAg[c.agency] || 0) + c.annual;
  const ags = Object.entries(byAg).sort((a, b) => b[1] - a[1]).slice(0, PRIMES.includes(buyer) ? 3 : 2).map(x => x[0]);
  const keys = S.employees.filter((e: any) => ['director', 'vp', 'svp', 'c'].includes(e.level)).sort((a: any, b: any) => b.skill - a.skill).slice(0, 3).map((e: any) => e.name);
  const merge = !PRIMES.includes(buyer) && rng.chance(0.35);
  return { id: rng.id(), buyer, kind: merge ? 'merge' : 'acquire', price, cashPct, earnout: earn, earnTarget: Math.round(v.ttm * (1.05 + rng.next() * 0.15) / 1000) * 1000,
    retention: rng.pick([12, 18, 24]), retain: keys, nonCompete: rng.pick([2, 3, 3, 4, 5]), agencies: ags, until: S.day + (via === 'banker' ? 30 : 21), via,
    note: merge ? `${buyer} wants to merge: you sell, and the combined firm keeps their name.` : PRIMES.includes(buyer) ? `${buyer} wants a small-business arm with your customers and past performance.` : `${buyer} is consolidating and wants your contracts and people.` };
}
/** Daily: inbound offers now and then, and the banker's sale process. Fame and size draw attention. */
export function dailyExit() {
  const S: any = G.S, x = xs(); if (S.sold) return;
  x.offers = x.offers.filter(o => o.until >= S.day);
  const t = ttm(), fame = S.legacy?.fame || 0;
  if (t >= EXIT_MIN_TTM && !x.offers.length && !x.banker && (!x.lastInbound || S.day - x.lastInbound > 200) && dayRoll('inbound', (1 / 360) * (1 + fame / 100))) {
    x.lastInbound = S.day; const o = makeOffer(buyers(1)[0], 'inbound', 0.85 + G.rng.next() * 0.35); x.offers.push(o);
    log(`${o.buyer} called about buying ${S.player.company}: ${money(o.price)}. Open Company value to look at the terms.`, 'big'); toast(`Acquisition offer from ${o.buyer}`);
  }
  if (x.banker && S.day >= x.banker.until) {
    const n = 3 + (G.rng.chance(0.4) ? 1 : 0), list = buyers(n); x.banker = undefined;
    for (const b of list) x.offers.push(makeOffer(b, 'banker', 0.95 + G.rng.next() * 0.4));
    log(`Your banker brought back ${list.length} bids for ${S.player.company}. Open Company value to compare them.`, 'big'); toast(`${list.length} bids for the company`);
  }
}
export function hireBanker(): string {
  const S: any = G.S, x = xs(); if (x.banker) return 'A sale process is already running.';
  if (ttm() < BANKER.minTtm) return `Bankers take companies with at least ${money(BANKER.minTtm)} in yearly revenue.`;
  if (S.cash < BANKER.retainer) return `The retainer is ${money(BANKER.retainer)}.`;
  post(S, { d: S.day, a: 'fees', pl: -BANKER.retainer, cash: -BANKER.retainer, m: 'Investment banker retainer (sale process)' });
  const months = 3 + Math.floor(G.rng.next() * 3); x.banker = { start: S.day, until: S.day + months * 30, retainer: BANKER.retainer };
  log(`You hired a banker to sell ${S.player.company}. Expect bids in about ${months} months. Their success fee is ${BANKER.success * 100}% of the price.`, 'good'); changed(); return '';
}
export function stopBanker(): string { const x = xs(); if (!x.banker) return ''; x.banker = undefined; log('You called off the sale process. The retainer is not refundable.'); changed(); return ''; }
export function declineOffer(id: string) { const x = xs(); x.offers = x.offers.filter(o => o.id !== id); x.declined++; log('You turned down the offer.'); changed(); return ''; }
/** Push for more cash at close. Buyers sometimes improve, sometimes hold, sometimes walk. */
export function counterOffer(id: string, what: 'cash' | 'price' | 'noncompete'): string {
  const x = xs(), o = x.offers.find(q => q.id === id); if (!o) return 'That offer expired.';
  if (o.countered) return 'You already countered. Take it or leave it.';
  o.countered = true; const r = G.rng.next();
  if (r < 0.45) {
    if (what === 'cash') { o.cashPct = Math.min(1, Math.round((o.cashPct + 0.1) * 20) / 20); o.earnout = Math.round(o.price * (1 - o.cashPct) / 10000) * 10000; }
    else if (what === 'price') { o.price = Math.round(o.price * 1.08 / 10000) * 10000; o.earnout = Math.round(o.price * (1 - o.cashPct) / 10000) * 10000; }
    else o.nonCompete = Math.max(1, o.nonCompete - 1);
    log(`${o.buyer} agreed to your counter.`, 'good');
  } else if (r < 0.85) log(`${o.buyer} held firm on the terms.`);
  else { x.offers = x.offers.filter(q => q.id !== id); log(`${o.buyer} walked away after your counter.`, 'bad'); }
  changed(); return '';
}

/** Close the deal: pay everyone, write the run's summary, and end this company. */
export function acceptOffer(id: string): string {
  const S: any = G.S, x = xs(), o = x.offers.find(q => q.id === id); if (!o) return 'That offer expired.';
  const v = companyValue(), fee = o.via === 'banker' ? Math.round(o.price * BANKER.success) : 0;
  // the earnout pays on next year's revenue: backlog and momentum decide how much of it lands
  const cover = v.ttm > 0 ? Math.min(1.25, (v.backlog / Math.max(1, v.ttm) * 0.45 + 0.55 + Math.max(-0.2, Math.min(0.2, v.growth * 0.4)))) : 0.5;
  const earnPaid = Math.round(o.earnout * Math.max(0, Math.min(1, (cover * v.ttm / Math.max(1, o.earnTarget) - 0.8) / 0.2)) / 1000) * 1000;
  const atClose = o.price - o.earnout, gross = atClose + earnPaid - fee;
  const table = capTable(), payouts = table.map(r => ({ who: r.who, kind: r.kind, share: r.share, amt: Math.round(gross * r.share) }));
  // growth equity carries a 1x non-participating preference: in a low sale the investors take their money back first
  { const pref = ((S.prefs || []) as any[]).reduce((a, p) => a + p.amt, 0), inv = payouts.find(p => p.kind === 'investor');
    if (inv && pref > inv.amt) { const take = Math.min(gross, pref), others = payouts.filter(p => p !== inv), os = others.reduce((a, p) => a + p.share, 0) || 1;
      inv.amt = Math.round(take); (inv as any).pref = true; for (const p of others) p.amt = Math.round((gross - take) * p.share / os);
      log(`The growth investors used their liquidation preference and took ${money(take)} off the top.`, 'bad'); } }
  const mine = payouts.find(p => p.kind === 'you')?.amt || 0, myShare = table.find(r => r.kind === 'you')?.share || 0;
  // the earnout is not cash at close: your share of it arrives in four quarterly payments after you start again
  const earnMine = Math.min(mine, Math.round(earnPaid * myShare)), closeMine = Math.max(0, mine - earnMine);
  const months = S.months as any[], peak = months.reduce((a: number, m: any, i: number) => Math.max(a, months.slice(Math.max(0, i - 11), i + 1).reduce((s: number, q: any) => s + (q.pl.revenue || 0), 0)), 0);
  const sum = { company: S.player.company, buyer: o.buyer, kind: o.kind, day: S.day, years: Math.round(S.day / 36) / 10, price: o.price, cashAtClose: atClose, earnout: o.earnout, earnPaid, earnTarget: o.earnTarget, fee,
    retention: o.retention, retain: o.retain, nonCompete: o.nonCompete, agencies: o.agencies, gross, payouts, proceeds: mine, proceedsClose: closeMine, earnMine, peakRev: Math.round(Math.max(peak, v.ttm)), ttm: Math.round(v.ttm),
    wins: S.stats.wins, bids: S.stats.bids, heads: S.employees.length, hires: S.stats.hires, contracts: S.contracts.length + S.pastPerf.length, value: v.value, mult: Math.round(v.mult * 100) / 100,
    cofs: cofs().map(e => e.name), rep: Math.round(S.rep), drivers: v.drivers.map(d => ({ name: d.name, eff: d.eff, detail: d.detail })) };
  S.sold = sum; S.gameOver = true; x.offers = []; x.banker = undefined;
  recordExit(sum);
  log(`${S.player.company} was ${o.kind === 'merge' ? 'merged into' : 'sold to'} ${o.buyer} for ${money(o.price)}. Your share: ${money(mine)}.`, 'big');
  changed(); return '';
}
/** Test hook and debug: put an offer on the table now. */
export function forceOffer(via: Offer['via'] = 'inbound') { const o = makeOffer(buyers(1)[0], via, 1); xs().offers.push(o); changed(); return o; }
