// Role specs: what each job title actually does in the game. Many titles share a role (a Proposal Writer and a
// Senior Proposal Writer both write); the level and the person's skill set how much. Effects (fx) are per full-time
// mid-level person at skill 5; src/sim/roles.ts scales them by each person's output and sums them per team.
import type { FnId } from './content';
import { LADDERS } from './positions';

/** What a self-directed person in this role decides on their own. */
export type Decision = 'bids' | 'qualify' | 'offers' | 'issues' | 'mods' | 'staffing';
export const DECISION_TEXT: Record<Decision, string> = {
  bids: 'Picks which RFPs to bid and which to pass on',
  qualify: 'Qualifies new leads: go or no-go',
  offers: 'Screens applicants and makes offers on open requisitions',
  issues: 'Handles customer complaints and scope changes on their contract',
  mods: 'Negotiates contract modifications',
  staffing: 'Pulls bench staff into open seats on their contract',
};

export interface RoleDef {
  id: string; fn: FnId | 'delivery'; name: string;
  /** One plain line: what the job contributes. */
  does: string;
  fx: Record<string, number>;
  decides?: Decision[];
  /** Can lead an item (a proposal or pursuit) and hand work to people who need direction. */
  lead?: boolean;
}

// What each stat means, for briefs and breakdowns. unit: how one point reads to the player.
export const STAT_TEXT: Record<string, string> = {
  'p.write': 'proposal writing',
  'p.qual': 'proposal quality',
  'p.tech': 'technical volume quality',
  'p.edit': 'editing: steadier quality',
  'p.present': 'graphics and final production',
  'p.price': 'cost volume and price to win',
  'p.comply': 'compliance and color reviews',
  'p.sched': 'proposal schedule',
  'p.mentor': 'coaching the proposal team',
  'c.find': 'finding leads',
  'c.cap': 'capture work on pursuits',
  'c.rel': 'customer relationships',
  'c.sol': 'solutioning',
  'c.ptw': 'price to win',
  'c.ci': 'competitive intelligence',
  'c.team': 'teaming partners',
  'm.brand': 'company brand',
  'k.comply': 'contract compliance',
  'k.cure': 'cure-notice defense',
  'k.mods': 'contract modifications',
  'k.subk': 'subcontract admin',
  'k.margin': 'pricing margin',
  'f.indirect': 'indirect rates',
  'f.billing': 'billing and collections',
  'f.dcaa': 'DCAA readiness',
  'h.morale': 'morale',
  'h.retain': 'retention',
  'h.onboard': 'onboarding',
  'r.vol': 'candidate volume',
  'r.qual': 'candidate quality',
  'r.accept': 'offer acceptance',
  'r.onboard': 'hiring throughput',
  's.clear': 'clearance processing',
  'a.tidy': 'office upkeep',
  'a.chores': 'admin chores',
  'a.upkeep': 'furniture and amenity upkeep',
  'a.ea': 'your calendar and errands',
  'd.cpars': 'CPARS on their contract',
  'd.staff': 'keeping seats filled',
  'd.exec': 'CPARS across all contracts',
  'x.tech': 'technical direction: technical volumes and technical buys',
  'x.cyber': 'security leadership: cyber and cleared buys',
  'x.it': 'internal IT: everyone works faster',
  'x.ai': 'AI tools: proposals write faster, data buys',
  'x.strat': 'strategy: big bids',
  'x.audit': 'audits: catches numbers that do not add up',
  'x.legal': 'legal cover: scandals and compliance findings hurt less',
  'x.train': 'training: people grow their skills faster',
};

const R = (id: string, fn: RoleDef['fn'], name: string, does: string, fx: Record<string, number>, extra: Partial<RoleDef> = {}): RoleDef => ({ id, fn, name, does, fx, ...extra });

