// Every city you can fly to. D.C. is hand-built (config/city.ts); the rest are laid out from
// district maps so each one has its own shape: a coast, a river, a downtown, its federal buyers.
import { GRID, MAP, RIVER, MEGAS, BLOCKS, PLACES, type Block, type Mega, type Place } from './city';
import { PRIMES } from './content';

export interface CityDef {
  id: string; name: string; state: string; blurb: string; perks: string;
  flightH: number; fare: number; hotel: number; condo: number;
  grid: typeof GRID; map: typeof MAP; river: { x0: number; x1: number; bridges: number[] }; coast?: 'west' | 'east';
  megas: Mega[]; blocks: Block[]; places: Place[]; label: string;
  /** Tree sprites for streets and parks (palms out west, pines up north). */
  trees?: string[];
}

const NO_RIVER = { x0: -9999, x1: -9998, bridges: [] as number[] };
const h = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const pick = <T,>(arr: T[], n: number) => arr[Math.floor(h(n) * arr.length) % arr.length];

const FILL: Record<string, string[]> = {
  down: ['tower_blue', 'tower_teal', 'tower_dark', 'office_stone', 'office_gray', 'hotel', 'garage'],
  gov: ['civic', 'brutalist', 'gov_tower', 'office_stone', 'office_gray'],
  mid: ['office_brick', 'office_gray', 'retail', 'apartments', 'garage', 'hotel'],
  res: ['rowhouses', 'apartments', 'rowhouses', 'retail', 'apartments'],
  base: ['hangar', 'brutalist', 'hangar', 'gov_tower_w', null as any],
  strip: ['hotel', 'tower_dark', 'hotel', 'tower_teal', 'retail'],
};
type Style = { down?: string[]; gov?: string[]; mid?: string[]; res?: string[]; base?: string[]; strip?: string[]; trees?: string[]; monuments?: Record<string, string>; models?: Record<string, string> };
const PALMS = ['palm_a', 'palm_b', 'palm_a', 'tree_a'], PINES = ['pine_a', 'pine_b', 'tree_c'];

