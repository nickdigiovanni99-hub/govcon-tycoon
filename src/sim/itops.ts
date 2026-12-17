// IT operations, the help desk and cybersecurity.
// - Employees file tickets (password resets, laptop failures, VPN trouble, software requests, access, onboarding and
//   offboarding). Each has a priority and an SLA in game hours. Nobody in IT: they land in the founder's queue.
//   IT staff work them by tier: juniors take quick tickets, mid-levels the harder ones, seniors infrastructure and
//   security. An IT manager speeds the team up, a Director of IT Operations lifts maturity.
// - Missed SLAs cost working hours (billing) and a little morale, as one cheap company-wide number per day.
// - Random incidents (internet and cloud outages, expired certificates, failed patches, lost laptops, phishing,
//   ransomware) cost hours to days of work. Breaches run a short decision chain: contain, then notify customers.
// - A security posture score (tools, training, a security team, offboarding hygiene) feeds CMMC and ISO 27001
//   readiness and cyber bids. Maturity levels (ad hoc to ITIL-style) come from IT staff and process investments,
//   and at Defined and up customers start asking you to run their help desks.
// State lives in S.it, created lazily and kept small: open tickets, a few incidents and monthly stats.
import { G, log, toast, money, changed, isWeekend as weekendDay } from './ctx';
import { BALANCE as B } from '../config/balance';
import { post } from '../core/ledger';
import { AGENCIES, SERVICES, NAICS } from '../config/content';
import type { Person, Opp } from '../core/state';
import { areasOf, focusShare, personOutput, titleOf, staffVersion } from './derived';
import { appOwned } from './apps';
import { sendMail } from './reports';
import { genOpp, addRel, buyer } from './opps';
import { adminTask } from './actions';

// ---------- definitions ----------
export type TicketKind = 'pw' | 'lap' | 'vpn' | 'sw' | 'acc' | 'on' | 'off' | 'net';
export interface TicketDef { name: string; tier: 1 | 2 | 3; h: number; p: 1 | 2 | 3 | 4; e: number; w: number; fixes: [string, string, string]; text: string[] }
/** h: work hours for IT staff; e: energy when you do it yourself; w: share of the ticket mix. fixes[0] is the right one. */
export const TICKETS: Record<TicketKind, TicketDef> = {
  pw:  { name: 'Password reset', tier: 1, h: 0.25, p: 3, e: 2, w: 30, fixes: ['Verify who they are, reset it, re-enroll MFA', 'Read the old password back to them', 'Make them a second account'], text: ['is locked out after a password change', 'forgot their password over the weekend', 'cannot log in: the password expired'] },
  lap: { name: 'Laptop failure', tier: 2, h: 1.5, p: 2, e: 5, w: 14, fixes: ['Swap in a spare and reimage the broken one', 'Tell them to restart it again', 'Order a new one and wait a week'], text: ['has a laptop that will not boot', 'spilled coffee on their laptop', 'has a laptop that blue-screens every hour'] },
  vpn: { name: 'VPN issue', tier: 2, h: 0.75, p: 2, e: 3, w: 16, fixes: ['Reissue their VPN certificate', 'Turn off the firewall on their laptop', 'Reinstall the operating system'], text: ['cannot connect to the VPN from home', 'keeps getting dropped from the VPN', 'gets a certificate error on the VPN'] },
  sw:  { name: 'Software request', tier: 1, h: 0.5, p: 4, e: 2, w: 18, fixes: ['Check the license count and push it from the catalog', 'Give them admin rights to install it', 'Buy a personal copy on your card'], text: ['needs a diagramming tool for a deliverable', 'asks for a PDF editor license', 'needs the statistics package installed'] },
  acc: { name: 'Access request', tier: 1, h: 0.5, p: 3, e: 2, w: 14, fixes: ['Add them to the project group once their manager approves', 'Share your own login with them', 'Give them access to everything'], text: ['needs access to the customer SharePoint', 'needs to be added to the contract file share', 'needs the timesheet approver role'] },
  on:  { name: 'Onboarding', tier: 1, h: 2, p: 3, e: 5, w: 0, fixes: ['Image a laptop, create accounts, enroll MFA', 'Hand them a used laptop as is', 'Let them use a personal computer for now'], text: ['starts soon and needs a laptop and accounts'] },
  off: { name: 'Offboarding', tier: 1, h: 0.5, p: 2, e: 2, w: 0, fixes: ['Disable accounts, collect the laptop, move their files', 'Leave the accounts until next month', 'Only change the shared Wi-Fi password'], text: ['left the company: accounts are still active'] },
  net: { name: 'Network or server issue', tier: 3, h: 2, p: 1, e: 8, w: 8, fixes: ['Fail over to the standby and check the logs', 'Reboot everything at once', 'Wait for it to come back on its own'], text: ['reports the shared drive is down for the team', 'says the office printer and file server are unreachable', 'reports the timesheet system will not load'] },
};
export const SLA_H: Record<number, number> = { 1: 4, 2: 8, 3: 24, 4: 72 };
const IMPACT: Record<number, number> = { 1: 0.7, 2: 0.4, 3: 0.2, 4: 0.05 };
const LOSS_CAP: Record<number, number> = { 1: 16, 2: 12, 3: 8, 4: 3 };
export const PRIO_NAME: Record<number, string> = { 1: 'P1 urgent', 2: 'P2 high', 3: 'P3 normal', 4: 'P4 low' };

/** Security and continuity tools you pay for monthly. perUser is per employee. */
export interface ToolDef { id: string; name: string; what: string; monthly: number; perUser: number; posture: number; cont?: boolean; needOffice?: boolean }
export const IT_TOOLS: ToolDef[] = [
  { id: 'mfa', name: 'Multi-factor sign-in', what: 'A phone prompt on every sign-in. Stolen passwords stop working: most phishing goes nowhere.', monthly: 0, perUser: 4, posture: 15 },
  { id: 'edr', name: 'Endpoint detection (EDR)', what: 'Watches every laptop for malware and isolates it. Ransomware spreads far less, lost laptops can be wiped.', monthly: 0, perUser: 7, posture: 15 },
  { id: 'siem', name: 'Security monitoring (SIEM)', what: 'Collects logs and flags attacks early. Breaches are caught sooner. Needs a security analyst or senior IT person to watch it.', monthly: 1200, perUser: 1, posture: 10 },
  { id: 'bak', name: 'Immutable backups', what: 'Nightly backups attackers cannot delete. Ransomware costs hours to restore instead of days.', monthly: 300, perUser: 3, posture: 12, cont: true },
  { id: 'isp2', name: 'Redundant internet', what: 'A second carrier at the office. An ISP failure becomes a short blip.', monthly: 450, perUser: 0, posture: 0, cont: true, needOffice: true },
  { id: 'rmt', name: 'Remote-work tooling', what: 'VPN capacity and cloud desktops for everyone. When the office goes down, people work from home at most of their pace.', monthly: 0, perUser: 5, posture: 2, cont: true },
];
/** One-time process investments. cost(n) by headcount. */
export interface ProcDef { id: string; name: string; what: string; cost: (n: number) => number; posture: number; need: string }
export const IT_PROCS: ProcDef[] = [
  { id: 'inv', name: 'Asset inventory', what: 'Every laptop, license and certificate tagged and tracked. Fewer expired-certificate outages, and the first step to Managed maturity.', cost: n => 2500 + n * 40, posture: 5, need: 'Someone in IT' },
  { id: 'patch', name: 'Monthly patch cycle', what: 'Laptops and servers patched on a schedule. Ransomware has far fewer ways in. Patches sometimes break things without change management.', cost: n => 1500 + n * 20, posture: 8, need: 'A mid-level or senior IT person' },
  { id: 'chg', name: 'Change management', what: 'Changes are reviewed and scheduled. Failed patches and expired certificates mostly stop happening.', cost: n => 3000 + n * 15, posture: 3, need: 'Managed maturity and a senior IT person or IT manager' },
  { id: 'cat', name: 'Service catalog', what: 'A menu of IT services with published SLAs. Requests route themselves and tickets close faster. Needed for ITIL-style maturity.', cost: n => 5000 + n * 20, posture: 0, need: 'Defined maturity and an IT manager or director' },
  { id: 'dr', name: 'Disaster recovery plan', what: 'A written, tested plan to restore systems. Outages and ransomware are shorter.', cost: n => 4000 + Math.min(40000, n * 80), posture: 3, need: '' },
];
export const MATURITY = [
  { name: 'Ad hoc', what: 'Whoever is closest fixes things. Tickets pile up and nobody knows what laptops you own.', perks: 'No benefits yet.' },
  { name: 'Managed', what: 'Someone owns IT and assets are tracked.', perks: '10% fewer tickets. Onboarding is planned ahead.' },
  { name: 'Defined', what: 'Patching and changes follow a process, led by an IT manager or a real team.', perks: '20% fewer tickets, half as many failed patches and certificate outages, +4 readiness toward CMMC and ISO 27001, and customers start asking you to run their help desks.' },
  { name: 'ITIL-style', what: 'A service catalog with SLAs, run by a Director of IT Operations, and the SLAs are met.', perks: '30% fewer tickets, 15% faster tickets, +8 readiness toward CMMC and ISO 27001, more help desk and managed services work in the pipeline and a bigger win bonus on it.' },
];
type IncKind = 'isp' | 'cloud' | 'global' | 'ssl' | 'patch' | 'laptop' | 'phish' | 'ransom' | 'stale';
export const INC_NAME: Record<IncKind, string> = { isp: 'Office internet outage', cloud: 'Cloud vendor outage', global: 'Global outage of popular sites', ssl: 'Expired SSL certificate', patch: 'Failed patch', laptop: 'Lost laptop', phish: 'Phishing attack', ransom: 'Ransomware', stale: 'Former employee account misused' };

