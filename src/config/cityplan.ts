// Authored road features for the 3D city (see docs/city-plan.md, "The road network").
// The 13 x 9 block grid stays where it is; this file says which grid roads are avenues, where the freeway,
// ramps, tunnel, roundabout and bridges go, and which roads the Mall swallows. Grid facts:
// block (i, j) covers x 18+90i .. 90+90i, z 18+90j .. 90+90j; road column i is the 18 m strip x 90i .. 90i+18;
// road row j is z 90j .. 90j+18. +z is north, +x is east.

export type RoadClass = 'local' | 'avenue' | 'parkway' | 'freeway' | 'ramp';

export interface CityPlan {
  /** Signalised 2+2-lane avenues. */
  avenueRows: number[]; avenueCols: number[];
  /** Divided parkways (planted median). */
  parkwayCols: number[];
  /** The elevated freeway along one road row, from the west map edge to the east edge. */
  freeway: { row: number; y: number; width: number; name: string; bridgeName: string } | null;
  /** Ramps from the freeway north along a road column down to grade at road row `toRow`, passing over `overRow`. */
  ramps: { col: number; toRow: number; overRow: number; name: string }[];
  /** Pedestrian park over blocks i0..i1, j0..j1: the roads between those blocks are removed. */
  mall: { i0: number; j0: number; i1: number; j1: number; name: string } | null;
  /** Cut-and-cover tunnel on a road column, from junction row `fromRow` to junction row `toRow` (rows in between pass over it). */
  tunnel: { col: number; fromRow: number; toRow: number; low: number; name: string } | null;
  /** Roundabouts at a junction of road column `col` and road row `row`. r = outer kerb radius, island = island radius. */
  circles: { col: number; row: number; r: number; island: number; name: string }[];
  /** Named river bridges (road rows). */
  bridges: { row: number; name: string }[];
  /** Pedestrian promenade cantilevered over the river along one bank. */
  riverwalk: { side: 'east' | 'west'; width: number; name: string } | null;
  /** Grid roads removed outright (besides the Mall), as [i, j, 'h' | 'v'] edge keys: 'h' = row j from column i to i+1, 'v' = column i from row j to j+1. */
  removed: [number, number, 'h' | 'v'][];
  colName(i: number): string;
  rowName(j: number, x: number): string;
  /** The airport off the south edge of the map, reached down road column `col` (see airportLayout). */
  airport?: { col: number; name: string; road: string; drive: string } | null;
}

/** Where the airport's pieces go (world metres; the map's south edge is z = 0, so it all sits at z < 0).
 *  Landside: the access road south from road column `col`, a frontage road west along the terminal curb, kerbed
 *  blocks for the terminal, a surface lot and the parking garage. Airside (behind the fence, cars can't go):
 *  the apron with gates, a taxiway and an east-west runway along the river like the real National Airport. */
export function airportLayout(a: { col: number }, P = 90, R = 18) {
  const x = a.col * P + R / 2, front = -40, fence = -131, x0 = 30, xr = 376;
  return {
    accessX: x, frontZ: front, endX: x0 + 10, fenceZ: fence,
    land: [x0, fence, xr, 0] as [number, number, number, number],
    // kerbed blocks: [x0, z0, x1, z1]
    blocks: { lot: [x0, front + 9, x - 9, 0], terminal: [x0, fence, x - 9, front - 9], garage: [x + 9, fence, xr, 0] } as Record<string, [number, number, number, number]>,
    terminal: [70, -127, 250, -61] as [number, number, number, number],
    garage: [298, -112, 368, -12] as [number, number, number, number],
    curb: [160, front - 4.5] as [number, number],
    apron: [-60, -250, 372, fence] as [number, number, number, number],
    taxiZ: -282, runwayZ: -335, runwayW: 46, runway: [-1500, 360] as [number, number],
    tower: [8, -178] as [number, number],
  };
}

interface MapLike { grid: { cols: number; rows: number }; river?: { x0: number; x1: number; bridges: number[] } | null; megas: { id: string }[] }

