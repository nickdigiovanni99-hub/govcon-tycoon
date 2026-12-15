// GovCon Tycoon: static game data
const GAME_START = new Date(2027, 0, 4); // Monday, Jan 4 2027

const BACKGROUNDS = [
  { id: 'finance', name: 'Finance', sub: 'Ex-investment banker', cash: 250000, rep: 5, contacts: 2,
    skills: { bd: 2, prop: 1, tech: 1, fin: 5, lead: 3 }, perk: 'Lower indirect rates and cheaper acquisitions',
    blurb: 'You left a bank with a fat savings account and a spreadsheet for everything. You know money. You know nobody in government.' },
  { id: 'capture', name: 'Capture and proposals', sub: 'Proposal manager at a big prime', cash: 60000, rep: 15, contacts: 6,
    skills: { bd: 4, prop: 5, tech: 2, fin: 1, lead: 2 }, perk: 'Proposals progress 40% faster',
    blurb: 'You have written a hundred winning volumes for someone else. Time to write them for yourself.' },
  { id: 'co', name: 'Contracting officer', sub: 'Former federal CO', cash: 80000, rep: 20, contacts: 10,
    skills: { bd: 2, prop: 3, tech: 1, fin: 2, lead: 2 }, perk: '+8% win chance, you know the FAR cold',
    blurb: 'Twelve years on the government side of the table. You know exactly how evaluators read a proposal.' },
  { id: 'military', name: 'Military officer', sub: 'Service-disabled veteran', cash: 70000, rep: 15, contacts: 8,
    skills: { bd: 2, prop: 1, tech: 2, fin: 1, lead: 5 }, perk: 'Secret clearance and SDVOSB set-aside eligibility',
    blurb: 'Twenty years leading soldiers. You hold a clearance and qualify for SDVOSB set-asides.' },
  { id: 'engineer', name: 'Software engineer', sub: 'Senior dev at a tech firm', cash: 120000, rep: 5, contacts: 3,
    skills: { bd: 1, prop: 1, tech: 5, fin: 1, lead: 2 }, perk: 'Delivers technical work at double speed',
    blurb: 'You can build anything. Convincing a contracting officer to let you is the hard part.' },
  { id: 'grad', name: 'Fresh graduate', sub: 'Hard mode', cash: 15000, rep: 0, contacts: 1,
    skills: { bd: 1, prop: 1, tech: 1, fin: 1, lead: 1 }, perk: '120 max energy and skills grow twice as fast',
    blurb: 'A degree, a laptop and boundless energy. Nothing else.' },
];

const SKILL_NAMES = { bd: 'Business development', prop: 'Proposals', tech: 'Technical', fin: 'Finance', lead: 'Leadership' };

const AGENCIES = [
  { id: 'army', name: 'U.S. Army', color: '#5b6b3a' },
  { id: 'navy', name: 'U.S. Navy', color: '#1d3a6b' },
  { id: 'usaf', name: 'U.S. Air Force', color: '#2f5fa8' },
  { id: 'disa', name: 'DISA', color: '#3b4f7a' },
  { id: 'dhs', name: 'Homeland Security', color: '#24527a' },
  { id: 'va', name: 'Veterans Affairs', color: '#7a2f2f' },
  { id: 'cms', name: 'CMS', color: '#2b7a78' },
  { id: 'nih', name: 'NIH', color: '#2a6f97' },
  { id: 'irs', name: 'IRS', color: '#3d5a40' },
  { id: 'doj', name: 'Justice', color: '#5a4a2f' },
  { id: 'state', name: 'State', color: '#3a3f7a' },
  { id: 'nasa', name: 'NASA', color: '#0b3d91' },
  { id: 'gsa', name: 'GSA', color: '#6b4c9a' },
  { id: 'faa', name: 'FAA', color: '#2c5f6f' },
];

