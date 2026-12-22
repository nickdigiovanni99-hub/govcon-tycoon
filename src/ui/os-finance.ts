// @ts-nocheck
// Finance app views (GovOS "Finance"): an FP&A-style overview, the three statements with monthly, quarterly and
// annual views, the business waterfall with drill-down, indirect rates and pools, the labor category pricing tool,
// forecasting with scenarios and variance, contract billing terms, receivables, compliance checks and capital.
// Depth grows with the finance team (src/sim/finstaff.ts): locked views say who unlocks them.
import * as A from '../api';
import { btn, oppTags } from './desk';
const { G, money, moneyShort, dateLabel, buyer, FUNCTIONS } = A as any;
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = d => dateLabel(d, { month: 'short', day: 'numeric' });
const d0 = v => { const r = Math.round(v) || 0; return r < 0 ? `(${Math.abs(r).toLocaleString('en-US')})` : r.toLocaleString('en-US'); };
const usd = v => (v < 0 ? '-$' : '$') + Math.round(Math.abs(v)).toLocaleString('en-US');
const pc = (v, f = 1) => isFinite(v) ? (v * 100).toFixed(f) + '%' : '–';
const tip = s => `data-tip="${esc(s)}"`;
const CT = t => A.CTYPES[t];
const ctTag = t => `<i class="otag fx-ct fx-${t}" ${tip(CT(t).name + ': ' + CT(t).billing)}>${CT(t).short}</i>`;

const CSS = `
.fx{container-type:inline-size;font-variant-numeric:tabular-nums}
.fx-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:-4px 0 14px}.fx-bar .osp{flex:1}.fx-bar small{color:var(--os-mut);font-size:12px}
.fx-st{width:100%;border-collapse:collapse;font-size:13px}.fx-st th{font-size:11.5px;color:var(--os-mut);font-weight:700;text-align:right;padding:6px 8px;border-bottom:1px solid var(--os-bd);white-space:nowrap}.fx-st th:first-child{text-align:left}
.fx-st td{padding:5px 8px;color:var(--ink);text-align:right;white-space:nowrap;border-bottom:1px solid light-dark(rgba(16,32,64,.05),rgba(255,255,255,.04))}.fx-st td:first-child{text-align:left;white-space:normal;color:var(--ink)}
.fx-st tr.sec td{padding-top:14px;font-size:11.5px;font-weight:700;color:var(--os-mut);letter-spacing:.03em;text-transform:uppercase;border-bottom:0}
.fx-st tr.ind td:first-child{padding-left:22px;color:var(--os-mut)}
.fx-st tr.sub td{font-weight:650;border-top:1px solid var(--os-bd)}.fx-st tr.tot td{font-weight:750;border-top:1px solid var(--ink);border-bottom:3px double var(--os-bd)}
.fx-st tr.pct td{font-size:12px;color:var(--os-mut);font-style:italic}.fx-st td.neg{color:var(--red)}.fx-st tr.chk td{font-size:12px;color:var(--os-mut)}
.fx-st tr[data-os]{cursor:pointer}.fx-st tr[data-os]:hover td{background:var(--os-hov)}
.fx-scroll{overflow-x:auto;scrollbar-width:thin}
.fx-lock{display:flex;gap:12px;align-items:center;border:1px dashed var(--os-bd);border-radius:12px;padding:14px 16px;margin-bottom:14px;color:var(--os-mut);font-size:13px;background:light-dark(#f8f9fb,#111b2b)}.fx-lock svg{width:22px;height:22px;flex:none}.fx-lock b{color:var(--ink)}
.fx-ct{font-variant:small-caps}.fx-ct.fx-ffp{background:color-mix(in srgb,var(--blue) 14%,transparent);color:var(--blue)}.fx-ct.fx-tm{background:color-mix(in srgb,var(--teal) 15%,transparent);color:var(--teal)}.fx-ct.fx-lh{background:color-mix(in srgb,var(--teal) 9%,transparent);color:var(--teal)}.fx-ct.fx-cpff{background:color-mix(in srgb,var(--gold) 20%,transparent);color:var(--amber)}
.fx svg.fx-wf *,.fx svg.fx-chart *{stroke:none}.fx svg.fx-wf line,.fx svg.fx-chart line{stroke:var(--os-bd);stroke-width:1}.fx svg.fx-chart path.l{stroke:var(--blue);stroke-width:2}.fx svg.fx-chart circle{stroke:var(--os-wb);stroke-width:2}
.fx .okpis{grid-template-columns:repeat(auto-fit,minmax(122px,1fr))}
.fx-wf{display:block;width:100%;height:auto}.fx-wf text{font-size:11px;fill:var(--os-mut)}.fx-wf .v{fill:var(--ink);font-weight:650}
.fx-wf rect.p{fill:var(--teal)}.fx-wf rect.n{fill:color-mix(in srgb,var(--red) 75%,transparent)}.fx-wf rect.t{fill:var(--blue)}.fx-wf line{stroke:var(--os-bd)}
.fx-wf rect:hover{filter:brightness(1.12)}
.fx-chart{display:block;width:100%;height:auto}.fx-chart text{font-size:10.5px;fill:var(--os-mut)}.fx-chart .g{stroke:var(--os-bd)}.fx-chart rect.r{fill:var(--teal)}.fx-chart rect.c{fill:color-mix(in srgb,var(--os-mut) 45%,transparent)}.fx-chart rect.f{fill:color-mix(in srgb,var(--teal) 45%,transparent)}.fx-chart path.l{fill:none;stroke:var(--blue);stroke-width:2}.fx-chart circle{fill:var(--blue);stroke:var(--os-wb);stroke-width:2}
.fx-leg{display:flex;gap:14px;font-size:12px;color:var(--os-mut);margin-top:4px}.fx-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}
.fx-sl{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px 18px;margin:4px 0 12px}.fx-sl label{display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:600}.fx-sl input{width:100%;accent-color:var(--os-acc)}.fx-sl output{font-weight:700;color:var(--ink)}
.fx-heat td.h{font-weight:650}.fx-tight td,.fx-tight th{padding:5px 5px}.fx-rate{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:14px}
.fx-mtr{height:8px;border-radius:4px;background:light-dark(#edf0f4,#0f1828);overflow:hidden;min-width:70px}.fx-mtr i{display:block;height:100%;background:var(--teal);border-radius:4px}.fx-mtr.w i{background:var(--amber)}.fx-mtr.b i{background:var(--red)}
.fx-team{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:10px}.fx-team div{border:1px solid var(--os-bd);border-radius:10px;padding:10px 12px;font-size:12.5px}.fx-team b{display:block;font-size:13.5px}.fx-team .ok{color:var(--green);font-weight:650}.fx-team small{color:var(--os-mut);display:block;margin-top:3px}
.fx-chk{border:1px solid var(--os-bd);border-left:4px solid var(--amber);border-radius:10px;padding:12px 14px;margin-bottom:12px}.fx-chk h3{margin:0 0 4px;font-size:14.5px}.fx-chk p{margin:0 0 10px;font-size:13px;color:var(--os-mut)}.fx-opts{display:flex;flex-wrap:wrap;gap:8px}.fx-opts button{display:flex;flex-direction:column;align-items:flex-start;text-align:left;max-width:260px}.fx-opts small{font-weight:400;color:var(--os-mut);font-size:11.5px;white-space:normal}
.fx-terms{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;font-size:12.5px;color:var(--mut);margin:6px 0}.fx-terms b{color:var(--ink)}.fx-terms details{flex-basis:100%}.fx-terms summary{cursor:pointer;font-weight:600}.fx-terms ul{margin:6px 0 0;padding-left:18px}
@container (max-width:640px){.fx-st{font-size:12px}.fx-st td,.fx-st th{padding:4px 5px}}
`;
let cssDone = false;
const css = () => { if (cssDone) return; cssDone = true; const st = document.createElement('style'); st.id = 'os-finance-css'; st.textContent = CSS; document.head.appendChild(st); };
const LOCK = 'M6 11h12v9H6zM9 11V8a3 3 0 016 0v3';
const locked = (k: string, what: string) => `<div class="fx-lock"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${LOCK}"/></svg><span><b>${esc(what)}:</b> hire ${esc(A.UNLOCK_NEEDS[k])} to unlock.</span></div>`;
const seg = (key: string, cur: string, opts: [string, string, boolean?][]) => `<div class="oseg" role="group">${opts.map(([v, l, dis]) => `<button class="${cur === v ? 'on' : ''}" data-os="fx" data-v="${key}|${v}" ${dis ? 'disabled ' + tip('Locked: needs ' + A.UNLOCK_NEEDS.statements) : ''}>${l}</button>`).join('')}</div>`;
const hero = (h: string, p: string, act = '') => `<div class="ohero"><div><h1>${h}</h1><p>${p}</p></div>${act ? `<div class="ohero-act">${act}</div>` : ''}</div>`;
const kpi = (l, v, s = '', cls = '') => `<div class="okpi ${cls}"><span>${l}</span><b>${v}</b>${s ? `<small>${s}</small>` : ''}</div>`;
const noBooks = () => `<div class="oempty"><p>Your first month closes on ${day(31)}. The statements fill in then.</p></div>`;

