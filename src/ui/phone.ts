// @ts-nocheck
// GovCon Tycoon: GovPhone, the founder's smartphone. Away from your desk it is the whole dashboard; at the desk
// it slides up over the laptop (H). Home screen with an icon grid and a dock, plus Phone, Messages, Mail,
// Huddle (team chat), Calendar and Maps, and the phone-friendly desk apps rendered inside the device.
import { playQG, qgOff } from './quickgames';
import * as A from '../api';
import { UI } from './hooks';
import { APPS, PHONE_APPS, APP as DESK_APP, appBadge, comingUpEvents, setApp, deskOpen, renderDesk } from './desk';
import { PLACES } from '../config/city';
const { G, dateLabel, clockLabel, money, moneyShort } = A as any;
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const svg = (d, fill = false) => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${fill ? 'f' : ''}"><path d="${d}"/></svg>`;
const hashS = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const initials = (n: string) => String(n).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const hueOf = (s: string) => parseInt(hashS(s), 36) % 360;

// ---------- the phone's own apps ----------
const GLYPH = {
  phone: 'M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2a1 1 0 011-.25c1.1.37 2.3.57 3.6.57a1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1z',
  msgs: 'M12 3C6.5 3 2 6.6 2 11c0 2.4 1.3 4.6 3.4 6.1L4.6 21l4.3-2.3c1 .2 2 .3 3.1.3 5.5 0 10-3.6 10-8s-4.5-8-10-8z',
  mail: 'M3 6h18v13H3zM3 7l9 6.5L21 7',
  huddle: 'M3 4h13v9H8l-5 4zM9 16v1h8l4 3V8h-3',
  maps: 'M9 4L3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5zM9 4v13.5M15 6.5V20',
};
const COMM = [
  { id: 'phone', name: 'Phone', cls: 't-phone', fill: true },
  { id: 'msgs', name: 'Messages', cls: 't-msgs', fill: true },
  { id: 'mail', name: 'Mail', cls: 't-mail' },
  { id: 'huddle', name: 'Huddle', cls: 't-huddle' },
  { id: 'cal', name: 'Calendar', cls: 't-cal' },
  { id: 'maps', name: 'Maps', cls: 't-maps' },
];
const COMM_IDS = new Set(COMM.map(c => c.id));
const DOCK = ['phone', 'msgs', 'mail', 'huddle'];
// desk.ts and this module import each other: read its app list lazily, never at load time
let APP_BY_ID: Map<string, any> = null, GROUP_OF: Record<string, string> = null;
function appInfo() { if (!APP_BY_ID) { APP_BY_ID = new Map(APPS.filter(a => a.id).map(a => [a.id, a])); GROUP_OF = {}; let g = ''; for (const a of APPS) { if (a.g) g = a.g; else GROUP_OF[a.id] = g; } } }
const BIZ_P1 = ['dash', 'pipe', 'props', 'partners', 'offices', 'contracts', 'team', 'hire', 'fin', 'me'];
const BIZ_P2 = ['homes', 'rivals', 'ach', 'guide', 'log'];
const PAGES = [['cal', 'maps', ...BIZ_P1], BIZ_P2];
/** The order number keys 1 to 9 open, on the phone. */
export const PHONE_KEYS = [...DOCK, 'cal', 'maps', 'dash', 'pipe', 'props'];
const nameOf = (id: string) => { appInfo(); return (COMM.find(c => c.id === id) || APP_BY_ID.get(id) || { name: id }).name; };

// ---------- state: UI state here, game-facing state saved in G.S.phone ----------
const P = { open: false, app: '', page: 0, wasPhone: false, sub: {} as Record<string, any>, call: null as any, lastHome: '', lastApp: '', lastKey: '', anim: 0, tab: 'contacts', dial: '', q: '', mapq: '' };
function store() {
  const S = G.S as any;
  const p = S.phone ||= {};
  p.seen ||= {}; p.msgs ||= []; p.names ||= {}; p.read ||= {}; p.arch ||= {}; p.done ||= {}; p.recents ||= []; p.hread ||= {}; p.kudos ||= {}; p.tread ||= {}; p.calls ||= {};
  return p;
}
export const phoneOverlay = () => P.open;
/** Leaving the desk puts the phone away: it opens on the home screen next time. */
export function phoneAway() { P.wasPhone = false; P.open = false; P.call = null; }
export const phoneVisible = () => !!document.getElementById('phone') && !document.getElementById('phone').hidden;
/** Is a desk app (rendered into #pane) open inside the phone? */
export const phonePaneShown = () => P.app !== '' && !COMM_IDS.has(P.app);
const isPhone = () => { const sc = G.S && G.S.scene; return !!sc && sc !== 'apartment' && sc !== 'office'; };

