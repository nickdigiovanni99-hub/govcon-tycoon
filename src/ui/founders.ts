// @ts-nocheck
// Founder apps on the computer: Co-founders (cap table, each co-founder's stake, trust and story, their decision
// cards), Company value (live valuation with its drivers, acquisition offers, the banker) and Legacy (past
// companies, fame, the non-compete). Rules: sim/cofounders.ts, sim/exit.ts, sim/legacy.ts.
import * as A from '../api';
import { UI } from './hooks';
import { registerApp } from './os';
import { portrait } from './people';
import { showClosing } from './newgame';
const { G, money, moneyShort } = A;
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = x => Math.round(x * 100) + '%';
const day = d => A.dateLabel(d, { month: 'short', day: 'numeric', year: 'numeric' });
const btn = (label, c, v = '', cls = '', dis = false, tip = '') => `<button class="obtn ${cls}" data-os="${c}" data-v="${esc(v)}" ${dis ? 'disabled' : ''} ${tip ? `data-tip="${esc(tip)}"` : ''}>${label}</button>`;
const fail = r => { if (r) UI.toast && UI.toast(r, 'bad'); UI.afterAction && UI.afterAction(); return true; };

// ---------- shared: the cap table bar ----------
const CAPC = ['var(--navy,#13284a)', '#5a86c9', '#2f9e8f', '#b0832a', '#8b6ae6', '#9aa5b4'];
function capBar() {
  const rows = A.capTable(), fn = r => r.who.split(' ')[0], dup = n => rows.filter(r => fn(r) === n).length > 1;
  const short = r => r.kind === 'you' ? 'You' : r.kind === 'investor' ? 'Investors' : dup(fn(r)) ? `${fn(r)} ${(r.who.split(' ')[1] || '').charAt(0)}.` : fn(r);
  return `<div class="fx-cap">${rows.map((r, i) => `<span style="width:${Math.max(r.share * 100, 0.5)}%;background:${r.kind === 'investor' ? '#9aa5b4' : r.kind === 'former' ? '#c2a27a' : CAPC[i % 5]}" data-tip="${esc(r.who)}: ${pct(r.share)}">${r.share >= 0.09 ? esc(short(r)) + ' ' + pct(r.share) : ''}</span>`).join('')}</div>
    <ul class="fx-capl">${rows.map((r, i) => `<li><i style="background:${r.kind === 'investor' ? '#9aa5b4' : r.kind === 'former' ? '#c2a27a' : CAPC[i % 5]}"></i>${esc(r.who)}${r.kind === 'former' ? ' (former co-founder)' : ''}<b>${pct(r.share)}</b></li>`).join('')}</ul>`;
}
function decisionCards(list) {
  return list.map(d => `<section class="ocard fx-dec"><h2>${esc(d.title)}</h2><p>${esc(d.text)}</p><div class="fx-opts">${d.options.map((o, i) => `<button class="fx-opt ${i ? '' : 'pri'}" data-os="cfdec" data-v="${d.id}|${i}"><b>${esc(o.label)}</b><small>${esc(o.note)}${o.cost ? ` Costs ${o.cost[0]} energy, ${o.cost[1] >= 1 ? o.cost[1] + ' h' : Math.round(o.cost[1] * 60) + ' min'}.` : ''}</small></button>`).join('')}</div><small class="fx-until">Decide by ${day(d.until)}</small></section>`).join('');
}

