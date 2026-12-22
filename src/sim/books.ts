// The books: invoice cycles, payroll and vendor pay days, month-end snapshots of the balance sheet, the three
// statements over months, quarters and years, the forecast and the annual plan.
// The balance sheet is built from state (cash, the invoice queue, loans, accrued payroll and bills) and equity is
// rolled forward from net income, owner draws and capital. If the two ever disagree the gap is kept in `diff` so a
// test can see it.
import { G, log, toast, money, gameDate } from './ctx';
import { BALANCE as B } from '../config/balance';
import { post, cents, pnl, monthIndex, ppeNet, type MonthSummary } from '../core/ledger';
import type { Contract } from '../core/state';
import { fin, actual, actualBurden, setProvisional, poolsOf, labOf, type Lab } from './rates';
import { terms, trueUps, hr, ctypeOf, type CType } from './contracttypes';
import { finTeam, billErrRate, lateRunRate, UNLOCK } from './finstaff';
import { loanBalance } from './loans';
import { creditLimit, burn, coverage, ttm } from './derived';
import { winChance } from './opps';
import { monthlyAudits } from './audits';
import { divOf, divName } from './divisions';

/** Payroll is paid in arrears: the 1st to 15th on the 16th, the 16th to 30th on the 1st of next month. */
export const isPayday = (day: number) => day % 30 === 1 || day % 30 === 16;
/** Invoice runs: the 3rd (last half of the month, and fixed-price milestones) and the 18th (first half). */
export const isInvoiceDay = (day: number) => day % 30 === 3 || day % 30 === 18;

/** Pay accrued payroll and benefits on pay days; vendor bills on the 15th. */
export function payday(day: number) {
  const S = G.S, f = fin();
  if (day % 30 === 15 && f.ap) { post(S, { d: day, a: 'overhead', pl: 0, cash: -f.ap, m: 'Vendor bills paid: insurance, IT and phones' }); f.ap = 0; }
  if (!isPayday(day)) return;
  const NM: Record<string, string> = { directLabor: 'Payroll: contract staff', overhead: 'Payroll: operations staff', ga: 'Payroll: corporate staff', bp: 'Payroll: proposal team', bd: 'Payroll: business development', bench: 'Payroll: bench', fringe: 'Benefits and payroll taxes remitted' };
  for (const [a, v] of Object.entries(f.accr as Record<string, number>)) if (v) post(S, { d: day, a: a as any, pl: 0, cash: -v, m: NM[a] || 'Payroll' });
  f.accr = {};
}
/** Invoice cycle: time-and-materials, labor-hour and cost-plus invoice twice a month; fixed-price after month end. */
export function invoiceRun(day: number) {
  if (!isInvoiceDay(day)) return;
  const S = G.S, q = S.arq || [], end = day % 30 === 3, f = fin(), cut = day - 3; // bill work done through three days ago
  const err = billErrRate(), late = hr('late' + day) < lateRunRate() ? 3 + Math.floor(hr('lated' + day) * 6) : 0;
  const by = new Map<string, any[]>();
  for (const x of q as any[]) if (x.u && (x.d ?? 0) <= cut) { const k = x.c || ''; let a = by.get(k); if (!a) by.set(k, a = []); a.push(x); }
  let errs = 0;
  for (const [cid, list] of by) {
    const c = S.contracts.find(x => x.id === cid), t: CType = c ? ctypeOf(c) : 'tm';
    if (t === 'ffp' && !end) continue;
    const bad = hr('ie' + cid + day) < err ? 7 + Math.floor(hr('ied' + cid + day) * 12) : 0;
    for (const x of list) { delete x.u; if (late || bad) x.due += late + bad; }
    if (bad) { errs++; (f.errs ||= []).push({ d: day, c: cid, k: 'rejected', days: bad }); if (errs <= 2) log(`The agency rejected an invoice on ${c?.title || 'a contract'}: ${['a labor rate did not match the contract', 'a timesheet was missing an approval', 'it billed the wrong line item', 'the hours were over the period of performance'][Math.floor(hr('iw' + cid + day) * 4)]}. Corrected and resubmitted; payment slips ${bad} days.`, 'bad'); }
  }
  if (late) { (f.errs ||= []).push({ d: day, k: 'late', days: late }); log(`Invoices went out ${late} days late: nobody owns billing. A billing specialist or accountant fixes that.`, 'bad'); }
  if (f.errs && f.errs.length > 60) f.errs.splice(0, f.errs.length - 60);
}
/** Monthly interest on the credit line. A CFO negotiates it down. */
export const locRate = () => B.finance.creditInterestMonthly * (finTeam().cfo.length ? 0.8 : 1) * (fin().locDisc ? 0.9 : 1);

