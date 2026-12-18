// Meetings and calendar invites.
// - Staff, customers and partners invite you (dailyMeetings). You accept, decline, propose a new time or send
//   someone else; the outcome of a delegated meeting depends on who you send.
// - You call your own meetings from the catalog in config/meetings.ts.
// - Self-directed team leads hold their own team meetings every week; those need nothing from you.
// Every effect is modest and ramps back up over a cooldown, attendees lose working time the next day, and a
// person who sits in too many meetings loses morale instead of gaining it.
import { appBoost } from './apps';
import { G, log, toast, money, dateLabel, clockLabel, isWeekend, changed } from './ctx';
import { BALANCE as B } from '../config/balance';
import { WORKSTREAMS, type SkillId, SKILL_NAMES } from '../config/content';
import { MEETING, type MeetingType } from '../config/meetings';
import { post } from '../core/ledger';
import { addRep, ttm, staffChanged } from './derived';
import { addRel, rel, buyer } from './opps';
import { addPrel, prel, profileOf } from './partners';
import { canDirect } from './roles';
import { adminTask, gainXP } from './actions';
import { rebalanceStaff, marketPay } from './people';
import { vendorOn, vendorCost, VENDORS } from './backoffice';
import { leadPerson } from './leads';
import { traitOf } from './politics';
import { org, pt, h01, lvi, sendMail, mailRenderer, sender, monthDay, type SimMail } from './reports';
import type { Person, Contract, Opp, Proposal } from '../core/state';

export interface Meeting { id: string; t: string; d: number; h: number; by: string; st: 'inv' | 'acc' | 'dec' | 'del' | 'done' | 'miss' | 'staff'; w?: string[]; team?: string; tg?: string; del?: string; out?: string; n?: number; why?: string }
interface Store { n: number; list: Meeting[]; cd: Record<string, number> }
function store(): Store { const S = G.S as any; return (S.mtg ||= { n: 0, list: [], cd: {} }); }
export const meetings = () => store().list;
export const meetingById = (id: string) => store().list.find(m => m.id === id) || null;
const SLOTS = [9, 10, 11, 13, 14, 15, 16];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const fmt = (v: number) => (Math.round(v * 10) / 10).toString();
const when = (m: { d: number; h: number }) => `${dateLabel(m.d, { weekday: 'short', month: 'short', day: 'numeric' })}, ${clockLabel(m.h)}`;

// ---------- the cost of meetings to the people in them ----------
/** Output multiplier for today: yesterday's meeting hours come out of an eight-hour day. Used by wsShare. */
export function meetLoss(e: Person) { const x = e as any; return x.mtD === G.S.day ? Math.max(0.4, 1 - (x.mtH || 0) / 8) : 1; }
/** Meeting hours over roughly the last week (older hours fade). Past six, more meetings cost morale. */
export function meetingLoad(e: Person) { const x = e as any; return x.mw ? x.mw[1] * Math.pow(0.8, Math.max(0, G.S.day - x.mw[0])) : 0; }
export const OVERLOAD = 6;
function sit(e: Person, h: number) {
  const x = e as any, S = G.S, load = meetingLoad(e);
  x.mw = [S.day, Math.round((load + h) * 100) / 100];
  if (x.mtD !== S.day + 1) { x.mtD = S.day + 1; x.mtH = 0; } x.mtH = Math.min(8, x.mtH + h);
  pt(e.id, 'mg'); pt(e.id, 'mh', h);
}
/** A temporary lift to a contract's next ratings from reviews held on it. Used by cparsBreakdown. */
export function meetCpars(c: Contract) { const b = (c as any).mb; return b && b[0] >= G.S.day ? b[1] : 0; }
export function liftCpars(c: Contract, v: number) { const cur = meetCpars(c); (c as any).mb = [G.S.day + 30, Math.round(Math.min(0.5, cur + v) * 1000) / 1000]; }

