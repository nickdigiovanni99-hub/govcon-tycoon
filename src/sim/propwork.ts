// Proposal work: pages, the price sheet, the boilerplate and metrics library, and the record of submitted bids.
// - Pages: a proposal is a number of pages set by its size. You write a page by typing it (accuracy sets its
//   quality) or by drafting it quickly (a fixed, plain quality). Staff on the crew write pages on their own,
//   and an editor on the crew fixes the pages you wrote.
// - Price sheet: editable proposed rates that map onto the same price range the three presets use.
// - Library: boilerplate collected from submitted proposals and metrics harvested from delivery. Items that
//   match a bid (agency, service area, size) raise its quality and make its pages faster to write.
//   S.library stays as the library level (0 to 20) so older code and saves keep working.
import { G, log, clockLabel } from './ctx';
import { burnoutCostMult } from './wellbeing';
import { BALANCE as B } from '../config/balance';
import { CPARS } from './finance';
import type { Proposal, Opp, Person, Contract } from '../core/state';
import { Breakdown, clamp } from '../core/modifiers';
import { hasPerk } from './perks';
import { hasCap } from './capabilities';
import { hasAmenity } from './amenities';
import { mastery, buffActive } from './minigames';
import { agency, buyer, winChance } from './opps';
import { marketPay } from './people';
import { mktPropBoost } from './marketing';
import { bureaucracy, coverage, staffByContract, ttm, wsShare } from './derived';
import { teamLog, first } from './leads';
import { roleOf, selfDirected, type PropTeam } from './roles';

