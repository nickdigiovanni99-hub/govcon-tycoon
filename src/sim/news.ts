// The Beltway Ledger: a weekly trade-paper digest about your company, your rivals and your people,
// written from what actually happened in the game this week.
import { G, moneyShort } from './ctx';
import { BUYERS, AGENCIES } from '../config/content';
import { rivals } from './rivals';
import { ttm } from './derived';
import { pressStories } from './brand';

const QUIPS: ((w: number) => string)[] = [
  w => w > 5 ? 'Industry watchers say the firm keeps building momentum.' : 'Industry watchers call it one to watch.',
  () => 'Rivals had expected the incumbent to hold on.',
  () => 'The program office praised the team\'s transition plan.',
  w => `It is the company's ${w}${w % 10 === 1 && w !== 11 ? 'st' : w % 10 === 2 && w !== 12 ? 'nd' : w % 10 === 3 && w !== 13 ? 'rd' : 'th'} win.`,
  () => 'Recruiters are already calling around for cleared talent.',
];
const FLUFF: [string, string][] = [
  ['Contracting officer discovers the chat app has a "do not disturb" mode', 'Productivity in the acquisition office is up 40%. Vendors report their emails are "being read, possibly."'],
  ['Charity golf scramble raises record sum, loses record number of balls', 'Organizers say the water hazard on 7 now holds more Titleists than the pro shop.'],
  ['Survey: 9 in 10 proposal managers have dreamed about compliance matrices', 'The tenth reported dreaming about page limits, which researchers say is worse.'],
  ['Local firm declares "Focus Hour," accidentally doubles output', 'Competitors are said to be "looking into it" during their 14 weekly syncs.'],
  ['Beltway traffic achieves new personal best: zero miles per hour', 'Commuters on the inner loop have reportedly started a book club.'],
  ['Teaming agreement signed in record 9 minutes', 'Lawyers on both sides are "deeply concerned" and have scheduled a call to discuss.'],
  ['Local firm wins contract, immediately posts 40 job openings', 'Recruiters across Northern Virginia report a sudden spike in LinkedIn messages that begin with "Hope this finds you well."'],
  ['Industry day overflows into the parking garage', 'Attendees watched the slides on their phones while a CO repeated "please submit questions in writing."'],
  ['SAM.gov goes down for maintenance during peak bid season', 'Proposal managers describe the experience as "character building." Several have taken up meditation.'],
  ['Study finds 87% of capability statements use the word "synergy"', 'The remaining 13% use "mission-focused." Researchers are seeking funding for a follow-up.'],
  ['Pentagon cafeteria introduces a $14 salad', 'Program officers say it is the most competitive pricing they have seen all year.'],
  ['Color team review runs six hours over', 'The red team found one comma they could not let go of.'],
  ['Agency declares "Year of Zero Trust" for fifth straight year', 'The CIO said this year it is really happening. Industry nodded politely.'],
  ['GSA renames a schedule again', 'Contractors across the region spent the week updating slide decks and email signatures.'],
  ['Continuing resolution expected to keep continuing', 'Budget analysts say the government will be funded through roughly "a while."'],
  ['Pentagon unveils new acronym to replace old acronym', 'The new term means the same thing but takes up two more characters on a proposal page.'],
  ['Local proposal manager finds font requirement on page 212', 'Colleagues say she has not blinked since. The volume is now compliant.'],
  ['Industry day draws record crowd, record number of tote bags', 'Attendees report the questions were answered with "please see the RFP."'],
  ['Q&A period produces 400 questions, 12 answers', 'Most answers read "The Government will not provide further guidance at this time."'],
  ['Survey: 9 in 10 contractors have said "synergy" in a cap statement', 'The tenth was writing a cap statement at the time of the survey.'],
  ['Beltway traffic named a "key personnel" risk', 'Several program managers cited the Mixing Bowl in their staffing plans.'],
  ['Office coffee at {co} rated "acceptable" by an LPTA panel', 'The panel noted the coffee was technically acceptable and the lowest price.'],
  ['SAM.gov down for maintenance, contractors briefly experience peace', 'Service was restored and the peace ended Tuesday morning.'],
  ['Teaming agreement signed in under a month, sources stunned', 'Lawyers on both sides are reportedly "fine with it," which experts call unprecedented.'],
  ['Cyber training click rate hits new low', 'One employee at {co} admits they clicked the phishing test "just to see."'],
  ['Region\'s supply of TS/SCI engineers unchanged: zero', 'Recruiters say they will keep checking LinkedIn just in case.'],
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
  for (const l of recent.filter(l => /signed an SBA mentor-protege agreement/.test(l.text)).slice(0, 1)) { const m = l.text.match(/with (.+?)\./); out.push({ kind: 'you', head: `${m ? m[1] : 'A big prime'} takes ${co} under its wing`, body: `The two firms signed an SBA mentor-protege agreement. Expect joint-venture bids on set-asides, and a lot of coaching emails.` }); }
  for (const l of recent.filter(l => /won the agency team award/.test(l.text)).slice(0, 1)) out.push({ kind: 'you', head: `${co} staffer wins an agency team award`, body: l.text.replace(/^Your nomination for /i, '').replace(/^you /, '') });
  for (const l of recent.filter(l => /like a pro: root cause found/.test(l.text)).slice(0, 1)) out.push({ kind: 'you', head: `Outage? What outage?`, body: `${co} restored a customer system in two hours flat this week. The COR called it "textbook."` });
  out.push(...pressStories(from)); // press events about you (sim/brand.ts)
  const top = [...rivals()].sort((a, b) => b.str - a.str)[0];
  if (top && S.day % 14 < 7) out.push({ kind: 'market', head: `${top.name} tightens its grip on ${agencyName(top.focus)}`, body: `With roughly ${moneyShort(top.rev)} in revenue and ${top.wins} recent awards, ${top.name} is the firm to beat at ${agencyName(top.focus)}.${top.beatYou ? ` It has beaten ${co} ${top.beatYou} time${top.beatYou === 1 ? '' : 's'}.` : ''}` });
  for (const l of recent.filter(l => /resigned|can't stand each other|asked for a promotion|feuding|became friends|have become friends/.test(l.text)).slice(0, 2))
    out.push({ kind: 'people', head: /resigned/.test(l.text) ? `Departure at ${co}` : /friends/.test(l.text) ? `Team spirit at ${co}` : `Tension inside ${co}`, body: l.text.replace('Open Team to step in.', '').replace('Open Team to answer.', 'Leadership has not said how it will respond.') });
  const t = ttm(), n = S.employees.length;
  if (n >= 10 && S.day % 30 < 7) out.push({ kind: 'you', head: `${co} now ${n} strong`, body: `The firm has grown to ${n} employees and about ${moneyShort(t)} in trailing revenue${S.office === 'hq' ? ', run from its own headquarters building' : ''}.` });
  // every paper needs a lighter item at the bottom
  const wk = Math.floor((S.day - 1) / 7);
  const F = FLUFF[(wk * 7 + 3) % FLUFF.length];
  out.push({ kind: 'people', head: F[0], body: F[1].replace('{co}', co) });
  if (!out.length) out.push({ kind: 'market', head: 'A quiet week inside the Beltway', body: `Contracting officers are working through the forecast. Firms that put in capture work now will see it when the RFPs drop.` });
  const rank = { bad: 0, you: 1, market: 2, people: 3 };
  out.sort((a, b) => rank[a.kind] - rank[b.kind]);
  return { week: Math.floor((S.day - 1) / 7) + 1, lead: out[0], briefs: out.slice(1, 5) };
}
