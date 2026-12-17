// The meeting catalog: every kind of meeting you can call, accept or send someone to. Pure data. The engine in
// src/sim/meetings.ts reads who sits in it, what it is about, what it needs and what it changes.
// h: hours on the calendar. e: your energy when you attend. cd: days before the same meeting with the same people
// or about the same thing works at full strength again (it ramps back up over that time).
// fx: effects at full strength, each one an existing game number:
//   morale n        attendees' morale                      moraleAll n    everyone's morale
//   teamMorale n    morale for the attendee's whole team   coach n        coaching points (10 make a skill level)
//   rel n           relationship with the customer office  prel n         relationship with the partner
//   cap n           capture on the pursuit                 capTop n       capture on your three largest pursuits
//   capOffice n     capture on pursuits at that office     ev 1 / comp 1  learn the evaluation method / the field
//   qboost n        starting quality of the proposal       qual n / prog n  quality / progress of the proposal
//   cpars n         next ratings on the contract (30 days) cparsAll n     the same on every contract
//   rep n           reputation                             lib n          reusable proposal sections
//   xp.<skill> n    your own skill experience              burn n         eases your burnout
//   collect n       invoices due soon arrive n days early  reqs n         applicant flow on open requisitions
//   known 1         screens every applicant on the req     fill 1         moves bench staff into open seats
//   contacts n      your network                           save n         share of a month of vendor fees credited back
export interface MeetingType {
  id: string; name: string; grp: string; h: number; e: number; cd: number;
  who: 'one' | 'some' | 'team' | 'leads' | 'all' | 'new' | 'none';
  ext?: 'customer' | 'partner' | 'outside';
  about?: 'pursuit' | 'proposal' | 'contract' | 'req' | 'office' | 'partner';
  fx: [string, number][];
  /** Dollars per person in the room, and a flat cost. */
  cost?: number; flat?: number;
  req?: { rel?: number; prel?: number; early?: number; low?: 1; opt?: 1; review?: string; prog?: number; orals?: 1; stage?: 'pre' | 'rfp'; newhire?: number; maxLv?: number; minLv?: number; lowMorale?: number; skip?: 1; ws?: string; vendor?: 1; heads?: number; ttm?: number; after?: number; rivals?: 1 };
  what: string;
}
export const MEETING_GROUPS = ['One-on-one', 'Leadership', 'Pipeline', 'Proposals', 'Customers', 'Delivery', 'Partners', 'Hiring', 'Culture and learning', 'Finance', 'Compliance and operations', 'Outside the company'];
const M = (id: string, name: string, grp: number, h: number, e: number, cd: number, who: MeetingType['who'], fx: [string, number][], what: string, x: Partial<MeetingType> = {}): MeetingType => ({ id, name, grp: MEETING_GROUPS[grp], h, e, cd, who, fx, what, ...x });