// ---------- balance sheet ----------
export interface BS { cash: number; ar: number; unb: number; pre: number; gw: number; ap: number; accr: number; loc: number; loans: number; ppe?: number; eq: number; open: number; contrib: number; dist: number; re: number; diff: number }
export interface Book { m: number; lab: Lab; bs: BS; ni: number; own: number; inv: number; acq: number; cf: Record<string, number> }
const hist = (): Book[] => fin().hist;
export const books = () => hist();
function sides() {
  const S = G.S, f = fin();
  let ar = 0, unb = 0; for (const x of (S.arq || []) as any[]) { if (x.u) unb += x.amt; else ar += x.amt; }
  const accr = Object.values(f.accr as Record<string, number>).reduce((a, v) => a + v, 0);
  return { cash: Math.max(0, S.cash), loc: Math.max(0, -S.cash), ar: cents(ar), unb: cents(unb), ap: cents(f.ap || 0), accr: cents(accr), loans: cents(loanBalance()), ppe: ppeNet(S) };
}
/** Month close: fiscal year-end true-ups and new provisional rates, the balance sheet snapshot, the plan and audits. */
export function bookClose(month: number, sum: MonthSummary, invoice: (c: Contract, amt: number, m: string) => void) {
  const S = G.S, f = fin(), day = month * 30;
  if (month % 12 === 0) {
    const ab = actualBurden(12), res = trueUps(ab, day, invoice);
    if (res.length) { const net = res.reduce((a, x) => a + x.amt, 0); log(`Fiscal year end: indirect rate true-up on ${res.length} cost-plus contract${res.length > 1 ? 's' : ''}, ${net >= 0 ? 'billed' : 'credited back'} ${money(Math.abs(net))}. Actual burden was ${ab.toFixed(2)}x against ${f.prov?.burden?.toFixed(2) || '?'}x provisional.`, net >= 0 ? 'good' : 'bad'); }
    const fp = finTeam().fpa.length;
    setProvisional(month, fp ? `Forecast by ${finTeam().fpa[0].name} from the current run rate.` : 'Set from last year\'s actual rates.', fp ? actual(3) : undefined);
    sum.pl.revenue = cents((sum.pl.revenue || 0) + res.reduce((a, x) => a + x.amt, 0));
    for (const x of res) { const k = (sum.byContract[x.c.id] ||= { title: x.c.title, rev: 0, cost: 0 }); k.rev += x.amt; }
  }
  // the snapshot. Equity rolls forward on dated net income; anything already posted for next month (rent and
  // insurance on the 1st) is prepaid. Running totals kept by post() catch draws, capital and acquisitions.
  const s = sides(), ni = Object.values(sum.pl).reduce((a, v) => a + (v || 0), 0), prev = hist()[hist().length - 1];
  const fl = { pl: f.fl || 0, own: f.fo || 0, inv: f.fe || 0, acq: f.fa || 0 };
  const liab = s.loc + s.ap + s.accr + s.loans;
  let bs: BS, own = 0, inv = 0, acq = 0;
  if (!prev || prev.m !== month - 1 || !(prev as any).fl) {
    let post = 0; for (const t of S.ledger) if (t.d > day) post += t.pl;
    const pre = cents(-post), assets = s.cash + s.ar + s.unb + pre + s.ppe;
    bs = { ...s, pre, gw: 0, eq: cents(assets - liab), open: cents(assets - liab), contrib: 0, dist: 0, re: 0, diff: 0 };
  } else {
    const pf = (prev as any).fl, d = (k: string) => (fl as any)[k] - pf[k];
    own = d('own'); inv = d('inv'); acq = d('acq');
    const gw = cents(prev.bs.gw + acq), pre = cents(prev.bs.pre + ni - d('pl')), eq = cents(prev.bs.eq + ni + inv + own);
    const assets = s.cash + s.ar + s.unb + pre + gw + s.ppe;
    bs = { ...s, pre, gw, eq, open: prev.bs.open, contrib: cents(prev.bs.contrib + inv), dist: cents(prev.bs.dist - own), re: cents(prev.bs.re + ni), diff: cents(assets - liab - eq) };
  }
  hist().push({ m: month, lab: { ...f.lab }, bs, ni: cents(ni), own, inv, acq, cf: { ...sum.cash } as any, fl } as any);
  if (hist().length > 72) hist().splice(0, hist().length - 72);
  // contract facts for drill-downs after the contract ends
  const meta = (f.cmeta ||= {});
  for (const c of S.contracts) meta[c.id] = { t: ctypeOf(c), o: c.office || c.agency, a: c.agency, n: c.title, f: c.lcats[0]?.fn };
  if (month % 6 === 0) { const keep = new Set<string>(); for (const m of S.months.slice(-14)) for (const k of Object.keys(m.byContract)) keep.add(k); for (const c of S.contracts) keep.add(c.id); for (const k of Object.keys(meta)) if (!keep.has(k)) delete meta[k]; }
  // plan: the FP&A lead writes one at the start of each fiscal year (or as soon as they join)
  if (UNLOCK.variance() && (!f.plan || month % 12 === 0 || f.plan.from + 12 <= month + 1)) { f.plan = makePlan(month + 1); log(`${finTeam().fpa[0]?.name || 'Finance'} set the plan for the next 12 months: ${money(f.plan.rev.reduce((a: number, v: number) => a + v, 0))} revenue, ${money(f.plan.op.reduce((a: number, v: number) => a + v, 0))} operating income.`); }
  monthlyAudits(month);
}