// ---------- overview ----------
function home(w) {
  const S = G.S, last = S.months[S.months.length - 1];
  const bb = A.borrowingBase(), rw = A.runway(), bl = A.backlog(), u = A.utilization(), t12 = A.periods('m', 12), is12 = A.incomeStatement({ months: t12.flatMap(p => p.months) });
  const pr = A.provisional(), act = A.actual(12), open = A.openChecks().length, errs = ((S.fin || {}).errs || []).filter(e => e.d > S.day - 90).length;
  const alerts = [];
  if (open) alerts.push([`${open} compliance check${open > 1 ? 's' : ''} waiting for an answer`, 'comp', 'bad']);
  for (const c of S.contracts) { const T = A.terms(c); if (T.held > 1) alerts.push([`${c.title}: ${moneyShort(T.held)} of work waiting to be billed (${A.isFrozen(c) ? 'billing hold' : 'funding'})`, 'contracts', 'mid']); if (T.ceilAsk) alerts.push([`${c.title} hit its ceiling: ceiling increase requested`, 'contracts', 'bad']); }
  if (errs) alerts.push([`${errs} invoice problem${errs > 1 ? 's' : ''} in the last 90 days`, 'inv', 'mid']);
  if (rw.months < 4) alerts.push([`Cash runway ${rw.months.toFixed(1)} months at the current burn`, 'fcst', 'bad']);
  const t = A.finTeam(), have = Object.entries(A.FIN_ROLES).filter(([k]) => t[k].length).map(([, r]) => r.name);
  return hero('Finance', `${last ? 'Books closed through ' + A.monthName(last.m) + '.' : 'No month closed yet.'} ${have.length ? 'Finance team: ' + have.join(', ') + '.' : 'You keep the books yourself. Finance hires unlock deeper reports and cut errors.'}`)
    + `<div class="okpis">${kpi('Cash', moneyShort(S.cash), S.cash < 0 ? 'Drawing on the credit line' : moneyShort(bb.avail) + ' credit available')}${kpi('Receivables', moneyShort(S.ar), 'DSO ' + A.dso() + ' days')}${kpi('Backlog', moneyShort(bl.total), moneyShort(bl.funded) + ' funded')}${kpi('Revenue, 12 months', moneyShort(is12.revenue), is12.revenue ? pc(is12.operating / is12.revenue) + ' operating margin' : '')}${kpi('Burden', act.dl ? act.burden.toFixed(2) + 'x' : '–', 'Provisional ' + pr.burden.toFixed(2) + 'x')}${kpi('Utilization', pc(u.rate, 0), u.bench ? u.bench + ' on the bench, ' + moneyShort(u.benchCost) + ' a month' : 'Nobody on the bench')}</div>`
    + (alerts.length ? `<section class="ocard"><h2>Needs attention</h2><table class="otbl"><tbody>${alerts.slice(0, 8).map(([t2, tab, k]) => `<tr data-os="tab" data-v="${tab}"><td><i class="otag ${k}">${k === 'bad' ? 'Act' : 'Watch'}</i> ${esc(t2)}</td></tr>`).join('')}</tbody></table></section>` : '')
    + `<section class="ocard"><h2>Revenue and cost by month</h2>${t12.length ? trendChart(t12) : '<p class="sub">Fills in after the first month closes.</p>'}</section>`
    + `<section class="ocard"><h2>Contract mix</h2>${mixTable()}</section>`;
}
function trendChart(per) {
  const rows = per.map(p => ({ l: p.label, is: A.incomeStatement(p) })), W = 720, H = 170, pad = 46, bw = (W - pad * 2) / rows.length;
  const max = Math.max(1, ...rows.map(r => Math.max(r.is.revenue, r.is.revenue - r.is.net)));
  const y = v => H - 20 - v / max * (H - 34);
  return `<svg class="fx-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Revenue and total cost by month">${[0.5, 1].map(f => `<line class="g" x1="${pad}" x2="${W - 4}" y1="${y(max * f)}" y2="${y(max * f)}"/><text x="0" y="${y(max * f) + 3}">${moneyShort(max * f)}</text>`).join('')}
    ${rows.map((r, i) => { const x = pad + i * bw, c = r.is.revenue - r.is.net; return `<g><title>${r.l}: revenue ${money(r.is.revenue)}, total cost ${money(c)}, net ${money(r.is.net)}</title><rect class="r" x="${x + bw * 0.14}" y="${y(Math.max(0, r.is.revenue))}" width="${bw * 0.34}" height="${Math.max(0, H - 20 - y(Math.max(0, r.is.revenue)))}" rx="3"/><rect class="c" x="${x + bw * 0.52}" y="${y(Math.max(0, c))}" width="${bw * 0.34}" height="${Math.max(0, H - 20 - y(Math.max(0, c)))}" rx="3"/><text x="${x + bw / 2}" y="${H - 5}" text-anchor="middle">${r.l}</text></g>`; }).join('')}</svg>
    <div class="fx-leg"><span><i style="background:var(--teal)"></i>Revenue</span><span><i style="background:color-mix(in srgb,var(--mut) 45%,transparent)"></i>Total cost</span></div>`;
}
function mixTable() {
  const S = G.S, by = {};
  for (const c of S.contracts) { const t = A.ctypeOf(c), b = (by[t] ||= { n: 0, ann: 0, sla: 0 }); b.n++; b.ann += c.annual; if (A.terms(c).sla) b.sla++; }
  const p = A.periods('m', 12), wf = p.length ? A.waterfall({ months: p.flatMap(x => x.months), label: '', key: '', first: p[0].first, last: p[p.length - 1].last }, 'type') : null;
  const ks = Object.keys(A.CTYPES).filter(k => by[k] || wf?.rows.some(r => r.key === k));
  if (!ks.length) return '<p class="sub">No contracts yet.</p>';
  return `<table class="fx-st"><thead><tr><th>Type</th><th>Contracts</th><th>Annual value</th><th>With SLAs</th><th>Revenue, 12 mo</th><th>Gross margin</th><th>Operating margin</th></tr></thead><tbody>${ks.map(k => { const b = by[k] || { n: 0, ann: 0, sla: 0 }, r = wf?.rows.find(x => x.key === k); return `<tr><td>${ctTag(k)} ${CT(k).name}</td><td>${b.n}</td><td>${usd(b.ann)}</td><td>${b.sla}</td><td>${r ? usd(r.rev) : '–'}</td><td>${r && r.rev ? pc(r.gm / r.rev) : '–'}</td><td class="${r && r.op < 0 ? 'neg' : ''}">${r && r.rev ? pc(r.op / r.rev) : '–'}</td></tr>`; }).join('')}</tbody></table><p class="sub">Margins spread fringe, overhead and G&amp;A on each type's direct labor at the period's actual rates.</p>`;
}

