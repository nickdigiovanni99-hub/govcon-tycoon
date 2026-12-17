// Getting started: a short chain of goals for a new company, each with a small reward.
import { G, log, toast, money } from './ctx';
import { post } from '../core/ledger';
import { rel } from './opps';
import { BUYERS } from '../config/content';

export interface Goal { id: string; name: string; how: string; done: () => boolean; reward: { cash?: number; rep?: number; contacts?: number } }
export const GOALS: Goal[] = [
  { id: 'sam', name: 'Register in SAM', how: 'From the Dashboard or your Founder screen. Nothing federal happens without it.', done: () => G.S.registered, reward: { rep: 2 } },
  { id: 'office', name: 'Get to know a buying office', how: 'Customers, then research an office until your relationship reaches 15.', done: () => BUYERS.some(b => rel(b.id) >= 15), reward: { contacts: 3 } },
  { id: 'track', name: 'Track a pursuit before its RFP', how: 'In the Pipeline, track a forecast or sources-sought lead.', done: () => G.S.opps.some(o => o.tracked && o.stage !== 'rfp') || G.S.stats.bids > 0, reward: { rep: 2 } },
  { id: 'bid', name: 'Submit your first proposal', how: 'Start a proposal on an RFP, write it to 100% and submit before the due date.', done: () => G.S.stats.bids > 0, reward: { cash: 2500 } },
  { id: 'win', name: 'Win your first contract', how: 'Micro-purchases and subcontracts are the easiest first wins.', done: () => G.S.stats.wins > 0, reward: { cash: 5000, rep: 3 } },
  { id: 'hire', name: 'Hire your first employee', how: 'Open a requisition in Hiring once you have work to staff.', done: () => G.S.stats.hires > 0 || G.S.employees.length > 0, reward: { rep: 2 } },
  { id: 'gym', name: 'Work out three days in a row', how: 'Drive to the gym. A streak raises your max energy faster.', done: () => (G.S.streak || 0) >= 3, reward: { contacts: 2 } },
];
const doneSet = (): string[] => ((G.S as any).goalsDone ||= []);
export const goalsLeft = () => GOALS.filter(g => !doneSet().includes(g.id));
export const goalsDone = () => doneSet().length;
export function checkGoals() {
  const S = G.S; if (!S || S.day > 400 || (S as any).story) return; // a new game's story beats carry these goals and their rewards
  for (const g of goalsLeft()) if (g.done()) {
    doneSet().push(g.id);
    const r = g.reward, bits: string[] = [];
    if (r.cash) { post(S, { d: S.day, a: 'equity', pl: 0, cash: r.cash, m: `Small business grant: ${g.name}` }); bits.push(money(r.cash) + ' grant'); }
    if (r.rep) { S.rep = Math.min(100, S.rep + r.rep); bits.push(`+${r.rep} reputation`); }
    if (r.contacts) { S.contacts += r.contacts; bits.push(`+${r.contacts} contacts`); }
    log(`Goal complete: ${g.name}. ${bits.join(', ')}.`, 'big'); toast(`Goal complete: ${g.name}`);
  }
}
