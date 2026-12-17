// Company dress code: a small culture lever. Looser codes lift morale; sharper ones impress customers.
// The office scene dresses staff to match (ui/world.ts dressFor).
import { G, log } from './ctx';

export type DressCode = 'none' | 'casual' | 'bizcas' | 'suits';
export const DRESS: Record<DressCode, { name: string; text: string; morale: number; meet: number }> = {
  none: { name: 'No dress code', text: 'Everyone wears what they like. No effect either way.', morale: 0, meet: 1 },
  casual: { name: 'Casual', text: 'Jeans and hoodies. Morale +3, but customers take your meetings a little less seriously (relationship gains -5%).', morale: 3, meet: 0.95 },
  bizcas: { name: 'Business casual', text: 'Shirts and slacks. Relationship gains from customer meetings +3%.', morale: 0, meet: 1.03 },
  suits: { name: 'Suits', text: 'Full suits every day. Customers notice (relationship gains +8%), staff grumble (morale -3).', morale: -3, meet: 1.08 },
};
export function dressCode(): DressCode { return ((G.S as any).dress as DressCode) || 'none'; }
export function setDressCode(c: DressCode) {
  if (!DRESS[c] || dressCode() === c) return;
  (G.S as any).dress = c;
  log(c === 'suits' ? 'New policy: suits every day. Someone printed "casual Friday" on a sign and taped it to the break room door.' : c === 'casual' ? 'New policy: casual dress. Hoodie sales in Arlington spike.' : `New dress code: ${DRESS[c].name.toLowerCase()}.`);
}
export const dressMeetMult = () => DRESS[dressCode()].meet;
export const dressMorale = () => DRESS[dressCode()].morale;

// Work policy: how often hybrid staff come in. More office days mean more collaboration (output from the
// build-out counts more), a looser policy makes people happier, especially those who would rather be home.
export type WorkPolicy = 'office' | 'hybrid' | 'flex' | 'remote';
export const WORK: Record<WorkPolicy, { name: string; text: string; share: number; all: number; wantsRemote: number; wantsOffice: number }> = {
  office: { name: 'Back in the office', text: 'Hybrid staff come in four days a week: they get 80% of the office output boost. People who want to be remote hate it (morale -6), everyone else grumbles a little (-1).', share: 0.8, all: -1, wantsRemote: -5, wantsOffice: 2 },
  hybrid: { name: 'Hybrid, three days', text: 'The default. Hybrid staff get half the office output boost. No effect on morale.', share: 0.5, all: 0, wantsRemote: 0, wantsOffice: 0 },
  flex: { name: 'Flexible', text: 'Come in when it helps. Morale +3 for everyone and +3 more for people who prefer remote, but hybrid staff get only 30% of the office boost.', share: 0.3, all: 3, wantsRemote: 3, wantsOffice: -1 },
  remote: { name: 'Remote first', text: 'The office is a place to meet. Morale +2, +6 for remote fans, -4 for people who want an office. Hybrid staff get 15% of the office boost.', share: 0.15, all: 2, wantsRemote: 4, wantsOffice: -6 },
};
export function workPolicy(): WorkPolicy {
  const S = G.S as any; if (S.work) return S.work;
  // saves from before v0.19.14 kept a separate remote policy in HR (lifecycle pol.remote): carry it over
  const old = S.life && S.life.pol && S.life.pol.remote; return old === 'remote' ? 'remote' : old === 'office' ? 'office' : 'hybrid';
}
export function setWorkPolicy(p: WorkPolicy) {
  if (!WORK[p] || workPolicy() === p) return;
  (G.S as any).work = p;
  log(p === 'office' ? 'New policy: four days a week in the office. The parking garage is full again. So is the complaints channel.' : p === 'flex' ? 'New policy: come in when it helps. Commute stories are replaced by dog stories.' : p === 'remote' ? 'New policy: remote first. The office becomes a very nice meeting room.' : 'Back to hybrid, three days a week.');
}
/** Share of the office output boost a hybrid person gets under the current policy. */
export const hybridShare = () => WORK[workPolicy()].share;
/** Morale from the work policy for one person (wantsMode 'remote' | 'onsite' | 'hybrid' | 'any'). */
export function workMorale(wants: string, mode = 'hybrid'): number {
  const w = WORK[workPolicy()]; if (mode === 'remote') return workPolicy() === 'office' ? 0 : Math.round(w.all / 2); // fully remote people barely notice
  return w.all + (wants === 'remote' ? w.wantsRemote : wants === 'onsite' ? w.wantsOffice : 0);
}
/** Offer acceptance from the work policy: candidates hear about it in the interview. */
export const workAccept = (wants: string, mode: string) => workMorale(wants, mode) * 0.012;
