// Your office as a place to have people over: host a prime's executive for a meeting, hang out with your
// own staff, throw a team social. What you can do, and how well it lands, depends on the spaces you built
// (build mode furniture tagged with a `space`). Plus the home gym: workouts at home on equipment you own.
import { G, log, toast, changed, money, gameDate, isWeekend, dateLabel } from './ctx';
import { atDeskNow } from './presence';
import { mealBlock, mealTake } from './meals';
import { FURN_BY_ID } from '../config/furniture';
import { roomItems, hasFurniture, roomKey } from './rooms';
import { post } from '../core/ledger';
import { prel, addPrel, profileOf } from './partners';
import { invite } from './actions';
import { genOpp } from './opps';
import { officeOpen } from './schedule';
import { traitOf, nudgeBond } from './politics';
import { clamp } from '../core/modifiers';
import type { Person } from '../core/state';
import { away } from './travel';
import { hasAmenity } from './amenities';

type Spend = (e: number, h: number) => string;
export type Space = 'meet' | 'lounge' | 'play' | 'kitchen' | 'private';
export const SPACE_INFO: Record<Space, { name: string; add: string; host: string; does: string }> = {
  meet: { name: 'Conference table', add: 'Add a conference table for a formal meeting: bigger relationship gain and more teaming offers.', host: 'Formal meeting at the conference table', does: 'formal meetings, a bigger relationship gain and more teaming offers' },
  lounge: { name: 'Lounge seating', add: 'Add a lounge set or a sofa so guests can actually relax.', host: 'Coffee on the lounge sofa', does: 'guests relax, and so do you (less burnout)' },
  play: { name: 'Pool or ping pong table', add: 'Add a pool or ping pong table: nothing builds trust like losing at pool to a client.', host: 'A few games of pool', does: 'social visits and team socials land better' },
  kitchen: { name: 'Coffee bar or kitchen', add: 'Add a coffee bar or a kitchen: catering is cheaper and guests feel looked after.', host: 'Lunch from your own kitchen', does: `guests get fed for $20 instead of $60, coffee and lunch with staff land better` },
  private: { name: 'Glass private office', add: 'Add a glass private office for a quiet one-on-one.', host: 'A quiet one-on-one behind glass', does: 'one-on-ones: they tell you what they really enjoy' },
};
const SPACES: Space[] = ['meet', 'lounge', 'play', 'kitchen', 'private'];
/** Which gathering spaces your current office has: the name of the piece that provides each, or ''. */
export function officeSpaces(): Record<Space, string> {
  const S = G.S as any, out = { meet: '', lounge: '', play: '', kitchen: '', private: '' } as Record<Space, string>;
  if (S.office === 'home') return out;
  for (const it of roomItems('office_' + S.office)) { const f = FURN_BY_ID[it.f]; if (f?.space && !out[f.space]) out[f.space] = f.name; }
  // the older build-out upgrades count too
  if (hasAmenity('lounge')) { out.lounge ||= 'Break room and game lounge'; out.play ||= 'Break room and game lounge'; }
  if (hasAmenity('coffee')) out.kitchen ||= 'Espresso bar';
  return out;
}
const canHostWith = (sp: Record<Space, string>) => !!(sp.meet || sp.lounge || sp.play || sp.kitchen);

// ---------- hosting partners ----------
export const HOST = { e: 12, h: 2, cost: 60, costKitchen: 20, base: 5, min: 10, every: 7,
  bonus: { meet: 4, lounge: 2.5, play: 2, kitchen: 1.5, private: 1.5 } as Record<Space, number> };
