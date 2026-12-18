// @ts-nocheck
// Bindery, the document hub, and the readers that open repository files in Quill, Tabula and Podium.
// Documents are stored as compact snapshots (src/sim/docs.ts); everything you read here is rendered on open.
import * as A from '../api';
import { UI } from './hooks';
import { esc, ic, day, avatar, I, KIND_IC, KIND_APP, sideItem, cnt, empty, css, openDoc, openPerson } from './os-kit-mail';
import { folderFiles, APP_BY } from './os-apps';
const { G, money, moneyShort, dateLabel, buyer, CPARS } = A as any;

const long = d => dateLabel(d, { month: 'long', day: 'numeric', year: 'numeric' });
const k$ = v => moneyShort(v * 1000);
const usd0 = v => (v < 0 ? '-$' : '$') + Math.round(Math.abs(v)).toLocaleString('en-US');

// ---------- text documents: sections of paragraphs, lists and tables ----------
type Sec = { h: string; p?: string[]; ul?: string[]; dl?: [string, string][]; tb?: { head: string[]; rows: string[][] }; note?: string };
type Page = { small: string; title: string; sub: string; secs: Sec[]; stamp?: string };
const REC_LABEL = { b: 'Days billed', st: 'Days under stop-work', bn: 'Days on the bench', nd: 'Days with nothing assigned', wk: 'Days of corporate work', pts: 'Proposal progress written (points)', started: 'RFPs picked up', reviews: 'Color reviews run', submitted: 'Proposals submitted', found: 'Leads found',
  qualified: 'Pursuits qualified', rfi: 'Sources sought answered', intro: 'Offices called', meets: 'Customer meetings', cap: 'Capture points added', opened: 'Requisitions opened', ap: 'Applicants sourced (team share)', hires: 'Hires closed', iv: 'Invoices sent (team share)', ia: 'Invoiced (team share)', ca: 'Collected (team share)',
  issues: 'Customer issues handled', tr: 'Days cross-training', mg: 'Meetings attended', mh: 'Hours in meetings', co: 'Coaching points', ch: 'Back-office chores (team)' };