// 16 functions, pay multiplier, default workstream, whether billable on contracts
const FUNCTIONS = {
  swe:       { name: 'Software engineering', noun: 'Software Engineer', mult: 1.15, ws: 'bench', bill: true, c: 'Chief Technology Officer' },
  cyber:     { name: 'Cybersecurity', noun: 'Cybersecurity Analyst', mult: 1.15, ws: 'bench', bill: true, c: 'Chief Information Security Officer' },
  data:      { name: 'Data science', noun: 'Data Scientist', mult: 1.15, ws: 'bench', bill: true, c: 'Chief Data Officer' },
  pm:        { name: 'Program management', noun: 'Program Manager', mult: 1.05, ws: 'bench', bill: true, c: 'Chief Operating Officer' },
  ba:        { name: 'Business analysis', noun: 'Business Analyst', mult: 0.95, ws: 'bench', bill: true, c: 'Chief Strategy Officer' },
  itops:     { name: 'IT operations', noun: 'Systems Administrator', mult: 0.95, ws: 'bench', bill: true, c: 'Chief Information Officer' },
  bd:        { name: 'Capture and BD', noun: 'Capture Manager', mult: 1.10, ws: 'bd', bill: false, c: 'Chief Growth Officer' },
  prop:      { name: 'Proposal', noun: 'Proposal Writer', mult: 0.95, ws: 'prop', bill: false, c: 'Chief Proposal Officer' },
  contracts: { name: 'Contracts', noun: 'Contracts Administrator', mult: 1.00, ws: 'contracts', bill: false, c: 'Chief Contracts Officer' },
  fin:       { name: 'Finance and accounting', noun: 'Accountant', mult: 1.00, ws: 'finance', bill: false, c: 'Chief Financial Officer' },
  hr:        { name: 'HR', noun: 'HR Generalist', mult: 0.90, ws: 'hr', bill: false, c: 'Chief People Officer' },
  recruit:   { name: 'Recruiting', noun: 'Recruiter', mult: 0.85, ws: 'recruit', bill: false, c: 'Chief Talent Officer' },
  legal:     { name: 'Legal', noun: 'Attorney', mult: 1.25, ws: 'contracts', bill: false, c: 'General Counsel' },
  mkt:       { name: 'Marketing', noun: 'Marketing Specialist', mult: 0.90, ws: 'bd', bill: false, c: 'Chief Marketing Officer' },
  fso:       { name: 'Facility security', noun: 'Security Officer', mult: 0.90, ws: 'ops', bill: false, c: 'Chief Security Officer' },
  admin:     { name: 'Admin', noun: 'Office Administrator', mult: 0.75, ws: 'ops', bill: false, c: 'Chief Administrative Officer' },
};

const LEVELS = [
  { id: 'intern',   name: 'Intern',    min: 40000,  max: 40000,  out: 0.35, rep: 0,  skill: [1, 2] },
  { id: 'junior',   name: 'Junior',    min: 65000,  max: 85000,  out: 0.7,  rep: 0,  skill: [2, 4] },
  { id: 'mid',      name: 'Mid-level', min: 85000,  max: 115000, out: 1.0,  rep: 0,  skill: [3, 6] },
  { id: 'senior',   name: 'Senior',    min: 115000, max: 150000, out: 1.4,  rep: 10, skill: [5, 8] },
  { id: 'manager',  name: 'Manager',   min: 135000, max: 175000, out: 1.7,  rep: 20, skill: [5, 8] },
  { id: 'director', name: 'Director',  min: 165000, max: 220000, out: 2.1,  rep: 35, skill: [6, 9] },
  { id: 'svp',      name: 'Senior VP', min: 230000, max: 320000, out: 2.6,  rep: 55, skill: [7, 10] },
  { id: 'c',        name: 'C-suite',   min: 280000, max: 450000, out: 3.0,  rep: 70, skill: [8, 10] },
];

const WORKSTREAMS = {
  bench:     { name: 'Bench (unassigned)', desc: 'Waiting for a contract seat. Costs money, earns nothing.' },
  bd:        { name: 'Business development', desc: 'Finds bids every day and builds agency relationships.' },
  prop:      { name: 'Capture and proposals', desc: 'Writes your open proposals automatically.' },
  recruit:   { name: 'Recruiting', desc: 'More and better candidates in the hiring market.' },
  hr:        { name: 'HR', desc: 'Keeps morale up and attrition down.' },
  contracts: { name: 'Contracts and compliance', desc: 'Lowers cure-notice risk, small CPARS boost.' },
  finance:   { name: 'Finance', desc: 'Lower indirect rates, so every contract earns more margin.' },
  ops:       { name: 'Operations and IT', desc: 'Keeps a growing company running. Needed above 25 people.' },
};

const OFFICES = [
  { id: 'home',  name: 'Home office',           rent: 0,      seats: 0,   desc: 'Your kitchen table. Only remote hires.' },
  { id: 'cowork',name: 'Coworking hot desks',   rent: 2700,   seats: 6,   desc: 'Six hot desks and a bookable meeting room.' },
  { id: 'suite', name: 'Small office suite',    rent: 9000,   seats: 15,  desc: 'Your own door, private offices and a conference room.' },
  { id: 'floor', name: 'Corporate floor',       rent: 38000,  seats: 60,  desc: 'A full floor with a break room and training room.' },
  { id: 'hq',    name: 'Headquarters building', rent: 160000, seats: 250, desc: 'Your name on the building. Executive suite and SCIF.' },
];

const TIERS = {
  micro: { name: 'Micro-purchase',   effort: 40,  bonus: 20, reqPP: 0, months: [1, 2],   val: [3000, 10000] },
  sub:   { name: 'Subcontract',      effort: 70,  bonus: 8, reqPP: 0, months: [12, 12], val: [60000, 400000] },
  sb:    { name: 'Small business set-aside', effort: 140, bonus: 0, reqPP: 1, months: [36, 60], val: [500000, 8000000] },
  socio: { name: 'Socioeconomic set-aside',  effort: 140, bonus: 4, reqPP: 1, months: [60, 60], val: [500000, 15000000] },
  fo:    { name: 'Full and open',    effort: 300, bonus: -12, reqPP: 3, months: [60, 60], val: [10000000, 120000000] },
};

