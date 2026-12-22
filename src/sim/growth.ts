// GovCon Tycoon: people grow on the job. Each month, everyone doing real work earns development points
// (the same e.cp pool that coaching one-on-ones fill, meetings.ts). Ten points is one skill step, at most one
// step every 60 days. What helps: billable contract work, a more senior teammate on the same contract or
// workstream (a mentor), the career paths program (engagement.ts), the learning library app, and being early
// in your career. People near the top of the scale learn slowly. Called from time.ts after monthClose().
import { G, log, moneyShort } from './ctx';
import { staffChanged, BOSS } from './derived';
import { appBoost } from './apps';
import { life, promoBlock, promote, hrTier, hrOrg } from './lifecycle';
import type { Person } from '../core/state';
import { LEVELS } from '../config/balance';
import { org, sendMail } from './reports';
import { traitOf } from './politics';
import { pdNeeds, pdAdd, pdRunner } from './peopledesk';
pdRunner('promo', d => promote(d.eid));
import { ASPIRATIONS, aspirationOf } from './bio';

const RANK: Record<string, number> = { intern: 0, junior: 1, mid: 2, senior: 3, manager: 4, director: 5, vp: 6, svp: 7, c: 8 };
const rank = (e: Person) => RANK[e.level] ?? 2;
const r1 = (v: number) => Math.round(v * 10) / 10;

export interface Growth { pts: number; parts: [string, number][] }
/** This month's development points for one person and where they come from. */
export function growthOf(e: Person, byTeam?: Map<string, Person[]>): Growth {
  const x = e as any, parts: [string, number][] = [];
  if (x.pre || e.assign === 'bench' || (x.plv && x.plv >= G.S.day)) return { pts: 0, parts };
  const onC = e.assign.startsWith('c:');
  parts.push([onC ? 'Contract work' : 'Day-to-day work', onC ? 0.7 : 0.45]);
  const team = byTeam?.get(e.assign) || G.S.employees.filter(o => o.assign === e.assign);
  const named = mentorOf(e);
  const mentor = named ? null : team.find(o => o !== e && o.fn === e.fn && (rank(o) > rank(e) || o.skill >= e.skill + 2));
  if (named) { parts.push([`Mentored by ${named.name.split(' ')[0]}`, 1.1]); if (traitOf(named) === 'mentor') parts.push([`${named.name.split(' ')[0]} loves teaching`, 0.4]); }
  else if (mentor) parts.push([`Learning from ${mentor.name.split(' ')[0]}`, 0.6]);
  else if (team.some(o => o !== e && o.skill >= e.skill + 2)) parts.push(['Stronger teammates', 0.3]);
  const P = life().prog; if (P.career) parts.push(['Career paths program', 0.5]);
  const lib = appBoost('train.speed'); if (lib > 0) parts.push(['Learning library', r1(lib * 2)]);
  if (x.cp != null && x.cpUp != null && G.S.day - x.cpUp < 30) parts.push(['Still settling into the last step', -0.3]);
  let pts = parts.reduce((a, p) => a + p[1], 0);
  const stage = e.level === 'intern' ? 1.6 : e.level === 'junior' ? 1.35 : e.skill >= 8 ? 0.35 : e.skill >= 6 ? 0.7 : 1;
  if (stage !== 1) { parts.push([stage > 1 ? 'Early career, learning fast' : 'Near the top, learning slowly', r1(pts * (stage - 1))]); pts *= stage; }
  if (e.morale < 35) { parts.push(['Checked out (low morale)', r1(-pts * 0.5)]); pts *= 0.5; }
  return { pts: Math.max(0, r1(pts)), parts };
}
/** Months to the next skill step at this pace, or null. */
export function monthsToStep(e: Person) { const g = growthOf(e), cp = (e as any).cp || 0; return e.skill >= 10 || g.pts <= 0 ? null : Math.max(1, Math.ceil((10 - cp) / g.pts)); }

