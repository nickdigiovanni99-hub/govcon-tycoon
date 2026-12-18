// Personal life: the people outside the company. Each has a bond that fades when you only work and grows
// when you call, show up and remember birthdays. Strong bonds ease burnout; a partner you ignore becomes
// trouble at home, and in the end a breakup. Single founders can meet someone, date, get serious, propose
// and marry; married founders can start a family. Everything here costs time, energy or personal money.
import { G, log, toast, changed, gameDate } from './ctx';
import { mealBlock, mealTake } from './meals';
import { hash01 } from '../core/rng';
import { payPersonal, personal } from './money';

export type LifeRel = 'partner' | 'mom' | 'dad' | 'sibling' | 'friend' | 'kid';
export type LifeStatus = 'single' | 'dating' | 'serious' | 'engaged' | 'married';
export interface LifePerson { id: string; name: string; rel: LifeRel; bond: number; m: number; d: number; seen: number; born?: number }
interface Life { ppl: LifePerson[]; status: LifeStatus; since: number; crush?: { name: string; day: number; where: string }; wedding?: number; baby?: number; low?: number; bdayMiss?: string[]; talkedKids?: number; exes: number; newborn?: number; miles?: { k: string; d: number; text: string }[] }
type Spend = (e: number, h: number) => string;

const FRIENDS = ['Jordan Reyes', 'Sam Okafor', 'Taylor Brooks', 'Casey Lindqvist', 'Morgan Adeyemi', 'Riley Chen'];
const PARTNERS = ['Alexis Moreau', 'Chris Patel', 'Dana Whitaker', 'Jamie Castillo', 'Robin Hale', 'Avery Kim', 'Drew Santos', 'Quinn Barrett', 'Elena Vasquez', 'Marcus Bell', 'Priya Nair', 'Owen Gallagher'];
const FIRST = ['Nora', 'Leo', 'Maya', 'Eli', 'Zoe', 'Theo', 'Ivy', 'Miles', 'Ruby', 'Jack', 'Lena', 'Sam'];
const SIBS = ['Katie', 'Mike', 'Jess', 'Danny', 'Laura', 'Ben'];
export const REL_NAME: Record<LifeRel, string> = { partner: 'Partner', mom: 'Mom', dad: 'Dad', sibling: 'Sibling', friend: 'Best friend', kid: 'Kid' };
export const STATUS_NAME: Record<LifeStatus, string> = { single: 'Single', dating: 'Dating', serious: 'In a relationship', engaged: 'Engaged', married: 'Married' };
/** How fast each bond fades per day when you do nothing. */
const DECAY: Record<LifeRel, number> = { partner: 0.6, mom: 0.22, dad: 0.22, sibling: 0.25, friend: 0.32, kid: 0.7 };

const S_ = () => G.S as any;
const h = (k: number) => hash01((S_().seed || 1) % 100000 + k);
const pick = <T,>(a: T[], k: number) => a[Math.floor(h(k) * a.length) % a.length];
const last = () => String(S_().player?.name || 'Alex Morgan').split(' ').slice(-1)[0];
const bdayOf = (k: number) => ({ m: Math.floor(h(k) * 12), d: 1 + Math.floor(h(k + 0.5) * 28) });

