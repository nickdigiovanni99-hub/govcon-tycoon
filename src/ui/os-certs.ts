// @ts-nocheck
// Certifications: the GovOS app for company credentials (ISO, CMMI, CMMC, SOC 2, FedRAMP, NIST 800-171, ITIL,
// DCAA), set-aside status (8(a), HUBZone, WOSB, EDWOSB, SDVOSB), staff certifications (PMP, Agile) and the bids
// in your pipeline that require something you lack. Replaces the older desk view under the same app id.
// Rules and numbers live in src/sim/credentials.ts, certs-status.ts and certs-staff.ts.
import * as A from '../api';
import { UI } from './hooks';
import { registerApp } from './os';
import { esc, ic, dayY, usd, short, av, run, injectCss } from './os-kit-web';
const { G } = A as any;

const GLYPH = 'M12 2l7 3v6c0 5-3 9-7 11-4-2-7-6-7-11V5zm-3 10l2 2 4-4';
const IC = {
  road: 'M4 19L9 5M20 19L15 5M12 6v2M12 11v2M12 16v2', all: 'M12 3l7 3v6c0 4.5-3.2 8-7 9-3.8-1-7-4.5-7-9V6z', sb: 'M3 10l9-6 9 6M5 10v9h14v-9M9 19v-5h6v5', staff: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0M17 8l1.5 1.5L21 7',
  gate: 'M5 11h14v10H5zM8 11V7a4 4 0 018 0v4', hist: 'M12 3a9 9 0 110 18 9 9 0 010-18zM12 7v5l3.5 2', chev: 'M9 6l6 6-6 6', check: 'M5 12.5l4.5 4.5L19 7.5', warn: 'M12 3l9 16H3zM12 10v4M12 17h.01', up: 'M12 19V5M6 11l6-6 6 6',
};
const TABS = [['road', 'Roadmap', IC.road], ['all', 'All certifications', IC.all], ['sb', 'Set-aside status', IC.sb], ['staff', 'Staff certifications', IC.staff], ['gate', 'Bids that need one', IC.gate]];
const CSS = `
.crt{max-width:1180px;margin:0 auto}
.crt .oseg{flex-wrap:wrap}
.crt-list{display:flex;flex-direction:column;gap:10px}
.crt-c{border:1px solid var(--os-bd);border-radius:12px;background:var(--card);padding:12px 14px;display:grid;grid-template-columns:minmax(0,1.5fr) minmax(170px,1fr) minmax(150px,auto);gap:14px;align-items:center}
.crt-c.held{border-left:4px solid var(--green)}.crt-c.prep{border-left:4px solid var(--os-acc)}.crt-c.failed,.crt-c.lapsed{border-left:4px solid var(--red)}
.crt-c h3{margin:0;font-size:14.5px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.crt-c p{margin:4px 0 0;font-size:12.5px;color:var(--os-mut)}
.crt-meta{font-size:12px;color:var(--os-mut);margin-top:6px;display:flex;gap:6px 14px;flex-wrap:wrap}.crt-meta b{color:var(--ink);font-weight:650}
.crt-rd{display:flex;flex-direction:column;gap:4px;font-size:12px}.crt-rd>div{display:flex;justify-content:space-between;gap:8px}.crt-rd b{font-weight:700}
.crt-bar{height:7px;border-radius:4px;background:light-dark(#e3e8ef,#26344c);overflow:hidden}.crt-bar i{display:block;height:100%;border-radius:4px;background:var(--teal)}
.crt-bar.lo i{background:var(--red)}.crt-bar.mid i{background:var(--amber)}.crt-bar.hi i{background:var(--green)}
.crt-tl{height:7px;border-radius:4px;background:light-dark(#e3e8ef,#26344c);overflow:hidden;position:relative}.crt-tl i{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:var(--os-acc)}
.crt-act{display:flex;flex-direction:column;gap:6px;align-items:flex-end}.crt-act small{font-size:11.5px;color:var(--os-mut);text-align:right;max-width:220px}
.crt-why{font-size:12px;color:var(--red);text-align:right;max-width:230px}
.crt-more{grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;padding-top:10px;border-top:1px dashed var(--os-bd);font-size:12.5px}
.crt-more h4{margin:0 0 6px;font-size:12px;color:var(--os-mut);text-transform:uppercase;letter-spacing:.04em}
.crt-parts div{display:flex;justify-content:space-between;gap:8px;padding:3px 0;border-bottom:1px solid var(--os-bd)}.crt-parts div:last-child{border:0}.crt-parts .neg{color:var(--red);font-weight:700}.crt-parts .pos{color:var(--green);font-weight:700}
.crt-x{border:0;background:none;color:var(--os-acc);font-size:12px;font-weight:650;cursor:pointer;padding:0;display:inline-flex;align-items:center;gap:3px}.crt-x svg{width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2}
.crt-road{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-bottom:16px}
.crt-pick{border:1px solid var(--os-bd);border-radius:12px;background:var(--card);padding:14px;display:flex;flex-direction:column;gap:7px}
.crt-pick .n{font-size:11px;font-weight:800;color:var(--os-acc);letter-spacing:.05em}.crt-pick b{font-size:15px}.crt-pick ul{margin:0;padding-left:17px;font-size:12.5px}.crt-pick li{margin:2px 0}
.crt-pick footer{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:auto;font-size:12px;color:var(--os-mut)}
.crt-gantt{display:flex;flex-direction:column;gap:7px;font-size:12.5px}
.crt-gantt>div{display:grid;grid-template-columns:150px minmax(0,1fr) 92px;gap:10px;align-items:center}
.crt-gantt .crt-trk{position:relative;height:16px;border-radius:5px;background:light-dark(#eef1f5,#1b2840)}
.crt-gantt .crt-trk i{position:absolute;top:2px;bottom:2px;border-radius:4px;background:var(--os-acc)}.crt-gantt .crt-trk i.held{background:var(--green)}.crt-gantt .crt-trk i.fix{background:var(--red)}
.crt-gantt .crt-trk em{position:absolute;top:-1px;bottom:-1px;width:2px;background:var(--ink);opacity:.55}
.crt-gantt small{color:var(--os-mut);text-align:right}
.crt-ax{display:grid;grid-template-columns:150px minmax(0,1fr) 92px;gap:10px;font-size:11px;color:var(--os-mut)}.crt-ax div{display:flex;justify-content:space-between}
.crt-grp{font:700 13px var(--sans,inherit);color:var(--os-mut);margin:16px 0 8px;text-transform:uppercase;letter-spacing:.05em}
.crt-sb{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px}
.crt-s{border:1px solid var(--os-bd);border-radius:12px;background:var(--card);padding:14px;display:flex;flex-direction:column;gap:6px}
.crt-s.has{border-color:color-mix(in srgb,var(--green) 45%,var(--os-bd))}.crt-s header{display:flex;justify-content:space-between;gap:8px;align-items:center}.crt-s header b{font-size:15px}
.crt-s p{margin:0;font-size:12.5px}.crt-s .note{color:var(--os-mut)}.crt-s .risk{color:var(--red);font-weight:600}
.crt-s footer{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:4px;font-size:12px;color:var(--os-mut)}
.crt-ppl{display:flex;flex-wrap:wrap;gap:6px}.crt-ppl span{display:inline-flex;align-items:center;gap:6px;font-size:12px;border:1px solid var(--os-bd);border-radius:20px;padding:2px 9px 2px 2px}.crt-ppl .oav{width:22px;height:22px;font-size:9px}
@container (max-width:820px){.crt-c{grid-template-columns:minmax(0,1fr) minmax(150px,auto)}.crt-c .crt-rd{grid-column:1/-1;grid-row:2}.crt-gantt>div,.crt-ax{grid-template-columns:110px minmax(0,1fr) 70px}}
@container (max-width:560px){.crt-c{grid-template-columns:1fr}.crt-act{align-items:flex-start}.crt-act small,.crt-why{text-align:left}}
`;
const pc = v => `${Math.round(v * 100)}%`;
const band = v => v >= 75 ? 'hi' : v >= 50 ? 'ok' : v >= 30 ? 'mid' : 'lo';
const mo = d => Math.max(1, Math.round(d / 30));
const mos = d => `${mo(d)} month${mo(d) === 1 ? "" : "s"}`;
function statusTag(c, h) {
  if (!h) return '';
  if (h.status === 'held') return h.fix ? '<i class="otag bad">Held: findings open</i>' : '<i class="otag good">Held</i>';
  if (h.status === 'prep') return `<i class="otag mid">${c.self ? 'Filing' : c.family === 'cmmi' ? 'Appraisal' : 'Audit'} ${dayY(h.done)}</i>`;
  if (h.status === 'failed') return '<i class="otag bad">Audit failed</i>';
  return '<i class="otag bad">Lapsed</i>';
}
function readyCell(c, h) {
  const r = A.credReadiness(c), odds = A.credOdds(c);
  const held = h?.status === 'held';
  return `<div class="crt-rd"><div><span>Readiness</span><b>${r.score} of 100</b></div><span class="crt-bar ${band(r.score)}"><i style="width:${r.score}%"></i></span>
    <div><span>${c.self ? 'Self-assessed: no audit to fail' : held ? 'Odds at the next surveillance' : 'Odds of passing the audit'}</span><b>${c.self ? 'n/a' : pc(odds)}</b></div></div>`;
}
function timeline(c, h) {
  const S = G.S;
  if (!h) return '';
  if (h.status === 'prep') { const f = Math.max(0, Math.min(1, (S.day - h.start) / Math.max(1, h.done - h.start))); return `<div class="crt-meta" style="flex-direction:column;gap:4px"><span>Preparation: started ${dayY(h.start)}, ${Math.max(0, h.done - S.day)} days to go</span><span class="crt-tl"><i style="width:${Math.round(f * 100)}%"></i></span></div>`; }
  if (h.status === 'held') return `<div class="crt-meta"><span>Held since <b>${dayY(h.since)}</b></span><span>Next ${c.self ? 'affirmation' : 'surveillance'} <b>${dayY(h.next)}</b></span><span>Recertify <b>${dayY(h.renew)}</b></span>${h.fix ? `<span style="color:var(--red)">Fix findings by <b style="color:var(--red)">${dayY(h.fix)}</b></span>` : ''}</div>`;
  if (h.status === 'failed') return `<div class="crt-meta"><span style="color:var(--red)">Failed ${dayY(h.last?.d || S.day)}${h.last?.note ? `: ${esc(h.last.note)}` : ''}</span></div>`;
  return `<div class="crt-meta"><span style="color:var(--red)">Lapsed ${dayY(h.lapsedDay || S.day)}. Bids that require it are closed.</span></div>`;
}
function actions(c, h) {
  const b = A.credBlocker(c), cost = A.credCost(c);
  if (h?.status === 'held') return `${h.fix ? `<button class="obtn pri" data-os="crfix" data-v="${c.id}">Close findings (${short(A.fixCost(c))})</button>` : ''}<small>Upkeep ${c.upkeep ? usd(c.upkeep) + ' a year' : 'none'} · recertify ${short(A.recertCost(c))} every ${c.cycle} yr</small><button class="crt-x" data-os="crdrop" data-v="${c.id}" data-tip="Stops upkeep. Bids that require it close; contracts that required it get 90 days to cure.">Let it lapse</button>`;
  if (h?.status === 'prep') return `${!c.self ? `<button class="obtn" data-os="crmock" data-v="${c.id}" ${h.boost ? 'disabled data-tip="Done for this audit"' : `data-tip="${A.MOCK.e} energy. Readiness +${A.MOCK.gain}."`}>Run a mock audit</button>` : ''}<button class="crt-x" data-os="crdrop" data-v="${c.id}">Stop work</button>`;
  const label = h?.status === 'failed' ? 'Re-audit' : h?.status === 'lapsed' ? 'Renew' : 'Start';
  return b ? `<span class="crt-why">${esc(b)}</span><small>${usd(cost)} · about ${mos(A.credDays(c))}</small>` : `<button class="obtn pri" data-os="crstart" data-v="${c.id}">${label} for ${short(cost)}</button><small>About ${mos(A.credDays(c))}${c.upkeep ? ` · then ${short(c.upkeep)} a year` : ''}</small>`;
}
function card(w, c) {
  const h = A.credHold(c.id), open = w.sub.open === c.id, crew = A.credCrew(c), cov = A.crewCover(c);
  let x = `<div class="crt-c ${h?.status || ''}"><div><h3>${esc(c.name)} ${statusTag(c, h)}</h3><p>${esc(c.blurb)}</p>${timeline(c, h)}
    <div class="crt-meta"><span>Work: <b>${crew.length ? esc(crew.map(p => p.e.name.split(' ')[0]).join(', ')) : 'consultants'}</b>${crew.length && cov < 1 ? ` (${pc(cov)} covered)` : ''}</span><button class="crt-x" data-os="cropen" data-v="${c.id}">${open ? 'Less' : 'Details'}${ic(IC.chev)}</button></div></div>
    ${readyCell(c, h)}<div class="crt-act">${actions(c, h)}</div>`;
  if (open) {
    const r = A.credReadiness(c);
    x += `<div class="crt-more"><div><h4>Readiness</h4><div class="crt-parts">${r.parts.map(([l, v]) => `<div><span>${esc(l)}</span><b class="${v < 0 ? 'neg' : 'pos'}">${v > 0 ? '+' : ''}${v}</b></div>`).join('')}</div></div>
      <div><h4>Who does the work</h4>${crew.length ? `<div class="crt-parts">${crew.map(p => `<div><span>${esc(p.e.name)} <small style="color:var(--os-mut)">${esc(A.titleOf(p.e))}</small></span><b>${pc(p.share)} of their time${p.billable ? ', off billable work' : ''}</b></div>`).join('')}</div>` : '<p style="margin:0">Nobody on staff in the right function. Consultants do it all: 15% more cost and 20% more time.</p>'}
        <p style="margin:8px 0 0;color:var(--os-mut)">Needs about ${Math.round((h?.status === 'held' ? c.keepFte : c.fte) * 10) / 10} of a full-time person ${h?.status === 'held' ? 'to keep it' : 'while earning it'}, from ${esc(c.owner.map(f => A.FUNCTIONS[f].name).join(', '))}.</p></div>
      <div><h4>Requirements</h4><div class="crt-parts"><div><span>Employees</span><b>${c.minHeads}+</b></div>${c.minTtm ? `<div><span>Yearly revenue</span><b>${short(c.minTtm)}+</b></div>` : ''}${(c.prereq || []).map(p => `<div><span>Holds ${esc(A.credDef(p).short)}</span><b>${A.hasCred(p) ? 'Yes' : 'No'}</b></div>`).join('')}<div><span>Cost to earn</span><b>${usd(c.cost)}</b></div><div><span>Yearly upkeep</span><b>${usd(c.upkeep)}</b></div></div>
        ${h?.last ? `<p style="margin:8px 0 0;color:var(--os-mut)">Last ${h.last.k === 'initial' ? 'audit' : h.last.k === 'renew' ? 'recertification' : 'surveillance'}: ${h.last.pass ? 'passed' : 'failed'} on ${dayY(h.last.d)} at ${h.last.odds}% odds.</p>` : ''}</div></div>`;
  }
  return x + '</div>';
}
function allView(w) {
  const grp = w.sub.grp || 'all', list = A.CREDS.filter(c => grp === 'all' || c.group === grp);
  let h = `<div class="ohero"><div><h1>Company certifications</h1><p>Each takes money, months and people's time, then an audit you can fail. Holding one means a yearly surveillance check, upkeep and a recertification every few years. A lapse closes the bids that require it.</p></div>
    <div class="oseg">${[['all', 'All'], ...Object.entries(A.CRED_GROUP_NAME)].map(([k, l]) => `<button class="${grp === k ? 'on' : ''}" data-os="crgrp" data-v="${k}">${esc(l)}</button>`).join('')}</div></div>`;
  return h + `<div class="crt-list">${list.map(c => card(w, c)).join('')}</div>`;
}
function gantt() {
  const S = G.S, rows = A.CREDS.map(c => [c, A.credHold(c.id)]).filter(([, h]) => h && (h.status === 'prep' || h.status === 'held'));
  if (!rows.length) return '';
  const from = S.day - 90, to = S.day + 450, span = to - from, X = d => Math.max(0, Math.min(100, (d - from) / span * 100));
  const now = X(S.day);
  return `<section class="ocard"><h2>Timeline</h2><div class="crt-gantt">${rows.map(([c, h]) => {
    const bars = h.status === 'prep' ? `<i style="left:${X(h.start)}%;width:${Math.max(1, X(h.done) - X(h.start))}%" data-tip="Preparation ${dayY(h.start)} to ${dayY(h.done)}"></i>` : `<i class="held" style="left:${X(h.since)}%;width:${Math.max(1, X(h.renew) - X(h.since))}%" data-tip="Held ${dayY(h.since)}, recertify ${dayY(h.renew)}"></i>${h.fix ? `<i class="fix" style="left:${now}%;width:${Math.max(1, X(h.fix) - now)}%" data-tip="Findings due ${dayY(h.fix)}"></i>` : ''}`;
    const nxt = h.status === 'prep' ? `Audit ${dayY(h.done)}` : `Check ${dayY(Math.min(h.next, h.renew))}`;
    return `<div><span>${esc(c.short)}</span><span class="crt-trk">${bars}<em style="left:${now}%"></em></span><small>${esc(nxt.replace(/, \d{4}$/, ''))}</small></div>`;
  }).join('')}</div><div class="crt-ax" style="margin-top:6px"><span></span><div><span>${dayY(from)}</span><span>Today</span><span>${dayY(to)}</span></div><span></span></div></section>`;
}
function roadView(w) {
  const S = G.S, road = A.credRoadmap(), top = road.filter(r => !r.block || /cash/.test(r.block)).slice(0, 3), held = A.CREDS.filter(c => A.hasCred(c.id));
  const prep = A.CREDS.filter(c => A.credHold(c.id)?.status === 'prep'), fix = A.CREDS.filter(c => A.credHold(c.id)?.fix);
  const gated = [...S.opps, ...S.props.filter(p => !p.submitted).map(p => p.opp)].filter(o => A.credGate(o));
  let h = `<div class="ohero"><div><h1>Roadmap</h1><p>What to pursue next and why, from the bids in your pipeline, what you hold and what you are ready for.</p></div></div>`;
  h += `<div class="okpis"><div class="okpi"><span>Held</span><b>${held.length}</b><small>${esc(held.map(c => c.short).slice(0, 4).join(', ') || 'None yet')}${held.length > 4 ? '…' : ''}</small></div><div class="okpi"><span>In preparation</span><b>${prep.length}</b><small>${prep.length ? 'next audit ' + dayY(Math.min(...prep.map(c => A.credHold(c.id).done))) : 'Nothing under way'}</small></div>
    <div class="okpi"><span>Yearly upkeep</span><b>${short(A.credUpkeep())}</b><small>surveillance and recertification</small></div><div class="okpi"><span>Bids you cannot bid</span><b>${gated.length}</b><small>${short(gated.reduce((a, o) => a + o.value, 0))} a year need a certification</small></div></div>`;
  if (fix.length) h += `<div class="ocard" style="border-color:color-mix(in srgb,var(--red) 45%,var(--os-bd))"><h2>Open audit findings</h2>${fix.map(c => `<p style="margin:0 0 6px;font-size:13px"><b>${esc(c.name)}</b>: close by ${dayY(A.credHold(c.id).fix)} or it lapses. <button class="obtn pri" data-os="crfix" data-v="${c.id}">Close findings (${short(A.fixCost(c))})</button></p>`).join('')}</div>`;
  h += top.length ? `<div class="crt-road">${top.map((r, i) => `<div class="crt-pick"><span class="n">PICK ${i + 1}</span><b>${esc(r.c.name)}</b><ul>${r.why.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <div class="crt-rd"><div><span>Readiness</span><b>${A.credReadiness(r.c).score}</b></div><span class="crt-bar ${band(A.credReadiness(r.c).score)}"><i style="width:${A.credReadiness(r.c).score}%"></i></span></div>
    <footer><span>${short(A.credCost(r.c))} · ${mos(A.credDays(r.c))}${r.block ? ` · <span style="color:var(--red)">${esc(r.block)}</span>` : ''}</span>${r.block ? '' : `<button class="obtn pri" data-os="crstart" data-v="${r.c.id}">Start</button>`}</footer></div>`).join('')}</div>` : `<div class="ocard"><p style="margin:0">Nothing you are ready for right now. The next steps are below.</p></div>`;
  h += gantt();
  const later = road.filter(r => r.block && !/cash/.test(r.block)).slice(0, 6);
  if (later.length) h += `<section class="ocard"><h2>Not ready yet</h2><table class="otbl"><thead><tr><th>Certification</th><th>What it takes</th><th class="num">Cost</th></tr></thead><tbody>${later.map(r => `<tr><td><b>${esc(r.c.short)}</b><small>${esc(r.why[0])}</small></td><td>${esc(r.block)}</td><td class="num">${short(r.c.cost)}</td></tr>`).join('')}</tbody></table></section>`;
  return h;
}
function sbView(w) {
  const S = G.S, rows = A.statusRows(), small = A.isSmall();
  let h = `<div class="ohero"><div><h1>Set-aside status</h1><p>Socioeconomic certifications decide which set-aside competitions you can enter. Most follow from who founded the company; HUBZone and EDWOSB can be applied for later. All of them need you to stay a small business.</p></div></div>`;
  h += `<div class="okpis"><div class="okpi"><span>Size</span><b>${small ? 'Small' : 'Other than small'}</b><small>3-year average receipts ${short(A.sizeReceipts())}</small></div><div class="okpi"><span>Qualifying owners</span><b>${pc(A.qualifyingShare())}</b><small>51% needed for 8(a), WOSB, SDVOSB</small></div><div class="okpi"><span>Staff in a HUBZone</span><b>${pc(A.hubShare())}</b><small>35% needed for HUBZone</small></div><div class="okpi"><span>Open set-asides you can bid</span><b>${S.opps.filter(o => !['F&O', 'Micro', 'Sub', 'Open'].includes(o.setAside) && A.eligibleSetAside(o.setAside)).length}</b><small>of ${S.opps.filter(o => !['F&O', 'Micro', 'Sub', 'Open'].includes(o.setAside)).length} in the pipeline</small></div></div>`;
  h += `<div class="crt-sb">${rows.map(r => `<div class="crt-s ${r.held ? 'has' : ''}"><header><b>${esc(r.full)}</b>${r.held ? '<i class="otag good">Certified</i>' : r.has ? '<i class="otag mid">Held, not usable</i>' : r.pending ? '<i class="otag mid">In review</i>' : '<i class="otag">Not held</i>'}</header><p>${esc(r.rule)}</p><p class="note">${esc(r.note)}</p>${r.risk ? `<p class="risk">${esc(r.risk)}</p>` : ''}
    <footer><span>${r.pending ? `Decision about ${dayY(r.pending)}` : r.held ? `${S.opps.filter(o => o.setAside === r.id).length} open ${r.id} set-aside${S.opps.filter(o => o.setAside === r.id).length === 1 ? '' : 's'} in your pipeline` : r.has ? 'Usable again if you become small' : r.canApply === null ? 'Set at founding' : r.canApply ? esc(r.canApply) : 'You qualify'}</span>${!r.held && r.canApply === '' && !r.pending ? `<button class="obtn pri" data-os="crapply" data-v="${esc(r.id)}">Apply to SBA</button>` : ''}</footer></div>`).join('')}</div>`;
  return h;
}
function staffView(w) {
  const S = G.S, cnt = A.staffCertCounts();
  let h = `<div class="ohero"><div><h1>Staff certifications</h1><p>Individual credentials your people hold. Evaluators count them on bigger bids. Some people arrive certified; you can sponsor exam prep for the rest.</p></div></div>`;
  for (const d of A.STAFF_CERTS) {
    const c = cnt[d.id], list = S.employees.filter(e => d.fns.includes(e.fn) && A.holdsStaffCert(e, d.id)), sp = A.sponsorable(d.id), pr = A.inPrep(d.id).length;
    h += `<section class="ocard"><h2>${esc(d.name)}: ${c.have} of ${c.of}</h2><p style="margin:0 0 8px;font-size:13px">${esc(d.who)}. ${esc(d.what)}</p>
      <div class="crt-rd" style="max-width:420px;margin-bottom:10px"><div><span>Share certified</span><b>${c.of ? pc(c.have / c.of) : 'n/a'}</b></div><span class="crt-bar ${c.of && c.have / c.of >= 0.3 ? 'hi' : 'mid'}"><i style="width:${c.of ? Math.round(c.have / c.of * 100) : 0}%"></i></span></div>
      ${list.length ? `<div class="crt-ppl">${list.slice(0, 24).map(e => `<span>${av(e.name)}${esc(e.name)}</span>`).join('')}${list.length > 24 ? `<span style="padding:2px 9px">and ${list.length - 24} more</span>` : ''}</div>` : '<p style="margin:0;font-size:13px;color:var(--os-mut)">Nobody yet.</p>'}
      <p style="margin:12px 0 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap">${sp.length ? `<button class="obtn pri" data-os="crsponsor" data-v="${d.id}">Sponsor ${sp.length} ${sp.length === 1 ? 'person' : 'people'} (${short(sp.length * d.cost)})</button>` : ''}<small style="color:var(--os-mut)">${pr ? `${pr} in exam prep now. ` : ''}${usd(d.cost)} each, about ${mos(d.days)}; most pass.</small></p></section>`;
  }
  const itil = A.credDef('itil');
  h += `<section class="ocard"><h2>ITIL practice</h2><p style="margin:0;font-size:13px">ITIL is earned as a company practice once your IT people are trained. ${A.hasCred('itil') ? 'You hold it.' : esc(A.credBlocker(itil) || 'You are ready to start it in Company certifications.')}</p></section>`;
  return h;
}
function gateView(w) {
  const S = G.S, list = [...S.opps.map(o => [o, false]), ...S.props.filter(p => !p.submitted).map(p => [p.opp, true])].filter(([o]) => A.credNeeds(o).length);
  let h = `<div class="ohero"><div><h1>Bids that need one</h1><p>Opportunities in your pipeline whose RFP requires a certification. You cannot submit without it.</p></div></div>`;
  if (!list.length) return h + `<div class="oempty" style="height:auto">${ic(IC.check)}<p>Nothing in your pipeline requires a certification right now.</p></div>`;
  h += `<section class="ocard"><table class="otbl"><thead><tr><th>Opportunity</th><th>Requires</th><th class="num">Per year</th><th>Status</th></tr></thead><tbody>${list.map(([o, inProp]) => { const g = A.credGate(o);
    return `<tr><td><b>${esc(o.title)}</b><small>${esc(A.buyer(o.office)?.short || o.agency)}${inProp ? ' · proposal in work' : ''} · due ${dayY(o.due)}</small></td><td>${A.credNeeds(o).map(id => `<i class="otag ${A.hasCred(id) ? 'good' : 'bad'}">${esc(A.credDef(id).short)}</i>`).join(' ')}</td><td class="num">${short(o.value)}</td><td>${g ? '<i class="otag bad">Blocked</i>' : '<i class="otag good">You qualify</i>'}</td></tr>`; }).join('')}</tbody></table></section>`;
  return h;
}

function certParts(w) {
  injectCss('os-certs-css', CSS);
  const S = G.S; if (!S) return { main: '' };
  if (w.tab && w.tab !== w._lt) { w.sub.tab = w.tab; w._lt = w.tab; }
  const tab = w.sub.tab || 'road', held = A.CREDS.filter(c => A.hasCred(c.id)).length, prep = A.CREDS.filter(c => A.credHold(c.id)?.status === 'prep').length;
  const gated = S.opps.filter(o => A.credGate(o)).length, fix = A.CREDS.filter(c => A.credHold(c.id)?.fix).length;
  const cnt = { all: held, gate: gated };
  const side = `<p class="oside-h">Certifications</p>${TABS.map(([k, l, g]) => `<button class="oside-i ${tab === k ? 'on' : ''}" data-os="crtab" data-v="${k}" aria-current="${tab === k}">${ic(g)}<span>${l}</span>${cnt[k] ? `<b class="ocnt">${cnt[k]}</b>` : ''}</button>`).join('')}
    <div class="oside-meter"><small>Held</small><b style="font:700 20px var(--serif)">${held} of ${A.CREDS.length}</b><span class="obar"><i style="width:${Math.round(held / A.CREDS.length * 100)}%"></i></span><small>${prep} in preparation${fix ? ` · <b style="color:var(--red)">${fix} with findings</b>` : ''}</small><small>Set-asides: <b style="color:var(--ink)">${esc(S.player.certs.filter(c => A.hasCert(c)).join(', ') || 'none')}</b></small></div>`;
  const main = `<div class="crt">${(tab === 'road' ? roadView : tab === 'all' ? allView : tab === 'sb' ? sbView : tab === 'staff' ? staffView : gateView)(w)}</div>`;
  const tool = `<span style="font-size:12.5px;color:var(--os-mut);white-space:nowrap">Upkeep ${short(A.credUpkeep())} a year${gated ? ` · <b style="color:var(--red)">${gated} bid${gated > 1 ? 's' : ''} blocked</b>` : ''}</span><span class="osp"></span><button class="obtn" data-os="open" data-v="itdesk">Security posture</button>`;
  return { side, tool, main, sub: prep ? `${prep} in prep` : '' };
}
function certCmd(w, c, v) {
  switch (c) {
    case 'crtab': w.sub.tab = v; w.sub.open = ''; w.scrollTop = true; return true;
    case 'crgrp': w.sub.grp = v; return true;
    case 'cropen': w.sub.open = w.sub.open === v ? '' : v; return true;
    case 'crstart': return run(A.startCred(v));
    case 'crmock': return run(A.mockAudit(v));
    case 'crfix': return run(A.fixFindings(v));
    case 'crdrop': return run(A.dropCred(v));
    case 'crapply': return run(A.applyStatus(v));
    case 'crsponsor': return run(A.sponsorStaffCert(v));
  }
  return false;
}
registerApp({ id: 'creds', name: 'Certifications', what: 'ISO, CMMI, CMMC, FedRAMP and set-aside status', glyph: GLYPH, c: ['#4b9a6e', '#2b6b48'], w: 1080, h: 740, grp: 'Company', render: certParts, cmd: certCmd,
  badge: () => { const S = G.S; if (!S) return { n: 0, hot: false }; const fix = A.CREDS.filter(c => A.credHold(c.id)?.fix).length; return { n: fix, hot: fix > 0 }; } });
void UI;
