import { monthlyVendors } from './backoffice';
import { fringeOf } from './benefits';
import { payMult } from './comp';
import { secCparsLines } from './staffmatrix';
import { monthlyDelivery, isStopped } from './delivery';
import { monthlyTurnover } from './intel';
import { quarterClose } from './quarter';
import { hasCap } from './capabilities';
import { monthlyLoans } from './loans';
import { amenityUpkeep } from './amenities';
import { G, log, modal, money } from './ctx';
import { realEstateMonth } from './realestate';
import { homeMonth } from './homes';
import { carMonth } from './carcare';
import { rivalsMonth } from './rivals';
import { BALANCE as B } from '../config/balance';
import { FUNCTIONS, NAICS } from '../config/content';
import type { Contract } from '../core/state';
import { Breakdown, clamp } from '../core/modifiers';
import { post, summarize, compact, monthIndex, cents, closeDay, depreciate } from '../core/ledger';
import { branchList, coverage, creditLimit, office, overheadSavings, wsCount, staffByContract, staffChanged, bureaucracy, isSmall, sizeReceipts, addRep } from './derived';
import { cityOf } from '../config/cities';
import { netDaysFor, txFeeFor } from './sled';
import { agency, buyer, addRel, genOpp, field } from './opps';
import { teamStat, deliveryLines } from './roles';
import { monthlyApps, appCparsLine, appBoost } from './apps';
import { itBillMult, itMonthLoss } from './itops';
import { terms, workValue, billable, dailyTerms, monthOwed, monthlyTerms } from './contracttypes';
import { fin, LAB0 } from './rates';
import { bookClose, invoiceRun, payday, locRate } from './books';
import { dailyAudits } from './audits';
import { programCparsLines } from './programs';
import { org } from './reports';
import { traitOf } from './politics';
/** Days sooner agencies pay when billing staff get clean invoices out fast. */
const billDays = () => Math.round(Math.min(12, 4 * teamStat('f.billing')));

export const CPARS = ['', 'Unsatisfactory', 'Marginal', 'Satisfactory', 'Very Good', 'Exceptional'];

export function cparsBreakdown(c: Contract) {
  const k = coverage(c), C = B.cpars;
  const b = new Breakdown('CPARS score').add('Floor', C.base).add(`Staffing ${Math.round(k.cov * 100)}%`, k.cov * C.coverage);
  // the CO notices empty seats long before the work stops: a contract a third unstaffed is a problem, half unstaffed is a failure
  if (k.cov < C.understaffedFrom) b.add('Seats left unfilled', -C.understaffed * (C.understaffedFrom - k.cov));
  if (k.have > 0) b.add(`Team skill ${k.skill.toFixed(1)} vs. expected ${C.skillPivot}`, (k.skill - C.skillPivot) * C.skillWeight);
  { const kc = Math.min(0.6, teamStat('k.comply') * C.contractsWeight); if (kc) b.add('Contracts and compliance team', Math.round(kc * 100) / 100); }
  for (const [l, v] of deliveryLines(c, k.staff)) b.add(l, v);
  for (const [l, v] of secCparsLines(c)) b.add(l, v);
  { const mb = (c as any).mb; if (mb && mb[0] >= G.S.day) b.add('Recent reviews with the customer and team', mb[1]); }
  { const pm = appCparsLine(c, k.staff); if (pm) b.add(pm[0], pm[1]); }
  for (const [l, v] of programCparsLines(c)) b.add(l, v);
  { const l = org().lead.get('c:' + c.id); if (l && traitOf(l) === 'perfectionist' && k.have >= 2) b.add(`Exacting lead (${l.name.split(' ')[0]}) catches mistakes`, 0.15); }
  if (hasCap('qa')) b.add('Quality program', 0.2);
  if (hasCap('excel')) b.add('Delivery excellence', 0.2);
  const S = G.S, n = S.employees.length;
  if (n >= 10) { const fresh = S.employees.filter(e => S.day - (e.hiredDay || 0) < 120).length / n; if (fresh > 0.35) b.add(`Growing fast: ${Math.round(fresh * 100)}% of staff joined in the last four months`, -Math.min(1.5, (fresh - 0.35) * 3)); }
  return b;
}

