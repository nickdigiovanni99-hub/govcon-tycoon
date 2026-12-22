// Sky, sun, moon and the light of the day for the 3D city. Owns: the sky dome (gradient sky with a sun disc,
// clouds, stars and the moon), the sun/moon direction and colour by hour and season (Washington's latitude:
// long low golden-hour shadows, a hard white noon), fog and haze per time and weather, ACES exposure, a gentle
// seasonal grade (warm summer, cool winter), the night street lighting (sodium-orange side streets, white LED
// avenues, as emissive lamp heads, glow halos and light pools on the ground: no real lights) and floodlit
// monuments. It also patches every standard material once with three cheap terms the weather module drives:
// snow on up-facing surfaces, wet ground, and the monument floodlights.
import * as THREE from 'three';
import { atmosphereStage, SUN } from '../gpu/stages';
import { skyMaterial, haloMaterial } from '../gpu/effects';
import { pmremFor, nextFrame, Post } from '../gpu/renderer';
import { GPU } from '../gpu/core';
import { G, gameDate } from '../../api';
import type { City3D } from '../city3d';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { N8AOPass } from 'n8ao';
import { SURF } from './weathering';
import { LEAF_NIGHT } from './trees3d';
import { postOn, gfxLevel } from './gfx';
import { SEASON, seasonAt, holidayLights } from './seasons';

