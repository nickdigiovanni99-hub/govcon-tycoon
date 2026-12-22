// Weather in the 3D city, driven by the game's weather (src/ui/weather.ts): rain as streaks around the camera
// with splashes on the ground, wet glossy streets, a darker sky and lower ambient light (through Sky.wx),
// lightning in storms, falling snow in a D.C. winter with snow lying on roofs, ledges, lawns and parked cars
// (a shader term on up-facing normals, see sky.ts), and dawn mist over the river.
// Everything is one or two instanced draws; particles live in a box that wraps around the camera on the GPU.
import * as THREE from 'three';
import { GPU } from '../gpu/core';
import { dropMaterial, splashMaterial } from '../gpu/effects';
import { currentWeather, weatherFor } from '../weather';
import { G } from '../../api';
import type { City3D } from '../city3d';
import { ATM, type Sky } from './sky';

const h01 = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ease = (v: number, to: number, dt: number, tc: number) => v + (to - v) * (1 - Math.exp(-dt / tc));

const DROP_V = `
attribute vec4 aSeed; uniform float uTime, uLen, uWidth, uAmt, uSnow; uniform vec3 uCam, uBox, uVel, uStreak;
varying vec2 vUv; varying float vA;
void main() {
  vec3 p = aSeed.xyz * uBox + uVel * uTime * (0.8 + 0.4 * aSeed.w);
  if (uSnow > 0.5) { p.x += sin(uTime * 0.9 + aSeed.w * 40.0) * 0.7; p.z += cos(uTime * 0.7 + aSeed.w * 23.0) * 0.7; }
  p = mod(p - uCam + uBox * 0.5, uBox) + uCam - uBox * 0.5;
  vec3 tail = p - normalize(uStreak) * uLen;
  vec4 a = viewMatrix * vec4(p, 1.0), b = viewMatrix * vec4(tail, 1.0);
  vec2 sd = b.xy - a.xy; float sl = length(sd); vec2 dir = sl > 1e-4 ? sd / sl : vec2(0.0, 1.0), perp = vec2(-dir.y, dir.x);
  vec4 v = mix(a, b, position.y + 0.5);
  float w = uWidth * (0.7 + 0.6 * fract(aSeed.w * 13.0));
  v.xy += perp * position.x * w;
  if (uSnow > 0.5) v.xy += dir * position.y * w;
  vUv = position.xy + 0.5;
  float r = length(p.xz - uCam.xz);
  vA = step(aSeed.w, uAmt) * smoothstep(0.4, 2.5, -a.z) * (1.0 - smoothstep(uBox.x * 0.32, uBox.x * 0.5, r));
  gl_Position = vA > 0.0 ? projectionMatrix * v : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const DROP_F = `