function processContracts(day: number) {
  const S = G.S, C = B.cpars;
  let billed = 0, goods = 0;
  const byC = staffByContract();
  for (const c of S.contracts) {
    const k = coverage(c, byC);
    // month-end true-up: work the founder or staff did late in the month still gets billed
    const owed = cents(monthOwed(c, k, Math.min(30, ((c as any).stopDays || 0) + itMonthLoss()) / 30)), adj = owed > 0 ? billable(c, cents(owed - (c.billedMonth || 0)), day) : 0;
    if (adj > 0.005) invoice(c, adj, 'Month-end billing adjustment: ' + c.title, day);
    billed += Math.max(owed, c.billedMonth || 0); c.billedMonth = 0;
    if (c.monthsDone === 0 && c.months > 2) { c.monthsDone++; c.selfDays = 0; continue; } // transition month, no rating yet
    const score = Math.round(cparsBreakdown(c).clamped(1, 5));
    c.cpars.push(score); c.monthsDone++; c.selfDays = 0;
    c.avgCpars = c.cpars.reduce((a, b) => a + b, 0) / c.cpars.length;
    monthlyTerms(c, score, day, (cc, amt, m) => invoice(cc, amt, m, day));
    if (score === 5) S.stats.exceptional++;
    if (score >= 4) goods++;
    if (score <= 2) { S.rep = clamp(S.rep + C.badRep, 0, 100); log(`${c.title} rated ${CPARS[score]}. The CO is unhappy with staffing.`, 'bad'); }
    if (score <= 1) {
      const cure = Math.min(0.5, 0.2 * teamStat('k.cure'));
      const cured = !!cure && G.rng.chance(cure);
      if (cured) log(`${c.title} rated ${CPARS[score]}, but your contracts team answered the CO in writing with a staffing plan. It does not count toward a cure notice this time.`);
      else c.badMonths++;
      if (cured) { /* held off this month */ } else if (c.badMonths >= 3) {
        const excess = Math.round(c.annual / 12 * B.cpars.reprocurementMonths);
        post(S, { d: day, a: 'overhead', pl: -excess, cash: -excess, c: c.id, m: 'Excess reprocurement costs: ' + c.title });
        c.terminated = true; S.stats.terminations++; S.rep = clamp(S.rep + C.terminationRep, 0, 100);
        S.pastPerf.push({ title: c.title + ' (terminated)', agency: c.agency, rating: 1, bad: true });
        addRel(c.office || c.agency, C.terminationRel);
        log(`${agency(c.agency).name} terminated ${c.title} for default. That will follow you.`, 'bad');
        modal('Contract terminated', `${agency(c.agency).name} terminated ${c.title} after three months of unacceptable performance and billed you ${money(Math.round(c.annual / 12 * B.cpars.reprocurementMonths))} in excess reprocurement costs. Your reputation and relationship with them took a serious hit.`);
      } else if (c.badMonths === 2) modal('Cure notice', `${agency(c.agency).name} sent a cure notice on ${c.title}: it is still badly understaffed. Fix staffing this month or the contract will be terminated for default.`);
      else { log(`${agency(c.agency).name} sent a letter of concern about staffing on ${c.title}.`, 'bad'); modal('Letter of concern', `The contracting officer on ${c.title} wrote to say the work is badly understaffed. It is a warning, not yet a cure notice. Staff it from Team or Hiring, or deliver some of it yourself from Contracts.`); }
    } else c.badMonths = 0;
    if (!c.terminated) monthlyDelivery(c);
  }
  // good ratings build reputation, but a known name comes from years of it, not from holding many contracts at once
  if (goods) addRep(C.goodRep * Math.min(B.rep.cparsMonthlyMax, goods));
  // the agency starts the follow-on buy while you still hold the work (about six months out, less on short jobs),
  // so a recompete can be won before the incumbent team is benched
  for (const c of S.contracts.filter(c => !c.terminated && !(c as any).recomp && c.months >= 6 && c.monthsDone >= c.months - Math.min(6, Math.floor(c.months / 3)) && c.monthsDone < c.months)) spawnRecompete(c);
  for (const c of S.contracts.filter(c => !c.terminated && c.monthsDone >= c.months)) {
    // the follow-on has not been awarded yet: the agency bridges the incumbent for three months (twice at most)
    { const x = c as any, rid = x.recompOpp, live = rid && (S.opps.some(o => o.id === rid) || S.props.some(p => p.opp && p.opp.id === rid));
      if (live && (x.bridges || 0) < 2 && c.avgCpars >= 3) { x.bridges = (x.bridges || 0) + 1; c.months += 3; log(`The follow-on to ${c.title} is not awarded yet, so ${buyer(c.office || buyer(c.agency).id).short} extended your contract three months on a bridge${x.bridges === 2 ? ' (the last one they will give)' : ''}.`, 'good'); continue; } }
    S.pastPerf.push({ title: c.title, agency: c.agency, rating: Math.round(c.avgCpars) || 3, annual: c.annual });
    log(`${c.title} completed with an average ${CPARS[Math.round(c.avgCpars) || 3]} rating. It now counts as past performance.`, 'good');
    if (!(c as any).recomp) spawnRecompete(c);
    (c as any).ended = true;
  }
  for (const c of S.contracts.filter(c => c.terminated || (c as any).ended)) S.employees.forEach(e => { const x = e as any; if (x.split === c.id) { delete x.split; staffChanged(); } if (e.assign === 'c:' + c.id) { e.assign = x.split ? 'c:' + x.split : 'bench'; delete x.split; staffChanged(); } });
  S.contracts = S.contracts.filter(c => !c.terminated && !(c as any).ended);
  return billed;
}