// ---------- mentoring pairs ----------
// You pair a junior person with a stronger colleague in the same skill. The mentee learns much faster and both
// like it; the mentor gives up about 4% of their output per mentee, two at most.
export const MAX_MENTEES = 2, MENTOR_COST = 0.04;
export function mentorOf(e: Person): Person | null { const id = (e as any).mentor; return id ? G.S.employees.find(o => o.id === id) || null : null; }
export const menteesOf = (m: Person) => G.S.employees.filter(o => (o as any).mentor === m.id);
/** People who could mentor e: same skill area, clearly stronger, with room for another mentee. Best first. */
export function mentorChoices(e: Person, max = 8): Person[] {
  const cur = (e as any).mentor;
  return G.S.employees.filter(o => o !== e && !(o as any).pre && o.fn === e.fn && (o.skill >= e.skill + 2 || rank(o) >= rank(e) + 2) && o.skill >= 5 && (o.id === cur || ((o as any).mtees || 0) < MAX_MENTEES))
    .sort((a, b) => (traitOf(b) === 'mentor' ? 1 : 0) - (traitOf(a) === 'mentor' ? 1 : 0) || b.skill - a.skill || ((a as any).mtees || 0) - ((b as any).mtees || 0)).slice(0, max);
}
function recount() { const n: Record<string, number> = {}; for (const e of G.S.employees) { const m = (e as any).mentor; if (m) n[m] = (n[m] || 0) + 1; } for (const e of G.S.employees) { const x = e as any; if (n[e.id]) x.mtees = n[e.id]; else delete x.mtees; } staffChanged(); }
export function setMentor(eid: string, mid: string): string {
  const e = G.S.employees.find(o => o.id === eid); if (!e) return 'Nobody by that name.';
  const x = e as any;
  if (!mid) { if (x.mentor) { const m = mentorOf(e); delete x.mentor; recount(); log(`${e.name} no longer has a set mentor${m ? ` (${m.name} has their time back)` : ''}.`); } return ''; }
  const m = G.S.employees.find(o => o.id === mid); if (!m) return 'That mentor is not on the team.';
  if (!mentorChoices(e, 999).includes(m)) return `${m.name} cannot take ${e.name.split(' ')[0]} on: they need the same skill, a clearly higher level, and fewer than ${MAX_MENTEES} mentees.`;
  x.mentor = m.id; recount(); (G.S as any).pairsMade = ((G.S as any).pairsMade || 0) + 1;
  log(`${m.name} is now mentoring ${e.name}. Expect faster growth, a happier junior, and a slightly busier ${m.name.split(' ')[0]}.`, 'good');
  return '';
}

// ---------- span of control ----------
// Each team's lead manages the rest of it. A real manager handles about ten people, a senior about six, anyone
// else about four. Past that, the team feels neglected; a manager-level lead within span makes it a good team.
export function spanCap(lead: Person) { const r = rank(lead); return r >= 4 ? 10 : r >= 3 ? 6 : 4; }
export function updateSpans() {
  const O = org();
  for (const e of G.S.employees) { delete (e as any).span; delete (e as any).boss; }
  for (const [a, g] of O.groups) {
    const l = O.lead.get(a); if (!l || a === 'bench' || g.length < 3) continue;
    const n = g.length - 1, cap = spanCap(l), v = n > cap * 1.6 ? -3 : n > cap ? -1.5 : rank(l) >= 4 ? 1 : 0;
    if (v) for (const e of g) if (e !== l) (e as any).span = v;
    const bt = BOSS[traitOf(l)]; if (bt) for (const e of g) if (e !== l) (e as any).boss = traitOf(l);
  }
}

