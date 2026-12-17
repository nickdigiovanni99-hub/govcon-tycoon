// Company credentials: quality, process, security, cloud and accounting certifications. Each has prerequisites,
// a price, months of preparation with named staff doing the work, a third-party audit (or appraisal) that can pass
// or fail depending on readiness, a yearly surveillance check and upkeep, a full recertification every few years,
// and consequences when it lapses: bids that require it close, and contracts that required it get a cure period.
//
// State (S.creds[id]):  { status: 'prep' | 'held' | 'failed' | 'lapsed', start, done, since?, next?, renew?, fix?, fails?, boost?, last? }
// Old saves held { status: 'pending' | 'held', done } and are read as prep and held.
// Socioeconomic status (8(a), HUBZone, WOSB, EDWOSB, SDVOSB) lives in S.player.certs; see certs-status.ts.
// Staff certifications (PMP, Agile) and the bid lines for them are in certs-staff.ts.
import { G, log, toast, moneyShort, dateLabel, money } from './ctx';
import { post } from '../core/ledger';
import { AGENCIES } from '../config/content';
import type { FnId } from '../config/content';
import type { Contract, Opp, Person } from '../core/state';
import { ttm, wsCount, personOutput, titleOf } from './derived';
import { appBoost } from './apps';
import { itCredBlock, itBidLines, postureScore, itMaturity, hasProc, itTeam } from './itops';
import { teamStat } from './roles';
import { controlRisk } from './finstaff';
import { staffCertLines } from './certs-staff';
import { pressEvent, brandWinLines, dailyBrand } from './brand';
import { dailyMarketing, onAwardMarketing } from './marketing';
import { dailyStatus } from './certs-status';

