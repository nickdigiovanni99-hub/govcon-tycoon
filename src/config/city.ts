// The D.C. map: a fictional take on Washington and Arlington. World units are meters.
// +x runs toward the screen's lower right, +y toward its upper right. Blocks sit on a grid:
// block (i, j) covers x 18+90i .. 90+90i and y 18+90j .. 90+90j; roads fill the gaps.
import { PRIMES } from './content';

export const GRID = { cols: 13, rows: 9, pitch: 90, road: 18, block: 72 };
export const MAP = { w: 18 + 13 * 90, h: 18 + 9 * 90 };
export const RIVER = { x0: 378, x1: 450, bridges: [2, 5, 8] }; // the Potomac fills block column 4; bridges on these road rows

export type LotKind = string; // a building model id from city.json, or '' for an empty pad
export interface Block { i: number; j: number; kind: 'lots' | 'park' | 'water' | 'plaza'; lots?: (LotKind | null)[]; wide?: boolean; trees?: number; name?: string }
export interface Mega { id: string; model: string; i0: number; j0: number; i1: number; j1: number; ground: 'park' | 'plaza' | 'lot' }

// Landmarks that swallow whole blocks (and the roads between them).
export const MEGAS: Mega[] = [
  { id: 'pentagon', model: 'pentagon', i0: 1, j0: 1, i1: 2, j1: 2, ground: 'lot' },
  { id: 'capitol', model: 'capitol', i0: 11, j0: 3, i1: 12, j1: 4, ground: 'park' },
];

