// [surfaces] Weathering, wet roads, decals and steam for the 3D city (city detail bible, sections 3 and 5).
// One material patch (onBeforeCompile, chained after any patch a material already has) adds world-space
// variation to walls, trim, asphalt, sidewalks, kerbs, lane paint and decals:
//   walls/trim: per-building tint jitter (hash of the lot under the face: +-2.5% hue, +-10% value), large-scale
//     variation masks, rain streaks (and under the sills of facade windows), grime at the base, soot under
//     ledges and cornices, sun fade on the sunny side up high
//   asphalt: three ages per road segment (fresh, mid, old with patches, cracks and potholes), polished wheel paths
//   paint: worn away in the wheel paths, more on old roads
//   all ground: wetness (darker, glossier), puddles in a world mask that outlast the rain, rain ripples, and
//     mirror-like streaks of the nearest street lights in wet ground at night
// Uniforms are shared (SURF) and driven once per frame by Surfaces.update().
import * as THREE from 'three';
import { Decals } from './decals';
import { Wet } from './wet';
import { cityEnv } from './facade';
import { pbrTexture } from './pbr';
import { GPU } from '../gpu/core';
import { weatherStage } from '../gpu/surface';

/** ground materials that get the city sky as their environment (set by Surfaces) */
const GROUND: THREE.MeshStandardMaterial[] = [];

export type SurfKind = 'wall' | 'trim' | 'asphalt' | 'walk' | 'kerb' | 'paint' | 'decal';
export const MAX_LAMPS = 12;

const flat = (r: number, g: number, b: number) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t as THREE.Texture; };
/** Scanned brick, laid on brick walls in world space (1.5 m tile): grey relief that multiplies the wall's own colour. */
export const BRICK = { uBrickC: { value: flat(128, 128, 128) }, uBrickN: { value: flat(128, 128, 255) } };
let brickAsked = false;
function loadBrick() {
  if (brickAsked) return; brickAsked = true;
  Promise.all([pbrTexture('brick_c'), pbrTexture('brick_n')]).then(([c, n]) => { BRICK.uBrickC.value = c; BRICK.uBrickN.value = n; }, e => console.warn('brick scan missing', e));
}

/** Shared uniforms for every patched material. */
export const SURF = {
  uSurfTime: { value: 0 },
  uWet: { value: 0 },        // surface wetness 0..1 (rises in rain, dries in ~1.5 game hours)
  uPuddle: { value: 0 },     // puddle level 0..1 (dries in ~4 game hours)
  uRain: { value: 0 },       // raining now: ripples in puddles
  uNight: { value: 0 },
  uHour: { value: 12 },
  uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.45).normalize() },
  uPitch: { value: 90 }, uRoad: { value: 18 },
  uLamps: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector3(0, -999, 0)) },
  uLampN: { value: 0 },
  uSky: { value: new THREE.Color('#bcd3ea') },   // linear sky colour for puddle reflections (sky.ts sets it every frame)
};

