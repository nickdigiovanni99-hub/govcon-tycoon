// Big primes and their executives. Relationships with each prime's growth executive decide
// whether you get invited onto their teams, how much work share you get, and later mentor-protege help.
import { carImpression, carImpressionNote } from './dealer';
import { offboard } from './people';
import { addXp } from './career';
import { G, log, toast, changed, money } from './ctx';
import { qgMult } from './quickgames';
import { mealBlock, mealTake } from './meals';
import { PRIMES, FUNCTIONS, BUYERS, AGENCIES } from '../config/content';
import { post } from '../core/ledger';
import { BALANCE as B } from '../config/balance';
import { genOpp, addRel } from './opps';
import { invite } from './actions';
import { towerFor } from '../config/city';
import { hash01 } from '../core/rng';
import { titleOf, staffChanged, wsCount, wsPeople } from './derived';
import { homePrestige, homeDef, myHome } from './homes';
import { hasDiningTable } from './rooms';

export interface PrimeProfile { co: string; exec: string; title: string; likes: 'golf' | 'dinner' | 'data'; focus: string; size: string; seed: number }
const EXEC_NAMES = ['Dana Whitcombe', 'Marcus Feld', 'Priya Natarajan', 'Colin Ashby', 'Renee Castillo', 'Walt Brennan', 'Simone Achebe', 'Greg Halvorsen'];
const TITLES = ['SVP, Civilian Growth', 'VP, Defense Capture', 'Chief Growth Officer', 'VP, Strategic Partnerships', 'SVP, Health Programs', 'VP, Small Business Liaison', 'President, Federal Group', 'VP, Teaming and Alliances'];
const FOCUS = ['Army and missile defense', 'Civilian IT modernization', 'Intelligence community', 'Navy and DHS', 'Health IT at VA and HHS', 'Cyber for DoD', 'Space and NASA', 'Logistics and DLA'];
export const PRIME_PROFILES: PrimeProfile[] = PRIMES.map((co, i) => ({
  co, exec: EXEC_NAMES[i % EXEC_NAMES.length], title: TITLES[i % TITLES.length], likes: (['golf', 'dinner', 'data'] as const)[i % 3], focus: FOCUS[i % FOCUS.length],
  size: ['$9B revenue', '$6B revenue', '$14B revenue', '$7B revenue', '$3B revenue', '$5B revenue', '$6B revenue', '$2B revenue'][i % 8], seed: 9100 + i * 37,
}));
export const profileOf = (co: string) => PRIME_PROFILES.find(p => p.co === co);

export const TIERS = [
  { at: 0, name: 'Stranger', perk: 'They do not know your company.' },
  { at: 15, name: 'Acquaintance', perk: 'Takes your calls. Occasional teaming invitations.' },
  { at: 35, name: 'Trusted sub', perk: 'Invites you onto their bids with a head start and better win odds.' },
  { at: 60, name: 'Preferred partner', perk: 'Guaranteed work share: you start their pursuits with strong capture.' },
  { at: 80, name: 'Mentor', perk: 'Mentor-protege: they lend past performance on your own prime bids.' },
];
export function prel(co: string) { const S = G.S as any; return S.partners?.[co]?.rel || 0; }
export function tierOf(r: number) { let t = TIERS[0]; for (const x of TIERS) if (r >= x.at) t = x; return t; }
export function addPrel(co: string, amt: number) {
  const S = G.S as any; S.partners = S.partners || {};
  const p = S.partners[co] = S.partners[co] || { rel: 0, last: S.day, met: 0 };
  const before = tierOf(p.rel); p.rel = Math.max(0, Math.min(100, p.rel + amt * (amt > 0 ? 1 - p.rel / 115 : 1))); p.last = S.day;
  const after = tierOf(p.rel);
  if (after.at > before.at) { log(`${co} now sees you as a ${after.name.toLowerCase()}. ${after.perk}`, 'big'); toast(`${co}: ${after.name}`); }
}
/** Number of primes that will lend past performance (mentor tier). */
export function mentors() { return PRIMES.filter(c => prel(c) >= 80).length; }

