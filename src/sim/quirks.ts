// Office life happens to you: small, funny moments with a choice and a real (if modest) effect.
// About one a week on workdays. If you never answer (the headless harness, or you are away),
// the last option applies on its own the next day.
import { G, log, toast, money, isWeekend, gameDate } from './ctx';
import { bus } from '../core/events';
import { post } from '../core/ledger';
import { titleOf, staffChanged } from './derived';
import { addRel } from './opps';
import { addPrel, profileOf } from './partners';
import { BUYERS, PRIMES } from '../config/content';
import { rivals } from './rivals';
import { markFun } from './achievements';
/** Everyone in the office gathers by the coffee bar for a bit: at 3 PM, or right away if it is later. */
function officeParty(e: any) { const S = G.S as any, from = Math.max(S.hour, 15); if (from < 19) S.party = { day: S.day, eid: e && e.id, from, until: from + 0.75 }; }
import { away } from './travel';
import type { Person } from '../core/state';
import { myLife, lifeBump, lifeMeet, lifeFind, startLeave, type LifeRel } from './life';
import { payPersonal } from './money';

interface Ctx { e?: Person; e2?: Person; office?: string; co?: string; c?: any; p?: any; rival?: string }
interface Choice { label: string; note: string; go: (c: Ctx) => string }
interface QuirkDef { when?: () => boolean; id: string; need?: 'emp' | 'two' | 'office' | 'partner' | 'staff' | 'contract' | 'win' | 'big' | 'prop' | 'rival' | 'away' | 'home'; title: (c: Ctx) => string; text: (c: Ctx) => string; choices: Choice[] }

