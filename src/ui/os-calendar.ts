// @ts-nocheck
// Calendar: deadlines, your day, the meetings on it and the composer for calling a meeting of your own.
// The rules live in src/sim/meetings.ts; this file only draws them and passes clicks through.
import * as A from '../api';
import { UI } from './hooks';
import { comingUpEvents } from './desk';
import { esc, ic, day, avatar, I, sideItem, cnt, empty, css, openPerson } from './os-kit-mail';
const { G, dateLabel, clockLabel, money } = A as any;

const hrs = (h: number) => h < 1 ? `${Math.round(h * 60)} min` : `${h} hour${h === 1 ? '' : 's'}`;
const whenOf = (m) => `${dateLabel(m.d, { weekday: 'short', month: 'short', day: 'numeric' })}, ${clockLabel(m.h)}`;
const ST_CLS = { inv: 'inv', acc: 'acc', del: 'del', done: 'done', miss: 'miss', dec: 'dec', staff: 'staff' };
/** Changes whenever any meeting changes state or time. For caches that hold text about meetings. */
export function meetSig() { let s = ''; for (const m of A.meetings()) s += m.id + m.st + m.d + '.' + m.h + (m.del || '') + '|'; return s; }
const organizer = (m) => m.by === 'you' ? { name: 'You', title: 'Organizer', eid: '' } : A.sender(m.by);
function roomLine(m) {
  const n = A.attendees(m).length, ext = A.externalOf(m), parts = [];
  if (m.by !== 'you') parts.push(A.sender(m.by).name);
  if (ext && ext !== m.by) parts.push(A.sender(ext).name);
  if (m.st === 'staff') return `${A.sender(m.by).name} and the team of ${m.n || n}`;
  if (n) { const ppl = A.attendees(m).filter(e => 'e:' + e.id !== m.by); if (ppl.length && ppl.length <= 3) parts.push(...ppl.map(e => e.name)); else if (ppl.length) parts.push(`${ppl.length} of your people`); }
  parts.push(m.st === 'del' && m.del ? `${A.personName(m.del).name} for you` : 'you');
  return parts.join(', ');
}
/** People worth sending in your place: the best fits first. */
function delegates(m, T) {
  const inRoom = new Set(A.attendees(m).map(e => e.id));
  return G.S.employees.filter(e => !(T.who === 'one' && inRoom.has(e.id)) && 'e:' + e.id !== m.by).map(e => ({ e, f: A.delegateFit(e, T) })).sort((a, b) => b.f - a.f || a.e.name.localeCompare(b.e.name)).slice(0, 6);
}
/** One meeting with everything you can do about it. Used in Dispatch under an invitation and in Calendar. */
export function meetingCard(m, where = 'cal', pick = '') {
  const T = A.MEETING[m.t], S = G.S; if (!T) return '';
  const o = organizer(m), fresh = A.freshness(m), past = m.d < S.day || (m.d === S.day && m.h + T.h < S.hour);
  const b = (cmd, label, cls = '', v = m.id, dis = '') => `<button class="btn sm ${cls}" data-os="${cmd}" data-v="${esc(v)}" ${dis ? `disabled title="${esc(dis)}"` : ''}>${label}</button>`;
  let acts = '', note = '';
  if (m.st === 'inv' && !past) acts = b('macc', 'Accept', 'pri') + b('mdec', 'Decline') + b('mprop', 'Propose new time', '', m.id, m.moved >= 2 ? 'Already moved twice' : '') + b('mdelpick', 'Send someone else');
  else if (m.st === 'acc' && !past) {
    const can = A.joinable(m);
    acts = (can ? b('mjoin', `Join now <small>${T.e} energy, ${hrs(T.h)}</small>`, 'pri', m.id, S.busy ? 'You are busy with something else' : '') : '') + (m.by === 'you' ? b('mcancel', 'Cancel') : b('mdec', 'Decline') + b('mprop', 'Propose new time', '', m.id, m.moved >= 2 ? 'Already moved twice' : '')) + b('mdelpick', 'Send someone else');
    note = can ? 'It is time. Join to hold it; if the clock passes the end you miss it.' : `On your calendar. Come back to Calendar ${m.d === S.day ? 'at ' + clockLabel(m.h) : 'that day'} and join. Missing it costs ${m.by.startsWith('e:') || m.by === 'you' && !A.externalOf(m) ? 'morale' : 'the relationship'}.`;
  } else if (m.st === 'del' && !past) { acts = b('macc', 'Go yourself instead') + b('mdelpick', 'Send someone different') + b('mdec', m.by === 'you' ? 'Cancel' : 'Decline', '', m.id); note = `${A.personName(m.del).name} goes in your place and gets about ${Math.round(A.delegateFit(G.S.employees.find(e => e.id === m.del) || { skill: 0, level: 'junior', fn: '' }, T) * 100)}% of what you would. You spend no energy.`; }
  else if (m.st === 'staff') note = m.d > S.day ? 'Your lead runs this one. Nothing for you to do.' : '';
  const picker = pick === m.id && (m.st === 'inv' || m.st === 'acc' || m.st === 'del') ? `<div class="mt-del"><p>Who goes? The share is how much of the result they bring back.</p>${delegates(m, T).map(x => `<button class="mt-dl" data-os="mdel" data-v="${m.id}|${x.e.id}">${avatar(x.e.name, x.e.id, 'sm')}<span><b>${esc(x.e.name)}</b><small>${esc(A.titleOf(x.e))}</small></span><em>${Math.round(x.f * 100)}%</em></button>`).join('') || '<p>Nobody to send.</p>'}</div>` : '';
  return `<section class="mt-card st-${ST_CLS[m.st]}" data-mt="${m.id}"><header><span class="mt-ic">${ic(I.cal)}</span><span><b>${esc(A.meetingTitle(m))}</b><small>${esc(T.grp)} · ${whenOf(m)} · ${hrs(T.h)}</small></span><i class="otag ${m.st === 'inv' ? 'mid' : m.st === 'acc' || m.st === 'done' ? 'good' : m.st === 'miss' ? 'bad' : ''}">${esc(A.STATUS_TEXT[m.st])}</i></header>
    <dl class="odl"><dt>Called by</dt><dd>${esc(o.name)}${o.title && m.by !== 'you' ? ', ' + esc(o.title) : ''}</dd><dt>In the room</dt><dd>${esc(roomLine(m))}</dd>${m.st === 'done' || m.st === 'miss' || m.st === 'dec' ? '' : `<dt>If you attend</dt><dd>${T.e} energy. ${esc(A.effectLines(T).join('; '))}.${fresh < 0.99 ? ` <b class="warnt">Held recently: ${Math.round(fresh * 100)}% effect.</b>` : ''}</dd>`}${where !== 'mail' && m.why ? `<dt>Why</dt><dd>${esc(m.why)}</dd>` : ''}${m.out && where !== 'mailout' ? `<dt>Outcome</dt><dd>${esc(m.out)}</dd>` : ''}</dl>
    ${note ? `<p class="mt-note">${esc(note)}</p>` : ''}${acts ? `<div class="mt-acts">${acts}</div>` : ''}${picker}</section>`;
}
/** Clicks on a meeting card, wherever it is shown. */
export function meetingCmd(w, c, v) {
  const done = (err: string, ok = '') => { if (err) A.toast(err, 'bad'); else { if (ok) A.toast(ok); UI.afterAction?.(); } return true; };
  if (c === 'macc') { w.sub.dpick = ''; return done(A.respondInvite(v, 'acc'), 'On your calendar'); }
  if (c === 'mdec') { w.sub.dpick = ''; const m = A.meetingById(v); return done(m && m.by === 'you' ? A.cancelMeeting(v) : A.respondInvite(v, 'dec'), m && m.by === 'you' ? 'Cancelled' : 'Declined'); }
  if (c === 'mprop') { w.sub.dpick = ''; const err = A.respondInvite(v, 'prop'); const m = A.meetingById(v); return done(err, m ? `Moved to ${whenOf(m)}` : ''); }
  if (c === 'mdelpick') { w.sub.dpick = w.sub.dpick === v ? '' : v; return true; }
  if (c === 'mdel') { const [id, eid] = v.split('|'); w.sub.dpick = ''; return done(A.respondInvite(id, 'del', eid), `${A.personName(eid).name} will go for you`); }
  if (c === 'mjoin') return done(A.joinMeeting(v));
  if (c === 'mcancel') return done(A.cancelMeeting(v), 'Cancelled');
  return false;
}

