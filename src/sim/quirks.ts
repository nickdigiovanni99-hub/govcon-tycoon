// Office life happens to you: small, funny moments with a choice and a real (if modest) effect.
// About one a week on workdays. If you never answer (the headless harness, or you are away),
// the last option applies on its own the next day.
import { G, log, toast, money, isWeekend } from './ctx';
import { bus } from '../core/events';
import { post } from '../core/ledger';
import { titleOf } from './derived';
import { addRel } from './opps';
import { addPrel, profileOf } from './partners';
import { BUYERS, PRIMES } from '../config/content';
import type { Person } from '../core/state';

interface Ctx { e?: Person; e2?: Person; office?: string; co?: string }
interface Choice { label: string; note: string; go: (c: Ctx) => string }
interface QuirkDef { id: string; need?: 'emp' | 'two' | 'office' | 'partner' | 'staff'; title: (c: Ctx) => string; text: (c: Ctx) => string; choices: Choice[] }

const S_ = () => G.S as any;
const first = (p?: Person) => (p?.name || '').split(' ')[0];
const spend = (amt: number, m: string) => { const S = S_(); post(S, { d: S.day, a: 'personal', pl: -amt, cash: -amt, m }); };
const moraleAll = (d: number) => { for (const e of G.S.employees) e.morale = Math.max(0, Math.min(100, e.morale + d)); };
const moraleOf = (e: Person | undefined, d: number) => { if (e) e.morale = Math.max(0, Math.min(100, e.morale + d)); };
const rep = (d: number) => { G.S.rep = Math.max(0, Math.min(100, G.S.rep + d)); };
const officeName = (id?: string) => BUYERS.find(b => b.id === id)?.short || 'an agency';
const coin = (p: number) => G.rng.chance(p);

