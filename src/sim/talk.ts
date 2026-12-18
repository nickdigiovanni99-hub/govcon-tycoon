// Things you can say: replies to mail and quick messages in Relay.
// - Every mail from staff, customers and partners offers a handful of replies. Each one does something small and
//   real (morale, a relationship, a follow-up message, a short push on output) and shows in the thread.
// - In Relay you can message one person or a whole channel: praise, nudge, ask for status, check in, share a story
//   from the weekly paper, joke, announce a win. People answer in character (their trait and role).
// Effects are small and sit behind cooldowns, so saying the same thing twice in a week does nothing the second time.
import { G, log, changed } from './ctx';
import { WORKSTREAMS } from '../config/content';
import { titleOf, moraleTarget, coverage, staffChanged } from './derived';
import { traitOf, type Trait } from './politics';
import { addRel, rel, buyer } from './opps';
import { addPrel, prel } from './partners';
import { adminTask } from './actions';
import { weeklyNews, type Story } from './news';
import { isStopped } from './delivery';
import { roleOf } from './roles';
import { mailById, sendMail, sender, h01, lvi, org, wt, weekByDay, weekReport, lastWeek, type SimMail } from './reports';
import { docById } from './docs';
import { liftCpars } from './meetings';
import type { Person, Contract } from '../core/state';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const first = (n: string) => n.split(' ')[0];
const emp = (id: string) => G.S.employees.find(e => e.id === id) || null;
const lift = (e: Person, v: number) => { e.morale = clamp(e.morale + v, 0, 100); };
const sgn = (v: number) => (v > 0 ? '+' : '') + (Math.round(v * 10) / 10);
interface TalkStore { p: Record<string, Record<string, number>>; c: Record<string, Record<string, number>>; o: Record<string, number>; w: Record<string, 1>; n: number }
function store(): TalkStore { const S = G.S as any; return (S.talk ||= { p: {}, c: {}, o: {}, w: {}, n: 0 }); }
/** True (and starts the clock) when this kind of message to this person or channel is off cooldown. */
function fresh(kind: 'p' | 'c', id: string, k: string, days: number, mark = true) {
  const st = store(), r = (st[kind][id] ||= {}), ok = r[k] == null || G.S.day - r[k] >= days;
  if (ok && mark) r[k] = G.S.day; return ok;
}
const peek = (kind: 'p' | 'c', id: string, k: string, days: number) => fresh(kind, id, k, days, false);
/** A short push: output up 5% for five days. Used by wsShare. */
export function pushMult(e: Person) { const u = (e as any).pu; return u && u >= G.S.day ? 1.05 : 1; }

// ---------- what a person would truthfully say about their week so far ----------
const pl = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** This week so far, from the same tallies the Friday report is written from. */
export function statusLine(e: Person): string {
  const r = (wt()[e.id] || {}) as Record<string, number>, n = (k: string) => Math.round((r[k] || 0) * 10) / 10, a = e.assign, S = G.S;
  if (a.startsWith('c:')) { const c = S.contracts.find(x => 'c:' + x.id === a); if (!c) return 'My contract has ended. I have nothing to bill to.';
    if (isStopped(c)) return `${c.title} is under a stop-work order. I am billing nothing until it lifts.`;
    const cv = coverage(c); return `On ${c.title}. ${n('b') ? pl(n('b'), 'day') + ' billed so far this week' : 'First day on it this week'}. The contract is ${Math.round(cv.cov * 100)}% staffed${cv.cov < 0.9 ? ', and the empty seats are showing' : ''}.`; }
  if (a === 'bench') return `On the bench${n('bn') ? `, ${pl(n('bn'), 'day')} this week` : ''}. No contract seat and no corporate assignment. Put me somewhere.`;
  const did = [n('pts') ? `${n('pts')}% of a proposal written` : '', n('reviews') ? pl(n('reviews'), 'color review') : '', n('found') ? pl(n('found'), 'lead') + ' found' : '', n('qualified') ? pl(n('qualified'), 'pursuit') + ' qualified' : '', n('meets') ? pl(n('meets'), 'customer meeting') : '', n('cap') ? `${n('cap')} capture points` : '', n('opened') ? pl(n('opened'), 'requisition') + ' opened' : '', n('hires') ? pl(n('hires'), 'hire') + ' closed' : '', n('issues') ? pl(n('issues'), 'customer issue') + ' handled' : ''].filter(Boolean);
  const ws = (WORKSTREAMS as any)[a]?.name || 'my team';
  if (n('nd') && !did.length) return `Nothing assigned for ${pl(n('nd'), 'day')} this week. I only work on what I am handed. Give me a proposal or pursuit to lead, or turn on self-direction for me in Roster.`;
  if (did.length) return `This week so far in ${ws}: ${did.join(', ')}.${n('mh') ? ` ${n('mh')} hours of it went to meetings.` : ''}`;
  return `${n('wk') ? pl(n('wk'), 'day') : 'Working'} in ${ws} as ${roleOf(e).name.toLowerCase()} this week. Nothing I can put a number on yet.`;
}
/** Something real to praise: this week's best number, or last week's headline. '' when there is nothing. */
function praiseHook(e: Person): string {
  const r = (wt()[e.id] || {}) as Record<string, number>;
  if (r.hires) return `closing ${pl(Math.round(r.hires), 'hire')} this week`;
  if (r.submitted) return 'getting the proposal out the door';
  if (r.qualified) return `qualifying ${pl(Math.round(r.qualified), 'pursuit')}`;
  if (r.found) return `finding ${pl(Math.round(r.found), 'new lead')}`;
  if (r.pts >= 5) return `the ${Math.round(r.pts)}% you wrote on the proposal`;
  if (r.issues) return 'handling the customer issue without me';
  if (r.reviews) return 'running the color team';
  if (r.b >= 3) return 'keeping the customer happy on the contract';
  const W = lastWeek(), rep = W && weekReport(W, e.id);
  if (rep && !rep.idle && rep.short && !/nothing|bench/.test(rep.short)) return 'the week you just had';
  if (r.wk >= 2 || r.b >= 1) return 'the steady work this week';
  return '';
}

