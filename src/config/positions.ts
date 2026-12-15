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

export const LADDERS: Record<FnId, Ladder> = {
  swe: { intern: ['Software Engineering Intern'], junior: ['Software Engineer I', 'Junior Developer'], mid: ['Software Engineer II', 'Full-Stack Developer', 'DevSecOps Engineer'],
    senior: ['Senior Software Engineer', 'Lead Developer', 'Solutions Architect'], manager: ['Engineering Manager'], director: ['Director of Engineering'],
    vp: ['VP of Engineering'], svp: ['SVP, Technology'], c: ['Chief Technology Officer'] },
  cyber: { intern: ['Cybersecurity Intern'], junior: ['SOC Analyst I'], mid: ['Cybersecurity Analyst', 'Information System Security Officer'],
    senior: ['Senior Security Engineer', 'Penetration Tester', 'Information System Security Manager'], manager: ['SOC Manager'], director: ['Director of Cybersecurity'],
    vp: ['VP of Cyber Operations'], svp: ['SVP, Cyber'], c: ['Chief Information Security Officer'] },
  data: { intern: ['Data Science Intern'], junior: ['Data Analyst'], mid: ['Data Scientist', 'Data Engineer'], senior: ['Senior Data Scientist', 'Machine Learning Engineer'],
    manager: ['Analytics Manager'], director: ['Director of Data and AI'], vp: ['VP of Data and AI'], svp: ['SVP, Data and Analytics'], c: ['Chief Data Officer'] },
  itops: { intern: ['IT Help Desk Intern'], junior: ['Help Desk Technician', 'IT Specialist'], mid: ['Systems Administrator', 'Network Engineer'],
    senior: ['Senior Cloud Engineer', 'Senior Network Engineer'], manager: ['IT Operations Manager'], director: ['Director of IT Operations'],
    vp: ['VP of IT Services'], svp: ['SVP, Infrastructure'], c: ['Chief Information Officer'] },
  pm: { intern: ['PMO Intern'], junior: ['Project Coordinator'], mid: ['Project Manager', 'Scrum Master'], senior: ['Program Manager', 'Senior Project Manager'],
    manager: ['Senior Program Manager', 'Deputy Program Manager'], director: ['Director of Programs'], vp: ['VP of Delivery', 'VP of Operations'],
    svp: ['SVP, Federal Delivery'], c: ['Chief Operating Officer'] },
  ba: { intern: ['Business Analysis Intern'], junior: ['Junior Business Analyst'], mid: ['Business Analyst', 'Requirements Analyst'], senior: ['Senior Business Analyst', 'Product Owner'],
    manager: ['Business Analysis Manager'], director: ['Director of Mission Strategy'], vp: ['VP of Strategy'], svp: ['SVP, Strategy'], c: ['Chief Strategy Officer'] },
  bd: { intern: ['Business Development Intern'], junior: ['BD Coordinator'], mid: ['Capture Manager', 'Business Development Manager'], senior: ['Senior Capture Manager', 'Account Executive'],
    manager: ['Capture Lead'], director: ['Director of Business Development', 'Capture Director'], vp: ['VP of Business Development', 'VP of Capture'],
    svp: ['SVP, Growth'], c: ['Chief Growth Officer'] },
  prop: { intern: ['Proposal Intern'], junior: ['Proposal Coordinator'], mid: ['Proposal Writer', 'Proposal Manager'], senior: ['Senior Proposal Manager', 'Volume Lead'],
    manager: ['Proposal Center Manager'], director: ['Director of Proposals'], vp: ['VP of Proposal Operations'], svp: ['SVP, Capture and Proposals'], c: ['Chief Proposal Officer'] },
  mkt: { intern: ['Marketing Intern'], junior: ['Marketing Coordinator'], mid: ['Marketing Specialist', 'Graphic Designer'], senior: ['Senior Marketing Specialist', 'Content Strategist'],
    manager: ['Marketing Manager'], director: ['Director of Marketing'], vp: ['VP of Marketing'], svp: ['SVP, Marketing and Communications'], c: ['Chief Marketing Officer'] },
  contracts: { intern: ['Contracts Intern'], junior: ['Contracts Specialist I'], mid: ['Contracts Administrator', 'Subcontracts Administrator'], senior: ['Senior Contracts Administrator', 'Pricing Analyst'],
    manager: ['Contracts Manager'], director: ['Director of Contracts'], vp: ['VP of Contracts'], svp: ['SVP, Contracts and Pricing'], c: ['Chief Contracts Officer'] },
  fin: { intern: ['Accounting Intern'], junior: ['Staff Accountant', 'Accounts Payable Specialist'], mid: ['Accountant', 'Billing Specialist', 'Financial Analyst'],
    senior: ['Senior Accountant', 'Cost Accountant'], manager: ['Controller'], director: ['Director of Finance'], vp: ['VP of Finance'], svp: ['SVP, Finance'], c: ['Chief Financial Officer'] },
  legal: { intern: ['Legal Intern'], junior: ['Paralegal'], mid: ['Associate Counsel'], senior: ['Senior Counsel', 'Government Contracts Counsel'], manager: ['Managing Counsel'],
    director: ['Deputy General Counsel'], vp: ['VP, Legal'], svp: ['SVP and Associate General Counsel'], c: ['General Counsel'] },
  hr: { intern: ['HR Intern'], junior: ['HR Coordinator'], mid: ['HR Generalist', 'Benefits Specialist'], senior: ['Senior HR Business Partner'], manager: ['HR Manager'],
    director: ['Director of People'], vp: ['VP of Human Resources'], svp: ['SVP, People'], c: ['Chief People Officer'] },
  recruit: { intern: ['Recruiting Intern'], junior: ['Recruiting Coordinator', 'Sourcer'], mid: ['Technical Recruiter', 'Cleared Recruiter'], senior: ['Senior Technical Recruiter'],
    manager: ['Talent Acquisition Manager'], director: ['Director of Talent Acquisition'], vp: ['VP of Talent'], svp: ['SVP, Talent'], c: ['Chief Talent Officer'] },
  fso: { intern: ['Security Intern'], junior: ['Security Assistant'], mid: ['Facility Security Officer'], senior: ['Senior Facility Security Officer', 'Insider Threat Program Lead'],
    manager: ['Security Manager'], director: ['Director of Security'], vp: ['VP of Security'], svp: ['SVP, Security and Compliance'], c: ['Chief Security Officer'] },
  admin: { intern: ['Administrative Intern'], junior: ['Receptionist'], mid: ['Office Administrator', 'Executive Assistant'], senior: ['Office Manager'], manager: ['Facilities Manager'],
    director: ['Director of Administration'], vp: ['VP of Administration'], svp: ['SVP, Corporate Services'], c: ['Chief Administrative Officer'] },
};

export interface Position { id: string; title: string; fn: FnId; level: string }
export const POSITIONS: Position[] = Object.entries(LADDERS).flatMap(([fn, L]) =>
  LEVEL_IDS.flatMap(lv => (L[lv] || []).map((title, i) => ({ id: `${fn}.${lv}.${i}`, title, fn: fn as FnId, level: lv }))));

/** The usual title for a function and level (the first on its ladder). */
export function defaultTitle(fn: FnId, level: string) { return (LADDERS[fn]?.[level as 'mid'] || [])[0] || ''; }
export function titlesFor(fn: FnId, level: string) { return LADDERS[fn]?.[level as 'mid'] || []; }
export function nextLevel(level: string) { const i = LEVEL_IDS.indexOf(level as 'mid'); return i >= 0 && i < LEVEL_IDS.length - 1 ? LEVEL_IDS[i + 1] : null; }
