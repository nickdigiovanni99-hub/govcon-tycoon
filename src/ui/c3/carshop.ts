// Dialogs for the car places: the gas station (fill up, a set amount, a car wash) and Potomac Auto Care (inspection,
// maintenance, collision repair with or without insurance, upgrades, paint and window tint). Prices and effects live
// in src/sim/carcare.ts; payment comes out of your personal account (the company covers a shortfall).
import * as A from '../../api';
import { UI } from '../hooks';

const PAINTS: [string, string][] = [['Graphite black', '#1d1f23'], ['Alpine white', '#e9e6df'], ['Silver', '#8a9099'], ['Racing red', '#a33b32'], ['Navy blue', '#2f4a6b'],
  ['British green', '#2f5d50'], ['Sunset orange', '#c46a3c'], ['Royal purple', '#5b3a6b'], ['Gold', '#c9a23a'], ['Electric blue', '#2a63c9']];

export function carPlace(p: { name: string; kind: string; blurb: string }, opts: { onPaint: (c: string) => void }) {
  const S = A.G.S as any;
  if ((S.city || 'dc') !== A.homeCityOf()) return UI.showDialog({ name: p.name, role: '', text: `You came by taxi. Your car is back in ${A.cityOf(A.homeCityOf()).name}.`, choices: [] });
  if (p.kind === 'gas') return gas(p);
  return shop(p, opts);
}

const done = (again: () => void) => (e: string) => { if (e) A.toast(e, 'bad'); else A.toast('Done'); UI.afterAction(); again(); };

function gas(p: { name: string; blurb: string }) {
  const S = A.G.S as any, c = A.carCond(), tank = A.TANK[c.model] || 15, q = A.fillQuote(c), price = A.gasPrice(c.model), again = () => gas(p);
  const name = (A.CAR_MODELS as any)[c.model]?.name || 'car';
  const text = `${p.blurb}\n\n${c.model === 'coupe' || c.model === 'lux' ? 'Premium' : 'Regular'} is ${A.money(price)}${(price % 1).toFixed(2).slice(1)}/gal today. Your ${name} has ${c.fuel.toFixed(1)} of ${tank} gallons.` +
    (q.gal > 0.05 ? ` Filling it up takes ${q.gal.toFixed(1)} gal: ${A.money(q.cost)}.` : ' The tank is full.') + `\n\nYou have ${A.money(A.personal())} in your personal account.`;
  const ch: { label: string; fn: () => void }[] = [];
  if (q.gal > 0.05) ch.push({ label: `Fill it up (${A.money(q.cost)})`, fn: () => done(again)(A.refuel(c)) });
  for (const amt of [20, 40]) if (q.cost > amt + 1) ch.push({ label: `Pump $${amt}`, fn: () => done(again)(A.refuel(c, amt)) });
  if (c.tyres < 0.999 || c.broken === 'flat') ch.push({ label: 'Check the tyre pressure (free)', fn: () => { A.toast(c.broken === 'flat' ? 'One tyre is flat. The air hose will not fix that: see a mechanic.' : `Tyres aired up. Tread left: ${Math.round(c.tyres * 100)}%.`); again(); } });
  ch.push({ label: 'Grab a coffee and a snack ($6.40)', fn: () => { if (A.payPersonal(6.4, 'Gas station coffee')) { S.energy = Math.min(S.maxEnergy || 100, (S.energy || 0) + 4); A.toast('Coffee: +4 energy'); } UI.afterAction(); } });
  UI.showDialog({ name: p.name, role: 'Gas station', text, choices: ch });
}