/** Final grade in display space: gentle contrast and saturation, a time-of-day tint and a soft vignette. */
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uTint: { value: new THREE.Color(1, 1, 1) }, uSat: { value: 1.06 }, uCon: { value: 1.05 }, uVig: { value: 0.28 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 uTint; uniform float uSat, uCon, uVig; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 x = c.rgb * uTint;
      float l = dot(x, vec3(0.2126, 0.7152, 0.0722)); x = mix(vec3(l), x, uSat);
      x = (x - 0.5) * uCon + 0.5;
      vec2 d = vUv - 0.5; x *= 1.0 - uVig * smoothstep(0.25, 0.85, dot(d, d) * 2.2);
      gl_FragColor = vec4(clamp(x, 0.0, 1.0), c.a); }`,
};

/** Debug overrides for tests: force the weather or the month. */
export interface AtmDebug { wx?: { kind: string; amt: number } | null; month?: number | null }

// ---------- shared material patch: snow, wet ground, floodlights ----------
const FLOODS = 8;
export const ATM = {
  uSnow: { value: 0 }, uWet: { value: 0 }, uFloodI: { value: 0 }, uFloodCol: { value: new THREE.Color('#ffe8c8') },
  uFlood: { value: Array.from({ length: FLOODS }, () => new THREE.Vector4(0, 0, 0, 0)) },
};
const PATCH_V = `
  { vec4 atW = vec4(transformed, 1.0);
    #ifdef USE_BATCHING
      atW = batchingMatrix * atW;
    #endif
    #ifdef USE_INSTANCING
      atW = instanceMatrix * atW;
    #endif
    atW = modelMatrix * atW; vAtW = atW.xyz;
    vAtN = normalize((vec4(transformedNormal, 0.0) * viewMatrix).xyz); }`;
const PATCH_F_HEAD = `
varying vec3 vAtW; varying vec3 vAtN;
uniform float uAtSnow, uAtWet, uAtFloodI; uniform vec3 uAtFloodCol; uniform vec4 uAtFlood[${FLOODS}];
float atH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float atN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(atH(i), atH(i + vec2(1.0, 0.0)), f.x), mix(atH(i + vec2(0.0, 1.0)), atH(i + vec2(1.0, 1.0)), f.x), f.y); }
`;
const PATCH_F = `
  { vec3 wn = normalize(vAtN); float up = wn.y;
    if (uAtSnow > 0.001) {
      float n = atN(vAtW.xz * 0.45) * 0.65 + atN(vAtW.xz * 3.1) * 0.35;
      // roofs, ledges, cars, lawns; the streets and sidewalks stay clear (plowed and trodden)
      float lift = smoothstep(0.22, 0.3, vAtW.y);
      vec3 dc = diffuseColor.rgb; lift = max(lift, smoothstep(0.015, 0.06, dc.g - max(dc.r, dc.b)) * smoothstep(0.04, 0.1, vAtW.y)); // lawns at kerb height
      float s = uAtSnow * smoothstep(0.42, 0.8, up) * lift * smoothstep(0.35, 0.62, n + uAtSnow * 0.45);
      s = max(s, uAtSnow * 0.25 * smoothstep(0.1, 0.4, up) * lift * n);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.89, 0.94), s);
      roughnessFactor = mix(roughnessFactor, 0.72, s); metalnessFactor = mix(metalnessFactor, 0.0, s);
      totalEmissiveRadiance *= 1.0 - s * 0.85;
    }
    if (uAtWet > 0.001) {
      float wu = uAtWet * smoothstep(0.55, 0.92, up);
      float p = smoothstep(0.5, 0.78, atN(vAtW.xz * 0.11) * 0.7 + atN(vAtW.xz * 0.53) * 0.3);
      diffuseColor.rgb *= 1.0 - 0.38 * wu - 0.12 * uAtWet;
      roughnessFactor = mix(roughnessFactor, mix(0.32, 0.04, p), wu);
    }
    if (uAtFloodI > 0.001) {
      for (int i = 0; i < ${FLOODS}; i++) {
        vec4 f = uAtFlood[i]; if (f.z <= 0.0) continue;
        vec2 d = vAtW.xz - f.xy; float r = length(d);
        if (r > f.z || vAtW.y > f.w) continue;
        vec2 dir = d / max(r, 0.001); vec2 hn = wn.xz; float hl = length(hn);
        float face = clamp((hl > 0.01 ? dot(hn / hl, dir) * hl : 0.0) * 0.85 + 0.2 + max(up, 0.0) * 0.25, 0.0, 1.0);
        float fall = (1.0 - smoothstep(f.z * 0.55, f.z, r)) * (1.0 - 0.6 * clamp(vAtW.y / f.w, 0.0, 1.0));
        totalEmissiveRadiance += uAtFloodCol * diffuseColor.rgb * face * fall * uAtFloodI;
      }
    }
  }`;
/** Add the atmosphere terms to a MeshStandardMaterial (once; keeps any shader hook it already has). */
export function patchMaterial(m: THREE.Material) {
  const sm = m as THREE.MeshStandardMaterial;
  if (!sm.isMeshStandardMaterial || sm.userData.atm) return;
  sm.userData.atm = 1;
  if (GPU.on) { atmosphereStage(sm); return; }
  const prev = sm.onBeforeCompile, k0 = sm.customProgramCacheKey();
  sm.onBeforeCompile = function (this: any, sh: any, r: any) {
    prev.call(this, sh, r);
    sh.uniforms.uAtSnow = ATM.uSnow; sh.uniforms.uAtWet = ATM.uWet; sh.uniforms.uAtFloodI = ATM.uFloodI;
    sh.uniforms.uAtFloodCol = ATM.uFloodCol; sh.uniforms.uAtFlood = ATM.uFlood;
    sh.vertexShader = 'varying vec3 vAtW; varying vec3 vAtN;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + PATCH_V);
    sh.fragmentShader = PATCH_F_HEAD + sh.fragmentShader.replace('#include <lights_physical_fragment>', PATCH_F + '\n#include <lights_physical_fragment>');
  };
  sm.customProgramCacheKey = () => k0 + '|atm';
  sm.needsUpdate = true;
}
export function patchScene(root: THREE.Object3D) {
  root.traverse((o: any) => { if (o.material && !o.userData.noAtm) for (const m of ([] as THREE.Material[]).concat(o.material)) patchMaterial(m); });
}

// ---------- sky dome ----------
const SKY_V = `varying vec3 vDir; void main() { vDir = position; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w * 0.99999; }`;
const SKY_F = `
uniform vec3 uSunDir, uMoonDir, uZen, uHor, uSunCol, uFogCol, uCloudLit, uCloudShade, uGlow;
uniform float uCloud, uTime, uMoonPhase, uMoonVis, uFlash, uStars, uSunVis;
varying vec3 vDir;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float h31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
void main() {
  vec3 d = normalize(vDir); float y = d.y, t = clamp(y, 0.0, 1.0);
  vec3 col = mix(uHor, uZen, pow(t, 0.5));
  float mu = dot(d, uSunDir), mu01 = max(mu, 0.0);
  // the horizon warms toward the sun (low sun) and the city glows orange at night
  col += uSunCol * exp(-max(y, 0.0) * 6.0) * pow(mu * 0.5 + 0.5, 5.0) * 0.55 * uSunVis;
  col += uGlow * exp(-max(y, 0.0) * 9.0);
  // stars
  if (uStars > 0.01 && y > 0.0) {
    vec3 p = d * 260.0, c = floor(p); float h = h31(c);
    if (h > 0.982) {
      vec3 o = c + 0.5 + (vec3(h31(c + 1.3), h31(c + 2.7), h31(c + 5.1)) - 0.5) * 0.7;
      float r = length(p - o), tw = 0.65 + 0.35 * sin(uTime * (1.5 + h * 6.0) + h * 80.0);
      col += vec3(0.85, 0.9, 1.0) * smoothstep(0.16, 0.0, r) * (h - 0.982) * 55.0 * tw * uStars * smoothstep(0.02, 0.3, y);
    }
  }
  // moon: a lit disc with its phase, and a soft halo
  float mm = dot(d, uMoonDir);
  if (uMoonVis > 0.001) {
    float disc = smoothstep(0.99955, 0.9997, mm);
    if (disc > 0.0) {
      vec3 up = abs(uMoonDir.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
      vec3 ax = normalize(cross(uMoonDir, up)), ay = cross(ax, uMoonDir);
      vec2 q = vec2(dot(d, ax), dot(d, ay)) / 0.0245; float z = sqrt(max(0.0, 1.0 - dot(q, q)));
      float ph = uMoonPhase * 6.2832; vec3 L = vec3(sin(ph), 0.0, -cos(ph));
      float lit = smoothstep(-0.05, 0.1, dot(vec3(q, z), L));
      float mare = 0.82 + 0.18 * vn(q * 3.0 + 7.0);
      col = mix(col, vec3(1.0, 0.97, 0.9) * (0.05 + 2.4 * lit * mare), disc * uMoonVis);
    }
    col += vec3(0.6, 0.68, 0.85) * pow(max(mm, 0.0), 300.0) * 0.25 * uMoonVis * (1.0 - abs(uMoonPhase - 0.5) * 1.6);
  }
  // clouds: a drifting fbm deck, thicker with the weather
  if (y > 0.0) {
    vec2 uv = d.xz / (y + 0.06) * 0.8 + uTime * vec2(0.006, 0.0022);
    float n = fbm(uv * 1.3), n2 = fbm(uv * 3.1 + 4.0);
    float cov = smoothstep(0.64 - 0.52 * uCloud, 0.92 - 0.46 * uCloud, n * 0.8 + n2 * 0.25);
    float lit = clamp(0.5 + (n2 - 0.5) * 1.6 + pow(mu01, 4.0) * 0.6, 0.0, 1.0);
    vec3 cc = mix(uCloudShade, uCloudLit, lit);
    cc += uSunCol * pow(mu01, 10.0) * 0.6 * uSunVis * (1.0 - cov * 0.6);
    col = mix(col, cc, cov * smoothstep(0.0, 0.08, y) * 0.96);
  }
  // melt into the fog at the horizon so far geometry and sky meet without a seam
  col = mix(uFogCol, col, smoothstep(-0.02, 0.16, y));
  // the sun disc and its glare sit on top (dimmed by cloud)
  col += uSunCol * (pow(mu01, 14.0) * 0.28 + pow(mu01, 380.0) * 2.2) * uSunVis;
  col += uSunCol * smoothstep(0.99985, 0.99993, mu) * 30.0 * uSunVis * (1.0 - uCloud * 0.92) * step(0.0, y + 0.02);
  col += vec3(0.75, 0.8, 1.0) * uFlash * (0.4 + 0.6 * smoothstep(-0.1, 0.4, y));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const C = (h: string) => new THREE.Color(h);
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerpC = (out: THREE.Color, a: THREE.Color, b: THREE.Color, t: number) => out.copy(a).lerp(b, Math.max(0, Math.min(1, t)));

// palette (sRGB hex, THREE converts to linear)
const P = {
  zenDay: C('#3a78c8'), zenGold: C('#4d6ea8'), zenTwi: C('#1b2a5c'), zenNight: C('#03060f'),
  horDay: C('#bfd4ea'), horGold: C('#f3c49a'), horTwi: C('#c98468'), horNight: C('#0d1424'),
  sunNoon: C('#fff7ec'), sunGold: C('#ffb46b'), sunLow: C('#ff8c48'), moon: C('#9fb4ff'),
  skyDay: C('#c4d8f2'), skyGold: C('#d9c4b8'), skyNight: C('#5a6ea8'), gndDay: C('#7d7464'), gndNight: C('#2a2a30'),
  grey: C('#8e97a2'), greyNight: C('#14171d'), glowNight: C('#2a1a10'),
  cloudDay: C('#ffffff'), cloudShadeDay: C('#a9b2bf'), cloudNight: C('#2a2622'), cloudShadeNight: C('#0c0d10'),
  warm: C('#fff0dc'), cool: C('#e6eeff'), sodium: C('#ffb347'), led: C('#e8f0ff'),
};

export class Sky {
  c3: City3D; hour = 12; lightsOn = 0; dbg: AtmDebug = {}; atm = ATM;
  dome: THREE.Mesh; mat: THREE.ShaderMaterial; fog: THREE.Fog;
  /** filled in by the weather module: cloud cover 0..1, rain 0..1, snow 0..1, lightning flash 0..1, dawn fog 0..1 */
  wx = { cloud: 0.15, rain: 0, snow: 0, flash: 0, mist: 0, kind: 'clear', amt: 0 };
  sunDir = new THREE.Vector3(0, 1, 0); moonDir = new THREE.Vector3(0, -1, 0); sunEl = 45;
  ledMat: THREE.MeshStandardMaterial | null = null; halo: THREE.Mesh | null = null; haloMat: THREE.ShaderMaterial | null = null;
  envScene: THREE.Scene; pmrem: THREE.PMREMGenerator | null = null; envRT: THREE.WebGLRenderTarget | null = null; envKey = '';
  season = 0; t = 0; scanT = 0; baseHemi = 1; baseExposure = 1;
  composer: any = null; bloomOn = false; postKey = '';
  constructor(c3: City3D) {
    this.c3 = c3;
    const r = c3.renderer, scene = c3.scene;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
    this.fog = new THREE.Fog('#c9d6e2', 260, 950); scene.fog = this.fog; scene.background = null;
    const u = {
      uSunDir: { value: this.sunDir }, uMoonDir: { value: this.moonDir }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() },
      uSunCol: { value: new THREE.Color() }, uFogCol: { value: new THREE.Color() }, uCloudLit: { value: new THREE.Color() }, uCloudShade: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() }, uCloud: { value: 0.2 }, uTime: { value: 0 }, uMoonPhase: { value: 0.5 }, uMoonVis: { value: 0 }, uFlash: { value: 0 },
      uStars: { value: 0 }, uSunVis: { value: 1 },
    };
    this.mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false });
    if (GPU.on) this.mat = skyMaterial(this.mat);
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), this.mat);
    this.dome.frustumCulled = false; this.dome.renderOrder = -1000; this.dome.userData.noAtm = true; this.dome.name = 'sky';
    scene.add(this.dome);
    // a copy of the sky over a dark ground disc, rendered into the environment map when the light changes
    this.envScene = new THREE.Scene();
    const envDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), this.mat); this.envScene.add(envDome);
    const gnd = new THREE.Mesh(new THREE.CircleGeometry(390, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#3e3d3a' })); gnd.position.y = -2; this.envScene.add(gnd);
    this.envGround = gnd.material as THREE.MeshBasicMaterial;
    try { this.pmrem = pmremFor(r); } catch { this.pmrem = null; }
    this.lamps(); this.floods();
    patchScene(scene);
    // patch what other modules add later (cars, people) before its first compile; a slow rescan catches the rest
    const add = scene.add.bind(scene);
    scene.add = ((...objs: THREE.Object3D[]) => { for (const o of objs) patchScene(o); return add(...objs); }) as any;
  }
  envGround: THREE.MeshBasicMaterial;
  setHour(h: number) { this.hour = h; }

  // ---------- night street lighting ----------
  /** Sodium side streets and white LED avenues: split the shared lamp material, recolour the light pools, add glow halos. */
  lamps() {
    const c3 = this.c3, roads = c3.roads; if (!roads) return;
    const sodium = roads.lampMat; sodium.emissive.copy(P.sodium); sodium.color.set('#f6e7cc');
    const led = this.ledMat = sodium.clone(); led.emissive.copy(P.led); led.color.set('#eef2f6'); led.name = 'lamp-led';
    const halos: { x: number; y: number; z: number; c: THREE.Color; s: number }[] = [];
    const v = new THREE.Vector3(), m4 = new THREE.Matrix4();
    roads.group.traverse((o: any) => {
      if (!o.isInstancedMesh || o.material !== sodium) return;
      const g = o.geometry as THREE.BufferGeometry; g.computeBoundingBox(); const bb = g.boundingBox!, sz = bb.getSize(new THREE.Vector3()), ctr = bb.getCenter(new THREE.Vector3());
      // the acorn globe is round; cobra heads and freeway luminaires are flat lenses (avenues, freeway: LED)
      const isLed = sz.y < Math.max(sz.x, sz.z) * 0.5;
      if (isLed) o.material = led;
      for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, m4); v.copy(ctr).applyMatrix4(m4); halos.push({ x: v.x, y: v.y - (isLed ? 0.15 : 0), z: v.z, c: isLed ? P.led : P.sodium, s: isLed ? 2.6 : 2.0 }); }
    });
    // light pools: white under avenue/freeway lamps (the bigger pools), sodium elsewhere
    const pm = roads.poolMat;
    { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d')!;
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let k = 0; k <= 16; k++) { const u = k / 16; gr.addColorStop(u, `rgba(255,255,255,${(0.8 * Math.exp(-u * u * 4.5) * (1 - u ** 4)).toFixed(3)})`); } // bell-shaped: no visible rim
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128); if (pm.map) pm.map.dispose(); pm.map = new THREE.CanvasTexture(cv); pm.map.colorSpace = THREE.SRGBColorSpace; pm.needsUpdate = true; }
    roads.group.traverse((o: any) => {
      if (!o.isInstancedMesh || o.material !== pm) return;
      const s = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Vector3();
      for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, m4); m4.decompose(p, q, s); o.setColorAt(k, s.x > 1.1 ? C('#d8e4ff') : C('#ffa53c')); }
      if (o.instanceColor) o.instanceColor.needsUpdate = true;
    });
    if (!halos.length) return;
    // glow halos: camera-facing quads, one instanced draw, faded by distance (a cheap stand-in for bloom)
    const geo = new THREE.InstancedBufferGeometry(); const base = new THREE.PlaneGeometry(1, 1);
    geo.index = base.index; geo.setAttribute('position', base.attributes.position); geo.setAttribute('uv', base.attributes.uv);
    const pos = new Float32Array(halos.length * 4), col = new Float32Array(halos.length * 3);
    halos.forEach((h, k) => { pos.set([h.x, h.y, h.z, h.s], k * 4); const lc = h.c.clone(); col.set([lc.r, lc.g, lc.b], k * 3); });
    geo.setAttribute('aPos', new THREE.InstancedBufferAttribute(pos, 4)); geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(col, 3));
    geo.instanceCount = halos.length;
    this.haloMat = new THREE.ShaderMaterial({
      uniforms: { uI: { value: 0 }, uWet: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute vec4 aPos; attribute vec3 aCol; varying vec2 vUv; varying vec3 vCol; varying float vA; uniform float uWet;
        void main() { vec4 v = viewMatrix * vec4(aPos.xyz, 1.0); float dist = -v.z;
          float s = aPos.w * (1.0 + uWet * 0.6) * (1.0 + smoothstep(40.0, 260.0, dist) * 1.2);
          v.xy += position.xy * s; v.z += 0.6; vUv = uv; vCol = aCol;
          vA = (1.0 - smoothstep(260.0, 520.0, dist)) * smoothstep(1.5, 6.0, dist);
          gl_Position = projectionMatrix * v; }`,
      fragmentShader: `uniform float uI; varying vec2 vUv; varying vec3 vCol; varying float vA;
        void main() { float r = length(vUv - 0.5) * 2.0; float g = exp(-r * r * 9.0) * 0.9 + exp(-r * 3.2) * 0.25;
          gl_FragColor = vec4(vCol * g * uI * vA * (1.0 - smoothstep(0.85, 1.0, r)), 1.0);
          #include <colorspace_fragment>
        }`,
    });
    if (GPU.on) this.haloMat = haloMaterial(this.haloMat);
    this.halo = new THREE.Mesh(geo, this.haloMat); this.halo.frustumCulled = false; this.halo.renderOrder = 3; this.halo.userData.noAtm = true; this.halo.name = 'lamp-halos';
    c3.scene.add(this.halo);
  }
  /** Floodlit monuments and landmark buildings: spots (x, z, radius, height) for the material patch. */
  floods() {
    const M = this.c3.map, Gd = M.grid, spots: [number, number, number, number][] = [];
    const ctr = (i: number, j: number) => [Gd.road + i * Gd.pitch + Gd.block / 2, Gd.road + j * Gd.pitch + Gd.block / 2];
    for (const b of M.blocks as any[]) {
      const [x, z] = ctr(b.i, b.j);
      if (b.name === 'The Monument' || b.monument === 'obelisk') spots.push([x, z, 30, 160]);
      else if (b.name === 'West Potomac Park') spots.push([x, Gd.road + b.j * Gd.pitch + 4.5 + 20, 32, 26]);
      else if (b.monument) spots.push([x, z, 22, 110]);
      else if (b.kind === 'park' && b.i === 10 && b.j === 8) spots.push([x, z, 44, 70]);
      else if (b.name === 'The Mall' && b.i === 9 && b.j === 2) spots.push([x, Gd.road + b.j * Gd.pitch + 26, 34, 40]);
    }
    for (const mg of M.megas) if (mg.model !== 'pentagon') {
      const x0 = Gd.road + mg.i0 * Gd.pitch, z0 = Gd.road + mg.j0 * Gd.pitch, x1 = mg.i1 * Gd.pitch + Gd.pitch, z1 = mg.j1 * Gd.pitch + Gd.pitch;
      spots.push([(x0 + x1) / 2, (z0 + z1) / 2, Math.min(x1 - x0, z1 - z0) * 0.42, 90]);
    }
    spots.slice(0, FLOODS).forEach((s, k) => ATM.uFlood.value[k].set(s[0], s[1], s[2], s[3]));
  }

  // ---------- sun and moon ----------
  month() { const d = this.dbg.month; if (d != null) return d; try { return gameDate(G.S.day).getMonth(); } catch { return 5; } }
  /** Sun direction for hour h on the season factor k (+1 midsummer, -1 midwinter); returns elevation in degrees. */
  sunAt(h: number, k: number, out: THREE.Vector3) {
    const rise = 6.6 - 0.85 * k, set = 18.7 + 1.9 * k, f = (h - rise) / (set - rise);
    const maxEl = (51 + 23.4 * k) * Math.PI / 180;
    let el = Math.asin(Math.sin(maxEl) * Math.sin(Math.PI * f));
    if (f < 0 || f > 1) el = Math.max(el, -0.45);
    const phi = -0.55 * k + f * (Math.PI + 1.1 * k);
    out.set(Math.cos(el) * Math.cos(phi), Math.sin(el), Math.cos(el) * Math.sin(phi)).normalize();
    return el * 180 / Math.PI;
  }

  // ---------- per frame ----------
  update(dt: number) {
    const c3 = this.c3; this.t += dt;
    const mo = this.month(), doy = mo * 30.4 + 15, k = Math.cos((doy - 172) / 365.25 * 2 * Math.PI); this.season = k;
    const h = this.hour, e = this.sunEl = this.sunAt(h, k, this.sunDir);
    let day = 0; try { day = G.S.day || 0; } catch { /* tests */ }
    const age = (((day + 9) % 29.53) + 29.53) % 29.53 / 29.53;
    const me = this.sunAt(((h - age * 24.84) % 24 + 24) % 24, k, this.moonDir);
    const w = this.wx, cloud = Math.max(w.cloud, 0), dark = Math.min(1, cloud * 0.75 + w.rain * 0.35 + w.snow * 0.2);
    // phases of the day
    const sunUp = sm(-3, 6, e), warmth = 1 - sm(4, 24, e); (this as any).warmth = warmth * sunUp; const twi = sm(-12, -1, e) * (1 - sm(-1, 7, e)), night = 1 - sm(-11, -2, e); (this.c3 as any).nightK = Math.max(night, 1 - sunUp); LEAF_NIGHT.value = Math.max(night, 1 - sunUp); { const dd = this.dbg.month != null ? this.dbg.month * 30.4 + 15 : (() => { try { const d = gameDate(G.S.day); return (d.getTime() - new Date(d.getFullYear(), 0, 1).getTime()) / 864e5; } catch { return 170; } })(); const ss = seasonAt(dd); SEASON.uFall.value = ss.fall; SEASON.uBare.value = ss.bare; let hl = 0; try { const gd = gameDate(G.S.day); hl = this.dbg.month != null ? holidayLights(this.dbg.month, 10) : holidayLights(gd.getMonth(), gd.getDate()); } catch { /* no game */ } SEASON.uLights.value = hl * Math.max(night, 1 - sunUp); SEASON.uTime.value = performance.now() / 1000; }
    const lights = this.lightsOn = Math.max(1 - sm(-3, 5, e), Math.min(0.8, dark) * (1 - sm(12, 30, e)));
    // season grade: warm summer, cool winter
    const grade = new THREE.Color().copy(k > 0 ? P.warm : P.cool).lerp(new THREE.Color(1, 1, 1), 1 - Math.abs(k) * 0.9);
    // sun or moon drives the shadowed light
    const sun = c3.sun, useMoon = e < -3.5 && me > 3;
    const sc = new THREE.Color();
    if (!useMoon) {
      lerpC(sc, P.sunNoon, P.sunGold, warmth); if (e < 4) sc.lerp(P.sunLow, sm(4, -1, e) * 0.6);
      sun.color.copy(sc).multiply(grade);
      sun.intensity = sm(-2.5, 9, e) * (2.1 + 1.25 * sm(10, 45, e)) * (1 - 0.82 * dark);
    } else {
      const full = 0.5 - 0.5 * Math.cos(age * 2 * Math.PI);
      sun.color.copy(P.moon); sun.intensity = (0.08 + 0.32 * full) * sm(3, 15, me) * (1 - 0.8 * dark);
    }
    const L = useMoon ? this.moonDir : this.sunDir, ld = new THREE.Vector3().copy(L); if (ld.y < 0.1) { ld.y = 0.1; ld.normalize(); }
    const f = c3.focus(), fy = c3.carY || 0;
    sun.position.set(f.x + ld.x * 250, fy + ld.y * 250, f.z + ld.z * 250); sun.target.position.set(f.x, fy, f.z); sun.target.updateMatrixWorld();
    SUN.dir.value.copy(ld); SUN.col.value.copy(sun.color).multiplyScalar(sun.intensity);
    (c3 as any).sunAz = Math.atan2(L.z, L.x);
    // ambient: sky above, ground below
    const hemi = c3.hemi;
    lerpC(hemi.color, P.skyDay, P.skyGold, warmth * sunUp); hemi.color.lerp(P.skyNight, night); hemi.color.lerp(P.grey, dark * 0.6 * (1 - night)).multiply(grade);
    lerpC(hemi.groundColor, P.gndDay, P.gndNight, night);
    this.baseHemi = (1.15 * sunUp + 0.6 * twi + 0.6 * night) * (1 - dark * 0.3) + dark * 0.3 * sunUp;
    // sky colours
    const U = this.mat.uniforms, zen = U.uZen.value as THREE.Color, hor = U.uHor.value as THREE.Color;
    lerpC(zen, P.zenDay, P.zenGold, warmth * sunUp); zen.lerp(P.zenTwi, twi); zen.lerp(P.zenNight, night);
    lerpC(hor, P.horDay, P.horGold, warmth * sunUp); hor.lerp(P.horTwi, twi * 0.8); hor.lerp(P.horNight, night);
    const grey = new THREE.Color().copy(P.grey).lerp(P.greyNight, sm(2, -8, e));
    zen.lerp(grey, dark * 0.85); hor.lerp(grey, dark * 0.8); zen.multiply(grade); hor.multiply(grade);
    SURF.uSky.value.copy(hor).lerp(zen, 0.45); // what puddles and wet asphalt mirror
    (U.uSunCol.value as THREE.Color).copy(sc).multiplyScalar(useMoon ? 0 : 1);
    (U.uGlow.value as THREE.Color).copy(P.glowNight).multiplyScalar(night * (0.6 + dark * 0.8));
    U.uCloud.value = cloud; U.uTime.value = this.t; U.uMoonPhase.value = age; U.uMoonVis.value = sm(-2, 4, me) * (1 - cloud * 0.9) * (0.35 + 0.65 * night);
    U.uStars.value = night * (1 - cloud) * (1 - sm(0.3, 0.9, cloud));
    U.uSunVis.value = sm(-6, 1, e) * (1 - cloud * 0.85);
    const cl = U.uCloudLit.value as THREE.Color, cs = U.uCloudShade.value as THREE.Color;
    lerpC(cl, P.cloudDay, sc, warmth * sunUp * 0.7); cl.lerp(P.cloudNight, night); cl.lerp(grey, dark * 0.7);
    lerpC(cs, P.cloudShadeDay, P.cloudShadeNight, night); cs.lerp(grey.clone().multiplyScalar(0.7), dark * 0.6);
    if (twi > 0) { cl.lerp(new THREE.Color('#e88a6a'), twi * 0.6 * (1 - dark)); cs.lerp(new THREE.Color('#4a3a52'), twi * 0.6); }
    // fog: the horizon colour, average of the sky around (warmer toward a low sun), plus haze by hour and weather
    const fc = U.uFogCol.value as THREE.Color; fc.copy(hor).lerp(zen, 0.18); fc.lerp(sc, 0.12 * warmth * sunUp * (1 - dark));
    const mist = w.mist, nearRiver = this.riverNear(c3.cam.position.x);
    let near = 200 + 160 * sunUp * (1 - warmth * 0.5), far = 820 + 420 * sunUp * (1 - warmth * 0.4);
    near *= 1 - 0.55 * dark; far *= 1 - 0.45 * dark - 0.2 * w.rain - 0.35 * w.snow;
    if (mist > 0) { const m = mist * (0.55 + 0.45 * nearRiver); near = near * (1 - m) + 15 * m; far = far * (1 - m) + 260 * m; fc.lerp(new THREE.Color('#c8ccd0').multiply(hor.clone().lerp(new THREE.Color(1, 1, 1), 0.6)), m * 0.7); }
    this.fog.color.copy(fc); this.fog.near = near; this.fog.far = Math.max(near + 80, far);
    // exposure and image-based light
    this.baseExposure = 1.0 + night * 0.16 + dark * 0.08 + twi * 0.16; // twilight lift: a January 7 AM street is moody but readable
    c3.renderer.toneMappingExposure = this.baseExposure;
    (c3.scene as any).environmentIntensity = 0.3 * sunUp + 0.15 * twi + 0.1 * night;
    this.updateEnv(h, cloud);
    // street lighting
    const lm = c3.lampMat; if (lm) lm.emissiveIntensity = lights * 3.2;
    if (this.ledMat) this.ledMat.emissiveIntensity = lights * 3.6;
    if (c3.poolMat) c3.poolMat.opacity = lights * (0.7 + 0.35 * w.rain) * (GPU.on || (this.composer && this.bloomOn) ? 0.5 : 1); // the new renderer always blends in linear light
    if ((GPU.on || (this.composer && this.bloomOn)) && c3.beam) (c3.beam.material as THREE.MeshBasicMaterial).opacity *= 0.4; // linear blending in the bloom path is stronger
    if (this.haloMat) { this.haloMat.uniforms.uI.value = lights * (0.55 + dark * 0.25); this.haloMat.uniforms.uWet.value = w.rain; }
    // lit windows at night; plain facades (roofs, storefront render) carry a white emissive with no window mask: keep them dark
    for (const m of c3.winMats) m.emissiveIntensity = m.emissiveMap || !m.map ? Math.max(lights, night) * 1.4 : 0;
    if (c3.head) c3.head.intensity = lights * 60;
    ATM.uFloodI.value = lights * 0.9;
    // lightning: brief flicker of the sky and ambient
    if (w.flash > 0) { U.uFlash.value = w.flash * 1.6; this.c3.hemi.intensity = this.baseHemi + w.flash * 3.5; c3.renderer.toneMappingExposure = this.baseExposure + w.flash * 0.3; }
    else { U.uFlash.value = 0; this.c3.hemi.intensity = this.baseHemi; }
    // the dome follows the camera; pick up materials of cars and people loaded later
    this.dome.position.copy(c3.cam.position);
    if ((this.scanT -= dt) <= 0) { this.scanT = 2.5; patchScene(c3.scene); }
  }
  /**
   * Post effects (Medium and High by default, menu toggle): MSAA scene target, contact shading,
   * half-resolution bloom on lamps, neon and headlights, then a colour grade and vignette.
   * Returns false when the caller should render normally (post off, or the adaptive quality stepped down twice).
   */
  render() {
    const c3 = this.c3;
    this.bloomOn = postOn() && c3.q.level <= 3;
    if (GPU.on) nextFrame(c3.renderer);
    if (!this.bloomOn) return false;
    const r = c3.renderer, cv = r.domElement, w = cv.width, h = cv.height;
    if (GPU.on) return this.renderGPU();
    const ao = c3.q.level <= 1, key = ao ? gfxLevel() : 'no';
    if (!this.composer || this.postKey !== key) {
      try {
        if (this.composer) { try { this.composer.cp.dispose(); } catch { /* old three */ } }
        const rt = new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, samples: 4 });
        const cp = new EffectComposer(r, rt); let gt: any = null;
        if (ao) {
          try { // contact shading from the depth buffer alone: half resolution on Medium, full on High
            gt = new N8AOPass(c3.scene, c3.cam, w, h); gt.beautyRenderTarget.samples = 4;
            Object.assign(gt.configuration, { gammaCorrection: false, aoRadius: 1.6, distanceFalloff: 0.6, intensity: 2.6, halfRes: gfxLevel() !== 'high' });
            gt.setQualityMode(gfxLevel() === 'high' ? 'Medium' : 'Low'); cp.addPass(gt);
          } catch (e) { console.warn('AO unavailable', e); gt = null; }
        }
        if (!gt) cp.addPass(new RenderPass(c3.scene, c3.cam));
        const b = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.3, 0.45, 1.0); cp.addPass(b); cp.addPass(new OutputPass());
        const g = new ShaderPass(GradeShader); cp.addPass(g);
        this.composer = { cp, b, g, gt, w: 0, h: 0 }; this.postKey = key;
      } catch (e) { console.warn('post effects unavailable', e); this.composer = null; return false; }
    }
    const C = this.composer;
    if (C.w !== w || C.h !== h) { C.w = w; C.h = h; C.cp.setPixelRatio(1); C.cp.setSize(w, h); C.b.resolution.set(w / 2, h / 2); }
    C.b.strength = 0.12 + 0.32 * this.lightsOn;
    // grade by light: warm at golden hour, cool blue at night, neutral at midday
    const u = C.g.uniforms, n = this.lightsOn, warm = (this as any).warmth ?? 0;
    u.uTint.value.setRGB(1 + 0.05 * warm - 0.03 * n, 1 + 0.01 * warm - 0.01 * n, 1 - 0.05 * warm + 0.05 * n);
    u.uSat.value = 1.07 - 0.1 * n; u.uVig.value = 0.22 + 0.12 * n;
    C.cp.render(); return true;
  }
  /** The same post chain on the new renderer, with temporal edge smoothing in place of MSAA. */
  renderGPU() {
    const c3 = this.c3, hi = gfxLevel() === 'high', ao = c3.q.level <= 1 ? (hi ? 'full' : 'half') : null, key = 'gpu' + ao;
    if (!this.composer || this.postKey !== key) {
      this.composer?.dispose();
      try { this.composer = new Post(c3.renderer, c3.scene, c3.cam, { ao, taa: true }); this.postKey = key; }
      catch (e) { console.warn('post effects unavailable', e); this.composer = null; return false; }
    }
    const P = this.composer as Post, n = this.lightsOn, warm = (this as any).warmth ?? 0;
    P.bloom.strength.value = 0.12 + 0.32 * n;
    P.tint.value.setRGB(1 + 0.05 * warm - 0.03 * n, 1 + 0.01 * warm - 0.01 * n, 1 - 0.05 * warm + 0.05 * n); P.sat.value = 1.07 - 0.1 * n; P.vig.value = 0.22 + 0.12 * n;
    P.render(); return true;
  }
  riverNear(x: number) { const r = this.c3.net && this.c3.net.riverX; if (!r) return 0; const d = x < r[0] ? r[0] - x : x > r[1] ? x - r[1] : 0; return 1 - sm(40, 220, d); }
  /** Re-render the image-based light from the sky when the hour or weather moved enough (a few ms). */
  updateEnv(h: number, cloud: number) {
    if (!this.pmrem) return;
    const key = Math.round(h * 4) + ':' + Math.round(cloud * 4) + ':' + Math.round(this.season * 2);
    if (key === this.envKey) return; this.envKey = key;
    try {
      const flash = this.mat.uniforms.uFlash.value, stars = this.mat.uniforms.uStars.value; this.mat.uniforms.uFlash.value = 0; this.mat.uniforms.uStars.value = 0;
      this.envGround.color.copy(this.c3.hemi.groundColor).multiplyScalar(0.6);
      const rt = this.pmrem.fromScene(this.envScene, 0.02, 1, 1000);
      this.mat.uniforms.uFlash.value = flash; this.mat.uniforms.uStars.value = stars;
      if (this.envRT) this.envRT.dispose(); this.envRT = rt; this.c3.scene.environment = rt.texture;
    } catch (e) { console.warn('sky env failed', e); this.pmrem = null; }
  }
}
