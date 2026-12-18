// Delivery events: things that happen on a contract and need a call. Scope creep, a new customer leader, a funding
// delay, a quality defect, an urgent request, a key person leaving, the beats of a storyline program, and fights
// between divisions. Each waits for you for a week. A program manager on the contract makes the call after three
// days (well or badly, by their quality); the COO covers contracts with no PM a day later. Unanswered, a default
// applies. Effects go through existing systems: relationship, CPARS, the ledger, morale, billing holds, stop-work.
import { G, log, toast, money, moneyShort } from './ctx';
import type { Contract, Person } from '../core/state';
import { BALANCE as B } from '../config/balance';
import { coverage, titleOf, staffChanged, isCOO } from './derived';
import { addRel, rel, buyer } from './opps';
import { terms } from './contracttypes';
import { post, cents, monthIndex } from '../core/ledger';
import { addXp } from './career';
import { markFun } from './achievements';
import { teamLog, first } from './leads';
import { pstat, meta, ptier, pmOf, pmQuality, rnd, officeOfC, prog, addFx, grieve, relTier, STORY, phaseOutcome, type StoryKind } from './programs';
import { divStaff, divById, divName } from './divisions';

export type DKind = 'scope' | 'lead' | 'fund' | 'defect' | 'urgent' | 'kp' | 'arc' | 'rivalry' | 'outage' | 'award' | 'vip';
export interface DEvent { id: string; cid: string; k: DKind; t: string; x: string; d: number; until: number; pmDay: number; o: { l: string; n: string; e?: number }[]; data: any }
export const DKIND_NAME: Record<DKind, string> = { scope: 'Scope creep', lead: 'Customer leadership change', fund: 'Funding delay', defect: 'Quality defect', urgent: 'Urgent request', kp: 'Key person leaving', arc: 'Program milestone', rivalry: 'Internal competition', outage: 'System outage', award: 'Customer kudos', vip: 'VIP visit' };
const evs = (): DEvent[] => prog().ev as DEvent[];
export const openDEvents = (): DEvent[] => { const S = G.S as any; if (!S.prog) return []; return ((S.prog.ev || []) as DEvent[]).filter(e => e.until >= S.day && (!e.cid || S.contracts.some((c: Contract) => c.id === e.cid))); };
const md = () => B.time.monthDays;
const monthsLeftOf = (c: Contract) => c.months - c.monthsDone;
const mo = (c: Contract) => c.annual / 12;
const cost = (c: Contract, amt: number, m: string) => { amt = cents(amt); if (amt <= 0) return; post(G.S, { d: G.S.day, a: 'directLabor', pl: -amt, cash: -amt, c: c.id, m }); };
const short = (c: Contract) => buyer(officeOfC(c))?.short || 'The customer';
const NAMES = ['Dr. Karen Holt', 'Col. Marcus Reyes', 'Janet Okafor', 'Steven Albright', 'Priya Natarajan', 'Capt. Laura Chen', 'Michael Duarte', 'Denise Whitaker', 'Robert Kim', 'Alicia Moreno'];

