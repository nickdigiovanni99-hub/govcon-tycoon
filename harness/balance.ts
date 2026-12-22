// Headless balance harness: simulated founders play 10 game years across several seeds.
// Run with: npm run balance   (optional args: years seeds)
import * as A from '../src/api';
const { G } = A;

type Strategy = { name: string; maxOpen: number; hires: boolean; greedy: boolean; corp: boolean };
const ONLY = process.argv[4];
const STRATS: Strategy[] = ([
  { name: 'solo',    maxOpen: 2, hires: false, greedy: false, corp: false },
  { name: 'careful', maxOpen: 2, hires: true,  greedy: false, corp: true },
  { name: 'greedy',  maxOpen: 4, hires: true,  greedy: true,  corp: true }, // grows the corporate team early and keeps almost no reserve
] as Strategy[]).filter(s => !ONLY || s.name === ONLY);
const TRACE = !!process.argv[5];
const years = +(process.argv[2] || 10), seeds = +(process.argv[3] || 6);
const BGS = ['capture', 'finance', 'grad'];
// The bot writes pages the way a player who types fairly cleanly would: 94% accuracy at 40 words a minute.
// PAGE=quick makes it use the no-typing quick draft instead.
const PAGE = process.env.PAGE === 'quick' ? '' : '|0.94|40';