// ---------- statements ----------
function statements(w) {
  const S = G.S; if (!S.months.length) return hero('Statements', 'Income statement, balance sheet and cash flow.') + noBooks();
  const full = A.UNLOCK.statements(), kind = w.sub.st || 'is', per = full ? (w.sub.per || 'm') : 'm';
  const ps = A.periods(per, per === 'm' ? (full ? 6 : 3) : per === 'q' ? 5 : 3);
  const bar = `<div class="fx-bar">${seg('st', kind, [['is', 'Income statement'], ['bs', 'Balance sheet'], ['cf', 'Cash flow', !full]])}<span class="osp"></span>${seg('per', per, [['m', 'Monthly'], ['q', 'Quarterly', !full], ['a', 'Annual', !full]])}</div>`;
  let body = '';
  if (!ps.length) body = `<p class="sub">No complete ${per === 'q' ? 'quarter' : 'year'} yet.</p>`;
  else if (kind === 'bs') body = bsTable(ps);
  else if (kind === 'cf' && full) body = cfTable(ps);
  else body = isTable(ps);
  return hero('Statements', kind === 'bs' ? 'What the company owns and owes at each period end. Equity rolls forward from net income, owner draws and capital.' : kind === 'cf' ? 'Indirect method: net income, then the change in working capital, investing and financing. Ending cash matches the bank.' : 'Revenue down to net income, with fringe spread over the labor it rides on and indirect costs in their pools.')
    + bar + (full ? '' : locked('statements', 'The cash flow statement and quarterly and annual views')) + `<section class="ocard fx-scroll">${body}</section>`;
}
const hdr = ps => `<thead><tr><th>${''}</th>${ps.map(p => `<th>${esc(p.label)}</th>`).join('')}</tr></thead>`;
const row = (label, vals, cls = '', f = d0) => `<tr class="${cls}"><td>${label}</td>${vals.map(v => v == null ? '<td>–</td>' : `<td class="${v < -0.5 && cls !== 'pct' ? 'neg' : ''}">${f(v)}</td>`).join('')}</tr>`;
function isTable(ps) {
  const I = ps.map(A.incomeStatement), g = k => I.map(x => x[k]), neg = k => I.map(x => -x[k]);
  const m = k => I.map(x => x.revenue ? x[k] / x.revenue : null), pf = v => pc(v);
  return `<table class="fx-st">${hdr(ps)}<tbody>${row('Revenue', g('revenue'), 'sub')}${row('Direct labor', neg('direct'), 'ind')}${row('Fringe on direct labor', neg('fDL'), 'ind')}${row('Gross margin', g('gross'), 'sub')}${row('Gross margin %', m('gross'), 'pct', pf)}
    ${row('Overhead: delivery support, rent, IT, bench', neg('overhead'), 'ind')}${row('G&amp;A: corporate staff, B&amp;P, BD, recruiting', neg('ga'), 'ind')}${I.some(x => Math.abs(x.other) > 0.5) ? row('Other income', g('other'), 'ind') : ''}
    ${I.some(x => x.dep > 0.5) ? row('Includes depreciation', neg('dep'), 'chk') : ''}${row('Operating income', g('operating'), 'sub')}${row('Operating margin', m('operating'), 'pct', pf)}${row('EBITDA (operating income before depreciation)', g('ebitda'), 'ind')}${row('Interest', neg('interest'), 'ind')}${row('Net income', g('net'), 'tot')}${row('Net margin', m('net'), 'pct', pf)}
    ${row('Unallowable costs included (interest, founder expenses)', I.map(x => x.unallow), 'chk')}</tbody></table>`;
}
function bsTable(ps) {
  { const has = ps.filter(p => A.balanceSheet(p)); if (has.length) ps = has; }
  const B = ps.map(A.balanceSheet); if (!B.some(Boolean)) return `<p class="sub">The balance sheet starts with the next month close. Earlier months were closed before these books existed.</p>`;
  const g = k => B.map(b => b ? b[k] : null), sum = f => B.map(b => b ? f(b) : null);
  const A_ = b => b.cash + b.ar + b.unb + b.pre + b.gw + (b.ppe || 0), L = b => b.loc + b.ap + b.accr + b.loans;
  return `<table class="fx-st">${hdr(ps)}<tbody><tr class="sec"><td colspan="${ps.length + 1}">Assets</td></tr>${row('Cash', g('cash'), 'ind')}${row('Accounts receivable, billed', g('ar'), 'ind')}${row('Unbilled receivables', g('unb'), 'ind')}${row('Prepaid expenses', g('pre'), 'ind')}${row('Furniture, IT and build-out, net', sum(b => b.ppe || 0), 'ind')}${row('Goodwill from acquisitions', g('gw'), 'ind')}${row('Total assets', sum(A_), 'sub')}
    <tr class="sec"><td colspan="${ps.length + 1}">Liabilities</td></tr>${row('Accounts payable', g('ap'), 'ind')}${row('Accrued payroll and benefits', g('accr'), 'ind')}${row('Line of credit', g('loc'), 'ind')}${row('Term loans', g('loans'), 'ind')}${row('Total liabilities', sum(L), 'sub')}
    <tr class="sec"><td colspan="${ps.length + 1}">Equity</td></tr>${row('Equity when these books began', g('open'), 'ind')}${row('Capital contributed since', g('contrib'), 'ind')}${row('Owner distributions since', sum(b => -b.dist), 'ind')}${row('Net income since', g('re'), 'ind')}${row('Total equity', g('eq'), 'sub')}
    ${row('Total liabilities and equity', sum(b => L(b) + b.eq), 'tot')}${row('Check: assets less liabilities and equity', g('diff'), 'chk', v => Math.abs(v) < 1 ? 'Balances' : usd(v))}</tbody></table>`;
}
function cfTable(ps) {
  { const has = ps.filter(p => A.cashFlow(p)); if (has.length) ps = has; }
  const C = ps.map(A.cashFlow); if (!C.some(Boolean)) return `<p class="sub">A cash flow statement needs a balance sheet on both ends of the period. It starts after two month closes with these books.</p>`;
  const g = f => C.map(c => c ? f(c) : null);
  return `<table class="fx-st">${hdr(ps)}<tbody><tr class="sec"><td colspan="${ps.length + 1}">Operating activities</td></tr>${row('Net income', g(c => c.op.ni), 'ind')}${row('Add back depreciation', g(c => c.op.dep || 0), 'ind')}${row('Change in billed receivables', g(c => c.op.ar), 'ind')}${row('Change in unbilled receivables', g(c => c.op.unb), 'ind')}${row('Change in prepaid expenses', g(c => c.op.pre), 'ind')}${row('Change in accounts payable', g(c => c.op.ap), 'ind')}${row('Change in accrued payroll', g(c => c.op.accr), 'ind')}${row('Cash from operations', g(c => c.cfo), 'sub')}
    <tr class="sec"><td colspan="${ps.length + 1}">Investing activities</td></tr>${row('Acquisitions', g(c => c.acq), 'ind')}${row('Furniture, IT and build-out', g(c => c.cap || 0), 'ind')}${row('Cash from investing', g(c => c.cfi), 'sub')}
    <tr class="sec"><td colspan="${ps.length + 1}">Financing activities</td></tr>${row('Term loans, net', g(c => c.loans), 'ind')}${row('Line of credit, net', g(c => c.loc), 'ind')}${row('Capital contributed', g(c => c.inv), 'ind')}${row('Owner distributions', g(c => c.owner), 'ind')}${row('Cash from financing', g(c => c.cff), 'sub')}
    ${row('Net change in cash', g(c => c.net), 'sub')}${row('Cash at start of period', g(c => c.beg), 'ind')}${row('Cash at end of period', g(c => c.end), 'tot')}${row('Check: ties to the bank', g(c => c.gap), 'chk', v => Math.abs(v) < 1 ? 'Ties' : usd(v))}</tbody></table>`;
}