// ---------- in character ----------
const LINES: Record<string, Record<Trait, string[]>> = {
  praise: {
    teamPlayer: ['Thanks! It was a team effort, honestly.', 'Appreciate it. I will pass that along to everyone who helped.'], ambitious: ['Thank you. I am ready for more whenever you are.', 'Glad you noticed. I would like to talk about what is next for me.'],
    gossip: ['Aw, thank you! I am telling everyone you said that.', 'That made my day. Wait until the others hear.'], loner: ['Thanks.', 'Noted. Back to it.'],
    hothead: ['About time somebody noticed. Thanks.', 'Thanks. It was a fight to get it done.'], mentor: ['Thank you. The junior folks did more of it than they will admit.', 'Kind of you. I will make sure the team hears it too.'],
    perfectionist: ['Thanks, though there are two things I would still fix.', 'Appreciated. It could be tighter. I am on it.'] },
  praiseNo: {
    teamPlayer: ['That is kind, but I have not done much to earn it lately. Give me something to do?'], ambitious: ['Thanks, but I would rather earn it. I need real work.'], gossip: ['Ha, for what? I have been reorganizing my inbox all week.'], loner: ['For what? I have nothing assigned.'],
    hothead: ['Praise for sitting on my hands? I need work, not compliments.'], mentor: ['Thank you, but put me to use. I have time for it.'], perfectionist: ['I have not produced anything worth praising this week. Assign me something.'] },
  praiseAgain: {
    teamPlayer: ['You said that already this week. Still nice to hear.'], ambitious: ['Twice in a week. I will take it.'], gossip: ['Again? People will talk.'], loner: ['You mentioned it.'], hothead: ['You said. I heard you the first time.'], mentor: ['Twice is plenty. Save some for the others.'], perfectionist: ['You said so on the last message. I am still fixing those two things.'] },
  nudge: {
    teamPlayer: ['Understood. I will pull the team together and push.', 'On it. We will pick up the pace.'], ambitious: ['Consider it done. Watch this week\'s report.', 'Good. I work better with a target.'],
    gossip: ['Okay, okay. Heads down. Mostly.', 'Message received. Do not tell anyone I got told off.'], loner: ['Fine.', 'Understood.'],
    hothead: ['I am already going flat out. But fine.', 'You think I am not working? Fine. I will show you.'], mentor: ['Fair. I will tighten things up and bring the others along.', 'Heard. I will set the pace.'],
    perfectionist: ['Faster means sloppier, but I will find the time.', 'I will speed up where it does not cost quality.'] },
  nudgeAgain: {
    teamPlayer: ['We are already pushing from the last time you asked.'], ambitious: ['I heard you last week. Still on it.'], gossip: ['Twice in two weeks? Is everything okay over there?'], loner: ['You said that already.'], hothead: ['Leaning on me again does not make it faster.'], mentor: ['Pushing harder now will just burn people out.'], perfectionist: ['Asking again does not add hours to the day.'] },
  joke: {
    teamPlayer: ['Ha! Stealing that for standup.', 'Okay that is actually good.'], ambitious: ['Ha. Good one, boss.', 'Funny. Can I put "laughed at the founder\'s joke" in my review?'],
    gossip: ['I am forwarding this to literally everyone.', 'Dying. The contracts team needs to hear this.'], loner: ['Heh.', 'Okay.'],
    hothead: ['Ha. Fine. That was funny.', 'Okay, that got me.'], mentor: ['Ha. I have a worse one for you at lunch.', 'That one is older than the FAR. Still good.'],
    perfectionist: ['Funny. There is a typo in it, though.', 'I laughed, then went back to the compliance matrix.'] },
  jokeAgain: { teamPlayer: ['Another one? You are on a roll.'], ambitious: ['Ha. Okay.'], gossip: ['Two in one week. Someone is in a good mood.'], loner: ['...'], hothead: ['I am trying to work here.'], mentor: ['Save it for Friday.'], perfectionist: ['Noted. Working.'] },
  news: {
    teamPlayer: ['Good read. Sharing it with the team.', 'Interesting. Worth five minutes at standup.'], ambitious: ['Saw that. It is an opening for us if we move.', 'Interesting. I have thoughts on how we use this.'],
    gossip: ['Oh I heard about this! There is more to the story.', 'Everyone is talking about this one.'], loner: ['Read it.', 'Thanks for the link.'],
    hothead: ['Typical. They never get it right.', 'Of course. Called it months ago.'], mentor: ['Thanks. Good one for the newer folks to read.', 'Useful context. I will walk the juniors through it.'],
    perfectionist: ['Interesting, though the numbers in it look rounded.', 'Read it twice. The second paragraph is the part that matters.'] },
  win: {
    teamPlayer: ['YES. Congratulations, everyone!', 'This is what a team looks like. Well done all.'], ambitious: ['Great win. I want in on the next one.', 'Big. Let us go get the recompete too.'],
    gossip: ['I KNEW it. I heard the other bidder was sweating.', 'Drinks on the proposal team! I mean it.'], loner: ['Good news.', 'Nice.'],
    hothead: ['About time. We earned that one.', 'Told you we would beat them.'], mentor: ['Proud of this group. Especially the first-timers.', 'Well earned. Remember this feeling for the next red team.'],
    perfectionist: ['Excellent. Now we have to deliver it properly.', 'Well done. The transition plan needs another pass, though.'] },
};
const NEWS_KIND: Record<Story['kind'], string> = { you: 'Nice to see us in the paper.', bad: 'Ouch. That one stings.', market: 'Good to know what the competition is doing.', people: '' };
const pickLine = (k: string, e: Person, salt = '') => { const a = LINES[k][traitOf(e)]; return a[Math.floor(h01(e.id + k + salt + G.S.day) * a.length)]; };

