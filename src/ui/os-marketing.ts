// @ts-nocheck
// Marketing: the GovOS app for brand and the marketing function. Brand score and its drivers, campaigns with
// budgets and measured results, press clippings, the metrics dashboard, the company page on the network, and
// the marketing team with what each role unlocks and what it adds to proposals.
// Rules and numbers live in src/sim/brand.ts and src/sim/marketing.ts.
import * as A from '../api';
import { UI } from './hooks';
import { registerApp } from './os';
import { esc, ic, day, dayY, usd, short, av, run, injectCss } from './os-kit-web';
const { G } = A as any;

const GLYPH = 'M3 10v4h3l6 4V6L6 10zM15.5 8.5a5 5 0 010 7M18 6a8.5 8.5 0 010 12';
const IC = {
  over: 'M4 20V10m6 10V4m6 16v-7m4 7H2', camp: 'M3 10v4h3l6 4V6L6 10zM15.5 8.5a5 5 0 010 7', press: 'M4 5h13v14H6a2 2 0 01-2-2zM17 8h3v9a2 2 0 01-2 2M7 9h7M7 12h7M7 15h4', page: 'M4 4h16v16H4zM4 9h16M9 9v11',
  team: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0M16 4.6a3.5 3.5 0 010 6.8M18 14.2A6 6 0 0121.5 20', up: 'M5 15l7-7 7 7', down: 'M5 9l7 7 7-7', check: 'M5 12.5l4.5 4.5L19 7.5', lock: 'M5 11h14v10H5zM8 11V7a4 4 0 018 0v4', out: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
};
const TABS = [['over', 'Overview', IC.over], ['camp', 'Campaigns', IC.camp], ['press', 'Press clippings', IC.press], ['page', 'Company page', IC.page], ['team', 'Team and proposals', IC.team]];
const CSS = `
.mkt{max-width:1180px;margin:0 auto}
.mkt-score{display:flex;gap:20px;align-items:center}.mkt-score h2{margin:0}.mkt-score p{margin:4px 0 0;color:var(--os-mut);font-size:13px}
.mkt-ring{--v:0;width:118px;height:118px;border-radius:50%;flex:none;display:grid;place-items:center;background:conic-gradient(var(--os-acc) calc(var(--v)*1%),light-dark(#e3e8ef,#26344c) 0)}
.mkt-ring>div{width:92px;height:92px;border-radius:50%;background:var(--card);display:flex;flex-direction:column;align-items:center;justify-content:center}.mkt-ring b{font:700 30px/1 var(--serif)}.mkt-ring small{font-size:11.5px;color:var(--os-mut);margin-top:3px}
.mkt-parts{display:flex;flex-direction:column;gap:2px;font-size:13px;margin-top:14px}.mkt-parts div{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px solid var(--os-bd)}.mkt-parts div:last-child{border:0}
.mkt-parts .neg{color:var(--red);font-weight:700}.mkt-parts .pos{color:var(--green);font-weight:700}
.mkt-chart{display:flex;align-items:flex-end;gap:2px;height:130px;padding:6px 0 0;border-bottom:1px solid var(--os-bd);position:relative}
.mkt-chart>div{flex:1;min-width:0;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;cursor:default}
.mkt-chart>div:hover i{filter:brightness(1.15)}
.mkt-chart i{display:block;width:min(70%,26px);border-radius:4px 4px 0 0;background:var(--os-acc);min-height:2px}
.mkt-chart b{font-size:10.5px;font-weight:650;color:var(--ink);margin-bottom:3px}
.mkt-ax{display:flex;gap:2px;font-size:10.5px;color:var(--os-mut);margin-top:4px}.mkt-ax span{flex:1;min-width:0;text-align:center;white-space:nowrap;overflow:hidden}
.mkt-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px;margin-bottom:14px}
.mkt-cd{border:1px solid var(--os-bd);border-radius:12px;background:var(--card);padding:13px 14px;display:flex;flex-direction:column;gap:7px}
.mkt-cd.lock{opacity:.78}.mkt-cd header{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}.mkt-cd header b{font-size:14px}
.mkt-cd p{margin:0;font-size:12.5px;color:var(--os-mut)}.mkt-cd .meas{color:var(--ink);font-size:12px}
.mkt-tiers{display:flex;gap:6px;flex-wrap:wrap}.mkt-tiers button{flex:1;min-width:74px;border:1px solid var(--os-bd);background:var(--os-wb);border-radius:9px;padding:6px 8px;cursor:pointer;color:var(--ink);font-size:12px;text-align:left}
.mkt-tiers button:hover:not(:disabled){border-color:var(--os-acc);background:var(--os-hov)}.mkt-tiers button:disabled{opacity:.45;cursor:default}.mkt-tiers button b{display:block;font-size:12.5px}.mkt-tiers button small{color:var(--os-mut)}
.mkt-why{font-size:12px;color:var(--red)}
.mkt-lk svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:2;flex:none}
.mkt-run{border:1px solid var(--os-bd);border-left:4px solid var(--os-acc);border-radius:12px;background:var(--card);padding:12px 14px;margin-bottom:10px}
.mkt-run header{display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap}.mkt-run header b{font-size:14px}
.mkt-run .meta{font-size:12px;color:var(--os-mut);margin-top:3px}
.mkt-res{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin-top:10px}
.mkt-res div{background:var(--os-wb);border:1px solid var(--os-bd);border-radius:9px;padding:7px 9px;display:flex;flex-direction:column}.mkt-res span{font-size:11px;color:var(--os-mut);font-weight:600}.mkt-res b{font:700 17px/1.2 var(--serif)}
.mkt-tl{height:6px;border-radius:3px;background:light-dark(#e3e8ef,#26344c);overflow:hidden;margin-top:8px}.mkt-tl i{display:block;height:100%;background:var(--os-acc)}
.mkt-clip{display:flex;gap:12px;padding:12px 0;border-bottom:1px solid var(--os-bd)}.mkt-clip:last-child{border:0}
.mkt-clip>i{flex:none;width:30px;height:30px;border-radius:8px;display:grid;place-items:center;font-style:normal}
.mkt-clip>i svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:2.2}
.mkt-clip>i.good{background:color-mix(in srgb,var(--green) 15%,transparent);color:var(--green)}.mkt-clip>i.bad{background:color-mix(in srgb,var(--red) 14%,transparent);color:var(--red)}
.mkt-clip b{display:block;font:700 15px/1.3 var(--serif)}.mkt-clip p{margin:3px 0 0;font-size:13px}.mkt-clip small{color:var(--os-mut);font-size:12px}
.mkt-role{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}
.mkt-r{border:1px solid var(--os-bd);border-radius:12px;padding:12px;background:var(--card);display:flex;flex-direction:column;gap:6px}.mkt-r.on{border-color:color-mix(in srgb,var(--green) 45%,var(--os-bd))}
.mkt-r header{display:flex;justify-content:space-between;gap:8px}.mkt-r header b{font-size:14px}.mkt-r p{margin:0;font-size:12.5px;color:var(--os-mut)}
.mkt-ppl{display:flex;flex-wrap:wrap;gap:6px}.mkt-ppl span{display:inline-flex;align-items:center;gap:6px;font-size:12px;border:1px solid var(--os-bd);border-radius:20px;padding:2px 9px 2px 2px}.mkt-ppl .oav{width:22px;height:22px;font-size:9px}
@container (max-width:640px){.mkt-score{flex-direction:column;align-items:flex-start}}
`;
const pct = v => `${Math.round(v)}%`;
const num = v => Math.round(v).toLocaleString('en-US');
const mlabel = m => day(m * 30 + 1).split(' ')[0];