// ---------- pages ----------
export interface Page { by: string; n: string; q: number; k: 'typed' | 'quick' | 'staff' | 'old'; acc?: number; wpm?: number; ed?: string; d: number }
const X = (p: Proposal) => p as any;
/** Pages in a proposal: 2 for a micro-purchase quote, about 5 for a set-aside, up to 10 for a large full and open bid. */
export function pageCount(p: Proposal): number {
  const x = X(p); if (x.pages) return x.pages;
  return (x.pages = clamp(Math.round(p.opp.effort / 32) + 1, 2, 10));
}
/** The page records, oldest first. Proposals started before pages existed get their written share as earlier drafts. */
export function pagesOf(p: Proposal): Page[] {
  const x = X(p); if (x.pg) return x.pg;
  const n = pageCount(p), done = Math.min(n, Math.floor(p.progress / 100 * n + 1e-6)), pg: Page[] = [];
  x.q0 = x.q0 ?? p.quality;
  for (let i = 0; i < done; i++) pg.push({ by: 'team', n: 'Earlier draft', q: Math.round(Math.max(0, p.quality - libFor(p.opp).bonus)), k: 'old', d: G.S.day });
  return (x.pg = pg);
}
export const pagesDone = (p: Proposal) => pagesOf(p).length;
/** Share of the next page already drafted by the crew (0 to 1). */
export function pagePartial(p: Proposal) { const n = pageCount(p); return clamp(p.progress / 100 * n - pagesOf(p).length, 0, 0.99); }
/** Quality is the average of the pages plus what the library adds. Before the first page it is the starting quality. */
export function requality(p: Proposal) {
  if (p.submitted) return p.quality;
  const pg = pagesOf(p), x = X(p), lib = libFor(p.opp).bonus;
  x.libQ = lib; x.mkQ = mktPropBoost(p.opp).total; // marketing graphics, capability statement and win themes (sim/marketing.ts)
  if (!pg.length) return (p.quality = Math.round(clamp(x.q0 ?? p.quality, 0, 100)));
  return (p.quality = Math.round(clamp(pg.reduce((a, g) => a + g.q, 0) / pg.length + lib + x.mkQ, 0, 100)));
}
/** What one page costs you: little energy, and time that drops with skill, perks and library matches. */
export function pageCost(p: Proposal) {
  const S = G.S, A = B.actions.writeProp, sk = S.player.skills.prop, P = B.proposal;
  const speed = new Breakdown('Writing speed').add('Base', 1).mul(`Your Proposals skill (${sk})`, 1 + sk * P.skillMult);
  if (S.player.bg === 'capture') speed.mul('Capture background', P.capturePerk);
  if (mastery('sprint')) speed.mul(`Proposal sprint mastery ${mastery('sprint')}`, 1 + 0.02 * mastery('sprint'));
  if (buffActive('zone')) speed.mul('In the zone', 1.15);
  if (hasPerk('colorTeams')) speed.mul('Color team reviews perk', 1.15);
  if (hasCap('library')) speed.mul('Proposal library capability', 1.1);
  const lib = libFor(p.opp).bonus; if (lib >= 1) speed.mul(`Library matches (${lib.toFixed(0)} of ${P.libraryMax})`, 1 + 0.3 * lib / P.libraryMax);
  const h = clamp(Math.round(A.h * 1.3 / speed.raw() * 4) / 4, 0.5, A.h * 1.5);
  return { e: A.e, h, speed };
}
/** Quality of a page you write. acc is typing accuracy (0 to 1); leave it out for a quick draft. */
export function pageQuality(p: Proposal, acc?: number, wpm = 0) {
  const S = G.S, P = B.proposal, sk = S.player.skills.prop;
  const q = new Breakdown('Page quality').add('Base', P.qualityBase).add(`Your Proposals skill (${sk})`, sk * P.qualityPerSkill);
  if (mastery('pitch')) q.add(`Orals pitch mastery ${mastery('pitch')}`, 0.5 * mastery('pitch'));
  if (buffActive('poised')) q.add('Poised', 5);
  if (hasAmenity('war')) q.add('Proposal war room', 3);
  if (acc == null) q.add('Drafted quickly, not proofread', QUICK_Q);
  else {
    q.add(`Typing accuracy ${Math.round(acc * 100)}%`, accQuality(acc));
    if (wpm >= 30) q.add(`Speed ${Math.round(wpm)} words a minute`, Math.min(3, Math.round((wpm - 20) / 15 * 10) / 10));
  }
  return q;
}
export const QUICK_Q = -5;
/** Why you cannot write a page right now ('' when you can). Nothing is spent. */
export function pageBlock(p: Proposal) {
  const S = G.S, c = pageCost(p), e = Math.round(c.e * burnoutCostMult());
  if (p.submitted) return 'Already submitted.';
  if (p.progress >= 100 || pagesOf(p).length >= pageCount(p)) return 'Every page is written.';
  if (S.busy) return `You are busy (${S.busy.label}) until ${clockLabel(S.busy.until)}.`;
  if (S.energy < e) return `Not enough energy (a page takes ${e}).`;
  if (S.hour + c.h > B.time.dayEnd + 0.01) return 'Not enough hours left tonight.';
  return '';
}
/** Accuracy to quality: a clean page adds 8, 94% is neutral, a page full of typos costs up to 14. */
export function accQuality(acc: number) { const a = clamp(acc, 0, 1); return Math.round(clamp(a >= 0.94 ? (a - 0.94) / 0.06 * 8 : (a - 0.94) * 125, -14, 8) * 10) / 10; }
/** The founder writes the next page. Returns the page, or null when every page is written. */
export function writePage(p: Proposal, acc?: number, wpm = 0): Page | null {
  const pg = pagesOf(p), n = pageCount(p); if (pg.length >= n || p.progress >= 100) return null;
  const g: Page = { by: 'you', n: 'You', q: Math.round(clamp(pageQuality(p, acc, wpm).raw(), 0, 100)), k: acc == null ? 'quick' : 'typed', d: G.S.day };
  if (acc != null) { g.acc = Math.round(acc * 100); g.wpm = Math.round(wpm); }
  pg.push(g); p.sessions++;
  p.progress = pg.length >= n ? 100 : Math.min(100, Math.max(p.progress + 100 / n, pg.length / n * 100));
  requality(p);
  return g;
}
/** The crew's day of work: progress, and a page record each time one is finished. */
export function staffWork(p: Proposal, t: PropTeam, prog: number) {
  const pg = pagesOf(p), n = pageCount(p);
  p.progress = Math.min(100, p.progress + prog); p.sessions++;
  const target = Math.min(n, Math.floor(p.progress / 100 * n + 1e-6)), ws = t.members.filter(m => (m.role.fx['p.write'] || 0) > 0);
  const tot = ws.reduce((a, m) => a + m.share * (m.role.fx['p.write'] || 0), 0);
  while (pg.length < target) {
    // the author is drawn by how much of the writing each person does
    let r = G.rng.next() * tot, who = ws[0] || t.members[0];
    for (const m of ws) { r -= m.share * (m.role.fx['p.write'] || 0); if (r <= 0) { who = m; break; } }
    const q = t.qualTarget + (who ? (who.e.skill - t.skill) * 1.5 : 0) + G.rng.range(-t.noise, t.noise);
    pg.push({ by: who ? who.e.id : 'team', n: who ? who.e.name : 'Your proposal team', q: Math.round(clamp(q, 0, 100)), k: 'staff', d: G.S.day });
  }
  editPages(p, t);
  requality(p);
}
/** An editor on the crew fixes one page a day that you wrote: its quality moves most of the way to the editor's level. */
export function editPages(p: Proposal, t: PropTeam) {
  if ((t.stats['p.edit'] || 0) < 0.45) return null;
  const ed = t.members.filter(m => (m.role.fx['p.edit'] || 0) > 0).sort((a, b) => b.e.skill - a.e.skill)[0]; if (!ed) return null;
  const g = pagesOf(p).find(x => x.by === 'you' && !x.ed); if (!g) return null;
  const lvl = editorLevel(ed.e), before = g.q;
  g.q = Math.round(clamp(Math.max(g.q + 2, g.q + (lvl - g.q) * 0.7), 0, 100)); g.ed = ed.e.name;
  return { page: g, by: ed.e, gain: g.q - before };
}
export const editorLevel = (e: Person) => Math.round(40 + e.skill * 6);

