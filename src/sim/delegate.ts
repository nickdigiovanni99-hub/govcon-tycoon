import { hasPerk } from './perks';
// Send someone in your place: capture managers, PMs and senior leaders can take meetings, lunches,
// office visits and teaming calls. It costs them a day and the company the travel, and saves your energy.
import { G, log, toast, changed, money } from './ctx';
import { BALANCE as B } from '../config/balance';
import { post } from '../core/ledger';
import { buyer, rel, addRel, genOpp } from './opps';
import { titleOf, levelOf } from './derived';
import { badgeFor, hasInvite } from './actions';
import { partnerOuting } from './partners';
import { cityOf } from '../config/cities';
import type { Person } from '../core/state';

const SENIOR = ['manager', 'director', 'vp', 'svp', 'c'];
const FIELD_FNS = ['bd', 'mkt', 'pm', 'ba'];
export const TRIP_COST = { visit: 34.5, meet: 34.5, lunch: 126.9, teaming: 41.2 } as Record<string, number>;
export const TRIP_LABEL: Record<string, string> = { visit: 'Office visit', meet: 'Customer meeting', lunch: 'Client lunch', teaming: 'Teaming meeting' };

/** People who can represent the company in the field. */
export function delegates(): Person[] {
  return G.S.employees.filter(e => FIELD_FNS.includes(e.fn) || SENIOR.includes(e.level));
}
export function busyToday(e: Person) { return (e as any).tripDay === G.S.day; }
/** How well they represent you, on the same 1..10 scale as your BD skill. */
export function fieldSkill(e: Person) {
  const fnFit = e.fn === 'bd' ? 1 : e.fn === 'mkt' ? 0.8 : FIELD_FNS.includes(e.fn) ? 0.7 : 0.6;
  return Math.min(10, e.skill * fnFit + (SENIOR.includes(e.level) ? levelOf(e.level).out * 0.8 : 0));
}

export function sendDelegate(eid: string, kind: string, target: string): string {
  const S = G.S as any, C = B.capture, e = S.employees.find((x: Person) => x.id === eid) as Person | undefined;
  if (!e) return 'They no longer work here.';
  if (busyToday(e)) return `${e.name} is already out today.`;
  const tb = ['visit', 'lunch'].includes(kind) ? buyer(target) : kind === 'meet' ? buyer(S.opps.find((x: any) => x.id === target)?.office || 'gsa.tts') : null;
  // a trip is any visit outside your home city (D.C. unless you started elsewhere, sim/setup.ts)
  const bc = tb ? (tb.city || 'dc') : null, home = S.homeCity || 'dc';
  const far = bc && bc !== home ? cityOf(bc === 'dc' ? home : bc) : null;
  const cost = (TRIP_COST[kind] || 0) + (far ? far.fare * 2 + (bc === 'dc' ? 250 : far.hotel) : 0); if (S.cash < cost) return `Not enough cash for the trip (${money(cost)}).`;
  const sk = fieldSkill(e); let msg = '';
  if (kind === 'meet') {
    const o = S.opps.find((x: any) => x.id === target); if (!o) return 'That pursuit is gone.';
    if (rel(o.office) < C.meetMinRel) return `${buyer(o.office).short} won't take a meeting yet.`;
    if (o.lastMeet && S.day - o.lastMeet < C.meetCooldown) return 'Someone met them recently. Give it a few days.';
    const gain = (C.meetBase + sk * C.meetPerBd) * (1 - o.capture / 120) * (hasPerk('delegator') ? 1 : 0.9);
    o.capture = Math.min(100, o.capture + gain); o.lastMeet = S.day; o.tracked = true; addRel(o.office, C.meetRel * 0.8); if (o.stage !== 'rfp') o.evKnown = true;
    msg = `${e.name} met the ${buyer(o.office).short} team about ${o.title}. Capture +${Math.round(gain)}.`;
  } else if (kind === 'visit') {
    const b = buyer(target); const bd = badgeFor(b.agency); if (!bd.ok) return bd.why;
    addRel(b.id, (C.researchRel * 1.6 + sk * 0.6) * 0.85 * Math.max(0, 1 - rel(b.id) / 90));
    let found = '';
    if (G.rng.chance(C.researchForecast * 1.2)) { const o = genOpp({ office: b.id, stage: 'forecast', seen: 'forecast' }); o.capture = 8; S.opps.push(o); found = ` They heard ${o.title} is coming.`; }
    msg = `${e.name} walked the halls at ${b.short}.${found}`;
  } else if (kind === 'lunch') {
    const b = buyer(target); if (rel(b.id) < 15) return `Nobody at ${b.short} knows your company well enough for lunch yet.`;
    addRel(b.id, (5 + sk * 0.5) * 0.85); msg = `${e.name} took a ${b.short} program manager to lunch.`;
  } else if (kind === 'teaming') {
    if (!hasInvite(target)) return `${target} has not invited your company in.`;
    S.invites = S.invites.filter((i: any) => i.co !== target);
    const o = genOpp({ tier: 'sub', seen: 'network' }); o.prime = target; o.capture = 20 + sk * 1.2; o.tracked = true; o.due = S.day + G.rng.int(14, 24); S.opps.push(o);
    msg = `${e.name} pitched your team at ${target}. They want you on ${o.title} as a subcontractor.`;
  } else if (kind.startsWith('p:')) {
    const err = partnerOuting(target, kind.slice(2), () => '', sk, e.name); if (err) return err;
    (e as any).tripDay = S.day; changed(); return '';
  } else return 'Unknown trip.';
  post(S, { d: S.day, a: 'bd', pl: -cost, cash: -cost, m: `${TRIP_LABEL[kind]}${far ? ' in ' + cityOf(bc!).name : ''}: ${e.name} (${titleOf(e)}), incl. travel` });
  (e as any).tripDay = S.day; e.morale = Math.min(100, e.morale + (e.fn === 'bd' ? 1 : -1));
  log(msg, 'good'); toast(`${e.name} is on it`); changed(); return '';
}