// ---------- Relay: where messages land ----------
function phone() { const S = G.S as any, p = (S.phone ||= {}); p.msgs ||= []; p.names ||= {}; p.cposts ||= []; return p; }
function dm(e: Person, from: 'me' | 'them', text: string, dh = 0) {
  const ph = phone(), S = G.S, t = 'e:' + e.id; ph.names[t] = `${e.name} (${titleOf(e)})`;
  ph.msgs.push({ t, k: 'q' + (++store().n).toString(36), from, text, d: S.day, h: Math.round(S.hour * 100) / 100 });
}
function post(ch: string, who: string, text: string, me = false, dh = 0, eid = '') {
  const ph = phone(), S = G.S; ph.cposts.push({ id: 'cp' + (++store().n).toString(36), ch, who, text, d: S.day, h: Math.round(S.hour * 100) / 100, ...(me ? { me: 1 } : {}), ...(eid ? { e: eid } : {}) });
  if (ph.cposts.length > 90) ph.cposts.splice(0, ph.cposts.length - 90);
}
export const chatPosts = (ch: string) => (phone().cposts as any[]).filter(p => p.ch === ch);
const CH_WS: Record<string, string> = { general: '', capture: 'bd', proposals: 'prop', delivery: 'c:', recruiting: 'recruit', people: 'hr', finance: 'finance', contracts: 'contracts', ops: 'ops' };
export function channelMembers(ch: string): Person[] { const ws = CH_WS[ch], S = G.S; if (!ws) return S.employees; return S.employees.filter(e => ws === 'c:' ? e.assign.startsWith('c:') : e.assign === ws || ((e as any).areas || []).includes(ws)); }
/** A few members who answer in the channel: the lead first, then whoever is chattiest. */
function voices(ch: string, n: number, salt: string): Person[] {
  const m = channelMembers(ch); if (!m.length) return [];
  const score = (e: Person) => (traitOf(e) === 'gossip' ? 0.5 : traitOf(e) === 'teamPlayer' ? 0.35 : traitOf(e) === 'loner' ? -0.4 : 0) + h01(e.id + salt + G.S.day);
  return (m.length > 60 ? m.slice().sort((a, b) => lvi(b) * 10 + b.skill - lvi(a) * 10 - a.skill).slice(0, 60) : m.slice()).sort((a, b) => score(b) - score(a)).slice(0, n);
}
const stories = (): Story[] => { const n = weeklyNews(); return [n.lead, ...n.briefs].filter(Boolean) as Story[]; };
export const newsChoices = () => stories().map((s, i) => ({ i, head: s.head, kind: s.kind }));
/** Contracts won in the last ten days that you have not announced yet. */
export function winsToAnnounce(): Contract[] { const S = G.S, st = store(); return S.contracts.filter(c => !c.terminated && S.day - c.startDay <= 10 && c.tier !== 'micro' && !st.w[c.id]); }

