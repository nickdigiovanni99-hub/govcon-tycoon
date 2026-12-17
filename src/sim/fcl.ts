// Facility clearance (FCL), the security program and security violations.
//
// A facility clearance lets the company itself hold classified contracts: perform classified work at your office,
// bid the classified opportunities that require one, sponsor personnel clearances on its own, and keep cleared
// people in access between contracts. It can't be applied for: a customer (or a prime, for a subcontract) sponsors
// it from a classified opportunity you are pursuing. Then DCSA processes it over months, and the clock only runs
// while you have a facility security officer and your key management personnel (you, the C-suite and co-founders)
// hold clearances at the facility's level. Outside investors bring a FOCI review, and a large outside stake needs a
// mitigation agreement before it can finish.
//
// Once granted: an insider-threat program (required), an annual DCSA review, and rare security violations that cost
// reputation, a customer relationship and sometimes a person's clearance. Three in a year, or a serious one with no
// insider-threat program, invalidate the facility clearance for 90 days. It comes back once the program is in order.
import { G, log, toast, money, modal } from './ctx';
import { post } from '../core/ledger';
import type { Opp, Person } from '../core/state';
import { CLR_NAME, clrRank, type ClrLvl } from '../config/lcats';
import { effLevel, hasFso, oppReq, playerClr, secOf, startInvestigation, hs32, cancelInvestigation, TIMELINE, clrSpeed } from './clearance';
import { addRep } from './derived';
import { addRel, rel, buyer } from './opps';
import { prel } from './partners';
import { capTable } from './cofounders';
import { hasAmenity } from './amenities';

export interface Viol { d: number; t: string; sev: 1 | 2; who?: string }
export interface Fcl {
  st: 'none' | 'process' | 'granted' | 'invalid'; lvl: ClrLvl; sponsor?: string; opp?: string; start?: number; need?: number; prog?: number;
  foci?: 'none' | 'review' | 'mitigate' | 'done'; fociDays?: number; itp?: boolean; itpSince?: number; viol: Viol[]; inv?: number; granted?: number; review?: number;
  last?: { d: number; r: string }; pcl?: { t: ClrLvl; fday: number }; asked?: Record<string, number>;
}
export const fcl = (): Fcl => { const S: any = G.S; return (S.fcl ||= { st: 'none', lvl: 'none', viol: [] }); };
export const fclGranted = () => fcl().st === 'granted';
export const fclLevel = (): ClrLvl => fclGranted() ? fcl().lvl : 'none';
export const FCL_NAME = { none: 'No facility clearance', process: 'In process', granted: 'Granted', invalid: 'Invalidated' };
/** Key management personnel: you, the C-suite and co-founders, and the FSO. */
export const isKmp = (e: Person) => e.level === 'c' || !!(e as any).cof;
export const kmpList = () => G.S.employees.filter(isKmp);

/** Secure space at your office for classified work: a closed area covers Secret and Top Secret, TS/SCI needs a SCIF. */
export function hasSpace(l: ClrLvl) { return l === 'sci' ? hasAmenity('scif') : clrRank(l) >= clrRank('s') ? hasAmenity('scif') || hasAmenity('closed') : true; }

// ---------- old saves ----------
let initFor: any = null;
function ensureFcl() {
  const S: any = G.S; if (initFor === S) return; initFor = S; const f = fcl();
  // a save from before facility clearances existed, with a security officer and a cleared staff, already ran as a cleared facility
  if (!S.fclv) { S.fclv = 1; if (f.st === 'none' && S.employees.some((e: Person) => e.fn === 'fso') && S.employees.filter((e: Person) => e.clearance !== 'None').length >= 3) { f.st = 'granted'; f.lvl = S.employees.some((e: Person) => e.clearance === 'TS/SCI') ? 'ts' : 's'; f.granted = S.day; f.review = S.day + 200; f.itp = true; f.itpSince = S.day; f.foci = 'done'; } }
}

