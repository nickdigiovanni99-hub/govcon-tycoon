import type { GameState } from '../core/state';
import { Rng } from '../core/rng';
import { bus } from '../core/events';
import { GAME_START } from '../config/content';

// The one live game. Sim modules read G.S and draw randomness from G.rng only.
export const G: { S: GameState; rng: Rng; instant: boolean } = { S: null as unknown as GameState, rng: new Rng(1), instant: false };
export function setState(S: GameState) { G.S = S; G.rng = new Rng(S.seed); }
export function syncSeed() { G.S.seed = G.rng.state; }

export function log(text: string, kind: '' | 'good' | 'bad' | 'big' = '') {
  G.S.log.unshift({ day: G.S.day, text, kind }); if (G.S.log.length > 250) G.S.log.pop();
  bus.emit({ type: 'log', text, kind });
}
export const toast = (text: string, kind: '' | 'bad' | 'trophy' = '') => bus.emit({ type: 'toast', text, kind });
export const modal = (title: string, text: string, celebrate = false, reveal?: { chance: number; win: boolean; title: string; agency?: string }) => bus.emit({ type: 'modal', title, text, celebrate, reveal } as any);
export const changed = () => bus.emit({ type: 'changed' });

export const money = (v: number) => (v < 0 ? '-' : '') + '$' + Math.round(Math.abs(v)).toLocaleString('en-US');
export const moneyShort = (v: number) => {
  const a = Math.abs(v), s = v < 0 ? '-' : '';
  if (a >= 1e9) return s + '$' + (a / 1e9).toFixed(1) + 'B';
  if (a >= 1e6) return s + '$' + (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M';
  if (a >= 1e3) return s + '$' + Math.round(a / 1e3) + 'k';
  return s + '$' + Math.round(a);
};
export const valueLabel = (annual: number, months: number) => months < 12 ? money(annual * months / 12) + ' total' : moneyShort(annual) + '/yr';
// epoch: days since the first company was founded, for a founder on their second or third company (sim/legacy.ts). A multiple of 364 keeps weekdays aligned.
export function gameDate(day: number) { const d = new Date(GAME_START); d.setDate(d.getDate() + day - 1 + (((G as any).S?.epoch as number) || 0)); return d; }
const DL = new Map<string, string>();
export function dateLabel(day: number, opts?: Intl.DateTimeFormatOptions) {
  const k = day + ':' + (((G as any).S?.epoch as number) || 0) + (opts ? JSON.stringify(opts) : '');
  let v = DL.get(k);
  if (v === undefined) { if (DL.size > 4000) DL.clear(); v = gameDate(day).toLocaleDateString('en-US', opts || { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }); DL.set(k, v); }
  return v;
}
/** Floors to the minute, so it never shows 7:60. */
export function clockLabel(h: number) { const t = Math.floor(h * 60 + 1e-6), hh = Math.floor(t / 60), mm = t % 60; const h12 = ((hh + 11) % 12) + 1; return `${h12}:${String(mm).padStart(2, '0')} ${hh % 24 < 12 ? 'AM' : 'PM'}`; }
export function isWeekend(day: number) { const d = gameDate(day).getDay(); return d === 0 || d === 6; }
