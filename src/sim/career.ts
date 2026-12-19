// Career progression: a company tier ladder with a big moment at every promotion, Career XP for everything
// you get done, and three fresh weekly challenges every Monday with a streak for clearing all of them.
import { promoBlock } from './lifecycle';
import { mentorChoices } from './growth';
import { G, log, toast, money, modal } from './ctx';
import { bus } from '../core/events';
import { sendMail } from './reports';
import { ttm, pastPerfCount } from './derived';
import { post } from '../core/ledger';
import { APPS, appOwned, appBlock, appUsage, appMonthly } from './apps';

export interface CareerTier { id: string; name: string; blurb: string; need: { ttm?: number; wins?: number; heads?: number; pp?: number; prime?: boolean }; reward: { rep?: number; contacts?: number; energy?: number; cash?: number } }
export const CAREER_TIERS: CareerTier[] = [
  { id: 'garage', name: 'Kitchen-table startup', blurb: 'A laptop, a SAM registration in progress, and big plans.', need: {}, reward: {} },
  { id: 'vendor', name: 'Registered vendor', blurb: 'You are in SAM and you have put a bid in. The government knows you exist.', need: { wins: 0 }, reward: { contacts: 2 } },
  { id: 'first', name: 'Federal contractor', blurb: 'Your first award. Somebody in a buying office trusted you.', need: { wins: 1 }, reward: { rep: 3, cash: 5000 } },
  { id: 'shop', name: 'Small shop', blurb: 'Half a million a year and a team that bills.', need: { ttm: 500e3, wins: 3, heads: 3 }, reward: { rep: 3, contacts: 3, energy: 10 } },
  { id: 'rising', name: 'Rising sub', blurb: 'Primes return your calls now.', need: { ttm: 1.5e6, wins: 6, pp: 2 }, reward: { rep: 4, contacts: 4, cash: 15000 } },
  { id: 'contender', name: 'Prime contender', blurb: 'You win work in your own name, not just on someone else\'s team.', need: { ttm: 4e6, prime: true, pp: 3 }, reward: { rep: 5, energy: 15 } },
  { id: 'emerging', name: 'Emerging small business', blurb: 'Eight figures is in sight. So is the size standard.', need: { ttm: 10e6, heads: 40 }, reward: { rep: 5, contacts: 6, cash: 50000 } },
  { id: 'established', name: 'Established contractor', blurb: 'Agencies know your name, and so do recruiters at your rivals.', need: { ttm: 25e6, heads: 100, pp: 8 }, reward: { rep: 6, energy: 20 } },
  { id: 'midtier', name: 'Mid-tier integrator', blurb: 'Too big for set-asides, not yet big enough to bully the primes. Welcome to the valley.', need: { ttm: 60e6, heads: 250 }, reward: { rep: 6, contacts: 10, cash: 150000 } },
  { id: 'large', name: 'Large systems integrator', blurb: 'You are the prime now. Small businesses court you.', need: { ttm: 150e6, heads: 600 }, reward: { rep: 8, energy: 25 } },
  { id: 'beltway', name: 'Beltway giant', blurb: 'The Beltway Ledger runs your quarterly results on the front page.', need: { ttm: 400e6 }, reward: { rep: 10 } },
];

const st = () => G.S as any;
const car = () => {
  const c = (st().career ||= { tier: 0, xp: 0, lvl: 1, wk: null, streak: 0, best: 0, cnt: {} });
  // old saves start at the tier they already qualify for, with no backlog of rewards
  if (!c.init && G.S) { c.init = true; if (G.S.day > 3) while (c.tier < CAREER_TIERS.length - 1 && meets(CAREER_TIERS[c.tier + 1])) c.tier++; }
  return c;
};

