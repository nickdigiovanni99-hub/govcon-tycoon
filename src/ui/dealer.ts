// @ts-nocheck
// Beltway Motors showroom: every model with its numbers, paint choice, pay in full or finance, trade-in, and your
// garage with what each car is worth, what you still owe, and Sell or Pay off. Rules live in src/sim/dealer.ts.
import * as A from '../api';
import { CAR_MODELS, CAR_COLORS } from '../config/city';

const CSS = `
#dealer{position:fixed;inset:0;z-index:55;display:grid;place-items:center;background:rgba(5,10,20,.62);padding:14px}
#dealer[hidden]{display:none}
#dealer .dl{width:min(980px,100%);max-height:calc(100vh - 28px);overflow:auto;background:#10161f;color:#e9eef5;border-radius:16px;box-shadow:0 30px 80px rgba(0,0,0,.5);padding:20px 22px}
#dealer header{display:flex;align-items:baseline;gap:12px;margin-bottom:4px}
#dealer h2{margin:0;font:700 24px var(--serif,Georgia,serif)}
#dealer header .x{margin-left:auto;border:0;background:#273040;color:#fff;border-radius:8px;padding:6px 12px;cursor:pointer;font:600 13px system-ui}
#dealer .sub{color:#93a3b8;font-size:13px;margin:0 0 14px}
#dealer .row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:0 0 14px;font-size:13px}
#dealer .row label{display:flex;gap:6px;align-items:center;background:#1a2230;padding:6px 10px;border-radius:9px;cursor:pointer}
#dealer select{background:#1a2230;color:#fff;border:1px solid #2c3850;border-radius:8px;padding:6px 8px;font:inherit}
#dealer .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
#dealer .dlcar{background:linear-gradient(180deg,#1a2332,#141b26);border:1px solid #243047;border-radius:12px;padding:12px 13px;display:flex;flex-direction:column;gap:6px}
#dealer .dlcar h3{margin:0;font:700 16px system-ui}
#dealer .dlcar .pr{font:800 20px system-ui;color:#ffd26e}
#dealer .dlcar .pay{font-size:12px;color:#9fb0c6}
#dealer .dlbars{display:grid;align-content:start;flex:none;grid-template-columns:auto 1fr;gap:3px 8px;font-size:11px;color:#9fb0c6;align-items:center}
#dealer .dlbars i{display:block;height:5px;border-radius:3px;background:#2a3446;overflow:hidden}
#dealer .dlbars i b{display:block;height:100%;background:#5fb2ff}
#dealer .sw{display:flex;gap:5px;flex-wrap:wrap}
#dealer .sw button{width:18px;height:18px;border-radius:50%;border:2px solid rgba(255,255,255,.22);cursor:pointer;padding:0}
#dealer .sw button.on{border-color:#fff;box-shadow:0 0 0 2px #ffd26e}
#dealer .buy{margin-top:auto;border:0;border-radius:9px;padding:9px;background:#f0be50;color:#1b2a44;font:700 13px system-ui;cursor:pointer}
#dealer .buy:disabled{background:#3a4356;color:#8592a6;cursor:default}
#dealer .own{font-size:12px;color:#7ee0ae}
#dealer h4{margin:20px 0 8px;font:700 15px system-ui}
#dealer table{width:100%;border-collapse:collapse;font-size:13px}
#dealer td,#dealer th{padding:7px 8px;border-bottom:1px solid #222c3c;text-align:left}
#dealer th{color:#93a3b8;font-weight:600;font-size:12px}
#dealer td button{border:1px solid #39455c;background:#1a2230;color:#e9eef5;border-radius:7px;padding:5px 10px;cursor:pointer;font:600 12px system-ui;margin-right:4px}
#dealer .fine{color:#93a3b8;font-size:12px;margin-top:10px}
`;
let css = false, onChange = null, finance = false, trade = '', paint = {};
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mph = top => Math.round(top * 5.2);

export function openDealer(cb) {
  onChange = cb;
  if (!css) { css = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  let el = document.getElementById('dealer');
  if (!el) {
    el = document.createElement('div'); el.id = 'dealer'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); document.body.appendChild(el);
    el.addEventListener('click', onClick);
    el.addEventListener('change', e => { if (e.target.id === 'dlTrade') { trade = e.target.value; render(); } if (e.target.name === 'dlPay') { finance = e.target.value === 'fin'; render(); } });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !el.hidden) { e.stopPropagation(); close(); } }, true);
  }
  trade = ''; el.hidden = false; render();
}
const close = () => { const el = document.getElementById('dealer'); if (el) el.hidden = true; };
export const dealerOpen = () => { const el = document.getElementById('dealer'); return !!el && !el.hidden; };

