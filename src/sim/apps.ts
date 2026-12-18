// Software: the tools you download or subscribe to in Depot, and the CRM tiers behind Beacon.
// Software multiplies people, it never replaces them. Every product names the team that uses it; its effect
// scales with how many of those people you have (adoption) and is zero when nobody on staff can use it.
// Subscriptions bill on the first of the month under the 'software' ledger account.
//
// appBoost(key) is the one number other systems read: a fraction (0.08 = 8% better), already scaled by
// adoption and capped per key. It is 0 when the tool is not owned or nobody uses it.
//
// Boost keys
//   wired in this file's callers (do not wire again):
//     bd.find       leads the BD team finds (team stat c.find)
//     bd.capture    daily capture progress on tracked pursuits (capture.ts)
//     bd.rel        customer relationship work (team stat c.rel)
//     bd.intel      competitive intelligence and price to win (team stats c.ci, c.ptw)
//     bd.team       teaming and subcontract admin (team stats c.team, k.subk)
//     mkt.brand     company brand (team stat m.brand)
//     rec.volume    applicants per requisition (team stat r.vol)
//     rec.speed     hires a month recruiting can onboard (team stat r.onboard)
//     rec.quality   applicant quality and offer acceptance (team stats r.qual, r.accept)
//     hr.onboard    hires a month HR can onboard (team stat h.onboard)
//     hr.quit       fewer resignations (people.ts)
//     ga.cost       lower monthly audit, legal and accounting costs (finance.ts)
//     rec.fee       lower placement and staffing-agency fees (people.ts)
//     hr.morale     morale from the HR team (team stat h.morale)
//     hr.chores     HR paperwork and benefits: one HR person covers more employees (backoffice.ts)
//     fin.chores    payroll and books: one finance person covers more employees (backoffice.ts)
//     ops.chores    office admin: one office person covers more employees (backoffice.ts; team stat a.chores)
//     ops.ea        your own chores cost less energy (backoffice.ts; team stat a.ea)
//     fin.indirect  lower per-person overhead (derived.ts overheadSavings)
//     fin.billing   agencies pay sooner (team stat f.billing)
//     fin.dcaa      DCAA readiness (team stat f.dcaa)
//     con.comply    contract compliance and cure-notice defense (team stats k.comply, k.cure)
//     con.mods      contract modifications (team stat k.mods)
//     con.margin    pricing margin (team stat k.margin)
//     sec.clear     cleared hiring (team stat s.clear)
//     del.cpars     CPARS points on contracts that have a project or program manager (finance.ts)
//     del.staff     program managers filling seats (team stat d.staff)
//     del.remote    output of remote staff (derived.ts)
//     cred.speed    company credentials finish sooner (credentials.ts)
//     cred.dcaa     the DCAA-compliant accounting credential costs less (credentials.ts)
//     train.speed   cross-training finishes sooner (people.ts)
//     train.cost    your own courses cost less (actions.ts)
//     travel.cost   airfare costs less (travel.ts)
//   NOT wired (owned by the proposal and documents agents; wire after merge):
//     prop.speed    proposal writing progress per day
//     prop.write    a small extra writing speed from the AI assistant (keep it capped at 5%)
//     prop.comply   proposal compliance (crew stat p.comply)
//     prop.present  presentation and graphics (crew stat p.present)
//     prop.price    cost volume and price to win (crew stat p.price)
//     docs.filing   document filing and retrieval in Bindery / docs.ts
//     meet.sched    meeting scheduling in Calendar
import { G, log, toast, money, changed } from './ctx';
import { post } from '../core/ledger';
import { BALANCE as B } from '../config/balance';
import { areasOf, personOutput, staffVersion, overheadSavings, bureaucracy, coverage, hrMoraleLine } from './derived';
import { careerTierIdx, CAREER_TIERS } from './career';
import { roleOf, teamStat } from './roles';
import { genOpp, buyer, field } from './opps';
import { hiringBandwidth, reqRate } from './people';
import type { Person, Contract } from '../core/state';

export type AppCat = 'growth' | 'proposals' | 'people' | 'finance' | 'contracts' | 'delivery' | 'ops' | 'insight';
export const APP_CATS: [AppCat, string][] = [['growth', 'Growth and capture'], ['proposals', 'Proposals'], ['people', 'People and hiring'], ['finance', 'Finance'], ['contracts', 'Compliance'], ['delivery', 'Delivery'], ['ops', 'Office and travel'], ['insight', 'Insight']];
/** Who uses a tool: a workstream, a kind of role, everyone, or you. */
export type AppGroup = 'bd' | 'prop' | 'recruit' | 'hr' | 'finance' | 'contracts' | 'ops' | 'sec' | 'pm' | 'design' | 'pricing' | 'all' | 'you';
export const GROUP_NAME: Record<AppGroup, string> = { bd: 'Capture and BD', prop: 'Proposal', recruit: 'Recruiting', hr: 'HR', finance: 'Finance', contracts: 'Contracts', ops: 'Office and admin', sec: 'Facility security', pm: 'Project and program managers', design: 'Graphics and design', pricing: 'Pricing', all: 'Everyone', you: 'You' };
export interface AppDef {
  id: string; name: string; maker: string; cat: AppCat;
  /** One or two plain sentences: what it does in the game. */
  does: string;
  /** One-time price, flat monthly fee and monthly fee per seat. */
  price?: number; monthly?: number; perSeat?: number;
  users: AppGroup;
  /** Who is licensed, when that is wider than the team that runs it (a timekeeping tool: finance runs it, everyone has a seat). */
  seats?: AppGroup;
  /** The founder counts as half a user (and one seat). */
  you?: boolean;
  /** Team output (people times level) at which the tool is fully adopted. Default 1.2, about one solid mid-level person. */
  full?: number;
  need?: { tier?: number; heads?: number; staff?: boolean };
  fx: Record<string, number>;
  /** Products in a family replace each other: only the highest rank you own counts. */
  family?: string; rank?: number;
  /** Visible features, for Beacon tiers and the store page. */
  feats?: string[];
  glyph: string; c: [string, string];
}

