// GovCon Tycoon: engagement. The HR parts of each person's morale target (benefits, perks, pay against the
// market, pay type, retention programs, policies, recent incidents), the retention multiplier on resignations,
// the company engagement score with its drivers, and what low morale does to contract work.
// Hooks: derived.ts moraleTarget adds hrMorale(e); people.ts multiplies quit chances by hrQuit(e);
// derived.ts coverage scales each person by moraleWork(e); time.ts calls dailyHR().
import { G, log, money } from './ctx';
import { BALANCE as B } from '../config/balance';
import { post } from '../core/ledger';
import type { Person } from '../core/state';
import { planValue, perkValue, vestKeep, ben, setUnlimited } from './benefits';
import { payMorale, payFlight, typeMorale, compa, monthlyComp } from './comp';
import { life, hrTier, hrOrg, dailyLife, runner as lifeRunner } from './lifecycle';
import { moraleTarget } from './derived';
import { itState } from './itops';

// ---------- programs and policies ----------
export const REC_LEVELS = [0, 25, 50, 100];
export const CAREER_SETUP = 15000, CAREER_PER = 8, COC_COST = 6000;
export function setRecognition(v: number): string { if (hrTier() < 2) return 'Needs an HR team.'; life().prog.rec = REC_LEVELS.includes(v) ? v : 0; log(v ? `Recognition budget set to ${money(v)} a person a month. Managers hand out spot awards.` : 'Recognition budget ended.'); return ''; }
export function setStay(on: boolean): string { if (hrTier() < 2) return 'Needs an HR team.'; life().prog.stay = on; log(on ? 'HR will hold stay interviews every quarter with the people most likely to leave.' : 'Stay interviews stopped.'); if (on) stayRound(); return ''; }
export function setCareer(on: boolean): string {
  const S = G.S, P = life().prog; if (hrTier() < 2) return 'Needs an HR team.';
  if (on && !P.careerSince) { if (S.cash < CAREER_SETUP) return `Building the career paths costs ${money(CAREER_SETUP)}.`; post(S, { d: S.day, a: 'training', pl: -CAREER_SETUP, cash: -CAREER_SETUP, m: 'Career paths and mentoring program' }); P.careerSince = S.day; }
  P.career = on; log(on ? 'Career paths are live: every role has a next step, a mentor and a skills plan.' : 'Career paths program paused.'); return '';
}
export function setPolicy(k: 'remote' | 'pto' | 'coc', v: any): string {
  const S = G.S, P = life().pol; if (hrTier() < 3) return 'Needs a Chief People Officer or VP of People.';
  if (k === 'remote') { P.remote = v; log(`Remote work policy: ${({ flex: 'flexible, team by team', remote: 'remote first', office: 'office first' } as any)[v]}.`); }
  if (k === 'pto') { P.pto = v; setUnlimited(v === 'unlimited'); log(v === 'unlimited' ? 'PTO is now unlimited. People take a little less leave than before, and candidates like the sound of it.' : 'PTO is accrued again.'); }
  if (k === 'coc') { if (P.coc) return ''; if (S.cash < COC_COST) return `Writing and training the code costs ${money(COC_COST)}.`; post(S, { d: S.day, a: 'training', pl: -COC_COST, cash: -COC_COST, m: 'Code of conduct and training' }); P.coc = S.day; log('You adopted a code of conduct and trained everyone on it.', 'good'); }
  return '';
}