function shop(p: { name: string; blurb: string }, opts: { onPaint: (c: string) => void }) {
  const c = A.carCond(), P = A.shopPrices(c), again = () => shop(p, opts), pc = (x: number) => Math.round(x * 100) + '%';
  const ch: { label: string; fn: () => void }[] = [];
  const job = (label: string, j: string, arg?: string) => ch.push({ label, fn: () => done(again)(A.shopJob(c, j, arg)) });
  if (c.broken === 'flat') job(`Fix the flat tyre (${A.money(P.flat)})`, 'flat');
  if (P.body > 1) {
    job(`Collision repair: straighten and paint (${A.money(P.body)})`, 'body');
    if (P.body > 600) job(`Collision repair through insurance (${A.money(Math.min(500, P.body))} deductible, premium goes up)`, 'bodyIns');
  }
  if (c.engine < 0.97) job(`Engine repair to ${pc(1)} (${A.money(P.engine)}, now ${pc(c.engine)})`, 'engine');
  if (c.oil < 0.85) job(`Oil change (${A.money(P.oil)}, oil life ${pc(c.oil)})`, 'oil');
  job(`Full service: oil, filters, fluids, battery charge (${A.money(P.oil + 129)})`, 'service');
  if (c.tyres < 0.9 || c.broken === 'flat') job(`Four new tyres (${A.money(P.tyres)}, tread ${pc(c.tyres)})`, 'tyres');
  if (c.pads < 0.9) job(`Brake pads and rotors (${A.money(P.pads)}, pads ${pc(c.pads)})`, 'pads');
  if (c.battH < 0.85 || c.batt < 0.5) job(`New battery (${A.money(P.battery)}, health ${pc(c.battH)})`, 'battery');
  ch.push({ label: 'Performance upgrades', fn: () => upgrades(p, opts) });
  ch.push({ label: `Paint and window tint (respray ${A.money(P.up.paint)})`, fn: () => paintShop(p, opts) });
  ch.push({ label: c.trans === 'manual' ? 'Switch the gearbox back to automatic mode (free)' : 'Set the gearbox to manual mode (free; Q/E to shift)', fn: () => { c.trans = c.trans === 'manual' ? 'auto' : 'manual'; const st = (window as any).__c3?.st; if (st) st.manual = c.trans === 'manual'; again(); } });
  const hist = c.log.slice(-3).reverse().map(l => `  ${A.dateLabel(l.d, { month: 'short', day: 'numeric' })}, ${l.mi.toLocaleString('en-US')} mi: ${l.m}`).join('\n');
  UI.showDialog({ name: p.name, role: 'Auto shop', text: `${p.blurb}\n\nInspection: ${A.carReport(c)}${hist ? `\n\nService history:\n${hist}` : ''}\n\nYou have ${A.money(A.personal())} in your personal account.`, choices: ch });
}

function upgrades(p: { name: string; blurb: string }, opts: { onPaint: (c: string) => void }) {
  const c = A.carCond(), P = A.shopPrices(c), back = () => upgrades(p, opts);
  const ch: { label: string; fn: () => void }[] = [];
  const names = A.UP_NAMES as any;
  for (const kind of ['engine', 'tyres', 'brakes', 'susp'] as const) {
    const list = (P.up as any)[kind] as number[];
    for (let n = 1; n < list.length; n++) if ((c.up as any)[kind] !== n) ch.push({ label: `${names[kind][n]}: ${A.money(list[n])}`, fn: () => done(back)(A.shopJob(c, 'up', kind + ':' + n)) });
  }
  ch.push({ label: 'Back to the service desk', fn: () => shop(p, opts) });
  const cur = `Fitted now: engine ${names.engine[c.up.engine].toLowerCase()}, ${names.tyres[c.up.tyres].toLowerCase()}, brakes ${names.brakes[c.up.brakes].toLowerCase()}, suspension ${names.susp[c.up.susp].toLowerCase()}.`;
  UI.showDialog({ name: p.name, role: 'Performance', text: `Tunes add torque (and burn a bit more fuel; insurers charge a little more). Stickier tyres grip harder and wear a little slower. Bigger brakes stop shorter and wear slower. Stiffer suspension rolls less and keeps more grip in fast corners.\n\n${cur}`, choices: ch });
}

function paintShop(p: { name: string; blurb: string }, opts: { onPaint: (c: string) => void }) {
  const c = A.carCond(), P = A.shopPrices(c), back = () => paintShop(p, opts), names = A.UP_NAMES as any;
  const ch: { label: string; fn: () => void }[] = [];
  for (const [n, col] of PAINTS) ch.push({ label: `Respray: ${n} (${A.money(P.up.paint)})`, fn: () => { const e = A.shopJob(c, 'paint', col); if (!e) opts.onPaint(col); done(back)(e); } });
  for (let n = 1; n < P.up.tint.length; n++) if (c.up.tint !== n) ch.push({ label: `${names.tint[n]}: ${A.money(P.up.tint[n])}`, fn: () => done(back)(A.shopJob(c, 'up', 'tint:' + n)) });
  ch.push({ label: 'Back to the service desk', fn: () => shop(p, opts) });
  UI.showDialog({ name: p.name, role: 'Paint and tint', text: `A full respray in a new color takes out light scratches too. Tint: ${names.tint[c.up.tint].toLowerCase()} now.`, choices: ch });
}
