// The business-development engine: forecasts mature into RFPs, warm offices tip you off,
// your BD staff work the pipeline, and contract vehicles open on-ramps and issue task orders.
import { G, log, toast, dateLabel, gameDate } from './ctx';
import { BALANCE as B } from '../config/balance';
import { BUYERS, VEHICLES } from '../config/content';
import type { Opp } from '../core/state';
import { genOpp, genVehicleOpp, rel, addRel, buyer, vehicle, canBid, winChance, evalOf, EVAL_NAME } from './opps';
import { assignLeads, freeSlots, nextLead, leadPool, leadPerson, leadLoads, leadOutput, supportOutput, leadsChanged, teamLog, personTally, first, directedOutput } from './leads';
import { tally } from './backoffice';
import { bdInsider } from './people';
import { wsCount, pastPerfCount } from './derived';
import { teamStat, decider, judgment, roleOf, working } from './roles';
import { leadShare, talent, needsDirection } from './leads';
import { appBoost, appCredit } from './apps';
/** A capture lead's pace on their pursuits by role: capture managers 1.2, account managers 0.7, analysts 0.5. */
const capF = (e: import('../core/state').Person) => Math.max(0.3, roleOf(e).fx['c.cap'] || 0);
/** Capture output from people leading nothing: they help on every pursuit, at their role's pace. */
function supportCap() { const loads = leadLoads('cap'); return leadPool('cap').filter(e => !loads.get(e.id)?.length && !needsDirection(e, 'cap')).reduce((a, e) => a + leadShare(e, 'cap') * talent(e) * capF(e), 0); }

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

