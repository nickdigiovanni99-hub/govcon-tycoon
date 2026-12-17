// @ts-nocheck
// Staffing: the staffing matrix (every employee against a contract's or opportunity's seats, with match scores,
// gaps, filters and one-click assign), personnel clearances, and the facility clearance and security program.
// Rules live in src/sim/staffmatrix.ts, clearance.ts and fcl.ts; this file draws them.
import * as A from '../api';
import { UI } from './hooks';
import { registerApp } from './os';
import { esc, ic, day, dayY, usd, short, av, run, injectCss } from './os-kit-web';
import { profileHTML, pfCss } from './os-people-profile';
const { G } = A as any;

const GLYPH = 'M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM15.5 13a2.5 2.5 0 110 5 2.5 2.5 0 010-5zM13 21c0-1.7 1.1-3 2.5-3s2.5 1.3 2.5 3';
const IC = { grid: 'M4 4h16v16H4zM4 10h16M10 4v16', badge: 'M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6zM9 12l2 2 4-4', bld: 'M4 21V7l8-4 8 4v14M9 21v-6h6v6M8 10h.01M12 10h.01M16 10h.01', ppl: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0M16 4.6a3.5 3.5 0 010 6.8M18 14.2A6 6 0 0121.5 20', back: 'M15 6l-6 6 6 6', search: 'M11 4a7 7 0 110 14 7 7 0 010-14zM20 20l-4-4' };
const TABS = [['matrix', 'Staffing matrix', IC.grid], ['people', 'Clearances', IC.ppl], ['fcl', 'Facility security', IC.bld]];
const CSS = `
.smx{max-width:1200px;margin:0 auto}
.smx .ohero{margin-bottom:12px}
.smx-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.smx-seats{display:flex;flex-direction:column;border:1px solid var(--os-bd);border-radius:12px;background:var(--card);overflow:hidden;margin-bottom:14px}
.smx-row{display:grid;grid-template-columns:34px minmax(0,1.3fr) 92px minmax(0,1.4fr) minmax(0,1.6fr) 120px;gap:10px;align-items:center;padding:8px 12px;border-top:1px solid var(--os-bd);font-size:12.5px;cursor:pointer}
.smx-row:first-child{border-top:0}.smx-row:hover{background:var(--os-hov)}
.smx-row.head{font-size:11.5px;font-weight:700;color:var(--os-mut);background:var(--os-wb);cursor:default}.smx-row.head:hover{background:var(--os-wb)}
.smx-row.on{background:color-mix(in srgb,var(--os-acc) 9%,transparent);box-shadow:inset 3px 0 0 var(--os-acc)}
.smx-row b{font-weight:650}.smx-row small{display:block;color:var(--os-mut);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.smx-row .n{color:var(--os-mut);font-weight:700}
.smx-who{display:flex;align-items:center;gap:8px;min-width:0}.smx-who .oav{width:26px;height:26px;font-size:10px;flex:none}.smx-who span{min-width:0}
.smx-who b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.smx-sc{display:flex;flex-direction:column;gap:3px}.smx-sc b{font-size:13px}
.smx-bar{height:6px;border-radius:3px;background:light-dark(#e3e8ef,#26344c);overflow:hidden}.smx-bar i{display:block;height:100%;border-radius:3px;background:var(--green)}
.smx-bar.mid i{background:var(--amber)}.smx-bar.bad i{background:var(--red)}
.smx-gap{color:var(--os-mut);font-size:11.5px;line-height:1.35}.smx-gap em{font-style:normal;color:var(--red)}
.smx-flt{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px}
.smx-flt select{border:1px solid var(--os-bd);background:var(--card);color:var(--ink);border-radius:8px;padding:5px 8px;font-size:12.5px;max-width:190px}
.smx-flt .osrch{min-width:180px;max-width:240px;height:30px}
.smx-c{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1.1fr) 110px minmax(0,1.8fr) 132px;gap:10px;align-items:center;padding:8px 12px;border-top:1px solid var(--os-bd);font-size:12.5px}
.smx-c.head{font-size:11.5px;font-weight:700;color:var(--os-mut);background:var(--os-wb);border-top:0}
.smx-c small{display:block;color:var(--os-mut);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.smx-c .act{display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap}
.smx-c button.lk{border:0;background:none;padding:0;color:var(--ink);font:inherit;font-weight:650;cursor:pointer;text-align:left;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
.smx-c button.lk:hover{color:var(--os-acc);text-decoration:underline}
.smx-list{border:1px solid var(--os-bd);border-radius:12px;background:var(--card);overflow:hidden}
.smx-more{padding:9px 12px;border-top:1px solid var(--os-bd);font-size:12.5px;color:var(--os-mut)}
.smx-plan{display:flex;gap:12px;align-items:center;padding:12px 14px;border:1px solid var(--os-bd);border-radius:12px;background:var(--card);margin-bottom:14px;font-size:13px}
.smx-plan b.big{font:700 26px/1 var(--serif)}
.smx-side-h{margin-top:10px}
.oside-i small.smx-s{margin-left:auto;font-size:11px;color:var(--os-mut);font-weight:600}
.oside-i small.smx-s.bad{color:var(--red)}
.smx-fcl{display:flex;gap:16px;align-items:center}
.smx-ring{--v:0;--c:var(--teal);width:104px;height:104px;border-radius:50%;flex:none;display:grid;place-items:center;background:conic-gradient(var(--c) calc(var(--v)*1%),light-dark(#e3e8ef,#26344c) 0)}
.smx-ring>div{width:80px;height:80px;border-radius:50%;background:var(--card);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.smx-ring b{font:700 22px/1 var(--serif)}.smx-ring small{font-size:11px;color:var(--os-mut);margin-top:3px}
.smx-ring.good{--c:var(--green)}.smx-ring.bad{--c:var(--red)}
.smx-hold{margin:8px 0 0;padding-left:18px;font-size:13px}.smx-hold li{margin:2px 0}
.smx-opp{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--os-bd);font-size:13px}.smx-opp:last-child{border:0}.smx-opp>span{flex:1;min-width:0}.smx-opp small{display:block;color:var(--os-mut);font-size:12px}
.smx-kmp{display:flex;flex-direction:column;gap:4px;font-size:13px}.smx-kmp div{display:flex;justify-content:space-between;gap:10px;padding:4px 0;border-bottom:1px solid var(--os-bd)}.smx-kmp div:last-child{border:0}
.smx .obtn[disabled]{opacity:.5}
`;
const S = () => G.S;
const clrTag = (l: string, cls = '') => l === 'none' ? '<i class="otag">Unclassified</i>' : `<i class="otag ${cls}">${esc(A.CLR_NAME[l])}</i>`;
const scoreCls = (v: number) => v >= 75 ? '' : v >= 50 ? 'mid' : 'bad';
const B = (cmd: string, v: string, label: string, cls = '', dis = '') => `<button class="obtn ${cls}" data-os="${cmd}" data-v="${esc(v)}" ${dis ? `disabled data-tip="${esc(dis)}"` : ''}>${label}</button>`;
function targets() {
  const s = S(), cs = s.contracts.filter(c => !c.terminated), os = [...s.props.filter(p => !p.submitted && p.opp.tier !== 'vehicle').map(p => p.opp), ...s.opps.filter(o => o.tier !== 'vehicle' && (o.tracked || o.stage === 'rfp') && !s.props.some(p => p.opp.id === o.id))];
  return { cs, os };
}
function findTarget(t: string) {
  if (!t) return null; const s = S(), [k, id] = [t[0], t.slice(2)];
  if (k === 'c') { const c = s.contracts.find(x => x.id === id && !x.terminated); return c ? { kind: 'c', x: c } : null; }
  const o = s.opps.find(x => x.id === id) || s.props.find(p => p.opp.id === id)?.opp; return o ? { kind: 'o', x: o } : null;
}

// ---------- matrix ----------
function seatRows(T, w) {
  const isC = T.kind === 'c', rows = isC ? A.seatMatch(T.x) : A.fillPlan(T.x), sel = +(w.sub.s || 0);
  return `<div class="smx-seats"><div class="smx-row head"><span>#</span><span>Labor category</span><span>Clearance</span><span>${isC ? 'In the seat' : 'Could fill it today'}</span><span>Gaps</span><span>${isC ? 'Fit' : ''}</span></div>
    ${rows.map(m => { const s = m.seat, f = m.fit, e = m.e;
      const who = e ? `<span class="smx-who">${av(e.name)}<span><b>${esc(e.name)}</b><small>${esc(A.titleOf(e))}${m.held === false ? ' · on the bench' : ''}</small></span></span>` : `<span style="color:var(--${isC ? 'red' : 'os-mut'})">${isC ? 'Empty seat' : 'Nobody free: recruit'}</span>`;
      const gaps = f && f.gaps.length ? `<span class="smx-gap">${f.gaps.slice(0, 2).map(g => esc(g)).join('<br>')}</span>` : e ? '<span class="smx-gap">Meets every requirement</span>' : `<span class="smx-gap">${esc(A.FUNCTIONS[s.fn].name)}, ${s.lcat.years}+ years</span>`;
      const right = isC ? (f ? `<span class="smx-sc"><b>${f.score}</b><span class="smx-bar ${scoreCls(f.score)}"><i style="width:${f.score}%"></i></span></span>` : B('smreq', `c|${T.x.id}|${s.i}`, 'Recruit', 'sm')) : (e ? '<i class="otag good">Fill now</i>' : B('smreq', `o|${T.x.id}|${s.i}`, 'Open a req', 'sm'));
      return `<div class="smx-row ${sel === s.i ? 'on' : ''}" data-os="smseat" data-v="${s.i}"><span class="n">${s.i + 1}</span><span><b>${esc(s.lcat.name)}</b><small>${s.share < 1 ? `${Math.round(s.share * 100)}% time · ` : ''}${esc(A.ENV_NAME[s.env])}${s.env !== 'remote' ? ', ' + esc(A.metroName(s.city)) : ''}</small></span><span>${clrTag(s.clr)}</span>${who}${gaps}<span>${right}</span></div>`; }).join('')}</div>`;
}
function filterBar(w) {
  const f = w.sub.f || {}, s = S();
  const sel = (k, cur, opts, label) => `<select data-os-change="smf" data-k="${k}" aria-label="${esc(label)}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === (cur || '') ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const certs = [...new Set(s.employees.flatMap(e => A.qualsOf(e).certs))].sort();
  const locs = [...new Set(s.employees.map(e => A.qualsOf(e).metro))].sort();
  return `<div class="smx-flt">${sel('lcat', f.lcat, [['', 'Any labor category'], ...A.LCATS.map(l => [l.id, l.name])], 'Labor category')}${sel('clr', f.clr, [['', 'Any clearance'], ['pt', 'Public Trust or higher'], ['s', 'Secret or higher'], ['ts', 'Top Secret or higher'], ['sci', 'TS/SCI']], 'Clearance')}
    ${sel('cert', f.cert, [['', 'Any certification'], ...certs.map(c => [c, c])], 'Certification')}${sel('loc', f.loc, [['', 'Anywhere'], ...locs.map(l => [l, A.metroName(l)])], 'Location')}${sel('avail', f.avail, [['', 'Everyone'], ['free', 'Free now'], ['bench', 'On the bench'], ['contract', 'On contracts']], 'Availability')}
    <label class="osrch">${ic(IC.search)}<input data-os-input="mq" value="${esc(w.sub.mq || '')}" placeholder="Name or title" aria-label="Search people" autocomplete="off"></label></div>`;
}
function candList(T, w) {
  const seats = A.seatsOf(T.x), s = seats[+(w.sub.s || 0)] || seats[0]; if (!s) return '';
  const isC = T.kind === 'c', f = { ...(w.sub.f || {}), q: w.sub.mq || '' }, all = A.matrixFor(s, isC ? T.x.id : undefined, f), lim = w.sub.more ? 120 : 30;
  const r = A.contractReq ? (isC ? A.contractReq(T.x) : A.oppReq(T.x)) : null;
  const rows = all.slice(0, lim).map(({ e, fit }) => {
    const here = isC && (e.assign === 'c:' + T.x.id); const sec = A.secOf(e);
    const canSponsor = isC && !fit.clrOk && !sec.p && e.assign === 'bench' && r && r.clr !== 'none';
    const act = here ? '<i class="otag good">On it</i>' : isC ? (fit.ok ? B('smassign', `${e.id}|${T.x.id}|${s.i}`, 'Assign', 'sm pri') : canSponsor ? B('smspon', `${e.id}|${T.x.id}`, 'Sponsor', 'sm', '') : `<button class="obtn sm" disabled data-tip="${esc(fit.why || 'Not a fit')}">Assign</button>`) : '';
    return `<div class="smx-c"><span class="smx-who">${av(e.name)}<span><button class="lk" data-os="smperson" data-v="${e.id}">${esc(e.name)}</button><small>${esc(A.titleOf(e))} · ${A.qualsOf(e).years} yrs · ${esc(A.metroName(A.qualsOf(e).metro))}</small></span></span>
      <span><b style="font-weight:600">${esc(A.clrLabel(e))}</b><small>${e.assign === 'bench' ? 'On the bench' : e.assign.startsWith('c:') ? esc(S().contracts.find(c => 'c:' + c.id === e.assign)?.title || 'A contract') : esc((A.WORKSTREAMS[e.assign]?.name || e.assign) + ' team')}</small></span>
      <span class="smx-sc"><b>${fit.score}</b><span class="smx-bar ${scoreCls(fit.score)}"><i style="width:${fit.score}%"></i></span></span>
      <span class="smx-gap">${fit.gaps.length ? fit.gaps.slice(0, 3).map(g => esc(g)).join(' · ') : 'Meets every requirement'}</span><span class="act">${act}</span></div>`; }).join('');
  return `<h2 style="font:700 16px var(--serif);margin:4px 0 8px">People for seat ${s.i + 1}: ${esc(s.lcat.name)}</h2><p style="margin:0 0 10px;font-size:12.5px;color:var(--os-mut)">${esc(s.lcat.what)} Needs ${s.lcat.years}+ years, ${esc(A.EDU_NAME[s.lcat.edu].toLowerCase())}${s.lcat.certs.length ? ', and ' + esc(s.lcat.certs.join(' or ')) : ''}${s.clr !== 'none' ? `, ${esc(A.CLR_NAME[s.clr])}` : ''}. Scores weigh skill match, the labor category, clearance, location and whether they are free.</p>
    ${filterBar(w)}<div class="smx-list"><div class="smx-c head"><span>Person</span><span>Clearance and assignment</span><span>Match</span><span>Gaps</span><span></span></div>${rows || '<div class="smx-more">Nobody matches these filters.</div>'}${all.length > lim ? `<div class="smx-more">Showing ${lim} of ${all.length}. ${w.sub.more ? '' : B('smmore', '1', 'Show more', 'sm')}</div>` : ''}</div>`;
}
function matrixView(w) {
  const T = findTarget(w.sub.t) || (() => { const { cs, os } = targets(); const x = cs[0] ? { kind: 'c', x: cs[0] } : os[0] ? { kind: 'o', x: os[0] } : null; if (x) w.sub.t = x.kind + ':' + x.x.id; return x; })();
  if (!T) return `<div class="ohero"><div><h1>Staffing matrix</h1><p>Every employee against a contract's or opportunity's seats. Win a contract or track an opportunity and its seats show up here.</p></div></div>`;
  const x = T.x, isC = T.kind === 'c', r = isC ? A.contractReq(x) : A.oppReq(x), seats = A.seatsOf(x);
  const b = A.buyer(x.office || x.agency), cov = isC ? A.coverage(x) : null;
  let kp = '';
  if (isC) { const m = A.seatMatch(x), filled = m.filter(k => k.e && k.fit.clrOk).length, qual = m.filter(k => k.e && k.fit.qual && k.fit.clrOk).length; kp = `<div class="okpis" style="margin-bottom:14px"><div class="okpi"><span>Seats</span><b>${seats.length}</b><small>${cov.req} FTE</small></div><div class="okpi"><span>Filled</span><b>${filled}</b><small>${Math.round(cov.cov * 100)}% staffed</small></div><div class="okpi"><span>Fully qualified</span><b>${qual}</b><small>meet the labor category</small></div><div class="okpi"><span>${r.clr === 'none' ? 'Working the seat' : 'Cleared to work'}</span><b>${m.filter(k => k.e && k.fit.clrOk).length}</b><small>${m.filter(k => k.e && !k.fit.clrOk).length ? m.filter(k => k.e && !k.fit.clrOk).length + ' waiting on clearances' : 'none waiting'}</small></div></div>`; }
  else { const pl = A.fillPlan(x), now = pl.filter(p => p.now).length; kp = `<div class="smx-plan"><b class="big">${now} of ${pl.length}</b><span>seats you could fill today from the bench. ${pl.length - now ? `${pl.length - now} would need ${pl.length - now === 1 ? 'a hire' : 'hires'}${r.clr !== 'none' && r.clr !== 'pt' ? `, and ${A.CLR_NAME[r.clr]} hires are scarce: post early` : ''}.` : 'You could start on day one.'}${r.fcl ? ` <b>Needs your own ${A.CLR_NAME[r.clr === 'sci' ? 'ts' : r.clr]} facility clearance${A.fclBlock(x) ? ': ' + esc(A.fclBlock(x)) : '.'}</b>` : ''}</span></div>`; }
  return `<div class="ohero"><div><h1>${esc(x.title)}</h1><p>${esc(b?.name || '')}${x.prime ? ` via ${esc(x.prime)}` : ''} · ${isC ? `month ${x.monthsDone + 1} of ${x.months}` : x.stage === 'rfp' ? `proposals due ${day(x.due)}` : `RFP expected ${day(x.rfpDay)}`}</p>
    <div class="smx-tags">${clrTag(r.clr, r.clr === 'none' ? '' : 'mid')}<i class="otag">${esc(A.ENV_NAME[r.env])}</i>${r.env !== 'remote' ? `<i class="otag">${esc(A.metroName(A.workCity(x.office || x.agency)))}</i>` : ''}${r.fcl ? '<i class="otag bad">Facility clearance</i>' : ''}</div></div></div>
    <p style="margin:-4px 0 12px;font-size:12.5px;color:var(--os-mut)">${esc(A.ENV_TEXT[r.env])}${r.clr !== 'none' ? ` Someone without ${esc(A.CLR_NAME[r.clr])} can't fill a seat here. The contract sponsors them, and until an interim comes through they only do unclassified tasks and count for part of a seat.` : ''}</p>
    ${kp}${seatRows(T, w)}${candList(T, w)}`;
}

// ---------- clearances ----------
function peopleView(w) {
  if (w.sub.eid) { const e = S().employees.find(x => x.id === w.sub.eid); if (e) return `<p style="margin:0 0 6px">${B('smback', '', `${ic(IC.back)}Back`, 'sm')}</p>${profileHTML(e.id, true)}`; }
  const s = S(), E = s.employees, by = st => E.filter(e => A.clrStatus(e) === st);
  const lv = l => E.filter(e => A.effLevel(e) === l).length, soon = E.filter(e => { const x = A.secOf(e); return x.hs === 'eligible' && x.out != null && s.day - x.out > A.LAPSE_DAYS - 180; });
  const f = w.sub.cf || 'cleared', q = (w.sub.cq || '').toLowerCase();
  const pool = E.filter(e => { const st = A.clrStatus(e); return (f === 'all' || (f === 'cleared' ? st !== 'none' : f === 'process' ? st === 'in process' || st === 'interim' : f === 'risk' ? soon.includes(e) || st === 'lapsed' : st === 'none')) && (!q || e.name.toLowerCase().includes(q) || A.titleOf(e).toLowerCase().includes(q)); });
  const seg = [['cleared', 'Cleared or in process'], ['process', 'In process'], ['risk', 'Lapsing or lapsed'], ['none', 'No clearance'], ['all', 'Everyone']];
  const lim = w.sub.more ? 200 : 40;
  return `<div class="ohero"><div><h1>Clearances</h1><p>Who holds what, who is in process and whose clearance is slipping. A clearance stays active while the person is on cleared work (or your facility clearance keeps them in access) and lapses after 24 months out.</p></div></div>
    <div class="okpis" style="margin-bottom:14px"><div class="okpi"><span>TS/SCI</span><b>${lv('sci')}</b><small>${lv('ts')} more at Top Secret</small></div><div class="okpi"><span>Secret</span><b>${lv('s')}</b><small>${lv('pt')} Public Trust</small></div><div class="okpi"><span>In process</span><b>${by('in process').length + by('interim').length}</b><small>${by('interim').length} working on interims</small></div><div class="okpi"><span>Lapsing within 6 months</span><b>${soon.length}</b><small>${by('lapsed').length} already lapsed</small></div></div>
    <div class="smx-flt"><span class="oseg">${seg.map(([k, l]) => `<button class="${f === k ? 'on' : ''}" data-os="smcf" data-v="${k}">${l}</button>`).join('')}</span><label class="osrch">${ic(IC.search)}<input data-os-input="cq" value="${esc(w.sub.cq || '')}" placeholder="Name or title" aria-label="Search people" autocomplete="off"></label></div>
    <div class="smx-list"><div class="smx-c head"><span>Person</span><span>Clearance</span><span>Next date</span><span>Sponsor and notes</span><span></span></div>
    ${pool.slice(0, lim).map(e => { const x = A.secOf(e), p = x.p, nd = p ? (p.int ? p.fday : p.iday) : x.hs === 'eligible' ? (x.out ?? s.day) + A.LAPSE_DAYS : x.hs === 'active' ? x.pr : null;
      const ndl = p ? (p.int ? 'Final' : 'Interim') : x.hs === 'eligible' ? 'Lapses' : x.hs === 'active' ? 'Reinvestigation' : '';
      const spon = p ? (p.by === 'fcl' ? 'Your facility clearance' : (s.contracts.find(c => 'c:' + c.id === p.by)?.title || 'A contract')) : x.hs === 'eligible' ? 'Out of access: not on cleared work' : x.hs === 'active' ? (e.assign.startsWith('c:') ? 'In access on ' + (s.contracts.find(c => 'c:' + c.id === e.assign)?.title || 'a contract') : 'Kept in access by your facility clearance') : x.hs === 'lapsed' ? 'Needs a new investigation' : '';
      const canF = A.fclGranted() && !p && A.clrRank(A.effLevel(e)) < A.clrRank(A.fclLevel());
      return `<div class="smx-c"><span class="smx-who">${av(e.name)}<span><button class="lk" data-os="smperson" data-v="${e.id}">${esc(e.name)}</button><small>${esc(A.titleOf(e))}</small></span></span><span><b style="font-weight:600">${esc(A.clrLabel(e))}</b></span><span>${nd ? `<b style="font-weight:600">${ndl}</b><small>${dayY(nd)}</small>` : ''}</span><span class="smx-gap">${esc(spon)}</span><span class="act">${canF ? B('smfspon', e.id, 'Sponsor', 'sm') : ''}</span></div>`; }).join('') || '<div class="smx-more">Nobody here.</div>'}
    ${pool.length > lim ? `<div class="smx-more">Showing ${lim} of ${pool.length}. ${B('smmore', '1', 'Show more', 'sm')}</div>` : ''}</div>`;
}

// ---------- facility security ----------
function fclView(w) {
  const s = S(), f = A.fcl(), holds = A.fclHolds(), fso = s.employees.filter(e => e.fn === 'fso');
  const pct = f.st === 'process' ? Math.round(100 * (f.prog || 0) / (f.need || 1)) : f.st === 'granted' ? 100 : 0;
  const head = `<section class="ocard"><div class="smx-fcl"><div class="smx-ring ${f.st === 'granted' ? 'good' : f.st === 'invalid' ? 'bad' : ''}" style="--v:${pct}"><div><b>${f.st === 'process' ? pct + '%' : f.st === 'granted' ? esc(A.CLR_SHORT[f.lvl]) : f.st === 'invalid' ? '!' : '—'}</b><small>${esc(A.FCL_NAME[f.st])}</small></div></div>
    <div style="flex:1;min-width:0"><h2 style="margin:0 0 4px">${f.st === 'granted' ? `${esc(A.CLR_NAME[f.lvl])} facility clearance` : f.st === 'process' ? `${esc(A.CLR_NAME[f.lvl])} facility clearance in process` : f.st === 'invalid' ? 'Facility clearance invalidated' : 'No facility clearance'}</h2>
    <p style="margin:0;font-size:13px">${f.st === 'granted' ? `Granted ${dayY(f.granted)}. You can bid classified work that needs one, sponsor clearances yourself and keep cleared people in access between contracts.${f.last ? ` Last DCSA review: ${esc(f.last.r)} (${day(f.last.d)}).` : ''} Next review around ${dayY(f.review)}.` : f.st === 'process' ? `Sponsored by ${esc(f.sponsor)} on ${esc(f.opp)}, ${dayY(f.start)}. About ${Math.max(0, Math.ceil(((f.need || 0) - (f.prog || 0)) / 30))} months of processing left${holds.length ? ', but the clock is stopped' : ''}.` : f.st === 'invalid' ? `DCSA invalidated it after security violations. It can come back ${dayY(f.inv)} if you have a facility security officer and an insider-threat program.` : 'Some classified contracts need the company itself to hold a clearance before you can bid. You can\'t apply: a customer or prime sponsors you from a classified opportunity you are pursuing. Then it takes six to ten months.'}</p>
    ${holds.length ? `<ul class="smx-hold">${holds.map(h => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}${f.foci === 'mitigate' && f.st === 'process' ? `<p style="margin:10px 0 0">${B('smfoci', '', `Sign the FOCI mitigation agreement (${usd(A.FOCI_COST)})`, 'pri', s.cash < A.FOCI_COST ? 'Not enough cash' : '')}</p>` : ''}</div></div></section>`;
  const cls = s.opps.filter(o => o.tier !== 'vehicle' && A.clrRank(A.oppReq(o).clr) >= A.clrRank('s')).concat(s.props.filter(p => !p.submitted && A.clrRank(A.oppReq(p.opp).clr) >= A.clrRank('s')).map(p => p.opp));
  const spon = `<section class="ocard"><h2>Ask for sponsorship</h2><p style="margin:0 0 8px;font-size:13px;color:var(--os-mut)">Classified opportunities in your pipeline. A warm relationship with the buying office (or the prime) and capture work make a yes more likely. Asking costs 10 energy.</p>
    ${cls.length ? cls.slice(0, 8).map(o => { const why = A.sponsorBlock(o), r = A.oppReq(o); return `<div class="smx-opp"><span><b>${esc(o.title)}</b><small>${esc(A.buyer(o.office)?.short || '')}${o.prime ? ` via ${esc(o.prime)}` : ''} · ${esc(A.CLR_NAME[r.clr])}${r.fcl ? ' · needs a facility clearance to bid' : ''} · about ${Math.round(A.sponsorOdds(o) * 100)}% likely to sponsor</small></span>${B('smfreq', o.id, 'Ask', 'sm pri', why)}</div>`; }).join('') : '<p style="margin:0;font-size:13px">No classified opportunities in your pipeline. Defense buyers post them; track one in the CRM.</p>'}</section>`;
  const kmp = A.kmpList();
  const ppl = `<section class="ocard"><h2>Key people</h2><div class="smx-kmp"><div><span><b>${esc(s.player.name)}</b> (you)</span><span>${esc(s.player.clearance === 'None' ? 'No clearance' : s.player.clearance)}</span></div>${kmp.map(e => `<div><span><b>${esc(e.name)}</b> ${esc(A.titleOf(e))}</span><span>${esc(A.clrLabel(e))}</span></div>`).join('')}
    ${fso.map(e => `<div><span><b>${esc(e.name)}</b> ${esc(A.titleOf(e))}</span><span>${e.assign.startsWith('c:') ? '<span style="color:var(--red)">On a contract, not running security</span>' : 'Security officer'}</span></div>`).join('') || '<div><span>Facility security officer</span><span style="color:var(--red)">None. Hire one in People.</span></div>'}</div>
    <p style="margin:10px 0 0;font-size:12.5px;color:var(--os-mut)">Key management personnel (you, the C-suite and co-founders) must hold clearances at the facility's level. The facility clearance sponsors them.</p></section>`;
  const itpOn = !!f.itp, sp = A.AMENITIES.filter(a => a.id === 'closed' || a.id === 'scif');
  const prog = `<section class="ocard"><h2>Security program</h2><div class="smx-opp"><span><b>Insider-threat program</b><small>Required once you hold a facility clearance. Training, reporting channels and a senior official. Halves the chance of a violation. About ${usd(A.itpMonthly())} a month.</small></span>${itpOn ? B('smitp', '0', 'Shut down', 'sm') : B('smitp', '1', 'Stand it up', 'sm pri', A.hasFso() ? '' : 'Needs a facility security officer')}</div>
    ${sp.map(a => { const has = A.hasAmenity(a.id), why = has ? '' : A.amenityBlock(a); return `<div class="smx-opp"><span><b>${esc(a.name)}</b><small>${esc(a.text)} ${usd(a.cost)} to build, ${usd(a.upkeep)} a month.</small></span>${has ? '<i class="otag good">Built</i>' : B('smbuild', a.id, 'Build it', 'sm', why)}</div>`; }).join('')}</section>`;
  const v = f.viol.slice().reverse();
  const viol = `<section class="ocard"><h2>Security violations</h2>${v.length ? v.slice(0, 8).map(x => `<div class="smx-opp"><span><b>${esc(x.t)}</b><small>${dayY(x.d)}${x.sev === 2 ? ' · serious' : ''}</small></span></div>`).join('') : '<p style="margin:0;font-size:13px">None on record.</p>'}<p style="margin:8px 0 0;font-size:12.5px;color:var(--os-mut)">Rare, and more likely with many cleared people and nobody running security. Each costs reputation and some trust with the customer. Three in a year, or a serious one with no insider-threat program, invalidate the facility clearance for 90 days.</p></section>`;
  return `<div class="ohero"><div><h1>Facility security</h1><p>The facility clearance, the people who must hold one, the security program and secure spaces.</p></div></div>${head}<div class="ocols2">${spon}${ppl}</div><div class="ocols2">${prog}${viol}</div>`;
}

// ---------- the app ----------
function smParts(w) {
  injectCss('os-smx-css', CSS); pfCss();
  const s = S(); if (!s) return { main: '' };
  const tab = w.sub.tab || 'matrix', { cs, os } = targets();
  const tabs = TABS.map(([k, l, g]) => `<button class="oside-i ${tab === k ? 'on' : ''}" data-os="smtab" data-v="${k}" aria-current="${tab === k}">${ic(g)}<span>${l}</span></button>`).join('');
  let side = `<p class="oside-h">Staffing</p>${tabs}`;
  if (tab === 'matrix') {
    const it = (k, x, sub, bad) => `<button class="oside-i ${w.sub.t === k + ':' + x.id ? 'on' : ''}" data-os="smt" data-v="${k}:${x.id}" aria-current="${w.sub.t === k + ':' + x.id}"><span>${esc(x.title)}</span><small class="smx-s ${bad ? 'bad' : ''}">${sub}</small></button>`;
    side += `${cs.length ? `<p class="oside-h smx-side-h">Contracts</p>${cs.slice(0, 40).map(c => { const v = A.coverage(c).cov; return it('c', c, Math.round(v * 100) + '%', v < 0.9); }).join('')}` : ''}${os.length ? `<p class="oside-h smx-side-h">Bids and pursuits</p>${os.slice(0, 30).map(o => it('o', o, A.CLR_SHORT[A.oppReq(o).clr] === 'None' ? '' : A.CLR_SHORT[A.oppReq(o).clr], false)).join('')}` : ''}`;
  }
  const main = `<div class="smx">${(tab === 'matrix' ? matrixView : tab === 'people' ? peopleView : fclView)(w)}</div>`;
  const f = A.fcl();
  const tool = `<span class="at-hint" style="font-size:12.5px;color:var(--os-mut);white-space:nowrap">${s.employees.filter(e => A.clrRank(A.effLevel(e)) >= 2).length} cleared · ${s.employees.filter(e => A.effLevel(e) === 'pt').length} Public Trust · ${s.employees.filter(e => A.secOf(e).p).length} in process · facility clearance: ${esc(A.FCL_NAME[f.st].toLowerCase())}</span>`;
  return { side, main, tool };
}
function smCmd(w, c, v, el) {
  switch (c) {
    case 'smtab': w.sub.tab = v; w.sub.eid = ''; w.sub.more = 0; w.scrollTop = true; return true;
    case 'smt': w.sub.t = v; w.sub.s = 0; w.sub.more = 0; w.scrollTop = true; return true;
    case 'smseat': w.sub.s = +v; w.sub.more = 0; return true;
    case 'smf': w.sub.f = { ...(w.sub.f || {}), [el.dataset.k]: v }; return true;
    case 'smmore': w.sub.more = 1; return true;
    case 'smcf': w.sub.cf = v; w.sub.more = 0; return true;
    case 'smperson': w.sub.tab = 'people'; w.sub.eid = v; w.scrollTop = true; return true;
    case 'smback': w.sub.eid = ''; return true;
    case 'smassign': { const [e, ct, si] = v.split('|'); return run(A.assignToSeat(e, ct, +si)); }
    case 'smspon': { const [e, ct] = v.split('|'); return run(A.sponsorFor(e, ct)); }
    case 'smfspon': return run(A.sponsorFor(v, 'fcl'));
    case 'smreq': { const [k, id, si] = v.split('|'); const r = A.reqForSeat(k, id, +si); if (!r) A.toast('Requisition posted. Track it in People, Hiring.'); return run(r); }
    case 'smfreq': return run(A.requestFcl(v));
    case 'smfoci': return run(A.signFoci());
    case 'smitp': return run(A.setItp(v === '1'));
    case 'smbuild': return run(A.buyAmenity(v));
  }
  return false;
}
registerApp({ id: 'staffing', name: 'Staffing', what: 'Staffing matrix, clearances and facility security', glyph: GLYPH, c: ['#6a5bd6', '#3d2f9e'], w: 1160, h: 780, grp: 'Company', render: smParts, cmd: smCmd });
