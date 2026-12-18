// Quick skill games that sit in front of everyday capture, BD and HR work. The UI plays a 15-second game and
// hands the score back as a multiplier (0.7 to 1.5) that the next matching action uses once. Without the UI
// (harness, autopilot) every action runs at 1.
import { G, log, changed, isWeekend, gameDate } from './ctx';
import { staffChanged } from './derived';
import type { SkillId } from '../config/content';
import { gainXP } from './actions';
import { careerAct } from './career';
import { markFun } from './achievements';

/** Which game goes with which action. */
export const QG_FOR: Record<string, string> = { scan: 'radar', research: 'intel', visit: 'badge', meet: 'room', network: 'names', mixer: 'names', lunch: 'pause', partner: 'pause', review: 'redpen', rebut: 'redpen', interview: 'steady', deliver: 'triage', books: 'ledger', linkedin: 'replies', talk: 'steady', rfi: 'redpen', solution: 'matrix', compIntel: 'intel', industryDay: 'notes', course: 'pairs', teamUp: 'steady', qa: 'redpen', teaming: 'steady' };
export function setQG(action: string, mult: number) { (G.S as any).qgm = { a: action, m: mult }; }
/** The multiplier for this action, used once. */
export function qgMult(action: string): number {
  const S = G.S as any, q = S.qgm; if (!q || q.a !== action) return 1;
  S.qgm = undefined; return q.m;
}
export const qgBonusText = (m: number) => m >= 1.3 ? 'a great run' : m >= 1.05 ? 'a good run' : m >= 0.9 ? 'an ok run' : 'a rough run';
/** New hire onboarding: the badge-rush score sets their first-month morale and a ramp-up boost. */
export function onboardResult(eid: string, mult: number) {
  const S = G.S as any, e = S.employees.find((x: any) => x.id === eid); if (!e) return;
  e.morale = Math.max(0, Math.min(100, e.morale + Math.round((mult - 1) * 16)));
  if (mult >= 1) { e.pu = S.day + Math.round(10 + (mult - 1) * 60); staffChanged(); }
  e.onb = Math.round(mult * 100) / 100;
  log(mult >= 1.3 ? `${e.name} had a flawless first day: laptop, badge and training all ready. Morale up, and they ramp faster.` : mult >= 1 ? `${e.name}'s onboarding went smoothly.` : `${e.name}'s first day was a scramble: no laptop until noon. Morale dips a little.`, mult >= 1 ? 'good' : '');
  changed();
}

/** First play of each quick game per day earns a small XP warmup bonus. Returns the XP given (0 if already played today). */
const QG_SKILL: Record<string, SkillId> = { radar: 'bd', intel: 'bd', room: 'bd', onboard: 'lead', redpen: 'prop', steady: 'lead', triage: 'tech', ledger: 'fin', badge: 'bd', matrix: 'prop', names: 'bd', replies: 'bd', pause: 'bd', notes: 'bd', pairs: 'lead' };
export function qgDaily(gid: string, mult: number): number {
  if (mult >= 1.15) { careerAct('qgSharp'); (G.S as any).qgSharpN = ((G.S as any).qgSharpN || 0) + 1; }
  if (mult >= 1.35) markFun('qf:' + gid); else markFun('qp', 0);
  const S = G.S as any, d = (S.qgDay ||= {}); if (d[gid] === S.day || mult < 0.95) return 0;
  d[gid] = S.day; let xp = (mult >= 1.35 ? 12 : mult >= 1.15 ? 8 : 5) * (gid === qgFeatured() ? 2 : 1);
  // daily warmup streak: the first warmup of each day keeps it alive, up to +7 XP a game at 7 days
  const st = (S.qgDayStreak ||= { last: -9, n: 0 }); if (st.last !== S.day) { st.n = keptUp(st.last, S.day) ? st.n + 1 : 1; st.last = S.day; S.qgDayBest = Math.max(S.qgDayBest || 0, st.n); if (st.n === 7) markFun('habit', 0); }
  xp += Math.min(7, st.n - 1);
  // variety: warming up on 3 and then 5 different games in one day pays a bonus, so the grind is not one game on repeat
  const kinds = qgVariety(); if (kinds === 3) xp += 15; else if (kinds === 5) { xp += 30; markFun('variety'); }
  gainXP(QG_SKILL[gid] || 'bd', xp); return xp;
}
/** Today's featured quick game earns double warmup XP. Rotates daily. */
export const QG_IDS = Object.keys(QG_SKILL).filter(k => k !== 'onboard'); // onboarding only plays when someone is hired
/** The streak survives weekends: only skipped weekdays break it. */
function keptUp(last: number, day: number) { if (last < 0 || last >= day) return false; for (let d = last + 1; d < day; d++) if (!isWeekend(d)) return false; return true; }
/** Different quick games warmed up today. */
export const qgVariety = () => { const S = G.S as any, d = S.qgDay || {}; return Object.keys(d).filter(k => d[k] === S.day).length; };
/** Consecutive days with at least one warmup. */
export const qgDayStreak = () => { const st = (G.S as any).qgDayStreak, day = (G.S as any).day; return st && (st.last === day || keptUp(st.last, day)) ? st.n : 0; };
export const qgFeatured = () => QG_IDS[((G.S as any).day * 7 + 3) % QG_IDS.length];

