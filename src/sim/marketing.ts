// The marketing function: campaigns with a budget and a duration that produce measured results (leads,
// pipeline influenced, applicants, awareness, partners, customer satisfaction), unlocked by the people on the
// marketing team, plus marketing's support to proposals (graphics, the capability statement, win themes).
//
// Roles, from job titles on the marketing team:
//   coordinator   Marketing or Events Coordinator, Specialist, Associate      lead generation, events and conferences
//   writer        Content Writer, Communications or PR Specialist, Strategist webinars, customer campaigns, capability statement
//   designer      Graphic or Web Designer                                    recruiting brand campaigns, proposal graphics
//   lead          Marketing or Brand Manager, Director of Marketing           partner and teaming programs, win themes, analytics
//   cmo           VP of Brand, SVP Marketing, Chief Marketing Officer         every campaign, bigger results, full analytics
import { G, log, toast, money, moneyShort } from './ctx';
import { post } from '../core/ledger';
import { PRIMES, BUYERS } from '../config/content';
import type { Contract, Opp, Person } from '../core/state';
import { personOutput, titleOf, addRep } from './derived';
import { roleOf } from './roles';
import { genOpp, addRel, evalOf } from './opps';
import { addPrel, prel } from './partners';
import { liftCpars } from './meetings';
import { brandScore, brandMult, addThought, pressList } from './brand';
import { companyPost, companyPage } from './network';

export type MRole = 'coord' | 'writer' | 'designer' | 'lead' | 'cmo';
export const MROLE_NAME: Record<MRole, string> = { coord: 'Marketing coordinator', writer: 'Content writer', designer: 'Designer', lead: 'Proposal marketing lead', cmo: 'Chief marketing officer' };
export const MROLE_DOES: Record<MRole, string> = {
  coord: 'Runs lead generation and events and conferences.',
  writer: 'Runs webinars and customer relationship campaigns, and keeps the capability statement current (+1 proposal quality).',
  designer: 'Runs recruiting brand campaigns and draws proposal graphics (up to +1.5 proposal quality).',
  lead: 'Runs partner and teaming programs, writes win themes for best-value bids (+1.5 proposal quality) and measures pipeline influenced.',
  cmo: 'Can run any campaign, every campaign gets 25% more, full analytics, and brand polish on proposals (+0.5).',
};
export function mktRole(e: Person): MRole | null {
  if (e.fn !== 'mkt') return null;
  const r = roleOf(e).id, t = titleOf(e);
  if (r === 'm.cmo') return 'cmo';
  if (r === 'm.lead') return 'lead';
  if (r === 'm.design') return 'designer';
  if (r === 'm.gen' && /Content|Writer|Communications Specialist|Public Relations|Strategist/.test(t)) return 'writer';
  return 'coord';
}
const working = (e: Person) => e.assign !== 'bench' && !e.assign.startsWith('c:');
let tk = '', tc: { all: { e: Person; r: MRole }[]; by: Record<MRole, number>; people: Record<MRole, Person[]> } | null = null;
export function mktTeam() {
  const S = G.S, k = `${S.day}|${S.employees.length}`;
  if (k === tk && tc) return tc;
  const all: { e: Person; r: MRole }[] = [], by = { coord: 0, writer: 0, designer: 0, lead: 0, cmo: 0 } as Record<MRole, number>, people = { coord: [], writer: [], designer: [], lead: [], cmo: [] } as Record<MRole, Person[]>;
  for (const e of S.employees) { const r = mktRole(e); if (!r || !working(e)) continue; all.push({ e, r }); by[r] += personOutput(e); people[r].push(e); }
  tk = k; tc = { all, by, people }; return tc;
}
export const hasRole = (r: MRole) => mktTeam().people[r].length > 0;
export const analytics = () => hasRole('lead') || hasRole('cmo');

