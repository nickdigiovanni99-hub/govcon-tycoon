// @ts-nocheck
// Dispatch: mail on the founder's workstation. Two sources share one inbox: system notices built from the
// activity log (phone.ts) and mail people actually send (src/sim/reports.ts and meetings.ts). Staff mail is stored
// as a few numbers and rendered here when it is read.
import * as A from '../api';
import { UI } from './hooks';
import { mails as sysMails, phoneStore, mailUnread, phoneWhen } from './phone';
import { esc, ic, day, avatar, I, KIND_IC, KIND_APP, sideItem, cnt, empty, css, openDoc, openPerson } from './os-kit-mail';
import { pageHTML } from './os-docs';
import { meetingCard, meetingCmd, meetSig } from './os-calendar';
const { G, dateLabel, clockLabel } = A as any;

type Item = { id: string; d: number; h: number; from: string; title: string; org: string; eid: string; kind: string; cat: string; th: string; sim?: any; sys?: any; net?: any };
const SYS_LABELS: [string, string][] = [['Contracting Officer', '#c0392b'], ['Contract Opportunities', '#1f5fae'], ['Proposal center', '#6475ef'], ['Partner desk', '#c9a23a'], ['HR', '#d24c74'], ['Finance', '#11706f'], ['Operations', '#5b6878'], ['Back office', '#8a6a3a']];
const CAT_OF = { wr: 'reports', del: 'deliverables', inv: 'invites', invr: 'invites', att: 'outside' };
const CAT_LABEL = { reports: ['Report', '#6475ef'], deliverables: ['Deliverable', '#0f7a5a'], invites: ['Invite', '#c4532b'], outside: ['Outside', '#b07d18'], team: ['Team', '#2b6cb0'], sys: ['Notice', '#5b6878'] };
const BOXES: [string, string, string][] = [['team', 'From my team', I.team], ['reports', 'Reports', I.report], ['deliverables', 'Deliverables', I.deck], ['invites', 'Invites', I.cal], ['outside', 'Outside', I.out]];
const BOX_NAME = { inbox: 'Inbox', unread: 'Unread', arch: 'Archive', tofile: 'To file', sys: 'Notices', team: 'From my team', reports: 'Reports', deliverables: 'Deliverables', invites: 'Invites', outside: 'Outside' };

