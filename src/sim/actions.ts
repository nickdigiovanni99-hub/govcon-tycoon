import { carImpression, carImpressionNote } from './dealer';
import { storyAct } from './story';
import { QG_FOR, qgMult } from './quickgames';
import { drinksGo } from './drinks';
import { mealBlock, mealTake } from './meals';
import { careerAct, careerWin, dailyCareer, weeklyChallenges } from './career';
import { sched, fmtHour } from './schedule';
import { hasFurniture, roomKey, hasDiningTable } from './rooms';
import { moveHome, friendDinner } from './homes';
import { hasPerk, PERKS } from './perks';
import { dressMeetMult } from './culture';
import { recordTask, burnoutCostMult } from './wellbeing';
import { lifeAct, lifeStep, lifeSocial, founderOnLeave, endLeaveEarly } from './life';
import { hasCap } from './capabilities';
import { hasAmenity } from './amenities';
import { appBoost } from './apps';
import { learnIntel } from './intel';
import { G, log, toast, changed, clockLabel, dateLabel, money } from './ctx';
import { mastery, buffActive, MINIGAMES } from './minigames';
const quizMult = () => (1 + 0.02 * mastery('quiz')) * (buffActive('sharp') ? 1.2 : 1);
const meetMult = () => quizMult() * dressMeetMult();
import { BALANCE as B } from '../config/balance';
import { CPARS } from './finance';
import { SKILL_NAMES, type SkillId } from '../config/content';
import { clamp } from '../core/modifiers';
import { post } from '../core/ledger';
import { genOpp, buyer, officesOf, rel, addRel, field, evalOf } from './opps';
import { BUYERS } from '../config/content';
import { CAR_MODELS } from '../config/city';
import { payPersonal, personal } from './money';
import { baseEnergy, fitnessBonus, nextEnergyTier, hasCert, addRep } from './derived';
import { reviewReady, runReview, REVIEWS, qaReady, askQuestions } from './bids';
import { writePage, pageCost, pagesOf, pageCount } from './propwork';
import { checkAchievements } from './achievements';
import { sleep } from './time';
import { addPrel, partnerOuting, prel } from './partners';
import { fly, rentCar, curCity } from './travel';
import { cityOf } from '../config/cities';
import { hostPartner, socialize, teamSocial, stretch, homeGymExercises, HOME_GYM_MULT } from './hosting';

/** What one of your own courses costs: less with an e-learning library. */
export const courseCost = () => Math.round((B.actions as any).course.cost * (1 - appBoost('train.cost')));
// Actions cost energy now and take game time: the CEO is busy until the clock catches up.
let pendingHours = 0;
/** How each action uses the clock. Meetings, outings, travel and the gym skip ahead; writing and contract work
 *  keep you busy while the clock runs at normal speed (desk tasks still work meanwhile); desk tasks take no time. */