export const MEETINGS: MeetingType[] = [
  // ---- one-on-one ----
  M('one', 'One-on-one', 0, 0.5, 4, 14, 'one', [['morale', 4], ['coach', 1]], 'Half an hour with one person. Lifts their morale and coaches them a little.'),
  M('skip', 'Skip-level', 0, 0.5, 4, 30, 'one', [['morale', 3], ['teamMorale', 0.6]], 'Talk to someone who reports to one of your managers. They feel heard, and word gets around their team.', { req: { skip: 1 } }),
  M('career', 'Career conversation', 0, 1, 6, 90, 'one', [['morale', 5], ['coach', 2]], 'Where they want to go and what it takes. A bigger lift than a one-on-one, but only every few months.'),
  M('perf', 'Performance review', 0, 1, 8, 180, 'one', [['coach', 3], ['review', 1]], 'Honest feedback twice a year. Strong performers leave happier, weak ones do not, and everyone learns from it.'),
  M('comp', 'Compensation review', 0, 0.5, 5, 180, 'one', [['pay', 1], ['morale', 2]], 'Walk through their pay against the market. You see the gap in the outcome; they appreciate being told.'),
  M('promo', 'Promotion board', 0, 1, 8, 180, 'one', [['coach', 3], ['morale', 4]], 'Review their case for the next level. Big coaching step toward the skill a promotion needs.', { req: { maxLv: 5 } }),
  M('mentor', 'Mentoring session', 0, 1, 6, 21, 'one', [['coach', 2]], 'Teach a junior or mid-level person what you know. Pure coaching.', { req: { maxLv: 2 } }),
  M('stay', 'Stay interview', 0, 0.5, 5, 60, 'one', [['morale', 8]], 'Ask someone unhappy what would keep them. Only for people whose morale is under 45.', { req: { lowMorale: 45 } }),
  M('welcome', 'Onboarding welcome', 0, 0.5, 3, 999, 'one', [['morale', 6], ['coach', 1]], 'Sit down with a new hire in their first two weeks.', { req: { newhire: 14 } }),
  M('mediate', 'Conflict mediation', 0, 1, 10, 30, 'some', [['morale', 4], ['mend', 1]], 'Put two people who are not getting along in a room. Eases a feud between them if there is one.'),
  // ---- leadership ----
  M('staff', 'Staff meeting', 1, 1, 6, 7, 'leads', [['morale', 1.5], ['xp.lead', 2]], 'Your direct reports around one table, once a week.'),
  M('standup', 'Team standup', 1, 0.25, 1, 2, 'team', [['morale', 0.4]], 'Fifteen minutes with one team. Tiny lift, tiny cost.'),
  M('allhands', 'All-hands', 1, 1, 10, 30, 'all', [['moraleAll', 2]], 'The whole company for an hour. Everyone hears it from you. Corporate staff lose the hour and contract staff go unbilled for it.', { req: { heads: 4 } }),
  M('townhall', 'Town hall with questions', 1, 1.5, 12, 90, 'all', [['moraleAll', 3], ['xp.lead', 3]], 'Open questions from the floor. A bigger lift than an all-hands, once a quarter.', { req: { heads: 10 } }),
  M('goals', 'Quarterly goals review', 1, 1.5, 8, 90, 'leads', [['morale', 2], ['xp.lead', 4]], 'Set next quarter with your leads.'),
  M('offsite', 'Leadership offsite', 1, 6, 25, 180, 'leads', [['morale', 5], ['coach', 1], ['xp.lead', 6]], 'A day out of the office with your leads.', { cost: 400 }),
  M('retreat', 'Strategy retreat', 1, 8, 30, 365, 'leads', [['morale', 4], ['coach', 2], ['xp.lead', 10], ['rep', 0.5]], 'Two days on where the company goes next. Once a year.', { cost: 900, req: { heads: 8 } }),
  M('board', 'Board and advisor meeting', 1, 2, 12, 90, 'none', [['xp.lead', 5], ['xp.fin', 3], ['contacts', 1]], 'Your advisors review the quarter and make introductions.', { ext: 'outside', req: { ttm: 1e6 } }),
  M('exec', 'Executive session', 1, 1, 6, 14, 'some', [['morale', 1.5], ['coach', 0.5]], 'A working session with a few senior people on one problem.', { req: { minLv: 3 } }),
  // ---- pipeline ----
  M('pipeline', 'Pipeline review', 2, 1, 6, 7, 'team', [['capTop', 2]], 'Walk the pipeline with the BD team. Sharpens the plan on your three largest pursuits.', { req: { ws: 'bd' } }),
  M('gate', 'Gate review: bid or no-bid', 2, 1, 8, 30, 'some', [['comp', 1], ['cap', 3]], 'Decide whether a pursuit is worth it. You come out knowing the field.', { about: 'pursuit' }),
  M('capstrat', 'Capture strategy session', 2, 1.5, 10, 14, 'some', [['cap', 5]], 'Work the capture plan for one pursuit before the RFP drops.', { about: 'pursuit', req: { stage: 'pre' } }),
  M('blackhat', 'Black hat review', 2, 2, 12, 45, 'some', [['comp', 1], ['cap', 4]], 'Play the competition and find their likely moves.', { about: 'pursuit' }),
  M('themes', 'Win theme workshop', 2, 1.5, 10, 45, 'some', [['qboost', 2], ['cap', 2]], 'Agree the win themes early. The proposal starts with better quality.', { about: 'pursuit', req: { stage: 'pre' } }),
  M('solution', 'Solution review', 2, 1.5, 10, 30, 'some', [['qboost', 1.5], ['cap', 3]], 'Pressure-test the technical solution with the people who will deliver it.', { about: 'pursuit', req: { stage: 'pre' } }),
  M('acctplan', 'Account planning', 2, 1, 6, 30, 'some', [['capOffice', 2], ['xp.bd', 2]], 'Plan how to grow one customer office. Helps every pursuit you track there.', { about: 'office' }),
  M('industry', 'Industry day prep', 2, 1, 6, 30, 'team', [['capTop', 1.2], ['xp.bd', 2]], 'Get questions and one-pagers ready before an industry day.', { req: { ws: 'bd' } }),
  M('conf', 'Conference planning', 2, 1, 5, 60, 'team', [['contacts', 1], ['rep', 0.2]], 'Pick the events worth the money and who goes.', { req: { ws: 'bd' } }),
  M('hotwash', 'Capture hot wash', 2, 0.5, 4, 14, 'team', [['xp.bd', 3], ['morale', 0.5]], 'Fifteen honest minutes on what the BD team learned this fortnight.', { req: { ws: 'bd' } }),
  // ---- proposals ----
  M('kickoff', 'Proposal kickoff', 3, 1, 8, 999, 'some', [['prog', 3], ['qual', 1]], 'Start a proposal properly: outline, assignments and schedule.', { about: 'proposal' }),
  M('storyboard', 'Storyboard session', 3, 1.5, 8, 14, 'some', [['prog', 4]], 'Lay out each section before anyone writes.', { about: 'proposal' }),
  M('colorkick', 'Color team kickoff', 3, 0.5, 4, 14, 'some', [['qual', 1]], 'Brief the reviewers before a color team so the review is worth the time.', { about: 'proposal', req: { prog: 25 } }),
  M('pink', 'Pink team readout', 3, 1, 8, 999, 'some', [['qual', 2]], 'Go through the pink team findings with the writers. Needs a finished pink team.', { about: 'proposal', req: { review: 'pink' } }),
  M('red', 'Red team readout', 3, 1.5, 10, 999, 'some', [['qual', 3]], 'Go through the red team findings. Needs a finished red team.', { about: 'proposal', req: { review: 'red' } }),
  M('gold', 'Gold team sign-off', 3, 1, 8, 999, 'some', [['qual', 2]], 'Final read before submission. Needs a finished gold team.', { about: 'proposal', req: { review: 'gold' } }),
  M('pricing', 'Pricing strategy', 3, 1, 8, 21, 'some', [['qual', 1.5], ['xp.fin', 2]], 'Settle the price volume story with the people who built it.', { about: 'proposal' }),
  M('rehearsal', 'Orals rehearsal', 3, 1.5, 10, 7, 'some', [['qual', 2], ['xp.prop', 3]], 'Run the pitch with the team before the real thing.', { about: 'proposal', req: { orals: 1 } }),
  M('lessons', 'Lessons learned', 3, 1, 6, 30, 'team', [['lib', 1], ['xp.prop', 3]], 'Debrief the last bids with the proposal team. Adds a reusable section to the library.', { req: { ws: 'prop' } }),
  // ---- customers ----
  M('checkin', 'Customer check-in', 4, 0.5, 5, 14, 'none', [['rel', 1.5]], 'A short call with the customer on a contract.', { ext: 'customer', about: 'contract' }),
  M('pmr', 'Program management review', 4, 1.5, 10, 30, 'some', [['rel', 2], ['cpars', 0.15]], 'The monthly review with the customer: cost, schedule, staffing.', { ext: 'customer', about: 'contract' }),
  M('ipr', 'In-progress review', 4, 1, 8, 30, 'some', [['rel', 1], ['cpars', 0.1]], 'Show the customer the work so far.', { ext: 'customer', about: 'contract' }),
  M('qbr', 'Quarterly business review with a customer', 4, 2, 14, 90, 'some', [['rel', 4], ['cpars', 0.15]], 'The quarter in review with the customer\'s leadership.', { ext: 'customer', about: 'contract' }),
  M('ckick', 'Contract kickoff', 4, 1.5, 10, 999, 'team', [['rel', 3], ['cpars', 0.2]], 'Open a new contract with the customer in the room. Only in the first two months.', { ext: 'customer', about: 'contract', req: { early: 2 } }),
  M('transition', 'Transition-in planning', 4, 2, 12, 999, 'team', [['cpars', 0.2], ['morale', 2]], 'Plan the handover from the last contractor. Only in the first two months.', { about: 'contract', req: { early: 2 } }),
  M('option', 'Option-year planning', 4, 1, 8, 180, 'none', [['rel', 2], ['cpars', 0.1]], 'Talk through the next option year before the customer decides.', { ext: 'customer', about: 'contract', req: { opt: 1 } }),
  M('cparsprep', 'CPARS prep', 4, 1, 8, 30, 'some', [['cpars', 0.15]], 'Get the self-assessment and the evidence ready before the rating.', { about: 'contract' }),
  M('car', 'Corrective action review', 4, 1.5, 12, 30, 'some', [['cpars', 0.3], ['rel', 1]], 'Agree a recovery plan with the customer on a contract rated below Satisfactory.', { ext: 'customer', about: 'contract', req: { low: 1 } }),
  M('custlunch', 'Customer lunch', 4, 1.5, 6, 21, 'none', [['rel', 2.5]], 'Lunch with your contact at a buying office that takes your calls.', { ext: 'customer', about: 'office', flat: 80, req: { rel: 10 } }),
  M('capbrief', 'Capability briefing', 4, 1, 10, 45, 'some', [['rel', 2], ['capOffice', 3]], 'Brief a buying office on what you can do. Helps every pursuit you track there.', { ext: 'customer', about: 'office', req: { rel: 10 } }),
  M('preprop', 'Pre-proposal conference', 4, 2, 10, 999, 'some', [['ev', 1], ['cap', 3]], 'Sit in on the customer\'s conference for an open RFP. You learn how they will evaluate it.', { ext: 'customer', about: 'pursuit', req: { stage: 'rfp' } }),
  // ---- delivery ----
  M('delsync', 'Delivery sync', 5, 0.5, 3, 7, 'team', [['morale', 1], ['cpars', 0.05]], 'A short sync with one contract team.', { about: 'contract' }),
  M('risk', 'Risk review', 5, 1, 6, 30, 'some', [['cpars', 0.1]], 'Go through the risk register on a contract.', { about: 'contract' }),
  M('staffing', 'Staffing review', 5, 1, 6, 14, 'some', [['fill', 1]], 'Match bench staff to open seats across contracts, on the spot.'),
  M('quality', 'Quality review', 5, 1, 6, 45, 'team', [['cpars', 0.12], ['coach', 0.3]], 'Check deliverables against the quality plan with the contract team.', { about: 'contract' }),
  M('portfolio', 'Delivery portfolio review', 5, 1.5, 8, 30, 'some', [['cparsAll', 0.04], ['xp.tech', 3]], 'Every contract on one page with your program managers.', { req: { heads: 6 } }),
  // ---- partners ----
  M('teamcall', 'Partner teaming call', 6, 0.5, 5, 14, 'none', [['prel', 2]], 'Keep a partner warm.', { ext: 'partner', about: 'partner' }),
  M('jointcap', 'Joint capture session', 6, 2, 12, 30, 'some', [['cap', 5], ['prel', 2]], 'Work a pursuit together with a partner you know.', { ext: 'partner', about: 'pursuit', req: { prel: 15 } }),
  M('mp', 'Mentor-protege session', 6, 1.5, 8, 30, 'some', [['prel', 2], ['xp.lead', 4], ['coach', 0.5]], 'A large prime coaches your team. Needs a strong relationship.', { ext: 'partner', about: 'partner', req: { prel: 50 } }),
  M('subreview', 'Subcontract review', 6, 1, 6, 60, 'none', [['prel', 1.5], ['xp.fin', 2]], 'Go through workshare and invoices with a partner.', { ext: 'partner', about: 'partner', req: { prel: 15 } }),
  // ---- hiring ----
  M('recsync', 'Recruiting sync', 7, 0.5, 3, 7, 'team', [['reqs', 0.5]], 'Priorities for the week with recruiting. Open requisitions pull applicants a little faster.', { req: { ws: 'recruit' } }),
  M('loop', 'Interview loop', 7, 2, 10, 5, 'some', [['known', 1]], 'A panel interviews everyone waiting on one requisition. You learn every applicant\'s real skill.', { about: 'req' }),
  M('offerok', 'Offer approval', 7, 0.5, 3, 5, 'none', [['known', 1], ['reqs', 0.3]], 'Review the shortlist on a requisition and clear it to offer.', { about: 'req' }),
  M('referral', 'Referral drive kickoff', 7, 0.5, 5, 60, 'all', [['reqs', 1]], 'Ask everyone for referrals. Every open requisition gets a burst of applicants.', { req: { heads: 6 } }),
  M('workforce', 'Workforce planning', 7, 1, 6, 30, 'some', [['fill', 1], ['xp.lead', 2]], 'Who you need over the next two quarters, and who is on the bench today.'),
  // ---- culture and learning ----
  M('lunchlearn', 'Lunch and learn', 8, 1, 4, 14, 'some', [['coach', 0.5], ['morale', 1]], 'Lunch is on the company while someone teaches.', { cost: 15 }),
  M('brownbag', 'Brown bag', 8, 1, 3, 14, 'team', [['coach', 0.4], ['morale', 0.5]], 'A team member presents over lunch. Free.'),
  M('training', 'Training session', 8, 2, 6, 30, 'some', [['coach', 1.5]], 'A paid instructor for a small group.', { cost: 150 }),
  M('teamlunch', 'Team lunch', 8, 1.5, 4, 14, 'team', [['morale', 3]], 'Take one team out.', { cost: 30 }),
  M('happyhour', 'Happy hour', 8, 2, 5, 14, 'some', [['morale', 3], ['burn', 3]], 'After four in the afternoon. Good for them and for you.', { cost: 40, req: { after: 16 } }),
  M('awards', 'Recognition ceremony', 8, 0.5, 5, 90, 'all', [['moraleAll', 1.5]], 'Call out the quarter\'s best work in front of everyone.', { req: { heads: 6 } }),
  M('volunteer', 'Volunteer day', 8, 4, 10, 180, 'team', [['morale', 4], ['rep', 0.3]], 'One team spends half a day in the community.'),
  M('cohort', 'New-hire lunch', 8, 1, 4, 30, 'new', [['morale', 4]], 'Lunch with everyone who joined in the last 30 days.', { cost: 30 }),
  M('demo', 'Demo day', 8, 1, 5, 60, 'some', [['coach', 0.6], ['morale', 1.5]], 'Delivery staff show what they built.'),
  // ---- finance ----
  M('budget', 'Budget review', 9, 1.5, 8, 30, 'team', [['xp.fin', 4], ['collect', 1]], 'Spend against plan with the finance team.', { req: { ws: 'finance' } }),
  M('close', 'Month-end close review', 9, 1, 6, 30, 'team', [['xp.fin', 3], ['collect', 1]], 'Read the month with the people who closed it.', { req: { ws: 'finance' } }),
  M('cashcall', 'Cash call', 9, 0.5, 4, 7, 'team', [['collect', 2]], 'Chase what is owed. Invoices due in the next two weeks land two days sooner.', { req: { ws: 'finance' } }),
  M('rates', 'Indirect rate review', 9, 1, 6, 90, 'team', [['xp.fin', 5]], 'Fringe, overhead and G&A against the forward pricing rates.', { req: { ws: 'finance' } }),
  M('banker', 'Banker meeting', 9, 1, 8, 60, 'none', [['xp.fin', 4], ['contacts', 1]], 'Keep the bank close before you need it.', { ext: 'outside' }),
  // ---- compliance and operations ----
  M('auditor', 'Auditor meeting', 10, 2, 12, 180, 'some', [['rep', 0.3], ['xp.fin', 3]], 'Walk the auditors through your books and timekeeping.', { ext: 'outside', req: { ttm: 5e5 } }),
  M('compliance', 'Compliance review', 10, 1, 6, 30, 'team', [['cparsAll', 0.05]], 'Contract clauses, reports and deadlines with the contracts team.', { req: { ws: 'contracts' } }),
  M('security', 'Security briefing', 10, 0.5, 3, 180, 'all', [['cparsAll', 0.03]], 'The annual refresher. Short, required, and customers notice when it is skipped.', { req: { heads: 4 } }),
  M('vendor', 'Vendor review', 10, 1, 5, 90, 'none', [['save', 0.1]], 'Go through what you pay your outsourced vendors and get a credit back.', { ext: 'outside', req: { vendor: 1 } }),
  M('officeplan', 'Office planning', 10, 1, 5, 60, 'team', [['morale', 1.5]], 'Seats, supplies and what is broken, with the operations team.', { req: { ws: 'ops' } }),
  M('itreview', 'IT and tools review', 10, 1, 5, 90, 'team', [['morale', 1], ['xp.tech', 3]], 'What is slowing people down, with operations.', { req: { ws: 'ops' } }),
  // ---- outside the company ----
  M('advisor', 'Advisor coffee', 11, 1, 4, 30, 'none', [['xp.low', 4]], 'An hour with someone who has done this before. Builds whichever of your skills is weakest.', { ext: 'outside' }),
  M('assoc', 'Industry association breakfast', 11, 1.5, 8, 30, 'none', [['contacts', 2], ['rep', 0.2]], 'Coffee, eggs and business cards.', { ext: 'outside', flat: 60 }),
  M('osdbu', 'Small business office meeting', 11, 1, 8, 60, 'none', [['rel', 2], ['xp.bd', 2]], 'Meet an agency\'s small business specialist. Opens a door at one of its buying offices.', { ext: 'customer', about: 'office' }),
  M('peer', 'Founder peer group', 11, 1.5, 5, 30, 'none', [['burn', 4], ['xp.lead', 2]], 'Other founders, same problems. Eases burnout.', { ext: 'outside' }),
];
export const MEETING: Record<string, MeetingType> = {}; for (const m of MEETINGS) MEETING[m.id] = m;
