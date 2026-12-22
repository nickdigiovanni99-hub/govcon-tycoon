// The opening story: a short, optional run of beats for a NEW game. A small cast texts, mails and drops by, and each
// beat is one real thing to do (register, meet the mentor for coffee, read mail, find a lead...). Beats complete from
// real game state and actions, never from a Next button, and pay a small reward. Old saves have no S.story and never
// see any of this. Started by the UI after newGame (startStory), so the headless balance harness is not affected.
import { G, log, money, changed } from './ctx';
import { post } from '../core/ledger';
import { addXp } from './career';
import { rel } from './opps';
import { BUYERS } from '../config/content';
import { genCandidate } from './people';

export interface StoryReward { cash?: number; rep?: number; contacts?: number; xp?: number; energy?: number }
export interface StoryGo { kind: 'gps' | 'app' | 'world'; id: string; label: string }
export interface StoryBeat { id: string; who: string; via: 'text' | 'mail' | 'door'; title: string; how: string; say: string; done: string; subj?: string; minDay: number; go?: StoryGo; test: (S: any, st: any) => boolean; prog?: (S: any, st: any) => [number, number]; reward: StoryReward; milestone?: boolean }
export const CAST: Record<string, { name: string; role: string; hue: number }> = {
  dana: { name: 'Dana Whitfield', role: 'Your old boss, now your mentor', hue: 268 },
  marcus: { name: 'Marcus Bell', role: 'Contracting officer, GSA', hue: 205 },
  theo: { name: 'Theo Park', role: 'College friend with a bad job', hue: 24 },
  alvarez: { name: 'Mrs. Alvarez', role: 'Neighbor in 4B', hue: 340 },
  mom: { name: 'Mom', role: 'Your mom', hue: 150 },
};
const acts = (st: any, ...names: string[]) => names.reduce((a, n) => a + (st.act[n] || 0), 0);
export const BEATS: StoryBeat[] = [
  { id: 'sam', who: 'dana', via: 'text', title: 'Register the company in SAM', how: 'On the computer, open the Dashboard and choose Register in SAM. It takes a couple of hours.', minDay: 1, go: { kind: 'app', id: 'dash', label: 'Open the Dashboard' },
    say: 'So you actually quit. Good. Step one: register in SAM. It is free, it is boring, and without it the government cannot pay you.', done: 'You exist now. This business is 80% paperwork. The other 20% is also paperwork.',
    test: S => S.registered, reward: { rep: 2, xp: 40 } },
  { id: 'mail', who: 'marcus', via: 'mail', title: 'Read your mail on the computer', how: 'Open Mail on the computer and read the message from Marcus Bell.', minDay: 1, go: { kind: 'app', id: 'mail', label: 'Open Mail' }, subj: 'Welcome to the vendor pool',
    say: 'Dana Whitfield tells me you just hung out your own shingle. I am a contracting officer, which means I cannot play favorites, but I can tell you where to look. Step one is reading your mail. Most new vendors fail at that. Our forecast goes out soon. Marcus',
    done: 'You read it the same day. You are already ahead of half my vendor list.', test: S => !!S.phone?.read?.['st:mail'], reward: { contacts: 1, xp: 30 } },
  { id: 'coffee', who: 'dana', via: 'text', title: 'Meet Dana at Daily Grind Coffee', how: 'Go out to the city and drive to Daily Grind Coffee. Walk in, or network there.', minDay: 1, go: { kind: 'gps', id: 'coffee', label: 'Set GPS to the coffee shop' },
    say: 'Coffee at Daily Grind. I will tell you everything I wish somebody had told me. You are buying.', done: 'Rule one: nobody buys from a stranger. Meet people long before they have money to spend. Rule two: you still owe me for the coffee.',
    test: (S, st) => !!st.seen.coffee || acts(st, 'network') > 0, reward: { contacts: 3, xp: 50 } },
  { id: 'sleep', who: 'alvarez', via: 'door', title: 'Be in bed before midnight', how: 'Use your bed or the moon button at the top once it is 8 PM. Late nights cost energy tomorrow.', minDay: 1, go: { kind: 'world', id: 'sleep', label: 'Go to bed' },
    say: 'A knock at the door. Mrs. Alvarez from 4B, holding soup. "My husband ran a company for thirty years. Lights out by midnight, or the company runs you."', done: 'Mrs. Alvarez saw your light go out on time. She left a second soup at the door. You start the day with a little extra energy.',
    test: (S, st) => !!st.seen.bedOk, reward: { energy: 15, xp: 30 } },
  { id: 'lead', who: 'marcus', via: 'text', title: 'Find a first lead', how: 'In CRM, scan SAM for open bids or research a buying office to see its forecast.', minDay: 2, go: { kind: 'app', id: 'pipe', label: 'Open CRM' },
    say: 'Marcus here. Our forecast is public. Scan SAM or research an office and find one thing you could honestly do. One. Then we can talk.', done: 'Good. Now you know what we buy. Most people skip that part and email me a brochure.',
    test: (S, st) => acts(st, 'scan', 'research') > 0, reward: { rep: 1, xp: 40 } },
  { id: 'track', who: 'dana', via: 'text', title: 'Track one pursuit', how: 'In CRM, open the pipeline and choose Track on a forecast or sources sought lead, before its RFP is out.', minDay: 2, go: { kind: 'app', id: 'pipe', label: 'Open the pipeline' },
    say: 'Pick one pursuit and track it. One. Not nine. I know you.', done: 'That is a pursuit. Now work it before the RFP drops. Bids you find cold almost never win.',
    test: S => S.opps.some((o: any) => o.tracked) || S.stats.bids > 0, reward: { rep: 2, xp: 40 } },
  { id: 'home', who: 'mom', via: 'text', title: 'Call your mom', how: 'Open your phone (H), then Phone: she is under Family and friends. Or use the Founder app on the computer.', minDay: 2, go: { kind: 'app', id: 'me', label: 'Open the Founder app' },
    say: 'It is Mom. You QUIT your job?? Call me. I am not mad. I am a little mad. Mostly proud. Call me.', done: 'She is proud of you, and she wants to know if you have health insurance. Family and friends drift when you only work: the Founder app shows how close you are.',
    test: (S, st) => acts(st, 'life') > 0, reward: { xp: 30, energy: 5 } },
  { id: 'gym', who: 'theo', via: 'text', title: 'Work out once', how: 'Drive to Iron District Gym, or use equipment at home. Workouts raise your maximum energy over time.', minDay: 3, go: { kind: 'gps', id: 'irongym', label: 'Set GPS to the gym' },
    say: 'Theo here. You sit 14 hours a day now, founder. Iron District, today. I will spot you. Emotionally. By text.', done: 'Look at you. Do it three days in a row and your energy bar grows. Also you will be able to carry your own proposals.',
    test: (S, st) => S.stats.workouts > (st.base.workouts || 0), reward: { xp: 40, energy: 10 } },
  { id: 'industry', who: 'marcus', via: 'text', title: 'Go to an industry day', how: 'Drive to the Federal Center between 9 AM and 3 PM on a weekday and attend the industry day at the podium.', minDay: 4, go: { kind: 'gps', id: 'fedcenter', label: 'Set GPS to the Federal Center' },
    say: 'Industry day at the Federal Center, 9 to 3. Wear the name badge. Ask one good question, not three bad ones.', done: 'I saw you in the third row. You asked a real question. People noticed, including two primes.',
    test: (S, st) => acts(st, 'industryDay') > 0, reward: { contacts: 2, xp: 60 } },
  { id: 'office', who: 'marcus', via: 'text', title: 'Get known at one buying office', how: 'In CRM, Accounts: research or visit one office until your relationship reaches 15.', minDay: 5, go: { kind: 'app', id: 'offices', label: 'Open accounts' },
    say: 'A tip, off the record, which is to say on the record: pick one office and become a familiar name there. Familiar beats clever.', done: 'They know your name over there now. That is worth more than a glossy capability statement.',
    test: () => BUYERS.some(b => rel(b.id) >= 15), prog: () => [Math.min(15, Math.round(Math.max(...BUYERS.map(b => rel(b.id))))), 15], reward: { contacts: 3, xp: 50 } },
  { id: 'prop', who: 'dana', via: 'text', title: 'Write the first page of a proposal', how: 'Start a proposal on an open RFP in CRM, then open Documents and write.', minDay: 6, go: { kind: 'app', id: 'props', label: 'Open Documents' },
    say: 'Start a proposal and write the first page. A blank page never won a contract. Neither did a perfect one that showed up late.', done: 'First page done. I sent you a little something for printer ink. You will see why.',
    test: (S, st) => acts(st, 'writeProp', 'vehicleProp') > 0 || S.props.some((p: any) => p.progress > 0) || S.stats.bids > 0, reward: { cash: 1500, xp: 50 } },
  { id: 'bid', who: 'dana', via: 'text', title: 'Submit your first proposal', how: 'Write a proposal to 100% in Documents and submit it before the due date.', minDay: 7, go: { kind: 'app', id: 'props', label: 'Open Documents' },
    say: 'Now finish one and submit it. On time. Early, even. Contracting officers remember who made their lives easy.', done: 'Submitted. Now comes the hard part, which is waiting without emailing them every day.',
    test: S => S.stats.bids > 0, reward: { cash: 2500, xp: 80 } },
  { id: 'req', who: 'theo', via: 'text', title: 'Post your first job', how: 'On the computer, open People, then Hiring, and post a requisition.', minDay: 8, go: { kind: 'app', id: 'hire', label: 'Open Hiring' },
    say: 'My boss just scheduled a meeting to plan a meeting. Post a job. Any job. I am begging you.', done: 'Applied. My resume says "detail-oriented" twice. That is a joke. Please interview me.',
    test: S => S.reqs.length > 0 || S.employees.some((e: any) => !e.cof), reward: { xp: 40 } },
  { id: 'hire', who: 'theo', via: 'text', title: 'Hire your first person', how: 'In People, Hiring: interview an applicant and make an offer. Staff multiply what you can do.', minDay: 8, go: { kind: 'app', id: 'hire', label: 'Open Hiring' },
    say: 'You are the captain, but a ship needs a crew. Hire somebody. Me, ideally, but I will try to be happy for whoever it is.', done: 'Payroll. You are a real company now, with real payroll, which is terrifying. Congratulations.',
    test: S => S.employees.some((e: any) => !e.cof) || S.stats.hires > 0, reward: { rep: 2, xp: 100 } },
  { id: 'streak', who: 'theo', via: 'text', title: 'Work out three days in a row', how: 'One workout a day, three days running. The streak raises your maximum energy faster.', minDay: 9, go: { kind: 'gps', id: 'irongym', label: 'Set GPS to the gym' },
    say: 'Three days in a row at the gym and I will stop texting you about the gym. For a week.', done: 'Three in a row. I told two people at the gym you run a company. They want to meet you.',
    test: S => (S.streak || 0) >= 3, prog: S => [Math.min(3, S.streak || 0), 3], reward: { contacts: 2, xp: 60 } },
  { id: 'win', who: 'dana', via: 'text', title: 'Win your first contract', how: 'Small purchases and subcontracts are the easiest first wins. Keep bidding on work you have tracked.', minDay: 10, go: { kind: 'app', id: 'pipe', label: 'Open the pipeline' },
    say: 'You know the moves now. Go win one. A small one counts. A small one is how every big one started.', done: 'You won. I am not crying, it is allergies. Go do the work so well they cannot imagine anyone else doing it. That is the whole secret.',
    test: S => S.stats.wins > 0, reward: { cash: 5000, rep: 3, xp: 150 } },
  // rare later beats: no objective, just a word from the cast when something big happens
  { id: 'm_office', who: 'alvarez', via: 'door', milestone: true, title: 'First real office', how: '', minDay: 1, say: '', done: 'Mrs. Alvarez left a plant at your door with a note: "For the new office. Do not kill it. Do not kill the company either."', test: S => S.office !== 'home', reward: { rep: 1, xp: 80 } },
  { id: 'm_loss', who: 'dana', via: 'text', milestone: true, title: 'First loss', how: '', minDay: 1, say: '', done: 'You lost one. Everybody loses most of them. Ask for the debrief, read every word, then get back out there.', test: S => S.stats.losses > 0, reward: { xp: 40 } },
  { id: 'm_ten', who: 'theo', via: 'text', milestone: true, title: 'Ten people', how: '', minDay: 1, say: '', done: 'Ten people! You cannot fit everyone at one lunch table anymore. That is the official definition of a real company.', test: S => S.employees.length >= 10, reward: { rep: 2, contacts: 2, xp: 150 } },
  { id: 'm_cooneed', who: 'dana', via: 'text', milestone: true, title: 'Delivery outgrew you', how: '', minDay: 1, say: '', done: 'You cannot run every contract and still sell. Hire a chief operating officer. Every month you wait, your contracts slip a little. People, Hiring, Program delivery.', test: S => !!S.coo?.need && !S.coo?.done, reward: { xp: 40 } },
  { id: 'm_coo', who: 'dana', via: 'text', milestone: true, title: 'Your first COO', how: '', minDay: 1, say: '', done: 'You hired a COO. Delivery reports to them now, and you get your evenings back. Mostly. This is the day you stopped being a consultant and started being a CEO.', test: S => !!S.coo?.done, reward: { rep: 3, xp: 150 } },
  { id: 'm_story', who: 'marcus', via: 'text', milestone: true, title: 'First major program', how: '', minDay: 1, say: '', done: 'Off the record: people in the building are talking about your program win. Deliver Phase 1 well and the next phases come to you. Deliver it badly and everyone hears about that too.', test: S => !!S.prog?.storyWon, reward: { rep: 3, contacts: 2, xp: 150 } },
  { id: 'm_div', who: 'dana', via: 'text', milestone: true, title: 'First division', how: '', minDay: 1, say: '', done: 'Your first division. You just gave away part of your company to someone else to run. That is the job now: pick good leaders, set goals, read their reports, and stay out of their way unless the numbers say otherwise.', test: S => !!S.prog?.divs?.length, reward: { rep: 2, xp: 120 } },
  { id: 'm_month', who: 'marcus', via: 'text', milestone: true, title: 'First month', how: '', minDay: 1, say: '', done: 'One month in and you are still answering mail. Most do not make it this far. Keep reading the forecast.', test: S => S.day >= 31, reward: { contacts: 1, xp: 60 } },
];
const BY: Record<string, StoryBeat> = {}; for (const b of BEATS) BY[b.id] = b;
export const storyBeat = (id: string) => BY[id];
const SEQ = BEATS.filter(b => !b.milestone);
const st = (): any => (G.S as any)?.story;
type Handler = (e: { kind: 'start' | 'done' | 'skip' | 'milestone'; beat: StoryBeat; text: string; reward: string }) => void;
let handler: Handler | null = null;
export function setStoryHandler(f: Handler) { handler = f; }

