// GovCon Tycoon: the back office and what your people get done.
// - tally(): teams record what they did this week; the Monday report credits each person by their share of the work.
// - Chores: payroll, books, HR paperwork, benefits and office admin come due on a schedule. A staffed team, an
//   outsourced vendor or a COO handles them; otherwise they land on you and cost energy and time.
// - Your own contract seat: bill as one FTE on a contract, paid for in energy every weekday.
import { G, log, toast, money, isWeekend, dateLabel } from './ctx';
import { BALANCE as B } from '../config/balance';
import { FUNCTIONS, WORKSTREAMS, type WsId } from '../config/content';
import { post } from '../core/ledger';
import { wsCount, wsPeople, wsShare, isCOO, coverage, titleOf, areasOf, focusShare } from './derived';
import { burnoutCostMult, recordTask } from './wellbeing';
import { leadLoad, leadSlots } from './leads';
import { eaDiscount } from './roles';
import type { Person } from '../core/state';
import { appBoost } from './apps';
/** Software that lets one person on a team cover more employees on that team's chores. */
const CHORE_KEY: Record<string, string> = { finance: 'fin.chores', hr: 'hr.chores', ops: 'ops.chores' };

// ---------- weekly tallies ----------
type Tally = Record<string, Record<string, number>>;
function wk(): Tally { const S = G.S as any; return (S.wk ||= {}); }
export function tally(team: string, key: string, n = 1) { const t = wk(); (t[team] ||= {})[key] = (t[team][key] || 0) + n; const u = ((G.S as any).wtt ||= {}); (u[team] ||= {})[key] = (u[team][key] || 0) + n; }

