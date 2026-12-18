// The advisor: once the opening story is over (or in an old save), the objective chip keeps telling you the single
// most useful next thing to do, in plain words, with a button that takes you there. Clearing a suggested step pays
// a little XP, so following the advice always feels like progress. Rules run in priority order: emergencies first,
// then deadlines, then growth.
import { G, toast } from './ctx';
import { attention } from './people';
import { coverage } from './derived';
import { addXp, careerNeeds, nextCareerTier } from './career';

export interface AdvGo { kind: 'app' | 'gps' | 'world'; id: string; label: string; focus?: string }
export interface AdvStep { id: string; title: string; how: string; go: AdvGo | null; tone: 'bad' | 'warn' | 'good'; xp: number; ok: () => boolean }

const days = (n: number) => n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`;
const short = (t: string, n = 34) => t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;

export function advisorSteps(): AdvStep[] {
  const S = G.S as any; if (!S) return [];
  const out: AdvStep[] = [];
  const terms = S.stats.terminations;
  if (!S.registered) out.push({ id: 'sam', title: 'Register in SAM', how: 'Without a SAM registration the government cannot pay you, so you cannot bid. Open the Dashboard on the computer and choose Register in SAM.', go: { kind: 'app', id: 'dash', label: 'Open the Dashboard' }, tone: 'warn', xp: 20, ok: () => !!S.registered });
  // 1. Contract emergencies
  for (const a of attention()) if (a.kind === 'bad') {
    out.push({ id: 'att:' + a.text.slice(0, 40), title: a.text.split(/[.:]/)[0], how: a.text, go: { kind: 'app', id: a.app, label: 'Open ' + (a.app === 'contracts' ? 'Contracts' : 'it') }, tone: 'bad', xp: 25, ok: () => S.stats.terminations === terms });
    break;
  }
  // 2. Finished proposals waiting to go in
  for (const p of S.props) if (!p.submitted && p.progress >= 100) {
    out.push({ id: 'sub:' + p.id, title: `Submit ${short(p.opp.title)}`, how: `Every page is written. Submit it before it is due ${days(p.opp.due - S.day)}. You can still run a color team review first for a better score.`, go: { kind: 'app', id: 'props', label: 'Open Proposals', focus: p.id }, tone: 'good', xp: 20, ok: () => p.submitted });
    break;
  }
  // 3. Proposals due soon and not finished
  const due = S.props.filter((p: any) => !p.submitted && p.progress < 100 && p.opp.due - S.day <= 5).sort((a: any, b: any) => a.opp.due - b.opp.due)[0];
  if (due) out.push({ id: 'due:' + due.id, title: `Finish ${short(due.opp.title, 28)}: ${Math.round(due.progress)}%`, how: `Due ${days(due.opp.due - S.day)}. Write pages yourself in Proposals, or put a writer on it. An unfinished proposal goes in incomplete and rarely wins.`, go: { kind: 'app', id: 'props', label: 'Open Proposals', focus: due.id }, tone: due.opp.due - S.day <= 2 ? 'bad' : 'warn', xp: 20, ok: () => due.progress >= 100 || due.submitted });
  // 4. Unstaffed contract seats with no open requisition
  for (const c of S.contracts) {
    if (c.terminated) continue;
    const k = coverage(c); if (k.cov >= 0.999) continue;
    const open = S.reqs.reduce((a: number, r: any) => a + (r.seats || 1), 0);
    if (open >= 1) continue;
    out.push({ id: 'staff:' + c.id, title: `Hire for ${short(c.title, 30)}`, how: `${c.title} is ${Math.round(k.cov * 100)}% staffed and you have no open job posting. Unfilled seats don't bill, and a contract under 70% staffed gets a letter of concern.`, go: { kind: 'app', id: 'hire', label: 'Open Hiring' }, tone: 'warn', xp: 15, ok: () => S.reqs.length > 0 || coverage(c).cov >= 0.999 });
    break;
  }
  // 5. Running on empty
  if (S.energy < 20) {
    const late = S.hour >= 20;
    out.push({ id: 'rest:' + S.day, title: late ? 'Go to bed' : 'Recharge', how: late ? 'You are almost out of energy. Sleep before midnight for a full tank tomorrow.' : 'You are almost out of energy. Grab a coffee, eat lunch, or take a break to get some back.', go: late ? { kind: 'world', id: 'sleep', label: 'Go to bed' } : { kind: 'app', id: 'breaks', label: 'Open Breaks' }, tone: 'warn', xp: 5, ok: () => S.energy >= 40 });
  }
  // 6. Open RFPs with no proposal
  const rfp = S.opps.filter((o: any) => o.stage === 'rfp' && o.due - S.day >= 4 && !S.props.some((p: any) => p.opp.id === o.id)).sort((a: any, b: any) => (b.capture || 0) - (a.capture || 0))[0];
  if (rfp) out.push({ id: 'bid:' + rfp.id, title: `Bid on ${short(rfp.title, 30)}`, how: `The RFP is out and due ${days(rfp.due - S.day)}. Start a proposal from the Pipeline. Opportunities you worked on during capture win far more often.`, go: { kind: 'app', id: 'pipe', label: 'Open Pipeline', focus: rfp.id }, tone: 'good', xp: 15, ok: () => S.props.some((p: any) => p.opp.id === rfp.id) });
  // 7. Thin pipeline
  const tracked = S.opps.filter((o: any) => o.tracked).length;
  if (S.opps.length < 4) out.push({ id: 'scan:' + Math.floor(S.day / 3), title: 'Find new leads', how: 'Your pipeline is thin. Scan SAM.gov and the forecasts in the Pipeline app for opportunities that fit you.', go: { kind: 'app', id: 'pipe', label: 'Open Pipeline' }, tone: 'warn', xp: 10, ok: () => S.opps.length >= 4 });
  else if (tracked < 2) out.push({ id: 'track:' + Math.floor(S.day / 7), title: 'Track an opportunity', how: 'Pick an early opportunity in the Pipeline and track it. Then meet that customer office to raise capture before the RFP drops.', go: { kind: 'app', id: 'pipe', label: 'Open Pipeline' }, tone: 'good', xp: 10, ok: () => S.opps.filter((o: any) => o.tracked).length > tracked });
  // 8. Raise capture on the best tracked lead that is still early
  const cap = S.opps.filter((o: any) => o.tracked && o.stage !== 'rfp' && (o.capture || 0) < 40).sort((a: any, b: any) => b.value - a.value)[0];
  const base = cap ? cap.capture || 0 : 0;
  if (cap) out.push({ id: 'cap:' + cap.id + ':' + Math.floor((cap.capture || 0) / 10), title: `Work ${short(cap.title, 28)}`, how: `Capture is ${Math.round(cap.capture || 0)}%. Meet the customer office, ask about their needs, or bring a partner. Higher capture means better win odds when the RFP drops.`, go: { kind: 'app', id: 'offices', label: 'Open Customers', focus: cap.office }, tone: 'good', xp: 10, ok: () => (cap.capture || 0) >= base + 5 });
  // 9. Next career rank
  const t = nextCareerTier();
  if (t) {
    const need = careerNeeds(t).filter(n => n.p < 1).sort((a, b) => b.p - a.p)[0];
    if (need) out.push({ id: 'rank:' + t.id + ':' + need.label, title: `Next rank: ${t.name}`, how: `Still needed: ${need.label} (now ${need.have}). ${careerNeeds(t).filter(n => n.p < 1).length > 1 ? 'Check the Founder app for the full list.' : 'That is the last thing left.'}`, go: { kind: 'app', id: 'me', label: 'Open Founder' }, tone: 'good', xp: 0, ok: () => false });
  }
  return out;
}

let last: AdvStep[] = [];
/** Called about once a second. Pays XP for each suggested step that cleared because you handled it. */
export function advisorTick(): AdvStep[] {
  const S = G.S as any; if (!S) return [];
  const now = advisorSteps(), ids = new Set(now.map(s => s.id));
  for (const s of last) if (!ids.has(s.id) && s.xp > 0) {
    let ok = false; try { ok = s.ok(); } catch { ok = false; }
    if (!ok) continue;
    const a = S.adv || (S.adv = { done: 0, ids: {} });
    if (a.ids[s.id]) continue;
    a.ids[s.id] = S.day; a.done++;
    // keep the record small
    const keys = Object.keys(a.ids); if (keys.length > 200) for (const k of keys.slice(0, keys.length - 200)) delete a.ids[k];
    addXp(s.xp, 'Next step done');
    toast(`Next step done: ${s.title}. +${s.xp} XP`, 'good' as any);
  }
  last = now;
  return now;
}
export const advisorOff = () => !!(G.S as any)?.advOff;
export function setAdvisorOff(off: boolean) { (G.S as any).advOff = off; }
