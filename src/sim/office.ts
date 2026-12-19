import { G, log, toast, money } from './ctx';
import { clearAmenities } from './amenities';
import { OFFICES } from '../config/balance';
import { BALANCE as B, LEVELS } from '../config/balance';
import { AGENCIES, COMPANY_PREFIX, COMPANY_SUFFIX, FUNCTIONS, SERVICES, type ServiceDomain } from '../config/content';
import { clamp } from '../core/modifiers';
import { post } from '../core/ledger';
import { branchSeats, seatsUsed, ttm, addRep, staffChanged } from './derived';
import { genCandidate, salaryFor } from './people';
import { checkAchievements } from './achievements';
import { itJoin } from './itops';
import { buyer, genOpp } from './opps';

export function leaseOffice(id: string) {
  const S = G.S, o = OFFICES.find(x => x.id === id)!;
  if (seatsUsed() > o.seats + branchSeats()) { toast('Too many people in seats for that office.', 'bad'); return; }
  // owned space: leaving it sells it back at 90% (brokers and transfer tax take the rest)
  const cur = OFFICES.find(x => x.id === S.office), sale = cur && cur.price ? Math.round(cur.price * 0.9) : 0;
  const cost = o.price || o.rent * 2;
  if (S.cash + sale < cost) { toast(o.price ? `You need ${money(cost)} to buy the ${o.name.toLowerCase()}.` : `You need ${money(cost)} for the deposit.`, 'bad'); return; }
  if (sale) { post(S, { d: S.day, a: 'equity', pl: 0, cash: sale, m: 'Sold: ' + cur!.name }); log(`You sold the ${cur!.name.toLowerCase()} for ${money(sale)}.`); }
  if (cost) post(S, { d: S.day, a: o.price ? 'equity' : 'facilities', pl: o.price ? 0 : -cost, cash: -cost, m: (o.price ? 'Purchase: ' : 'Deposit: ') + o.name });
  S.office = id;
  if (clearAmenities()) log('Your old build-out stays with the old lease. The new space starts bare.');
  log(o.price ? `You bought the ${o.name.toLowerCase()} for ${money(o.price)}. Running costs are ${money(o.rent)} a month.` : `You moved into a ${o.name.toLowerCase()} for ${money(o.rent)} a month.`, 'big'); checkAchievements();
}
export function genAcqTarget() {
  const S = G.S, A = B.acquisitions, rng = G.rng;
  const size = rng.int(4, 40), rev = size * rng.range(160000, 230000);
  const mult = rng.range(A.multMin, A.multMax) * (S.player.bg === 'finance' ? A.financePerk : 1) * (S.employees.some(e => e.fn === 'fin' && e.level === 'c') ? A.cfoPerk : 1);
  return { id: rng.id(), name: rng.pick(COMPANY_PREFIX) + ' ' + rng.pick(COMPANY_SUFFIX), size, rev: Math.round(rev), price: Math.round(rev * mult / 1000) * 1000,
    domain: rng.pick(Object.keys(SERVICES) as ServiceDomain[]), agency: rng.pick(AGENCIES).id, cert: rng.chance(0.3) ? rng.pick(['8(a)', 'HUBZone']) : null,
    // what the seller's deck does not say: only diligence finds these before you sign
    risk: { qoe: rng.chance(0.35) ? +rng.range(0.1, 0.25).toFixed(2) : 0, nov: rng.chance(0.25), kp: rng.chance(0.3), cul: +rng.range(0, 1).toFixed(2) } };
}
const ddCost = (t: any) => Math.max(15000, Math.round(t.price * 0.015 / 1000) * 1000);
export function ddQuote(tid: string) { const t: any = G.S.acqTargets.find(x => x.id === tid); return t ? ddCost(t) : 0; }
/** Diligence: accountants and lawyers go through the books, the contracts and the people. Findings cut the price. */
export function runDiligence(tid: string): string {
  const S = G.S, t: any = S.acqTargets.find(x => x.id === tid); if (!t) return 'That firm is no longer for sale.';
  if (t.dd) return 'Diligence is already done.';
  const cost = ddCost(t); if (S.cash < cost) return `Diligence costs ${money(cost)}.`;
  post(S, { d: S.day, a: 'fees', pl: -cost, cash: -cost, m: 'Due diligence: ' + t.name });
  const r = t.risk || {}, f: string[] = [], was = t.price;
  if (r.qoe) { t.rev = Math.round(t.rev * (1 - r.qoe)); t.price = Math.round(t.price * (1 - r.qoe) / 1000) * 1000; f.push(`Quality of earnings: revenue is ${Math.round(r.qoe * 100)}% lower than the deck said. The seller dropped the price to match.`); }
  if (r.nov) { t.price = Math.round(t.price * 0.9 / 1000) * 1000; f.push('Novation: the main contract needs the agency to approve the change of owner. The lawyers lined it up, and the seller took 10% off for the risk.'); }
  if (r.kp) f.push('Key person: the whole account runs through the founder\'s program manager. A $25,000 retention bonus at close keeps them.');
  f.push(r.cul > 0.6 ? 'Culture: very different from yours. Expect a rough first few months for their people.' : r.cul > 0.3 ? 'Culture: some differences, nothing a good integration plan cannot handle.' : 'Culture: a close fit with yours.');
  if (!r.qoe && !r.nov && !r.kp) f.unshift('Clean books and clean contracts.');
  t.dd = { day: S.day, f };
  log(`Diligence on ${t.name} (${money(cost)}): ${f.join(' ')}${t.price < was ? ` Asking price now ${money(t.price)}.` : ''}`, 'good');
  return '';
}
/** Seller notes you still owe, paid monthly out of cash. */
export function sellerNotes(): { co: string; left: number; mo: number; next: number }[] { return (G.S as any).sellerNotes ||= []; }
function payNotes() {
  const S = G.S;
  for (const n of sellerNotes()) if (n.left > 0 && S.day >= n.next) { const amt = Math.min(n.left, n.mo); n.left -= amt; n.next = S.day + 30; post(S, { d: S.day, a: 'acquisition', pl: 0, cash: -amt, m: `Seller note to ${n.co}'s owners` }); }
  (S as any).sellerNotes = sellerNotes().filter(n => n.left > 0);
  // risks nobody checked show up after the deal closes
  for (const ev of ((S as any).acqEvents ||= []) as any[]) if (!ev.done && S.day >= ev.day) { ev.done = true;
    if (ev.k === 'kp') { const out = S.employees.filter((e: any) => e.acqOf === ev.co).sort((a, b) => b.skill - a.skill).slice(0, 3);
      for (const e of out) { S.employees.splice(S.employees.indexOf(e), 1); }
      staffChanged(); log(`${out.length} people from ${ev.co} quit together, led by the program manager the whole account ran through. Diligence would have caught it.`, 'bad'); }
    if (ev.k === 'nov') { const c = S.contracts.find(x => x.id === ev.c); if (c && !c.terminated) { c.months = Math.min(c.months, c.monthsDone + 2); log(`The agency declined to novate ${ev.co}'s contract to you. It winds down in two months.`, 'bad'); } }
  }
}
export function dailyAcq() {
  const S = G.S, A = B.acquisitions;
  if (ttm() >= A.unlockTtm && S.acqTargets.length < A.maxTargets && G.rng.chance(A.spawnChance)) S.acqTargets.push(genAcqTarget());
  payNotes(); dailyInteg();
}
/** Buy a firm. With a seller note you pay 70% at close and the rest over 12 months. */
export function acquire(tid: string, note = false) {
  const S = G.S, t: any = S.acqTargets.find(x => x.id === tid); if (!t) return;
  const r = t.risk || {}, retain = t.dd && r.kp ? 25000 : 0, upfront = (note ? Math.round(t.price * 0.7) : t.price) + retain;
  if (S.cash < upfront) { toast('Not enough cash.', 'bad'); return; }
  post(S, { d: S.day, a: 'acquisition', pl: 0, cash: -(upfront - retain), m: 'Acquired ' + t.name });
  if (retain) post(S, { d: S.day, a: 'fees', pl: -retain, cash: -retain, m: 'Retention bonus, ' + t.name });
  if (note) { const left = t.price - Math.round(t.price * 0.7); sellerNotes().push({ co: t.name, left, mo: Math.ceil(left / 12), next: S.day + 30 }); }
  // without diligence, the deck's revenue was the story, not the books
  if (!t.dd && r.qoe) t.rev = Math.round(t.rev * (1 - r.qoe));
  const fte = Math.max(1, Math.round(t.size * 0.85));
  const c = { id: G.rng.id(), title: `${SERVICES[t.domain as ServiceDomain][0]} (acquired)`, agency: t.agency, tier: 'sb', annual: t.rev, months: 36, monthsDone: 6,
    lcats: [{ fn: t.domain, n: fte }], ctype: 'tm', office: buyer(t.agency).id, selfDays: 0, cpars: [4, 4, 3], avgCpars: 3.7, prime: null, setAside: 'SB', startDay: S.day, badMonths: 0 };
  S.contracts.push(c as any);
  for (let i = 0; i < t.size; i++) {
    const p = genCandidate(); p.fn = i === 0 ? 'pm' : t.domain; p.salary = salaryFor(p.fn, p.level, p.clearance);
    p.mode = 'remote'; p.morale = Math.round(55 - (r.cul || 0) * 15); p.hiredDay = S.day; (p as any).acqOf = t.name; p.assign = i < fte ? 'c:' + c.id : FUNCTIONS[p.fn].ws; S.employees.push(p); itJoin(p); // laptops and accounts on day one
  }
  staffChanged();
  S.pastPerf.push({ title: t.name + ' legacy work', agency: t.agency, rating: 4 });
  ((S as any).integ ||= []).push({ co: t.name, day: S.day, cul: r.cul || 0, done: [] as string[] });
  if (!t.dd && r.kp) ((S as any).acqEvents ||= []).push({ k: 'kp', co: t.name, day: S.day + 45 });
  if (!t.dd && r.nov) ((S as any).acqEvents ||= []).push({ k: 'nov', co: t.name, c: c.id, day: S.day + 30 });
  S.acqTargets = S.acqTargets.filter(x => x.id !== tid); S.stats.acquisitions++;
  addRep(6);
  log(`You acquired ${t.name}: ${t.size} people and ${money(t.rev)} in revenue${note ? `, with ${money(t.price - Math.round(t.price * 0.7))} owed to the sellers over 12 months` : ''}.${!t.dd ? ' You skipped diligence, so anything the deck left out is now yours.' : ''}`, 'big'); checkAchievements();
}
void LEVELS;