// ---------- contacts and calls ----------
const FRIENDS = ['Jordan Reyes', 'Sam Okafor', 'Taylor Brooks', 'Casey Lindqvist', 'Morgan Adeyemi', 'Riley Chen'];
const friendName = () => FRIENDS[parseInt(hashS(G.S.player.company || 'x'), 36) % FRIENDS.length];
type Contact = { id: string; name: string; sub: string; grp: string; cost: string; call: () => string; done?: string };
function contacts(): Contact[] {
  const S = G.S as any, out: Contact[] = [], st = store(), ACT = A.BALANCE.actions;
  const once = (k: string, why: string) => st.calls[k] === S.day ? why : '';
  for (const p of A.myLife().ppl) {
    if (p.rel === 'kid' && S.day - (p.born ?? -9999) < 365 * 4) continue;
    const bd = A.birthdaysToday().includes(p);
    out.push({ id: 'f:' + p.id, name: p.name, sub: `${p.rel === 'partner' ? A.STATUS_NAME[A.lifeStatus()] : A.REL_NAME[p.rel]} · ${A.bondWord(p.bond).toLowerCase()}${bd ? ' · birthday today' : ''}`, grp: 'Family and friends', cost: '2 energy · 30 min',
      call: () => A.doAction('life', p.id + '|call') });
  }
  for (const p of A.PRIME_PROFILES) {
    const r = A.prel(p.co), known = S.partners?.[p.co];
    out.push({ id: 'p:' + p.co, name: p.exec, sub: `${p.title}, ${p.co} · ${A.tierOf(r).name}${known ? '' : ' (cold call)'}`, grp: 'Partners', cost: `${A.PARTNER_OUTINGS.call.e} energy · ${A.PARTNER_OUTINGS.call.h}h`,
      call: () => A.doAction('partner', p.co + '|call') });
  }
  const C = A.BALANCE.capture;
  const offs = Object.entries(S.relations || {}).filter(([, v]) => v >= 3).sort((a, b) => b[1] - a[1]).slice(0, 30);
  for (const [id, r] of offs) {
    const b = A.buyer(id); if (!b) continue;
    const o = S.opps.find(x => x.tracked && x.office === id && (!x.lastMeet || S.day - x.lastMeet >= C.meetCooldown));
    out.push({ id: 'o:' + id, name: b.short + ' program office', sub: `${b.name} · relationship ${Math.round(r)}${o ? ' · about ' + o.title : ''}`, grp: 'Customers',
      cost: o ? `${ACT.zoom.e} energy · ${ACT.zoom.h}h` : '4 energy · 30 min',
      call: () => {
        if (r < C.meetMinRel) return `Voicemail. Nobody at ${b.short} knows you well enough to pick up yet.`;
        if (o) return A.doAction('zoom', o.id);
        const w = once('o:' + id, `You already called ${b.short} today.`); if (w) return w;
        const e = A.adminTask('Customer check-in call', 4, 0.5); if (e) return e;
        st.calls['o:' + id] = S.day; A.addRel(id, 1.5); A.log(`A quick check-in call with ${b.short}. They remember you.`); return '';
      } });
  }
  const staff = S.employees.slice().sort((a, b) => (A.LEVELS?.indexOf?.(b.level) ?? 0) - (A.LEVELS?.indexOf?.(a.level) ?? 0) || a.morale - b.morale).slice(0, 60);
  for (const e of staff) out.push({ id: 'e:' + e.id, name: e.name, sub: `${A.titleOf(e)} · morale ${Math.round(e.morale)}`, grp: 'Team', cost: `${ACT.talk.e} energy · ${Math.round(ACT.talk.h * 60)} min`,
    call: () => { const w = once('e:' + e.id, `You already talked to ${e.name.split(' ')[0]} today.`); if (w) return w; const r = A.doAction('talk', e.id); if (!r) st.calls['e:' + e.id] = S.day; return r; },
    done: `You checked in with ${e.name.split(' ')[0]}. Morale up.` });
  return out;
}
function startCall(id: string) {
  const c = contacts().find(x => x.id === id); if (!c) return;
  const S = G.S, logTop = S.log[0];
  P.call = { id, name: c.name, sub: c.sub, st: 'ring', t0: performance.now(), msg: '' };
  P.app = 'phone'; renderPhone(true);
  setTimeout(() => {
    if (!P.call || P.call.id !== id) return;
    const err = c.call();
    const st = store(); st.recents.unshift({ id, name: c.name, d: S.day, h: S.hour, ok: !err }); st.recents.length = Math.min(st.recents.length, 30);
    if (err) { P.call.st = 'fail'; P.call.msg = err; }
    else { P.call.st = 'live'; P.call.t0 = performance.now(); P.call.msg = c.done || (S.log[0] !== logTop ? S.log[0].text : 'Good call.'); }
    UI.afterAction ? UI.afterAction() : renderDesk(); renderPhone(true);
  }, 1300);
}
function endCall() { P.call = null; renderPhone(true); focusFirst(); }
let callTimer = 0;
function tickCall() {
  const el = document.querySelector('#phone .ctime'); if (!P.call || !el) { clearInterval(callTimer); callTimer = 0; return; }
  if (P.call.st === 'live') { const s = Math.floor((performance.now() - P.call.t0) / 1000); el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
}

// ---------- messages: texts arrive from game events and stay in a saved history ----------
type Live = { key: string; t: string; name: string; text: string; replies?: { label: string; note?: string; run: () => string }[] };
const MOM_LINES = [
  'Did you eat lunch today? Real food, not coffee.', 'Your aunt asked what your company does again. I said "government things". Was that right?',
  'Proud of you. Call when you can.', 'Saw a story about defense contractors on the news. Is that you??', 'Remember to sleep. Love you.',
  'Dad wants to know if you need help with "the spreadsheets".', 'Sunday dinner? No pressure. (Some pressure.)',
];
function liveTexts(): Live[] {
  const S = G.S as any, out: Live[] = [], st = store(), dow = A.gameDate(S.day).getDay();
  for (const d of A.openDecisions()) {
    const p = A.profileOf(d.co);
    out.push({ key: 'dec:' + d.id, t: 'p:' + d.co, name: p ? `${p.exec} (${d.co})` : d.co, text: d.text,
      replies: d.options.map((o, i) => ({ label: o.label, note: o.note, run: () => { if ((d as any).kind === 'gala' && i === 0 && !qgOff() && S.energy >= 25) { playQG('room', d.title, m => { const r = A.decide(d.id, 0, m); if (r) A.toast(r, 'bad'); }); return ''; } return A.adminTask('Partner call', o.cost ? o.cost[0] : 5, o.cost ? o.cost[1] : 0.5) || A.decide(d.id, i); } })) });
  }
  for (const i of A.openIssues()) {
    const eid = i.data?.eid || i.data?.a, e = S.employees.find(x => x.id === eid);
    out.push({ key: 'iss:' + i.id, t: e ? 'e:' + e.id : 'hr', name: e ? e.name : 'HR', text: i.text,
      replies: i.options.map((o, n) => ({ label: o.label, note: o.note, run: () => A.adminTask('Sorting out a people issue', 6, 1) || A.resolveIssue(i.id, n) })) });
  }
  const wk = Math.floor(S.day / 7);
  for (const e of S.employees.filter(x => x.morale < 30).sort((a, b) => a.morale - b.morale).slice(0, 3)) {
    out.push({ key: `mor:${e.id}:${wk}`, t: 'e:' + e.id, name: e.name, text: e.morale < 15 ? 'Hey. Honestly, I am not sure this is working for me anymore. Can we talk?' : 'Got a few minutes this week? Some stuff on my mind.',
      replies: [{ label: 'Coffee tomorrow? My treat.', note: `One-on-one now: ${A.BALANCE.actions.talk.e} energy, morale up.`, run: () => A.doAction('talk', e.id) }, { label: 'Swamped this week, sorry.', note: 'No effect. They notice.', run: () => { e.morale = Math.max(0, e.morale - 2); A.changed(); return ''; } }] });
  }
  if (S.day > 1 && S.day % 4 === 1) {
    const big = S.log.find(l => l.day >= S.day - 4 && (l.kind === 'big' || /\bwon\b|award/i.test(l.text)));
    out.push({ key: 'mom:' + S.day, t: 'mom', name: 'Mom', text: big && /won|award/i.test(big.text) ? 'Did you win something?? Your LinkedIn post made it to the family group chat. So proud!' : MOM_LINES[S.day % MOM_LINES.length],
      replies: [{ label: 'Love you! Call you this weekend.', run: () => '' }, { label: 'Call now?', note: 'Opens a call (30 min).', run: () => { const m = A.myLife().ppl.find((x: any) => x.rel === 'mom'); if (m) setTimeout(() => startCall('f:' + m.id), 50); return ''; } }] }); // the contact id is f:<person id>
  }
  if (dow === 5) {
    const f = friendName();
    out.push({ key: 'fr:' + S.day, t: 'friend', name: f, text: 'Drinks tonight? The usual place, 7ish. You have earned one.',
      replies: [{ label: 'I\'m in.', note: `${A.DRINKS_PLACE.name}, 7 PM. Show up and it eases burnout.`, run: () => { A.drinksAnswer(f, true); return ''; } }, { label: 'Can\'t tonight, work.', run: () => { A.drinksAnswer(f, false); return ''; } }] });
  }
  // the plan, after you said yes: where and when, a nudge that evening, and what happens if you never show
  A.drinksCheck();
  const dk = S.drinks;
  if (dk && dk.d === S.day && dk.st === 'yes') {
    out.push({ key: 'frok:' + S.day, t: 'friend', name: dk.f, text: `Perfect. ${A.DRINKS_PLACE.name} on 14th, 7 PM. I will grab a booth.` });
    if (S.hour >= 18) out.push({ key: 'frnow:' + S.day, t: 'friend', name: dk.f, text: S.hour >= 19.25 ? 'I am here. Booth in the back. You coming?' : 'Heading over soon. Still on?',
      replies: [{ label: 'On my way.', note: `Cab over now ($${A.DRINKS_CAB}), 2 hours, eases burnout. Or walk into ${A.DRINKS_PLACE.short} yourself.`, run: () => A.doAction('drinks', 'cab') }, { label: 'Sorry, stuck at work.', note: 'They will understand. Mostly.', run: () => { dk.st = 'no'; A.changed(); return ''; } }] });
  } else if (dk && dk.d >= S.day - 1 && dk.st === 'stood') out.push({ key: 'frstood:' + dk.d, t: 'friend', name: dk.f, text: 'Waited till 10. Guess the company won again. Next Friday?' });
  else if (dk && dk.d === S.day && dk.st === 'done') out.push({ key: 'frdone:' + dk.d, t: 'friend', name: dk.f, text: 'That was great. Same time next week. No excuses.' });
  // news from the log, texted by the people involved
  const byName = (t: string) => S.employees.find(e => t.includes(e.name));
  const bdLead = S.employees.filter(e => e.assign === 'bd' || e.assign === 'prop').sort((a, b) => b.skill - a.skill)[0];
  for (const l of S.log.slice(0, 40)) {
    if (l.day < S.day - 2) break;
    const k = 'log:' + hashS(l.day + l.text);
    if (/^WON|\bwon\b|awarded you/i.test(l.text) && (l.kind === 'good' || l.kind === 'big') && bdLead) out.push({ key: k, t: 'e:' + bdLead.id, name: bdLead.name, text: `We got it!! ${l.text.replace(/^WON:\s*/, '')}`,
      replies: [{ label: 'Huge. Thank the team for me.', run: () => '' }, { label: 'Drinks on me Friday.', note: `$${Math.max(100, S.employees.length * 25)}. Morale +2 for everyone.`, run: () => { const c = Math.max(100, S.employees.length * 25); if (S.cash < c) return 'Not enough cash.'; A.post(S, { d: S.day, a: 'personal', pl: -c, cash: -c, m: 'Team drinks after a win' }); for (const e of S.employees) e.morale = Math.min(100, e.morale + 2); A.changed(); return ''; } }] });
    else if (/now sees you as a/.test(l.text)) { const co = A.PRIME_PROFILES.find(p => l.text.startsWith(p.co)); if (co) out.push({ key: k, t: 'p:' + co.co, name: `${co.exec} (${co.co})`, text: `Enjoyed working with your team lately. Let's keep it going. Lunch soon?`, replies: [{ label: 'Absolutely. I will set it up.', run: () => '' }] }); }
    else if (/accepted your offer|joined the company|starts? (on )?Monday/i.test(l.text)) { const e = byName(l.text); if (e) out.push({ key: k, t: 'e:' + e.id, name: e.name, text: 'Thanks so much for the offer. Really excited to get started!', replies: [{ label: 'Welcome aboard!', run: () => { e.morale = Math.min(100, e.morale + 2); return ''; } }] }); }
  }
  if (!st.welcome) {
    st.welcome = 1;
    const best = A.PRIME_PROFILES.slice().sort((a, b) => A.prel(b.co) - A.prel(a.co))[0];
    if (best && A.prel(best.co) > 10) out.push({ key: 'w:p', t: 'p:' + best.co, name: `${best.exec} (${best.co})`, text: 'Good catching up last time. Keep me posted on anything in our lane.' });
    out.push({ key: 'w:mom', t: 'mom', name: 'Mom', text: MOM_LINES[2] });
  }
  if (S.story && (UI as any).storyTexts) out.push(...(UI as any).storyTexts());
  if ((UI as any).itTexts) out.push(...(UI as any).itTexts());
  if ((S.wb?.burn || 0) >= 60) out.push({ key: 'burn:' + wk, t: 'friend', name: friendName(), text: 'You have gone quiet. Everything ok? Do not let the company eat you alive.' });
  return out;
}
const notes: { app: string; title: string; text: string; go?: string }[] = [];
function ingest() {
  const S = G.S, st = store(), live = liveTexts();
  for (const m of live) {
    if (st.seen[m.key]) continue;
    st.seen[m.key] = S.day; st.names[m.t] = m.name;
    st.msgs.push({ t: m.t, k: m.key, from: 'them', text: m.text, d: S.day, h: S.hour });
    if (P.wasPhone || P.open) notify('msgs', m.name, m.text, 't:' + m.t);
  }
  if (st.msgs.length > 240) st.msgs.splice(0, st.msgs.length - 240);
  const ks = Object.keys(st.seen); if (ks.length > 400) for (const k of ks.slice(0, ks.length - 300)) delete st.seen[k];
  return live;
}
function threads() {
  const st = store(), by = new Map<string, any>();
  for (let i = st.msgs.length - 1; i >= 0; i--) { const m = st.msgs[i]; if (!by.has(m.t)) by.set(m.t, { t: m.t, last: m, unread: 0 }); }
  for (const m of st.msgs) if (m.from === 'them' && (m.d * 24 + m.h) > (st.tread[m.t] ?? -1)) { const th = by.get(m.t); if (th) th.unread++; }
  return [...by.values()];
}
const msgUnread = () => threads().reduce((a, t) => a + (t.unread ? 1 : 0), 0);

// ---------- mail: built from the log, weekly reports, open RFPs and the back office ----------
type Mail = { id: string; from: string; subj: string; body: string; d: number; tag: string; app?: string };
const MAIL_RULES: [RegExp, string, string, string][] = [
  [/\b(you won|won the|awarded|award(ed)? to you|task order award)/i, 'Contracting Officer', 'Award notice', 'contracts'],
  [/\b(lost|debrief|not selected|unsuccessful)\b/i, 'Contracting Officer', 'Notice to unsuccessful offeror', 'pipe'],
  [/\b(RFP|sources sought|solicitation|forecast|industry day)\b/i, 'Contract Opportunities', 'Opportunity update', 'pipe'],
  [/\b(CPARS|cure notice|letter of concern|option year|stop-work|terminat)/i, 'Contracting Officer', 'Contract administration', 'contracts'],
  [/\b(teaming|prime|partner|mentor|invest)/i, 'Partner desk', 'Teaming', 'partners'],
  [/\b(hired|accepted your offer|declined your offer|applicant|requisition|quit|resigned|promot|counteroffer|onboard)/i, 'HR', 'People update', 'team'],
  [/\b(payroll|invoice|loan|factoring|credit line|paid|rent|statement|cash)\b/i, 'Finance', 'Finance update', 'fin'],
  [/\b(proposal|submitted|color team|orals)\b/i, 'Proposal center', 'Proposal update', 'props'],
];
let MAIL_KEY = '', MAIL_CACHE: Mail[] = [];
function mails(): Mail[] {
  const S = G.S as any, reps = S.reports || [], key = `${S.log.length}|${S.log[0]?.text}|${S.day}|${reps.length}|${S.opps.length}|${S.story ? S.story.log.length : 0}`;
  if (key === MAIL_KEY) return MAIL_CACHE;
  const out: Mail[] = [];
  for (const l of S.log) {
    const r = MAIL_RULES.find(([re]) => re.test(l.text)); if (!r) continue;
    const subj = `${r[2]}: ${l.text.replace(/\.\s.*$/, '').slice(0, 70)}`;
    out.push({ id: 'l' + hashS(l.day + l.text), from: r[1], subj, body: l.text, d: l.day, tag: l.kind, app: r[3] });
  }
  for (const rp of reps) out.push({ id: 'r' + rp.day, from: 'Operations', subj: `Weekly team report, ${A.reportLabel(rp).replace(/^Week/, 'week')}`, d: rp.day, tag: '', app: 'team',
    body: rp.sections.map(s => `${s.title}\n${s.lines.join(' ')}`).join('\n\n') });
  const said = out.map(m => m.body).join('\n');
  for (const o of S.opps) if (o.tracked && o.stage === 'rfp' && !said.includes(o.title)) out.push({ id: 'o' + o.id, from: 'Contract Opportunities', subj: `Solicitation posted: ${o.title}`, d: Math.min(S.day, o.rfpDay || S.day), tag: 'big', app: 'pipe',
    body: `${A.buyer(o.office)?.name || ''} released the RFP for ${o.title}. Proposals are due ${dateLabel(o.due, { month: 'long', day: 'numeric' })} (${o.due - S.day} days). Value: ${o.tier === 'vehicle' ? 'vehicle' : moneyShort(o.value)}. Set-aside: ${o.setAside === 'F&O' ? 'full and open' : o.setAside}.` });
  for (const c of A.choresDue()) out.push({ id: 'c' + c.c.id + c.since, from: 'Back office', subj: `Waiting on you: ${c.c.name}`, d: c.since, tag: c.overdue > 3 ? 'bad' : '', app: 'team',
    body: `${c.c.name} is due${c.overdue > 0 ? ` and ${c.overdue} days overdue` : ''}. It takes about ${c.e} energy and ${c.h} hours at your laptop, or outsource it from the Team app.` });
  if (S.story && (UI as any).storyMails) out.push(...(UI as any).storyMails());
  out.sort((a, b) => b.d - a.d);
  MAIL_KEY = key; MAIL_CACHE = out.slice(0, 160); return MAIL_CACHE;
}
const mailUnread = () => { const st = store(); firstRun(st); return mails().filter(m => !st.read[m.id] && !st.arch[m.id]).length; };

// The first time the phone is used on a save, older mail counts as read and a few texts are waiting.
function firstRun(st) {
  if (st.init) return; st.init = 1;
  const S = G.S as any;
  for (const m of mails()) if (m.d < S.day - 2) st.read[m.id] = 1;
}

// ---------- Huddle: team chat by department ----------
const CHANNELS = [
  { id: 'general', name: 'general', ws: '' }, { id: 'capture', name: 'capture', ws: 'bd' }, { id: 'proposals', name: 'proposals', ws: 'prop' },
  { id: 'delivery', name: 'delivery', ws: 'c:' }, { id: 'recruiting', name: 'recruiting', ws: 'recruit' }, { id: 'people', name: 'people-ops', ws: 'hr' },
  { id: 'finance', name: 'finance', ws: 'finance' }, { id: 'contracts', name: 'contracts', ws: 'contracts' }, { id: 'ops', name: 'ops-and-it', ws: 'ops' },
];
const SEC_CH = { 'Capture and BD': 'capture', 'Proposals': 'proposals', 'Recruiting': 'recruiting', 'HR': 'people', 'Finance': 'finance', 'Contracts and compliance': 'contracts', 'Operations': 'ops', 'Contract delivery': 'delivery', 'Outsourced and COO': 'general', 'You': 'general', 'Back office': 'ops', 'Program management': 'delivery' };
const members = (ch) => { const c = CHANNELS.find(x => x.id === ch); const S = G.S; if (!c || !c.ws) return S.employees; return S.employees.filter(e => c.ws === 'c:' ? String(e.assign).startsWith('c:') : e.assign === c.ws || (e.areas || []).includes(c.ws)); };
let HUD_KEY = '', HUD_CACHE: Record<string, any[]> = {};
function huddle() {
  const S = G.S as any, reps = S.reports || [], key = `${S.log.length}|${S.log[0]?.text}|${S.day}|${Math.floor(S.hour)}|${reps.length}|${S.employees.length}|${S.talk?.n || 0}`;
  if (key === HUD_KEY) return HUD_CACHE;
  const out: Record<string, any[]> = {}; for (const c of CHANNELS) out[c.id] = [];
  const lead = (ch) => { const m = members(ch); return m.length ? m.slice().sort((a, b) => b.skill - a.skill)[0].name : 'Ops bot'; };
  for (const rp of reps) for (const s of rp.sections) {
    const ch = SEC_CH[s.title] || 'general', who = s.people?.[0]?.name || lead(ch);
    out[ch].push({ id: `r${rp.day}${s.title}`, who, text: `Weekly update: ${s.lines.join(' ')}`, d: rp.day });
  }
  try { for (const t of A.teamWeek()) { const ch = SEC_CH[t.team] || 'general'; out[ch].push({ id: `w${S.day}${t.team}`, who: lead(ch), text: `Status so far this week: ${t.text}`, d: S.day, live: true }); } } catch {}
  for (const l of S.log.slice(0, 120)) {
    let ch = '';
    if (/\b(hired|joined|quit|resigned|promot|friends|feud|onboard|accepted your offer|left the company|birthday|team social)/i.test(l.text)) ch = 'general';
    else if (/\b(CPARS|cure notice|option year|stop-work|staffed|seat)/i.test(l.text)) ch = 'delivery';
    else if (/\b(won|award|lost|debrief)\b/i.test(l.text)) ch = 'capture';
    else if (/\b(proposal|color team|submitted|orals)\b/i.test(l.text)) ch = 'proposals';
    if (!ch) continue;
    out[ch].push({ id: 'l' + hashS(l.day + l.text), who: ch === 'general' ? 'HR bot' : lead(ch), text: l.text, d: l.day, bot: ch === 'general' });
  }
  for (const p of (S.phone?.cposts || [])) if (out[p.ch]) out[p.ch].push(p); // what you and your people said in the channel (src/sim/talk.ts)
  chatter(out, lead);
  for (const k in out) out[k].sort((a, b) => a.d - b.d || (a.h || 0) - (b.h || 0));
  HUD_KEY = key; HUD_CACHE = out; return out;
}
// Today's chatter: status lines about the real work each team is doing, posted by people on that team.
const SMALLTALK = ['Coffee machine on 3 is fixed. You are welcome.', 'Whoever left donuts in the kitchen: hero.', 'Reminder: timesheets by Friday noon, please.', 'Anyone else\'s VPN acting up this morning?',
  'Happy birthday to our favorite spreadsheet wizard!', 'Fire drill at 2 PM. Take your laptops.', 'Lunch order going in at 11:45 if anyone wants in.', 'Parking garage is full again, heads up.'];
function chatter(out: Record<string, any[]>, lead: (ch: string) => string) {
  const S = G.S as any, d = S.day, pick = <T,>(a: T[], salt: number) => a[(d * 7 + salt) % a.length];
  const who = (ch: string, salt: number) => { const m = members(ch); return m.length ? m[(d + salt) % m.length].name : ''; };
  const post = (ch: string, w: string, text: string, h: number) => { if (!w) return; const early = h > S.hour; out[ch].push({ id: `c${early ? d - 1 : d}${ch}${h}`, who: w, text, d: early ? d - 1 : d, h }); };
  const tr = S.opps.filter(o => o.tracked);
  if (tr.length) { const o = pick(tr, 1); post('capture', who('capture', 1), `${o.title} (${A.buyer(o.office)?.short || ''}): capture at ${Math.round(o.capture)}%. ${o.stage === 'rfp' ? `RFP is out, due ${dateLabel(o.due, { month: 'short', day: 'numeric' })}.` : o.stage === 'sources' ? 'Sources sought is out. Want us to answer it?' : 'Still in forecast. Setting up a customer meeting.'}`, 9.5); }
  const pr = S.props.filter(p => !p.submitted);
  if (pr.length) { const p = pick(pr, 2); post('proposals', who('proposals', 2), `${p.opp.title} draft is at ${Math.round(p.progress)}%. ${p.progress >= 100 ? 'Ready to submit when you are.' : 'Pink team soon?'}`, 10.25); }
  const cs = S.contracts.filter(c => !c.terminated);
  if (cs.length) { const c = pick(cs, 3), cv = A.coverage(c); post('delivery', who('delivery', 3), `${c.title}: ${cv.have.toFixed(1)} of ${cv.req} seats covered. ${cv.cov >= 0.95 ? 'Customer seems happy with the team.' : 'We are stretched thin here, need another body.'}`, 11); }
  const apps = S.reqs.reduce((a, r) => a + r.applicants.length, 0);
  if (S.reqs.length) post('recruiting', who('recruiting', 4), `${S.reqs.length} open req${S.reqs.length > 1 ? 's' : ''}, ${apps} applicant${apps === 1 ? '' : 's'} waiting on interviews.`, 9);
  const mor = Math.round(S.employees.reduce((a, e) => a + e.morale, 0) / Math.max(1, S.employees.length));
  post('people', who('people', 5), `Pulse check: average morale is ${mor}. ${mor >= 65 ? 'People are in a good place.' : 'A few folks are feeling it. Worth a check-in.'}`, 13);
  post('finance', who('finance', 6), `Cash ${moneyShort(S.cash)}, ${moneyShort(S.ar || 0)} in receivables. ${S.cash > 0 ? 'Next payroll is covered.' : 'We are drawing on the line.'}`, 14);
  post('general', who('general', 7) || lead('general'), pick(SMALLTALK, 0), 8.5);
}
function chanUnread(ch) { const st = store(), posts = huddle()[ch] || []; const last = st.hread[ch]; if (!posts.length) return 0; if (!last) return Math.min(posts.length, 9); const i = posts.findIndex(p => p.id === last); return i < 0 ? Math.min(posts.length, 9) : posts.length - 1 - i; }
const huddleUnread = () => G.S.employees.length ? CHANNELS.reduce((a, c) => a + chanUnread(c.id), 0) : 0;

// ---------- notifications ----------
let noteT = 0;
function notify(app: string, title: string, text: string, go = '') {
  notes.push({ app, title, text, go }); if (notes.length > 2) notes.shift();
  if (P.app) { notes.length = 0; return; }   // inside an app the badge is enough: never cover its title and back button
  if (!noteT) showNote();
}
function hideNote() {
  notes.length = 0; clearTimeout(noteT); noteT = 0;
  const el = document.querySelector('#phone .pnote') as HTMLElement; if (el) { el.classList.remove('in'); el.hidden = true; }
}
function showNote() {
  const el = document.querySelector('#phone .pnote') as HTMLElement; const n = notes.shift();
  if (!el || !n || !phoneVisible()) { noteT = 0; notes.length = 0; return; }
  const c = COMM.find(x => x.id === n.app);
  el.innerHTML = `<span class="ptile sm ${c?.cls || ''}">${svg(GLYPH[n.app] || GLYPH.msgs, c?.fill)}</span><div><b>${esc(n.title)}</b><small>${esc(nameOf(n.app))} · now</small><p>${esc(n.text.slice(0, 110))}</p></div>`;
  el.dataset.go = n.go || 'open:' + n.app; el.classList.toggle('inapp', !!P.app); el.hidden = false; el.classList.remove('out'); void el.offsetWidth; el.classList.add('in');
  noteT = window.setTimeout(() => { el.classList.remove('in'); el.classList.add('out'); noteT = window.setTimeout(() => { el.hidden = true; noteT = 0; if (notes.length) showNote(); }, 320); }, P.app ? 2400 : 4200);
}
A.bus.on(e => {
  if (e.type !== 'log' || !G.S || !(P.wasPhone || P.open)) return;
  const r = MAIL_RULES.find(([re]) => re.test(e.text));
  if (r) notify('mail', r[1], e.text, 'open:mail');
});

// ---------- rendering ----------
function tile(id: string) {
  const c = COMM.find(x => x.id === id);
  if (id === 'cal') { const d = A.gameDate(G.S.day); return `<span class="ptile t-cal"><em>${d.toLocaleDateString('en-US', { weekday: 'short' })}</em><b>${d.getDate()}</b></span>`; }
  if (c) return `<span class="ptile ${c.cls}">${svg(GLYPH[id], c.fill)}</span>`;
  appInfo(); const a = APP_BY_ID.get(id); return `<span class="ptile t-${(GROUP_OF[id] || 'you').toLowerCase()}">${svg(a.ic)}</span>`;
}
function badgeOf(id: string) {
  if (id === 'msgs') return msgUnread();
  if (id === 'mail') return mailUnread();
  if (id === 'huddle') return huddleUnread();
  if (id === 'phone') return 0;
  if (COMM_IDS.has(id)) return 0;
  const b = appBadge(id); return b.hot ? b.n : 0;
}
function icon(id: string, i: number, inDock = false) {
  const n = badgeOf(id), name = nameOf(id), laptop = P.open && !COMM_IDS.has(id);
  return `<button class="picon" role="gridcell" data-pk="open" data-v="${id}" data-ix="${i}" tabindex="-1" aria-label="${esc(name)}${n ? `, ${n} new` : ''}${laptop ? ' (opens on your laptop)' : ''}">${tile(id)}${n ? `<b class="pbadge">${n > 99 ? '99+' : n}</b>` : ''}${inDock ? '' : `<span>${esc(name)}</span>`}</button>`;
}
function homeHTML() {
  const S = G.S, d = A.gameDate(S.day);
  const up = (() => { try { return comingUpEvents()[0]; } catch { return null; } })();
  const widget = `<button class="pwidget" data-pk="open" data-v="cal" tabindex="-1" data-ix="w" aria-label="Today: open Calendar"><small>${d.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase()}</small><b>${d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}</b>
    <span class="pw-next">${up ? `<i></i>${esc(up.k)}<em>${esc(up.title)} · ${up.d === S.day ? 'today' : 'in ' + (up.d - S.day) + 'd'}</em>` : '<i></i>Nothing due in the next two weeks<em>Good time to find new work</em>'}</span>
    <span class="pw-row"><span>Cash <b>${moneyShort(S.cash)}</b></span><span>Energy <b>${Math.round(S.energy)}</b></span></span></button>`;
  let ix = 0;
  const pages = PAGES.map((pg, pi) => `<div class="ppage" role="grid" aria-label="Home screen page ${pi + 1}"><div role="row" class="pgrid">${pi === 0 ? widget : ''}${pg.map(id => icon(id, ix++)).join('')}</div></div>`).join('');
  return `<div class="ptrack" style="--pg:${P.page}">${pages}</div>
    <div class="pdots" role="tablist" aria-label="Home screen pages">${PAGES.map((_, i) => `<button role="tab" aria-selected="${P.page === i}" aria-label="Page ${i + 1}" data-pk="page" data-v="${i}" tabindex="-1" class="${P.page === i ? 'on' : ''}"></button>`).join('')}</div>
    <div class="pdock" role="grid" aria-label="Dock"><div role="row" class="pgrid">${DOCK.map(id => icon(id, ix++, true)).join('')}</div></div>`;
}
const when = (d: number, h?: number) => { const S = G.S; if (d === S.day) return h != null ? clockLabel(h) : 'Today'; if (d === S.day - 1) return 'Yesterday'; return S.day - d > 300 ? dateLabel(d, { month: 'short', year: '2-digit' }) : dateLabel(d, { month: 'short', day: 'numeric' }); };
const avatar = (name: string, cls = '') => `<span class="pav ${cls}" style="--h:${hueOf(name)}">${esc(initials(name))}</span>`;
const head = (title: string, back = 'Home', right = '') => `<header class="pah"><button class="pback" data-pk="back" aria-label="Back to ${esc(back)}">${svg('M15 5l-7 7 7 7')}<span>${esc(back)}</span></button><h1>${esc(title)}</h1>${right || '<span></span>'}</header>`;

const VIEWS = {
  phone() {
    if (P.call) {
      const c = P.call;
      return `<div class="pcall ${c.st}" role="dialog" aria-label="Call with ${esc(c.name)}">${avatar(c.name, 'xl')}<h1>${esc(c.name)}</h1><p class="ctime">${c.st === 'ring' ? 'calling…' : c.st === 'fail' ? 'call ended' : '0:00'}</p>
        ${c.msg ? `<p class="cmsg">${esc(c.msg)}</p>` : ''}
        <div class="cbtns">${[['mute', 'Mute', 'M12 3a3 3 0 013 3v6a3 3 0 01-6 0V6a3 3 0 013-3zM5 11a7 7 0 0014 0M12 18v3'], ['pad', 'Keypad', 'M6 5h.01M12 5h.01M18 5h.01M6 11h.01M12 11h.01M18 11h.01M6 17h.01M12 17h.01M18 17h.01'], ['spk', 'Speaker', 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11']].map(([k, n, ic]) => `<button class="cb ${P.sub['c' + k] ? 'on' : ''}" data-pk="ctog" data-v="${k}" aria-pressed="${!!P.sub['c' + k]}">${svg(ic)}<span>${n}</span></button>`).join('')}</div>
        <button class="cend" data-pk="end" aria-label="End call">${svg(GLYPH.phone, true)}</button></div>`;
    }
    const tabs = [['contacts', 'Contacts'], ['recents', 'Recents'], ['keypad', 'Keypad']];
    let body = '';
    if (P.tab === 'contacts') {
      const q = P.q.trim().toLowerCase(), cs = contacts().filter(c => !q || (c.name + ' ' + c.sub).toLowerCase().includes(q));
      const groups = [...new Set(cs.map(c => c.grp))];
      body = `<div class="psearch"><input type="search" data-pk="q" placeholder="Search contacts" value="${esc(P.q)}" aria-label="Search contacts"></div>` +
        (groups.length ? groups.map(g => `<h2 class="plh">${esc(g)}</h2><ul class="plist" role="list">${cs.filter(c => c.grp === g).map(c => `<li><button class="prow" data-pk="call" data-v="${esc(c.id)}" aria-label="Call ${esc(c.name)}, ${esc(c.cost)}">${avatar(c.name)}<span class="pmain"><b>${esc(c.name)}</b><small>${esc(c.sub)}</small></span><span class="pmeta">${esc(c.cost)}${svg(GLYPH.phone, true)}</span></button></li>`).join('')}</ul>`).join('') : '<p class="pempty">Nobody by that name.</p>');
    } else if (P.tab === 'recents') {
      const r = store().recents;
      body = r.length ? `<ul class="plist">${r.map(x => `<li><button class="prow" data-pk="call" data-v="${esc(x.id)}" aria-label="Call ${esc(x.name)} again">${avatar(x.name)}<span class="pmain"><b class="${x.ok ? '' : 'bad'}">${esc(x.name)}</b><small>${x.ok ? 'Outgoing' : 'No answer'}</small></span><span class="pmeta">${when(x.d, x.h)}</span></button></li>`).join('')}</ul>` : '<p class="pempty">No recent calls.</p>';
    } else {
      const keys = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['#', '']];
      body = `<div class="pdial"><output class="pnum" aria-live="polite">${esc(P.dial) || '&nbsp;'}</output><div class="pkeys" role="grid">${keys.map(([k, l]) => `<button class="pkey" data-pk="key" data-v="${k}" aria-label="${k}"><b>${k}</b><small>${l}</small></button>`).join('')}</div>
        <div class="pdrow"><span></span><button class="cend go" data-pk="dial" aria-label="Call ${esc(P.dial)}">${svg(GLYPH.phone, true)}</button>${P.dial ? `<button class="pdel" data-pk="key" data-v="del" aria-label="Delete">${svg('M9 5h11v14H9l-6-7zM12 9l6 6M18 9l-6 6')}</button>` : '<span></span>'}</div></div>`;
    }
    return head('Phone') + `<div class="pbody">${body}</div><nav class="ptabs" role="tablist" aria-label="Phone">${tabs.map(([k, n]) => `<button role="tab" aria-selected="${P.tab === k}" class="${P.tab === k ? 'on' : ''}" data-pk="tab" data-v="${k}">${n}</button>`).join('')}</nav>`;
  },
  msgs(live: Live[]) {
    const st = store(), t = P.sub.thread;
    if (t) {
      const name = st.names[t] || t, ms = st.msgs.filter(m => m.t === t);
      st.tread[t] = G.S.day * 24 + G.S.hour;
      const open = live.filter(l => l.t === t && l.replies && !st.done[l.key]);
      const bubbles = ms.map((m, i) => { const prev = ms[i - 1]; const stamp = !prev || prev.d !== m.d ? `<p class="pstamp">${when(m.d)}${m.d === G.S.day ? '' : ''} ${clockLabel(m.h)}</p>` : ''; return `${stamp}<p class="pbub ${m.from === 'me' ? 'me' : 'them'}">${esc(m.text)}</p>`; }).join('');
      const replies = open.length ? open.map(l => `<div class="preplies" role="group" aria-label="Quick replies">${l.replies.map((r, i) => `<button class="pchip" data-pk="reply" data-v="${esc(l.key)}|${i}" title="${esc(r.note || '')}">${esc(r.label)}${r.note ? `<small>${esc(r.note)}</small>` : ''}</button>`).join('')}</div>`).join('') : '<p class="pcompose" aria-hidden="true">Text message</p>';
      return head(name.replace(/ \(.*\)$/, ''), 'Messages', avatar(name, 'sm')) + `<div class="pbody pthread">${bubbles}</div><div class="pfoot">${replies}</div>`;
    }
    const th = threads();
    return head('Messages') + `<div class="pbody">${th.length ? `<ul class="plist">${th.map(x => `<li><button class="prow ${x.unread ? 'unread' : ''}" data-pk="thread" data-v="${esc(x.t)}">${avatar(st.names[x.t] || x.t)}<span class="pmain"><b>${esc((st.names[x.t] || x.t).replace(/ \(.*\)$/, ''))}</b><small>${x.last.from === 'me' ? 'You: ' : ''}${esc(x.last.text)}</small></span><span class="pmeta">${when(x.last.d, x.last.h)}${x.unread ? '<i class="pdot" aria-label="unread"></i>' : ''}</span></button></li>`).join('')}</ul>` : '<p class="pempty">No messages yet. Partners, staff, family and friends will text you here.</p>'}</div>`;
  },
  mail() {
    const st = store(), id = P.sub.mail;
    if (id) {
      const m = mails().find(x => x.id === id); if (!m) { P.sub.mail = ''; return VIEWS.mail(); }
      st.read[m.id] = 1;
      const ok = m.app && (PHONE_APPS.has(m.app) || P.open);
      return head('', 'Inbox', `<span class="pacts"><button data-pk="unread" data-v="${m.id}" aria-label="Mark unread">${svg('M3 6h18v13H3zM3 7l9 6.5L21 7')}</button><button data-pk="arch" data-v="${m.id}" aria-label="Archive">${svg('M3 4h18v4H3zM5 8v12h14V8M10 12h4')}</button></span>`) +
        `<div class="pbody pmail"><h2>${esc(m.subj)}</h2><div class="pfrom">${avatar(m.from)}<span><b>${esc(m.from)}</b><small>to me · ${dateLabel(m.d, { month: 'short', day: 'numeric', year: 'numeric' })}</small></span></div>
        ${m.body.split('\n\n').map(p => { const i = p.indexOf('\n'); return `<p>${i < 0 ? esc(p) : `<b>${esc(p.slice(0, i))}</b><br>${esc(p.slice(i + 1))}`}</p>`; }).join('')}
        ${ok ? `<button class="pbtn" data-pk="open" data-v="${m.app}">Open ${esc(nameOf(m.app))}</button>` : ''}</div>`;
    }
    const box = P.sub.box || 'inbox', list = mails().filter(m => box === 'inbox' ? !st.arch[m.id] : !!st.arch[m.id]);
    return head(box === 'inbox' ? 'Inbox' : 'Archive', 'Home', `<button class="plink" data-pk="box" data-v="${box === 'inbox' ? 'arch' : 'inbox'}">${box === 'inbox' ? 'Archive' : 'Inbox'}</button>`) +
      `<div class="pbody">${list.length ? `<ul class="plist mail">${list.slice(0, 80).map(m => `<li><button class="prow ${st.read[m.id] ? '' : 'unread'}" data-pk="mail" data-v="${m.id}"><span class="pmain"><b>${st.read[m.id] ? '' : '<i class="pdot"></i>'}${esc(m.from)}<em>${when(m.d)}</em></b><span class="psubj">${esc(m.subj)}</span><small>${esc(m.body.slice(0, 90))}</small></span></button></li>`).join('')}</ul>` : `<p class="pempty">${box === 'inbox' ? 'Inbox zero. Enjoy it while it lasts.' : 'Nothing archived.'}</p>`}</div>`;
  },
  huddle() {
    const S = G.S, st = store(), ch = P.sub.chan;
    if (!S.employees.length) return head('Huddle') + `<div class="pbody"><p class="pempty">It is just you in here. Hire people and your team's channels fill up with status updates and chatter.</p></div>`;
    if (ch) {
      const c = CHANNELS.find(x => x.id === ch), posts = huddle()[ch] || [], wk = Math.floor(S.day / 7), m = members(ch);
      if (posts.length) st.hread[ch] = posts[posts.length - 1].id;
      const given = st.kudos[ch] === wk;
      return head('#' + c.name, 'Huddle', `<small class="pmem">${m.length} member${m.length === 1 ? '' : 's'}</small>`) + `<div class="pbody pthread hud">${posts.length ? posts.slice(-60).map((p, i, a) => `${!a[i - 1] || a[i - 1].d !== p.d ? `<p class="pstamp">${when(p.d)}</p>` : ''}<div class="hpost">${avatar(p.who, p.bot ? 'bot' : 'sm')}<div><b>${esc(p.who)}</b>${p.live ? '<i class="plive">this week</i>' : ''}<p>${esc(p.text)}</p></div></div>`).join('') : '<p class="pempty">Quiet so far. Weekly reports and team news land here.</p>'}</div>
        <div class="pfoot"><div class="preplies"><button class="pchip" data-pk="kudos" data-v="${ch}" ${given || !m.length ? 'disabled' : ''}>${given ? 'You gave this team a shout-out this week' : `Give #${esc(c.name)} a shout-out`}<small>${given ? 'Once a week per channel.' : `1 energy. Morale +2 for ${m.length} ${m.length === 1 ? 'person' : 'people'}.`}</small></button></div></div>`;
    }
    const h = huddle();
    return head('Huddle') + `<div class="pbody"><p class="plh">Channels</p><ul class="plist">${CHANNELS.map(c => { const ps = h[c.id] || [], last = ps[ps.length - 1], n = chanUnread(c.id); return `<li><button class="prow ${n ? 'unread' : ''}" data-pk="chan" data-v="${c.id}"><span class="phash">#</span><span class="pmain"><b>${esc(c.name)}</b><small>${last ? esc(last.who + ': ' + last.text) : 'No posts yet'}</small></span><span class="pmeta">${last ? when(last.d) : ''}${n ? `<b class="pbadge in">${n}</b>` : ''}</span></button></li>`; }).join('')}</ul></div>`;
  },
  cal() {
    const S = G.S as any, ev = (() => { try { return comingUpEvents(); } catch { return []; } })(), s = A.sched ? A.sched() : null;
    const days = Array.from({ length: 7 }, (_, i) => S.day + i);
    const sel = P.sub.calDay ?? S.day;
    const today: any[] = [];
    if (sel === S.day) {
      if (s) today.push({ t: A.fmtHour(s.wake), k: 'Wake up', title: '', h: s.wake });
      if (S.busy) today.push({ t: clockLabel(S.busy.from), k: S.busy.label, title: `until ${clockLabel(S.busy.until)}`, now: true, h: S.busy.from });
      if (s) today.push({ t: A.fmtHour(s.bed), k: 'Bedtime', title: s.auto ? 'Auto bedtime is on' : '', h: s.bed < 12 ? s.bed + 24 : s.bed });
    }
    for (const m of (A as any).meetings().filter((m: any) => m.d === sel && m.st !== 'dec' && m.st !== 'miss').sort((a: any, b: any) => a.h - b.h))
      today.push({ t: clockLabel(m.h), k: (A as any).meetingTitle(m), title: [m.by && m.by !== 'you' ? (A as any).sender(m.by)?.name : '', m.st === 'inv' ? 'needs your answer' : ((A as any).STATUS_TEXT[m.st] || '').toLowerCase()].filter(Boolean).join(' · ').replace(/^./, (c: string) => c.toUpperCase()), h: m.h });
    today.sort((a: any, b: any) => (a.h ?? 0) - (b.h ?? 0));
    const evs = ev.filter(e => e.d === sel);
    const ok = (app) => PHONE_APPS.has(app) || P.open;
    return head(dateLabel(sel, { month: 'long', year: 'numeric' })) + `<div class="pbody pcal"><div class="pweek" role="tablist" aria-label="This week">${days.map(d => { const g = A.gameDate(d), has = ev.some(e => e.d === d); return `<button role="tab" aria-selected="${d === sel}" class="${d === sel ? 'on' : ''} ${d === S.day ? 'today' : ''}" data-pk="calday" data-v="${d}"><small>${g.toLocaleDateString('en-US', { weekday: 'narrow' })}</small><b>${g.getDate()}</b>${has ? '<i></i>' : ''}</button>`; }).join('')}</div>
      <h2 class="plh">${sel === S.day ? 'Today' : dateLabel(sel, { weekday: 'long', month: 'short', day: 'numeric' })}</h2>
      <ul class="pagenda">${today.map(x => `<li class="${x.now ? 'now' : ''}"><time>${esc(x.t)}</time><div><b>${esc(x.k)}</b>${x.title ? `<small>${esc(x.title)}</small>` : ''}</div></li>`).join('')}
      ${evs.map(e => `<li class="${e.hot ? 'hot' : ''}"><time>${e.hot ? 'Due' : 'All day'}</time>${ok(e.app) ? `<button data-pk="open" data-v="${e.app}">` : '<div>'}<b>${esc(e.k)}</b><small>${esc(e.title)}${e.pwin != null ? ` · ${e.pwin}% win` : ''}${e.value ? ' · ' + moneyShort(e.value) : ''}</small>${ok(e.app) ? '</button>' : '</div>'}</li>`).join('')}
      ${!today.length && !evs.length ? '<li class="empty"><div><small>Nothing scheduled.</small></div></li>' : ''}</ul>
      <h2 class="plh">After this week</h2><ul class="pagenda small">${ev.filter(e => e.d > S.day + 6).slice(0, 8).map(e => `<li><time>${dateLabel(e.d, { month: 'short', day: 'numeric' })}</time><div><b>${esc(e.k)}</b><small>${esc(e.title)}</small></div></li>`).join('') || '<li class="empty"><div><small>Nothing further out.</small></div></li>'}</ul></div>`;
  },
  maps() {
    const q = P.mapq.trim().toLowerCase();
    const KIND = { home: 'Home', office: 'Offices', tower: 'Contractor offices', agency: 'Federal agencies', fedcenter: 'Federal agencies', local: 'Local government', gym: 'Gyms and clubs', club: 'Gyms and clubs', coffee: 'Food and coffee', restaurant: 'Food and coffee', venue: 'Events and hotels', hotel: 'Events and hotels', golf: 'Sport', landmark: 'Sights', dealer: 'Cars' };
    const ps = PLACES.filter(p => !q || (p.name + ' ' + p.blurb).toLowerCase().includes(q));
    const groups = [...new Set(ps.map(p => KIND[p.kind] || 'Other'))];
    const away = A.away && A.away();
    return head('Maps') + `<div class="pbody pmaps"><div class="pmap" aria-hidden="true"><i class="pin"></i></div><div class="psearch"><input type="search" data-pk="mapq" placeholder="Search D.C. places" value="${esc(P.mapq)}" aria-label="Search places"></div>
      ${away ? '<p class="pempty">You are out of town. Directions work in D.C.</p>' : ''}
      ${groups.map(g => `<h2 class="plh">${esc(g)}</h2><ul class="plist">${ps.filter(p => (KIND[p.kind] || 'Other') === g).map(p => `<li><button class="prow" data-pk="gps" data-v="${p.id}" aria-label="Directions to ${esc(p.name)}"><span class="ppin">${svg('M12 2a7 7 0 00-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 00-7-7zm0 4a3 3 0 110 6 3 3 0 010-6z', true)}</span><span class="pmain"><b>${esc(p.name)}</b><small>${esc(p.blurb)}</small></span><span class="pmeta go">Go</span></button></li>`).join('')}</ul>`).join('')}</div>`;
  },
};