// ---------- who and what a meeting is about ----------
const emp = (id: string) => G.S.employees.find(e => e.id === id) || null;
export interface Pick { t: string; who?: string[]; team?: string; tg?: string }
/** Teams you can call together: corporate workstreams with people in them, and contracts. */
export function teamChoices(): { id: string; name: string; n: number }[] {
  const O = org(), out: { id: string; name: string; n: number }[] = [];
  for (const [a, g] of O.groups) if (a !== 'bench') out.push({ id: a, name: a.startsWith('c:') ? G.S.contracts.find(c => c.id === a.slice(2))?.title || 'Contract' : (WORKSTREAMS as any)[a]?.name || a, n: g.length });
  return out.sort((x, y) => (x.id.startsWith('c:') ? 1 : 0) - (y.id.startsWith('c:') ? 1 : 0) || y.n - x.n);
}
/** What the meeting can be about, for types that need a subject. */
export function aboutChoices(T: MeetingType): { id: string; name: string; sub: string; no?: string }[] {
  const S = G.S, R = T.req || {};
  switch (T.about) {
    case 'pursuit': return S.opps.filter(o => o.tracked && o.tier !== 'vehicle' && !S.props.some(p => p.opp.id === o.id && p.submitted)).map(o => ({ id: o.id, name: o.title, sub: `${buyer(o.office)?.short || ''} · ${o.stage === 'rfp' ? 'RFP open' : o.stage === 'sources' ? 'sources sought' : 'forecast'}`, no: R.stage === 'pre' && o.stage === 'rfp' ? 'The RFP is already out.' : R.stage === 'rfp' && o.stage !== 'rfp' ? 'No RFP yet.' : T.ext === 'partner' && !o.team ? 'No teaming partner on this pursuit.' : T.ext === 'partner' && prel(o.team!) < (R.prel || 0) ? `Needs a relationship of ${R.prel} with ${o.team}.` : '' }));
    case 'proposal': return S.props.filter(p => !p.submitted || (R.orals && (p as any).orals && !(p as any).orals.done)).map(p => ({ id: p.id, name: p.opp.title, sub: p.submitted ? 'submitted' : `${Math.round(p.progress)}% written`, no: R.review && !(p.reviews || []).includes(R.review) ? `Run the ${R.review} team first.` : R.prog && p.progress < R.prog ? `Needs ${R.prog}% written.` : R.orals && !((p as any).orals && !(p as any).orals.done) ? 'No orals scheduled.' : !R.orals && p.submitted ? 'Already submitted.' : '' }));
    case 'contract': return S.contracts.filter(c => !c.terminated).map(c => ({ id: c.id, name: c.title, sub: `${buyer(c.office || c.agency)?.short || ''} · month ${c.monthsDone} of ${c.months}`, no: R.early != null && c.monthsDone > R.early ? `Only in the first ${R.early} months.` : R.low && !(c.cpars.length && (c.avgCpars < 3 || c.cpars[c.cpars.length - 1] <= 2)) ? 'Ratings are Satisfactory or better.' : R.opt && !(c.months >= 24 && c.monthsDone < c.months - 1) ? 'No option years left.' : '' }));
    case 'req': return S.reqs.map(r => ({ id: r.id, name: r.title || 'Requisition', sub: `${r.applicants.length} applicants, ${r.applicants.filter(a => a.known).length} screened`, no: r.applicants.length ? '' : 'No applicants yet.' }));
    case 'office': return Object.keys(S.relations).map(id => ({ id, b: buyer(id) })).filter(x => x.b && x.b.id === x.id).sort((a, b) => rel(b.id) - rel(a.id)).slice(0, 40).map(x => ({ id: x.id, name: x.b.short, sub: `${x.b.name} · relationship ${Math.round(rel(x.id))}`, no: rel(x.id) < (R.rel || 0) ? `Needs a relationship of ${R.rel}.` : '' }));
    case 'partner': return Object.keys((S as any).partners || {}).sort((a, b) => prel(b) - prel(a)).map(co => ({ id: co, name: profileOf(co)?.exec || co, sub: `${co} · relationship ${Math.round(prel(co))}`, no: prel(co) < (R.prel || 5) ? `Needs a relationship of ${R.prel || 5}.` : '' }));
  }
  return [];
}
const contractOf = (m: Pick, T: MeetingType) => T.about === 'contract' ? G.S.contracts.find(c => c.id === m.tg) || null : null;
const oppOf = (m: Pick, T: MeetingType) => T.about === 'pursuit' ? G.S.opps.find(o => o.id === m.tg) || null : null;
const propOf = (m: Pick, T: MeetingType) => T.about === 'proposal' ? G.S.props.find(p => p.id === m.tg) || null : null;
/** The buying office in the room, or the one the subject belongs to. */
function officeOf(m: Pick, T: MeetingType): string { const c = contractOf(m, T), o = oppOf(m, T), p = propOf(m, T); return c ? c.office || c.agency : o ? o.office : p ? p.opp.office : T.about === 'office' ? m.tg || '' : ''; }
const partnerOf = (m: Pick, T: MeetingType) => T.about === 'partner' ? m.tg || '' : T.ext === 'partner' ? oppOf(m, T)?.team || '' : '';
/** The outside party in the room, as a sender code. */
export function externalOf(m: Pick): string { const T = MEETING[m.t]; if (!T) return ''; if (T.ext === 'customer') { const o = officeOf(m, T); return o ? 'o:' + o : ''; } if (T.ext === 'partner') { const co = partnerOf(m, T); return co ? 'p:' + co : ''; } return ''; }
const whoOf = (m: any): string[] => m.w || m.who || [];
/** The employees in the room. */
export function attendees(m: Pick): Person[] {
  const S = G.S, T = MEETING[m.t]; if (!T) return [];
  if (T.who === 'all') return S.employees;
  if (T.who === 'new') return S.employees.filter(e => e.hiredDay != null && S.day - e.hiredDay <= 30);
  if (T.who === 'leads') { const O = org(); return S.employees.filter(e => !O.mgr.get(e.id)).sort((a, b) => lvi(b) * 10 + b.skill - lvi(a) * 10 - a.skill).slice(0, 16); }
  if (T.who === 'team') { const key = m.team || (T.about === 'contract' && m.tg ? 'c:' + m.tg : T.req?.ws || ''); return S.employees.filter(e => e.assign === key || ((e as any).areas || []).includes(key)); }
  return whoOf(m).map(emp).filter(Boolean) as Person[];
}
const cdKey = (m: Pick, T: MeetingType) => `${T.id}|${m.tg || m.team || (T.who === 'one' || T.who === 'some' ? whoOf(m).slice().sort().join(',').slice(0, 40) : '')}`;
/** 1 when the cooldown has fully passed, ramping up from 0 right after the last one. */
export function freshness(m: Pick) { const T = MEETING[m.t], last = store().cd[cdKey(m, T)]; if (last == null) return 1; const f = clamp((G.S.day - last) / T.cd, 0, 1); return Math.round(f * f * 100) / 100; }

/** Why this meeting cannot be held, or ''. */
export function meetingBlock(m: Pick): string {
  const S = G.S, T = MEETING[m.t]; if (!T) return 'Unknown meeting.';
  const R = T.req || {};
  if (R.heads && S.employees.length < R.heads) return `Needs at least ${R.heads} employees.`;
  if (R.ttm && ttm() < R.ttm) return `Needs ${money(R.ttm)} of revenue over twelve months.`;
  if (R.vendor && !Object.keys(VENDORS).some(vendorOn)) return 'You have no outsourced vendors.';
  if (R.ws && !S.employees.some(e => e.assign === R.ws || ((e as any).areas || []).includes(R.ws))) return `Nobody works in ${(WORKSTREAMS as any)[R.ws].name} yet.`;
  if (T.about) { if (!m.tg) return `Pick the ${T.about === 'req' ? 'requisition' : T.about === 'office' ? 'buying office' : T.about}.`; const c = aboutChoices(T).find(x => x.id === m.tg); if (!c) return 'That is no longer available.'; if (c.no) return c.no; }
  if (T.who === 'team' && !T.about && !R.ws && !m.team) return 'Pick a team.';
  const ppl = attendees(m);
  if (T.who === 'one') { if (ppl.length !== 1) return 'Pick one person.'; const e = ppl[0];
    if (R.skip && !org().mgr.get(e.id)) return `${e.name} reports to you directly. A skip-level is for someone further down.`;
    if (R.maxLv != null && lvi(e) > R.maxLv) return `${e.name} is too senior for this.`;
    if (R.lowMorale && e.morale >= R.lowMorale) return `${e.name}'s morale is ${Math.round(e.morale)}. This is for people under ${R.lowMorale}.`;
    if (R.newhire && !(e.hiredDay != null && S.day - e.hiredDay <= R.newhire)) return `${e.name} is not a new hire.`; }
  if (T.who === 'some') { if (T.id === 'mediate' ? ppl.length !== 2 : ppl.length < 1) return T.id === 'mediate' ? 'Pick exactly two people.' : 'Pick at least one person.'; if (ppl.length > 12) return 'Twelve people at most. Use a team meeting or an all-hands for more.'; if (R.minLv != null && ppl.some(e => lvi(e) < R.minLv!)) return 'Senior people only.'; }
  if ((T.who === 'team' || T.who === 'leads' || T.who === 'new' || T.who === 'all') && !ppl.length) return T.who === 'new' ? 'Nobody joined in the last 30 days.' : 'Nobody to invite.';
  return '';
}
export function meetingCost(m: Pick) { const T = MEETING[m.t], n = attendees(m).length; return Math.round((T.cost || 0) * (n + 1) + (T.flat || 0)); }

