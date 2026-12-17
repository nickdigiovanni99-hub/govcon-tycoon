// Personnel clearances and contract requirements.
//
// Levels: Public Trust (a suitability check), Secret, Top Secret and TS/SCI. Each person carries a small record
// (e.sec): the level they hold and its status, plus any investigation under way. Statuses:
//   none       never investigated
//   in process an investigation is running (someone sponsored it)
//   interim    an interim lets them work at the level while the investigation finishes (TS/SCI interims cover TS)
//   active     final, and in access: on cleared work, or kept in access by your facility clearance
//   eligible   final, but not in access right now; back in access the day they return to cleared work
//   lapsed     out of access for more than 24 months (or reinvestigation never done): a new investigation is needed
// Only a sponsor can start an investigation: a contract that needs the clearance (for the people on it or hired
// for it) or your facility clearance (fcl.ts) once you hold one.
//
// Every contract and opportunity also states its clearance level, where the work happens (customer site, your
// office, a customer SCIF, remote) and whether it needs your own facility clearance. Old saves get these lazily
// and deterministically, and the people already on a cleared contract are given its clearance so nothing breaks.
import { G, log, toast } from './ctx';
import { AGENCIES, BUYERS } from '../config/content';
import type { Contract, Opp, Person } from '../core/state';
import { CLR_FROM_STR, CLR_NAME, CLR_TO_STR, clrRank, type ClrLvl, type Env } from '../config/lcats';
import { teamStat } from './roles';
import { appBoost } from './apps';
import { staffChanged, coverage } from './derived';

// ---------- small helpers ----------
export const hs32 = (s: string, k = 7) => { let h = (k * 2654435761) >>> 0; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 0x5bd1e995) >>> 0; h ^= h >>> 13; } h = Math.imul(h ^ (h >>> 15), 0x27d4eb2d) >>> 0; return (h ^ (h >>> 16)) >>> 0; };
const u01 = (s: string, k = 7) => hs32(s, k) / 4294967296;
const maxL = (a: ClrLvl, b: ClrLvl): ClrLvl => clrRank(a) >= clrRank(b) ? a : b;
const DEF = new Set(AGENCIES.filter(a => a.defense).map(a => a.id));
const INTEL = new Set(['army', 'navy', 'usaf', 'disa']);
const PT_AG = new Set(['va', 'cms', 'irs', 'doj', 'state', 'nih', 'faa', 'gsa', 'dhs', 'dla']);

// ---------- timelines ----------
/** Days: [interim from, interim to, final from, final to]. A game month is 30 days. */
export const TIMELINE: Record<ClrLvl, [number, number, number, number]> = { none: [0, 0, 0, 0], pt: [5, 12, 60, 120], s: [14, 30, 120, 240], ts: [30, 70, 240, 420], sci: [45, 90, 300, 540] };
/** Periodic reinvestigation: every five years for TS and TS/SCI, ten for Secret, five for Public Trust. */
const PR_DAYS: Record<ClrLvl, number> = { none: 0, pt: 1800, s: 3600, ts: 1800, sci: 1800 };
export const LAPSE_DAYS = 720;
const DENY_P = 0.03;
/** How much faster your security people move investigations (FSO and security staff, the clearance tracker app). */
export function clrSpeed() { return Math.max(0.6, 1 - Math.min(0.3, 0.1 * teamStat('s.clear')) - appBoost('sec.clear')); }