// Districts. lots: 4 quadrants [low-x low-y, high-x low-y, low-x high-y, high-x high-y],
// or with wide: 2 halves [low-y, high-y] of 72 x 36.
const B: Block[] = [];
const L = (i: number, j: number, lots: (string | null)[], extra: Partial<Block> = {}) => B.push({ i, j, kind: 'lots', lots, ...extra });
const W = (i: number, j: number, lots: (string | null)[], extra: Partial<Block> = {}) => B.push({ i, j, kind: 'lots', lots, wide: true, ...extra });
const PK = (i: number, j: number, trees = 10, name?: string) => B.push({ i, j, kind: 'park', trees, name });
// Arlington: Crystal City (south), Pentagon, Ballston and Clarendon (home), Rosslyn (contractor towers)
L(0, 0, ['tower_dark', 'tower_blue', 'garage', 'hotel']); L(1, 0, ['tower_teal', 'office_gray', 'retail', 'tower_blue']); L(2, 0, ['office_stone', 'apartments', 'tower_dark', 'retail']); L(3, 0, ['gov_tower', 'garage', 'office_gray', 'apartments']);
L(0, 1, ['apartments', 'terminal', 'rowhouses', 'apartments']); L(0, 2, ['rowhouses', 'apartments', 'rowhouses', 'retail']); L(3, 1, ['garage', null, 'office_brick', null], { trees: 4 }); L(3, 2, ['retail', 'office_gray', 'apartments', 'rowhouses']);
L(0, 3, ['apartments', 'retail', 'rowhouses', 'apartments']); L(1, 3, ['retail', 'apartments', 'office_brick', 'retail']); L(2, 3, ['gov_tower', 'office_gray', 'apartments', 'retail']); L(3, 3, ['rowhouses', 'rowhouses', 'apartments', 'rowhouses']);
L(0, 4, ['apartments', 'retail', 'office_gray', 'apartments']); L(1, 4, ['apartments', 'retail', 'retail', 'tower_teal']); L(2, 4, ['rowhouses', 'office_brick', 'apartments', 'retail']); PK(3, 4, 12, 'Clarendon Park');
L(0, 5, ['office_stone', 'retail', 'apartments', 'hotel']); L(1, 5, ['apartments', 'retail', 'tower_blue', 'office_gray']); L(2, 5, ['retail', 'apartments', 'apartments', 'rowhouses']); L(3, 5, ['office_brick', 'garage', 'rowhouses', 'apartments']);
L(0, 6, ['tower_teal', 'apartments', 'tower_dark', 'office_stone']); L(1, 6, ['tower_blue', 'garage', 'tower_teal', 'hotel']); L(2, 6, ['tower_dark', 'retail', 'tower_blue', 'tower_teal']); L(3, 6, ['tower_blue', 'office_gray', 'retail', 'tower_dark']);
L(0, 7, ['apartments', 'rowhouses', 'apartments', 'rowhouses']); L(1, 7, ['tower_dark', 'office_stone', 'apartments', 'retail']); L(2, 7, ['tower_teal', 'tower_blue', 'garage', 'hotel']); L(3, 7, ['office_gray', 'tower_dark', null, null], { trees: 6 });
PK(0, 8, 14, 'Arlington Ridge'); L(1, 8, ['rowhouses', 'apartments', 'rowhouses', 'rowhouses']); L(2, 8, ['apartments', 'rowhouses', 'apartments', 'retail']); PK(3, 8, 10);
// The Potomac
for (let j = 0; j < 9; j++) B.push({ i: 4, j, kind: 'water' });
// D.C.: the Wharf and Southwest (south), Federal Triangle, the Mall, downtown and K Street, Georgetown, Navy Yard
W(5, 0, ['pavilion', 'apartments_w'], { name: 'The Wharf' }); L(6, 0, ['retail', 'hotel', 'apartments', 'retail']); W(7, 0, ['brutalist', 'brutalist']); W(8, 0, ['civic_wide', 'brutalist']); L(9, 0, ['gov_tower', 'office_gray', 'apartments', 'retail']); L(10, 0, ['apartments', 'retail', 'office_brick', 'apartments']);
L(11, 0, ['gov_tower', 'office_gray', 'retail', 'apartments']); L(12, 0, ['gov_tower', 'garage', 'office_stone', 'apartments']);
L(5, 1, ['retail', 'hotel', 'apartments', 'rowhouses']); W(6, 1, ['brutalist', 'office_stone_w']); W(7, 1, ['civic', 'brutalist']); W(8, 1, ['brutalist', 'civic']); W(9, 1, ['civic_wide', 'office_gray_w']); L(10, 1, ['office_stone', 'retail', 'rowhouses', 'apartments']);
L(11, 1, ['apartments', 'rowhouses', 'rowhouses', 'apartments']); L(12, 1, ['retail', 'office_brick', 'apartments', null]);
PK(5, 2, 16, 'Potomac Links'); PK(6, 2, 12, 'West Potomac Park'); PK(7, 2, 14, 'The Mall'); PK(8, 2, 8, 'The Mall'); PK(9, 2, 8, 'The Mall'); PK(10, 2, 8, 'The Mall'); W(11, 2, ['civic', 'brutalist']); W(12, 2, ['brutalist', 'brutalist']);
PK(5, 3, 12, 'Potomac Links'); B.push({ i: 6, j: 3, kind: 'park', trees: 6, name: 'The Monument' }); PK(7, 3, 6, 'The Mall'); PK(8, 3, 6, 'The Mall'); PK(9, 3, 6, 'The Mall'); PK(10, 3, 6, 'The Mall');
W(5, 4, ['civic_wide', 'apartments_w'], { name: 'Foggy Bottom' }); W(6, 4, ['civic', 'office_stone_w']); W(7, 4, ['civic', 'civic_wide']); W(8, 4, ['civic_wide', 'civic']); W(9, 4, ['civic', 'brutalist']); W(10, 4, ['civic_wide', 'office_gray_w']);
L(5, 5, ['apartments', 'retail', 'office_brick', 'apartments']); L(6, 5, ['office_stone', 'hotel', 'office_gray', 'office_stone']); L(7, 5, ['gov_tower', 'office_stone', 'retail', 'office_gray']); L(8, 5, ['office_stone', 'retail', 'hotel', 'office_stone']); L(9, 5, ['office_gray', 'office_stone', 'office_brick', 'retail']); L(10, 5, ['hotel', 'retail', 'office_stone', 'office_gray']); L(11, 5, ['retail', 'apartments', 'office_brick', 'apartments']); L(12, 5, ['rowhouses', 'apartments', 'rowhouses', 'retail']);
L(5, 6, ['rowhouses', 'retail', 'rowhouses', 'retail']); L(6, 6, ['office_stone', 'office_gray', 'retail', 'office_stone']); L(7, 6, ['office_gray', 'retail', 'office_stone', 'hotel']); L(8, 6, ['office_stone', 'office_brick', 'office_gray', 'office_stone']); L(9, 6, ['retail', 'office_stone', 'gov_tower', 'office_gray']); L(10, 6, ['office_brick', 'apartments', 'retail', 'office_stone']); L(11, 6, ['apartments', 'rowhouses', 'apartments', 'retail']); L(12, 6, ['rowhouses', 'rowhouses', 'apartments', 'rowhouses']);
L(5, 7, ['rowhouses', 'retail', 'rowhouses', 'rowhouses'], { name: 'Georgetown' }); L(6, 7, ['retail', 'rowhouses', 'apartments', 'retail']); L(7, 7, ['apartments', 'retail', 'rowhouses', 'apartments']); PK(8, 7, 9, 'Dupont Circle'); L(9, 7, ['retail', 'apartments', 'gov_tower', 'apartments']); L(10, 7, ['apartments', 'retail', 'rowhouses', 'apartments']); L(11, 7, ['rowhouses', 'apartments', 'retail', 'rowhouses']); L(12, 7, ['apartments', 'rowhouses', 'rowhouses', 'apartments']);
L(5, 8, ['rowhouses', 'rowhouses', 'retail', 'rowhouses']); L(6, 8, ['rowhouses', 'apartments', 'rowhouses', 'rowhouses']); L(7, 8, ['apartments', 'rowhouses', 'apartments', 'retail']); L(8, 8, ['retail', 'apartments', 'rowhouses', 'apartments']); L(9, 8, ['apartments', 'rowhouses', 'apartments', 'rowhouses']); PK(10, 8, 12); L(11, 8, ['rowhouses', 'apartments', 'rowhouses', 'apartments']); L(12, 8, ['apartments', 'rowhouses', 'retail', 'apartments']);
export const BLOCKS = B;
// models with a _w suffix are the 36 x 36 model placed on a wide half (left part), the rest of the half is a plaza

