// The player's car as a machine you own, inside the 3D city: links the physics (vehicle.ts) to the ownership sim
// (src/sim/carcare.ts), and shows what happens to the car:
// - dents pushed into the body where it hit (kept in the save and put back when the car loads), headlamps and
//   tail lamps that die when their end is smashed, steam from the bonnet when the engine is hurt or overheating,
//   white tyre smoke in burnouts and handbrake slides (one Points draw call for all of it);
// - window tint from the auto shop;
// - breakdowns (out of fuel, flat tyre, overheating, a dead engine, a flat battery) with roadside help;
// - the camera rig (carcam.ts), the engine sound (enginesound.ts) and the dashboard (carhud.ts);
// - keys: C camera, T automatic/manual, Q/E shift down/up in manual.
import * as THREE from 'three';
import { GPU } from '../gpu/core';
import { smokeMaterial, pointQuads } from '../gpu/effects';
import * as A from '../../api';
import { UI } from '../hooks';
import type { City3D } from '../city3d';
import { CarCam } from './carcam';
import { EngineSound } from './enginesound';
import { drawCarHud, type HudData } from './carhud';
import { ratings, type CarMods, type CarSpec } from './vehicle';

const TINT = [null, { color: '#060a0f', opacity: 0.86 }, { color: '#040608', opacity: 0.92 }, { color: '#010102', opacity: 0.98 }];

// ---------- smoke: one Points mesh with per-particle size, alpha and shade ----------
class Smoke {
  pts: THREE.Points | THREE.Mesh; n = 160; k = 0; p: { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number; size: number; shade: number; a: number }[] = [];
  pos: Float32Array; aSize: Float32Array; aAlpha: Float32Array; aShade: Float32Array;
  constructor(scene: THREE.Scene) {
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(this.n * 3); this.aSize = new Float32Array(this.n); this.aAlpha = new Float32Array(this.n); this.aShade = new Float32Array(this.n);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.aSize, 1)); g.setAttribute('alpha', new THREE.BufferAttribute(this.aAlpha, 1)); g.setAttribute('shade', new THREE.BufferAttribute(this.aShade, 1));
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!;
    const gr = x.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: new THREE.CanvasTexture(c) }, scale: { value: 600 }, light: { value: 1 } },
      vertexShader: 'attribute float size; attribute float alpha; attribute float shade; varying float vA; varying float vS; uniform float scale;\n void main(){ vA = alpha; vS = shade; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D map; uniform float light; varying float vA; varying float vS;\n void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vec3(vS) * light, t.a * vA); }',
      transparent: true, depthWrite: false,
    });
    this.pts = GPU.on ? new THREE.Mesh(pointQuads(g), smokeMaterial(mat)) : new THREE.Points(g, mat); this.pts.frustumCulled = false; this.pts.renderOrder = 3; scene.add(this.pts);
  }
  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, shade: number, a: number) {
    const q = { x, y, z, vx, vy, vz, age: 0, life, size, shade, a };
    if (this.p.length < this.n) this.p.push(q); else { this.p[this.k] = q; this.k = (this.k + 1) % this.n; }
  }
  update(dt: number, light: number, cam: THREE.PerspectiveCamera, h: number) {
    (this.pts.material as THREE.ShaderMaterial).uniforms.light.value = light;
    (this.pts.material as THREE.ShaderMaterial).uniforms.scale.value = h / (2 * Math.tan(cam.fov * Math.PI / 360));
    let i = 0;
    for (const q of this.p) {
      q.age += dt; const f = q.age / q.life;
      if (f < 1) { q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vx *= 1 - dt * 0.8; q.vz *= 1 - dt * 0.8; q.vy += dt * 0.3; }
      this.pos[i * 3] = q.x; this.pos[i * 3 + 1] = q.y; this.pos[i * 3 + 2] = q.z;
      this.aSize[i] = q.size * (0.5 + f * 1.8); this.aAlpha[i] = f < 1 ? q.a * Math.min(1, q.age * 6) * (1 - f) : 0; this.aShade[i] = q.shade; i++;
    }
    const g = this.pts.geometry as THREE.InstancedBufferGeometry; if (GPU.on) g.instanceCount = i; else g.setDrawRange(0, i);
    this.pts.visible = i > 0;
    for (const k of [GPU.on ? 'pAt' : 'position', 'size', 'alpha', 'shade']) (g.attributes[k] as THREE.BufferAttribute).needsUpdate = true;
  }
}

