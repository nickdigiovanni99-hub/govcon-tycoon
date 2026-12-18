// @ts-nocheck
// Programs: the GovOS app for delivery. A portfolio of every contract with its health, then a dashboard per contract
// (overview, staffing by labor category, money, schedule and deliverables, risks, performance), delivery decisions,
// the customer relationship ladder, divisions and storyline programs. Rules and numbers live in src/sim/programs.ts,
// deliverables.ts, devents.ts and divisions.ts; finance numbers come from the Finance waterfall.
import * as A from '../api';
import { UI } from './hooks';
import { registerApp } from './os';
import { esc, ic, day, av, run, injectCss } from './os-kit-web';
import { ctrTermsHTML } from './os-finance';
import { playQG, qgOff } from './quickgames';
const { G, money, moneyShort, dateLabel } = A as any;

const GLYPH = 'M4 5h9M4 10h14M4 15h7M4 20h11M15 3v4M20 8v4M13 13v4M17 18v4';
const IC = {
  port: 'M4 5h16v4H4zM4 11h16v4H4zM4 17h16v4H4z', dec: 'M12 3l9 16H3zM12 10v4M12 17h.01', cust: 'M8 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2 20a6 6 0 0112 0M16 7l2 2 4-4M15 20a6 6 0 016-5',
  div: 'M12 3v5M5 13v-3h14v3M3 13h4v6H3zM10 13h4v6h-4zM17 13h4v6h-4z', story: 'M5 4h11l3 3v13H5zM9 9h6M9 13h6M9 17h3', back: 'M15 5l-7 7 7 7', cal: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  up: 'M12 19V5M6 11l6-6 6 6', ppl: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0M16 4.6a3.5 3.5 0 010 6.8M18 14.2A6 6 0 0121.5 20', doc: 'M6 3h9l4 4v14H6zM14 3v5h5', review: 'M4 12a8 8 0 1016 0 8 8 0 00-16 0M8.5 12l2.5 2.5 4.5-5', mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
};
const TABS = [['port', 'Portfolio', IC.port], ['dec', 'Decisions', IC.dec], ['cust', 'Customers', IC.cust], ['div', 'Divisions', IC.div], ['story', 'Storylines', IC.story]];
const CTABS = [['over', 'Overview'], ['staff', 'Staffing'], ['money', 'Money'], ['sched', 'Schedule'], ['risks', 'Risks'], ['perf', 'Performance']];
const dayY = d => dateLabel(d, { month: 'short', day: 'numeric', year: 'numeric' });
const pc = v => isFinite(v) ? Math.round(v * 100) + '%' : '–';
const tip = s => `data-tip="${esc(s)}"`;
const HCLS = { green: 'good', yellow: 'mid', red: 'bad' };
const hdot = h => `<i class="pg-dot ${h}" ${tip(A.HEALTH_NAME[h])}></i>`;
const htag = h => `<i class="otag ${HCLS[h]}">${A.HEALTH_NAME[h]}</i>`;
const tierTag = t => `<i class="otag pg-tier" ${tip(A.PTIERS[t].what)}>${A.PTIERS[t].name}</i>`;
const relTag = (off) => { const t = A.relTier(off); return `<i class="otag pg-rel r${t.i}" ${tip(t.what)}>${t.name}</i>`; };
const ctTag = c => { const t = A.ctypeOf(c); return `<i class="otag pg-ct" ${tip(A.CTYPES[t].name)}>${A.CTYPES[t].short}</i>`; };
const office = c => A.buyer(c.office || c.agency);
const meter = (v, cls = '') => `<span class="pg-mtr ${cls}"><i style="width:${Math.max(0, Math.min(100, v * 100))}%"></i></span>`;
const kpi = (l, v, s = '', cls = '') => `<div class="okpi ${cls}"><span>${l}</span><b>${v}</b>${s ? `<small>${s}</small>` : ''}</div>`;
const hero = (h, p, act = '') => `<div class="ohero"><div><h1>${h}</h1><p>${p}</p></div>${act ? `<div class="ohero-act" style="display:flex;gap:8px;flex-wrap:wrap">${act}</div>` : ''}</div>`;
const btn = (label, cmd, v = '', cls = '', extra = '') => `<button class="obtn ${cls}" data-os="${cmd}" data-v="${esc(v)}" ${extra}>${label}</button>`;