// ---------- effects ----------
const FX_LABEL: Record<string, (v: number, x: any) => string> = {
  morale: v => `morale ${v > 0 ? '+' : ''}${fmt(v)} for each person in the room`, moraleAll: v => `morale +${fmt(v)} for everyone`, teamMorale: v => `morale +${fmt(v)} for their whole team`, coach: v => `${fmt(v)} coaching point${v === 1 ? '' : 's'} each (10 make a skill level)`,
  rel: v => `relationship with the office +${fmt(v)}`, prel: v => `relationship with the partner +${fmt(v)}`, cap: v => `capture +${fmt(v)} on the pursuit`, capTop: v => `capture +${fmt(v)} on your three largest pursuits`, capOffice: v => `capture +${fmt(v)} on every pursuit you track at that office`,
  ev: () => 'you learn how the bid will be evaluated', comp: () => 'you learn who else is bidding', qboost: v => `the proposal starts with +${fmt(v)} quality`, qual: v => `proposal quality +${fmt(v)}`, prog: v => `proposal progress +${fmt(v)}%`,
  cpars: v => `+${fmt(v)} on the contract's CPARS score for 30 days`, cparsAll: v => `+${fmt(v)} on every contract's CPARS score for 30 days`, rep: v => `reputation +${fmt(v)}`, lib: v => `${fmt(v)} reusable section for the proposal library`,
  burn: v => `your burnout eases by ${fmt(v)}`, collect: v => `invoices due within two weeks arrive ${fmt(v)} day${v === 1 ? '' : 's'} sooner`, reqs: v => `open requisitions pull applicants faster (+${fmt(v)} each)`, known: () => 'every applicant on the requisition is screened',
  fill: () => 'bench staff move into open seats they fit', contacts: v => `network +${fmt(v)}`, save: v => `a credit of ${Math.round(v * 100)}% of a month of vendor fees`, review: () => 'morale moves with how good the review is: up for strong performers, down for weak ones', pay: () => 'you see their pay against the market', mend: () => 'eases a feud between the two',
};
/** What the meeting does at full strength, in plain words. */
export function effectLines(T: MeetingType): string[] { return T.fx.map(([k, v]) => k.startsWith('xp.') ? `${v} experience in ${k === 'xp.low' ? 'your weakest skill' : SKILL_NAMES[k.slice(3) as SkillId].toLowerCase()}` : (FX_LABEL[k] || (() => k))(v, T)); }
/** How well this person runs the meeting in your place: skill, level and whether it is their field. 0 to 1. */
export function delegateFit(e: Person, T: MeetingType) {
  const field: Record<string, string[]> = { 'Pipeline': ['bd', 'mkt'], 'Proposals': ['prop'], 'Customers': ['pm', 'bd'], 'Delivery': ['pm'], 'Partners': ['bd'], 'Hiring': ['recruit', 'hr'], 'Finance': ['fin'], 'Compliance and operations': ['contracts', 'admin', 'fso', 'legal'], 'One-on-one': ['hr'], 'Culture and learning': ['hr'], 'Leadership': [] };
  let f = 0.3 + e.skill * 0.05 + lvi(e) * 0.04 + ((field[T.grp] || []).includes(e.fn) ? 0.12 : 0);
  if (T.ext && lvi(e) < 3) f -= 0.1; // customers and partners expected someone senior
  return clamp(Math.round(f * 100) / 100, 0.15, 0.95);
}
/** Apply a meeting's effects. mult: cooldown freshness times how well it was run. you: whether the founder was in the room. */
function apply(m: Meeting, T: MeetingType, mult: number, you: boolean): string[] {
  const S = G.S as any, out: string[] = [], ppl = attendees(m), c = contractOf(m, T), o = oppOf(m, T), p = propOf(m, T), office = officeOf(m, T), co = partnerOf(m, T);
  const over = ppl.filter(e => meetingLoad(e) > OVERLOAD);
  const lift = (e: Person, v: number) => { const load = meetingLoad(e); if (v > 0 && load > OVERLOAD) return; e.morale = clamp(e.morale + (v > 0 ? v * Math.max(0.25, 1 - load / 8) : v), 0, 100); };
  for (const [k, full] of T.fx) {
    const v = full * mult; if (Math.abs(v) < 0.005 && !['ev', 'comp', 'known', 'fill', 'pay', 'mend', 'review'].includes(k)) continue;
    switch (k) {
      case 'morale': for (const e of ppl) lift(e, v); out.push(`Morale up about ${fmt(v)} for ${ppl.length === 1 ? ppl[0].name : ppl.length + ' people'}.`); break;
      case 'moraleAll': for (const e of S.employees) lift(e, v); out.push(`Morale up about ${fmt(v)} across the company.`); break;
      case 'teamMorale': { const e = ppl[0]; if (e) { const team = S.employees.filter((x: Person) => x.assign === e.assign && x !== e); for (const x of team) lift(x, v); if (team.length) out.push(`Their team of ${team.length} heard about it: morale +${fmt(v)}.`); } break; }
      case 'coach': { const ups: string[] = []; for (const e of ppl as any[]) { e.cp = (e.cp || 0) + v * (meetingLoad(e) > OVERLOAD ? 0.5 : 1); pt(e.id, 'co', Math.round(v * 10) / 10); if (e.cp >= 10 && e.skill < 10 && S.day - (e.cpUp || -999) >= 60) { e.cp -= 10; e.skill++; e.cpUp = S.day; e.grew = (e.grew || 0) + 1; staffChanged(); ups.push(e.name); } }
        out.push(`${fmt(v)} coaching point${fmt(v) === '1' ? '' : 's'}${ppl.length > 1 ? ' each' : ''}.${ppl.length === 1 ? ` ${ppl[0].name.split(' ')[0]} has ${fmt((ppl[0] as any).cp)} of 10 toward the next skill level.` : ''}`); for (const n of ups) { out.push(`${n} moved up a skill level.`); log(`Coaching paid off: ${n} moved up a skill level.`, 'good'); }
        // one-on-one time with a hothead slowly cools them down: three sessions, at least a week apart, and they become a team player
        if (ppl.length === 1 && traitOf(ppl[0]) === 'hothead') { const x = ppl[0] as any; if (S.day - (x.calmD ?? -99) >= 7) { x.calm = (x.calm || 0) + 1; x.calmD = S.day; }
          if (x.calm >= 3) { x.trait = 'teamPlayer'; delete x.calm; delete x.calmD; out.push(`${ppl[0].name.split(' ')[0]} has cooled down. They are a team player now.`); log(`Your one-on-ones with ${ppl[0].name} paid off: they have cooled down and are a team player now.`, 'good'); }
          else out.push(`You talked about how ${ppl[0].name.split(' ')[0]} comes across. ${3 - x.calm} more talk${3 - x.calm > 1 ? 's' : ''}, a week apart, should cool them down.`); }
        break; }
      case 'review': { const e = ppl[0]; if (e) { const d = clamp((e.skill - 5) * 1.5, -4, 6) * mult; e.morale = clamp(e.morale + d, 0, 100); out.push(d >= 0 ? `A good review: ${e.name.split(' ')[0]}'s morale +${fmt(d)}.` : `A hard conversation: ${e.name.split(' ')[0]}'s morale ${fmt(d)}.`); } break; }
      case 'pay': { const e = ppl[0]; if (e) { const mk = marketPay(e.fn, e.level, e.clearance), gap = Math.round((e.salary / mk - 1) * 100); out.push(`${e.name} earns ${money(e.salary)}; the market pays about ${money(mk)} (${gap >= 0 ? gap + '% above' : -gap + '% below'}).`); } break; }
      case 'mend': { const [a, b] = ppl; const bd = a && b && (S.bonds || []).find((x: any) => (x.a === a.id && x.b === b.id) || (x.a === b.id && x.b === a.id)); if (bd && bd.v < 0) { bd.v = Math.min(0, bd.v + Math.round(30 * mult)); out.push(`The feud between ${a.name.split(' ')[0]} and ${b.name.split(' ')[0]} cooled.`); } break; }
      case 'rel': if (office) { addRel(office, v); out.push(`Relationship with ${buyer(office)?.short || 'the office'} +${fmt(v)} (now ${Math.round(rel(office))}).`); } break;
      case 'prel': if (co) { addPrel(co, v); out.push(`Relationship with ${co} +${fmt(v)} (now ${Math.round(prel(co))}).`); } break;
      case 'cap': if (o) { const g = Math.min(100, o.capture + v * (1 - o.capture / 120)) - o.capture; o.capture += g; out.push(`Capture on ${o.title} +${fmt(g)} (now ${Math.round(o.capture)}%).`); } break;
      case 'capTop': { const t3 = (S.opps as Opp[]).filter(x => x.tracked && x.stage !== 'rfp' && x.tier !== 'vehicle').sort((a, b) => b.value - a.value).slice(0, 3); for (const x of t3) x.capture = Math.min(100, x.capture + v * (1 - x.capture / 120)); if (t3.length) out.push(`Capture up about ${fmt(v)} on ${t3.map(x => x.title).join(', ')}.`); break; }
      case 'capOffice': { const os = (S.opps as Opp[]).filter(x => x.tracked && x.office === office && x.stage !== 'rfp'); for (const x of os) x.capture = Math.min(100, x.capture + v * (1 - x.capture / 120)); if (os.length) out.push(`Capture up about ${fmt(v)} on ${os.length} pursuit${os.length > 1 ? 's' : ''} at ${buyer(office)?.short}.`); break; }
      case 'ev': if (o && !o.evKnown) { o.evKnown = true; out.push('You now know how the bid will be evaluated.'); } break;
      case 'comp': if (o && !o.compKnown) { o.compKnown = true; out.push('You now know the field of competitors.'); } break;
      case 'qboost': if (o) { o.qualityBoost = Math.min(12, (o.qualityBoost || 0) + v); out.push(`The proposal will start with +${fmt(v)} quality.`); } break;
      case 'qual': if (p) { p.quality = Math.min(100, Math.round((p.quality + v) * 10) / 10); out.push(`Quality on ${p.opp.title} +${fmt(v)} (now ${Math.round(p.quality)}).`); } break;
      case 'prog': if (p && !p.submitted) { p.progress = Math.min(100, p.progress + v); out.push(`Progress on ${p.opp.title} +${fmt(v)}% (now ${Math.round(p.progress)}%).`); } break;
      case 'cpars': if (c) { liftCpars(c, v); out.push(`${c.title}: +${fmt(meetCpars(c))} on the CPARS score for the next 30 days.`); } break;
      case 'cparsAll': for (const x of S.contracts as Contract[]) if (!x.terminated) liftCpars(x, v); out.push(`+${fmt(v)} on every contract's CPARS score for the next 30 days.`); break;
      case 'rep': addRep(v); out.push(`Reputation +${fmt(v)}.`); break;
      case 'lib': if (mult >= 0.5 && S.library < B.proposal.libraryMax) { S.library = Math.min(B.proposal.libraryMax, S.library + 1); out.push('One more reusable section in the proposal library.'); } break;
      case 'burn': if (you && S.wb) { S.wb.burn = Math.max(0, S.wb.burn - v); out.push(`Your burnout eased by ${fmt(v)}.`); } break;
      case 'collect': { let n = 0; const d = Math.max(1, Math.round(v)); for (const x of (S.arq || [])) if (x.due > S.day + d && x.due <= S.day + 14 && !x.mc) { x.due -= d; x.mc = 1; n++; } if (n) out.push(`${n} invoice${n > 1 ? 's' : ''} will be paid ${d} day${d > 1 ? 's' : ''} sooner.`); break; }
      case 'reqs': { const rs = T.about === 'req' ? S.reqs.filter((r: any) => r.id === m.tg) : S.reqs.slice(0, 8); for (const r of rs) r.acc += v; if (rs.length) out.push(`${rs.length} requisition${rs.length > 1 ? 's' : ''} will pull applicants faster.`); break; }
      case 'known': { const r = S.reqs.find((x: any) => x.id === m.tg); if (r) { let n = 0; for (const a of r.applicants) if (!a.known) { a.known = true; n++; } out.push(n ? `${n} applicant${n > 1 ? 's' : ''} screened: you now see their real skill.` : 'Every applicant was already screened.'); } break; }
      case 'fill': { const b0 = S.employees.filter((e: Person) => e.assign === 'bench').length; rebalanceStaff(true); const moved = b0 - S.employees.filter((e: Person) => e.assign === 'bench').length; out.push(moved > 0 ? `${moved} ${moved === 1 ? 'person' : 'people'} moved off the bench into open seats.` : 'Nobody on the bench fits an open seat.'); break; }
      case 'contacts': S.contacts = (S.contacts || 0) + Math.max(1, Math.round(v)); out.push(`Network +${Math.max(1, Math.round(v))}.`); break;
      case 'save': { const fee = Object.keys(VENDORS).filter(vendorOn).reduce((a, id) => a + vendorCost(id), 0), cr = Math.round(fee * v); if (cr > 0) { post(S, { d: S.day, a: 'overhead', pl: cr, cash: cr, m: 'Vendor credit after review' }); out.push(`Vendors credited back ${money(cr)}.`); } break; }
      default: if (k.startsWith('xp.') && you) { const sk = (k === 'xp.low' ? (Object.keys(S.player.skills) as SkillId[]).sort((a, b) => S.player.skills[a] - S.player.skills[b])[0] : k.slice(3)) as SkillId; gainXP(sk, v); out.push(`${fmt(v)} experience in ${SKILL_NAMES[sk].toLowerCase()}.`); }
    }
  }
  if (over.length) { for (const e of over) e.morale = clamp(e.morale - 1.5, 0, 100); out.push(`Meeting overload: ${over.length === 1 ? over[0].name + ' has' : over.length + ' people have'} sat in more than ${OVERLOAD} hours of meetings this week. Morale -1.5 instead of a lift.`); }
  // working time: corporate staff lose the hours tomorrow; a company-wide meeting also leaves contract staff unbilled
  for (const e of ppl) sit(e, T.h);
  if (T.who === 'all' || T.who === 'new') { const lost = Math.round(ppl.filter(e => e.assign.startsWith('c:')).reduce((a, e) => a + e.salary / 2080 * T.h, 0)); if (lost > 0) { post(S, { d: S.day, a: 'overhead', pl: -lost, cash: -lost, m: `Unbilled time: ${T.name.toLowerCase()}` }); out.push(`${money(lost)} of contract staff time went unbilled.`); } }
  const cost = meetingCost(m); if (cost > 0) { post(S, { d: S.day, a: 'ga', pl: -cost, cash: -cost, m: T.name }); out.push(`Cost ${money(cost)}.`); }
  store().cd[cdKey(m, T)] = S.day;
  return out;
}