/** Office records: each quick game has a record held by someone on staff. Beat it for a small team cheer;
 *  a record you hold for a week may get taken back by a staffer, so there is always a number to chase. */
export interface QgRec { who: string; v: number; day: number; }
export function qgRecord(gid: string): QgRec | null {
  const S = G.S as any, staff = (S.employees || []).filter((e: any) => !e.founder && !e.cofounder);
  if (!staff.length) return null;
  const recs = S.qgRec || (S.qgRec = {}); let r: QgRec = recs[gid];
  const name = () => staff[Math.floor(G.rng.next() * staff.length)].name.split(' ')[0];
  if (!r) r = recs[gid] = { who: name(), v: 0.78 + G.rng.next() * 0.2, day: S.day };
  // a perfect run scores 100%, so a staffer's record stays at or below 98%: always beatable (older saves had up to 120%)
  else if (r.who !== 'You' && r.v > 0.98) r.v = 0.98;
  else if (r.who === 'You' && S.day - r.day >= 7 && r.v < 0.97 && G.rng.next() < 0.35) {
    r = recs[gid] = { who: name(), v: Math.min(0.98, r.v + 0.01 + G.rng.next() * 0.03), day: S.day };
    log(`${r.who} took back the office record in a quick game. It's ${Math.round(r.v * 100)}% now.`);
  }
  return r;
}
/** Returns the old holder's name when the run set a new office record. */
/** Fridays are showdown day: beating a staffer's office record lifts team morale +2 instead of +1. */
export const qgFriday = () => gameDate((G.S as any).day).getDay() === 5;
export function qgBeatRecord(gid: string, score: number): string | null {
  const S = G.S as any, r = (S.qgRec || {})[gid] as QgRec | undefined;
  if (!r || score <= r.v) return null;
  const old = r.who; S.qgRec[gid] = { who: 'You', v: score, day: S.day };
  if (old !== 'You') {
    const bump = qgFriday() ? 2 : 1; // Friday showdown: record breaks rally the office twice as much
    for (const e of S.employees || []) if (!e.founder) e.morale = Math.min(100, (e.morale || 50) + bump);
    S.qgRecs = (S.qgRecs || 0) + 1; markFun('qrec'); changed();
  }
  return old;
}

/** Mastery: after 10 good runs of a game, its intro offers auto-play at the average of your last 10 runs (capped at 1.3x),
 *  so the gate fades as you get good at it. Practice runs do not count. */
export function qgLogRun(gid: string, m0: number, name = 'a quick game') {
  const S = G.S as any, h = (S.qgHist ||= {}), a: number[] = (h[gid] ||= []);
  a.push(Math.round(m0 * 100) / 100); if (a.length > 10) a.shift();
  if (m0 >= 0.95) { const g = (S.qgGood ||= {}); g[gid] = (g[gid] || 0) + 1; if (g[gid] === 10) log(`You have mastered ${name}: from now on its intro offers auto-play at your recent average.`, 'good'); }
}
export function qgMastery(gid: string): number | null {
  const S = G.S as any, g = (S.qgGood || {})[gid] || 0, a: number[] = (S.qgHist || {})[gid] || [];
  if (g < 10 || !a.length) return null;
  return Math.min(1.3, Math.round(a.reduce((x, y) => x + y, 0) / a.length * 100) / 100);
}