// Each city's own skyline. Districts not listed fall back to FILL.
const STYLES: Record<string, Style> = {
  nyc: { down: ['deco_tower', 'deco_tower_b', 'tower_dark', 'tower_blue', 'deco_tower', 'office_stone'], gov: ['civic', 'gov_tower', 'deco_tower_b', 'office_stone'],
    mid: ['brownstones', 'office_brick', 'deco_tower_b', 'apartments', 'retail'], res: ['brownstones', 'brownstones', 'apartments', 'retail', 'brownstones'],
    monuments: { '4,3': 'liberty' }, models: { nyc_tower: 'deco_tower', nyc_fed: 'tower_dark' } },
  la: { down: ['tower_blue', 'tower_teal', 'glass_mid_b', 'hotel', 'stucco_b'], mid: ['stucco', 'stucco_b', 'retail', 'glass_mid', 'stucco'],
    res: ['stucco', 'stucco', 'retail', 'stucco_b', 'apartments'], trees: PALMS, monuments: { '5,4': 'observatory' }, models: { la_beach: 'pier', la_tower: 'glass_mid_b', la_county: 'gov_tower' } },
  sd: { down: ['tower_teal', 'tower_blue', 'hotel', 'stucco_b', 'glass_mid'], mid: ['stucco', 'stucco_b', 'retail', 'glass_mid'],
    res: ['stucco', 'stucco', 'stucco_b', 'retail'], trees: PALMS, monuments: { '6,4': 'bell_tower' }, models: { sd_marina: 'marina', sd_tower: 'glass_mid', sd_county: 'stucco_b' } },
  mia: { down: ['tower_teal', 'tower_blue', 'deco_yellow', 'hotel', 'tower_teal'], mid: ['deco_pink', 'deco_mint', 'deco_yellow', 'retail', 'stucco'],
    res: ['deco_mint', 'deco_pink', 'stucco', 'deco_yellow', 'retail'], trees: PALMS, monuments: { '3,4': 'lighthouse' }, models: { mia_marina: 'marina', mia_beach: 'pier', mia_tower: 'tower_teal', mia_county: 'gov_tower' } },
  hsv: { down: ['glass_mid_b', 'office_gray', 'tower_teal', 'hotel'], mid: ['glass_mid', 'office_gray', 'retail', 'apartments', 'glass_mid'],
    res: ['rowhouses', 'apartments', 'retail', 'stucco'], monuments: { '8,0': 'rocket' }, models: { hsv_park: 'glass_mid_b', hsv_city: 'gov_tower' } },
  ric: { mid: ['office_brick', 'rowhouses', 'retail', 'brownstones', 'office_stone'], res: ['rowhouses', 'brownstones', 'rowhouses', 'retail', 'apartments'],
    models: { ric_state: 'state_capitol' } },
  las: { down: ['casino_tower', 'tower_dark', 'hotel', 'tower_teal'], strip: ['hotel', 'deco_yellow', 'tower_dark', 'hotel', 'tower_teal', 'stucco_b'],
    mid: ['stucco', 'stucco_b', 'retail', 'garage'], res: ['stucco', 'stucco', 'stucco_b', 'retail'], trees: PALMS, monuments: { '7,4': 'vegas_sign' }, models: { las_casino: 'casino_tower', las_county: 'glass_mid' } },
  sea: { down: ['tower_dark', 'tower_blue', 'glass_mid_b', 'tower_teal', 'glass_mid_b'], mid: ['glass_mid', 'glass_mid_b', 'office_brick', 'apartments', 'retail'],
    res: ['apartments', 'rowhouses', 'glass_mid', 'apartments'], trees: PINES, monuments: { '5,3': 'obs_tower' }, models: { sea_marina: 'marina', sea_tower: 'glass_mid_b', sea_county: 'office_gray' } },
  cle: { down: ['deco_tower_b', 'tower_dark', 'office_stone', 'office_brick'], mid: ['office_brick', 'brownstones', 'retail', 'garage', 'apartments'],
    res: ['rowhouses', 'brownstones', 'apartments', 'retail'], monuments: { '3,3': 'glass_pyramid' }, models: { cle_ohio: 'gov_tower' } },
};
const WIDE = new Set(['hangar', 'brutalist', 'civic', 'civic_wide', 'state_capitol']);

/**
 * Build a city from rows of district letters, one character per block (row 0 is the low-y edge).
 * D downtown  G government  M mixed  R residential  B military base  S casino strip
 * P park  W water  L beach
 */
