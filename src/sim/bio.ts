// Who each person is outside their title: a short bio and one career aspiration.
// Everything is derived from the person's id, so it costs no save space and no rng draws.
import { G } from './ctx';
import type { Person } from '../core/state';
import { hasCap } from './capabilities';
import { hasAmenity } from './amenities';

const TOWNS = ['Norfolk', 'Dayton', 'San Antonio', 'Huntsville', 'Colorado Springs', 'Baltimore', 'Fayetteville', 'Tampa', 'Omaha', 'Pittsburgh', 'Sacramento', 'Richmond', 'Albuquerque', 'Columbus', 'Raleigh', 'Spokane', 'Tucson', 'Boise', 'Charleston', 'Annapolis'];
const PAST = ['spent six years in the Army', 'came over from a big prime', 'did four years in the Navy', 'started at a Big Four consultancy', 'worked at a state agency', 'came out of a startup that folded', 'was a federal employee for a decade', 'taught high school before switching careers', 'spent years at a small 8(a) firm', 'did a tour in the Air Force', 'worked help desk through college', 'came from a nonprofit'];
const HOBBY = ['coaches youth soccer', 'restores old motorcycles', 'runs marathons badly but happily', 'brews beer in the garage', 'plays bass in a cover band', 'never misses a Caps game', 'grows tomatoes competitively', 'is learning Japanese', 'volunteers at the food bank', 'builds model trains', 'does Saturday trivia', 'is a serious birder'];

export const ASPIRATIONS: Record<string, { name: string; met: (e: Person) => boolean; why: string }> = {
  lead: { name: 'lead a team', why: 'wants people reporting to them', met: e => ['manager', 'director', 'vp', 'svp', 'c'].includes(e.level) || ((e as any).mtees || 0) > 0 },
  vp: { name: 'make VP', why: 'wants a VP title someday', met: e => ['vp', 'svp', 'c'].includes(e.level) },
  expert: { name: 'be the expert', why: 'wants to be the best in the building at their craft', met: e => e.skill >= 8 },
  cleared: { name: 'get cleared', why: 'wants a security clearance', met: e => !!e.clearance && e.clearance !== 'none' },
  mission: { name: 'work the mission', why: 'wants to be on a real contract, not overhead', met: e => !!e.assign && e.assign.startsWith('c:') && G.S.contracts.some(c => 'c:' + c.id === e.assign) },
  grow: { name: 'keep learning', why: 'wants training and a clear career path', met: e => !!((e as any).mentor) || hasCap('career') || hasAmenity('train') },
};
const ASP_KEYS = Object.keys(ASPIRATIONS);

function h(id: string, salt: number) { let x = salt * 2654435761 | 0; for (let i = 0; i < id.length; i++) x = Math.imul(x ^ id.charCodeAt(i), 16777619); return (x >>> 0); }
export function aspirationOf(e: Person) { return ASP_KEYS[h(e.id, 7) % ASP_KEYS.length]; }
export function bioOf(e: Person) {
  const first = e.name.split(' ')[0];
  return `${first} grew up in ${TOWNS[h(e.id, 1) % TOWNS.length]}, ${PAST[h(e.id, 2) % PAST.length]}, and ${HOBBY[h(e.id, 3) % HOBBY.length]}. ${first} ${ASPIRATIONS[aspirationOf(e)].why}.`;
}
/** Morale from their aspiration: a small lift when it is met, a small sag once they have waited a year for it. */
export function aspirationMorale(e: Person): [string, number] | null {
  const a = ASPIRATIONS[aspirationOf(e)]; if (!a) return null;
  if (a.met(e)) return [`Living their aspiration: ${a.name}`, 3];
  const tenure = G.S.day - (e.hiredDay ?? G.S.day);
  return tenure >= 360 ? [`Still waiting to ${a.name}`, -2] : null;
}
