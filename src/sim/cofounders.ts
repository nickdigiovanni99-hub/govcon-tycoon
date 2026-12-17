// Co-founders: employees with an owner flag (e.cof) and a stake in the company. They work like senior staff in
// their function, put their own money in, take a reduced salary until the company can pay them, and have opinions:
// they object to risky bids and big hires, push for bigger work, and live through a short arc of personal moments
// over the first years. Trust is the thread through all of it: low trust ends in a buyout or a walkout.
// Someone can also become a co-founder later: a partner executive buys in, or a key executive asks for equity.
import { G, log, toast, money, changed } from './ctx';
import { post } from '../core/ledger';
import { ttm, burn, titleOf, coverage, staffChanged } from './derived';
import { winChance, buyer } from './opps';
import { dropProp } from './bids';
import { profileOf, prel } from './partners';
import { FUNCTIONS, PRIMES } from '../config/content';
import { nextLevel } from '../config/positions';
import { PERS, cofPerson, genCofCands, marketSalary, type Pers, type CofCand } from './setup';
import { companyValue } from './exit';
import type { Person } from '../core/state';

export interface CofInfo { equity: number; capital: number; pers: Pers; bg: string; trust: number; joined: number; market: number; beats: number; story: string; prime?: string; raised?: boolean; late?: string; step?: number }
export interface CofDecision { id: string; eid?: string; kind: string; title: string; text: string; options: { label: string; note: string; cost?: [number, number] }[]; until: number; data?: any }
interface CofState { dec: CofDecision[]; freeze?: number; last: Record<string, number>; outside: { name: string; share: number; why: string }[]; seen: Record<string, 1>; lastJoin?: number; hist: { d: number; t: string }[] }

const st = (): CofState => { const S: any = G.S; const c = (S.cofx ||= {}); c.dec ||= []; c.last ||= {}; c.outside ||= []; c.seen ||= {}; c.hist ||= []; return c; };
export const cofs = (): (Person & { cof: CofInfo })[] => (G.S.employees as any[]).filter(e => e.cof);
export const isCof = (e: any) => !!e?.cof;
export const cofOf = (eid: string) => cofs().find(e => e.id === eid);
export const cofDecisions = () => st().dec.filter(d => d.until >= G.S.day);
export const cofHistory = () => st().hist;
const first = (e: Person) => e.name.split(' ')[0];
const note = (t: string) => { st().hist.unshift({ d: G.S.day, t }); st().hist.length = Math.min(st().hist.length, 40); };
export function addTrust(e: any, d: number) { if (e?.cof) e.cof.trust = Math.max(0, Math.min(100, e.cof.trust + d)); }

/** Who owns the company: you, each co-founder, former co-founders who kept their shares, and outside investors. */
export function capTable(): { who: string; share: number; kind: 'you' | 'cof' | 'former' | 'investor'; eid?: string }[] {
  const S: any = G.S, you = S.ownership ?? 1, rows: any[] = [{ who: S.player.name + ' (you)', share: you, kind: 'you' }];
  for (const e of cofs()) rows.push({ who: e.name, share: e.cof.equity, kind: 'cof', eid: e.id });
  for (const o of st().outside) rows.push({ who: o.name, share: o.share, kind: 'former' });
  const rest = 1 - rows.reduce((a, r) => a + r.share, 0); if (rest > 0.005) rows.push({ who: 'Outside investors', share: rest, kind: 'investor' });
  return rows;
}
export const buyoutCost = (e: any) => Math.round(e.cof.equity * Math.max(250000, companyValue().value) * 0.85 / 1000) * 1000;

function push(d: CofDecision) {
  const s = st(); if (s.dec.some(x => x.kind === d.kind && x.eid === d.eid)) return;
  s.dec.push(d); log(`${d.title}. Open Co-founders to decide.`, 'big'); toast(d.title);
}
const cool = (e: Person, days: number) => G.S.day - (st().last[e.id] ?? -999) >= days;
const mark = (e: Person) => { st().last[e.id] = G.S.day; };