export const ROLES: RoleDef[] = [
  // ---- proposals: each role covers a different part of the document; a full team beats any one role ----
  R('p.coord', 'prop', 'Proposal coordinator', 'Keeps the compliance matrix, files and calendar. Speeds the team up a little and lowers compliance risk.', { 'p.write': 0.35, 'p.comply': 0.5, 'p.sched': 0.5 }),
  R('p.writer', 'prop', 'Proposal writer', 'Writes the volumes. The main source of progress, plus some quality.', { 'p.write': 1, 'p.qual': 2 }),
  R('p.tech', 'prop', 'Technical writer', 'Writes the technical volume. Big quality lift on technical and best-value buys.', { 'p.write': 0.8, 'p.tech': 4 }),
  R('p.editor', 'prop', 'Proposal editor', 'Edits for one voice and clean compliance. Quality swings less and rises a little.', { 'p.write': 0.3, 'p.edit': 1, 'p.qual': 3 }),
  R('p.design', 'prop', 'Desktop publisher and graphics', 'Graphics, layout and final production. Adds a presentation bonus and speeds the last stretch.', { 'p.write': 0.2, 'p.present': 1 }),
  R('p.price', 'prop', 'Cost volume and pricing', 'Builds the cost volume. Finds the price to win and protects margin.', { 'p.write': 0.15, 'p.price': 1 }),
  R('p.pm', 'prop', 'Proposal manager', 'Runs the schedule, the compliance matrix and the color reviews. Proposals finish sooner and pass compliance.', { 'p.write': 0.5, 'p.comply': 1, 'p.sched': 1 }, { decides: ['bids'], lead: true }),
  R('p.volume', 'prop', 'Volume lead', 'Owns a whole volume: writes, checks it against the RFP and can lead a second proposal.', { 'p.write': 1, 'p.qual': 2, 'p.tech': 2, 'p.sched': 0.3 }, { lead: true }),
  R('p.prod', 'prop', 'Proposal production manager', 'Runs editing, graphics and final production across the shop.', { 'p.write': 0.3, 'p.present': 1, 'p.edit': 0.6, 'p.sched': 0.4 }, { lead: true }),
  R('p.dir', 'prop', 'Proposal executive', 'Sets win themes, coaches every writer and decides what to bid.', { 'p.write': 0.3, 'p.comply': 0.7, 'p.sched': 0.5, 'p.mentor': 1 }, { decides: ['bids'], lead: true }),
  // ---- capture and BD ----
  R('c.analyst', 'bd', 'Capture analyst', 'Mines agency forecasts and SAM for leads, and does the research behind each pursuit.', { 'c.find': 1.5, 'c.cap': 0.5 }),
  R('c.ci', 'bd', 'Competitive intelligence', 'Maps who else is bidding and who holds the work today.', { 'c.ci': 1, 'c.cap': 0.5, 'c.find': 0.5 }),
  R('c.mgr', 'bd', 'Capture manager', 'Leads pursuits from forecast to RFP: capture points, sources sought answers, customer meetings.', { 'c.cap': 1.2, 'c.find': 0.4, 'c.rel': 0.6 }, { decides: ['qualify'], lead: true }),
  R('c.acct', 'bd', 'Account manager', 'Owns customer relationships at the buying offices. Warm offices tip you off early.', { 'c.rel': 1.6, 'c.cap': 0.7, 'c.find': 0.8 }, { decides: ['qualify'], lead: true }),
  R('c.sol', 'bd', 'Solutions architect', 'Runs solution workshops on pursuits: better starting quality, a known price to win and ghosting the incumbent.', { 'c.sol': 1, 'c.cap': 0.6 }),
  R('c.ptw', 'bd', 'Price-to-win analyst', 'Works out what the customer will pay on every tracked pursuit.', { 'c.ptw': 1, 'c.cap': 0.3 }),
  R('c.team', 'bd', 'Teaming manager', 'Builds relationships with primes and signs teaming agreements that cover missing past performance.', { 'c.team': 1, 'c.cap': 0.4 }),
  R('c.dir', 'bd', 'Growth executive', 'Runs the pipeline: decides which leads to chase, opens doors at agencies and with primes.', { 'c.cap': 0.8, 'c.rel': 1.2, 'c.find': 0.6, 'c.team': 0.5 }, { decides: ['qualify'], lead: true }),
  // ---- marketing (works in Capture and BD) ----
  R('m.gen', 'mkt', 'Marketing', 'Website, content and social. Raises your brand: more applicants and a little reputation.', { 'm.brand': 1, 'c.find': 0.3 }),
  R('m.events', 'mkt', 'Events', 'Industry days and conferences: relationships and brand.', { 'c.rel': 0.6, 'm.brand': 0.5 }),
  R('m.design', 'mkt', 'Brand design', 'Brand and web design. Lends polish to every proposal.', { 'm.brand': 0.6, 'p.present': 0.3 }),
  R('m.lead', 'mkt', 'Marketing leader', 'Runs marketing and communications.', { 'm.brand': 1.5, 'c.rel': 0.4 }, { lead: true }),
  // ---- contracts and legal ----
  R('k.admin', 'contracts', 'Contracts administrator', 'Keeps contracts compliant: deliverables, clauses, reporting. Lifts CPARS a little and negotiates mods.', { 'k.comply': 1, 'k.mods': 0.5 }),
  R('k.subk', 'contracts', 'Subcontracts administrator', 'Runs subcontracts and teaming paperwork. Primes like working with you.', { 'k.comply': 0.5, 'k.subk': 1 }),
  R('k.price', 'contracts', 'Contracts pricing', 'Builds rates and pricing. Better margin on every award and a price to win.', { 'k.margin': 1, 'k.ptw': 0.6 }),
  R('k.comp', 'contracts', 'Compliance analyst', 'Audits delivery against the contract. Fewer letters of concern turn into cure notices.', { 'k.comply': 1.2, 'k.cure': 1 }),
  R('k.mgr', 'contracts', 'Contracts leader', 'Runs contracts: compliance, cure-notice defense and modifications.', { 'k.comply': 1, 'k.cure': 1, 'k.mods': 1 }, { decides: ['mods'], lead: true }),
  R('l.para', 'legal', 'Paralegal', 'Supports counsel with filings, NDAs and teaming agreements.', { 'k.comply': 0.6, 'k.subk': 0.3 }),
  R('l.counsel', 'legal', 'Counsel', 'Reviews contracts and fights cure notices and terminations.', { 'k.cure': 1.5, 'k.comply': 0.8 }, { decides: ['mods'], lead: true }),
  // ---- finance ----
  R('f.acct', 'fin', 'Accountant', 'Closes the books and keeps indirect costs down.', { 'f.indirect': 1 }),
  R('f.bill', 'fin', 'Billing and AP', 'Gets invoices out on time. Agencies pay you sooner.', { 'f.billing': 1, 'f.indirect': 0.4 }),
  R('f.fpa', 'fin', 'Financial analyst', 'Budgets and forecasts. Trims indirect costs.', { 'f.indirect': 0.8, 'k.margin': 0.3 }),
  R('f.cost', 'fin', 'Cost accountant', 'Builds your indirect rate structure. Lower rates and a DCAA-ready system.', { 'f.indirect': 1.4, 'f.dcaa': 1 }),
  R('f.lead', 'fin', 'Finance leader', 'Runs finance: rates, billing and audits. Spots reports that do not match the books.', { 'f.indirect': 1, 'f.dcaa': 0.8, 'f.billing': 0.5, 'x.audit': 0.4 }, { lead: true }),
  // ---- HR ----
  R('h.gen', 'hr', 'HR generalist', 'Keeps morale up and onboards new hires.', { 'h.morale': 1, 'h.onboard': 1, 'h.retain': 0.4 }),
  R('h.onb', 'hr', 'Onboarding', 'Gets new hires badged, trained and billing fast. More hires a month.', { 'h.onboard': 1.8, 'h.morale': 0.4 }),
  R('h.ben', 'hr', 'Benefits', 'Runs benefits. Fewer people quit.', { 'h.retain': 1.2, 'h.morale': 0.5 }),
  R('h.comp', 'hr', 'Compensation', 'Keeps pay fair against the market. Fewer people quit.', { 'h.retain': 1, 'h.morale': 0.3 }),
  R('h.hris', 'hr', 'HR systems', 'Runs the HR system. Faster onboarding.', { 'h.onboard': 1.2, 'h.morale': 0.3 }),
  R('h.lead', 'hr', 'HR leader', 'Runs people operations: morale, retention and policy.', { 'h.morale': 1.2, 'h.retain': 0.8, 'h.onboard': 0.6 }, { lead: true }),
  // ---- recruiting: volume and quality are separate jobs ----
  R('r.coord', 'recruit', 'Recruiting coordinator', 'Schedules interviews and runs onboarding logistics. More hires a month.', { 'r.vol': 0.5, 'r.onboard': 1.4 }),
  R('r.source', 'recruit', 'Sourcer', 'Fills the top of the funnel: many more applicants, of ordinary quality.', { 'r.vol': 1.8, 'r.qual': 0.2, 'r.onboard': 0.4 }),
  R('r.rec', 'recruit', 'Recruiter', 'Screens hard and closes candidates. Better applicants, steady volume.', { 'r.vol': 0.8, 'r.qual': 1, 'r.onboard': 1 }, { decides: ['offers'] }),
  R('r.cleared', 'recruit', 'Cleared recruiter', 'Finds people who already hold clearances.', { 'r.vol': 0.7, 'r.qual': 0.8, 'r.onboard': 1, 's.clear': 0.6 }, { decides: ['offers'] }),
  R('r.lead', 'recruit', 'Talent acquisition leader', 'Runs recruiting: more and better candidates, and more offers accepted.', { 'r.vol': 1, 'r.qual': 0.8, 'r.accept': 1, 'r.onboard': 1 }, { decides: ['offers'], lead: true }),
  // ---- facility security ----
  R('s.asst', 'fso', 'Security specialist', 'Processes clearance transfers and badges.', { 's.clear': 0.6 }),
  R('s.fso', 'fso', 'Facility security officer', 'Runs the security program. Cleared hires come through faster.', { 's.clear': 1.2 }, { lead: true }),
  // ---- admin and facilities ----
  R('a.front', 'admin', 'Office support', 'Front desk, supplies, kitchen. Keeps the office tidy and handles small admin chores.', { 'a.tidy': 1, 'a.chores': 0.6 }),
  R('a.admin', 'admin', 'Office administrator', 'Runs the office day to day: tidy, stocked, furniture in place.', { 'a.tidy': 1.3, 'a.chores': 1, 'a.upkeep': 0.5 }),
  R('a.ea', 'admin', 'Executive assistant', 'Runs your calendar and errands. Chores and paperwork cost you less energy.', { 'a.ea': 1, 'a.chores': 0.5 }),
  R('a.om', 'admin', 'Office manager', 'Keeps the office clean, rearranges and maintains furniture and amenities, and takes admin chores off your plate.', { 'a.tidy': 1.6, 'a.chores': 1.2, 'a.upkeep': 1 }, { lead: true }),
  R('a.fac', 'admin', 'Facilities leader', 'Maintains furniture, amenities and leases. Upkeep costs less.', { 'a.tidy': 1, 'a.upkeep': 1.6, 'a.chores': 0.6 }, { lead: true }),
  // ---- delivery (billable work on contracts) ----
  R('d.coord', 'delivery', 'Project support', 'Fills a seat and keeps schedules, risks and configuration in order. Small CPARS lift.', { 'd.cpars': 0.1 }),
  R('d.pm', 'delivery', 'Project manager', 'Fills a seat and runs the work. Lifts CPARS and handles customer issues.', { 'd.cpars': 0.3 }, { decides: ['issues'], lead: true }),
  R('d.prog', 'delivery', 'Program manager', 'Runs the whole program: lifts CPARS, handles customer issues and pulls bench staff into open seats.', { 'd.cpars': 0.45, 'd.staff': 1 }, { decides: ['issues', 'staffing'], lead: true }),
  R('d.exec', 'delivery', 'Delivery executive', 'Oversees every program. CPARS rise a little across all contracts.', { 'd.exec': 1, 'd.cpars': 0.2 }, { decides: ['issues', 'staffing'], lead: true }),
  R('d.staff', 'delivery', 'Delivery staff', 'Fills one billable seat on a contract. Skill lifts CPARS.', {}),
  R('d.lead', 'delivery', 'Technical lead', 'Fills a seat and leads the technical team on it. Small CPARS lift.', { 'd.cpars': 0.15 }, { lead: true }),
  // ---- executives: each runs a whole function and makes everyone under them better (src/sim/execs.ts) ----
  R('x.coo', 'delivery', 'Chief operating officer', 'Takes delivery off your plate: oversees every contract, moves bench staff into open seats, handles customer issues, and covers contracts, finance, HR, recruiting and operations at half strength.', { 'd.exec': 2, 'd.staff': 1 }, { decides: ['issues', 'staffing'], lead: true }),
  R('d.svp', 'delivery', 'Delivery executive (SVP)', 'Runs a whole delivery portfolio: CPARS rise on every contract, and bench staff get pulled into open seats.', { 'd.exec': 1.4, 'd.staff': 0.6 }, { decides: ['issues', 'staffing'], lead: true }),
  R('d.techx', 'delivery', 'Technology executive', 'Sets the technical direction: technical volumes get stronger on every proposal, you win more technical buys, and CPARS rise on every contract.', { 'd.exec': 0.6, 'x.tech': 1.4 }, { lead: true }),
  R('d.cyberx', 'delivery', 'Security executive', 'Owns cybersecurity: you win more cyber and cleared work, cleared hires come through faster, and CPARS rise on every contract.', { 'd.exec': 0.5, 'x.cyber': 1.4, 's.clear': 0.5 }, { lead: true }),
  R('d.itx', 'delivery', 'IT executive', 'Runs internal IT: laptops, accounts and tools work, so everyone in the company gets more done.', { 'd.exec': 0.3, 'x.it': 1.4 }, { lead: true }),
  R('d.aix', 'delivery', 'AI and data executive', 'Puts AI tools to work: proposals write faster, you win more data and AI work, and technical volumes improve.', { 'd.exec': 0.3, 'x.ai': 1.4, 'x.tech': 0.4 }, { lead: true }),
  R('c.svp', 'bd', 'Growth executive (SVP and up)', 'Runs the whole growth engine: finds and qualifies leads, opens doors at agencies and primes, and drives capture on every pursuit.', { 'c.cap': 1.1, 'c.rel': 1.5, 'c.find': 0.9, 'c.team': 0.8 }, { decides: ['qualify'], lead: true }),
  R('c.cro', 'bd', 'Revenue executive', 'Owns revenue: deep customer relationships, capture on every pursuit, a known price to win and richer margins on awards.', { 'c.rel': 1.6, 'c.cap': 1, 'c.ptw': 1, 'k.margin': 0.6 }, { decides: ['qualify'], lead: true }),
  R('c.strat', 'bd', 'Strategy lead', 'Picks the markets to chase: maps competitors, shapes solutions and raises your odds on big bids.', { 'c.ci': 1, 'c.sol': 0.6, 'x.strat': 0.6, 'c.find': 0.4 }, { decides: ['qualify'], lead: true }),
  R('c.cso', 'bd', 'Strategy executive', 'Sets company strategy: which agencies and markets to own. Big bids win more often, competitors are mapped and solutions shaped early.', { 'x.strat': 1.4, 'c.ci': 1, 'c.sol': 0.8, 'c.find': 0.5 }, { decides: ['qualify'], lead: true }),
  R('p.svp', 'prop', 'Capture and proposals executive', 'Runs capture and proposals as one shop: coaches every writer, runs compliance and color reviews, decides what to bid and pushes capture on pursuits.', { 'p.write': 0.2, 'p.mentor': 1.3, 'p.comply': 0.8, 'p.sched': 0.6, 'c.cap': 0.5 }, { decides: ['bids'], lead: true }),
  R('m.cmo', 'mkt', 'Marketing executive', 'Owns the brand: many more applicants on every requisition, a steady climb in reputation, warmer customers and polished proposals.', { 'm.brand': 2.4, 'c.rel': 0.7, 'p.present': 0.3 }, { lead: true }),
  R('k.svp', 'contracts', 'Contracts executive', 'Runs contracts and compliance: CPARS lift on every contract, cure notices fought off, richer modifications and margin.', { 'k.comply': 1.4, 'k.cure': 1.2, 'k.mods': 1, 'k.margin': 0.5 }, { decides: ['mods'], lead: true }),
  R('f.cfo', 'fin', 'Finance executive', 'Owns the money: lower indirect rates, a DCAA-ready system, faster collections, richer margins, and audits that catch numbers that do not add up.', { 'f.indirect': 1.6, 'f.dcaa': 1.5, 'f.billing': 1, 'k.margin': 0.4, 'x.audit': 1 }, { lead: true }),
  R('l.gc', 'legal', 'General counsel', 'Runs legal: fights off cure notices and terminations, keeps contracts compliant, negotiates modifications, and limits the damage when something goes wrong.', { 'k.cure': 2, 'k.comply': 1, 'k.mods': 0.6, 'x.legal': 1 }, { decides: ['mods'], lead: true }),
  R('h.cpo', 'hr', 'People executive', 'Owns people: morale and retention rise across the company, offers get accepted, onboarding speeds up, and HR investigations catch bad managers.', { 'h.morale': 1.6, 'h.retain': 1.4, 'h.onboard': 0.8, 'r.accept': 0.6, 'x.train': 0.4 }, { lead: true }),
  R('h.ld', 'hr', 'Learning and development', 'Runs training: people pick up skill faster, and fewer quit for lack of growth.', { 'x.train': 1, 'h.retain': 0.6, 'h.morale': 0.4 }),
  R('a.cos', 'admin', 'Chief of staff', 'Your right hand: runs your calendar, takes meetings and admin off you, and chases follow-ups across the company.', { 'a.ea': 1.4, 'a.chores': 1.2 }, { lead: true }),
];
export const ROLE: Record<string, RoleDef> = Object.fromEntries(ROLES.map(r => [r.id, r]));

