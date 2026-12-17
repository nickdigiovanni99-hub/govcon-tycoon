// @ts-nocheck
// IT Help Desk: the GovOS app for IT operations. Ticket queue with SLA timers, incidents and breach decisions,
// assets and licenses, security posture, continuity planning, the IT team and maturity, and monthly stats.
// Rules and numbers live in src/sim/itops.ts; this file draws them.
import * as A from '../api';
import { UI } from './hooks';
import { registerApp } from './os';
import { esc, ic, day, usd, short, av, run, injectCss } from './os-kit-web';
const { G, money, clockLabel } = A as any;

const GLYPH = 'M4 5h16v10H4zM9 19h6M12 15v4M8.5 10l2 2 4-4';
const IC = {
  queue: 'M4 6h16M4 12h16M4 18h10', inc: 'M12 3l9 16H3zM12 10v4M12 17h.01', assets: 'M3 6h18v10H3zM7 20h10M12 16v4', sec: 'M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-5',
  cont: 'M4 12a8 8 0 0114-5.3M20 12a8 8 0 01-14 5.3M18 3v4h-4M6 21v-4h4', team: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0M16 4.6a3.5 3.5 0 010 6.8M18 14.2A6 6 0 0121.5 20', stats: 'M4 20V10m6 10V4m6 16v-7m4 7H2',
  clock: 'M12 3a9 9 0 110 18 9 9 0 010-18zM12 7v5l3.5 2', wrench: 'M14.5 6.5a4 4 0 00-5.3 5.3L4 17l3 3 5.2-5.2a4 4 0 005.3-5.3l-2.5 2.5-2.5-2.5z', check: 'M5 12.5l4.5 4.5L19 7.5', x: 'M7 7l10 10M17 7L7 17', up: 'M12 19V5M6 11l6-6 6 6', out: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
};
const TABS = [['queue', 'Ticket queue', IC.queue], ['inc', 'Incidents', IC.inc], ['sec', 'Security posture', IC.sec], ['cont', 'Continuity', IC.cont], ['team', 'Team and maturity', IC.team], ['assets', 'Assets and licenses', IC.assets], ['stats', 'Monthly stats', IC.stats]];
const MD = (A as any).BALANCE.time.monthDays; // a game month: 30 days from its first day
const nowH = () => G.S.day * 24 + G.S.hour;
const hrsLabel = (h: number) => { const a = Math.abs(h); return a < 1 ? `${Math.max(1, Math.round(a * 60))} min` : a < 48 ? `${Math.round(a * 10) / 10 >= 10 ? Math.round(a) : Math.round(a * 10) / 10} h` : `${Math.round(a / 24)} days`; };
const pctS = (v: number) => `${Math.round(v * 100)}%`;
const PRIO_CLS = { 1: 'p1', 2: 'p2', 3: 'p3', 4: 'p4' };
const cls = (v: number) => v >= 75 ? 'good' : v >= 50 ? 'ok' : v >= 30 ? 'mid' : 'bad';

