import { credEffects, hasCred, credGate } from './credentials';
import { fclBlock, secWinLines } from './fcl';
import { oppCType } from './contracttypes';
import { regBlock } from './web';
import { hasCap } from './capabilities';
import { hasAmenity } from './amenities';
import { officeProfile, intelEffects } from './intel';
import { hasPerk } from './perks';
import { G, moneyShort } from './ctx';
import { mastery, buffActive } from './minigames';
import { BALANCE as B } from '../config/balance';
import { prel, tierOf, mentors } from './partners';
import { pickRival, rivalByName } from './rivals';
import { AGENCIES, BUYERS, MICRO_TASKS, NAICS, PROGRAM_NAMES, PRIMES, RIVALS, SERVICES, VEHICLES, type ServiceDomain } from '../config/content';
import type { Opp, Proposal } from '../core/state';
import { Breakdown, clamp } from '../core/modifiers';
import { capacity, eligibleSetAside, pastPerfCount, wsCount, hasCert, isSmall, sizeReceipts } from './derived';
import { cityOf } from '../config/cities';
import { sledBlock, stateCert, stateOf } from './sled';
import { STATES } from '../config/states';
import { bdInsider } from './people';
import { leadBonus } from './leads';
import { teamWinLines, teamStat } from './roles';
import { programWinLines } from './programs';

export const agency = (id: string) => AGENCIES.find(a => a.id === id)!;
export const buyer = (id: string) => BUYERS.find(b => b.id === id) || BUYERS.find(b => b.agency === id)!;
export const vehicle = (id: string) => VEHICLES.find(v => v.id === id)!;
export const officesOf = (ag: string) => BUYERS.filter(b => b.agency === ag);
/** Relationship with one buying office (0 to 100). */
import { remoteHQPenalty } from './setup';
import { nonCompeteBlock } from './legacy';
export const rel = (office: string) => G.S.relations[office] || 0;
export function addRel(office: string, d: number) {
  if (d > 0) d *= (1 + 0.03 * mastery('golf')) * (buffActive('rapport') ? 1.25 : 1);
  G.S.relations[office] = clamp(rel(office) + d, 0, 100);
}
/** An agency is as warm as its warmest office. */
export const agencyRel = (ag: string) => Math.max(0, ...officesOf(ag).map(b => rel(b.id)));

export function chooseTier() {
  const pp = pastPerfCount(), r = G.rng.next();
  if (pp === 0) return r < 0.45 ? 'micro' : r < 0.7 ? 'sub' : 'sb';
  if (pp < 3) return r < 0.15 ? 'micro' : r < 0.35 ? 'sub' : r < 0.75 ? 'sb' : r < 0.9 ? 'socio' : 'fo';
  return r < 0.12 ? 'sub' : r < 0.5 ? 'sb' : r < 0.72 ? 'socio' : 'fo';
}