// title -> role, keyed "fn|title" because some titles appear in two functions
const T: Record<string, string> = {};
const map = (fn: FnId, role: string, titles: string[]) => { for (const t of titles) T[fn + '|' + t] = role; };
map('prop', 'p.coord', ['Proposal Intern', 'Proposal Coordinator', 'Proposal Specialist', 'Proposal Production Specialist']);
map('prop', 'p.writer', ['Junior Proposal Writer', 'Proposal Writer', 'Senior Proposal Writer', 'Solutions Writer']);
map('prop', 'p.tech', ['Technical Writer (Proposals)']);
map('prop', 'p.editor', ['Proposal Editor', 'Senior Proposal Editor']);
map('prop', 'p.design', ['Desktop Publisher', 'Graphic Designer (Proposals)', 'Senior Graphic Designer (Proposals)']);
map('prop', 'p.price', ['Cost Volume Analyst', 'Pricing Analyst (Proposals)', 'Cost Volume Lead']);
map('prop', 'p.pm', ['Proposal Manager', 'Senior Proposal Manager', 'Lead Proposal Manager', 'Proposal Center Manager']);
map('prop', 'p.volume', ['Volume Lead']);
map('prop', 'p.prod', ['Proposal Production Manager']);
map('prop', 'p.dir', ['Director of Proposals', 'Director of Proposal Operations', 'VP of Proposals']);
map('bd', 'c.analyst', ['Business Development Intern', 'BD Coordinator', 'Business Development Associate', 'Capture Analyst', 'Market Research Analyst', 'Pipeline Analyst']);
map('bd', 'c.ci', ['Competitive Intelligence Analyst']);
map('bd', 'c.mgr', ['Capture Manager', 'Senior Capture Manager', 'Capture Lead']);
map('bd', 'c.acct', ['Business Development Manager', 'Senior Business Development Manager', 'Account Manager', 'Account Executive', 'Strategic Account Lead']);
map('bd', 'c.sol', ['Solutions Architect (Capture)', 'Solutions Architecture Lead']);
map('bd', 'c.ptw', ['Pricing Strategist', 'Price-to-Win Analyst']);
map('bd', 'c.team', ['Teaming and Partnerships Manager']);
map('bd', 'c.dir', ['Director of Business Development', 'Director of Capture', 'Director of Strategic Accounts', 'VP of Business Development', 'VP of Growth', 'VP of Capture', 'SVP, Business Development', 'Chief Growth Officer']);
map('mkt', 'm.gen', ['Marketing Intern', 'Marketing Coordinator', 'Social Media Coordinator', 'Marketing Specialist', 'Content Writer', 'Communications Specialist', 'Senior Marketing Specialist', 'Content Strategist']);
map('mkt', 'm.events', ['Events Coordinator']);
map('mkt', 'm.design', ['Graphic Designer', 'Web Designer']);
map('mkt', 'm.lead', ['Brand Manager', 'Marketing Manager', 'Communications Manager', 'Director of Marketing', 'Director of Communications', 'VP of Marketing and Communications']);
map('contracts', 'k.admin', ['Contracts Intern', 'Contracts Specialist I', 'Contracts Assistant', 'Contracts Administrator', 'Senior Contracts Administrator']);
map('contracts', 'k.subk', ['Subcontracts Specialist', 'Subcontracts Administrator', 'Senior Subcontracts Manager']);
map('contracts', 'k.price', ['Pricing Analyst', 'Senior Pricing Analyst', 'Pricing Manager']);
map('contracts', 'k.comp', ['Compliance Analyst']);
map('contracts', 'k.mgr', ['Contracts Manager', 'Director of Contracts', 'Director of Contracts and Pricing', 'VP of Contracts']);
map('legal', 'l.para', ['Paralegal', 'Legal Assistant']);
map('legal', 'l.counsel', ['Associate Counsel', 'Contracts Attorney', 'Senior Counsel', 'Government Contracts Counsel', 'Deputy General Counsel', 'General Counsel']);
map('fin', 'f.acct', ['Accounting Intern', 'Staff Accountant', 'Accountant', 'Senior Accountant', 'Revenue Accountant']);
map('fin', 'f.bill', ['Accounts Payable Specialist', 'Billing Specialist', 'Project Accountant', 'Timekeeping Analyst', 'Payroll Specialist']);
map('fin', 'f.fpa', ['Financial Analyst', 'Senior Financial Analyst', 'FP&A Manager']);
map('fin', 'f.cost', ['Cost Accountant', 'Indirect Rates Analyst']);
map('fin', 'f.lead', ['Accounting Manager', 'Assistant Controller', 'Controller', 'Director of Finance', 'VP of Finance', 'Chief Financial Officer']);
map('hr', 'h.gen', ['HR Intern', 'HR Coordinator', 'HR Assistant', 'HR Generalist', 'Employee Relations Specialist', 'Senior HR Business Partner']);
map('hr', 'h.onb', ['Onboarding Specialist']);
map('hr', 'h.ben', ['Benefits Specialist', 'Benefits Manager']);
map('hr', 'h.comp', ['Compensation Analyst', 'Senior Compensation Analyst']);
map('hr', 'h.hris', ['HRIS Analyst']);
map('hr', 'h.lead', ['HR Manager', 'Director of Human Resources', 'Director of People Operations', 'VP of Human Resources']);
map('recruit', 'r.coord', ['Recruiting Intern', 'Recruiting Coordinator', 'Talent Acquisition Coordinator']);
map('recruit', 'r.source', ['Sourcer', 'Senior Sourcer']);
map('recruit', 'r.rec', ['Technical Recruiter', 'Proposal Recruiter', 'Senior Technical Recruiter']);
map('recruit', 'r.cleared', ['Cleared Recruiter', 'Senior Cleared Recruiter']);
map('recruit', 'r.lead', ['Talent Acquisition Manager', 'Recruiting Lead', 'Director of Talent Acquisition']);
map('fso', 's.asst', ['Security Assistant', 'Security Specialist', 'Personnel Security Specialist']);
map('fso', 's.fso', ['Facility Security Officer', 'Assistant FSO', 'Senior Facility Security Officer', 'Insider Threat Program Senior Official', 'Industrial Security Lead', 'Security Manager', 'Director of Security']);
map('admin', 'a.front', ['Administrative Intern', 'Receptionist', 'Administrative Assistant', 'Office Assistant', 'Facilities Assistant']);
map('admin', 'a.admin', ['Office Administrator', 'Office Coordinator', 'Facilities Coordinator']);
map('admin', 'a.ea', ['Executive Assistant', 'Senior Executive Assistant']);
map('admin', 'a.om', ['Office Manager', 'Senior Office Manager']);
map('admin', 'a.fac', ['Facilities Manager', 'Director of Workplace Services']);
map('pm', 'd.coord', ['PMO Intern', 'Project Coordinator', 'Project Control Analyst', 'Junior Scheduler', 'PMO Analyst', 'Scheduler', 'Risk Analyst', 'Configuration Manager']);
map('pm', 'd.pm', ['Project Manager', 'Scrum Master', 'Agile Coach', 'Senior Project Manager', 'Task Order Lead', 'Earned Value Manager', 'Senior Scrum Master']);
map('pm', 'd.prog', ['Program Manager', 'Senior Program Manager', 'Deputy Program Manager', 'PMO Lead']);
map('pm', 'd.exec', ['Director of Programs', 'Portfolio Director', 'Account Director', 'VP of Operations', 'VP of Program Delivery', 'VP, Defense Programs', 'VP, Civilian Programs', 'SVP, Operations', 'Chief Operating Officer']);
// technical leads and managers in the delivery functions
for (const [fn, ts] of Object.entries({
  swe: ['Lead Software Engineer', 'Technical Lead', 'Solutions Architect', 'Cloud Architect', 'Software Engineering Manager', 'Development Team Lead', 'Principal Engineer'],
  cyber: ['Information System Security Manager (ISSM)', 'Zero Trust Architect', 'SOC Manager', 'Cybersecurity Program Manager', 'Principal Security Engineer'],
  data: ['Data Architect', 'Analytics Manager', 'Data Engineering Lead', 'Principal Data Scientist'],
  itops: ['Infrastructure Architect', 'IT Operations Manager', 'Service Desk Manager', 'Network Operations Manager'],
  ba: ['Product Owner', 'Business Analysis Practice Lead', 'Senior Product Owner'],
})) map(fn as FnId, 'd.lead', ts);
for (const [fn, ts] of Object.entries({
  swe: ['Director of Engineering', 'Director of Solutions Architecture', 'Chief Architect', 'VP of Engineering', 'VP of Technology Solutions', 'SVP, Technology Solutions', 'Chief Technology Officer'],
  cyber: ['Director of Cybersecurity', 'Director of Cyber Operations', 'VP of Cybersecurity', 'Chief Information Security Officer'],
  data: ['Director of Data and AI', 'Director of Analytics', 'VP of Data and AI'],
  itops: ['Director of IT Operations', 'Director of Infrastructure Services', 'VP of IT Services'],
  ba: ['Director of Mission Solutions'],
})) map(fn as FnId, 'd.exec', ts);