export const INSTANT_ACTS = new Set(['rentCar', 'register', 'scan', 'research', 'qa', 'books', 'linkedin', 'compIntel', 'admin', 'chore', 'applyveh', 'cred', 'keyPerson', 'workshare', 'buyCar', 'clubJoin', 'dayPass']);
export const REALTIME_ACTS = new Set(['writeProp', 'review', 'deliver', 'rebut', 'rfi', 'solution', 'vehicleProp']);
let curAct = '';
export const clockKind = (name: string) => INSTANT_ACTS.has(name) ? 'instant' : REALTIME_ACTS.has(name) ? 'realtime' : 'skip';
export function spend(energy: number, hours: number) {
  const S = G.S;
  if (INSTANT_ACTS.has(curAct)) hours = 0;
  if (S.busy && !((S.busy as any).rt && hours === 0)) return `You are busy (${S.busy.label}) until ${clockLabel(S.busy.until)}.`;
  if (founderOnLeave()) return `You are on parental leave until ${dateLabel((S as any).leaveUntil)}. Your team has it. (Founder app: come back early.)`;
  energy = Math.round(energy * burnoutCostMult());
  if (S.energy < energy) return `Not enough energy (need ${energy}). Hit the gym, grab a coffee, take a break, or sleep.`;
  if (S.hour + hours > B.time.dayEnd + 0.01) return 'Not enough hours left tonight. Time to sleep.';
  S.energy -= energy; pendingHours += hours; return '';
}
export function gainXP(skill: SkillId, amt: number) {
  const p = G.S.player; amt *= p.bg === 'grad' ? B.xp.gradMult : 1;
  p.xp[skill] += amt;
  const need = p.skills[skill] * B.xp.perLevel;
  if (p.xp[skill] >= need && p.skills[skill] < 10) { p.xp[skill] -= need; p.skills[skill]++; log(`Your ${SKILL_NAMES[skill]} skill rose to ${p.skills[skill]}.`, 'good'); toast(`${SKILL_NAMES[skill]} up to ${p.skills[skill]}`);
    const pk = PERKS.find(x => x.skill === skill && x.at === p.skills[skill]); if (pk) { log(`New perk unlocked: ${pk.name}. ${pk.text}`, 'big'); toast(`Perk unlocked: ${pk.name}`); } }
}
export function updateMaxEnergy() {
  const S = G.S, before = S.maxEnergy;
  S.maxEnergy = baseEnergy() + fitnessBonus(S.fitness) + ((S as any).careerEnergy || 0);
  if (S.energy > S.maxEnergy) S.energy = S.maxEnergy;
  return S.maxEnergy - before;
}
const A = B.actions;
type ActionFn = (arg?: string) => string;
// ---------- city visits (v0.4) ----------
export function clubUntil(c: string) { const S = G.S as any; return S.clubs?.[c] ?? (c === 'dc' ? S.clubUntil : undefined) ?? -1; }
export function invite(co: string, days: number) { const S = G.S as any; S.invites = (S.invites || []).filter((i: any) => i.co !== co && i.until >= S.day); S.invites.push({ co, until: S.day + days }); }
export function hasInvite(co: string) { const S = G.S as any; return (S.invites || []).some((i: any) => i.co === co && i.until >= S.day); }
/** Can you get past security at an agency building? A contract there, a strong relationship, or an escort. */
export function badgeFor(agency: string): { ok: boolean; why: string } {
  const S = G.S as any;
  if (agency === 'sled') return { ok: true, why: 'A public building: sign in at the front desk.' };
  if (S.contracts.some((c: any) => c.agency === agency)) return { ok: true, why: 'Contractor badge: you have work here.' };
  const best = BUYERS.filter(b => b.agency === agency).reduce((m, b) => Math.max(m, rel(b.id)), 0);
  if (best >= B.capture.meetMinRel) return { ok: true, why: 'A program office you know is escorting you in.' };
  return { ok: false, why: `Security needs a badge or an escort. Win work here, or build a relationship of ${B.capture.meetMinRel}+ with one of its buying offices (your best is ${Math.round(best)}).` };
}
const charge = (amt: number, m: string, a = 'bd') => { if (a === 'personal') { payPersonal(amt, m); return; } post(G.S, { d: G.S.day, a: a as any, pl: -amt, cash: -amt, m }); };
export const ACTIONS: Record<string, ActionFn> = {
  clubJoin: (city) => {
    const S = G.S as any, c = city || curCity(), price = c === 'dc' ? 180 : 95; if (S.cash + personal() < price) return `Membership is ${money(price)}.`;
    charge(price, `Gym membership, ${cityOf(c).name}`, 'personal'); (S.clubs ||= {})[c] = S.day + 30; if (c === 'dc') S.clubUntil = S.day + 30;
    log(`You joined the gym in ${cityOf(c).name} for 30 days.`, 'good'); return '';
  },
  dayPass: () => {
    const S = G.S as any; if (S.cash + personal() < 35) return 'A day pass is $35.';
    charge(35, `Gym day pass, ${cityOf(curCity()).name}`, 'personal'); (S.passes ||= {})[curCity()] = S.day; return '';
  },
  clubWorkout: (arg) => {
    const S = G.S as any, c = curCity();
    if (!(clubUntil(c) >= S.day) && S.passes?.[c] !== S.day) return 'Members and day-pass holders only.';
    const f0 = S.fitness, err = ACTIONS.workout('gym' + (arg ? ':' + arg : '')); if (err) return err;
    if (c === 'dc') S.fitness = f0 + (S.fitness - f0) * 1.2; return '';
  },
  fly: (to) => fly(to!, spend),
  rentCar: () => rentCar(),
  buyCar: (arg) => {
    const S = G.S as any, [model, color] = String(arg).split('|'), m = (CAR_MODELS as any)[model]; if (!m) return 'Unknown car.';
    if (personal() < m.price && S.cash < m.price) return `You need ${money(m.price)} for the ${m.name}.`;
    charge(m.price, `Bought a ${m.name}`, 'personal'); S.garage = [...(S.garage || []), { model, color, bought: S.day }]; S.car = { model, color };
    log(`You drove a new ${m.name} off the lot at Beltway Motors.`, 'good'); return '';
  },
  visit: (office) => {
    const S = G.S, b = buyer(office!); const bd = badgeFor(b.agency); if (!bd.ok) return bd.why;
    const e = spend(A.visit.e, A.visit.h); if (e) return e;
    const qm = qgMult('visit') * carImpression('gov'); addRel(b.id, (B.capture.researchRel * 1.6 + S.player.skills.bd * 0.6) * Math.max(0, 1 - rel(b.id) / 90) * qm);
    let found = '';
    if (G.rng.chance(B.capture.researchForecast * 1.4)) { const o = genOpp({ office: b.id, stage: 'forecast', seen: 'forecast' }); S.opps.push(o); o.capture = 10; found = ` They mentioned ${o.title} is coming.`; }
    gainXP('bd', 7); log(`You walked the halls at ${b.short} and met the program staff in person.${found}${carImpressionNote('gov')}`, 'good'); return '';
  },
  lunch: (office) => {
    const S = G.S, b = buyer(office!), cost = 92.4;
    if (rel(b.id) < 15) return `Nobody at ${b.short} knows you well enough for lunch yet (relationship 15 needed).`;
    if (S.cash < cost) return 'Not enough cash for lunch.';
    { const mb = mealBlock('lunch'); if (mb) return mb; }
    const e = spend(A.lunch.e, A.lunch.h); if (e) return e; mealTake('lunch', `the ${b.short} team`);
    charge(cost, `Lunch with ${b.short}`);
    addRel(b.id, (5 + S.player.skills.bd * 0.5) * qgMult('lunch')); S.energy = Math.min(S.maxEnergy, S.energy + 8);
    gainXP('bd', 6); log(`Lunch with a ${b.short} program manager. You learned what keeps them up at night.`, 'good'); return '';
  },
  eat: () => {
    const S = G.S, cost = 18.75; if (S.cash < cost) return 'Not enough cash.';
    const e = spend(0, A.eat.h); if (e) return e;
    charge(cost, 'Meal', 'personal'); S.energy = Math.min(S.maxEnergy, S.energy + 18); return '';
  },
  teaming: (co) => {
    const S = G.S as any;
    if (S.exclusive && S.exclusive.until >= S.day && S.exclusive.co !== co) return `You promised ${S.exclusive.co} exclusivity until ${dateLabel(S.exclusive.until, { month: 'short', day: 'numeric' })}.`;
    if (!hasInvite(co!)) return `The front desk at ${co} does not have you on the list. Meet their BD people while networking and they will invite you.`;
    const e = spend(A.teaming.e, A.teaming.h); if (e) return e;
    S.invites = S.invites.filter((i: any) => i.co !== co);
    const qm = qgMult('teaming'), o = genOpp({ tier: 'sub', seen: 'network' }); o.prime = co as string; o.capture = Math.round(30 * qm); o.tracked = true; o.due = S.day + G.rng.int(14, 24); S.opps.push(o);
    addRep(1); gainXP('bd', 10); addPrel(co as string, 6 * qm);
    log(`Teaming meeting at ${co}. They want you on ${o.title} as a subcontractor, with a strong head start.`, 'good'); return '';
  },
  mixer: () => {
    const S = G.S as any, cost = 45; if (S.mixDay === S.day) return 'You already worked the room tonight. Same faces, same shrimp.';
    if (S.cash < cost) return 'Tickets are $45.';
    const e = spend(A.mixer.e, A.mixer.h); if (e) return e;
    charge(cost, 'Networking night ticket'); S.mixDay = S.day;
    let met = 0;
    const qm = qgMult('mixer');
    for (let i = 0; i < 2; i++) { if (G.rng.next() < (0.35 + S.player.skills.bd * 0.04) * qm) { const o = genOpp({ tier: 'sub', seen: 'network' }); o.capture = 15; o.tracked = true; o.due = S.day + G.rng.int(12, 20); S.opps.push(o); invite(o.prime as string, 21); addPrel(o.prime as string, 4); met++; } }
    S.contacts += 3; gainXP('bd', 10);
    log(met ? `Networking night: ${met} prime${met > 1 ? 's' : ''} invited you to their offices to talk teaming.` : 'Networking night: three new cards in your pocket, no teaming leads yet.', met ? 'good' : ''); return '';
  },
  host: (co) => { const r = hostPartner(String(co), spend, G.S.player.skills.bd); if (!r) gainXP('bd', 6); return r; },
  socialize: (arg) => { const [eid, kind] = String(arg).split('|'); const r = socialize(eid, kind, spend, G.S.player.skills.lead); if (!r) gainXP('lead', 2); return r; },
  teamSocial: () => { const r = teamSocial(spend); if (!r) gainXP('lead', 4); return r; },
  stretch: () => stretch(spend),
  moveHome: (arg) => { const [id, mode] = String(arg).split('|'); return moveHome(id, mode || 'rent', spend); },
  friendDinner: () => friendDinner(spend, hasDiningTable()),
  life: (arg) => lifeAct(String(arg), spend),
  lifeStep: (arg) => lifeStep(String(arg), spend),
  endLeave: () => endLeaveEarly(),
  drinks: (arg) => drinksGo(String(arg || 'here'), spend),
  partner: (arg) => { const [co, kind] = String(arg).split('|'); const r = partnerOuting(co, kind, spend, G.S.player.skills.bd); if (!r) gainXP('bd', 5); return r; },
  minigame: (id) => { const d = MINIGAMES[id || '']; if (!d) return 'Unknown game.'; return spend(d.e, d.h); },
  register: () => {
    const S = G.S; if (S.registered) return 'Already registered.';
    const e = spend(A.register.e, A.register.h); if (e) return e;
    S.registered = true; log('You registered in SAM and got your UEI and CAGE code. You can now bid as a prime.', 'good'); return '';
  },
  scan: () => {
    const S = G.S, e = spend(A.scan.e, A.scan.h); if (e) return e;
    const qm = qgMult('scan'), n = Math.max(1, Math.round((1 + (G.rng.chance(0.3 + S.player.skills.bd * 0.07) ? 1 : 0) + (G.rng.chance(0.15) ? 1 : 0)) * qm + (qm >= 1.35 ? 1 : 0)));
    for (let i = 0; i < n; i++) S.opps.push(genOpp({ stage: G.rng.chance(B.capture.samSourcesShare) ? 'sources' : 'rfp', seen: 'sam' }));
    gainXP('bd', 6); log(`You scanned SAM and found ${n} new opportunit${n > 1 ? 'ies' : 'y'}.`); return '';
  },
  research: (office) => {
    const S = G.S, C = B.capture, e = spend(A.research.e, A.research.h); if (e) return e;
    const b = buyer(office!), qm = qgMult('research'); addRel(b.id, (C.researchRel + S.player.skills.bd * 0.5) * Math.max(0, 1 - rel(b.id) / C.researchCap) * qm);
    let found = '';
    if (G.rng.chance(C.researchForecast * qm)) { const o = genOpp({ office: b.id, stage: 'forecast', seen: 'forecast' }); S.opps.push(o); found = ` Their forecast lists ${o.title}, RFP expected around ${dateLabel(o.rfpDay, { month: 'short', day: 'numeric' })}.`; }
    const intel = G.rng.chance(Math.min(0.95, 0.5 * qm)) ? learnIntel(b.id) : '';
    gainXP('bd', 4); log(`You studied ${b.short}: budget justifications, org chart, procurement forecast.${found}${intel}`, found || intel ? 'good' : ''); return '';
  },
  writeProp: (arg) => {
    const [pid, acc, wpm] = (arg || '').split('|');
    const S = G.S, p = S.props.find(x => x.id === pid); if (!p) return 'No proposal.';
    if (p.submitted) return 'Already submitted.';
    if (p.progress >= 100 || pagesOf(p).length >= pageCount(p)) return 'Every page is written. Submit it.';
    const c = pageCost(p), e = spend(c.e, c.h); if (e) return e;
    // typed pages pass their accuracy and speed after the id; a bare id is a quick draft
    writePage(p, acc ? Math.max(0, Math.min(1, +acc)) : undefined, +wpm || 0);
    gainXP('prop', acc ? 5 : 3); return '';
  },
  qa: (pid) => {
    const p = G.S.props.find(x => x.id === pid); if (!p || !qaReady(p)) return 'The questions period is closed.';
    const e = spend(A.qa.e, A.qa.h); if (e) return e;
    askQuestions(p); { const m = qgMult('qa'); if (m !== 1) (p as any).qaq = m; } gainXP('prop', 3); return '';
  },
  review: (arg) => {
    const S = G.S, [pid, kind] = String(arg).split('|'), p = S.props.find(x => x.id === pid); if (!p) return 'No proposal.';
    if (!reviewReady(p, kind)) return `Not ready for a ${REVIEWS[kind]?.name.toLowerCase() || 'review'}.`;
    const half = hasPerk('colorTeams') ? 0.5 : 1;
    const e = spend(Math.round(A.review.e * half), A.review.h); if (e) return e;
    { const m = qgMult('review'); if (m !== 1) ((p as any).rvq ||= {})[kind] = m; }
    runReview(p, kind); gainXP('prop', 5); return '';
  },
  deliver: (cid) => {
    const S = G.S, c = S.contracts.find(x => x.id === cid); if (!c) return 'No contract.';
    const used = S.contracts.reduce((a, x) => a + x.selfDays, 0);
    if (used >= B.delivery.founderMaxDays) return `You have already billed ${used} days this month. Hire help.`;
    const e = spend(A.deliver.e, A.deliver.h); if (e) return e;
    const tech = ['swe', 'cyber', 'data', 'itops'].includes(c.lcats[0].fn);
    const qm = qgMult('deliver'); // ticket triage: a sharp day gets more done
    c.selfDays += B.delivery.founderDaysPerSession * (S.player.bg === 'engineer' && tech ? B.delivery.engineerPerk : 1) * qm;
    gainXP(tech ? 'tech' : 'lead', 7); log(`You put in a day of delivery on ${c.title}.`); return '';
  },
  /** Answer a poor interim CPARS in writing: a sharp rebuttal can move this month's rating up one step. Once per rating. */
  rebut: (cid) => {
    const S = G.S, c = S.contracts.find(x => x.id === cid) as any; if (!c) return 'No contract.';
    if (c.rebutAt === c.cpars.length) return 'You already answered this rating.';
    const last = c.cpars[c.cpars.length - 1]; if (last == null || last > 2) return 'Only marginal or unsatisfactory ratings can be rebutted.';
    const e = spend(A.rebut.e, A.rebut.h); if (e) return e;
    c.rebutAt = c.cpars.length;
    const odds = Math.min(0.85, 0.35 * qgMult('rebut') + (c.kd ? 0.1 : 0) + (hasPerk('ghostwriter') ? 0.1 : 0));
    if (G.rng.next() < odds) { c.cpars[c.cpars.length - 1] = last + 1; c.avgCpars = c.cpars.reduce((a: number, b: number) => a + b, 0) / c.cpars.length; log(`The contracting officer accepted your rebuttal on ${c.title}: the rating moves up to ${CPARS[last + 1]}.`, 'good'); }
    else log(`The contracting officer kept the ${CPARS[last]} rating on ${c.title}, but your rebuttal is in the file.`);
    gainXP('prop', 6); return '';
  },
  course: (skill) => {
    const S = G.S, fee = courseCost(); if (S.cash < fee) return `Courses cost $${fee}.`;
    const e = spend(A.course.e, A.course.h); if (e) return e;
    post(S, { d: S.day, a: 'training', pl: -fee, cash: -fee, m: 'Course: ' + SKILL_NAMES[skill as SkillId] });
    gainXP(skill as SkillId, Math.round(18 * qgMult('course'))); log(`You took an online course in ${SKILL_NAMES[skill as SkillId]}.`); return '';
  },
  books: () => {
    const e = spend(A.books.e, A.books.h); if (e) return e;
    const m = qgMult('books'); gainXP('fin', Math.round(6 * m));
    if (m >= 1.35) { G.S.rep = Math.min(100, G.S.rep + 1); log('Flawless close. You caught a duplicate vendor charge before the auditor did. +1 rep.', 'good'); }
    else log(m < 0.9 ? 'You reconciled the books, eventually. Two receipts are still a mystery.' : 'You reconciled the books. The DCAA auditor in your head is satisfied.'); return '';
  },
  linkedin: () => {
    const S = G.S, e = spend(A.linkedin.e, A.linkedin.h); if (e) return e;
    if (G.rng.chance((0.35 + S.player.skills.bd * 0.05) * qgMult('linkedin'))) { S.contacts++; log('A LinkedIn connection turned into a real conversation. +1 contact.', 'good'); }
    else log('You posted about "mission-focused solutions." Crickets.');
    gainXP('bd', 3); return '';
  },
  workout: (arg) => {
    const S = G.S as any, E = B.energy;
    if (S.lastWorkout === S.day) return 'You already worked out today. Rest is part of training.';
    // you have to actually be at a gym: your building's gym, a club, or the autopilot's morning trip
    // or at home on equipment you own (build mode, Home gym), for a little less fitness and no drive
    const parts = String(arg || '').split(':'), home = parts[0] === 'home';
    if (home && !homeGymExercises().length) return 'You have no gym equipment at home. Buy a treadmill, a bench or dumbbells in build mode (B), or go to the gym.';
    if (home && S.scene && S.scene !== 'apartment') return 'Your home gym is at home. Head back to your apartment first.';
    if (!home && parts[0] !== 'gym' && S.scene !== 'gym') return 'Workouts happen at a gym, or at home once you own some equipment. Drive to Iron District Gym next to your apartment, or furnish a home gym in build mode.';
    // q = how well you did in the gym session (0..1); a cardio + strength mix earns a little extra
    const q = parts[1] != null && parts[1] !== '' ? Math.max(0, Math.min(1, +parts[1] || 0)) : 0.7, mix = parts[2] === '1';
    const qMult = (0.45 + q * 0.85) * (mix ? 1.1 : 1);
    const e = spend(A.workout.e, A.workout.h); if (e) return e;
    S.lastWorkoutQ = q;
    S.streak = S.lastWorkout === S.day - 1 ? (S.streak || 0) + 1 : 1;
    S.lastWorkout = S.day; S.stats.workouts++;
    S.fitness = +(S.fitness + (E.perWorkout + (S.streak >= 3 ? E.streak3 : 0) + (S.streak >= 14 ? E.streak14 : 0)) * (1 + 0.04 * mastery('lift')) * (buffActive('pumped') ? 1.3 : 1) * qMult * (hasAmenity('gym') ? 1.1 : 1) * (home ? HOME_GYM_MULT : 1)).toFixed(2);
    const up = updateMaxEnergy(), nx = nextEnergyTier(S.fitness);
    if (up > 0) { log(`Workout streak ${S.streak}. Max energy is now ${S.maxEnergy}.`, 'good'); if (up >= 5 || S.maxEnergy % 50 === 0) toast(`Max energy ${S.maxEnergy}`); }
    else log(`Solid workout. Streak ${S.streak} day${S.streak > 1 ? 's' : ''}.${nx ? ` Keep going: ${nx.energy} max energy at fitness ${nx.at}.` : ''}`);
    S.energy = Math.min(S.maxEnergy, S.energy + E.endorphins); return '';
  },
  coffee: (arg) => {
    const S = G.S, E = B.energy;
    // your own espresso machine at home, or the office coffee bar from build mode, makes it a dollar or free
    const own = arg === 'home' ? hasFurniture(roomKey('apartment'), 'coffee') : arg === 'office' ? hasFurniture(roomKey('office'), 'coffee') : false;
    if (arg === 'home' && !own) return 'Buy an espresso machine in build mode first.';
    const bar = hasAmenity('coffee') || arg === 'office';
    if (!bar && S.cash < E.coffeeCost) return `Not even $${E.coffeeCost}? Ouch.`;
    if (S.coffeeDay !== S.day) { S.coffeeDay = S.day; S.coffees = 0; }
    if ((S.coffees || 0) >= E.coffeeMax) return 'Two coffees is your limit. Your hands are shaking.';
    const e = spend(0, A.coffee.h); if (e) return e;
    S.coffees = (S.coffees || 0) + 1; (S as any).lastCoffeeHour = S.hour; if (!bar) payPersonal(arg === 'home' ? 1 : E.coffeeCost, 'Coffee');
    S.energy = Math.min(S.maxEnergy, S.energy + E.coffee + (bar ? 4 : 0)); return '';
  },
  // ---- at home or the office (build mode furniture) ----
  cook: () => {
    const S = G.S as any; if (!haveHere('cook')) return 'You need a kitchen or a fridge here. Buy one in build mode (B).';
    if (S.cookDay === S.day && (S.cooks || 0) >= 2) return 'Two home-cooked meals is plenty for one day.';
    const e = spend(0, 0.75); if (e) return e;
    if (S.cookDay !== S.day) { S.cookDay = S.day; S.cooks = 0; } S.cooks++;
    payPersonal(7, 'Groceries'); S.energy = Math.min(S.maxEnergy, S.energy + 16);
    log(G.rng.pick(['You cooked. It was edible.', 'Pasta again. Reliable, like a firm-fixed-price contract.', 'You made a real meal. Your mother would be proud.'])); return '';
  },
  unwind: (arg) => {
    const S = G.S as any, what = arg === 'tv' ? 'tv' : arg === 'relax' ? 'relax' : 'play';
    if (!haveHere(what)) return what === 'tv' ? 'There is no TV here. Buy one in build mode (B).' : what === 'relax' ? 'Nothing to relax in here yet. Try a bath, a sauna, a hot tub or a massage chair from build mode (B).' : 'Nothing fun here yet. Buy a gaming setup, an arcade cabinet or a pool table in build mode (B).';
    if (S.unwindDay !== S.day) { S.unwindDay = S.day; S.unwinds = 0; }
    const e = spend(0, 1); if (e) return e;
    if (S.unwinds < 2 && S.wb) S.wb.burn = Math.max(0, S.wb.burn - (what === 'relax' ? 2 : 1.5));
    S.unwinds++;
    if (what === 'relax') { log(G.rng.pick(['An hour of doing absolutely nothing. You feel human again.', 'The heat did its job. Your shoulders came down from your ears.', 'You stopped thinking about the protest for a whole hour.'])); return ''; }
    log(what === 'tv' ? G.rng.pick(['You watched an episode. Then three more.', 'A documentary about the Pentagon budget. Relaxing, somehow.', 'You fell asleep during the opening credits.']) : G.rng.pick(['You played for an hour and won nothing. Perfect.', 'New high score. Nobody will ever know.', 'You ran the table. Rack them up again.'])); return '';
  },
  nap: () => {
    const S = G.S as any; if (S.napDay === S.day) return 'One nap a day. Any more and it is just sleeping.';
    const e = spend(0, 1); if (e) return e;
    S.napDay = S.day; S.energy = Math.min(S.maxEnergy, S.energy + 15); log('Power nap. You wake up sharper.'); return '';
  },
  network: () => {
    const S = G.S, e = spend(A.network.e, A.network.h); if (e) return e;
    const r = G.rng.next() / qgMult('network');
    if (r < 0.25 + S.player.skills.bd * 0.04) {
      S.contacts++; const o = genOpp({ tier: 'sub', seen: 'network' }); o.capture = 15; o.tracked = true; o.due = S.day + G.rng.int(12, 20); S.opps.push(o);
      invite(o.prime as string, 21); addPrel(o.prime as string, 4);
      log(`You met a BD lead from ${o.prime}. They want a small business teammate for ${o.title}, and invited you to drop by their office.`, 'good');
    } else if (r < 0.6) { S.contacts++; log('You traded cards with a program manager. +1 contact.', 'good'); }
    else log('Lots of small talk, nothing concrete. That is networking.');
    gainXP('bd', 5); return '';
  },
  conference: () => {
    const S = G.S as any, cost = 395; if (S.confDay === S.day) return 'You already did the conference today. Your badge lanyard needs a rest.';
    if (S.cash < cost) return 'Conference passes are $395.';
    const e = spend(A.conference.e, A.conference.h); if (e) return e;
    charge(cost, 'Industry conference pass'); S.confDay = S.day;
    const offs = BUYERS.filter(b => b.agency !== 'sled'), seen = new Set<string>(); let intel = '';
    for (let i = 0; i < 3; i++) { const b = G.rng.pick(offs); if (seen.has(b.id)) continue; seen.add(b.id); addRel(b.id, 2 + S.player.skills.bd * 0.3); if (!intel) { const t = learnIntel(b.id); if (t) intel = ` At the ${b.short} panel:${t}`; } }
    let lead = '';
    if (G.rng.chance(0.5 + S.player.skills.bd * 0.03)) { const b = G.rng.pick(offs), o = genOpp({ office: b.id, stage: 'sources', seen: 'forecast' }); o.capture = 10; o.tracked = true; S.opps.push(o); lead = ` A ${b.short} speaker previewed ${o.title}, so it is in your pipeline.`; }
    S.contacts += 6; gainXP('bd', 12);
    log(`Industry conference: six new contacts and warmer relationships with ${seen.size} buyer offices.${lead}${intel}`, 'good'); return '';
  },
  industryDay: (arg) => {
    const S = G.S, C = B.capture, e = spend(A.industryDay.e, A.industryDay.h); if (e) return e;
    const b = BUYERS.find(x => x.id === arg) || G.rng.pick(officesOf(arg!));
    const qm = qgMult('industryDay'); addRel(b.id, (C.industryRel + S.player.skills.bd * 0.5) * Math.max(0.1, 1 - rel(b.id) / C.industryCap) * qm);
    const o = genOpp({ office: b.id, stage: 'sources', seen: 'forecast' }); o.capture = Math.round(C.industryCapture * qm); o.tracked = true; S.opps.push(o);
    const intel = G.rng.chance(0.3 * qm) ? learnIntel(b.id) : '';
    gainXP('bd', 8); log(`At the ${b.short} industry day you met the program team behind ${o.title}. It is in your pipeline with a head start.${intel}`, 'good'); return '';
  },
  meet: (oid) => {
    const S = G.S, C = B.capture, o = S.opps.find(x => x.id === oid); if (!o) return 'That pursuit is gone.';
    if (rel(o.office) < C.meetMinRel) return `${buyer(o.office).short} won't take a meeting yet (relationship ${Math.round(rel(o.office))} of ${C.meetMinRel} needed). Research them or go to an industry day first.`;
    if (o.lastMeet && S.day - o.lastMeet < C.meetCooldown) return `You met them ${S.day - o.lastMeet} day(s) ago. Give it until ${dateLabel(o.lastMeet + C.meetCooldown, { month: 'short', day: 'numeric' })}.`;
    const e = spend(A.meet.e, A.meet.h); if (e) return e;
    const gain = (C.meetBase + S.player.skills.bd * C.meetPerBd) * (1 - o.capture / 120) * (hasPerk('warmIntro') ? 1.25 : 1) * (hasCap('crm') ? 1.15 : 1) * meetMult() * qgMult('meet') * carImpression('gov');
    o.capture = Math.min(100, o.capture + gain); o.lastMeet = S.day; o.tracked = true; o.meets = (o.meets || 0) + 1; addRel(o.office, C.meetRel);
    let learned = '';
    if (!o.evKnown && o.stage !== 'rfp') { o.evKnown = true; const ev = evalOf(o); learned = ev === 'lpta' ? ' They plan to buy on lowest price technically acceptable, so sharpen your rates.' : ev === 'tech' ? ' They care most about the technical approach and the team, more than price.' : ' They will trade off price against technical quality.'; }
    else if (o.meets === 2) learned = ' You now know their pain points.';
    learned += learnIntel(o.office) + carImpressionNote('gov');
    gainXP('bd', 6); log(`You met the ${buyer(o.office).short} program team about ${o.title}. Capture +${Math.round(gain)}.${learned}`, 'good'); return '';
  },
  compIntel: (oid) => {
    const S = G.S, o = S.opps.find(x => x.id === oid); if (!o) return 'That pursuit is gone.';
    if (o.compKnown) return 'You already mapped the competition.';
    const e = spend(A.compIntel.e, A.compIntel.h); if (e) return e;
    const f = field(o), cm = qgMult('compIntel'); o.compKnown = true; o.tracked = true; o.capture = Math.min(100, o.capture + Math.round(3 * cm));
    gainXP('bd', 4);
    log(`Competitive research on ${o.title}: about ${f.n} firms will bid${f.rival ? `, and ${f.rival} holds the work today. A solution workshop can ghost their weak spots` : o.recompete ? `. You hold the work${f.challenger ? `, and ${f.challenger} is going after it. A solution workshop answers their pitch` : ''}` : ', with no incumbent'}.`, 'good'); return '';
  },
  teamUp: (arg) => {
    const S: any = G.S, [oid, co] = (arg || '').split('|'), o = S.opps.find((x: any) => x.id === oid); if (!o) return 'That pursuit is gone.';
    if (o.team === co) return `${co} is already on your team.`;
    const mentor = S.mpp && S.mpp.until > S.day && S.mpp.co === co;
    if (prel(co) < 35 && !mentor) return `${co} won't team with you yet (relationship ${Math.round(prel(co))} of 35). Take their people to lunch first.`;
    if (o.prime === co) return `${co} is the prime on this one.`;
    const e = spend(A.teamUp.e, A.teamUp.h); if (e) return e;
    const qm = qgMult('teamUp'), ws = qm >= 1.35 ? 0.25 : qm >= 1.15 ? 0.27 : qm < 0.95 ? 0.35 : 0.3, pct = Math.round(ws * 100);
    o.team = co; o.ws = ws; o.tracked = true; addPrel(co, 2);
    log(mentor ? `${co} signed on as your mentor-protege joint venture partner for ${o.title}. Joint-venture bonus applies, and they take ${pct}% of the work.` : `${co} signed a teaming agreement with you for ${o.title}: they take ${pct}% of the work if you win. Their past performance now backs your bid.`, 'good'); return '';
  },
  workshare: (arg) => {
    const S: any = G.S, [oid, pct] = (arg || '').split('|'), o = S.opps.find((x: any) => x.id === oid); if (!o || !o.team) return 'No teaming partner on that pursuit.';
    const ws = Math.max(0.15, Math.min(0.49, (+pct || 30) / 100)), need = ws < 0.3 ? 50 + (0.3 - ws) * 200 : 0;
    if (need && prel(o.team) < need) return `${o.team} will not take less than 30% unless you are closer (relationship ${Math.round(prel(o.team))} of ${Math.round(need)}).`;
    o.ws = ws; log(`Workshare with ${o.team} on ${o.title} set to ${Math.round(ws * 100)}% for them.`); return '';
  },
  keyPerson: (arg) => {
    const S = G.S, [oid, eid] = (arg || '').split('|'), o = S.opps.find(x => x.id === oid); if (!o) return 'That pursuit is gone.';
    if (!eid) { delete o.kp; return ''; }
    const e = S.employees.find(x => x.id === eid); if (!e) return 'They no longer work here.';
    o.kp = eid; o.tracked = true; log(`${e.name} is named as key personnel on ${o.title}.`); return '';
  },
  zoom: (oid) => {
    // A video call: cheap and quick, worth about half an in-person meeting.
    const S = G.S, C = B.capture, o = S.opps.find(x => x.id === oid); if (!o) return 'That pursuit is gone.';
    if (rel(o.office) < C.meetMinRel) return `${buyer(o.office).short} won't take a call yet (relationship ${Math.round(rel(o.office))} of ${C.meetMinRel} needed).`;
    if (o.lastMeet && S.day - o.lastMeet < C.meetCooldown) return `You talked ${S.day - o.lastMeet} day(s) ago. Give it until ${dateLabel(o.lastMeet + C.meetCooldown, { month: 'short', day: 'numeric' })}.`;
    const e = spend(A.zoom.e, A.zoom.h); if (e) return e;
    const gain = (C.meetBase + S.player.skills.bd * C.meetPerBd) * (1 - o.capture / 120) * 0.5;
    o.capture = Math.min(100, o.capture + gain); o.lastMeet = S.day; o.tracked = true; o.meets = (o.meets || 0) + 0.5; addRel(o.office, C.meetRel * 0.4);
    gainXP('bd', 3); log(`Video call with ${buyer(o.office).short} about ${o.title}. Capture +${Math.round(gain)}. In person would have landed better.`); return '';
  },
  rfi: (oid) => {
    const S = G.S, C = B.capture, o = S.opps.find(x => x.id === oid); if (!o) return 'That pursuit is gone.';
    if (o.stage !== 'sources') return 'There is no RFI or sources sought open on this one.';
    if (o.rfiDone) return 'You already answered this sources sought.';
    const e = spend(A.rfi.e, A.rfi.h); if (e) return e;
    o.rfiDone = true; o.tracked = true; o.capture = Math.min(100, o.capture + (C.rfiBase + S.player.skills.prop) * quizMult() * qgMult('rfi'));
    let shaped = '';
    const mine = S.player.certs.filter(c => c !== 'SB' && hasCert(c));
    if ((o.setAside === 'F&O' || o.setAside === 'SB') && o.tier !== 'micro' && o.tier !== 'sub' && mine.length && rel(o.office) >= C.rfiShapeMinRel && (hasPerk('shaper') || G.rng.chance(rel(o.office) / 100))) {
      o.setAside = G.rng.pick(mine); if (o.tier === 'fo' || o.tier === 'sb') o.tier = 'socio';
      shaped = ` Your capability statement convinced the CO to set it aside for ${o.setAside} firms.`;
    }
    gainXP('prop', 6); log(`You answered the sources sought for ${o.title}.${shaped}`, shaped ? 'big' : 'good'); return '';
  },
  solution: (oid) => {
    const S = G.S, C = B.capture, o = S.opps.find(x => x.id === oid); if (!o) return 'That pursuit is gone.';
    if (o.lastSolution && S.day - o.lastSolution < C.solutionCooldown) return 'You workshopped this solution recently. Let it breathe.';
    const e = spend(A.solution.e, A.solution.h); if (e) return e;
    const gain = (C.solutionBase + S.player.skills.prop * C.solutionPerProp) * (1 - o.capture / 120) * (hasPerk('architect') ? 1.25 : 1) * (hasCap('crm') ? 1.15 : 1) * qgMult('solution');
    o.capture = Math.min(100, o.capture + gain); o.lastSolution = S.day; o.tracked = true; o.qualityBoost = (o.qualityBoost || 0) + C.solutionQuality;
    gainXP('prop', 5); log(`You built win themes and a price-to-win for ${o.title}. Capture +${Math.round(gain)}, proposal head start.`); return '';
  },
  soleSource: (oid) => {
    const S = G.S, C = B.capture, o = S.opps.find(x => x.id === oid); if (!o) return 'That pursuit is gone.';
    if (!hasCert('8(a)')) return 'Sole-source awards need an active 8(a) certification.';
    if (o.stage === 'rfp') return 'Too late: the RFP is already out.';
    if (o.value > C.soleSourceMax || o.tier === 'micro' || o.tier === 'sub' || o.tier === 'vehicle') return 'Only 8(a) awards up to $4.5M can be sole-sourced.';
    if (rel(o.office) < C.soleSourceMinRel) return `${buyer(o.office).short} needs to trust you first (relationship ${C.soleSourceMinRel}+).`;
    const e = spend(A.solution.e, A.solution.h); if (e) return e;
    o.sole = true; o.setAside = '8(a)'; o.tracked = true;
    log(`${buyer(o.office).short} agreed to offer ${o.title} to SBA as an 8(a) sole-source award. No competition.`, 'big'); return '';
  },
  vehicleProp: (oid) => ACTIONS.writeProp(oid),
  interview: (key) => {
    const S = G.S, [rid, aid] = (key || '').split(':'), r = S.reqs.find(x => x.id === rid), a = r?.applicants.find(x => x.id === aid);
    if (!a) return 'That applicant moved on.'; if (a.known) return 'You already interviewed them.';
    const e = spend(A.interview.e, A.interview.h); if (e) return e;
    a.known = true; { const m = qgMult('interview'); if (m !== 1) (a as any).rap = m; } gainXP('lead', 3); log(`You interviewed ${a.name}. Real skill: ${a.skill}/10. They are asking ${money(a.ask || a.salary)}.`); return '';
  },
  talk: (eid) => {
    const S = G.S, em = S.employees.find(x => x.id === eid); if (!em) return '';
    const e = spend(A.talk.e, A.talk.h); if (e) return e;
    const m = qgMult('talk'); em.morale = clamp(em.morale + (6 + S.player.skills.lead) * m, 0, 100); gainXP('lead', 3);
    if (m >= 1.35) log(`${em.name} left the one-on-one fired up. That was a great conversation.`, 'good'); return '';
  },
};
export /** Furniture that does this, in the room you are standing in (or at home when you are at your desk). */
function haveHere(act: string) {
  const S = G.S as any, sc = S.scene === 'office' || S.scene === 'apartment' ? roomKey(S.scene) : null;
  return (sc && hasFurniture(sc, act)) || hasFurniture(roomKey('apartment'), act) || (S.office !== 'home' && hasFurniture('office_' + S.office, act));
}
const ACTION_LABELS: Record<string, string> = {
  register: 'Registering in SAM', scan: 'Scanning SAM', research: 'Researching an office', writeProp: 'Writing a proposal', review: 'Running a color team review', qa: 'Writing questions for the CO', deliver: 'Delivering contract work',
  cook: 'Cooking', moveHome: 'Moving house', friendDinner: 'Dinner with friends', life: 'With family and friends', lifeStep: 'Personal life', unwind: 'Unwinding', nap: 'Napping', course: 'Taking a course', books: 'Doing the books', linkedin: 'On LinkedIn', workout: 'Working out', coffee: 'Coffee break', network: 'Networking', partner: 'With a partner executive', drinks: 'Drinks with a friend', fly: 'Traveling', clubWorkout: 'Working out',
  industryDay: 'At an industry day', compIntel: 'Researching the competition', teamUp: 'Negotiating a teaming agreement', talk: 'One-on-one', meet: 'Customer meeting', rfi: 'Writing an RFI response', solution: 'Solutioning', soleSource: 'Pitching a sole source',
  interview: 'Interviewing', host: 'Hosting a partner at the office', socialize: 'Spending time with your team', teamSocial: 'At the team social', stretch: 'Stretching', minigame: 'Taking a break', visit: 'Visiting an agency', zoom: 'On a video call', lunch: 'At lunch', eat: 'Eating', teaming: 'Teaming meeting', mixer: 'At a networking night', conference: 'At an industry conference', vehicleProp: 'Writing a vehicle proposal',
};
export function doAction(name: string, arg?: string) {
  const S = G.S;
  if (S.gameOver) return 'Game over.';
  // a quick skill game plays first when the UI has one for this action; it calls back here when done
  if (!G.instant && QG_FOR[name] && (G.S as any).qgm?.a !== name && (globalThis as any).__qgGate?.(name, arg)) return '';
  if (!ACTIONS[name]) return 'Unknown action.';
  // office actions need a real buying office (an agency id is fine for industry days): stale ids must not cost energy
  if ((name === 'visit' || name === 'lunch' || name === 'research') && !BUYERS.some(b => b.id === arg)) { toast('That office is no longer on your list.', 'bad'); return 'That office is no longer on your list.'; }
  if (name === 'industryDay' && !BUYERS.some(b => b.id === arg) && !officesOf(arg || '').length) { toast('No industry day there right now.', 'bad'); return 'No industry day there right now.'; }
  pendingHours = 0; curAct = name;
  let err: string | void;
  try { err = ACTIONS[name](arg); } catch (x) { console.error('action failed', name, arg, x); err = 'That did not work. Try again.'; }
  curAct = ''; if (err) qgMult(name);
  if (err) { toast(err, 'bad'); return err; }
  recordTask(name, pendingHours, arg); careerAct(name); storyAct(name);
  if (name === 'mixer' || name === 'network' || name === 'coffee') lifeSocial(name);
  if (pendingHours > 0) {
    if (G.instant) S.hour += pendingHours;
    else S.busy = { label: ACTION_LABELS[name] || 'Working', from: S.hour, until: S.hour + pendingHours, ...(REALTIME_ACTS.has(name) ? { rt: true } : {}) } as any;
  }
  checkAchievements(); changed(); return '';
}
/** Advance the clock by game minutes. Called by the UI loop; the harness uses instant mode instead. */
export function advance(mins: number) {
  const S = G.S; if (S.gameOver) return;
  S.hour += mins / 60;
  if (S.busy && S.hour >= S.busy.until) { S.hour = Math.max(S.hour, S.busy.until); S.busy = undefined; changed(); }
  if (S.hour >= B.time.dayEnd) sleep(true);
  else { const sc = sched(); if (sc.auto && !S.busy && S.hour >= sc.bed && (S as any).bedDay !== S.day) { (S as any).bedDay = S.day; log(`Bedtime (${fmtHour(sc.bed)}). You head to bed.`); sleep(false); } }

}
/** doAction without the error toast, for automation. */
function doActionQuiet(name: string, arg?: string) { const S = G.S; pendingHours = 0; curAct = name; const err = ACTIONS[name](arg); curAct = ''; if (err) return err; recordTask(name, pendingHours, arg); if (pendingHours > 0) S.busy = { label: ACTION_LABELS[name] || 'Working', from: S.hour, until: S.hour + pendingHours, ...(REALTIME_ACTS.has(name) ? { rt: true } : {}) } as any; checkAchievements(); changed(); return ''; }

/** Management work done from the desk (hiring, decisions, paperwork): every task you do yourself takes time and energy. */
// Can you start a workout right now? '' if yes, otherwise the reason (nothing is spent).
export function workoutBlock() {
  const S = G.S as any, A = B.actions as any;
  if (S.lastWorkout === S.day) return 'You already worked out today. Rest is part of training.';
  if (S.energy < A.workout.e) return `A workout takes ${A.workout.e} energy. You have ${Math.floor(S.energy)}.`;
  return '';
}
export function adminTask(label: string, energy: number, hours: number) {
  const S = G.S; pendingHours = 0; curAct = 'admin'; const err = spend(energy, hours); curAct = ''; if (err) return err;
  if (pendingHours > 0) { if (G.instant) S.hour += pendingHours; else S.busy = { label, from: S.hour, until: S.hour + pendingHours }; }
  recordTask('admin', pendingHours); changed(); return '';
}
