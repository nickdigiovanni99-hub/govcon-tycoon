// Labor categories (LCATs): the named positions a contract prices and staffs, each with the minimum years,
// education and certifications a person needs to sit in it. Contracts list seats by LCAT; a person qualifies
// for an LCAT from their function, years of experience, degree and certifications (all visible on the resume,
// never the hidden skill number). A missing degree can be made up with four more years of experience.
import type { FnId } from './content';

/** Clearance levels, lowest to highest. 'pt' (Public Trust) is a suitability check, not a security clearance. */
export type ClrLvl = 'none' | 'pt' | 's' | 'ts' | 'sci';
export const CLR_ORDER: ClrLvl[] = ['none', 'pt', 's', 'ts', 'sci'];
export const CLR_NAME: Record<ClrLvl, string> = { none: 'None', pt: 'Public Trust', s: 'Secret', ts: 'Top Secret', sci: 'TS/SCI' };
export const CLR_SHORT: Record<ClrLvl, string> = { none: 'None', pt: 'PT', s: 'S', ts: 'TS', sci: 'TS/SCI' };
export const clrRank = (l: ClrLvl | string) => Math.max(0, CLR_ORDER.indexOf(l as ClrLvl));
/** The game's older clearance strings on people and requisitions ('None', 'Secret', 'TS', 'TS/SCI'). */
export const CLR_FROM_STR: Record<string, ClrLvl> = { None: 'none', 'Public Trust': 'none', Secret: 's', TS: 'ts', 'Top Secret': 'ts', 'TS/SCI': 'sci' };
export const CLR_TO_STR: Record<ClrLvl, string> = { none: 'None', pt: 'None', s: 'Secret', ts: 'TS', sci: 'TS/SCI' };

/** Education, lowest to highest. */
export type Edu = 'hs' | 'ba' | 'ms';
export const EDU_NAME: Record<Edu, string> = { hs: 'High school', ba: "Bachelor's degree", ms: "Master's or higher" };
export const eduRank = (e: Edu) => ['hs', 'ba', 'ms'].indexOf(e);

export interface Lcat {
  id: string; name: string; fn: FnId; grade: number;
  /** Minimum years of experience. */
  years: number;
  edu: Edu;
  /** Any one of these certifications (names as they appear on resumes). Empty: none needed. */
  certs: string[];
  /** A floor on clearance that comes with the category itself (most leave it to the contract). */
  clr: ClrLvl;
  what: string;
}
const L = (id: string, name: string, fn: FnId, grade: number, years: number, edu: Edu, certs: string[], what: string, clr: ClrLvl = 'none'): Lcat => ({ id, name, fn, grade, years, edu, certs, clr, what });

