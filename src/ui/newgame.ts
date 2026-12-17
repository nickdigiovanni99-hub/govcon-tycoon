// @ts-nocheck
// New game, step 3 (home city, set-asides, co-founders, sandbox, live difficulty) and the closing screen after
// you sell the company, which leads into the next company with your legacy. The rules live in sim/setup.ts,
// sim/exit.ts and sim/legacy.ts. main.ts owns steps 1 and 2 and calls openStart().
import * as A from '../api';
import { portrait as spritePortrait, onSpritesReady } from './sprites';
import { confetti } from './minigames';
import { sfx } from './audio';
const { G, money, moneyShort } = A;
const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = x => Math.round(x * 100) + '%';

let H = null; // hooks from main.ts
const NG = { base: null, legacy: false, city: 'dc', cofs: [], cands: [], seed: 0, sandbox: { ...A.SANDBOX_DEFAULT }, certs: null };
export function initNewGame(h) {
  H = h;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  $('#ngBack').onclick = () => H.back();
  $('#ngGo').onclick = start;
  $('#s-start').addEventListener('click', onClick);
  $('#s-start').addEventListener('change', e => { if (e.target.closest('#certOpts')) renderSide(); });
}

// ---------- step 3 ----------
export function openStart(base, legacy) {
  NG.base = base; NG.legacy = !!legacy;
  if (!NG.seed || NG.bgWas !== base.bg) { NG.seed = (Math.random() * 1e9) >>> 0; NG.cands = A.genCofCands(NG.seed, 6); NG.cofs = []; }
  NG.bgWas = base.bg;
  const L = legacy && A.legacy();
  $('#certOpts').innerHTML = A.CERTS.map(c => `<label class="cert"><input type="checkbox" value="${c.id}" ${(NG.certs ? NG.certs.includes(c.id) : c.id === 'SDVOSB' && base.bg === 'military') ? 'checked' : ''}><span><b>${c.full}</b>${c.rule}</span></label>`).join('');
  $('#s-start .step').textContent = legacy ? 'Your next company' : 'Step 3 of 3';
  $('#ngSub').textContent = legacy ? `${base.company}: pick where it starts and who builds it with you. Your money, contacts and fame come along.` : 'Pick a home city, the set-asides you qualify for, and who starts the company with you.';
  $('#ngLegacy').innerHTML = L ? legacyBanner(L) : '';
  H.showScreen('s-start'); render(); $('#s-start').scrollTop = 0;
}
function legacyBanner(L) {
  const c = L.carry, nc = L.nonCompete, warm = Object.values(c.rel).filter(v => v > 10).length, last = L.companies[L.companies.length - 1];
  return `<section class="ng-legacy"><div><small>Founder legacy · company ${L.companies.length + 1}</small><h2>You sold ${esc(last.company)} to ${esc(last.buyer)} for ${moneyShort(last.price)}</h2>
    <p>Your share, ${money(c.proceeds)}, becomes the new company's starting capital. ${warm} buying offices and ${Object.keys(c.prel).length} partners still take your calls, at a cooler level than before. Fame: ${L.fame} (${A.fameLevel(L.fame)}).</p>
    ${nc && nc.agencies.length ? `<p class="nc">Non-compete: for ${nc.years} years you cannot bid against ${esc(nc.buyer)} at ${nc.agencies.map(a => esc(A.AGENCIES.find(x => x.id === a)?.name || a)).join(', ')}.</p>` : ''}</div></section>`;
}
const picks = () => ({ bg: NG.base.bg, city: NG.city, certs: [...document.querySelectorAll('#certOpts input:checked')].map(i => i.value), cofs: NG.cofs, sandbox: NG.sandbox, legacy: NG.legacy });
function render() { renderCity(); renderCof(); renderBox(); renderSide(); }