// ---------- Co-founders ----------
function cofParts(w) {
  const S = G.S, list = A.cofs(), dec = A.cofDecisions(), hist = A.cofHistory();
  const cards = list.map(e => {
    const c = e.cof, p = A.PERS[c.pers], tr = c.trust, cost = A.buyoutCost(e);
    return `<section class="ocard fx-cf"><canvas width="84" height="84" data-cf="${e.id}"></canvas><div class="fx-cfb">
      <h2>${esc(e.name)} <small>${esc(A.titleOf(e))}</small></h2>
      <p class="fx-story">${esc(c.story)}</p>
      <span class="fx-tags"><i class="p-${c.pers}" data-tip="${esc(p.text)}">${p.name}</i>${c.late === 'buyin' ? '<i>Bought in</i>' : c.late === 'equity' ? '<i>Earned a stake</i>' : '<i>Founding team</i>'}${e.clearance !== 'None' ? `<i>${e.clearance}</i>` : ''}</span>
      <dl class="odl"><dt>Owns</dt><dd><b>${pct(c.equity)}</b>, worth about ${moneyShort(c.equity * A.companyValue().value)} today</dd>
        <dt>Put in</dt><dd>${c.capital ? money(c.capital) : 'Time, no cash'}</dd><dt>Salary</dt><dd>${e.salary ? money(e.salary) : 'None yet, working for equity'}${c.raised ? '' : e.salary ? ' (reduced until $3M in revenue)' : ' (a reduced salary starts at $750k in revenue)'}</dd>
        <dt>Skill</dt><dd>${e.skill} of 10 in ${esc(A.FUNCTIONS[e.fn].name.toLowerCase())}</dd><dt>Since</dt><dd>${day(c.joined)}</dd></dl>
      <div class="fx-trust"><span>Trust</span><i><b style="width:${tr}%;background:${tr < 30 ? 'var(--red)' : tr < 55 ? 'var(--amber)' : 'var(--green)'}"></b></i><em>${Math.round(tr)}</em></div>
      <div class="fx-acts">${btn(`Buy out their stake (${moneyShort(cost)})`, 'cfbuy', e.id, '', S.cash < cost, S.cash < cost ? `You need ${money(cost)} in company cash.` : `${e.name.split(' ')[0]} leaves; their ${pct(c.equity)} comes back to you.`)}</div></div></section>`;
  }).join('');
  return { sub: list.length ? `${list.length} co-founder${list.length > 1 ? 's' : ''}` : 'Solo', main: `<div class="fx">
    <div class="ohero"><div><h1>Co-founders</h1><p>${list.length ? 'The people who own this company with you. They work as senior leaders, weigh in on big calls, and share in any sale.' : 'You started solo. A partner executive may offer to buy in later, or a key executive may ask for a stake.'}</p></div></div>
    ${dec.length ? `<h3 class="fx-h">Waiting on you</h3>${decisionCards(dec)}` : ''}
    <section class="ocard"><h2>Who owns the company</h2>${capBar()}</section>
    ${cards}
    ${hist.length ? `<section class="ocard"><h2>Along the way</h2><ul class="ofeed">${hist.slice(0, 14).map(h => `<li><time>${day(h.d)}</time><span>${esc(h.t)}</span></li>`).join('')}</ul></section>` : ''}</div>` };
}
function cofCmd(w, c, v) {
  if (c === 'cfdec') { const [id, i] = v.split('|'); const d = A.cofDecisions().find(x => x.id === id), cost = d?.options[+i]?.cost; const r = (cost ? A.adminTask(d.title, cost[0], cost[1]) : '') || A.decideCof(id, +i); return fail(r); }
  if (c === 'cfbuy') { const e = A.cofOf(v); if (!e || !confirm(`Buy out ${e.name} for ${money(A.buyoutCost(e))}? They leave the company.`)) return true; return fail(A.buyoutCof(v)); }
  return false;
}
function paintCof(w, main) { main.querySelectorAll('canvas[data-cf]').forEach(cv => { const e = G.S.employees.find(x => x.id === cv.dataset.cf); if (e) portrait(cv, e.look); }); }

