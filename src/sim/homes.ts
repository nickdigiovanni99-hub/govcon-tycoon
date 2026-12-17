import { lifeSaw } from './life';
// Where the founder lives: the D.C. housing ladder. You start in a rented studio in Clarendon and can rent or buy
// bigger places as the money comes in. Rent, mortgage, HOA, property tax and utilities come out of your personal
// account every month. Moving takes an afternoon and a moving crew; your furniture comes along (into the new place
// where it fits, the rest into storage), and a home you owned stays yours as a rental.
import { G, log, toast, changed, money } from './ctx';
import { post } from '../core/ledger';
import { payment, RATE, PROP_TYPES } from './realestate';
import { personal, payPersonal } from './money';
import { packHome } from './rooms';

export interface HomeDef {
  id: string; key: string; name: string; hood: string; place: string; at: [number, number, number];
  rent: number; price: number; hoa: number; util: number; prestige: number; comfort: number; movers: number;
  rooms: string; sqft: number; blurb: string;
}
export const HOMES: HomeDef[] = [
  { id: 'studio', key: 'apartment', name: 'Studio at The Ellington', hood: 'Clarendon', place: 'The Ellington', at: [1, 4, 0], rent: 1350, price: 0, hoa: 0, util: 85, prestige: 0, comfort: 0, movers: 450,
    rooms: 'Studio, 1 bath', sqft: 450, blurb: 'One room, a kitchenette and a desk by the window. The gym and the coffee shop are next door. Rent only.' },
  { id: 'onebed', key: 'home_1bed', name: 'One-bedroom at The Corcoran', hood: 'Dupont Circle', place: 'The Corcoran', at: [7, 7, 0], rent: 2650, price: 545000, hoa: 410, util: 150, prestige: 1, comfort: 2, movers: 900,
    rooms: '1 bed, 1 bath', sqft: 720, blurb: 'A real bedroom with a door that closes, a galley kitchen and a living room you can have people over in. Walk to the Circle.' },
  { id: 'condo', key: 'home_condo', name: 'Two-bedroom condo with a river view', hood: 'The Wharf', place: 'Wharf Residences', at: [5, 0, 1], rent: 4600, price: 1095000, hoa: 820, util: 230, prestige: 2, comfort: 4, movers: 1600,
    rooms: '2 bed, 1 bath, balcony', sqft: 1180, blurb: 'Floor-to-ceiling glass, a kitchen island, a second bedroom for an office, and a balcony over the water. Concierge and a gym in the building.' },
  { id: 'row', key: 'home_row', name: 'Capitol Hill rowhouse', hood: 'Capitol Hill', place: 'Sixth Street Rowhouse', at: [11, 1, 1], rent: 5900, price: 1480000, hoa: 0, util: 360, prestige: 3, comfort: 5, movers: 2400,
    rooms: '1 bed + den, 1 bath, garden', sqft: 1650, blurb: 'Exposed brick, a fireplace, a dining room and a walled brick garden. Six blocks from the Capitol, where half your customers get their budgets.' },
  { id: 'house', key: 'home_house', name: 'House in Kalorama', hood: 'Kalorama', place: 'Kalorama Residence', at: [7, 8, 1], rent: 14500, price: 4250000, hoa: 0, util: 820, prestige: 5, comfort: 8, movers: 4200,
    rooms: '2 bed, 2 bath, office, gym, pool', sqft: 4200, blurb: 'Embassy row. A great room, a chef\'s kitchen, a primary suite, a home office, a gym room, and a terrace with a plunge pool. Executives remember dinner here.' },
];
export const HOME_TAX = 0.0085, HOME_DOWN = 0.2, CLOSING = 0.02, MOVE_E = 20, MOVE_H = 4;
export const homeDef = (id?: string) => HOMES.find(h => h.id === id) || HOMES[0];
const S_ = () => G.S as any;
export interface HomeState { id: string; own: boolean; since: number; loan?: number; pay?: number; price?: number; value?: number; deposit?: number }
export function myHome(): HomeState { const S = S_(); return (S.home ||= { id: 'studio', own: false, since: S.day || 1 }); }
export const homeKey = () => homeDef(myHome().id).key;
export const homePrestige = () => homeDef(myHome().id).prestige;
export const isHomeKey = (key: string) => key === 'apartment' || key.startsWith('home_');