// ---------- state ----------
export interface Ticket { i: number; k: TicketKind; p: number; t: number; d: number; e: string; n?: string; a: 'y' | 's'; r?: number; w?: string; o?: number; l?: number; x?: 1 }
export interface Incident { id: number; k: IncKind; s: number; e: number; aff: number; txt: string; st?: 'contain' | 'notify' | 'done'; dl?: number; out?: string[]; cost?: number; sev?: number; by?: string }
export interface ITMonth { m: number; t: number; ok: number; ms: number; y: number; lh: number; lb: number; c: number; i: number }
export interface ITState {
  v: number; q: Ticket[]; n: number; hc: number; pj: number; pl: number; ag: number;
  tl: Record<string, number>; pr: Record<string, number>; tr: number; tt: number;
  inc: Incident[]; m: ITMonth; hist: ITMonth[]; stale: number; pen: number; dl: [number, number][];
  mail: number; dcsa: number; br: number; svc: number; ov: number;
}
const lc = (t: string) => t[1] && t[1] !== t[1].toLowerCase() ? t : t[0].toLowerCase() + t.slice(1);
const monthOf = (d: number) => Math.floor((d - 1) / B.time.monthDays);
const newMonth = (m: number): ITMonth => ({ m, t: 0, ok: 0, ms: 0, y: 0, lh: 0, lb: 0, c: 0, i: 0 });
export function itState(): ITState {
  const S = G.S as any;
  if (!S.it) S.it = { v: 1, q: [], n: 0, hc: S.employees.length, b0: S.day, pj: 0, pl: 0, ag: 420, tl: {}, pr: {}, tr: -999, tt: -999, inc: [], m: newMonth(monthOf(S.day)), hist: [], stale: 0, pen: 0, dl: [], mail: 0, dcsa: 0, br: -999, svc: 0, ov: 0 };
  return S.it;
}
const now = () => G.S.day * 24 + G.S.hour;
const r1 = (v: number) => Math.round(v * 100) / 100;
const heads = () => G.S.employees.length;

// ---------- the IT team ----------
export interface ITTeam { t1: number; t2: number; t3: number; sec: number; mgr: Person | null; dir: Person | null; ciso: Person | null; people: { e: Person; tier: string; share: number }[]; admin: number; fte: number }
let teamKey = '', teamCache: ITTeam | null = null;
/** People working on internal IT: IT operations or cybersecurity staff on the Operations team. Cached per day. */
export function itTeam(): ITTeam {
  const S = G.S, k = `${S.day}|${S.employees.length}|${staffVersion()}|${Object.keys(((S as any).it?.pr) || {}).length}`;
  if (k === teamKey && teamCache && (G as any).itTeamArr === S.employees) return teamCache;
  const T: ITTeam = { t1: 0, t2: 0, t3: 0, sec: 0, mgr: null, dir: null, ciso: null, people: [], admin: 0, fte: 0 };
  const fix = appOwned('fixit');
  for (const e of S.employees) {
    if (e.fn === 'cyber' && !e.assign.startsWith('c:') && ['director', 'vp', 'svp', 'c'].includes(e.level) && (!T.ciso || e.skill > T.ciso.skill)) T.ciso = e;
    if (e.fn !== 'itops' && e.fn !== 'cyber' && e.fn !== 'admin') continue;
    if (e.assign.startsWith('c:') || e.assign === 'bench') continue;
    if (!areasOf(e).includes('ops')) continue;
    const share = focusShare(e) * (areasOf(e).length > 1 && e.assign !== 'ops' ? 0.5 : 1);
    const sp = personOutput(e) * share;
    if (e.fn === 'admin') { if (fix || S.employees.length < 40) { T.admin += sp * 0.25; T.t1 += sp * 0.25; } continue; }
    if (e.fn === 'cyber') { T.sec += sp; T.t3 += sp * 0.5; T.people.push({ e, tier: 'Security', share }); T.fte += share; continue; }
    const lv = e.level;
    if (lv === 'intern' || lv === 'junior') { T.t1 += sp; T.people.push({ e, tier: 'Tier 1', share }); }
    else if (lv === 'mid') { T.t2 += sp; T.people.push({ e, tier: 'Tier 2', share }); }
    else if (lv === 'senior') { T.t3 += sp; T.people.push({ e, tier: 'Tier 3', share }); }
    else if (lv === 'manager') { T.t3 += sp * 0.4; T.people.push({ e, tier: 'IT manager', share }); if (!T.mgr || e.skill > T.mgr.skill) T.mgr = e; }
    else { T.t3 += sp * 0.2; T.people.push({ e, tier: 'Director', share }); if (!T.dir || e.skill > T.dir.skill) T.dir = e; }
    T.fte += share;
  }
  const boost = (T.mgr ? 1.15 : 1) * (T.dir ? 1.1 : 1) * (fix ? 1.2 : 1) * (maturityRaw(T) >= 3 ? 1.15 : 1);
  T.t1 *= boost; T.t2 *= boost; T.t3 *= boost;
  teamKey = k; teamCache = T; (G as any).itTeamArr = S.employees; return T;
}
export const itTeamChanged = () => { teamKey = ''; };
export const hasITStaff = () => { const T = itTeam(); return T.t1 + T.t2 + T.t3 > 0.05; };