// ---------- waterfall ----------
function fall(w) {
  const S = G.S; if (!S.months.length) return hero('Waterfall', 'Revenue down to net margin.') + noBooks();
  const rng = w.sub.wr || 'ttm', drill = w.sub.wd || 'contract';
  const ms = S.months.slice(rng === 'm' ? -1 : rng === 'q' ? -3 : -12);
  const P = { months: ms, label: '', key: '', first: ms[0].m, last: ms[ms.length - 1].m }, wf = A.waterfall(P, drill), I = wf.is;
  const steps = [['Revenue', I.revenue, 't'], ['Direct labor', -I.direct, 'n'], ['Fringe', -I.fDL, 'n'], ['Gross margin', I.gross, 't'], ['Overhead', -I.overhead, 'n'], ['G&A', -I.ga, 'n'], ...(Math.abs(I.other) > 0.5 ? [['Other', I.other, I.other >= 0 ? 'p' : 'n']] : []), ['Operating', I.operating, 't'], ['Interest', -I.interest, 'n'], ['Net income', I.net, 't']];
  const W = 760, H = 230, top = 22, base = H - 34, max = Math.max(1, I.revenue), sc = v => v / max * (base - top), bw = W / steps.length;
  let run = 0;
  const bars = steps.map(([l, v, k], i) => { let y0, y1; if (k === 't') { y0 = 0; y1 = v; run = v; } else { y0 = run; y1 = run + v; run = y1; } const lo = Math.min(y0, y1), hi = Math.max(y0, y1), x = i * bw + bw * 0.16;
    return `<g><title>${l}: ${money(v)}${I.revenue ? ' (' + pc(v / I.revenue) + ' of revenue)' : ''}</title><rect class="${k}" x="${x}" y="${base - sc(Math.max(0, hi))}" width="${bw * 0.68}" height="${Math.max(1.5, sc(hi - lo))}" rx="3"/><text class="v" x="${x + bw * 0.34}" y="${base - sc(Math.max(0, hi)) - 5}" text-anchor="middle">${moneyShort(v)}</text><text x="${x + bw * 0.34}" y="${H - 16}" text-anchor="middle">${l}</text><text x="${x + bw * 0.34}" y="${H - 3}" text-anchor="middle">${I.revenue ? pc(v / I.revenue, 0) : ''}</text></g>`; }).join('');
  const tbl = `<table class="fx-st"><thead><tr><th>${{ contract: 'Contract', customer: 'Customer', type: 'Contract type', function: 'Function', division: 'Division' }[drill]}</th><th>Revenue</th><th>Direct labor</th><th>Fringe</th><th>Gross margin</th><th>Overhead</th><th>G&amp;A</th><th>Operating</th><th>Op. margin</th></tr></thead><tbody>${wf.rows.slice(0, 40).map(r => `<tr><td>${drill === 'type' ? ctTag(r.key) + ' ' : ''}${esc(drill === 'customer' ? (buyer(r.name)?.short || r.name) : drill === 'function' ? (FUNCTIONS[r.name]?.name || r.name) : r.name)}</td><td>${d0(r.rev)}</td><td>${d0(-r.dl)}</td><td>${d0(-r.fringe)}</td><td>${r.rev ? pc(r.gm / r.rev) : '–'}</td><td>${d0(-r.oh)}</td><td>${d0(-r.ga)}</td><td class="${r.op < 0 ? 'neg' : ''}">${d0(r.op)}</td><td class="${r.op < 0 ? 'neg' : ''}">${r.rev ? pc(r.op / r.rev) : '–'}</td></tr>`).join('') || '<tr><td colspan="9">No contract activity in this period.</td></tr>'}</tbody></table>`;
  return hero('Business waterfall', 'Each dollar of revenue down to net income. The drill-down spreads fringe, overhead and G&amp;A on each row\'s direct labor at the period\'s actual rates.')
    + `<div class="fx-bar">${seg('wr', rng, [['m', 'Last month'], ['q', 'Last quarter'], ['ttm', 'Last 12 months']])}<span class="osp"></span><small>Drill down by</small>${seg('wd', drill, [['contract', 'Contract'], ['customer', 'Customer'], ['type', 'Type'], ['function', 'Function'], ...(A.divs().length ? [['division', 'Division']] : [])])}</div>`
    + `<section class="ocard"><svg class="fx-wf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Revenue to net income waterfall"><line x1="0" x2="${W}" y1="${base}" y2="${base}"/>${bars}</svg></section><section class="ocard fx-scroll">${tbl}</section>`;
}