export type CredGroup = 'quality' | 'process' | 'security' | 'cloud' | 'finance' | 'workplace';
export const CRED_GROUP_NAME: Record<CredGroup, string> = { quality: 'Quality', process: 'Process maturity', security: 'Security', cloud: 'Cloud and service', finance: 'Accounting', workplace: 'Environment and safety' };
export interface Cred {
  id: string; name: string; short: string; group: CredGroup; family?: string; level?: number;
  /** Consultants, training and the audit, to earn it. */
  cost: number; days: number; minHeads: number; minTtm: number; needs?: string;
  /** Yearly upkeep: surveillance audit, tooling, evidence collection. */
  upkeep: number;
  /** Years between full recertifications. */
  cycle: number;
  /** Self-assessed (no third-party audit, cannot fail; a false claim is the risk). */
  self?: boolean;
  prereq?: string[];
  /** Who does the work, and how much of a full-time person it takes while earning it and after. */
  owner: FnId[]; fte: number; keepFte: number;
  blurb: string;
}
const C = (c: Cred) => c;
export const CREDS: Cred[] = [
  // quality and process
  C({ id: 'iso9001', name: 'ISO 9001 quality management', short: 'ISO 9001', group: 'quality', cost: 25000, days: 90, minHeads: 5, minTtm: 0, upkeep: 8000, cycle: 3, owner: ['pm', 'ba', 'admin'], fte: 0.4, keepFte: 0.1, blurb: '+2 win chance on every prime bid. Some large enterprise bids require it.' }),
  C({ id: 'cmmi2', name: 'CMMI Maturity Level 2', short: 'CMMI 2', group: 'process', family: 'cmmi', level: 2, cost: 55000, days: 150, minHeads: 15, minTtm: 2e6, upkeep: 6000, cycle: 3, owner: ['pm', 'swe', 'ba'], fte: 0.6, keepFte: 0.15, blurb: '+2 win chance on software, data and IT bids. Managed projects: plans, tracking and reviews on every contract.' }),
  C({ id: 'cmmi3', name: 'CMMI Maturity Level 3', short: 'CMMI 3', group: 'process', family: 'cmmi', level: 3, cost: 120000, days: 180, minHeads: 25, minTtm: 5e6, upkeep: 12000, cycle: 3, owner: ['pm', 'swe', 'ba'], fte: 1, keepFte: 0.25, blurb: '+4 win chance on software, data and IT bids. Required on many software bids of $20M a year or more.' }),
  C({ id: 'cmmi5', name: 'CMMI Maturity Level 5', short: 'CMMI 5', group: 'process', family: 'cmmi', level: 5, cost: 350000, days: 360, minHeads: 150, minTtm: 50e6, upkeep: 40000, cycle: 3, prereq: ['cmmi3'], owner: ['pm', 'data', 'swe'], fte: 2.5, keepFte: 0.6, blurb: '+7 win chance on software and data bids of $10M a year or more. Required on the largest software programs. Statistical process control on every project.' }),
  C({ id: 'iso20000', name: 'ISO 20000 IT service management', short: 'ISO 20000', group: 'cloud', cost: 45000, days: 120, minHeads: 20, minTtm: 2e6, upkeep: 9000, cycle: 3, prereq: ['iso9001'], owner: ['itops', 'pm'], fte: 0.5, keepFte: 0.12, blurb: '+3 win chance on IT operations bids. Required on some large help desk and managed services work.' }),
  C({ id: 'itil', name: 'ITIL service practice', short: 'ITIL practice', group: 'cloud', cost: 12000, days: 60, minHeads: 8, minTtm: 0, upkeep: 3000, cycle: 3, self: true, owner: ['itops'], fte: 0.3, keepFte: 0.05, blurb: 'Your IT people trained and working to ITIL. +2 win chance on IT operations bids. Needs two people in IT operations and Managed IT maturity.' }),
  // security
  C({ id: 'nist171', name: 'NIST SP 800-171 self-assessment', short: 'NIST 800-171', group: 'security', cost: 4000, days: 30, minHeads: 3, minTtm: 0, upkeep: 2000, cycle: 3, self: true, owner: ['cyber', 'itops'], fte: 0.2, keepFte: 0.05, blurb: 'Score your 110 controls and post the result for defense customers. A score of 88 or more is +1 on defense bids; a negative score is -2. Needed before CMMC Level 2.' }),
  C({ id: 'cmmc1', name: 'CMMC Level 1', short: 'CMMC 1', group: 'security', family: 'cmmc', level: 1, cost: 5000, days: 30, minHeads: 2, minTtm: 0, upkeep: 1500, cycle: 1, self: true, owner: ['itops', 'cyber'], fte: 0.15, keepFte: 0.03, blurb: 'Annual self-assessment of 15 basic safeguards for federal contract information. Without it, defense bids lose 2 points from your second year on.' }),
  C({ id: 'cmmc2', name: 'CMMC Level 2', short: 'CMMC 2', group: 'security', family: 'cmmc', level: 2, cost: 90000, days: 150, minHeads: 10, minTtm: 2e6, upkeep: 15000, cycle: 3, prereq: ['nist171'], owner: ['cyber', 'itops'], fte: 0.8, keepFte: 0.2, blurb: 'Third-party assessment of all 110 controls for controlled unclassified information. Required on many defense bids over $5M; without it, other defense bids over $1M lose 6 points. With it, +2.' }),
  C({ id: 'cmmc3', name: 'CMMC Level 3', short: 'CMMC 3', group: 'security', family: 'cmmc', level: 3, cost: 220000, days: 210, minHeads: 50, minTtm: 15e6, upkeep: 35000, cycle: 3, prereq: ['cmmc2'], owner: ['cyber', 'itops'], fte: 1.5, keepFte: 0.4, blurb: 'Government-led assessment against advanced threats. Required on the biggest defense cyber programs; +3 on defense cyber bids of $10M a year or more.' }),
  C({ id: 'iso27001', name: 'ISO 27001 information security', short: 'ISO 27001', group: 'security', cost: 60000, days: 120, minHeads: 10, minTtm: 1e6, upkeep: 12000, cycle: 3, owner: ['cyber', 'itops'], fte: 0.6, keepFte: 0.15, blurb: '+4 win chance on cybersecurity bids, +1 on everything else. Required on some large cyber bids.' }),
  C({ id: 'soc2t1', name: 'SOC 2 Type I', short: 'SOC 2 Type I', group: 'cloud', family: 'soc2', level: 1, cost: 35000, days: 90, minHeads: 8, minTtm: 1e6, upkeep: 0, cycle: 1, owner: ['cyber', 'itops'], fte: 0.4, keepFte: 0, blurb: 'An auditor confirms your controls are designed right, on one date. +1 on software, data and IT bids. The first step to Type II.' }),
  C({ id: 'soc2t2', name: 'SOC 2 Type II', short: 'SOC 2 Type II', group: 'cloud', family: 'soc2', level: 2, cost: 70000, days: 180, minHeads: 12, minTtm: 2e6, upkeep: 45000, cycle: 1, prereq: ['soc2t1'], owner: ['cyber', 'itops'], fte: 0.6, keepFte: 0.3, blurb: 'Six months of evidence that your controls work. +2 on software, data and IT bids. Re-audited every year.' }),
  C({ id: 'fedramp', name: 'FedRAMP Moderate authorization', short: 'FedRAMP Moderate', group: 'cloud', cost: 650000, days: 360, minHeads: 40, minTtm: 10e6, upkeep: 180000, cycle: 3, owner: ['cyber', 'itops', 'swe'], fte: 2.5, keepFte: 1, blurb: 'Authorizes your managed IT service to run government data. Needs a help desk or managed service you sell (Defined IT maturity) and SOC 2 Type II or ISO 27001. Required on cloud-hosted service bids; +6 on them and +2 on other IT operations bids.' }),
  // accounting
  C({ id: 'dcaa', name: 'DCAA-adequate accounting system', short: 'DCAA system', group: 'finance', cost: 40000, days: 90, minHeads: 8, minTtm: 2e6, needs: 'finance', upkeep: 6000, cycle: 3, owner: ['fin'], fte: 0.5, keepFte: 0.1, blurb: 'Needed for any cost-plus contract. +3 win chance on bids of $10M a year or more. Needs a Finance team.' }),
  // workplace
  C({ id: 'iso14001', name: 'ISO 14001 environmental management', short: 'ISO 14001', group: 'workplace', cost: 30000, days: 120, minHeads: 20, minTtm: 3e6, upkeep: 7000, cycle: 3, prereq: ['iso9001'], owner: ['admin', 'pm'], fte: 0.3, keepFte: 0.08, blurb: '+1 win chance on full and open bids, where sustainability is an evaluation factor. Needs an office of your own.' }),
  C({ id: 'iso45001', name: 'ISO 45001 occupational health and safety', short: 'ISO 45001', group: 'workplace', cost: 30000, days: 120, minHeads: 25, minTtm: 3e6, upkeep: 7000, cycle: 3, prereq: ['iso9001'], owner: ['hr', 'admin'], fte: 0.3, keepFte: 0.08, blurb: '+1 win chance on defense bids of $5M a year or more, where safety records are scored. Slightly better morale from a safer workplace.' }),
];
export const credDef = (id: string) => CREDS.find(c => c.id === id);