// ---------- maturity and posture ----------
function maturityRaw(T: ITTeam): number {
  const st = itState(), p = st.pr, itFte = T.people.filter(x => x.tier !== 'Security').reduce((a, x) => a + x.share, 0);
  if (!(itFte >= 0.5 && p.inv)) return 0;
  if (!(p.patch && p.chg && (T.mgr || T.dir || itFte >= 3))) return 1;
  const last = st.hist[st.hist.length - 1], met = last && last.ok + last.ms > 0 ? last.ok / (last.ok + last.ms) : 1;
  if (!(p.cat && T.dir && met >= 0.9)) return 2;
  return 3;
}
export function itMaturity(): number { return maturityRaw(itTeam()); }
/** What stands between you and the next maturity level. */
export function maturityNext(): string[] {
  const T = itTeam(), p = itState().pr, lv = itMaturity(), out: string[] = [], itFte = T.people.filter(x => x.tier !== 'Security').reduce((a, x) => a + x.share, 0);
  if (lv === 0) { if (itFte < 0.5) out.push('Put an IT operations person on the Operations team (People app)'); if (!p.inv) out.push('Set up an asset inventory'); }
  else if (lv === 1) { if (!p.patch) out.push('Start a monthly patch cycle'); if (!p.chg) out.push('Adopt change management'); if (!(T.mgr || T.dir || itFte >= 3)) out.push('An IT manager, or three people in IT'); }
  else if (lv === 2) { if (!p.cat) out.push('Publish a service catalog'); if (!T.dir) out.push('A Director of IT Operations on the Operations team'); const l = itState().hist.slice(-1)[0]; if (l && l.ok + l.ms > 0 && l.ok / (l.ok + l.ms) < 0.9) out.push('Meet 90% of SLAs for a month'); }
  return out;
}
export function trainLevel() { const d = G.S.day - itState().tr; return d < 0 ? 0 : Math.max(0, 1 - d / 365); }
export const hasTool = (id: string) => itState().tl[id] != null;
export const hasProc = (id: string) => itState().pr[id] != null;
let postKey = '', postCache: { score: number; parts: [string, number][]; next: [string, number, string][] } | null = null;
/** Security posture 0 to 100, as named parts, plus the best things to do next. Cached per day. */
export function itPosture() {
  const S = G.S, st = itState(), k = `${S.day}|${S.employees.length}|${Object.keys(st.tl).join()}|${Object.keys(st.pr).join()}|${st.tr}|${st.tt}|${st.stale}|${st.br}|${appOwned('bulwark')}`;
  if (k === postKey && postCache) return postCache;
  const T = itTeam(), parts: [string, number][] = [], next: [string, number, string][] = [];
  for (const t of IT_TOOLS) if (t.posture) {
    let v = t.posture;
    if (t.id === 'siem' && hasTool('siem') && T.sec + T.t3 < 0.5) v = Math.round(v / 2);
    if (hasTool(t.id)) parts.push([t.name + (t.id === 'siem' && v < t.posture ? ' (nobody watching it full time)' : ''), v]); else next.push([`Roll out ${lc(t.name)}`, t.posture, 'tool:' + t.id]);
  }
  for (const p of IT_PROCS) if (p.posture) { if (hasProc(p.id)) parts.push([p.name, p.posture]); else next.push([`Set up ${lc(p.name)}`, p.posture, 'proc:' + p.id]); }
  const tl = trainLevel(); if (tl > 0) parts.push([`Security awareness training (${Math.round(tl * 100)}% fresh)`, Math.round(10 * tl)]); if (tl < 0.6) next.push(['Run security awareness training', Math.round(10 * (1 - tl)), 'train']);
  const team = Math.min(15, Math.round(T.sec * 7.5)); if (team) parts.push(['Security team', team]); else next.push(['Put a cybersecurity analyst on the Operations team', 8, 'hire']);
  if (T.ciso) parts.push([`${titleOf(T.ciso)}: ${T.ciso.name}`, 5]);
  if (S.day - st.tt < 180) parts.push(['Recent tabletop exercise', 3]); else next.push(['Run a tabletop exercise', 3, 'tabletop']);
  if (appOwned('bulwark')) parts.push(['Bulwark GRC: control tracking', 5]);
  const mt = maturityRaw(T); if (mt >= 2) parts.push([`IT maturity: ${MATURITY[mt].name}`, mt === 3 ? 5 : 3]);
  if (st.stale > 0) { parts.push([`${st.stale} former employee account${st.stale > 1 ? 's' : ''} still active`, -Math.min(15, st.stale * 5)]); next.unshift(['Close the open offboarding tickets', Math.min(15, st.stale * 5), 'off']); }
  if (S.day - st.br < 180) parts.push(['Breach in the last six months', -5]);
  const score = Math.max(0, Math.min(100, parts.reduce((a, p) => a + p[1], 0)));
  next.sort((a, b) => b[1] - a[1]);
  postKey = k; postCache = { score, parts, next }; return postCache;
}
export const postureScore = () => itPosture().score;
export function postureLabel(v = postureScore()) { return v >= 75 ? 'Strong' : v >= 50 ? 'Solid' : v >= 30 ? 'Basic' : v >= 15 ? 'Weak' : 'Exposed'; }

// ---------- hooks from people.ts ----------
/** A hire: an onboarding ticket. Called from the hire paths in people.ts. */
export function itJoin(e: Person) {
  if (!G.S) return; const st = itState(); st.pj++;
  const n = Math.max(1, G.S.employees.length); st.ag = st.ag * (n - 1) / n; // a new laptop for the new person
  if (addTicket('on', e.id, '', now() + 0.5) && hasITStaff()) schedule(true);
}
/** A departure: an offboarding ticket. Until someone closes it, the account stays active (a security risk). */
export function itLeave(e: Person) {
  if (!G.S) return; const st = itState(); st.pl++;
  if (addTicket('off', '', e.name, now() + 0.5) && hasITStaff()) schedule(true);
}

/** HR revoked a leaver's access (lifecycle.ts): closes their open offboarding ticket. */
export function itRevoke(name: string) { const st = itState(), t = now(), x = st.q.find(q => q.k === 'off' && q.n === name && !(q.r != null && q.r <= t)); if (!x) return false; closeTicket(x, t, 'hr'); return true; }
/** Is this leaver's offboarding ticket still open (their account still active)? */
export function itAccessOpen(name: string) { const t = now(); return itState().q.some(q => q.k === 'off' && q.n === name && !(q.r != null && q.r <= t)); }
/** Is this new hire's laptop and account setup still open? */
export function itSetupOpen(eid: string) { const t = now(); return itState().q.some(q => q.k === 'on' && q.e === eid && !(q.r != null && q.r <= t)); }
/** A late revocation was misused (lifecycle.ts rolls the chance for privileged accounts). */
export function staleIncident(name: string) { const i = incStart('stale', 10 + G.rng.range(0, 6), 3, 0.02, `Someone signed in with ${name}'s account days after they left, and downloaded files from the contract share. Their access was never revoked.`); breach(i, 'stale', 0.5); return i; }