function bar(v, good = true) { return `<i class="ng-bar ${good ? '' : 'inv'}"><b style="width:${Math.round(v * 100)}%"></b></i>`; }
function renderCity() {
  const rows = A.START_CITIES.map(id => {
    const c = A.cityOf(id), cs = A.CITY_START[id], local = A.localBuyers(id).length;
    return `<button class="ng-city ${NG.city === id ? 'on' : ''}" data-ng="city" data-v="${id}">
      <span class="t"><b>${esc(id === 'dc' ? 'Washington, D.C.' : c.name)}</b><em class="d${cs.diff === 0 ? 0 : cs.diff <= 3 ? 1 : cs.diff <= 5 ? 2 : 3}">${cs.diff === 0 ? 'Easiest' : cs.diff <= 3 ? 'Harder' : cs.diff <= 5 ? 'Hard' : 'Hardest'}</em></span>
      <small>${esc(cs.note)}</small>
      <span class="m"><span>Customers ${bar(cs.access)}</span><span>Talent ${bar(cs.talent)}</span><span>Living cost ${bar(Math.min(1, cs.col / 1.4), false)}</span></span>
      <small class="f">${id === 'dc' ? 'Every headquarters buyer' : `${local} local buyer${local === 1 ? '' : 's'} · ${c.fare ? `${money(c.fare)} flight` : 'a two-hour drive'} to D.C.`}</small></button>`;
  }).join('');
  $('#ngCity').innerHTML = `<section class="ng-sec"><h2>Home city</h2><p class="sub">You live and work from home here. D.C. is easiest: every headquarters buyer is a drive away. Anywhere else, local buyers know you and D.C. buyers see you less until you lease an office.</p><div class="ng-cities">${rows}</div></section>`;
}
function cofCard(c, on) {
  const p = A.PERS[c.pers], B = A.BACKGROUNDS.find(b => b.id === c.bg), fn = A.FUNCTIONS[c.fn];
  return `<div class="ng-cf ${on ? 'on' : ''}"><canvas width="64" height="64" data-cf="${c.id}"></canvas><div class="b">
    <b>${esc(c.name)}</b><small>${esc(B ? B.name : c.bg)} · ${esc(fn.name)} · skill ${c.skill}</small>
    <p>${esc(c.story)}</p>
    <span class="tags"><i class="p-${c.pers}" title="${esc(p.text)}">${p.name}</i>${c.clearance !== 'None' ? `<i>${c.clearance}</i>` : ''}${c.prime ? `<i>Knows ${esc(c.prime)}</i>` : ''}</span>
    <span class="deal"><span>Brings <b>${c.capital ? moneyShort(c.capital) : 'no cash'}</b></span><span>Wants <b>${pct(c.equity)}</b></span></span></div>
    <button class="btn sm ${on ? '' : 'pri'}" data-ng="cof" data-v="${c.id}">${on ? 'Remove' : 'Add'}</button></div>`;
}
function renderCof() {
  const eq = NG.cofs.reduce((a, c) => a + c.equity, 0), mine = 1 - eq;
  $('#ngCof').innerHTML = `<section class="ng-sec"><h2>Co-founders <small>${NG.cofs.length ? `${NG.cofs.length} of 3` : 'optional'}</small></h2>
    <p class="sub">Start solo, or bring up to three. A co-founder works as a senior leader in their field, puts in their own cash, works for equity until revenue arrives and a reduced salary until the company can pay, and owns a share of every dollar when you sell. They also have opinions.</p>
    <div class="ng-own"><span style="width:${mine * 100}%" class="you">You ${pct(mine)}</span>${NG.cofs.map(c => `<span style="width:${c.equity * 100}%">${esc(c.name.split(' ')[0])} ${pct(c.equity)}</span>`).join('')}</div>
    <div class="ng-cfs">${NG.cands.map(c => cofCard(c, NG.cofs.includes(c))).join('')}</div>
    <p><button class="btn sm" data-ng="deal">Meet other candidates</button></p></section>`;
  paintFaces();
}
function paintFaces() { document.querySelectorAll('#ngCof canvas[data-cf]').forEach(cv => { const c = NG.cands.find(x => x.id === cv.dataset.cf); if (c) spritePortrait(cv, c.look, { bg: '#e6ebf1' }); }); }
onSpritesReady(() => { if ($('#s-start') && !$('#s-start').hidden) paintFaces(); });
function renderBox() {
  $('#ngBox').innerHTML = `<section class="ng-sec"><h2>Sandbox</h2><p class="sub">Optional. Tune how the world treats you; the difficulty rating follows.</p>
    <div class="ng-sb">${A.SANDBOX_OPTS.map(o => `<div><span><b>${o.name}</b><small>${o.what}</small></span><div class="seg small">${o.opts.map(([k, n]) => `<button type="button" class="${NG.sandbox[o.k] === k ? 'on' : ''}" data-ng="sb" data-k="${o.k}" data-v="${k}">${n}</button>`).join('')}</div></div>`).join('')}</div></section>`;
}
function renderSide() {
  const p = picks(), d = A.difficulty(p), bg = A.BACKGROUNDS.find(b => b.id === p.bg), cs = A.CITY_START[p.city];
  const L = NG.legacy && A.legacy();
  const cash = (L ? Math.max(10000, L.carry.proceeds) : bg.cash) + Math.round((1 - cs.col) * 20000) + p.cofs.reduce((a, c) => a + c.capital, 0);
  const eq = p.cofs.reduce((a, c) => a + c.equity, 0);
  $('#ngSide').innerHTML = `<div class="ng-rate d${Math.ceil(d.score / 2.5)}"><small>Difficulty</small><b>${d.score}<em>/10</em></b><span>${d.label}</span><i><b style="width:${d.score * 10}%"></b></i></div>
    <ul class="ng-parts">${d.parts.map(([t, v]) => `<li><span>${esc(t)}</span><b class="${v > 0 ? 'up' : v < 0 ? 'dn' : ''}">${v > 0 ? '+' : ''}${Math.round(v * 10) / 10}</b></li>`).join('')}</ul>
    <dl class="ng-sum"><div><dt>Company</dt><dd>${esc(NG.base.company)}</dd></div><div><dt>Founder</dt><dd>${esc(NG.base.name)}, ${esc(bg.name.toLowerCase())}</dd></div>
      <div><dt>Home</dt><dd>${esc(A.cityOf(p.city).name)}</dd></div><div><dt>Cash in the bank</dt><dd>${money(cash)}</dd></div>
      <div><dt>You own</dt><dd>${pct(1 - eq)}</dd></div><div><dt>Set-asides</dt><dd>${p.certs.length ? esc(p.certs.join(', ')) : 'None'}</dd></div></dl>
    <button class="btn gold big" data-ng="go">Start the company</button>`;
}
function onClick(e) {
  const b = e.target.closest('[data-ng]'); if (!b) return;
  const k = b.dataset.ng, v = b.dataset.v;
  if (k === 'city') { NG.city = v; sfx && sfx('click'); renderCity(); renderSide(); }
  else if (k === 'cof') {
    const c = NG.cands.find(x => x.id === v); if (!c) return;
    if (NG.cofs.includes(c)) NG.cofs = NG.cofs.filter(x => x !== c);
    else if (NG.cofs.length >= 3) H.toast('Three co-founders is the most a cap table can take.', 'bad');
    else if (NG.cofs.reduce((a, x) => a + x.equity, 0) + c.equity > 0.6) H.toast('You would own less than 40% of your own company. Remove someone first.', 'bad');
    else NG.cofs = [...NG.cofs, c];
    renderCof(); renderSide();
  } else if (k === 'deal') { NG.seed = (NG.seed * 7 + 13) >>> 0; const keep = NG.cofs; NG.cands = [...keep, ...A.genCofCands(NG.seed, 6 - keep.length, keep.map(c => c.bg))]; renderCof(); }
  else if (k === 'sb') { NG.sandbox = { ...NG.sandbox, [b.dataset.k]: v }; renderBox(); renderSide(); }
  else if (k === 'go') start();
}
function start() {
  const p = picks(), d = A.difficulty(p), opts = { city: p.city, cofs: p.cofs.map(c => JSON.parse(JSON.stringify(c))), sandbox: p.sandbox, rating: d.score, label: d.label };
  NG.certs = null; NG.seed = 0;
  if (NG.legacy) {
    const old = G.S; if (!old?.legacy?.carry) { H.toast('Nothing to carry over.', 'bad'); return; }
    H.launchNew(() => A.nextCompany({ company: NG.base.company, look: NG.base.look, certs: p.certs }, opts));
  } else H.launchNew(() => A.newGame(NG.base.bg, { name: NG.base.name, company: NG.base.company, look: NG.base.look, certs: p.certs }, undefined, opts));
  NG.city = 'dc'; NG.cofs = []; NG.sandbox = { ...A.SANDBOX_DEFAULT };
}