// ---------- campaigns ----------
export type CampKind = 'leadgen' | 'events' | 'webinar' | 'partner' | 'crm' | 'recruit';
export interface CampDef { k: CampKind; name: string; needs: MRole[]; days: number; budgets: [number, number, number]; what: string; measures: string }
export const CAMPAIGNS: CampDef[] = [
  { k: 'leadgen', name: 'Lead generation', needs: ['coord', 'cmo'], days: 60, budgets: [8000, 20000, 45000], what: 'Targeted outreach to program offices, watchlists and agency forecasts. Brings new opportunities into your pipeline before the RFPs drop.', measures: 'Leads and pipeline influenced' },
  { k: 'events', name: 'Events and conferences', needs: ['coord', 'cmo'], days: 30, budgets: [12000, 30000, 70000], what: 'A booth, a sponsored breakfast and a speaking slot at industry days. Warms up buying offices, adds contacts and a few leads.', measures: 'Customer relationships, contacts and leads' },
  { k: 'webinar', name: 'Webinars and thought leadership', needs: ['writer', 'cmo'], days: 45, budgets: [5000, 12000, 25000], what: 'A webinar series and bylined articles on what your customers worry about. Builds brand and a little reputation.', measures: 'Brand awareness and reputation' },
  { k: 'partner', name: 'Partner and teaming program', needs: ['lead', 'cmo'], days: 90, budgets: [10000, 25000, 50000], what: 'Partner days, joint capability briefings and a teaming portal. Primes get to know you, which means invitations onto their bids.', measures: 'Prime relationships and partner count' },
  { k: 'crm', name: 'Customer relationship campaign', needs: ['writer', 'cmo'], days: 60, budgets: [6000, 15000, 30000], what: 'Customer newsletters, quarterly value reports and executive check-ins with the offices you already serve.', measures: 'Customer satisfaction and relationships' },
  { k: 'recruit', name: 'Recruiting brand campaign', needs: ['designer', 'cmo'], days: 45, budgets: [8000, 20000, 40000], what: 'Employer brand: a careers page that sells, employee stories and job ads with real photos. More applicants on every open requisition.', measures: 'Applicants and brand awareness' },
];
export const TIER_NAME = ['Small', 'Medium', 'Large'];
const TIER_MULT = [1, 2.1, 3.6];
export interface CampRes { leads: number; pipe: number; apps: number; aware: number; partners: number; rel: number; sat: number; contacts: number; won: number; rep: number }
export interface Camp { id: string; k: CampKind; t: number; start: number; end: number; budget: number; by: string; byName: string; eff: number; res: CampRes; p0?: number; acc?: number; done?: boolean }
interface MktState { camps: Camp[]; seq: number; hist: { m: number; brand: number; leads: number; pipe: number; apps: number; partners: number; sat: number; spend: number }[]; cur: { leads: number; apps: number; spend: number; m: number }; pg?: number }
export function mktState(): MktState {
  const S = G.S as any, m = (S.mkt ||= {});
  m.camps ||= []; m.seq ||= 1; m.hist ||= []; m.cur ||= { leads: 0, apps: 0, spend: 0, m: Math.floor((S.day - 1) / 30) };
  return m;
}
export const activeCamps = () => mktState().camps.filter(c => !c.done);
export const pastCamps = () => mktState().camps.filter(c => c.done);
const zero = (): CampRes => ({ leads: 0, pipe: 0, apps: 0, aware: 0, partners: 0, rel: 0, sat: 0, contacts: 0, won: 0, rep: 0 });
/** How many campaigns your marketing people can run at once (a CMO runs two). You can run one events campaign yourself. */
export function campCapacity() { const T = mktTeam(); return T.all.reduce((a, x) => a + (x.r === 'cmo' ? 2 : 1), 0); }
const ownerFor = (d: CampDef) => { const T = mktTeam(), busy = new Set(activeCamps().map(c => c.by)); for (const r of d.needs) for (const e of T.people[r]) if (!busy.has(e.id) || (r === 'cmo' && activeCamps().filter(c => c.by === e.id).length < 2)) return e; return null; };
export const FOUNDER_EVENT_E = 12;
export function campBlock(k: CampKind, t = 0): string {
  const S = G.S, d = CAMPAIGNS.find(x => x.k === k); if (!d) return 'Unknown campaign.';
  const T = mktTeam(), can = d.needs.some(r => T.people[r].length);
  if (!can && !(k === 'events' && !activeCamps().some(c => c.by === 'me'))) return `Needs a ${d.needs.filter(r => r !== 'cmo').map(r => MROLE_NAME[r].toLowerCase()).join(' or ')} or a CMO on the marketing team`;
  if (can && !ownerFor(d) && !(k === 'events' && !activeCamps().some(c => c.by === 'me'))) return 'Everyone who can run it is already running a campaign';
  if (k === 'crm' && !S.contracts.some(c => !c.terminated && c.tier !== 'micro')) return 'You need customers first';
  if (k === 'recruit' && !S.reqs.length) return 'No open requisitions to fill';
  if (activeCamps().some(c => c.k === k)) return 'One of these is already running';
  if (S.cash < d.budgets[t]) return `Needs ${moneyShort(d.budgets[t])} cash`;
  return '';
}
function effFor(d: CampDef, who: Person | null) {
  const T = mktTeam();
  const role = who ? (T.by[d.needs[0]] || 0) + (T.by.cmo || 0) : 0;
  return Math.round((who ? 0.75 + Math.min(0.6, role * 0.3) : 0.55) * (T.people.cmo.length ? 1.25 : 1) * brandMult() * 100) / 100;
}
export function campPreview(k: CampKind, t: number) {
  const d = CAMPAIGNS.find(x => x.k === k)!, who = ownerFor(d), eff = effFor(d, who) * TIER_MULT[t];
  const exp: Record<CampKind, string> = {
    leadgen: `about ${Math.round(3 * eff)} leads`, events: `about ${Math.round(4 * eff)} customer touches and ${Math.max(1, Math.round(0.8 * eff))} lead${Math.round(0.8 * eff) > 1 ? 's' : ''}`,
    webinar: `about +${(4 * eff * 0.8).toFixed(1)} brand and a little reputation`, partner: `about ${Math.round(3 * eff)} prime contacts warmed up`,
    crm: `about ${Math.round(4 * eff)} customer check-ins and a better next rating`, recruit: `about ${Math.round(G.S.reqs.length * 0.06 * eff * d.days)} extra applicants`,
  };
  return { who, eff, exp: exp[k] };
}
export function startCampaign(k: CampKind, t = 0): string {
  const S = G.S, d = CAMPAIGNS.find(x => x.k === k)!, why = campBlock(k, t); if (why) return why;
  let who = ownerFor(d), by = who?.id || 'me', byName = who ? who.name : 'You';
  if (!who) { if (S.energy < FOUNDER_EVENT_E) return `You need ${FOUNDER_EVENT_E} energy to work the conference yourself.`; S.energy -= FOUNDER_EVENT_E; }
  const budget = d.budgets[t], m = mktState();
  post(S, { d: S.day, a: 'ga', pl: -budget, cash: -budget, m: `Marketing: ${d.name} (${TIER_NAME[t].toLowerCase()})` });
  m.cur.spend += budget;
  const c: Camp = { id: 'mk' + (m.seq++), k, t, start: S.day, end: S.day + d.days, budget, by, byName, eff: Math.round(effFor(d, who) * TIER_MULT[t] * 100) / 100, res: zero(), acc: 0 };
  if (k === 'partner') c.p0 = partnerCount();
  m.camps.unshift(c); if (m.camps.length > 30) { const i = m.camps.findIndex((x, j) => j > 10 && x.done); if (i > 0) m.camps.splice(i, 1); }
  log(`${who ? `${who.name} started` : 'You signed up for'} a ${TIER_NAME[t].toLowerCase()} ${d.name.toLowerCase()} campaign (${money(budget)}, ${d.days} days).`, 'good');
  return '';
}
export function stopCampaign(id: string): string { const c = activeCamps().find(x => x.id === id); if (!c) return ''; c.done = true; c.end = G.S.day; log(`You stopped the ${CAMPAIGNS.find(d => d.k === c.k)!.name.toLowerCase()} campaign early. The budget is spent.`); return ''; }
export const partnerCount = () => (PRIMES as string[]).filter(p => prel(p) >= 15).length;