// ---------- tickets ----------
function addTicket(k: TicketKind, e: string, n: string, t: number, p?: number) {
  const st = itState(), D = TICKETS[k];
  p = p || D.p;
  const tk: Ticket = { i: ++st.n, k, p, t: r1(t), d: r1(t + SLA_H[p]), e, a: hasITStaff() ? 's' : 'y' };
  if (n) tk.n = n;
  if (st.q.length >= 220) { st.ov++; st.m.ms++; st.m.t++; return null; } // way past capacity: the overflow just fails
  st.q.push(tk); st.m.t++;
  if (k === 'off') st.stale++;
  return tk;
}
/** Tickets that have been filed by now and are not done yet. */
export function openTickets(): Ticket[] { const st = itState(), t = now(); return st.q.filter(x => x.t <= t && !(x.r != null && x.r <= t)); }
export const myTickets = () => openTickets().filter(x => x.a === 'y');
export function ticketWho(x: Ticket) { const e = x.e ? G.S.employees.find(p => p.id === x.e) : null; return e ? e.name : x.n || 'A former employee'; }
export function ticketText(x: Ticket) { const D = TICKETS[x.k]; return `${ticketWho(x).split(' ')[0]} ${D.text[x.i % D.text.length]}`; }
/** The three fixes in a stable shuffled order: [label, isRight]. */
export function ticketFixes(x: Ticket): [string, boolean][] { const f = TICKETS[x.k].fixes, o = [[f[0], true], [f[1], false], [f[2], false]] as [string, boolean][]; const r = x.i % 3; return [...o.slice(r), ...o.slice(0, r)]; }
export function workCost(x: Ticket) { const D = TICKETS[x.k], tech = G.S.player.skills.tech || 1; return { e: D.e, h: Math.max(0.25, Math.round(D.h * (1.25 - tech * 0.05) * 4) / 4) }; }
/** Work a ticket yourself. pick: index into ticketFixes (-1: just do it, normal time). */
export function workTicket(id: number, pick = -1): string {
  const st = itState(), x = st.q.find(t => t.i === id); if (!x || (x.r != null && x.r <= now())) return 'That ticket is already closed.';
  const c = workCost(x), fx = pick >= 0 ? ticketFixes(x)[pick] : null, right = fx ? fx[1] : true, t0 = now();
  const h = Math.max(0.25, Math.round(c.h * (fx ? (right ? 0.7 : 1.4) : 1) * 4) / 4), e = Math.round(c.e * (right ? 1 : 1.5));
  const err = adminTask(`IT ticket: ${lc(TICKETS[x.k].name)}`, e, h); if (err) return err;
  closeTicket(x, t0 + h, 'you');
  st.m.y++;
  const D = TICKETS[x.k];
  if (fx && !right) log(`You tried "${lc(fx[0])}" first. It did not work; the real fix took longer. ${ticketWho(x)}'s ${lc(D.name)} is sorted now.`);
  else if (fx) log(`Fixed: ${ticketWho(x)}'s ${lc(D.name)} (${lc(fx[0])}).`, 'good');
  changed(); return '';
}
/** Hand a ticket on: your ticket to the IT team, or bump a staff ticket to the front of their queue. */
export function assignTicket(id: number): string {
  const st = itState(), x = st.q.find(t => t.i === id); if (!x) return 'That ticket is already closed.';
  const T = itTeam();
  if (x.a === 'y') {
    if (T.t1 + T.t2 + T.t3 <= 0.05) return 'Nobody in IT to hand it to. Put an IT operations person on the Operations team.';
    x.a = 's'; schedule(true); return '';
  }
  if (x.x) return 'Already at the front of the queue.';
  const err = adminTask('Escalating an IT ticket', 1, 0.1); if (err) return err;
  x.x = 1; const sp = Math.max(0.3, T.t1 + T.t2 + T.t3); x.r = r1(Math.max(now(), x.t) + TICKETS[x.k].h / sp + 0.25); x.w = bestFor(x)?.e.id;
  changed(); return '';
}
function bestFor(x: Ticket) { const T = itTeam(), need = TICKETS[x.k].tier; const tierOk = (t: string) => t === 'Tier 1' ? need <= 1 : t === 'Tier 2' ? need <= 2 : true; return T.people.filter(p => tierOk(p.tier) && p.tier !== 'Director').sort((a, b) => personOutput(b.e) - personOutput(a.e))[0] || T.people[0] || null; }
function closeTicket(x: Ticket, at: number, by: string) {
  const st = itState();
  x.r = r1(at); if (by === 'you') x.w = 'you';
  // charge the lost working hours past the SLA
  chargeLoss(x, at);
  if (x.r <= x.d + 0.01) st.m.ok++; else { st.m.ms++; st.pen += IMPACT[x.p] * (x.k === 'net' ? 3 : 1); }
  if (x.k === 'off') st.stale = Math.max(0, st.stale - 1);
}
function chargeLoss(x: Ticket, upTo: number) {
  const st = itState(); if (upTo <= x.d) return;
  const over = (upTo - x.d) / 4, already = x.l || 0, total = Math.min(LOSS_CAP[x.p], over) * IMPACT[x.p] * (x.k === 'net' ? 4 : 1), add = Math.max(0, total - already);
  if (!add) return; x.l = already + add;
  st.m.lh += add;
  const e = x.e ? empById(x.e) : null;
  const bill = x.k === 'net' ? billShare() : e && e.assign.startsWith('c:') ? 1 : 0;
  if (bill) { st.m.lb += add * bill; addLoss(G.S.day, add * bill); }
}
// Per-day caches so a long queue does not rescan 500+ employees for every ticket.
let bhKey = '', bhVal = 0, byId: Map<string, Person> | null = null, byIdArr: Person[] | null = null;
function empById(id: string) { const a = G.S.employees; if (byIdArr !== a || !byId || byId.size !== a.length) { byId = new Map(a.map(p => [p.id, p])); byIdArr = a; } return byId.get(id) || null; }
function billHeads() { const k = `${G.S.day}|${G.S.employees.length}|${staffVersion()}`; if (k !== bhKey) { let n = 0; for (const e of G.S.employees) if (e.assign.startsWith('c:')) n++; bhKey = k; bhVal = n; } return bhVal; }
function billShare() { const n = heads(); return n ? billHeads() / n : 0; }
/** Lost billable hours become a share of the day's billing. */
function addLoss(day: number, hours: number) {
  const st = itState(), bh = billHeads(); if (!bh || hours <= 0) return;
  const f = hours / (bh * 8); let row = st.dl.find(r => r[0] === day); if (!row) { row = [day, 0]; st.dl.push(row); if (st.dl.length > 40) st.dl.shift(); }
  row[1] = Math.min(0.9, Math.round((row[1] + f) * 10000) / 10000);
}
/** Share of a day's contract billing that survives IT trouble (used by dailyFinance). */
export function itBillMult(day: number) { const st = (G.S as any).it as ITState | undefined; if (!st) return 1; const r = st.dl.find(x => x[0] === day); return r ? 1 - r[1] : 1; }
/** Days of billing lost to IT trouble in the month that just closed (used at month-end true-up). */
export function itMonthLoss() { const st = (G.S as any).it as ITState | undefined; if (!st) return 0; const d = G.S.day, md = B.time.monthDays; let s = 0; for (const [x, f] of st.dl) if (x >= d - md && x < d) s += f; return s; }

/** Lay out the IT team's day: every staff ticket gets a finish time from its tier's queue. */
function schedule(fromNow = false) {
  const S = G.S, st = itState(), T = itTeam(), base = S.day * 24, t = now(), start = fromNow ? Math.max(t, base + 8) : base + 8, endH = 17;
  // Each tier is a work lane; urgent tickets (P1, P2) get a fast lane so a backlog of routine work does not hold them up.
  const pools = [T.t1, T.t2, T.t3].map(sp => ({ sp, clock: start, uclock: start }));
  const has = pools.some(p => p.sp > 0.05);
  const open = st.q.filter(x => x.a === 's' && !(x.r != null && x.r <= t) && !(x.x && x.r != null));
  const todo: Ticket[] = [];
  for (const x of open) {
    if (!has) { x.a = 'y'; delete x.r; delete x.w; delete x.o; continue; }
    const p = x.o != null ? pools[x.o] : null;
    if (x.r != null && p && p.sp > 0.05) { if (x.p <= 2) p.uclock = Math.max(p.uclock, x.r); else p.clock = Math.max(p.clock, x.r); }
    else { delete x.r; delete x.o; todo.push(x); }
  }
  todo.sort((a, b) => a.p - b.p || a.d - b.d);
  for (const x of todo) {
    const need = TICKETS[x.k].tier - 1, urgent = x.p <= 2;
    let best = -1, bestEnd = Infinity;
    for (let i = 0; i < 3; i++) {
      const p = pools[i]; if (p.sp <= 0.05) continue;
      const slow = i >= need ? 1 : need - i === 1 ? 2 : 4; // a junior on a server problem takes far longer
      const t0 = Math.max(urgent ? p.uclock : p.clock, x.t), end = adv(t0, TICKETS[x.k].h * slow / p.sp, endH);
      if (end < bestEnd - 0.01 || (Math.abs(end - bestEnd) < 0.01 && i < best)) { best = i; bestEnd = end; }
    }
    const bp = pools[best];
    if (urgent) { bp.uclock = bestEnd; if (bp.clock > start) { const need2 = TICKETS[x.k].tier - 1, sl = best >= need2 ? 1 : need2 - best === 1 ? 2 : 4; bp.clock = adv(bp.clock, TICKETS[x.k].h * sl / bp.sp, endH); } } else bp.clock = bestEnd;
    x.r = r1(bestEnd); x.o = best;
    if (!x.w || x.w === 'you') { const tierName = ['Tier 1', 'Tier 2', 'Tier 3'][best]; const pp = T.people.filter(p => p.tier === tierName); x.w = (pp[x.i % Math.max(1, pp.length)] || bestFor(x))?.e.id; }
  }
}
/** Add work hours to a clock that only runs 8 to 17 each day. */
function adv(t: number, h: number, endH: number) {
  let d = Math.floor(t / 24), hr = t - d * 24;
  if (hr < 8) hr = 8; if (hr >= endH) { d++; hr = 8; }
  while (h > 0) { const room = endH - hr; if (h <= room) { hr += h; h = 0; } else { h -= room; d++; hr = 8; if (d > G.S.day + 30) break; } }
  return d * 24 + hr;
}