const QUIRKS: QuirkDef[] = [
  { id: 'replyall', need: 'emp', title: c => `${first(c.e)} replied all`,
    text: c => `${c.e!.name}, your ${titleOf(c.e!)}, replied all to a 4,000-person agency distribution list. The entire message was "lol". Three program managers have already replied all asking people to stop replying all.`,
    choices: [
      { label: 'Call the CO and apologize', note: 'An awkward 20 minutes. Customers respect owning it.', go: () => { rep(1); return 'The CO laughed. "You should see what our deputy sent last week." Reputation +1.'; } },
      { label: 'Blame the email server', note: 'Bold. Might work.', go: () => coin(0.5) ? 'Nobody questioned it. The email server has taken the fall for worse.' : (rep(-2), 'IT at the agency checked. The email server was fine. Reputation -2.') },
      { label: 'Frame it in the break room', note: 'Team morale up, dignity down.', go: c => { moraleAll(3); moraleOf(c.e, -4); return `The team loves it. ${first(c.e)} is mortified but will survive. Morale +3.`; } },
    ] },
  { id: 'covisit', need: 'office', title: () => 'A CO is in the lobby',
    text: c => `A contracting officer from ${officeName(c.office)} is in your lobby. They were "just in the neighborhood" and "not here officially." They are eyeing the coffee machine.`,
    choices: [
      { label: 'Give them the grand tour', note: 'Costs you an hour. Relationships are built on tours.', go: c => { addRel(c.office!, 6); S_().energy = Math.max(0, S_().energy - 8); return `They loved the whiteboard full of acronyms. Relationship with ${officeName(c.office)} +6.`; } },
      { label: 'Offer the good coffee', note: '$40 of single-origin beans well spent.', go: c => { spend(40, 'Coffee for a visiting CO'); addRel(c.office!, 3); return 'They said it was the best coffee they have had since the last continuing resolution. Relationship +3.'; } },
      { label: 'Hide in the supply closet', note: 'You are very busy. With toner.', go: c => { addRel(c.office!, -2); S_().energy = Math.min(S_().maxEnergy, S_().energy + 5); return 'They left a sticky note: "Stopped by!" The closet was surprisingly restful. Relationship -2, energy +5.'; } },
    ] },
  { id: 'shutdown', need: 'staff', title: () => 'Shutdown watch',
    text: () => 'Congress is six hours from a government shutdown. Half your staff are refreshing news sites, the other half are explaining to their families what a continuing resolution is.',
    choices: [
      { label: 'Write a furlough contingency plan', note: 'Calms people down. Costs you an evening.', go: () => { moraleAll(3); S_().energy = Math.max(0, S_().energy - 10); return 'They passed a CR at 11:58 PM, as is tradition. Your plan made everyone feel better. Morale +3.'; } },
      { label: 'Order pizza and watch C-SPAN', note: 'About $25 a head of democracy.', go: () => { const n = Math.min(G.S.employees.length, 60); spend(25 * n + 40, 'Shutdown watch party'); moraleAll(5); return 'A CR passed during the second pizza. It was the most exciting C-SPAN has ever been. Morale +5.'; } },
      { label: 'Tell everyone it will be fine', note: 'Statistically true.', go: () => coin(0.7) ? (moraleAll(1), 'It was fine. Morale +1.') : (moraleAll(-3), 'It was fine, technically, but only after a weekend of nobody knowing. Morale -3.') },
    ] },
  { id: 'fridge', need: 'staff', title: () => 'Something is alive in the fridge',
    text: () => 'Something in the office fridge has achieved sentience. Nobody will admit ownership. A label on it says "DO NOT EAT - K." There is no K on staff.',
    choices: [
      { label: 'Throw everything out', note: 'Scorched earth. Someone loses their lunch.', go: () => { moraleAll(1); return 'The fridge is clean. One person mourns their yogurt. Morale +1 overall.'; } },
      { label: 'Assign it a CAGE code', note: 'It is a vendor now.', go: () => { moraleAll(3); return 'It is registered in SAM and has better past performance than some of your competitors. Morale +3.'; } },
      { label: 'Call the cleaning service', note: '$150, and someone else deals with it.', go: () => { spend(150, 'Deep clean of the office fridge'); moraleAll(2); return 'The cleaners wore masks. Morale +2.'; } },
    ] },
  { id: 'phish', need: 'emp', title: c => `${first(c.e)} clicked the phishing test`,
    text: c => `${c.e!.name} clicked the quarterly phishing test, entered their password, and then forwarded it to 30 colleagues with "is this legit?" Your security officer is breathing into a paper bag.`,
    choices: [
      { label: 'Mandatory retraining', note: 'Two hours of slides. Effective, joyless.', go: c => { moraleOf(c.e, -3); return `${first(c.e)} now hovers over every link for a full minute. Their morale -3.`; } },
      { label: 'Award the Golden Hook trophy', note: 'A spray-painted fishing lure, passed on each quarter.', go: c => { moraleAll(2); moraleOf(c.e, 2); return `${first(c.e)} accepts the trophy with grace. Nobody will click a link again. Morale +2.`; } },
      { label: 'Pretend you did not see it', note: 'Your CMMC assessor would like a word.', go: () => coin(0.75) ? 'Nothing came of it this time.' : (rep(-2), 'It came up in a customer security review. Reputation -2.') },
    ] },
  { id: 'deck', need: 'partner', title: c => `${c.co} sent a teaming deck`,
    text: c => `${profileOf(c.co!)?.exec || 'An executive'} at ${c.co} sent you a 96-slide teaming deck for review by end of day. Slide 71 is just their logo, larger.`,
    choices: [
      { label: 'Read all 96 slides', note: 'Two hours you will not get back.', go: c => { addPrel(c.co!, 5); S_().energy = Math.max(0, S_().energy - 12); return `You found a typo on slide 44 and they were thrilled. Relationship with ${c.co} +5.`; } },
      { label: 'Skim it and send a thumbs up', note: 'The universal sign of partnership.', go: c => { addPrel(c.co!, 1); return 'They replied with a thumbs up to your thumbs up. Relationship +1.'; } },
      { label: 'Reply "per my last email"', note: 'Satisfying. Possibly career-limiting.', go: c => { addPrel(c.co!, -3); return `They noticed. Relationship with ${c.co} -3. It felt great, though.`; } },
    ] },
  { id: 'cake', need: 'emp', title: c => `It is ${first(c.e)}'s birthday`,
    text: c => `It is ${c.e!.name}'s birthday and nobody got a cake. They have walked past the break room four times, casually.`,
    choices: [
      { label: 'Buy a sheet cake', note: '$60. Grocery store, extra frosting.', go: c => { spend(60, 'Birthday cake'); moraleOf(c.e, 8); moraleAll(1); return `${first(c.e)} pretended to be surprised. Everyone got a corner piece. Their morale +8.`; } },
      { label: 'Lead the team in song', note: 'Free, loud, off-key.', go: c => { moraleOf(c.e, 4); return 'It was not good singing. It was good, though. Their morale +4.'; } },
      { label: 'Next week, promise', note: 'You will forget.', go: c => { moraleOf(c.e, -5); return `You forgot. ${first(c.e)} noticed. Their morale -5.`; } },
    ] },
  { id: 'swag', need: 'staff', title: () => 'The stress balls are here',
    text: c => `Five thousand stress balls with your logo just arrived for the next industry day. Your company name is spelled "${misspell(G.S.player.company)}."`,
    choices: [
      { label: 'Hand them out anyway', note: 'Collector\'s items, really.', go: () => { rep(-1); moraleAll(2); return 'People loved them, mostly ironically. Reputation -1, morale +2.'; } },
      { label: 'Reorder them', note: '$1,800 for a second batch, spelled right.', go: () => { spend(1800, 'Reprinted industry day swag'); return 'The new batch is perfect. The old ones live in a closet, waiting.'; } },
      { label: 'Sell them as a limited edition', note: 'Marketing genius or crime?', go: () => { const S = S_(); post(S, { d: S.day, a: 'fees', pl: 320, cash: 320, m: 'Limited-edition misprint stress balls' }); return `You sold 64 of them online for ${money(320)}. One buyer was a competitor.`; } },
    ] },
  { id: 'linkedin', need: undefined, title: () => 'Your post went viral',
    text: () => 'Your LinkedIn post "Humbled and honored to announce..." went viral. Among 14 contracting officers. Three of them commented "Congrats!" and one commented "Who is this?"',
    choices: [
      { label: 'Post another one right away', note: 'Ride the wave.', go: () => coin(0.5) ? (rep(2), 'The sequel did even better. Reputation +2.') : (rep(-1), 'The sequel was too much. Someone screenshotted it for a group chat. Reputation -1.') },
      { label: 'Quit while you are ahead', note: 'Mysterious. Strategic.', go: () => { rep(1); return 'Your silence was interpreted as confidence. Reputation +1.'; } },
    ] },
  { id: 'feuddesk', need: 'two', title: c => `${first(c.e)} vs. ${first(c.e2)}: the thermostat`,
    text: c => `${c.e!.name} keeps setting the thermostat to 68. ${c.e2!.name} keeps setting it to 74. There are now passive-aggressive sticky notes. One of them cites a FAR clause.`,
    choices: [
      { label: 'Split the difference at 71', note: 'Nobody is happy, which is fair.', go: c => { moraleOf(c.e, -1); moraleOf(c.e2, -1); return 'Both are equally unhappy. Peace, of a kind.'; } },
      { label: 'Buy a space heater for one desk', note: '$45 diplomacy.', go: c => { spend(45, 'Space heater'); moraleOf(c.e, 2); moraleOf(c.e2, 3); return 'Treaty signed. The thermostat stays at 68 and the space heater hums. Both happier.'; } },
      { label: 'Install a thermostat lock', note: 'You control the climate now.', go: () => { moraleAll(-1); return 'Your power is absolute. Everyone is slightly annoyed. Morale -1.'; } },
    ] },
];
function misspell(name: string) { const w = name.split(''); const i = Math.max(1, Math.min(w.length - 2, Math.floor(w.length / 2))); [w[i], w[i + 1]] = [w[i + 1], w[i]]; return w.join(''); }