function layout(id: string, rows: string[], places: Place[], river = NO_RIVER) {
  const st = STYLES[id] || {}, fill = (t: string) => (st as any)[t] || FILL[t];
  const cols = rows[0].length, nrows = rows.length, blocks: Block[] = [];
  const placeAt = new Set(places.filter(p => Array.isArray(p.at)).map(p => (p.at as number[]).slice(0, 2).join(',')));
  rows.forEach((row, j) => [...row].forEach((c, i) => {
    const seed = id.length * 1000 + i * 37 + j * 101;
    const forced = placeAt.has(i + ',' + j);
    if (c === 'W') { blocks.push({ i, j, kind: 'water' }); return; }
    if (c === 'L') {
      const lm = places.find(p => Array.isArray(p.at) && p.at[0] === i && p.at[1] === j && p.at[2] < 0);
      if (!forced || lm) { blocks.push({ i, j, kind: 'beach' as any, monument: lm ? st.models?.[lm.id] : undefined } as any); return; }
    }
    if (c === 'P' && !forced) { const mon = st.monuments?.[i + ',' + j]; blocks.push({ i, j, kind: 'park', trees: mon ? 6 : 6 + Math.floor(h(seed) * 10), monument: mon } as any); return; }
    const type = ({ D: 'down', G: 'gov', M: 'mid', R: 'res', B: 'base', S: 'strip', P: 'mid', L: 'res' } as any)[c] || 'mid';
    if (type === 'base' || type === 'gov') {
      // wide blocks: two 72 x 36 lots, room for hangars and civic halls
      const wide = (m: string | null) => !m ? null : WIDE.has(m) ? m : m.endsWith('_w') ? m : m + '_w';
      const src = type === 'base' ? FILL.base : ['civic', 'brutalist', 'civic_wide', ...fill('gov')];
      blocks.push({ i, j, kind: 'lots', wide: true, lots: [0, 1].map(k => wide(pick(src, seed + k * 7) ?? null)), trees: type === 'base' ? 6 : undefined });
      return;
    }
    const lots: (string | null)[] = [0, 1, 2, 3].map(k => (pick(fill(type), seed + k * 7) as string) ?? null);
    // the casino skyline gets one casino tower per block at most
    blocks.push({ i, j, kind: 'lots', lots: lots.map((m, k) => m === 'casino_tower' && lots.indexOf(m) !== k ? 'hotel' : m), trees: type === 'base' ? 6 : undefined });
  }));
  // a place needs a building in its quadrant
  for (const p of places) if (Array.isArray(p.at) && p.at[2] >= 0) {
    const b = blocks.find(q => q.i === (p.at as number[])[0] && q.j === (p.at as number[])[1]);
    if (!b || !b.lots) continue;
    const k = p.at[2], want = (p.kind as string) === 'airport' ? 'terminal' : st.models?.[p.id];
    if (want) b.lots[k] = b.wide && !WIDE.has(want) && !want.endsWith('_w') ? want + '_w' : !b.wide && want.endsWith('_w') ? want.slice(0, -2) : want;
    else if (!b.lots[k]) b.lots[k] = b.wide ? 'office_gray_w' : 'office_gray';
  }
  return { grid: { cols, rows: nrows, pitch: 90, road: 18, block: 72 }, map: { w: 18 + cols * 90, h: 18 + nrows * 90 }, blocks, river };
}
const colRiver = (col: number, bridges: number[]) => ({ x0: 18 + col * 90, x1: 90 + col * 90, bridges });

// Places every city shares the shape of.
const common = (id: string, at: Record<string, [number, number, number]>, names: Record<string, string>): Place[] => [
  { id: id + '_airport', name: names.airport, kind: 'airport' as any, at: at.airport, blurb: 'Flights to every contracting hub. Rental counters closed: taxis wait outside.' },
  { id: id + '_hotel', name: names.hotel, kind: 'hotel', at: at.hotel, blurb: 'Your room is booked whenever you are in town without a place of your own.' },
  { id: id + '_gym', name: names.gym, kind: 'club', at: at.gym, blurb: 'Day passes for travelers, monthly memberships for locals.', cost: '$35 day pass' },
  { id: id + '_food', name: names.food, kind: 'restaurant', at: at.food, blurb: 'The local favorite for business lunches.' },
  { id: id + '_realty', name: names.realty, kind: 'realty' as any, at: at.realty, blurb: 'Condos for executives who come to town often.' },
];

const CITY_LIST: CityDef[] = [];
function add(c: Omit<CityDef, 'grid' | 'map' | 'river' | 'blocks' | 'megas'> & { rows: string[]; riverCol?: number; bridges?: number[] }) {
  const L = layout(c.id, c.rows, c.places, c.riverCol != null ? colRiver(c.riverCol, c.bridges || []) : NO_RIVER);
  CITY_LIST.push({ ...c, ...L, megas: [], trees: STYLES[c.id]?.trees } as CityDef);
}

// ---------- D.C. (hand-built) ----------
CITY_LIST.push({
  id: 'dc', name: 'Washington, D.C.', state: 'DC', label: 'Washington, D.C.', blurb: 'Home. Every agency headquarters, every prime, every networking night.',
  perks: 'Agency headquarters, the primes, the Pentagon.', flightH: 0, fare: 0, hotel: 0, condo: 0,
  grid: GRID, map: MAP, river: RIVER, megas: MEGAS, blocks: BLOCKS,
  places: [...PLACES, { id: 'dc_airport', name: 'Reagan National Airport', kind: 'airport' as any, at: 'airport', blurb: 'Flights to every contracting hub. Off Airport Access Rd, south of Crystal City.' }],
});