// ---------- incidents ----------
function incStart(k: IncKind, hour: number, durH: number, aff: number, txt: string, extra: Partial<Incident> = {}) {
  const st = itState(), s = G.S.day * 24 + hour, inc: Incident = { id: ++st.n, k, s: r1(s), e: r1(s + durH), aff: Math.round(aff * 100) / 100, txt, ...extra };
  st.inc.push(inc); st.m.i++; if (st.inc.length > 14) { const i = st.inc.findIndex(x => x.e < now() && (!x.st || x.st === 'done')); st.inc.splice(i >= 0 ? i : 0, 1); }
  return inc;
}
export const activeIncidents = () => itState().inc.filter(x => x.s <= now() && (x.e > now() || (x.st && x.st !== 'done')));
export const recentIncidents = () => itState().inc.filter(x => x.s <= now()).slice().reverse();
/** Hours of work lost on a day to incidents overlapping the 8 to 17 working day. */
function incidentLoss(day: number) {
  const st = itState(), n = heads(), bh = billHeads(); let all = 0, bill = 0;
  const w0 = day * 24 + 8, w1 = day * 24 + 17;
  for (const x of st.inc) {
    const o = Math.max(0, Math.min(x.e, w1) - Math.max(x.s, w0)); if (!o) continue;
    const h = o * x.aff; all += h * n; bill += h * bh;
  }
  return { all, bill };
}
const ownOffice = () => G.S.office !== 'home';
const onsiteShare = () => { const n = heads(); return n ? G.S.employees.filter(e => e.mode !== 'remote').length / n : 0; };
function restoreMult() { const T = itTeam(); return (1 - Math.min(0.4, 0.15 * (T.t2 + T.t3))) * (hasProc('dr') ? 0.7 : 1) * (G.S.day - itState().tt < 180 ? 0.85 : 1); }
function itLead(): Person | null { const T = itTeam(); return T.dir || T.mgr || T.people.slice().sort((a, b) => personOutput(b.e) - personOutput(a.e))[0]?.e || null; }
function incMail(subj: string, body: string, i?: Incident) {
  const L = itLead(), at = i ? i.s - G.S.day * 24 + 0.2 : 0; // the alert lands when the incident starts, not before
  sendMail({ t: 'itk', f: L ? 'e:' + L.id : 'x:Service desk|Automated alert|' + G.S.player.company, s: subj, b: body, h: Math.min(22, Math.max(G.S.hour + 0.2, at)) });
}