function render() {
  const S = A.G.S, el = document.getElementById('dealer'), gar = S.garage || [];
  if (trade && !gar.some(g => g.model === trade)) trade = '';
  const mine = new Set(gar.map(g => g.model)), maxTop = Math.max(...Object.values(CAR_MODELS).map(m => m.top)), maxAcc = Math.max(...Object.values(CAR_MODELS).map(m => m.accel));
  const cards = Object.entries(CAR_MODELS).map(([k, m]) => {
    const q = A.dealQuote(k, trade), col = paint[k] || CAR_COLORS[0];
    return `<div class="dlcar"><h3>${esc(m.name)}</h3><div class="pr">${A.money(m.price)}</div>
      <div class="pay">${trade ? `${A.money(q.net)} after trade-in<br>` : ''}${finance ? `${A.money(q.down)} down, then ${A.money(q.pay)}/month for ${A.LOAN.months} months` : 'Pay in full today'}</div>
      <div class="dlbars"><span>Top speed</span><i><b style="width:${m.top / maxTop * 100}%"></b></i><span>Pickup</span><i><b style="width:${m.accel / maxAcc * 100}%"></b></i></div>
      <div class="pay">About ${mph(m.top)} mph flat out</div>
      <div class="sw" role="radiogroup" aria-label="Paint">${CAR_COLORS.slice(0, 10).map(c => `<button data-paint="${k}|${c}" class="${c === col ? 'on' : ''}" style="background:${c}" aria-label="Paint ${c}"></button>`).join('')}</div>
      ${mine.has(k) ? '<div class="own">In your garage</div>' : `<button class="buy" data-buy="${k}">${finance ? 'Finance it' : 'Buy it'}</button>`}</div>`;
  }).join('');
  const rows = gar.map(g => { const m = CAR_MODELS[g.model], v = A.carValue(g.model), owed = A.owedOn(g.model), L = A.autoLoans().find(l => l.model === g.model);
    return `<tr><td><b>${esc(m?.name || g.model)}</b>${S.car?.model === g.model ? ' · driving' : ''}</td><td>${A.money(v)}</td><td>${owed ? `${A.money(owed)} (${A.money(L.pay)}/mo, ${L.left} left)` : 'Paid off'}</td>
      <td>${S.car?.model !== g.model ? `<button data-drive="${g.model}">Drive this</button>` : ''}${gar.length > 1 ? `<button data-sell="${g.model}">Sell for ${A.money(v - owed)}</button>` : ''}${owed ? `<button data-payoff="${g.model}">Pay off</button>` : ''}</td></tr>`; }).join('');
  el.innerHTML = `<div class="dl"><header><h2>Beltway Motors</h2><button class="x" data-close>Close</button></header>
    <p class="sub">You have ${A.money(A.personal())} personally. Purchases come from your personal account first, then the company covers the rest.</p>
    <div class="row"><label><input type="radio" name="dlPay" value="full" ${finance ? '' : 'checked'}> Pay in full</label><label><input type="radio" name="dlPay" value="fin" ${finance ? 'checked' : ''}> Finance: ${Math.round(A.LOAN.down * 100)}% down, ${(A.LOAN.apr * 100).toFixed(1)}% APR, ${A.LOAN.months} months</label>
      <label>Trade in <select id="dlTrade"><option value="">Nothing</option>${gar.map(g => `<option value="${g.model}" ${trade === g.model ? 'selected' : ''}>${esc(CAR_MODELS[g.model]?.name || g.model)} (${A.money(A.carValue(g.model) - A.owedOn(g.model))})</option>`).join('')}</select></label></div>
    <div class="grid">${cards}</div>
    <h4>Your garage</h4><table><thead><tr><th>Car</th><th>Worth today</th><th>Loan</th><th></th></tr></thead><tbody>${rows}</tbody></table>
    <p class="fine">Cars lose about 15% when you drive them off the lot and about 12% a year after that. Miles and body damage lower the value. Loan payments come out at month close. What you pull up in matters: prime executives like a nice car, but agency staff side-eye a sports car or luxury SUV in the visitor lot and warm to a sensible sedan.</p></div>`;
}
function onClick(e) {
  const t = e.target.closest('button'); if (!t) { if (e.target.id === 'dealer') close(); return; }
  if (t.dataset.close != null) return close();
  if (t.dataset.paint) { const [k, c] = t.dataset.paint.split('|'); paint[k] = c; return render(); }
  let err = null;
  if (t.dataset.buy) { const k = t.dataset.buy; err = A.buyCarDeal(k, paint[k] || CAR_COLORS[0], finance, trade); if (!err) { A.toast(`The ${CAR_MODELS[k].name} is yours`); trade = ''; } }
  else if (t.dataset.sell) err = A.sellCar(t.dataset.sell);
  else if (t.dataset.payoff) err = A.payoffCarLoan(t.dataset.payoff);
  else if (t.dataset.drive) { const g = A.G.S.garage.find(x => x.model === t.dataset.drive); A.G.S.car = { model: g.model, color: g.color }; err = ''; }
  if (err) { A.toast(err, 'bad'); return; }
  onChange && onChange(); render();
}
(globalThis as any).__dealer = openDealer;
