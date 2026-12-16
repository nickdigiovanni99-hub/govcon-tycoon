// The position catalog: real job titles for every function and level, the way a federal contractor's
// careers page lists them. A person keeps the title they were hired under until a promotion moves them up.
import type { FnId } from './content';

export const LEVEL_IDS = ['intern', 'junior', 'mid', 'senior', 'manager', 'director', 'vp', 'svp', 'c'] as const;
type Ladder = Partial<Record<(typeof LEVEL_IDS)[number], string[]>>;

export const DEPARTMENTS: { id: string; name: string; fns: FnId[] }[] = [
  { id: 'eng', name: 'Engineering and IT', fns: ['swe', 'cyber', 'data', 'itops'] },
  { id: 'delivery', name: 'Program delivery', fns: ['pm', 'ba'] },
  { id: 'growth', name: 'Growth', fns: ['bd', 'prop', 'mkt'] },
  { id: 'corp', name: 'Corporate', fns: ['contracts', 'fin', 'legal', 'hr', 'recruit', 'fso', 'admin'] },
];

// Each function only has the levels a real federal contractor staffs. Most functions top out at VP (a VP of
// Proposals, a VP of Human Resources). Only a handful reach the C-suite: COO, CFO, CTO, CISO, Chief Growth
// Officer and General Counsel. You are the CEO.
export const LADDERS: Record<FnId, Ladder> = {
  swe: {
    intern: ['Software Engineering Intern'],
    junior: ['Software Engineer I', 'Associate Software Engineer', 'Junior Java Developer', 'Junior .NET Developer', 'Junior Front-End Developer', 'Test Automation Engineer I'],
    mid: ['Software Engineer II', 'Full-Stack Developer', 'DevSecOps Engineer', 'Java Developer', '.NET Developer', 'Cloud Developer', 'Software Test Engineer', 'Mobile Developer', 'Salesforce Developer', 'ServiceNow Developer'],
    senior: ['Senior Software Engineer', 'Senior DevSecOps Engineer', 'Lead Software Engineer', 'Technical Lead', 'Solutions Architect', 'Cloud Architect', 'Senior Full-Stack Developer'],
    manager: ['Software Engineering Manager', 'Development Team Lead', 'Principal Engineer'],
    director: ['Director of Engineering', 'Director of Solutions Architecture', 'Chief Architect'],
    vp: ['VP of Engineering', 'VP of Technology Solutions'],
    svp: ['SVP, Technology Solutions'],
    c: ['Chief Technology Officer'] },
  cyber: {
    intern: ['Cybersecurity Intern'],
    junior: ['SOC Analyst I', 'Junior Cybersecurity Analyst', 'Vulnerability Analyst', 'Security Control Assessor I'],
    mid: ['Cybersecurity Analyst', 'Information System Security Officer (ISSO)', 'SOC Analyst II', 'Security Control Assessor', 'RMF Analyst', 'Incident Responder'],
    senior: ['Senior Security Engineer', 'Information System Security Manager (ISSM)', 'Penetration Tester', 'Threat Hunter', 'Senior Incident Responder', 'Zero Trust Architect'],
    manager: ['SOC Manager', 'Cybersecurity Program Manager', 'Principal Security Engineer'],
    director: ['Director of Cybersecurity', 'Director of Cyber Operations'],
    vp: ['VP of Cybersecurity'],
    c: ['Chief Information Security Officer'] },
  data: {
    intern: ['Data Science Intern'],
    junior: ['Data Analyst', 'Junior Data Engineer', 'Reporting Analyst', 'GIS Analyst'],
    mid: ['Data Scientist', 'Data Engineer', 'Business Intelligence Developer', 'Database Administrator', 'Power BI Developer', 'Statistician'],
    senior: ['Senior Data Scientist', 'Machine Learning Engineer', 'Senior Data Engineer', 'Data Architect', 'AI Engineer'],
    manager: ['Analytics Manager', 'Data Engineering Lead', 'Principal Data Scientist'],
    director: ['Director of Data and AI', 'Director of Analytics'],
    vp: ['VP of Data and AI'] },
  itops: {
    intern: ['IT Help Desk Intern'],
    junior: ['Help Desk Technician', 'Service Desk Analyst', 'Desktop Support Technician', 'IT Specialist'],
    mid: ['Systems Administrator', 'Network Engineer', 'Windows Engineer', 'Linux Administrator', 'Tier 2 Support Specialist', 'Telecom Engineer'],
    senior: ['Senior Systems Engineer', 'Senior Cloud Engineer', 'Senior Network Engineer', 'Site Reliability Engineer', 'Infrastructure Architect'],
    manager: ['IT Operations Manager', 'Service Desk Manager', 'Network Operations Manager'],
    director: ['Director of IT Operations', 'Director of Infrastructure Services'],
    vp: ['VP of IT Services'] },
  pm: {
    intern: ['PMO Intern'],
    junior: ['Project Coordinator', 'Project Control Analyst', 'Junior Scheduler', 'PMO Analyst'],
    mid: ['Project Manager', 'Scrum Master', 'Scheduler', 'Risk Analyst', 'Configuration Manager', 'Agile Coach'],
    senior: ['Program Manager', 'Senior Project Manager', 'Task Order Lead', 'Earned Value Manager', 'Senior Scrum Master'],
    manager: ['Senior Program Manager', 'Deputy Program Manager', 'PMO Lead'],
    director: ['Director of Programs', 'Portfolio Director', 'Account Director'],
    vp: ['VP of Operations', 'VP of Program Delivery', 'VP, Defense Programs', 'VP, Civilian Programs'],
    svp: ['SVP, Operations'],
    c: ['Chief Operating Officer'] },
  ba: {
    intern: ['Business Analysis Intern'],
    junior: ['Junior Business Analyst', 'Management Analyst I', 'Technical Writer'],
    mid: ['Business Analyst', 'Requirements Analyst', 'Management Analyst', 'Process Improvement Analyst', 'Acquisition Analyst', 'Budget Analyst', 'Change Management Specialist'],
    senior: ['Senior Business Analyst', 'Product Owner', 'Senior Management Consultant', 'Senior Acquisition Specialist', 'Lean Six Sigma Black Belt'],
    manager: ['Business Analysis Practice Lead', 'Senior Product Owner'],
    director: ['Director of Mission Solutions'] },
  bd: {
    intern: ['Business Development Intern'],
    junior: ['BD Coordinator', 'Business Development Associate', 'Capture Analyst', 'Market Research Analyst', 'Pipeline Analyst'],
    mid: ['Capture Manager', 'Business Development Manager', 'Account Manager', 'Pricing Strategist', 'Competitive Intelligence Analyst', 'Teaming and Partnerships Manager'],
    senior: ['Senior Capture Manager', 'Senior Business Development Manager', 'Account Executive', 'Solutions Architect (Capture)', 'Price-to-Win Analyst'],
    manager: ['Capture Lead', 'Strategic Account Lead', 'Solutions Architecture Lead'],
    director: ['Director of Business Development', 'Director of Capture', 'Director of Strategic Accounts'],
    vp: ['VP of Business Development', 'VP of Growth', 'VP of Capture'],
    svp: ['SVP, Business Development'],
    c: ['Chief Growth Officer'] },
  prop: {
    intern: ['Proposal Intern'],
    junior: ['Proposal Coordinator', 'Proposal Specialist', 'Junior Proposal Writer', 'Desktop Publisher', 'Proposal Production Specialist'],
    mid: ['Proposal Writer', 'Proposal Manager', 'Technical Writer (Proposals)', 'Proposal Editor', 'Graphic Designer (Proposals)', 'Cost Volume Analyst', 'Pricing Analyst (Proposals)'],
    senior: ['Senior Proposal Manager', 'Senior Proposal Writer', 'Volume Lead', 'Solutions Writer', 'Cost Volume Lead', 'Senior Proposal Editor', 'Senior Graphic Designer (Proposals)'],
    manager: ['Proposal Center Manager', 'Lead Proposal Manager', 'Proposal Production Manager'],
    director: ['Director of Proposals', 'Director of Proposal Operations'],
    vp: ['VP of Proposals'] },
  mkt: {
    intern: ['Marketing Intern'],
    junior: ['Marketing Coordinator', 'Social Media Coordinator', 'Events Coordinator'],
    mid: ['Marketing Specialist', 'Graphic Designer', 'Content Writer', 'Communications Specialist', 'Web Designer'],
    senior: ['Senior Marketing Specialist', 'Content Strategist', 'Brand Manager'],
    manager: ['Marketing Manager', 'Communications Manager'],
    director: ['Director of Marketing', 'Director of Communications'],
    vp: ['VP of Marketing and Communications'] },
  contracts: {
    intern: ['Contracts Intern'],
    junior: ['Contracts Specialist I', 'Contracts Assistant', 'Subcontracts Specialist'],
    mid: ['Contracts Administrator', 'Subcontracts Administrator', 'Pricing Analyst', 'Compliance Analyst'],
    senior: ['Senior Contracts Administrator', 'Senior Pricing Analyst', 'Senior Subcontracts Manager'],
    manager: ['Contracts Manager', 'Pricing Manager'],
    director: ['Director of Contracts', 'Director of Contracts and Pricing'],
    vp: ['VP of Contracts'] },
  fin: {
    intern: ['Accounting Intern'],
    junior: ['Staff Accountant', 'Accounts Payable Specialist', 'Payroll Specialist', 'Billing Specialist'],
    mid: ['Accountant', 'Financial Analyst', 'Project Accountant', 'Revenue Accountant', 'Timekeeping Analyst'],
    senior: ['Senior Accountant', 'Cost Accountant', 'Senior Financial Analyst', 'Indirect Rates Analyst'],
    manager: ['Accounting Manager', 'Assistant Controller', 'FP&A Manager'],
    director: ['Controller', 'Director of Finance'],
    vp: ['VP of Finance'],
    c: ['Chief Financial Officer'] },
  legal: {
    junior: ['Paralegal', 'Legal Assistant'],
    mid: ['Associate Counsel', 'Contracts Attorney'],
    senior: ['Senior Counsel', 'Government Contracts Counsel'],
    director: ['Deputy General Counsel'],
    c: ['General Counsel'] },
  hr: {
    intern: ['HR Intern'],
    junior: ['HR Coordinator', 'HR Assistant', 'Onboarding Specialist'],
    mid: ['HR Generalist', 'Benefits Specialist', 'Compensation Analyst', 'HRIS Analyst', 'Employee Relations Specialist'],
    senior: ['Senior HR Business Partner', 'Senior Compensation Analyst'],
    manager: ['HR Manager', 'Benefits Manager'],
    director: ['Director of Human Resources', 'Director of People Operations'],
    vp: ['VP of Human Resources'] },
  recruit: {
    intern: ['Recruiting Intern'],
    junior: ['Recruiting Coordinator', 'Sourcer', 'Talent Acquisition Coordinator'],
    mid: ['Technical Recruiter', 'Cleared Recruiter', 'Proposal Recruiter', 'Senior Sourcer'],
    senior: ['Senior Technical Recruiter', 'Senior Cleared Recruiter'],
    manager: ['Talent Acquisition Manager', 'Recruiting Lead'],
    director: ['Director of Talent Acquisition'] },
  fso: {
    junior: ['Security Assistant', 'Security Specialist'],
    mid: ['Facility Security Officer', 'Personnel Security Specialist', 'Assistant FSO'],
    senior: ['Senior Facility Security Officer', 'Insider Threat Program Senior Official', 'Industrial Security Lead'],
    manager: ['Security Manager'],
    director: ['Director of Security'] },
  admin: {
    intern: ['Administrative Intern'],
    junior: ['Receptionist', 'Administrative Assistant', 'Office Assistant', 'Facilities Assistant'],
    mid: ['Office Administrator', 'Executive Assistant', 'Facilities Coordinator', 'Office Coordinator'],
    senior: ['Office Manager', 'Senior Executive Assistant'],
    manager: ['Facilities Manager', 'Senior Office Manager'],
    director: ['Director of Workplace Services'] },
};