// ---------- chores ----------
export interface ChoreDef { id: string; name: string; every: number; team: WsId; vendor: string; e: (n: number) => number; h: (n: number) => number; need: (n: number) => boolean; perCap: number; late: string; run?: (by: string) => void }
/** Another module's chore (lifecycle.ts): run(by) does the work when someone covers it or you do it. */
export function addChore(c: ChoreDef) { if (!CHORES.some(x => x.id === c.id)) CHORES.push(c); }
// perCap: employees one full person on that team can cover for this chore
export const CHORES: ChoreDef[] = [
  { id: 'payroll', name: 'Run payroll', every: 14, team: 'finance', vendor: 'payroll', e: n => 6 + n * 0.7, h: n => 1 + n * 0.04, need: n => n > 0, perCap: 60, late: 'Paychecks went out late. Morale took a hit and two people posted about it on Glassdoor.' },
  { id: 'books', name: 'Close the books', every: 7, team: 'finance', vendor: 'books', e: n => Math.min(30, 4 + n * 0.25 + G.S.contracts.length * 0.6), h: n => Math.min(4, 0.75 + n * 0.02 + G.S.contracts.length * 0.08), need: () => true, perCap: 80, late: 'The books are a mess: invoices went out late and a vendor charged a late fee.' },
  { id: 'hr', name: 'HR paperwork', every: 7, team: 'hr', vendor: 'peo', e: n => 3 + n * 0.3 + newHires() * 3, h: n => 0.5 + n * 0.02 + newHires() * 0.25, need: n => n > 0, perCap: 50, late: 'HR paperwork piled up: a new hire could not get a badge and an I-9 is overdue.' },
  { id: 'benefits', name: 'Benefits admin', every: 30, team: 'hr', vendor: 'peo', e: n => 5 + n * 0.5, h: n => 1 + n * 0.03, need: n => n > 0, perCap: 70, late: 'Benefits enrollment slipped. People could not see a doctor this week.' },
  { id: 'admin', name: 'Office admin', every: 7, team: 'ops', vendor: 'va', e: n => 3 + n * 0.25, h: n => 0.5 + n * 0.015, need: n => n > 0, perCap: 40, late: 'Nobody ordered supplies, the printer is broken and the kitchen is a crime scene.' },
];
export const VENDORS: Record<string, { name: string; what: string; base: number; per: number }> = {
  payroll: { name: 'Payroll service', what: 'Runs payroll and payroll taxes', base: 60, per: 9 },
  books: { name: 'Outsourced bookkeeper', what: 'Weekly books, invoicing support, DCAA-friendly timekeeping', base: 450, per: 12 },
  peo: { name: 'PEO (HR and benefits)', what: 'HR paperwork, onboarding and benefits administration', base: 0, per: 95 },
  va: { name: 'Virtual office assistant', what: 'Supplies, scheduling, mail and office admin', base: 900, per: 4 },
};
function newHires() { const S = G.S as any; return S.employees.filter((e: any) => S.day - (e.hiredDay ?? -99) <= 7).length; }
function heads() { return G.S.employees.length; }
export function vendorOn(id: string) { return !!(G.S as any).vendors?.[id]; }
export function vendorCost(id: string) { const v = VENDORS[id]; return v.base + v.per * heads(); }
export function setVendor(id: string, on: boolean) {
  const S = G.S as any; (S.vendors ||= {})[id] = on;
  log(on ? `You signed with a ${VENDORS[id].name.toLowerCase()}: about ${money(vendorCost(id))} a month at your size.` : `You ended the ${VENDORS[id].name.toLowerCase()} contract. That work comes back to your team or to you.`, on ? 'good' : '');
}
/** Who covers a chore: 'vendor', 'team', 'coo' or '' (you). */
export function choreCover(c: ChoreDef): { by: string; who: string } {
  if (vendorOn(c.vendor)) return { by: 'vendor', who: VENDORS[c.vendor].name };
  const n = heads(), team = wsCount(c.team) * (1 + appBoost(CHORE_KEY[c.team] || ''));
  if (team > 0 && team * c.perCap >= n) return { by: 'team', who: WORKSTREAMS[c.team].name };
  const coo = G.S.employees.find(e => isCOO(e) && !e.assign.startsWith('c:'));
  if (coo && (team + 0.5) * c.perCap >= n) return { by: 'coo', who: coo.name };
  return { by: '', who: team > 0 ? `${WORKSTREAMS[c.team].name} (stretched thin)` : '' };
}
function chores() { const S = G.S as any; S.chores ||= {}; for (const c of CHORES) S.chores[c.id] ||= { due: S.day + c.every, late: 0 }; return S.chores as Record<string, { due: number; late: number; pend?: boolean }>; }
export function choreCost(c: ChoreDef) { const n = heads(); return { e: Math.round(c.e(n) * (1 - eaDiscount()) * (1 - appBoost('ops.ea'))), h: Math.round(c.h(n) * 4) / 4 }; }
/** Chores waiting on you. */
export function choresDue() { const S = G.S, st = chores(); return CHORES.filter(c => st[c.id].pend && c.need(heads())).map(c => ({ c, ...choreCost(c), since: st[c.id].due, overdue: S.day - st[c.id].due })); }
export function doChore(id: string) {
  const S = G.S as any, c = CHORES.find(x => x.id === id); if (!c) return 'Unknown task.';
  const st = chores()[id]; if (!st.pend) return 'Nothing due.';
  const { e, h } = choreCost(c), cost = Math.round(e * burnoutCostMult());
  if (S.energy < cost) return `${c.name} takes ${cost} energy. You have ${Math.floor(S.energy)}. Hire for it or outsource it.`;
  S.energy -= cost;
  if (G.instant) S.hour += h; else S.busy = { label: c.name, from: S.hour, until: S.hour + h };
  recordTask('chore', h); c.run?.('you'); st.pend = false; st.late = 0; st.due = S.day + c.every;
  tally('you', c.id, 1); log(`You did it yourself: ${c.name.toLowerCase()} (${cost} energy, ${h} h).`); return '';
}
export function dailyChores() {
  const S = G.S as any, st = chores(), n = heads();
  for (const c of CHORES) {
    const s = st[c.id];
    if (!c.need(n)) { s.pend = false; s.due = Math.max(s.due, S.day + 1); continue; }
    if (S.day < s.due) continue;
    const cov = choreCover(c);
    if (cov.by) { c.run?.(cov.by); s.pend = false; s.late = 0; s.due = S.day + c.every; tally('chore:' + cov.by, c.id, 1); (S.wkChores ||= []).push([c.id, cov.by, cov.who]); continue; }
    if (!s.pend) { s.pend = true; toast(`${c.name} is due. Do it yourself, staff it or outsource it.`); }
    const over = S.day - s.due;
    if (over > 0 && over % 3 === 0) {
      s.late++; log(c.late, 'bad');
      const hit = c.id === 'payroll' ? 8 : c.id === 'benefits' ? 5 : 2;
      for (const e of S.employees) e.morale = Math.max(0, e.morale - hit);
      if (c.id === 'payroll') S.rep = Math.max(0, S.rep - 1);
      if (c.id === 'books') { const fee = Math.round(150 + n * 20); post(S, { d: S.day, a: 'overhead', pl: -fee, cash: -fee, m: 'Late fees: books not closed' }); }
    }
  }
}
export function monthlyVendors(day: number) {
  const S = G.S as any;
  for (const id of Object.keys(VENDORS)) if (vendorOn(id)) { const v = vendorCost(id); post(S, { d: day, a: 'overhead', pl: -v, cash: -v, m: VENDORS[id].name }); }
}