const CSS = `
.itd{max-width:1180px;margin:0 auto}
.itd .ohero{margin-bottom:12px}
.itd-bn{display:flex;gap:12px;align-items:flex-start;border:1px solid color-mix(in srgb,var(--amber) 40%,var(--os-bd));background:color-mix(in srgb,var(--amber) 8%,var(--card));border-radius:12px;padding:12px 14px;margin-bottom:14px;font-size:13px}
.itd-bn.blue{border-color:color-mix(in srgb,var(--os-acc) 35%,var(--os-bd));background:color-mix(in srgb,var(--os-acc) 7%,var(--card))}
.itd-bn.red{border-color:color-mix(in srgb,var(--red) 45%,var(--os-bd));background:color-mix(in srgb,var(--red) 7%,var(--card))}
.itd-bn>svg{width:20px;height:20px;flex:none;margin-top:1px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;color:var(--amber)}
.itd-bn.blue>svg{color:var(--os-acc)}.itd-bn.red>svg{color:var(--red)}
.itd-bn b{display:block;margin-bottom:2px}.itd-bn p{margin:0;color:var(--os-mut)}
.itd-tk{display:flex;flex-direction:column;border:1px solid var(--os-bd);border-radius:12px;background:var(--card);overflow:hidden}
.itd-row{display:grid;grid-template-columns:76px minmax(0,1fr) 128px 150px auto;gap:12px;align-items:center;padding:10px 14px;border-top:1px solid var(--os-bd);font-size:13px}
.itd-row:first-child{border-top:0}
.itd-row.head{font-size:11.5px;font-weight:700;color:var(--os-mut);padding-top:8px;padding-bottom:8px;background:var(--os-wb)}
.itd-row.late{background:color-mix(in srgb,var(--red) 5%,transparent)}
.itd-row .tt b{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.itd-row .tt small{color:var(--os-mut);font-size:12px}
.itd-pr{font-style:normal;font-size:11px;font-weight:800;border-radius:6px;padding:2px 7px;text-align:center;white-space:nowrap;justify-self:start}
.itd-pr.p1{background:color-mix(in srgb,var(--red) 16%,transparent);color:var(--red)}.itd-pr.p2{background:color-mix(in srgb,var(--amber) 18%,transparent);color:var(--amber)}
.itd-pr.p3{background:color-mix(in srgb,var(--os-acc) 13%,transparent);color:var(--os-acc)}.itd-pr.p4{background:light-dark(#edf0f4,#22314a);color:var(--os-mut)}
.itd-sla{display:flex;flex-direction:column;gap:4px;font-size:12px}.itd-sla b{font-weight:650}.itd-sla.late b{color:var(--red)}.itd-sla.soon b{color:var(--amber)}
.itd-slab{height:5px;border-radius:3px;background:light-dark(#e3e8ef,#26344c);overflow:hidden}.itd-slab i{display:block;height:100%;border-radius:3px;background:var(--teal)}
.itd-sla.soon .itd-slab i{background:var(--amber)}.itd-sla.late .itd-slab i{background:var(--red)}
.itd-own{display:flex;align-items:center;gap:8px;min-width:0;font-size:12.5px}.itd-own .oav{width:26px;height:26px;font-size:10px}.itd-own span{min-width:0}.itd-own b{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.itd-own small{color:var(--os-mut);font-size:11.5px;white-space:nowrap}
.itd-me{width:26px;height:26px;border-radius:50%;display:inline-grid;place-items:center;background:color-mix(in srgb,var(--os-acc) 16%,transparent);color:var(--os-acc);font-weight:800;font-size:10.5px;flex:none}
.itd-act{display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap}
.itd-fix{grid-column:1/-1;display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-radius:10px;background:var(--os-wb);border:1px dashed var(--os-bd)}
.itd-fix p{margin:0;font-size:12.5px;color:var(--os-mut)}.itd-fix div{display:flex;gap:8px;flex-wrap:wrap}
.itd-fix button{border:1px solid var(--os-bd);background:var(--card);border-radius:9px;padding:7px 12px;font-size:13px;cursor:pointer;color:var(--ink);text-align:left}.itd-fix button:hover{border-color:var(--os-acc);background:var(--os-hov)}
.itd-more{padding:10px 14px;font-size:12.5px;color:var(--os-mut);border-top:1px solid var(--os-bd)}
.itd-ring{--v:0;--c:var(--teal);width:118px;height:118px;border-radius:50%;flex:none;display:grid;place-items:center;background:conic-gradient(var(--c) calc(var(--v)*1%),light-dark(#e3e8ef,#26344c) 0)}
.itd-ring>div{width:92px;height:92px;border-radius:50%;background:var(--card);display:flex;flex-direction:column;align-items:center;justify-content:center}
.itd-ring b{font:700 30px/1 var(--serif)}.itd-ring small{font-size:11.5px;color:var(--os-mut);margin-top:3px}
.itd-ring.good{--c:var(--green)}.itd-ring.ok{--c:var(--teal)}.itd-ring.mid{--c:var(--amber)}.itd-ring.bad{--c:var(--red)}
.itd-score{display:flex;gap:20px;align-items:center}.itd-score p{margin:4px 0 0;color:var(--os-mut);font-size:13px}.itd-score h2{margin:0}
.itd-parts{display:flex;flex-direction:column;gap:2px;font-size:13px}.itd-parts div{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px solid var(--os-bd)}.itd-parts div:last-child{border:0}
.itd-parts .neg{color:var(--red);font-weight:700}.itd-parts .pos{color:var(--green);font-weight:700}
.itd-next{display:flex;flex-direction:column;gap:8px}
.itd-next>div{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--os-bd);border-radius:10px;font-size:13px}
.itd-next>div>span{flex:1;min-width:0}.itd-next em{font-style:normal;font-weight:800;color:var(--green);font-size:12.5px;white-space:nowrap}
.itd-tools{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.itd-tool{border:1px solid var(--os-bd);border-radius:12px;background:var(--card);padding:13px 14px;display:flex;flex-direction:column;gap:6px}
.itd-tool.on{border-color:color-mix(in srgb,var(--green) 45%,var(--os-bd))}
.itd-tool header{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}.itd-tool header b{font-size:14px}
.itd-tool p{margin:0;font-size:12.5px;color:var(--os-mut);flex:1}
.itd-tool footer{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;font-size:12.5px}.itd-tool footer small{color:var(--os-mut)}
.itd-lad{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:14px}
.itd-step{border:1px solid var(--os-bd);border-radius:12px;padding:12px;background:var(--card);font-size:12.5px;position:relative}
.itd-step b{display:block;font-size:14px;margin-bottom:4px}.itd-step p{margin:0 0 6px;color:var(--os-mut)}.itd-step small{display:block;color:var(--ink)}
.itd-step.done{border-color:color-mix(in srgb,var(--green) 40%,var(--os-bd))}.itd-step.cur{border-color:var(--os-acc);box-shadow:0 0 0 2px color-mix(in srgb,var(--os-acc) 25%,transparent)}
.itd-step .lv{font-size:11px;font-weight:800;color:var(--os-mut);letter-spacing:.04em}
.itd-step.cur .lv{color:var(--os-acc)}.itd-step.done .lv{color:var(--green)}
.itd-incs{display:flex;flex-direction:column;gap:12px}
.itd-inc{border:1px solid var(--os-bd);border-left:4px solid var(--amber);border-radius:12px;padding:12px 14px;background:var(--card)}
.itd-inc.breach{border-left-color:var(--red)}.itd-inc.over{border-left-color:var(--os-bd);opacity:.85}
.itd-inc header{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.itd-inc header b{font-size:14px}
.itd-inc p{margin:6px 0 0;font-size:13px}
.itd-inc .meta{color:var(--os-mut);font-size:12px;margin-top:4px}
.itd-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin-top:10px}
.itd-opts button{border:1px solid var(--os-bd);background:var(--os-wb);border-radius:10px;padding:9px 11px;text-align:left;cursor:pointer;color:var(--ink);font-size:13px}
.itd-opts button:hover{border-color:var(--os-acc);background:var(--os-hov)}.itd-opts button b{display:block;margin-bottom:2px}.itd-opts button small{color:var(--os-mut);font-size:12px}
.itd-chart{display:flex;align-items:flex-end;gap:6px;height:120px;padding-top:6px}
.itd-chart>div{flex:1;max-width:64px;display:flex;flex-direction:column;justify-content:flex-end;height:100%;gap:2px;min-width:0}
.itd-chart i{display:block;border-radius:4px 4px 0 0;background:var(--teal)}.itd-chart i.ms{background:var(--red);border-radius:0}
.itd-chart small{font-size:10.5px;color:var(--os-mut);text-align:center;white-space:nowrap;overflow:hidden}
.itd-leg{display:flex;gap:14px;font-size:12px;color:var(--os-mut);margin-top:8px}.itd-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px;background:var(--teal)}.itd-leg i.ms{background:var(--red)}
.itd-gaps{margin:8px 0 0;padding-left:18px;font-size:13px}.itd-gaps li{margin:3px 0}
.itd-side-score{display:flex;align-items:center;gap:8px}.itd-side-score b{font:700 20px var(--serif)}
.otbl td .otag{display:inline-block}
@container (max-width:780px){.itd-row{grid-template-columns:64px minmax(0,1fr) 120px auto}.itd-row .itd-own{display:none}.itd-row.head span:nth-child(4){display:none}.itd-lad{grid-template-columns:repeat(2,minmax(0,1fr))}}
@container (max-width:560px){.itd-row{grid-template-columns:56px minmax(0,1fr) auto}.itd-row .itd-sla{display:none}.itd-row.head span:nth-child(3){display:none}}
`;