// ---------- the person record ----------
export interface Pend { t: ClrLvl; start: number; iday: number; fday: number; by: string; int?: boolean; forC?: string }
export interface Sec { l: ClrLvl; hs: 'none' | 'active' | 'eligible' | 'lapsed'; out?: number; pr?: number; p?: Pend; den?: number; adj?: number; hist?: { d: number; t: string }[] }
export function secOf(e: Person): Sec {
  const x = e as any; if (x.sec) return x.sec;
  const l = CLR_FROM_STR[e.clearance] || 'none';
  const S = G.S, d = S ? S.day : 1;
  return (x.sec = (l === 'none' ? { l: 'none', hs: 'none' } : { l, hs: 'eligible', out: Math.max(1, (e.hiredDay ?? d)), pr: d + Math.floor(u01(e.id, 3) * PR_DAYS[l]), adj: e.hiredDay ?? d }) as Sec);
}
/** The level someone can work at today: a final clearance that has not lapsed, or an interim. */
export function effLevel(e: Person): ClrLvl {
  const s = secOf(e); let l: ClrLvl = s.hs === 'active' || s.hs === 'eligible' ? s.l : 'none';
  if (s.p && s.p.int) l = maxL(l, s.p.t === 'sci' ? 'ts' : s.p.t);
  return l;
}
export type ClrStatus = 'none' | 'in process' | 'interim' | 'active' | 'eligible' | 'lapsed';
export function clrStatus(e: Person): ClrStatus { const s = secOf(e); if (s.p) return s.p.int ? 'interim' : 'in process'; return s.hs; }
export function clrLabel(e: Person) {
  const s = secOf(e), st = clrStatus(e);
  if (st === 'none') return 'No clearance';
  if (st === 'in process') return `${CLR_NAME[s.p!.t]}, in process${s.hs === 'active' || s.hs === 'eligible' ? ` (holds ${CLR_NAME[s.l]})` : ''}`;
  if (st === 'interim') return `${CLR_NAME[s.p!.t]}, interim`;
  return `${CLR_NAME[s.l]}, ${st}`;
}
function note(s: Sec, t: string) { (s.hist ||= []).push({ d: G.S.day, t }); if (s.hist.length > 8) s.hist.shift(); }
function sync(e: Person) { const v = CLR_TO_STR[effLevel(e)]; if (e.clearance !== v) e.clearance = v; }
function grant(e: Person, l: ClrLvl, why: string) {
  const s = secOf(e); if (clrRank(s.l) >= clrRank(l) && s.hs === 'active') return;
  s.l = maxL(s.l === 'none' || s.hs === 'lapsed' ? 'none' : s.l, l); s.hs = 'active'; s.adj = G.S.day; s.pr = G.S.day + PR_DAYS[s.l]; delete s.out;
  note(s, why); sync(e);
}

/** Start an investigation. by: 'c:<contract id>' or 'fcl'. Returns '' or why not. */
export function startInvestigation(e: Person, t: ClrLvl, by: string, forC?: string): string {
  const S = G.S, s = secOf(e);
  if (t === 'none') return 'Nothing to sponsor.';
  if (s.p && clrRank(s.p.t) >= clrRank(t)) return `${e.name} is already in process for ${CLR_NAME[s.p.t]}.`;
  if (effLevel(e) !== 'none' && clrRank(effLevel(e)) >= clrRank(t) && !s.p) return `${e.name} already holds ${CLR_NAME[effLevel(e)]}.`;
  if (s.den && S.day - s.den < 365) return `${e.name} was denied a clearance less than a year ago.`;
  // eligible at a lower level, or lapsed: a reinvestigation goes faster than a first one
  const T = TIMELINE[t], k = clrSpeed() * (s.hs === 'lapsed' || (s.hs === 'eligible' && clrRank(s.l) >= clrRank('s')) ? 0.7 : 1), r1 = u01(e.id + S.day, 11), r2 = u01(e.id + S.day, 12);
  s.p = { t, start: S.day, iday: S.day + Math.round((T[0] + (T[1] - T[0]) * r1) * k), fday: S.day + Math.round((T[2] + (T[3] - T[2]) * r2) * k), by, ...(forC ? { forC } : {}) };
  note(s, `${CLR_NAME[t]} investigation opened`);
  return '';
}
export function cancelInvestigation(e: Person, why: string) { const s = secOf(e); if (!s.p) return; note(s, `${CLR_NAME[s.p.t]} investigation withdrawn: ${why}`); delete s.p; sync(e); }