// ---------- the composer ----------
function composer(w) {
  const S = G.S, nm = w.sub.nm, T = nm.t ? A.MEETING[nm.t] : null, grp = nm.grp || A.MEETING_GROUPS[0];
  const types = A.MEETINGS.filter(x => x.grp === grp);
  const base = (x) => A.meetingBlock({ t: x.id, who: x.id === nm.t ? nm.who : [], team: x.id === nm.t ? nm.team : '', tg: x.id === nm.t ? nm.tg : '' });
  // a type is unavailable only for reasons no choice on the right can fix
  const hard = (x) => { const r = base(x); return /^(Pick|Twelve)/.test(r) ? '' : x.about && !A.aboutChoices(x).some(c => !c.no) ? (A.aboutChoices(x)[0]?.no || `Nothing to hold it about yet.`) : x.about ? '' : r; };
  const left = `<div class="nm-grps">${A.MEETING_GROUPS.map(g => `<button class="${g === grp ? 'on' : ''}" data-os="nmgrp" data-v="${esc(g)}">${esc(g)}<i>${A.MEETINGS.filter(x => x.grp === g).length}</i></button>`).join('')}</div>
    <div class="nm-types" data-keep="nmtypes">${types.map(x => { const no = hard(x); return `<button class="nm-type ${nm.t === x.id ? 'on' : ''} ${no ? 'no' : ''}" data-os="nmtype" data-v="${x.id}"><b>${esc(x.name)}</b><small>${hrs(x.h)} · ${x.e} energy${x.cost || x.flat ? ' · costs money' : ''}${x.ext ? ` · with ${x.ext === 'customer' ? 'the customer' : x.ext === 'partner' ? 'a partner' : 'outsiders'}` : ''}</small><p>${esc(no || x.what)}</p></button>`; }).join('')}</div>`;
  let right = empty('Pick a kind of meeting on the left. There are ' + A.MEETINGS.length + ' to choose from.', I.cal);
  if (T) {
    const pk = { t: T.id, who: nm.who || [], team: nm.team || '', tg: nm.tg || '' }, secs: string[] = [];
    if (T.about) {
      const ch = A.aboutChoices(T), label = { pursuit: 'Which pursuit', proposal: 'Which proposal', contract: 'Which contract', req: 'Which requisition', office: 'Which buying office', partner: 'Which partner' }[T.about];
      secs.push(`<h3>${label}</h3><div class="nm-list" data-keep="nmab">${ch.length ? ch.slice(0, 60).map(c => `<button class="nm-opt ${nm.tg === c.id ? 'on' : ''}" data-os="nmtg" data-v="${esc(c.id)}" ${c.no ? 'disabled' : ''}><b>${esc(c.name)}</b><small>${esc(c.no || c.sub)}</small></button>`).join('') : `<p class="sub">Nothing to choose from yet.</p>`}</div>`);
    }
    if (T.who === 'team' && !T.about && !T.req?.ws) secs.push(`<h3>Which team</h3><div class="nm-list" data-keep="nmteam">${A.teamChoices().slice(0, 60).map(t => `<button class="nm-opt ${nm.team === t.id ? 'on' : ''}" data-os="nmteam" data-v="${esc(t.id)}"><b>${esc(t.name)}</b><small>${t.n} ${t.n === 1 ? 'person' : 'people'}</small></button>`).join('') || '<p class="sub">No teams yet.</p>'}</div>`);
    if (T.who === 'one' || T.who === 'some') {
      const q = (w.sub.pq || '').trim().toLowerCase(), sel = new Set(nm.who || []), O = A.org();
      const pool = S.employees.filter(e => !q || (e.name + ' ' + A.titleOf(e)).toLowerCase().includes(q)).sort((a, b) => (+sel.has(b.id) - +sel.has(a.id)) || (+!O.mgr.get(a.id) < +!O.mgr.get(b.id) ? 1 : +!O.mgr.get(a.id) > +!O.mgr.get(b.id) ? -1 : 0) || a.name.localeCompare(b.name)).slice(0, 40);
      secs.push(`<h3>${T.who === 'one' ? 'Who' : T.id === 'mediate' ? 'Which two people' : 'Who is in the room'}${sel.size ? ` <i>${sel.size} picked</i>` : ''}</h3>${S.employees.length > 8 ? `<label class="osrch nm-pq">${ic(I.search)}<input data-os-input="pq" value="${esc(w.sub.pq || '')}" placeholder="Find a person by name or title" aria-label="Find a person" autocomplete="off"></label>` : ''}
        <div class="nm-list ppl" data-keep="nmppl">${pool.map(e => { const load = A.meetingLoad(e); return `<button class="nm-opt p ${sel.has(e.id) ? 'on' : ''}" data-os="nmwho" data-v="${e.id}">${avatar(e.name, e.id, 'sm')}<span><b>${esc(e.name)}</b><small>${esc(A.titleOf(e))} · morale ${Math.round(e.morale)}${load > A.OVERLOAD ? ' · in too many meetings' : ''}</small></span>${sel.has(e.id) ? ic(I.check) : ''}</button>`; }).join('') || '<p class="sub">Nobody matches.</p>'}</div>`);
    }
    const block = A.meetingBlock(pk), ppl = block ? [] : A.attendees(pk), slots = A.slotChoices(T.id), fresh = block ? 1 : A.freshness(pk), costv = block ? 0 : A.meetingCost(pk);
    if (!slots.some(s => s.d + ':' + s.h === nm.slot)) nm.slot = slots[0] ? slots[0].d + ':' + slots[0].h : '';
    secs.push(`<h3>When</h3><div class="nm-slots">${slots.map(s => `<button class="${nm.slot === s.d + ':' + s.h ? 'on' : ''}" data-os="nmslot" data-v="${s.d}:${s.h}">${esc(s.label)}</button>`).join('') || '<p class="sub">No free slot in the next week.</p>'}</div>`);
    const over = ppl.filter(e => A.meetingLoad(e) > A.OVERLOAD).length, ext = block ? '' : A.externalOf(pk);
    const sum = `<div class="nm-sum"><h3>What it does</h3><ul>${A.effectLines(T).map(l => `<li>${esc(l[0].toUpperCase() + l.slice(1))}.</li>`).join('')}</ul>
      <dl class="odl"><dt>Costs you</dt><dd>${T.e} energy and ${hrs(T.h)}${costv ? `, ${money(costv)}` : ''}</dd><dt>Costs them</dt><dd>${ppl.length ? `${ppl.length} ${ppl.length === 1 ? 'person loses' : 'people lose'} ${hrs(T.h)} of work the next day` : ext ? 'Nobody on your payroll' : 'Pick who attends'}${T.who === 'all' ? '. Contract staff go unbilled for it' : ''}</dd>${ext ? `<dt>Also there</dt><dd>${esc(A.sender(ext).name)}, ${esc(A.sender(ext).org)}</dd>` : ''}<dt>Cooldown</dt><dd>${T.cd >= 900 ? 'Once per subject' : `${T.cd} days for full effect with the same people or subject`}${fresh < 0.99 ? `. <b class="warnt">Held recently: ${Math.round(fresh * 100)}% of the effect this time.</b>` : ''}</dd></dl>
      ${over ? `<p class="mt-note bad">${over === 1 ? 'One person' : over + ' people'} in the room already sat in more than ${A.OVERLOAD} hours of meetings this week. They lose morale instead of gaining it.</p>` : ''}
      ${block ? `<p class="mt-note bad">${esc(block)}</p>` : ''}<div class="mt-acts"><button class="btn pri" data-os="nmgo" ${block || !nm.slot ? 'disabled' : ''}>${nm.slot && slots.find(s => s.d + ':' + s.h === nm.slot)?.label === 'Now' ? 'Hold it now' : 'Put it on the calendar'}</button><button class="btn" data-os="nmclose">Cancel</button></div></div>`;
    right = `<div class="nm-r" data-keep="nmr"><header><h2>${esc(T.name)}</h2><p>${esc(T.what)}</p></header>${secs.join('')}${sum}</div>`;
  }
  return `<div class="nm"><div class="nm-l">${left}</div>${right}</div>`;
}
function composerCmd(w, c, v) {
  const nm = w.sub.nm; if (!nm) return false;
  if (c === 'nmclose') { w.sub.nm = null; return true; }
  if (c === 'nmgrp') { nm.grp = v; return true; }
  if (c === 'nmtype') { if (nm.t !== v) { nm.t = v; nm.tg = ''; nm.team = ''; nm.slot = ''; const T = A.MEETING[v]; if (T.who !== 'one' && T.who !== 'some') nm.who = []; else if (T.who === 'one') nm.who = (nm.who || []).slice(0, 1); } return true; }
  if (c === 'nmtg') { nm.tg = v; return true; }
  if (c === 'nmteam') { nm.team = v; return true; }
  if (c === 'nmslot') { nm.slot = v; return true; }
  if (c === 'nmwho') { const T = A.MEETING[nm.t]; nm.who ||= []; if (T.who === 'one') nm.who = nm.who[0] === v ? [] : [v]; else if (nm.who.includes(v)) nm.who = nm.who.filter(x => x !== v); else if (nm.who.length < 12) nm.who.push(v); return true; }
  if (c === 'nmgo') {
    const [d, h] = String(nm.slot).split(':').map(Number), T = A.MEETING[nm.t], S = G.S, n0 = A.meetings().length;
    const err = A.scheduleMeeting({ t: nm.t, who: nm.who, team: nm.team, tg: nm.tg, d, h });
    if (err) { A.toast(err, 'bad'); return true; }
    const m = A.meetings()[A.meetings().length - 1]; w.sub.nm = null; w.sub.meet = m && A.meetings().length > n0 ? m.id : '';
    if (m && d === S.day && A.joinable(m)) { const e2 = A.joinMeeting(m.id); if (e2) A.toast(e2, 'bad'); }
    else A.toast(`${T.name} is on the calendar`);
    UI.afterAction?.(); return true;
  }
  return false;
}

