// People in the 3D city: Rocketbox avatars (MIT, Microsoft) assembled from parts and driven by a shared motion set.
//
// - Parts (art/rbparts.py): head_<id> is a person's face and hair, body_<id> a clothed body. A person is any head on
//   any body of their gender (their own, or an outfit donor's, see src/config/rboutfits.ts): the head is rebound onto
//   the body's skeleton and the body's bare skin is recoloured to the head's skin tone through a texture-space mask.
// - Motion (art/rbclips.py): one clip pack per gender, retargeted onto each body. Clips come in place with their
//   measured ground speed, so Motion can match foot speed to movement speed (no sliding feet).
// - Motion blends by speed between idle, walk, jog and run with the gait phase shared, so the feet stay in step
//   through the blend; adds turn-in-place steps, idle variations (look around, check the time, text, shift weight),
//   one-shot moves (sit down, stand up) and seated loops, all with short crossfades.
// - Cheap: skeletons are per person but clips are shared per body; far people update their animation less often.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

export interface ClipMeta { speed: number; yaw: number; dur: number; loop: boolean }
type Packed = { gltf: any; meta: any };
const files = new Map<string, Promise<Packed>>();
function packed(url: string): Promise<Packed> {
  let p = files.get(url);
  if (!p) {
    p = (async () => {
      const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
      const j = await r.json(), bin = atob(j.glb), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const gltf = await new GLTFLoader().parseAsync(u8.buffer, ''); delete j.glb;
      return { gltf, meta: j };
    })();
    p.catch(() => files.delete(url));
    files.set(url, p);
  }
  return p;
}
export const peopleBase = (base: string) => (base || 'assets/car3d/').replace('car3d', 'people3d');

// ---------- clip packs ----------
const packs = new Map<string, Promise<{ clips: Map<string, THREE.AnimationClip>; meta: Record<string, ClipMeta> }>>();
/** The shared clips for a gender ('m' | 'f'). */
export function clipPack(base: string, g: string) {
  let p = packs.get(g);
  if (!p) {
    p = packed(peopleBase(base) + 'rb_clips_' + g + '.json').then(x => ({ clips: new Map((x.gltf.animations as THREE.AnimationClip[]).map(c => [c.name, c])), meta: x.meta.meta || {} }));
    packs.set(g, p);
  }
  return p;
}
/**
 * Retarget a pack clip onto a skeleton: every Rocketbox rig shares the Bip01 bone names, so keep the rotations and
 * shift the hips' track so it starts at this body's own hip height (leg lengths differ a little).
 */
export function retarget(clip: THREE.AnimationClip, root: THREE.Object3D) {
  const tracks: THREE.KeyframeTrack[] = [];
  for (const t of clip.tracks) {
    const [node, prop] = t.name.split('.');
    if (prop === 'quaternion') { tracks.push(t); continue; }
    if (prop !== 'position' || !/Pelvis$/.test(node)) continue;
    const bone = root.getObjectByName(node); if (!bone) continue;
    const v = t.values.slice(), dx = bone.position.x - v[0], dy = bone.position.y - v[1], dz = bone.position.z - v[2];
    for (let i = 0; i < v.length; i += 3) { v[i] += dx; v[i + 1] += dy; v[i + 2] += dz; }
    tracks.push(new THREE.VectorKeyframeTrack(t.name, Array.from(t.times), Array.from(v)));
  }
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}
/** The Rocketbox exporter leaves materials fully metallic (black silhouettes): make them skin and cloth. */
export function fixSkin(m: any) { for (const mt of [].concat(m.material)) { const x: any = mt; if (x && x.metalness !== undefined) { x.metalness = 0; x.roughness = Math.max(0.6, x.roughness || 0.8); if (x.specularIntensity !== undefined) x.specularIntensity = 0.3; x.needsUpdate = true; } } }