// ---------- sponsorship ----------
/** Why this opportunity can't sponsor a facility clearance today, or ''. */
export function sponsorBlock(o: Opp): string {
  const f = fcl(), r = oppReq(o);
  if (clrRank(r.clr) < clrRank('s')) return 'Only a classified opportunity can sponsor a facility clearance.';
  if (f.st === 'process') return 'Your facility clearance is already in process.';
  if (f.st === 'invalid') return 'Your facility clearance is invalidated. Fix the security program first.';
  const want: ClrLvl = r.clr === 'sci' ? 'ts' : r.clr;
  if (f.st === 'granted' && clrRank(f.lvl) >= clrRank(want)) return `You already hold a ${CLR_NAME[f.lvl]} facility clearance.`;
  if (f.asked && f.asked[o.id] && G.S.day - f.asked[o.id] < 60) return 'They turned you down recently. Build the relationship and ask again in two months.';
  if (G.S.energy < 10) return 'You need 10 energy.';
  return '';
}
/** How likely the customer (or prime) is to sponsor you, 0 to 1. */
export function sponsorOdds(o: Opp) {
  const r = o.prime ? prel(o.prime) : rel(o.office);
  return Math.max(0.05, Math.min(0.95, 0.15 + r / 60 + (o.capture || 0) / 200 + (oppReq(o).fcl ? 0.15 : 0)));
}
export function requestFcl(oppId: string): string {
  ensureFcl();
  const S = G.S, o = S.opps.find(x => x.id === oppId) || S.props.find(p => p.opp.id === oppId)?.opp; if (!o) return 'That opportunity is gone.';
  const why = sponsorBlock(o); if (why) return why;
  S.energy -= 10;
  const f = fcl(), who = o.prime || buyer(o.office).short, p = sponsorOdds(o);
  if (hs32(o.id + S.day, 41) / 4294967296 >= p) { (f.asked ||= {})[o.id] = S.day; log(`${who} declined to sponsor a facility clearance for ${S.player.company} on ${o.title}. A warmer relationship or more capture work helps.`, 'bad'); return ''; }
  const want: ClrLvl = oppReq(o).clr === 'sci' ? 'ts' : oppReq(o).clr, upgrade = f.st === 'granted';
  const outside = capTable().filter(r => r.kind === 'investor').reduce((a, r) => a + r.share, 0);
  f.foci = outside >= 0.25 ? 'mitigate' : outside > 0.005 ? 'review' : 'none'; f.fociDays = f.foci === 'none' ? 0 : f.foci === 'review' ? 45 : 90;
  Object.assign(f, { st: 'process', lvl: want, sponsor: who, opp: o.title, start: S.day, prog: 0, need: Math.round((want === 'ts' ? 270 : 180) * (0.85 + (hs32(o.id, 42) % 30) / 100) * clrSpeed()) + (f.fociDays || 0) });
  if (upgrade) (f as any).up = 1;
  log(`${who} sponsored ${S.player.company} for a ${CLR_NAME[want]} facility clearance on ${o.title}. DCSA takes about ${Math.round(f.need! / 30)} months, and only while you have a facility security officer and your key people are cleared.${f.foci !== 'none' ? ` Outside investors own ${Math.round(outside * 100)}% of the company, so there is a FOCI review${f.foci === 'mitigate' ? ' and a mitigation agreement to sign' : ''}.` : ''}`, 'good');
  toast('Facility clearance sponsored');
  return '';
}
/** What is holding the facility clearance clock, if anything. */
export function fclHolds(): string[] {
  const f = fcl(), out: string[] = []; if (f.st !== 'process') return out;
  if (!hasFso()) out.push('No facility security officer. Hire one and keep them off contract seats.');
  const lvl = f.lvl, notCleared = kmpList().filter(e => clrRank(effLevel(e)) < clrRank(lvl));
  if (clrRank(playerClr()) < clrRank(lvl)) out.push(f.pcl ? `Your own ${CLR_NAME[lvl]} clearance is in process (about ${Math.max(0, Math.ceil((f.pcl.fday - G.S.day) / 30))} months).` : `You need a ${CLR_NAME[lvl]} clearance.`);
  if (notCleared.length) out.push(`Key management personnel not cleared yet: ${notCleared.map(e => e.name).slice(0, 4).join(', ')}${notCleared.length > 4 ? ` and ${notCleared.length - 4} more` : ''}.`);
  if (f.foci === 'mitigate') out.push('Outside investors own a large stake. Sign a FOCI mitigation agreement.');
  return out;
}
export const FOCI_COST = 40000;
export function signFoci(): string {
  const S = G.S, f = fcl(); if (f.foci !== 'mitigate') return 'Nothing to sign.';
  if (S.cash < FOCI_COST) return `The lawyers and the board resolution cost ${money(FOCI_COST)}.`;
  post(S, { d: S.day, a: 'ga', pl: -FOCI_COST, cash: -FOCI_COST, m: 'FOCI mitigation agreement' });
  f.foci = 'done'; log('You signed a FOCI mitigation agreement: outside investors are walled off from classified work and get no access to it. The facility clearance clock runs again.', 'good'); return '';
}

// ---------- insider threat program ----------
export const itpMonthly = () => 1000 + 20 * G.S.employees.filter(e => effLevel(e) !== 'none').length;
export function setItp(on: boolean): string {
  const f = fcl(), S = G.S;
  if (on && !hasFso()) return 'An insider-threat program needs a facility security officer to run it.';
  f.itp = on; if (on) { f.itpSince = S.day; log(`You stood up an insider-threat program: annual training, reporting channels and a senior official. About ${money(itpMonthly())} a month.`, 'good'); }
  else log('You shut down the insider-threat program.', 'bad');
  return '';
}

