// Contract types: firm-fixed-price (FFP), time and materials (T&M), labor hour (LH) and cost-plus-fixed-fee (CPFF).
// Each opportunity and contract carries one. The type decides how a day of work turns into an invoice:
//   T&M / LH  bill delivered hours at the contract rates, up to a ceiling. Empty seats lose revenue; extra hours burn the ceiling.
//   FFP       bills the fixed price monthly once deliverables are accepted. A lean team keeps the whole price; overruns are yours.
//   CPFF      bills what the staff actually cost, burdened at provisional indirect rates, plus a fixed fee. Low risk, low margin,
//             needs an adequate accounting system, and the provisional rates are trued up to actual rates at year end.
// All contracts also have funding (obligated money) and some carry SLAs with incentives and penalties.
// Randomness here comes from a hash of ids and days, not from G.rng, so the main random stream is untouched.
import { G, log, toast, money } from './ctx';
import type { Contract, Opp, Person } from '../core/state';
import { post, cents } from '../core/ledger';

export type CType = 'ffp' | 'tm' | 'lh' | 'cpff';
export const CTYPES: Record<CType, { name: string; short: string; billing: string; risk: string; margin: string }> = {
  ffp: { name: 'Firm-fixed-price', short: 'FFP', billing: 'Bills the fixed price in equal monthly amounts once deliverables are accepted. A team at 95% or more of plan collects the full price.', risk: 'Cost overruns are yours. A lean, skilled team keeps the savings.', margin: 'Highest when efficient' },
  tm: { name: 'Time and materials', short: 'T&M', billing: 'Bills delivered hours at fixed labor rates, up to the ceiling. Up to 5% overtime past plan bills too, and burns the ceiling sooner.', risk: 'Empty seats lose revenue. Work past the ceiling is not paid.', margin: 'Steady' },
  lh: { name: 'Labor hour', short: 'LH', billing: 'Like T&M but labor only: delivered hours at fixed rates, up to the ceiling.', risk: 'Empty seats lose revenue. Work past the ceiling is not paid.', margin: 'Steady' },
  cpff: { name: 'Cost-plus-fixed-fee', short: 'CPFF', billing: 'Bills allowable cost (salary burdened at provisional indirect rates) plus a fixed fee. Rates are trued up to actual at year end.', risk: 'Low cost risk. Needs a DCAA-adequate accounting system; unallowable costs are never billed.', margin: 'Low and fixed' },
};
export const typeShort = (t: CType) => CTYPES[t].short;

/** A stable number in [0, 1) from a string: FNV-1a. */
export function hr(key: string) { let h = 2166136261; for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; }
const pickW = (u: number, w: [CType, number][]) => { const tot = w.reduce((a, x) => a + x[1], 0); let r = u * tot; for (const [k, v] of w) { if ((r -= v) < 0) return k; } return w[w.length - 1][0]; };

const DEFENSE = new Set(['army', 'navy', 'usaf', 'disa', 'dhs', 'dla']);
const isDef = (agency: string) => DEFENSE.has(agency);

/** The type an opportunity will be awarded as. Decided once from its tier, buyer, size and work, then kept. */
export function oppCType(o: Opp): CType {
  const x = o as any; if (x.ctype) return x.ctype;
  if (o.tier === 'vehicle') return (x.ctype = 'tm');
  const u = hr(o.id + 'ct'), v = o.value || 0, def = isDef(o.agency), dom = o.domain;
  let w: [CType, number][];
  if (o.tier === 'micro') w = [['ffp', 1]];
  else if (o.agency === 'sled') w = [['ffp', 5], ['tm', 4], ['lh', 1]];
  else if (o.tier === 'sub') w = [['tm', 45], ['lh', 35], ['ffp', 20]];
  else if (o.tier === 'fo') w = [['cpff', def ? 40 : 25], ['ffp', 25], ['tm', 22], ['lh', 13]];
  else if (o.tier === 'to') w = [['tm', 35], ['ffp', 35], ['lh', 20], ['cpff', v >= 5e6 ? 10 : 0]];
  else w = [['ffp', 34], ['tm', 30], ['lh', 21], ['cpff', v >= 5e6 ? (def ? 20 : 12) : 0]];
  // help desks and operations are bought as fixed-price services; software and data work by the hour
  if (dom === 'itops') w = w.map(([k, n]) => [k, k === 'ffp' ? n * 1.6 : n]);
  if (dom === 'swe' || dom === 'data') w = w.map(([k, n]) => [k, k === 'tm' || k === 'lh' ? n * 1.25 : n]);
  return (x.ctype = pickW(u, w));
}