/** A new lead from a campaign: a forecast or sources sought opportunity, tagged so it counts as pipeline influenced. */
function lead(c: Camp) {
  const S = G.S; if (S.opps.length > 80) return;
  const o = genOpp({ stage: G.rng.chance(0.5) ? 'forecast' : 'sources', seen: 'forecast' }) as any;
  if (o.tier === 'micro') return;
  o.mkt = c.id; S.opps.push(o); c.res.leads++; c.res.pipe += o.value; mktState().cur.leads++;
}
function step(c: Camp) {
  const S = G.S, d = CAMPAIGNS.find(x => x.k === c.k)!, per = c.eff / d.days, rng = G.rng;
  const roll = (total: number) => { c.acc = (c.acc || 0) + total * per; let n = 0; while ((c.acc || 0) >= 1) { c.acc! -= 1; n++; } return n; };
  const offices = () => { const own = [...new Set(S.contracts.filter(k => !k.terminated && k.office).map(k => k.office!))]; return own; };
  switch (c.k) {
    case 'leadgen': for (let i = roll(3); i > 0; i--) lead(c); break;
    case 'events': {
      for (let i = roll(4); i > 0; i--) { const own = offices(), o = own.length && rng.chance(0.6) ? rng.pick(own) : genOfficeId(); addRel(o, 2); c.res.rel += 2; if (rng.chance(0.5)) { S.contacts++; c.res.contacts++; } if (rng.chance(0.2)) lead(c); }
      if (S.day % 5 === 0) { addThought(0.3 * per * 5); c.res.aware += 0.3 * per * 5; }
      break;
    }
    case 'webinar': { const a = 4 * per * 0.8; addThought(a); c.res.aware += a; const r = 0.6 * per; addRep(r); c.res.rep += r; if (rng.chance(0.6 * per)) lead(c); break; }
    case 'partner': for (let i = roll(3); i > 0; i--) { const pr = [...(PRIMES as string[])].sort((a, b) => prel(a) - prel(b) + (rng.next() - 0.5) * 20)[0]; addPrel(pr, 3); c.res.rel += 3; if (rng.chance(0.3)) { S.contacts++; c.res.contacts++; } } break;
    case 'crm': {
      for (let i = roll(4); i > 0; i--) { const own = offices(); if (!own.length) break; addRel(rng.pick(own), 2); c.res.rel += 2; }
      if (S.day - c.start === Math.floor(d.days / 2)) { const ks = S.contracts.filter(k => !k.terminated && k.tier !== 'micro').sort((a, b) => b.annual - a.annual).slice(0, 1 + c.t); for (const k of ks) { const v = Math.min(0.4, 0.12 * c.eff); liftCpars(k, v); c.res.sat += v; } }
      break;
    }
    case 'recruit': { if (!S.reqs.length) break; const b = 0.06 * per * d.days; for (const r of S.reqs) { r.acc += b; c.res.apps += b; } mktState().cur.apps += b * S.reqs.length; if (S.day % 5 === 0) { addThought(0.25 * per * 5); c.res.aware += 0.25 * per * 5; } break; }
  }
}
const genOfficeId = () => G.rng.pick(BUYERS).id;
function finish(c: Camp) {
  c.done = true; const d = CAMPAIGNS.find(x => x.k === c.k)!;
  if (c.k === 'partner') c.res.partners = Math.max(0, partnerCount() - (c.p0 || 0));
  const r = c.res, bits = [r.leads ? `${r.leads} lead${r.leads > 1 ? 's' : ''} (${moneyShort(r.pipe)} a year in pipeline)` : '', r.apps >= 1 ? `about ${Math.round(r.apps)} extra applicants` : '', r.rel ? `${Math.round(r.rel)} relationship points` : '', r.contacts ? `${r.contacts} new contacts` : '', r.partners ? `${r.partners} new partner${r.partners > 1 ? 's' : ''}` : '', r.sat ? 'a better next rating on your biggest contracts' : '', r.aware >= 0.5 ? `+${r.aware.toFixed(1)} brand` : ''].filter(Boolean);
  log(`${d.name} campaign finished: ${bits.join(', ') || 'little to show for it'}.`, bits.length ? 'good' : '');
}
export function dailyMarketing() {
  const S = G.S, m = mktState();
  for (const c of activeCamps()) { if (c.by !== 'me' && !S.employees.some(e => e.id === c.by)) { c.done = true; log(`${c.byName} left, so the ${CAMPAIGNS.find(d => d.k === c.k)!.name.toLowerCase()} campaign stopped.`, 'bad'); continue; } step(c); if (S.day >= c.end) finish(c); }
  // the company page shares good press when someone in marketing runs it
  const cp = companyPage();
  if (cp.who) for (const p of pressList()) { if (p.d !== S.day - 1 || p.tone < 0 || (m.pg || 0) >= S.day) continue; companyPost('share', `In the news: ${p.head}.`, 'press' + p.d + p.k, cp.power, `${cp.who.name}, ${titleOf(cp.who)}`); m.pg = S.day; break; }
  // month rollover: keep a row of metrics
  const mo = Math.floor((S.day - 1) / 30);
  if (mo !== m.cur.m) { const met = mktMetrics(); m.hist.push({ m: m.cur.m, brand: brandScore(), leads: m.cur.leads, pipe: met.pipe, apps: Math.round(m.cur.apps), partners: met.partners, sat: met.sat, spend: m.cur.spend }); if (m.hist.length > 24) m.hist.shift(); m.cur = { leads: 0, apps: 0, spend: 0, m: mo }; }
}
export function onAwardMarketing(c: Contract, o: Opp) { const id = (o as any).mkt; if (!id) return; (c as any).mkt = id; const k = mktState().camps.find(x => x.id === id); if (k) k.res.won += c.annual; }