export interface Quirk { id: string; day: number; ctx: { e?: string; e2?: string; office?: string; co?: string } }
export const pendingQuirk = (): Quirk | null => S_().quirk || null;
function ctxOf(q: Quirk): Ctx { const E = G.S.employees; return { e: E.find(x => x.id === q.ctx.e), e2: E.find(x => x.id === q.ctx.e2), office: q.ctx.office, co: q.ctx.co }; }
export function quirkView() {
  const q = pendingQuirk(); if (!q) return null; const d = QUIRKS.find(x => x.id === q.id); if (!d) return null; const c = ctxOf(q);
  if ((d.need === 'emp' && !c.e) || (d.need === 'two' && (!c.e || !c.e2))) { S_().quirk = null; return null; }
  return { title: d.title(c), text: d.text(c), look: c.e?.look, role: c.e ? titleOf(c.e) : c.co || '', choices: d.choices.map(x => ({ label: x.label, note: x.note })) };
}
export function answerQuirk(i: number) {
  const q = pendingQuirk(); if (!q) return ''; const d = QUIRKS.find(x => x.id === q.id); S_().quirk = null; if (!d) return '';
  const ch = d.choices[Math.max(0, Math.min(d.choices.length - 1, i))], r = ch.go(ctxOf(q));
  log(`${d.title(ctxOf(q))}: ${r}`); if (i === 99) toast(`${d.title(ctxOf(q))}: sorted itself out`); bus.emit({ type: 'changed' }); return r;
}
/** Daily: maybe start a new moment; let an unanswered one play out with its last option. */
export function dailyQuirks() {
  const S = S_(), rng = G.rng;
  const q = pendingQuirk(); if (q && S.day > q.day) answerQuirk(99);
  if (pendingQuirk() || isWeekend(S.day) || S.day < 10 || S.day - (S.quirkLast || -99) < 5 || !rng.chance(0.2)) return;
  const E = G.S.employees, warm = BUYERS.filter(b => (S.relations[b.id] || 0) >= 5), parts = PRIMES.filter(p => (S.partners?.[p]?.rel || 0) >= 5);
  const recent: string[] = S.quirkSeen || [];
  const ok = QUIRKS.filter(d => !recent.includes(d.id) && (!d.need || (d.need === 'emp' && E.length >= 1) || (d.need === 'staff' && E.length >= 3) || (d.need === 'two' && E.length >= 4) || (d.need === 'office' && warm.length) || (d.need === 'partner' && parts.length)));
  if (!ok.length) return;
  const d = rng.pick(ok), ctx: Quirk['ctx'] = {};
  if (d.need === 'emp' || d.need === 'two') { const a = rng.pick(E); ctx.e = a.id; if (d.need === 'two') ctx.e2 = rng.pick(E.filter(x => x !== a)).id; }
  if (d.need === 'office') ctx.office = rng.pick(warm).id;
  if (d.need === 'partner') ctx.co = rng.pick(parts);
  S.quirk = { id: d.id, day: S.day, ctx }; S.quirkLast = S.day;
  S.quirkSeen = [d.id, ...recent].slice(0, 6);
  bus.emit({ type: 'quirk' });
}