add({ id: 'nyc', name: 'New York City', state: 'NY', label: 'New York', blurb: 'The biggest market in the country, finance and federal both.', perks: 'FEMA Region 2, VA New York Harbor, rooftop bars full of bankers.',
  flightH: 1.5, fare: 289, hotel: 459, condo: 1450000,
  rows: ['WRRMMDDDW', 'WRMMDDDDW', 'WRMGGDDDW', 'WRMMPPDMW', 'WRMMPPMRW', 'WRRMMMRRW', 'WRRRMRRRW', 'WRRRRRRRW'],
  places: [...common('nyc', { airport: [7, 7, 0], hotel: [5, 1, 1], gym: [3, 1, 0], food: [6, 0, 2], realty: [3, 5, 0] }, { airport: 'LaGuardia Airport', hotel: 'The Hudson Grand', gym: 'Midtown Athletic Club', food: 'Delmonico Row', realty: 'Manhattan Residential' }),
    { id: 'nyc_fed', name: '26 Federal Plaza', kind: 'agency', at: [3, 2, 1], agencies: ['dhs', 'va'], offices: ['dhs.fema2', 'va.nyh'], blurb: 'The federal tower downtown: FEMA Region 2 and the VA.' } as any,
    { id: 'nyc_tower', name: 'One Liberty Tower', kind: 'tower', at: [6, 1, 0], tenants: [PRIMES[1], PRIMES[4], 'Hudson Analytics', 'Empire Federal'], blurb: 'Financial district tower. Two primes run their civilian groups from here.' },
    { id: 'nyc_city', name: 'NYC Office of Technology and Innovation', kind: 'local', at: [4, 2, 0], offices: ['sled.nycoti'], blurb: 'The city buys software and services by the billion.' } as any,
    { id: 'nyc_roof', name: 'Skyline Rooftop', kind: 'venue', at: [6, 2, 3], blurb: 'Networking nights Tuesday and Thursday, 5 to 10 PM. Bring business cards.' }] });

add({ id: 'la', name: 'Los Angeles', state: 'CA', label: 'Los Angeles', blurb: 'Space country. Space Systems Command buys satellites and ground systems here.', perks: 'Space Systems Command at Los Angeles AFB, beaches, the space primes.',
  flightH: 5.5, fare: 412, hotel: 329, condo: 1180000,
  rows: ['LLMMRRRRM', 'LLMBBMRRM', 'LLMBBMDDM', 'LLRMMMDDM', 'LLRRMPMMR', 'LLRRRRRRR', 'LLRRPRRRR'],
  places: [...common('la', { airport: [2, 0, 0], hotel: [6, 2, 1], gym: [2, 4, 0], food: [7, 3, 0], realty: [5, 5, 0] }, { airport: 'LAX', hotel: 'The Bonaventure', gym: 'Muscle Beach Club', food: 'Sunset Grill', realty: 'Westside Properties' }),
    { id: 'la_ssc', name: 'Los Angeles Air Force Base', kind: 'agency', at: [3, 1, 0], agencies: ['usaf'], offices: ['usaf.ssc'], blurb: 'Home of Space Systems Command. Badge or escort required.' } as any,
    { id: 'la_tower', name: 'El Segundo Aerospace Center', kind: 'tower', at: [5, 2, 0], tenants: [PRIMES[0], PRIMES[6], 'Pacific Orbital', 'Mesa Ground Systems'], blurb: 'The space primes, a block from the base.' },
    { id: 'la_beach', name: 'Manhattan Beach Pier', kind: 'landmark', at: [1, 3, -1], blurb: 'Surfers at dawn, satellite engineers at lunch.' },
    { id: 'la_county', name: 'L.A. County Hall of Administration', kind: 'local', at: [6, 3, 1], offices: ['sled.lacounty'], blurb: 'The largest county government in the country buys IT, health systems and help desks.' } as any] });