const CSS = `
.pg{max-width:1240px;margin:0 auto;container-type:inline-size;font-variant-numeric:tabular-nums}
.pg-dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--green);flex:none;vertical-align:-1px}.pg-dot.yellow{background:var(--amber)}.pg-dot.red{background:var(--red)}
.pg-mtr{display:inline-block;vertical-align:middle;width:64px;height:7px;border-radius:4px;background:light-dark(#e3e8ef,#26344c);overflow:hidden}.pg-mtr i{display:block;height:100%;background:var(--teal);border-radius:4px}.pg-mtr.w i{background:var(--amber)}.pg-mtr.b i{background:var(--red)}.pg-mtr.wide{width:100%;height:9px}
.pg-rel.r0{background:color-mix(in srgb,var(--red) 15%,transparent);color:var(--red)}.pg-rel.r3{background:color-mix(in srgb,var(--teal) 14%,transparent);color:var(--teal)}.pg-rel.r4{background:color-mix(in srgb,var(--green) 15%,transparent);color:var(--green)}.pg-rel.r5{background:color-mix(in srgb,var(--green) 26%,transparent);color:var(--green)}
.pg-ct{font-variant:small-caps}
.pg-tbl td{vertical-align:middle}.pg-tbl td b{font-weight:650}.pg-tbl .tt{max-width:300px}.pg-tbl .tt b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pg-tbl td .otag{margin-right:3px}
.pg-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:-4px 0 12px}.pg-bar .osp{flex:1}
.pg-hd{display:flex;gap:14px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;margin-bottom:12px}
.pg-hd h1{font:700 24px/1.15 var(--serif);margin:4px 0 6px}.pg-hd .meta{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:12.5px;color:var(--os-mut)}
.pg-hd .acts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;max-width:520px}
.pg-back{border:0;background:none;color:var(--os-acc);font-weight:650;font-size:13px;cursor:pointer;padding:0;display:inline-flex;align-items:center;gap:4px}.pg-back svg{width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:2}
.pg-ctabs{margin-bottom:14px}
.pg-list{display:flex;flex-direction:column;gap:8px}
.pg-risk{display:flex;gap:12px;align-items:flex-start;border:1px solid var(--os-bd);border-left:4px solid var(--os-bd);border-radius:10px;padding:10px 12px;background:var(--card)}
.pg-risk.l3{border-left-color:var(--red)}.pg-risk.l2{border-left-color:var(--amber)}.pg-risk.l1{border-left-color:var(--os-acc)}
.pg-risk>div{flex:1;min-width:0}.pg-risk b{display:block;font-size:13.5px}.pg-risk p{margin:2px 0 0;font-size:12.5px;color:var(--os-mut)}
.pg-lv{font-size:10.5px;font-weight:800;letter-spacing:.04em;color:var(--os-mut);min-width:44px;padding-top:2px}.pg-risk.l3 .pg-lv{color:var(--red)}.pg-risk.l2 .pg-lv{color:var(--amber)}
.pg-ev{border:1px solid var(--os-bd);border-left:4px solid var(--amber);border-radius:12px;padding:12px 14px;background:var(--card);margin-bottom:12px}
.pg-ev.arc{border-left-color:var(--os-acc)}
.pg-ev header{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center}.pg-ev header b{font-size:14.5px}
.pg-ev p{margin:6px 0 0;font-size:13px}.pg-ev .meta{color:var(--os-mut);font-size:12px;margin-top:4px}
.pg-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;margin-top:10px}
.pg-opts button{border:1px solid var(--os-bd);background:var(--os-wb);border-radius:10px;padding:9px 11px;text-align:left;cursor:pointer;color:var(--ink);font-size:13px}
.pg-opts button:hover{border-color:var(--os-acc);background:var(--os-hov)}.pg-opts button b{display:block;margin-bottom:2px}.pg-opts button small{color:var(--os-mut);font-size:12px}
.pg-kv{display:flex;flex-direction:column;font-size:13px}.pg-kv div{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-bottom:1px solid var(--os-bd)}.pg-kv div:last-child{border:0}.pg-kv span{color:var(--os-mut)}.pg-kv b{font-weight:650;text-align:right}
.pg-kv .neg{color:var(--red)}.pg-kv .pos{color:var(--green)}.pg-kv div.tot{border-top:1px solid var(--ink);font-weight:700}
.pg-tl{position:relative;height:58px;margin:6px 4px 8px}
.pg-tl .ln{position:absolute;left:0;right:0;top:22px;height:8px;border-radius:4px;background:light-dark(#e3e8ef,#26344c)}
.pg-tl .dn{position:absolute;left:0;top:22px;height:8px;border-radius:4px;background:var(--teal)}
.pg-tl .op{position:absolute;top:16px;width:2px;height:20px;background:var(--os-mut)}.pg-tl .op.done{background:var(--green)}.pg-tl .op.next{background:var(--amber)}
.pg-tl .op small,.pg-tl .now small{position:absolute;top:22px;left:50%;transform:translateX(-50%);font-size:10.5px;color:var(--os-mut);white-space:nowrap}
.pg-tl .now{position:absolute;top:8px;width:2px;height:34px;background:var(--os-acc)}.pg-tl .now small{top:-14px;color:var(--os-acc);font-weight:700}
.pg-tl .ends{position:absolute;top:40px;font-size:11px;color:var(--os-mut)}.pg-tl .ends.r{right:0}
.pg-chart{display:block;width:100%;height:auto}.pg-chart *{stroke:none}.pg-chart text{font-size:10.5px;fill:var(--os-mut);font-weight:500;font-family:inherit}.pg-chart line{stroke:var(--os-bd)}.pg-chart path.l{fill:none;stroke:var(--os-acc);stroke-width:2.2}.pg-chart circle{fill:var(--os-acc);stroke:var(--card);stroke-width:2}.pg-chart path.a{fill:color-mix(in srgb,var(--os-acc) 12%,transparent);stroke:none}
.pg-ladder{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin:6px 0 4px}
.pg-ladder div{border:1px solid var(--os-bd);border-radius:9px;padding:7px 8px;font-size:11.5px;color:var(--os-mut);background:var(--card);min-width:0}
.pg-ladder div b{display:block;font-size:12.5px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pg-ladder div.on{border-color:var(--os-acc);box-shadow:0 0 0 2px color-mix(in srgb,var(--os-acc) 25%,transparent)}
.pg-ladder div.r0.on{border-color:var(--red);box-shadow:0 0 0 2px color-mix(in srgb,var(--red) 25%,transparent)}
.pg-people{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.pg-people>span{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--os-bd);border-radius:20px;padding:2px 9px 2px 2px;font-size:12px;background:var(--card)}.pg-people .oav{width:22px;height:22px;font-size:9px}
.pg-people>span.lo{border-color:color-mix(in srgb,var(--red) 45%,var(--os-bd))}
.pg-pm{display:flex;gap:10px;align-items:center}.pg-pm .oav{width:38px;height:38px;font-size:13px}.pg-pm b{display:block}.pg-pm small{color:var(--os-mut);font-size:12px}
.pg-sel{border:1px solid var(--os-bd);background:var(--os-wb);border-radius:8px;padding:5px 8px;font-size:13px;color:var(--ink);max-width:100%}
.pg-dv{border:1px solid var(--os-bd);border-radius:12px;background:var(--card);padding:14px 16px;margin-bottom:14px}
.pg-dv header{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap}.pg-dv h2{margin:0;font-size:17px}.pg-dv header small{color:var(--os-mut);font-size:12.5px}
.pg-sug{border:1px solid color-mix(in srgb,var(--os-acc) 35%,var(--os-bd));background:color-mix(in srgb,var(--os-acc) 6%,var(--card));border-radius:12px;padding:12px 14px;margin-bottom:14px;font-size:13px}
.pg-sug h3{margin:0 0 4px;font-size:15px}.pg-sug p{margin:0 0 8px}.pg-sug .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.pg-arc{display:flex;gap:6px;margin-top:8px}.pg-arc span{flex:1;font-size:11.5px;color:var(--os-mut);border-top:4px solid light-dark(#e3e8ef,#26344c);padding-top:4px}.pg-arc span.done{border-top-color:var(--green);color:var(--ink)}.pg-arc span.cur{border-top-color:var(--os-acc);color:var(--ink);font-weight:650}
.pg-empty{padding:20px;border:1px dashed var(--os-bd);border-radius:12px;color:var(--os-mut);font-size:13px;text-align:center}
.pg-note{font-size:12px;color:var(--os-mut);margin:8px 0 0}
.pg-bd div{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;padding:4px 0;border-bottom:1px solid var(--os-bd)}.pg-bd .neg{color:var(--red);font-weight:650}.pg-bd .pos{color:var(--green);font-weight:650}
@container (max-width:1040px){.pg-hd{flex-direction:column;gap:8px}.pg-hd .acts{justify-content:flex-start;max-width:none}}
@container (max-width:760px){.pg-tbl .hide-m{display:none}}@container (max-width:640px){.pg-ladder{grid-template-columns:repeat(3,minmax(0,1fr))}}
@container (max-width:560px){.pg-tbl .hide-s{display:none}}
`;

