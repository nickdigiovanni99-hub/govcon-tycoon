// Static content: names, agencies, functions, looks. No balance numbers here (see balance.ts).
export const GAME_START = new Date(2027, 0, 4); // Monday, Jan 4 2027

export type SkillId = 'bd' | 'prop' | 'tech' | 'fin' | 'lead';
export const SKILL_NAMES: Record<SkillId, string> = { bd: 'Business development', prop: 'Proposals', tech: 'Technical', fin: 'Finance', lead: 'Leadership' };

export interface Background { id: string; name: string; sub: string; cash: number; rep: number; contacts: number; skills: Record<SkillId, number>; perk: string; blurb: string; weak?: string; main?: boolean }
export const BACKGROUNDS: Background[] = [
  { id: 'finance', name: 'Finance', sub: 'Ex-investment banker', cash: 250000, rep: 5, contacts: 2, main: true,
    skills: { bd: 2, prop: 1, tech: 1, fin: 5, lead: 3 }, perk: 'Lower indirect rates and cheaper acquisitions',
    weak: 'No one in government knows you. Weak at proposals and delivery.',
    blurb: 'You left a bank with a fat savings account and a spreadsheet for everything. You know money. You know nobody in government.' },
  { id: 'capture', name: 'Capture and proposals', sub: 'Proposal manager at a big prime', cash: 60000, rep: 15, contacts: 6,
    skills: { bd: 4, prop: 5, tech: 2, fin: 1, lead: 2 }, perk: 'Proposals progress 40% faster',
    blurb: 'You have written a hundred winning volumes for someone else. Time to write them for yourself.' },
  { id: 'co', name: 'Government contracting', sub: 'Former federal contracting officer', main: true, weak: 'Little money saved and no technical depth. You have never sold anything.', cash: 80000, rep: 20, contacts: 10,
    skills: { bd: 2, prop: 3, tech: 1, fin: 2, lead: 2 }, perk: '+8% win chance, you know the FAR cold',
    blurb: 'Twelve years on the government side of the table. You know exactly how evaluators read a proposal.' },
  { id: 'military', name: 'Military or intelligence', sub: 'Service-disabled veteran officer', main: true, weak: 'Business writing and pricing are new to you. Your contacts are all in defense.', cash: 70000, rep: 15, contacts: 8,
    skills: { bd: 2, prop: 1, tech: 2, fin: 1, lead: 5 }, perk: 'Secret clearance and SDVOSB set-aside eligibility',
    blurb: 'Twenty years leading soldiers. You hold a clearance and qualify for SDVOSB set-asides.' },
  { id: 'engineer', name: 'Technical', sub: 'Senior engineer at a tech firm', main: true, weak: 'Few contacts, and capture and proposals are a foreign language.', cash: 120000, rep: 5, contacts: 3,
    skills: { bd: 1, prop: 1, tech: 5, fin: 1, lead: 2 }, perk: 'Delivers technical work at double speed',
    blurb: 'You can build anything. Convincing a contracting officer to let you is the hard part.' },
  { id: 'consulting', name: 'Consulting', sub: 'Manager at a strategy firm', cash: 140000, rep: 10, contacts: 5, main: true,
    skills: { bd: 3, prop: 3, tech: 1, fin: 3, lead: 3 }, perk: 'Starts warm with two civilian agencies',
    weak: 'A generalist: good at everything, great at nothing. No clearance.',
    blurb: 'You ran engagements for cabinet agencies as a subcontractor to a big firm. Now you want your own name on the contract.' },
  { id: 'sales', name: 'Sales', sub: 'Enterprise sales director', cash: 90000, rep: 8, contacts: 8, main: true,
    skills: { bd: 5, prop: 2, tech: 1, fin: 2, lead: 3 }, perk: 'Starts warm with three buying offices and two primes',
    weak: 'You can open any door, then need someone to deliver what you sold.',
    blurb: 'You sold software into federal agencies for a decade. You know who buys, and when.' },
  { id: 'grad', name: 'Fresh graduate', sub: 'Hard mode', cash: 15000, rep: 0, contacts: 1,
    skills: { bd: 1, prop: 1, tech: 1, fin: 1, lead: 1 }, perk: '120 max energy and skills grow twice as fast',
    blurb: 'A degree, a laptop and boundless energy. Nothing else.' },
];