export function monthlyGrowth() {
  const S = G.S, ups: string[] = [], byTeam = new Map<string, Person[]>();
  for (const e of S.employees) { const x = e as any; if (x.mentor && !S.employees.some(o => o.id === x.mentor)) { log(`${e.name} lost their mentor when they left the company.`); delete x.mentor; } }
  recount();
  for (const e of S.employees) { let a = byTeam.get(e.assign); if (!a) byTeam.set(e.assign, a = []); a.push(e); }
  // SBA mentor-protege (partners.ts 'mpp'): the mentor's people coach two of yours a month
  { const mp = (S as any).mpp; if (mp && mp.until > S.day) { const pool = S.employees.filter(e => e.skill < 10 && !(e as any).cof && !(e as any).pre).sort((a, b) => ((a as any).cp || 0) - ((b as any).cp || 0)).slice(0, 2); for (const e of pool) (e as any).cp = r1(((e as any).cp || 0) + 3); if (pool.length) log(`Mentors from ${mp.co} coached ${pool.map(e => e.name).join(' and ')} this month.`); } }
  for (const e of S.employees) {
    const x = e as any; if (e.skill >= 10) continue;
    const g = growthOf(e, byTeam); if (!g.pts) continue;
    x.cp = r1((x.cp || 0) + g.pts);
    if (x.cp >= 10 && S.day - (x.cpUp ?? -999) >= 60) { x.cp = r1(x.cp - 10); e.skill++; x.cpUp = S.day; x.grew = (x.grew || 0) + 1; e.morale = Math.min(100, e.morale + 3); ups.push(`${e.name} (${e.skill})`); }
  }
  // promotion readiness: people who qualify (lifecycle.ts promoBlock) and wait too long start to feel passed over
  const ready: string[] = [];
  for (const e of S.employees) {
    const x = e as any, band = LEVELS.find(l => l.id === e.level), ok = !!band && !x.cof && !x.pre && e.skill > band.skill[1] && !promoBlock(e); // outgrown their band
    if (!ok) { delete x.ready; delete x.passed; continue; }
    if (x.ready == null) { x.ready = S.day; ready.push(e.name); }
    const w = S.day - x.ready; x.passed = w >= 240 ? 2 : w >= 120 ? 1 : 0; if (!x.passed) delete x.passed;
  }
  // an HR team runs a monthly promotion cycle, so a big company does not depend on you remembering
  if (hrTier() >= 2) {
    const due = S.employees.filter(e => (e as any).ready != null && S.day - (e as any).ready >= 60).sort((a, b) => (a as any).ready - (b as any).ready).slice(0, Math.max(2, Math.ceil(S.employees.length / 25)));
    if (pdNeeds('promo')) {
      const hr = hrOrg().lead, by = hr ? hr.name : 'HR';
      let q = 0; for (const e of due) if (pdAdd('promo', 'promo:' + e.id, by, `Promote ${e.name}`, `Ready for ${Math.floor((S.day - (e as any).ready) / 30)} months: skill ${e.skill}, past the top of their level.`, { eid: e.id })) q++;
      if (q) log(`HR's promotion cycle: ${q} promotion${q > 1 ? 's' : ''} wait for your sign-off on the People desk.`, 'good');
    } else {
    const done = due.filter(e => !promote(e.id, true)).map(e => e.name);
    if (done.length) log(`HR's promotion cycle: ${done.slice(0, 4).join(', ')}${done.length > 4 ? ` and ${done.length - 4} more` : ''} moved up.`, 'good');
    }
  }
  if (ready.length) log(`Ready for promotion: ${ready.slice(0, 4).join(', ')}${ready.length > 4 ? ` and ${ready.length - 4} more` : ''}. They have outgrown their level: promote them in HR before they feel passed over.`, 'good');
  updateSpans();
  if (ups.length) { staffChanged(); log(`Grown on the job this month: ${ups.slice(0, 5).join(', ')}${ups.length > 5 ? ` and ${ups.length - 5} more` : ''}. Skill goes up one step; they are proud of it.`, 'good'); }
  talentReport(ups, ready);
}