// glyphs: 24x24 stroke paths, same style as the OS app icons
const I = {
  radar: 'M12 3a9 9 0 110 18 9 9 0 010-18zM12 7.5a4.5 4.5 0 110 9 4.5 4.5 0 010-9zM12 12l6-6',
  scope: 'M10.5 4a6.5 6.5 0 104.6 11.1L20 20M8 10.5h5M10.5 8v5',
  tag: 'M3 12V4h8l10 10-8 8zM7.5 8.5h.01',
  flag: 'M5 21V4h11l-2 4 2 4H5',
  draft: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h6M9 17h4',
  check: 'M4 5h16v14H4zM8 12l3 3 5-6',
  brush: 'M4 20c3 0 4-1.5 4-3.5S9.5 13 11 13s3 1.2 3 3M14 13l6-9M11 13l6-9',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18.5 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z',
  pen: 'M4 20l4-1 11-11-3-3L5 16zM14 6l3 3M4 20h16',
  funnel: 'M3 5h18l-7 8v6l-4 2v-8z',
  people: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0M17 11.5a3 3 0 100-6M21.5 20a5.5 5.5 0 00-4-5.3',
  coin: 'M12 3a9 9 0 110 18 9 9 0 010-18zM12 7v10M14.5 9.3c-.6-.8-1.5-1.3-2.5-1.3-1.5 0-2.6.9-2.6 2s1 1.8 2.6 2 2.6.9 2.6 2-1.1 2-2.6 2c-1.1 0-2-.5-2.6-1.3',
  cap: 'M2 9l10-5 10 5-10 5zM6 11.5V16c1.5 1.5 3.5 2.3 6 2.3s4.5-.8 6-2.3v-4.5M22 9v6',
  pulse: 'M3 12h4l2.5-7 4 14 2.5-7h5',
  book: 'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 21V5M8 7h7M8 11h7',
  clock: 'M12 3a9 9 0 110 18 9 9 0 010-18zM12 7v5l3.5 2',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  bars: 'M4 20V10m6 10V4m6 16v-7m4 7H2',
  clause: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3M3 7h3M3 12h3M3 17h3',
  shield: 'M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-5',
  gantt: 'M4 5h9M8 10h10M6 15h7M11 20h9M4 3v18',
  chat: 'M4 5h16v11H9l-5 4z M8 9h8M8 12.5h5',
  wrench: 'M14.5 6a4 4 0 005 5L10 20.5a2.5 2.5 0 01-3.5-3.5L16 7.5zM7.5 18.5h.01',
  slot: 'M4 6h16v14H4zM4 10h16M8 3.5v4M16 3.5v4M9 15l2 2 4-4',
  plane: 'M3 13l18-8-6 16-3-6.5zM12 14.5l4-5',
  shelf: 'M4 4h4v16H4zM10 4h4v16h-4zM16.5 5.5l3.5-1 3 14-3.5 1z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  door: 'M6 21V4a1 1 0 011-1h10a1 1 0 011 1v17M3 21h18M14 12.5h.01',
  badge: 'M7 3h10v6l-5 3-5-3zM12 12v9M8 17l4 4 4-4',
  globe: 'M12 3a9 9 0 110 18 9 9 0 010-18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z',
  link: 'M9 15l6-6M10.5 6.5l1.5-1.5a4.2 4.2 0 016 6l-1.5 1.5M13.5 17.5L12 19a4.2 4.2 0 01-6-6l1.5-1.5',
  beacon: 'M12 3a9 9 0 110 18 9 9 0 010-18zM12 7.5a4.5 4.5 0 110 9 4.5 4.5 0 010-9zM12 11.2a.8.8 0 110 1.6.8.8 0 010-1.6zM12 3v3M21 12h-3',
};