// ---------- Company value ----------
function valueParts(w) {
  const S = G.S, v = A.companyValue(), offers = A.exitOffers(), bk = A.bankerState(), mine = (S.ownership ?? 1);
  const max = Math.max(0.2, ...v.drivers.map(d => Math.abs(d.eff)));
  const drv = v.drivers.map(d => `<tr><td><b>${esc(d.name)}</b><small>${esc(d.detail)}</small></td><td class="fx-eff"><span class="fx-db"><i class="${d.eff >= 0 ? 'up' : 'dn'}" style="width:${Math.abs(d.eff) / max * 50}%;${d.eff >= 0 ? 'left:50%' : `right:50%`}"></i></span></td><td class="num ${d.eff > 0 ? 'up' : d.eff < 0 ? 'dn' : ''}">${d.eff > 0 ? '+' : ''}${d.eff.toFixed(2)}x</td></tr>`).join('');
  const offer = o => `<section class="ocard fx-off"><div class="fx-offh"><div><small>${o.via === 'banker' ? 'Bid from the sale process' : 'Unsolicited offer'} · expires ${day(o.until)}</small><h2>${esc(o.buyer)} · ${moneyShort(o.price)}</h2><p>${esc(o.note)}</p></div><b class="fx-mult">${v.ttm ? (o.price / v.ttm).toFixed(2) + 'x' : ''}<small>revenue</small></b></div>
    <dl class="odl"><dt>Cash at close</dt><dd>${money(o.price - o.earnout)} (${pct(o.cashPct)})</dd>
      <dt>Earnout</dt><dd>${o.earnout ? `${money(o.earnout)} if next year's revenue reaches ${moneyShort(o.earnTarget)}` : 'None'}</dd>
      <dt>Retention</dt><dd>${o.retain.length ? esc(o.retain.join(', ')) : 'Key staff'} stay ${o.retention} months</dd>
      <dt>Non-compete</dt><dd>${o.nonCompete} years${o.agencies.length ? ` at ${esc(o.agencies.map(a => A.AGENCIES.find(x => x.id === a)?.name || a).join(', '))}` : ''}</dd>
      <dt>Your share</dt><dd><b>${money((o.price - o.earnout) * mine)}</b> at close${o.earnout ? `, up to ${money(o.earnout * mine)} more` : ''}${o.via === 'banker' ? `, before the banker's ${A.BANKER.success * 100}% fee` : ''}</dd></dl>
    <div class="fx-acts">${btn('Accept and sell', 'xacc', o.id, 'pri')}${o.countered ? '' : btn('Ask for more cash at close', 'xcnt', o.id + '|cash') + btn('Ask for a higher price', 'xcnt', o.id + '|price') + btn('Ask for a shorter non-compete', 'xcnt', o.id + '|noncompete')}${btn('Decline', 'xdec', o.id)}</div></section>`;
  const sell = S.sold ? '' : `<section class="ocard"><h2>Selling the company</h2>
    ${offers.length ? offers.map(offer).join('') : `<p class="sub">${v.ttm >= A.EXIT_MIN_TTM ? 'No offers on the table. Larger firms call now and then; a banker can run a sale process and bring several bids.' : `Buyers start calling once yearly revenue passes ${moneyShort(A.EXIT_MIN_TTM)}. A banker will take you on at ${moneyShort(A.BANKER.minTtm)}.`}</p>`}
    <div class="fx-bank">${bk ? `<p><b>Sale process running.</b> Your banker started on ${day(bk.start)} and expects bids by ${day(bk.until)}.</p>${btn('Call off the sale', 'xstop')}`
      : `<p>Hire a banker to run a sale process: ${money(A.BANKER.retainer)} retainer now, ${A.BANKER.success * 100}% of the price at close, three to five months, three or four bids.</p>${btn('Hire a banker', 'xbank', '', '', v.ttm < A.BANKER.minTtm || S.cash < A.BANKER.retainer, v.ttm < A.BANKER.minTtm ? `Needs ${moneyShort(A.BANKER.minTtm)} in yearly revenue.` : '')}`}</div></section>`;
  return { sub: moneyShort(v.value), main: `<div class="fx">
    <div class="ohero"><div><h1>Company value</h1><p>What a buyer would pay for ${esc(S.player.company)} today: a multiple of yearly revenue moved by the drivers below, plus cash, less debt.</p></div></div>
    <div class="okpis"><div class="okpi"><span>Estimated value</span><b>${moneyShort(v.value)}</b><small>your ${pct(mine)}: ${moneyShort(v.value * mine)}</small></div>
      <div class="okpi"><span>Yearly revenue</span><b>${moneyShort(v.ttm)}</b><small>last 12 months</small></div>
      <div class="okpi"><span>Multiple</span><b>${v.mult.toFixed(2)}x</b><small>base ${v.base}x revenue</small></div>
      <div class="okpi"><span>Backlog</span><b>${moneyShort(v.backlog)}</b><small>signed work left</small></div>
      <div class="okpi"><span>Net cash</span><b>${moneyShort(v.cash - v.debt)}</b><small>${v.debt ? `${moneyShort(v.debt)} in loans` : 'no loans'}</small></div></div>
    ${v.small ? '<p class="sub fx-note">Under $500k in yearly revenue a buyer pays for backlog and cash more than for a multiple.</p>' : ''}
    <section class="ocard"><h2>What moves the multiple</h2><table class="otbl fx-drv"><tbody>${drv}</tbody></table></section>
    ${sell}</div>` };
}
function valueCmd(w, c, v) {
  if (c === 'xacc') {
    const o = A.exitOffers().find(x => x.id === v); if (!o) return fail('That offer expired.');
    if (!confirm(`Sell ${G.S.player.company} to ${o.buyer} for ${money(o.price)}? This ends this company. You start your next one with the proceeds.`)) return true;
    const r = A.acceptOffer(v); if (r) return fail(r);
    A.save(); setTimeout(showClosing, 60); return true;
  }
  if (c === 'xcnt') { const [id, k] = v.split('|'); return fail(A.counterOffer(id, k)); }
  if (c === 'xdec') return fail(A.declineOffer(v));
  if (c === 'xbank') return fail(A.hireBanker());
  if (c === 'xstop') return fail(A.stopBanker());
  return false;
}

// ---------- Legacy ----------
function legacyParts(w) {
  const S = G.S, L = A.legacy(), past = L?.companies || [], nc = L?.nonCompete, fame = L?.fame || 0;
  const age = (L?.age || A.BG_START[S.player.bg]?.age || 38) + Math.floor(S.day / 360);
  return { sub: past.length ? `${past.length} exit${past.length > 1 ? 's' : ''}` : '', main: `<div class="fx">
    <div class="ohero"><div><h1>Legacy</h1><p>${esc(S.player.name)}, ${age}. Every company you build and sell is recorded here. Contacts, reputation and fame carry into the next one.</p></div></div>
    <div class="okpis"><div class="okpi"><span>Companies sold</span><b>${past.length}</b><small>${past.length ? `${moneyShort(past.reduce((a, r) => a + r.price, 0))} in exits` : 'none yet'}</small></div>
      <div class="okpi"><span>Founder fame</span><b>${fame}</b><small>${esc(A.fameLevel(fame))}</small></div>
      <div class="okpi"><span>Made from exits</span><b>${moneyShort(past.reduce((a, r) => a + r.proceeds, 0))}</b><small>your share, before this company</small></div>
      <div class="okpi"><span>Now running</span><b class="fx-co">${esc(S.player.company)}</b><small>since ${day(S.founding?.day || 1)}${S.homeCity && S.homeCity !== 'dc' ? ', ' + esc(A.cityOf(S.homeCity).name) : ''}</small></div></div>
    ${nc?.until && S.day < nc.until ? `<section class="ocard fx-nc"><h2>Non-compete with ${esc(nc.buyer)}</h2><p>Until ${day(nc.until)} you cannot bid against them at ${esc(nc.agencies.map(a => A.AGENCIES.find(x => x.id === a)?.name || a).join(', '))}. Subcontracting to ${esc(nc.buyer)} there is fine.</p></section>` : ''}
    ${past.length ? past.slice().reverse().map(r => `<section class="ocard fx-past"><div class="fx-offh"><div><small>Company ${r.gen} · founded ${r.foundedYear} · ${r.years} years</small><h2>${esc(r.company)}</h2><p>${r.kind === 'merge' ? 'Merged into' : 'Sold to'} ${esc(r.buyer)} for ${money(r.price)}. Your share: ${money(r.proceeds)}.</p></div><b class="fx-mult">${moneyShort(r.peakRev)}<small>peak revenue</small></b></div>
      <dl class="odl"><dt>Wins</dt><dd>${r.wins}</dd><dt>People at close</dt><dd>${r.heads}</dd>${r.cofs.length ? `<dt>Co-founders</dt><dd>${esc(r.cofs.join(', '))}</dd>` : ''}</dl>
      <h3 class="fx-h">Lessons</h3><ul class="fx-les">${r.lesson.map(l => `<li>${esc(l)}</li>`).join('')}</ul></section>`).join('')
      : `<div class="oempty"><p>No exits yet. When you sell ${esc(S.player.company)}, the record lands here and you start again with the proceeds, your contacts and your name.</p>${btn('See what the company is worth', 'lgval')}</div>`}</div>` };
}
function legacyCmd(w, c) { if (c === 'lgval') { UI.osOpen && UI.osOpen('value'); return true; } return false; }

const GLY = {
  cof: 'M8 11a3 3 0 100-6 3 3 0 000 6zm8 0a3 3 0 100-6 3 3 0 000 6zM2.5 20c.6-3.4 2.8-5.5 5.5-5.5s4.9 2.1 5.5 5.5M13.2 15.6c.8-.7 1.8-1.1 2.8-1.1 2.7 0 4.9 2.1 5.5 5.5',
  val: 'M4 19V9m5 10V5m5 14v-7m5 7V8M3 20h18',
  leg: 'M12 3l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.3 6.7 19.1l1-5.8-4.2-4.1 5.9-.9z',
};
registerApp({ id: 'cofounders', name: 'Co-founders', what: 'Who owns the company and how they feel about it', glyph: GLY.cof, c: ['#5a86c9', '#2f5a99'], w: 900, h: 700, grp: 'Company', render: cofParts, cmd: cofCmd, mount: paintCof,
  badge: () => { const n = G.S ? A.cofDecisions().length : 0; return { n, hot: n > 0 }; } });
registerApp({ id: 'value', name: 'Company value', what: 'Valuation, acquisition offers and selling the company', glyph: GLY.val, c: ['#2f9e8f', '#11706f'], w: 940, h: 740, grp: 'Company', render: valueParts, cmd: valueCmd,
  badge: () => { const n = G.S ? A.exitOffers().length : 0; return { n, hot: n > 0 }; } });
registerApp({ id: 'legacy', name: 'Legacy', what: 'Past companies, exits and founder fame', glyph: GLY.leg, c: ['#d4a93a', '#9a7414'], w: 860, h: 680, grp: 'You', render: legacyParts, cmd: legacyCmd });

// a tag for co-founders in People (Team and Org chart, src/ui/desk.ts)
UI.cofTag = e => e && e.cof ? `<i class="tag cof" title="Co-founder: owns ${pct(e.cof.equity)} of the company">Co-founder · ${pct(e.cof.equity)}</i>` : '';
UI.ownerLine = () => { const S = G.S, o = S.ownership ?? 1; return o < 0.995 ? ` · owns ${pct(o)}` : ''; };

// Legacy in the game menu
setInterval(() => {
  const q = document.getElementById('mQuit'); if (!q || document.getElementById('mLegacy')) return;
  const m = document.createElement('button'); m.id = 'mLegacy'; m.textContent = 'Legacy and company value'; q.before(m);
  m.onclick = () => { document.getElementById('menu').hidden = true; if (!G.S) return; if (G.S.sold) { showClosing(); return; } UI.setMode && UI.setMode('desk'); UI.osOpen && UI.osOpen(A.legacy()?.companies?.length ? 'legacy' : 'value'); };
}, 1000);

const st = document.createElement('style'); st.textContent = `
.tag.cof{background:color-mix(in srgb,#c9a23a 20%,transparent)!important;color:light-dark(#7a5a0c,#f0c95a)!important;font-style:normal}
.fx{max-width:1000px}
.fx-h{font:700 14px var(--serif);margin:4px 0 8px;color:var(--os-mut)}
.fx-cap{display:flex;height:30px;border-radius:8px;overflow:hidden;font-size:12px;font-weight:700;color:#fff;margin-bottom:10px}
.fx-cap span{display:flex;align-items:center;padding:0 8px;white-space:nowrap;overflow:hidden;border-left:2px solid var(--card)}.fx-cap span:first-child{border-left:0}
.fx-capl{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:4px 16px;font-size:13px}
.fx-capl li{display:flex;align-items:center;gap:8px}.fx-capl i{width:10px;height:10px;border-radius:3px;flex:none}.fx-capl b{margin-left:auto}
.fx-cf{display:grid;grid-template-columns:84px minmax(0,1fr);gap:16px}
.fx-cf canvas{width:84px;height:84px;border-radius:50%;background:light-dark(#e6ebf1,#26344c)}
.fx-cf h2{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin:0 0 4px}.fx-cf h2 small{font:600 13px "Public Sans",sans-serif;color:var(--os-mut)}
.fx-story{margin:0 0 6px;font-size:13.5px}
.fx-tags{display:flex;flex-wrap:wrap;gap:5px}.fx-tags i{font-style:normal;font-size:11.5px;font-weight:700;padding:1px 8px;border-radius:9px;background:color-mix(in srgb,var(--ink) 8%,transparent)}
.fx-tags i.p-cautious{color:var(--blue);background:color-mix(in srgb,var(--blue) 14%,transparent)}.fx-tags i.p-bold{color:var(--red);background:color-mix(in srgb,var(--red) 13%,transparent)}
.fx-tags i.p-steady{color:var(--green);background:color-mix(in srgb,var(--green) 14%,transparent)}.fx-tags i.p-restless{color:var(--amber);background:color-mix(in srgb,var(--amber) 16%,transparent)}
.fx-trust{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;font-size:13px;font-weight:600;margin:6px 0 10px;max-width:420px}
.fx-trust i{height:7px;border-radius:4px;background:light-dark(#e3e8ef,#26344c);overflow:hidden}.fx-trust i b{display:block;height:100%;border-radius:4px}.fx-trust em{font-style:normal;color:var(--os-mut)}
.fx-acts{display:flex;flex-wrap:wrap;gap:8px}
.fx-dec{border-left:3px solid var(--os-acc)}.fx-dec p{margin:0 0 10px;font-size:14px;line-height:1.45}
.fx-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px}
.fx-opt{text-align:left;border:1px solid var(--os-bd);background:var(--os-wb);border-radius:10px;padding:9px 11px;cursor:pointer;color:var(--ink);display:flex;flex-direction:column;gap:3px}
.fx-opt:hover{background:var(--os-hov)}.fx-opt.pri{border-color:var(--os-acc);box-shadow:inset 0 0 0 1px var(--os-acc)}.fx-opt b{font-size:13.5px}.fx-opt small{font-size:12px;color:var(--os-mut);line-height:1.35}
.fx-until{display:block;margin-top:8px;color:var(--os-mut);font-size:12px}
.fx-drv td{vertical-align:middle}.fx-drv td b{display:block}.fx-drv td small{color:var(--os-mut);font-size:12px}
.fx-eff{width:34%}.fx-db{position:relative;display:block;height:8px;border-radius:4px;background:light-dark(#eef1f5,#1f2c42)}
.fx-db:after{content:'';position:absolute;left:50%;top:-3px;bottom:-3px;width:1px;background:var(--os-bd)}
.fx-db i{position:absolute;top:0;bottom:0;border-radius:4px}.fx-db i.up{background:var(--green)}.fx-db i.dn{background:var(--red)}
.fx-drv td.num{width:70px;text-align:right;font-weight:700;font-variant-numeric:tabular-nums}.fx-drv td.up{color:var(--green)}.fx-drv td.dn{color:var(--red)}
.fx-off{border:1px solid var(--os-bd);box-shadow:none;background:light-dark(#fbfcfd,#1b2638)}
.fx-offh{display:flex;justify-content:space-between;gap:16px;align-items:flex-start}.fx-offh small{color:var(--os-mut);font-size:12px;font-weight:600}.fx-offh h2{margin:2px 0 4px}.fx-offh p{margin:0;color:var(--os-mut);font-size:13.5px}
.fx-mult{font:700 26px/1 var(--serif);text-align:right;white-space:nowrap}.fx-mult small{display:block;font:600 11.5px "Public Sans",sans-serif;color:var(--os-mut)}
.fx-bank{border-top:1px solid var(--os-bd);padding-top:12px;margin-top:4px}.fx-bank p{margin:0 0 8px;font-size:13.5px}
.fx-note{margin:-6px 0 12px}
.fx-co{font-size:17px!important;line-height:1.2;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.fx-les{margin:0;padding-left:18px;font-size:13.5px;display:grid;gap:3px}
.fx-nc{border-left:3px solid var(--amber)}.fx-nc p{margin:0}
`; document.head.appendChild(st);