// ---------- price sheet ----------
export interface PriceSheet { rate: number; fringe: number; ovh: number; ga: number; fee: number }
export const PRICE_MIN = B.pricing.aggressive, PRICE_MAX = B.pricing.premium;
export const PRICE_LIMITS: Record<keyof PriceSheet, [number, number, number]> = { rate: [80, 125, 1], fringe: [15, 50, 1], ovh: [0, 80, 1], ga: [0, 30, 0.5], fee: [-20, 500, 0.5] };
/** Price band the evaluators read a price as, from its ratio to the government estimate. */
export function priceBand(f: number): Proposal['price'] { return f <= 0.985 ? 'aggressive' : f > 1.012 ? 'premium' : 'balanced'; }
function laborOf(o: Opp) { const clr = o.reqClear ? 'Secret' : 'None'; return o.lcats.reduce((a, l) => a + l.n * marketPay(l.fn, 'mid', clr), 0); }
/** The proposed rates before any edit: your real fringe and overhead, 10% G&A, and the fee that lands on the given price factor. */
export function priceDefaults(o: Opp, factor = 1): PriceSheet {
  const P = B.people as any, labor = laborOf(o) || 1, fte = o.lcats.reduce((a, l) => a + l.n, 0) || 1;
  const fringe = Math.round(P.fringe * 100), ovh = Math.round(fte * P.otherOverheadPerHead * 12 * bureaucracy() / labor * 1000) / 10, ga = 10;
  const stack = labor * (1 + fringe / 100) * (1 + ovh / 100) * (1 + ga / 100);
  return { rate: 100, fringe, ovh, ga, fee: (o.value * factor / stack - 1) * 100 };
}
export interface PriceModel { sheet: PriceSheet; labor: number; fringe: number; ovh: number; ga: number; cost: number; fee: number; price: number; raw: number; factor: number; band: Proposal['price']; held: '' | 'low' | 'high'; realCost: number; margin: number; wrap: number; custom: boolean }
/** Build the price from a sheet. The price the customer sees is held inside the range the presets cover. */
export function priceModel(o: Opp, sh: PriceSheet, custom = true): PriceModel {
  const P = B.people as any, fte = o.lcats.reduce((a, l) => a + l.n, 0) || 1, base = laborOf(o) || 1;
  const labor = base * sh.rate / 100, fringe = labor * sh.fringe / 100, ovh = (labor + fringe) * sh.ovh / 100, ga = (labor + fringe + ovh) * sh.ga / 100;
  const cost = labor + fringe + ovh + ga, fee = cost * sh.fee / 100, rawPrice = cost + fee, raw = rawPrice / Math.max(1, o.value);
  const factor = clamp(raw, PRICE_MIN, PRICE_MAX), price = o.value * factor;
  const realCost = base * (1 + P.fringe) + fte * P.otherOverheadPerHead * 12 * bureaucracy();
  return { sheet: sh, labor, fringe, ovh, ga, cost, fee, price, raw, factor, band: priceBand(factor), held: raw < PRICE_MIN - 1e-9 ? 'low' : raw > PRICE_MAX + 1e-9 ? 'high' : '', realCost, margin: (price - realCost) / price, wrap: price / base, custom };
}
/** The price factor a proposal bids at: a custom sheet's own number, or its preset's. */
export function priceFactor(p: Proposal) { const f = X(p).pf; return typeof f === 'number' ? clamp(f, PRICE_MIN, PRICE_MAX) : p.price === 'aggressive' && hasPerk('rates') ? 0.985 : B.pricing[p.price]; }
/** The sheet a proposal is priced with: its custom edits, or the preset's default numbers. */
export function priceSheetOf(p: Proposal): PriceModel {
  const px = X(p).px as PriceSheet | undefined;
  return px ? priceModel(p.opp, px) : priceModel(p.opp, priceDefaults(p.opp, B.pricing[p.price]), false);
}
/** Edit one input on the price sheet. The proposal's price band follows the result. */
export function setPriceInput(pid: string, k: keyof PriceSheet, v: number) {
  const p = G.S.props.find(x => x.id === pid); if (!p || p.submitted || !PRICE_LIMITS[k] || !isFinite(v)) return null;
  const x = X(p), sh: PriceSheet = { ...(x.px || priceDefaults(p.opp, B.pricing[p.price])) };
  sh[k] = clamp(Math.round(v * 10) / 10, PRICE_LIMITS[k][0], PRICE_LIMITS[k][1]);
  const m = priceModel(p.opp, sh);
  x.px = sh; x.pf = m.factor; p.price = m.band;
  return m;
}
/** Go back to a preset: clears custom edits. */
export function clearPriceSheet(p: Proposal) { delete X(p).px; delete X(p).pf; }
/** Win chance at each price band, for the sheet and the preset chips. */
export function priceChances(p: Proposal): Record<Proposal['price'], number> {
  const out: any = {}; for (const b of ['aggressive', 'balanced', 'premium'] as const) out[b] = winChance(p.opp, { ...p, price: b } as Proposal);
  return out;
}

