import { careerAct, careerWin, dailyCareer, weeklyChallenges } from './career';
import { reqFromOpp } from './clearance';
import { hasPerk } from './perks';
import { hasCap } from './capabilities';
import { hasAmenity } from './amenities';
import { recordLoss, recordWin, rivalByName } from './rivals';
import { marketPay, staffingGaps } from './people';
import { addPrel } from './partners';
import { G, log, toast, modal, money, dateLabel, valueLabel } from './ctx';
import { BALANCE as B } from '../config/balance';
import { FUNCTIONS } from '../config/content';
import type { Proposal, Opp } from '../core/state';
import { Breakdown, clamp } from '../core/modifiers';
import { agency, buyer, vehicle, addRel, canBid, winChance, evalOf, field, winBreakdown } from './opps';
import { personOutput, bureaucracy, wsCount, wsPeople, wsShare, addRep, ttm, titleOf } from './derived';
import { tally } from './backoffice';
import { post } from '../core/ledger';
import { checkAchievements } from './achievements';
import { assignLeads, leadPerson, leadLoads, leadOutput, supportOutput, nextLead, totalSlots, personTally, teamLog, first, leadsChanged, selfPool, talent } from './leads';
import type { Person } from '../core/state';
import { mastery, buffActive } from './minigames';
import { assignCrews, propTeam, crewComply, ptwKnown, marginBoost, decider, judgment, teamWinLines as teamWinLinesOf } from './roles';
import { adoptTerms, oppCType, cpffFee } from './contracttypes';
import { onAward } from './credentials';
import { pageCount, pagesOf, pageCost, pageQuality, staffWork, requality, libFor, onSubmitProp, onResultProp, priceFactor, clearPriceSheet, dailyLibrary } from './propwork';

/** A line for the Dashboard team feed without a second log entry (the log already has the long version). */
const feedOnly = (text: string, who?: Person | null) => teamLog(text, who, '', false);