const ASK = { bid: t => `Decide: bid or no-bid on ${t}. The RFP is open and nobody is writing.`, door: t => `Get us in the door for ${t}. That office does not take our meetings yet.`, kp: t => `Name key personnel for ${t}.`, team: t => `Approve a teaming partner for ${t}. We are short on past performance.`, lead: t => `Assign a capture lead to ${t}.` };
const RISK = { stop: 'Stop-work order in effect. Nothing is being billed.', under: 'Seats are unfilled.', cpars: 'The last rating was below Satisfactory.', compl: 'A customer complaint is open.', end: 'The period of performance ends within three months.', opt: 'An option decision is due within two months.', morale: 'Morale is low on the team.' };
const KUDOS = [
  (b) => `I am writing to recognize the work your team has done on ${b.ct}. Deliverables have arrived on time and complete, and the staff are easy to work with.${b.who ? ` ${b.who} in particular has gone out of the way to solve problems before they reached my desk.` : ''}`,
  (b) => `Please pass my thanks to everyone on ${b.ct}. The last review period was the smoothest this program has had.${b.who ? ` ${b.who} deserves a mention by name.` : ''}`,
  (b) => `The program office asked me to put this in writing: your support on ${b.ct} has been exactly what we hoped for when we made the award.${b.who ? ` We would like ${b.who} to know the front office noticed.` : ''}`,
];
function pageOf(d): Page | null {
  const S = G.S, b = d.body || {}, co = S.player.company;
  const cust = (o, role = '') => A.sender('o:' + o, role);
  switch (b.t) {
    case 'wr': {
      const W = A.weekByDay(b.w), r = W && A.weekReport(W, b.e); if (!r) return { small: co, title: 'Weekly report', sub: 'This week has been rolled up. Only the company summary remains.', secs: [] };
      const secs: Sec[] = [{ h: 'What I did', ul: r.lines }];
      const nums = Object.entries(r.rec).filter(([k]) => REC_LABEL[k]).map(([k, v]) => [REC_LABEL[k], k === 'ia' || k === 'ca' ? money(v) : k === 'ch' ? [...new Set(String(v).split(''))].map(c => ({ p: 'payroll', b: 'weekly books', h: 'HR paperwork', n: 'benefits', a: 'office admin' }[c])).join(', ') : String(v)]);
      if (nums.length) secs.push({ h: 'On record for the week', dl: nums, note: 'These are the numbers the company systems recorded. The report above is written from them.' });
      const roll = A.teamRoll(W, b.e);
      if (roll) { secs.push({ h: `My team: ${roll.n} ${roll.n === 1 ? 'person' : 'people'}`, ul: roll.lines }); if (roll.idle.length) secs.push({ h: 'Did nothing useful', ul: roll.idle.slice(0, 30).map(x => `${x.name}: ${x.why}`) }); }
      const mg = r.mgr ? A.personName(r.mgr).name : S.player.name;
      return { small: `${co} · ${r.team}`, title: `Weekly report, ${r.name}`, sub: `${r.title} · week ending ${long(b.w)} · reports to ${mg}`, secs, stamp: r.idle ? 'Idle' : '' };
    }
    case 'wrt': {
      const W = A.weekByDay(b.w), roll = W && A.teamRoll(W, b.m), p = A.personName(b.m); if (!roll) return null;
      const ids = A.teamIds(W, b.m), rows = ids.slice(0, 80).map(id => { const r = A.weekReport(W, id); return [r.name, r.title, r.team, r.short]; });
      return { small: `${co} · ${roll.teams.slice(0, 3).join(', ')}${roll.teams.length > 3 ? ` and ${roll.teams.length - 3} more` : ''}`, title: `Team roll-up, ${p.name}`, sub: `${p.title} · week ending ${long(b.w)} · ${roll.n} ${roll.n === 1 ? 'person' : 'people'}`,
        secs: [{ h: 'The week', ul: roll.lines }, ...(roll.idle.length ? [{ h: 'Did nothing useful', ul: roll.idle.slice(0, 40).map(x => `${x.name}: ${x.why}`) }] : []), { h: 'By person', tb: { head: ['Name', 'Title', 'Team', 'This week'], rows }, note: ids.length > 80 ? `And ${ids.length - 80} more. Each report is in this week's folder.` : '' }] };
    }
    case 'wrc': { const c = A.companyWeek(b.w); if (!c) return null; return { small: co, title: 'Company weekly summary', sub: `Week ending ${long(b.w)}`, secs: [{ h: 'The week in numbers', ul: c.lines, note: A.weekByDay(b.w) ? 'Individual reports for this week are in the same folder.' : 'Individual reports are kept for eight weeks. After that only this summary remains.' }] }; }
    case 'hr': {
      const tot = Math.max(1, b.md[0] + b.md[1] + b.md[2]), pc = v => Math.round(v / tot * 100) + '%';
      const secs: Sec[] = [
        { h: 'Headcount', dl: [['People', String(b.n)], ['Joined, last 30 days', String(b.h30)], ['Left, last 30 days', String(b.x30)], ['On the bench', String(b.bench)]] },
        { h: 'Attrition', dl: [['Left, last 12 months', String(b.x365)], ['Annual attrition', b.att + '%']], ul: b.why.length ? b.why.map(([w, n]) => `${w}: ${n}`) : ['No exits on record in the last year.'] },
        { h: 'Hiring', dl: [['Open requisitions', `${b.reqs} for ${b.seats} seat${b.seats === 1 ? '' : 's'}`], ['Average age of open requisitions', b.reqs ? b.age + ' days' : 'none open'], ['Time to hire, application to start', b.ttf == null ? 'no recent hires' : b.ttf + (b.ttf === 1 ? ' day' : ' days')]] },
        { h: 'Morale', dl: [['Average', String(b.mo)], ['Under 40', `${b.md[0]} (${pc(b.md[0])})`], ['40 to 69', `${b.md[1]} (${pc(b.md[1])})`], ['70 and over', `${b.md[2]} (${pc(b.md[2])})`], ['At risk of leaving', String(b.fl)]] },
      ];
      if (b.tm.length) secs.push({ h: 'Morale by team, lowest first', tb: { head: ['Team', 'Average morale', 'People'], rows: b.tm.map(r => r.map(String)) } });
      if (b.low.length) secs.push({ h: 'People to talk to', ul: b.low.map(([n, m]) => `${n}, morale ${m}`), note: 'A one-on-one or a stay interview from Calendar is the fastest fix.' });
      return { small: `${co} · Human resources`, title: 'HR stats pack', sub: `Prepared ${long(d.day)}`, secs };
    }
    case 'offer': {
      const e = S.employees.find(x => x.id === b.e); if (!e) return null; const sal = e.o0 || e.salary, hd = e.hiredDay ?? 1;
      return { small: co, title: 'Offer of employment', sub: `${e.name} · ${long(hd)}`, stamp: 'Signed', secs: [
        { h: 'The offer', p: [`Dear ${e.name.split(' ')[0]},`, `${co} is pleased to offer you a position with the company. This letter sets out the terms.`], dl: [['Start date', long(hd)], ['Starting salary', money(sal) + ' a year'], ['Work arrangement', e.mode === 'onsite' ? 'On-site' : e.mode === 'hybrid' ? 'Hybrid' : 'Remote'], ['Clearance', e.clearance === 'None' ? 'None required' : e.clearance], ['Benefits', 'Health, dental, 401(k) and paid leave from day one']] },
        { h: 'Today', dl: [['Title', A.titleOf(e)], ['Salary', money(e.salary) + ' a year'], ['Assignment', e.assign.startsWith('c:') ? S.contracts.find(c => 'c:' + c.id === e.assign)?.title || 'Contract' : A.WORKSTREAMS[e.assign]?.name || e.assign]], note: e.hiredDay == null ? 'Hired before the company kept offer letters on file. The start date is the first day on record.' : `Accepted and signed. Countersigned by ${S.player.name}, founder.` }] };
    }
    case 'onb': {
      const e = S.employees.find(x => x.id === b.e); if (!e) return null; const hd = e.hiredDay ?? 1, n = S.day - hd;
      const step = (name, at) => `${name}: ${n >= at ? 'done ' + day(hd + at) : 'due ' + day(hd + at)}`;
      return { small: `${co} · Human resources`, title: 'Onboarding paperwork', sub: `${e.name} · started ${long(hd)}`, stamp: n >= 7 ? 'Complete' : 'In progress', secs: [
        { h: 'Checklist', ul: [step('Form I-9, employment eligibility', 1), step('Form W-4, tax withholding', 1), step('Direct deposit', 2), step('Nondisclosure and intellectual property agreement', 1), step('Benefits enrollment', 5), step('Timekeeping and labor charging training', 3), step(e.mode === 'remote' ? 'Laptop shipped and VPN account' : 'Badge, desk and laptop', 2), ...(e.clearance !== 'None' ? [step(`${e.clearance} clearance verified in the security system`, 7)] : [])] },
        { h: 'Notes', p: [n >= 7 ? 'Everything is on file.' : `${e.name.split(' ')[0]} is in week one. HR finishes the paperwork within seven days of the start date.`] }] };
    }
    case 'award': {
      const c = S.contracts.find(x => x.id === b.c); if (!c) return null; const o = c.office || c.agency, s = cust(o, 'co');
      return { small: buyer(o)?.name || '', title: 'Notice of award', sub: `${c.title} · ${long(c.startDay)}`, stamp: 'Award', secs: [
        { h: 'Award', p: [`${co} is awarded the contract described below.`], dl: [['Contract', c.title], ['Annual value', money(c.annual)], ['Period of performance', `${c.months} months${c.months >= 24 ? `: a base year and ${Math.ceil(c.months / 12) - 1} option year${c.months >= 36 ? 's' : ''}` : ''}`], ['Set-aside', c.setAside === 'F&O' ? 'Full and open' : c.setAside], ['Labor', c.lcats.map(l => `${l.n} ${A.FUNCTIONS[l.fn].noun.toLowerCase()}${l.n > 1 ? 's' : ''}`).join(', ')], ...(c.prime ? [['Prime contractor', c.prime]] : []), ['Contracting officer', s.name]] }] };
    }
    case 'cparsh': {
      const c = S.contracts.find(x => x.id === b.c); if (!c) return null;
      return { small: buyer(c.office || c.agency)?.name || '', title: 'CPARS history', sub: c.title, secs: [{ h: 'Ratings by month', tb: { head: ['Month', 'Rating'], rows: c.cpars.map((v, i) => [String(c.monthsDone - c.cpars.length + i + 1), CPARS[v]]).slice(-24) } }, { h: 'Average', p: [`${c.avgCpars.toFixed(1)} of 5: ${CPARS[Math.round(c.avgCpars)]}.`] }] };
    }
    case 'kudos': { const s = cust(b.o); return { small: s.org, title: 'Letter of appreciation', sub: `${b.ct} · ${long(d.day)}`, stamp: 'Kudos', secs: [{ h: '', p: [`To ${S.player.name}, ${co}:`, KUDOS[b.v % KUDOS.length](b), `The most recent rating on the contract was ${CPARS[b.cp]}.`, `${s.name}`, `${s.title}`] }] }; }
    case 'cparsn': { const s = cust(b.o, 'co'); return { small: s.org, title: 'CPARS interim rating', sub: `${b.ct} · month ${b.mo}`, stamp: CPARS[b.cp], secs: [{ h: 'Rating', dl: [['Contract', b.ct], ['This period', CPARS[b.cp]], ['Last period', b.prev ? CPARS[b.prev] : 'First rating'], ['Assessing official', s.name]] }, { h: 'What it means', p: [b.cp >= 4 ? 'Ratings of Very Good or better strengthen every proposal that cites this contract.' : b.cp === 3 ? 'Satisfactory counts as citable past performance.' : 'A rating below Satisfactory hurts reputation and, if repeated, leads to a cure notice. Staff the contract and consider a corrective action review.'] }] }; }
    case 'mod': { const s = cust(b.o, 'co'); return { small: s.org, title: `Modification P${String(b.n).padStart(5, '0')}`, sub: `${b.ct} · ${long(d.day)}`, stamp: 'Signed', secs: [{ h: 'Change', dl: [['Contract', b.ct], ['Added scope', money(b.add) + ' a year'], ['New annual value', money(b.an)], ['Contracting officer', s.name]] }, { h: 'Note', p: ['Added scope comes with added seats. Unfilled seats count against the next rating.'] }] }; }
    case 'ta': { const p = A.profileOf(b.co); return { small: b.co, title: 'Teaming agreement', sub: `${b.ct} · ${long(d.day)}`, stamp: 'Signed', secs: [{ h: 'Parties', dl: [['Prime offeror', co], ['Team member', b.co], ['Signed for the team member', p ? `${p.exec}, ${p.title}` : b.co], ['Pursuit', b.ct], ['Customer', buyer(b.o)?.name || '']] }, { h: 'Terms', p: ['The parties agree to pursue this opportunity together and no other team for it. The team member\'s past performance may be cited in the proposal. Workshare is settled in the subcontract after award.'] }] }; }
  }
  return null;
}
export function pageHTML(d) {
  const p = pageOf(d); if (!p) return `<header class="q-title"><h1>${esc(d.name)}</h1><p>This file can no longer be rendered: what it described is gone.</p></header>`;
  return `<header class="q-title"><small>${esc(p.small)}</small><h1>${esc(p.title)}</h1><p>${esc(p.sub)}</p>${p.stamp ? `<i class="q-stamp">${esc(p.stamp)}</i>` : ''}</header>${p.secs.map(s => `<section class="q-sec done">${s.h ? `<h3>${esc(s.h)}</h3>` : ''}${(s.p || []).map(t => `<p>${esc(t)}</p>`).join('')}${s.dl ? `<dl class="odl">${s.dl.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}${s.ul ? `<ul>${s.ul.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${s.tb ? `<table class="dtbl"><thead><tr>${s.tb.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${s.tb.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''}${s.note ? `<p class="dnote">${esc(s.note)}</p>` : ''}</section>`).join('')}`;
}

// ---------- Quill: read a repository document ----------
function recentOf(kind: string, cur: string) { const out = A.recentDocs(60).filter(d => d.kind === kind).slice(0, 12); const c = A.docById(cur); if (c && !out.some(d => d.id === cur)) out.unshift(c); return out; }
export function docQuillParts(w) {
  css();
  const id = String(w.sub.doc).slice(2), d = A.docById(id), S = G.S;
  const list = recentOf('doc', id);
  const side = `<button class="oside-i" data-os="doc" data-v="">${ic(I.left)}<span>Proposals</span></button><p class="oside-h">Open document</p>${d ? `<button class="oside-i qd on" data-os="doc" data-v="d:${esc(d.id)}">${ic(I.doc)}<span><b>${esc(d.name.replace(/\.\w+$/, ''))}</b><small>${day(d.day)}</small></span></button>` : ''}
    ${list.filter(x => x.id !== id).length ? `<p class="oside-h">Recent documents</p>${list.filter(x => x.id !== id).map(x => `<button class="oside-i qd" data-os="doc" data-v="d:${esc(x.id)}">${ic(I.doc)}<span><b>${esc(x.name.replace(/\.\w+$/, ''))}</b><small>${day(x.day)}</small></span></button>`).join('')}` : ''}`;
  if (!d) return { side, main: `<div class="q-desk">${empty('That document is no longer in the repository.', I.doc)}</div>`, cls: 'fill', sub: 'Document' };
  const s = d.from ? A.sender(d.from) : null, eid = d.body?.e || (d.from?.startsWith('e:') ? d.from.slice(2) : '');
  const tool = `<span class="q-file">${ic(I.quill)}<b>${esc(d.name)}</b><small>Read only${s ? ` · from ${esc(s.name)}` : ''}</small></span><span class="osp"></span>${eid && S.employees.some(e => e.id === eid) ? `<button class="obtn" data-os="person" data-v="${esc(eid)}">${ic(I.team)}Open in Roster</button>` : ''}<button class="obtn" data-os="reveal" data-v="${esc(d.id)}">${ic(I.folder)}Show in Bindery</button>`;
  return { side, tool, main: `<div class="q-desk"><article class="q-page dpage">${pageHTML(d)}</article></div>`, cls: 'fill', sub: d.name.replace(/\.\w+$/, ''), foot: `<span>${esc(A.folderPath(d.folder))}</span><span class="osp"></span><span>${long(d.day)}</span>` };
}
export function docCmd(w, c, v) {
  if (c === 'person') { openPerson(v); return true; }
  if (c === 'reveal') { const d = A.docById(v); if (d) UI.osOpen('bindery', { sub: { folder: d.folder, file: d.id, q: '' } }); return true; }
  if (c === 'opendoc') { openDoc(v); return true; }
  return false;
}

// ---------- Podium: decks from the repository ----------
const STAGES = ['Forecast', 'Sources sought', 'RFP open', 'Writing', 'Submitted'];
export function docDecks(cur: string): [string, string][] { return recentOf('slides', String(cur || '').startsWith('d:') ? String(cur).slice(2) : '').map(d => ['d:' + d.id, d.name.replace(/\.\w+$/, '')]); }
export function docSlides(id: string) {
  css();
  const d = A.docById(id), co = esc(G.S.player.company); if (!d) return [{ t: 'Missing', k: 'title', h: `<div class="sl-title"><h1>This deck is no longer in the repository</h1></div>` }];
  const b = d.body, s = d.from ? A.sender(d.from) : { name: '', title: '' }, by = `<p>${esc(s.name)}${s.title ? ', ' + esc(s.title) : ''} · ${long(d.day)}</p>`;
  if (b.t === 'pipe') {
    const max = Math.max(1, ...b.st.map(x => x[1]));
    const sl = [{ t: 'Title', k: 'title', h: `<div class="sl-title"><small>${co}</small><h1>Pipeline review</h1>${by}</div>` },
      { t: 'By stage', h: `<h2>Pipeline by stage</h2><div class="ofun sl-fun">${b.st.map(([n, v], i) => `<div class="ofun-r"><span>${STAGES[i]}</span><div class="ofun-b"><i style="width:${Math.max(2, v / max * 100)}%"></i></div><b>${n}</b><small>${v ? k$(v) : '–'}</small></div>`).join('')}</div>` }];
    if (b.lv > 0) sl.push({ t: 'Numbers', h: `<h2>Where we stand</h2><div class="sl-kpis"><div><b>${moneyShort(b.wv)}</b><span>weighted by win chance</span></div><div><b>${b.wr == null ? '–' : b.wr + '%'}</b><span>win rate (${b.w} won, ${b.l} lost)</span></div><div><b>${b.n}</b><span>pursuits</span></div><div><b>${b.st[4][0]}</b><span>awaiting award</span></div></div>` });
    sl.push({ t: 'Top pursuits', h: `<h2>Top pursuits</h2><table class="sl-tbl"><thead><tr><th>Pursuit</th><th>Customer</th><th>Stage</th><th class="num">Value</th><th class="num">Capture</th><th class="num">Win chance</th></tr></thead><tbody>${b.top.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${STAGES[r[5]] || ''}</td><td class="num">${k$(r[2])}</td><td class="num">${r[4]}%</td><td class="num">${r[3]}%</td></tr>`).join('') || '<tr><td colspan="6">Nothing tracked.</td></tr>'}</tbody></table>` });
    if (b.lv > 0) sl.push({ t: 'What I need', h: `<h2>What I need from you</h2><ul class="sl-list">${b.ask.length ? b.ask.map(([k, t]) => `<li>${esc(ASK[k](t))}</li>`).join('') : '<li>Nothing this time. The pipeline is covered.</li>'}</ul>` });
    return sl;
  }
  if (b.t === 'prog') {
    return [{ t: 'Title', k: 'title', h: `<div class="sl-title"><small>${esc(buyer(b.o)?.name || '')}</small><h1>Program status: ${esc(b.ct)}</h1>${by}</div>` },
      { t: 'Staffing and ratings', h: `<h2>Staffing and ratings</h2><div class="sl-kpis"><div><b>${b.cov}%</b><span>staffed (${b.have} of ${b.req} FTE)</span></div><div><b>${b.cp.length ? CPARS[b.cp[b.cp.length - 1]] : '–'}</b><span>last CPARS</span></div><div><b>${b.cp.length ? (b.avg / 10).toFixed(1) : '–'}</b><span>average of 5</span></div><div><b>${b.done} of ${b.mo}</b><span>months</span></div></div>${b.cp.length ? `<div class="ocpars sl-cp">${b.cp.map(v => `<i class="r${v}" style="height:${v * 18}%" title="${CPARS[v]}"></i>`).join('')}</div>` : ''}` },
      { t: 'Risks', h: `<h2>Risks</h2><ul class="sl-list">${b.risk.length ? b.risk.map(r => `<li>${RISK[r]}</li>`).join('') : '<li>None flagged this month.</li>'}</ul>` },
      ...(b.lv > 0 ? [{ t: 'Customer and team', h: `<h2>Customer and team</h2><div class="sl-kpis"><div><b>${b.kd}</b><span>letters of appreciation</span></div><div><b>${b.mods}</b><span>modifications signed</span></div><div><b>${b.n}</b><span>people on the team</span></div><div><b>${b.mor}</b><span>team morale${b.low ? `, ${b.low} under 40` : ''}</span></div></div><p class="sl-note">${money(b.an)} a year.</p>` }] : [])];
  }
  if (b.t === 'port') {
    return [{ t: 'Title', k: 'title', h: `<div class="sl-title"><small>${co}</small><h1>Delivery portfolio status</h1>${by}</div>` },
      { t: 'Portfolio', h: `<h2>The portfolio</h2><div class="sl-kpis"><div><b>${b.n}</b><span>active contracts</span></div><div><b>${b.cov}%</b><span>of seats filled</span></div><div><b>${b.red}</b><span>need attention</span></div><div><b>${b.kd}</b><span>letters of appreciation</span></div></div><p class="sl-note">${moneyShort(b.an)} a year under contract.</p>` },
      { t: 'By contract', h: `<h2>Contracts, the ones that need you first</h2><table class="sl-tbl"><thead><tr><th>Contract</th><th class="num">Staffed</th><th class="num">CPARS avg</th><th>Last</th><th class="num">Annual</th><th>Flags</th></tr></thead><tbody>${b.rows.slice(0, 9).map(r => `<tr class="${r[5] ? 'warn' : ''}"><td>${esc(r[0])}</td><td class="num">${r[1]}%</td><td class="num">${r[2] ? (r[2] / 10).toFixed(1) : '–'}</td><td>${r[3] ? CPARS[r[3]] : '–'}</td><td class="num">${k$(r[4])}</td><td>${r[5] ? esc(r[5].split(' ').map(x => ({ stop: 'stop-work', under: 'unfilled seats', cpars: 'low rating', compl: 'complaint', end: 'ending', opt: 'option due', morale: 'morale' }[x])).join(', ')) : ''}</td></tr>`).join('')}</tbody></table>${b.rows.length > 9 ? `<p class="sl-note">And ${b.n - 9} more. The contracts status sheet has every one.</p>` : ''}` }];
  }
  return [{ t: 'Deck', k: 'title', h: `<div class="sl-title"><h1>${esc(d.name)}</h1></div>` }];
}