// ---------- the closing moment after a sale ----------
export function showClosing() {
  const S = G.S, x = S && S.sold; if (!x) return;
  let el = $('#exitClose'); if (!el) { el = document.createElement('div'); el.id = 'exitClose'; document.body.appendChild(el); }
  const L = A.legacy(), rec = L?.companies?.[L.companies.length - 1];
  const stat = (n, t) => `<div><b>${n}</b><small>${t}</small></div>`;
  el.innerHTML = `<div class="xc-box" role="dialog" aria-label="Company sold">
    <small class="xc-k">${x.kind === 'merge' ? 'Merger closed' : 'Sale closed'} · ${esc(A.dateLabel(x.day, { month: 'long', day: 'numeric', year: 'numeric' }))}</small>
    <h1>${esc(x.company)} ${x.kind === 'merge' ? 'merged into' : 'is now part of'} ${esc(x.buyer)}</h1>
    <p class="xc-lead">${x.years} years from a kitchen table to a ${moneyShort(x.price)} exit.</p>
    <div class="xc-stats">${stat(moneyShort(x.price), 'Headline price')}${stat(moneyShort(x.peakRev), 'Peak yearly revenue')}${stat(x.wins, `Wins in ${x.bids} bids`)}${stat(x.heads, `People at close (${x.hires} hired)`)}${stat(x.ttm ? (x.price / x.ttm).toFixed(2) + 'x' : '-', 'Price to yearly revenue')}</div>
    <div class="xc-cols"><section><h3>The deal</h3><ul>
      <li><span>Cash at close</span><b>${money(x.cashAtClose)}</b></li>
      <li><span>Earnout (target ${moneyShort(x.earnTarget)} next year)</span><b>${money(x.earnPaid)} of ${money(x.earnout)}</b></li>
      ${x.fee ? `<li><span>Banker's success fee</span><b>-${money(x.fee)}</b></li>` : ''}
      <li><span>Retention: ${x.retain.length ? esc(x.retain.join(', ')) : 'key staff'}</span><b>${x.retention} months</b></li>
      <li><span>Non-compete${x.agencies.length ? ` at ${esc(x.agencies.map(a => A.AGENCIES.find(z => z.id === a)?.name || a).join(', '))}` : ''}</span><b>${x.nonCompete} years</b></li></ul></section>
      <section><h3>Who gets what</h3><ul>${x.payouts.map(p => `<li class="${p.kind}"><span>${esc(p.who)} · ${pct(p.share)}</span><b>${money(p.amt)}</b></li>`).join('')}
        <li class="tot"><span>Paid to owners, after fees</span><b>${money(x.gross)}</b></li></ul>
        <p class="xc-note">Your share of the cash at close becomes the starting capital of your next company.${x.earnMine ? ` Your ${money(x.earnMine)} of the earnout arrives in four quarterly payments to your personal account.` : ''} ${x.retain.length ? `${esc(x.retain.join(', '))} stay${x.retain.length === 1 ? 's' : ''} on with ${esc(x.buyer)} under the retention terms.` : `Your staff go to ${esc(x.buyer)} with the contracts.`}</p></section></div>
    ${rec ? `<section class="xc-lessons"><h3>What you take with you</h3><ul>${rec.lesson.map(l => `<li>${esc(l)}</li>`).join('')}</ul></section>` : ''}
    <p class="xc-carry">Contacts, reputation and fame carry over. Contracts, staff, certifications and clearances stay with ${esc(x.buyer)}. Fame now ${L?.fame || 0}: ${esc(A.fameLevel(L?.fame || 0))}.</p>
    <div class="xc-acts"><button class="btn gold big" id="xcNext">Start your next company with ${moneyShort(x.proceedsClose ?? x.proceeds)}</button><button class="btn ghost" id="xcTitle">Back to the title screen</button></div></div>`;
  el.hidden = false; sfx('win'); setTimeout(() => confetti(el.querySelector('.xc-box'), 120), 200);
  el.querySelector('#xcNext').onclick = () => {
    if (!confirm(`Start your next company? ${S.player.company} is closed and its save is replaced by the new company. Its summary stays in your Legacy record.`)) return;
    el.hidden = true; H.openNextCompany();
  };
  el.querySelector('#xcTitle').onclick = () => { el.hidden = true; A.save(); H.title(); };
}

const CSS = `
#bgCards .bgmore{grid-column:1/-1;font:700 18px var(--serif);margin:10px 0 -4px;color:var(--mut)}
.bgcard.small{padding:14px 16px}.bgcard.small h3{font-size:18px}.bgcard.small .blurb{font-size:13.5px}.bgcard.small dd{font-size:16px}
.bgcard .weak{margin:6px 0 0;font-size:13px;color:var(--red);font-weight:600}
.ng{max-width:1240px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:22px;align-items:start}
@media(max-width:980px){.ng{grid-template-columns:minmax(0,1fr)}.ng-side{position:static!important}}
.ng-main{display:flex;flex-direction:column;gap:18px;min-width:0}
.ng-sec{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:18px 20px}
.ng-sec h2{font:700 20px var(--serif);margin:0 0 2px;display:flex;align-items:baseline;gap:10px}.ng-sec h2 small{font:600 13px system-ui,sans-serif;color:var(--mut)}
.ng-sec>.sub{margin:0 0 12px;max-width:78ch}
.ng-cities{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:10px}
.ng-city{text-align:left;border:1px solid var(--line);background:var(--paper);border-radius:11px;padding:11px 12px;display:flex;flex-direction:column;gap:6px;color:var(--ink);min-height:0}
.ng-city:hover{border-color:var(--blue)}.ng-city.on{border-color:var(--gold);box-shadow:inset 0 0 0 2px var(--gold);background:var(--card)}
.ng-city .t{display:flex;justify-content:space-between;align-items:baseline;gap:6px}.ng-city .t b{font:700 15.5px var(--serif)}
.ng-city em{font-style:normal;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;padding:1px 7px;border-radius:9px;white-space:nowrap}
.ng-city em.d0{background:color-mix(in srgb,var(--green) 16%,transparent);color:var(--green)}.ng-city em.d1{background:color-mix(in srgb,var(--blue) 14%,transparent);color:var(--blue)}
.ng-city em.d2{background:color-mix(in srgb,var(--amber) 18%,transparent);color:var(--amber)}.ng-city em.d3{background:color-mix(in srgb,var(--red) 15%,transparent);color:var(--red)}
.ng-city small{font-size:12.5px;color:var(--mut);line-height:1.38}.ng-city small.f{color:var(--ink);font-weight:600;font-size:12px}
.ng-city .m{display:grid;gap:3px;font-size:11.5px;color:var(--mut)}.ng-city .m>span{display:grid;grid-template-columns:66px 1fr;align-items:center}
.ng-bar{display:block;height:5px;border-radius:3px;background:color-mix(in srgb,var(--ink) 10%,transparent);overflow:hidden}.ng-bar b{display:block;height:100%;background:var(--green);border-radius:3px}.ng-bar.inv b{background:var(--amber)}
.ng-own{display:flex;height:26px;border-radius:7px;overflow:hidden;margin:0 0 12px;font-size:12px;font-weight:700;color:#fff}
.ng-own span{display:flex;align-items:center;padding:0 8px;white-space:nowrap;overflow:hidden;background:#5a86c9;border-left:2px solid var(--card)}.ng-own span.you{background:var(--navy);border:0}
.ng-own span:nth-child(3){background:#2f9e8f}.ng-own span:nth-child(4){background:#b0832a}
.ng-cfs{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:10px}
.ng-cf{display:grid;grid-template-columns:64px minmax(0,1fr) auto;gap:12px;align-items:start;border:1px solid var(--line);border-radius:11px;padding:11px;background:var(--paper)}
.ng-cf.on{border-color:var(--gold);box-shadow:inset 0 0 0 2px var(--gold);background:var(--card)}
.ng-cf canvas{width:64px;height:64px;border-radius:50%}
.ng-cf .b{display:flex;flex-direction:column;gap:3px;min-width:0}.ng-cf b{font-size:14.5px}.ng-cf small{color:var(--mut);font-size:12px}
.ng-cf p{margin:2px 0;font-size:12.5px;line-height:1.4}
.ng-cf .tags{display:flex;flex-wrap:wrap;gap:4px}.ng-cf .tags i{font-style:normal;font-size:11px;font-weight:700;padding:1px 7px;border-radius:9px;background:color-mix(in srgb,var(--ink) 8%,transparent)}
.ng-cf .tags i.p-cautious{background:color-mix(in srgb,var(--blue) 15%,transparent);color:var(--blue)}.ng-cf .tags i.p-bold{background:color-mix(in srgb,var(--red) 14%,transparent);color:var(--red)}
.ng-cf .tags i.p-steady{background:color-mix(in srgb,var(--green) 15%,transparent);color:var(--green)}.ng-cf .tags i.p-restless{background:color-mix(in srgb,var(--amber) 18%,transparent);color:var(--amber)}
.ng-cf .deal{display:flex;gap:14px;font-size:12.5px;color:var(--mut);margin-top:2px}.ng-cf .deal b{color:var(--ink)}
.ng-sb{display:grid;gap:10px}.ng-sb>div{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:10px}
.ng-sb>div:first-child{border-top:0;padding-top:0}.ng-sb span b{display:block;font-size:14px}.ng-sb span small{color:var(--mut);font-size:12.5px}
.ng-sb .seg{display:flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}.ng-sb .seg button{border:0;background:var(--paper);padding:6px 13px;font-size:13px;font-weight:600;color:var(--ink);border-left:1px solid var(--line)}
.ng-sb .seg button:first-child{border-left:0}.ng-sb .seg button.on{background:var(--navy);color:#fff}
.ng-side{position:sticky;top:0;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:18px;display:flex;flex-direction:column;gap:14px}
.ng-rate{display:grid;grid-template-columns:auto 1fr;align-items:end;gap:2px 12px}.ng-rate small{grid-column:1/-1;font-size:12px;font-weight:700;color:var(--mut);text-transform:uppercase;letter-spacing:.05em}
.ng-rate>b{font:700 46px/1 var(--serif)}.ng-rate>b em{font-style:normal;font-size:18px;color:var(--mut)}.ng-rate>span{font:700 18px var(--serif);padding-bottom:6px}
.ng-rate>i{grid-column:1/-1;height:8px;border-radius:4px;background:color-mix(in srgb,var(--ink) 10%,transparent);overflow:hidden;margin-top:6px}.ng-rate>i b{display:block;height:100%;border-radius:4px;background:var(--green);transition:width .25s}
.ng-rate.d2>i b{background:var(--blue)}.ng-rate.d3>i b{background:var(--amber)}.ng-rate.d4>i b{background:var(--red)}
.ng-parts{list-style:none;margin:0;padding:0;display:grid;gap:4px;font-size:12.5px}.ng-parts li{display:flex;justify-content:space-between;gap:8px}.ng-parts span{color:var(--mut)}
.ng-parts b.up{color:var(--red)}.ng-parts b.dn{color:var(--green)}
.ng-sum{margin:0;display:grid;gap:6px;border-top:1px solid var(--line);padding-top:12px}.ng-sum div{display:flex;justify-content:space-between;gap:10px;font-size:13px}.ng-sum dt{color:var(--mut)}.ng-sum dd{margin:0;font-weight:700;text-align:right;min-width:0;overflow-wrap:anywhere}
.btn.big{font-size:16px;padding:11px 22px;min-height:46px}
.ng-legacy{background:linear-gradient(120deg,var(--navy),#24406e);color:#fff;border-radius:14px;padding:18px 22px}.ng-legacy small{color:#f0c95a;font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:.05em}
.ng-legacy h2{font:700 22px var(--serif);margin:4px 0 6px}.ng-legacy p{margin:4px 0;color:#dbe5f3;font-size:14px;max-width:90ch}.ng-legacy .nc{color:#ffd9a8}
#exitClose{position:fixed;inset:0;z-index:95;background:radial-gradient(120% 90% at 50% 0%,#24406e,#0b1628 70%);display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto}
#exitClose[hidden]{display:none}
.xc-box{position:relative;width:min(980px,100%);color:#e9eff7;margin:auto}
.xc-k{color:#f0c95a;font-weight:700;font-size:13px;text-transform:uppercase;letter-spacing:.08em}
.xc-box h1{font:700 clamp(30px,4vw,48px)/1.08 var(--serif);margin:8px 0 6px;color:#fff}
.xc-lead{font-size:18px;color:#c6d3e6;margin:0 0 20px}
.xc-stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-bottom:18px}
@media(max-width:760px){.xc-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.xc-cols{grid-template-columns:1fr!important}}
.xc-stats div{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:12px 14px}.xc-stats b{display:block;font:700 26px var(--serif);color:#fff}.xc-stats small{color:#aebdd2;font-size:12.5px}
.xc-cols{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.xc-cols section,.xc-lessons{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:14px 16px}
.xc-box h3{font:700 16px var(--serif);margin:0 0 8px;color:#fff}
.xc-box ul{list-style:none;margin:0;padding:0;display:grid;gap:6px;font-size:13.5px}.xc-cols li{display:flex;justify-content:space-between;gap:12px;border-top:1px solid rgba(255,255,255,.08);padding-top:6px}
.xc-cols li:first-child{border-top:0;padding-top:0}.xc-cols li span{color:#c6d3e6}.xc-cols li b{color:#fff;white-space:nowrap}.xc-cols li.you b{color:#f0c95a}
.xc-lessons{margin-top:14px}.xc-lessons li{padding-left:14px;position:relative;color:#dbe5f3}.xc-lessons li:before{content:'';position:absolute;left:0;top:.55em;width:6px;height:6px;border-radius:50%;background:#f0c95a}
.xc-cols li.tot{border-top:1px solid rgba(255,255,255,.25);font-weight:700}.xc-note{margin:10px 0 0;color:#aebdd2;font-size:13px;line-height:1.45}
.xc-carry{color:#aebdd2;font-size:13.5px;margin:14px 0}
.xc-acts{display:flex;gap:10px;flex-wrap:wrap}.xc-acts .btn.ghost{color:#fff;border-color:rgba(255,255,255,.4);background:transparent}
`;