// ---------- GLSL ----------
export const NOISE_GLSL = /* glsl */`
float sh21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
float svn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(sh21(i), sh21(i + vec2(1.0, 0.0)), f.x), mix(sh21(i + vec2(0.0, 1.0)), sh21(i + vec2(1.0, 1.0)), f.x), f.y); }
float sfbm(vec2 p){ return svn(p) * 0.55 + svn(p * 2.03 + 7.1) * 0.3 + svn(p * 4.11 + 3.7) * 0.15; }
vec3 hueShift(vec3 c, float a){ // rotate hue in YIQ by a radians
  float Y = dot(c, vec3(0.299, 0.587, 0.114)), I = dot(c, vec3(0.596, -0.274, -0.322)), Q = dot(c, vec3(0.211, -0.523, 0.312));
  float ca = cos(a), sa = sin(a); float I2 = I * ca - Q * sa, Q2 = I * sa + Q * ca;
  return max(vec3(0.0), vec3(Y + 0.956 * I2 + 0.621 * Q2, Y - 0.272 * I2 - 0.647 * Q2, Y - 1.106 * I2 + 1.703 * Q2)); }
`;
const PARS = /* glsl */`
uniform float uSurfTime, uWet, uPuddle, uRain, uNight, uHour, uPitch, uRoad; uniform vec3 uSunDir;
uniform vec3 uLamps[${MAX_LAMPS}]; uniform int uLampN; uniform vec3 uSky;
varying vec3 vSurfW; varying vec3 vSurfN;
` + NOISE_GLSL + /* glsl */`
// road frame from the city grid: lateral offset from the nearest road centre line, along-road distance, segment id
void roadFrame(vec3 wp, out float lat, out float along, out vec2 seg){
  vec2 g = (wp.xz - uRoad * 0.5) / uPitch, gi = floor(g + 0.5), gd = abs(g - gi) * uPitch;
  if (gd.x < uRoad * 0.5 && gd.y < uRoad * 0.5) { lat = 99.0; along = wp.x + wp.z; seg = gi + vec2(0.25, 57.3); }   // junction box: its own age
  else if (gd.y < gd.x) { lat = wp.z - (gi.y * uPitch + uRoad * 0.5); along = wp.x; seg = vec2(floor(g.x), gi.y); }
  else { lat = wp.x - (gi.x * uPitch + uRoad * 0.5); along = wp.z; seg = vec2(gi.x, floor(g.y)) + vec2(0.5, 31.7); }
}
float wheelPath(float lat){ float a = abs(lat); return a < 7.0 ? smoothstep(0.55, 1.0, abs(sin(6.2832 * a / 3.4))) * (a < 3.5 ? 1.0 : 0.35) : 0.0; }
float roadAge(vec2 seg){ return sh21(seg * 0.731 + 4.2); }
// mirror streaks of the nearest street lights on wet ground
vec3 lampGlints(vec3 wp, vec3 nW, float rough){
  vec3 V = normalize(wp - cameraPosition), R = reflect(V, nW); float s = 0.0;
  for (int i = 0; i < ${MAX_LAMPS}; i++) { if (i >= uLampN) break;
    vec3 L = uLamps[i] - wp; float t = dot(L, R); if (t <= 0.0) continue;
    vec3 c = L - R * t; float d2 = c.x * c.x + c.z * c.z + c.y * c.y * 0.05;
    float w = t * (0.008 + rough * 0.06); s += exp(-d2 / (w * w + 0.0015)) * min(1.0, 30.0 / (t + 8.0)); }
  return vec3(1.0, 0.72, 0.42) * s;
}
`;

const VERT = /* glsl */`
{ vec4 sw = vec4(transformed, 1.0); vec3 sn = objectNormal;
#ifdef USE_BATCHING
  sw = batchingMatrix * sw; sn = mat3(batchingMatrix) * sn;
#endif
#ifdef USE_INSTANCING
  sw = instanceMatrix * sw; sn = mat3(instanceMatrix) * sn;
#endif
  sw = modelMatrix * sw; vSurfW = sw.xyz; vSurfN = normalize(mat3(modelMatrix) * sn); }
`;