const list = (a: string[], n = 6) => a.length > n ? `${a.slice(0, n).join(', ')} and ${a.length - n} more` : a.join(', ');
/** With HR staff, the HR lead mails a short talent note at the start of each month: who grew, who is ready, who feels passed over, where teams are too big, and who could use a mentor. */
function talentReport(ups: string[], ready: string[]) {
  const S = G.S as any, h = hrOrg(); if (!h.tier || !h.lead || S.employees.length < 6) return;
  const ppl = S.employees.filter((e: any) => !e.pre && !e.cof) as Person[];
  const passed = ppl.filter(e => (e as any).passed).sort((a, b) => (b as any).passed - (a as any).passed || (a as any).ready - (b as any).ready);
  const waiting = ppl.filter(e => (e as any).ready != null && !(e as any).passed && (e as any).ready !== S.day);
  const big = new Set<string>(); for (const e of ppl) if (((e as any).span || 0) < 0) big.add(e.assign);
  const lone = ppl.filter(e => ['intern', 'junior'].includes(e.level) && !(e as any).mentor && mentorChoices(e, 1).length);
  const promos = (S.promos || 0) - (S.promosRep ?? (S.promos || 0)); S.promosRep = S.promos || 0;
  const gone = ((S.exits || []) as { d: number; why: string }[]).filter(x => S.day - x.d <= 30), why = new Map<string, number>();
  for (const x of gone) why.set(x.why, (why.get(x.why) || 0) + 1);
  const top = [...why.entries()].sort((a, b) => b[1] - a[1])[0];
  const benchN = ppl.filter(e => e.assign === 'bench' && S.day - (e.hiredDay ?? 0) > 30).length;
  if (!ups.length && !ready.length && !passed.length && !big.size && !lone.length && !promos && !gone.length && benchN < 2) return;
  const b: string[] = [`Here is where our people stand this month.`];
  if (ups.length) b.push(`Grew a skill step: ${list(ups)}.`);
  if (promos > 0) b.push(`Promotions since my last note: ${promos}.`);
  if (ready.length) b.push(`Newly ready for promotion: ${list(ready)}. They have outgrown their level.`);
  if (waiting.length) b.push(`Still waiting on a promotion: ${waiting.length}.${h.tier >= 2 ? ' Our monthly promotion cycle moves the longest waiting up after two months.' : ' I can flag them, but you approve promotions in HR.'}`);
  if (passed.length) b.push(`Feeling passed over: ${list(passed.map(e => `${e.name} (${Math.round((S.day - (e as any).ready) / 30)} mo)`), 5)}. Morale drops the longer they wait, and they are the ones rivals call.`);
  if (big.size) b.push(`${big.size} team${big.size > 1 ? 's are' : ' is'} too big for one lead. Add a manager or split the work (Team, Org chart).`);
  const hot: string[] = []; { const O = org(); for (const [a, g] of O.groups) { const l = O.lead.get(a); if (l && a !== 'bench' && g.length >= 3 && traitOf(l) === 'hothead') hot.push(l.name); } }
  const me = hot.indexOf(h.lead.name); if (me >= 0) hot.splice(me, 1);
  if (hot.length || me >= 0) b.push(`${hot.length ? `Hotheaded team leads: ${list(hot, 4)}.${me >= 0 ? ' I am told I am one of them.' : ''}` : 'I am told I am a hotheaded team lead.'} Their teams feel it. A few one-on-ones, a week apart, usually cool them down.`);
  if (gone.length) b.push(`Left in the last 30 days: ${gone.length}. Most common reason in exit interviews: ${top[0].toLowerCase()}${top[1] > 1 ? ` (${top[1]})` : ''}.`);
  { const bn = ppl.filter(e => e.assign === 'bench' && S.day - (e.hiredDay ?? 0) > 30); if (bn.length >= 2) b.push(`On the bench and not billing: ${bn.length} people, about ${moneyShort(bn.reduce((a, e) => a + e.salary, 0) / 12)} a month in salary. ${list(bn.sort((a, b) => b.skill - a.skill).map(e => e.name), 4)}. Staff them from Hiring (each open seat lists them) or the Team app.`); }
  { const unmet = ppl.filter(e => S.day - (e.hiredDay ?? S.day) >= 360 && !ASPIRATIONS[aspirationOf(e)].met(e)), by = new Map<string, string[]>();
    for (const e of unmet) { const k = aspirationOf(e); by.set(k, [...(by.get(k) || []), e.name]); }
    if (unmet.length) b.push(`Waiting a year or more on what they came here for: ${[...by.entries()].sort((a, c) => c[1].length - a[1].length).slice(0, 3).map(([k, n]) => `${n.length} want${n.length === 1 ? 's' : ''} to ${ASPIRATIONS[k].name} (${list(n, 3)})`).join('; ')}. Each costs a little morale until it happens.`); }
  if (lone.length) b.push(`${lone.length} junior${lone.length > 1 ? 's' : ''} or intern${lone.length > 1 ? 's' : ''} could have a mentor and don't: ${list(lone.map(e => e.name), 4)}. A mentor roughly doubles how fast they grow (Team, skill column).`);
  sendMail({ t: 'note', f: 'e:' + h.lead.id, s: `Talent report: ${passed.length ? `${passed.length} passed over` : ready.length ? `${ready.length} ready to move up` : ups.length ? `${ups.length} grew this month` : 'all steady'}`, h: 9.2, b: b.join('\n\n') + `\n\n${h.lead.name}` });
}