let ver = 0, itemsC: { k: string; v: Item[] } | null = null;
const textC = new Map<string, { k: string; v: { subj: string; body: string } }>();
/** Everything that has arrived, newest first. */
function items(): Item[] {
  const S = G.S, sys = sysMails(), sim = A.simMails();
  const k = `${S.day}|${sim.length}|${S.mailN || 0}|${sys.length}|${sys[0]?.id}|${ver}|${S.employees.length}|${(S as any).net?.seq || 0}|${Object.values((S as any).net?.msgs || {}).reduce((a: number, t: any) => a + t.length, 0)}`;
  if (itemsC && itemsC.k === k && itemsC.sys === sys) return itemsC.v;
  const who = new Map<string, any>(), out: Item[] = [];
  for (const m of sim) {
    const key = m.f + '|' + (m.r || ''); let s = who.get(key); if (!s) who.set(key, s = A.sender(m.f, m.r === 'co' ? 'co' : ''));
    out.push({ id: m.id, d: m.d, h: m.h, from: s.name, title: s.title, org: s.org, eid: s.eid || '', kind: s.kind, cat: CAT_OF[m.t] || (s.kind === 'team' ? 'team' : 'outside'), th: m.th || m.id, sim: m });
  }
  // messages people sent you on Rolodeck land here too, so nothing waits unseen in the browser
  const nt = (S as any).net?.msgs || {};
  for (const pid of Object.keys(nt)) { const th = nt[pid], p = A.netProfile(pid); if (!p) continue;
    th.forEach((m, i) => { if (m.me) return; const prev = th.slice(0, i).reverse().find(x => x.me);
      out.push({ id: `n:${pid}:${i}`, d: m.d, h: 9 + (i % 8), from: p.name, title: p.headline || '', org: p.org || '', eid: '', kind: 'net', cat: 'outside', th: 'n:' + pid,
        net: { pid, subj: prev ? `Re: ${prev.t.split(/[.!?]/)[0].slice(0, 60)}` : `${p.name.split(' ')[0]} sent you a message on Rolodeck`, body: `${m.t}\n\n${p.name}\n${p.headline || ''}${p.org && !(p.headline || '').includes(p.org) ? '\n' + p.org : ''}\n\nSent through Rolodeck. Reply there to keep the conversation going.` } }); }); }
  for (const m of sys) out.push({ id: m.id, d: m.d, h: 8, from: m.from, title: '', org: '', eid: '', kind: 'sys', cat: 'sys', th: m.id, sys: m });
  out.sort((a, b) => b.d - a.d || b.h - a.h);
  itemsC = { k, v: out, sys } as any; return out;
}
function text(it: Item): { subj: string; body: string } {
  if (it.sys) return it.sys;
  if (it.net) return it.net;
  const k = `${G.S.day}|${ver}|${A.docsVersion()}|${meetSig()}`, c = textC.get(it.id);
  if (c && c.k === k) return c.v;
  if (textC.size > 700) textC.clear();
  const v = A.mailText(it.sim); textC.set(it.id, { k, v }); return v;
}
const inBox = (it: Item, box: string, st) => {
  const ar = !!st.arch[it.id];
  if (box === 'arch') return ar; if (ar) return false;
  switch (box) {
    case 'inbox': return true; case 'unread': return !st.read[it.id]; case 'tofile': return !!it.sim?.att; case 'sys': return !!it.sys;
    case 'team': return it.kind === 'team'; case 'outside': return (!!it.sim || !!it.net) && it.kind !== 'team';
    default: return box.startsWith('from:') ? it.from === box.slice(5) : it.cat === box;
  }
};
/** For the phone and the dock badge: staff mail as plain items, text built only when read. */
export function simMailItems() {
  return items().filter(it => it.sim).map(it => ({ id: it.id, from: it.from, d: it.d, tag: '', get subj() { return text(it).subj; }, get body() { const t = text(it).body; return it.sim.att || (it.sim.t === 'inv' && A.meetingById(it.sim.inv)?.st === 'inv') ? t + '\n\nAnswer this from Mail on your computer.' : t; } }));
}
UI.simMailItems = simMailItems;

const stamp = (it: Item) => it.sys ? phoneWhen(it.d) : it.d === G.S.day ? clockLabel(Math.round(it.h * 4) / 4) : phoneWhen(it.d);
const paras = (body: string) => body.split('\n\n').map(p => { const i = p.indexOf('\n'); return `<p>${i < 0 ? esc(p) : `<b>${esc(p.slice(0, i))}</b><br>${esc(p.slice(i + 1))}`}</p>`; }).join('');
const chip = (cat: string) => { const c = CAT_LABEL[cat]; return c ? `<i class="olabel" style="--c:${c[1]}">${c[0]}</i>` : ''; };
const face = (it: Item, cls = '') => avatar(it.from, it.eid, cls);

