// Staff certifications: PMP for program managers and Agile certifications for engineers. Some people arrive
// with one (stable per person); the company can sponsor exam prep for the rest. Counts feed bid lines.
import { G, log } from './ctx';
import { post } from '../core/ledger';
import type { Opp, Person } from '../core/state';

export interface StaffCert { id: 'pmp' | 'agile'; name: string; who: string; fns: string[]; cost: number; days: number; what: string }
export const STAFF_CERTS: StaffCert[] = [
  { id: 'pmp', name: 'PMP', who: 'Program managers and business analysts', fns: ['pm', 'ba'], cost: 2500, days: 60, what: 'Evaluators count certified program managers on bids of $5M a year or more: +1 for every two, up to +3.' },
  { id: 'agile', name: 'Agile certification', who: 'Software, data and IT engineers', fns: ['swe', 'data', 'itops'], cost: 1800, days: 45, what: 'When at least 30% of your engineers hold one, +2 on software and data bids that ask for agile delivery.' },
];
type SC = { pmp: Record<string, number>; agile: Record<string, number>; prep: Record<string, [string, number]> };
const st = (): SC => { const S = G.S as any; const x = (S.staffCerts ||= {}); x.pmp ||= {}; x.agile ||= {}; x.prep ||= {}; return x; };
const h = (s: string) => { let v = 2166136261; for (let i = 0; i < s.length; i++) v = Math.imul(v ^ s.charCodeAt(i), 16777619) >>> 0; return v % 1000 / 1000; };
const LV: Record<string, number> = { intern: 0, junior: 0.1, mid: 0.3, senior: 0.55, manager: 0.7, director: 0.75, vp: 0.68, svp: 0.6, c: 0.5 };
/** Does this person hold it: arrived with it (by seniority, stable per person) or earned it with your sponsorship. */
export function holdsStaffCert(e: Person, id: 'pmp' | 'agile') {
  const d = STAFF_CERTS.find(x => x.id === id)!; if (!d.fns.includes(e.fn)) return false;
  return st()[id][e.id] != null || h(e.id + id) < (LV[e.level] ?? 0.3) * (id === 'agile' ? 0.8 : 1);
}
let ck = '', cc: Record<string, { have: number; of: number }> = {};
export function staffCertCounts() {
  const S = G.S, k = `${S.day}|${S.employees.length}|${Object.keys(st().pmp).length}|${Object.keys(st().agile).length}`;
  if (k === ck) return cc;
  const out: Record<string, { have: number; of: number }> = {};
  for (const d of STAFF_CERTS) { let have = 0, of = 0; for (const e of S.employees) if (d.fns.includes(e.fn)) { of++; if (holdsStaffCert(e, d.id)) have++; } out[d.id] = { have, of }; }
  ck = k; cc = out; return out;
}
/** People you could sponsor now. */
export const sponsorable = (id: 'pmp' | 'agile') => { const d = STAFF_CERTS.find(x => x.id === id)!, p = st().prep; return G.S.employees.filter(e => d.fns.includes(e.fn) && e.level !== 'intern' && !holdsStaffCert(e, id) && !p[e.id + id]); };
export const inPrep = (id: string) => Object.entries(st().prep).filter(([k]) => k.endsWith(id)).map(([, v]) => v);
/** Sponsor exam prep for up to n people. Their training time is a few hours a week for the course. */
export function sponsorStaffCert(id: 'pmp' | 'agile', n = 99): string {
  const S = G.S, d = STAFF_CERTS.find(x => x.id === id)!, list = sponsorable(id).slice(0, n);
  if (!list.length) return `Nobody left to sponsor for ${d.name}.`;
  const cost = list.length * d.cost; if (S.cash < cost) return 'Not enough cash.';
  post(S, { d: S.day, a: 'ga', pl: -cost, cash: -cost, m: `${d.name} exam prep for ${list.length}` });
  for (const e of list) st().prep[e.id + id] = [e.id, S.day + d.days];
  log(`You sponsored ${d.name} exam prep for ${list.length} ${list.length === 1 ? 'person' : 'people'}. Exams in about ${Math.round(d.days / 30)} months.`, 'good');
  return '';
}
export function dailyStaffCerts() {
  const S = G.S, x = st();
  for (const [k, [eid, due]] of Object.entries(x.prep)) if (S.day >= due) {
    delete x.prep[k]; const e = S.employees.find(p => p.id === eid); if (!e) continue;
    const id = k.endsWith('agile') ? 'agile' : 'pmp';
    if (G.rng.chance(0.25 + e.skill * 0.08)) { x[id][eid] = S.day; e.morale = Math.min(100, e.morale + 3); log(`${e.name} passed the ${id === 'pmp' ? 'PMP' : 'Agile certification'} exam.`, 'good'); }
    else log(`${e.name} did not pass the ${id === 'pmp' ? 'PMP' : 'Agile certification'} exam this time.`);
  }
}
export function staffCertLines(o: Opp): [string, number][] {
  if (o.tier === 'micro' || o.tier === 'vehicle' || o.tier === 'sub' || !G.S.employees.length) return [];
  const c = staffCertCounts(), out: [string, number][] = [];
  if (o.value >= 5e6 && c.pmp.have >= 2) out.push([`${c.pmp.have} PMP-certified program managers`, Math.min(3, Math.floor(c.pmp.have / 2))]);
  if ((o.domain === 'swe' || o.domain === 'data') && c.agile.of >= 3 && c.agile.have / c.agile.of >= 0.3) out.push([`${Math.round(c.agile.have / c.agile.of * 100)}% of engineers Agile-certified`, 2]);
  return out;
}