// ---------- the app ----------
export function calParts(w) {
  css(); A.meetingClock();
  const S = G.S;
  if (w.sub.nm) return { side: sideHTML(w), main: composer(w), cls: 'fill', sub: 'New meeting', tool: `<button class="obtn" data-os="nmclose">${ic(I.left)}Back to the calendar</button><b class="cl-range">New meeting</b><span class="osp"></span><small class="at-hint">${A.MEETINGS.length} kinds of meeting in ${A.MEETING_GROUPS.length} groups</small>` };
  const ev = comingUpEvents(), wk = w.sub.wk || 0, g0 = A.gameDate(S.day), dow = g0.getDay(), start = S.day - dow + wk * 7;
  const days = Array.from({ length: 7 }, (_, i) => start + i), s = A.sched();
  const byDay = d => ev.filter(e => e.d === d);
  const nms = A.netMeetings(), nmBy = (d: number) => nms.filter(x => x.until === d);
  const H0 = 6, H1 = 24, hh = Array.from({ length: H1 - H0 }, (_, i) => H0 + i), oh = A.officeHours();
  const timed = (d: number) => { const out = []; if (d === S.day) { if (S.busy) out.push({ a: S.busy.from, b: S.busy.until, t: S.busy.label, c: 'busy' }); } out.push({ a: s.wake, b: s.wake + 0.5, t: 'Wake up', c: 'me' }); if (!A.isWeekend(d)) out.push({ a: oh.start, b: oh.end, t: 'Office hours', c: 'oh' }); out.push({ a: s.bed, b: Math.min(24, s.bed + 0.5), t: 'Bedtime', c: 'me' }); return out; };
  const pos = (a, b) => `top:${(Math.max(H0, a) - H0) / (H1 - H0) * 100}%;height:${Math.max(2.2, (Math.min(H1, b) - Math.max(H0, a)) / (H1 - H0) * 100)}%`;
  const cols = days.map(d => {
    const g = A.gameDate(d), es = byDay(d), ms = A.meetingsOn(d), mine = ms.filter(m => m.st !== 'staff'), staff = ms.filter(m => m.st === 'staff' || (m.st === 'done' && m.team && !m.w && m.by.startsWith('e:') && !m.tg));
    const own = mine.filter(m => !staff.includes(m));
    return `<div class="cl-col ${d === S.day ? 'now' : ''} ${d < S.day ? 'past' : ''}"><header><small>${g.toLocaleDateString('en-US', { weekday: 'short' })}</small><b>${g.getDate()}</b></header><div class="cl-all">${es.map(e => `<button class="cl-ev ${e.hot ? 'hot' : ''} a-${e.app}" data-os="open" data-v="${e.app}" title="${esc(e.title)}"><b>${esc(e.k)}</b><small>${esc(e.title)}</small></button>`).join('')}${nmBy(d).map(x => `<button class="cl-ev a-net" data-os="nmeet" data-v="${x.id}" title="${esc(x.p.name)} agreed to meet. Last day to hold it. Click to meet now."><b>Meet ${esc(x.p.name.split(' ')[0])}</b><small>Last day</small></button>`).join('')}${staff.length ? `<button class="cl-ev team" data-os="meet" data-v="${staff[0].id}" title="Meetings your leads run themselves"><b>${staff.length} team meeting${staff.length === 1 ? '' : 's'}</b><small>Run by your leads</small></button>` : ''}</div>
      <div class="cl-day">${timed(d).filter(x => x.b > H0).map(x => `<i class="cl-blk ${x.c}" style="${pos(x.a, x.b)}"><span>${esc(x.t)}</span></i>`).join('')}${own.map(m => { const T = A.MEETING[m.t]; return `<button class="cl-mt st-${ST_CLS[m.st]} ${w.sub.meet === m.id ? 'on' : ''}" style="${pos(m.h, m.h + Math.max(0.75, T.h))}" data-os="meet" data-v="${m.id}" title="${esc(A.meetingTitle(m))}, ${clockLabel(m.h)}. ${esc(A.STATUS_TEXT[m.st])}"><b>${esc(T.name)}</b><small>${clockLabel(m.h)}</small></button>`; }).join('')}${d === S.day ? `<i class="cl-now" style="top:${(Math.max(H0, Math.min(H1, S.hour)) - H0) / (H1 - H0) * 100}%"></i>` : ''}</div></div>`;
  }).join('');
  const grid = `<div class="cl"><div class="cl-hrs"><div class="cl-hsp"></div><div class="cl-hl">${hh.filter(h => h % 2 === 0).map(h => `<span style="top:${(h - H0) / (H1 - H0) * 100}%">${A.fmtHour(h).replace(':00', '')}</span>`).join('')}</div></div>${cols}</div>`;
  // the pane on the right: the meeting you clicked, or the day's team meetings
  const sel = w.sub.meet ? A.meetingById(w.sub.meet) : null;
  let pane = '';
  if (sel) {
    const isStaff = sel.st === 'staff' || (sel.team && !sel.w && sel.by.startsWith('e:') && !sel.tg && sel.st === 'done');
    const group = isStaff ? A.meetingsOn(sel.d).filter(m => m.st === 'staff' || (m.st === 'done' && m.team && !m.w && m.by.startsWith('e:') && !m.tg)) : [sel];
    pane = `<aside class="cl-pane" data-keep="pane"><div class="cl-pane-h"><b>${isStaff ? `Team meetings, ${day(sel.d)}` : 'Meeting'}</b><button class="obtn" data-os="meet" data-v="" aria-label="Close">${ic(I.x)}</button></div>${isStaff ? `<p class="sub">Leads who direct their own teams hold these every week. They cost the team a little working time and need nothing from you.</p>` : ''}${group.map(m => meetingCard(m, 'cal', w.sub.dpick)).join('')}</aside>`;
  }
  const nInv = A.meetings().filter(m => m.st === 'inv').length;
  return { side: sideHTML(w), main: `<div class="clw ${pane ? 'has' : ''}">${grid}${pane}</div>`, cls: 'fill',
    tool: `<button class="obtn pri" data-os="nmopen">${ic(I.plus)}New meeting</button><button class="obtn" data-os="wk" data-v="${wk - 1}" aria-label="Previous week">${ic(I.left)}</button><button class="obtn" data-os="wk" data-v="0">Today</button><button class="obtn" data-os="wk" data-v="${wk + 1}" aria-label="Next week">${ic(I.right)}</button><b class="cl-range">${dateLabel(days[0], { month: 'short', day: 'numeric' })} to ${dateLabel(days[6], { month: 'short', day: 'numeric', year: 'numeric' })}</b><span class="osp"></span><span class="cl-key"><i class="oh"></i>Office hours <i class="mt"></i>Meetings <i class="busy"></i>Busy</span>`,
    sub: `${dateLabel(S.day, { month: 'long', year: 'numeric' })}${nInv ? ` · ${nInv} invitation${nInv === 1 ? '' : 's'}` : ''}` };
}
function sideHTML(w) {
  const S = G.S, ev = comingUpEvents(), g0 = A.gameDate(S.day), wk = w.sub.wk || 0, start = S.day - g0.getDay() + wk * 7;
  const mStart = S.day - (g0.getDate() - 1), mDow = A.gameDate(mStart).getDay(), dim = new Date(g0.getFullYear(), g0.getMonth() + 1, 0).getDate();
  const all = A.meetings(), has = new Set(all.filter(m => m.st === 'inv' || m.st === 'acc' || m.st === 'del').map(m => m.d));
  const mini = `<div class="cl-mini"><b>${g0.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</b><div class="cl-mg">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => `<i>${x}</i>`).join('')}${'<span></span>'.repeat(mDow)}${Array.from({ length: dim }, (_, i) => { const d = mStart + i; return `<span class="${d === S.day ? 'today' : ''} ${has.has(d) || ev.some(e => e.d === d) ? 'has' : ''} ${d >= start && d < start + 7 ? 'wk' : ''}">${i + 1}</span>`; }).join('')}</div></div>`;
  const row = (m) => { const T = A.MEETING[m.t]; return `<button class="cl-mrow st-${ST_CLS[m.st]} ${w.sub.meet === m.id ? 'on' : ''}" data-os="meet" data-v="${m.id}"><time>${m.d === S.day ? clockLabel(m.h) : day(m.d)}</time><span><b>${esc(A.meetingTitle(m))}</b><small>${esc(m.by === 'you' ? 'You called it' : A.sender(m.by).name)}${m.st === 'del' ? ' · ' + esc(A.personName(m.del).name) + ' goes' : ''}</small></span></button>`; };
  const inv = all.filter(m => m.st === 'inv').sort((a, b) => a.d - b.d || a.h - b.h), up = all.filter(m => (m.st === 'acc' || m.st === 'del') && m.d >= S.day).sort((a, b) => a.d - b.d || a.h - b.h);
  const nm = A.netMeetings().sort((a, b) => a.until - b.until);
  const past = all.filter(m => (m.st === 'done' || m.st === 'miss') && (m.w || m.tg || m.by === 'you' || !m.team) && S.day - m.d <= 10).sort((a, b) => b.d - a.d || b.h - a.h).slice(0, 5);
  return `${mini}${inv.length ? `<p class="oside-h">Waiting for your answer ${cnt(inv.length, true)}</p>${inv.map(row).join('')}` : ''}
    <p class="oside-h">Your meetings</p>${up.length ? up.slice(0, 10).map(row).join('') : '<p class="oside-e">Nothing on the calendar. Call one with New meeting.</p>'}
    ${past.length ? `<p class="oside-h">Recently held</p>${past.map(row).join('')}` : ''}
    ${nm.length ? `<p class="oside-h">Said yes to meeting you ${cnt(nm.length, true)}</p>${nm.slice(0, 8).map(x => `<div class="cl-mrow nmeet"><time title="Last day to meet">${day(x.until)}</time><span><b>${esc(x.p.name)}</b><small>${esc(x.p.headline || x.p.org || '')}</small></span><button class="obtn pri sm" data-os="nmeet" data-v="${x.id}" title="${A.MEET.e} energy, ${A.MEET.h} hours">Meet</button></div>`).join('')}` : ''}
    <p class="oside-h">Deadlines, next two weeks</p><ul class="cl-up">${ev.slice(0, 10).map(e => `<li class="${e.hot ? 'hot' : ''}" data-os="open" data-v="${e.app}"><time>${day(e.d)}</time><span><b>${esc(e.k)}</b><small>${esc(e.title)}</small></span></li>`).join('') || '<li class="none">Nothing scheduled.</li>'}</ul>`;
}
export function calCmd(w, c, v) {
  if (c === 'wk') { w.sub.wk = +v; return true; }
  if (c === 'meet') { w.sub.meet = w.sub.meet === v ? '' : v; w.sub.dpick = ''; const m = v && A.meetingById(v); if (m && !w.sub.nm) { const g0 = A.gameDate(G.S.day); w.sub.wk = Math.floor((m.d - (G.S.day - g0.getDay())) / 7); } w.sub.nm = null; return true; }
  if (c === 'nmopen') { w.sub.nm = { grp: A.MEETING_GROUPS[0], t: '', who: v ? [v] : [], tg: '', team: '', slot: '' }; w.sub.pq = ''; return true; }
  if (c === 'person') { openPerson(v); return true; }
  if (c === 'nmeet') { const r = A.netHoldMeeting(v); if (r) A.toast(r, 'bad'); UI.afterAction(); return true; }
  return composerCmd(w, c, v) || meetingCmd(w, c, v);
}
