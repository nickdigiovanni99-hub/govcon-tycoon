// The game-side of the fake Internet: the few things the web sites do that no other system already did.
// - Entity Registry: your federal registration runs for a year and has to be renewed. A contracts or office
//   person renews it for you; otherwise it is on you, and a lapsed registration blocks new bids.
// - AwardLedger: look up who holds the work behind a pursuit (the same fact a competition study or a meeting gives).
// - Rolodeck: a connection request nudges a relationship a little, with a cooldown per person and a daily cap.
// - Forkful: lunch at your desk, a little energy for cash, twice a day at most.
// - The Beltway Ledger keeps back issues.
import { G, log, toast, money, changed, dateLabel } from './ctx';
import { post } from '../core/ledger';
import { BUYERS, PRIMES } from '../config/content';
import { wsCount } from './derived';
import { adminTask } from './actions';
import { addRel, rel, field, buyer } from './opps';
import { addPrel, prel, profileOf } from './partners';
import { payPersonal } from './money';
import { weeklyNews } from './news';
import { teamLog } from './leads';
import { familyTop, appUsage, appCredit } from './apps';

interface WebState { regExp?: number; warn?: number; conn: Record<string, number>; connDay?: number; connN?: number; lunchDay?: number; lunchN?: number; news: any[]; marks?: string[]; looked?: number }
function ws(): WebState { const S = G.S as any; const w = (S.web ||= { conn: {}, news: [] }); w.conn ||= {}; w.news ||= []; return w; }

// ---------- registration and renewal ----------
export const REG_TERM = 365, REG_RENEW = { e: 3, h: 0.5 };
/** Day the registration expires. Old saves and new registrations get a full year from the first look. */
export function regExpires() { const S = G.S, w = ws(); if (!S.registered) return 0; if (!w.regExp) w.regExp = S.day + REG_TERM; return w.regExp; }
export const regLapsed = () => !!G.S.registered && G.S.day > regExpires();
export const regDaysLeft = () => regExpires() - G.S.day;
/** Why you cannot bid because of the registration, or ''. */
export function regBlock() { return regLapsed() ? 'Your federal registration lapsed. Renew it on the Entity Registry site (Skiff browser).' : ''; }
/** Renewals open 60 days before the expiry date. */
export function renewReg(byStaff = false): string {
  const S = G.S, w = ws(); if (!S.registered) return 'Register first.';
  if (regDaysLeft() > 60) return `Renewals open 60 days before the expiry date (${dateLabel(regExpires(), { month: 'short', day: 'numeric', year: 'numeric' })}).`;
  if (!byStaff) { const e = adminTask('Renewing your registration', REG_RENEW.e, REG_RENEW.h); if (e) return e; }
  const was = regLapsed();
  w.regExp = Math.max(S.day, regExpires()) + REG_TERM; w.warn = 0;
  if (!byStaff) log(`You renewed your federal registration${was ? ' after it had lapsed' : ''}. It is good until ${dateLabel(w.regExp, { month: 'short', day: 'numeric', year: 'numeric' })}.`, 'good');
  changed(); return '';
}

// ---------- award lookups ----------
export const LOOKUP = { e: 4, h: 0.75 };
/** Free and instant with the Pro market-intelligence subscription. */
export const lookupFree = () => (familyTop('intel')?.rank || 0) >= 2;
export function awardLookup(oid: string): string {
  const S = G.S, o = S.opps.find(x => x.id === oid); if (!o) return 'That notice is gone.';
  if (o.compKnown) return 'You already know who holds this work.';
  if (!lookupFree()) { const e = adminTask('Searching award records', LOOKUP.e, LOOKUP.h); if (e) return e; }
  const f = field(o); o.compKnown = true; ws().looked = (ws().looked || 0) + 1;
  log(`AwardLedger: ${f.rival ? `${f.rival} holds the work behind ${o.title} today` : `${o.title} is new work with no incumbent`}. About ${f.n} firms are likely to bid.`, 'good');
  changed(); return '';
}

