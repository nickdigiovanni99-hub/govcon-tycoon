// Contract delivery: option years the government may or may not exercise, scope-growth mods,
// customer escalations and stop-work orders.
import { hasCap } from './capabilities';
import { G, log, toast, money, valueLabel } from './ctx';
import type { Contract } from '../core/state';
import { addRel, agency } from './opps';
import { staffChanged, titleOf, wsCount } from './derived';
import { teamLog, personTally, first } from './leads';
import { tally } from './backoffice';
import { issueOwner, teamStat } from './roles';
import type { Person } from '../core/state';
import { programsMonthContract, programsDaily, optionOdds } from './programs';

export interface CEvent { id: string; cid: string; kind: 'mod' | 'escalation'; title: string; text: string; until: number; data: any; options: { label: string; note: string }[] }
export const cevents = (): CEvent[] => ((G.S as any).cevents ||= []);
export const openCEvents = () => cevents().filter(e => e.until >= G.S.day && G.S.contracts.some(c => c.id === e.cid));
export const isStopped = (c: Contract) => ((c as any).stopUntil || 0) > G.S.day;

// Called once a month per contract, after its CPARS rating.
export function monthlyDelivery(c: Contract) {
  const S = G.S, rng = G.rng, x = c as any, off = c.office || c.agency;
  programsMonthContract(c); // programs.ts: performance score, deliverables, delivery events
  // option years: long contracts are a base year plus options the government decides on each year
  if (c.months >= 24 && c.monthsDone > 0 && c.monthsDone % 12 === 0 && c.monthsDone < c.months) {
    const p = Math.min(0.99, (c.avgCpars >= 4 ? 0.97 : c.avgCpars >= 3 ? 0.85 : 0.45) + (hasCap('excel') ? 0.05 : 0) + optionOdds(c));
    if (rng.chance(p)) log(`${agency(c.agency).name} exercised option year ${c.monthsDone / 12} on ${c.title}.`, 'good');
    else { c.months = c.monthsDone; log(`${agency(c.agency).name} declined the next option on ${c.title}. It ends this month${c.avgCpars < 3 ? '; performance was the reason' : ', budget priorities changed'}.`, 'bad'); toast(`Option not exercised: ${c.title}`); return; }
  }
  x.stopDays = 0;
  if (c.tier === 'micro' || c.monthsDone >= c.months || rng.next() > 0.05 * (hasCap('pmo') ? 0.6 : 1)) return;
  const kind = rng.pick(['mod', 'mod', 'escalation', 'escalation', 'stop'] as const);
  if (kind === 'stop') {
    if (isStopped(c)) return;
    x.stopUntil = S.day + rng.int(10, 25);
    log(`Stop-work order on ${c.title}: ${rng.pick(['a bid protest on the follow-on', 'a continuing resolution froze new funding', 'the program office is re-scoping'])}. No billing until it lifts; your staff still get paid.`, 'bad');
    toast(`Stop-work: ${c.title}`); return;
  }
  if (openCEvents().some(e => e.cid === c.id)) return;
  if (kind === 'mod') {
    const add = Math.max(1, Math.round(c.lcats.reduce((a, l) => a + l.n, 0) * 0.15)), val = Math.round(c.annual * 0.15 * (1 + Math.min(0.25, 0.1 * teamStat('k.mods'))));
    cevents().push({ id: rng.id(), cid: c.id, kind, until: S.day + 10, data: { add, val }, title: `Scope growth on ${c.title}`,
      text: `The COR wants to add work: ${add} more FTE for about ${money(val)} a year more. You'd have to staff it.`,
      options: [{ label: `Accept the modification (+${valueLabel(val, 12)})`, note: `Revenue grows, and you need ${add} more people on it.` }, { label: 'Decline', note: 'No new staffing burden. The customer is a little disappointed.' }] });
    { const pm = pmFor(c); log(`The customer on ${c.title} wants to grow the scope. ${pm ? `${pm.name} will answer in two days unless you do (Contracts).` : 'Open Contracts to answer.'}`); toast('Scope growth offer in Contracts'); }
  } else {
    const staff = S.employees.filter(e => e.assign === 'c:' + c.id); if (!staff.length) return;
    const e = staff.slice().sort((a, b) => a.skill - b.skill)[0];
    cevents().push({ id: rng.id(), cid: c.id, kind, until: S.day + 7, data: { eid: e.id }, title: `Customer complaint on ${c.title}`,
      text: `The COR says ${e.name} is missing deadlines and wants someone else on the contract.`,
      options: [{ label: `Pull ${e.name.split(' ')[0]} off the contract`, note: 'The customer is happy. They go to the bench and their morale drops.' }, { label: `Stand behind ${e.name.split(' ')[0]}`, note: 'Relationship with the customer drops. Their morale and loyalty go up.' }] });
    { const pm = pmFor(c); log(`A customer complaint came in on ${c.title}. ${pm ? `${pm.name} will handle it in two days unless you step in (Contracts).` : 'Open Contracts to respond.'}`, 'bad'); toast('Customer complaint in Contracts'); }
  }
}
export function resolveCEvent(id: string, choice: number): string {
  const S = G.S, ev = cevents().find(e => e.id === id); if (!ev) return 'That has passed.';
  (S as any).cevents = cevents().filter(e => e !== ev);
  const c = S.contracts.find(x => x.id === ev.cid); if (!c) return '';
  const off = c.office || c.agency;
  if (ev.kind === 'mod') {
    if (choice === 0) { c.annual += ev.data.val; const l = c.lcats.slice().sort((a, b) => b.n - a.n)[0]; if (l) l.n += ev.data.add; staffChanged(); addRel(off, 4); log(`Modification signed: ${c.title} grew by ${money(ev.data.val)} a year. Staff the new seats.`, 'good'); }
    else { addRel(off, -3); log(`You declined the added scope on ${c.title}.`); }
  } else {
    const e = S.employees.find(x => x.id === ev.data.eid);
    if (choice === 0) { if (e) { e.assign = 'bench'; e.morale -= 12; staffChanged(); } addRel(off, 3); log(`You moved ${e?.name || 'them'} off ${c.title}. The COR is satisfied. Backfill the seat.`); }
    else { if (e) e.morale = Math.min(100, e.morale + 10); addRel(off, -6); log(`You stood behind ${e?.name || 'your employee'} on ${c.title}. The COR is not pleased.`, 'bad'); }
  }
  return '';
}