export interface ChatOpt { id: string; grp: string; label: string; note: string; dis?: string; arg?: string }
const E1 = '1 energy. ';
/** What you can say to a person ('e:<id>') or a channel ('c:<channel>') right now. */
export function chatOptions(target: string): ChatOpt[] {
  const S = G.S, out: ChatOpt[] = [];
  if (target.startsWith('e:')) {
    const e = emp(target.slice(2)); if (!e) return [];
    const hook = praiseHook(e), f = first(e.name);
    out.push({ id: 'praise', grp: 'Praise', label: hook ? `Nice work on ${hook}` : 'Nice work lately', note: peek('p', e.id, 'pr', 7) ? (hook ? E1 + 'Morale +1.5. Once a week.' : E1 + `${f} has done nothing you can point to. It will ring hollow.`) : `You praised ${f} this week already. No effect.` });
    out.push({ id: 'checkin', grp: 'Praise', label: 'How are you doing, really?', note: peek('p', e.id, 'ci', 7) ? E1 + `${f} tells you what is weighing on them. Morale +0.5.` : `You asked this week. ${f} will tell you again, with no lift.` });
    out.push({ id: 'status', grp: 'Work', label: 'Where do things stand?', note: 'Free. A truthful status from this week\'s record.' });
    out.push({ id: 'nudge', grp: 'Work', label: 'I need this moving faster', note: peek('p', e.id, 'nu', 14) ? E1 + 'Their output +5% for five days. Morale -1, more for a hothead.' : 'You leaned on them within two weeks. Morale -1.5 and no extra output.' });
    for (const n of newsChoices().slice(0, 3)) out.push({ id: 'news', arg: String(n.i), grp: 'Share', label: n.head.length > 54 ? n.head.slice(0, 52) + '...' : n.head, note: peek('p', e.id, 'nw', 7) ? 'From this week\'s Beltway Ledger. Morale +0.3. Once a week.' : 'You sent them a story this week. They will read it; no lift.' });
    out.push({ id: 'joke', grp: 'Share', label: 'Send a joke', note: peek('p', e.id, 'jk', 3) ? 'Free. How it lands depends on who they are.' : 'You joked with them in the last three days. It will fall flat.' });
    return out;
  }
  const ch = target.slice(2), m = channelMembers(ch), n = m.length, wins = winsToAnnounce();
  if (!n) return [];
  if (ch === 'general' || ch === 'capture' || ch === 'proposals') for (const c of wins.slice(0, 2)) out.push({ id: 'win', arg: c.id, grp: 'Announce', label: `We won ${c.title.length > 40 ? c.title.slice(0, 38) + '...' : c.title}`, note: E1 + `Morale +1 for ${n === 1 ? 'the one member' : 'all ' + n + ' members'}. Once per win.` });
  out.push({ id: 'status', grp: 'Work', label: 'Status check: where are we?', note: 'Free. The lead answers with this week\'s real numbers.' });
  out.push({ id: 'nudge', grp: 'Work', label: 'I need everyone heads-down this week', note: peek('c', ch, 'nu', 14) ? E1 + `Output +5% for five days for ${n} ${n === 1 ? 'person' : 'people'}. Morale -1 each.` : 'You pushed this channel within two weeks. Morale -1.5 each and no extra output.' });
  for (const s of newsChoices().slice(0, 3)) out.push({ id: 'news', arg: String(s.i), grp: 'Share', label: s.head.length > 54 ? s.head.slice(0, 52) + '...' : s.head, note: peek('c', ch, 'nw', 7) ? `From this week\'s Beltway Ledger. Morale +0.3 for ${n}. Once a week per channel.` : 'You shared a story here this week. No lift this time.' });
  out.push({ id: 'joke', grp: 'Share', label: 'Post a joke', note: peek('c', ch, 'jk', 3) ? `Free. Morale +0.2 for ${n}, and you find out who has a sense of humor.` : 'You posted one in the last three days. Crickets.' });
  return out;
}
const JOKES = ['Why did the contractor cross the road? The statement of work said so, in section C.3.2.', 'I asked the contracting officer for a quick answer. She said to submit the question in writing by the 14th.', 'Our proposal was so compliant the evaluators cried. Then they picked the lowest price.', 'A full-time equivalent walks into a bar. The bartender asks for the other 0.4.', 'I told the customer we would be agile. They asked for the Gantt chart.', 'We do not have a retention problem. We have a "the prime pays more" problem.', 'Why do proposal managers love autumn? Because everything falls into section L.', 'I tried to write a joke about LPTA, but the cheapest one was technically acceptable.', 'My resume has more acronyms than the FAR. Neither one has a glossary.', 'What do you call a sources sought with no responses? A sources lost.', 'Our capture plan has three phases: hope, pray and color team.'];
function topGripe(e: Person): string {
  const parts = moraleTarget(e).parts.filter(p => p.kind === 'add' && p.value < 0).sort((a, b) => a.value - b.value);
  const up = moraleTarget(e).parts.filter(p => p.kind === 'add' && p.value > 0 && p.label !== 'Baseline').sort((a, b) => b.value - a.value)[0];
  const m = Math.round(e.morale);
  if (!parts.length) return `Honestly? Good. ${up ? `${up.label.replace(/:.*$/, '')} helps.` : 'No complaints.'} (Morale ${m}.)`;
  const g = parts[0], also = parts[1];
  return `${m < 45 ? 'Not great, since you ask.' : m < 65 ? 'Okay. Not perfect.' : 'Fine, mostly.'} The thing dragging on me: ${g.label.toLowerCase()} (${sgn(g.value)}).${also ? ` Also ${also.label.toLowerCase()} (${sgn(also.value)}).` : ''} (Morale ${m}.)`;
}
function channelStatus(ch: string): string {
  const S = G.S as any, m = channelMembers(ch), w = wt(), T = (k: string) => S.wtt?.[k] || {}, r = (v: number) => Math.round((v || 0) * 10) / 10;
  let idle = 0, billed = 0; for (const e of m) { const x = (w[e.id] || {}) as any; if (x.nd && !x.wk) idle++; billed += x.b || 0; }
  const tail = idle ? ` ${idle} ${idle === 1 ? 'person has' : 'people have'} had nothing assigned.` : '';
  switch (ch) {
    case 'capture': { const t = T('bd'); return `This week so far: ${r(t.found)} leads found, ${r(t.tracked)} qualified, ${r(t.cap)} capture points added. ${S.opps.filter((o: any) => o.tracked).length} pursuits tracked.${tail}`; }
    case 'proposals': { const t = T('prop'), open = S.props.filter((p: any) => !p.submitted); return `This week so far: ${r(t.pts)} points of proposal progress, ${r(t.reviews)} reviews, ${r(t.submitted)} submitted. ${open.length} in writing${open.length ? `, the nearest due in ${Math.max(0, Math.min(...open.map((p: any) => p.opp.due)) - S.day)} days` : ''}.${tail}`; }
    case 'recruiting': { const t = T('recruit'); return `This week so far: ${r(t.apps)} applicants sourced, ${r(t.hires)} hires closed. ${S.reqs.length} requisitions open for ${S.reqs.reduce((a: number, q: any) => a + q.seats, 0)} seats.${tail}`; }
    case 'delivery': { let have = 0, req = 0, stop = 0; for (const c of S.contracts as Contract[]) if (!c.terminated) { const k = coverage(c); have += Math.min(k.have, k.req); req += k.req; if (isStopped(c)) stop++; } return `${S.contracts.filter((c: Contract) => !c.terminated).length} contracts, ${req ? Math.round(have / req * 100) : 100}% of seats filled, ${Math.round(billed)} days billed so far this week.${stop ? ` ${stop} under stop-work.` : ''}`; }
    case 'finance': return `Cash ${Math.round(S.cash).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })}, receivables ${Math.round(S.ar || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })}. ${(S.arq || []).filter((x: any) => x.due < S.day).length} invoices past due.${tail}`;
    case 'people': { const E = S.employees as Person[], low = E.filter(e => e.morale < 40).length; return `${E.length} people, average morale ${Math.round(E.reduce((a, e) => a + e.morale, 0) / Math.max(1, E.length))}. ${low} under 40. ${E.filter(e => e.assign === 'bench').length} on the bench.${tail}`; }
    case 'contracts': return `${S.contracts.filter((c: Contract) => !c.terminated).length} active contracts. ${S.contracts.filter((c: Contract) => !c.terminated && c.months - c.monthsDone <= 3).length} end within three months.${tail}`;
    case 'ops': return `${m.length} of us keeping the office running.${tail || ' Nothing is on fire.'}`;
  }
  let nd = 0, bn = 0; for (const e of S.employees as Person[]) { const x = (w[e.id] || {}) as any; if (x.nd && !x.wk) nd++; if (e.assign === 'bench') bn++; }
  return `${S.employees.length} people. ${Math.round(billed)} days billed so far this week, ${bn} on the bench, ${nd} with nothing assigned.`;
}
/** Say something in Relay. Returns an error or ''. */
export function sendChat(target: string, id: string, arg = ''): string {
  const S = G.S, cost = (id === 'status' || id === 'joke' || (id === 'news' && target.startsWith('e:'))) ? 0 : 1;
  if (target.startsWith('e:')) {
    const e = emp(target.slice(2)); if (!e) return 'They no longer work here.';
    if (cost) { const err = adminTask('Message', cost, 0); if (err) return err; }
    const f = first(e.name), tr = traitOf(e);
    if (id === 'praise') { const hook = praiseHook(e); dm(e, 'me', hook ? `Nice work on ${hook}, ${f}. I noticed.` : `Nice work lately, ${f}.`);
      if (!hook) dm(e, 'them', pickLine('praiseNo', e), 0.05);
      else if (fresh('p', e.id, 'pr', 7)) { lift(e, 1.5); dm(e, 'them', pickLine('praise', e), 0.05); } else dm(e, 'them', pickLine('praiseAgain', e), 0.05); }
    else if (id === 'checkin') { dm(e, 'me', `How are you doing, ${f}? Really.`); if (fresh('p', e.id, 'ci', 7)) lift(e, 0.5); dm(e, 'them', topGripe(e), 0.08); }
    else if (id === 'status') { dm(e, 'me', 'Where do things stand?'); dm(e, 'them', statusLine(e), 0.05); }
    else if (id === 'nudge') { dm(e, 'me', 'I need this moving faster. What can you close out this week?');
      if (fresh('p', e.id, 'nu', 14)) { (e as any).pu = S.day + 5; lift(e, tr === 'hothead' ? -2.5 : tr === 'ambitious' ? 0 : tr === 'perfectionist' ? -0.5 : -1); staffChanged(); dm(e, 'them', pickLine('nudge', e), 0.05); }
      else { lift(e, -1.5); dm(e, 'them', pickLine('nudgeAgain', e), 0.05); } }
    else if (id === 'news') { const s = stories()[+arg]; if (!s) return 'That story is no longer in the paper.'; dm(e, 'me', `From the Beltway Ledger: "${s.head}"`);
      const ok = fresh('p', e.id, 'nw', 7); if (ok) { lift(e, 0.3); if (tr === 'gossip') for (const x of S.employees.filter(x => x.assign === e.assign && x !== e).slice(0, 2)) lift(x, 0.2); }
      dm(e, 'them', [NEWS_KIND[s.kind], pickLine('news', e, arg)].filter(Boolean).join(' ') + (ok && tr === 'gossip' ? ' Already sent it to two people.' : ''), 0.1); }
    else if (id === 'joke') { dm(e, 'me', JOKES[Math.floor(h01('jk' + e.id + S.day + store().n) * JOKES.length)]);
      if (fresh('p', e.id, 'jk', 3)) { lift(e, tr === 'teamPlayer' || tr === 'gossip' || tr === 'mentor' ? 0.6 : tr === 'loner' ? 0 : tr === 'perfectionist' ? -0.2 : 0.3); dm(e, 'them', pickLine('joke', e), 0.05); } else dm(e, 'them', pickLine('jokeAgain', e), 0.05); }
    else return 'Nothing to say.';
    changed(); return '';
  }
  const ch = target.slice(2), m = channelMembers(ch); if (!m.length) return 'Nobody is in that channel.';
  if (cost) { const err = adminTask('Message', cost, 0); if (err) return err; }
  const me = S.player.name, say = (text: string) => post(ch, me, text, true);
  const answer = (k: string, n: number, extra = '') => { const used = new Set<string>(); voices(ch, n, k + arg).forEach((e, i) => { const a = LINES[k][traitOf(e)]; let ln = pickLine(k, e, arg); if (used.has(ln)) ln = a.find(x => !used.has(x)) || ''; if (!ln) return; used.add(ln); post(ch, e.name, (i === 0 && extra ? extra + ' ' : '') + ln, false, 0.05 + i * 0.07, e.id); }); };
  if (id === 'win') { const c = S.contracts.find(x => x.id === arg); if (!c || store().w[c.id]) return 'Already announced.'; store().w[c.id] = 1;
    say(`We won ${c.title}${buyer(c.office || c.agency) ? ' at ' + buyer(c.office || c.agency)!.short : ''}. Thank you to everyone who worked the capture and the proposal.`); for (const e of m) lift(e, 1); answer('win', Math.min(3, m.length)); log(`You announced the ${c.title} win in #${ch}. Morale +1 for ${m.length}.`, 'good'); }
  else if (id === 'status') { say('Status check: where are we this week?'); const l = org().lead.get(CH_WS[ch]) || voices(ch, 1, 'st')[0]; if (l) post(ch, l.name, channelStatus(ch), false, 0.06, l.id); }
  else if (id === 'nudge') { say('I need everyone heads-down this week. Close out what is open.');
    if (fresh('c', ch, 'nu', 14)) { for (const e of m) { (e as any).pu = S.day + 5; lift(e, traitOf(e) === 'hothead' ? -2 : -1); } staffChanged(); answer('nudge', Math.min(2, m.length)); }
    else { for (const e of m) lift(e, -1.5); answer('nudgeAgain', Math.min(2, m.length)); } }
  else if (id === 'news') { const s = stories()[+arg]; if (!s) return 'That story is no longer in the paper.'; say(`From the Beltway Ledger: "${s.head}" ${s.body}`);
    if (fresh('c', ch, 'nw', 7)) for (const e of m) lift(e, 0.3); answer('news', Math.min(3, m.length), NEWS_KIND[s.kind]); }
  else if (id === 'joke') { say(JOKES[Math.floor(h01('cj' + ch + S.day + store().n) * JOKES.length)]);
    if (fresh('c', ch, 'jk', 3)) { for (const e of m) lift(e, 0.2); answer('joke', Math.min(3, m.length)); } else answer('jokeAgain', Math.min(2, m.length)); }
  else return 'Nothing to say.';
  changed(); return '';
}

