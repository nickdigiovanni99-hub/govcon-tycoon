// Company credentials: quality and security certifications that take money and months to earn,
// and pay off on the bids where evaluators look for them.
import { G, log, toast, money, moneyShort, dateLabel } from './ctx';
import { post } from '../core/ledger';
import { AGENCIES } from '../config/content';
import type { Opp } from '../core/state';
import { ttm, wsCount } from './derived';
import { appBoost } from './apps';
import { itCredBlock, itBidLines } from './itops';

export interface Cred { id: string; name: string; cost: number; days: number; minHeads: number; minTtm: number; needs?: string; blurb: string }
export const CREDS: Cred[] = [
  { id: 'iso9001', name: 'ISO 9001 quality management', cost: 25000, days: 90, minHeads: 5, minTtm: 0, blurb: '+2 win chance on every prime bid. Evaluators like a documented quality system.' },
  { id: 'iso27001', name: 'ISO 27001 information security', cost: 60000, days: 120, minHeads: 10, minTtm: 1e6, blurb: '+4 win chance on cybersecurity bids, +1 on everything else.' },
  { id: 'dcaa', name: 'DCAA-compliant accounting system', cost: 40000, days: 90, minHeads: 8, minTtm: 2e6, needs: 'finance', blurb: '+3 win chance on bids of $10M a year or more, where cost-type contracts need an audited system. Needs a Finance team.' },
  { id: 'cmmc2', name: 'CMMC Level 2', cost: 90000, days: 150, minHeads: 10, minTtm: 2e6, blurb: 'Defense customers increasingly require it: without it, defense bids over $1M lose 6 points from your second year on. With it, +2.' },
  { id: 'cmmi3', name: 'CMMI Maturity Level 3', cost: 120000, days: 180, minHeads: 25, minTtm: 5e6, blurb: '+4 win chance on software, data and IT bids. The mark of a mature delivery shop.' },
];
type Held = Record<string, { status: 'pending' | 'held'; done: number }>;
const held = (): Held => ((G.S as any).creds ||= {});
/** Compliance tooling shortens the road to a credential; a DCAA-ready ERP makes the accounting-system audit cheaper. */
export const credDays = (c: Cred) => Math.round(c.days * (1 - appBoost('cred.speed')));
export const credCost = (c: Cred) => Math.round(c.cost * (c.id === 'dcaa' ? 1 - appBoost('cred.dcaa') : 1));
export const hasCred = (id: string) => held()[id]?.status === 'held';
export const credStatus = (id: string) => held()[id];
export function credBlocker(c: Cred): string {
  const S = G.S;
  if (held()[c.id]) return '';
  if (S.employees.length < c.minHeads) return `Needs ${c.minHeads} employees`;
  if (ttm() < c.minTtm) return `Needs ${moneyShort(c.minTtm)} in yearly revenue`;
  if (c.needs === 'finance' && wsCount('finance') <= 0) return 'Needs someone on the Finance team';
  { const it = itCredBlock(c.id); if (it) return it; }
  if (S.cash < credCost(c)) return `Needs ${moneyShort(credCost(c))} cash`;
  return '';
}
export function startCred(id: string): string {
  const S = G.S, c = CREDS.find(x => x.id === id); if (!c) return 'Unknown certification.';
  const why = credBlocker(c); if (why) return why;
  if (held()[id]) return 'Already under way.';
  const cost = credCost(c), days = credDays(c);
  post(S, { d: S.day, a: 'ga', pl: -cost, cash: -cost, m: `${c.name}: consultants and audit` });
  held()[id] = { status: 'pending', done: S.day + days };
  log(`You started ${c.name}. The audit is set for ${dateLabel(S.day + days, { month: 'short', day: 'numeric', year: 'numeric' })}.`, 'good');
  return '';
}
export function dailyCreds() {
  const S = G.S;
  for (const [id, h] of Object.entries(held())) if (h.status === 'pending' && S.day >= h.done) {
    const c = CREDS.find(x => x.id === id)!; h.status = 'held';
    log(`Audit passed: you now hold ${c.name}.`, 'big'); toast(`Certified: ${c.name}`);
  }
}
// Win-chance effects, as named lines for the breakdown.
export function credEffects(o: Opp): [string, number][] {
  const out: [string, number][] = [];
  if (o.tier === 'vehicle' || o.tier === 'micro') return out;
  const prime = o.tier !== 'sub', def = AGENCIES.find(a => a.id === o.agency)?.defense;
  if (hasCred('iso9001') && prime) out.push(['ISO 9001 certified', 2]);
  if (hasCred('iso27001')) out.push(['ISO 27001 certified', o.domain === 'cyber' ? 4 : 1]);
  if (hasCred('dcaa') && o.value >= 10e6) out.push(['DCAA-compliant accounting system', 3]);
  if (def && o.value >= 1e6) { if (hasCred('cmmc2')) out.push(['CMMC Level 2', 2]); else if (G.S.day > 365) out.push(['No CMMC Level 2 on a defense bid', -6]); }
  if (hasCred('cmmi3') && ['swe', 'data', 'itops'].includes(o.domain)) out.push(['CMMI Maturity Level 3', 4]);
  out.push(...itBidLines(o));
  return out;
}
