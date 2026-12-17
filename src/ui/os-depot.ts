// @ts-nocheck
// Depot (the software store), the panels of installed tools, and the paid tiers of Beacon.
// Rules and numbers live in src/sim/apps.ts; this file draws them.
import * as A from '../api';
import { UI } from './hooks';
import { esc, ic, day, dayY, usd, short, av, run, injectCss, tile } from './os-kit-web';
import { DEPOT_CSS } from './os-web-css';
const { G, APPS, APP_CATS, APP_BY_ID, GROUP_NAME, money, moneyShort, CAREER_TIERS } = A as any;
const pc = (v: number) => `${Math.round(v * 1000) / 10}%`;
const DEPOT_GLYPH = 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8';

// ---------- Depot ----------
function priceShort(a) { const u = A.appUsage(a.id), m = A.appMonthly(a); return a.price && !m ? `${usd(a.price)} once` : `${a.price ? usd(a.price) + ' + ' : ''}${usd(m)}/mo`; }
function card(a) {
  const own = A.appOwned(a.id), why = own ? '' : A.appBlock(a), u = A.appUsage(a.id), rec = !own && !why && A.appWorthIt(a, A.monthlyBilling());
  return `<button class="dpt-card ${own ? 'own' : ''} ${why ? 'lock' : ''}" data-os="app" data-v="${a.id}">${tile(a.glyph, a.c)}<span class="dpt-n"><b>${esc(a.name)}</b><small>${esc(a.maker)} · ${esc(GROUP_NAME[a.users])}</small></span>
    <em>${esc(a.does)}</em><span class="dpt-foot"><b>${priceShort(a)}</b>${own ? '<i class="otag good">Installed</i>' : why ? `<i class="otag">Locked</i>` : rec ? '<i class="otag mid">Good fit</i>' : u.adoption <= 0 ? '<i class="otag bad">Nobody to use it</i>' : ''}</span></button>`;
}
function useBar(a) {
  const u = A.appUsage(a.id), n = u.users;
  return `<div class="dpt-use"><div><b>${a.users === 'you' ? 'You' : a.users === 'all' ? `${n} ${n === 1 ? 'person' : 'people'}` : `${n} on ${esc(GROUP_NAME[a.users])}${a.you ? ', plus you' : ''}`}</b><small>${a.users === 'you' ? 'Works for the founder alone.' : n ? `Their combined output gets you ${Math.round(u.adoption * 100)}% of the full effect.` : a.you ? 'Only you would use it, at half effect.' : 'Nobody on staff can use it. It would do nothing.'}</small></div><span class="obar ${u.adoption <= 0 ? 'bad' : ''}"><i style="width:${Math.round(u.adoption * 100)}%"></i></span></div>`;
}
function detail(a) {
  const S = G.S, r = A.appReport(a.id), own = r.owned, why = own ? '' : A.appBlock(a), warn = A.appWarn(a), n = a.need || {}, sub = !!(a.monthly || a.perSeat);
  const fam = a.family ? APPS.filter(x => x.family === a.family).sort((x, y) => x.rank - y.rank) : [];
  const needs = [n.tier ? [`Company tier: ${CAREER_TIERS[n.tier].name}`, A.careerTierIdx() >= n.tier] : null, n.heads ? [`${n.heads} employees`, S.employees.length >= n.heads] : null, n.staff ? [`Someone on ${GROUP_NAME[a.users]}`, r.use.users > 0] : null, [`${usd((a.price || 0) + r.monthly * 2)} in the bank (price plus two months)`, S.cash >= (a.price || 0) + r.monthly * 2]].filter(Boolean);
  return `<div class="dpt-det"><button class="obtn dpt-back" data-os="app" data-v="">${ic('M15 5l-7 7 7 7')}All software</button>
    <header class="dpt-hd">${tile(a.glyph, a.c, 'xl')}<div><h1>${esc(a.name)}</h1><p class="sub">${esc(a.maker)} · ${esc(APP_CATS.find(c => c[0] === a.cat)[1])}</p><p class="dpt-price">${esc(A.priceLabel(a))}${a.perSeat ? ` <small>${r.use.seats} seat${r.use.seats === 1 ? '' : 's'} today: ${usd(r.monthly)} a month</small>` : ''}</p></div>
      <div class="dpt-buy">${own ? `<i class="otag good">Installed ${day(r.since)}</i><button class="btn sm" data-os="cancel" data-v="${a.id}">${sub ? 'Cancel subscription' : 'Uninstall'}</button><button class="btn sm pri" data-os="open" data-v="t-${a.id}">Open its panel</button>` : `<button class="btn pri" data-os="buy" data-v="${a.id}" ${why ? 'disabled' : ''}>${a.price ? `Buy for ${usd(a.price)}` : sub ? 'Subscribe' : 'Install'}</button>${why ? `<small class="bad">${esc(why)}</small>` : sub ? `<small>Billed on the 1st. The rest of this month is charged today.</small>` : ''}`}</div></header>
    <section class="ocard"><h2>What it does</h2><p>${esc(a.does)}</p>${warn && !own ? `<p class="dpt-warn">${esc(warn)}</p>` : ''}</section>
    <div class="ocols2"><section class="ocard"><h2>Who uses it</h2>${useBar(a)}<p class="sub">Software multiplies people. It never does their job for them.</p></section>
      <section class="ocard"><h2>${own ? 'Requirements' : 'To install'}</h2><ul class="dpt-needs">${needs.map(([t, ok]) => `<li class="${ok ? 'ok' : 'no'}">${ic(ok ? 'M5 12.5l4.5 4.5L19 7.5' : 'M7 7l10 10M17 7L7 17')}${esc(t)}</li>`).join('')}</ul></section></div>
    <section class="ocard"><h2>Effects${own ? ' right now' : ' with your staff today'}</h2><table class="otbl"><thead><tr><th>What changes</th><th class="num">At full use</th><th class="num">${own ? 'You get' : 'You would get'}</th><th>${own ? 'In real numbers' : ''}</th></tr></thead><tbody>
      ${Object.entries(a.fx).map(([k, v]) => { const e = r.effects.find(x => x.key === k), got = own ? e.pct : Math.min(v * r.use.adoption, A.BOOST_CAP[k] ?? 0.2), un = A.UNWIRED.has(k); return `<tr><td>${esc(A.BOOST_TEXT[k] || k)}</td><td class="num">${pc(v)}</td><td class="num"><b>${un ? '–' : pc(got)}</b></td><td><small>${un ? 'Arrives with the proposal and document updates.' : esc(e.did || '')}</small></td></tr>`; }).join('') || '<tr><td colspan="4">Raises your daily limits on Rolodeck and shows who viewed your profile.</td></tr>'}</tbody></table>
      ${r.notes.map(t => `<p class="sub">${esc(t)}</p>`).join('')}</section>
    ${fam.length ? `<section class="ocard"><h2>The ${esc(a.maker)} line</h2><div class="dpt-fam">${fam.map(x => `<button class="${x.id === a.id ? 'on' : ''}" data-os="app" data-v="${x.id}"><b>${esc(x.name)}</b><small>${esc(A.priceLabel(x))}</small>${A.appOwned(x.id) ? '<i class="otag good">Yours</i>' : ''}</button>`).join('')}</div><p class="sub">Buying a higher tier replaces the one below it.</p></section>` : ''}</div>`;
}
function insights() {
  const S = G.S, ms = S.months.slice(-12), rows = ms.map(m => ({ rev: m.pl.revenue || 0, sw: -(m.pl.software || 0) })), maxR = Math.max(1, ...rows.map(r => r.rev));
  const byAg = {}; for (const c of S.contracts) byAg[c.agency] = (byAg[c.agency] || 0) + c.annual * Math.max(0, c.months - c.monthsDone) / 12;
  const bl = Object.entries(byAg).sort((a, b) => b[1] - a[1]).slice(0, 8), maxB = Math.max(1, ...bl.map(x => x[1])), heads = Math.max(1, S.employees.length), ttm = A.ttm();
  return `<div class="dpt-det"><div class="ohero"><div><h1>Insights</h1><p>Charts from Clearview BI, drawn from your own books.</p></div></div>
    <div class="okpis">${[['Revenue per head', moneyShort(ttm / heads), 'trailing 12 months'], ['Software spend', usd(A.softwareMonthly()) + '/mo', ttm ? pc(A.softwareMonthly() * 12 / ttm) + ' of revenue' : ''], ['Backlog', moneyShort(bl.reduce((a, x) => a + x[1], 0)), 'left on active contracts'], ['Win rate', S.stats.wins + S.stats.losses ? Math.round(S.stats.wins / (S.stats.wins + S.stats.losses) * 100) + '%' : '–', `${S.stats.wins} won, ${S.stats.losses} lost`]].map(([l, v, n]) => `<div class="okpi"><span>${l}</span><b>${v}</b><small>${n}</small></div>`).join('')}</div>
    <div class="ocols2"><section class="ocard"><h2>Revenue by month</h2><div class="dpt-chart">${rows.map((r, i) => `<i style="height:${Math.max(2, r.rev / maxR * 100)}%" title="${esc(moneyShort(r.rev))}"></i>`).join('') || '<p class="sub">No closed months yet.</p>'}</div><p class="sub">Last ${rows.length} closed months. Peak ${moneyShort(maxR)}.</p></section>
    <section class="ocard"><h2>Backlog by agency</h2><div class="ofun">${bl.map(([id, v]) => `<div class="ofun-r"><span>${esc(A.agency(id)?.name || id)}</span><div class="ofun-b"><i style="width:${Math.max(2, v / maxB * 100)}%"></i></div><b></b><small>${moneyShort(v)}</small></div>`).join('') || '<p class="sub">No active contracts.</p>'}</div></section></div></div>`;
}
function depotParts(w) {
  injectCss('os-depot-css', DEPOT_CSS);
  const S = G.S, cat = w.sub.cat || 'all', sel = w.sub.app && APP_BY_ID[w.sub.app], own = A.ownedApps(), q = (w.sub.q || '').trim().toLowerCase(), rev = A.monthlyBilling();
  const side = `<p class="oside-h">Depot</p>${[['all', 'All software', APPS.length], ['own', 'Installed', own.length], ['rec', 'Good fits today', APPS.filter(a => A.appWorthIt(a, rev)).length], ...(A.appOwned('clearview') ? [['ins', 'Insights', 0]] : [])].map(([k, l, n]) => `<button class="oside-i ${cat === k && !sel ? 'on' : ''}" data-os="cat" data-v="${k}"><span>${l}</span>${n ? `<b class="ocnt">${n}</b>` : ''}</button>`).join('')}
    <p class="oside-h">Categories</p>${APP_CATS.map(([k, l]) => `<button class="oside-i ${cat === k && !sel ? 'on' : ''}" data-os="cat" data-v="${k}"><span>${l}</span><b class="ocnt">${APPS.filter(a => a.cat === k).length}</b></button>`).join('')}
    <div class="oside-meter"><small>Software bill</small><b class="dpt-bill">${usd(A.softwareMonthly())}<small> a month</small></b><small>${own.length} installed${rev && A.softwareMonthly() / rev >= 0.001 ? ` · ${pc(A.softwareMonthly() / rev)} of monthly billing` : ''}. Posted in Tally under Software and subscriptions.</small><button class="obtn" data-os="tally">Open Tally</button></div>`;
  let main;
  if (sel) main = detail(sel);
  else if (cat === 'ins' && A.appOwned('clearview')) main = insights();
  else {
    let list = APPS.filter(a => cat === 'all' ? true : cat === 'own' ? A.appOwned(a.id) : cat === 'rec' ? A.appWorthIt(a, rev) : a.cat === cat);
    if (q) list = APPS.filter(a => (a.name + ' ' + a.maker + ' ' + a.does + ' ' + GROUP_NAME[a.users]).toLowerCase().includes(q));
    const head = cat === 'own' ? ['Installed', 'What you are paying for. Open a tool to see what it did this month.'] : cat === 'rec' ? ['Good fits today', 'Tools your current staff can use fully, at a bill that is small next to your revenue.'] : cat === 'all' ? ['Software for your people', 'A tool multiplies the team that uses it. With nobody in that role it does nothing, and the store tells you so before you pay.'] : [APP_CATS.find(c => c[0] === cat)[1], ''];
    main = `<div class="ohero"><div><h1>${q ? `Results for "${esc(q)}"` : head[0]}</h1><p>${q ? `${list.length} product${list.length === 1 ? '' : 's'}` : head[1]}</p></div></div>
      ${list.length ? `<div class="dpt-grid">${list.map(card).join('')}</div>` : `<div class="oempty">${ic(DEPOT_GLYPH)}<p>${cat === 'own' ? 'Nothing installed yet. Start with something your current staff can use.' : cat === 'rec' ? 'Nothing fits right now. Tools unlock as you hire into roles, grow revenue and move up company tiers.' : 'No product matches.'}</p></div>`}`;
  }
  return { side, tool: `<label class="osrch">${ic('M10.5 4a6.5 6.5 0 104.6 11.1L20 20')}<input data-os-input="q" placeholder="Search software" aria-label="Search software" autocomplete="off"></label><span class="osp"></span><small class="at-hint">${usd(Math.max(0, S.cash))} in the bank</small>`, main, sub: sel ? sel.name : '' };
}
function depotCmd(w, c, v) {
  if (c === 'cat') { w.sub.cat = v; w.sub.app = ''; w.sub.q = ''; w.scrollTop = true; return true; }
  if (c === 'app') { w.sub.app = v; w.scrollTop = true; return true; }
  if (c === 'buy') { const r = A.buyApp(v); if (!r) A.toast(`${APP_BY_ID[v].name} installed. It is under Tools in the launcher.`); return run(r); }
  if (c === 'cancel') return run(A.cancelApp(v));
  if (c === 'tally') { UI.osOpen('books', { tab: 'ledger' }); return true; }
  return false;
}
export const DEPOT_APP = { id: 'depot', name: 'Depot', what: 'Software store: tools for your team', glyph: DEPOT_GLYPH, c: ['#13284a', '#0a1730'], w: 1120, h: 760, grp: 'Tools', render: depotParts, cmd: depotCmd, link: (rest: string) => ({ app: rest, cat: 'all' }) };