// ---------- the device ----------
function build() {
  let el = document.getElementById('phone');
  if (el) return el;
  el = document.createElement('div'); el.id = 'phone'; el.hidden = true;
  el.innerHTML = `<div class="pbk" data-pk="away" title="Put the phone away"></div>
    <div class="pdev" role="region" aria-label="GovPhone"><i class="pside pv1"></i><i class="pside pv2"></i><i class="pside pp"></i>
      <div class="pscr">
        <div class="psb" aria-hidden="true"><b class="pclock"></b><span class="pisl"></span><span class="pstat"><i class="psig"><i></i><i></i><i></i><i></i></i><span class="pbat"><i></i></span><small class="pbatp"></small></span></div>
        <div class="pnote" role="status" hidden data-pk="note"></div>
        <div class="phome"></div>
        <div class="papp" hidden><div class="pcomm"></div><div class="pbiz" hidden></div></div>
        <button class="phbar" data-pk="home" aria-label="Home screen (Esc)"><i></i></button>
      </div></div>
    <div class="pguide" aria-hidden="false"><button class="pexit" data-pk="away">Put the phone away <kbd>Esc</kbd></button><small>Swipe up or press Esc for the home screen. Press <kbd>H</kbd> any time to take the phone out.</small></div>`;
  document.getElementById('s-game').appendChild(el);
  el.addEventListener('click', onClick);
  el.addEventListener('input', ev => { const t = ev.target as HTMLInputElement; if (t.dataset.pk === 'q') { P.q = t.value; refreshKeepInput(t); } if (t.dataset.pk === 'mapq') { P.mapq = t.value; refreshKeepInput(t); } });
  swipe(el);
  return el;
}
function refreshKeepInput(t: HTMLInputElement) { const pos = t.selectionStart; renderPhone(true); const n = document.querySelector(`#phone input[data-pk="${t.dataset.pk}"]`) as HTMLInputElement; if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch {} } }
function swipe(el: HTMLElement) {
  let x0 = 0, y0 = 0, t0 = 0, on = false, fromEdge = false;
  el.querySelector('.pscr').addEventListener('pointerdown', (e: PointerEvent) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); x0 = e.clientX; y0 = e.clientY; t0 = performance.now(); on = true; fromEdge = e.clientX - r.left < 24; });
  el.querySelector('.pscr').addEventListener('pointerup', (e: PointerEvent) => {
    if (!on) return; on = false; const dx = e.clientX - x0, dy = e.clientY - y0, fast = performance.now() - t0 < 600;
    if (!fast) return;
    if (P.app === '' && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { setPage(P.page + (dx < 0 ? 1 : -1)); swallow(); }
    else if (P.app !== '' && fromEdge && dx > 60) { back(); swallow(); }
    else if (P.app !== '' && dy < -70 && y0 > (e.currentTarget as HTMLElement).getBoundingClientRect().bottom - 50) { goHome(); swallow(); }
  });
}
function swallow() { const f = (ev: Event) => { ev.stopPropagation(); ev.preventDefault(); }; addEventListener('click', f, { capture: true, once: true }); setTimeout(() => removeEventListener('click', f, { capture: true } as any), 50); }
function setPage(n: number) { const p = Math.max(0, Math.min(PAGES.length - 1, n)); if (p === P.page) return; P.page = p; renderPhone(true); }