// ---------- integration: six months to make an acquired firm part of yours ----------
export const INTEG_TASKS: { id: string; name: string; text: string; cost: number; morale: number }[] = [
  { id: 'payroll', name: 'Move them to your payroll and benefits', text: 'One paycheck, one benefits plan. Nobody likes surprises in their first paystub.', cost: 12000, morale: 4 },
  { id: 'it', name: 'Migrate laptops, email and accounts', text: 'Their old domain goes dark. Your help desk does the heavy lifting.', cost: 20000, morale: 2 },
  { id: 'meet', name: 'Hold an all-hands with their team', text: 'You explain what changes and what does not. Mostly what does not.', cost: 5000, morale: 5 },
  { id: 'pipeline', name: 'Merge their pipeline into your CRM', text: 'Their capture manager brings two warm leads with them.', cost: 4000, morale: 1 },
];
export const integrations = (): { co: string; day: number; cul: number; done: string[]; over?: boolean }[] => (G.S as any).integ ||= [];
export function integrate(co: string, task: string): string {
  const S = G.S, I = integrations().find(x => x.co === co && !x.over), T = INTEG_TASKS.find(x => x.id === task);
  if (!I || !T) return 'Nothing to integrate.'; if (I.done.includes(task)) return 'Already done.';
  if (S.cash < T.cost) return `That costs ${money(T.cost)}.`;
  post(S, { d: S.day, a: 'fees', pl: -T.cost, cash: -T.cost, m: `Integration, ${co}: ${T.name.toLowerCase()}` });
  I.done.push(task); const lift = Math.round(T.morale * (1 + I.cul));
  for (const e of S.employees as any[]) if (e.acqOf === co) e.morale = Math.min(100, e.morale + lift);
  if (task === 'pipeline') for (let i = 0; i < 2; i++) { const o = genOpp({ stage: 'sources', seen: 'forecast' } as any); o.capture = 15; o.tracked = true; S.opps.push(o); }
  if (I.done.length === INTEG_TASKS.length) { I.over = true; addRep(2); log(`${co} is fully part of the company now. Their people stopped saying "we" about the old firm.`, 'good'); }
  else log(`Integration, ${co}: ${T.name.toLowerCase()}. Their people's morale +${lift}.`);
  staffChanged(); return '';
}
/** Daily: an integration left half done after six months costs morale and ends. */
export function dailyInteg() {
  const S = G.S;
  for (const I of integrations()) if (!I.over && S.day - I.day >= 180) { I.over = true; const left = INTEG_TASKS.length - I.done.length;
    if (left) { for (const e of S.employees as any[]) if (e.acqOf === I.co) e.morale = Math.max(0, e.morale - left * 3); log(`Six months after buying ${I.co}, ${left} integration step${left > 1 ? 's were' : ' was'} never done. Their people still feel like guests.`, 'bad'); } }
}
