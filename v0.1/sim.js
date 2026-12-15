// GovCon Tycoon: simulation (state, actions, time)
let S = null;
const SAVE_KEY = 'govcon-tycoon-save-v1';

const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uid = () => Math.random().toString(36).slice(2, 9);
const money = v => (v < 0 ? '-' : '') + '$' + Math.round(Math.abs(v)).toLocaleString('en-US');
function valueLabel(annual, months) { return months < 12 ? money(annual * months / 12) + ' total' : moneyShort(annual) + '/yr'; }
const moneyShort = v => {
  const a = Math.abs(v), s = v < 0 ? '-' : '';
  if (a >= 1e9) return s + '$' + (a / 1e9).toFixed(1) + 'B';
  if (a >= 1e6) return s + '$' + (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M';
  if (a >= 1e3) return s + '$' + Math.round(a / 1e3) + 'k';
  return s + '$' + Math.round(a);
};
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function gameDate(day) { const d = new Date(GAME_START); d.setDate(d.getDate() + day - 1); return d; }
function dateLabel(day, opts) { return gameDate(day).toLocaleDateString('en-US', opts || { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }); }
function clockLabel(h) { const hh = Math.floor(h), mm = Math.round((h - hh) * 60); const h12 = ((hh + 11) % 12) + 1; return `${h12}:${String(mm).padStart(2, '0')} ${hh % 24 < 12 ? 'AM' : 'PM'}`; }
function ttm(s) { return (s.revHistory || []).slice(-12).reduce((a, m) => a + m.rev, 0); }
function agency(id) { return AGENCIES.find(a => a.id === id); }
function levelOf(id) { return LEVELS.find(l => l.id === id); }
function office() { return OFFICES.find(o => o.id === S.office); }

function randomLook() {
  return { skin: pick(LOOK.skin), hair: pick(LOOK.hair), hairColor: pick(LOOK.hairColor), outfit: pick(LOOK.outfit), outfitColor: pick(LOOK.outfitColor) };
}
function randomName() { return pick(FIRST) + ' ' + pick(LAST); }

function newGame(bgId, player) {
  const bg = BACKGROUNDS.find(b => b.id === bgId);
  S = {
    v: 1, day: 1, hour: 7, energy: bgId === 'grad' ? 120 : 100, maxEnergy: bgId === 'grad' ? 120 : 100,
    fitness: 0, lateNight: 0,
    player: { ...player, bg: bgId, skills: { ...bg.skills }, xp: { bd: 0, prop: 0, tech: 0, fin: 0, lead: 0 },
      clearance: bgId === 'military' ? 'Secret' : 'None', sdvosb: bgId === 'military' },
    cash: bg.cash, rep: bg.rep, contacts: bg.contacts, relations: {}, registered: false,
    opps: [], props: [], contracts: [], pastPerf: [], employees: [], candidates: [], acqTargets: [],
    office: 'home', achievements: {}, log: [], revHistory: [], monthCosts: 0,
    stats: { bids: 0, wins: 0, losses: 0, workouts: 0, exceptional: 0, acquisitions: 0 },
    scene: 'apartment', px: 5.5, py: 5.5, gameOver: false,
  };
  AGENCIES.forEach(a => S.relations[a.id] = 0);
  for (let i = 0; i < 4; i++) S.opps.push(genOpp(i < 2 ? 'micro' : null));
  refreshCandidates();
  log(`${player.company} is founded. You have ${money(S.cash)} in the bank and a lot to prove.`, 'big');
  log('Tip: register in SAM before you can bid as a prime. Micro-purchases and subcontracts are the way in.');
}

function log(text, kind) { S.log.unshift({ day: S.day, text, kind: kind || '' }); if (S.log.length > 200) S.log.pop(); }

function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); return true; } catch (e) { return false; } }
function load() { try { const t = localStorage.getItem(SAVE_KEY); if (!t) return false; S = JSON.parse(t); return true; } catch (e) { return false; } }
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }

// ---------- derived numbers ----------
function pastPerfCount() { return S.pastPerf.filter(p => !p.bad).length + S.contracts.filter(c => c.monthsDone >= 3 && c.avgCpars >= 3).length; }
function eligibleSetAside(sa) {
  if (sa === 'SB' || sa === 'Micro' || sa === 'Sub') return true;
  if (sa === 'SDVOSB') return S.player.sdvosb;
  if (sa === 'WOSB') return S.player.wosb;
  if (sa === 'HUBZone') return false;
  if (sa === '8(a)') return false;
  return true; // F&O
}
function wsCount(ws) { return S.employees.filter(e => e.assign === ws).reduce((a, e) => a + levelOf(e.level).out * (0.6 + e.skill * 0.08), 0); }
function indirectBonus() { return Math.min(0.12, wsCount('finance') * 0.02 + (S.player.bg === 'finance' ? 0.04 : 0)); }