/** Called once by the UI for a brand new game. */
export function startStory() {
  const S = G.S as any; if (!S || S.story) return;
  S.story = { v: 1, on: true, beats: {}, log: [], act: {}, seen: {}, base: { workouts: S.stats.workouts }, last: 0, pd: S.day, ph: S.hour };
  (S.goalsDone ||= []);
  checkStory();
}
export const hasStory = () => !!st();
/** Is the guided story showing objectives right now? */
export const storyOn = () => { const s = st(); return !!s && s.on && SEQ.some(b => !s.beats[b.id]?.d); };
export function setStoryOn(on: boolean) { const s = st(); if (!s) return; s.on = on; if (on) checkStory(); changed(); }
/** Beats that have started and are not finished, newest first. */
export function activeBeats(): StoryBeat[] { const s = st(); if (!s || !s.on) return []; return SEQ.filter(b => s.beats[b.id] && !s.beats[b.id].d).sort((a, b) => s.beats[b.id].t - s.beats[a.id].t); }
export const currentBeat = (): StoryBeat | null => activeBeats()[0] || null;
export function beatProgress(b: StoryBeat): [number, number] | null { const s = st(); return b.prog && s ? b.prog(G.S, s) : null; }
export function storyLog(): { d: number; h: number; who: string; text: string; k: string; beat: string }[] { return st()?.log || []; }
/** Every step of the opening, in order, with where you are on it: done, skipped, open now, or still ahead. */
export function storyChecklist(): { id: string; title: string; state: 'done' | 'skip' | 'open' | 'later'; day: number }[] {
  const s = st(); if (!s) return [];
  return SEQ.map(b => { const x = s.beats[b.id]; return { id: b.id, title: b.title, day: b.minDay, state: x ? (x.skip ? 'skip' : x.d ? 'done' : 'open') : 'later' }; });
}
export function storyCounts() { const s = st(); return { done: s ? SEQ.filter(b => s.beats[b.id]?.d && !s.beats[b.id].skip).length : 0, total: SEQ.length }; }
/** Recorded from doAction so beats can tell what you actually did. */
export function storyAct(name: string) { const s = st(); if (s) s.act[name] = (s.act[name] || 0) + 1; }

