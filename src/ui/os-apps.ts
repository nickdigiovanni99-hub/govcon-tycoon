// @ts-nocheck
// GovOS apps: the programs on the founder's workstation. Each app renders into an OS window (os.ts) as parts:
// a toolbar, a sidebar, the main view and a footer. Company actions keep their single source of truth: buttons
// carry the same data-act the desk apps use, and onDeskClick in desk.ts runs them. Window-only state (which
// folder, which slide) lives on the window and uses data-os commands handled here.
import * as A from '../api';
import { UI } from './hooks';
import { APPS as DESK_APPS, viewHTML, appBadge, comingUpEvents, btn, cost, leadSel, bdHTML, chanceCls, oppTags, quarterCard, deskState, officeHoursCard, scheduleCard } from './desk';
import { mails, threads, phoneStore, liveTexts, huddle, CHANNELS, members, chanUnread, ingest, msgUnread, mailUnread, phoneWhen, replyText, giveKudos } from './phone';
import { PLACES } from '../config/city';
import { mailParts as dispatchParts, mailCmd as dispatchCmd } from './os-mail';
import { binderyParts as repoParts, binderyCmd as repoCmd, docQuillParts, docGridParts, docPodiumParts, docCmd, isRepo } from './os-docs';
import { calParts as calendarParts, calCmd as calendarCmd } from './os-calendar';
import { relayParts as chatParts, relayCmd as chatCmd } from './os-chat';
const { G, money, moneyShort, dateLabel, clockLabel, buyer, agency, vehicle, winChance, rel, FUNCTIONS, CPARS, hasCert, pastPerfCount, ttm } = A as any;
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = d => dateLabel(d, { month: 'short', day: 'numeric' });
const initials = (n: string) => String(n).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const hue = (s: string) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360; };
const av = (name: string, cls = '') => `<span class="oav ${cls}" style="--h:${hue(name)}">${esc(initials(name))}</span>`;
export const ic = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const pct = (v: number) => `${Math.round(v)}%`;

// ---------- glyphs ----------
const GL = {
  overview: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',
  mail: 'M3.5 6.5A1.5 1.5 0 015 5h14a1.5 1.5 0 011.5 1.5v11A1.5 1.5 0 0119 19H5a1.5 1.5 0 01-1.5-1.5zM4 7l8 6 8-6',
  relay: 'M4 5h10a2 2 0 012 2v5a2 2 0 01-2 2H9l-4 3v-3H4a2 2 0 01-2-2V7a2 2 0 012-2zM18 9h.5A1.5 1.5 0 0120 10.5v5a1.5 1.5 0 01-1.5 1.5H18v3l-3.5-3H11',
  crm: 'M12 3a9 9 0 110 18 9 9 0 010-18zM12 7.5a4.5 4.5 0 110 9 4.5 4.5 0 010-9zM12 11.2a.8.8 0 110 1.6.8.8 0 010-1.6zM12 3v3M21 12h-3',
  quill: 'M6 3h8l5 5v13H6zM14 3v5h5M9 12h7M9 15.5h7M9 19h4',
  grid: 'M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16',
  podium: 'M3 4h18v11H3zM12 15v3.5M8 21l4-2.5 4 2.5M7 11.5l3-3 2.5 2.5L17 6.5',
  books: 'M6 3h12a1 1 0 011 1v16a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1zM8 6.5h8v3.5H8zM8.5 13.5h.01M12 13.5h.01M15.5 13.5h.01M8.5 17h.01M12 17h.01M15.5 17h.01',
  bindery: 'M3 7.5A2 2 0 015 5.5h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2zM3 10h18',
  roster: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0M16 4.6a3.5 3.5 0 010 6.8M18 14.2A6 6 0 0121.5 20',
  cal: 'M4 6h16v14H4zM4 10h16M8 3.5v4M16 3.5v4',
  atlas: 'M9 4L3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5zM9 4v13.5M15 6.5V20',
  settings: 'M12 9a3 3 0 110 6 3 3 0 010-6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
  doc: 'M6 3h8l5 5v13H6zM14 3v5h5',
  folder: 'M3 7.5A2 2 0 015 5.5h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z',
  search: 'M10.5 4a6.5 6.5 0 104.6 11.1L20 20M10.5 4a6.5 6.5 0 010 13',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z',
  archive: 'M3 4h18v4H3zM5 8v12h14V8M10 12h4',
  unread: 'M3.5 6.5A1.5 1.5 0 015 5h14a1.5 1.5 0 011.5 1.5v11A1.5 1.5 0 0119 19H5a1.5 1.5 0 01-1.5-1.5zM4 7l8 6 8-6',
  inbox: 'M3 13l2.5-8h13L21 13v6H3zM3 13h5l1.5 2.5h5L16 13h5',
  hash: 'M5 9h15M4 15h15M10 3L8 21M16 3l-2 18',
  play: 'M7 4.5v15l12-7.5z',
  left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7',
  pin: 'M12 2.5a7 7 0 00-7 7c0 5 7 12 7 12s7-7 7-12a7 7 0 00-7-7zm0 4.5a2.5 2.5 0 110 5 2.5 2.5 0 010-5z',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  sheet: 'M4 4h16v16H4zM4 9h16M10 4v16',
  slides: 'M3 5h18v12H3zM8 21h8M12 17v4',
};
const DESK_IC: Record<string, string> = {}; for (const a of DESK_APPS) if (a.id) DESK_IC[a.id] = a.ic;

// ---------- the app registry ----------
// tile colors: a gradient per app. kind 'desk' hosts a desk view; tabs host several.
export type OSApp = { id: string; name: string; what: string; glyph: string; c: [string, string]; w: number; h: number; grp: string;
  desk?: string; tabs?: [string, string, string][]; render?: (w) => Parts; cmd?: (w, c: string, v: string, el: HTMLElement) => boolean; input?: (w, k: string, v: string) => void; badge?: () => { n: number; hot: boolean } };
export type Parts = { main: string; side?: string; tool?: string; foot?: string; cls?: string; sub?: string; title?: string };
const deskApp = (id: string, name: string, what: string, c: [string, string], grp: string, w = 980, h = 720): OSApp => ({ id, name, what, glyph: DESK_IC[id], c, w, h, grp, desk: id });
const sumBadge = (...ids: string[]) => () => { let n = 0, hot = false; for (const i of ids) { const b = appBadge(i); n += b.n; hot = hot || b.hot; } return { n, hot }; };

export const OSAPPS: OSApp[] = [
  { id: 'overview', name: 'Overview', what: 'Company dashboard', glyph: GL.overview, c: ['#2b4f8a', '#13284a'], w: 1080, h: 760, grp: 'Work', desk: 'dash' },
  { id: 'mail', name: 'Dispatch', what: 'Mail', glyph: GL.mail, c: ['#3d86f0', '#1d55b8'], w: 1080, h: 680, grp: 'Work', badge: () => { const n = mailUnread() + (UI.simUnread?.() || 0); return { n, hot: n > 0 }; } },
  { id: 'relay', name: 'Relay', what: 'Texts and team chat', glyph: GL.relay, c: ['#2fbf7f', '#11855a'], w: 920, h: 640, grp: 'Work', badge: () => { const n = msgUnread(); return { n, hot: n > 0 }; } },
  { id: 'crm', name: 'Beacon', what: 'CRM: pipeline, accounts, partners', glyph: GL.crm, c: ['#e7b54a', '#b07d18'], w: 1120, h: 760, grp: 'Work', badge: sumBadge('pipe', 'partners'),
    tabs: [['home', 'Overview', ''], ['pipe', 'Pipeline', 'pipe'], ['offices', 'Accounts', 'offices'], ['partners', 'Partners', 'partners'], ['rivals', 'Competitors', 'rivals'], ['sled', 'State and local', 'sled'], ['vehicles', 'Contract vehicles', 'vehicles']] },
  { id: 'quill', name: 'Quill', what: 'Word processor: proposals', glyph: GL.quill, c: ['#6475ef', '#3a46b8'], w: 1080, h: 760, grp: 'Office', badge: sumBadge('props') },
  { id: 'grid', name: 'Tabula', what: 'Spreadsheets: pricing and statements', glyph: GL.grid, c: ['#28b38a', '#0f7a5a'], w: 1000, h: 660, grp: 'Office' },
  { id: 'podium', name: 'Podium', what: 'Slides: orals and business reviews', glyph: GL.podium, c: ['#f08a5b', '#c4532b'], w: 1000, h: 680, grp: 'Office' },
  { id: 'books', name: 'Tally', what: 'Finance: cash, statements, invoices, loans', glyph: GL.books, c: ['#1aa19a', '#0b6762'], w: 1040, h: 720, grp: 'Company',
    tabs: [['daily', 'Cash and loans', 'fin'], ['overview', 'Overview', 'fin'], ['pnl', 'Income statement', 'fin'], ['contracts', 'By contract', 'fin'], ['ledger', 'Transactions', 'fin'], ['inv', 'Invoices', '']] },
  { id: 'bindery', name: 'Bindery', what: 'Document hub', glyph: GL.bindery, c: ['#8b6ae6', '#5a3fb0'], w: 1040, h: 680, grp: 'Office' },
  { id: 'roster', name: 'Roster', what: 'People: team, org chart, hiring', glyph: GL.roster, c: ['#ec6a8f', '#b8365e'], w: 1120, h: 760, grp: 'Company', badge: sumBadge('hire', 'team'),
    tabs: [['team', 'Team', 'team'], ['org', 'Org chart', 'org'], ['hire', 'Hiring', 'hire']] },
  { id: 'cal', name: 'Calendar', what: 'Meetings, invitations and deadlines', glyph: GL.cal, c: ['#ffffff', '#e9edf3'], w: 1080, h: 680, grp: 'Work', badge: () => { const n = A.meetings().filter(m => m.st === 'inv').length; return { n, hot: n > 0 }; } },
  deskApp('contracts', 'Contracts', 'Contract delivery and CPARS', ['#3c6fb4', '#234a85'], 'Company'),
  deskApp('caps', 'Capabilities', 'Company skill tree', ['#5a86c9', '#2f5a99'], 'Company', 940, 660),
  deskApp('creds', 'Certifications', 'Set-asides and credentials', ['#4b9a6e', '#2b6b48'], 'Company', 920, 660),
  deskApp('office', 'Facilities', 'Office, leases and amenities', ['#7a8798', '#4b5768'], 'Company'),
  deskApp('acq', 'Acquisitions', 'Buy other firms', ['#c58b2a', '#8f5f12'], 'Company', 940, 660),
  deskApp('me', 'Founder', 'You: skills, pay and perks', ['#41566f', '#24344a'], 'You', 960, 700),
  deskApp('homes', 'Homes', 'Where you live', ['#d88a4b', '#a65a22'], 'You', 940, 680),
  deskApp('breaks', 'Breaks', 'Short games that sharpen you', ['#9a5bd6', '#6a32a5'], 'You', 920, 680),
  deskApp('ach', 'Achievements', 'Milestones', ['#d4a93a', '#9a7414'], 'You', 900, 640),
  { id: 'atlas', name: 'Atlas', what: 'Maps and directions', glyph: GL.atlas, c: ['#43a9e8', '#1d6fb0'], w: 980, h: 640, grp: 'You' },
  deskApp('guide', 'Guide', 'How the game works', ['#5d6b7e', '#3a4657'], 'System', 900, 680),
  deskApp('log', 'Activity', 'Everything that happened', ['#6b7788', '#454f5e'], 'System', 820, 680),
  { id: 'settings', name: 'Settings', what: 'Appearance, desktop and schedule', glyph: GL.settings, c: ['#8a94a3', '#5b6470'], w: 860, h: 620, grp: 'System' },
];
export const APP_BY: Record<string, OSApp> = {}; for (const a of OSAPPS) APP_BY[a.id] = a;
export const PINNED = ['overview', 'mail', 'relay', 'crm', 'quill', 'grid', 'podium', 'books', 'bindery', 'roster', 'cal', 'contracts'];
export const GROUPS = ['Work', 'Office', 'Company', 'You', 'System'];
/** Where a desk app id lives on the OS: which app, which tab. */
export function deskRoute(id: string, arg?: string): { app: string; tab?: string; sub?: any } {
  if (id === 'props') { const S = G.S, p = arg && S.props.find(x => x.id === arg || x.opp.id === arg); return { app: 'quill', sub: p ? { doc: p.id } : {} }; }
  for (const a of OSAPPS) {
    if (a.desk === id) return { app: a.id };
    const t = a.tabs?.find(x => x[2] === id && x[0] === id) || (id === 'fin' && a.id === 'books' ? ['', '', 'fin'] : null);
    if (t) return { app: a.id, tab: id === 'fin' ? undefined : t[0] };
  }
  return { app: APP_BY[id] ? id : 'overview' };
}
/** A window's app as a desk id, for the desk's "current app" (badges, keyboard). */
export function deskIdOf(w): string { const a = APP_BY[w.id]; if (a.desk) return a.desk; const t = a.tabs?.find(x => x[0] === (w.tab || a.tabs[0][0])); return (t && t[2]) || (w.id === 'quill' ? 'props' : 'dash'); }