/** Can your office host a partner at all? Lists what you have and what is missing, for the UI. */
export function hostReadiness() {
  const S = G.S as any, sp = officeSpaces();
  const have = SPACES.filter(k => sp[k]), missing = SPACES.filter(k => !sp[k]);
  const why = S.office === 'home' ? 'You work from home. Lease an office and give it a conference table or a lounge to host partners.'
    : !canHostWith(sp) ? 'Your office has nowhere to sit a guest. Add a conference table, a lounge, a pool table or a coffee bar in build mode (B).' : '';
  return { ok: !why, why, sp, have, missing, cost: sp.kitchen ? HOST.costKitchen : HOST.cost, gain: HOST.base + have.reduce((a, k) => a + HOST.bonus[k], 0) };
}
/** Why this partner cannot come by right now, or ''. Nothing is spent. */
export function hostBlock(co: string) {
  const S = G.S as any, p = profileOf(co); if (!p) return 'Unknown partner.';
  const R = hostReadiness(); if (!R.ok) return R.why;
  const r = prel(co), first = p.exec.split(' ')[0], pp = S.partners?.[co];
  if (r < HOST.min) return `${p.exec} does not know you well enough to come by (relationship ${HOST.min} needed, you have ${Math.round(r)}). Start with a call.`;
  if (pp?.touch === S.day) return `You already saw ${first} today.`;
  if (pp?.hosted != null && S.day - pp.hosted < HOST.every) return `${first} came by on ${dateLabel(pp.hosted, { month: 'short', day: 'numeric' })}. Invite them again after ${dateLabel(pp.hosted + HOST.every, { month: 'short', day: 'numeric' })}.`;
  if (away()) return 'You are out of town. Host partners when you are back at your own office.';
  if (isWeekend(S.day)) return 'Executives do not visit offices on weekends. Not even yours.';
  if (S.hour < 8 || S.hour + HOST.h > 19) return 'Partners come by during business hours, 8 AM to 7 PM.';
  if (S.cash < R.cost) return `Not enough cash for catering (${money(R.cost)}).`;
  return '';
}
/** Have a prime's executive over to your office. The spaces you built decide how it goes. */
export function hostPartner(co: string, spend: Spend, bdSkill: number): string {
  const S = G.S as any, why = hostBlock(co); if (why) return why;
  const p = profileOf(co)!, first = p.exec.split(' ')[0], R = hostReadiness(), sp = R.sp;
  const e = spend(HOST.e, HOST.h); if (e) return e;
  post(S, { d: S.day, a: 'bd', pl: -R.cost, cash: -R.cost, m: `${sp.kitchen ? 'Snacks' : 'Catering'} for ${p.exec} (${co}) at the office` });
  const likes = (p.likes === 'data' && !!sp.meet) || (p.likes === 'dinner' && !!sp.kitchen) || (p.likes === 'golf' && !!sp.play);
  const gain = R.gain * (0.7 + bdSkill * 0.06) * (likes ? 1.25 : 1);
  addPrel(co, gain);
  const pp = S.partners[co]; pp.touch = S.day; pp.met = (pp.met || 0) + 1; pp.hosted = S.day; pp.hosts = (pp.hosts || 0) + 1;
  const parts: string[] = [];
  if (sp.private) { pp.met = Math.max(pp.met, 2); parts.push(`behind the glass ${first} admitted they love ${p.likes === 'golf' ? 'golf' : p.likes === 'dinner' ? 'a long dinner' : 'a working lunch with real data'}`); }
  if (sp.lounge || sp.play) { const w = S.wb; if (w) { w.burn = Math.max(0, w.burn - 2); w.day.rec = true; } parts.push(sp.play ? 'you lost two games of pool on purpose' : 'it felt more like coffee with a friend than a meeting'); }
  // a formal meeting at a real table is where teaming gets talked about
  let extra = '';
  const r = prel(co);
  if (sp.meet && r >= 20 && G.rng.chance(0.18 + r / 300)) {
    const o = genOpp({ tier: 'sub', seen: 'network' }); o.prime = co; o.tracked = true; o.capture = 35 + r * 0.3; o.due = S.day + G.rng.int(14, 24); S.opps.push(o);
    extra = ` Before leaving, ${first} asked you onto their team for ${o.title}.`; toast(`${co} invited you to a bid`);
  } else if (G.rng.chance((sp.meet ? 0.25 : 0.12) + r / 250)) { invite(co, 21); extra = ` ${first} wants you at their office next to talk about a bid.`; }
  const where: Space = sp.meet ? 'meet' : sp.lounge ? 'lounge' : sp.play ? 'play' : 'kitchen';
  S.hostVisit = { co, day: S.day, from: S.hour, until: S.hour + HOST.h, where };
  log(`${p.exec} (${co}) came by your office. ${SPACE_INFO[where].host}${parts.length ? ', and ' + parts.join(', and ') : ''}. Relationship +${Math.round(gain)}${likes ? ' (right up their alley)' : ''}.${extra}`, 'good');
  toast(`${first} from ${co} is visiting`);
  changed(); return '';
}
/** The partner visit happening at your office right now, if any (for the office scene). */
export function hostVisitNow() { const S = G.S as any, v = S.hostVisit; return v && v.day === S.day && S.hour < v.until + 0.05 ? v : null; }
/** Partners who would come by today, best relationship first (for the office scene's dialog). */
export function hostablePartners() {
  const S = G.S as any;
  return Object.keys(S.partners || {}).filter(co => profileOf(co) && !hostBlock(co)).sort((a, b) => prel(b) - prel(a));
}