function rollIncidents() {
  const S = G.S, rng = G.rng, n = heads(), st = itState(), P = postureScore() / 100, mt = itMaturity();
  if (n < 1) return;
  const size = Math.pow(1 + n / 40, 0.6), dpm = B.time.monthDays;
  const wd = !isWeekend();
  const at = () => rng.range(8.5, 15.5);
  // office internet / ISP failure
  if (ownOffice() && wd && rng.chance(0.22 / dpm)) {
    const red = hasTool('isp2'), dur = red ? 0.25 : rng.range(2, 9) * restoreMult(), on = onsiteShare(), aff = on * (red ? 1 : hasTool('rmt') ? 0.35 : appOwned('huddle') ? 0.6 : 0.8);
    const i = incStart('isp', at(), dur, aff, red ? 'The office ISP dropped. The second carrier took over in seconds; a few calls were cut off.' : `The office ISP is down. ${Math.round(on * 100)}% of staff work at the office${hasTool('rmt') ? '; most went home and kept working on the VPN' : ' and are stuck'}.`);
    if (!red) incMail('Office internet is down', `${i.txt} The carrier estimates ${Math.ceil(dur)} hours. A second internet line would turn this into a blip.`, i);
  }
  // cloud vendor outage
  if (wd && rng.chance(0.1 / dpm)) { const dur = rng.range(1.5, 6), aff = 0.35 * (hasProc('dr') ? 0.7 : 1); incStart('cloud', at(), dur, aff, `Our cloud email and file provider is having a regional outage. People can work, slowly. ${hasProc('dr') ? 'The recovery plan moved key files to the backup site.' : ''}`); }
  // global outage of popular sites
  if (wd && rng.chance(0.04 / dpm)) incStart('global', at(), rng.range(1, 4), 0.25, 'A big content network failed and half the internet went with it. Nothing to do but wait.');
  // expired SSL certificate
  const sslP = (0.09 / dpm) * (hasProc('inv') ? 0.5 : 1) * (hasProc('chg') ? 0.4 : 1) * (mt >= 2 ? 0.5 : 1) * (n < 5 ? 0.3 : 1);
  if (wd && rng.chance(sslP)) { const dur = rng.range(2, 6) * restoreMult(), rem = 1 - onsiteShare(); incStart('ssl', at(), dur, Math.max(0.1, rem * 0.7), 'The VPN certificate expired overnight. Remote staff cannot connect until IT installs a new one.'); }
  // failed patch
  if (hasProc('patch') && wd && rng.chance((0.07 / dpm) * (hasProc('chg') ? 0.3 : 1) * (mt >= 2 ? 0.5 : 1))) { const share = rng.range(0.1, 0.4), dur = rng.range(4, 14) * restoreMult(); incStart('patch', at(), dur, share, `Last night's patch broke the sign-in agent on ${Math.round(share * 100)}% of laptops. IT is rolling it back machine by machine.`); }
  // lost laptop
  if (rng.chance(n * 0.004 / dpm)) {
    const e = rng.pick(S.employees), safe = hasTool('edr') || hasTool('mfa');
    const i = incStart('laptop', at(), 8, 1 / n, `${e.name} left a laptop in a rideshare. ${safe ? 'IT wiped it remotely and issued a spare.' : 'Nobody can wipe it remotely, and it held customer files.'}`);
    if (!safe && rng.chance(0.15)) breach(i, 'laptop', 0.5);
  }
  // phishing campaign
  if (rng.chance((0.06 + n * 0.0012) / dpm * (wd ? 1 : 0.3))) phish(false);
  // ransomware
  const risk = Math.pow(1 - P, 2) * 2 * (hasProc('patch') ? 0.6 : 1) * (hasTool('edr') ? 0.5 : 1);
  if (rng.chance(0.005 * size * risk / dpm)) ransomware();
  // stale accounts of people who left
  if (st.stale > 0 && rng.chance(st.stale * 0.006 * (hasTool('mfa') ? 0.3 : 1) * (hasTool('siem') ? 0.6 : 1))) {
    const i = incStart('stale', at(), 3, 0.02, 'Someone signed in with the account of a person who left weeks ago and downloaded files from the contract share.');
    breach(i, 'stale', 0.4);
  }
}
const isWeekend = () => weekendDay(G.S.day);
/** A phishing campaign hits the company. Training, MFA and EDR decide whether it becomes a breach. */
export function phish(force: boolean) {
  const rng = G.rng, n = heads(), tl = trainLevel();
  const hit = Math.max(3, Math.round(n * rng.range(0.3, 0.9))), clickRate = 0.12 * (1 - 0.6 * tl), clicked = Math.max(1, Math.round(hit * clickRate * rng.range(0.6, 1.4)));
  const stop = 1 - 0.55 * (1 - (hasTool('mfa') ? 0.75 : 0)) * (1 - (hasTool('edr') ? 0.35 : 0)) * (1 - 0.3 * tl) * (1 - (hasTool('siem') ? 0.25 : 0));
  const comp = force || !rng.chance(stop);
  const i = incStart('phish', rng.range(9, 15), comp ? 6 : 1, comp ? 0.01 : 0.003, `A phishing email posing as a customer's document-signing request reached ${hit} inboxes and ${clicked} ${clicked === 1 ? 'person' : 'people'} clicked. ${comp ? 'One mailbox was taken over and used to send more phishing to customers.' : hasTool('mfa') ? 'Multi-factor sign-in stopped the stolen passwords. Nothing was lost.' : 'The links were blocked before anyone typed a password.'}`);
  if (comp) breach(i, 'phish', 0.6); else log(`Phishing attempt: ${clicked} of ${hit} people clicked, nothing was lost.${tl < 0.3 ? ' Security training would cut the clicks.' : ''}`);
  return i;
}
export function ransomware() {
  const rng = G.rng, bak = hasTool('bak'), dr = hasProc('dr'), edr = hasTool('edr');
  const aff = edr ? rng.range(0.2, 0.45) : rng.range(0.7, 0.95), days = bak ? (dr ? 0.4 : 0.8) : rng.range(2.5, 5) * (dr ? 0.7 : 1), dur = Math.max(6, days * 24 * restoreMult());
  const i = incStart('ransom', 7.5, dur, aff, `Ransomware encrypted ${Math.round(aff * 100)}% of company laptops and the file server overnight. ${bak ? 'The immutable backups are clean: IT is restoring.' : 'There are no clean backups. Restoring by hand will take days.'}`);
  breach(i, 'ransom', 1);
  toast('Ransomware: most of the company cannot work', 'bad');
  return i;
}
function breach(i: Incident, k: string, sev: number) {
  const S = G.S, st = itState();
  i.st = 'contain'; i.dl = S.day + 2; i.sev = sev; i.out = []; st.br = S.day;
  const T = itTeam();
  log(`Security incident: ${INC_NAME[i.k]}. ${i.txt} Decide how to contain it in the IT Help Desk app${T.sec + T.t3 > 0.5 ? ' (your security staff will act in two days if you do not)' : ''}.`, 'bad');
  incMail(`Security incident: ${lc(INC_NAME[i.k])}`, `${i.txt}\n\nWe need to contain it, then decide what to tell customers. Federal contracts (DFARS 7012) expect a report within 72 hours of discovery.\n\nThe options are in the IT Help Desk app, under Incidents.`, i);
}
export interface IncOpt { id: string; label: string; note: string }
export function incidentOptions(i: Incident): IncOpt[] {
  const n = heads(), T = itTeam();
  if (i.st === 'contain') {
    const ir = irCost(i), out: IncOpt[] = [
      { id: 'ir', label: 'Bring in an incident response firm', note: `${money(ir)}. Contained in a day, the scope is known and the downtime shrinks by a third.` },
      { id: 'self', label: 'Handle it in house', note: T.sec + T.t3 >= 0.5 ? 'Free. Your security and senior IT staff contain it.' : 'Free, but nobody on staff has done this before: the outage runs longer and the scope stays unclear.' },
    ];
    if (i.k === 'ransom' && !hasTool('bak')) out.push({ id: 'pay', label: 'Pay the ransom', note: `${money(ransomCost())}. Systems back in about a day, if the key works. The data may still leak, and paying invites the next attack.` });
    return out;
  }
  if (i.st === 'notify') {
    const def = defenseWork();
    return [
      { id: 'tell', label: 'Notify affected customers within 72 hours', note: `Relationships dip a little with ${custOffices().length || 'your'} customer office${custOffices().length === 1 ? '' : 's'}.${def && postureScore() < 35 ? ' With a weak posture on defense work, expect a DCSA review of your clearances.' : ' It is the rule, and it is remembered kindly.'}` },
      { id: 'wait', label: 'Wait until the investigation is done', note: `No hit now. If customers find out first (${Math.round(discoverP(i) * 100)}% likely), relationships and reputation take a heavy hit${def ? ', a contract may be cut short and your clearances reviewed' : ''}.` },
    ];
  }
  return [];
}
const irCost = (i: Incident) => Math.round(Math.min(250000, 25000 + heads() * 150 * (i.sev || 1)) / 1000) * 1000;
const ransomCost = () => Math.max(20000, Math.round(heads() * 1500 / 1000) * 1000);
const custOffices = () => [...new Set(G.S.contracts.filter(c => !c.terminated).map(c => c.office || c.agency))];
const defenseWork = () => G.S.contracts.some(c => AGENCIES.find(a => a.id === c.agency)?.defense);
const discoverP = (i: Incident) => Math.min(0.85, 0.3 + (i.sev || 0.5) * 0.4 + ((i.out || []).includes('scope-unclear') ? 0.15 : 0));
/** Decide a step of a breach. by: who decided (for the log). */
export function decideIncident(id: number, opt: string, by = ''): string {
  const S = G.S, st = itState(), i = st.inc.find(x => x.id === id); if (!i || !i.st || i.st === 'done') return 'That incident is closed.';
  const rng = G.rng;
  if (i.st === 'contain') {
    if (opt === 'ir') { const c = irCost(i); if (S.cash < c && !by) return `The firm wants ${money(c)} up front.`; post(S, { d: S.day, a: 'overhead', pl: -c, cash: -c, m: 'Incident response firm: ' + INC_NAME[i.k] }); st.m.c += c; i.cost = (i.cost || 0) + c; i.e = r1(now() + Math.max(2, (i.e - now()) * 0.66)); i.out!.push('ir'); }
    else if (opt === 'pay') { const c = ransomCost(); if (S.cash < c) return `The ransom is ${money(c)}.`; post(S, { d: S.day, a: 'overhead', pl: -c, cash: -c, m: 'Ransom payment' }); st.m.c += c; i.cost = (i.cost || 0) + c; i.e = r1(Math.min(i.e, now() + 20)); i.sev = Math.min(1, (i.sev || 1) + 0.1); i.out!.push('paid'); }
    else { const T = itTeam(); if (T.sec + T.t3 < 0.5) { i.e = r1(i.e + (i.e - now()) * 0.5 + 12); i.out!.push('scope-unclear'); } i.out!.push('self'); }
    i.st = 'notify'; i.dl = S.day + 2; i.by = by || 'you';
    log(`${by ? by + ' contained' : 'You chose how to contain'} the ${lc(INC_NAME[i.k])}: ${opt === 'ir' ? 'an incident response firm is on site' : opt === 'pay' ? 'the ransom is paid and the decryption key is on its way' : 'the team is handling it in house'}. Next: what to tell customers.`);
  } else if (i.st === 'notify') {
    const offs = custOffices(), def = defenseWork(), weak = postureScore() < 35;
    if (opt === 'tell') {
      for (const o of offs) addRel(o, -2 * (i.sev || 1));
      S.rep = Math.max(0, S.rep - 0.5);
      if (def && weak) { st.dcsa = S.day + 45; log('You reported the breach on time. DCSA opened a review of your security program: bids that need clearances are harder for 45 days.', 'bad'); }
      else log(`You notified ${offs.length} customer office${offs.length === 1 ? '' : 's'} within 72 hours. They were not happy, but they noticed you followed the rules.`);
      i.out!.push('told');
    } else {
      i.out!.push('quiet');
      if (rng.chance(discoverP(i))) {
        for (const o of offs) addRel(o, -8 * (i.sev || 1));
        S.rep = Math.max(0, S.rep - 3);
        let cut = '';
        if (def && weak && rng.chance(0.3)) { const c = S.contracts.filter(x => !x.terminated && AGENCIES.find(a => a.id === x.agency)?.defense && x.monthsDone < x.months - 1).sort((a, b) => a.annual - b.annual)[0]; if (c) { c.months = c.monthsDone + 1; cut = ` ${buyer(c.office || c.agency)?.short || 'The customer'} will end ${c.title} at the end of this month.`; } }
        if (def) st.dcsa = S.day + 90;
        log(`Customers learned about the breach from someone else.${cut} Reputation and relationships took a heavy hit${def ? ', and DCSA is reviewing your clearances for 90 days' : ''}.`, 'bad');
        toast('Customers found out about the breach', 'bad');
      } else log('The breach stayed quiet. The investigation closed without customers asking about it.');
    }
    i.st = 'done'; i.dl = undefined;
  }
  changed(); return '';
}
/** Two days without a decision: security staff decide, or the default (slow, quiet) happens. */
function dailyDecisions() {
  const S = G.S, T = itTeam();
  for (const i of itState().inc) {
    if (!i.st || i.st === 'done' || (i.dl || 0) > S.day) continue;
    const who = T.ciso || (T.sec > 0.3 ? T.people.find(p => p.tier === 'Security')?.e : null) || T.dir || T.mgr;
    if (who) decideIncident(i.id, i.st === 'contain' ? (S.cash > irCost(i) * 3 && postureScore() < 50 ? 'ir' : 'self') : 'tell', who.name);
    else decideIncident(i.id, i.st === 'contain' ? 'self' : 'wait', 'Nobody');
  }
}