/** What a home costs each month, rented or owned (mortgage on the given loan). */
export function homeCosts(id: string, own: boolean, loan = 0, value?: number) {
  const h = homeDef(id), v = value ?? h.price;
  const rent = own ? 0 : h.rent, mortgage = own ? Math.round(payment(loan) * 100) / 100 : 0;
  const tax = own ? Math.round(v * HOME_TAX / 12) : 0, hoa = own ? h.hoa : 0, util = h.util;
  return { rent, mortgage, tax, hoa, util, total: Math.round((rent + mortgage + tax + hoa + util) * 100) / 100 };
}
export function currentCosts() { const m = myHome(); return homeCosts(m.id, m.own, m.loan || 0, m.value); }
/** The deal for moving into a home: what you pay up front and every month after. mode: rent | mortgage | cash */
export function homeQuote(id: string, mode: string) {
  const h = homeDef(id), m = myHome(), same = m.id === id;
  const movers = same ? 0 : h.movers;
  if (mode === 'rent') { const c = homeCosts(id, false); return { upfront: h.rent + movers, deposit: h.rent, down: 0, closing: 0, loan: 0, movers, monthly: c.total, c }; }
  const down = mode === 'cash' ? h.price : Math.round(h.price * HOME_DOWN), closing = Math.round(h.price * CLOSING), loan = h.price - down;
  const c = homeCosts(id, true, loan);
  return { upfront: down + closing + movers, deposit: 0, down, closing, loan, movers, monthly: c.total, c };
}
/** Personal money first, the rest as an owner draw from the company. */
export function canAfford(amt: number) { return personal() + Math.max(0, S_().cash) >= amt; }
function payUpfront(amt: number, m: string) {
  const S = S_(); if (amt <= 0) return;
  const fromMe = Math.min(Math.max(0, personal()), amt), fromCo = Math.round((amt - fromMe) * 100) / 100;
  S.personal = Math.round((personal() - fromMe) * 100) / 100;
  if (fromCo > 0) post(S, { d: S.day, a: 'owner', pl: 0, cash: -fromCo, m: `Owner draw: ${m}` });
  (S.plog ||= []).push({ d: S.day, amt: -amt, m }); if (S.plog.length > 200) S.plog.shift();
}
/** Why you cannot take this deal right now, or ''. */
export function homeBlock(id: string, mode: string): string {
  const h = homeDef(id), m = myHome();
  if (m.id === id && (m.own || mode === 'rent')) return m.own ? 'You own this place.' : 'You already live here.';
  if (mode !== 'rent' && !h.price) return 'This one is rent only.';
  const q = homeQuote(id, mode), reserve = q.monthly * 3;
  if (!canAfford(q.upfront + reserve)) return `You need ${money(q.upfront)} up front plus three months of costs (${money(reserve)}) in reserve. You have ${money(personal())} personally and ${money(S_().cash)} in the company.`;
  return '';
}

