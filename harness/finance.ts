// Finance checks, headless. Run with:
//   npx esbuild harness/finance.ts --bundle --platform=node --outfile=.fin.cjs && node .fin.cjs
// 1. Each contract type bills the way it should (scripted contracts, no randomness).
// 2. Funding holds and releases, the ceiling stops billing, a billing freeze holds work.
// 3. A compliance check opens and resolves.
// 4. On state3.json and state8.json, after 90 simulated days, the balance sheet balances and the cash flow
//    statement's ending cash matches the ledger. Also prints time per simulated day and per month close.
import * as A from '../src/api';
import * as fs from 'fs';
(globalThis as any).localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
let fails = 0;
const ok = (cond: boolean, msg: string) => { console.log((cond ? 'ok   ' : 'FAIL ') + msg); if (!cond) fails++; };
const near = (a: number, b: number, tol = 0.01) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const load = (f: string) => { A.setState(A.migrate(JSON.parse(fs.readFileSync(f, 'utf8')))); A.G.instant = true; return A.G.S; };

// ---------- 1 and 2: billing by type ----------
{
  const S = load('state3.json');
  const mk = (t: string, extra: any = {}) => { const c: any = { id: 'tst' + t, title: 'Test ' + t, agency: 'va', tier: 'sb', annual: 1_200_000, months: 36, monthsDone: 2, lcats: [{ fn: 'swe', n: 4 }], selfDays: 0, cpars: [], avgCpars: 4, prime: null, setAside: 'SB', startDay: 1, badMonths: 0, ctype: t, cfee: 0.07, ...extra }; delete c.ct; A.terms(c); return c; };
  const perDay = 1 / 360, base = 1_200_000 * perDay;
  const staff = (n: number, sal = 120000) => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, salary: sal } as any));
  const k = (have: number, n = 4) => ({ have, req: n, cov: Math.min(1, have / n), staff: staff(Math.round(have)) });
  // T&M: hours at rates, 5% overtime at most
  const tm = mk('tm');
  ok(near(A.workValue(tm, k(4), perDay), base), 'T&M fully staffed bills plan');
  ok(near(A.workValue(tm, k(2), perDay), base / 2), 'T&M half staffed bills half');
  ok(near(A.workValue(tm, k(5), perDay), base * 1.05), 'T&M overstaffed bills 5% overtime at most');
  // LH: plan at most
  const lh = mk('lh');
  ok(near(A.workValue(lh, k(5), perDay), base), 'LH overstaffed bills plan only');
  ok(near(A.workValue(lh, k(3), perDay), base * 0.75), 'LH 75% staffed bills 75%');
  // FFP: full price at 95% or better, pro rata below
  const ffp = mk('ffp');
  ok(near(A.workValue(ffp, { have: 3.8, req: 4, cov: 0.95, staff: [] }, perDay), base), 'FFP at 95% staffing bills the full price');
  ok(near(A.workValue(ffp, k(2), perDay), base * 0.5 / 0.95), 'FFP half staffed bills pro rata');
  ok(near(A.workValue(ffp, k(6), perDay), base), 'FFP overstaffed still bills the fixed price');
  // CPFF: actual salary x provisional burden x (1 + fee)
  const cp = mk('cpff'), b = A.provisional().burden;
  ok(near(A.workValue(cp, k(4), perDay), Math.min(base * 1.25, 4 * 120000 * perDay * b * 1.07)), `CPFF bills cost x ${b.toFixed(2)} burden x 1.07 fee`);
  ok(near(A.workValue(cp, k(2, 4), perDay), 2 * 120000 * perDay * b * 1.07), 'CPFF bills only the cost incurred');
  ok(A.terms(cp).yr.dl > 0, 'CPFF tracks the direct labor base for the year-end true-up');
  // true-up: actual burden above provisional bills the difference
  S.contracts.push(cp); const before = A.terms(cp).billed;
  const res = A.trueUps(b + 0.1, S.day, () => {}); const tu = res.find(r => r.c === cp);
  ok(!!tu && tu.amt > 0 && A.terms(cp).billed > before, 'Year-end true-up bills the shortfall when actual rates run above provisional');
  S.contracts.pop();
  // funding: work past the funded amount is held, then released when the next increment comes
  const fd = mk('tm'); const T = A.terms(fd); T.funded = T.billed + 100; T.fundDay = undefined;
  const got = A.billable(fd, 300, S.day);
  ok(near(got, 100) && near(T.held, 200), 'Work past funding is held');
  S.contracts.push(fd); T.fundDay = S.day; const rel = A.dailyTerms(S.day).filter(x => x[0] === fd);
  ok(rel.length === 1 && near(rel[0][1], 200) && T.held < 0.01, 'Held work is billed when funding arrives');
  S.contracts.pop();
  // ceiling: past the ceiling nothing bills
  const ce = mk('tm'); const C = A.terms(ce); C.billed = A.ceilingOf(ce) - 50; C.funded = A.ceilingOf(ce);
  ok(near(A.billable(ce, 500, S.day), 50) && C.lost > 400 && !!C.ceilAsk, 'Billing stops at the ceiling and a ceiling increase is requested');
  // freeze: a failed audit holds cost-type billing for days
  const fz = mk('cpff'); A.terms(fz).freeze = S.day + 5;
  ok(A.billable(fz, 1000, S.day) === 0 && near(A.terms(fz).held, 1000), 'A billing freeze holds the work instead of billing it');
  // SLA: incentive at 5, penalty at 2
  const sl = mk('tm'); A.terms(sl).sla = { metric: 'Uptime', target: '99.9%', pool: 0.03 }; let adj = 0;
  A.monthlyTerms(sl, 5, S.day, (_c, a) => { adj += a; }); ok(near(adj, 100000 * 0.03), 'SLA exceeded pays the full incentive');
  adj = 0; A.monthlyTerms(sl, 2, S.day, (_c, a) => { adj += a; }); ok(adj < 0, 'SLA missed takes a penalty');
  // opportunity types are stable and CPFF is gated on the DCAA credential
  const o = S.opps[0]; if (o) { const t1 = A.oppCType(o); ok(A.oppCType(o) === t1, 'Opportunity type is stable'); }
  const big: any = { ...(S.opps.find(x => x.tier !== 'vehicle') || S.opps[0]), id: 'cpffopp', stage: 'rfp', ctype: 'cpff' };
  ok(/accounting system/.test(A.canBid(big)) || A.hasCred('dcaa'), 'Cost-plus bids need the DCAA credential');
}
// ---------- 3: a compliance check ----------
{
  const S = load('state3.json');
  const f = A.fin(); f.checks = [];
  for (let m = 1; m < 400 && !A.openChecks().length; m++) A.monthlyAudits(m);
  const c = A.openChecks()[0];
  ok(!!c, 'A compliance check opens: ' + (c ? c.title : 'none'));
  if (c) { S.energy = 100; const r = A.answerCheck(c.id, c.opts.length - 1); ok(r === '' && !!c.res, 'The check resolves: ' + (c.res ? (c.res.pass ? 'passed. ' : 'finding. ') + c.res.text : r)); }
}
// ---------- 4: statements tie out after 90 days ----------
for (const file of ['state3.json', 'state8.json']) {
  const S = load(file);
  let tDay = 0, tClose = 0, n = 0, nc = 0;
  for (let i = 0; i < 90; i++) { const close = S.day % 30 === 0, t0 = performance.now(); A.sleep(); const dt = performance.now() - t0; if (close) { tClose += dt; nc++; } else { tDay += dt; n++; } }
  const bk = A.books();
  ok(bk.length >= 3, `${file}: ${bk.length} month closes with books`);
  ok(bk.every(b => Math.abs(b.bs.diff) < 2), `${file}: assets = liabilities + equity every month (worst gap $${Math.max(...bk.map(b => Math.abs(b.bs.diff))).toFixed(2)})`);
  const cfs = A.periods('m', 6).map(A.cashFlow).filter(Boolean) as any[];
  ok(cfs.length >= 2 && cfs.every(c => Math.abs(c.gap) < 2), `${file}: cash flow ending cash equals ledger cash (${cfs.length} months, worst gap $${Math.max(0, ...cfs.map(c => Math.abs(c.gap))).toFixed(2)})`);
  const last = bk[bk.length - 1], m = S.months[S.months.length - 1];
  ok(Math.abs(last.bs.cash - Math.max(0, m.endCash)) <= 1, `${file}: balance sheet cash matches the month-end ledger cash`);
  const is = A.incomeStatement({ months: [m] }), ni = Object.values(m.pl).reduce((a: number, v: any) => a + (v || 0), 0);
  ok(Math.abs(is.net - ni) < 1, `${file}: income statement lines add up to ledger net income`);
  const today = A.bsToday(); ok(!!today && Math.abs(today.diff) < 2, `${file}: today's balance sheet balances`);
  console.log(`     ${file}: ${(tDay / n).toFixed(2)} ms per simulated day, ${(tClose / nc).toFixed(1)} ms per month-close day`);
}
console.log(fails ? `${fails} FAILED` : 'all finance checks passed');
process.exit(fails ? 1 : 0);
