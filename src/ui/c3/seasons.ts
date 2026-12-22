// Seasonal foliage for every tree crown in the 3D city: green in spring and summer, orange and red in late
// October and November, bare in winter (most of the crown drops out, what is left reads as twigs), and leaf-out
// in April. One shared uniform pair drives every crown material; sky.ts sets it from the game date.
import * as THREE from 'three';
import { GPU } from '../gpu/core';
import { seasonStage } from '../gpu/stages';

export const SEASON = { uFall: { value: 0 }, uBare: { value: 0 }, uLights: { value: 0 }, uTime: { value: 0 } };

/** Add the seasonal recolour to a crown material (once; keeps any shader hook it already has). `branches`: the tree has real limbs, so nearly every leaf drops up close. */
export function seasonalFoliage(m: THREE.Material, branches = false) {
  const sm = m as THREE.MeshStandardMaterial;
  if (!sm || sm.userData.season) return; sm.userData.season = 1;
  if (GPU.on) { seasonStage(sm, branches); return; }
  const prev = sm.onBeforeCompile, k0 = sm.customProgramCacheKey();
  sm.onBeforeCompile = function (this: any, sh: any, r: any) {
    prev.call(this, sh, r);
    sh.uniforms.uSnFall = SEASON.uFall; sh.uniforms.uSnBare = SEASON.uBare; sh.uniforms.uSnLights = SEASON.uLights; sh.uniforms.uSnTime = SEASON.uTime;
    sh.vertexShader = 'varying vec3 vSnP;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vSnP = (instanceMatrix * vec4(position, 1.0)).xyz;
      #else
        vSnP = position;
      #endif`);
    sh.fragmentShader = 'varying vec3 vSnP; uniform float uSnFall, uSnBare, uSnLights, uSnTime;\nfloat snHash(vec3 p){ p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\n' +
      sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {
        float l = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        float tree = snHash(floor(vSnP * 0.08) + 3.7), h = clamp(0.5 + 0.35 * sin(dot(vSnP, vec3(1.1, 1.7, 0.9))) + 0.3 * (tree - 0.5), 0.0, 1.0);
        vec3 fall = mix(mix(vec3(0.95, 0.55, 0.12), vec3(0.85, 0.22, 0.08), h), vec3(0.75, 0.62, 0.18), step(0.7, tree)) * (0.55 + l * 1.6);
        diffuseColor.rgb = mix(diffuseColor.rgb, fall, uSnFall * (0.75 + 0.25 * tree));
        if (uSnBare > 0.0) {
          if (snHash(floor(vSnP * 11.0)) < uSnBare * ${branches ? 'mix(0.985, 0.86, smoothstep(35.0, 90.0, length(vViewPosition)))' : '0.86'}) discard;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.25, 0.20) * (0.7 + l), uSnBare);
        }
      }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance *= 1.0 - uSnBare; // the green lamp-lit glow is for leaves only
      if (uSnLights > 0.0) { // holiday string lights: warm white with the odd red and green, twinkling
        float c = snHash(floor(vSnP * 4.5) + 9.1);
        if (c > 0.88) { vec3 col = c > 0.98 ? vec3(1.0, 0.12, 0.08) : c > 0.965 ? vec3(0.15, 0.9, 0.25) : vec3(1.0, 0.62, 0.22);
          totalEmissiveRadiance += col * (2.2 + 1.2 * sin(uSnTime * (1.5 + c * 3.0) + c * 60.0)) * uSnLights; }
      }`);
  };
  sm.customProgramCacheKey = () => k0 + '|season';
  sm.needsUpdate = true;
}

/** Fall and bare amounts for a day of the year (0 = Jan 1). */
export function seasonAt(doy: number): { fall: number; bare: number } {
  const ramp = (a: number, b: number, x: number) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  // colour turns Oct 8 (281) to Nov 1 (305); leaves drop Nov 18 (322) to Dec 8 (342); leaf-out Mar 25 (84) to Apr 15 (105)
  const fall = doy >= 250 ? ramp(281, 305, doy) : 0;
  const bare = doy >= 250 ? ramp(322, 342, doy) : 1 - ramp(84, 105, doy);
  return { fall: bare >= 1 ? 0 : fall, bare };
}

/** Holiday lights in the street trees: Dec 1 to Jan 6, after dark. */
export function holidayLights(month: number, date: number): number { return month === 11 || (month === 0 && date <= 6) ? 1 : 0; }