/** The founder's people, made once per save from its seed (no game randomness is used). */
export function myLife(): Life {
  const S = S_(); if (S.plife) return S.plife;
  const bg = S.player?.bg, ppl: LifePerson[] = [];
  const add = (id: string, name: string, rel: LifeRel, bond: number, k: number) => ppl.push({ id, name, rel, bond, ...bdayOf(k), seen: 0 });
  add('mom', 'Mom', 'mom', 70, 11);
  if (h(12) < 0.8) add('dad', 'Dad', 'dad', 62, 13);
  if (h(14) < 0.7) add('sib', `${pick(SIBS, 15)} ${last()}`, 'sibling', 60, 16);
  add('friend', FRIENDS[Math.floor(h(17) * FRIENDS.length)], 'friend', 72, 18);
  // grads are mostly single; military and executive backgrounds are more often married
  const pMarried = bg === 'grad' ? 0.05 : bg === 'military' || bg === 'co' ? 0.45 : 0.3, pDating = bg === 'grad' ? 0.35 : 0.2, r = h(19);
  let status: LifeStatus = 'single';
  if (r < pMarried) status = 'married'; else if (r < pMarried + pDating) status = 'serious';
  if (status !== 'single') add('partner', pick(PARTNERS, 20), 'partner', status === 'married' ? 70 : 66, 21);
  if (status === 'married' && h(22) < 0.4) { add('kid1', `${pick(FIRST, 23)} ${last()}`, 'kid', 78, 24); ppl[ppl.length - 1].born = -365 * (2 + Math.floor(h(25) * 8)); }
  S.plife = { ppl, status, since: 1, exes: 0 } as Life;
  return S.plife;
}
export const lifePeople = () => myLife().ppl;
export const partnerOf = () => myLife().ppl.find(p => p.rel === 'partner');
export const lifeStatus = () => myLife().status;
export function lifeMood() { const P = myLife().ppl; return P.length ? P.reduce((a, p) => a + p.bond, 0) / P.length : 60; }
export function bondWord(b: number) { return b >= 80 ? 'Close' : b >= 60 ? 'Good' : b >= 40 ? 'Drifting' : b >= 20 ? 'Strained' : 'Barely talking'; }
function isBday(p: LifePerson, day: number) { const dt = gameDate(day); return dt.getMonth() === p.m && dt.getDate() === p.d; }
export const birthdaysToday = () => myLife().ppl.filter(p => isBday(p, S_().day));
/** Birthdays in the next n days, soonest first. */
export function birthdaysSoon(n = 14) {
  const out: { p: LifePerson; in: number }[] = [];
  for (let i = 0; i <= n; i++) for (const p of myLife().ppl) if (isBday(p, S_().day + i)) out.push({ p, in: i });
  return out;
}
const first = (p: LifePerson) => p.rel === 'mom' || p.rel === 'dad' ? p.name : p.name.split(' ')[0];
function bump(p: LifePerson, n: number) { p.bond = Math.max(0, Math.min(100, p.bond + n)); }
function relief(n: number) { const wb = S_().wb; if (wb) { wb.day && (wb.day.rec = true); wb.burn = Math.max(0, wb.burn - n); } }