// ---------- tiers ----------
function primeWins() { return (G.S.contracts as any[]).filter(c => c.tier !== 'sub' && !c.favor).length + ((G.S as any).pastPerf || []).filter((p: any) => p.tier && p.tier !== 'sub').length; }
function meets(t: CareerTier) {
  const S = G.S, n = t.need;
  if (t.id === 'vendor' && !(S.registered && S.stats.bids > 0)) return false;
  if (n.wins != null && S.stats.wins < n.wins) return false;
  if (n.ttm && ttm() < n.ttm) return false;
  if (n.heads && S.employees.length < n.heads) return false;
  if (n.pp && pastPerfCount() < n.pp) return false;
  if (n.prime && primeWins() < 1) return false;
  return true;
}
export function careerTierIdx() { return car().tier as number; }
export function careerTier() { return CAREER_TIERS[careerTierIdx()]; }
export function nextCareerTier() { return CAREER_TIERS[careerTierIdx() + 1] || null; }
/** What the next tier still needs, as short lines with progress 0..1. */
export function careerNeeds(t = nextCareerTier()): { label: string; have: string; p: number }[] {
  if (!t) return [];
  const S = G.S, n = t.need, out: { label: string; have: string; p: number }[] = [];
  const short = (v: number) => v >= 1e6 ? `$${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M` : `$${Math.round(v / 1e3)}k`;
  if (t.id === 'vendor') { out.push({ label: 'Register in SAM', have: S.registered ? 'done' : 'not yet', p: S.registered ? 1 : 0 }); out.push({ label: 'Submit a bid', have: `${S.stats.bids}`, p: S.stats.bids > 0 ? 1 : 0 }); }
  if (n.wins) out.push({ label: `Win ${n.wins} contract${n.wins > 1 ? 's' : ''}`, have: `${S.stats.wins} so far`, p: Math.min(1, S.stats.wins / n.wins) });
  if (n.ttm) { const v = ttm(); out.push({ label: `${short(n.ttm)} revenue over 12 months`, have: `now ${short(v)}`, p: Math.min(1, v / n.ttm) }); }
  if (n.heads) out.push({ label: `${n.heads} employees`, have: `${S.employees.length} now`, p: Math.min(1, S.employees.length / n.heads) });
  if (n.pp) { const v = pastPerfCount(); out.push({ label: `${n.pp} past performances`, have: `${v} so far`, p: Math.min(1, v / n.pp) }); }
  if (n.prime) { const v = primeWins(); out.push({ label: 'Win a contract as the prime', have: v ? 'done' : 'not yet', p: v ? 1 : 0 }); }
  return out;
}
export function careerProgress() { const L = careerNeeds(); return L.length ? L.reduce((a, x) => a + x.p, 0) / L.length : 1; }

let onPromote: ((t: CareerTier, rewards: string) => void) | null = null;
export function setPromoteHandler(f: (t: CareerTier, rewards: string) => void) { onPromote = f; }
function grant(r: CareerTier['reward'], why: string) {
  const S = G.S, bits: string[] = [];
  if (r.cash) { post(S, { d: S.day, a: 'equity', pl: 0, cash: r.cash, m: `Milestone award: ${why}` }); bits.push(`${money(r.cash)} award`); }
  if (r.rep) { S.rep = Math.min(100, S.rep + r.rep); bits.push(`+${r.rep} reputation`); }
  if (r.contacts) { S.contacts += r.contacts; bits.push(`+${r.contacts} contacts`); }
  if (r.energy) { (S as any).careerEnergy = ((S as any).careerEnergy || 0) + r.energy; S.maxEnergy += r.energy; bits.push(`+${r.energy} max energy for good`); }
  return bits.join(', ');
}
export function checkCareerTier() {
  const c = car();
  while (c.tier < CAREER_TIERS.length - 1 && meets(CAREER_TIERS[c.tier + 1])) {
    c.tier++; const t = CAREER_TIERS[c.tier], r = grant(t.reward, t.name); addXp(150 + c.tier * 60, '');
    log(`Promotion: you are now a ${t.name}. ${t.blurb}${r ? ` Rewards: ${r}.` : ''}`, 'big');
    if (onPromote) onPromote(t, r); else if (!G.instant) modal(`Promotion: ${t.name}`, `${t.blurb}${r ? `\n\nRewards: ${r}.` : ''}${nextCareerTier() ? `\n\nNext: ${nextCareerTier()!.name}.` : ''}`, true);
  }
}