// ---------- pieces ----------
function banner(kind: string, glyph: string, title: string, text: string, btns = '') {
  return `<div class="itd-bn ${kind}">${ic(glyph)}<div style="flex:1;min-width:0"><b>${esc(title)}</b><p>${text}</p>${btns ? `<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">${btns}</div>` : ''}</div></div>`;
}
function slaCell(x) {
  const t = nowH(), left = x.d - t, tot = x.d - x.t, done = x.r != null && x.r <= t;
  const st = left < 0 ? 'late' : left < Math.min(4, tot * 0.35) ? 'soon' : '';
  const used = Math.max(0, Math.min(1, (t - x.t) / Math.max(0.1, tot)));
  return `<div class="itd-sla ${st}"><b>${done ? 'Done' : left < 0 ? `Overdue ${hrsLabel(left)}` : `Due in ${hrsLabel(left)}`}</b><span class="itd-slab"><i style="width:${Math.round(used * 100)}%"></i></span></div>`;
}
function ownerCell(x) {
  const t = nowH();
  if (x.a === 'y') return `<div class="itd-own"><span class="itd-me">You</span><span><b>Your queue</b><small>Nobody else will fix it</small></span></div>`;
  const e = x.w && G.S.employees.find(p => p.id === x.w);
  const rd = x.r != null ? Math.floor(x.r / 24) : 0, eta = x.r != null ? (x.r <= t ? 'Done' : `Done about ${rd === G.S.day ? '' : rd === G.S.day + 1 ? 'tomorrow ' : day(rd) + ', '}${clockLabel(x.r % 24)}`) : 'Waiting for IT';
  return `<div class="itd-own">${e ? av(e.name) : '<span class="itd-me">IT</span>'}<span><b>${esc(e ? e.name : 'IT team')}</b><small>${esc(eta)}</small></span></div>`;
}
function ticketRow(w, x) {
  const D = A.TICKETS[x.k], late = x.d < nowH(), mine = x.a === 'y', open = w.sub.fix === x.i, c = A.workCost(x);
  const acts = mine ? `<button class="obtn pri" data-os="itwork" data-v="${x.i}" data-tip="${c.e} energy, about ${hrsLabel(c.h)} at your laptop">${ic(IC.wrench)}Work it</button>${A.hasITStaff() ? `<button class="obtn" data-os="itassign" data-v="${x.i}">Hand to IT</button>` : ''}`
    : `<button class="obtn" data-os="itassign" data-v="${x.i}" ${x.x ? 'disabled' : ''} data-tip="Ask IT to take it next. 1 energy.">${ic(IC.up)}${x.x ? 'Expedited' : 'Expedite'}</button>`;
  let h = `<div class="itd-row ${late ? 'late' : ''}"><i class="itd-pr ${PRIO_CLS[x.p]}">${esc(A.PRIO_NAME[x.p].split(' ')[0])} ${esc(A.PRIO_NAME[x.p].split(' ')[1])}</i>
    <div class="tt"><b>${esc(A.ticketText(x))}</b><small>${esc(D.name)} · Tier ${D.tier} · filed ${x.t > G.S.day * 24 ? clockLabel(x.t % 24) : day(Math.floor(x.t / 24)) + ', ' + clockLabel(x.t % 24)} · #${x.i}</small></div>
    ${slaCell(x)}${ownerCell(x)}<div class="itd-act">${acts}</div>`;
  if (open && mine) h += `<div class="itd-fix"><p>What fixes it? The right call takes about ${hrsLabel(Math.max(0.25, c.h * 0.7))}. A wrong first try costs more time and energy before you find the real fix.</p><div>${A.ticketFixes(x).map(([l], i) => `<button data-os="itfix" data-v="${x.i}|${i}">${esc(l)}</button>`).join('')}<button data-os="itfix" data-v="${x.i}|-1" style="color:var(--os-mut)">Just handle it (${hrsLabel(c.h)}, ${c.e} energy)</button></div></div>`;
  return h + '</div>';
}

