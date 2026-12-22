// @ts-nocheck
// HR: the GovOS app for the employee lifecycle. Engagement and its drivers, the benefits package, perks and
// stipends, compensation against the market, onboarding and offboarding workflows, retention programs,
// analytics and policies. Rules and numbers live in src/sim/benefits.ts, comp.ts, lifecycle.ts and
// engagement.ts; this file draws them. Also supplies UI.hrCard for the People and Dashboard views.
import * as A from '../api';
import { UI } from './hooks';
import { registerApp } from './os';
import { esc, ic, day, usd, short, av, run, injectCss } from './os-kit-web';
const { G, FUNCTIONS, LEVELS } = A as any;

const GLYPH = 'M8.5 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2 20a6.5 6.5 0 0113 0M17 8v6M14 11h6';
const IC = {
  over: 'M4 13a8 8 0 1116 0M12 13l4-4M4 17h16', ben: 'M12 21s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 11c0 5.6-7 10-7 10z', perks: 'M4 9h16v11H4zM2 5h20v4H2zM12 5v15M12 5c-1-2-4-3-5-1s2 2 5 1c3 1 6 1 5-1s-4-1-5 1',
  comp: 'M4 20V10m6 10V4m6 16v-7m4 7H2', flow: 'M4 6h10M4 12h16M4 18h7M17 4l3 2-3 2M14 16l3 2-3 2', ret: 'M12 3l7 3v6c0 4.5-3 8-7 9-4-1-7-4.5-7-9V6zM9 12l2 2 4-4',
  ana: 'M3 3v18h18M7 15l4-4 3 3 5-6', pol: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7', lock: 'M7 11V8a5 5 0 0110 0v3M5 11h14v10H5z', check: 'M5 12.5l4.5 4.5L19 7.5', up: 'M12 19V5M6 11l6-6 6 6', people: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0',
};
const TABS = [['over', 'Overview', IC.over, 0], ['desk', 'People desk', IC.flow, 0], ['ben', 'Benefits', IC.ben, 0], ['perks', 'Perks and stipends', IC.perks, 0], ['comp', 'Compensation', IC.comp, 0], ['flow', 'Workflows', IC.flow, 0], ['ret', 'Retention', IC.ret, 2], ['ana', 'Analytics', IC.ana, 2], ['pol', 'Policies', IC.pol, 3]];
const pct1 = v => `${(v * 100).toFixed(1)}%`;
const sgn = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v * 10) / 10);
const cls = v => v >= 75 ? 'good' : v >= 62 ? 'ok' : v >= 50 ? 'mid' : 'bad';
const first = n => String(n).split(' ')[0];

const CSS = `.hr-pdl{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.hr-pdl label{display:flex;flex-direction:column;gap:3px;padding:10px 12px;border:1px solid var(--os-bd);border-radius:10px;cursor:pointer}.hr-pdl label.on{border-color:var(--os-acc);background:color-mix(in srgb,var(--os-acc) 10%,transparent)}.hr-pdl input{position:absolute;opacity:0;pointer-events:none}.hr-pdl small,.hr-pdi small{color:var(--os-mut);font-size:12px;display:block}
.hr-pdq{display:flex;flex-direction:column;gap:6px}.hr-pdi{display:flex;align-items:center;gap:10px;padding:9px 10px;border:1px solid var(--os-bd);border-radius:9px}.hr-pdk{font-size:11px;font-weight:700;padding:3px 7px;border-radius:6px;background:var(--os-bd);white-space:nowrap}.hr-pdk.k-promo{background:#2f6b4a;color:#fff}.hr-pdk.k-req{background:#355a8a;color:#fff}.hr-pdk.k-offer{background:#8a5a1e;color:#fff}

.hrx{max-width:1180px;margin:0 auto;--hv-pos:light-dark(#257de0,#338ced);--hv-neg:light-dark(#ec4647,#eb6263);--hv-mid:light-dark(#efefef,#383838)}
.hrx .ohero{margin-bottom:12px}
.hrx h2{font:700 16px var(--serif);margin:0 0 10px}
.hrx .sub{margin:0 0 10px;font-size:12.5px;color:var(--os-mut)}
.hr-bn{display:flex;gap:12px;align-items:flex-start;border:1px solid color-mix(in srgb,var(--os-acc) 35%,var(--os-bd));background:color-mix(in srgb,var(--os-acc) 7%,var(--card));border-radius:12px;padding:12px 14px;margin-bottom:14px;font-size:13px}
.hr-bn.warn{border-color:color-mix(in srgb,var(--amber) 40%,var(--os-bd));background:color-mix(in srgb,var(--amber) 8%,var(--card))}
.hr-bn>svg{width:20px;height:20px;flex:none;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;color:var(--os-acc)}
.hr-bn.warn>svg{color:var(--amber)}.hr-bn b{display:block;margin-bottom:2px}.hr-bn p{margin:0;color:var(--os-mut)}
.hr-ring{--v:0;--c:var(--teal);width:112px;height:112px;border-radius:50%;flex:none;display:grid;place-items:center;background:conic-gradient(var(--c) calc(var(--v)*1%),light-dark(#e3e8ef,#26344c) 0)}
.hr-ring>div{width:88px;height:88px;border-radius:50%;background:var(--card);display:flex;flex-direction:column;align-items:center;justify-content:center}
.hr-ring b{font:700 30px/1 var(--serif)}.hr-ring small{font-size:11.5px;color:var(--os-mut);margin-top:3px}
.hr-ring.good{--c:var(--green)}.hr-ring.ok{--c:var(--teal)}.hr-ring.mid{--c:var(--amber)}.hr-ring.bad{--c:var(--red)}
.hr-score{display:flex;gap:18px;align-items:center}.hr-score h2{margin:0}.hr-score p{margin:4px 0 0;color:var(--os-mut);font-size:13px}
.hr-div{display:flex;flex-direction:column;gap:7px;font-size:12.5px}
.hr-div>div{display:grid;grid-template-columns:132px minmax(0,1fr) 46px;gap:10px;align-items:center}
.hr-div .hr-dt{position:relative;height:14px;background:linear-gradient(90deg,transparent calc(50% - 1px),var(--os-bd) calc(50% - 1px),var(--os-bd) calc(50% + 1px),transparent calc(50% + 1px))}
.hr-div .hr-dt i{position:absolute;top:2px;height:10px;border-radius:4px}
.hr-div .hr-dt i.p{left:50%;background:var(--hv-pos);border-radius:0 4px 4px 0}.hr-div .hr-dt i.n{right:50%;background:var(--hv-neg);border-radius:4px 0 0 4px}
.hr-div b{text-align:right;font-variant-numeric:tabular-nums}
.hr-div span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hr-leg{display:flex;gap:14px;font-size:11.5px;color:var(--os-mut);margin-top:8px}.hr-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}
.hr-parts{display:flex;flex-direction:column;font-size:13px}.hr-parts>div{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid var(--os-bd)}.hr-parts>div:last-child{border:0}
.hr-parts .neg{color:var(--red);font-weight:700}.hr-parts .pos{color:var(--green);font-weight:700}
.hr-todo{display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none;font-size:13px}.hr-todo li{display:flex;gap:8px;align-items:center;padding:7px 10px;border:1px solid var(--os-bd);border-radius:9px}
.hr-todo li::before{content:'';width:7px;height:7px;border-radius:50%;background:var(--amber);flex:none}
.hr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.hr-it{border:1px solid var(--os-bd);border-radius:12px;background:var(--card);padding:12px 14px;display:flex;flex-direction:column;gap:6px;min-width:0}
.hr-it.on{border-color:color-mix(in srgb,var(--green) 45%,var(--os-bd))}
.hr-it header{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}.hr-it header b{font-size:14px}
.hr-it p{margin:0;font-size:12.5px;color:var(--os-mut);flex:1}
.hr-it footer{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;flex-wrap:wrap}.hr-it footer small{color:var(--os-mut)}
.hr-it .oseg{flex-wrap:wrap}.hr-it .oseg button{padding:4px 9px;font-size:12px}
.hr-it select,.hrx select{border:1px solid var(--os-bd);background:var(--os-wb);color:var(--ink);border-radius:8px;padding:5px 8px;font-size:12.5px;max-width:100%}
.hr-step{display:flex;align-items:center;gap:8px}.hr-step input{flex:1;accent-color:var(--os-acc)}
.hr-sum{position:sticky;top:0}
.hr-bench{display:flex;flex-direction:column;gap:2px}
.hr-brow{display:grid;grid-template-columns:minmax(150px,220px) minmax(0,1fr) 64px;gap:12px;align-items:center;padding:7px 0;border-bottom:1px solid var(--os-bd);font-size:12.5px}
.hr-brow:last-child{border:0}.hr-brow .t b{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hr-brow .t small{color:var(--os-mut)}
.hr-trk{position:relative;height:26px}
.hr-trk .band{position:absolute;top:8px;height:10px;border-radius:5px;background:color-mix(in srgb,var(--hv-pos) 16%,transparent)}
.hr-trk .mid{position:absolute;top:4px;width:2px;height:18px;background:var(--os-mut);border-radius:1px}
.hr-trk .dot{position:absolute;top:7px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:var(--hv-pos);box-shadow:0 0 0 2px var(--card);cursor:default}
.hr-trk .dot.lo{background:var(--hv-neg)}
.hr-trk .dot:hover{transform:scale(1.25)}
.hr-trk .dn{position:absolute;top:-6px;margin-left:8px;font-style:normal;font-size:10.5px;font-weight:700;color:var(--os-mut)}
.hr-axis{display:grid;grid-template-columns:minmax(150px,220px) minmax(0,1fr) 64px;gap:12px;font-size:11px;color:var(--os-mut)}.hr-axis div{display:flex;justify-content:space-between}
.hr-brow .cr{text-align:right;font-variant-numeric:tabular-nums;font-weight:650}.hr-brow .cr.lo{color:var(--red)}
.otbl td small{display:block;color:var(--os-mut);font-size:11.5px}
.hr-st{display:inline-flex;align-items:center;gap:5px;font-size:12px;white-space:nowrap}.hr-st i{width:8px;height:8px;border-radius:50%;background:var(--os-bd)}
.hr-st.ok i{background:var(--green)}.hr-st.wait i{background:var(--amber)}.hr-st.bad i{background:var(--red)}.hr-st.na{color:var(--os-mut)}
.hr-dec.bad{border-left-color:#e5484d}.hr-dec{border:1px solid var(--os-bd);border-left:4px solid var(--os-acc);border-radius:12px;padding:12px 14px;background:var(--card);margin-bottom:10px}
.hr-dec p{margin:4px 0 8px;font-size:13px}.hr-dec div{display:flex;gap:8px;flex-wrap:wrap}
.hr-form{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
.hr-lk{margin-left:auto;opacity:.55;display:inline-flex}.hr-lk svg{width:14px!important;height:14px!important}
.hr-lock{display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;padding:40px 20px;color:var(--os-mut)}
.hr-lock svg{width:34px;height:34px;stroke:currentColor;fill:none;stroke-width:1.6}
.hr-lock b{color:var(--ink);font-size:15px}.hr-lock p{max-width:520px;margin:0;font-size:13px}
.hr-tier{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:14px}
.hr-tier>div{border:1px solid var(--os-bd);border-radius:12px;padding:10px 12px;background:var(--card);font-size:12.5px}
.hr-tier>div.done{border-color:color-mix(in srgb,var(--green) 40%,var(--os-bd))}.hr-tier>div.cur{border-color:var(--os-acc);box-shadow:0 0 0 2px color-mix(in srgb,var(--os-acc) 25%,transparent)}
.hr-tier b{display:block;font-size:13.5px;margin-bottom:3px}.hr-tier p{margin:0;color:var(--os-mut)}
.hr-card{display:flex;gap:16px;align-items:center;flex-wrap:wrap}
.hr-card .hr-ring{width:74px;height:74px}.hr-card .hr-ring>div{width:58px;height:58px}.hr-card .hr-ring b{font-size:21px}.hr-card .hr-ring small{display:none}
.hr-card ul{margin:0;padding:0;list-style:none;display:flex;gap:6px 16px;flex-wrap:wrap;font-size:12.5px;flex:1;min-width:220px}
@container (max-width:780px){.hr-tier{grid-template-columns:repeat(2,minmax(0,1fr))}.hr-brow,.hr-axis{grid-template-columns:120px minmax(0,1fr) 52px}}
`;