function winBreakdown(opp, prop) {
  const t = TIERS[opp.tier], pp = pastPerfCount(), rows = [];
  const add = (l, v) => { if (v) rows.push([l, Math.round(v)]); };
  add('Typical field of competitors', -4);
  add('Company reputation', (S.rep - 20) * 0.45);
  const capacity = 200000 + ttm(S) * 1.0 + S.employees.length * 100000;
  if (opp.value > capacity) add('Agency doubts you can handle a job this size', -Math.min(25, 8 + 6 * Math.log2(opp.value / capacity)));
  add(t.name + ' competition', t.bonus);
  add('Relevant past performance', Math.min(3, pp) * 6);
  if (pp < opp.reqPP) add(`Missing required past performance (${pp} of ${opp.reqPP})`, -15);
  add('Relationship with ' + agency(opp.agency).name, (S.relations[opp.agency] || 0) * 0.15);
  add('Proposal quality vs. competitors', ((prop ? prop.quality : 45) - 50) * 0.35);
  const price = prop ? prop.price : 'balanced';
  add('Price strategy', price === 'aggressive' ? 8 : price === 'premium' ? -8 : 0);
  if (opp.setAside !== 'F&O' && opp.setAside !== 'Micro' && opp.setAside !== 'Sub' && eligibleSetAside(opp.setAside)) add('Set-aside you qualify for', 6);
  if (opp.tier === 'sub' && S.contacts < 1) add('No contacts at the prime', -10);
  if (opp.reqClear && S.player.clearance === 'None' && !S.employees.some(e => e.clearance !== 'None')) add('No cleared staff', -25);
  if (S.player.bg === 'co') add('You know the FAR (background)', 8);
  if (opp.recompete) add('Incumbent advantage', 20);
  add('Lessons from past debriefs', Math.min(6, (S.intel && S.intel[opp.agency]) || 0));
  return rows;
}
function winChance(opp, prop) {
  return clamp(Math.round(winBreakdown(opp, prop).reduce((a, r) => a + r[1], 0)), 2, 85);
}
function creditLimit() { return 50000 + ttm(S) * 0.15; }
function canBid(opp) {
  if (opp.tier !== 'sub' && opp.tier !== 'micro' && !S.registered) return 'Register in SAM first';
  if (!eligibleSetAside(opp.setAside)) return `Not eligible for ${opp.setAside}`;
  return '';
}

