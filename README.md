# GovCon Tycoon

A business sim about growing a federal contracting company: capture and proposals, contract vehicles,
hiring and delegation, partners at the big primes, and a drivable isometric D.C. with nine more cities to fly to.

## Layout

| Folder | What lives there |
| --- | --- |
| `src/config` | Content and tuning: `balance.ts` (every number), `looks.ts` (bodies, outfits, hair), `city.ts` (D.C. map), `cities.ts` (other cities) |
| `src/core` | Seeded RNG, ledger, explainable stat breakdowns, event bus, save types |
| `src/sim` | The simulation, no DOM: bids, capture, finance, people, partners, delegation, travel, money, minigames |
| `src/ui` | Desk apps, interior scenes, city driving, minigames, sprite compositing |
| `assets/` | Rendered art: `people/` (character sheets), `city/` (buildings, cars), `scenes/` (interiors) |
| `art/` | Blender pipeline that renders `assets/` (needs a Python with the `bpy` wheel) |
| `assets/pbr/` | Surface scans, leaf cards and street trees for the 3D city (`python3 art/pbr.py`, `node art/trees.mjs`, `python3 art/leaves.py`) |
| `harness/` | Headless balance runs |
| `desktop/` | Electron shell that packages the game as a Windows or Mac app |
| `v0.1/` | The original single-file prototype |

## Build and play

```sh
npm install
npx tsc -p .                      # type check
npm run build                     # bundles src/ui/main.ts into game.js
python3 -m http.server 8000       # then open http://localhost:8000
npm run balance -- 10 4           # 10 years, 4 seeds per strategy
```

## Desktop app

```sh
npm run build
sh desktop/build.sh assets        # writes desktop/dist/GovCon Tycoon-{win32-x64,darwin-arm64,darwin-x64}
```

The Mac build is unsigned: the first time, right-click the app and choose Open.

## Re-rendering art

```sh
/path/to/bpy-python art/people.py --out assets/people   # about an hour on 4 cores
/path/to/bpy-python art/city.py --out assets/city        # add --only pentagon,terminal for single models
```
Character bodies come from MakeHuman's CC0 assets (`ara3d-data` on npm, linked as `art/mh/assets`).
