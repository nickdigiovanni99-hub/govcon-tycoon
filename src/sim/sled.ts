// Registering on state portals, applying for state certifications, and state payment terms.
import { G, log, toast, changed, money } from './ctx';
import { STATES } from '../config/states';
import { BUYERS } from '../config/content';
import type { Opp } from '../core/state';

type Reg = { status: 'pending' | 'active'; day: number; cert?: 'pending' | 'active'; certDay?: number };
const regs = (): Record<string, Reg> => ((G.S as any).stateReg ||= {});
export const stateOf = (office?: string) => BUYERS.find(b => b.id === office)?.state;
export const stateReg = (st: string) => regs()[st];
export const stateActive = (st?: string) => !!st && regs()[st]?.status === 'active';
export const stateCert = (st?: string) => !!st && regs()[st]?.cert === 'active';

export function registerState(st: string): string {
  const S: any = G.S, R = STATES[st]; if (!R) return 'Unknown state.';
  if (regs()[st]) return regs()[st].status === 'active' ? 'Already registered.' : 'Registration is in review.';
  if (!S.registered) return 'Register in SAM first: every state portal asks for your UEI.';
  if (S.cash < R.regFee) return 'Not enough cash.';
  regs()[st] = { status: 'pending', day: S.day + R.regDays };
  log(`You submitted your vendor registration on ${R.portal} (${R.name}). Approval in about ${R.regDays} days.`); changed(); return '';
}
export function applyStateCert(st: string): string {
  const S: any = G.S, R = STATES[st], r = regs()[st];
  if (!R?.cert) return 'This state has no certification program.';
  if (!r || r.status !== 'active') return `Finish your ${R.portal} registration first.`;
  if (r.cert) return r.cert === 'active' ? 'Already certified.' : 'Your application is in review.';
  if (!R.cert.ok(S)) return `${R.cert.name} is only for: ${R.cert.who}.`;
  r.cert = 'pending'; r.certDay = S.day + R.cert.days;
  log(`You applied for ${R.cert.name} in ${R.name}. A decision in about ${R.cert.days} days.`); changed(); return '';
}
export function dailySled() {
  const S: any = G.S;
  for (const [st, r] of Object.entries(regs())) {
    const R = STATES[st];
    if (r.status === 'pending' && S.day >= r.day) { r.status = 'active'; log(`Your ${R.portal} registration is approved. You can bid on ${R.name} work.`, 'good'); toast(`${R.name} vendor registration approved`); }
    if (r.cert === 'pending' && S.day >= (r.certDay || 0)) { r.cert = 'active'; log(`You are now certified: ${R.cert!.name}.`, 'good'); toast(`${R.cert!.name} granted`); }
  }
}
/** Why you cannot bid a state or local opportunity yet, or ''. */
export function sledBlock(o: Opp) {
  if (o.agency !== 'sled') return '';
  const st = stateOf(o.office); if (!st || stateActive(st)) return '';
  const R = STATES[st]; return regs()[st] ? `Your ${R.portal} registration is still in review.` : `Register on ${R.portal} to bid ${R.name} work (State and local app).`;
}
export const netDaysFor = (office?: string) => { const st = stateOf(office); return st ? STATES[st].netDays : 0; };
export const txFeeFor = (office?: string) => { const st = stateOf(office); return st ? STATES[st].txFee || 0 : 0; };