// ---------- statements over periods ----------
export type Per = 'm' | 'q' | 'a';
export interface Period { key: string; label: string; months: MonthSummary[]; first: number; last: number }
/** Closed periods, newest last. Quarters and years only when complete. */
/** A ledger month (30 game days) as a calendar label, like "Nov '31". */
export function monthName(m: number) { const d = gameDate((m - 1) * 30 + 15); return d.toLocaleString('en-US', { month: 'short' }) + " '" + String(d.getFullYear()).slice(2); }
export function periods(per: Per, n: number): Period[] {
  const ms = G.S.months, out: Period[] = [];
  if (per === 'm') for (const m of ms.slice(-n)) out.push({ key: 'm' + m.m, label: monthName(m.m), months: [m], first: m.m, last: m.m });
  else {
    const size = per === 'q' ? 3 : 12, groups = new Map<number, MonthSummary[]>();
    for (const m of ms) { const g = Math.ceil(m.m / size); let a = groups.get(g); if (!a) groups.set(g, a = []); a.push(m); }
    for (const [g, list] of groups) if (list.length === size) out.push({ key: per + g, label: per === 'q' ? `Q${((g - 1) % 4) + 1} Y${Math.ceil(g / 4)}` : `Year ${g}`, months: list, first: list[0].m, last: list[list.length - 1].m });
    out.splice(0, Math.max(0, out.length - n));
  }
  return out;
}
const bookOf = (m: number) => hist().find(b => b.m === m);
/** Income statement for a period, government-contractor style: fringe split across the labor it rides on,
 * overhead and G&A as pools. Lines add up to net income exactly. */