/** A one-series bar chart: values with labels on the last bar and the peak, tooltips on every bar. */
function bars(vals, labels, fmt, tip) {
  if (!vals.length) return '<p style="margin:0;font-size:13px;color:var(--os-mut)">Not enough history yet. A bar appears at the end of each month.</p>';
  const max = Math.max(1, ...vals), peak = vals.indexOf(Math.max(...vals));
  return `<div class="mkt-chart">${vals.map((v, i) => `<div data-tip="${esc(tip(i))}">${i === vals.length - 1 || i === peak ? `<b>${esc(fmt(v))}</b>` : ''}<i style="height:${Math.max(1.5, v / max * 82)}%"></i></div>`).join('')}</div><div class="mkt-ax">${labels.map(l => `<span>${esc(l)}</span>`).join('')}</div>`;
}
function overView(w) {
  const S = G.S, B = A.brandParts(), v = B.score, met = A.mktMetrics(), an = A.analytics(), h = A.mktState().hist.slice(-12), bh = A.brandHistory().slice(-12);
  let x = `<div class="ohero"><div><h1>Brand and growth</h1><p>How the market sees ${esc(S.player.company)}, and what marketing brings in. Brand adds win chance at 45 and 60, and every campaign gets more out of the same budget.</p></div></div>`;
  x += `<div class="okpis"><div class="okpi"><span>Pipeline influenced</span><b>${short(met.pipe)}</b><small>${an ? `${short(met.open)} open, ${short(met.bids)} in proposals, ${short(met.won)} won` : 'a year of value from campaign leads'}</small></div>
    <div class="okpi"><span>Leads from campaigns</span><b>${met.leads}</b><small>${an && met.leads ? `${usd(met.spend / Math.max(1, met.leads))} spent per lead` : 'since you started marketing'}</small></div>
    <div class="okpi"><span>Brand awareness</span><b>${v}</b><small>${esc(A.brandLabel(v))}</small></div>
    <div class="okpi"><span>Partners</span><b>${met.partners}</b><small>primes that know you well</small></div>
    <div class="okpi"><span>Customer satisfaction</span><b>${met.sat ? pct(met.sat) : 'n/a'}</b><small>average CPARS as a share of 5</small></div></div>`;
  x += `<div class="ocols2"><section class="ocard"><div class="mkt-score"><div class="mkt-ring" style="--v:${v}"><div><b>${v}</b><small>of 100</small></div></div><div><h2>${esc(A.brandLabel(v))}</h2><p>${v >= 60 ? '+2 win chance on every competitive bid.' : v >= 45 ? '+1 win chance on every competitive bid. At 60 it is +2.' : `At 45 the brand starts adding win chance. ${45 - v} to go.`}</p></div></div>
      <div class="mkt-parts">${B.parts.map(([l, n]) => `<div><span>${esc(l)}</span><b class="${n < 0 ? 'neg' : 'pos'}">${n > 0 ? '+' : ''}${n}</b></div>`).join('')}</div></section>
    <section class="ocard"><h2>Brand score by month</h2>${bars(bh.map(r => r.v), bh.map(r => mlabel(r.m)), n => String(Math.round(n)), i => `${mlabel(bh[i].m)}: brand ${bh[i].v}`)}
      <h2 style="margin-top:18px">Leads by month</h2>${an ? bars(h.map(r => r.leads), h.map(r => mlabel(r.m)), n => String(n), i => `${mlabel(h[i].m)}: ${h[i].leads} leads, ${usd(h[i].spend)} spent, ${h[i].apps} extra applicants`) : `<p style="margin:0;font-size:13px;color:var(--os-mut);display:flex;gap:8px;align-items:flex-start"><span class="mkt-lk">${ic(IC.lock)}</span><span>A proposal marketing lead (Marketing Manager) or a CMO tracks leads and spend month by month.</span></p>`}</section></div>`;
  if (h.length && an) x += `<section class="ocard"><h2>Monthly metrics</h2><table class="otbl"><thead><tr><th>Month</th><th class="num">Brand</th><th class="num">Leads</th><th class="num">Pipeline influenced</th><th class="num">Extra applicants</th><th class="num">Partners</th><th class="num">Satisfaction</th><th class="num">Spend</th></tr></thead><tbody>${h.slice().reverse().map(r => `<tr><td>${esc(mlabel(r.m))}</td><td class="num">${r.brand}</td><td class="num">${r.leads}</td><td class="num">${short(r.pipe)}</td><td class="num">${r.apps}</td><td class="num">${r.partners}</td><td class="num">${r.sat ? pct(r.sat) : 'n/a'}</td><td class="num">${usd(r.spend)}</td></tr>`).join('')}</tbody></table></section>`;
  return x;
}
const RES = [['leads', 'Leads', v => String(v)], ['pipe', 'Pipeline', v => short(v)], ['won', 'Won', v => short(v)], ['apps', 'Applicants', v => num(v)], ['rel', 'Relationship pts', v => num(v)], ['contacts', 'Contacts', v => String(v)], ['partners', 'New partners', v => String(v)], ['sat', 'CPARS lift', v => '+' + v.toFixed(2)], ['aware', 'Brand', v => '+' + v.toFixed(1)], ['rep', 'Reputation', v => '+' + v.toFixed(2)]];
function results(c) { const r = c.res, cells = RES.filter(([k]) => r[k] > (k === 'aware' || k === 'rep' || k === 'sat' ? 0.05 : 0.5)); return cells.length ? `<div class="mkt-res">${cells.map(([k, l, f]) => `<div><span>${l}</span><b>${f(r[k])}</b></div>`).join('')}</div>` : '<div class="meta" style="margin-top:8px">No results yet.</div>'; }
function campView(w) {
  const S = G.S, act = A.activeCamps(), past = A.pastCamps(), cap = A.campCapacity();
  let x = `<div class="ohero"><div><h1>Campaigns</h1><p>Each campaign has a budget, a duration and someone on the marketing team who runs it. Results are counted as they come in. ${cap ? `Your team can run ${cap} at once.` : 'With no marketing staff you can only work a conference yourself.'}</p></div></div>`;
  if (act.length) x += act.map(c => { const d = A.CAMPAIGNS.find(z => z.k === c.k), f = Math.min(1, (S.day - c.start) / Math.max(1, c.end - c.start));
    return `<div class="mkt-run"><header><b>${esc(d.name)} <i class="otag">${A.TIER_NAME[c.t]}</i></b><button class="obtn" data-os="mkstop" data-v="${c.id}" data-tip="The budget is already spent">Stop early</button></header><div class="meta">Run by ${esc(c.byName)} · ${usd(c.budget)} · ${day(c.start)} to ${day(c.end)} · strength ${c.eff.toFixed(2)}</div><div class="mkt-tl"><i style="width:${Math.round(f * 100)}%"></i></div>${results(c)}</div>`; }).join('');
  x += `<h2 style="font:700 16px var(--serif);margin:16px 0 10px">Start a campaign</h2><div class="mkt-grid">${A.CAMPAIGNS.map(d => {
    const b0 = A.campBlock(d.k, 0), lockRole = /^Needs a /.test(b0), pv = A.campPreview(d.k, w.sub['t' + d.k] ?? 0);
    return `<div class="mkt-cd ${lockRole ? 'lock' : ''}"><header><b>${esc(d.name)}</b><i class="otag">${d.days} days</i></header><p>${esc(d.what)}</p><p class="meas">Measures: ${esc(d.measures)}. Run by: ${esc(d.needs.map(r => A.MROLE_NAME[r].toLowerCase()).join(' or '))}${d.k === 'events' ? ', or you' : ''}.</p>
      ${b0 && (lockRole || /already|customers|requisitions|Everyone/.test(b0)) ? `<span class="mkt-why">${esc(b0)}</span>` : `<div class="mkt-tiers">${d.budgets.map((amt, t) => { const bl = A.campBlock(d.k, t), p = A.campPreview(d.k, t); return `<button data-os="mkstart" data-v="${d.k}|${t}" ${bl ? `disabled data-tip="${esc(bl)}"` : `data-tip="Expect ${esc(p.exp)}"`}><b>${A.TIER_NAME[t]}</b><small>${short(amt)}</small></button>`; }).join('')}</div><small style="color:var(--os-mut);font-size:12px">${pv.who ? `${esc(pv.who.name)} would run it. A medium budget brings ${esc(A.campPreview(d.k, 1).exp)}.` : 'You would work it yourself (' + A.FOUNDER_EVENT_E + ' energy).'}</small>`}</div>`; }).join('')}</div>`;
  if (past.length) x += `<h2 style="font:700 16px var(--serif);margin:6px 0 10px">Finished</h2>${past.slice(0, 8).map(c => { const d = A.CAMPAIGNS.find(z => z.k === c.k); return `<div class="mkt-run" style="border-left-color:var(--os-bd)"><header><b>${esc(d.name)} <i class="otag">${A.TIER_NAME[c.t]}</i></b><small style="color:var(--os-mut)">${day(c.start)} to ${day(c.end)} · ${usd(c.budget)} · ${esc(c.byName)}</small></header>${results(c)}</div>`; }).join('')}`;
  return x;
}
function pressView(w) {
  const S = G.S, list = A.pressList(), aw = A.awardList(), noms = A.nominations();
  let x = `<div class="ohero"><div><h1>Press clippings</h1><p>What the trade press wrote about you. Coverage reacts to what happens: big wins, customer ratings, certifications and awards, and also breaches, layoffs and scandals. Good and bad press both fade over about five months.</p></div><button class="obtn" data-os="mkpaper">${ic(IC.out)}The Beltway Ledger</button></div>`;
  x += list.length ? `<section class="ocard">${list.slice(0, 24).map(p => `<div class="mkt-clip"><i class="${p.tone > 0 ? 'good' : 'bad'}">${ic(p.tone > 0 ? IC.up : IC.down)}</i><div><b>${esc(p.head)}</b><p>${esc(p.body)}</p><small>The Beltway Ledger · ${dayY(p.d)} · brand ${p.tone > 0 ? "+" : "-"}${p.w} when it ran</small></div></div>`).join('')}</section>` : `<div class="oempty" style="height:auto">${ic(IC.press)}<p>No coverage yet. A big win, a certification or an industry award gets you in the paper.</p></div>`;
  x += `<section class="ocard"><h2>Industry awards</h2>${aw.length ? `<div class="mkt-parts">${aw.map(a => `<div><span><b>${esc(a.name)}</b> · ${esc(a.why)}</span><small>${dayY(a.d)}</small></div>`).join('')}</div>` : '<p style="margin:0;font-size:13px;color:var(--os-mut)">None yet. Award season is each autumn: fast growth, high morale, strong CPARS or a big year of wins earn a nomination, and a marketing person writing it helps.</p>'}
    ${noms.filter(n => !n.won).length ? `<p style="margin:10px 0 0;font-size:12.5px;color:var(--os-mut)">Finalist without a win: ${esc(noms.filter(n => !n.won).slice(0, 4).map(n => n.name).join(', '))}.</p>` : ''}</section>`;
  return x;
}
function pageView(w) {
  const S = G.S, cp = A.companyPage(), posts = cp.posts;
  let x = `<div class="ohero"><div><h1>Company page</h1><p>Your page on the professional network. Marketing staff post wins, open jobs, new hires and press coverage for you; followers grow with reputation, staff and posts, and they feed the brand score.</p></div><button class="obtn" data-os="mkrolo">${ic(IC.out)}Open on Rolodeck</button></div>`;
  const likes = posts.reduce((a, p) => a + A.postShown(p).n, 0);
  x += `<div class="okpis"><div class="okpi"><span>Followers</span><b>${num(cp.followers)}</b><small>${num(A.connCount())} personal connections</small></div><div class="okpi"><span>Company posts</span><b>${posts.length}</b><small>${cp.who ? `about every ${cp.every} days` : 'nobody posts for the company'}</small></div><div class="okpi"><span>Reactions</span><b>${num(likes)}</b><small>${posts.length ? `${Math.round(likes / posts.length)} a post` : 'none yet'}</small></div><div class="okpi"><span>Post strength</span><b>${pct(cp.power * 100)}</b><small>of a post you write yourself</small></div></div>`;
  x += `<section class="ocard"><h2>Who runs it</h2>${cp.who ? `<div style="display:flex;gap:10px;align-items:center">${av(cp.who.name)}<div><b>${esc(cp.who.name)}</b><br><small style="color:var(--os-mut)">${esc(A.titleOf(cp.who))}</small></div></div>` : '<p style="margin:0;font-size:13px">Nobody. Hire a marketing coordinator or specialist and the page runs itself.</p>'}</section>`;
  x += `<section class="ocard"><h2>Recent posts</h2>${posts.length ? `<div class="mkt-parts">${posts.slice(0, 10).map(p => `<div><span>${esc(p.t)}<br><small style="color:var(--os-mut)">${day(p.d)} · ${esc(p.by)}${p.fx ? ' · ' + esc(p.fx) : ''}</small></span><b>${A.postShown(p).n}</b></div>`).join('')}</div>` : '<p style="margin:0;font-size:13px;color:var(--os-mut)">None yet.</p>'}</section>`;
  return x;
}
function teamView(w) {
  const T = A.mktTeam(), pb = A.mktPropBoost();
  let x = `<div class="ohero"><div><h1>Team and proposals</h1><p>Each marketing role unlocks campaigns and adds something to every proposal. Hire them on the marketing team in Roster.</p></div><button class="obtn" data-os="mkhire">Open hiring</button></div>`;
  x += `<div class="mkt-role">${['coord', 'writer', 'designer', 'lead', 'cmo'].map(r => { const ppl = T.people[r]; return `<div class="mkt-r ${ppl.length ? 'on' : ''}"><header><b>${esc(A.MROLE_NAME[r])}</b>${ppl.length ? `<i class="otag good">${ppl.length}</i>` : '<i class="otag">None</i>'}</header><p>${esc(A.MROLE_DOES[r])}</p>${ppl.length ? `<div class="mkt-ppl">${ppl.map(e => `<span>${av(e.name)}${esc(e.name.split(' ')[0])}</span>`).join('')}</div>` : ''}</div>`; }).join('')}</div>`;
  x += `<section class="ocard" style="margin-top:14px"><h2>Support to proposals: +${pb.total.toFixed(1)} quality on every proposal</h2>${pb.parts.length ? `<div class="mkt-parts">${pb.parts.map(([l, n]) => `<div><span>${esc(l)}</span><b class="pos">+${n}</b></div>`).join('')}</div>` : '<p style="margin:0;font-size:13px;color:var(--os-mut)">Nothing yet. A designer, a content writer and a proposal marketing lead each add to proposal quality, up to +4.</p>'}
    <p style="margin:10px 0 0;font-size:12.5px;color:var(--os-mut)">Win themes count on best-value and technical evaluations, not on lowest price technically acceptable buys.</p></section>`;
  return x;
}
function mktParts(w) {
  injectCss('os-mkt-css', CSS);
  const S = G.S; if (!S) return { main: '' };
  if (w.tab && w.tab !== w._lt) { w.sub.tab = w.tab; w._lt = w.tab; }
  const tab = w.sub.tab || 'over', v = A.brandScore(), act = A.activeCamps().length;
  const side = `<p class="oside-h">Marketing</p>${TABS.map(([k, l, g]) => `<button class="oside-i ${tab === k ? 'on' : ''}" data-os="mktab" data-v="${k}" aria-current="${tab === k}">${ic(g)}<span>${l}</span>${k === 'camp' && act ? `<b class="ocnt">${act}</b>` : ''}</button>`).join('')}
    <div class="oside-meter"><small>Brand score</small><b style="font:700 20px var(--serif)">${v}</b><span class="obar"><i style="width:${v}%"></i></span><small>${esc(A.brandLabel(v))}</small></div>`;
  const main = `<div class="mkt">${(tab === 'over' ? overView : tab === 'camp' ? campView : tab === 'press' ? pressView : tab === 'page' ? pageView : teamView)(w)}</div>`;
  const tool = `<span style="font-size:12.5px;color:var(--os-mut);white-space:nowrap">${act} campaign${act === 1 ? '' : 's'} running · pipeline influenced ${short(A.mktMetrics().pipe)}</span><span class="osp"></span>${tab !== 'camp' ? '<button class="obtn pri" data-os="mktab" data-v="camp">New campaign</button>' : ''}`;
  return { side, tool, main, sub: act ? `${act} running` : '' };
}
function mktCmd(w, c, v) {
  switch (c) {
    case 'mktab': w.sub.tab = v; w.scrollTop = true; return true;
    case 'mkstart': { const [k, t] = v.split('|'); return run(A.startCampaign(k, +t)); }
    case 'mkstop': return run(A.stopCampaign(v));
    case 'mkrolo': UI.osOpen('web', { go: 'rolodeck.web/company' }); return true;
    case 'mkpaper': UI.osOpen('web', { go: 'beltwayledger.web' }); return true;
    case 'mkhire': UI.osOpenDesk('hire'); return true;
  }
  return false;
}
registerApp({ id: 'mkt', name: 'Marketing', what: 'Brand, campaigns, press and the company page', glyph: GLYPH, c: ['#d06a4b', '#9c3d2a'], w: 1100, h: 740, grp: 'Company', render: mktParts, cmd: mktCmd,
  badge: () => ({ n: 0, hot: false }) });
