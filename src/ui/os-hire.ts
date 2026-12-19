// @ts-nocheck
// The hiring menu and the Leadership tab in People.
// - Hiring: pick a department on the left, then a function; positions are grouped by tier with level, pay band,
//   one line on what they do and whether they work on their own. A row opens the full brief and the requisition
//   form. Search and filters (level, works on their own, remote-friendly) narrow the list. Locked levels say
//   exactly what they need. Position types: corporate, contract seat (staffing awarded work) and proposal position
//   (a contingent hire named in a bid). Open requisitions, the talent bench and people you have met are sub-views.
// - Leadership: your executives, what they do to the people under them, their profiles as far as you know them,
//   decisions they bring you, and who reports to you.
// Company actions go through data-act="hx" (hireAct below), run by onDeskClick in desk.ts.
import * as A from '../api';
import { UI } from './hooks';
import { briefHTML, roleCss } from './roleui';
import { staffPlan } from './desk';
const { G, money, moneyShort, FUNCTIONS, LEVELS, BALANCE, dateLabel } = A as any;
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = d => dateLabel(d, { month: 'short', day: 'numeric' });
const LV = A.LEVEL_IDS, lvi = l => LV.indexOf(l);
const btn = (label, cmd, arg, cls = '', dis = false, extra = '') => `<button class="btn ${cls}" data-act="hx" data-id="${esc(cmd + '|' + (arg ?? ''))}" ${dis ? 'disabled' : ''} ${extra}>${label}</button>`;
const k = v => v >= 1e6 ? '$' + (v / 1e6).toFixed(1) + 'M' : '$' + Math.round(v / 1000) + 'k';

// ---------- state ----------
const H = { fire: '', view: 'pos', type: 'corp', dept: '', fn: '', q: '', lv: '', own: false, remote: false, open: '', ctr: '', prop: '', f: null as any };
const TIERS = [
  { id: 'exec', name: 'Executive', lv: ['c'], what: 'Runs a whole function and reports to you.' },
  { id: 'senior', name: 'Senior leadership', lv: ['svp', 'vp'], what: 'Runs a large part of a function and its leaders.' },
  { id: 'mgmt', name: 'Management', lv: ['director', 'manager'], what: 'Runs a team and hands work to it.' },
  { id: 'ic', name: 'Individual contributors', lv: ['senior', 'mid'], what: 'Does the work and runs their own day.' },
  { id: 'early', name: 'Early career', lv: ['junior', 'intern'], what: 'Learns on the job. Needs someone mid-level or above to hand them work.' },
];
const ownWork = lv => lvi(lv) >= 2;
const remoteOk = p => { const r = A.ROLE[A.roleIdFor(p.fn, p.level, p.title)]; return !(r && (r.fx['a.tidy'] || r.fx['a.upkeep'])) && p.fn !== 'fso'; };
const oneLine = t => String(t || '').split(/(?<=\.)\s/)[0];
function payBand(fn, level) { const L = A.levelOf(level), m = FUNCTIONS && A.FN_PAY_MULT[fn] * A.execPayFactor(level); return [Math.round(L.min * m / 1000) * 1000, Math.round(L.max * m / 1000) * 1000]; }
const bandTxt = (fn, level) => { const [a, b] = payBand(fn, level); return a === b ? k(a) : `${k(a)} to ${k(b)}`; };

/** Functions a position type can hire for: contract seats and proposal positions only list the skills the work needs. */
function typeFns() {
  const S = G.S;
  if (H.type === 'contract') { const c = S.contracts.find(x => x.id === H.ctr && !x.terminated); return c ? [...new Set(c.lcats.map(l => l.fn))] : []; }
  if (H.type === 'proposal') { const p = S.props.find(x => x.id === H.prop && !x.submitted); return p ? [...new Set(p.opp.lcats.map(l => l.fn))] : []; }
  return null;
}
/** Short forms people search by: CFO, CISO, SVP, VP, GC, PM. */
const SMALL = new Set(['of', 'and', 'the', 'for', 'to', 'in']);
const acro = (title, q) => { if (!/^[a-z]{2,5}$/.test(q)) return false; const a = title.split(/[\s-]+/).filter(w => w && !SMALL.has(w.toLowerCase())).map(w => w[0].toLowerCase()).join(''); return a === q || (q.length >= 3 && a.startsWith(q)) || (q.length >= 2 && a.includes(q) && /^s?vp$/.test(q)); };
function positions() {
  const q = H.q.trim().toLowerCase(), fns = typeFns(), D = A.DEPARTMENTS.find(d => d.id === H.dept);
  return A.POSITIONS.filter(p => {
    if (fns && !fns.includes(p.fn)) return false;
    if (fns && lvi(p.level) > lvi('manager')) return false; // contract seats and proposal positions are the people who do the work
    if (!fns && !q) { if (H.fn && p.fn !== H.fn) return false; if (!H.fn && D && !D.fns.includes(p.fn)) return false; }
    if (H.lv && p.level !== H.lv) return false;
    if (H.own && !ownWork(p.level)) return false;
    if (H.remote && !remoteOk(p)) return false;
    if (q) { const r = A.ROLE[A.roleIdFor(p.fn, p.level, p.title)]; if (!(p.title.toLowerCase().includes(q) || acro(p.title, q) || FUNCTIONS[p.fn].name.toLowerCase().includes(q) || (r && (r.name.toLowerCase().includes(q) || r.does.toLowerCase().includes(q))))) return false; }
    return true;
  });
}
/** Who someone at this level in this function would report to, from today's org chart. */
function reportsTo(fn, level) {
  if (level === 'c') return 'You, the CEO';
  const S = G.S, O = A.org(), ws = H.type === 'contract' && H.ctr ? 'c:' + H.ctr : (FUNCTIONS[fn].ws === 'bench' && lvi(level) >= lvi('director') ? 'ops' : FUNCTIONS[fn].ws);
  const g = O.groups.get(ws) || [], r = lvi(level) * 10 + 5;
  const above = g.filter(e => lvi(e.level) * 10 + e.skill > r).sort((a, b) => (lvi(a.level) * 10 + a.skill) - (lvi(b.level) * 10 + b.skill))[0];
  if (above) return `${above.name}, ${A.titleOf(above)}`;
  const l = g[0], m = l && O.mgr.get(l.id), me = m && S.employees.find(e => e.id === m);
  if (me && lvi(me.level) > lvi(level)) return `${me.name}, ${A.titleOf(me)}`;
  return 'You, until you hire a leader above them';
}

