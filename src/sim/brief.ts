// What an opportunity is actually about: a short statement of work, the program office contact and the
// customer's pain points. Derived from the opportunity id, so it costs no random draws and old saves get it too.
import { FIRST, LAST } from '../config/content';
import { buyer } from './opps';

const h = (s: string) => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0) / 4294967296; };
const pick = <T>(a: T[], s: string) => a[Math.floor(h(s) * a.length) % a.length];

const SOW: Record<string, string[]> = {
  swe: ['Modernize {sys} and move it off end-of-life servers without a service outage.', 'Run agile teams that ship working software to {office} every two weeks.', 'Keep {sys} running while new features land on a modern stack.'],
  cyber: ['Harden {sys} against the threats flagged in the last inspection and keep its authority to operate.', 'Staff the security operations watch for {office} around the clock.', 'Move {office} toward zero trust: identity first, then devices, then data.'],
  data: ['Pull {office} data out of spreadsheets into one platform leaders trust.', 'Build dashboards that answer the questions leadership asks every Monday.', 'Clean, govern and publish the data behind {sys} so analysts stop guessing.'],
  pm: ['Run the program management office for {sys}: schedules, risks, budgets and reports.', 'Bring order to a portfolio of projects that slipped last year.', 'Support the program manager with earned value, risk boards and briefings.'],
  ba: ['Map how {office} actually works today and write the requirements for what comes next.', 'Run process improvement on the paperwork that slows {office} down.', 'Translate mission needs into user stories the developers can build.'],
  itops: ['Run the help desk and field support for {office} staff.', 'Keep the network, servers and cloud accounts behind {sys} patched and up.', 'Consolidate data centers and move workloads to the cloud on schedule.'],
};
const SYS = ['the legacy case system', 'the logistics tracker', 'the grants portal', 'the personnel system', 'the mission planning tool', 'the financial system', 'the records archive', 'the field reporting app'];
const PAINS: Record<string, string[]> = {
  swe: ['Releases take months and break things', 'The last vendor left no documentation', 'Users built spreadsheets to work around the system', 'Only two people understand the old code', 'Security findings block every release'],
  cyber: ['The authority to operate expires soon', 'Too many alerts, not enough analysts', 'An inspector flagged weak identity controls', 'Nobody owns patching', 'Leadership wants a zero trust plan by spring'],
  data: ['Every office reports a different number', 'Data lives in a hundred spreadsheets', 'Leadership waits a week for answers', 'Nobody trusts the data quality', 'An audit found records with no owner'],
  pm: ['The schedule slipped twice last year', 'Budget reports arrive late and wrong', 'Risks surface only after they hit', 'Too many contractors, no single picture', 'Congress is asking questions'],
  ba: ['Requirements change every month', 'Processes live in people\'s heads', 'Forms take weeks to route', 'Developers and users do not talk', 'The last study sat on a shelf'],
  itops: ['Help desk tickets wait for days', 'Outages hit during peak season', 'Hardware is past end of life', 'The cloud bill keeps climbing', 'Remote staff cannot get onto the network'],
};
const POC_TITLE = ['Program Manager', 'Contracting Officer\'s Representative', 'Deputy Program Manager', 'Branch Chief', 'Project Officer'];

export interface OppBrief { sow: string; poc: string; pocTitle: string; pains: string[] }

/** Statement of work, program contact and three pain points for an opportunity. */
export function oppBrief(o: { id: string; domain?: string; office: string; tier?: string; lcats?: { fn: string }[] }): OppBrief | null {
  const fn = o && o.lcats && o.lcats[0] && o.lcats[0].fn, dom = fn && SOW[fn] ? fn : o && o.domain; // older recompetes kept a random domain; the staffing says what the work is
  if (!o || !dom || o.tier === 'vehicle' || o.tier === 'micro' || !SOW[dom]) return null;
  const off = buyer(o.office), id = o.id;
  const sow = pick(SOW[dom], id + 's').replace('{sys}', pick(SYS, id + 'y')).replace('{office}', off ? off.short : 'the office');
  const pool = PAINS[dom].slice(), pains: string[] = [];
  for (let i = 0; i < 3 && pool.length; i++) pains.push(pool.splice(Math.floor(h(id + 'p' + i) * pool.length) % pool.length, 1)[0]);
  return { sow, poc: `${pick(FIRST, id + 'f')} ${pick(LAST, id + 'l')}`, pocTitle: pick(POC_TITLE, id + 't'), pains };
}