// ---------- Tabula: sheets from the repository ----------
type Cell = { v?: string; c?: string; f?: string; span?: number };
export function docSheets(cur: string): [string, string][] { return recentOf('sheet', String(cur || '').startsWith('d:') ? String(cur).slice(2) : '').map(d => ['d:' + d.id, d.name.replace(/\.\w+$/, '').slice(0, 30)]); }
export function docSheetName(id: string) { const d = A.docById(id); return d ? d.name.replace(/\.\w+$/, '') : 'Missing sheet'; }
/** Rows for a repository sheet, in Tabula's cell format. */
export function docSheet(id: string): { rows: Cell[][]; ncol: number; widths: number[] } | null {
  const d = A.docById(id), S = G.S; if (!d) return null;
  const b = d.body, R: Cell[][] = [], H = (...a) => a.map((v, i) => ({ v, c: 'hdr' + (i ? ' num' : '') }));
  const s = d.from ? A.sender(d.from) : null, by = s ? `${s.name}, ${s.title} · ${long(d.day)}` : long(d.day);
  if (b.t === 'ctr') {
    R.push([{ v: 'Contracts status', c: 'h1', span: 8 }], [{ v: by, c: 'mut', span: 8 }], []);
    R.push([{ v: 'Contract', c: 'hdr' }, { v: 'Customer', c: 'hdr' }, { v: 'Annual value', c: 'hdr num' }, { v: 'Period', c: 'hdr' }, { v: 'Funded through', c: 'hdr' }, { v: 'Next option decision', c: 'hdr' }, { v: 'CPARS avg / last', c: 'hdr' }, { v: 'Notes', c: 'hdr' }]);
    for (const r of b.rows) {
      const left = r[4] - r[3], notes = [r[8].includes('s') ? 'stop-work' : '', r[8].includes('e') ? 'ends soon' : '', r[8].includes('m') ? 'modification offered' : '', r[8].includes('n') ? 'first CPARS due at month end' : 'CPARS due at month end', r[9] ? `${r[9]} mod${r[9] > 1 ? 's' : ''} signed` : '', r[7] < 90 ? `${r[7]}% staffed` : ''].filter(Boolean).join(', ');
      R.push([{ v: r[0] }, { v: r[1] }, { v: usd0(r[2] * 1000), c: 'num' }, { v: `Month ${r[3]} of ${r[4]}` }, { v: `${left} month${left === 1 ? '' : 's'} left`, c: left <= 3 ? 'neg' : '' }, { v: r[10] && left > r[10] ? `in ${r[10]} month${r[10] === 1 ? '' : 's'}` : left <= 12 ? 'none: final period' : 'none', c: r[8].includes('o') ? 'neg' : '' }, { v: r[5] ? `${(r[5] / 10).toFixed(1)} / ${CPARS[r[6]]}` : 'not rated yet' }, { v: notes, c: 'mut' }]);
    }
    R.push([{ v: `Total, ${b.n} contracts`, c: 'b tot' }, { c: 'tot' }, { v: usd0(b.an), c: 'num b tot', f: `=SUM(C5:C${4 + b.rows.length})` }, { c: 'tot' }, { v: `${moneyShort(b.bl)} backlog`, c: 'b tot' }, { v: `${b.opt} due in 60 days`, c: 'tot' }, { c: 'tot' }, { v: b.rows.length < b.n ? `${b.n - b.rows.length} more not shown` : '', c: 'tot mut' }]);
    return { rows: R, ncol: 8, widths: [230, 96, 116, 116, 124, 150, 156, 260] };
  }
  if (b.t === 'fin') {
    const L = ['Revenue', 'Direct labor', 'Fringe benefits', 'Overhead, rent and bench', 'G&A', 'Bid, proposal and BD', 'Operating income', 'Interest', 'Net income'], cost = [1, 2, 3, 4, 5, 7];
    R.push([{ v: `Monthly close, month ${b.m}`, c: 'h1', span: 4 }], [{ v: by, c: 'mut', span: 4 }], []);
    R.push([{ v: 'Line', c: 'hdr' }, { v: A.monthName(b.m), c: 'hdr num' }, { v: b.pp ? A.monthName(b.m - 1) : '', c: 'hdr num' }, { v: b.pp ? 'Change' : '', c: 'hdr num' }]);
    L.forEach((n, i) => { const v = cost.includes(i) ? -Math.abs(b.p[i]) : b.p[i], pv = b.pp ? (cost.includes(i) ? -Math.abs(b.pp[i]) : b.pp[i]) : null, tot = i === 0 || i === 6 || i === 8; R.push([{ v: n, c: tot ? 'b' + (i ? ' tot' : '') : '' }, { v: usd0(v), c: 'num' + (tot ? ' b' + (i ? ' tot' : '') : '') + (v < 0 && (i === 6 || i === 8) ? ' neg' : ''), f: i === 6 ? '=B5-SUM(B6:B10)' : i === 8 ? '=B11-B12' : '' }, { v: pv == null ? '' : usd0(pv), c: 'num' + (tot && i ? ' tot' : '') }, { v: pv == null ? '' : usd0(v - pv), c: 'num' + (tot && i ? ' tot' : '') + (v - pv < 0 ? ' neg' : '') }]); });
    R.push([{ v: 'Operating margin' }, { v: b.p[0] ? (b.p[6] / b.p[0] * 100).toFixed(1) + '%' : '–', c: 'num', f: '=B11/B5' }, { v: b.pp && b.pp[0] ? (b.pp[6] / b.pp[0] * 100).toFixed(1) + '%' : '', c: 'num' }, {}], []);
    R.push([{ v: 'Cash and receivables', c: 'hdr' }, { v: '', c: 'hdr' }, { v: '', c: 'hdr' }, { v: '', c: 'hdr' }]);
    R.push([{ v: 'Cash at send time' }, { v: usd0(b.cash), c: 'num' + (b.cash < 0 ? ' neg' : '') }, {}, {}], [{ v: 'Receivables outstanding' }, { v: usd0(b.ar), c: 'num' }, {}, {}], [{ v: 'Days sales outstanding' }, { v: String(b.dso), c: 'num' }, { v: 'receivables over a day of revenue', c: 'mut', span: 2 }], [{ v: 'Invoices past due' }, { v: String(b.late[0]), c: 'num' + (b.late[0] ? ' neg' : '') }, { v: b.late[0] ? usd0(b.late[1]) : '', c: 'num' }, {}], [{ v: 'Headcount at close' }, { v: String(b.heads), c: 'num' }, {}, {}]);
    if (b.by.length) { R.push([], [{ v: 'Largest contracts this month', c: 'hdr' }, { v: 'Revenue', c: 'hdr num' }, { v: 'Direct cost', c: 'hdr num' }, { v: 'Margin', c: 'hdr num' }]); for (const r of b.by) R.push([{ v: r[0] }, { v: usd0(r[1]), c: 'num' }, { v: usd0(r[2]), c: 'num' }, { v: r[1] ? ((r[1] - r[2]) / r[1] * 100).toFixed(1) + '%' : '–', c: 'num' + (r[1] - r[2] < 0 ? ' neg' : '') }]); }
    return { rows: R, ncol: 4, widths: [260, 140, 140, 140] };
  }
  if (b.t === 'rec') {
    R.push([{ v: 'Hiring funnel', c: 'h1', span: 6 }], [{ v: by, c: 'mut', span: 6 }], []);
    R.push([{ v: 'Stage', c: 'hdr' }, { v: 'Count', c: 'hdr num' }, { v: '', c: 'hdr', span: 4 }]);
    R.push([{ v: 'Open requisitions' }, { v: String(b.reqs), c: 'num' }, { v: `${b.seats} seat${b.seats === 1 ? '' : 's'} to fill`, c: 'mut', span: 4 }], [{ v: 'Applicants in the pile' }, { v: String(b.apps), c: 'num' }, { span: 4 }], [{ v: 'Screened' }, { v: String(b.scr), c: 'num' }, { v: b.apps ? Math.round(b.scr / b.apps * 100) + '% of the pile' : '', c: 'mut', span: 4 }], [{ v: 'Hired, last 30 days' }, { v: String(b.h30), c: 'num b' }, { span: 4 }],
      [{ v: 'Onboarding capacity in use' }, { v: `${b.load} of ${b.bw}`, c: 'num' + (b.load >= b.bw ? ' neg' : '') }, { v: 'new hires in their first 30 days against what the team can absorb', c: 'mut', span: 4 }], [{ v: 'Unfilled contract seats' }, { v: String(b.open), c: 'num' + (b.open > 0 ? ' neg' : '') }, { v: `${b.bench} on the bench`, c: 'mut', span: 4 }], []);
    R.push([{ v: 'Requisition', c: 'hdr' }, { v: 'Seats', c: 'hdr num' }, { v: 'Applicants', c: 'hdr num' }, { v: 'Screened', c: 'hdr num' }, { v: 'Days open', c: 'hdr num' }, { v: 'Posting', c: 'hdr' }]);
    for (const r of b.rows) R.push([{ v: r[0] }, { v: String(r[1]), c: 'num' }, { v: String(r[2]), c: 'num' }, { v: String(r[3]), c: 'num' }, { v: String(r[4]), c: 'num' + (r[4] > 30 ? ' neg' : '') }, { v: { free: 'Free listing', boards: 'Job boards', agency: 'Staffing agency' }[r[5]] || r[5] }]);
    if (!b.rows.length) R.push([{ v: 'No requisitions open.', c: 'note', span: 6 }]);
    return { rows: R, ncol: 6, widths: [250, 110, 110, 110, 110, 220] };
  }
  if (b.t === 'dstat') {
    const c = S.contracts.find(x => x.id === b.c); if (!c) return null;
    const k = A.coverage(c), staff = S.employees.filter(e => e.assign === 'c:' + c.id || e.split === c.id);
    R.push([{ v: `Delivery statistics: ${c.title}`, c: 'h1', span: 5 }], [{ v: `Live from company records · ${long(S.day)}`, c: 'mut', span: 5 }], []);
    R.push(H('Measure', 'Value').concat([{ v: '', c: 'hdr', span: 3 }]));
    R.push([{ v: 'Staffing' }, { v: Math.round(k.cov * 100) + '%', c: 'num' + (k.cov < 0.9 ? ' neg' : '') }, { v: `${k.have.toFixed(1)} of ${k.req} FTE`, c: 'mut', span: 3 }], [{ v: 'Annual value' }, { v: usd0(c.annual), c: 'num' }, { span: 3 }], [{ v: 'Billed so far this month' }, { v: usd0(c.billedMonth || 0), c: 'num' }, { span: 3 }], [{ v: 'Period of performance' }, { v: `${c.monthsDone} of ${c.months}`, c: 'num' }, { v: 'months', c: 'mut', span: 3 }],
      [{ v: 'CPARS average' }, { v: c.cpars.length ? c.avgCpars.toFixed(2) : '–', c: 'num' }, { v: c.cpars.length ? `${CPARS[Math.round(c.avgCpars)]}; last ${CPARS[c.cpars[c.cpars.length - 1]]}` : 'no rating yet', c: 'mut', span: 3 }], [{ v: 'Letters of appreciation' }, { v: String(c.kd || 0), c: 'num' }, { span: 3 }], [{ v: 'Modifications signed' }, { v: String(c.mn || 0), c: 'num' }, { span: 3 }], [{ v: 'Months rated below Satisfactory' }, { v: String(c.cpars.filter(v => v < 3).length), c: 'num' }, { span: 3 }], []);
    R.push([{ v: 'Person', c: 'hdr' }, { v: 'Skill', c: 'hdr num' }, { v: 'Morale', c: 'hdr num' }, { v: 'Title', c: 'hdr' }, { v: 'On the team since', c: 'hdr' }]);
    for (const e of staff.slice(0, 60)) R.push([{ v: e.name + (e.split ? ' (half-time)' : '') }, { v: String(e.skill), c: 'num' }, { v: String(Math.round(e.morale)), c: 'num' + (e.morale < 40 ? ' neg' : '') }, { v: A.titleOf(e) }, { v: e.hiredDay != null ? day(e.hiredDay) : 'before records', c: 'mut' }]);
    if (!staff.length) R.push([{ v: 'Nobody is assigned.', c: 'note bad', span: 5 }]);
    return { rows: R, ncol: 5, widths: [240, 110, 110, 240, 150] };
  }
  return null;
}

