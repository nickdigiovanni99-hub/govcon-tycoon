// Street trees for the 3D city: real branch structure with photographed leaf cards. The geometry is grown offline
// (art/trees.mjs, with ez-tree) and stored in assets/pbr/trees.json; oaks and ashes, two shapes each. Near trees
// draw in full, far ones and shadows use a light crown. Seasons (seasons.ts) recolour and thin the leaves.
import * as THREE from 'three';
import { GPU } from '../gpu/core';
import { leafStage } from '../gpu/stages';
import { addInstances, type InstanceSet, type InstOpts } from './instancer';
import { registerTrees } from './treehide';
import { seasonalFoliage } from './seasons';
import { pbrTexture, applyScan } from './pbr';
import { gfx } from './gfx';

export interface TreeSpot { x: number; y: number; z: number; yaw: number; s?: number }
interface Packed { s: number; n: number; p: string; nm: string; uv: string; i: string; ao?: string }
interface Variant { leaf: 'oak' | 'ash'; h: number; r: number; trunk: Packed; trunkLite: { i: string }; crown: Packed; lite: Packed }

const bytes = (b: string) => { const s = atob(b), a = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) a[k] = s.charCodeAt(k); return a.buffer; };
function unpack(g: Packed, index = g.i): THREE.BufferGeometry {
  const o = new THREE.BufferGeometry(), q = new Int16Array(bytes(g.p)), p = new Float32Array(q.length);
  for (let k = 0; k < q.length; k++) p[k] = q[k] / 32767 * g.s;
  o.setAttribute('position', new THREE.BufferAttribute(p, 3));
  o.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int8Array(bytes(g.nm)), v => v / 127), 3));
  o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bytes(g.uv)), 2));
  if (g.ao) { const a = new Uint8Array(bytes(g.ao)), c = new Float32Array(a.length * 3); for (let k = 0; k < c.length; k++) c[k] = a[Math.floor(k / 3)] / 255; o.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  o.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(index)), 1)); return o;
}

/** The farthest version: one leaf card in five, enlarged about its own centre to keep the crown's outline. */
function thin(g: THREE.BufferGeometry, keep = 5, grow = 2): THREE.BufferGeometry {
  const o = new THREE.BufferGeometry(), quads = g.getAttribute('position').count / 4, pick: number[] = [], idx: number[] = [];
  for (let q = 0; q < quads; q += keep) { const b = pick.length; for (let v = 0; v < 4; v++) pick.push(q * 4 + v); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  for (const name of ['position', 'normal', 'uv', 'color']) { const a = g.getAttribute(name), n = a.itemSize, d = new Float32Array(pick.length * n); pick.forEach((k, i) => { for (let c = 0; c < n; c++) d[i * n + c] = a.array[k * n + c]; }); o.setAttribute(name, new THREE.BufferAttribute(d, n)); }
  const p = o.getAttribute('position').array as Float32Array;
  for (let q = 0; q < p.length; q += 12) for (let c = 0; c < 3; c++) { const m = (p[q + c] + p[q + 3 + c] + p[q + 6 + c] + p[q + 9 + c]) / 4; for (let v = 0; v < 4; v++) p[q + v * 3 + c] = m + (p[q + v * 3 + c] - m) * grow; }
  o.setIndex(idx); return o;
}

/** 0 by day, 1 at night: street lamps catch the undersides of the crowns (set by sky.ts). */
export const LEAF_NIGHT = { value: 0 };
const wind = { value: 0 };
/** Leaves and thin limbs sway a little; leaves also let some light through from behind. */
function foliage(m: THREE.MeshStandardMaterial) {
  if (GPU.on) { leafStage(m, wind, LEAF_NIGHT); return; }
  m.onBeforeCompile = sh => {
    sh.uniforms.uWind = wind; sh.uniforms.uLeafNight = LEAF_NIGHT;
    sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec3 ip = instanceMatrix[3].xyz; float k = max(0.0, position.y - 2.6) * 0.012;
        transformed.x += (sin(uWind * 1.3 + ip.x * 0.11 + ip.z * 0.07) + 0.35 * sin(uWind * 3.7 + position.z * 1.9 + ip.z)) * k;
        transformed.z += (cos(uWind * 1.1 + ip.z * 0.09) * 0.6 + 0.35 * cos(uWind * 3.1 + position.x * 2.1)) * k; }
      #endif`);
    sh.fragmentShader = 'uniform float uLeafNight;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))) * vec3(1.08, 1.02, 0.8), 0.32); // the leaf photos are greener than leaves on a street`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.86, 0.62) * uLeafNight * 0.1;`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      normal = normalize(vNormal); // both sides of a leaf card shade like the crown they belong to`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      { // sun through the leaves, seen from the shaded side
        float thru = pow(max(0.0, dot(-geometryViewDir, directionalLights[0].direction)), 2.0) * 0.5 + 0.1;
        reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.05, 1.15, 0.55) * directionalLights[0].color * thru * 0.32 * vColor.r; }
      #endif`);
  };
  m.customProgramCacheKey = () => 'foliage';
}