// ---------- replies to mail ----------
export interface ReplyOpt { id: string; label: string; note: string; dis?: string; go?: { t: string; who?: string[]; tg?: string; team?: string } }
interface Ctx { e: Person | null; office: string; co: string; c: Contract | null; k: string }
function ctxOf(m: SimMail): Ctx {
  const S = G.S, e = m.f.startsWith('e:') ? emp(m.f.slice(2)) : null, office = m.f.startsWith('o:') ? m.f.slice(2) : '', co = m.f.startsWith('p:') ? m.f.slice(2) : '';
  const d = m.doc ? docById(m.doc) : null, cid = m.c || d?.body?.c || '';
  return { e, office, co, c: cid ? S.contracts.find(x => x.id === cid) || null : null, k: m.t === 'att' ? m.k : m.t === 'del' ? (d?.body?.t || m.k || '') : m.t };
}
const MEET_FOR: Record<string, string> = { pipe: 'pipeline', fin: 'close', ctr: 'compliance', rec: 'recsync', port: 'portfolio' };
/** The other direct report best placed to pick up a follow-up. */
function deputy(not: string): Person | null { const O = org(); return G.S.employees.filter(e => !O.mgr.get(e.id) && e.id !== not && !e.assign.startsWith('c:') && e.assign !== 'bench').sort((a, b) => lvi(b) * 10 + b.skill - lvi(a) * 10 - a.skill)[0] || null; }
const pmOf = (c: Contract) => G.S.employees.filter(e => e.assign === 'c:' + c.id).sort((a, b) => (+(b.fn === 'pm') - +(a.fn === 'pm')) || lvi(b) * 10 + b.skill - lvi(a) * 10 - a.skill)[0] || null;
/** The replies this message offers. Each can be sent once; two replies per message at most. */
export function mailReplies(m: SimMail): ReplyOpt[] {
  if (m.t === 'inv' || m.t === 'me') return [];
  const S = G.S, x = ctxOf(m), used = new Set(((m.rp || []) as any[]).map(r => r[0])), out: ReplyOpt[] = [];
  if ((m.rp || []).length >= 2) return [];
  const add = (o: ReplyOpt) => { if (!used.has(o.id)) out.push(o); };
  if (m.f.startsWith('e:')) {
    const e = x.e; if (!e) return [];
    const f = first(e.name), W = m.t === 'wr' ? weekByDay(m.w) : null, rep = W && weekReport(W, e.id), idle = !!rep?.idle;
    add({ id: 'thank', label: m.t === 'wr' ? 'Thanks, good week' : 'Thanks, this is useful', note: idle ? `${f} did nothing useful. Thanks would ring hollow: no effect.` : peek('p', e.id, 'tk', 6) ? 'Morale +1. Once a week per person.' : `You thanked ${f} this week. Polite, no effect.` });
    if (m.t === 'wr' || m.t === 'del') add({ id: 'praise', label: 'Praise it in front of the team', note: idle ? 'Nothing to praise this week.' : peek('p', e.id, 'pk', 14) ? `1 energy. Morale +2.5 for ${f}, +0.3 for their team. Once every two weeks.` : `You did this for ${f} within two weeks. No effect.`, dis: idle ? 'Nothing to praise' : '' });
    add({ id: 'detail', label: m.t === 'wr' ? 'Walk me through it' : 'Send me the detail behind this', note: `Free. ${f} writes back within the hour.` });
    if (m.t === 'wr' || m.t === 'del') add({ id: 'push', label: idle ? 'This is not acceptable' : 'I expected more', note: peek('p', e.id, 'nu', 14) ? `Morale -2. ${f}'s output +5% for five days.` : `You leaned on ${f} within two weeks. Morale -2 and no extra output.` });
    if (m.t === 'wr' && idle && rep && (rep.rec.nd as number) && !(e as any).auto) add({ id: 'auto', label: 'Run your own work from now on', note: `Turns on self-direction for ${f}. They stop waiting to be handed work. Juniors decide worse than seniors.` });
    if (m.t === 'del') { const dp = deputy(e.id); if (dp) add({ id: 'delegate', label: `Have ${first(dp.name)} follow up`, note: `${dp.name} takes the actions from this and reports back in two days. 0.5 coaching points for them.` }); }
    const mt = m.t === 'del' ? (x.k === 'prog' && x.c ? { t: 'pmr', tg: x.c.id, who: [e.id] } : MEET_FOR[x.k] ? { t: MEET_FOR[x.k] } : { t: 'one', who: [e.id] }) : { t: 'one', who: [e.id] };
    add({ id: 'meet', label: mt.t === 'one' ? `Set up a one-on-one with ${f}` : 'Schedule a meeting about it', note: 'Opens Calendar with the meeting filled in.', go: mt });
    return out;
  }
  if (x.office) {
    const b = buyer(x.office), nm = sender(m.f, m.r === 'co' ? 'co' : '').name.split(' ')[0];
    add({ id: 'thank', label: x.k === 'kudos' ? 'Thank them for the letter' : 'Acknowledge and thank', note: (store().o[x.office] == null || S.day - store().o[x.office] >= 7) ? `Relationship with ${b?.short || 'the office'} +0.3. Once a week per office.` : 'You wrote to this office this week. Polite, no effect.' });
    if (x.k === 'kudos' && x.c) add({ id: 'share', label: 'Read it out to the contract team', note: `1 energy. Morale +1 for everyone on ${x.c.title}.` });
    if (x.k === 'cparsn' && x.c && m.cp <= 3) add({ id: 'dispute', label: 'Push back on the rating', note: `1 energy. A good relationship helps (yours is ${Math.round(rel(x.office))}). If ${nm} agrees to look again, the next ratings get +0.15 for 30 days. If not, relationship -1.` });
    if (x.c) add({ id: 'detail', label: x.k === 'mod' ? 'Ask what staffing they expect' : 'Ask what is behind it', note: `Free. ${nm} answers with the numbers they see.` });
    if (x.c) { const pm = pmOf(x.c); if (pm) add({ id: 'delegate', label: `Have ${first(pm.name)} answer`, note: `${pm.name} replies for the company. Relationship +0.2, and they like being trusted (morale +0.5).` }); }
    if (x.c) { const low = x.c.cpars.length && (x.c.avgCpars < 3 || x.c.cpars[x.c.cpars.length - 1] <= 2); add({ id: 'meet', label: x.k === 'cparsn' ? (low ? 'Schedule a corrective action review' : 'Schedule CPARS prep') : 'Schedule a customer check-in', note: 'Opens Calendar with the meeting filled in.', go: { t: x.k === 'cparsn' ? (low ? 'car' : 'cparsprep') : 'checkin', tg: x.c.id } }); }
    return out;
  }
  if (x.co) {
    add({ id: 'thank', label: 'Thanks, glad to have you on the team', note: (store().o['p:' + x.co] == null || S.day - store().o['p:' + x.co] >= 7) ? `Relationship with ${x.co} +0.5. Once a week per partner.` : 'You wrote to them this week. Polite, no effect.' });
    add({ id: 'detail', label: 'Ask what they need from us', note: 'Free. They write back within the hour.' });
    const bd = org().lead.get('bd') || G.S.employees.find(e => e.assign === 'bd'); if (bd) add({ id: 'delegate', label: `Have ${first(bd.name)} run the relationship`, note: `${bd.name} follows up for you. Relationship +0.3.` });
    add({ id: 'meet', label: 'Schedule a teaming call', note: 'Opens Calendar with the meeting filled in.', go: { t: 'teamcall', tg: x.co } });
    return out;
  }
  return out;
}
const SENT: Record<string, (m: SimMail, x: Ctx) => string> = {
  thank: (m, x) => x.e ? (m.t === 'wr' ? `Thanks, ${first(x.e.name)}. Good week. Keep it going.` : `Thanks, ${first(x.e.name)}. This is useful.`) : x.co ? 'Thank you. Glad to have you with us on this one.' : 'Thank you. Received, and I appreciate you sending it.',
  praise: (m, x) => `Copying the team: this is good work from ${x.e ? first(x.e.name) : 'the team'}, and I want everyone to see it.`,
  detail: (m, x) => x.e ? 'Walk me through this. What is behind the numbers, and what is in your way?' : x.co ? 'What do you need from us to make this work?' : m.k === 'mod' ? 'What staffing do you expect from us under the modification, and by when?' : 'Can you tell me what is behind this?',
  push: (m, x) => 'I expected more than this. Tell me what changes next week.',
  auto: (m, x) => 'You do not need to wait for me. Pick up the work in front of your team and run it. Tell me on Friday what you did.',
  delegate: (m, x) => 'Forwarding this. Please take the follow-up and tell me where it lands.',
  share: () => 'Thank you. I read your letter to the whole team this morning.',
  dispute: () => 'I would like to ask you to look at this rating again. Our records show the period differently, and I can walk you through them.',
};
/** The words you sent, for the thread. */
export function replyText(m: SimMail, id: string): string { const f = SENT[id]; return f ? f(m, ctxOf(m)) : ''; }
function followUp(m: SimMail, from: string, body: string, subj = '', days = 0) {
  const t = m.t === 'wr' ? undefined : m.th || m.id, S = G.S;
  sendMail({ t: 'note', f: from, th: t, s: subj || 'Re: your note', b: body, r: m.r, d: S.day + days, h: days ? 9 + h01(m.id + from) * 2 : Math.min(23, S.hour + 0.3 + h01(m.id) * 0.5), ...(m.c ? { c: m.c } : {}) });
}
function detailFrom(m: SimMail, x: Ctx): string {
  const S = G.S as any;
  if (x.e) {
    const e = x.e;
    if (m.t === 'wr') { const W = weekByDay(m.w), rep = W && weekReport(W, e.id); const blockers = topGripe(e).replace(/^.*?The thing dragging on me: /, 'What gets in my way: ').replace(/^Honestly\? Good\..*$/, 'Nothing is in my way.');
      return `${rep ? rep.lines.join(' ') : 'That week is archived.'}\n\nRight now\n${statusLine(e)}\n\nSince you asked\n${blockers}`; }
    const d = m.doc ? docById(m.doc) : null, b = d?.body || {};
    const more: Record<string, () => string> = {
      pipe: () => `The weighted number counts each pursuit at its win chance. ${b.top?.length ? `The biggest piece is ${b.top[0][0]} at ${b.top[0][3]}% with capture at ${b.top[0][4]}%.` : ''} ${b.ask?.length ? 'The asks on the last slide are what would move it most.' : 'Nothing is blocked on you right now.'}`,
      hr: () => `${b.fl || 0} people are close enough to the line that I would talk to them this month. ${b.low?.length ? `Start with ${b.low[0][0]}.` : ''} ${b.why?.length ? `The most common reason people gave for leaving: ${String(b.why[0][0]).toLowerCase()}.` : 'Nobody has left recently.'}`,
      ctr: () => `${b.end || 0} contracts end within three months and ${b.opt || 0} option decisions are due within 60 days. Backlog is what is left to bill on signed work.`,
      fin: () => `Operating income is revenue less direct labor, fringe, overhead, G&A and bid costs. Days sales outstanding is ${b.dso}: that is how long the government is taking to pay. ${b.late?.[0] ? `${b.late[0]} invoices are past due.` : 'Nothing is past due.'}`,
      rec: () => `${b.open || 0} contract seats are empty against ${b.bench || 0} people on the bench. We are onboarding ${b.load} against a capacity of ${b.bw}. ${b.load >= b.bw ? 'More hires right now would land badly.' : 'There is room to hire.'}`,
      prog: () => `${b.cov}% staffed with ${b.n} people, team morale ${b.mor}. ${b.risk?.length ? 'The risks on slide three are the ones I would act on.' : 'I have nothing to escalate.'}`,
      port: () => `${b.red} of ${b.n} contracts have a flag. The table is sorted so the ones that need you are at the top.`,
    };
    return `${(more[b.t] || (() => 'That is everything I have on it.'))()}\n\nRight now\n${statusLine(e)}`;
  }
  if (x.co) return `Mostly your time. A named point of contact on your side, your past performance write-ups by the end of next week, and a call before the RFP drops. Our relationship stands at ${Math.round(prel(x.co))}; teams that talk win more.`;
  const c = x.c; if (!c) return 'Nothing further on my side.';
  const cv = coverage(c), comp = (S.wr?.w || []).reduce((a: number, W: any) => a + (W.c?.[c.id]?.comp || 0), 0);
  if (m.k === 'mod') return `The modification brings the contract to ${cv.req} seats. You have ${cv.have.toFixed(1)} filled today (${Math.round(cv.cov * 100)}%). I expect the new seats staffed within 30 days. Empty seats will show in the next rating.`;
  return `What I see from here: ${Math.min(100, Math.round(cv.cov * 100))}% of seats filled, ${comp ? pl(comp, 'complaint') + ' in the last two months' : 'no complaints on file in the last two months'}, month ${c.monthsDone} of ${c.months}. ${cv.cov < 0.9 ? 'Staffing is what is holding the rating down.' : c.avgCpars >= 4 ? 'Keep doing what you are doing.' : 'Deliverable quality and responsiveness are what move it from here.'}`;
}
/** Send one of the replies a message offers. Returns an error or ''. */
export function sendReply(mailId: string, id: string): string {
  const m = mailById(mailId); if (!m) return 'That message is gone.';
  const opt = mailReplies(m).find(o => o.id === id); if (!opt) return 'You already sent that.'; if (opt.dis) return opt.dis;
  if (id === 'meet') return '';
  const S = G.S, x = ctxOf(m), st = store(), cost = id === 'praise' || id === 'share' || id === 'dispute' ? 1 : 0;
  if (cost) { const err = adminTask('Reply', cost, 0); if (err) return err; }
  let out = '';
  if (x.e) {
    const e = x.e, f = first(e.name), W = m.t === 'wr' ? weekByDay(m.w) : null, idle = !!(W && weekReport(W, e.id)?.idle);
    if (id === 'thank') { if (!idle && fresh('p', e.id, 'tk', 6)) { lift(e, 1); out = `Morale +1 for ${f}.`; } else out = idle ? `${f} knows they did nothing. No effect.` : 'No effect: you thanked them this week.'; }
    else if (id === 'praise') { if (fresh('p', e.id, 'pk', 14)) { lift(e, 2.5); const team = S.employees.filter(p => p.assign === e.assign && p !== e); for (const p of team) lift(p, 0.3); out = `Morale +2.5 for ${f}${team.length ? `, +0.3 for ${team.length} teammate${team.length === 1 ? '' : 's'}` : ''}.`; } else out = 'No effect: you praised them within two weeks.'; }
    else if (id === 'detail') { followUp(m, m.f, detailFrom(m, x), m.t === 'wr' ? 'Re: my weekly report' : 'Re: the detail you asked for'); out = `${f} is writing back.`; }
    else if (id === 'push') { const tr = traitOf(e), d = tr === 'hothead' ? -3 : tr === 'ambitious' ? -1 : -2; lift(e, d); if (fresh('p', e.id, 'nu', 14)) { (e as any).pu = S.day + 5; staffChanged(); out = `Morale ${sgn(d)} for ${f}. Output +5% for five days.`; } else out = `Morale ${sgn(d)} for ${f}. No extra output: you leaned on them recently.`;
      followUp(m, m.f, pickLine(st.p[e.id]?.nu === S.day ? 'nudge' : 'nudgeAgain', e), 'Re: understood'); }
    else if (id === 'auto') { (e as any).auto = 1; staffChanged(); lift(e, 1); out = `${f} is now self-directed. Morale +1.`; followUp(m, m.f, `Understood. I will stop waiting and pick up what the team needs. You will see it in Friday's report.`, 'Re: running my own work'); }
    else if (id === 'delegate') { const dp = deputy(e.id); if (!dp) return 'Nobody to hand it to.'; (dp as any).cp = ((dp as any).cp || 0) + 0.5; out = `${dp.name} has it. 0.5 coaching points for them.`;
      followUp(m, 'e:' + dp.id, `I went through ${f}'s ${m.t === 'del' ? 'numbers' : 'note'} with them. ${detailFrom(m, x).split('\n\n')[0]} I will keep an eye on it and flag anything that needs you.`, `Follow-up on ${f}'s deliverable`, 2); }
  } else if (x.office) {
    const b = buyer(x.office)?.short || 'the office', c = x.c;
    if (id === 'thank') { if (st.o[x.office] == null || S.day - st.o[x.office] >= 7) { st.o[x.office] = S.day; addRel(x.office, 0.3); out = `Relationship with ${b} +0.3 (now ${Math.round(rel(x.office))}).`; } else out = 'No effect: you wrote to this office this week.'; }
    else if (id === 'share' && c) { const team = S.employees.filter(p => p.assign === 'c:' + c.id); for (const p of team) lift(p, 1); out = `Morale +1 for ${team.length} people on ${c.title}.`; }
    else if (id === 'dispute' && c) { const ok = h01('dp' + m.id) < 0.2 + clamp(rel(x.office), 0, 100) / 200; if (ok) { liftCpars(c, 0.15); out = `They agreed to look again: +0.15 on ${c.title}'s CPARS score for 30 days.`; followUp(m, m.f, 'I reviewed your records. You have a point on the staffing dates. I will take that into account in the next assessment.', 'Re: rating review'); } else { addRel(x.office, -1); out = `They did not budge. Relationship with ${b} -1.`; followUp(m, m.f, 'I have looked again and the rating stands. The way to change it is in the next period, not in this letter.', 'Re: rating review'); } }
    else if (id === 'detail') { followUp(m, m.f, detailFrom(m, x), 'Re: your question'); out = 'They are writing back.'; }
    else if (id === 'delegate' && c) { const pm = pmOf(c); if (!pm) return 'Nobody on the contract to answer.'; addRel(x.office, 0.2); lift(pm, 0.5); out = `${pm.name} answered for you. Relationship with ${b} +0.2, morale +0.5 for ${first(pm.name)}.`; }
  } else if (x.co) {
    if (id === 'thank') { const k = 'p:' + x.co; if (st.o[k] == null || S.day - st.o[k] >= 7) { st.o[k] = S.day; addPrel(x.co, 0.5); out = `Relationship with ${x.co} +0.5 (now ${Math.round(prel(x.co))}).`; } else out = 'No effect: you wrote to them this week.'; }
    else if (id === 'detail') { followUp(m, m.f, detailFrom(m, x), 'Re: what we need'); out = 'They are writing back.'; }
    else if (id === 'delegate') { const bd = org().lead.get('bd') || S.employees.find(e => e.assign === 'bd'); if (!bd) return 'Nobody in BD to hand it to.'; addPrel(x.co, 0.3); out = `${bd.name} has the relationship. ${x.co} +0.3.`; }
  }
  (m.rp ||= []).push([id, S.day, Math.round(S.hour * 100) / 100, out]);
  changed(); return '';
}
/** Monthly tidy-up: forget cooldowns for people who left and wins long announced. */
export function pruneTalk() {
  const S = G.S as any, st = S.talk as TalkStore | undefined; if (!st || S.day % 30) return;
  const here = new Set(S.employees.map((e: Person) => e.id)); for (const id in st.p) if (!here.has(id)) delete st.p[id];
  const live = new Set(S.contracts.map((c: Contract) => c.id)); for (const id in st.w) if (!live.has(id)) delete st.w[id];
  for (const k in st.o) if (S.day - st.o[k] > 30) delete st.o[k];
}
