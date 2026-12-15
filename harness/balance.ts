// Headless balance harness: simulated founders play 10 game years across several seeds.
// Run with: npm run balance   (optional args: years seeds)
import * as A from '../src/api';
const { G } = A;

type Strategy = { name: string; maxOpen: number; hires: boolean; greedy: boolean; corp: boolean };
const ONLY = process.argv[4];
const STRATS: Strategy[] = ([
  { name: 'solo',    maxOpen: 2, hires: false, greedy: false, corp: false },
  { name: 'careful', maxOpen: 2, hires: true,  greedy: false, corp: true },
  { name: 'greedy',  maxOpen: 4, hires: true,  greedy: true,  corp: false },
] as Strategy[]).filter(s => !ONLY || s.name === ONLY);
const TRACE = !!process.argv[5];
const years = +(process.argv[2] || 10), seeds = +(process.argv[3] || 6);
const BGS = ['capture', 'finance', 'grad'];

function playDay(st: Strategy) {
  const S = G.S, C = A.BALANCE.capture;
  const fte = (o: A.Opp) => o.lcats.reduce((a, l) => a + l.n, 0);
  const affordable = (o: A.Opp) => o.tier === 'vehicle' || (st.greedy ? fte(o) <= 6 + S.employees.length : st.hires ? fte(o) <= 1.5 + S.employees.length * 0.25 && o.value < 250000 + A.ttm() * 0.8 : fte(o) + S.contracts.reduce((a, c) => a + c.lcats.reduce((x, l) => x + l.n, 0), 0) + S.props.reduce((a, p) => a + fte(p.opp), 0) <= 1.3);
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
    if (p && S.energy >= 20 && p.opp.due - S.day < 12) { A.doAction('writeProp', p.id); continue; }
    // capture on tracked/forecast pursuits
    const pre = S.opps.filter(o => o.stage !== 'rfp' && o.tier !== 'vehicle' && affordable(o) && !A.canBid({ ...o, stage: 'rfp' }));
    const rfi = pre.find(o => o.stage === 'sources' && !o.rfiDone && (o.tracked || A.rel(o.office) >= 10));
    if (rfi && S.energy >= 15) { A.doAction('rfi', rfi.id); continue; }
    const meet = pre.filter(o => A.rel(o.office) >= C.meetMinRel && (!o.lastMeet || S.day - o.lastMeet >= C.meetCooldown) && o.capture < 80).sort((a, b) => b.capture - a.capture)[0];
    if (meet && S.energy >= 15) { A.doAction('meet', meet.id); continue; }
    if (p && S.energy >= 20) { A.doAction('writeProp', p.id); continue; }
    const cold = targets.find(b => A.rel(b.id) < 25);
    if (cold && S.energy >= 8 && g % 3 === 0) { A.doAction('research', cold.id); continue; }
    if (S.lastWorkout !== S.day && S.energy >= 15) { A.doAction('workout', 'gym'); continue; }
    if (S.energy >= 15 && g % 4 === 1) { A.doAction('network'); continue; }
    if (S.opps.length < 6 && S.energy >= 10) { A.doAction('scan'); continue; }
    break;
  }
  // back office: a sensible founder outsources once there are a few people, and does the rest by hand
  for (const d of A.choresDue()) { if (S.employees.length >= 4 && !A.vendorOn(d.c.vendor)) A.setVendor(d.c.vendor, true); else A.doChore(d.c.id); }
  (G.S as any).autoStaff = false; // the bot staffs contracts itself
  if (st.hires) manage(st);
  A.sleep();
}
function hireFor(fn: A.FnId, assign: string, maxSalary: number) {
  const S = G.S;
  let r = S.reqs.find(x => x.fn === fn && (x as any).tag === assign);
  if (!r) {
    const level = S.rep >= 10 && G.rng.chance(0.5) ? 'senior' : 'mid';
    const pay = A.marketPay(fn, level, 'None');
    if (pay > maxSalary) return;
    r = A.openReq({ fn, level, clearance: 'None', mode: 'remote', salary: Math.round(pay * 1.05), posting: CUR.corp && A.hiringLoad() >= A.hiringBandwidth() - 1 && S.cash > pay ? 'agency' : 'boards' })!; if (!r) return; (r as any).tag = assign;
  }
  const a = [...r.applicants].sort((x, y) => y.skill - x.skill)[0];
  if (a) { a.wantsMode = 'any'; A.offer(r.id, a.id); const e = S.employees.find(x => x.id === a.id); if (e) e.assign = assign; }
}
let CUR: Strategy;
function manage(st: Strategy) {
  CUR = st;
  const S = G.S, burn = A.burn();
  const reserve = st.greedy ? 20000 : burn * 2;
  for (const c of A.CREDS) if (!A.credStatus(c.id) && !A.credBlocker(c) && S.cash > reserve + c.cost * 2) A.startCred(c.id);
  if (st.corp) for (const a of A.AMENITIES) if (a.id !== 'scif' && !A.amenityBlock(a) && S.cash > reserve + a.cost * 3 && S.employees.length >= 8) A.buyAmenity(a.id);
  if (st.corp) for (const c of A.CAPS) if (!A.capBlock(c)) A.buildCap(c.id);
  if ((S.day - 1) % 30 === 15 && !st.greedy) A.rebalanceStaff(true); // a player using the Rebalance staff button monthly
  const byC = A.staffByContract();
  for (const c of S.contracts) {
    const k = A.coverage(c, byC);
    if (k.cov >= 0.95) { S.reqs.filter(r => (r as any).tag === 'c:' + c.id).forEach(r => A.closeReq(r.id)); continue; }
    const bench = S.employees.find(e => e.assign === 'bench' && c.lcats.some(l => l.fn === e.fn));
    if (bench) { A.setAssign(bench.id, 'c:' + c.id); continue; }
    if (S.cash < reserve) continue;
    const l = c.lcats.find(l => true)!;
    hireFor(l.fn, 'c:' + c.id, c.annual / Math.max(1, k.req) / 1.3);
  }
  for (const r of S.reqs.filter(r => (r as any).tag?.startsWith('c:') && !S.contracts.some(c => 'c:' + c.id === (r as any).tag))) A.closeReq(r.id);
  if (st.corp) {
    const n = S.employees.length;
    const want: [string, A.FnId, number][] = [['prop', 'prop', n >= 12 ? 1 + Math.floor(n / 25) : 0], ['recruit', 'recruit', n >= 8 ? 1 + Math.floor(n / 25) : 0],
      ['bd', 'bd', n >= 6 ? 1 + Math.floor(n / 25) : 0], ['hr', 'hr', n >= 20 ? Math.ceil(n / 50) : 0], ['ops', 'admin', n >= 25 ? Math.ceil(n / 40) : 0], ['contracts', 'contracts', n >= 30 ? 1 : 0]];
    for (const [ws, fn, cnt] of want) {
      if (S.employees.filter(e => e.assign === ws).length >= cnt || S.cash < burn * 3) { S.reqs.filter(r => (r as any).tag === ws).forEach(r => A.closeReq(r.id)); continue; }
      hireFor(fn, ws, 400000);
    }
  }
  const lastTwo = S.months.slice(-2).map(m => A.pnl(m).operating);
  if (lastTwo.length === 2 && lastTwo.every(v => v < 0) && S.cash < burn * 4) {
    for (const e of S.employees.filter(e => e.assign === 'bench')) A.fire(e.id);
    const corp = S.employees.filter(e => !e.assign.startsWith('c:') && e.assign !== 'bench');
    if (corp.length > 1 && S.cash < burn * 2) A.fire(corp[corp.length - 1].id);
  }
  for (const e of S.employees.filter(e => e.assign === 'bench' && S.day - (e.hiredDay || 0) > 60)) if (!S.contracts.some(c => A.coverage(c).cov < 1)) A.fire(e.id);
}

