// The business-development engine: forecasts mature into RFPs, warm offices tip you off,
// your BD staff work the pipeline, and contract vehicles open on-ramps and issue task orders.
import { G, log, toast, dateLabel, gameDate } from './ctx';
import { BALANCE as B } from '../config/balance';
import { BUYERS, VEHICLES } from '../config/content';
import { genOpp, genVehicleOpp, rel, addRel, buyer, vehicle, canBid, winChance } from './opps';
import { tally } from './backoffice';
import { bdInsider } from './people';
import { wsCount, pastPerfCount } from './derived';

export function scheduleOnramps() {
  const S = G.S;
  for (const v of VEHICLES) if (v.how === 'onramp' && S.onramps[v.id] == null) S.onramps[v.id] = S.day + G.rng.int(45, Math.max(60, v.onrampEvery));
}
export function applyForVehicle(vid: string) {
  const S = G.S, v = vehicle(vid);
  if (v.how !== 'apply') return;
  if (S.vehicles[vid] || S.opps.some(o => o.vehicle === vid && o.tier === 'vehicle') || S.props.some(p => p.opp.vehicle === vid && p.opp.tier === 'vehicle')) { toast('You already have that offer in progress.', 'bad'); return; }
  const o = genVehicleOpp(vid, 'rfp'); o.tracked = true; S.opps.push(o);
  log(`You started a ${v.name} offer. Write it from Pipeline when you're ready; GSA takes about ${Math.round(v.reviewDays / 30)} months to review.`);
}

export function dailyCapture() {
  const S = G.S, C = B.capture, rng = G.rng;
  // lifecycle: forecast -> sources sought -> RFP
  for (const o of S.opps) {
    if (o.stage === 'forecast' && S.day >= o.rfpDay - C.sourcesDaysBeforeRfp) {
      o.stage = 'sources';
      if (o.tracked) log(`${buyer(o.office).short} released a sources sought for ${o.title}. Answer it to shape the RFP.`);
    }
    if (o.stage === 'sources' && S.day >= o.rfpDay) {
      o.stage = 'rfp';
      if (o.tracked) { log(`The RFP for ${o.title} is out. Proposals due ${dateLabel(o.due, { month: 'short', day: 'numeric' })}.`, 'good'); toast(`RFP released: ${o.title}`); }
    }
  }
  // warm offices tell you what's coming
  for (const b of BUYERS) if (rel(b.id) >= C.warmOfficeRel && rng.chance(C.warmForecastChance * rel(b.id) / 50)) {
    const o = genOpp({ office: b.id, stage: 'forecast', seen: 'forecast' }); S.opps.push(o);
    log(`Your contact at ${b.short} gave you a heads-up on ${o.title}, expected ${dateLabel(o.rfpDay, { month: 'short', year: 'numeric' })}.`, 'good');
  }
  // BD staff: find forecasts, warm up offices and work tracked pursuits
  const bd = wsCount('bd');
  if (bd > 0) {
    if (rng.chance(Math.min(0.9, C.bdForecastChance * bd))) { const o = genOpp({ stage: rng.chance(0.6) ? 'forecast' : 'sources', seen: 'forecast' }); S.opps.push(o); tally('bd', 'found', 1); log(`Your BD team found ${o.title} on the ${buyer(o.office).short} forecast.`); }
    // capture qualifies leads on its own: the best untracked opportunity you can actually compete for
    const nTracked = S.opps.filter(o => o.tracked).length, cap = 2 + Math.floor(bd * 2.5);
    if (nTracked < cap && rng.chance(Math.min(0.6, 0.18 * bd))) {
      const pick = S.opps.filter(o => !o.tracked && o.tier !== 'vehicle' && o.due > S.day + 10 && !(o.stage === 'rfp' && canBid(o)))
        .map(o => ({ o, s: o.value * winChance(o, null) / 100 })).sort((a, b) => b.s - a.s)[0];
      if (pick && winChance(pick.o, null) >= 15) { pick.o.tracked = true; tally('bd', 'tracked', 1); log(`Your capture team qualified ${pick.o.title} (${winChance(pick.o, null)}% win chance today) and started tracking it.`, 'good'); }
    }
    const tracked = S.opps.filter(o => o.tracked && o.stage !== 'rfp' && o.tier !== 'vehicle');
    for (const o of tracked) { const g = Math.min(100, o.capture + C.bdDailyCapture * bd / tracked.length * (1 - o.capture / 110) * (bdInsider(o.office) ? 1.5 : 1)) - o.capture; o.capture += g; tally('bd', 'cap', g); }
    if (tracked.length) addRel(rng.pick(tracked).office, 0.3 * bd); else addRel(rng.pick(BUYERS).id, 0.6 * bd);
    tally('bd', 'rel', (tracked.length ? 0.3 : 0.6) * bd);
  }
  // vehicles: on-ramps open, held vehicles issue task orders
  for (const v of VEHICLES) {
    if (v.how === 'onramp' && S.onramps[v.id] != null && S.day >= S.onramps[v.id]) {
      S.onramps[v.id] = S.day + v.onrampEvery + rng.int(-30, 60);
      if (S.vehicles[v.id]) continue;
      const o = genVehicleOpp(v.id, 'sources'); S.opps.push(o);
      const ok = pastPerfCount() >= v.minPP && S.rep >= v.minRep;
      log(`${v.name} announced an on-ramp. Final RFP ${dateLabel(o.rfpDay, { month: 'short', day: 'numeric' })}.${ok ? '' : ` You need ${v.minPP} past performances and reputation ${v.minRep} to compete.`}`, ok ? 'big' : '');
      if (ok) toast(`${v.name} on-ramp announced`);
    }
    const hold = S.vehicles[v.id];
    if (hold?.status === 'held' && rng.chance(v.toPerMonth / 30)) {
      const warm = v.agencies === 'all' ? BUYERS.filter(b => rel(b.id) >= 15) : BUYERS.filter(b => (v.agencies as string[]).includes(b.agency) && rel(b.id) >= 15);
      const office = warm.length && rng.chance(0.6) ? rng.pick(warm).id : undefined;
      const o = genOpp({ vehicle: v.id, office, stage: office ? 'forecast' : 'rfp', seen: 'vehicle' });
      if (office) { o.rfpDay = S.day + rng.int(20, 50); o.due = o.rfpDay + rng.int(10, 25); }
      S.opps.push(o);
      log(`${v.name} task order ${office ? 'coming' : 'released'}: ${o.title} for ${buyer(o.office).short}.`, 'good');
    }
  }
  // 8(a) graduation
  const p = S.player;
  if (p.certs.includes('8(a)') && p.eightAEnds && S.day === p.eightAEnds) log('Your nine years in the 8(a) program are over. No more 8(a) set-asides or sole-source awards.', 'bad');
  // drop stale, untracked leads
  S.opps = S.opps.filter(o => o.due > S.day);
  const untracked = S.opps.filter(o => !o.tracked);
  if (untracked.length > 40) { const drop = new Set(untracked.slice(0, untracked.length - 40).map(o => o.id)); S.opps = S.opps.filter(o => !drop.has(o.id)); }
}