function playDay(st: Strategy) {
  const S = G.S, C = A.BALANCE.capture;
  const fte = (o: A.Opp) => o.lcats.reduce((a, l) => a + l.n, 0);
  const affordable = (o: A.Opp) => o.tier === 'vehicle' || (st.greedy ? fte(o) <= 6 + S.employees.length : st.hires ? fte(o) <= 1.5 + S.employees.length * 0.25 && o.value < 250000 + A.ttm() * 0.8 && o.value / Math.max(0.5, fte(o)) >= 160000 : fte(o) + S.contracts.reduce((a, c) => a + c.lcats.reduce((x, l) => x + l.n, 0), 0) + S.props.reduce((a, p) => a + fte(p.opp), 0) <= 1.3);
  // target offices: the three warmest, or the first three if cold
  const targets = [...A.BUYERS].sort((a, b) => A.rel(b.id) - A.rel(a.id)).slice(0, 3);
  for (let g = 0; g < 16; g++) {
    if (!S.registered) { A.doAction('register'); continue; }
    const open = S.props.filter(p => !p.submitted);
    const short = S.contracts.reduce((a, x) => a + x.selfDays, 0) < A.BALANCE.delivery.founderMaxDays ? S.contracts.find(c => A.coverage(c).cov < 1 && c.selfDays < A.BALANCE.delivery.fteDays * c.lcats.reduce((a, l) => a + l.n, 0)) : undefined;
    if (short && S.energy >= 25) { A.doAction('deliver', short.id); continue; }
    // vehicles
    const mas = A.vehicle('mas');
    if (!S.vehicles.mas && A.pastPerfCount() >= mas.minPP && S.rep >= mas.minRep && !S.opps.some(o => o.vehicle === 'mas' && o.tier === 'vehicle') && !S.props.some(p => p.opp.vehicle === 'mas')) A.applyForVehicle('mas');
    // bid on RFPs we have worked, or vehicles we qualify for
    if (open.length < st.maxOpen && (st.greedy || !st.hires || S.cash > A.burn() * 2.5)) {
      const o = S.opps.filter(o => o.stage === 'rfp' && !A.canBid(o) && affordable(o) && (o.tier === 'vehicle' ? A.pastPerfCount() >= A.vehicle(o.vehicle!).minPP && S.rep >= A.vehicle(o.vehicle!).minRep : true))
        .sort((a, b) => A.winChance(b, null) - A.winChance(a, null))[0];
      if (o && (st.greedy || A.winChance(o, null) >= 12)) {
        A.pursue(o.id);
        // careful players price to the evaluation method (or the price to win, once they know it)
        const pr = S.props.find(x => x.opp.id === o.id);
        if (pr && !st.greedy && o.tier !== 'vehicle') { const ev = A.evalOf(o); const mode = process.env.PRICE || 'smart'; A.setPrice(pr.id, mode === 'flat' ? 'balanced' : mode === 'lpta' ? (ev === 'lpta' ? 'aggressive' : 'balanced') : (A.priceToWin(o) || (ev === 'lpta' ? 'aggressive' : ev === 'tech' ? 'premium' : 'balanced'))); }
        continue;
      }
    }
    const p = open.sort((a, b) => a.opp.due - b.opp.due)[0];
    if (p && p.progress >= 100) { A.submitProp(p.id); continue; }
    if (p && S.energy >= 8 && p.opp.due - S.day < 12) { A.doAction('writeProp', p.id + PAGE); continue; }
    // capture on tracked/forecast pursuits
    const pre = S.opps.filter(o => o.stage !== 'rfp' && o.tier !== 'vehicle' && affordable(o) && !A.canBid({ ...o, stage: 'rfp' }));
    const rfi = pre.find(o => o.stage === 'sources' && !o.rfiDone && (o.tracked || A.rel(o.office) >= 10));
    if (rfi && S.energy >= 15) { A.doAction('rfi', rfi.id); continue; }
    const meet = pre.filter(o => A.rel(o.office) >= C.meetMinRel && (!o.lastMeet || S.day - o.lastMeet >= C.meetCooldown) && o.capture < 80).sort((a, b) => b.capture - a.capture)[0];
    if (meet && S.energy >= 15) { A.doAction('meet', meet.id); continue; }
    if (p && S.energy >= 8) { A.doAction('writeProp', p.id + PAGE); continue; }
    const cold = targets.find(b => A.rel(b.id) < 25);
    if (cold && S.energy >= 8 && g % 3 === 0) { A.doAction('research', cold.id); continue; }
    if (S.lastWorkout !== S.day && S.energy >= 15) { A.doAction('workout', 'gym'); continue; }
    if (S.energy >= 15 && g % 4 === 1) { A.doAction('network'); continue; }
    if (S.opps.length < 6 && S.energy >= 10) { A.doAction('scan'); continue; }
    break;
  }
  // back office: a sensible founder outsources once there are a few people, and does the rest by hand
  if (S.registered && A.regDaysLeft() <= 30) A.renewReg();
  for (const d of A.choresDue()) { if (S.employees.length >= 4 && !A.vendorOn(d.c.vendor)) A.setVendor(d.c.vendor, true); else A.doChore(d.c.id); }
  if ((G.S as any).autoStaff !== false) A.setAutoStaff(false); // the bot staffs contracts itself
  if (st.hires) manage(st);
  itBot(st);
  A.sleep();
}
// Corporate teams hire a sensible mix of titles: the nth hire on a team takes the nth role in its mix (then it repeats).
const MIX: Record<string, [string, string][]> = {
  prop: [['mid', 'Proposal Writer'], ['mid', 'Proposal Manager'], ['mid', 'Proposal Editor'], ['junior', 'Desktop Publisher'], ['mid', 'Cost Volume Analyst'], ['mid', 'Technical Writer (Proposals)'], ['senior', 'Senior Proposal Writer'], ['senior', 'Volume Lead']],
  bd: [['mid', 'Capture Manager'], ['mid', 'Business Development Manager'], ['junior', 'Capture Analyst'], ['senior', 'Solutions Architect (Capture)'], ['senior', 'Senior Capture Manager'], ['mid', 'Pricing Strategist']],
  recruit: [['mid', 'Technical Recruiter'], ['junior', 'Sourcer'], ['manager', 'Talent Acquisition Manager'], ['mid', 'Cleared Recruiter']],
  hr: [['mid', 'HR Generalist'], ['mid', 'Benefits Specialist'], ['junior', 'Onboarding Specialist']],
  ops: [['mid', 'Office Administrator'], ['senior', 'Office Manager'], ['junior', 'Receptionist']],
  contracts: [['mid', 'Contracts Administrator'], ['mid', 'Compliance Analyst']],
};
function hireFor(fn: A.FnId, assign: string, maxSalary: number) {
  const S = G.S;
  let r = S.reqs.find(x => x.fn === fn && (x as any).tag === assign);
  if (!r) {
    const mix = !assign.startsWith('c:') && !process.env.NOMIX ? MIX[assign] : undefined;
    if (mix) {
      const n = S.employees.filter(e => e.assign === assign).length, [lv0, title0] = mix[n % mix.length];
      const ok = S.rep >= A.levelOf(lv0).rep, level = ok ? lv0 : 'mid', title = ok ? title0 : A.defaultTitle(fn, 'mid');
      const pay = A.marketPay(fn, level, 'None'); if (pay > maxSalary) return;
      r = A.openReq({ fn, level, clearance: 'None', mode: 'remote', salary: Math.round(pay * 1.05), title, posting: CUR.corp && A.hiringLoad() >= A.hiringBandwidth() - 1 && S.cash > pay ? 'agency' : 'boards' })!; if (!r) return; (r as any).tag = assign;
    }
  }
  if (!r) {
    const level = S.rep >= 10 && G.rng.chance(0.5) ? 'senior' : 'mid';
    const pay = A.marketPay(fn, level, 'None');
    if (pay > maxSalary) return;
    r = A.openReq({ fn, level, clearance: 'None', mode: 'remote', salary: Math.round(pay * 1.05), posting: CUR.corp && A.hiringLoad() >= A.hiringBandwidth() - 1 && S.cash > pay ? 'agency' : 'boards' })!; if (!r) return; (r as any).tag = assign;
  }
  const a = [...r.applicants].sort((x, y) => y.skill - x.skill)[0];
  if (a) { a.wantsMode = 'any'; A.offer(r.id, a.id); const e = S.employees.find(x => x.id === a.id); if (e) e.assign = assign; }
}
// IT: a careful owner works the help desk queue, buys the basic security tools, and hires IT staff as the company grows.
function itBot(st: Strategy) {
  const S = G.S;
  for (let i = 0; i < 4 && S.energy > 25; i++) { const x = A.myTickets().sort((a, b) => a.p - b.p || a.d - b.d)[0]; if (!x) break; if (A.workTicket(x.i, A.ticketFixes(x).findIndex(f => f[1]))) break; }
  if (!st.corp) return;
  const n = S.employees.length, burn = A.burn();
  // IT staff on the Operations team: about one per 90 people, starting at 20
  const want = n >= 20 ? Math.ceil(n / 90) : 0, have = S.employees.filter(e => e.fn === 'itops' && e.assign === 'ops').length;
  let r = S.reqs.find(x => (x as any).tag === 'itops');
  if (have >= want) { if (r) A.closeReq(r.id); }
  else if (r || S.cash > burn * 1.5) {
    if (!r) { const lv = have % 3 === 2 ? 'mid' : 'junior', pay = A.marketPay('itops', lv, 'None'); r = A.openReq({ fn: 'itops', level: lv, clearance: 'None', mode: 'remote', salary: Math.round(pay * 1.05), title: lv === 'mid' ? 'Systems Administrator' : 'Help Desk Technician', posting: 'boards' }) || undefined; if (r) (r as any).tag = 'itops'; }
    const a = r && [...r.applicants].sort((x, y) => y.skill - x.skill)[0];
    if (r && a) { a.wantsMode = 'any'; A.offer(r.id, a.id); const e = S.employees.find(x => x.id === a.id); if (e) A.setAssign(e.id, 'ops'); }
  }
  if ((S.day - 1) % 30 !== 7) return;
  for (const i of A.activeIncidents()) if (i.st && i.st !== 'done') A.decideIncident(i.id, i.st === 'contain' ? 'self' : 'tell');
  if (S.cash < burn * 2) return;
  for (const [id, at] of [['mfa', 8], ['bak', 10], ['edr', 20], ['rmt', 40], ['isp2', 30]] as [string, number][]) if (n >= at && !A.hasTool(id)) A.buyTool(id);
  for (const id of ['inv', 'patch', 'dr', 'chg']) if (!A.hasProc(id) && (id !== 'dr' || n >= 30)) A.adoptProc(id);
  if (n >= 10 && S.day - A.itState().tr > 330) A.runTraining();
}
let CUR: Strategy;
const COO_DAYS: number[] = [];
const EXEC_HIRES: Record<string, number> = {};
process.on('exit', () => { if (process.env.EXECS) console.log('Executive hires by function:', JSON.stringify(EXEC_HIRES)); if (COO_DAYS.length) { const d = COO_DAYS.slice().sort((a, b) => a - b); console.log(`COO hired in ${d.length} runs, day median ${d[d.length >> 1]} (first ${d[0]}, last ${d[d.length - 1]})`); } });
function manage(st: Strategy) {
  CUR = st;
  const S = G.S, burn = A.burn();
  const reserve = st.greedy ? 20000 : burn * 2;
  // certifications: a careful owner follows the roadmap (what the pipeline needs or rewards), and applies for any set-aside status it qualifies for
  if (S.day % 15 === 3) {
    for (const r of A.credRoadmap()) if (r.score > 0 && !r.block && S.cash > reserve + A.credCost(r.c) * 2) A.startCred(r.c.id);
    for (const c of A.CREDS) if (A.credHold(c.id)?.fix && S.cash > reserve + A.fixCost(c) * 2) A.fixFindings(c.id);
    for (const r of A.statusRows()) if (!r.held && r.canApply === '') A.applyStatus(r.id);
  }
  // software: a careful owner buys the tools their people can use once the bill is small next to revenue
  if (!process.env.NOAPPS && (S.day - 1) % 30 === 5) {
    const rev = A.monthlyBilling();
    if (process.env.ALLAPPS) { for (const a of A.APPS) if (!A.appOwned(a.id) && !A.appBlock(a)) A.buyApp(a.id); }
    else {
      for (const a of A.APPS) if (S.cash > reserve + A.appMonthly(a) * 6 + (a.price || 0) && A.appWorthIt(a, rev)) A.buyApp(a.id);
      for (const a of A.ownedApps()) if (A.appUsage(a.id).adoption < 0.3 || A.softwareMonthly() > rev * 0.02) A.cancelApp(a.id);
    }
  }
  if (st.corp) for (const a of A.AMENITIES) if (a.id !== 'scif' && !A.amenityBlock(a) && S.cash > reserve + a.cost * 3 && S.employees.length >= 8) A.buyAmenity(a.id);
  if (st.corp) for (const c of A.CAPS) if (!A.capBlock(c)) A.buildCap(c.id);
  if ((S.day - 1) % 30 === 15 && !st.greedy) A.rebalanceStaff(true); // a player using the Rebalance staff button monthly
  const byC = A.staffByContract();
  for (const c of S.contracts) {
    const k = A.coverage(c, byC);
    if (k.cov >= 0.95) { S.reqs.filter(r => (r as any).tag === 'c:' + c.id).forEach(r => A.closeReq(r.id)); continue; }
    if (S.employees.some(e => (e as any).pre && e.assign === 'c:' + c.id)) continue; // someone is hired and waiting on checks (src/sim/lifecycle.ts)
    const bench = S.employees.find(e => e.assign === 'bench' && c.lcats.some(l => l.fn === e.fn));
    if (bench) { A.setAssign(bench.id, 'c:' + c.id); continue; }
    if (S.cash < (st.greedy ? reserve : burn * 0.5)) continue; // a won contract pays for its own staff: careful players still staff it
    const l = c.lcats.find(l => true)!;
    hireFor(l.fn, 'c:' + c.id, c.annual / Math.max(1, k.req) / 1.3);
  }
  for (const r of S.reqs.filter(r => (r as any).tag?.startsWith('c:') && !S.contracts.some(c => 'c:' + c.id === (r as any).tag))) A.closeReq(r.id);
  // executive decisions, the way a sensible founder would answer them (src/sim/execs.ts HOOKS)
  const PICK: Record<string, (d: any) => number> = { raise: () => 1, title: () => 1, budget: () => 1, clash: () => 2, family: () => 0, burnout: () => 0, complaint: () => 0, caught: () => 1, scandal: () => 0,
    offer: d => { const e = S.employees.find(x => x.id === d.eid); return e && A.isCOO(e) ? 0 : 1; } };
  for (const d of A.execDecisions().slice()) if (S.day - d.d >= 2) A.decideExec(d.id, (PICK[d.k] || (() => d.opts.length - 1))(d));
  // the COO is the one mandatory executive: hire one when the story asks for it and there are three months of burn in the bank
  if (!process.env.NOCOO && A.cooNeeded() && !A.hasCOO() && S.cash > burn * 3) {
    let r = S.reqs.find(x => (x as any).tag === 'coo');
    if (!r) { r = A.openReq({ fn: 'pm', level: 'c', clearance: 'None', mode: 'remote', salary: A.marketPay('pm', 'c', 'None'), title: 'Chief Operating Officer', posting: 'boards' })!; if (r) (r as any).tag = 'coo'; }
    const a = r && [...r.applicants].sort((x, y) => y.skill - x.skill)[0];
    if (a) { a.wantsMode = 'any'; A.offer(r.id, a.id); if (A.hasCOO()) { COO_DAYS.push(S.day); if (process.env.COOFREE) S.employees.find(e => A.isCOO(e))!.salary = 1000; } }
  }
  // EXECS=1: the bot also builds a leadership layer as it grows, so executive features get balance-tested
  if (process.env.EXECS && S.cash > burn * 1.5) {
    const n = S.employees.length, plan: [A.FnId, string, string, number][] = [['bd', 'director', 'Director of Business Development', 35], ['prop', 'director', 'Director of Proposals', 60], ['pm', 'vp', 'VP of Delivery', 90], ['fin', 'director', 'Controller', 70], ['hr', 'director', 'Director of HR', 120]];
    for (const [fn, lv, title, at] of plan) {
      if (n < at || S.employees.some(e => e.fn === fn && e.level === lv)) { S.reqs.filter(r => (r as any).tag === 'x:' + fn).forEach(r => A.closeReq(r.id)); continue; }
      let r = S.reqs.find(x => (x as any).tag === 'x:' + fn);
      if (!r) { r = A.openReq({ fn, level: lv, clearance: 'None', mode: 'remote', salary: A.marketPay(fn, lv, 'None'), title, posting: 'boards' })!; if (r) (r as any).tag = 'x:' + fn; }
      const a = r && [...r.applicants].sort((x, y) => y.skill - x.skill)[0]; if (a) { a.wantsMode = 'any'; A.offer(r.id, a.id); if (S.employees.some(e => e.id === a.id)) EXEC_HIRES[fn] = (EXEC_HIRES[fn] || 0) + 1; }
      break;
    }
  }
  if (st.corp) {
    const n = S.employees.length;
    const want: [string, A.FnId, number][] = [['prop', 'prop', n >= 12 ? 1 + Math.floor(n / 25) : 0], ['recruit', 'recruit', n >= 8 ? 1 + Math.floor(n / 25) : 0],
      ['bd', 'bd', n >= 6 ? 1 + Math.floor(n / 25) : 0], ['hr', 'hr', n >= 20 ? Math.ceil(n / 50) : 0], ['ops', 'admin', n >= 25 ? Math.ceil(n / 40) : 0], ['contracts', 'contracts', n >= 30 ? 1 : 0]];
    for (const [ws, fn, cnt] of want) {
      const cooCover = ['hr', 'ops', 'contracts', 'recruit'].includes(ws) && A.hasCOO() ? 0.5 : 0; // the COO covers the back office at half strength
      if (S.employees.filter(e => e.assign === ws).length + cooCover >= cnt || S.cash < (st.greedy ? burn * 0.5 : burn * 3)) { S.reqs.filter(r => (r as any).tag === ws).forEach(r => A.closeReq(r.id)); continue; }
      hireFor(fn, ws, 400000);
    }
  }
  const lastTwo = S.months.slice(-2).map(m => A.pnl(m).operating);
  if (lastTwo.length === 2 && lastTwo.every(v => v < 0) && S.cash < burn * 4) {
    for (const e of S.employees.filter(e => e.assign === 'bench')) A.fire(e.id);
    const corp = S.employees.filter(e => !e.assign.startsWith('c:') && e.assign !== 'bench' && !A.isCOO(e)); // a sensible founder keeps the COO
    if (corp.length > 1 && S.cash < burn * 2) A.fire(corp[corp.length - 1].id);
  }
  for (const e of S.employees.filter(e => e.assign === 'bench' && S.day - (e.hiredDay || 0) > 60)) if (!S.contracts.some(c => A.coverage(c).cov < 1)) A.fire(e.id);
}

