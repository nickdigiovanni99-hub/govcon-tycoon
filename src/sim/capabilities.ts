// Company capabilities: the company's own skill tree. Points come from wins, finished contracts and revenue
// milestones; each branch unlocks in order. Effects show up by name in the breakdowns they touch.
import { G, log, changed } from './ctx';
import { ttm } from './derived';

export interface Cap { id: string; branch: string; name: string; text: string }
export const CAP_BRANCHES = ['Delivery', 'Growth', 'People', 'Operations'];
export const CAPS: Cap[] = [
  { id: 'qa', branch: 'Delivery', name: 'Quality program', text: 'CPARS score +0.2 on every contract.' },
  { id: 'pmo', branch: 'Delivery', name: 'Program management office', text: 'Customer complaints, escalations and stop-work orders happen 40% less often.' },
  { id: 'excel', branch: 'Delivery', name: 'Delivery excellence', text: 'CPARS score +0.2 more, and option years are more likely.' },
  { id: 'crm', branch: 'Growth', name: 'Pipeline reviews', text: 'Customer meetings and solution workshops build 15% more capture.' },
  { id: 'library', branch: 'Growth', name: 'Proposal library', text: 'Proposals move 10% faster, yours and your team\'s.' },
  { id: 'pricing', branch: 'Growth', name: 'Pricing desk', text: '+2 win chance on every competitive bid.' },
  { id: 'onboard', branch: 'People', name: 'Onboarding program', text: 'Your team can onboard 3 more hires a month.' },
  { id: 'career', branch: 'People', name: 'Career ladders', text: 'Morale +3 for everyone.' },
  { id: 'brand', branch: 'People', name: 'Employer brand', text: '20% more applicants on every requisition.' },
  { id: 'erp', branch: 'Operations', name: 'ERP system', text: 'Per-person overhead 5% lower.' },
  { id: 'treasury', branch: 'Operations', name: 'Treasury function', text: 'Credit limit 15% higher and factoring fees 30% lower.' },
  { id: 'shared', branch: 'Operations', name: 'Shared services', text: 'Per-person overhead another 5% lower.' },
];
const MILESTONES = [1e6, 5e6, 20e6, 50e6, 100e6];
const owned = (): string[] => ((G.S as any).caps ||= []);
export const hasCap = (id: string) => owned().includes(id);
export function capPointsEarned() {
  const S = G.S, t = Math.max(ttm(), (S as any).peakTtm || 0);
  if (t > ((S as any).peakTtm || 0)) (S as any).peakTtm = t;
  return Math.floor(S.stats.wins / 3) + S.pastPerf.filter(p => !p.bad).length + MILESTONES.filter(m => t >= m).length;
}
export const capPoints = () => capPointsEarned() - owned().length;
/** Why you cannot take a capability yet, or ''. */
export function capBlock(c: Cap) {
  if (hasCap(c.id)) return 'Done.';
  const br = CAPS.filter(x => x.branch === c.branch), i = br.indexOf(c);
  if (i > 0 && !hasCap(br[i - 1].id)) return `Needs ${br[i - 1].name} first.`;
  if (capPoints() < 1) return 'No capability points. Win work, finish contracts and grow revenue to earn them.';
  return '';
}
export function buildCap(id: string) {
  const c = CAPS.find(x => x.id === id)!; const why = capBlock(c); if (why) return why;
  owned().push(id); log(`Your company built a new capability: ${c.name}. ${c.text}`, 'good'); changed(); return '';
}
/** How points are earned, for the UI. */
export function capSources() {
  const S = G.S, t = Math.max(ttm(), (S as any).peakTtm || 0);
  return [['Every 3 wins', Math.floor(S.stats.wins / 3)], ['Contracts finished well', S.pastPerf.filter(p => !p.bad).length], ['Revenue milestones ($1M, $5M, $20M, $50M, $100M)', MILESTONES.filter(m => t >= m).length]] as [string, number][];
}