export class CarSys {
  c3: City3D; cam: CarCam; snd = new EngineSound(); smoke: Smoke;
  lastCar: THREE.Object3D | null = null; dentKey = ''; tintKey = -1; trip = 0; stalled = ''; alerted = ''; toastT = 0; toastMsg = '';
  shiftQ = false; lastQ = false; crankT = 0; spec: CarSpec | null = null;
  constructor(c3: City3D) { this.c3 = c3; this.cam = new CarCam(c3); this.smoke = new Smoke(c3.scene); }
  /** True when the car you drive is your own (away from home you ride in a taxi). */
  owned() { const S = A.G.S as any; return !!S && (S.city || 'dc') === A.homeCityOf() && this.c3.playerModel !== 'taxi'; }
  cond() { return A.carCond(this.c3.playerModel); }
  mods(): CarMods { return this.owned() ? A.carMods(this.cond()) : {}; }
  /** Getting into the car: days parked drain the battery; a flat battery won't crank. */
  enter() {
    const s = this.c3.st; this.cam.reset(); this.trip = 0;
    if (!this.owned()) { s.engineOn = true; s.manual = false; return; }
    const c = this.cond(); A.carIdle(c); s.manual = c.trans === 'manual'; s.gear = 1;
    if (c.batt < 0.08) { s.engineOn = false; this.stalled = 'battery'; this.snd.click(); setTimeout(() => this.breakdown('battery'), 300); return; }
    if (c.fuel <= 0.01) { s.engineOn = false; this.stalled = 'fuel'; return; }
    if (c.engine < 0.12) { s.engineOn = false; this.stalled = 'engine'; return; }
    this.start();
  }
  start() { const s = this.c3.st; this.snd.crank(0.6); s.engineOn = false; this.crankT = 0.6; this.stalled = ''; this.alerted = ''; }
  toast(m: string) { this.toastMsg = m; this.toastT = 2.2; }
  /** Keys while driving. Returns true when handled. */
  key(k: string) {
    const s = this.c3.st;
    if (k === 'c' || k === 'C') { this.toast(this.cam.cycle()); return true; }
    if ((k === 't' || k === 'T') && this.owned()) {
      const c = this.cond(); c.trans = c.trans === 'manual' ? 'auto' : 'manual'; s.manual = c.trans === 'manual';
      this.toast(s.manual ? 'Manual: Q shifts down, E shifts up' : 'Automatic'); return true;
    }
    return false;
  }
  /** E in manual mode (when no place is in reach): shift up. */
  upshift() { const s = this.c3.st; if (!s.manual || s.gear < 0) return false; s.shiftReq = 1; return true; }
  /** Per-frame input not covered by keydown (Q held edge). */
  input(keys: any) {
    const q = !!(keys && (keys.q || keys.Q)), s = this.c3.st;
    if (q && !this.lastQ && s.manual && s.gear > 0) s.shiftReq = -1;
    this.lastQ = q;
    // engine off and you press the gas: try to start it
    if (!s.engineOn && this.crankT <= 0 && keys && (keys.up || keys.w || keys.ArrowUp) && this.owned()) {
      const c = this.cond();
      if (this.stalled === 'overheat' && c.temp < 225) this.start();
      else if (!this.stalled || (this.stalled === 'fuel' && c.fuel > 0.05) || (this.stalled === 'battery' && c.batt > 0.08)) this.start();
    }
  }
  /** After each physics step: collisions, wear, breakdowns, effects, sound. */
  after(dt: number, sp: CarSpec) {
    const c3 = this.c3, s = c3.st; this.spec = sp;
    if (this.crankT > 0) { this.crankT -= dt; if (this.crankT <= 0) { s.engineOn = true; s.rpm = sp.idle * 1.6; } }
    const own = this.owned(), c = own ? this.cond() : null;
    if (s.hits.length) {
      const sev = c ? A.carHits(c, s.hits) : Math.max(...s.hits.map(h => Math.min(1, (h.dv - 2.2) / 16)));
      if (sev > 0.02) this.snd.impact(sev);
      if (sev > 0.6 && c && c.engine < 0.15 && s.engineOn) { s.engineOn = false; this.stalled = 'engine'; this.breakdown('engine'); }
      s.hits.length = 0;
    }
    if (c) {
      const out = A.carTick(c, { dt, speed: s.speed, pwr: s.pwr, thr: s.thr, brk: s.brk, squeal: s.squeal, slip: s.slip, hb: s.hb, rpm: s.rpm, redline: sp.redline, limiter: s.limiter, hour: A.G.S.hour, lights: c3.night() > 0.3, engineOn: s.engineOn });
      if (out.stall && out.stall !== 'flat' && s.engineOn) { s.engineOn = false; this.stalled = out.stall; this.breakdown(out.stall); }
      else if (out.stall === 'flat') this.breakdown('flat');
    }
    this.trip += s.speed * dt / 1609.34;
    this.looks(c);
    this.effects(dt, c);
    // engine sound
    const inCar = !(c3.foot && c3.foot.active) && c3.ready;
    this.snd.update(dt, { rpm: s.rpm, thr: s.engineOn ? s.thr : 0, redline: sp.redline, idle: sp.idle, cyl: sp.cyl, turbo: /turbo/.test(sp.engine), sport: c3.playerModel === 'coupe', on: s.engineOn, speed: s.speed, squeal: s.squeal, limiter: s.limiter, shifts: s.shifts, abs: s.absT > 0 && s.brk > 0.3, inCar, brk: s.brk });
    if (this.toastT > 0) this.toastT -= dt;
  }
  /** Leave the car: silence it. */
  silence() { this.snd.update(0.016, { rpm: 0, thr: 0, redline: 6000, idle: 800, cyl: 4, turbo: false, sport: false, on: false, speed: 0, squeal: 0, limiter: false, shifts: 0, abs: false, inCar: false, brk: 0 }); }