export function incomeStatement(p: Period | { months: MonthSummary[] }) {
  const r = { dep: 0, ebitda: 0, revenue: 0, direct: 0, fDL: 0, overhead: 0, ga: 0, other: 0, interest: 0, gross: 0, operating: 0, net: 0, fringe: 0, unallow: 0 };
  for (const m of p.months) {
    const g = (a: string) => -((m.pl as any)[a] || 0), L = labOf(m), sal = L.dl + L.ovh + L.ga + L.bp + L.bd + L.bench, fr = g('fringe');
    const sD = sal ? L.dl / sal : 0, sO = sal ? (L.ovh + L.bench) / sal : 0, sG = sal ? 1 - sD - sO : 1;
    r.revenue += m.pl.revenue || 0; r.direct += g('directLabor') + g('subs'); r.fDL += fr * sD; r.fringe += fr;
    r.overhead += g('overhead') + g('facilities') + g('software') + g('bench') + g('depreciation') + fr * sO; r.dep += g('depreciation');
    r.ga += g('ga') + g('bp') + g('bd') + g('recruiting') + g('training') + g('severance') + g('bonus') + g('personal') + fr * sG;
    r.other += (m.pl.fees || 0) + ((m.pl as any).acquisition || 0); r.interest += g('interest'); r.unallow += g('interest') + g('personal');
  }
  r.gross = r.revenue - r.direct - r.fDL; r.operating = r.gross - r.overhead - r.ga + r.other; r.net = r.operating - r.interest; r.ebitda = r.operating + r.dep;
  return r;
}
export function balanceSheet(p: Period) { return bookOf(p.last)?.bs || null; }
/** Cash flow, indirect method, from the snapshots on either side of the period. Null without both snapshots. */
export function cashFlow(p: Period) {
  const end = bookOf(p.last), beg = bookOf(p.first - 1); if (!end || !beg) return null;
  const is = incomeStatement(p), b0 = beg.bs, b1 = end.bs;
  const books = hist().filter(b => b.m >= p.first && b.m <= p.last);
  const ni = books.reduce((a, b) => a + b.ni, 0);
  const op = { ni, dep: is.dep, ar: -(b1.ar - b0.ar), unb: -(b1.unb - b0.unb), pre: -(b1.pre - b0.pre), ap: b1.ap - b0.ap, accr: b1.accr - b0.accr };
  const cfo = op.ni + op.dep + op.ar + op.unb + op.pre + op.ap + op.accr;
  const acq = -books.reduce((a, b) => a + b.acq, 0), cap = -(((b1 as any).ppe || 0) - ((b0 as any).ppe || 0) + is.dep);
  const loans = b1.loans - b0.loans, owner = books.reduce((a, b) => a + b.own, 0), inv = books.reduce((a, b) => a + b.inv, 0), loc = b1.loc - b0.loc;
  const cff = loans + owner + inv + loc;
  return { op, cfo, acq, cap, cfi: acq + cap, loans, owner, inv, loc, cff, net: cfo + acq + cap + cff, beg: b0.cash, end: b1.cash, gap: cents(b0.cash + cfo + acq + cap + cff - b1.cash) };
}
/** Live balance sheet as of today (open month rolled onto the last snapshot). */
export function bsToday(): BS | null {
  const last = hist()[hist().length - 1] as any; if (!last?.fl) return null;
  const S = G.S, f = fin(), s = sides(), from = last.m * 30;
  let ni = 0; for (const t of S.ledger) if (t.d > from) ni += t.pl;
  const own = (f.fo || 0) - last.fl.own, inv = (f.fe || 0) - last.fl.inv, acq = (f.fa || 0) - last.fl.acq, flow = (f.fl || 0) - last.fl.pl;
  const gw = cents(last.bs.gw + acq), pre = cents(last.bs.pre + ni - flow), eq = cents(last.bs.eq + ni + inv + own);
  const assets = s.cash + s.ar + s.unb + pre + gw + s.ppe, liab = s.loc + s.ap + s.accr + s.loans;
  return { ...s, pre, gw, eq, open: last.bs.open, contrib: cents(last.bs.contrib + inv), dist: cents(last.bs.dist - own), re: cents(last.bs.re + ni), diff: cents(assets - liab - eq) };
}