// ---------- the daily check ----------
export function dailyCofounders() {
  const S: any = G.S, s = st(), list = cofs();
  s.dec = s.dec.filter(d => d.until >= S.day && (!d.eid || S.employees.some((e: any) => e.id === d.eid)));
  for (const e of list) {
    // co-founders do not drift into quitting like staff: their mood follows trust
    e.morale = Math.max(e.morale, 40 + e.cof.trust * 0.5);
    // the salary steps up once the company can afford it
    // pay follows the company: equity only until revenue arrives, a reduced salary, then a real one at $3M
    const t = ttm(), step = t >= 3e6 ? 2 : t >= 250000 ? 1 : 0, pay = [0, 0.35, 0.65][step];
    if (step > (e.cof.step || 0) && !e.cof.raised) { e.cof.step = step; const ns = Math.round(e.cof.market * pay / 1000) * 1000; if (ns > e.salary) { e.salary = ns; log(`${e.name} now draws ${money(ns)} a year${step === 2 ? ', a real salary now that revenue passed $3M' : ', now that money is coming in'}.`, 'good'); note(`${first(e)} started drawing ${step === 2 ? 'a real' : 'a reduced'} salary.`); } if (step === 2) e.cof.raised = true; }
  }
  // a co-founder does not sit on the bench while a contract is short: they take a seat themselves
  if (S.day % 7 === 0) for (const e of list) if (e.assign === 'bench' && FUNCTIONS[e.fn as keyof typeof FUNCTIONS]?.bill) {
    const open = S.contracts.filter((c: any) => !c.terminated && coverage(c).cov < 1), c = open.find((c: any) => c.lcats.some((l: any) => l.fn === e.fn)) || open[0];
    if (c) { e.assign = 'c:' + c.id; staffChanged(); log(`${e.name} took a seat on ${c.title} instead of waiting on the bench.`); }
  }
  if (s.dec.length >= 2) { joinCheck(); return; }
  for (const e of list) {
    if (e.cof.trust < 22 && cool(e, 20)) { mark(e); push(leaveCard(e)); return; }
    const beat = arcBeat(e); if (beat && cool(e, 15)) { mark(e); e.cof.beats++; push(beat); return; }
  }
  // objections to risky bids
  for (const p of S.props) {
    if (p.submitted || s.seen[p.id]) continue; s.seen[p.id] = 1;
    const t = ttm(), wc = winChance(p.opp, p), big = p.opp.value > Math.max(2e6, t * 3);
    if (!big && wc >= 12) continue;
    const who = list.find(e => (e.cof.pers === 'cautious' || (e.cof.pers === 'steady' && big && t < 1e6)) && cool(e, 30)); if (!who) continue;
    mark(who);
    const canLead = ['bd', 'prop', 'pm', 'contracts'].includes(who.fn);
    push({ id: G.rng.id(), eid: who.id, kind: 'bid', until: S.day + 6, title: `${who.name} objects to the ${p.opp.title} bid`, data: { pid: p.id },
      text: big ? `"${money(p.opp.value)} is ${t ? `${Math.round(p.opp.value / Math.max(1, t))} times our revenue` : 'more than we have ever done'}. If we win, we cannot staff it. If we lose, we burned the proposal budget." ${first(who)} wants to drop it.`
        : `"We have about a ${wc}% chance here. That is a lot of nights for a long shot." ${first(who)} wants to drop it and spend the time on warmer pursuits.`,
      options: [{ label: 'Drop the bid', note: `The proposal is withdrawn. ${first(who)} trusts you more: trust +5.` },
        { label: 'Bid anyway', note: `You overrule them. Trust -7.` },
        ...(canLead ? [{ label: `Make ${first(who)} the proposal lead`, note: 'They own the outcome instead of arguing with it. Trust +2.', cost: [6, 0.5] as [number, number] }] : [])] });
    return;
  }
  // big hires, and hires during a freeze you agreed to
  const fresh = S.employees.filter((e: any) => !e.cof && e.hiredDay === S.day - 1);
  if (fresh.length && s.freeze && s.freeze >= S.day) {
    const who = list.find(e => e.cof.pers === 'cautious') || list[0];
    if (who) { addTrust(who, -8); log(`${who.name} noticed you hired ${fresh[0].name} during the hiring freeze you agreed to. Trust -8.`, 'bad'); note(`You broke the hiring freeze. ${first(who)} noticed.`); s.freeze = 0; }
  } else {
    const big = fresh.find((e: any) => e.salary >= 160000 || ['vp', 'svp', 'c'].includes(e.level));
    const who = big && list.find(e => e.cof.pers === 'cautious' && cool(e, 30));
    if (big && who) {
      mark(who);
      push({ id: G.rng.id(), eid: who.id, kind: 'hire', until: S.day + 6, title: `${who.name} questions hiring ${big.name}`, data: { hid: big.id },
        text: `"${money(big.salary)} a year for ${titleOf(big)}? That is ${Math.round(big.salary / 12 / Math.max(1, burn()) * 100)}% more burn every month, and we have ${Math.max(0, Math.round(S.cash / Math.max(1, burn())))} months of cash." ${first(who)} wants a say before the next big hire.`,
        options: [{ label: 'Stand by the hire', note: 'Your call as CEO. Trust -5.' }, { label: 'Agree to a 60-day hiring freeze', note: `${first(who)} feels heard: trust +6. Hiring anyone in the next 60 days costs trust.` }, { label: 'Walk them through the plan', note: 'An hour going through the numbers together. Trust +1.', cost: [8, 1] }] });
      return;
    }
  }
  // bold co-founders push when you sit on cash
  const bold = list.find(e => e.cof.pers === 'bold' && cool(e, 60));
  if (bold && S.day > 60 && S.cash > burn() * 8 && S.props.filter((p: any) => !p.submitted).length === 0) {
    const o = [...S.opps].filter((x: any) => x.tier !== 'micro' && x.tier !== 'vehicle').sort((a: any, b: any) => b.value - a.value)[0];
    if (o) { mark(bold); push({ id: G.rng.id(), eid: bold.id, kind: 'push', until: S.day + 8, title: `${bold.name} wants to go after ${o.title}`, data: { oid: o.id },
      text: `"We have ${money(S.cash)} in the bank and nothing in the pipeline. ${buyer(o.office)?.short || 'They'} has a ${money(o.value)} need. Let me run capture on it."`,
      options: [{ label: `Let ${first(bold)} run capture on it`, note: 'The pursuit is tracked with capture +12 and they lead it. Trust +6.' }, { label: 'Not yet', note: 'Trust -5. Bold co-founders hate waiting.' }] }); return; }
  }
  joinCheck();
}