// ---------- rates ----------
function rates(w) {
  const S = G.S; if (!S.months.length) return hero('Indirect rates', 'Fringe, overhead and G&amp;A from your books.') + noBooks();
  const a = A.actual(12), pr = A.provisional(), deep = A.UNLOCK.rates();
  const card = (l, v, p, note) => kpi(l, pc(v), `Provisional ${pc(p)} · ${note}`);
  let out = hero('Indirect rates', 'Trailing twelve months. Costs sort into pools; each pool divides by its base. Cost-plus contracts bill provisional rates and settle to actual at fiscal year end.')
    + `<div class="fx-rate">${card('Fringe', a.fr, pr.fr, 'benefits / all salaries')}${card('Overhead', a.ohr, pr.ohr, 'support / direct labor')}${card('G&A', a.gar, pr.gar, 'corporate / total cost input')}${kpi('Burden', a.dl ? a.burden.toFixed(3) + 'x' : '–', `Provisional ${pr.burden.toFixed(3)}x. Cost of $1 of direct salary`)}${kpi('Wrap rate with 7% fee', a.dl ? (a.burden * 1.07).toFixed(2) + 'x' : '–', 'Price of $1 of direct salary')}</div>`
    + `<section class="ocard"><h2>Provisional and actual</h2><p class="sub">${esc(pr.how)} ${a.burden > pr.burden + 0.02 ? 'Actual is running above provisional: cost-plus work is underbilled now and the year-end true-up bills the difference.' : a.burden < pr.burden - 0.02 ? 'Actual is running below provisional: you are overbilling cost-plus work, and the year-end true-up credits it back.' : 'Provisional and actual are close: the year-end true-up will be small.'}</p></section>`;
  if (!deep) return out + locked('rates', 'Rate pools, bases and the headcount what-if');
  const tr = (l, pool, base, r, note) => `<tr><td>${l}<small style="display:block;color:var(--os-mut);font-size:11.5px">${note}</small></td><td>${d0(pool)}</td><td>${d0(base)}</td><td>${pc(r)}</td></tr>`;
  out += `<section class="ocard fx-scroll"><h2>Pools and bases, last 12 months</h2><table class="fx-st"><thead><tr><th>Pool</th><th>Pool cost</th><th>Base</th><th>Rate</th></tr></thead><tbody>${tr('Fringe', a.fringe, a.sal, a.fr, 'Health, leave and payroll taxes over every salary')}${tr('Overhead', a.oh, a.dl, a.ohr, 'Ops staff, insurance, IT, rent, software, bench and their fringe, over direct labor')}${tr('G&amp;A', a.ga, a.tci, a.gar, 'Corporate staff, B&amp;P, BD, recruiting, training, bonuses and their fringe, over total cost input')}${row('Unallowable, kept out of every pool', [a.unallow], 'chk')}</tbody></table></section>`;
  const hist = A.rateHistory(12);
  out += `<section class="ocard fx-scroll"><h2>Monthly rates</h2><table class="fx-st"><thead><tr><th></th>${hist.map(h => `<th>${A.monthName(h.m)}</th>`).join('')}</tr></thead><tbody>${row('Fringe', hist.map(h => h.fr), '', pc)}${row('Overhead', hist.map(h => h.ohr), '', pc)}${row('G&amp;A', hist.map(h => h.gar), '', pc)}${row('Burden', hist.map(h => h.burden), 'sub', v => v.toFixed(2) + 'x')}</tbody></table></section>`;
  const ab = +(w.sub.ab ?? 10), ai = +(w.sub.ai ?? 2), x = A.whatIf(ab, ai), x0 = A.whatIf(0, 0);
  const dl = (v, b) => `${pc(v)} <small style="color:var(--os-mut)">${v - b >= 0 ? '+' : ''}${((v - b) * 100).toFixed(1)}</small>`;
  out += `<section class="ocard"><h2>What if you add people</h2><p class="sub">Last three months, annualized. Billable hires spread overhead and G&amp;A thinner; corporate hires pile onto G&amp;A.</p>
    <div class="fx-sl"><label>Billable hires <input type="range" min="0" max="60" step="1" value="${ab}" data-os-input="ab"><output>${ab}</output></label><label>Corporate hires <input type="range" min="0" max="15" step="1" value="${ai}" data-os-input="ai"><output>${ai}</output></label></div>
    <table class="fx-st"><thead><tr><th></th><th>Today</th><th>With these hires</th></tr></thead><tbody><tr><td>Fringe</td><td>${pc(x0.fr)}</td><td>${dl(x.fr, x0.fr)}</td></tr><tr><td>Overhead</td><td>${pc(x0.ohr)}</td><td>${dl(x.ohr, x0.ohr)}</td></tr><tr><td>G&amp;A</td><td>${pc(x0.gar)}</td><td>${dl(x.gar, x0.gar)}</td></tr><tr class="sub"><td>Burden</td><td>${x0.burden.toFixed(3)}x</td><td>${x.burden.toFixed(3)}x</td></tr><tr class="chk"><td>Billable salary assumed</td><td colspan="2">${usd(x.avgDl)} a year, your current contract average</td></tr></tbody></table></section>`;
  return out;
}

// ---------- pricing ----------
function pricing(w) {
  const S = G.S, list = [...S.props.filter(p => !p.submitted && p.opp.tier !== 'vehicle').map(p => p.opp), ...S.opps.filter(o => o.tier !== 'vehicle' && o.tier !== 'micro' && (o.tracked || o.stage === 'rfp'))].slice(0, 30);
  let out = hero('Pricing', 'Labor category cost build-up at your provisional rates, the bill rate at each fee, and how it compares with the government estimate and a typical competitor.');
  if (!A.UNLOCK.pricing()) return out + locked('pricing', 'The labor category pricing tool') + `<section class="ocard"><p class="sub">Until then, each proposal's price sheet in Sheets shows a simple build-up from market pay.</p></section>`;
  if (!list.length) return out + '<div class="oempty"><p>No open bids or tracked opportunities to price.</p></div>';
  const o = list.find(x => x.id === w.sub.po) || list[0], p = S.props.find(x => x.opp.id === o.id), t = A.oppCType(o), pr = A.provisional();
  const sel = `<select class="osel" data-os-input="po" aria-label="Opportunity">${list.map(x => `<option value="${x.id}" ${x.id === o.id ? 'selected' : ''}>${esc(x.title)} · ${CT(A.oppCType(x)).short}</option>`).join('')}</select>`;
  const clr = o.reqClear ? 'Secret' : 'None', fte = o.lcats.reduce((a, l) => a + l.n, 0) || 1, hours = 1880;
  const rv = A.rivalByName(o.rival), rb = A.rivalBurden(rv ? rv.rev : 2e7), chs = p ? A.priceChances(p) : null;
  const P3 = ['aggressive', 'balanced', 'premium'];
  out += `<div class="fx-bar">${sel}<span class="osp"></span></div>`;
  out += `<section class="ocard fx-scroll"><h2>Cost build-up per hour</h2><p class="sub">${ctTag(t)} ${esc(CT(t).name)}. ${esc(CT(t).billing)}</p><table class="fx-st fx-tight"><thead><tr><th>Labor category</th><th>Salary</th><th>Hourly</th><th>Fringe</th><th>Overhead</th><th>G&amp;A</th><th>Loaded</th><th>Bill rate</th><th>Market</th><th>Competitor</th></tr></thead><tbody>${o.lcats.map(l => {
    const sal = A.marketPay(l.fn, 'mid', clr), b = A.lcatBuild(sal, t === 'cpff' ? A.cpffFee(p?.price || 'balanced') : 0.08, pr), mkt = o.value / fte / hours * (sal / (o.lcats.reduce((a, x) => a + x.n * A.marketPay(x.fn, 'mid', clr), 0) / fte)), comp = sal / 2080 * rb * 1.08;
    return `<tr><td>${esc(FUNCTIONS[l.fn].name)}${o.reqClear ? ' (cleared)' : ''}<small style="display:block;color:var(--os-mut);font-size:11.5px">${l.n} FTE</small></td><td>${usd(sal)}</td><td>${b.hourly.toFixed(2)}</td><td>${b.fringe.toFixed(2)}</td><td>${b.oh.toFixed(2)}</td><td>${b.ga.toFixed(2)}</td><td>${b.cost.toFixed(2)}</td><td ${tip('Loaded cost plus ' + (t === 'cpff' ? 'the fixed fee' : 'an 8% fee'))}><b>${b.rate.toFixed(2)}</b></td><td>${mkt.toFixed(2)}</td><td class="${comp < b.rate ? 'neg' : ''}">${comp.toFixed(2)}</td></tr>`; }).join('')}</tbody></table>
    <p class="sub">Dollars per hour. Bill rate is loaded cost plus ${t === 'cpff' ? 'the fixed fee' : 'an 8% fee'}. Market rate is the government estimate spread over the hours. Competitor is ${rv ? esc(rv.name) : 'a typical mid-size rival'} at a ${rb.toFixed(2)}x burden and 8% fee; red means they can bid that category below your rate.</p></section>`;
  const cost = o.lcats.reduce((a, l) => a + l.n * A.lcatBuild(A.marketPay(l.fn, 'mid', clr), 0, pr).cost * hours, 0);
  out += `<section class="ocard fx-scroll"><h2>Price, margin and win chance</h2><table class="fx-st"><thead><tr><th></th>${P3.map(x => `<th>${x[0].toUpperCase() + x.slice(1)}</th>`).join('')}</tr></thead><tbody>
    ${row('Price a year', P3.map(x => o.value * A.BALANCE.pricing[x]))}${row('Loaded cost a year', P3.map(() => cost), 'ind')}
    ${row(t === 'cpff' ? 'Fixed fee' : 'Margin over loaded cost', P3.map(x => t === 'cpff' ? A.cpffFee(x) : 1 - cost / (o.value * A.BALANCE.pricing[x])), 'sub', pc)}
    ${chs ? row('Win chance', P3.map(x => chs[x] / 100), '', v => pc(v, 0)) : `<tr class="chk"><td colspan="4">Win chances show once you start the proposal.</td></tr>`}
    ${chs ? row('Expected margin dollars', P3.map(x => (t === 'cpff' ? cost * A.cpffFee(x) : o.value * A.BALANCE.pricing[x] - cost) * chs[x] / 100), 'sub') : ''}</tbody></table>
    <p class="sub">${t === 'cpff' ? 'On cost-plus the price level sets the fee; revenue follows actual cost.' : t === 'ffp' ? 'Fixed price: the margin is yours to keep or lose. Staff lean and skilled to beat it.' : 'Time and materials: margin holds as long as you staff at plan and stay under the ceiling.'}</p></section>`;
  return out;
}