// ---------- things you can do ----------
export interface LifeAct { id: string; label: string; e: number; h: number; cost: number; bond: number; burn: number; who: (p: LifePerson) => boolean; when?: () => string; lines: string[] }
const weekend = () => { const d = gameDate(S_().day).getDay(); return d === 0 || d === 6; };
export const LIFE_ACTS: LifeAct[] = [
  { id: 'call', label: 'Call', e: 2, h: 0.5, cost: 0, bond: 5, burn: 2, who: () => true, lines: ['Twenty minutes of nonsense and old stories. Exactly what you needed.', 'You mostly listened. That was the point.', 'They asked how the company is going. You told the truth for once.'] },
  { id: 'dinner', label: 'Dinner out', e: 5, h: 2.5, cost: 140, bond: 12, burn: 6, who: p => p.rel !== 'kid', when: () => S_().hour >= 17 ? '' : 'Dinner is an evening thing. Come back after 5 PM.', lines: ['Good food, no laptops, nobody said "synergy".', 'You stayed for dessert. And then coffee. And then another hour.', 'They picked the place. It was better than anywhere you would have picked.'] },
  { id: 'date', label: 'Date night', e: 6, h: 3, cost: 260, bond: 16, burn: 8, who: p => p.rel === 'partner', when: () => S_().hour >= 17 ? '' : 'Date night starts after 5 PM.', lines: ['You put your phone in the glovebox. It was the best decision you made all week.', 'A small place with candles and a waiter who called you both "folks".', 'You talked about everything except the company. Mostly.'] },
  { id: 'game', label: 'Watch the game', e: 4, h: 3, cost: 70, bond: 12, burn: 7, who: p => p.rel === 'friend' || p.rel === 'sibling' || p.rel === 'dad', when: () => S_().hour >= 12 ? '' : 'Nothing is on yet. Try after noon.', lines: ['Wings, a bad call by the ref and a lot of yelling at a TV.', 'Your team lost. You had a great time anyway.', 'Overtime. You will be tired tomorrow and it was worth it.'] },
  { id: 'park', label: 'Afternoon at the park', e: 4, h: 2.5, cost: 25, bond: 14, burn: 7, who: p => p.rel === 'kid', when: () => weekend() || S_().hour >= 16 ? '' : 'They are at school. Weekends or after 4 PM.', lines: ['Swings, a juice box and a long talk about why the sky is blue.', 'You lost every race. On purpose, mostly.', 'They told you everything about a cartoon you have never seen.'] },
  { id: 'trip', label: 'Weekend away', e: 0, h: 10, cost: 2400, bond: 24, burn: 18, who: p => p.rel === 'partner' || p.rel === 'kid' || p.rel === 'friend', when: () => weekend() ? (S_().hour <= 10 ? '' : 'Leave in the morning: weekend trips start before 10 AM.') : 'Weekend trips are for Saturdays and Sundays.', lines: ['A cabin, no signal and two days of sleeping in. You came back a different person.', 'The beach in the off season: empty, windy and perfect.', 'A small town with one good restaurant. You went there three times.'] },
  { id: 'gift', label: 'Send a gift', e: 1, h: 0.25, cost: 180, bond: 9, burn: 0, who: () => true, lines: ['It arrived on time. They sent a photo of it.', 'Thoughtful, not expensive. They noticed.', 'You remembered what they mentioned three months ago. That is the whole trick.'] },
];
/** Why you cannot do this right now, or ''. */
export function lifeBlock(pid: string, act: string) {
  const L = myLife(), p = L.ppl.find(x => x.id === pid), a = LIFE_ACTS.find(x => x.id === act), S = S_();
  if (!p || !a) return 'They are not around.';
  if (!a.who(p)) return `${a.label} is not something you do with ${first(p)}.`;
  if (act === 'call' && (S.plifeCalls || {})[pid] === S.day) return `You already talked to ${first(p)} today.`;
  if (act === 'gift' && (S.plifeGifts || {})[pid] && S.day - S.plifeGifts[pid] < 30) return `You sent ${first(p)} something recently.`;
  if (p.rel === 'kid' && act === 'call' && S.day - (p.born ?? -9999) < 365 * 4) return 'They are a little young for phone calls.';
  return (a.when ? a.when() : '') || mealBlock(act);
}
export function lifeAct(arg: string, spend: Spend): string {
  const [pid, act, where] = String(arg).split('|'), why = lifeBlock(pid, act); if (why) return why;
  const S = S_(), L = myLife(), p = L.ppl.find(x => x.id === pid)!, a = LIFE_ACTS.find(x => x.id === act)!;
  const bday = isBday(p, S.day);
  if (a.cost && personal() + S.cash < a.cost) return `That costs ${a.cost.toLocaleString()} dollars you do not have.`;
  const err = spend(a.e, a.h); if (err) return err; mealTake(act, first(p));
  if (a.cost) payPersonal(a.cost, `${a.label} with ${first(p)}`);
  if (act === 'call') (S.plifeCalls ||= {})[pid] = S.day; else p.seen = S.day;
  if (act === 'call') p.seen = Math.max(p.seen, S.day); if (act === 'gift') (S.plifeGifts ||= {})[pid] = S.day;
  let gain = a.bond * (bday ? 1.6 : 1) * (where === 'out' ? 1.25 : 1); // meeting them in town beats ordering in
  if (p.bond < 30 && act !== 'call') gain *= 1.3; // a neglected bond recovers a little faster in person
  bump(p, gain); relief(a.burn); if (act === 'trip') S.energy = S.maxEnergy;
  // a weekend away or a date can bring the partner along with the kids too
  if (act === 'trip' && p.rel === 'partner') for (const k of L.ppl.filter(x => x.rel === 'kid')) bump(k, 10);
  const line = a.lines[Math.floor(h(S.day * 7 + pid.length + act.length) * a.lines.length) % a.lines.length];
  log(`${a.label} with ${first(p)}${bday ? ' on their birthday' : ''}. ${line}${a.burn ? ` Burnout -${a.burn}.` : ''}`, 'good');
  changed(); return '';
}