// ---------- waterfall ----------
export type Drill = 'contract' | 'customer' | 'type' | 'function' | 'division';
/** Revenue down to net, with indirect costs spread on direct labor the way the rates do. Rows per drill key. */
export function waterfall(p: Period, drill: Drill) {
  const is = incomeStatement(p), pools = poolsOf(p.months), meta = fin().cmeta || {}; // indirect rates spread on each row's direct labor
  const rows = new Map<string, { key: string; name: string; rev: number; dl: number }>();
  const S = G.S, cname = (id: string) => { const c = S.contracts.find(x => x.id === id); return c ? c.title : meta[id]?.n; };
  const keyOf = (id: string, title: string): [string, string] => {
    const c = S.contracts.find(x => x.id === id), mt = meta[id] || {};
    if (drill === 'contract') return [id, cname(id) || title.replace(/^(Month-end billing adjustment|Held billing released|SLA (incentive|penalty)[^:]*|Final indirect rate adjustment): /, '') || 'Ended contract'];
    if (drill === 'type') { const t = c ? ctypeOf(c) : mt.t || 'tm'; return [t, ({ ffp: 'Firm-fixed-price', tm: 'Time and materials', lh: 'Labor hour', cpff: 'Cost-plus-fixed-fee' } as any)[t]]; }
    if (drill === 'division') { const d = c ? divOf(c) : null; return d ? [d.id, divName(d)] : ['none', 'No division']; }
    if (drill === 'customer') { const o = c ? c.office || c.agency : mt.o || 'other'; return [o, o]; }
    const fn = c?.lcats[0]?.fn || mt.f || 'other'; return [fn, fn];
  };
  for (const m of p.months) for (const [id, v] of Object.entries(m.byContract)) {
    const [k, n] = keyOf(id, v.title); let r = rows.get(k); if (!r) rows.set(k, r = { key: k, name: n, rev: 0, dl: 0 });
    r.rev += v.rev; r.dl += v.cost / (1 + pools.fr);
  }
  const fr = pools.fr, ohr = pools.ohr, gar = pools.gar;
  const list = [...rows.values()].filter(r => Math.abs(r.rev) > 1 || r.dl > 1).map(r => {
    const fringe = r.dl * fr, oh = r.dl * ohr, ga = (r.dl + fringe + oh) * gar;
    return { ...r, fringe, oh, ga, gm: r.rev - r.dl - fringe, op: r.rev - r.dl - fringe - oh - ga };
  }).sort((a, b) => b.rev - a.rev);
  return { is, pools, rows: list };
}