// ---------- professional network ----------
const FIRSTS = ['Dana', 'Luis', 'Karen', 'Tom', 'Anita', 'Reggie', 'Paula', 'Hugh', 'Carmen', 'Stan', 'Lila', 'Wes', 'Irene', 'Bo', 'Mona', 'Gil'];
const LASTS = ['Whitaker', 'Ortega', 'Lindqvist', 'Abara', 'Kowalski', 'Tran', 'Delgado', 'Mercer', 'Oyelaran', 'Pruitt', 'Sandoval', 'Yoon', 'Castellano', 'Hartley', 'Novak', 'Blevins'];
const JOBS = ['Program Manager', 'Contracting Officer', 'Deputy Program Manager', 'Contracting Officer\'s Representative', 'Branch Chief', 'Small Business Specialist'];
const h32 = (s: string, k = 7) => { let h = k; for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return h; };
export interface Contact { id: string; kind: 'gov' | 'exec'; name: string; title: string; org: string; rel: number; office?: string; co?: string }
/** Your customer contact at a buying office: a stable made-up person. You have met them once the relationship is 10 or more. */
export function officeContact(office: string): Contact {
  const b = BUYERS.find(x => x.id === office)!, h = h32(office), h2 = h32(office, 13);
  return { id: 'g:' + office, kind: 'gov', name: `${FIRSTS[h % FIRSTS.length]} ${LASTS[h2 % LASTS.length]}`, title: JOBS[(h >>> 5) % JOBS.length], org: b.name, rel: rel(office), office };
}
export function execContact(co: string): Contact { const p = profileOf(co)!; return { id: 'x:' + co, kind: 'exec', name: p.exec, title: p.title, org: co, rel: prel(co), co }; }
export const MET_REL = 10;
/** People you have met: partner executives you have a relationship with and contacts at offices that know you. */
export function contactsMet(): Contact[] {
  const out: Contact[] = [];
  for (const co of PRIMES as string[]) if (prel(co) > 0) out.push(execContact(co));
  for (const b of BUYERS) if (rel(b.id) >= MET_REL) out.push(officeContact(b.id));
  return out.sort((a, b) => b.rel - a.rel);
}
export const CONNECT = { e: 2, h: 0.25, every: 21, perDay: 3, gov: 1, exec: 1.5 };
export function connectBlock(id: string): string {
  const S = G.S, w = ws();
  const last = w.conn[id]; if (last != null && S.day - last < CONNECT.every) return `You pinged them ${S.day - last} day${S.day - last === 1 ? '' : 's'} ago. Give it until ${dateLabel(last + CONNECT.every, { month: 'short', day: 'numeric' })}.`;
  if (w.connDay === S.day && (w.connN || 0) >= CONNECT.perDay) return `${CONNECT.perDay} messages a day is plenty. More than that reads as spam.`;
  return '';
}
/** People you both know: grows with your contacts and with the relationship. Stable per person. */
export function mutuals(c: Contact) { return Math.max(0, Math.min(40, Math.round(c.rel / 6 + G.S.contacts / 5 + (h32(c.id) % 4) - 1))); }
export function connect(id: string): string {
  const S = G.S, w = ws(), why = connectBlock(id); if (why) return why;
  const c = id.startsWith('x:') ? execContact(id.slice(2)) : officeContact(id.slice(2));
  const e = adminTask('Writing a note on Rolodeck', CONNECT.e, CONNECT.h); if (e) return e;
  w.conn[id] = S.day; if (w.connDay !== S.day) { w.connDay = S.day; w.connN = 0; } w.connN = (w.connN || 0) + 1;
  if (c.kind === 'exec') addPrel(c.co!, CONNECT.exec); else addRel(c.office!, CONNECT.gov);
  log(`You sent ${c.name} (${c.org}) a short note on Rolodeck. A small nudge to the relationship.`);
  changed(); return '';
}

