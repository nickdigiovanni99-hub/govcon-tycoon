// The business-development engine: forecasts mature into RFPs, warm offices tip you off,
// your BD staff work the pipeline, and contract vehicles open on-ramps and issue task orders.
import { G, log, toast, dateLabel } from './ctx';
import { BALANCE as B } from '../config/balance';
import { BUYERS, VEHICLES } from '../config/content';
import { genOpp, genVehicleOpp, rel, addRel, buyer, vehicle } from './opps';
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
    if (rng.chance(Math.min(0.9, C.bdForecastChance * bd))) { const o = genOpp({ stage: rng.chance(0.6) ? 'forecast' : 'sources', seen: 'forecast' }); S.opps.push(o); log(`Your BD team found ${o.title} on the ${buyer(o.office).short} forecast.`); }
    const tracked = S.opps.filter(o => o.tracked && o.stage !== 'rfp' && o.tier !== 'vehicle');
    for (const o of tracked) { o.capture = Math.min(100, o.capture + C.bdDailyCapture * bd / tracked.length * (1 - o.capture / 110)); }
    if (tracked.length) addRel(rng.pick(tracked).office, 0.3 * bd); else addRel(rng.pick(BUYERS).id, 0.6 * bd);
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