export interface Agency { id: string; name: string; color: string; defense?: boolean; clears?: boolean }
export const AGENCIES: Agency[] = [
  { id: 'army', name: 'U.S. Army', color: '#5b6b3a', defense: true },
  { id: 'navy', name: 'U.S. Navy', color: '#1d3a6b', defense: true },
  { id: 'usaf', name: 'U.S. Air Force', color: '#2f5fa8', defense: true },
  { id: 'disa', name: 'DISA', color: '#3b4f7a', defense: true },
  { id: 'dhs', name: 'Homeland Security', color: '#24527a', defense: false, clears: true },
  { id: 'va', name: 'Veterans Affairs', color: '#7a2f2f' },
  { id: 'cms', name: 'CMS', color: '#2b7a78' },
  { id: 'nih', name: 'NIH', color: '#2a6f97' },
  { id: 'irs', name: 'IRS', color: '#3d5a40' },
  { id: 'doj', name: 'Justice', color: '#5a4a2f' },
  { id: 'state', name: 'State', color: '#3a3f7a' },
  { id: 'nasa', name: 'NASA', color: '#0b3d91' },
  { id: 'gsa', name: 'GSA', color: '#6b4c9a' },
  { id: 'faa', name: 'FAA', color: '#2c5f6f' },
  { id: 'dla', name: 'Defense Logistics Agency', color: '#4a5a6b', defense: true },
  { id: 'sled', name: 'State and local', color: '#7a5a2f' },
];

export type FnId = 'swe' | 'cyber' | 'data' | 'pm' | 'ba' | 'itops' | 'bd' | 'prop' | 'contracts' | 'fin' | 'hr' | 'recruit' | 'legal' | 'mkt' | 'fso' | 'admin';
export type WsId = 'bench' | 'bd' | 'prop' | 'recruit' | 'hr' | 'contracts' | 'finance' | 'ops';
export interface FnDef { name: string; noun: string; ws: WsId; bill: boolean; c: string; pool: 'direct' | 'ga' | 'overhead' }
export const FUNCTIONS: Record<FnId, FnDef> = {
  swe:       { name: 'Software engineering', noun: 'Software Engineer', ws: 'bench', bill: true, c: 'Chief Technology Officer', pool: 'direct' },
  cyber:     { name: 'Cybersecurity', noun: 'Cybersecurity Analyst', ws: 'bench', bill: true, c: 'Chief Information Security Officer', pool: 'direct' },
  data:      { name: 'Data science', noun: 'Data Scientist', ws: 'bench', bill: true, c: 'Chief Data Officer', pool: 'direct' },
  pm:        { name: 'Program management', noun: 'Program Manager', ws: 'bench', bill: true, c: 'Chief Operating Officer', pool: 'direct' },
  ba:        { name: 'Business analysis', noun: 'Business Analyst', ws: 'bench', bill: true, c: 'Chief Strategy Officer', pool: 'direct' },
  itops:     { name: 'IT operations', noun: 'Systems Administrator', ws: 'bench', bill: true, c: 'Chief Information Officer', pool: 'direct' },
  bd:        { name: 'Capture and BD', noun: 'Capture Manager', ws: 'bd', bill: false, c: 'Chief Growth Officer', pool: 'ga' },
  prop:      { name: 'Proposal', noun: 'Proposal Writer', ws: 'prop', bill: false, c: 'Chief Proposal Officer', pool: 'ga' },
  contracts: { name: 'Contracts', noun: 'Contracts Administrator', ws: 'contracts', bill: false, c: 'Chief Contracts Officer', pool: 'ga' },
  fin:       { name: 'Finance and accounting', noun: 'Accountant', ws: 'finance', bill: false, c: 'Chief Financial Officer', pool: 'ga' },
  hr:        { name: 'HR', noun: 'HR Generalist', ws: 'hr', bill: false, c: 'Chief People Officer', pool: 'ga' },
  recruit:   { name: 'Recruiting', noun: 'Recruiter', ws: 'recruit', bill: false, c: 'Chief Talent Officer', pool: 'ga' },
  legal:     { name: 'Legal', noun: 'Attorney', ws: 'contracts', bill: false, c: 'General Counsel', pool: 'ga' },
  mkt:       { name: 'Marketing', noun: 'Marketing Specialist', ws: 'bd', bill: false, c: 'Chief Marketing Officer', pool: 'ga' },
  fso:       { name: 'Facility security', noun: 'Security Officer', ws: 'ops', bill: false, c: 'Chief Security Officer', pool: 'overhead' },
  admin:     { name: 'Admin', noun: 'Office Administrator', ws: 'ops', bill: false, c: 'Chief Administrative Officer', pool: 'overhead' },
};
export const FN_IDS = Object.keys(FUNCTIONS) as FnId[];
/** Neighboring skills: a person's second competency comes from here, and cross-training picks from it. */
export const ADJACENT: Record<FnId, FnId[]> = {
  swe: ['data', 'itops', 'cyber'], cyber: ['itops', 'swe', 'fso'], data: ['swe', 'ba'], pm: ['ba', 'contracts', 'bd'], ba: ['pm', 'data'], itops: ['cyber', 'swe'],
  bd: ['prop', 'mkt', 'pm'], prop: ['bd', 'mkt'], contracts: ['legal', 'fin', 'pm'], fin: ['contracts'], hr: ['recruit', 'admin'], recruit: ['hr'],
  legal: ['contracts'], mkt: ['prop', 'bd'], fso: ['admin', 'cyber'], admin: ['hr', 'fso'],
};

