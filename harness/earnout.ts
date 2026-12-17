// Exit and earnout check: sell a company, start the next one, and watch the four quarterly earnout payments land.
import * as A from '../src/api';
import { G } from '../src/sim/ctx';
A.newGame('capture', { name: 'Bot', company: 'Bot Co', look: {} as any, certs: ['WOSB'] }, 4242); (G as any).instant = true;
const S: any = G.S; for (let i = 0; i < 12; i++) S.months.push({ pl: { revenue: 400000, cost: 300000, profit: 100000 }, m: i }); S.cash += 1;
const o: any = A.forceOffer('inbound'); o.price = 5_000_000; o.earnout = 1_000_000; o.earnTarget = 1; o.via = 'inbound';
A.acceptOffer(o.id);
const x = (G.S as any).sold; console.log('close', x.proceedsClose, 'earnMine', x.earnMine, 'total', x.proceeds);
A.nextCompany({ company: 'Next Co' }, {});
const L: any = (G.S as any).legacy; console.log('earn', JSON.stringify(L.earn), 'cash', G.S.cash, 'personal', (G.S as any).personal);
const p0 = (G.S as any).personal || 0;
for (let i = 0; i < 400; i++) { (A as any).advance(24 * 60); (G.S as any).gameOver = false; }
console.log('day', G.S.day, 'payments', JSON.stringify(((G.S as any).plog || []).filter((q: any) => /Earnout/.test(q.m))), 'earn', JSON.stringify((G.S as any).legacy.earn));