export const LCATS: Lcat[] = [
  // software engineering
  L('swe1', 'Software Developer I', 'swe', 1, 0, 'ba', [], 'Builds features under a lead.'),
  L('swe2', 'Software Developer II', 'swe', 2, 3, 'ba', [], 'Owns features end to end.'),
  L('swe3', 'Software Developer III', 'swe', 3, 7, 'ba', [], 'Leads a small team of developers.'),
  L('se2', 'Systems Engineer II', 'swe', 2, 5, 'ba', [], 'Designs how the pieces fit and keeps the requirements traced.'),
  L('se3', 'Systems Engineer III', 'swe', 3, 9, 'ba', ['Certified Cloud Builder', 'Agile Delivery Practitioner'], 'Owns the architecture on a program.'),
  L('arch4', 'Solutions Architect IV', 'swe', 4, 12, 'ba', ['Certified Cloud Builder'], 'The technical authority on a large program.'),
  // cybersecurity
  L('cy1', 'Cyber Analyst I', 'cyber', 1, 0, 'ba', ['Risk Framework Practitioner', 'Certified Security Lead (CSL)'], 'Watches alerts and runs scans.'),
  L('cy2', 'Cyber Analyst II', 'cyber', 2, 3, 'ba', ['Risk Framework Practitioner', 'Certified Security Lead (CSL)'], 'Runs assessments and incident response.'),
  L('isso2', 'Information System Security Officer II', 'cyber', 2, 5, 'ba', ['Risk Framework Practitioner', 'Certified Security Lead (CSL)'], 'Keeps a system authorized to operate.'),
  L('cy3', 'Cyber Engineer III', 'cyber', 3, 8, 'ba', ['Certified Security Lead (CSL)'], 'Designs defenses and leads hunts.'),
  L('cyop3', 'Cyber Operations Specialist III', 'cyber', 3, 7, 'ba', ['Certified Security Lead (CSL)'], 'Works inside classified networks.', 'ts'),
  // data
  L('da1', 'Data Analyst I', 'data', 1, 0, 'ba', [], 'Pulls data and builds reports.'),
  L('da2', 'Data Analyst II', 'data', 2, 3, 'ba', [], 'Owns dashboards and their definitions.'),
  L('de2', 'Data Engineer II', 'data', 2, 4, 'ba', ['Certified Data Steward', 'Applied Analytics Certificate'], 'Builds and runs data pipelines.'),
  L('ds3', 'Data Scientist III', 'data', 3, 7, 'ms', [], 'Builds models the agency acts on.'),
  // IT operations
  L('hd1', 'Help Desk Specialist I', 'itops', 1, 0, 'hs', [], 'Answers tier 1 tickets.'),
  L('hd2', 'Help Desk Specialist II', 'itops', 2, 2, 'hs', ['Service Desk Institute, Level 2'], 'Takes escalations and trains tier 1.'),
  L('sa2', 'Systems Administrator II', 'itops', 2, 4, 'hs', ['Certified Systems Operator', 'Service Desk Institute, Level 2'], 'Runs servers, patches and backups.'),
  L('ne2', 'Network Engineer II', 'itops', 2, 5, 'ba', [], 'Keeps the network up and documented.'),
  L('sa3', 'Systems Administrator III', 'itops', 3, 8, 'hs', ['Certified Systems Operator'], 'Owns the infrastructure on a program.'),
  // program management
  L('pc1', 'Project Coordinator I', 'pm', 1, 0, 'ba', [], 'Schedules, minutes and status reports.'),
  L('pm2', 'Project Manager II', 'pm', 2, 5, 'ba', [], 'Runs a project and its customer reporting.'),
  L('dpm3', 'Deputy Program Manager III', 'pm', 3, 8, 'ba', [], 'Runs the day to day of a large program.'),
  L('pm3', 'Program Manager III', 'pm', 3, 10, 'ba', ['Certified Program Lead (CPL)', 'Earned Value Practitioner'], 'Accountable to the contracting officer for the whole program.'),
  // business analysis
  L('ba1', 'Business Analyst I', 'ba', 1, 0, 'ba', [], 'Documents processes and requirements.'),
  L('ba2', 'Business Analyst II', 'ba', 2, 3, 'ba', [], 'Runs requirements sessions with users.'),
  L('ra2', 'Requirements Analyst II', 'ba', 2, 4, 'ba', ['Requirements Analyst Certificate', 'Process Improvement Green Belt'], 'Keeps requirements traced from need to test.'),
  L('ba3', 'Business Analyst III', 'ba', 3, 7, 'ba', [], 'Leads the analysis on a program.'),
  // corporate: not priced on contracts, shown on resumes
  L('fso1', 'Security Specialist I', 'fso', 1, 0, 'hs', [], 'Processes clearances and badges.'),
  L('fso2', 'Facility Security Officer II', 'fso', 2, 3, 'hs', ['Facility Security Officer Program'], 'Runs a cleared facility\'s security program.'),
  L('ctr2', 'Contracts Specialist II', 'contracts', 2, 3, 'ba', [], 'Administers contracts and modifications.'),
  L('fin2', 'Financial Analyst II', 'fin', 2, 3, 'ba', [], 'Budgets, forecasts and pricing support.'),
  L('adm1', 'Administrative Assistant I', 'admin', 1, 0, 'hs', [], 'Office support.'),
  L('prw2', 'Technical Writer II', 'prop', 2, 3, 'ba', [], 'Writes and edits deliverables.'),
];
export const LCAT_BY: Record<string, Lcat> = Object.fromEntries(LCATS.map(l => [l.id, l]));
export const lcatsFor = (fn: FnId) => LCATS.filter(l => l.fn === fn);
export const ROMAN = ['', 'I', 'II', 'III', 'IV'];

/** Where the work happens. */
export type Env = 'customer' | 'office' | 'scif' | 'remote';
export const ENV_NAME: Record<Env, string> = { customer: 'Customer site', office: 'Your office', scif: 'Customer SCIF', remote: 'Remote' };
export const ENV_TEXT: Record<Env, string> = {
  customer: 'Staff work on site at the agency. They must live within commuting distance.',
  office: 'Staff work from your office. Classified work here needs a facility clearance and a secure space.',
  scif: 'Staff work inside the customer\'s accredited SCIF. TS/SCI only, on site, no phones.',
  remote: 'Staff can work from anywhere. Only unclassified work.',
};