// ---- titles added with the full ladders (Dec 17) ----
map('prop', 'p.svp', ['VP of Capture and Proposals', 'SVP of Capture and Proposals']);
map('bd', 'c.ci', ['Strategy Analyst', 'Market Intelligence Manager', 'Director of Market Intelligence']);
map('bd', 'c.analyst', ['Sales Operations Associate']);
map('bd', 'c.acct', ['Business Development Lead']);
map('bd', 'c.strat', ['Director of Strategy', 'VP of Strategy']);
map('bd', 'c.dir', ['VP, Strategic Accounts']);
map('bd', 'c.svp', ['SVP, Business Development', 'SVP of Growth', 'Chief Growth Officer']);
map('bd', 'c.cro', ['Chief Revenue Officer']);
map('bd', 'c.cso', ['SVP, Strategy', 'Chief Strategy Officer']);
map('mkt', 'm.gen', ['Communications Intern', 'Communications Coordinator', 'Marketing Associate', 'Digital Marketing Associate', 'Digital Marketing Specialist', 'Public Relations Specialist', 'Senior Communications Specialist']);
map('mkt', 'm.design', ['Senior Graphic Designer']);
map('mkt', 'm.events', ['Events Manager']);
map('mkt', 'm.lead', ['Digital Marketing Manager', 'Director of Brand']);
map('mkt', 'm.cmo', ['VP of Brand', 'SVP, Marketing', 'Chief Marketing Officer']);
map('contracts', 'k.admin', ['Contracts Coordinator']);
map('contracts', 'k.subk', ['Small Business Liaison Officer', 'Subcontracts Manager']);
map('contracts', 'k.comp', ['Senior Compliance Analyst', 'Compliance Manager', 'Director of Compliance']);
map('contracts', 'k.svp', ['VP of Contracts and Compliance', 'SVP, Contracts']);
map('fin', 'f.acct', ['Finance Intern', 'Junior Accountant', 'Finance Associate', 'Senior Revenue Accountant']);
map('fin', 'f.bill', ['Accounts Receivable Specialist', 'Payroll Administrator', 'Billing Analyst', 'Payroll Manager', 'Billing Manager']);
map('fin', 'f.cost', ['Senior Cost Accountant']);
map('fin', 'f.fpa', ['Director of FP&A']);
map('fin', 'f.lead', ['Director of Accounting', 'VP, Corporate Controller']);
map('fin', 'f.cfo', ['SVP of Finance', 'Chief Financial Officer']);
map('legal', 'l.para', ['Legal Intern']);
map('legal', 'l.counsel', ['Managing Counsel', 'Legal Operations Manager', 'Director of Legal Affairs', 'VP and Associate General Counsel']);
map('legal', 'l.gc', ['SVP and Deputy General Counsel', 'General Counsel', 'Chief Legal Officer']);
map('hr', 'h.gen', ['People Operations Coordinator', 'HR Associate', 'People Operations Specialist', 'Senior HR Generalist']);
map('hr', 'h.ben', ['Senior Benefits Specialist', 'Director of Total Rewards']);
map('hr', 'h.comp', ['Compensation Manager']);
map('hr', 'h.ld', ['Learning and Development Specialist', 'Learning and Development Manager']);
map('hr', 'h.lead', ['People Operations Manager']);
map('hr', 'h.cpo', ['VP of People', 'SVP of Talent', 'Chief People Officer', 'Chief Human Resources Officer']);
map('recruit', 'r.coord', ['Recruiting Assistant']);
map('recruit', 'r.rec', ['Associate Recruiter', 'Corporate Recruiter', 'Recruiter', 'Lead Recruiter']);
map('recruit', 'r.lead', ['Recruiting Manager', 'Sourcing Manager', 'Director of Recruiting', 'VP of Talent Acquisition']);
map('fso', 's.asst', ['Security Intern']);
map('fso', 's.fso', ['Industrial Security Manager', 'VP of Security']);
map('admin', 'a.front', ['Front Desk Coordinator', 'Mailroom Clerk', 'Office Services Assistant']);
map('admin', 'a.admin', ['Office Services Coordinator']);
map('admin', 'a.ea', ['Executive Assistant to the CEO']);
map('admin', 'a.om', ['Workplace Experience Manager']);
map('admin', 'a.fac', ['Director of Administration', 'VP of Corporate Services']);
map('admin', 'a.cos', ['Chief of Staff']);
map('pm', 'd.coord', ['Project Management Intern', 'Associate Project Manager', 'Program Analyst', 'Project Administrator', 'Program Control Analyst', 'Quality Assurance Specialist', 'Senior Program Control Analyst']);
map('pm', 'd.pm', ['Transition Manager', 'Quality Manager']);
map('pm', 'd.prog', ['Program Management Office Manager', 'Delivery Manager']);
map('pm', 'd.exec', ['Director of Operations', 'Director of Delivery Excellence', 'VP of Delivery Excellence']);
map('pm', 'd.svp', ['SVP, Operations', 'SVP of Delivery', 'SVP, Defense Programs', 'SVP, Civilian Programs']);
map('pm', 'x.coo', ['Chief Operating Officer', 'President and Chief Operating Officer']);
map('swe', 'd.lead', ['QA Manager']);
map('swe', 'd.techx', ['SVP, Technology Solutions', 'SVP of Technology', 'SVP, Engineering', 'Chief Technology Officer']);
map('cyber', 'd.cyberx', ['SVP, Cyber Solutions', 'Chief Information Security Officer']);
map('data', 'd.aix', ['SVP, Data and AI', 'Chief AI Officer', 'Chief Data Officer']);
map('itops', 'd.itx', ['VP of Information Technology', 'SVP, Enterprise IT', 'Chief Information Officer']);
map('ba', 'd.lead', ['Management Consulting Manager']);
map('ba', 'd.exec', ['Director of Management Consulting', 'Director of Business Transformation', 'VP of Mission Solutions', 'VP of Management Consulting']);
map('ba', 'd.svp', ['SVP, Mission Solutions']);

