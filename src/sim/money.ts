// The founder's own money: a personal account separate from the company, owner draws and bonuses.
import { G, log, toast, changed, money } from './ctx';
import { post } from '../core/ledger';
import { clamp } from '../core/modifiers';

const S_ = () => G.S as any;
export const personal = () => S_().personal || 0;
/** Move company cash into your personal account (an owner distribution: not an expense). */
export function payOwner(amt: number, label = 'Owner distribution') {
  const S = S_(); amt = Math.round(amt * 100) / 100;
  if (amt <= 0) return 'Enter an amount.';
  if (S.cash < amt) return `The company only has ${money(S.cash)}.`;
  post(S, { d: S.day, a: 'owner', pl: 0, cash: -amt, m: label });
  S.personal = Math.round((personal() + amt) * 100) / 100;
  (S.plog ||= []).push({ d: S.day, amt, m: label }); if (S.plog.length > 200) S.plog.shift();
  log(`${label}: ${money(amt)} moved to your personal account.`); changed(); return '';
}
/** Pay something from your personal account; if it is short, the company covers it as a founder expense. */
export function payPersonal(amt: number, m: string) {
  const S = S_();
  if (personal() >= amt) { S.personal = Math.round((personal() - amt) * 100) / 100; (S.plog ||= []).push({ d: S.day, amt: -amt, m }); if (S.plog.length > 200) S.plog.shift(); return true; }
  if (S.cash < amt) return false;
  post(S, { d: S.day, a: 'personal', pl: -amt, cash: -amt, m }); return true;
}
/** One-off bonus to an employee: costs cash now, lifts morale by how big it is next to their salary. */
export function bonus(eid: string, amt: number) {
  const S = S_(), e = S.employees.find((x: any) => x.id === eid); if (!e) return 'They no longer work here.';
  if (S.cash < amt) return `The company only has ${money(S.cash)}.`;
  post(S, { d: S.day, a: 'bonus', pl: -amt * 1.0765, cash: -amt * 1.0765, m: `Bonus: ${e.name} (incl. payroll tax)` });
  const lift = clamp(amt / e.salary * 220, 2, 30);
  e.morale = clamp(e.morale + lift, 0, 100); e.lastBonus = S.day;
  log(`You gave ${e.name} a ${money(amt)} bonus. Morale +${Math.round(lift)}.`, 'good'); toast(`${e.name.split(' ')[0]} is thrilled`); changed(); return '';
}
export function bonusEveryone(amt: number) {
  const S = S_(); const total = amt * S.employees.length * 1.0765;
  if (!S.employees.length) return 'You have no employees yet.';
  if (S.cash < total) return `That would cost ${money(total)}.`;
  for (const e of S.employees) bonus(e.id, amt); return '';
}