export interface Position { id: string; title: string; fn: FnId; level: string }
export const POSITIONS: Position[] = Object.entries(LADDERS).flatMap(([fn, L]) =>
  LEVEL_IDS.flatMap(lv => (L[lv] || []).map((title, i) => ({ id: `${fn}.${lv}.${i}`, title, fn: fn as FnId, level: lv }))));

/** The usual title for a function and level (the first on its ladder). */
export function defaultTitle(fn: FnId, level: string) { return (LADDERS[fn]?.[level as 'mid'] || [])[0] || ''; }
export function titlesFor(fn: FnId, level: string) { return LADDERS[fn]?.[level as 'mid'] || []; }
/** Levels this function actually staffs, lowest first. */
export function levelsFor(fn: FnId) { return LEVEL_IDS.filter(l => (LADDERS[fn]?.[l] || []).length); }
/** The next level up that this function staffs (skipping levels it has no title for), or null at the top. */
export function nextLevel(level: string, fn?: FnId) {
  const ids = fn ? levelsFor(fn) : [...LEVEL_IDS]; const i = LEVEL_IDS.indexOf(level as 'mid');
  return ids.find(l => LEVEL_IDS.indexOf(l) > i) || null;
}
/** The closest level this function staffs, at or below the asked level (or its lowest). */
export function fitLevel(fn: FnId, level: string) {
  const ids = levelsFor(fn), i = LEVEL_IDS.indexOf(level as 'mid'); let best = ids[0];
  for (const l of ids) if (LEVEL_IDS.indexOf(l) <= i) best = l; return best;
}
