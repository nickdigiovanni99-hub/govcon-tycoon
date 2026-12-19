// 3D interiors: the rooms you walk around (home, office, gym, coffee shop, federal center) drawn in real 3D, with the
// same Rocketbox people as the 3D city. The 2D game logic in world.ts stays in charge (positions in metres, NPCs,
// exits, interactions); this module only draws it.
//
// - Rooms come from art/export3d.py: assets/scene3d/<scene>.json holds the room shell ('shell') and each fixed prop
//   ('p:<id>'); catalog.json holds every build-mode piece, placed here from the layout the player owns.
// - Scene coordinates: x right, y back, metres. In three.js that is (x, height, -y). A piece turned r degrees in the
//   game turns r degrees about +Y here (Blender's z-up export keeps the sense of rotation).
// - Exported materials are flat colours tagged by kind in their names ('planks:', 'wood:', 'fabric:', ...); a
//   triplanar detail texture (drawn on a canvas) brings back plank seams, wood grain, weave and grout.
// - Camera: a Sims-style view from the open corner of the room. Drag to swing it (within the cutaway), wheel to zoom.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makePerson, clipPack, Motion } from './c3/people3d';
import { rbOf, rbDonor } from './sprites';
import { rbBody } from '../config/rboutfits';
import { gfx } from './c3/gfx';

const BASE = 'assets/scene3d/';
const files = new Map<string, Promise<THREE.Group>>();
function loadGlb(name: string): Promise<THREE.Group> {
  let p = files.get(name);
  if (!p) {
    p = (async () => {
      const r = await fetch(BASE + name + '.json'); if (!r.ok) throw new Error(name + ' ' + r.status);
      const j = await r.json(), bin = atob(j.glb), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const ld = new GLTFLoader(); ld.setMeshoptDecoder(MeshoptDecoder);
      const g = await ld.parseAsync(u8.buffer, '');
      prepMaterials(g.scene);
      return g.scene as THREE.Group;
    })();
    p.catch(() => files.delete(name));
    files.set(name, p);
  }
  return p;
}