/** The best person to promote into leading an oversized team: someone below manager whose promotion makes them a manager, highest skill first. */
export function leadPick(g: Person[]): Person | null {
  const ok = g.filter(e => !(e as any).cof && !promoBlock(e) && RANK[e.level] >= 2 && RANK[e.level] < 4 && spanCap({ ...e, level: 'manager' } as Person) > spanCap(e));
  return ok.sort((a, b) => b.skill - a.skill || RANK[b.level] - RANK[a.level])[0] || null;
}

// ---------- employee of the month ----------
/** Three nominees: people who grew lately, carry a contract, and have not won in the last six months. */
export function eotmChoices(): Person[] {
  const S = G.S as any, sc = (e: any) => (S.day - (e.cpUp ?? -999) < 60 ? 4 : 0) + e.skill * 0.6 + (e.assign.startsWith('c:') ? 1.5 : 0) + (e.cp || 0) * 0.15 + (e.mentor ? 0 : (e.mtees || 0) * 1.5);
  return S.employees.filter((e: any) => !e.pre && !e.cof && S.day - (e.eotmD ?? -999) >= 180 && S.day - (e.hiredDay ?? 0) >= 30).sort((a: any, b: any) => sc(b) - sc(a)).slice(0, 3);
}
export const eotmReady = () => { const S = G.S as any; return S.employees.length >= 4 && S.day - (S.eotmD ?? -999) >= 28; };
export function giveEotm(eid: string): string {
  const S = G.S as any, e = S.employees.find((x: Person) => x.id === eid); if (!e) return 'Nobody by that name.';
  if (!eotmReady()) return 'You already named one this month.';
  e.morale = Math.min(100, e.morale + 8); for (const o of S.employees) if (o !== e) o.morale = Math.min(100, o.morale + 1);
  e.eotmD = S.day; e.eotm = (e.eotm || 0) + 1; S.eotmD = S.day; S.eotmN = (S.eotmN || 0) + 1;
  log(`${e.name} is employee of the month. Their morale is up 8, and everyone else's a little: people like seeing good work noticed.`, 'good'); return '';
}