const BRK: Record<string, { n: number; parts: Record<string, number>; ch: number }> = {};
process.on('exit', () => { if (process.env.SWEEP) { console.log(`SWEEP: peak save ${(PEAK.n / 1e6).toFixed(2)} MB on day ${PEAK.day} (${PEAK.heads} people, ledger ${PEAK.ledger} lines ${(PEAK.lb / 1e6).toFixed(2)} MB)`); console.log(`SWEEP: ${BUGS.size} problem kinds`); for (const [k, v] of BUGS) console.log('  BUG', k, '::', v); } for (const [k, b] of Object.entries(BRK)) { console.log(`BREAKDOWN ${k} n=${b.n} avg chance ${(b.ch / b.n).toFixed(1)}`); for (const [l, v] of Object.entries(b.parts).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 22)) console.log('   ', (v / b.n).toFixed(1).padStart(6), l); } });
// SWEEP=1: check the state for broken numbers, stuck items and runaway arrays every 30 days, and report save size at the end.
const BUGS = new Map<string, string>(); const PEAK = { n: 0, day: 0, heads: 0, ledger: 0, lb: 0 };
function bug(k: string, v: string) { if (!BUGS.has(k)) BUGS.set(k, `day ${G.S.day}: ${v}`); }
function sweep(tag: string) {
  const S: any = G.S;
  const walk = (x: any, path: string, depth: number) => {
    if (depth > 7 || x == null) return;
    if (typeof x === 'number') { if (!isFinite(x)) bug('nonfinite ' + path.replace(/\[\d+\]/g, '[]'), `${path} = ${x}`); return; }
    if (typeof x !== 'object') return;
    if (Array.isArray(x)) { for (let i = 0; i < x.length; i++) walk(x[i], path + '[' + i + ']', depth + 1); return; }
    for (const k of Object.keys(x)) { if (x[k] === undefined && !['autoLead', 'lead'].includes(k)) {} walk(x[k], path + '.' + k, depth + 1); }
  };
  walk(S, 'S', 0);
  for (const k of ['cash', 'rep', 'energy', 'ar', 'day'] as const) if (typeof S[k] !== 'number' || !isFinite(S[k])) bug('bad ' + k, String(S[k]));
  if (S.rep < 0 || S.rep > 100) bug('rep range', String(S.rep));
  if (S.ar < -1) bug('negative AR', String(S.ar));
  for (const e of S.employees) {
    if (!isFinite(e.morale) || e.morale < 0 || e.morale > 100) bug('morale range', `${e.name} ${e.morale}`);
    if (!(e.salary > 0)) bug('salary', `${e.name} ${e.salary}`);
    if (e.assign.startsWith('c:') && !S.contracts.some((c: any) => 'c:' + c.id === e.assign)) bug('employee on missing contract', `${e.name} ${e.assign}`);
    if (e.split && !S.contracts.some((c: any) => c.id === e.split)) bug('split on missing contract', `${e.name} ${e.split}`);
  }
  const ids = new Set<string>(); for (const e of S.employees) { if (ids.has(e.id)) bug('duplicate employee id', e.id); ids.add(e.id); }
  for (const c of S.contracts) {
    if (c.monthsDone > c.months + 1) bug('contract past end', `${c.title} ${c.monthsDone}/${c.months}`);
    if (c.terminated) bug('terminated contract kept', c.title);
    if (c.lcats.some((l: any) => !(l.n > 0))) bug('contract with empty labor cat', c.title);
  }
  for (const p of S.props) {
    if (!p.submitted && S.day > p.opp.due + 1) bug('unsubmitted proposal past due', `${p.opp.title} due ${p.opp.due}`);
    if (p.submitted && S.day > p.awardDay + 1) bug('submitted proposal never awarded', `${p.opp.title} award ${p.awardDay}`);
  }
  for (const o of S.opps) if (o.due < S.day - 1) bug('stale opp', `${o.title} due ${o.due}`);
  for (const r of S.reqs) { if (r.seats <= 0) bug('req with no seats', r.id); if (r.forC && !S.contracts.some((c: any) => c.id === r.forC)) bug('req for missing contract', r.id); if (S.day - r.opened > 400) bug('req open > 400 days', `${r.fn} opened ${r.opened}`); }
  for (const i of (S.issues || [])) if (i.day != null && S.day - i.day > 120) bug('issue open > 120 days', JSON.stringify(i).slice(0, 120));
  for (const [k, v] of Object.entries(S)) if (Array.isArray(v) && v.length > 1500) bug('big array ' + k, String(v.length));
  if (S.day % 90 === 0) { const n = JSON.stringify(S).length; if (n > PEAK.n) Object.assign(PEAK, { n, day: S.day, heads: S.employees.length, ledger: S.ledger.length, lb: JSON.stringify(S.ledger).length }); }
  void tag;
}
const SEEN = new Set<string>(); const BIDLOG: [string, string, number, number, number][] = [];
process.on('exit', () => { if (!TRACE) return; const g: Record<string, number[]> = {}; for (const [st, t, c, ch] of BIDLOG) { const k = `${st} ${t} ${c < 1 ? 'bluebird' : c < 30 ? 'cap<30' : c < 60 ? 'cap30-60' : 'cap60+'}`; (g[k] ||= []).push(ch); } for (const k of Object.keys(g).sort()) console.log(k.padEnd(28), 'n', String(g[k].length).padStart(4), 'avg chance', (g[k].reduce((a, b) => a + b, 0) / g[k].length).toFixed(1)); });
const pct = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0; };
const fmt = (v: number) => A.moneyShort(v);
console.log(`GovCon Tycoon balance run: ${years} years, ${seeds} seeds per background, backgrounds ${BGS.join(', ')}\n`);
for (const st of STRATS) {
  const YR: Record<number, { rev: number[]; heads: number[]; margin: number[]; dead: number; n: number; bids: number[] }> = {};
  const rows: Record<string, number[]> = { y1: [], y3: [], y5: [], y10: [], heads: [], term: [], died: [], firstWin: [], margin: [], cashMin: [] };
  for (const bg of BGS) for (let s = +(process.env.SEEDOFF || 0); s < seeds + +(process.env.SEEDOFF || 0); s++) {
    A.newGame(bg, { name: 'Bot', company: 'Bot Co', look: {} as any, certs: s % 2 ? ['8(a)'] : ['WOSB'] }, 1000 + s * 7919 + bg.length, process.env.COF ? { cofs: A.genCofCands(1000 + s, +process.env.COF) } : undefined); G.instant = true; (G.S as any).pd.lvl = (process.env.PD as any) || 'team';
    let firstWin = 0, cashMin = Infinity, lastBids = 0;
    const snap: Record<number, number> = {};
    for (let d = 0; d < years * 360 && !G.S.gameOver; d++) {
      try { playDay(st); } catch (e: any) { bug('exception ' + String(e?.message).slice(0, 80), String(e?.stack).split('\n').slice(0, 4).join(' | ')); if (!process.env.SWEEP) throw e; }
      if (process.env.SWEEP && G.S.day % 30 === 0) sweep(st.name);
      if (process.env.DUMP && G.S.day === +(process.env.DUMPDAY || 1000) && s === 0 && bg === 'capture') require('fs').writeFileSync(process.env.DUMP, JSON.stringify(G.S));
      for (const p of G.S.props) if (p.submitted && !SEEN.has(p.id)) { SEEN.add(p.id); BIDLOG.push([st.name, p.opp.tier, Math.round(p.opp.capture), p.chance || 0, A.rel(p.opp.office)]); if (process.env.BREAK && G.S.day > +(process.env.BREAK)) { const k = p.opp.tier; const b = (BRK[k] ||= { n: 0, parts: {} as Record<string, number>, ch: 0 }); b.n++; b.ch += p.chance || 0; for (const it of A.winBreakdown(p.opp, p).parts) { const lbl = it.label.replace(/[0-9$.,%()]+/g, '#').replace(/: .*/, '').slice(0, 48); b.parts[lbl] = (b.parts[lbl] || 0) + it.value; } } }
      if (process.env.LIB && G.S.day % 360 === 0) { const L = A.lib(), rs = A.propLog().slice(0, 12); console.log(`  LIB ${bg}${s} yr ${G.S.day / 360}: level ${G.S.library} items ${L.items.length} (bp ${L.items.filter(x => x.k === 'bp').length}) bids ${G.S.stats.bids} last-12 avg library bonus ${(rs.reduce((a, r) => a + (r.lib || 0), 0) / Math.max(1, rs.length)).toFixed(1)} avg quality ${(rs.reduce((a, r) => a + r.quality, 0) / Math.max(1, rs.length)).toFixed(0)}`); }
      if (!firstWin && G.S.stats.wins) firstWin = G.S.day;
      if (process.env.COODIAG) { const c = G.S.employees.find(e => A.isCOO(e)); const pv = (G as any)._coo; if (pv && !c) console.log(`  ${bg}${s} d${G.S.day} COO gone: ${G.S.log.filter(l => l.text.includes(pv.split(' ')[0])).slice(0, 3).map(l => l.text).join(' / ')}`); (G as any)._coo = c ? c.name : ''; }
      if (process.env.COODIAG && G.S.day % 180 === 1) { const c = G.S.employees.find(e => A.isCOO(e)), t = c && A.xt(c), im = c && A.execImpact(c); console.log(`  ${bg}${s} d${G.S.day} heads ${G.S.employees.length} bill ${G.S.employees.filter(e => e.assign.startsWith('c:')).length} ctr ${G.S.contracts.filter(x => !x.terminated).length} cash ${fmt(G.S.cash)} need ${A.cooNeeded()} slip ${A.cooSlip()} reqs ${G.S.reqs.length} coo ${c ? `${c.salary} c${t!.c} ${t!.st} ${t!.flag || ''} n${im!.n} out ${im!.out.toFixed(2)} mor ${im!.mor} own ${im!.own.toFixed(2)}` : '-'} execs ${G.S.employees.filter(e => A.isExecLevel(e.level)).map(e => e.level + ':' + e.fn).join(',')}`); }
      if (process.env.CRD && G.S.day % 30 === 0) for (const o of G.S.opps) if (o.stage === 'rfp') { (G as any)._gopp = ((G as any)._gopp || 0) + 1; if (A.credGate(o)) (G as any)._gate = ((G as any)._gate || 0) + 1; }
      cashMin = Math.min(cashMin, G.S.cash);
      if (G.S.day % 360 === 1) { const yr = (G.S.day - 1) / 360; snap[yr] = A.ttm(); if (yr >= 1) { const ms = G.S.months.slice(-12).map(m => A.pnl(m)); const rv = ms.reduce((a, m) => a + m.revenue, 0); (YR[yr] ||= { rev: [], heads: [], margin: [], dead: 0, n: 0, bids: [] }); YR[yr].n++; YR[yr].rev.push(rv); YR[yr].heads.push(G.S.employees.length); if (rv > 0) YR[yr].margin.push(ms.reduce((a, m) => a + m.operating, 0) / rv * 100); YR[yr].bids.push(G.S.stats.bids - (lastBids || 0)); lastBids = G.S.stats.bids; } }
      if (TRACE && s === +(process.env.TS || 0) && bg === (process.env.TBG || 'capture') && G.S.day % 90 === 1) { const m = G.S.months[G.S.months.length - 1]; const p = m ? A.pnl(m) : null; const asg: Record<string, number> = {}; G.S.employees.forEach(e => { const k = e.assign.startsWith('c:') ? 'contract' : e.assign; asg[k] = (asg[k] || 0) + 1; });
        console.log(`  d${G.S.day} cash ${fmt(G.S.cash)} rev ${p ? fmt(p.revenue) : 0} op ${p ? fmt(p.operating) : 0} contracts ${G.S.contracts.length} ${process.env.DIAG ? `opps ${G.S.opps.length} (fc ${G.S.opps.filter(o => o.stage === 'forecast').length} ss ${G.S.opps.filter(o => o.stage === 'sources').length} rfp ${G.S.opps.filter(o => o.stage === 'rfp').length}) tracked ${G.S.opps.filter(o => o.tracked).length} capFree ${A.freeSlots('cap')}/${A.totalSlots('cap')} propOpen ${G.S.props.filter(p => !p.submitted).length}/${A.bidLimit()} gaps ${A.staffingGaps().reduce((a, g) => a + g.short, 0)} rep ${Math.round(G.S.rep)} warm ${A.BUYERS.filter(b => A.rel(b.id) >= 30).length} wins ${G.S.stats.wins}/${G.S.stats.bids}` : `cov ${G.S.contracts.map(c => Math.round(A.coverage(c).cov * 100)).join(',')}`} ${JSON.stringify(asg)}`); }
    }
    if (G.S.gameOver) for (let y = Math.floor(G.S.day / 360) + 1; y <= years; y++) { (YR[y] ||= { rev: [], heads: [], margin: [], dead: 0, n: 0, bids: [] }).dead++; YR[y].n++; YR[y].rev.push(0); YR[y].heads.push(0); }
    if (!G.S.gameOver && !snap[years]) { const y = years; const ms = G.S.months.slice(-12).map(m => A.pnl(m)); const rv = ms.reduce((a, m) => a + m.revenue, 0); (YR[y] ||= { rev: [], heads: [], margin: [], dead: 0, n: 0, bids: [] }); YR[y].n++; YR[y].rev.push(rv); YR[y].heads.push(G.S.employees.length); if (rv > 0) YR[y].margin.push(ms.reduce((a, m) => a + m.operating, 0) / rv * 100); YR[y].bids.push(G.S.stats.bids - lastBids); }
    rows.y1.push(snap[1] || 0); rows.y3.push(snap[3] || 0); rows.y5.push(snap[5] || 0); rows.y10.push(snap[10] || A.ttm());
    if (G.S.gameOver && TRACE) console.log("  died", bg, s, "day", G.S.day, "heads", G.S.employees.length, "contracts", G.S.contracts.length, "terms", G.S.stats.terminations, G.S.log.slice(0,4).map(l=>l.text).join(" / "));
    if (process.env.SWEEP) { sweep(st.name); const js = JSON.stringify(G.S); const sz: [string, number][] = Object.entries(G.S).map(([k, v]) => [k, JSON.stringify(v)?.length || 0]); sz.sort((a, b) => b[1] - a[1]);
      console.log(`  save ${bg}${s} ${(js.length / 1e6).toFixed(2)} MB day ${G.S.day} heads ${G.S.employees.length}: ` + sz.slice(0, 10).map(([k, n]) => `${k} ${(n / 1e3).toFixed(0)}k${Array.isArray((G.S as any)[k]) ? '/' + (G.S as any)[k].length : ''}`).join(', ')); }
    if (process.env.SEEDS) console.log(`  seed ${bg}${s}: ${G.S.gameOver ? 'DIED day ' + G.S.day : 'ok'} ttm ${fmt(A.ttm())} heads ${G.S.employees.length} terms ${G.S.stats.terminations} wins ${G.S.stats.wins}/${G.S.stats.bids} rep ${Math.round(G.S.rep)} y: ${Object.values(snap).map(v => fmt(v)).join(' ')}`);
    if (process.env.CRD) { const H = A.credHolds(), sp = G.S.ledger.filter((t: any) => /consultants and audit|re-audit|recertification|surveillance|affirmation|corrective/.test(t.m || '')).reduce((a: number, t: any) => a - t.cash, 0); console.log(`  creds ${bg}${s}: ttm ${fmt(A.ttm())} spent ${fmt(sp)} ${Object.entries(H).map(([k, h]: any) => k + ':' + h.status[0] + (h.fails ? 'x' + h.fails : '')).join(' ')} gated ${(G as any)._gate || 0}/${(G as any)._gopp || 0}`); (G as any)._gate = 0; (G as any)._gopp = 0; }
    rows.heads.push(G.S.employees.length); (rows as any).wr = ((rows as any).wr || []).concat([G.S.stats.bids ? G.S.stats.wins / G.S.stats.bids * 100 : 0]); rows.term.push(G.S.stats.terminations); rows.died.push(G.S.gameOver ? 1 : 0);
    rows.firstWin.push(firstWin || 9999); rows.cashMin.push(cashMin);
    const last = G.S.months.slice(-12).map(m => A.pnl(m)); const rev = last.reduce((a, m) => a + m.revenue, 0);
    rows.margin.push(rev ? last.reduce((a, m) => a + m.operating, 0) / rev * 100 : 0);
    if (process.env.PROPSTAT && !G.S.gameOver) { const S: any = G.S, won = S.contracts.filter((c: any) => S.day - c.startDay <= 365 && !c.favor).reduce((a: number, c: any) => a + c.annual * c.months / 12, 0);
      const pay = (f: string) => S.employees.filter((e: any) => e.fn === f || e.assign === f).reduce((a: number, e: any) => a + e.salary, 0);
      console.log(`  PROP ${bg}${s}: won last yr ${fmt(won)} prop pay ${fmt(pay('prop'))} bd pay ${fmt(pay('bd'))} ratio ${(won / Math.max(1, pay('prop') + pay('bd'))).toFixed(1)}x heads ${S.employees.length}`); }
    if (process.env.SHARES && rev && !G.S.gameOver) { const acc: Record<string, number> = {}; for (const m of G.S.months.slice(-12)) for (const [k, v] of Object.entries(m.pl)) acc[k] = (acc[k] || 0) - (v as number); console.log('  ' + bg + s + ' rev ' + fmt(rev) + ' ' + Object.entries(acc).filter(([k]) => k !== 'revenue').sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v / rev * 100).toFixed(1) + '%').join(' ')); }
  }
  const n = rows.died.length;
  const ex = rows as any;
  console.log(`${st.name.toUpperCase()}  bankrupt ${rows.died.reduce((a, b) => a + b, 0)}/${n}  first win day median ${pct(rows.firstWin, 0.5)}`);
  console.log(`  revenue last 12 months (median, 10th-90th pct): yr1 ${fmt(pct(rows.y1, .5))} (${fmt(pct(rows.y1, .1))}-${fmt(pct(rows.y1, .9))})  yr3 ${fmt(pct(rows.y3, .5))}  yr5 ${fmt(pct(rows.y5, .5))}  yr10 ${fmt(pct(rows.y10, .5))} (${fmt(pct(rows.y10, .1))}-${fmt(pct(rows.y10, .9))})`);
  console.log('  yr  revenue med (p10-p90)        heads med (p90)  margin med (p10-p90)  bids/yr med  dead(cum)');
  for (let y = 1; y <= years; y++) { const r = YR[y]; if (!r) continue; console.log(`  ${String(y).padStart(2)}  ${fmt(pct(r.rev, .5)).padStart(7)} (${fmt(pct(r.rev, .1))}-${fmt(pct(r.rev, .9))})`.padEnd(36) + `${String(pct(r.heads, .5)).padStart(6)} (${pct(r.heads, .9)})`.padEnd(17) + `${pct(r.margin, .5).toFixed(1).padStart(6)}% (${pct(r.margin, .1).toFixed(0)}..${pct(r.margin, .9).toFixed(0)})`.padEnd(22) + `${String(pct(r.bids, .5)).padStart(8)}     ${r.dead}/${r.n}`); }
  console.log(`  headcount median ${pct(rows.heads, .5)}  terminations median ${pct(rows.term, .5)}  operating margin last yr median ${pct(rows.margin, .5).toFixed(1)}%  win rate median ${pct(ex.wr, .5).toFixed(0)}%  lowest cash median ${fmt(pct(rows.cashMin, .5))}\n`);
}
