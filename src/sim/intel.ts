// Customer intel: every buying office has habits you learn one at a time through research, industry days and meetings.
import { G, log } from './ctx';
import { BUYERS, VEHICLES } from '../config/content';
import type { Opp } from '../core/state';

export type Lean = 'lpta' | 'tradeoff' | 'tech';
export type Peeve = 'turnover' | 'price' | 'late' | 'risk' | 'buzzwords';
export const PEEVES: Record<Peeve, { name: string; text: string }> = {
  turnover: { name: 'staff turnover', text: 'They were burned when an incumbent swapped out its key people. A retention plan in your proposal lands well.' },
  price: { name: 'cost overruns', text: 'Their budget office reviews every dollar. A clear, defensible price build earns trust.' },
  late: { name: 'late deliverables', text: 'They track schedule above all. A realistic transition plan with milestones scores points.' },
  risk: { name: 'unproven approaches', text: 'They want things that worked somewhere else. Lead with past performance and low-risk methods.' },
  buzzwords: { name: 'buzzword proposals', text: 'Evaluators roll their eyes at hype. Plain, specific writing stands out.' },
};
const LEAN_NAME: Record<Lean, string> = { lpta: 'lowest price technically acceptable', tradeoff: 'best-value tradeoffs', tech: 'technical merit over price' };
export interface Profile { lean: Lean; peeve: Peeve; vehicle: string; sb: 'high' | 'mid' | 'low' }
const FACTS = ['lean', 'peeve', 'vehicle', 'sb'] as const;
export const INTEL_FACTS = FACTS.length;

function hash(s: string, seed: number) { let h = seed; for (const c of s) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h; }
const cache: Record<string, Profile> = {};
export function officeProfile(office: string): Profile {
  if (cache[office]) return cache[office];
  const b = BUYERS.find(x => x.id === office), ag = b?.agency || office, h = hash(office, 5381), h2 = hash(office, 977);
  const vs = VEHICLES.filter(v => v.agencies === 'all' || v.agencies.includes(ag));
  const own = vs.filter(v => v.agencies !== 'all');
  const pool = own.length && h2 % 3 ? own : vs;
  const leans: Lean[] = ['lpta', 'tradeoff', 'tradeoff', 'tech'];
  return (cache[office] = {
    lean: ag === 'sled' ? (h % 2 ? 'lpta' : 'tradeoff') : leans[h % leans.length],
    peeve: (Object.keys(PEEVES) as Peeve[])[(h >>> 4) % 5],
    vehicle: pool.length ? pool[(h2 >>> 3) % pool.length].id : 'mas',
    sb: (['high', 'mid', 'mid', 'low'] as const)[(h >>> 9) % 4],
  });
}
const store = (): Record<string, number> => ((G.S as any).officeIntel ||= {});
export const intelKnown = (office: string) => store()[office] || 0;
export const knows = (office: string, fact: typeof FACTS[number]) => intelKnown(office) > FACTS.indexOf(fact);

/** Learn the next habit of an office. Returns the sentence for the log, or '' if nothing new. */
export function learnIntel(office: string): string {
  const n = intelKnown(office); if (n >= FACTS.length) return '';
  store()[office] = n + 1;
  const p = officeProfile(office), f = FACTS[n];
  if (f === 'lean') return ` You learned they usually buy on ${LEAN_NAME[p.lean]}.`;
  if (f === 'peeve') return ` You learned what they hate most: ${PEEVES[p.peeve].name}. ${PEEVES[p.peeve].text}`;
  if (f === 'vehicle') return ` You learned their favorite contract vehicle is ${VEHICLES.find(v => v.id === p.vehicle)?.name}.`;
  return ` You learned they are ${p.sb === 'high' ? 'very friendly to small businesses' : p.sb === 'low' ? 'cool toward small businesses' : 'neutral on small businesses'}.`;
}
/** Every fact about an office, or null where you have not learned it yet. */
export function intelLines(office: string) {
  const p = officeProfile(office), v = VEHICLES.find(x => x.id === p.vehicle);
  return [
    ['Usually buys on', knows(office, 'lean') ? LEAN_NAME[p.lean] : null],
    ['Hates', knows(office, 'peeve') ? PEEVES[p.peeve].name : null],
    ['Favorite vehicle', knows(office, 'vehicle') ? v?.name || '' : null],
    ['Small business', knows(office, 'sb') ? (p.sb === 'high' ? 'very friendly' : p.sb === 'low' ? 'cool' : 'neutral') : null],
  ] as [string, string | null][];
}
/** Win-chance lines from what you know about the office. */
export function intelEffects(o: Opp): [string, number][] {
  const out: [string, number][] = [], S = G.S, p = officeProfile(o.office);
  if (o.tier === 'micro' || o.tier === 'vehicle' || o.tier === 'sub') return out;
  if (knows(o.office, 'peeve') && (o.capture || 0) >= 30) out.push([`Proposal addresses what ${BUYERS.find(b => b.id === o.office)?.short || 'they'} hate: ${PEEVES[p.peeve].name}`, 4]);
  if (knows(o.office, 'vehicle') && S.vehicles[p.vehicle]?.status === 'held' && o.tier !== 'to') out.push([`You hold their favorite vehicle (${VEHICLES.find(v => v.id === p.vehicle)?.name})`, 2]);
  if (p.sb === 'high' && o.setAside !== 'F&O') out.push(['Small-business-friendly office', 2]);
  if (p.sb === 'low' && o.setAside === 'F&O') out.push(['Office favors large, proven firms', -3]);
  return out;
}

/**
 * Monthly: contracting officers and program managers rotate. When the person you knew moves on, part of the
 * relationship goes with them; what you learned about the office's habits stays.
 */
export function monthlyTurnover() {
  const S = G.S;
  for (const b of BUYERS) {
    const r = S.relations[b.id] || 0;
    if (r < 25 || !G.rng.chance(0.03)) continue;
    const kept = Math.round(r * 0.65);
    S.relations[b.id] = kept;
    log(`New contracting officer at ${b.short}: your contact moved to another command. Relationship ${Math.round(r)} → ${kept}; what you know about how the office buys still holds.`, 'bad');
  }
}