// ---------- library: boilerplate and metrics ----------
export interface LibItem { id: string; k: 'bp' | 'mx'; t: string; n: string; s: number; d: number; a?: string; dm?: string; sz?: string; src?: string; by?: string; val?: string; w?: number }
export const BOILERPLATE: Record<string, string> = {
  mgmt: 'Management approach', staff: 'Staffing plan', qc: 'Quality control plan', trans: 'Transition plan', pp: 'Past performance write-up',
  res: 'Key personnel resumes', corp: 'Corporate overview', tech: 'Technical approach', risk: 'Risk management plan', boe: 'Basis of estimate',
};
export const METRICS: Record<string, string> = { cpars: 'CPARS rating', ontime: 'Seats staffed on time', retain: 'Staff retention', fill: 'No open seats', kudos: 'Customer kudos', growth: 'Contract growth' };
const BP_ORDER = ['corp', 'mgmt', 'staff', 'tech', 'qc', 'trans', 'res', 'risk', 'boe'];
const LIB_MAX_ITEMS = 120, LIB_K = 24;
export const sizeClass = (annual: number) => annual < 1e6 ? 's' : annual < 1e7 ? 'm' : 'l';
export const SIZE_NAME: Record<string, string> = { s: 'under $1M a year', m: '$1M to $10M a year', l: '$10M a year and up' };
interface Lib { items: LibItem[]; last: number; v: number; q0?: number; qDay?: number; t0?: number; tDay?: number }
function gen(i: number, s: number, src: string, w: number): LibItem { const t = BP_ORDER[i % BP_ORDER.length]; return { id: G.rng.id(), k: 'bp', t, n: BOILERPLATE[t], s, d: G.S.day, src, w: Math.round(w * 100) / 100 }; }
/** The summed item value that gives a library level (the inverse of the level curve). */
const sigmaFor = (level: number) => -LIB_K * Math.log(1 - Math.min(B.proposal.libraryMax - 0.6, Math.max(0, level)) / B.proposal.libraryMax);
const sigmaOf = (L: Lib) => L.items.reduce((a, it) => a + worth(it) * 0.7, 0);
const worth = (it: LibItem) => it.s / 100 * libFreshness(it) * (it.w || 1);
/** The library, created on first use. An older save's library number becomes that many general-purpose sections. */
export function lib(): Lib {
  const S = G.S as any; let L: Lib = S.lib;
  if (!L) {
    L = S.lib = { items: [], last: 0, v: 0 };
    // an older save: its library number becomes general-purpose sections that are worth the same level today
    const n = Math.max(0, Math.min(B.proposal.libraryMax, Math.round(S.library || 0))), m = Math.min(27, n * 2);
    for (let i = 0; i < m; i++) L.items.push(gen(i, 90, 'Earlier proposals', sigmaFor(n) / m / 0.63));
    S.library = L.last = libLevel(L);
  } else if (S.library !== L.last) {
    // something outside the library changed the old number (an office event): turn the change into items
    const d = Math.round((S.library || 0) - L.last);
    const want = Math.max(0, Math.min(B.proposal.libraryMax, L.last + d));
    if (d > 0) { const add = Math.max(0, sigmaFor(want) - sigmaOf(L)); for (let i = 0; i < d; i++) L.items.push(gen(L.items.length, 80, 'Office event', add / d / 0.56)); }
    else for (let i = 0; i < 12 && libLevel(L) > want; i++) { const w = L.items.filter(x => x.k === 'bp').sort((a, b) => worth(a) - worth(b))[0]; if (!w) break; L.items.splice(L.items.indexOf(w), 1); }
    L.v++; S.library = L.last = libLevel(L);
  }
  return L;
}
/** Freshness: full for a year, then fading to 40% by year three. Reusing or re-earning an item resets it. */
export function libFreshness(it: LibItem) { const age = G.S.day - it.d; return age <= 360 ? 1 : Math.max(0.4, 1 - (age - 360) / 720 * 0.6); }
/** How well an item fits a bid: general items 0.7; tagged items 0.4 plus agency, service area and size matches. */
export function relevance(it: LibItem, o: Opp) {
  if (!it.a && !it.dm && !it.sz) return 0.7;
  return 0.4 + (it.a && it.a === o.agency ? 0.3 : 0) + (it.dm && it.dm === o.domain ? 0.2 : 0) + (it.sz && it.sz === sizeClass(o.value) ? 0.1 : 0) + (!it.a ? 0.15 : 0) + (!it.dm ? 0.1 : 0);
}
const curve = (sum: number) => Math.round(B.proposal.libraryMax * (1 - Math.exp(-sum / LIB_K)) * 10) / 10;
function libLevel(L: Lib) { return Math.round(curve(sigmaOf(L))); }
export interface LibMatch { it: LibItem; v: number; fresh: number; rel: number; why: string }
let libCache: { k: string; m: Map<string, { bonus: number; sum: number; matches: LibMatch[] }> } | null = null;
/** What the library adds to a bid: quality points (up to the library cap) and the items behind them, best first. */
export function libFor(o: Opp) {
  const L = lib(), k = `${G.S.day}|${L.v}|${L.items.length}`;
  if (!libCache || libCache.k !== k) libCache = { k, m: new Map() };
  const key = o.id + '|' + o.agency + '|' + o.domain; let r = libCache.m.get(key); if (r) return r;
  const matches: LibMatch[] = L.items.map(it => {
    const fresh = libFreshness(it), rel = relevance(it, o);
    const why = [it.a && it.a === o.agency ? 'same agency' : '', it.dm && it.dm === o.domain ? 'same service area' : '', it.sz && it.sz === sizeClass(o.value) ? 'same size' : ''].filter(Boolean).join(', ') || (!it.a && !it.dm ? 'general purpose' : 'other work');
    return { it, v: worth(it) * rel, fresh, rel, why };
  }).sort((a, b) => b.v - a.v);
  const sum = matches.reduce((a, m) => a + m.v, 0);
  libCache.m.set(key, r = { bonus: curve(sum), sum, matches });
  return r;
}
/** Add an item, or strengthen and refresh the one already filed under the same type, agency and service area. */
export function addLibItem(it: Omit<LibItem, 'id' | 'd'>) {
  const L = lib(), S = G.S as any, old = L.items.find(x => x.k === it.k && x.t === it.t && (x.a || '') === (it.a || '') && (x.dm || '') === (it.dm || ''));
  let out: LibItem, fresh = false;
  if (old) { old.s = Math.min(100, Math.max(old.s, Math.round(it.s)) + (it.k === 'bp' ? 2 : 0)); old.d = S.day; old.n = it.n; if (it.src) old.src = it.src; if (it.by) old.by = it.by; if (it.sz) old.sz = it.sz; if (it.val) old.val = it.val; out = old; }
  else { out = { ...it, s: Math.round(clamp(it.s, 1, 100)), id: G.rng.id(), d: S.day }; L.items.push(out); fresh = true; }
  if (L.items.length > LIB_MAX_ITEMS) { const w = L.items.slice().sort((a, b) => worth(a) - worth(b))[0]; L.items.splice(L.items.indexOf(w), 1); }
  L.v++; S.library = L.last = libLevel(L);
  return { item: out, fresh };
}
/** Sections a submitted proposal files in the library: one if it is decent (40 or better), two if it is good (70 or better). */
export function harvestProposal(p: Proposal) {
  const o = p.opp, q = p.quality; if (q < 40) return [] as LibItem[];
  const L = lib(), n = 1 + (q >= 70 ? 1 : 0), have = (t: string) => L.items.some(x => x.k === 'bp' && x.t === t && x.a === o.agency && x.dm === o.domain);
  const order = (o.tier === 'micro' ? ['corp', 'tech', 'staff'] : BP_ORDER).slice().sort((a, b) => +have(a) - +have(b));
  const out: LibItem[] = [];
  for (const t of order.slice(0, n)) out.push(addLibItem({ k: 'bp', t, n: BOILERPLATE[t], s: clamp(q + 8, 30, 92), a: o.agency, dm: o.domain, sz: sizeClass(o.value), src: o.title }).item);
  return out;
}
/** A win proves the content: its sections get stronger and the award becomes a past performance write-up. */
export function harvestWin(p: Proposal) {
  const o = p.opp, L = lib();
  for (const it of L.items) if (it.k === 'bp' && it.src === o.title) { it.s = Math.min(100, Math.round(it.s * 1.15)); it.d = G.S.day; }
  addLibItem({ k: 'bp', t: 'pp', n: BOILERPLATE.pp, s: clamp(p.quality + 15, 50, 95), a: o.agency, dm: o.domain, sz: sizeClass(o.value), src: o.title });
}
/** People who keep the library: coordinators, editors, production managers and proposal executives. */
export function librarians(): Person[] {
  return G.S.employees.filter(e => ['p.coord', 'p.editor', 'p.prod', 'p.dir'].includes(roleOf(e).id) && wsShare(e, 'prop') > 0 && !e.assign.startsWith('c:'));
}
/** Daily: staff file boilerplate once a week, delivery metrics are harvested once a month. */
export function dailyLibrary() {
  const S = G.S as any, L = lib();
  if (S.day % 7 === 2) {
    const ls = librarians().filter(e => selfDirected(e));
    const power = ls.reduce((a, e) => a + wsShare(e, 'prop'), 0);
    if (power > 0 && G.rng.chance(Math.min(0.5, 0.15 * power))) {
      const e = G.rng.pick(ls), last = ((S.propLog || []) as PropRecord[])[0];
      const t = G.rng.pick(BP_ORDER), tagged = !!last && G.rng.chance(0.6);
      const r = addLibItem({ k: 'bp', t, n: BOILERPLATE[t], s: clamp(42 + e.skill * 5, 40, 90), by: e.name, src: tagged ? `Rewritten from ${last.title}` : 'Written for the library', ...(tagged ? { a: last.agency, dm: last.domain } : {}) });
      if (r.fresh) teamLog(`${first(e)} filed a reusable ${BOILERPLATE[t].toLowerCase()} in the proposal library.`, e, '', false);
    }
  }
  if (S.day % 30 === 4) harvestMetrics();
  void L;
}
/** Proof points from delivery: CPARS, staffing, retention, kudos and growth. */
export function harvestMetrics() {
  const S = G.S as any, L = lib(), cs = (S.contracts as Contract[]).filter(c => !c.terminated);
  const byAgency = new Map<string, Contract>();
  for (const c of cs) if (c.cpars.length >= 3 && c.avgCpars >= 3.5) { const b = byAgency.get(c.agency); if (!b || c.avgCpars > b.avgCpars) byAgency.set(c.agency, c); }
  for (const [a, c] of byAgency) addLibItem({ k: 'mx', t: 'cpars', n: `CPARS ${String((CPARS as any)[Math.round(c.avgCpars)] || '').toLowerCase()} at ${agency(a)?.name || a}`, val: c.avgCpars.toFixed(1) + ' of 5', s: clamp(c.avgCpars * 19, 50, 97), a, sz: sizeClass(c.annual), src: c.title });
  for (const c of cs) if (c.cpars.length && c.cpars[c.cpars.length - 1] >= 4.5 && c.office) addLibItem({ k: 'mx', t: 'kudos', n: `Kudos from ${buyer(c.office)?.short || 'the customer'}`, val: 'Exceptional month', s: 82, a: c.agency, src: c.title });
  const rated = cs.filter(c => c.monthsDone >= 1);
  if (rated.length >= 2) {
    const byC = staffByContract(), cov = rated.reduce((a, c) => a + Math.min(1, coverage(c, byC).cov), 0) / rated.length;
    if (cov >= 0.9) addLibItem({ k: 'mx', t: 'ontime', n: `${Math.round(cov * 100)}% of seats staffed across ${rated.length} contracts`, val: Math.round(cov * 100) + '%', s: clamp(cov * 88, 50, 88) });
    if (cov >= 0.995 && rated.length >= 3) addLibItem({ k: 'mx', t: 'fill', n: `No open seats on ${rated.length} contracts`, val: '0 open', s: 78 });
  }
  if (S.day - (L.qDay ?? -999) >= 360) {
    const heads = S.employees.length, quits = S.stats.quits - (L.q0 ?? S.stats.quits);
    if (L.qDay != null && heads >= 5) { const r = clamp(1 - quits / Math.max(heads, 1), 0, 1); if (r >= 0.85) addLibItem({ k: 'mx', t: 'retain', n: `${Math.round(r * 100)}% staff retention over a year`, val: Math.round(r * 100) + '%', s: clamp(r * 92, 60, 92) }); }
    L.q0 = S.stats.quits; L.qDay = S.day;
    const t = ttm();
    if (L.tDay != null && (L.t0 || 0) > 2e5) { const g = t / L.t0! - 1; if (g >= 0.2) addLibItem({ k: 'mx', t: 'growth', n: `Revenue up ${Math.round(Math.min(9.99, g) * 100)}% in a year`, val: '+' + Math.round(Math.min(9.99, g) * 100) + '%', s: clamp(60 + g * 30, 60, 92) }); }
    L.t0 = t; L.tDay = S.day;
  }
}

