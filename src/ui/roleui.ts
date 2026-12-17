// @ts-nocheck
// Role briefs in the desk apps: the hiring catalog grouped by role, each employee's role and autonomy toggle in
// Team, the proposal crew on each proposal card, and the office upkeep card. Styles are injected here so the
// shell's stylesheet stays untouched.
import * as A from '../api';
import { UI } from './hooks';
const { G, money, moneyShort, LEVELS, FUNCTIONS } = A as any;
const lc1 = t => t ? t[0].toLowerCase() + t.slice(1) : t;
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CSS = `
.rolecat{display:grid;gap:18px}
.rolefn>h3{font-size:14px;margin:0 0 8px;color:var(--mut);font-weight:700;text-transform:uppercase;letter-spacing:.04em}
.rolegrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}
.rolebox{border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:var(--card);display:flex;flex-direction:column;gap:6px}
.rolebox>header{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.rolebox>header b{font-size:14.5px}
.rolebox>p{margin:0;font-size:13px;color:var(--mut);line-height:1.4}
.rolebox.wide{grid-column:1/-1}
.rolebox .tgt{font-size:12px;color:var(--teal);line-height:1.35}
.rchips{display:flex;flex-wrap:wrap;gap:5px}
.rchip{border:1px solid var(--line);background:none;border-radius:7px;padding:4px 8px;cursor:pointer;color:var(--ink);text-align:left;display:flex;flex-direction:column;gap:1px;font:inherit}
.rchip span{font-size:13px;font-weight:600}.rchip small{font-size:11.5px;color:var(--mut)}
.rchip:hover{border-color:var(--ink)}
.rchip.on{background:var(--ink);color:var(--paper);border-color:var(--ink)}.rchip.on small{color:inherit;opacity:.8}
.rchip.lock{opacity:.5}
.rtag{font-style:normal;font-size:11px;font-weight:700;border-radius:5px;padding:1px 6px;display:inline-block;border:1px solid var(--line);white-space:nowrap;line-height:1.5}
.rtag.lv{border-color:var(--blue);color:var(--blue)}
.rtag.on{border-color:var(--green);color:var(--green)}
.rtag.off{border-color:var(--amber);color:var(--amber)}
.rtag.dl{border-color:var(--teal);color:var(--teal)}
.rtag.role{background:var(--line);border-color:transparent}
.brief{border:1px solid var(--line);border-radius:10px;padding:12px 14px;margin:6px 0 12px;background:light-dark(#f7f9fb,#131d2c)}
.brief .tags{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px}
.brief p{margin:4px 0;font-size:13.5px}
.brief ul{margin:6px 0 4px;padding-left:18px;font-size:13px;line-height:1.45}
.brief .dec{font-size:13px;margin:4px 0}
.brief .tgt{font-size:13px;color:var(--teal);font-weight:600;margin-top:6px}
.brief .note{font-size:12px;color:var(--mut)}
.roleline{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-top:4px}
.roleline button.autot{font:inherit;font-size:11px;font-weight:700;border-radius:5px;padding:1px 7px;cursor:pointer;background:none;line-height:1.5}
.roleline button.autot.on{border:1px solid var(--green);color:var(--green)}
.roleline button.autot.off{border:1px dashed var(--amber);color:var(--amber)}
.roleline button.autot:hover{background:var(--line)}
details.rolebrief{margin-top:3px}details.rolebrief summary{font-size:12px;color:var(--blue);cursor:pointer;list-style:none}
details.rolebrief summary::-webkit-details-marker{display:none}
details.rolebrief[open] summary{margin-bottom:2px}
details.rolebrief ul{margin:2px 0 2px;padding-left:16px;font-size:12px;line-height:1.4;color:var(--ink)}
details.rolebrief p{margin:2px 0;font-size:12px;color:var(--mut)}
.pcrew{border-top:1px solid var(--line);margin-top:10px;padding-top:8px}
.pcrew h4{margin:0 0 6px;font-size:13px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
.pcrew h4 small{font-weight:500;color:var(--mut)}
.pcrew .crow{display:grid;grid-template-columns:minmax(150px,0.9fr) minmax(160px,1.4fr) minmax(160px,1.6fr);gap:8px;font-size:12.5px;padding:3px 0;border-bottom:1px dashed var(--line);align-items:baseline}
.pcrew .crow:last-of-type{border-bottom:0}
.pcrew .crow b{font-weight:700}.pcrew .crow i{font-style:normal;color:var(--mut)}
.pcrew .crow .adds{color:var(--green)}
.pcrew ul.miss{margin:6px 0 0;padding-left:16px;font-size:12px;color:var(--amber);line-height:1.4}
.pcrew .seats{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0 2px}
.pcrew .seat{font-size:11px;font-weight:700;border-radius:5px;padding:1px 6px;border:1px solid var(--green);color:var(--green)}
.pcrew .seat.no{border:1px dashed var(--amber);color:var(--amber);font-weight:600}
.tidybar{height:8px;border-radius:5px;background:var(--line);overflow:hidden;margin:6px 0}.tidybar i{display:block;height:100%;background:var(--green)}
.tidybar.mid i{background:var(--amber)}.tidybar.bad i{background:var(--red)}
@media (max-width:700px){.pcrew .crow{grid-template-columns:1fr 1fr}.pcrew .crow .adds{grid-column:1/-1}}
`;
let injected = false;
export function roleCss() { if (injected || typeof document === 'undefined') return; injected = true; const s = document.createElement('style'); s.id = 'rolecss'; s.textContent = CSS; document.head.appendChild(s); }