const SEEN = new Set<string>(); const BIDLOG: [string, string, number, number, number][] = [];
process.on('exit', () => { if (!TRACE) return; const g: Record<string, number[]> = {}; for (const [st, t, c, ch] of BIDLOG) { const k = `${st} ${t} ${c < 1 ? 'bluebird' : c < 30 ? 'cap<30' : c < 60 ? 'cap30-60' : 'cap60+'}`; (g[k] ||= []).push(ch); } for (const k of Object.keys(g).sort()) console.log(k.padEnd(28), 'n', String(g[k].length).padStart(4), 'avg chance', (g[k].reduce((a, b) => a + b, 0) / g[k].length).toFixed(1)); });
const pct = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0; };
const fmt = (v: number) => A.moneyShort(v);
console.log(`GovCon Tycoon balance run: ${years} years, ${seeds} seeds per background, backgrounds ${BGS.join(', ')}\n`);
for (const st of STRATS) {
  const rows: Record<string, number[]> = { y1: [], y3: [], y5: [], y10: [], heads: [], term: [], died: [], firstWin: [], margin: [], cashMin: [] };
  for (const bg of BGS) for (let s = 0; s < seeds; s++) {
    A.newGame(bg, { name: 'Bot', company: 'Bot Co', look: {} as any, certs: s % 2 ? ['8(a)'] : ['WOSB'] }, 1000 + s * 7919 + bg.length); G.instant = true;
    let firstWin = 0, cashMin = Infinity;
    const snap: Record<number, number> = {};
    for (let d = 0; d < years * 360 && !G.S.gameOver; d++) {
      playDay(st);
      if (process.env.DUMP && G.S.day === +(process.env.DUMPDAY || 1000) && s === 0 && bg === 'capture') require('fs').writeFileSync(process.env.DUMP, JSON.stringify(G.S));
      for (const p of G.S.props) if (p.submitted && !SEEN.has(p.id)) { SEEN.add(p.id); BIDLOG.push([st.name, p.opp.tier, Math.round(p.opp.capture), p.chance || 0, A.rel(p.opp.office)]); }
      if (!firstWin && G.S.stats.wins) firstWin = G.S.day;
      cashMin = Math.min(cashMin, G.S.cash);
      if (G.S.day % 360 === 1) snap[(G.S.day - 1) / 360] = A.ttm();
      if (TRACE && s === 0 && bg === 'capture' && G.S.day % 90 === 1) { const m = G.S.months[G.S.months.length - 1]; const p = m ? A.pnl(m) : null; const asg: Record<string, number> = {}; G.S.employees.forEach(e => { const k = e.assign.startsWith('c:') ? 'contract' : e.assign; asg[k] = (asg[k] || 0) + 1; });
        console.log(`  d${G.S.day} cash ${fmt(G.S.cash)} rev ${p ? fmt(p.revenue) : 0} op ${p ? fmt(p.operating) : 0} contracts ${G.S.contracts.length} cov ${G.S.contracts.map(c => Math.round(A.coverage(c).cov * 100)).join(',')} ${JSON.stringify(asg)}`); }
    }
    rows.y1.push(snap[1] || 0); rows.y3.push(snap[3] || 0); rows.y5.push(snap[5] || 0); rows.y10.push(snap[10] || A.ttm());
    if (G.S.gameOver && TRACE) console.log("  died", bg, s, "day", G.S.day, "heads", G.S.employees.length, "contracts", G.S.contracts.length, "terms", G.S.stats.terminations, G.S.log.slice(0,4).map(l=>l.text).join(" / "));
    rows.heads.push(G.S.employees.length); (rows as any).wr = ((rows as any).wr || []).concat([G.S.stats.bids ? G.S.stats.wins / G.S.stats.bids * 100 : 0]); rows.term.push(G.S.stats.terminations); rows.died.push(G.S.gameOver ? 1 : 0);
    rows.firstWin.push(firstWin || 9999); rows.cashMin.push(cashMin);
    const last = G.S.months.slice(-12).map(m => A.pnl(m)); const rev = last.reduce((a, m) => a + m.revenue, 0);
    rows.margin.push(rev ? last.reduce((a, m) => a + m.operating, 0) / rev * 100 : 0);
    if (process.env.SHARES && rev && !G.S.gameOver) { const acc: Record<string, number> = {}; for (const m of G.S.months.slice(-12)) for (const [k, v] of Object.entries(m.pl)) acc[k] = (acc[k] || 0) - (v as number); console.log('  ' + bg + s + ' rev ' + fmt(rev) + ' ' + Object.entries(acc).filter(([k]) => k !== 'revenue').sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v / rev * 100).toFixed(1) + '%').join(' ')); }
  }
  const n = rows.died.length;
  const ex = rows as any;
  console.log(`${st.name.toUpperCase()}  bankrupt ${rows.died.reduce((a, b) => a + b, 0)}/${n}  first win day median ${pct(rows.firstWin, 0.5)}`);
  console.log(`  revenue last 12 months (median, 10th-90th pct): yr1 ${fmt(pct(rows.y1, .5))} (${fmt(pct(rows.y1, .1))}-${fmt(pct(rows.y1, .9))})  yr3 ${fmt(pct(rows.y3, .5))}  yr5 ${fmt(pct(rows.y5, .5))}  yr10 ${fmt(pct(rows.y10, .5))} (${fmt(pct(rows.y10, .1))}-${fmt(pct(rows.y10, .9))})`);
  console.log(`  headcount median ${pct(rows.heads, .5)}  terminations median ${pct(rows.term, .5)}  operating margin last yr median ${pct(rows.margin, .5).toFixed(1)}%  win rate median ${pct(ex.wr, .5).toFixed(0)}%  lowest cash median ${fmt(pct(rows.cashMin, .5))}\n`);
}