// Preview is side-effect free (no randomness), so the UI can show it any time.
// Writing is by the page now: each page you write adds one page of progress. Skill and perks make a page take less time.
/** A vehicle seat lasts ten years (five-year base and a five-year option), then the vehicle is recompeted. */
export const VEHICLE_TERM = 3600;
export function proposalSessionPreview(p: Proposal) {
  const n = pageCount(p);
  const progress = new Breakdown('Progress per page').add(`One page of ${n}`, 100 / n);
  return { progress, speed: pageCost(p).speed };
}
export function proposalSession(p: Proposal) {
  const { progress } = proposalSessionPreview(p);
  return { progress, quality: pageQuality(p) };
}
/** Progress from outside the page flow (older callers): counts as team drafting at the given quality. */
export function addPropWork(p: Proposal, prog: number, qual: number) {
  const pg = pagesOf(p), n = pageCount(p);
  p.progress = Math.min(100, p.progress + prog); p.sessions++;
  while (pg.length < Math.min(n, Math.floor(p.progress / 100 * n + 1e-6))) pg.push({ by: 'team', n: 'Your proposal team', q: Math.round(clamp(qual, 0, 100)), k: 'staff', d: G.S.day });
  requality(p);
}
/** Shipley color team reviews: each is done once, at its point in the writing. */
export const REVIEWS: Record<string, { name: string; at: number; win: number; blurb: string }> = {
  pink: { name: 'Pink team', at: 30, win: 2, blurb: 'Checks the outline and compliance matrix against Section L and M before the heavy writing.' },
  red: { name: 'Red team', at: 70, win: 3, blurb: 'Scores the draft the way the evaluators will and names its biggest weakness.' },
  gold: { name: 'Gold team', at: 100, win: 1, blurb: 'Final executive read before it goes out.' },
};
/** RFP questions period: one question set per proposal while the RFP is open. */
export function qaReady(p: Proposal) { return !p.submitted && !(p as any).qa && p.opp.tier !== 'micro' && p.opp.tier !== 'vehicle' && G.S.day <= p.opp.due - 3; }
export function askQuestions(p: Proposal) {
  (p as any).qa = true; const o = p.opp, known = o.evKnown; o.evKnown = true;
  log(`You sent questions to the contracting officer on ${o.title}.${known ? ' The answers clarified the staffing they expect.' : ' The answers made the evaluation method clear: ' + ({ lpta: 'lowest price, technically acceptable', tradeoff: 'best value tradeoff', tech: 'technical factors first' } as any)[evalOf(o)] + '.'}`, 'good');
}
/** Chance a big bid without a pink team gets thrown out as non-compliant. */
export function complianceRisk(p: Proposal) { return ['sb', 'socio', 'fo'].includes(p.opp.tier) && !(p.reviews || []).includes('pink') ? (hasCap('library') ? 0.04 : 0.08) * (1 - 0.5 * Math.min(1, crewComply(p))) : 0; }
export function reviewReady(p: Proposal, kind: string) { const r = REVIEWS[kind]; return !!r && !p.submitted && p.progress >= r.at && !(p.reviews || []).includes(kind); }
/** Run a review (the founder, or the proposal team on their own). Returns the red team's finding when there is one. */
export function runReview(p: Proposal, kind: string, who = 'Your') {
  (p.reviews ||= []).push(kind);
  let note = '';
  if (kind === 'red') {
    const worst = winBreakdown(p.opp, p).parts.filter(i => i.kind === 'add' && i.value < 0).sort((a, b) => a.value - b.value)[0];
    note = worst ? ` Biggest weakness: ${worst.label.toLowerCase()} (${Math.round(worst.value)} win chance).` : ' No major weaknesses.';
  }
  log(`${who} ${REVIEWS[kind].name.toLowerCase()} review of ${p.opp.title} is done.${note}`, 'good');
  return note;
}
export function pursue(oid: string, quiet = false) {
  const S = G.S, o = S.opps.find(x => x.id === oid); if (!o) return;
  const why = canBid(o); if (why) { toast(why, 'bad'); return; }
  S.opps = S.opps.filter(x => x.id !== oid);
  const awardDay = o.tier === 'vehicle' ? o.due + vehicle(o.vehicle!).reviewDays : o.due + G.rng.int(3, 8);
  const q = Math.round(B.proposal.startQuality + o.capture * B.capture.startQualityPerCapture + (o.qualityBoost || 0) + (hasPerk('boilerplate') ? 3 : 0));
  S.props.push({ id: G.rng.id(), opp: o, progress: 0, quality: q, sessions: 0, price: 'balanced', submitted: false, awardDay, spent: 0 });
  assignLeads('prop');
  const p = S.props[S.props.length - 1], e = leadPerson(p, 'prop');
  if (!quiet) log(`You decided to bid on ${o.title} for ${buyer(o.office).short}.${e ? ` ${e.name} will lead the proposal.` : ''}`);
}
function doSubmit(p: Proposal, how: string) {
  { const t = propTeam(p, true); (p as any).priceCrew = Math.round((t.stats['p.price'] || 0) * 100) / 100; (p as any).teamLines = teamWinLinesOf(p); }
  requality(p);
  p.submitted = true;
  if (['sb', 'socio', 'fo'].includes(p.opp.tier) && p.opp.value >= 3e6) { (p as any).orals = { day: p.opp.due + 1 }; how += ` The panel wants oral presentations on ${dateLabel(p.opp.due + 1, { month: 'short', day: 'numeric' })}.`; }
  if (p.opp.tier !== 'vehicle' && p.opp.tier !== 'micro' && p.opp.value >= 2e6 && evalOf(p.opp) !== 'lpta' && G.rng.chance(0.45)) { const gap = Math.max(2, p.awardDay - p.opp.due); (p as any).en = { day: p.opp.due + Math.max(1, Math.floor(gap / 3)), by: p.opp.due + Math.max(2, Math.floor(gap * 2 / 3)) }; if ((p as any).en.by >= p.awardDay) p.awardDay = (p as any).en.by + 2; }
  if (p.opp.tier === 'vehicle') { p.awardDay = G.S.day + vehicle(p.opp.vehicle!).reviewDays; const h0 = G.S.vehicles[p.opp.vehicle!]; if (h0?.status === 'held') (h0 as any).rePend = true; else G.S.vehicles[p.opp.vehicle!] = { status: 'pending', day: G.S.day }; } p.chance = winChance(p.opp, p); G.S.stats.bids++;
  log(how, 'good'); onSubmitProp(p); checkAchievements();
}
/** Orals: a panel presentation between the due date and the award. The founder presents with the Orals pitch game. */
export function oralsOpen(p: Proposal) { const o = (p as any).orals; return !!o && !o.done && G.S.day >= o.day && G.S.day < p.awardDay; }
export function oralsPending() { return G.S.props.filter(oralsOpen); }
export function presentOrals(p: Proposal, score: number, who = 'You') {
  const o = (p as any).orals, delta = Math.round((score - 0.5) * 16);
  o.done = true; o.score = Math.round(score * 100); o.delta = delta;
  p.chance = Math.round(clamp((p.chance || 0) + delta, 1, 90));
  log(`${who} presented orals on ${p.opp.title}. The panel ${delta >= 4 ? 'was impressed' : delta >= 0 ? 'nodded along' : 'looked unconvinced'} (${delta >= 0 ? '+' : ''}${delta} win chance, now ${p.chance}%).`, delta >= 0 ? 'good' : 'bad');
}
export function submitProp(pid: string) {
  const p = G.S.props.find(x => x.id === pid); if (!p || p.progress < 100 || p.submitted) return;
  doSubmit(p, `You submitted ${p.opp.title}. Award expected ${dateLabel(p.awardDay, { month: 'short', day: 'numeric' })}.`);
}
export function dropProp(pid: string) { G.S.props = G.S.props.filter(x => x.id !== pid); }
export function setPrice(pid: string, v: Proposal['price']) { const p = G.S.props.find(x => x.id === pid); if (p) { p.price = v; clearPriceSheet(p); } }