// ---------- talent summary for the Team app ----------
export function talentSummary() {
  const S = G.S, ppl = S.employees.filter(e => !(e as any).pre && !(e as any).cof);
  const ready = ppl.filter(e => (e as any).ready != null), passed = ppl.filter(e => (e as any).passed);
  const pairs = ppl.filter(e => (e as any).mentor).length, grew = ppl.reduce((a, e) => a + ((e as any).grew || 0), 0);
  const pace = ppl.length ? ppl.reduce((a, e) => a + growthOf(e).pts, 0) / ppl.length : 0;
  const lone = ppl.filter(e => ['intern', 'junior'].includes(e.level) && !(e as any).mentor && mentorChoices(e, 1).length).length;
  return { n: ppl.length, ready: ready.length, passed: passed.length, pairs, grew, pace: Math.round(pace * 10) / 10, promos: (S as any).promos || 0, lone };
}

// ---------- work anniversaries ----------
// Each full year since someone's hire date, they notice whether anyone else did. You have a week to say
// something (a big lift for long-timers). HR with the recognition program sends a card on its own.
// Let the week pass in silence and it stings.
const YEAR = 360, ANNIV_WIN = 7;
function annYears(e: any) { return e.hiredDay != null && G.S.day > e.hiredDay ? Math.floor((G.S.day - e.hiredDay) / YEAR) : 0; }
/** People whose work anniversary fell in the last week and nobody has marked yet. */
export function annivDue(): { e: Person; yrs: number; left: number }[] {
  const S = G.S, out: { e: Person; yrs: number; left: number }[] = [];
  for (const e of S.employees as any[]) { if (e.pre || e.cof) continue; const y = annYears(e); if (y < 1 || (e.annY || 0) >= y) continue;
    const since = (S.day - e.hiredDay) - y * YEAR; if (since < ANNIV_WIN) out.push({ e, yrs: y, left: ANNIV_WIN - since }); }
  return out.sort((a, b) => b.yrs - a.yrs || a.left - b.left);
}
const annLift = (y: number) => Math.min(9, 3 + y * 1.5);
export function recognizeAnniv(eid: string): string {
  const S = G.S as any, d = annivDue().find(x => x.e.id === eid); if (!d) return 'No anniversary to mark.';
  const e = d.e as any, v = annLift(d.yrs); e.annY = d.yrs; e.annD = S.day; e.morale = Math.min(100, e.morale + v); S.annivN = (S.annivN || 0) + 1;
  log(`You thanked ${e.name} for ${d.yrs} year${d.yrs > 1 ? 's' : ''} with the company. Morale +${Math.round(v)}.`, 'good'); return '';
}
/** Daily: HR cards when the recognition program runs; a sting when a week passes with nothing. */
export function dailyAnniv() {
  const S = G.S as any; if (!S) return; const auto = !!life().prog.rec && hrTier() >= 2;
  for (const d of annivDue()) { const e = d.e as any;
    if (auto) { const v = annLift(d.yrs) * 0.6; e.annY = d.yrs; e.annD = S.day; e.morale = Math.min(100, e.morale + v); log(`${hrOrg().lead?.name || 'HR'} sent ${e.name} a card and a gift for ${d.yrs} year${d.yrs > 1 ? 's' : ''} with the company.`); }
    else if (d.left <= 1) { e.annY = d.yrs; e.annMiss = S.day; e.morale = Math.max(0, e.morale - 3); log(`${e.name}'s ${d.yrs}-year work anniversary came and went. Nobody said a word, and they noticed.`, 'bad'); } }
}
/** Work anniversaries in the next n days (for Coming up), plus any still open this week. */
export function annivSoon(n = 14): { e: Person; yrs: number; in: number }[] {
  const S = G.S, out: { e: Person; yrs: number; in: number }[] = annivDue().map(d => ({ e: d.e, yrs: d.yrs, in: 0 }));
  for (const e of S.employees as any[]) { if (e.pre || e.cof || e.hiredDay == null) continue; const t = S.day - e.hiredDay, y = Math.floor(t / YEAR) + 1, at = y * YEAR - t;
    if (at > 0 && at <= n) out.push({ e, yrs: y, in: at }); }
  return out;
}