// ---------- detail textures ----------
type Kind = 'planks' | 'tiles' | 'wood' | 'fabric' | 'brick' | 'marble' | 'leather';
const SCALE: Record<Kind, number> = { planks: 1 / 1.2, tiles: 1, wood: 1 / 0.7, fabric: 1 / 0.12, brick: 1 / 0.9, marble: 1 / 1.6, leather: 1 / 0.3 };
const texCache = new Map<Kind, THREE.Texture>();
function rnd(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function detailTex(kind: Kind): THREE.Texture {
  let t = texCache.get(kind); if (t) return t;
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const c = cv.getContext('2d')!, R = rnd(kind.length * 977 + 13);
  const g = (v: number) => { const x = Math.max(0, Math.min(255, Math.round(v * 255))); return `rgb(${x},${x},${x})`; };
  c.fillStyle = g(0.5); c.fillRect(0, 0, N, N);
  const streaks = (n: number, amp: number, horiz = true) => { for (let i = 0; i < n; i++) { c.fillStyle = g(0.5 + (R() - 0.5) * amp); const p = R() * N, w = 0.5 + R() * 2; if (horiz) c.fillRect(0, p, N, w); else c.fillRect(p, 0, w, N); } };
  if (kind === 'planks') {
    const rows = 6, h = N / rows;
    for (let r = 0; r < rows; r++) {
      const off = R() * N; let x = -off;
      while (x < N) { const len = N * (0.5 + R() * 0.5); c.fillStyle = g(0.5 + (R() - 0.5) * 0.18); c.fillRect(x, r * h, len, h); c.fillRect(x + N, r * h, len, h);
        c.fillStyle = g(0.3); c.fillRect(x, r * h, 1.2, h); c.fillRect(x + N, r * h, 1.2, h); x += len; }
      for (let i = 0; i < 9; i++) { c.fillStyle = g(0.5 + (R() - 0.5) * 0.22); c.globalAlpha = 0.5; c.fillRect(0, r * h + R() * h, N, 0.6 + R()); c.globalAlpha = 1; }
      c.fillStyle = g(0.32); c.fillRect(0, r * h, N, 1.2);
    }
  } else if (kind === 'tiles' || kind === 'marble') {
    if (kind === 'marble') { for (let i = 0; i < 7; i++) { c.strokeStyle = g(0.42 + R() * 0.06); c.lineWidth = 0.6 + R() * 1.4; c.beginPath(); let x = R() * N, y = 0; c.moveTo(x, y); while (y < N) { x += (R() - 0.5) * 30; y += 10 + R() * 20; c.lineTo(x, y); } c.stroke(); } }
    const n = 2, s = N / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = g(0.5 + (R() - 0.5) * 0.08); c.globalAlpha = 0.5; c.fillRect(i * s, j * s, s, s); c.globalAlpha = 1; }
    c.fillStyle = g(0.34); for (let i = 0; i <= n; i++) { c.fillRect(i * s - 1, 0, 2, N); c.fillRect(0, i * s - 1, N, 2); }
  } else if (kind === 'wood') {
    streaks(70, 0.25); c.globalAlpha = 0.35; streaks(20, 0.4); c.globalAlpha = 1;
  } else if (kind === 'fabric' || kind === 'leather') {
    const im = c.getImageData(0, 0, N, N), d = im.data;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const weave = kind === 'fabric' ? ((x >> 1) + (y >> 1)) % 2 ? 0.06 : -0.06 : 0;
      const v = 0.5 + weave + (R() - 0.5) * (kind === 'fabric' ? 0.12 : 0.08); const k = (y * N + x) * 4; d[k] = d[k + 1] = d[k + 2] = Math.round(v * 255); d[k + 3] = 255;
    }
    c.putImageData(im, 0, 0);
  } else if (kind === 'brick') {
    const rows = 8, h = N / rows, w = N / 3;
    for (let r = 0; r < rows; r++) for (let i = -1; i < 4; i++) { c.fillStyle = g(0.5 + (R() - 0.5) * 0.25); c.fillRect(i * w + (r % 2) * w / 2 + 1.5, r * h + 1.5, w - 3, h - 3); }
    c.fillStyle = g(0.68); for (let r = 0; r <= rows; r++) c.fillRect(0, r * h - 1.5, N, 3);
  }
  t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true;
  texCache.set(kind, t); return t;
}
/** Triplanar detail: the texture (mean 0.5) multiplies the flat colour by 0.6..1.4, projected in world space. */
function triplanar(m: THREE.MeshStandardMaterial, kind: Kind) {
  const tex = detailTex(kind), sc = SCALE[kind];
  m.onBeforeCompile = sh => {
    sh.uniforms.tpMap = { value: tex }; sh.uniforms.tpScale = { value: sc };
    sh.vertexShader = 'varying vec3 vTpPos; varying vec3 vTpN;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vTpPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vTpN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = 'uniform sampler2D tpMap; uniform float tpScale; varying vec3 vTpPos; varying vec3 vTpN;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 bw = pow(abs(normalize(vTpN)), vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
        float tx = texture2D(tpMap, vTpPos.zy * tpScale).r, ty = texture2D(tpMap, vTpPos.xz * tpScale).r, tz = texture2D(tpMap, vTpPos.xy * tpScale).r;
        diffuseColor.rgb *= 0.6 + 0.8 * (tx * bw.x + ty * bw.y + tz * bw.z); }`);
  };
  m.customProgramCacheKey = () => 'tp-' + kind;
}
function prepMaterials(root: THREE.Object3D) {
  const seen = new Set<THREE.Material>();
  root.traverse((o: any) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    for (const m of [].concat(o.material) as THREE.MeshStandardMaterial[]) {
      if (!m || seen.has(m)) continue; seen.add(m);
      const k = (m.name.split(':')[0] || '') as Kind;
      if (SCALE[k]) triplanar(m, k);
      if (m.transparent) { m.depthWrite = false; o.castShadow = false; }
      if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.05) m.userData.glow = m.emissiveIntensity || 1;
    }
  });
}

// ---------- people ----------
interface Body { ring?: THREE.Mesh; key: string; o: THREE.Object3D | null; mo: Motion | null; yaw: number; x: number; y: number; seen: number; loading: boolean; sit: string | null }
const DIR: Record<string, [number, number]> = { se: [1, 0], nw: [-1, 0], ne: [0, 1], sw: [0, -1], e: [1, 0], w: [-1, 0], n: [0, 1], s: [0, -1] };
/** Yaw (three.js, a person faces +Z at 0) for moving along scene direction (dx, dy). */
const yawOf = (dx: number, dy: number) => Math.atan2(dx, -dy);
function avatarOf(look: any): [string, string, string] {
  const a: any = rbOf(look), g = a ? a.g : String((look && look.body) || 'm')[0] === 'f' ? 'f' : 'm';
  const id = a ? a.id : g === 'f' ? 'Business_Female_01' : 'Business_Male_01';
  let body = id;
  try { const d = rbDonor(look, a); body = d ? (typeof d === 'string' ? d : d.id || id) : rbBody(id, look && look.rbo); } catch { body = id; }
  return [id, g, body];
}

// ---------- the view ----------
export interface Overlay { x: number; y: number; z: number }
/** Standing clip for an office activity. In a chat, people take turns: some talk while others listen. */
function standFor(act: string, id: string) {
  let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  const turn = ((Math.floor(performance.now() / 4000) + (h & 7)) % 3) === 0;
  switch (act) {
    case 'talk': case 'chat': return turn ? 'Talk' : 'Listen';
    case 'phone': case 'call': return 'Phone';
    case 'coffee': case 'cake': return 'Drink';
    case 'think': case 'idea': return (h & 1) ? 'Look' : 'Idle';
    case 'cheer': return 'Talk2';
    // Anyone just standing around gets a personal idle so a room never moves in lockstep; a few glance at their phone.
    default: return ['Idle', 'Idle2', 'Wait', 'Idle', 'Text', 'Idle2'][(h >>> 3) % 6];
  }
}
export class Interior3D {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(42, 1, 0.1, 600);
  sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; fill: THREE.PointLight;
  room = new THREE.Group(); key = ''; sig = ''; ready = false; failed = false;
  bodies = new Map<string, Body>(); w = 8; d = 6;
  pools = new THREE.Group(); yawOff = 0; zoom = 1; tgt = new THREE.Vector3(); doors: THREE.Mesh[] = []; glows: THREE.MeshStandardMaterial[] = []; glass: THREE.MeshStandardMaterial[] = [];
  canvas: HTMLCanvasElement;
  panelPx = 0; offPx = -1; cat: THREE.Group | null = null; ghost = new THREE.Group(); ghostSig = ''; hideU: string | null = null; ray = new THREE.Raycaster();
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(gfx().pixelRatio, window.devicePixelRatio || 1));
    r.shadowMap.enabled = gfx().shadowMap > 0; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0; r.outputColorSpace = THREE.SRGBColorSpace;
    try { const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (this.scene as any).environmentIntensity = 0.45; pm.dispose(); } catch { /* no env */ }
    this.scene.background = new THREE.Color('#141b24');
    this.hemi = new THREE.HemisphereLight('#f4f1ea', '#5d5850', 1.15); this.scene.add(this.hemi);
    const s = this.sun = new THREE.DirectionalLight('#fff0d8', 2.4); s.castShadow = true; s.shadow.mapSize.set(2048, 2048);
    s.shadow.bias = -0.0005; s.shadow.normalBias = 0.03; this.scene.add(s, s.target);
    this.fill = new THREE.PointLight('#ffe2b8', 0, 14, 1.6); this.scene.add(this.fill);
    this.scene.add(this.pools);
    this.scene.add(this.room, this.ghost);
  }
  /** Rebuild the room when the scene, its layout or its props change. */
  async setScene(key: string, d: any) {
    const sig = key + '|' + d.props.map((p: any) => p.id + (p.cat ? `@${p.x.toFixed(2)},${p.y.toFixed(2)},${p.r}` : '')).join(';');
    if (sig === this.sig) return; this.sig = sig;
    const first = this.key !== key; this.key = key; this.w = d.w; this.d = d.d;
    if (first) { this.ready = false; this.yawOff = 0; this.zoom = 1; }
    try {
      const [shell, cat] = await Promise.all([loadGlb(key), d.layout ? loadGlb('catalog') : Promise.resolve(null)]);
      if (this.sig !== sig) return;
      if (cat) this.cat = cat;
      this.room.clear(); this.doors = []; this.glows = []; this.glass = [];
      const keep = new Set(d.props.filter((p: any) => !p.cat).map((p: any) => THREE.PropertyBinding.sanitizeNodeName('p:' + p.id)));
      for (const ch of shell.children) {
        if (ch.name === 'shell' || (!d.layout && keep.has(ch.name))) this.room.add(ch.clone());
      }
      if (cat) for (const p of d.props) {
        if (!p.cat || !p.s) continue;
        const r = ((Math.round(p.r) % 360) + 360) % 360;
        const face = cat.getObjectByName(p.s + '_' + r), node = face || cat.getObjectByName(p.s);
        if (!node) continue;
        const o = node.clone(); o.position.set(p.x, p.flat ? 0.002 : 0, -p.y); o.rotation.set(0, face ? 0 : r * Math.PI / 180, 0);
        o.userData.u = p.u; this.room.add(o);
      }
      // doorways glow on the floor so exits are easy to find
      for (const e of d.exits || []) {
        const r = e.rect, y0 = r[1] > 0.5 ? r[1] : 0, y1 = r[1] > 0.5 ? r[3] : 0.55, m = new THREE.MeshBasicMaterial({ color: '#c9a23a', transparent: true, opacity: 0.35, depthWrite: false });
        const q = new THREE.Mesh(new THREE.PlaneGeometry(r[2] - r[0], y1 - y0), m); q.rotation.x = -Math.PI / 2; q.position.set((r[0] + r[2]) / 2, 0.01, -(y0 + y1) / 2); this.room.add(q); this.doors.push(q);
      }
      this.room.traverse((o: any) => { if (o.isMesh) for (const m of [].concat(o.material) as any[]) { if (m && m.userData && m.userData.glow) this.glows.push(m); if (m && /glass/i.test(m.name) && m.transparent && !this.glass.includes(m)) { m.userData.day ||= m.color.clone(); this.glass.push(m); } } });
      // light box fitted to the room
      const s = this.sun, R = Math.max(d.w, d.d) * 0.75 + 1, sc = s.shadow.camera;
      sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 0.5; sc.far = 60; sc.updateProjectionMatrix();
      s.position.set(d.w / 2 - 9, 14, -d.d / 2 - 7); s.target.position.set(d.w / 2, 0, -d.d / 2);
      this.fill.position.set(d.w / 2, 2.4, -d.d / 2); this.fill.distance = Math.max(d.w, d.d) * 1.6;
      // ceiling lights: soft pools on the floor under a grid of fixtures, lit after dark
      this.pools.clear();
      const nx = Math.max(1, Math.round(d.w / 3.2)), ny = Math.max(1, Math.round(d.d / 3.2));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const m = new THREE.Mesh(POOL_GEO, POOL_MAT); m.position.set((i + 0.5) * d.w / nx, 0.015, -(j + 0.5) * d.d / ny); m.rotation.x = -Math.PI / 2; m.scale.setScalar(Math.max(d.w / nx, d.d / ny) * 1.5 / 3.4); m.renderOrder = 1; this.pools.add(m);
      }
      // December: a small holiday tree with twinkling lights in a front corner
      { const g = (globalThis as any).__game, S = g?.G?.S; const mo = S && g.gameDate ? g.gameDate(S.day).getMonth() : -1; if ((mo === 11 || mo === 9) && d.w >= 4 && d.d >= 4) { const ex = (d.exits || []).map((e: any) => [(e.rect[0] + e.rect[2]) / 2, 0.3]); const boxes: any[] = []; this.room.updateMatrixWorld(true); this.room.traverse((o: any) => { if (!o.isMesh) return; const bx = new THREE.Box3().setFromObject(o); if (bx.isEmpty() || bx.max.y < 0.05 || (bx.max.x - bx.min.x > d.w * 0.8 && bx.max.z - bx.min.z > d.d * 0.8)) return; if (Math.min(bx.max.x - bx.min.x, bx.max.z - bx.min.z) < 0.25 && Math.max(bx.max.x - bx.min.x, bx.max.z - bx.min.z) > 2.5) return; boxes.push(bx.expandByScalar(0.4)); });
        const inR = (x: number, y: number, r: number[], m: number) => x >= r[0] - m && x <= r[2] + m && y >= r[1] - m && y <= r[3] + m;
        const busy = (x: number, y: number) => d.props.some((p: any) => p.walls ? p.walls.some((q: number[]) => inR(x, y, q, 0.45)) : p.foot ? inR(x, y, p.foot, 0.45) : false) || (d.blocks || []).some((r: number[]) => x >= r[0] - 0.45 && x <= r[2] + 0.45 && y >= r[1] - 0.45 && y <= r[3] + 0.45) || boxes.some(bx => x > bx.min.x && x < bx.max.x && -y > bx.min.z && -y < bx.max.z) || ex.some(([ax, ay]: number[]) => Math.hypot(ax - x, ay - y) < 1.4);
        const cand: number[][] = []; const M = 1.05; for (let y = M; y < d.d - M; y += 0.5) cand.push([M, y]); for (let x = M + 0.5; x < d.w - M; x += 0.5) cand.push([x, M]); for (let y = M; y < d.d - M; y += 0.5) cand.push([d.w - M, y]); for (let x = M + 0.5; x < d.w - M; x += 0.5) cand.push([x, d.d - M]); const c = cand.find(([x, y]) => !busy(x, y));
        if (c) this.room.add(mo === 11 ? holidayTree(c[0], -c[1], this.glows) : pumpkins(c[0], -c[1])); } }
      this.views(key, d);
      this.ready = true;
    } catch (e) { console.warn('3D room unavailable', key, e); this.failed = true; }
  }
  // ---------- people ----------
  private body(id: string, look: any): Body {
    const [head, g, bodyId] = avatarOf(look), key = head + '/' + bodyId;
    let b = this.bodies.get(id);
    if (b && b.key === key) return b;
    if (b && b.o) b.o.removeFromParent(); if (b?.ring) b.ring.removeFromParent();
    b = { key, o: null, mo: null, yaw: 0, x: NaN, y: NaN, seen: 0, loading: true, sit: null }; this.bodies.set(id, b);
    const bb = b;
    (async () => {
      let p; try { p = await makePerson('assets/car3d/', head, bodyId); } catch { p = await makePerson('assets/car3d/', head, head); }
      const pack = await clipPack('assets/car3d/', p.g || g);
      if (this.bodies.get(id) !== bb) return;
      const ht = Math.max(0.9, Math.min(1.1, (look && look.ht) || 1)); p.o.scale.setScalar(ht); // tall and short people, as in their look
      bb.o = p.o; bb.mo = new Motion(p.o, pack, ht, Math.random()); bb.loading = false;
      p.o.traverse((m: any) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      this.scene.add(p.o);
    })().catch(e => { console.warn('3D person failed', e); bb.loading = false; });
    return b;
  }
  /** Draw a frame. people: everyone in the room (id, look, x, y, dir, moving, sit). */
  // ---------- the view out of the windows (penthouse): the city captured from the top floor, day and night ----------
  view: { back: THREE.Mesh; left: THREE.Mesh; night: boolean | null; tex: Record<string, THREE.Texture> } | null = null;
  views(key: string, d: any) {
    if (this.view) { this.scene.remove(this.view.back, this.view.left); this.view = null; }
    if (key !== 'office_penthouse') return;
    const W = d.w + 60, H = W * 853 / 2048, mk = () => new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, depthWrite: false }));
    const back = mk(), left = mk(), drop = H * 0.58;   // the horizon sits a little above eye level: the city is far below
    back.position.set(d.w / 2 - 6, H / 2 - drop, -(d.d + 26)); left.position.set(-26, H / 2 - drop, -d.d / 2 + 6); left.rotation.y = Math.PI / 2;
    back.renderOrder = left.renderOrder = -10;
    this.scene.add(back, left); this.view = { back, left, night: null, tex: {} };
  }
  viewTick(hour: number) {
    const v = this.view; if (!v) return;
    const night = hour < 6.5 || hour >= 19; if (night === v.night) return; v.night = night;
    const t = night ? 'night' : 'day', L = new THREE.TextureLoader();
    for (const side of ['back', 'left'] as const) {
      const k = t + '_' + side; let tx = v.tex[k];
      if (!tx) { tx = v.tex[k] = L.load(`assets/views/pent_${k}.webp`); tx.colorSpace = THREE.SRGBColorSpace; }
      const m = v[side].material as THREE.MeshBasicMaterial; m.map = tx; m.color.set(night ? '#ffffff' : '#f2f4f6'); m.needsUpdate = true;
    }
  }
  frame(dt: number, me: { x: number; y: number }, people: { id: string; look: any; x: number; y: number; dir: string; moving: boolean; sit?: any; act?: string; aim?: number[] | null; mood?: number }[], hour: number, cw: number, ch: number) {
    this.viewTick(hour);
    const r = this.renderer;
    const pr = Math.min(gfx().pixelRatio, window.devicePixelRatio || 1);
    if (r.getPixelRatio() !== pr) r.setPixelRatio(pr);
    const sz = r.getSize(new THREE.Vector2()); if (sz.x !== cw || sz.y !== ch) { r.setSize(cw, ch, false); this.cam.aspect = cw / Math.max(1, ch); this.cam.updateProjectionMatrix(); }
    // people
    const live = new Set<string>(); const now = performance.now();
    const near = [...people].sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)).slice(0, 36);
    for (const p of near) {
      live.add(p.id); const b = this.body(p.id, p.look); b.seen = now;
      if (!b.o || !b.mo) continue;
      const first = !isFinite(b.x), dx = first ? 0 : p.x - b.x, dy = first ? 0 : p.y - b.y, v = dt > 0 ? Math.hypot(dx, dy) / dt : 0;
      let want = b.yaw;
      if (v > 0.05) want = yawOf(dx, dy); else if (p.aim && Math.hypot(p.aim[0] - p.x, p.aim[1] - p.y) > 0.05) want = yawOf(p.aim[0] - p.x, p.aim[1] - p.y); else { const dd = DIR[p.dir]; if (dd) want = yawOf(dd[0], dd[1]); }
      if (first) b.yaw = want; else { let dlt = want - b.yaw; while (dlt > Math.PI) dlt -= 2 * Math.PI; while (dlt < -Math.PI) dlt += 2 * Math.PI; b.yaw += dlt * Math.min(1, dt * 10); }
      b.x = p.x; b.y = p.y;
      const sit = p.sit ? (p.act === 'typing' || p.sit === true || p.sit === 'desk' ? 'SitTable' : 'Sit') : null;
      if (sit !== b.sit) { b.sit = sit; b.mo.sit(sit); }
      b.mo.stance(standFor(p.act || '', String(p.id)));
      // seated clips put the hips forward of the origin: step back so the person lands on the chair
      const back = b.sit ? SIT_BACK : 0;
      b.o.position.set(p.x - Math.sin(b.yaw) * back, 0, -p.y - Math.cos(b.yaw) * back); b.o.rotation.y = b.yaw; b.o.visible = true;
      const dist = Math.hypot(p.x - me.x, p.y - me.y);
      b.mo.update(dt, p.moving ? Math.min(v, 3) : 0, 0, dist < 8 ? 0 : 1);
      // mood ring: staff near you show how they feel (green good, amber so-so, red unhappy)
      const showRing = p.mood != null && dist < 2.6 && !p.moving;
      if (showRing && !b.ring) { b.ring = new THREE.Mesh(RING_GEO, RING_MAT[0]); b.ring.rotation.x = -Math.PI / 2; b.ring.renderOrder = 2; this.scene.add(b.ring); }
      if (b.ring) { b.ring.visible = showRing; if (showRing) { b.ring.material = ((globalThis as any).__cb ? RING_CB : RING_MAT)[p.mood! > 50 ? 0 : p.mood! > 30 ? 1 : 2]; { const ox = b.o.position.x, oz = b.o.position.z; b.ring.position.set((ox + p.x) / 2, 0.02, (oz - p.y) / 2); } } }
    }
    for (const [id, b] of this.bodies) if (!live.has(id)) { if (b.o) b.o.visible = false; if (b.ring) b.ring.visible = false; if (now - b.seen > 60000) { if (b.o) b.o.removeFromParent(); if (b.ring) b.ring.removeFromParent(); this.bodies.delete(id); } }
    for (const o of this.room.children) if (o.userData.u) o.visible = o.userData.u !== this.hideU;
    // light by the hour: daylight through the windows, warm lamps after dark
    const day = hour >= 7 && hour <= 18 ? 1 : hour > 18 && hour < 20 ? 1 - (hour - 18) / 2 : hour > 5 && hour < 7 ? (hour - 5) / 2 : 0;
    this.sun.intensity = 0.12 + 2.3 * day; this.sun.color.set(day > 0.5 ? '#fff0d8' : day > 0.05 ? '#ffb877' : '#8fa6d0');
    this.hemi.intensity = 0.5 + 0.65 * day; this.hemi.color.set(day > 0.3 ? '#f4f1ea' : '#e8dcc8'); this.fill.intensity = (1 - day) * 16; POOL_MAT.opacity = (1 - day) * 0.26;
    (this.scene as any).environmentIntensity = 0.15 + 0.3 * day;
    for (const m of this.glass) { m.color.copy(m.userData.day).lerp(NIGHT_GLASS, 1 - day); m.opacity = 0.28 + (1 - day) * 0.6; }
    for (const m of this.glows) m.emissiveIntensity = (m.userData.glow || 1) * (0.6 + (1 - day) * 1.6);
    const pulse = 0.25 + 0.15 * Math.sin(now / 1000 * 2.4); for (const q of this.doors) (q.material as THREE.MeshBasicMaterial).opacity = pulse;
    // camera: from the open corner, a little above eye level, following you
    const span = Math.max(this.w, this.d), dist = Math.max(6.5, Math.min(18, span * 0.95)) * this.zoom;
    const yaw = -Math.PI / 4 + this.yawOff, pitch = 0.62;
    const tx = Math.max(0.5, Math.min(this.w - 0.5, me.x)), ty = Math.max(0.5, Math.min(this.d - 0.5, me.y));
    const want = new THREE.Vector3(tx + (this.w / 2 - tx) * 0.35, 0.9, -(ty + (this.d / 2 - ty) * 0.35));
    if (this.tgt.lengthSq() === 0) this.tgt.copy(want); else this.tgt.lerp(want, Math.min(1, dt * 4));
    // the camera sits out past the open (front and right) sides: +x, -y in scene terms
    const cx = Math.cos(yaw) * Math.cos(pitch), cz = -Math.sin(yaw) * Math.cos(pitch);
    this.cam.position.set(this.tgt.x + cx * dist, this.tgt.y + Math.sin(pitch) * dist, this.tgt.z + cz * dist);
    this.cam.lookAt(this.tgt);
    // keep the room clear of the build panel on the right
    if (this.offPx !== this.panelPx || sz.x !== cw) { this.offPx = this.panelPx; if (this.panelPx) this.cam.setViewOffset(cw, ch, this.panelPx / 2, 0, cw, ch); else this.cam.clearViewOffset(); }
    r.render(this.scene, this.cam);
  }
  // ---------- build mode ----------
  private ndc(mx: number, my: number, cw: number, ch: number) { return new THREE.Vector2(mx / cw * 2 - 1, -(my / ch) * 2 + 1); }
  /** Screen point (CSS px) to the floor, in scene metres. */
  floorAt(mx: number, my: number, cw: number, ch: number): [number, number] | null {
    this.ray.setFromCamera(this.ndc(mx, my, cw, ch), this.cam);
    const hit = new THREE.Vector3(); if (!this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit)) return null;
    return [hit.x, -hit.z];
  }
  /** The placed piece (its layout id) under a screen point. */
  pickU(mx: number, my: number, cw: number, ch: number): string | null {
    this.ray.setFromCamera(this.ndc(mx, my, cw, ch), this.cam);
    const hits = this.ray.intersectObjects(this.room.children.filter(o => o.userData.u && o.visible), true);
    for (const h of hits) { let o: THREE.Object3D | null = h.object; while (o && !o.userData.u) o = o.parent; if (o) return o.userData.u; }
    return null;
  }
  /** The piece being placed, as a see-through green (fits) or red (does not) model. */
  // ---------- holiday decor: a lit tree in the corner (ballroom in December and at your party) ----------
  private decor = new THREE.Group(); private decorSig = ''; private decorBulbs: THREE.InstancedMesh | null = null; private decorT = 0;
  setDecor(at: [number, number] | null) {
    const sig = at ? this.key + ':' + at.join(',') : ''; if (sig === this.decorSig) return; this.decorSig = sig;
    this.decor.clear(); this.decorBulbs = null; if (!this.decor.parent) this.scene.add(this.decor); if (!at) return;
    const g = this.decor; g.position.set(at[0], 0, -at[1]);
    const needle = new THREE.MeshStandardMaterial({ color: 0x1f4a2c, roughness: 0.9 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.35, 8), new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 1 })); trunk.position.y = 0.17; g.add(trunk);
    const H = 2.3; for (let i = 0; i < 4; i++) { const f = i / 4, r = 0.85 * (1 - f * 0.75), h = H / 4 * 1.7; const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), needle); c.position.y = 0.3 + i * (H / 4) + h / 2 - 0.08; c.castShadow = true; g.add(c); }
    const N = 70, bm = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), b = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 6, 4), bm, N), m = new THREE.Matrix4(), col = new THREE.Color(), pal = [0xffd27a, 0xff4a3a, 0x4ad06a, 0x5aa0ff, 0xfff2d0];
    for (let i = 0; i < N; i++) { const f = i / N, y = 0.36 + f * (H - 0.15), r = 0.85 * (1 - ((y - 0.3) / H) * 0.75) * 0.9 + 0.02, a = f * Math.PI * 2 * 7; m.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r); b.setMatrixAt(i, m); b.setColorAt(i, col.setHex(pal[i % pal.length]).multiplyScalar(1.6)); }
    g.add(b); this.decorBulbs = b;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshStandardMaterial({ color: 0xffd86a, emissive: 0xffc23a, emissiveIntensity: 0.8 })); star.position.y = 0.3 + H + 0.08; g.add(star);
    const box = new THREE.BoxGeometry(1, 1, 1), wraps = [0xb3262e, 0x2f6fc0, 0xd9a441, 0x2e9e6a];
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.4, s = 0.18 + (i % 3) * 0.06, bx = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: wraps[i % 4], roughness: 0.6 })); bx.scale.set(s, s * 0.8, s); bx.position.set(Math.cos(a) * 0.75, s * 0.4, Math.sin(a) * 0.75); bx.rotation.y = a; bx.castShadow = true; g.add(bx); }
  }
  /** Twinkle the decor lights (called from the draw loop). */
  decorTick(dt: number) { if (!this.decorBulbs) return; this.decorT += dt; (this.decorBulbs.material as THREE.MeshBasicMaterial).color.setScalar(0.75 + 0.25 * Math.sin(this.decorT * 2.2)); }
  // ---------- office mess (tidiness under 75) ----------
  private mess = new THREE.Group(); private messSig = '';
  setClutter(items: { x: number; y: number; k: number; r: number }[]) {
    const sig = this.key + ':' + items.length; if (sig === this.messSig) return; this.messSig = sig;
    this.mess.clear(); if (!this.mess.parent) this.scene.add(this.mess);
    const M = (c: string, r = 0.8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
    const paper = M('#f6f3ea'), cup = M('#efe8dc', 0.6), sleeve = M('#7a4b2a'), card = M('#b98b55', 0.9), grease = M('#d9c9a8', 0.9);
    for (const it of items) {
      const g = new THREE.Group(); g.position.set(it.x, 0, -it.y); g.rotation.y = it.r;
      if (it.k === 0) for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.003, 0.297), paper); m.position.set(i * 0.06 - 0.06, 0.003 + i * 0.002, i * 0.03); m.rotation.y = i * 0.5; g.add(m); }
      else if (it.k === 1) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.13, 12), cup); c.position.y = 0.065; const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.043, 0.045, 12), sleeve); sl.position.y = 0.07; g.add(c, sl); if (it.r > 1.6) { g.rotation.z = Math.PI / 2; g.position.y = 0.045; } }
      else if (it.k === 2) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.22), card); b.position.y = 0.025; g.add(b); }
      else if (it.k === 3) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 0), paper); b.position.y = 0.04; g.add(b); }
      else { const b = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.36), grease); b.position.y = 0.02; g.add(b); }
      g.traverse((m: any) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      this.mess.add(g);
    }
  }
  setGhost(parts: { s: string; r: number; x: number; y: number }[] | null, ok: boolean) {
    const sig = parts ? parts.map(p => `${p.s}@${p.x.toFixed(2)},${p.y.toFixed(2)},${p.r}`).join(';') + (ok ? '+' : '-') : '';
    if (sig === this.ghostSig) return; this.ghostSig = sig;
    this.ghost.clear(); if (!parts || !this.cat) return;
    const m = ok ? GHOST_OK : GHOST_BAD;
    for (const p of parts) {
      const r = ((Math.round(p.r) % 360) + 360) % 360, face = this.cat.getObjectByName(p.s + '_' + r), node = face || this.cat.getObjectByName(p.s); if (!node) continue;
      const o = node.clone(); o.position.set(p.x, 0.01, -p.y); o.rotation.set(0, face ? 0 : r * Math.PI / 180, 0);
      o.traverse((x: any) => { if (x.isMesh) { x.material = m; x.castShadow = false; x.receiveShadow = false; } });
      this.ghost.add(o);
    }
  }
  /** Floor directions for the keys: screen right and screen up, in scene (x, y). */
  basis() {
    const yaw = -Math.PI / 4 + this.yawOff;
    // camera looks along -(cos yaw, -sin yaw) in (x, z); in scene (x, y = -z): forward = (-cos yaw, -sin yaw)
    const fx = -Math.cos(yaw), fy = -Math.sin(yaw);
    return { rx: fy, ry: -fx, fx, fy };
  }
  /** Scene point (x, y, height) to CSS pixels on the canvas, or null when behind the camera. */
  project(x: number, y: number, z: number, cw: number, ch: number): [number, number] | null {
    const v = new THREE.Vector3(x, z, -y).project(this.cam);
    if (v.z > 1) return null;
    return [(v.x + 1) / 2 * cw, (1 - v.y) / 2 * ch];
  }
  dispose() { this.renderer.dispose(); }
}

const SIT_BACK = 0.2;
const RING_GEO = new THREE.RingGeometry(0.28, 0.36, 40);
const RING_CB = ['#3b8bf0', '#f2c94c', '#e07a1f'].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.6, depthWrite: false, depthTest: false }));
const RING_MAT = ['#4fd18b', '#e8b64a', '#e0574a'].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.6, depthWrite: false, depthTest: false }));
const GHOST_OK = new THREE.MeshStandardMaterial({ color: '#46be78', transparent: true, opacity: 0.55, depthWrite: false, emissive: '#1d5a35', emissiveIntensity: 0.4 });
function poolTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,236,200,1)'); r.addColorStop(0.45, 'rgba(255,226,180,0.45)'); r.addColorStop(1, 'rgba(255,220,170,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const POOL_GEO = new THREE.PlaneGeometry(3.4, 3.4);
const POOL_MAT = new THREE.MeshBasicMaterial({ map: poolTex(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
const GHOST_BAD = new THREE.MeshStandardMaterial({ color: '#dc463c', transparent: true, opacity: 0.55, depthWrite: false, emissive: '#5a1d1d', emissiveIntensity: 0.4 });
const NIGHT_GLASS = new THREE.Color('#0d1626');
let IV: Interior3D | null = null;
function pumpkins(x: number, z: number) {
  const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(1.6); t.name = 'pumpkins';
  const skin = new THREE.MeshStandardMaterial({ color: '#e0741f', roughness: 0.7 }), stem = new THREE.MeshStandardMaterial({ color: '#4a5a22' });
  [[0, 0, 0.2], [0.32, 0.12, 0.14], [0.1, 0.3, 0.11]].forEach(([px, pz, r]) => { const p = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), skin); p.scale.y = 0.78; p.position.set(px, r * 0.78, pz); p.castShadow = true; t.add(p);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, r * 0.4, 6), stem); st.position.set(px, r * 1.56 + r * 0.15, pz); t.add(st); });
  return t;
}
function holidayTree(x: number, z: number, glows: any[]) {
  const t = new THREE.Group(); t.position.set(x, 0, z); t.name = 'holiday-tree';
  const green = new THREE.MeshStandardMaterial({ color: '#1f5a34', roughness: 0.9 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.25, 8), new THREE.MeshStandardMaterial({ color: '#5a3a22' })); trunk.position.y = 0.12; t.add(trunk);
  [[0.42, 0.55, 0.45], [0.33, 0.48, 0.8], [0.22, 0.4, 1.1]].forEach(([r, h, y]) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), green); c.position.y = y; c.castShadow = true; t.add(c); });
  const cols = ['#ffd34d', '#ff5a5a', '#5ad1ff', '#ffffff'];
  for (let i = 0; i < 18; i++) { const a = i * 2.4, yy = 0.3 + (i / 18) * 1.0, rr = 0.4 * (1 - (yy - 0.25) / 1.2) + 0.02;
    const m = new THREE.MeshBasicMaterial({ color: cols[i % cols.length], toneMapped: false }); m.userData.glow = true;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), m); b.position.set(Math.cos(a) * rr, yy, Math.sin(a) * rr); t.add(b); }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), new THREE.MeshBasicMaterial({ color: '#ffd34d', toneMapped: false })); star.position.y = 1.36; t.add(star);
  return t;
}
export function interior3d(): Interior3D | null {
  if (IV) return IV;
  let cv = document.getElementById('room3d') as HTMLCanvasElement | null;
  if (!cv) { cv = document.createElement('canvas'); cv.id = 'room3d'; const w = document.getElementById('world')!; w.parentNode!.insertBefore(cv, w); }
  try { IV = new Interior3D(cv); (window as any).__room3d = IV; } catch (e) { console.warn('no WebGL for rooms', e); return null; }
  return IV;
}
export function showRoom3d(on: boolean) { const cv = document.getElementById('room3d'); if (cv) cv.style.display = on ? 'block' : 'none'; }
