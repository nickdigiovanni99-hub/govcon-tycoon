import * as A from '../src/api';
import { G } from '../src/sim/ctx';
A.newGame('capture', { name: 'Bot', company: 'Bot Co', look: {} as any, certs: ['WOSB'] }, 4242); (G as any).instant = true; G.S.cash += 2e6;
for (const [fn, lv] of [['bd', 'vp'], ['fin', 'director'], ['hr', 'director']] as const) { const c: any = A.genCandidate(); c.fn = fn; c.level = lv; c.salary = 200000; c.hiredDay = G.S.day; c.assign = fn === 'bd' ? 'capture' : fn === 'fin' ? 'finance' : 'hr'; G.S.employees.push(c); A.xt(c); }
for (let i = 0; i < 20; i++) { (A as any).advance(24 * 60); }
const ms = A.simMails().filter((m: any) => m.t === 'wr');
for (const m of ms.slice(-3)) { const t = A.mailText(m); console.log('---', t.subj); console.log(t.body.slice(0, 700)); }