/** Called from renderDesk: keep the device in step with where the player is. */
export function syncPhone() {
  const ph = isPhone(), el = build(), pane = document.getElementById('pane');
  if (ph && !P.wasPhone) { P.app = ''; P.page = 0; P.sub = {}; P.open = false; }
  P.wasPhone = ph;
  const show = ph || P.open;
  el.hidden = !show; el.classList.toggle('overlay', !ph && P.open);
  // In phone mode the desk apps render inside the device: move #pane in, and back out at the desk.
  const biz = el.querySelector('.pbiz');
  if (ph && pane.parentElement !== biz) biz.appendChild(pane);
  if (!ph && pane.parentElement === biz) document.querySelector('#s-game .desk').appendChild(pane);
  if (!show) return;
  if (P.app && !COMM_IDS.has(P.app) && ph && DESK_APP !== P.app && PHONE_APPS.has(DESK_APP)) P.app = DESK_APP;
  renderPhone();
}

export function renderPhone(force = false) {
  const el = build(); if (el.hidden && !force) return;
  const S = G.S; if (!S) return;
  const live = ingest();
  // status bar: cheap text updates, no re-render
  const pct = Math.max(0, Math.min(100, Math.round(S.energy / S.maxEnergy * 100)));
  const ck = clockLabel(S.hour).replace(/ (AM|PM)$/, '');
  const sb = el.querySelector('.psb') as HTMLElement;
  sb.querySelector('.pclock').textContent = ck; sb.querySelector('.pbatp').textContent = pct + '%';
  (sb.querySelector('.pbat i') as HTMLElement).style.width = pct + '%'; sb.classList.toggle('low', pct < 20);
  el.querySelector('.pscr').classList.toggle('dark', P.app === '' || (P.app === 'phone' && !!P.call));
  const home = el.querySelector('.phome') as HTMLElement, app = el.querySelector('.papp') as HTMLElement, comm = el.querySelector('.pcomm') as HTMLElement, biz = el.querySelector('.pbiz') as HTMLElement;
  const fk = focusKey(el);
  if (P.app === '') {
    const h = homeHTML();
    if (h !== P.lastHome || force) { home.innerHTML = h; P.lastHome = h; roving(home); }
    if (!P.anim) { home.hidden = false; app.hidden = true; }
  } else {
    if (!P.anim) { home.hidden = true; app.hidden = false; }
    app.classList.toggle('biz', !COMM_IDS.has(P.app));
    if (COMM_IDS.has(P.app)) {
      biz.hidden = true; comm.hidden = false;
      const h = VIEWS[P.app](live);
      if (h !== P.lastApp || force) { comm.innerHTML = h; P.lastApp = h; const t = comm.querySelector('.pthread'); if (t && P.lastKey !== P.app + P.sub.thread + P.sub.chan) t.scrollTop = t.scrollHeight; P.lastKey = P.app + (P.sub.thread || '') + (P.sub.chan || ''); }
      if (P.call && !callTimer) callTimer = window.setInterval(tickCall, 500);
    } else {
      comm.hidden = false; biz.hidden = false;
      const h = head(nameOf(P.app), 'Home', `<span class="pnote2">${isPhone() ? '' : ''}</span>`);
      if (h !== P.lastApp) { comm.innerHTML = h; P.lastApp = h; }
    }
  }
  restoreFocus(el, fk);
}
function focusKey(root: HTMLElement) {
  const a = document.activeElement as HTMLElement; if (!a || !root.contains(a)) return null;
  const pk = a.dataset.pk, v = a.dataset.v; if (!pk) return null;
  return [pk, v];
}
function restoreFocus(root: HTMLElement, k) {
  if (!k) return; const a = document.activeElement; if (a && root.contains(a) && a !== document.body) return;
  const n = [...root.querySelectorAll(`[data-pk="${k[0]}"]`)].find((x: HTMLElement) => x.dataset.v === k[1]) as HTMLElement;
  if (n && n.offsetParent) n.focus({ preventScroll: true });
}
// roving tabindex on the home grid: one tab stop for the icons, arrow keys move within
function roving(home: HTMLElement) {
  const ics = [...home.querySelectorAll('.ppage:nth-child(' + (P.page + 1) + ') [data-ix], .pdock [data-ix]')] as HTMLElement[];
  const cur = ics.find(x => x.dataset.ix === P.sub.ix) || ics[0]; if (cur) cur.tabIndex = 0;
  const dots = home.querySelector('.pdots button.on') as HTMLElement; if (dots) dots.tabIndex = 0;
}