// ---------- generation ----------
function chooseTier() {
  const pp = pastPerfCount(), r = Math.random();
  if (pp === 0) return r < 0.45 ? 'micro' : r < 0.8 ? 'sub' : 'sb';
  if (pp < 3) return r < 0.15 ? 'micro' : r < 0.4 ? 'sub' : r < 0.8 ? 'sb' : r < 0.93 ? 'socio' : 'fo';
  return r < 0.15 ? 'sub' : r < 0.55 ? 'sb' : r < 0.72 ? 'socio' : 'fo';
}
function genOpp(tier) {
  tier = tier || chooseTier();
  const T = TIERS[tier];
  const domain = pick(Object.keys(SERVICES));
  const ag = pick(AGENCIES);
  let value = Math.round(rnd(T.val[0], T.val[1]) / 1000) * 1000;
  if (tier === 'fo' && S && S.rep > 60) value *= 3;
  const months = ri(T.months[0], T.months[1]);
  let setAside = { micro: 'Micro', sub: 'Sub', sb: 'SB', fo: 'F&O' }[tier] || pick(['8(a)', 'SDVOSB', 'WOSB', 'HUBZone', 'SDVOSB', 'WOSB']);
  let title = tier === 'micro' ? pick(MICRO_TASKS) : pick(SERVICES[domain]) + (tier === 'fo' ? ' (Enterprise)' : '');
  const annual = tier === 'micro' ? value * 12 / months : value;
  let fte = Math.max(0.3, Math.round(annual / 165000 * 2) / 2);
  const lcats = [{ fn: domain, n: tier === 'micro' ? 0.3 : Math.max(0.5, Math.round(fte * (fte > 3 ? 0.8 : 1) * 2) / 2) }];
  if (fte > 3) lcats.push({ fn: 'pm', n: Math.max(1, Math.round(fte * 0.2)) });
  const days = tier === 'micro' ? ri(6, 12) : tier === 'sub' ? ri(10, 20) : ri(18, 40);
  return {
    id: uid(), tier, title, agency: ag.id, domain, value: annual, months, setAside, lcats,
    prime: tier === 'sub' ? pick(PRIMES) : null,
    due: (S ? S.day : 1) + days, reqPP: T.reqPP + (tier === 'fo' && value > 50e6 ? 2 : 0),
    reqClear: (['army','navy','usaf','disa','dhs'].includes(ag.id) && tier !== 'micro' && Math.random() < 0.4),
    naics: { swe: '541511', cyber: '541519', data: '541512', pm: '541611', ba: '541611', itops: '541513' }[domain],
    effort: T.effort * (tier === 'fo' ? 1 + value / 1e8 : 1),
  };
}
function genCandidate() {
  const rq = wsCount('recruit');
  const fn = pick(Object.keys(FUNCTIONS));
  const maxIdx = clamp(2 + Math.floor(S.rep / 12) + Math.floor(rq), 2, 7);
  const lvIdx = Math.min(maxIdx, Math.floor(Math.pow(Math.random(), 1.6) * (maxIdx + 1)));
  const L = LEVELS[lvIdx];
  const F = FUNCTIONS[fn];
  const clear = Math.random() < 0.25 + rq * 0.05 ? (Math.random() < 0.35 ? 'TS/SCI' : 'Secret') : 'None';
  const prem = clear === 'TS/SCI' ? 1.25 : clear === 'Secret' ? 1.1 : 1;
  const salary = Math.round(rnd(L.min, L.max) * F.mult * prem / 1000) * 1000;
  return { id: uid(), name: randomName(), fn, level: L.id, skill: clamp(ri(L.skill[0], L.skill[1]) + (rq > 1 ? 1 : 0), 1, 10), salary, clearance: clear,
    look: randomLook(), morale: 70, mode: 'remote', assign: F.ws, wantsMode: pick(['remote', 'hybrid', 'hybrid', 'onsite', 'any']) };
}
function refreshCandidates() {
  const n = 6 + Math.min(10, Math.floor(wsCount('recruit') * 3));
  S.candidates = []; for (let i = 0; i < n; i++) S.candidates.push(genCandidate());
}
function titleOf(e) {
  const F = FUNCTIONS[e.fn];
  switch (e.level) {
    case 'c': return F.c;
    case 'svp': return 'SVP, ' + F.name;
    case 'director': return 'Director of ' + F.name;
    case 'manager': return F.name + ' Manager';
    case 'senior': return 'Senior ' + F.noun;
    case 'junior': return 'Junior ' + F.noun;
    case 'intern': return F.noun + ' Intern';
    default: return F.noun;
  }
}
function genAcqTarget() {
  const size = ri(4, 40);
  const rev = size * rnd(160000, 230000);
  const mult = rnd(0.6, 1.5) * (S.player.bg === 'finance' ? 0.85 : 1) * (S.employees.some(e => e.fn === 'fin' && e.level === 'c') ? 0.9 : 1);
  return { id: uid(), name: pick(COMPANY_PREFIX) + ' ' + pick(COMPANY_SUFFIX), size, rev: Math.round(rev), price: Math.round(rev * mult / 1000) * 1000,
    domain: pick(Object.keys(SERVICES)), agency: pick(AGENCIES).id, cert: Math.random() < 0.3 ? pick(['8(a)', 'HUBZone']) : null };
}