function award(p: Proposal, forced = false) {
  const S = G.S, o = p.opp; const en = (p as any).en;
  if (en && !en.done && !forced) { p.chance = Math.max(1, (p.chance || 0) - 8); log(`Nobody answered the evaluation notice on ${o.title}. The panel scored the weakness as written.`, 'bad'); }
  // no pink team on a big bid: sometimes the contracting officer finds it non-compliant and never scores it
  const noncompliant = complianceRisk(p) > 0 && G.rng.chance(complianceRisk(p));
  const win = forced || (!noncompliant && G.rng.next() * 100 < (p.chance || 0));
  const reveal = { chance: p.chance || 0, win, title: o.title, agency: buyer(o.office).short };
  if (noncompliant) { S.stats.losses++; log(`${o.title} was rejected as non-compliant before evaluation: a page limit and a missing form in Volume II. A pink team review would have caught it.`, 'bad'); modal('Rejected as non-compliant', `${buyer(o.office).short} set aside your proposal for ${o.title} without scoring it: it broke a Section L instruction. On big bids, a pink team review checks the outline against the RFP before the heavy writing.`); onResultProp(p, 'rejected', 'Broke a Section L instruction: a page limit and a missing form.'); return; }
  if (o.tier === 'vehicle') {
    const v = vehicle(o.vehicle!);
    const prevHold = S.vehicles[v.id] as any, renewing = prevHold?.status === 'held';
    if (win && renewing) { prevHold.until = S.day + VEHICLE_TERM; prevHold.rePend = false; prevHold.recomp = false; addRep(3); log(`You kept your seat on ${v.name} for another ten years.`, 'big'); modal(`Renewed: ${v.name}`, `You won a seat on the follow-on ${v.name} contract. Task orders keep coming.`, true, reveal); onResultProp(p, 'won', ''); return; }
    if (!win && renewing) { prevHold.rePend = false; S.stats.losses++; log(`Not selected for the follow-on ${v.name}. Your seat ends ${dateLabel(prevHold.until, { month: 'short', day: 'numeric', year: 'numeric' })}; task orders you already won keep running.`, 'bad'); modal('Not selected', `${v.name} did not pick you for the follow-on contract. You keep your seat until ${dateLabel(prevHold.until, { month: 'short', day: 'numeric', year: 'numeric' })}.`, false, reveal); onResultProp(p, 'lost', 'Past performance, CPARS and reputation carry the most weight on vehicles'); return; }
    if (win) { S.vehicles[v.id] = { status: 'held', day: S.day, until: S.day + VEHICLE_TERM } as any; addRep(5); log(`You won a seat on ${v.name}. Task orders will start showing up in your pipeline.`, 'big');
      modal(`Awarded: ${v.name}`, `You are now a ${v.name} contract holder. ${v.blurb}\n\nTask orders on this vehicle only go to holders, so the competition is far thinner than the open market.`, true, reveal); }
    onResultProp(p, win ? 'won' : 'lost', win ? '' : 'Past performance, CPARS and reputation carry the most weight on vehicles');
    if (win) return;
    else { delete S.vehicles[v.id]; S.stats.losses++; log(`Not selected for ${v.name}. ${v.how === 'apply' ? 'GSA rejected the offer; fix the gaps and reapply.' : 'Wait for the next on-ramp.'}`, 'bad');
      modal('Not selected', `${v.name} did not select you this time. Past performance, CPARS and reputation carry the most weight on vehicles.`, false, reveal); }
    return;
  }
  if (!win) {
    S.stats.losses++; addRel(o.office, 4); if (o.prime) addPrel(o.prime, 2);
    S.intel[o.agency] = Math.min(B.win.intelMax, (S.intel[o.agency] || 0) + 2);
    const rv = recordLoss(o, o.value);
    const worst = winBreakdown(o, p).parts.filter(i => i.kind === 'add' && i.value < 0).sort((a, b) => a.value - b.value)[0];
    const why = worst ? `the evaluators marked you down most for: ${worst.label.toLowerCase()}` : `your ${G.rng.pick(['price was a little high', 'technical approach was generic', 'management plan was thin'])}`;
    log(`Lost: ${o.title} went to ${rv.name}. In the debrief, ${why}.`, 'bad'); onResultProp(p, 'lost', why, rv.name);
    if (o.value >= 1e6 && o.tier !== 'sub') (S as any).protestable = [{ p, rival: rv.name, until: S.day + 10, chance: p.chance || 0 }, ...((S as any).protestable || []).filter((x: any) => x.until >= S.day)].slice(0, 4);
    modal('Not this time', `${buyer(o.office).short} awarded ${o.title} to ${rv.name}${rv.beatYou > 1 ? `, the ${rv.beatYou}${rv.beatYou === 2 ? 'nd' : rv.beatYou === 3 ? 'rd' : 'th'} time they have beaten you` : ''}.\n\nDebrief: ${why}.\n\nIt still counts: ${buyer(o.office).short} knows you better (+4 relationship), the debrief gives you +2 win chance on future ${agency(o.agency).name} bids, and the sections you wrote stay in your proposal library for the next bid.`, false, reveal);
    return;
  }
  S.stats.wins++; recordWin(o); careerWin(o.value);
  const c = { id: G.rng.id(), title: o.title, agency: o.agency, tier: o.tier, annual: Math.round(o.value * priceFactor(p) * (1 + marginBoost(p))), months: o.months, monthsDone: 0,
    lcats: o.lcats, selfDays: 0, cpars: [], avgCpars: 0, prime: o.prime, setAside: o.setAside, startDay: S.day, badMonths: 0, office: o.office, vehicle: o.vehicle };
  if (o.team) { // the teaming partner performs its workshare: fewer seats for you, and you pass their share of billing through
    const ws = (o as any).ws ?? 0.3, N = o.lcats.reduce((a, l) => a + l.n, 0); c.lcats = o.lcats.map(l => ({ ...l, n: Math.max(1, Math.round(l.n * (1 - ws))) }));
    const mine = c.lcats.reduce((a, l) => a + l.n, 0); if (N > mine) { (c as any).ws = Math.round((1 - mine / N) * 100) / 100; (c as any).teamCo = o.team; }
  }
  adoptTerms(c, o, p.price); reqFromOpp(c, o); S.contracts.push(c); onAward(c, o); // certifications it requires, marketing attribution (sim/credentials.ts)
  // a win builds your name in proportion to how big it is for you: a small sub barely registers for a large firm
  addRep((o.tier === 'micro' ? 2 : o.tier === 'sub' ? 4 : 8) * Math.max(B.rep.minWinShare, Math.min(1, c.annual / Math.max(1, ttm() * B.rep.bigWinShare))));
  addRel(o.office, 10); if (o.prime) addPrel(o.prime, 10);
  log(`WON: ${o.title}, ${valueLabel(c.annual, c.months)} over ${c.months} month${c.months > 1 ? 's' : ''}.`, 'big'); onResultProp(p, 'won');
  const firstWin = S.stats.wins === 1;
  // the office celebrates a real win: whoever is in gathers by the coffee bar for a bit
  if (o.tier !== 'micro' && S.hour >= 8.5 && S.hour < 17.5 && !((S as any).party && (S as any).party.day === S.day)) (S as any).party = { day: S.day, eid: null, from: S.hour + 0.15, until: S.hour + 0.75, win: true };
  modal(firstWin ? 'Your first contract!' : 'You won!', `${firstWin ? `Every firm inside the Beltway started with one award, and this is yours. Frame the award letter. Call your mother. Then staff it.\n\n` : ''}${buyer(o.office).short} awarded you ${o.title}: ${c.months < 12 ? valueLabel(c.annual, c.months) + ' over ' + c.months + ' month' + (c.months > 1 ? 's' : '') : money(c.annual) + ' a year for ' + c.months + ' months'}. It needs ${c.lcats.map(l => l.n + ' FTE ' + FUNCTIONS[l.fn].name).join(' and ')}. You bill monthly for the work you staff, and the agency pays a month later. Staff it from the Team app, or deliver it yourself from Contracts.`, true, reveal);
}
// ---------- after submission: evaluation notices and protests ----------
/** Proposals with an evaluation notice you can answer today. */
export function openENs() { const S = G.S; return S.props.filter((p: any) => p.submitted && p.en && !p.en.done && S.day >= p.en.day && S.day <= p.en.by); }
/** Answer an evaluation notice (discussions): a clear answer lifts the score, more with proposal staff behind you. m = quick game multiplier. */
export function answerEN(pid: string, m = 1, team = false) {
  const S = G.S, p: any = S.props.find(x => x.id === pid); if (!p || !p.en || p.en.done) return 'No open evaluation notice.';
  if (S.day < p.en.day) return 'The notice has not arrived yet.'; if (S.day > p.en.by) return 'The response window closed.';
  const lift = Math.round((3 + Math.min(3, wsCount('prop')) * 0.7) * m * 10) / 10;
  p.en.done = S.day; p.chance = Math.min(95, (p.chance || 0) + lift);
  log(`${team ? 'Your proposal team' : 'You'} answered the evaluation notice on ${p.opp.title}. The panel upgraded a weakness: win chance now ${Math.round(p.chance)}%.`, 'good'); return '';
}
/** Recent losses you can still protest (10 days from the award). */
export function protestable() { const S = G.S as any; return (S.protestable || []).filter((x: any) => x.until >= S.day && !x.filed); }
export const PROTEST_COST = 25000;
/** File a GAO protest on a loss: costs legal fees and a little goodwill with the office; about 1 in 6 is sustained, and corrective action re-awards it to you. */
export function fileProtest(pid: string) {
  const S = G.S as any, x = (S.protestable || []).find((y: any) => y.p.id === pid && !y.filed); if (!x) return 'That award can no longer be protested.';
  if (S.cash < PROTEST_COST) return `Outside counsel wants ${money(PROTEST_COST)} up front.`;
  post(S, { d: S.day, a: 'bp', pl: -PROTEST_COST, cash: -PROTEST_COST, m: `GAO protest: ${x.p.opp.title}` });
  x.filed = S.day; x.decide = S.day + G.rng.int(25, 40); addRel(x.p.opp.office, -4);
  log(`You protested the award of ${x.p.opp.title} to ${x.rival} at GAO. A decision is due in about a month. ${buyer(x.p.opp.office).short} is not thrilled.`, 'big'); return '';
}
function dailyProtests() {
  const S = G.S as any; if (!S.protestable) return;
  for (const x of S.protestable) if (x.filed && !x.done && S.day >= x.decide) {
    x.done = true; const odds = 0.12 + Math.min(0.12, (x.chance || 0) / 400);
    if (G.rng.chance(odds)) { log(`GAO sustained your protest on ${x.p.opp.title}. After corrective action, the agency re-awarded it to you.`, 'big'); award(x.p, true); }
    else log(`GAO denied your protest on ${x.p.opp.title}. The award to ${x.rival} stands.`, 'bad');
  }
  S.protestable = S.protestable.filter((x: any) => !x.done && (x.filed || x.until >= S.day));
}
export function dailyBids() {
  dailyProtests();
  if (wsCount('prop') >= 1) for (const p of G.S.props as any[]) if (p.en && !p.en.done && G.S.day >= p.en.by - 1 && G.S.day <= p.en.by) answerEN(p.id, 0.8, true);
  for (const p of G.S.props as any[]) if (p.en && !p.en.told && G.S.day >= p.en.day) { p.en.told = true; log(`Evaluation notice on ${p.opp.title}: the panel wants clarification on a weakness by ${dateLabel(p.en.by, { month: 'short', day: 'numeric' })}. Answer it in Proposals.`, 'big'); toast('Evaluation notice: ' + p.opp.title); }
  const S = G.S;
  for (const p of S.props.filter(p => !p.submitted && S.day > p.opp.due)) {
    if (p.progress >= 100) doSubmit(p, `${p.opp.title} auto-submitted on the due date.`);
    else { log(`Missed the deadline on ${p.opp.title}. Proposal was only ${Math.round(p.progress)}% done.`, 'bad'); (p as any).dead = true; }
  }
  S.props = S.props.filter(p => !(p as any).dead);
  for (const p of S.props as any[]) if (p.orals && !p.orals.done && !p.orals.told && S.day >= p.orals.day && S.day < p.awardDay) {
    p.orals.told = true;
    modal('Orals today', `The evaluation panel for ${p.opp.title} wants to hear from you before ${dateLabel(p.awardDay - 1, { month: 'short', day: 'numeric' })}. Open Proposals and choose Present orals to play the Orals pitch: a strong run can add up to 8 points of win chance, a weak one can cost as much. If you skip it, your team presents for you.`);
  }
  for (const p of S.props as any[]) if (p.orals && !p.orals.done && S.day >= p.awardDay) {
    const staff = S.employees.length > 0;
    presentOrals(p, staff ? 0.45 + 0.02 * mastery('pitch') + 0.01 * S.player.skills.lead : 0.2, staff ? 'Your team (without you)' : 'Nobody prepared, so you winged it and');
  }
  for (const p of S.props.filter(p => p.submitted && S.day >= p.awardDay)) { award(p); (p as any).done = true; }
  S.props = S.props.filter(p => !(p as any).done);
  // proposal team writes: each proposal's crew (its lead plus the roles assigned to it) puts in its share of time
  const pw = wsPeople('prop');
  assignLeads('prop'); assignCrews(true);
  const open = S.props.filter(p => !p.submitted);
  for (const p of open) requality(p);
  dailyLibrary();
  if (open.length) {
    if (pw.length) tally('prop', 'days', 1);
    for (const p of open) {
      const e = leadPerson(p, 'prop'), t = propTeam(p);
      if (t.perDay <= 0) continue; // the founder leads it alone, or nobody has room: it waits for you
      const w = t.perDay;
      tally('prop', 'pts', Math.min(w, 100 - p.progress));
      for (const m of t.members) personTally(m.e.id, 'pts', Math.min(w, 100 - p.progress) * m.share / Math.max(0.01, t.members.reduce((a, x) => a + x.share, 0)));
      staffWork(p, t, w * (1 + 0.1 * libFor(p.opp).bonus / B.proposal.libraryMax));
      const who = e ? e.name + "'s" : 'Your proposal team\'s', comply = (t.stats['p.comply'] || 0) >= 0.45;
      // pink needs someone who owns compliance; red any crew; gold a crew of two or more
      for (const k of ['pink', 'red', 'gold']) if (reviewReady(p, k) && (k !== 'pink' || comply) && (k !== 'gold' || t.members.length >= 2)) { runReview(p, k, who); tally('prop', 'reviews', 1); if (e) personTally(e.id, 'reviews'); feedOnly(`${REVIEWS[k].name} done on ${p.opp.title}.`, e); }
      if (p.progress >= 100) { doSubmit(p, `${e ? e.name : 'Your proposal team'} submitted ${p.opp.title}, ${Math.max(0, p.opp.due - S.day)} day${p.opp.due - S.day === 1 ? '' : 's'} before it was due.`); tally('prop', 'submitted', 1); if (e) personTally(e.id, 'submitted'); feedOnly(`${e ? first(e) : 'The proposal team'} submitted ${p.opp.title} (${p.chance}% win chance).`, e); }
    }
  }
}