// ---------- your calendar ----------
/** Hours on a day already taken by meetings you accepted. */
export function busyAt(d: number, h: number, dur: number, skip = '') { return store().list.some(m => m.id !== skip && m.d === d && m.st === 'acc' && h < m.h + MEETING[m.t].h && m.h < h + dur); }
export function nextSlot(from: number, dur: number, seed = '', minHour = 0): { d: number; h: number } {
  const S = G.S;
  for (let d = from; d < from + 14; d++) { if (isWeekend(d)) continue; const off = Math.floor(h01(seed + d) * SLOTS.length); for (let i = 0; i < SLOTS.length; i++) { const h = SLOTS[(i + off) % SLOTS.length]; if (h < minHour || (d === S.day && h < S.hour + 0.5)) continue; if (!busyAt(d, h, dur)) return { d, h }; } }
  return { d: from + 1, h: 10 };
}
/** Slots you can pick for a new meeting: now, later today and the next few working days. */
export function slotChoices(t: string): { d: number; h: number; label: string }[] {
  const S = G.S, T = MEETING[t], out: { d: number; h: number; label: string }[] = [], min = T.req?.after || 0, hrs = min ? [16, 17, 18] : SLOTS;
  const nowH = Math.ceil(S.hour * 4) / 4;
  if (!isWeekend(S.day) && nowH >= Math.max(7, min) && nowH + T.h <= 21 && !S.busy) out.push({ d: S.day, h: nowH, label: 'Now' });
  for (let d = S.day; out.length < 16 && d < S.day + 9; d++) { if (isWeekend(d)) continue; for (const h of hrs) if ((d > S.day || h > S.hour + 0.4) && !busyAt(d, h, T.h)) out.push({ d, h, label: `${d === S.day ? 'Today' : dateLabel(d, { weekday: 'short', month: 'short', day: 'numeric' })}, ${clockLabel(h)}` }); }
  return out;
}
function add(m: Omit<Meeting, 'id'>): Meeting { const st = store(), x = { id: 'g' + (++st.n).toString(36), ...m } as Meeting; x.n = attendees(x).length; st.list.push(x); return x; }
/** Call a meeting yourself. Returns an error or ''. */
export function scheduleMeeting(pk: Pick & { d: number; h: number }): string {
  const S = G.S, T = MEETING[pk.t]; const err = meetingBlock(pk); if (err) return err;
  if (isWeekend(pk.d)) return 'Meetings happen on working days.';
  if (pk.d < S.day || (pk.d === S.day && pk.h < S.hour - 0.3)) return 'That time has passed.';
  if (busyAt(pk.d, pk.h, T.h)) return 'You already have a meeting then.';
  const cost = meetingCost(pk); if (cost > S.cash) return `It costs ${money(cost)}. Not enough cash.`;
  const m = add({ t: pk.t, d: pk.d, h: pk.h, by: 'you', st: 'acc', w: T.who === 'one' || T.who === 'some' ? (pk.who || []).slice(0, 12) : undefined, team: pk.team, tg: pk.tg });
  const ext = externalOf(m);
  if (ext) { const s = sender(ext); sendMail({ t: 'invr', f: ext, inv: m.id, th: 'inv:' + m.id, r: 'ok', h: Math.min(18, S.hour + 0.3) }); toast(`${s.name} accepted: ${T.name}, ${when(m)}`); }
  changed(); return '';
}
export const joinable = (m: Meeting) => { const S = G.S, T = MEETING[m.t]; return m.st === 'acc' && m.d === S.day && S.hour >= m.h - 0.26 && S.hour <= m.h + Math.max(0.5, T.h); };
/** Walk into a meeting you accepted. Costs the energy and the time, then the effects land. */
export function joinMeeting(id: string): string {
  const S = G.S, m = meetingById(id); if (!m) return 'That meeting is gone.';
  const T = MEETING[m.t];
  if (m.st !== 'acc') return 'Nothing to join.';
  if (!joinable(m)) return m.d === S.day && S.hour < m.h ? `It starts at ${clockLabel(m.h)}.` : 'That meeting is over.';
  const blk = meetingBlock(m); if (blk) { m.st = 'dec'; m.out = `Cancelled: ${blk}`; changed(); return m.out; }
  const cost = meetingCost(m); if (cost > S.cash) return `It costs ${money(cost)}. Not enough cash.`;
  const fresh = freshness(m), err = adminTask(T.name, Math.round(T.e * (1 - appBoost('meet.sched'))), T.h); if (err) return err;
  const late = Math.round((S.hour - m.h) * 60), punct = late <= 5 ? 1.05 : late > 15 ? Math.max(0.7, 1 - late / 200) : 1;
  const out = apply(m, T, fresh * punct, true);
  if (punct > 1) out.push('You were on time, and people noticed.'); else if (punct < 1) out.push(`You walked in ${late} minutes late, so it landed a little softer.`);
  if (fresh < 0.99) out.unshift(fresh <= 0.05 ? 'Too soon after the last one: it changed almost nothing.' : `Held again before the ${T.cd}-day cooldown was up: ${Math.round(fresh * 100)}% of the usual effect.`);
  m.st = 'done'; m.out = out.join(' ') || 'Nothing changed.';
  log(`${T.name}${m.by !== 'you' ? ` with ${sender(m.by).name}` : ''}: ${m.out}`, 'good');
  changed(); return '';
}
/** Answer an invitation: 'acc', 'dec', 'prop' (propose a new time) or 'del' with the id of the person you send. */
export function respondInvite(id: string, how: 'acc' | 'dec' | 'prop' | 'del', eid = ''): string {
  const S = G.S, m = meetingById(id); if (!m) return 'That invitation is gone.';
  const T = MEETING[m.t], s = sender(m.by);
  if (m.st !== 'inv' && !(m.st === 'acc' && how !== 'acc') && !(m.st === 'del' && how !== 'del')) return 'Already answered.';
  if (m.d < S.day || (m.d === S.day && m.h + T.h < S.hour)) return 'That time has passed.';
  if (how === 'acc') { if (busyAt(m.d, m.h, T.h, m.id)) return 'You already have a meeting then. Propose a new time or send someone else.'; m.st = 'acc'; delete m.del; }
  else if (how === 'dec') {
    m.st = 'dec'; delete m.del; m.out = 'You declined.';
    if (m.by.startsWith('o:')) { addRel(m.by.slice(2), -0.5); m.out += ` ${s.name} noted it (relationship -0.5).`; }
    else if (m.by.startsWith('p:')) { addPrel(m.by.slice(2), -0.5); m.out += ` ${s.name} noted it (relationship -0.5).`; }
  } else if (how === 'prop') {
    if ((m as any).moved >= 2) return `${s.name} has already moved this twice. Accept, decline or send someone.`;
    const sl = nextSlot(Math.max(S.day, m.d) + 1, T.h, m.id, T.req?.after || 0); m.d = sl.d; m.h = sl.h; m.st = 'acc'; delete m.del; (m as any).moved = ((m as any).moved || 0) + 1;
    sendMail({ t: 'invr', f: m.by, inv: m.id, th: 'inv:' + m.id, r: 'moved', h: Math.min(18.5, S.hour + 0.4) });
  } else {
    const e = emp(eid); if (!e) return 'Pick who goes.';
    if (attendees(m).includes(e) && T.who === 'one') return `${e.name} is the person this meeting is with.`;
    m.st = 'del'; m.del = e.id;
  }
  changed(); return '';
}
export function cancelMeeting(id: string): string {
  const m = meetingById(id); if (!m || m.by !== 'you' || (m.st !== 'acc' && m.st !== 'del')) return 'Nothing to cancel.';
  delete m.del;
  m.st = 'dec'; m.out = 'You cancelled it.'; changed(); return '';
}
/** Resolve what the clock has passed: delegated meetings are held by the person you sent; accepted ones you skipped are missed. */
export function meetingClock() {
  const S = G.S, list = store().list; let any = false;
  for (const m of list) {
    const T = MEETING[m.t]; if (!T) { m.st = 'done'; continue; }
    const over = m.d < S.day || (m.d === S.day && S.hour > m.h + Math.max(0.5, T.h) + 0.01);
    if (!over) continue;
    if (m.st === 'del') {
      const e = emp(m.del || ''); any = true;
      if (!e || meetingBlock(m)) { m.st = 'dec'; m.out = e ? 'Cancelled: it no longer applied.' : 'Nobody went: the person you sent has left the company.'; continue; }
      const fit = delegateFit(e, T), fresh = freshness(m), out = apply(m, T, fresh * fit, false);
      sit(e, T.h);
      m.st = 'done'; m.out = `${e.name} went in your place and got ${Math.round(fit * 100)}% of what you would have. ${out.join(' ')}`;
      sendMail({ t: 'invr', f: 'e:' + e.id, inv: m.id, th: 'inv:' + m.id, r: 'cover', d: m.d, h: Math.min(19, m.h + T.h + 0.2) });
    } else if (m.st === 'acc') {
      any = true; m.st = 'miss';
      const ppl = attendees(m);
      if (m.by.startsWith('o:') || externalOf(m).startsWith('o:')) { const of = (m.by.startsWith('o:') ? m.by : externalOf(m)).slice(2); addRel(of, -3); m.out = `You did not show. ${buyer(of)?.short || 'The customer'} noticed: relationship -3.`; }
      else if (m.by.startsWith('p:') || externalOf(m).startsWith('p:')) { const co = (m.by.startsWith('p:') ? m.by : externalOf(m)).slice(2); addPrel(co, -3); m.out = `You did not show. ${co} noticed: relationship -3.`; }
      else { for (const e of ppl.slice(0, 40)) e.morale = clamp(e.morale - (ppl.length === 1 ? 3 : 1), 0, 100); m.out = `You did not show. Morale ${ppl.length === 1 ? '-3 for ' + ppl[0].name : '-1 for the ' + Math.min(40, ppl.length) + ' people who waited'}.`; }
      log(`Missed meeting: ${T.name}. ${m.out}`, 'bad'); toast(`You missed ${T.name}`, 'bad');
    } else if (m.st === 'inv') { m.st = 'dec'; m.out = 'You never answered. It went ahead without you.'; any = true; if (m.by.startsWith('o:')) { addRel(m.by.slice(2), -0.5); m.out += ' Relationship -0.5.'; } else if (m.by.startsWith('p:')) { addPrel(m.by.slice(2), -0.5); m.out += ' Relationship -0.5.'; } }
  }
  if (any) changed();
}