// ---------- places you can drive to ----------
// at: block i, j and lot index (quadrant, or half when the block is wide); or mega id.
export type PlaceKind = 'home' | 'gym' | 'club' | 'coffee' | 'office' | 'agency' | 'fedcenter' | 'tower' | 'restaurant' | 'venue' | 'golf' | 'local' | 'landmark' | 'hotel' | 'dealer' | 'gas' | 'mechanic';
export interface Place { id: string; name: string; kind: PlaceKind; at: [number, number, number] | string; blurb: string; agencies?: string[]; tenants?: string[]; scene?: string; spot?: string; cost?: string }
/** The tower a contractor has its offices in (D.C.). */
export function towerFor(co: string) { return PLACES.find(p => p.tenants && p.tenants.includes(co)); }
export const PLACES: Place[] = [
  { id: 'home', name: 'The Ellington', kind: 'home', at: [1, 4, 0], scene: 'apartment', spot: 'apartment_door', blurb: 'Your apartment in Clarendon.' },
  { id: 'irongym', name: 'Iron District Gym', kind: 'gym', at: [1, 4, 1], scene: 'gym', spot: 'gym_door', blurb: 'Your neighborhood gym. Free with your lease.' },
  { id: 'coffee', name: 'Daily Grind Coffee', kind: 'coffee', at: [2, 4, 0], scene: 'coffee', spot: 'coffee_door', blurb: 'Half the Beltway runs on their cold brew. Good for networking.' },
  { id: 'ballston', name: 'Ballston Tower', kind: 'office', at: [1, 4, 3], scene: 'office', spot: 'tower_door', blurb: 'Coworking desks and office suites for growing firms.', tenants: ['Your company'] },
  { id: 'fedcenter', name: 'Federal Center', kind: 'fedcenter', at: [2, 3, 0], scene: 'agency', spot: 'agency_door', blurb: 'Hosts industry days for every agency. Open to the public on weekdays.' },
  { id: 'pentagon', name: 'The Pentagon', kind: 'agency', at: 'pentagon', agencies: ['army', 'usaf', 'navy'], blurb: 'Army, Air Force and Navy program offices. Strictly badged.' },
  { id: 'disa', name: 'DISA Mission Partner Center', kind: 'agency', at: [3, 0, 0], agencies: ['disa'], blurb: 'Defense Information Systems Agency liaison office in Crystal City.' },
  { id: 'rosslyn1', name: 'Rosslyn Gateway', kind: 'tower', at: [1, 6, 0], tenants: [PRIMES[0], PRIMES[1], PRIMES[2], 'Arlington Analytics', 'Keyport Federal'], blurb: 'A glass tower full of defense and IT contractors.' },
  { id: 'rosslyn2', name: 'Potomac Exchange', kind: 'tower', at: [2, 6, 0], tenants: [PRIMES[3], PRIMES[4], 'Granite Mission Partners', 'Bluestone Cyber'], blurb: 'Contractor offices with a view of the river.' },
  { id: 'crystal', name: 'Crystal Plaza Two', kind: 'tower', at: [1, 0, 0], tenants: [PRIMES[5], PRIMES[6], 'Summit Logistics Group', 'Liberty Health IT'], blurb: 'Crystal City towers full of Navy and DHS contractors.' },
  { id: 'kstreet', name: '1700 K Street', kind: 'tower', at: [8, 6, 0], tenants: [PRIMES[7], 'Meridian Advisory', 'Capitol Ridge Partners', 'Sentinel Federal Law'], blurb: 'K Street: consultants, lobbyists and a few big primes.' },
  { id: 'arlcounty', name: 'Arlington County Government', kind: 'local', at: [2, 3, 1], offices: ['sled.arl'], blurb: 'County procurement. Local governments buy IT and services too, with their own rules and a preference for local firms.' } as any,
  { id: 'dcocp', name: 'D.C. Office of Contracting and Procurement', kind: 'local', at: [9, 7, 2], offices: ['sled.dcocp'], blurb: 'The District buys from local firms too.' } as any,
  { id: 'state', name: 'Department of State', kind: 'agency', at: [5, 4, 0], agencies: ['state'], blurb: 'Foggy Bottom headquarters of the State Department.' },
  { id: 'gsa', name: 'GSA Headquarters', kind: 'agency', at: [7, 4, 0], agencies: ['gsa'], blurb: 'The government\'s buyer of buyers. Schedules and GWACs start here.' },
  { id: 'doj', name: 'Department of Justice', kind: 'agency', at: [8, 4, 0], agencies: ['doj'], blurb: 'Main Justice on Pennsylvania Avenue.' },
  { id: 'irs', name: 'IRS Headquarters', kind: 'agency', at: [9, 4, 0], agencies: ['irs'], blurb: 'Federal Triangle home of the tax collectors and their huge IT budget.' },
  { id: 'hhs', name: 'HHS Headquarters', kind: 'agency', at: [7, 0, 0], agencies: ['cms', 'nih'], blurb: 'Health and Human Services. CMS and NIH program staff visit here.' },
  { id: 'faa', name: 'FAA Headquarters', kind: 'agency', at: [8, 1, 1], agencies: ['faa'], blurb: 'Air traffic control modernization never ends.' },
  { id: 'nasa', name: 'NASA Headquarters', kind: 'agency', at: [8, 0, 0], agencies: ['nasa'], blurb: 'Two Independence Square.' },
  { id: 'dhs', name: 'DHS Headquarters', kind: 'agency', at: [11, 2, 0], agencies: ['dhs'], blurb: 'Homeland Security and its many components.' },
  { id: 'va', name: 'VA Central Office', kind: 'agency', at: [7, 5, 0], agencies: ['va'], blurb: 'Veterans Affairs headquarters on Vermont Avenue.' },
  { id: 'navyyard', name: 'Washington Navy Yard', kind: 'agency', at: [12, 0, 0], agencies: ['navy'], blurb: 'NAVSEA and Navy program offices along the Anacostia.' },
  { id: 'capitol', name: 'The Capitol', kind: 'landmark', at: 'capitol', blurb: 'Where your contracts get their money. Tours only.' },
  { id: 'monument', name: 'The Monument', kind: 'landmark', at: [6, 3, -1], blurb: 'The tallest thing in the city. Nice spot for a walk.' },
  { id: 'wharf', name: 'Wharf Pavilion', kind: 'venue', at: [5, 0, 0], blurb: 'Waterfront venue. Networking nights Tuesday and Thursday, 5 to 10 PM.' },
  { id: 'grille', name: 'Prime & Potomac Steakhouse', kind: 'restaurant', at: [8, 5, 1], blurb: 'Where deals get done over a long lunch.' },
  { id: 'tavern', name: 'Ebbitt Row Tavern', kind: 'restaurant', at: [9, 5, 3], blurb: 'Old Washington tavern two blocks from the Triangle.' },
  { id: 'georgetown', name: 'Canal House Bistro', kind: 'restaurant', at: [5, 7, 1], blurb: 'Georgetown bistro. Quiet tables, good for lunch.' },
  { id: 'crystalgrill', name: 'Crystal City Sports Grill', kind: 'restaurant', at: [1, 0, 2], blurb: 'Defense contractors watching the game after work.' },
  { id: 'capclub', name: 'Capitol Athletic Club', kind: 'club', at: [10, 5, 1], blurb: 'Members-only gym with a sauna. $180 a month. Workouts here count 20% more.', cost: '$180/mo' },
  { id: 'links', name: 'Potomac Links', kind: 'golf', at: [5, 3, -1], blurb: 'Nine holes on the river. Play three with a client.' },
  { id: 'dealer', name: 'Beltway Motors', kind: 'dealer' as any, at: [2, 5, 0], blurb: 'New and used cars. Paid from your company account as a personal expense.' },
  { id: 'dc_realty', name: 'Arlington Realty Group', kind: 'realty' as any, at: [2, 5, 1], blurb: 'Rowhouses, condos and small office buildings across the District and Arlington.' },
  { id: 'hotel', name: 'The Mayflower Grand', kind: 'hotel', at: [8, 5, 2], blurb: 'Hotel ballrooms host conferences. Networking nights Wednesday, 5 to 10 PM.' },
  // [cars] fuel and the mechanic (3D buildings in src/ui/c3/sites.ts, on these empty lots)
  { id: 'gas_crystal', name: 'Crystal City Fuel', kind: 'gas', at: [3, 1, 3], blurb: 'Gas, coffee and a car wash on the way to the airport.' },
  { id: 'gas_rosslyn', name: 'Rosslyn Gas & Go', kind: 'gas', at: [3, 7, 2], blurb: 'Pumps open 24 hours. Next door to the auto shop.' },
  { id: 'gas_hill', name: 'Capitol Hill Fuel', kind: 'gas', at: [12, 1, 3], blurb: 'The only gas station east of the Capitol.' },
  { id: 'autoshop', name: 'Potomac Auto Care', kind: 'mechanic', at: [3, 7, 3], blurb: 'Oil changes, tyres, brakes, collision repair and performance upgrades. Honest prices, mostly.' },
];

export const CAR_MODELS: Record<string, { name: string; price: number; top: number; accel: number }> = {
  hatch: { name: 'Hatchback', price: 23900, top: 20, accel: 7.5 },
  sedan: { name: 'Sedan', price: 31500, top: 22, accel: 8.5 },
  suv: { name: 'SUV', price: 44800, top: 21, accel: 8 },
  pickup: { name: 'Pickup', price: 47200, top: 21, accel: 8 },
  van: { name: 'Passenger van', price: 39900, top: 18, accel: 6.5 },
  coupe: { name: 'Sports coupe', price: 68500, top: 28, accel: 12 },
  lux: { name: 'Luxury SUV', price: 86900, top: 24, accel: 9.5 },
};
export const CAR_COLORS = ['#2f4a6b', '#a33b32', '#d9d6cf', '#1d1f23', '#8a9099', '#2f5d50', '#c9a23a', '#5b3a6b', '#e9e6df', '#3d5677', '#7a2230', '#c46a3c'];