const DC_COLS = ['Glebe Rd', 'George Mason Dr', 'Quincy St', 'Fort Myer Dr', 'Riverside Dr', 'Rock Creek Pkwy', '23rd St',
  'Connecticut Ave', '15th St', '9th St', '7th St', 'New Jersey Ave', '3rd St', '1st St'];
const DC_ROWS_E = ['Water St', 'Virginia Ave', 'Independence Ave', 'Madison Dr', 'Constitution Ave', 'E St', 'K St', 'P St', 'R St', 'U St'];
const DC_ROWS_W = ['Crystal Dr', 'Army Navy Dr', 'Columbia Pike', 'Pershing Dr', 'Wilson Blvd', 'Fairfax Dr', 'Clarendon Blvd', 'Key Blvd', 'Lee Hwy', 'Spout Run'];

/** The authored plan for Washington, D.C. */
export const DC_PLAN: CityPlan = {
  avenueRows: [4, 6], avenueCols: [2, 7, 11], parkwayCols: [5],
  freeway: { row: 1, y: 8, width: 26, name: 'Southwest Fwy', bridgeName: 'Potomac Fwy Bridge' },
  // "near columns 1 and 9": column 9 north of the freeway is the Mall tunnel and south of it only 72 m are left
  // before the map edge (an 11% ramp), so the downtown ramps sit on column 12 at Capitol Hill.
  ramps: [{ col: 1, toRow: 3, overRow: 2, name: 'Pentagon ramps' }, { col: 12, toRow: 3, overRow: 2, name: 'Capitol Hill ramps' }],
  mall: { i0: 7, j0: 2, i1: 10, j1: 3, name: 'The National Mall' },
  tunnel: { col: 9, fromRow: 2, toRow: 5, low: -7, name: '9th Street Tunnel' },
  circles: [{ col: 8, row: 6, r: 15, island: 6.5, name: 'Juniper Circle' }],
  bridges: [{ row: 2, name: '14th St Bridge' }, { row: 5, name: 'Memorial Bridge' }, { row: 8, name: 'Key Bridge' }],
  riverwalk: { side: 'east', width: 8, name: 'Potomac Riverwalk' },
  // the short stub of road row 2 west of the Pentagon dead-ends under the column 1 ramp: make it a pocket plaza
  removed: [[0, 2, 'h']],
  airport: { col: 3, name: 'Reagan National Airport', road: 'Airport Access Rd', drive: 'Terminal Dr' },
  colName: i => DC_COLS[i] || `${i}th St`,
  rowName: (j, x) => (x < 378 ? DC_ROWS_W[j] : DC_ROWS_E[j]) || `Row ${j}`,
};

/** Other cities: a plain grid with a couple of signalised avenues, bridges where the city map has them. */
function genericPlan(map: MapLike): CityPlan {
  const { cols, rows } = map.grid;
  const ord = (n: number) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
  const rowN = ['Front St', 'Market St', 'Main St', 'Center St', 'Union St', 'Park Ave', 'Grand Ave', 'Elm St', 'Oak St', 'Pine St', 'Cedar St', 'Hill St'];
  return {
    avenueRows: [Math.round(rows / 2)], avenueCols: [Math.round(cols / 3), Math.round(cols * 2 / 3)], parkwayCols: [],
    freeway: null, ramps: [], mall: null, tunnel: null, circles: [],
    bridges: (map.river?.bridges || []).map(row => ({ row, name: rowN[row % rowN.length] + ' Bridge' })),
    riverwalk: null, removed: [],
    colName: i => ord(i + 1) + ' St', rowName: j => rowN[j % rowN.length],
  };
}

/** The plan for a map: Washington gets the authored one, everything else the generic grid. */
export function planFor(map: MapLike): CityPlan {
  const dc = map.grid.cols === 13 && map.grid.rows === 9 && !!map.river && map.river.x0 === 378 && map.megas.some(m => m.id === 'pentagon') && map.megas.some(m => m.id === 'capitol');
  return dc ? DC_PLAN : genericPlan(map);
}
