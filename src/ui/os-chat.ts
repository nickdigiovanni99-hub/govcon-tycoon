// @ts-nocheck
// Relay: texts and team chat, with a composer for the things you can say (src/sim/talk.ts).
import * as A from '../api';
import { UI } from './hooks';
import { threads, phoneStore, huddle, CHANNELS, members, chanUnread, ingest, phoneWhen, replyText, giveKudos } from './phone';
import { esc, ic, avatar, I, cnt, empty, css, openPerson, paintSide } from './os-kit-mail';
const { G, clockLabel } = A as any;
const HASH = 'M5 9h15M4 15h15M10 3L8 21M16 3l-2 18';
const bare = (n: string) => String(n).replace(/ \(.*\)$/, '');
const eidOf = (k: string) => k.startsWith('e:') && G.S.employees.some(e => e.id === k.slice(2)) ? k.slice(2) : '';

/** The quick messages for a person or channel, grouped under small tabs. */
function composer(w, target: string) {
  const opts = A.chatOptions(target); if (!opts.length) return '';
  const grps = [...new Set(opts.map(o => o.grp))]; let g = w.sub.cg; if (!grps.includes(g)) g = grps[0];
  return `<div class="rl-compose"><div class="rl-ctabs" role="tablist"><span class="rl-none">Say something:</span>${grps.map(x => `<button class="${x === g ? 'on' : ''}" data-os="cgrp" data-v="${esc(x)}" role="tab" aria-selected="${x === g}">${esc(x)}</button>`).join('')}</div>
    <div class="rl-replies">${opts.filter(o => o.grp === g).map(o => `<button class="rl-chip" data-os="say" data-v="${esc(target)}|${o.id}|${esc(o.arg || '')}" ${o.dis ? 'disabled' : ''}>${esc(o.label)}<small>${esc(o.dis || o.note)}</small></button>`).join('')}</div></div>`;
}
export function relayParts(w) {
  css(); paintSide();
  const S = G.S, st = phoneStore(), live = ingest(), th = threads(), h = S.employees.length ? huddle() : {};
  let t = w.sub.t || (th[0] ? 't:' + th[0].t : S.employees.length ? 'c:general' : '');
  const pq = (w.sub.pq || '').trim().toLowerCase();
  const found = pq ? S.employees.filter(e => (e.name + ' ' + A.titleOf(e)).toLowerCase().includes(pq)).slice(0, 12) : [];
  const side = `${S.employees.length ? `<label class="osrch rl-find">${ic(I.search)}<input data-os-input="pq" value="${esc(w.sub.pq || '')}" placeholder="Message someone" aria-label="Find a person to message" autocomplete="off"></label>` : ''}
    ${pq ? `<p class="oside-h">People</p>${found.map(e => `<button class="oside-i rlt ${t === 't:e:' + e.id ? 'on' : ''}" data-os="thread" data-v="t:e:${e.id}">${avatar(e.name, e.id, 'sm')}<span><b>${esc(e.name)}</b><small>${esc(A.titleOf(e))}</small></span></button>`).join('') || '<p class="oside-e">Nobody matches.</p>'}` : ''}
    <p class="oside-h">Direct messages</p>${th.length ? th.slice(0, 40).map(x => { const nm = bare(st.names[x.t] || x.t); return `<button class="oside-i rlt ${t === 't:' + x.t ? 'on' : ''} ${x.unread ? 'unread' : ''}" data-os="thread" data-v="t:${esc(x.t)}">${avatar(nm, eidOf(x.t), 'sm')}<span><b>${esc(nm)}</b><small>${x.last.from === 'me' ? 'You: ' : ''}${esc(x.last.text)}</small></span>${x.unread ? '<i class="odot" style="--c:var(--os-acc)"></i>' : ''}</button>`; }).join('') : '<p class="oside-e">No messages yet.</p>'}
    <p class="oside-h">Huddle channels</p>${S.employees.length ? CHANNELS.map(c => { const n = chanUnread(c.id); return `<button class="oside-i ${t === 'c:' + c.id ? 'on' : ''} ${n ? 'unread' : ''}" data-os="thread" data-v="c:${c.id}">${ic(HASH)}<span>${esc(c.name)}</span>${cnt(n)}</button>`; }).join('') : '<p class="oside-e">Channels open when you hire your first employee.</p>'}`;
  let main = '', sub = '';
  if (t.startsWith('t:')) {
    const k = t.slice(2), eid = eidOf(k), e = eid && S.employees.find(x => x.id === eid);
    const name = st.names[k] || (e ? `${e.name} (${A.titleOf(e)})` : k), ms = st.msgs.filter(m => m.t === k);
    st.tread[k] = S.day * 24 + S.hour;
    const open = live.filter(l => l.t === k && l.replies && !st.done[l.key]);
    const bub = ms.map((m, i) => { const prev = ms[i - 1]; return `${!prev || prev.d !== m.d ? `<p class="rl-stamp">${phoneWhen(m.d)}</p>` : ''}<div class="rl-b ${m.from === 'me' ? 'me' : ''}"><p>${esc(m.text)}</p><time>${clockLabel(m.h)}</time></div>`; }).join('');
    const tag = e ? `${presLine(e)} · ${A.titleOf(e)} · ${A.TRAITS[A.traitOf(e)].name} · morale ${Math.round(e.morale)}` : /\(/.test(name) ? name.replace(/^.*\((.*)\)$/, '$1') : k.startsWith('e:') ? 'No longer with the company' : k.startsWith('p:') ? 'Partner' : 'Text message';
    main = `<div class="rl"><header class="rl-h">${avatar(bare(name), eid)}<span><b>${esc(bare(name))}</b><small>${esc(tag)}</small></span>${e ? `<span class="osp"></span><button class="obtn" data-os="meetwith" data-v="${eid}">${ic(I.cal)}Meet</button><button class="obtn" data-os="person" data-v="${eid}">${ic(I.team)}Roster</button>` : ''}</header>
      <div class="rl-conv" data-keep="conv" data-bottom="${esc(t)}|${ms.length}">${bub || `<p class="rl-stamp">${e ? `No messages with ${esc(e.name.split(' ')[0])} yet. Pick something to say below.` : 'No messages.'}</p>`}</div>
      <footer class="rl-f">${open.map(l => `<div class="rl-replies">${l.replies.map((r, i) => `<button class="rl-chip" data-os="reply" data-v="${esc(l.key)}|${i}">${esc(r.label)}${r.note ? `<small>${esc(r.note)}</small>` : ''}</button>`).join('')}</div>`).join('')}${e ? composer(w, 'e:' + eid) : open.length ? '' : '<p class="rl-none">Nothing to answer. Replies show up here when someone needs one.</p>'}</footer></div>`;
    sub = bare(name);
  } else if (t.startsWith('c:')) {
    const ch = t.slice(2), c = CHANNELS.find(x => x.id === ch), posts = (h[ch] || []), m = members(ch), wk = Math.floor(S.day / 7), given = st.kudos[ch] === wk;
    if (posts.length) st.hread[ch] = posts[posts.length - 1].id;
    const byName = new Map(S.employees.map(e => [e.name, e.id]));
    main = `<div class="rl"><header class="rl-h"><span class="rl-hash">#</span><span><b>${esc(c.name)}</b><small>${m.length} member${m.length === 1 ? '' : 's'}</small></span></header>
      <div class="rl-conv chan" data-keep="conv" data-bottom="${esc(t)}|${posts.length}">${posts.length ? posts.slice(-80).map((p, i, a) => `${!a[i - 1] || a[i - 1].d !== p.d ? `<p class="rl-stamp">${phoneWhen(p.d)}</p>` : ''}<div class="rl-post ${p.me ? 'me' : ''}">${p.me ? `<canvas width="56" height="56" data-look="me" class="av mav"></canvas>` : p.bot ? `<span class="oav bot">${esc(p.who.slice(0, 2).toUpperCase())}</span>` : avatar(p.who, p.e || byName.get(p.who) || '')}<div><b>${esc(p.who)}${p.me ? ' (you)' : ''}</b>${p.h != null ? `<time>${clockLabel(p.h)}</time>` : ''}<p>${esc(p.text)}</p></div></div>`).join('') : '<p class="rl-stamp">Quiet in here.</p>'}</div>
      <footer class="rl-f"><div class="rl-replies" style="margin-bottom:8px"><button class="rl-chip" data-os="kudos" data-v="${ch}" ${given || !m.length ? 'disabled' : ''}>${given ? 'You gave this team a shout-out this week' : `Give #${esc(c.name)} a shout-out`}<small>${given ? 'Once a week per channel.' : `1 energy. Morale +2 for ${m.length} ${m.length === 1 ? 'person' : 'people'}.`}</small></button></div>${composer(w, 'c:' + ch)}</footer></div>`;
    sub = '#' + c.name;
  } else main = empty('No conversations yet. Partners, staff, family and friends text you here.', I.unread);
  return { side, main, cls: 'fill', sub };
}
export function relayCmd(w, c, v) {
  if (c === 'thread') { w.sub.t = v; w.sub.cg = ''; if (w.sub.pq) { w.sub.pq = ''; const i = w.el?.querySelector('[data-os-input="pq"]'); if (i) i.value = ''; } return true; }
  if (c === 'reply') { const r = replyText(v); if (r) A.toast(r, 'bad'); else if (r === '') UI.afterAction(); return true; }
  if (c === 'kudos') { const r = giveKudos(v); if (r) A.toast(r, 'bad'); else if (r === '') UI.afterAction(); return true; }
  if (c === 'cgrp') { w.sub.cg = v; return true; }
  if (c === 'say') { const [target, id, arg] = v.split('|'); const r = A.sendChat(target, id, arg || ''); if (r) A.toast(r, 'bad'); else { phoneStore().tread[target] = G.S.day * 24 + G.S.hour + 1; UI.afterAction(); } return true; }
  if (c === 'person') { openPerson(v); return true; }
  if (c === 'meetwith') { UI.osOpen('cal', { sub: { nm: { grp: 'One-on-one', t: 'one', who: [v], tg: '', team: '', slot: '' }, pq: '' } }); return true; }
  return false;
}
/** "Online", "In a meeting", "Offline until 9 AM" and their local time when they live in another time zone. */
function presLine(e) {
  const p = A.presenceOf(e), tz = A.tzOf(e), S = G.S;
  let t = A.PRESENCE_TEXT[p];
  if (p === 'offline') { const w = A.workWindow(e); if (S.hour < w.start) t += ` until ${A.fmtHour(Math.round(w.start * 4) / 4)}`; }
  if (tz.d) t += ` · ${A.fmtHour(Math.floor(((S.hour - tz.d) + 24) % 24 * 4) / 4)} their time (${tz.id})`;
  return t;
}
