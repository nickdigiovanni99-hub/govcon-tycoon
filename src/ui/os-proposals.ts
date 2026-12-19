// @ts-nocheck
// Proposals on GovOS: the proposal workspace in Quill, the price sheet in Tabula, and the Proposals hub in
// Bindery (Active proposals, Submitted proposals, Boilerplate, Metrics, Lessons learned).
// The sim side is sim/propwork.ts (pages, price sheet, library, record of bids) and sim/roles.ts (crews).
// Company actions go through the same data-act buttons the desk and phone use (propAct below); window-only
// state (which tab, which panel is open) uses data-os commands.
import * as A from '../api';
import { UI } from './hooks';
import { esc, ic, GL, APP_BY, propText, capStatement, sheetHTML } from './os-apps';
import { leadSel } from './desk';
import { openPageTyping } from './minigames';
const { G, money, moneyShort, dateLabel, clockLabel, buyer, agency } = A as any;

const day = d => dateLabel(d, { month: 'short', day: 'numeric' });
const cap = (s: string) => s ? s[0].toUpperCase() + s.slice(1) : s;
const hue = (s: string) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360; };
const initials = (n: string) => String(n).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const av = (name: string, cls = '') => `<span class="oav ${cls}" style="--h:${hue(name)}">${esc(initials(name))}</span>`;
const chanceCls = c => c >= 40 ? 'good' : c >= 15 ? 'mid' : 'bad';
const qCls = q => q >= 65 ? 'good' : q >= 45 ? 'mid' : 'bad';
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const usd0 = v => (v < 0 ? '-$' : '$') + Math.round(Math.abs(v)).toLocaleString('en-US');
const DOMAIN: Record<string, string> = { swe: 'Software', cyber: 'Cybersecurity', data: 'Data and AI', pm: 'Program management', ba: 'Business analysis', itops: 'IT operations' };
const PLUS = 'M12 5v14M5 12h14', XIC = 'M6 6l12 12M18 6L6 18', LIB = 'M4 5h4v14H4zM10 5h4v14h-4zM16.5 6.5l3.5-1 3 12-3.5 1z', CHART = 'M4 20V10M10 20V4M16 20v-7M22 20H2';
const FX_TEXT: Record<string, string> = { 'p.write': 'writes pages', 'p.qual': 'quality', 'p.tech': 'technical volume', 'p.edit': 'edits your pages', 'p.present': 'graphics', 'p.price': 'cost volume', 'p.comply': 'compliance', 'p.sched': 'schedule', 'p.mentor': 'coaching' };
const addsOf = role => Object.keys(role.fx).filter(k => FX_TEXT[k] && role.fx[k] > 0).sort((a, b) => (a === 'p.write' ? 1 : 0) - (b === 'p.write' ? 1 : 0)).map(k => FX_TEXT[k]).join(', ');
const valOf = o => o.tier === 'vehicle' ? 'Contract vehicle' : A.valueLabel(o.value, o.months);
const daysLeft = p => p.opp.due - G.S.day;
const dueText = d => d > 1 ? `${d} days left` : d === 1 ? 'Due tomorrow' : d === 0 ? 'Due today' : 'Past due';

// ---------- actions shared with the desk and the phone ----------
/** Proposal buttons (data-act). Returns true when handled. The desk's click handler calls this first. */
export function propAct(a: string, id: string, b?: HTMLElement): boolean {
  css();
  switch (a) {
    case 'write': openPageTyping(id); return true;
    case 'qdraft': { const r = A.doAction('writeProp', id); if (r) A.toast(r, 'bad'); return true; }
    case 'crewadd': { const [pid, eid] = id.split('|'); const r = A.pinCrew(pid, eid); if (r) A.toast(r, 'bad'); A.changed(); return true; }
    case 'crewrm': { const [pid, eid] = id.split('|'); const r = A.unpinCrew(pid, eid); if (r) A.toast(r, 'bad'); A.changed(); return true; }
  }
  return false;
}
/** The write buttons for the desk and phone proposal list: type a page, or draft it quickly. */
export function deskPagesHTML(p) {
  const S = G.S, n = A.pageCount(p), done = A.pagesDone(p), c = A.pageCost(p), left = n - done, why = left > 0 ? A.pageBlock(p) : '';
  const tiles = A.pagesOf(p).map((g, i) => `<span class="dpg" title="${esc(pageTitle(g, i))}">${i + 1}<small>${g.q}</small></span>`).join('') + Array.from({ length: left }, (_, i) => `<span class="dpg todo">${done + i + 1}</span>`).join('');
  return `<div class="dpages"><label class="lbl">Pages ${done} of ${n} written</label><div class="dpgrow">${tiles}</div>
    ${left > 0 ? `<div class="acts"><button class="btn pri" data-act="write" data-id="${p.id}" ${why ? 'disabled' : ''}>Type page ${done + 1} <small>${c.e} energy · ${c.h}h</small></button> <button class="btn" data-act="qdraft" data-id="${p.id}" ${why ? 'disabled' : ''}>Draft this page quickly <small>quality ${Math.round(A.pageQuality(p).raw())}</small></button></div><p class="sub">${why ? esc(why) : 'Typing a page yourself: fewer typos make a better page. A quick draft needs no typing and gives a plain page. Staff on the crew write pages on their own.'}</p>` : '<p class="sub">Every page is written. Submit it.</p>'}</div>`;
}
const pageTitle = (g, i) => `Page ${i + 1}: ${g.k === 'old' ? 'earlier draft' : 'written by ' + (g.by === 'you' ? 'you' : g.n)}${g.k === 'quick' ? ' (quick draft)' : g.k === 'typed' ? ` (${g.acc}% accuracy)` : ''}, quality ${g.q}${g.ed ? `, edited by ${g.ed}` : ''}`;

