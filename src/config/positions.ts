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

// Every function staffs a full ladder, from interns and juniors to executives, with the titles a federal
// contractor's careers page uses. The C-suite: COO (program management), CFO, CTO (software), CIO (IT operations),
// CISO (cyber), Chief AI Officer (data), CMO (marketing), Chief People Officer (HR), Chief Growth, Revenue and
// Strategy Officers (capture and BD), and General Counsel (legal). You are the CEO. Proposals top out at an SVP
// of Capture and Proposals; there is no chief proposal officer.
export const LADDERS: Record<FnId, Ladder> = {
  swe: {
    intern: ['Software Engineering Intern', 'Software Development Intern'],
    junior: ['Software Engineer I', 'Associate Software Engineer', 'Junior Java Developer', 'Junior .NET Developer', 'Junior Front-End Developer', 'Test Automation Engineer I', 'Junior Developer', 'Associate QA Analyst'],
    mid: ['Software Engineer II', 'Full-Stack Developer', 'DevSecOps Engineer', 'Java Developer', '.NET Developer', 'Cloud Developer', 'Software Test Engineer', 'Mobile Developer', 'Salesforce Developer', 'ServiceNow Developer', 'Accessibility (508) Developer'],
    senior: ['Senior Software Engineer', 'Senior DevSecOps Engineer', 'Lead Software Engineer', 'Technical Lead', 'Solutions Architect', 'Cloud Architect', 'Senior Full-Stack Developer'],
    manager: ['Software Engineering Manager', 'Development Team Lead', 'Principal Engineer', 'QA Manager'],
    director: ['Director of Engineering', 'Director of Solutions Architecture', 'Chief Architect'],
    vp: ['VP of Engineering', 'VP of Technology Solutions'],
    svp: ['SVP, Technology Solutions', 'SVP of Technology', 'SVP, Engineering'],
    c: ['Chief Technology Officer'] },
  cyber: {
    intern: ['Cybersecurity Intern'],
    junior: ['SOC Analyst I', 'Junior Cybersecurity Analyst', 'Vulnerability Analyst', 'Security Control Assessor I', 'Cyber Defense Analyst I', 'Security Operations Technician'],
    mid: ['Cybersecurity Analyst', 'Information System Security Officer (ISSO)', 'SOC Analyst II', 'Security Control Assessor', 'RMF Analyst', 'Incident Responder'],
    senior: ['Senior Security Engineer', 'Information System Security Manager (ISSM)', 'Penetration Tester', 'Threat Hunter', 'Senior Incident Responder', 'Zero Trust Architect'],
    manager: ['SOC Manager', 'Security Operations Manager', 'Cybersecurity Program Manager', 'Principal Security Engineer'],
    director: ['Director of Cybersecurity', 'Director of Cyber Operations'],
    vp: ['VP of Cybersecurity'],
    svp: ['SVP, Cyber Solutions'],
    c: ['Chief Information Security Officer'] },
  data: {
    intern: ['Data Science Intern', 'Data Analytics Intern'],
    junior: ['Data Analyst', 'Junior Data Engineer', 'Reporting Analyst', 'GIS Analyst', 'Junior Data Analyst', 'Data Quality Analyst'],
    mid: ['Data Scientist', 'Data Engineer', 'Business Intelligence Developer', 'Database Administrator', 'Power BI Developer', 'Statistician'],
    senior: ['Senior Data Scientist', 'Machine Learning Engineer', 'Senior Data Engineer', 'Data Architect', 'AI Engineer'],
    manager: ['Analytics Manager', 'Data Engineering Lead', 'Principal Data Scientist'],
    director: ['Director of Data and AI', 'Director of Analytics'],
    vp: ['VP of Data and AI'],
    svp: ['SVP, Data and AI'],
    c: ['Chief AI Officer', 'Chief Data Officer'] },
  itops: {
    intern: ['IT Help Desk Intern'],
    junior: ['Help Desk Technician', 'Service Desk Analyst', 'Desktop Support Technician', 'IT Specialist', 'IT Support Associate', 'NOC Technician', 'Tier 1 Support Technician'],
    mid: ['Systems Administrator', 'Network Engineer', 'Windows Engineer', 'Linux Administrator', 'Tier 2 Support Specialist', 'Telecom Engineer'],
    senior: ['Senior Systems Engineer', 'Senior Cloud Engineer', 'Senior Network Engineer', 'Site Reliability Engineer', 'Infrastructure Architect', 'Tier 3 Support Engineer'],
    manager: ['IT Manager', 'IT Operations Manager', 'Service Desk Manager', 'Network Operations Manager'],
    director: ['Director of IT Operations', 'Director of Infrastructure Services'],
    vp: ['VP of IT Services', 'VP of Information Technology'],
    svp: ['SVP, Enterprise IT'],
    c: ['Chief Information Officer'] },
  pm: {
    intern: ['PMO Intern', 'Project Management Intern'],
    junior: ['Project Coordinator', 'Project Control Analyst', 'Junior Scheduler', 'PMO Analyst', 'Associate Project Manager', 'Program Analyst', 'Project Administrator'],
    mid: ['Project Manager', 'Scrum Master', 'Scheduler', 'Risk Analyst', 'Configuration Manager', 'Agile Coach', 'Program Control Analyst', 'Quality Assurance Specialist', 'Transition Manager'],
    senior: ['Program Manager', 'Senior Project Manager', 'Task Order Lead', 'Earned Value Manager', 'Senior Scrum Master', 'Senior Program Control Analyst', 'Quality Manager'],
    manager: ['Senior Program Manager', 'Deputy Program Manager', 'PMO Lead', 'Program Management Office Manager', 'Delivery Manager'],
    director: ['Director of Programs', 'Portfolio Director', 'Account Director', 'Director of Operations', 'Director of Delivery Excellence'],
    vp: ['VP of Operations', 'VP of Program Delivery', 'VP, Defense Programs', 'VP, Civilian Programs', 'VP of Delivery Excellence'],
    svp: ['SVP, Operations', 'SVP of Delivery', 'SVP, Defense Programs', 'SVP, Civilian Programs'],
    c: ['Chief Operating Officer', 'President and Chief Operating Officer'] },
  ba: {
    intern: ['Business Analysis Intern'],
    junior: ['Junior Business Analyst', 'Management Analyst I', 'Technical Writer', 'Associate Business Analyst', 'Junior Management Consultant'],
    mid: ['Business Analyst', 'Requirements Analyst', 'Management Analyst', 'Process Improvement Analyst', 'Acquisition Analyst', 'Budget Analyst', 'Change Management Specialist'],
    senior: ['Senior Business Analyst', 'Product Owner', 'Senior Management Consultant', 'Senior Acquisition Specialist', 'Lean Six Sigma Black Belt'],
    manager: ['Business Analysis Practice Lead', 'Senior Product Owner', 'Management Consulting Manager'],
    director: ['Director of Mission Solutions', 'Director of Management Consulting', 'Director of Business Transformation'],
    vp: ['VP of Mission Solutions', 'VP of Management Consulting'],
    svp: ['SVP, Mission Solutions'] },
  bd: {
    intern: ['Business Development Intern'],
    junior: ['BD Coordinator', 'Business Development Associate', 'Capture Analyst', 'Market Research Analyst', 'Pipeline Analyst', 'Strategy Analyst', 'Sales Operations Associate'],
    mid: ['Capture Manager', 'Business Development Manager', 'Account Manager', 'Pricing Strategist', 'Competitive Intelligence Analyst', 'Teaming and Partnerships Manager'],
    senior: ['Senior Capture Manager', 'Senior Business Development Manager', 'Account Executive', 'Solutions Architect (Capture)', 'Price-to-Win Analyst'],
    manager: ['Capture Lead', 'Strategic Account Lead', 'Solutions Architecture Lead', 'Business Development Lead', 'Market Intelligence Manager'],
    director: ['Director of Business Development', 'Director of Capture', 'Director of Strategic Accounts', 'Director of Strategy', 'Director of Market Intelligence'],
    vp: ['VP of Business Development', 'VP of Growth', 'VP of Capture', 'VP of Strategy', 'VP, Strategic Accounts'],
    svp: ['SVP, Business Development', 'SVP of Growth', 'SVP, Strategy'],
    c: ['Chief Growth Officer', 'Chief Revenue Officer', 'Chief Strategy Officer'] },
  prop: {
    intern: ['Proposal Intern'],
    junior: ['Proposal Coordinator', 'Proposal Specialist', 'Junior Proposal Writer', 'Desktop Publisher', 'Proposal Production Specialist'],
    mid: ['Proposal Writer', 'Proposal Manager', 'Technical Writer (Proposals)', 'Proposal Editor', 'Graphic Designer (Proposals)', 'Cost Volume Analyst', 'Pricing Analyst (Proposals)'],
    senior: ['Senior Proposal Manager', 'Senior Proposal Writer', 'Volume Lead', 'Solutions Writer', 'Cost Volume Lead', 'Senior Proposal Editor', 'Senior Graphic Designer (Proposals)'],
    manager: ['Proposal Center Manager', 'Lead Proposal Manager', 'Proposal Production Manager'],
    director: ['Director of Proposals', 'Director of Proposal Operations'],
    vp: ['VP of Proposals', 'VP of Capture and Proposals'],
    svp: ['SVP of Capture and Proposals'] },
  mkt: {
    intern: ['Marketing Intern', 'Communications Intern'],
    junior: ['Marketing Coordinator', 'Social Media Coordinator', 'Events Coordinator', 'Communications Coordinator', 'Marketing Associate', 'Digital Marketing Associate'],
    mid: ['Marketing Specialist', 'Graphic Designer', 'Content Writer', 'Communications Specialist', 'Web Designer', 'Digital Marketing Specialist', 'Public Relations Specialist'],
    senior: ['Senior Marketing Specialist', 'Content Strategist', 'Brand Manager', 'Senior Communications Specialist', 'Senior Graphic Designer'],
    manager: ['Marketing Manager', 'Communications Manager', 'Digital Marketing Manager', 'Events Manager'],
    director: ['Director of Marketing', 'Director of Communications', 'Director of Brand'],
    vp: ['VP of Marketing and Communications', 'VP of Brand'],
    svp: ['SVP, Marketing'],
    c: ['Chief Marketing Officer'] },
  contracts: {
    intern: ['Contracts Intern'],
    junior: ['Contracts Specialist I', 'Contracts Assistant', 'Subcontracts Specialist', 'Contracts Coordinator'],
    mid: ['Contracts Administrator', 'Subcontracts Administrator', 'Pricing Analyst', 'Compliance Analyst', 'Small Business Liaison Officer'],
    senior: ['Senior Contracts Administrator', 'Senior Pricing Analyst', 'Senior Subcontracts Manager', 'Senior Compliance Analyst'],
    manager: ['Contracts Manager', 'Pricing Manager', 'Subcontracts Manager', 'Compliance Manager'],
    director: ['Director of Contracts', 'Director of Contracts and Pricing', 'Director of Compliance'],
    vp: ['VP of Contracts', 'VP of Contracts and Compliance'],
    svp: ['SVP, Contracts'] },
  fin: {
    intern: ['Accounting Intern', 'Finance Intern'],
    junior: ['Staff Accountant', 'Accounts Payable Specialist', 'Payroll Specialist', 'Billing Specialist', 'Junior Accountant', 'Accounts Receivable Specialist', 'Finance Associate'],
    mid: ['Accountant', 'Financial Analyst', 'Project Accountant', 'Revenue Accountant', 'Timekeeping Analyst', 'Payroll Administrator', 'Billing Analyst'],
    senior: ['Senior Accountant', 'Cost Accountant', 'Senior Financial Analyst', 'Indirect Rates Analyst', 'Senior Cost Accountant', 'Senior Revenue Accountant'],
    manager: ['Accounting Manager', 'Assistant Controller', 'FP&A Manager', 'Payroll Manager', 'Billing Manager'],
    director: ['Controller', 'Director of Finance', 'Director of FP&A', 'Director of Accounting'],
    vp: ['VP of Finance', 'VP, Corporate Controller'],
    svp: ['SVP of Finance'],
    c: ['Chief Financial Officer'] },
  legal: {
    intern: ['Legal Intern'],
    junior: ['Paralegal', 'Legal Assistant'],
    mid: ['Associate Counsel', 'Contracts Attorney'],
    senior: ['Senior Counsel', 'Government Contracts Counsel'],
    manager: ['Managing Counsel', 'Legal Operations Manager'],
    director: ['Deputy General Counsel', 'Director of Legal Affairs'],
    vp: ['VP and Associate General Counsel'],
    svp: ['SVP and Deputy General Counsel'],
    c: ['General Counsel', 'Chief Legal Officer'] },
  hr: {
    intern: ['HR Intern'],
    junior: ['HR Coordinator', 'HR Assistant', 'Onboarding Specialist', 'People Operations Coordinator', 'HR Associate'],
    mid: ['HR Generalist', 'Benefits Specialist', 'Compensation Analyst', 'HRIS Analyst', 'Employee Relations Specialist', 'People Operations Specialist', 'Learning and Development Specialist'],
    senior: ['Senior HR Business Partner', 'Senior Compensation Analyst', 'Senior HR Generalist', 'Senior Benefits Specialist'],
    manager: ['HR Manager', 'Benefits Manager', 'People Operations Manager', 'Learning and Development Manager', 'Compensation Manager'],
    director: ['Director of Human Resources', 'Director of People Operations', 'Director of Total Rewards'],
    vp: ['VP of Human Resources', 'VP of People'],
    svp: ['SVP of Talent'],
    c: ['Chief People Officer', 'Chief Human Resources Officer'] },
  recruit: {
    intern: ['Recruiting Intern'],
    junior: ['Recruiting Coordinator', 'Sourcer', 'Talent Acquisition Coordinator', 'Recruiting Assistant', 'Associate Recruiter'],
    mid: ['Technical Recruiter', 'Cleared Recruiter', 'Proposal Recruiter', 'Senior Sourcer', 'Corporate Recruiter', 'Recruiter'],
    senior: ['Senior Technical Recruiter', 'Senior Cleared Recruiter', 'Lead Recruiter'],
    manager: ['Talent Acquisition Manager', 'Recruiting Lead', 'Recruiting Manager', 'Sourcing Manager'],
    director: ['Director of Talent Acquisition', 'Director of Recruiting'],
    vp: ['VP of Talent Acquisition'] },
  fso: {
    intern: ['Security Intern'],
    junior: ['Security Assistant', 'Security Specialist'],
    mid: ['Facility Security Officer', 'Personnel Security Specialist', 'Assistant FSO'],
    senior: ['Senior Facility Security Officer', 'Insider Threat Program Senior Official', 'Industrial Security Lead'],
    manager: ['Security Manager', 'Industrial Security Manager'],
    director: ['Director of Security'],
    vp: ['VP of Security'] },
  admin: {
    intern: ['Administrative Intern'],
    junior: ['Receptionist', 'Administrative Assistant', 'Office Assistant', 'Facilities Assistant', 'Front Desk Coordinator', 'Mailroom Clerk', 'Office Services Assistant'],
    mid: ['Office Administrator', 'Executive Assistant', 'Facilities Coordinator', 'Office Coordinator', 'Office Services Coordinator'],
    senior: ['Office Manager', 'Senior Executive Assistant', 'Executive Assistant to the CEO'],
    manager: ['Facilities Manager', 'Senior Office Manager', 'Workplace Experience Manager'],
    director: ['Director of Workplace Services', 'Director of Administration', 'Chief of Staff'],
    vp: ['VP of Corporate Services'] },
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