// ---------- navigation ----------
function openApp(id: string, from?: HTMLElement) {
  if (!id) return;
  if (P.open && !COMM_IDS.has(id) && !isPhone()) { closeOverlay(); deskOpen(id); return; }
  if (!COMM_IDS.has(id)) { if (!PHONE_APPS.has(id)) { A.toast('That needs your laptop. Head to your desk at home or at the office.', 'bad'); return; } setApp(id); }
  P.sub = { ix: P.sub.ix }; P.app = id; P.lastApp = '';
  hideNote();
  const el = build(), app = el.querySelector('.papp') as HTMLElement, home = el.querySelector('.phome') as HTMLElement, scr = el.querySelector('.pscr').getBoundingClientRect();
  const r = from ? from.getBoundingClientRect() : null;
  app.style.setProperty('--ox', r ? `${r.left + r.width / 2 - scr.left}px` : '50%'); app.style.setProperty('--oy', r ? `${r.top + r.height / 2 - scr.top}px` : '50%');
  app.hidden = false; home.hidden = false; app.classList.remove('closing'); app.classList.add('opening'); home.classList.add('behind');
  clearTimeout(P.anim); P.anim = window.setTimeout(() => { P.anim = 0; app.classList.remove('opening'); home.classList.remove('behind'); home.hidden = true; }, 320);
  if (COMM_IDS.has(id)) renderPhone(true); else { renderDesk(); renderPhone(true); }
  const pane = document.getElementById('pane'); if (pane) pane.scrollTop = 0;
  setTimeout(focusFirst, 30);
}
export function goHome() {
  const el = build(), app = el.querySelector('.papp') as HTMLElement, home = el.querySelector('.phome') as HTMLElement;
  if (P.app === '') { setPage(0); return; }
  const was = P.app; P.app = ''; P.sub = { ix: P.sub.ix }; P.call = null; P.lastHome = '';
  home.hidden = false; app.hidden = false; app.classList.remove('opening'); app.classList.add('closing'); home.classList.add('return');
  clearTimeout(P.anim); P.anim = window.setTimeout(() => { P.anim = 0; app.classList.remove('closing'); home.classList.remove('return'); app.hidden = true; }, 260);
  renderPhone(true);
  const ix = [...el.querySelectorAll('.phome [data-pk="open"]')].find((x: HTMLElement) => x.dataset.v === was) as HTMLElement;
  setTimeout(() => (ix || el.querySelector('.phome [tabindex="0"]') as HTMLElement)?.focus(), 20);
}
function back() {
  const s = P.sub;
  if (P.app === 'phone' && P.call) { endCall(); return; }
  if (s.thread || s.mail || s.chan) { s.thread = s.mail = s.chan = ''; P.lastApp = ''; renderPhone(true); slide(); focusFirst(); return; }
  if (P.app === 'mail' && s.box === 'arch') { s.box = 'inbox'; renderPhone(true); return; }
  goHome();
}
function slide(dir = 'back') { const c = document.querySelector('#phone .pcomm') as HTMLElement; if (!c) return; c.classList.remove('slidein', 'slideback'); void c.offsetWidth; c.classList.add(dir === 'back' ? 'slideback' : 'slidein'); }
export function focusPhone() { focusFirst(); }
function focusFirst() {
  const el = document.getElementById('phone'); if (!el || el.hidden) return;
  if (P.app === '') { (el.querySelector('.phome [tabindex="0"]') as HTMLElement)?.focus(); return; }
  for (const q of ['.pcall [data-pk="end"]', '.pfoot [data-pk]:not([disabled])', '.pcomm .pbody button[data-pk]', '.pcomm .pbody [data-pk]', '.pbiz:not([hidden]) #pane button:not([disabled])', '.pcomm [data-pk="back"]']) {
    const t = el.querySelector(q) as HTMLElement; if (t && t.offsetParent) { t.focus({ preventScroll: true }); return; }
  }
}
export function openPhone(app = '') {
  if (!isPhone()) { P.open = true; }
  syncPhone();
  if (app) openApp(app); else if (P.app !== '') goHome(); else setTimeout(focusFirst, 20);
}
export function closeOverlay() {
  if (!P.open) return false; P.open = false; P.app = ''; P.call = null;
  const el = build(); el.classList.add('leaving');
  setTimeout(() => { el.classList.remove('leaving'); syncPhone(); (document.querySelector('#dock [tabindex="0"]') as HTMLElement)?.focus(); }, 220);
  return true;
}
function onClick(ev: MouseEvent) {
  const b = (ev.target as HTMLElement).closest('[data-pk]') as HTMLElement; if (!b || b.tagName === 'INPUT') return;
  const k = b.dataset.pk, v = b.dataset.v, st = store();
  switch (k) {
    case 'open': if (b.dataset.ix) P.sub.ix = b.dataset.ix; openApp(v, b.querySelector('.ptile') || b); return;
    case 'home': goHome(); return;
    case 'back': back(); return;
    case 'page': setPage(+v); return;
    case 'away': if (P.open) closeOverlay(); else UI.setMode && UI.setMode('world'); return;
    case 'note': { const el = b; el.hidden = true; const g = el.dataset.go || ''; if (g.startsWith('t:')) { openApp('msgs'); P.sub.thread = g.slice(2); renderPhone(true); } else if (g.startsWith('open:')) openApp(g.slice(5)); return; }
    case 'tab': P.tab = v; renderPhone(true); return;
    case 'call': startCall(v); return;
    case 'end': endCall(); return;
    case 'ctog': P.sub['c' + v] = !P.sub['c' + v]; renderPhone(true); return;
    case 'key': if (v === 'del') P.dial = P.dial.slice(0, -1); else if (P.dial.length < 14) P.dial += v; renderPhone(true); return;
    case 'dial': { if (!P.dial) return; const n = P.dial; P.dial = ''; P.call = { id: 'num', name: n, st: 'ring', t0: performance.now(), msg: '' }; renderPhone(true); setTimeout(() => { if (P.call && P.call.id === 'num') { P.call.st = 'fail'; P.call.msg = 'The number you have dialed is not in service. Please check the number and try again.'; renderPhone(true); } }, 1500); return; }
    case 'thread': P.sub.thread = v; P.lastApp = ''; renderPhone(true); slide('in'); setTimeout(focusFirst, 10); return;
    case 'reply': { const err = replyText(v); if (err === null) return; if (err) { A.toast(err, 'bad'); return; } UI.afterAction ? UI.afterAction() : renderDesk(); renderPhone(true); focusFirst(); return; }
    case 'mail': P.sub.mail = v; P.lastApp = ''; renderPhone(true); slide('in'); setTimeout(focusFirst, 10); return;
    case 'arch': st.arch[v] = G.S.day; P.sub.mail = ''; renderPhone(true); A.toast('Archived'); focusFirst(); return;
    case 'unread': delete st.read[v]; P.sub.mail = ''; renderPhone(true); focusFirst(); return;
    case 'box': P.sub.box = v; renderPhone(true); return;
    case 'chan': P.sub.chan = v; P.lastApp = ''; renderPhone(true); slide('in'); setTimeout(focusFirst, 10); return;
    case 'kudos': { const e = giveKudos(v); if (e === null) return; if (e) { A.toast(e, 'bad'); return; } UI.afterAction ? UI.afterAction() : renderDesk(); renderPhone(true); return; }
    case 'calday': P.sub.calDay = +v; renderPhone(true); return;
    case 'gps': UI.gpsTo && UI.gpsTo(v); return;
  }
}

