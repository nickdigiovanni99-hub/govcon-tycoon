// [surfaces] Wet weather for the 3D city: how wet the ground is follows the game's weather (src/ui/weather.ts,
// seeded per day and half-day), integrated over game time so roads stay wet and puddles linger after the rain
// stops. Feeds the shared uniforms in weathering.ts (darker asphalt, roughness ~0.15, puddles that mirror the
// sky and the nearest street lights), and puffs steam from manholes on cold (winter) days.
import * as THREE from 'three';
import { GPU } from '../gpu/core';
import { steamMaterial, pointQuads } from '../gpu/effects';
import { G, gameDate } from '../../api';
import { weatherFor } from '../weather';
import { SURF, MAX_LAMPS, type SurfHost } from './weathering';

const isWet = (k: string) => k === 'rain' || k === 'storm';

export class Wet {
  wet = 0; puddle = 0; lastT = -1;
  lamps: THREE.Vector3[] = []; lampT = 0;
  steam: THREE.Object3D | null = null; steamMat: THREE.ShaderMaterial | null = null;
  constructor(public host: SurfHost, manholes: { x: number; y: number; z: number }[]) {
    // street lights: the light pools under them (roads.ts) tell where the heads are; big pools = tall cobra heads
    const pools: THREE.InstancedMesh[] = [];
    host.scene.traverse((o: any) => { if (o.isInstancedMesh && o.material === host.poolMat) pools.push(o); });
    const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    for (const pm of pools) for (let k = 0; k < pm.count; k++) { pm.getMatrixAt(k, m4); m4.decompose(p, q, s); this.lamps.push(new THREE.Vector3(p.x, p.y + (s.x > 1.1 ? 8.6 : 4.3), p.z)); }
    this.buildSteam(manholes);
  }
  /** game time in hours */
  now() { const S = (G as any).S; return S ? S.day * 24 + S.hour : 0; }
  rainingAt(t: number) { const S = (G as any).S; if (!S) return false; const d = Math.floor(t / 24), h = t - d * 24; return isWet(weatherFor(d, S.city || 'dc', h).kind); }
  /** integrate wetness over game time; on a jump (load, sleep, fast travel) replay the last 8 hours */
  step(dtH: number, raining: boolean, amt: number) {
    if (raining) { this.wet = Math.min(1, this.wet + dtH * 6 * (0.5 + amt)); this.puddle = Math.min(1, this.puddle + dtH * 2.5 * (0.4 + amt)); }
    else { this.wet = Math.max(0, this.wet - dtH / 1.5); this.puddle = Math.max(0, this.puddle - dtH / 4); }
  }
  update(dt: number, wetOverride: number, steamOverride: number) {
    const t = this.now(); const S = (G as any).S;
    let raining = false, amt = 0.6;
    if (S) { const w = weatherFor(S.day, S.city || 'dc', S.hour); raining = isWet(w.kind); amt = w.amt || 0.6; }
    if (this.lastT < 0 || t < this.lastT || t - this.lastT > 1) {
      this.wet = 0; this.puddle = 0;
      for (let tt = t - 8; tt < t; tt += 0.1) this.step(0.1, this.rainingAt(tt), 0.6);
    } else this.step(t - this.lastT, raining, amt);
    this.lastT = t;
    let wet = this.wet, pud = this.puddle, rain = raining ? amt : 0;
    if (wetOverride >= 0) { wet = Math.min(1, wetOverride * 1.2); pud = wetOverride; rain = wetOverride > 0.5 ? 1 : 0; }
    SURF.uWet.value = wet; SURF.uPuddle.value = pud; SURF.uRain.value = rain;
    // the nearest street lights for reflections in wet ground
    this.lampT -= dt;
    if (this.lampT <= 0 && (wet > 0.02 || pud > 0.02)) {
      this.lampT = 0.4;
      const c = this.host.cam.position;
      const near = this.lamps.map(l => ({ l, d: (l.x - c.x) ** 2 + (l.z - c.z) ** 2 })).filter(o => o.d < 160 * 160).sort((a, b) => a.d - b.d).slice(0, MAX_LAMPS);
      near.forEach((o, k) => SURF.uLamps.value[k].copy(o.l)); SURF.uLampN.value = near.length;
    }
    // manhole steam on cold days: December to March
    if (this.steamMat && this.steam) {
      const month = S ? gameDate(S.day).getMonth() : 6, cold = month === 11 || month <= 2;
      const on = steamOverride >= 0 ? steamOverride > 0 : cold;
      this.steam.visible = on;
      if (on) {
        const u = this.steamMat.uniforms, cam = this.host.cam, h = this.host.renderer.domElement.height;
        u.uT.value += dt; u.uScale.value = h / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
        u.uLight.value = 0.35 + 0.65 * (1 - this.host.night());
      }
    }
  }
  buildSteam(manholes: { x: number; y: number; z: number }[]) {
    // about a third of the manholes vent; 16 puffs each, animated entirely on the GPU
    const vents = manholes.filter((_m, k) => ((k * 2654435761) >>> 0) % 100 < 35), P = 16;
    if (!vents.length) return;
    const pos = new Float32Array(vents.length * P * 3), ph = new Float32Array(vents.length * P);
    vents.forEach((v, i) => { for (let k = 0; k < P; k++) { const j = i * P + k; pos[j * 3] = v.x; pos[j * 3 + 1] = v.y; pos[j * 3 + 2] = v.z; ph[j] = (k + (i * 0.37) % 1) / P; } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    let mat = this.steamMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uT: { value: 0 }, uScale: { value: 600 }, uLight: { value: 1 } },
      vertexShader: /* glsl */`
        attribute float aPh; uniform float uT, uScale; varying float vA;
        void main(){
          float age = fract(uT * 0.22 + aPh), seedv = fract(sin(dot(position.xz, vec2(12.9898, 78.233)) + aPh * 37.0) * 43758.5);
          vec3 p = position + vec3((seedv - 0.5) * 0.5 + age * 2.4 + sin(uT * 0.9 + aPh * 20.0) * 0.5 * age, 0.1 + age * 3.2, (fract(seedv * 7.3) - 0.5) * (0.4 + 1.6 * age) + age * 0.8);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          float d = -mv.z; vA = (1.0 - smoothstep(90.0, 140.0, d)) * smoothstep(0.0, 0.15, age) * (1.0 - age);
          gl_PointSize = vA > 0.0 ? (0.9 + age * 4.2) * uScale / d : 0.0;
        }`,
      fragmentShader: /* glsl */`
        uniform float uLight; varying float vA;
        void main(){ vec2 c = gl_PointCoord - 0.5; float r = dot(c, c) * 4.0; float a = (1.0 - r); if (a <= 0.0) discard;
          gl_FragColor = vec4(vec3(0.86, 0.88, 0.9) * uLight, a * a * vA * 0.22); }`,
    });
    if (GPU.on) mat = this.steamMat = steamMaterial(mat);
    const pts = this.steam = GPU.on ? new THREE.Mesh(pointQuads(g), mat) : new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 3; pts.name = 'surf:steam'; pts.visible = false;
    this.host.scene.add(pts);
  }
}
