import { comfortRelief } from './rooms';
import { away } from './travel';
// Founder wellbeing: burnout builds when you work long days, stay up late, skip lunch, skip the gym or
// never do anything for yourself, and eases when you rest. High burnout shrinks your energy and makes
// every task cost more, which is why hiring people and building a corporate team matters.
import { G, log, toast, gameDate } from './ctx';
import { BALANCE as B } from '../config/balance';

const REC = new Set(['coffee', 'eat', 'lunch', 'workout', 'clubWorkout', 'minigame', 'talk', 'mixer', 'unwind', 'nap', 'cook', 'socialize', 'teamSocial', 'stretch', 'life', 'lifeStep', 'drinks']);
type Day = { work: number; rec: boolean; lunch: boolean };
function W() { const S = G.S as any; S.wb ||= { burn: 0, day: { work: 0, rec: false, lunch: false } as Day, hist: [] as number[] }; return S.wb; }
export const burnout = () => Math.round(W().burn);
/** Energy costs grow with burnout: +1% per point above 20. */
export const burnoutCostMult = () => 1 + Math.max(0, W().burn - 20) / 100;
/** Called after every task you do yourself. */
export function recordTask(name: string, hours: number, arg?: string) {
  const w = W(), S = G.S, d: Day = w.day;
  const partnerFun = name === 'partner' && /golf|casino|yacht|charter|dinner|lunch/.test(String(arg || ''));
  if (REC.has(name) || partnerFun) d.rec = true; else d.work += hours;
  if ((name === 'eat' || name === 'cook' || name === 'lunch' || ((name === 'partner' || name === 'socialize') && /lunch/.test(String(arg || '')))) && S.hour >= 11 && S.hour <= 15.5) d.lunch = true;
}
/** Close the day at bedtime. Returns the energy penalty for tomorrow. */
export function closeWellbeingDay(hour: number, passedOut: boolean) {
  const w = W(), S = G.S as any, d: Day = w.day, dow = gameDate(S.day).getDay();
  const weekend = dow === 0 || dow === 6;
  let delta = 0; const why: string[] = [];
  if (passedOut) { delta += 12; why.push('passed out at your desk'); } else if (hour > B.time.lateHour) { delta += 6; why.push('up late'); } else if (hour <= 22.5) delta -= 3;
  if (d.work > 9) { delta += (d.work - 9) * 1.5; why.push(`${d.work.toFixed(1)} hours of work`); }
  if (!d.rec) { delta += 3; why.push('nothing for yourself'); } else delta -= 3;
  if (!d.lunch && !weekend) { delta += 2; why.push('no lunch break'); } else if (d.lunch) delta -= 1;
  if (!away()) delta -= comfortRelief();
  if (S.lastWorkout === S.day) delta -= 4; else if (S.day - (S.lastWorkout ?? -99) >= 2) { delta += 2; why.push('no gym'); }
  if (weekend && d.work < 3) delta -= 6;
  const before = w.burn; w.burn = Math.max(0, Math.min(100, w.burn + delta));
  w.hist = [...(w.hist || []), Math.round(w.burn)].slice(-30);
  w.day = { work: 0, rec: false, lunch: false };
  if (w.burn >= 60 && before < 60) toast('You are running on fumes. Rest, eat, hit the gym, or hand work to your team.', 'bad');
  if (w.burn >= 85) log(`Burnout ${Math.round(w.burn)}: you wake up exhausted${why.length ? ` (${why.join(', ')})` : ''}.`, 'bad');
  // tomorrow's energy: burnout eats into the morning refill
  return Math.round(S.maxEnergy * Math.min(0.5, w.burn / 200));
}
export function wellbeingNotes() { const d: Day = W().day; return d; }
