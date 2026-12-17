// Brand: a 0 to 100 score for how the market sees the company, built from named drivers (name recognition,
// press coverage, awards, thought leadership, customer ratings, executive and staff profiles on the network,
// the marketing team) and dragged down by scandals and bad press. Press events react to what happens in the
// game (big wins, CPARS, layoffs, breaches, scandals, certifications, awards) and reach the player through the
// weekly paper (news.ts) and the network feed (network.ts).
//
// What brand does: +1 or +2 win chance at 45 and 60 (bid breakdown, via credEffects), bigger results from every
// marketing campaign, and more applicants from recruiting campaigns.
import { G, log, toast, moneyShort } from './ctx';
import type { Opp } from '../core/state';
import { ttm, addRep } from './derived';
import { teamStat } from './roles';
import { followers, connCount, netPosts } from './network';
import type { NetFeedItem } from './network';

export interface Press { d: number; k: string; head: string; body: string; tone: 1 | -1; w: number; ref?: string }
export interface Award { d: number; name: string; why: string }
interface BrandState { press: Press[]; awards: Award[]; noms: { d: number; name: string; won: boolean }[]; hist: { m: number; v: number }[]; seen: { br: number; c: number; pp: number; lay: number; cp: Record<string, number> }; tl: number[] }
export function brandState(): BrandState {
  const S = G.S as any, b = (S.brand ||= {});
  b.press ||= []; b.awards ||= []; b.noms ||= []; b.hist ||= []; b.tl ||= [];
  b.seen ||= { br: (S.it?.br ?? -999), c: S.day, pp: S.pastPerf.filter((p: any) => p.bad).length, lay: -999, cp: {} };
  return b;
}
const DECAY = 150; // days for press to fade to about a third
const fade = (d: number) => Math.exp(-(G.S.day - d) / DECAY);
/** Record a press event. tone +1 good, -1 bad; w is weight in brand points at full strength. */
export function pressEvent(k: string, head: string, body: string, tone: 1 | -1, w: number, ref?: string) {
  const S = G.S, b = brandState();
  if (ref && b.press.some(p => p.ref === ref)) return;
  b.press.unshift({ d: S.day, k, head, body, tone, w: Math.round(w * 10) / 10, ref });
  if (b.press.length > 60) b.press.length = 60;
  bk = '';
}
/** Thought leadership points (webinars, talks, articles) that fade like press. */
export function addThought(v: number) { const b = brandState(); b.tl.push(G.S.day, Math.round(v * 10) / 10); if (b.tl.length > 80) b.tl.splice(0, b.tl.length - 80); bk = ''; }

// ---------- the score ----------
let bk = '', bc: { score: number; parts: [string, number][] } | null = null;
const cparsAll = () => { const S = G.S, r = [...S.contracts.filter(c => c.monthsDone >= 3 && c.avgCpars > 0 && !c.terminated).map(c => c.avgCpars), ...S.pastPerf.map(p => p.bad ? 1 : p.rating)]; return r.length ? r.reduce((a, b) => a + b, 0) / r.length : 0; };
export function brandParts(): { score: number; parts: [string, number][] } {
  const S = G.S; if (!S) return { score: 0, parts: [] };
  const b = brandState(), k = `${S.day}|${b.press.length}|${b.awards.length}|${b.tl.length}|${Math.round(S.rep)}|${S.employees.length}`;
  if (k === bk && bc) return bc;
  const parts: [string, number][] = [];
  parts.push([`Name recognition (reputation ${Math.round(S.rep)})`, Math.round(S.rep * 0.25 * 10) / 10]);
  let good = 0, bad = 0; for (const p of b.press) { const v = p.w * fade(p.d); if (p.tone > 0) good += v; else bad += v; }
  if (good > 0.2) parts.push(['Good press', Math.min(20, good)]);
  if (bad > 0.2) parts.push(['Bad press and scandals', -Math.min(30, bad)]);
  const aw = b.awards.filter(a => S.day - a.d < 720).length; if (aw) parts.push([`Industry awards (${aw} in two years)`, Math.min(12, aw * 4)]);
  let tl = 0; for (let i = 0; i < b.tl.length; i += 2) tl += b.tl[i + 1] * fade(b.tl[i]);
  tl += netPosts().filter(p => (p.k === 'thought' || p.k === 'share') && S.day - p.d < 60).length * 0.6;
  if (tl > 0.2) parts.push(['Thought leadership: webinars, talks and posts', Math.min(12, tl)]);
  const cp = cparsAll(); if (cp) parts.push([`Customer reviews (CPARS ${cp.toFixed(1)})`, Math.max(-10, Math.min(10, (cp - 3) * 7))]);
  const f = followers(), ex = S.employees.filter(e => e.level === 'c' || e.level === 'svp').length;
  const prof = Math.max(0, Math.min(8, Math.log10(Math.max(1, f)) * 2.6 - 3.5)) + Math.min(4, ex) + Math.min(2, connCount() / 300);
  if (prof > 0.2) parts.push([`Executive and staff profiles (${f.toLocaleString()} followers${ex ? `, ${ex} executive${ex > 1 ? 's' : ''}` : ''})`, prof]);
  const mt = teamStat('m.brand'); if (mt > 0.05) parts.push(['Marketing team', Math.min(14, mt * 3.5)]);
  for (const p of parts) p[1] = Math.round(p[1] * 10) / 10;
  const score = Math.max(0, Math.min(100, Math.round(parts.reduce((a, p) => a + p[1], 0))));
  bk = k; bc = { score, parts }; return bc;
}
export const brandScore = () => brandParts().score;
export function brandLabel(v = brandScore()) { return v >= 70 ? 'Household name' : v >= 50 ? 'Well known' : v >= 35 ? 'Known in your niche' : v >= 20 ? 'Recognized by a few' : 'Unknown'; }
export function brandWinLines(o: Opp): [string, number][] {
  if (!G.S || o.tier === 'micro' || o.tier === 'vehicle') return [];
  const v = brandScore();
  if (v >= 60) return [[`Strong brand (${v})`, 2]];
  if (v >= 45) return [[`Known brand (${v})`, 1]];
  const b = brandState(); let bad = 0; for (const p of b.press) if (p.tone < 0) bad += p.w * fade(p.d);
  if (bad >= 12 && o.tier !== 'sub' && G.S.employees.length >= 15) return [['Recent bad press about your company', -1]];
  return [];
}
/** Multiplier on campaign results: a known brand gets more out of the same budget. */
export const brandMult = () => 0.8 + brandScore() / 150;