/**
 * Fiscal year-end (September): offices spend what is left before it expires. Warm offices drop quick
 * micro-purchases and small set-asides with short deadlines; October starts slow under a continuing resolution.
 */
export function dailyFiscal() {
  const S = G.S, d = gameDate(S.day), m = d.getMonth();
  if (m === 8 && d.getDate() === 1 && S.registered) { log('Fiscal year-end: agencies are spending what is left of their budgets. Expect quick awards with short deadlines from offices that know you, all through September.', 'big'); toast('Fiscal year-end spending is on'); }
  if (m === 9 && d.getDate() === 1) {
    // continuing resolution: agencies cannot start new programs, so many upcoming RFPs slip (recompetes keep going)
    let n = 0;
    for (const o of S.opps) if ((o.stage === 'forecast' || o.stage === 'sources') && !o.recompete && o.tier !== 'vehicle' && o.rfpDay - S.day < 75 && G.rng.chance(0.5)) { const slip = G.rng.int(14, 40); o.rfpDay += slip; o.due += slip; n++; }
    if (S.registered) log(`New fiscal year under a continuing resolution: agencies cannot start new programs yet.${n ? ` ${n} RFP${n > 1 ? 's' : ''} you were watching slipped by two to six weeks.` : ''} Recompetes and option years carry on.`, n ? 'bad' : '');
  }
  if (m !== 8 || !S.registered || !G.rng.chance(0.22)) return;
  const warm = BUYERS.filter(b => rel(b.id) >= 15 && b.agency !== 'sled'); if (!warm.length) return;
  const b = G.rng.pick(warm), o = genOpp({ office: b.id, tier: G.rng.chance(0.65) ? 'micro' : 'sb', stage: 'rfp', seen: 'forecast' });
  o.due = S.day + (o.tier === 'micro' ? G.rng.int(5, 9) : G.rng.int(10, 14)); if (o.tier !== 'micro') { o.value = Math.min(o.value, 1.5e6); o.months = Math.min(o.months, 12); } o.capture = Math.max(o.capture, 25); o.tracked = true; (o as any).yearEnd = true; o.title += ' (year-end)';
  S.opps.push(o); log(`${b.short} has year-end money for ${o.title}. Proposals due ${dateLabel(o.due, { month: 'short', day: 'numeric' })}.`, 'good');
}