// ---------- contract and opportunity requirements ----------
export interface SecReq { clr: ClrLvl; env: Env; fcl: boolean }
function derive(id: string, agency: string, tier: string, reqClear: boolean | undefined): SecReq {
  const a = u01(id, 21), b = u01(id, 22), c = u01(id, 23);
  if (tier === 'vehicle') return { clr: 'none', env: 'remote', fcl: false };
  let clr: ClrLvl = 'none';
  const big = tier === 'fo' || tier === 'to';
  if (reqClear ?? (DEF.has(agency) && tier !== 'micro' && a < 0.4)) clr = INTEL.has(agency) && b < (big ? 0.25 : 0.1) ? 'sci' : b < (big ? 0.4 : 0.25) ? 'ts' : 's';
  else if (PT_AG.has(agency) && tier !== 'micro' && b < 0.45) clr = 'pt';
  let env: Env;
  if (clr === 'sci') env = 'scif';
  else if (clr === 's' || clr === 'ts') env = c < 0.62 ? 'customer' : 'office';
  else env = tier === 'micro' ? 'remote' : c < 0.4 ? 'remote' : c < 0.75 ? 'customer' : 'office';
  // your own facility clearance: classified work at your office, or a large classified prime contract
  const fcl = clr !== 'none' && clr !== 'pt' && (env === 'office' || ((tier === 'fo' || tier === 'to') && u01(id, 24) < 0.5));
  return { clr, env, fcl };
}
export function oppReq(o: Opp): SecReq { const x = o as any; return (x.req ||= derive(o.id, o.agency, o.tier, o.tier === 'vehicle' ? false : o.reqClear)); }
/** A contract's requirement. A contract that had none yet (an old save, an acquisition, a partner favor) gets one now, and the people already on it are given its clearance. */
export function contractReq(c: Contract): SecReq {
  const x = c as any; if (x.req) return x.req;
  const r: SecReq = x.req = derive(c.id, c.agency, c.tier, undefined);
  // a contract already running without your own facility clearance is hosted by the customer
  if (r.fcl && !fclGrantedFn()) { r.fcl = false; if (r.env === 'office') r.env = r.clr === 'sci' ? 'scif' : 'customer'; }
  if (r.clr !== 'none' && G.S) for (const e of G.S.employees) if (e.assign === 'c:' + c.id || (e as any).split === c.id) if (clrRank(effLevel(e)) < clrRank(r.clr)) grant(e, r.clr, `Cleared for ${c.title}`);
  return r;
}
/** Copy an opportunity's requirement onto the contract it became (bids.ts calls this on award). */
export function reqFromOpp(c: Contract, o: Opp) { (c as any).req = { ...oppReq(o) }; }
/** Where the work is: a metro id (the buying office's city, else the Washington area). */
export function workCity(office: string | undefined) { const b = BUYERS.find(x => x.id === office); return (b && b.city) || 'dc'; }

/** How much of a seat this person can fill on this contract, by clearance alone: 1 if cleared, part of one while their investigation for it runs (unclassified tasks only), else 0. */
export function clrFit(e: Person, c: Contract): number {
  if ((globalThis as any).process?.env?.CLRX === 'nofit') return 1;
  const need = contractReq(c).clr; if (need === 'none') return 1;
  if (clrRank(effLevel(e)) >= clrRank(need)) return 1;
  const p = secOf(e).p; if (!p || clrRank(p.t) < clrRank(need)) return 0;
  if ((globalThis as any).process?.env?.CLRX === 'pend1') return 1;
  // waiting on an investigation: unclassified tasks only (Public Trust work mostly goes ahead on a favorable preliminary check)
  return need === 'pt' ? 0.75 : clrRank(effLevel(e)) >= clrRank('s') ? 0.5 : 0.35;
}
/** The highest clearance any of this person's contracts needs. */
function needOf(e: Person): { l: ClrLvl; cid: string } {
  const S = G.S; let l: ClrLvl = 'none', cid = '';
  const ids = [e.assign.startsWith('c:') ? e.assign.slice(2) : '', (e as any).split || ''].filter(Boolean);
  for (const id of ids) { const c = S.contracts.find(x => x.id === id && !x.terminated); if (c) { const r = contractReq(c).clr; if (clrRank(r) > clrRank(l)) { l = r; cid = id; } } }
  return { l, cid };
}

/** Requisition clearance string for a contract's seats (the recruiter posts at the contract's level). */
export function reqClrFor(c: Contract) { const l = contractReq(c).clr; if ((globalThis as any).process?.env?.CLRX === 'sreq' && clrRank(l) > 1) return 'Secret'; return l === 'pt' ? 'None' : CLR_TO_STR[l]; }

/** Cleared candidates are scarce, and they cost more (the clearance premium in salaryFor). rq: recruiters. */
export function candClearance(r: () => number, rq: number) {
  if (r() >= 0.17 + Math.min(0.12, rq * 0.04)) return 'None';
  const x = r(); return x < 0.6 ? 'Secret' : x < 0.72 ? 'TS' : 'TS/SCI';
}

// ---------- init for old saves ----------
let initFor: any = null;
/** Runs once per loaded game: requirements for every contract (granting the people already on them), and the facility clearance check. */
export function ensureSec() {
  const S: any = G.S; if (!S || initFor === S) return; initFor = S;
  for (const c of S.contracts) contractReq(c);
  if (!S.secv) { S.secv = 1; for (const e of S.employees) secOf(e); }
}