/** Fire an event of a kind on a contract. Returns null when it cannot apply (no staff, already funded, and so on). Exported for tests. */
export function fireDEvent(c: Contract, k: DKind, data: any = {}): DEvent | null {
  const S = G.S, T = terms(c), staff = coverage(c).staff, m = mo(c), nm = short(c);
  let t = '', x = '', o: DEvent['o'] = [];
  switch (k) {
    case 'scope': {
      const hrs = Math.round(40 + rnd('sc' + c.id + S.day) * 120);
      t = `Scope creep on ${c.title}`; x = `${nm}'s team keeps adding small asks that are not in the statement of work: about ${hrs} hours a month so far. Doing it quietly builds goodwill and costs you. Asking for a modification is right but can sour things.`;
      o = [{ l: 'Absorb it for goodwill', n: `About ${money(m * 0.08)} of unbilled work. Relationship +5.` }, { l: 'Seek a modification', n: 'The CO may add it to the contract (+6% a year). If not, a little friction.' }, { l: 'Push back on the extra asks', n: 'No cost. Relationship -4.' }];
      data = { hrs }; break;
    }
    case 'lead': {
      const who = NAMES[Math.floor(rnd('ln' + c.id + S.day) * NAMES.length)], r0 = rel(officeOfC(c));
      (S.relations as any)[officeOfC(c)] = Math.round(r0 * 0.85);
      t = `New customer leader on ${c.title}`; x = `${who} replaced the program lead you knew at ${nm}. New leaders review every contractor in their first month. The relationship slipped from ${Math.round(r0)} to ${Math.round(r0 * 0.85)} with the change.`;
      o = [{ l: 'Meet them yourself', n: '8 energy. Relationship +6.', e: 8 }, { l: 'Have the program manager brief them', n: 'Good PMs win them over. Without one, it goes badly.' }, { l: 'Send a written summary', n: 'Relationship +1. Cheap and forgettable.' }];
      data = { who }; break;
    }
    case 'fund': {
      if (T.funded >= T.billed + mo(c) * 30 && !data.force) return null;
      const days = 15 + Math.floor(rnd('fd' + c.id + S.day) * 16);
      t = `Funding delay on ${c.title}`; x = `A continuing resolution held up the next funding increment at ${nm} for about ${days} days. You can keep working at risk (billing waits, and some of it may never be funded) or pause until the money arrives.`;
      o = [{ l: 'Keep working at risk', n: `Billing is held about ${days} days. About a third of the time part of it is never funded. Relationship +3.` }, { l: 'Pause the work', n: `Stop-work for ${days} days: nothing bills, staff take leave (60% of their pay saved), morale -6, relationship -2.` }, { l: 'Ask the CO for bridge funding', n: relTier(officeOfC(c)).i >= 3 ? 'They like you: a good chance the hold lasts only a week.' : 'Unlikely with this relationship. If it fails you carry the risk.' }];
      data = { days }; break;
    }
    case 'defect': {
      t = `Quality defect on ${c.title}`; x = `${nm} found a serious defect in a recent ${c.lcats[0]?.fn === 'swe' ? 'software release' : c.lcats[0]?.fn === 'data' ? 'analysis' : 'deliverable'}. They want it fixed and want to know it will not happen again.`;
      o = [{ l: 'Full rework at your cost', n: `About ${money(m * 0.05)} of unbilled time. CPARS protected.` }, { l: 'Quick patch', n: `About ${money(m * 0.015)}. CPARS -0.25 for six weeks.` }, { l: 'Dispute it', n: 'No cost. Usually the COR disagrees: relationship -6 and CPARS -0.5 for two months.' }];
      break;
    }
    case 'urgent': {
      t = `Urgent request on ${c.title}`; x = `${nm} needs a briefing package and analysis for their leadership by Friday. It is outside the normal rhythm and the team is already busy.`;
      o = [{ l: 'Pull people off other work', n: 'Team morale -4. Relationship +5, CPARS +0.15 for a month.' }, { l: 'Step in yourself', n: '15 energy. Relationship +6, CPARS +0.1 for a month.', e: 15 }, { l: 'Tell them it cannot be done this week', n: 'Relationship -4.' }];
      break;
    }
    case 'outage': {
      const sys = ['case management system', 'benefits portal', 'claims pipeline', 'data warehouse', 'mission dashboard', 'help desk queue'][Math.floor(rnd('osys' + c.id + S.day) * 6)];
      t = `Outage on ${c.title}`; x = `The ${sys} that ${nm} depends on went down at 6 AM. Users are calling the COR, the ticket queue is filling up, and leadership wants an ETA.`;
      o = [{ l: 'All hands on the war room', n: 'Team morale -3. Restored fast: relationship +4, CPARS +0.1 for a month.' }, { l: 'Run the incident yourself', n: '12 energy. Restored fast, relationship +6. Bigger win on a sharp run.', e: 12 }, { l: 'Normal priority, fix in the next sprint', n: `No cost now. Relationship -5, CPARS -0.3 for six weeks.` }];
      break;
    }
    case 'vip': {
      t = `A VIP is visiting ${c.title}`; x = `The agency's deputy assistant secretary is touring ${nm} next Tuesday and wants a 20-minute demo from your team. Do it well and leadership remembers your company name. Do it badly and they remember that too.`;
      o = [{ l: 'Give the demo yourself', n: '10 energy. A sharp pitch: relationship +8, CPARS +0.15, rep +1.', e: 10 }, { l: 'Your team presents, with a dry run', n: 'Team morale -2. Relationship +4.' }, { l: 'Keep it low key', n: 'No cost. Relationship +1.' }];
      break;
    }
    case 'award': {
      const best = staff.slice().sort((a, b) => b.skill + b.morale / 20 - a.skill - a.morale / 20)[0]; if (!best) return null;
      t = `${nm} wants to recognize ${best.name}`; x = `The COR on ${c.title} sent a note praising ${best.name} (${titleOf(best)}) for going above and beyond. They asked if the company wants to nominate them for the agency's contractor team award.`;
      o = [{ l: 'Nominate and write it up yourself', n: '8 energy. Strong write-up: morale +10 for them, relationship +4, rep +1.', e: 8 }, { l: 'Spot bonus and a shout-out', n: `$1,500 bonus. Their morale +8, team morale +2.` }, { l: 'Thank the COR and move on', n: 'No cost. Their morale -3: they hoped for more.' }];
      data = { eid: best.id }; break;
    }
    case 'kp': {
      const e = data.eid ? S.employees.find(p => p.id === data.eid) : staff.filter(p => p.level !== 'intern' && p.level !== 'junior').sort((a, b) => b.skill - a.skill)[0];
      if (!e || staff.length < 2) return null;
      t = `${e.name} wants to leave ${c.title}`; x = `${e.name} (${titleOf(e)}, skill ${e.skill}) has an offer from a competitor. ${nm} named them in the proposal as key personnel: replacing them needs the CO's approval and the customer will notice.`;
      o = [{ l: 'Counteroffer', n: `+10% salary (${money(e.salary * 0.1)} a year). They stay, morale +12.` }, { l: 'Let them go and backfill', n: 'They leave. CPARS -0.3 for two months while a replacement ramps up.' }, { l: 'Rotate them off and promote from within', n: 'They stay, on the bench. CPARS -0.15 for six weeks.' }];
      data = { eid: e.id }; break;
    }
    case 'arc': { const a = arcText(c, data.k, data.step); if (!a) return null; t = a.t; x = a.x; o = a.o; break; }
    case 'rivalry': {
      const A = divById(data.a), Bd = divById(data.b); if (!A || !Bd) return null;
      t = `${divName(A)} and ${divName(Bd)} are fighting`; x = `Both divisions want the same bench people and are bidding against each other's pursuits. Their leaders brought it to you.`;
      o = [{ l: `Back ${divName(A)}`, n: `Its staff morale +3, ${divName(Bd)} -5.` }, { l: `Back ${divName(Bd)}`, n: `Its staff morale +3, ${divName(A)} -5.` }, { l: 'Split the difference', n: 'Both sides morale -2. Nobody is happy, nobody walks.' }];
      break;
    }
  }
  const ev: DEvent = { id: 'v' + (++prog().n).toString(36), cid: c.id, k, t, x, d: S.day, until: S.day + 7, pmDay: S.day + 3, o, data };
  evs().push(ev); pstat('ev.' + k);
  const pm = k === 'rivalry' ? null : pmOf(c);
  log(`${t}. ${pm ? `${pm.name} will decide in three days unless you do (Programs).` : 'Decide in Programs.'}`, k === 'arc' ? 'big' : 'bad');
  toast(DKIND_NAME[k] + ': ' + c.title.slice(0, 40));
  return ev;
}
/** Test hook: fire an event by contract id. */
export function forceDEvent(cid: string, k: DKind, data: any = {}) { const c = G.S.contracts.find(x => x.id === cid); return c ? fireDEvent(c, k, { ...data, force: 1 }) : null; }