// ---------- socializing with your staff ----------
export const SOCIAL = {
  chat: { label: 'Hang out', e: 4, h: 0.5, morale: 3, rap: 6, cost: 0, costOwn: 0, needs: '' },
  coffee: { label: 'Grab coffee together', e: 3, h: 0.5, morale: 4, rap: 7, cost: 12, costOwn: 0, needs: 'kitchen' },
  lunch: { label: 'Lunch together', e: 5, h: 1, morale: 6, rap: 10, cost: 40, costOwn: 15, needs: 'kitchen' },
} as Record<string, { label: string; e: number; h: number; morale: number; rap: number; cost: number; costOwn: number; needs: string }>;
export const TEAM_SOCIAL = { e: 8, h: 1.5, perHead: 15, morale: 4, rap: 3, every: 7 };
/** Is this person in the office right now? */
export function inOfficeNow(e: Person) {
  return (G.S as any).office !== 'home' && atDeskNow(e);
}
/** How much a dedicated space boosts a social kind (1 = nothing special). */
export function socialMult(kind: string, sp = officeSpaces()) {
  let m = 1;
  if (kind === 'chat') m += (sp.lounge ? 0.5 : 0) + (sp.play ? 0.4 : 0) + (sp.kitchen ? 0.1 : 0);
  else if (kind === 'coffee') m += (sp.kitchen ? 0.6 : 0) + (sp.lounge ? 0.2 : 0);
  else if (kind === 'lunch') m += (sp.kitchen ? 0.6 : 0) + (sp.lounge || sp.meet ? 0.2 : 0);
  else if (kind === 'team') m += (sp.lounge ? 0.3 : 0) + (sp.play ? 0.4 : 0) + (sp.kitchen ? 0.3 : 0);
  return Math.min(1.9, m);
}
export const rapport = (e: Person) => (e as any).rap || 0;
function addRapport(e: Person, amt: number) { const x = e as any; x.rap = clamp((x.rap || 0) + amt * (1 - (x.rap || 0) / 120), 0, 100); }
/** Morale from time with the founder, for the morale breakdown. */
export function rapportMorale(e: Person): [string, number] | null { const r = rapport(e); return r >= 10 ? ['Time with you', Math.min(4, Math.round(r / 20 * 2) / 2)] : null; }
let NOTE = '';
/** What happened in the last social action, for the dialog that follows it. */
export const socialNote = () => NOTE;
export function socialBlock(eid: string, kind: string) {
  const S = G.S as any, e = S.employees.find((x: Person) => x.id === eid), k = SOCIAL[kind];
  if (!e || !k) return 'They are not here.';
  if (S.office === 'home') return 'You need an office to hang out in.';
  if (!inOfficeNow(e)) return `${e.name.split(' ')[0]} is not in the office right now.`;
  if ((S.social || {})[eid] === S.day) return `You already spent time with ${e.name.split(' ')[0]} today. Let them work.`;
  if (kind === 'lunch' && (S.hour < 11 || S.hour > 14.5)) return 'Lunch is between 11 AM and 2:30 PM.';
  { const mb = mealBlock(kind); if (mb) return mb; }
  const own = k.needs && officeSpaces()[k.needs as Space], cost = own ? k.costOwn : k.cost;
  if (cost && S.cash < cost) return `Not enough cash (${money(cost)}).`;
  return '';
}
/** One on one with someone who is in the office: costs a little time and energy, lifts their morale and your rapport. */
export function socialize(eid: string, kind: string, spend: Spend, leadSkill: number): string {
  const S = G.S as any, why = socialBlock(eid, kind); if (why) return why;
  const e = S.employees.find((x: Person) => x.id === eid) as Person, k = SOCIAL[kind], sp = officeSpaces();
  const err = spend(k.e, k.h); if (err) return err; mealTake(kind, e.name.split(' ')[0]);
  const own = k.needs && sp[k.needs as Space], cost = own ? k.costOwn : k.cost;
  if (cost) post(S, { d: S.day, a: 'overhead', pl: -cost, cash: -cost, m: `${k.label} with ${e.name}` });
  (S.social ||= {})[eid] = S.day;
  const tr = traitOf(e), tm = tr === 'loner' ? 0.6 : tr === 'teamPlayer' || tr === 'gossip' ? 1.2 : 1, m = socialMult(kind, sp);
  const dm = k.morale * m * tm * (1 + leadSkill * 0.03);
  e.morale = clamp(e.morale + dm, 0, 100); addRapport(e, k.rap * m * tm);
  const first = e.name.split(' ')[0];
  const place = kind === 'chat' ? (sp.play ? `over a game of ${sp.play.toLowerCase().includes('ping') ? 'ping pong' : 'pool'}` : sp.lounge ? 'on the lounge sofa' : 'by their desk')
    : kind === 'coffee' ? (own ? `at the ${own.toLowerCase()}` : 'at the cafe downstairs') : (own ? `in the ${own.toLowerCase()}` : 'over takeout');
  const LINES: Record<string, string[]> = {
    chat: ['You talked about everything except work. Mostly.', `${first} told you what the team actually thinks of the new timesheet tool.`, 'Turns out you both hate the same proposal font.'],
    coffee: [`${first} has opinions about oat milk. Now you do too.`, 'Twenty minutes of real talk, no slides.', `${first} pitched an idea for the next recompete. It was not bad.`],
    lunch: [`${first} told you about their kids, and their plan to go back for an MBA.`, 'You split the check. Well, the company did.', `Lunch ran long. ${first} seemed to appreciate it.`],
  };
  NOTE = `${G.rng.pick(LINES[kind])} Morale +${Math.round(dm)}${m > 1.05 ? ' (the space helped)' : ''}.`;
  log(`${k.label} with ${e.name} ${place}. ${NOTE}`, 'good'); changed(); return '';
}
/** Everyone who is in the office today, together, at the lounge or the pool table. */
export function teamSocialBlock() {
  const S = G.S as any, sp = officeSpaces();
  if (S.office === 'home') return 'You need an office for a team social.';
  if (!sp.lounge && !sp.play) return 'A team social needs somewhere to gather: a lounge, a sofa, or a pool or ping pong table.';
  if (S.teamSocial === S.day) return 'You already had a team social today.';
  if (S.teamSocial != null && S.day - S.teamSocial < TEAM_SOCIAL.every) return `The last team social was ${S.day - S.teamSocial} day${S.day - S.teamSocial === 1 ? '' : 's'} ago. Once a week is fun; more is a mandatory meeting.`;
  if (S.hour < 12) return 'Team socials happen in the afternoon. Nobody wants pizza at 9 AM. Almost nobody.';
  const here = (S.employees as Person[]).filter(inOfficeNow);
  if (here.length < 2) return 'Not enough people in the office today.';
  const cost = here.length * TEAM_SOCIAL.perHead; if (S.cash < cost) return `Pizza for ${here.length} costs ${money(cost)}.`;
  return '';
}
export function teamSocial(spend: Spend): string {
  const S = G.S as any, why = teamSocialBlock(); if (why) return why;
  const here = (S.employees as Person[]).filter(inOfficeNow), sp = officeSpaces(), m = socialMult('team', sp), cost = here.length * TEAM_SOCIAL.perHead;
  const err = spend(TEAM_SOCIAL.e, TEAM_SOCIAL.h); if (err) return err;
  post(S, { d: S.day, a: 'overhead', pl: -cost, cash: -cost, m: `Team social: pizza for ${here.length}` });
  S.teamSocial = S.day;
  for (const e of here) { e.morale = clamp(e.morale + TEAM_SOCIAL.morale * m * (traitOf(e) === 'loner' ? 0.5 : 1), 0, 100); addRapport(e, TEAM_SOCIAL.rap * m); }
  // coworkers who do not usually talk get to know each other
  for (let i = 0; i < Math.min(12, here.length); i++) { const a = G.rng.pick(here), b = G.rng.pick(here); if (a !== b) nudgeBond(a.id, b.id, 4 * m); }
  if (S.wb) { S.wb.burn = Math.max(0, S.wb.burn - 2); S.wb.day.rec = true; }
  const what = sp.play ? `a ${sp.play.toLowerCase().includes('ping') ? 'ping pong' : 'pool'} tournament${sp.lounge ? ' and pizza in the lounge' : ''}` : 'pizza in the lounge';
  NOTE = `${here.length} people, ${what}. Morale +${Math.round(TEAM_SOCIAL.morale * m)} for everyone there.`;
  log(`Team social: ${NOTE}${m >= 1.5 ? ' The space made it.' : ''}`, 'good'); toast('Team social'); changed(); return '';
}
/** Weekly: rapport fades without contact. */
export function weeklyRapport() { for (const e of G.S.employees as any[]) if (e.rap) e.rap = Math.max(0, e.rap - 2.5); }

// ---------- home gym ----------
/** The exercises your home equipment allows. */
export function homeGymExercises(): string[] {
  const out = new Set<string>();
  for (const it of roomItems(roomKey('apartment'))) for (const x of FURN_BY_ID[it.f]?.gym || []) out.add(x);
  return [...out];
}
export const hasHomeGym = () => hasFurniture(roomKey('apartment'), 'gym');
/** Home workouts earn this share of a full gym session's fitness. */
export const HOME_GYM_MULT = 0.8;
export function stretch(spend: Spend): string {
  const S = G.S as any;
  if (!hasFurniture(roomKey('apartment'), 'stretch')) return 'Buy a yoga mat in build mode first.';
  if (S.stretchDay === S.day) return 'You already stretched today. Any more and it is just lying on the floor.';
  const e = spend(0, 0.5); if (e) return e;
  S.stretchDay = S.day; S.energy = Math.min(S.maxEnergy, S.energy + 6); if (S.wb) S.wb.burn = Math.max(0, S.wb.burn - 1);
  log(G.rng.pick(['Thirty minutes of stretching. Your back forgives you, a little.', 'Downward dog. Your inbox can wait.', 'You stretched and did not check your phone once. Growth.'])); return '';
}
