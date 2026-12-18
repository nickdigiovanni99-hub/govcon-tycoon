import { G, log, toast, money } from './ctx';
import { clearAmenities } from './amenities';
import { OFFICES } from '../config/balance';
import { BALANCE as B, LEVELS } from '../config/balance';
import { AGENCIES, COMPANY_PREFIX, COMPANY_SUFFIX, FUNCTIONS, SERVICES, type ServiceDomain } from '../config/content';
import { clamp } from '../core/modifiers';
import { post } from '../core/ledger';
import { branchSeats, seatsUsed, ttm, addRep, staffChanged } from './derived';
import { genCandidate, salaryFor } from './people';
import { checkAchievements } from './achievements';
import { itJoin } from './itops';
import { buyer } from './opps';

export function leaseOffice(id: string) {
  const S = G.S, o = OFFICES.find(x => x.id === id)!;
  if (seatsUsed() > o.seats + branchSeats()) { toast('Too many people in seats for that office.', 'bad'); return; }
  // owned space: leaving it sells it back at 90% (brokers and transfer tax take the rest)
  const cur = OFFICES.find(x => x.id === S.office), sale = cur && cur.price ? Math.round(cur.price * 0.9) : 0;
  const cost = o.price || o.rent * 2;
  if (S.cash + sale < cost) { toast(o.price ? `You need ${money(cost)} to buy the ${o.name.toLowerCase()}.` : `You need ${money(cost)} for the deposit.`, 'bad'); return; }
  if (sale) { post(S, { d: S.day, a: 'equity', pl: 0, cash: sale, m: 'Sold: ' + cur!.name }); log(`You sold the ${cur!.name.toLowerCase()} for ${money(sale)}.`); }
  if (cost) post(S, { d: S.day, a: o.price ? 'equity' : 'facilities', pl: o.price ? 0 : -cost, cash: -cost, m: (o.price ? 'Purchase: ' : 'Deposit: ') + o.name });
  S.office = id;
  if (clearAmenities()) log('Your old build-out stays with the old lease. The new space starts bare.');
  log(o.price ? `You bought the ${o.name.toLowerCase()} for ${money(o.price)}. Running costs are ${money(o.rent)} a month.` : `You moved into a ${o.name.toLowerCase()} for ${money(o.rent)} a month.`, 'big'); checkAchievements();
}
export function genAcqTarget() {
  const S = G.S, A = B.acquisitions, rng = G.rng;
  const size = rng.int(4, 40), rev = size * rng.range(160000, 230000);
  const mult = rng.range(A.multMin, A.multMax) * (S.player.bg === 'finance' ? A.financePerk : 1) * (S.employees.some(e => e.fn === 'fin' && e.level === 'c') ? A.cfoPerk : 1);
  return { id: rng.id(), name: rng.pick(COMPANY_PREFIX) + ' ' + rng.pick(COMPANY_SUFFIX), size, rev: Math.round(rev), price: Math.round(rev * mult / 1000) * 1000,
    domain: rng.pick(Object.keys(SERVICES) as ServiceDomain[]), agency: rng.pick(AGENCIES).id, cert: rng.chance(0.3) ? rng.pick(['8(a)', 'HUBZone']) : null };
}
export function dailyAcq() {
  const S = G.S, A = B.acquisitions;
  if (ttm() >= A.unlockTtm && S.acqTargets.length < A.maxTargets && G.rng.chance(A.spawnChance)) S.acqTargets.push(genAcqTarget());
}
export function acquire(tid: string) {
  const S = G.S, t = S.acqTargets.find(x => x.id === tid); if (!t) return;
  if (S.cash < t.price) { toast('Not enough cash.', 'bad'); return; }
  post(S, { d: S.day, a: 'acquisition', pl: 0, cash: -t.price, m: 'Acquired ' + t.name });
  const fte = Math.max(1, Math.round(t.size * 0.85));
  const c = { id: G.rng.id(), title: `${SERVICES[t.domain][0]} (acquired)`, agency: t.agency, tier: 'sb', annual: t.rev, months: 36, monthsDone: 6,
    lcats: [{ fn: t.domain, n: fte }], ctype: 'tm', office: buyer(t.agency).id, selfDays: 0, cpars: [4, 4, 3], avgCpars: 3.7, prime: null, setAside: 'SB', startDay: S.day, badMonths: 0 };
  S.contracts.push(c as any);
  for (let i = 0; i < t.size; i++) {
    const p = genCandidate(); p.fn = i === 0 ? 'pm' : t.domain; p.salary = salaryFor(p.fn, p.level, p.clearance);
    p.mode = 'remote'; p.morale = 55; p.hiredDay = S.day; p.assign = i < fte ? 'c:' + c.id : FUNCTIONS[p.fn].ws; S.employees.push(p); itJoin(p); // laptops and accounts on day one
  }
  staffChanged();
  S.pastPerf.push({ title: t.name + ' legacy work', agency: t.agency, rating: 4 });
  S.acqTargets = S.acqTargets.filter(x => x.id !== tid); S.stats.acquisitions++;
  addRep(6);
  log(`You acquired ${t.name}: ${t.size} people and ${money(t.rev)} in revenue.`, 'big'); checkAchievements();
}
void LEVELS;