export interface SLA { metric: string; target: string; pool: number }
const SLA_BY: Record<string, [string, string][]> = {
  itops: [['Help desk first response', 'under 15 minutes, 95% of tickets'], ['System availability', '99.9% uptime'], ['Ticket resolution', '90% closed within one business day']],
  cyber: [['Critical vulnerabilities patched', 'within 72 hours'], ['Incident triage', 'under 30 minutes, 24 by 7'], ['Security scan coverage', '98% of assets weekly']],
  swe: [['Defect escape rate', 'under 2% of releases'], ['Sprint commitments met', '90% of story points'], ['Production incidents', 'no more than 2 severity-1 a quarter']],
  data: [['Reports delivered on schedule', '98%'], ['Data pipeline availability', '99.5%'], ['Data quality checks passed', '97%']],
  pm: [['Deliverables accepted first time', '95%'], ['Schedule variance', 'within 5% of baseline']],
  ba: [['Deliverables accepted first time', '95%'], ['Requirements turnaround', 'within 10 business days']],
};
/** Some contracts carry a service level agreement: a monthly incentive or penalty pool tied to performance. */
export function oppSLA(o: Opp): SLA | null {
  const x = o as any; if (x.sla !== undefined) return x.sla;
  if (o.tier === 'micro' || o.tier === 'vehicle') return (x.sla = null);
  const t = oppCType(o), p = (o.domain === 'itops' || o.domain === 'cyber' ? 0.55 : 0.18) * (t === 'cpff' ? 0.4 : 1);
  if (hr(o.id + 'sla') >= p) return (x.sla = null);
  const list = SLA_BY[o.domain] || SLA_BY.pm, [metric, target] = list[Math.floor(hr(o.id + 'slm') * list.length)];
  return (x.sla = { metric, target, pool: Math.round((0.02 + hr(o.id + 'slp') * 0.03) * 1000) / 1000 });
}

/** Fee on a cost-plus bid at each price level. */
export const cpffFee = (price: string) => price === 'aggressive' ? 0.05 : price === 'premium' ? 0.09 : 0.07;

// ---------- contract terms ----------
export interface Terms {
  t: CType; billed: number; funded: number; held: number; lost: number; fee: number; sla: SLA | null; inc: number;
  fundDay?: number; ceilAsk?: number; ceilAdd: number; freeze?: number; yr: { dl: number; pb: number }; slaLast?: number; told?: number;
}
/** Terms on a contract; contracts from older saves get a type from their id (never cost-plus) and are treated as billed to date. */
export function terms(c: Contract): Terms {
  const x = c as any; if (x.ct) return x.ct;
  const legacy = !x.ctype;
  const t: CType = x.ctype || (c.tier === 'micro' ? 'ffp' : pickW(hr(c.id + 'ct'), [['ffp', 4], ['tm', 4], ['lh', 2]]));
  const billed = legacy ? cents(c.annual * c.monthsDone / 12 * 0.97) : 0;
  const total = c.annual * c.months / 12;
  // incremental funding on bigger, longer work: six or twelve months at a time
  const inc = c.months <= 12 ? c.months : c.annual >= 2e6 && hr(c.id + 'inc') < 0.45 ? 6 : 12;
  const funded = Math.min(total, billed + c.annual * inc / 12);
  return (x.ct = { t, billed, funded, held: 0, lost: 0, fee: x.cfee ?? 0.07, sla: x.csla ?? null, inc, ceilAdd: 0, yr: { dl: 0, pb: 0 } } as Terms);
}
export const ctypeOf = (c: Contract) => terms(c).t;
/** Copy the opportunity's type, SLA and fee onto a new contract (called once at award). */
export function adoptTerms(c: Contract, o: Opp, price?: string) {
  const x = c as any; x.ctype = oppCType(o); x.csla = oppSLA(o); x.cfee = x.ctype === 'cpff' ? cpffFee(price || 'balanced') : 0.07; delete x.ct; terms(c);
}
export const ceilingOf = (c: Contract) => cents(c.annual * c.months / 12 + terms(c).ceilAdd);
export const isFrozen = (c: Contract) => (terms(c).freeze || 0) > G.S.day;

// ---------- billing ----------
/** FFP: deliverables are accepted in full when the team is at 95% of plan or better. */
const accept = (cov: number) => Math.min(1, cov / 0.95);
/** T&M can bill a little overtime past plan (it burns the ceiling sooner); labor-hour bills plan at most. */
const OVER = { tm: 1.05, lh: 1 } as Record<string, number>;
let _burden: () => number = () => 1.95;
/** rates.ts supplies the provisional burden multiplier (fringe, overhead and G&A on a dollar of direct salary). */
export function setBurdenSource(f: () => number) { _burden = f; }