// ---------- awards ----------
const AWARDS: { name: string; ok: () => string }[] = [
  { name: 'Fast 50: fastest-growing contractors', ok: () => { const S = G.S, m = S.months, a = m.slice(-12).reduce((x, y) => x + (y.pl.revenue || 0), 0), b = m.slice(-24, -12).reduce((x, y) => x + (y.pl.revenue || 0), 0); return a > 2e6 && b > 0 && a / b > 1.5 ? `revenue up ${Math.round((a / b - 1) * 100)}% in a year` : ''; } },
  { name: 'Best Places to Work', ok: () => { const S = G.S, n = S.employees.length; if (n < 15) return ''; const m = S.employees.reduce((a, e) => a + e.morale, 0) / n; return m >= 70 ? `average morale ${Math.round(m)}` : ''; } },
  { name: 'Excellence in Delivery', ok: () => { const c = G.S.contracts.filter(x => x.monthsDone >= 6 && x.avgCpars >= 4); return c.length >= 2 ? `${c.length} contracts rated 4 or better` : ''; } },
  { name: 'Small Business of the Year', ok: () => { const S = G.S, w = S.contracts.filter(c => S.day - c.startDay < 360 && c.tier !== 'micro').length; return w >= 4 && S.player.certs.includes('SB') && ttm() < 40e6 ? `${w} awards this year` : ''; } },
  { name: 'Top Workplaces for Veterans', ok: () => { const S = G.S; return S.player.certs.includes('SDVOSB') && S.employees.length >= 20 ? 'a veteran-owned firm that hires veterans' : ''; } },
];
function awardSeason() {
  const S = G.S, b = brandState(), mkt = S.employees.filter(e => e.fn === 'mkt').length;
  for (const a of AWARDS) {
    const why = a.ok(); if (!why) continue;
    // nominations are written by marketing; without them only the strongest cases get noticed
    const p = Math.min(0.85, (mkt ? 0.35 : 0.15) + brandScore() / 200);
    const won = G.rng.chance(p);
    b.noms.unshift({ d: S.day, name: a.name, won }); if (b.noms.length > 20) b.noms.length = 20;
    if (won) { b.awards.unshift({ d: S.day, name: a.name, why }); if (b.awards.length > 20) b.awards.length = 20; addRep(1); pressEvent('award', `${S.player.company} named to ${a.name}`, `Judges cited ${why}.`, 1, 5); log(`${S.player.company} won ${a.name} (${why}). Brand and a little reputation up.`, 'big'); toast(`Award: ${a.name}`, 'trophy'); }
    else log(`${S.player.company} was a finalist for ${a.name} but did not win.${mkt ? '' : ' A marketing person writing the nomination helps.'}`);
  }
}