// ---------- installed tools: a light panel each ----------
function toolParts(a) {
  return (w) => {
    injectCss('os-depot-css', DEPOT_CSS);
    const S = G.S, r = A.appReport(a.id), u = r.use;
    if (!r.owned) return { main: `<div class="oempty">${ic(a.glyph)}<p>${esc(a.name)} is not installed any more.</p><button class="btn sm" data-os="open" data-v="depot:${a.id}">See it in Depot</button></div>` };
    const live = r.effects.filter(e => !A.UNWIRED.has(e.key)), users = A.appUsers(a.users).slice(0, 8);
    let extra = '';
    if (a.id === 'hris') { const fr = A.flightRisks(); extra = `<section class="ocard"><h2>Most likely to resign</h2>${fr.length ? `<table class="otbl"><tbody>${fr.map(e => `<tr><td><b>${esc(e.name)}</b><small>${esc(A.titleOf(e))}</small></td><td class="num"><span class="obar bad"><i style="width:${e.morale}%"></i></span>morale ${Math.round(e.morale)}</td></tr>`).join('')}</tbody></table>` : '<p class="sub">Nobody is under morale 45 today.</p>'}</section>`; }
    if (a.id === 'rolopro') { const L = A.netLimits(); extra = `<section class="ocard"><h2>Today on Rolodeck</h2><p>${Math.max(0, L.req)} of ${L.reqMax} connection requests and ${Math.max(0, L.msg)} of ${L.msgMax} messages left. ${A.netViewCount()} profile views this week.</p><button class="btn sm" data-os="open" data-v="web:rolodeck.web/me">Open your profile</button></section>`; }
    if (a.family === 'crm') extra = `<section class="ocard"><h2>In Beacon</h2><ul class="dpt-needs">${a.feats.map(f => `<li class="ok">${ic('M5 12.5l4.5 4.5L19 7.5')}${esc(f)}</li>`).join('')}</ul><button class="btn sm" data-os="open" data-v="crm">Open Beacon</button></section>`;
    return { main: `<div class="tl"><header class="dpt-hd">${tile(a.glyph, a.c, 'xl')}<div><h1>${esc(a.name)}</h1><p class="sub">${esc(a.maker)} · installed ${dayY(r.since)}${r.active ? '' : ' · replaced by a higher tier'}</p></div></header>
      <div class="okpis">${[['This month\'s bill', r.billed ? usd(r.billed) : usd(r.monthly), a.perSeat ? `${u.seats} seat${u.seats === 1 ? '' : 's'}` : r.monthly ? 'flat fee' : 'paid once'], ['Paid so far', usd(r.paid), `since ${day(r.since)}`], ['In use by', a.users === 'you' ? 'You' : String(u.users + (a.you ? 1 : 0)), a.users === 'you' ? '' : `${Math.round(u.adoption * 100)}% of the full effect`]].map(([l, v, n]) => `<div class="okpi"><span>${l}</span><b>${v}</b><small>${n}</small></div>`).join('')}</div>
      ${u.adoption <= 0 && a.users !== 'you' ? `<p class="dpt-warn">Nobody on staff uses this. You are paying ${usd(r.monthly)} a month for nothing. Hire into ${esc(GROUP_NAME[a.users])} or cancel it.</p>` : ''}
      <section class="ocard"><h2>What it did for you</h2>${live.length ? `<ul class="tl-did">${live.map(e => `<li><b>${pc(e.pct)}</b><span>${esc(e.text)}${e.did ? `<small>${esc(e.did)}</small>` : ''}</span></li>`).join('')}</ul>` : `<p class="sub">${Object.keys(a.fx).length ? 'Its effects arrive with the proposal and document updates.' : 'No company effect: it changes what you can do on Rolodeck.'}</p>`}${r.notes.map(t => `<p class="sub">${esc(t)}</p>`).join('')}</section>
      ${users.length ? `<section class="ocard"><h2>Who uses it</h2><div class="tl-users">${users.map(e => `<span>${av(e.name, 'sm')}${esc(e.name)}</span>`).join('')}${u.users > users.length ? `<span>and ${u.users - users.length} more</span>` : ''}</div></section>` : ''}${extra}
      <div class="acts"><button class="btn sm" data-os="open" data-v="depot:${a.id}">Manage in Depot</button></div></div>`, sub: r.active ? '' : 'Replaced' };
  };
}
export const TOOL_APPS = APPS.map(a => ({ id: 't-' + a.id, name: a.name, what: a.does.split('. ')[0].replace(/\.$/, ''), glyph: a.glyph, c: a.c, w: 620, h: 600, grp: 'Tools', render: toolParts(a), cmd: () => false, hide: () => !A.appOwned(a.id) }));