export function tileHTML(id: string, cls = '') {
  const a = APP_BY[id]; if (!a) return '';
  if (id === 'cal') { const S = G.S, g = S ? A.gameDate(S.day) : new Date(); return `<span class="otile cal ${cls}" aria-hidden="true"><i>${g.toLocaleDateString('en-US', { weekday: 'short' })}</i><b>${g.getDate()}</b></span>`; }
  return `<span class="otile ${cls}" style="--a:${a.c[0]};--b:${a.c[1]}" aria-hidden="true">${ic(a.glyph)}</span>`;
}

// ---------- shared bits ----------
const sideList = (items: [string, string, string, string?][], cur: string, cmd = 'tab') => items.map(([k, label, glyph, extra]) =>
  `<button class="oside-i ${cur === k ? 'on' : ''}" data-os="${cmd}" data-v="${esc(k)}" aria-current="${cur === k}">${glyph ? ic(glyph) : ''}<span>${label}</span>${extra || ''}</button>`).join('');
const cnt = (n: number, hot = false) => n ? `<b class="ocnt ${hot ? 'hot' : ''}">${n > 99 ? '99+' : n}</b>` : '';
const empty = (t: string, glyph = GL.doc) => `<div class="oempty">${ic(glyph)}<p>${t}</p></div>`;