/** Value of one day of work on this contract before funding and ceiling limits. */
export function workValue(c: Contract, k: { have: number; req: number; cov: number; staff: Person[] }, perDay: number) {
  const T = terms(c), base = c.annual * perDay;
  if (T.t === 'ffp') return base * accept(k.cov);
  if (T.t === 'tm' || T.t === 'lh') return base * Math.min(OVER[T.t], k.req ? k.have / k.req : 0);
  // CPFF: actual salary of the people on it, burdened at provisional rates, plus the fee
  let dl = 0; for (const e of k.staff) dl += e.salary * perDay * ((e as any).split ? 0.5 : 1);
  const self = c.selfDays ? base * Math.min(1, c.selfDays / 20 / Math.max(0.1, k.req)) : 0;
  const b = _burden(), v = Math.min(base * 1.25, dl * b * (1 + T.fee));
  T.yr.dl += dl; T.yr.pb += dl * (b - 1);
  return v + self;
}
/** Apply funding, ceiling and billing freezes to an amount of work. Returns what can be invoiced now. */
export function billable(c: Contract, amt: number, day: number) {
  const T = terms(c); if (amt <= 0) return amt;
  const ceil = ceilingOf(c), roomC = Math.max(0, ceil - T.billed - T.held);
  if (amt > roomC) {
    T.lost = cents(T.lost + amt - roomC); amt = roomC;
    if (T.t !== 'ffp' && !T.ceilAsk && !T.told) { T.told = day; T.ceilAsk = day + 10; log(`${c.title} reached its ${typeShort(T.t)} ceiling of ${money(ceil)}. Work past it is not paid. Your contracts team asked the CO for a ceiling increase.`, 'bad'); toast('Ceiling reached: ' + c.title, 'bad'); }
  }
  if (isFrozen(c)) { T.held = cents(T.held + amt); return 0; }
  const room = Math.max(0, T.funded - T.billed);
  if (amt > room) { T.held = cents(T.held + amt - room); amt = room; }
  T.billed = cents(T.billed + amt);
  return cents(amt);
}

/** Daily: funding increments, ceiling answers and released holds. Returns released amounts to invoice: [contract, amount, note]. */
export function dailyTerms(day: number): [Contract, number, string][] {
  const out: [Contract, number, string][] = [];
  for (const c of G.S.contracts) {
    const T = terms(c), total = ceilingOf(c);
    // the next funding increment is requested when 80% of obligated money is used; continuing resolutions slow some down
    if (T.funded < total - 1 && !T.fundDay && T.billed + T.held >= T.funded * 0.8) {
      const late = hr(c.id + 'f' + Math.round(T.funded)) < 0.12; T.fundDay = day + (late ? 10 + Math.floor(hr(c.id + 'fl' + day) * 20) : 2);
      if (late) log(`The next funding increment on ${c.title} is held up in the agency budget office. Work past the funded amount waits to be billed.`, 'bad');
    }
    if (T.fundDay && day >= T.fundDay) {
      const add = Math.min(total - T.funded, c.annual * T.inc / 12); T.funded = cents(T.funded + add); T.fundDay = undefined;
      if (add > 0 && T.held > 0) log(`${c.title}: ${money(add)} more was obligated. Held billing goes out.`, 'good');
    }
    if (T.ceilAsk && day >= T.ceilAsk) {
      const yes = c.avgCpars >= 3 && hr(c.id + 'ca' + day) < 0.75;
      if (yes) { T.ceilAdd = cents(T.ceilAdd + c.annual * 0.1); log(`The CO raised the ceiling on ${c.title} by ${money(c.annual * 0.1)}.`, 'good'); T.told = 0; }
      else log(`The CO declined a ceiling increase on ${c.title}. Keep staffing at plan or the extra hours go unpaid.`, 'bad');
      T.ceilAsk = undefined;
    }
    if (T.held > 0.005 && !isFrozen(c)) {
      const room = Math.max(0, Math.min(T.funded, total) - T.billed), amt = cents(Math.min(T.held, room));
      if (amt > 0.005) { T.held = cents(T.held - amt); T.billed = cents(T.billed + amt); out.push([c, amt, 'Held billing released: ' + c.title]); }
    }
  }
  return out;
}
/** What the month should have billed, for the month-end true-up (T&M, LH and FFP; CPFF bills actual cost and has no true-up). */
export function monthOwed(c: Contract, k: { have: number; req: number; cov: number }, stopShare: number) {
  const T = terms(c), m = c.annual / 12 * (1 - stopShare);
  if (T.t === 'cpff') return 0;
  if (T.t === 'ffp') return m * accept(k.cov);
  return m * Math.min(OVER[T.t], k.req ? k.have / k.req : 0);
}