// ---------- helpers ----------
const S = () => G.S;
const findC = id => G.S.contracts.find(c => c.id === id);
function perfChart(pts, W = 880, H = 170) {
  if (!pts.length) return '<p class="pg-note">The performance score is recorded each month after the CPARS rating.</p>';
  const n = pts.length, pad = 26, x = i => pad + (n === 1 ? (W - pad * 2) / 2 : i * (W - pad * 2) / (n - 1)), y = v => H - 18 - v / 100 * (H - 30);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p[1]).toFixed(1)}`).join(' ');
  return `<svg class="pg-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Performance score by month">${[25, 50, 75, 100].map(v => `<line x1="${pad}" x2="${W - 4}" y1="${y(v)}" y2="${y(v)}"/><text x="0" y="${y(v) + 3}">${v}</text>`).join('')}
    ${n > 1 ? `<path class="a" d="${d} L${x(n - 1)} ${y(0)} L${x(0)} ${y(0)}Z"/>` : ''}<path class="l" d="${d}"/>${pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p[1])}" r="4.2"><title>Month ${p[0]}: ${p[1]}</title></circle>`).join('')}
    ${pts.map((p, i) => (n <= 12 || i % 2 === 0) ? `<text x="${x(i)}" y="${H - 3}" text-anchor="middle">${A.monthName(p[0]).split(' ')[0]}</text>` : '').join('')}</svg>`;
}
const cparsBars = c => c.cpars.length ? `<div class="ocpars" role="img" aria-label="CPARS by month">${c.cpars.slice(-24).map((v, i) => `<i class="r${v}" style="height:${v * 20}%" ${tip(`Month ${c.cpars.length - Math.min(24, c.cpars.length) + i + 1}: ${A.CPARS[v]}`)}></i>`).join('')}</div>` : '<p class="pg-note">No ratings yet. The first comes after the transition month.</p>';
function evCard(e, c, compact = false) {
  const pm = A.pmOf(c), left = e.until - G.S.day;
  return `<div class="pg-ev ${e.k === 'arc' ? 'arc' : ''}"><header><b>${esc(e.t)}</b><i class="otag ${e.k === 'arc' ? '' : 'mid'}">${esc(A.DKIND_NAME[e.k])}</i></header>
    <p>${esc(e.x)}</p><div class="meta">${compact ? '' : `${esc(office(c)?.short || '')} · `}${G.S.day < e.pmDay && pm && e.k !== 'rivalry' ? `${esc(pm.name)} decides ${e.pmDay - G.S.day === 1 ? 'tomorrow' : `in ${e.pmDay - G.S.day} days`} unless you do` : left > 0 ? `${left} day${left > 1 ? 's' : ''} to answer` : 'Last day to answer'}</div>
    <div class="pg-opts">${e.o.map((o, i) => `<button data-os="pgdec" data-v="${e.id}|${i}" ${o.e && G.S.energy < o.e ? `disabled ${tip('Not enough energy')}` : ''}><b>${esc(o.l)}</b><small>${esc(o.n)}</small></button>`).join('')}</div></div>`;
}

// ---------- portfolio ----------
function portView(w) {
  const all = A.programPortfolio(), f = w.sub.flt || 'all', mr = A.marginRows();
  const rows = all.filter(r => f === 'all' || (f === 'risk' ? r.h === 'red' : f === 'watch' ? r.h === 'yellow' : r.t === f))
    .sort((a, b) => ({ red: 0, yellow: 1, green: 2 })[a.h] - ({ red: 0, yellow: 1, green: 2 })[b.h] || b.c.annual - a.c.annual);
  const tot = all.reduce((a, r) => a + r.c.annual, 0), rated = all.filter(r => r.c.cpars.length), avg = rated.length ? rated.reduce((a, r) => a + r.c.avgCpars, 0) / rated.length : 0;
  const n = { red: all.filter(r => r.h === 'red').length, yellow: all.filter(r => r.h === 'yellow').length };
  const onT = all.length ? all.reduce((a, r) => a + A.onTimeRate(r.c), 0) / all.length : 1, dec = A.openDEvents().length;
  const coo = G.S.employees.find(A.isCOO);
  let h = hero('Programs', `Every contract you deliver, with its health, staffing, money and risks. ${coo ? `${esc(coo.name)} runs delivery as COO.` : 'You run delivery yourself until you hire a COO.'}`);
  h += `<div class="okpis">${kpi('Contracts', all.length, moneyShort(tot) + ' a year')}${kpi('At risk', n.red, n.yellow + ' to watch', n.red ? 'bad' : '')}${kpi('Average CPARS', avg ? avg.toFixed(2) : '–', avg ? A.CPARS[Math.round(avg)] : 'No ratings yet')}${kpi('Deliverables on time', pc(onT), 'Last six per contract')}${kpi('Decisions waiting', dec, dec ? 'In Decisions' : 'None')}</div>`;
  const F = [['all', 'All'], ['risk', `At risk (${n.red})`], ['watch', `Watch (${n.yellow})`], ['program', 'Programs'], ['staff', 'Staff aug'], ['task', 'Small tasks']];
  h += `<div class="pg-bar"><div class="oseg" role="group">${F.map(([k, l]) => `<button class="${f === k ? 'on' : ''}" data-os="pgflt" data-v="${k}">${l}</button>`).join('')}</div><span class="osp"></span><small style="color:var(--os-mut);font-size:12px">Margins are the last 12 closed months from Finance</small></div>`;
  if (!all.length) return h + `<div class="pg-empty">No contracts yet. Win one in CRM and it shows up here.</div>`;
  h += `<section class="ocard" style="padding:8px 12px"><table class="otbl pg-tbl"><thead><tr><th></th><th>Contract</th><th class="hide-m">Program manager</th><th>Staffed</th><th class="num hide-s">Margin</th><th class="num">CPARS</th><th class="num hide-m">Score</th><th class="hide-m">Next due</th></tr></thead><tbody>`;
  for (const r of rows.slice(0, 120)) {
    const c = r.c, m = mr.get(c.id), last = c.cpars[c.cpars.length - 1], nx = A.deliverablesOf(c).due[0], sc = r.perf.length ? r.perf[r.perf.length - 1][1] : null;
    h += `<tr data-os="pgopen" data-v="${c.id}"><td>${hdot(r.h)}</td><td class="tt"><b>${esc(c.title)}</b><small>${esc(office(c)?.short || '')} · ${tierTag(r.t)}${ctTag(c)}${A.meta(c).story ? '<i class="otag" style="color:var(--os-acc)">Storyline</i>' : ''}</small></td>
      <td class="hide-m">${r.pm ? `${esc(r.pm.name)}<small>skill ${r.pm.skill}</small>` : r.t === 'program' || r.b.staff.length >= 5 ? '<small style="color:var(--amber)">Nobody</small>' : '<small>None, small team</small>'}</td>
      <td>${meter(r.b.cov, r.b.cov < 0.7 ? 'b' : r.b.cov < 0.95 ? 'w' : '')}<small>${pc(r.b.cov)} of ${Math.round(r.b.req * 10) / 10}</small></td>
      <td class="num hide-s">${m && m.rev > 1 ? `${pc(m.op / m.rev)}<small>${moneyShort(m.rev)}</small>` : '<small>New</small>'}</td>
      <td class="num">${last ? `${c.avgCpars.toFixed(1)}<small>last ${A.CPARS[last]}</small>` : '<small>Not rated</small>'}</td>
      <td class="num hide-m">${sc != null ? `${sc}<small>${A.perfLabel(sc)}</small>` : '–'}</td>
      <td class="hide-m">${nx ? `${esc(nx.name.replace(/^Final product: .*/, 'Final product'))}<small>${day(nx.due)}</small>` : '<small>Nothing scheduled</small>'}</td></tr>`;
  }
  return h + `</tbody></table></section>`;
}

// ---------- one contract ----------
function contractHead(w, c) {
  const r = { h: A.health(c), t: A.ptier(c) }, T = A.terms(c), m = A.meta(c);
  const acts = [btn(`${ic(IC.review)}Program review`, 'pgrev', c.id + '|quality', '', tip('A quality review meeting with the contract team on your calendar: CPARS lift and coaching')),
    btn('Risk review', 'pgrev', c.id + '|risk', '', tip('A risk review with the program manager and the senior people on the contract')),
    T.t === 'ffp' ? btn('Request a modification', 'pgmod', c.id + '|mod', '', `${m.ask ? 'disabled' : ''} ${tip('Ask the CO for more scope. 6 energy. Answer in about ten days; odds rise with CPARS, the relationship and the PM')}`)
      : btn('Request ceiling increase', 'pgmod', c.id + '|ceil', '', `${m.ask || T.ceilAsk ? 'disabled' : ''} ${tip('Ask the CO for more ceiling. 6 energy. Answer in about ten days')}`),
    T.t !== 'ffp' ? btn('Request a modification', 'pgmod', c.id + '|mod', '', `${m.ask ? 'disabled' : ''} ${tip('Ask the CO for more scope. 6 energy')}`) : '',
    btn(`${ic(IC.ppl)}Escalate staffing`, 'pgesc', c.id, 'pri', tip('Move matching bench staff onto it now and post jobs for the rest. 4 energy'))].join('');
  return `<button class="pg-back" data-os="pgback">${ic(IC.back)}Portfolio</button><div class="pg-hd"><div><h1>${esc(c.title)}</h1><div class="meta">${htag(r.h)}${tierTag(r.t)}${ctTag(c)}${relTag(c.office || c.agency)}<span>${esc(office(c)?.name || '')}</span>${m.story ? `<i class="otag" style="color:var(--os-acc)">${esc(A.STORY[m.story.k].name)}, phase ${m.story.ph}</i>` : ''}${m.ask ? `<i class="otag mid">${m.ask.k === 'ceil' ? 'Ceiling' : 'Modification'} requested</i>` : ''}</div></div><div class="acts">${acts}</div></div>
    <div class="oseg pg-ctabs" role="tablist">${CTABS.map(([k, l]) => `<button class="${(w.sub.ct || 'over') === k ? 'on' : ''}" data-os="pgct" data-v="${k}" role="tab" aria-selected="${(w.sub.ct || 'over') === k}">${l}${k === 'risks' ? ` (${A.risks(c).length})` : ''}</button>`).join('')}</div>`;
}
function overTab(w, c) {
  const b = A.burnOf(c), m = A.marginRows().get(c.id), last = c.cpars[c.cpars.length - 1], pm = A.pmOf(c), dl = A.deliverablesOf(c), rk = A.risks(c), pf = A.meta(c).perf, sc = pf.length ? pf[pf.length - 1][1] : null;
  const evs = A.openDEvents().filter(e => e.cid === c.id);
  let h = `<div class="okpis">${kpi('Staffed', pc(b.cov), `${Math.round(b.have * 10) / 10} of ${Math.round(b.req * 10) / 10} seats`, b.cov < 0.7 ? 'bad' : '')}${kpi('Billing a month', moneyShort(b.bill), `labor costs ${moneyShort(b.cost)}`)}${kpi('Margin, 12 months', m && m.rev > 1 ? pc(m.op / m.rev) : '–', m && m.rev > 1 ? `on ${moneyShort(m.rev)} revenue` : 'No closed month yet')}${kpi('CPARS', last ? c.avgCpars.toFixed(2) : '–', last ? `Last: ${A.CPARS[last]}` : 'Not rated yet')}${kpi('Performance', sc != null ? sc : '–', sc != null ? A.perfLabel(sc) : 'Recorded monthly')}</div>`;
  for (const e of evs) h += evCard(e, c, true);
  h += `<div class="ocols2"><section class="ocard"><h2>Program manager</h2>${pm ? `<div class="pg-pm">${av(pm.name)}<span><b>${esc(pm.name)}</b><small>${esc(A.titleOf(pm))} · skill ${pm.skill} · morale ${Math.round(pm.morale)}${pm.split ? ' · half time' : ''}</small></span></div><p class="pg-note">Program management quality ${pc(A.pmQuality(c))}: it drives on-time deliverables, how often delivery events hit, and how well they get handled when you do not step in.</p>` : `<p style="font-size:13px;margin:0">Nobody runs this contract day to day. Deliverables slip more often and delivery events wait for you.</p>`}<p style="margin:10px 0 0">${btn(pm ? 'Replace' : 'Assign a program manager', 'pgct', 'staff')}</p></section>
    <section class="ocard"><h2>Coming due</h2>${dl.due.length ? `<table class="otbl"><tbody>${dl.due.slice(0, 4).map(d => `<tr><td>${esc(d.name)}${d.name !== A.DKIND[d.k] ? `<small>${esc(A.DKIND[d.k])}</small>` : ''}</td><td class="num">${day(d.due)}</td></tr>`).join('')}</tbody></table>` : '<p class="pg-note">Nothing scheduled in the next two months.</p>'}<p class="pg-note">On-time chance now ${pc(dl.p)}. Last six on time: ${pc(dl.rate)}.</p></section></div>`;
  h += `<section class="ocard"><h2>Top risks</h2>${rk.length ? `<div class="pg-list">${rk.slice(0, 3).map(riskRow).join('')}</div>` : '<p class="pg-note">No open risks. Keep it staffed and on schedule.</p>'}</section>`;
  return h;
}
function riskRow(r) { return `<div class="pg-risk l${r.lvl}"><span class="pg-lv">${r.lvl === 3 ? 'HIGH' : r.lvl === 2 ? 'MEDIUM' : 'LOW'}</span><div><b>${esc(r.t)}</b><p>${esc(r.x)}</p></div>${r.act ? btn(esc(r.act[0]), r.act[1], '') : ''}</div>`; }
function staffTab(w, c) {
  const st = A.staffingTable(c), pm = A.pmOf(c), cands = A.pmCandidates(c);
  let h = `<section class="ocard"><h2>Seats by function</h2><table class="otbl"><thead><tr><th>Function</th><th class="num">Planned</th><th class="num">Filled</th><th>Coverage</th></tr></thead><tbody>${st.plan.map(p => `<tr><td>${esc(p.name)}</td><td class="num">${p.n}</td><td class="num">${p.have}</td><td>${meter(p.n ? p.have / p.n : 1, p.have < p.n * 0.7 ? 'b' : p.have < p.n ? 'w' : '')}</td></tr>`).join('')}</tbody></table>
    <p class="pg-note">Billing and CPARS use pooled coverage: someone in a neighboring skill counts at a discount.${c.selfDays ? ` You delivered ${c.selfDays} days yourself this month.` : ''}</p></section>`;
  h += `<section class="ocard"><h2>By labor category</h2>${st.groups.length ? `<table class="otbl"><thead><tr><th>Category</th><th class="num">FTE</th><th>People</th></tr></thead><tbody>${st.groups.map(g => `<tr><td style="width:190px"><b>${esc(g.name)}</b></td><td class="num">${g.fte}</td><td><div class="pg-people">${g.people.slice(0, 30).map(e => `<span class="${e.morale < 40 ? 'lo' : ''}" ${tip(`${A.titleOf(e)}, skill ${e.skill}, morale ${Math.round(e.morale)}${e.split ? ', half time' : ''}`)}>${av(e.name)}${esc(e.name)}</span>`).join('')}${g.people.length > 30 ? `<small>and ${g.people.length - 30} more</small>` : ''}</div></td></tr>`).join('')}</tbody></table>` : '<p class="pg-note">Nobody is assigned. Escalate staffing or assign people in People.</p>'}</section>`;
  h += `<section class="ocard"><h2>Program manager</h2><p style="font-size:13px;margin:0 0 10px">${pm ? `${esc(pm.name)} runs it now.` : 'Nobody runs it now.'} Bench and corporate staff move onto the contract; someone already on another contract splits their time half and half.</p>
    ${cands.length ? `<table class="otbl"><tbody>${cands.slice(0, 10).map(e => `<tr><td><b>${esc(e.name)}</b><small>${esc(A.titleOf(e))} · skill ${e.skill}</small></td><td>${e.assign === 'c:' + c.id || e.split === c.id ? 'On this contract' : e.assign.startsWith('c:') ? esc(findC(e.assign.slice(2))?.title || 'Another contract') : e.assign === 'bench' ? 'Bench' : 'Corporate'}</td><td class="num">${pm && pm.id === e.id ? '<i class="otag good">PM</i>' : btn('Make PM', 'pgpm', c.id + '|' + e.id)}</td></tr>`).join('')}</tbody></table>` : '<p class="pg-note">No project or program managers on staff. Hire one in People, Hiring (Program management).</p>'}</section>`;
  return h;
}
function moneyTab(w, c) {
  const b = A.burnOf(c), T = b.T, m = A.marginRows().get(c.id);
  let h = `<div class="ocols2"><section class="ocard"><h2>Burn rate</h2><div class="pg-kv"><div><span>Billing at today's staffing</span><b>${money(b.bill)} a month</b></div><div><span>Labor cost (salary and benefits)</span><b>${money(b.cost)} a month</b></div><div><span>Before overhead and G&amp;A</span><b class="${b.bill - b.cost < 0 ? 'neg' : 'pos'}">${money(b.bill - b.cost)} a month</b></div><div><span>Annual value</span><b>${money(c.annual)}</b></div></div></section>
    <section class="ocard"><h2>Funding and ceiling</h2><div class="pg-kv"><div><span>${T.t === 'ffp' ? 'Price' : 'Ceiling'}</span><b>${money(b.ceil)}</b></div><div><span>Funded</span><b>${money(T.funded)}</b></div><div><span>Billed so far</span><b>${money(T.billed)}</b></div>${T.held > 1 ? `<div><span>Waiting to bill</span><b class="neg">${money(T.held)}</b></div>` : ''}<div><span>Funded work left</span><b>${money(b.fundLeft)} (${b.fundMonths > 24 ? 'over two years' : Math.round(b.fundMonths * 10) / 10 + ' months'})</b></div></div>
      <p style="margin:10px 0 4px;font-size:12.5px">${T.t === 'ffp' ? 'Price' : 'Ceiling'} used ${pc(b.ceilPct)}</p>${meter(b.ceilPct, b.ceilPct > 0.95 ? 'b' : b.ceilPct > 0.85 ? 'w' : '') .replace('pg-mtr', 'pg-mtr wide')}${T.lost > 1 ? `<p class="pg-note" style="color:var(--red)">${money(T.lost)} of work went unbilled past the ceiling or unfunded.</p>` : ''}</section></div>`;
  h += `<section class="ocard"><h2>Budget and margin, last 12 closed months</h2>${m && (m.rev > 1 || m.dl > 1) ? `<div class="pg-kv"><div><span>Revenue</span><b>${money(m.rev)}</b></div><div><span>Direct labor</span><b class="neg">${money(-m.dl)}</b></div><div><span>Fringe on that labor</span><b class="neg">${money(-m.fringe)}</b></div><div class="tot"><span>Gross margin</span><b>${money(m.gm)} (${pc(m.gm / (m.rev || 1))})</b></div><div><span>Overhead, spread on its labor</span><b class="neg">${money(-m.oh)}</b></div><div><span>G&amp;A, spread on its cost</span><b class="neg">${money(-m.ga)}</b></div><div class="tot"><span>Operating profit</span><b class="${m.op < 0 ? 'neg' : 'pos'}">${money(m.op)} (${pc(m.op / (m.rev || 1))})</b></div></div><p class="pg-note">Same numbers as the Finance waterfall, drilled to this contract. Indirect costs are spread at the period's actual rates.</p>` : '<p class="pg-note">Fills in after the first month closes.</p>'}</section>`;
  h += `<section class="ocard"><h2>Contract terms</h2>${ctrTermsHTML(c)}</section>`;
  return h;
}
function schedTab(w, c) {
  const st = c.startDay, en = A.endDay(c), span = Math.max(1, en - st), x = d => Math.max(0, Math.min(100, (d - st) / span * 100)), now = G.S.day, opts = A.options(c), dl = A.deliverablesOf(c);
  let h = `<section class="ocard"><h2>Period of performance</h2><p style="margin:0 0 4px;font-size:13px">${dayY(st)} to ${dayY(en)}: ${c.months} months, month ${c.monthsDone} done.${c.months >= 24 ? ' A base year plus option years the government decides on each year.' : ''}</p>
    <div class="pg-tl"><div class="ln"></div><div class="dn" style="width:${x(now)}%"></div>${opts.map(o => `<div class="op ${o.st}" style="left:${x(o.day)}%" ${tip(`Option ${o.n}: ${o.st === 'done' ? 'exercised' : dayY(o.day)}`)}><small>Opt ${o.n}</small></div>`).join('')}<div class="now" style="left:${x(now)}%"><small>Today</small></div><span class="ends">${day(st)}</span><span class="ends r">${day(en)}</span></div>
    ${opts.length ? `<table class="otbl"><thead><tr><th>Option</th><th>Decision</th><th>Status</th></tr></thead><tbody>${opts.map(o => `<tr><td>Option year ${o.n}</td><td>${dayY(o.day)}</td><td>${o.st === 'done' ? '<i class="otag good">Exercised</i>' : o.st === 'next' ? `<i class="otag mid">Next</i> <small>Odds rise with CPARS and the relationship (${esc(A.relTier(c.office || c.agency).name.toLowerCase())})</small>` : '<i class="otag">Later</i>'}</td></tr>`).join('')}</tbody></table>` : '<p class="pg-note">No option years: it runs to the end date, then a recompete if ratings were good.</p>'}</section>`;
  h += `<div class="ocols2"><section class="ocard"><h2>Deliverables due</h2>${dl.due.length ? `<table class="otbl"><tbody>${dl.due.map(d => `<tr><td>${esc(d.name)}${d.name !== A.DKIND[d.k] ? `<small>${esc(A.DKIND[d.k])}</small>` : ''}</td><td class="num">${day(d.due)}</td></tr>`).join('')}</tbody></table>` : '<p class="pg-note">Nothing in the next two months.</p>'}<p class="pg-note">On-time chance ${pc(dl.p)}: staffing, the program manager and delivery leadership raise it; open trouble lowers it.</p></section>
    <section class="ocard"><h2>Delivered</h2>${dl.done.length ? `<table class="otbl"><tbody>${dl.done.map(d => `<tr><td>${esc(d.name)}<small>due ${day(d.due)}</small></td><td class="num">${d.st === 'on' ? '<i class="otag good">On time</i>' : '<i class="otag bad">Late</i>'}</td></tr>`).join('')}</tbody></table>` : '<p class="pg-note">Nothing delivered yet.</p>'}<p class="pg-note">Late deliverables cost CPARS for two months (0.05 for a status report, 0.12 for a review or product), and late reviews and milestones cost relationship.</p></section></div>`;
  return h;
}
function risksTab(w, c) {
  const rk = A.risks(c);
  return `<section class="ocard"><h2>Risk register</h2><p style="font-size:13px;margin:0 0 10px">Built from the contract's real state each day: staffing, ceiling and funding, people, the customer, the schedule and open problems.</p>${rk.length ? `<div class="pg-list">${rk.map(riskRow).join('')}</div>` : '<p class="pg-note">No open risks.</p>'}</section>`;
}
function perfTab(w, c) {
  const pf = A.meta(c).perf, bd = A.cparsBreakdown(c), off = c.office || c.agency, t = A.relTier(off);
  let h = `<section class="ocard"><h2>Performance score</h2>${perfChart(pf)}<p class="pg-note">Each month: the CPARS rating (60 points), deliverables on time (25) and staffing (15), minus 5 for each open problem.</p></section>`;
  h += `<div class="ocols2"><section class="ocard"><h2>CPARS history</h2>${cparsBars(c)}${c.cpars.length ? `<p class="pg-note">Average ${c.avgCpars.toFixed(2)} over ${c.cpars.length} months. ${c.cpars.filter(v => v >= 4).length} rated Very Good or better.</p>` : ''}</section>
    <section class="ocard"><h2>Next rating, as it stands</h2><div class="pg-bd">${bd.parts.map(p => `<div><span>${esc(p.label)}</span><b class="${p.value < 0 ? 'neg' : p.value > 0 ? 'pos' : ''}">${p.value > 0 ? '+' : ''}${Math.round(p.value * 100) / 100}</b></div>`).join('')}<div><span><b>Rating</b></span><b>${A.CPARS[Math.round(bd.clamped(1, 5))]}</b></div></div></section></div>`;
  h += `<section class="ocard"><h2>Customer relationship: ${esc(office(c)?.short || '')}</h2>${ladder(off)}<p class="pg-note">Relationship ${Math.round(A.rel(off))} of 100. ${esc(t.what)}</p></section>`;
  return h;
}
const ladder = off => { const t = A.relTier(off); return `<div class="pg-ladder">${A.REL_TIERS.map(x => `<div class="r${x.i} ${x.i === t.i ? 'on' : ''}" ${tip(x.what)}><b>${esc(x.name)}</b>${x.i === 0 ? 'Grievance' : x.i === 1 ? 'Under 12' : x.i === 2 ? '12 to 34' : x.i === 3 ? '35 to 57' : x.i === 4 ? '58 to 79' : '80 and up'}</div>`).join('')}</div>`; };
function contractView(w, c) {
  const t = w.sub.ct || 'over';
  return contractHead(w, c) + ({ over: overTab, staff: staffTab, money: moneyTab, sched: schedTab, risks: risksTab, perf: perfTab }[t] || overTab)(w, c);
}

