// Personal life smoke test: meet, date, marry, have a kid, then neglect a partner until they leave.
import * as A from '../src/api';
import { G } from '../src/sim/ctx';
A.newGame('grad', { name: 'Bot Smith', company: 'Bot Co', look: {} as any }, 777); (G as any).instant = true; G.S.cash += 2e6; (G.S as any).personal = 300000;
const S = G.S as any, L = A.myLife(), day = (n = 1) => { for (let i = 0; i < n; i++) (A as any).advance(24 * 60); };
const say = (m: string) => console.log(`day ${S.day} [${L.status}] ${m}`);
const eve = () => { S.hour = 18; S.energy = S.maxEnergy; S.busy = undefined; };
L.ppl = L.ppl.filter(p => p.rel !== 'partner'); L.status = 'single';
say('people: ' + L.ppl.map(p => `${p.name} (${p.rel} ${Math.round(p.bond)})`).join(', '));
for (let i = 0; i < 12 && !L.crush; i++) { eve(); const r = A.doAction('lifeStep', 'setup'); if (r) say('setup: ' + r); day(15); }
say('crush ' + JSON.stringify(L.crush)); eve(); say('ask out: ' + (A.doAction('lifeStep', 'askOut') || 'ok'));
const p = () => A.partnerOf();
for (let w = 0; w < 120 && (L.status as string) !== 'married'; w++) {
  eve(); if (p()) A.doAction('life', 'partner|date');
  const st = A.nextStep(); if (st?.ok && st.act) { eve(); say(`${st.label}: ${A.doAction('lifeStep', st.act) || 'ok'}`); }
  if (!p() && !L.crush) { eve(); A.doAction('lifeStep', 'setup'); } else if (L.crush) { eve(); A.doAction('lifeStep', 'askOut'); }
  day(3);
}
say(`partner ${p()?.name} bond ${Math.round(p()?.bond || 0)} personal $${Math.round(S.personal)}`);
for (let w = 0; w < 200 && !L.ppl.some(x => x.rel === 'kid'); w++) { eve(); A.doAction('life', 'partner|date'); const st = A.nextStep(); if (st?.ok && st.act === 'kids') say('kids: ' + (A.doAction('lifeStep', 'kids') || 'ok')); day(3); }
say('family: ' + L.ppl.map(x => `${x.name} ${x.rel} ${Math.round(x.bond)}`).join(', '));
const d0 = S.day; while (p() && S.day - d0 < 400) day(1);
say(`after ${S.day - d0} days of neglect: partner ${p() ? 'still here' : 'gone'}; burnout ${A.burnout()}; personal $${Math.round(S.personal)}`);
console.log(S.log.filter((l: any) => /birthday|married|born|divorce|ended it|met |dating|proposed|official/i.test(l.text)).slice(0, 14).map((l: any) => `  d${l.day}: ${l.text}`).join('\n'));