// ---------- state ----------
export interface Hold { status: 'prep' | 'held' | 'failed' | 'lapsed'; start: number; done: number; since?: number; next?: number; renew?: number; fix?: number; fails?: number; boost?: number; last?: { d: number; k: string; pass: boolean; odds: number; note?: string }; lapsedDay?: number }
type Held = Record<string, Hold>;
function held(): Held {
  const S = G.S as any, h: Held = (S.creds ||= {});
  if (!S.credV) { // old saves: pending -> prep, held -> held with a surveillance date and a recertification date
    for (const [id, x] of Object.entries(h) as [string, any][]) {
      const c = credDef(id); if (!c) continue;
      if (x.status === 'pending') { x.status = 'prep'; x.start = x.done - c.days; }
      else if (x.status === 'held') { x.since ??= Math.max(1, x.done || S.day); x.next ??= S.day + 120 + (id.length * 37) % 200; x.renew ??= x.since + c.cycle * 360; x.start ??= x.since - c.days; }
    }
    S.credV = 1;
  }
  return h;
}
export const credHolds = () => held();
export const credHold = (id: string) => held()[id];
export const hasCred = (id: string) => held()[id]?.status === 'held';
/** The legacy view: the record while it is under way or held, nothing when failed or lapsed (so it can be started again). */
export const credStatus = (id: string): Hold | undefined => { const h = held()[id]; return h && (h.status === 'prep' || h.status === 'held') ? h : undefined; };
/** Held at a level of a family (CMMI, CMMC, SOC 2): the highest level held, or 0. */
export function famLevel(fam: string) { let m = 0; for (const c of CREDS) if (c.family === fam && hasCred(c.id)) m = Math.max(m, c.level || 0); return m; }

// ---------- who does the work ----------
const onContract = (e: Person) => e.assign.startsWith('c:');
const LVL_W: Record<string, number> = { intern: 0.3, junior: 0.6, mid: 1, senior: 1.3, manager: 1.5, director: 1.6, svp: 1.4, c: 1.2 };
/** People who can carry the work: the relevant functions, overhead staff first (billable people can help but it costs them). */
export function credCrew(c: Cred): { e: Person; share: number; billable: boolean }[] {
  const S = G.S, pool = S.employees.filter(e => c.owner.includes(e.fn) || (c.group === 'security' && e.fn === 'fso'));
  pool.sort((a, b) => (+onContract(a) - +onContract(b)) || (LVL_W[b.level] || 1) * b.skill - (LVL_W[a.level] || 1) * a.skill);
  const need = activeFte(c), out: { e: Person; share: number; billable: boolean }[] = [];
  let got = 0;
  for (const e of pool) { if (got >= need - 0.01 || out.length >= 4) break; const cap = onContract(e) ? 0.15 : 0.5, sh = Math.min(cap, need - got); out.push({ e, share: Math.round(sh * 100) / 100, billable: onContract(e) }); got += sh * Math.min(1.3, (LVL_W[e.level] || 1) * (0.6 + e.skill * 0.08)); }
  return out;
}
const activeFte = (c: Cred) => { const h = held()[c.id]; return h?.status === 'held' ? c.keepFte : c.fte; };
/** 0 to 1: how much of the needed effort your people cover. The rest is consultants (costlier, slower). */
export function crewCover(c: Cred) { const need = activeFte(c); if (need <= 0) return 1; let got = 0; for (const x of credCrew(c)) got += x.share * Math.min(1.3, (LVL_W[x.e.level] || 1) * (0.6 + x.e.skill * 0.08)); return Math.max(0, Math.min(1, got / need)); }

// ---------- price and time ----------
/** Compliance tooling shortens the road; a DCAA-ready ERP makes the accounting system cheaper; no staff on it means consultants do more of the work. */
export const credDays = (c: Cred) => Math.round(c.days * (1 - appBoost('cred.speed')) * (1 + 0.2 * (1 - crewCover(c))));
export function credCost(c: Cred) {
  const h = held()[c.id], base = c.cost * (c.id === 'dcaa' ? 1 - appBoost('cred.dcaa') : 1) * (1 + 0.15 * (1 - crewCover(c)));
  const again = h && (h.status === 'failed') ? 0.35 : h && h.status === 'lapsed' ? 0.7 : 1; // a re-audit after a failure costs a fraction
  return Math.round(base * again / 100) * 100;
}
export const recertCost = (c: Cred) => Math.round(c.cost * 0.45 / 100) * 100;
export const fixCost = (c: Cred) => Math.round(Math.max(2000, c.cost * 0.15) / 100) * 100;

