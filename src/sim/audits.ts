// Light FAR, DFARS and DCAA layer. The clauses are flavor in the contract documents; now and then an auditor or a
// contracting officer checks something: the accounting system, an incurred cost submission, a timekeeping floor
// check, the purchasing system, or asks you to pitch a plan. One quick decision each. A pass earns a small bonus,
// a fail costs a corrective action, a short billing freeze on cost-type work or a rate adjustment. Never more.
import { G, log, toast, money } from './ctx';
import { post, cents } from '../core/ledger';
import type { Contract } from '../core/state';
import { addRel } from './opps';
import { addRep, ttm } from './derived';
import { hasCred } from './credentials';
import { liftCpars } from './meetings';
import { teamStat, issueOwner } from './roles';
import { terms, ctypeOf, hr } from './contracttypes';
import { fin } from './rates';
import { burnoutCostMult } from './wellbeing';
import { finTeam, controlRisk } from './finstaff';

export type CheckKind = 'acct' | 'ics' | 'floor' | 'purch' | 'pitch';
export interface Check { id: string; kind: CheckKind; title: string; text: string; day: number; until: number; cid?: string; opts: { label: string; note: string; p: number; e?: number }[]; res?: { pass: boolean; text: string; day: number } }
const list = (): Check[] => (fin().checks ||= []);
export const checks = () => list();
export const openChecks = () => list().filter(c => !c.res);
const PLANS = ['transition-in plan', 'quality control plan', 'staffing and retention plan', 'small business subcontracting plan', 'surge staffing plan', 'cybersecurity incident response plan'];
const size = () => { const n = G.S.employees.length; return n >= 250 ? 3 : n >= 80 ? 2 : n >= 20 ? 1 : 0; };
const costPlus = () => G.S.contracts.filter(c => ctypeOf(c) === 'cpff');
/** Readiness bonus to pass chances: finance controls, the DCAA credential, compliance staff. Bigger firms get a harder look. */
function readiness() { return (1 - controlRisk()) * 0.35 + (hasCred('dcaa') ? 0.1 : 0) + Math.min(0.08, teamStat('k.comply') * 0.05) - size() * 0.03; }
const clampP = (p: number) => Math.max(0.15, Math.min(0.95, p));

