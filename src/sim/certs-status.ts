// Socioeconomic status: 8(a), HUBZone, WOSB, EDWOSB and SDVOSB. Which ones you can claim follows from who
// founded the company (set at founding, in S.player.certs). The rules that keep them:
//   8(a)     nine-year term from founding (capture.ts ends it), and you must stay small
//   HUBZone  35% of staff living in a HUBZone (finance.ts checks it monthly); can be applied for later
//   WOSB     the qualifying owners hold 51% or more
//   EDWOSB   WOSB plus the owner's personal net worth under $850K; can be applied for later
//   SDVOSB   the qualifying owners hold 51% or more
// Losing control of the company to outside investors costs the ownership-based statuses after a 60-day cure.
import { G, log, toast, money } from './ctx';
import { CERTS } from '../config/content';
import { hasCert, isSmall } from './derived';
import { capTable } from './cofounders';
import { dailyStaffCerts } from './certs-staff';

export const EDWOSB = { id: 'EDWOSB', name: 'EDWOSB', full: 'Economically disadvantaged woman-owned small business', rule: 'A WOSB whose owner has under $850K in personal net worth. Unlocks EDWOSB set-asides as well as WOSB ones.' };
export const WEALTH_CAP = 850000;
const OWN_BASED = ['8(a)', 'WOSB', 'EDWOSB', 'SDVOSB'];
type SS = { pend: Record<string, number>; ctrl?: number; wealth?: number };
const st = (): SS => { const S = G.S as any; const x = (S.sbStatus ||= {}); x.pend ||= {}; return x; };
/** Share held by you and your co-founders: the qualifying owners. */
export function qualifyingShare() { return capTable().filter(r => r.kind === 'you' || r.kind === 'cof').reduce((a, r) => a + r.share, 0); }
export const hubShare = () => { const S = G.S; return S.employees.length ? S.employees.filter(e => e.hub).length / S.employees.length : 0; };
/** Personal net worth as SBA counts it for EDWOSB: your own savings (your stake in this company is excluded). */
export function founderWealth() { const S = G.S as any; return Math.max(0, S.personal || 0); }
export interface StatusRow { id: string; name: string; full: string; rule: string; held: boolean; has: boolean; pending?: number; note: string; canApply: string | null; risk?: string }
/** Every status, whether you hold it, and what keeps or blocks it. canApply: '' if you can apply now, a reason if not, null if it cannot be applied for. */
export function statusRows(): StatusRow[] {
  const S = G.S, p = S.player, x = st(), small = isSmall(), own = qualifyingShare();
  const defs = [...CERTS.filter(c => c.id !== 'WOSB'), CERTS.find(c => c.id === 'WOSB')!, EDWOSB];
  return defs.map(d => {
    const has = p.certs.includes(d.id), held = hasCert(d.id) && (small || d.id === 'SB'), pending = x.pend[d.id];
    let note = '', canApply: string | null = null, risk = '';
    if (d.id === '8(a)') { note = has ? (p.eightAEnds && p.eightAEnds > S.day ? `Term ends on day ${p.eightAEnds}: ${Math.max(0, Math.ceil((p.eightAEnds - S.day) / 360))} years left.` : 'Your nine-year term is over.') : 'Claimed only at founding, by a socially and economically disadvantaged owner.'; }
    if (d.id === 'HUBZone') { const sh = hubShare(); note = `${Math.round(sh * 100)}% of staff live in a HUBZone (35% required).`; if (has && sh < 0.35 && S.employees.length >= 4) risk = `Below 35%: ${3 - (p.hubMonths || 0)} month(s) before SBA decertifies you.`; if (!has) canApply = pending ? 'In review' : !small ? 'Only small businesses qualify' : S.employees.length < 4 ? 'Needs at least 4 employees to count' : sh < 0.35 ? `Only ${Math.round(sh * 100)}% of staff live in a HUBZone; hire there to reach 35%` : ''; }
    if (d.id === 'WOSB') note = has ? `Qualifying owners hold ${Math.round(own * 100)}% (51% required).` : 'Claimed at founding by a woman who owns and runs the company.';
    if (d.id === 'SDVOSB') note = has ? `Qualifying owners hold ${Math.round(own * 100)}% (51% required).` : 'Claimed at founding by a service-disabled veteran.';
    if (d.id === 'EDWOSB') { const w = founderWealth(); note = `Owner's personal net worth about ${money(Math.round(w / 1000) * 1000)} (under ${money(WEALTH_CAP)} required).`; if (!has) canApply = pending ? 'In review' : !p.certs.includes('WOSB') ? null : !small ? 'Only small businesses qualify' : w >= WEALTH_CAP ? 'Your personal net worth is over the limit' : ''; else if (w >= WEALTH_CAP) risk = 'Over the net worth limit: SBA will remove it at the annual review.'; }
    if (d.id === 'SB') note = small ? 'Your average receipts are under the size standard.' : 'You outgrew the size standard: set-asides are closed.';
    if (OWN_BASED.includes(d.id) && has && own < 0.51) risk = `Qualifying owners hold only ${Math.round(own * 100)}%. ${x.ctrl ? `SBA removes it on day ${x.ctrl}.` : ''}`;
    if (has && !held && !small) risk = 'You hold it, but you outgrew the size standard, so its set-asides are closed to you.';
    return { id: d.id, name: d.name, full: d.full, rule: d.rule, held, has, pending, note, canApply, risk };
  });
}
export const STATUS_DAYS = 90;
export function applyStatus(id: string): string {
  const r = statusRows().find(x => x.id === id); if (!r) return 'Unknown status.';
  if (r.held) return 'You already hold it.';
  if (r.canApply === null) return `${r.name} can only be claimed when a company is founded.`;
  if (r.canApply) return r.canApply;
  st().pend[id] = G.S.day + STATUS_DAYS;
  log(`You applied to SBA for ${r.full} certification. A decision in about ${STATUS_DAYS} days.`, 'good'); return '';
}
export function dailyStatus() {
  const S = G.S, p = S.player, x = st();
  dailyStaffCerts();
  for (const [id, d] of Object.entries(x.pend)) if (S.day >= d) {
    delete x.pend[id];
    const r = statusRows().find(z => z.id === id);
    const ok = id === 'HUBZone' ? hubShare() >= 0.35 && isSmall() : id === 'EDWOSB' ? p.certs.includes('WOSB') && founderWealth() < WEALTH_CAP && isSmall() : false;
    if (ok) { if (!p.certs.includes(id)) p.certs.push(id); log(`SBA certified you: ${r?.full || id}. Those set-asides are open to you now.`, 'big'); toast(`${id} certified`); }
    else log(`SBA turned down your ${id} application: ${id === 'HUBZone' ? 'under 35% of staff live in a HUBZone' : 'you no longer meet the requirements'}.`, 'bad');
  }
  if (S.day % 30 !== 7) return;
  // control: outside investors past 49% cost the ownership-based statuses after a cure period
  const held = p.certs.filter(c => OWN_BASED.includes(c));
  if (held.length && qualifyingShare() < 0.51) {
    if (!x.ctrl) { x.ctrl = S.day + 60; log(`Outside investors now own more than 49% of the company. SBA will remove ${held.join(', ')} in 60 days unless the qualifying owners get back to 51%.`, 'bad'); }
    else if (S.day >= x.ctrl) { p.certs = p.certs.filter(c => !OWN_BASED.includes(c)); x.ctrl = undefined; log(`SBA removed ${held.join(', ')}: the qualifying owners no longer control the company.`, 'bad'); toast('Set-aside status lost', 'bad'); }
  } else x.ctrl = undefined;
  // EDWOSB: annual review of the owner's wealth
  if (p.certs.includes('EDWOSB') && S.day % 360 === 7 && founderWealth() >= WEALTH_CAP) { p.certs = p.certs.filter(c => c !== 'EDWOSB'); log(`SBA's annual review removed EDWOSB: your personal net worth is over ${money(WEALTH_CAP)}. You keep WOSB.`, 'bad'); }
}