export interface OppOpts { tier?: string; office?: string; agency?: string; stage?: Opp['stage']; seen?: Opp['seen']; vehicle?: string }
export function genOpp(opts: OppOpts | string = {}): Opp {
  if (typeof opts === 'string') opts = { tier: opts };
  const S = G.S, rng = G.rng, C = B.capture;
  const veh = opts.vehicle ? vehicle(opts.vehicle) : null;
  const tier = opts.tier || (veh ? 'to' : chooseTier());
  const T = B.tiers[tier];
  const domain = rng.pick(Object.keys(SERVICES) as ServiceDomain[]);
  const agId = opts.office ? buyer(opts.office).agency : opts.agency || (veh && veh.agencies !== 'all' ? rng.pick(veh.agencies) : rng.pick(AGENCIES.filter(a => a.id !== 'sled')).id);
  const office = opts.office || rng.pick(officesOf(agId)).id;
  let value = veh ? Math.round(Math.exp(rng.range(Math.log(veh.toValue[0]), Math.log(veh.toValue[1]))) / 1000) * 1000 : Math.round(rng.range(T.val[0], T.val[1]) / 1000) * 1000;
  if (tier === 'fo' && S.rep > 60) value *= 3;
  const months = rng.int(T.months[0], T.months[1]);
  let setAside = ({ micro: 'Micro', sub: 'Sub', sb: 'SB', fo: 'F&O' } as Record<string, string>)[tier] || rng.pick(['8(a)', 'SDVOSB', 'WOSB', 'HUBZone', 'SDVOSB', 'WOSB', '8(a)']);
  if (setAside === 'WOSB' && rng.chance(0.25)) setAside = 'EDWOSB'; // some WOSB program set-asides are for economically disadvantaged owners only
  if (tier === 'to') setAside = veh!.cert || (rng.chance(0.5) ? 'SB' : 'F&O');
  if (agId === 'sled' && !['micro', 'sub'].includes(tier)) setAside = tier === 'fo' ? 'F&O' : 'SB'; // state and local: small and local business preferences, no federal certs
  // buyers name their programs: most bids read as the service, some carry a program name or a next-generation tag
  const svc = rng.pick(SERVICES[domain]), style = rng.next();
  const title = tier === 'micro' ? rng.pick(MICRO_TASKS) : (style < 0.3 ? `${rng.pick(PROGRAM_NAMES)} ${svc}` : style < 0.42 ? `Next Generation ${svc}` : svc) + (tier === 'fo' ? ' (Enterprise)' : '');
  const annual = tier === 'micro' ? value * 12 / months : value;
  const fte = Math.max(0.3, Math.round(annual / B.delivery.billPerFte * 2) / 2);
  const lcats = [{ fn: domain, n: tier === 'micro' ? 0.3 : Math.max(0.5, Math.round(fte * (fte > 3 ? 0.8 : 1) * 2) / 2) }];
  if (fte > 3) lcats.push({ fn: 'pm', n: Math.max(1, Math.round(fte * 0.2)) });
  const stage = opts.stage || 'rfp';
  const rfpDay = stage === 'rfp' ? S.day : stage === 'sources' ? S.day + rng.int(15, C.sourcesDaysBeforeRfp) : S.day + rng.int(C.forecastLead[0], C.forecastLead[1]);
  return {
    id: rng.id(), tier, title, agency: agId, office, domain, value: annual, months, setAside, lcats: lcats as Opp['lcats'],
    prime: tier === 'sub' ? rng.pick(PRIMES) : null,
    due: rfpDay + rng.int(T.dueDays[0], T.dueDays[1]), reqPP: T.reqPP + (tier === 'fo' && value > 50e6 ? 2 : 0),
    reqClear: !!(agency(agId).defense || (agency(agId) as any).clears) && tier !== 'micro' && rng.chance(0.4),
    naics: NAICS[domain], effort: T.effort * (tier === 'fo' || tier === 'to' ? 1 + value / 1e8 : 1),
    stage, rfpDay, capture: 0, seen: opts.seen || 'sam', vehicle: opts.vehicle,
  };
}
/** A contract-vehicle competition (on-ramp or application) is bid like any proposal; winning grants the vehicle. */
export function genVehicleOpp(vid: string, stage: Opp['stage']): Opp {
  const S = G.S, v = vehicle(vid), rng = G.rng;
  // the buying office that runs the vehicle: by its agency, not a name substring (SeaPort and PACTS used to land at GSA TTS)
  const OWN: Record<string, string> = { GSA: 'gsa.fas', 'NIH NITAAC': 'nih.cit' };
  const ag = Array.isArray(v.agencies) ? v.agencies[0] : String(v.owner).toLowerCase().split(' ')[0];
  const owner = BUYERS.find(b => b.id === OWN[v.owner]) || BUYERS.find(b => b.agency === ag && !(b as any).city) || BUYERS.find(b => b.agency === ag) || BUYERS.find(b => b.agency === 'gsa')!;
  const rfpDay = stage === 'rfp' ? S.day : S.day + 30;
  return {
    id: rng.id(), tier: 'vehicle', title: v.how === 'apply' ? `${v.name} offer` : `${v.name} on-ramp`, agency: owner.agency, office: owner.id, domain: 'pm', value: 0, months: 0,
    setAside: v.cert || 'Open', lcats: [], prime: null, due: rfpDay + (v.how === 'apply' ? 90 : v.windowDays), reqPP: v.minPP, reqClear: false,
    naics: '541611', effort: v.effort, stage, rfpDay, capture: 0, seen: 'vehicle', vehicle: vid,
  };
}
/** The competitive field: how many bid, and who holds the work today. Stable per opportunity. */
export function field(o: Opp) {
  if (o.comp == null) {
    const h = (k: number) => { const s = Math.sin([...o.id].reduce((a, c) => a * 31 + c.charCodeAt(0), k) * 12.9898) * 43758.5453; return s - Math.floor(s); };
    const range: Record<string, [number, number]> = { micro: [3, 8], sb: [4, 10], socio: [2, 5], fo: [6, 15], to: [3, 8], sub: [1, 3], vehicle: [20, 60] };
    const [lo, hi] = range[o.tier] || [3, 8];
    o.comp = lo + Math.floor(h(1) * (hi - lo + 1));
    if (!o.recompete && !['micro', 'sub', 'vehicle'].includes(o.tier) && h(2) < 0.45) {
      o.rival = o.tier === 'fo' && o.value > 2e7 ? PRIMES[Math.floor(h(3) * PRIMES.length)] : pickRival(o, h(3));
    }
  }
  // a recompete has you as the incumbent, and often one firm that has made taking it from you its mission (null: nobody)
  if (o.recompete && (o as any).challenger === undefined) {
    const h = (k: number) => { const s = Math.sin([...o.id].reduce((a, c) => a * 31 + c.charCodeAt(0), k) * 12.9898) * 43758.5453; return s - Math.floor(s); };
    (o as any).challenger = !['micro', 'sub'].includes(o.tier) && h(4) < 0.6 ? pickRival(o, h(5)) : null;
  }
  return { n: o.comp, rival: o.rival, challenger: ((o as any).challenger || undefined) as string | undefined };
}
export const isBlueBird = (o: Opp) => o.capture < 1 && !o.recompete && !o.sole && o.tier !== 'vehicle';