uniform vec3 uCol; uniform float uAlpha, uSnow; varying vec2 vUv; varying float vA;
void main() {
  float a;
  if (uSnow > 0.5) { float r = length(vUv - 0.5) * 2.0; a = smoothstep(1.0, 0.35, r); }
  else a = (1.0 - abs(vUv.x - 0.5) * 2.0) * smoothstep(0.0, 0.35, vUv.y) * (0.45 + 0.55 * (1.0 - vUv.y));
  gl_FragColor = vec4(uCol, a * uAlpha * vA);
  #include <colorspace_fragment>
}`;
const SPLASH_V = `
attribute vec4 aSeed; uniform float uTime, uAmt, uR, uGround; uniform vec3 uCam; varying vec2 vUv; varying float vPh; varying float vA;
void main() {
  float T = 0.42 + aSeed.z * 0.2, c = uTime / T + aSeed.w, ph = fract(c), cyc = floor(c);
  vec2 o = fract(aSeed.xy + cyc * vec2(0.6180, 0.4142)) * 2.0 - 1.0;
  vec3 wp = vec3(uCam.x + o.x * uR, uGround + 0.05, uCam.z + o.y * uR);
  float s = 0.12 + ph * 0.38;
  wp.xz += position.xz * s;
  vUv = position.xz + 0.5; vPh = ph; vA = step(aSeed.w, uAmt) * (1.0 - smoothstep(uR * 0.6, uR, length(o) * uR));
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;
const SPLASH_F = `
uniform vec3 uCol; uniform float uAlpha; varying vec2 vUv; varying float vPh; varying float vA;
void main() {
  float r = length(vUv - 0.5) * 2.0;
  float ring = smoothstep(0.18, 0.0, abs(r - 0.75)) * (1.0 - vPh) + smoothstep(0.35, 0.0, r) * smoothstep(0.35, 0.0, vPh) * 1.2;
  gl_FragColor = vec4(uCol, ring * uAlpha * vA);
  #include <colorspace_fragment>
}`;

export class Weather3D {
  c3: City3D; sky: Sky; t = 0;
  kind = 'clear'; amt = 0; rain = 0; snow = 0; cloud = 0.15; wet = 0; cover = 0; mist = 0; flash = 0; first = true;
  /** set when lightning strikes: real time (s) and distance (m), for the thunder in ambience.ts */
  bolt = { at: -99, dist: 0, n: 0 };
  drops: THREE.Mesh; dropMat: THREE.ShaderMaterial; splash: THREE.Mesh; splashMat: THREE.ShaderMaterial;
  mistLayers: THREE.Mesh[] = []; mistTex: THREE.Texture | null = null;
  boltLine: THREE.Line | null = null; nextBolt = 4; pulses: { t: number; a: number }[] = [];
  lastDbg: any = undefined; lastCam = new THREE.Vector3(); camVel = new THREE.Vector3(); under = 0;
  constructor(c3: City3D, sky: Sky) {
    this.c3 = c3; this.sky = sky;
    const N = 9000, seeds = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) seeds[i] = Math.random();
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4)); g.instanceCount = N;
    this.dropMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uLen: { value: 0.9 }, uWidth: { value: 0.018 }, uAmt: { value: 0 }, uSnow: { value: 0 }, uCam: { value: new THREE.Vector3() },
        uBox: { value: new THREE.Vector3(44, 26, 44) }, uVel: { value: new THREE.Vector3(1.2, -11, 0.6) }, uStreak: { value: new THREE.Vector3(0, -1, 0) },
        uCol: { value: new THREE.Color('#c4cfdc') }, uAlpha: { value: 0.35 } },
      vertexShader: DROP_V, fragmentShader: DROP_F, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    });
    if (GPU.on) this.dropMat = dropMaterial(this.dropMat);
    this.drops = new THREE.Mesh(g, this.dropMat); this.drops.frustumCulled = false; this.drops.renderOrder = 5; this.drops.visible = false;
    const S = 420, ss = new Float32Array(S * 4); for (let i = 0; i < S * 4; i++) ss[i] = Math.random();
    const sg = new THREE.InstancedBufferGeometry(), sq = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    sg.index = sq.index; sg.setAttribute('position', sq.attributes.position); sg.setAttribute('aSeed', new THREE.InstancedBufferAttribute(ss, 4)); sg.instanceCount = S;
    this.splashMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uAmt: { value: 0 }, uR: { value: 16 }, uGround: { value: 0 }, uCam: { value: new THREE.Vector3() }, uCol: { value: new THREE.Color('#cfd8e4') }, uAlpha: { value: 0.32 } },
      vertexShader: SPLASH_V, fragmentShader: SPLASH_F, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    });
    if (GPU.on) this.splashMat = splashMaterial(this.splashMat);
    this.splash = new THREE.Mesh(sg, this.splashMat); this.splash.frustumCulled = false; this.splash.renderOrder = 4; this.splash.visible = false;
    for (const o of [this.drops, this.splash]) { o.userData.noAtm = true; c3.scene.add(o); }
    this.buildMist();
  }
  /** Low drifting mist layers over the river for foggy dawns. */
  buildMist() {
    const net = this.c3.net, r = net && net.riverX; if (!r) return;
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d')!;
    g.fillStyle = 'rgba(255,255,255,0)'; g.fillRect(0, 0, 256, 256);
    let s = 9; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 60; k++) { const x = rnd() * 256, y = rnd() * 256, rad = 20 + rnd() * 50; for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) {
      const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad); gr.addColorStop(0, `rgba(255,255,255,${0.3 + rnd() * 0.3})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2); } }
    const tex = this.mistTex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1.5, 10);
    const w = r[1] - r[0] + 16, H = net.H, wy = (net.waterY ?? 0);
    [0.9, 2.2, 3.8, 6.0].forEach((y, k) => {
      const t = tex.clone(); t.needsUpdate = true; t.offset.set(k * 0.37, k * 0.21);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H + 200).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, color: '#dfe4e8', transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide }));
      m.position.set((r[0] + r[1]) / 2, wy + y, H / 2); m.renderOrder = 3; m.visible = false; m.userData.noAtm = true; this.c3.scene.add(m); this.mistLayers.push(m);
    });
  }
  /** The weather now: the game's (or a test override) */
  read() {
    const d = this.sky.dbg.wx; if (d) return d;
    try { return currentWeather() as { kind: string; amt: number }; } catch { return { kind: 'clear', amt: 0 }; }
  }
  update(dt: number) {
    const c3 = this.c3, cam = c3.cam; if (!(dt > 0)) dt = 0.016; dt = Math.min(dt, 0.1); this.t += dt;
    const w = this.read(), k = w.kind, a = w.amt || 0; this.kind = k; this.amt = a;
    if (this.sky.dbg.wx !== this.lastDbg) { this.lastDbg = this.sky.dbg.wx; this.first = true; } // a test override snaps
    const h = this.sky.hour; let day = 0, city = 'dc'; try { day = G.S.day || 0; city = (G.S as any).city || 'dc'; } catch { /* tests */ }
    const mo = this.sky.month();
    // targets
    const rainT = k === 'rain' || k === 'storm' ? Math.max(0.3, a) : 0, snowT = k === 'snow' ? Math.max(0.3, a) : 0;
    const cloudT = k === 'clear' ? 0.14 : k === 'cloudy' ? 0.8 : k === 'rain' ? 0.93 : k === 'storm' ? 1 : k === 'snow' ? 0.9 : k === 'fog' ? 0.35 : 0.3;
    let earlierRain = 0, earlierSnow = 0;
    try {
      const am = weatherFor(day, city, 9), y = weatherFor(day - 1, city, 15);
      if (h >= 13 && (am.kind === 'rain' || am.kind === 'storm')) earlierRain = 0.55;
      const winter = mo >= 10 || mo <= 2;
      if (winter && ((h >= 13 && am.kind === 'snow') || y.kind === 'snow' || weatherFor(day - 1, city, 9).kind === 'snow')) earlierSnow = 0.6;
    } catch { /* no game */ }
    const wetT = rainT > 0 ? 0.55 + 0.45 * rainT : earlierRain, coverT = snowT > 0 ? 0.55 + 0.45 * snowT : earlierSnow;
    // dawn mist: some calm mornings, more in spring and autumn
    const calm = k === 'clear' || k === 'cloudy', foggyDay = h01(day * 7.13 + 3) < ([2, 3, 4, 8, 9, 10].includes(mo) ? 0.5 : 0.28);
    const dawn = sm(4.2, 5.8, h) * (1 - sm(8.2, 9.8, h));
    const mistT = k === 'fog' ? 1 : calm && foggyDay ? dawn : 0;
    if (this.first) { this.first = false; this.rain = rainT; this.snow = snowT; this.cloud = cloudT; this.wet = wetT; this.cover = coverT; this.mist = mistT; }
    this.rain = ease(this.rain, rainT, dt, 3); this.snow = ease(this.snow, snowT, dt, 3); this.cloud = ease(this.cloud, cloudT, dt, 4);
    this.wet = ease(this.wet, wetT, dt, wetT > this.wet ? 8 : 40); this.cover = ease(this.cover, coverT, dt, coverT > this.cover ? 10 : 60);
    this.mist = ease(this.mist, mistT, dt, 4);
    // lightning in storms
    if (k === 'storm') {
      this.nextBolt -= dt;
      if (this.nextBolt <= 0) {
        this.nextBolt = 5 + Math.random() * 12;
        const p = [{ t: 0, a: 1 }, { t: 0.08 + Math.random() * 0.05, a: 0.55 }, { t: 0.2 + Math.random() * 0.1, a: 0.8 }];
        for (const q of p) this.pulses.push({ t: this.t + q.t, a: q.a });
        this.bolt = { at: this.t, dist: 300 + Math.random() * 1500, n: this.bolt.n + 1 };
        this.strike();
      }
    }
    let fl = 0; this.pulses = this.pulses.filter(q => this.t - q.t < 0.5);
    for (const q of this.pulses) { const dtp = this.t - q.t; if (dtp >= 0) fl = Math.max(fl, q.a * Math.exp(-dtp * 22)); }
    this.flash = fl;
    if (this.boltLine) { (this.boltLine.material as THREE.LineBasicMaterial).opacity = Math.min(1, fl * 1.5); this.boltLine.visible = fl > 0.02; }
    // feed the sky and the material terms
    Object.assign(this.sky.wx, { cloud: this.cloud, rain: this.rain, snow: this.snow, flash: fl, mist: this.mist, kind: k, amt: a });
    ATM.uSnow.value = this.cover; ATM.uWet.value = Math.max(this.wet, this.cover * 0.3);
    // particles: shelter under the freeway deck or in the tunnel
    const f = c3.focus(), fy = c3.carY || 0;
    const ceil = c3.net && c3.net.ceilingAt ? c3.net.ceilingAt(f.x, f.z, fy) : null;
    this.under = ease(this.under, ceil != null ? 1 : 0, dt, 0.4);
    this.camVel.copy(cam.position).sub(this.lastCam).divideScalar(dt); if (this.camVel.lengthSq() > 2500) this.camVel.set(0, 0, 0); this.lastCam.copy(cam.position);
    const falling = Math.max(this.rain, this.snow) * (1 - this.under), U = this.dropMat.uniforms;
    this.drops.visible = falling > 0.01;
    if (this.drops.visible) {
      const sn = this.snow > this.rain, light = 0.3 + 0.7 * sm(-6, 12, this.sky.sunEl);
      U.uTime.value = this.t; (U.uCam.value as THREE.Vector3).copy(cam.position);
      U.uSnow.value = sn ? 1 : 0;
      if (sn) { (U.uVel.value as THREE.Vector3).set(0.5, -1.3, 0.25); U.uLen.value = 0.001; U.uWidth.value = 0.05; U.uAmt.value = falling * 0.85; U.uAlpha.value = 0.9; (U.uBox.value as THREE.Vector3).set(36, 22, 36); (U.uCol.value as THREE.Color).setRGB(0.95, 0.96, 1).multiplyScalar(0.45 + 0.55 * light); }
      else {
        const v = U.uVel.value as THREE.Vector3; v.set(1.4 + (this.kind === 'storm' ? 2.5 : 0), -11.5, 0.6);
        (U.uStreak.value as THREE.Vector3).copy(v).addScaledVector(this.camVel, -0.6);
        U.uLen.value = 0.75 + this.rain * 0.4; U.uWidth.value = 0.024; U.uAmt.value = 0.15 + falling * 0.85; U.uAlpha.value = 0.4 + 0.2 * this.rain; (U.uBox.value as THREE.Vector3).set(44, 26, 44);
        (U.uCol.value as THREE.Color).setRGB(0.76, 0.81, 0.88).multiplyScalar(0.35 + 0.65 * light);
      }
      if (sn) (U.uStreak.value as THREE.Vector3).set(0, -1, 0);
    }
    const SU = this.splashMat.uniforms, spl = this.rain * (1 - this.under);
    this.splash.visible = spl > 0.02 && this.snow < this.rain;
    if (this.splash.visible) { SU.uTime.value = this.t; SU.uAmt.value = 0.2 + spl * 0.8; (SU.uCam.value as THREE.Vector3).set(f.x, 0, f.z); SU.uGround.value = fy; (SU.uCol.value as THREE.Color).copy(U.uCol.value as THREE.Color); }
    // river mist
    const mo2 = this.mist;
    this.mistLayers.forEach((m, i) => {
      m.visible = mo2 > 0.01; if (!m.visible) return;
      const mat = m.material as THREE.MeshBasicMaterial; mat.opacity = mo2 * (0.34 - i * 0.06);
      mat.map!.offset.x += dt * 0.004 * (1 + i * 0.4); mat.map!.offset.y += dt * 0.0016 * (i % 2 ? 1 : -1);
      mat.color.copy(this.sky.fog.color).lerp(new THREE.Color(1, 1, 1), 0.35);
    });
  }
  /** a jagged bolt far off in the sky, in front of the camera */
  strike() {
    const cam = this.c3.cam, dir = new THREE.Vector3(); cam.getWorldDirection(dir); dir.y = 0; dir.normalize();
    const side = new THREE.Vector3(-dir.z, 0, dir.x), d = 500 + Math.random() * 300;
    const base = cam.position.clone().addScaledVector(dir, d).addScaledVector(side, (Math.random() - 0.5) * d * 1.2);
    const pts: THREE.Vector3[] = []; let p = new THREE.Vector3(base.x, 260, base.z);
    for (let k = 0; k < 14; k++) { pts.push(p.clone()); p = p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 30, -18 - Math.random() * 6, (Math.random() - 0.5) * 30)); if (p.y < 0) break; }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    if (!this.boltLine) {
      this.boltLine = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#f2f4ff', transparent: true, opacity: 0, fog: false, toneMapped: false, depthWrite: false }));
      this.boltLine.frustumCulled = false; this.boltLine.userData.noAtm = true; this.c3.scene.add(this.boltLine);
    } else { this.boltLine.geometry.dispose(); this.boltLine.geometry = g; }
  }
}