// ---------- morale parts ----------
const r1 = (v: number) => Math.round(v * 10) / 10;
let incKey = '', incVal: [string, number][] = [];
function companyParts(): [string, number][] {
  const S = G.S, k = `${S.day}`; if (k === incKey) return incVal;
  const out: [string, number][] = [], L = life(), coc = !!L.pol.coc;
  const br = (S as any).it ? itState().br : -999; if (S.day - br <= 30) out.push(['Recent security incident', coc ? -1 : -2]);
  const fired = L.cases.filter(c => c.k === 'off' && (c.kind === 'fire' || c.kind === 'prob') && S.day - c.d0 <= 30).length;
  if (fired >= 2) out.push([`Recent layoffs (${fired} in 30 days)`, -Math.min(4, fired - 1) * (coc ? 0.5 : 1)]);
  const rec = L.prog.rec || 0; if (rec && hrTier() >= 2) out.push(['Recognition budget', REC_LEVELS.indexOf(rec)]);
  if (L.prog.career && hrTier() >= 2) out.push(['Career paths and mentoring', 2]);
  if (coc) out.push(['Code of conduct', 1]);
  incKey = k; incVal = out; return out;
}
/** HR's lines in one person's morale target. */
export function hrMorale(e: Person): [string, number][] {
  if (!G.S) return [];
  const out: [string, number][] = [];
  const pv = r1(Math.max(-8, Math.min(5, planValue() * 0.45))); if (pv) out.push([pv > 0 ? 'Generous benefits' : 'Thin benefits', pv]);
  const kv = r1(Math.max(-3, Math.min(4, perkValue(e) * 0.45))); if (kv) out.push(['Perks and stipends', kv]);
  const pm = payMorale(e); if (pm) out.push([pm < 0 ? 'Paid under market' : 'Paid over market', pm]);
  const tm = typeMorale(e); if (tm) out.push(tm);
  const pol = life().pol.remote;
  if (pol === 'remote' && (e.wantsMode === 'remote' || e.wantsMode === 'hybrid')) out.push(['Remote-first policy', 2]);
  if (pol === 'office' && e.wantsMode === 'remote') out.push(['Office-first policy', -3]);
  if (pol === 'office' && e.wantsMode === 'onsite') out.push(['Office-first policy', 1]);
  const no = (e as any).noOri; if (no != null && G.S.day - no < 90) out.push(['Never had an orientation', -3]);
  for (const p of companyParts()) out.push(p);
  return out;
}
/** Resignation chance multiplier from benefits, vesting, pay, and retention programs. */
export function hrQuit(e: Person) {
  if (!G.S) return 1;
  const P = life().prog, v = planValue() + perkValue(e);
  let m = (1 - Math.max(-0.4, Math.min(0.3, v * 0.015))) * vestKeep(e) * payFlight(e);
  if (P.stay && hrTier() >= 2 && (P.flags?.[e.id] ?? -999) > G.S.day - 90) m *= 0.7;
  if (P.career && hrTier() >= 2) m *= 0.9;
  if (ben().perks.tuition && (e.level === 'junior' || e.level === 'mid')) m *= 0.95;
  return m;
}
/** Work on contracts: very unhappy people do less, and less carefully (CPARS reads the quality). */
export function moraleWork(e: Person) { return e.morale >= 35 ? 1 : 0.85 + 0.15 * e.morale / 35; }

// ---------- engagement score and drivers ----------
export const DRIVERS = ['Benefits and pay', 'Workload', 'Leadership', 'Office and culture', 'Incidents'] as const;
const WORK = /office days|start|bench|desk|work mode|in the office|operations support|IT |laptop|tickets|policy/i;
const OFFICE = /office|espresso|lounge|fitness|classroom|dress|tidy|clean|mess|amenit|career ladder/i;
const PAY = /benefit|perk|market|hourly|overtime|recognition|career paths/i;
const INC = /incident|layoff|orientation/i;
export function driverOf(label: string): (typeof DRIVERS)[number] | '' {
  if (/^baseline$/i.test(label)) return '';
  if (PAY.test(label)) return 'Benefits and pay';
  if (INC.test(label)) return 'Incidents';
  if (WORK.test(label)) return 'Workload';
  if (OFFICE.test(label)) return 'Office and culture';
  return 'Leadership';
}
let engKey = '', engVal: any = null;
/** Company engagement: average morale, with the average pull of each driver across everyone. Cached per day. */
export function engagement() {
  const S = G.S, k = `${S.day}|${S.employees.length}|${Math.round(S.hour / 6)}`; if (engKey === k && engVal) return engVal;
  const by: Record<string, number> = {}, lines = new Map<string, { v: number; n: number }>();
  let mor = 0, n = 0, low = 0, risk = 0;
  const ppl = S.employees.filter(e => !(e as any).pre && !(e as any).cof), step = Math.max(1, Math.floor(ppl.length / 250)); // sample big companies
  for (let i = 0; i < ppl.length; i += step) {
    const e = ppl[i], t = moraleTarget(e); n++; mor += e.morale; if (e.morale < 50) low++; if (flightRisk(e) >= 0.5) risk++;
    for (const p of t.parts) { if (p.kind !== 'add') continue; const d = driverOf(p.label); if (!d) continue; by[d] = (by[d] || 0) + p.value; const l = lines.get(p.label) || { v: 0, n: 0 }; l.v += p.value; l.n++; lines.set(p.label, l); }
  }
  const score = n ? Math.round(mor / n) : 0;
  const drivers = DRIVERS.map(d => ({ d, v: n ? Math.round((by[d] || 0) / n * 10) / 10 : 0 }));
  const top = [...lines.entries()].map(([l, x]) => ({ l, v: Math.round(x.v / n * 10) / 10, share: x.n / n })).filter(x => Math.abs(x.v) >= 0.1).sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
  engKey = k; engVal = { score, n, low: Math.round(low / Math.max(1, n) * 100), risk: Math.round(risk * step), drivers, top, label: engLabel(score) };
  return engVal;
}
export function engLabel(v: number) { return v >= 80 ? 'Highly engaged' : v >= 68 ? 'Engaged' : v >= 55 ? 'Mixed' : v >= 42 ? 'Disengaged' : 'Checked out'; }
/** 0 to 1: how likely this person is to leave in the next few months. */
export function flightRisk(e: Person) {
  const P = B.people; let r = e.morale < P.quitBelow ? 0.6 : e.morale < P.quitBelow + 12 ? 0.3 : 0.05;
  if (compa(e) < 0.88) r += 0.15; if (e.skill >= 7) r += 0.05;
  return Math.max(0, Math.min(1, r * hrQuit(e)));
}