// ---------- forecast ----------
export function backlog() {
  let total = 0, funded = 0, yr = 0;
  for (const c of G.S.contracts) { const left = c.annual * Math.max(0, c.months - c.monthsDone) / 12, T = terms(c); total += left; funded += Math.max(0, Math.min(left, T.funded - T.billed)); yr += c.annual * Math.min(12, Math.max(0, c.months - c.monthsDone)) / 12; }
  return { total, funded, unfunded: total - funded, next12: yr };
}
export function pipelineWeighted() {
  const S = G.S; let sub = 0, open = 0, early = 0, n = 0;
  for (const p of S.props) { if (p.opp.tier === 'vehicle') continue; const v = p.opp.value * Math.min(12, p.opp.months) / 12; n++; if (p.submitted) sub += v * (p.chance || 0) / 100; else open += v * winChance(p.opp, p) / 100; }
  for (const o of S.opps) { if (o.tier === 'vehicle' || !o.tracked) continue; early += o.value * Math.min(12, o.months) / 12 * winChance(o, null) / 100 * 0.6; }
  return { submitted: sub, writing: open, tracked: early, total: sub + open + early, n };
}
export function utilization() {
  const S = G.S, n = S.employees.length; let bill = 0, bench = 0, benchCost = 0;
  for (const e of S.employees) { if (e.assign.startsWith('c:')) bill++; else if (e.assign === 'bench') { bench++; benchCost += e.salary / 12 * (1 + B.people.fringe); } }
  return { n, bill, bench, rate: n ? bill / n : 0, benchCost };
}
export function runway() {
  const S = G.S, bill = S.contracts.reduce((a, c) => a + c.annual / 12 * coverage(c).cov, 0), out = burn(), net = bill - out;
  const avail = S.cash + creditLimit();
  return { bill, out, net, avail, months: net >= 0 ? Infinity : avail / -net };
}
export function dso() {
  const S = G.S, ms = S.months.slice(-3), rev = ms.reduce((a, m) => a + (m.pl.revenue || 0), 0);
  return rev > 0 ? Math.round(S.ar / (rev / (ms.length * 30))) : 0;
}
/** Twelve months ahead: contracts run off as they end, new work arrives at the win rate, hires add cost and (if billable) revenue. */
export function project(opt: { win?: number; hires?: number; ind?: number; months?: number } = {}) {
  const S = G.S, win = opt.win ?? 1, hires = opt.hires ?? 0, ind = opt.ind ?? 0, M = opt.months ?? 12;
  const pw = pipelineWeighted(), avgSal = S.employees.length ? S.employees.reduce((a, e) => a + e.salary, 0) / S.employees.length : 100000;
  const billPer = B.delivery.billPerFte / 12, payPer = avgSal / 12 * (1 + B.people.fringe);
  const base = burn();
  let cash = S.cash; const out: { i: number; rev: number; cost: number; op: number; cash: number }[] = [];
  const newPerMonth = (pw.submitted + pw.writing + pw.tracked) / 12 * win / 12; // weighted annual value, phased in over the year
  for (let i = 1; i <= M; i++) {
    let rev = 0; for (const c of S.contracts) if (c.monthsDone + i <= c.months) rev += c.annual / 12 * Math.min(1, coverage(c).cov + 0.02 * i);
    rev += newPerMonth * i + Math.min(hires * i, Math.max(0, hires * i)) * billPer * 0.9;
    const cost = base + (hires * i) * payPer + (ind * i) * payPer + newPerMonth * i * 0.55;
    cash += rev - cost; out.push({ i, rev, cost, op: rev - cost, cash });
  }
  return out;
}
function makePlan(from: number) {
  const pr = project({ win: 1, hires: 0 }), r = pr.map(x => Math.round(x.rev)), c = pr.map(x => Math.round(x.cost));
  return { from, rev: r, cost: c, op: r.map((v, i) => v - c[i]), made: G.S.day };
}
export function variance() {
  const f = fin(), plan = f.plan; if (!plan) return null;
  const rows = [] as { m: number; prev: number; arev: number; pop: number; aop: number }[];
  for (let i = 0; i < 12; i++) { const m = plan.from + i, ms = G.S.months.find(x => x.m === m); if (!ms) break; const p = pnl(ms); rows.push({ m, prev: plan.rev[i], arev: p.revenue, pop: plan.op[i], aop: p.operating }); }
  return { plan, rows };
}
// ---------- capital ----------
/** The credit line as a borrowing base: a fixed line, an advance on receivables, and a slice of trailing revenue. */
export function borrowingBase() {
  const S = G.S, F = B.finance, ar = S.ar, lim = creditLimit(), raw = F.creditBase + ar * F.creditAr + ttm() * F.creditTtm;
  return { base: F.creditBase, ar, arAdv: ar * F.creditAr, rev: ttm() * F.creditTtm, mult: raw ? lim / raw : 1, limit: lim, drawn: Math.max(0, -S.cash), avail: Math.max(0, lim + Math.min(0, S.cash)), rate: locRate() * 12 };
}
/** A growth-equity term sheet. The CFO brings one in once a year when the company is big enough to interest investors. */
export function termSheet() {
  const S = G.S as any, f = fin(), t = ttm();
  if (!finTeam().cfo.length) return { why: 'A CFO brings investor term sheets.' } as any;
  if (t < 3e6) return { why: 'Investors want $3M or more in trailing revenue.' } as any;
  if (f.raised && S.day - f.raised < 365) return { why: 'You raised in the last year. The next round can come a year after.' } as any;
  if ((S.ownership ?? 1) < 0.45) return { why: 'You already sold more than half the company.' } as any;
  const amt = Math.round(t * 0.15 / 50000) * 50000, stake = Math.round(amt / (t * 0.9 + amt) * 1000) / 1000;
  return { why: '', amt, stake, board: amt >= 2e6, pref: '1x non-participating liquidation preference' };
}
export function acceptTermSheet() {
  const ts = termSheet(); if (ts.why) return ts.why;
  const S = G.S as any; post(S, { d: S.day, a: 'equity', pl: 0, cash: ts.amt, m: `Growth equity: ${Math.round(ts.stake * 1000) / 10}% of the company` });
  S.ownership = (S.ownership ?? 1) * (1 - ts.stake); fin().raised = S.day; (S.prefs ||= []).push({ d: S.day, amt: ts.amt });
  log(`You closed a growth equity round: ${money(ts.amt)} for ${Math.round(ts.stake * 1000) / 10}% of the company${ts.board ? ', and the investor takes a board seat' : ''}.`, 'big'); return '';
}
export { ttm };
void toast; void monthIndex;