// ---------- the arc: three or four moments over the first years ----------
const ARC_DAYS = [45, 200, 420, 700];
function arcBeat(e: any): CofDecision | null {
  const S: any = G.S, c: CofInfo = e.cof, k = c.beats; if (k >= ARC_DAYS.length || S.day - c.joined < ARC_DAYS[k]) return null;
  const f = first(e), base = { id: G.rng.id(), eid: e.id, until: S.day + 10 };
  if (k === 0) return { ...base, kind: 'arc0', title: `${e.name}: the money talk at home`,
    text: `${f} has been working nights and weekends on ${e.salary ? money(e.salary) + ' a year' : 'no salary at all'}. Their partner wants to know when the paycheck gets real, and ${f} asked you over coffee.`,
    options: [{ label: 'Raise their salary to 60% of market now', note: `${money(c.market * 0.6)} a year instead of ${money(e.salary)}. Trust +10.` }, { label: 'Promise a real salary at $3M in revenue', note: 'It happens on its own at that point. Trust -2.' }, { label: 'Tell them this is what founding costs', note: 'Honest, and cold. Trust -10.' }] };
  if (k === 1) return { ...base, kind: 'arc1', title: `${e.name} wants a bigger role`,
    text: `"I want to own something: ${FUNCTIONS[e.fn as keyof typeof FUNCTIONS].name.toLowerCase()}, with my own budget and my own people." ${f} is good at it, and knows it.`,
    options: [{ label: 'Give them the role', note: 'They move up a level and get sharper at it: skill +1. Trust +8.' }, { label: 'Keep things as they are for now', note: 'Trust -6.' }] };
  if (k === 2) { const co = c.prime || PRIMES[e.name.length % PRIMES.length], worth = c.equity * companyValue().value;
    return { ...base, kind: 'arc2', title: `${co} is trying to hire ${e.name}`, data: { co, worth },
      text: `${co} offered ${f} a vice president job at about twice the pay. ${f} has not said yes. ${f} has not said no either.`,
      options: [{ label: 'Match part of it', note: 'Salary +25%. Trust +6.' }, { label: 'Show them what their stake is worth', note: `${money(worth)} today, on paper. ${worth > 1e6 ? 'Probably enough.' : 'Maybe not enough.'}` }, { label: 'Wish them well', note: 'They leave and keep their shares.' }] }; }
  return { ...base, kind: 'arc3', title: `${e.name} asks about the long run`,
    text: `Two years in, ${f} wants to talk about equity: "I have put more into this than I planned. Is ${Math.round(c.equity * 100)}% still the right number?"`,
    options: [{ label: 'Give them 3% more from your stake', note: 'Your ownership drops 3 points. Trust +12.' }, { label: 'Keep the numbers as they are', note: 'Trust -3.' }, { label: 'Offer to buy back half their stake', note: `About ${money(buyoutCost(e) / 2)} from company cash.` }] };
}
function leaveCard(e: any): CofDecision {
  const f = first(e), cost = buyoutCost(e);
  return { id: G.rng.id(), eid: e.id, kind: 'leave', until: G.S.day + 10, title: `${e.name} wants out`, data: { cost },
    text: `${f} says it is not working: too many calls went the other way. They want to leave and want to know what happens to their ${Math.round(e.cof.equity * 100)}%.`,
    options: [{ label: `Buy out their stake for ${money(cost)}`, note: 'Company cash. Their shares come back to you.' }, { label: 'Let them leave with their shares', note: 'They keep their stake and get their share of any sale.' }, { label: 'Ask them to give it six more months', note: 'About even odds. Trust +15 if they stay.', cost: [12, 1.5] }] };
}

