# Graphics overhaul: build plan

**Goal:** a modern, realistic look for the whole 3D game, following the technical brief approved on 2026-12-22 (https://claude.ai/artifact/1dd7jCbFhxbDGnChdNJrKd).

**Defaults in force:** stay on three.js and move to WebGPURenderer; desktop leads, web is lighter; 60 fps on High; third-person interiors; no paid art without a yes per item; D.C. first; the old 2D city stays frozen until the new graphics ship.

## Phase 0: measure and quick wins (v0.19.288)
- [x] Fixed test views and speed test (`src/ui/c3/bench.ts`; menu > Graphics speed test; `window.__bench` for scripts)
- [x] Scanned asphalt, paving and brick (`pbr.ts`, `weathering.ts`), grown street trees with three detail levels (`trees3d.ts`)
- [x] Named shops with rooms behind the glass (`shops.ts`, `facade.ts` modes 3 and 4)
- [x] Puddles mirror the live sky colour, soft light pools, small place markers
- [x] N8AO contact shading on Medium and High; adaptive quality never switches shadows off
- [ ] Speed test results from both of the owner's computers

Known leftovers: a faint dotted seam about 1.9 m up some ground-floor walls (it was there before; probably a T-junction in the wall mesh), handled in Phase 4. Lit offices and homes keep their old interior cards until Phase 4.

## Phase 1: renderer
- [x] three r170 to r188; shader patches (`weathering`, `facade`, `seasons`, `sky` atmosphere, `trees3d`) rewritten in TSL
- [x] WebGPURenderer with WebGL 2 fallback, compared against the fixed views
- [x] Cascaded shadows, contact shading, bloom, temporal anti-aliasing
- [ ] Physically based sky light (moved to the proof scene, where the look is set)
- [ ] Interiors on the new renderer (they still draw with WebGLRenderer; done with the proof office)

## Phase 2: proof scene, then stop for approval
- [ ] One downtown block and one office at final quality. Nothing rolls out before the owner approves the look.

Phases 3 to 7 (light and streets, buildings, cars and people, interiors, rollout) follow the brief.
