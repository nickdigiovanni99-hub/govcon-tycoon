// @ts-nocheck
// HUD explainers: hover or focus Cash, Reputation or Energy to see where the number comes from.
import * as A from '../api';
const { G, money, moneyShort, BALANCE: B, LEVELS, ACCOUNT_NAMES, fitnessBonus, baseEnergy, nextEnergyTier } = A as any;
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const row = (l, v, cls = '') => `<li class="${cls}"><span>${esc(l)}</span><b>${v}</b></li>`;
const signed = v => (v >= 0 ? '+' : '-') + moneyShort(Math.abs(v));

function cashTip() {
  const S = G.S, from = S.day - 30, by = {};
  for (const t of S.ledger) if (t.d > from && t.cash) by[t.a] = (by[t.a] || 0) + t.cash;
  const ks = Object.keys(by).sort((a, b) => by[b] - by[a]);
  const net = ks.reduce((a, k) => a + by[k], 0);
  const line = A.creditLimit ? A.creditLimit() : 0;
  return `<h4>Cash, last 30 days</h4><ul>${ks.length ? ks.map(k => row(ACCOUNT_NAMES[k] || k, signed(by[k]), by[k] < 0 ? 'neg' : 'pos')).join('') : '<li><span>No money moved yet</span></li>'}
    ${row('Net change', signed(net), 'total')}</ul>
    <p>Receivables owed to you: <b>${moneyShort(S.ar || 0)}</b>${S.loc ? ` · Credit line drawn: <b>${moneyShort(S.loc)}</b>` : ''}${line ? ` · Credit limit about <b>${moneyShort(line)}</b>` : ''}</p>
    <p class="hint">Finance → Daily cash has every day to the cent.</p>`;
}
function repTip() {
  const S = G.S, W = B.win, P = B.people, d = S.days || [];
  const ago = n => { const x = [...d].reverse().find(x => x.d <= S.day - n && x.r != null); return x ? x.r : null; };
  const trend = n => { const r = ago(n); if (r == null) return '—'; const v = S.rep - r; return (v >= 0 ? '+' : '') + v.toFixed(1); };
  const winPts = (S.rep - W.repPivot) * W.repWeight;
  const next = LEVELS.find(l => l.rep > S.rep);
  return `<h4>Reputation ${Math.round(S.rep)} of 100</h4><ul>
    ${row('Change in 30 days', trend(30))}${row('Change in 90 days', trend(90))}</ul>
    <h5>What it does</h5><ul>
    ${row('Points on every bid', (winPts >= 0 ? '+' : '') + winPts.toFixed(1), winPts >= 0 ? 'pos' : 'neg')}
    ${row('Applicants per requisition', '+' + Math.round(S.rep / P.reqRepDiv * 100) + '%', 'pos')}
    ${row('Offer acceptance', '+' + Math.round(S.rep / 4) + ' pts', 'pos')}</ul>
    <p>${next ? `${next.name} candidates apply once you reach ${next.rep}.` : 'Every seniority level will apply to you.'}</p>
    <p class="hint">Wins, strong CPARS and finished contracts raise it. Terminations, cure notices and missed payroll cut it hard.</p>`;
}
function energyTip() {
  const S = G.S, fb = fitnessBonus(S.fitness || 0), n = nextEnergyTier(S.fitness || 0);
  const last = S.lastWorkout != null ? S.day - S.lastWorkout : null;
  return `<h4>Energy ${Math.round(S.energy)} of ${S.maxEnergy}</h4><ul>
    ${row('Base' + (S.player.bg === 'grad' ? ' (fresh graduate)' : ''), baseEnergy())}
    ${row(`Fitness (${(S.fitness || 0).toFixed(1)} points)`, '+' + fb, fb ? 'pos' : '')}
    ${row('Max energy', S.maxEnergy, 'total')}</ul>
    <p>${n ? `Next tier: ${n.energy} max energy at ${n.at} fitness points.` : 'You are at the top fitness tier.'} Gym streak: <b>${S.streak || 0} day${S.streak === 1 ? '' : 's'}</b>${last != null ? `, last workout ${last === 0 ? 'today' : last + ' day' + (last === 1 ? '' : 's') + ' ago'}` : ''}.</p>
    <p class="hint">Fitness fades after ${B.energy.decayAfterDays} days without a workout. Sleep refills energy; coffee gives +${B.energy.coffee} up to ${B.energy.coffeeMax} a day.</p>`;
}
function careerTip() {
  const t = A.careerTier(), nx = A.nextCareerTier && A.nextCareerTier(), x = A.careerXp(), st = A.careerStreak();
  const needs = nx ? A.careerNeeds(nx) : [];
  return `<h4>${esc(t ? t.name : 'Career')} · level ${x.lvl}</h4><ul>
    ${row('XP to next level', `${Math.round(x.xp)} of ${Math.round(x.need)}`)}
    ${row('Weekly sweep streak', `${st.now} (best ${st.best})`)}</ul>
    ${nx ? `<h5>Next title: ${esc(nx.name)}</h5><ul>${needs.map(n => row(n.label, esc(n.have), n.p >= 1 ? 'pos' : '')).join('')}</ul>` : '<p>You hold the top title.</p>'}
    <p class="hint">XP comes from wins, quick games, weekly challenges and new achievements. The Founder app has the details.</p>`;
}
const TIPS = { cash: cashTip, rep: repTip, energy: energyTip, career: careerTip };

export function initHudTips() {
  const pop = document.createElement('div'); pop.id = 'hudTip'; pop.setAttribute('role', 'tooltip'); pop.hidden = true; document.body.appendChild(pop);
  let cur = null;
  const show = el => {
    cur = el; const f = TIPS[el.dataset.tip]; if (!f) return; pop.innerHTML = f(); pop.hidden = false;
    const r = el.getBoundingClientRect(), w = pop.offsetWidth;
    pop.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; pop.style.top = (r.bottom + 8) + 'px';
  };
  const hide = () => { cur = null; pop.hidden = true; };
  for (const el of document.querySelectorAll('[data-tip]')) {
    el.tabIndex = 0;
    el.addEventListener('mouseenter', () => show(el)); el.addEventListener('mouseleave', hide);
    el.addEventListener('focus', () => show(el)); el.addEventListener('blur', hide);
  }
  setInterval(() => { if (cur && !pop.hidden && TIPS[cur.dataset.tip]) pop.innerHTML = TIPS[cur.dataset.tip](); }, 1000);
}
