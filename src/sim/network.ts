// Rolodeck, the professional network. A world of 24,000 people that costs nothing to store: every profile is
// generated on demand from its number and the game seed (name, employer, title, level, location, history,
// education, skills). The save keeps only what you changed: connections, pending requests, message threads,
// your posts and who you pulled into your hiring pipeline.
//
// NetProfile ids
//   '123'        a generated person (0 to NET_SIZE - 1)
//   'p:<id>'     a person the game already tracks: an employee, an applicant or a candidate
//   'x:<prime>'  a partner executive          'g:<office>'  your customer contact at a buying office
//   'r:<rival>'  the head of a rival firm     'me'          you
//
// A profile hints at how good someone is (endorsements, recommendations) but never states their skill and
// never reflects hidden talent. The resume and the interview confirm.
//
// For the integrator (other apps may want these):
//   netMeetings()            meetings people agreed to, with the last day to hold them (Calendar)
//   netInbox()               replies waiting in Rolodeck, newest first (Dispatch could mirror them)
//   netUnread()              count for a badge
import { G, log, toast, changed, gameDate } from './ctx';
import { recentMilestone } from './life';
import { BUYERS, PRIMES, RIVALS, FUNCTIONS, FN_IDS, AGENCIES } from '../config/content';
import { LEVELS } from '../config/balance';
import { LEVEL_IDS, titlesFor, fitLevel } from '../config/positions';
import { addRep, personOutput, titleOf } from './derived';
import { adminTask, doAction } from './actions';
import { addRel, rel, buyer } from './opps';
import { addPrel, prel, profileOf } from './partners';
import { salaryFor, randomLook, withContacts } from './people';
import { officeContact, execContact, MET_REL, newsArchive } from './web';
import { appOwned } from './apps';
import { careerTier } from './career';
import { weeklyNews } from './news';
import type { Person } from '../core/state';
import { legacyJobs } from './legacy';
import { cityOf } from '../config/cities';
import { pressFeed } from './brand';

export const NET_SIZE = 24000;