export const WORKSTREAMS: Record<WsId, { name: string; desc: string }> = {
  bench:     { name: 'Bench (unassigned)', desc: 'Waiting for a contract seat. Costs money, earns nothing.' },
  bd:        { name: 'Capture and BD', desc: 'Finds and qualifies opportunities, leads pursuits, builds agency relationships.' },
  prop:      { name: 'Proposals', desc: 'Leads and writes your proposals, runs color reviews, submits on time.' },
  recruit:   { name: 'Recruiting', desc: 'More and better candidates, lower placement fees.' },
  hr:        { name: 'HR', desc: 'Keeps morale up and attrition down.' },
  contracts: { name: 'Contracts and compliance', desc: 'Lowers cure-notice risk, small CPARS boost.' },
  finance:   { name: 'Finance', desc: 'Lower indirect costs and cheaper credit.' },
  ops:       { name: 'Operations and IT', desc: 'Keeps a growing company running. Needed above 25 people.' },
};

export type ServiceDomain = 'swe' | 'cyber' | 'data' | 'pm' | 'ba' | 'itops';
export const SERVICES: Record<ServiceDomain, string[]> = {
  swe:   ['Application Modernization', 'Agile Software Development', 'Legacy System Sustainment', 'Digital Services Delivery', 'Mobile App Development', 'DevSecOps Pipeline Support'],
  cyber: ['Zero Trust Implementation', 'Security Operations Center Support', 'RMF Assessment and Authorization', 'Cyber Threat Hunting', 'Identity and Access Management', 'Vulnerability Management'],
  data:  ['Enterprise Data Analytics', 'AI and ML Pilot', 'Data Platform Engineering', 'Decision Dashboards', 'Data Governance Support', 'Geospatial Analytics'],
  pm:    ['Program Management Support', 'PMO Advisory Services', 'Acquisition Support Services', 'Strategic Planning Support', 'Change Management Support'],
  ba:    ['Business Process Reengineering', 'Requirements Analysis', 'Financial Management Support', 'Customer Experience Research', 'Grants Process Improvement'],
  itops: ['Help Desk and End-User Support', 'Network Operations', 'Cloud Hosting Operations', 'Service Desk Modernization', 'Data Center Consolidation'],
};
/** Program names buyers give their efforts; never the name of a rival or prime. */
export const PROGRAM_NAMES = ['Atlas', 'Beacon', 'Horizon', 'Pathfinder', 'Summit', 'Compass', 'Polaris', 'Trident', 'Cardinal', 'Harbor', 'Granite', 'Lighthouse', 'Frontier', 'Keel', 'Anchor', 'Cornerstone', 'Bridgeway', 'Lodestar', 'Ironwood', 'Clearwater'];
export const NAICS: Record<ServiceDomain, string> = { swe: '541511', cyber: '541519', data: '541512', pm: '541611', ba: '541611', itops: '541513' };
export const MICRO_TASKS = ['Section 508 Accessibility Audit', 'Training Workshop Delivery', 'Dashboard Prototype', 'Process Assessment', 'Data Cleanup Sprint', 'Cyber Tabletop Exercise'];
// Small and mid-size firms you bid against (the primes compete on the biggest work too).
export const RIVALS = ['Apex Mission Solutions', 'Brightline Federal', 'Copperleaf IT', 'Delta Bridge Consulting', 'Ironclad Systems', 'Keystone Digital', 'Liberty Grid', 'Meridian Ops', 'Northstar Analytics', 'Paragon Federal', 'Quantum Pathways', 'Redwood Mission IT', 'Sentinel Data Group', 'Tidewater Tech', 'Vanguard Civic', 'Willow Creek Federal'];
/** Prime names changed in v0.19.223 so none echo real companies; old saves are rewritten on load. */
export const PRIME_RENAMES: Record<string, string> = {"Lockridge Dynamics": "Halvorsen Dynamics", "Booz Ridgeway": "Corbel Ridgeway", "Leidar Systems": "Larkspur Systems", "SAIX Federal": "Saltmarsh Federal", "Northgate Solutions": "Graywater Solutions", "Peraton Hill": "Pembrook Hill", "CACIQ Group": "Cairnmoor Group", "ManTek Federal": "Merrow Federal"};
export function renamePrimes(t: string) { for (const k in PRIME_RENAMES) if (t.includes(k)) t = t.split(k).join(PRIME_RENAMES[k]); return t; }
export const PRIMES = ['Halvorsen Dynamics', 'Corbel Ridgeway', 'Larkspur Systems', 'Saltmarsh Federal', 'Graywater Solutions', 'Pembrook Hill', 'Cairnmoor Group', 'Merrow Federal'];