// ---------- invitations from other people ----------
function invite(by: string, t: string, x: Partial<Meeting>, why: string, lead = 1) {
  const S = G.S, T = MEETING[t], sl = nextSlot(S.day + lead, T.h, by + t, T.req?.after || 0);
  const m = add({ t, d: sl.d, h: sl.h, by, st: 'inv', why, ...x });
  if (meetingBlock(m)) { store().list.pop(); return null; }
  sendMail({ t: 'inv', f: by, inv: m.id, th: 'inv:' + m.id, h: 7.5 + h01(m.id + S.day) * 2.5 });
  return m;
}
function newInvites() {
  const S = G.S as any, st = store(), day = S.day, dm = (day - 1) % 30 + 1, O = org();
  const pending = st.list.filter(m => m.st === 'inv').length; if (pending >= 5 || isWeekend(day)) return;
  let room = Math.min(2, 5 - pending);
  const has = (t: string, key: string) => st.list.some(m => m.t === t && (m.tg === key || m.by === key || (m.w || [])[0] === key) && (m.st === 'inv' || m.st === 'acc' || m.st === 'del' || day - m.d < 10));
  const due = (seed: string, every: number) => (day + Math.floor(h01(seed) * every)) % every === 0;
  const tryInv = (by: string, t: string, x: Partial<Meeting>, key: string, why: string) => { if (room <= 0 || has(t, key)) return; if (invite(by, t, x, why)) room--; };
  const live = (S.contracts as (Contract & any)[]).filter(c => !c.terminated);
  // customers
  for (const c of live) {
    const of = c.office || c.agency, by = 'o:' + of, last = c.cpars[c.cpars.length - 1];
    if (c.monthsDone === 0 && day - c.startDay <= 6) tryInv(by, 'ckick', { tg: c.id }, c.id, 'New contract: the customer wants a kickoff.');
    else if (last && last <= 2 && due('car' + c.id, 20)) tryInv(by, 'car', { tg: c.id, w: [] }, c.id, 'The last rating was below Satisfactory.');
    else if (c.months >= 24 && 12 - (c.monthsDone % 12) === 2 && c.monthsDone < c.months - 2 && monthDay(12)) tryInv(by, 'option', { tg: c.id }, c.id, 'The option decision is two months out.');
    else if (due('cu' + c.id, Math.max(45, live.length * 6))) { const k = h01('ck' + c.id + day); tryInv(by, k < 0.5 ? 'checkin' : k < 0.8 ? 'ipr' : 'qbr', { tg: c.id, w: [] }, c.id, 'A routine review from the customer.'); }
  }
  // partners who know you
  for (const co of Object.keys(S.partners || {})) if (prel(co) >= 15 && due('pt' + co, 50)) tryInv('p:' + co, 'teamcall', { tg: co }, co, 'They want to stay in touch.');
  // proposal leads: readouts after a color team, a kickoff for a fresh proposal
  for (const p of S.props as (Proposal & any)[]) {
    if (p.submitted) continue; const e = leadPerson(p, 'prop'); if (!e) continue;
    const crew = [e.id, ...((p.crew || []) as string[])].slice(0, 6);
    const rv = ['gold', 'red', 'pink'].find(k => (p.reviews || []).includes(k) && !st.cd[`${k}|${p.id}`]);
    if (rv) tryInv('e:' + e.id, rv, { tg: p.id, w: crew }, p.id, `The ${rv} team is done and the findings need you.`);
    else if (p.progress < 15 && p.opp.tier !== 'micro' && !st.cd[`kickoff|${p.id}`]) tryInv('e:' + e.id, 'kickoff', { tg: p.id, w: crew }, p.id, 'A new proposal is starting.');
  }
  // your leads
  const top = (ws: string) => O.lead.get(ws) || O.groups.get(ws)?.[0];
  const bd = top('bd'); if (bd && day % 14 === 2 && S.opps.filter((o: Opp) => o.tracked).length >= 2) tryInv('e:' + bd.id, 'pipeline', { team: 'bd' }, 'e:' + bd.id, 'Their regular pipeline review.');
  const fin = top('finance'); if (fin && monthDay(3) && S.months.length) tryInv('e:' + fin.id, 'close', { team: 'finance' }, 'e:' + fin.id, 'The month just closed.');
  const hr = top('hr'); if (hr) {
    const low = (S.employees as Person[]).filter(e => e.morale < 38 && e !== hr).sort((a, b) => a.morale - b.morale)[0];
    if (low && due('st' + low.id, 30)) tryInv('e:' + hr.id, 'stay', { w: [low.id] }, low.id, `${low.name}'s morale is ${Math.round(low.morale)}. HR asks you to talk to them.`);
    if (monthDay(15) && Math.floor((day - 1) / 30) % 3 === 0 && S.employees.length >= 8) tryInv('e:' + hr.id, 'allhands', {}, 'e:' + hr.id, 'HR suggests the quarterly all-hands.');
  }
  // program managers on your largest contracts ask for the monthly review
  for (const c of live.slice().sort((a, b) => b.annual - a.annual).slice(0, 3)) { const pm = (O.groups.get('c:' + c.id) || []).find(e => e.fn === 'pm' && canDirect(e)); if (pm && monthDay(10 + Math.floor(h01('pm' + c.id) * 8))) tryInv('e:' + pm.id, 'pmr', { tg: c.id, w: [pm.id] }, c.id, 'The monthly review with the customer.'); }
  // direct reports ask for a one-on-one every five weeks or so
  for (const e of S.employees as Person[]) { if (room <= 0) break; if (!O.mgr.get(e.id) && due('one' + e.id, 35)) tryInv('e:' + e.id, 'one', { w: [e.id] }, e.id, 'They asked for time with you.'); }
}