/** Could you bid this once the RFP is out? (set-aside eligibility, registrations, clearances) */
const biddable = (o: Opp) => !canBid({ ...o, stage: 'rfp' });
/** Go/no-go: the win chance if capture works it before the RFP (today's number if the RFP is already out). */
const potential = (o: Opp) => o.stage === 'rfp' ? winChance(o, null) : winChance({ ...o, capture: Math.max(o.capture, 60), meets: Math.max(o.meets || 0, 2) }, null);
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
      if (o.tracked) { const e = leadPerson(o, 'cap'); log(`The RFP for ${o.title} is out. Proposals due ${dateLabel(o.due, { month: 'short', day: 'numeric' })}.${e ? ` ${first(e)} has the capture file ready for the proposal team.` : ''}`, 'good'); toast(`RFP released: ${o.title}`); }
    }
  }
  // warm offices tell you what's coming
  for (const b of BUYERS) if (rel(b.id) >= C.warmOfficeRel && rng.chance(C.warmForecastChance * rel(b.id) / 50)) {
    const o = genOpp({ office: b.id, stage: 'forecast', seen: 'forecast' }); S.opps.push(o);
    log(`Your contact at ${b.short} gave you a heads-up on ${o.title}, expected ${dateLabel(o.rfpDay, { month: 'short', year: 'numeric' })}.`, 'good');
  }
  // BD staff: find forecasts, warm up offices, and capture leads qualify and work their pursuits
  const bd = directedOutput('cap');
  if (bd > 0) {
    const pool = leadPool('cap');
    const find = teamStat('c.find') + 0.4 * teamStat('c.cap');
    const exp = C.bdForecastChance * find; for (let nf = Math.min(6, Math.floor(exp) + (rng.chance(exp - Math.floor(exp)) ? 1 : 0)); nf > 0; nf--) {
      // they look for work you can actually bid: a few tries to skip set-asides you no longer qualify for
      let o = genOpp({ stage: rng.chance(0.6) ? 'forecast' : 'sources', seen: 'forecast' });
      for (let k = 0; k < 3 && !biddable(o); k++) o = genOpp({ stage: o.stage, seen: 'forecast' });
      S.opps.push(o); tally('bd', 'found', 1); const who = pool.length ? rng.pick(pool) : null; if (who) personTally(who.id, 'found'); log(`${who ? first(who) : 'Your BD team'} found ${o.title} on the ${buyer(o.office).short} forecast.`); }
    assignLeads('cap');
    // go/no-go: a capture manager with room picks the best untracked opportunity you can compete for
    const tries = Math.min(freeSlots('cap'), 1 + Math.floor(bd / 4));
    // the call is made by whoever owns go/no-go: a capture manager or growth executive reads the odds well, anyone else less so
    const dc = decider('qualify');
    for (let i = 0; i < tries && dc && rng.chance(Math.min(0.6, 0.18 * bd)); i++) {
      const cands = S.opps.filter(o => !o.tracked && o.tier !== 'vehicle' && o.due > S.day + 10 && biddable(o) && !((o as any).nogo > S.day - 30))
        .map(o => ({ o, c: Math.max(1, potential(o) + judgment(o.id, dc)) })).sort((a, b) => b.o.value * b.c - a.o.value * a.c);
      const pick = cands.find(x => x.c >= 10) || cands[0];
      const who = nextLead('cap'); if (!pick || !who) break;
      if (pick.c >= 10) {
        pick.o.tracked = true; (pick.o as any).autoLead = who.id; leadsChanged(); tally('bd', 'tracked', 1); personTally(who.id, 'qualified');
        teamLog(`${dc!.e.name} qualified ${pick.o.title} for ${buyer(pick.o.office).short} (go, about ${pick.c}% if we work it, by their read)${dc!.e === who ? ' and is leading the pursuit' : `. ${who.name} is leading the pursuit`}.`, who, 'good');
      } else {
        (pick.o as any).nogo = S.day; tally('bd', 'nogo', 1);
        if (S.day - ((S as any).lastNoGo || -99) >= 7) { (S as any).lastNoGo = S.day; teamLog(`${first(dc!.e)} looked at ${pick.o.title} and passed (no-go, about ${pick.c}% even if we work it, by their read).`, dc!.e); }
        break;
      }
    }
    const tracked = S.opps.filter(o => o.tracked && o.stage !== 'rfp' && o.tier !== 'vehicle');
    const loads = leadLoads('cap'), sup = supportCap();
    for (const o of tracked) {
      const e = leadPerson(o, 'cap');
      const out = (e ? leadOutput(e, 'cap', loads.get(e.id)?.length || 1) * capF(e) : 0) + sup / tracked.length;
      const crm = appBoost('bd.capture'), g = Math.min(100, o.capture + C.bdDailyCapture * out * (1 + crm) * (1 - o.capture / 110) * (bdInsider(o.office) ? 1.5 : 1)) - o.capture; o.capture += g; tally('bd', 'cap', g); if (crm) appCredit('bd.capture', g * crm / (1 + crm)); if (e) personTally(e.id, 'cap', g);
      if (!e) continue;
      // the lead does the visible steps on their own: answer the sources sought, meet the program office
      if (o.stage === 'sources' && !o.rfiDone && rng.chance(0.2)) {
        const gain = (C.rfiBase * 0.6 + e.skill * 0.5) * (1 - o.capture / 120); o.rfiDone = true; o.capture = Math.min(100, o.capture + gain); tally('bd', 'rfi', 1); personTally(e.id, 'rfi');
        teamLog(`${e.name} answered the sources sought for ${o.title} (capture +${Math.round(gain)}).`, e);
      } else if (rel(o.office) < C.meetMinRel && rng.chance(0.15)) {
        addRel(o.office, C.researchRel); tally('bd', 'intro', 1); personTally(e.id, 'intro');
        if (rel(o.office) >= C.meetMinRel) teamLog(`${e.name} worked the phones at ${buyer(o.office).short}. They will take a meeting about ${o.title} now.`, e);
      } else if (rel(o.office) >= C.meetMinRel && (o.meets || 0) < 2 && (!o.lastMeet || S.day - o.lastMeet >= C.meetCooldown * 2) && rng.chance(0.12)) {
        o.meets = (o.meets || 0) + 1; o.lastMeet = S.day; addRel(o.office, C.meetRel * 0.5); tally('bd', 'meets', 1); personTally(e.id, 'meets');
        const learned = !o.evKnown ? ` They will buy it as ${EVAL_NAME[evalOf(o)].toLowerCase()}.` : o.meets >= 2 ? ' Now we know their pain points.' : '';
        if (o.stage !== 'rfp') o.evKnown = true;
        teamLog(`${e.name} met ${buyer(o.office).short} about ${o.title}.${learned}`, e);
      }
    }
    const relOut = teamStat('c.rel') + 0.3 * teamStat('c.cap');
    if (tracked.length) addRel(rng.pick(tracked).office, 0.3 * relOut * C.bdRelMult); else addRel(rng.pick(BUYERS).id, 0.6 * relOut * C.bdRelMult);
    tally('bd', 'rel', (tracked.length ? 0.3 : 0.6) * relOut * C.bdRelMult);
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
    const hold = S.vehicles[v.id] as any;
    if (hold?.status === 'held') {
      if (!hold.until) hold.until = hold.day + 3600; // older saves
      // a year before the seat ends, the follow-on vehicle is competed; holders must win a seat again
      if (!hold.recomp && S.day >= hold.until - 360) { hold.recomp = true; const o = genVehicleOpp(v.id, 'sources'); S.opps.push(o); log(`${v.name} is being recompeted. Your seat ends ${dateLabel(hold.until, { month: 'short', year: 'numeric' })}: win a seat on the follow-on to keep getting task orders.`, 'big'); toast(`${v.name} recompete announced`); }
      if (S.day >= hold.until && !hold.rePend) { delete S.vehicles[v.id]; log(`Your seat on ${v.name} has ended. Task orders you already won keep running, but no new ones will come.`, 'bad'); continue; }
    }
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