add({ id: 'sd', name: 'San Diego', state: 'CA', label: 'San Diego', blurb: 'A Navy town. NIWC Pacific and the fleet buy IT, cyber and ships here.', perks: 'Naval Base San Diego, NIWC Pacific, the marina and CEO yachts.',
  flightH: 5.5, fare: 398, hotel: 289, condo: 980000,
  rows: ['WWBBBMRRR', 'WWBBBMRRR', 'WWMMDDMRR', 'WWLMDDMRR', 'WWLLMMPRR', 'WWLLRRRRR'],
  places: [...common('sd', { airport: [5, 3, 1], hotel: [4, 2, 0], gym: [6, 2, 0], food: [5, 2, 2], realty: [6, 5, 0] }, { airport: 'San Diego International', hotel: 'The Gaslamp Grand', gym: 'Coronado Fitness', food: 'Harborside Fish House', realty: 'Bay Point Realty' }),
    { id: 'sd_navy', name: 'Naval Base San Diego', kind: 'agency', at: [3, 0, 0], agencies: ['navy'], offices: ['navy.niwcpac', 'navy.navwar'], blurb: 'The Navy\'s Pacific fleet and its IT buyers. Badge or escort required.' } as any,
    { id: 'sd_tower', name: 'Point Loma Tech Park', kind: 'tower', at: [5, 1, 0], tenants: [PRIMES[5], PRIMES[2], 'Harbor Cyber', 'Pacific Fleet Services'], blurb: 'Navy IT contractors around the corner from the base.' },
    { id: 'sd_marina', name: 'Harbor Island Marina', kind: 'marina' as any, at: [3, 3, 2], blurb: 'Yachts, sailboats, and executives who invite their partners out on the bay.' },
    { id: 'sd_county', name: 'San Diego County Operations Center', kind: 'local', at: [4, 3, 0], offices: ['sled.sdcounty'], blurb: 'County purchasing. California small business rules apply.' } as any] });

add({ id: 'mia', name: 'Miami', state: 'FL', label: 'Miami', blurb: 'SOUTHCOM, the Coast Guard, and deals done on boats.', perks: 'U.S. Southern Command in Doral, beaches, yachts.',
  flightH: 2.5, fare: 268, hotel: 349, condo: 890000,
  rows: ['RRMMDDLWW', 'RBBMDDLWW', 'RBBMDMLWW', 'RRMMMMLWW', 'RRRPRRLWW'],
  places: [...common('mia', { airport: [0, 0, 0], hotel: [4, 1, 1], gym: [5, 2, 0], food: [5, 0, 1], realty: [5, 3, 0] }, { airport: 'Miami International', hotel: 'The Brickell Palm', gym: 'South Beach Iron', food: 'Calle Ocho Cafe', realty: 'Biscayne Realty' }),
    { id: 'mia_southcom', name: 'U.S. Southern Command', kind: 'agency', at: [1, 1, 0], agencies: ['army'], offices: ['army.southcom'], blurb: 'SOUTHCOM headquarters in Doral. Badge or escort required.' } as any,
    { id: 'mia_tower', name: 'Brickell Financial Center', kind: 'tower', at: [4, 0, 0], tenants: [PRIMES[3], PRIMES[7], 'Caribe Logistics', 'Sunrise Federal'], blurb: 'Primes chasing SOUTHCOM and Coast Guard work.' },
    { id: 'mia_marina', name: 'Biscayne Bay Marina', kind: 'marina' as any, at: [5, 4, 3], blurb: 'Superyachts. If an executive likes you, they will take you out.' },
    { id: 'mia_beach', name: 'South Beach', kind: 'landmark', at: [6, 2, -1], blurb: 'Art deco, sand and sunburn.' },
    { id: 'mia_county', name: 'Stephen P. Clark Government Center', kind: 'local', at: [4, 2, 0], offices: ['sled.miamidade'], blurb: 'Miami-Dade County IT. Payments come through MyFloridaMarketPlace.' } as any] });

