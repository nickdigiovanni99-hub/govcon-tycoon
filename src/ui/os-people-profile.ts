// @ts-nocheck
// The employee profile: a resume and a staffing sell sheet in one. Shown under the person in People (Team, one
// person) and in the Staffing app. Resume facts come from the professional network profile (sim/network.ts) so the
// two always agree; skills show as hints, never the hidden number. Actions use data-pf="cmd|arg" and work in any
// window. Rules live in src/sim/clearance.ts, fcl.ts and staffmatrix.ts.
import * as A from '../api';
import { UI } from './hooks';
import { esc, ic, day, dayY, usd, av, injectCss } from './os-kit-web';
const { G } = A as any;

export const PF_CSS = `
.epf{display:flex;flex-direction:column;gap:14px;margin:14px 0}
.epf-card{background:var(--card);border:1px solid var(--os-bd);border-radius:12px;padding:14px 16px}
.epf-card h3{font:700 15px var(--serif);margin:0 0 10px;display:flex;align-items:center;gap:8px}
.epf-card h3 small{font-family:var(--sans,"Public Sans",sans-serif);font-weight:500;font-size:12px;color:var(--os-mut);margin-left:auto}
.epf-head{display:flex;gap:14px;align-items:flex-start}
.epf-head .oav{width:58px;height:58px;font-size:19px;flex:none}
.epf-head h2{font:700 20px var(--serif);margin:0}
.epf-head p{margin:2px 0 0;color:var(--os-mut);font-size:13px}
.epf-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.epf-acts{margin-left:auto;display:flex;flex-direction:column;gap:6px;align-items:flex-end}
.epf-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:12px}
.epf-kpis div{border:1px solid var(--os-bd);border-radius:10px;padding:8px 10px;min-width:0}
.epf-kpis span{display:block;font-size:11.5px;color:var(--os-mut);font-weight:600}
.epf-kpis b{display:block;font:700 18px/1.3 var(--serif);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.epf-kpis small{display:block;font-size:11.5px;color:var(--os-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.epf-cols{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:14px;align-items:start}
.epf-cols>div{display:flex;flex-direction:column;gap:14px;min-width:0}
.epf-jobs{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:9px}
.epf-jobs li{display:grid;grid-template-columns:86px minmax(0,1fr);gap:10px;font-size:13px}
.epf-jobs time{color:var(--os-mut);font-size:12px;white-space:nowrap}
.epf-jobs b{display:block;font-weight:650}.epf-jobs small{color:var(--os-mut);font-size:12px}
.epf-sk{display:flex;flex-wrap:wrap;gap:7px}
.epf-sk span{display:inline-flex;align-items:center;gap:7px;border:1px solid var(--os-bd);border-radius:8px;padding:4px 9px;font-size:12.5px}
.epf-sk i{display:inline-flex;gap:2px}.epf-sk i em{width:6px;height:6px;border-radius:50%;background:light-dark(#d9dfe8,#2b3a54)}.epf-sk i em.on{background:var(--os-acc)}
.epf-sk small{color:var(--os-mut);font-size:11.5px}
.epf-sub{font-size:12px;color:var(--os-mut);margin:8px 0 0}
.epf-dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:5px 12px;font-size:13px;margin:0}
.epf-dl dt{color:var(--os-mut)}.epf-dl dd{margin:0}
.epf-tl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0;margin:4px 0 10px;position:relative}
.epf-tl div{position:relative;padding-top:16px;font-size:12px}
.epf-tl div::before{content:'';position:absolute;left:0;right:0;top:5px;height:3px;background:light-dark(#e1e6ee,#26344c)}
.epf-tl div.done::before{background:var(--green)}
.epf-tl div i{position:absolute;left:0;top:0;width:13px;height:13px;border-radius:50%;background:var(--card);border:3px solid light-dark(#c9d1dc,#3a4a66)}
.epf-tl div.done i{border-color:var(--green);background:var(--green)}
.epf-tl b{display:block;font-weight:650}.epf-tl small{color:var(--os-mut)}
.epf-lc{display:flex;flex-direction:column;gap:6px}
.epf-lc>div{display:flex;justify-content:space-between;gap:10px;align-items:center;font-size:13px;padding:6px 0;border-bottom:1px solid var(--os-bd)}
.epf-lc>div:last-child{border:0}
.epf-lc small{display:block;color:var(--os-mut);font-size:12px}
.epf-gaps{margin:4px 0 0;padding-left:18px;font-size:12.5px;color:var(--os-mut)}
.epf-bar{height:7px;border-radius:4px;background:light-dark(#e3e8ef,#26344c);overflow:hidden;margin:4px 0}.epf-bar i{display:block;height:100%;background:var(--teal);border-radius:4px}
.epf-bar.bad i{background:var(--red)}.epf-bar.mid i{background:var(--amber)}.epf-bar.good i{background:var(--green)}
.epf-mor{display:flex;flex-direction:column;gap:3px;font-size:12.5px}.epf-mor div{display:flex;justify-content:space-between}.epf-mor .neg{color:var(--red)}.epf-mor .pos{color:var(--green)}
.epf-certs{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.epf-btn{border:1px solid var(--os-bd);background:var(--card);border-radius:8px;padding:5px 10px;font-size:12.5px;cursor:pointer;color:var(--ink);white-space:nowrap}
.epf-btn:hover:not(:disabled){border-color:var(--os-acc);background:var(--os-hov)}
.epf-btn.pri{background:var(--os-acc);border-color:var(--os-acc);color:#fff}.epf-btn:disabled{opacity:.5;cursor:default}
.epf-rep{font-size:12.5px;margin:0 0 6px}.epf-rep time{color:var(--os-mut);margin-right:6px}
@container (max-width: 760px){.epf-cols{grid-template-columns:minmax(0,1fr)}.epf-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width: 1100px){.epf-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
export const pfCss = () => injectCss('epf-css', PF_CSS);

const SK_NAME = ['Developing', 'Proficient', 'Advanced', 'Expert'];
/** A skill hint: the hidden number plus a per-skill wobble, bucketed. Never the number itself. */
function skillHint(e, s: string, i: number) {
  const w = (A.hs32(e.id + s, 5) % 3) - 1, v = Math.max(1, Math.min(10, e.skill + w - (i > 1 ? 1 : 0)));
  return v >= 9 ? 3 : v >= 7 ? 2 : v >= 5 ? 1 : 0;
}
const yr = (y: number | null) => y == null ? 'Now' : String(y);
const statusTag = (st: string) => ({ active: 'good', interim: 'mid', 'in process': 'mid', eligible: '', lapsed: 'bad', none: '' }[st] || '');
const btn = (cmd: string, arg: string, label: string, cls = '', dis = '') => `<button class="epf-btn ${cls}" data-pf="${cmd}|${esc(arg)}" ${dis ? `disabled data-tip="${esc(dis)}"` : ''}>${label}</button>`;

export function profileHTML(eid: string, inApp = false) {
  pfCss();
  const S = G.S, e = S.employees.find(x => x.id === eid); if (!e) return '<p class="epf-sub">They no longer work here.</p>';
  const p = A.netProfile('p:' + e.id), q = A.qualsOf(e), sec = A.secOf(e), st = A.clrStatus(e), lc = A.lcatsQualified(e), nx = A.nextLcat(e);
  const mk = A.marketPay(e.fn, e.level, e.clearance), ratio = e.salary / mk, mt = A.moraleTarget(e), tgt = Math.round(mt.clamped(0, 100));
  const ctr = e.assign.startsWith('c:') ? S.contracts.find(c => 'c:' + c.id === e.assign) : null;
  const seat = ctr ? A.seatMatch(ctr).find(m => m.e && m.e.id === e.id) : null;
  const where = ctr ? ctr.title : e.assign === 'bench' ? 'On the bench' : (A.WORKSTREAMS[e.assign]?.name || e.assign) + ' team';
  const tags = [`<i class="otag ${statusTag(st)}">${esc(A.clrLabel(e))}</i>`, lc[0] ? `<i class="otag">${esc(lc[0].name)}</i>` : '', e.hub ? '<i class="otag">HUBZone</i>' : '', e.cof ? '<i class="otag">Co-founder</i>' : ''].join('');
  const head = `<div class="epf-card"><div class="epf-head">${av(e.name)}<div style="min-width:0"><h2>${esc(e.name)}</h2><p>${esc(A.titleOf(e))} · ${esc(A.LEVEL_TAG[e.level] || e.level)} · ${esc(q.loc)}</p><p>${esc(where)}${seat ? ` · seat: ${esc(seat.seat.lcat.name)}` : ''}</p><div class="epf-tags">${tags}</div></div>
    <div class="epf-acts">${inApp ? '' : btn('open', e.id, 'Open in Staffing')}<button class="epf-btn" data-os="open" data-v="web:rolodeck.web/p/p:${e.id}">Network profile</button></div></div>
    <div class="epf-kpis"><div><span>Experience</span><b>${q.years} years</b><small>${esc(q.degree || EDU)}</small></div><div><span>Salary</span><b>${usd(e.salary)}</b><small>${Math.round(ratio * 100)}% of market (${usd(mk)})</small></div>
      <div><span>Morale</span><b>${Math.round(e.morale)}</b><small>${tgt > e.morale + 1 ? `rising toward ${tgt}` : tgt < e.morale - 1 ? `falling toward ${tgt}` : 'steady'}</small></div><div><span>Labor categories</span><b>${lc.length}</b><small>${lc.length ? esc(lc[0].name) : 'None yet'}</small></div></div></div>`;
  // resume
  const jobs = (p?.jobs || []).slice(0, 6).map(j => `<li><time>${j.from}–${yr(j.to)}</time><span><b>${esc(j.title)}</b><small>${esc(j.org)}</small></span></li>`).join('');
  const sks = (p?.skills || []).map((s, i) => { const h = skillHint(e, s, i); return `<span>${esc(s)}<i aria-label="${SK_NAME[h]}">${[0, 1, 2, 3].map(k => `<em class="${k <= h ? 'on' : ''}"></em>`).join('')}</i><small>${SK_NAME[h]}</small></span>`; }).join('');
  const certNow = e.certT ? `<p class="epf-sub">Studying for the ${esc(e.certT.name)}: exam around ${day(e.certT.done)}.</p>` : '';
  const certOpts = A.certOptions(e).filter(c => !e.certT || e.certT.name !== c);
  const resume = `<div class="epf-card"><h3>Resume<small>${q.years} years of experience</small></h3><ul class="epf-jobs">${jobs}</ul>
    <h3 style="margin-top:14px">Education</h3><p style="margin:0;font-size:13px"><b>${esc(q.degree || 'High school diploma')}</b>${q.school ? `<br><small style="color:var(--os-mut)">${esc(q.school)}</small>` : ''}</p>
    <h3 style="margin-top:14px">Certifications</h3>${q.certs.length ? `<div class="epf-certs">${q.certs.map(c => `<i class="otag good">${esc(c)}</i>`).join('')}</div>` : '<p class="epf-sub" style="margin:0">None on file.</p>'}${certNow}
    ${certOpts.length && !e.certT ? `<div class="epf-certs">${certOpts.slice(0, 3).map(c => btn('cert', e.id + '|' + c, `Pay for ${esc(c)} (${usd(A.CERT_COST)})`, '', S.cash < A.CERT_COST ? 'Not enough cash' : '')).join('')}</div>` : ''}
    <h3 style="margin-top:14px">Skills<small>From endorsements and your managers</small></h3><div class="epf-sk">${sks}</div></div>`;
  // past contracts and performance
  const sts = A.stints(e).slice().reverse();
  const tal = (S.wt || {})[e.id] || {}, perf = Object.entries(tal).filter(([k, v]) => A.FUDGE_NAME[k] && v).map(([k, v]) => `${v} ${A.FUDGE_NAME[k]}`);
  const wk = A.personWeeks ? A.personWeeks(e.id).slice(0, 2) : [];
  const hist = `<div class="epf-card"><h3>Here at ${esc(S.player.company)}<small>Since ${dayY(e.hiredDay || 1)}</small></h3>
    ${sts.length ? `<ul class="epf-jobs">${sts.slice(0, 6).map(s => `<li><time>${day(s.from)}${s.to ? '' : ''}</time><span><b>${esc(s.title)}</b><small>${s.to ? `Until ${day(s.to)}` : 'Current'}${s.cpars ? ` · CPARS ${s.cpars.toFixed(1)}` : (() => { const c = S.contracts.find(k => k.id === s.id); return c && c.cpars.length ? ` · CPARS ${c.avgCpars.toFixed(1)} so far` : ''; })()}</small></span></li>`).join('')}</ul>` : `<p class="epf-sub" style="margin:0">No contract work here yet.</p>`}
    ${perf.length ? `<h3 style="margin-top:14px">Track record</h3><p style="margin:0;font-size:13px">${esc(perf.slice(0, 5).join(', '))}.</p>` : ''}
    ${wk.length ? `<h3 style="margin-top:14px">Latest reports</h3>${wk.map(w => `<p class="epf-rep"><time>${day(w.d)}</time>${esc(w.rep.lines.slice(0, 2).join(' '))}</p>`).join('')}` : ''}</div>`;
  // clearance
  const pend = sec.p, T = pend ? [[pend.start, 'Opened'], [pend.iday, pend.int ? 'Interim granted' : 'Interim expected'], [pend.fday, 'Final expected']] : null;
  const sponsor = pend ? (pend.by === 'fcl' ? 'your facility clearance' : (S.contracts.find(c => 'c:' + c.id === pend.by)?.title || 'a contract')) : '';
  const fclOk = A.fclGranted(), canF = fclOk && !pend && A.clrRank(A.effLevel(e)) < A.clrRank(A.fclLevel());
  const clr = `<div class="epf-card"><h3>Clearance<small>${esc(st === 'none' ? 'None' : st[0].toUpperCase() + st.slice(1))}</small></h3>
    ${T ? `<div class="epf-tl">${T.map(([d, l], i) => `<div class="${S.day >= d ? 'done' : ''}"><i></i><b>${l}</b><small>${S.day >= d ? day(d) : `around ${dayY(d)}`}</small></div>`).join('')}</div>` : ''}
    <dl class="epf-dl"><dt>Holds</dt><dd>${sec.l === 'none' ? 'No clearance' : `${A.CLR_NAME[sec.l]} (${sec.hs})`}</dd>${pend ? `<dt>In process</dt><dd>${A.CLR_NAME[pend.t]}, sponsored by ${esc(sponsor)}</dd>` : ''}
    ${sec.hs === 'eligible' && sec.out != null ? `<dt>Out of access</dt><dd>Since ${day(sec.out)}. Lapses around ${dayY(sec.out + A.LAPSE_DAYS)} unless they return to cleared work${fclOk ? '' : ' or you hold a facility clearance'}.</dd>` : ''}
    ${sec.hs === 'active' && sec.pr ? `<dt>Reinvestigation</dt><dd>Due ${dayY(sec.pr)}${A.hasFso() || fclOk ? '; your security staff will file it' : '; nobody on staff files it, so it may lapse'}</dd>` : ''}
    ${sec.den && S.day - sec.den < 365 ? `<dt>Denied</dt><dd>${day(sec.den)}. They can be sponsored again a year later.</dd>` : ''}</dl>
    ${(sec.hist || []).length ? `<p class="epf-sub">${(sec.hist || []).slice(-3).reverse().map(h => `${day(h.d)}: ${esc(h.t)}`).join(' · ')}</p>` : ''}
    ${canF ? `<p style="margin:10px 0 0">${btn('fsponsor', e.id, `Sponsor for ${A.CLR_NAME[A.fclLevel()]} under your facility clearance`, 'pri')}</p>` : !pend && st !== 'active' && st !== 'interim' ? '<p class="epf-sub">Only a cleared contract they work on, or your facility clearance, can sponsor a clearance.</p>' : ''}</div>`;
  // labor categories
  const lcs = `<div class="epf-card"><h3>Labor categories<small>From their resume</small></h3><div class="epf-lc">${lc.slice(0, 5).map(l => `<div><span><b>${esc(l.name)}</b><small>${l.years}+ years, ${esc(A.EDU_NAME[l.edu].toLowerCase())}${l.certs.length ? ', ' + esc(l.certs.join(' or ')) : ''}</small></span>${l.fn === e.fn ? '<i class="otag good">Qualified</i>' : '<i class="otag">Second skill</i>'}</div>`).join('') || '<p class="epf-sub" style="margin:0">Does not meet any labor category yet.</p>'}</div>
    ${nx ? `<p class="epf-sub"><b style="color:var(--ink)">Next: ${esc(nx.l.name)}.</b> Missing:</p><ul class="epf-gaps">${nx.gaps.map(g => `<li>${esc(g)}</li>`).join('')}</ul>` : ''}</div>`;
  // morale and pay
  const parts = mt.parts.filter(x => x.kind === 'add' && Math.abs(x.value) >= 1).sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).slice(0, 5);
  const mor = `<div class="epf-card"><h3>Morale and pay<small>${Math.round(e.morale)} of 100</small></h3><div class="epf-bar ${e.morale < 40 ? 'bad' : e.morale < 60 ? 'mid' : 'good'}"><i style="width:${e.morale}%"></i></div>
    <div class="epf-mor">${parts.map(x => `<div><span>${esc(x.label)}</span><b class="${x.value < 0 ? 'neg' : 'pos'}">${x.value > 0 ? '+' : ''}${Math.round(x.value)}</b></div>`).join('')}</div>
    <p class="epf-sub">Market pay for a ${esc(A.LEVEL_TAG[e.level] || e.level).toLowerCase()} ${esc(A.FUNCTIONS[e.fn].noun.toLowerCase())}${e.clearance !== 'None' ? ` with ${esc(e.clearance)}` : ''}: ${usd(mk)}.${ratio < 0.92 ? ' Underpaid: a recruiter will call them.' : ''}</p></div>`;
  return `<div class="epf" data-epf-eid="${e.id}">${head}<div class="epf-cols"><div>${resume}${hist}</div><div>${clr}${lcs}${mor}</div></div></div>`;
}
const EDU = 'High school';

// actions from any window
if (typeof document !== 'undefined') document.addEventListener('click', ev => {
  const t = (ev.target as HTMLElement).closest?.('[data-pf]') as HTMLElement; if (!t || (t as any).disabled) return;
  const [cmd, a, b] = t.dataset.pf.split('|'); ev.preventDefault(); ev.stopPropagation();
  let r = '';
  if (cmd === 'open') { UI.osOpen('staffing', { sub: { tab: 'people', eid: a } }); return; }
  if (cmd === 'cert') r = A.sponsorCert(a, b);
  if (cmd === 'fsponsor') r = A.sponsorFor(a, 'fcl');
  if (r) A.toast(r, 'bad');
  UI.afterAction();
});
UI.personProfile = (eid: string) => profileHTML(eid);