/** colour changes (diffuseColor is linear here); sets surfWetK / surfPud for the roughness and light stages */
function colorGLSL(kind: SurfKind) {
  const head = /* glsl */`
  vec3 wp = vSurfW, nW = normalize(vSurfN); float vert = 1.0 - abs(nW.y);
  float big = sfbm(wp.xz * 0.045 + wp.y * 0.03);`;
  if (kind === 'wall' || kind === 'trim') return head + /* glsl */`
  float brickK = 0.0; vec2 brickUv = vec2(0.0);
  { // the lot under this face: one tint per building
    vec2 q = wp.xz - nW.xz * 0.8 - uRoad, bi = floor(q / uPitch), lot = bi * 3.0 + floor((q - bi * uPitch) / (uPitch * 0.4));
    float h1 = sh21(lot + 0.37), h2 = sh21(lot * 1.71 + 9.2);
    float glassK = 0.0;
  #if defined(SURF_FACADE) && defined(USE_EMISSIVEMAP)
    glassK = smoothstep(0.3, 0.7, texture2D(emissiveMap, vEmissiveMapUv).r);
  #endif
  #ifdef SURF_BRICK
    brickK = smoothstep(0.9, 0.955, texture2D(roughnessMap, vRoughnessMapUv).g) * vert;
    brickUv = vec2(dot(wp.xz, vec2(-nW.z, nW.x)), wp.y) / 1.5;
    diffuseColor.rgb *= mix(vec3(1.0), pow(texture2D(uBrickC, brickUv).rgb * 2.0, vec3(1.25)), brickK); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), 0.22 * brickK);
  #endif
    vec3 c = diffuseColor.rgb;
    vec3 tinted = hueShift(c, (h1 - 0.5) * 0.3) * (0.9 + 0.2 * h2);   // a little hue (+-0.15 rad), +-10% value
    c = mix(tinted, c, glassK * 0.8);
    // large-scale variation: blotchy weathering and cleaner patches
    c *= 0.9 + 0.2 * big;
    float lum = dot(c, vec3(0.3, 0.59, 0.11));
    // rain streaks: thin vertical runs, stronger on some walls
    float s = dot(wp.xz, vec2(-nW.z, nW.x));
    float run = svn(vec2(s * 2.7, wp.y * 0.06 + h1 * 9.0)) * svn(vec2(s * 0.6 + 3.0, wp.y * 0.15));
    float streak = smoothstep(0.35, 0.75, run) * vert * (0.4 + 0.6 * big);
  #if defined(SURF_FACADE) && defined(USE_MAP)
    { // under each sill: a darker stain running down from the window corners
      vec2 cu = vMapUv * uGrid; vec2 cf = fract(cu); float cy = 1.0 - cf.y;
      float below = cy > 0.78 ? (cy - 0.78) / 0.42 : (cy < 0.2 ? (cy + 0.22) / 0.42 : 2.0);
      float colm = smoothstep(0.24, 0.3, cf.x) * (1.0 - smoothstep(0.7, 0.76, cf.x));
      float drip = svn(vec2((floor(cu.x) + cf.x) * 26.0, floor(cu.y) * 3.1)) ;
      streak += (1.0 - glassK) * colm * smoothstep(0.35, 0.8, drip) * max(0.0, 1.0 - below) * 0.9;
    }
  #endif
    c *= 1.0 - 0.3 * clamp(streak, 0.0, 1.0);
    // grime at the base of walls (splash zone), uneven
    float base = 1.0 - smoothstep(0.2, 0.9 + 1.6 * svn(vec2(s * 0.35, 1.0)), wp.y);
    c = mix(c, c * vec3(0.4, 0.36, 0.31), base * vert * (0.65 + 0.35 * svn(vec2(s * 3.0, wp.y * 4.0))));
    // soot: under ledges and cornices (faces looking down), and dark tops of trim
    ${kind === 'trim' ? 'c *= 1.0 - 0.45 * smoothstep(0.2, 0.8, -nW.y) - 0.18 * smoothstep(0.5, 1.0, nW.y) * (0.5 + big);' : 'c *= 1.0 - 0.35 * smoothstep(0.2, 0.8, -nW.y);'}
    ${kind === 'trim' ? 'c *= 1.0 - 0.2 * vert * smoothstep(8.0, 30.0, wp.y) * smoothstep(0.45, 0.8, svn(vec2(s * 1.3, wp.y * 0.4)));' : ''}
    // sun fade: the sunny side bleaches with height
    float sunny = max(0.0, dot(normalize(nW.xz + 1e-4), normalize(uSunDir.xz))) * vert * smoothstep(3.0, 40.0, wp.y);
    c = mix(c, vec3(lum) * 1.08 + 0.01, sunny * 0.28 * (1.0 - glassK));
    // wet walls darken a little in the rain, most at the base
    c *= 1.0 - uWet * (0.1 + 0.2 * base);
    diffuseColor.rgb = c;
  }
  float surfWetK = 0.0, surfPud = 0.0;`;
  if (kind === 'asphalt') return head + /* glsl */`
  float lat, along; vec2 seg; roadFrame(wp, lat, along, seg);
  float age = roadAge(seg), wheel = wheelPath(lat);
  vec3 c = diffuseColor.rgb; float lum = dot(c, vec3(0.3, 0.59, 0.11));
  float fine = svn(wp.xz * 3.1), mid = sfbm(wp.xz * 0.35);
  float aged = smoothstep(0.25, 0.75, age);
  // fresh: deep charcoal and even; old: grey, bleached, blotchy
  vec3 fresh = vec3(0.028, 0.029, 0.032) * (0.85 + 0.3 * fine);
  vec3 old = vec3(lum) * vec3(1.55, 1.52, 1.47) * (0.85 + 0.3 * mid);
  c = age < 0.25 ? mix(fresh, c, age * 2.0) : mix(c, old, aged * 0.85);
  float patchK = 0.0, hole = 0.0, crack = 0.0;
  if (age > 0.55) {
    // utility-cut patches: darker rectangles with a tar seam
    vec2 pc = vec2(along / 5.5, lat / 2.4 + 0.5); vec2 pi = floor(pc), pf = fract(pc);
    float ph = sh21(pi + seg * 3.3);
    if (ph < 0.1 * (age - 0.55) * 2.2 && svn(pi * 0.7 + seg) > 0.35) {
      vec2 e = min(pf, 1.0 - pf) * vec2(5.5, 2.4); float ed = min(e.x, e.y);
      patchK = 1.0; c = mix(c, vec3(0.035, 0.036, 0.04) * (0.9 + 0.2 * fine), 0.9);
      c *= 1.0 - 0.55 * (1.0 - smoothstep(0.03, 0.09, ed));
    }
    // crack network, sealed with tar on some roads
    float cn = abs(sfbm(wp.xz * 0.3 + seg) - 0.5);
    crack = (1.0 - smoothstep(0.002, 0.007, cn)) * (1.0 - patchK) * smoothstep(0.6, 0.95, age) * smoothstep(0.4, 0.6, svn(wp.xz * 0.08 + seg * 2.0));
    c *= 1.0 - 0.6 * crack;
    // potholes in the wheel paths of the oldest roads
    float ph2 = svn(wp.xz * 0.55 + seg * 7.0) * (0.75 + 0.35 * wheel);
    hole = smoothstep(0.86, 0.9, ph2) * smoothstep(0.75, 1.0, age) * (1.0 - patchK);
    float rim = smoothstep(0.82, 0.86, ph2) * (1.0 - hole) * smoothstep(0.75, 1.0, age);
    c = mix(c, c * 1.35 + 0.01, rim * 0.6); c = mix(c, vec3(0.02, 0.019, 0.018) + 0.02 * fine, hole);
  }
  // polished wheel paths; oil between them is in the road's own grime strip
  c *= 1.0 + 0.06 * wheel * (age - 0.3);
  // wetness and puddles: in low spots, gutters, ruts and potholes
  float gutter = smoothstep(6.6, 8.4, abs(lat)) * (abs(lat) < 9.2 ? 1.0 : 0.0);
  float pm = sfbm(wp.xz * 0.11 + 13.0) + 0.16 * gutter + 0.07 * wheel + 0.08 * age + 0.6 * hole;
  float surfPud = smoothstep(0.0, 0.16, pm + 0.04 * (fine - 0.5) - (0.97 - 0.3 * sqrt(uPuddle))) * step(0.02, uPuddle);
  float surfWetK = uWet;
  c *= 1.0 - 0.35 * max(uWet, surfPud) - 0.15 * surfPud;
  diffuseColor.rgb = c;`;
  if (kind === 'paint') return head + /* glsl */`
  float lat, along; vec2 seg; roadFrame(wp, lat, along, seg);
  float age = roadAge(seg), wheel = wheelPath(lat);
  float wear = wheel * (0.35 + 0.65 * age) + 0.25 * smoothstep(0.6, 1.0, age);
  float grain = svn(wp.xz * 2.6) * 0.6 + svn(wp.xz * 9.0 + 3.1) * 0.32 + svn(wp.xz * 31.0) * 0.08;
  if (diffuseColor.g > diffuseColor.r * 1.6) wear *= 0.35;   // green bike lanes see few tyres
  if (grain < wear * 0.8) discard;
  diffuseColor.rgb *= mix(1.0, 0.72, age * 0.7 + wheel * 0.2) * (0.92 + 0.08 * big);
  float surfWetK = uWet, surfPud = 0.0;
  diffuseColor.rgb *= 1.0 - 0.25 * uWet;`;
  if (kind === 'decal') return head + /* glsl */`
  float surfWetK = uWet * step(0.5, nW.y), surfPud = 0.0;
  diffuseColor.rgb *= 1.0 - 0.3 * surfWetK;
  diffuseColor.a *= 1.0 - smoothstep(110.0, 160.0, distance(wp, cameraPosition));`;
  // walk / kerb
  return head + /* glsl */`
  vec3 c = diffuseColor.rgb;
  c *= 0.9 + 0.18 * big;
  float s = dot(wp.xz, vec2(1.0, 0.0));
  // trodden: darker gum-grey blotches and grime along the kerb and building lines
  c *= 1.0 - 0.12 * smoothstep(0.55, 0.8, sfbm(wp.xz * 0.6 + 4.0));
  ${kind === 'kerb' ? 'c *= 1.0 - 0.25 * vert * (1.0 - smoothstep(0.0, 0.2, wp.y));' : ''}
  float pm = sfbm(wp.xz * 0.16 + 3.0);
  float surfPud = smoothstep(0.0, 0.12, pm - (1.08 - 0.3 * uPuddle)) * step(0.02, uPuddle) * step(0.5, nW.y);
  float surfWetK = uWet * (0.75 + 0.25 * step(0.5, nW.y));
  c *= 1.0 - 0.28 * surfWetK - 0.12 * surfPud;
  diffuseColor.rgb = c;`;
}