// ---------- Bindery ----------
const TOP_GLYPH = { recent: I.recent, in: I.inbox };
function legacy(f: string) { try { return folderFiles(f); } catch { return []; } }
type Row = { id: string; name: string; kind: string; meta: string; when?: number; tag?: string; tagc?: string; doc?: any; leg?: any; folder?: string };
const TAGC = { Idle: 'bad', Kudos: 'good', Signed: 'good', Award: 'good', Complete: 'good', 'In progress': 'mid', Modification: 'mid', Summary: '', 'Roll-up': 'mid', Live: 'good' };
const docRow = (d): Row => { const s = d.from ? A.sender(d.from) : null; return { id: d.id, name: d.name, kind: d.kind, meta: s ? `From ${s.name}${s.title ? ', ' + s.title : ''}` : A.folderPath(d.folder), when: d.day, tag: d.tag, tagc: d.tag ? (TAGC[d.tag] ?? (/Exceptional|Very Good/.test(d.tag) ? 'good' : /Marginal|Unsat/.test(d.tag) ? 'bad' : '')) : '', doc: d, folder: d.folder }; };
const legRow = (x): Row => ({ id: 'L' + x.id, name: x.name, kind: x.kind, meta: x.meta, when: x.when, tag: x.tag, tagc: x.tagc, leg: x });
let rowsC: { k: string; v: Row[] } | null = null;
/** Files in a folder: stored and virtual documents, plus the live files the older folders always had. */
function rowsIn(f: string): Row[] {
  const S = G.S, k = `${f}|${S.day}|${A.docsVersion()}|${S.employees.length}|${S.contracts.length}|${S.props.length}|${S.props.filter(p => p.submitted).length}|${(S.mail || []).length}`;
  if (rowsC && rowsC.k === k) return rowsC.v;
  let v: Row[] = A.docsIn(f).map(docRow);
  if (f === 'pp' || f === 'props' || f === 'cert') v = [...legacy(f).map(legRow), ...v];
  else if (f === 'co') v = [...legacy('cap').map(legRow), ...legacy('rep').filter(x => x.id === 'qbr').map(legRow), ...v];
  else if (f === 'fin') v = [...legacy('rep').filter(x => x.id === 'pl').map(legRow), { id: 'Lrates', name: 'Indirect rates.tab', kind: 'sheet', meta: 'Fringe, overhead, G&A and wrap rate', leg: { open: ['grid', { sheet: 'rates' }] } }, ...A.docsIn('del/finance').map(docRow), ...v];
  else if (f.startsWith('ctr/')) { const c = S.contracts.find(x => 'ctr/' + x.id === f); if (c) v.push({ id: 'Lk' + c.id, name: 'Open in Contracts', kind: 'pdf', meta: 'Staffing, options and customer issues', leg: { open: ['contracts', {}] } }); }
  rowsC = { k, v }; return v;
}
const PAGE = 120;
export function binderyParts(w) {
  css();
  const S = G.S, q = (w.sub.q || '').trim().toLowerCase();
  let f = w.sub.folder || 'recent';
  if ({ cap: 'co', rep: 'wr' }[f]) f = { cap: 'co', rep: 'wr' }[f]; // folders from before the repository was reorganized
  if (f !== 'recent' && !A.FOLDERS.some(x => x.id === f) && !/^(wr|people|ctr)\//.test(f)) f = 'recent';
  w.sub.folder = f;
  const top = A.FOLDERS.filter(x => !x.parent), parent = A.folderParent(f), root = parent && A.folderParent(parent) ? A.folderParent(parent) : parent || f;
  const unf = A.unfiled().length;
  const side = `<p class="oside-h">Repository</p>${sideItem('folder', 'recent', 'Recent', I.recent, f === 'recent')}${top.map(x => { const on = root === x.id || f === x.id, kids = on && x.id.startsWith('del') ? A.subfolders(x.id) : [];
    return sideItem('folder', x.id, esc(x.name), I.folder, f === x.id, x.id === 'in' ? cnt(A.docsIn('in').length) : '') + kids.map(c => `<button class="oside-i sub ${f === c.id ? 'on' : ''}" data-os="folder" data-v="${esc(c.id)}">${ic(I.folder)}<span>${esc(c.name)}</span>${cnt(A.docsIn(c.id).length)}</button>`).join(''); }).join('')}
    ${unf ? `<button class="oside-i warn" data-os="tofile">${ic(I.clip)}<span>Waiting to be filed</span>${cnt(unf, true)}</button>` : ''}
    <div class="oside-meter"><small>Proposal library</small><span class="obar"><i style="width:${Math.min(100, S.library / (A.BALANCE.proposal.libraryMax || 10) * 100)}%"></i></span><small>${S.library} reusable sections. Each submitted bid adds one and new proposals start better.</small></div>`;
  // rows: search results, recent files, or a folder's subfolders and files
  let rows: Row[] = [], subs = [], what = '', crumbs: [string, string][] = [];
  if (q) { rows = A.searchDocs(q, 80).map(docRow); subs = [...A.subfolders('people'), ...A.subfolders('ctr'), ...A.subfolders('wr')].filter(x => x.name.toLowerCase().includes(q)).slice(0, 30); what = `${rows.length + subs.length} result${rows.length + subs.length === 1 ? '' : 's'} for "${esc(w.sub.q.trim())}"`; }
  else if (f === 'recent') { rows = A.recentDocs(40).map(docRow); what = 'The latest files added to the repository.'; }
  else {
    subs = A.subfolders(f); rows = rowsIn(f); const fd = A.FOLDERS.find(x => x.id === f); what = fd?.what || '';
    if (f === 'pp') what += `. You can cite ${A.pastPerfCount()} past performance reference${A.pastPerfCount() === 1 ? '' : 's'} right now.`;
    if (f.startsWith('people/')) { const e = S.employees.find(x => 'people/' + x.id === f); what = e ? `${A.titleOf(e)}. Offer letter, onboarding paperwork and the last eight weekly reports.` : 'This person has left the company.'; }
    if (f.startsWith('ctr/')) { const c = S.contracts.find(x => 'ctr/' + x.id === f); what = c ? `${buyer(c.office || c.agency)?.name || ''}. Award, modifications, CPARS notices, delivery statistics and customer kudos.` : 'This contract has ended.'; }
    if (f.startsWith('wr/')) what = 'One report per person, each manager\'s roll-up, and the company summary.';
    if (f === 'wr') what += '. Individual reports are kept for eight weeks; older weeks keep the company summary.';
    for (let x = f; x; x = A.folderParent(x)) crumbs.unshift([x, A.folderName(x)]);
  }
  const fq = (w.sub.fq || '').trim().toLowerCase(), big = !q && (subs.length > 24 || rows.length > 24);
  if (big && fq) { subs = subs.filter(x => (x.name + ' ' + (x.what || '')).toLowerCase().includes(fq)); rows = rows.filter(x => (x.name + ' ' + x.meta).toLowerCase().includes(fq)); }
  const pg = Math.max(0, Math.min(w.sub.pg || 0, Math.floor(Math.max(0, subs.length + rows.length - 1) / PAGE))), all = [...subs.map(s => ({ s })), ...rows.map(r => ({ r }))], shown = all.slice(pg * PAGE, pg * PAGE + PAGE);
  const sel = rows.find(x => x.id === w.sub.file) || (w.sub.file && !String(w.sub.file).startsWith('L') && A.docById(w.sub.file) ? docRow(A.docById(w.sub.file)) : null);
  const head = `<div class="bn-path">${ic(I.folder)}<button class="bn-cr" data-os="folder" data-v="recent">Bindery</button>${q ? `${ic(I.right)}<b>Search</b>` : f === 'recent' ? `${ic(I.right)}<b>Recent</b>` : crumbs.map(([id, n], i) => `${ic(I.right)}${i === crumbs.length - 1 ? `<b>${esc(n)}</b>` : `<button class="bn-cr" data-os="folder" data-v="${esc(id)}">${esc(n)}</button>`}`).join('')}</div><p class="sub bn-what">${what}</p>
    ${big ? `<label class="osrch bn-fq">${ic(I.search)}<input data-os-input="fq" value="${esc(w.sub.fq || '')}" placeholder="Filter this folder by name" aria-label="Filter this folder" autocomplete="off"></label>` : ''}`;
  const list = shown.map(x => x.s ? `<button class="bn-row dir" data-os="folder" data-v="${esc(x.s.id)}"><span class="bn-ic k-folder">${ic(I.folder)}</span><span class="bn-n"><b>${esc(x.s.name)}</b><small>${esc(x.s.what || '')}</small></span><time></time><i></i></button>`
    : `<button class="bn-row ${sel && sel.id === x.r.id ? 'on' : ''}" data-os="file" data-v="${esc(x.r.id)}"><span class="bn-ic k-${x.r.kind}">${ic(KIND_IC[x.r.kind])}</span><span class="bn-n"><b>${esc(x.r.name)}</b><small>${esc(x.r.meta || '')}</small></span>${x.r.when ? `<time>${day(x.r.when)}</time>` : '<time></time>'}${x.r.tag ? `<i class="otag ${x.r.tagc || ''}">${esc(x.r.tag)}</i>` : '<i></i>'}</button>`).join('');
  const pager = all.length > PAGE ? `<div class="bn-pager"><button class="obtn" data-os="pg" data-v="${pg - 1}" ${pg ? '' : 'disabled'}>${ic(I.left)}Previous</button><span>${pg * PAGE + 1} to ${Math.min(all.length, pg * PAGE + PAGE)} of ${all.length}</span><button class="obtn" data-os="pg" data-v="${pg + 1}" ${(pg + 1) * PAGE < all.length ? '' : 'disabled'}>Next${ic(I.right)}</button></div>` : '';
  let prev = `<div class="bn-prev">${empty('Select a file to preview it. Double-click to open it.', I.folder)}</div>`;
  if (sel) {
    let body = '', acts = '';
    if (sel.leg) { body = sel.leg.detail ? sel.leg.detail() : `<h2>${esc(sel.name)}</h2><p class="sub">${esc(sel.meta || '')}</p>`; acts = `${sel.leg.open ? `<button class="btn pri sm" data-os="openfile" data-v="${esc(sel.id)}">Open in ${esc(APP_BY[sel.leg.open[0]].name)}</button>` : ''}${sel.leg.act || ''}`; }
    else {
      const d = sel.doc, app = KIND_APP[d.kind], s = d.from ? A.sender(d.from) : null;
      body = d.kind === 'pdf' ? `<article class="pdfp">${pageHTML(d)}</article>` : `<div class="bn-thumb k-${d.kind}">${ic(KIND_IC[d.kind])}</div><h2>${esc(d.name)}</h2><dl class="odl"><dt>Filed</dt><dd>${long(d.day)}</dd>${s ? `<dt>From</dt><dd>${esc(s.name)}${s.title ? ', ' + esc(s.title) : ''}</dd>` : ''}<dt>Folder</dt><dd>${esc(A.folderPath(d.folder))}</dd></dl>${d.body?.t === 'wr' ? (() => { const W = A.weekByDay(d.body.w), r = W && A.weekReport(W, d.body.e); return r ? `<h3>What they did</h3><ul class="bn-ul">${r.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''; })() : ''}`;
      acts = `${app ? `<button class="btn pri sm" data-os="opendoc" data-v="${esc(d.id)}">Open in ${app[1]}</button>` : ''}${d.body?.e && S.employees.some(e => e.id === d.body.e) ? `<button class="btn sm" data-os="person" data-v="${esc(d.body.e)}">Open in Roster</button>` : ''}${(q || f === 'recent') ? `<button class="btn sm" data-os="folder" data-v="${esc(d.folder)}">Go to folder</button>` : ''}`;
    }
    prev = `<div class="bn-prev" data-keep="prev">${body}<div class="acts">${acts}</div></div>`;
  }
  return { side, tool: `<label class="osrch">${ic(I.search)}<input data-os-input="q" placeholder="Search the repository" aria-label="Search the repository" autocomplete="off"></label><span class="osp"></span>${unf ? `<button class="obtn" data-os="tofile">${ic(I.clip)}${unf} waiting to be filed</button>` : ''}<button class="obtn" data-os="folder" data-v="recent">${ic(I.recent)}Recent</button>`,
    main: `<div class="bn"><div class="bn-list" data-keep="list">${head}${shown.length ? `<div class="bn-hdr"><span></span><span>Name</span><span>Date</span><span>Status</span></div>${list}${pager}` : empty(q ? 'Nothing in the repository matches.' : 'This folder is empty.', I.folder)}</div>${prev}</div>`, cls: 'fill', sub: q ? 'Search' : f === 'recent' ? 'Recent' : A.folderName(f) };
}
export function binderyCmd(w, c, v) {
  const open = id => { const r = rowsIn(w.sub.folder).find(x => x.id === id); if (r?.leg?.open) UI.osOpen(r.leg.open[0], { sub: r.leg.open[1] }); else if (!String(id).startsWith('L')) { const d = A.docById(id); if (d && d.kind !== 'pdf') openDoc(id); } };
  if (c === 'folder') { w.sub.folder = v; w.sub.file = ''; w.sub.pg = 0; w.sub.fq = ''; w.sub.q = ''; const i = w.el?.querySelector('[data-os-input="q"]'); if (i) i.value = ''; w.scrollTop = true; return true; }
  if (c === 'file') { if (w.sub.file === v) open(v); w.sub.file = v; return true; }
  if (c === 'openfile') { open(v); return true; }
  if (c === 'pg') { w.sub.pg = Math.max(0, +v); w.scrollTop = true; return true; }
  if (c === 'tofile') { UI.osOpen('mail', { sub: { box: 'tofile', mail: '' } }); return true; }
  return docCmd(w, c, v);
}
/** For the Roster profile: a person's reports on file. */
export function personReportsHTML(e) {
  const ws = A.personWeeks(e.id); if (!ws.length) return '';
  const last = ws[0];
  return `<details class="rolebrief wkrep"><summary>Weekly reports (${ws.length} on file)${last.rep.idle ? ' · <b class="bad">idle last week</b>' : ''}</summary>${ws.slice(0, 4).map(x => `<p><b>Week ending ${day(x.d)}.</b> ${esc(x.rep.lines.join(' '))}</p>`).join('')}<p><button class="linkbtn" data-mgo="bindery|folder|people/${e.id}">Open their folder in Bindery</button> · <button class="linkbtn" data-mgo="relay|t|t:e:${e.id}">Message in Relay</button> · <button class="linkbtn" data-mgo="cal|meet1|${e.id}">Set up a meeting</button></p></details>`;
}
UI.personReports = personReportsHTML;

// ---------- Tabula and Podium: open a repository file ----------
const COLS = 'ABCDEFGHIJKLMNOP';
function sheetHTML(w, rows: Cell[][], ncol: number, widths: number[]) {
  const sel = w.sub.cell || 'A1', cm = /^([A-Z])(\d+)$/.exec(sel), sc = cm ? COLS.indexOf(cm[1]) : 0, sr = cm ? +cm[2] - 1 : 0;
  const at = rows[sr]?.[sc] || {}, shown = at.f || at.v || '';
  const colg = `<colgroup><col style="width:44px">${widths.map(x => `<col style="width:${x}px">`).join('')}</colgroup>`;
  const head = `<tr><th class="sh-corner"></th>${Array.from({ length: ncol }, (_, i) => `<th class="${i === sc ? 'on' : ''}">${COLS[i]}</th>`).join('')}</tr>`;
  const body = rows.map((r, ri) => { let ci = 0, out = `<tr><th class="${ri === sr ? 'on' : ''}">${ri + 1}</th>`; while (ci < ncol) { const c = r[ci] || {}, id = COLS[ci] + (ri + 1); out += `<td class="${c.c || ''} ${id === sel ? 'sel' : ''}" ${c.span ? `colspan="${c.span}"` : ''} data-os="cell" data-v="${id}">${esc(c.v ?? '')}</td>`; ci += c.span || 1; } return out + '</tr>'; }).join('');
  return `<div class="sh"><div class="sh-fx"><b>${sel}</b><i>fx</i><span>${esc(shown)}</span></div><div class="sh-scroll" data-keep="sheet"><table class="sh-t">${colg}<thead>${head}</thead><tbody>${body}</tbody></table></div></div>`;
}
export const isRepo = (v) => String(v || '').startsWith('d:');
export function docGridParts(w) {
  css();
  const id = String(w.sub.sheet).slice(2), d = A.docById(id), sh = d && docSheet(id), tabs = docSheets(w.sub.sheet);
  const s = d?.from ? A.sender(d.from) : null;
  const tool = `<span class="q-file">${ic(I.sheet)}<b>${esc(d ? d.name : 'Missing sheet')}</b><small>Read only${s ? ` · from ${esc(s.name)}` : ''}${d?.body?.t === 'dstat' ? ' · live from company records' : d ? ' · numbers as of ' + long(d.day) : ''}</small></span><span class="osp"></span>${d ? `<button class="obtn" data-os="reveal" data-v="${esc(d.id)}">${ic(I.folder)}Show in Bindery</button>` : ''}<button class="obtn" data-os="sheet" data-v="">${ic(I.left)}Pricing and statements</button>`;
  const foot = `<div class="sh-tabs">${tabs.map(([k, n]) => `<button class="${k === w.sub.sheet ? 'on' : ''}" data-os="sheet" data-v="${esc(k)}">${esc(n)}</button>`).join('')}</div>`;
  return { tool, main: sh ? sheetHTML(w, sh.rows, sh.ncol, sh.widths) : empty('That sheet is no longer in the repository.', I.sheet), foot, cls: 'fill', sub: d ? docSheetName(id) : 'Missing sheet' };
}
export function docPodiumParts(w) {
  css();
  const id = String(w.sub.deck).slice(2), d = A.docById(id), ds = docDecks(w.sub.deck);
  const sl = docSlides(id), i = Math.max(0, Math.min(sl.length - 1, w.sub.slide || 0)); w.sub.slide = i;
  const side = `<label class="pd-deck"><span>Deck</span><select data-os-change="deck" aria-label="Deck">${ds.map(([k, n]) => `<option value="${esc(k)}" ${k === w.sub.deck ? 'selected' : ''}>${esc(n)}</option>`).join('')}<option value="qbr">Quarterly business review</option><option value="co">Company overview</option></select></label>${sl.map((s, j) => `<button class="pd-th ${j === i ? 'on' : ''}" data-os="slide" data-v="${j}"><span>${j + 1}</span><div class="pd-mini"><div class="slide ${s.k || ''}"><div class="sl-in">${s.h}</div></div></div></button>`).join('')}`;
  const cur = sl[i], s = d?.from ? A.sender(d.from) : null;
  return { side, tool: `<span class="q-file">${ic(I.deck)}<b>${esc(d ? d.name : 'Missing deck')}</b><small>${sl.length} slides${s ? ` · from ${esc(s.name)}` : ''}</small></span><span class="osp"></span>${d ? `<button class="obtn" data-os="reveal" data-v="${esc(d.id)}">${ic(I.folder)}Show in Bindery</button>` : ''}<button class="obtn" data-os="slide" data-v="${i - 1}" ${i === 0 ? 'disabled' : ''} aria-label="Previous slide">${ic(I.left)}</button><button class="obtn" data-os="slide" data-v="${i + 1}" ${i >= sl.length - 1 ? 'disabled' : ''} aria-label="Next slide">${ic(I.right)}</button><button class="obtn pri" data-os="present">${w.sub.present ? 'Stop presenting' : 'Present'}</button>`,
    main: `<div class="pd-stage ${w.sub.present ? 'live' : ''}"><div class="slide big ${cur?.k || ''}"><div class="sl-in">${cur ? cur.h : ''}</div></div></div>`, cls: 'fill' + (w.sub.present ? ' present' : ''), sub: `Slide ${i + 1} of ${sl.length}`, foot: `<span>Slide ${i + 1} of ${sl.length}</span><span>${esc(cur?.t || '')}</span><span class="osp"></span><span>${d ? esc(A.folderPath(d.folder)) : ''}</span>` };
}
