// GovCon Tycoon: people grow on the job. Each month, everyone doing real work earns development points
// (the same e.cp pool that coaching one-on-ones fill, meetings.ts). Ten points is one skill step, at most one
// step every 60 days. What helps: billable contract work, a more senior teammate on the same contract or
// workstream (a mentor), the career paths program (engagement.ts), the learning library app, and being early
// in your career. People near the top of the scale learn slowly. Called from time.ts after monthClose().
import { G, log } from './ctx';
import { staffChanged } from './derived';
import { appBoost } from './apps';
import { life } from './lifecycle';
import type { Person } from '../core/state';

const RANK: Record<string, number> = { intern: 0, junior: 1, mid: 2, senior: 3, manager: 4, director: 5, vp: 6, svp: 7, c: 8 };
const rank = (e: Person) => RANK[e.level] ?? 2;
const r1 = (v: number) => Math.round(v * 10) / 10;

export interface Growth { pts: number; parts: [string, number][] }
/** This month's development points for one person and where they come from. */
export function growthOf(e: Person, byTeam?: Map<string, Person[]>): Growth {
  const x = e as any, parts: [string, number][] = [];
  if (x.pre || e.assign === 'bench' || (x.plv && x.plv >= G.S.day)) return { pts: 0, parts };
  const onC = e.assign.startsWith('c:');
  parts.push([onC ? 'Contract work' : 'Day-to-day work', onC ? 0.7 : 0.45]);
  const team = byTeam?.get(e.assign) || G.S.employees.filter(o => o.assign === e.assign);
  const mentor = team.find(o => o !== e && o.fn === e.fn && (rank(o) > rank(e) || o.skill >= e.skill + 2));
  if (mentor) parts.push([`Learning from ${mentor.name.split(' ')[0]}`, 0.6]);
  else if (team.some(o => o !== e && o.skill >= e.skill + 2)) parts.push(['Stronger teammates', 0.3]);
  const P = life().prog; if (P.career) parts.push(['Career paths program', 0.5]);
  const lib = appBoost('train.speed'); if (lib > 0) parts.push(['Learning library', r1(lib * 2)]);
  if (x.cp != null && x.cpUp != null && G.S.day - x.cpUp < 30) parts.push(['Still settling into the last step', -0.3]);
  let pts = parts.reduce((a, p) => a + p[1], 0);
  const stage = e.level === 'intern' ? 1.6 : e.level === 'junior' ? 1.35 : e.skill >= 8 ? 0.35 : e.skill >= 6 ? 0.7 : 1;
  if (stage !== 1) { parts.push([stage > 1 ? 'Early career, learning fast' : 'Near the top, learning slowly', r1(pts * (stage - 1))]); pts *= stage; }
  if (e.morale < 35) { parts.push(['Checked out (low morale)', r1(-pts * 0.5)]); pts *= 0.5; }
  return { pts: Math.max(0, r1(pts)), parts };
}
/** Months to the next skill step at this pace, or null. */
export function monthsToStep(e: Person) { const g = growthOf(e), cp = (e as any).cp || 0; return e.skill >= 10 || g.pts <= 0 ? null : Math.max(1, Math.ceil((10 - cp) / g.pts)); }

export function monthlyGrowth() {
  const S = G.S, ups: string[] = [], byTeam = new Map<string, Person[]>();
  for (const e of S.employees) { let a = byTeam.get(e.assign); if (!a) byTeam.set(e.assign, a = []); a.push(e); }
  for (const e of S.employees) {
    const x = e as any; if (e.skill >= 10) continue;
    const g = growthOf(e, byTeam); if (!g.pts) continue;
    x.cp = r1((x.cp || 0) + g.pts);
    if (x.cp >= 10 && S.day - (x.cpUp ?? -999) >= 60) { x.cp = r1(x.cp - 10); e.skill++; x.cpUp = S.day; e.morale = Math.min(100, e.morale + 3); ups.push(`${e.name} (${e.skill})`); }
  }
  if (ups.length) { staffChanged(); log(`Grown on the job this month: ${ups.slice(0, 5).join(', ')}${ups.length > 5 ? ` and ${ups.length - 5} more` : ''}. Skill goes up one step; they are proud of it.`, 'good'); }
}