// ---------- views ----------
function queueView(w) {
  const S = G.S, list = A.openTickets().sort((a, b) => (a.a === 'y' ? 0 : 1) - (b.a === 'y' ? 0 : 1) || a.p - b.p || a.d - b.d);
  const mine = list.filter(x => x.a === 'y'), T = A.itTeam(), m = A.itState().m, t = nowH(), soon = list.filter(x => x.d - t < 4 && x.d >= t).length, late = list.filter(x => x.d < t).length;
  const staff = T.t1 + T.t2 + T.t3 > 0.05, flt = w.sub.flt || 'all';
  const shown = list.filter(x => flt === 'all' ? true : flt === 'mine' ? x.a === 'y' : flt === 'late' ? x.d < t : x.a === 's');
  let h = `<div class="ohero"><div><h1>Ticket queue</h1><p>${staff ? `${T.people.length} ${T.people.length === 1 ? 'person' : 'people'} in IT working tickets by tier. Missed SLAs cost the requester working hours and dent morale.` : 'You are the help desk. Every ticket waits for you until you hire IT staff.'}</p></div>
    <div class="oseg">${[['all', `All ${list.length}`], ['mine', `Yours ${mine.length}`], ['team', `IT team ${list.length - mine.length}`], ['late', `Overdue ${late}`]].map(([k, l]) => `<button class="${flt === k ? 'on' : ''}" data-os="itflt" data-v="${k}">${l}</button>`).join('')}</div></div>`;
  h += `<div class="okpis"><div class="okpi"><span>Open now</span><b>${list.length}</b><small>${mine.length} in your queue</small></div><div class="okpi"><span>Due within 4 hours</span><b>${soon}</b><small>${late} already overdue</small></div>
    <div class="okpi"><span>SLA met this month</span><b>${m.ok + m.ms ? pctS(m.ok / (m.ok + m.ms)) : 'n/a'}</b><small>${m.ok} met, ${m.ms} missed</small></div><div class="okpi"><span>Hours lost this month</span><b>${Math.round(m.lh)}</b><small>${Math.round(m.lb)} of them billable</small></div></div>`;
  if (!staff && S.employees.length >= 1) h += banner(S.employees.length >= 25 ? 'red' : '', IC.wrench, S.employees.length >= 25 ? `${S.employees.length} people and nobody in IT` : 'Early days: you are the help desk', `About ${Math.round(A.ticketRate() * 10) / 10} tickets a working day land here. Each takes a few energy and part of an hour. Put an IT operations person (a Help Desk Technician to start) on the Operations team in People and they take the queue.`, `<button class="obtn" data-os="itpeople">${ic(IC.team)}Open People</button>`);
  if (mine.length > 1) h += `<p style="margin:0 0 10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="obtn pri" data-os="itnext">${ic(IC.wrench)}Work the most urgent ticket</button><small style="color:var(--os-mut)">Then the next. Each one is a separate quick task.</small></p>`;
  if (!shown.length) return h + `<div class="oempty" style="height:auto">${ic(IC.check)}<p>${flt === 'all' ? 'No open tickets. Everyone can work.' : 'Nothing here.'}</p></div>`;
  const cap = 60;
  h += `<div class="itd-tk"><div class="itd-row head"><span>Priority</span><span>Ticket</span><span>SLA</span><span>Owner</span><span></span></div>${shown.slice(0, cap).map(x => ticketRow(w, x)).join('')}${shown.length > cap ? `<div class="itd-more">And ${shown.length - cap} more, oldest last.</div>` : ''}</div>`;
  return h;
}
function incView(w) {
  const act = A.activeIncidents(), all = A.recentIncidents(), t = nowH();
  let h = `<div class="ohero"><div><h1>Incidents</h1><p>Outages, attacks and lost equipment. Breaches need two calls from you: how to contain it, then what to tell customers.</p></div></div>`;
  if (!all.length) return h + `<div class="oempty" style="height:auto">${ic(IC.check)}<p>No incidents yet. Continuity and security investments keep it that way longer.</p></div>`;
  const card = i => {
    const live = i.s <= t && i.e > t, breach = !!i.st, opts = breach && i.st !== 'done' ? A.incidentOptions(i) : [];
    const status = i.st && i.st !== 'done' ? `<i class="otag bad">${i.st === 'contain' ? 'Decide: contain' : 'Decide: notify'}</i>` : live ? `<i class="otag mid">Ongoing, about ${hrsLabel(i.e - t)} left</i>` : `<i class="otag good">Resolved</i>`;
    const lost = Math.round(i.aff * 100);
    return `<div class="itd-inc ${breach ? 'breach' : ''} ${!live && (!i.st || i.st === 'done') ? 'over' : ''}"><header><b>${esc(A.INC_NAME[i.k])}</b>${status}</header><p>${esc(i.txt)}</p>
      <div class="meta">Started ${day(Math.floor(i.s / 24))}, ${clockLabel(i.s % 24)} · ${lost >= 1 ? `${lost}% of staff affected` : 'a few people affected'}${i.cost ? ` · cost ${usd(i.cost)}` : ''}${i.by && i.by !== 'you' ? ` · handled by ${esc(i.by)}` : ''}${i.out?.includes('told') ? ' · customers notified' : i.out?.includes('quiet') ? ' · not reported' : ''}</div>
      ${opts.length ? `<div class="itd-opts">${opts.map(o => `<button data-os="itdec" data-v="${i.id}|${o.id}"><b>${esc(o.label)}</b><small>${esc(o.note)}</small></button>`).join('')}</div><div class="meta">${i.dl ? `If nobody decides by ${day(i.dl)}, ${A.itTeam().sec + A.itTeam().t3 > 0.3 || A.itTeam().mgr || A.itTeam().dir || A.itTeam().ciso ? 'your IT and security staff will' : 'the slow, quiet option happens by default'}.` : ''}</div>` : ''}</div>`;
  };
  const open = all.filter(i => act.includes(i)), past = all.filter(i => !act.includes(i));
  if (open.length) h += `<h2 class="itd-h2" style="font:700 16px var(--serif);margin:0 0 10px">Now</h2><div class="itd-incs">${open.map(card).join('')}</div>`;
  if (past.length) h += `<h2 style="font:700 16px var(--serif);margin:18px 0 10px">Earlier</h2><div class="itd-incs">${past.slice(0, 10).map(card).join('')}</div>`;
  return h;
}
function nextBtn(code: string) {
  const [k, v] = code.split(':');
  if (k === 'tool') { const t = A.IT_TOOLS.find(x => x.id === v), b = A.toolBlock(t); return `<button class="obtn" data-os="itbuy" data-v="${v}" ${b ? `disabled data-tip="${esc(b)}"` : ''}>${usd(A.toolMonthly(t))}/mo</button>`; }
  if (k === 'proc') { const p = A.IT_PROCS.find(x => x.id === v), b = A.procBlock(p); return `<button class="obtn" data-os="itproc" data-v="${v}" ${b ? `disabled data-tip="${esc(b)}"` : ''}>${usd(p.cost(G.S.employees.length))}</button>`; }
  if (k === 'train') return `<button class="obtn" data-os="ittrain">${usd(A.trainingCost())}</button>`;
  if (k === 'tabletop') return `<button class="obtn" data-os="ittable">${usd(A.tabletopCost())}</button>`;
  if (k === 'hire') return `<button class="obtn" data-os="itpeople">People</button>`;
  if (k === 'off') return `<button class="obtn" data-os="itflt" data-v="all">Queue</button>`;
  return '';
}
function secView(w) {
  const P = A.itPosture(), v = P.score, S = G.S;
  const creds = [['cmmc2', 'CMMC Level 2', 40], ['iso27001', 'ISO 27001', 35]].map(([id, n, need]) => { const b = A.itCredBlock(id); return `<div><span>${n} readiness <small style="color:var(--os-mut)">(needs ${need})</small></span>${A.hasCred(id) ? '<i class="otag good">Held</i>' : b ? '<i class="otag bad">Not ready</i>' : '<i class="otag good">Ready for the audit</i>'}</div>`; }).join('');
  let h = `<div class="ohero"><div><h1>Security posture</h1><p>Tools, training, a security team and clean offboarding. It decides how often attacks get through, whether you can pass CMMC and ISO 27001, and how evaluators read you on cyber and defense bids.</p></div></div>`;
  h += `<div class="ocols2"><section class="ocard"><div class="itd-score"><div class="itd-ring ${cls(v)}" style="--v:${v}"><div><b>${v}</b><small>of 100</small></div></div><div><h2>${A.postureLabel(v)}</h2><p>${v >= 75 ? 'Attackers move on to easier targets. Cyber evaluators notice.' : v >= 50 ? 'The basics are covered. A determined attacker still gets in now and then.' : v >= 30 ? 'Some defenses. Ransomware is a real risk.' : 'One phishing email away from a very bad week.'}</p></div></div>
      <div class="itd-parts" style="margin-top:14px">${P.parts.length ? P.parts.map(([l, x]) => `<div><span>${esc(l)}</span><b class="${x < 0 ? 'neg' : 'pos'}">${x > 0 ? '+' : ''}${x}</b></div>`).join('') : '<div><span>Nothing in place yet</span><b>0</b></div>'}</div></section>
    <section class="ocard"><h2>What to fix next</h2><div class="itd-next">${P.next.slice(0, 6).map(([l, x, code]) => `<div><span>${esc(l)}</span><em>+${x}</em>${nextBtn(code)}</div>`).join('') || '<p class="sub">Everything is in place. Keep training fresh.</p>'}</div>
      <h2 style="margin-top:16px">Credentials</h2><div class="itd-parts">${creds}</div></section></div>`;
  h += `<section class="ocard"><h2>Security tools</h2><div class="itd-tools">${A.IT_TOOLS.filter(t => t.posture >= 10).map(toolCard).join('')}</div></section>`;
  h += `<section class="ocard"><h2>Training</h2><p style="margin:0 0 10px;font-size:13px;color:var(--os-mut)">Everyone spends an hour on phishing and data handling. People click about 60% less right after, fading over a year. ${S.day - A.itState().tr < 400 ? `Last run ${day(A.itState().tr)}.` : 'Never run.'}</p><button class="obtn pri" data-os="ittrain">Run security training (${usd(A.trainingCost())})</button></section>`;
  return h;
}
function toolCard(t) {
  const on = A.hasTool(t.id), b = on ? '' : A.toolBlock(t);
  return `<div class="itd-tool ${on ? 'on' : ''}"><header><b>${esc(t.name)}</b>${on ? '<i class="otag good">Running</i>' : t.posture ? `<i class="otag">+${t.posture} posture</i>` : ''}</header><p>${esc(t.what)}</p>
    <footer><small>${b ? esc(b) : `${usd(A.toolMonthly(t))} a month${t.perUser ? ` (${usd(t.perUser)} a person)` : ''}`}</small>${on ? `<button class="obtn" data-os="itcancel" data-v="${t.id}">Cancel</button>` : `<button class="obtn pri" data-os="itbuy" data-v="${t.id}" ${b ? `disabled data-tip="${esc(b)}"` : ''}>Roll it out</button>`}</footer></div>`;
}
function contView(w) {
  const S = G.S, st = A.itState(), gaps = A.tabletopGaps(), dr = A.IT_PROCS.find(p => p.id === 'dr');
  let h = `<div class="ohero"><div><h1>Continuity</h1><p>When something breaks, how long people sit idle. Every hour an outage takes off billable staff comes off your invoices.</p></div></div>`;
  h += `<div class="itd-tools" style="margin-bottom:14px">${A.IT_TOOLS.filter(t => t.cont).map(toolCard).join('')}
    <div class="itd-tool ${A.hasProc('dr') ? 'on' : ''}"><header><b>${esc(dr.name)}</b>${A.hasProc('dr') ? '<i class="otag good">In place</i>' : '<i class="otag">+3 posture</i>'}</header><p>${esc(dr.what)} About 30% shorter outages.</p>
      <footer><small>${usd(dr.cost(S.employees.length))} once</small>${A.hasProc('dr') ? `<small>Since ${day(st.pr.dr)}</small>` : `<button class="obtn pri" data-os="itproc" data-v="dr" ${A.procBlock(dr) ? `disabled data-tip="${esc(A.procBlock(dr))}"` : ''}>Write the plan</button>`}</footer></div></div>`;
  h += `<section class="ocard"><h2>Tabletop exercise</h2><p style="margin:0 0 8px;font-size:13px">You and the team walk through a mock ransomware attack with a facilitator. It shows where the plan breaks, and for six months outages run about 15% shorter because people know their roles. Three hours and 10 energy of your day, plus ${usd(A.tabletopCost())}.</p>
    ${S.day - st.tt < 400 ? `<p style="margin:0 0 8px;font-size:13px;color:var(--os-mut)">Last run ${day(st.tt)}.</p>` : ''}
    <p style="margin:0;font-size:13px"><b>${gaps.length ? 'Gaps it would find today' : 'No gaps left to find'}</b></p>${gaps.length ? `<ul class="itd-gaps">${gaps.map(g => `<li>${esc(g[0].toUpperCase() + g.slice(1))}</li>`).join('')}</ul>` : ''}
    <p style="margin:10px 0 0"><button class="obtn pri" data-os="ittable" ${S.day - st.tt < 90 ? 'disabled data-tip="You ran one in the last three months"' : ''}>Run a tabletop exercise</button></p></section>`;
  return h;
}
function teamView(w) {
  const S = G.S, T = A.itTeam(), mt = A.itMaturity(), next = A.maturityNext();
  let h = `<div class="ohero"><div><h1>Team and maturity</h1><p>IT operations and cybersecurity people on the Operations team run your IT. Juniors take quick tickets, mid-levels the harder ones, seniors infrastructure and security. An IT manager speeds the team up; a Director of IT Operations makes ITIL-style maturity possible.</p></div></div>`;
  h += `<div class="itd-lad">${A.MATURITY.map((x, i) => `<div class="itd-step ${i < mt ? 'done' : i === mt ? 'cur' : ''}"><span class="lv">LEVEL ${i}${i === mt ? ' · YOU ARE HERE' : ''}</span><b>${esc(x.name)}</b><p>${esc(x.what)}</p><small>${esc(x.perks)}</small></div>`).join('')}</div>`;
  if (next.length) h += banner('blue', IC.up, `To reach ${A.MATURITY[mt + 1].name}`, esc(next.join('. ')) + '.');
  h += `<div class="ocols2"><section class="ocard"><h2>IT staff</h2>${T.people.length ? `<table class="otbl"><thead><tr><th>Person</th><th>Works as</th><th class="num">Time on IT</th></tr></thead><tbody>${T.people.map(p => `<tr><td><b>${esc(p.e.name)}</b><small>${esc(A.titleOf(p.e))}, skill ${p.e.skill}</small></td><td>${esc(p.tier)}</td><td class="num">${pctS(p.share)}</td></tr>`).join('')}</tbody></table>` : `<p style="font-size:13px;margin:0 0 10px">Nobody yet. Hire an IT operations person (a Help Desk Technician or Service Desk Analyst for Tier 1, a Systems Administrator for Tier 2, a Senior Systems Engineer for Tier 3) and put them on the Operations team.</p>`}
      ${T.ciso ? `<p style="font-size:13px;margin:10px 0 0">Security leadership: ${esc(T.ciso.name)}, ${esc(A.titleOf(T.ciso))}.</p>` : ''}
      <p style="margin:12px 0 0"><button class="obtn" data-os="itpeople">${ic(IC.team)}Hire or assign in People</button></p>
      <div class="itd-parts" style="margin-top:12px"><div><span>Tier 1 capacity</span><b>${Math.round(T.t1 * 8 * 10) / 10} h a day</b></div><div><span>Tier 2 capacity</span><b>${Math.round(T.t2 * 8 * 10) / 10} h a day</b></div><div><span>Tier 3 capacity</span><b>${Math.round(T.t3 * 8 * 10) / 10} h a day</b></div><div><span>Ticket load</span><b>${Math.round(A.ticketRate() * 0.75 * 10) / 10} h a day</b></div></div></section>
    <section class="ocard"><h2>Processes</h2><div class="itd-next">${A.IT_PROCS.filter(p => p.id !== 'dr').map(p => { const on = A.hasProc(p.id), b = A.procBlock(p); return `<div><span><b>${esc(p.name)}</b><br><small style="color:var(--os-mut)">${esc(p.what)}</small></span>${on ? '<i class="otag good">In place</i>' : `<button class="obtn" data-os="itproc" data-v="${p.id}" ${b ? `disabled data-tip="${esc(b)}"` : ''}>${usd(p.cost(S.employees.length))}</button>`}</div>`; }).join('')}</div></section></div>`;
  const svc = mt >= 2;
  h += `<section class="ocard"><h2>IT as a service</h2><p style="margin:0;font-size:13px">${svc ? `Your help desk is good enough to sell. Help desk and managed services work shows up in the CRM pipeline (${A.itState().svc} so far), and your maturity adds ${mt >= 3 ? 6 : 3} points of win chance on IT operations bids.` : 'Once your own IT reaches Defined maturity, agencies start sending you help desk and managed services opportunities, and your maturity counts on those bids.'}</p>${svc ? `<p style="margin:10px 0 0"><button class="obtn" data-os="itcrm">${ic(IC.out)}Open the pipeline</button></p>` : ''}</section>`;
  return h;
}
function assetsView(w) {
  const S = G.S, a = A.itAssets(), apps = A.ownedApps ? A.ownedApps() : [];
  let h = `<div class="ohero"><div><h1>Assets and licenses</h1><p>${A.hasProc('inv') ? 'From the asset inventory: every machine and seat, tagged.' : 'Estimates. Without an asset inventory nobody knows exactly what you own.'}</p></div></div>`;
  h += `<div class="okpis"><div class="okpi"><span>Laptops</span><b>${a.laptops}</b><small>plus ${a.spares} spare${a.spares === 1 ? '' : 's'}</small></div><div class="okpi"><span>Average laptop age</span><b>${a.ageY} yr</b><small>${a.ageY > 3 ? 'Old: more hardware tickets' : 'Fine'}</small></div><div class="okpi"><span>VPN users</span><b>${a.vpn}</b><small>remote and hybrid staff</small></div><div class="okpi"><span>IT tools</span><b>${usd(A.itMonthlyCost())}</b><small>a month</small></div></div>`;
  h += `<section class="ocard"><h2>Laptop fleet</h2><p style="margin:0 0 10px;font-size:13px">Machines older than about three years fail more often: each year past two and a half adds roughly a third more laptop tickets. New hires get new laptops.</p><button class="obtn" data-os="itrefresh" ${A.itState().ag < 300 ? 'disabled data-tip="The fleet is young"' : ''}>Replace the oldest third (${usd(A.refreshCost())})</button></section>`;
  const rows = [['Office suite and email', a.office, 'In overhead'], ['VPN', a.vpn, A.hasTool('rmt') ? 'Remote-work tooling' : 'Basic, in overhead'], ...A.IT_TOOLS.filter(t => A.hasTool(t.id)).map(t => [t.name, t.perUser ? a.laptops : 1, usd(A.toolMonthly(t)) + '/mo']), ...apps.map(x => [x.name, A.appUsage(x.id).seats, usd(A.appMonthly(x)) + '/mo'])];
  h += `<section class="ocard"><h2>Licenses</h2><table class="otbl"><thead><tr><th>Product</th><th class="num">Seats</th><th class="num">Cost</th></tr></thead><tbody>${rows.map(([n, s, c]) => `<tr><td>${esc(n)}</td><td class="num">${s}</td><td class="num">${esc(c)}</td></tr>`).join('')}</tbody></table><p style="margin:8px 0 0;font-size:12px;color:var(--os-mut)">Team software from Depot is billed there.</p></section>`;
  return h;
}
function statsView(w) {
  const ms = A.itMonthStats().slice(-12), max = Math.max(1, ...ms.map(m => m.t));
  let h = `<div class="ohero"><div><h1>Monthly stats</h1><p>Tickets, SLAs, lost hours and what IT cost, by month. The current month is still open.</p></div></div>`;
  const pad = Math.max(0, 12 - ms.length);
  h += `<section class="ocard"><h2>Tickets by month</h2><div class="itd-chart">${'<div></div>'.repeat(pad)}${ms.map((m, i) => `<div title="${m.t} tickets, ${m.ms} missed"><i style="height:${Math.max(1, (m.t - m.ms) / max * 100)}%"></i><i class="ms" style="height:${m.ms / max * 100}%"></i><small>${i === ms.length - 1 ? 'Now' : day(m.m * MD + 1)}</small></div>`).join('')}</div><div class="itd-leg"><span><i></i>Met SLA</span><span><i class="ms"></i>Missed</span></div></section>`;
  h += `<section class="ocard"><h2>Detail</h2><table class="otbl"><thead><tr><th>Month</th><th class="num">Tickets</th><th class="num">SLA met</th><th class="num">You worked</th><th class="num">Hours lost</th><th class="num">Billable</th><th class="num">Incidents</th><th class="num">IT spend</th></tr></thead><tbody>
    ${ms.slice().reverse().map((m, i) => `<tr><td>${i === 0 ? 'This month' : `${day(m.m * MD + 1)} to ${day(m.m * MD + MD)}`}</td><td class="num">${m.t}</td><td class="num">${m.ok + m.ms ? pctS(A.itSlaMet(m)) : 'n/a'}</td><td class="num">${m.y}</td><td class="num">${Math.round(m.lh)}</td><td class="num">${Math.round(m.lb)}</td><td class="num">${m.i}</td><td class="num">${usd(m.c)}</td></tr>`).join('')}</tbody></table>
    <p style="margin:8px 0 0;font-size:12px;color:var(--os-mut)">IT staff salaries are in Finance under operations staff. IT spend here is tools, processes, training and incident costs.</p></section>`;
  return h;
}