// ---------- decisions ----------
function decView(w) {
  const ds = A.decisions();
  let h = hero('Decisions', 'Delivery events waiting for a call. A program manager on the contract decides after three days, the COO a day later if there is no PM, and after a week a default applies.');
  if (!ds.length) return h + '<div class="pg-empty">Nothing waiting. Scope creep, customer changes, funding delays, defects, urgent requests and people leaving show up here.</div>';
  return h + ds.map(({ e, c }) => c ? `<div style="margin-bottom:2px"><button class="pg-back" data-os="pgopen" data-v="${c.id}" style="margin-bottom:4px">${esc(c.title)}</button></div>${evCard(e, c)}` : '').join('');
}
// ---------- customers ----------
function custView(w) {
  const S = G.S, offs = new Set([...S.contracts.map(c => c.office || c.agency), ...Object.keys(S.relations).filter(k => (S.relations[k] || 0) >= 5)]);
  const rows = [...offs].map(id => ({ id, b: A.buyer(id), t: A.relTier(id), r: A.rel(id), cs: S.contracts.filter(c => (c.office || c.agency) === id) })).filter(x => x.b && x.b.id === x.id).sort((a, b) => b.t.i - a.t.i || b.r - a.r);
  let h = hero('Customers', 'Where you stand with each buying office, from detractor to strong advocate. Good delivery, check-ins and answered requests move you up; bad ratings, late work and hard noes move you down.');
  h += `<section class="ocard"><h2>The ladder</h2><table class="otbl"><tbody>${A.REL_TIERS.slice().reverse().map(t => `<tr><td style="width:150px"><i class="otag pg-rel r${t.i}">${esc(t.name)}</i></td><td>${esc(t.what)}</td><td class="num">${rows.filter(r => r.t.i === t.i).length}</td></tr>`).join('')}</tbody></table>
    <p class="pg-note">Option exercise odds: detractor -15 points, supportive +2, ally +4, advocate +6. Allies and advocates give references on bids at other offices of their agency (+2 or +3). Detractors cost 5 points on their own bids.</p></section>`;
  h += `<section class="ocard" style="padding:8px 12px"><table class="otbl pg-tbl"><thead><tr><th>Office</th><th>Tier</th><th>Relationship</th><th class="num">Contracts</th><th class="num hide-s">Annual value</th></tr></thead><tbody>${rows.slice(0, 80).map(x => `<tr ${x.cs[0] ? `data-os="pgopen" data-v="${x.cs[0].id}"` : ''}><td><b>${esc(x.b.short)}</b><small>${esc(x.b.name)}</small></td><td>${relTag(x.id)}</td><td>${meter(x.r / 100)}<small>${Math.round(x.r)}</small></td><td class="num">${x.cs.length}</td><td class="num hide-s">${moneyShort(x.cs.reduce((a, c) => a + c.annual, 0))}</td></tr>`).join('')}</tbody></table></section>`;
  return h;
}
// ---------- divisions ----------
function divView(w) {
  const S = G.S, D = A.divs(), st = A.areaStats(), cands = A.leaderCandidates(), sug = A.divSuggestions().slice();
  if (w.sub.pick && !sug.some(s => s.a === w.sub.pick) && st.some(a => a.a === w.sub.pick && !a.has)) sug.unshift({ a: w.sub.pick });
  let h = hero('Divisions', `Split a big service area or customer group into a division with its own leader, P&L, goals and monthly report. Specialization and accountability, at the price of overhead, duplicated support and some internal competition. Suggested once you have ${A.DIV_AT.heads}+ people and an area with ${Math.round(A.DIV_AT.share * 100)}% of revenue, ${moneyShort(A.DIV_AT.annual)} a year and ${A.DIV_AT.staff}+ people.`);
  const sel = (area) => `<select class="pg-sel" data-os-sel="pglead" id="pglead-${area}">${cands.length ? cands.map(x => `<option value="${x.e.id}">${esc(x.e.name)}, ${esc(A.titleOf(x.e))}, skill ${x.e.skill}${x.promote ? ' (promote to director)' : ''}</option>`).join('') : '<option value="">Nobody eligible</option>'}</select>`;
  for (const s of sug) { const a = st.find(x => x.a === s.a); if (!a) continue;
    h += `<div class="pg-sug"><h3>${a.ready ? 'Consider' : 'Set up'} a ${esc(a.name)} division</h3><p>Your ${esc(a.name.toLowerCase())} ${a.kind === 'service' ? 'work' : 'business'} ${a.ready ? 'has grown large' : 'is'}: ${a.n} contracts, ${moneyShort(a.annual)} a year (${pc(a.share)} of the company), ${a.staff} people. <b>Benefits:</b> a CPARS lift on its contracts, a few points of win chance on bids in its area, one leader accountable for its P&amp;L. <b>Costs:</b> ${money(A.DIV_AT.setup)} to set up, the leader's time off billable work, about ${money(A.DIV_AT.support + a.annual / 12 * A.DIV_AT.supportShare)} a month of duplicated support, and rivalry with other divisions.</p>
      <div class="row">${sel(a.a)}${btn('Create the division', 'pgdivnew', a.a, 'pri', cands.length ? '' : 'disabled')}</div></div>`; }
  for (const d of D) {
    const l = A.divLead(d), cs = A.divContracts(d.id), pl = A.divPL(d.id, 12), annual = cs.reduce((a, c) => a + c.annual, 0), rated = cs.filter(c => c.cpars.length), cp = rated.length ? rated.reduce((a, c) => a + c.avgCpars, 0) / rated.length : 0;
    const mails = A.simMails ? A.simMails().filter(m => m.div === d.id).slice(-1) : [];
    h += `<div class="pg-dv"><header><div><h2>${esc(A.AREAS[d.area].name)}</h2><small>${l ? `Led by ${esc(l.name)}, ${esc(A.titleOf(l))}, skill ${l.skill}` : '<b style="color:var(--red)">No leader</b>'} · since ${dayY(d.d)}</small></div><div style="display:flex;gap:6px;flex-wrap:wrap">${mails.length ? btn(`${ic(IC.mail)}Last report`, 'pgmail', mails[0].id) : ''}${btn('Fold it back in', 'pgdivdel', d.id, '', tip('Ends the division: no more support cost, and no more division bonus'))}</div></header>
      <div class="okpis" style="margin:12px 0">${kpi('Contracts', cs.length, moneyShort(annual) + ' a year')}${kpi('People', A.divStaff(d.id).length)}${kpi('Revenue, 12 months', moneyShort(pl.rev), pl.rev ? `operating ${pc(pl.op / pl.rev)}` : 'From closed months')}${kpi('Division net', moneyShort(pl.net ?? pl.op), `after ${moneyShort(pl.sup || 0)} support`)}${kpi('Average CPARS', cp ? cp.toFixed(2) : '–', `goal ${d.goal.cpars.toFixed(1)}`)}</div>
      <div class="ocols2"><section class="ocard" style="margin:0"><h2>Goals for the year</h2><p style="font-size:13px;margin:0 0 4px">Annual value ${moneyShort(annual)} of ${moneyShort(d.goal.rev)}</p>${meter(annual / Math.max(1, d.goal.rev)).replace('pg-mtr', 'pg-mtr wide')}<p style="font-size:13px;margin:10px 0 4px">CPARS ${cp ? cp.toFixed(2) : '–'} against ${d.goal.cpars.toFixed(1)}</p>${meter(cp / 5).replace('pg-mtr', 'pg-mtr wide')}<p class="pg-note">Year ends ${dayY(d.goal.by)}.</p></section>
      <section class="ocard" style="margin:0"><h2>Monthly P&amp;L</h2>${d.hist.length ? `<table class="otbl"><thead><tr><th>Month</th><th class="num">Revenue</th><th class="num">Operating</th><th class="num">Support</th><th class="num">CPARS</th></tr></thead><tbody>${d.hist.slice(-6).reverse().map(x => `<tr><td>Month ${x.m}</td><td class="num">${moneyShort(x.rev)}</td><td class="num">${moneyShort(x.op)}</td><td class="num">${moneyShort(x.sup)}</td><td class="num">${x.cpars ? x.cpars.toFixed(2) : '–'}</td></tr>`).join('')}</tbody></table>` : '<p class="pg-note">The first month closes into the division P&amp;L at the next month end.</p>'}</section></div>
      ${!l ? `<div class="row" style="margin-top:10px;display:flex;gap:8px">${sel('L' + d.id)}${btn('Name the leader', 'pgdivlead', d.id, 'pri')}</div>` : ''}</div>`;
  }
  h += `<section class="ocard"><h2>Service areas and customer groups</h2><table class="otbl pg-tbl"><thead><tr><th>Area</th><th class="num">Contracts</th><th class="num">Annual value</th><th class="num">Share</th><th class="num hide-s">People</th><th></th></tr></thead><tbody>${st.map(a => `<tr><td><b>${esc(a.name)}</b><small>${a.kind === 'service' ? 'Service area' : 'Customer group'}</small></td><td class="num">${a.n}</td><td class="num">${moneyShort(a.annual)}</td><td class="num">${pc(a.share)}</td><td class="num hide-s">${a.staff}</td><td class="num">${a.has ? '<i class="otag good">Division</i>' : a.n ? btn(a.ready ? 'Set up' : 'Set up early', 'pgdivpick', a.a, a.ready ? 'pri' : '', a.ready ? '' : tip('Not suggested yet: smaller areas carry the same overhead')) : ''}</td></tr>`).join('')}</tbody></table>
    ${!sug.length ? `<p class="pg-note">${S.employees.length < A.DIV_AT.heads ? `Divisions make sense past ${A.DIV_AT.heads} people. You have ${S.employees.length}.` : 'Your advisor suggests a division by mail when an area is ready.'}</p>` : ''}
</section>`;
  return h;
}
// ---------- storylines ----------
function storyView(w) {
  const S = G.S, opps = A.storyOpps(), cs = S.contracts.filter(c => A.meta(c).story), q = A.storyQualified();
  let h = hero('Storylines', 'Large, multi-phase programs: IT modernization, AI initiatives, cyber programs, cloud migrations and defense shipbuilding support. They come to qualified companies, run their own arc of hard calls, and the next phase comes as a modification when you deliver.');
  if (!q && !opps.length && !cs.length) h += `<div class="pg-empty">Not yet. Storyline programs come to companies with 4+ past performance references, 20+ people, reputation 30+ and $2M+ revenue over twelve months. You have ${A.pastPerfCount()} references, ${S.employees.length} people, reputation ${Math.round(S.rep)} and ${moneyShort(A.ttm())}.</div>`;
  if (opps.length) h += `<section class="ocard"><h2>In the pipeline</h2><table class="otbl"><tbody>${opps.map(o => `<tr data-os="pgcrm" data-v="${o.id}"><td><b>${esc(o.title)}</b><small>${esc(A.buyer(o.office)?.short || '')} · ${esc(A.STORY[o.story].name)} · ${o.stage === 'rfp' ? 'RFP open' : o.stage === 'sources' ? 'Sources sought' : 'Forecast'}</small></td><td class="num">${moneyShort(o.value)} a year<small>${o.months} months</small></td></tr>`).join('')}</tbody></table></section>`;
  for (const c of cs) { const st = A.meta(c).story, K = A.STORY[st.k];
    const steps = ['Discovery', 'The hard middle', `Phase ${st.ph} review`];
    h += `<section class="ocard"><h2 style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span>${esc(c.title)}</span>${btn('Open dashboard', 'pgopen', c.id)}</h2><p style="font-size:13px;margin:0">${esc(K.blurb)} Phase ${st.ph}, ${moneyShort(c.annual)} a year, ${A.HEALTH_NAME[A.health(c)].toLowerCase()}.</p>
      <div class="pg-arc">${steps.map((s, i) => `<span class="${i < st.step ? 'done' : i === st.step ? 'cur' : ''}">${esc(s)}${i === st.step && st.step < 3 ? `<br><small>${day(st.next)}</small>` : ''}</span>`).join('')}</div></section>`; }
  if (q && !opps.length && !cs.length) h += '<div class="pg-empty">You qualify. Storyline programs show up as forecasts in the pipeline now and then; your mail will have an industry notice when one does.</div>';
  return h;
}

