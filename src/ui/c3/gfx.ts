// Graphics quality presets for the 3D city (Low / Medium / High), stored in localStorage 'govcon-gfx'.
// The adaptive resolution in city3d.ts still runs on top: it only lowers the pixel ratio below the preset's cap.
// Modules read the current preset with gfx() and react to changes with onGfx(fn).

export type GfxLevel = 'low' | 'medium' | 'high';
export interface GfxPreset {
  level: GfxLevel;
  /** cap on devicePixelRatio */
  pixelRatio: number;
  /** sun shadow map size (texels) and half-size of the shadow box around the player (m); 0 = no shadows */
  shadowMap: number; shadowBox: number; softShadows: boolean;
  /** building level of detail: full detail inside lod0 m, atlased merge inside lod1 m, boxes beyond */
  lod0: number; lod1: number;
  /** multiplier on every instanced prop's draw distance (addInstances maxDist) */
  propScale: number;
  /** trees cast shadows (as low-poly proxies) inside this many metres; 0 = never */
  treeShadow: number;
  /** pedestrians and AI cars are drawn inside these distances */
  pedDist: number; carDist: number;
}
export const PRESETS: Record<GfxLevel, GfxPreset> = {
  low: { level: 'low', pixelRatio: 1, shadowMap: 1024, shadowBox: 60, softShadows: false, lod0: 50, lod1: 170, propScale: 0.6, treeShadow: 0, pedDist: 60, carDist: 150 },
  medium: { level: 'medium', pixelRatio: 1.5, shadowMap: 2048, shadowBox: 80, softShadows: true, lod0: 80, lod1: 250, propScale: 1, treeShadow: 70, pedDist: 100, carDist: 230 },
  high: { level: 'high', pixelRatio: 2, shadowMap: 4096, shadowBox: 110, softShadows: true, lod0: 120, lod1: 400, propScale: 1.4, treeShadow: 110, pedDist: 160, carDist: 330 },
};
const KEY = 'govcon-gfx';
let cur: GfxPreset | null = null;
const subs: ((p: GfxPreset) => void)[] = [];

export function gfxLevel(): GfxLevel {
  try { const v = localStorage.getItem(KEY) as GfxLevel | null; if (v && PRESETS[v]) return v; } catch { /* private mode */ }
  return 'medium';
}
export function gfx(): GfxPreset { return cur || (cur = PRESETS[gfxLevel()]); }
/** Change the preset (saved for next time) and tell every listener. */
export function setGfx(level: GfxLevel) {
  if (!PRESETS[level]) return;
  try { localStorage.setItem(KEY, level); } catch { /* ignore */ }
  cur = PRESETS[level]; for (const f of subs) f(cur);
}
export function onGfx(fn: (p: GfxPreset) => void) { subs.push(fn); return () => { const i = subs.indexOf(fn); if (i >= 0) subs.splice(i, 1); }; }

// Post effects (bloom on lamps and neon, colour grading, vignette; ambient occlusion on High).
// On by default on Medium and High, off on Low. 'govcon-post' = '1' / '0' overrides.
const POST = 'govcon-post';
export function postOn(): boolean {
  try { const v = localStorage.getItem(POST); if (v === '1' || v === '0') return v === '1'; if (localStorage.getItem('govcon-3d-bloom') === '1') return true; } catch { /* private mode */ }
  return gfxLevel() !== 'low';
}
export function setPost(on: boolean) { try { localStorage.setItem(POST, on ? '1' : '0'); } catch { /* ignore */ } for (const f of subs) f(gfx()); }
