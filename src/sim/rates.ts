// Indirect rates from the books: each month's costs are sorted into pools and divided by their bases.
//   Fringe   = benefits and payroll taxes / all salaries
//   Overhead = delivery support (ops staff, insurance, IT, rent, bench, software, their fringe) / direct labor
//   G&A      = corporate cost (G&A staff, B&P, BD, recruiting, training, their fringe) / total cost input
//   Burden   = (1 + fringe + overhead) x (1 + G&A): the cost of $1 of direct salary. Wrap rate adds fee.
// Interest and founder expenses are unallowable: they never enter a pool, so cost-plus never bills them.
// Provisional rates are set at the start of each fiscal year and billed on cost-plus work all year; the true-up
// at year end settles the difference to actual.
import { G } from './ctx';
import { BALANCE as B } from '../config/balance';
import type { MonthSummary } from '../core/ledger';
import { setBurdenSource } from './contracttypes';
import { fringeRate } from './benefits';

export interface Lab { dl: number; ovh: number; ga: number; bp: number; bd: number; bench: number }
export const LAB0 = (): Lab => ({ dl: 0, ovh: 0, ga: 0, bp: 0, bd: 0, bench: 0 });
export interface Pools { dl: number; sal: number; fringe: number; fDL: number; oh: number; ga: number; unallow: number; tci: number; fr: number; ohr: number; gar: number; burden: number; months: number }

export const fin = (): any => { const S = G.S as any; const f = (S.fin ||= {}); f.lab ||= LAB0(); f.hist ||= []; f.accr ||= {}; f.ap ||= 0; f.gw ||= 0; return f; };
/** Salaries by labor account for a closed month (tracked from this version on; older months are estimated from the ledger). */
export function labOf(m: MonthSummary): Lab {
  const h = fin().hist.find((x: any) => x.m === m.m); if (h?.lab) return h.lab;
  const g = (a: string) => -((m.pl as any)[a] || 0);
  return { dl: g('directLabor'), ovh: 0, ga: Math.max(0, g('ga') * 0.8), bp: g('bp') * 0.9, bd: g('bd') * 0.7, bench: g('bench') };
}
export function poolsOf(ms: MonthSummary[]): Pools {
  const p: Pools = { dl: 0, sal: 0, fringe: 0, fDL: 0, oh: 0, ga: 0, unallow: 0, tci: 0, fr: 0, ohr: 0, gar: 0, burden: 0, months: ms.length };
  for (const m of ms) {
    const g = (a: string) => -((m.pl as any)[a] || 0), L = labOf(m), sal = L.dl + L.ovh + L.ga + L.bp + L.bd + L.bench || 1, fr = g('fringe');
    p.dl += L.dl; p.sal += sal; p.fringe += fr; p.fDL += fr * L.dl / sal;
    p.oh += g('overhead') + g('facilities') + g('software') + g('bench') + fr * (L.ovh + L.bench) / sal;
    p.ga += g('ga') + g('bp') + g('bd') + g('recruiting') + g('training') + g('severance') + g('bonus') + fr * (L.ga + L.bp + L.bd) / sal - Math.max(0, (m.pl as any).fees || 0);
    p.unallow += g('interest') + g('personal');
  }
  p.tci = p.dl + p.fDL + p.oh;
  p.fr = p.sal ? p.fringe / p.sal : B.people.fringe;
  p.ohr = p.dl ? p.oh / p.dl : 0;
  p.gar = p.tci ? p.ga / p.tci : 0;
  p.burden = (1 + p.fr + p.ohr) * (1 + p.gar);
  return p;
}
/** Actual rates over the last n closed months (default: trailing twelve). */
export const actual = (n = 12) => poolsOf(G.S.months.slice(-n));
const clampB = (b: number) => Math.max(1.5, Math.min(2.6, b));

/** Provisional billing rates for the fiscal year. Set from last year's actual, or a forecast when FP&A is on staff. */
export function provisional(): { fr: number; ohr: number; gar: number; burden: number; m: number; how: string } {
  const f = fin();
  if (!f.prov) setProvisional(G.S.months.length ? G.S.months[G.S.months.length - 1].m : 0, 'Set from the books when cost-plus tracking began.');
  return f.prov;
}
export function setProvisional(m: number, how: string, fcst?: Pools) {
  const a = fcst || actual(12), ok = a.dl > 0 && a.months >= 3;
  const fr = ok ? a.fr : fringeRate(), ohr = ok ? Math.min(1.2, a.ohr) : 0.3, gar = ok ? Math.min(0.6, a.gar) : 0.18;
  const burden = clampB((1 + fr + ohr) * (1 + gar));
  fin().prov = { fr, ohr, gar, burden, m, how };
}
setBurdenSource(() => G.S ? provisional().burden : 1.95);
/** The burden the year-end true-up settles to: actual allowable rates over the fiscal year, within the same limits. */
export const actualBurden = (n = 12) => { const a = actual(n); return a.dl > 0 ? clampB(a.burden) : provisional().burden; };

/** Monthly rate history for the rates view and charts. */
export function rateHistory(n = 12) { const ms = G.S.months.slice(-n); return ms.map(m => ({ m: m.m, ...poolsOf([m]) })); }

/** What happens to the rates if you add people. Uses the last three months, annualized. */
export function whatIf(addBill: number, addInd: number, indSal = 120000) {
  const base = actual(3), k = base.months ? 12 / base.months : 12;
  const avgDl = (() => { const S = G.S, b = S.employees.filter(e => e.assign.startsWith('c:')); return b.length ? b.reduce((a, e) => a + e.salary, 0) / b.length : 110000; })();
  const P = B.people, perHead = P.otherOverheadPerHead * 12;
  const dl = base.dl * k + addBill * avgDl, sal = base.sal * k + addBill * avgDl + addInd * indSal;
  const fringe = base.fringe * k + (addBill * avgDl + addInd * indSal) * P.fringe, fDL = dl * (fringe / Math.max(1, sal));
  const oh = base.oh * k + (addBill + addInd) * perHead, ga = base.ga * k + addInd * indSal * (1 + P.fringe);
  const tci = dl + fDL + oh, fr = sal ? fringe / sal : P.fringe, ohr = dl ? oh / dl : 0, gar = tci ? ga / tci : 0;
  return { fr, ohr, gar, burden: (1 + fr + ohr) * (1 + gar), dl, avgDl };
}

/** Cost build-up for one labor category: salary to a fully burdened hourly cost, then a price. */
export function lcatBuild(salary: number, feeRate: number, r = provisional()) {
  const hourly = salary / 2080, fringe = hourly * r.fr, oh = hourly * r.ohr, ga = (hourly + fringe + oh) * r.gar, cost = hourly + fringe + oh + ga, fee = cost * feeRate;
  return { hourly, fringe, oh, ga, cost, fee, rate: cost + fee };
}
/** A typical competitor's burdened rate: large primes carry heavier overhead and G&A, small firms lighter. */
export function rivalBurden(rev: number) { return rev > 5e8 ? 2.25 : rev > 5e7 ? 2.05 : rev > 1e7 ? 1.9 : 1.78; }