// ---------- the hiring view ----------
function topNav() {
  const S = G.S, apps = S.reqs.reduce((a, r) => a + r.applicants.length, 0), tb = A.talentBench().length, met = S.candidates.length;
  const t = (id, label, n) => `<button class="hx-tab ${H.view === id ? 'on' : ''}" data-act="hx" data-id="view|${id}" aria-pressed="${H.view === id}">${label}${n ? ` <b>${n}</b>` : ''}</button>`;
  return `<nav class="hx-tabs" aria-label="Hiring views">${t('pos', 'Positions', 0)}${t('reqs', 'Open requisitions', S.reqs.length ? `${S.reqs.length} · ${apps} applied` : '')}${t('bench', 'Talent bench', tb)}${t('met', 'People you have met', met)}${t('metrics', 'Recruiting metrics', 0)}${t('pay', 'Pay bands', 0)}</nav>`;
}
function statStrip() {
  const S = G.S, o = A.office(), seats = A.totalSeats(), free = seats - A.seatsUsed(), load = A.hiringLoad(), bw = A.hiringBandwidth();
  const c = (label, v, cls = '') => `<span class="hx-stat ${cls}"><small>${label}</small><b>${v}</b></span>`;
  return `<div class="hx-stats">${c('Employees', S.employees.length)}${c('Reputation', Math.floor(S.rep))}${c('Desks free', seats ? `${free} of ${seats}` : 'remote only')}${c('New hires, 30 days', `${load} of ${bw}`, load >= bw ? 'bad' : '')}</div>`;
}
function cooBanner() {
  if (A.hasCOO()) return '';
  const st = A.cooState(); if (!A.cooNeeded() && !st.need) return '';
  return `<section class="hx-coo sm"><p><b>Hire a chief operating officer.</b> ${G.S.employees.filter(e => e.assign.startsWith('c:')).length} people bill on ${G.S.contracts.filter(c => !c.terminated).length} contracts, more than you can run yourself. ${st.slip ? `Every contract is losing ${st.slip.toFixed(2)} CPARS points until you do, more each month.` : 'From next month, every contract loses a little CPARS each month until you do.'}</p>${btn('See the COO position', 'coo', '', 'pri')}</section>`;
}
function typeBar() {
  const S = G.S, t = (id, label, note) => `<button class="hx-seg ${H.type === id ? 'on' : ''}" data-act="hx" data-id="type|${id}" aria-pressed="${H.type === id}"><b>${label}</b><small>${note}</small></button>`;
  let pick = '';
  if (H.type === 'contract') { const cs = S.contracts.filter(c => !c.terminated); pick = cs.length ? `<label class="hx-pick">Contract<select data-act="hxf" data-id="ctr">${cs.map(c => { const k2 = A.coverage(c); return `<option value="${c.id}" ${H.ctr === c.id ? 'selected' : ''}>${esc(c.title)} (${Math.round(k2.cov * 100)}% staffed)</option>`; }).join('')}</select></label>` : '<p class="sub">No active contracts. Win one first, or post corporate positions.</p>'; }
  if (H.type === 'proposal') { const ps = S.props.filter(p => !p.submitted); pick = ps.length ? `<label class="hx-pick">Proposal<select data-act="hxf" data-id="prop">${ps.map(p => `<option value="${p.id}" ${H.prop === p.id ? 'selected' : ''}>${esc(p.opp.title)} (due ${day(p.opp.due)})</option>`).join('')}</select></label>` : '<p class="sub">No proposals in writing. Start one in CRM, then name the people you would hire.</p>'; }
  return `<div class="hx-types" role="group" aria-label="Position type">${t('corp', 'Corporate', 'Your own teams and leaders')}${t('contract', 'Contract seat', 'Staff work you have won')}${t('proposal', 'Proposal position', 'Name a hire in a bid; they join if you win')}</div>${pick ? `<div class="hx-pickrow">${pick}</div>` : ''}`;
}
function filters() {
  return `<div class="hx-filters"><label class="hx-q">${'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 4a6.5 6.5 0 104.6 11.1L20 20"/></svg>'}<input id="hxq" type="search" placeholder="Search titles and roles: recruiter, controller, CISO..." value="${esc(H.q)}" autocomplete="off" spellcheck="false" aria-label="Search positions"></label>
    <label class="hx-sel">Level<select data-act="hxf" data-id="lv"><option value="">Any level</option>${LV.map(l => `<option value="${l}" ${H.lv === l ? 'selected' : ''}>${esc(A.LEVEL_TAG[l])}</option>`).join('')}</select></label>
    <label class="hx-chk"><input type="checkbox" data-act="hxf" data-id="own" ${H.own ? 'checked' : ''}> Works on their own</label>
    <label class="hx-chk"><input type="checkbox" data-act="hxf" data-id="remote" ${H.remote ? 'checked' : ''}> Remote-friendly</label></div>`;
}
function deptList() {
  const S = G.S, have = fn => S.employees.filter(e => e.fn === fn).length;
  return `<aside class="hx-depts" aria-label="Departments">${A.DEPARTMENTS.map(d => `<button class="hx-dept ${H.dept === d.id && !H.fn ? 'on' : ''}" data-act="hx" data-id="dept|${d.id}"><b>${esc(d.name)}</b><small>${d.fns.reduce((a, f) => a + have(f), 0)} on staff</small></button>
    ${d.fns.map(f => `<button class="hx-fn ${H.fn === f ? 'on' : ''}" data-act="hx" data-id="fn|${f}"><span>${esc(FUNCTIONS[f].name)}</span><small>${have(f) || ''}</small></button>`).join('')}`).join('')}</aside>`;
}
function rowHTML(p) {
  const r = A.ROLE[A.roleIdFor(p.fn, p.level, p.title)], lock = A.levelLock(p.fn, p.level, p.title), open = H.open === p.id;
  const own = ownWork(p.level), coo = A.isCOOTitle(p.fn, p.level, p.title) && !A.hasCOO();
  const hasReq = G.S.reqs.some(x => x.title === p.title && x.fn === p.fn);
  return `<div class="hx-row ${open ? 'open' : ''} ${lock ? 'locked' : ''} ${coo && !lock ? 'star' : ''}" data-pos="${p.id}">
    <button class="hx-main" data-act="hx" data-id="open|${p.id}" aria-expanded="${open}"><span class="hx-t"><b>${esc(p.title)}</b><i class="rtag lv">${esc(A.LEVEL_TAG[p.level])}</i>${coo && !lock ? '<i class="rtag hx-must">Needed now</i>' : ''}${hasReq ? '<i class="rtag on">Posted</i>' : ''}</span>
      <span class="hx-d">${esc(oneLine(r?.does))}</span>
      <span class="hx-m"><span>${bandTxt(p.fn, p.level)}</span><span class="${own ? 'g' : 'a'}">${own ? 'Works on their own' : 'Needs direction'}</span>${H.q || !H.fn ? `<span>${esc(FUNCTIONS[p.fn].name)}</span>` : ''}${remoteOk(p) ? '' : '<span>Comes in</span>'}</span></button>
    <span class="hx-go">${lock ? `<em class="hx-lock" title="${esc(lock)}">${esc(lock)}</em>` : btn(H.type === 'proposal' ? 'Name in the bid' : H.type === 'contract' ? 'Post seat' : 'Post requisition', 'form', p.id, open ? 'pri sm' : 'sm')}</span>
    ${open ? detailHTML(p, lock) : ''}</div>`;
}
function listHTML() {
  const ps = positions(), fns = typeFns();
  if (fns && !fns.length) return `<p class="empty">${H.type === 'contract' ? 'Pick a contract to see its seats.' : 'Pick a proposal to see the people it needs.'}</p>`;
  if (!ps.length) return `<p class="empty">Nothing matches. Clear the search or filters.</p>`;
  const head = H.q ? `<p class="hx-res">${ps.length} position${ps.length === 1 ? ' matches' : 's match'} "${esc(H.q)}" across every department.</p>` : fns ? `<p class="hx-res">${H.type === 'contract' ? 'Seats this contract needs' : 'People this bid needs'}: ${fns.map(f => esc(FUNCTIONS[f].name)).join(', ')}.</p>` : '';
  return head + TIERS.map(t => { const rows = ps.filter(p => t.lv.includes(p.level)); if (!rows.length) return '';
    return `<section class="hx-tier"><h3>${t.name}<small>${t.what} ${rows.length} title${rows.length === 1 ? '' : 's'}.</small></h3>${rows.map(rowHTML).join('')}</section>`; }).join('');
}
function formOf(p) {
  if (!H.f || H.f.pid !== p.id) { const S = G.S; H.f = { pid: p.id, clearance: 'None', mode: 'remote', posting: 'boards', salary: 0 }; }
  const f = H.f, mkt = A.marketPay(p.fn, p.level, f.clearance); if (!f.salary || f._k !== p.id + f.clearance) { f.salary = mkt; f._k = p.id + f.clearance; }
  return f;
}
function detailHTML(p, lock) {
  roleCss();
  const f = formOf(p), mkt = A.marketPay(p.fn, p.level, f.clearance), rate = A.reqRate({ fn: p.fn, level: p.level, clearance: f.clearance, mode: f.mode, salary: f.salary, posting: f.posting, applicants: [] });
  const sel = (key, opts) => `<select data-act="hxf" data-id="f.${key}">${opts.map(([v, l]) => `<option value="${v}" ${f[key] === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const bench = A.benchFor(p.fn).length, exec = A.isExecLevel(p.level);
  const ctx = H.type === 'contract' ? (G.S.contracts.find(c => c.id === H.ctr)?.title || '') : H.type === 'proposal' ? (G.S.props.find(x => x.id === H.prop)?.opp.title || '') : '';
  return `<div class="hx-detail">${briefHTML(p.fn, p.level, p.title)}
    <dl class="hx-dl"><dt>Reports to</dt><dd>${esc(reportsTo(p.fn, p.level))}</dd><dt>Pay band</dt><dd>${bandTxt(p.fn, p.level)} a year${['c', 'svp', 'vp'].includes(p.level) && A.execPayFactor(p.level) < 1 ? ` (a company your size pays executives ${Math.round(A.execPayFactor(p.level) * 100)}% of a big firm's rate)` : ''}</dd>
    ${exec ? `<dt>Profile</dt><dd>Executives have hidden traits: competence, integrity, ambition, loyalty and leadership style, and sometimes a red flag. Applicants show only hints. Interview them and check references before you offer.</dd>` : ''}
    ${ctx ? `<dt>${H.type === 'contract' ? 'Contract seat' : 'Proposal position'}</dt><dd>${H.type === 'contract' ? `Hired straight onto ${esc(ctx)}.` : `Applicants can sign a letter of commitment for ${esc(ctx)}. Each one named adds win chance. If you win, they join the new contract; if you lose, they stay on your talent bench.`}</dd>` : ''}
    ${(() => { const LV = ['intern', 'junior', 'mid', 'senior', 'manager', 'director', 'vp', 'svp', 'c'], want = LV.indexOf(p.level); const own = G.S.employees.filter(e => e.assign === 'bench' && !e.pre && e.fn === p.fn && Math.abs(LV.indexOf(e.level) - want) <= 1).sort((a, b) => b.skill - a.skill).slice(0, 3);
      return own.length ? `<dt>Already on your bench</dt><dd>Paid and not billing, so ${H.type === 'contract' ? 'staff them here' : 'put them to work'} before you hire.${own.map(e => `<div>${esc(e.name)} (${esc(A.titleOf(e))}, skill ${e.skill})${H.type === 'contract' && H.ctr ? ` ${btn('Staff here', 'staffown', e.id, 'sm ghost')}` : ''}</div>`).join('')}</dd>` : ''; })()}
    ${(() => { const up = G.S.employees.filter(e => e.fn === p.fn && e.ready != null && !e.cof && !A.promoBlock(e) && A.nextLevel(e.level, e.fn) === p.level).sort((a, b) => a.ready - b.ready).slice(0, 3);
      return up.length ? `<dt>Ready to step up</dt><dd>They have outgrown their level. Promoting from within is cheaper than an outside hire and a big morale lift.${up.map(e => `<div>${esc(e.name)} (${esc(A.titleOf(e))}, skill ${e.skill}, waiting ${Math.round((G.S.day - e.ready) / 30)} mo) ${btn('Promote', 'promoown', e.id, 'sm ghost')}</div>`).join('')}</dd>` : ''; })()}
    ${bench ? `<dt>Talent bench</dt><dd>${bench} ${FUNCTIONS[p.fn].name.toLowerCase()} candidate${bench === 1 ? '' : 's'} from lost bids: +${Math.round(A.benchBoost(p.fn) * 100)}% applicants, and they apply first.</dd>` : ''}</dl>
    ${lock ? `<p class="hx-lockline">Locked. ${esc(lock)}</p>` : `<div class="reqform hx-form">
      <label>Clearance${sel('clearance', [['None', 'None'], ['Secret', 'Secret'], ['TS/SCI', 'TS/SCI']])}</label>
      <label>Work mode${sel('mode', [['remote', 'Remote'], ['hybrid', 'Hybrid'], ['onsite', 'On-site']])}</label>
      <label>Posting${sel('posting', [['free', 'Company site and network'], ['boards', 'Job boards, $400 a month'], ['agency', 'Recruiting firm, 20% fee']])}</label>
      <label>Salary offered<input type="number" step="1000" min="20000" value="${f.salary}" data-act="hxf" data-id="f.salary"></label>
      <p class="payhint">Market for this role: ${money(mkt)}. About ${(rate * 7).toFixed(1)} applicants a week at this offer.</p>
      <div>${btn(H.type === 'proposal' ? 'Post proposal position' : H.type === 'contract' ? 'Post contract seat' : 'Post requisition', 'post', p.id, 'pri')}</div></div>`}</div>`;
}
function posView() {
  return `${cooBanner()}${typeBar()}${filters()}<div class="hx-body ${H.type === 'corp' && !H.q ? '' : 'solo'}">${H.type === 'corp' && !H.q ? deptList() : ''}<div class="hx-list" id="hx-list">${listHTML()}</div></div>`;
}
function profileHTML(a, mine = false) {
  const v = A.profileView(a); if (!v) return '';
  return `<div class="hx-prof"><ul>${v.rows.map(r => `<li class="${r.known ? 'k' : 'h'} ${r.bad ? 'bad' : ''}"><b>${esc(r.name)}</b>${r.known ? `<span>${esc(r.value)}</span>${r.hint ? `<small>${esc(r.hint)}</small>` : ''}` : `<span class="hint">Hint: ${esc(r.hint)}</span>`}</li>`).join('')}
    <li class="${v.flagKnown ? 'k' : 'h'} ${v.hasFlag ? 'bad' : ''}"><b>Red flags</b>${v.flagKnown ? `<span>${esc(v.flag)}</span>` : `<span class="hint">${mine ? 'Not known yet. Time, an audit or an HR investigation will tell.' : 'Not known. A reference check may turn something up.'}</span>`}</li></ul></div>`;
}
function applicantHTML(r, a) {
  const S = G.S, ac = Math.round(A.acceptChance(r, a) * 100), x = A.isExecLevel(a.level), v = x && A.profileView(a), hr = A.refChecker();
  const acts = [
    x ? (v.intDone ? '' : btn(`Interview (${A.EXEC_INT.e} energy)`, 'int', a.id, 'sm', !!S.busy)) : (a.known ? '' : `<button class="btn sm" data-act="interview" data-id="${r.id}:${a.id}" ${S.busy ? 'disabled' : ''}>Interview (${BALANCE.actions.interview.e} energy)</button>`),
    x && !v.refDone ? (v.refQueued ? '<span class="sub">References: in progress</span>' : hr ? btn(`${esc(hr.name.split(' ')[0])} checks references`, 'ref', a.id, 'sm', false, `title="Free. Takes about two days."`) + btn(`Call references (${A.EXEC_REF.e} energy)`, 'refme', a.id, 'sm ghost', !!S.busy) : btn(`Check references (${A.EXEC_REF.e} energy)`, 'refme', a.id, 'sm', !!S.busy)) : '',
    A.posType(r) === 'proposal' ? btn(a.commit ? 'Committed: undo' : 'Sign letter of commitment', 'commit', r.id + ':' + a.id, a.commit ? 'sm gold' : 'sm') : '',
    A.posType(r) === 'proposal' ? '' : a.counter ? `<span class="ctr-note">Countered: ${A.money(a.counter.pay)}${a.counter.sign ? ` + ${A.money(a.counter.sign)} sign-on` : ''}, ${a.counter.mode}, answer by ${day(a.counter.until)}</span> <button class="btn pri sm" data-act="ctake" data-id="${r.id}:${a.id}">Accept their terms</button> <button class="btn ghost sm" data-act="cpass" data-id="${r.id}:${a.id}">Pass</button>` : `<button class="btn pri sm" data-act="offer" data-id="${r.id}:${a.id}">Offer (${ac}% yes)</button>`,
    `<button class="btn ghost sm" data-os="open" data-v="web:rolodeck.web/p/p:${a.id}">Profile</button>`,
  ].filter(Boolean).join(' ');
  return `<div class="appl hx-appl"><canvas width="112" height="112" data-look="${a.id}" class="av big"></canvas><div><h4>${esc(a.name)}${a.bench ? ' <i class="rtag on">From your talent bench</i>' : ''}${a.commit ? ' <i class="rtag dl">Committed</i>' : ''}</h4>
    ${A.contactsText(a) ? `<p class="knows">Knows people at ${esc(A.contactsText(a))}</p>` : ''}<p>Skill ${A.skillGuess(a)}${a.known ? '' : ' (from resume)'} · asks ${money(a.ask)} · wants ${a.wantsMode === 'any' ? 'any mode' : a.wantsMode}${a.hub ? ' · lives in a HUBZone' : ''}</p>
    ${a.commit ? '<p class="sub">Waiting on the award.</p>' : `<p class="sub">Applied ${day(a.applied)}, moves on ${day(a.applied + BALANCE.people.applicantDays)}</p>`}
    ${x ? profileHTML(a) : ''}<div class="acts" style="margin-top:6px">${acts}</div></div></div>`;
}
function reqsView() {
  const S = G.S, rec = A.wsCount('recruit') >= 1;
  const kind = r => ({ corp: 'Corporate', contract: 'Contract seat', proposal: 'Proposal position' })[A.posType(r)];
  return `${staffPlan()}${S.reqs.length ? S.reqs.map(r => `<article class="req"><div class="req-head"><div><h3>${esc(A.titleOf(r))} <i class="rtag">${kind(r)}</i></h3><p class="sub">${money(r.salary)} · ${r.mode} · ${r.clearance === 'None' ? 'no clearance' : r.clearance} · ${{ free: 'company site', boards: 'job boards', agency: 'recruiting firm' }[r.posting]} · open since ${day(r.opened)} · about ${(A.reqRate(r) * 7).toFixed(1)} applicants a week${A.benchBoost(r.fn) ? ` (talent bench +${Math.round(A.benchBoost(r.fn) * 100)}%)` : ''}</p>
      ${r.forC ? `<p class="sub">For ${esc(S.contracts.find(c => c.id === r.forC)?.title || 'a finished contract')}.</p>` : r.forP ? `<p class="sub">Named in the bid for ${esc(r.forT)}. Committed people join if you win; everyone else goes to the talent bench if you lose.</p>` : ''}
      ${A.posType(r) === 'proposal' ? '' : A.isExecLevel(r.level) ? `<p class="sub">${rec ? 'Your recruiter screens applicants. ' : ''}You interview and make the offer yourself: this person will run part of your company.</p>` : rec ? `<p class="sub">${r.auto === false ? 'You are running this one yourself.' : 'Your recruiter screens applicants and makes offers to anyone rated 5 or better.'}</p>` : '<p class="sub">Hire a full-time recruiter and they will run requisitions for you.</p>'}</div>
      <span>${rec && A.posType(r) !== 'proposal' && !A.isExecLevel(r.level) ? `<button class="btn ghost sm" data-act="reqauto" data-id="${r.id}">${r.auto === false ? 'Let recruiter run it' : 'Run it myself'}</button>` : ''} <button class="btn ghost sm" data-act="reqclose" data-id="${r.id}">Close</button></span></div>
      ${r.applicants.length ? `<div class="apps">${r.applicants.slice(0, 12).map(a => applicantHTML(r, a)).join('')}</div>${r.applicants.length > 12 ? `<p class="sub">and ${r.applicants.length - 12} more applicants</p>` : ''}` : '<p class="empty">No applicants yet.</p>'}</article>`).join('') : '<p class="empty big">No open requisitions. Pick a position under Positions and post it.</p>'}`;
}
function benchView() {
  const L = A.talentBench();
  return `<section class="card"><h2>Talent bench</h2><p class="sub">Candidates you lined up for bids you lost stay on your radar for a year. Each one adds 30% more applicants to requisitions in the same skill (up to 90%), and they apply first when a similar job opens.</p>
    ${L.length ? `<table class="fin hx-tb"><thead><tr><th>Name</th><th>Skill</th><th>Level</th><th class="num">Rating</th><th>From the bid for</th><th>Since</th></tr></thead><tbody>${L.slice().reverse().map(b => `<tr><td><b>${esc(b.name)}</b></td><td>${esc(FUNCTIONS[b.fn].name)}</td><td>${esc(A.LEVEL_TAG[b.level])}</td><td class="num">${b.skill}/10</td><td>${esc(b.from)}</td><td>${day(b.d)}</td></tr>`).join('')}</tbody></table>` : '<p class="empty">Nobody yet. Post proposal positions on your bids: if a bid is lost, the people who applied stay here.</p>'}</section>`;
}
function metView() {
  const S = G.S, free = A.totalSeats() - A.seatsUsed();
  return `<section class="card"><h2>People you have met</h2>${S.candidates.length ? S.candidates.map(c => { const lk = A.levelLock(c.fn, c.level, c.title); return `<div class="row"><div><b>${esc(c.name)}</b><small>${esc(A.titleOf(c))} · skill ${c.skill} · ${money(c.salary)}${A.contactsText(c) ? ` · knows people at ${esc(A.contactsText(c))}` : ''}${lk ? ` · <span class="bad">${esc(lk)}</span>` : ''}</small>${A.isExecLevel(c.level) ? profileHTML(c) : ''}</div><div class="acts" style="margin:0"><button class="btn ghost sm" data-os="open" data-v="web:rolodeck.web/p/p:${c.id}">Profile</button><button class="btn sm" data-act="hire" data-id="${c.id}|remote" ${lk ? 'disabled' : ''}>Hire remote</button><button class="btn sm" data-act="hire" data-id="${c.id}|onsite" ${free <= 0 || lk ? 'disabled' : ''}>On-site</button></div></div>`; }).join('') : '<p class="empty">Nobody yet. Network at the coffee shop, industry days and on your professional network.</p>'}</section>`;
}
function metricsView() {
  const m = A.recMetrics(), pc = (x: number) => Math.round(x * 100) + '%', recs = G.S.employees.filter(e => e.fn === 'recruit').length;
  const k = (label, v, sub) => `<div class="okpi"><span>${label}</span><b>${v}</b><small>${sub}</small></div>`;
  return `<section class="card"><h2>Recruiting metrics</h2><p class="sub">The last 12 months of offers from your requisitions. ${recs ? `${recs} recruiter${recs === 1 ? '' : 's'} on staff.` : 'No recruiters yet: every requisition runs through you.'}</p>
    ${m.offers ? `<div class="okpis">${k('Hires', m.hires, `from ${m.offers} offer${m.offers === 1 ? '' : 's'}`)}${k('Offer acceptance', pc(m.accept), m.accept < 0.6 ? 'low: check pay against the market and the work mode people want' : 'healthy')}${k('Days to fill', m.medDays, 'median, from opening the requisition to a yes')}${k('Through agencies', m.hires ? pc(m.agency / m.hires) : '0%', m.fees ? `${money(m.fees)} in firm fees` : 'no firm fees')}${k('Open seats', m.open, m.aged ? `${m.aged} requisition${m.aged === 1 ? '' : 's'} open over 45 days` : 'none aging')}</div>
    ${m.byFn.length ? `<table class="fin hx-tb"><thead><tr><th>Skill</th><th class="num">Hires</th><th class="num">Average days to fill</th></tr></thead><tbody>${m.byFn.map(r => `<tr><td>${esc(FUNCTIONS[r.fn].name)}</td><td class="num">${r.n}</td><td class="num">${r.avg}</td></tr>`).join('')}</tbody></table>` : ''}`
    : '<p class="sub">No offers made from a requisition yet. Open one under Positions and the numbers start here.</p>'}</section>`;
}
function payView() {
  return `<section class="card"><h2>Pay bands by level</h2><p class="sub">Before the function multiplier (engineering and cyber 1.15x, legal 1.25x, admin 0.75x) and clearance premium (Secret +10%, TS/SCI +25%). Small firms pay VPs, SVPs and the C-suite less: today ${Math.round(A.execPayFactor('c') * 100)}% of the big-firm rate for SVPs and up, ${Math.round(A.execPayFactor('vp') * 100)}% for VPs.</p>
    <div class="bands">${LEVELS.map(l => `<div><span>${l.name}</span><i style="margin-left:${l.min / 4500}%;width:${Math.max(1.2, (l.max - l.min) / 4500)}%"></i><small>${moneyShort(l.min)}${l.max !== l.min ? '–' + moneyShort(l.max) : ''}</small></div>`).join('')}</div></section>`;
}
export function hireView() {
  css(); roleCss();
  const S = G.S;
  if (!H.dept) { const gap = S.contracts.find(c => A.coverage(c).cov < 1); const fn = gap ? gap.lcats[0].fn : 'pm'; H.dept = (A.DEPARTMENTS.find(d => d.fns.includes(fn)) || A.DEPARTMENTS[0]).id; }
  const body = H.view === 'reqs' ? reqsView() : H.view === 'bench' ? benchView() : H.view === 'met' ? metView() : H.view === 'pay' ? payView() : H.view === 'metrics' ? metricsView() : posView();
  return `<div class="hx"><header class="hx-top"><h1>Hiring</h1>${statStrip()}</header>${topNav()}${body}</div>`;
}

// ---------- leadership ----------
function execRows() { const S = G.S; return S.employees.filter(e => A.isExecLevel(e.level)).sort((a, b) => lvi(b.level) - lvi(a.level) || b.skill - a.skill); }
function cooCard() {
  const S = G.S, st = A.cooState(), coo = S.employees.find(e => A.isCOO(e));
  if (coo) return `<section class="card hx-coo ok"><div><h2>Chief operating officer: ${esc(coo.name)}</h2><p>Since ${day(st.done || coo.hiredDay || 1)}. Every contract lead reports to ${esc(coo.name.split(' ')[0])}, and so do contracts, finance, HR, recruiting and operations until each has an executive of its own. ${A.execOrg(coo.id).length} people in their organization.</p></div></section>`;
  if (A.cooNeeded() || st.need) return cooBanner();
  return `<section class="card"><h2>Chief operating officer</h2><p class="sub">Not needed yet. Once about ${A.COO_AT.staff} people bill on contracts, or you run ${A.COO_AT.contracts} contracts with ${A.COO_AT.withStaff} billing, you can no longer watch delivery yourself: you will need a COO. Today: ${S.employees.filter(e => e.assign.startsWith('c:')).length} billing, ${S.contracts.filter(c => !c.terminated).length} contracts.</p></section>`;
}
function decisionsHTML() {
  const L = A.execDecisions(); if (!L.length) return '';
  return L.map(d => `<section class="card decision hx-dec"><h2>${esc(d.title)}</h2><p>${esc(d.text)}</p><div class="dopts">${d.opts.map((o, i) => `<button class="btn ${i ? '' : 'gold'}" data-act="hx" data-id="xd|${d.id}:${i}"><b>${esc(o.label)}</b><small>${esc(o.note)}</small></button>`).join('')}</div><p class="sub">Decide by ${day(d.until)}. After that the last option happens.</p></section>`).join('');
}
function execCard(e) {
  const S = G.S, t = A.xt(e), im = A.execImpact(e), r = A.roleOf(e), O = A.org(), m = O.mgr.get(e.id), boss = m && S.employees.find(x => x.id === m);
  const pct = v => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`;
  const knownC = t.rv.c != null, knownS = t.rv.st != null;
  return `<article class="hx-ex ${t.pip ? 'pip' : ''}"><canvas width="72" height="72" data-look="${e.id}" class="av"></canvas><div class="hx-exb"><header><div><h3>${esc(e.name)}</h3><p class="sub">${esc(A.titleOf(e))} · ${esc(r.name)} · reports to ${boss ? esc(boss.name) : 'you'} · since ${day(e.hiredDay || 1)}</p></div>
    <span class="hx-tags">${t.pip ? `<i class="rtag off">Performance plan until ${day(t.pip.u)}</i>` : ''}${t.caught ? '<i class="rtag off">Padded reports</i>' : ''}${e.leaveUntil > S.day ? `<i class="rtag">On leave until ${day(e.leaveUntil)}</i>` : ''}</span></header>
    <p class="hx-imp"><b>${im.n}</b> ${im.n === 1 ? 'person' : 'people'} under them · own work ${knownC ? pct(im.own - 1) : 'not known yet'} from competence · their people ${knownC && knownS ? `${pct(im.out)} output, ${im.mor >= 0 ? '+' : ''}${im.mor} morale` : 'effect not known yet'}</p>
    ${profileHTML(e, true)}
    <div class="acts">${t.pip ? '' : btn('Performance plan (60 days)', 'pip', e.id, 'sm ghost')}${btn(`Audit their numbers (${A.AUDIT.e} energy)`, 'audit', e.id, 'sm ghost', !!S.busy)}${H.fire === e.id ? `${btn(`Confirm: let ${esc(e.name.split(' ')[0])} go`, 'fire', e.id, 'sm danger')}<span class="sub">Severance is ${A.BALANCE.people.severanceWeeks} weeks of pay, and some of their people may follow them out.</span>` : btn('Let go', 'fire', e.id, 'sm ghost danger')}</div></div></article>`;
}
function treeHTML() {
  const S = G.S, O = A.org(), direct = S.employees.filter(e => !O.mgr.get(e.id)).sort((a, b) => lvi(b.level) - lvi(a.level) || b.skill - a.skill);
  const n = id => A.execOrg(id).length || (O.lead && [...O.lead.values()].includes(S.employees.find(x => x.id === id)) ? (O.groups.get(S.employees.find(x => x.id === id).assign) || []).length - 1 : 0);
  return `<section class="card"><h2>Who reports to you</h2><p class="sub">${direct.length} direct report${direct.length === 1 ? '' : 's'}. Their weekly reports reach your inbox and cover everyone under them; the rest are filed under Files. Hire executives and this list gets shorter.</p>
    <div class="hx-tree">${direct.slice(0, 40).map(e => `<div class="hx-node"><b>${esc(e.name)}</b><small>${esc(A.titleOf(e))}</small><span>${n(e.id) ? `${n(e.id)} under them` : 'no team'}</span></div>`).join('')}${direct.length > 40 ? `<p class="sub">and ${direct.length - 40} more</p>` : ''}</div></section>`;
}
export function leadView() {
  css(); roleCss();
  const ex = execRows();
  return `<div class="hx"><header class="ph"><div><h1>Leadership</h1><p>Your directors, VPs, SVPs and C-suite. A strong executive makes their whole function better and lifts everyone under them; a weak or dishonest one drags them down. You learn who they really are from interviews, reference checks and time.</p></div></header>
    ${decisionsHTML()}${cooCard()}
    ${ex.length ? `<div class="hx-exs">${ex.map(execCard).join('')}</div>` : `<p class="empty big">${A.levelLock('fin', 'c') ? 'No directors or executives yet. They unlock as you grow: directors at 15 employees, VPs at 25, SVPs at 40, the C-suite at 50 (or with enough reputation). The COO unlocks as soon as delivery outgrows you.' : 'No directors or executives yet, and every level is open to you. Post them in Hiring: a strong leader lifts everyone under them.'}</p>`}
    ${treeHTML()}</div>`;
}

// ---------- actions ----------
export function hireAct(a, id, el) {
  if (a !== 'hx') return false;
  const i = id.indexOf('|'), cmd = id.slice(0, i), arg = id.slice(i + 1), S = G.S;
  const err = r => { if (r) A.toast(r, 'bad'); };
  switch (cmd) {
    case 'view': H.view = arg; break;
    case 'type': H.type = arg; H.open = ''; if (arg === 'contract' && !S.contracts.some(c => c.id === H.ctr && !c.terminated)) H.ctr = (S.contracts.filter(c => !c.terminated).sort((x, y) => A.coverage(x).cov - A.coverage(y).cov)[0] || {}).id || ''; if (arg === 'proposal' && !S.props.some(p => p.id === H.prop && !p.submitted)) H.prop = (S.props.find(p => !p.submitted) || {}).id || ''; break;
    case 'dept': H.dept = arg; H.fn = ''; H.q = ''; break;
    case 'fn': H.fn = H.fn === arg ? '' : arg; H.dept = (A.DEPARTMENTS.find(d => d.fns.includes(arg)) || {}).id || H.dept; H.q = ''; break;
    case 'open': H.open = H.open === arg ? '' : arg; break;
    case 'form': H.open = arg; setTimeout(() => document.querySelector(`.hx-row[data-pos="${CSS.escape(arg)}"] .hx-form`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 40); break;
    case 'coo': H.view = 'pos'; H.type = 'corp'; H.q = ''; H.lv = ''; H.own = H.remote = false; H.dept = 'delivery'; H.fn = 'pm'; H.open = 'pm.c.0'; setTimeout(() => document.querySelector('.hx-row[data-pos="pm.c.0"]')?.scrollIntoView({ block: 'center' }), 40); break;
    case 'promoown': err(A.promote(arg)); break;
    case 'staffown': if (H.ctr) { const e = S.employees.find(x => x.id === arg); A.setAssign(arg, 'c:' + H.ctr); if (e) A.toast(`${e.name} is now staffed on ${(S.contracts.find(c => c.id === H.ctr) || {}).title || 'the contract'}.`); } break;
    case 'post': {
      const p = A.POSITIONS.find(x => x.id === arg); if (!p) break; const f = formOf(p);
      const spec = { fn: p.fn, level: p.level, title: p.title, clearance: f.clearance, mode: f.mode, posting: f.posting, salary: Math.max(20000, +f.salary || 0) };
      if (H.type === 'contract') spec.forC = H.ctr; if (H.type === 'proposal') spec.forP = H.prop;
      const r = A.openReq(spec); if (r) { H.open = ''; A.toast(`Posted: ${p.title}`); }
      break;
    }
    case 'int': err(A.execInterview(arg)); break;
    case 'ref': err(A.refCheck(arg, false)); break;
    case 'refme': err(A.refCheck(arg, true)); break;
    case 'commit': { const [rid, aid] = arg.split(':'); err(A.commitApplicant(rid, aid)); break; }
    case 'xd': { const [did, n] = arg.split(':'); err(A.decideExec(did, +n)); break; }
    case 'pip': err(A.startPip(arg)); break;
    case 'audit': err(A.auditExec(arg)); break;
    case 'fire': if (H.fire === arg) { H.fire = ''; A.fireExec(arg); } else H.fire = arg; break;
    default: return false;
  }
  return true;
}
export function hireChange(s) {
  if (s.dataset.act !== 'hxf') return false;
  const key = s.dataset.id, v = s.type === 'checkbox' ? s.checked : s.value;
  if (key === 'lv') H.lv = v; else if (key === 'own') H.own = v; else if (key === 'remote') H.remote = v;
  else if (key === 'ctr') { H.ctr = v; H.open = ''; } else if (key === 'prop') { H.prop = v; H.open = ''; }
  else if (key.startsWith('f.') && H.f) { const kk = key.slice(2); H.f[kk] = kk === 'salary' ? +v : v; }
  return true;
}
// search filters as you type, without redrawing the window (the box keeps focus)
if (typeof document !== 'undefined') document.addEventListener('input', ev => {
  const t = ev.target; if (!t || t.id !== 'hxq') return;
  H.q = t.value; H.open = '';
  const box = t.closest('.hx'), list = box && box.querySelector('#hx-list'), depts = box && box.querySelector('.hx-depts');
  if (list) list.innerHTML = listHTML();
  if (depts) depts.style.display = H.q ? 'none' : '';
  const body = box && box.querySelector('.hx-body'); if (body && H.type === 'corp') body.classList.toggle('solo', !!H.q || !depts);
});
Object.assign(UI, { hireView, leadView, hireAct, hireChange });

// ---------- styles ----------
let done = false;
function css() {
  if (done || typeof document === 'undefined') return; done = true;
  const s = document.createElement('style'); s.id = 'hxcss'; s.textContent = `
.hx{display:flex;flex-direction:column;gap:10px}
.hx .ph{margin-bottom:0}
.hx-stats{display:flex;flex-wrap:wrap;gap:8px}
.hx-stat{display:flex;align-items:baseline;gap:6px;padding:4px 10px;border:1px solid var(--os-bd,var(--line));border-radius:10px;background:var(--os-wb,var(--card));}
.hx-stat small{font-size:11.5px;color:var(--mut)}.hx-stat b{font-size:14px}.hx-stat.bad b{color:var(--red)}
.hx-tabs{display:flex;gap:2px;border-bottom:1px solid var(--os-bd,var(--line));overflow-x:auto;scrollbar-width:none}
.hx-tab{background:none;border:0;border-bottom:2px solid transparent;padding:8px 12px;cursor:pointer;color:var(--mut);font-weight:600;white-space:nowrap}
.hx-tab b{font-size:11.5px;font-weight:700;background:var(--os-sel,var(--line));color:var(--ink);border-radius:8px;padding:1px 6px;margin-left:4px}
.hx-tab:hover{color:var(--ink)}.hx-tab.on{color:var(--ink);border-bottom-color:var(--os-acc,var(--blue))}
.hx-types{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.hx-seg{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;border:1px solid var(--os-bd,var(--line));background:var(--os-wb,var(--card));border-radius:10px;padding:6px 12px;cursor:pointer}
.hx-seg small{font-size:12px;color:var(--mut)}.hx-seg:hover{background:var(--os-hov)}
.hx-seg.on{border-color:var(--os-acc,var(--blue));box-shadow:inset 0 0 0 1px var(--os-acc,var(--blue))}
.hx-pickrow{display:flex;gap:10px;align-items:center}.hx-pick{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600}.hx-pick select{max-width:520px}
.hx-filters{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center}
.hx-q{flex:1 1 260px;display:flex;align-items:center;gap:6px;border:1px solid var(--os-bd,var(--line));border-radius:9px;padding:0 10px;background:var(--os-wb,var(--card))}
.hx-q svg{width:16px;height:16px;flex:none;color:var(--mut)}.hx-q input{border:0;background:none;outline:none;padding:8px 0;width:100%;font:inherit;color:inherit}
.hx-q:focus-within{border-color:var(--os-acc,var(--blue))}
.hx-sel{display:flex;align-items:center;gap:6px;font-size:13px}.hx-chk{display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer;white-space:nowrap}
.hx-body{display:grid;grid-template-columns:200px minmax(0,1fr);gap:14px;align-items:start}
.hx-body:has(> .hx-list:only-child){grid-template-columns:minmax(0,1fr)}
.hx-depts{display:flex;flex-direction:column;gap:1px;position:sticky;top:0}
.hx-dept,.hx-fn{display:flex;justify-content:space-between;align-items:baseline;gap:6px;text-align:left;background:none;border:0;border-radius:7px;cursor:pointer;color:var(--ink)}
.hx-dept{flex-direction:column;align-items:flex-start;padding:8px 10px 4px;margin-top:6px}.hx-dept:first-child{margin-top:0}
.hx-dept b{font-size:13px}.hx-dept small{font-size:11px;color:var(--mut)}
.hx-fn{padding:5px 10px 5px 18px;font-size:13px}.hx-fn small{font-size:11px;color:var(--mut)}
.hx-dept:hover,.hx-fn:hover{background:var(--os-hov)}.hx-dept.on,.hx-fn.on{background:var(--os-sel,var(--line))}
.hx-list{display:flex;flex-direction:column;gap:14px;min-width:0}
.hx-res{margin:0;font-size:13px;color:var(--mut)}
.hx-tier h3{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:0 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--mut)}
.hx-tier h3 small{text-transform:none;letter-spacing:0;font-weight:500;font-size:12px}
.hx-row{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;border:1px solid var(--os-bd,var(--line));border-radius:10px;background:var(--os-wb,var(--card));margin-bottom:6px}
.hx-row.open{border-color:var(--os-acc,var(--blue))}.hx-row.star{border-color:var(--amber);box-shadow:inset 3px 0 0 var(--amber)}
.hx-main{display:flex;flex-direction:column;gap:3px;text-align:left;background:none;border:0;padding:9px 12px;cursor:pointer;min-width:0;color:var(--ink);border-radius:10px}
.hx-main:hover{background:var(--os-hov)}
.hx-t{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.hx-t b{font-size:14.5px}
.hx-d{font-size:13px;color:var(--mut);line-height:1.35}
.hx-m{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--mut)}.hx-m span:first-child{font-weight:700;color:var(--ink)}
.hx-m .g{color:var(--green)}.hx-m .a{color:var(--amber)}
.hx-go{padding:0 12px;display:flex;justify-content:flex-end;max-width:260px}
.hx-lock{font-style:normal;font-size:12px;color:var(--mut);line-height:1.3;text-align:right}
.hx-row.locked .hx-t b{color:var(--mut)}
.rtag.hx-must{border-color:var(--amber);color:var(--amber)}
.hx-detail{grid-column:1/-1;border-top:1px solid var(--os-bd,var(--line));padding:4px 12px 12px}
.hx-dl{display:grid;grid-template-columns:120px minmax(0,1fr);gap:4px 12px;margin:6px 0 10px;font-size:13px}.hx-dl dt{font-weight:700;color:var(--mut)}.hx-dl dd{margin:0}
.hx-form{margin-top:4px}.hx-lockline{margin:6px 0 0;font-size:13px;color:var(--amber);font-weight:600}
.hx-coo{display:flex;justify-content:space-between;align-items:center;gap:16px;border:1px solid var(--amber);border-radius:12px;padding:14px 16px;background:light-dark(#fff8ea,#2a2212)}
.hx-coo>.btn{flex:none;white-space:nowrap}
.hx-body.solo{grid-template-columns:minmax(0,1fr)}
.hx-coo.sm{padding:8px 12px}.hx-coo.sm p{font-size:13px}
.hx-top{display:flex;align-items:center;gap:14px;flex-wrap:wrap}.hx-top h1{margin:0;font-size:22px}
.hx-top .hx-stats{flex:1;justify-content:flex-end;gap:6px}
.hx-seg small{display:none}@container (min-width:1100px){.hx-seg small{display:block}}
.hx-coo h2{margin:0 0 4px;font-size:17px}.hx-coo p{margin:0;font-size:13.5px;line-height:1.45}
.hx-coo.ok{border-color:var(--green);background:light-dark(#eefaf2,#12281b)}
.hx-prof ul{list-style:none;margin:6px 0 2px;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:4px 12px;font-size:12.5px}
.hx-prof li{display:flex;flex-direction:column;border-left:2px solid var(--os-bd,var(--line));padding:2px 8px}
.hx-prof li b{font-size:11.5px;color:var(--mut);text-transform:uppercase;letter-spacing:.03em}
.hx-prof li.k{border-left-color:var(--green)}.hx-prof li.bad{border-left-color:var(--red)}.hx-prof li.bad span{color:var(--red);font-weight:600}
.hx-prof li small{color:var(--mut)}.hx-prof .hint{color:var(--mut);font-style:italic}
.hx-exs{display:grid;gap:10px}
.hx-ex{display:grid;grid-template-columns:72px minmax(0,1fr);gap:12px;border:1px solid var(--os-bd,var(--line));border-radius:12px;padding:12px;background:var(--os-wb,var(--card))}
.hx-ex.pip{border-color:var(--amber)}
.hx-ex header{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}.hx-ex h3{margin:0;font-size:15.5px}.hx-ex .sub{margin:2px 0 0}
.hx-imp{margin:6px 0 0;font-size:13px}
.hx-ex .acts,.hx-appl .acts{margin-top:8px;display:flex;flex-wrap:wrap;gap:6px}
.hx-tree{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px}
.hx-node{display:flex;flex-direction:column;border:1px solid var(--os-bd,var(--line));border-radius:9px;padding:7px 10px;font-size:13px}.hx-node small{color:var(--mut)}.hx-node span{font-size:12px;color:var(--teal)}
.hx-appl .hx-prof ul{grid-template-columns:repeat(auto-fill,minmax(180px,1fr))}
.hx-tb td,.hx-tb th{font-size:13px}
@container (max-width:760px){.hx-body{grid-template-columns:minmax(0,1fr)}.hx-depts{position:static;flex-direction:row;flex-wrap:wrap}.hx-fn{padding-left:10px}.hx-types{grid-template-columns:minmax(0,1fr)}.hx-row{grid-template-columns:minmax(0,1fr)}.hx-go{padding:0 12px 10px;justify-content:flex-start;max-width:none}.hx-lock{text-align:left}}
`; document.head.appendChild(s);
}