// ---------- the record of submitted proposals ----------
export interface PropRecord { id: string; title: string; office: string; agency: string; domain: string; tier: string; value: number; months: number; price: string; factor: number; quality: number; chance: number; pages: number; day: number; awardDay: number; result: 'pending' | 'won' | 'lost' | 'rejected'; rival?: string; debrief?: string; lesson?: string; resultDay?: number; lib?: number; filed?: string[] }
export function propLog(): PropRecord[] {
  const S = G.S as any, L: PropRecord[] = (S.propLog ||= []);
  for (const p of G.S.props) if (p.submitted && !X(p).logged) { X(p).logged = true; if (!L.some(r => r.id === p.id)) L.unshift({ ...recordOf(p), day: -1 }); }
  return L;
}
function recordOf(p: Proposal, filed?: string[]): PropRecord {
  const o = p.opp;
  return { id: p.id, title: o.title, office: o.office, agency: o.agency, domain: o.domain, tier: o.tier, value: o.value * priceFactor(p), months: o.months, price: X(p).px ? 'custom' : p.price, factor: priceFactor(p), quality: p.quality, chance: p.chance || 0, pages: pageCount(p), day: G.S.day, awardDay: p.awardDay, result: 'pending', lib: X(p).libQ || 0, filed };
}
/** On submit: file the proposal's reusable sections and put it on the record. */
export function onSubmitProp(p: Proposal) {
  requality(p);
  const filed = harvestProposal(p).map(i => i.n), L = propLog();
  X(p).logged = true;
  const i = L.findIndex(r => r.id === p.id); if (i >= 0) L.splice(i, 1);
  L.unshift(recordOf(p, filed));
  if (L.length > 150) L.length = 150;
  if (filed.length) log(`${p.opp.title} added to your proposal library: ${filed.map(n => n.toLowerCase()).join(', ')}.`);
}
/** On award: the result, the debrief and what was learned. */
export function onResultProp(p: Proposal, result: PropRecord['result'], debrief = '', rival = '') {
  const L = propLog(); let r = L.find(x => x.id === p.id);
  if (!r) { r = recordOf(p); L.unshift(r); }
  r.result = result; r.resultDay = G.S.day; r.chance = p.chance || r.chance; r.awardDay = p.awardDay;
  if (debrief) r.debrief = debrief; if (rival) r.rival = rival;
  if (result === 'won') { harvestWin(p); r.lesson = `Winning content for ${agency(p.opp.agency)?.name || p.opp.agency}: the sections from this bid are stronger in the library.`; }
  else if (result === 'lost') r.lesson = `Debrief from ${buyer(p.opp.office)?.short || 'the agency'}: ${debrief || 'no detail given'}. Future ${agency(p.opp.agency)?.name || ''} bids get +2 win chance from what you learned.`;
  else r.lesson = 'Rejected before scoring. Run a pink team on big bids, or put a proposal manager on the crew.';
}