  // ---------- breakdowns ----------
  breakdown(kind: string) {
    if (this.alerted === kind) return; this.alerted = kind;
    const c = this.cond(), P = A.shopPrices(c), run = (f: () => string, ok: string) => () => { const e = f(); if (e) A.toast(e, 'bad'); else { A.toast(ok); this.alerted = ''; } UI.afterAction(); };
    const tow = { label: `Tow it to Potomac Auto Care (${A.money(P.tow)})`, fn: run(() => { const e = A.roadside(c, 'tow'); if (!e) this.towToShop(); return e; }, 'Towed to the shop.') };
    const T: Record<string, [string, string, any[]]> = {
      fuel: ['Out of gas', 'The engine coughs and dies: the tank is empty. Roadside assistance can bring a couple of gallons, or walk to a gas station and come back (press F).',
        [{ label: `Roadside fuel delivery, 2 gallons (${A.money(P.roadside)})`, fn: run(() => { const e = A.roadside(c, 'fuel'); if (!e) this.start(); return e; }, 'Two gallons in the tank.') }, tow]],
      flat: ['Flat tyre', 'Bang, then a flapping noise: a tyre blew out. The car pulls hard and has no grip on that corner.',
        [{ label: 'Put on the spare yourself', fn: run(() => A.roadside(c, 'spare'), 'Spare tyre on. Get new tyres soon.') }, tow]],
      overheat: ['Engine overheating', 'Steam pours from under the bonnet and the temperature needle is pinned. The engine shut itself off to save itself. Let it cool (try the gas again in a minute) and get the cooling system looked at.', [tow]],
      engine: ['Engine failure', 'A loud knock, then nothing. The engine is done until a mechanic rebuilds it.', [tow]],
      battery: ['Dead battery', 'Click, click, nothing. The battery is flat. Old batteries die after a few days parked.',
        [{ label: 'Roadside jump start ($65)', fn: run(() => { const e = A.roadside(c, 'jump'); if (!e) this.start(); return e; }, 'Jumped. Drive a while to charge it.') }, tow]],
    };
    const t = T[kind]; if (!t) return;
    A.toast(t[0], 'bad');
    setTimeout(() => UI.showDialog({ name: t[0], role: 'Roadside', text: t[1], choices: t[2] }), 400);
  }
  towToShop() {
    const c3 = this.c3, p = c3.places.find(q => q.id === 'autoshop'); if (!p) return;
    const s = c3.st; s.x = p.x; s.z = p.z; s.vx = s.vz = 0; s.r = 0; s.y = c3.net ? (c3.net.surfaceAt(p.x, p.z, 0.6)?.y ?? 0) : 0;
    this.cam.reset(); this.stalled = ''; s.engineOn = this.cond().engine >= 0.12 && this.cond().fuel > 0;
  }