/** Fallback role for a function and level when the title is not in the map (old saves, invented titles). */
const FN_FALLBACK: Partial<Record<FnId, [string, string, string]>> = { // [junior and below, mid to senior, manager and up]
  prop: ['p.coord', 'p.writer', 'p.pm'], bd: ['c.analyst', 'c.mgr', 'c.dir'], mkt: ['m.gen', 'm.gen', 'm.lead'],
  contracts: ['k.admin', 'k.admin', 'k.mgr'], legal: ['l.para', 'l.counsel', 'l.counsel'], fin: ['f.acct', 'f.acct', 'f.lead'],
  hr: ['h.gen', 'h.gen', 'h.lead'], recruit: ['r.coord', 'r.rec', 'r.lead'], fso: ['s.asst', 's.fso', 's.fso'], admin: ['a.front', 'a.admin', 'a.om'],
  pm: ['d.coord', 'd.pm', 'd.exec'],
};
const LV_BAND: Record<string, 0 | 1 | 2> = { intern: 0, junior: 0, mid: 1, senior: 1, manager: 2, director: 2, vp: 2, svp: 2, c: 2 };
export function roleIdFor(fn: FnId, level: string, title?: string): string {
  if (!title) title = (LADDERS[fn]?.[level as 'mid'] || [])[0];
  if (title) { const r = T[fn + '|' + title]; if (r) return r; }
  const f = FN_FALLBACK[fn]; if (f) return f[LV_BAND[level] ?? 1];
  return (LV_BAND[level] ?? 1) === 2 ? (level === 'manager' ? 'd.lead' : 'd.exec') : 'd.staff';
}
/** Level tags as a careers page would show them. */
export const LEVEL_TAG: Record<string, string> = { intern: 'Intern', junior: 'Junior', mid: 'Mid-level', senior: 'Senior', manager: 'Manager', director: 'Director', vp: 'VP', svp: 'SVP', c: 'C-level' };