const T = { vendor: 1, first: 2, shop: 3, rising: 4, contender: 5, emerging: 6, established: 7 };
export const BEACON_FEATS: string[][] = [
  ['Pipeline, accounts, partners and competitors'],
  ['Weighted pipeline forecast by quarter', 'Stage aging alerts'],
  ['Win probability on every pursuit', 'Contact history for every buying office'],
  ['An account plan for every buying office'],
];
export const APPS: AppDef[] = [
  // ---- growth and capture ----
  { id: 'beacon1', name: 'Beacon Team', maker: 'Beacon', cat: 'growth', family: 'crm', rank: 1, users: 'bd', you: true, perSeat: 45, need: { tier: T.first },
    does: 'The first paid tier of your CRM, with a weighted forecast and stage aging alerts. Your BD and capture staff log their work in one place: capture progress on tracked pursuits and customer relationship work both go 4% faster.', fx: { 'bd.capture': 0.04, 'bd.rel': 0.04 }, feats: BEACON_FEATS[1], glyph: I.beacon, c: ['#e7b54a', '#b07d18'] },
  { id: 'beacon2', name: 'Beacon Pro', maker: 'Beacon', cat: 'growth', family: 'crm', rank: 2, users: 'bd', you: true, perSeat: 110, need: { tier: T.rising, staff: true },
    does: 'Scores every pursuit with a win probability and keeps a contact history for every buying office. Capture and relationship work go 8% faster and the team finds 5% more leads.', fx: { 'bd.capture': 0.08, 'bd.rel': 0.08, 'bd.find': 0.05 }, feats: [...BEACON_FEATS[1], ...BEACON_FEATS[2]], glyph: I.beacon, c: ['#f0a23a', '#b86a10'] },
  { id: 'beacon3', name: 'Beacon Enterprise', maker: 'Beacon', cat: 'growth', family: 'crm', rank: 3, users: 'bd', you: true, monthly: 1500, perSeat: 190, need: { tier: T.contender, heads: 40, staff: true }, full: 2.5,
    does: 'Adds an account plan for every buying office: the contact, what you know, what is coming and the next step. Capture and relationship work go 12% faster and the team finds 8% more leads. Built for a growth team of three or more.', fx: { 'bd.capture': 0.12, 'bd.rel': 0.12, 'bd.find': 0.08 }, feats: [...BEACON_FEATS[1], ...BEACON_FEATS[2], ...BEACON_FEATS[3]], glyph: I.beacon, c: ['#e8853a', '#a4480f'] },
  { id: 'intel1', name: 'GovScope Basic', maker: 'Scopeline Data', cat: 'growth', family: 'intel', rank: 1, users: 'bd', you: true, monthly: 400, need: { tier: T.vendor },
    does: 'A pipeline database of agency forecasts. It surfaces about one extra forecast lead a month and, every week or so, names the incumbent on one pursuit you track. Your BD team finds 8% more leads with it.', fx: { 'bd.find': 0.08 }, glyph: I.scope, c: ['#3d86f0', '#1d55b8'] },
  { id: 'intel2', name: 'GovScope Pro', maker: 'Scopeline Data', cat: 'growth', family: 'intel', rank: 2, users: 'bd', you: true, monthly: 1800, perSeat: 60, need: { tier: T.rising }, full: 2,
    does: 'Full award history and recompete dates. About three extra forecast leads a month, the incumbent named on every pursuit you track within days, and award lookups on AwardLedger take no time. BD finds 15% more leads and competitive intelligence is 15% stronger.', fx: { 'bd.find': 0.15, 'bd.intel': 0.15 }, glyph: I.scope, c: ['#2f6fe0', '#123f96'] },
  { id: 'ptw', name: 'PriceLens', maker: 'Marginal Labs', cat: 'growth', users: 'pricing', monthly: 900, need: { tier: T.shop, staff: true },
    does: 'Rate benchmarks for price-to-win work. Your pricing staff are 12% stronger at price to win, protect 8% more margin on awards, and the cost volume crew gets a 10% lift.', fx: { 'bd.intel': 0.12, 'con.margin': 0.08, 'prop.price': 0.10 }, glyph: I.tag, c: ['#28b38a', '#0f7a5a'] },
  { id: 'events', name: 'Badgework', maker: 'Badgework', cat: 'growth', users: 'bd', monthly: 350, perSeat: 25, need: { tier: T.first, staff: true },
    does: 'Campaigns, event lists and follow-ups for marketing. Raises the brand your marketing staff build by 12%, which brings more applicants.', fx: { 'mkt.brand': 0.12 }, glyph: I.flag, c: ['#ec6a8f', '#b8365e'] },
  { id: 'teamroom', name: 'TeamRoom', maker: 'Alloy Partners', cat: 'growth', users: 'bd', monthly: 450, need: { tier: T.rising, staff: true },
    does: 'A shared portal for teaming agreements and data calls. Teaming managers and subcontract administrators get 12% more done with primes.', fx: { 'bd.team': 0.12 }, glyph: I.link, c: ['#c9a23a', '#8f6a12'] },
  { id: 'sitecraft', name: 'Sitecraft', maker: 'Sitecraft', cat: 'growth', users: 'bd', you: true, price: 2500, need: { tier: T.vendor },
    does: 'A proper company website, bought once. A small lift to your brand (5%) once someone in marketing or BD keeps it current.', fx: { 'mkt.brand': 0.05 }, glyph: I.globe, c: ['#43a9e8', '#1d6fb0'] },
  // ---- proposals (effects are read by the proposal systems) ----
  { id: 'draftdeck', name: 'DraftDeck', maker: 'Northpage', cat: 'proposals', users: 'prop', perSeat: 120, need: { tier: T.shop, staff: true },
    does: 'Proposal automation with a reuse library of past sections. Your proposal crew writes 8% faster and files finished volumes without being asked.', fx: { 'prop.speed': 0.08, 'docs.filing': 0.15 }, glyph: I.draft, c: ['#6475ef', '#3a46b8'] },
  { id: 'shall', name: 'Shall Tracker', maker: 'Northpage', cat: 'proposals', users: 'prop', monthly: 600, need: { tier: T.shop, staff: true },
    does: 'Builds the compliance matrix from the RFP and tracks every "shall". The crew\'s compliance work is 12% stronger, so fewer bids are thrown out.', fx: { 'prop.comply': 0.12 }, glyph: I.check, c: ['#5a86c9', '#2f5a99'] },
  { id: 'inkwell', name: 'Inkwell Studio', maker: 'Inkwell', cat: 'proposals', users: 'design', perSeat: 70, need: { tier: T.first, staff: true }, full: 0.8,
    does: 'A graphics suite for desktop publishers and designers. Presentation work is 12% stronger and marketing design adds a little brand (4%).', fx: { 'prop.present': 0.12, 'mkt.brand': 0.04 }, glyph: I.brush, c: ['#f08a5b', '#c4532b'] },
  { id: 'ghost', name: 'Ghostwriter', maker: 'Plainword AI', cat: 'proposals', users: 'prop', perSeat: 40, need: { tier: T.first, staff: true },
    does: 'An AI writing assistant for first drafts. A small boost to page-writing speed, 5% at most, and only for the writers you have. It does not write a proposal by itself.', fx: { 'prop.write': 0.05 }, glyph: I.spark, c: ['#9a5bd6', '#6a32a5'] },
  { id: 'signseal', name: 'SignSeal', maker: 'SignSeal', cat: 'contracts', users: 'contracts', you: true, monthly: 90, need: { tier: T.vendor },
    does: 'E-signature for mods, NDAs and teaming agreements. Your contracts staff close modifications 8% better, legal and audit costs drop 2%, and paperwork files itself.', fx: { 'con.mods': 0.08, 'ga.cost': 0.02, 'docs.filing': 0.05 }, glyph: I.pen, c: ['#3c6fb4', '#234a85'] },
  // ---- people and hiring ----
  { id: 'ats', name: 'TalentTrack', maker: 'Harborline HR', cat: 'people', users: 'recruit', perSeat: 85, need: { tier: T.first, staff: true },
    does: 'An applicant tracking system. Each recruiter brings in 12% more applicants and can run 10% more hires a month, and placement and staffing-agency fees cost 12% less because your recruiters negotiate from their own numbers.', fx: { 'rec.volume': 0.12, 'rec.speed': 0.10, 'rec.fee': 0.12 }, glyph: I.funnel, c: ['#2fbf7f', '#11855a'] },
  { id: 'hris', name: 'PeopleBase', maker: 'Harborline HR', cat: 'people', users: 'hr', seats: 'all', perSeat: 4, need: { heads: 10 },
    does: 'An HR system of record, run by your HR team with a seat for everyone. One HR person covers 25% more employees on paperwork and benefits, onboards 10% more hires a month, and people are 8% less likely to resign. Its panel lists who is most likely to quit before they tell you.', fx: { 'hr.chores': 0.25, 'hr.onboard': 0.10, 'hr.quit': 0.08 }, glyph: I.people, c: ['#ec6a8f', '#b8365e'] },
  { id: 'payrun', name: 'PayRun Connect', maker: 'Tillman', cat: 'people', users: 'finance', seats: 'all', perSeat: 2, need: { heads: 3 },
    does: 'Links timesheets to payroll. One finance person covers 30% more employees on payroll, so the chore stays off your desk longer, and per-person overhead drops 1%.', fx: { 'fin.chores': 0.30, 'fin.indirect': 0.01 }, glyph: I.coin, c: ['#1aa19a', '#0b6762'] },
  { id: 'skillshelf', name: 'SkillShelf', maker: 'Brightpath', cat: 'people', users: 'hr', seats: 'all', you: true, perSeat: 5, need: { heads: 5 },
    does: 'An e-learning library with a seat for everyone. Cross-training finishes 20% sooner, your own courses cost 25% less, HR gets 5% more morale out of its programs and people are 3% less likely to resign.', fx: { 'train.speed': 0.20, 'train.cost': 0.25, 'hr.morale': 0.05, 'hr.quit': 0.03 }, glyph: I.cap, c: ['#d4a93a', '#9a7414'] },
  { id: 'pulse', name: 'PulseCheck', maker: 'Harborline HR', cat: 'people', users: 'hr', seats: 'all', perSeat: 1.5, need: { heads: 15 },
    does: 'Monthly engagement surveys your HR team acts on. HR lifts morale 6% more and people are 5% less likely to resign. Without an HR team it is a survey nobody reads.', fx: { 'hr.morale': 0.06, 'hr.quit': 0.05 }, glyph: I.pulse, c: ['#e5484d', '#a82428'] },
  { id: 'firstday', name: 'FirstDay', maker: 'Harborline HR', cat: 'people', users: 'hr', monthly: 300, need: { tier: T.shop, staff: true },
    does: 'An onboarding portal: forms, badges and first-week schedules. HR onboards 12% more hires a month.', fx: { 'hr.onboard': 0.12 }, glyph: I.door, c: ['#8b6ae6', '#5a3fb0'] },
  { id: 'vetline', name: 'VetLine', maker: 'Clearpath', cat: 'people', users: 'sec', monthly: 400, need: { tier: T.rising, staff: true }, full: 0.8,
    does: 'Tracks clearance transfers and investigations. Your security staff move cleared hires through 15% faster.', fx: { 'sec.clear': 0.15 }, glyph: I.badge, c: ['#5d6b7e', '#3a4657'] },
  // ---- finance ----
  { id: 'books1', name: 'LedgerLite', maker: 'Tillman', cat: 'finance', family: 'books', rank: 1, users: 'finance', you: true, monthly: 60,
    does: 'Starter bookkeeping. One finance person covers 15% more employees on the books and payroll, per-person overhead drops 1%, and your own chores cost 5% less energy.', fx: { 'fin.chores': 0.15, 'fin.indirect': 0.01, 'ops.ea': 0.05 }, glyph: I.book, c: ['#1aa19a', '#0b6762'] },
  { id: 'books2', name: 'LedgerPro Gov', maker: 'Tillman', cat: 'finance', family: 'books', rank: 2, users: 'finance', monthly: 700, perSeat: 30, need: { tier: T.shop, staff: true },
    does: 'Project accounting built for government contracts. The month closes faster: per-person overhead drops 5%, audit and accounting costs drop 6%, invoices go out 10% sooner, and one finance person covers 25% more employees.', fx: { 'fin.indirect': 0.05, 'ga.cost': 0.06, 'fin.billing': 0.10, 'fin.chores': 0.25 }, glyph: I.book, c: ['#17908a', '#085550'] },
  { id: 'books3', name: 'Tallyworks ERP', maker: 'Tillman', cat: 'finance', family: 'books', rank: 3, users: 'finance', price: 6000, monthly: 2500, perSeat: 45, need: { tier: T.contender, heads: 40, staff: true }, full: 2.5,
    does: 'A DCAA-ready ERP. Per-person overhead drops 9%, audit and accounting costs drop 12%, invoices go out 15% sooner, DCAA readiness is 20% stronger, one finance person covers 35% more employees, and the DCAA-compliant accounting credential costs 30% less.', fx: { 'fin.indirect': 0.09, 'ga.cost': 0.12, 'fin.billing': 0.15, 'fin.dcaa': 0.20, 'fin.chores': 0.35, 'cred.dcaa': 0.30 }, glyph: I.book, c: ['#127d78', '#064440'] },
  { id: 'punch', name: 'Punchcard', maker: 'Tillman', cat: 'finance', users: 'finance', seats: 'all', perSeat: 3, need: { heads: 5 },
    does: 'Daily timekeeping with supervisor approval, run by finance with a seat for everyone. Per-person overhead drops 3%, invoices go out 8% sooner and the books are 8% closer to DCAA-ready.', fx: { 'fin.indirect': 0.03, 'fin.billing': 0.08, 'fin.dcaa': 0.08 }, glyph: I.clock, c: ['#4b9a6e', '#2b6b48'] },
  { id: 'receiptly', name: 'Receiptly', maker: 'Receiptly', cat: 'finance', users: 'finance', seats: 'all', perSeat: 2, need: { heads: 8 },
    does: 'Expense reports from a phone photo. Per-person overhead drops 2% once finance runs it, and office staff handle 5% more admin.', fx: { 'fin.indirect': 0.02, 'ops.chores': 0.05 }, glyph: I.receipt, c: ['#c58b2a', '#8f5f12'] },
  // ---- contracts and compliance ----
  { id: 'clause', name: 'ClauseKeeper', maker: 'Clearpath', cat: 'contracts', users: 'contracts', monthly: 500, perSeat: 40, need: { tier: T.rising, staff: true },
    does: 'A contract management system: deliverables, clauses and option dates. Contracts staff are 12% stronger on compliance and cure-notice defense, 8% better on modifications, and legal and audit costs drop 6%.', fx: { 'con.comply': 0.12, 'con.mods': 0.08, 'ga.cost': 0.06 }, glyph: I.clause, c: ['#3c6fb4', '#234a85'] },
  { id: 'bulwark', name: 'Bulwark GRC', maker: 'Bulwark', cat: 'contracts', users: 'sec', monthly: 1200, need: { tier: T.rising, heads: 10, staff: true }, full: 0.8,
    does: 'Security and compliance tooling: control tracking, evidence, audit prep. Company credentials such as CMMC Level 2 and ISO 27001 finish 20% sooner, cleared hiring moves 8% faster and audit costs drop 3%. Needs a security officer to run it.', fx: { 'cred.speed': 0.20, 'sec.clear': 0.08, 'ga.cost': 0.03 }, glyph: I.shield, c: ['#41566f', '#24344a'] },
  // ---- delivery ----
  { id: 'milestone', name: 'Milestone', maker: 'Gridwork', cat: 'delivery', users: 'pm', perSeat: 28, need: { tier: T.shop, staff: true },
    does: 'A project management suite. Every contract with a project or program manager on it gets up to 0.12 more CPARS points, and program managers fill open seats 10% better.', fx: { 'del.cpars': 0.12, 'del.staff': 0.10 }, glyph: I.gantt, c: ['#3c6fb4', '#1f4a8a'] },
  { id: 'huddle', name: 'Huddle Rooms', maker: 'Gridwork', cat: 'delivery', users: 'all', perSeat: 4, need: { heads: 4 },
    does: 'Video rooms and shared boards. Remote staff get 4% more done, on overhead teams and on contracts.', fx: { 'del.remote': 0.04 }, glyph: I.chat, c: ['#2fbf7f', '#11855a'] },
  // ---- office and travel ----
  { id: 'fixit', name: 'FixIt Desk', maker: 'Gridwork', cat: 'ops', users: 'ops', seats: 'all', perSeat: 3, need: { heads: 15 },
    does: 'An IT help desk queue run by your office staff. One office person covers 20% more employees on office admin, and per-person overhead drops 2% from fewer lost hours.', fx: { 'ops.chores': 0.20, 'fin.indirect': 0.02 }, glyph: I.wrench, c: ['#7a8798', '#4b5768'] },
  { id: 'slotwise', name: 'Slotwise', maker: 'Slotwise', cat: 'ops', users: 'you', you: true, monthly: 25,
    does: 'A scheduling assistant for your own calendar. Chores you do yourself cost 6% less energy. It is the one tool here that works with no staff, and it is small on purpose.', fx: { 'ops.ea': 0.06, 'meet.sched': 0.10 }, glyph: I.slot, c: ['#e5484d', '#a82428'] },
  { id: 'wayfare', name: 'Wayfare Corporate', maker: 'Wayfare', cat: 'ops', users: 'you', you: true, monthly: 150, need: { tier: T.first },
    does: 'Corporate travel booking with negotiated fares. Airfare costs 15% less.', fx: { 'travel.cost': 0.15 }, glyph: I.plane, c: ['#43a9e8', '#1d6fb0'] },
  { id: 'shelfmark', name: 'Shelfmark', maker: 'Northpage', cat: 'ops', users: 'all', perSeat: 3, need: { heads: 8 },
    does: 'A searchable knowledge base. Documents file themselves, HR onboards 5% more hires a month and proposal writers find old material 3% faster.', fx: { 'docs.filing': 0.20, 'hr.onboard': 0.05, 'prop.speed': 0.03 }, glyph: I.shelf, c: ['#8b6ae6', '#5a3fb0'] },
  { id: 'rolopro', name: 'Rolodeck Premium', maker: 'Rolodeck', cat: 'growth', users: 'you', you: true, monthly: 60, need: { tier: T.vendor },
    does: 'The paid tier of the professional network. Send 30 connection requests and 12 messages a day instead of 10 and 4, see who viewed your profile, and people are a little more likely to accept and answer.', fx: {}, glyph: I.link, c: ['#1f4fa3', '#12306b'] },
  // ---- insight ----
  { id: 'clearview', name: 'Clearview BI', maker: 'Scopeline Data', cat: 'insight', users: 'finance', you: true, monthly: 800, need: { tier: T.rising },
    does: 'Business intelligence dashboards. Unlocks the Insights charts in Depot: revenue per head, software spend against revenue, win rate by agency and backlog. Per-person overhead drops 2% once finance uses it.', fx: { 'fin.indirect': 0.02 }, glyph: I.bars, c: ['#2b4f8a', '#13284a'] },
];
export const APP_BY_ID: Record<string, AppDef> = Object.fromEntries(APPS.map(a => [a.id, a]));
/** Keys nothing reads yet. Remove a key here once it is wired, so the store stops marking it and bots start buying for it. */
export const UNWIRED = new Set<string>([]);
/** The most any one key can add, however many tools you stack. */
export const BOOST_CAP: Record<string, number> = { 'prop.write': 0.05, 'prop.speed': 0.10, 'prop.comply': 0.12, 'prop.present': 0.12, 'prop.price': 0.10, 'bd.capture': 0.12, 'bd.rel': 0.12, 'bd.find': 0.15, 'bd.intel': 0.15,
  'fin.chores': 0.5, 'hr.chores': 0.3, 'ops.chores': 0.25, 'ops.ea': 0.10, 'fin.indirect': 0.15, 'ga.cost': 0.20, 'rec.fee': 0.15, 'hr.quit': 0.15, 'fin.billing': 0.22, 'fin.dcaa': 0.25, 'hr.morale': 0.10, 'hr.onboard': 0.12, 'del.cpars': 0.12, 'del.remote': 0.04, 'cred.speed': 0.20, 'travel.cost': 0.15, 'docs.filing': 0.3 };