/** The card under a message for what it carries: a filed document, an attachment to file, or nothing. */
function attachCard(it: Item, open: boolean) {
  const m = it.sim; if (!m) return '';
  if (m.att) {
    const a = m.att, auto = A.filer();
    return `<div class="ml-att todo"><span class="bn-ic k-${a.k}">${ic(KIND_IC[a.k])}</span><span class="ml-att-n"><b>${esc(a.n)}</b><small>Attachment. Not filed yet.${auto ? '' : ' An office administrator or executive assistant files these for you.'}</small></span>
      <button class="btn pri sm" data-os="filemail" data-v="${m.id}">File to ${esc(A.folderPath(a.f))}</button><button class="btn sm" data-os="peek" data-v="${m.id}">${open ? 'Hide' : 'Read it'}</button></div>
      ${open ? `<article class="pdfp ml-peek">${pageHTML({ id: '', folder: a.f, name: a.n, kind: a.k, day: m.d, from: m.f, body: a.b })}</article>` : ''}`;
  }
  if (m.doc) {
    const d = A.docById(m.doc); if (!d) return `<div class="ml-att gone"><span class="bn-ic">${ic(I.doc)}</span><span class="ml-att-n"><b>Attachment replaced</b><small>A newer version took its place in Files.</small></span></div>`;
    const app = KIND_APP[d.kind], by = m.by ? A.personName(m.by).name : '';
    return `<div class="ml-att"><span class="bn-ic k-${d.kind}">${ic(KIND_IC[d.kind])}</span><span class="ml-att-n"><b>${esc(d.name)}</b><small>Filed under Files &gt; ${esc(A.folderPath(d.folder))}${by ? ` by ${esc(by)}` : ''}</small></span>
      <button class="btn pri sm" data-os="opendoc" data-v="${esc(d.id)}">${app ? `Open in ${app[1]}` : 'Open'}</button><button class="btn sm" data-os="reveal" data-v="${esc(d.id)}">Show in Files</button></div>`;
  }
  if (m.t === 'wr') { const id = `wr:${m.w}:${m.f.slice(2)}`; return A.docById(id) ? `<div class="ml-att"><span class="bn-ic k-doc">${ic(KIND_IC.doc)}</span><span class="ml-att-n"><b>${esc(it.from)}, weekly report</b><small>Filed under Files &gt; ${esc(A.folderPath('wr/' + m.w))}</small></span><button class="btn pri sm" data-os="opendoc" data-v="${id}">Open in Documents</button>${G.S.employees.some(e => e.id === it.eid) ? `<button class="btn sm" data-os="person" data-v="${it.eid}">Open in People</button>` : ''}</div>` : ''; }
  return '';
}
function oneMail(it: Item, w, head = true) {
  const t = text(it), m = it.sim, mt = m && (m.t === 'inv' || m.t === 'invr') ? A.meetingById(m.inv) : null;
  return `${head ? `<div class="ml-from">${face(it, 'lg')}<span><b>${esc(it.from)}</b>${chip(it.cat)}<small>${esc([it.title, it.kind !== 'team' ? it.org : ''].filter(Boolean).join(', '))}</small><small>To ${esc(G.S.player.name)} · ${dateLabel(it.d, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}${it.sys ? '' : ', ' + clockLabel(Math.round(it.h * 4) / 4)}</small></span></div>` : ''}
    <div class="ml-body">${paras(t.body)}</div>${attachCard(it, w.sub.peek === it.id)}${mt && m.t === 'inv' ? meetingCard(mt, 'mail', w.sub.dpick) : ''}${replyBlock(it)}`;
}
/** What you already answered, and the replies still on offer. */
function replyBlock(it: Item) {
  const m = it.sim; if (!m) return '';
  const sent = (m.rp || []).map(r => `<div class="ml-sent"><b>You replied</b><time>${r[1] === G.S.day ? clockLabel(r[2]) : day(r[1])}</time><p>${esc(A.replyText(m, r[0]))}</p>${r[3] ? `<small>${esc(r[3])}</small>` : ''}</div>`).join('');
  const opts = A.mailReplies(m);
  return sent + (opts.length ? `<div class="ml-reply"><p>${(m.rp || []).length ? 'Say one more thing' : 'Reply'}</p><div class="rl-replies">${opts.map(o => `<button class="rl-chip" data-os="mreply" data-v="${m.id}|${o.id}" ${o.dis ? 'disabled' : ''}>${esc(o.label)}<small>${esc(o.note)}</small></button>`).join('')}${(m.rp || []).length ? '' : `<button class="rl-chip" data-os="archone" data-v="${m.id}">No reply needed<small>Archive it.</small></button>`}</div></div>` : '');
}

export function mailParts(w) {
  css(); A.meetingClock();
  const st = phoneStore(); mailUnread();
  const all = items(), box = w.sub.box || 'inbox', q = (w.sub.q || '').trim().toLowerCase();
  let list = all.filter(it => inBox(it, box, st));
  if (q) list = list.filter(it => (it.from + ' ' + it.title + ' ' + it.org).toLowerCase().includes(q) || (() => { const t = text(it); return (t.subj + ' ' + t.body).toLowerCase().includes(q); })());
  const un = (f: (it: Item) => boolean) => { let n = 0; for (const it of all) if (!st.arch[it.id] && !st.read[it.id] && f(it)) n++; return n; };
  const unread = un(() => true), nfile = all.filter(it => it.sim?.att && !st.arch[it.id]).length;
  const side = `<p class="oside-h">Mailboxes</p>${sideItem('box', 'inbox', 'Inbox', I.inbox, box === 'inbox', cnt(unread, true))}${sideItem('box', 'unread', 'Unread', I.unread, box === 'unread')}${nfile || box === 'tofile' ? sideItem('box', 'tofile', 'To file', I.clip, box === 'tofile', cnt(nfile, true)) : ''}${sideItem('box', 'arch', 'Archive', I.archive, box === 'arch')}
    <p class="oside-h">Filters</p>${BOXES.map(([k, n, g]) => sideItem('box', k, n, g, box === k, cnt(un(it => inBox(it, k, st))))).join('')}
    <p class="oside-h">Notices</p>${sideItem('box', 'sys', 'All notices', I.doc, box === 'sys', cnt(un(it => !!it.sys)))}${SYS_LABELS.map(([f, c]) => `<button class="oside-i sub ${box === 'from:' + f ? 'on' : ''}" data-os="box" data-v="from:${esc(f)}"><i class="odot" style="--c:${c}"></i><span class="oside-t" title="${esc(f)}">${esc(f)}</span>${cnt(un(it => it.from === f && !!it.sys))}</button>`).join('')}`;
  // threads: one row per conversation, newest message on top
  const groups: { th: string; its: Item[] }[] = [], by = new Map<string, { th: string; its: Item[] }>();
  for (const it of list) { let g = by.get(it.th); if (!g) { by.set(it.th, g = { th: it.th, its: [] }); groups.push(g); } g.its.push(it); }
  const sel = groups.find(g => g.th === w.sub.mail) || (w.sub.mail ? (() => { const its = all.filter(it => it.th === w.sub.mail); return its.length ? { th: w.sub.mail, its } : null; })() : null);
  const wk = (g) => g.its[0].sim?.t === 'wr' && g.its.length > 1;
  const rows = groups.slice(0, 120).map(g => {
    const it = g.its[0], t = wk(g) ? null : text(it), u = g.its.some(x => !st.read[x.id]), n = g.its.length;
    const who = wk(g) ? 'Your team' : n > 1 ? [...new Set(g.its.map(x => x.from.split(' ')[0]))].slice(0, 3).join(', ') : it.from;
    const subj = wk(g) ? `Weekly reports, week ending ${day(it.sim.w)}` : t.subj, pre = wk(g) ? `${n} reports from the people who answer to you. ${g.its.filter(x => !st.read[x.id]).length} unread.` : t.body.split('\n\n')[0].replace(/\n/g, ': ').slice(0, 130);
    return `<button class="ml-row ${u ? 'unread' : ''} ${sel && sel.th === g.th ? 'on' : ''}" data-os="mail" data-v="${esc(g.th)}">${wk(g) ? `<span class="oav grp">${ic(I.report)}</span>` : face(it)}<span class="ml-m"><span class="ml-top"><b>${esc(who)}${n > 1 ? `<i class="ml-n">${n}</i>` : ''}</b><time>${stamp(it)}</time></span><span class="ml-subj">${it.sim?.att ? `<i class="ml-clip" title="Attachment waiting to be filed">${ic(I.clip)}</i>` : ''}${esc(subj)}</span><small>${esc(pre)}</small></span></button>`;
  }).join('');
  let read = empty(list.length ? 'Pick a message to read it.' : box === 'inbox' ? 'Inbox zero. Enjoy it while it lasts.' : box === 'tofile' ? 'Nothing is waiting to be filed.' : 'Nothing here.', I.unread);
  if (sel) {
    const its = sel.its, top = its[0], ar = its.every(x => st.arch[x.id]);
    const acts = `<div class="ml-acts"><button class="obtn" data-os="arch" data-v="${esc(sel.th)}">${ic(I.archive)}${ar ? 'Move to inbox' : 'Archive'}</button><button class="obtn" data-os="unread" data-v="${esc(sel.th)}">${ic(I.unread)}Mark unread</button>${top.net ? `<button class="obtn pri" data-os="netgo" data-v="${esc(top.net.pid)}">Reply on Rolodeck</button>` : ''}${top.sys?.app ? `<button class="obtn pri" data-os="open" data-v="${top.sys.app}">Open in ${esc(UI.appNameForDesk?.(top.sys.app) || 'the app')}</button>` : ''}${top.sim && (top.sim.t === 'inv' || top.sim.t === 'invr') ? `<button class="obtn" data-os="open" data-v="cal">${ic(I.cal)}Open Calendar</button>` : ''}</div>`;
    if (wk(sel)) {
      const open = w.sub.one || '';
      for (const x of its) if (x.id === open) st.read[x.id] = 1;
      const W = A.weekByDay(top.sim.w), co = W && A.companyWeek(top.sim.w);
      read = `<article class="ml-doc">${acts}<h1>Weekly reports, week ending ${dateLabel(top.sim.w, { month: 'long', day: 'numeric' })}</h1>
        <p class="sub">${its.length} people report to you directly. Everyone else's report is filed under Files and summed up by their manager below. Every line comes from what the company systems recorded.</p>
        ${co ? `<div class="ml-att"><span class="bn-ic k-doc">${ic(KIND_IC.doc)}</span><span class="ml-att-n"><b>Company summary</b><small>${esc(co.lines.slice(0, 2).join(' '))}</small></span><button class="btn sm" data-os="opendoc" data-v="wrc:${top.sim.w}">Open in Documents</button><button class="btn sm" data-os="openfolder" data-v="wr/${top.sim.w}">All reports</button></div>` : ''}
        <div class="ml-thr">${its.slice().sort((a, b) => a.from.localeCompare(b.from)).map(x => { const t = text(x), on = x.id === open, r = W && A.weekReport(W, x.eid);
          return `<section class="ml-msg ${on ? 'open' : ''} ${st.read[x.id] ? '' : 'unread'} ${r?.idle ? 'idle' : ''}"><button class="ml-msg-h" data-os="one" data-v="${x.id}" aria-expanded="${on}">${face(x)}<span><b>${esc(x.from)}</b><small>${esc(x.title)}</small></span><em>${esc(t.subj.replace(/^Weekly report: /, ''))}</em>${ic(on ? I.down : I.right)}</button>${on ? `<div class="ml-msg-b">${oneMail(x, w, false)}</div>` : ''}</section>`; }).join('')}</div></article>`;
    } else {
      for (const x of its) st.read[x.id] = 1;
      const t = text(top), older = its.slice(1);
      read = `<article class="ml-doc">${acts}<h1>${esc(t.subj)}</h1>${oneMail(top, w)}
        ${older.length ? `<div class="ml-thr"><p class="oside-h">Earlier in this conversation</p>${older.map(x => `<section class="ml-msg open"><div class="ml-msg-h static">${face(x)}<span><b>${esc(x.from)}</b><small>${esc(text(x).subj)}</small></span><time>${stamp(x)}</time></div><div class="ml-msg-b">${oneMail(x, w, false)}</div></section>`).join('')}</div>` : ''}</article>`;
    }
  }
  if (w.sub.cmp) read = composeHTML(w);
  return { side, tool: `<label class="osrch">${ic(I.search)}<input data-os-input="q" placeholder="Search mail" aria-label="Search mail" autocomplete="off"></label><button class="obtn pri" data-os="mnew">${ic(I.team)}New message</button><span class="osp"></span>${nfile ? `<button class="obtn" data-os="fileall">${ic(I.clip)}File all ${nfile}</button>` : ''}<button class="obtn" data-os="allread">${ic(I.check)}Mark all read</button>`,
    main: `<div class="ml"><div class="ml-list" data-keep="list">${rows || `<p class="sub" style="padding:16px">${q ? 'No mail matches.' : 'No messages.'}</p>`}${groups.length > 120 ? `<p class="sub" style="padding:12px 16px">Showing the newest 120 conversations. Search or pick a filter for older mail.</p>` : ''}</div><div class="ml-read" data-keep="read">${read}</div></div>`, cls: 'fill', sub: `${BOX_NAME[box] || box.slice(5)} · ${unread} unread` };
}
/** New message: pick someone on the team, then what to say. The same things you can say in Chat, sent as mail. */
function composeHTML(w) {
  const S = G.S, c = w.sub.cmp, q = (w.sub.cq || '').trim().toLowerCase(), to = c.to && S.employees.find(e => e.id === c.to);
  if (!S.employees.length) return `<article class="ml-doc"><h1>New message</h1><p class="sub">There is nobody to write to yet. Hire someone first.</p><button class="obtn" data-os="mnew">Cancel</button></article>`;
  if (!to) { const list = (q ? S.employees.filter(e => (e.name + ' ' + A.titleOf(e)).toLowerCase().includes(q)) : S.employees.slice().sort((a, b) => (b.level > a.level ? 1 : -1))).slice(0, 14);
    return `<article class="ml-doc"><h1>New message</h1><label class="osrch">${ic(I.search)}<input data-os-input="cq" value="${esc(w.sub.cq || '')}" placeholder="To: type a name or title" aria-label="Recipient" autocomplete="off"></label>
      <div class="ml-to">${list.map(e => `<button class="oside-i" data-os="mto" data-v="${e.id}">${avatar(e.name, e.id, 'sm')}<span><b>${esc(e.name)}</b><small>${esc(A.titleOf(e))}</small></span></button>`).join('') || '<p class="sub">Nobody matches.</p>'}</div>
      <div class="ml-acts"><button class="obtn" data-os="mnew">Cancel</button></div></article>`; }
  const opts = A.chatOptions('e:' + to.id), grps = [...new Set(opts.map(o => o.grp))];
  return `<article class="ml-doc"><div class="ml-acts"><button class="obtn" data-os="mto" data-v="">Change recipient</button><button class="obtn" data-os="mmeet" data-v="${to.id}">${ic(I.cal)}Invite to a meeting</button><button class="obtn" data-os="mnew">Cancel</button></div>
    <h1>To ${esc(to.name)}</h1><p class="sub">${esc(A.titleOf(to))}. Pick what to say. Their answer comes back in Chat.</p>
    ${grps.map(g => `<p class="oside-h">${esc(g)}</p><div class="ml-opts">${opts.filter(o => o.grp === g).map(o => `<button class="ml-opt" data-os="msend" data-v="${to.id}|${o.id}|${esc(o.arg || '')}" ${o.dis ? 'disabled' : ''}><b>${esc(o.label)}</b><small>${esc(o.dis || o.note)}</small></button>`).join('')}</div>`).join('')}</article>`;
}
export function mailCmd(w, c, v) {
  const st = phoneStore(), ids = (th: string) => items().filter(it => it.th === th).map(it => it.id);
  ver++;
  if (c === 'mnew') { w.sub.cmp = w.sub.cmp ? null : { to: '' }; w.sub.cq = ''; return true; }
  if (c === 'mto') { w.sub.cmp = { to: v }; return true; }
  if (c === 'mmeet') { w.sub.cmp = null; UI.osOpen('cal', { sub: { nm: { grp: A.MEETING_GROUPS[0], t: '', who: [v], tg: '', team: '', slot: '' } } }); return true; }
  if (c === 'msend') { const [eid, id, arg] = v.split('|'), e = G.S.employees.find(x => x.id === eid); const r = A.sendChat('e:' + eid, id, arg || ''); if (r) A.toast(r, 'bad'); else { A.toast(`Sent to ${e ? e.name : 'them'}`); w.sub.cmp = null; UI.afterAction(); } return true; }
  if (c === 'box') { w.sub.box = v; w.sub.mail = ''; w.sub.one = ''; w.scrollTop = true; return true; }
  if (c === 'mail') { w.sub.cmp = null; if (w.sub.mail !== v) { w.sub.one = ''; w.sub.peek = ''; } w.sub.mail = v; return true; }
  if (c === 'one') { w.sub.one = w.sub.one === v ? '' : v; return true; }
  if (c === 'peek') { w.sub.peek = w.sub.peek === v ? '' : v; return true; }
  if (c === 'arch') { const l = ids(v), on = l.every(id => st.arch[id]); for (const id of l) { if (on) delete st.arch[id]; else { st.arch[id] = G.S.day; st.read[id] = 1; } } if (!on) UI.osNotify?.('Archived', '', null, true); w.sub.mail = ''; return true; }
  if (c === 'unread') { for (const id of ids(v)) delete st.read[id]; w.sub.mail = ''; w.sub.one = ''; return true; }
  if (c === 'allread') { const box = w.sub.box || 'inbox'; for (const it of items()) if (inBox(it, box, st)) st.read[it.id] = 1; return true; }
  if (c === 'filemail') { const m = A.mailById(v), f = m?.att?.f; if (A.fileAttachment(v)) { A.toast(`Filed under Files > ${A.folderPath(f)}`); UI.afterAction?.(); } return true; }
  if (c === 'fileall') { let n = 0; for (const m of A.unfiled()) if (A.fileAttachment(m.id)) n++; if (n) { A.toast(`${n} attachment${n === 1 ? '' : 's'} filed under Files`); UI.afterAction?.(); } return true; }
  if (c === 'archone') { st.arch[v] = G.S.day; st.read[v] = 1; if (w.sub.one === v) w.sub.one = ''; else w.sub.mail = ''; UI.osNotify?.('Archived', '', null, true); return true; }
  if (c === 'mreply') {
    const [id, oid] = v.split('|'), m = A.mailById(id), o = m && A.mailReplies(m).find(x => x.id === oid); if (!o) return true;
    if (o.go) { UI.osOpen('cal', { sub: { nm: { grp: A.MEETING[o.go.t].grp, t: o.go.t, who: o.go.who || [], tg: o.go.tg || '', team: o.go.team || '', slot: '' }, pq: '', meet: '' } }); return true; }
    const err = A.sendReply(id, oid); if (err) A.toast(err, 'bad'); else { const r = m.rp?.[m.rp.length - 1]; if (r?.[3]) A.toast(r[3]); UI.afterAction?.(); }
    return true;
  }
  if (c === 'opendoc') { openDoc(v); return true; }
  if (c === 'reveal') { const d = A.docById(v); if (d) UI.osOpen('bindery', { sub: { folder: d.folder, file: d.id, q: '' } }); return true; }
  if (c === 'openfolder') { UI.osOpen('bindery', { sub: { folder: v, file: '', q: '' } }); return true; }
  if (c === 'person') { openPerson(v); return true; }
  if (c === 'netgo') { UI.osOpen('web', { go: 'rolodeck.web/msg/' + v }); return true; }
  return meetingCmd(w, c, v);
}
UI.simUnread = () => { const st = phoneStore(); let n = 0; for (const it of items()) if (it.sim && !st.read[it.id] && !st.arch[it.id]) n++; return n; };