// Section M: how the government will pick a winner. Fixed per opportunity (seeded by its id).
export type EvalMethod = 'lpta' | 'tradeoff' | 'tech';
export const EVAL_NAME: Record<EvalMethod, string> = { lpta: 'Lowest price technically acceptable', tradeoff: 'Best value tradeoff', tech: 'Highest technically rated offeror (HTRO)' };
export function evalOf(o: Opp): EvalMethod {
  if (o.tier === 'micro') return 'lpta';
  let h = 0; for (const ch of o.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const r = (h % 1000) / 1000, big = o.value >= 5e6;
  if (o.office && ((h >>> 12) % 100) < 45) return officeProfile(o.office).lean;
  return r < (big ? 0.18 : 0.32) ? 'lpta' : r < (big ? 0.72 : 0.86) ? 'tradeoff' : 'tech';
}
export function evalVisible(o: Opp) { return o.stage === 'rfp' || !!o.evKnown || o.tier === 'micro'; }
export function winBreakdown(opp: Opp, prop: Proposal | null) {
  const S = G.S, W = B.win, T = B.tiers[opp.tier], pp = pastPerfCount();
  const b = new Breakdown('Win chance');
  const quality = prop ? prop.quality : B.proposal.startQuality + opp.capture * B.capture.startQualityPerCapture + 15;
  if (opp.tier === 'vehicle') {
    const v = vehicle(opp.vehicle!);
    if (v.how === 'apply') b.add('GSA reviews your offer against its requirements', W.vehicleApply);
    else b.add(`${v.slots} new awards expected among many bidders`, W.vehicleOffset + W.vehicleSlotsWeight * Math.log10(v.slots));
    b.add('Past performance you can cite', Math.min(5, pp) * W.ppEach);
    if (pp < v.minPP) b.add(`Below the minimum past performance (${pp} of ${v.minPP})`, -40);
    b.add('Company reputation', (S.rep - W.repPivot) * W.repWeight);
    const avgC = S.pastPerf.filter(p => !p.bad).reduce((a, p, _, arr) => a + p.rating / arr.length, 0);
    if (avgC) b.add(`Average CPARS ${avgC.toFixed(1)}`, (avgC - 3) * 6);
    b.add('Proposal quality', (quality - W.qualityPivot) * W.qualityWeight);
    b.add('Relationship with ' + buyer(opp.office).short, rel(opp.office) * 0.05);
    return b;
  }
  if (opp.tier === 'to') b.add(`Task order: about ${toBidders(opp)} of ${vehicle(opp.vehicle!).awardees.toLocaleString()} ${vehicle(opp.vehicle!).name} holders bid`, T.bonus - W.toPerLogAwardee * Math.log10(vehicle(opp.vehicle!).awardees));
  else b.add(T.name + ' competition', T.bonus);
  if (opp.sole) b.add('8(a) sole-source award, no competition', W.soleSource);
  if (!isSmall() && (opp.tier === 'fo' || opp.tier === 'to')) {
    const Z = (B as any).size, r = sizeReceipts(), t = Math.min(1, Math.max(0, (r - Z.standard) / (Z.midTierTop - Z.standard)));
    b.add(t < 1 ? 'Mid-tier: too big for set-asides, too small to beat the giants' : 'Large business, competing with the giants', Z.midTierPenalty * (1 - 0.6 * t));
  }
  // blue birds: on real set-aside and open competitions the evaluators favor firms that shaped the requirement,
  // so a cold bid tops out near blueBirdMax however strong the company is (added at the end, below)
  const coldCap = isBlueBird(opp) && !['micro', 'sub', 'to'].includes(opp.tier);
  if (isBlueBird(opp) && !coldCap) b.add('Blue bird: you never met this customer', W.blueBird);
  else if (opp.capture > 0) b.add(`Capture work on this pursuit (${Math.round(opp.capture)} of 100)`, opp.capture * W.captureWeight);
  if (opp.tier !== 'vehicle') { const cl = leadBonus('cap', opp); if (cl) b.add(cl[0], cl[1]); }
  if (prop && opp.tier !== 'vehicle') { const pl = leadBonus('prop', prop); if (pl) b.add(pl[0], pl[1]); for (const [l, v] of (prop.submitted ? (prop as any).teamLines || [] : teamWinLines(prop))) b.add(l, v); }
  if (opp.value >= 10e6 && opp.tier !== 'vehicle' && teamStat('f.dcaa', true) >= 0.8) b.add('Cost accountants keep your books DCAA-ready', 1);
  b.add('Relationship with ' + buyer(opp.office).short, rel(opp.office) * W.relWeight);
  { const ins = bdInsider(opp.office); if (ins) b.add(`${ins.name} on your BD team knows this office`, 4); }
  const bc = buyer(opp.office)?.city;
  if (bc && bc !== 'dc') {
    if ((S as any).branches?.[bc]) b.add(`Local office in ${cityOf(bc).name}`, W.localOffice);
    else if ((S as any).homeCity === bc) b.add(`Based in ${cityOf(bc).name}`, W.localOffice);
    else if (opp.agency === 'sled') b.add(`No office in ${cityOf(bc).state}: state buyers favor local firms`, W.noLocalSled);
  }
  { const hq = remoteHQPenalty(opp.office); if (hq) b.add(hq[0], hq[1]); } // founder based outside D.C. (sim/setup.ts)
  const ev0 = opp.tier === 'vehicle' ? 'tradeoff' : evalOf(opp), kpw = ev0 === 'tech' ? 1.5 : ev0 === 'lpta' ? 0.5 : 1;
  if (opp.tier !== 'vehicle' && !opp.sole) {
    const f = field(opp);
    if (f.n > W.fieldPivot) b.add(opp.compKnown ? `${f.n} firms are bidding` : `A crowded field (you have not researched the competition)`, Math.max(W.fieldMax, (f.n - W.fieldPivot) * W.fieldEach));
    if (f.rival) { const rv = rivalByName(f.rival), m = (rv ? 0.6 + rv.str / 100 : 1) * (hasPerk('ghostwriter') ? 0.67 : 1); b.add(opp.compKnown ? `${f.rival} is the incumbent${rv ? ` (strength ${Math.round(rv.str)})` : ''}` : 'An incumbent is defending this work', W.rivalIncumbent * m); }
    if (f.rival && opp.compKnown && opp.lastSolution) b.add(`Your solution ghosts ${f.rival}'s weak spots`, W.ghost);
    if (f.challenger) { const rv = rivalByName(f.challenger), m = (rv ? 0.6 + rv.str / 100 : 1) * (hasPerk('ghostwriter') ? 0.67 : 1) * (opp.compKnown && opp.lastSolution ? 0.5 : 1); b.add(opp.compKnown ? `${f.challenger} is going after your incumbency${rv ? ` (strength ${Math.round(rv.str)})` : ''}${opp.lastSolution ? ', and your solution answers them' : ''}` : 'A challenger is going after your incumbency', W.rivalIncumbent * 0.5 * m); }
    if ((opp.meets || 0) >= 2) b.add('You know the customer\'s pain points', W.painPoints);
    if (opp.team) { const ws = (opp as any).ws ?? 0.3; b.add(`Teamed with ${opp.team} (${Math.round(ws * 100)}% workshare)`, Math.round(W.teamed * (0.6 + ws * 4 / 3) * 10) / 10 + (pp < opp.reqPP ? W.ppEach : 0)); }
    { const mp = (S as any).mpp; if (mp && mp.until > S.day && opp.team === mp.co) b.add(`Mentor-protege joint venture with ${mp.co}`, 4); }
    const kp = opp.kp && S.employees.find(e => e.id === opp.kp);
    if (kp) b.add(`Key personnel: ${kp.name} (skill ${kp.skill})${kpw > 1 ? ', scored hard on an HTRO buy' : ''}`, (kp.skill >= 6 ? W.keyPersonnel : W.keyPersonnel / 2) * kpw);
    else if (opp.value >= W.kpMinValue && opp.tier !== 'micro' && opp.tier !== 'sub' && !hasPerk('founderKP')) b.add('No key personnel named', W.noKeyPersonnel * kpw);
  }
  const st = opp.agency === 'sled' ? stateOf(opp.office) : undefined;
  if (st && stateCert(st)) b.add(STATES[st].cert!.name, W.stateCert);
  b.add('Company reputation', (S.rep - W.repPivot) * W.repWeight);
  b.add(ev0 === 'lpta' ? 'Relevant past performance (LPTA: pass or fail)' : 'Relevant past performance', Math.min(W.ppMax, pp) * W.ppEach * (ev0 === 'lpta' ? 0.5 : ev0 === 'tech' ? 1.25 : 1));
  if (pp < opp.reqPP) b.add(`Missing required past performance (${pp} of ${opp.reqPP})`, W.ppMissing);
  const ev = opp.tier === 'vehicle' ? 'tradeoff' : evalOf(opp);
  // LPTA: technically acceptable or not, nothing more; HTRO: the best technical proposal wins if its price is fair
  { const d = (quality - W.qualityPivot) * W.qualityWeight;
    if (ev === 'lpta') b.add(d >= 0 ? 'Proposal quality (LPTA: acceptable, and that is all that counts)' : 'Proposal quality below acceptable: LPTA can rule you out', d >= 0 ? d * 0.2 : d * 1.6);
    else if (ev === 'tech') b.add('Proposal quality (HTRO: the best technical proposal wins)', d * 1.7);
    else b.add('Proposal quality vs. competitors (best value)', d); }
  if ((prop as any)?.qa) { const q = (prop as any).qaq || 1; b.add(q >= 1.15 ? 'Asked the CO sharp questions during Q&A' : 'Asked the CO good questions during Q&A', q >= 1.15 ? 2 : 1); }
  for (const k of prop?.reviews || []) b.add(k === 'pink' ? 'Pink team review: compliant outline' : k === 'red' ? 'Red team review: fixed what evaluators would mark down' : 'Gold team review: final polish', (k === 'pink' ? 2 : k === 'red' ? (ev === 'tech' ? 4 : 3) : 1) * ((prop as any).rvq?.[k] ?? 1));
  const price = prop ? prop.price : 'balanced';
  if (ev === 'lpta') b.add(price === 'aggressive' ? 'Lowest price on an LPTA buy: price decides it' : price === 'premium' ? 'Premium price on an LPTA buy: lowest price wins' : 'Middle-of-the-pack price on an LPTA buy', price === 'aggressive' ? W.priceAggressive + 7 : price === 'premium' ? -18 : -5);
  else if (ev === 'tech') { if (price !== 'balanced') b.add(price === 'aggressive' ? 'HTRO: price only has to be fair, a low bid barely registers' : 'HTRO: premium price is still fair and reasonable', price === 'aggressive' ? 0.5 : 0.5); }
  else if (price !== 'balanced') b.add('Price strategy', price === 'aggressive' ? W.priceAggressive : W.pricePremium);
  if (opp.evKnown && opp.lastSolution && opp.tier !== 'vehicle') b.add('Solution written to the evaluation criteria before the RFP', 3);
  if (ev === 'tech' && hasPerk('winThemes')) b.add('Win themes (founder perk)', 4);
  for (const [l, v] of credEffects(opp)) b.add(l, v);
  for (const [l, v] of intelEffects(opp)) b.add(l, v);
  for (const [l, v] of programWinLines(opp)) b.add(l, v);
  if (hasCap('pricing') && !['micro', 'vehicle', 'sub'].includes(opp.tier)) b.add('Pricing desk', 2);
  if (hasPerk('rainmaker') && rel(opp.office) >= 50 && opp.tier !== 'vehicle') b.add('Rainmaker (founder perk)', 3);
  if (!['F&O', 'Micro', 'Sub', 'SB', 'Open'].includes(opp.setAside) && eligibleSetAside(opp.setAside)) b.add(opp.setAside + ' set-aside you qualify for', W.setAside);
  if (opp.setAside === 'SB') b.add('Small business set-aside', W.setAside);
  if (opp.setAside === 'F&O' && hasCert('HUBZone')) b.add('HUBZone price evaluation preference', W.hubzonePref);
  if (opp.tier === 'sub' && opp.prime) { const pr = prel(opp.prime); b.add(pr >= 1 ? `Relationship with ${opp.prime} (${tierOf(pr).name.toLowerCase()})` : `Nobody at ${opp.prime} knows you`, pr >= 1 ? pr * 0.22 : -6); }
  if ((opp as any).rivalPrime) b.add(`Competing against ${(opp as any).rivalPrime}`, -6);
  if (opp.tier === 'sub' && opp.prime) { const n = S.contracts.filter(c => c.prime === opp.prime).length; if (n >= 2) b.add(`You already sub on ${n} ${opp.prime} contracts; they spread work across small firms`, -Math.min(40, (n - 1) * 7)); }
  if (opp.tier !== 'micro' && opp.tier !== 'vehicle') {
    const fresh = S.contracts.filter(c => S.day - c.startDay < 180 && c.tier !== 'micro'), n = fresh.length, room = 5 + Math.floor(S.employees.length / 25);
    if (n > room) b.add(`${n} new contracts in six months: evaluators doubt you can staff another`, -Math.min(20, (n - room) * 1.5));
    // growth rate: seats won in the last six months plus this job, against the people you have. Doubling in half a year is a red flag.
    const seats = fresh.reduce((a, c) => a + c.lcats.reduce((x, l) => x + l.n, 0), 0) + opp.lcats.reduce((a, l) => a + l.n, 0);
    const g = seats / Math.max(W.growthFloor, S.employees.length);
    if (g > W.growthPivot) b.add(`Growing fast: ${Math.round(seats)} new seats in six months on a staff of ${S.employees.length}`, -Math.min(W.growthMax, W.growthEach * Math.log2(g / W.growthPivot)));
  }
  if (opp.tier !== 'sub' && opp.tier !== 'micro') { const n = S.contracts.filter(c => c.office === opp.office && c.tier !== 'sub' && c.tier !== 'micro').length; if (n >= 3) b.add(`You already hold ${n} contracts with ${buyer(opp.office).short}; contracting officers spread awards`, -Math.min(18, (n - 2) * 3)); }
  if (opp.tier !== 'sub' && opp.tier !== 'micro' && mentors()) b.add('Mentor-protege past performance from a partner prime', Math.min(2, mentors()) * W.ppEach);
  if (opp.tier === 'sub') b.add(S.contacts ? `People you know at primes (${S.contacts})` : 'No contacts at the prime', S.contacts ? Math.min(W.contactMax, S.contacts * W.contactEach) : W.noContacts);
  if (opp.reqClear && hasAmenity('scif')) b.add('Your accredited SCIF', 5);
  if (opp.reqClear && S.player.clearance === 'None' && !S.employees.some(e => e.clearance !== 'None')) b.add('No cleared staff', W.noClearance);
  for (const [l, v] of secWinLines(opp)) b.add(l, v);
  if (S.player.bg === 'co') b.add('You know the FAR (background)', W.coPerk);
  if (opp.recompete) {
    b.add('Incumbent advantage', W.incumbent);
    const cp = (opp as any).incCpars; if (cp) b.add(`Your CPARS as the incumbent (${cp.toFixed(1)})`, Math.round((cp - 3) * 5));
    const st = (opp as any).incStaff; if (st != null && st >= 3) b.add(`${st} people ready to stay on the work`, Math.min(4, Math.floor(st / 3)));
  }
  if (S.intel[opp.agency]) b.add('Lessons from past debriefs', Math.min(W.intelMax, S.intel[opp.agency] || 0));
  const bad = S.pastPerf.filter(p => p.bad).length;
  if (bad) b.add(`Terminations for default on record (${bad})`, -Math.min(W.terminationMax, bad * W.terminationEach));
  const need = opp.lcats.reduce((a, l) => a + l.n, 0);
  const ready = S.employees.filter(e => e.assign === 'bench' && opp.lcats.some(l => l.fn === e.fn)).length + 1 + wsCount('recruit') * W.recruitFtePerMonth * 3;
  if (need > ready * 2) b.add(`Staffing plan is thin (${need} FTE needed, about ${Math.round(ready)} you can field quickly)`, -Math.min(W.staffingMax, W.staffingEach * Math.log2(need / ready)));
  if (!['micro', 'sub', 'vehicle'].includes(opp.tier) && !opp.sole) {
    const oa = opp.value * 12 / Math.max(12, opp.months), ref = largestReference(), r = oa / ref;
    if (r > W.ppSizeRatio) b.add(`Past performance is smaller than this job (biggest reference ${moneyShort(ref)}/yr vs ${moneyShort(oa)}/yr)`, -Math.min(W.ppSizeMax, W.ppSizeEach * Math.log2(r / W.ppSizeRatio)) * (opp.team ? 0.5 : 1));
  }
  const cap = capacity();
  if (opp.value > cap) b.add('Agency doubts you can handle a job this size', -Math.min(W.capacityMaxPenalty, W.capacityBasePenalty + W.capacityLogPenalty * Math.log2(opp.value / cap)));
  if (coldCap) b.add('Blue bird: you never met this customer or shaped the requirement', Math.min(W.blueBird, W.blueBirdMax - b.raw()));
  return b;
}
/** Annual value of the biggest job you can cite: finished contracts, or live ones with six good months. */
export function largestReference() {
  const S = G.S;
  let m = B.win.ppSizeFloor;
  for (const p of S.pastPerf) if (!p.bad && p.annual) m = Math.max(m, p.annual);
  for (const c of S.contracts) if (!c.terminated && c.monthsDone >= 6 && c.avgCpars >= 3) m = Math.max(m, c.annual);
  return m;
}
export const winChance = (opp: Opp, prop: Proposal | null) => Math.round(winBreakdown(opp, prop).clamped(B.win.min, B.win.max));
/** Fair opportunity: only some holders bother to bid on a given task order (stable per order, more on big ones). */
export function toBidders(o: Opp) { let h = 0; for (const ch of o.id) h = (h * 31 + ch.charCodeAt(0)) | 0; const n = vehicle(o.vehicle!).awardees; return Math.max(2, Math.min(n, 3 + (Math.abs(h) % 6) + Math.round(Math.log10(Math.max(1, o.value / 1e5)) * 2))); }
export function canBid(opp: Opp) {
  const S = G.S;
  if (opp.stage !== 'rfp') return opp.stage === 'forecast' ? 'Still a forecast. Do capture work until the RFP drops.' : 'Sources sought stage. Answer the RFI; the RFP comes later.';
  const sb = sledBlock(opp); if (sb) return sb;
  const nc = nonCompeteBlock(opp.agency, opp.prime); if (nc) return nc;
  const fb = fclBlock(opp); if (fb) return fb; // facility clearance (sim/fcl.ts) // non-compete from selling your last company (sim/legacy.ts)
  if (opp.tier === 'vehicle') {
    const v = vehicle(opp.vehicle!);
    const hv = S.vehicles[v.id] as any; if (hv) { if (hv.status === 'held') { if (hv.rePend) return 'Your follow-on offer is under review.'; if (!hv.recomp) return 'You already hold this vehicle.'; } else return 'Your offer is under review.'; }
    if (v.cert && !hasCert(v.cert)) return `Only ${v.cert} firms can hold ${v.name}.`;
    if (!S.registered) return 'Register in SAM first';
    return '';
  }
  if (opp.tier === 'to' && !(S.vehicles[opp.vehicle!]?.status === 'held')) return `Only ${vehicle(opp.vehicle!).name} holders can bid.`;
  if (opp.tier !== 'sub' && opp.tier !== 'micro' && !S.registered) return 'Register in SAM first';
  if (opp.tier !== 'sub' && opp.tier !== 'micro') { const rb = regBlock(); if (rb) return rb; }
  { const cg = credGate(opp); if (cg) return cg; } // certifications the RFP requires (sim/credentials.ts)
  if (oppCType(opp) === 'cpff' && !hasCred('dcaa')) return 'Cost-plus work needs an adequate accounting system: earn the DCAA-compliant accounting system credential first';
  if (opp.sole && !isSmall()) return 'You outgrew the small business size standard: no more 8(a) sole-source awards';
  if (!opp.sole && !eligibleSetAside(opp.setAside)) return isSmall() ? `Not eligible for ${opp.setAside}` : `You are no longer a small business, so ${opp.setAside} set-asides are closed to you`;
  return '';
}