// ---------- forecast ----------
function forecast(w) {
  const S = G.S, bl = A.backlog(), pw = A.pipelineWeighted(), u = A.utilization(), rw = A.runway(), dso = A.dso();
  const sc = A.UNLOCK.scenarios(), win = sc ? +(w.sub.win ?? 100) / 100 : 1, hires = sc ? +(w.sub.hi ?? 0) : 0, ind = sc ? +(w.sub.ind ?? 0) : 0;
  const pr = A.project({ win, hires, ind }), neg = pr.find(x => x.cash < 0);
  let out = hero('Forecast', 'Backlog, pipeline and cash for the next twelve months.')
    + `<div class="okpis">${kpi('Backlog', moneyShort(bl.total), `${moneyShort(bl.funded)} funded, ${moneyShort(bl.next12)} in the next 12 months`)}${kpi('Pipeline, weighted', moneyShort(pw.total), `${moneyShort(pw.submitted)} submitted, ${moneyShort(pw.writing)} in writing`)}${kpi('Utilization', pc(u.rate, 0), `${u.bill} of ${u.n} billable`)}${kpi('Bench cost', moneyShort(u.benchCost), `${u.bench} people, a month`)}${kpi('Cash runway', rw.months === Infinity ? 'Cash positive' : rw.months.toFixed(1) + ' mo', `${moneyShort(rw.net)} a month net today${neg ? `; cash dips below zero in month ${neg.i} of the projection` : ''}`, neg ? 'neg' : '')}${kpi('DSO', dso + ' days', 'Receivables over daily revenue')}</div>`;
  out += `<section class="ocard"><h2>Twelve-month projection</h2>${sc ? `<div class="fx-sl"><label>Win rate against the pipeline <input type="range" min="25" max="175" step="5" value="${win * 100}" data-os-input="win"><output>${Math.round(win * 100)}%</output></label><label>Billable hires a month <input type="range" min="0" max="15" step="1" value="${hires}" data-os-input="hi"><output>${hires}</output></label><label>Corporate hires a month <input type="range" min="0" max="5" step="1" value="${ind}" data-os-input="ind"><output>${ind}</output></label></div>` : ''}${projChart(pr)}</section>`;
  if (!sc) out += locked('scenarios', 'Scenario sliders and sensitivity tables');
  else {
    const wins = [0.5, 0.75, 1, 1.25, 1.5], hs = [0, 2, 5, 10];
    const cell = (wv, h) => { const r = A.project({ win: wv, hires: h, ind }); return r[r.length - 1].cash; };
    const grid = wins.map(wv => hs.map(h => cell(wv, h))), mx = Math.max(1, ...grid.flat().map(Math.abs));
    out += `<section class="ocard fx-scroll"><h2>Sensitivity: cash in 12 months</h2><table class="fx-st fx-heat"><thead><tr><th>Win rate \\ billable hires a month</th>${hs.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${wins.map((wv, i) => `<tr><td>${Math.round(wv * 100)}%</td>${grid[i].map(v => `<td class="h ${v < 0 ? 'neg' : ''}" style="background:color-mix(in srgb,${v < 0 ? 'var(--red)' : 'var(--teal)'} ${Math.round(Math.abs(v) / mx * 22)}%,transparent)">${moneyShort(v)}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="sub">Each billable hire is assumed staffed on new work within the month. Corporate hires use the slider above.</p></section>`;
  }
  if (!A.UNLOCK.variance()) out += locked('variance', 'The annual plan and variance analysis');
  else {
    const v = A.variance();
    out += `<section class="ocard fx-scroll"><h2>Plan against actual</h2>${!v || !v.rows.length ? '<p class="sub">The plan starts next month. Variance shows after the first month closes against it.</p>' : `<table class="fx-st"><thead><tr><th>Month</th><th>Plan revenue</th><th>Actual</th><th>Variance</th><th>Plan operating</th><th>Actual</th><th>Variance</th></tr></thead><tbody>${v.rows.map(r => `<tr><td>Month ${r.m}</td><td>${d0(r.prev)}</td><td>${d0(r.arev)}</td><td class="${r.arev < r.prev ? 'neg' : ''}">${d0(r.arev - r.prev)} <small>${r.prev ? pc((r.arev - r.prev) / r.prev, 0) : ''}</small></td><td>${d0(r.pop)}</td><td>${d0(r.aop)}</td><td class="${r.aop < r.pop ? 'neg' : ''}">${d0(r.aop - r.pop)}</td></tr>`).join('')}${(() => { const t = k => v.rows.reduce((a, r) => a + r[k], 0); return `<tr class="tot"><td>Year to date</td><td>${d0(t('prev'))}</td><td>${d0(t('arev'))}</td><td class="${t('arev') < t('prev') ? 'neg' : ''}">${d0(t('arev') - t('prev'))}</td><td>${d0(t('pop'))}</td><td>${d0(t('aop'))}</td><td class="${t('aop') < t('pop') ? 'neg' : ''}">${d0(t('aop') - t('pop'))}</td></tr>`; })()}</tbody></table>`}</section>`;
  }
  return out;
}
function projChart(pr) {
  const W = 720, H = 180, pad = 30, bw = (W - pad) / pr.length, max = Math.max(1, ...pr.map(r => Math.max(r.rev, r.cost))), y = v => H - 18 - v / max * (H - 30);
  const cmin = Math.min(0, ...pr.map(r => r.cash)), cmax = Math.max(1, ...pr.map(r => r.cash)), cy = v => 62 - (v - cmin) / Math.max(1, cmax - cmin) * 40;
  return `<svg class="fx-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Projected revenue and cost">${[0.5, 1].map(f => `<line class="g" x1="${pad}" x2="${W}" y1="${y(max * f)}" y2="${y(max * f)}"/><text x="0" y="${y(max * f) + 3}">${moneyShort(max * f)}</text>`).join('')}
    ${pr.map((r, i) => { const x = pad + i * bw; return `<g><title>Month +${r.i}: revenue ${money(r.rev)}, cost ${money(r.cost)}, cash ${money(r.cash)}</title><rect class="f" x="${x + bw * 0.12}" y="${y(r.rev)}" width="${bw * 0.36}" height="${H - 18 - y(r.rev)}" rx="3"/><rect class="c" x="${x + bw * 0.52}" y="${y(r.cost)}" width="${bw * 0.36}" height="${H - 18 - y(r.cost)}" rx="3"/><text x="${x + bw / 2}" y="${H - 4}" text-anchor="middle">+${r.i}</text></g>`; }).join('')}</svg>
    <svg class="fx-chart" viewBox="0 0 ${W} 72" role="img" aria-label="Projected cash"><text x="0" y="46">Cash</text><path class="l" d="${pr.map((r, i) => `${i ? 'L' : 'M'}${pad + i * bw + bw / 2} ${cy(r.cash)}`).join(' ')}"/>${pr.map((r, i) => i === pr.length - 1 || i === 0 ? `<circle cx="${pad + i * bw + bw / 2}" cy="${cy(r.cash)}" r="4"><title>${money(r.cash)}</title></circle><text x="${pad + i * bw + bw / 2}" y="${cy(r.cash) - 7}" text-anchor="middle">${moneyShort(r.cash)}</text>` : '').join('')}</svg>
    <div class="fx-leg"><span><i style="background:color-mix(in srgb,var(--teal) 45%,transparent)"></i>Revenue</span><span><i style="background:color-mix(in srgb,var(--mut) 45%,transparent)"></i>Cost</span><span><i style="background:var(--blue)"></i>Cash</span></div>`;
}

// ---------- contracts ----------
function contracts(w) {
  const S = G.S;
  const rows = S.contracts.map(c => { const T = A.terms(c), ceil = A.ceilingOf(c); return `<tr><td>${esc(c.title)}<small style="display:block;color:var(--os-mut);font-size:11.5px">${esc(buyer(c.office || c.agency)?.short || '')}${T.sla ? ' · SLA: ' + esc(T.sla.metric.toLowerCase()) : ''}</small></td><td>${ctTag(T.t)}</td><td>${usd(c.annual)}</td><td>${usd(T.billed)}</td><td><div class="fx-mtr ${T.billed / ceil > 0.95 ? 'b' : T.billed / ceil > 0.85 ? 'w' : ''}" ${tip(`${pc(T.billed / ceil, 0)} of ${money(ceil)}`)}><i style="width:${Math.min(100, T.billed / ceil * 100)}%"></i></div></td><td>${usd(Math.max(0, T.funded - T.billed))}</td><td class="${T.held > 1 ? 'neg' : ''}">${T.held > 1 ? usd(T.held) : '–'}</td><td>${T.t === 'cpff' ? pc(T.fee, 0) + ' fee' : T.sla ? (T.slaLast == null ? 'SLA ±' + pc(T.sla.pool, 0) : T.slaLast > 0 ? '<i class="otag good">Incentive</i>' : T.slaLast < 0 ? '<i class="otag bad">Penalty</i>' : '<i class="otag">Met</i>') : '–'}</td></tr>`; }).join('');
  return hero('Contract billing', 'Type, ceiling, funding and SLA on every contract. Work past funding waits to be billed; work past the ceiling is not paid.')
    + `<section class="ocard"><h2>Contract mix</h2>${mixTable()}</section>`
    + `<section class="ocard fx-scroll"><table class="fx-st"><thead><tr><th>Contract</th><th>Type</th><th>Annual</th><th>Billed to date</th><th>Ceiling used</th><th>Funded, unbilled</th><th>Held</th><th>Terms</th></tr></thead><tbody>${rows || '<tr><td colspan="8">No contracts yet.</td></tr>'}</tbody></table></section>`
    + `<section class="ocard"><h2>How each type bills</h2><table class="otbl"><tbody>${Object.entries(A.CTYPES).map(([k, t]) => `<tr><td>${ctTag(k)}</td><td><b>${t.name}</b><small>${esc(t.billing)} ${esc(t.risk)}</small></td><td>${esc(t.margin)}</td></tr>`).join('')}</tbody></table></section>`;
}
/** Billing terms and clauses on a contract card in the Contracts app. */
export function ctrTermsHTML(c) {
  css(); const T = A.terms(c), ceil = A.ceilingOf(c);
  return `<div class="fx-terms">${ctTag(T.t)} <span>${esc(CT(T.t).name)}</span><span>Billed <b>${moneyShort(T.billed)}</b> of a <b>${moneyShort(ceil)}</b> ${T.t === 'ffp' ? 'price' : 'ceiling'}</span><span>Funded <b>${moneyShort(T.funded)}</b></span>${T.held > 1 ? `<span class="bad">${moneyShort(T.held)} waiting to bill${A.isFrozen(c) ? ' (billing hold)' : ''}</span>` : ''}${T.t === 'cpff' ? `<span>Fixed fee <b>${pc(T.fee, 0)}</b></span>` : ''}${T.sla ? `<span ${tip('Monthly incentive or penalty up to ' + pc(T.sla.pool, 1) + ' of billing, from the CPARS score: 5 earns the full incentive, 4 half, 3 nothing, 2 or 1 a penalty.')}>SLA: <b>${esc(T.sla.metric)}</b>, ${esc(T.sla.target)}</span>` : ''}
    <details><summary>Contract clauses</summary><ul>${A.clausesOf(c).map(([n, t]) => `<li><b>${esc(n)}</b> ${esc(t)}</li>`).join('')}</ul></details></div>`;
}

// ---------- invoices and receivables ----------
function invoicesX(w, base) {
  const cut = base.indexOf('</header>') + 9, head = cut > 8 ? base.slice(0, cut) : '', rest = cut > 8 ? base.slice(cut) : base;
  if (!A.UNLOCK.aging()) return head + locked('aging', 'Receivables aging and invoice cycle detail') + rest;
  const S = G.S, q = S.arq || [], b = { unb: 0, a0: 0, a15: 0, a30: 0, late: 0 };
  for (const x of q) { if (x.u) b.unb += x.amt; else if (x.due < S.day) b.late += x.amt; else if (x.due - S.day <= 15) b.a0 += x.amt; else if (x.due - S.day <= 30) b.a15 += x.amt; else b.a30 += x.amt; }
  const errs = ((S.fin || {}).errs || []).slice().reverse().slice(0, 12);
  return head + `<section class="ocard"><h2>Receivables aging</h2><div class="okpis">${kpi('Unbilled', moneyShort(b.unb), 'Goes out on the 3rd or 18th')}${kpi('Due in 15 days', moneyShort(b.a0))}${kpi('Due in 16 to 30 days', moneyShort(b.a15))}${kpi('Due later', moneyShort(b.a30))}${kpi('Past due', moneyShort(b.late), '', b.late > 0 ? 'bad' : '')}</div>
    <p class="sub">Invoice error risk this cycle: ${pc(A.billErrRate(), 1)} per contract. Late run risk: ${pc(A.lateRunRate(), 0)}. Billing staff, an accountant and a controller each bring these down.</p>
    ${errs.length ? `<table class="otbl"><thead><tr><th>Date</th><th>Problem</th><th class="num">Delay</th></tr></thead><tbody>${errs.map(e => `<tr><td>${day(e.d)}</td><td>${e.k === 'late' ? 'Invoice run went out late' : 'Rejected invoice: ' + esc(S.contracts.find(c => c.id === e.c)?.title || 'ended contract')}</td><td class="num">${e.days} days</td></tr>`).join('')}</tbody></table>` : '<p class="sub">No invoice problems on record.</p>'}</section>` + rest;
}

// ---------- compliance ----------
function compliance(w) {
  const S = G.S, open = A.openChecks(), done = A.checks().filter(c => c.res).slice().reverse().slice(0, 10), t = A.finTeam();
  let out = hero('Compliance and finance team', 'FAR, DFARS and DCAA in practice: now and then an auditor or the contracting officer checks something. A pass earns a small bonus; a fail costs a corrective action, a short billing hold on cost-type work or a rate cut.');
  out += open.map(c => `<section class="fx-chk"><h3>${esc(c.title)}</h3><p>${esc(c.text)} Answer by ${day(c.until)}.</p><div class="fx-opts">${c.opts.map((o, i) => `<button class="obtn" data-os="fxaudit" data-v="${c.id}|${i}"><span>${esc(o.label)} · ${Math.round(o.p * 100)}%</span><small>${esc(o.note)}</small></button>`).join('')}</div></section>`).join('');
  if (!open.length) out += `<section class="ocard"><p class="sub">Nothing open. ${A.UNLOCK.audit() ? `Audit readiness: ${Math.round((1 - A.controlRisk()) * 100)} of 100.` : ''}</p></section>`;
  if (done.length) out += `<section class="ocard"><h2>Past checks</h2><table class="otbl"><tbody>${done.map(c => `<tr><td>${day(c.res.day)}</td><td><b>${esc(c.title)}</b><small>${esc(c.res.text)}</small></td><td><i class="otag ${c.res.pass ? 'good' : 'bad'}">${c.res.pass ? 'Passed' : 'Finding'}</i></td></tr>`).join('')}</tbody></table></section>`;
  out += `<section class="ocard"><h2>Finance team</h2><div class="fx-team">${Object.entries(A.FIN_ROLES).map(([k, r]) => `<div><b>${esc(r.name)}</b>${t[k].length ? `<span class="ok">${esc(t[k].map(e => e.name).slice(0, 3).join(', '))}</span>` : '<span class="sub">Not on staff</span>'}<small>${esc(r.does)}</small><small>Titles: ${esc(r.titles)}</small></div>`).join('')}</div>
    <p class="sub">DCAA-compliant accounting system: ${A.hasCred('dcaa') ? '<b>held</b>. Cost-plus work is open to you.' : 'not held. Cost-plus bids need it: earn it in Certifications.'}</p></section>`;
  return out;
}

// ---------- capital ----------
function capital(w) {
  const bb = A.borrowingBase(), ts = A.termSheet(), S = G.S;
  let out = hero('Capital', 'The credit line is a borrowing base: it grows with receivables and revenue. Term loans and investors live here too.', `<button class="obtn" data-os="tab" data-v="daily">Term loans and factoring</button>`)
    + `<section class="ocard"><h2>Borrowing base</h2><table class="fx-st"><tbody>${row('Base line', [bb.base], 'ind')}${row('Receivables at 80% advance', [bb.arAdv], 'ind')}${row('10% of trailing 12-month revenue', [bb.rev], 'ind')}${bb.mult > 1.001 ? row('Lender terms (perks and treasury capability)', [bb.limit - bb.limit / bb.mult], 'ind') : ''}${row('Credit limit', [bb.limit], 'sub')}${row('Drawn', [bb.drawn], 'ind')}${row('Available', [bb.avail], 'tot')}</tbody></table>
    <p class="sub">Interest ${pc(bb.rate, 1)} a year on what you draw${A.finTeam().cfo.length ? ', negotiated down by your CFO' : '. A CFO negotiates it down'}. Three month ends over the limit and the bank calls the loan.</p></section>`;
  out += `<section class="ocard"><h2>Growth equity</h2>${!A.UNLOCK.capital() ? locked('capital', 'Investor term sheets') : ts.why ? `<p class="sub">${esc(ts.why)}</p>` : `<dl class="odl"><dt>Investment</dt><dd>${usd(ts.amt)}</dd><dt>Stake</dt><dd>${(ts.stake * 100).toFixed(1)}% of the company</dd><dt>Terms</dt><dd>${esc(ts.pref)}${ts.board ? ', one board seat' : ''}, quarterly reporting</dd><dt>You own today</dt><dd>${((S.ownership ?? 1) * 100).toFixed(1)}%</dd></dl><button class="obtn pri" data-os="fxraise">Sign the term sheet</button>`}</section>`;
  return out;
}

// ---------- wiring ----------
export const finExtra = {
  tabs: { home, stmt: statements, fall, rates, price: pricing, fcst: forecast, contracts, comp: compliance, cap: capital },
  render(tab: string, w) { css(); const f = this.tabs[tab]; return f ? `<div class="fx">${f(w)}</div>` : null; },
  invoices(w, base) { css(); return `<div class="fx">${invoicesX(w, base)}</div>`; },
  cmd(w, c: string, v: string) {
    if (c === 'fx') { const [k, x] = v.split('|'); w.sub[k] = x; return true; }
    if (c === 'fxaudit') { const [id, i] = v.split('|'); const r = A.answerCheck(id, +i); if (r) A.toast(r, 'bad'); return true; }
    if (c === 'fxraise') { const r = A.acceptTermSheet(); if (r) A.toast(r, 'bad'); return true; }
    return false;
  },
  badge(tab: string) { const n = tab === 'comp' ? A.openChecks().length : 0; return { n, hot: n > 0 }; },
  appBadge() { const n = G.S ? A.openChecks().length : 0; return { n, hot: n > 0 }; },
};
void oppTags;