// ---------- storyline arcs ----------
type Arc = { t: string; x: string; o: DEvent['o'] };
const ARC: Record<StoryKind, [string, string, [string, string][]][]> = {
  itmod: [
    ['Discovery: 40 years of hidden rules', 'Discovery found that the legacy system holds decades of undocumented business rules. Nobody alive knows all of them.', [['Fund a reverse-engineering sprint', 'About 3% of a year of revenue in unbilled time. CPARS +0.2 for two months.'], ['Document them as you go', 'No cost now. CPARS -0.15 for two months as surprises surface.']]],
    ['Cutover weekend', 'The first production cutover is set for a holiday weekend. A full dress rehearsal would push it two weeks.', [['Run a full dress rehearsal first', 'About 2% of a year in extra work. Safe.'], ['Cut over on schedule', 'Usually it works: relationship +6, CPARS +0.2. If it fails, a bad week: relationship -6, CPARS -0.4.']]],
  ],
  ai: [
    ['Data locked in five systems', 'The model needs data held by five offices with five owners, and none of them wants to share.', [['Negotiate data sharing yourself', '10 energy. Relationship +4, CPARS +0.1.'], ['Build on the data you already have', 'No cost. Weaker results: CPARS -0.1 for two months.']]],
    ['The pilot shows bias', 'The pilot model performs worse for one region. The press office is nervous.', [['Pause and retrain', 'About 2% of a year in unbilled time. Relationship +5.'], ['Ship with a caveat', 'Half the time nobody minds. Otherwise relationship -8 and CPARS -0.3.']]],
  ],
  cyber: [
    ['30% more devices than anyone knew', 'The asset inventory found far more devices on the network than the customer believed it had.', [['Ask to expand the scope', 'A friendly customer adds it (+5% a year). Otherwise relationship -2.'], ['Absorb it', 'About 3% of a year in unbilled time. Relationship +4.']]],
    ['The red team got in', 'During the assessment a red team reached a sensitive system. Leadership has not been told yet.', [['Brief leadership the same day', 'Relationship +6. Trust built the hard way.'], ['Fix it quietly first', 'Usually it leaks: relationship -10 and CPARS -0.4.']]],
  ],
  cloud: [
    ['Licenses do not move to the cloud', 'Licensing for the legacy database does not transfer to the cloud provider.', [['Re-platform to open source', 'About 3% of a year in unbilled time. CPARS +0.15 for two months.'], ['Ask the customer to buy licenses', 'No cost to you. Relationship -4.']]],
    ['Wave 2 runs long', 'Migration wave 2 ran over and a mission system was down for six hours.', [['Roll back and re-plan', 'Relationship -2, CPARS +0.1: they respect caution.'], ['Push through tonight', 'Half the time it works: relationship +4. Otherwise relationship -8, CPARS -0.3.']]],
  ],
  ship: [
    ['The shipyard slipped four months', 'The yard\'s schedule slipped, and your team is staffed for work that has not started.', [['Keep the team on backlog work', 'About 4% of a year in unbilled time. Relationship +5.'], ['Release some of the team for now', 'No cost. Relationship -4.']]],
    ['A design change ripples through 300 drawings', 'The program office changed the design late. Every drawing package needs review.', [['Surge staff for a month', 'About 2% of a year in unbilled time. CPARS +0.2.'], ['Hold the baseline and ask for a modification', 'A friendly customer pays for it (+6% a year). Otherwise relationship -3.']]],
  ],
};
function arcText(c: Contract, k: StoryKind, step: number): Arc | null {
  const K = STORY[k]; if (!K) return null;
  if (step >= 2) { const ph = meta(c).story?.ph || 1; return { t: `Phase ${ph} review: ${c.title}`, x: `The program executive at ${short(c)} reviews Phase ${ph} next week and decides whether Phase ${ph + 1} comes to you as a modification. They look at ratings (average ${c.avgCpars ? c.avgCpars.toFixed(1) : 'none yet'}) and the relationship (${relTier(officeOfC(c)).name.toLowerCase()}).`, o: [{ l: 'Present the results yourself', n: '12 energy. Better odds of the next phase.', e: 12 }, { l: 'Let the program manager present', n: 'Odds depend on how good they are.' }] }; }
  const a = ARC[k][step]; if (!a) return null;
  return { t: `${K.name}: ${a[0]}`, x: `${c.title}. ${a[1]}`, o: a[2].map(([l, n]) => ({ l, n, e: /energy/.test(n) ? parseInt(n) || 0 : undefined })) };
}
export function fireArc(c: Contract, k: StoryKind, step: number) { return fireDEvent(c, 'arc', { k, step }); }