/** Rent or buy a home and move in. spend charges the time and energy (skipped when you only buy the place you rent). */
export function moveHome(id: string, mode: string, spend: (e: number, h: number) => string): string {
  const S = S_(), h = homeDef(id), m = myHome(), same = m.id === id;
  const why = homeBlock(id, mode); if (why) return why;
  if (!same) { const e = spend(MOVE_E, MOVE_H); if (e) return e; }
  const q = homeQuote(id, mode);
  // leaving: a rental gives the deposit back, a home you own becomes an investment rental (sell it from Founder)
  if (!same) {
    const old = homeDef(m.id);
    if (m.own) {
      const t = PROP_TYPES.find(p => p.id === (old.prestige >= 3 ? 'town' : 'rental'))!;
      (S.holdings ||= []).push({ id: 'h' + G.rng.id(), city: 'dc', type: t.id, price: m.price || old.price, value: m.value || old.price, day: m.since, loan: m.loan || 0, pay: m.pay || 0, occ: 1,
        rentMo: Math.round(old.rent * 0.95), name: `${old.place}, ${old.hood}` });
      log(`You kept your ${old.place} home as a rental. Tenants pay about ${money(Math.round(old.rent * 0.95))} a month; it shows under Founder with your other properties.`, 'good');
    } else if (m.deposit) { S.personal = Math.round((personal() + m.deposit) * 100) / 100; (S.plog ||= []).push({ d: S.day, amt: m.deposit, m: `Deposit back from ${old.place}` }); }
  }
  const label = mode === 'rent' ? `Deposit and movers: ${h.place}` : same ? `${mode === 'cash' ? 'Bought' : 'Down payment and closing on'} ${h.place}` : `${mode === 'cash' ? 'Bought' : 'Down payment and closing on'} ${h.place}, plus movers`;
  payUpfront(q.upfront, label);
  const prev = m.id;
  S.home = mode === 'rent' ? { id, own: false, since: S.day, deposit: q.deposit }
    : { id, own: true, since: same ? m.since : S.day, loan: q.loan, pay: Math.round(payment(q.loan) * 100) / 100, price: h.price, value: h.price };
  if (!same) {
    const n = packHome(homeDef(prev).key);
    log(`You moved into ${h.name.replace(/^[A-Z]/, c => c.toLowerCase())} in ${h.hood}${mode === 'rent' ? '' : mode === 'cash' ? ', bought outright' : ` with a ${money(q.loan)} mortgage`}. The movers brought ${n} piece${n === 1 ? '' : 's'} of furniture. ${money(q.monthly)} a month from your personal account.`, 'big');
    toast(`Welcome home: ${h.place}`);
  } else log(`You bought ${h.place} from the landlord${q.loan ? ` with a ${money(q.loan)} mortgage` : ''}. ${money(q.monthly)} a month now, and it builds equity.`, 'big');
  S.stats && (S.stats.moves = (S.stats.moves || 0) + 1);
  changed(); return '';
}
export function homeEquity() { const m = myHome(); return m.own ? Math.round((m.value || 0) - (m.loan || 0)) : 0; }

/** Monthly: the home's costs out of your personal account; an owned home's value drifts up with the D.C. market. */
export function homeMonth() {
  const S = S_(), m = myHome(), h = homeDef(m.id), c = currentCosts();
  if (m.own) {
    if ((m.loan || 0) > 0) { const interest = (m.loan || 0) * RATE / 12, pay = Math.min(m.pay || 0, (m.loan || 0) + interest); m.loan = Math.max(0, Math.round(((m.loan || 0) - (pay - interest)) * 100) / 100); }
    m.value = Math.round((m.value || h.price) * (1 + 0.032 / 12 + (G.rng.next() - 0.5) * 0.008));
  }
  const parts = [c.rent && `rent ${money(c.rent)}`, c.mortgage && `mortgage ${money(c.mortgage)}`, c.tax && `property tax ${money(c.tax)}`, c.hoa && `HOA ${money(c.hoa)}`, `utilities ${money(c.util)}`].filter(Boolean);
  S.personal = Math.round((personal() - c.total) * 100) / 100;
  (S.plog ||= []).push({ d: S.day, amt: -c.total, m: `Home: ${h.place} (${parts.join(', ')})` }); if (S.plog.length > 200) S.plog.shift();
  if (S.personal < 0) { const short = -S.personal; post(S, { d: S.day, a: 'owner', pl: 0, cash: -short, m: 'Owner draw to cover your home costs' }); S.personal = 0; log(`Your home costs ran ${money(short)} past your personal account; the company covered it as an owner draw.`, 'bad'); }
}

// ---------- having people over ----------
const DINING = /dining|farm_table|round_dining|bistro|patio_set|poker_table/;
export { DINING as DINING_RE };
/** A friend over for dinner: needs a table at home. Eases burnout. */
export function friendDinner(spend: (e: number, h: number) => string, hasTable: boolean): string {
  const S = S_();
  if (!hasTable) return 'You need a dining table at home first. Add one in build mode (B).';
  if (S.scene && S.scene !== 'apartment') return 'Dinner happens at your place. Head home first.';
  if (S.friendDinner === S.day) return 'You already had people over today.';
  const e = spend(6, 2.5); if (e) return e;
  payPersonal(45 + 15 * homePrestige(), 'Groceries for a dinner at home');
  S.friendDinner = S.day; lifeSaw(['friend', 'sibling', 'partner'], 8); const wb = S.wb; const relief = 5 + homePrestige();
  if (wb) { wb.day && (wb.day.rec = true); wb.burn = Math.max(0, wb.burn - relief); }
  S.energy = Math.min(S.maxEnergy, S.energy + 4);
  log(`You cooked for friends at your place. Long dinner, too much wine, a lot of laughing. Burnout -${relief}.`, 'good'); changed(); return '';
}