// Price build-up for a bid: direct labor at market pay, fringe and overhead, then fee.
export function priceBuild(o: Opp, price: Proposal['price'], factor?: number) {
  const fte = o.lcats.reduce((a, l) => a + l.n, 0) || 1;
  const clr = o.reqClear ? 'Secret' : 'None';
  const labor = o.lcats.reduce((a, l) => a + l.n * marketPay(l.fn, 'mid', clr), 0);
  const P = B.people as any, fringe = labor * P.fringe, ovh = fte * P.otherOverheadPerHead * 12 * bureaucracy();
  const cost = labor + fringe + ovh, bid = o.value * (factor ?? B.pricing[price]);
  const ctype = oppCType(o); // cost-plus earns a fixed fee on cost, whatever the price level
  return { bid, labor, cost, fte, wrap: bid / Math.max(1, labor), fee: ctype === 'cpff' ? cpffFee(price) : (bid - cost) / bid, ctype };
}
// What the capture work says the customer will pay for. Only known after a solution workshop.
export function priceToWin(o: Opp): Proposal['price'] | null {
  if ((!o.lastSolution && !ptwKnown(o)) || o.tier === 'vehicle') return null;
  const ev = evalOf(o), f = field(o), rv = rivalByName(f.rival);
  if (ev === 'lpta') return 'aggressive';
  if (ev === 'tech') return rv && rv.str > 70 ? 'balanced' : 'premium';
  return 'balanced';
}