// ---------- keyboard ----------
/** Phone keys. Returns true when the phone used the key. */
export function phoneKey(e: KeyboardEvent): boolean {
  const el = document.getElementById('phone'); if (!el || el.hidden) return false;
  const inPhone = el.contains(document.activeElement) || document.activeElement === document.body || isPhone();
  if (!inPhone) return false;
  const t = e.target as HTMLElement, typing = t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
  if (e.key === 'Escape') {
    if (typing && (t as HTMLInputElement).value) { (t as HTMLInputElement).value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); return true; }
    if (P.app !== '' && document.querySelector('#pane')?.contains(t) && phonePaneShown()) { goHome(); return true; }
    if (P.app !== '') { back(); return true; }
    if (P.open) { closeOverlay(); return true; }
    if (UI.setMode) { UI.setMode('world'); return true; }
    return false;
  }
  if (typing) return false;
  if (P.app === 'phone' && !P.call && P.tab === 'keypad' && /^[0-9*#]$/.test(e.key)) { P.dial = (P.dial + e.key).slice(0, 14); renderPhone(true); return true; }
  if (P.app === 'phone' && !P.call && P.tab === 'keypad' && e.key === 'Backspace') { P.dial = P.dial.slice(0, -1); renderPhone(true); return true; }
  if (P.app === 'phone' && !P.call && P.tab === 'keypad' && e.key === 'Enter' && P.dial && !(t && t.closest('button'))) { (el.querySelector('[data-pk="dial"]') as HTMLElement)?.click(); return true; }
  if (/^[1-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) { const id = PHONE_KEYS[+e.key - 1]; if (id) { goHomeSilently(); openApp(id); return true; } }
  if (P.app === '' && el.querySelector('.phome')?.contains(t)) {
    const ix = t.dataset.ix;
    if ((e.key === 'PageDown' || e.key === ']') ) { setPage(P.page + 1); focusFirst(); return true; }
    if ((e.key === 'PageUp' || e.key === '[')) { setPage(P.page - 1); focusFirst(); return true; }
    if (e.key.startsWith('Arrow') && ix != null) {
      const ok = gridMove(el, t, e.key); if (ok) return true;
      if (e.key === 'ArrowRight' && P.page < PAGES.length - 1 && !t.closest('.pdock')) { setPage(P.page + 1); focusFirst(); return true; }
      if (e.key === 'ArrowLeft' && P.page > 0 && !t.closest('.pdock')) { setPage(P.page - 1); setTimeout(() => { const ics = [...el.querySelectorAll(`.ppage:nth-child(${P.page + 1}) [data-ix]`)] as HTMLElement[]; ics[ics.length - 1]?.focus(); }, 0); return true; }
      return true;
    }
  }
  return false;
}
function goHomeSilently() { if (P.app !== '') { P.app = ''; P.sub = {}; P.call = null; } }
// spatial move among the visible icons of the current page plus the dock, with roving tabindex
function gridMove(el: HTMLElement, cur: HTMLElement, key: string) {
  const ics = [...el.querySelectorAll(`.ppage:nth-child(${P.page + 1}) [data-ix], .pdock [data-ix]`)] as HTMLElement[];
  const r = cur.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let best: HTMLElement = null, bs = Infinity;
  for (const n of ics) {
    if (n === cur) continue; const q = n.getBoundingClientRect(), qx = q.left + q.width / 2, qy = q.top + q.height / 2, dx = qx - cx, dy = qy - cy;
    let s = Infinity;
    if (key === 'ArrowRight' && dx > 4) s = dx + Math.abs(dy) * 4;
    if (key === 'ArrowLeft' && dx < -4) s = -dx + Math.abs(dy) * 4;
    if (key === 'ArrowDown' && dy > 4) s = dy + Math.abs(dx) * 2;
    if (key === 'ArrowUp' && dy < -4) s = -dy + Math.abs(dx) * 2;
    if (s < bs) { bs = s; best = n; }
  }
  if (!best) return false;
  for (const n of ics) n.tabIndex = -1; best.tabIndex = 0; P.sub.ix = best.dataset.ix; best.focus(); return true;
}
/** Unread count for the laptop's Phone button. */
export function phoneUnread() { if (!G.S) return 0; ingest(); return msgUnread() + mailUnread(); }

/** Answer a text with one of its quick replies ("key|index"). Returns an error, '' when sent, or null if there is nothing to answer. */
export function replyText(v: string): string | null {
  const st = store(), [key, i] = v.split('|'), l = liveTexts().find(x => x.key === key), r = l?.replies?.[+i]; if (!r || st.done[key]) return null;
  const err = r.run(); if (err) return err;
  st.done[key] = 1; st.msgs.push({ t: l.t, k: key, from: 'me', text: r.label, d: G.S.day, h: G.S.hour });
  return '';
}
/** A weekly shout-out to a Huddle channel: morale +2 for its members. */
export function giveKudos(ch: string): string | null {
  const st = store(), wk = Math.floor(G.S.day / 7); if (st.kudos[ch] === wk) return null;
  const e = A.adminTask('Posting a shout-out', 1, 0.1); if (e) return e;
  const m = members(ch); for (const p of m) p.morale = Math.min(100, p.morale + 2);
  st.kudos[ch] = wk; A.log(`You gave #${CHANNELS.find(c => c.id === ch).name} a shout-out in Huddle. Morale +2 for ${m.length}.`, 'good');
  return '';
}
// The laptop's Mail and Relay apps (os-apps.ts) read the same stores as the phone.
export { mails, threads, store as phoneStore, liveTexts, huddle, CHANNELS, members, chanUnread, ingest, contacts, msgUnread, mailUnread, huddleUnread, when as phoneWhen, startCall };