// ---------- desk-hosted apps (single view or tabs) ----------
function deskParts(w): Parts {
  const a = APP_BY[w.id];
  if (a.desk) return { main: viewHTML(a.desk) };
  const tab = w.tab || a.tabs[0][0], t = a.tabs.find(x => x[0] === tab) || a.tabs[0];
  const items = a.tabs.map(([k, l, d]) => { const b = d && d !== 'fin' ? appBadge(d) : { n: 0, hot: false }; return [k, l, TAB_GLYPH[k] || '', cnt(b.n, b.hot)] as [string, string, string, string]; });
  const side = `<p class="oside-h">${esc(a.name)}</p>${sideList(items, t[0])}`;
  let main = '';
  if (a.id === 'crm' && t[0] === 'home') main = crmHome();
  else if (a.id === 'books' && t[0] === 'inv') main = invoices();
  else { if (t[2] === 'fin') deskState.fin = t[0]; main = viewHTML(t[2]); }
  return { side, main, sub: t[1] };
}
const TAB_GLYPH = { home: GL.overview, pipe: 'M3 5h18l-7 8v6l-4 2v-8z', offices: 'M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6', partners: 'M8 12l3 3 5-6M2 12l5-5 4 2 4-2 5 5-9 9z', rivals: 'M4 20l5-9 4 5 3-4 4 8z', sled: 'M4 21V10l8-6 8 6v11M2 21h20', vehicles: 'M4 6h16v12H4zM4 10h16M8 14h3',
  daily: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 110 5 2.5 2.5 0 010-5z', overview: GL.overview, pnl: 'M4 20V10m6 10V4m6 16v-7m4 7H2', contracts: 'M4 4h16v16H4zM8 9h8M8 13h8M8 17h5', ledger: 'M4 5h16M4 10h16M4 15h16M4 20h10', inv: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  team: GL.roster, org: 'M10 3h4v4h-4zM4 17h4v4H4zm12 0h4v4h-4zm-6 0h4v4h-4zM12 7v5M6 17v-3h12v3M12 12v5', hire: 'M15 12a4 4 0 100-8 4 4 0 000 8zM7 21c0-4 4-7 8-7s8 3 8 7zM5 8V5H3v3H0v2h3v3h2v-3h3V8z' };

function crmHome() {
  const S = G.S, tr = S.opps.filter(o => o.tracked), wv = tr.filter(o => o.tier !== 'vehicle').reduce((a, o) => a + o.value * winChance(o, S.props.find(p => p.opp.id === o.id) || null) / 100, 0);
  const st = [['Forecast', tr.filter(o => o.stage === 'forecast' && !S.props.some(p => p.opp.id === o.id))], ['Sources sought', tr.filter(o => o.stage === 'sources')], ['RFP open', tr.filter(o => o.stage === 'rfp' && !S.props.some(p => p.opp.id === o.id))]] as [string, any[]][];
  const writing = S.props.filter(p => !p.submitted).map(p => p.opp), sub = S.props.filter(p => p.submitted).map(p => p.opp);
  const rows = [...st, ['Writing', writing], ['Submitted', sub]] as [string, any[]][];
  const max = Math.max(1, ...rows.map(r => r[1].reduce((a, o) => a + (o.tier === 'vehicle' ? 0 : o.value), 0)));
  const wr = S.stats.wins + S.stats.losses ? Math.round(S.stats.wins / (S.stats.wins + S.stats.losses) * 100) : null;
  const accts = Object.entries(S.relations || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const partners = Object.keys(S.partners || {}).length;
  const recent = S.log.filter(l => /\b(won|lost|RFP|sources sought|award|teaming|meeting|met with)\b/i.test(l.text)).slice(0, 6);
  return `<div class="ohero"><div><h1>Pipeline overview</h1><p>${tr.length} pursuits tracked, ${S.props.filter(p => !p.submitted).length} proposals in writing, ${sub.length} awaiting award.</p></div>
    <div class="ohero-act">${btn('Scan SAM ' + cost('scan'), 'do', 'scan', 'sm')} <button class="btn sm pri" data-os="tab" data-v="pipe">Open the pipeline</button></div></div>
    <div class="okpis">${[['Weighted pipeline', moneyShort(wv), 'value times win chance'], ['Win rate', wr == null ? '–' : wr + '%', `${S.stats.wins} won, ${S.stats.losses} lost`], ['Past performance', String(pastPerfCount()), 'references you can cite'], ['Partners', String(partners), 'firms you know'], ['Reputation', String(Math.round(S.rep)), 'with buyers']].map(([l, v, n]) => `<div class="okpi"><span>${l}</span><b>${v}</b><small>${n}</small></div>`).join('')}</div>
    <div class="ocols2"><section class="ocard"><h2>Funnel</h2><div class="ofun">${rows.map(([n, os]) => { const v = os.reduce((a, o) => a + (o.tier === 'vehicle' ? 0 : o.value), 0); return `<div class="ofun-r"><span>${n}</span><div class="ofun-b"><i style="width:${Math.max(2, v / max * 100)}%"></i></div><b>${os.length}</b><small>${v ? moneyShort(v) : '–'}</small></div>`; }).join('')}</div></section>
    <section class="ocard"><h2>Top accounts</h2>${accts.length ? `<table class="otbl"><thead><tr><th>Buying office</th><th class="num">Relationship</th><th class="num">Pursuits</th></tr></thead><tbody>${accts.map(([id, r]) => { const b = buyer(id); return b ? `<tr data-os="tab" data-v="offices"><td><b>${esc(b.short)}</b><small>${esc(b.name)}</small></td><td class="num"><span class="obar"><i style="width:${Math.min(100, r)}%"></i></span>${Math.round(r)}</td><td class="num">${S.opps.filter(o => o.tracked && o.office === id).length}</td></tr>` : ''; }).join('')}</tbody></table>` : empty('No relationships yet. Research a buying office under Accounts.')}</section></div>
    <section class="ocard"><h2>Recent activity</h2>${recent.length ? `<ul class="ofeed">${recent.map(l => `<li class="${l.kind}"><time>${day(l.day)}</time><span>${esc(l.text)}</span></li>`).join('')}</ul>` : '<p class="sub">Nothing yet.</p>'}</section>`;
}
function invoices() {
  const S = G.S, q = (S.arq || []).slice().sort((a, b) => a.due - b.due), tot = q.reduce((a, x) => a + x.amt, 0), fq = A.factorQuote();
  const ctr = id => (S.contracts.find(c => c.id === id) || {}).title;
  return `<header class="ph"><div><h1>Invoices</h1><p>Every working day on a contract becomes an invoice. Agencies pay 30 days later, state portals on their own terms.</p></div>${fq.face >= 1000 ? `<div class="ph-act">${btn('Factor all for ' + moneyShort(fq.face - fq.fee), 'factor', '', 'gold')}</div>` : ''}</header>
    <section class="figs"><div class="fig"><span>Outstanding</span><strong>${moneyShort(tot)}</strong><small>${q.length} invoices</small></div><div class="fig"><span>Due in 7 days</span><strong>${moneyShort(q.filter(x => x.due <= S.day + 7).reduce((a, x) => a + x.amt, 0))}</strong><small>&nbsp;</small></div><div class="fig"><span>Due in 30 days</span><strong>${moneyShort(q.filter(x => x.due <= S.day + 30).reduce((a, x) => a + x.amt, 0))}</strong><small>&nbsp;</small></div></section>
    <section class="card scroll">${q.length ? `<table class="fin"><thead><tr><th>Due</th><th>Billed for</th><th class="num">Amount</th><th>Status</th></tr></thead><tbody>${q.slice(0, 120).map(x => `<tr><td>${day(x.due)}</td><td>${esc(x.m || ctr(x.c) || 'Contract work')}</td><td class="num">${money(x.amt)}</td><td>${x.due < S.day ? '<span class="pill bad">Late</span>' : x.due - S.day <= 3 ? `<span class="pill mid">In ${x.due - S.day} days</span>` : `<span class="pill">In ${x.due - S.day} days</span>`}</td></tr>`).join('')}</tbody></table>${q.length > 120 ? `<p class="sub">And ${q.length - 120} more.</p>` : ''}` : '<p class="empty">No invoices outstanding.</p>'}</section>`;
}

// ---------- Dispatch (mail) ----------
const MAIL_LABELS: [string, string][] = [['Contracting Officer', '#c0392b'], ['Contract Opportunities', '#1f5fae'], ['Proposal center', '#6475ef'], ['Partner desk', '#c9a23a'], ['HR', '#d24c74'], ['Finance', '#11706f'], ['Operations', '#5b6878'], ['Back office', '#8a6a3a']];
const labelColor = (f: string) => (MAIL_LABELS.find(x => x[0] === f) || ['', '#5b6878'])[1];
function mailParts(w): Parts {
  const st = phoneStore(); mailUnread();
  const all = mails(), box = w.sub.box || 'inbox', q = (w.sub.q || '').trim().toLowerCase();
  let list = all.filter(m => box === 'arch' ? !!st.arch[m.id] : !st.arch[m.id]);
  if (box === 'unread') list = list.filter(m => !st.read[m.id]);
  if (box.startsWith('from:')) list = list.filter(m => m.from === box.slice(5));
  if (q) list = list.filter(m => (m.subj + ' ' + m.body + ' ' + m.from).toLowerCase().includes(q));
  const unread = all.filter(m => !st.arch[m.id] && !st.read[m.id]).length;
  const side = `<p class="oside-h">Mailboxes</p>${sideList([['inbox', 'Inbox', GL.inbox, cnt(unread, true)], ['unread', 'Unread', GL.unread, ''], ['arch', 'Archive', GL.archive, '']], box, 'box')}
    <p class="oside-h">Senders</p>${MAIL_LABELS.map(([f, c]) => { const n = all.filter(m => m.from === f && !st.arch[m.id] && !st.read[m.id]).length; return `<button class="oside-i ${box === 'from:' + f ? 'on' : ''}" data-os="box" data-v="from:${esc(f)}"><i class="odot" style="--c:${c}"></i><span>${esc(f)}</span>${cnt(n)}</button>`; }).join('')}`;
  const sel = all.find(m => m.id === w.sub.mail);
  if (sel) st.read[sel.id] = 1;
  const rows = list.slice(0, 120).map(m => `<button class="ml-row ${st.read[m.id] ? '' : 'unread'} ${sel && sel.id === m.id ? 'on' : ''}" data-os="mail" data-v="${m.id}">${av(m.from)}<span class="ml-m"><span class="ml-top"><b>${esc(m.from)}</b><time>${phoneWhen(m.d)}</time></span><span class="ml-subj">${esc(m.subj)}</span><small>${esc(m.body.slice(0, 110))}</small></span></button>`).join('');
  const read = sel ? `<article class="ml-doc"><div class="ml-acts"><button class="obtn" data-os="arch" data-v="${sel.id}">${ic(GL.archive)}${st.arch[sel.id] ? 'Move to inbox' : 'Archive'}</button><button class="obtn" data-os="unread" data-v="${sel.id}">${ic(GL.unread)}Mark unread</button>${sel.app ? `<button class="obtn pri" data-os="open" data-v="${sel.app}">Open in ${esc(appNameForDesk(sel.app))}</button>` : ''}</div>
      <h1>${esc(sel.subj)}</h1><div class="ml-from">${av(sel.from, 'lg')}<span><b>${esc(sel.from)}</b> <i class="olabel" style="--c:${labelColor(sel.from)}">${esc(sel.from === 'HR' ? 'People' : sel.from.split(' ')[0])}</i><small>To ${esc(G.S.player.name)} · ${dateLabel(sel.d, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</small></span></div>
      <div class="ml-body">${sel.body.split('\n\n').map(p => { const i = p.indexOf('\n'); return `<p>${i < 0 ? esc(p) : `<b>${esc(p.slice(0, i))}</b><br>${esc(p.slice(i + 1))}`}</p>`; }).join('')}</div></article>`
    : empty(list.length ? 'Pick a message to read it.' : box === 'inbox' ? 'Inbox zero. Enjoy it while it lasts.' : 'Nothing here.', GL.mail);
  return { side, tool: `<label class="osrch">${ic(GL.search)}<input data-os-input="q" placeholder="Search mail" aria-label="Search mail" autocomplete="off"></label><span class="osp"></span><button class="obtn" data-os="allread">${ic(GL.check)}Mark all read</button>`,
    main: `<div class="ml"><div class="ml-list" data-keep="list">${rows || `<p class="sub" style="padding:16px">${q ? 'No mail matches.' : 'No messages.'}</p>`}</div><div class="ml-read" data-keep="read">${read}</div></div>`, cls: 'fill', sub: `${box === 'inbox' ? 'Inbox' : box === 'arch' ? 'Archive' : box === 'unread' ? 'Unread' : box.slice(5)} · ${unread} unread` };
}
function mailCmd(w, c, v) {
  const st = phoneStore();
  if (c === 'box') { w.sub.box = v; w.sub.mail = ''; return true; }
  if (c === 'mail') { w.sub.mail = v; return true; }
  if (c === 'arch') { if (st.arch[v]) delete st.arch[v]; else { st.arch[v] = G.S.day; UI.osNotify?.('Archived', '', null, true); } w.sub.mail = ''; return true; }
  if (c === 'unread') { delete st.read[v]; w.sub.mail = ''; return true; }
  if (c === 'allread') { for (const m of mails()) st.read[m.id] = 1; return true; }
  return false;
}
export function appNameForDesk(id: string) { const r = deskRoute(id); const a = APP_BY[r.app]; const t = a.tabs?.find(x => x[0] === r.tab); return t ? `${a.name} ${t[1].toLowerCase()}` : a.name; }

// ---------- Relay (texts and team chat) ----------
function relayParts(w): Parts {
  const S = G.S, st = phoneStore(), live = ingest(), th = threads(), h = S.employees.length ? huddle() : {};
  let t = w.sub.t || (th[0] ? 't:' + th[0].t : S.employees.length ? 'c:general' : '');
  const side = `<p class="oside-h">Direct messages</p>${th.length ? th.slice(0, 40).map(x => { const nm = (st.names[x.t] || x.t).replace(/ \(.*\)$/, ''); return `<button class="oside-i rlt ${t === 't:' + x.t ? 'on' : ''} ${x.unread ? 'unread' : ''}" data-os="thread" data-v="t:${esc(x.t)}">${av(nm, 'sm')}<span><b>${esc(nm)}</b><small>${x.last.from === 'me' ? 'You: ' : ''}${esc(x.last.text.slice(0, 60))}</small></span>${x.unread ? '<i class="odot" style="--c:var(--os-acc)"></i>' : ''}</button>`; }).join('') : '<p class="oside-e">No texts yet.</p>'}
    <p class="oside-h">Huddle channels</p>${S.employees.length ? CHANNELS.map(c => { const n = chanUnread(c.id); return `<button class="oside-i ${t === 'c:' + c.id ? 'on' : ''} ${n ? 'unread' : ''}" data-os="thread" data-v="c:${c.id}">${ic(GL.hash)}<span>${esc(c.name)}</span>${cnt(n)}</button>`; }).join('') : '<p class="oside-e">Hire people and your team channels fill up here.</p>'}`;
  let main = '', sub = '';
  if (t.startsWith('t:')) {
    const k = t.slice(2), name = st.names[k] || k, ms = st.msgs.filter(m => m.t === k);
    st.tread[k] = S.day * 24 + S.hour;
    const open = live.filter(l => l.t === k && l.replies && !st.done[l.key]);
    const bub = ms.map((m, i) => { const prev = ms[i - 1]; return `${!prev || prev.d !== m.d ? `<p class="rl-stamp">${phoneWhen(m.d)}</p>` : ''}<div class="rl-b ${m.from === 'me' ? 'me' : ''}"><p>${esc(m.text)}</p><time>${clockLabel(m.h)}</time></div>`; }).join('');
    main = `<div class="rl"><header class="rl-h">${av(name)}<span><b>${esc(name.replace(/ \(.*\)$/, ''))}</b><small>${esc(/\(/.test(name) ? name.replace(/^.*\((.*)\)$/, '$1') : k.startsWith('e:') ? 'Your team' : k.startsWith('p:') ? 'Partner' : 'Text message')}</small></span></header>
      <div class="rl-conv" data-keep="conv" data-bottom="${esc(t)}">${bub || '<p class="rl-stamp">No messages.</p>'}</div>
      <footer class="rl-f">${open.length ? open.map(l => `<div class="rl-replies">${l.replies.map((r, i) => `<button class="rl-chip" data-os="reply" data-v="${esc(l.key)}|${i}">${esc(r.label)}${r.note ? `<small>${esc(r.note)}</small>` : ''}</button>`).join('')}</div>`).join('') : '<p class="rl-none">Nothing to answer. Replies show up here when someone needs a decision.</p>'}</footer></div>`;
    sub = name.replace(/ \(.*\)$/, '');
  } else if (t.startsWith('c:')) {
    const ch = t.slice(2), c = CHANNELS.find(x => x.id === ch), posts = (h[ch] || []), m = members(ch), wk = Math.floor(S.day / 7), given = st.kudos[ch] === wk;
    if (posts.length) st.hread[ch] = posts[posts.length - 1].id;
    main = `<div class="rl"><header class="rl-h"><span class="rl-hash">#</span><span><b>${esc(c.name)}</b><small>${m.length} member${m.length === 1 ? '' : 's'}</small></span></header>
      <div class="rl-conv chan" data-keep="conv" data-bottom="${esc(t)}">${posts.length ? posts.slice(-80).map((p, i, a) => `${!a[i - 1] || a[i - 1].d !== p.d ? `<p class="rl-stamp">${phoneWhen(p.d)}</p>` : ''}<div class="rl-post">${av(p.who, p.bot ? 'bot' : '')}<div><b>${esc(p.who)}</b>${p.h != null ? `<time>${clockLabel(p.h)}</time>` : ''}<p>${esc(p.text)}</p></div></div>`).join('') : '<p class="rl-stamp">Quiet so far.</p>'}</div>
      <footer class="rl-f"><div class="rl-replies"><button class="rl-chip" data-os="kudos" data-v="${ch}" ${given || !m.length ? 'disabled' : ''}>${given ? 'You gave this team a shout-out this week' : `Give #${esc(c.name)} a shout-out`}<small>${given ? 'Once a week per channel.' : `1 energy. Morale +2 for ${m.length} ${m.length === 1 ? 'person' : 'people'}.`}</small></button></div></footer></div>`;
    sub = '#' + c.name;
  } else main = empty('No conversations yet. Partners, staff, family and friends text you here.', GL.relay);
  return { side, main, cls: 'fill', sub };
}
function relayCmd(w, c, v) {
  if (c === 'thread') { w.sub.t = v; return true; }
  if (c === 'reply') { const r = replyText(v); if (r) A.toast(r, 'bad'); else if (r === '') UI.afterAction(); return true; }
  if (c === 'kudos') { const r = giveKudos(v); if (r) A.toast(r, 'bad'); else if (r === '') UI.afterAction(); return true; }
  return false;
}

// ---------- Bindery (document hub) ----------
const FOLDERS: [string, string, string][] = [['pp', 'Past performance', 'CPARS and finished contracts you can cite'], ['props', 'Proposals', 'Drafts, submissions and results'], ['cap', 'Capability statements', 'One-pagers for buyers and partners'], ['ctr', 'Contracts', 'Active awards'], ['cert', 'Certifications', 'Set-aside status and registrations'], ['rep', 'Reports', 'Weekly team reports and business reviews']];
type File = { id: string; name: string; kind: 'doc' | 'sheet' | 'slides' | 'pdf' | 'folder'; meta: string; when?: number; tag?: string; tagc?: string; open?: [string, any]; act?: string; detail?: () => string };
function pastBids() {
  const S = G.S, out = [];
  for (const l of S.log) { const m = /\b(You won|won the|awarded)\b/i.test(l.text) ? 'Won' : /\b(lost|not selected|unsuccessful)\b/i.test(l.text) ? 'Lost' : ''; if (m && /\b(bid|proposal|award|contract|won|lost)\b/i.test(l.text)) out.push({ l, m }); if (out.length >= 40) break; }
  return out;
}
export function folderFiles(f: string): File[] {
  const S = G.S;
  if (f === 'pp') {
    const out: File[] = [];
    for (const [i, p] of S.pastPerf.entries()) out.push({ id: 'pp' + i, name: `${p.title}.pdf`, kind: 'pdf', meta: `${agency(p.agency)?.name || p.agency}${p.annual ? ' · ' + moneyShort(p.annual) + '/yr' : ''}`, tag: p.bad ? 'Not citable' : 'CPARS ' + CPARS[p.rating], tagc: p.bad ? 'bad' : p.rating >= 4 ? 'good' : 'mid',
      detail: () => ppDetail(p.title, agency(p.agency)?.name || p.agency, p.annual, null, p.rating, p.bad) });
    for (const c of S.contracts) if (c.monthsDone >= 3 || c.cpars.length) out.push({ id: 'c' + c.id, name: `${c.title} (active).pdf`, kind: 'pdf', meta: `${buyer(c.office || c.agency)?.short || ''} · month ${c.monthsDone} of ${c.months}`, tag: c.cpars.length ? 'CPARS ' + CPARS[Math.round(c.avgCpars)] : 'Rating pending', tagc: c.avgCpars >= 4 ? 'good' : c.avgCpars >= 3 ? 'mid' : c.cpars.length ? 'bad' : '',
      detail: () => ppDetail(c.title, buyer(c.office || c.agency)?.name, c.annual, c, Math.round(c.avgCpars), false) });
    return out;
  }
  if (f === 'props') {
    const out: File[] = S.props.map(p => ({ id: 'p' + p.id, name: `${p.opp.title}, volume I.qdoc`, kind: 'doc', meta: p.submitted ? `Submitted · decision around ${day(p.awardDay)}` : `${Math.round(p.progress)}% written · due ${day(p.opp.due)}`, tag: p.submitted ? 'Submitted' : 'Draft', tagc: p.submitted ? 'good' : 'mid', open: ['quill', { doc: p.id }] }));
    for (const p of S.props) if (p.opp.tier !== 'vehicle' && p.opp.tier !== 'micro') out.push({ id: 'ps' + p.id, name: `${p.opp.title}, price volume.tab`, kind: 'sheet', meta: `${p.price[0].toUpperCase() + p.price.slice(1)} price`, open: ['grid', { sheet: 'p:' + p.id }] });
    for (const p of S.props) if ((p as any).orals) out.push({ id: 'po' + p.id, name: `${p.opp.title}, orals.deck`, kind: 'slides', meta: (p as any).orals.done ? 'Presented' : `Orals ${day((p as any).orals.day)}`, open: ['podium', { deck: 'o:' + p.id, slide: 0 }] });
    for (const [i, b] of pastBids().entries()) out.push({ id: 'b' + i, name: b.l.text.replace(/\.\s.*$/, '').slice(0, 90), kind: 'pdf', meta: 'Result notice', when: b.l.day, tag: b.m, tagc: b.m === 'Won' ? 'good' : 'bad' });
    return out;
  }
  if (f === 'cap') return [{ id: 'capst', name: `${S.player.company} capability statement.qdoc`, kind: 'doc', meta: 'Updates itself from your company record', open: ['quill', { doc: 'cap' }] }, { id: 'capdeck', name: 'Company overview.deck', kind: 'slides', meta: 'For partner and customer meetings', open: ['podium', { deck: 'co', slide: 0 }] }];
  if (f === 'ctr') return S.contracts.map(c => ({ id: 'k' + c.id, name: `${c.title}.pdf`, kind: 'pdf', meta: `${buyer(c.office || c.agency)?.short || ''} · ${moneyShort(c.annual)}/yr · ${c.months - c.monthsDone} months left`, tag: A.isStopped(c) ? 'Stop-work' : c.cpars.length ? 'CPARS ' + CPARS[Math.round(c.avgCpars)] : 'New', tagc: A.isStopped(c) ? 'bad' : c.avgCpars >= 4 ? 'good' : '', open: ['contracts', {}] }));
  if (f === 'cert') {
    const out: File[] = A.CERTS.map(c => ({ id: 'ce' + c.id, name: `${c.full}.pdf`, kind: 'pdf', meta: c.rule, tag: hasCert(c.id) ? 'Active' : 'Not held', tagc: hasCert(c.id) ? 'good' : '', open: ['creds', {}] }));
    out.unshift({ id: 'sam', name: 'SAM registration.pdf', kind: 'pdf', meta: S.registered ? 'Active registration and UEI' : 'Not registered yet', tag: S.registered ? 'Active' : 'Missing', tagc: S.registered ? 'good' : 'bad', act: S.registered ? '' : btn('Register now', 'do', 'register', 'sm pri') });
    return out;
  }
  if (f === 'rep') {
    const out: File[] = [];
    if (quarterList().length) out.push({ id: 'qbr', name: 'Quarterly business review.deck', kind: 'slides', meta: `${quarterList().length} quarters on record`, open: ['podium', { deck: 'qbr', slide: 0 }] });
    out.push({ id: 'pl', name: 'Income statement.tab', kind: 'sheet', meta: `${S.months.length} months closed`, open: ['grid', { sheet: 'pnl' }] });
    for (const r of (S.reports || []).slice().reverse().slice(0, 20)) out.push({ id: 'r' + r.day, name: `Team report, ${A.reportLabel(r).toLowerCase()}.pdf`, kind: 'pdf', meta: r.sections.map(s => s.title).join(', '), when: r.day, detail: () => `<h2>${esc(A.reportLabel(r))}</h2>${r.sections.map(s => `<h3>${esc(s.title)}</h3>${s.lines.map(l => `<p>${esc(l)}</p>`).join('')}`).join('')}` });
    return out;
  }
  return [];
}
function ppDetail(title, cust, annual, c, rating, bad) {
  return `<h2>${esc(title)}</h2><dl class="odl"><dt>Customer</dt><dd>${esc(cust || '')}</dd>${annual ? `<dt>Value</dt><dd>${moneyShort(annual)} a year</dd>` : ''}${c ? `<dt>Period</dt><dd>Month ${c.monthsDone} of ${c.months}, since ${day(c.startDay)}</dd><dt>Staffing now</dt><dd>${pct(A.coverage(c).cov * 100)}</dd>` : ''}<dt>Rating</dt><dd>${bad ? 'Terminated: cannot be cited' : rating ? CPARS[rating] : 'First rating after transition'}</dd></dl>
    ${c && c.cpars.length ? `<h3>CPARS history</h3><div class="ocpars">${c.cpars.slice(-12).map(v => `<i class="r${Math.round(v)}" style="height:${v * 18}%" title="${CPARS[Math.round(v)]}"></i>`).join('')}</div>` : ''}
    <p class="sub">${bad ? 'Evaluators see this one too. It counts against you on bids that weigh past performance.' : 'Proposals cite this reference automatically. Ratings of Satisfactory or better count toward vehicle on-ramps and bids that require past performance.'}</p>`;
}
const KIND_IC = { doc: GL.quill, sheet: GL.grid, slides: GL.podium, pdf: GL.doc, folder: GL.folder };
function binderyParts(w): Parts {
  const S = G.S, f = w.sub.folder || 'pp', files = folderFiles(f), sel = files.find(x => x.id === w.sub.file), fd = FOLDERS.find(x => x[0] === f);
  const side = `<p class="oside-h">Company files</p>${sideList(FOLDERS.map(([k, n]) => [k, n, GL.folder, cnt(folderFiles(k).length)] as any), f, 'folder')}<div class="oside-meter"><small>Proposal library</small><span class="obar"><i style="width:${Math.min(100, S.library / (A.BALANCE.proposal.libraryMax || 10) * 100)}%"></i></span><small>${S.library} reusable sections. Each submitted bid adds one and new proposals start better.</small></div>`;
  const head = `<div class="bn-path">${ic(GL.folder)}<span>Company files</span>${ic(GL.right)}<b>${esc(fd[1])}</b></div><p class="sub bn-what">${esc(fd[2])}${f === 'pp' ? `. You can cite ${pastPerfCount()} past performance reference${pastPerfCount() === 1 ? '' : 's'} right now.` : ''}</p>`;
  const rows = files.map(x => `<button class="bn-row ${sel && sel.id === x.id ? 'on' : ''}" data-os="file" data-v="${esc(x.id)}"><span class="bn-ic k-${x.kind}">${ic(KIND_IC[x.kind])}</span><span class="bn-n"><b>${esc(x.name)}</b><small>${esc(x.meta)}</small></span>${x.when ? `<time>${day(x.when)}</time>` : '<time></time>'}${x.tag ? `<i class="otag ${x.tagc || ''}">${esc(x.tag)}</i>` : '<i></i>'}</button>`).join('');
  const prev = sel ? `<div class="bn-prev"><div class="bn-thumb k-${sel.kind}">${ic(KIND_IC[sel.kind])}</div>${sel.detail ? sel.detail() : `<h2>${esc(sel.name)}</h2><p class="sub">${esc(sel.meta)}</p>`}<div class="acts">${sel.open ? `<button class="btn pri sm" data-os="openfile" data-v="${esc(sel.id)}">Open in ${esc(APP_BY[sel.open[0]].name)}</button>` : ''}${sel.act || ''}</div></div>` : `<div class="bn-prev">${empty('Select a file to preview it.', GL.folder)}</div>`;
  return { side, main: `<div class="bn"><div class="bn-list" data-keep="list">${head}${files.length ? `<div class="bn-hdr"><span></span><span>Name</span><span>Date</span><span>Status</span></div>${rows}` : empty('This folder is empty.', GL.folder)}</div>${prev}</div>`, cls: 'fill', sub: fd[1] };
}
function binderyCmd(w, c, v) {
  if (c === 'folder') { w.sub.folder = v; w.sub.file = ''; return true; }
  if (c === 'file') { if (w.sub.file === v) { const f = folderFiles(w.sub.folder || 'pp').find(x => x.id === v); if (f?.open) UI.osOpen(f.open[0], { sub: f.open[1] }); } w.sub.file = v; return true; }
  if (c === 'openfile') { const f = folderFiles(w.sub.folder || 'pp').find(x => x.id === v); if (f?.open) UI.osOpen(f.open[0], { sub: f.open[1] }); return true; }
  return false;
}

// ---------- Quill (word processor) ----------
const SECTIONS_BIG = ['Executive summary', 'Understanding of the requirement', 'Technical approach', 'Management approach', 'Staffing and key personnel', 'Past performance', 'Price narrative'];
const SECTIONS_SMALL = ['Quote summary', 'What we will deliver', 'Who does the work', 'Price'];
function propText(p) {
  const S = G.S, o = p.opp, b = buyer(o.office), co = S.player.company, fte = o.lcats.reduce((a, l) => a + l.n, 0);
  const roles = o.lcats.map(l => `${l.n} ${FUNCTIONS[l.fn].noun.toLowerCase()}${l.n > 1 ? 's' : ''}`).join(', ');
  const kp = o.kp && S.employees.find(e => e.id === o.kp), pp = S.pastPerf.filter(x => !x.bad).slice(-3), pb = o.tier === 'vehicle' ? null : A.priceBuild(o, p.price);
  const ev = A.evalVisible(o) ? A.EVAL_NAME[A.evalOf(o)].toLowerCase() : '';
  if (o.tier === 'micro' || o.tier === 'vehicle') return [
    [`${co} offers to deliver ${o.title} for ${b?.name || 'the agency'}.`, `Work starts within ten days of award.`],
    [`The work covers ${roles || 'the stated requirement'}.`, `Deliverables follow the schedule in the request.`],
    [`${kp ? kp.name + ' leads the work.' : 'Our own staff do the work.'}`, `${o.team ? `${o.team} supports us as a teaming partner.` : 'No subcontractors.'}`],
    [pb ? `Firm price of ${moneyShort(pb.bid * Math.max(1, o.months) / 12)} for the full period.` : 'Pricing follows the vehicle rate card.', 'Valid for 90 days.']];
  return [
    [`${co} will deliver ${o.title} for ${b?.name || 'the agency'}.`, `Our team of ${fte} starts on day one of the period of performance.`, o.team ? `We are teaming with ${o.team} for added depth.` : 'We will perform the work with our own staff.', ev ? `We wrote this proposal to score well on ${ev}.` : ''],
    [`${b?.short || 'The office'} needs ${roles}.`, o.reqPP ? `The RFP asks for at least ${o.reqPP} past performance references.` : 'The RFP does not set a minimum number of past performance references.', o.setAside === 'F&O' ? 'The competition is full and open.' : `The competition is set aside for ${o.setAside} firms.`],
    ['We organize the work into workstreams that report weekly to the contracting officer\'s representative.', 'Every labor category maps to a named role in the staffing plan.', 'Quality checks run before each deliverable leaves the building.'],
    ['One program manager is accountable for cost, schedule and staffing.', kp ? `${kp.name} is named as key personnel and leads the effort.` : 'Key personnel are not named yet. Evaluators notice.', 'Risks reach the customer within one business day.'],
    [...o.lcats.map(l => `${l.n} ${FUNCTIONS[l.fn].name.toLowerCase()} staff at mid level${o.reqClear ? ', cleared' : ''}.`), 'Recruiters and bench staff cover turnover.'],
    pp.length ? pp.map(x => `${x.title} for ${agency(x.agency)?.name || x.agency}, rated ${CPARS[x.rating]}.`) : ['We have no prior federal references yet, so we cite commercial work. This weakens the volume.'],
    pb ? [`Our ${p.price} price is ${moneyShort(pb.bid)} a year.`, `Direct labor is ${moneyShort(pb.labor)} for ${+pb.fte.toFixed(1)} FTE, with a wrap rate of ${pb.wrap.toFixed(2)}.`, pb.fee < 0 ? 'At this price the work loses money.' : `Fee before G&A is ${Math.round(pb.fee * 100)}%.`] : ['Pricing follows the vehicle rate card.'],
  ].map(a => a.filter(Boolean));
}
function quillParts(w): Parts {
  const S = G.S, drafts = S.props.filter(p => !p.submitted).sort((a, b) => a.opp.due - b.opp.due), subs = S.props.filter(p => p.submitted);
  let doc = w.sub.doc; if (doc !== 'cap' && !S.props.some(p => p.id === doc)) doc = drafts[0]?.id || subs[0]?.id || 'cap';
  w.sub.doc = doc;
  const ring = (v: number) => `<i class="qring" style="--p:${Math.round(v)}"></i>`;
  const item = p => `<button class="oside-i qd ${doc === p.id ? 'on' : ''}" data-os="doc" data-v="${p.id}">${p.submitted ? ic(GL.check) : ring(p.progress)}<span><b>${esc(p.opp.title)}</b><small>${p.submitted ? 'Decision ' + day(p.awardDay) : `Due ${day(p.opp.due)} · ${Math.round(p.progress)}%`}</small></span></button>`;
  const side = `<p class="oside-h">Drafts</p>${drafts.map(item).join('') || '<p class="oside-e">No proposals in writing. Bid on an open RFP in Beacon.</p>'}${subs.length ? `<p class="oside-h">Submitted</p>${subs.map(item).join('')}` : ''}<p class="oside-h">Library</p><button class="oside-i qd ${doc === 'cap' ? 'on' : ''}" data-os="doc" data-v="cap">${ic(GL.doc)}<span><b>Capability statement</b><small>One page</small></span></button>`;
  if (doc === 'cap') return { side, tool: `<span class="q-file">${ic(GL.quill)}<b>Capability statement</b><small>Read only. Updates itself from your company record.</small></span><span class="osp"></span><button class="obtn" data-os="open" data-v="caps">Capabilities</button><button class="obtn" data-os="open" data-v="creds">Certifications</button>`, main: `<div class="q-desk"><article class="q-page">${capStatement()}</article></div>`, cls: 'fill', sub: 'Capability statement', foot: `<span>Page 1 of 1</span><span>${S.player.company}</span>` };
  const p = S.props.find(x => x.id === doc), o = p.opp, ch = winChance(o, p), busy = !!S.busy;
  const secs = o.tier === 'micro' || o.tier === 'vehicle' ? SECTIONS_SMALL : SECTIONS_BIG, text = propText(p), n = secs.length;
  let words = 0;
  const body = secs.map((s, i) => {
    const f = Math.max(0, Math.min(1, p.progress / 100 * n - i)), lines = text[i] || [], k = Math.round(lines.length * f), shown = lines.slice(0, k);
    words += shown.join(' ').split(/\s+/).filter(Boolean).length * 38;
    const state = f >= 1 ? 'done' : f > 0 ? 'now' : 'todo';
    return `<section class="q-sec ${state}"><h3><span>${i + 1}.</span> ${esc(s)}<i>${f >= 1 ? 'Drafted' : f > 0 ? Math.round(f * 100) + '%' : 'Not started'}</i></h3>${shown.length || state === 'now' ? `<p>${esc(shown.join(' '))}${state === 'now' ? '<span class="q-cursor"></span>' : ''}</p>` : ''}${f < 1 ? `<div class="q-ghost">${'<i></i>'.repeat(Math.max(1, Math.min(3, lines.length - k + 1)))}</div>` : ''}</section>`;
  }).join('');
  const notes = [...(p.reviews || []).map(k => [A.REVIEWS[k].name, A.REVIEWS[k].blurb, k]), ...((p as any).qa ? [['RFP questions', 'Asked the contracting officer how the bid will be evaluated.', 'qa']] : [])];
  const page = `<article class="q-page"><header class="q-title"><small>${esc(buyer(o.office)?.name || '')} · ${esc(o.naics ? 'NAICS ' + o.naics : agency(o.agency)?.name || '')}</small><h1>${esc(o.title)}</h1><p>${o.tier === 'micro' || o.tier === 'vehicle' ? 'Quote' : 'Volume I: Technical and management proposal'} · ${esc(S.player.company)}</p><p class="q-due">${p.submitted ? `Submitted. Decision around ${day(p.awardDay)}.` : `Due ${dateLabel(o.due, { weekday: 'long', month: 'long', day: 'numeric' })}`}</p>${p.submitted ? '<i class="q-stamp">Submitted</i>' : ''}</header>${body}</article>`;
  const side2 = `<aside class="q-notes">${notes.map(([nm, t, k]) => `<div class="q-note ${k}"><b>${esc(nm)}</b><p>${esc(t)}</p></div>`).join('')}
    ${p.submitted ? `<div class="q-note"><b>Evaluated</b><p>Win chance at submission ${p.chance}%.</p></div>${(p as any).orals ? `<div class="q-note gold"><b>Orals</b><p>${(p as any).orals.done ? 'Presented.' : A.oralsOpen(p) ? 'Open now. Present before the award date.' : 'Scheduled ' + day((p as any).orals.day) + '.'}</p><button class="btn sm" data-os="open" data-v="podium:o:${p.id}">Open the deck in Podium</button></div>` : ''}` : `<div class="q-ins"><h4>Lead</h4>${leadSel('prop', p)}<h4>Win chance</h4>${bdHTML(A.winBreakdown(o, p), `<b class="${chanceCls(ch)}">${ch}%</b> now. See why`, ch + '%', 'Total (kept between 1 and 90)')}<h4>Writing</h4>${(() => { const pv = A.proposalSessionPreview(p).progress; return bdHTML(pv, 'About ' + Math.round(pv.raw()) + '% per session', Math.round(pv.raw()) + '%', 'Per session'); })()}${A.complianceRisk(p) ? `<p class="sub warnline">No pink team yet: about ${Math.round(A.complianceRisk(p) * 100)}% of big bids without one get rejected as non-compliant.</p>` : ''}</div>`}</aside>`;
  const rv = o.tier === 'micro' || o.tier === 'vehicle' ? '' : `<span class="q-sep"></span>${`<button class="qb ${(p as any).qa ? 'done' : ''}" data-act="qa" data-id="${p.id}" ${!A.qaReady(p) || busy ? 'disabled' : ''} title="Ask the contracting officer questions about the RFP">${(p as any).qa ? ic(GL.check) : ''}<b>RFP questions</b><small>${(p as any).qa ? 'Asked' : A.qaReady(p) ? cost('qa').replace(/<\/?small>/g, '') : 'Closed'}</small></button>`}${Object.entries(A.REVIEWS).map(([k, r]) => { const done = (p.reviews || []).includes(k); return `<button class="qb rv-${k} ${done ? 'done' : ''}" data-act="review" data-id="${p.id}|${k}" ${done || !A.reviewReady(p, k) || busy ? 'disabled' : ''} title="${esc(r.blurb)}">${done ? ic(GL.check) : ''}<b>${r.name}</b><small>${done ? 'Done' : p.progress < r.at ? `At ${r.at}%` : cost('review').replace(/<\/?small>/g, '')}</small></button>`; }).join('')}`;
  const tool = p.submitted ? `<span class="q-file">${ic(GL.quill)}<b>${esc(o.title)}</b><small>Submitted ${(p as any).orals && A.oralsOpen(p) ? '· orals open' : ''}</small></span><span class="osp"></span>${(p as any).orals && A.oralsOpen(p) ? btn('Present orals', 'mg', 'pitch', 'gold sm') : ''}`
    : `<button class="qb pri" data-act="write" data-id="${p.id}" ${busy ? 'disabled' : ''}>${ic(GL.quill)}<span><b>Write</b><small>${cost('writeProp').replace(/<\/?small>/g, '')}</small></span></button>${rv}<span class="osp"></span>${o.tier === 'vehicle' ? '' : `<button class="qb ico" data-os="open" data-v="grid:p:${p.id}">${ic(GL.grid)}<span><b>Pricing</b><small>${p.price[0].toUpperCase() + p.price.slice(1)}</small></span></button>`}<button class="qb gold" data-act="submit" data-id="${p.id}" ${p.progress < 100 ? 'disabled' : ''}><b>Submit</b><small>${p.progress >= 100 ? 'Ready' : 'At 100%'}</small></button><button class="qb ghost" data-act="drop" data-id="${p.id}"><b>Drop</b><small>Stop bidding</small></button>`;
  const due = o.due - S.day;
  return { side, tool, main: `<div class="q-desk"><div class="q-wrap">${page}${side2}</div></div>`, cls: 'fill', sub: o.title,
    foot: `<span>${n} sections · about ${words.toLocaleString()} words</span><span>Progress <b>${Math.round(p.progress)}%</b></span><span>Quality <b>${p.quality}</b>/100</span><span>Win chance <b class="${chanceCls(ch)}">${ch}%</b></span>${p.submitted ? '' : `<span class="${due <= 3 ? 'bad' : ''}">${due > 0 ? `Due in ${due} day${due === 1 ? '' : 's'}` : due === 0 ? 'Due today' : 'Past due'}</span>`}` };
}
function capStatement() {
  const S = G.S, held = Object.entries(S.vehicles).filter(([, v]) => v.status === 'held').map(([k]) => vehicle(k).name), certs = S.player.certs.filter(c => hasCert(c));
  const fns = {}; for (const e of S.employees) fns[e.fn] = (fns[e.fn] || 0) + 1;
  const top = Object.entries(fns).sort((a, b) => b[1] - a[1]).slice(0, 6), caps = A.CAPS.filter(c => A.hasCap(c.id));
  const pp = [...S.pastPerf.filter(x => !x.bad).slice(-3).map(x => [x.title, agency(x.agency)?.name, CPARS[x.rating]]), ...S.contracts.filter(c => c.cpars.length).slice(0, 3).map(c => [c.title, buyer(c.office || c.agency)?.name, CPARS[Math.round(c.avgCpars)]])].slice(0, 4);
  return `<header class="q-title cap"><small>Capability statement</small><h1>${esc(S.player.company)}</h1><p>${S.employees.length + 1} people · ${moneyShort(ttm())} revenue over 12 months · ${S.contracts.length} active contract${S.contracts.length === 1 ? '' : 's'}</p></header>
    <section class="q-sec done"><h3>Core competencies</h3>${top.length ? `<ul>${top.map(([f, n]) => `<li>${esc(FUNCTIONS[f].name)} (${n} staff)</li>`).join('')}</ul>` : '<p>Founder-led consulting. Hiring for the first contract.</p>'}</section>
    <section class="q-sec done"><h3>Past performance</h3>${pp.length ? `<ul>${pp.map(([t, a, r]) => `<li><b>${esc(t)}</b>, ${esc(a || '')}. CPARS ${esc(r)}.</li>`).join('')}</ul>` : '<p>No federal past performance yet.</p>'}</section>
    <section class="q-sec done"><h3>Differentiators</h3>${caps.length ? `<ul>${caps.map(c => `<li>${esc(c.name)}: ${esc(c.text)}</li>`).join('')}</ul>` : '<p>Fast to start, senior attention on every task.</p>'}</section>
    <section class="q-sec done"><h3>Company data</h3><dl class="odl"><dt>Size</dt><dd>${A.isSmall() ? 'Small business' : 'Other than small'}</dd><dt>Socioeconomic</dt><dd>${certs.length ? esc(certs.join(', ')) : 'None'}</dd><dt>Vehicles</dt><dd>${held.length ? esc(held.join(', ')) : 'Open market'}</dd><dt>SAM</dt><dd>${S.registered ? 'Active' : 'Not registered'}</dd><dt>Point of contact</dt><dd>${esc(S.player.name)}, founder</dd></dl></section>`;
}
function quillCmd(w, c, v) { if (c === 'doc') { w.sub.doc = v; return true; } return false; }

// ---------- Tabula (spreadsheet) ----------
type Cell = { v?: string; f?: string; c?: string; h?: string; span?: number };
const COLS = 'ABCDEFGHIJKLMNOP';
function sheetHTML(w, rows: Cell[][], ncol: number, widths: number[]) {
  const sel = w.sub.cell || 'A1', cm = /^([A-Z])(\d+)$/.exec(sel), sc = cm ? COLS.indexOf(cm[1]) : 0, sr = cm ? +cm[2] - 1 : 0;
  const at = rows[sr]?.[sc] || {}, shown = at.f || at.v || '';
  const colg = `<colgroup><col style="width:44px">${widths.map(x => `<col style="width:${x}px">`).join('')}</colgroup>`;
  const head = `<tr><th class="sh-corner"></th>${Array.from({ length: ncol }, (_, i) => `<th class="${i === sc ? 'on' : ''}">${COLS[i]}</th>`).join('')}</tr>`;
  const body = rows.map((r, ri) => { let ci = 0, out = `<tr><th class="${ri === sr ? 'on' : ''}">${ri + 1}</th>`; while (ci < ncol) { const c = r[ci] || {}, id = COLS[ci] + (ri + 1); out += `<td class="${c.c || ''} ${id === sel ? 'sel' : ''}" ${c.span ? `colspan="${c.span}"` : ''} data-os="cell" data-v="${id}">${c.h ?? esc(c.v ?? '')}</td>`; ci += c.span || 1; } return out + '</tr>'; }).join('');
  return `<div class="sh"><div class="sh-fx"><b>${sel}</b><i>fx</i><span>${esc(shown)}</span></div><div class="sh-scroll" data-keep="sheet"><table class="sh-t">${colg}<thead>${head}</thead><tbody>${body}</tbody></table></div></div>`;
}
const usd0 = v => (v < 0 ? '-$' : '$') + Math.round(Math.abs(v)).toLocaleString('en-US');
function priceSheet(w, p) {
  const o = p.opp, S = G.S, B = A.BALANCE, clr = o.reqClear ? 'Secret' : 'None', builds = ['aggressive', 'balanced', 'premium'].map(x => [x, A.priceBuild(o, x)] as [string, any]);
  const pb = A.priceBuild(o, p.price), fr = B.people.fringe, ptw = A.priceToWin(o);
  const R: Cell[][] = [];
  R.push([{ v: 'Price build-up', c: 'h1', span: 5 }]);
  R.push([{ v: 'Opportunity', c: 'sl' }, { v: o.title, span: 4 }]);
  R.push([{ v: 'Customer', c: 'sl' }, { v: buyer(o.office)?.name || '', span: 4 }]);
  R.push([{ v: 'Period', c: 'sl' }, { v: `${o.months} months`, c: 'num' }, { v: 'Evaluation', c: 'sl' }, { v: A.evalVisible(o) ? A.EVAL_NAME[A.evalOf(o)] : 'Unknown until RFP questions or capture', span: 2 }]);
  R.push([]);
  R.push([{ v: 'Labor category', c: 'hdr' }, { v: 'FTE', c: 'hdr num' }, { v: 'Annual rate', c: 'hdr num' }, { v: 'Annual cost', c: 'hdr num' }, { v: 'Notes', c: 'hdr' }]);
  const r0 = R.length + 1;
  for (const l of o.lcats) { const rate = A.marketPay(l.fn, 'mid', clr), i = R.length + 1; R.push([{ v: FUNCTIONS[l.fn].name }, { v: String(l.n), c: 'num in' }, { v: usd0(rate), c: 'num in', f: `=MARKETPAY("${l.fn}","mid","${clr}")` }, { v: usd0(rate * l.n), c: 'num', f: `=B${i}*C${i}` }, { v: o.reqClear ? 'Cleared' : '', c: 'mut' }]); }
  const rl = R.length; const dl = R.length + 1;
  R.push([{ v: 'Direct labor', c: 'b' }, { v: String(+pb.fte.toFixed(1)), c: 'num b', f: `=SUM(B${r0}:B${rl})` }, {}, { v: usd0(pb.labor), c: 'num b', f: `=SUM(D${r0}:D${rl})` }, {}]);
  R.push([{ v: 'Fringe benefits' }, { v: Math.round(fr * 100) + '%', c: 'num in' }, {}, { v: usd0(pb.labor * fr), c: 'num', f: `=D${dl}*B${dl + 1}` }, { v: 'Health, leave, payroll taxes', c: 'mut' }]);
  const ovh = pb.cost - pb.labor - pb.labor * fr;
  R.push([{ v: 'Overhead' }, {}, {}, { v: usd0(ovh), c: 'num', f: `=B${dl}*OVERHEAD_PER_HEAD*12` }, { v: 'Office, IT and bench per head', c: 'mut' }]);
  R.push([{ v: 'Total cost', c: 'b tot' }, { c: 'tot' }, { c: 'tot' }, { v: usd0(pb.cost), c: 'num b tot', f: `=SUM(D${dl}:D${dl + 2})` }, { c: 'tot' }]);
  R.push([]);
  const hr = R.length + 1;
  R.push([{ v: 'Price option', c: 'hdr' }, ...builds.map(([x]) => ({ v: x[0].toUpperCase() + x.slice(1) + (ptw === x ? ' (PTW)' : ''), c: 'hdr num' + (p.price === x ? ' pick' : '') })), { v: '', c: 'hdr' }]);
  R.push([{ v: 'Bid price per year' }, ...builds.map(([x, q], i) => ({ v: usd0(q.bid), c: 'num' + (p.price === x ? ' pick' : ''), f: `=VALUE*${A.BALANCE.pricing[x]}` })), {}]);
  R.push([{ v: 'Fee before G&A' }, ...builds.map(([x, q], i) => ({ v: (q.fee * 100).toFixed(1) + '%', c: 'num' + (q.fee < 0 ? ' neg' : '') + (p.price === x ? ' pick' : ''), f: `=(${COLS[i + 1]}${hr + 1}-D${dl + 3})/${COLS[i + 1]}${hr + 1}` })), {}]);
  R.push([{ v: 'Wrap rate' }, ...builds.map(([x, q], i) => ({ v: q.wrap.toFixed(2) + 'x', c: 'num' + (p.price === x ? ' pick' : ''), f: `=${COLS[i + 1]}${hr + 1}/D${dl}` })), {}]);
  R.push([{ v: 'Contract value' }, ...builds.map(([x, q]) => ({ v: usd0(q.bid * o.months / 12), c: 'num' + (p.price === x ? ' pick' : '') })), {}]);
  R.push([{ v: 'Use this price', c: 'sl' }, ...builds.map(([x]) => ({ h: p.submitted ? (p.price === x ? '<b>Submitted</b>' : '') : `<button class="sh-btn ${p.price === x ? 'on' : ''}" data-act="price" data-id="${p.id}" data-v="${x}">${p.price === x ? 'Chosen' : 'Choose'}</button>`, c: 'ctr' + (p.price === x ? ' pick' : '') })), {}]);
  R.push([]);
  R.push([{ v: ptw ? `Price to win: ${ptw}. The solution workshop told you what this customer will pay for.` : 'Price to win unknown. Run a solution workshop during capture to learn it.', c: 'note', span: 5 }]);
  if (pb.fee < 0) R.push([{ v: 'The chosen price loses money on every hour billed.', c: 'note bad', span: 5 }]);
  return sheetHTML(w, R, 5, [210, 120, 120, 130, 220]);
}
function pnlSheet(w) {
  const S = G.S, ms = S.months.slice(-8);
  if (!ms.length) return empty(`Your first month closes on ${day(31)}. The income statement fills in then.`, GL.grid);
  const ps = ms.map(A.pnl);
  const lines = [['Revenue', 'revenue', 'b'], ['Direct labor', 'direct', ''], ['Fringe benefits', 'fringe', ''], ['Overhead, rent and bench', 'overhead', ''], ['G&A', 'ga', ''], ['Bid, proposal and BD', 'bpbd', ''], ['Operating income', 'operating', 'b tot'], ['Interest', 'interest', ''], ['Net income', 'net', 'b tot']];
  const R: Cell[][] = [[{ v: 'Income statement', c: 'h1', span: ms.length + 1 }], [{ v: 'Line', c: 'hdr' }, ...ms.map(m => ({ v: 'Month ' + m.m, c: 'hdr num' }))]];
  for (const [n, k, c] of lines) R.push([{ v: n, c }, ...ps.map((p, i) => ({ v: usd0(['direct', 'fringe', 'overhead', 'ga', 'bpbd', 'interest'].includes(k) ? -Math.abs(p[k]) : p[k]), c: 'num ' + c + (p[k] < 0 && ['operating', 'net'].includes(k) ? ' neg' : ''), f: k === 'operating' ? `=${COLS[i + 1]}3-SUM(${COLS[i + 1]}4:${COLS[i + 1]}8)` : k === 'net' ? `=${COLS[i + 1]}9-${COLS[i + 1]}10` : '' }))]);
  R.push([{ v: 'Operating margin' }, ...ps.map(p => ({ v: p.revenue ? (p.operating / p.revenue * 100).toFixed(1) + '%' : '–', c: 'num' }))]);
  return sheetHTML(w, R, ms.length + 1, [200, ...ms.map(() => 112)]);
}
function ratesSheet(w) {
  const S = G.S, last = S.months[S.months.length - 1];
  if (!last) return empty('Rates need a closed month of books.', GL.grid);
  const R0 = A.rates(last), p = (v: number) => (v * 100).toFixed(1) + '%';
  const R: Cell[][] = [[{ v: 'Indirect rates, month ' + last.m, c: 'h1', span: 3 }], [{ v: 'Rate', c: 'hdr' }, { v: 'Value', c: 'hdr num' }, { v: 'What it means', c: 'hdr' }],
    [{ v: 'Fringe' }, { v: p(R0.fringeRate), c: 'num' }, { v: 'Benefits per dollar of direct labor', c: 'mut' }],
    [{ v: 'Overhead' }, { v: p(R0.overheadRate), c: 'num' }, { v: 'Rent, bench and support per dollar of labor', c: 'mut' }],
    [{ v: 'G&A' }, { v: p(R0.gaRate), c: 'num' }, { v: 'Corporate cost over total cost input', c: 'mut' }],
    [{ v: 'Wrap rate', c: 'b tot' }, { v: R0.direct ? R0.wrap.toFixed(2) + 'x' : '–', c: 'num b tot', f: '=(1+B3)*(1+B4)*(1+B5)' }, { v: 'Total cost per $1 of salary on a contract', c: 'mut tot' }]];
  return sheetHTML(w, R, 3, [200, 120, 360]);
}
function gridParts(w): Parts {
  const S = G.S, props = S.props.filter(p => p.opp.tier !== 'vehicle').sort((a, b) => (+a.submitted - +b.submitted) || a.opp.due - b.opp.due);
  const sheets: [string, string][] = [...props.map(p => ['p:' + p.id, 'Price: ' + p.opp.title.slice(0, 26)] as [string, string]), ['pnl', 'Income statement'], ['rates', 'Indirect rates']];
  let sh = w.sub.sheet; if (!sheets.some(s => s[0] === sh)) sh = sheets[0][0]; w.sub.sheet = sh;
  const p = sh.startsWith('p:') && S.props.find(x => x.id === sh.slice(2));
  const main = p ? priceSheet(w, p) : sh === 'pnl' ? pnlSheet(w) : ratesSheet(w);
  const tool = `<span class="q-file">${ic(GL.grid)}<b>${esc(p ? p.opp.title + ', price volume' : sh === 'pnl' ? 'Income statement' : 'Indirect rates')}</b><small>${p ? (p.submitted ? 'Submitted, locked' : 'Pick a price in the Use this price row') : 'Read only. Fills in from the books.'}</small></span><span class="osp"></span>${p ? `<button class="obtn" data-os="open" data-v="quill:${p.id}">${ic(GL.quill)}Open the proposal</button>` : '<button class="obtn" data-os="open" data-v="fin">' + ic(GL.books) + 'Open Tally</button>'}`;
  const foot = `<div class="sh-tabs">${sheets.map(([k, n]) => `<button class="${k === sh ? 'on' : ''}" data-os="sheet" data-v="${esc(k)}">${esc(n)}</button>`).join('')}</div>`;
  return { tool, main, foot, cls: 'fill', sub: sheets.find(s => s[0] === sh)[1] };
}
function gridCmd(w, c, v) { if (c === 'sheet') { w.sub.sheet = v; w.sub.cell = 'A1'; return true; } if (c === 'cell') { w.sub.cell = v; return true; } return false; }

// ---------- Podium (slides) ----------
type Slide = { t: string; h: string; k?: string };
function decks(): [string, string][] {
  const S = G.S, out: [string, string][] = [['qbr', 'Quarterly business review'], ['co', 'Company overview']];
  for (const p of S.props) if ((p as any).orals) out.push(['o:' + p.id, 'Orals: ' + p.opp.title]);
  return out;
}
/** Closed quarters; older saves without the quarter log get them rebuilt from the monthly statements. */
function quarterList() {
  const S = G.S, q = A.quarters(); if (q.length) return q;
  const out = [], ms = S.months;
  for (let i = 0; i + 3 <= ms.length; i += 3) { const ps = ms.slice(i, i + 3).map(A.pnl); out.push({ q: Math.ceil(ms[i + 2].m / 3), rev: ps.reduce((a, p) => a + p.revenue, 0), op: ps.reduce((a, p) => a + p.operating, 0), wins: -1, bids: -1, hires: -1, quits: -1, heads: S.employees.length }); }
  return out;
}
function deckSlides(id: string): Slide[] {
  const S = G.S, co = esc(S.player.company);
  if (id === 'qbr') {
    const qs = quarterList().slice(-6), yr = q => `Q${(q.q - 1) % 4 + 1}, year ${Math.floor((q.q - 1) / 4) + 1}`;
    if (!qs.length) return [{ t: 'Quarterly business review', h: `<div class="sl-title"><small>${co}</small><h1>Quarterly business review</h1><p>Your first quarter closes at the end of month 3. Numbers appear here after that.</p></div>`, k: 'title' }];
    const q = qs[qs.length - 1], max = Math.max(1, ...qs.map(x => x.rev));
    const tr = S.opps.filter(o => o.tracked && o.tier !== 'vehicle'), wv = tr.reduce((a, o) => a + o.value * winChance(o, S.props.find(p => p.opp.id === o.id) || null) / 100, 0);
    const att = (A.attention() || []).slice(0, 4);
    return [
      { t: 'Title', k: 'title', h: `<div class="sl-title"><small>${co}</small><h1>Quarterly business review</h1><p>${yr(q)} · prepared ${dateLabel(S.day, { month: 'long', day: 'numeric', year: 'numeric' })}</p></div>` },
      { t: 'Revenue', h: `<h2>Revenue by quarter</h2><div class="sl-bars">${qs.map(x => `<div><i style="height:${x.rev / max * 100}%"><b>${moneyShort(x.rev)}</b></i><span>${yr(x).replace(', year ', ' Y')}</span></div>`).join('')}</div>` },
      { t: 'Profit', h: `<h2>Operating margin</h2><div class="sl-big">${qs.map(x => { const m = x.rev ? x.op / x.rev * 100 : 0; return `<div class="${m < 0 ? 'neg' : ''}"><b>${m.toFixed(1)}%</b><span>${yr(x).replace(', year ', ' Y')}</span></div>`; }).join('')}</div><p class="sl-note">Target 5 to 15 percent. Corporate hires and a bigger office raise the wrap rate; billable growth spreads it thinner.</p>` },
      { t: 'Bids and people', h: `<h2>Bids and people this quarter</h2><div class="sl-kpis"><div><b>${q.bids >= 0 ? `${q.wins} of ${q.bids}` : '–'}</b><span>bids won of decided</span></div><div><b>${q.heads}</b><span>people</span></div><div><b>${q.hires >= 0 ? q.hires : '–'}</b><span>hired</span></div><div><b>${q.quits >= 0 ? q.quits : '–'}</b><span>left</span></div></div>` },
      { t: 'Pipeline', h: `<h2>Pipeline outlook</h2><div class="sl-kpis"><div><b>${moneyShort(wv)}</b><span>weighted pipeline</span></div><div><b>${tr.length}</b><span>pursuits</span></div><div><b>${S.props.filter(p => !p.submitted).length}</b><span>in writing</span></div></div><ul class="sl-list">${tr.sort((a, b) => b.value - a.value).slice(0, 3).map(o => `<li><b>${esc(o.title)}</b> ${esc(buyer(o.office)?.short || '')}, ${moneyShort(o.value)}</li>`).join('')}</ul>` },
      { t: 'Next quarter', h: `<h2>Next quarter</h2><ul class="sl-list">${att.length ? att.map(a => `<li>${esc(a.text)}</li>`).join('') : '<li>Keep contracts staffed and the pipeline full.</li>'}</ul>` },
    ];
  }
  if (id === 'co') {
    const held = Object.entries(S.vehicles).filter(([, v]) => v.status === 'held').map(([k]) => vehicle(k).name), certs = S.player.certs.filter(c => hasCert(c));
    const pp = S.pastPerf.filter(x => !x.bad).slice(-4);
    return [
      { t: 'Title', k: 'title', h: `<div class="sl-title"><small>Company overview</small><h1>${co}</h1><p>${esc(S.player.name)}, founder</p></div>` },
      { t: 'At a glance', h: `<h2>At a glance</h2><div class="sl-kpis"><div><b>${S.employees.length + 1}</b><span>people</span></div><div><b>${moneyShort(ttm())}</b><span>revenue, 12 months</span></div><div><b>${S.contracts.length}</b><span>active contracts</span></div><div><b>${pastPerfCount()}</b><span>past performance</span></div></div>` },
      { t: 'Credentials', h: `<h2>Credentials</h2><ul class="sl-list"><li>${A.isSmall() ? 'Small business' : 'Other than small business'}${certs.length ? ': ' + esc(certs.join(', ')) : ''}</li><li>${held.length ? 'Vehicles: ' + esc(held.join(', ')) : 'Open market bidder'}</li><li>${S.registered ? 'Registered in SAM' : 'SAM registration pending'}</li></ul>` },
      { t: 'Past performance', h: `<h2>Past performance</h2><ul class="sl-list">${pp.length ? pp.map(x => `<li><b>${esc(x.title)}</b> ${esc(agency(x.agency)?.name || '')}, ${CPARS[x.rating]}</li>`).join('') : '<li>First federal contract in progress.</li>'}</ul>` },
    ];
  }
  const p = S.props.find(x => 'o:' + x.id === id); if (!p) return [];
  const o = p.opp, tx = propText(p), or = (p as any).orals, kp = o.kp && S.employees.find(e => e.id === o.kp);
  const last = or.done ? `<p class="sl-note">Presented. ${or.delta >= 0 ? '+' : ''}${or.delta} win chance.</p>` : A.oralsOpen(p) ? `<div class="sl-cta">${btn('Present orals now', 'mg', 'pitch', 'gold')}<p class="sl-note">A short live pitch. How well you do moves the win chance.</p></div>` : `<p class="sl-note">Orals open ${day(or.day)}. Present before ${day(p.awardDay - 1)}.</p>`;
  return [
    { t: 'Title', k: 'title', h: `<div class="sl-title"><small>Oral presentation · ${esc(buyer(o.office)?.short || '')}</small><h1>${esc(o.title)}</h1><p>${co}</p></div>` },
    { t: 'Understanding', h: `<h2>What you need</h2><ul class="sl-list">${(tx[1] || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>` },
    { t: 'Approach', h: `<h2>Our approach</h2><ul class="sl-list">${(tx[2] || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>` },
    { t: 'Team', h: `<h2>The team</h2><ul class="sl-list">${o.lcats.map(l => `<li>${l.n} × ${esc(FUNCTIONS[l.fn].noun)}</li>`).join('')}${kp ? `<li><b>${esc(kp.name)}</b>, key personnel</li>` : ''}${o.team ? `<li>Teaming partner: ${esc(o.team)}</li>` : ''}</ul>` },
    { t: 'Why us', h: `<h2>Why ${co}</h2><ul class="sl-list">${(tx[5] || []).slice(0, 3).map(t => `<li>${esc(t)}</li>`).join('')}</ul>${last}` },
  ];
}
function podiumParts(w): Parts {
  const ds = decks(); let d = w.sub.deck; if (!ds.some(x => x[0] === d)) d = (ds.find(x => x[0].startsWith('o:')) || ds[0])[0]; w.sub.deck = d;
  const sl = deckSlides(d), i = Math.max(0, Math.min(sl.length - 1, w.sub.slide || 0)); w.sub.slide = i;
  const side = `<label class="pd-deck"><span>Deck</span><select data-os-change="deck" aria-label="Deck">${ds.map(([k, n]) => `<option value="${esc(k)}" ${k === d ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>${sl.map((s, j) => `<button class="pd-th ${j === i ? 'on' : ''}" data-os="slide" data-v="${j}"><span>${j + 1}</span><div class="pd-mini"><div class="slide ${s.k || ''}"><div class="sl-in">${s.h}</div></div></div></button>`).join('')}`;
  const cur = sl[i];
  return { side, tool: `<span class="q-file">${ic(GL.podium)}<b>${esc(ds.find(x => x[0] === d)[1])}</b><small>${sl.length} slides</small></span><span class="osp"></span><button class="obtn" data-os="slide" data-v="${i - 1}" ${i === 0 ? 'disabled' : ''} aria-label="Previous slide">${ic(GL.left)}</button><button class="obtn" data-os="slide" data-v="${i + 1}" ${i >= sl.length - 1 ? 'disabled' : ''} aria-label="Next slide">${ic(GL.right)}</button><button class="obtn pri" data-os="present">${ic(GL.play)}${w.sub.present ? 'Stop presenting' : 'Present'}</button>`,
    main: `<div class="pd-stage ${w.sub.present ? 'live' : ''}"><div class="slide big ${cur?.k || ''}"><div class="sl-in">${cur ? cur.h : ''}</div></div></div>`, cls: 'fill' + (w.sub.present ? ' present' : ''), sub: `Slide ${i + 1} of ${sl.length}`, foot: `<span>Slide ${i + 1} of ${sl.length}</span><span>${esc(cur?.t || '')}</span><span class="osp"></span><span>Arrow keys change slides while the deck has focus</span>` };
}
function podiumCmd(w, c, v) {
  if (c === 'slide') { w.sub.slide = Math.max(0, +v); return true; }
  if (c === 'present') { w.sub.present = !w.sub.present; return true; }
  if (c === 'deck') { w.sub.deck = v; w.sub.slide = 0; return true; }
  return false;
}

// ---------- Calendar ----------
function calParts(w): Parts {
  const S = G.S, ev = comingUpEvents(), wk = w.sub.wk || 0, g0 = A.gameDate(S.day), dow = g0.getDay(), start = S.day - dow + wk * 7;
  const days = Array.from({ length: 7 }, (_, i) => start + i), s = A.sched();
  const byDay = d => ev.filter(e => e.d === d);
  const mStart = S.day - (g0.getDate() - 1), mDow = A.gameDate(mStart).getDay(), dim = new Date(g0.getFullYear(), g0.getMonth() + 1, 0).getDate();
  const mini = `<div class="cl-mini"><b>${g0.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</b><div class="cl-mg">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => `<i>${x}</i>`).join('')}${'<span></span>'.repeat(mDow)}${Array.from({ length: dim }, (_, i) => { const d = mStart + i; return `<span class="${d === S.day ? 'today' : ''} ${ev.some(e => e.d === d) ? 'has' : ''} ${days.includes(d) ? 'wk' : ''}">${i + 1}</span>`; }).join('')}</div></div>`;
  const side = `${mini}<p class="oside-h">Next two weeks</p><ul class="cl-up">${ev.slice(0, 12).map(e => `<li class="${e.hot ? 'hot' : ''}" data-os="open" data-v="${e.app}"><time>${day(e.d)}</time><span><b>${esc(e.k)}</b><small>${esc(e.title)}</small></span></li>`).join('') || '<li class="none">Nothing scheduled.</li>'}</ul>`;
  const H0 = 6, H1 = 24, hh = Array.from({ length: H1 - H0 }, (_, i) => H0 + i), oh = A.officeHours();
  const timed = (d: number) => { const out = []; if (d === S.day) { if (S.busy) out.push({ a: S.busy.from, b: S.busy.until, t: S.busy.label, c: 'busy' }); } out.push({ a: s.wake, b: s.wake + 0.5, t: 'Wake up', c: 'me' }); if (!A.isWeekend(d)) out.push({ a: oh.start, b: oh.end, t: 'Office hours', c: 'oh' }); out.push({ a: s.bed, b: Math.min(24, s.bed + 0.5), t: 'Bedtime', c: 'me' }); return out; };
  const cols = days.map(d => { const g = A.gameDate(d), es = byDay(d); return `<div class="cl-col ${d === S.day ? 'now' : ''} ${d < S.day ? 'past' : ''}"><header><small>${g.toLocaleDateString('en-US', { weekday: 'short' })}</small><b>${g.getDate()}</b></header><div class="cl-all">${es.map(e => `<button class="cl-ev ${e.hot ? 'hot' : ''} a-${e.app}" data-os="open" data-v="${e.app}" title="${esc(e.title)}"><b>${esc(e.k)}</b><small>${esc(e.title)}</small></button>`).join('')}</div>
    <div class="cl-day">${timed(d).filter(x => x.b > H0).map(x => `<i class="cl-blk ${x.c}" style="top:${(Math.max(H0, x.a) - H0) / (H1 - H0) * 100}%;height:${Math.max(2.2, (Math.min(H1, x.b) - Math.max(H0, x.a)) / (H1 - H0) * 100)}%"><span>${esc(x.t)}</span></i>`).join('')}${d === S.day ? `<i class="cl-now" style="top:${(Math.max(H0, Math.min(H1, S.hour)) - H0) / (H1 - H0) * 100}%"></i>` : ''}</div></div>`; }).join('');
  const main = `<div class="cl"><div class="cl-hrs"><div class="cl-hsp"></div><div class="cl-hl">${hh.filter(h => h % 2 === 0).map(h => `<span style="top:${(h - H0) / (H1 - H0) * 100}%">${A.fmtHour(h).replace(':00', '')}</span>`).join('')}</div></div>${cols}</div>`;
  return { side, main, cls: 'fill', tool: `<button class="obtn" data-os="wk" data-v="${wk - 1}" aria-label="Previous week">${ic(GL.left)}</button><button class="obtn" data-os="wk" data-v="0">Today</button><button class="obtn" data-os="wk" data-v="${wk + 1}" aria-label="Next week">${ic(GL.right)}</button><b class="cl-range">${dateLabel(days[0], { month: 'short', day: 'numeric' })} to ${dateLabel(days[6], { month: 'short', day: 'numeric', year: 'numeric' })}</b><span class="osp"></span><span class="cl-key"><i class="oh"></i>Office hours <i class="me"></i>You <i class="busy"></i>Busy</span>`, sub: dateLabel(S.day, { month: 'long', year: 'numeric' }) };
}
function calCmd(w, c, v) { if (c === 'wk') { w.sub.wk = +v; return true; } return false; }

// ---------- Atlas (maps) ----------
const KIND = { home: 'Home', office: 'Offices', tower: 'Contractor offices', agency: 'Federal agencies', fedcenter: 'Federal agencies', local: 'Local government', gym: 'Gyms and clubs', club: 'Gyms and clubs', coffee: 'Food and coffee', restaurant: 'Food and coffee', venue: 'Events and hotels', hotel: 'Events and hotels', golf: 'Sport', landmark: 'Sights', dealer: 'Cars' };
const KCOL = { home: '#e07a3f', office: '#13284a', tower: '#5a6b84', agency: '#1f5fae', fedcenter: '#1f5fae', local: '#3c6fb4', gym: '#d24c74', club: '#d24c74', coffee: '#8a5a2b', restaurant: '#c0392b', venue: '#8b6ae6', hotel: '#8b6ae6', golf: '#2f8f5f', landmark: '#c9a23a', dealer: '#5b6470' };
function atlasParts(w): Parts {
  const q = (w.sub.q || '').trim().toLowerCase(), ps = PLACES.filter(p => !q || (p.name + ' ' + p.blurb).toLowerCase().includes(q)), sel = PLACES.find(p => p.id === w.sub.place);
  const groups = [...new Set(ps.map(p => KIND[p.kind] || 'Other'))];
  const side = groups.map(g => `<p class="oside-h">${esc(g)}</p>${ps.filter(p => (KIND[p.kind] || 'Other') === g).map(p => `<button class="oside-i ${sel && sel.id === p.id ? 'on' : ''}" data-os="place" data-v="${p.id}"><i class="odot" style="--c:${KCOL[p.kind] || '#5b6470'}"></i><span>${esc(p.name)}</span></button>`).join('')}`).join('') || '<p class="oside-e">No places match.</p>';
  const X = 13, Y = 8, cw = 100 / X, chh = 100 / Y;
  const pins = PLACES.map(p => { const [cx, cy, sl] = p.at, ox = sl < 0 ? 0.5 : [0.28, 0.72, 0.28, 0.72][sl % 4], oy = sl < 0 ? 0.5 : [0.3, 0.3, 0.72, 0.72][sl % 4]; return `<button class="at-pin ${sel && sel.id === p.id ? 'on' : ''} ${q && !ps.includes(p) ? 'dim' : ''}" style="left:${(cx + ox) * cw}%;top:${(cy + oy) * chh}%;--c:${KCOL[p.kind] || '#5b6470'}" data-os="place" data-v="${p.id}" title="${esc(p.name)}" aria-label="${esc(p.name)}">${ic(GL.pin)}</button>`; }).join('');
  const blocks = Array.from({ length: X * Y }, (_, i) => `<i style="left:calc(${(i % X) * cw}% + 6px);top:calc(${Math.floor(i / X) * chh}% + 6px);width:calc(${cw}% - 12px);height:calc(${chh}% - 12px)" class="${(i * 7) % 11 === 0 ? 'park' : ''}"></i>`).join('');
  const card = sel ? `<div class="at-card"><i class="odot" style="--c:${KCOL[sel.kind]}"></i><div><b>${esc(sel.name)}</b><small>${esc(KIND[sel.kind] || '')}</small><p>${esc(sel.blurb)}</p></div><button class="btn pri sm" data-os="gps" data-v="${sel.id}">Directions</button></div>` : '';
  return { side, tool: `<label class="osrch">${ic(GL.search)}<input data-os-input="q" placeholder="Search D.C. places" aria-label="Search places" autocomplete="off"></label><span class="osp"></span><small class="at-hint">Directions set your GPS and take you outside.</small>`, main: `<div class="at"><div class="at-map"><div class="at-in"><div class="at-blocks">${blocks}</div><div class="at-river"></div>${pins}</div></div>${card}</div>`, cls: 'fill', sub: sel ? sel.name : 'Washington, D.C.' };
}
function atlasCmd(w, c, v) { if (c === 'place') { w.sub.place = v; return true; } if (c === 'gps') { UI.gpsTo && UI.gpsTo(v); return true; } return false; }

// ---------- Settings ----------
export const WALLS: [string, string][] = [['dusk', 'Capitol dusk'], ['tide', 'Potomac tide'], ['slate', 'Slate'], ['dawn', 'First light'], ['ledger', 'Ledger paper']];
function settingsParts(w): Parts {
  const pr = UI.osPrefs(), sec = w.sub.sec || 'look', S = G.S;
  const side = `<p class="oside-h">Settings</p>${sideList([['look', 'Appearance', GL.settings], ['desk', 'Desktop and dock', GL.overview], ['note', 'Notifications', 'M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 004 0'], ['time', 'Schedule', GL.cal], ['about', 'About', GL.doc]], sec, 'sec')}`;
  const seg = (k, cur, opts) => `<div class="oseg">${opts.map(([v, l]) => `<button class="${cur === v ? 'on' : ''}" data-os="pref" data-v="${k}|${v}">${l}</button>`).join('')}</div>`;
  let main = '';
  if (sec === 'look') main = `<h1 class="st-h">Appearance</h1><section class="st-c"><div class="st-r"><span><b>Theme</b><small>Applies to the whole game.</small></span>${seg('theme', pr.theme, [['auto', 'Match system'], ['light', 'Light'], ['dark', 'Dark']])}</div>
    <div class="st-r col"><span><b>Wallpaper</b></span><div class="st-walls">${WALLS.map(([k, n]) => `<button class="st-wall ${pr.wall === k ? 'on' : ''}" data-os="pref" data-v="wall|${k}"><i class="os-wall w-${k}"></i><span>${n}</span></button>`).join('')}</div></div></section>`;
  else if (sec === 'desk') main = `<h1 class="st-h">Desktop and dock</h1><section class="st-c"><div class="st-r"><span><b>Desktop shortcuts</b><small>Folders from Bindery on the desktop.</small></span>${seg('icons', pr.icons ? '1' : '0', [['1', 'Show'], ['0', 'Hide']])}</div><div class="st-r"><span><b>Dock size</b></span>${seg('dock', pr.dock, [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']])}</div><div class="st-r"><span><b>Windows</b><small>Close every open window.</small></span><button class="btn sm" data-os="closeall">Close all</button></div></section>`;
  else if (sec === 'note') main = `<h1 class="st-h">Notifications</h1><section class="st-c"><div class="st-r"><span><b>Do not disturb</b><small>Banners stay quiet. Everything still lands in the notification center.</small></span>${seg('dnd', pr.dnd ? '1' : '0', [['0', 'Off'], ['1', 'On']])}</div></section>`;
  else if (sec === 'time') main = `<h1 class="st-h">Schedule</h1>${scheduleCard()}${S.employees.length ? officeHoursCard() : ''}`;
  else main = `<h1 class="st-h">About</h1><section class="st-c st-about"><span class="os-seal big">${SEAL}</span><div><b>GovOS 14</b><p class="sub">${esc(S.player.company)} workstation · licensed to ${esc(S.player.name)}</p><p class="sub">Agency VPN connected · disk encrypted · ${S.employees.length + 1} accounts in the directory</p></div></section>`;
  return { side, main: `<div class="st">${main}</div>`, sub: { look: 'Appearance', desk: 'Desktop and dock', note: 'Notifications', time: 'Schedule', about: 'About' }[sec] };
}
export const SEAL = `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="var(--os-seal-bg,#13284a)"/><circle cx="16" cy="16" r="12.2" fill="none" stroke="#c9a23a" stroke-width="1.2"/><path d="M8.5 21.5h15M10 19.5h12M11 19.5v-6M14 19.5v-6M18 19.5v-6M21 19.5v-6M9.5 13.5h13L16 8.5z" fill="none" stroke="#e2c36a" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
function settingsCmd(w, c, v) {
  if (c === 'sec') { w.sub.sec = v; return true; }
  if (c === 'pref') { const [k, x] = v.split('|'); UI.osSetPref(k, k === 'icons' || k === 'dnd' ? x === '1' : x); return true; }
  if (c === 'closeall') { UI.osCloseAll(); return true; }
  return false;
}

// ---------- dispatch ----------
const CUSTOM: Record<string, [(w) => Parts, ((w, c, v, el) => boolean)?]> = {
  mail: [dispatchParts, dispatchCmd], relay: [chatParts, chatCmd], bindery: [repoParts, repoCmd],
  quill: [w => isRepo(w.sub.doc) ? docQuillParts(w) : quillParts(w), (w, c, v) => quillCmd(w, c, v) || docCmd(w, c, v)], grid: [w => isRepo(w.sub.sheet) ? docGridParts(w) : gridParts(w), (w, c, v) => gridCmd(w, c, v) || docCmd(w, c, v)],
  podium: [w => isRepo(w.sub.deck) ? docPodiumParts(w) : podiumParts(w), (w, c, v) => podiumCmd(w, c, v) || docCmd(w, c, v)], cal: [calendarParts, calendarCmd], atlas: [atlasParts, atlasCmd], settings: [settingsParts, settingsCmd],
};
export function appRender(w): Parts { const c = CUSTOM[w.id]; return c ? c[0](w) : deskParts(w); }
export function appCmd(w, c: string, v: string, el: HTMLElement): boolean {
  if (c === 'tab' && APP_BY[w.id].tabs) { w.tab = v; w.scrollTop = true; return true; }
  const x = CUSTOM[w.id]; return !!(x && x[1] && x[1](w, c, v, el));
}
/** Desktop shortcuts: Bindery folders and a few documents. */
export const DESK_ICONS: { id: string; label: string; app: string; sub?: any; glyph: string; c: string }[] = [
  { id: 'pp', label: 'Past performance', app: 'bindery', sub: { folder: 'pp' }, glyph: GL.folder, c: '#8b6ae6' },
  { id: 'props', label: 'Proposals', app: 'bindery', sub: { folder: 'props' }, glyph: GL.folder, c: '#6475ef' },
  { id: 'cap', label: 'Capability statement', app: 'quill', sub: { doc: 'cap' }, glyph: GL.doc, c: '#3a46b8' },
  { id: 'ctr', label: 'Contracts', app: 'bindery', sub: { folder: 'ctr' }, glyph: GL.folder, c: '#3c6fb4' },
  { id: 'qbr', label: 'Business review', app: 'podium', sub: { deck: 'qbr', slide: 0 }, glyph: GL.slides, c: '#c4532b' },
  { id: 'guide', label: 'Guide', app: 'guide', glyph: GL.doc, c: '#5d6b7e' },
];
export { GL };