/** Plant the street trees. They appear when the tree file has loaded (behind the city's loading screen). */
export async function streetTrees(root: THREE.Object3D, spots: TreeSpot[]): Promise<void> {
  if (!spots.length) return;
  const res = await fetch('assets/pbr/trees.json'); if (!res.ok) throw new Error('trees.json ' + res.status);
  const variants = await res.json() as Variant[];
  const bark = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 });
  applyScan(bark, 'bark', 1, 1.2);
  const leaves = {} as Record<Variant['leaf'], THREE.MeshStandardMaterial>;
  await Promise.all((['oak', 'ash'] as const).map(async name => {
    const map = await pbrTexture('leaf_' + name, true);
    const m = leaves[name] = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.62, alphaTest: 0.42, side: THREE.DoubleSide, envMapIntensity: 0.5 });
    foliage(m); seasonalFoliage(m, true);
  }));
  const shade: InstOpts = { castShadow: true, shadowDist: () => gfx().treeShadow, parent: root };
  const groups: InstanceSet[][] = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  // whole blocks share a species, as a city plants them
  const kind = (t: TreeSpot) => { const block = Math.floor(t.x / 90) * 7 + Math.floor(t.z / 90) * 13; return ((block % 2 + 2) % 2) * 2 + (Math.abs(Math.floor(t.yaw * 97)) % 2); };
  variants.forEach((v, vi) => {
    const mine = spots.filter(t => kind(t) === vi); if (!mine.length) return;
    const mat = new Float32Array(mine.length * 16), col = new Float32Array(mine.length * 3);
    mine.forEach((t, k) => {
      const f = t.yaw * 53.7 % 1, s = (t.s ?? 1) * (0.86 + 0.2 * f);
      m4.compose(new THREE.Vector3(t.x, t.y, t.z), q.setFromAxisAngle(up, t.yaw), new THREE.Vector3(s, s * (0.95 + 0.12 * (t.yaw * 31.3 % 1)), s)).toArray(mat, k * 16);
      c.setHSL(0.2 + 0.07 * f, 0.22, 0.74 + 0.12 * (t.yaw * 17.9 % 1)).toArray(col, k * 3);
    });
    const crown = unpack(v.crown), lite = unpack(v.lite), trunk = unpack(v.trunk), limbs = unpack(v.trunk, v.trunkLite.i);
    const a = addInstances(root, trunk, bark, mat, { ...shade, shadowGeometry: limbs, lod: { geometry: limbs, dist: 28 }, lod2: { geometry: new THREE.CylinderGeometry(0.09, 0.17, v.h * 0.62, 5, 1, true).translate(0, v.h * 0.31, 0), dist: 80 }, maxDist: 320, name: 'street-trunk' });
    const b = addInstances(root, crown, leaves[v.leaf], mat, { ...shade, colors: col, shadowGeometry: lite, lod: { geometry: lite, dist: 30 }, lod2: { geometry: thin(lite), dist: 90 }, maxDist: 450, name: 'street-crown' });
    b.near.onBeforeRender = () => { wind.value = performance.now() / 1000; };
    groups.push([a, b]);
  });
  registerTrees(groups);
}
