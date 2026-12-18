// Beat the GPS: every trip you set on the GPS and drive yourself has a par time.
// Arrive under par with no new tickets for XP and a personal best per destination.
import { G, log, toast } from './ctx';
import { addXp } from './career';

const S_ = () => G.S as any;
/** Par in real seconds for a route of `len` metres: about 25 mph average, plus a little for setting off. */
export const parFor = (len: number) => Math.round(8 + len / 11.5);
export const ticketCount = () => (S_().tickets || []).length;
export function driveBest(id: string): number | null { const r = S_().drvRec?.[id]; return typeof r === 'number' ? r : null; }
/** Settle a finished run. Returns the line to show. */
export function finishRun(id: string, name: string, secs: number, par: number, tickets0: number): string {
  const S = S_(), clean = ticketCount() === tickets0, t = Math.round(secs * 10) / 10;
  if (!clean) return `Arrived in ${t}s, but the ticket voids the run.`;
  if (secs > par) return `Arrived in ${t}s. Par was ${par}s.`;
  const rec = (S.drvRec ||= {}), best = rec[id], pb = best == null || secs < best;
  if (pb) rec[id] = t;
  S.drvWins = (S.drvWins || 0) + 1;
  const margin = (par - secs) / par, xp = Math.round(10 + 30 * Math.min(1, margin * 2) + (pb && best != null ? 10 : 0));
  addXp(xp, `Beat par to ${name}`);
  const line = `Beat par to ${name}: ${t}s (par ${par}s)${pb && best != null ? `, a new best (was ${best}s)` : ''}. +${xp} XP.`;
  log(line, 'good'); toast(pb && best != null ? `New best to ${name}: ${t}s` : `Beat par: ${t}s`, 'trophy');
  return line;
}