export const BOOST_TEXT: Record<string, string> = {
  'bd.find': 'leads your BD team finds', 'bd.capture': 'capture progress on tracked pursuits', 'bd.rel': 'customer relationship work', 'bd.intel': 'competitive intelligence and price to win', 'bd.team': 'teaming and subcontract work',
  'mkt.brand': 'company brand', 'rec.volume': 'applicants per requisition', 'rec.speed': 'recruiting throughput', 'rec.quality': 'applicant quality', 'hr.onboard': 'HR onboarding throughput', 'hr.quit': 'resignations (fewer)', 'ga.cost': 'audit, legal and accounting costs (less)', 'rec.fee': 'placement and agency fees (less)', 'hr.morale': 'morale from HR',
  'hr.chores': 'employees one HR person covers', 'fin.chores': 'employees one finance person covers', 'ops.chores': 'employees one office person covers', 'ops.ea': 'energy your own chores cost (less)', 'fin.indirect': 'per-person overhead (less)',
  'fin.billing': 'billing speed', 'fin.dcaa': 'DCAA readiness', 'con.comply': 'contract compliance', 'con.mods': 'contract modifications', 'con.margin': 'pricing margin', 'sec.clear': 'cleared hiring', 'del.cpars': 'CPARS points on managed contracts',
  'del.staff': 'program managers filling seats', 'del.remote': 'remote staff output', 'cred.speed': 'time to earn credentials (less)', 'cred.dcaa': 'cost of the DCAA credential (less)', 'train.speed': 'cross-training time (less)', 'train.cost': 'cost of your courses (less)',
  'travel.cost': 'airfare (less)', 'prop.speed': 'proposal writing speed', 'prop.write': 'page-writing speed', 'prop.comply': 'proposal compliance', 'prop.present': 'proposal presentation', 'prop.price': 'cost volume work', 'docs.filing': 'document filing', 'meet.sched': 'meeting scheduling',
};
/** Team stats (config/roles.ts) each key multiplies. Proposal stats (p.*) are left to the proposal systems. */
const STAT_KEY: Record<string, string> = { 'c.find': 'bd.find', 'c.rel': 'bd.rel', 'c.ci': 'bd.intel', 'c.ptw': 'bd.intel', 'k.ptw': 'bd.intel', 'c.team': 'bd.team', 'k.subk': 'bd.team', 'm.brand': 'mkt.brand',
  'r.vol': 'rec.volume', 'r.onboard': 'rec.speed', 'r.qual': 'rec.quality', 'r.accept': 'rec.quality', 'h.onboard': 'hr.onboard', 'h.morale': 'hr.morale', 'f.billing': 'fin.billing', 'f.dcaa': 'fin.dcaa',
  'k.comply': 'con.comply', 'k.cure': 'con.comply', 'k.mods': 'con.mods', 'k.margin': 'con.margin', 's.clear': 'sec.clear', 'a.chores': 'ops.chores', 'a.ea': 'ops.ea', 'd.staff': 'del.staff' };

