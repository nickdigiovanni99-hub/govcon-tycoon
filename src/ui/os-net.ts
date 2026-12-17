// @ts-nocheck
// Rolodeck, the professional network site in Skiff. Pages: the feed, your profile, anyone's profile, search,
// your network (connections and requests), messages, notifications and your company page. All state and
// rules live in src/sim/network.ts; this file only draws and forwards clicks.
import * as A from '../api';
import { esc, ic, day, dayY, usd, short, costLine, av, run, hue } from './os-kit-web';
import { U, L, X, OPEN, chip, empty, note, bar, kv, stat, sel, search, busy } from './os-web';
const { G, FUNCTIONS, FN_IDS, LEVEL_TAG, AGENCIES, NET } = A as any;
const H = 'rolodeck.web';
const P = (id: string) => U(H, 'p/' + id);
const first = (n: string) => String(n).split(' ')[0];
const ICN = { like: 'M7 11v9H4v-9zM7 11l4-7a2 2 0 012 2v3h5a2 2 0 012 2.3l-1.2 6.4A2 2 0 0116.8 19H7', msg: 'M4 5h16v11H9l-5 4z', plus: 'M12 5v14M5 12h14', check: 'M5 12.5l4.5 4.5L19 7.5', clock: 'M12 3a9 9 0 110 18 9 9 0 010-18zM12 7v5l3 2', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 110 6 3 3 0 010-6z', pin: 'M12 2.5a7 7 0 00-7 7c0 5 7 12 7 12s7-7 7-12a7 7 0 00-7-7z', brief: 'M4 8h16v11H4zM9 8V5h6v3', cap: 'M2 9l10-5 10 5-10 5zM6 11.5V16c1.5 1.5 3.5 2.3 6 2.3s4.5-.8 6-2.3v-4.5', shield: 'M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z', bell: 'M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 004 0', share: 'M4 12v7h16v-7M12 4v11M8 8l4-4 4 4' };
const ORG_TAG = { prime: 'Large prime', rival: 'Competitor', gov: 'Government', other: 'Industry', you: 'Your company' };
const who = (id: string, name: string, cls = '') => id ? L(P(id), esc(name), cls) : `<b>${esc(name)}</b>`;
const ago = (d: number) => { const n = G.S.day - Math.floor(d); return n <= 0 ? 'Today' : n === 1 ? 'Yesterday' : n < 7 ? `${n} days ago` : day(Math.floor(d)); };

// ---------- connection button ----------
function connBtn(id: string, sm = true) {
  const st = A.connState(id), lim = A.netLimits();
  if (st === 'self') return '';
  if (st === 'connected') return chip('Connected', 'good');
  if (st === 'sent') return `<span class="rk-pend">${ic(ICN.clock)}Request sent</span>`;
  if (st === 'incoming') return `<span class="rk-two">${X('nacc', id, 'Accept', (sm ? 'sm ' : '') + 'pri')}${X('nign', id, 'Ignore', (sm ? 'sm ' : '') + 'ghost')}</span>`;
  return X('nconn', id, `${ic(ICN.plus)}Connect`, (sm ? 'sm ' : '') + 'pri', lim.req <= 0 || busy(), lim.req <= 0 ? 'Daily request limit reached' : `${Math.round(A.acceptOdds(id) * 100)}% likely to accept`);
}
function personRow(id: string, extra = '') {
  const p = A.netProfile(id); if (!p) return '';
  const m = A.netMutuals(id);
  return `<div class="rk-row">${av(p.name, 'lg')}<div class="rk-who">${who(id, p.name)}<small>${esc(p.headline)}</small><small class="rk-meta">${esc(p.loc)}${m ? ` · ${m} mutual connection${m === 1 ? '' : 's'}` : ''}${extra ? ' · ' + extra : ''}</small></div><div class="rk-act">${connBtn(id)}</div></div>`;
}

// ---------- shell: left rail on every page ----------
function rail(cur: string) {
  const S = G.S, me = A.netProfile('me'), lim = A.netLimits(), un = A.netState().unread || 0, inc = A.netIncoming().length, wait = A.netInbox().length;
  const item = (path, label, glyph, n = 0) => `<button class="rk-nav ${cur === path ? 'on' : ''}" data-os="go" data-v="${U(H, path)}">${ic(glyph)}<span>${label}</span>${n ? `<b>${n}</b>` : ''}</button>`;
  return `<aside class="rk-rail"><section class="ws-card rk-me"><i class="rk-ban" style="--h:${hue(me.name)}"></i>${av(me.name, 'xl')}${L(U(H, 'me'), `<b>${esc(me.name)}</b>`)}<small>${esc(me.headline)}</small>
      <dl><dt>Connections</dt><dd>${A.connCount()}</dd><dt>Followers</dt><dd>${me.followers.toLocaleString('en-US')}</dd><dt>Profile views this week</dt><dd>${A.netViewCount()}</dd></dl></section>
    <nav class="ws-card rk-navs">${item('', 'Feed', 'M4 5h16M4 10h16M4 15h10M4 20h7')}${item('network', 'My network', 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0M17 11.5a3 3 0 100-6M21.5 20a5.5 5.5 0 00-4-5.3', inc)}${item('search', 'Find people', 'M10.5 4a6.5 6.5 0 104.6 11.1L20 20')}${item('msg', 'Messages', ICN.msg, wait)}${item('notif', 'Notifications', ICN.bell, un)}${item('company', 'Company page', ICN.brief)}</nav>
    <section class="ws-card rk-lim"><small>Today</small><p><b>${Math.max(0, lim.req)}</b> of ${lim.reqMax} requests left</p><p><b>${Math.max(0, lim.msg)}</b> of ${lim.msgMax} messages left</p>${A.netPremium() ? chip('Premium', 'good') : `<button class="wl" data-os="open" data-v="depot:rolopro">Raise the limits with Premium</button>`}</section></aside>`;
}
const page = (cur: string, title: string, mid: string, right = '') => ({ title: title + ' - Rolodeck', wide: true, body: `<div class="rk ${right ? '' : 'two'}">${rail(cur)}<div class="rk-mid">${mid}</div>${right ? `<aside class="rk-right">${right}</aside>` : ''}</div>` });

// ---------- feed ----------
const KIND_TAG = { win: 'Award', hire: 'New hire', job: 'Hiring', thought: '', share: 'Shared article', rival: 'Award', news: 'News', chat: '', move: 'Career' };
function likers(p) {
  const sh = A.postShown(p), names = sh.likes.map(id => A.netProfile(id)).filter(Boolean);
  if (!sh.n) return '<p class="rk-nolike">No reactions yet. They come in over a day or two.</p>';
  const more = sh.n - names.length;
  return `<div class="rk-likers"><span class="rk-faces">${names.slice(0, 5).map(x => av(x.name, 'sm')).join('')}</span><p>${names.slice(0, 3).map(x => who(x.id, x.name)).join(', ')}${names.length > 3 || more > 0 ? ` and ${sh.n - Math.min(3, names.length)} other${sh.n - Math.min(3, names.length) === 1 ? '' : 's'}` : ''} liked this</p></div>
    ${names.length > 3 ? `<details class="rk-all"><summary>See who liked it (${names.length} you know${more > 0 ? `, ${more} you do not` : ''})</summary><ul>${names.map(x => `<li>${av(x.name, 'sm')}${who(x.id, x.name)}<small>${esc(x.headline)}</small></li>`).join('')}</ul></details>` : ''}
    ${sh.com.map(([id, t]) => { const c = A.netProfile(id); return c ? `<div class="rk-com">${av(c.name, 'sm')}<div>${who(id, c.name)}<small>${esc(c.title)}</small><p>${esc(t)}</p></div></div>` : ''; }).join('')}`;
}
function feedItem(i) {
  const tag = KIND_TAG[i.kind];
  return `<article class="ws-card rk-post ${i.post ? 'mine' : ''}"><header>${av(i.whoName, 'lg')}<div>${i.who && i.who !== 'me' ? who(i.who, i.whoName) : i.who === 'me' ? L(U(H, 'me'), esc(i.whoName)) : `<b>${esc(i.whoName)}</b>`}<small>${esc(i.whoLine)}</small><small class="rk-meta">${ago(i.d)}</small></div>${tag ? chip(tag, i.kind === 'win' || i.kind === 'hire' ? 'good' : '') : ''}</header>
    <p class="rk-text">${esc(i.text)}</p>
    ${i.post ? `${i.post.fx ? `<p class="rk-fx">What it did: ${esc(i.post.fx)}.</p>` : ''}${likers(i.post)}` : `<footer><span>${ic(ICN.like)}${i.n}</span>${i.art != null ? X('npost', 'share|' + i.art, `${ic(ICN.share)}Share with your network ${costLine(NET.postE, NET.postH)}`, 'sm', busy()) : ''}${i.link ? L(i.link, 'Read the paper', 'wbtn sm ghost') : ''}</footer>`}</article>`;
}
function composer(p) {
  const S = G.S, o = A.postOptions(), k = p.q.post || '', cp = A.companyPage();
  const kinds = A.POST_KINDS.map(x => { const dis = (x.k === 'win' && !o.wins.length) || (x.k === 'hire' && !o.hires.length) || (x.k === 'job' && !o.reqs.length) || (x.k === 'share' && !o.arts.length) || (x.k === 'life' && !o.life); return `<button class="rk-kind ${k === x.k ? 'on' : ''}" data-os="go" data-v="${U(H, '', { post: k === x.k ? '' : x.k })}" ${dis ? 'disabled' : ''} title="${esc(x.hint)}">${esc(x.name)}</button>`; }).join('');
  let form = '';
  if (k) {
    const K = A.POST_KINDS.find(x => x.k === k), opts = k === 'win' ? o.wins.map(c => [c.id, c.title]) : k === 'hire' ? o.hires.map(e => [e.id, `${e.name}, ${A.titleOf(e)}`]) : k === 'job' ? o.reqs.map(r => [r.id, A.titleOf(r)]) : k === 'share' ? o.arts.map((a, i) => [String(i), a.head]) : [];
    form = `<div class="rk-form"><p class="ws-sub">${esc(K.hint)}</p>${opts.length ? `<label class="ws-sel"><span>${k === 'share' ? 'Article' : k === 'job' ? 'Requisition' : k === 'hire' ? 'Person' : 'Award'}</span><select class="rk-ref" aria-label="About">${opts.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select></label>` : ''}
      <textarea class="rk-ta" rows="3" maxlength="280" placeholder="${k === 'thought' ? esc(o.thought) : 'Add your own words, or leave it blank and Rolodeck writes the usual thing.'}" aria-label="Post text"></textarea>
      <div class="ws-acts">${X('npost', k, `Post ${costLine(NET.postE, NET.postH)}`, 'pri', busy())}<span class="ws-sub">Each extra post in the same week does less.</span></div></div>`;
  }
  return `<section class="ws-card rk-compose"><div class="rk-ctop">${av(S.player.name, 'lg')}<div><b>Post to your network</b><small>${cp.who ? `${esc(cp.who.name)} also posts for the company about every ${cp.every} days.` : 'You do all the posting yourself. A marketing hire would run the company page for you.'}</small></div></div><div class="rk-kinds">${kinds}</div>${form}</section>`;
}
function suggestCard(n = 5) {
  const ids = A.netSuggest(n);
  return `<section class="ws-card rk-side"><h2>People you may know</h2>${ids.length ? ids.map(id => { const p = A.netProfile(id); return p ? `<div class="rk-mini">${av(p.name)}<div>${who(id, p.name)}<small>${esc(p.headline)}</small></div>${connBtn(id)}</div>` : ''; }).join('') : '<p class="ws-sub">Nobody new right now.</p>'}<div class="ws-acts">${L(U(H, 'search'), 'Find people', 'wbtn sm ghost')}</div></section>`;
}
function feed(p) {
  const items = A.netFeed(), inc = A.netIncoming(), meets = A.netMeetings();
  const right = `${meets.length ? `<section class="ws-card rk-side"><h2>Meetings agreed</h2>${meets.map(m => `<div class="rk-mini">${av(m.p.name)}<div>${who(m.id, m.p.name)}<small>Hold it by ${day(m.until)}</small></div></div>`).join('')}</section>` : ''}
    ${inc.length ? `<section class="ws-card rk-side"><h2>Requests</h2>${inc.slice(0, 3).map(x => `<div class="rk-mini">${av(x.p.name)}<div>${who(x.id, x.p.name)}<small>${esc(x.p.headline)}</small></div>${connBtn(x.id)}</div>`).join('')}${inc.length > 3 ? L(U(H, 'network'), `All ${inc.length} requests`, 'wbtn sm ghost') : ''}</section>` : ''}${suggestCard()}`;
  return page('', 'Feed', `${composer(p)}${items.length ? items.map(feedItem).join('') : empty('Your feed is quiet', 'Connect with people and their news shows up here.', L(U(H, 'search'), 'Find people', 'wbtn pri'))}`, right);
}

// ---------- profiles ----------
function gameCard(p) {
  const S = G.S;
  if (p.kind === 'staff') return `<section class="ws-card rk-ctx"><h2>Works for you</h2><p>${esc(first(p.name))} is your ${esc(p.title)}${p.person.hiredDay ? `, hired ${dayY(p.person.hiredDay)}` : ''}.</p><div class="ws-acts">${OPEN('team', 'Open the team in Roster')}</div></section>`;
  if (p.kind === 'applicant') { const r = S.reqs.find(x => x.applicants.includes(p.person)); return `<section class="ws-card rk-ctx"><h2>${r ? 'Applied to your posting' : 'In your candidates'}</h2><p>${r ? `${esc(first(p.name))} applied for ${esc(A.titleOf(r))} on ${day(p.person.applied)}.` : `${esc(first(p.name))} told you they are open to an offer.`} The resume and the interview are in Roster.</p><div class="ws-acts">${OPEN('hire', 'Open hiring in Roster', 'pri')}</div></section>`; }
  if (p.office) { const b = A.buyer(p.office), r = A.rel(p.office); return `<section class="ws-card rk-ctx"><h2>${esc(b.short)}</h2><p>Your relationship with this office is ${Math.round(r)} of 100.</p>${bar(r)}<div class="ws-acts">${L(U('agencies.fed', 'a/' + b.agency), 'Their agency page', 'wbtn sm')}${OPEN('offices', 'Accounts in Beacon', 'sm ghost')}</div></section>`; }
  if (p.co) { const r = A.prel(p.co); return `<section class="ws-card rk-ctx"><h2>${esc(p.co)}</h2><p>A large prime. Your relationship with them is ${Math.round(r)} of 100.</p>${bar(r)}<div class="ws-acts">${OPEN('partners', 'Partners in Beacon', 'sm')}</div></section>`; }
  if (p.orgKind === 'rival') { const rv = A.rivalByName(p.org); return `<section class="ws-card rk-ctx"><h2>${esc(p.org)}</h2><p>A firm you bid against.${rv ? ` ${rv.beatYou} won against you, ${rv.lostToYou} lost to you.` : ''}</p><div class="ws-acts">${rv ? L(U('awards.fed', 'vendor/' + p.org), 'Their awards', 'wbtn sm') : ''}${OPEN('rivals', 'Competitors in Beacon', 'sm ghost')}</div></section>`; }
  return '';
}
function msgBox(p) {
  const kinds = A.msgKinds(p), lim = A.netLimits(), th = A.netThread(p.id), wait = A.netState().pend.some(x => x.p === p.id), meet = A.netMeetings().find(m => m.id === p.id);
  if (!kinds.length) return '';
  return `<section class="ws-card rk-reach"><h2>Reach out</h2>${meet ? `<div class="rk-meet"><b>${esc(first(p.name))} agreed to meet.</b><small>Hold it by ${day(meet.until)}.</small>${X('nmeet', p.id, `Hold the meeting ${p.office && A.rel(p.office) >= 15 ? '<small>the usual lunch</small>' : costLine(A.MEET.e, A.MEET.h)}`, 'pri', busy())}</div>` : ''}
    ${wait ? `<p class="rk-wait">${ic(ICN.clock)}Waiting to hear back from ${esc(first(p.name))}.</p>` : `<div class="rk-kbtns">${A.MSG_KINDS.filter(k => kinds.includes(k.k)).map(k => X('nmsg', p.id + '|' + k.k, `<span>${esc(k.name)}<small>${esc(k.hint)} About ${Math.round(A.replyOdds(p.id, k.k) * 100)}% likely.</small></span>`, 'rk-k', lim.msg <= 0 || busy(), lim.msg <= 0 ? 'Daily message limit reached' : '')).join('')}</div><p class="ws-sub">Each message costs ${NET.msgE} energy and ${Math.round(NET.msgH * 60)} minutes. ${Math.max(0, lim.msg)} left today.</p>`}
    ${th.length ? `<div class="ws-acts">${L(U(H, 'msg/' + p.id), `Open the conversation (${th.length})`, 'wbtn sm ghost')}</div>` : ''}</section>`;
}
function profile(p0) {
  const S = G.S, id = decodeURIComponent(p0.path.slice(2)), p = A.netProfile(id);
  if (!p) return page('', 'Profile not found', empty('This profile is not available', 'They may have left the network, or the link is wrong.', L(U(H, 'search'), 'Find people', 'wbtn pri')));
  const me = p.kind === 'me', m = me ? 0 : A.netMutuals(p.id), posts = A.profilePosts(p), st = A.connState(p.id), mine = me ? A.netPosts().slice(0, 3) : [];
  const edit = me && p0.q.edit ? `<section class="ws-card rk-edit"><h2>Edit your profile</h2><label><span>Headline</span><input class="rk-in rk-hl" maxlength="120" value="${esc(A.netState().head || '')}" placeholder="${esc(`Founder and CEO at ${S.player.company}`)}"></label><label><span>About</span><textarea class="rk-ta rk-about" rows="3" maxlength="400" placeholder="Leave blank and Rolodeck writes it from your company record.">${esc(A.netState().about || '')}</textarea></label><div class="ws-acts">${X('nsave', '', 'Save', 'pri')}${L(U(H, 'me'), 'Cancel', 'wbtn ghost')}</div><p class="ws-sub">Your experience and numbers update by themselves as the company grows.</p></section>` : '';
  const head = `<section class="ws-card rk-head"><i class="rk-ban" style="--h:${hue(p.name)}"></i><div class="rk-hin">${av(p.name, 'xxl')}<div class="rk-hwho"><h1>${esc(p.name)}</h1><p>${esc(p.headline)}</p><small>${ic(ICN.pin)}${esc(p.loc)} · ${p.followers.toLocaleString('en-US')} followers${m ? ` · ${m} mutual connection${m === 1 ? '' : 's'}` : ''}</small>
      <div class="rk-tags">${chip(ORG_TAG[p.orgKind] || 'Industry')}${p.clearance !== 'None' ? chip(p.clearance + ' clearance') : ''}${p.open && !me ? chip('Open to work', 'good') : ''}${me ? chip(A.careerTier().name) : chip(p.fnName)}</div></div>
      <div class="rk-hact">${me ? L(U(H, 'me', { edit: 1 }), 'Edit profile', 'wbtn') : connBtn(p.id, false)}${!me && st === 'connected' ? X('nrem', p.id, 'Remove', 'ghost sm') : ''}${!me && st === 'sent' ? X('nwd', p.id, 'Withdraw', 'ghost sm') : ''}</div></div></section>`;
  const exp = `<section class="ws-card"><h2>Experience</h2><ul class="rk-jobs">${p.jobs.map(j => `<li><i>${ic(ICN.brief)}</i><div><b>${esc(j.title)}</b><span>${esc(j.org)}</span><small>${j.from} to ${j.to == null ? 'present' : j.to}${j.to == null ? '' : ` · ${Math.max(1, j.to - j.from)} yr`}</small></div></li>`).join('')}</ul><p class="ws-sub">About ${p.years} year${p.years === 1 ? '' : 's'} in the field.</p></section>`;
  const edu = `<section class="ws-card"><h2>Education and credentials</h2><ul class="rk-jobs"><li><i>${ic(ICN.cap)}</i><div><b>${esc(p.school)}</b><span>${esc(p.degree)}</span></div></li>${p.certs.map(c => `<li><i>${ic(ICN.shield)}</i><div><b>${esc(c)}</b></div></li>`).join('')}</ul></section>`;
  const skills = `<section class="ws-card"><h2>Skills</h2><div class="rk-skills">${p.skills.map((s, i) => `<span><b>${esc(s)}</b><small>${Math.max(0, Math.round(p.endorse * [0.42, 0.28, 0.18, 0.12][i] || 0))} endorsements</small></span>`).join('')}</div><p class="rk-sig">${ic(ICN.like)}<b>${p.endorse}</b> endorsements · <b>${p.recs}</b> recommendation${p.recs === 1 ? '' : 's'}</p>${me ? '' : `<p class="ws-sub">A profile is the flattering version. Endorsements hint at how good someone is; the resume and an interview tell you.</p>`}</section>`;
  const act = me ? (mine.length ? `<section class="ws-card"><h2>Your recent posts</h2>${mine.map(x => { const sh = A.postShown(x); return `<div class="rk-act1"><small>${ago(x.d)}${x.by ? ` · posted by ${esc(x.by)}` : ''}</small><p>${esc(x.t)}</p><small>${ic(ICN.like)}${sh.n}${x.fx ? ` · ${esc(x.fx)}` : ''}</small></div>`; }).join('')}</section>` : '') : `<section class="ws-card"><h2>Activity</h2>${posts.map(t => `<div class="rk-act1"><p>${esc(t)}</p></div>`).join('')}</section>`;
  const views = me ? `<section class="ws-card rk-side"><h2>Who viewed your profile</h2>${A.netPremium() ? A.netViewers().map(v => `<div class="rk-mini">${av(v.p.name)}<div>${who(v.id, v.p.name)}<small>${esc(v.p.headline)} · ${ago(v.d)}</small></div></div>`).join('') : `<p><b>${A.netViewCount()}</b> people looked at your profile this week.</p><div class="rk-blur">${A.netViewers().slice(0, 3).map(v => `<div class="rk-mini">${av('? ?')}<div><b>${esc(v.p.title)}</b><small>${esc(ORG_TAG[v.p.orgKind] || 'Industry')}</small></div></div>`).join('')}</div><div class="ws-acts"><button class="wbtn sm" data-os="open" data-v="depot:rolopro">See the names with Premium</button></div>`}</section>` : '';
  return page(me ? 'me' : '', p.name, `${head}${edit}<section class="ws-card"><h2>About</h2><p>${esc(p.about)}</p></section>${exp}${edu}${skills}${act}`, `${me ? views : gameCard(p) + msgBox(p)}${me ? '' : suggestCard(4)}`);
}

// ---------- search ----------
const LV_OPTS = ['intern', 'junior', 'mid', 'senior', 'manager', 'director', 'vp', 'svp', 'c'];
function searchPage(p) {
  const S = G.S, q = p.q, pg = Math.max(0, +(q.pg || 0)), r = A.netSearch({ q: q.q, fn: q.fn, lv: q.lv, emp: q.emp, ag: q.ag, clr: q.clr, loc: q.loc, kind: q.kind, page: pg });
  const base = { ...q, pg: undefined }, has = Object.entries(q).some(([k, v]) => v && k !== 'pg');
  const emps = [[S.player.company, S.player.company], ...A.EMPLOYERS.filter(e => e.kind !== 'gov' && (!q.kind || e.kind === q.kind)).map(e => [e.name, e.name])];
  const filters = `<div class="ws-filters rk-filters">${search(U(H, 'search', { ...base, q: undefined }) + (Object.keys(base).some(k => k !== 'q' && base[k]) ? '&q=' : '?q='), 'Name, title or employer', q.q || '')}
    ${sel('fn', q.fn, [['', 'Any function'], ...FN_IDS.map(f => [f, FUNCTIONS[f].name]), ['gov', 'Government']], 'Function')}${sel('lv', q.lv, [['', 'Any level'], ...LV_OPTS.map(l => [l, LEVEL_TAG[l]])], 'Level')}
    ${sel('kind', q.kind, [['', 'Any kind of employer'], ['prime', 'Large primes'], ['rival', 'Competitors'], ['gov', 'Government'], ['other', 'Other industry']], 'Employer type')}${q.kind === 'gov' ? '' : sel('emp', q.emp, [['', 'Any employer'], ...emps], 'Employer')}
    ${sel('ag', q.ag, [['', 'Any agency'], ...AGENCIES.map(a => [a.id, a.name])], 'Agency')}${sel('clr', q.clr, [['', 'Any clearance'], ['None', 'No clearance'], ['Secret', 'Secret'], ['TS/SCI', 'TS/SCI']], 'Clearance')}${sel('loc', q.loc, [['', 'Anywhere'], ...A.NET_LOCS.map(l => [l, l])], 'Location')}</div>`;
  const pager = r.pages > 1 ? `<div class="rk-pager">${pg > 0 ? L(U(H, 'search', { ...base, pg: pg - 1 || undefined }), 'Previous', 'wbtn sm') : '<span></span>'}<small>Page ${pg + 1} of ${r.pages.toLocaleString('en-US')}</small>${pg < r.pages - 1 ? L(U(H, 'search', { ...base, pg: pg + 1 }), 'Next', 'wbtn sm') : '<span></span>'}</div>` : '';
  return page('search', 'Find people', `<div class="ws-hero"><div><h1>Find people</h1><p class="ws-sub">${r.total.toLocaleString('en-US')} ${has ? 'match' + (r.total === 1 ? 'es' : '') : 'people on Rolodeck'}. Filter by what they do, where they work and what they are cleared for.</p></div></div>${filters}
    ${r.ids.length ? `<section class="ws-card rk-list">${r.ids.map(id => personRow(id)).join('')}</section>${pager}` : empty('Nobody matches', 'Loosen a filter. Agency only matches government employees, so clear the employer filters with it.', L(U(H, 'search'), 'Clear filters', 'wbtn'))}`);
}

// ---------- my network ----------
function networkPage(p) {
  const inc = A.netIncoming(), sent = A.netSent(), con = A.netConnections(), pg = Math.max(0, +(p.q.pg || 0)), per = 20, pages = Math.max(1, Math.ceil(con.length / per));
  const by = { you: 0, prime: 0, rival: 0, gov: 0, other: 0 }; for (const c of con) by[c.p.orgKind] = (by[c.p.orgKind] || 0) + 1;
  return page('network', 'My network', `<div class="ws-hero"><div><h1>My network</h1><p class="ws-sub">${con.length} connection${con.length === 1 ? '' : 's'}. People who know you accept more easily: staff, applicants and anyone at an office or prime you have worked with.</p></div></div>
    <div class="ws-stats">${stat('Your staff', String(by.you))}${stat('Government', String(by.gov))}${stat('Large primes', String(by.prime))}${stat('Competitors', String(by.rival))}${stat('Other industry', String(by.other))}</div>
    ${inc.length ? `<section class="ws-card rk-list"><h2>Requests waiting for you (${inc.length})</h2>${inc.map(x => personRow(x.id, `asked ${ago(x.d).toLowerCase()}`)).join('')}</section>` : ''}
    ${sent.length ? `<section class="ws-card rk-list"><h2>Requests you sent (${sent.length})</h2>${sent.map(x => personRow(x.id)).join('')}<p class="ws-sub">Most people answer within four days. No answer means no.</p></section>` : ''}
    ${con.length ? `<section class="ws-card rk-list"><h2>Connections</h2>${con.slice(pg * per, pg * per + per).map(c => { const m = c.p; return `<div class="rk-row">${av(m.name, 'lg')}<div class="rk-who">${who(c.id, m.name)}<small>${esc(m.headline)}</small><small class="rk-meta">Connected ${ago(c.since).toLowerCase()}</small></div><div class="rk-act">${L(P(c.id), 'Message', 'wbtn sm')}</div></div>`; }).join('')}</section>${pages > 1 ? `<div class="rk-pager">${pg > 0 ? L(U(H, 'network', { pg: pg - 1 || undefined }), 'Previous', 'wbtn sm') : '<span></span>'}<small>Page ${pg + 1} of ${pages}</small>${pg < pages - 1 ? L(U(H, 'network', { pg: pg + 1 }), 'Next', 'wbtn sm') : '<span></span>'}</div>` : ''}` : empty('No connections yet', 'Start with people you already know: your staff, partner executives you have met and contacts at offices you have researched.', L(U(H, 'search'), 'Find people', 'wbtn pri'))}`, suggestCard(8));
}

// ---------- messages ----------
function msgPage(p) {
  const ths = A.netThreads(), cur = p.path.startsWith('msg/') ? decodeURIComponent(p.path.slice(4)) : (ths[0]?.id || ''), cp = cur ? A.netProfile(cur) : null, th = cur ? A.netThread(cur) : [];
  const list = ths.length ? ths.map(t => `<button class="rk-th ${t.id === cur ? 'on' : ''} ${!t.last.me ? 'new' : ''}" data-os="go" data-v="${U(H, 'msg/' + t.id)}">${av(t.p.name)}<span><b>${esc(t.p.name)}</b><small>${t.last.me ? 'You: ' : ''}${esc(t.last.t.slice(0, 54))}</small></span><time>${ago(t.last.d)}</time></button>`).join('') : '<p class="ws-sub" style="padding:14px">No conversations yet. Open a profile and reach out.</p>';
  const conv = cp ? `<header class="rk-ch">${av(cp.name, 'lg')}<div>${who(cur, cp.name)}<small>${esc(cp.headline)}</small></div></header><div class="rk-conv">${th.map(m => `<div class="rk-b ${m.me ? 'me' : ''}"><p>${esc(m.t)}</p><time>${ago(m.d)}</time></div>`).join('')}${A.netState().pend.some(x => x.p === cur) ? `<p class="rk-wait">${ic(ICN.clock)}No answer yet. People take one to five days.</p>` : ''}</div><footer class="rk-cf">${L(P(cur), 'Write again from their profile', 'wbtn sm')}${A.netMeetings().some(m => m.id === cur) ? X('nmeet', cur, 'Hold the meeting', 'sm pri', busy()) : ''}${cp.kind === 'applicant' ? OPEN('hire', 'Open hiring in Roster', 'sm pri') : ''}</footer>` : empty('Pick a conversation', 'Or open a profile to start one.', L(U(H, 'search'), 'Find people', 'wbtn'));
  return page('msg', 'Messages', `<section class="ws-card rk-msgs"><div class="rk-ths">${list}</div><div class="rk-cv">${conv}</div></section>`);
}

// ---------- notifications and company page ----------
function notifPage() {
  const ns = A.netNotes(); A.netMarkRead();
  return page('notif', 'Notifications', `<div class="ws-hero"><div><h1>Notifications</h1></div></div>${ns.length ? `<section class="ws-card rk-list">${ns.map(n => `<div class="rk-row">${ic(ICN.bell)}<div class="rk-who"><span>${esc(n.t)}</span><small class="rk-meta">${ago(n.d)}</small></div><div class="rk-act">${n.u ? L(U(H, n.u), 'Open', 'wbtn sm') : ''}</div></div>`).join('')}</section>` : empty('Nothing yet', 'Accepted requests, replies and reactions to your posts land here.', L(U(H, ''), 'Back to the feed', 'wbtn'))}`);
}
function companyPg() {
  const S = G.S, cp = A.companyPage(), reqs = S.reqs.length;
  return page('company', S.player.company, `<section class="ws-card rk-head"><i class="rk-ban co"></i><div class="rk-hin">${av(S.player.company, 'xxl sq')}<div class="rk-hwho"><h1>${esc(S.player.company)}</h1><p>${esc(A.careerTier().name)} · ${S.employees.length + 1} ${S.employees.length ? 'people' : 'person'} · Washington, DC</p><small>${cp.followers.toLocaleString('en-US')} followers</small></div></div></section>
    <div class="ws-stats">${stat('Followers', cp.followers.toLocaleString('en-US'), 'grows with reputation, staff and posts')}${stat('Company posts', String(cp.posts.length), 'by your marketing staff')}${stat('Open jobs', String(reqs), reqs ? 'job posts bring applicants' : 'nothing to advertise')}</div>
    <section class="ws-card"><h2>Who runs this page</h2>${cp.who ? `<div class="rk-mini">${av(cp.who.name, 'lg')}<div>${who('p:' + cp.who.id, cp.who.name)}<small>${esc(A.titleOf(cp.who))}</small></div></div><p>${esc(first(cp.who.name))} posts for the company about every ${cp.every} days: awards first, then open jobs, then new hires. Each post lands at ${Math.round(cp.power * 100)}% of the effect of one you write yourself${cp.power >= 1 ? ', and costs you nothing' : '. A more senior marketer, or a second one, does better'}.</p>` : `<p><b>Nobody.</b> With no marketing staff the page only moves when you post yourself, at ${NET.postE} energy and ${Math.round(NET.postH * 60)} minutes each. A marketing specialist posts awards, jobs and new hires for you every few days.</p><div class="ws-acts">${L('hireharbor.web/post', 'Post a job', 'wbtn')}${OPEN('hire', 'Open hiring in Roster', 'ghost')}</div>`}</section>
    <section class="ws-card"><h2>Company posts</h2>${cp.posts.length ? cp.posts.slice(0, 6).map(x => { const sh = A.postShown(x); return `<div class="rk-act1"><small>${ago(x.d)} · ${esc(x.by)}</small><p>${esc(x.t)}</p><small>${ic(ICN.like)}${sh.n}${x.fx ? ` · ${esc(x.fx)}` : ''}</small></div>`; }).join('') : '<p class="ws-sub">None yet.</p>'}</section>`);
}

export function rolodeck(p) {
  if (p.path.startsWith('p/')) return profile(p);
  if (p.path === 'me') return profile({ ...p, path: 'p/me' });
  if (p.path === 'search') return searchPage(p);
  if (p.path === 'network') return networkPage(p);
  if (p.path === 'msg' || p.path.startsWith('msg/')) return msgPage(p);
  if (p.path === 'notif') return notifPage();
  if (p.path === 'company') return companyPg();
  return feed(p);
}
/** Site commands (data-os="wx"). go(w, url) navigates the tab. */
export function netCmd(w, cmd: string, arg: string, el: HTMLElement, go) {
  const box = el.closest('.ws-card') || el.closest('.wb-page');
  switch (cmd) {
    case 'nconn': return run(A.netConnect(arg));
    case 'nacc': return run(A.netAnswer(arg, true));
    case 'nign': return run(A.netAnswer(arg, false));
    case 'nwd': return run(A.netWithdraw(arg));
    case 'nrem': return run(A.netRemove(arg));
    case 'nmeet': return run(A.netHoldMeeting(arg));
    case 'nmsg': { const i = arg.lastIndexOf('|'), r = A.netMessage(arg.slice(0, i), arg.slice(i + 1)); if (!r) A.toast('Message sent. Replies show up under Messages.'); return run(r); }
    case 'npost': { const [k, ref0] = arg.split('|'), ref = ref0 != null ? ref0 : (box?.querySelector('.rk-ref') as HTMLSelectElement)?.value, text = (box?.querySelector('.rk-ta') as HTMLTextAreaElement)?.value || ''; const r = A.netPost(k, ref, ref0 != null ? '' : text); if (!r) go(w, U(H, '')); return run(r); }
    case 'nsave': { A.netSetProfile((box?.querySelector(".rk-hl") as HTMLInputElement)?.value || '', (box?.querySelector('.rk-about') as HTMLTextAreaElement)?.value || ''); go(w, U(H, 'me')); return run(''); }
  }
  return false;
}
