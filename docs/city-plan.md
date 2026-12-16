# D.C. city plan (3D world rebuild)

Written 2026-12-15 after Nick's review of the 3D city: "nothing looks real", "street lights are in the road",
"one grid", "no stoplights, no hydrants, no tunnels, no overpasses", "can't get out of the car",
"cars look terrible and accelerate weird". This is the shared plan that every part of the rebuild follows.

## Goals, in Nick's words turned into rules

1. **Looks real.** Real proportions (lanes 3.3 m, sidewalks 3.5-5 m, curbs 15 cm, floors 3.6-4 m), real
   materials (PBR, procedural facade textures with mullions, sills, cornices, storefronts), no bare boxes.
2. **Planned like a civil engineer.** A road hierarchy, not one uniform grid:
   freeway → parkway → avenue → local street → alley/plaza. Grade separation where a freeway crosses streets.
3. **Street furniture on the sidewalk, never in the road.** Lamps, signal poles, hydrants, benches, bins,
   bus shelters, newspaper boxes, bollards, street trees in tree pits. Everything sits at the curb zone
   (0.5-0.9 m inside the curb), corners keep clear for crosswalks.
4. **Traffic control.** Signals at avenue intersections (with a cycle that AI cars and the player can see),
   all-way stop signs at local junctions, a roundabout at the circle.
5. **On foot anywhere.** Get out of the car at any time, walk, and walk into places. The Mall is a
   pedestrian park you can only cross on foot (Smithsonian vibes).
6. **Notable buildings.** Original landmark designs that read as D.C. without copying any real building:
   a domed capitol, an obelisk, a red-sandstone museum "castle", a colonnaded memorial, a beaux-arts
   rail station, the five-sided defense HQ, a cathedral on the hill, a wharf with piers.
7. **Life.** AI traffic that follows lanes and signals, pedestrians on sidewalks and crosswalks, and short
   street events (quick-time prompts) that touch the sim (rep, energy, cash, relationships).

## What stays the same

- The 13 x 9 macro grid of **blocks** (`src/config/city.ts`: GRID, BLOCKS, MEGAS, PLACES). Places, the
  desk, GPS and the 2D minimap all key off blocks and lots, so blocks and lot positions do not move.
  World units are metres; block (i, j) covers x 18+90i .. 90+90i, z 18+90j .. 90+90j.
- The river fills block column 4 (x 378-450).

## The road network (new)

All 3D roads come from one graph, `RoadNet` (`src/ui/c3/roadnet.ts`), built from the grid plus the
authored features in `src/config/cityplan.ts`.

### Road classes
| class | lanes each way | road width | where |
|---|---|---|---|
| local | 1 + parking | 18 m road strip (existing) | most grid streets |
| avenue | 2 | 18 m | road rows 4 and 6, road columns 2, 7 and 11 (named, signalised; none of these cross the Mall) |
| parkway | 2 | 18 m | road column 5 along the east bank of the river (scenic, trees in the median) |
| freeway | 3 | 26 m deck | the Southeast-Southwest Freeway viaduct, see below |
| ramp | 1 | 7 m | freeway on- and off-ramps |

### Authored features
- **Freeway viaduct.** Runs along road row 1 (z ≈ 99) from x = 0 to the east edge, deck at y = 8 m on
  piers, crossing the river on its own high bridge. It passes **over** every north-south street
  (overpasses). Ramps down to grade at Arlington (near column 1) and downtown (near column 9).
- **Mall tunnel.** The Mall (blocks 7-10, rows 2-3) becomes one continuous pedestrian park: the surface
  roads between those blocks are removed and paved as gravel walks. Road column 9 (x ≈ 819) dips into a
  cut-and-cover tunnel under the Mall (portals with retaining walls, y = -7 m at the low point).
- **Circle.** The intersection at road column 8 / road row 6 becomes a roundabout with a central park and
  fountain ("Juniper Circle").