// ---------- state ----------
interface AppState { own: Record<string, { d: number; paid: number }>; use: Record<string, number>; last: Record<string, number>; bill: Record<string, number>; v: number; spent: number }
function st(): AppState { const S = G.S as any; const a = (S.apps ||= { own: {}, use: {}, last: {}, bill: {}, v: 0, spent: 0 }); a.own ||= {}; a.use ||= {}; a.last ||= {}; a.bill ||= {}; return a; }
export const appOwned = (id: string) => !!(G.S && (G.S as any).apps?.own?.[id]);
export const ownedApps = () => APPS.filter(a => appOwned(a.id));
/** The product in a family that counts: the highest rank you own. */
export function familyTop(family: string): AppDef | null { let b: AppDef | null = null; for (const a of APPS) if (a.family === family && appOwned(a.id) && (!b || (a.rank || 0) > (b.rank || 0))) b = a; return b; }
const active = (a: AppDef) => appOwned(a.id) && (!a.family || familyTop(a.family) === a);
/** Beacon tier: 0 starter (free), 1 Team, 2 Pro, 3 Enterprise. */
export function crmTier() { return familyTop('crm')?.rank || 0; }
export const CRM_NAMES = ['Beacon Starter', 'Beacon Team', 'Beacon Pro', 'Beacon Enterprise'];
export const crmApp = (tier: number) => APPS.find(a => a.family === 'crm' && a.rank === tier) || null;
// ---------- who uses it ----------
const WS = new Set(['bd', 'prop', 'recruit', 'hr', 'finance', 'contracts', 'ops']);
const DESIGN = new Set(['p.design', 'm.design', 'p.prod']), PRICING = new Set(['c.ptw', 'k.price', 'p.price']);
export function appUsers(g: AppGroup): Person[] {
  const S = G.S; if (g === 'you') return [];
  if (g === 'all') return S.employees;
  if (g === 'pm') return S.employees.filter(e => (roleOf(e).fx['d.cpars'] || 0) > 0);
  if (g === 'design') return S.employees.filter(e => !e.assign.startsWith('c:') && DESIGN.has(roleOf(e).id));
  if (g === 'pricing') return S.employees.filter(e => !e.assign.startsWith('c:') && PRICING.has(roleOf(e).id));
  if (g === 'sec') return S.employees.filter(e => !e.assign.startsWith('c:') && e.fn === 'fso');
  if (WS.has(g)) return S.employees.filter(e => !e.assign.startsWith('c:') && e.assign !== 'bench' && areasOf(e).includes(g));
  return [];
}
export interface Usage { seats: number; users: number; strength: number; adoption: number }
let cache: { k: string; use: Record<string, Usage>; boost: Record<string, number>; grp: Partial<Record<AppGroup, Person[]>> } | null = null;
function build() {
  const S = G.S, k = `${S.day}|${staffVersion()}|${S.employees.length}|${st().v}|${(S as any).seed}`;
  if (cache && cache.k === k) return cache;
  const grp: Partial<Record<AppGroup, Person[]>> = {}, use: Record<string, Usage> = {}, boost: Record<string, number> = {};
  for (const a of APPS) {
    const us = (grp[a.users] ||= appUsers(a.users));
    let strength = a.you ? 0.5 : 0; for (const e of us) strength += personOutput(e);
    const adoption = a.users === 'all' ? (us.length ? 1 : a.you ? 0.5 : 0) : a.users === 'you' ? 1 : Math.min(1, strength / (a.full || 1.2));
    const lic = a.seats ? (grp[a.seats] ||= appUsers(a.seats)) : us;
    use[a.id] = { seats: Math.max(1, lic.length + (a.you || a.seats === 'all' ? 1 : 0)), users: us.length, strength, adoption };
    if (active(a)) for (const [key, v] of Object.entries(a.fx)) boost[key] = (boost[key] || 0) + v * adoption;
  }
  for (const key of Object.keys(boost)) boost[key] = Math.min(BOOST_CAP[key] ?? 0.2, boost[key]);
  return (cache = { k, use, boost, grp });
}
export function appUsage(id: string): Usage { return build().use[id] || { seats: 1, users: 0, strength: 0, adoption: 0 }; }
let OFF = 0;
/** How much better the work behind this key goes because of software: 0.08 means 8%. 0 when no tool is owned or nobody uses it. */
export function appBoost(key: string): number { if (OFF || !G.S) return 0; return build().boost[key] || 0; }
/** Multiplier for a team stat (roles.ts teamStat). */
export function statMult(stat: string) { const k = STAT_KEY[stat]; return k ? 1 + appBoost(k) : 1; }
/** Run something as if no software were installed, to measure what the tools add. */
export function withoutApps<T>(fn: () => T): T { OFF++; try { return fn(); } finally { OFF--; } }
/** Count something a tool did this month (leads surfaced, capture points added, dollars saved). */
export function appCredit(key: string, n: number) { if (n) { const u = st().use; u[key] = (u[key] || 0) + n; } }
export const appDid = (key: string) => ({ now: st().use[key] || 0, last: st().last[key] || 0 });