function banner(kind, glyph, title, text, btns = '') { return `<div class="hr-bn ${kind}">${ic(glyph)}<div style="flex:1;min-width:0"><b>${esc(title)}</b><p>${text}</p>${btns ? `<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">${btns}</div>` : ''}</div></div>`; }
const seg = (cmd, cur, opts) => `<div class="oseg">${opts.map(([v, l]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" data-os="${cmd}" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>`;
function ring(v, label = 'of 100') { return `<div class="hr-ring ${cls(v)}" style="--v:${v}"><div><b>${v}</b><small>${label}</small></div></div>`; }
function divBars(rows) {
  const max = Math.max(2, ...rows.map(r => Math.abs(r.v)));
  return `<div class="hr-div" role="img" aria-label="Morale drivers">${rows.map(r => { const w = Math.min(50, Math.abs(r.v) / max * 50); return `<div data-tip="${esc(r.tip || `${r.l}: ${sgn(r.v)} morale on average`)}"><span>${esc(r.l)}</span><span class="hr-dt">${r.v ? `<i class="${r.v > 0 ? 'p' : 'n'}" style="width:${w}%"></i>` : ''}</span><b>${sgn(r.v)}</b></div>`; }).join('')}</div>
    <div class="hr-leg"><span><i style="background:var(--hv-pos)"></i>Lifts morale</span><span><i style="background:var(--hv-neg)"></i>Drags it down</span></div>`;
}
function locked(need) {
  const what = need >= 3 ? ['a Chief People Officer or VP of People', 'Policies'] : ['an HR team: three HR people, or two with an HR manager', 'Retention programs and analytics'];
  return `<div class="hr-lock">${ic(IC.lock)}<b>${what[1]} need ${what[0]}</b><p>Today: ${esc(A.TIER_NAME[A.hrTier()])}. Hire HR staff from People, Hiring (Corporate, HR) and put them on the HR team.</p><button class="obtn pri" data-os="hrpeople">${ic(IC.people)}Open hiring</button></div>`;
}
function effects(v, mode = 'hybrid') {
  const acc = Math.max(-0.2, Math.min(0.12, v * 0.012)), app = Math.max(0.55, Math.min(1.6, 1 + v * 0.025)) - 1, mor = Math.max(-8, Math.min(5, v * 0.45)), q = Math.max(-0.4, Math.min(0.3, v * 0.015));
  return [['Offer acceptance', `${sgn(acc * 100)} pts`, acc], ['Applicants per posting', `${sgn(app * 100)}%`, app], ['Morale target', sgn(mor), mor], ['Resignations', `${sgn(-q * 100)}%`, q]];
}

// ---------- overview ----------
function overView(w) {
  const S = G.S, E = A.engagement(), org = A.hrOrg(), fr = A.fringeRate(), pc = A.packageCost(), todo = A.lifeWork(), dec = [...A.life().dec, ...A.bgHolds()];
  let h = `<div class="ohero"><div><h1>People operations</h1><p>Engagement, what the package costs, and the paperwork that comes with every hire and every departure.</p></div></div>`;
  h += `<div class="okpis"><div class="okpi"><span>Engagement</span><b>${E.score}</b><small>${E.label}, ${E.low}% under 50</small></div><div class="okpi"><span>Fringe rate</span><b>${pct1(fr)}</b><small>of salary, on today's package</small></div>
    <div class="okpi"><span>Benefits and perks</span><b>${short(pc.total)}</b><small>a month</small></div><div class="okpi"><span>HR</span><b style="font-size:19px">${esc(A.TIER_NAME[org.tier])}</b><small>${org.n ? `${org.n} on the HR team` : A.vendorOn('peo') ? 'A PEO does the paperwork' : 'You do the paperwork'}</small></div></div>`;
  h += `<div class="hr-tier">${A.TIER_NAME.map((n, i) => `<div class="${i < org.tier ? 'done' : i === org.tier ? 'cur' : ''}"><b>${esc(n)}</b><p>${['Background checks, orientation and offboarding wait for you.', 'Paperwork runs itself: checks ordered the day an offer is accepted, access revoked the day someone leaves.', 'Retention programs and attrition analytics. HR makes the probation calls you leave open.', 'Policy management: remote work, PTO and a code of conduct.'][i]}</p></div>`).join('')}</div>`;
  if (todo.length || dec.length) h += banner('warn', IC.flow, `${todo.length + dec.length} HR task${todo.length + dec.length > 1 ? 's' : ''} waiting on you`, `${todo.slice(0, 3).map(t => esc(t.what)).join('. ')}${todo.length > 3 ? `, and ${todo.length - 3} more` : ''}${dec.length ? `${todo.length ? '. ' : ''}${dec.length} decision${dec.length > 1 ? 's' : ''}` : ''}.`,
    `${todo.length ? `<button class="obtn pri" data-os="hrchore">Do the paperwork now</button>` : ''}<button class="obtn" data-os="hrtab" data-v="flow">Open workflows</button>`);
  h += `<div class="ocols2"><section class="ocard"><div class="hr-score">${ring(E.score)}<div><h2>${esc(E.label)}</h2><p>Average morale across ${E.n} ${E.n === 1 ? 'person' : 'people'}${E.n < S.employees.length ? ' (a sample)' : ''}. Output rises and falls with morale, and below about 55 people start looking elsewhere: the lower it goes, the more of them leave.</p></div></div>
    <h2 style="margin-top:16px">What drives it</h2>${divBars(E.drivers.map(d => ({ l: d.d, v: d.v })))}</section>
    <section class="ocard"><h2>Biggest lines in the morale target</h2><p class="sub">Average across everyone. Hover the People app's morale numbers for one person's full list.</p><div class="hr-parts">${E.top.slice(0, 10).map(x => `<div><span>${esc(x.l)}${x.share < 0.95 ? ` <small style="color:var(--os-mut)">(${Math.round(x.share * 100)}% of staff)</small>` : ''}</span><b class="${x.v < 0 ? 'neg' : 'pos'}">${sgn(x.v)}</b></div>`).join('') || '<div><span>Nothing yet</span><b>0</b></div>'}</div></section></div>`;
  return h;
}

// ---------- people desk: staffing moves waiting for a yes or no ----------
const PD_KIND = { promo: 'Promotion', req: 'Requisition', move: 'Bench move', offer: 'Offer' };
function deskView(w) {
  const P = A.pd(), q = P.q.slice().sort((a, b) => a.d - b.d);
  let h = `<div class="ohero"><div><h1>People desk</h1><p>Moves your HR and recruiting people want to make. Each one waits here until you approve it or turn it down.</p></div></div>`;
  h += `<section class="ocard"><h2>What waits for you</h2><div class="hr-pdl">${A.PD_LEVELS.map(l => `<label class="${P.lvl === l.id ? 'on' : ''}" data-os="hrpdl" data-v="${l.id}"><input type="radio" name="pdl" ${P.lvl === l.id ? 'checked' : ''}><b>${esc(l.name)}</b><small>${esc(l.what)}</small></label>`).join('')}</div></section>`;
  if (!q.length) { h += `<section class="ocard"><p class="sub" style="margin:0">Nothing is waiting. ${P.lvl === 'team' ? 'Your team is deciding on its own.' : 'New proposals show up here, usually on Mondays and at the start of the month.'}${P.done ? ` You have approved ${P.done} so far.` : ''}</p></section>`; return h; }
  h += `<section class="ocard"><div style="display:flex;align-items:center;gap:10px;margin-bottom:8px"><h2 style="margin:0;flex:1">${q.length} waiting</h2><button class="obtn pri" data-os="hrpdall">Approve all ${q.length}</button></div>
    <div class="hr-pdq">${q.map(i => `<div class="hr-pdi"><span class="hr-pdk k-${i.k}">${PD_KIND[i.k]}</span><div style="flex:1;min-width:0"><b>${esc(i.text)}</b><small>${esc(i.why)} Proposed by ${esc(i.by)}, ${day(i.d)}.</small></div><button class="obtn pri" data-os="hrpdok" data-v="${i.id}">Approve</button><button class="obtn" data-os="hrpdno" data-v="${i.id}">Turn down</button></div>`).join('')}</div></section>`;
  return h;
}

// ---------- benefits ----------
function benView(w) {
  const B = A.ben(), p = B.plan, pc = A.packageCost(), v = A.planValue(), fr = A.fringeRate();
  const card = (title, text, ctl, foot = '') => `<div class="hr-it"><header><b>${esc(title)}</b></header><p>${text}</p>${ctl}${foot ? `<footer><small>${foot}</small></footer>` : ''}</div>`;
  const sel = (k, opts) => `<select data-os-change="hrplan" data-k="${k}" aria-label="${esc(k)}">${opts.map(([val, l]) => `<option value="${val}" ${String(p[k]) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const step = (k, min, max, unit, stepv = 1) => `<div class="hr-step"><button class="obtn" data-os="hrstep" data-v="${k}|-${stepv}" ${p[k] <= min ? 'disabled' : ''} aria-label="Less">−</button><b style="min-width:84px;text-align:center">${esc(A.fmt(k, p[k]))}</b><button class="obtn" data-os="hrstep" data-v="${k}|${stepv}" ${p[k] >= max ? 'disabled' : ''} aria-label="More">+</button><small style="color:var(--os-mut)">${unit}</small></div>`;
  let h = `<div class="ohero"><div><h1>Benefits</h1><p>Every choice here is a monthly cost in the fringe pool (Finance, Indirect rates) and a pull on recruiting, morale and attrition. Cutting benefits stings right away.</p></div><button class="obtn" data-os="hrreset">Standard package</button></div>`;
  h += `<div class="ocols2" style="grid-template-columns:minmax(0,1.7fr) minmax(260px,1fr)"><div><div class="hr-grid">`;
  h += card('Health plan', esc(A.HEALTH[p.health].text), `${seg('hrhealth', p.health, A.HEALTH_TIERS.map(t => [t, { none: 'None', bronze: 'Bronze', silver: 'Silver', gold: 'Gold', plat: 'Platinum' }[t]]))}`, p.health === 'none' ? 'No premium' : `${usd(A.HEALTH[p.health].prem)} premium a month, ${usd(A.HEALTH[p.health].ded)} deductible`);
  h += card('Employer share of premiums', 'What you pay of each premium. Employees pay the rest from their paychecks.', step('hc', 50, 100, 'of premium', 5), p.health === 'none' ? 'No plan to pay for' : `${usd(A.HEALTH[p.health].prem * p.hc / 100)} a person a month`);
  h += card('Dental', 'Cleanings and fillings, or that plus braces.', sel('dental', A.DENTAL.map((d, i) => [i, `${d.name}${d.cost ? `, ${usd(d.cost)}/mo` : ''}`])));
  h += card('Vision', 'Eye exams and an allowance for glasses.', sel('vision', A.VISION.map((d, i) => [i, `${d.name}${d.cost ? `, ${usd(d.cost)}/mo` : ''}`])));
  h += card('Life insurance', 'Group term life, as a multiple of salary.', sel('life', A.LIFE.map((d, i) => [i, `${d.name}${d.pct ? `, ${(d.pct * 100).toFixed(1)}% of pay` : ''}`])));
  h += card('Disability', 'Replaces most of someone\'s pay if they cannot work.', sel('dis', A.DIS.map((d, i) => [i, `${d.name}${d.pct ? `, ${(d.pct * 100).toFixed(1)}% of pay` : ''}`])));
  h += card('401(k) match', `You match what people put in, up to this share of salary. About ${Math.round(A.K401_TAKE * 100)}% of staff put in enough to get all of it.`, step('k401', 0, 8, 'of salary'));
  h += card('Vesting schedule', esc(A.VEST[p.vest].text), seg('hrvest', p.vest, Object.entries(A.VEST).map(([k, x]) => [k, x.name])));
  h += card('Paid time off', B.unl ? 'Unlimited PTO is the policy (Policies). People take about 13 days.' : 'Vacation and sick days a year. Leave is paid from the fringe pool, so every day costs about 0.4% of salary.', B.unl ? '<small>Set by policy</small>' : step('pto', 10, 30, 'a year'));
  h += card('Paid holidays', 'Federal holidays the office closes for.', step('hol', 8, 13, 'a year'));
  h += card('Parental leave', `Paid weeks for a new parent. About ${Math.round(A.PAR_BIRTHS * 100)}% of staff use it in a year.`, step('par', 0, 16, 'paid', 2));
  h += `</div></div>`;
  const rows = [['Payroll taxes and insurance', pc.taxes], ['Paid leave', pc.leave], ['Health', pc.health], ['Dental and vision', pc.dental + pc.vision], ['Retirement match', pc.retire], ['Life and disability', pc.lifedis], ['Parental leave', pc.parental], ['Perks and stipends', pc.perks]];
  h += `<section class="ocard hr-sum"><h2>What it costs</h2><div class="hr-parts">${rows.map(([l, x]) => `<div><span>${l}</span><b>${usd(x)}</b></div>`).join('')}<div><span><b>Total a month</b></span><b>${usd(pc.total)}</b></div></div>
    <p class="sub" style="margin-top:10px">Fringe rate on today's payroll: <b style="color:var(--ink)">${pct1(fr)}</b> of salary. The standard package runs about 31%. Finance books it daily as fringe benefits.</p>
    <h2 style="margin-top:14px">Against the market</h2><p class="sub">The package scores <b style="color:var(--ink)">${sgn(v)}</b> points (0 is typical for a contractor your size).</p>
    <div class="hr-parts">${effects(v).map(([l, t, x]) => `<div><span>${l}</span><b class="${(l === 'Resignations' ? x > 0 : x > 0) ? 'pos' : x < 0 ? 'neg' : ''}">${t}</b></div>`).join('')}</div>
    ${(B.hist || []).length ? `<h2 style="margin-top:14px">Recent changes</h2><div class="hr-parts">${B.hist.slice(0, 4).map(x => `<div><span style="font-size:12px">${esc(x.what)}</span><small style="color:var(--os-mut);white-space:nowrap">${day(x.d)}</small></div>`).join('')}</div>` : ''}</section></div>`;
  return h;
}

// ---------- perks ----------
function perksView(w) {
  const S = G.S, B = A.ben(), emp = S.employees.filter(e => !e.pre);
  const elig = d => d.id === 'util' || d.id === 'home' ? emp.filter(e => e.mode !== 'onsite').length : d.id === 'commute' ? emp.filter(e => e.mode !== 'remote').length : emp.length;
  const costOf = d => d.id === 'reloc' ? null : d.id === 'util' || d.id === 'home' ? emp.reduce((a, e) => a + (e.mode === 'remote' ? 1 : e.mode === 'hybrid' ? 0.6 : 0), 0) * d.mo : d.id === 'commute' ? emp.reduce((a, e) => a + (e.mode === 'onsite' ? 1 : e.mode === 'hybrid' ? 0.6 : 0), 0) * d.mo : emp.length * d.mo;
  let h = `<div class="ohero"><div><h1>Perks and stipends</h1><p>Each perk is a monthly fringe cost and a little more pull with the people it fits. Work mode decides who gets the home and commuting ones.</p></div></div>`;
  h += `<div class="hr-grid">${A.PERKS_HR.map(d => { const on = !!B.perks[d.id], c = costOf(d), ex = { mode: 'remote', fn: 'swe', level: 'mid' }; return `<div class="hr-it ${on ? 'on' : ''}"><header><b>${esc(d.name)}</b>${on ? '<i class="otag good">Offered</i>' : ''}</header><p>${esc(d.what)}</p>
    <footer><small>${d.id === 'reloc' ? `${usd(A.RELOC_COST)} per relocated hire, about ${Math.round(A.RELOC_SHARE * 100)}% of senior and cleared hires` : `${usd(d.mo)} a person a month, for ${esc(d.who)}. ${elig(d)} eligible today, ${usd(c)} a month`}</small><button class="obtn ${on ? '' : 'pri'}" data-os="hrperk" data-v="${d.id}|${on ? 0 : 1}">${on ? 'Drop it' : 'Offer it'}</button></footer></div>`; }).join('')}</div>`;
  return h;
}

// ---------- compensation ----------
function groups() {
  const S = G.S, m = new Map();
  for (const e of S.employees) { if (e.cof) continue; const k = A.titleKey(e); let g = m.get(k); if (!g) m.set(k, g = { title: k, fn: e.fn, level: e.level, ppl: [] }); g.ppl.push(e); }
  return [...m.values()].sort((a, b) => b.ppl.length - a.ppl.length || a.title.localeCompare(b.title));
}
/** One dot per distinct salary; a count when several people share it. */
function dots(ppl, X) {
  const m = new Map(); for (const e of ppl) { const k = Math.round(e.salary / 1000); let a = m.get(k); if (!a) m.set(k, a = []); a.push(e); }
  return [...m.values()].slice(0, 40).map(a => { const e = a[0], c = a.reduce((s, x) => s + A.compa(x), 0) / a.length, lo = a.some(x => A.compa(x) < 0.88);
    const tip = a.length === 1 ? `${e.name}: ${A.money(e.salary)}, ${Math.round(c * 100)}% of market${e.clearance !== 'None' ? ' (' + e.clearance + ')' : ''}` : `${a.length} people at ${A.money(e.salary)}: ${a.slice(0, 3).map(x => x.name).join(', ')}${a.length > 3 ? ' and others' : ''}. ${Math.round(c * 100)}% of market on average.`;
    return `<i class="dot ${lo ? 'lo' : ''}" style="left:${X(e.salary)}%" data-tip="${esc(tip)}"></i>${a.length > 1 ? `<em class="dn" style="left:${X(e.salary)}%">${a.length}</em>` : ''}`; }).join('');
}
function reviewCard(w) {
  const rv = A.review(), S = G.S; if (!rv) return '';
  if (rv.done) return S.day - rv.done < 45 ? `<section class="ocard"><h2>${rv.year} reviews</h2><p class="sub">Approved ${day(rv.done)}. Next cycle opens Dec 1.</p></section>` : '';
  const sm = A.reviewSummary(), byE = new Map(S.employees.map(e => [e.id, e]));
  const rows = rv.rows.filter(r => byE.has(r.eid)).sort((a, b) => b.r - a.r || b.pct - a.pct), lim = w.sub.revAll ? rows.length : 24;
  const dist = [5, 4, 3, 2, 1].map(r => `<span class="otag ${r >= 4 ? 'good' : r <= 2 ? 'bad' : ''}">${A.RATING[r]}: ${sm.dist[r]}</span>`).join(' ');
  const sel = (r) => `<select data-os-change="hrrate" data-k="${r.eid}" aria-label="Rating">${[5, 4, 3, 2, 1].map(n => `<option value="${n}" ${n === r.r ? 'selected' : ''}>${n} · ${A.RATING[n]}</option>`).join('')}</select>`;
  return `<section class="ocard" style="border:1px solid var(--gold,#c9a23a)"><h2>${rv.year} annual reviews</h2>
    <p class="sub">Ratings come from how each person did this year: morale, their contract's CPARS, growth on the job and recognition. Change any rating, set the merit budget, then approve. Ones go on a performance plan. If you don't approve by Jan 31, the reviews go out as proposed.</p>
    <p style="margin:8px 0">${dist}</p>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0"><b>Merit budget</b>${[0, 2, 3, 4, 5].map(b => `<button class="obtn ${rv.budget === b ? 'pri' : ''}" data-os="hrmerit" data-v="${b}">${b}%</button>`).join('')}<span class="sub">Raises cost ${usd(sm.cost)} a year</span><span style="flex:1"></span><button class="obtn pri" data-os="hrrevok">Approve ${sm.n} reviews</button></div>
    <table class="otbl"><tbody>${rows.slice(0, lim).map(r => { const e = byE.get(r.eid); return `<tr><td><b>${esc(e.name)}</b><small style="display:block">${esc(A.titleOf(e))}${e.pip ? ' · on a performance plan' : ''}</small></td><td>${sel(r)}</td><td class="num">${r.pct ? '+' + (r.pct * 100).toFixed(1) + '%' : 'No raise'}</td><td class="num">${usd(Math.round(e.salary * (1 + r.pct)))}</td></tr>`; }).join('')}</tbody></table>
    ${rows.length > lim ? `<button class="obtn" data-os="hrrevall">Show all ${rows.length}</button>` : ''}</section>`;
}
function compView(w) {
  const S = G.S, gs = groups(), C = A.comp(), L = A.hoursLen(), ot = A.otHours(), dept = w.sub.dept || 'all';
  const shown = gs.filter(g => dept === 'all' || (A.DEPARTMENTS.find(d => d.id === dept)?.fns || []).includes(g.fn));
  let h = `<div class="ohero"><div><h1>Compensation</h1><p>Pay against the market for each title, and how each position is paid. Under about 88% of market, morale drops and recruiters start calling your people; over market costs margin.</p></div>
    <select data-os-change="hrdept" aria-label="Department"><option value="all">All departments</option>${A.DEPARTMENTS.map(d => `<option value="${d.id}" ${dept === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></div>`;
  const ppl = S.employees.filter(e => !e.cof), under = ppl.filter(e => A.compa(e) < 0.88).length, avgC = ppl.length ? ppl.reduce((a, e) => a + A.compa(e), 0) / ppl.length : 1, adj = A.adjustPlan(0.95);
  h += reviewCard(w);
  h += `<div class="okpis"><div class="okpi"><span>Average pay vs market</span><b>${Math.round(avgC * 100)}%</b><small>of the market midpoint</small></div><div class="okpi"><span>Under 88% of market</span><b>${under}</b><small>morale and flight risk</small></div>
    <div class="okpi"><span>Office day</span><b>${L} h</b><small>${ot ? `${ot} overtime hours a week for non-exempt staff` : 'No overtime'}</small></div><div class="okpi"><span>Bring everyone to 95%</span><b>${short(adj.cost)}</b><small>a year, ${adj.list.length} ${adj.list.length === 1 ? 'person' : 'people'}</small></div></div>`;
  // benchmark chart
  const rows = shown.slice(0, 16), bands = rows.map(g => A.marketBand(g.fn, g.level, 'None'));
  const all = rows.flatMap((g, i) => [bands[i].lo, bands[i].hi, ...g.ppl.map(e => e.salary)]), lo = Math.floor(Math.min(...all, 60000) / 10000) * 10000, hi = Math.ceil(Math.max(...all, 120000) / 10000) * 10000, X = v => (v - lo) / (hi - lo) * 100;
  h += `<section class="ocard"><h2>Market benchmark</h2><p class="sub">Shaded: the market range for the title (no clearance). Line: the midpoint. Dots: your people, red when under 88% of their own market (cleared staff are compared with the cleared market).</p>`;
  if (!rows.length) h += `<p class="sub">Nobody to compare yet.</p>`;
  else h += `<div class="hr-axis"><span></span><div><span>${short(lo)}</span><span>${short((lo + hi) / 2)}</span><span>${short(hi)}</span></div><span style="text-align:right">vs market</span></div><div class="hr-bench">${rows.map((g, i) => {
    const b = bands[i], cr = g.ppl.reduce((a, e) => a + A.compa(e), 0) / g.ppl.length;
    return `<div class="hr-brow"><div class="t"><b>${esc(g.title)}</b><small>${g.ppl.length} ${g.ppl.length === 1 ? 'person' : 'people'} · market ${short(b.mid)}</small></div><div class="hr-trk"><i class="band" style="left:${X(b.lo)}%;width:${X(b.hi) - X(b.lo)}%"></i><i class="mid" style="left:${X(b.mid)}%"></i>${dots(g.ppl, X)}</div><span class="cr ${cr < 0.88 ? 'lo' : ''}">${Math.round(cr * 100)}%</span></div>`; }).join('')}</div>${shown.length > rows.length ? `<p class="sub" style="margin-top:8px">${shown.length - rows.length} smaller titles not shown. Pick a department to narrow it.</p>` : ''}`;
  h += `</section>`;
  // pay types
  h += `<section class="ocard"><h2>How each position is paid</h2><p class="sub">Non-exempt staff earn time and a half past 8 hours a day; hourly staff are paid for the hours the office runs. Front desk, help desk, office support and interns cannot be exempt: calling them exempt on long days invites a wage claim.</p>
    <table class="otbl"><thead><tr><th>Position</th><th class="num">People</th><th>Pay type</th><th>Usually</th><th class="num">Overtime a month</th></tr></thead><tbody>${shown.slice(0, 30).map(g => {
      const t = A.payType(g.ppl[0]), sug = A.suggestType(g.ppl[0]), must = A.mustBeNonExempt(g.ppl[0]), v = t.h ? 'h' : t.x ? 'sx' : 'sn';
      const otc = t.x && !t.h ? 0 : g.ppl.reduce((a, e) => a + e.salary / 2080 * 1.5 * ot * 4.33, 0);
      return `<tr><td><b>${esc(g.title)}</b>${must && t.x ? '<small style="color:var(--red)">Misclassified: should be non-exempt</small>' : ''}</td><td class="num">${g.ppl.length}</td><td><select data-os-change="hrtype" data-k="${esc(g.title)}" aria-label="Pay type for ${esc(g.title)}"><option value="sx" ${v === 'sx' ? 'selected' : ''}>Salaried, exempt</option><option value="sn" ${v === 'sn' ? 'selected' : ''}>Salaried, non-exempt</option><option value="h" ${v === 'h' ? 'selected' : ''}>Hourly</option></select></td><td>${sug.h ? 'Hourly' : 'Salaried, exempt'}</td><td class="num">${otc ? usd(otc) : '–'}</td></tr>`; }).join('')}</tbody></table></section>`;
  // raises
  const low = ppl.filter(e => !e.pre).sort((a, b) => A.compa(a) - A.compa(b)).slice(0, 12);
  h += `<section class="ocard"><h2>Raises</h2><p class="sub">Lowest paid against the market first. A raise lifts morale right away and lowers flight risk for good.</p>
    <p style="margin:0 0 10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="obtn pri" data-os="hradjust" ${adj.list.length ? '' : 'disabled'}>Market adjustment: everyone to 95% (${short(adj.cost)} a year)</button></p>
    <table class="otbl"><thead><tr><th>Person</th><th class="num">Pay</th><th class="num">Market</th><th class="num">vs market</th><th></th></tr></thead><tbody>${low.map(e => { const m = A.marketMid(e.fn, e.level, e.clearance), c = A.compa(e); return `<tr><td><b>${esc(e.name)}</b><small>${esc(A.titleOf(e))}</small></td><td class="num">${usd(e.salary)}</td><td class="num">${usd(m)}</td><td class="num" style="${c < 0.88 ? 'color:var(--red);font-weight:700' : ''}">${Math.round(c * 100)}%</td><td style="text-align:right;white-space:nowrap"><button class="obtn" data-os="hrraise" data-v="${e.id}|0.03">+3%</button> <button class="obtn" data-os="hrraise" data-v="${e.id}|0.05">+5%</button> <button class="obtn" data-os="hrraise" data-v="${e.id}|0" ${c >= 1 ? 'disabled' : ''}>To market</button></td></tr>`; }).join('')}</tbody></table>
    ${(C.raises || []).length ? `<p class="sub" style="margin-top:10px">Recent: ${C.raises.slice(0, 4).map(r => `${esc(r.name)} ${short(r.from)} to ${short(r.to)} (${day(r.d)})`).join(', ')}.</p>` : ''}${(C.claims || []).length ? `<p class="sub" style="color:var(--red)">Wage claims: ${C.claims.slice(0, 3).map(c => `${esc(c.title)}, ${usd(c.amt)} (${day(c.d)})`).join('; ')}.</p>` : ''}</section>`;
  return h;
}

// ---------- workflows ----------
const st = (k, t) => `<span class="hr-st ${k}"><i></i>${esc(t)}</span>`;
function stepCell(s, okT, waitT) { return s.done != null ? (s.done > G.S.day ? st('wait', `${waitT} ${day(s.done)}`) : st('ok', okT)) : s.miss != null ? (s.miss < 0 ? st('na', 'Not needed') : st('bad', 'Skipped')) : st('wait', 'Waiting'); }
function flowView(w) {
  const S = G.S, L = A.life(), r = A.runner(), on = A.pendingStarts(), off = A.openOff(), prob = A.inProbation(), dec = L.dec, todo = A.lifeWork();
  const who = r === 'hr' ? `${A.hrOrg().lead?.name || 'HR'} runs the paperwork.` : r === 'peo' ? 'Your PEO runs most of the paperwork. Access revocation is still on IT or you.' : 'Nobody runs this but you. Each step waits until you do the paperwork.';
  let h = `<div class="ohero"><div><h1>Workflows</h1><p>Offer, background check, clearance verification, laptop and accounts, orientation, probation. Then, at the end: exit interview, equipment and access. ${esc(who)}</p></div></div>`;
  const s = L.stats;
  h += `<div class="okpis"><div class="okpi"><span>Waiting to start</span><b>${on.length}</b><small>${s.days && s.delays ? `starts ran ${Math.round(s.days / s.delays)} days late on average` : 'hired, checks running'}</small></div><div class="okpi"><span>In probation</span><b>${prob.length}</b><small>${s.passed} passed, ${s.cut} let go</small></div>
    <div class="okpi"><span>Offboarding open</span><b>${off.length}</b><small>${s.late} late revocation${s.late === 1 ? '' : 's'} so far</small></div><div class="okpi"><span>Security incidents</span><b>${s.incidents}</b><small>from accounts left open</small></div></div>`;
  for (const c of A.bgHolds()) { const e = S.employees.find(x => x.id === c.eid); if (!e) continue; const F = A.BG_FIND[c.bg.f]; h += `<div class="hr-dec bad"><b>${esc(c.name)}: ${esc(F.name.toLowerCase())}</b><p>${esc(A.titleOf(e))}, skill ${e.skill}. ${esc(F.text)} They cannot start until someone decides. ${A.hrTier() >= 2 ? 'Your HR team will decide in two days if you do not.' : `If nobody decides by ${day(c.bg.done + 7)}, they start anyway.`}</p><div><button class="obtn pri" data-os="hrbg" data-v="${c.id}|hire">${c.bg.f === 'clear' ? 'Start them uncleared' : 'Hire them anyway'}</button><button class="obtn" data-os="hrbg" data-v="${c.id}|rescind">Rescind the offer</button></div></div>`; }
  for (const d of dec) { const e = S.employees.find(x => x.id === d.eid); if (!e) continue; h += `<div class="hr-dec"><b>${esc(d.name)}: 90 days are up</b><p>${esc(A.titleOf(e))}, skill ${e.skill}, morale ${Math.round(e.morale)}. ${A.hrTier() >= 2 ? `HR recommends: ${d.rec}. ${esc(d.why)}` : esc(d.why)} If nobody decides by ${day(d.until)}, they pass.</p><div><button class="obtn ${d.rec === 'pass' ? 'pri' : ''}" data-os="hrprob" data-v="${d.id}|pass">Pass probation</button><button class="obtn ${d.rec === 'extend' ? 'pri' : ''}" data-os="hrprob" data-v="${d.id}|extend">Extend 30 days</button><button class="obtn ${d.rec === 'let go' ? 'pri' : ''}" data-os="hrprob" data-v="${d.id}|let go">Let them go (no severance)</button></div></div>`; }
  h += `<section class="ocard"><h2>Onboarding</h2>${on.length || prob.length ? `<table class="otbl"><thead><tr><th>New hire</th><th>Background check</th><th>Clearance</th><th>Laptop and accounts</th><th>Start</th><th>Orientation</th></tr></thead><tbody>${[...on, ...prob.slice(-8)].map(c => { const e = S.employees.find(x => x.id === c.eid); if (!e) return ''; const eta = A.startEta(c), kit = !A.itSetupOpen(e.id);
    return `<tr><td><b>${esc(c.name)}</b><small>${esc(A.titleOf(e))} · offer accepted ${day(c.d0)}</small></td><td>${c.bg.o == null ? st('wait', 'Not ordered') : c.bg.f && c.bg.f !== 'minor' && S.day >= c.bg.done ? st(c.bg.hold ? 'ok' : 'bad', c.bg.hold ? 'Cleared by decision' : A.BG_FIND[c.bg.f].name) : stepCell(c.bg, 'Clear', 'Due')}</td><td>${c.clr ? (c.clr.o == null ? st('wait', 'Not started') : stepCell(c.clr, `${e.clearance} verified`, 'Due')) : st('na', 'Not needed')}</td><td>${kit ? st('ok', 'Ready') : st('wait', 'IT ticket open')}</td><td>${c.start != null ? st('ok', day(c.start)) : eta ? st('wait', day(Math.max(eta, S.day))) : st('wait', 'Unknown')}</td><td>${c.start == null ? st('na', 'After start') : c.ori.done != null ? st('ok', 'Done') : c.ori.miss != null ? st('bad', 'Missed') : st('wait', 'Due')}</td></tr>`; }).join('')}</tbody></table>` : '<p class="sub">Nobody in onboarding. Accepted offers show up here.</p>'}</section>`;
  h += `<section class="ocard"><h2>Offboarding</h2>${off.length ? `<table class="otbl"><thead><tr><th>Leaving</th><th>Exit interview</th><th>Equipment</th><th>Access</th></tr></thead><tbody>${off.map(c => { const open = A.itAccessOpen(c.name), late = open && S.day - c.d0 >= 3;
    return `<tr><td><b>${esc(c.name)}</b><small>${esc(c.title)} · ${esc(c.why || ({ resign: 'Resigned', fire: 'Let go', prob: 'Probation', rescind: 'Offer withdrawn' })[c.kind])} · ${day(c.d0)}${c.priv ? ' · privileged access' : ''}</small></td><td>${stepCell(c.ei, 'Done', 'Due')}</td><td>${stepCell(c.eq, 'Returned', 'Due')}</td><td>${c.acc.done != null || !open ? st('ok', 'Revoked') : st(late ? 'bad' : 'wait', late ? `Still active, ${S.day - c.d0} days` : 'Still active')}</td></tr>`; }).join('')}</tbody></table>` : '<p class="sub">No open departures.</p>'}</section>`;
  // transfers and promotions
  const live = S.employees.filter(e => !e.pre && !e.cof), dests = [...Object.entries(A.WORKSTREAMS).map(([k, v]) => [k, v.name]), ...S.contracts.filter(c => !c.terminated).map(c => ['c:' + c.id, 'Contract: ' + c.title])];
  const trs = L.cases.filter(c => c.k === 'tr' && c.done == null);
  const elig = live.filter(e => !A.promoBlock(e)).sort((a, b) => ((b.passed || 0) - (a.passed || 0)) || ((b.ready != null ? 1 : 0) - (a.ready != null ? 1 : 0)) || ((a.ready ?? 1e9) - (b.ready ?? 1e9)) || b.skill - a.skill).slice(0, 10);
  const waitTag = e => e.passed ? `<i class="otag bad">Feels passed over · ${Math.round((S.day - e.ready) / 30)} mo</i>` : e.ready != null ? `<i class="otag good">Outgrown the role</i>` : '';
  h += `<div class="ocols2"><section class="ocard"><h2>Transfers</h2><p class="sub">Move someone to another team or contract. They keep their old work through a short handoff, so the old seat is not dropped mid-week.</p>
    <div class="hr-form"><select data-os-change="hrtrp" aria-label="Person"><option value="">Who</option>${live.slice(0, 300).map(e => `<option value="${e.id}" ${w.sub.trp === e.id ? 'selected' : ''}>${esc(e.name)}, ${esc(A.titleOf(e))}</option>`).join('')}</select><select data-os-change="hrtrd" aria-label="Where to"><option value="">To</option>${dests.map(([k, n]) => `<option value="${k}" ${w.sub.trd === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select><button class="obtn pri" data-os="hrtransfer" ${w.sub.trp && w.sub.trd ? '' : 'disabled'}>Start transfer</button></div>
    ${trs.length ? `<div class="hr-parts">${trs.map(c => `<div><span>${esc(c.name)} to ${esc(A.placeName(c.to))}</span><small style="color:var(--os-mut)">${c.due ? `moves ${day(c.due)}` : 'paperwork waiting'}</small></div>`).join('')}</div>` : ''}</section>
    <section class="ocard"><h2>Ready for promotion</h2><p class="sub">Ten months in, no promotion this year, and the skill for the next level. A promotion is a new title, at least 95% of the new market pay, and a big morale lift. People whose skill has outgrown their level come first: leave them waiting four months and they feel passed over.</p>
    ${(() => { const rd = live.filter(e => e.ready != null && !A.promoBlock(e)); return rd.length >= 2 ? `<div class="hr-form"><button class="obtn pri" data-os="hrpromoteall">Promote all ${rd.length} who outgrew their role</button><small style="color:var(--os-mut)">Each gets the next title and at least 95% of its market pay.</small></div>` : ''; })()}
    ${elig.length ? `<div class="hr-parts">${elig.map(e => `<div><span><b>${esc(e.name)}</b> <small style="color:var(--os-mut)">${esc(A.titleOf(e))}, skill ${e.skill}</small> ${waitTag(e)}</span><button class="obtn" data-os="hrpromote" data-v="${e.id}">Promote</button></div>`).join('')}</div>` : '<p class="sub">Nobody yet.</p>'}</section></div>`;
  return h;
}

// ---------- retention ----------
function retView(w) {
  if (A.hrTier() < 2) return locked(2);
  const S = G.S, P = A.life().prog, n = S.employees.length;
  let h = `<div class="ohero"><div><h1>Retention</h1><p>Programs your HR team runs to keep people. Each one shows up as a line in everyone's morale target, or on resignations.</p></div></div>`;
  h += `<div class="hr-grid"><div class="hr-it ${P.stay ? 'on' : ''}"><header><b>Stay interviews</b>${P.stay ? '<i class="otag good">Running</i>' : ''}</header><p>Every quarter HR sits down with the people most likely to leave and asks what would keep them. They get a small lift, and for 90 days are 30% less likely to resign.</p><footer><small>HR team time, no cash. ${P.stayLast ? `Last round ${day(P.stayLast)}.` : ''}</small><button class="obtn ${P.stay ? '' : 'pri'}" data-os="hrstay" data-v="${P.stay ? 0 : 1}">${P.stay ? 'Stop' : 'Start'}</button></footer></div>
    <div class="hr-it ${P.rec ? 'on' : ''}"><header><b>Recognition budget</b></header><p>Spot awards managers hand out for good work. Morale +1, +2 or +3 for everyone.</p>${seg('hrrec', P.rec || 0, A.REC_LEVELS.map(v => [v, v ? usd(v) : 'None']))}<footer><small>A person a month: ${usd((P.rec || 0) * n)} a month today</small></footer></div>
    <div class="hr-it ${P.career ? 'on' : ''}"><header><b>Career paths and mentoring</b>${P.career ? '<i class="otag good">Running</i>' : ''}</header><p>Every role gets a next step, a mentor and a skills plan. Morale +2 and 10% fewer resignations.</p><footer><small>${P.careerSince ? '' : `${usd(A.CAREER_SETUP)} to build, then `}${usd(A.CAREER_PER)} a person a month</small><button class="obtn ${P.career ? '' : 'pri'}" data-os="hrcareer" data-v="${P.career ? 0 : 1}">${P.career ? 'Pause' : 'Start'}</button></footer></div></div>`;
  const risk = S.employees.filter(e => !e.pre && !e.cof).map(e => ({ e, r: A.flightRisk(e) })).filter(x => x.r >= 0.25).sort((a, b) => b.r - a.r).slice(0, 12);
  h += `<section class="ocard" style="margin-top:14px"><h2>Flight risk</h2><p class="sub">From morale, pay against the market and skill. ${P.stay ? 'Flagged people had a stay interview in the last 90 days.' : ''}</p>${risk.length ? `<table class="otbl"><thead><tr><th>Person</th><th class="num">Morale</th><th class="num">vs market</th><th class="num">Risk</th><th></th></tr></thead><tbody>${risk.map(({ e, r }) => `<tr><td><b>${esc(e.name)}</b><small>${esc(A.titleOf(e))}${(P.flags || {})[e.id] ? ' · stay interview done' : ''}</small></td><td class="num">${Math.round(e.morale)}</td><td class="num">${Math.round(A.compa(e) * 100)}%</td><td class="num">${r >= 0.5 ? '<i class="otag bad">High</i>' : '<i class="otag mid">Some</i>'}</td><td style="text-align:right"><button class="obtn" data-os="hrraise" data-v="${e.id}|0.05">+5% raise</button></td></tr>`).join('')}</tbody></table>` : '<p class="sub">Nobody stands out.</p>'}</section>`;
  return h;
}

// ---------- analytics ----------
function anaView(w) {
  if (A.hrTier() < 2) return locked(2);
  const S = G.S, at = A.attrition(), E = A.engagement(), ex = A.exitReasons();
  const fns = [...at.byFn.entries()].filter(([, x]) => x.head + x.left > 0).map(([fn, x]) => ({ fn, ...x, rate: x.left / Math.max(1, x.head + x.left / 2) })).sort((a, b) => b.rate - a.rate);
  const maxR = Math.max(0.05, ...fns.map(f => f.rate));
  let h = `<div class="ohero"><div><h1>Analytics</h1><p>Who is leaving, from where and from whom, and what is moving engagement. The last 12 months.</p></div></div>`;
  h += `<div class="okpis"><div class="okpi"><span>Resignations, 12 months</span><b>${at.total}</b><small>${S.employees.length ? Math.round(at.total / S.employees.length * 100) : 0}% of today's headcount</small></div><div class="okpi"><span>Engagement</span><b>${E.score}</b><small>${E.label}</small></div><div class="okpi"><span>At risk of leaving</span><b>${E.risk}</b><small>morale near the line</small></div><div class="okpi"><span>Hires through onboarding</span><b>${A.life().stats.starts}</b><small>since HR tracking began</small></div></div>`;
  h += `<div class="ocols2"><section class="ocard"><h2>Attrition by function</h2><table class="otbl"><thead><tr><th>Function</th><th class="num">Headcount</th><th class="num">Left</th><th>Rate</th></tr></thead><tbody>${fns.map(f => `<tr><td>${esc(FUNCTIONS[f.fn]?.name || f.fn)}</td><td class="num">${f.head}</td><td class="num">${f.left}</td><td><span class="obar"><i style="width:${Math.round(f.rate / maxR * 100)}%;background:${f.rate > 0.2 ? 'var(--hv-neg)' : 'var(--hv-pos)'}"></i></span>${Math.round(f.rate * 100)}%</td></tr>`).join('')}</tbody></table></section>
    <section class="ocard"><h2>Attrition by manager</h2>${at.byMgr.size ? `<table class="otbl"><thead><tr><th>Executive</th><th class="num">Reports who left</th><th class="num">Reports now</th></tr></thead><tbody>${[...at.byMgr.entries()].sort((a, b) => b[1].left - a[1].left).slice(0, 10).map(([id, x]) => `<tr><td>${esc(x.name)}</td><td class="num">${x.left}</td><td class="num">${A.execOrg(id).length}</td></tr>`).join('')}</tbody></table>` : '<p class="sub">No departures under an executive since HR started tracking who people report to.</p>'}
    <h2 style="margin-top:14px">Exit interview reasons</h2>${ex.length ? `<div class="hr-parts">${ex.slice(0, 6).map(([wy, k]) => `<div><span>${esc(wy)}</span><b>${k}</b></div>`).join('')}</div>` : '<p class="sub">No exits.</p>'}</section></div>`;
  h += `<section class="ocard"><h2>Engagement drivers</h2><p class="sub">Every line in the morale target, averaged across the company.</p>${divBars(E.top.slice(0, 14).map(x => ({ l: x.l, v: x.v, tip: `${x.l}: ${sgn(x.v)} on average, applies to ${Math.round(x.share * 100)}% of staff` })))}</section>`;
  return h;
}

// ---------- policies ----------
function polView(w) {
  if (A.hrTier() < 3) return locked(3);
  const P = A.life().pol;
  let h = `<div class="ohero"><div><h1>Policies</h1><p>Company-wide rules your Chief People Officer writes and keeps current.</p></div></div><div class="hr-grid">`;
  h += `<div class="hr-it"><header><b>Work policy</b></header><p>${esc(A.WORK[A.workPolicy()].text)} The same setting as in Facilities.</p>${seg('hrpol', 'remote:' + A.workPolicy(), Object.entries(A.WORK).map(([k, d]: [string, any]) => ['remote:' + k, d.name]))}</div>`;
  h += `<div class="hr-it"><header><b>Paid time off</b></header><p>Unlimited PTO reads well to candidates (benefits +2.5 points) and people take about ${A.UNL_DAYS} days, so leave costs less. The PTO setting in Benefits stops applying.</p>${seg('hrpol', 'pto:' + (P.pto || 'accrued'), [['pto:accrued', 'Accrued days'], ['pto:unlimited', 'Unlimited']])}</div>`;
  h += `<div class="hr-it ${P.coc ? 'on' : ''}"><header><b>Code of conduct</b>${P.coc ? '<i class="otag good">Adopted</i>' : ''}</header><p>Written standards and annual training. Morale +1, and incidents and layoffs hurt morale half as much.</p><footer><small>${P.coc ? `Since ${day(P.coc)}` : `${usd(A.COC_COST)} once`}</small>${P.coc ? '' : `<button class="obtn pri" data-os="hrpol" data-v="coc:1">Adopt it</button>`}</footer></div>`;
  return h + '</div>';
}

// ---------- People and Dashboard card ----------
(UI as any).hrCard = (where = 'team') => {
  injectCss('os-hr-css', CSS); const S = G.S; if (!S || S.employees.length < 2) return '';
  const E = A.engagement(), dr = E.drivers.slice().sort((a, b) => a.v - b.v), worst = dr[0], best = dr[dr.length - 1], todo = A.lifeWork().length + A.life().dec.length;
  return `<section class="card"><h2>Engagement</h2><div class="hr-card">${ring(E.score, '')}<ul><li><b>${esc(E.label)}</b></li>${best && best.v > 0 ? `<li>Lifting it: ${esc(best.d.toLowerCase())} ${sgn(best.v)}</li>` : ''}${worst && worst.v < 0 ? `<li>Dragging: ${esc(worst.d.toLowerCase())} ${sgn(worst.v)}</li>` : ''}<li>Fringe ${pct1(A.fringeRate())}</li>${todo ? `<li style="color:var(--amber)">${todo} HR task${todo > 1 ? 's' : ''} waiting on you</li>` : ''}</ul><button class="btn sm" data-os="open" data-v="hr">Open HR</button></div></section>`;
};

// ---------- the app ----------
function hrParts(w) {
  injectCss('os-hr-css', CSS);
  const S = G.S; if (!S) return { main: '' };
  const tab = w.sub.tab || 'over', tier = A.hrTier(), E = A.engagement(), todo = A.lifeWork().length + A.life().dec.length;
  const rvo = A.review(), cnt = { desk: A.pd().q.length, flow: todo, comp: rvo && !rvo.done ? 1 : 0 };
  const side = `<p class="oside-h">HR</p>${TABS.map(([k, l, g, need]) => `<button class="oside-i ${tab === k ? 'on' : ''}" data-os="hrtab" data-v="${k}" aria-current="${tab === k}">${ic(g)}<span>${l}</span>${tier < need ? `<span class="hr-lk">${ic(IC.lock)}</span>` : cnt[k] ? `<b class="ocnt" style="background:var(--os-acc);color:#fff">${cnt[k]}</b>` : ''}</button>`).join('')}
    <div class="oside-meter"><small>Engagement</small><div style="display:flex;align-items:center;gap:8px"><b style="font:700 20px var(--serif)">${E.score}</b><small>${esc(E.label)}</small></div><span class="obar ${E.score < 50 ? 'bad' : ''}"><i style="width:${E.score}%"></i></span><small>Fringe <b style="color:var(--ink)">${pct1(A.fringeRate())}</b></small></div>`;
  const V = { over: overView, desk: deskView, ben: benView, perks: perksView, comp: compView, flow: flowView, ret: retView, ana: anaView, pol: polView }[tab] || overView;
  const main = `<div class="hrx">${V(w)}</div>`;
  const tool = `<span style="font-size:12.5px;color:var(--os-mut);white-space:nowrap">${esc(A.TIER_NAME[tier])}${todo ? ` · <b style="color:var(--amber)">${todo} waiting on you</b>` : ''}</span><span class="osp"></span>${A.lifeWork().length ? `<button class="obtn pri" data-os="hrchore">Do the paperwork</button>` : ''}`;
  return { side, tool, main, sub: todo ? `${todo} waiting` : '' };
}
function hrCmd(w, c, v, el) {
  switch (c) {
    case 'hrtab': w.sub.tab = v; w.scrollTop = true; return true;
    case 'hrpdl': return run(A.setPdLevel(v));
    case 'hrpdok': return run(A.pdApprove(+v));
    case 'hrpdno': return run(A.pdReject(+v));
    case 'hrpdall': return run(A.pdApproveAll());
    case 'hrmerit': return run(A.setMeritBudget(+v));
    case 'hrrate': return run(A.setRating(el.dataset.k, +v));
    case 'hrrevok': return run(A.adminTask('Approving annual reviews', 10, 1) || A.approveReviews());
    case 'hrrevall': w.sub.revAll = 1; return true;
    case 'hrhealth': return run(A.setPlan('health', v));
    case 'hrvest': return run(A.setPlan('vest', v));
    case 'hrplan': return run(A.setPlan(el.dataset.k, +v));
    case 'hrstep': { const [k, d] = v.split('|'); return run(A.setPlan(k, A.ben().plan[k] + +d)); }
    case 'hrreset': return run(A.resetPlan());
    case 'hrperk': { const [id, on] = v.split('|'); return run(A.setPerk(id, on === '1')); }
    case 'hrdept': w.sub.dept = v; return true;
    case 'hrtype': return run(A.setPayType(el.dataset.k, v === 'h' ? { h: true, x: false } : v === 'sn' ? { h: false, x: false } : { h: false, x: true }));
    case 'hrraise': { const [id, p] = v.split('|'); return run(A.giveRaise(id, +p, +p ? 'Raise' : 'Market adjustment')); }
    case 'hradjust': return run(A.marketAdjust(0.95));
    case 'hrchore': return run(A.doChore('life'));
    case 'hrbg': { const [id, p] = v.split('|'); return run(A.decideBg(+id, p)); }
    case 'hrprob': { const [id, p] = v.split('|'); return run(A.decideProbation(+id, p)); }
    case 'hrtrp': w.sub.trp = v; return true;
    case 'hrtrd': w.sub.trd = v; return true;
    case 'hrtransfer': { const r = A.transferTo(w.sub.trp, w.sub.trd); if (!r) { w.sub.trp = ''; w.sub.trd = ''; } return run(r); }
    case 'hrpromote': return run(A.promote(v));
    case 'hrpromoteall': { const rd = G.S.employees.filter((e: any) => e.ready != null && !e.cof && !A.promoBlock(e)); let n = 0; for (const e of rd) if (!A.promote(e.id, true)) n++; if (n) A.log(`You promoted ${n} ${n > 1 ? 'people' : 'person'} who had outgrown their role.`, 'good'); return run(''); }
    case 'hrstay': return run(A.setStay(v === '1'));
    case 'hrrec': return run(A.setRecognition(+v));
    case 'hrcareer': return run(A.setCareer(v === '1'));
    case 'hrpol': { const [k, x] = v.split(':'); return run(A.setPolicy(k, k === 'coc' ? 1 : x)); }
    case 'hrpeople': UI.osOpen('roster', { tab: 'hire' }); return true;
  }
  return false;
}
registerApp({ id: 'hr', name: 'HR', what: 'Benefits, pay, onboarding, offboarding and engagement', glyph: GLYPH, c: ['#e0688a', '#a83a62'], w: 1140, h: 780, grp: 'Company', render: hrParts, cmd: hrCmd,
  badge: () => { if (!G.S) return { n: 0, hot: false }; const n = A.lifeWork().length + A.life().dec.length; return { n, hot: A.openOff().some(c => A.itAccessOpen(c.name) && G.S.day - c.d0 >= 3) }; } });