// ---------- Career XP and levels ----------
export const xpFor = (lvl: number) => Math.round(100 * Math.pow(lvl, 1.45));
export function careerLevel() { return car().lvl as number; }
export function careerXp() { const c = car(); return { lvl: c.lvl as number, xp: c.xp as number, need: xpFor(c.lvl) }; }
export function addXp(n: number, why: string) {
  const c = car(); c.xp += Math.round(n); (c as any).tot = ((c as any).tot || 0) + Math.round(n);
  const lvl0 = c.lvl;
  if (!G.instant && Math.round(n) > 0) bus.emit({ type: 'xp', n: Math.round(n), why } as any);
  while (c.xp >= xpFor(c.lvl)) {
    c.xp -= xpFor(c.lvl); c.lvl++;
    const bonus = c.lvl % 5 === 0 ? { contacts: 2, energy: 5 } : c.lvl % 2 === 0 ? { contacts: 1 } : {};
    const r = grant(bonus, `Career level ${c.lvl}`);
    log(`Career level ${c.lvl}!${r ? ` ${r}.` : ''}`, 'good'); toast(`Career level ${c.lvl}${r ? `: ${r}` : ''}`, 'trophy' as any);
  }
  if (c.lvl > lvl0 && !G.instant) bus.emit({ type: 'levelup', lvl: c.lvl } as any);
  if (why) (car().recent ||= []).unshift({ d: G.S.day, n: Math.round(n), why }), car().recent.length > 8 && (car().recent.length = 8);
}
/** XP for things you do: small, frequent, and a bit more for the things that move the company. */
const ACT_XP: Record<string, number> = { meet: 14, zoom: 8, rfi: 12, solution: 16, visit: 8, lunch: 10, research: 6, scan: 4, writeProp: 10, review: 12, qa: 8, network: 8, mixer: 10, industryDay: 12, conference: 14,
  teaming: 10, partner: 12, host: 14, interview: 6, workout: 6, clubWorkout: 6, course: 10, deliver: 8, compIntel: 8, teamUp: 10, keyPerson: 8, soleSource: 14, talk: 4 };
const CNT_KEY: Record<string, string> = { qgSharp: 'sharp', meet: 'meet', zoom: 'meet', visit: 'meet', lunch: 'meet', solution: 'meet', rfi: 'rfi', writeProp: 'write', review: 'review', network: 'network', mixer: 'network', industryDay: 'network', conference: 'conf',
  partner: 'partner', host: 'partner', teaming: 'partner', workout: 'gym', clubWorkout: 'gym', course: 'learn', talk: 'talk', interview: 'interview',
  research: 'intel', compIntel: 'intel', scan: 'scan', deliver: 'deliver', qa: 'qa', socialize: 'social', teamSocial: 'social', teamUp: 'team', keyPerson: 'team',
  linkedin: 'post', coffee: 'coffee', books: 'books', life: 'family', friendDinner: 'family', drinks: 'family', unwind: 'rest', nap: 'rest', stretch: 'rest', cook: 'cook', workshare: 'workshare' };
/** Second counters for actions that also feed a broader one above. */
const CNT_KEY2: Record<string, string> = { visit: 'visit', industryDay: 'iday', solution: 'solution', lunch: 'lunchc' };
export function careerAct(name: string) {
  const x = ACT_XP[name]; if (x) addXp(x, '');
  for (const k of [CNT_KEY[name], CNT_KEY2[name]]) if (k) { const c = car(); c.cnt[k] = (c.cnt[k] || 0) + 1; }
  checkChallenges();
}