// ---------- daily ----------
// the facility clearance state lives in fcl.ts; read it directly here so this file need not import it
const fclGrantedFn = () => (G.S as any)?.fcl?.st === 'granted';
const kmpFn = (e: Person) => e.level === 'c' || !!(e as any).cof;
const fclLevelFn = (): ClrLvl => fclGrantedFn() ? (G.S as any).fcl.lvl : 'none';
export const hasFso = () => G.S.employees.some(e => e.fn === 'fso' && !e.assign.startsWith('c:'));

export function dailyClearances() {
  const S = G.S; ensureSec();
  const fcl = fclGrantedFn(), fso = hasFso();
  let opened = 0, interims: string[] = [], finals: string[] = [], lapsed: string[] = [];
  for (const e of S.employees) {
    trackContracts(e);
    { const ct = (e as any).certT; if (ct && S.day >= ct.done) { ((e as any).xcerts ||= []).push(ct.name); delete (e as any).certT; log(`${e.name} earned the ${ct.name}.`, 'good'); } }
    const s = secOf(e), need = needOf(e);
    // sponsorship: a contract that needs more than they hold sponsors them
    if (need.l !== 'none' && clrRank(effLevel(e)) < clrRank(need.l) && !(s.p && clrRank(s.p.t) >= clrRank(need.l)) && !(s.den && S.day - s.den < 365)) {
      if (!startInvestigation(e, need.l, 'c:' + need.cid)) opened++;
    }
    // a contract sponsorship ends when they leave the contract (unless the facility can carry it)
    if (s.p && s.p.by.startsWith('c:')) {
      const cid = s.p.by.slice(2), on = e.assign === 'c:' + cid || (e as any).split === cid || s.p.forC === cid;
      if (!on || !S.contracts.some(c => c.id === cid && !c.terminated)) { if (fcl && clrRank(s.p.t) <= clrRank(fclLevelFn())) s.p.by = 'fcl'; else cancelInvestigation(e, 'they left the contract that sponsored it'); }
    }
    if (s.p) {
      const p = s.p;
      if (!p.int && S.day >= p.iday) { p.int = true; interims.push(e.name); note(s, `Interim ${CLR_NAME[p.t === 'sci' ? 'ts' : p.t]} granted`); sync(e);
        if (p.forC && e.assign === 'bench') { const c = S.contracts.find(x => x.id === p.forC && !x.terminated); if (c) { e.assign = 'c:' + c.id; staffChanged(); log(`${e.name}'s interim came through. They started on ${c.title}.`, 'good'); } } }
      if (S.day >= p.fday) {
        if (u01(e.id + p.start, 13) < (p.t === 'pt' ? DENY_P / 3 : DENY_P)) {
          delete s.p; s.den = S.day; note(s, `${CLR_NAME[p.t]} denied at adjudication`); sync(e);
          const off = clrRank(needOf(e).l) > clrRank(effLevel(e)); if (off) { e.assign = 'bench'; delete (e as any).split; staffChanged(); }
          log(`${e.name}'s ${CLR_NAME[p.t]} ${p.t === 'pt' ? 'suitability check' : 'clearance'} was denied at adjudication.${off ? ' They came off the contract and are on the bench; put them on unclassified work.' : ''}`, 'bad'); toast(`Clearance denied: ${e.name}`, 'bad'); }
        else { delete s.p; s.l = maxL(s.hs === 'lapsed' ? 'none' : s.l, p.t); s.hs = 'active'; s.adj = S.day; s.pr = S.day + PR_DAYS[s.l]; delete s.out; note(s, `${CLR_NAME[s.l]} granted`); finals.push(e.name); sync(e); }
      }
    }
    // in access: on cleared work, or kept in access by your facility clearance
    if (s.hs === 'active' || s.hs === 'eligible') {
      const inAccess = (need.l !== 'none' && need.l !== 'pt' ? true : need.l === 'pt' && s.l === 'pt') || (fcl && (clrRank(s.l) <= clrRank(fclLevelFn()) || kmpFn(e) || e.fn === 'fso'));
      if (inAccess && s.hs === 'eligible') { s.hs = 'active'; delete s.out; }
      else if (!inAccess && s.hs === 'active') { s.hs = 'eligible'; s.out = S.day; }
      if (s.hs === 'eligible' && S.day - (s.out ?? S.day) > LAPSE_DAYS) { s.hs = 'lapsed'; note(s, `${CLR_NAME[s.l]} lapsed: out of access for two years`); lapsed.push(e.name); sync(e); }
      // periodic reinvestigation: your security staff file it on time; without them it slips and the clearance is suspended after six months
      if (s.hs === 'active' && s.pr && S.day >= s.pr) {
        if (fso || fcl) { s.pr = S.day + PR_DAYS[s.l]; note(s, 'Periodic reinvestigation filed'); }
        else if (S.day >= s.pr + 180) { s.hs = 'lapsed'; note(s, `${CLR_NAME[s.l]} suspended: periodic reinvestigation never filed`); lapsed.push(e.name); sync(e); }
      }
    }
  }
  if ((globalThis as any).process?.env?.CLRDBG && S.day % 90 === 0) {
    const on = S.employees.filter(e => e.assign.startsWith('c:')); const by: Record<string, number> = {};
    for (const e of on) { const c = S.contracts.find(k => 'c:' + k.id === e.assign); if (!c) continue; const f = clrFit(e, c); const k = f >= 1 ? 'ok' : (contractReq(c).clr + ':' + clrStatus(e) + ':' + f); by[k] = (by[k] || 0) + 1; }
    console.log('day', S.day, 'emp', S.employees.length, JSON.stringify(by), 'ctr', S.contracts.map(c => contractReq(c).clr + Math.round(coverage(c).cov * 100)).join(' '));
  }
  if (opened) log(`${opened === 1 ? 'A contract sponsored a clearance investigation' : `Contracts sponsored ${opened} clearance investigations`} for staff placed on cleared work. Until an interim comes through they do unclassified tasks only.`);
  if (interims.length) log(`Interim clearances came through for ${list(interims)}. They can work cleared seats now.`, 'good');
  if (finals.length) log(`Final clearances granted for ${list(finals)}.`, 'good');
  if (lapsed.length) log(`Clearances lapsed for ${list(lapsed)}. They need a new investigation to work cleared seats.`, 'bad');
}
const list = (a: string[]) => a.length <= 3 ? a.join(', ') : `${a.slice(0, 3).join(', ')} and ${a.length - 3} more`;