/** Open the follow-on competition for a contract (once): only for decent CPARS, never for micro or favor jobs. */
function spawnRecompete(c: any) {
  const S = G.S; c.recomp = true;
  if (c.tier === 'micro' || c.avgCpars < 3 || c.favor) return;
  const o = genOpp({ tier: c.tier === 'to' ? 'sb' : c.tier, office: c.office || buyer(c.agency).id, stage: 'sources', seen: 'recompete' });
  { const d = (c as any).domain || (c.lcats && c.lcats[0] && c.lcats[0].fn); if (d && (NAICS as any)[d]) { o.domain = d; o.naics = (NAICS as any)[d]; } } // the follow-on is the same kind of work
  Object.assign(o, { title: c.title.replace(/( \(recompete\))+$/, '') + ' (recompete)', value: c.annual, lcats: c.lcats, recompete: true, tracked: true, capture: 40, incCpars: c.avgCpars, incStaff: S.employees.filter(e => e.assign === 'c:' + c.id).length, req: (c as any).req ? { ...(c as any).req } : undefined }); S.opps.push(o);
  (c as any).recompOpp = o.id;
  const ch = field(o).challenger;
  if (c.monthsDone < c.months) log(`${buyer(c.office || buyer(c.agency).id).short} posted a sources sought for the follow-on to ${c.title}. As the incumbent you start ahead: it is in your Pipeline.${ch ? ` Word is ${ch} wants this one badly. Research them and run a solution workshop to answer them.` : ''}`, 'good');
}