  // ---------- the car's looks: dents, dead lamps, tint ----------
  looks(c: A.CarCond | null) {
    const car = this.c3.car; if (!car || !car.userData.full) return;
    if (car !== this.lastCar) { this.lastCar = car; this.dentKey = ''; this.tintKey = -1; }
    const dk = c ? c.dents.map(d => d.lx.toFixed(2) + d.lz.toFixed(2) + d.d.toFixed(3)).join('|') : '';
    if (dk !== this.dentKey) { this.dentKey = dk; this.dent(car, c ? c.dents : []); }
    const tint = c ? c.up.tint : 0;
    if (tint !== this.tintKey) {
      this.tintKey = tint;
      car.traverse((o: any) => {
        if (!o.isMesh) return; const m = o.material as THREE.MeshStandardMaterial;
        if (o.userData.glass0) o.material = o.userData.glass0;
        if ((o.material as THREE.Material).name !== 'glass' || !TINT[tint]) return;
        o.userData.glass0 ||= o.material; const t = (o.material as THREE.MeshStandardMaterial).clone(); t.color.set(TINT[tint]!.color); t.opacity = TINT[tint]!.opacity; o.material = t;
        void m;
      });
    }
    // smashed ends: lamps go dark
    const u = car.userData, front = c ? c.dmg.front : 0, rear = c ? c.dmg.rear : 0, night = this.c3.night();
    if (u.head) (u.head as THREE.MeshStandardMaterial).emissiveIntensity = (0.6 + night * 3.2) * (front > 0.7 ? 0.05 : front > 0.45 ? 0.5 : 1);
    if (u.tail && rear > 0.7) (u.tail as THREE.MeshStandardMaterial).emissiveIntensity = 0.05;
  }
  /** After the sky set the lamps for the hour: a smashed front end has no headlight beam. */
  lamps() { const c = this.owned() ? this.cond() : null, f = c ? c.dmg.front : 0; if (this.c3.head && f > 0.45) this.c3.head.intensity *= f > 0.7 ? 0 : 0.5; if (this.c3.beam && f > 0.7) (this.c3.beam.material as THREE.MeshBasicMaterial).opacity = 0; }
  /** Push the body in around each dent (car frame: x forward, z to the right). Geometry is copied per car once. */
  dent(car: THREE.Object3D, dents: A.Dent[]) {
    const body = car.userData.body as THREE.Object3D | null, saved = body ? body.rotation.clone() : null;
    if (body) body.rotation.set(0, 0, 0);
    car.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(car.matrixWorld).invert(), rel = new THREE.Matrix4(), relInv = new THREE.Matrix4(), v = new THREE.Vector3();
    const isWheel = (o: THREE.Object3D | null) => { for (; o && o !== car; o = o.parent) if (/^wheel_/.test(o.name)) return true; return false; };
    const len = car.userData.car?.len || 4.8, wid = car.userData.car?.wid || 1.9;
    car.traverse((o: any) => {
      if (!o.isMesh || isWheel(o)) return;
      const geo = o.geometry as THREE.BufferGeometry;
      if (!o.userData.pos0) { if (!dents.length) return; o.geometry = geo.clone(); o.userData.pos0 = (geo.attributes.position.array as Float32Array).slice(); }
      const pos = o.geometry.attributes.position as THREE.BufferAttribute, p0 = o.userData.pos0 as Float32Array;
      rel.multiplyMatrices(inv, o.matrixWorld); relInv.copy(rel).invert();
      for (let i = 0; i < pos.count; i++) {
        v.set(p0[i * 3], p0[i * 3 + 1], p0[i * 3 + 2]).applyMatrix4(rel);
        let dx = 0, dz = 0, dy = 0;
        for (const d of dents) {
          // the dent centre sits on the body surface at bumper/door height
          const hx = d.zone === 'front' ? len / 2 : d.zone === 'rear' ? -len / 2 : d.lx, hz = d.zone === 'left' ? -wid / 2 : d.zone === 'right' ? wid / 2 : d.lz;
          const dist = Math.hypot(v.x - hx, (v.y - 0.75) * 1.4, v.z - hz); if (dist > d.r) continue;
          const w = (1 - dist / d.r) ** 2, crumple = 0.75 + 0.25 * Math.sin(v.x * 23 + v.z * 17 + v.y * 31);
          const k = d.d * w * crumple;
          if (d.zone === 'front') dx -= k; else if (d.zone === 'rear') dx += k; else if (d.zone === 'left') dz += k; else dz -= k;
          dy -= k * 0.25;
        }
        if (dx || dz || dy) { v.x += dx; v.y += dy; v.z += dz; }
        v.applyMatrix4(relInv); pos.setXYZ(i, v.x, v.y, v.z);
      }
      pos.needsUpdate = true; o.geometry.computeVertexNormals();
    });
    if (body && saved) body.rotation.copy(saved);
  }
  effects(dt: number, c: A.CarCond | null) {
    const c3 = this.c3, s = c3.st, ch = Math.cos(s.h), sh = Math.sin(s.h), len = c3.car?.userData.car?.len || 4.8;
    const onFoot = !!(c3.foot && c3.foot.active);
    // bonnet steam / smoke: hurt engine, smashed radiator, overheating
    if (c && (c.engine < 0.45 || c.dmg.front > 0.6 || c.temp > 235)) {
      const rate = (c.temp > 235 ? 26 : 0) + (1 - c.engine) * 10 + Math.max(0, c.dmg.front - 0.6) * 20;
      if (Math.random() < rate * dt) {
        const fx = s.x + ch * len * 0.36, fz = s.z + sh * len * 0.36, dark = c.engine < 0.3 ? 0.35 : 0.85;
        this.smoke.emit(fx + (Math.random() - 0.5) * 0.6, s.y + 1.05, fz + (Math.random() - 0.5) * 0.6, s.vx * 0.6 + (Math.random() - 0.5) * 0.4, 0.9 + Math.random() * 0.5, s.vz * 0.6 + (Math.random() - 0.5) * 0.4, 2.2, 0.9, dark, 0.45);
      }
    }
    // tyre smoke: burnouts, slides, locked wheels
    if (!onFoot && s.squeal > 0.55 && s.speed > 2) {
      const rate = (s.squeal - 0.5) * 60;
      for (let k = 0; k < 2; k++) if (Math.random() < rate * dt) {
        const side = k ? 0.8 : -0.8, back = -len * 0.32;
        this.smoke.emit(s.x + ch * back - sh * side, s.y + 0.35, s.z + sh * back + ch * side, s.vx * 0.15 + (Math.random() - 0.5), 0.35 + Math.random() * 0.3, s.vz * 0.15 + (Math.random() - 0.5), 1.6, 1.3, 0.92, 0.32);
      }
    }
    // exhaust in the cold and at idle at night: a faint wisp
    if (!onFoot && s.engineOn && s.speed < 3 && Math.random() < dt * 3 && (A.G.S.hour < 8 || A.G.S.hour > 19)) {
      const back = -len * 0.5;
      this.smoke.emit(s.x + ch * back + sh * 0.5, s.y + 0.3, s.z + sh * back - ch * 0.5, -ch * 0.4, 0.15, -sh * 0.4, 1.4, 0.35, 0.9, 0.18);
    }
    this.smoke.update(dt, 1 - c3.night() * 0.75, c3.cam, c3.renderer.domElement.height);
  }

