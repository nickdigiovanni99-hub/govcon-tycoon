# Credits

- Cars: Car Kit by Kenney (www.kenney.nl), CC0 1.0. Rendered to sprites by art/kcars.py.
- Characters: MakeHuman base mesh and targets (CC0), via the ara3d-data npm package.

## Characters
- Quaternius, Ultimate Modular Men and Women packs (CC0). https://quaternius.com
- Microsoft Rocketbox Avatar Library (MIT License, Copyright (c) 2020 Microsoft). https://github.com/microsoft/Microsoft-Rocketbox
  Avatars (Adults, Business, Sports) and motion-capture animations. Used for the interior sprites (art/rbpeople.py, art/rbpack.py -> assets/rb2),
  the 3D city heads, bodies and outfits (art/rbparts.py -> assets/people3d/head_*.json, body_*.json) and the shared animation clips
  (art/rbanim.py, art/rbclips.py, art/glbslim.py -> assets/people3d/rb_clips_m.json, rb_clips_f.json). Outfits put one avatar's head on another's clothed body.

## Sound and music
- Kenney interface and impact sounds (CC0). https://kenney.nl
- Keystroke samples by Lumea via Freesound (check each file's licence before a commercial release).
- Music (src/ui/music.ts), engine, city and office ambience are synthesized live with the Web Audio API.

## Software
- Fonts: Public Sans (USWDS) and Source Serif 4 (Adobe), SIL Open Font License 1.1, bundled in assets/fonts.
- three.js (MIT), Electron (MIT), esbuild (MIT). Full licence texts are in LICENSES/ and in the in-game Credits screen.
- Surface scans (CC0) from Poly Haven, https://polyhaven.com, downloaded 2026-12-22 by art/pbr.py: asphalt_04, concrete_pavement, herringbone_pavement, factory_brick, bark_brown_02. Packed into assets/pbr.
- Street trees: grown with ez-tree by Daniel Greenheck (MIT License, LICENSES/ez-tree-MIT.txt), https://github.com/dgreenheck/ez-tree, including its oak and ash leaf images. Baked by art/trees.mjs and art/leaves.py.
- Contact shading: N8AO by N8python (CC0), https://github.com/N8python/n8ao. It imports a base class from postprocessing by Raoul van Rueschen (Zlib License).