// ---------- readiness ----------
const cparsAvg = () => { const S = G.S, r = [...S.contracts.filter(c => c.monthsDone >= 3 && c.avgCpars > 0).map(c => c.avgCpars), ...S.pastPerf.filter(p => !p.bad).map(p => p.rating)]; return r.length ? r.reduce((a, b) => a + b, 0) / r.length : 0; };
const fnCount = (fns: FnId[], minLv = 0) => G.S.employees.filter(e => fns.includes(e.fn) && (LVL_W[e.level] || 1) >= minLv).length;
/** NIST SP 800-171 score as defense customers see it (-203 to 110), from your security posture and IT maturity. */
export function nistScore() { const mt = itMaturity(), p = postureScore() + (mt >= 3 ? 8 : mt >= 2 ? 4 : 0); return Math.max(-203, Math.min(110, Math.round(-203 + p * 6.6))); }
/** Readiness 0 to 100, as named parts. It decides the odds of passing the audit. */
export function credReadiness(c: Cred): { score: number; parts: [string, number][] } {
  const S = G.S, h = held()[c.id], parts: [string, number][] = [];
  // documentation and evidence: built during preparation, kept up while held
  const prog = !h ? 0 : h.status === 'held' ? 1 : h.status === 'prep' ? Math.max(0, Math.min(1, (S.day - h.start) / Math.max(1, h.done - h.start))) : h.status === 'failed' ? 0.75 : 0.4;
  parts.push([h?.status === 'held' ? 'Documented processes and evidence, kept current' : `Documented processes and evidence (${Math.round(prog * 100)}% written)`, Math.round(prog * 35)]);
  const cov = crewCover(c); parts.push([cov > 0 ? `Your people on it (${Math.round(cov * 100)}% of the effort)` : 'Nobody on staff owns it: consultants only', Math.round(cov * 15)]);
  const add = (l: string, v: number) => { if (v) parts.push([l, Math.round(v)]); };
  const post = postureScore(), mt = itMaturity();
  switch (c.group) {
    case 'quality': case 'workplace': {
      const cp = cparsAvg(); add(cp ? `Customer ratings (CPARS ${cp.toFixed(1)})` : 'No customer ratings yet', cp ? Math.max(-8, Math.min(14, (cp - 2.6) * 10)) : 4);
      add('Program and operations managers', Math.min(16, fnCount(['pm', 'ba', 'admin'], 1.3) * 4));
      if (c.id !== 'iso9001') add('ISO 9001 quality system in place', hasCred('iso9001') ? 12 : 0);
      if (c.id === 'iso14001') add(S.office === 'home' || S.office === 'cowork' ? 'No office of your own to manage' : 'An office of your own', S.office === 'home' || S.office === 'cowork' ? -10 : 6);
      if (c.id === 'iso45001') add('HR team', Math.min(8, wsCount('hr') * 4));
      break;
    }
    case 'process': {
      add('Program managers', Math.min(14, fnCount(['pm'], 1) * 3));
      const cp = cparsAvg(); if (cp) add(`Delivery record (CPARS ${cp.toFixed(1)})`, Math.max(-6, Math.min(10, (cp - 3) * 10)));
      add('ISO 9001 quality system', hasCred('iso9001') ? 8 : 0);
      const fl = famLevel('cmmi'); if (fl && fl < (c.level || 0)) add(`Appraised at CMMI ${fl} already`, 10);
      if (c.id === 'cmmi5') add('Data analysts for process measurement', Math.min(10, fnCount(['data']) * 1.5));
      break;
    }
    case 'security': {
      add(`Security posture ${post} (IT Help Desk)`, post * 0.42);
      add('Security staff', Math.min(8, itTeam().sec * 4));
      if (c.id === 'cmmc2' || c.id === 'cmmc3') { const n = nistScore(); add(`NIST 800-171 score ${n}`, n >= 88 ? 6 : n >= 0 ? 0 : -10); }
      if (c.id === 'cmmc3') add(itTeam().ciso ? 'A security executive owns the program' : 'No security executive', itTeam().ciso ? 6 : -6);
      break;
    }
    case 'cloud': {
      add(`IT maturity: level ${mt}`, mt * 8);
      if (c.id === 'iso20000' || c.id === 'itil') add('Service catalog with published SLAs', hasProc('cat') ? 10 : 0);
      if (c.family === 'soc2' || c.id === 'fedramp') add(`Security posture ${post}`, post * 0.3);
      if (c.id === 'fedramp') add('SOC 2 Type II or ISO 27001 held', hasCred('soc2t2') || hasCred('iso27001') ? 8 : 0);
      if (c.id === 'soc2t2') add('Type I report in hand', hasCred('soc2t1') ? 6 : 0);
      break;
    }
    case 'finance': {
      add('Cost accountants keep the books audit-ready', Math.min(25, teamStat('f.dcaa') * 12));
      add('Finance controls', Math.round((1 - controlRisk()) * 18));
      break;
    }
  }
  if (h?.boost) add('You walked the team through a mock audit', h.boost);
  const score = Math.max(0, Math.min(100, parts.reduce((a, p) => a + p[1], 0)));
  return { score, parts };
}
/** Chance the audit passes at this readiness. Surveillance audits are a little easier than the first one. */
export function passOdds(score: number, surveil = false) { const x = (score - (surveil ? 35 : 45)) / 10; return Math.max(0.05, Math.min(0.97, 1 / (1 + Math.exp(-x)))); }
export const credOdds = (c: Cred) => c.self ? 1 : passOdds(credReadiness(c).score, hasCred(c.id));