// Bid rules: with a capture and proposals team, the company decides on its own which RFPs to chase.
// maxOpen 0 means "as many as the proposal team can lead".
export interface BidRules { on: boolean; minChance: number; maxOpen: number; tracked: boolean; smartPrice: boolean }
export const bidRules = (): BidRules => {
  const r: any = ((G.S as any).bidRules ||= { on: false, minChance: 25, maxOpen: 0, tracked: true, smartPrice: true, v: 2 });
  if (r.v !== 2) { r.v = 2; if (r.maxOpen === 3) r.maxOpen = 0; } // the old default was a flat 3
  return r;
};
export function setBidRule(k: keyof BidRules, v: any) { const r: any = bidRules(); r[k] = v; if (k === 'on') { r.set = true; r.init = true; } }
/** How many proposals the bid rules will keep open at once. */
export function bidLimit() { const r = bidRules(), cap = Math.max(1, totalSlots('prop')); return r.maxOpen > 0 ? Math.min(r.maxOpen, cap) : cap; }
/** Days the team would need to write this one if the person with the most room took it. */
export function daysToWrite(o: Opp) {
  const e = nextLead('prop'); if (!e) return Infinity;
  const per = leadOutput(e, 'prop', (leadLoads('prop').get(e.id)?.length || 0) + 1) * B.proposal.sessionPower * B.proposal.staffPower / o.effort * 100 * (hasAmenity('war') ? 1.15 : 1) * (hasCap('library') ? 1.1 : 1) * (1 + 0.1 * libFor(o).bonus / B.proposal.libraryMax);
  return per > 0 ? Math.ceil(100 / per) : Infinity;
}
/** The price the bid rules would pick: the price to win if capture found it, else what the evaluation method rewards. */
export function smartPrice(o: Opp): Proposal['price'] { const ev = evalOf(o); return priceToWin(o) || (ev === 'lpta' ? 'aggressive' : ev === 'tech' ? 'premium' : 'balanced'); }
/** Win chance if the team bid it today at the price it would pick. */
export function bidChance(o: Opp) {
  const r = bidRules();
  return winChance(o, { quality: B.proposal.startQuality + o.capture * B.capture.startQualityPerCapture + 15, price: r.smartPrice ? smartPrice(o) : 'balanced', reviews: [] } as any);
}
export function dailyBidRules() {
  const S = G.S, r = bidRules();
  if (!selfPool('prop').length) return;
  const dc = decider('bids'); if (!dc) return; // nobody self-directed decides what to bid
  const est = (o: Opp) => clamp(bidChance(o) + judgment(o.id, dc), 1, 90); // the decider's read of the odds
  // the first proposal hire switches the bid rules on: the team picks up RFPs your capture team is tracking
  if (!(r as any).init) { (r as any).init = true; if (!r.on && !(r as any).set) { r.on = true; log('Your proposal team will now pick up RFPs you are tracking on their own. Tune it in Pipeline, Bid rules.', 'good'); } }
  if (!r.on) return;
  const open = S.props.filter(p => !p.submitted).length;
  const cands = S.opps.filter(o => o.stage === 'rfp' && o.tier !== 'vehicle' && (!r.tracked || o.tracked) && !canBid(o));
  if (open >= bidLimit()) {
    // say once per RFP that it is waiting on room, so a full team is visible
    const wait = cands.filter(o => !(o as any).toldFull && o.tracked && est(o) >= r.minChance);
    if (wait.length && S.day - ((S as any).lastFull || -99) >= 7) {
      (S as any).lastFull = S.day; wait.forEach(o => (o as any).toldFull = true);
      teamLog(`${wait.length > 1 ? `${wait.length} RFPs worth bidding are` : `The RFP for ${wait[0].title} is`} waiting: the proposal team is full with ${open} open. Start ${wait.length > 1 ? 'one' : 'it'} yourself, raise the limit in Bid rules, or add a writer.`, null, 'bad');
    }
    return;
  }
  // do not pile on work you cannot staff: with many open seats on current contracts, the team waits
  const gaps = staffingGaps().reduce((a, g) => a + g.short, 0), maxGap = Math.max(2, Math.round(S.employees.length * B.win.bidRulesMaxGap));
  if (gaps > maxGap) {
    if (cands.length && S.day - ((S as any).lastGapNote || -99) >= 14) { (S as any).lastGapNote = S.day; teamLog(`Bid rules are holding off on new RFPs: ${gaps} seats are still open on current contracts. Staff those first, or a cure notice comes next.`, null, 'bad'); }
    return;
  }
  const scored = cands.map(o => ({ o, c: est(o) }));
  // no-bid what will not clear the bar, or cannot be written in time, and say so once
  for (const x of scored) {
    if ((x.o as any).nobid) continue;
    const why = x.c < r.minChance ? `${x.c}% win chance is under your ${r.minChance}% bar` : daysToWrite(x.o) > x.o.due - S.day ? `not enough time to write it before ${dateLabel(x.o.due, { month: 'short', day: 'numeric' })}` : '';
    if (why && x.o.tracked) { (x.o as any).nobid = true; (x.o as any).nobidBy = dc.e.id; teamLog(`${first(dc.e)} (${titleOf(dc.e)}) passed on ${x.o.title}: ${why.replace('% win chance', '% win chance by their read')}.`, dc.e); }
  }
  const pick = scored.filter(x => x.c >= r.minChance && daysToWrite(x.o) <= x.o.due - S.day).sort((a, b) => b.c * b.o.value - a.c * a.o.value)[0]?.o;
  if (!pick) return;
  const capLead = leadPerson(pick, 'cap'), propLead = nextLead('prop');
  pursue(pick.id, true);
  const p = S.props.find(x => x.opp.id === pick.id); if (!p) return;
  if (propLead) { (p as any).autoLead = propLead.id; leadsChanged(); personTally(propLead.id, 'started'); }
  if (r.smartPrice) p.price = smartPrice(pick);
  tally('prop', 'started', 1);
  (p as any).bidBy = dc.e.id;
  const hand = `${dc.e.name} (${titleOf(dc.e)}) chose to bid ${pick.title}${propLead && propLead !== dc.e ? `, led by ${propLead.name}` : ''}${capLead ? ` from ${first(capLead)}'s capture file` : ''}`;
  teamLog(`${hand}: RFP response started, due ${dateLabel(pick.due, { month: 'short', day: 'numeric' })} (${winChance(pick, p)}% win chance, ${p.price} price).`, propLead, 'good');
}