add({ id: 'hsv', name: 'Huntsville', state: 'AL', label: 'Huntsville, Alabama', blurb: 'Rocket City. Redstone Arsenal and NASA Marshall buy billions in engineering and IT.', perks: 'Redstone Arsenal, NASA Marshall, Cummings Research Park.',
  flightH: 2, fare: 236, hotel: 169, condo: 340000,
  rows: ['RRMMBBBBP', 'RRMMBBBBP', 'RMDDMBBBP', 'RMDDMMMRR', 'RRMPMRRRR'],
  places: [...common('hsv', { airport: [0, 0, 0], hotel: [2, 2, 1], gym: [3, 3, 0], food: [3, 2, 2], realty: [6, 4, 0] }, { airport: 'Huntsville International', hotel: 'The Rocket City Inn', gym: 'Redstone Fitness', food: 'Big Spring Smokehouse', realty: 'Tennessee Valley Homes' }),
    { id: 'hsv_redstone', name: 'Redstone Arsenal', kind: 'agency', at: [5, 1, 0], agencies: ['army', 'nasa'], offices: ['army.redstone', 'nasa.msfc'], blurb: 'Army Contracting Command and NASA Marshall behind one gate. Badge or escort required.' } as any,
    { id: 'hsv_park', name: 'Cummings Research Park Tower', kind: 'tower', at: [2, 1, 0], tenants: [PRIMES[0], PRIMES[2], PRIMES[3], 'Rocket City Engineering', 'Tennessee Valley Systems'], blurb: 'The second largest research park in the country. Every defense prime has an office.' },
    { id: 'hsv_venue', name: 'Space Camp Hall', kind: 'venue', at: [4, 3, 1], blurb: 'Defense industry mixers Tuesday and Thursday, 5 to 10 PM.' },
    { id: 'hsv_city', name: 'Huntsville City Hall', kind: 'local', at: [2, 3, 2], offices: ['sled.hsv'], blurb: 'The city runs its own IT shop and buys locally when it can.' } as any] });

add({ id: 'ric', name: 'Richmond', state: 'VA', label: 'Richmond, Virginia', blurb: 'The state capital. Virginia buys IT, and DLA Aviation runs out of Defense Supply Center Richmond.', perks: 'Virginia state government, DLA Aviation.',
  flightH: 0.75, fare: 0, hotel: 159, condo: 410000, riverCol: 3, bridges: [1, 3, 5],
  rows: ['RRMWMBBP', 'RMDWDMBB', 'RMGWGDMR', 'RRMWMMRR', 'RRPWRRRR'],
  places: [...common('ric', { airport: [6, 3, 0], hotel: [4, 1, 1], gym: [2, 1, 0], food: [5, 2, 2], realty: [1, 3, 0] }, { airport: 'Richmond International', hotel: 'The Jefferson House', gym: 'River City Gym', food: 'Shockoe Slip Grill', realty: 'James River Realty' }),
    { id: 'ric_state', name: 'Virginia State Capitol', kind: 'local', at: [4, 2, 0], offices: ['sled.vita'], blurb: 'The Commonwealth\'s IT agency and procurement office. State contracting runs on its own rules.' } as any,
    { id: 'ric_dla', name: 'Defense Supply Center Richmond', kind: 'agency', at: [6, 0, 0], agencies: ['dla'], offices: ['dla.richmond'], blurb: 'DLA Aviation. Badge or escort required.' } as any] });

add({ id: 'las', name: 'Las Vegas', state: 'NV', label: 'Las Vegas', blurb: 'Nellis Air Force Base, trade shows, and casinos where partners blow off steam.', perks: 'Nellis AFB, casinos, the biggest trade shows of the year.',
  flightH: 5, fare: 219, hotel: 189, condo: 520000,
  rows: ['RRMSSMRRB', 'RRMSSMRBB', 'RMDSSMRBB', 'RMMSSMRRR', 'RRMSSRRPR'],
  places: [...common('las', { airport: [5, 0, 0], hotel: [3, 3, 1], gym: [2, 2, 0], food: [4, 1, 0], realty: [1, 4, 0] }, { airport: 'Harry Reid International', hotel: 'The Desert Palms', gym: 'Strip Fitness', food: 'Neon Steakhouse', realty: 'Summerlin Realty' }),
    { id: 'las_casino', name: 'The Golden Mirage Casino', kind: 'casino' as any, at: [3, 2, 0], blurb: 'Blackjack tables, high-roller rooms, and a few executives who love a game.' },
    { id: 'las_nellis', name: 'Nellis Air Force Base', kind: 'agency', at: [7, 1, 0], agencies: ['usaf'], offices: ['usaf.nellis'], blurb: 'Air Force Warfare Center. Badge or escort required.' } as any,
    { id: 'las_conv', name: 'Convention Center', kind: 'venue', at: [4, 3, 3], blurb: 'Trade show receptions Tuesday and Thursday, 5 to 10 PM.' },
    { id: 'las_county', name: 'Clark County Government Center', kind: 'local', at: [2, 1, 1], offices: ['sled.clark'], blurb: 'Clark County buys for the Strip, the airport and two million residents.' } as any] });