function roughGLSL(kind: SurfKind) {
  if (kind === 'wall' || kind === 'trim') return 'roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.6, uWet * 0.6);';
  const floorR = kind === 'asphalt' ? '0.15' : kind === 'paint' ? '0.2' : '0.3';
  return `roughnessFactor = mix(roughnessFactor, ${floorR}, surfWetK); roughnessFactor = mix(roughnessFactor, 0.025, surfPud);`;
}

/**
 * Patch a material with the weathering for `kind`. Safe to call more than once; chains any existing
 * onBeforeCompile (the facade's lit windows) and keeps program sharing via the cache key.
 */
export function weather<T extends THREE.Material>(m: T, kind: SurfKind, opts: { facade?: boolean; brick?: boolean } = {}, id = ''): T {
  const ud = m.userData as any; if (ud.surf) return m; ud.surf = kind;
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
  const ground = kind === 'asphalt' || kind === 'walk' || kind === 'kerb' || kind === 'paint' || kind === 'decal';
  if (opts.brick) loadBrick();
  if (GPU.on) { weatherStage(m, kind, opts, id); if (ground && (m as any).isMeshStandardMaterial) GROUND.push(m as any); return m; }
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    Object.assign(sh.uniforms, SURF);
    if (opts.facade) sh.defines = { ...(sh.defines || {}), SURF_FACADE: '' };
    sh.vertexShader = 'varying vec3 vSurfW; varying vec3 vSurfN;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + VERT);
    if (opts.brick) { Object.assign(sh.uniforms, BRICK); sh.defines = { ...(sh.defines || {}), SURF_BRICK: '' }; }
    let fs = sh.fragmentShader;
    fs = (opts.brick ? 'uniform sampler2D uBrickC, uBrickN;\n' : '') + PARS + fs;
    if (opts.brick) fs = fs.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 bn = texture2D(uBrickN, brickUv).xyz * 2.0 - 1.0; // relief: raised brick faces, sunk mortar
        normal = normalize(normal + mat3(viewMatrix) * (vec3(-nW.z, 0.0, nW.x) * bn.x + vec3(0.0, 1.0, 0.0) * bn.y) * brickK * 0.9); }`);
    fs = fs.replace('#include <color_fragment>', '#include <color_fragment>\n' + colorGLSL(kind));
    fs = fs.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + roughGLSL(kind));
    if (ground) {
      // rain ripples in puddles (a gentle view-space normal wobble)
      fs = fs.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (surfPud > 0.0 && uRain > 0.0) { vec2 rp = wp.xz * 3.0; float t = uSurfTime;
          vec2 w = vec2(svn(rp + vec2(t * 1.7, 0.0)) - svn(rp + vec2(0.0, t * 1.9) + 5.0), svn(rp * 1.3 - t * 1.3) - 0.5) * 0.12 * uRain * surfPud;
          normal = normalize(normal + vec3(w.x, 0.0, w.y)); }`);
      fs = fs.replace('#include <opaque_fragment>', `
        { float wk = max(surfWetK * 0.55, surfPud);
          if (surfPud > 0.0) { // puddles mirror the sky above the street
            vec3 Vv = normalize(wp - cameraPosition), Rr = reflect(Vv, vec3(0.0, 1.0, 0.0));
            float fres = 0.04 + 0.96 * pow(1.0 - max(0.0, -Vv.y), 5.0);
            vec3 sky = mix(uSky * 0.45, uSky, smoothstep(0.05, 0.35, Rr.y)) + uNight * vec3(0.035, 0.028, 0.02);
            outgoingLight = mix(outgoingLight, sky, clamp(fres * 1.4, 0.0, 0.85) * surfPud); }
          if (wk > 0.01 && uNight > 0.01) outgoingLight += lampGlints(wp, vec3(0.0, 1.0, 0.0), mix(0.35, 0.02, surfPud)) * wk * uNight * 1.3; }
        #include <opaque_fragment>`);
    }
    sh.fragmentShader = fs;
  };
  m.customProgramCacheKey = () => prevKey.call(m) + '|surf:' + kind + (opts.facade ? 'F' : '') + (opts.brick ? 'B' : '');
  if (ground && (m as any).isMeshStandardMaterial) GROUND.push(m as any);
  m.needsUpdate = true;
  return m;
}