/** Post an invoice line (or a credit, when negative) on a contract: revenue now, paid on the agency's terms. */
function invoice(c: Contract, amt: number, m: string, day: number) {
  const S = G.S; amt = cents(amt); if (!amt) return;
  post(S, { d: day, a: 'revenue', pl: amt, cash: 0, c: c.id, m });
  (S.arq ||= []).push({ due: day + (netDaysFor(c.office) || B.finance.paymentDays) - billDays(), amt, c: c.id, m });
  S.ar = cents(S.ar + amt);
}
// Every day: earn revenue on staffed contracts (invoiced, paid 30 days later), pay the day's
// labor, and collect whatever invoices come due. Amounts are kept to the cent.
export function dailyFinance(day: number) {
  const S = G.S, P = B.people, F = B.finance;
  const perDay = 1 / (12 * B.time.monthDays);
  for (const c of S.contracts) {
    if (isStopped(c)) { (c as any).stopDays = ((c as any).stopDays || 0) + 1; continue; }
    const k = coverage(c);
    const rev = billable(c, cents(workValue(c, k, perDay) * itBillMult(day)), day);
    if (!rev) continue;
    post(S, { d: day, a: 'revenue', pl: rev, cash: 0, c: c.id, m: c.title });
    c.billedMonth = cents((c.billedMonth || 0) + rev);
    (S.arq ||= []).push({ due: day + (netDaysFor(c.office) || F.paymentDays) - billDays(), amt: rev, c: c.id, u: 1, d: day } as any); // title is looked up when it is paid
    const ws = (c as any).ws; if (ws) { const sub = cents(rev * ws * (1 - B.finance.subMarkup)); post(S, { d: day, a: 'subs', pl: -sub, cash: -sub, c: c.id, m: `Workshare to ${(c as any).teamCo}, ${c.title}` }); }
    const fee = cents(rev * txFeeFor(c.office));
    if (fee) post(S, { d: day, a: 'fees', pl: -fee, cash: -fee, c: c.id, m: 'State e-procurement fee, ' + c.title });
  }
  for (const [c, amt, m] of dailyTerms(day)) { invoice(c, amt, m, day); c.billedMonth = cents((c.billedMonth || 0) + amt); }
  // payroll, grouped per account and contract so the day reads like a bank statement
  const pay: Record<string, { a: any; c?: string; m: string; sal: number; fr: number; n: number }> = {};
  for (const e of S.employees) if (!(e as any).pre) for (const [ci, share] of ((e as any).split && e.assign.startsWith('c:') ? [[e.assign.slice(2), 0.5], [(e as any).split, 0.5]] : [[null, 1]]) as [string | null, number][]) {
    let a: any = 'ga', c: string | undefined;
    if (e.assign.startsWith('c:')) { a = 'directLabor'; c = ci || e.assign.slice(2); }
    else if (e.assign === 'bench') a = 'bench';
    else if (e.assign === 'prop') a = 'bp';
    else if (e.assign === 'bd') a = 'bd';
    else if (FUNCTIONS[e.fn].pool === 'overhead' || e.assign === 'ops') a = 'overhead';
    const k = a + '|' + (c || '');
    const g = (pay[k] ||= { a, c, m: c ? (S.contracts.find(x => x.id === c)?.title || 'Contract') : ({ ga: 'Overhead staff', bench: 'Bench (unbilled)', bp: 'Proposal team', bd: 'Business development', overhead: 'Operations staff' } as any)[a], sal: 0, fr: 0, n: 0 });
    const sal = e.salary * perDay * share * payMult(e); g.sal += sal; g.fr += sal * fringeOf(e); g.n += share; // benefits.ts, comp.ts
  }
  // payroll and benefits accrue daily and are paid on the 15th and the last day of the month
  const F2 = fin(), lab = F2.lab, LK: Record<string, string> = { directLabor: 'dl', overhead: 'ovh', ga: 'ga', bp: 'bp', bd: 'bd', bench: 'bench' };
  for (const g of Object.values(pay)) {
    g.sal = cents(g.sal); g.fr = cents(g.fr);
    post(S, { d: day, a: g.a, pl: -g.sal, cash: 0, c: g.c, m: `Payroll, ${g.m} (${g.n})` });
    post(S, { d: day, a: 'fringe', pl: -g.fr, cash: 0, c: g.c, m: `Benefits, ${g.m} (${g.n})` });
    if (!g.sal && !g.fr) continue;
    F2.accr[g.a] = cents((F2.accr[g.a] || 0) + g.sal); F2.accr.fringe = cents((F2.accr.fringe || 0) + g.fr);
    lab[LK[g.a] || 'ga'] += g.sal;
  }
  invoiceRun(day); payday(day);
  dailyAudits(day);
  // collections: group the invoices that came due today by contract
  // only invoiced work gets paid: unbilled accruals (x.u) wait for the next invoice run
  const isDue = (x: any) => x.due <= day && !x.u, due = (S.arq || []).filter(isDue);
  if (due.length) {
    S.arq = (S.arq || []).filter(x => !isDue(x));
    const by: Record<string, { amt: number; m: string }> = {};
    for (const x of due) { const k = x.c || 'x'; (by[k] ||= { amt: 0, m: x.m || S.contracts.find(c => c.id === x.c)?.title || (S.months[S.months.length - 1]?.byContract[k]?.title) || 'Invoice' }).amt += x.amt; }
    for (const [k, v] of Object.entries(by)) post(S, { d: day, a: 'collections', pl: 0, cash: v.amt, c: k === 'x' ? undefined : k, m: 'Payment received: ' + v.m });
  }
  S.ar = cents((S.arq || []).reduce((a, x) => a + x.amt, 0));
  if (S.cash < 0) {
    const interest = cents(-S.cash * locRate() / B.time.monthDays);
    post(S, { d: day, a: 'interest', pl: -interest, cash: -interest, m: 'Line of credit interest' });
  }
  closeDay(S, day);
}