add({ id: 'sea', name: 'Seattle', state: 'WA', label: 'Seattle', blurb: 'Cloud giants and the Navy\'s Puget Sound shipyard.', perks: 'Puget Sound Naval Shipyard, cloud partners.',
  flightH: 5.5, fare: 359, hotel: 309, condo: 860000,
  rows: ['WWMMDDRR', 'WWMDDDRR', 'WWBBMMRR', 'WWBBMPRR', 'WWRRRRRR'],
  places: [...common('sea', { airport: [6, 0, 0], hotel: [4, 1, 1], gym: [5, 2, 0], food: [3, 0, 2], realty: [6, 4, 0] }, { airport: 'Sea-Tac Airport', hotel: 'The Sound Hotel', gym: 'Capitol Hill Climbing Gym', food: 'Pike Place Chowder', realty: 'Emerald City Homes' }),
    { id: 'sea_psns', name: 'Puget Sound Naval Shipyard', kind: 'agency', at: [2, 2, 0], agencies: ['navy'], offices: ['navy.psns'], blurb: 'Ship maintenance and a huge IT footprint. Badge or escort required.' } as any,
    { id: 'sea_tower', name: 'Cloud Partners Tower', kind: 'tower', at: [4, 0, 0], tenants: [PRIMES[4], 'Cascade Cloud Federal', 'Rainier Data'], blurb: 'Where cloud resellers and federal partners meet.' },
    { id: 'sea_marina', name: 'Elliott Bay Marina', kind: 'marina' as any, at: [2, 4, 0], blurb: 'Sailboats and the odd tech billionaire.' },
    { id: 'sea_county', name: 'King County Chinook Building', kind: 'local', at: [3, 1, 0], offices: ['sled.king'], blurb: 'King County IT: cloud, data and a lot of help desk work.' } as any] });

add({ id: 'cle', name: 'Cleveland', state: 'OH', label: 'Cleveland', blurb: 'NASA Glenn, a low cost of living, and a growing defense finance hub.', perks: 'NASA Glenn Research Center, cheap office space.',
  flightH: 1.5, fare: 198, hotel: 149, condo: 260000,
  rows: ['RRMMMRRB', 'RMDDMRBB', 'RMDGMMRR', 'RRMPMRRR', 'WWWWWWWW'],
  places: [...common('cle', { airport: [7, 3, 0], hotel: [2, 1, 1], gym: [4, 2, 0], food: [3, 1, 2], realty: [1, 3, 0] }, { airport: 'Cleveland Hopkins', hotel: 'The Terminal Tower Hotel', gym: 'Lakefront Gym', food: 'West Side Market Grill', realty: 'Lake Erie Realty' }),
    { id: 'cle_glenn', name: 'NASA Glenn Research Center', kind: 'agency', at: [6, 1, 0], agencies: ['nasa'], offices: ['nasa.grc'], blurb: 'Propulsion and power research. Badge or escort required.' } as any,
    { id: 'cle_ohio', name: 'Ohio Department of Administrative Services', kind: 'local', at: [3, 2, 1], offices: ['sled.ohdas'], blurb: 'Ohio\'s state IT buyers.' } as any] });

export const CITIES: Record<string, CityDef> = Object.fromEntries(CITY_LIST.map(c => [c.id, c]));
export const CITY_IDS = CITY_LIST.map(c => c.id);
export const cityOf = (id?: string) => CITIES[id || 'dc'] || CITIES.dc;