// ---------- the relationship ladder ----------
/** The next step with your partner, or the way to meet someone. */
export function nextStep(): { act: string; label: string; why: string; ok: boolean } | null {
  const L = myLife(), p = partnerOf(), S = S_(), days = S.day - L.since;
  if (L.status === 'single') return L.crush ? { act: 'askOut', label: `Ask ${L.crush.name.split(' ')[0]} out`, why: `You met at ${L.crush.where}. Dinner on you, about $120.`, ok: true }
    : { act: 'setup', label: 'Ask your best friend to set you up', why: 'Friends who like you a lot know people. Networking events and mixers sometimes turn into more, too.', ok: true };
  if (!p) return null;
  if (L.status === 'dating') return { act: 'serious', label: 'Make it official', why: p.bond >= 72 && days >= 40 ? 'You both know where this is going.' : `Needs a bond of 72 (now ${Math.round(p.bond)}) and 40 days together (now ${days}).`, ok: p.bond >= 72 && days >= 40 };
  if (L.status === 'serious') { const ring = ringCost(); return { act: 'propose', label: `Propose (ring about $${ring.toLocaleString()})`, why: p.bond >= 82 && days >= 120 ? 'You have been carrying the ring around for a week.' : `Needs a bond of 82 (now ${Math.round(p.bond)}) and 120 days as a couple (now ${days}).`, ok: p.bond >= 82 && days >= 120 }; }
  if (L.status === 'engaged') return { act: '', label: `Wedding on day ${L.wedding}`, why: `In ${Math.max(0, (L.wedding || 0) - S.day)} days. Keep the bond above 60 until then.`, ok: false };
  if (!L.baby && !L.ppl.some(x => x.rel === 'kid' && S.day - (x.born ?? -9999) < 365)) return { act: 'kids', label: 'Talk about starting a family', why: p.bond >= 75 && days >= 180 ? 'Big conversation. Bigger life.' : `Needs a bond of 75 (now ${Math.round(p.bond)}) and half a year married.`, ok: p.bond >= 75 && days >= 180 };
  if (L.baby) return { act: '', label: `Baby due in ${Math.max(0, L.baby - S.day)} days`, why: 'Clear your calendar for the week it arrives.', ok: false };
  return null;
}
const ringCost = () => Math.round(Math.min(40000, Math.max(4000, personal() * 0.08)) / 500) * 500;
export function lifeStep(act: string, spend: Spend): string {
  const L = myLife(), S = S_(), p = partnerOf(), st = nextStep();
  if (!st || st.act !== act) return 'Not right now.';
  if (!st.ok) return st.why;
  if (act === 'setup') {
    const f = L.ppl.find(x => x.rel === 'friend'); if (!f) return 'You need a friend for that.';
    if ((S.plifeSetup || -99) > S.day - 14) return `${first(f)} is still "thinking about who would be good". Give it two weeks.`;
    const err = spend(2, 0.5); if (err) return err; S.plifeSetup = S.day;
    if (f.bond < 55) { log(`${first(f)} laughed: "You never call me and now you want a setup?" Spend some time with them first.`, 'bad'); return ''; }
    if (h(S.day * 3.1) < 0.55) { meet(`${first(f)}'s birthday drinks`); } else log(`${first(f)} is "working on it". Nobody yet.`);
    changed(); return '';
  }
  if (act === 'askOut') {
    const c = L.crush!; if (personal() + S.cash < 120) return 'You cannot afford dinner right now.';
    { const mb = mealBlock('askOut'); if (mb) return mb; }
    const err = spend(5, 2.5); if (err) return err; mealTake('askOut', c.name.split(' ')[0]); payPersonal(120, `First date with ${c.name.split(' ')[0]}`);
    L.crush = undefined;
    if (h(S.day * 5.3) < 0.7) { L.ppl.push({ id: 'partner', name: c.name, rel: 'partner', bond: 55, ...bdayOf(S.day % 97 + 40), seen: S.day }); L.status = 'dating'; L.since = S.day; relief(6); log(`First date with ${c.name}. You closed the restaurant. There will be a second one.`, 'big'); toast(`You are dating ${c.name.split(' ')[0]}`, 'trophy'); }
    else { relief(2); log(`First date with ${c.name}. Nice, polite, no spark. You both knew by dessert.`); }
    changed(); return '';
  }
  if (act === 'serious') { const err = spend(3, 1); if (err) return err; L.status = 'serious'; L.since = S.day; bump(p!, 6); log(`You and ${first(p!)} made it official. Your mom has already asked when she gets to meet them.`, 'big'); toast('In a relationship', 'trophy'); changed(); return ''; }
  if (act === 'propose') {
    const ring = ringCost(); if (personal() < ring) return `The ring costs about $${ring.toLocaleString()}. Pay yourself first: it has to come from your own account.`;
    const err = spend(6, 3); if (err) return err; payPersonal(ring, 'Engagement ring');
    L.status = 'engaged'; L.since = S.day; L.wedding = S.day + 150; bump(p!, 12); relief(10);
    mile('engaged', `Some personal news: ${p!.name} and I are engaged. Turns out I can close more than contracts.`); log(`You proposed to ${first(p!)}. They said yes before you finished the sentence. Wedding in about five months.`, 'big'); toast('Engaged!', 'trophy'); changed(); return '';
  }
  if (act === 'kids') { const err = spend(3, 1.5); if (err) return err; L.talkedKids = S.day; L.baby = S.day + 240 + Math.floor(h(S.day) * 60); bump(p!, 8); log(`A long talk with ${first(p!)} about starting a family. You are both in. Baby on the way, due in about eight or nine months.`, 'big'); changed(); return ''; }
  return 'Not right now.';
}
function meet(where: string) {
  const L = myLife(); if (L.status !== 'single' || L.crush) return;
  const used = new Set(L.ppl.map(p => p.name)), pool = PARTNERS.filter(n => !used.has(n));
  const name = pool[Math.floor(h(S_().day * 1.7) * pool.length) % pool.length] || PARTNERS[0];
  L.crush = { name, day: S_().day, where };
  log(`You met ${name} at ${where}. You talked for an hour and swapped numbers. Ask them out from the Founder app before it goes cold.`, 'good');
  toast(`You met someone: ${name.split(' ')[0]}`);
}
/** Mixers, networking events and parties: a single founder sometimes meets someone. */
export function lifeSocial(kind: string) {
  const L = myLife(); if (L.status !== 'single' || L.crush) return;
  const chance = kind === 'mixer' ? 0.08 : kind === 'network' ? 0.05 : 0.03;
  if (h(S_().day * 13.7 + S_().hour) < chance) meet(kind === 'mixer' ? 'a mixer' : kind === 'network' ? 'a networking event' : 'the coffee shop');
}

