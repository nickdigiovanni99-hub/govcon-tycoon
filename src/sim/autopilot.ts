import { reviewReady, REVIEWS, qaReady } from './bids';
// Founder autopilot: when you are idle at your desk during work hours, your day runs itself.
// It follows the same priorities a careful player would: deliver short contracts, finish proposals,
// answer RFIs, take customer meetings, research cold offices, scan SAM. It stops when energy runs low.
import { G } from './ctx';
import { BALANCE as B } from '../config/balance';
import { coverage } from './derived';
import { rel, buyer } from './opps';
import { BUYERS } from '../config/content';
import { isWeekend } from './ctx';

export interface Autopilot { on: boolean; keep: number; deliver: boolean; write: boolean; capture: boolean; gym: boolean; scan: boolean; hire?: boolean }
export const AUTO_DEFAULT: Autopilot = { on: false, keep: 25, deliver: true, write: true, capture: true, gym: true, scan: true, hire: true };
export const autopilot = (): Autopilot => ((G.S as any).auto ||= { ...AUTO_DEFAULT });
export function setAutopilot(k: keyof Autopilot, v: any) { (autopilot() as any)[k] = v; }

/** The next action the autopilot would take right now, or null. */
export function nextAutoAction(): [string, string | undefined, string] | null {
  const S = G.S, a = autopilot(), C = B.capture;
  if (!S.registered) return ['register', undefined, 'Registering in SAM'];
  if (a.gym && S.lastWorkout !== S.day && S.hour < 9 && S.energy >= 15) return ['workout', 'gym', 'Morning workout at the gym'];
  if (S.energy < a.keep) return null;
  if (a.deliver) {
    const used = S.contracts.reduce((x, c) => x + c.selfDays, 0);
    const short = used < B.delivery.founderMaxDays ? S.contracts.find(c => !c.terminated && coverage(c).cov < 1 && c.selfDays < B.delivery.fteDays * c.lcats.reduce((x, l) => x + l.n, 0)) : undefined;
    if (short) return ['deliver', short.id, 'Delivering ' + short.title];
  }
  const open = S.props.filter(p => !p.submitted).sort((x, y) => x.opp.due - y.opp.due);
  if (a.write) for (const p of open) if (qaReady(p)) return ['qa', p.id, 'Questions on ' + p.opp.title];
  if (a.write) for (const p of open) for (const k of ['red', 'pink']) if (reviewReady(p, k) && p.opp.tier !== 'micro') return ['review', p.id + '|' + k, `${REVIEWS[k].name} review of ${p.opp.title}`];
  if (a.write && open[0] && open[0].progress < 100 && open[0].opp.due - S.day < 14) return ['writeProp', open[0].id, 'Writing ' + open[0].opp.title];
  if (a.capture) {
    const pre = S.opps.filter(o => (o.tracked || (o as any).seen === 'forecast') && o.stage !== 'rfp' && o.tier !== 'vehicle');
    const rfi = pre.find(o => o.stage === 'sources' && !(o as any).rfiDone);
    if (rfi) return ['rfi', rfi.id, 'Answering the RFI for ' + rfi.title];
    const meet = pre.filter(o => rel(o.office) >= C.meetMinRel && (!o.lastMeet || S.day - o.lastMeet >= C.meetCooldown) && o.capture < 80).sort((x, y) => y.capture - x.capture)[0];
    if (meet) return ['meet', meet.id, 'Meeting ' + buyer(meet.office).short];
    if (a.write && open[0] && open[0].progress < 100) return ['writeProp', open[0].id, 'Writing ' + open[0].opp.title];
    const offices = [...new Set(S.opps.filter(o => o.tracked).map(o => o.office))].filter(id => rel(id) < 25);
    if (offices[0] && S.energy >= 8) return ['research', offices[0], 'Researching ' + buyer(offices[0]).short];
    // nothing tracked yet: build relationships with the warmest few offices, the way forecasts are found
    const warm = [...BUYERS].filter(b => !b.city || b.city === ((S as any).city || 'dc')).sort((x, y) => rel(y.id) - rel(x.id)).slice(0, 3).find(b => rel(b.id) < 25);
    if (warm && S.energy >= 8 && pre.length < 3) return ['research', warm.id, 'Researching ' + warm.short];
  }
  if (a.scan && S.opps.filter(o => !o.tracked).length < 6 && S.energy >= 10) return ['scan', undefined, 'Scanning SAM'];
  if (a.capture && S.energy >= 40) {
    const next = [...BUYERS].filter(b => !b.city || b.city === ((S as any).city || 'dc')).sort((x, y) => rel(y.id) - rel(x.id)).slice(0, 6).find(b => rel(b.id) < 30);
    if (next) return ['research', next.id, 'Researching ' + next.short];
    return ['network', undefined, 'Networking'];
  }
  return null;
}
let failDay = -1, failHour = -1;
/** Called by the clock when you are idle. Returns true if it started something. */
export function autopilotTick(doAction: (n: string, a?: string) => string): boolean {
  const S = G.S, a = (S as any).auto as Autopilot | undefined;
  if (!a?.on || S.busy || S.gameOver || isWeekend(S.day) || S.hour < 7.5 || S.hour >= 18) return false;
  if (failDay === S.day && S.hour - failHour < 1) return false;
  const nx = nextAutoAction(); if (!nx) return false;
  const err = doAction(nx[0], nx[1]);
  if (err) { failDay = S.day; failHour = S.hour; return false; }
  const bz = (G.S as any).busy; if (bz) bz.label = 'Autopilot: ' + nx[2];
  return true;
}