// ---------- price, unlocks, buying ----------
export function appMonthly(a: AppDef) { return (a.monthly || 0) + (a.perSeat || 0) * appUsage(a.id).seats; }
export function softwareMonthly() { let t = 0; for (const a of APPS) if (appOwned(a.id)) t += appMonthly(a); return t; }
export function softwareSpentLastMonth() { return Object.values(st().bill).reduce((a, b) => a + b, 0); }
export function priceLabel(a: AppDef) {
  const bits: string[] = [];
  if (a.price) bits.push(`${money(a.price)} once`);
  if (a.monthly) bits.push(`${money(a.monthly)} a month`);
  if (a.perSeat) bits.push(`${money(a.perSeat)} a seat each month`);
  return bits.join(' + ') || 'Free';
}
/** Why you cannot install it yet, or ''. Cash on hand must cover the price plus two months. */
export function appBlock(a: AppDef): string {
  const S = G.S, n = a.need || {};
  if (appOwned(a.id)) return '';
  if (n.tier && careerTierIdx() < n.tier) return `Needs company tier: ${CAREER_TIERS[n.tier].name}`;
  if (n.heads && S.employees.length < n.heads) return `Needs ${n.heads} employees (you have ${S.employees.length})`;
  if (n.staff && !appUsage(a.id).users) return `Needs someone on staff to use it: ${GROUP_NAME[a.users]}`;
  const top = a.family ? familyTop(a.family) : null;
  const cash = (a.price || 0) + appMonthly(a) * 2;
  if (S.cash < cash && !(top && (top.rank || 0) > (a.rank || 0))) return `Needs ${money(cash)} in the bank (price plus two months)`;
  return '';
}
/** A warning that does not block: nobody can use it yet. */
export function appWarn(a: AppDef): string {
  const u = appUsage(a.id);
  if (a.users === 'you') return '';
  if (!u.users) return a.you ? `Only you would use it for now, at half effect. It is made for the ${GROUP_NAME[a.users]} team.` : a.users === 'all' ? 'You have no employees yet, so it would do nothing.' : `Nobody on staff can use it yet. It does nothing until you have someone on ${GROUP_NAME[a.users]}.`;
  if (u.adoption < 0.99) return `Your ${GROUP_NAME[a.users].toLowerCase()} team is small: you would get about ${Math.round(u.adoption * 100)}% of the effect.`;
  return '';
}
const daysLeftInMonth = () => { const T = B.time.monthDays, d = (G.S.day - 1) % T; return T - d; };
export function buyApp(id: string): string {
  const S = G.S, a = APP_BY_ID[id]; if (!a) return 'Unknown product.';
  if (appOwned(id)) return 'Already installed.';
  const why = appBlock(a); if (why) return why;
  const s = st(), first = Math.round(appMonthly(a) * daysLeftInMonth() / B.time.monthDays * 100) / 100;
  const old = a.family ? APPS.filter(x => x.family === a.family && appOwned(x.id)) : [];
  if (a.price) post(S, { d: S.day, a: 'software', pl: -a.price, cash: -a.price, m: `${a.name}: license` });
  if (first) post(S, { d: S.day, a: 'software', pl: -first, cash: -first, m: `${a.name}: rest of this month` });
  for (const o of old) delete s.own[o.id];
  s.own[id] = { d: S.day, paid: (a.price || 0) + first }; s.spent = (s.spent || 0) + (a.price || 0) + first; s.v++;
  (S.stats as any).tools = ((S.stats as any).tools || 0) + 1;
  const u = appUsage(id);
  log(`You installed ${a.name}${old.length ? ` in place of ${old.map(o => o.name).join(' and ')}` : ''}: ${priceLabel(a)}${a.perSeat ? `, ${u.seats} seat${u.seats === 1 ? '' : 's'} today` : ''}.${u.adoption <= 0 ? ' Nobody on staff can use it yet.' : ''}`, 'good');
  changed(); return '';
}
export function cancelApp(id: string): string {
  const s = st(), a = APP_BY_ID[id]; if (!a || !s.own[id]) return 'Not installed.';
  delete s.own[id]; s.v++;
  log(a.monthly || a.perSeat ? `You cancelled ${a.name}. Billing stops; this month is not refunded.` : `You uninstalled ${a.name}.`);
  changed(); return '';
}
/** First of the month: every subscription bills for the seats you have that day. */
export function monthlyApps(day: number) {
  const S = G.S, s = st(); s.bill = {};
  for (const a of APPS) {
    if (!appOwned(a.id)) continue;
    const c = Math.round(appMonthly(a) * 100) / 100; if (!c) continue;
    const u = appUsage(a.id);
    post(S, { d: day, a: 'software', pl: -c, cash: -c, m: `${a.name}${a.perSeat ? ` (${u.seats} seat${u.seats === 1 ? '' : 's'})` : ''}` });
    s.bill[a.id] = c; s.own[a.id].paid = (s.own[a.id].paid || 0) + c; s.spent = (s.spent || 0) + c;
  }
  s.last = s.use; s.use = {}; s.v++;
}