export const FIRST = ['Alex','Jordan','Taylor','Morgan','Casey','Riley','Avery','Quinn','Jamie','Devon','Priya','Marcus','Elena','Andre','Mei','Omar','Grace','Diego','Hannah','Kwame','Sofia','Liam','Aisha','Noah','Chloe','Raj','Tessa','Victor','Nadia','Ben','Leah','Hector','Yuki','Sam','Imani','Owen','Zara','Caleb','Rosa','Ethan'];
export const LAST = ['Nguyen','Patel','Johnson','Okafor','Garcia','Kim','Williams','Brooks','Haddad','Romero','Chen','Fischer','Morales','Bennett','Singh','Walker','Diaz','Coleman','Park','Murphy','Alvarez','Reed','Shah','Turner','Ito','Price','Hughes','Ramos','Foster','Barnes'];
export const COMPANY_PREFIX = ['Potomac','Liberty','Keystone','Meridian','Anacostia','Capitol','Ridgeline','Beacon','Patriot','Sentinel','Bluestone','Chesapeake','Granite','Summit','Arlington'];
export const COMPANY_SUFFIX = ['Solutions','Federal','Group','Consulting','Technologies','Partners','Analytics','Systems'];

export type { Look } from './looks';
export const LOOK = {
  skin: ['#f6d7bd','#eac09c','#d39b72','#b07650','#8a5637','#5e3a24'],
  hairColor: ['#1c1a19','#3a2618','#6b4126','#a8743f','#d2b27a','#9a9a98','#8a3a22'],
  hair: ['Short','Buzz','Side part','Long','Bun','Curly','Bald'],
  outfit: ['Suit','Blazer','Polo','Hoodie','Dress'],
  outfitColor: ['#1f2b44','#2b2f36','#4a5566','#6b2d3a','#2f5d50','#8a6a3a','#d9d6ce'],
};

