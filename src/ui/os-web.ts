// @ts-nocheck
// Skiff, the GovOS web browser, and the sites it opens. Every site is an in-game page drawn from live state:
// the opportunities gateway reads the same leads Beacon does, the bank reads the ledger, the job board reads
// your requisitions. Buttons either reuse desk actions (data-act, handled by onDeskClick) or run a site
// command (data-os="wx") handled here. Site data lives in src/config/sites.ts.
import * as A from '../api';
import { UI } from './hooks';
import { SITES, SITE_BY, SITE_CATS, HOME_URL } from '../config/sites';
import { PLACES, CAR_MODELS } from '../config/city';
import { esc, ic, day, dayY, usd, short, pct, hrs, costLine, av, run, injectCss, tile } from './os-kit-web';
import { WEB_CSS } from './os-web-css';
const { G, BALANCE, AGENCIES, BUYERS, PRIMES, STATES, CREDS, CERTS, HOMES, LOAN_TYPES, SKILL_NAMES, POSITIONS, DEPARTMENTS, FUNCTIONS, LEVEL_TAG, APPS } = A as any;
const ACT = BALANCE.actions, TIERS = BALANCE.tiers;

// ---------- addresses ----------
type Page = { host: string; path: string; q: Record<string, string>; url: string; w: any };
type Out = { title: string; body: string; wide?: boolean };
export function parseUrl(url: string) {
  const [hp, qs = ''] = String(url).trim().replace(/^[a-z]+:\/\//i, '').split('?');
  const i = hp.indexOf('/'), host = (i < 0 ? hp : hp.slice(0, i)).toLowerCase(), path = (i < 0 ? '' : hp.slice(i + 1)).replace(/\/+$/, '');
  const q: Record<string, string> = {};
  for (const kv of qs.split('&')) if (kv) { const j = kv.indexOf('='); try { q[decodeURIComponent(j < 0 ? kv : kv.slice(0, j))] = j < 0 ? '' : decodeURIComponent(kv.slice(j + 1).replace(/\+/g, ' ')); } catch {} }
  return { host, path, q };
}
const U = (host: string, path = '', q: Record<string, any> = {}) => { const qs = Object.entries(q).filter(([, v]) => v != null && v !== '').map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&'); return host + (path ? '/' + path : '') + (qs ? '?' + qs : ''); };
/** What the address bar does with whatever you typed: a known site opens, anything else is a search. */
function resolve(text: string) {
  const t = text.trim(); if (!t) return HOME_URL;
  const p = parseUrl(t); if (SITE_BY[p.host]) return t.replace(/^[a-z]+:\/\//i, '');
  const s = SITES.find(x => x.host.split('.')[0] === t.toLowerCase() || x.name.toLowerCase() === t.toLowerCase()); if (s) return s.host;
  return /^[\w-]+\.[a-z]{2,6}(\/|$)/i.test(t) ? t : U('lantern.web', 'search', { q: t });
}

// ---------- tabs and history ----------
type Tab = { h: string[]; i: number };
function tabs(w): Tab[] { if (!w.sub.tabs || !w.sub.tabs.length) { w.sub.tabs = [{ h: [HOME_URL], i: 0 }]; w.sub.ti = 0; } if (w.sub.ti >= w.sub.tabs.length) w.sub.ti = w.sub.tabs.length - 1; return w.sub.tabs; }
const cur = (w): Tab => tabs(w)[w.sub.ti || 0];
const urlOf = (t: Tab) => t.h[t.i];
function go(w, url: string, replace = false) {
  const t = cur(w); url = resolve(url);
  if (urlOf(t) === url) return;
  if (replace) t.h[t.i] = url; else { t.h.length = t.i + 1; t.h.push(url); if (t.h.length > 40) t.h.shift(); t.i = t.h.length - 1; }
  w.scrollTop = true;
}

// ---------- page building blocks ----------
const L = (url: string, text: string, cls = '') => `<button class="wl ${cls}" data-os="go" data-v="${esc(url)}">${text}</button>`;
const X = (cmd: string, arg: string, text: string, cls = '', dis = false, title = '') => `<button class="wbtn ${cls}" data-os="wx" data-v="${cmd}|${esc(arg)}" ${dis ? 'disabled' : ''} ${title ? `title="${esc(title)}"` : ''}>${text}</button>`;
const OPEN = (app: string, text: string, cls = 'ghost') => `<button class="wbtn ${cls}" data-os="open" data-v="${app}">${text}</button>`;
const DO = (act: string, id: string, text: string, cls = '', dis = false, title = '') => `<button class="wbtn ${cls}" data-act="${act}" data-id="${esc(id)}" ${dis ? 'disabled' : ''} ${title ? `title="${esc(title)}"` : ''}>${text}</button>`;
const chip = (t: string, cls = '') => `<i class="ws-chip ${cls}">${esc(t)}</i>`;
const empty = (title: string, text: string, act = '', glyph = 'M4 5h16v14H4zM4 9h16') => `<div class="ws-empty">${ic(glyph)}<b>${title}</b><p>${text}</p>${act ? `<div class="ws-acts">${act}</div>` : ''}</div>`;
const note = (html: string, cls = '') => `<div class="ws-note ${cls}">${html}</div>`;
const bar = (v: number, max = 100) => `<span class="ws-bar"><i style="width:${Math.max(0, Math.min(100, v / max * 100))}%"></i></span>`;
const kv = (rows: [string, string][]) => `<dl class="ws-kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
const stat = (l: string, v: string, n = '') => `<div class="ws-stat"><span>${l}</span><b>${v}</b>${n ? `<small>${n}</small>` : ''}</div>`;
const sel = (k: string, curV: string, opts: [string, string][], label: string) => `<label class="ws-sel"><span>${label}</span><select data-os-change="wf" data-k="${k}" aria-label="${esc(label)}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === (curV || '') ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
const search = (to: string, ph: string, val = '', id = 'wsq') => `<span class="ws-q"><input id="${id}" data-wb-enter="${esc(to)}" placeholder="${esc(ph)}" value="${esc(val)}" aria-label="${esc(ph)}" autocomplete="off" spellcheck="false"><button class="wbtn pri" data-os="wsearch">Search</button></span>`;
const buyerOf = id => A.buyer(id), agencyOf = id => A.agency(id);
const saName = o => o.sole ? '8(a) sole source' : o.setAside === 'F&O' ? 'Full and open' : o.setAside;
const tierName = o => o.vehicle && o.tier === 'to' ? A.vehicle(o.vehicle).name + ' task order' : TIERS[o.tier].name;
const STAGE = { forecast: 'Forecast', sources: 'Sources sought', rfp: 'Solicitation' };
const busy = () => !!G.S.busy;

// ---------- Lantern (home and search) ----------
function searchAll(qr: string) {
  const S = G.S, q = qr.toLowerCase().trim(), hits: { url: string; title: string; site: string; text: string; s: number }[] = [];
  if (!q) return hits;
  const words = q.split(/\s+/), has = (t: string) => { t = t.toLowerCase(); return words.every(x => t.includes(x)); };
  for (const s of SITES) if (s.host !== HOME_URL && has(s.name + ' ' + s.keys + ' ' + s.blurb)) hits.push({ url: s.host, title: s.name, site: s.host, text: s.blurb, s: has(s.name) ? 10 : 6 });
  for (const o of S.opps) if (has(o.title + ' ' + buyerOf(o.office).short + ' ' + agencyOf(o.agency).name)) hits.push({ url: U('opportunities.fed', 'notice/' + o.id), title: o.title, site: 'opportunities.fed', text: `${STAGE[o.stage]} · ${buyerOf(o.office).name} · ${o.tier === 'vehicle' ? 'Contract vehicle' : short(o.value)}`, s: 5 });
  for (const r of A.rivals()) if (has(r.name)) hits.push({ url: U('awards.fed', 'vendor/' + r.name), title: r.name, site: 'awards.fed', text: `About ${short(r.rev)} a year, mostly at ${agencyOf(r.focus).name}. ${r.wins} recent awards.`, s: 5 });
  for (const a of AGENCIES) if (has(a.name + ' ' + A.officesOf(a.id).map(b => b.name + ' ' + b.short).join(' '))) hits.push({ url: U('agencies.fed', 'a/' + a.id), title: a.name, site: 'agencies.fed', text: `${A.officesOf(a.id).length} buying offices: ${A.officesOf(a.id).map(b => b.short).slice(0, 4).join(', ')}`, s: 4 });
  for (const co of PRIMES) { const p = A.profileOf(co); if (has(co + ' ' + p.exec)) hits.push({ url: U('rolodeck.web', 'p/x:' + co), title: `${p.exec}, ${co}`, site: 'rolodeck.web', text: `${p.title}. ${p.focus}.`, s: 4 }); }
  for (const a of APPS) if (has(a.name + ' ' + a.maker + ' ' + a.does)) hits.push({ url: 'depot.web/app/' + a.id, title: a.name, site: 'depot.web', text: a.does, s: 3 });
  const seen = new Set<string>();
  for (const p of POSITIONS) if (has(p.title) && !seen.has(p.title) && seen.size < 6) { seen.add(p.title); hits.push({ url: U('paygrade.web', '', { q: p.title }), title: `${p.title}: market pay`, site: 'paygrade.web', text: `${FUNCTIONS[p.fn].name}, ${LEVEL_TAG[p.level]}. About ${usd(A.marketPay(p.fn, p.level, 'None'))} a year.`, s: 2 }); }
  return hits.sort((a, b) => b.s - a.s).slice(0, 30);
}
function lantern(p: Page): Out {
  const fav = s => `<i class="wb-fav lg" style="--c:${s.c};--c2:${s.c2}">${ic(s.mark)}</i>`;
  if (p.path === 'search') {
    const q = p.q.q || '', hits = searchAll(q);
    return { title: q ? `${q} - Lantern` : 'Lantern', body: `<div class="ln-top">${L(HOME_URL, `<span class="ln-logo sm">${ic(SITE_BY[HOME_URL].mark)}Lantern</span>`)}${search('lantern.web/search?q=', 'Search the web', q)}</div>
      <p class="ln-count">${hits.length ? `${hits.length} result${hits.length === 1 ? '' : 's'} for "${esc(q)}"` : ''}</p>
      ${hits.length ? `<ol class="ln-res">${hits.map(h => `<li>${L(h.url, `<small>${esc(h.site)}</small><b>${esc(h.title)}</b><span>${esc(h.text)}</span>`)}</li>`).join('')}</ol>` : empty(`Nothing found for "${esc(q)}"`, 'Try the name of an agency, a competitor, a job title or a kind of site, such as "jobs" or "bank".', L(HOME_URL, 'Back to the directory', 'wbtn'), 'M10.5 4a6.5 6.5 0 104.6 11.1L20 20')}` };
  }
  return { title: 'Lantern', body: `<div class="ln-home"><span class="ln-logo">${ic(SITE_BY[HOME_URL].mark)}Lantern</span><p class="ln-tag">Search the web, or pick a site below.</p>${search('lantern.web/search?q=', 'Search sites, agencies, competitors, job titles')}</div>
    ${SITE_CATS.map(c => `<section class="ln-cat"><h2>${c}</h2><div class="ln-grid">${SITES.filter(s => s.cat === c && s.host !== HOME_URL).map(s => L(s.host, `${fav(s)}<span><b>${esc(s.name)}</b><small>${esc(s.host)}</small><em>${esc(s.blurb)}</em></span>`, 'ln-site')).join('')}</div></section>`).join('')}` };
}

// ---------- Federal Opportunities Gateway ----------
const SIZE_BANDS: [string, string, (o) => boolean][] = [['', 'Any size', () => true], ['s', 'Under $250k', o => o.value < 250e3], ['m', '$250k to $2M', o => o.value >= 250e3 && o.value < 2e6], ['l', '$2M to $10M', o => o.value >= 2e6 && o.value < 10e6], ['x', '$10M and up', o => o.value >= 10e6]];
function oppRow(o) {
  const S = G.S, b = buyerOf(o.office), prop = S.props.find(x => x.opp.id === o.id);
  return `<tr><td>${L(U('opportunities.fed', 'notice/' + o.id), `<b>${esc(o.title)}</b>`)}<small>${esc(b.name)} · NAICS ${esc(o.naics)}</small></td><td>${chip(STAGE[o.stage], o.stage)}<small>${o.stage === 'rfp' ? `Due ${day(o.due)}` : `RFP about ${day(o.rfpDay)}`}</small></td><td>${esc(tierName(o))}<small>${o.tier === 'vehicle' ? '' : esc(saName(o))}</small></td><td class="num">${o.tier === 'vehicle' ? '–' : short(o.value)}<small>${o.tier === 'vehicle' ? '' : o.months + ' months'}</small></td><td class="num">${prop ? chip(prop.submitted ? 'Bid in' : 'Writing', 'good') : o.tracked ? chip('Tracked', 'good') : DO('track', o.id, 'Track', 'sm')}</td></tr>`;
}
const oppTable = (list) => `<table class="ws-tbl"><thead><tr><th>Notice</th><th>Stage</th><th>Type</th><th class="num">Value</th><th class="num">Pipeline</th></tr></thead><tbody>${list.map(oppRow).join('')}</tbody></table>`;
function gateway(p: Page): Out {
  const S = G.S, all = S.opps.slice().sort((a, b) => (a.stage === 'rfp' ? a.due : a.rfpDay) - (b.stage === 'rfp' ? b.due : b.rfpDay));
  const scan = DO('do', 'scan', `Run a new search ${costLine(ACT.scan.e, ACT.scan.h)}`, 'pri', busy());
  const guest = S.registered ? (A.regLapsed() ? note(`Your registration has lapsed, so you cannot submit new bids. ${L('registry.fed/renew', 'Renew it on the Entity Registry')}.`, 'bad') : '') : note(`You are browsing as a guest. Subcontracts and micro-purchases are open to you; to bid as a prime, ${L('registry.fed', 'register your company on the Entity Registry')}.`, 'warn');
  if (p.path.startsWith('notice/')) {
    const o = S.opps.find(x => x.id === p.path.slice(7));
    if (!o) return { title: 'Notice not found', body: empty('This notice is closed', 'The response date has passed or the office withdrew it. Closed notices drop off the gateway.', L('opportunities.fed', 'Back to search', 'wbtn')) };
    const b = buyerOf(o.office), why = A.canBid({ ...o, stage: 'rfp' }), f = o.compKnown ? A.field(o) : null, prop = S.props.find(x => x.opp.id === o.id);
    const steps = [['Forecast', o.stage === 'forecast' ? 'now' : 'done', ''], ['Sources sought', o.stage === 'sources' ? 'now' : o.stage === 'rfp' ? 'done' : '', o.stage === 'forecast' ? `about ${day(o.rfpDay - BALANCE.capture.sourcesDaysBeforeRfp)}` : ''], ['Solicitation', o.stage === 'rfp' ? 'now' : '', o.stage === 'rfp' ? '' : `about ${day(o.rfpDay)}`], ['Offers due', '', day(o.due)]];
    return { title: o.title, body: `${guest}<p class="ws-crumb">${L('opportunities.fed', 'Search')} / Notice ${esc(o.id.slice(0, 8).toUpperCase())}</p>
      <div class="ws-split"><div><h1>${esc(o.title)}</h1><p class="ws-sub">${esc(b.name)}, ${esc(agencyOf(o.agency).name)}</p>
        <ol class="gw-steps">${steps.map(([n, st, d]) => `<li class="${st}"><b>${n}</b><small>${d || (st === 'now' ? 'Current stage' : st === 'done' ? 'Done' : '')}</small></li>`).join('')}</ol>
        <section class="ws-card"><h2>Description</h2><p>${o.tier === 'vehicle' ? `An offer to hold the ${esc(A.vehicle(o.vehicle).name)} contract vehicle. Holding it lets you bid its task orders.` : `The office needs ${esc(o.title.toLowerCase())} for ${o.months} months. ${o.recompete ? 'This is a recompete of existing work.' : o.stage === 'forecast' ? 'The requirement is on the forecast and may change before the solicitation.' : ''}`}</p>
          ${o.lcats && o.lcats.length ? `<h3>Labor mix</h3><ul class="gw-lc">${o.lcats.map(l => `<li><b>${l.n}</b> ${esc(FUNCTIONS[l.fn].name)}</li>`).join('')}</ul>` : ''}</section>
        <section class="ws-card"><h2>Who holds this work today</h2>${f ? `<p>${f.rival ? `<b>${esc(f.rival)}</b> is the incumbent. ${A.rivalByName(f.rival) ? L(U('awards.fed', 'vendor/' + f.rival), 'See their record on AwardLedger') : ''}` : 'This is new work with no incumbent.'} About ${f.n} firms are expected to bid.</p>` : `<p>Not on this page. Award records are public: ${L(U('awards.fed', '', { n: o.id }), 'look it up on AwardLedger')}.</p>`}</section></div>
      <aside><section class="ws-card">${kv([['Type', esc(tierName(o))], ['Set-aside', o.tier === 'vehicle' ? '–' : esc(saName(o))], ['Estimated value', o.tier === 'vehicle' ? '–' : `${short(o.value)} a year`], ['Period', o.tier === 'vehicle' ? '–' : `${o.months} months`], ['NAICS', esc(o.naics)], ['Clearance', o.reqClear ? 'Required' : 'None'], ['Past performance', o.reqPP ? `${o.reqPP} reference${o.reqPP > 1 ? 's' : ''} expected` : 'Not required']])}
        <div class="gw-elig ${why ? 'no' : 'ok'}"><b>${why ? 'You cannot bid this yet' : 'You are eligible to bid'}</b><small>${why ? esc(why) : o.stage === 'rfp' ? 'The solicitation is open.' : 'Once the solicitation is out.'}</small></div>
        <div class="ws-acts col">${prop ? OPEN('quill:' + prop.id, 'Open the proposal in Quill', 'pri') : o.tracked ? chip('In your pipeline', 'good') : DO('track', o.id, 'Track in Beacon', 'pri')}${OPEN('pipe', 'Open Beacon pipeline')}</div></section></aside></div>` };
  }
  if (p.path === 'help') return { title: 'How the gateway works', body: `<h1>How the gateway works</h1><section class="ws-card"><h2>Three stages</h2><p><b>Forecast.</b> An office has said it plans to buy something. Nothing to bid yet: this is the time for meetings and capture work.</p><p><b>Sources sought.</b> The office is asking who could do the work. Answering shapes the solicitation.</p><p><b>Solicitation.</b> The RFP is out and offers are due on the date shown.</p></section><section class="ws-card"><h2>What you see here</h2><p>The gateway lists the notices you have found: by searching, from your BD team, from contacts at buying offices and from subscriptions such as GovScope. Tracking a notice puts it in your Beacon pipeline so your capture staff can work it.</p><div class="ws-acts">${scan}${L('opportunities.fed', 'Back to search', 'wbtn ghost')}</div></section>` };
  let list = all, head = 'Search notices';
  if (p.path === 'forecast') { list = all.filter(o => o.stage === 'forecast'); head = 'Agency forecasts'; }
  if (p.path === 'tracked') { list = all.filter(o => o.tracked); head = 'Notices you track'; }
  const q = (p.q.q || '').toLowerCase();
  if (q) list = list.filter(o => (o.title + ' ' + buyerOf(o.office).name + ' ' + buyerOf(o.office).short + ' ' + agencyOf(o.agency).name + ' ' + o.naics).toLowerCase().includes(q));
  if (p.q.ag) list = list.filter(o => o.agency === p.q.ag);
  if (p.q.sa) list = list.filter(o => (o.sole ? '8(a)' : o.setAside) === p.q.sa);
  if (p.q.sz) { const f = SIZE_BANDS.find(x => x[0] === p.q.sz); if (f) list = list.filter(o => o.tier !== 'vehicle' && f[2](o)); }
  if (p.q.st) list = list.filter(o => o.stage === p.q.st);
  const sas = [...new Set(all.map(o => o.sole ? '8(a)' : o.setAside))].sort();
  const filters = `<div class="ws-filters">${search(U('opportunities.fed', p.path, { ...p.q, q: undefined }) + (Object.keys(p.q).some(k => k !== 'q' && p.q[k]) ? '&q=' : '?q='), 'Keyword, office or NAICS', p.q.q || '')}
    ${sel('ag', p.q.ag, [['', 'Any agency'], ...AGENCIES.filter(a => all.some(o => o.agency === a.id)).map(a => [a.id, a.name] as [string, string])], 'Agency')}
    ${sel('sa', p.q.sa, [['', 'Any set-aside'], ...sas.map(s => [s, s === 'F&O' ? 'Full and open' : s] as [string, string])], 'Set-aside')}
    ${sel('sz', p.q.sz, SIZE_BANDS.map(x => [x[0], x[1]] as [string, string]), 'Size')}
    ${p.path ? '' : sel('st', p.q.st, [['', 'Any stage'], ['forecast', 'Forecast'], ['sources', 'Sources sought'], ['rfp', 'Solicitation']], 'Stage')}</div>`;
  const filtered = Object.values(p.q).some(v => v);
  return { title: 'Federal Opportunities Gateway', wide: true, body: `${guest}<div class="ws-hero"><div><h1>${head}</h1><p class="ws-sub">${all.length} notices on file: ${all.filter(o => o.stage === 'rfp').length} open solicitations, ${all.filter(o => o.stage === 'sources').length} sources sought, ${all.filter(o => o.stage === 'forecast').length} forecasts.</p></div><div class="ws-acts">${scan}</div></div>
    ${filters}
    ${list.length ? `${oppTable(list.slice(0, 60))}${list.length > 60 ? `<p class="ws-sub">Showing the first 60 of ${list.length}. Narrow the search.</p>` : ''}` : all.length ? empty(filtered ? 'No notices match those filters' : 'Nothing here yet', filtered ? 'Loosen a filter or clear the keyword.' : p.path === 'tracked' ? 'Track a notice from the search page and it shows up here and in your Beacon pipeline.' : 'No forecasts on file. Research a buying office or go to an industry day to learn what is coming.', filtered ? L(U('opportunities.fed', p.path), 'Clear filters', 'wbtn') : L('opportunities.fed', 'Search all notices', 'wbtn')) : empty('No notices on file yet', 'Run a search to pull the newest solicitations and sources sought. Each search takes an hour and turns up one to three notices.', scan)}` };
}

// ---------- Entity Registry ----------
function registry(p: Page): Out {
  const S = G.S, hx = (n: number, len: number) => { let h = (S.seed * 2654435761 + n * 97) >>> 0, out = ''; const al = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; for (let i = 0; i < len; i++) { out += al[h % al.length]; h = (Math.imul(h, 1103515245) + 12345) >>> 0; } return out; };
  if (!S.registered) return { title: 'Entity Registry', body: `<div class="ws-hero"><div><h1>Register your company</h1><p class="ws-sub">A registration gives ${esc(S.player.company)} its unique entity ID and CAGE code. You need both to bid as a prime contractor.</p></div></div>
    ${empty('No registration on file', 'Registering takes about three hours of forms: ownership, banking, representations and certifications. Subcontracts and micro-purchases do not need it, everything else does.', DO('do', 'register', `Start the registration ${costLine(ACT.register.e, ACT.register.h)}`, 'pri', busy()), 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3')}
    <section class="ws-card"><h2>What you will need</h2><ul class="ws-ul"><li>Legal business name and address</li><li>Ownership and size information</li><li>A bank account for payments</li><li>About three quiet hours</li></ul></section>` };
  const exp = A.regExpires(), left = A.regDaysLeft(), lapsed = A.regLapsed(), canRenew = left <= 60, staff = A.wsCount('contracts') + A.wsCount('ops') >= 0.5;
  const card = `<section class="ws-card rg-card ${lapsed ? 'bad' : left <= 30 ? 'warn' : 'ok'}"><div class="rg-st"><b>${lapsed ? 'Lapsed' : 'Active'}</b><small>${lapsed ? `Expired ${dayY(exp)}` : `Expires ${dayY(exp)}`}</small></div>
    ${kv([['Legal name', esc(S.player.company)], ['Unique entity ID', hx(1, 12)], ['CAGE code', hx(2, 5)], ['Purpose', 'All awards'], ['Days left', lapsed ? '0' : String(left)]])}</section>`;
  const renew = `<section class="ws-card"><h2>Renewal</h2><p>A registration runs for one year. Renewals open 60 days before the expiry date. If it lapses you cannot submit new bids as a prime until you renew; contracts you already hold carry on.</p>
    <p>${staff ? `<b>Your ${A.wsCount('contracts') >= 0.5 ? 'contracts' : 'office'} staff handle this.</b> They renew it about six weeks before it expires, with no action from you.` : 'Nobody on staff handles this, so it is on you. A contracts administrator or an office administrator would take it off your plate.'}</p>
    <div class="ws-acts">${X('renew', '', `Renew for one year ${costLine(A.REG_RENEW.e, A.REG_RENEW.h)}`, 'pri', !canRenew || busy(), canRenew ? '' : `Renewals open ${dayY(exp - 60)}`)}${canRenew ? '' : `<span class="ws-sub">Opens ${dayY(exp - 60)}</span>`}</div></section>`;
  return { title: 'Entity Registry', body: `<div class="ws-hero"><div><h1>${p.path === 'renew' ? 'Renew your registration' : 'Your entity record'}</h1><p class="ws-sub">${lapsed ? 'Your registration has lapsed.' : left <= 60 ? `Your registration expires in ${left} days.` : 'Your registration is active.'}</p></div></div>${lapsed ? note('New bids are blocked until you renew.', 'bad') : ''}${p.path === 'renew' ? renew + card : card + renew}` };
}

// ---------- AwardLedger ----------
function awards(p: Page): Out {
  const S = G.S, rs = A.rivals().slice().sort((a, b) => b.rev - a.rev), free = A.lookupFree();
  if (p.path.startsWith('vendor/')) {
    const r = A.rivalByName(decodeURIComponent(p.path.slice(7)));
    if (!r) return { title: 'Vendor not found', body: empty('No vendor by that name', 'The firm may have been bought. Acquired firms drop off the active list.', L('awards.fed/vendors', 'All vendors', 'wbtn')) };
    const inc = S.opps.filter(o => o.compKnown && o.rival === r.name);
    return { title: r.name, body: `<p class="ws-crumb">${L('awards.fed/vendors', 'Vendors')} / ${esc(r.name)}</p><h1>${esc(r.name)}</h1><p class="ws-sub">${r.cert ? esc(r.cert) + ' small business. ' : ''}Most of its work is at ${esc(agencyOf(r.focus).name)}.</p>
      <div class="ws-stats">${stat('Obligations, last 12 months', short(r.rev))}${stat('Recent awards', String(r.wins))}${stat('Won against you', String(r.beatYou))}${stat('Lost to you', String(r.lostToYou))}</div>
      <section class="ws-card"><h2>Work it holds that you are chasing</h2>${inc.length ? `<table class="ws-tbl"><tbody>${inc.map(o => `<tr><td>${L(U('opportunities.fed', 'notice/' + o.id), `<b>${esc(o.title)}</b>`)}<small>${esc(buyerOf(o.office).name)}</small></td><td class="num">${short(o.value)} a year</td></tr>`).join('')}</tbody></table>` : '<p class="ws-sub">None that you have looked up. Run an award lookup on a pursuit to see whether this firm is the incumbent.</p>'}</section>
      <div class="ws-acts">${OPEN('rivals', 'Open Competitors in Beacon')}</div>` };
  }
  if (p.path === 'vendors') return { title: 'Vendors - AwardLedger', wide: true, body: `<div class="ws-hero"><div><h1>Vendors</h1><p class="ws-sub">The small and mid-size firms that bid against you, ranked by federal obligations.</p></div></div>
    <table class="ws-tbl"><thead><tr><th>Vendor</th><th>Main customer</th><th>Status</th><th class="num">Last 12 months</th><th class="num">Awards</th><th class="num">Against you</th></tr></thead><tbody>${rs.map(r => `<tr><td>${L(U('awards.fed', 'vendor/' + r.name), `<b>${esc(r.name)}</b>`)}</td><td>${esc(agencyOf(r.focus).name)}</td><td>${r.cert ? chip(r.cert) : '<small>Other than small</small>'}</td><td class="num">${short(r.rev)}</td><td class="num">${r.wins}</td><td class="num">${r.beatYou} won, ${r.lostToYou} lost</td></tr>`).join('')}</tbody></table>` };
  if (p.path === 'agencies') {
    const rows = AGENCIES.filter(a => a.id !== 'sled').map(a => { const mine = S.contracts.filter(c => c.agency === a.id).reduce((x, c) => x + c.annual, 0), top = rs.find(r => r.focus === a.id); return { a, mine, top, n: rs.filter(r => r.focus === a.id).length }; }).sort((x, y) => y.mine - x.mine || y.n - x.n);
    return { title: 'Agencies - AwardLedger', wide: true, body: `<div class="ws-hero"><div><h1>Spending by agency</h1><p class="ws-sub">Where the money goes, and who gets it.</p></div></div>
      <table class="ws-tbl"><thead><tr><th>Agency</th><th>Biggest small vendor</th><th class="num">Vendors focused here</th><th class="num">Your work here</th></tr></thead><tbody>${rows.map(x => `<tr><td>${L(U('agencies.fed', 'a/' + x.a.id), `<b>${esc(x.a.name)}</b>`)}</td><td>${x.top ? L(U('awards.fed', 'vendor/' + x.top.name), esc(x.top.name)) + `<small>${short(x.top.rev)} a year</small>` : '–'}</td><td class="num">${x.n}</td><td class="num">${x.mine ? short(x.mine) + ' a year' : '–'}</td></tr>`).join('')}</tbody></table>` };
  }
  const mine = S.opps.filter(o => o.tier !== 'vehicle' && o.tier !== 'micro').sort((a, b) => +!!b.tracked - +!!a.tracked || (p.q.n === b.id ? 1 : 0) - (p.q.n === a.id ? 1 : 0) || a.due - b.due);
  const feed = S.log.filter(l => /\b(You won|lost .* to|bought|awarded)\b/.test(l.text)).slice(0, 6);
  const row = o => { const f = o.compKnown ? A.field(o) : null; return `<tr class="${p.q.n === o.id ? 'hl' : ''}"><td>${L(U('opportunities.fed', 'notice/' + o.id), `<b>${esc(o.title)}</b>`)}<small>${esc(buyerOf(o.office).name)}${o.tracked ? ' · tracked' : ''}</small></td><td class="num">${short(o.value)}</td><td>${f ? (f.rival ? (A.rivalByName(f.rival) ? L(U('awards.fed', 'vendor/' + f.rival), `<b>${esc(f.rival)}</b>`) : `<b>${esc(f.rival)}</b>`) + `<small>${f.n} likely bidders</small>` : `No incumbent<small>${f.n} likely bidders</small>`) : X('lookup', o.id, `Look up ${free ? '<small>instant with GovScope Pro</small>' : costLine(A.LOOKUP.e, A.LOOKUP.h)}`, 'sm', !free && busy())}</td></tr>`; };
  return { title: 'AwardLedger', wide: true, body: `<div class="ws-hero"><div><h1>Award lookup</h1><p class="ws-sub">Find the contract behind a notice: who holds the work today and how many firms usually bid. It is the same fact a competition study or a customer meeting gets you, for ${free ? 'no time at all with your GovScope Pro subscription' : `${hrs(A.LOOKUP.h)} of digging through award records`}.</p></div></div>
    ${mine.length ? `<table class="ws-tbl"><thead><tr><th>Notice</th><th class="num">Value a year</th><th>Incumbent</th></tr></thead><tbody>${mine.slice(0, 40).map(row).join('')}</tbody></table>` : empty('No notices to look up', 'Find a notice on the Federal Opportunities Gateway first. Award lookups work on anything bigger than a micro-purchase.', L('opportunities.fed', 'Open the gateway', 'wbtn pri'))}
    <section class="ws-card"><h2>Recent awards in your market</h2>${feed.length ? `<ul class="ws-feed">${feed.map(l => `<li><time>${day(l.day)}</time><span>${esc(l.text)}</span></li>`).join('')}</ul>` : '<p class="ws-sub">No awards on record yet.</p>'}</section>` };
}

// ---------- Agency Directory ----------
function agenciesSite(p: Page): Out {
  const S = G.S;
  if (p.path.startsWith('a/')) {
    const a = AGENCIES.find(x => x.id === p.path.slice(2)); if (!a) return { title: 'Not found', body: empty('No such agency', 'Pick one from the directory.', L('agencies.fed', 'All agencies', 'wbtn')) };
    const offs = A.officesOf(a.id), idOk = !(A.isWeekend(S.day) || S.hour < 8 || S.hour > 15);
    return { title: a.name, wide: true, body: `<p class="ws-crumb">${L('agencies.fed', 'All agencies')} / ${esc(a.name)}</p><div class="ag-head" style="--ac:${a.color}"><h1>${esc(a.name)}</h1><p class="ws-sub">${offs.length} buying office${offs.length === 1 ? '' : 's'}${a.defense ? ' · defense customer: expect clearance and CMMC requirements' : ''}</p></div>
      ${offs.map(b => { const r = A.rel(b.id), fc = S.opps.filter(o => o.office === b.id), il = A.intelLines(b.id), st = b.state ? STATES[b.state] : null;
        return `<section class="ws-card ag-off"><div class="ag-top"><div><h2>${esc(b.name)}</h2><p class="ws-sub">${esc(b.short)}${b.city ? ' · ' + esc(b.city) : ''}${st ? ` · ${esc(st.name)} rules apply` : ''}</p></div><div class="ag-rel"><small>Your relationship</small><b>${Math.round(r)}</b>${bar(r)}</div></div>
          <div class="ag-cols"><div><h3>How they buy</h3>${kv(il.map(([k, v]) => [k, v == null ? '<em class="ws-unk">Not known yet</em>' : esc(v)]))}</div>
          <div><h3>On their forecast</h3>${fc.length ? `<ul class="ws-list">${fc.slice(0, 5).map(o => `<li>${L(U('opportunities.fed', 'notice/' + o.id), esc(o.title))}<small>${STAGE[o.stage]} · ${o.stage === 'rfp' ? 'due ' + day(o.due) : 'RFP about ' + day(o.rfpDay)}</small></li>`).join('')}</ul>${fc.length > 5 ? `<p class="ws-sub">And ${fc.length - 5} more on the gateway.</p>` : ''}` : '<p class="ws-sub">Nothing you have found. Research the office to read its forecast.</p>'}</div></div>
          <div class="ws-acts">${DO('research', b.id, `Research this office ${costLine(ACT.research.e, ACT.research.h)}`, '', busy())}${DO('industry', b.id, `Go to their industry day ${costLine(ACT.industryDay.e, ACT.industryDay.h)}`, '', busy() || !idOk, idOk ? '' : 'Industry days run on weekdays from 8 AM to 3 PM')}${OPEN('offices', 'Open in Beacon accounts')}</div></section>`; }).join('')}` };
  }
  return { title: 'Agency Directory', body: `<div class="ws-hero"><div><h1>Agency directory</h1><p class="ws-sub">Every agency you can sell to, and the offices inside it that do the buying.</p></div></div>
    <div class="ag-grid">${AGENCIES.map(a => { const offs = A.officesOf(a.id), best = Math.max(0, ...offs.map(b => A.rel(b.id))), n = S.opps.filter(o => o.agency === a.id).length; return L(U('agencies.fed', 'a/' + a.id), `<i class="ag-sw" style="--ac:${a.color}"></i><span><b>${esc(a.name)}</b><small>${offs.length} office${offs.length === 1 ? '' : 's'} · ${n} notice${n === 1 ? '' : 's'} on file</small>${best > 0 ? `<em>Best relationship ${Math.round(best)}</em>` : '<em class="none">No relationship yet</em>'}</span>`, 'ag-tile'); }).join('')}</div>` };
}

// ---------- Small Business Certification Office ----------
function credRows() {
  const S = G.S;
  return CREDS.map(c => { const st = A.credStatus(c.id), why = A.credBlocker(c), cost = A.credCost(c), days = A.credDays(c);
    return `<section class="ws-card cf-cred ${st?.status || ''}"><div><h2>${esc(c.name)}</h2><p>${esc(c.blurb)}</p><p class="ws-sub">${usd(cost)}${cost < c.cost ? ` (list price ${usd(c.cost)})` : ''} · about ${days} days${days < c.days ? ` (normally ${c.days})` : ''}</p></div>
      <div class="cf-act">${st?.status === 'held' ? chip('Held', 'good') : st ? chip(`Audit ${day(st.done)}`, 'mid') : why ? `<small class="ws-why">${esc(why)}</small>` : DO('cred', c.id, `Start for ${short(cost)}`, 'pri')}</div></section>`; }).join('');
}
function certify(p: Page): Out {
  const S = G.S, pl = S.player;
  if (p.path === 'creds') return { title: 'Company credentials', body: `<div class="ws-hero"><div><h1>Company credentials</h1><p class="ws-sub">Quality and security certifications that evaluators look for. Each takes money and months, and counts on the bids named.</p></div></div>${credRows()}<div class="ws-acts">${OPEN('creds', 'Open Certifications')}${L('brightpath.web/creds', 'Audit prep at Brightpath', 'wbtn ghost')}</div>` };
  const small = A.isSmall(), rec = A.sizeReceipts(), std = BALANCE.size.standard;
  return { title: 'Small Business Certification Office', body: `<div class="ws-hero"><div><h1>Your status</h1><p class="ws-sub">Set-aside eligibility for ${esc(pl.company)}.</p></div></div>
    <section class="ws-card cf-size ${small ? 'ok' : 'bad'}"><div><h2>${small ? 'Small business' : 'Other than small'}</h2><p>Your average annual receipts are ${short(rec)}. The size standard for your industry is ${short(std)}.</p>${bar(rec, std)}</div></section>
    ${CERTS.map(c => { const has = pl.certs.includes(c.id); let extra = ''; if (c.id === '8(a)' && has && pl.eightAEnds) extra = pl.eightAEnds > S.day ? `Program term ends ${dayY(pl.eightAEnds)}.` : 'Your nine-year term has ended.'; if (c.id === 'HUBZone' && has && S.employees.length >= 4) extra = `${Math.round(S.employees.filter(e => e.hub).length / S.employees.length * 100)}% of staff live in a HUBZone (35% required).`;
      return `<section class="ws-card cf-cert ${has ? 'has' : ''}"><div><h2>${esc(c.full)}</h2><p>${esc(c.rule)}</p>${extra ? `<p class="ws-sub">${extra}</p>` : ''}</div><div class="cf-act">${has ? chip('Certified', 'good') : chip('Not held')}${has ? '' : '<small class="ws-why">Ownership status is set when a company is founded.</small>'}</div></section>`; }).join('')}
    <section class="ws-card"><h2>Company credentials</h2><p>ISO, CMMC, CMMI and an audited accounting system are separate from set-aside status. ${L('certify.fed/creds', 'See what you hold and what you can start')}.</p></section>` };
}

// ---------- StateBid ----------
function statebid(p: Page): Out {
  const S = G.S, ids = Object.keys(STATES);
  return { title: 'StateBid', wide: true, body: `<div class="ws-hero"><div><h1>State and city portals</h1><p class="ws-sub">Each state runs its own vendor portal, pays on its own terms and has its own small-business program. Register where you want to bid.</p></div></div>
    ${S.registered ? '' : note(`Every portal asks for your federal entity ID. ${L('registry.fed', 'Register on the Entity Registry')} first.`, 'warn')}
    <div class="sb-grid">${ids.map(id => { const R = STATES[id], r = A.stateReg(id), n = S.opps.filter(o => A.stateOf(o.office) === id).length;
      return `<section class="ws-card sb-st"><header><i class="sb-ab">${esc(id)}</i><div><h2>${esc(R.name)}</h2><small>${esc(R.portal)}</small></div>${r ? chip(r.status === 'active' ? 'Registered' : `Approval ${day(r.day)}`, r.status === 'active' ? 'good' : 'mid') : ''}</header>
        <p>${esc(R.note)}</p>${kv([['Registration', `${R.regFee ? usd(R.regFee) : 'Free'}, about ${R.regDays} days`], ['Pays in', `${R.netDays} days`], ['Portal fee', R.txFee ? `${(R.txFee * 100).toFixed(1)}% of each invoice` : 'None'], ['Notices on file', String(n)]])}
        ${R.cert ? `<div class="sb-cert"><b>${esc(R.cert.name)}</b><small>${esc(R.cert.who)}. Decision in about ${R.cert.days} days.</small>${r?.cert === 'active' ? chip('Certified', 'good') : r?.cert === 'pending' ? chip(`Decision ${day(r.certDay)}`, 'mid') : r?.status === 'active' ? DO('stCert', id, 'Apply', 'sm') : ''}</div>` : ''}
        <div class="ws-acts">${r ? '' : DO('stReg', id, `Register${R.regFee ? ' for ' + usd(R.regFee) : ''}`, 'pri', !S.registered)}${n ? L(U('opportunities.fed', '', { ag: 'sled' }), 'See notices', 'wbtn ghost') : ''}</div></section>`; }).join('')}</div>
    <div class="ws-acts">${OPEN('sled', 'Open State and local in Beacon')}</div>` };
}

// ---------- The Beltway Ledger ----------
function paper(issue, date: string, cur = false) {
  const st = s => `<article class="bl-st ${s.kind}"><h3>${esc(s.head)}</h3><p>${esc(s.body)}</p></article>`;
  return `<div class="bl-mast"><small>${esc(date)} · Week ${issue.week}</small><h1>The Beltway Ledger</h1><small>The trade paper of record for people who read Section L for fun</small></div>
    ${issue.lead ? `<article class="bl-lead ${issue.lead.kind}"><h2>${esc(issue.lead.head)}</h2><p>${esc(issue.lead.body)}</p></article>` : ''}<div class="bl-cols">${issue.briefs.map(st).join('')}</div>${cur ? `<p class="bl-foot">${L('beltwayledger.web/archive', 'Back issues')}</p>` : `<p class="bl-foot">${L('beltwayledger.web/archive', 'All back issues')} · ${L('beltwayledger.web', 'This week')}</p>`}`;
}
function ledgerSite(p: Page): Out {
  const S = G.S, arch = A.newsArchive();
  if (p.path.startsWith('issue/')) { const it = arch.find(x => String(x.week) === p.path.slice(6)); if (!it) return { title: 'Issue not found', body: empty('That issue is not in the archive', 'The archive keeps the last twelve weeks.', L('beltwayledger.web/archive', 'Back issues', 'wbtn')) }; return { title: `Week ${it.week} - The Beltway Ledger`, body: paper(it, 'Week ending ' + dayY(it.day)) }; }
  if (p.path === 'archive') return { title: 'Back issues - The Beltway Ledger', body: `<div class="bl-mast"><h1>Back issues</h1><small>The last twelve weeks</small></div>${arch.length ? `<ul class="bl-arch">${arch.map(it => `<li>${L(U('beltwayledger.web', 'issue/' + it.week), `<small>Week ${it.week} · ending ${dayY(it.day)}</small><b>${esc(it.lead?.head || 'A quiet week')}</b>`)}</li>`).join('')}</ul>` : empty('No back issues yet', 'The archive starts with this week. A new issue is filed every Monday.', L('beltwayledger.web', 'Read this week', 'wbtn'), 'M4 5h13v15H6a2 2 0 01-2-2zM7 9h7M7 12.5h7')}` };
  const n = A.weeklyNews();
  return { title: 'The Beltway Ledger', body: paper(n, dayY(S.day), true) };
}

// ---------- HireHarbor ----------
function harbor(p: Page): Out {
  const S = G.S, load = A.hiringLoad(), cap = A.hiringBandwidth();
  if (p.path === 'post') {
    const gaps = A.staffingGaps().slice(0, 12);
    return { title: 'Post a job - HireHarbor', body: `<div class="ws-hero"><div><h1>Post a job</h1><p class="ws-sub">A sponsored listing costs ${usd(BALANCE.people.reqBoardsMonthly)} a month and brings in ${BALANCE.people.reqBoards}x the applicants of a free one.</p></div></div>
      <section class="ws-card"><h2>Open seats on your contracts</h2>${gaps.length ? `<table class="ws-tbl"><thead><tr><th>Seat</th><th>Contract</th><th class="num">Market pay</th><th></th></tr></thead><tbody>${gaps.map(g => { const pay = A.marketPay(g.fn, 'mid', 'None'), has = S.reqs.some(r => r.fn === g.fn && r.forC === g.c.id); return `<tr><td><b>${esc(A.defaultTitle(g.fn, 'mid') || FUNCTIONS[g.fn].noun)}</b><small>${g.short} open</small></td><td>${esc(g.c.title)}</td><td class="num">${usd(pay)}</td><td class="num">${has ? chip('Posted', 'good') : X('qpost', g.fn + ',' + g.c.id, 'Post at market pay', 'sm pri')}</td></tr>`; }).join('')}</tbody></table>` : `<p class="ws-sub">${S.contracts.length ? 'Every seat on your contracts is filled.' : 'You have no contracts to staff yet.'}</p>`}</section>
      <section class="ws-card"><h2>Any other role</h2><p>Write the posting in Roster: pick the title, level, clearance, work mode and salary.</p><div class="ws-acts">${OPEN('hire', 'Open hiring in Roster', 'pri')}${L('paygrade.web', 'Check market pay first', 'wbtn ghost')}</div></section>` };
  }
  const rows = S.reqs.map(r => { const mk = A.marketPay(r.fn, r.level, r.clearance), rate = A.reqRate(r) * 7, known = r.applicants.filter(a => a.known).length, ratio = r.salary / mk;
    return `<tr><td><b>${esc(A.titleOf(r))}</b><small>${esc(LEVEL_TAG[r.level] || r.level)} · ${r.clearance === 'None' ? 'no clearance' : esc(r.clearance)} · ${esc(r.mode)} · open ${S.day - r.opened} days</small></td><td class="num">${usd(r.salary)}<small class="${ratio < 0.95 ? 'bad' : ratio > 1.05 ? 'good' : ''}">${Math.round(ratio * 100)}% of market</small></td><td>${chip(r.posting === 'boards' ? 'Sponsored' : r.posting === 'agency' ? 'Staffing agency' : 'Free listing', r.posting === 'free' ? '' : 'good')}</td><td class="num"><b>${r.applicants.length}</b><small>${known} screened · about ${rate >= 10 ? Math.round(rate) : rate.toFixed(1)} a week</small></td><td class="num">${r.posting === 'agency' ? '' : X('sponsor', r.id, r.posting === 'boards' ? 'Stop sponsoring' : 'Sponsor', 'sm')}${DO('reqclose', r.id, 'Close', 'sm ghost')}</td></tr>`; }).join('');
  return { title: 'HireHarbor', wide: true, body: `<div class="ws-hero"><div><h1>Your postings</h1><p class="ws-sub">${S.reqs.length} open posting${S.reqs.length === 1 ? '' : 's'}, ${S.reqs.reduce((a, r) => a + r.applicants.length, 0)} applicants waiting.</p></div><div class="ws-acts">${L('hireharbor.web/post', 'Post a job', 'wbtn pri')}${OPEN('hire', 'Review applicants in Roster')}</div></div>
    <div class="ws-stats">${stat('Hired in the last 30 days', String(load), `your team can onboard ${cap} a month`)}${stat('Recruiters', String(Math.round(A.wsCount('recruit') * 10) / 10), A.wsCount('recruit') >= 1 ? 'they screen and make offers' : 'you screen applicants yourself')}${stat('Company reputation', String(Math.round(S.rep)), 'better-known firms draw more applicants')}</div>
    ${S.reqs.length ? `<table class="ws-tbl"><thead><tr><th>Posting</th><th class="num">Salary</th><th>Listing</th><th class="num">Applicants</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : empty('No open postings', 'Post a job and applicants start arriving within days. Pay under the market and they arrive slowly; pay over it and they come faster.', L('hireharbor.web/post', 'Post a job', 'wbtn pri'), 'M15 12a4 4 0 100-8 4 4 0 000 8zM7 21c0-4 4-7 8-7s8 3 8 7zM5 8V5H3v3H0v2h3v3h2v-3h3V8z')}` };
}

// ---------- Rolodeck ----------
function personCard(c, met = true) {
  const why = met ? A.connectBlock(c.id) : '', m = met ? A.mutuals(c) : 0;
  return `<section class="ws-card rd-card ${met ? '' : 'locked'}">${av(c.name, 'lg')}<div class="rd-who">${met ? L(U('rolodeck.web', 'p/' + c.id), `<b>${esc(c.name)}</b>`) : `<b>${esc(c.name)}</b>`}<small>${esc(c.title)}</small><small>${esc(c.org)}</small>${met ? `<span class="rd-rel">${bar(c.rel)}<em>Relationship ${Math.round(c.rel)} · ${m} mutual connection${m === 1 ? '' : 's'}</em></span>` : `<em class="ws-unk">${c.kind === 'exec' ? 'You have not met. Partner executives turn up at networking events and industry days.' : 'You have not met. Research the office or go to its industry day first.'}</em>`}</div>
    ${met ? `<div class="rd-act">${X('connect', c.id, `Send a note ${costLine(A.CONNECT.e, A.CONNECT.h)}`, 'sm pri', !!why || busy(), why)}${why ? `<small class="ws-why">${esc(why)}</small>` : ''}</div>` : ''}</section>`;
}
function rolodeck(p: Page): Out {
  const S = G.S, met = A.contactsMet();
  if (p.path.startsWith('p/')) {
    const id = p.path.slice(2), c = id.startsWith('x:') ? (A.profileOf(id.slice(2)) ? A.execContact(id.slice(2)) : null) : (BUYERS.some(b => b.id === id.slice(2)) ? A.officeContact(id.slice(2)) : null);
    if (!c) return { title: 'Profile not found', body: empty('No such profile', 'They may have left the network.', L('rolodeck.web', 'Your network', 'wbtn')) };
    const isMet = c.kind === 'exec' ? c.rel > 0 : c.rel >= A.MET_REL, key = c.kind === 'exec' ? c.co : buyerOf(c.office).short, pr = c.kind === 'exec' ? A.profileOf(c.co) : null;
    const hist = S.log.filter(l => l.text.includes(key)).slice(0, 8);
    return { title: `${c.name} - Rolodeck`, body: `<p class="ws-crumb">${L('rolodeck.web', 'Your network')} / ${esc(c.name)}</p>${personCard(c, isMet)}
      <section class="ws-card"><h2>About</h2><p>${pr ? `${esc(pr.title)} at ${esc(c.org)} (${esc(pr.size)}). Works on ${esc(pr.focus.toLowerCase())}. Likes ${pr.likes === 'golf' ? 'a round of golf' : pr.likes === 'dinner' ? 'a long dinner' : 'a tight data call'} more than a sales pitch.` : `${esc(c.title)} at ${esc(c.org)}.`}</p><div class="ws-acts">${c.kind === 'exec' ? OPEN('partners', 'Open Partners in Beacon') : L(U('agencies.fed', 'a/' + buyerOf(c.office).agency), 'Their agency page', 'wbtn ghost')}</div></section>
      <section class="ws-card"><h2>Your history</h2>${isMet && hist.length ? `<ul class="ws-feed">${hist.map(l => `<li><time>${day(l.day)}</time><span>${esc(l.text)}</span></li>`).join('')}</ul>` : '<p class="ws-sub">Nothing on record yet.</p>'}</section>` };
  }
  if (p.path === 'execs') return { title: 'Partner executives - Rolodeck', body: `<div class="ws-hero"><div><h1>Partner executives</h1><p class="ws-sub">The people at large primes who decide which small businesses get a seat on the team.</p></div></div><div class="rd-grid">${PRIMES.map(co => A.execContact(co)).sort((a, b) => b.rel - a.rel).map(c => personCard(c, c.rel > 0)).join('')}</div>` };
  if (p.path === 'gov') { const gs = BUYERS.map(b => A.officeContact(b.id)).sort((a, b) => b.rel - a.rel); return { title: 'Customer contacts - Rolodeck', body: `<div class="ws-hero"><div><h1>Customer contacts</h1><p class="ws-sub">Your contact at each buying office. You have met ${gs.filter(c => c.rel >= A.MET_REL).length} of ${gs.length}.</p></div></div><div class="rd-grid">${gs.slice(0, 30).map(c => personCard(c, c.rel >= A.MET_REL)).join('')}</div>` }; }
  return { title: 'Rolodeck', body: `<div class="ws-hero"><div><h1>Your network</h1><p class="ws-sub">${met.length} ${met.length === 1 ? 'person' : 'people'} you have met. A short note keeps a relationship warm: a small nudge, once every ${A.CONNECT.every} days per person, ${A.CONNECT.perDay} notes a day at most.</p></div></div>
    ${met.length ? `<div class="rd-grid">${met.slice(0, 24).map(c => personCard(c)).join('')}</div>` : empty('Nobody in your network yet', 'People show up here once you have met them: partner executives from networking events, customer contacts once an office knows you (relationship 10 or more).', L('rolodeck.web/execs', 'Browse partner executives', 'wbtn') + L('agencies.fed', 'Find a buying office', 'wbtn ghost'), 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0')}` };
}

// ---------- Paygrade Almanac ----------
function paygrade(p: Page): Out {
  const S = G.S;
  if (p.path === 'mine') {
    const rows = S.employees.map(e => { const mk = A.marketPay(e.fn, e.level, e.clearance); return { e, mk, r: e.salary / mk }; }).sort((a, b) => a.r - b.r);
    const under = rows.filter(x => x.r < 0.95), gap = under.reduce((a, x) => a + (x.mk - x.e.salary), 0);
    return { title: 'Your payroll - Paygrade Almanac', wide: true, body: `<div class="ws-hero"><div><h1>Your payroll against the market</h1><p class="ws-sub">People paid well under the market are the ones recruiters at your rivals call first.</p></div></div>
      ${rows.length ? `<div class="ws-stats">${stat('Employees', String(rows.length))}${stat('Paid under 95% of market', String(under.length), under.length ? `${Math.round(under.length / rows.length * 100)}% of your staff` : 'nobody')}${stat('To bring them to market', short(gap), 'a year in salary')}${stat('Median', Math.round(rows[Math.floor(rows.length / 2)].r * 100) + '%', 'of market pay')}</div>
      <table class="ws-tbl"><thead><tr><th>Person</th><th>Title</th><th class="num">Salary</th><th class="num">Market</th><th class="num">Ratio</th></tr></thead><tbody>${rows.slice(0, 40).map(x => `<tr><td><b>${esc(x.e.name)}</b></td><td>${esc(A.titleOf(x.e))}<small>${x.e.clearance === 'None' ? '' : esc(x.e.clearance)}</small></td><td class="num">${usd(x.e.salary)}</td><td class="num">${usd(x.mk)}</td><td class="num"><b class="${x.r < 0.95 ? 'bad' : x.r > 1.05 ? 'good' : ''}">${Math.round(x.r * 100)}%</b></td></tr>`).join('')}</tbody></table>${rows.length > 40 ? `<p class="ws-sub">Showing the 40 lowest of ${rows.length}.</p>` : ''}<div class="ws-acts">${OPEN('team', 'Open the team in Roster')}</div>` : empty('No payroll to compare', 'Once you have employees, this page lines each salary up against the market for the same title, level and clearance.', L('paygrade.web', 'Browse pay by title', 'wbtn'), 'M4 20h16M7 20v-6M12 20V8M17 20V4')}` };
  }
  const dep = p.q.d || DEPARTMENTS[0].id, D = DEPARTMENTS.find(d => d.id === dep) || DEPARTMENTS[0], q = (p.q.q || '').toLowerCase();
  const list = POSITIONS.filter(x => q ? x.title.toLowerCase().includes(q) : D.fns.includes(x.fn)).slice(0, 80), LV = A.LEVEL_IDS;
  list.sort((a, b) => LV.indexOf(a.level) - LV.indexOf(b.level));
  return { title: 'Paygrade Almanac', wide: true, body: `<div class="ws-hero"><div><h1>Pay by title</h1><p class="ws-sub">What the market pays this year, by title and clearance. Post under it and applicants trickle in; post over it and they come quickly.</p></div><div class="ws-acts">${L('paygrade.web/mine', 'Compare your payroll', 'wbtn pri')}</div></div>
    <div class="ws-filters">${search('paygrade.web?q=', 'Search a job title', p.q.q || '')}${q ? '' : sel('d', dep, DEPARTMENTS.map(d => [d.id, d.name] as [string, string]), 'Department')}</div>
    ${list.length ? `<table class="ws-tbl"><thead><tr><th>Title</th><th>Level</th><th class="num">No clearance</th><th class="num">Secret</th><th class="num">TS/SCI</th></tr></thead><tbody>${list.map(x => `<tr><td><b>${esc(x.title)}</b><small>${esc(FUNCTIONS[x.fn].name)}</small></td><td>${esc(LEVEL_TAG[x.level] || x.level)}</td><td class="num">${usd(A.marketPay(x.fn, x.level, 'None'))}</td><td class="num">${usd(A.marketPay(x.fn, x.level, 'Secret'))}</td><td class="num">${usd(A.marketPay(x.fn, x.level, 'TS/SCI'))}</td></tr>`).join('')}</tbody></table>` : empty('No title matches', 'Try a shorter word, such as "recruiter" or "capture".', L('paygrade.web', 'Clear the search', 'wbtn'))}` };
}

// ---------- Tidal Basin Bank ----------
function bank(p: Page): Out {
  const S = G.S, lim = A.creditLimit(), drawn = Math.max(0, -S.cash), q = A.factorQuote();
  if (p.path === 'loans') return { title: 'Loans - Tidal Basin Bank', body: `<div class="ws-hero"><div><h1>Term loans</h1><p class="ws-sub">Borrow for growth instead of riding the credit line. Payments come out on the first of each month.</p></div></div>
    <section class="ws-card"><h2>Your loans</h2>${A.loanList().length ? `<table class="ws-tbl"><thead><tr><th>Loan</th><th class="num">Borrowed</th><th class="num">Still owed</th><th class="num">Monthly</th><th></th></tr></thead><tbody>${A.loanList().map(l => `<tr><td><b>${esc(l.name)}</b><small>${(l.rate * 100).toFixed(1)}%</small></td><td class="num">${usd(l.principal)}</td><td class="num">${usd(l.bal)}</td><td class="num">${usd(l.pay)}</td><td class="num">${DO('payoff', l.id, 'Pay off', 'sm', S.cash < l.bal)}</td></tr>`).join('')}</tbody></table>` : '<p class="ws-sub">You have no term loans.</p>'}</section>
    ${LOAN_TYPES.map(t => { const o = A.loanOffer(t.id); return `<section class="ws-card"><h2>${esc(t.name)}</h2><p>${esc(t.text)}</p><p class="ws-sub">${(t.rate * 100).toFixed(1)}% a year for ${t.months / 12} years</p>${o.why ? `<small class="ws-why">${esc(o.why)}</small>` : `<div class="ws-acts">${[0.25, 0.5, 1].map(f => Math.floor(o.max * f / 5000) * 5000).filter((v, i, a) => v >= 25000 && a.indexOf(v) === i).map(v => DO('loan', t.id + '|' + v, 'Borrow ' + short(v))).join('')}</div>`}</section>`; }).join('')}` };
  if (p.path === 'invoices') return { title: 'Invoices - Tidal Basin Bank', body: `<div class="ws-hero"><div><h1>Cash for your invoices</h1><p class="ws-sub">The government pays in 30 days. Our factoring desk pays today, for a fee.</p></div></div>
    <div class="ws-stats">${stat('Unpaid invoices', usd(S.ar))}${stat('Due in 7 days', usd((S.arq || []).filter(x => x.due <= S.day + 7).reduce((a, x) => a + x.amt, 0)))}${stat('Our offer today', q.face >= 1000 ? usd(q.face - q.fee) : '–', q.face >= 1000 ? `fee ${usd(q.fee)}, ${(q.fee / q.face * 100).toFixed(1)}% of face value` : 'nothing large enough to buy')}</div>
    ${q.face >= 1000 ? `<section class="ws-card"><h2>Sell ${q.n} invoice${q.n === 1 ? '' : 's'}</h2><p>You get ${usd(q.face - q.fee)} today. The agencies pay us instead of you. Cheaper than missing payroll, more expensive than the credit line.</p><div class="ws-acts">${DO('factor', '', `Sell them for ${short(q.face - q.fee)}`, 'pri')}${OPEN('books', 'See every invoice in Tally')}</div></section>` : empty('Nothing to sell', 'You have no unpaid invoices worth factoring. They build up as your contracts bill.', OPEN('books', 'Open Tally'), 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6')}` };
  const tx = S.ledger.filter(t => t.cash).slice(-8).reverse();
  return { title: 'Tidal Basin Bank', body: `<div class="ws-hero"><div><h1>Good ${S.hour < 12 ? 'morning' : S.hour < 18 ? 'afternoon' : 'evening'}, ${esc(S.player.name.split(' ')[0])}</h1><p class="ws-sub">${esc(S.player.company)} business banking</p></div></div>
    <div class="bk-accts"><section class="ws-card bk-a"><small>Operating account</small><b class="${S.cash < 0 ? 'bad' : ''}">${usd(Math.max(0, S.cash))}</b><span>Monthly costs run about ${short(A.burn())}</span></section>
      <section class="ws-card bk-a"><small>Line of credit</small><b class="${drawn ? 'bad' : ''}">${usd(drawn)} drawn</b><span>of ${short(lim)}${drawn ? ` · about ${usd(drawn * BALANCE.finance.creditInterestMonthly)} interest a month` : ''}</span>${bar(drawn, lim)}</section>
      <section class="ws-card bk-a"><small>Your personal account</small><b>${usd(A.personal())}</b><span>Separate from the company</span></section>
      <section class="ws-card bk-a"><small>Term loans</small><b>${usd(A.loanBalance())}</b><span>${A.loanList().length ? `${usd(A.loanPayments())} a month` : 'None'} · ${L('tidalbasin.bank/loans', 'Loans')}</span></section></div>
    <section class="ws-card"><h2>Pay yourself</h2><p>Move company cash to your personal account. It is an owner distribution, not an expense.</p><div class="ws-acts">${[1000, 5000, 25000, 100000].map(v => DO('payme', String(v), 'Transfer ' + short(v), '', S.cash < v)).join('')}</div></section>
    <section class="ws-card"><h2>Recent activity</h2>${tx.length ? `<table class="ws-tbl"><tbody>${tx.map(t => `<tr><td><small>${day(t.d)}</small></td><td>${esc(t.m || A.ACCOUNT_NAMES[t.a])}</td><td class="num"><b class="${t.cash < 0 ? '' : 'good'}">${t.cash < 0 ? '-' : '+'}${usd(Math.abs(t.cash))}</b></td></tr>`).join('')}</tbody></table>` : '<p class="ws-sub">No transactions yet.</p>'}<div class="ws-acts">${OPEN('books', 'Full statements in Tally')}${L('tidalbasin.bank/invoices', 'Sell invoices', 'wbtn ghost')}</div></section>` };
}

// ---------- Doorstep ----------
function doorstep(p: Page): Out {
  const m = A.myHome();
  return { title: 'Doorstep', wide: true, body: `<div class="ws-hero"><div><h1>Homes around Washington</h1><p class="ws-sub">Where you live sets how well you sleep and what guests think when you host. You live in ${esc(A.homeDef(m.id).name)}${m.own ? ', which you own' : ''}.</p></div><div class="ws-acts">${OPEN('homes', 'Open Homes', 'pri')}</div></div>
    <div class="ds-grid">${HOMES.map(h => { const cur = h.id === m.id, rent = A.homeQuote(h.id, 'rent'), buy = h.price ? A.homeQuote(h.id, 'buy') : null, pl = PLACES.find(x => x.name === h.place);
      return `<section class="ws-card ds-home ${cur ? 'cur' : ''}"><div class="ds-pic p${h.prestige}"><i></i>${cur ? chip('You live here', 'good') : ''}</div><div class="ds-in"><h2>${esc(h.name)}</h2><small>${esc(h.hood)} · ${esc(h.rooms)} · ${h.sqft.toLocaleString('en-US')} sq ft</small><p>${esc(h.blurb)}</p>
        <div class="ds-price"><span><b>${usd(h.rent)}</b> a month to rent</span>${buy ? `<span><b>${short(h.price)}</b> to buy · ${usd(buy.down)} down</span>` : '<span>Rent only</span>'}</div>
        <div class="ws-acts">${OPEN('homes', cur ? 'Manage in Homes' : 'Move here in Homes', cur ? 'ghost' : '')}${pl ? X('gps', pl.id, 'Directions', 'ghost') : ''}</div></div></section>`; }).join('')}</div>
    <section class="ws-card"><h2>Investment property</h2><p>Rentals and small office buildings are sold through realty offices in each city you fly to. ${A.holdings().length ? `You hold ${A.holdings().length} with ${usd(A.equity())} in equity.` : 'You hold none.'}</p><div class="ws-acts">${OPEN('me', 'See your holdings in Founder')}</div></section>` };
}

// ---------- Beltway Motors ----------
function motors(p: Page): Out {
  const S = G.S, gar = (S.garage || []).map(g => g.model), curM = S.car?.model, away = A.away();
  if (p.path === 'garage') return { title: 'Your garage - Beltway Motors', body: `<div class="ws-hero"><div><h1>Your garage</h1><p class="ws-sub">${gar.length ? `${gar.length} car${gar.length === 1 ? '' : 's'} bought here.` : 'Nothing bought here yet.'}</p></div></div>
    ${gar.length ? `<div class="bm-grid">${(S.garage || []).map(g => { const m = CAR_MODELS[g.model]; return `<section class="ws-card bm-car"><div class="bm-pic"><i style="--col:${esc(g.color)}"></i></div><h2>${esc(m?.name || g.model)}</h2><small>${g.model === curM ? 'You are driving this one' : 'In the garage'}</small></section>`; }).join('')}</div>` : empty('No cars from us yet', 'You drive the sedan you started with. When you want something else, see the inventory and come by the lot.', L('beltwaymotors.web', 'See the inventory', 'wbtn pri'), SITE_BY['beltwaymotors.web'].mark)}
    <div class="ws-acts">${X('gps', 'autoshop', 'Directions to the auto shop', 'ghost')}</div>` };
  return { title: 'Beltway Motors', wide: true, body: `<div class="ws-hero"><div><h1>On the lot this week</h1><p class="ws-sub">Prices are out the door. Buying happens in person: drive or walk to the lot in Arlington.</p></div><div class="ws-acts">${X('gps', 'dealer', 'Directions to the lot', 'pri', away, away ? 'You are out of town' : '')}</div></div>
    <div class="bm-grid">${Object.entries(CAR_MODELS).map(([id, m]: any) => `<section class="ws-card bm-car"><div class="bm-pic k-${id}"><i></i></div><h2>${esc(m.name)}</h2><b class="bm-price">${usd(m.price)}</b>${kv([['Top speed', `${Math.round(m.top * 5.2)} mph`], ['Pickup', m.accel >= 10 ? 'Quick' : m.accel >= 8 ? 'Brisk' : 'Relaxed'], ['Tank', `${A.TANK[id] || 14} gal`]])}${gar.includes(id) ? chip('In your garage', 'good') : A.personal() + Math.max(0, S.cash) >= m.price ? chip('Within reach') : chip(`${short(m.price - A.personal())} short personally`)}</section>`).join('')}</div>` };
}

// ---------- Brightpath Academy ----------
function brightpath(p: Page): Out {
  const S = G.S, fee = A.courseCost(), list = ACT.course.cost;
  if (p.path === 'team') { const xt = S.employees.filter(e => e.xtrain), D = BALANCE.delivery, days = Math.round(D.crossTrainDays * (A.hasAmenity('train') ? 0.5 : 1) * (1 - A.appBoost('train.speed')));
    return { title: 'For your team - Brightpath Academy', body: `<div class="ws-hero"><div><h1>Cross-training for your people</h1><p class="ws-sub">Teach someone a neighboring skill and they can fill a second kind of seat at ${Math.round(D.altFunctionCredit * 100)}% credit.</p></div></div>
      <div class="ws-stats">${stat('Price per person', usd(D.crossTrainCost))}${stat('Time to finish', `${days} days`, days < D.crossTrainDays ? `normally ${D.crossTrainDays}` : A.appOwned('skillshelf') ? '' : 'faster with a training classroom or SkillShelf')}${stat('In training now', String(xt.length))}</div>
      ${xt.length ? `<section class="ws-card"><h2>In class</h2><ul class="ws-list">${xt.map(e => `<li><b>${esc(e.name)}</b><small>${esc(FUNCTIONS[e.xtrain.fn].name)} · done ${day(e.xtrain.done)}</small></li>`).join('')}</ul></section>` : ''}
      ${S.employees.length ? `<section class="ws-card"><h2>Enroll someone</h2><p>Pick the person and the skill from their card in Roster.</p><div class="ws-acts">${OPEN('team', 'Open the team in Roster', 'pri')}</div></section>` : empty('Nobody to train yet', 'Cross-training is for employees. Hire first.', L('hireharbor.web', 'Open the job board', 'wbtn'), SITE_BY['brightpath.web'].mark)}` }; }
  if (p.path === 'creds') return { title: 'Credentials - Brightpath Academy', body: `<div class="ws-hero"><div><h1>Audit prep for company credentials</h1><p class="ws-sub">We run the consultants and the mock audits. You apply through the certification office.</p></div></div>${credRows()}<div class="ws-acts">${L('certify.fed/creds', 'Certification office', 'wbtn ghost')}</div>` };
  return { title: 'Brightpath Academy', body: `<div class="ws-hero"><div><h1>Courses for founders</h1><p class="ws-sub">Two hours online, ${usd(fee)} each${fee < list ? ` (list price ${usd(list)}, less with your SkillShelf library)` : ''}. Each course is worth about three days of learning on the job.</p></div></div>
    <div class="bp-grid">${Object.entries(SKILL_NAMES).map(([k, n]: any) => { const lv = S.player.skills[k], need = lv * BALANCE.xp.perLevel, xp = S.player.xp[k]; return `<section class="ws-card bp-c"><h2>${esc(n)}</h2><small>Your level: ${lv} of 10</small>${bar(lv >= 10 ? 1 : xp, lv >= 10 ? 1 : need)}<p>${{ bd: 'Capture, customer meetings and reading an agency.', prop: 'Compliance, win themes and writing to the evaluation criteria.', tech: 'Delivery methods and the tools your engineers use.', fin: 'Indirect rates, cash flow and pricing.', lead: 'Hiring, one-on-ones and running a team.' }[k]}</p><div class="ws-acts">${lv >= 10 ? chip('Mastered', 'good') : DO('course', k, `Take the course ${costLine(ACT.course.e, ACT.course.h, usd(fee))}`, 'pri', busy() || S.cash < fee)}</div></section>`; }).join('')}</div>
    <section class="ws-card"><h2>For your company</h2><p>${L('brightpath.web/team', 'Cross-training for your people')} · ${L('brightpath.web/creds', 'Audit prep for ISO, CMMC and CMMI')}</p></section>` };
}

// ---------- The Breakroom ----------
const HANDLES = ['cleared_and_tired', 'LPTA_survivor', 'section_m_enjoyer', 'badge_flipper', 'ffp_or_bust', 'recompete_ghost', 'pwin_is_a_feeling', 'tote_bag_baron', 'orals_coach_42', 'incumbent_tears', 'cage_code_kid', 'wrap_rate_wizard', 'page_limit_pat', 'gs13_step_never'];
function threads() {
  const S = G.S, co = S.player.company, wk = Math.floor((S.day - 1) / 7), out: { t: string; you: boolean; hot: number; posts: string[] }[] = [];
  const pick = (k: number) => HANDLES[(wk * 5 + k * 3 + S.seed) % HANDLES.length >>> 0] || HANDLES[k % HANDLES.length];
  const win = S.log.find(l => /^You won\b|won the/.test(l.text) && S.day - l.day <= 21), loss = S.log.find(l => /\blost\b.*\bto\b|not selected/i.test(l.text) && S.day - l.day <= 21);
  const n = S.employees.length, rep = Math.round(S.rep), top = [...A.rivals()].sort((a, b) => b.str - a.str)[0];
  if (win) out.push({ t: `Did ${co} really just win that?`, you: true, hot: 48 + rep, posts: [`Saw the award notice. ${co}. Anyone know them?`, rep >= 50 ? 'They have been everywhere this year. Good past performance, people stay.' : n < 10 ? `It is like ${n + 1} people and a founder who does not sleep.` : 'New-ish shop. Their proposals are clean, I will give them that.', 'Protest incoming in 3, 2, 1.', 'Nobody is protesting. The incumbent phoned it in and you all know it.'] });
  if (loss) out.push({ t: `${co} lost one this month`, you: true, hot: 30, posts: ['Heard they were sure about it too.', S.stats.wins > S.stats.losses ? 'They win more than they lose. It happens.' : 'Their win rate is not great. Capture starts before the RFP, people.', 'Debrief said "price was not the discriminator", which means price was the discriminator.'] });
  if (n >= 5) out.push({ t: `What is it like working at ${co}?`, you: true, hot: 20 + n / 4, posts: [(() => { const m = S.employees.reduce((a, e) => a + e.morale, 0) / n; return m >= 70 ? 'Honestly good. Leadership actually talks to you.' : m >= 50 ? 'Fine. A job. The work is real at least.' : 'Update your resume before you accept. That is all I will say.'; })(), S.stats.quits > n / 4 ? `They have lost ${S.stats.quits} people. Do the math.` : 'Low turnover for a shop that size.', S.office === 'home' ? 'No office. Your kitchen is the office.' : A.tidy() < 40 ? 'The kitchen. Do not ask about the kitchen.' : 'Office is decent. Someone cleans the fridge, which is rare.', (S.apps && Object.keys(S.apps.own || {}).length >= 8) ? 'They have a tool for everything. Twelve logins on day one.' : 'Timesheets by spreadsheet when I interviewed. Might have changed.'] });
  if (rep < 15) out.push({ t: `Never heard of ${co}`, you: true, hot: 8, posts: ['Saw the name on a sign-in sheet at an industry day.', 'Everybody starts somewhere. Ask me again in two years.'] });
  if (A.regLapsed()) out.push({ t: `${co} let their registration lapse??`, you: true, hot: 55, posts: ['Checked the registry. Expired.', 'That is a rite of passage. Usually you only do it once.'] });
  if (top) out.push({ t: `${top.name} is eating everyone's lunch at ${A.agency(top.focus).name}`, you: false, hot: 40, posts: [`${top.wins} awards and counting. Who is their capture lead?`, top.beatYou ? `They beat ${co} ${top.beatYou} time${top.beatYou === 1 ? '' : 's'} already.` : 'They bid everything and price to the floor.', 'Give it a year. A prime will buy them and then they will be slow like the rest of us.'] });
  const EVER = [['Unpopular opinion: the color team reviews are the product', ['Pink team said "needs more win themes." There were nine.', 'Gold team is just the CEO reading the executive summary out loud.', 'We skipped red team once. We do not talk about that bid.']], ['Recruiter asked if I had "a current poly and a passion for timesheets"', ['Say yes to one of those.', 'The passion is implied by the poly.']], ['Rate my wrap rate', ['If you have to ask, it is too high.', 'Mine is 2.1 and my CFO says that is "lean". We have a ping-pong table.']], ['Which industry day has the best coffee', ['None. That is the point. You are there to suffer near a program manager.', 'The one in the hotel ballroom, but you pay for it in parking.']], ['Is anyone actually using AI to write proposals', ['Yes. You can tell. Every volume now "leverages synergies to delight stakeholders".', 'It writes the first draft. A human still has to make it true.']]] as [string, string[]][];
  for (let i = 0; i < 3; i++) { const e = EVER[(wk + i * 2) % EVER.length]; if (!out.some(x => x.t === e[0])) out.push({ t: e[0], you: false, hot: 12 + ((wk * 7 + i * 13) % 20), posts: e[1] }); }
  return out.sort((a, b) => b.hot - a.hot).map((x, i) => ({ ...x, id: i, by: pick(i), who: x.posts.map((_, j) => pick(i * 4 + j + 1)) }));
}
function breakroom(p: Page): Out {
  const all = threads(), list = p.path === 'you' ? all.filter(t => t.you) : all;
  if (p.path.startsWith('t/')) { const t = all[+p.path.slice(2)]; if (!t) return { title: 'Thread gone', body: empty('This thread was removed', 'The moderators have a low tolerance for contract numbers posted in public.', L('breakroom.web', 'Hot threads', 'wbtn')) };
    return { title: t.t, body: `<p class="ws-crumb">${L('breakroom.web', 'Hot threads')}</p><h1 class="br-t">${esc(t.t)}</h1>${t.posts.map((x, j) => `<article class="br-post"><header>${av(t.who[j], 'sm')}<b>${esc(t.who[j])}</b><small>${j === 0 ? 'started the thread' : `reply ${j}`}</small></header><p>${esc(x)}</p></article>`).join('')}<p class="ws-sub br-lock">Posting is closed to accounts less than a year old. You can only read.</p>` }; }
  return { title: 'The Breakroom', body: `<div class="ws-hero"><div><h1>${p.path === 'you' ? `Threads about ${esc(G.S.player.company)}` : 'Hot threads'}</h1><p class="ws-sub">Anonymous, unverified and usually right about the kitchen.</p></div></div>
    ${list.length ? `<ul class="br-list">${list.map(t => `<li>${L(U('breakroom.web', 't/' + t.id), `<span class="br-hot">${Math.round(t.hot)}</span><span><b>${esc(t.t)}</b><small>${esc(t.by)} · ${t.posts.length - 1} repl${t.posts.length === 2 ? 'y' : 'ies'}${t.you ? ' · about you' : ''}</small></span>`)}</li>`).join('')}</ul>` : empty('Nobody is talking about you', 'That changes with your first win, your first loss or your fifth employee.', L('breakroom.web', 'Read the hot threads', 'wbtn'), SITE_BY['breakroom.web'].mark)}` };
}

// ---------- Forkful ----------
function forkful(p: Page): Out {
  const S = G.S, left = A.lunchLeft(), full = S.energy >= S.maxEnergy - 0.5;
  return { title: 'Forkful', body: `<div class="ws-hero fk-hero"><div><h1>Lunch at your desk</h1><p class="ws-sub">Fifteen minutes, no meeting moved. ${left ? `${left} deliver${left === 1 ? 'y' : 'ies'} left today.` : 'You have had both of today\'s deliveries.'} Your energy is ${Math.round(S.energy)} of ${S.maxEnergy}.</p></div></div>
    ${left ? '' : note('That is two today. We open again tomorrow morning.', 'warn')}${full && left ? note('Your energy is full. Order when you are running low.', '') : ''}
    <div class="fk-grid">${A.LUNCH.map(m => `<section class="ws-card fk-item"><div class="fk-pic f-${m.id}"><i></i></div><h2>${esc(m.name)}</h2><p>${esc(m.note)}</p><div class="fk-row"><span><b>${usd(m.cost + 3.99).replace(/\$(\d+)$/, '$$$1')}</b><small>${A.money(m.cost)} + ${A.money(3.99)} delivery</small></span><em>+${m.energy} energy</em></div>${X('lunch', m.id, `Order ${costLine(0, A.LUNCH_H)}`, 'pri', !left || full || busy() || A.personal() + S.cash < m.cost + 3.99)}</section>`).join('')}</div>
    <p class="ws-sub">Paid from your personal account, or by the company as a founder expense if that is short. A sit-down meal in town restores more.</p>` };
}

// ---------- Depot landing ----------
function depotSite(p: Page): Out {
  const own = A.ownedApps(), feat = APPS.filter(a => !A.appOwned(a.id) && !A.appBlock(a)).slice(0, 6);
  if (p.path.startsWith('app/')) { const a = A.APP_BY_ID[p.path.slice(4)]; if (a) return { title: `${a.name} - Depot`, body: `<p class="ws-crumb">${L('depot.web', 'Depot')}</p><section class="ws-card dp-one">${tile(a.glyph, a.c)}<div><h1>${esc(a.name)}</h1><small>${esc(a.maker)} · ${esc(A.priceLabel(a))}</small><p>${esc(a.does)}</p><div class="ws-acts"><button class="wbtn pri" data-os="open" data-v="depot:${a.id}">See it in Depot</button></div></div></section>` }; }
  return { title: 'Depot', body: `<div class="ws-hero"><div><h1>Downloads and subscriptions</h1><p class="ws-sub">Software for your people. A tool multiplies the team that uses it and does nothing without one. You have ${own.length} installed for ${usd(A.softwareMonthly())} a month.</p></div><div class="ws-acts">${OPEN('depot', 'Open Depot', 'pri')}</div></div>
    <div class="dp-grid">${(feat.length ? feat : APPS.slice(0, 6)).map(a => `<button class="ws-card dp-app" data-os="open" data-v="depot:${a.id}">${tile(a.glyph, a.c)}<span><b>${esc(a.name)}</b><small>${esc(A.priceLabel(a))}</small><em>${esc(a.does)}</em></span></button>`).join('')}</div>` };
}

const RENDER: Record<string, (p: Page) => Out> = { 'lantern.web': lantern, 'opportunities.fed': gateway, 'registry.fed': registry, 'awards.fed': awards, 'agencies.fed': agenciesSite, 'certify.fed': certify, 'statebid.web': statebid, 'beltwayledger.web': ledgerSite,
  'hireharbor.web': harbor, 'rolodeck.web': rolodeck, 'paygrade.web': paygrade, 'tidalbasin.bank': bank, 'doorstep.web': doorstep, 'beltwaymotors.web': motors, 'brightpath.web': brightpath, 'breakroom.web': breakroom, 'forkful.web': forkful, 'depot.web': depotSite };

// ---------- the browser window ----------
const FOOT: Record<string, string> = { 'opportunities.fed': 'Notices come from the offices that post them. Dates on forecasts are estimates.', 'awards.fed': 'Award data is reported by agencies and can run a month behind.', 'tidalbasin.bank': 'Member of nothing in particular. Deposits are as safe as your receivables.', 'forkful.web': 'Couriers are independent. So is the soup.', 'breakroom.web': 'Posts are the opinions of people who should be working.', 'beltwayledger.web': 'Filed every Monday.' };
function pageOf(w, url: string): { site: any; out: Out; p: Page } {
  const u = parseUrl(url), site = SITE_BY[u.host], p: Page = { ...u, url, w };
  if (!site) return { site: null, p, out: { title: 'Site not found', body: `<div class="ws-404">${ic('M12 3a9 9 0 110 18 9 9 0 010-18zM8.5 15.5c1-1.2 2.100-1.800 3.500-1.800s2.500.600 3.500 1.800M9 9.500h.01M15 9.500h.01'.replace(/(\.\d)00/g, '$1'))}<h1>Skiff cannot find ${esc(u.host || 'that site')}</h1><p>Check the address, or search for what you wanted.</p><div class="ws-acts">${L(U('lantern.web', 'search', { q: u.host.split('.')[0] }), 'Search Lantern', 'wbtn pri')}${L(HOME_URL, 'Home', 'wbtn ghost')}</div></div>` } };
  let out: Out; try { out = RENDER[site.host](p); } catch (e) { console.error(e); out = { title: site.name, body: empty('This page did not load', esc(e.message), L(site.host, 'Back to the front page', 'wbtn')) }; }
  return { site, out, p };
}
function chrome(site, p: Page, out: Out) {
  if (!site) return `<div class="ws ws-none">${out.body}</div>`;
  const id = site.host.split('.')[0], home = site.host === HOME_URL;
  const head = home ? '' : `${site.gov ? `<div class="ws-gov">${ic('M4 20h16M6 20V10M10 20V10M14 20V10M18 20V10M3 10l9-6 9 6z')}An official site of the federal government (the one in this game)</div>` : ''}
    <header class="ws-h"><button class="ws-logo" data-os="go" data-v="${site.host}"><i>${ic(site.mark)}</i><b>${esc(site.name)}</b></button><nav>${site.nav.map(([l, path]) => `<button class="${p.path === path || (path && p.path.startsWith(path + '/')) ? 'on' : ''}" data-os="go" data-v="${U(site.host, path)}">${l}</button>`).join('')}</nav></header>`;
  return `<div class="ws ws-${id} ${site.head === 'light' ? 'lt' : 'dk'} ${site.font === 'serif' ? 'serif' : ''}" style="--c:${site.c};--c2:${site.c2}">${head}<main class="ws-b ${out.wide ? 'wide' : ''}">${out.body}</main>${home ? '' : `<footer class="ws-f"><span>${esc(site.name)} · ${esc(site.host)}</span><span>${esc(FOOT[site.host] || '')}</span></footer>`}</div>`;
}
const NAV = { back: 'M15 5l-7 7 7 7', fwd: 'M9 5l7 7-7 7', reload: 'M20 11a8 8 0 10-2.300 5.700M20 4v7h-7'.replace(/(\.\d)00/g, '$1'), home: 'M3 11.5L12 4l9 7.5M5.5 10v10h13V10', star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z', lock: 'M7 11V8a5 5 0 0110 0v3M5 11h14v10H5z', plus: 'M12 5v14M5 12h14', x: 'M7 7l10 10M17 7L7 17' };
const favOf = (host: string, cls = '') => { const s = SITE_BY[host]; return s ? `<i class="wb-fav ${cls}" style="--c:${s.c};--c2:${s.c2}">${ic(s.mark)}</i>` : `<i class="wb-fav ${cls}" style="--c:#8a94a3;--c2:#fff">${ic('M12 3a9 9 0 110 18 9 9 0 010-18z')}</i>`; };
function webParts(w) {
  injectCss('os-web-css', WEB_CSS);
  if (w.sub.go) { const g = w.sub.go; delete w.sub.go; go(w, g); }
  const ts = tabs(w), t = cur(w), url = urlOf(t), { site, out, p } = pageOf(w, url), marks = A.bookmarks(), u = parseUrl(url), marked = marks.includes(u.host);
  t.title = out.title;
  const tabstrip = `<div class="wb-tabs" role="tablist">${ts.map((x, i) => { const h = parseUrl(urlOf(x)).host; return `<div class="wb-tab ${i === (w.sub.ti || 0) ? 'on' : ''}"><button role="tab" aria-selected="${i === (w.sub.ti || 0)}" data-os="wtab" data-v="${i}">${favOf(h)}<span>${esc(x.title || SITE_BY[h]?.name || 'New tab')}</span></button>${ts.length > 1 ? `<button class="wb-tx" data-os="wclose" data-v="${i}" aria-label="Close tab">${ic(NAV.x)}</button>` : ''}</div>`; }).join('')}${ts.length < 6 ? `<button class="wb-new" data-os="wnew" aria-label="New tab" title="New tab">${ic(NAV.plus)}</button>` : ''}</div>`;
  const nav = `<div class="wb-nav"><button data-os="wback" ${t.i > 0 ? '' : 'disabled'} aria-label="Back" title="Back">${ic(NAV.back)}</button><button data-os="wfwd" ${t.i < t.h.length - 1 ? '' : 'disabled'} aria-label="Forward" title="Forward">${ic(NAV.fwd)}</button><button data-os="wreload" aria-label="Reload" title="Reload">${ic(NAV.reload)}</button><button data-os="go" data-v="${HOME_URL}" aria-label="Home" title="Home">${ic(NAV.home)}</button>
    <label class="wb-addr">${site ? ic(NAV.lock) : ic('M12 3a9 9 0 110 18 9 9 0 010-18zM12 8v5M12 16h.01')}<input class="wb-url" data-wb-enter="" value="${esc(url)}" aria-label="Address" autocomplete="off" spellcheck="false"></label>
    <button class="wb-star ${marked ? 'on' : ''}" data-os="wmark" data-v="${esc(u.host)}" ${site && u.host !== HOME_URL ? '' : 'disabled'} aria-label="${marked ? 'Remove bookmark' : 'Bookmark this site'}" title="${marked ? 'Remove bookmark' : 'Bookmark this site'}">${ic(NAV.star)}</button></div>`;
  const bm = `<div class="wb-marks">${marks.map(h => SITE_BY[h] ? `<button data-os="go" data-v="${h}" class="${u.host === h ? 'on' : ''}">${favOf(h)}<span>${esc(SITE_BY[h].name)}</span></button>` : '').join('') || '<small>Star a site to pin it here.</small>'}</div>`;
  return { tool: tabstrip + nav + bm, main: `<div class="wb-page" data-keep="pg:${esc(url)}:${w.sub.ti || 0}">${chrome(site, p, out)}</div>`, cls: 'fill', sub: out.title };
}
function webCmd(w, c: string, v: string, el: HTMLElement) {
  const S = G.S, t = cur(w);
  switch (c) {
    case 'go': go(w, v); return true;
    case 'wback': if (t.i > 0) { t.i--; w.scrollTop = true; } return true;
    case 'wfwd': if (t.i < t.h.length - 1) { t.i++; w.scrollTop = true; } return true;
    case 'wreload': w.scrollTop = true; return true;
    case 'wtab': w.sub.ti = +v; return true;
    case 'wnew': tabs(w).push({ h: [HOME_URL], i: 0 }); w.sub.ti = tabs(w).length - 1; return true;
    case 'wclose': { const ts = tabs(w); if (ts.length > 1) { ts.splice(+v, 1); if ((w.sub.ti || 0) >= +v) w.sub.ti = Math.max(0, (w.sub.ti || 0) - 1); } return true; }
    case 'wmark': A.toggleBookmark(v); return true;
    case 'wsearch': { const i = el.parentElement.querySelector('input') as HTMLInputElement; if (i) go(w, i.dataset.wbEnter + encodeURIComponent(i.value.trim())); return true; }
    case 'wf': { const p = parseUrl(urlOf(t)); p.q[el.dataset.k] = v; go(w, U(p.host, p.path, p.q), true); return true; }
    case 'wx': {
      const i = v.indexOf('|'), cmd = i < 0 ? v : v.slice(0, i), arg = i < 0 ? '' : v.slice(i + 1);
      if (cmd === 'renew') return run(A.renewReg());
      if (cmd === 'lookup') return run(A.awardLookup(arg));
      if (cmd === 'connect') return run(A.connect(arg));
      if (cmd === 'lunch') return run(A.orderLunch(arg));
      if (cmd === 'gps') { UI.gpsTo && UI.gpsTo(arg); return true; }
      if (cmd === 'sponsor') { const r = S.reqs.find(x => x.id === arg); if (r) { r.posting = r.posting === 'boards' ? 'free' : 'boards'; A.log(r.posting === 'boards' ? `You sponsored the ${A.titleOf(r)} listing on HireHarbor: ${A.money(BALANCE.people.reqBoardsMonthly)} a month.` : `You stopped sponsoring the ${A.titleOf(r)} listing.`); } return run(''); }
      if (cmd === 'qpost') { const [fn, cid] = arg.split(','); const r = A.openReq({ fn, level: 'mid', clearance: 'None', mode: 'remote', salary: A.marketPay(fn, 'mid', 'None'), posting: 'boards' }); if (r) r.forC = cid; return run(''); }
      return false;
    }
  }
  return false;
}
/** Enter in the address bar or a site search box. */
function onKey(ev: KeyboardEvent) {
  const t = ev.target as HTMLInputElement; if (ev.key !== 'Enter' || !t || !t.dataset || t.dataset.wbEnter == null) return;
  const el = t.closest('.osw') as HTMLElement, w = el && (window as any).__os?.OS.wins.get(el.dataset.w); if (!w) return;
  ev.preventDefault(); ev.stopPropagation();
  go(w, t.classList.contains('wb-url') ? t.value : t.dataset.wbEnter + encodeURIComponent(t.value.trim()));
  t.blur(); UI.osRender && UI.osRender(false);
}
if (typeof document !== 'undefined') document.addEventListener('keydown', onKey, true);

export const WEB_APP = { id: 'web', name: 'Skiff', what: 'Web browser', glyph: 'M3 15.500c3 2.500 6 3.500 9 3.500s6-1 9-3.500L18.500 9h-13zM12 9V3.500l5 5.500M5 19.500c2.300 1 4.700 1.500 7 1.500s4.700-.500 7-1.500'.replace(/(\.\d)00/g, '$1'), c: ['#2aa7c9', '#135a86'], w: 1180, h: 780, grp: 'Work', render: webParts, cmd: webCmd, link: (rest: string) => ({ go: rest }) };