// ---------- the app ----------
function itParts(w) {
  injectCss('os-it-css', CSS);
  const S = G.S; if (!S) return { main: '' };
  const tab = w.sub.tab || 'queue', mine = A.myTickets().length, act = A.activeIncidents(), dec = act.filter(i => i.st && i.st !== 'done').length, P = A.postureScore(), mt = A.itMaturity();
  const cnt = { queue: A.openTickets().length, inc: act.length };
  const side = `<p class="oside-h">IT Help Desk</p>${TABS.map(([k, l, g]) => `<button class="oside-i ${tab === k ? 'on' : ''}" data-os="ittab" data-v="${k}" aria-current="${tab === k}">${ic(g)}<span>${l}</span>${cnt[k] ? `<b class="ocnt" ${k === 'inc' && dec ? 'style="background:var(--red);color:#fff"' : k === 'queue' && mine ? 'style="background:var(--os-acc);color:#fff"' : ''}>${cnt[k]}</b>` : ''}</button>`).join('')}
    <div class="oside-meter"><small>Security posture</small><div class="itd-side-score"><b>${P}</b><small>${A.postureLabel(P)}</small></div><span class="obar ${P < 30 ? 'bad' : ''}"><i style="width:${P}%"></i></span><small>IT maturity: <b style="color:var(--ink)">${A.MATURITY[mt].name}</b></small></div>`;
  const main = `<div class="itd">${(tab === 'queue' ? queueView : tab === 'inc' ? incView : tab === 'sec' ? secView : tab === 'cont' ? contView : tab === 'team' ? teamView : tab === 'assets' ? assetsView : statsView)(w)}</div>`;
  const m = A.itState().m;
  const tool = `<span class="at-hint" style="font-size:12.5px;color:var(--os-mut);white-space:nowrap">${mine ? `<b style="color:var(--os-acc)">${mine} in your queue</b> · ` : ''}${dec ? `<b style="color:var(--red)">${dec} breach decision${dec > 1 ? 's' : ''}</b> · ` : ''}SLA met ${m.ok + m.ms ? pctS(m.ok / (m.ok + m.ms)) : 'n/a'} this month</span><span class="osp"></span>${mine ? `<button class="obtn pri" data-os="itnext">${ic(IC.wrench)}Next ticket</button>` : ''}`;
  return { side, tool, main, sub: mine ? `${mine} yours` : '' };
}
function itCmd(w, c, v) {
  const S = G.S;
  switch (c) {
    case 'ittab': w.sub.tab = v; w.sub.fix = 0; w.scrollTop = true; return true;
    case 'itflt': w.sub.tab = 'queue'; w.sub.flt = v; return true;
    case 'itwork': w.sub.fix = w.sub.fix === +v ? 0 : +v; w.sub.sf = 1; return true;
    case 'itfix': { const [id, k] = v.split('|').map(Number); w.sub.fix = 0; return run(A.workTicket(id, k)); }
    case 'itnext': { const x = A.myTickets().sort((a, b) => a.p - b.p || a.d - b.d)[0]; if (!x) return true; w.sub.tab = 'queue'; w.sub.flt = 'all'; w.sub.fix = x.i; w.sub.sf = 1; return true; }
    case 'itassign': return run(A.assignTicket(+v));
    case 'itbuy': return run(A.buyTool(v));
    case 'itcancel': return run(A.cancelTool(v));
    case 'itproc': return run(A.adoptProc(v));
    case 'ittrain': return run(A.runTraining());
    case 'ittable': return run(A.runTabletop());
    case 'itrefresh': return run(A.refreshLaptops());
    case 'itdec': { const [id, o] = v.split('|'); return run(A.decideIncident(+id, o)); }
    case 'itpeople': UI.osOpen('roster', { tab: 'team' }); return true;
    case 'itcrm': UI.osOpen('crm', { tab: 'pipe' }); return true;
  }
  return false;
}
registerApp({ id: 'itdesk', name: 'IT Help Desk', what: 'Tickets, incidents, security and IT operations', glyph: GLYPH, c: ['#3f7fb0', '#1d4c78'], w: 1120, h: 760, grp: 'Company', render: itParts, cmd: itCmd, mount: (w, main) => { if (w.sub.sf) { w.sub.sf = 0; main.querySelector('.itd-fix')?.scrollIntoView({ block: 'nearest' }); } },
  badge: () => { if (!G.S || !(G.S as any).it) return { n: 0, hot: false }; const n = A.myTickets().length + A.activeIncidents().filter(i => i.st && i.st !== 'done').length; return { n, hot: A.activeIncidents().some(i => i.st && i.st !== 'done') || A.myTickets().some(x => x.p <= 2) }; } });