function rewardText(r: StoryReward) {
  const bits: string[] = [];
  if (r.cash) bits.push(money(r.cash)); if (r.rep) bits.push(`+${r.rep} reputation`); if (r.contacts) bits.push(`+${r.contacts} contact${r.contacts > 1 ? 's' : ''}`); if (r.energy) bits.push(`+${r.energy} energy`); if (r.xp) bits.push(`+${r.xp} XP`);
  return bits.join(', ');
}
function grant(b: StoryBeat) {
  const S = G.S as any, r = b.reward;
  if (r.cash) post(S, { d: S.day, a: 'equity', pl: 0, cash: r.cash, m: `Story: ${b.title}` });
  if (r.rep) S.rep = Math.min(100, S.rep + r.rep);
  if (r.contacts) S.contacts += r.contacts;
  if (r.energy) S.energy = Math.min(S.maxEnergy, S.energy + r.energy);
  if (r.xp) addXp(r.xp, b.title);
  if (b.id === 'req') theoApplies();
  return rewardText(r);
}
/** Theo applies to your first requisition: a decent, known candidate who asks a little under the posted pay. */
function theoApplies() {
  const S = G.S as any, r = S.reqs[0]; if (!r || (r.applicants || []).some((a: any) => a.name === CAST.theo.name)) return;
  let c: any = null; for (let i = 0; i < 60 && !c; i++) { const x = genCandidate(); if (x.fn === r.fn) c = x; } if (!c) return;
  Object.assign(c, { name: CAST.theo.name, level: r.level, title: r.title || c.title, known: true, skill: Math.max(c.skill, 6), salary: r.salary, ask: Math.round(r.salary * 0.95), wantsMode: 'any', clearance: r.clearance === 'None' ? c.clearance : r.clearance, story: 'theo' });
  (r.applicants ||= []).push(c);
}
const stamp = () => G.S.day * 24 + G.S.hour;
function note(b: StoryBeat, k: string, text: string) { const s = st(), S = G.S; s.log.push({ d: S.day, h: S.hour, who: b.who, text, k, beat: b.id }); if (s.log.length > 80) s.log.shift(); }
function finish(b: StoryBeat, quiet: boolean) {
  const s = st(), S = G.S; (s.beats[b.id] ||= { s: S.day, t: stamp() }).d = S.day;
  const rw = grant(b);
  // the old "Getting started" goals are folded into the story: mark the matching one so nothing pays twice
  const gid = ({ sam: 'sam', office: 'office', track: 'track', bid: 'bid', win: 'win', hire: 'hire', streak: 'gym' } as any)[b.id]; if (gid && !(S as any).goalsDone.includes(gid)) (S as any).goalsDone.push(gid);
  if (quiet) { log(`Milestone: ${b.title}. ${rw}.`, 'good'); return; }
  note(b, 'done', b.done);
  if (handler) handler({ kind: b.milestone ? 'milestone' : 'done', beat: b, text: b.done, reward: rw });
}
/** Skip the current objective. No reward; the story moves on. */
export function skipBeat(id: string) {
  const s = st(), b = BY[id]; if (!s || !b || !s.beats[id] || s.beats[id].d) return;
  s.beats[id].d = G.S.day; s.beats[id].skip = 1; s.last = 0; note(b, 'skip', `Skipped: ${b.title}.`);
  if (handler) handler({ kind: 'skip', beat: b, text: '', reward: '' });
  checkStory(); changed();
}
/** Start what is due and finish what is done. Cheap: called after every action and about once a second by the UI. */
export function checkStory() {
  const s = st(), S = G.S as any; if (!s || S.gameOver) return;
  // things only visible in passing: walking into the coffee shop, going to bed before midnight
  if (S.scene === 'coffee') s.seen.coffee = 1;
  if (s.pd !== S.day) { if (S.day === s.pd + 1 && s.beats.sleep && !s.beats.sleep.d && s.ph >= 18 && s.ph <= 24.05) s.seen.bedOk = 1; s.pd = S.day; }
  s.ph = S.hour;
  if (!s.on) { for (const b of BEATS) if (!s.beats[b.id]?.d && b.test(S, s)) finish(b, true); return; }
  for (const b of BEATS) {
    const bs = s.beats[b.id];
    if (b.milestone) { if (!bs?.d && b.test(S, s)) finish(b, false); continue; }
    if (bs && !bs.d && b.test(S, s)) finish(b, false);
  }
  // start the next beat: the one before it is done (or has been open two days), its day has come, and the last
  // message was at least half an hour ago so they never arrive in a pile
  for (let i = 0; i < SEQ.length; i++) {
    const b = SEQ[i]; if (s.beats[b.id]) continue;
    const prev = i ? s.beats[SEQ[i - 1].id] : null;
    if (i && (!prev || (!prev.d && S.day < prev.s + 2))) break;
    if (S.day < b.minDay || (s.last && stamp() - s.last < 0.5)) break;
    s.beats[b.id] = { s: S.day, t: stamp() }; s.last = stamp();
    if (b.test(S, s)) { note(b, 'start', b.say); finish(b, false); }
    else { note(b, 'start', b.say); if (handler) handler({ kind: 'start', beat: b, text: b.say, reward: rewardText(b.reward) }); }
    break;
  }
}
