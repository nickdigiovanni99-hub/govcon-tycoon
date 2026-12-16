// Autonomy check: load a save, optionally hire a capture manager and a proposal manager, then sleep through
// days with no founder actions and count what the staff got done on their own.
// Run: npx esbuild harness/autonomy.ts --bundle --platform=node --outfile=.autonomy.cjs --log-level=warning && node .autonomy.cjs state3.json 180 [hire]
import * as A from '../src/api';
const { G } = A;
const [file, daysArg, mode] = process.argv.slice(2);
if (file === 'fresh') { A.newGame('capture', { name: 'Bot', company: 'Bot Co', look: {} as any, certs: ['WOSB'] }, 4242); G.instant = true; A.doAction('register'); G.S.cash += 400000; }
else { const raw = JSON.parse(require('fs').readFileSync(file, 'utf8')); A.setState(A.migrate(raw)); A.scheduleOnramps(); G.S.busy = undefined; G.instant = true; }
const S = G.S;
function addStaff(fn: A.FnId, level: string, assign: string) {
  const p = A.genCandidate(); Object.assign(p, { fn, level, skill: 6, assign, title: undefined, salary: A.marketPay(fn, level, 'None'), hiredDay: S.day, mode: 'remote', wantsMode: 'any' });
  S.employees.push(p); A.staffChanged(); return p;
}
if (mode?.startsWith('hire')) for (const v of Object.keys(A.VENDORS)) if (!A.vendorOn(v)) A.setVendor(v, true); // one-time setup: outsource the back office
if (mode === 'hire') { addStaff('bd', 'senior', 'bd'); addStaff('prop', 'senior', 'prop'); addStaff('recruit', 'mid', 'recruit'); }
if (mode === 'hire-only') { addStaff('bd', 'senior', 'bd'); addStaff('prop', 'senior', 'prop'); }
if (mode === 'hire2') { addStaff('bd', 'senior', 'bd'); addStaff('bd', 'mid', 'bd'); addStaff('prop', 'senior', 'prop'); addStaff('prop', 'mid', 'prop'); addStaff('recruit', 'mid', 'recruit'); }
const st0 = { ...S.stats }, lines: string[] = [];
A.bus.on(e => { if (e.type === 'log') lines.push(`d${S.day} ${e.text}`); });
const days = +(daysArg || 180);
for (let d = 0; d < days && !S.gameOver; d++) A.sleep();
const keys = /qualif|passed|handed|picked up|submitted|WON|Lost|answered the sources|met |review of|team is full/i;
const shown = lines.filter(l => keys.test(l));
console.log(shown.slice(0, +(process.env.N || 40)).join('\n'));
console.log(`\n${file} ${mode || 'as-is'}: ${days} days, employees ${S.employees.length} (bd ${A.wsCount('bd').toFixed(1)}, prop ${A.wsCount('prop').toFixed(1)}), bids +${S.stats.bids - st0.bids}, wins +${S.stats.wins - st0.wins}, losses +${S.stats.losses - st0.losses}, contracts ${S.contracts.length}, open props ${S.props.filter(p => !p.submitted).length}, tracked ${S.opps.filter(o => o.tracked).length}, cash ${A.moneyShort(S.cash)}${S.gameOver ? ' GAME OVER' : ''}`);
if (process.env.GREP) console.log(lines.filter(l => new RegExp(process.env.GREP!, 'i').test(l)).slice(0, 30).join('\n'));