// ---------- resolution ----------
/** Make the call. who: 'you', a deciding employee, or 'lapse' when nobody answered. Returns an error or ''. */
export function resolveDEvent(id: string, choice: number, who: 'you' | Person | 'lapse' = 'you', qm = 1): string {
  const S = G.S, ev = evs().find(e => e.id === id); if (!ev) return 'That has passed.';
  const c = S.contracts.find(x => x.id === ev.cid); if (!c) { prog().ev = evs().filter(e => e !== ev); return ''; }
  const opt = ev.o[choice]; if (!opt) return 'Pick an option.';
  if (who === 'you' && opt.e && S.energy < opt.e) return `Too tired: this takes ${opt.e} energy.`;
  if (who === 'you' && opt.e) S.energy -= opt.e;
  prog().ev = evs().filter(e => e !== ev); pstat('by.' + (who === 'you' ? 'you' : who === 'lapse' ? 'lapse' : 'staff'));
  const off = officeOfC(c), m = mo(c), q = who === 'you' ? Math.max(0.35, Math.min(0.95, 0.65 * qm)) : who === 'lapse' ? 0.2 : Math.max(0.15, pmQualityOf(who, c)), nm = short(c);
  const by = who === 'you' ? '' : who === 'lapse' ? 'Nobody answered, so ' : `${(who as Person).name} decided: `;
  const u = rnd('res' + ev.id);
  let msg = '', kind: '' | 'good' | 'bad' = '';
  switch (ev.k) {
    case 'scope':
      if (choice === 0) { cost(c, m * 0.08, `Unbilled extra scope: ${c.title}`); addRel(off, who === 'lapse' ? 1 : 5); msg = `the team absorbed the extra asks on ${c.title}${who === 'lapse' ? ' without anyone getting credit for it' : '. The customer noticed'}.`; kind = who === 'lapse' ? '' : 'good'; }
      else if (choice === 1) { const p = 0.35 + 0.35 * q + relTier(off).i * 0.05; if (u < p) { const add = Math.round(c.annual * 0.06); c.annual += add; const l = c.lcats[0]; if (l) l.n = Math.round((l.n * 1.06) * 2) / 2; staffChanged(); addRel(off, 1); msg = `the CO added the work to ${c.title}: +${money(add)} a year.`; kind = 'good'; } else { addRel(off, -2); addFx(c, 'Scope dispute with the customer', -0.1, 30); msg = `the CO said no to a modification on ${c.title}, and the customer still expects the work.`; kind = 'bad'; } }
      else { addRel(off, -4); msg = `you pushed back on the extra asks on ${c.title}. ${nm} is cooler toward you.`; kind = 'bad'; }
      break;
    case 'lead':
      if (choice === 0) { addRel(off, 6); addXp(20, 'Met a new customer leader'); msg = `you met ${ev.data.who} on ${c.title}. A good first impression.`; kind = 'good'; }
      else if (choice === 1) { const pm = pmOf(c); if (pm) { const d = Math.round(2 + 5 * pmQuality(c)); addRel(off, d); msg = `${pm.name} briefed ${ev.data.who} on ${c.title}. Relationship +${d}.`; kind = 'good'; } else { addRel(off, -2); msg = `nobody on ${c.title} could brief ${ev.data.who} properly. It went badly.`; kind = 'bad'; } }
      else if (who === 'lapse') { addRel(off, -3); if (rel(off) < 30) grieve(off, 60); msg = `nobody reached out to ${ev.data.who} on ${c.title}. They noticed.`; kind = 'bad'; }
      else { addRel(off, 1); msg = `you sent ${ev.data.who} a written summary of ${c.title}.`; }
      break;
    case 'fund': {
      const T = terms(c), days = ev.data.days;
      const carry = (d: number) => { T.freeze = Math.max(T.freeze || 0, S.day + d); (prog() as any).frz = [...((prog() as any).frz || []), [c.id, S.day + d, rnd('fz' + ev.id) < 0.35 ? 1 : 0]]; };
      if (choice === 0) { carry(days); addRel(off, 3); msg = `the team keeps working on ${c.title} at risk. Billing waits about ${days} days.`; }
      else if (choice === 1) { (c as any).stopUntil = S.day + days; const staff = coverage(c).staff; let pay = 0; for (const e of staff) { pay += e.salary / 360 * days * ((e as any).split ? 0.5 : 1); e.morale = Math.max(0, e.morale - 6); } const cr = cents(pay * 0.6); if (cr > 0) post(S, { d: S.day, a: 'directLabor', pl: cr, cash: cr, c: c.id, m: `Staff leave during the funding pause: ${c.title}` }); addRel(off, -2); msg = `work on ${c.title} is paused for ${days} days. Staff took leave; ${money(cr)} of pay saved.`; kind = 'bad'; }
      else { if (relTier(off).i >= 3 && u < 0.7 + 0.1 * q) { carry(7); addRel(off, 1); msg = `the CO found bridge funding for ${c.title}. Billing waits only a week.`; kind = 'good'; } else { carry(days); addRel(off, -1); msg = `no bridge funding for ${c.title}. The team works at risk for about ${days} days.`; kind = 'bad'; } }
      break;
    }
    case 'defect':
      if (choice === 0) { cost(c, m * 0.05, `Rework of a defective deliverable: ${c.title}`); addRel(off, 1); addFx(c, 'Defect reworked fast', 0.05, 30); msg = `the team reworked the defect on ${c.title} at your cost (${money(m * 0.05)}).`; kind = 'good'; }
      else if (choice === 1) { cost(c, m * 0.015, `Quick patch: ${c.title}`); addFx(c, 'Quality defect patched, not fixed', -0.25, 45); msg = `the defect on ${c.title} got a quick patch. The COR is not impressed.`; kind = 'bad'; }
      else { if (u < 0.65) { addRel(off, -6); grieve(off, 90); addFx(c, 'Disputed a defect the COR stands by', -0.5, 60); msg = `you disputed the defect on ${c.title} and the COR stood their ground. It will show in the ratings.`; kind = 'bad'; } else { addRel(off, -1); msg = `you disputed the defect on ${c.title} and the COR agreed it was a requirements gap.`; } }
      break;
    case 'urgent':
      if (choice === 0) { for (const e of coverage(c).staff) e.morale = Math.max(0, e.morale - 4); addRel(off, 5); addFx(c, 'Met an urgent request', 0.15, 30); msg = `the team turned around the urgent request on ${c.title}. ${nm} is grateful.`; kind = 'good'; }
      else if (choice === 1) { addRel(off, 6); addFx(c, 'You personally met an urgent request', 0.1, 30); addXp(25, 'Urgent customer request'); msg = `you pulled the briefing together for ${c.title} yourself.`; kind = 'good'; }
      else { addRel(off, -4); msg = `${nm} heard no on the urgent request on ${c.title}.`; kind = 'bad'; }
      break;
    case 'vip':
      if (choice === 0) { const good = q >= 0.7; addRel(off, good ? 8 : 3); if (good) { addFx(c, 'Nailed the VIP demo', 0.15, 45); S.rep = Math.min(100, S.rep + 1); } addXp(20, 'VIP demo'); msg = good ? `the deputy assistant secretary asked for your card after the demo on ${c.title}.` : `the VIP demo on ${c.title} went fine. A few polite nods.`; kind = 'good'; }
      else if (choice === 1) { for (const e of coverage(c).staff) e.morale = Math.max(0, e.morale - 2); addRel(off, 4); msg = `your team ran a tight demo for the VIP on ${c.title}.`; kind = 'good'; }
      else { addRel(off, 1); msg = `the VIP visit on ${c.title} came and went.`; }
      break;
    case 'award': {
      const e = S.employees.find(p => p.id === ev.data.eid);
      if (!e) { msg = `the person the COR praised on ${c.title} already left.`; break; }
      if (choice === 0) { e.morale = Math.min(100, e.morale + (q >= 0.7 ? 12 : 8)); addRel(off, 4); if (q >= 0.7) S.rep = Math.min(100, S.rep + 1); addXp(15, 'Nominated a star'); if (q >= 0.7) markFun('kudos'); msg = q >= 0.7 ? `your nomination for ${e.name} won the agency team award. ${nm} put it in the newsletter.` : `you nominated ${e.name} for the agency team award. They are thrilled.`; kind = 'good'; }
      else if (choice === 1) { cost(c, 1500, `Spot bonus: ${e.name}`); e.morale = Math.min(100, e.morale + 8); for (const p of coverage(c).staff) if (p !== e) p.morale = Math.min(100, p.morale + 2); msg = `${e.name} got a spot bonus and a shout-out at the all-hands.`; kind = 'good'; }
      else { e.morale = Math.max(0, e.morale - 3); msg = `you thanked the COR for the note about ${e.name}. ${e.name} hoped for more.`; }
      break;
    }
    case 'outage':
      if (choice === 0) { for (const e of coverage(c).staff) e.morale = Math.max(0, e.morale - 3); addRel(off, 4); addFx(c, 'Outage restored fast', 0.1, 30); msg = `the team restored service on ${c.title} by noon. ${nm} noticed.`; kind = 'good'; }
      else if (choice === 1) { addRel(off, q >= 0.7 ? 6 : 3); addFx(c, q >= 0.7 ? 'You ran a textbook incident response' : 'You ran the outage response', q >= 0.7 ? 0.2 : 0.05, 30); addXp(25, 'Ran an incident'); if (q >= 0.7) markFun('outage'); msg = q >= 0.7 ? `you ran the outage on ${c.title} like a pro: root cause found, service back in two hours.` : `you got ${c.title} back online by late afternoon.`; kind = 'good'; }
      else { addRel(off, -5); addFx(c, 'Slow outage response', -0.3, 45); msg = `the outage on ${c.title} dragged on for two days. ${nm} is not happy.`; kind = 'bad'; }
      break;
    case 'kp': {
      const e = S.employees.find(p => p.id === ev.data.eid);
      if (!e) { msg = `the key person on ${c.title} already left.`; break; }
      if (choice === 0) { e.salary = Math.round(e.salary * 1.1 / 100) * 100; e.morale = Math.min(100, e.morale + 12); (e as any).countered = S.day; msg = `${e.name} took the counteroffer and stays on ${c.title}.`; kind = 'good'; }
      else if (choice === 1) { (e as any).flight = S.day; addFx(c, `Key person ${e.name} replaced`, -0.3, 60); addRel(off, -2); msg = `${e.name} is leaving. ${c.title} needs a backfill.`; kind = 'bad'; }
      else { e.assign = 'bench'; delete (e as any).split; e.morale = Math.min(100, e.morale + 5); staffChanged(); const nx = (coverage(c).staff).sort((a, b) => b.skill - a.skill)[0]; if (nx) nx.morale = Math.min(100, nx.morale + 6); addFx(c, 'Key person swapped out', -0.15, 45); msg = `${e.name} rotated off ${c.title} to the bench${nx ? `; ${nx.name} steps up` : ''}.`; }
      break;
    }
    case 'arc': {
      const { k, step } = ev.data;
      if (step >= 2) { phaseOutcome(c, choice === 0 && who === 'you' ? 0.35 : (q - 0.5) * 0.6); msg = ''; break; }
      msg = arcOutcome(c, k, step, choice, u); kind = /-/.test(msg) ? 'bad' : 'good';
      break;
    }
    case 'rivalry': {
      const A = divStaff(ev.data.a), Bs = divStaff(ev.data.b);
      if (choice === 0) { A.forEach(e => e.morale = Math.min(100, e.morale + 3)); Bs.forEach(e => e.morale = Math.max(0, e.morale - 5)); }
      else if (choice === 1) { Bs.forEach(e => e.morale = Math.min(100, e.morale + 3)); A.forEach(e => e.morale = Math.max(0, e.morale - 5)); }
      else [...A, ...Bs].forEach(e => e.morale = Math.max(0, e.morale - 2));
      msg = choice === 2 ? 'you split the difference between the divisions.' : `you backed ${divName(divById(choice === 0 ? ev.data.a : ev.data.b))}.`;
      break;
    }
  }
  // how well you handled it yourself (Ticket triage): a flawless run wins extra goodwill, a rough one costs a little
  if (who === 'you' && qm !== 1 && opt.e) { if (qm >= 1.35) { addRel(off, 2); msg += ' You handled it brilliantly (relationship +2).'; } else if (qm < 0.9) { addRel(off, -1); msg += ' It was a bit rushed (relationship -1).'; } }
  if (msg) {
    const text = by ? by + msg : msg[0].toUpperCase() + msg.slice(1);
    if (who !== 'you' && who !== 'lapse') teamLog(text, who as Person, kind); else log(text, kind);
  }
  return '';
}
function pmQualityOf(e: Person, c: Contract) { return pmOf(c)?.id === e.id ? pmQuality(c) : Math.max(0.2, Math.min(1, (e.skill - 2) / 8)); }
function arcOutcome(c: Contract, k: StoryKind, step: number, ch: number, u: number): string {
  const off = officeOfC(c), m = mo(c) * 12, t = relTier(off).i;
  const pay = (f: number, why: string) => cost(c, m * f, `${why}: ${c.title}`);
  const grow = (f: number) => { const add = Math.round(c.annual * f); c.annual += add; const l = c.lcats[0]; if (l) l.n = Math.round(l.n * (1 + f) * 2) / 2; staffChanged(); return add; };
  const key = `${k}${step}${ch}`;
  switch (key) {
    case 'itmod00': pay(0.03, 'Reverse-engineering sprint'); addFx(c, 'Legacy rules documented up front', 0.2, 60); return `the reverse-engineering sprint on ${c.title} paid off. CPARS will show it.`;
    case 'itmod01': addFx(c, 'Undocumented legacy rules keep surfacing', -0.15, 60); return `the team documents legacy rules as they go on ${c.title}. Expect surprises (CPARS -0.15).`;
    case 'itmod10': pay(0.02, 'Cutover dress rehearsal'); addRel(off, 2); return `the dress rehearsal found two problems before they mattered. The cutover on ${c.title} went cleanly.`;
    case 'itmod11': if (u < 0.65) { addRel(off, 6); addFx(c, 'Clean cutover on schedule', 0.2, 60); return `the cutover on ${c.title} worked on schedule. The customer is delighted.`; } addRel(off, -6); addFx(c, 'Failed cutover weekend', -0.4, 60); return `the cutover on ${c.title} failed and rolled back. A bad week (relationship -6).`;
    case 'ai00': addRel(off, 4); addFx(c, 'Data sharing agreements in place', 0.1, 60); return `you negotiated data sharing for ${c.title}. The model has what it needs.`;
    case 'ai01': addFx(c, 'Model built on thin data', -0.1, 60); return `${c.title} builds on the data it has. Results are weaker (CPARS -0.1).`;
    case 'ai10': pay(0.02, 'Model retraining'); addRel(off, 5); return `the team paused and retrained the model on ${c.title}. Leadership trusts it now.`;
    case 'ai11': if (u < 0.5) { addRel(off, 1); return `${c.title} shipped with a caveat. Nobody minded.`; } addRel(off, -8); addFx(c, 'Biased model made the news', -0.3, 60); return `the biased pilot on ${c.title} made the trade press (relationship -8).`;
    case 'cyber00': if (t >= 3) { const a = grow(0.05); return `the customer expanded the scope of ${c.title}: +${money(a)} a year.`; } addRel(off, -2); return `the customer would not expand ${c.title}, and the ask cost a little goodwill (-2).`;
    case 'cyber01': pay(0.03, 'Absorbed extra devices'); addRel(off, 4); return `the team absorbed the extra devices on ${c.title}. The customer noticed.`;
    case 'cyber10': addRel(off, 6); return `you briefed leadership the same day on ${c.title}. Trust built the hard way.`;
    case 'cyber11': if (u < 0.3) { addRel(off, 1); return `the gap on ${c.title} was fixed before anyone asked.`; } addRel(off, -10); grieve(off, 90); addFx(c, 'Hid a red team finding', -0.4, 60); return `the red team finding on ${c.title} leaked before you reported it (relationship -10).`;
    case 'cloud00': pay(0.03, 'Re-platforming to open source'); addFx(c, 'Re-platformed off licensed software', 0.15, 60); return `${c.title} re-platformed to open source. Cheaper to run and the customer likes it.`;
    case 'cloud01': addRel(off, -4); return `the customer had to buy licenses for ${c.title} (relationship -4).`;
    case 'cloud10': addRel(off, -2); addFx(c, 'Careful migration rollback', 0.1, 45); return `the team rolled back wave 2 on ${c.title} and re-planned. Annoying, but respected.`;
    case 'cloud11': if (u < 0.5) { addRel(off, 4); return `the team pushed wave 2 of ${c.title} through overnight. It worked.`; } addRel(off, -8); addFx(c, 'Botched migration wave', -0.3, 60); return `pushing wave 2 of ${c.title} through broke more things (relationship -8).`;
    case 'ship00': pay(0.04, 'Backlog work during the shipyard slip'); addRel(off, 5); return `the team stayed together on ${c.title} doing backlog work. The program office is grateful.`;
    case 'ship01': addRel(off, -4); return `part of the ${c.title} team went back to the bench until the yard catches up (relationship -4).`;
    case 'ship10': pay(0.02, 'Surge staffing for a design change'); addFx(c, 'Surged for a late design change', 0.2, 45); return `the surge on ${c.title} turned the drawings around fast.`;
    case 'ship11': if (t >= 3) { const a = grow(0.06); return `the program office paid for the design change on ${c.title}: +${money(a)} a year.`; } addRel(off, -3); return `the program office would not pay for the change on ${c.title} (relationship -3).`;
  }
  return '';
}

