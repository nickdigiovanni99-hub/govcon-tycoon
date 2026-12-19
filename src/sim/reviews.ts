// Annual review cycle: every December each person who has been here 90+ days gets a 1-5 rating from how they
// actually did (morale-driven output, contract CPARS for billable staff, growth on the job, recognition), calibrated on a curve. You set a
// merit budget, review the proposed raises, and approve. A 1 rating puts someone on a performance plan; a second
// 1 a year later is a firing conversation you have to have. Unapproved reviews go out as proposed on Jan 31.
import { G, log, money, gameDate, changed } from './ctx';
import type { Person } from '../core/state';
import { giveRaise } from './comp';

export type ReviewRow = { eid: string; r: number; pct: number };
export type Review = { year: number; opened: number; budget: number; rows: ReviewRow[]; done?: number };
const RAISE: Record<number, number> = { 1: 0, 2: 0.4, 3: 1, 4: 1.6, 5: 2.4 }; // share of the budget % by rating
export const RATING = ['', 'Below expectations', 'Partly meets', 'Meets', 'Exceeds', 'Outstanding'];

const R = (): Review | null => (G.S as any).review || null;
export function review() { return R(); }

function rate(e: Person): number {
  const S = G.S, x = e as any; let s = 3;
  s += (e.morale - 60) / 25;                                      // engaged people do more
  const c = e.assign.startsWith('c:') ? S.contracts.find(k => k.id === e.assign.slice(2)) : null;
  if (c && c.cpars.length) s += (c.avgCpars - 3) * 0.6;          // how their contract is rated
  s += Math.min(1, (x.grew || 0) * 0.35);                         // growth on the job
  if (x.eotm) s += 0.4; if (x.kudos) s += 0.4;
  s += (e.skill - 5) * 0.08;
  s += G.rng.range(-0.6, 0.6);
  return s;
}
/** Calibration: rank raw scores and spread them on a curve (10% Outstanding, 25% Exceeds, 47% Meets, 13% Partly, 5% Below). */
function calibrate(raw: number[]) {
  const idx = raw.map((v, i) => i).sort((a, b) => raw[b] - raw[a]), out = raw.map(() => 3), n = raw.length, cut = [0.1, 0.35, 0.82, 0.95];
  idx.forEach((i, k) => { const q = (k + 0.5) / n; out[i] = q < cut[0] ? 5 : q < cut[1] ? 4 : q < cut[2] ? 3 : q < cut[3] ? 2 : 1; });
  return out;
}
function plan(rows: ReviewRow[], budget: number) {
  for (const w of rows) w.pct = Math.round(budget * RAISE[w.r] * 10) / 1000; // budget in %, pct as a fraction
}
/** Daily: open review season on Dec 1; send unapproved reviews out on Jan 31. */
export function dailyReviews() {
  const S = G.S as any, d = gameDate(S.day), cur = R();
  if (d.getMonth() === 11 && d.getDate() === 1 && (!cur || cur.year !== d.getFullYear())) { openReviews(d.getFullYear()); return; }
  if (cur && !cur.done && d.getMonth() === 0 && d.getDate() === 31) { approveReviews(true); }
}
/** Start a review cycle now (Dec 1 does this; tests and the sandbox can too). */
export function openReviews(year: number) {
  const S = G.S as any;
  {
    const ppl = S.employees.filter((e: any) => !e.cof && !e.pre && S.day - (e.hiredDay || 0) >= 90);
    if (!ppl.length) return;
    const rs = calibrate(ppl.map((e: Person) => rate(e))), rows = ppl.map((e: Person, i: number) => ({ eid: e.id, r: rs[i], pct: 0 }));
    const rv: Review = { year, opened: S.day, budget: 3, rows }; plan(rows, 3); S.review = rv;
    log(`Review season: ${rows.length} ${rows.length === 1 ? 'review is' : 'reviews are'} ready in HR → Compensation. Set the merit budget and approve by Jan 31.`, 'big');
    changed(); return;
  }
}
export function setMeritBudget(pct: number) {
  const rv = R(); if (!rv || rv.done) return 'No open reviews.'; rv.budget = Math.max(0, Math.min(8, pct)); plan(rv.rows, rv.budget); changed(); return '';
}
export function setRating(eid: string, r: number) {
  const rv = R(); if (!rv || rv.done) return 'No open reviews.'; const w = rv.rows.find(x => x.eid === eid); if (!w) return 'Not in this cycle.';
  w.r = Math.max(1, Math.min(5, r)); plan(rv.rows, rv.budget); changed(); return '';
}
/** What the cycle costs a year, and the rating spread. */
export function reviewSummary() {
  const rv = R(); if (!rv) return null; const S = G.S; let cost = 0; const dist = [0, 0, 0, 0, 0, 0];
  for (const w of rv.rows) { const e = S.employees.find(x => x.id === w.eid); if (!e) continue; cost += e.salary * w.pct; dist[w.r]++; }
  return { cost: Math.round(cost), dist, n: rv.rows.length };
}
export function approveReviews(auto = false) {
  const S = G.S as any, rv = R(); if (!rv || rv.done) return 'No open reviews.';
  let raised = 0, pips = 0, cost = 0;
  for (const w of rv.rows) {
    const e = S.employees.find((x: Person) => x.id === w.eid); if (!e) continue;
    const before = e.salary;
    if (w.pct > 0) { giveRaise(e.id, w.pct, `Merit raise (${RATING[w.r]})`, true); if (e.salary > before) { raised++; cost += e.salary - before; } }
    e.morale = Math.max(0, Math.min(100, e.morale + [0, -6, -2, 1, 3, 5][w.r]));
    e.lastRating = w.r;
    if (w.r === 1) { if (e.pip && S.day - e.pip < 400) { e.pipFail = S.day; log(`${e.name} rated below expectations again after a performance plan. Time for a hard conversation in the Team app.`, 'bad'); } else { e.pip = S.day; pips++; } }
    else if (e.pip) { delete e.pip; }
  }
  rv.done = S.day;
  log(`${auto ? 'Reviews went out as proposed' : 'You approved this year\'s reviews'}: ${raised} merit raises worth ${money(cost)} a year${pips ? `, ${pips} performance plan${pips > 1 ? 's' : ''}` : ''}.`, 'good');
  changed(); return '';
}