// ---------- skin recolouring ----------
const tinted = new Map<string, THREE.Texture>();
function maskImage(b64: string): Promise<HTMLImageElement> { return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = 'data:image/png;base64,' + b64; }); }
async function tintSkin(key: string, tex: THREE.Texture, mask: string, from: number[], to: number[]) {
  const hit = tinted.get(key); if (hit) return hit;
  const src: any = tex.image; if (!src || !src.width) return tex;
  const W = src.width, H = src.height, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(src, 0, 0);
  const mc = document.createElement('canvas'); mc.width = W; mc.height = H; const mx = mc.getContext('2d', { willReadFrequently: true })!;
  mx.drawImage(await maskImage(mask), 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H), m = mx.getImageData(0, 0, W, H).data, p = d.data;
  const k = [0, 1, 2].map(i => Math.max(0.25, Math.min(3, (to[i] + 4) / (from[i] + 4))));
  for (let i = 0; i < p.length; i += 4) {
    const a = m[i] / 255; if (a < 0.02) continue;
    for (let ch = 0; ch < 3; ch++) p[i + ch] = Math.min(255, p[i + ch] * (1 + (k[ch] - 1) * a));
  }
  x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.flipY = tex.flipY; t.colorSpace = tex.colorSpace; t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; t.anisotropy = 4;
  tinted.set(key, t); return t;
}

// ---------- assembling a person ----------
export interface Person3D { o: THREE.Group; g: string; head: string; body: string; skin: number[] }
/**
 * Build a person: head (a Rocketbox avatar id) on body (an avatar id or outfit donor id). The returned group stands
 * on its origin, faces +Z and is 1:1 metres; scale it for height.
 */
export async function makePerson(base: string, head: string, body: string, opts: { shadow?: boolean } = {}): Promise<Person3D> {
  const B = peopleBase(base);
  const [bp, hp] = await Promise.all([packed(B + 'body_' + body + '.json'), packed(B + 'head_' + head + '.json')]);
  const root = new THREE.Group(); root.name = 'person:' + head + '/' + body;
  const bo = SkeletonUtils.clone(bp.gltf.scene) as THREE.Object3D, ho = SkeletonUtils.clone(hp.gltf.scene) as THREE.Object3D;
  root.add(bo);
  const bones = new Map<string, THREE.Bone>(); bo.traverse((n: any) => { if (n.isBone) bones.set(n.name, n); });
  let host: THREE.Object3D | null = null; bo.traverse((n: any) => { if (n.isSkinnedMesh && !host) host = n.parent; });
  const heads: THREE.SkinnedMesh[] = []; ho.traverse((n: any) => { if (n.isSkinnedMesh) heads.push(n); });
  for (const m of heads) {
    const sk = m.skeleton, nb = sk.bones.map(b => bones.get(b.name) || b);
    const bm = m.bindMatrix.clone(); m.removeFromParent(); (host || bo).add(m);
    m.bind(new THREE.Skeleton(nb, sk.boneInverses.map(x => x.clone())), bm);
  }
  root.updateMatrixWorld(true);
  const shadow = opts.shadow !== false;
  root.traverse((m: any) => { if (m.isMesh) { fixSkin(m); m.castShadow = shadow; m.frustumCulled = false; } });
  // the body's bare skin takes the head's skin tone
  const from: number[] = bp.meta.skin, to: number[] = hp.meta.skin;
  if (bp.meta.mask && from && to && Math.abs(from[0] - to[0]) + Math.abs(from[1] - to[1]) + Math.abs(from[2] - to[2]) > 12) {
    const jobs: Promise<void>[] = [];
    bo.traverse((m: any) => {
      if (!m.isSkinnedMesh) return;
      for (const mt of [].concat(m.material) as any[]) {
        if (!mt || !mt.map || !/_body$/.test(mt.name)) continue;
        jobs.push(tintSkin(body + '>' + to.join(','), mt.map, bp.meta.mask, from, to).then(t => { const c = mt.clone(); c.map = t; c.needsUpdate = true; m.material = c; }).catch(() => {}));
      }
    });
    await Promise.all(jobs);
  }
  return { o: root, g: hp.meta.g || bp.meta.g || 'm', head, body, skin: to || [200, 160, 130] };
}

// ---------- motion ----------
type Act = THREE.AnimationAction;
const LOCO = ['Walk', 'WalkFast', 'Jog', 'Run'];
const VARIANTS = ['Look', 'Wait', 'Text', 'Idle2', 'Look'];
const retargeted = new WeakMap<THREE.AnimationClip, Map<string, THREE.AnimationClip>>();
/**
 * Animation for one person. Each frame: update(dt, speed, turnRate). Standing clips ('Idle', 'Talk', 'Phone',
 * 'Listen', 'Text', 'Drink'...) are chosen with stance(); sit()/drive() switch to seated loops; play() runs a
 * one-shot move (SitDown, StandUp) and calls back when it ends.
 */