// ---------- someone new wants in ----------
function joinCheck() {
  const S: any = G.S, s = st();
  if (S.day < 240 || (s.lastJoin && S.day - s.lastJoin < 500) || cofs().length >= 4 || !G.rng.chance(1 / 700)) return;
  s.lastJoin = S.day;
  const warm = PRIMES.filter(c => prel(c) >= 30), key = S.employees.filter((e: any) => !e.cof && (['vp', 'svp', 'c'].includes(e.level) || e.skill >= 8) && S.day - (e.hiredDay ?? 0) > 270);
  if (key.length && (!warm.length || G.rng.chance(0.5))) {
    const e: any = G.rng.pick(key), eq = Math.round(Math.min(0.08, Math.max(0.03, 0.02 + e.skill * 0.006)) * 100) / 100;
    push({ id: G.rng.id(), eid: undefined, kind: 'askequity', until: S.day + 12, title: `${e.name} asks for equity`, data: { hid: e.id, eq },
      text: `${e.name}, your ${titleOf(e)}, asked for ${Math.round(eq * 100)}% of the company: "I have been acting like a founder. I would like to own like one." Say yes and they become a co-founder.`,
      options: [{ label: `Grant ${Math.round(eq * 100)}%`, note: 'From your stake. They join the co-founders with high trust and stop thinking about leaving.' }, { label: 'Offer a bonus instead', note: `${money(e.salary * 0.15)} cash. Morale +6, but it is not what they asked for.` }, { label: 'Say no', note: 'Morale -18. They may start looking.' }] });
    return;
  }
  const c: CofCand = genCofCands(S.day * 31 + S.seed, 1)[0];
  if (warm.length) { const co = G.rng.pick(warm), p = profileOf(co); if (p) { c.name = p.exec; c.prime = co; c.story = `Left ${co} after twenty years and wants to build something smaller.`; } }
  c.capital = Math.round((150000 + G.rng.next() * 350000) / 5000) * 5000; c.equity = Math.round(Math.min(0.2, Math.max(0.06, c.capital / Math.max(1e6, companyValue().value) + 0.04)) * 100) / 100;
  push({ id: G.rng.id(), kind: 'buyin', until: S.day + 14, title: `${c.name} wants to buy in`, data: { cand: c },
    text: `${c.name} offers ${money(c.capital)} for ${Math.round(c.equity * 100)}% of the company and would join full time as a co-founder, bringing contacts at ${c.offices.map(o => buyer(o)?.short || o).join(' and ')}. ${c.story}`,
    options: [{ label: 'Welcome them aboard', note: `Cash +${money(c.capital)}. Your stake drops by ${Math.round(c.equity * 100)} points. ${PERS[c.pers].name}: ${PERS[c.pers].text}` }, { label: 'Thank them and pass', note: 'No change.' }] });
}

