// GovCon Tycoon: your own daily schedule and the office's working hours.
// You pick when you wake up and when you go to bed (and whether bed is automatic).
// The company sets office hours: longer days mean more output but lower morale, shorter days the reverse.
import { G, log, changed } from './ctx';

export interface Sched { wake: number; bed: number; auto: boolean }
export interface Hours { start: number; end: number }
export function sched(): Sched { const S = G.S as any; return (S.sched ||= { wake: 7, bed: 23, auto: true }); }
export function officeHours(): Hours { const S = G.S as any; return (S.ohours ||= { start: 9, end: 17 }); }

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export function setSched(field: 'wake' | 'bed' | 'auto', delta: number) {
  const s = sched();
  if (field === 'auto') s.auto = !s.auto;
  else if (field === 'wake') s.wake = clamp(s.wake + delta, 4, 11);
  else s.bed = clamp(s.bed + delta, 20, 25.5);
  changed();
}
export function setOfficeHours(field: 'start' | 'end', delta: number) {
  const h = officeHours();
  if (field === 'start') h.start = clamp(h.start + delta, 6, Math.min(12, h.end - 4));
  else h.end = clamp(h.end + delta, Math.max(13, h.start + 4), 22);
  log(`Office hours are now ${fmtHour(h.start)} to ${fmtHour(h.end)}.`);
  changed();
}
export function fmtHour(h: number) {
  const hh = ((Math.floor(h) % 24) + 24) % 24, m = Math.round((h % 1) * 60), ap = hh < 12 ? 'AM' : 'PM', d = hh % 12 || 12;
  return `${d}${m ? ':' + String(m).padStart(2, '0') : ''} ${ap}`;
}
/** Hours you will sleep on your schedule (bed may be past midnight). */
export function plannedSleep() { const s = sched(); return 24 + s.wake - s.bed; }

/** Office day length changes output: each hour over or under 8 is about 4%, capped at 16%. */
export function hoursLen() { const h = officeHours(); return h.end - h.start; }
export function hoursOutputMult() { return 1 + clamp((hoursLen() - 8) * 0.04, -0.16, 0.16); }
export function hoursMorale(): [string, number][] {
  const L = hoursLen(), h = officeHours(), out: [string, number][] = [];
  if (L > 9) out.push([`Long office days (${L}h)`, -Math.round((L - 9) * 3)]);
  else if (L < 8) out.push([`Short office days (${L}h)`, Math.round((8 - L) * 1.5)]);
  if (h.start < 8) out.push(['Early start', -2]);
  else if (h.start >= 10) out.push(['Late, relaxed start', 1]);
  return out;
}
/** Is the office open at this hour (for who shows up in the office scene)? */
export function officeOpen(hour: number) { const h = officeHours(); return hour >= h.start - 0.5 && hour < h.end; }