// ---------- daily ----------
export function dailyFcl() {
  ensureFcl();
  const S = G.S, f = fcl();
  if (f.st === 'process') {
    // key people get sponsored by the facility clearance itself
    const lvl = f.lvl;
    if (clrRank(playerClr()) < clrRank(lvl)) {
      if (!f.pcl || f.pcl.t !== lvl) { const T = TIMELINE[lvl]; f.pcl = { t: lvl, fday: S.day + Math.round((T[2] + T[3]) / 2 * clrSpeed()) }; }
      else if (S.day >= f.pcl.fday) { S.player.clearance = lvl === 'ts' ? 'TS' : 'Secret'; delete f.pcl; log(`Your own ${CLR_NAME[lvl]} clearance came through.`, 'good'); }
    }
    for (const e of kmpList()) if (clrRank(effLevel(e)) < clrRank(lvl) && !secOf(e).p) startInvestigation(e, lvl, 'fcl');
    if (!fclHolds().length) f.prog = (f.prog || 0) + 1;
    if ((f.prog || 0) >= (f.need || 180)) {
      f.st = 'granted'; f.granted = S.day; f.review = S.day + 365; delete (f as any).up;
      addRep(3); log(`DCSA granted ${S.player.company} a ${CLR_NAME[f.lvl]} facility clearance. You can bid and perform classified work at that level, sponsor clearances yourself, and cleared staff stay in access between contracts.`, 'big');
      modal('Facility clearance granted', `${S.player.company} now holds a ${CLR_NAME[f.lvl]} facility clearance.\n\nYou can bid classified work that needs one, perform it at your office once you build a secure space, and sponsor your people's clearances yourself. Keep a facility security officer and an insider-threat program: violations can cost you the clearance.`, true);
    }
  }
  if (f.st === 'invalid' && S.day >= (f.inv || 0)) {
    if (hasFso() && f.itp) { f.st = 'granted'; log('DCSA restored your facility clearance. The security program is back in order.', 'good'); }
    else { f.inv = S.day + 30; log(`Your facility clearance stays invalidated: DCSA wants ${hasFso() ? '' : 'a facility security officer and '}${f.itp ? '' : 'an insider-threat program'} before it comes back.`.replace(' and .', '.'), 'bad'); }
  }
  if (f.itp && !hasFso()) { f.itp = false; log('Your insider-threat program stopped: nobody is left to run it. Hire a facility security officer.', 'bad'); }
  if (S.day % 30 === 0) monthlySecurity();
  if (f.st === 'granted' && S.day >= (f.review || Infinity)) annualReview();
}
function monthlySecurity() {
  const S = G.S, f = fcl();
  if (f.itp) { const c = itpMonthly(); post(S, { d: S.day, a: 'overhead', pl: -c, cash: -c, m: 'Insider-threat program' }); }
  // violations: rare, more likely with many cleared people and no security staff
  const cleared = S.employees.filter(e => clrRank(effLevel(e)) >= clrRank('s'));
  if (!cleared.length) return;
  const fsoN = S.employees.filter(e => e.fn === 'fso' && !e.assign.startsWith('c:')).length;
  const p = Math.min(0.08, cleared.length * 0.0025 * (fsoN ? 1 / Math.min(2, 1 + fsoN * 0.3) : 2) * (f.itp ? 0.5 : 1));
  if (G.rng.next() >= p) return;
  const e = G.rng.pick(cleared), sev: 1 | 2 = G.rng.chance(0.25) ? 2 : 1;
  const what = sev === 2 ? G.rng.pick(['took classified notes home in a backpack', 'moved a classified file onto an unclassified laptop (a data spill)', 'did not report contact with a foreign intelligence officer at a conference'])
    : G.rng.pick(['left a safe open overnight', 'brought a phone into the secure area', 'did not report foreign travel', 'propped the secure area door open during a delivery', 'sent a controlled document to a personal email']);
  violation(e, what, sev);
}
/** A security violation: reputation, a cleared customer's trust, maybe the person's clearance, maybe the facility clearance. */
export function violation(e: Person, what: string, sev: 1 | 2) {
  const S = G.S, f = fcl();
  f.viol.push({ d: S.day, t: `${e.name} ${what}`, sev, who: e.id }); if (f.viol.length > 20) f.viol.shift();
  addRep(sev === 2 ? -4 : -1.5);
  const c = S.contracts.find(k => !k.terminated && (e.assign === 'c:' + k.id) && (k as any).req && clrRank((k as any).req.clr) >= clrRank('s'));
  if (c) addRel(c.office || c.agency, sev === 2 ? -6 : -3);
  let lost = '';
  if (sev === 2) { const s = secOf(e); if (s.hs === 'active' || s.hs === 'eligible') { s.hs = 'lapsed'; (s.hist ||= []).push({ d: S.day, t: 'Clearance suspended after a security violation' }); e.clearance = 'None'; lost = ` ${e.name}'s clearance is suspended.`; } cancelInvestigation(e, 'security violation'); e.morale = Math.max(0, e.morale - 15); }
  const recent = f.viol.filter(v => S.day - v.d <= 365).length;
  let fc = '';
  if (f.st === 'granted' && (recent >= 3 || (sev === 2 && !f.itp))) { f.st = 'invalid'; f.inv = S.day + 90; fc = ' DCSA invalidated your facility clearance for at least 90 days: no new classified bids that need it until the program is fixed.'; }
  log(`Security violation: ${e.name} ${what}. ${hasFso() ? 'Your security officer reported it to DCSA.' : 'Nobody on staff owns security, so DCSA heard it from the customer.'}${lost}${fc}`, 'bad');
  toast('Security violation', 'bad');
}
function annualReview() {
  const S = G.S, f = fcl(), v = f.viol.filter(x => S.day - x.d <= 365), fsoN = S.employees.filter(e => e.fn === 'fso' && !e.assign.startsWith('c:')).length;
  const score = (fsoN ? 2 : 0) + (fsoN >= 2 ? 1 : 0) + (f.itp ? 2 : 0) - v.length * 1.5 - (v.some(x => x.sev === 2) ? 1 : 0);
  const r = score >= 4.5 ? 'Superior' : score >= 3 ? 'Commendable' : score >= 1.5 ? 'Satisfactory' : score >= 0 ? 'Marginal' : 'Unsatisfactory';
  f.review = S.day + 365; f.last = { d: S.day, r };
  if (r === 'Superior') addRep(2); else if (r === 'Commendable') addRep(1); else if (r === 'Marginal') addRep(-2);
  if (r === 'Unsatisfactory') { f.st = 'invalid'; f.inv = S.day + 90; }
  log(`DCSA's annual security review rated your facility ${r}.${r === 'Unsatisfactory' ? ' The facility clearance is invalidated for 90 days.' : !f.itp ? ' They want an insider-threat program.' : ''}`, r === 'Superior' || r === 'Commendable' ? 'good' : r === 'Satisfactory' ? '' : 'bad');
}