function make(kind: CheckKind, day: number, c?: Contract): Check | null {
  const S = G.S, team = finTeam(), owner = team.controller[0] || team.cfo[0] || team.acct[0] || team.cost[0];
  const r = readiness(), id = kind + day + (c?.id || ''), staffOpt = (who: string) => ({ label: `Let ${who} handle it`, note: 'No energy from you. Odds depend on your finance team.', p: clampP(0.55 + r) });
  const self = (e: number, base: number) => ({ label: `Prepare it yourself (${e} energy)`, note: 'Your own time on it gives the best odds when nobody on staff owns it.', p: clampP(base + r * 0.6 + (S.player.bg === 'finance' ? 0.1 : 0)), e });
  const min = { label: 'Send what you have', note: 'Fast and free, and the most likely to fail.', p: clampP(0.35 + r * 0.5) };
  const opts = (base: number) => [self(15, base), ...(owner ? [staffOpt(owner.name)] : []), min];
  if (kind === 'acct') return { id, kind, day, until: day + 10, title: 'DCAA accounting system review', text: 'DCAA will review your accounting system against DFARS 252.242-7006: segregation of direct and indirect costs, timekeeping, billing controls and exclusion of unallowable costs. A clean review approves your provisional billing rates; findings mean a corrective action plan and a short hold on cost-type billing.', opts: opts(0.6) };
  if (kind === 'ics') return { id, kind, day, until: day + 14, title: 'Incurred cost submission due', text: 'FAR 52.216-7 requires a final indirect cost rate proposal for last fiscal year: every pool, every base, unallowable costs taken out. A sloppy submission gets costs questioned and your billing rates cut.', opts: opts(0.55) };
  if (kind === 'floor' && c) return { id, kind, day, until: day + 5, cid: c.id, title: `Timekeeping floor check on ${c.title}`, text: `A DCAA auditor will show up unannounced and ask people on ${c.title} how they record their hours. Anyone who fills in a week of timesheets on Friday is a finding.`, opts: [{ label: 'Remind the team today (5 energy)', note: 'A short all-hands on daily timekeeping.', p: clampP(0.7 + r), e: 5 }, ...(owner ? [staffOpt(owner.name)] : []), { label: 'Do nothing special', note: 'Trust the habits you have.', p: clampP(0.45 + r) }] };
  if (kind === 'purch') return { id, kind, day, until: day + 14, title: 'Contractor purchasing system review', text: 'The government will review how you buy: competition on subcontracts, price analysis, and flow-down of FAR and DFARS clauses to vendors. Big cost-type contractors get one every few years.', opts: opts(0.55) };
  if (kind === 'pitch' && c) {
    const plan = PLANS[Math.floor(hr(id) * PLANS.length)], pm = issueOwner(c);
    return { id, kind, day, until: day + 7, cid: c.id, title: `Pitch your ${plan}`, text: `The contracting officer on ${c.title} wants a short briefing on your ${plan} before the next review. A crisp pitch lands well with the customer; a weak one becomes a corrective action request.`,
      opts: [{ label: 'Pitch it yourself (12 energy)', note: 'You know the plan and the customer best.', p: clampP(0.55 + S.player.skills.lead * 0.04 + r * 0.3), e: 12 }, ...(pm ? [{ label: `Send ${pm.name}`, note: 'Your program manager presents.', p: clampP(0.6 + r * 0.3) }] : []), { label: 'Email the document', note: 'No briefing, just the plan.', p: clampP(0.4 + r * 0.3) }] };
  }
  return null;
}
/** Month close: maybe open a check. Bigger firms get looked at more often. Incurred cost is due three months after year end. */
export function monthlyAudits(month: number) {
  const S = G.S, day = month * 30, cp = costPlus(), f = fin();
  if (S.employees.length < 3 || openChecks().length >= 2) return;
  const add = (c: Check | null) => { if (!c) return; list().push(c); if (list().length > 30) list().splice(0, list().length - 30); log(`${c.title}. Answer in Finance, Compliance, by day ${c.until - day + 1} of next month.`, 'bad'); toast(c.title); };
  if (month % 12 === 3 && (f.cpYear || cp.length)) { add(make('ics', day)); return; }
  const u = hr('aud' + month + S.seed), p = 0.08 + size() * 0.04;
  if (u >= p) return;
  const kinds: CheckKind[] = ['pitch', 'pitch'];
  if (cp.length || hasCred('dcaa')) kinds.push('acct', 'floor');
  if (S.contracts.some(c => (S.employees.filter(e => e.assign === 'c:' + c.id).length >= 4))) kinds.push('floor');
  if (cp.length && S.employees.length >= 100) kinds.push('purch');
  const k = kinds[Math.floor(hr('audk' + month) * kinds.length)];
  const pool = k === 'floor' ? S.contracts.filter(c => S.employees.some(e => e.assign === 'c:' + c.id)) : S.contracts.filter(c => c.tier !== 'micro');
  const c = pool.length ? pool[Math.floor(hr('audc' + month) * pool.length)] : undefined;
  if ((k === 'floor' || k === 'pitch') && !c) return;
  add(make(k, day, c));
}
/** Daily: unanswered checks resolve themselves on the deadline with the best option that needs no energy. */
export function dailyAudits(day: number) {
  if (costPlus().length) fin().cpYear = true;
  for (const c of openChecks()) if (day >= c.until) { const i = c.opts.findIndex(o => !o.e); resolve(c, i < 0 ? c.opts.length - 1 : i, true); }
}
export function answerCheck(id: string, i: number): string {
  const c = openChecks().find(x => x.id === id); if (!c) return 'That check is already closed.';
  const o = c.opts[i]; if (!o) return '';
  const oe = o.e ? Math.round(o.e * burnoutCostMult()) : 0;
  if (oe && G.S.energy < oe) return `You need ${oe} energy for that.`;
  if (oe) G.S.energy -= oe;
  resolve(c, i, false); return '';
}
function resolve(ch: Check, i: number, auto: boolean) {
  const S = G.S, o = ch.opts[i], pass = hr(ch.id + 'r' + i) < o.p, day = S.day, c = ch.cid ? S.contracts.find(x => x.id === ch.cid) : undefined;
  const cap = Math.round(Math.min(60000, 5000 + ttm() * 0.002) / 100) * 100;
  let text = '';
  if (pass) {
    if (ch.kind === 'acct') { addRep(1); text = 'DCAA found the system adequate. Your provisional billing rates are approved for the year.'; }
    else if (ch.kind === 'ics') { text = 'The incurred cost submission was accepted without questioned costs.'; }
    else if (ch.kind === 'floor') { if (c) addRel(c.office || c.agency, 2); text = 'Every interview matched the timesheets. No findings.'; }
    else if (ch.kind === 'purch') { addRep(1); text = 'Purchasing system approved. Subcontract consents go faster from here.'; }
    else if (c) { addRel(c.office || c.agency, 4); liftCpars(c, 0.3); text = `The customer liked the plan. Relationship up, and it helps the next CPARS rating on ${c.title}.`; }
  } else {
    const fee = cap * (ch.kind === 'pitch' ? 0 : ch.kind === 'floor' ? 0.3 : 1);
    if (fee > 0) post(S, { d: day, a: 'ga', pl: -fee, cash: -fee, m: `Corrective action plan: ${ch.title}` });
    if (ch.kind === 'acct') { const n = 5 + Math.floor(hr(ch.id + 'fz') * 6); for (const x of costPlus()) terms(x).freeze = day + n; text = `DCAA found significant deficiencies. Corrective action plan (${money(fee)}) and billing on cost-plus work is held for ${n} days.`; }
    else if (ch.kind === 'ics') { const pr = fin().prov; if (pr) pr.burden = Math.max(1.5, cents(pr.burden - 0.03)); text = `DCAA questioned costs in the submission. Provisional rates are cut by 3 points for the rest of the year, plus a corrective action plan (${money(fee)}).`; }
    else if (ch.kind === 'floor') { if (c && ctypeOf(c) === 'cpff') terms(c).freeze = day + 4; text = `Two people could not explain their timesheets. Timekeeping retraining (${money(fee)})${c && ctypeOf(c) === 'cpff' ? ' and a four-day hold on billing ' + c.title : ''}.`; }
    else if (ch.kind === 'purch') { text = `The review found gaps in subcontract price analysis. Corrective action plan (${money(fee)}).`; }
    else if (c) { addRel(c.office || c.agency, -3); text = `The CO was not convinced and sent a corrective action request. Relationship down a little on ${c.title}.`; }
  }
  ch.res = { pass, text, day };
  log(`${ch.title}: ${auto ? (o.label.startsWith('Let ') || o.label.startsWith('Send ') && !o.label.startsWith('Send what') ? '' : 'no answer, so you went with "' + o.label.toLowerCase() + '". ') : ''}${text}`, pass ? 'good' : 'bad');
}