// Fixed monthly bills, paid on the first of the month.
function postCosts(day: number) {
  const S = G.S, P = B.people;
  const rent = office().rent;
  if (rent) post(S, { d: day, a: 'facilities', pl: -rent, cash: -rent, m: office().name + (office().price ? ' running costs' : ' rent') });
  for (const b of branchList()) post(S, { d: day, a: 'facilities', pl: -b.rent, cash: -b.rent, m: `${cityOf(b.city).name} branch rent` });
  amenityUpkeep(day);
  depreciate(S, day);
  monthlyLoans(day);
  monthlyApps(day);
  const oh = Math.round(B.finance.baseMonthlyOverhead + (S.registered ? B.finance.samUpkeep : 0) + S.employees.length * P.otherOverheadPerHead * bureaucracy() * (1 - overheadSavings()));
  // vendor bill for insurance, IT and phones: expensed on the 1st, paid on the 15th (accounts payable)
  post(S, { d: day, a: 'overhead', pl: -oh, cash: 0, m: 'Insurance, software, IT, phones (billed, due the 15th)' }); fin().ap = cents((fin().ap || 0) + oh);
  // corporate costs that grow with the business: audit, legal, accounting systems, business insurance, state taxes
  const ga = Math.round((S.months[S.months.length - 1]?.pl.revenue || 0) * B.finance.gaRevenueShare * bureaucracy() * (1 - appBoost('ga.cost')));
  if (ga > 0) post(S, { d: day, a: 'ga', pl: -ga, cash: -ga, m: 'Audit, legal, accounting systems and business taxes' });
}

const B_size = () => (B as any).size.standard;
function hubzoneCheck() {
  const S = G.S, p = S.player;
  if (!p.certs.includes('HUBZone') || S.employees.length < 4) return;
  const share = S.employees.filter(e => e.hub).length / S.employees.length;
  if (share >= 0.35) { p.hubMonths = 0; return; }
  p.hubMonths = (p.hubMonths || 0) + 1;
  if (p.hubMonths >= 3) { p.certs = p.certs.filter(c => c !== 'HUBZone'); log('SBA decertified you from HUBZone: under 35% of staff have lived in a HUBZone for three months.', 'bad'); modal('HUBZone lost', 'Only ' + Math.round(share * 100) + '% of your staff live in a HUBZone. SBA removed your certification.'); }
  else log(`HUBZone warning: only ${Math.round(share * 100)}% of staff live in a HUBZone (35% required). ${3 - p.hubMonths} month(s) to fix it.`, 'bad');
}
export function monthClose() {
  const S = G.S, day = S.day - 1, month = monthIndex(day);
  const collected = S.ledger.filter(t => monthIndex(t.d) === month && t.a === 'collections').reduce((a, t) => a + t.cash, 0);
  const billed = processContracts(day);
  postCosts(day + 1);
  for (const r of S.reqs.filter(r => r.posting === 'boards')) post(S, { d: day, a: 'recruiting', pl: -B.people.reqBoardsMonthly, cash: -B.people.reqBoardsMonthly, m: 'Job boards: ' + r.fn });
  hubzoneCheck(); monthlyVendors(day);
  realEstateMonth(); homeMonth(); rivalsMonth(); monthlyTurnover(); carMonth();
  { const small = isSmall(), was = (S as any).wasSmall ?? true;
    if (was && !small) { log(`Your three-year average revenue passed ${money(B_size())}: you are no longer a small business. Set-asides and 8(a) sole-source awards are closed; from here you compete full and open against the large primes. Your current contracts continue.`, 'big'); (S as any).sizeDay = S.day; }
    if (!was && small) log('Revenue dipped under the size standard again: you qualify as a small business once more.', 'good');
    (S as any).wasSmall = small; }
  if (S.cash < 0) log(`Line of credit: ${money(-S.cash)} drawn of ${money(creditLimit())}.`, 'bad');
  const sum = summarize(S, month);
  S.months.push(sum); compact(S); bookClose(month, sum, (c, amt, m) => invoice(c, amt, m, day)); fin().lab = LAB0(); quarterClose(month);
  const costs = -Object.entries(sum.pl).filter(([k]) => k !== 'revenue').reduce((a, [, v]) => a + (v || 0), 0);
  log(`Month ${month} closed: billed ${money(billed)} (each day's work is paid 30 days later), collected ${money(collected)}, costs ${money(costs)}. Cash ${money(S.cash)}.`, collected - costs >= 0 ? 'good' : 'bad');
  if (S.cash < -creditLimit()) {
    S.debtMonths++;
    if (S.debtMonths >= B.finance.monthsOverLimitToFail) { S.gameOver = true; modal('Out of business', `After ${month} months, ${S.player.company} stayed over its credit line for three months in a row and the bank called the loan. Start a new game from the menu.`); return; }
    modal('Credit line maxed', `You owe ${money(-S.cash)}, over your ${money(creditLimit())} limit. Three months over the limit and the bank calls the loan. Cut payroll, move to a cheaper office, or win work.`);
  } else S.debtMonths = 0;
}