// ---------- can you start it? ----------
export function credBlocker(c: Cred): string {
  const S = G.S, h = held()[c.id];
  if (h && (h.status === 'prep' || h.status === 'held')) return '';
  if (S.employees.length < c.minHeads) return `Needs ${c.minHeads} employees`;
  if (ttm() < c.minTtm) return `Needs ${moneyShort(c.minTtm)} in yearly revenue`;
  if (c.needs === 'finance' && wsCount('finance') <= 0) return 'Needs someone on the Finance team';
  for (const p of c.prereq || []) if (!hasCred(p)) return `Needs ${credDef(p)!.short} first`;
  if (c.id === 'cmmi5' && hasCred('cmmi3') && S.day - (held().cmmi3.since || 0) < 360) return 'Needs a year at CMMI Level 3 first';
  if (c.id === 'itil' && (fnCount(['itops']) < 2 || itMaturity() < 1)) return 'Needs two people in IT operations and Managed IT maturity';
  if (c.id === 'fedramp') { if (itMaturity() < 2) return 'Needs a managed IT service to authorize: reach Defined IT maturity'; if (!hasCred('soc2t2') && !hasCred('iso27001')) return 'Needs SOC 2 Type II or ISO 27001 first'; }
  if (c.id === 'iso14001' && (S.office === 'home' || S.office === 'cowork')) return 'Needs an office of your own';
  if (c.id === 'cmmc1' && postureScore() < 10) return `Security posture ${postureScore()} of 10 needed (IT Help Desk app)`;
  if (c.id === 'cmmc3' && postureScore() < 65) return `Security posture ${postureScore()} of 65 needed (IT Help Desk app)`;
  if (c.id === 'soc2t1' && postureScore() < 25) return `Security posture ${postureScore()} of 25 needed (IT Help Desk app)`;
  { const it = itCredBlock(c.id); if (it) return it; }
  if (S.cash < credCost(c)) return `Needs ${moneyShort(credCost(c))} cash`;
  return '';
}
export function startCred(id: string): string {
  const S = G.S, c = credDef(id); if (!c) return 'Unknown certification.';
  const why = credBlocker(c); if (why) return why;
  const h0 = held()[id]; if (h0 && (h0.status === 'prep' || h0.status === 'held')) return 'Already under way.';
  const cost = credCost(c), again = h0?.status === 'failed';
  const days = again ? Math.max(30, Math.round(credDays(c) * 0.35)) : h0?.status === 'lapsed' ? Math.round(credDays(c) * 0.6) : credDays(c);
  post(S, { d: S.day, a: 'ga', pl: -cost, cash: -cost, m: `${c.name}: ${again ? 'remediation and re-audit' : 'consultants and audit'}` });
  held()[id] = { status: 'prep', start: S.day, done: S.day + days, fails: h0?.fails || 0, last: h0?.last };
  const crew = credCrew(c);
  log(`You started ${c.name}${again ? ' again after the failed audit' : ''}. ${crew.length ? `${crew[0].e.name} leads the work` : 'Consultants do the work: nobody on staff owns it'}. The ${c.self ? 'self-assessment is due' : c.family === 'cmmi' ? 'appraisal is set for' : 'audit is set for'} ${dateLabel(S.day + days, { month: 'short', day: 'numeric', year: 'numeric' })}.`, 'good');
  return '';
}
/** Founder action during preparation: a mock audit with the team. Once per cycle. */
export const MOCK = { e: 10, gain: 8 };
export function mockAudit(id: string): string {
  const S = G.S, c = credDef(id), h = held()[id];
  if (!c || !h || h.status !== 'prep' || c.self) return 'Nothing to rehearse.';
  if (h.boost) return 'You already ran a mock audit for this one.';
  if (S.energy < MOCK.e) return `You need ${MOCK.e} energy.`;
  S.energy -= MOCK.e; h.boost = MOCK.gain;
  log(`You ran a mock audit for ${c.short} with the team. Readiness +${MOCK.gain}.`, 'good'); return '';
}
/** Drop a credential: stops upkeep. Contracts that required it get a cure period. */
export function dropCred(id: string): string { const h = held()[id], c = credDef(id); if (!h || !c) return ''; if (h.status === 'prep') { delete held()[id]; log(`You stopped work on ${c.name}. The money spent is gone.`); return ''; } lapse(c, h, 'You let it lapse.'); return ''; }
/** Pay to close the findings from a failed surveillance audit. */
export function fixFindings(id: string): string {
  const S = G.S, c = credDef(id), h = held()[id]; if (!c || !h || !h.fix) return 'No open findings.';
  const cost = fixCost(c); if (S.cash < cost) return `Needs ${money(cost)} cash.`;
  post(S, { d: S.day, a: 'ga', pl: -cost, cash: -cost, m: `${c.name}: corrective actions` });
  h.fix = undefined; h.next = S.day + 300; log(`Corrective actions on ${c.short} are closed. The auditor accepted the evidence.`, 'good'); return '';
}