const SERVICES = {
  swe:   ['Application Modernization', 'Agile Software Development', 'Legacy System Sustainment', 'Digital Services Delivery'],
  cyber: ['Zero Trust Implementation', 'Security Operations Center Support', 'RMF Assessment and Authorization', 'Cyber Threat Hunting'],
  data:  ['Enterprise Data Analytics', 'AI and ML Pilot', 'Data Platform Engineering', 'Decision Dashboards'],
  pm:    ['Program Management Support', 'PMO Advisory Services', 'Acquisition Support Services'],
  ba:    ['Business Process Reengineering', 'Requirements Analysis', 'Financial Management Support'],
  itops: ['Help Desk and End-User Support', 'Network Operations', 'Cloud Hosting Operations'],
};
const MICRO_TASKS = ['Section 508 Accessibility Audit', 'Training Workshop Delivery', 'Dashboard Prototype', 'Process Assessment', 'Data Cleanup Sprint', 'Cyber Tabletop Exercise'];
const PRIMES = ['Lockridge Dynamics', 'Booz Ridgeway', 'Leidar Systems', 'SAIX Federal', 'Northgate Solutions', 'Peraton Hill', 'CACIQ Group', 'ManTek Federal'];

const FIRST = ['Alex','Jordan','Taylor','Morgan','Casey','Riley','Avery','Quinn','Jamie','Devon','Priya','Marcus','Elena','Andre','Mei','Omar','Grace','Diego','Hannah','Kwame','Sofia','Liam','Aisha','Noah','Chloe','Raj','Tessa','Victor','Nadia','Ben','Leah','Hector','Yuki','Sam','Imani','Owen','Zara','Caleb','Rosa','Ethan'];
const LAST = ['Nguyen','Patel','Johnson','Okafor','Garcia','Kim','Williams','Brooks','Haddad','Romero','Chen','Fischer','Morales','Bennett','Singh','Walker','Diaz','Coleman','Park','Murphy','Alvarez','Reed','Shah','Turner','Ito','Price','Hughes','Ramos','Foster','Barnes'];
const COMPANY_PREFIX = ['Potomac','Liberty','Keystone','Meridian','Anacostia','Capitol','Ridgeline','Beacon','Patriot','Sentinel','Bluestone','Chesapeake','Granite','Summit','Arlington'];
const COMPANY_SUFFIX = ['Solutions','Federal','Group','Consulting','Technologies','Partners','Analytics','Systems'];

const LOOK = {
  skin: ['#f6d7bd','#eac09c','#d39b72','#b07650','#8a5637','#5e3a24'],
  hairColor: ['#1c1a19','#4a2f1d','#7b4a24','#c79a4f','#a8a8a8','#b5412c','#2f3e7a'],
  hair: ['Short','Buzz','Side part','Long','Bun','Curly','Bald'],
  outfit: ['Suit','Blazer','Polo','Hoodie','Dress'],
  outfitColor: ['#1f2b44','#3c4a5c','#6b2d3a','#2f5d50','#8a6a3a','#e6e3dc','#4b3f72'],
};

const ACHIEVEMENTS = [
  { id: 'sam',      name: 'Open for business', how: 'Register your company in SAM', test: s => s.registered },
  { id: 'firstbid', name: 'First bid',         how: 'Submit your first proposal', test: s => s.stats.bids >= 1 },
  { id: 'firstwin', name: 'Ink on paper',      how: 'Win your first contract', test: s => s.stats.wins >= 1 },
  { id: 'gymrat',   name: 'Gym rat',           how: 'Work out 10 times', test: s => s.stats.workouts >= 10 },
  { id: 'payroll',  name: 'Payroll',           how: 'Make your first hire', test: s => s.employees.length >= 1 },
  { id: 'office',   name: 'Corner office',     how: 'Lease a real office', test: s => ['suite','floor','hq'].includes(s.office) },
  { id: 'six',      name: 'Six figures',       how: 'Reach $100k trailing revenue', test: s => ttm(s) >= 100000 },
  { id: 'exc',      name: 'Exceptional',       how: 'Earn an Exceptional CPARS', test: s => s.stats.exceptional >= 1 },
  { id: 'seven',    name: 'Seven figures',     how: 'Reach $1M trailing revenue', test: s => ttm(s) >= 1000000 },
  { id: 'deal',     name: 'Deal maker',        how: 'Acquire a company', test: s => s.stats.acquisitions >= 1 },
  { id: 'hundred',  name: 'Hundred club',      how: 'Reach 100 employees', test: s => s.employees.length >= 100 },
];
