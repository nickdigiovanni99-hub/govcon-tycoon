import { checkGoals } from './goals';
import { checkStory } from './story';
import { G, log, toast } from './ctx';
import type { GameState } from '../core/state';
import { clamp } from '../core/modifiers';
import { ttm } from './derived';

export const ACHIEVEMENTS: { id: string; name: string; how: string; test: (s: GameState) => boolean; prog?: (s: GameState) => [number, number]; fmt?: (n: number) => string }[] = [
  { id: 'sam',      name: 'Open for business', how: 'Register your company in SAM', test: s => s.registered },
  { id: 'firstbid', name: 'First bid',         how: 'Submit your first proposal', test: s => s.stats.bids >= 1 },
  { id: 'firstwin', name: 'Ink on paper',      how: 'Win your first contract', test: s => s.stats.wins >= 1 },
  { id: 'gymrat',   name: 'Gym rat',           how: 'Work out 10 times', test: s => s.stats.workouts >= 10 , prog: s => [s.stats.workouts || 0, 10] },
  { id: 'payroll',  name: 'Payroll',           how: 'Make your first hire', test: s => s.employees.some((e: any) => !e.cof) },
  { id: 'office',   name: 'Corner office',     how: 'Lease a real office', test: s => ['suite', 'floor', 'hq', 'penthouse'].includes(s.office) },
  { id: 'penthouse', name: 'Top floor', how: 'Buy the penthouse headquarters', test: s => s.office === 'penthouse' },
  { id: 'six',      name: 'Six figures',       how: 'Reach $100k trailing revenue', test: () => ttm() >= 100000 },
  { id: 'exc',      name: 'Exceptional',       how: 'Earn an Exceptional CPARS', test: s => s.stats.exceptional >= 1 },
  { id: 'seven',    name: 'Seven figures',     how: 'Reach $1M trailing revenue', test: () => ttm() >= 1000000 },
  { id: 'deal',     name: 'Deal maker',        how: 'Acquire a company', test: s => s.stats.acquisitions >= 1 },
  { id: 'hundred',  name: 'Hundred club',      how: 'Reach 100 employees', test: s => s.employees.length >= 100 },
  { id: 'eight',    name: 'Eight figures',     how: 'Reach $10M trailing revenue', test: () => ttm() >= 1e7, prog: () => [Math.round(ttm() / 1e5) / 10, 10], fmt: n => `$${n}M` },
  { id: 'nine',     name: 'Nine figures',      how: 'Reach $100M trailing revenue', test: () => ttm() >= 1e8, prog: () => [Math.round(ttm() / 1e6), 100], fmt: n => `$${n}M` },
  { id: 'billion',  name: 'Billion-dollar shop', how: 'Reach $1B trailing revenue', test: () => ttm() >= 1e9, prog: () => [Math.round(ttm() / 1e6), 1000], fmt: n => n >= 1000 ? `$${n / 1000}B` : `$${n}M` },
  { id: 'quarter',  name: 'Quarter century',   how: 'Reach 25 employees', test: s => s.employees.length >= 25, prog: s => [s.employees.length, 25] },
  { id: 'fivehundred', name: 'Mid-tier',       how: 'Reach 500 employees', test: s => s.employees.length >= 500, prog: s => [s.employees.length, 500] },
  { id: 'thousand', name: 'Thousand strong',   how: 'Reach 1,000 employees', test: s => s.employees.length >= 1000, prog: s => [s.employees.length, 1000] },
  { id: 'wins10',   name: 'On a roll',         how: 'Win 10 contracts', test: s => s.stats.wins >= 10, prog: s => [s.stats.wins, 10] },
  { id: 'wins50',   name: 'Capture machine',   how: 'Win 50 contracts', test: s => s.stats.wins >= 50, prog: s => [s.stats.wins, 50] },
  { id: 'wins100',  name: 'Centurion',         how: 'Win 100 contracts', test: s => s.stats.wins >= 100, prog: s => [s.stats.wins, 100] },
  { id: 'bids100',  name: 'Proposal factory',  how: 'Submit 100 proposals', test: s => s.stats.bids >= 100, prog: s => [s.stats.bids, 100] },
  { id: 'exc5',     name: 'Gold standard',     how: 'Earn five Exceptional CPARS', test: s => s.stats.exceptional >= 5, prog: s => [s.stats.exceptional, 5] },
  { id: 'grown',    name: 'Homegrown',         how: 'Have someone grow three skill steps on the job', test: s => s.employees.some(e => ((e as any).grew || 0) >= 3) },
  { id: 'mentors',  name: 'Teaching hospital', how: 'Run five mentoring pairs at once', test: s => s.employees.filter(e => (e as any).mentor).length >= 5 },
  { id: 'promos',   name: 'Talent factory',    how: 'Promote 10 people', test: s => ((s as any).promos || 0) >= 10 },
  { id: 'eotm',     name: 'Wall of fame',      how: 'Name six employees of the month', test: s => ((s as any).eotmN || 0) >= 6 },
  // the silly ones
  { id: 'dull',     name: 'Never a dull day',  how: 'Handle 10 office moments', test: s => Object.keys(fun(s)).filter(k => k.startsWith('q:')).reduce((a, k) => a + fun(s)[k], 0) >= 10 },
  { id: 'hook',     name: 'The Golden Hook',   how: 'Hand out the phishing trophy', test: s => !!fun(s)['c:phish:1'] },
  { id: 'fridge',   name: 'Registered vendor', how: 'Give the fridge creature a CAGE code', test: s => !!fun(s)['c:fridge:1'] },
  { id: 'biscuit',  name: 'Good boy, General', how: 'Welcome a dog to the office', test: s => !!fun(s)['c:dog:0'] },
  { id: 'closet',   name: 'Strategic retreat', how: 'Hide from a contracting officer', test: s => !!fun(s)['c:covisit:2'] },
  { id: 'perdiem',  name: 'Per diem royalty',  how: 'Take the suite', test: s => !!fun(s)['c:hotel:0'] },
  { id: 'gong',     name: 'Bang the gong',     how: 'Celebrate a win with a gong', test: s => !!fun(s)['c:winparty:1'] },
  { id: 'dad',      name: 'Leadership by pun', how: 'Land 10 dad jokes', test: s => (fun(s).dadHits || 0) >= 10 },
  { id: 'pr',       name: 'New PR',            how: 'Hit the bonus rep in the power lift', test: s => !!fun(s).pr },
  { id: 'ace',      name: 'Ace',               how: 'Make a hole in one', test: s => !!fun(s).ace },
  { id: 'flawless', name: 'Flawless',          how: 'Score Flawless in any quick game', test: s => Object.keys(fun(s)).some(k => k.startsWith('qf:')) },
  { id: 'onfire',   name: 'On fire',           how: 'Reach a hot streak of 5 in the quick games', test: s => ((s as any).qgStreakBest || 0) >= 5 },
  { id: 'records',  name: 'Office champ',      how: 'Break 5 office records in the quick games', test: s => (fun(s).qrec || 0) >= 5 , prog: s => [fun(s).qrec || 0, 5] },
  { id: 'incident', name: 'Incident commander', how: 'Run 3 system outages yourself, textbook style', test: s => (fun(s).outage || 0) >= 3 },
  { id: 'protege',  name: 'Protege',           how: 'Sign an SBA mentor-protege agreement', test: s => !!(s as any).mpp },
  { id: 'kudos',    name: 'Star maker',        how: 'Win the agency team award for one of your people', test: s => (fun(s).kudos || 0) >= 1 },
  { id: 'seasons',  name: 'All four seasons',  how: 'Handle a seasonal office moment in spring, summer, fall and winter', test: s => [['q:march', 'q:spring'], ['q:july4'], ['q:halloween', 'q:thanksgiving'], ['q:holidayparty', 'q:whiteelephant', 'q:snowday', 'q:resolutions', 'q:valentine']].every(g => g.some(k => fun(s)[k])) },
  { id: 'road',     name: 'Road warrior',      how: 'Handle six different moments while traveling', test: s => ['q:flight', 'q:hotel', 'q:rental', 'q:tsa', 'q:seatmate', 'q:hotelbar'].filter(k => fun(s)[k]).length >= 6 , prog: s => [['q:flight', 'q:hotel', 'q:rental', 'q:tsa', 'q:seatmate', 'q:hotelbar'].filter(k => fun(s)[k]).length, 6] },
  { id: 'officelore', name: 'Office lore',     how: 'Handle twenty different office moments', test: s => Object.keys(fun(s)).filter(k => k.startsWith('q:')).length >= 20 , prog: s => [Object.keys(fun(s)).filter(k => k.startsWith('q:')).length, 20] },
  { id: 'lorebook', name: 'Keeper of lore',    how: 'Handle fifty different office moments', test: s => Object.keys(fun(s)).filter(k => k.startsWith('q:')).length >= 50, prog: s => [Object.keys(fun(s)).filter(k => k.startsWith('q:')).length, 50] },
  { id: 'habit',    name: 'Creature of habit', how: 'Warm up in the quick games 7 days in a row', test: s => ((s as any).qgDayBest || 0) >= 7 , prog: s => [(s as any).qgDayBest || 0, 7] },
  { id: 'variety',  name: 'Jack of all trades', how: 'Warm up on 5 different quick games in one day', test: s => !!fun(s).variety },
  { id: 'socialite', name: 'Social butterfly',  how: 'Score Flawless in Name game, Reply fast and Wait for it', test: s => ['names', 'replies', 'pause'].every(g => fun(s)['qf:' + g] != null) },
  { id: 'arcade',   name: 'Arcade legend',     how: 'Score Flawless in all fifteen quick games', test: s => Object.keys(fun(s)).filter(k => k.startsWith('qf:')).length >= 15 , prog: s => [Object.keys(fun(s)).filter(k => k.startsWith('qf:')).length, 15] },
  { id: 'ovation',  name: 'Standing ovation',  how: 'Reach a ×4 multiplier in an orals pitch', test: s => !!fun(s).x4 },
];
export const fun = (s: any): Record<string, number> => (s.fun ||= {});
export function markFun(k: string, n = 1) { const f = fun(G.S); f[k] = (f[k] || 0) + n; checkAchievements(); }
export function checkAchievements() {
  checkGoals(); checkStory();
  const S = G.S;
  for (const a of ACHIEVEMENTS) if (!S.achievements[a.id] && a.test(S)) {
    S.achievements[a.id] = S.day; S.rep = clamp(S.rep + 1, 0, 100);
    log(`Achievement unlocked: ${a.name}.`, 'big'); toast(`Achievement: ${a.name}`, 'trophy');
  }
}