// ---------- every day ----------
/** Called once per new day (time.ts): bonds fade, birthdays, trouble at home, weddings and babies. */
export function dailyPersonal() {
  const S = S_(); if (!S.player) return;
  const L = myLife(), y = S.day - 1, wb = S.wb;
  for (const p of L.ppl) {
    let d = DECAY[p.rel]; if (S.day - p.seen <= 2) d *= 0.4;
    if (p.rel === 'kid' && S.day - (p.born ?? 0) < 365) d *= 1.5;
    bump(p, -d); if ((p.rel === 'mom' || p.rel === 'dad') && p.bond < 12) p.bond = 12; // parents never give up on you entirely
    if (isBday(p, y) && p.seen !== y && (S.plifeCalls || {})[p.id] !== y) {
      bump(p, p.rel === 'partner' ? -18 : p.rel === 'kid' ? -14 : -10);
      (L.bdayMiss ||= []).push(p.name); L.bdayMiss = L.bdayMiss.slice(-10);
      log(`You missed ${p.rel === 'mom' || p.rel === 'dad' ? 'your ' + p.name.toLowerCase() + "'s" : first(p) + "'s"} birthday yesterday. No call, no card. That one is going to come up again.`, 'bad');
    }
  }
  for (const p of birthdaysToday()) toast(`Today is ${p.rel === 'mom' || p.rel === 'dad' ? 'your ' + p.name.toLowerCase() + "'s" : first(p) + "'s"} birthday. Call, send a gift or take them out.`);
  // how your people affect you
  const mood = lifeMood(), p = partnerOf();
  if (wb) {
    if (mood >= 70) wb.burn = Math.max(0, wb.burn - 1);
    if (p && p.bond < 25) { wb.burn = Math.min(100, wb.burn + 1.5); if (S.day % 7 === 0) log(`Things are tense at home. ${first(p)} says you are "married to the company".`, 'bad'); }
  }
  if (p && p.bond >= 80) S.energy = Math.min(S.maxEnergy, S.energy + 4);
  // the end of a relationship
  if (p) {
    L.low = p.bond < 8 ? (L.low || 0) + 1 : 0;
    const limit = L.status === 'married' ? 21 : L.status === 'engaged' ? 14 : 10;
    if ((L.low || 0) >= limit) breakup(p);
  }
  if (L.crush && S.day - L.crush.day > 21) { log(`You never called ${L.crush.name.split(' ')[0]}. That ship has sailed.`); L.crush = undefined; }
  if (L.status === 'engaged' && L.wedding && S.day >= L.wedding && p) wedding(p);
  if (L.baby && S.day >= L.baby) birth();
}
function breakup(p: LifePerson) {
  const L = myLife(), S = S_(), was = L.status;
  L.ppl = L.ppl.filter(x => x !== p); L.status = 'single'; L.since = S.day; L.low = 0; L.wedding = undefined; L.baby = undefined; L.exes++;
  if (S.wb) S.wb.burn = Math.min(100, S.wb.burn + 15);
  if (was === 'married') {
    const cut = Math.round(personal() * 0.5);
    if (cut > 0) payPersonal(cut, 'Divorce settlement');
    log(`${p.name} filed for divorce. "You were never here." Half of your personal account goes with them (${cut.toLocaleString()} dollars). Burnout +15.`, 'bad');
  } else log(`${p.name} ended it. "You were never here." Burnout +15.`, 'bad');
  toast(`${first(p)} left`, 'bad'); changed();
}
function wedding(p: LifePerson) {
  const L = myLife(), S = S_(); L.wedding = undefined;
  if (p.bond < 60) { L.status = 'serious'; L.since = S.day; bump(p, -10); log(`The wedding is off for now. ${first(p)} wants to see you show up first.`, 'bad'); changed(); return; }
  const cost = Math.round(Math.min(60000, Math.max(12000, personal() * 0.1)) / 1000) * 1000;
  payPersonal(cost, 'Wedding');
  L.status = 'married'; L.since = S.day; bump(p, 15); mile('married', `Took a few days off the pipeline to marry ${p.name}. Best decision I have made, and I have made some good ones.`); for (const x of L.ppl) bump(x, 8);
  if (S.wb) S.wb.burn = Math.max(0, S.wb.burn - 25);
  log(`You married ${p.name}. Your best friend's toast was too long and perfect. The wedding cost ${cost.toLocaleString()} dollars from your personal account. Burnout -25.`, 'big');
  toast('Just married', 'trophy'); changed();
}
function birth() {
  const L = myLife(), S = S_(); L.baby = undefined;
  const name = `${FIRST[Math.floor(h(S.day * 2.3) * FIRST.length) % FIRST.length]} ${last()}`, dt = gameDate(S.day);
  L.ppl.push({ id: 'kid' + (L.ppl.filter(x => x.rel === 'kid').length + 1), name, rel: 'kid', bond: 85, m: dt.getMonth(), d: dt.getDate(), seen: S.day, born: S.day }); L.newborn = S.day;
  for (const x of L.ppl) if (x.rel === 'partner' || x.rel === 'mom' || x.rel === 'dad') bump(x, 10);
  if (S.wb) S.wb.burn = Math.min(100, S.wb.burn + 8);
  mile('baby', `Welcome to the world, ${name}. The company's newest stakeholder. Back in the office soon. Ish.`);
  log(`${name} is born. Tiny, loud and perfect. The company can run without you for a few days. Sleep is now a rumor.`, 'big');
  toast(`Welcome, ${name.split(' ')[0]}`, 'trophy'); changed();
}
/** Something else you did counted as time with these people (dinner at your place, a game night). */
export function lifeSaw(rels: LifeRel[], n: number) { const S = S_(); for (const p of myLife().ppl) if (rels.includes(p.rel)) { bump(p, n); p.seen = S.day; } }
/** Raise or lower the bond with everyone of these kinds (quirks and other moments). */
export function lifeBump(rels: LifeRel[], n: number) { for (const p of myLife().ppl) if (rels.includes(p.rel)) bump(p, n); }
export function lifeMeet(where: string) { meet(where); }
export function lifeFind(rel: LifeRel) { return myLife().ppl.find(p => p.rel === rel); }

// ---------- founder parental leave ----------
/** While on leave the founder does no work: the team runs the company. */
export const founderOnLeave = () => (S_().leaveUntil || 0) > S_().day;
export function startLeave(days: number) { const S = S_(); S.leaveUntil = S.day + days; S.busy = undefined; }
export function endLeaveEarly(): string {
  const S = S_(); if (!founderOnLeave()) return 'You are not on leave.';
  S.leaveUntil = 0; lifeBump(['partner'], -8); log('You cut your leave short and went back to work. At home, this was noted.', 'bad'); changed(); return '';
}
/** Personal milestones you could share on Rolodeck (engaged, married, a baby). */
function mile(k: string, text: string) { const L = myLife(); L.miles = [...(L.miles || []), { k, d: S_().day, text }].slice(-8); }
export function recentMilestone() { const L = myLife(), d = S_().day; return (L.miles || []).filter(m => d - m.d <= 30).slice(-1)[0] || null; }