// ---------- weekly challenges ----------
export interface Challenge { id: string; text: string; goal: number; xp: number; base: number; key: string; done?: boolean }
type Def = { id: string; key: string; text: (n: number) => string; n: () => number; xp: number; ok?: () => boolean };
const counter = (k: string) => () => (car().cnt[k] || 0);
const DEFS: Def[] = [
  { id: 'meet', key: 'c:meet', text: n => `Hold ${n} customer meetings or lunches`, n: () => 2 + G.rng.int(0, 2), xp: 90 },
  { id: 'write', key: 'c:write', text: n => `Write ${n} proposal pages`, n: () => 2 + G.rng.int(0, 2), xp: 80, ok: () => G.S.props.some(p => !p.submitted) || G.S.opps.some(o => o.stage === 'rfp') },
  { id: 'bid', key: 's:bids', text: n => `Submit ${n} proposal${n > 1 ? 's' : ''}`, n: () => G.S.employees.length >= 8 ? 2 : 1, xp: 120, ok: () => G.S.registered },
  { id: 'win', key: 's:wins', text: () => 'Win a contract', n: () => 1, xp: 200, ok: () => G.S.props.some(p => p.submitted) },
  { id: 'sharp', key: 'c:sharp', text: n => `Land ${n} Sharp or better quick-game runs`, n: () => 3 + G.rng.int(0, 2), xp: 70, ok: () => { const f = (globalThis as any).__qgSkipping; return !!f && !f(); } },
  { id: 'gym', key: 'c:gym', text: n => `Work out ${n} times`, n: () => 2 + G.rng.int(0, 1), xp: 60 },
  { id: 'network', key: 'c:network', text: n => n > 1 ? `Go to ${n} networking events` : 'Go to a networking event', n: () => 1 + G.rng.int(0, 1), xp: 70 },
  { id: 'partner', key: 'c:partner', text: n => n > 1 ? `Spend time with ${n} partner execs` : 'Spend time with a partner exec', n: () => 1 + G.rng.int(0, 1), xp: 80 },
  { id: 'rfi', key: 'c:rfi', text: () => 'Answer a sources sought', n: () => 1, xp: 70, ok: () => G.S.opps.some(o => o.stage === 'sources') },
  { id: 'hire', key: 's:hires', text: n => `Hire ${n} ${n > 1 ? 'people' : 'person'}`, n: () => G.S.employees.length >= 10 ? 3 : 1, xp: 90, ok: () => G.S.contracts.length > 0 },
  { id: 'review', key: 'c:review', text: () => 'Run a color team review', n: () => 1, xp: 70, ok: () => G.S.props.some(p => !p.submitted) },
  { id: 'talk', key: 'c:talk', text: n => `Check in with ${n} of your people`, n: () => 2 + G.rng.int(0, 2), xp: 50, ok: () => G.S.employees.length > 1 },
  { id: 'promo', key: 'x:promos', text: n => n > 1 ? `Promote ${n} people who have outgrown their roles` : 'Promote someone who has outgrown their role', n: () => Math.min(2, G.S.employees.filter((e: any) => e.ready != null && !e.cof && !promoBlock(e)).length), xp: 100, ok: () => G.S.employees.some((e: any) => e.ready != null && !e.cof && !promoBlock(e)) },
  { id: 'mentor', key: 'x:pairsMade', text: () => 'Pair a junior or intern with a mentor (Team, skill column)', n: () => 1, xp: 80, ok: () => G.S.employees.some((e: any) => ['intern', 'junior'].includes(e.level) && !e.mentor && mentorChoices(e, 1).length) },
  { id: 'intel', key: 'c:intel', text: n => `Research ${n} customer offices or competitors`, n: () => 2 + G.rng.int(0, 1), xp: 60 },
  { id: 'scan', key: 'c:scan', text: n => n > 1 ? `Scan SAM for new work ${n} times` : 'Scan SAM for new work', n: () => 1 + G.rng.int(0, 2), xp: 40, ok: () => G.S.registered },
  { id: 'deliver', key: 'c:deliver', text: n => `Put in ${n} hands-on days on your contracts`, n: () => 2 + G.rng.int(0, 1), xp: 70, ok: () => G.S.contracts.length > 0 && G.S.employees.length < 12 },
  { id: 'qa', key: 'c:qa', text: () => 'Send the contracting officer questions on an open RFP', n: () => 1, xp: 60, ok: () => G.S.opps.some(o => o.stage === 'rfp') },
  { id: 'interview', key: 'c:interview', text: n => `Interview ${n} candidates`, n: () => 2 + G.rng.int(0, 1), xp: 60, ok: () => G.S.reqs.some(r => r.applicants.length > 0) },
  { id: 'conf', key: 'c:conf', text: () => 'Attend an industry conference at the Mayflower Grand', n: () => 1, xp: 70, ok: () => G.S.day > 14 },
  { id: 'social', key: 'c:social', text: () => 'Spend some time with your team', n: () => 1, xp: 50, ok: () => G.S.employees.length > 2 },
  { id: 'team', key: 'c:team', text: () => 'Line up a teaming partner or key person for a bid', n: () => 1, xp: 70, ok: () => G.S.opps.some(o => o.stage === 'rfp') },
  { id: 'record', key: 'x:qgRecs', text: () => 'Set a new office record in a quick game', n: () => 1, xp: 80, ok: () => { const f = (globalThis as any).__qgSkipping; return !!f && !f(); } },
  { id: 'learn', key: 'c:learn', text: () => 'Take a course', n: () => 1, xp: 60 },
  { id: 'tool', key: 's:tools', text: () => ((G.S.stats as any).tools ? 'Install another software tool from Depot' : 'Install your first software tool from Depot'), n: () => 1, xp: 70, ok: () => APPS.some(a => !appOwned(a.id) && !appBlock(a) && appUsage(a.id).adoption >= 0.5 && appMonthly(a) * 12 + (a.price || 0) < ttm() * 0.01 + 1500) },
  { id: 'post', key: 'c:post', text: n => n > 1 ? `Post on LinkedIn ${n} times` : 'Post on LinkedIn', n: () => 1 + G.rng.int(0, 1), xp: 40 },
  { id: 'coffee', key: 'c:coffee', text: n => n > 1 ? `Network over coffee ${n} times` : 'Network over coffee', n: () => 1 + G.rng.int(0, 1), xp: 50 },
  { id: 'books', key: 'c:books', text: () => 'Sit down and do the books yourself', n: () => 1, xp: 50, ok: () => G.S.employees.length < 20 },
  { id: 'family', key: 'c:family', text: n => `Make time for family or friends ${n} times`, n: () => 1 + G.rng.int(0, 1), xp: 60 },
  { id: 'rest', key: 'c:rest', text: n => n > 1 ? `Take ${n} real breaks: unwind, nap or stretch` : 'Take a real break: unwind, nap or stretch', n: () => 1 + G.rng.int(0, 2), xp: 40 },
  { id: 'cook', key: 'c:cook', text: n => n > 1 ? `Cook dinner at home ${n} times` : 'Cook dinner at home', n: () => 1 + G.rng.int(0, 1), xp: 40 },
  { id: 'workshare', key: 'c:workshare', text: () => 'Negotiate workshare with a teaming partner', n: () => 1, xp: 70, ok: () => G.S.opps.some(o => o.stage === 'rfp') },
  { id: 'visit', key: 'c:visit', text: n => n > 1 ? `Visit ${n} buying offices in person` : 'Visit a buying office in person', n: () => 1 + G.rng.int(0, 1), xp: 70 },
  { id: 'iday', key: 'c:iday', text: () => 'Go to an industry day at the Federal Center', n: () => 1, xp: 60, ok: () => G.S.day > 7 },
  { id: 'solution', key: 'c:solution', text: () => 'Run a solution workshop for a pursuit', n: () => 1, xp: 70, ok: () => G.S.opps.some(o => o.tracked) },
  { id: 'lunchc', key: 'c:lunchc', text: () => 'Take a customer to lunch', n: () => 1, xp: 60 },
  { id: 'wins2', key: 's:wins', text: () => 'Win two contracts this week', n: () => 2, xp: 320, ok: () => G.S.props.filter(p => p.submitted).length >= 3 },
  { id: 'bids3', key: 's:bids', text: () => 'Submit three proposals this week', n: () => 3, xp: 220, ok: () => G.S.employees.length >= 25 },
  { id: 'hires5', key: 's:hires', text: () => 'Hire five people this week', n: () => 5, xp: 180, ok: () => G.S.employees.length >= 40 && G.S.reqs.length >= 3 },
  { id: 'cpars', key: 's:exceptional', text: () => 'Earn an Exceptional CPARS rating', n: () => 1, xp: 160, ok: () => G.S.contracts.length >= 3 },
];
function value(key: string) { const [t, k] = key.split(':'); return t === 's' ? ((G.S.stats as any)[k] || 0) : t === 'x' ? ((G.S as any)[k] || 0) : (car().cnt[k] || 0); }
export function challenges(): Challenge[] { return car().wk?.list || []; }
export function challengeProgress(c: Challenge) { return Math.min(c.goal, value(c.key) - c.base); }
export function weeklyChallenges() {
  const c = car();
  if (c.wk) { const all = c.wk.list.every((x: Challenge) => x.done); c.streak = all ? c.streak : 0; }
  const pool = DEFS.filter(d => !d.ok || d.ok()), pick: Def[] = [];
  while (pick.length < 3 && pool.length) pick.push(pool.splice(G.rng.int(0, pool.length - 1), 1)[0]);
  c.wk = { day: G.S.day, list: pick.map(d => { const n = d.n(); return { id: d.id, text: d.text(n), goal: n, xp: d.xp, base: value(d.key), key: d.key }; }), bonus: false };
}
export function checkChallenges() {
  const c = car(); if (!c.wk) return;
  for (const x of c.wk.list as Challenge[]) if (!x.done && challengeProgress(x) >= x.goal) {
    x.done = true; addXp(x.xp * (1 + Math.min(0.5, c.streak * 0.1)), x.text); log(`Weekly challenge done: ${x.text}. +${Math.round(x.xp * (1 + Math.min(0.5, c.streak * 0.1)))} XP.`, 'good'); toast(`Challenge done: ${x.text}`, 'trophy' as any);
  }
  if (!c.wk.bonus && c.wk.list.length && c.wk.list.every((x: Challenge) => x.done)) {
    c.wk.bonus = true; c.streak++; c.best = Math.max(c.best, c.streak);
    const r = grant({ contacts: 1, rep: c.streak >= 4 ? 2 : 1 }, 'Weekly sweep'); addXp(120 + 30 * c.streak, '');
    log(`Clean sweep: all three weekly challenges. Streak ${c.streak} week${c.streak > 1 ? 's' : ''}. ${r}.`, 'big'); toast(`Clean sweep! Streak ${c.streak}`, 'trophy' as any);
  }
}
export function careerStreak() { const c = car(); return { now: c.streak as number, best: c.best as number }; }

