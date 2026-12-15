// The Beltway Ledger: a weekly trade-paper digest about your company, your rivals and your people,
// written from what actually happened in the game this week.
import { G, moneyShort } from './ctx';
import { BUYERS, AGENCIES } from '../config/content';
import { rivals } from './rivals';
import { ttm } from './derived';

const QUIPS: ((w: number) => string)[] = [
  w => w > 5 ? 'Industry watchers say the firm keeps building momentum.' : 'Industry watchers call it one to watch.',
  () => 'Rivals had expected the incumbent to hold on.',
  () => 'The program office praised the team\'s transition plan.',
  w => `It is the company's ${w}${w % 10 === 1 && w !== 11 ? 'st' : w % 10 === 2 && w !== 12 ? 'nd' : w % 10 === 3 && w !== 13 ? 'rd' : 'th'} win.`,
  () => 'Recruiters are already calling around for cleared talent.',
];
export interface Story { head: string; body: string; kind: 'you' | 'market' | 'people' | 'bad' }
const agencyName = (id: string) => AGENCIES.find(a => a.id === id)?.name || id;
const office = (id?: string) => BUYERS.find(b => b.id === id)?.short || '';

export function weeklyNews(): { week: number; lead: Story | null; briefs: Story[] } {
  const S = G.S, from = S.day - 7, co = S.player.company;
  const recent = S.log.filter(l => l.day > from);
  const out: Story[] = [];
  const wins = S.contracts.filter(c => c.startDay > from && c.tier !== 'micro').sort((a, b) => b.annual - a.annual);
  for (const c of wins.slice(0, 2)) out.push({ kind: 'you', head: `${co} lands ${c.title} at ${office(c.office) || agencyName(c.agency)}`,
    body: `The ${c.months}-month award is worth about ${moneyShort(c.annual)} a year${c.prime ? `, as a subcontractor to ${c.prime}` : ''}. ${QUIPS[(c.id.charCodeAt(c.id.length - 1) + c.id.length) % QUIPS.length](S.stats.wins)}` });
  for (const l of recent.filter(l => /terminated .* for default/.test(l.text)).slice(0, 1)) out.push({ kind: 'bad', head: `Contract pulled from ${co}`, body: l.text.replace('That will follow you.', 'Sources say the agency had lost patience with staffing.') });
  for (const l of recent.filter(l => l.text.startsWith('Market news:')).slice(0, 2)) out.push({ kind: 'market', head: 'Consolidation continues in the mid-tier', body: l.text.replace('Market news: ', '') });
  const top = [...rivals()].sort((a, b) => b.str - a.str)[0];
  if (top && S.day % 14 < 7) out.push({ kind: 'market', head: `${top.name} tightens its grip on ${agencyName(top.focus)}`, body: `With roughly ${moneyShort(top.rev)} in revenue and ${top.wins} recent awards, ${top.name} is the firm to beat at ${agencyName(top.focus)}.${top.beatYou ? ` It has beaten ${co} ${top.beatYou} time${top.beatYou === 1 ? '' : 's'}.` : ''}` });
  for (const l of recent.filter(l => /resigned|can't stand each other|asked for a promotion|feuding|became friends|have become friends/.test(l.text)).slice(0, 2))
    out.push({ kind: 'people', head: /resigned/.test(l.text) ? `Departure at ${co}` : /friends/.test(l.text) ? `Team spirit at ${co}` : `Tension inside ${co}`, body: l.text.replace('Open Team to step in.', '').replace('Open Team to answer.', 'Leadership has not said how it will respond.') });
  const t = ttm(), n = S.employees.length;
  if (n >= 10 && S.day % 30 < 7) out.push({ kind: 'you', head: `${co} now ${n} strong`, body: `The firm has grown to ${n} employees and about ${moneyShort(t)} in trailing revenue${S.office === 'hq' ? ', run from its own headquarters building' : ''}.` });
  if (!out.length) out.push({ kind: 'market', head: 'A quiet week inside the Beltway', body: `Contracting officers are working through the forecast. Firms that put in capture work now will see it when the RFPs drop.` });
  const rank = { bad: 0, you: 1, market: 2, people: 3 };
  out.sort((a, b) => rank[a.kind] - rank[b.kind]);
  return { week: Math.floor((S.day - 1) / 7) + 1, lead: out[0], briefs: out.slice(1, 5) };
}
