// Unit tests for the simulation core. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../src/api';
const { G } = A;

// saves go through localStorage: give node a small in-memory one
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.has(k) ? store.get(k)! : null, setItem: (k: string, v: string) => { store.set(k, String(v)); }, removeItem: (k: string) => { store.delete(k); } };

function fresh(seed = 4242) {
  A.newGame('capture', { name: 'Test', company: 'Test Co', look: {} as any, certs: ['WOSB'] }, seed);
  (G as any).instant = true;
  return G.S;
}
const days = (n: number) => { for (let i = 0; i < n; i++) A.sleep(); };

test('post moves cash by the cash amount', () => {
  const S = fresh(), c0 = S.cash;
  A.post(S, { d: S.day, a: 'overhead', pl: -500, cash: -300, m: 'test' });
  assert.equal(Math.round((S.cash - c0) * 100) / 100, -300);
});

test('capex spends cash now and depreciates the full cost over its life', () => {
  const S = fresh(), c0 = S.cash;
  A.capex(S, S.day, 6000, 12, 'test desk');
  assert.equal(Math.round(c0 - S.cash), 6000);
  assert.equal(A.ppeNet(S), 6000);
  let dep = 0;
  for (let m = 0; m < 14; m++) { const n = S.ledger.length; A.depreciate(S, S.day + m * 30); for (const t of S.ledger.slice(n)) dep -= t.pl; }
  assert.equal(Math.round(dep), 6000);
  assert.equal(A.ppeNet(S), 0);
});

test('balance sheet balances after months of play with capex', () => {
  const S = fresh(7);
  A.capex(S, S.day, 24000, 60, 'test build-out');
  days(100);
  const bs = A.bsToday();
  assert.ok(bs, 'a balance sheet exists after the first month close');
  assert.ok(Math.abs(bs!.diff) < 1, `balance sheet off by ${bs!.diff}`);
});

test('win chance is a probability for every open opportunity', () => {
  fresh(11); days(45);
  const S = G.S; assert.ok(S.opps.length > 0, 'opportunities appear');
  for (const o of S.opps) { const w = A.winChance(o, null); assert.ok(w >= 0 && w <= 100 && Number.isFinite(w), `${o.title}: ${w}`); }
});

test('price matters less on HTRO than on LPTA', () => {
  fresh(13); let lp: any, ht: any;
  for (let i = 0; i < 400 && !(lp && ht); i++) { const o: any = A.genOpp(); if (o.tier === 'vehicle' || o.tier === 'micro') continue; const e = A.evalOf(o); if (e === 'lpta') lp ||= o; if (e === 'tech') ht ||= o; }
  assert.ok(lp && ht, 'found an LPTA and an HTRO buy to compare');
  const raw = (o: any, price: string) => A.winBreakdown(o, { id: 'x', opp: o, quality: 70, price, progress: 1 } as any).clamped(-1e9, 1e9);
  const spread = (o: any) => raw(o, 'aggressive') - raw(o, 'premium');
  assert.ok(spread(ht) < spread(lp), `htro ${spread(ht)} vs lpta ${spread(lp)}`);
});

test('saves are compressed and load back the same game', () => {
  const S = fresh(21); days(20);
  const day = S.day, cash = S.cash;
  assert.ok(A.save());
  const raw = store.get('govcon-tycoon-save')!;
  assert.ok(raw.startsWith('lz:'), 'compressed');
  assert.ok(raw.length < JSON.stringify(S).length, 'smaller than plain JSON');
  fresh(99);
  assert.ok(A.load());
  assert.equal(G.S.day, day); assert.equal(G.S.cash, cash);
});

test('plain JSON saves from older versions still load', () => {
  const S = fresh(23); days(5);
  store.set('govcon-tycoon-save', JSON.stringify(S));
  fresh(98);
  assert.ok(A.load()); assert.equal(G.S.day, S.day);
});

test('People desk holds a bench move until approved', () => {
  const S = fresh(31); A.setPdLevel('all');
  assert.ok(A.pdNeeds('move'));
  A.pdAdd('promo', 'k1', 'HR', 'Promote nobody', 'test', { eid: 'none' });
  assert.equal(A.pd().q.length, 1);
  A.pdReject(A.pd().q[0].id);
  assert.equal(A.pd().q.length, 0);
  assert.equal(A.pdAdd('promo', 'k1', 'HR', 'Promote nobody', 'test', { eid: 'none' }), false, 'turned-down items stay down for a month');
  A.setPdLevel('team'); assert.equal(A.pdNeeds('promo'), false); void S;
});
