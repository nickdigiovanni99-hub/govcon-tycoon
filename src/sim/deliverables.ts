// A light deliverables schedule per contract: monthly status reports, quarterly program reviews and milestone
// products, by project tier. Each comes due on a day; whether it lands on time depends on the program manager and
// staffing. Late ones cost CPARS for two months (programs.ts programCparsLines) and pull down the performance score.
import { G, log } from './ctx';
import type { Contract } from '../core/state';
import { BALANCE as B } from '../config/balance';
import { coverage } from './derived';
import { addRel } from './opps';
import { teamStat } from './roles';
import { isStopped } from './delivery';
import { pstat, meta, ptier, pmQuality, pmOf, rnd, officeOfC, prog } from './programs';

export interface DItem { id: string; k: 'msr' | 'qpr' | 'ms' | 'final'; name: string; due: number; st?: 'on' | 'late'; d?: number; by?: string }
export const DKIND: Record<DItem['k'], string> = { msr: 'Monthly status report', qpr: 'Quarterly program review', ms: 'Milestone product', final: 'Final product' };
const MS_NAME: Record<string, string[]> = {
  swe: ['Software release', 'Release candidate and test report', 'System design document'], cyber: ['Security assessment report', 'Plan of action and milestones', 'Continuous monitoring report'],
  data: ['Analytics dashboard release', 'Model validation report', 'Data pipeline release'], itops: ['Service performance report', 'Runbook and configuration update', 'Disaster recovery test'],
  pm: ['Integrated master schedule update', 'Earned value report', 'Acquisition strategy draft'], ba: ['Requirements baseline', 'Business case analysis', 'Process map and recommendations'],
};
const MD = () => B.time.monthDays;

/** Fill the schedule up to about two months ahead. */
export function ensureSchedule(c: Contract) {
  const m = meta(c), t = ptier(c), md = MD(), S = G.S;
  let k = m.gk ?? Math.max(0, Math.floor((S.day - c.startDay) / md));
  const horizon = S.day + 2 * md;
  while (k < c.months && c.startDay + k * md <= horizon) {
    const base = c.startDay + k * md;
    if (c.tier === 'micro' || c.months <= 2) { if (k === c.months - 1) push(m, c, { k: 'final', name: `${DKIND.final}: ${c.title}`, due: base + md - 3 }); }
    else {
      if (k > 0 || c.months <= 6) push(m, c, { k: 'msr', name: DKIND.msr, due: base + 5 });
      if (t !== 'staff' && k > 0 && k % 3 === 0) push(m, c, { k: 'qpr', name: DKIND.qpr, due: base + 12 });
      if (t === 'program' && k > 0 && k % 4 === 2) { const l = MS_NAME[c.lcats[0]?.fn] || MS_NAME.pm; push(m, c, { k: 'ms', name: l[(k / 4 | 0) % l.length], due: base + 20 }); }
      if (t === 'task' && k === c.months - 1) push(m, c, { k: 'final', name: `${DKIND.final}: ${c.title}`, due: base + md - 3 });
    }
    k++;
  }
  m.gk = k;
  const pend = m.dl.filter(d => !d.st); m.nd = pend.length ? Math.min(...pend.map(d => d.due)) : S.day + md;
}
function push(m: any, c: Contract, x: Omit<DItem, 'id'>) { if (x.due < G.S.day) return; const P = prog(); m.dl.push({ id: (++P.n).toString(36), ...x }); }

/** Chance a deliverable lands on time: staffing, the program manager, delivery leadership and open trouble. */
export function onTimeChance(c: Contract): number {
  const k = coverage(c), q = pmQuality(c), t = ptier(c), m = meta(c);
  let p = 0.66 + 0.24 * k.cov + 0.16 * q + (teamStat('d.exec') > 0 ? 0.03 : 0) + (t === 'staff' ? 0.04 : 0) - (isStopped(c) ? 0.3 : 0);
  if (m.fx.some(f => f[2] >= G.S.day && f[1] < -0.2)) p -= 0.06;
  return Math.max(0.3, Math.min(0.985, p));
}
/** Share of the last six deliverables that landed on time (1 when there are none yet). */
export function onTimeRate(c: Contract): number {
  const done = meta(c).dl.filter(d => d.st).slice(-6); if (!done.length) return 1;
  return done.filter(d => d.st === 'on').length / done.length;
}
export function dailyDeliverables() {
  const S = G.S;
  for (const c of S.contracts) {
    const m = meta(c);
    if (m.nd == null || m.gk == null) ensureSchedule(c);
    if (S.day < (m.nd ?? 0)) continue;
    const p = onTimeChance(c), pm = pmOf(c);
    for (const d of m.dl) {
      if (d.st || d.due > S.day) continue;
      d.st = rnd('dl' + c.id + d.id) < p ? 'on' : 'late'; d.d = S.day; if (pm) d.by = pm.id; pstat('dl.' + d.st);
      if (d.st === 'late' && d.k !== 'msr') { addRel(officeOfC(c), -1.5); log(`${d.name} on ${c.title} was late. The COR noticed.`, 'bad'); }
      else if (d.st === 'on' && (d.k === 'ms' || d.k === 'final')) addRel(officeOfC(c), 0.6);
    }
    // keep the last twelve finished, and everything pending
    const done = m.dl.filter(d => d.st); if (done.length > 12) { const drop = new Set(done.slice(0, done.length - 12)); m.dl = m.dl.filter(d => !drop.has(d)); }
    ensureSchedule(c);
  }
}
/** Upcoming and recent deliverables, for the dashboard. */
export function deliverablesOf(c: Contract) { const m = meta(c); if (m.gk == null) ensureSchedule(c); return { due: m.dl.filter(d => !d.st).sort((a, b) => a.due - b.due), done: m.dl.filter(d => d.st).sort((a, b) => (b.d || 0) - (a.d || 0)), p: onTimeChance(c), rate: onTimeRate(c) }; }