/** A self-directed project or program manager on the contract: they take customer issues off your plate. */
export function pmFor(c: Contract): Person | null {
  return issueOwner(c);
}
/** Daily: two days after a scope offer or complaint lands, the contract's PM handles it unless you already did. */
export function dailyDelivery() {
  const S = G.S;
  // offers and complaints nobody answered lapse; drop them (and ones for contracts that ended) so they do not pile up
  if (cevents().some(e => e.until < S.day)) (S as any).cevents = cevents().filter(e => e.until >= S.day && S.contracts.some(c => c.id === e.cid));
  for (const ev of openCEvents()) {
    const c = S.contracts.find(x => x.id === ev.cid); if (!c) continue;
    const pm = pmFor(c); if (!pm) continue;
    const x = ev as any; x.pmDay ??= S.day + 2; if (S.day < x.pmDay) continue;
    const off = c.office || c.agency;
    if (ev.kind === 'mod') {
      const canStaff = (wsCount('recruit') >= 1 && (S as any).autoStaff !== false) || S.employees.some(e => e.assign === 'bench' && c.lcats.some(l => l.fn === e.fn));
      (S as any).cevents = cevents().filter(v => v !== ev);
      if (canStaff) { c.annual += ev.data.val; const l = c.lcats.slice().sort((a, b) => b.n - a.n)[0]; if (l) l.n += ev.data.add; staffChanged(); addRel(off, 4); } else addRel(off, -1);
      teamLog(canStaff ? `${pm.name} (${titleOf(pm)}) signed the scope growth on ${c.title}: +${money(ev.data.val)} a year, ${ev.data.add} more seat${ev.data.add > 1 ? 's' : ''} for recruiting to fill.` : `${pm.name} turned down the scope growth on ${c.title}: nobody to staff it. Hire a recruiter and they will say yes next time.`, pm, canStaff ? 'good' : '');
    } else {
      const e = S.employees.find(p => p.id === ev.data.eid);
      (S as any).cevents = cevents().filter(v => v !== ev);
      if (e) e.morale = Math.max(0, e.morale - 3); addRel(off, 1);
      teamLog(`${pm.name} handled the complaint on ${c.title}: a coaching plan for ${e ? first(e) : 'the team'} and a call with the COR. The customer is satisfied.`, pm, 'good');
    }
    tally('pm', 'issues', 1); personTally(pm.id, 'issues');
  }
  programsDaily();
}