const OUTINGS = {
  call:   { label: 'Video call', cost: 0, e: 6, h: 1, gain: 3, min: 0, why: 'A quick call keeps you on their radar.' },
  lunch:  { label: 'Lunch', cost: 138.6, e: 8, h: 1.5, gain: 8, min: 10, why: 'In person lands far better than a call.' },
  golf:   { label: 'Golf outing', cost: 265, e: 20, h: 4, gain: 15, min: 30, why: 'Four hours with an executive away from email.' },
  dinner: { label: 'Dinner at the Wharf', cost: 312.4, e: 12, h: 3, gain: 13, min: 30, why: 'Steak and a long talk about where they are going next.' },
  casino: { label: 'Night at the casino', cost: 850, e: 15, h: 4, gain: 16, min: 15, why: 'Blackjack and a late steak. Some executives love it.' },
  charter: { label: 'Charter a boat', cost: 1240, e: 14, h: 5, gain: 18, min: 30, why: 'An afternoon on the water with nobody else to talk to.' },
  home: { label: 'Dinner at your place', cost: 240, e: 10, h: 3, gain: 13, min: 20, why: 'You cook, they relax. Nothing builds trust like a dinner at your own table.' },
  yacht: { label: 'Day on their yacht', cost: 0, e: 12, h: 6, gain: 22, min: 60, why: 'They invited you. This is where the real conversations happen.' },
} as Record<string, { label: string; cost: number; e: number; h: number; gain: number; min: number; why: string }>;
export const PARTNER_OUTINGS = OUTINGS;

/** Spend time with a prime's executive. who = 'me' or an employee id. */
export function partnerOuting(co: string, kind: string, spend: (e: number, h: number) => string, bdSkill: number, delegateName?: string): string {
  const S = G.S as any, o = OUTINGS[kind], p = profileOf(co); if (!o || !p) return 'Unknown.';
  const r = prel(co); if (r < o.min) return `${p.exec} does not know you well enough for that yet (relationship ${o.min} needed, you have ${Math.round(r)}).`;
  const last = S.partners?.[co]?.touch; if (last === S.day) return `You already saw ${p.exec} today.`;
  if (kind === 'home') {
    if (delegateName) return 'Dinner at your place has to be you.';
    if (!hasDiningTable()) return 'You need a dining table at home to host dinner. Add one in build mode (B).';
    if (S.scene && S.scene !== 'apartment' && S.scene !== 'city') return 'Host dinner from home.';
  }
  if (S.cash < o.cost) return `Not enough cash (${money(o.cost)}).`;
  if (!delegateName) { const mb = mealBlock(kind); if (mb) return mb; }
  if (!delegateName) { const e = spend(o.e, o.h); if (e) return e; mealTake(kind, p.exec); }
  if (o.cost) post(S, { d: S.day, a: 'bd', pl: -o.cost, cash: -o.cost, m: `${o.label} with ${p.exec} (${co})` });
  const likes = (p.likes === 'golf' && kind === 'golf') || (p.likes === 'dinner' && (kind === 'dinner' || kind === 'casino')) || (p.likes === 'data' && kind === 'lunch');
  // a fine home impresses: dinner there lands better, and executives with expensive taste (the dinner and casino crowd) notice where you live
  const pres = homePrestige(), lux = p.likes === 'dinner' ? 1 + 0.03 * pres : 1, home = kind === 'home' ? 1 + 0.07 * pres : 1;
  const gain = o.gain * (delegateName ? 1 : qgMult('partner')) * (0.7 + bdSkill * 0.06) * (likes || (kind === 'home' && p.likes === 'dinner') ? 1.35 : 1) * (delegateName ? 0.8 : 1) * lux * home * (delegateName || kind === 'home' ? 1 : carImpression('partner'));
  if (kind === 'home' && pres >= 3) { S.rep = Math.min(100, (S.rep || 0) + (pres >= 5 ? 1 : 0.5)); }
  addPrel(co, gain); S.partners[co].touch = S.day; S.partners[co].met = (S.partners[co].met || 0) + 1;
  // good outings sometimes turn into a teaming invitation
  let extra = '';
  if (G.rng.chance(0.12 + prel(co) / 250)) { invite(co, 21); const tw = towerFor(co); extra = ` ${p.exec.split(' ')[0]} asked you to come by their office${tw ? ` in ${tw.name}` : ''} to talk about a bid.`; }
  log(`${delegateName ? delegateName + ' had' : 'You had'} ${o.label.toLowerCase()} with ${p.exec}, ${p.title} at ${co}. Relationship +${Math.round(gain)}${likes ? ' (they love this)' : ''}.${delegateName || kind === 'home' ? '' : carImpressionNote('partner')}${extra}`, 'good');
  changed(); return '';
}