// ---------- bids ----------
/** Why you can't bid this because of the facility clearance, or ''. */
export function fclBlock(o: Opp): string {
  if (o.tier === 'vehicle' || (globalThis as any).process?.env?.CLRX === 'nofcl') return '';
  const r = oppReq(o); if (!r.fcl) return '';
  ensureFcl();
  const f = fcl(), want: ClrLvl = r.clr === 'sci' ? 'ts' : r.clr;
  if (f.st === 'invalid') return 'Your facility clearance is invalidated. Classified bids that need one wait until DCSA restores it.';
  if (f.st === 'process') return '';
  if (f.st === 'none') return `Needs a ${CLR_NAME[want]} facility clearance. Ask the customer to sponsor one (Staffing app, Facility clearance).`;
  if (clrRank(f.lvl) < clrRank(want)) return `Needs a ${CLR_NAME[want]} facility clearance; yours is ${CLR_NAME[f.lvl]}.`;
  return '';
}
/** Win chance lines from clearances and the security program. */
export function secWinLines(o: Opp): [string, number][] {
  if (o.tier === 'vehicle' || (globalThis as any).process?.env?.CLRX === 'nofcl') return [];
  const r = oppReq(o), out: [string, number][] = []; if (clrRank(r.clr) < clrRank('s')) return out;
  const f = fcl(), S = G.S;
  if (r.fcl && f.st === 'process') out.push(['Your facility clearance is still in process', -6]);
  if (f.st === 'granted' && clrRank(f.lvl) >= clrRank(r.clr === 'sci' ? 'ts' : r.clr)) out.push(['Your facility clearance', 3]);
  const seats = Math.ceil(o.lcats.reduce((a, l) => a + l.n, 0)), ready = S.employees.filter(e => clrRank(effLevel(e)) >= clrRank(r.clr) && (e.assign === 'bench' || o.lcats.some(l => l.fn === e.fn))).length;
  if (seats && ready >= seats) out.push([`Cleared staff ready to start (${ready})`, 3]);
  const v = f.viol.filter(x => S.day - x.d <= 180).length;
  if (v) out.push([`Recent security violations (${v})`, -Math.min(6, v * 2)]);
  return out;
}

import { dailyClearances } from './clearance';
/** The one daily call for the security system (time.ts). */
export function dailySecurity() { dailyClearances(); dailyFcl(); }