// ---------- metrics ----------
/** Pipeline influenced: open leads, bids in work and contracts that came from a campaign. Customer satisfaction: CPARS as a percent. */
export function mktMetrics() {
  const S = G.S, tag = (x: any) => !!x?.mkt;
  const open = S.opps.filter(tag).reduce((a, o) => a + o.value, 0), bids = S.props.filter(p => tag(p.opp)).reduce((a, p) => a + p.opp.value, 0), won = S.contracts.filter(tag).reduce((a, c) => a + c.annual, 0);
  const rated = S.contracts.filter(c => c.monthsDone >= 3 && c.avgCpars > 0 && !c.terminated), sat = rated.length ? Math.round(rated.reduce((a, c) => a + c.avgCpars, 0) / rated.length / 5 * 100) : 0;
  const leads = mktState().camps.reduce((a, c) => a + c.res.leads, 0);
  return { pipe: open + bids + won, open, bids, won, leads, partners: partnerCount(), sat, brand: brandScore(), spend: mktState().camps.reduce((a, c) => a + c.budget, 0) };
}

// ---------- support to proposals ----------
let pk = '', pc: { total: number; parts: [string, number][] } = { total: 0, parts: [] };
/** Proposal quality points from marketing: graphics, the capability statement and win themes. (propwork.ts requality) */
export function mktPropBoost(o?: Opp): { total: number; parts: [string, number][] } {
  const S = G.S; if (!S || !S.employees.length) return { total: 0, parts: [] };
  const ev = o && o.tier !== 'micro' ? evalOf(o) : 'lpta', k = `${S.day}|${S.employees.length}|${ev}`;
  if (k === pk) return pc;
  const T = mktTeam(), parts: [string, number][] = [];
  if (T.by.designer > 0) parts.push(['Proposal graphics by your designer', Math.round(Math.min(1.5, T.by.designer * 1.2) * 10) / 10]);
  if (T.people.writer.length) parts.push(['Capability statement kept current', 1]);
  if (T.people.lead.length && ev !== 'lpta') parts.push(['Win themes from your proposal marketing lead', 1.5]);
  if (T.people.cmo.length) parts.push(['Brand polish from your CMO', 0.5]);
  const total = Math.min(4, parts.reduce((a, p) => a + p[1], 0));
  pk = k; pc = { total, parts }; return pc;
}
void toast;