const S_ = () => G.S as any;
const first = (p?: Person) => (p?.name || '').split(' ')[0];
const spend = (amt: number, m: string) => { const S = S_(); post(S, { d: S.day, a: 'personal', pl: -amt, cash: -amt, m }); };
const moraleAll = (d: number) => { for (const e of G.S.employees) e.morale = Math.max(0, Math.min(100, e.morale + d)); };
const moraleOf = (e: Person | undefined, d: number) => { if (e) e.morale = Math.max(0, Math.min(100, e.morale + d)); };
const rep = (d: number) => { G.S.rep = Math.max(0, Math.min(100, G.S.rep + d)); };
const officeName = (id?: string) => BUYERS.find(b => b.id === id)?.short || 'an agency';
const coin = (p: number) => G.rng.chance(p);
const inMonth = (m: number) => () => gameDate(G.S.day).getMonth() === m;
const coSpend = (amt: number, m: string) => { const S = S_(); post(S, { d: S.day, a: 'fees', pl: -amt, cash: -amt, m }); };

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
  { id: 'coretire', need: 'office', title: c => `A contracting officer at ${officeName(c.office)} is retiring`,
    text: c => `A long-time contracting officer at ${officeName(c.office)} is retiring after 31 years. There is a sheet cake in the break room and a card going around. Several contractors are already circling.`,
    choices: [
      { label: 'Sign the card, keep it simple', note: 'Classy and appropriate.', go: c => { addRel(c.office!, 3); return `Their deputy, who is taking over the portfolio, noticed your note. Relationship with ${officeName(c.office)} +3.`; } },
      { label: 'Send a giant fruit basket', note: '$150. Gifts to federal staff have limits.', go: c => { spend(150, 'Fruit basket'); return coin(0.5) ? (addRel(c.office!, -2), 'Ethics politely returned the basket with a copy of the gift rules. Relationship -2.') : (addRel(c.office!, 1), 'It went to the whole office, which made it fine. Relationship +1.'); } },
    ] },
  { id: 'partnerlunchmix', need: 'partner', title: c => `${c.co} double-booked you`,
    text: c => `You showed up for lunch with ${profileOf(c.co!)?.exec || 'an executive'} at ${c.co}. So did a competitor. The host booked you both and is pretending this was the plan.`,
    choices: [
      { label: 'Make it a three-way lunch', note: 'Awkward. Possibly useful.', go: c => coin(0.6) ? (addPrel(c.co!, 4), 'The competitor talked too much. You listened. The host picked up the check and called you after. Relationship +4.') : (addPrel(c.co!, 1), 'Nobody said anything real. The tacos were good. Relationship +1.') },
      { label: 'Gracefully reschedule', note: 'Leave on a high note.', go: c => { addPrel(c.co!, 2); return `They apologized twice and rebooked you for a one-on-one next week. Relationship with ${c.co} +2.`; } },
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
      { label: 'Buy a sheet cake', note: '$60. Grocery store, extra frosting.', go: c => { spend(60, 'Birthday cake'); moraleOf(c.e, 8); moraleAll(1); officeParty(c.e); return `${first(c.e)} pretended to be surprised. Everyone got a corner piece. Their morale +8.`; } },
      { label: 'Lead the team in song', note: 'Free, loud, off-key.', go: c => { moraleOf(c.e, 4); officeParty(c.e); return 'It was not good singing. It was good, though. Their morale +4.'; } },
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
const MORE: QuirkDef[] = [
  { id: 'thermostat', need: 'staff', title: () => 'The thermostat war',
    text: () => 'One side of the office says it is a meat locker. The other side says it is a sauna. Someone has taped a handwritten "DO NOT TOUCH" sign over the thermostat, and someone else has taped a sign over that sign.',
    choices: [
      { label: 'Set it to 72 and lock it', note: '$90 for a locking cover. Nobody is happy, so it is fair.', go: () => { spend(90, 'Thermostat lock box'); return 'Peace, of a kind. Both sides now bring sweaters and fans as a form of protest.'; } },
      { label: 'Buy space heaters and desk fans', note: '$240. Everyone gets their own climate.', go: () => { spend(240, 'Space heaters and desk fans'); moraleAll(3); return 'Microclimates for all. The breaker tripped once. Morale +3.'; } },
      { label: 'Stay out of it', note: 'Not your war.', go: () => { moraleAll(-1); return 'The sign war escalated to laminated signs. Morale -1.'; } },
    ] },
  { id: 'kudos', need: 'emp', title: c => `A customer emailed about ${first(c.e)}`,
    text: c => `A government customer sent an unprompted email praising ${c.e!.name} for fixing a problem at 6 PM on a Friday. It uses the phrase "above and beyond" twice.`,
    choices: [
      { label: 'Share it with the whole company', note: 'Public praise.', go: c => { moraleOf(c.e, 6); moraleAll(1); return `${first(c.e)} turned bright red and has reread the email nine times. Their morale +6, everyone else +1.`; } },
      { label: 'Spot bonus', note: '$500 straight to them.', go: c => { spend(500, `Spot bonus: ${c.e!.name}`); moraleOf(c.e, 10); return `${first(c.e)} bought the team donuts with part of it. Their morale +10.`; } },
      { label: 'Add it to past performance', note: 'Quietly useful for the next bid.', go: () => { rep(1); return 'The quote went straight into your past performance library. Reputation +1.'; } },
    ] },
  { id: 'printer', need: 'staff', title: () => 'The printer has become self-aware',
    text: () => 'The office printer jams on every proposal page with a table on it. It prints everything else fine. Proposal deadlines are approaching, and the team has started speaking to it softly.',
    choices: [
      { label: 'Buy a new printer', note: '$650. Problem gone.', go: () => { spend(650, 'New office printer'); moraleAll(2); return 'The new printer works. The old one sits in the hallway like a warning. Morale +2.'; } },
      { label: 'Go paperless', note: 'Submissions are electronic anyway.', go: () => coin(0.6) ? (moraleAll(1), 'Nobody missed the printer. Morale +1.') : (moraleAll(-2), 'Two reviewers insist on red-lining paper. They are printing at the library now. Morale -2.') },
    ] },
  { id: 'firedrill', need: 'staff', title: () => 'Fire drill during a proposal push',
    text: () => 'The building runs a surprise fire drill at 2 PM. The proposal team is four hours from a submission and the volume lead is holding a laptop over their head like a trophy.',
    choices: [
      { label: 'Everyone out, no laptops', note: 'Rules are rules. Lose half an hour.', go: () => { rep(1); return 'The fire marshal thanked you by name. The team wrote the exec summary on a napkin in the parking lot. It was better. Reputation +1.'; } },
      { label: 'Huddle in the parking lot', note: 'Turn it into a standup.', go: () => coin(0.65) ? (moraleAll(2), 'Twelve minutes in the sun fixed two disagreements nobody could fix inside. Morale +2.') : (moraleAll(-1), 'It was cold and windy. The standup lasted ninety seconds. Morale -1.') },
    ] },
  { id: 'potluck', need: 'staff', title: () => 'Someone proposed a potluck',
    text: () => 'A sign-up sheet for a Friday potluck has appeared on the fridge. Six people signed up for chips. One person wrote "my famous dish" and nothing else.',
    choices: [
      { label: 'Cater it on the company', note: '$400. Everybody eats well.', go: () => { coSpend(400, 'Office lunch'); moraleAll(2); return 'The catering was excellent. The "famous dish" turned out to be meatballs and outshone it anyway. Morale +2.'; } },
      { label: 'Let the potluck happen', note: 'Free, and an adventure.', go: () => coin(0.55) ? (moraleAll(2), 'Against all odds, a real meal emerged. People are still talking about the meatballs. Morale +2.') : (moraleAll(0), 'Lunch was mostly chips. Everyone agreed it was "fun" in a careful voice.') },
    ] },
  { id: 'juryduty', need: 'emp', title: c => `${first(c.e)} got a jury summons`,
    text: c => `${c.e!.name} was summoned for jury duty next week, right in the middle of a deliverable. They are asking whether the company pays them while they serve.`,
    choices: [
      { label: 'Full pay while they serve', note: 'Civic duty. They stay on payroll as usual.', go: c => { moraleOf(c.e, 6); moraleAll(1); return `${first(c.e)} served on a two-day trial and came back with stories. The team noticed you paid them. Morale +1 across the office.`; } },
      { label: 'Ask them to request a deferral', note: 'Courts often grant one.', go: c => coin(0.6) ? (moraleOf(c.e, -1), 'The deferral went through. They will serve in the spring instead.') : (moraleOf(c.e, -5), `The judge said no. ${first(c.e)} is serving anyway and feels you were not on their side.`) },
    ] },
  { id: 'bikecommute', need: 'emp', title: c => `${first(c.e)} started biking to work`,
    text: c => `${c.e!.name} now bikes in every day and parks the bike in the conference room. It is a very nice bike. It is also leaning on the whiteboard.`,
    choices: [
      { label: 'Install a bike rack', note: '$300. Others might start too.', go: c => { coSpend(300, 'Office bike rack'); moraleOf(c.e, 3); moraleAll(1); return 'Three more people started biking in. The conference room whiteboard is free again. Morale +1.'; } },
      { label: 'Ask them to use the garage', note: 'Free.', go: c => { moraleOf(c.e, -1); return `${first(c.e)} moved the bike to the garage and sighed audibly. Twice.`; } },
    ] },
  { id: 'coffeespill', need: 'emp', title: c => `${first(c.e)} spilled coffee on a laptop`,
    text: c => `${c.e!.name} knocked a full latte into their laptop keyboard ten minutes before a customer call. The laptop is making a noise laptops should not make.`,
    choices: [
      { label: 'Overnight a new laptop', note: '$1,400. Back in business tomorrow.', go: c => { coSpend(1400, 'Replacement laptop'); moraleOf(c.e, 3); return `${first(c.e)} took the call from a conference room PC and the new laptop arrived the next morning. They have switched to lidded mugs. Morale +3.`; } },
      { label: 'Bag of rice', note: 'Free. Folk wisdom.', go: c => coin(0.35) ? (moraleOf(c.e, 2), 'Against every expert opinion, the rice worked. It now lives on their desk as a trophy.') : (coSpend(1400, 'Replacement laptop'), moraleOf(c.e, -2), 'The rice did not work. You bought the laptop anyway, two days later.') },
    ] },
  { id: 'viralpost', need: 'emp', title: c => `${first(c.e)} went viral on LinkedIn`,
    text: c => `${c.e!.name} posted a thread about what they learned writing their first federal proposal. It has 40,000 views. Recruiters are commenting. So is a contracting officer.`,
    choices: [
      { label: 'Reshare it from the company page', note: 'Ride the wave.', go: c => { rep(1); moraleOf(c.e, 4); return `The company page picked up 300 followers and two resumes. ${first(c.e)} is insufferable about it, in a nice way. Reputation +1.`; } },
      { label: 'Remind them about the social media policy', note: 'Was anything sensitive in it?', go: c => { moraleOf(c.e, -3); return `Nothing in it was sensitive. ${first(c.e)} deleted the post anyway and feels a bit deflated.`; } },
    ] },
  { id: 'standingdesk', need: 'emp', title: c => `${first(c.e)} wants a standing desk`,
    text: c => `${c.e!.name} has started working standing up with the laptop on a stack of old proposal binders. It is structurally questionable. They sent you three product links.`,
    choices: [
      { label: 'Buy the nice one', note: '$650. Motorized, with presets.', go: c => { coSpend(650, 'Standing desk'); moraleOf(c.e, 4); return `${first(c.e)} has saved four height presets and demonstrates all of them to anyone who walks by.`; } },
      { label: 'Let the binders stand', note: 'Free. Past performance has never been so useful.', go: c => coin(0.5) ? (moraleOf(c.e, 1), 'The binder desk holds. People start calling it the Past Performance Tower.') : (moraleOf(c.e, -2), 'The binder desk collapsed during a Teams call. Everyone heard it.') },
    ] },
  { id: 'lostbadge', need: 'emp', title: c => `${first(c.e)} lost their building badge`,
    text: c => `${c.e!.name} lost their badge somewhere between the Metro and the coffee shop. Security will reissue it, but it takes a form, a photo and a lecture.`,
    choices: [
      { label: 'Walk them down to security', note: 'Ten minutes of your morning.', go: c => { moraleOf(c.e, 3); return `The security guard went easy on the lecture because you were there. ${first(c.e)} has a new badge and a much worse photo.`; } },
      { label: 'Let them sort it out', note: 'They are an adult.', go: c => coin(0.6) ? (moraleOf(c.e, -1), `${first(c.e)} sat through the full lecture. It covered tailgating, lanyards and the year 2009.`) : (moraleOf(c.e, 2), 'The badge turned up in the coffee shop tip jar. The barista kept the dollar.') },
    ] },
  { id: 'clearancewait', need: 'emp', title: c => `${first(c.e)} is still waiting on a clearance`,
    text: c => `${c.e!.name} has been waiting on an investigation update for months. They keep refreshing the portal. Today they asked if you know anyone who can "speed it up."`,
    choices: [
      { label: 'Give them a stretch project meanwhile', note: 'Keeps them growing while they wait.', go: c => { moraleOf(c.e, 4); return `${first(c.e)} took on an internal tool project and stopped refreshing the portal. Mostly.`; } },
      { label: 'Explain that nobody can speed it up', note: 'True, and a little deflating.', go: c => { moraleOf(c.e, -1); return 'They nodded slowly. The portal now has a bookmark in their browser bar.'; } },
    ] },
  { id: 'arcade', need: 'emp', title: c => `${first(c.e)} set a new office high score`,
    text: c => `${c.e!.name} has been "testing" the timesheet system for an hour. It turns out they were going for a high score on the red pen game you all play during color reviews. They just beat your record by two points and printed the leaderboard.`,
    choices: [
      { label: 'Defend your record', note: 'Play Red pen now and beat their score.', go: c => { const S = G.S as any, recs = (S.qgRec ||= {}), old = recs.redpen, v = Math.min(1.2, Math.max(old ? old.v : 0.8, 0.8) + 0.02); recs.redpen = { who: first(c.e), v, day: S.day }; moraleOf(c.e, 2); (globalThis as any).__playPractice?.('redpen', `Take back your record from ${first(c.e)} (${Math.round(v * 100)}%)`); return `${first(c.e)} posted ${Math.round(v * 100)}% on Red pen. Beat it to take your record back.`; } },
      { label: 'Start an office league', note: 'Leaderboard on the whiteboard. Productivity may wobble.', go: () => { moraleAll(3); return 'The league has a trophy, a commissioner and a rules committee already. Morale +3.'; } },
      { label: 'Ask them to fill in their timesheet', note: 'The boring, correct answer.', go: c => { moraleOf(c.e, -2); return 'Timesheets are in. The high score will have to wait. Their morale -2.'; } },
    ] },
  { id: 'replystorm', need: 'staff', title: () => 'Reply-all storm',
    text: () => 'Someone sent the holiday potluck sign-up to the whole company and three partner distribution lists. Forty-one people have now replied "please remove me from this list" to everyone.',
    choices: [
      { label: 'Send one firm email', note: 'To everyone. The irony is not lost on you.', go: () => coin(0.6) ? 'Silence fell. It was beautiful.' : (moraleAll(-1), 'Six people replied-all to thank you for the email. Morale -1.') },
      { label: 'Sign up for the potluck', note: 'If you cannot beat them, bring a casserole.', go: () => { moraleAll(2); return 'Your casserole was a hit. Two partners asked for the recipe. Morale +2.'; } },
      { label: 'Have IT lock the list', note: '$200 of IT time.', go: () => { spend(200, 'IT: lock distribution list'); return 'The list is locked. Someone has already started a new one.'; } },
    ] },
  { id: 'badgephoto', need: 'emp', title: c => `${first(c.e)} hates their badge photo`,
    text: c => `${c.e!.name}'s new building badge photo was taken mid-sneeze. They have to show it to the guard every morning for the next three years.`,
    choices: [
      { label: 'Pay for a retake', note: '$35 and a trip back to security.', go: c => { spend(35, 'Badge photo retake'); moraleOf(c.e, 4); return `${first(c.e)} now looks like a movie star at the turnstile. Their morale +4.`; } },
      { label: 'Tell them it builds character', note: 'Free.', go: c => coin(0.5) ? 'They laughed. The guard has started saying "bless you" every morning.' : (moraleOf(c.e, -3), 'They did not laugh. Their morale -3.') },
    ] },
  { id: 'standupchair', need: 'staff', title: () => 'The standing meeting',
    text: () => 'Your morning standup has quietly turned into a 45-minute sitting meeting. Someone brought a beanbag.',
    choices: [
      { label: 'Remove the chairs', note: 'Standups are for standing.', go: () => { moraleAll(-1); return 'The meeting is now eleven minutes long. People are grumbling, but it is eleven minutes. Morale -1.'; } },
      { label: 'Embrace it, add donuts', note: '$40 a week in donuts.', go: () => { spend(40, 'Standup donuts'); moraleAll(3); return 'The standup is now the best-attended meeting in the company. Morale +3.'; } },
      { label: 'Do nothing', note: 'It is fine. Probably.', go: () => 'The beanbag now has a name. It is Gerald.' },
    ] },
  { id: 'protest', need: 'win', title: c => `Protest filed on ${c.c.title}`,
    text: c => `A losing bidder filed a GAO protest on ${c.c.title}. Their filing is 40 pages long. Twelve of those pages are about your font choice.`,
    choices: [
      { label: 'Hire outside counsel', note: '$18,000. They bill in six-minute increments, and they use all six.', go: () => { spend(18000, 'Outside counsel: GAO protest'); rep(1); return 'GAO dismissed the protest in 41 days. Your font was found to be "reasonable." Reputation +1.'; } },
      { label: 'Let the agency defend it', note: 'Free. The agency lawyers are very busy.', go: c => coin(0.75) ? 'GAO denied the protest. The agency lawyer sent you a single thumbs-up emoji.' : ((c.c.office && addRel(c.c.office, -3)), rep(-1), 'The agency took corrective action and re-evaluated. You kept the work, barely. Relationship -3, reputation -1.') },
      { label: 'Send the protester a fruit basket', note: 'Psychological warfare.', go: () => coin(0.5) ? (rep(1), 'They withdrew the protest and asked to team on the next one. Reputation +1.') : 'They ate the fruit and kept the protest going. GAO denied it anyway.' },
    ] },
  { id: 'igaudit', need: 'big', title: () => 'The Inspector General would like a word',
    text: () => 'The Office of Inspector General wants three years of timesheets, travel receipts and "any documents relating to the pizza" by Friday.',
    choices: [
      { label: 'All hands on deck', note: 'Everyone pitches in. It will not be fun.', go: () => { moraleAll(-2); rep(2); S_().energy = Math.max(0, S_().energy - 20); return 'Every receipt found, including the pizza. The IG called your records "unusually boring," which is the highest praise. Reputation +2.'; } },
      { label: 'Let finance handle it', note: 'That is what they are for.', go: () => G.S.employees.some(e => e.fn === 'fin') ? (rep(1), 'Finance had it in a binder before you asked. Reputation +1.') : (spend(6500, 'Questioned costs: IG audit'), 'You do not have a finance team. Some costs were questioned. $6,500 repaid.') },
      { label: 'Hope for the best', note: 'A classic strategy.', go: () => coin(0.65) ? 'The audit found nothing. You will never know how close it was.' : (spend(9000, 'Questioned costs: IG audit'), rep(-3), 'The pizza was not allowable. Neither were a few other things. $9,000 repaid, reputation -3.') },
    ] },
  { id: 'badge', need: 'emp', title: c => `${first(c.e)} is stuck at the badge office`,
    text: c => `${c.e!.name} has been in line at the badge office for six hours. They have made friends. They have seen things. The sign says "Back in 15 minutes" and has said so since lunch.`,
    choices: [
      { label: 'Send snacks', note: '$20 of trail mix and moral support.', go: c => { spend(20, 'Snacks for the badge line'); moraleOf(c.e, 4); return `${first(c.e)} shared the trail mix and is now beloved by the whole line. Their morale +4.`; } },
      { label: 'Escalate to your security officer', note: 'They know a guy.', go: c => G.S.employees.some(e => e.fn === 'fso') ? (moraleOf(c.e, 2), 'Your security officer made one call. Badge issued in eleven minutes.') : (moraleOf(c.e, -2), 'You do not have a security officer. The sign still says 15 minutes.') },
      { label: 'Tell them to watch training videos while they wait', note: 'Efficient. Heartless.', go: c => { moraleOf(c.e, -3); return `${first(c.e)} finished all twelve annual trainings in the line. Their morale -3, compliance 100%.`; } },
    ] },
  { id: 'hackathon', need: 'staff', title: () => 'The engineers want a hackathon',
    text: () => 'Your engineers want to run a weekend hackathon. The pitch deck promises "AI-powered synergy for the warfighter" and unlimited energy drinks.',
    choices: [
      { label: 'Fund it', note: '$2,500 for pizza, prizes and a questionable amount of caffeine.', go: () => { spend(2500, 'Hackathon'); moraleAll(4); S_().library = Math.min(20, (S_().library || 0) + 2); return 'The winning team built a demo you can put in proposals. Morale +4, proposal library +2.'; } },
      { label: 'Make it mandatory', note: 'Fun, by order.', go: () => { moraleAll(-4); return 'Mandatory fun was had. Nobody had fun. Morale -4.'; } },
      { label: 'Not this quarter', note: 'Maybe next quarter. (It will not be next quarter.)', go: () => { moraleAll(-1); return 'The engineers held it anyway, on Discord. Morale -1.'; } },
    ] },
  { id: 'corvisit', need: 'contract', title: c => `Surprise site visit on ${c.c.title}`,
    text: c => `The contracting officer's representative on ${c.c.title} is "in the neighborhood" and would love to stop by in twenty minutes. The conference room currently contains a bike, three monitors in boxes and a very large inflatable flamingo.`,
    choices: [
      { label: 'Speed clean', note: 'Everyone drops what they are doing for 20 minutes.', go: c => { moraleAll(-1); (c.c.office && addRel(c.c.office, 3)); return 'The room was spotless. The flamingo is in the supply closet, watching. Relationship +3, morale -1.'; } },
      { label: 'Lean into it', note: 'The flamingo stays. It is culture.', go: c => coin(0.5) ? ((c.c.office && addRel(c.c.office, 4)), moraleAll(2), 'The COR took a selfie with the flamingo. Relationship +4, morale +2.') : ((c.c.office && addRel(c.c.office, -3)), 'The COR wrote "workspace concerns" in the visit report. Relationship -3.') },
      { label: 'Meet them at the coffee shop', note: '$18 in lattes.', go: c => { spend(18, 'Coffee with the COR'); (c.c.office && addRel(c.c.office, 2)); return 'A good talk over coffee. They never saw the flamingo. Relationship +2.'; } },
    ] },
  { id: 'shutdownrumor', need: 'contract', title: () => 'Shutdown rumors',
    text: () => 'Congress is three days from a funding deadline and the news is running a countdown clock. Your team keeps asking whether they will get paid if the government shuts down.',
    choices: [
      { label: 'Promise to keep paying everyone', note: 'Reassuring, and a real cash risk if it happens.', go: () => { moraleAll(4); return 'The team relaxed. Congress passed a continuing resolution at 11:58 PM, as is tradition. Morale +4.'; } },
      { label: 'Explain stop-work rules honestly', note: 'Clear, not cheerful.', go: () => { moraleAll(1); return 'People appreciated the straight answer. The deadline passed with a stopgap bill. Morale +1.'; } },
      { label: 'Say nothing', note: 'It will probably be fine.', go: () => { moraleAll(-3); return 'It was fine, but the rumor mill ran for three days. Morale -3.'; } },
    ] },
  { id: 'emoji', need: 'contract', title: c => `Emoji concerns on ${c.c.title}`,
    text: c => `The government program manager on ${c.c.title} asked, in writing, why your weekly status report has 31 emojis. One of them is a rocket. Another is a skull.`,
    choices: [
      { label: 'Remove the emojis', note: 'Professional. Grey. Correct.', go: () => 'The next report had zero emojis. The program manager seemed almost disappointed.' },
      { label: 'Send an emoji legend', note: 'A one-page guide. The skull means "risk".', go: c => coin(0.5) ? ((c.c.office && addRel(c.c.office, 3)), 'They loved the legend and now use it themselves. Relationship +3.') : ((c.c.office && addRel(c.c.office, -2)), 'They forwarded it to their branch chief. Relationship -2.') },
      { label: 'Add more emojis', note: 'Commit to the bit.', go: c => { (c.c.office && addRel(c.c.office, -2)); moraleAll(2); return 'The team is delighted. The customer is not. Relationship -2, morale +2.'; } },
    ] },
  { id: 'dog', need: 'emp', title: c => `${first(c.e)} wants to bring their dog`,
    text: c => `${c.e!.name} asks if their dog, Major General Biscuit, can come to the office. Biscuit has a resume. It is better formatted than most.`,
    choices: [
      { label: 'Yes, welcome Biscuit', note: 'Morale up. Risk to proposal drafts: real.', go: c => { moraleAll(3); moraleOf(c.e, 5); if (coin(0.2)) { S_().library = Math.max(0, (S_().library || 0) - 1); return 'Biscuit is a hit. Biscuit also ate part of the proposal library. Morale +3, library -1.'; } return 'Biscuit is a hit. Attendance at the office is up. Morale +3.'; } },
      { label: 'Fridays only', note: 'A compromise everyone can live with.', go: c => { moraleAll(1); moraleOf(c.e, 3); return 'Fridays are now the most popular day of the week. Morale +1.'; } },
      { label: 'No dogs', note: 'Somebody is allergic, probably.', go: c => { moraleOf(c.e, -4); return `${first(c.e)} understands. Biscuit does not. Their morale -4.`; } },
    ] },
  { id: 'poach', need: 'rival', title: c => `${c.rival} is messaging your team`,
    text: c => `A recruiter from ${c.rival} sent LinkedIn messages to everyone on your team. Each one starts "Exciting opportunity!!" and uses the wrong first name.`,
    choices: [
      { label: 'Give everyone a $500 thank-you bonus', note: 'Loyalty, bought at retail.', go: () => { const n = G.S.employees.length; spend(Math.round(500 * Math.min(n, 400) * 1.0765), 'Retention thank-you bonuses'); moraleAll(5); return 'Your people felt appreciated. Morale +5. The recruiter got zero replies.'; } },
      { label: 'Post a team photo with "Not going anywhere"', note: 'Free, smug, effective.', go: () => { moraleAll(2); rep(1); return 'It got 600 likes. The recruiter liked it too. Morale +2, reputation +1.'; } },
      { label: 'Ignore it', note: 'Most people ignore recruiters.', go: () => { const e = G.rng.pick(G.S.employees); moraleOf(e, -6); return `Most people ignored it. ${e.name} replied. Their morale -6.`; } },
    ] },
  { id: 'conference', need: 'staff', title: () => 'Conference season',
    text: () => 'A big defense IT conference is next week. A booth costs $6,000. The free tote bags are, by all accounts, excellent.',
    choices: [
      { label: 'Get a booth', note: '$6,000 and two days of standing.', go: () => { spend(6000, 'Conference booth'); rep(2); S_().contacts = (S_().contacts || 0) + 6; return 'You met six real buyers and one man who only wanted pens. Reputation +2, contacts +6.'; } },
      { label: 'Walk the floor for free', note: 'Bring a big bag.', go: () => { S_().contacts = (S_().contacts || 0) + 2; return 'You came back with two contacts and eleven tote bags. Contacts +2.'; } },
      { label: 'Skip it', note: 'There is always next year.', go: () => 'Your competitors posted booth photos all week. You enjoyed a quiet office.' },
    ] },
  { id: 'typo', need: 'prop', title: c => `A typo in ${c.p.opp.title}`,
    text: c => `Someone just noticed that your submitted proposal for ${c.p.opp.title} calls the agency by a different agency's name. Twice. In bold.`,
    choices: [
      { label: 'Send the CO a correction letter', note: 'Honest. Might help, might draw attention.', go: c => coin(0.6) ? 'The CO wrote back "Noted." That is all. It is fine.' : (c.p.chance = Math.max(1, (c.p.chance || 30) - 2), 'The letter made the evaluators reread that page. Win chance -2.') },
      { label: 'Say nothing and pray', note: 'Evaluators are tired. Maybe they missed it.', go: c => coin(0.5) ? 'They missed it. Nobody will ever know. Except you.' : (c.p.chance = Math.max(1, (c.p.chance || 30) - 4), 'They did not miss it. Win chance -4.') },
      { label: 'Start a pink team checklist item', note: '"Check the agency name." Item 1 forever.', go: () => { S_().library = Math.min(20, (S_().library || 0) + 1); return 'It will never happen again. Proposal library +1.'; } },
    ] },
  { id: 'winparty', need: 'win', title: c => `Celebrating ${c.c.title}`,
    text: c => `The team wants to celebrate winning ${c.c.title}. Someone already put "WE WON" in the company chat in 72-point font.`,
    choices: [
      { label: 'Happy hour on the company', note: 'About $35 a head.', go: () => { const n = Math.min(G.S.employees.length, 80); spend(35 * n + 50, 'Win celebration'); moraleAll(5); return 'Toasts were made. Someone did karaoke. Morale +5.'; } },
      { label: 'Ring a gong in the office', note: 'Buy the gong once, ring it forever.', go: () => { spend(180, 'Office gong'); moraleAll(3); return 'The gong is now a tradition. Every win, one ring. Morale +3.'; } },
      { label: 'Send an email with lots of exclamation points', note: 'Free!!!', go: () => { moraleAll(1); return 'Twelve people replied all with "Congrats!!!" Morale +1.'; } },
    ] },
  { id: 'golfinv', need: 'partner', title: c => `${c.co} invited you to a charity golf scramble`,
    text: c => `${profileOf(c.co!)?.exec || 'Their CEO'} at ${c.co} has a spot in their foursome at a charity scramble on Friday. Half the Beltway will be there. Your swing is, generously, a work in progress.`,
    choices: [
      { label: 'Play, and buy the mulligans', note: '$150 to charity. Four hours.', go: c => { spend(150, 'Charity golf mulligans'); addPrel(c.co!, 6); S_().energy = Math.max(0, S_().energy - 10); return coin(0.3) ? 'You sank a 30-foot putt on 18. People will talk about it for years. Partner relationship +6.' : 'You lost three balls and won the "best attitude" award. Partner relationship +6.'; } },
      { label: 'Drive the beverage cart', note: 'Everyone loves the cart.', go: c => { addPrel(c.co!, 3); return 'You met every foursome on the course. Partner relationship +3.'; } },
      { label: 'Send a donation instead', note: '$100, no sunburn.', go: c => { spend(100, 'Charity golf donation'); addPrel(c.co!, 1); return 'They appreciated it. Next year, they said. Partner relationship +1.'; } },
    ] },
  { id: 'teamsdown', need: 'staff', title: () => 'The chat app is down',
    text: () => 'Company chat has been down for an hour. Productivity is, oddly, way up. People are walking to each other\'s desks. Someone used the phone. Out loud.',
    choices: [
      { label: 'Call it "Focus Hour" and keep it', note: 'One hour a week, no chat.', go: () => { moraleAll(2); return 'Focus Hour is now on the calendar every Wednesday. Morale +2.'; } },
      { label: 'Pay for the premium support plan', note: '$300 a month, starting now.', go: () => { spend(300, 'Chat app premium support'); return 'It came back in ten minutes. Everyone went back to sending gifs.'; } },
      { label: 'Wait it out', note: 'It always comes back.', go: () => 'It came back. 412 unread messages, 300 of them reactions.' },
    ] },
  { id: 'holidayparty', need: 'staff', when: inMonth(11), title: () => 'The holiday party',
    text: () => `It is December and the team is asking about the holiday party. Someone already made a spreadsheet of venues. Someone else made a counter-spreadsheet.`,
    choices: [
      { label: 'Book the hotel ballroom', note: '$90 a head plus $3,000 for the room. Friday night, and you give the toast.', go: () => { const S = S_(), n = G.S.employees.length; coSpend(90 * n + 3000, 'Holiday party, hotel ballroom'); let d = S.day + 2; while (gameDate(d).getDay() !== 5) d++; S.hparty = { day: d, toast: false, done: false }; return `Booked for ${gameDate(d).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}, 6 to 10 PM in the hotel ballroom. Show up and give a toast.`; } },
      { label: 'Rent the rooftop bar', note: '$60 a head. A night people talk about.', go: () => { coSpend(60 * G.S.employees.length, 'Holiday party'); moraleAll(6); return 'Ugly sweaters, a photo booth and one legendary karaoke duet. Morale +6.'; } },
      { label: 'Potluck in the office', note: 'Cheap. Seven people bring hummus.', go: () => { moraleAll(2); return 'Seven tubs of hummus, one heroic lasagna. Morale +2.'; } },
      { label: 'Skip it this year', note: 'Saves money. People notice.', go: () => { moraleAll(-3); return 'The counter-spreadsheet now tracks "years without a party." Morale -3.'; } },
    ] },
  { id: 'popcorn', need: 'office', title: () => 'Someone burned the popcorn',
    text: () => 'Burnt microwave popcorn set off the smoke alarm. The whole floor is standing in the parking lot. The fire department is on the way, and so is a contracting officer for a 2 PM meeting.',
    choices: [
      { label: 'Walk the CO to the coffee shop', note: 'Turn it into a coffee meeting.', go: c => { if (c.office) addRel(c.office, 2); moraleAll(1); return 'The CO said it was the most memorable meeting of their quarter. Relationship +2.'; } },
      { label: 'Ban microwave popcorn', note: 'Order restored. Joy reduced.', go: () => { moraleAll(-2); return 'A laminated sign now hangs over the microwave. Someone added a frowning face. Morale -2.'; } },
    ] },
  { id: 'internpitch', need: 'emp', title: c => `${first(c.e)} has a big idea`,
    text: c => `${c.e!.name} built a tool over the weekend that drafts compliance matrices from an RFP. It mostly works. They want five minutes at the next all-hands.`,
    choices: [
      { label: 'Give them the floor', note: 'Recognition costs nothing.', go: c => { moraleOf(c.e, 8); moraleAll(1); return `${first(c.e)} demoed it to the whole company. The proposal team asked for it by Friday. Morale +8 for them.`; } },
      { label: 'Ask security to review it first', note: 'Careful. A little deflating.', go: c => { moraleOf(c.e, -2); return 'Security found it sends nothing anywhere. It is approved, three weeks later.'; } },
    ] },
  { id: 'zoombg', need: 'staff', title: () => 'An unfortunate video background',
    text: () => 'Someone joined a customer call with a virtual background of a tropical beach. During a discussion about a contract overrun.',
    choices: [
      { label: 'Laugh it off on the call', note: 'Humor helps. Usually.', go: () => coin(0.6) ? (moraleAll(1), 'The customer laughed too and switched to a beach background of their own. Morale +1.') : 'The customer did not laugh. The overrun discussion went long.' },
      { label: 'Send round official backgrounds', note: '$80 for a designer.', go: () => { coSpend(80, 'Official video backgrounds'); return 'Everyone now has a tasteful backdrop with the company logo. One person kept the beach for internal calls.'; } },
    ] },
  { id: 'officeplant', need: 'office', title: () => 'The office plant is dying',
    text: () => 'The fern by the window has been named Gerald, has its own Slack channel, and is visibly dying. Three people are blaming each other.',
    choices: [
      { label: 'Hire a plant service', note: '$60 a month for professional ferns.', go: () => { coSpend(60, 'Plant service'); moraleAll(2); return 'Gerald was nursed back to health. The plant service also brought Gerald a friend. Morale +2.'; } },
      { label: 'Let nature take its course', note: 'Free.', go: () => { moraleAll(-1); return 'Gerald passed on a Tuesday. There was a small memorial in the Slack channel. Morale -1.'; } },
    ] },
  { id: 'secretsanta', need: 'two', when: inMonth(11), title: c => `${first(c.e)} drew your name for Secret Santa`,
    text: c => `${c.e!.name} drew you in Secret Santa and is clearly panicking. They asked ${first(c.e2)} what you like. ${first(c.e2)} said "federal acquisition regulations."`,
    choices: [
      { label: 'Drop a hint: good coffee', note: 'Kind. They will be relieved.', go: c => { moraleOf(c.e, 4); return `${first(c.e)} got you a pound of very good coffee and a card that says "for the RFP nights." Morale +4 for them.`; } },
      { label: 'Let them figure it out', note: 'Tradition.', go: c => { moraleOf(c.e, -1); markFun('c:secretsanta:1'); return 'You received a framed copy of FAR Part 15. It is going on the wall.'; } },
    ] },
  { id: 'whiteelephant', need: 'two', when: inMonth(11), title: c => `${first(c.e)} stole the good gift`,
    text: c => `White elephant got intense. ${c.e!.name} stole the espresso machine from ${c.e2!.name} on the final turn. The room went quiet.`,
    choices: [
      { label: 'Buy a second espresso machine', note: '$140. Peace on earth.', go: c => { coSpend(140, 'Second espresso machine'); moraleOf(c.e2, 5); return `${first(c.e2)} got their own. The office now has two espresso machines and zero conflict.`; } },
      { label: 'Rules are rules', note: 'The game is sacred.', go: c => { moraleOf(c.e2, -4); moraleOf(c.e, 3); return `${first(c.e)} enjoys espresso. ${first(c.e2)} enjoys a scented candle and a grudge.`; } },
    ] },
  { id: 'halloween', need: 'staff', when: inMonth(9), title: () => 'Costume day',
    text: () => 'Someone proposed a Halloween costume contest. Early entries include "a continuing resolution" and "the FAR, all of it."',
    choices: [
      { label: 'Judge it yourself, $100 prize', note: '$100. Pick a winner.', go: () => { coSpend(100, 'Costume contest prize'); moraleAll(3); return 'The winner came as "a protest of the award decision": a person holding a sign. Morale +3.'; } },
      { label: 'Dress up too', note: 'Commit to the bit.', go: () => { moraleAll(2); return coin(0.5) ? 'You came as SAM.gov. You were down for maintenance half the day. Morale +2.' : 'You came as a cost-plus contract. Nobody knew when you would stop. Morale +2.'; } },
    ] },
  { id: 'thanksgiving', need: 'staff', when: inMonth(10), title: () => 'Friendsgiving potluck',
    text: () => 'The team wants a Friendsgiving potluck the Tuesday before Thanksgiving. They are asking if the company will cover the turkey.',
    choices: [
      { label: 'Cover the turkey and the pies', note: '$250.', go: () => { coSpend(250, 'Friendsgiving potluck'); moraleAll(4); return 'Someone brought a turducken. Nobody asked questions. Morale +4.'; } },
      { label: 'Potluck only', note: 'Free.', go: () => { moraleAll(1); return 'Eleven sides, no turkey. Still a good afternoon. Morale +1.'; } },
    ] },
  { id: 'july4', need: 'staff', when: inMonth(6), title: () => 'Fourth of July cookout',
    text: () => 'The team wants a cookout before the long weekend. Someone volunteered their uncle\'s smoker. The uncle has not been consulted.',
    choices: [
      { label: 'Cater barbecue in the park', note: '$400. Flags, brisket, lawn games.', go: () => { coSpend(400, 'Fourth of July cookout'); moraleAll(4); return 'Cornhole got competitive. The contracts team won. Nobody saw that coming. Morale +4.'; } },
      { label: 'Let everyone leave at noon on the 3rd', note: 'Free. Half a day back.', go: () => { moraleAll(3); return 'The office emptied at 12:01. Morale +3.'; } },
    ] },
  { id: 'march', need: 'staff', when: inMonth(2), title: () => 'Bracket season',
    text: () => 'Someone started a March Madness bracket pool. Productivity is about to drop during the first round. The CFO wants it stopped. Everyone else wants in.',
    choices: [
      { label: 'Join the pool', note: 'You will lose to the intern.', go: () => { moraleAll(3); return 'The intern picked by mascot and won. Morale +3.'; } },
      { label: 'Ban streaming at desks', note: 'Productivity holds. Mood does not.', go: () => { moraleAll(-2); return 'Everyone streamed on their phones instead. Morale -2.'; } },
    ] },
  { id: 'snowday', need: 'staff', when: inMonth(0), title: () => 'Snow day',
    text: () => 'OPM says federal offices open two hours late. Four inches of snow, which in Washington means the city has stopped. Your team is asking what you want to do.',
    choices: [
      { label: 'Everyone works from home', note: 'Safe. Slow Wi-Fi.', go: () => { moraleAll(2); return 'Three people sent photos of their dogs in the snow on the team chat. Work got done anyway. Morale +2.'; } },
      { label: 'Open the office, buy breakfast', note: '$120 of bagels.', go: () => { coSpend(120, 'Snow day breakfast'); const good = coin(0.5); moraleAll(good ? 2 : -1); return good ? 'The four people who made it in had the best day of the year. Morale +2.' : 'One person made it in and ate a dozen bagels alone. Everyone else resents the commute. Morale -1.'; } },
    ] },
  { id: 'resolutions', need: 'staff', when: inMonth(0), title: () => 'New Year resolutions',
    text: () => 'The whiteboard by the coffee bar now says "2 more certs, 0 more reply-alls." Someone wants a team step challenge.',
    choices: [
      { label: 'Start a step challenge', note: 'Healthy, competitive.', go: () => { moraleAll(2); return 'The proposal manager won by pacing during every call. Morale +2.'; } },
      { label: 'Write your own resolution', note: 'Lead by example.', go: () => { moraleAll(1); return 'You wrote "answer emails in under a day." It lasted until the 9th. Morale +1.'; } },
    ] },
  { id: 'valentine', need: 'staff', when: inMonth(1), title: () => 'Candy-gram fundraiser',
    text: () => 'Someone is selling candy-grams for a charity run. Each one comes with a pun. "You are the prime to my sub."',
    choices: [
      { label: 'Buy one for everyone, $60', note: 'Corny. Popular.', go: () => { coSpend(60, 'Candy-grams'); moraleAll(3); return 'The puns got worse as the day went on. Morale +3.'; } },
      { label: 'Pass', note: 'You are allergic to puns.', go: () => 'The candy-grams went to the contracts team, who are now insufferable.' },
    ] },
  { id: 'spring', need: 'staff', when: inMonth(3), title: () => 'Cherry blossoms are out',
    text: () => 'Peak bloom is this week at the Tidal Basin. Half the team wants a walking meeting. The other half wants to avoid every tourist in North America.',
    choices: [
      { label: 'Team walk at lunch', note: 'A long lunch. Good photos.', go: () => { moraleAll(3); return 'Great photos, one lost sunglasses. Morale +3.'; } },
      { label: 'Not this year', note: 'Deadlines.', go: () => 'The blossoms bloomed anyway.' },
    ] },
  { id: 'certpass', need: 'emp', title: c => `${first(c.e)} passed the exam`,
    text: c => `${c.e!.name} just passed a certification exam they have been studying for since spring. They are walking around the office holding the printout like a newborn.`,
    choices: [
      { label: 'Spot bonus, $500', note: 'Rewards the grind.', go: c => { coSpend(500, `Certification bonus: ${c.e!.name}`); moraleOf(c.e, 8); moraleAll(1); return `${first(c.e)} framed the printout. Their morale +8, and three people asked about the study guide.`; } },
      { label: 'Cake in the break room', note: '$40.', go: c => { coSpend(40, 'Certification cake'); moraleOf(c.e, 4); return `"CONGRATS ON YOUR CERTIFICTION" (sic). ${first(c.e)} loved it anyway. Morale +4.`; } },
      { label: 'A nice Slack message', note: 'Free.', go: c => { moraleOf(c.e, 1); return `Forty-one emoji reactions. ${first(c.e)} hoped for a little more.`; } },
    ] },
  { id: 'confask', need: 'emp', title: c => `${first(c.e)} wants to go to a conference`,
    text: c => `${c.e!.name} found a two-day industry conference at the Mayflower Grand. Passes are $395. They promise to come back with business cards and at least one useful idea.`,
    choices: [
      { label: 'Send them', note: '$395. Contacts and a happier employee.', go: c => { coSpend(395, 'Conference pass for staff'); moraleOf(c.e, 6); (G.S as any).contacts = ((G.S as any).contacts || 0) + 3; return `${first(c.e)} came back with 31 business cards, a tote bag and three real contacts. Morale +6.`; } },
      { label: 'Not this quarter', note: 'Budget is tight.', go: c => { moraleOf(c.e, -3); return `${first(c.e)} watched the livestream at their desk. Morale -3.`; } },
    ] },
  { id: 'staffwed', need: 'emp', title: c => `${first(c.e)} is getting married`,
    text: c => `${c.e!.name} is getting married next month and just asked for two weeks off for the honeymoon. Half the office already knows the seating chart.`,
    choices: [
      { label: 'Two weeks off and a gift from the company', note: '$300 gift. They will remember this.', go: c => { coSpend(300, 'Wedding gift'); moraleOf(c.e, 10); return `${first(c.e)} teared up a little. Morale +10. The card got signed by everyone, including two people who spelled their name wrong.`; } },
      { label: 'Approve the time off', note: 'Standard. Nobody complains.', go: c => { moraleOf(c.e, 4); return `Approved. ${first(c.e)} sends photos from Maui. Morale +4.`; } },
      { label: 'Ask them to take one week, not two', note: 'The contract is busy.', go: c => { moraleOf(c.e, -8); return `${first(c.e)} said "sure" in the way that means "I am updating my resume." Morale -8.`; } },
    ] },
  { id: 'staffmove', need: 'emp', title: c => `${first(c.e)} has to move`,
    text: c => c.e!.mode === 'remote' ? `${c.e!.name}'s spouse got a job in Denver. They already work remotely, but they asked whether moving two time zones away is still okay.` : `${c.e!.name}'s spouse got a job in Denver. They love working here and asked, nervously, whether they could keep their job and work remotely.`,
    choices: [
      { label: 'Of course. Go remote.', note: 'They keep the job, you keep them.', go: c => { const e: any = c.e; e.mode = 'remote'; e.wantsMode = 'remote'; staffChanged(); moraleOf(c.e, 8); return `${first(c.e)} is now a remote employee in Denver. Morale +8. They promised to visit for the holiday party.`; } },
      { label: 'Wish them luck', note: 'You need them in the office.', go: c => { moraleOf(c.e, -15); return `${first(c.e)} is quietly interviewing in Denver now. Morale -15.`; } },
    ] },
  { id: 'staffflu', need: 'emp', title: c => `${first(c.e)} is out sick`,
    text: c => `${c.e!.name} came in coughing, was sent home by three different coworkers, and is now out for the week with the flu.`,
    choices: [
      { label: 'Send soup and tell them to rest', note: '$45 of soup. Nobody logs in from bed.', go: c => { coSpend(45, 'Get-well soup delivery'); moraleOf(c.e, 5); return `The soup arrived with a card that says "Do NOT check email." Morale +5.`; } },
      { label: 'Ask them to check email when they can', note: 'Just the urgent ones.', go: c => { moraleOf(c.e, -4); return `${first(c.e)} answered 40 emails with a fever. Some of them make sense. Morale -4.`; } },
    ] },
  { id: 'marathon', need: 'emp', title: c => `${first(c.e)} is running a marathon`,
    text: c => `${c.e!.name} is running the Marine Corps Marathon for charity and asked if the company would sponsor them.`,
    choices: [
      { label: 'Sponsor them, $250', note: 'Good cause, good look.', go: c => { coSpend(250, 'Charity marathon sponsorship'); moraleOf(c.e, 6); rep(1); return `${first(c.e)} finished in 4:12 wearing your logo. Rep +1.`; } },
      { label: 'Cheer at mile 20', note: 'Sunday morning, but worth it.', go: c => { moraleOf(c.e, 8); S_().energy = Math.max(0, S_().energy - 5); return `They saw your sign at mile 20 and nearly cried. Morale +8.`; } },
      { label: 'Wish them luck', note: 'Free.', go: c => { moraleOf(c.e, 1); return `${first(c.e)} finished. Nobody from the company was there.`; } },
    ] },
  { id: 'remotecat', need: 'emp', title: c => `${first(c.e)}'s cat joined the call`,
    text: c => `During a call with the CO, ${c.e!.name}'s cat walked across the keyboard and unmuted them mid-sneeze. The CO is now asking about the cat's name.`,
    choices: [
      { label: 'Make the cat the mascot', note: 'Brand moment.', go: c => { moraleAll(2); rep(1); return 'The cat now has a badge photo. The CO asks about it every meeting. Morale +2, rep +1.'; } },
      { label: 'Remind everyone about mute', note: 'Professionalism.', go: c => { moraleOf(c.e, -2); return 'Everyone is muted now. Forever. Morale -2.'; } },
    ] },
  { id: 'lunchlearn', need: 'staff', title: () => 'Lunch and learn',
    text: () => 'Someone volunteered to run a lunch and learn on "Acronyms of the FAR, Part 1 of 9." Attendance depends entirely on the food.',
    choices: [
      { label: 'Order the good tacos', note: '$180. Everyone will come.', go: () => { spend(180, 'Lunch and learn tacos'); moraleAll(3); return 'Full room. Someone asked a follow-up question about Part 2. Morale +3.'; } },
      { label: 'Bring-your-own lunch', note: 'Free. Bold.', go: () => coin(0.5) ? 'Six people came. It was surprisingly good.' : (moraleAll(-1), 'Two people came. One was the presenter. Morale -1.') },
    ] },
  { id: 'coparking', need: 'office', title: () => 'You took the CO\'s parking spot',
    text: c => `At ${officeName(c.office)}, you parked in the only open visitor spot. A contracting officer is now circling the lot for the fourth time. They are looking at your car.`,
    choices: [
      { label: 'Move your car and wave them in', note: 'You will be late.', go: c => { addRel(c.office!, 4); return 'They waved back. They remembered you at the meeting. Relationship +4.'; } },
      { label: 'Pretend you did not see', note: 'Eyes on your phone.', go: c => coin(0.5) ? 'They found a spot. You got away with it.' : (addRel(c.office!, -3), 'It was the CO for your meeting. They mentioned the parking twice. Relationship -3.') },
    ] },
];
const ROAD: QuirkDef[] = [
  { id: 'parking', need: 'home', title: () => 'A ticket at the Pentagon',
    text: () => 'You parked in a spot marked "Reserved: Deputy Assistant Secretary (Acting)". There is now a ticket on your windshield and a handwritten note that just says "Really?"',
    choices: [
      { label: 'Pay it', note: '$85. Lesson learned.', go: () => { spend(85, 'Parking ticket, Pentagon'); return 'Paid. You now park in the far lot like everyone else.'; } },
      { label: 'Write a polite apology note', note: 'Leave it on their windshield tomorrow.', go: () => { spend(85, 'Parking ticket, Pentagon'); if (coin(0.4)) { rep(1); return 'The Deputy Assistant Secretary (Acting) wrote back. You now have a contact in the E-Ring. Reputation +1.'; } return 'No reply. The ticket still had to be paid.'; } },
      { label: 'Contest it', note: 'Forms in triplicate.', go: () => coin(0.3) ? 'Somehow, it worked. The form was 14 pages but you won.' : (spend(125, 'Parking ticket with late fee'), S_().energy = Math.max(0, S_().energy - 6), 'You lost, and now there is a late fee. $125.') },
    ] },
  { id: 'beltway', need: 'home', title: () => 'The Beltway has stopped moving',
    text: () => 'There is a jackknifed truck on the inner loop, a funnel cloud over Tysons and a motorcade on the GW Parkway. Your 9 AM is in 40 minutes and 26 miles away.',
    choices: [
      { label: 'Switch to a video call', note: 'Your camera angle will be bad.', go: () => 'You joined from the car, angled at your chin. Nobody minded. It is the Beltway.' },
      { label: 'Take the Metro', note: 'Two transfers and a mystery delay.', go: () => { S_().energy = Math.max(0, S_().energy - 8); return 'You made it with four minutes to spare, smelling faintly of the Silver Line.'; } },
      { label: 'Push through', note: 'Faith in traffic. Bold.', go: () => coin(0.35) ? 'The road cleared like the Red Sea. You were early.' : (rep(-1), 'You were 30 minutes late. Everyone understood, but still. Reputation -1.') },
    ] },
  { id: 'flight', need: 'away', title: () => 'Your flight home is delayed',
    text: () => 'Your flight is delayed four hours "due to the late arrival of the aircraft," which is currently in a different time zone. The gate agent has stopped making eye contact.',
    choices: [
      { label: 'Work from the airport lounge', note: '$60 day pass and real coffee.', go: () => { spend(60, 'Airport lounge pass'); S_().energy = Math.min(S_().maxEnergy, S_().energy + 10); return 'You cleared your inbox and ate four free cookies. Energy +10.'; } },
      { label: 'Network at the gate', note: 'Half the plane works in contracting.', go: () => { S_().contacts = (S_().contacts || 0) + 2; return 'Two of the people at the gate were BD managers from primes. Contacts +2.'; } },
      { label: 'Sleep on the floor', note: 'Free. Your back will remember.', go: () => { S_().energy = Math.max(0, S_().energy - 10); return 'You slept, technically. Energy -10.'; } },
    ] },
  { id: 'hotel', need: 'away', title: () => 'The hotel lost your reservation',
    text: () => 'The hotel has no record of you. They do, however, have the "Presidential Suite," which they will offer at the government per diem rate if you agree not to look too closely at it.',
    choices: [
      { label: 'Take the suite', note: 'Per diem, baby.', go: () => { S_().energy = Math.min(S_().maxEnergy, S_().energy + 15); return 'The suite had a hot tub and a slightly concerning smell. You slept great. Energy +15.'; } },
      { label: 'Find another hotel', note: 'Twenty minutes in a taxi.', go: () => { spend(45, 'Taxi between hotels'); return 'The other hotel was fine. You will be writing a review.'; } },
    ] },
  { id: 'escooter', need: 'home', title: () => 'The scooter situation',
    text: () => 'Your 2 PM is across town. There is a rental scooter at your feet with 11% battery, and a cab rank across the street with one very bored driver.',
    choices: [
      { label: 'Ride the scooter', note: 'Fast, cheap, undignified.', go: () => coin(0.7) ? (S_().energy = Math.min(S_().maxEnergy, S_().energy + 4), 'You arrived windswept and early. The CO asked if you were okay. Energy +4.') : (spend(40, 'Scooter ran out, cab the rest'), 'The battery died at Dupont Circle. You took a cab the rest of the way. $40.') },
      { label: 'Take the cab', note: '$28 and his whole life story.', go: () => { spend(28, 'Cab across town'); return 'Twenty minutes of opinions about the Nationals bullpen. You arrived on time.'; } },
    ] },
  { id: 'carpool', need: 'home', title: () => 'A slug line opportunity',
    text: () => 'At the commuter lot, a stranger in a Prius is holding a sign for the Pentagon. Two seats left. The HOV lanes are moving; the regular lanes are a parking lot.',
    choices: [
      { label: 'Slug in', note: 'Silence is the rule.', go: () => coin(0.5) ? (S_().contacts = (S_().contacts || 0) + 1, 'The rule was silence, but the driver turned out to be a program manager at DISA. Contacts +1.') : 'Twenty-two silent minutes of NPR. You were early.' },
      { label: 'Drive yourself', note: 'Your car, your podcast.', go: () => { S_().energy = Math.max(0, S_().energy - 5); return 'You sat in traffic and finished an entire podcast about the Federal Register. Energy -5.'; } },
    ] },
  { id: 'rental', need: 'away', title: () => 'The rental car upgrade',
    text: () => 'The rental counter is out of compacts. They offer a free upgrade to a lime-green convertible or a twelve-passenger van.',
    choices: [
      { label: 'Convertible', note: 'You are a serious professional.', go: () => { S_().energy = Math.min(S_().maxEnergy, S_().energy + 8); return 'You pulled into the base visitor lot with the top down. The guard at the gate gave you a nod of respect. Energy +8.'; } },
      { label: 'The van', note: 'Room for the whole customer team.', go: () => { if (coin(0.5)) { rep(1); return 'You offered the customer team a ride to lunch. All nine of them came. Reputation +1.'; } return 'You parked it across three spaces and felt every inch of it.'; } },
    ] },
  { id: 'tsa', need: 'away', title: () => 'Randomly selected',
    text: () => 'Security has randomly selected you for additional screening. This is the fourth trip in a row. You are starting to think it is not random.',
    choices: [
      { label: 'Smile and comply', note: 'Fifteen minutes and a pat-down.', go: () => { S_().energy = Math.max(0, S_().energy - 4); return 'They swabbed your laptop and found nothing but crumbs. Energy -4.'; } },
      { label: 'Finally apply for PreCheck', note: '$78, good for five years.', go: () => { spend(78, 'TSA PreCheck'); S_().energy = Math.min(S_().maxEnergy, S_().energy + 6); return 'You applied on the spot. Future you is grateful. Energy +6.'; } },
    ] },
  { id: 'seatmate', need: 'away', title: () => 'Your seatmate works at an agency',
    text: () => 'The person in 14B is reading a badge-clipped binder that says "Acquisition Strategy." They have noticed your laptop sticker. They seem chatty.',
    choices: [
      { label: 'Strike up a conversation', note: 'Light networking at 30,000 feet.', go: () => coin(0.6) ? (rep(1), 'They run small business outreach and took your card. They said "call me after the holidays," which people say, but they wrote it down. Reputation +1.') : 'They talked about their sourdough starter for two hours. You now know a lot about hydration ratios.' },
      { label: 'Noise-canceling headphones', note: 'Rest is a strategy.', go: () => { S_().energy = Math.min(S_().maxEnergy, S_().energy + 6); return 'You slept through the beverage cart. Energy +6.'; } },
    ] },
  { id: 'hotelbar', need: 'away', title: () => 'A competitor is at the hotel bar',
    text: () => 'The BD lead from a rival firm is at the hotel bar, three drinks in, loudly describing their pricing strategy to a bartender who did not ask.',
    choices: [
      { label: 'Sit nearby and listen', note: 'You did not ask either.', go: () => coin(0.55) ? (S_().energy = Math.max(0, S_().energy - 3), 'You learned they bid wraps under 1.8 on everything. That explains a lot. Energy -3.') : (rep(-1), 'They recognized you and toasted you, loudly, by name. Everyone looked. Reputation -1.') },
      { label: 'Go to bed', note: 'Early meeting tomorrow.', go: () => { S_().energy = Math.min(S_().maxEnergy, S_().energy + 4); return 'You slept well. Whatever they said, it was not worth a hangover. Energy +4.'; } },
    ] },
];
// Culture moments: only when the dress code makes them make sense.
const DC = () => (G.S as any).dress || 'none';
const CULTURE: QuirkDef[] = [
  { id: 'cargo', need: 'emp', when: () => DC() === 'suits', title: c => `${first(c.e)} wore cargo shorts`,
    text: c => `${c.e!.name} came in wearing cargo shorts under a suit jacket. "It's a suit on top," they explain. "Zoom only sees the top."`,
    choices: [
      { label: 'Send them home to change', note: 'Policy is policy.', go: c => { moraleOf(c.e, -5); return `${first(c.e)} came back in slacks and a mood. Their morale -5.`; } },
      { label: 'Let it slide this once', note: 'Everyone saw it, though.', go: c => { moraleAll(1); return 'The legend of the Zoom suit spreads. Morale +1, standards slightly lower.'; } },
      { label: 'Declare Shorts Friday', note: 'Suits Monday to Thursday.', go: () => { moraleAll(3); return 'Shorts Friday is born. The office has never been more productive on a Friday. Morale +3.'; } },
    ] },
  { id: 'tie', need: 'staff', when: () => DC() === 'suits', title: () => 'A tie shortage',
    text: () => 'A CO is visiting at 2 PM and three people forgot their ties. Someone suggests cutting up the break room tablecloth.',
    choices: [
      { label: 'Buy ties for the office', note: '$240 for a "tie library".', go: () => { spend(240, 'Office tie library'); moraleAll(1); return 'The tie library is a hit. People now borrow ties like library books. Morale +1.'; } },
      { label: 'Tablecloth it is', note: 'It is a nice tablecloth.', go: () => coin(0.5) ? (rep(1), 'The CO complimented the "bold pattern choice". Reputation +1.') : 'The CO did a double take. Nobody mentioned it. Everybody noticed.' },
    ] },
  { id: 'hoodie', need: 'office', when: () => DC() === 'casual', title: () => 'A CO saw the hoodies',
    text: c => `A contracting officer from ${c.office ? (BUYERS.find(b => b.id === c.office)?.name || 'a customer') : 'a customer'} stopped by unannounced. Half your team was in hoodies, one in a hoodie that says "I PASSED MY CMMC AUDIT (MOSTLY)".`,
    choices: [
      { label: 'Own it: "We are a modern shop"', note: 'Some offices love that.', go: c => { if (coin(0.5)) { addRel(c.office!, 3); return 'They loved it. "Finally, a contractor that looks like the startups." Relationship +3.'; } addRel(c.office!, -2); return 'They smiled politely and wrote something down. Relationship -2.'; } },
      { label: 'Apologize and offer coffee', note: 'Safe.', go: () => 'They took the coffee. Nobody mentioned the hoodie. It was mentioned later, in the car.' },
    ] },
  { id: 'swaghoodie', need: 'staff', when: () => DC() !== 'suits', title: () => 'Company hoodies?',
    text: () => 'Someone mocked up a company hoodie. The logo is good. The slogan, "Compliant by Design", is either great or a liability.',
    choices: [
      { label: 'Order them for everyone', note: `About $45 a person.`, go: () => { spend(45 * G.S.employees.length, 'Company hoodies'); moraleAll(3); return 'Everyone wears them. Even the people who said they would not. Morale +3.'; } },
      { label: 'Only for the softball team', note: 'You have a softball team now.', go: () => { spend(400, 'Softball hoodies'); moraleAll(1); return 'You have a softball team now. They are 0 and 3. Morale +1.'; } },
      { label: 'Pass', note: 'Hoodies are not a strategy.', go: () => 'The mockup lives on as everyone\'s desktop background.' },
    ] },
];
// Personal life (sim/life.ts): the people outside the company want some of you too.
const capQ = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const nm = (r: LifeRel) => { const p = lifeFind(r); return !p ? 'them' : r === 'mom' || r === 'dad' ? 'your ' + p.name.toLowerCase() : p.name.split(' ')[0]; };
const kidOld = () => myLife().ppl.find(p => p.rel === 'kid' && S_().day - (p.born ?? -9999) >= 365 * 4);
const burnBy = (n: number) => { const wb = S_().wb; if (wb) wb.burn = Math.max(0, Math.min(100, wb.burn + n)); };
const LIFE_Q: QuirkDef[] = [
  { id: 'newborn', when: () => myLife().ppl.some(p => p.rel === 'kid' && S_().day - (p.born ?? -99) <= 5), title: () => 'A new baby at home',
    text: () => `${myLife().ppl.filter(p => p.rel === 'kid').slice(-1)[0]?.name.split(' ')[0] || 'The baby'} is home, nobody is sleeping, and your phone has 140 unread messages from work. How long are you out?`,
    choices: [
      { label: 'Take two weeks off', note: 'You do no work for 14 days. The team runs the company.', go: () => { startLeave(14); lifeBump(['partner'], 15); lifeBump(['kid'], 10); burnBy(-20); moraleAll(2); return 'Out of office for two weeks. Your team sent a onesie with the company logo on it. Morale +2, burnout -20.'; } },
      { label: 'Take a long weekend', note: 'Four days, then back.', go: () => { startLeave(4); lifeBump(['partner'], 4); burnBy(-6); return 'Four days of diapers and naps, then back at your desk with a spit-up stain you did not notice.'; } },
      { label: 'Back on Monday', note: 'The company needs you.', go: () => { lifeBump(['partner'], -15); burnBy(12); return 'You were back on Monday. You were not really back, and everybody could tell. Burnout +12.'; } },
    ] },
  { id: 'recital', when: () => !!kidOld(), title: () => `${kidOld()?.name.split(' ')[0] || 'Your kid'}'s school play`,
    text: () => `${kidOld()?.name.split(' ')[0] || 'Your kid'} is a tree in the school play at 2 PM. It is a speaking tree. The pink team review is also at 2 PM.`,
    choices: [
      { label: 'Go to the play', note: 'The team runs the review without you.', go: () => { lifeBump(['kid'], 15); lifeBump(['partner'], 5); burnBy(-5); S_().energy = Math.max(0, S_().energy - 5); return 'Best tree in the history of trees. You cried a little. The review went fine without you.'; } },
      { label: 'Watch on a video call between slides', note: 'Half there, half here.', go: () => { lifeBump(['kid'], 4); return 'The camera pointed at the ceiling for most of it. You heard the line, though.'; } },
      { label: 'Stay for the review', note: 'Proposals do not write themselves.', go: () => { lifeBump(['kid'], -12); lifeBump(['partner'], -6); return 'You got a video later. The tree looked for you in the audience.'; } },
    ] },
  { id: 'anniv', when: () => ['serious', 'married'].includes(myLife().status) && !!lifeFind('partner'), title: () => 'You forgot something',
    text: () => `It is 4 PM and you just remembered: today is your anniversary with ${nm('partner')}. Nothing is planned. Nothing is bought.`,
    choices: [
      { label: 'Book the fancy place', note: 'About $400 from your own account.', go: () => { payPersonal(400, 'Anniversary dinner'); lifeBump(['partner'], 14); burnBy(-6); return `You got the last table. ${nm('partner')} never found out you forgot. Bond +14.`; } },
      { label: 'Gas station flowers', note: '$15. Bold.', go: () => { payPersonal(15, 'Flowers'); const ok = coin(0.4); lifeBump(['partner'], ok ? 3 : -4); return ok ? 'They thought it was sweet and a little funny. You got away with it.' : 'The price sticker was still on. They noticed.'; } },
      { label: 'Admit you forgot', note: 'Honest. Painful.', go: () => { lifeBump(['partner'], -8); return `${nm('partner')} appreciated the honesty and did not appreciate the rest. Bond -8.`; } },
    ] },
  { id: 'momvisit', when: () => !!lifeFind('mom') && S_().office !== 'home', title: () => 'Your mom wants to see the office',
    text: () => 'Your mom is in town and wants to see "the office". She has baked something. She will tell every person she meets that you were a very shy child.',
    choices: [
      { label: 'Give her the tour', note: 'An hour of your day. Unknown stories will be told.', go: () => { lifeBump(['mom'], 16); moraleAll(2); S_().energy = Math.max(0, S_().energy - 8); return 'She brought cookies for everyone and told the shy-child story four times. The team adores her. Morale +2.'; } },
      { label: 'Lunch near the office', note: 'About $60.', go: () => { payPersonal(60, 'Lunch with Mom'); lifeBump(['mom'], 10); burnBy(-3); return 'She asked if you are eating enough. You are not. Bond +10.'; } },
      { label: 'Say you are slammed', note: 'You are slammed.', go: () => { lifeBump(['mom'], -10); return 'She said "I understand" in the voice that means she does not.'; } },
    ] },
  { id: 'bestperson', when: () => (lifeFind('friend')?.bond || 0) >= 45, title: () => `${nm('friend')} is getting married`,
    text: () => `${nm('friend')} is getting married in Austin next month and wants you standing up there with them. That means a bachelor weekend, a speech and three days away.`,
    choices: [
      { label: 'Say yes to all of it', note: 'About $1,800 and three days. Worth it.', go: () => { payPersonal(1800, 'Friend\'s wedding in Austin'); lifeBump(['friend'], 22); burnBy(-10); return 'Your speech made both grandmothers cry in the good way. Bond +22, burnout -10.'; } },
      { label: 'Go as a guest', note: 'About $900. You will be at the table near the kitchen.', go: () => { payPersonal(900, 'Friend\'s wedding'); lifeBump(['friend'], 8); burnBy(-4); return 'You danced badly and stayed late. Bond +8.'; } },
      { label: 'Send a nice gift', note: 'About $250. The company needs you that week.', go: () => { payPersonal(250, 'Wedding gift'); lifeBump(['friend'], -6); return 'They thanked you for the gift. They did not mention the empty seat. Bond -6.'; } },
    ] },
  { id: 'foodtruck', when: () => !!lifeFind('sibling'), title: () => `${nm('sibling')} has a business idea`,
    text: () => `${nm('sibling')} wants to borrow $5,000 to start a food truck that only sells soup. "You started a company. How hard can it be?"`,
    choices: [
      { label: 'Lend the money', note: '$5,000 from your own account. You may see it again.', go: () => { payPersonal(5000, 'Loan to your sibling'); lifeBump(['sibling'], 15); if (coin(0.4)) { S_().personal = (S_().personal || 0) + 5500; return 'The soup truck worked. They paid you back with interest and free soup for life.'; } return 'The soup truck is "pivoting". Bond +15, though.'; } },
      { label: 'Offer advice instead', note: 'An hour on the phone. You know things now.', go: () => { lifeBump(['sibling'], 4); S_().energy = Math.max(0, S_().energy - 4); return 'You walked them through cash flow and break-even. They are rethinking the all-soup part.'; } },
      { label: 'Say no', note: 'Family and money.', go: () => { lifeBump(['sibling'], -10); return 'Thanksgiving is going to be a little awkward.'; } },
    ] },
  { id: 'setup', when: () => myLife().status === 'single' && !myLife().crush, title: () => 'A setup',
    text: () => 'A partner exec you golf with has a cousin who is "also very busy and very single". They want to set you up this Friday.',
    choices: [
      { label: 'Go on the date', note: 'Dinner Friday. Who knows.', go: () => { lifeMeet('a setup from a partner exec'); return 'Easy conversation, good wine, a second date penciled in. Ask them out properly from the Founder app.'; } },
      { label: 'Politely decline', note: 'Not now.', go: () => 'They said the cousin is "very understanding". You are not sure that was a compliment.' },
    ] },
  { id: 'dadgroup', when: () => !!lifeFind('dad'), title: () => 'The family group chat',
    text: () => `${capQ(nm('dad'))} has discovered the family group chat. There are 31 new messages, 22 of them are thumbs-up emojis, and one is a forwarded article titled "Is the government shutting down? (Yes)".`,
    choices: [
      { label: 'Reply with a long, loving message', note: 'Ten minutes, zero work done.', go: () => { lifeBump(['dad'], 8); lifeBump(['mom'], 3); burnBy(-3); return `${capQ(nm('dad'))} replied "OK". From them, that is a hug. Bond +8.`; } },
      { label: 'Thumbs-up and move on', note: 'The family way.', go: () => { lifeBump(['dad'], 2); return 'Your thumbs-up was the 23rd. Balance restored.'; } },
      { label: 'Mute it for a week', note: 'You need to focus.', go: () => { lifeBump(['dad'], -4); lifeBump(['mom'], -2); S_().energy = Math.min(S_().maxEnergy, S_().energy + 5); return 'Peace and quiet. Energy +5. You missed a photo of the new grill, which you will hear about.'; } },
    ] },
  { id: 'fantasy', when: () => !!lifeFind('friend'), title: () => 'Fantasy football draft night',
    text: () => `${nm('friend')} reminds you that the fantasy draft is tonight at 8. Last year you drafted a kicker in the first round and you have not heard the end of it.`,
    choices: [
      { label: 'Draft, for real this time', note: 'Two hours and some wings.', go: () => { lifeBump(['friend'], 10); burnBy(-6); S_().energy = Math.max(0, S_().energy - 4); return coin(0.5) ? 'You drafted a running back first. The group chat is impressed. Bond +10.' : 'You drafted a kicker again. It felt right. Bond +10.'; } },
      { label: 'Autodraft', note: 'The computer can handle it.', go: () => { lifeBump(['friend'], 1); return 'The computer drafted three injured players and a punter. The league is delighted.'; } },
    ] },
  { id: 'holidayhome', when: () => inMonth(11)() && !!lifeFind('mom'), title: () => 'Home for the holidays?',
    text: () => `${capQ(nm('mom'))} called. "Are you coming home for the holidays this year, or is the company more important than your mother?" There is a proposal due January 6.`,
    choices: [
      { label: 'Fly home for four days', note: 'About $600 from your account. Laptop stays closed. Mostly.', go: () => { payPersonal(600, 'Holiday flights home'); lifeBump(['mom', 'dad', 'sibling'], 12); S_().energy = Math.min(100, S_().energy + 15); return 'Too much food, one argument about politics, and the best sleep you have had all year. Family bonds +12, energy +15.'; } },
      { label: 'Video call on the day', note: 'Free. Everyone waves at the camera.', go: () => { lifeBump(['mom', 'dad'], 2); return `${capQ(nm('mom'))} held the phone up to the turkey. Bond +2.`; } },
      { label: 'Work through it', note: 'The proposal will thank you.', go: () => { lifeBump(['mom', 'dad', 'sibling'], -8); return 'You wrote the management volume on Christmas Eve. Your family noticed. Bonds -8.'; } },
    ] },
  { id: 'newyears', when: () => inMonth(11)() && !!lifeFind('friend'), title: () => 'New Year\'s Eve plans',
    text: () => `${capQ(nm('friend'))} has a plan for New Year's Eve that involves a rooftop, a guy named Marcus, and "do not ask questions."`,
    choices: [
      { label: 'You are in', note: 'You will be tired on January 1.', go: () => { lifeBump(['friend'], 10); S_().energy = Math.max(0, S_().energy - 10); return 'You do not remember who Marcus was. Great night. Bond +10, energy -10.'; } },
      { label: 'Asleep by 10:30', note: 'Wellness.', go: () => { lifeBump(['friend'], -3); S_().energy = Math.min(100, S_().energy + 8); return 'You woke up on January 1 feeling incredible and slightly left out. Energy +8.'; } },
    ] },
  { id: 'siblingmove', when: () => !!lifeFind('sibling'), title: () => 'Moving day',
    text: () => `${nm('sibling')} is moving apartments on Saturday and has rented "a small truck". You have seen this movie before. It ends at 11 PM with a couch stuck in a stairwell.`,
    choices: [
      { label: 'Show up with pizza and a dolly', note: 'Your back will file a complaint.', go: () => { lifeBump(['sibling'], 14); S_().energy = Math.max(0, S_().energy - 12); return `The couch made it. Mostly. ${nm('sibling')} owes you forever. Bond +14, energy -12.`; } },
      { label: 'Pay for movers', note: 'About $350 from your account.', go: () => { payPersonal(350, 'Movers for sibling'); lifeBump(['sibling'], 8); return 'Two professionals did it in 90 minutes. You brought the pizza anyway. Bond +8.'; } },
      { label: 'Have a work thing', note: 'A very convenient work thing.', go: () => { lifeBump(['sibling'], -8); return 'They saw your car at the coffee shop. Bond -8.'; } },
    ] },
];
QUIRKS.push(...MORE, ...ROAD, ...CULTURE, ...LIFE_Q);
/** Collection log for the Achievements app: every office moment you have handled, by its title. */
export function quirkLog(): { seen: string[]; total: number } {
  const f = (S_().fun || {}) as Record<string, number>, stub: any = { e: { name: 'Someone' }, e2: { name: 'Someone else' }, office: '', co: 'a partner', c: { title: 'a contract' }, p: { title: 'a proposal' }, rival: 'a rival' };
  const seen: string[] = [];
  for (const q of QUIRKS) if (f['q:' + q.id]) { try { seen.push(q.title(stub)); } catch { seen.push(q.id); } }
  return { seen, total: QUIRKS.length };
}
function misspell(name: string) { const w = name.split(''); const i = Math.max(1, Math.min(w.length - 2, Math.floor(w.length / 2))); [w[i], w[i + 1]] = [w[i + 1], w[i]]; return w.join(''); }

export interface Quirk { id: string; day: number; ctx: { e?: string; e2?: string; office?: string; co?: string } }
export const pendingQuirk = (): Quirk | null => S_().quirk || null;
function ctxOf(q: Quirk): Ctx { const S = G.S, E = S.employees; return { e: E.find(x => x.id === q.ctx.e), e2: E.find(x => x.id === q.ctx.e2), office: q.ctx.office, co: q.ctx.co, rival: (q.ctx as any).rival, c: S.contracts.find(x => x.id === (q.ctx as any).cid), p: S.props.find(x => x.id === (q.ctx as any).pid) }; }
export function quirkView() {
  const q = pendingQuirk(); if (!q) return null; const d = QUIRKS.find(x => x.id === q.id); if (!d) return null; const c = ctxOf(q);
  if (!valid(d, c)) { S_().quirk = null; return null; }
  return { title: d.title(c), text: d.text(c), look: c.e?.look, role: c.e ? titleOf(c.e) : c.co || '', choices: d.choices.map(x => ({ label: x.label, note: x.note })) };
}
const valid = (d: QuirkDef, c: Ctx) => !((d.need === 'emp' && !c.e) || (d.need === 'two' && (!c.e || !c.e2)) || ((d.need === 'contract' || d.need === 'win') && !c.c) || (d.need === 'prop' && (!c.p || c.p.done || c.p.submitted === false)));
export function answerQuirk(i: number) {
  const q = pendingQuirk(); if (!q) return ''; const d = QUIRKS.find(x => x.id === q.id); S_().quirk = null; if (!d || !valid(d, ctxOf(q)) || (LIFE_Q.includes(d) && d.when && !d.when())) return '';
  const ci = Math.max(0, Math.min(d.choices.length - 1, i)), ch = d.choices[ci], r = ch.go(ctxOf(q));
  if (i !== 99) {
    const first = !(S_().fun || {})['q:' + d.id]; markFun('q:' + d.id); markFun(`c:${d.id}:${ci}`);
    // collection milestones: every 10 different moments handled earns a little reputation
    const n = Object.keys(S_().fun || {}).filter(k => k.startsWith('q:')).length;
    if (first && n % 10 === 0) { rep(1); toast(`Office lore: ${n} different moments handled. Reputation +1`, 'trophy'); }
  }
  log(`${d.title(ctxOf(q))}: ${r}`); if (i === 99) toast(`${d.title(ctxOf(q))}: sorted itself out`); bus.emit({ type: 'changed' }); return r;
}
/** Daily: maybe start a new moment; let an unanswered one play out with its last option. */
// every moment needs its own id, or the second one with that id can never appear
{ const seen = new Set<string>(); for (const q of QUIRKS) { if (seen.has(q.id)) console.error('Duplicate office moment id: ' + q.id); seen.add(q.id); } }
/** Your own holiday party in the hotel ballroom tonight (6 to 10 PM)? */
export function partyTonight() { const P = S_().hparty; return !!P && !P.done && P.day === G.S.day && G.S.hour >= 17.5 && G.S.hour < 22; }
export function partyToast() { const P = S_().hparty; if (!P || P.toast) return ''; P.toast = true; for (const e of G.S.employees) e.morale = Math.min(100, e.morale + 1); return 'You raise a glass to the year. Somebody starts a slow clap that becomes a real one.'; }
export function dailyQuirks() {
  const S = S_(), rng = G.rng;
  const q = pendingQuirk(); if (q && S.day > q.day) answerQuirk(99);
  { const P = S.hparty; if (P && !P.done && S.day > P.day) { P.done = true; const m = P.toast ? 10 : 7; moraleAll(m); log(P.toast ? `The holiday party was a hit, and your toast got a standing ovation from the open bar. Morale +${m}.` : `The holiday party went fine without you. People asked where you were. Morale +${m}.`, 'good'); } }
  { const L = myLife(); if (L.newborn && !pendingQuirk()) { if (S.day - L.newborn <= 3) { S.quirk = { id: 'newborn', day: S.day, ctx: {} }; bus.emit({ type: 'quirk' }); } L.newborn = undefined; return; } }
  if (pendingQuirk() || isWeekend(S.day) || S.day < 10 || S.day - (S.quirkLast || -99) < 5 || !rng.chance(0.2)) return;
  const E = G.S.employees, warm = BUYERS.filter(b => (S.relations[b.id] || 0) >= 5), parts = PRIMES.filter(p => (S.partners?.[p]?.rel || 0) >= 5);
  const recent: string[] = S.quirkSeen || [];
  const live = G.S.contracts.filter(c => !c.terminated), wins = live.filter(c => S.day - c.startDay <= 45 && c.tier !== 'micro'), subs = G.S.props.filter((p: any) => p.submitted && !p.done && S.day < p.awardDay), rv = rivals().filter(r => r.str > 30);
  const ok = QUIRKS.filter(d => !recent.includes(d.id) && (!d.when || d.when()) && (!d.need || (d.need === 'emp' && E.length >= 1) || (d.need === 'staff' && E.length >= 3) || (d.need === 'two' && E.length >= 4) || (d.need === 'office' && warm.length) || (d.need === 'partner' && parts.length) || (d.need === 'contract' && live.length) || (d.need === 'win' && wins.length) || (d.need === 'big' && E.length >= 40) || (d.need === 'prop' && subs.length) || (d.need === 'rival' && E.length >= 6 && rv.length) || (d.need === 'away' && away()) || (d.need === 'home' && !away() && S.day > 20)));
  if (!ok.length) return;
  // favor moments you have never seen, so the collection fills in before repeats
  const fresh = ok.filter(x => !(S.fun || {})['q:' + x.id]);
  const d = rng.pick(fresh.length && rng.chance(0.7) ? fresh : ok), ctx: Quirk['ctx'] = {};
  if (d.need === 'emp' || d.need === 'two') { const a = rng.pick(E); ctx.e = a.id; if (d.need === 'two') ctx.e2 = rng.pick(E.filter(x => x !== a)).id; }
  if (d.need === 'office') ctx.office = rng.pick(warm).id;
  if (d.need === 'partner') ctx.co = rng.pick(parts);
  if (d.need === 'contract') (ctx as any).cid = rng.pick(live).id;
  if (d.need === 'win') (ctx as any).cid = rng.pick(wins).id;
  if (d.need === 'prop') (ctx as any).pid = rng.pick(subs).id;
  if (d.need === 'rival') (ctx as any).rival = rng.pick(rv).name;
  S.quirk = { id: d.id, day: S.day, ctx }; S.quirkLast = S.day;
  S.quirkSeen = [d.id, ...recent].slice(0, 12);
  bus.emit({ type: 'quirk' });
}