/** Daily: relationships cool off without contact; trusted primes bring you onto their pursuits. */
export function dailyPartners() {
  const S = G.S as any; if (!S.partners) return;
  if (S.mpp && !S.mpp.done && S.day >= S.mpp.until) { S.mpp.done = true; addPrel(S.mpp.co, 5); addXp(60, 'Graduated from mentor-protege'); log(`You graduated from the SBA mentor-protege program with ${S.mpp.co}. Your team learned a lot, and ${S.mpp.co} is proud of you.`, 'big'); toast('Mentor-protege: graduated'); }
  for (const co of PRIMES) {
    const p = S.partners[co]; if (!p) continue;
    if (S.day - p.last > 21) p.rel = Math.max(0, p.rel - 0.15);
    const r = p.rel;
    if (S.exclusive && S.exclusive.until >= S.day && S.exclusive.co !== co) continue;
    if (r >= 35 && G.rng.chance((r - 25) / 1400)) {
      const o = genOpp({ tier: 'sub', seen: 'network' }); o.prime = co; o.tracked = true;
      o.capture = r >= 60 ? 55 + r * 0.3 : 30 + r * 0.3; o.due = S.day + G.rng.int(14, 24); S.opps.push(o);
      log(`${profileOf(co)!.exec} at ${co} wants you on their team for ${o.title}${r >= 60 ? ' with a guaranteed work share' : ''}.`, 'good'); bigAlert('bid', { co, oid: o.id });
    }
  }
}
export function execLookSeed(co: string) { return profileOf(co)?.seed ?? Math.floor(hash01(co.length) * 1000); }

// ---------- decisions partners put to you ----------
/** Rough enterprise value: about 0.9x trailing revenue plus cash. */
export function valuation() { const S = G.S as any; const ttm = (S.months || []).slice(-12).reduce((a: number, m: any) => a + (m.pl?.revenue || 0), 0); return Math.round(ttm * 0.9 + Math.max(0, S.cash)); }
export interface PartnerDecision { id: string; co: string; kind: string; title: string; text: string; options: { label: string; note: string; cost?: [number, number] }[]; until: number; data?: any }
const decisions = () => ((G.S as any).decisions ||= []) as PartnerDecision[];
export const openDecisions = () => decisions().filter(d => d.until >= G.S.day);