// ---------- Quill ----------
const ring = (v: number) => `<i class="qring" style="--p:${Math.round(v)}"></i>`;
function quillSide(w, doc) {
  const S = G.S, drafts = S.props.filter(p => !p.submitted).sort((a, b) => a.opp.due - b.opp.due), subs = S.props.filter(p => p.submitted);
  const item = p => `<button class="oside-i qd ${doc === p.id ? 'on' : ''}" data-os="doc" data-v="${p.id}">${p.submitted ? ic(GL.check) : ring(p.progress)}<span><b>${esc(p.opp.title)}</b><small>${p.submitted ? 'Decision ' + day(p.awardDay) : `${dueText(daysLeft(p))} · ${A.pagesDone(p)} of ${A.pageCount(p)} pages`}</small></span></button>`;
  const L = A.lib(), nb = L.items.filter(x => x.k === 'bp').length, nm = L.items.length - nb;
  return `<p class="oside-h">Active proposals</p>${drafts.map(item).join('') || '<p class="oside-e">None in writing. Pick an RFP in Beacon and choose Start the proposal.</p>'}
    ${subs.length ? `<p class="oside-h">Waiting on a decision</p>${subs.map(item).join('')}` : ''}
    ${A.protestable().length ? `<p class="oside-h">Protest an award</p>${A.protestable().map(x => `<div class="q-prot"><b>${esc(x.p.opp.title)}</b><small>Went to ${esc(x.rival)}. File by ${day(x.until)}. ${A.money(A.PROTEST_COST)} in legal fees, about 1 in 6 sustained.</small><button class="btn sm" data-act="protest" data-id="${x.p.id}">File a GAO protest</button></div>`).join('')}` : ''}
    <p class="oside-h">Proposals hub</p>
    <button class="oside-i" data-os="hub" data-v="sub">${ic(GL.folder)}<span>Submitted</span>${cntB(A.propLog().length)}</button>
    <button class="oside-i" data-os="hub" data-v="bp">${ic(LIB)}<span>Boilerplate</span>${cntB(nb)}</button>
    <button class="oside-i" data-os="hub" data-v="mx">${ic(CHART)}<span>Metrics</span>${cntB(nm)}</button>
    <p class="oside-h">Other documents</p><button class="oside-i qd ${doc === 'cap' ? 'on' : ''}" data-os="doc" data-v="cap">${ic(GL.doc)}<span><b>Capability statement</b><small>One page</small></span></button>`;
}
const cntB = (n: number) => n ? `<b class="ocnt">${n > 99 ? '99+' : n}</b>` : '';
export function quillParts(w) {
  css();
  const S = G.S, drafts = S.props.filter(p => !p.submitted).sort((a, b) => a.opp.due - b.opp.due), subs = S.props.filter(p => p.submitted);
  let doc = w.sub.doc; if (doc !== 'cap' && !S.props.some(p => p.id === doc)) doc = drafts[0]?.id || subs[0]?.id || (S.props.length ? 'cap' : 'none');
  w.sub.doc = doc;
  const side = quillSide(w, doc);
  if (doc === 'none') return { side, tool: `<span class="q-file">${ic(GL.quill)}<b>Proposals</b><small>Nothing in writing</small></span>`, main: `<div class="q-desk">${startHere()}</div>`, cls: 'fill', sub: 'Proposals' };
  if (doc === 'cap') return { side, tool: `<span class="q-file">${ic(GL.quill)}<b>Capability statement</b><small>Read only. Updates itself from your company record.</small></span><span class="osp"></span><button class="obtn" data-os="open" data-v="caps">Capabilities</button><button class="obtn" data-os="open" data-v="creds">Certifications</button>`, main: `<div class="q-desk"><article class="q-page">${capStatement()}</article></div>`, cls: 'fill', sub: 'Capability statement', foot: `<span>Page 1 of 1</span><span>${esc(S.player.company)}</span>` };
  const p = S.props.find(x => x.id === doc), o = p.opp, ch = A.winChance(o, p), view = p.submitted ? 'doc' : (w.sub.view === 'doc' ? 'doc' : 'work');
  A.requality(p);
  const seg = p.submitted ? '' : `<div class="oseg"><button class="${view === 'work' ? 'on' : ''}" data-os="view" data-v="work">Workspace</button><button class="${view === 'doc' ? 'on' : ''}" data-os="view" data-v="doc">Document</button></div>`;
  const tool = `<span class="q-file">${ic(GL.quill)}<b>${esc(o.title)}</b><small>${p.submitted ? `Submitted${p.orals && A.oralsOpen(p) ? ' · orals open' : ''}` : view === 'work' ? 'Everything for this bid, top to bottom' : 'The draft, page by page'}</small></span><span class="osp"></span>${p.submitted && p.orals && A.oralsOpen(p) ? `<button class="btn gold sm" data-act="mg" data-id="pitch">Present orals</button>` : ''}${seg}<button class="obtn" data-os="hub" data-v="${p.submitted ? 'sub' : 'act'}">${ic(GL.folder)}All proposals</button>`;
  const n = A.pageCount(p), done = A.pagesDone(p), d = daysLeft(p);
  const foot = `<span>Pages <b>${done} of ${n}</b></span><span>Quality <b>${p.quality}</b>/100</span><span>Win chance <b class="${chanceCls(p.submitted ? p.chance : ch)}">${p.submitted ? p.chance : ch}%</b></span>${p.submitted ? `<span>Decision around ${day(p.awardDay)}</span>` : `<span class="${d <= 3 ? 'bad' : ''}">${dueText(d)}</span>`}`;
  return { side, tool, main: view === 'work' ? workspace(w, p) : docView(p), cls: 'fill', sub: o.title, foot };
}
function startHere() {
  const S = G.S, rfps = S.opps.filter(o => o.stage === 'rfp' && !A.canBid(o)).sort((a, b) => A.winChance(b, null) - A.winChance(a, null)).slice(0, 4);
  return `<div class="prw"><div class="prw-in"><section class="prw-card prw-empty">${ic(GL.quill)}<h2>No proposal in writing</h2>
    <p>A proposal starts from an RFP. ${rfps.length ? 'These are open right now. Start one and it opens here.' : 'Nothing is open for bids right now. Scan SAM or work your pursuits in Beacon until an RFP drops.'}</p>
    ${rfps.map(o => `<div class="prw-rfp"><span><b>${esc(o.title)}</b><small>${esc(buyer(o.office)?.short || '')} · ${valOf(o)} · due ${day(o.due)} · ${A.winChance(o, null)}% win chance today</small></span><button class="btn pri sm" data-act="pursue" data-id="${o.id}">Start the proposal</button></div>`).join('')}
    <div class="acts"><button class="obtn" data-os="open" data-v="pipe">${ic(GL.crm)}Open the pipeline in Beacon</button></div></section></div></div>`;
}
/** The one screen for a proposal: due date, pages and the next action, crew, reviews, price, library, win chance, submit. */
function workspace(w, p) {
  const S = G.S, o = p.opp, ch = A.winChance(o, p), d = daysLeft(p), n = A.pageCount(p), pg = A.pagesOf(p), done = pg.length, left = n - done, busy = !!S.busy;
  const t = A.propTeam(p, true), c = A.pageCost(p), partial = A.pagePartial(p), why = left > 0 ? A.pageBlock(p) : '';
  const small = o.tier === 'micro' || o.tier === 'vehicle';
  // 1. header
  const head = `<header class="prw-head"><div class="prw-t"><small>${esc(buyer(o.office)?.name || '')} · ${esc(A.BALANCE.tiers[o.tier]?.name || '')} · ${valOf(o)}</small><h1>${esc(o.title)}</h1></div>
    <div class="prw-due ${d <= 3 ? 'bad' : d <= 7 ? 'mid' : ''}"><b>${Math.max(0, d)}</b><span>${d === 1 ? 'day left' : 'days left'}</span><small>Due ${dateLabel(o.due, { weekday: 'short', month: 'short', day: 'numeric' })}</small></div>
    <div class="prw-ch ${chanceCls(ch)}"><b>${ch}%</b><span>win chance</span><small>Quality ${p.quality} of 100</small></div></header>`;
  // 2. pages
  const tiles = Array.from({ length: n }, (_, i) => {
    const g = pg[i];
    if (g) return `<div class="prw-pg done ${qCls(g.q)}" title="${esc(pageTitle(g, i))}"><i>${i + 1}</i><b>${g.q}</b><span>${g.by === 'you' ? 'You' : g.k === 'old' ? 'Earlier' : esc(String(g.n).split(' ')[0])}</span>${g.ed ? `<em title="Edited by ${esc(g.ed)}">${ic(GL.check)}Edited</em>` : g.k === 'quick' ? '<em class="q">Quick draft</em>' : g.k === 'typed' ? `<em class="q">${g.acc}% clean</em>` : ''}</div>`;
    if (i === done) return `<div class="prw-pg next" style="--f:${Math.round(partial * 100)}%"><i>${i + 1}</i><b>${partial > 0.02 ? Math.round(partial * 100) + '%' : 'Next'}</b><span>${partial > 0.02 ? 'In progress' : 'Not written'}</span></div>`;
    return `<div class="prw-pg todo"><i>${i + 1}</i></div>`;
  }).join('');
  const eta = t.perDay > 0 ? Math.ceil((100 - p.progress) / t.perDay) : Infinity;
  const crewLine = left <= 0 ? '' : t.perDay > 0 ? `Your crew writes about ${(t.perDay / 100 * n).toFixed(1)} page${t.perDay / 100 * n >= 1.05 || t.perDay / 100 * n < 0.95 ? 's' : ''} a day${eta <= d ? `, so it will be done in about ${plural(eta, 'day')} without you` : `. At that pace it needs ${plural(eta, 'day')} and you have ${Math.max(0, d)}: write pages yourself or add people`}.` : 'Nobody on your staff is writing this one. Each page is yours to write, or add someone to the crew below.';
  const next = left > 0
    ? `<div class="prw-next"><button class="prw-big" data-act="write" data-id="${p.id}" ${why ? 'disabled' : ''}>${ic(GL.quill)}<span><b>Type page ${done + 1} of ${n}</b><small>${c.e} energy · ${c.h} h · fewer typos, better page</small></span></button>
        <button class="prw-alt" data-act="qdraft" data-id="${p.id}" ${why ? 'disabled' : ''}><b>Draft this page quickly</b><small>No typing · quality ${Math.round(A.pageQuality(p).raw())}</small></button></div>
       <p class="prw-hint ${why ? 'warn' : ''}">${why ? esc(why) + ' ' : ''}${esc(crewLine)}</p>`
    : `<div class="prw-next"><button class="prw-big gold" data-act="submit" data-id="${p.id}">${ic(GL.check)}<span><b>Submit the proposal</b><small>Every page is written · ${ch}% win chance</small></span></button></div>
       <p class="prw-hint">${reviewHint(p) || 'Check the price below, then submit. It also goes out on its own on the due date.'}</p>`;
  const secPages = card(1, 'Pages', `${done} of ${n} written`, `<div class="prw-pages">${tiles}</div>${next}`);
  // 3. crew
  const secCrew = card(2, 'Crew', t.members.length ? `${t.members.length === 1 ? '1 person' : t.members.length + ' people'} on it` : 'Just you', crewHTML(w, p, t));
  // 4. reviews
  const rvBtn = (k, r) => { const isDone = (p.reviews || []).includes(k), ready = A.reviewReady(p, k); return `<button class="prw-rv rv-${k} ${isDone ? 'done' : ''}" data-act="review" data-id="${p.id}|${k}" ${isDone || !ready || busy ? 'disabled' : ''} title="${esc(r.blurb)}"><b>${isDone ? ic(GL.check) : ''}${r.name}</b><small>${isDone ? `Done · +${r.win} win chance` : !ready ? `Opens at ${Math.ceil(r.at / 100 * n)} of ${n} pages` : `${A.BALANCE.actions.review.e} energy · ${A.BALANCE.actions.review.h} h · +${r.win} win chance`}</small></button>`; };
  const qaDone = !!p.qa;
  const secRev = small ? '' : card(3, 'Reviews', `${(p.reviews || []).length} of 3 done`, `<div class="prw-rvs"><button class="prw-rv rv-qa ${qaDone ? 'done' : ''}" data-act="qa" data-id="${p.id}" ${!A.qaReady(p) || busy ? 'disabled' : ''} title="Ask the contracting officer questions about the RFP"><b>${qaDone ? ic(GL.check) : ''}RFP questions</b><small>${qaDone ? 'Asked · +1 win chance' : A.qaReady(p) ? `${A.BALANCE.actions.qa.e} energy · ${A.BALANCE.actions.qa.h} h · shows how it is scored` : 'Questions period closed'}</small></button>${Object.entries(A.REVIEWS).map(([k, r]) => rvBtn(k, r)).join('')}</div>
    <p class="prw-hint ${A.complianceRisk(p) ? 'warn' : ''}">${A.complianceRisk(p) ? `No pink team yet: about ${Math.round(A.complianceRisk(p) * 100)}% of big bids without one are rejected as non-compliant before scoring. ` : ''}${(t.stats['p.comply'] || 0) >= 0.45 ? 'Your crew runs each review on its own when the pages are ready.' : 'You run these yourself. A proposal manager or coordinator on the crew runs them for you.'}</p>`);
  // 5. price
  const secPrice = o.tier === 'vehicle' ? '' : card(small ? 3 : 4, 'Price', priceLabel(p), priceChips(p) + `<div class="prw-row"><p class="prw-hint">${priceHint(p)}</p>${o.tier === 'micro' ? '' : `<button class="obtn" data-os="open" data-v="grid:p:${p.id}">${ic(GL.grid)}Open price sheet</button>`}</div>`);
  // 6. library
  const lf = A.libFor(o), cap20 = A.BALANCE.proposal.libraryMax, top = lf.matches.filter(m => m.v >= 0.2).slice(0, w.sub.libAll ? 12 : 4);
  let k = (small ? 3 : 4) + (o.tier === 'vehicle' ? 0 : 1);
  const secLib = card(k++, 'Library matches', lf.bonus >= 0.5 ? `+${lf.bonus.toFixed(0)} quality` : 'Nothing yet', lf.matches.length ? `
    <div class="prw-libsum"><span class="obar"><i style="width:${Math.min(100, lf.bonus / cap20 * 100)}%"></i></span><p><b>+${lf.bonus.toFixed(1)} quality</b> on this bid from ${plural(lf.matches.length, 'library item')} (the most a library can add is ${cap20}). That is about +${(lf.bonus * A.BALANCE.win.qualityWeight).toFixed(1)} win chance, and your pages take ${Math.round((1 - 1 / (1 + 0.3 * lf.bonus / cap20)) * 100)}% less time.</p></div>
    ${top.map(m => libRow(m.it, m)).join('')}
    <div class="prw-row"><p class="prw-hint">Items from the same agency, service area and size count the most. Fresh items count in full; they fade after a year unless you reuse them.</p>${lf.matches.length > 4 ? `<button class="obtn" data-os="pwtog" data-v="libAll">${w.sub.libAll ? 'Show fewer' : `Show more`}</button>` : ''}<button class="obtn" data-os="hub" data-v="bp">${ic(LIB)}Open the library</button></div>`
    : `<p class="prw-hint">Your library is empty. Every proposal you submit with quality 40 or better files its best sections as boilerplate, and good months on contracts become metrics you can cite. Both raise the quality of later bids.</p>`);
  // 7. win chance
  const bd = A.winBreakdown(o, p), parts = bd.parts.slice().sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  const fmt = v => (v > 0 ? '+' : '') + (Math.abs(v) < 10 ? v.toFixed(1).replace(/\.0$/, '') : Math.round(v));
  const shown = w.sub.wcAll ? bd.parts : parts.slice(0, 6);
  const pgAvg = pg.length ? pg.reduce((a, g) => a + g.q, 0) / pg.length : 0;
  const secWin = card(k++, 'Win chance', `${ch}%`, `<p class="prw-hint">Quality ${p.quality} = ${pg.length ? `pages averaging ${Math.round(pgAvg)}` : 'a starting point from capture work'}${pg.length && lf.bonus >= 0.5 ? ` plus ${lf.bonus.toFixed(0)} from the library` : ''}${pg.length ? (() => { const mk = A.mktPropBoost(o); return mk.total >= 0.5 ? ` plus ${mk.total.toFixed(0)} from marketing (<span title="${esc(mk.parts.map(x => x[0] + ' +' + x[1]).join(', '))}">${esc(mk.parts.map(x => x[0].toLowerCase()).slice(0, 2).join(', '))}</span>)` : ''; })() : ''}. ${w.sub.wcAll ? 'Every factor, in order:' : 'The six factors that move this bid the most:'}</p>
    <div class="prw-bd">${shown.map(x => `<div class="${x.value < 0 ? 'neg' : ''}"><span>${esc(x.label)}</span><b>${x.kind === 'mul' ? '×' + x.value.toFixed(2) : fmt(x.value)}</b></div>`).join('')}<div class="tot"><span>Win chance (kept between 1 and 90)</span><b>${ch}%</b></div></div>
    ${bd.parts.length > 6 ? `<div class="prw-row"><span></span><button class="obtn" data-os="pwtog" data-v="wcAll">${w.sub.wcAll ? 'Show the top six' : `Show all ${bd.parts.length} factors`}</button></div>` : ''}`);
  // 8. submit
  const secSub = `<section class="prw-card prw-submit"><div><h2>Submit</h2><p class="prw-hint">${left > 0 ? `${plural(left, 'page')} still to write. ${d < 0 ? '' : `If it is not finished by ${day(o.due)}, the bid is lost.`}` : `Ready. Decision expected around ${day(p.awardDay)}. It goes to Submitted proposals in Bindery, and its best sections go to your library.`}</p></div>
    <div class="acts"><button class="btn ghost sm" data-act="drop" data-id="${p.id}">Drop this bid</button><button class="btn gold" data-act="submit" data-id="${p.id}" ${left > 0 || p.progress < 100 ? 'disabled' : ''}>Submit the proposal</button></div></section>`;
  return `<div class="prw" data-keep="pw"><div class="prw-in">${head}${secPages}${secCrew}${secRev}${secPrice}${secLib}${secWin}${secSub}</div></div>`;
}
const card = (n: number, title: string, right: string, body: string) => `<section class="prw-card"><h2><i>${n}</i>${title}<span>${right}</span></h2>${body}</section>`;
function reviewHint(p) {
  const r = Object.entries(A.REVIEWS).find(([k]) => A.reviewReady(p, k));
  return r ? `${r[1].name} review is open below and adds ${r[1].win} win chance. Run it first if you have the time.` : '';
}
function priceLabel(p) { const m = A.priceSheetOf(p); return `${p.px ? 'Custom' : cap(p.price)} · ${p.opp.months < 12 ? money(m.price * p.opp.months / 12) + ' total' : moneyShort(m.price) + ' a year'}`; }
function priceHint(p) {
  const o = p.opp, ptw = A.priceToWin(o), ev = A.evalVisible(o) ? A.EVAL_NAME[A.evalOf(o)] : '';
  return `${ev ? esc(ev) + ': ' + (A.evalOf(o) === 'lpta' ? 'the lowest acceptable price wins, so price low.' : A.evalOf(o) === 'tech' ? 'the highest technically rated offer wins as long as its price is fair, so put your effort into quality, key personnel and a red team. Price barely moves your odds.' : 'best value: price and quality are traded off against each other.') : 'You do not know how this will be scored yet. Ask RFP questions to find out.'} ${ptw ? `Price to win: <b>${ptw}</b>.` : 'Price to win is unknown: a pricing analyst on the crew or a solution workshop during capture finds it.'}`;
}
function priceChips(p) {
  const o = p.opp, ptw = A.priceToWin(o), chs = A.priceChances(p), custom = !!p.px, m = A.priceSheetOf(p), dis = p.submitted ? 'disabled' : '';
  const chip = x => { const q = A.priceBuild(o, x); return `<button class="prw-chip ${!custom && p.price === x ? 'on' : ''}" data-act="price" data-id="${p.id}" data-v="${x}" ${dis}><b>${cap(x)}${ptw === x ? '<i>Price to win</i>' : ''}</b><span>${o.months < 12 ? moneyShort(q.bid * o.months / 12) + ' total' : moneyShort(q.bid) + ' a year'}</span><small>${chs[x]}% win chance${o.tier === 'micro' ? '' : ` · ${Math.round(q.fee * 100)}% margin`}</small></button>`; };
  return `<div class="prw-chips">${['aggressive', 'balanced', 'premium'].map(chip).join('')}${custom ? `<button class="prw-chip on" data-os="open" data-v="grid:p:${p.id}"><b>Custom</b><span>${moneyShort(m.price)} a year</span><small>${(m.factor * 100).toFixed(1)}% of the estimate · reads as ${m.band}</small></button>` : ''}</div>`;
}
function libRow(it, m?) {
  const f = A.libFreshness(it), tags = [it.a ? agency(it.a)?.name || it.a : '', it.dm ? DOMAIN[it.dm] || it.dm : '', it.sz && it.k === 'bp' ? A.SIZE_NAME[it.sz] : ''].filter(Boolean);
  return `<div class="prw-lib"><span class="prw-lk ${it.k}">${ic(it.k === 'bp' ? GL.doc : CHART)}</span><span class="prw-ln"><b>${esc(it.n)}</b><small>${it.val ? esc(it.val) + ' · ' : ''}${esc(tags.join(' · ') || (it.k === 'mx' ? 'Whole company' : 'General purpose'))}${it.src ? ' · from ' + esc(it.src) : ''}${it.by ? ' · by ' + esc(it.by) : ''}</small></span>
    ${m ? `<i class="otag ${m.rel >= 0.8 ? 'good' : ''}">${esc(cap(m.why))}</i>` : `<i class="otag ${f >= 0.99 ? 'good' : f > 0.6 ? 'mid' : ''}">${f >= 0.99 ? 'Fresh' : f > 0.6 ? 'Aging' : 'Stale'}</i>`}
    <span class="prw-str" title="Strength ${it.s} of 100${f < 0.99 ? `, counted at ${Math.round(f * 100)}% for age` : ''}"><span class="obar"><i style="width:${it.s}%"></i></span>${it.s}</span></div>`;
}
function crewHTML(w, p, t) {
  const S = G.S, lead = A.leadOf(p, 'prop').who, n = A.pageCount(p);
  const row = m => {
    const pinned = A.crewPinned(p, m.e.id), dir = !A.selfDirected(m.e) && pinned;
    const tag = m.lead ? '<i class="otag good">Lead</i>' : m.helper ? '<i class="otag mid">Helping part time</i>' : pinned ? '<i class="otag">Added by you</i>' : '<i class="otag">Assigned by the team</i>';
    return `<div class="prw-cm">${av(m.e.name)}<span class="prw-cn"><b>${esc(m.e.name)}</b><small>${esc(A.titleOf(m.e))} · ${esc(m.role.name)}${dir ? ' · you direct them on this one' : ''}</small></span><span class="prw-ca">${esc(cap(addsOf(m.role)) || 'Support')}</span>${tag}${m.lead ? '<span class="prw-x"></span>' : `<button class="prw-x" data-act="crewrm" data-id="${p.id}|${m.e.id}" title="Take ${esc(m.e.name)} off this proposal" aria-label="Take ${esc(m.e.name)} off this proposal">${ic(XIC)}</button>`}</div>`;
  };
  const you = lead === 'you' || !t.members.length ? `<div class="prw-cm">${av(S.player.name)}<span class="prw-cn"><b>You</b><small>Founder${lead === 'you' ? ' · leading this one' : ''}</small></span><span class="prw-ca">Writes pages by typing or quick draft</span><i class="otag good">${lead === 'you' ? 'Lead' : 'Writer'}</i><span class="prw-x"></span></div>` : '';
  const editor = t.members.filter(m => (m.role.fx['p.edit'] || 0) > 0).sort((a, b) => b.e.skill - a.e.skill)[0], hasEd = (t.stats['p.edit'] || 0) >= 0.45 && editor;
  const mgr = t.members.find(m => (m.role.fx['p.comply'] || 0) >= 0.45);
  const lines = [
    t.members.length ? `Together they write about ${(t.perDay / 100 * n).toFixed(1)} pages a day at about quality ${Math.round(Math.min(100, t.qualTarget))} before the library.` : '',
    hasEd ? `${esc(editor.e.name)} edits one page you wrote each day, lifting it most of the way to quality ${A.editorLevel(editor.e)}.` : t.members.length ? 'No editor: pages you write keep the quality you typed them at.' : '',
    mgr ? `${esc(mgr.e.name)} keeps the compliance matrix and runs the pink team, so the bid is not thrown out on a technicality.` : t.members.length && A.complianceRisk(p) ? 'Nobody on the crew checks compliance.' : '',
  ].filter(Boolean);
  const seats = t.members.length ? `<div class="prw-seats">${A.SEATS.map(s => `<span class="${t.seats.includes(s.id) ? 'on' : ''}" title="${esc(t.seats.includes(s.id) ? 'Covered' : s.missing)}">${t.seats.includes(s.id) ? ic(GL.check) : ''}${esc(s.name)}</span>`).join('')}</div>` : '';
  const all = w.sub.crewAll || t.members.length <= 7, rows = all ? t.members : t.members.slice(0, 6);
  return `<div class="prw-lead">${leadSel('prop', p)}</div>${you}${rows.map(row).join('')}${t.members.length > 7 ? `<div class="prw-row"><span></span><button class="obtn" data-os="pwtog" data-v="crewAll">${all ? 'Show fewer' : `Show all ${t.members.length} people`}</button></div>` : ''}${seats}
    ${lines.length ? `<p class="prw-hint">${lines.join(' ')}</p>` : `<p class="prw-hint">No staff on this one yet. Proposal staff join on their own when they have room. You can also ask anyone in the company to help: results depend on their job, level and skill.</p>`}
    ${w.sub.crewAdd ? crewPicker(w, p, t) : `<div class="prw-row"><span></span><button class="obtn" data-os="pwtog" data-v="crewAdd">${ic(PLUS)}Add someone</button></div>`}`;
}
const FIT_TAG = { team: ['Proposal team', 'good'], strong: ['Strong fit', 'good'], some: ['Some fit', 'mid'], low: ['Not their job', ''] };
function crewPicker(w, p, t) {
  const S = G.S, on = new Set(t.members.map(m => m.e.id)), q = String(w.sub.crewq || '').trim().toLowerCase(), lead = A.leadOf(p, 'prop').who;
  const rank = { team: 0, strong: 1, some: 2, low: 3 };
  let cands = S.employees.filter(e => !on.has(e.id) && e !== lead).map(e => ({ e, fit: A.helperFit(e, p.opp) }));
  if (q) cands = cands.filter(x => (x.e.name + ' ' + A.titleOf(x.e)).toLowerCase().includes(q));
  cands.sort((a, b) => rank[a.fit] - rank[b.fit] || b.e.skill - a.e.skill);
  const total = cands.length; cands = cands.slice(0, 8);
  const row = ({ e, fit }) => {
    const role = fit === 'team' ? A.roleOf(e) : A.helperRole(e, p.opp), where = e.assign.startsWith('c:') ? 'on a contract' : e.assign === 'bench' ? 'on the bench' : fit === 'team' ? 'proposal team' : 'corporate staff';
    return `<div class="prw-cm cand">${av(e.name)}<span class="prw-cn"><b>${esc(e.name)}</b><small>${esc(A.titleOf(e))} · skill ${e.skill} · ${where}${!A.selfDirected(e) ? ' · needs direction' : ''}</small></span><span class="prw-ca">${esc(cap(addsOf(role)) || 'Support')}${fit === 'team' ? '' : ' (part time)'}</span><i class="otag ${FIT_TAG[fit][1]}">${FIT_TAG[fit][0]}</i><button class="btn sm pri" data-act="crewadd" data-id="${p.id}|${e.id}">Add</button></div>`;
  };
  return `<div class="prw-pick"><div class="prw-row"><label class="prw-search">${ic(GL.search)}<input data-os-input="crewq" value="${esc(w.sub.crewq || '')}" placeholder="Search ${S.employees.length} people by name or title" aria-label="Search people to add" autocomplete="off" spellcheck="false"></label><button class="obtn" data-os="pwtog" data-v="crewAdd">Done</button></div>
    ${cands.length ? cands.map(row).join('') : `<p class="prw-hint">${S.employees.length ? 'Nobody matches.' : 'You have no employees yet. Hire a proposal writer in Roster, or anyone at all: they can still help here.'}</p>`}
    <p class="prw-hint">${total > cands.length ? `Showing the best 8 of ${total}. ` : ''}Proposal staff do the most. People from other teams help part time alongside their own job: someone who does this kind of work strengthens the technical volume, capture and marketing people sharpen the story, finance helps the cost volume, contracts checks compliance. Up to three outside helpers per proposal.</p></div>`;
}
/** The draft as a document: one block per page with who wrote it, its quality and whether it was edited. */
function docView(p) {
  const S = G.S, o = p.opp, n = A.pageCount(p), pg = A.pagesOf(p), small = o.tier === 'micro' || o.tier === 'vehicle';
  const secs = small ? ['Quote summary', 'What we will deliver', 'Who does the work', 'Price'] : ['Executive summary', 'Understanding of the requirement', 'Technical approach', 'Management approach', 'Staffing and key personnel', 'Past performance', 'Price narrative'];
  const text = propText(p), per = Array.from({ length: n }, () => [] as number[]);
  if (secs.length >= n) secs.forEach((_, j) => per[Math.min(n - 1, Math.floor(j * n / secs.length))].push(j)); else for (let i = 0; i < n; i++) per[i].push(Math.min(secs.length - 1, Math.floor(i * secs.length / n)));
  const seen = new Set<number>(); let words = 0;
  const body = per.map((js, i) => {
    const g = p.submitted && !pg[i] ? { by: 'team', n: 'Your proposal team', q: p.quality, k: 'old' } : pg[i], state = g ? 'done' : i === pg.length ? 'now' : 'todo';
    const who = !g ? '' : g.by === 'you' ? 'Written by you' : g.k === 'old' ? 'Earlier draft' : `Written by ${esc(g.n)}`;
    const meta = g ? `<span class="q-by">${g.by === 'you' ? av(S.player.name) : g.k === 'old' ? '' : av(g.n)}${who}${g.k === 'quick' ? ' · quick draft' : g.k === 'typed' ? ` · ${g.acc}% accuracy` : ''}</span><i class="otag ${qCls(g.q)}">Quality ${g.q}</i>${g.ed ? `<i class="otag good">Edited by ${esc(g.ed)}</i>` : g.by === 'you' ? '<i class="otag">Not edited</i>' : ''}` : `<span class="q-by">${state === 'now' ? 'Next page to write' : 'Not written yet'}</span>`;
    const inner = js.map(j => {
      const cont = seen.has(j); seen.add(j); const lines = text[j] || [], shown = g ? (cont ? lines.slice(Math.ceil(lines.length / 2)) : per.filter(x => x.includes(j)).length > 1 ? lines.slice(0, Math.ceil(lines.length / 2)) : lines) : [];
      words += shown.join(' ').split(/\s+/).filter(Boolean).length * 38;
      return `<section class="q-sec ${state}"><h3><span>${j + 1}.</span> ${esc(secs[j])}${cont ? ' (continued)' : ''}</h3>${shown.length ? `<p>${esc(shown.join(' '))}</p>` : `<div class="q-ghost"><i></i><i></i><i></i></div>`}</section>`;
    }).join('');
    return `<div class="q-pgblk ${state}"><div class="q-pgbar"><b>Page ${i + 1}</b>${meta}</div>${inner}</div>`;
  }).join('');
  const notes = [...(p.reviews || []).map(k => [A.REVIEWS[k].name, A.REVIEWS[k].blurb, k]), ...(p.qa ? [['RFP questions', 'Asked the contracting officer how the bid will be evaluated.', 'qa']] : [])];
  const page = `<article class="q-page"><header class="q-title"><small>${esc(buyer(o.office)?.name || '')} · ${esc(o.naics ? 'NAICS ' + o.naics : agency(o.agency)?.name || '')}</small><h1>${esc(o.title)}</h1><p>${small ? 'Quote' : 'Volume I: Technical and management proposal'} · ${esc(S.player.company)}</p><p class="q-due">${p.submitted ? `Submitted. Decision around ${day(p.awardDay)}.` : `Due ${dateLabel(o.due, { weekday: 'long', month: 'long', day: 'numeric' })}`}</p>${p.submitted ? '<i class="q-stamp">Submitted</i>' : ''}</header>${body}</article>`;
  const side2 = `<aside class="q-notes">${p.submitted ? `<div class="q-note"><b>Evaluated</b><p>Win chance at submission ${p.chance}%. Quality ${p.quality}. ${cap(p.px ? 'custom' : p.price)} price.</p><button class="btn sm" data-os="hub" data-v="sub">See it under Submitted proposals</button></div>${p.en && G.S.day >= p.en.day ? `<div class="q-note gold"><b>Evaluation notice</b><p>${p.en.done ? 'Answered ' + day(p.en.done) + '.' : G.S.day <= p.en.by ? `The panel wants a clarification on a weakness by ${day(p.en.by)}. A good answer lifts your score; no answer and they score it as written.` : 'The window closed without an answer.'}</p>${!p.en.done && G.S.day <= p.en.by ? `<button class="btn pri sm" data-act="en" data-id="${p.id}" ${G.S.busy ? 'disabled' : ''}>Answer it <small>8 energy · 1h</small></button>` : ''}</div>` : ''}${p.orals ? `<div class="q-note gold"><b>Orals</b><p>${p.orals.done ? 'Presented.' : A.oralsOpen(p) ? 'Open now. Present before the award date.' : 'Scheduled ' + day(p.orals.day) + '.'}</p><button class="btn sm" data-os="open" data-v="podium:o:${p.id}">Open the deck in Podium</button></div>` : ''}` : `<div class="q-note"><b>${pg.length} of ${n} pages written</b><p>Each page shows who wrote it and how good it is. An editor on the crew cleans up pages you wrote.</p><button class="btn sm pri" data-os="view" data-v="work">Back to the workspace</button></div>`}
    ${notes.map(([nm, t, k]) => `<div class="q-note ${k}"><b>${esc(nm)}</b><p>${esc(t)}</p></div>`).join('')}</aside>`;
  return `<div class="q-desk" data-keep="qdoc"><div class="q-wrap">${page}${side2}</div></div>`;
}
export function quillCmd(w, c, v) {
  if (c === 'doc') { w.sub.doc = v; w.sub.crewAdd = false; w.sub.crewq = ''; w.scrollTop = true; return true; }
  if (c === 'view') { w.sub.view = v; w.scrollTop = true; return true; }
  if (c === 'pwtog') { w.sub[v] = !w.sub[v]; if (v === 'crewAdd') w.sub.crewq = ''; return true; }
  if (c === 'hub') { openHub(v); return true; }
  return false;
}
export function openHub(tab = 'act') { UI.osOpen('bindery', { sub: { folder: 'props', ptab: tab, prow: '' } }); }