// ---------- app ----------
function parts(w) {
  injectCss('os-programs-css', CSS);
  if (!G.S) return { main: '' };
  const tab = w.sub.v || 'port', c = w.sub.cid && findC(w.sub.cid);
  if (w.sub.cid && !c) w.sub.cid = '';
  const all = A.programPortfolio(), red = all.filter(r => r.h === 'red').length, yel = all.filter(r => r.h === 'yellow').length, dec = A.openDEvents().length, sug = A.divSuggestions().length;
  const cnt = { port: all.length, dec, div: A.divs().length || sug, story: A.storyOpps().length + G.S.contracts.filter(x => A.meta(x).story).length };
  const side = `<p class="oside-h">Programs</p>${TABS.map(([k, l, g]) => `<button class="oside-i ${tab === k && !(k === 'port' && c) ? 'on' : ''}" data-os="pgtab" data-v="${k}" aria-current="${tab === k}">${ic(g)}<span>${l}</span>${cnt[k] ? `<b class="ocnt" ${k === 'dec' ? 'style="background:var(--amber);color:#fff"' : k === 'div' && sug ? 'style="background:var(--os-acc);color:#fff"' : ''}>${cnt[k]}</b>` : ''}</button>`).join('')}
    <div class="oside-meter"><small>Portfolio health</small><div style="display:flex;gap:10px;font-size:12.5px"><span>${hdot('green')} ${all.length - red - yel}</span><span>${hdot('yellow')} ${yel}</span><span>${hdot('red')} ${red}</span></div><small>${G.S.employees.some(A.isCOO) ? 'COO runs delivery' : 'No COO yet'}</small></div>`;
  const main = `<div class="pg">${c ? contractView(w, c) : (tab === 'dec' ? decView : tab === 'cust' ? custView : tab === 'div' ? divView : tab === 'story' ? storyView : portView)(w)}</div>`;
  const tool = `<span style="font-size:12.5px;color:var(--os-mut);white-space:nowrap">${all.length} contracts${red ? ` · <b style="color:var(--red)">${red} at risk</b>` : ''}${dec ? ` · <b style="color:var(--amber)">${dec} decision${dec > 1 ? 's' : ''}</b>` : ''}</span><span class="osp"></span>${dec ? btn('Decisions', 'pgtab', 'dec', 'pri') : ''}`;
  return { side, tool, main, sub: red ? `${red} at risk` : '' };
}
function cmd(w, c, v) {
  switch (c) {
    case 'pgtab': w.sub.v = v; w.sub.cid = ''; w.scrollTop = true; return true;
    case 'pgflt': w.sub.flt = v; return true;
    case 'pgopen': w.sub.cid = v; w.sub.ct = 'over'; w.scrollTop = true; return true;
    case 'pgback': w.sub.cid = ''; w.sub.v = 'port'; w.scrollTop = true; return true;
    case 'pgct': w.sub.ct = v; w.scrollTop = true; return true;
    case 'ptabstaff': w.sub.ct = 'staff'; return true;
    case 'pdec': w.sub.ct = 'over'; return true;
    case 'pesc': return run(A.escalateStaffing(w.sub.cid));
    case 'pceil': return run(A.requestMod(w.sub.cid, 'ceil'));
    case 'pgesc': return run(A.escalateStaffing(v));
    case 'pgmod': { const [id, k] = v.split('|'); return run(A.requestMod(id, k)); }
    case 'pgrev': { const [id, k] = v.split('|'); return run(A.programReview(id, k)); }
    case 'pgpm': { const [id, e] = v.split('|'); return run(A.assignPM(id, e)); }
    case 'pgdec': { const [id, i] = v.split('|'), ev: any = A.openDEvents().find((e: any) => e.id === id), o = ev?.o?.[+i];
      // hands-on calls (the ones that cost you energy) play Ticket triage: a sharp run makes it a better call
      if (o?.e && (A.G.S as any).energy >= o.e && !qgOff()) { playQG(ev.k === 'award' ? 'redpen' : ev.k === 'vip' ? 'room' : 'triage', `${ev.t}`, m => run(A.resolveDEvent(id, +i, 'you', m))); return false; }
      return run(A.resolveDEvent(id, +i, 'you')); }
    case 'pgdivnew': { const s = document.getElementById('pglead-' + v); w.sub.pick = ''; return run(A.createDivision(v, s ? s.value : '')); }
    case 'pgdivlead': { const s = document.getElementById('pglead-L' + v); return run(A.setDivLead(v, s ? s.value : '')); }
    case 'pgdivdel': return run(A.dissolveDivision(v));
    case 'pgdivpick': w.sub.pick = v; w.scrollTop = true; return true;
    case 'pgmail': UI.osOpen('mail', { sub: { box: 'inbox', mail: v, one: '' } }); return true;
    case 'pgcrm': UI.osOpen('crm', { tab: 'pipe' }); return true;
  }
  return false;
}
registerApp({ id: 'programs', name: 'Programs', what: 'Contract delivery: health, staffing, money, schedule, risks and decisions', glyph: GLYPH, c: ['#3a9d7a', '#1c6450'], w: 1160, h: 780, grp: 'Company', render: parts, cmd,
  badge: () => { if (!G.S || !G.S.prog) return { n: 0, hot: false }; const n = A.openDEvents().length; return { n, hot: n > 0 }; } });