// ---------- Buying offices: relationships are with offices, not whole departments ----------
export interface BuyingOffice { id: string; agency: string; name: string; short: string; city?: string; state?: string }
export const BUYERS: BuyingOffice[] = [
  { id: 'army.eis', agency: 'army', name: 'PEO Enterprise Information Systems', short: 'PEO EIS' },
  { id: 'army.acc', agency: 'army', name: 'Army Contracting Command, Aberdeen', short: 'ACC-APG' },
  { id: 'navy.navwar', agency: 'navy', name: 'Naval Information Warfare Systems Command', short: 'NAVWAR' },
  { id: 'navy.navsea', agency: 'navy', name: 'Naval Sea Systems Command', short: 'NAVSEA' },
  { id: 'usaf.hanscom', agency: 'usaf', name: 'AFLCMC Hanscom', short: 'AFLCMC' },
  { id: 'usaf.kessel', agency: 'usaf', name: 'Kessel Run', short: 'Kessel Run' },
  { id: 'disa.ditco', agency: 'disa', name: 'DITCO', short: 'DITCO' },
  { id: 'dhs.cisa', agency: 'dhs', name: 'Cybersecurity and Infrastructure Security Agency', short: 'CISA' },
  { id: 'dhs.uscis', agency: 'dhs', name: 'USCIS Office of IT', short: 'USCIS OIT' },
  { id: 'va.tac', agency: 'va', name: 'VA Technology Acquisition Center', short: 'VA TAC' },
  { id: 'cms.oagm', agency: 'cms', name: 'CMS Office of Acquisition and Grants Management', short: 'CMS OAGM' },
  { id: 'nih.cbiit', agency: 'nih', name: 'NCI Center for Biomedical Informatics', short: 'NCI CBIIT' },
  { id: 'nih.cit', agency: 'nih', name: 'NIH Center for IT', short: 'NIH CIT' },
  { id: 'irs.itpa', agency: 'irs', name: 'IRS IT Procurement', short: 'IRS IT' },
  { id: 'doj.fbi', agency: 'doj', name: 'FBI IT Acquisition', short: 'FBI ITAD' },
  { id: 'doj.jmd', agency: 'doj', name: 'Justice Management Division', short: 'DOJ JMD' },
  { id: 'state.irm', agency: 'state', name: 'Bureau of Information Resource Management', short: 'State IRM' },
  { id: 'nasa.gsfc', agency: 'nasa', name: 'Goddard Space Flight Center', short: 'NASA Goddard' },
  { id: 'gsa.tts', agency: 'gsa', name: 'Technology Transformation Services', short: 'GSA TTS' },
  { id: 'gsa.fas', agency: 'gsa', name: 'FAS IT Category', short: 'GSA FAS' },
  { id: 'faa.ato', agency: 'faa', name: 'FAA Air Traffic Organization', short: 'FAA ATO' },
  // regional offices: you meet these people in their own cities
  { id: 'army.redstone', agency: 'army', name: 'Army Contracting Command, Redstone Arsenal', short: 'ACC-Redstone', city: 'hsv' },
  { id: 'nasa.msfc', agency: 'nasa', name: 'Marshall Space Flight Center', short: 'NASA Marshall', city: 'hsv' },
  { id: 'usaf.ssc', agency: 'usaf', name: 'Space Systems Command', short: 'SSC', city: 'la' },
  { id: 'navy.niwcpac', agency: 'navy', name: 'Naval Information Warfare Center Pacific', short: 'NIWC Pacific', city: 'sd' },
  { id: 'navy.psns', agency: 'navy', name: 'Puget Sound Naval Shipyard', short: 'PSNS', city: 'sea' },
  { id: 'nasa.grc', agency: 'nasa', name: 'Glenn Research Center', short: 'NASA Glenn', city: 'cle' },
  { id: 'army.southcom', agency: 'army', name: 'U.S. Southern Command J6', short: 'SOUTHCOM', city: 'mia' },
  { id: 'dhs.fema2', agency: 'dhs', name: 'FEMA Region 2', short: 'FEMA R2', city: 'nyc' },
  { id: 'va.nyh', agency: 'va', name: 'VA New York Harbor Healthcare', short: 'VA NY Harbor', city: 'nyc' },
  { id: 'dla.richmond', agency: 'dla', name: 'DLA Aviation, Richmond', short: 'DLA Aviation', city: 'ric' },
  { id: 'sled.dcocp', agency: 'sled', name: 'D.C. Office of Contracting and Procurement', short: 'D.C. OCP', state: 'DC' },
  { id: 'sled.arl', agency: 'sled', name: 'Arlington County Purchasing', short: 'Arlington County', state: 'VA' },
  { id: 'sled.vita', agency: 'sled', name: 'Virginia IT Agency (VITA)', short: 'VITA', city: 'ric', state: 'VA' },
  { id: 'sled.nycoti', agency: 'sled', name: 'NYC Office of Technology and Innovation', short: 'NYC OTI', city: 'nyc', state: 'NY' },
  { id: 'sled.ohdas', agency: 'sled', name: 'Ohio Department of Administrative Services', short: 'Ohio DAS', city: 'cle', state: 'OH' },
  { id: 'sled.lacounty', agency: 'sled', name: 'Los Angeles County Internal Services', short: 'L.A. County ISD', city: 'la', state: 'CA' },
  { id: 'sled.sdcounty', agency: 'sled', name: 'San Diego County Purchasing and Contracting', short: 'San Diego County', city: 'sd', state: 'CA' },
  { id: 'sled.miamidade', agency: 'sled', name: 'Miami-Dade County Information Technology', short: 'Miami-Dade ITD', city: 'mia', state: 'FL' },
  { id: 'sled.hsv', agency: 'sled', name: 'City of Huntsville Information Technology', short: 'City of Huntsville', city: 'hsv', state: 'AL' },
  { id: 'sled.clark', agency: 'sled', name: 'Clark County Purchasing', short: 'Clark County', city: 'las', state: 'NV' },
  { id: 'sled.king', agency: 'sled', name: 'King County Information Technology', short: 'King County IT', city: 'sea', state: 'WA' },
  { id: 'usaf.nellis', agency: 'usaf', name: 'Nellis Air Force Base Contracting', short: 'Nellis AFB', city: 'las' },
];

