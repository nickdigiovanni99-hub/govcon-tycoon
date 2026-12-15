// Quarterly business review: every three months, roll the month summaries into a quarter and compare with the last one.
import { G, log, money } from './ctx';
import { pnl } from '../core/ledger';

export interface Quarter { q: number; rev: number; op: number; wins: number; bids: number; hires: number; quits: number; heads: number; cash: number; snap: Record<string, number> }
const qs = (): Quarter[] => ((G.S as any).quarters ||= []);
export const quarters = () => qs();

/** Called after a month closes. On every third month, writes the quarter and logs a one-line review. */
export function quarterClose(month: number) {
  if (month % 3 !== 0) return;
  const S = G.S, ms = S.months.slice(-3), prev = qs()[qs().length - 1];
  const tot = ms.reduce((a, m) => { const p = pnl(m); return { rev: a.rev + p.revenue, op: a.op + p.operating }; }, { rev: 0, op: 0 });
  const st = S.stats as any, base = prev?.snap || {};
  const d = (k: string) => prev || S.day < 100 ? (st[k] || 0) - (base[k] || 0) : -1; // an older save has no earlier snapshot
  const q: Quarter = { q: month / 3, rev: Math.round(tot.rev), op: Math.round(tot.op), wins: d('wins'), bids: prev && base.losses == null ? -1 : d('wins') < 0 ? -1 : d('wins') + d('losses'), hires: d('hires'), quits: d('quits'), heads: S.employees.length, cash: Math.round(S.cash),
    snap: { wins: st.wins || 0, losses: st.losses || 0, bids: st.bids || 0, hires: st.hires || 0, quits: st.quits || 0 } };
  qs().push(q); if (qs().length > 16) qs().shift();
  const g = prev && prev.rev > 0 ? Math.round((q.rev / prev.rev - 1) * 100) : null;
  log(`Quarter ${q.q} review: revenue ${money(q.rev)}${g != null ? ` (${g >= 0 ? '+' : ''}${g}% on last quarter)` : ''}, operating ${q.rev ? Math.round(q.op / q.rev * 100) : 0}% margin${q.bids >= 0 ? `, won ${q.wins} of ${q.bids} bids decided` : ''}.`, q.op >= 0 ? 'good' : 'bad');
}
