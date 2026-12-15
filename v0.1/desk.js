// GovCon Tycoon: desk mode (the workstation)
const APPS = [
  { id: 'dash', name: 'Dashboard', ic: 'M3 13h8V3H3zm0 8h8v-6H3zm10 0h8V11h-8zm0-18v6h8V3z' },
  { id: 'opps', name: 'Opportunities', ic: 'M10 2a8 8 0 105.3 14l5.4 5.3 1.4-1.4-5.3-5.4A8 8 0 0010 2zm0 2a6 6 0 110 12 6 6 0 010-12z' },
  { id: 'props', name: 'Proposals', ic: 'M6 2h9l5 5v15H6zm8 1.5V8h4.5M9 12h8M9 16h8' },
  { id: 'contracts', name: 'Contracts', ic: 'M4 4h16v16H4zM8 9h8M8 13h8M8 17h5' },
  { id: 'team', name: 'Team', ic: 'M9 11a4 4 0 100-8 4 4 0 000 8zm8 0a3 3 0 100-6 3 3 0 000 6zM1 21c0-4 4-7 8-7s8 3 8 7zm16 0c0-2-1-4-2.5-5.5C19 15 23 17 23 21z' },
  { id: 'hire', name: 'Hiring', ic: 'M15 12a4 4 0 100-8 4 4 0 000 8zM7 21c0-4 4-7 8-7s8 3 8 7zM5 8V5H3v3H0v2h3v3h2v-3h3V8z' },
  { id: 'office', name: 'Office', ic: 'M3 21V5l9-3 9 3v16h-7v-5h-4v5zM7 8h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2zM7 12h2v2H7zm8 0h2v2h-2z' },
  { id: 'acq', name: 'Acquisitions', ic: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z' },
  { id: 'me', name: 'Founder', ic: 'M12 12a5 5 0 100-10 5 5 0 000 10zm-9 10c0-5 4-8 9-8s9 3 9 8z' },
  { id: 'ach', name: 'Achievements', ic: 'M7 2h10v3h4c0 4-2 7-5 7.5A5 5 0 0113 15v3h4v3H7v-3h4v-3a5 5 0 01-3-2.5C5 12 3 9 3 5h4z' },
  { id: 'log', name: 'Activity log', ic: 'M4 4h16v2H4zm0 5h16v2H4zm0 5h10v2H4zm0 5h16v2H4z' },
];
let APP = 'dash';
const svgIc = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

function renderDock() {
  document.getElementById('dock').innerHTML = APPS.map(a => {
    let badge = '';
    if (a.id === 'opps') badge = S.opps.length;
    if (a.id === 'props') badge = S.props.filter(p => !p.submitted).length || '';
    if (a.id === 'acq' && ttm(S) < 2000000) return `<button class="app locked" data-act="app" data-id="${a.id}" title="Unlocks at $2M trailing revenue">${svgIc(a.ic)}<span>${a.name}</span></button>`;
    return `<button class="app${APP === a.id ? ' on' : ''}" data-act="app" data-id="${a.id}">${svgIc(a.ic)}<span>${a.name}</span>${badge ? `<b>${badge}</b>` : ''}</button>`;
  }).join('');
}
function renderDesk() {
  renderDock();
  const el = document.getElementById('pane');
  el.innerHTML = (VIEWS[APP] || VIEWS.dash)();
  el.querySelectorAll('canvas[data-look]').forEach(cv => { const e = S.employees.find(x => x.id === cv.dataset.look) || S.candidates.find(x => x.id === cv.dataset.look); drawAvatarCanvas(cv, cv.dataset.look === 'me' ? S.player.look : e.look, { bg: cv.dataset.bg }); });
}
const kpi = (label, val, note, cls) => `<div class="kpi ${cls || ''}"><span>${label}</span><strong>${val}</strong>${note ? `<small>${note}</small>` : ''}</div>`;
const tag = (t, cls) => `<i class="tag ${cls || ''}">${esc(t)}</i>`;
const btn = (label, act, id, cls, dis) => `<button class="btn ${cls || ''}" data-act="${act}" ${id !== undefined ? `data-id="${id}"` : ''} ${dis ? 'disabled' : ''}>${label}</button>`;
function burn() { return S.employees.reduce((a, e) => a + e.salary / 12, 0) * (1.32 - indirectBonus()) + office().rent + 450 + S.employees.length * 180; }
function monthlyRev() { return S.contracts.reduce((a, c) => a + c.annual / 12 * contractCoverage(c).cov, 0); }
function chanceCls(c) { return c >= 45 ? 'good' : c >= 20 ? 'mid' : 'bad'; }
function oppMeta(o) {
  return `${tag(TIERS[o.tier].name)} ${tag(o.setAside === 'F&O' ? 'Full and open' : o.setAside, eligibleSetAside(o.setAside) ? '' : 'bad')} ${o.reqClear ? tag('Clearance', S.player.clearance === 'None' ? 'bad' : '') : ''} ${o.recompete ? tag('Recompete', 'good') : ''}`;
}

const VIEWS = {
  dash() {
    const hist = S.revHistory.slice(-12);
    const max = Math.max(1, ...hist.map(m => Math.max(m.rev, m.cost)));
    const chart = hist.length ? `<div class="bars">${hist.map(m => `<div class="bar" title="Month ${m.m}: revenue ${money(m.rev)}, costs ${money(m.cost)}"><i class="rev" style="height:${m.rev / max * 100}%"></i><i class="cost" style="height:${m.cost / max * 100}%"></i><em>M${m.m}</em></div>`).join('')}</div><p class="legend"><i class="sw rev"></i>Revenue <i class="sw cost"></i>Costs</p>` : `<p class="empty">Your first month closes on ${dateLabel(31, { month: 'short', day: 'numeric' })}. Revenue and costs will chart here.</p>`;
    const due = S.props.filter(p => !p.submitted).sort((a, b) => a.opp.due - b.opp.due).slice(0, 4);
    const runway = burn() > monthlyRev() ? Math.max(0, S.cash / (burn() - monthlyRev())) : null;
    return `
      <header class="ph"><div><h1>${esc(S.player.company)}</h1><p>${dateLabel(S.day)} · Day ${S.day} · ${office().name}</p></div>
        <div class="ph-act">${btn('Scan SAM for bids', 'do', 'scan', 'pri')} ${S.registered ? '' : btn('Register in SAM', 'do', 'register', 'gold')}</div></header>
      <section class="kpis">
        ${kpi('Cash', moneyShort(S.cash), S.cash < 0 ? `Credit line ${moneyShort(-S.cash)} of ${moneyShort(creditLimit())}` : runway === null ? 'Cash positive' : `${runway.toFixed(1)} months runway`, S.cash < 0 ? 'neg' : '')}
        ${kpi('Revenue, last 12 months', moneyShort(ttm(S)), `${moneyShort(monthlyRev())} this month at current staffing`)}
        ${kpi('Reputation', Math.round(S.rep) + '/100', `${S.contacts} contacts`)}
        ${kpi('Past performance', pastPerfCount(), `${S.stats.wins} wins, ${S.stats.losses} losses`)}
        ${kpi('Headcount', S.employees.length + 1, `${seatsUsed()}/${office().seats} seats used`)}
        ${kpi('Monthly burn', moneyShort(burn()), 'Payroll, rent, overhead')}
        ${kpi('Invoices outstanding', moneyShort(S.ar || 0), 'Last month\'s billing, paid at next month end')}
      </section>
      <div class="cols">
        <section class="card"><h2>Revenue and costs by month</h2>${chart}</section>
        <section class="card"><h2>Deadlines</h2>${due.length ? due.map(p => `<div class="row"><div><b>${esc(p.opp.title)}</b><small>${agency(p.opp.agency).name} · due ${dateLabel(p.opp.due, { month: 'short', day: 'numeric' })}</small></div><div class="meter"><i style="width:${p.progress}%"></i></div></div>`).join('') : `<p class="empty">No open proposals. Pick a bid from Opportunities.</p>`}
          <h2 class="mt">Active contracts</h2>${S.contracts.length ? S.contracts.map(c => { const k = contractCoverage(c); return `<div class="row"><div><b>${esc(c.title)}</b><small>${valueLabel(c.annual, c.months)} · ${c.months - c.monthsDone} months left</small></div><span class="pill ${k.cov >= 0.9 ? 'good' : k.cov >= 0.5 ? 'mid' : 'bad'}">${Math.round(k.cov * 100)}% staffed</span></div>`; }).join('') : `<p class="empty">No contracts yet. Micro-purchases and subcontracts are the easiest first wins.</p>`}
        </section>
      </div>
      <section class="card"><h2>Recent activity</h2>${S.log.slice(0, 6).map(logRow).join('')}</section>`;
  },
  opps() {
    const list = [...S.opps].sort((a, b) => a.due - b.due);
    return `<header class="ph"><div><h1>Opportunities</h1><p>${list.length} open bids. Win chance assumes a balanced price and an average proposal.</p></div><div class="ph-act">${btn('Scan SAM (10 energy, 1h)', 'do', 'scan', 'pri')}</div></header>
      ${list.length ? `<div class="list">${list.map(o => {
        const ch = winChance(o, null), why = canBid(o);
        return `<article class="opp"><div class="opp-main"><h3>${esc(o.title)}</h3>
          <p class="sub">${agency(o.agency).name}${o.prime ? ` via ${esc(o.prime)}` : ''} · NAICS ${o.naics} · due ${dateLabel(o.due, { month: 'short', day: 'numeric' })} (${o.due - S.day} days)</p>
          <p>${oppMeta(o)}</p>
          <p class="sub">Needs ${o.lcats.map(l => `${l.n} FTE ${FUNCTIONS[l.fn].name.toLowerCase()}`).join(', ')}${o.reqPP ? ` · ${o.reqPP}+ past performance` : ''}</p></div>
          <div class="opp-side"><strong>${valueLabel(o.value, o.months).replace(/(\/yr| total)/, '<small>$1</small>')}<small> · ${o.months} mo</small></strong>
          <span class="chance ${chanceCls(ch)}">${ch}% win chance</span>
          ${why ? `<em class="why">${why}</em>` : btn('Bid on this', 'pursue', o.id, 'pri')}
          ${btn('Research agency (8 energy)', 'research', o.agency, 'ghost')}</div></article>`;
      }).join('')}</div>` : `<p class="empty big">No open bids. Scan SAM, go to an industry day at the Federal Center, or network at the coffee shop.</p>`}`;
  },
  props() {
    return `<header class="ph"><div><h1>Proposals</h1><p>Get each proposal to 100% before its due date, then submit. Higher quality means higher win chance.</p></div></header>
      ${S.props.length ? `<div class="list">${S.props.map(p => {
        const o = p.opp, ch = winChance(o, p);
        return `<article class="prop ${p.submitted ? 'sub' : ''}"><div class="folder">${tag(TIERS[o.tier].name)}<h3>${esc(o.title)}</h3><p class="sub">${agency(o.agency).name} · ${valueLabel(o.value, o.months)} · due ${dateLabel(o.due, { month: 'short', day: 'numeric' })}</p>
          ${p.submitted ? `<p class="stamp">Submitted</p><p class="sub">Award decision around ${dateLabel(p.awardDay, { month: 'short', day: 'numeric' })}. Locked-in win chance ${p.chance}%.</p>` : `
          <label class="lbl">Progress ${Math.round(p.progress)}%</label><div class="meter big"><i style="width:${p.progress}%"></i></div>
          <label class="lbl">Quality ${p.quality}/100</label><div class="meter big q"><i style="width:${p.quality}%"></i></div>
          <div class="seg">${['aggressive', 'balanced', 'premium'].map(x => `<button class="${p.price === x ? 'on' : ''}" data-act="price" data-id="${p.id}" data-v="${x}">${x[0].toUpperCase() + x.slice(1)} price</button>`).join('')}</div>
          <details class="bd"><summary>Win chance now <b class="${chanceCls(ch)}">${ch}%</b>, see why</summary>${winBreakdown(o, p).map(r => `<div><span>${esc(r[0])}</span><b>${r[1] > 0 ? '+' : ''}${r[1]}</b></div>`).join('')}<div class="tot"><span>Total (kept between 2 and 85)</span><b>${ch}%</b></div></details>
          <p class="sub"> Proposal library adds +${S.library || 0} quality. Aggressive pricing wins more but bills 10% less; premium bills 10% more.</p>
          <div class="acts">${btn('Write (20 energy, 3h)', 'write', p.id, 'pri')} ${btn('Submit', 'submit', p.id, 'gold', p.progress < 100)} ${btn('Drop', 'drop', p.id, 'ghost')}</div>`}</div></article>`;
      }).join('')}</div>` : `<p class="empty big">No proposals in progress. Choose a bid in Opportunities.</p>`}`;
  },
  contracts() {
    return `<header class="ph"><div><h1>Contracts</h1><p>Revenue each month is the annual value divided by 12, times how well the contract is staffed. Staffing and skill set your CPARS rating.</p></div></header>
      ${S.contracts.length ? `<div class="list">${S.contracts.map(c => {
        const k = contractCoverage(c), staff = S.employees.filter(e => e.assign === 'c:' + c.id);
        return `<article class="ctr"><div class="ctr-head"><div><h3>${esc(c.title)}</h3><p class="sub">${agency(c.agency).name}${c.prime ? ` via ${esc(c.prime)}` : ''} · ${valueLabel(c.annual, c.months)} · month ${c.monthsDone + 1} of ${c.months}</p></div>
          <div class="cp">${c.cpars.length ? `<span class="pill ${c.avgCpars >= 4 ? 'good' : c.avgCpars >= 3 ? 'mid' : 'bad'}">CPARS ${CPARS[Math.round(c.avgCpars)]}</span>` : '<span class="pill">First rating at month end</span>'}</div></div>
          <div class="cov"><div><label class="lbl">Staffing ${k.have.toFixed(1)} of ${k.req} FTE</label><div class="meter big"><i style="width:${k.cov * 100}%"></i></div></div><strong>${money(c.annual / 12 * k.cov)}<small> this month</small></strong></div>
          <p class="sub">Needs ${c.lcats.map(l => `${l.n} ${FUNCTIONS[l.fn].name.toLowerCase()}`).join(' and ')}. You have delivered ${c.selfDays} founder day${c.selfDays === 1 ? '' : 's'} this month (20 days = 1 FTE).</p>
          <div class="chips">${staff.map(e => `<span class="chip">${esc(e.name)} · ${esc(titleOf(e))}</span>`).join('') || '<span class="sub">No employees assigned. Assign people from the Team app.</span>'}</div>
          <div class="acts">${btn('Deliver work yourself (25 energy, 4h)', 'deliver', c.id, 'pri')}</div></article>`;
      }).join('')}</div>` : `<p class="empty big">No contracts yet. Win a bid first.</p>`}
      ${S.pastPerf.length ? `<section class="card"><h2>Past performance</h2>${S.pastPerf.map(p => `<div class="row"><div><b>${esc(p.title)}</b><small>${agency(p.agency).name}</small></div><span class="pill">${CPARS[p.rating]}</span></div>`).join('')}</section>` : ''}`;
  },
  team() {
    const opts = e => {
      const ws = Object.entries(WORKSTREAMS).map(([k, v]) => `<option value="${k}" ${e.assign === k ? 'selected' : ''}>${v.name}</option>`).join('');
      const cs = S.contracts.map(c => `<option value="c:${c.id}" ${e.assign === 'c:' + c.id ? 'selected' : ''}>Contract: ${esc(c.title)}</option>`).join('');
      return ws + cs;
    };
    const counts = Object.keys(WORKSTREAMS).map(k => ({ k, n: S.employees.filter(e => e.assign === k).length })).filter(x => x.n);
    return `<header class="ph"><div><h1>Team</h1><p>${S.employees.length} employees · payroll ${money(S.employees.reduce((a, e) => a + e.salary, 0))} a year before fringe.</p></div><div class="ph-act">${btn('Open hiring market', 'app', 'hire', 'pri')}</div></header>
      ${counts.length ? `<div class="wsum">${counts.map(x => `<span><b>${x.n}</b> ${WORKSTREAMS[x.k].name}</span>`).join('')}</div>` : ''}
      ${S.employees.length ? `<div class="table"><div class="tr th"><span></span><span>Person</span><span>Skill</span><span>Morale</span><span>Work mode</span><span>Assignment</span><span></span></div>
      ${S.employees.map(e => `<div class="tr"><canvas width="44" height="44" data-look="${e.id}" class="av"></canvas>
        <span><b>${esc(e.name)}</b><small>${esc(titleOf(e))} · ${money(e.salary)}${e.clearance !== 'None' ? ' · ' + e.clearance : ''}</small></span>
        <span>${e.skill}/10</span><span><i class="mood" style="--m:${e.morale}"></i>${Math.round(e.morale)}</span>
        <span><select data-act="mode" data-id="${e.id}">${['remote', 'hybrid', 'onsite'].map(m => `<option ${e.mode === m ? 'selected' : ''} value="${m}">${m === 'onsite' ? 'On-site' : m[0].toUpperCase() + m.slice(1)}</option>`).join('')}</select></span>
        <span><select data-act="assign" data-id="${e.id}">${opts(e)}</select></span>
        <span>${btn('Let go', 'fire', e.id, 'ghost sm')}</span></div>`).join('')}</div>` : `<p class="empty big">It is just you for now. Hire when you have work to staff or cash to invest.</p>`}
      <section class="card"><h2>Workstreams</h2><div class="wsgrid">${Object.entries(WORKSTREAMS).map(([k, v]) => `<div><b>${v.name}</b><small>${v.desc}</small></div>`).join('')}</div></section>`;
  },
  hire() {
    const o = office(), free = o.seats - seatsUsed();
    return `<header class="ph"><div><h1>Hiring market</h1><p>New candidates every week. Without a recruiter on staff you pay an agency 20% of salary per hire; with one it drops to 5%. Seats free: ${free} of ${o.seats}${o.seats === 0 ? ' (home office, remote hires only)' : ''}. Assign Recruiting staff for more and better candidates.</p></div></header>
      <div class="cands">${S.candidates.map(c => {
        const L = levelOf(c.level), locked = S.rep < L.rep;
        return `<article class="cand ${locked ? 'locked' : ''}"><canvas width="64" height="64" data-look="${c.id}" class="av big"></canvas>
          <div><h3>${esc(c.name)}${c.met ? ' ' + tag('Met in person', 'good') : ''}</h3><p class="sub">${esc(titleOf(c))}</p>
          <p>${tag(L.name)} ${tag(FUNCTIONS[c.fn].name)} ${c.clearance !== 'None' ? tag(c.clearance, 'good') : ''} ${tag('Wants ' + (c.wantsMode === 'any' ? 'any mode' : c.wantsMode))}</p>
          <p class="sal">${money(c.salary)} <small>skill ${c.skill}/10 · ${L.out}x output${hireFee(c) ? ` · ${moneyShort(hireFee(c))} placement fee` : ''}</small></p>
          ${locked ? `<em class="why">Wants a company with reputation ${L.rep}+</em>` : `<div class="acts">${btn('Hire remote', 'hire', c.id + '|remote', 'pri sm')} ${btn('Hybrid', 'hire', c.id + '|hybrid', 'sm', free <= 0)} ${btn('On-site', 'hire', c.id + '|onsite', 'sm', free <= 0)}</div>`}</div></article>`;
      }).join('')}</div>
      <section class="card"><h2>Pay bands by level</h2><p class="sub">Base before the function multiplier (engineering and cyber 1.15x, legal 1.25x, admin 0.75x) and clearance premium (Secret +10%, TS/SCI +25%).</p>
      <div class="bands">${LEVELS.map(l => `<div><span>${l.name}</span><i style="margin-left:${l.min / 4500}%;width:${Math.max(1.2, (l.max - l.min) / 4500)}%"></i><small>${moneyShort(l.min)}${l.max !== l.min ? '–' + moneyShort(l.max) : ''}</small></div>`).join('')}</div></section>`;
  },
  office() {
    return `<header class="ph"><div><h1>Office</h1><p>On-site and hybrid employees need a seat. Moving costs two months of rent as a deposit. Walk over to Ballston Tower in World mode to visit your office.</p></div></header>
      <div class="offices">${OFFICES.map(o => `<article class="off ${S.office === o.id ? 'on' : ''}"><div class="off-pic off-${o.id}"></div><h3>${o.name}</h3><p class="sub">${o.desc}</p><p><b>${o.rent ? money(o.rent) + '/month' : 'Free'}</b> · ${o.seats} seats</p>
        ${S.office === o.id ? '<span class="pill good">Current office</span>' : btn(o.rent ? `Lease (${money(o.rent * 2)} deposit)` : 'Move back home', 'lease', o.id, 'pri')}</article>`).join('')}</div>`;
  },
  acq() {
    if (ttm(S) < 2000000) return `<header class="ph"><div><h1>Acquisitions</h1><p>Locked until your trailing 12-month revenue reaches $2M. You are at ${moneyShort(ttm(S))}.</p></div></header>`;
    return `<header class="ph"><div><h1>Acquisitions</h1><p>Buying a firm brings its people, a contract and past performance at once. New targets appear over time.</p></div></header>
      ${S.acqTargets.length ? `<div class="list">${S.acqTargets.map(t => `<article class="opp"><div class="opp-main"><h3>${esc(t.name)}</h3><p class="sub">${t.size} employees · ${FUNCTIONS[t.domain].name} · mostly ${agency(t.agency).name}</p><p>${t.cert ? tag(t.cert, 'good') : ''}</p></div>
        <div class="opp-side"><strong>${moneyShort(t.price)}<small> asking</small></strong><span class="sub">${moneyShort(t.rev)} revenue · ${(t.price / t.rev).toFixed(2)}x</span>${btn('Acquire', 'acquire', t.id, 'gold', S.cash < t.price)}</div></article>`).join('')}</div>` : '<p class="empty big">No firms for sale right now. Brokers call every couple of weeks.</p>'}`;
  },
  me() {
    const p = S.player, bg = BACKGROUNDS.find(b => b.id === p.bg);
    return `<header class="ph"><div><h1>${esc(p.name)}</h1><p>Founder and CEO · ${bg.name} background · clearance ${p.clearance}${p.sdvosb ? ' · SDVOSB' : ''}${p.wosb ? ' · WOSB' : ''}</p></div></header>
      <div class="cols"><section class="card me"><canvas width="160" height="200" data-look="me" class="portrait"></canvas>
        <div><h2>Skills</h2>${Object.keys(SKILL_NAMES).map(k => `<div class="skill"><span>${SKILL_NAMES[k]}</span><div class="pips">${Array.from({ length: 10 }, (_, i) => `<i class="${i < p.skills[k] ? 'on' : ''}"></i>`).join('')}</div><small>${Math.round(p.xp[k])}/${p.skills[k] * 30} XP</small></div>`).join('')}
        <p class="sub">Perk: ${bg.perk}.</p><p class="sub">Fitness ${S.fitness} · max energy ${S.maxEnergy} · ${S.stats.workouts} workouts</p></div></section>
      <section class="card"><h2>Things you can do from your desk</h2>
        <div class="acts col">
        ${S.registered ? '' : btn('Register in SAM (20 energy, 3h)', 'do', 'register', 'gold')}
        ${btn('Post on LinkedIn (10 energy, 1h)', 'do', 'linkedin')}
        ${btn('Do the bookkeeping (8 energy, 1h)', 'do', 'books')}
        ${Object.keys(SKILL_NAMES).map(k => btn(`Course: ${SKILL_NAMES[k]} ($300, 15 energy, 2h)`, 'course', k)).join('')}
        </div><p class="sub">Out in the world: the gym raises max energy, the coffee shop is for networking and coffee, the Federal Center hosts industry days on weekdays.</p></section></div>`;
  },
  ach() {
    const n = Object.keys(S.achievements).length;
    return `<header class="ph"><div><h1>Achievements</h1><p>${n} of ${ACHIEVEMENTS.length} unlocked. Each one adds a point of reputation.</p></div></header>
      <div class="achs">${ACHIEVEMENTS.map(a => `<article class="ach ${S.achievements[a.id] ? 'on' : ''}"><div class="medal">${svgIc(APPS[9].ic)}</div><div><h3>${a.name}</h3><p class="sub">${a.how}${S.achievements[a.id] ? ` · unlocked ${dateLabel(S.achievements[a.id], { month: 'short', day: 'numeric', year: 'numeric' })}` : ''}</p></div></article>`).join('')}</div>`;
  },
  log() { return `<header class="ph"><div><h1>Activity log</h1></div></header><section class="card">${S.log.map(logRow).join('')}</section>`; },
};
function logRow(l) { return `<div class="log ${l.kind}"><time>${dateLabel(l.day, { month: 'short', day: 'numeric' })}</time><p>${esc(l.text)}</p></div>`; }

function onDeskClick(ev) {
  const b = ev.target.closest('[data-act]'); if (!b || b.tagName === 'SELECT') return;
  const id = b.dataset.id, a = b.dataset.act;
  switch (a) {
    case 'app': APP = id; renderDesk(); document.getElementById('pane').scrollTop = 0; break;
    case 'do': doAction(id); break;
    case 'research': doAction('research', id); break;
    case 'pursue': pursue(id); break;
    case 'write': doAction('writeProp', id); break;
    case 'submit': submitProp(id); break;
    case 'drop': dropProp(id); break;
    case 'price': { const p = S.props.find(x => x.id === id); if (p) { p.price = b.dataset.v; afterAction(); } break; }
    case 'deliver': doAction('deliver', id); break;
    case 'hire': { const [cid, m] = id.split('|'); hire(cid, m); break; }
    case 'fire': fire(id); break;
    case 'lease': leaseOffice(id); break;
    case 'acquire': acquire(id); break;
    case 'course': doAction('course', id); break;
  }
}
function onDeskChange(ev) {
  const s = ev.target; if (!s.dataset.act) return;
  if (s.dataset.act === 'assign') setAssign(s.dataset.id, s.value);
  if (s.dataset.act === 'mode') setMode(s.dataset.id, s.value);
}