// ---------- investments ----------
export function toolMonthly(t: ToolDef) { return t.monthly + t.perUser * heads(); }
export function toolBlock(t: ToolDef): string {
  if (t.needOffice && !ownOffice()) return 'Needs an office: your home internet is the office internet.';
  if (G.S.cash < toolMonthly(t) * 2) return `Needs ${money(toolMonthly(t) * 2)} cash (two months).`;
  return '';
}
export function buyTool(id: string): string {
  const t = IT_TOOLS.find(x => x.id === id); if (!t) return 'Unknown tool.'; const st = itState();
  if (st.tl[id] != null) return 'Already running.';
  const b = toolBlock(t); if (b) return b;
  st.tl[id] = G.S.day; const c = Math.round(toolMonthly(t) / 2);
  if (c) { post(G.S, { d: G.S.day, a: 'software', pl: -c, cash: -c, m: `${t.name}: setup and first half month` }); st.m.c += c; }
  log(`You rolled out ${lc(t.name)} for ${money(toolMonthly(t))} a month.`, 'good'); postKey = ''; changed(); return '';
}
export function cancelTool(id: string): string { const st = itState(); if (st.tl[id] == null) return ''; delete st.tl[id]; postKey = ''; log(`You cancelled ${lc(IT_TOOLS.find(x => x.id === id)!.name)}.`); changed(); return ''; }
export function procBlock(p: ProcDef): string {
  const st = itState(), T = itTeam(), mt = itMaturity(), it = T.people.filter(x => x.tier !== 'Security');
  if (st.pr[p.id] != null) return '';
  if (p.id === 'inv' && !it.length) return 'Needs someone in IT on the Operations team.';
  if (p.id === 'patch' && !it.some(x => x.tier !== 'Tier 1')) return 'Needs a mid-level or senior IT person.';
  if (p.id === 'chg' && (mt < 1 || !it.some(x => ['Tier 3', 'IT manager', 'Director'].includes(x.tier)))) return mt < 1 ? 'Needs Managed maturity first.' : 'Needs a senior IT person or an IT manager.';
  if (p.id === 'cat' && (mt < 2 || !(T.mgr || T.dir))) return mt < 2 ? 'Needs Defined maturity first.' : 'Needs an IT manager or director.';
  if (G.S.cash < p.cost(heads())) return `Needs ${money(p.cost(heads()))} cash.`;
  return '';
}
export function adoptProc(id: string): string {
  const p = IT_PROCS.find(x => x.id === id); if (!p) return 'Unknown process.'; const st = itState();
  if (st.pr[id] != null) return 'Already in place.';
  const b = procBlock(p); if (b) return b;
  const c = p.cost(heads()); post(G.S, { d: G.S.day, a: 'overhead', pl: -c, cash: -c, m: `IT process: ${p.name}` }); st.m.c += c;
  st.pr[id] = G.S.day; postKey = ''; teamKey = '';
  const lv = itMaturity();
  log(`${p.name} is in place (${money(c)}).${lv ? ` IT maturity: ${MATURITY[lv].name}.` : ''}`, 'good'); changed(); return '';
}
export const trainingCost = () => 500 + heads() * 18;
/** Security awareness training for everyone: an hour of each person's time and a fee. */
export function runTraining(): string {
  const S = G.S, st = itState(), c = trainingCost(); if (S.day - st.tr < 60) return 'Everyone took the training less than two months ago.';
  if (S.cash < c) return `Training costs ${money(c)}.`;
  const err = adminTask('Scheduling security training', 2, 0.5); if (err) return err;
  post(S, { d: S.day, a: 'training', pl: -c, cash: -c, m: 'Security awareness training' }); st.m.c += c; st.tr = S.day;
  addLoss(S.day, billHeads() * 1); st.m.lh += heads(); st.m.lb += billHeads();
  postKey = ''; log(`Everyone took security awareness training (${money(c)} and an hour each). Phishing clicks should drop.`, 'good'); changed(); return '';
}
export const tabletopCost = () => 1500 + Math.min(8000, heads() * 20);
/** A tabletop exercise: you walk through a mock incident with the team. Reveals the gaps; outages run shorter for six months. */
export function runTabletop(): string {
  const S = G.S, st = itState(), c = tabletopCost(); if (S.day - st.tt < 90) return 'You ran one less than three months ago.';
  if (S.cash < c) return `The facilitator costs ${money(c)}.`;
  const err = adminTask('Tabletop exercise', 10, 3); if (err) return err;
  post(S, { d: S.day, a: 'training', pl: -c, cash: -c, m: 'Tabletop exercise facilitator' }); st.m.c += c; st.tt = S.day; postKey = '';
  const gaps = tabletopGaps();
  log(`Tabletop exercise done: a mock ransomware attack. ${gaps.length ? 'Gaps found: ' + gaps.join('; ') + '.' : 'The plan held up.'}`, gaps.length ? '' : 'good'); changed(); return '';
}
export function tabletopGaps(): string[] {
  const g: string[] = [];
  if (!hasTool('bak')) g.push('no backups an attacker could not delete');
  if (!hasProc('dr')) g.push('no written recovery plan, so nobody knew who calls whom');
  if (!hasTool('mfa')) g.push('a stolen password is enough to get in');
  if (!hasTool('rmt') && ownOffice()) g.push('if the office goes down, nobody can work from home at full speed');
  if (ownOffice() && !hasTool('isp2')) g.push('one internet line at the office');
  const T = itTeam(); if (T.sec + T.t3 < 0.5) g.push('nobody on staff has run an incident before');
  return g;
}
export function refreshCost() { return Math.ceil(heads() / 3) * 1300; }
/** Replace the oldest third of the laptop fleet. */
export function refreshLaptops(): string {
  const S = G.S, st = itState(), c = refreshCost(); if (S.cash < c) return `A refresh of ${Math.ceil(heads() / 3)} laptops costs ${money(c)}.`;
  if (st.ag < 300) return 'The fleet is young. Nothing to replace yet.';
  post(S, { d: S.day, a: 'overhead', pl: -c, cash: -c, m: `Laptop refresh (${Math.ceil(heads() / 3)} machines)` }); st.m.c += c;
  st.ag = Math.max(120, st.ag * 0.55); log(`You replaced the oldest third of the laptops (${money(c)}). Fewer hardware tickets ahead.`, 'good'); changed(); return '';
}