// ---------- hashing: everything about a generated person comes from these ----------
function mix(a: number, b: number) { let h = (a ^ Math.imul((b + 0x9e3779b9) | 0, 0x85ebca6b)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; h ^= h >>> 12; h = Math.imul(h, 0x297a2d39) >>> 0; h ^= h >>> 15; return h >>> 0; }
const hstr = (s: string, k = 7) => { let h = k >>> 0; for (let i = 0; i < s.length; i++) h = mix(h, s.charCodeAt(i)); return h; };
/** The world's own seed, fixed the first time the network is touched. (S.seed is the running state of the game's random numbers and changes with every save.) */
export const worldSeed = () => { const S = G.S as any, n = (S.net ||= {}); if (n.ws == null) n.ws = (S.seed | 0) >>> 0; return n.ws as number; };
const seed = worldSeed;
/** The k-th random number of person n: an integer, stable for the life of the save. */
const R = (n: number, k: number) => mix(mix(seed(), n), k);
const U = (n: number, k: number) => R(n, k) / 4294967296;
const pickW = (u: number, w: number[]) => { let t = 0; for (const x of w) t += x; let r = u * t; for (let i = 0; i < w.length; i++) { r -= w[i]; if (r < 0) return i; } return w.length - 1; };

// ---------- the world's vocabulary ----------
const FIRSTS = 'Aaron,Abby,Adele,Adrian,Aisha,Alan,Alma,Amara,Amir,Anders,Angela,Anton,Arjun,Ava,Beatriz,Ben,Bianca,Blake,Brandon,Bree,Calvin,Camila,Carl,Cecile,Chidi,Claire,Cole,Connor,Dalia,Damon,Daniel,Darius,Deb,Delia,Derek,Dev,Dina,Dmitri,Dora,Edgar,Elaine,Eli,Elise,Emeka,Emma,Enzo,Esther,Farah,Felix,Fiona,Frank,Gabe,Gemma,Gina,Glen,Greta,Hal,Hana,Harriet,Hassan,Heidi,Henry,Ian,Ines,Isaac,Ivy,Jada,Jake,Janelle,Jared,Jin,Joan,Joel,Jonah,Josie,Julian,Kara,Keith,Kenji,Kiara,Kofi,Lamar,Lara,Lena,Leo,Lin,Lorenzo,Lucia,Luke,Maeve,Malik,Mara,Marco,Marta,Mateo,Maya,Micah,Mina,Miles,Mira,Nate,Neha,Nia,Nico,Nora,Olga,Oscar,Paige,Pablo,Pearl,Pete,Quentin,Rafael,Rana,Reid,Renata,Rhea,Rob,Roxanne,Ruth,Sade,Sanjay,Sara,Sean,Selma,Seth,Shira,Simon,Stella,Tariq,Tess,Theo,Tina,Tomas,Uma,Vera,Vince,Wade,Wendy,Xavier,Yara,Yusuf,Zane,Zoe'.split(',');
const LASTS = 'Abbott,Acosta,Adeyemi,Aguilar,Albright,Amato,Andersen,Aoki,Archer,Asante,Banerjee,Barlow,Bauer,Beck,Bello,Bishop,Blanchard,Bose,Boyd,Bradshaw,Brandt,Calloway,Cardenas,Castell,Chandra,Chavez,Cho,Clarke,Cohen,Conti,Cortez,Crane,Cross,Dalton,Das,Davenport,Dawson,Decker,Desai,Dixon,Donnelly,Drummond,Eaton,Ekwueme,Ellison,Emery,Espinoza,Fairchild,Farrow,Figueroa,Finch,Flores,Fontaine,Frost,Gallagher,Gaines,Ghosh,Gibson,Goldberg,Grady,Greer,Guerrero,Hale,Hamid,Hancock,Harlow,Hayashi,Hendricks,Hobbs,Holt,Horvath,Iglesias,Ingram,Iyer,Jarvis,Jensen,Joshi,Kader,Kane,Kapoor,Keller,Khalil,Kovacs,Kruger,Lambert,Langley,Larkin,Le,Lindgren,Lowell,Lund,Madsen,Mahoney,Malone,Marsh,Mbeki,McAllister,Mendez,Merritt,Mistry,Monroe,Moreau,Nakamura,Nash,Navarro,Ndiaye,Novak,Nwosu,Oakes,Obi,Olsen,Ortiz,Osei,Pace,Pak,Paredes,Pearce,Pham,Pierce,Pruitt,Quigley,Rahman,Rao,Rasmussen,Reyes,Rhodes,Rojas,Rowe,Salazar,Sato,Sawyer,Schaefer,Sharma,Sheridan,Silva,Sinclair,Solis,Stanton,Sutter,Tanaka,Thackeray,Thorne,Tiwari,Tran,Udoka,Vance,Varga,Vasquez,Vega,Wagner,Walsh,Watanabe,Webb,Whitlock,Winters,Wu,Yadav,Yates,York,Zamora,Zhou'.split(',');
/** Firms that are neither rivals nor primes: staffing shops, tool vendors, commercial consultancies. */
const OTHERS = ['Halyard Staffing', 'Greywater Consulting', 'Pinecrest Analytics', 'Stonebridge Advisory', 'Larkspur Cloud', 'Fennel and Rye Design', 'Ridgeback Cyber', 'Tannery Software', 'Blue Heron Talent', 'Cinder Block Labs', 'Orchard Street Partners', 'Signalfire Training', 'Pallas Health Systems', 'Wren Logistics'];
export const NET_LOCS = ['Arlington, VA', 'Washington, DC', 'Reston, VA', 'Bethesda, MD', 'Alexandria, VA', 'Columbia, MD', 'Huntsville, AL', 'San Diego, CA', 'Colorado Springs, CO', 'Tampa, FL', 'San Antonio, TX', 'Dayton, OH', 'Remote'];
const LOC_W = [18, 16, 14, 8, 8, 6, 5, 5, 4, 3, 3, 3, 7];
const SCHOOLS = ['Tidewater State University', 'Shenandoah Institute of Technology', 'Calvert College', 'University of the Piedmont', 'Anacostia University', 'Blue Ridge Polytechnic', 'Chesapeake A&M', 'Fort Hill College', 'Rappahannock University', 'Great Falls Community College', 'Monocacy State', 'Old Dominion Technical Institute'];
const DEGREES: Record<string, string[]> = { tech: ['B.S., Computer Science', 'B.S., Information Systems', 'M.S., Cybersecurity', 'B.S., Electrical Engineering', 'M.S., Data Analytics'], biz: ['B.A., Political Science', 'MBA', 'B.S., Business Administration', 'B.A., English', 'M.P.A., Public Administration', 'B.A., Communications'], fin: ['B.S., Accounting', 'MBA, Finance', 'B.S., Economics'], law: ['J.D.', 'B.A., History'] };
const FN_DEG: Record<string, string> = { swe: 'tech', cyber: 'tech', data: 'tech', itops: 'tech', pm: 'biz', ba: 'biz', bd: 'biz', prop: 'biz', contracts: 'biz', fin: 'fin', hr: 'biz', recruit: 'biz', legal: 'law', mkt: 'biz', fso: 'biz', admin: 'biz', gov: 'biz' };
/** Invented credentials, by function. */
const FN_CERTS: Record<string, string[]> = { swe: ['Certified Cloud Builder', 'Agile Delivery Practitioner'], cyber: ['Certified Security Lead (CSL)', 'Risk Framework Practitioner'], data: ['Applied Analytics Certificate', 'Certified Data Steward'], itops: ['Service Desk Institute, Level 2', 'Certified Systems Operator'], pm: ['Certified Program Lead (CPL)', 'Earned Value Practitioner'], ba: ['Requirements Analyst Certificate', 'Process Improvement Green Belt'],
  bd: ['Capture Management Certificate', 'Federal Sales Fellow'], prop: ['Proposal Professional, Practitioner level', 'Plain Language Certificate'], contracts: ['Certified Contracts Manager', 'Subcontract Administration Certificate'], fin: ['Government Cost Accounting Certificate', 'Certified Staff Accountant'], hr: ['People Operations Certificate', 'Benefits Administration Certificate'], recruit: ['Cleared Talent Sourcing Certificate'], legal: ['State bar member'], mkt: ['Brand Strategy Certificate'], fso: ['Facility Security Officer Program'], admin: ['Office Management Certificate'], gov: ['Acquisition Workforce, Level II', 'Contracting Officer Representative training'] };
const FN_SKILLS: Record<string, string[]> = { swe: ['Web services', 'Cloud migration', 'Code review', 'Test automation', 'Legacy modernization', 'APIs'], cyber: ['Security assessments', 'Incident response', 'Zero trust', 'Compliance audits', 'Threat hunting'], data: ['Dashboards', 'Data pipelines', 'Forecasting', 'Machine learning', 'Data governance'], itops: ['Help desk', 'Patch management', 'Networks', 'Cloud operations', 'Asset management'],
  pm: ['Program management', 'Earned value', 'Customer reporting', 'Staffing plans', 'Transition-in'], ba: ['Requirements', 'Process mapping', 'User research', 'Acceptance testing'], bd: ['Capture management', 'Customer call plans', 'Teaming', 'Pipeline reviews', 'Price to win'], prop: ['Compliance matrices', 'Technical writing', 'Color team reviews', 'Win themes', 'Desktop publishing'],
  contracts: ['Contract modifications', 'Subcontracts', 'FAR compliance', 'Negotiation'], fin: ['Indirect rates', 'Month-end close', 'Invoicing', 'Incurred cost submissions', 'Pricing'], hr: ['Onboarding', 'Benefits', 'Employee relations', 'Compensation'], recruit: ['Cleared recruiting', 'Sourcing', 'Offer negotiation'], legal: ['Teaming agreements', 'Protests', 'Employment law'], mkt: ['Brand', 'Events', 'Content', 'Capability statements'], fso: ['Clearance processing', 'Facility inspections', 'Insider threat program'], admin: ['Scheduling', 'Travel', 'Office operations'],
  gov: ['Source selection', 'Acquisition planning', 'Market research', 'Contract administration', 'Program oversight'] };
const GOV_TITLES: [string, number][] = [['Contract Specialist', 2], ['Program Analyst', 2], ['Contracting Officer\'s Representative', 3], ['Contracting Officer', 4], ['Deputy Program Manager', 4], ['Program Manager', 5], ['Branch Chief', 5], ['Small Business Specialist', 3], ['Division Director', 6], ['Deputy Program Executive Officer', 7]];
const FN_W = FN_IDS.map(f => ({ swe: 16, cyber: 10, data: 8, pm: 10, ba: 8, itops: 8, bd: 7, prop: 5, contracts: 4, fin: 5, hr: 4, recruit: 4, legal: 2, mkt: 3, fso: 2, admin: 4 } as Record<string, number>)[f] || 2);
const LV_W = [3, 20, 32, 22, 10, 7, 4, 1.5, 0.5];
const CLR = ['None', 'Secret', 'TS/SCI'];
export const GOV_FN = 'gov';

// ---------- employers ----------
export interface Employer { name: string; kind: 'prime' | 'rival' | 'gov' | 'other'; office?: string; agency?: string }
export const EMPLOYERS: Employer[] = [
  ...(PRIMES as string[]).map(n => ({ name: n, kind: 'prime' as const })),
  ...(RIVALS as string[]).map(n => ({ name: n, kind: 'rival' as const })),
  ...BUYERS.map(b => ({ name: b.name, kind: 'gov' as const, office: b.id, agency: b.agency })),
  ...OTHERS.map(n => ({ name: n, kind: 'other' as const })),
];
const E_PRIME = 0, E_RIVAL = PRIMES.length, E_GOV = E_RIVAL + RIVALS.length, E_OTHER = E_GOV + BUYERS.length;
function empOf(n: number): number {
  const u = U(n, 1), v = R(n, 2);
  if (u < 0.30) return E_PRIME + v % PRIMES.length;
  if (u < 0.55) return E_RIVAL + v % RIVALS.length;
  if (u < 0.83) return E_GOV + v % BUYERS.length;
  return E_OTHER + v % OTHERS.length;
}

// ---------- the light index: enough to search 24,000 people in a few milliseconds ----------
interface Index { seed: number; fn: Uint8Array; lv: Uint8Array; emp: Uint8Array; clr: Uint8Array; loc: Uint8Array; fi: Uint8Array; li: Uint8Array }
let IDX: Index | null = null;
function index(): Index {
  const s = seed(); if (IDX && IDX.seed === s) return IDX;
  const N = NET_SIZE, x: Index = { seed: s, fn: new Uint8Array(N), lv: new Uint8Array(N), emp: new Uint8Array(N), clr: new Uint8Array(N), loc: new Uint8Array(N), fi: new Uint8Array(N), li: new Uint8Array(N) };
  for (let n = 0; n < N; n++) {
    const e = empOf(n), gov = EMPLOYERS[e].kind === 'gov';
    x.emp[n] = e;
    if (gov) { const g = R(n, 3) % GOV_TITLES.length; x.fn[n] = 255; x.lv[n] = GOV_TITLES[g][1]; }
    else { const f = pickW(U(n, 3), FN_W), l = pickW(U(n, 4), LV_W); x.fn[n] = f; x.lv[n] = LEVEL_IDS.indexOf(fitLevel(FN_IDS[f], LEVEL_IDS[l]) as 'mid'); }
    const cu = U(n, 5); x.clr[n] = gov ? (cu < 0.35 ? 0 : cu < 0.75 ? 1 : 2) : (cu < 0.55 ? 0 : cu < 0.83 ? 1 : 2);
    x.loc[n] = pickW(U(n, 6), LOC_W); x.fi[n] = R(n, 7) % FIRSTS.length; x.li[n] = R(n, 8) % LASTS.length;
  }
  return (IDX = x);
}

// ---------- profiles ----------
export interface Job { title: string; org: string; from: number; to: number | null }
export interface NetProfile {
  id: string; kind: 'world' | 'staff' | 'applicant' | 'exec' | 'gov' | 'rival' | 'me';
  name: string; title: string; org: string; orgKind: Employer['kind'] | 'you'; headline: string; about: string;
  fn: string; fnName: string; level: string; loc: string; years: number; clearance: string;
  jobs: Job[]; school: string; degree: string; certs: string[]; skills: string[];
  /** What the profile lets you infer about how good they are: endorsements and recommendations, never the number. */
  endorse: number; recs: number; followers: number;
  office?: string; co?: string; person?: Person; open?: boolean;
}
const yearOf = (day: number) => gameDate(day).getFullYear();
const yearNow = () => yearOf(G.S.day), Y0 = () => yearOf(1);
const LV_YEARS = [0, 1, 4, 8, 11, 15, 19, 23, 26];
const fnLabel = (fn: string) => fn === GOV_FN ? 'Government' : FUNCTIONS[fn as 'swe']?.name || fn;
/** The hidden skill of a generated person: inside their level's range, fixed by their number. */
function worldSkill(n: number) { const x = index(), L = LEVELS[x.lv[n]] || LEVELS[2]; return Math.max(1, Math.min(10, L.skill[0] + R(n, 20) % (L.skill[1] - L.skill[0] + 1))); }
/** Endorsements and recommendations: skill plus noise. Two people with the same count can be two points apart. */
function signal(skill: number, lvi: number, h: number) { const noise = (h % 5) - 2, n2 = ((h >>> 4) % 3) - 1; return { endorse: Math.max(0, Math.round((skill + noise) * 6 + lvi * 5 + (h >>> 8) % 7)), recs: Math.max(0, Math.round((skill + n2 * 2) / 3 + (lvi > 4 ? 1 : 0) - 1)) }; }
function history(h: number, fn: string, lvi: number, years: number, curOrg: string, curTitle: string, since?: number): Job[] {
  const y = Y0(), jobs: Job[] = [], nPast = Math.min(3, Math.max(0, Math.floor(lvi / 2) + (h % 2)));
  let end = since ?? y - (1 + (h >>> 3) % Math.max(1, Math.min(6, years || 1)));
  if (end > y) end = y;
  jobs.push({ title: curTitle, org: curOrg, from: end, to: null });
  let lv = lvi;
  for (let i = 0; i < nPast; i++) {
    const span = 2 + mix(h, i + 40) % 4, e = mix(h, i + 50), org = fn === GOV_FN && i === 0 && e % 3 ? EMPLOYERS[E_GOV + e % BUYERS.length].name : e % 5 === 0 ? 'U.S. ' + ['Army', 'Navy', 'Air Force', 'Marine Corps'][e % 4] : EMPLOYERS[e % 3 === 0 ? E_PRIME + e % PRIMES.length : e % 3 === 1 ? E_RIVAL + e % RIVALS.length : E_OTHER + e % OTHERS.length].name;
    lv = Math.max(1, lv - 1 - (e >>> 7) % 2);
    const f = fn === GOV_FN ? (e % 2 ? 'pm' : 'contracts') : fn, tl = org.startsWith('U.S. ') ? [['Signal Officer', 'Logistics Specialist', 'Intelligence Analyst', 'Supply Officer'][e % 4]] : titlesFor(f as 'swe', fitLevel(f as 'swe', LEVEL_IDS[lv]));
    if (org === jobs[jobs.length - 1].org) continue;
    jobs.push({ title: tl[e % Math.max(1, tl.length)] || FUNCTIONS[f as 'swe'].noun, org, from: end - span, to: end }); end -= span;
  }
  return jobs;
}
const ABOUT: Record<string, string[]> = {
  swe: ['Builds systems that survive their first contact with an agency network.', 'Engineer. Writes the code and the documentation, in that order.'], cyber: ['Finds the hole before the auditor does.', 'Security work for people who cannot afford a bad day.'], data: ['Turns agency spreadsheets into answers.', 'Dashboards people open more than once.'], itops: ['Keeps the lights on and the tickets closed.', 'Fifteen years of asking whether you restarted it.'],
  pm: ['Delivers on schedule and says so in plain reports.', 'Runs programs where the customer calls back.'], ba: ['Asks what the user needs until someone admits it.', 'Requirements that fit on a page.'], bd: ['Capture starts a year before the RFP. Ask me how I know.', 'Builds pipelines and the relationships under them.'], prop: ['Compliant first, compelling second, on time always.', 'Has opinions about Section L.'],
  contracts: ['Reads the clause so you do not have to.', 'Mods, options and the occasional cure notice.'], fin: ['Indirect rates are a love language.', 'Closes the month before the tenth.'], hr: ['People first, paperwork second, both done.', 'Benefits, onboarding and hard conversations.'], recruit: ['Finds cleared people who answer their phone.', 'If you are happy where you are, I will still call.'], legal: ['Teaming agreements and the fights that follow.', 'Counsel for contractors.'],
  mkt: ['Makes a capability statement someone reads.', 'Brand, events and fewer stock photos.'], fso: ['Keeps the facility clearance out of trouble.', 'Visit requests, briefings and locked drawers.'], admin: ['The reason the office works.', 'Calendars, travel and everything else.'],
  gov: ['Public servant. Views are my own. Please do not pitch me here.', 'Acquisition professional. I read the proposals you send.', 'Works on requirements that outlive administrations.'],
};
function worldProfile(n: number): NetProfile {
  const x = index(), E = EMPLOYERS[x.emp[n]], gov = x.fn[n] === 255, lvi = x.lv[n], fn = gov ? GOV_FN : FN_IDS[x.fn[n]], h = R(n, 9);
  const title = gov ? GOV_TITLES[R(n, 3) % GOV_TITLES.length][0] : (() => { const t = titlesFor(fn as 'swe', LEVEL_IDS[lvi]); return t[h % Math.max(1, t.length)] || FUNCTIONS[fn as 'swe'].noun; })();
  const years = Math.max(0, LV_YEARS[lvi] + (h >>> 5) % 5 - 1), sk = worldSkill(n), sg = signal(sk, lvi, R(n, 21));
  const dk = FN_DEG[fn] || 'biz', cl = FN_CERTS[fn] || [], sl = FN_SKILLS[fn] || [];
  const skills: string[] = []; for (let i = 0; i < sl.length && skills.length < 4; i++) { const s = sl[(h + i * 3) % sl.length]; if (!skills.includes(s)) skills.push(s); }
  const name = `${FIRSTS[x.fi[n]]} ${LASTS[x.li[n]]}`, ab = ABOUT[fn] || ABOUT.pm;
  return { id: String(n), kind: 'world', name, title, org: E.name, orgKind: E.kind, headline: `${title} at ${E.kind === 'gov' ? buyer(E.office!).short : E.name}`, about: ab[(h >>> 9) % ab.length],
    fn, fnName: fnLabel(fn), level: LEVEL_IDS[lvi], loc: NET_LOCS[x.loc[n]], years: years + Math.max(0, yearNow() - Y0()), clearance: CLR[x.clr[n]], jobs: history(h, fn, lvi, years, E.name, title), school: SCHOOLS[(h >>> 11) % SCHOOLS.length], degree: DEGREES[dk][(h >>> 15) % DEGREES[dk].length],
    certs: cl.filter((_, i) => (h >>> (18 + i)) & 1 || lvi > 4).slice(0, 2), skills, endorse: sg.endorse, recs: sg.recs, followers: 40 + lvi * lvi * 30 + (h >>> 6) % 180, office: E.office, co: E.kind === 'prime' ? E.name : undefined, open: !gov && (R(n, 22) % 5 === 0) };
}
function findPerson(id: string): { p: Person; where: 'staff' | 'applicant' } | null {
  const S = G.S; let p = S.employees.find(e => e.id === id); if (p) return { p, where: 'staff' };
  p = S.candidates.find(e => e.id === id); if (p) return { p, where: 'applicant' };
  for (const r of S.reqs) { p = r.applicants.find(e => e.id === id); if (p) return { p, where: 'applicant' }; }
  return null;
}
function personProfile(p: Person, where: 'staff' | 'applicant'): NetProfile {
  const S = G.S, w = (p as any).net as number | undefined, base = w != null ? worldProfile(w) : null, h = hstr(p.id, 11), lvi = Math.max(0, LEVEL_IDS.indexOf(p.level as 'mid'));
  const title = titleOf(p), years = base ? base.years : Math.max(0, LV_YEARS[lvi] + (h >>> 5) % 5 - 1) + (where === 'staff' ? Math.max(0, Math.floor((S.day - (p.hiredDay ?? S.day)) / 365)) : 0), sg = signal(p.skill, lvi, hstr(p.id, 21));
  const prevOrg = base ? base.org : EMPLOYERS[h % 3 === 0 ? E_PRIME + h % PRIMES.length : h % 3 === 1 ? E_RIVAL + h % RIVALS.length : E_OTHER + h % OTHERS.length].name;
  const y = yearNow();
  let jobs: Job[];
  if (where === 'staff') { const since = yearOf(p.hiredDay || 1); jobs = [{ title, org: S.player.company, from: since, to: null }, ...(base ? base.jobs.map((j, i) => i ? j : { ...j, to: since }) : history(h, p.fn, lvi, years, prevOrg, titlesFor(p.fn, p.level)[h % Math.max(1, titlesFor(p.fn, p.level).length)] || title).map((j, i) => i ? j : { ...j, to: since, from: Math.min(j.from, since - 1) }))]; }
  else jobs = base ? base.jobs : history(h, p.fn, lvi, years, prevOrg, title);
  const dk = FN_DEG[p.fn] || 'biz', cl = FN_CERTS[p.fn] || [], sl = FN_SKILLS[p.fn] || [], skills: string[] = [];
  for (let i = 0; i < sl.length && skills.length < 4; i++) { const s = sl[(h + i * 3) % sl.length]; if (!skills.includes(s)) skills.push(s); }
  const ab = ABOUT[p.fn] || ABOUT.pm, org = where === 'staff' ? S.player.company : prevOrg;
  return { id: 'p:' + p.id, kind: where, name: p.name, title, org, orgKind: where === 'staff' ? 'you' : (EMPLOYERS.find(e => e.name === org)?.kind || 'other'), headline: where === 'staff' ? `${title} at ${S.player.company}` : `${title}${base ? ` at ${base.org}` : ''} · open to work`, about: base ? base.about : ab[(h >>> 9) % ab.length],
    fn: p.fn, fnName: fnLabel(p.fn), level: p.level, loc: base ? base.loc : NET_LOCS[pickW((h % 1000) / 1000, LOC_W)], years, clearance: p.clearance, jobs, school: base ? base.school : SCHOOLS[(h >>> 11) % SCHOOLS.length], degree: base ? base.degree : DEGREES[dk][(h >>> 15) % DEGREES[dk].length],
    certs: [...(base ? base.certs : cl.filter((_, i) => (h >>> (18 + i)) & 1 || lvi > 4).slice(0, 2)), ...((p as any).xcerts || [])], skills: base ? base.skills : skills, endorse: sg.endorse, recs: sg.recs, followers: 40 + lvi * lvi * 30 + (h >>> 6) % 180, person: p, open: where !== 'staff' };
  void y;
}
const RIVAL_TITLES = ['Chief Executive Officer', 'President and CEO', 'Founder and CEO', 'Managing Partner'];
function meProfile(): NetProfile {
  const S = G.S, n = net(), t = careerTier(), y0 = Y0(), bg = S.player.bg || 'tech';
  const prior: Record<string, [string, string]> = { tech: ['Senior Software Engineer', 'Larkspur Systems'], bd: ['Capture Manager', 'Corbel Ridgeway'], finance: ['Pricing Manager', 'Graywater Solutions'], military: ['Operations Officer', 'U.S. Army'], gov: ['Contracting Officer', 'Defense Logistics Agency'],
    capture: ['Capture Manager', 'Corbel Ridgeway'], co: ['Contracting Officer', 'Defense Logistics Agency'], engineer: ['Senior Systems Engineer', 'Larkspur Systems'], consulting: ['Senior Consultant', 'Pembrook Hill'], sales: ['Account Executive', 'Merrow Federal'], grad: ['Analyst Intern', 'Graywater Solutions'] };
  const pj = prior[bg] || ['Program Manager', 'Saltmarsh Federal'];
  const lj = legacyJobs(), y1 = lj.length ? Math.min(y0, ...lj.map(j => j.from)) : y0; // jobs before your first company end when it started
  return { id: 'me', kind: 'me', name: S.player.name, title: 'Founder and CEO', org: S.player.company, orgKind: 'you', headline: n.head || `Founder and CEO at ${S.player.company}`, about: n.about || `Running ${S.player.company}, a ${t.name.toLowerCase()}. ${S.employees.length ? `${S.employees.length + 1} people` : 'One person so far'}${S.stats.wins ? `, ${S.stats.wins} contract award${S.stats.wins === 1 ? '' : 's'}` : ''}.`,
    fn: 'pm', fnName: 'Executive', level: 'c', loc: (S as any).homeCity && (S as any).homeCity !== 'dc' ? `${cityOf((S as any).homeCity).name}, ${cityOf((S as any).homeCity).state}` : 'Washington, DC', years: 10 + yearNow() - y1, clearance: S.player.clearance || 'None',
    jobs: [{ title: 'Founder and CEO', org: S.player.company, from: y0, to: null }, ...lj, { title: pj[0], org: pj[1], from: y1 - 6, to: y1 }, { title: 'Analyst', org: 'Greywater Consulting', from: y1 - 10, to: y1 - 6 }],
    school: SCHOOLS[seed() % SCHOOLS.length], degree: 'B.S., Business Administration', certs: [...(S.player.certs || [])], skills: ['Business development', 'Proposals', 'Leadership', 'Government contracting'], endorse: Math.round(S.rep * 1.5 + connCount() * 0.4), recs: Math.min(12, Math.floor(S.stats.wins / 3)), followers: followers() };
}
const worldId = (id: string) => /^\d+$/.test(id) ? +id : -1;
/** Any profile by id, or null when that person is gone. A generated person you hired resolves to their staff profile. */
export function netProfile(id: string): NetProfile | null {
  const S = G.S;
  if (id === 'me') return meProfile();
  const n = worldId(id);
  if (n >= 0) { if (n >= NET_SIZE) return null; const moved = movedTo(n); return moved ? personProfile(moved.p, moved.where) : worldProfile(n); }
  if (id.startsWith('p:')) { const f = findPerson(id.slice(2)); return f ? personProfile(f.p, f.where) : null; }
  if (id.startsWith('x:')) { const co = id.slice(2), pr = profileOf(co); if (!pr) return null; const c = execContact(co), h = hstr(id);
    return { id, kind: 'exec', name: c.name, title: c.title, org: co, orgKind: 'prime', headline: `${c.title} at ${co}`, about: `Leads ${pr.focus.toLowerCase()} for ${co} (${pr.size}). Decides which small businesses get a seat on the team.`, fn: 'bd', fnName: fnLabel('bd'), level: 'svp', loc: NET_LOCS[h % 5], years: 22 + h % 8, clearance: 'Secret',
      jobs: history(h, 'bd', 7, 24, co, c.title), school: SCHOOLS[h % SCHOOLS.length], degree: 'MBA', certs: ['Federal Sales Fellow'], skills: ['Teaming', 'Capture management', 'Executive relationships'], endorse: 99, recs: 6 + h % 6, followers: 4000 + h % 5000, co }; }
  if (id.startsWith('g:')) { const b = BUYERS.find(x => x.id === id.slice(2)); if (!b) return null; const c = officeContact(b.id), h = hstr(id);
    return { id, kind: 'gov', name: c.name, title: c.title, org: b.name, orgKind: 'gov', headline: `${c.title} at ${b.short}`, about: 'Public servant. Views are my own. I read the proposals you send.', fn: GOV_FN, fnName: 'Government', level: 'manager', loc: b.city || NET_LOCS[h % 5], years: 12 + h % 12, clearance: 'Secret',
      jobs: history(h, GOV_FN, 5, 15, b.name, c.title), school: SCHOOLS[h % SCHOOLS.length], degree: 'M.P.A., Public Administration', certs: ['Acquisition Workforce, Level II'], skills: FN_SKILLS.gov.slice(0, 4), endorse: 30 + h % 40, recs: h % 4, followers: 300 + h % 900, office: b.id }; }
  if (id.startsWith('r:')) { const name = id.slice(2), rv = ((S as any).rivals || []).find((r: any) => r.name === name); if (!rv && !(RIVALS as string[]).includes(name)) return null; const h = hstr(id), t = RIVAL_TITLES[h % RIVAL_TITLES.length];
    return { id, kind: 'rival', name: `${FIRSTS[h % FIRSTS.length]} ${LASTS[(h >>> 8) % LASTS.length]}`, title: t, org: name, orgKind: 'rival', headline: `${t} at ${name}`, about: rv ? `Runs ${name}, which does most of its work at ${AGENCIES.find(a => a.id === rv.focus)?.name || 'federal agencies'}. ${rv.wins} recent awards.` : `Runs ${name}.`, fn: 'bd', fnName: 'Executive', level: 'c', loc: NET_LOCS[h % 4], years: 18 + h % 12, clearance: 'Secret',
      jobs: history(h, 'bd', 8, 22, name, t), school: SCHOOLS[h % SCHOOLS.length], degree: 'MBA', certs: [], skills: ['Growth strategy', 'Capture management', 'Pricing'], endorse: 80 + h % 19, recs: 3 + h % 5, followers: 1500 + h % 3000 }; }
  return null;
}
function movedTo(n: number): { p: Person; where: 'staff' | 'applicant' } | null {
  const S = G.S, m = net().pull; if (!m[n]) return null;
  const f = findPerson(m[n]); if (f && (f.p as any).net === n) return f;
  if (!S.employees.some(e => e.id === m[n])) delete m[n];
  return null;
}
/** The profile id for someone the game tracks (an employee, applicant or candidate). */
export const netIdOf = (p: Person) => 'p:' + p.id;

// ---------- state: only the deltas ----------
export interface NetPost { id: number; d: number; h: number; k: 'win' | 'hire' | 'job' | 'thought' | 'share' | 'life'; t: string; ref?: string; likes: string[]; n: number; com: [string, string][]; by?: string; fx?: string }
interface Msg { d: number; me: 0 | 1; t: string }
interface Pend { p: string; k: string; due: number; ok: 0 | 1; via?: string }
interface NetState {
  conn: Record<string, number>; out: Record<string, [number, 0 | 1]>; inc: [string, number][]; msgs: Record<string, Msg[]>; pend: Pend[]; posts: NetPost[]; pull: Record<number, string>;
  meet: Record<string, number>; notes: { d: number; t: string; p?: string; u?: string }[]; unread: number; head?: string; about?: string; seq: number; day?: number; reqN?: number; msgN?: number; mk?: number; v: number;
}
function net(): NetState {
  const S = G.S as any;
  const n: NetState = (S.net ||= {});
  if (!n.conn) Object.assign(n, { conn: {}, out: {}, inc: [], msgs: {}, pend: [], posts: [], pull: {}, meet: {}, notes: [], unread: 0, seq: 1, v: 0 });
  if (S.web?.conn && !n.v) { for (const id of Object.keys(S.web.conn)) n.conn[id] ??= S.web.conn[id]; } // notes sent on the first version of the site count as connections
  n.v ||= 1; return n;
}
export const netState = () => net();
function today() { const S = G.S, n = net(); if (n.day !== S.day) { n.day = S.day; n.reqN = 0; n.msgN = 0; } return n; }
export const netPremium = () => appOwned('rolopro');
export const NET = { reqDay: 10, reqDayPro: 30, msgDay: 4, msgDayPro: 12, reqE: 1, reqH: 0.1, msgE: 2, msgH: 0.25, postE: 3, postH: 0.5, maxThreads: 40, maxMsgs: 8, maxPosts: 30, maxConn: 5000 };
export const netLimits = () => { const n = today(), pro = netPremium(); return { req: (pro ? NET.reqDayPro : NET.reqDay) - (n.reqN || 0), reqMax: pro ? NET.reqDayPro : NET.reqDay, msg: (pro ? NET.msgDayPro : NET.msgDay) - (n.msgN || 0), msgMax: pro ? NET.msgDayPro : NET.msgDay }; };
export const connCount = () => Object.keys(net().conn).length;
export const isConn = (id: string) => net().conn[id] != null;
export const netUnread = () => { const n = (G.S as any)?.net; return n ? (n.unread || 0) + (n.inc?.length || 0) : 0; };
export const netNotes = () => net().notes;
export function netMarkRead() { net().unread = 0; }
function note(t: string, p?: string, u?: string, quiet = false) { const n = net(); n.notes.unshift({ d: G.S.day, t, p, u }); if (n.notes.length > 24) n.notes.length = 24; n.unread = (n.unread || 0) + 1; if (!quiet) toast('Rolodeck: ' + t); }
export function followers() { const S = G.S; return Math.round(connCount() * 1.2 + S.rep * 6 + S.employees.length * 2.5 + net().posts.length * 3); }

// ---------- connections ----------
let EC: { k: string; by: Map<number, number> } | null = null;
/** How many of your connections work at each employer (generated people only). */
function connEmployers() {
  const n = net(), k = `${seed()}|${Object.keys(n.conn).length}|${n.seq}`; if (EC && EC.k === k) return EC.by;
  const by = new Map<number, number>(), x = index();
  for (const id of Object.keys(n.conn)) { const w = worldId(id); if (w >= 0 && w < NET_SIZE) by.set(x.emp[w], (by.get(x.emp[w]) || 0) + 1); }
  EC = { k, by }; return by;
}
function empIdx(p: NetProfile) { return EMPLOYERS.findIndex(e => e.name === p.org); }
/** People you both know: your connections at their employer, plus a few more as your network grows. */
export function netMutuals(id: string): number {
  const p = netProfile(id); if (!p || p.kind === 'me') return 0;
  if (p.kind === 'staff') return Math.min(G.S.employees.length - 1, 3 + Math.floor(connCount() / 12));
  const by = connEmployers(), same = by.get(empIdx(p)) || 0, total = connCount(), h = hstr(id, 31);
  const office = p.office ? Math.floor(rel(p.office) / 15) : p.co ? Math.floor(prel(p.co) / 15) : 0;
  return Math.max(0, Math.min(60, same - (isConn(id) ? 1 : 0) + office + Math.floor(total / 30 * ((h % 100) / 100))));
}
const lvIdx = (p: NetProfile) => Math.max(0, LEVEL_IDS.indexOf(p.level as 'mid'));
/** Whether you have dealt with this person in the game: staff, applicants, and contacts whose office or firm knows you. */
export function netMet(p: NetProfile) { return p.kind === 'staff' || p.kind === 'applicant' || (p.kind === 'exec' && prel(p.co!) > 0) || (p.kind === 'gov' && rel(p.office!) >= MET_REL); }
/** Chance they accept a connection request. */
export function acceptOdds(id: string): number {
  const S = G.S, p = netProfile(id); if (!p) return 0;
  if (p.kind === 'staff') return 0.97; if (p.kind === 'applicant') return 0.92;
  let o = 0.5 - lvIdx(p) * 0.05 + Math.min(0.3, S.rep / 200) + Math.min(0.25, netMutuals(id) * 0.04) + (netPremium() ? 0.05 : 0);
  if (p.kind === 'exec') o = 0.2 + prel(p.co!) / 80; else if (p.kind === 'gov') o = (rel(p.office!) >= MET_REL ? 0.45 : 0.1) + rel(p.office!) / 120;
  else if (p.kind === 'rival') o = 0.08 + S.rep / 250;
  else if (p.orgKind === 'gov') o -= 0.12 - Math.min(0.2, rel(p.office!) / 150); else if (p.co) o += Math.min(0.15, prel(p.co) / 200);
  return Math.max(0.03, Math.min(0.95, o));
}
export type ConnState = 'self' | 'connected' | 'sent' | 'incoming' | 'none';
export function connState(id: string): ConnState { const n = net(); return id === 'me' ? 'self' : n.conn[id] != null ? 'connected' : n.out[id] ? 'sent' : n.inc.some(x => x[0] === id) ? 'incoming' : 'none'; }
export function netConnect(id: string): string {
  const S = G.S, n = today(), p = netProfile(id); if (!p || id === 'me') return 'That profile is gone.';
  const st = connState(id); if (st === 'connected') return 'You are already connected.'; if (st === 'sent') return 'Your request is still pending.';
  if (st === 'incoming') return netAnswer(id, true);
  if (connCount() >= NET.maxConn) return `Rolodeck stops at ${NET.maxConn.toLocaleString()} connections. Remove a few to add more.`;
  if (netLimits().req <= 0) return `You have sent ${netLimits().reqMax} requests today, the daily limit.${netPremium() ? '' : ' Rolodeck Premium raises it.'}`;
  const e = adminTask('Sending a connection request', NET.reqE, NET.reqH); if (e) return e;
  n.reqN = (n.reqN || 0) + 1;
  n.out[id] = [S.day + 1 + G.rng.int(0, p.kind === 'staff' ? 0 : 3), G.rng.chance(acceptOdds(id)) ? 1 : 0];
  changed(); return '';
}
export function netWithdraw(id: string) { delete net().out[id]; changed(); return ''; }
export function netAnswer(id: string, yes: boolean): string {
  const n = net(), i = n.inc.findIndex(x => x[0] === id); if (i < 0) return 'That request is gone.';
  n.inc.splice(i, 1); if (yes) { n.conn[id] = G.S.day; n.seq++; }
  changed(); return '';
}
export function netRemove(id: string) { delete net().conn[id]; net().seq++; changed(); return ''; }
export interface ConnRow { id: string; p: NetProfile; since: number }
export function netConnections(): ConnRow[] { const n = net(), out: ConnRow[] = []; for (const id of Object.keys(n.conn)) { const p = netProfile(id); if (p) out.push({ id, p, since: n.conn[id] }); else delete n.conn[id]; } return out.sort((a, b) => b.since - a.since); }
export const netIncoming = () => net().inc.map(([id, d]) => ({ id, d, p: netProfile(id)! })).filter(x => x.p);
export const netSent = () => Object.entries(net().out).map(([id, v]) => ({ id, due: v[0], p: netProfile(id)! })).filter(x => x.p);

/** People you may know: staff and contacts you have met, then people at employers where you already know someone. */
export function netSuggest(max = 8): string[] {
  const S = G.S, n = net(), out: string[] = [], add = (id: string) => { if (out.length < max && connState(id) === 'none' && !out.includes(id)) out.push(id); };
  for (const e of [...S.employees].sort((a, b) => (b.hiredDay || 0) - (a.hiredDay || 0)).slice(0, 40)) add('p:' + e.id);
  for (const co of PRIMES as string[]) if (prel(co) > 0) add('x:' + co);
  for (const b of BUYERS) if (rel(b.id) >= MET_REL) add('g:' + b.id);
  const x = index(), wk = Math.floor(S.day / 7), offices = BUYERS.filter(b => rel(b.id) > 0).map(b => EMPLOYERS.findIndex(e => e.office === b.id)), by = connEmployers();
  const want = new Set<number>([...offices, ...by.keys()]);
  for (let i = 0; i < 4000 && out.length < max; i++) { const w = mix(mix(seed(), wk), i) % NET_SIZE; if ((want.size === 0 || want.has(x.emp[w]) || i > 1500) && !n.pull[w]) add(String(w)); }
  return out;
}

// ---------- search ----------
export interface NetQuery { q?: string; fn?: string; lv?: string; emp?: string; ag?: string; clr?: string; loc?: string; kind?: string; page?: number }
export const PAGE = 20;
export function netSearch(f: NetQuery): { total: number; ids: string[]; pages: number; page: number } {
  const S = G.S, x = index(), q = (f.q || '').trim().toLowerCase(), words = q ? q.split(/\s+/) : [];
  const fnI = f.fn ? (f.fn === GOV_FN ? 255 : FN_IDS.indexOf(f.fn as 'swe')) : -1, lvI = f.lv ? LEVEL_IDS.indexOf(f.lv as 'mid') : -1, clI = f.clr ? CLR.indexOf(f.clr) : -1, loI = f.loc ? NET_LOCS.indexOf(f.loc) : -1;
  const empOk = new Uint8Array(EMPLOYERS.length); let anyEmp = false;
  EMPLOYERS.forEach((e, i) => { const ok = (!f.emp || e.name === f.emp) && (!f.ag || e.agency === f.ag) && (!f.kind || e.kind === f.kind); empOk[i] = ok ? 1 : 0; if (!ok) anyEmp = true; });
  // which first and last names, employers and functions each word can match
  const wm = words.map(w => ({ w, f: FIRSTS.map(n => n.toLowerCase().startsWith(w)), l: LASTS.map(n => n.toLowerCase().startsWith(w)), e: EMPLOYERS.map(e => e.name.toLowerCase().includes(w) || (e.office ? buyer(e.office).short.toLowerCase().includes(w) : false)) }));
  const ids: string[] = []; let total = 0; const page = Math.max(0, f.page || 0), lo = page * PAGE, hi = lo + PAGE;
  const hit = (id: string) => { if (total >= lo && total < hi) ids.push(id); total++; };
  // people the game tracks come first when the search is by name or is about your own company
  if (words.length || f.emp === S.player.company) {
    const special: string[] = [...S.employees.map(e => 'p:' + e.id), ...(PRIMES as string[]).map(c => 'x:' + c), ...BUYERS.map(b => 'g:' + b.id), ...((S as any).rivals || []).map((r: any) => 'r:' + r.name)];
    for (const id of special) { const p = netProfile(id); if (!p) continue;
      if (f.emp && p.org !== f.emp) continue; if (!f.emp && anyEmp && p.kind === 'staff') continue;
      if (fnI >= 0 && p.fn !== f.fn) continue; if (lvI >= 0 && p.level !== f.lv) continue; if (clI >= 0 && p.clearance !== f.clr) continue; if (loI >= 0 && p.loc !== f.loc) continue;
      if (f.ag && (!p.office || buyer(p.office).agency !== f.ag)) continue; if (f.kind && p.orgKind !== f.kind) continue;
      const hay = (p.name + ' ' + p.title + ' ' + p.org).toLowerCase(); if (words.every(w => hay.includes(w))) hit(id); }
  }
  if (f.emp !== S.player.company) for (let n = 0; n < NET_SIZE; n++) {
    if (!empOk[x.emp[n]]) continue; if (fnI >= 0 && x.fn[n] !== fnI) continue; if (lvI >= 0 && x.lv[n] !== lvI) continue; if (clI >= 0 && x.clr[n] !== clI) continue; if (loI >= 0 && x.loc[n] !== loI) continue;
    let ok = true; for (const m of wm) if (!(m.f[x.fi[n]] || m.l[x.li[n]] || m.e[x.emp[n]])) { ok = worldProfile(n).title.toLowerCase().includes(m.w); if (!ok) break; }
    if (ok) hit(String(n));
  }
  return { total, ids, pages: Math.max(1, Math.ceil(total / PAGE)), page };
}

// ---------- posting ----------
export const POST_KINDS: { k: NetPost['k']; name: string; hint: string }[] = [
  { k: 'win', name: 'A win', hint: 'Announce a contract award. A little reputation.' }, { k: 'hire', name: 'A new hire', hint: 'Welcome someone who joined in the last month. They notice.' },
  { k: 'job', name: 'A job opening', hint: 'More applicants on your open requisitions for a few days.' }, { k: 'thought', name: 'A thought', hint: 'An opinion about the industry. Small reputation, sometimes a new contact.' }, { k: 'share', name: 'A news article', hint: 'Share this week\'s Beltway Ledger. Your people and customer contacts react.' },
  { k: 'life', name: 'Personal news', hint: 'Share an engagement, a wedding or a baby. People love it: your team, your partners, even contracting officers.' },
];
const THOUGHTS = ['Capture is a year of listening and a month of writing. Most firms get the ratio backwards.', 'The best past performance reference is a contracting officer who picks up when you call.', 'Small businesses do not lose on price as often as they think. They lose on proof.', 'Hire the person who asks what the customer is worried about.', 'A compliant proposal is the price of admission, not the strategy.', 'If your indirect rates surprise you in December, they were wrong in March.'];
/** What you could post about right now. */
export function postOptions() {
  const S = G.S, wins = S.contracts.filter(c => c.startDay > S.day - 30 && !c.terminated).sort((a, b) => b.startDay - a.startDay), hires = S.employees.filter(e => (e.hiredDay || 0) > S.day - 30).sort((a, b) => (b.hiredDay || 0) - (a.hiredDay || 0));
  const wk = weeklyNews(), arts = [wk.lead, ...wk.briefs].filter(Boolean) as { head: string; body: string }[];
  const lm = recentMilestone(), life = lm && !net().posts.some(p => p.k === 'life' && p.ref === String(lm.d)) ? lm : null;
  return { wins, hires, reqs: S.reqs, arts, life, thought: THOUGHTS[(Math.floor(S.day / 3) + net().posts.length) % THOUGHTS.length] };
}
const postsSince = (d: number) => net().posts.filter(p => p.d > d).length;
const mktStrength = () => G.S.employees.filter(e => e.fn === 'mkt' && !e.assign.startsWith('c:') && e.assign !== 'bench').reduce((a, e) => a + personOutput(e), 0);
const EMP_COMMENTS: Record<string, string[]> = { life: ['Congratulations!!', 'So happy for you!', 'This is the best news.'], win: ['Proud to be on this team.', 'The proposal crew earned this one.', 'Let\'s go deliver it.'], hire: ['Welcome aboard!', 'Glad you are here.', 'Great addition to the team.'], job: ['Good place to work. Apply.', 'I can vouch for the team.', 'Sharing with a few people I know.'], thought: ['This is how we actually run things.', 'Saving this one.', 'Hard agree.'], share: ['Worth a read before Monday.', 'We should talk about this at standup.', 'Seen this coming for a while.'] };
const LOW_COMMENTS = ['Would be nice to hear this internally first.', 'Noted.'];
const CONN_COMMENTS: Record<string, string[]> = { life: ['Congratulations to you both.', 'Wonderful news. Enjoy every minute.', 'Big congratulations.'], win: ['Congratulations, well earned.', 'Great news. Let\'s find something to team on.', 'Congrats to the whole team.'], hire: ['Great hire.', 'Congratulations to you both.'], job: ['Passing this along.', 'Know someone who fits. Will send them your way.'], thought: ['Well said.', 'Mostly agree, except the part about price.', 'Needed to hear this today.'], share: ['Thanks for sharing.', 'Interesting read.', 'This matches what we are seeing.'] };
function makePost(k: NetPost['k'], text: string, ref: string | undefined, power: number, by?: string): NetPost {
  const S = G.S, n = net(), rng = G.rng, conns = Object.keys(n.conn), week = postsSince(S.day - 7), dim = 1 / (1 + week);
  // who reacts: a share of your connections, most of your happier employees, and strangers in proportion to your following
  const q = ({ life: 0.7, win: 0.5, hire: 0.4, job: 0.22, thought: 0.3, share: 0.28 } as Record<string, number>)[k];
  const likes: string[] = [];
  for (const e of S.employees) if (likes.length < 14 && rng.chance((e.morale / 100) * (k === 'win' || k === 'hire' || k === 'life' ? 0.6 : 0.3) * Math.min(1, 12 / Math.max(12, S.employees.length) + 0.15))) likes.push('p:' + e.id);
  const want = Math.round(Math.pow(conns.length, 0.8) * q * (0.7 + rng.next() * 0.6));
  for (let i = 0; i < want && likes.length < 40 && conns.length; i++) { const id = conns[rng.int(0, conns.length - 1)]; if (!likes.includes(id)) likes.push(id); }
  const total = likes.length + Math.round(followers() * 0.02 * q * (0.5 + rng.next()) * dim);
  const com: [string, string][] = [];
  const staffL = likes.filter(x => x.startsWith('p:')), connL = likes.filter(x => !x.startsWith('p:') || !S.employees.some(e => 'p:' + e.id === x));
  for (const id of staffL.slice(0, 2)) { const e = S.employees.find(x => 'p:' + x.id === id); if (e && rng.chance(0.6)) com.push([id, e.morale < 40 ? rng.pick(LOW_COMMENTS) : rng.pick(EMP_COMMENTS[k])]); }
  for (const id of connL.slice(0, 2)) if (rng.chance(0.5)) com.push([id, rng.pick(CONN_COMMENTS[k])]);
  // effects: modest, capped, and smaller for every other post this week
  const fx: string[] = [], m = dim * power;
  if (k === 'win') { const r = Math.min(0.6, 0.15 + total * 0.02) * m; addRep(r); fx.push(`reputation +${r.toFixed(2)}`); }
  if (k === 'thought') { const r = Math.min(0.3, 0.05 + total * 0.01) * m; addRep(r); fx.push(`reputation +${r.toFixed(2)}`); if (rng.chance(0.25 * m)) { S.contacts++; fx.push('1 new contact'); } }
  if (k === 'hire') { const e = S.employees.find(x => x.id === ref); if (e) { e.morale = Math.min(100, e.morale + 3 * m); fx.push(`${e.name.split(' ')[0]}'s morale +${(3 * m).toFixed(1)}`); } }
  if (k === 'job') { const b = Math.min(1.5, 0.4 + total * 0.04) * m; for (const r of S.reqs) if (!ref || r.id === ref) r.acc += b; if (S.reqs.length) fx.push(`about ${b.toFixed(1)} more applicant${b >= 1.5 ? 's' : ''} per open requisition`); }
  if (k === 'share' || k === 'win') { let c = 0; for (const id of likes) { if (c >= 3) break; const p = id.startsWith('g:') ? netProfile(id) : worldId(id) >= 0 ? worldProfile(+id) : null; if (p?.office) { addRel(p.office, 0.4 * m); c++; } else if (p?.co) { addPrel(p.co, 0.4 * m); c++; } } if (c) fx.push(`a small nudge with ${c} customer or partner contact${c === 1 ? '' : 's'}`); }
  if (k === 'life') { const r = Math.min(0.4, 0.1 + total * 0.01) * m; addRep(r); for (const e of S.employees) e.morale = Math.min(100, e.morale + 0.6 * m); fx.push(`reputation +${r.toFixed(2)}, the team is happy for you`); }
  if (k === 'share') { const r = Math.min(0.15, total * 0.006) * m; addRep(r); fx.push(`reputation +${r.toFixed(2)}`); }
  if (k === 'share') for (const [id] of com) { const e = S.employees.find(x => 'p:' + x.id === id); if (e) e.morale = Math.min(100, e.morale + 0.5); }
  const p: NetPost = { id: n.seq++, d: S.day, h: Math.round(S.hour * 10) / 10, k, t: text.slice(0, 280), ref, likes, n: total, com, by, fx: fx.join(', ') };
  n.posts.unshift(p); if (n.posts.length > NET.maxPosts) n.posts.length = NET.maxPosts;
  return p;
}
export function netPost(k: NetPost['k'], ref?: string, custom?: string): string {
  const S = G.S, o = postOptions(); let text = (custom || '').trim();
  if (net().posts.some(p => p.d === S.day && !p.by) ) { const mine = net().posts.filter(p => p.d === S.day && !p.by).length; if (mine >= 3) return 'Three posts in a day is plenty. More than that and people mute you.'; }
  if (k === 'win') { const c = o.wins.find(x => x.id === ref) || o.wins[0]; if (!c) return 'No award in the last 30 days to announce.'; ref = c.id; text ||= `Proud to share that ${S.player.company} was awarded ${c.title}${c.office ? ` by ${buyer(c.office).short}` : ''}. Thank you to the team that wrote it and the team that will deliver it.`; if (net().posts.some(p => p.k === 'win' && p.ref === ref)) return 'You already announced that award.'; }
  if (k === 'hire') { const e = o.hires.find(x => x.id === ref) || o.hires[0]; if (!e) return 'Nobody joined in the last 30 days.'; ref = e.id; text ||= `Welcome ${e.name}, who joins ${S.player.company} as ${titleOf(e)}.`; if (net().posts.some(p => p.k === 'hire' && p.ref === ref)) return 'You already welcomed them.'; }
  if (k === 'job') { const r = o.reqs.find(x => x.id === ref) || o.reqs[0]; if (!r) return 'You have no open requisitions to post.'; ref = r.id; text ||= `${S.player.company} is hiring: ${titleOf(r as any)}${r.clearance !== 'None' ? `, ${r.clearance} clearance` : ''}, ${r.mode}. Message me or apply on HireHarbor.`; }
  if (k === 'thought') text ||= o.thought;
  if (k === 'life') { if (!o.life) return 'No personal news in the last month.'; ref = String(o.life.d); text ||= o.life.text; }
  if (k === 'share') { const a = o.arts[+(ref || 0)] || o.arts[0]; if (!a) return 'Nothing in the paper this week.'; ref = a.head; text = (text ? text + ' ' : '') + `Shared from The Beltway Ledger: "${a.head}"`; if (net().posts.some(p => p.k === 'share' && p.ref === ref)) return 'You already shared that article.'; }
  const e = adminTask('Writing a post', NET.postE, NET.postH); if (e) return e;
  const p = makePost(k, text, ref, 1);
  log(`You posted on Rolodeck${p.fx ? `: ${p.fx}` : ''}.`);
  changed(); return '';
}
/** Reactions arrive over two days. */
export function postShown(p: NetPost) { const S = G.S, hrs = (S.day - p.d) * 24 + (S.hour - (p.h || 9)), f = Math.max(0.08, Math.min(1, hrs / 36)); return { likes: p.likes.slice(0, Math.max(p.likes.length ? 1 : 0, Math.round(p.likes.length * f))), n: Math.max(p.likes.length ? 1 : 0, Math.round(p.n * f)), com: p.com.slice(0, Math.round(p.com.length * Math.min(1, hrs / 20))) }; }
export const netPosts = () => net().posts;

// ---------- the feed ----------
export interface NetFeedItem { key: string; d: number; who: string; whoName: string; whoLine: string; text: string; kind: string; n: number; post?: NetPost; art?: number; link?: string }
const WORLD_POSTS: Record<string, string[]> = { swe: ['Shipped the migration on a Friday and nothing broke. Framing this day.', 'Reminder that "lift and shift" is two different projects.'], cyber: ['Passed the assessment. The findings list was shorter than the celebration email.', 'Your password policy is not a security program.'], data: ['The dashboard nobody asked for is now the one everybody opens.', 'Clean data is a staffing decision.'], itops: ['Closed ticket 10,000 today. It was a printer.'], pm: ['Green status reports three months running. Suspicious, so I checked. Still green.', 'Transition-in done in 28 days. Thank you to a patient customer.'], ba: ['Sat with the users for a day. Deleted half the requirements.'],
  bd: ['Industry day season. If you see me, I have already read the forecast.', 'A teaming partner who returns calls is worth two with a bigger logo.'], prop: ['Submitted with four hours to spare, which in proposal time is a week.', 'Page limits are a gift.'], contracts: ['Read the whole modification. Found the thing. Always read the whole modification.'], fin: ['Provisional billing rates approved. Small joys.'], hr: ['Open enrollment is closed. Please stop emailing me.'], recruit: ['Hiring three cleared engineers this month. Yes, I know.', 'If you have an active clearance and a pulse, my inbox is open.'], legal: ['The protest was denied. Carry on.'], mkt: ['New capability statement, no stock photo of a handshake.'], fso: ['Annual security briefing is due. It is twelve minutes. You can do it.'], admin: ['Booked 14 trips this week. Nobody missed a flight.'],
  gov: ['Our office posted its forecast for next year. Read it before you ask me what is coming.', 'Industry day next month. Come with questions about the requirement, not a pitch.', 'Thank you to the vendors who answered the sources sought with specifics.'] };
export function netFeed(): NetFeedItem[] {
  const S = G.S, n = net(), out: NetFeedItem[] = [], x = index(), me = meProfile();
  for (const p of n.posts) if (S.day - p.d <= 21) { const sh = postShown(p); out.push({ key: 'p' + p.id, d: p.d + (p.h || 9) / 24, who: 'me', whoName: p.by ? `${S.player.company}` : me.name, whoLine: p.by ? `Company page · posted by ${p.by}` : me.headline, text: p.t, kind: p.k, n: sh.n, post: p }); }
  // awards and losses from the game's log, told by the people involved
  for (const l of S.log) { if (S.day - l.day > 21) break;
    const m = /lost (.+?) to ([A-Z][\w&' ]+?)[.,]/.exec(l.text) || /([A-Z][\w&' ]+?) won (.+?)[.,]/.exec(l.text.startsWith('You won') ? '' : l.text);
    if (m) { const rv = (S as any).rivals?.find((r: any) => l.text.includes(r.name)); if (rv) { const rp = netProfile('r:' + rv.name)!; out.push({ key: 'l' + l.day + rv.name, d: l.day + 0.6, who: rp.id, whoName: rp.name, whoLine: rp.headline, text: `Proud of the ${rv.name} team for another award. On to transition.`, kind: 'rival', n: 20 + hstr(rv.name + l.day) % 90 }); } }
    else if (l.text.startsWith('Market news:')) out.push({ key: 'm' + l.day + l.text.length, d: l.day + 0.4, who: '', whoName: 'The Beltway Ledger', whoLine: 'Trade paper', text: l.text.replace('Market news: ', ''), kind: 'news', n: 30 + hstr(l.text) % 200, link: 'beltwayledger.web' }); }
  // this week's paper, to share
  const wk = weeklyNews(), arts = [wk.lead, ...wk.briefs].filter(Boolean) as { head: string; body: string }[], mon = S.day - ((S.day - 1) % 7);
  arts.slice(0, 2).forEach((a, i) => out.push({ key: 'a' + wk.week + i, d: mon + 0.3 - i * 0.01, who: '', whoName: 'The Beltway Ledger', whoLine: 'Trade paper · this week', text: `${a.head}. ${a.body}`, kind: 'news', n: 40 + hstr(a.head) % 300, art: i, link: 'beltwayledger.web' }));
  out.push(...pressFeed()); // press coverage about you (sim/brand.ts)
  // new hires and anniversaries
  for (const e of S.employees) if ((e.hiredDay || -99) > S.day - 10 && isConn('p:' + e.id)) out.push({ key: 'h' + e.id, d: (e.hiredDay || 0) + 0.5, who: 'p:' + e.id, whoName: e.name, whoLine: `${titleOf(e)} at ${S.player.company}`, text: `I am happy to share that I am starting a new position as ${titleOf(e)} at ${S.player.company}.`, kind: 'move', n: 15 + hstr(e.id) % 60 });
  const conns = Object.keys(n.conn).filter(id => worldId(id) >= 0);
  for (let i = 0; i < Math.min(5, conns.length); i++) { const dd = S.day - i * 2, id = conns[mix(mix(seed(), dd), 77) % conns.length], w = +id, p = worldProfile(w), list = WORLD_POSTS[p.fn] || WORLD_POSTS.pm, ann = mix(w, dd) % 4 === 0;
    out.push({ key: 'c' + id + dd, d: dd + 0.2 + (mix(w, 3) % 50) / 100, who: id, whoName: p.name, whoLine: p.headline, text: ann ? `Celebrating ${Math.max(1, yearNow() - p.jobs[0].from)} year${yearNow() - p.jobs[0].from > 1 ? 's' : ''} at ${p.org}. Grateful for the team.` : list[mix(w, dd) % list.length], kind: ann ? 'move' : 'chat', n: 5 + mix(w, dd + 1) % 70 }); }
  // the wider industry
  for (let i = 0; i < 5; i++) { const dd = S.day - i, w = mix(mix(seed(), dd), 91 + i) % NET_SIZE, p = worldProfile(w), list = WORLD_POSTS[p.fn] || WORLD_POSTS.pm; void x;
    out.push({ key: 'w' + w + dd, d: dd + 0.1 + (mix(w, 5) % 60) / 100, who: String(w), whoName: p.name, whoLine: p.headline, text: list[mix(w, dd) % list.length], kind: 'chat', n: 3 + mix(w, dd + 2) % 140 }); }
  const seen = new Set<string>();
  return out.filter(i => { const k = i.who + i.text; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => b.d - a.d).slice(0, 30);
}
/** Two recent posts on someone's profile. */
export function profilePosts(p: NetProfile): string[] { const h = hstr(p.id, 41), list = WORLD_POSTS[p.fn] || WORLD_POSTS.pm; return p.kind === 'me' ? [] : [...new Set([list[h % list.length], list[(h >>> 5) % list.length]])]; }

// ---------- messaging ----------
export type MsgKind = 'chat' | 'intro' | 'meet' | 'recruit';
export const MSG_KINDS: { k: MsgKind; name: string; hint: string }[] = [{ k: 'chat', name: 'Just say hello', hint: 'Keeps a relationship warm.' }, { k: 'intro', name: 'Ask for an introduction', hint: 'They introduce you to someone senior where they work.' }, { k: 'meet', name: 'Ask for a meeting', hint: 'Customer and partner contacts can agree to sit down.' }, { k: 'recruit', name: 'Recruit them', hint: 'If they are interested they join your candidates in People.' }];
const worldOf = (p: NetProfile) => p.kind === 'world' ? +p.id : -1;
/** Which kinds of message make sense for this person. */
export function msgKinds(p: NetProfile): MsgKind[] {
  if (p.kind === 'me') return [];
  const out: MsgKind[] = ['chat'];
  if (isConn(p.id) && p.kind !== 'staff' && p.kind !== 'applicant' && lvIdx(p) < 7) out.push('intro');
  if ((p.office || p.co) && p.kind !== 'staff') out.push('meet');
  if (p.kind === 'world' && p.orgKind !== 'gov') out.push('recruit');
  return out;
}
/** Chance of a useful answer, for the hint next to the button. */
export function replyOdds(id: string, k: MsgKind): number {
  const S = G.S, p = netProfile(id); if (!p) return 0;
  const c = isConn(id) ? 1 : 0, lv = lvIdx(p), R2 = p.office ? rel(p.office) : p.co ? prel(p.co) : 0;
  if (p.kind === 'staff') return 0.98;
  let o = 0;
  if (k === 'chat') o = 0.22 + c * 0.5 + R2 / 200 - lv * 0.02;
  if (k === 'intro') o = c ? 0.45 + R2 / 200 + Math.min(0.2, S.rep / 300) : 0;
  if (k === 'meet') o = (p.kind === 'gov' || p.kind === 'exec' ? 0.15 : 0.08) + c * 0.25 + R2 / 110 + Math.min(0.15, S.rep / 400) - lv * 0.015;
  if (k === 'recruit') { const L = LEVELS[lv] || LEVELS[2]; o = (0.16 + c * 0.14 + (p.open ? 0.3 : 0) + Math.min(0.2, S.rep / 250) - lv * 0.02) * (S.rep < L.rep ? 0.2 : 1) * (p.orgKind === 'prime' ? 0.8 : 1); }
  return Math.max(0.02, Math.min(0.95, o + (netPremium() ? 0.05 : 0)));
}
const MY_TEXT: Record<MsgKind, (p: NetProfile) => string> = {
  chat: p => `Hi ${p.name.split(' ')[0]}, saw your profile and wanted to say hello. How are things at ${p.org}?`,
  intro: p => `Hi ${p.name.split(' ')[0]}, would you be willing to introduce me to someone senior at ${p.org}? Happy to return the favor.`,
  meet: p => `Hi ${p.name.split(' ')[0]}, could I get 30 minutes on your calendar? I would like to understand what ${p.office ? 'your office' : p.org} needs this year.`,
  recruit: p => `Hi ${p.name.split(' ')[0]}, we are growing and your background in ${p.fnName.toLowerCase()} stood out. Would you be open to a conversation about joining ${G.S.player.company}?`,
};
export const netThread = (id: string) => net().msgs[id] || [];
export function netThreads() { const n = net(); return Object.keys(n.msgs).map(id => ({ id, p: netProfile(id), last: n.msgs[id][n.msgs[id].length - 1], waiting: n.pend.some(x => x.p === id) })).filter(x => x.p && x.last).sort((a, b) => b.last.d - a.last.d) as { id: string; p: NetProfile; last: Msg; waiting: boolean }[]; }
/** Replies waiting for you, newest first. */
export function netInbox() { return netThreads().filter(t => !t.last.me).map(t => ({ from: t.p.name, org: t.p.org, day: t.last.d, text: t.last.t, id: t.id })); }
function say(id: string, me: 0 | 1, t: string) {
  const n = net(), th = (n.msgs[id] ||= []); th.push({ d: G.S.day, me, t }); if (th.length > NET.maxMsgs) th.splice(0, th.length - NET.maxMsgs);
  const ids = Object.keys(n.msgs); if (ids.length > NET.maxThreads) { const old = ids.filter(i => !n.pend.some(x => x.p === i)).sort((a, b) => n.msgs[a][n.msgs[a].length - 1].d - n.msgs[b][n.msgs[b].length - 1].d)[0]; if (old) delete n.msgs[old]; }
}
export function netMessage(id: string, k: MsgKind): string {
  const S = G.S, n = today(), p = netProfile(id); if (!p) return 'That profile is gone.';
  if (!msgKinds(p).includes(k)) return 'That kind of message does not fit this person.';
  if (n.pend.some(x => x.p === id)) return `You are still waiting to hear back from ${p.name.split(' ')[0]}.`;
  const last = netThread(id).filter(m => m.me).pop(); if (last && S.day - last.d < 5 && p.kind !== 'staff') return `You wrote to ${p.name.split(' ')[0]} ${S.day - last.d} day${S.day - last.d === 1 ? '' : 's'} ago. Give it a week.`;
  if (k === 'recruit' && movedTo(worldOf(p))) return 'They are already in your hiring pipeline.';
  if (netLimits().msg <= 0) return `You have sent ${netLimits().msgMax} messages today, the daily limit.${netPremium() ? '' : ' Rolodeck Premium raises it.'}`;
  const e = adminTask('Writing a message on Rolodeck', NET.msgE, NET.msgH); if (e) return e;
  n.msgN = (n.msgN || 0) + 1;
  say(id, 1, MY_TEXT[k](p));
  const c = isConn(id), ok = G.rng.chance(replyOdds(id, k));
  n.pend.push({ p: id, k, due: S.day + (p.kind === 'staff' ? 1 : 1 + G.rng.int(0, c ? 1 : 4)), ok: ok ? 1 : 0 });
  changed(); return '';
}
/** A generated person as a real candidate: same name, function, level, title and clearance, and the skill their profile hinted at. */
function toCandidate(w: number): Person {
  const p = worldProfile(w), fn = p.fn as Person['fn'], c = withContacts({ id: G.rng.id(), name: p.name, fn, level: p.level, title: p.title, skill: worldSkill(w), salary: Math.round(salaryFor(fn, p.level, p.clearance) * (1.04 + (R(w, 23) % 9) / 100) / 1000) * 1000, clearance: p.clearance, look: randomLook(), morale: 74, mode: 'remote', assign: FUNCTIONS[fn].ws,
    wantsMode: p.loc === 'Remote' ? 'remote' : ['hybrid', 'any', 'onsite', 'hybrid'][R(w, 24) % 4], met: true });
  (c as any).net = w; (c as any).via = 'rolodeck';
  return c;
}
function resolve(x: Pend) {
  const S = G.S, n = net(), p = netProfile(x.p); if (!p) return;
  const f = p.name.split(' ')[0], k = x.k as MsgKind;
  if (!x.ok) { // half the time silence, half a polite no
    if (G.rng.chance(0.5) || k === 'chat') return;
    say(x.p, 0, k === 'recruit' ? `Thanks for thinking of me. I am happy at ${p.org} for now.` : k === 'meet' ? (p.orgKind === 'gov' ? 'I have to keep vendor meetings to industry days for now. Watch our forecast.' : 'My calendar is underwater this quarter. Try me after the fiscal year closes.') : 'I do not know anyone well enough there to make that introduction. Sorry.');
    note(`${p.name} replied to your message.`, x.p, 'msg/' + x.p, true); return;
  }
  if (k === 'chat') {
    say(x.p, 0, p.kind === 'staff' ? 'Thanks for checking in, boss. All good on my end.' : p.orgKind === 'gov' ? `Good to hear from you. Busy season here. Keep an eye on our forecast.` : `Doing well, thanks. Busy at ${p.org}. Let's catch up at the next industry day.`);
    if (p.kind === 'staff' && p.person) p.person.morale = Math.min(100, p.person.morale + 1); else if (p.office) addRel(p.office, 0.6); else if (p.co) addPrel(p.co, 0.8); else if (G.rng.chance(0.2)) S.contacts++;
  } else if (k === 'intro') {
    // someone senior at the same employer, found by number so it is the same person every time
    const ei = empIdx(p), x2 = index(); let t = -1;
    for (let i = 0; i < 3000 && t < 0; i++) { const w = mix(hstr(x.p, 61), i) % NET_SIZE; if (x2.emp[w] === ei && x2.lv[w] >= 4 && !n.conn[String(w)] && String(w) !== x.p) t = w; }
    if (t < 0) { say(x.p, 0, 'I asked around, but nobody senior here is taking introductions right now.'); }
    else { const tp = worldProfile(t); n.conn[String(t)] = S.day; n.seq++; delete n.out[String(t)]; say(x.p, 0, `Happy to. I connected you with ${tp.name}, our ${tp.title}. Mention my name.`); note(`${f} introduced you to ${tp.name}, ${tp.title} at ${tp.org}.`, String(t), 'p/' + t); return; }
  } else if (k === 'meet') {
    n.meet[x.p] = S.day + 14;
    say(x.p, 0, p.orgKind === 'gov' ? 'I can do 30 minutes. Send an invite for sometime in the next two weeks.' : 'Sure, let\'s do it. Any afternoon in the next two weeks works.');
    note(`${p.name} agreed to a meeting. Hold it within 14 days.`, x.p, 'p/' + x.p); return;
  } else if (k === 'recruit') {
    const w = worldOf(p); if (w < 0 || movedTo(w)) return;
    const c = toCandidate(w); S.candidates.push(c); n.pull[w] = c.id;
    say(x.p, 0, `I have been thinking about a move. Send me the details. I would want about $${Math.round(c.salary / 1000)}k.`);
    note(`${p.name} is interested. They are in your candidates in People.`, x.p, 'p/' + x.p);
    log(`${p.name}, ${p.title} at ${p.org}, answered your message on Rolodeck and is open to an offer. They are under "People you have met" in hiring.`, 'good'); return;
  }
  note(`${p.name} replied to your message.`, x.p, 'msg/' + x.p);
}
/** Meetings people agreed to: who, where they work and the last day to hold it. */
export function netMeetings() { const S = G.S, n = net(); return Object.entries(n.meet).filter(([, d]) => d >= S.day).map(([id, until]) => ({ id, until, p: netProfile(id)! })).filter(x => x.p); }
export const MEET = { e: 8, h: 1.5, gov: 4, exec: 5 };
/** Hold a meeting someone agreed to. A customer who knows you well gets the usual lunch; otherwise it is a first sit-down. */
export function netHoldMeeting(id: string): string {
  const S = G.S, n = net(), p = netProfile(id); if (!p || !(n.meet[id] >= S.day)) return 'That meeting offer has lapsed.';
  let r = '';
  if (p.office && rel(p.office) >= 15) r = doAction('lunch', p.office) || '';
  else { r = adminTask(`Meeting with ${p.name}`, MEET.e, MEET.h); if (!r) { if (p.office) { addRel(p.office, MEET.gov + S.player.skills.bd * 0.3); log(`You sat down with ${p.name} at ${buyer(p.office).short}. They know your name now.`, 'good'); } else if (p.co) { addPrel(p.co, MEET.exec); log(`You met ${p.name} of ${p.co}. A step toward a seat on their team.`, 'good'); } } }
  if (r) return r;
  delete n.meet[id]; if (!n.conn[id]) { n.conn[id] = S.day; n.seq++; }
  changed(); return '';
}

// ---------- who viewed your profile (Premium) ----------
export function netViewers(): { id: string; p: NetProfile; d: number }[] {
  const S = G.S, wk = Math.floor(S.day / 7), k = 3 + Math.min(9, Math.floor(S.rep / 10) + Math.floor(net().posts.filter(p => p.d > S.day - 14).length)), out: { id: string; p: NetProfile; d: number }[] = [];
  const sent = Object.keys(net().out);
  for (let i = 0; i < k; i++) { const id = i < sent.length && i < 3 ? sent[i] : String(mix(mix(seed(), wk), 300 + i) % NET_SIZE), p = netProfile(id); if (p) out.push({ id, p, d: S.day - (mix(wk, i) % 7) }); }
  return out.sort((a, b) => b.d - a.d);
}
/** Views this week: everyone sees the number, Premium sees the names. */
export const netViewCount = () => netViewers().length + Math.floor(followers() / 60);

// ---------- your edits ----------
export function netSetProfile(head: string, about: string) { const n = net(); n.head = head.trim().slice(0, 120) || undefined; n.about = about.trim().slice(0, 400) || undefined; changed(); return ''; }

// ---------- company page and the marketing team ----------
export function companyPage() {
  const S = G.S, st = mktStrength(), who = S.employees.filter(e => e.fn === 'mkt' && !e.assign.startsWith('c:') && e.assign !== 'bench').sort((a, b) => personOutput(b) - personOutput(a))[0] || null;
  const every = !who ? 0 : st >= 3 ? 2 : st >= 1.5 ? 3 : 5, power = Math.min(1.2, 0.35 + st * 0.3);
  return { who, strength: st, every, power, posts: net().posts.filter(p => p.by), followers: followers(), last: net().mk || 0 };
}
function marketingPost() {
  const S = G.S, n = net(), cp = companyPage(); if (!cp.who || S.day - (n.mk || 0) < cp.every) return;
  const o = postOptions(), by = `${cp.who.name}, ${titleOf(cp.who)}`;
  const win = o.wins.find(c => !n.posts.some(p => p.k === 'win' && p.ref === c.id)), hire = o.hires.find(e => e.id !== cp.who!.id && !n.posts.some(p => p.k === 'hire' && p.ref === e.id)), req = o.reqs.find(r => !n.posts.some(p => p.k === 'job' && p.ref === r.id && p.d > S.day - 10));
  let p: NetPost | null = null;
  if (win) p = makePost('win', `${S.player.company} has been awarded ${win.title}${win.office ? ` by ${buyer(win.office).short}` : ''}. We are grateful for the trust and ready to deliver.`, win.id, cp.power, by);
  else if (req) p = makePost('job', `We are hiring: ${titleOf(req as any)}${req.clearance !== 'None' ? `, ${req.clearance} clearance` : ''}. Come build ${S.player.company} with us.`, req.id, cp.power, by);
  else if (hire) p = makePost('hire', `Please welcome ${hire.name}, our new ${titleOf(hire)}.`, hire.id, cp.power, by);
  else if (S.day - (n.mk || 0) >= cp.every * 2) p = makePost('thought', o.thought, undefined, cp.power * 0.7, by);
  if (p) n.mk = S.day;
}

// ---------- daily ----------
export function dailyNet() {
  const S = G.S, n = net(), rng = G.rng;
  // requests you sent
  for (const id of Object.keys(n.out)) { const [due, ok] = n.out[id]; if (S.day < due) continue; delete n.out[id];
    if (ok) { n.conn[id] = S.day; n.seq++; const p = netProfile(id); if (p) note(`${p.name} accepted your request.`, id, 'p/' + id, Object.keys(n.conn).length > 30 && rng.chance(0.7)); } }
  // people you hired yesterday usually want to connect with the boss
  for (const e of S.employees) if (e.hiredDay === S.day - 1) { const id = 'p:' + e.id; if (connState(id) === 'none' && rng.chance(0.85)) { if (S.employees.length > 60) { n.conn[id] = S.day; n.seq++; } else { n.inc.push([id, S.day]); note(`${e.name}, your new ${titleOf(e)}, wants to connect.`, id, 'network', true); } } }
  // strangers find you as your name gets around
  if (rng.chance(Math.min(0.55, 0.04 + S.rep / 160 + n.posts.filter(p => p.d > S.day - 7).length * 0.05)) && n.inc.length < 12) { const w = rng.int(0, NET_SIZE - 1), id = String(w); if (connState(id) === 'none' && !n.pull[w]) { n.inc.push([id, S.day]); } }
  if (n.inc.length) n.inc = n.inc.filter(x => S.day - x[1] <= 45 && netProfile(x[0]));
  // replies
  if (n.pend.length) { const due = n.pend.filter(x => S.day >= x.due); n.pend = n.pend.filter(x => S.day < x.due); for (const x of due) resolve(x); }
  // yesterday's posts: tell them who reacted
  for (const p of n.posts) if (p.d === S.day - 1 && !p.by && p.n > 0) { const first = p.likes[0] ? netProfile(p.likes[0]) : null; note(`${first ? first.name : 'Someone'}${p.n > 1 ? ` and ${p.n - 1} other${p.n > 2 ? 's' : ''}` : ''} liked your post.`, undefined, '', true); }
  for (const id of Object.keys(n.meet)) if (n.meet[id] < S.day) delete n.meet[id];
  marketingPost();
  // keep the save small
  const ids = Object.keys(n.conn); if (ids.length > 1500) { ids.sort((a, b) => n.conn[a] - n.conn[b]); for (const id of ids.slice(0, ids.length - 1500)) if (worldId(id) >= 0) delete n.conn[id]; n.seq++; }
}
void newsArchive;
/** A post on the company page from outside this file (marketing.ts shares press coverage). */
export const companyPost = (k: NetPost['k'], text: string, ref: string | undefined, power: number, by: string) => makePost(k, text, ref, power, by);