// ---------- press that reacts to the game ----------
export function dailyBrand() {
  const S = G.S, b = brandState(), co = S.player.company, t = Math.max(1, ttm());
  // big wins
  for (const c of S.contracts) if (c.startDay >= b.seen.c && c.startDay <= S.day && c.tier !== 'micro' && c.annual >= Math.max(1.5e6, t * 0.2))
    pressEvent('win', `${co} wins ${c.title}`, `The award is worth about ${moneyShort(c.annual)} a year, ${c.annual >= t * 0.5 ? 'a big step for a firm its size' : 'a solid addition to the backlog'}.`, 1, Math.min(8, 3 + c.annual / Math.max(2e6, t) * 4), 'win' + c.id);
  b.seen.c = S.day;
  // terminations for default
  const bad = S.pastPerf.filter(p => p.bad).length;
  if (bad > b.seen.pp) pressEvent('term', `Agency terminates ${co} contract for default`, 'A termination for default is public record. Evaluators on every future bid will see it.', -1, 7);
  b.seen.pp = bad;
  // breaches
  const it = (S as any).it; if (it && it.br > b.seen.br) { b.seen.br = it.br; if (S.employees.length >= 5) pressEvent('breach', `Security incident at ${co}`, 'The firm confirmed an incident on its corporate network. Defense customers are asking about controlled unclassified information.', -1, S.employees.length >= 40 ? 9 : 6); }
  // yesterday's log: scandals, customers learning of a breach, layoffs
  for (const l of S.log) {
    if (l.day < S.day - 1) break; if (l.day !== S.day - 1) continue;
    if (/^(Expense scandal|Compliance finding) under/.test(l.text)) pressEvent('scandal', /^Expense/.test(l.text) ? `Expense scandal at ${co}` : `Compliance lapse at ${co}`, l.text.replace(/: \$[\d,]+.*$/, '.'), -1, 7, 'sc' + l.day + l.text.length);
    if (/Customers learned about the breach from someone else/.test(l.text)) pressEvent('breach', `${co} kept a breach quiet, customers say`, 'Program offices heard about the incident from someone else first. Trust takes a long time to rebuild.', -1, 8, 'bq' + l.day);
  }
  if (S.day - b.seen.lay > 60) {
    const gone = S.log.filter(l => l.day > S.day - 14 && /^You let .+ go with/.test(l.text)).length;
    if (gone >= 3 && gone >= S.employees.length * 0.05) { b.seen.lay = S.day; pressEvent('layoff', `${co} cuts ${gone} jobs`, `The firm let ${gone} people go in two weeks. Recruiters say candidates are asking about stability.`, -1, Math.min(8, 3 + gone * 0.4)); }
  }
  // customer ratings, once per contract each way
  if (S.day % 7 === 3) for (const c of S.contracts) {
    if (c.monthsDone < 6 || c.terminated || c.annual < t * 0.03) continue; const done = b.seen.cp[c.id], n = b.press.length;
    if (c.avgCpars >= 4.3 && done !== 1) { b.seen.cp[c.id] = 1; pressEvent('cpars', `Customer praises ${co} on ${c.title}`, `The program office rated the work ${c.avgCpars.toFixed(1)} of 5 and said so in public.`, 1, 3); }
    else if (c.avgCpars > 0 && c.avgCpars <= 2.3 && done !== -1) { b.seen.cp[c.id] = -1; pressEvent('cpars', `Trouble on ${c.title}`, `Sources describe missed deliverables and a frustrated customer. The ratings average ${c.avgCpars.toFixed(1)}.`, -1, 4); }
    if (b.press.length > n) break; // one ratings story a week at most
  }
  // awards season each year in late autumn
  if (S.day % 360 === 300 && S.employees.length >= 5) awardSeason();
  // monthly history of the score
  if ((S.day - 1) % 30 === 0 || !b.hist.length) { const m = Math.floor((S.day - 1) / 30); if (!b.hist.length || b.hist[b.hist.length - 1].m !== m) { b.hist.push({ m, v: brandScore() }); if (b.hist.length > 36) b.hist.shift(); } }
}

// ---------- delivery: the paper and the feed ----------
/** This week's press items as Beltway Ledger stories (wins and terminations are already in the paper). */
export function pressStories(from: number): { head: string; body: string; kind: 'you' | 'bad' | 'market' | 'people' }[] {
  if (!G.S) return [];
  return brandState().press.filter(p => p.d > from && p.k !== 'win' && p.k !== 'term').slice(0, 3).map(p => ({ head: p.head, body: p.body, kind: p.tone > 0 ? 'you' : 'bad' }));
}
/** Recent press as network feed items from the trade paper. */
export function pressFeed(): NetFeedItem[] {
  if (!G.S) return [];
  return brandState().press.filter(p => G.S.day - p.d <= 14).slice(0, 4).map((p, i) => ({ key: 'pr' + p.d + i, d: p.d + 0.35, who: '', whoName: 'The Beltway Ledger', whoLine: 'Trade paper', text: `${p.head}. ${p.body}`, kind: 'news', n: 30 + Math.round(p.w * 25), link: 'beltwayledger.web' }));
}
export const pressList = () => brandState().press;
export const awardList = () => brandState().awards;
export const nominations = () => brandState().noms;
export const brandHistory = () => brandState().hist;