/** Month end, after the CPARS score: SLA incentive or penalty, and FFP rework when performance slips. Posts adjustments. */
export function monthlyTerms(c: Contract, score: number, day: number, invoice: (c: Contract, amt: number, m: string) => void) {
  const T = terms(c), S = G.S, mo = c.annual / 12;
  if (T.sla) {
    const f = score >= 5 ? 1 : score >= 4 ? 0.5 : score === 3 ? 0 : score === 2 ? -0.6 : -1.2, amt = cents(mo * T.sla.pool * f);
    T.slaLast = f;
    if (amt > 0) { invoice(c, amt, `SLA incentive: ${T.sla.metric}, ${c.title}`); }
    else if (amt < 0) { invoice(c, amt, `SLA penalty: ${T.sla.metric} missed, ${c.title}`); log(`${c.title} missed its SLA (${T.sla.metric.toLowerCase()}): ${money(-amt)} off this month's invoice.`, 'bad'); }
  }
  if (T.t === 'ffp' && score <= 2) {
    const cost = cents(mo * (score <= 1 ? 0.06 : 0.03));
    post(S, { d: day, a: 'directLabor', pl: -cost, cash: -cost, c: c.id, m: `Unbilled rework on fixed-price deliverables: ${c.title}` });
    log(`Deliverables on ${c.title} came back for rework. On a fixed-price contract that is ${money(cost)} of your own time.`, 'bad');
  }
}
/** Year-end indirect rate true-up on cost-plus contracts: provisional burden billed vs. actual allowable burden. */
export function trueUps(actualBurden: number, day: number, invoice: (c: Contract, amt: number, m: string) => void) {
  const res: { c: Contract; amt: number }[] = [];
  for (const c of G.S.contracts) {
    const T = terms(c); if (T.t !== 'cpff' || T.yr.dl <= 0) { T.yr = { dl: 0, pb: 0 }; continue; }
    let amt = cents(T.yr.dl * (actualBurden - 1) - T.yr.pb);
    if (amt > 0) amt = cents(Math.min(amt, Math.max(0, ceilingOf(c) - T.billed - T.held)));
    if (Math.abs(amt) >= 1) { T.billed = cents(T.billed + amt); invoice(c, amt, `Final indirect rate adjustment: ${c.title}`); res.push({ c, amt }); }
    T.yr = { dl: 0, pb: 0 };
  }
  return res;
}

// ---------- regulations as flavor ----------
const CL_ALL: [string, string][] = [['FAR 52.204-21', 'Basic safeguarding of covered contractor information systems'], ['FAR 52.222-50', 'Combating trafficking in persons'], ['FAR 52.203-13', 'Contractor code of business ethics and conduct'], ['FAR 52.232-33', 'Payment by electronic funds transfer'], ['FAR 52.219-14', 'Limitations on subcontracting']];
const CL_T: Record<CType, [string, string][]> = {
  ffp: [['FAR 52.232-32', 'Performance-based payments'], ['FAR 52.246-4', 'Inspection of services, fixed-price'], ['FAR 52.249-2', 'Termination for convenience, fixed-price']],
  tm: [['FAR 52.232-7', 'Payments under time-and-materials and labor-hour contracts'], ['FAR 52.246-6', 'Inspection, time-and-material and labor-hour'], ['FAR 52.232-22', 'Limitation of funds']],
  lh: [['FAR 52.232-7', 'Payments under time-and-materials and labor-hour contracts'], ['FAR 52.246-6', 'Inspection, time-and-material and labor-hour'], ['FAR 52.232-22', 'Limitation of funds']],
  cpff: [['FAR 52.216-7', 'Allowable cost and payment'], ['FAR 52.216-8', 'Fixed fee'], ['FAR 52.232-20', 'Limitation of cost'], ['FAR 52.215-2', 'Audit and records, negotiation'], ['FAR 52.242-3', 'Penalties for unallowable costs']],
};
const CL_DEF: [string, string][] = [['DFARS 252.204-7012', 'Safeguarding covered defense information and cyber incident reporting'], ['DFARS 252.242-7006', 'Accounting system administration'], ['DFARS 252.232-7006', 'Wide Area WorkFlow payment instructions']];
/** A handful of clauses the contract document lists. Flavor: the random compliance checks in audits.ts draw on them. */
export function clausesOf(c: Contract): [string, string][] {
  const t = ctypeOf(c), def = isDef(c.agency), base = CL_ALL.filter((_, i) => hr(c.id + 'cl' + i) < 0.6);
  return [...CL_T[t], ...(def ? CL_DEF.filter(x => t === 'cpff' || !x[0].includes('7006') || x[1].includes('Wide')) : []), ...base].slice(0, 8);
}
export const isDefense = (c: { agency: string }) => isDef(c.agency);