const negOdds = (r: number) => Math.min(0.85, 0.3 + r * 0.007);
const NEG_OPT = (r: number, what: string) => ({ label: `Negotiate for ${what}`, note: `About ${Math.round(negOdds(r) * 100)}% chance they agree. If not, they may still take the original deal, or walk. Costs 6 energy, 30 min.`, cost: [6, 0.5] as [number, number] });
export function dataCall(): PartnerDecision | null {
  const S = G.S as any, rng = G.rng;
  const warm = PRIMES.filter(c => prel(c) >= 8); if (!warm.length) return null;
  const co = rng.pick(warm), r = prel(co), p = profileOf(co)!;
  const b = rng.pick(BUYERS.filter((x: any) => x.agency !== 'sled')), value = rng.pick([8, 12, 20, 35, 60, 90]) * 1e6;
  const due = S.day + rng.int(20, 40), what = rng.pick(['two key-personnel résumés and your rates', 'a capability statement and three past-performance write-ups', 'labor rates for six categories and a staffing plan', 'résumés for two leads and a one-page technical approach']);
  const staff = [...wsPeople('bd' as any), ...wsPeople('prop' as any)].sort((a: any, b2: any) => b2.skill - a.skill)[0] as any;
  const team = wsCount('bd' as any) + wsCount('prop' as any) >= 0.5;
  const opts: any[] = [{ label: 'Answer it yourself', note: `12 energy, 1.5 hours. A strong answer puts you on their team with solid capture. Relationship +4.`, cost: [12, 1.5] }];
  const acts = ['self'];
  if (team) { opts.push({ label: `Hand it to ${staff ? staff.name.split(' ')[0] : 'your capture team'}`, note: 'Costs you nothing. Slightly weaker answer than your own. Relationship +3.' }); acts.push('team'); }
  opts.push({ label: 'Skip it', note: 'Relationship -2. They team with someone else.' }); acts.push('no');
  return { id: rng.id(), co, kind: 'datacall', until: S.day + 5, title: `Data call from ${co}`,
    text: `${p.exec} at ${co} is building a team for a ${money(value)} ${b.short} recompete due in about ${due - S.day} days and sent a data call: they want ${what} by the end of the week.`,
    options: opts, data: { office: b.id, agency: b.agency, value, due, acts } };
}
export function propose(): PartnerDecision | null {
  const S = G.S as any, rng = G.rng;
  const warm = PRIMES.filter(c => prel(c) >= 15); if (!warm.length) return null;
  const co = rng.pick(warm), r = prel(co), p = profileOf(co)!, first = p.exec.split(' ')[0];
  const kinds = ['poach'];
  const benched = (S.employees as any[]).filter(x => x.assign === 'bench' && FUNCTIONS[x.fn as keyof typeof FUNCTIONS]?.bill && x.skill >= 4);
  if (benched.length) kinds.push('favor', 'favor');
  if (r >= 20) kinds.push('seat', 'seat');
  if (r >= 35) kinds.push('exclusive', 'drop');
  if (r >= 60) kinds.push('equity');
  if (r >= 30 && !S.mpp) kinds.push('mpp');
  if (r >= 25) kinds.push('gala');
  const kind = rng.pick(kinds);
  const base = { id: rng.id(), co, kind, until: S.day + 10 };
  if (kind === 'poach') {
    const e = [...S.employees].filter((x: any) => x.skill >= 6).sort((a: any, b: any) => b.skill - a.skill)[0]; if (!e) return null;
    const fee = Math.round(e.salary * 0.25);
    return { ...base, title: `${co} wants ${e.name}`, data: { eid: e.id, fee },
      text: `${p.exec} calls: "Your ${titleOf(e)}, ${e.name}, would be a great fit on one of our programs. We'd pay you a ${money(fee)} placement fee and owe you one."`,
      options: [{ label: `Let ${e.name.split(' ')[0]} go for ${money(fee)}`, note: `Relationship +12. You lose a skill ${e.skill} employee.` }, { label: 'Keep them', note: 'Relationship -4. They hear you fought for them: morale +8.' }] };
  }
  if (kind === 'favor') {
    const e = rng.pick(benched), months = rng.pick([2, 3]), annual = Math.round(e.salary * 1.85 / 1000) * 1000;
    return { ...base, title: `${co} needs a ${FUNCTIONS[e.fn as keyof typeof FUNCTIONS].noun.toLowerCase()}`,
      text: `${p.exec} calls: "One of our programs just lost a ${FUNCTIONS[e.fn as keyof typeof FUNCTIONS].noun.toLowerCase()} and the customer is watching. Can we borrow ${e.name} for ${months} months? We'll pay time and materials, about ${money(annual / 12)} a month."`,
      options: [{ label: `Lend ${e.name.split(' ')[0]} for ${months} months`, note: `A short subcontract with ${co}. They come off the bench and bill. Relationship +8.` }, NEG_OPT(r, 'a higher rate'), { label: 'Not right now', note: 'Relationship -3.' }], data: { eid: e.id, months, annual, acts: ['yes', 'neg', 'no'] } };
  }
  if (kind === 'seat') {
    // a spot on a program they already run: you staff it, they pay T&M, and it becomes past performance
    const fns = ['swe', 'cyber', 'data', 'pm', 'ba', 'itops'], fn = rng.pick(fns) as keyof typeof FUNCTIONS, n = rng.pick([1, 1, 2, 2, 3, 4]), months = rng.pick([12, 18, 24, 36]);
    const b = rng.pick(BUYERS.filter((x: any) => x.agency !== 'sled')), annual = Math.round(n * (B.delivery.billPerFte * 0.82) / 1000) * 1000;
    const noun = FUNCTIONS[fn].noun.toLowerCase();
    return { ...base, title: `${co} offers ${n} seat${n > 1 ? 's' : ''} on a ${b.short} program`,
      text: `${p.exec} calls: "We are adding ${n} ${noun}${n > 1 ? 's' : ''} on our ${b.short} program and want your company to fill ${n > 1 ? 'them' : 'it'}. ${months} months, time and materials, about ${money(annual)} a year to you. You'd have about 30 days to get people in the seats."`,
      options: [{ label: `Take the ${n > 1 ? `${n} seats` : 'seat'}`, note: `A ${months}-month subcontract under ${co}: staff it to keep CPARS strong, and it becomes past performance. Relationship +6.` }, NEG_OPT(r, 'a higher rate'), { label: 'Pass this time', note: 'Relationship -2.' }], data: { fn, n, months, annual, office: b.id, agency: b.agency, acts: ['yes', 'neg', 'no'] } };
  }
  if (kind === 'gala') {
    const b = rng.pick(BUYERS.filter((x: any) => x.agency !== 'sled'));
    return { ...base, until: S.day + 5, title: `${co} invites you to its gala`, data: { office: b.id },
      text: `${p.exec} has a seat for you at ${co}'s annual industry gala on Thursday night. Black tie, a bad comedian, and half the ${b.short} front office at the next table.`,
      options: [{ label: 'Rent the tux and go', note: `25 energy and a late night. Relationship +8 with ${co}, and a good shot at meeting ${b.short} leadership.` }, { label: 'Send regrets and a bottle of wine', note: '$90. Relationship +2.' }] };
  }
  if (kind === 'mpp') {
    return { ...base, title: `${co} offers to be your SBA mentor`,
      text: `${p.exec} calls: "We'd like to sponsor you in the SBA Mentor-Protege Program. Two years: we coach your team, and when we bid together as a joint venture you keep your small business status on set-asides."`,
      options: [{ label: 'Sign the mentor-protege agreement', note: `Two years. Bids teamed with ${co} get a joint-venture bonus, their mentors coach two of your people a month, reputation +1, relationship +8.` }, { label: 'Not right now', note: 'Relationship -2.' }] };
  }
  if (kind === 'exclusive') {
    const rival = rng.pick(PRIMES.filter(c => c !== co));
    return { ...base, title: `${co} asks for exclusivity`, data: { rival },
      text: `${p.exec} wants you exclusive on their team for the next year, which means no teaming with ${rival}.`,
      options: [{ label: 'Go exclusive', note: `Relationship +14 with ${co}, -20 with ${rival}.` }, { label: 'Stay independent', note: 'Relationship -5.' }] };
  }
  if (kind === 'drop') {
    const o = S.opps.find((x: any) => x.tracked && x.tier !== 'sub' && x.tier !== 'vehicle' && x.tier !== 'micro' && x.value >= 1e6); if (!o) return null;
    return { ...base, title: `${co} wants your seat on ${o.title}`,
      text: `${first} heard you are chasing ${o.title} as a prime. ${co} is bidding it too and wants you on their team instead, with a guaranteed 30% work share.`,
      options: [{ label: 'Team with them', note: 'Your prime pursuit becomes a sub role with strong capture, at 30% of the value.' }, NEG_OPT(r, 'a 40% work share'), { label: 'Compete as a prime', note: 'Relationship -8. They will be your competitor.' }], data: { oid: o.id, share: 0.3, acts: ['yes', 'neg', 'no'] } };
  }
  const val = Math.max(500000, valuation()), amt = Math.round(val * 0.2 / 1000) * 1000;
  return { ...base, title: `${co} offers to invest`, data: { amt },
    text: `${p.exec} wants a strategic stake: ${money(amt)} for 20% of your company. Cash in the bank today, a partner who wants you to win, and a smaller slice of the company for you.`,
    options: [{ label: `Take ${money(amt)}`, note: 'Cash goes to the company. Your ownership drops to 80% of what it was.' }, { label: 'Stay independent', note: 'No change.' }] };
}
export function dailyDecisions() {
  const S = G.S as any;
  (S as any).decisions = decisions().filter(d => d.until >= S.day);
  if (openDecisions().length >= 3) return;
  const d = G.rng.chance(1 / 30) ? dataCall() : G.rng.chance(1 / 45) ? propose() : null; if (!d) return;
  decisions().push(d); log(`${d.title}. Open Partners to decide.`, 'big');
  if (d.kind === 'seat') bigAlert('seats', { id: d.id }); else if (d.kind === 'datacall') bigAlert('bid', { id: d.id }); else toast(d.title);
}
/** A full-screen alert in the UI: 'bid' for a partner asking you onto a bid, 'seats' (bigger) for seats on a live program. */
export function bigAlert(level: 'bid' | 'seats', data: any) { const f = (globalThis as any).__bigAlert; if (f && !(G as any).instant) f(level, data); }