// ---------- daily: what the tools do on their own ----------
export function dailyApps() {
  const S = G.S, rng = G.rng;
  const intel = familyTop('intel');
  if (intel && S.registered) {
    const u = appUsage(intel.id), pro = (intel.rank || 0) >= 2;
    // forecast leads straight from the database: about one a month on Basic, three on Pro, at full adoption
    if (rng.chance((pro ? 3 : 1) / 30 * u.adoption)) {
      const o = genOpp({ stage: 'forecast', seen: 'forecast' }); S.opps.push(o); appCredit('intel.leads', 1);
      log(`${intel.name} flagged ${o.title} on the ${buyer(o.office).short} forecast.`);
    }
    // incumbents on tracked pursuits: Pro names them all within days, Basic about one a week
    const hid = S.opps.filter(o => o.tracked && !o.compKnown && o.tier !== 'vehicle' && o.tier !== 'micro');
    if (hid.length && rng.chance((pro ? 0.5 : 0.14) * u.adoption)) {
      const o = rng.pick(hid), f = field(o); o.compKnown = true; appCredit('intel.comp', 1);
      log(`${intel.name}: ${f.rival ? `${f.rival} holds the work behind ${o.title} today` : o.recompete ? `you hold ${o.title} today${f.challenger ? ` and ${f.challenger} is going after it` : ''}` : `${o.title} is new work with no incumbent`}, and about ${f.n} firms are expected to bid.`);
    }
  }
}

// ---------- CPARS from the project management suite ----------
/** Extra CPARS points on a contract: only where a project or program manager works it. */
export function appCparsLine(c: Contract, staff: Person[]): [string, number] | null {
  const b = appBoost('del.cpars'); if (!b) return null;
  let s = 0; for (const e of staff) if ((roleOf(e).fx['d.cpars'] || 0) > 0) s += personOutput(e);
  if (s <= 0) return null;
  const v = Math.round(b * Math.min(1, s / 1.2) * 100) / 100;
  return v >= 0.01 ? ['Project management suite, used by this contract\'s managers', v] : null;
}