// ---------- Tabula: the price sheet ----------
const pctS = (v: number, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toFixed(d).replace(/\.0$/, '') + '%';
export function priceSheet(w, p) {
  css();
  const o = p.opp, S = G.S, m = A.priceSheetOf(p), sh = m.sheet, clr = o.reqClear ? 'Secret' : 'None', ptw = A.priceToWin(o), chs = A.priceChances(p), lock = p.submitted, custom = !!p.px;
  const fte = o.lcats.reduce((a, l) => a + l.n, 0);
  const inp = (k: string, f = 1) => lock ? pctS(sh[k], f) : `<span class="px-in"><button data-os="pxstep" data-v="${k}|-1" tabindex="-1" aria-label="Lower">−</button><input data-os-change="px" data-k="${k}" data-pid="${p.id}" data-px-live value="${(+sh[k]).toFixed(f).replace(/\.0$/, '')}" inputmode="decimal" aria-label="${k}"><i>%</i><button data-os="pxstep" data-v="${k}|1" tabindex="-1" aria-label="Raise">+</button></span>`;
  const out = (k: string, v: string) => `<span data-pxo="${k}">${v}</span>`;
  const R = [], P3 = ['aggressive', 'balanced', 'premium'], pk = x => (!custom && p.price === x ? ' pick' : '');
  R.push([{ v: 'Price build-up', c: 'h1', span: 5 }]);
  R.push([{ v: 'Opportunity', c: 'sl' }, { v: `${o.title}, ${buyer(o.office)?.short || ''}, ${o.months} months`, span: 4 }]);
  R.push([{ v: 'Government estimate', c: 'sl' }, { v: usd0(o.value), c: 'num b' }, { v: 'a year', c: 'mut' }, { v: A.evalVisible(o) ? A.EVAL_NAME[A.evalOf(o)] : 'Evaluation unknown: ask RFP questions', c: 'mut', span: 2 }]);
  R.push([{ v: 'One-click presets', c: 'hdr' }, ...P3.map(x => ({ v: cap(x) + (ptw === x ? ' (price to win)' : ''), c: 'hdr num' + pk(x) })), { v: custom ? 'Custom (your edits)' : 'Custom', c: 'hdr num' + (custom ? ' pick' : '') }]);
  R.push([{ v: 'Price per year' }, ...P3.map(x => ({ v: usd0(o.value * A.BALANCE.pricing[x]), c: 'num' + pk(x), f: `=B3*${A.BALANCE.pricing[x]}` })), { h: custom ? out('price2', usd0(m.price)) : '', c: 'num' + (custom ? ' pick' : '') }]);
  R.push([{ v: 'Win chance' }, ...P3.map(x => ({ v: chs[x] + '%', c: 'num' + pk(x) })), { v: custom ? chs[m.band] + '%' : '', c: 'num' + (custom ? ' pick' : '') }]);
  R.push([{ v: 'Margin at your real cost' }, ...P3.map(x => { const q = A.priceBuild(o, x); return { v: pctS(q.fee * 100), c: 'num' + (q.fee < 0 ? ' neg' : '') + pk(x) }; }), { v: custom ? pctS(m.margin * 100) : '', c: 'num' + (custom ? ' pick' : '') }]);
  R.push([{ v: 'Use this price', c: 'sl' }, ...P3.map(x => ({ h: lock ? (!custom && p.price === x ? '<b>Submitted</b>' : '') : `<button class="sh-btn ${!custom && p.price === x ? 'on' : ''}" data-act="price" data-id="${p.id}" data-v="${x}">${!custom && p.price === x ? 'Chosen' : 'Choose'}</button>`, c: 'ctr' + pk(x) })), { v: custom ? (lock ? 'Submitted' : 'In use') : 'Edit a blue cell', c: 'ctr' + (custom ? ' b pick' : ' mut') }]);
  R.push([{ v: ptw ? `Price to win: ${ptw}. Your pricing or capture work found what this customer will pay for.` : 'Price to win unknown. A pricing analyst on the proposal crew, a price-to-win analyst in capture, or a solution workshop finds it.', c: 'note', span: 5 }]);
  R.push([{ v: 'Your build-up', c: 'hdr' }, { v: 'FTE or rate', c: 'hdr num' }, { v: 'Market pay', c: 'hdr num' }, { v: 'Proposed pay', c: 'hdr num' }, { v: 'Annual cost', c: 'hdr num' }]);
  const r0 = R.length + 1, payRow = r0 + o.lcats.length;
  o.lcats.forEach((l, li) => { const rate = A.marketPay(l.fn, 'mid', clr), i = R.length + 1; R.push([{ v: A.FUNCTIONS[l.fn].name + (o.reqClear ? ' (cleared)' : '') }, { v: String(l.n), c: 'num' }, { v: usd0(rate), c: 'num', f: `=MARKETPAY("${l.fn}","mid","${clr}")` }, { h: out('r' + li, usd0(rate * sh.rate / 100)), c: 'num', f: `=C${i}*B${payRow}` }, { h: out('c' + li, usd0(rate * sh.rate / 100 * l.n)), c: 'num', f: `=B${i}*D${i}` }]); });
  const rl = R.length;
  R.push([{ v: 'Pay against market', c: 'inl' }, { h: inp('rate', 0), c: 'num in' }, { v: '100% proposes market pay. Lower is a cheaper team on paper.', c: 'mut', span: 3 }]);
  R.push([{ v: 'Direct labor', c: 'b' }, { v: String(+fte.toFixed(1)), c: 'num b', f: `=SUM(B${r0}:B${rl})` }, {}, {}, { h: out('labor', usd0(m.labor)), c: 'num b', f: `=SUM(E${r0}:E${rl})` }]);
  const dl = R.length;
  R.push([{ v: 'Fringe benefits', c: 'inl' }, { h: inp('fringe', 0), c: 'num in' }, { v: 'Health, leave and payroll taxes, on labor', c: 'mut', span: 2 }, {}, { h: out('fringe', usd0(m.fringe)), c: 'num', f: `=E${dl}*B${dl + 1}` }]);
  R.push([{ v: 'Overhead', c: 'inl' }, { h: inp('ovh'), c: 'num in' }, { v: 'Office, IT and bench, on labor and fringe', c: 'mut', span: 2 }, {}, { h: out('ovh', usd0(m.ovh)), c: 'num', f: `=(E${dl}+E${dl + 1})*B${dl + 2}` }]);
  R.push([{ v: 'G&A', c: 'inl' }, { h: inp('ga'), c: 'num in' }, { v: 'Corporate staff and business development', c: 'mut', span: 2 }, {}, { h: out('ga', usd0(m.ga)), c: 'num', f: `=SUM(E${dl}:E${dl + 2})*B${dl + 3}` }]);
  R.push([{ v: 'Total cost', c: 'b tot' }, { c: 'tot' }, { c: 'tot' }, { c: 'tot' }, { h: out('cost', usd0(m.cost)), c: 'num b tot', f: `=SUM(E${dl}:E${dl + 3})` }]);
  R.push([{ v: 'Fee', c: 'inl' }, { h: inp('fee'), c: 'num in' }, { v: 'Your profit on top of cost', c: 'mut', span: 2 }, {}, { h: out('fee', usd0(m.fee)), c: 'num' + (m.fee < 0 ? ' neg' : ''), f: `=E${dl + 4}*B${dl + 5}` }]);
  R.push([{ v: 'Your numbers add up to', c: 'b' }, { h: out('rawpct', pctS(m.raw * 100)), c: 'num b' }, { v: 'of the government estimate', c: 'mut', span: 2 }, {}, { h: out('rawprice', usd0(m.cost + m.fee)), c: 'num b', f: `=E${dl + 4}+E${dl + 5}` }]);
  R.push([{ v: 'What the customer sees', c: 'hdr', span: 5 }]);
  R.push([{ v: 'Price per year', c: 'b' }, { h: out('price', usd0(m.price)), c: 'num b pick' }, { h: out('pct', pctS(m.factor * 100) + ' of the estimate'), c: 'mut', span: 3 }]);
  R.push([{ v: 'Reads as' }, { h: out('band', cap(m.band)), c: 'num b' }, { v: 'Aggressive at 98.5% of the estimate or less, premium above 101.2%, balanced between', c: 'mut', span: 3 }]);
  R.push([{ v: 'Win chance at this price' }, { h: out('chance', chs[m.band] + '%'), c: 'num b' }, { v: `Aggressive ${chs.aggressive}% · balanced ${chs.balanced}% · premium ${chs.premium}%`, c: 'mut', span: 3 }]);
  R.push([{ v: 'Margin at your real cost' }, { h: out('margin', pctS(m.margin * 100)), c: 'num b' + (m.margin < 0 ? ' neg' : '') }, { v: `Real cost ${usd0(m.realCost)} a year: market pay, ${Math.round(A.BALANCE.people.fringe * 100)}% fringe and overhead per head, before G&A`, c: 'mut', span: 3 }]);
  R.push([{ v: 'Contract value' }, { h: out('total', usd0(m.price * o.months / 12)), c: 'num' }, { v: `over ${o.months} months if you win`, c: 'mut', span: 3 }]);
  { const t = A.oppCType(o), T = A.CTYPES[t]; R.push([{ v: 'Contract type' }, { v: T.short, c: 'num b' }, { v: `${T.name}. ${T.billing}${t === 'cpff' ? ` Fee ${Math.round(A.cpffFee(p.price) * 100)}% at this price.` : ''}`, c: 'mut', span: 3 }]); }
  R.push([{ h: `<span data-pxo="held">${heldText(m)}</span>`, c: 'note' + (m.held ? ' bad' : ''), span: 5 }]);
  if (!lock) R.push([{ v: 'Blue cells are yours to edit: type a number and press Enter, or use the minus and plus buttons. A preset puts every number back.', c: 'note', span: 5 }]);
  return sheetHTML(w, R, 5, [200, 136, 130, 130, 250]);
}
/** One line for Tabula's toolbar: the result of the sheet, updated as you type. */
export function priceSummary(p) { const m = A.priceSheetOf(p), chs = A.priceChances(p); return sumText(m, chs); }
const sumText = (m, chs) => `<span class="px-sum" data-pxo="sum"><b>${usd0(m.price)}</b> a year · ${pctS(m.factor * 100)} of estimate · <b>${m.band}</b> · win <b>${chs[m.band]}%</b> · margin <b>${pctS(m.margin * 100)}</b></span>`;
const heldText = m => m.held === 'high' ? 'Your numbers come to more than the agency will pay. The price is held at 104% of the estimate, the top of the premium range, and your fee shrinks to fit.' : m.held === 'low' ? 'Your numbers come in under any price the agency would believe. The price is held at 97% of the estimate, the bottom of the aggressive range.' : m.margin < 0 ? 'At this price the work loses money on every hour billed.' : m.custom ? 'Custom price in use. The award is booked at this price if you win.' : 'Preset price in use. Edit any blue cell to build your own.';
export function gridCmd(w, c, v, el) {
  const sh = w.sub.sheet || '', p = sh.startsWith('p:') && G.S.props.find(x => x.id === sh.slice(2));
  if (!p) return false;
  if (c === 'px') { const k = el?.dataset.k; if (k) { A.setPriceInput(p.id, k, parseFloat(String(v).replace(/[^0-9.\-]/g, ''))); A.changed(); } return true; }
  if (c === 'pxstep') { const [k, d] = v.split('|'), cur = A.priceSheetOf(p).sheet[k], step = A.PRICE_LIMITS[k][2]; A.setPriceInput(p.id, k, Math.round((cur + step * +d) / step) * step); A.changed(); return true; }
  return false;
}
/** While a number is being typed, show what it would do before it is committed. */
function onPxInput(ev) {
  const t = ev.target as HTMLInputElement; if (!t?.dataset || t.dataset.pxLive == null) return;
  const root = t.closest('.osw') || t.closest('.sh'), p = G.S.props.find(x => x.id === t.dataset.pid); if (!root || !p) return;
  const sh = { ...A.priceSheetOf(p).sheet };
  root.querySelectorAll('input[data-px-live]').forEach((i: HTMLInputElement) => { const v = parseFloat(i.value), L = A.PRICE_LIMITS[i.dataset.k]; if (isFinite(v) && L) sh[i.dataset.k] = Math.max(L[0], Math.min(L[1], v)); });
  const m = A.priceModel(p.opp, sh), chs = A.priceChances(p), clr = p.opp.reqClear ? 'Secret' : 'None';
  const set = (k, v, neg = false) => { const e = root.querySelector(`[data-pxo="${k}"]`) as HTMLElement; if (e) { e.textContent = v; e.parentElement.classList.toggle('neg', neg); } };
  p.opp.lcats.forEach((l, li) => { const r = A.marketPay(l.fn, 'mid', clr) * sh.rate / 100; set('r' + li, usd0(r)); set('c' + li, usd0(r * l.n)); });
  set('labor', usd0(m.labor)); set('fringe', usd0(m.fringe)); set('ovh', usd0(m.ovh)); set('ga', usd0(m.ga)); set('cost', usd0(m.cost)); set('fee', usd0(m.fee), m.fee < 0);
  set('rawpct', pctS(m.raw * 100)); set('rawprice', usd0(m.cost + m.fee)); set('price', usd0(m.price)); set('pct', pctS(m.factor * 100) + ' of the estimate'); set('band', cap(m.band));
  set('chance', chs[m.band] + '%'); set('margin', pctS(m.margin * 100), m.margin < 0); set('total', usd0(m.price * p.opp.months / 12)); set('held', heldText(m));
  set('price2', usd0(m.price)); const se = root.querySelector('[data-pxo="sum"]'); if (se) se.outerHTML = sumText(m, chs);
}
if (typeof document !== 'undefined') document.addEventListener('input', onPxInput);

// ---------- Bindery: the Proposals hub ----------
const HUB_TABS: [string, string][] = [['act', 'Active proposals'], ['sub', 'Submitted proposals'], ['bp', 'Boilerplate'], ['mx', 'Metrics'], ['les', 'Lessons learned']];
const RES = { pending: ['Pending', 'mid'], won: ['Won', 'good'], lost: ['Lost', 'bad'], rejected: ['Rejected', 'bad'] };
export function hubCount() { return G.S.props.length + A.propLog().filter(r => r.result !== 'pending').length; }
/** One line for Bindery's sidebar meter. */
export function libMeterText() { const L = A.lib(), nb = L.items.filter(x => x.k === 'bp').length; return `Level ${G.S.library} of ${A.BALANCE.proposal.libraryMax}: ${plural(nb, 'boilerplate section')} and ${plural(L.items.length - nb, 'metric')}. Matching items raise the quality of each new bid.`; }
export function hubParts(w, side: string) {
  css();
  const S = G.S, L = A.lib(), log = A.propLog(), open = S.props.filter(p => !p.submitted).sort((a, b) => a.opp.due - b.opp.due);
  const bp = L.items.filter(x => x.k === 'bp'), mx = L.items.filter(x => x.k === 'mx'), les = log.filter(r => r.lesson);
  const counts = { act: open.length, sub: log.length, bp: bp.length, mx: mx.length, les: les.length };
  let tab = w.sub.ptab; if (!HUB_TABS.some(t => t[0] === tab)) tab = 'act'; w.sub.ptab = tab;
  const tabs = `<div class="ph-tabs" role="tablist">${HUB_TABS.map(([k, n]) => `<button role="tab" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}" data-os="ptab" data-v="${k}">${n}${counts[k] ? `<b>${counts[k]}</b>` : ''}</button>`).join('')}</div>`;
  const head = `<div class="ph-top"><div class="bn-path">${ic(GL.folder)}<span>Company files</span>${ic(GL.right)}<b>Proposals</b></div>${tabs}</div>`;
  let body = '';
  if (tab === 'act') {
    const rfps = S.opps.filter(o => o.stage === 'rfp' && !A.canBid(o)).sort((a, b) => A.winChance(b, null) - A.winChance(a, null)).slice(0, 3);
    body = `<p class="sub ph-what">Proposals you are still writing. Open one to write pages, set the crew and the price, and submit.</p>` + (open.length ? open.map(p => {
      const o = p.opp, n = A.pageCount(p), done = A.pagesDone(p), t = A.propTeam(p, true), d = daysLeft(p), ch = A.winChance(o, p), lead = A.leadOf(p, 'prop').who;
      const nextTxt = done < n ? (t.perDay > 0 ? `Crew is writing page ${done + 1}` : `Page ${done + 1} is yours to write`) : 'Ready to submit';
      return `<button class="ph-card" data-os="openprop" data-v="${p.id}"><span class="ph-ring">${ring(p.progress)}</span><span class="ph-n"><b>${esc(o.title)}</b><small>${esc(buyer(o.office)?.short || '')} · ${valOf(o)} · ${p.px ? 'custom' : p.price} price</small><small class="ph-crew">${lead === 'you' || !t.members.length ? av(S.player.name) : ''}${t.members.slice(0, 5).map(m => av(m.e.name)).join('')}${t.members.length > 5 ? `<i>+${t.members.length - 5}</i>` : ''}<em>${nextTxt}</em></small></span>
        <span class="ph-k"><b>${done} of ${n}</b><small>pages</small></span><span class="ph-k"><b>${p.quality}</b><small>quality</small></span><span class="ph-k ${chanceCls(ch)}"><b>${ch}%</b><small>win chance</small></span><span class="ph-k ${d <= 3 ? 'bad' : ''}"><b>${Math.max(0, d)}</b><small>${d === 1 ? 'day left' : 'days left'}</small></span></button>`;
    }).join('') : `<div class="ph-empty">${ic(GL.quill)}<p><b>No proposals in writing.</b> A proposal starts from an RFP: ${rfps.length ? 'start one of these, or open the pipeline for more.' : 'nothing is open for bids right now. Work your pursuits in Beacon until an RFP drops.'}</p></div>`)
      + (rfps.length && open.length < 3 ? `<h3 class="ph-h">RFPs you can bid right now</h3>${rfps.map(o => `<div class="prw-rfp"><span><b>${esc(o.title)}</b><small>${esc(buyer(o.office)?.short || '')} · ${valOf(o)} · due ${day(o.due)} · ${A.winChance(o, null)}% win chance today</small></span><button class="btn pri sm" data-act="pursue" data-id="${o.id}">Start the proposal</button></div>`).join('')}` : '')
      + `<div class="acts phx-acts"><button class="obtn" data-os="open" data-v="pipe">${ic(GL.crm)}Open the pipeline in Beacon</button></div>`;
  } else if (tab === 'sub') {
    const sel = log.find(r => r.id === w.sub.prow) || null;
    const row = r => `<button class="ph-row ${sel === r ? 'on' : ''}" data-os="prow" data-v="${r.id}"><span class="ph-n"><b>${esc(r.title)}</b><small>${esc(buyer(r.office)?.short || agency(r.agency)?.name || '')} · ${r.day < 0 ? 'submitted before records were kept' : 'submitted ' + day(r.day)}</small></span><span class="num">${r.tier === 'vehicle' ? 'Vehicle' : moneyShort(r.value)}<small>${esc(r.price)}</small></span><span class="num">${r.quality}</span><span class="num">${r.chance}%</span><i class="otag ${RES[r.result][1]}">${r.result === 'pending' ? 'Decision ' + day(r.awardDay) : RES[r.result][0]}</i></button>`;
    const won = log.filter(r => r.result === 'won').length, decided = log.filter(r => r.result !== 'pending').length;
    const det = sel ? `<div class="ph-det"><h2>${esc(sel.title)}</h2><i class="otag ${RES[sel.result][1]}">${RES[sel.result][0]}${sel.result === 'pending' ? ', decision around ' + day(sel.awardDay) : sel.resultDay ? ' on ' + day(sel.resultDay) : ''}</i>
        <dl class="odl"><dt>Customer</dt><dd>${esc(buyer(sel.office)?.name || '')}</dd><dt>Price</dt><dd>${sel.tier === 'vehicle' ? 'Vehicle rate card' : `${moneyShort(sel.value)} a year, ${esc(sel.price)} (${(sel.factor * 100).toFixed(1)}% of the estimate)`}</dd><dt>Quality</dt><dd>${sel.quality} of 100${sel.lib ? `, ${Math.round(sel.lib)} of it from the library` : ''}</dd><dt>Win chance</dt><dd>${sel.chance}% when evaluated</dd><dt>Length</dt><dd>${plural(sel.pages, 'page')}</dd>${sel.rival ? `<dt>Went to</dt><dd>${esc(sel.rival)}</dd>` : ''}</dl>
        ${sel.debrief ? `<h3>Debrief</h3><p>${esc(cap(sel.debrief))}.</p>` : sel.result === 'pending' ? '<h3>Debrief</h3><p class="sub">The agency has not decided yet. A loss comes with a debrief that tells you what to fix.</p>' : ''}
        ${sel.filed?.length ? `<h3>Filed in your library</h3><p>${esc(sel.filed.join(', '))}.</p>` : sel.quality < 40 ? '<h3>Filed in your library</h3><p class="sub">Nothing: the quality was under 40, so no section was worth keeping.</p>' : ''}
        ${S.props.some(p => p.id === sel.id) ? `<div class="acts"><button class="btn sm pri" data-os="openprop" data-v="${sel.id}">Open in Quill</button></div>` : ''}</div>`
      : '';
    body = `<p class="sub ph-what">Every proposal you have sent, newest first. Select one for its result and debrief.${decided ? ` ${won} won of ${decided} decided.` : ''}</p><div class="ph-list">${log.length ? `<div class="ph-row ph-hdr"><span>Proposal</span><span class="num">Price</span><span class="num">Quality</span><span class="num">Win chance</span><span class="num">Result</span></div>` + log.map(r => row(r) + (sel === r ? det : '')).join('') : `<div class="ph-empty">${ic(GL.doc)}<p><b>Nothing submitted yet.</b> When you submit a proposal it moves here from Active proposals, and its result and debrief show up on the award date.</p></div>`}</div>`;
  } else if (tab === 'bp' || tab === 'mx') {
    const items = (tab === 'bp' ? bp : mx).slice().sort((a, b) => b.s * A.libFreshness(b) - a.s * A.libFreshness(a)), cap20 = A.BALANCE.proposal.libraryMax;
    const libs = A.librarians();
    const what = tab === 'bp'
      ? `Reusable sections. Each proposal you submit with quality 40 or better files one or two of its best sections here; a win makes them stronger and adds a past performance write-up. ${libs.length ? `${esc(libs.slice(0, 3).map(e => e.name.split(' ')[0]).join(', '))}${libs.length > 3 ? ` and ${libs.length - 3} more` : ''} also file sections on their own.` : 'Proposal coordinators, editors and production managers also file sections on their own.'}`
      : 'Proof points from delivery: CPARS ratings, seats staffed, retention, kudos and growth. They are harvested once a month from your contracts and your books.';
    const groups = new Map<string, any[]>(); for (const it of items) { let g = groups.get(it.t); if (!g) groups.set(it.t, g = []); g.push(it); }
    const names = tab === 'bp' ? A.BOILERPLATE : A.METRICS;
    body = `<div class="ph-lvl"><div><b>${S.library}</b><small>of ${cap20}</small></div><p><b>Library level ${S.library}.</b> Items that match a bid (same agency, same service area, same size) add up to ${cap20} quality to it, worth about ${(cap20 * A.BALANCE.win.qualityWeight).toFixed(0)} win chance, and make its pages up to 23% faster to write. Each item has a strength and a freshness: fresh for a year, then it fades unless you reuse it.</p></div>
      <p class="sub ph-what">${what}</p>
      ${items.length ? [...groups.entries()].map(([t, g]) => `<h3 class="ph-h">${esc(names[t] || t)}<small>${g.length}</small></h3>${g.map(it => libRow(it)).join('')}`).join('') : `<div class="ph-empty">${ic(tab === 'bp' ? LIB : CHART)}<p>${tab === 'bp' ? '<b>No boilerplate yet.</b> Submit your first proposal with quality 40 or better and its best section lands here.' : '<b>No metrics yet.</b> A contract with three monthly ratings averaging Very Good, or two contracts with nearly every seat staffed, gives you the first one.'}</p></div>`}`;
  } else {
    const intel = Object.entries(S.intel || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    body = `<p class="sub ph-what">What each decision taught you. Debriefs from losses raise your win chance on later bids at the same agency.</p>
      ${intel.length ? `<h3 class="ph-h">By agency</h3>${intel.map(([a, v]) => `<div class="prw-lib"><span class="prw-lk mx">${ic(GL.check)}</span><span class="prw-ln"><b>${esc(agency(a)?.name || a)}</b><small>Lessons from past debriefs</small></span><i class="otag good">+${Math.min(A.BALANCE.win.intelMax, v)} win chance</i><span></span></div>`).join('')}` : ''}
      ${les.length ? `<h3 class="ph-h">By proposal</h3>${les.map(r => `<div class="ph-les ${r.result}"><b>${esc(r.title)}<i class="otag ${RES[r.result][1]}">${RES[r.result][0]}</i></b><p>${esc(r.lesson)}</p></div>`).join('')}` : `<div class="ph-empty">${ic(GL.doc)}<p><b>No lessons yet.</b> They appear after your first award decision, win or lose.</p></div>`}`;
  }
  return { side, main: `<div class="bn phub"><div class="bn-list ph-main" data-keep="list">${head}${body}</div></div>`, cls: 'fill', sub: 'Proposals · ' + HUB_TABS.find(t => t[0] === tab)[1] };
}
export function hubCmd(w, c, v) {
  if (c === 'ptab') { w.sub.ptab = v; w.sub.prow = ''; w.scrollTop = true; return true; }
  if (c === 'prow') { w.sub.prow = w.sub.prow === v ? '' : v; return true; }
  if (c === 'openprop') { UI.osOpen('quill', { sub: { doc: v, view: 'work' } }); return true; }
  return false;
}

// ---------- styles ----------
let cssDone = false;
function css() {
  if (cssDone || typeof document === 'undefined') return; cssDone = true;
  const s = document.createElement('style'); s.id = 'prop-css'; s.textContent = CSS; document.head.appendChild(s);
}
const CSS = `
.prw{height:100%;overflow:auto;background:light-dark(#eef1f5,#0b1220);scrollbar-width:thin;container-type:inline-size}
.prw-in{max-width:880px;margin:0 auto;padding:16px 18px 40px;display:flex;flex-direction:column;gap:12px}
.prw-head{display:flex;align-items:stretch;gap:12px}
.prw-t{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center}.prw-t small{font-size:12px;color:var(--os-mut);font-weight:600}.prw-t h1{font:700 23px/1.2 var(--serif);margin:3px 0 0;color:var(--ink)}
.prw-due,.prw-ch{flex:none;min-width:112px;background:var(--os-wb);border:1px solid var(--os-bd);border-radius:12px;padding:8px 14px;display:grid;grid-template-columns:auto 1fr;column-gap:8px;align-items:baseline}
.prw-due b,.prw-ch b{font:700 28px/1 var(--serif);font-variant-numeric:tabular-nums}.prw-due span,.prw-ch span{font-size:12.5px;font-weight:600}.prw-due small,.prw-ch small{grid-column:1/-1;font-size:11.5px;color:var(--os-mut);margin-top:3px;white-space:nowrap}
.prw-due.mid b{color:var(--amber)}.prw-due.bad{border-color:var(--red)}.prw-due.bad b{color:var(--red)}.prw-ch.good b{color:var(--green)}.prw-ch.mid b{color:var(--amber)}.prw-ch.bad b{color:var(--red)}
.prw-card{background:var(--os-wb);border:1px solid var(--os-bd);border-radius:12px;padding:12px 16px 14px}
.prw-card>h2{display:flex;align-items:center;gap:9px;font:700 15px "Public Sans",sans-serif;margin:0 0 10px;color:var(--ink)}
.prw-card>h2 i{font-style:normal;width:22px;height:22px;border-radius:50%;background:var(--os-acc);color:#fff;font-size:12px;display:grid;place-items:center;flex:none}
.prw-card>h2 span{margin-left:auto;font-size:12.5px;font-weight:600;color:var(--os-mut)}
.prw-pages{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:12px}
.prw-pg{width:70px;height:92px;border-radius:5px;background:#fffefb;color:#1c2330;border:1px solid #d9dee6;box-shadow:0 1px 2px rgba(0,0,0,.08);position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;overflow:hidden}
.prw-pg i{position:absolute;left:6px;top:4px;font:600 10.5px "Public Sans",sans-serif;font-style:normal;color:#8a93a1}
.prw-pg b{font:700 22px/1 var(--serif)}.prw-pg span{font-size:11px;color:#5b6676;max-width:66px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.prw-pg em{font-style:normal;font-size:9.5px;font-weight:700;color:#1f7a50;display:flex;align-items:center;gap:2px;margin-top:2px}.prw-pg em svg{width:9px;height:9px;stroke-width:3}.prw-pg em.q{color:#8a93a1;font-weight:600}
.prw-pg.done.good{border-bottom:4px solid #2f9e6b}.prw-pg.done.mid{border-bottom:4px solid #c9a23a}.prw-pg.done.bad{border-bottom:4px solid #d9534f}
.prw-pg.next{border:2px solid var(--os-acc);background:linear-gradient(to top,color-mix(in srgb,var(--os-acc) 16%,#fffefb) var(--f,0%),#fffefb var(--f,0%))}.prw-pg.next b{font:700 15px "Public Sans",sans-serif;color:var(--os-acc)}
.prw-pg.todo{background:none;border:1.5px dashed var(--os-bd);box-shadow:none}.prw-pg.todo i{color:var(--os-mut)}
.prw-next{display:flex;gap:10px;align-items:stretch;flex-wrap:wrap}
.prw-big{flex:1 1 300px;display:flex;align-items:center;gap:12px;border:0;border-radius:11px;background:var(--os-acc);color:#fff;padding:12px 18px;cursor:pointer;text-align:left;min-height:58px}
.prw-big svg{width:24px;height:24px;flex:none}.prw-big span{display:flex;flex-direction:column}.prw-big b{font-size:16.5px;font-weight:700}.prw-big small{font-size:12.5px;opacity:.85}
.prw-big.gold{background:var(--gold);color:#1d1503}.prw-big:hover:not(:disabled){filter:brightness(1.08)}.prw-big:disabled,.prw-alt:disabled{opacity:.45;cursor:default}
.prw-alt{flex:0 1 230px;display:flex;flex-direction:column;justify-content:center;border:1px solid var(--os-bd);border-radius:11px;background:none;padding:8px 16px;cursor:pointer;text-align:left;color:var(--ink)}
.prw-alt b{font-size:13.5px}.prw-alt small{font-size:12px;color:var(--os-mut)}.prw-alt:hover:not(:disabled){background:var(--os-hov)}
.prw-hint{margin:8px 0 0;font-size:12.5px;line-height:1.5;color:var(--os-mut)}.prw-hint.warn{color:var(--amber);font-weight:600}.prw-hint b{color:var(--ink)}
.prw-row{display:flex;align-items:center;gap:10px;margin-top:8px}.prw-row>.prw-hint,.prw-row>span:first-child{flex:1;margin:0}
.prw-lead{margin-bottom:6px;font-size:13px}.prw-lead .leadsel label{display:flex;align-items:center;gap:8px}.prw-lead .leadsel span{font-weight:600;color:var(--os-mut);font-size:12.5px;white-space:nowrap}.prw-lead select{max-width:340px;min-width:0;flex:1}.prw-lead small{display:block;margin-top:3px;color:var(--os-mut);font-size:12px}
.prw-cm{display:grid;grid-template-columns:30px minmax(0,1.3fr) minmax(0,1fr) auto 28px;gap:10px;align-items:center;padding:6px 0;border-top:1px solid color-mix(in srgb,var(--ink) 8%,transparent)}
.prw-cm.cand{grid-template-columns:30px minmax(0,1.3fr) minmax(0,1fr) auto 56px}
.prw-cn{display:flex;flex-direction:column;min-width:0}.prw-cn b{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.prw-cn small{font-size:12px;color:var(--os-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.prw-ca{font-size:12.5px;color:var(--os-mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.prw-x{width:28px;height:28px;border:0;background:none;border-radius:7px;display:grid;place-items:center;color:var(--os-mut)}button.prw-x{cursor:pointer}button.prw-x:hover{background:color-mix(in srgb,var(--red) 14%,transparent);color:var(--red)}.prw-x svg{width:14px;height:14px}
.prw-seats{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.prw-seats span{font-size:11.5px;font-weight:600;border-radius:6px;padding:2px 8px;border:1px dashed var(--os-bd);color:var(--os-mut);display:flex;align-items:center;gap:4px}.prw-seats span.on{border-style:solid;color:var(--green);border-color:color-mix(in srgb,var(--green) 40%,transparent);background:color-mix(in srgb,var(--green) 8%,transparent)}.prw-seats svg{width:11px;height:11px;stroke-width:2.6}
.prw-pick{margin-top:10px;padding:10px 12px;border-radius:10px;background:light-dark(#f3f5f8,#101a2b);border:1px solid var(--os-bd)}.prw-pick .prw-row{margin-top:0;margin-bottom:6px}
.prw-search{flex:1;display:flex;align-items:center;gap:8px;background:var(--os-wb);border:1px solid var(--os-bd);border-radius:8px;padding:0 10px;height:32px}.prw-search svg{width:15px;height:15px;color:var(--os-mut);flex:none}.prw-search input{flex:1;border:0;background:none;outline:0;font-size:13px;color:var(--ink);min-width:0}
.prw-rvs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.prw-rv{display:flex;flex-direction:column;gap:2px;text-align:left;border:1px solid var(--os-bd);border-left:4px solid #6b7280;border-radius:9px;background:none;padding:8px 10px;cursor:pointer;color:var(--ink);min-width:0}
.prw-rv b{font-size:13px;display:flex;align-items:center;gap:5px}.prw-rv b svg{width:12px;height:12px;color:var(--green);stroke-width:2.6}.prw-rv small{font-size:11.5px;color:var(--os-mut);white-space:normal;line-height:1.35}
.prw-rv.rv-qa{border-left-color:var(--os-acc)}.prw-rv.rv-pink{border-left-color:#d77fa1}.prw-rv.rv-red{border-left-color:var(--red)}.prw-rv.rv-gold{border-left-color:var(--gold)}
.prw-rv:hover:not(:disabled){background:var(--os-hov)}.prw-rv:disabled{cursor:default;opacity:.6}.prw-rv.done{opacity:1}.prw-rv.done small{color:var(--green);font-weight:600}
.prw-chips{display:flex;gap:8px;flex-wrap:wrap}
.prw-chip{flex:1 1 150px;display:flex;flex-direction:column;gap:1px;text-align:left;border:1.5px solid var(--os-bd);border-radius:10px;background:none;padding:8px 12px;cursor:pointer;color:var(--ink);min-width:0}
.prw-chip b{font-size:13.5px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}.prw-chip b i{font-style:normal;font-size:10.5px;font-weight:700;background:var(--gold);color:#1d1503;border-radius:5px;padding:0 6px}
.prw-chip span{font:700 17px var(--serif)}.prw-chip small{font-size:11.5px;color:var(--os-mut)}
.prw-chip.on{border-color:var(--os-acc);background:color-mix(in srgb,var(--os-acc) 9%,transparent);box-shadow:inset 0 0 0 1px var(--os-acc)}.prw-chip:hover:not(:disabled):not(.on){background:var(--os-hov)}.prw-chip:disabled{cursor:default}
.prw-libsum{display:flex;gap:12px;align-items:center;margin-bottom:6px}.prw-libsum .obar{width:120px;height:8px;flex:none;margin:0}.prw-libsum p{margin:0;font-size:13px;line-height:1.45}
.prw-lib{display:grid;grid-template-columns:26px minmax(0,1fr) auto 74px;gap:10px;align-items:center;padding:6px 0;border-top:1px solid color-mix(in srgb,var(--ink) 8%,transparent)}
.prw-lk{width:26px;height:26px;border-radius:7px;display:grid;place-items:center;background:color-mix(in srgb,#6475ef 16%,transparent);color:#6475ef}.prw-lk.mx{background:color-mix(in srgb,#1aa19a 16%,transparent);color:#11807a}.prw-lk svg{width:14px;height:14px}
.prw-ln{display:flex;flex-direction:column;min-width:0}.prw-ln b{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.prw-ln small{font-size:12px;color:var(--os-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.prw-str{font-size:12px;font-weight:700;font-variant-numeric:tabular-nums;display:flex;align-items:center;justify-content:flex-end}.prw-str .obar{width:40px;margin-right:6px}
.prw-bd{font-size:13px;margin-top:8px}.prw-bd div{display:flex;justify-content:space-between;gap:12px;padding:4px 0;border-top:1px solid color-mix(in srgb,var(--ink) 8%,transparent)}.prw-bd b{font-variant-numeric:tabular-nums;color:var(--green)}.prw-bd .neg b{color:var(--red)}.prw-bd .tot{font-weight:800;border-top:2px solid var(--ink)}.prw-bd .tot b{color:var(--ink)}
.prw-submit{display:flex;align-items:center;gap:14px;border-color:color-mix(in srgb,var(--gold) 55%,var(--os-bd))}.prw-submit>div:first-child{flex:1}.prw-submit h2{margin:0;font-size:15px}.prw-submit .prw-hint{margin-top:2px}.prw-submit .acts{display:flex;gap:8px;flex:none;margin:0}
.prw-empty{text-align:center;padding:28px 24px}.prw-empty>svg{width:40px;height:40px;opacity:.4;stroke-width:1.3}.prw-empty h2{display:block;font:700 20px var(--serif);margin:6px 0}.prw-empty p{color:var(--os-mut);margin:0 auto 12px;max-width:52ch;font-size:13.5px}.prw-empty .acts{justify-content:center;display:flex;margin-top:12px}
.prw-rfp{display:flex;align-items:center;gap:12px;text-align:left;padding:8px 0;border-top:1px solid color-mix(in srgb,var(--ink) 8%,transparent)}.prw-rfp>span{flex:1;min-width:0;display:flex;flex-direction:column}.prw-rfp b{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.prw-rfp small{font-size:12px;color:var(--os-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@container (max-width:640px){.prw-rvs{grid-template-columns:repeat(2,minmax(0,1fr))}.prw-head{flex-wrap:wrap}.prw-t{flex-basis:100%}.prw-cm,.prw-cm.cand{grid-template-columns:30px minmax(0,1fr) auto auto}.prw-ca{display:none}.prw-submit{flex-wrap:wrap}}
.q-pgblk{margin:0 -14px 14px;padding:0 14px 2px;border-left:3px solid #e2e6ec}.q-pgblk.done{border-left-color:#bfe3d0}.q-pgblk.now{border-left-color:#ecd9a0}
.q-pgbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font:600 12px "Public Sans",sans-serif;color:#5b6676;background:#f4f6f9;border-radius:6px;padding:4px 8px;margin-bottom:10px}.q-pgbar>b{color:#13284a;font-size:12.5px}
.q-by{display:flex;align-items:center;gap:6px;margin-right:auto}.q-by .oav{width:18px;height:18px;font-size:8.5px}
.q-pgbar .otag{background:#e9edf2;color:#5b6676}.q-pgbar .otag.good{background:#e3f4ea;color:#1f7a50}.q-pgbar .otag.mid{background:#fbf1d5;color:#8a6a12}.q-pgbar .otag.bad{background:#fbe3e1;color:#b3362f}
.bn.phub{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr)}.ph-top{position:sticky;top:-14px;z-index:2;background:var(--os-wb);margin:-14px -16px 0;padding:14px 16px 0}.ph-top .ph-tabs{margin-bottom:12px}.phub .ph-main{container-type:inline-size}
.ph-tabs{display:flex;gap:2px;border-bottom:1px solid var(--os-bd);margin:10px 0 12px;flex-wrap:wrap}
.ph-tabs button{border:0;background:none;padding:8px 14px;font-size:13.5px;font-weight:600;color:var(--os-mut);cursor:pointer;border-bottom:2.5px solid transparent;margin-bottom:-1px;display:flex;align-items:center;gap:6px;white-space:nowrap}
.ph-tabs button.on{color:var(--ink);border-bottom-color:var(--os-acc)}.ph-tabs button:hover{color:var(--ink)}.ph-tabs b{font-size:11px;background:light-dark(#e3e8ef,#26344c);border-radius:9px;padding:0 7px;line-height:18px;color:var(--ink)}
.ph-what{margin:0 0 12px;max-width:86ch}
.ph-card{display:grid;grid-template-columns:34px minmax(0,1fr) repeat(4,76px);gap:12px;align-items:center;width:100%;text-align:left;border:1px solid var(--os-bd);background:var(--os-wb);border-radius:12px;padding:10px 14px;margin-bottom:8px;cursor:pointer;color:var(--ink)}
.ph-card:hover{border-color:var(--os-acc)}.ph-ring .qring{display:block;width:30px;height:30px;background:radial-gradient(closest-side,var(--os-wb) 62%,transparent 65%),conic-gradient(var(--os-acc) calc(var(--p) * 1%),light-dark(#dfe4ec,#2a3953) 0)}
.ph-n{display:flex;flex-direction:column;min-width:0;gap:1px}.ph-n b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ph-n small{font-size:12px;color:var(--os-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ph-crew{display:flex;align-items:center;gap:3px;margin-top:3px}.ph-crew .oav{width:20px;height:20px;font-size:9px}.ph-crew i{font-style:normal;font-size:11px;margin-left:2px}.ph-crew em{font-style:normal;margin-left:6px;font-weight:600;color:var(--ink)}
.ph-k{display:flex;flex-direction:column;align-items:flex-end}.ph-k b{font:700 17px var(--serif);font-variant-numeric:tabular-nums}.ph-k small{font-size:11px;color:var(--os-mut)}.ph-k.good b{color:var(--green)}.ph-k.mid b{color:var(--amber)}.ph-k.bad b{color:var(--red)}
.ph-h{font:700 12.5px "Public Sans",sans-serif;color:var(--os-mut);margin:16px 0 4px;display:flex;gap:8px;align-items:center}.ph-h small{font-weight:600;background:light-dark(#e3e8ef,#26344c);border-radius:9px;padding:0 7px;color:var(--ink)}
.phx-acts{margin-top:14px;display:flex}
.ph-empty{display:flex;gap:14px;align-items:center;border:1.5px dashed var(--os-bd);border-radius:12px;padding:18px 20px;color:var(--os-mut)}.ph-empty svg{width:34px;height:34px;opacity:.45;flex:none;stroke-width:1.4}.ph-empty p{margin:0;font-size:13.5px;line-height:1.5;max-width:70ch}.ph-empty b{color:var(--ink)}
.ph-det{background:var(--os-wb);border:1px solid var(--os-bd);border-radius:0 0 12px 12px;border-top:0;padding:12px 16px 14px;margin:0 0 8px;font-size:13.5px}
.ph-det h2{display:none}.ph-det h3{font:700 12.5px "Public Sans",sans-serif;color:var(--os-mut);margin:12px 0 2px}.ph-det p{margin:0}.ph-det .odl{margin-top:10px}.ph-det .acts{margin-top:12px}
.ph-row{display:grid;grid-template-columns:minmax(0,1fr) 84px 60px 80px 120px;gap:10px;align-items:center;width:100%;text-align:left;border:0;border-top:1px solid color-mix(in srgb,var(--ink) 8%,transparent);background:none;padding:8px 8px;cursor:pointer;color:var(--ink);border-radius:8px}
.ph-row:hover{background:var(--os-hov)}.ph-row.on{background:var(--os-sel)}.ph-row .num{display:flex;flex-direction:column;align-items:flex-end;font-size:13.5px;font-weight:700;font-variant-numeric:tabular-nums}.ph-row .num small{font-size:11px;font-weight:400;color:var(--os-mut)}.ph-row .otag{justify-self:end}.ph-row.ph-hdr{cursor:default;font-size:11.5px;font-weight:700;color:var(--os-mut);border-top:0;padding-bottom:4px}.ph-row.ph-hdr:hover{background:none}.ph-row.ph-hdr .num{font-size:11.5px;font-weight:700}
@container (max-width:620px){.ph-card{grid-template-columns:34px minmax(0,1fr) repeat(2,70px)}.ph-card .ph-k:nth-of-type(n+5){display:none}}
.ph-lvl{display:flex;gap:14px;align-items:center;background:var(--os-wb);border:1px solid var(--os-bd);border-radius:12px;padding:12px 16px;margin-bottom:10px}.ph-lvl>div{flex:none;width:64px;height:64px;border-radius:50%;border:4px solid var(--teal);display:flex;flex-direction:column;align-items:center;justify-content:center}.ph-lvl>div b{font:700 22px/1 var(--serif)}.ph-lvl>div small{font-size:10.5px;color:var(--os-mut)}.ph-lvl p{margin:0;font-size:13px;line-height:1.5;color:var(--os-mut)}.ph-lvl p b{color:var(--ink)}
.ph-les{border-left:4px solid #6b7280;background:var(--os-wb);border-radius:8px;padding:8px 12px;margin-bottom:8px;border-top:1px solid var(--os-bd);border-right:1px solid var(--os-bd);border-bottom:1px solid var(--os-bd)}.ph-les.won{border-left-color:var(--green)}.ph-les.lost,.ph-les.rejected{border-left-color:var(--red)}.ph-les b{font-size:13.5px;display:flex;gap:8px;align-items:center}.ph-les p{margin:3px 0 0;font-size:13px;color:var(--os-mut)}
.px-sum{font-size:12.5px;color:var(--os-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.px-sum b{color:var(--ink)}
.px-in{display:inline-flex;align-items:center;gap:2px;justify-content:flex-end;width:100%}.px-in input{width:46px;border:1px solid light-dark(#b9cdea,#2c4770);border-radius:5px;background:light-dark(#f3f8ff,#132238);color:#1f5fae;font:600 13px "Public Sans",sans-serif;text-align:right;padding:1px 4px;height:20px;font-variant-numeric:tabular-nums}.px-in input:focus{outline:2px solid #1a8f6a;outline-offset:0}.px-in i{font-style:normal;color:var(--os-mut);font-size:12px;margin-right:2px}
.px-in button{width:18px;height:20px;border:1px solid var(--os-bd);background:var(--os-wb);border-radius:5px;font-size:13px;line-height:1;padding:0;cursor:pointer;color:var(--ink)}.px-in button:hover{background:var(--os-hov)}
.sh-t td.inl{font-weight:600}.sh-t td.in{overflow:visible}
.dpages{margin:8px 0}.dpgrow{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0 8px}.dpg{width:34px;height:42px;border-radius:4px;border:1px solid color-mix(in srgb,var(--ink) 25%,transparent);display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11px;font-weight:700;background:var(--card,#fff)}.dpg small{font-size:10px;font-weight:600;color:var(--mut)}.dpg.todo{border-style:dashed;background:none;color:var(--mut)}
.pgt-how{margin:0 0 10px}.pgt-stats{display:flex;flex-wrap:wrap;gap:8px 22px;font-size:14px;color:var(--mut);margin-bottom:12px}.pgt-stats b{color:var(--ink);font:700 18px var(--serif);font-variant-numeric:tabular-nums}.pgt-row{display:flex;align-items:center;gap:12px;margin-top:14px}
`;
// the desk and the phone reach these through the UI hooks, so desk.ts does not import this file
Object.assign(UI, { propAct, deskPagesHTML: p => (css(), deskPagesHTML(p)), openHub });