// ---------- host hook ----------
export interface SurfHost {
  scene: THREE.Scene; renderer: THREE.WebGLRenderer; cam: THREE.PerspectiveCamera; net: any; map: any;
  colliders: { x0: number; z0: number; x1: number; z1: number }[]; poolMat: THREE.Material; night(): number;
  st: { x: number; z: number }; focus?(): { x: number; z: number };
}
/** Owns the decals, the wet-weather state and steam, and drives the shared uniforms. City3D calls update() each frame. */
export class Surfaces {
  decals: Decals; wet: Wet;
  /** test hooks: force wetness 0..1 (and rain on when > 0.5); -1 = follow the game's weather */
  wetOverride = -1; steamOverride = -1; buildMs = 0;
  constructor(public host: SurfHost) {
    SURF.uPitch.value = host.map.grid.pitch; SURF.uRoad.value = host.map.grid.road;
    const t0 = performance.now();
    this.decals = new Decals(host);
    this.wet = new Wet(host, this.decals.manholes);
    this.buildMs = performance.now() - t0;
    // ground materials reflect the city sky (not the default room environment) so puddles mirror something real
    const env = cityEnv(host.renderer);
    for (const m of GROUND) { m.envMap = env; m.needsUpdate = true; }
  }
  update(dt: number, hour: number) {
    SURF.uSurfTime.value += dt; SURF.uHour.value = hour;
    const n = SURF.uNight.value = this.host.night();
    for (const m of GROUND) m.envMapIntensity = 1 - 0.85 * n;
    this.wet.update(dt, this.wetOverride, this.steamOverride);
  }
}