- **Bridges.** Road rows 2, 5 and 8 cross the river on arch or girder bridges with sidewalks and
  railings; the freeway has its own bridge at row 1.
- **Waterfront.** A riverwalk promenade along the east bank (pedestrian only) and the Wharf piers.

### Interfaces every module uses
```ts
// src/ui/c3/roadnet.ts
export interface RoadNode { id: string; x: number; z: number; y: number; kind: 'junction' | 'circle' | 'end'; control: 'signal' | 'stop' | 'none' }
export interface RoadEdge { id: string; a: string; b: string; pts: [number, number, number][]; lanes: number; width: number;
  cls: 'local' | 'avenue' | 'parkway' | 'freeway' | 'ramp'; struct: 'grade' | 'bridge' | 'viaduct' | 'tunnel'; name: string }
export interface RoadNet {
  nodes: RoadNode[]; edges: RoadEdge[];
  /** Height of the drivable surface under (x, z) nearest to yHint, or null where a car cannot be (water, buildings, the Mall). */
  surfaceAt(x: number, z: number, yHint: number): { y: number; edge: RoadEdge | null } | null;
  /** Walkable surface for people (sidewalks, plazas, parks, crosswalks; never freeways or tunnels). */
  walkableAt(x: number, z: number, yHint: number): { y: number } | null;
  /** Signal aspect for traffic arriving at a node along an edge, at sim time t seconds. */
  signal(nodeId: string, fromEdgeId: string, t: number): 'green' | 'yellow' | 'red';
}
export function buildRoadNet(map: CityMap): RoadNet;
```
Until the road module lands, other modules fall back to y = 0 and the old grid rules.

## Module ownership in the rebuild

| module | owner | files |
|---|---|---|
| Road network, road meshes, street furniture, signals, AI traffic | roads | `src/config/cityplan.ts`, `src/ui/c3/roadnet.ts`, `src/ui/c3/roads.ts`, `src/ui/c3/traffic.ts`; road, river, lamp and AI code in `city3d.ts` |
| Buildings and landmarks | buildings | `src/ui/c3/buildings.ts`, `src/ui/c3/landmarks.ts`, `src/ui/c3/facade.ts`; `building/landmark/pentagon/capitol` in `city3d.ts` |
| Cars and driving | vehicles | `art/cars3d.py`, `assets/car3d/*`, `src/ui/c3/vehicle.ts`; `drive()`, camera follow, car loading in `city3d.ts` |
| On foot and street events | onfoot | `src/ui/c3/onfoot.ts`, `src/ui/c3/streetevents.ts`; mode handling in `src/ui/city.ts` |

`city3d.ts` stays the host: it creates the renderer, lights and sky, and calls into the modules. Each
module keeps its edits to `city3d.ts` small and inside its own methods, so the work merges cleanly.

## Performance budget
Mid-range laptop GPU at 1080p: 60 fps target. Instanced meshes for anything repeated (furniture, windows
as textures, not geometry), merged static geometry per district, at most ~600 draw calls, shadows only
from the sun with a 220 m frustum that follows the camera. Headless swiftshader tests run near 20-40 fps:
that is normal.

How the budget is kept (perf pass, 2026-12-16):
- `src/ui/c3/instancer.ts`: `addInstances(scene, geometry, material, matrices, opts)` for any repeated prop: one draw
  call per prop type, only instances near the player, optional far LOD geometry and low-poly shadow casters. Small props
  never cast shadows. `onCull` / `onShadowPass` hooks let modules switch LODs and swap shadow casters per frame.
- Buildings (`buildings.ts` Batcher) are chunked per city block with three LODs: full detail per material, the same
  geometry with one atlased material (`buildAtlas` in facade.ts), and shells only (walls, roofs). The atlased LOD
  doubles as the shadow caster. Only the sun casts shadows; among moving things only the player's car.
- `src/ui/c3/gfx.ts`: Low / Medium / High presets (localStorage `govcon-gfx`, menu > Graphics, `City3D.setQuality`),
  on top of the adaptive resolution.