// ---------- your own seat on a contract ----------
export const SEAT = { e: 35, h: 6 };
export function founderSeat(): string | null { return (G.S.player as any).seat || null; }
export function setSeat(cid: string) {
  const S = G.S as any, c = S.contracts.find((x: any) => x.id === cid);
  S.player.seat = c ? cid : null;
  log(c ? `You put yourself on ${c.title} as a full-time contributor. It will take ${SEAT.e} energy every weekday.` : 'You took yourself off the contract. Staff the seat or the customer will notice.', c ? 'good' : '');
}
/** Weekday morning: the seat bills a full day and takes its energy. */
export function dailySeat() {
  const S = G.S as any, cid = founderSeat(); if (!cid) return;
  const c = S.contracts.find((x: any) => x.id === cid && !x.terminated); if (!c) { S.player.seat = null; return; }
  if (isWeekend(S.day)) return;
  c.selfDays = Math.min(B.delivery.fteDays * 1.1, c.selfDays + 1);
  S.energy = Math.max(5, S.energy - Math.round(SEAT.e * burnoutCostMult()));
  recordTask('seat', SEAT.h); tally('you', 'seat', 1);
}

// ---------- the Monday report ----------
export interface ReportSection { title: string; lines: string[]; people: { id: string; name: string; title: string; pct: number; note: string }[] }
const TEAM_TEXT: Record<string, (t: Record<string, number>) => string> = {
  bd: t => [t.found ? `found ${t.found} new lead${t.found > 1 ? 's' : ''} on agency forecasts` : '', t.tracked ? `qualified ${t.tracked} (go)` : '', t.nogo ? `passed on ${t.nogo} (no-go)` : '', t.rfi ? `answered ${t.rfi} sources sought` : '', t.meets ? `held ${t.meets} customer meeting${t.meets > 1 ? 's' : ''}` : '', t.cap ? `added ${Math.round(t.cap)} capture points across your pursuits` : '', t.rel ? `built ${t.rel.toFixed(1)} points of agency relationships` : ''].filter(Boolean).join(', '),
  prop: t => [t.started ? `picked up ${t.started} new RFP${t.started > 1 ? 's' : ''}` : '', t.pts ? (t.pts >= 150 ? `wrote ${(t.pts / 100).toFixed(1)} proposals' worth of volumes` : `wrote ${Math.round(t.pts)} points of proposal progress`) : '', t.reviews ? `ran ${t.reviews} color review${t.reviews > 1 ? 's' : ''}` : '', t.submitted ? `submitted ${t.submitted}` : ''].filter(Boolean).join(', '),
  recruit: t => [t.opened ? `opened ${t.opened} requisition${t.opened > 1 ? 's' : ''} from the staffing plan` : '', t.bench ? `moved ${t.bench} off the bench onto contracts` : '', t.apps ? `sourced ${t.apps} applicant${t.apps > 1 ? 's' : ''}` : '', t.hires ? `closed ${t.hires} hire${t.hires > 1 ? 's' : ''}` : ''].filter(Boolean).join(', '),
};
/** What one person did this week, from their own tallies and what they lead now. */
function personNote(e: Person, ws: WsId) {
  const p = ((G.S as any).wkp || {})[e.id] || {}, out: string[] = [];
  if (ws === 'bd' || ws === 'prop') {
    const kind = ws === 'bd' ? 'cap' : 'prop', n = leadLoad(e, kind), sl = leadSlots(e, kind);
    if (n) out.push(`leads ${n} ${ws === 'bd' ? 'pursuit' : 'proposal'}${n > 1 ? 's' : ''}${n > sl ? ` (room for ${sl}, stretched)` : ''}`);
  }
  if (ws === 'bd') { if (p.qualified) out.push(`qualified ${p.qualified}`); if (p.rfi) out.push(`${p.rfi} RFI${p.rfi > 1 ? 's' : ''}`); if (p.meets) out.push(`${p.meets} meeting${p.meets > 1 ? 's' : ''}`); if (p.found) out.push(`found ${p.found}`); }
  if (ws === 'prop') { if (p.started) out.push(`started ${p.started}`); if (p.pts) out.push(`${Math.round(p.pts)} points of writing`); if (p.reviews) out.push(`${p.reviews} review${p.reviews > 1 ? 's' : ''}`); if (p.submitted) out.push(`submitted ${p.submitted}`); }
  if (ws === 'recruit') { if (p.opened) out.push(`opened ${p.opened} req${p.opened > 1 ? 's' : ''}`); if (p.hires) out.push(`hired ${p.hires}`); }
  return out.join(', ');
}
/** This week so far, one line per function, for the Dashboard. */
export function teamWeek(): { team: string; text: string }[] {
  const S = G.S as any, t = wk(), out: { team: string; text: string }[] = [];
  const add = (team: string, text: string) => { if (text) out.push({ team, text: text[0].toUpperCase() + text.slice(1) + '.' }); };
  if (wsPeople('bd').length) add('Capture and BD', TEAM_TEXT.bd(t.bd || {}).replace(/, built [^,]*$/, '') || 'Working their pursuits');
  if (wsPeople('prop').length) { const n = S.props.filter((p: any) => !p.submitted).length; add('Proposals', TEAM_TEXT.prop(t.prop || {}) || (n ? `${n} proposal${n === 1 ? '' : 's'} in the works` : 'Nothing open. Waiting on an RFP worth bidding')); }
  if (wsPeople('recruit').length) add('Recruiting', TEAM_TEXT.recruit(t.recruit || {}) || 'No open seats to fill');
  const ch = ((S.wkChores || []) as [string, string, string][]);
  if (ch.length) add('Back office', [...new Set(ch.map(([id, , who]) => `${who} handled ${CHORE_NAME[id]}`))].join(', '));
  if (t.pm?.issues) add('Program management', `PMs handled ${t.pm.issues} customer issue${t.pm.issues > 1 ? 's' : ''}`);
  return out;
}
const CHORE_NAME: Record<string, string> = { payroll: 'payroll', books: 'the weekly books', hr: 'HR paperwork', benefits: 'benefits admin', admin: 'office admin', life: 'onboarding and offboarding' };
export function weeklyReport() {
  const S = G.S as any, t = wk(), sections: ReportSection[] = [];
  const teamSec = (ws: WsId, title: string, extra: string[] = []) => {
    const ppl = wsPeople(ws); if (!ppl.length) return;
    const tot = ppl.reduce((a, e) => a + wsShare(e, ws), 0) || 1, txt = TEAM_TEXT[ws]?.(t[ws] || {}) || '';
    const lines = [...(txt ? [txt[0].toUpperCase() + txt.slice(1) + '.'] : []), ...extra];
    if (!lines.length) lines.push('A quiet week.');
    sections.push({ title, lines, people: ppl.map(e => ({ id: e.id, name: e.name, title: titleOf(e), pct: Math.round(wsShare(e, ws) / tot * 100), note: [personNote(e, ws), areasOf(e).length > 1 ? `split across ${areasOf(e).length} areas (${Math.round(focusShare(e) * 100)}% focus each)` : isCOO(e) && e.assign !== ws ? 'COO oversight' : ''].filter(Boolean).join('; ') })).sort((a, b) => b.pct - a.pct) });
  };
  const choresBy = (team: string) => ((S.wkChores || []) as [string, string, string][]).filter(([, by, who]) => by === 'team' && who === WORKSTREAMS[team as WsId].name).map(([id]) => CHORE_NAME[id]);
  const uniq = (a: string[]) => [...new Set(a)];
  teamSec('bd', 'Capture and BD');
  teamSec('prop', 'Proposals');
  teamSec('recruit', 'Recruiting');
  { const c = uniq(choresBy('hr')); teamSec('hr', 'HR', [`Average morale ${Math.round(S.employees.reduce((a: number, e: any) => a + e.morale, 0) / Math.max(1, S.employees.length))}.`, ...(c.length ? [`Handled ${c.join(' and ')}.`] : [])]); }
  { const c = uniq(choresBy('finance')); teamSec('finance', 'Finance', [...(c.length ? [`Handled ${c.join(' and ')}.`] : [])]); }
  teamSec('contracts', 'Contracts and compliance', [`${S.contracts.filter((c: any) => !c.terminated).length} active contract${S.contracts.length === 1 ? '' : 's'} kept in good standing.`]);
  { const c = uniq(choresBy('ops')); teamSec('ops', 'Operations', [...(c.length ? [`Handled ${c.join(' and ')}.`] : [])]); }
  // delivery: what each contract billed
  const live = S.contracts.filter((c: any) => !c.terminated);
  if (live.length) {
    const cvs = live.map((c: any) => ({ c, cv: coverage(c) })), have = cvs.reduce((a: number, x: any) => a + Math.min(x.cv.have, x.cv.req), 0), req = cvs.reduce((a: number, x: any) => a + x.cv.req, 0);
    const billed = cvs.reduce((a: number, x: any) => a + x.c.annual / 52 * x.cv.cov, 0), short = cvs.filter((x: any) => x.cv.cov < 0.95).sort((a: any, b: any) => a.cv.cov - b.cv.cov);
    const del = [`${live.length} contract${live.length > 1 ? 's' : ''}: ${have.toFixed(1)} of ${req.toFixed(1)} FTE staffed, about ${money(billed)} billed this week.`];
    if (short.length) del.push(`Short-staffed: ${short.slice(0, 4).map((x: any) => `${x.c.title} (${x.cv.have.toFixed(1)} of ${x.cv.req})`).join(', ')}${short.length > 4 ? ` and ${short.length - 4} more` : ''}.`);
    else del.push('Every seat is filled.');
    if (t.pm?.issues) del.push(`Program managers handled ${t.pm.issues} customer issue${t.pm.issues > 1 ? 's' : ''} without you.`);
    sections.push({ title: 'Contract delivery', lines: del, people: [] });
  }
  // vendors and the COO
  const vend = ((S.wkChores || []) as [string, string, string][]).filter(([, by]) => by === 'vendor' || by === 'coo');
  if (vend.length) sections.push({ title: 'Outsourced and COO', lines: uniq(vend.map(([id, , who]) => `${who} handled ${CHORE_NAME[id]}.`)), people: [] });
  // you
  const you = t.you || {}, mine = Object.keys(you).filter(k => k !== 'seat').map(k => CHORE_NAME[k]).filter(Boolean);
  const yl = [...(you.seat ? [`You worked ${you.seat} day${you.seat > 1 ? 's' : ''} on your own contract seat.`] : []), ...(mine.length ? [`You did ${uniq(mine).join(', ')} yourself. Hire or outsource to get that time back.`] : [])];
  const pend = choresDue(); if (pend.length) yl.push(`Still waiting on you: ${pend.map(p => p.c.name.toLowerCase()).join(', ')}.`);
  if (yl.length) sections.push({ title: 'You', lines: yl, people: [] });
  S.wk = {}; S.wkChores = []; S.wkp = {};
  if (!sections.length) return;
  S.reports = [...(S.reports || []), { day: S.day, sections }].slice(-8);
  if (S.employees.length) toast('Weekly team report is in');
}
export function latestReport() { const r = (G.S as any).reports; return r && r.length ? r[r.length - 1] : null; }
export function reportLabel(r: { day: number }) { return `Week ending ${dateLabel(r.day - 1, { month: 'short', day: 'numeric' })}`; }
