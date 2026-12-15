import { checkGoals } from './goals';
import { G, log, toast } from './ctx';
import type { GameState } from '../core/state';
import { clamp } from '../core/modifiers';
import { ttm } from './derived';

export const ACHIEVEMENTS: { id: string; name: string; how: string; test: (s: GameState) => boolean }[] = [
  { id: 'sam',      name: 'Open for business', how: 'Register your company in SAM', test: s => s.registered },
  { id: 'firstbid', name: 'First bid',         how: 'Submit your first proposal', test: s => s.stats.bids >= 1 },
  { id: 'firstwin', name: 'Ink on paper',      how: 'Win your first contract', test: s => s.stats.wins >= 1 },
  { id: 'gymrat',   name: 'Gym rat',           how: 'Work out 10 times', test: s => s.stats.workouts >= 10 },
  { id: 'payroll',  name: 'Payroll',           how: 'Make your first hire', test: s => s.employees.length >= 1 },
  { id: 'office',   name: 'Corner office',     how: 'Lease a real office', test: s => ['suite', 'floor', 'hq'].includes(s.office) },
  { id: 'six',      name: 'Six figures',       how: 'Reach $100k trailing revenue', test: () => ttm() >= 100000 },
  { id: 'exc',      name: 'Exceptional',       how: 'Earn an Exceptional CPARS', test: s => s.stats.exceptional >= 1 },
  { id: 'seven',    name: 'Seven figures',     how: 'Reach $1M trailing revenue', test: () => ttm() >= 1000000 },
  { id: 'deal',     name: 'Deal maker',        how: 'Acquire a company', test: s => s.stats.acquisitions >= 1 },
  { id: 'hundred',  name: 'Hundred club',      how: 'Reach 100 employees', test: s => s.employees.length >= 100 },
];
export function checkAchievements() {
  checkGoals();
  const S = G.S;
  for (const a of ACHIEVEMENTS) if (!S.achievements[a.id] && a.test(S)) {
    S.achievements[a.id] = S.day; S.rep = clamp(S.rep + 1, 0, 100);
    log(`Achievement unlocked: ${a.name}.`, 'big'); toast(`Achievement: ${a.name}`, 'trophy');
  }
}
