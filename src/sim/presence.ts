// Who is working right now. Everyone's day fits inside the company's office hours (9 to 5 unless you
// change them). Remote people in other time zones keep their own local 9 to 5 by default, so a Pacific
// engineer is online noon to 8 PM Eastern; turn that off and everyone keeps Eastern hours (they like it less).
import { G, log, changed, gameDate } from './ctx';
import { officeHours } from './schedule';
import { meetings, attendees } from './meetings';
import { MEETING } from '../config/meetings';
import type { Person } from '../core/state';

export type Presence = 'online' | 'meeting' | 'away' | 'offline' | 'leave';
export const PRESENCE_TEXT: Record<Presence, string> = { online: 'Online', meeting: 'In a meeting', away: 'Away', offline: 'Offline', leave: 'On leave' };
export const TZ = [{ id: 'ET', name: 'Eastern', d: 0 }, { id: 'CT', name: 'Central', d: 1 }, { id: 'MT', name: 'Mountain', d: 2 }, { id: 'PT', name: 'Pacific', d: 3 }];

function hashOf(s: string) { let k = 7; for (let i = 0; i < s.length; i++) k = (k * 31 + s.charCodeAt(i)) % 100003; return k; }
const h01 = (n: number) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };

/** Their home time zone. Office and hybrid staff live near the office; about a third of remote staff live west. */
export function tzOf(e: Person) {
  if (e.mode !== 'remote') return TZ[0];
  const r = h01(hashOf(e.id) * 0.731);
  return r < 0.66 ? TZ[0] : r < 0.78 ? TZ[1] : r < 0.86 ? TZ[2] : TZ[3];
}
/** Remote staff keep their own local hours (default on). */
export const tzFlex = () => (G.S as any).tzFlex !== false;
export function setTzFlex(on: boolean) {
  (G.S as any).tzFlex = on;
  log(on ? 'Remote staff now work their own local hours. West coast people stay online into your evening.' : 'Everyone now works Eastern office hours, wherever they live.');
  changed();
}
/** Morale: West coast staff starting at 6 AM their time do not love it. */
export function tzMorale(e: Person): number { return !tzFlex() && tzOf(e).d >= 2 ? -4 : 0; }

/** Today's working window in Eastern time (the game clock), with a little personal give either side. */
export function workWindow(e: Person, day = G.S.day): { start: number; end: number } {
  const oh = officeHours(), k = hashOf(e.id), sh = tzFlex() ? tzOf(e).d : 0;
  const start = oh.start + sh - 0.5 + h01(k + day * 0.37) * 1.0, end = oh.end + sh - 0.25 + h01(k * 1.7 + day * 0.11) * 1.25;
  return { start, end: Math.min(23.5, end) };
}
const weekend = () => { const d = gameDate(G.S.day).getDay(); return d === 0 || d === 6; };
/** Working hours right now (not on leave, not before their start date, inside their window, a weekday). */
export function onClock(e: Person): boolean {
  const x = e as any, S = G.S; if (x.pre || x.leaveUntil > S.day || weekend()) return false;
  const w = workWindow(e); return S.hour >= w.start && S.hour < w.end;
}

let mc: { k: string; ids: Set<string> } | null = null;
/** People in a meeting on your calendar right now. */
function inMeeting(): Set<string> {
  const S = G.S, k = S.day + '|' + Math.floor(S.hour * 4) + '|' + meetings().length; if (mc && mc.k === k) return mc.ids;
  const ids = new Set<string>();
  for (const m of meetings()) {
    const def = (MEETING as any)[m.t]; if (m.d !== S.day || !def || !(m.st === 'acc' || m.st === 'done' || m.st === 'staff') || S.hour < m.h || S.hour >= m.h + def.h) continue;
    try { for (const e of attendees(m)) ids.add(e.id); } catch { /* a meeting with nobody left */ }
  }
  return (mc = { k, ids }).ids;
}

export function presenceOf(e: Person): Presence {
  const x = e as any, S = G.S;
  if (x.leaveUntil > S.day) return 'leave';
  if (!onClock(e)) return 'offline';
  if (inMeeting().has(e.id)) return 'meeting';
  // lunch: most people step away for 45 minutes around noon their time
  const sh = tzFlex() ? tzOf(e).d : 0, l = 12 + sh + h01(hashOf(e.id) * 0.13) * 1.0;
  if (S.hour >= l && S.hour < l + 0.75) return 'away';
  return 'online';
}
/** Office and hybrid staff who should be at their desks right now (hybrid comes in Tuesday to Thursday). */
export function atDeskNow(e: Person): boolean {
  if (e.mode === 'remote') return false;
  const day = gameDate(G.S.day).getDay();
  if (e.mode === 'hybrid' && ![2, 3, 4].includes(day)) return false;
  return onClock(e);
}