// ---------- Beacon tiers ----------
const crmUp = (to: number) => { const a = A.crmApp(to); return a ? `<button class="btn sm pri" data-os="open" data-v="depot:${a.id}">See ${esc(a.name)} in Depot</button>` : ''; };
function locked(need: number, what: string, why: string) {
  const a = A.crmApp(need);
  return `<div class="bc-lock">${ic('M7 11V8a5 5 0 0110 0v3M5 11h14v10H5z')}<h2>${what}</h2><p>${why}</p><p class="sub">Comes with ${esc(a.name)} (${esc(A.priceLabel(a))}) and every tier above it.</p>${crmUp(need)}</div>`;
}
function banner() {
  injectCss('os-depot-css', DEPOT_CSS);
  const t = A.crmTier(), a = A.crmApp(t), u = a ? A.appUsage(a.id) : null, next = A.crmApp(t + 1), bd = A.appUsers('bd').length;
  const cap = A.appBoost('bd.capture'), did = A.appDid('bd.capture');
  return `<section class="bc-tier t${t}"><div><small>Your plan</small><b>${esc(A.CRM_NAMES[t])}</b><span>${t ? `${bd ? `${bd} BD and capture staff log their work here` : 'Only you use it, at half effect'}. Capture work runs ${pc(cap)} faster${did.now ? `: ${Math.round(did.now * 10) / 10} extra capture points this month` : ''}.` : 'The free tier: pipeline, accounts, partners and competitors. Paid tiers make your BD and capture staff faster and add forecasting.'}</span></div>
    <ul>${A.BEACON_FEATS.map((fs, i) => fs.map(f => `<li class="${i <= t ? 'on' : ''}">${ic(i <= t ? 'M5 12.5l4.5 4.5L19 7.5' : 'M7 11V8a5 5 0 0110 0v3M5 11h14v10H5z')}${esc(f)}</li>`).join('')).join('')}</ul>
    ${next ? `<div class="bc-up"><small>Next tier</small><b>${esc(next.name)}</b><span>${esc(A.priceLabel(next))}</span>${crmUp(t + 1)}</div>` : '<div class="bc-up"><small>Top tier</small><b>Nothing left to buy</b></div>'}</section>`;
}
function forecastTab() {
  const S = G.S, t = A.crmTier(); if (t < 1) return locked(1, 'Forecast and alerts', 'A weighted forecast by quarter and a list of pursuits that have sat too long without attention.');
  const tr = S.opps.filter(o => o.tracked && o.tier !== 'vehicle'), wc = o => A.winChance(o, S.props.find(p => p.opp.id === o.id) || null);
  const qOf = d => { const g = A.gameDate(d); return g.getFullYear() * 4 + Math.floor(g.getMonth() / 3); }, qName = q => `Q${q % 4 + 1} ${Math.floor(q / 4)}`, q0 = qOf(S.day), qs = [0, 1, 2, 3].map(i => q0 + i);
  const rows = qs.map(q => { const os = tr.filter(o => Math.max(q0, qOf((o.due || o.rfpDay) + 30)) === q); return { q, os, raw: os.reduce((a, o) => a + o.value, 0), w: os.reduce((a, o) => a + o.value * wc(o) / 100, 0) }; }), max = Math.max(1, ...rows.map(r => r.raw));
  const stale = tr.map(o => ({ o, idle: S.day - Math.max(o.lastMeet || 0, o.found || 0, o.trackedDay || 0), cap: o.capture })).filter(x => (x.o.stage !== 'rfp' && x.cap < 35 && x.o.rfpDay - S.day < 45) || (x.o.stage === 'rfp' && !S.props.some(p => p.opp.id === x.o.id) && x.o.due - S.day < 14) || (x.o.lastMeet && S.day - x.o.lastMeet > 45 && x.o.stage !== 'rfp')).slice(0, 10);
  const why = x => x.o.stage === 'rfp' ? `RFP is out, due ${day(x.o.due)}, and nobody is writing` : x.cap < 35 ? `RFP expected ${day(x.o.rfpDay)} with capture at only ${Math.round(x.cap)}%` : `no customer meeting in ${S.day - x.o.lastMeet} days`;
  return `<div class="ohero"><div><h1>Forecast and alerts</h1><p>What your pipeline is worth once you weigh each pursuit by its chance, and where it is going stale.</p></div></div>
    <div class="ocols2"><section class="ocard"><h2>Weighted forecast by award quarter</h2><div class="ofun bc-fc">${rows.map(r => `<div class="ofun-r"><span>${qName(r.q)}</span><div class="ofun-b"><i style="width:${Math.max(1, r.w / max * 100)}%"></i></div><b>${r.os.length}</b><small>${r.w ? moneyShort(r.w) : '–'}${r.raw ? ` of ${moneyShort(r.raw)}` : ''}</small></div>`).join('')}</div><p class="sub">Value times win chance, next to the full value. The next four quarters total ${moneyShort(rows.reduce((a, r) => a + r.w, 0))} weighted a year.</p></section>
    <section class="ocard"><h2>Stage aging alerts</h2>${stale.length ? `<ul class="bc-alerts">${stale.map(x => `<li><b>${esc(x.o.title)}</b><small>${esc(A.buyer(x.o.office).short)} · ${esc(why(x))}</small></li>`).join('')}</ul><button class="btn sm" data-os="tab" data-v="pipe">Open the pipeline</button>` : '<p class="sub">Nothing is aging. Every tracked pursuit has recent capture work or time to spare.</p>'}</section></div>
    ${t >= 2 ? `<section class="ocard"><h2>Win probability by pursuit</h2>${tr.length ? `<table class="otbl"><thead><tr><th>Pursuit</th><th>Stage</th><th class="num">Value a year</th><th class="num">Capture</th><th class="num">Win chance</th><th class="num">Weighted</th></tr></thead><tbody>${tr.slice().sort((a, b) => b.value * wc(b) - a.value * wc(a)).slice(0, 25).map(o => { const c = wc(o); return `<tr><td><b>${esc(o.title)}</b><small>${esc(A.buyer(o.office).short)}</small></td><td>${{ forecast: 'Forecast', sources: 'Sources sought', rfp: 'RFP open' }[o.stage]}</td><td class="num">${moneyShort(o.value)}</td><td class="num">${Math.round(o.capture)}%</td><td class="num"><span class="obar"><i style="width:${c}%"></i></span>${Math.round(c)}%</td><td class="num">${moneyShort(o.value * c / 100)}</td></tr>`; }).join('')}</tbody></table>` : '<p class="sub">Track a pursuit and it is scored here.</p>'}</section>` : locked(2, 'Win probability by pursuit', 'Every tracked pursuit ranked by value times chance, so your team works the ones that matter.')}`;
}
function plansTab() {
  const S = G.S, t = A.crmTier(); if (t < 2) return locked(2, 'Contact history and account plans', 'A history for every buying office, and with Enterprise a plan: the contact, what you know, what is coming and the next step.');
  const offs = Object.entries(S.relations || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, t >= 3 ? 12 : 8);
  if (!offs.length) return `<div class="oempty">${ic('M3 21h18M5 21V9l7-5 7 5v12')}<p>No accounts yet. Research a buying office and it gets a history here.</p></div>`;
  return `<div class="ohero"><div><h1>${t >= 3 ? 'Account plans' : 'Contact history'}</h1><p>${t >= 3 ? 'One plan per buying office your company knows.' : 'What has happened with each buying office. Account plans come with Beacon Enterprise.'}</p></div>${t < 3 ? `<div class="ohero-act">${crmUp(3)}</div>` : ''}</div>
    ${offs.map(([id, r]) => { const b = A.buyer(id); if (!b) return ''; const c = A.officeContact(id), hist = S.log.filter(l => l.text.includes(b.short)).slice(0, 4), ops = S.opps.filter(o => o.office === id), trk = ops.filter(o => o.tracked), il = A.intelLines(id), known = il.filter(x => x[1] != null).length, ctr = S.contracts.filter(x => x.office === id);
      const next = r < 15 ? 'Get to relationship 15 so they will take a lunch: research the office or go to its industry day.' : !trk.length && ops.length ? `Track ${ops[0].title}: it is on their forecast and nobody is working it.` : known < il.length ? 'Fill in what you do not know about how they buy: research the office.' : trk.some(o => o.capture < 50) ? `Raise capture on ${trk.find(o => o.capture < 50).title} with a customer meeting.` : 'Keep the relationship warm. A lunch every month or two holds it.';
      return `<section class="ocard bc-plan"><header><div><h2>${esc(b.short)}</h2><p class="sub">${esc(b.name)}</p></div><div class="bc-rel"><span class="obar"><i style="width:${Math.min(100, r)}%"></i></span><b>${Math.round(r)}</b></div></header>
        <div class="bc-cols"><div><h3>Contact</h3><button class="bc-contact" data-os="open" data-v="web:rolodeck.web/p/g:${esc(id)}">${av(c.name)}<span><b>${esc(c.name)}</b><small>${esc(c.title)} · on Rolodeck</small></span></button><h3>History</h3>${hist.length ? `<ul class="ofeed">${hist.map(l => `<li><time>${day(l.day)}</time><span>${esc(l.text)}</span></li>`).join('')}</ul>` : '<p class="sub">Nothing on record.</p>'}</div>
        ${t >= 3 ? `<div><h3>Plan</h3><dl class="odl"><dt>Work you hold</dt><dd>${ctr.length ? `${ctr.length} contract${ctr.length === 1 ? '' : 's'}, ${moneyShort(ctr.reduce((a, x) => a + x.annual, 0))} a year` : 'None'}</dd><dt>Pursuits</dt><dd>${trk.length} tracked of ${ops.length} on file</dd><dt>What you know</dt><dd>${known} of ${il.length} facts about how they buy</dd></dl><p class="bc-next"><b>Next step</b>${esc(next)}</p></div>` : ''}</div></section>`; }).join('')}`;
}
export const crmExtra = {
  banner, tabs: { forecast: forecastTab, plans: plansTab },
  cmd: (w, c, v, el) => false,
};
void UI; void short; void money;
