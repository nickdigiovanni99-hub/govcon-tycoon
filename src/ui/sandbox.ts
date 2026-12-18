// Sandbox: free money and other shortcuts, from the menu. Nick asked for a place to play without limits.
// Everything here is instant and goes through the same state the game uses, so the books stay consistent:
// company money comes in as an equity injection (cash, no profit), personal money lands in the personal account.
import { G as GG, log, toast, changed } from '../sim/ctx';
import { post } from '../core/ledger';
import { PRIMES, BUYERS } from '../config/content';
import { addPrel } from '../sim/partners';
import { CAR_MODELS } from '../config/city';

const $ = (s: string) => document.querySelector(s) as HTMLElement;
const G = () => GG.S as any;
const usd = (n: number) => '$' + Math.round(n).toLocaleString('en-US');

function note(m: string) { const S = G(); S.sandbox = (S.sandbox || 0) + 1; log(`Sandbox: ${m}`); toast(m); changed(); render(); }

const ACTS: Record<string, (v?: number) => void> = {
  co: (v = 0) => { const S = G(); post(S, { d: S.day, a: 'equity', pl: 0, cash: v, m: 'Sandbox cash' } as any); note(`${usd(v)} added to the company`); },
  me: (v = 0) => { const S = G(); S.personal = Math.round(((S.personal || 0) + v) * 100) / 100; (S.plog ||= []).push({ d: S.day, amt: v, m: 'Sandbox cash' }); note(`${usd(v)} added to your personal account`); },
  energy: () => { const S = G(); if (S.wb) S.wb.burn = 0; S.energy = S.maxEnergy; note('Energy full, burnout cleared'); },
  maxe: () => { const S = G(); S.maxEnergy = (S.maxEnergy || 100) + 50; S.energy = S.maxEnergy; note(`Max energy raised to ${S.maxEnergy}`); },
  rep: () => { const S = G(); S.rep = Math.min(100, (S.rep || 0) + 10); note(`Reputation now ${Math.round(S.rep)}`); },
  skills: () => { const p = G().player; for (const k of Object.keys(p.skills)) p.skills[k] = 10; note('All founder skills at 10'); },
  agencies: () => { const S = G(); for (const b of BUYERS as any[]) S.relations[b.id] = Math.min(100, (S.relations[b.id] || 0) + 25); note('Every customer office +25 relationship'); },
  partners: () => { for (const co of PRIMES) addPrel(co, 25); note('Every prime partner +25 relationship'); },
  morale: () => { const S = G(); for (const e of S.employees) e.morale = 100; note(`Morale at 100 for ${S.employees.length} people`); },
  cars: () => { const S = G(); S.garage ||= []; for (const m of Object.keys(CAR_MODELS)) if (!S.garage.some((g: any) => g.model === m)) S.garage.push({ model: m, color: '#1d1f23' }); note('Every car is in your garage'); },
};

function render() {
  const S = G(), el = $('#sbBody'); if (!el || !S) return;
  const amt = (k: string, list: number[]) => list.map(v => `<button data-sb="${k}" data-v="${v}">+${v >= 1e6 ? '$' + v / 1e6 + 'M' : '$' + v / 1e3 + 'k'}</button>`).join('');
  el.innerHTML = `
    <section><h3>Company money</h3><p>Bank balance ${usd(S.cash)}</p><div class="sb-row">${amt('co', [100e3, 1e6, 10e6, 100e6])}</div>
      <div class="sb-row"><input id="sbCo" type="number" min="1" step="1000" placeholder="Any amount" aria-label="Company amount"><button data-sb="co" data-in="sbCo">Add</button></div></section>
    <section><h3>Your money</h3><p>Personal account ${usd(S.personal || 0)}</p><div class="sb-row">${amt('me', [100e3, 1e6, 10e6])}</div>
      <div class="sb-row"><input id="sbMe" type="number" min="1" step="1000" placeholder="Any amount" aria-label="Personal amount"><button data-sb="me" data-in="sbMe">Add</button></div></section>
    <section><h3>You</h3><div class="sb-row"><button data-sb="energy">Refill energy</button><button data-sb="maxe">+50 max energy</button><button data-sb="skills">Max all skills</button><button data-sb="rep">+10 reputation</button></div></section>
    <section><h3>People and relationships</h3><div class="sb-row"><button data-sb="agencies">Customers +25</button><button data-sb="partners">Primes +25</button><button data-sb="morale">Everyone happy</button></div></section>
    <section><h3>Stuff</h3><div class="sb-row"><button data-sb="cars">Every car</button></div></section>
    ${S.sandbox ? `<p class="sb-used">Sandbox used ${S.sandbox} time${S.sandbox === 1 ? '' : 's'} in this save.</p>` : ''}`;
}

export function openSandbox() {
  if (!G()) return;
  $('#sandbox').hidden = false; render(); setTimeout(() => ($('#sbClose') as HTMLButtonElement).focus(), 30);
}
function close() { $('#sandbox').hidden = true; }

export function initSandbox() {
  const box = $('#sandbox'); if (!box) return;
  $('#sbClose').onclick = close;
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) { e.stopPropagation(); e.preventDefault(); close(); } }, true);
  box.addEventListener('click', e => {
    if (e.target === box) return close();
    const b = (e.target as HTMLElement).closest('[data-sb]') as HTMLElement; if (!b) return;
    let v = Number(b.dataset.v || 0);
    if (b.dataset.in) { v = Number(($('#' + b.dataset.in) as HTMLInputElement).value); if (!(v > 0)) return; }
    ACTS[b.dataset.sb!]?.(v);
  });
}