// ---------- daily and monthly ----------
/** Ticket volume per working day. */
export function ticketRate() {
  const n = heads(), st = itState(), remote = 1 - onsiteShare(), ageY = st.ag / 365, mt = itMaturity();
  return n * 0.03 * (1 + 0.3 * remote) * (1 + Math.max(0, ageY - 2.5) * 0.3) * [1, 0.9, 0.8, 0.7][mt] * (appOwned('fixit') ? 0.95 : 1);
}
export function dailyIT() {
  const S = G.S; if (!S || S.gameOver) return;
  const st = itState(), rng = G.rng, n = heads();
  teamKey = ''; postKey = '';
  // month roll
  const m = monthOf(S.day);
  if (st.m.m !== m) { st.hist.push(st.m); if (st.hist.length > 24) st.hist.shift(); st.m = newMonth(m); monthlyIT(); }
  // headcount changes that came by other paths (acquisitions): provision them too
  const exp = st.hc + st.pj - st.pl, diff = n - exp;
  if (diff > 0) for (let i = 0; i < Math.min(diff, 40); i++) addTicket('on', rng.pick(S.employees).id, '', S.day * 24 + rng.range(8, 12));
  else if (diff < 0) for (let i = 0; i < Math.min(-diff, 40); i++) addTicket('off', '', 'A former employee', S.day * 24 + rng.range(8, 12));
  st.hc = n; st.pj = 0; st.pl = 0;
  st.ag += 1;
  // finalize what got done since yesterday
  const t = now();
  for (const x of st.q) if (x.r != null && x.r <= t && x.a === 's') closeTicket(x, x.r, 'staff');
  st.q = st.q.filter(x => !(x.r != null && x.r <= t));
  // the founder's own tickets that waited too long: the employee gives up and works around it
  for (const x of st.q) if (x.a === 'y') { chargeLoss(x, t); if (t - x.t > 24 * 6 && x.k !== 'off') { x.r = t; closeTicket(x, t, 'gone'); } }
  st.q = st.q.filter(x => !(x.r != null && x.r <= t));
  for (const x of st.q) if (x.a === 's') chargeLoss(x, t);
  // today's tickets
  if (n > 0) {
    // saves from before IT existed: a stopgap vendor takes most tickets for the first 60 days so the founder isn't buried
    const grace = (st as any).b0 != null && S.day - (st as any).b0 < 60 && S.day > 90 && itTeam().fte < 0.5;
    const lam = (grace ? Math.min(3, ticketRate()) : ticketRate()) * (isWeekend() ? 0.2 : 1), k = Math.floor(lam * rng.range(0.75, 1.25) + rng.next());
    const kinds = (Object.keys(TICKETS) as TicketKind[]).filter(x => TICKETS[x].w > 0), tw = kinds.reduce((a, x) => a + TICKETS[x].w, 0);
    for (let i = 0; i < k; i++) {
      let r = rng.next() * tw, kind = kinds[0]; for (const x of kinds) { r -= TICKETS[x].w; if (r <= 0) { kind = x; break; } }
      if (kind === 'net' && n < 8) kind = 'vpn';
      if (kind === 'lap' && rng.chance(Math.min(0.5, Math.max(0, st.ag / 365 - 2) * 0.2))) kind = 'lap';
      const p = rng.chance(0.12) ? Math.max(1, TICKETS[kind].p - 1) : TICKETS[kind].p;
      addTicket(kind, rng.pick(S.employees).id, '', S.day * 24 + rng.range(8, 17.5), p);
    }
  }
  if (hasITStaff()) for (const x of st.q) if (x.a === 'y') x.a = 's'; // new IT staff take over your queue
  schedule();
  // urgent founder tickets: a message from the person stuck
  const mine = st.q.filter(x => x.a === 'y' && x.p <= 2 && x.t >= S.day * 24);
  if (mine.length && st.mail !== S.day) {
    const x = mine[0], e = S.employees.find(p => p.id === x.e);
    if (e) { st.mail = S.day; sendMail({ t: 'itk', f: 'e:' + e.id, s: `Urgent: ${lc(TICKETS[x.k].name)}`, b: `Sorry to bother you directly. ${ticketText(x).replace(/^\S+ /, 'I ')}${x.k === 'net' ? ', and the whole team is stuck' : ''}. There is nobody in IT, so it is in your queue in the IT Help Desk app.${mine.length > 1 ? ` ${mine.length - 1} more urgent ticket${mine.length > 2 ? 's are' : ' is'} waiting too.` : ''}`, h: Math.max(S.hour + 0.2, x.t - S.day * 24) }); }
  }
  // incidents
  rollIncidents(); dailyDecisions();
  // working time lost today to incidents
  const L = incidentLoss(S.day); if (L.all) { st.m.lh += L.all; st.m.lb += L.bill; addLoss(S.day, L.bill); }
  // SLA pressure fades
  st.pen = Math.round(st.pen * 0.9 * 100) / 100;
  if (st.dcsa && st.dcsa < S.day) st.dcsa = 0;
  // IT as a service: customers notice a well-run shop
  if (itMaturity() >= 2 && S.day % 7 === 3 && rng.chance(itMaturity() >= 3 ? 0.25 : 0.12)) itServiceOpp();
}
function monthlyIT() {
  const S = G.S, st = itState(); let c = 0;
  for (const t of IT_TOOLS) if (st.tl[t.id] != null) { if (t.needOffice && !ownOffice()) continue; c += toolMonthly(t); }
  if (c) { post(S, { d: S.day, a: 'software', pl: -c, cash: -c, m: 'Security and IT tools' }); st.m.c += c; }
  if (st.ov) { log(`The IT queue overflowed: ${st.ov} tickets last month were never worked. Hire IT staff.`, 'bad'); st.ov = 0; }
}
/** A help desk or managed services opportunity, drawn from the regular generator with an IT operations scope. */
export function itServiceOpp(): Opp | null {
  const S = G.S, rng = G.rng; let o: Opp;
  let tries = 0;
  do { try { o = genOpp({ stage: 'sources', seen: 'forecast' }); } catch { return null; } } while (['micro', 'vehicle', 'sub'].includes(o.tier) && ++tries < 4);
  if (['micro', 'vehicle', 'sub'].includes(o.tier)) return null;
  const titles = [...SERVICES.itops.filter(t => /Help Desk|Network/.test(t)), 'Managed IT Services', 'Service Desk Modernization', 'End-User Device Management'];
  o.domain = 'itops'; o.naics = NAICS.itops; o.title = rng.pick(titles) + (o.tier === 'fo' ? ' (Enterprise)' : '');
  o.lcats[0].fn = 'itops'; // the main labor category follows the domain; a PM line on big jobs stays
  (o as any).itsvc = 1;
  S.opps.push(o); itState().svc++;
  log(`${buyer(o.office)?.short || 'An agency'} posted a sources sought for ${o.title}. Your own help desk is a reference.`, 'good');
  return o;
}

// ---------- effects elsewhere ----------
/** Morale line for moraleTarget: IT tickets left unfixed past their SLA. One company-wide number. */
export function itMorale(): [string, number] | null {
  const st = (G.S as any).it as ITState | undefined; if (!st || st.pen < 0.3) return null;
  const v = -Math.min(5, Math.round(st.pen / Math.max(5, heads()) * 15 * 10) / 10); return v <= -0.1 ? ['IT tickets not fixed on time', v] : null;
}
/** Readiness check for a credential audit (credBlocker). */
export function itCredBlock(id: string): string {
  if (!G.S || (id !== 'cmmc2' && id !== 'iso27001')) return '';
  const need = id === 'cmmc2' ? 40 : 35, mt = itMaturity(), have = postureScore() + (mt >= 3 ? 8 : mt >= 2 ? 4 : 0);
  return have < need ? `Security posture ${have} of ${need} needed for the audit (IT Help Desk app)` : '';
}
/** Win-chance lines where cyber and IT matter (credEffects). */
export function itBidLines(o: Opp): [string, number][] {
  const S = G.S, out: [string, number][] = []; if (!S || !(S as any).it) return out;
  const st = itState(), p = postureScore(), def = AGENCIES.find(a => a.id === o.agency)?.defense;
  if (o.domain === 'cyber' || (def && o.value >= 1e6)) { if (p >= 70) out.push([`Strong security posture (${p})`, o.domain === 'cyber' ? 3 : 1]); else if (p < 20 && S.employees.length >= 10) out.push([`Weak security posture (${p})`, o.domain === 'cyber' ? -3 : -1]); }
  if (S.day - st.br < 180 && (o.domain === 'cyber' || def)) out.push(['A security breach in the last six months', -3]);
  if (st.dcsa > S.day && o.reqClear) out.push(['DCSA review of your security program', -8]);
  if (o.domain === 'itops') { const mt = itMaturity(); if (mt) out.push([`Your own IT runs at ${MATURITY[mt].name} maturity`, [0, 1, 3, 6][mt]]); }
  return out;
}

// ---------- read-outs for the app ----------
export function itMonthStats() { const st = itState(); return [...st.hist, st.m]; }
export function itAssets() {
  const S = G.S, st = itState(), n = heads();
  return { laptops: n, spares: Math.max(1, Math.round(n * 0.05)), ageY: Math.round(st.ag / 36.5) / 10, refresh: st.ag > 900, office: n, vpn: n - S.employees.filter(e => e.mode === 'onsite').length };
}
export function itMonthlyCost() { let c = 0; for (const t of IT_TOOLS) if (hasTool(t.id) && !(t.needOffice && !ownOffice())) c += toolMonthly(t); return c; }
export function itSlaMet(m: ITMonth) { return m.ok + m.ms ? m.ok / (m.ok + m.ms) : 1; }