// urgent texts on the phone: a stuck employee, or an outage in progress (read by phone.ts liveTexts)
(UI as any).itTexts = () => {
  const S = G.S; if (!S || !(S as any).it) return [];
  const out = [], t = nowH();
  for (const x of A.myTickets()) if (x.p === 1 && x.t >= t - 6) { const e = S.employees.find(p => p.id === x.e); if (e) out.push({ key: 'itk:' + x.i, t: 'e:' + e.id, name: e.name, text: `Sorry to text. ${A.ticketText(x).replace(/^\S+ /, 'I ')}. Any chance you can look? It is in your IT queue.`, replies: [{ label: 'Looking at it now.', note: `${A.workCost(x).e} energy, about ${hrsLabel(A.workCost(x).h)}.`, run: () => A.workTicket(x.i, -1) }, { label: 'Later today.', run: () => '' }] }); }
  for (const i of A.activeIncidents()) if (i.s >= t - 12 && ['isp', 'ransom', 'ssl', 'patch'].includes(i.k)) { const L = A.itTeam().people[0]?.e || S.employees[0]; if (L) out.push({ key: 'iti:' + i.id, t: 'e:' + L.id, name: L.name, text: `${A.INC_NAME[i.k]}: ${i.txt}`, replies: [{ label: 'Thanks. Keep me posted.', run: () => '' }] }); }
  return out;
};