// ---------- the daily clock: audits, surveillance, renewals, lapses ----------
function audit(c: Cred, h: Hold, kind: 'initial' | 'surveil' | 'renew') {
  const S = G.S, r = credReadiness(c), odds = c.self ? 1 : passOdds(r.score, kind !== 'initial'), pass = c.self || G.rng.next() < odds;
  const weak = r.parts.slice().sort((a, b) => a[1] - b[1]).map(p => p[0].toLowerCase())[0];
  h.last = { d: S.day, k: kind, pass, odds: Math.round(odds * 100), note: pass ? '' : weak };
  return pass;
}
function grant(c: Cred, h: Hold) {
  const S = G.S; h.status = 'held'; h.since = S.day; h.next = S.day + 360; h.renew = S.day + c.cycle * 360; h.fix = undefined; h.boost = 0;
  log(`${c.self ? 'Self-assessment filed' : c.family === 'cmmi' ? 'Appraisal passed' : 'Audit passed'}: you now hold ${c.name}.${c.id === 'nist171' ? ` Your posted score is ${nistScore()}.` : ''}`, 'big'); toast(`Certified: ${c.short}`);
  if (!c.self && c.cost >= 40000) pressEvent('cert', `${S.player.company} earns ${c.short}`, `The ${c.name.replace(c.short, '').trim() || 'certification'} ${c.family === 'cmmi' ? 'appraisal' : 'audit'} found the firm ready. ${c.blurb.split('.')[0]}.`, 1, Math.min(6, 2 + c.cost / 100000));
  for (const k of S.contracts) { const cu = (k as any).cure; if (cu && cu[c.id]) { delete cu[c.id]; log(`${k.title}: the cure notice is closed now that you hold ${c.short} again.`, 'good'); } }
}
function lapse(c: Cred, h: Hold, why: string) {
  const S = G.S; h.status = 'lapsed'; h.lapsedDay = S.day; h.fix = undefined;
  const hit = S.contracts.filter(k => !k.terminated && ((k as any).nc || []).includes(c.id));
  for (const k of hit) ((k as any).cure ||= {})[c.id] = S.day + 90;
  log(`${c.name} has lapsed. ${why} Bids that require it are closed to you${hit.length ? `, and ${hit.length} contract${hit.length > 1 ? 's that require' : ' that requires'} it ${hit.length > 1 ? 'have' : 'has'} 90 days to cure before the customer stops exercising options` : ''}.`, 'bad');
  toast(`${c.short} lapsed`, 'bad');
  if (c.cost >= 40000 && S.employees.length >= 15) pressEvent('lapse', `${S.player.company} loses ${c.short}`, `The firm no longer holds ${c.name}. Customers that require it will be asking questions.`, -1, 3);
}
export function dailyCreds() {
  const S = G.S, H = held();
  for (const [id, h] of Object.entries(H)) {
    const c = credDef(id); if (!c) continue;
    if (h.status === 'prep' && S.day >= h.done) {
      if (audit(c, h, 'initial')) grant(c, h);
      else { h.status = 'failed'; h.fails = (h.fails || 0) + 1; log(`${c.family === 'cmmi' ? 'Appraisal' : 'Audit'} failed: ${c.name}. ${h.last?.note ? `The auditor's main finding: ${h.last.note}. ` : ''}A re-audit costs about a third of the original price (Certifications app).`, 'bad'); toast(`${c.short} audit failed`, 'bad'); }
    } else if (h.status === 'held') {
      if (h.fix && S.day >= h.fix) { if (S.cash > fixCost(c) * 3 && crewCover(c) > 0.3) fixFindings(id); else lapse(c, h, 'The findings from the last audit were not closed in time.'); continue; }
      if (h.renew && S.day >= h.renew) {
        const cost = recertCost(c);
        if (S.cash < cost) { lapse(c, h, 'There was no cash for the recertification audit.'); continue; }
        post(S, { d: S.day, a: 'ga', pl: -cost, cash: -cost, m: `${c.name}: recertification` });
        h.renew = S.day + c.cycle * 360; h.next = S.day + 360;
        if (audit(c, h, 'renew')) log(`Recertified: ${c.name} for another ${c.cycle} year${c.cycle > 1 ? 's' : ''} (${money(cost)}).`, 'good');
        else { h.fix = S.day + 60; log(`The ${c.short} recertification audit found major nonconformities${h.last?.note ? ` (${h.last.note})` : ''}. Close them within 60 days or it lapses (${money(fixCost(c))} in Certifications).`, 'bad'); toast(`${c.short}: findings to fix`, 'bad'); }
      } else if (h.next && S.day >= h.next) {
        const it = itCredBlock(c.id);
        if (S.cash < c.upkeep) { lapse(c, h, 'There was no cash for the yearly surveillance audit.'); continue; }
        if (c.upkeep) post(S, { d: S.day, a: 'ga', pl: -c.upkeep, cash: -c.upkeep, m: `${c.name}: yearly ${c.self ? 'affirmation' : 'surveillance audit'}` });
        h.next = S.day + 360;
        if (it) { h.fix = S.day + 60; h.last = { d: S.day, k: 'surveil', pass: false, odds: 0, note: it.toLowerCase() }; log(`${c.short} surveillance: ${it}. Fix it within 60 days or the certification lapses.`, 'bad'); }
        else if (!audit(c, h, 'surveil')) { h.fix = S.day + 60; log(`The yearly ${c.short} surveillance audit found nonconformities${h.last?.note ? ` (${h.last.note})` : ''}. Close them within 60 days (${money(fixCost(c))} in Certifications) or it lapses.`, 'bad'); toast(`${c.short}: findings to fix`, 'bad'); }
      }
    }
  }
  // contracts in a cure period: the customer stops exercising options if it is not cured
  for (const k of S.contracts) { const cu = (k as any).cure; if (!cu) continue; for (const [id, d] of Object.entries(cu) as [string, number][]) if (S.day >= d) { delete cu[id]; if (k.months > k.monthsDone + 2) { k.months = k.monthsDone + 2; log(`${k.title}: you never restored ${credDef(id)?.short || id}, so ${k.office ? 'the customer' : 'the agency'} will not exercise the next option. The contract ends in about two months.`, 'bad'); } } }
  dailyStatus(); dailyBrand(); dailyMarketing();
}

// ---------- which bids need what ----------
const hashOf = (s: string, k: number) => { let h = k >>> 0; for (let i = 0; i < s.length; i++) h = (Math.imul(h ^ s.charCodeAt(i), 0x9e3779b1) + 0x7f4a7c15) >>> 0; h ^= h >>> 15; return (h >>> 0) / 4294967296; };
const CUI = ['cyber', 'swe', 'data', 'itops'];
/** Certifications this opportunity requires (stable per opportunity). */
export function credNeeds(o: Opp): string[] {
  const x = o as any; if (x.nc) return x.nc;
  const out: string[] = [];
  if (!['micro', 'sub', 'vehicle'].includes(o.tier)) {
    const def = AGENCIES.find(a => a.id === o.agency)?.defense, h = (k: number) => hashOf(o.id, k), from = o.rfpDay || 0;
    if (def && CUI.includes(o.domain) && o.value >= 5e6 && from > 720 && h(1) < 0.35) out.push(o.domain === 'cyber' && o.value >= 25e6 && h(2) < 0.4 ? 'cmmc3' : 'cmmc2');
    if ((o.domain === 'swe' || o.domain === 'data') && o.value >= 20e6 && h(3) < (o.value >= 60e6 ? 0.5 : 0.25)) out.push(o.value >= 60e6 && h(4) < 0.35 ? 'cmmi5' : 'cmmi3');
    if (o.domain === 'cyber' && o.value >= 10e6 && h(5) < 0.2) out.push('iso27001');
    if (o.domain === 'itops' && o.value >= 10e6 && h(6) < 0.2) out.push('iso20000');
    if ((o.domain === 'itops' || o.domain === 'swe') && o.value >= 10e6 && h(7) < 0.06 && o.agency !== 'sled') out.push('fedramp');
    if (o.tier === 'fo' && o.value >= 30e6 && h(8) < 0.2) out.push('iso9001');
  }
  return (x.nc = out);
}
/** Why you cannot bid it for lack of a certification, or ''. (opps.ts canBid) */
export function credGate(o: Opp): string {
  const miss = credNeeds(o).filter(id => !hasCred(id) && !(id === 'cmmi3' && famLevel('cmmi') >= 3) && !(id === 'cmmc2' && famLevel('cmmc') >= 2));
  if (!miss.length) return '';
  const names = miss.map(id => credDef(id)!.short), h = miss.map(id => held()[id]).find(x => x?.status === 'lapsed');
  return `The RFP requires ${names.join(' and ')}${h ? ' (yours lapsed)' : ''}. Earn it in Certifications.`;
}
/** At award: remember what the contract required, and credit any marketing campaign that found it. (bids.ts award) */
export function onAward(c: Contract, o: Opp) { const n = credNeeds(o); if (n.length) (c as any).nc = n; onAwardMarketing(c, o); }

// ---------- win-chance lines for the breakdown ----------
export function credEffects(o: Opp): [string, number][] {
  const out: [string, number][] = [];
  if (o.tier === 'vehicle' || o.tier === 'micro') return out;
  const S = G.S, prime = o.tier !== 'sub', def = AGENCIES.find(a => a.id === o.agency)?.defense, need = credNeeds(o), soft = ['swe', 'data', 'itops'].includes(o.domain);
  if (hasCred('iso9001') && prime) out.push(['ISO 9001 certified', 2]);
  if (hasCred('iso27001')) out.push(['ISO 27001 certified', o.domain === 'cyber' ? 4 : 1]);
  if (hasCred('dcaa') && o.value >= 10e6) out.push(['DCAA-adequate accounting system', 3]);
  if (def) {
    const cm = famLevel('cmmc');
    if (o.value >= 1e6) { if (cm >= 2) out.push([`CMMC Level ${cm}`, cm >= 3 && o.domain === 'cyber' && o.value >= 10e6 ? 5 : 2]); else if (S.day > 365 && !need.some(x => x.startsWith('cmmc'))) out.push(['No CMMC Level 2 on a defense bid', -6]); }
    if (!cm && S.day > 365) out.push(['No CMMC Level 1 self-assessment on file', -2]);
    if (hasCred('nist171')) { const n = nistScore(); if (n >= 88) out.push([`NIST 800-171 score ${n}`, 1]); else if (n < 0) out.push([`NIST 800-171 score ${n} posted for the customer to see`, -2]); }
    if (hasCred('iso45001') && prime && o.value >= 5e6) out.push(['ISO 45001 safety management', 1]);
  }
  const ml = famLevel('cmmi');
  if (ml >= 5 && (o.domain === 'swe' || o.domain === 'data') && o.value >= 10e6) out.push(['CMMI Maturity Level 5', 7]);
  else if (ml >= 3 && soft) out.push([`CMMI Maturity Level ${ml}`, 4]);
  else if (ml === 2 && soft) out.push(['CMMI Maturity Level 2', 2]);
  if (o.domain === 'itops') { if (hasCred('iso20000')) out.push(['ISO 20000 IT service management', 3]); if (hasCred('itil')) out.push(['ITIL service practice', 2]); }
  const sl = famLevel('soc2'); if (sl && soft) out.push([`SOC 2 Type ${sl === 2 ? 'II' : 'I'} report`, sl === 2 ? 2 : 1]);
  if (hasCred('fedramp') && (o.domain === 'itops' || o.domain === 'swe')) out.push(['FedRAMP Moderate authorized service', need.includes('fedramp') ? 6 : o.domain === 'itops' ? 2 : 0]);
  if (hasCred('iso14001') && o.tier === 'fo') out.push(['ISO 14001 environmental management', 1]);
  for (const id of need) { const h = held()[id]; if (h?.status === 'lapsed' && S.day - (h.lapsedDay || 0) < 360) out.push([`Your ${credDef(id)!.short} lapsed this year`, -2]); }
  out.push(...itBidLines(o));
  out.push(...staffCertLines(o));
  out.push(...brandWinLines(o));
  return out.filter(l => l[1] !== 0);
}

// ---------- the roadmap: what to pursue next and why ----------
export interface RoadItem { c: Cred; score: number; why: string[]; block: string; bids: number; value: number; gated: number }
export function credRoadmap(): RoadItem[] {
  const S = G.S, pipe = [...S.opps, ...S.props.filter(p => !p.submitted).map(p => p.opp)];
  const out: RoadItem[] = [];
  for (const c of CREDS) {
    const h = held()[c.id]; if (h && (h.status === 'held' || h.status === 'prep')) continue;
    let bids = 0, value = 0, gated = 0; const why: string[] = [];
    for (const o of pipe) {
      const need = credNeeds(o).includes(c.id);
      const helps = need || credHelps(c, o);
      if (need) { gated++; value += o.value; }
      if (helps) bids++;
    }
    if (gated) why.push(`${gated} bid${gated > 1 ? 's' : ''} in your pipeline require it (${moneyShort(value)} a year)`);
    if (bids > gated) why.push(`Adds win chance on ${bids - gated} other bid${bids - gated > 1 ? 's' : ''} in your pipeline`);
    if (h?.status === 'lapsed') why.push('You held it before: a renewal is cheaper than starting over');
    if (h?.status === 'failed') why.push('The audit failed: a re-audit costs about a third');
    if (c.id === 'cmmc1' && S.day > 300) why.push('Defense bids mark you down without it');
    if (c.id === 'nist171' && !hasCred('nist171')) why.push('Defense customers check your posted score, and CMMC Level 2 needs it');
    if (c.id === 'dcaa' && S.opps.some(o => (o as any).ctype === 'cpff')) why.push('Cost-plus bids need an adequate accounting system');
    const block = credBlocker(c), cost = credCost(c);
    let score = gated * 30 + bids * 6 + (h ? 12 : 0) + (c.id === 'cmmc1' || c.id === 'nist171' || c.id === 'iso9001' ? 8 : 0) - cost / 25000 - (block ? (block.startsWith('Needs $') || /cash/.test(block) ? 6 : 25) : 0);
    if (!why.length) why.push(c.blurb.split('.')[0] + '.');
    out.push({ c, score, why, block, bids, value, gated });
  }
  return out.sort((a, b) => b.score - a.score);
}
/** Would this credential add win chance on this bid? (rough, for the roadmap) */
function credHelps(c: Cred, o: Opp) {
  if (o.tier === 'vehicle' || o.tier === 'micro') return false;
  const def = AGENCIES.find(a => a.id === o.agency)?.defense, soft = ['swe', 'data', 'itops'].includes(o.domain);
  switch (c.id) {
    case 'iso9001': return o.tier !== 'sub';
    case 'iso27001': return o.domain === 'cyber';
    case 'dcaa': return o.value >= 10e6;
    case 'cmmc1': case 'nist171': return !!def;
    case 'cmmc2': return !!def && o.value >= 1e6;
    case 'cmmc3': return !!def && o.domain === 'cyber' && o.value >= 10e6;
    case 'cmmi2': case 'cmmi3': case 'soc2t1': case 'soc2t2': return soft;
    case 'cmmi5': return (o.domain === 'swe' || o.domain === 'data') && o.value >= 10e6;
    case 'iso20000': case 'itil': return o.domain === 'itops';
    case 'fedramp': return o.domain === 'itops';
    case 'iso14001': return o.tier === 'fo';
    case 'iso45001': return !!def && o.value >= 5e6;
  }
  return false;
}
/** Yearly upkeep for everything you hold. */
export function credUpkeep() { return CREDS.filter(c => hasCred(c.id)).reduce((a, c) => a + c.upkeep + recertCost(c) / c.cycle, 0); }
export const crewNames = (c: Cred) => credCrew(c).map(x => `${x.e.name} (${titleOf(x.e)}, ${Math.round(x.share * 100)}%${x.billable ? ', billable' : ''})`);
void personOutput;