// ---------- choices ----------
export function decideCof(id: string, choice: number): string {
  const S: any = G.S, s = st(), d = s.dec.find(x => x.id === id); if (!d) return 'That has passed.';
  s.dec = s.dec.filter(x => x.id !== id);
  const e: any = d.eid ? S.employees.find((x: any) => x.id === d.eid) : null;
  if (d.eid && !e) return 'They are no longer here.';
  const f = e ? first(e) : '';
  switch (d.kind) {
    case 'bid': {
      if (choice === 0) { dropProp(d.data.pid); addTrust(e, 5); log(`You dropped the bid. ${f} was relieved.`); note(`You listened to ${f} and dropped a risky bid.`); }
      else if (choice === 1) { addTrust(e, -7); log(`You overruled ${f} on the bid.`); note(`You overruled ${f} on a risky bid.`); }
      else { const p = S.props.find((x: any) => x.id === d.data.pid); if (p) p.lead = e.id; addTrust(e, 2); log(`${f} now leads the ${p?.opp.title || ''} proposal.`, 'good'); }
      break; }
    case 'hire':
      if (choice === 0) { addTrust(e, -5); log(`You stood by the hire. ${f} let it go, for now.`); }
      else if (choice === 1) { s.freeze = S.day + 60; addTrust(e, 6); log(`Hiring freeze for 60 days, as agreed with ${f}.`); note(`You agreed to a hiring freeze with ${f}.`); }
      else { addTrust(e, 1); log(`You walked ${f} through the hiring plan.`); }
      break;
    case 'push': {
      const o = S.opps.find((x: any) => x.id === d.data.oid);
      if (choice === 0 && o) { o.tracked = true; o.capture = Math.min(100, (o.capture || 0) + 12); o.lead = e.id; addTrust(e, 6); log(`${f} is running capture on ${o.title}.`, 'good'); note(`${f} took the lead on ${o.title}.`); }
      else { addTrust(e, -5); log(`You told ${f} to wait.`); }
      break; }
    case 'arc0':
      if (choice === 0) { e.salary = Math.max(e.salary, Math.round(e.cof.market * 0.6 / 1000) * 1000); e.cof.step = Math.max(e.cof.step || 0, 1); addTrust(e, 10); log(`${f}'s salary is now ${money(e.salary)}.`, 'good'); note(`You raised ${f}'s pay early.`); }
      else if (choice === 1) { addTrust(e, -2); log(`You promised ${f} a real salary at $3M in revenue.`); }
      else { addTrust(e, -10); log(`${f} went home without a raise.`, 'bad'); note(`${f} asked for more pay and got a speech.`); }
      break;
    case 'arc1':
      if (choice === 0) { const nl = nextLevel(e.level, e.fn); if (nl) e.level = nl; e.skill = Math.min(10, e.skill + 1); addTrust(e, 8); log(`${f} now runs ${FUNCTIONS[e.fn as keyof typeof FUNCTIONS].name.toLowerCase()} as ${titleOf(e)}.`, 'good'); note(`${f} got the bigger role.`); }
      else { addTrust(e, -6); log(`${f} keeps the same role.`); }
      break;
    case 'arc2':
      if (choice === 0) { e.salary = Math.round(e.salary * 1.25 / 1000) * 1000; addTrust(e, 6); log(`You matched part of ${d.data.co}'s offer. ${f} stays.`, 'good'); note(`${f} turned down ${d.data.co}.`); }
      else if (choice === 1) { if (d.data.worth > 1e6 || G.rng.chance(0.4)) { addTrust(e, 4); log(`${f} looked at the number and stayed.`, 'good'); note(`${f} stayed for the equity.`); } else { addTrust(e, -20); log(`${f} was not impressed by a paper number.`, 'bad'); } }
      else { departCof(e, false, `joined ${d.data.co}`); }
      break;
    case 'arc3':
      if (choice === 0) { const give = Math.min(0.03, (S.ownership ?? 1) - 0.2); if (give > 0) { S.ownership = (S.ownership ?? 1) - give; e.cof.equity = Math.round((e.cof.equity + give) * 1000) / 1000; } addTrust(e, 12); log(`${f} now owns ${Math.round(e.cof.equity * 100)}% of the company.`, 'good'); note(`You gave ${f} more equity.`); }
      else if (choice === 1) { addTrust(e, -3); }
      else { const cost = Math.round(buyoutCost(e) / 2); if (S.cash < cost) return `Not enough cash: ${money(cost)} needed.`; post(S, { d: S.day, a: 'equity', pl: 0, cash: -cost, m: `Bought back half of ${e.name}'s stake` }); const h = e.cof.equity / 2; e.cof.equity -= h; S.ownership = (S.ownership ?? 1) + h; addTrust(e, -4); log(`You bought back half of ${f}'s stake for ${money(cost)}.`); }
      break;
    case 'leave':
      if (choice === 0) { if (S.cash < d.data.cost) { s.dec.push(d); return `Not enough cash: ${money(d.data.cost)} needed.`; } departCof(e, true, 'left after a buyout'); }
      else if (choice === 1) departCof(e, false, 'left and kept their shares');
      else if (G.rng.chance(0.5)) { addTrust(e, 15); log(`${f} agreed to give it six more months.`, 'good'); note(`${f} almost left, and stayed.`); }
      else departCof(e, false, 'left anyway and kept their shares');
      break;
    case 'askequity': {
      const h = S.employees.find((x: any) => x.id === d.data.hid); if (!h) return 'They already left.';
      if (choice === 0) { const eq = Math.min(d.data.eq, (S.ownership ?? 1) - 0.2); S.ownership = (S.ownership ?? 1) - eq; h.cof = { equity: eq, capital: 0, pers: 'steady', bg: '', trust: 80, joined: S.day, market: marketSalary(h.fn, h.level), beats: 2, story: `Joined as ${titleOf(h)} and earned a founder's stake.`, raised: true, late: 'equity' }; h.morale = Math.max(h.morale, 90); log(`${h.name} is now a co-founder with ${Math.round(eq * 100)}%.`, 'big'); note(`${h.name} became a co-founder.`); }
      else if (choice === 1) { const b = Math.round(h.salary * 0.15); post(S, { d: S.day, a: 'bonus', pl: -b, cash: -b, m: `Bonus for ${h.name}` }); h.morale = Math.min(100, h.morale + 6); log(`${h.name} took the bonus. It was not what they asked for.`); }
      else { h.morale = Math.max(0, h.morale - 18); log(`${h.name} did not get the equity they asked for.`, 'bad'); }
      break; }
    case 'buyin': {
      if (choice !== 0) { log(`You passed on ${d.data.cand.name}'s offer.`); break; }
      const c: CofCand = d.data.cand, p = cofPerson(c, S.day) as any; p.cof.late = 'buyin';
      S.employees.push(p); S.ownership = Math.max(0.2, (S.ownership ?? 1) - c.equity);
      post(S, { d: S.day, a: 'equity', pl: 0, cash: c.capital, m: `Capital from co-founder ${c.name}` });
      for (const o of c.offices) S.relations[o] = Math.max(S.relations[o] || 0, 15);
      log(`${c.name} bought in for ${money(c.capital)} and joined as a co-founder.`, 'big'); note(`${c.name} bought in.`);
      break; }
  }
  changed(); return '';
}
/** A co-founder leaves: bought out (their shares come back to you) or keeping their shares. */
export function departCof(e: any, bought: boolean, why: string) {
  const S: any = G.S, f = first(e);
  if (bought) { const cost = buyoutCost(e); post(S, { d: S.day, a: 'equity', pl: 0, cash: -cost, m: `Bought out co-founder ${e.name}` }); S.ownership = (S.ownership ?? 1) + e.cof.equity; log(`You bought out ${e.name} for ${money(cost)}. Their ${Math.round(e.cof.equity * 100)}% is yours again.`, 'big'); }
  else { st().outside.push({ name: e.name, share: e.cof.equity, why }); log(`${e.name} ${why}. They still own ${Math.round(e.cof.equity * 100)}% of the company.`, 'bad'); }
  note(`${f} ${why}.`);
  S.employees = S.employees.filter((x: any) => x.id !== e.id); S.stats.quits++;
  for (const p of S.props) if (p.lead === e.id) p.lead = undefined;
  for (const o of S.opps) if (o.lead === e.id) o.lead = undefined;
  changed();
}
/** Player-initiated buyout from the Co-founders app. */
export function buyoutCof(eid: string): string {
  const S: any = G.S, e = cofOf(eid); if (!e) return 'Not a co-founder.';
  const cost = buyoutCost(e); if (S.cash < cost) return `A buyout costs ${money(cost)}. You have ${money(S.cash)}.`;
  departCof(e, true, 'left after you bought out their stake'); return '';
}
export const cofPersText = (p: Pers) => PERS[p];
/** Test and debug hook: bring on a co-founder event now ('buyin', 'askequity', 'leave', 'arc'). */
export function forceCofEvent(kind: string) {
  const S: any = G.S, s = st();
  if (kind === 'buyin' || kind === 'askequity') { const keep = { day: S.day, lj: s.lastJoin }; s.lastJoin = undefined; const ch = G.rng.chance; (G.rng as any).chance = () => true; const d0 = S.day; if (S.day < 240) S.day = 240; try { joinCheck(); } finally { (G.rng as any).chance = ch; S.day = d0; } void keep; }
  else if (kind === 'leave') { const e: any = cofs()[0]; if (e) { e.cof.trust = 10; push(leaveCard(e)); } }
  else if (kind === 'arc') { const e: any = cofs()[0]; if (e) { const j = e.cof.joined; e.cof.joined = S.day - 1000; const b = arcBeat(e); e.cof.joined = j; if (b) { e.cof.beats++; push(b); } } }
  changed();
}