// ---------- lunch delivery ----------
export const LUNCH: { id: string; name: string; note: string; cost: number; energy: number }[] = [
  { id: 'wrap', name: 'Turkey wrap and an apple', note: 'Sensible. Nobody will remember it, including you.', cost: 13.5, energy: 8 },
  { id: 'bowl', name: 'Grain bowl with chicken', note: 'The lunch of someone with a color team at 2.', cost: 17.25, energy: 11 },
  { id: 'pho', name: 'Large pho, extra noodles', note: 'Arrives hot. Eat it away from the keyboard.', cost: 19, energy: 13 },
  { id: 'cap', name: 'The Continuing Resolution', note: 'Yesterday\'s special, again, at the same price.', cost: 9.75, energy: 5 },
];
export const LUNCH_CAP = 2, LUNCH_H = 0.25;
export const lunchLeft = () => { const w = ws(); return w.lunchDay === G.S.day ? Math.max(0, LUNCH_CAP - (w.lunchN || 0)) : LUNCH_CAP; };
export function orderLunch(id: string): string {
  const S = G.S, w = ws(), m = LUNCH.find(x => x.id === id); if (!m) return 'Not on the menu.';
  if (!lunchLeft()) return 'Two deliveries a day is the limit. The courier knows your name already.';
  if (S.energy >= S.maxEnergy - 0.5) return 'You are not hungry: your energy is already full.';
  const fee = Math.round((m.cost + 3.99) * 100) / 100;
  const e = adminTask('Eating at your desk', 0, LUNCH_H); if (e) return e;
  if (!payPersonal(fee, 'Forkful: ' + m.name)) return 'Not enough cash.';
  if (w.lunchDay !== S.day) { w.lunchDay = S.day; w.lunchN = 0; } w.lunchN = (w.lunchN || 0) + 1;
  const gain = Math.min(m.energy, S.maxEnergy - S.energy); S.energy += gain;
  log(`Forkful delivered: ${m.name.toLowerCase()} (${money(fee)} with delivery). Energy +${Math.round(gain)}.`);
  changed(); return '';
}

// ---------- news archive and bookmarks ----------
export const newsArchive = () => ws().news as { week: number; day: number; lead: any; briefs: any[] }[];
export const DEFAULT_MARKS = ['opportunities.fed', 'awards.fed', 'beltwayledger.web', 'hireharbor.web', 'rolodeck.web', 'tidalbasin.bank', 'forkful.web'];
export function bookmarks(): string[] { const w = ws(); return (w.marks ||= DEFAULT_MARKS.slice()); }
export function toggleBookmark(url: string) { const m = bookmarks(), i = m.indexOf(url); if (i >= 0) m.splice(i, 1); else if (m.length < 12) m.push(url); }

// ---------- daily ----------
export function dailyWeb() {
  const S = G.S, w = ws();
  if ((S.day - 1) % 7 === 0 && S.day > 1) { const n = weeklyNews(); w.news.unshift({ week: n.week - 1, day: S.day - 1, lead: n.lead, briefs: n.briefs }); if (w.news.length > 12) w.news.length = 12; }
  if (!S.registered) return;
  const left = regDaysLeft();
  if (left <= 45 && left >= 0 && wsCount('contracts') + wsCount('ops') >= 0.5) {
    renewReg(true);
    teamLog(`Your ${wsCount('contracts') >= 0.5 ? 'contracts' : 'office'} staff renewed the company's federal registration. Good for another year.`, null, 'good');
    return;
  }
  if (left === 30 || left === 7) { log(`Your federal registration expires in ${left} days. Renew it on the Entity Registry site, or hire a contracts or office administrator who does it for you.`, 'bad'); toast(`Registration expires in ${left} days`, 'bad'); }
  if (left === -1) { log('Your federal registration lapsed. You cannot submit new bids until you renew it on the Entity Registry site.', 'bad'); toast('Federal registration lapsed', 'bad'); }
}