export class Motion {
  mix: THREE.AnimationMixer; acts = new Map<string, Act>(); meta: Record<string, ClipMeta>;
  w = new Map<string, number>();       // current blend weights
  scale: number; phase = 0; stand = 'Idle'; seat: string | null = null; baseStand = 'Idle';
  varT: number; varOn = ''; varLeft = 0; variants = true;
  once: { a: Act; name: string; t: number; dur: number; fade: number; done?: () => void; hold: boolean } | null = null;
  turnPh = 0; acc = 0; frame = 0;
  constructor(o: THREE.Object3D, pack: { clips: Map<string, THREE.AnimationClip>; meta: Record<string, ClipMeta> }, scale = 1, seed = Math.random()) {
    this.mix = new THREE.AnimationMixer(o); this.meta = pack.meta; this.scale = scale;
    const key = o.name || o.uuid;
    for (const [n, c] of pack.clips) {
      let per = retargeted.get(c); if (!per) { per = new Map(); retargeted.set(c, per); }
      const bodyKey = bodyOf(o);
      let rc = per.get(bodyKey); if (!rc) { rc = retarget(c, o); per.set(bodyKey, rc); }
      const a = this.mix.clipAction(rc); a.enabled = false; a.weight = 0;
      if (this.meta[n] && !this.meta[n].loop) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
      this.acts.set(n, a); this.w.set(n, 0);
    }
    void key;
    this.w.set('Idle', 1); this.on('Idle', 1);
    const idle = this.acts.get('Idle'); if (idle) idle.time = seed * (idle.getClip().duration || 1);
    this.varT = 4 + seed * 10;
  }
  has(n: string) { return this.acts.has(n); }
  private on(n: string, w: number) { const a = this.acts.get(n); if (!a) return; if (!a.enabled || !a.isRunning()) { a.enabled = true; a.play(); } a.weight = w; }
  speedOf(n: string) { return (this.meta[n]?.speed || 1) * this.scale; }
  /** The standing activity: 'Idle' (with its own variations), 'Talk', 'Phone', 'Listen', 'Text', 'Drink', 'Wait'... */
  stance(n: string) { if (!this.acts.has(n)) n = 'Idle'; if (this.baseStand === n) return; this.baseStand = n; this.setStand(n); this.varOn = ''; }
  private setStand(n: string) { if (this.stand === n) return; this.stand = n; const a = this.acts.get(n); if (a && (this.w.get(n) || 0) < 0.05) a.time = 0; }
  /** Seated loop ('Sit', 'SitTable' for driving or working), or null to stand. */
  sit(n: string | null) { this.seat = n && this.acts.has(n) ? n : null; }
  /** A one-shot clip; done() runs as it ends. hold keeps its last pose until something else is asked for. */
  play(n: string, done?: () => void, o: { fade?: number; speed?: number; from?: number; to?: number; hold?: boolean } = {}) {
    const a = this.acts.get(n); if (!a) { done && done(); return; }
    if (this.once && this.once.a !== a) this.once.a.weight = this.w.get(this.once.name) || 0;
    const clipDur = a.getClip().duration, from = (o.from ?? 0) * clipDur, to = (o.to ?? 1) * clipDur;
    a.reset(); a.enabled = true; a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.time = from; a.timeScale = o.speed || 1; a.play();
    this.once = { a, name: n, t: 0, dur: (to - from) / (o.speed || 1), fade: o.fade ?? 0.25, done, hold: !!o.hold };
  }
  cancel() { this.once = null; }
  /**
   * v: ground speed (m/s), turn: turning rate (rad/s, + is left), lod: 0 near (every frame), 1 mid (every other), 2 far
   * (every fourth). Returns true if the pose was updated this frame.
   */
  update(dt: number, v: number, turn = 0, lod = 0) {
    const T = new Map<string, number>();
    const add = (n: string, x: number) => { if (x > 0 && this.acts.has(n)) T.set(n, (T.get(n) || 0) + x); };
    let blendRate = 7;
    // ---- one-shot moves win ----
    if (this.once) {
      const o = this.once; o.t += dt;
      add(o.name, 1); blendRate = 1 / Math.max(0.05, o.fade) * 2.2;
      if (o.t >= o.dur) { const d = o.done; if (!o.hold) this.once = null; else o.done = undefined; if (d) d(); }
    } else if (this.seat) {
      add(this.seat, 1); blendRate = 4;
    } else {
      // ---- standing: idle variations now and then ----
      if (v < 0.05 && Math.abs(turn) < 0.3) {
        if (this.baseStand === 'Idle' && this.variants) {
          if (this.varOn) { this.varLeft -= dt; if (this.varLeft <= 0) { this.varOn = ''; this.setStand('Idle'); this.varT = 6 + Math.random() * 12; } }
          else { this.varT -= dt; if (this.varT <= 0) { const n = VARIANTS[Math.floor(Math.random() * VARIANTS.length)]; if (this.acts.has(n)) { this.varOn = n; this.varLeft = Math.max(2.5, (this.meta[n]?.dur || 5) - 0.7); this.setStand(n); } else this.varT = 5; } }
        }
      } else if (this.varOn) { this.varOn = ''; this.setStand(this.baseStand); this.varT = 6 + Math.random() * 12; }
      // ---- locomotion: idle -> walk -> brisk walk -> jog -> run by speed ----
      const nodes = LOCO.filter(n => this.acts.has(n)).map(n => [n, this.speedOf(n)] as [string, number]).sort((a, b) => a[1] - b[1]);
      const lw = new Map<string, number>(); let wS = 1;
      if (v > 0.03 && nodes.length) {
        const [n0, s0] = nodes[0];
        if (v < s0) { const f = Math.min(1, v / (s0 * 0.45)); const x = f * f * (3 - 2 * f); lw.set(n0, x); wS = 1 - x; }
        else {
          wS = 0; let i = 0; while (i < nodes.length - 1 && v >= nodes[i + 1][1]) i++;
          if (i >= nodes.length - 1) lw.set(nodes[i][0], 1);
          else { const f = (v - nodes[i][1]) / (nodes[i + 1][1] - nodes[i][1]); lw.set(nodes[i][0], 1 - f); lw.set(nodes[i + 1][0], f); }
        }
      }
      // turning on the spot: small steps
      let wT = 0;
      if (v < 0.4 && Math.abs(turn) > 0.7 && this.acts.has('TurnL')) {
        wT = Math.min(0.85, (Math.abs(turn) - 0.7) * 0.9) * wS;
        const tn = turn > 0 ? 'TurnL' : 'TurnR', m = this.meta[tn], rate = Math.min(2.4, Math.max(0.7, Math.abs(turn) / (Math.abs(m?.yaw || 1.57) / (m?.dur || 2.3))));
        const a = this.acts.get(tn)!; this.turnPh = (this.turnPh + dt * rate / (m?.dur || 2.3)) % 1; a.time = this.turnPh * a.getClip().duration; a.timeScale = 0;
        add(tn, wT);
      }
      add(this.stand, wS - wT); for (const [n, x] of lw) add(n, x);
      // shared gait phase: one blended cycle covers (speed x duration) metres; advance it by the distance walked
      let ws = 0; for (const x of lw.values()) ws += x;
      if (ws > 0.001) {
        let dist = 0; for (const [n, x] of lw) dist += x / ws * this.speedOf(n) * (this.meta[n]?.dur || 1);
        this.phase = (this.phase + dt * Math.max(v, 0.25) / Math.max(0.2, dist)) % 1;
        for (const n of LOCO) { const a = this.acts.get(n); if (a) { a.time = this.phase * a.getClip().duration; a.timeScale = 0; } }
      }
    }
    // ---- blend toward the targets (a convex mix stays a convex mix) ----
    const k = 1 - Math.exp(-dt * blendRate);
    for (const [n, cur] of this.w) {
      const t = T.get(n) || 0; let nw = cur + (t - cur) * k; if (nw < 0.002 && t === 0) nw = 0;
      this.w.set(n, nw);
      const a = this.acts.get(n)!;
      if (nw > 0) { this.on(n, nw); if (!LOCO.includes(n) && n !== 'TurnL' && n !== 'TurnR' && (!this.once || this.once.a !== a)) a.timeScale = 1; }
      else if (a.enabled) { a.enabled = false; a.weight = 0; }
    }
    // ---- animation level of detail: far people move their bones less often ----
    this.acc += dt; this.frame++;
    const every = lod <= 0 ? 1 : lod === 1 ? 2 : 4;
    if (this.frame % every) return false;
    this.mix.update(this.acc); this.acc = 0;
    return true;
  }
}
function bodyOf(o: THREE.Object3D) { let n = ''; o.traverse((m: any) => { if (!n && m.isSkinnedMesh && /_body$/.test([].concat(m.material).map((x: any) => x && x.name)[0] || '')) n = m.geometry.uuid; }); return n || o.uuid; }