// ---------- past contracts at your company ----------
export interface CtrStint { id: string; title: string; from: number; to?: number; cpars?: number }
/** Records the contracts someone has worked here: a stint opens when they join a contract and closes when they leave it. */
function trackContracts(e: Person) {
  const x = e as any, cur = e.assign.startsWith('c:') ? e.assign.slice(2) : '';
  const h: CtrStint[] = (x.ctrs ||= []), open = h.find(s => s.to == null);
  if (open && open.id === cur) return;
  const S = G.S;
  if (open) { open.to = S.day; const c = S.contracts.find(k => k.id === open.id); if (c && c.cpars.length) open.cpars = Math.round(c.avgCpars * 10) / 10; }
  if (cur) { const c = S.contracts.find(k => k.id === cur); if (c) h.push({ id: c.id, title: c.title, from: S.day }); }
  if (h.length > 12) h.splice(0, h.length - 12);
}
export function stints(e: Person): CtrStint[] { return ((e as any).ctrs || []) as CtrStint[]; }

/** Sponsor a clearance by hand (Staffing app): for a cleared contract you will put them on, or under your facility clearance. */
export function sponsorFor(eid: string, cid: string): string {
  const S = G.S, e = S.employees.find(x => x.id === eid); if (!e) return 'They no longer work here.';
  if (cid === 'fcl') {
    if (!fclGrantedFn()) return 'Only a facility clearance can sponsor someone who is not on a cleared contract.';
    const t = fclLevelFn(); const r = startInvestigation(e, t, 'fcl'); if (!r) log(`You sponsored ${e.name} for ${CLR_NAME[t]} under your facility clearance.`); return r;
  }
  const c = S.contracts.find(x => x.id === cid && !x.terminated); if (!c) return 'No such contract.';
  const need = contractReq(c).clr; if (need === 'none') return `${c.title} needs no clearance.`;
  const r = startInvestigation(e, need, 'c:' + c.id, c.id); if (r) return r;
  log(`${c.title} sponsored ${e.name} for ${CLR_NAME[need]}. ${e.assign === 'bench' ? 'They start on it when the interim comes through.' : ''}`);
  return '';
}
export const playerClr = (): ClrLvl => CLR_FROM_STR[G.S.player.clearance] || 'none';