// ---------- ticks ----------
/** Monthly per contract: maybe a new event. Bigger contracts and weaker program management see more. */
export function monthlyDEventRoll(c: Contract) {
  const S = G.S; if (c.tier === 'micro' || c.monthsDone < 2 || c.monthsDone >= c.months) return;
  if (openDEvents().some(e => e.cid === c.id)) return;
  const size = Math.max(0.6, Math.min(1.8, 0.6 + c.annual / 3e6)), pmF = 1.3 - 0.6 * pmQuality(c), p = 0.03 * size * pmF * (meta(c).story ? 1.2 : 1);
  const mo2 = monthIndex(S.day);
  if (rnd('dev' + c.id + mo2) >= p) return;
  const staff = (coverage(c).staff).length;
  const w: [DKind, number][] = [['scope', 3], ['lead', 2], ['fund', terms(c).inc < c.months && monthsLeftOf(c) > 3 ? 2 : 0], ['defect', ptier(c) === 'staff' ? 1 : 2.5], ['urgent', 3], ['kp', staff >= 2 ? 2 : 0], ['outage', c.lcats.some(l => l.fn === 'swe' || l.fn === 'itops' || l.fn === 'data' || l.fn === 'cyber') ? 2 : 0], ['award', staff >= 1 && (c.avgCpars || 3) >= 3 ? 1.5 : 0], ['vip', c.annual >= 1e6 ? 1.5 : 0]];
  const tot = w.reduce((a, x) => a + x[1], 0); let r = rnd('devk' + c.id + mo2) * tot;
  for (const [k, v] of w) { if ((r -= v) < 0) { fireDEvent(c, k); return; } }
}
/** Daily: program managers (then the COO) take events nobody answered; old ones lapse to a default. */
export function dailyDEvents() {
  const S = G.S, P = prog() as any;
  // carried work at risk: when the hold ends, some of it may never be funded
  if (P.frz?.length) { P.frz = P.frz.filter((f: [string, number, number]) => { if (S.day < f[1]) return true; const c = S.contracts.find(x => x.id === f[0]); if (c && f[2]) { const T = terms(c), lost = cents(T.held * 0.4); if (lost > 0) { T.held = cents(T.held - lost); T.lost = cents(T.lost + lost); log(`The late funding on ${c.title} came in short: ${money(lost)} of work carried at risk will never be billed.`, 'bad'); } } return false; }); }
  if (!P.ev.length) return;
  const coo = S.employees.find(isCOO);
  for (const ev of P.ev.slice() as DEvent[]) {
    const c = S.contracts.find(x => x.id === ev.cid);
    if (!c) { P.ev = P.ev.filter((e: DEvent) => e !== ev); continue; }
    if (S.day > ev.until) { resolveDEvent(ev.id, defaultChoice(ev), 'lapse'); continue; }
    if (S.day < ev.pmDay || ev.k === 'rivalry') continue;
    const pm = pmOf(c), who = pm || (coo && S.day >= ev.pmDay + 1 ? coo : null);
    if (who) resolveDEvent(ev.id, pmChoice(ev, pm ? pmQuality(c) : Math.max(0.3, (who.skill - 2) / 8)), who);
  }
}
function defaultChoice(ev: DEvent) { return ({ scope: 0, lead: 2, fund: 0, defect: 1, urgent: 2, kp: 1, arc: ev.data?.step >= 2 ? 1 : 1, rivalry: 2, outage: 2, award: 1, vip: 2 } as Record<DKind, number>)[ev.k]; }
function pmChoice(ev: DEvent, q: number) {
  switch (ev.k) {
    case 'scope': return q >= 0.5 ? 1 : 0;
    case 'lead': return 1;
    case 'fund': return q >= 0.6 ? 2 : 0;
    case 'defect': return q >= 0.4 ? 0 : 1;
    case 'urgent': return q >= 0.3 ? 0 : 2;
    case 'kp': return 2;
    case 'outage': return q >= 0.35 ? 0 : 2;
    case 'award': return 1;
    case 'vip': return q >= 0.4 ? 1 : 2;
    case 'arc': return ev.data?.step >= 2 ? 1 : q >= 0.55 ? 0 : 1;
  }
  return 0;
}
/** Every event with its contract, newest first (for the UI). */
export function decisions() { const S = G.S; return openDEvents().map(e => ({ e, c: S.contracts.find(c => c.id === e.cid) || null })).sort((a, b) => b.e.d - a.e.d); }