// ---------- meetings your leads hold on their own ----------
const STAFF_MEET: Record<string, [string, number, string]> = { bd: ['pipeline', 1, 'Pipeline sync'], prop: ['storyboard', 0.75, 'Proposal sync'], recruit: ['recsync', 0.5, 'Recruiting sync'], finance: ['cashcall', 0.5, 'Collections call'], hr: ['one', 0.5, 'HR one-on-one'], contracts: ['compliance', 0.5, 'Compliance check'], ops: ['officeplan', 0.5, 'Operations sync'] };
function planStaffWeek() {
  const S = G.S, O = org();
  for (const [a, g] of O.groups) {
    const l = O.lead.get(a); if (!l || !canDirect(l) || g.length < 3) continue;
    const sm = a.startsWith('c:') ? ['delsync', 0.5, 'Team sync'] as [string, number, string] : STAFF_MEET[a]; if (!sm) continue;
    const off = Math.floor(h01('sw' + a + S.day) * 5), d = S.day + off; if (isWeekend(d)) continue;
    store().list.push({ id: 'g' + (++store().n).toString(36), t: sm[0], d, h: SLOTS[Math.floor(h01('sh' + a + S.day) * SLOTS.length)], by: 'e:' + l.id, st: 'staff', team: a, n: g.length });
  }
}
function holdStaff(m: Meeting) {
  const S = G.S as any, a = m.team || '', O = org(), g = O.groups.get(a) || [], l = emp(m.by.slice(2));
  m.st = 'done';
  if (!l || !g.length) { m.out = 'Did not happen: the team changed.'; return; }
  const h = a.startsWith('c:') ? 0.5 : STAFF_MEET[a]?.[1] || 0.5, f = clamp(0.5 + l.skill * 0.06, 0.5, 1.1);
  const calm = g.filter(e => meetingLoad(e) <= OVERLOAD);
  for (const e of calm) e.morale = clamp(e.morale + 0.4 * f, 0, 100);
  // contract teams sync as part of the job, so the customer still pays for the hour; corporate teams lose it
  if (!a.startsWith('c:')) for (const e of g) sit(e, h); else for (const e of g) { pt(e.id, 'mg'); pt(e.id, 'mh', h); }
  let did = '';
  if (a.startsWith('c:')) { const c = S.contracts.find((x: Contract) => x.id === a.slice(2)); if (c) { liftCpars(c, 0.03 * f); did = 'Small lift to the next CPARS score.'; } }
  else if (a === 'bd') { const t3 = (S.opps as Opp[]).filter(x => x.tracked && x.stage !== 'rfp' && x.tier !== 'vehicle').sort((x, y) => y.value - x.value).slice(0, 3); for (const x of t3) x.capture = Math.min(100, x.capture + 0.7 * f * (1 - x.capture / 120)); if (t3.length) did = `Capture +${fmt(0.7 * f)} on the three largest pursuits.`; }
  else if (a === 'prop') { const p = (S.props as Proposal[]).filter(x => !x.submitted).sort((x, y) => x.opp.due - y.opp.due)[0]; if (p) { p.progress = Math.min(100, p.progress + 1.2 * f); did = `Progress +${fmt(1.2 * f)}% on ${p.opp.title}.`; } }
  else if (a === 'recruit') { for (const r of S.reqs.slice(0, 6)) r.acc += 0.15 * f; if (S.reqs.length) did = 'Open requisitions pull applicants a little faster.'; }
  else if (a === 'finance') { let n = 0; for (const x of (S.arq || [])) if (x.due > S.day + 1 && x.due <= S.day + 10 && !x.mc) { x.due -= 1; x.mc = 1; n++; } if (n) did = `${n} invoice${n > 1 ? 's' : ''} will be paid a day sooner.`; }
  else if (a === 'hr') { const low = (S.employees as Person[]).slice().sort((x, y) => x.morale - y.morale)[0]; if (low && low.morale < 60) { low.morale = clamp(low.morale + 2 * f, 0, 100); did = `Sat down with ${low.name}: morale +${fmt(2 * f)}.`; } }
  else if (a === 'contracts') { for (const c of S.contracts as Contract[]) if (!c.terminated) liftCpars(c, 0.01 * f); did = 'Small lift to every contract\'s next CPARS score.'; }
  m.out = `${l.name} ran it with ${g.length} people. Morale +${fmt(0.4 * f)}. ${did}`.trim();
}