/** Daily: tiers, challenges that complete from stats (wins, bids, hires), and a first set of challenges for old saves. */
export function dailyCareer() {
  const c = car();
  if (!c.wk) weeklyChallenges();
  checkCareerTier(); checkChallenges();
}
/** Called from award(): a win gives XP by size. */
export function careerWin(value: number) { addXp(60 + Math.min(600, Math.sqrt(value / 1000) * 6), 'Contract win'); }

/** Monday: a short "your week" recap mail, so progress is easy to feel. */
export function weeklyRecap() {
  const S = G.S as any, c = car() as any, st = S.stats, f = S.achievements ? Object.keys(S.achievements).length : 0;
  const now = { tot: c.tot || 0, lvl: c.lvl, wins: st.wins, bids: st.bids, hires: st.hires, sharp: S.qgSharpN || 0, recs: S.qgRecs || 0, ach: f, lore: Object.keys(S.fun || {}).filter(k => k.startsWith('q:')).length, cash: Math.round(S.cash), rep: Math.round(S.rep), heads: S.employees.length };
  const w = S.wkSnap; S.wkSnap = now; if (!w || S.day < 8) return;
  const d = (k: string) => (now as any)[k] - (w[k] || 0), lines: string[] = [];
  if (d('tot') > 0) lines.push(`Career XP: +${d('tot')}${d('lvl') > 0 ? `, and you reached level ${now.lvl}` : ''}.`);
  if (d('bids') > 0) lines.push(`Bids submitted: ${d('bids')}.`);
  if (d('wins') > 0) lines.push(`Wins: ${d('wins')}. ${d('wins') > 1 ? 'A big week.' : 'Nice work.'}`);
  if (d('hires') > 0) lines.push(`New hires: ${d('hires')}.`);
  if (d('sharp') > 0) lines.push(`Sharp or better quick-game runs: ${d('sharp')}${S.qgStreak >= 2 ? `, and you are on a hot streak of ${S.qgStreak}` : ''}.`);
  if (d('recs') > 0) lines.push(`Office records broken: ${d('recs')}.`);
  if (d('ach') > 0) lines.push(`Achievements unlocked: ${d('ach')}.`);
  if (w.lore != null && d('lore') > 0) { const nx = Math.ceil((now.lore + 1) / 10) * 10; lines.push(`New office moments handled: ${d('lore')} (${now.lore} total). ${nx - now.lore} more for the next reputation bonus.`); }
  if (!lines.length) return;
  { // a target for next week: the weakest office record someone else holds
    const recs = Object.entries(S.qgRec || {}) as [string, any][], mine = recs.filter(([, r]) => r.who === 'You').length;
    const easy = recs.filter(([, r]) => r.who !== 'You').sort((a, b) => a[1].v - b[1].v)[0], nm = (globalThis as any).__qgName || ((g: string) => g);
    if (easy) lines.push(`You hold ${mine} office record${mine === 1 ? '' : 's'}. Easiest one to take next: ${nm(easy[0])}, held by ${easy[1].who} at ${Math.round(easy[1].v * 100)}%.`);
  }
  if (w.cash != null) { const dc = d('cash'), dr = Math.round(d('rep')), dh = d('heads'); lines.push(`Cash ${dc >= 0 ? 'up' : 'down'} ${money(Math.abs(dc))}${dr ? `, reputation ${dr > 0 ? '+' : ''}${dr}` : ''}${dh ? `, headcount ${dh > 0 ? '+' : ''}${dh} (now ${now.heads})` : ''}.`); }
  { const star = (S.employees as any[]).filter(e => !e.cof && (e.cpUp ?? -999) >= S.day - 7).sort((a, b) => b.skill - a.skill)[0]; if (star) lines.push(`Shout-out: ${star.name} leveled up to skill ${star.skill} this week.`); }
  sendMail({ t: 'note', f: 'x:GovOS|Weekly recap', s: `Your week: ${lines.length} things moved`, h: 7.5, b: lines.join('\n') + '\n\nNew weekly challenges are up in the Founder app.' });
}