// ---------- Socioeconomic certifications you can claim at founding ----------
export interface CertDef { id: string; name: string; full: string; rule: string }
export const CERTS: CertDef[] = [
  { id: '8(a)', name: '8(a)', full: 'SBA 8(a) Business Development', rule: 'Nine-year program. Unlocks 8(a) set-asides and sole-source awards up to $4.5M if an office knows you well.' },
  { id: 'WOSB', name: 'WOSB', full: 'Woman-owned small business', rule: 'You must own and run the company. Unlocks WOSB set-asides.' },
  { id: 'SDVOSB', name: 'SDVOSB', full: 'Service-disabled veteran-owned', rule: 'Requires a service-connected disability rating. Unlocks SDVOSB and VA Vets First set-asides.' },
  { id: 'HUBZone', name: 'HUBZone', full: 'Historically underutilized business zone', rule: 'Headquarters in a HUBZone and 35% of staff living in one. A 10% price edge on full and open bids.' },
];

// ---------- Contract vehicles ----------
export interface VehicleDef {
  id: string; name: string; owner: string; agencies: string[] | 'all'; how: 'apply' | 'onramp';
  blurb: string; minPP: number; minRep: number; cert?: string; awardees: number; slots: number;
  toPerMonth: number; toValue: [number, number]; effort: number; reviewDays: number; onrampEvery: number; windowDays: number;
}
export const VEHICLES: VehicleDef[] = [
  { id: 'mas', name: 'GSA MAS', owner: 'GSA', agencies: 'all', how: 'apply', blurb: 'The schedule everyone starts with. Thousands of holders, but agencies use it for quick task orders through eBuy.',
    minPP: 1, minRep: 10, awardees: 18000, slots: 9999, toPerMonth: 1.6, toValue: [150000, 2500000], effort: 160, reviewDays: 120, onrampEvery: 0, windowDays: 0 },
  { id: 'stars', name: '8(a) STARS III', owner: 'GSA', agencies: 'all', how: 'onramp', cert: '8(a)', blurb: 'IT services GWAC reserved for 8(a) firms. Opens periodically.',
    minPP: 2, minRep: 15, awardees: 1200, slots: 300, toPerMonth: 1.0, toValue: [500000, 8000000], effort: 220, reviewDays: 90, onrampEvery: 420, windowDays: 45 },
  { id: 'seaport', name: 'SeaPort-NxG', owner: 'Navy', agencies: ['navy'], how: 'onramp', blurb: 'The Navy services multiple-award contract. Rolling admissions about once a year.',
    minPP: 2, minRep: 20, awardees: 2400, slots: 400, toPerMonth: 0.8, toValue: [1000000, 20000000], effort: 240, reviewDays: 120, onrampEvery: 360, windowDays: 40 },
  { id: 'pacts', name: 'DHS PACTS III', owner: 'DHS', agencies: ['dhs'], how: 'onramp', blurb: 'Homeland Security professional services vehicle for small businesses.',
    minPP: 2, minRep: 20, awardees: 200, slots: 40, toPerMonth: 0.5, toValue: [800000, 12000000], effort: 220, reviewDays: 120, onrampEvery: 540, windowDays: 40 },
  { id: 'ciosp', name: 'CIO-SP4', owner: 'NIH NITAAC', agencies: 'all', how: 'onramp', blurb: 'Health IT and general IT GWAC. On-ramps are rare and fiercely protested.',
    minPP: 3, minRep: 30, awardees: 400, slots: 60, toPerMonth: 0.8, toValue: [1000000, 40000000], effort: 300, reviewDays: 180, onrampEvery: 720, windowDays: 50 },
  { id: 'oasis', name: 'OASIS+', owner: 'GSA', agencies: 'all', how: 'onramp', blurb: 'Points-based professional services vehicle with small business pools. Score high on the self-scoring table or stay out.',
    minPP: 3, minRep: 35, awardees: 1600, slots: 250, toPerMonth: 1.0, toValue: [2000000, 60000000], effort: 280, reviewDays: 150, onrampEvery: 300, windowDays: 60 },
  { id: 'rs3', name: 'Army RS3', owner: 'Army', agencies: ['army'], how: 'onramp', blurb: 'Army engineering and IT services IDIQ. Big task orders, cleared work.',
    minPP: 4, minRep: 40, awardees: 350, slots: 40, toPerMonth: 0.5, toValue: [3000000, 80000000], effort: 320, reviewDays: 150, onrampEvery: 720, windowDays: 45 },
  { id: 'sparc', name: 'CMS SPARC', owner: 'CMS', agencies: ['cms'], how: 'onramp', blurb: 'Boutique CMS digital services vehicle. About thirty holders split very large modernization work.',
    minPP: 5, minRep: 50, awardees: 30, slots: 4, toPerMonth: 0.35, toValue: [8000000, 120000000], effort: 360, reviewDays: 180, onrampEvery: 900, windowDays: 45 },
  { id: 't4ng', name: 'VA T4NG2', owner: 'VA', agencies: ['va'], how: 'onramp', blurb: 'Boutique VA technology vehicle. A few dozen holders, the largest task orders at VA.',
    minPP: 6, minRep: 55, awardees: 30, slots: 3, toPerMonth: 0.35, toValue: [10000000, 150000000], effort: 380, reviewDays: 180, onrampEvery: 1080, windowDays: 45 },
];