export function dailyMeetings() {
  const S = G.S as any;
  if (!S.employees.length && !S.contracts.length && !S.mtg) return;
  const st = store(), day = S.day;
  meetingClock();
  if (day % 7 === 1) planStaffWeek();
  for (const m of st.list) if (m.st === 'staff' && m.d <= day) holdStaff(m);
  newInvites();
  // tidy up: old meetings leave the calendar, spent cooldowns are dropped
  if (st.list.length > 40 || day % 7 === 0) st.list = st.list.filter(m => m.d >= day - (m.by.startsWith('e:') && m.st === 'done' && !m.w && m.team ? 7 : 21) || m.st === 'inv' || m.st === 'acc' || m.st === 'del');
  if (day % 30 === 0) for (const k in st.cd) { const T = MEETING[k.slice(0, k.indexOf('|'))]; if (!T || day - st.cd[k] > Math.min(400, T.cd) + 5) { if (!T || T.cd < 900 || day - st.cd[k] > 400) delete st.cd[k]; } }
}

// ---------- mail ----------
const title = (m: Meeting) => { const T = MEETING[m.t], tg = aboutName(m); return T.name + (tg ? `: ${tg}` : ''); };
export function aboutName(m: Pick): string {
  const T = MEETING[m.t], S = G.S; if (!T || !m.tg) return '';
  switch (T.about) { case 'pursuit': return S.opps.find(o => o.id === m.tg)?.title || ''; case 'proposal': return S.props.find(p => p.id === m.tg)?.opp.title || ''; case 'contract': return S.contracts.find(c => c.id === m.tg)?.title || ''; case 'req': return S.reqs.find(r => r.id === m.tg)?.title || 'requisition'; case 'office': return buyer(m.tg)?.short || ''; case 'partner': return m.tg; }
  return '';
}
export const meetingTitle = title;
export const STATUS_TEXT: Record<string, string> = { inv: 'Waiting for your answer', acc: 'Accepted', dec: 'Declined', del: 'Someone is going for you', done: 'Held', miss: 'Missed', staff: 'Team meeting' };
mailRenderer('inv', (m: SimMail) => {
  const x = meetingById(m.inv); if (!x) return { subj: 'Invitation (expired)', body: 'This invitation is no longer on the calendar.', cat: 'invites' };
  const T = MEETING[x.t], n = attendees(x).length;
  return { subj: `Invitation: ${title(x)}`, cat: 'invites', body: `${x.why || 'Can you make this?'}\n\nWhen\n${when(x)}, ${T.h} hour${T.h === 1 ? '' : 's'}.\n\nWho\n${[sender(x.by).name, n ? `${n} of your people` : '', 'you'].filter(Boolean).join(', ')}.\n\nIf you attend\nCosts ${T.e} energy. Effects: ${effectLines(T).join('; ')}.` + (x.out ? `\n\nOutcome\n${x.out}` : '') };
});
mailRenderer('invr', (m: SimMail) => {
  const x = meetingById(m.inv); if (!x) return { subj: 'Meeting update', body: 'This meeting is no longer on the calendar.', cat: 'invites' };
  const T = MEETING[x.t];
  if (m.r === 'ok') return { subj: `Accepted: ${title(x)}`, body: `That works. See you ${when(x)}.`, cat: 'invites' };
  if (m.r === 'moved') return { subj: `New time: ${title(x)}`, body: `No problem. I moved it to ${when(x)}.`, cat: 'invites' };
  return { subj: `Notes: ${title(x)}`, body: `I covered the ${T.name.toLowerCase()} for you.\n\nOutcome\n${x.out || ''}`, cat: 'invites' };
});
/** Meetings on a day, earliest first. */
export const meetingsOn = (d: number) => store().list.filter(m => m.d === d).sort((a, b) => a.h - b.h);
export const personMeetings = (id: string) => store().list.filter(m => (m.w || []).includes(id) || m.by === 'e:' + id || m.del === id);