// ---------- founder actions ----------
function spend(energy, hours) {
  if (S.energy < energy) return `Not enough energy (need ${energy}). Hit the gym, grab a coffee, or sleep.`;
  if (S.hour + hours > 24.01) return 'Not enough hours left today. Time to sleep.';
  S.energy -= energy; S.hour += hours; return '';
}
function gainXP(skill, amt) {
  const p = S.player; amt *= p.bg === 'grad' ? 2 : 1;
  p.xp[skill] += amt;
  const need = p.skills[skill] * 30;
  if (p.xp[skill] >= need && p.skills[skill] < 10) { p.xp[skill] -= need; p.skills[skill]++; log(`Your ${SKILL_NAMES[skill]} skill rose to ${p.skills[skill]}.`, 'good'); toast(`${SKILL_NAMES[skill]} up to ${p.skills[skill]}`); }
}
const ACTIONS = {
  register: () => {
    if (S.registered) return 'Already registered.';
    const e = spend(20, 3); if (e) return e;
    S.registered = true; log('You registered in SAM and got your UEI and CAGE code. You can now bid as a prime.', 'good'); return '';
  },
  scan: () => {
    const e = spend(10, 1); if (e) return e;
    const n = 1 + (Math.random() < 0.3 + S.player.skills.bd * 0.07 ? 1 : 0) + (Math.random() < 0.15 ? 1 : 0);
    for (let i = 0; i < n; i++) S.opps.push(genOpp());
    gainXP('bd', 6); log(`You scanned SAM and found ${n} new opportunit${n > 1 ? 'ies' : 'y'}.`); return '';
  },
  research: (agId) => {
    const e = spend(8, 1); if (e) return e;
    S.relations[agId] = clamp(S.relations[agId] + 3 + S.player.skills.bd, 0, 100);
    gainXP('bd', 4); log(`You researched ${agency(agId).name}: budget docs, org charts, forecasts.`); return '';
  },
  writeProp: (pid) => {
    const p = S.props.find(x => x.id === pid); if (!p) return 'No proposal.';
    if (p.submitted) return 'Already submitted.';
    const e = spend(20, 3); if (e) return e;
    const opp = p.opp, sk = S.player.skills.prop;
    const prog = 10 * (1 + sk * 0.1) * (S.player.bg === 'capture' ? 1.4 : 1) / opp.effort * 100;
    addPropWork(p, prog, 35 + sk * 6 + rnd(-8, 8));
    gainXP('prop', 8); return '';
  },
  deliver: (cid) => {
    const c = S.contracts.find(x => x.id === cid); if (!c) return 'No contract.';
    const e = spend(25, 4); if (e) return e;
    const tech = ['swe', 'cyber', 'data', 'itops'].includes(c.lcats[0].fn);
    c.selfDays += (S.player.bg === 'engineer' && tech ? 2 : 1);
    gainXP(tech ? 'tech' : 'lead', 7); log(`You put in a day of delivery on ${c.title}.`); return '';
  },
  course: (skill) => {
    if (S.cash < 300) return 'Courses cost $300.';
    const e = spend(15, 2); if (e) return e;
    S.cash -= 300; gainXP(skill, 18); log(`You took an online course in ${SKILL_NAMES[skill]}.`); return '';
  },
  books: () => {
    const e = spend(8, 1); if (e) return e;
    S.booksDone = (S.booksDone || 0) + 1; gainXP('fin', 6); log('You reconciled the books. The DCAA auditor in your head is satisfied.'); return '';
  },
  linkedin: () => {
    const e = spend(10, 1); if (e) return e;
    if (Math.random() < 0.35 + S.player.skills.bd * 0.05) { S.contacts++; log('A LinkedIn connection turned into a real conversation. +1 contact.', 'good'); }
    else log('You posted about "mission-focused solutions." Crickets.');
    gainXP('bd', 3); return '';
  },
  workout: () => {
    if (S.lastWorkout === S.day) return 'You already worked out today. Rest is part of training.';
    const e = spend(15, 1.5); if (e) return e;
    S.lastWorkout = S.day; S.fitness++; S.stats.workouts++;
    if (S.fitness % 5 === 0) { S.maxEnergy += 5; log(`Fitness ${S.fitness}. Max energy is now ${S.maxEnergy}.`, 'good'); toast(`Max energy +5 (${S.maxEnergy})`); }
    else log(`Solid workout. Fitness ${S.fitness}. ${5 - S.fitness % 5} more for +5 max energy.`);
    S.energy = Math.min(S.maxEnergy, S.energy + 6); // endorphins
    return '';
  },
  coffee: () => {
    if (S.cash < 6) return 'Not even $6? Ouch.';
    if (S.coffeeDay === S.day && S.coffees >= 2) return 'Two coffees is your limit. Your hands are shaking.';
    if (S.coffeeDay !== S.day) { S.coffeeDay = S.day; S.coffees = 0; }
    S.coffees++; S.cash -= 6; S.hour += 0.5; S.energy = Math.min(S.maxEnergy, S.energy + 10); return '';
  },
  network: () => {
    const e = spend(15, 2); if (e) return e;
    const r = Math.random();
    if (r < 0.25 + S.player.skills.bd * 0.04) {
      S.contacts++; const o = genOpp('sub'); o.due = S.day + ri(12, 20); S.opps.push(o);
      log(`You met a BD lead from ${o.prime}. They want a small business teammate for ${o.title}.`, 'good');
    } else if (r < 0.6) { S.contacts++; log('You traded cards with a program manager. +1 contact.', 'good'); }
    else log('Lots of small talk, nothing concrete. That is networking.');
    gainXP('bd', 5); return '';
  },
  industryDay: (agId) => {
    const e = spend(20, 3); if (e) return e;
    S.relations[agId] = clamp(S.relations[agId] + 8 + S.player.skills.bd, 0, 100);
    const o = genOpp(); o.agency = agId; o.due = S.day + ri(25, 45); S.opps.push(o);
    gainXP('bd', 8); log(`At the ${agency(agId).name} industry day you learned about ${o.title} before it hit SAM.`, 'good'); return '';
  },
  talk: (eid) => {
    const em = S.employees.find(x => x.id === eid); if (!em) return '';
    const e = spend(5, 0.5); if (e) return e;
    em.morale = clamp(em.morale + 6 + S.player.skills.lead, 0, 100); gainXP('lead', 3); return '';
  },
};
function addPropWork(p, prog, qual) {
  p.progress = Math.min(100, p.progress + prog);
  p.sessions++; qual += (S.library || 0); p.quality = Math.round(clamp(p.quality + (qual - p.quality) / Math.min(p.sessions, 4), 0, 100));
}
function doAction(name, arg) {
  if (S.gameOver) return 'Game over.';
  const err = ACTIONS[name](arg);
  if (err) { toast(err, 'bad'); return err; }
  checkAchievements(); afterAction(); return '';
}