  // ---------- dashboard ----------
  hudData(): HudData {
    const s = this.c3.st, sp = this.spec, own = this.owned(), c = own ? this.cond() : null;
    const tank = c ? (A.TANK[c.model] || 15) : 1;
    return {
      limit: (this as any).limit || 0, speed: s.vx * Math.cos(s.h) + s.vz * Math.sin(s.h), rpm: s.rpm, redline: sp?.redline || 6500, gear: s.gear, manual: s.manual, on: s.engineOn || this.crankT > 0,
      fuel: c ? c.fuel / tank : 1, temp: c ? c.temp : 195, odo: c ? c.odo : 0, trip: this.trip, warn: c ? A.carWarnings(c) : [], dmg: c ? c.dmg : { front: 0, rear: 0, left: 0, right: 0 },
      tcs: s.tcsT > 0, abs: s.absT > 0, limiter: s.limiter, hb: s.hb > 0.5, denied: s.denied > 0, engine: sp ? `${sp.engine} · ${sp.drive === 'f' ? 'FWD' : sp.drive === 'r' ? 'RWD' : 'AWD'} · ${ratings(sp, (this.mods().tq || 1)).hp} hp` : '',
      tyresFlat: !!c && c.broken === 'flat', taxi: !own,
    };
  }
  drawHud(g: CanvasRenderingContext2D, cw: number, ch: number) {
    drawCarHud(g, cw, ch, this.hudData(), performance.now() / 1000);
    if (this.toastT > 0) {
      g.save(); g.globalAlpha = Math.min(1, this.toastT * 2); g.font = '700 14px "Public Sans", sans-serif'; g.textAlign = 'center';
      const w = g.measureText(this.toastMsg).width + 28; g.fillStyle = 'rgba(10,14,20,0.8)'; g.beginPath(); g.roundRect(cw / 2 - w / 2, ch * 0.2, w, 30, 8); g.fill();
      g.fillStyle = '#fff'; g.fillText(this.toastMsg, cw / 2, ch * 0.2 + 20); g.restore();
    }
    if (!this.c3.st.engineOn && this.crankT <= 0 && this.owned()) {
      g.save(); g.font = '600 13px "Public Sans", sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(10,14,20,0.75)';
      const m = this.stalled === 'fuel' ? 'Out of gas: get fuel delivered or walk to a gas station (F)' : this.stalled === 'overheat' ? 'Engine cooling down: press W to try again' : this.stalled === 'engine' ? 'Engine dead: needs a tow' : this.stalled === 'battery' ? 'Battery flat: needs a jump' : 'Press W to start the engine';
      const w = g.measureText(m).width + 24; g.beginPath(); g.roundRect(cw / 2 - w / 2, ch - 120, w, 28, 8); g.fill(); g.fillStyle = '#ffd27a'; g.fillText(m, cw / 2, ch - 101); g.restore();
    }
  }
}