// ---------- negotiating program seats: how many, and at what rate ----------
const clampN = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Chance the prime agrees to n seats at a pct rate uplift (0.05 = 5% more margin for you). */
export function seatOdds(id: string, n: number, pct: number) {
  const d = decisions().find(x => x.id === id); if (!d) return 0; const base = d.data.n, r = prel(d.co);
  if (n === base && pct <= 0) return 1;
  return clampN(0.38 + r / 180 - Math.max(0, n - base) * 0.17 + Math.max(0, base - n) * 0.06 - pct * 3.4, 0.03, 0.95);
}
export function seatAnnual(id: string, n: number, pct: number) {
  const d = decisions().find(x => x.id === id); if (!d) return 0; return Math.round(d.data.annual / d.data.n * n * (1 + pct) / 1000) * 1000;
}
/** One counter-offer per deal. Yes: you get your terms. No: half the time they meet you in the middle, else they walk. */
export function negotiateSeat(id: string, n: number, pct: number, m = 1): { ok: boolean; msg: string; counter?: { n: number; pct: number } } {
  const S = G.S as any, d = decisions().find(x => x.id === id); if (!d || d.kind !== 'seat') return { ok: false, msg: 'That offer expired.' };
  if (d.data.negd) return { ok: false, msg: 'You already countered once.' };
  if (S.energy < 6) return { ok: false, msg: 'Negotiating takes 6 energy.' };
  S.energy -= 6; d.data.negd = true;
  const p = profileOf(d.co)!, first = p.exec.split(' ')[0];
  // m is the negotiation quick-game result (0.7-1.6): a calm, sharp pitch moves the odds up to about +0.25
  if (G.rng.chance(clampN(seatOdds(id, n, pct) + (m - 1) * 0.5, 0.03, 0.95))) {
    d.data.annual = seatAnnual(id, n, pct); d.data.n = n; addPrel(d.co, 1);
    log(`${first} agreed: ${n} seat${n > 1 ? 's' : ''} at ${money(d.data.annual)} a year.`, 'good');
    decide(id, 0); return { ok: true, msg: `${first} agreed to your terms.` };
  }
  if (G.rng.chance(0.5)) {
    const cn = Math.max(1, Math.round((n + d.data.n) / 2)), cp = Math.round(pct / 2 * 100) / 100;
    d.data.counter = { n: cn, pct: cp, annual: seatAnnual(id, cn, cp) };
    return { ok: false, msg: `${first} came back with ${cn} seat${cn > 1 ? 's' : ''} at ${money(d.data.counter.annual)} a year.`, counter: { n: cn, pct: cp } };
  }
  S.decisions = decisions().filter(x => x.id !== id); addPrel(d.co, -4);
  log(`${d.co} gave the seats to another sub after your counter.`, 'bad'); changed();
  return { ok: false, msg: `${first} passed. They gave the seats to another sub.` };
}
export function acceptCounter(id: string) {
  const d = decisions().find(x => x.id === id); if (!d?.data?.counter) return 'No counter on the table.';
  d.data.n = d.data.counter.n; d.data.annual = d.data.counter.annual; return decide(id, 0);
}
export function decide(id: string, choice: number, m = 1): string {
  const S = G.S as any, d = decisions().find(x => x.id === id); if (!d) return 'That offer expired.';
  S.decisions = decisions().filter(x => x.id !== id);
  const act: string = d.data?.acts?.[choice] ?? (choice === 0 ? 'yes' : 'no');
  let yes = act === 'yes' || act === 'self' || act === 'team';
  if (act === 'neg') {
    const ok = G.rng.chance(negOdds(prel(d.co)));
    if (ok) {
      yes = true; addPrel(d.co, 1);
      if (d.kind === 'drop') d.data.share = 0.4; else d.data.annual = Math.round(d.data.annual * 1.12 / 1000) * 1000;
      log(`${profileOf(d.co)!.exec} agreed to ${d.kind === 'drop' ? 'a 40% work share' : `${money(d.data.annual)} a year`}.`, 'good'); toast(`${d.co} took your counter`);
    } else if (G.rng.chance(0.5)) { yes = true; addPrel(d.co, -1); log(`${d.co} held firm, and you took the original deal.`); }
    else { addPrel(d.co, -4); log(`${d.co} walked away from the deal after your counter.`, 'bad'); changed(); return ''; }
  }
  if (d.kind === 'datacall') {
    if (!yes) { addPrel(d.co, -2); log(`You skipped ${d.co}'s data call.`); changed(); return ''; }
    const x = d.data, r = prel(d.co), o = genOpp({ tier: 'sub', seen: 'network' }) as any;
    o.prime = d.co; o.tracked = true; o.office = x.office; o.agency = x.agency; o.value = Math.round(x.value * G.rng.pick([0.2, 0.25, 0.3]));
    o.capture = Math.min(90, (act === 'self' ? 40 + Math.round((m - 1) * 30) : 34) + r * 0.3); // m: your Red pen run on the answer
    o.due = x.due; S.opps.push(o);
    addPrel(d.co, act === 'self' ? (m >= 1.35 ? 6 : 4) : 3);
    log(`${d.co} put you on their team for ${o.title} (${money(o.value)} work share).${act === 'self' && m >= 1.35 ? ' They called your answer the best they got.' : ''}`, 'good'); changed(); return '';
  }
  if (d.kind === 'poach') {
    const e = S.employees.find((x: any) => x.id === d.data.eid); if (!e) return 'They already left.';
    if (yes) { S.employees = S.employees.filter((x: any) => x !== e); offboard(e, `Joined ${d.co}`); post(S, { d: S.day, a: 'fees', pl: d.data.fee, cash: d.data.fee, m: `Placement fee from ${d.co}: ${e.name}` }); addPrel(d.co, 12); log(`${e.name} joined ${d.co}. They paid ${money(d.data.fee)} and owe you a favor.`, 'good'); }
    else { addPrel(d.co, -4); e.morale = Math.min(100, e.morale + 8); log(`You kept ${e.name}. Word got around that you fought for them.`); }
  } else if (d.kind === 'favor') {
    const e = S.employees.find((x: any) => x.id === d.data.eid);
    if (!yes) { addPrel(d.co, -3); log(`You told ${d.co} you could not spare anyone right now.`); }
    else if (!e || e.assign !== 'bench') return 'They are no longer on the bench.';
    else {
      const c = { id: G.rng.id(), title: `Staff support for ${d.co}`, agency: G.rng.pick(AGENCIES.filter(a => a.id !== 'sled').map(a => a.id)), tier: 'sub', annual: d.data.annual, months: d.data.months, monthsDone: 0, lcats: [{ fn: e.fn, n: 1 }], selfDays: 0, cpars: [], avgCpars: 0, prime: d.co, setAside: 'Sub', startDay: S.day, badMonths: 0, favor: true };
      S.contracts.push(c); e.assign = 'c:' + c.id; staffChanged(); addPrel(d.co, 8);
      log(`${e.name} is helping ${d.co} for ${d.data.months} months on a time-and-materials subcontract.`, 'good');
    }
  } else if (d.kind === 'seat') {
    if (!yes) { addPrel(d.co, -2); log(`You passed on ${d.co}'s open seats.`); }
    else {
      const x = d.data, c = { id: G.rng.id(), title: `${FUNCTIONS[x.fn as keyof typeof FUNCTIONS].name} support for ${d.co}`, agency: x.agency, office: x.office, tier: 'sub', annual: x.annual, months: x.months, monthsDone: 0, lcats: [{ fn: x.fn, n: x.n }], selfDays: 0, cpars: [], avgCpars: 0, prime: d.co, setAside: 'Sub', startDay: S.day, badMonths: 0 };
      S.contracts.push(c); staffChanged(); addPrel(d.co, 6);
      log(`You took ${x.n} seat${x.n > 1 ? 's' : ''} on ${d.co}'s program. Staff ${x.n > 1 ? 'them' : 'it'} from Team or Hiring, or sit in a seat yourself.`, 'good');
    }
  } else if (d.kind === 'exclusive') {
    if (yes) { addPrel(d.co, 14); addPrel(d.data.rival, -20); S.exclusive = { co: d.co, until: S.day + 365 }; log(`You are now exclusive with ${d.co} for a year.`, 'good'); }
    else { addPrel(d.co, -5); log(`You told ${d.co} you stay independent.`); }
  } else if (d.kind === 'drop') {
    const o = S.opps.find((x: any) => x.id === d.data.oid); if (!o) return 'That pursuit is gone.';
    if (yes) { o.tier = 'sub'; o.prime = d.co; o.value = Math.round(o.value * (d.data.share || 0.3)); o.capture = Math.max(o.capture, 55); o.setAside = 'Sub'; o.lcats = o.lcats.map((l: any) => ({ ...l, n: Math.max(0.5, Math.round(l.n * 0.3 * 2) / 2) })); addPrel(d.co, 8); log(`You joined ${d.co}'s team on ${o.title}.`, 'good'); }
    else { addPrel(d.co, -8); o.rivalPrime = d.co; log(`You will compete with ${d.co} on ${o.title}.`); }
  } else if (d.kind === 'gala') {
    if (yes) { if (S.energy < 25) { S.decisions.push(d); return 'You need 25 energy for a night in black tie.'; } S.energy -= 25; addPrel(d.co, m >= 1.35 ? 12 : 8); addXp(20, 'Worked the gala'); const met = G.rng.chance(Math.min(0.95, Math.max(0.3, 0.6 * m))); if (met) addRel(d.data.office, 6); log(`You worked the ${d.co} gala.${met ? ' You ended up talking budgets with the deputy CIO by the dessert table. Relationship +6 with that office.' : ' Great dinner, terrible comedian.'}`, 'good'); }
    else { post(S, { d: S.day, a: 'personal', pl: -90, cash: -90, m: `Wine for ${d.co}` }); addPrel(d.co, 2); log(`You sent ${d.co} your regrets and a nice bottle.`); }
  } else if (d.kind === 'mpp') {
    if (yes) { S.mpp = { co: d.co, until: S.day + 720 }; addPrel(d.co, 8); S.rep = Math.min(100, S.rep + 1); addXp(40, 'Signed a mentor-protege agreement'); log(`You signed an SBA mentor-protege agreement with ${d.co}. Team with them on bids for a joint-venture bonus.`, 'big'); }
    else { addPrel(d.co, -2); log(`You passed on ${d.co}'s mentor-protege offer.`); }
  } else if (d.kind === 'equity') {
    if (yes) { post(S, { d: S.day, a: 'equity', pl: 0, cash: d.data.amt, m: `Equity investment from ${d.co} (20%)` }); S.ownership = (S.ownership ?? 1) * 0.8; addPrel(d.co, 10); log(`${d.co} invested ${money(d.data.amt)} for 20%. You now own ${Math.round(S.ownership * 100)}% of the company.`, 'big'); }
    else log(`You turned down ${d.co}'s investment.`);
  }
  changed(); return '';
}