// ---------- bids ----------
function pursue(oid) {
  const o = S.opps.find(x => x.id === oid); if (!o) return;
  const why = canBid(o); if (why) { toast(why, 'bad'); return; }
  S.opps = S.opps.filter(x => x.id !== oid);
  S.props.push({ id: uid(), opp: o, progress: 0, quality: 30, sessions: 0, price: 'balanced', submitted: false, awardDay: o.due + ri(3, 8) });
  log(`You decided to bid on ${o.title} for ${agency(o.agency).name}.`); afterAction();
}
function submitProp(pid) {
  const p = S.props.find(x => x.id === pid); if (!p || p.progress < 100 || p.submitted) return;
  p.submitted = true; p.chance = winChance(p.opp, p); S.stats.bids++;
  log(`You submitted ${p.opp.title}. Award expected ${dateLabel(p.awardDay, { month: 'short', day: 'numeric' })}.`, 'good');
  checkAchievements(); afterAction();
}
function dropProp(pid) { S.props = S.props.filter(x => x.id !== pid); afterAction(); }

function award(p) {
  const o = p.opp, win = Math.random() * 100 < p.chance;
  if (!win) {
    S.stats.losses++; S.relations[o.agency] = clamp(S.relations[o.agency] + 4, 0, 100);
    S.intel = S.intel || {}; S.intel[o.agency] = Math.min(6, (S.intel[o.agency] || 0) + 2);
    S.library = Math.min(20, (S.library || 0) + 1);
    log(`Lost: ${o.title}. The debrief says your ${pick(['price was high', 'technical approach was generic', 'past performance was thin', 'management plan was weak'])}.`, 'bad');
    showEvent('Not this time', `${agency(o.agency).name} awarded ${o.title} to someone else.\n\nIt still counts: the agency knows you better (+4 relationship), the debrief gives you +2 win chance on future ${agency(o.agency).name} bids, and the content goes into your proposal library (+1 quality on every future proposal).`);
    return;
  }
  S.stats.wins++; S.library = Math.min(20, (S.library || 0) + 1);
  const priceF = p.price === 'aggressive' ? 0.9 : p.price === 'premium' ? 1.1 : 1;
  const c = { id: uid(), title: o.title, agency: o.agency, tier: o.tier, annual: Math.round(o.value * priceF), months: o.months, monthsDone: 0,
    lcats: o.lcats, selfDays: 0, cpars: [], avgCpars: 0, prime: o.prime, setAside: o.setAside, startDay: S.day, health: 100 };
  S.contracts.push(c);
  S.rep = clamp(S.rep + (o.tier === 'micro' ? 2 : o.tier === 'sub' ? 4 : 8), 0, 100);
  S.relations[o.agency] = clamp(S.relations[o.agency] + 10, 0, 100);
  log(`WON: ${o.title}, ${valueLabel(c.annual, c.months)} over ${c.months} month${c.months > 1 ? 's' : ''}.`, 'big');
  showEvent('You won!', `${agency(o.agency).name} awarded you ${o.title}: ${c.months < 12 ? valueLabel(c.annual, c.months) + ' over ' + c.months + ' month' + (c.months > 1 ? 's' : '') : money(c.annual) + ' a year for ' + c.months + ' months'}. You get paid monthly, in arrears, only for work you actually staff. It needs ${c.lcats.map(l => l.n + ' FTE ' + FUNCTIONS[l.fn].name).join(' and ')}. Staff it, or deliver it yourself from the Contracts app.`, true);
}

