// Sleep as its own system: energy comes back by the hour, sleep quality matters,
// and short nights pile up a sleep debt that caps tomorrow's energy until you pay it off.
import { G, log } from './ctx';
import { homePrestige } from './homes';

export const SLEEP = { needH: 7.5, fullH: 8, debtCap: 20, debtPerHourCap: 0.02, debtMaxCap: 0.3, earliestBed: 20, tiredFrac: 0.4, lateBed: 25, coffeeCutoff: 15 };

export interface SleepNight { hours: number; quality: number; effective: number; debt: number; day: number }
const st = () => G.S as any;

/** Why you can't go to bed yet, or '' if you can. */
export function sleepBlock(): string {
  const S = st();
  if (S.hour < SLEEP.earliestBed && S.energy > S.maxEnergy * SLEEP.tiredFrac)
    return `You are not tired yet. Lying in bed at ${Math.floor(S.hour) > 12 ? Math.floor(S.hour) - 12 : Math.floor(S.hour)} would just mean staring at the ceiling. Bed opens at 8 PM, or earlier once your energy drops below ${Math.round(SLEEP.tiredFrac * 100)}%.`;
  return '';
}

/** Work out last night's sleep and return the morning energy. */
export function nightSleep(bedHour: number, wakeHour: number, passedOut: boolean, bed: boolean, home: boolean, burn: number): { energy: number; night: SleepNight; notes: string[] } {
  const S = st(), notes: string[] = [];
  const hours = passedOut ? 5 : Math.max(0, Math.min(12, 24 + wakeHour - bedHour));
  let q = 1;
  if (!bed) { q -= 0.25; notes.push('no bed'); }
  if (bedHour >= SLEEP.lateBed) { q -= 0.12; notes.push('went to bed after 1 AM'); }
  if (S.coffeeDay === S.day - 1 && (S.lastCoffeeHour ?? 0) >= SLEEP.coffeeCutoff) { q -= 0.12; notes.push('late coffee'); }
  if (burn >= 40) { q -= burn >= 70 ? 0.15 : 0.08; notes.push('stress kept you up'); }
  if (home) q += 0.03 * homePrestige();
  if (passedOut) { q -= 0.3; notes.push('passed out at your desk'); }
  q = Math.max(0.35, Math.min(1.15, q));
  const effective = hours * q;
  let debt = S.sleepDebt || 0;
  debt += Math.max(0, SLEEP.needH - effective);
  if (effective >= SLEEP.needH) debt -= 0.75 + Math.min(3, effective - SLEEP.needH); // a full night pays some back; a long one pays more
  debt = Math.max(0, Math.min(SLEEP.debtCap, debt));
  S.sleepDebt = debt;
  const restore = Math.min(1, effective / SLEEP.fullH);
  const groggy = hours > 10 ? (hours - 10) * 0.04 : 0;
  const cap = 1 - Math.min(SLEEP.debtMaxCap, debt * SLEEP.debtPerHourCap);
  const energy = Math.round(S.maxEnergy * Math.max(0.15, Math.min(cap, restore) - groggy));
  const night = { hours, quality: q, effective, debt, day: S.day };
  S.lastSleep = night;
  return { energy, night, notes };
}

export function sleepSummary(): string {
  const S = st(), n: SleepNight | undefined = S.lastSleep, debt = S.sleepDebt || 0;
  if (!n) return '';
  const capPct = Math.round(Math.min(SLEEP.debtMaxCap, debt * SLEEP.debtPerHourCap) * 100);
  return `Last night ${n.hours.toFixed(1)} h at ${Math.round(n.quality * 100)}% quality. Sleep debt ${debt.toFixed(1)} h${capPct ? `, which caps your energy ${capPct}% below max until you catch up` : ''}.`;
}
export function logNight(night: SleepNight, notes: string[]) {
  if (night.effective < SLEEP.needH - 0.5) log(`Rough night: ${night.hours.toFixed(1)} hours${notes.length ? ` (${notes.join(', ')})` : ''}. Sleep debt is ${night.debt.toFixed(1)} hours.`, 'bad');
  else if (notes.length) log(`Slept ${night.hours.toFixed(1)} hours, but ${notes.join(', ')}.`);
}