// ---------- what each tool is doing for you, in real numbers ----------
const r1 = (v: number) => Math.round(v * 10) / 10;
const delta = (fn: () => number) => fn() - withoutApps(fn);
/** Live measures per boost key: what all your software adds through that key at today's staffing. */
const MEASURE: Record<string, () => string> = {
  'bd.capture': () => { const d = appDid('bd.capture'); return `${r1(d.now)} capture points added to tracked pursuits this month${d.last ? `, ${r1(d.last)} last month` : ''}`; },
  'bd.rel': () => { const d = delta(() => teamStat('c.rel')) * 0.3 * 30; return d > 0.05 ? `about ${r1(d)} more relationship points a month with buying offices` : ''; },
  'bd.find': () => { const C = B.capture as any, f = () => Math.min(0.9, C.bdForecastChance * (teamStat('c.find') + 0.4 * teamStat('c.cap'))) * 30; const d = delta(f); return d > 0.02 ? `about ${r1(d)} more leads found a month by your BD team` : ''; },
  'rec.volume': () => { const S = G.S; if (!S.reqs.length) return 'no open requisitions right now'; const d = delta(() => S.reqs.reduce((a, r) => a + reqRate(r), 0)) * 30; return d > 0.05 ? `about ${r1(d)} more applicants a month across ${S.reqs.length} open requisition${S.reqs.length === 1 ? '' : 's'}` : ''; },
  'rec.speed': () => { const d = delta(() => hiringBandwidth()); return d >= 1 ? `${d} more hire${d === 1 ? '' : 's'} a month your team can onboard` : 'not yet enough to onboard one more hire a month'; },
  'hr.onboard': () => { const d = delta(() => hiringBandwidth()); return d >= 1 ? `${d} more hire${d === 1 ? '' : 's'} a month your team can onboard (all tools together)` : ''; },
  'hr.morale': () => { const n = G.S.employees.length, d = delta(() => hrMoraleLine(teamStat('h.morale'), n)); return d > 0.05 ? `morale target up ${r1(d)} points for everyone` : ''; },
  'hr.quit': () => `unhappy people are ${Math.round(appBoost('hr.quit') * 100)}% less likely to resign`,
  'ga.cost': () => { const S = G.S, d = (S.months[S.months.length - 1]?.pl.revenue || 0) * B.finance.gaRevenueShare * bureaucracy() * appBoost('ga.cost'); return d >= 1 ? `${money(Math.round(d))} a month less in audit, legal and accounting costs` : ''; },
  'rec.fee': () => { const d = appDid('rec.saved'); return d.now || d.last ? `${money(Math.round(d.now))} saved on placement and agency fees this month, ${money(Math.round(d.last))} last month` : 'no placement or agency fees paid this month'; },
  'fin.indirect': () => { const S = G.S, d = delta(() => overheadSavings()) * S.employees.length * B.people.otherOverheadPerHead * bureaucracy(); return d >= 1 ? `${money(Math.round(d))} a month less per-person overhead` : ''; },
  'fin.billing': () => { const f = () => Math.round(Math.min(12, 4 * teamStat('f.billing'))); const d = delta(f); return d >= 1 ? `agencies pay ${d} day${d === 1 ? '' : 's'} sooner` : 'not yet a full day sooner on payments'; },
  'del.cpars': () => { const S = G.S; let n = 0, t = 0; for (const c of S.contracts) { const l = appCparsLine(c, coverage(c).staff); if (l) { n++; t += l[1]; } } return n ? `${n} contract${n === 1 ? '' : 's'} get ${r1(t / n * 100) / 100} more CPARS points each month` : 'no contract has a project or program manager on it yet'; },
  'del.remote': () => { const n = G.S.employees.filter(e => e.mode === 'remote').length; return n ? `${n} remote ${n === 1 ? 'person gets' : 'people get'} ${Math.round(appBoost('del.remote') * 100)}% more done` : 'nobody works remote right now'; },
  'travel.cost': () => { const d = appDid('travel.saved'); return d.now || d.last ? `${money(Math.round(d.now))} saved on airfare this month, ${money(Math.round(d.last))} last month` : 'no flights booked this month'; },
  'train.speed': () => { const n = (G.S.employees as any[]).filter(e => e.xtrain).length; return n ? `${n} ${n === 1 ? 'person is' : 'people are'} cross-training on the faster schedule` : 'nobody is cross-training right now'; },
  'cred.speed': () => { const c = (G.S as any).creds || {}, n = Object.values(c).filter((h: any) => h.status === 'pending').length; return n ? `${n} credential audit${n === 1 ? '' : 's'} under way on the shorter schedule` : 'no credential under way right now'; },
};
export interface AppReport { owned: boolean; active: boolean; use: Usage; monthly: number; paid: number; since: number; billed: number; effects: { key: string; text: string; pct: number; max: number; did: string }[]; notes: string[] }
export function appReport(id: string): AppReport {
  const a = APP_BY_ID[id], s = st(), own = s.own[id], use = appUsage(id), act = active(a);
  const effects = Object.entries(a.fx).map(([key, v]) => {
    const pct = act ? Math.min(v * use.adoption, BOOST_CAP[key] ?? 0.2) : 0;
    return { key, text: BOOST_TEXT[key] || key, pct, max: v, did: act && pct > 0 && MEASURE[key] ? MEASURE[key]() : '' };
  });
  const notes: string[] = [];
  if (a.family === 'intel' && own) { const l = appDid('intel.leads'), c = appDid('intel.comp'); notes.push(`${l.now} forecast lead${l.now === 1 ? '' : 's'} flagged this month, ${l.last} last month`); notes.push(`${c.now} incumbent${c.now === 1 ? '' : 's'} named this month, ${c.last} last month`); }
  if (own && a.family && !act) notes.push(`${familyTop(a.family)!.name} replaces it.`);
  return { owned: !!own, active: act, use, monthly: appMonthly(a), paid: own?.paid || 0, since: own?.d || 0, billed: s.bill[id] || 0, effects, notes };
}
/** People most likely to quit, for the HRIS panel: lowest morale first. */
export function flightRisks(n = 6) { return G.S.employees.filter(e => e.morale < 45).sort((a, b) => a.morale - b.morale).slice(0, n); }
/** A sensible software budget: share of monthly billing for all tools together, and for any one tool. */
export const BUDGET = { total: 0.006, each: 0.002 };
/** Bots and "recommended" in the store: worth buying today? Has users, unlocked, and the bill is small next to revenue. */
export function appWorthIt(a: AppDef, revenueMonthly: number): boolean {
  if (appOwned(a.id) || appBlock(a)) return false;
  const u = appUsage(a.id); if (u.adoption < 0.6) return false;
  if (Object.keys(a.fx).every(k => UNWIRED.has(k))) return false;
  if (a.family) { const top = familyTop(a.family); if (top && (top.rank || 0) >= (a.rank || 0)) return false; }
  return softwareMonthly() + appMonthly(a) <= revenueMonthly * BUDGET.total && appMonthly(a) + (a.price || 0) / 12 <= revenueMonthly * BUDGET.each;
}