// ---------- hiring ----------
function hire(cid, mode) {
  const c = S.candidates.find(x => x.id === cid); if (!c) return;
  const L = levelOf(c.level);
  if (S.rep < L.rep) { toast(`${c.name} wants a company with reputation ${L.rep}+`, 'bad'); return; }
  if (mode !== 'remote' && seatsUsed() >= office().seats) { toast('No free seats. Lease a bigger office or hire remote.', 'bad'); return; }
  if (c.wantsMode !== 'any' && c.wantsMode !== mode && Math.random() < 0.5) { toast(`${c.name} turned it down. They wanted ${c.wantsMode}.`, 'bad'); S.candidates = S.candidates.filter(x => x.id !== cid); afterAction(); return; }
  const fee = hireFee(c); if (S.cash < fee) { toast(`The placement fee is ${money(fee)}. Not enough cash.`, 'bad'); return; }
  S.cash -= fee;
  c.mode = mode; c.hiredDay = S.day; c.morale = c.wantsMode === mode || c.wantsMode === 'any' ? 78 : 62;
  S.candidates = S.candidates.filter(x => x.id !== cid);
  S.employees.push(c);
  log(`You hired ${c.name} as ${titleOf(c)} at ${money(c.salary)}${fee ? ` (placement fee ${money(fee)})` : ''}.`, 'good');
  checkAchievements(); afterAction();
}
function fire(eid) {
  const e = S.employees.find(x => x.id === eid); if (!e) return;
  S.employees = S.employees.filter(x => x.id !== eid);
  S.cash -= Math.round(e.salary / 26 * 2); // two weeks severance
  S.employees.forEach(o => o.morale = clamp(o.morale - 3, 0, 100));
  log(`You let ${e.name} go with two weeks severance.`, 'bad'); afterAction();
}
function hireFee(c) { if (c.level === 'intern') return 0; return Math.round(c.salary * (wsCount('recruit') >= 1 ? 0.05 : 0.2)); }
function seatsUsed() { return S.employees.filter(e => e.mode !== 'remote').length; }
function setAssign(eid, a) { const e = S.employees.find(x => x.id === eid); if (e) { e.assign = a; afterAction(); } }
function setMode(eid, m) {
  const e = S.employees.find(x => x.id === eid); if (!e) return;
  if (m !== 'remote' && e.mode === 'remote' && seatsUsed() >= office().seats) { toast('No free seats.', 'bad'); return; }
  e.mode = m; e.morale = clamp(e.morale + (e.wantsMode === m ? 5 : e.wantsMode === 'any' ? 0 : -8), 0, 100); afterAction();
}
function leaseOffice(id) {
  const o = OFFICES.find(x => x.id === id);
  if (seatsUsed() > o.seats) { toast('Too many people in seats for that office.', 'bad'); return; }
  const deposit = o.rent * 2;
  if (S.cash < deposit) { toast(`You need ${money(deposit)} for the deposit.`, 'bad'); return; }
  S.cash -= deposit; S.office = id;
  log(`You moved into a ${o.name.toLowerCase()} for ${money(o.rent)} a month.`, 'big');
  checkAchievements(); afterAction();
}
function acquire(tid) {
  const t = S.acqTargets.find(x => x.id === tid); if (!t) return;
  if (S.cash < t.price) { toast('Not enough cash.', 'bad'); return; }
  S.cash -= t.price;
  for (let i = 0; i < t.size; i++) {
    const c = genCandidate(); c.fn = i === 0 ? 'pm' : t.domain; c.assign = 'bench';
    c.salary = Math.round(rnd(levelOf(c.level).min, levelOf(c.level).max) * FUNCTIONS[c.fn].mult / 1000) * 1000;
    c.mode = 'remote'; c.morale = 55; c.hiredDay = S.day; S.employees.push(c);
  }
  const fte = Math.max(1, Math.round(t.size * 0.85));
  const c = { id: uid(), title: `${SERVICES[t.domain][0]} (acquired)`, agency: t.agency, tier: 'sb', annual: t.rev, months: 36, monthsDone: 6,
    lcats: [{ fn: t.domain, n: fte }], selfDays: 0, cpars: [4, 4, 3], avgCpars: 3.7, setAside: 'SB', startDay: S.day, health: 100 };
  S.contracts.push(c);
  S.employees.filter(e => e.hiredDay === S.day && e.fn === t.domain).slice(0, fte).forEach(e => e.assign = 'c:' + c.id);
  S.pastPerf.push({ title: t.name + ' legacy work', agency: t.agency, rating: 4 });
  S.acqTargets = S.acqTargets.filter(x => x.id !== tid); S.stats.acquisitions++;
  S.rep = clamp(S.rep + 6, 0, 100);
  log(`You acquired ${t.name}: ${t.size} people and ${moneyShort(t.rev)} in revenue.`, 'big');
  checkAchievements(); afterAction();
}