// ---------- analytics (HR team) ----------
export function attrition() {
  const S: any = G.S, L = life(), out = { byFn: new Map<string, { left: number; head: number }>(), byMgr: new Map<string, { left: number; name: string }>(), total: 0, heads: S.employees.length };
  for (const e of S.employees) { const x = out.byFn.get(e.fn) || { left: 0, head: 0 }; x.head++; out.byFn.set(e.fn, x); }
  for (const x of S.exits || []) if (S.day - x.d <= 365) { const f = out.byFn.get(x.fn) || { left: 0, head: 0 }; f.left++; out.byFn.set(x.fn, f); out.total++; }
  for (const c of L.cases) if (c.k === 'off' && c.mgr && S.day - c.d0 <= 365 && c.kind !== 'rescind') { const m = S.employees.find((e: Person) => e.id === c.mgr); const x = out.byMgr.get(c.mgr) || { left: 0, name: m ? m.name : 'A former manager' }; x.left++; out.byMgr.set(c.mgr, x); }
  return out;
}

// ---------- daily ----------
function stayRound() {
  const S = G.S, P = life().prog; P.flags ||= {}; P.stayLast = S.day; let n = 0;
  for (const e of S.employees) if (!(e as any).pre && flightRisk(e) >= 0.3) { P.flags[e.id] = S.day; e.morale = Math.min(100, e.morale + 3); n++; }
  for (const id of Object.keys(P.flags)) if (S.day - P.flags[id] > 120) delete P.flags[id];
  log(`${hrOrg().lead?.name || 'HR'} held stay interviews with ${n} ${n === 1 ? 'person' : 'people'} at risk of leaving.`);
}
export function dailyHR() {
  const S = G.S; if (!S) return;
  dailyLife();
  const dbg = (globalThis as any).process?.env?.HRDBG; if (dbg && S.day % 60 === 0) { const L = life(), E = engagement(); console.log(`d${S.day} heads ${S.employees.length} pre ${S.employees.filter((e: any) => e.pre).length} cases ${L.cases.length} work ${JSON.stringify(L.stats)} eng ${E.score} quits ${S.stats.quits} run ${(lifeRunner())} cash ${Math.round(S.cash)} energy ${Math.round(S.energy)}`); }
  const P = life().prog, md = B.time.monthDays;
  if (P.stay && hrTier() >= 2 && S.day - (P.stayLast ?? -999) >= 90) stayRound();
  if ((S.day - 1) % md === 0) {
    const n = S.employees.filter(e => !(e as any).pre).length;
    if (P.rec && hrTier() >= 2 && n) { const c = P.rec * n; post(S, { d: S.day, a: 'bonus', pl: -c, cash: -c, m: 'Recognition awards' }); }
    if (P.career && hrTier() >= 2 && n) { const c = CAREER_PER * n; post(S, { d: S.day, a: 'training', pl: -c, cash: -c, m: 'Career paths and mentoring' }); }
    monthlyComp();
  }
}