const lvTag = (lv) => `<i class="rtag lv">${esc(A.LEVEL_TAG[lv] || lv)}</i>`;
const autoTag = (on) => on ? '<i class="rtag on" title="Runs their own work and makes their role\'s decisions">Self-directed</i>' : '<i class="rtag off" title="Only works on what you, or a self-directed teammate at mid-level or above, hand them">Needs direction</i>';
const dlTag = '<i class="rtag dl" title="Can hand work to teammates who need direction">Can direct others</i>';

/** Full brief for a title (the hiring form) or a person (Team). */
export function briefHTML(fn, level, title, e = null) {
  const b = A.brief(fn, level, title, e);
  return `<div class="brief"><div class="tags"><i class="rtag role">${esc(b.role.name)}</i>${lvTag(level)}${autoTag(b.auto)}${b.delegates ? dlTag : ''}</div>
    <p>${esc(b.does)}</p>${b.lines.length ? `<ul>${b.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
    ${b.decides.length ? `<p class="dec"><b>${b.auto ? 'Decides on their own' : 'Can decide once you make them self-directed'}:</b> ${esc(b.decides.map(lc1).join('; '))}.</p>` : ''}
    ${b.target ? `<p class="tgt">${esc(b.target)}.</p>` : ''}
    <p class="note">Ranges cover typical skill at this level. Each person lands somewhere in or around them; you find out by watching them work.${b.auto ? '' : ' Juniors start out needing direction: a self-directed teammate at mid-level or above hands them work, or you can make them self-directed in Team.'}</p></div>`;
}

/** The position catalog for one department, grouped by role so different jobs in a function read as different. */
export function catalogHTML(D, f) {
  const S = G.S;
  return `<div class="rolecat">${D.fns.map(fn => {
    const groups = new Map();
    for (const p of A.POSITIONS.filter(p => p.fn === fn)) { const r = A.roleIdFor(p.fn, p.level, p.title); let g = groups.get(r); if (!g) groups.set(r, g = []); g.push(p); }
    return `<div class="rolefn"><h3>${esc(FUNCTIONS[fn].name)}</h3><div class="rolegrid">${[...groups.entries()].map(([rid, ps]) => {
      const r = A.ROLE[rid], b = A.brief(fn, ps[0].level, ps[0].title);
      return `<div class="rolebox ${ps.length > 5 ? 'wide' : ''}"><header><b>${esc(r.name)}</b>${r.decides?.length ? '<i class="rtag dl" title="' + esc(r.decides.map(d => A.DECISION_TEXT[d]).join('; ')) + '">Makes calls</i>' : ''}</header><p>${esc(r.does)}</p>
        <div class="rchips">${ps.map(p => { const L = A.levelOf(p.level), lock = S.rep < L.rep, on = f.title === p.title && f.fn === p.fn, auto = A.LEVEL_IDS.indexOf(p.level) >= 2;
          return `<button class="rchip ${on ? 'on' : ''} ${lock ? 'lock' : ''}" data-act="pickpos" data-id="${p.id}" title="${esc(p.title)}: ${esc(A.LEVEL_TAG[p.level])}, ${auto ? 'self-directed' : 'needs direction'}${lock ? `. Needs reputation ${L.rep}` : ''}"><span>${esc(p.title)}</span><small>${esc(A.LEVEL_TAG[p.level])} · ${auto ? 'self-directed' : 'needs direction'} · ${moneyShort(A.marketPay(p.fn, p.level, 'None'))}${lock ? ` · rep ${L.rep}` : ''}</small></button>`; }).join('')}</div>
        ${b.target ? `<div class="tgt">${esc(b.target.replace(/\. At .*$/, '').replace(/; about \$.*$/, ''))}</div>` : ''}</div>`; }).join('')}</div></div>`; }).join('')}</div>`;
}

/** Role tags, the autonomy toggle and an expandable brief, under a person's name in Team. */
export function personRoleHTML(e) {
  const r = A.roleOf(e), on = A.selfDirected(e), def = A.autoDefault(e);
  const b = A.brief(e.fn, e.level, e.title, e);
  return `<span class="roleline"><i class="rtag role">${esc(r.name)}</i>${lvTag(e.level)}<button class="autot ${on ? 'on' : 'off'}" data-act="autonomy" data-id="${e.id}|${on ? 0 : 1}" aria-pressed="${on}" title="${on ? 'Self-directed: runs their own work and makes their role\'s calls. Click to make them wait for direction.' : 'Needs direction: only works on what you or a team lead hand them. Click to let them run their own work.'}${on === def ? '' : ' (changed from the default for their level)'}">${on ? 'Self-directed' : 'Needs direction'}</button>${A.canDirect(e) && r.fn !== 'delivery' ? dlTag : ''}</span>
    <details class="rolebrief"><summary>What they do</summary><p>${esc(b.does)}</p><ul>${b.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>${b.decides.length ? `<p>${on ? 'Decides' : 'Would decide, if self-directed'}: ${esc(b.decides.map(lc1).join('; '))}.</p>` : ''}${b.target ? `<p>${esc(b.target)}.</p>` : ''}</details>${UI.personReports ? UI.personReports(e) : ''}`;
}

const DIM_W = [1, 0.8, 0.65, 0.5], DIM = [1, 0.5, 0.25, 0.15];
/** What one role group adds to this proposal, in plain terms (diminishing returns for a second or third person). */
function groupAdds(ms, p) {
  const fx = ms[0].role.fx, out = [], sorted = ms.slice().sort((a, b) => b.share - a.share);
  const w = sorted.reduce((a, m, i) => a + m.share * (fx['p.write'] || 0) * (DIM_W[i] ?? 0.4), 0);
  const qd = sorted.reduce((a, m, i) => a + Math.min(1, 0.4 + m.share) * (DIM[i] ?? 0.1), 0);
  if (fx['p.write']) out.push(`writes ${(w * A.BALANCE.proposal.sessionPower * A.BALANCE.proposal.staffPower / p.opp.effort * 100).toFixed(1)}%/day`);
  if (fx['p.qual']) out.push(`+${(fx['p.qual'] * qd).toFixed(1)} quality`);
  if (fx['p.tech']) out.push('technical volume');
  if (fx['p.edit']) out.push('editing');
  if (fx['p.present']) out.push('graphics and production');
  if (fx['p.price']) out.push('price to win, margin');
  if (fx['p.comply'] >= 0.45) out.push('compliance, pink team');
  if (fx['p.sched']) out.push('schedule');
  if (fx['p.mentor']) out.push('coaching');
  if (ms.length > 1) out.push('extras add less');
  return out.join(', ');
}
/** The crew on a proposal: who covers which role, what each adds and what is missing. */
export function propCrewHTML(p) {
  if (p.submitted) return '';
  const t = A.propTeam(p, true), S = G.S;
  if (!t.members.length) return `<div class="pcrew"><h4>Proposal team</h4><p class="sub">Nobody from your proposal team is on this one. ${A.wsPeople('prop').length ? 'Everyone is busy or needs direction. Pick a lead above, add a self-directed proposal manager, or write it yourself.' : 'Hire a proposal writer and a proposal manager, and they will write, review and submit on their own.'}</p></div>`;
  const daysLeft = Math.max(0, p.opp.due - S.day), need = Math.max(0, 100 - p.progress), eta = t.perDay > 0 ? Math.ceil(need / t.perDay) : Infinity;
  const seatTags = A.SEATS.map(s => `<span class="seat ${t.seats.includes(s.id) ? '' : 'no'}" title="${esc(t.seats.includes(s.id) ? 'Covered' : s.missing)}">${t.seats.includes(s.id) ? '' : 'No '}${esc(t.seats.includes(s.id) ? s.name : s.name.toLowerCase())}</span>`).join('');
  const groups = new Map(); for (const m of t.members) { let g = groups.get(m.role.id); if (!g) groups.set(m.role.id, g = []); g.push(m); }
  const names = ms => { const ns = ms.map(m => esc(m.e.name) + (m.lead ? ' <i>(lead)</i>' : '')); return ns.length > 3 ? ns.slice(0, 3).join(', ') + ` and ${ns.length - 3} more` : ns.join(', '); };
  return `<div class="pcrew"><h4>Proposal team</h4>
    <p class="sub">${t.members.length} ${t.members.length === 1 ? 'person' : 'people'} · about ${t.perDay.toFixed(1)}% a day${need ? ` · ${eta === Infinity ? 'not moving' : eta <= daysLeft ? `done in about ${eta} day${eta === 1 ? '' : 's'}` : `<b class="bad">needs about ${eta} days, ${daysLeft} left</b>`}` : ''} · quality heading to about ${Math.round(Math.min(100, t.qualTarget + A.libFor(p.opp).bonus))}, swinging ${t.noise <= 2.5 ? 'plus or minus 2' : 'plus or minus 5'} a page</p>
    <div class="seats">${seatTags}</div>
    ${[...groups.values()].map(ms => `<div class="crow"><span><i>${esc(ms[0].role.name)}${ms.length > 1 ? ` × ${ms.length}` : ''}</i></span><span>${names(ms)}</span><span class="adds">${esc(groupAdds(ms, p))}</span></div>`).join('')}
    ${t.parts.length ? `<p class="sub">Quality from the team: ${t.parts.map(([l, v]) => `${esc(l.toLowerCase())} ${v > 0 ? '+' : ''}${v}`).join(', ')}.</p>` : ''}
    ${t.missing.length ? `<ul class="miss">${t.missing.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}</div>`;
}

/** Office upkeep: how tidy the office is, who keeps it that way, and what it does. */
export function tidyCardHTML() {
  const S = G.S; if (S.office === 'home') return '';
  const t = Math.round(A.tidy()), f = A.tidyFlow(), tm = A.tidyMorale(), out = Math.round((A.tidyOutput() - 1) * 1000) / 10;
  const staff = S.employees.filter(e => (A.roleOf(e).fx['a.tidy'] || 0) > 0 && A.wsShare(e, 'ops') > 0 && e.mode !== 'remote');
  const cls = t >= 75 ? '' : t >= 40 ? 'mid' : 'bad', dis = A.upkeepDiscount();
  return `<section class="card"><h2>Office upkeep</h2><p class="sub">Everyone who comes in makes a little mess: dishes, clutter, worn chairs, a broken printer. The building's night crew handles some of it. Office staff keep the rest in hand, rearrange and fix furniture, and look after the amenities.</p>
    <p><b>${A.tidyLabel(t)}</b> · ${t} of 100${tm ? ` · ${esc(tm[0].toLowerCase())} (${tm[1] > 0 ? '+' : ''}${tm[1]} morale for people who come in)` : ''}${out ? ` · output ${out > 0 ? '+' : ''}${out}% on site` : ''}</p>
    <div class="tidybar ${cls}"><i style="width:${t}%"></i></div>
    <p class="sub">${f.onsite} people come in. Each day they make about ${f.mess.toFixed(1)} points of mess; the night crew clears ${f.crew.toFixed(1)}${staff.length ? ` and ${staff.map(e => esc(e.name.split(' ')[0]) + ' (' + esc(A.titleOf(e)) + ')').slice(0, 4).join(', ')}${staff.length > 4 ? ` and ${staff.length - 4} more` : ''} clear about ${f.staff.toFixed(1)}` : ''}. ${f.net >= 0 ? 'It is holding steady or getting better.' : `It is slipping about ${(-f.net).toFixed(1)} a day. Hire an office administrator or an office manager.`}${dis ? ` Facilities staff also cut amenity upkeep ${Math.round(dis * 100)}%.` : ''}</p></section>`;
}