// ---------- time ----------
function sleep() {
  if (S.gameOver) return;
  const late = S.hour > 23;
  S.day++; S.hour = 7;
  S.energy = S.maxEnergy - (late ? 15 : 0);
  dailyTick();
  if ((S.day - 1) % 30 === 0) monthlyTick();
  checkAchievements(); save(); afterAction();
}
function dailyTick() {
  // proposals awarded
  S.props.filter(p => !p.submitted && S.day > p.opp.due).forEach(p => {
    if (p.progress >= 100) { p.submitted = true; p.chance = winChance(p.opp, p); S.stats.bids++; log(`${p.opp.title} auto-submitted on the due date.`); }
    else { log(`Missed the deadline on ${p.opp.title}. Proposal was only ${Math.round(p.progress)}% done.`, 'bad'); p.dead = true; }
  });
  S.props = S.props.filter(p => !p.dead);
  S.props.filter(p => p.submitted && S.day >= p.awardDay).forEach(p => { award(p); p.done = true; });
  S.props = S.props.filter(p => !p.done);
  // expire opportunities
  S.opps = S.opps.filter(o => o.due > S.day);
  // passive discovery
  const bd = wsCount('bd');
  const chance = 0.18 + bd * 0.35;
  let found = 0;
  for (let k = 0; k < 1 + Math.floor(bd); k++) if (Math.random() < chance) { S.opps.push(genOpp()); found++; }
  if (found && bd > 0) log(`Your BD team surfaced ${found} new bid${found > 1 ? 's' : ''}.`);
  if (bd > 0) { const ag = pick(AGENCIES).id; S.relations[ag] = clamp(S.relations[ag] + bd * 1.5, 0, 100); }
  if (S.opps.length > 30) S.opps = S.opps.slice(-30);
  // proposal team
  const pw = S.employees.filter(e => e.assign === 'prop');
  const open = S.props.filter(p => !p.submitted);
  if (pw.length && open.length) {
    const out = wsCount('prop'), avgSk = pw.reduce((a, e) => a + e.skill, 0) / pw.length;
    open.forEach(p => addPropWork(p, out * 10 / open.length / p.opp.effort * 100, 30 + avgSk * 6.5 + rnd(-5, 5)));
    open.filter(p => p.progress >= 100 && p.autoSubmit !== false).forEach(p => { if (!p.submitted) { p.submitted = true; p.chance = winChance(p.opp, p); S.stats.bids++; log(`Your proposal team submitted ${p.opp.title}.`, 'good'); } });
  }
  // morale and attrition
  const hr = wsCount('hr'), ops = wsCount('ops');
  const needOps = S.employees.length > 25 && ops < S.employees.length / 40;
  S.employees.forEach(e => {
    let target = 68 + hr * 3 + (S.office === 'floor' || S.office === 'hq' ? 4 : 0) - (needOps ? 12 : 0) - (e.assign === 'bench' ? 6 : 0);
    if (e.mode === 'remote' && e.wantsMode === 'onsite') target -= 6;
    e.morale = clamp(e.morale + (target - e.morale) * 0.04 + rnd(-1.5, 1.5), 0, 100);
    if (e.morale < 30 && Math.random() < 0.03) { e.quit = true; log(`${e.name} (${titleOf(e)}) resigned. Morale was ${Math.round(e.morale)}.`, 'bad'); }
  });
  S.employees = S.employees.filter(e => !e.quit);
  if (S.day % 7 === 0) refreshCandidates();
  if (ttm(S) >= 2000000 && S.acqTargets.length < 4 && Math.random() < 0.1) S.acqTargets.push(genAcqTarget());
}
function contractCoverage(c) {
  const req = c.lcats.reduce((a, l) => a + l.n, 0);
  const fns = c.lcats.map(l => l.fn);
  let have = c.selfDays / 20;
  let skill = c.selfDays ? (S.player.skills.tech + S.player.skills.lead) / 2 : 0, w = c.selfDays ? c.selfDays / 20 : 0;
  S.employees.filter(e => e.assign === 'c:' + c.id).forEach(e => {
    const f = fns.includes(e.fn) ? 1 : 0.5; have += f; skill += e.skill * f; w += f;
  });
  return { req, have, cov: Math.min(1, have / req), skill: w ? skill / w : 0 };
}
function monthlyTick() {
  let rev = 0;
  const month = Math.floor((S.day - 2) / 30) + 1;
  S.contracts.forEach(c => {
    const k = contractCoverage(c);
    const r = c.annual / 12 * k.cov; rev += r;
    if (c.monthsDone === 0 && c.months > 2) { c.monthsDone++; c.selfDays = 0; return; } // transition month: no rating yet
    let score = 1 + k.cov * 3 + (k.skill - 4) * 0.25 + wsCount('contracts') * 0.15 + (S.employees.some(e => e.fn === 'pm' && e.assign === 'c:' + c.id) ? 0.3 : 0);
    score = clamp(Math.round(score), 1, 5);
    c.cpars.push(score); c.monthsDone++; c.selfDays = 0;
    c.avgCpars = c.cpars.reduce((a, b) => a + b, 0) / c.cpars.length;
    if (score === 5) S.stats.exceptional++;
    if (score >= 4) S.rep = clamp(S.rep + 1, 0, 100);
    if (score <= 2) { S.rep = clamp(S.rep - 2, 0, 100); log(`${c.title} rated ${CPARS[score]}. The CO is unhappy with staffing.`, 'bad'); }
    if (score <= 1) {
      c.badMonths = (c.badMonths || 0) + 1;
      if (c.badMonths >= 2) {
        c.terminated = true; S.rep = clamp(S.rep - 8, 0, 100);
        S.pastPerf.push({ title: c.title + ' (terminated)', agency: c.agency, rating: 1, bad: true });
        S.relations[c.agency] = clamp(S.relations[c.agency] - 25, 0, 100);
        log(`${agency(c.agency).name} terminated ${c.title} for default. That will follow you.`, 'bad');
        showEvent('Contract terminated', `${agency(c.agency).name} terminated ${c.title} after two months of unacceptable performance. Your reputation and relationship with them took a serious hit.`);
      } else showEvent('Cure notice', `${agency(c.agency).name} sent a cure notice on ${c.title}: it is badly understaffed. Fix staffing this month or the contract will be terminated.`);
    } else c.badMonths = 0;
  });
  S.contracts.filter(c => c.terminated).forEach(c => S.employees.filter(e => e.assign === 'c:' + c.id).forEach(e => e.assign = 'bench'));
  S.contracts = S.contracts.filter(c => !c.terminated);
  // finished contracts
  S.contracts.filter(c => c.monthsDone >= c.months).forEach(c => {
    S.pastPerf.push({ title: c.title, agency: c.agency, rating: Math.round(c.avgCpars) });
    log(`${c.title} completed with an average ${CPARS[Math.round(c.avgCpars)]} rating. It now counts as past performance.`, 'good');
    S.employees.filter(e => e.assign === 'c:' + c.id).forEach(e => e.assign = 'bench');
    if (c.tier !== 'micro' && c.avgCpars >= 3) { const o = genOpp(c.tier); Object.assign(o, { title: c.title + ' (recompete)', agency: c.agency, value: c.annual, lcats: c.lcats, recompete: true, due: S.day + 30 }); S.opps.push(o); }
  });
  S.contracts = S.contracts.filter(c => c.monthsDone < c.months);
  const fringe = 1.32 - indirectBonus();
  const payroll = S.employees.reduce((a, e) => a + e.salary / 12, 0) * fringe;
  const rent = office().rent;
  const overhead = 450 + S.employees.length * 180 + (S.registered ? 50 : 0);
  const cost = payroll + rent + overhead;
  const collected = S.ar || 0; S.ar = Math.round(rev);
  S.cash += collected - cost;
  S.revHistory.push({ m: month, rev: Math.round(rev), cost: Math.round(cost), cash: Math.round(S.cash), heads: S.employees.length });
  log(`Month ${month} closed: billed ${money(rev)} (paid next month), collected ${money(collected)}, payroll ${money(payroll)}, rent ${money(rent)}, overhead ${money(overhead)}. Cash ${money(S.cash)}.`, collected - cost >= 0 ? 'good' : 'bad');
  if (S.cash < 0) {
    const interest = Math.round(-S.cash * 0.01); S.cash -= interest;
    log(`Line of credit: ${money(-S.cash)} drawn of ${money(creditLimit())}. Interest this month ${money(interest)}.`, 'bad');
    if (S.cash < -creditLimit()) {
      S.debtMonths = (S.debtMonths || 0) + 1;
      if (S.debtMonths >= 2) { S.gameOver = true; showEvent('Out of business', `After ${month} months, ${S.player.company} blew through its credit line twice in a row and the bank called the loan. Start a new game from the menu.`); return; }
      showEvent('Credit line maxed', `You owe ${money(-S.cash)}, over your ${money(creditLimit())} limit. Another month like this and the bank calls the loan. Cut payroll, move to a cheaper office, or win work.`);
    } else S.debtMonths = 0;
  } else S.debtMonths = 0;
}
const CPARS = ['', 'Unsatisfactory', 'Marginal', 'Satisfactory', 'Very Good', 'Exceptional'];

function checkAchievements() {
  ACHIEVEMENTS.forEach(a => {
    if (!S.achievements[a.id] && a.test(S)) {
      S.achievements[a.id] = S.day; S.rep = clamp(S.rep + 1, 0, 100);
      log(`Achievement unlocked: ${a.name}.`, 'big'); toast(`Achievement: ${a.name}`, 'ach');
    }
  });
}
