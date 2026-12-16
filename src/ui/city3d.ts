// Real-time 3D city (Three.js): procedural buildings on the city grid, roads with markings, river and
// bridges, parks, street lights, a drivable car with a simple tire model, AI traffic and a chase camera.
// The sim and desk know nothing about this module; it reads the same map data the 2D city used.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { newVehState, specFor, stepVehicle, VehState, DriveWorld } from './c3/vehicle';
import { prepareCar, cloneCar, CarFx } from './c3/carfx';

export interface CityMap {
  grid: { cols: number; rows: number; pitch: number; road: number; block: number };
  river?: { x0: number; x1: number; bridges: number[] } | null;
  blocks: { i: number; j: number; kind: string; lots?: (string | null)[]; wide?: boolean; trees?: number }[];
  megas: { id: string; model: string; i0: number; j0: number; i1: number; j1: number; ground: string }[];
  dims: Record<string, { fw: number; fd: number; top: number }>;
  places: { id: string; name: string; x: number; y: number }[];
}

// ---------- building looks ----------
type Look = { wall: string; win: string; lit: string; roof: string; floor: number; bay: number; band?: string; glass?: boolean; awning?: string };
const LOOKS: Record<string, Look> = {
  tower_blue: { wall: '#3f5f82', win: '#1d2c3f', lit: '#ffd9a0', roof: '#5b6570', floor: 3.6, bay: 2.2, glass: true },
  tower_teal: { wall: '#3d7474', win: '#173434', lit: '#ffe2b0', roof: '#5b6570', floor: 3.6, bay: 2.2, glass: true },
  tower_dark: { wall: '#2e3540', win: '#141a22', lit: '#ffd49a', roof: '#4a5058', floor: 3.6, bay: 2.0, glass: true },
  glass_mid: { wall: '#5a7d9a', win: '#22384d', lit: '#ffdcaa', roof: '#5b6570', floor: 3.6, bay: 2.2, glass: true },
  glass_mid_b: { wall: '#6b8f8a', win: '#24403c', lit: '#ffdcaa', roof: '#5b6570', floor: 3.6, bay: 2.2, glass: true },
  office_stone: { wall: '#cdbf9f', win: '#3b4652', lit: '#ffdca6', roof: '#8a8478', floor: 3.8, bay: 3.2, band: '#b8aa8a' },
  office_gray: { wall: '#a3a9b0', win: '#2f3a46', lit: '#ffdca6', roof: '#777c82', floor: 3.8, bay: 3.0, band: '#8e949b' },
  office_brick: { wall: '#9a5442', win: '#2b3138', lit: '#ffd59a', roof: '#6a5048', floor: 3.8, bay: 3.0, band: '#c9b9a0' },
  gov_tower: { wall: '#bdb4a2', win: '#36404a', lit: '#ffe0b0', roof: '#8a8478', floor: 3.8, bay: 2.8, band: '#a59c8a' },
  hotel: { wall: '#d2c1a5', win: '#39424c', lit: '#ffcf8a', roof: '#857a6c', floor: 3.4, bay: 3.0, band: '#b9a68a' },
  apartments: { wall: '#a96550', win: '#2c3238', lit: '#ffcb85', roof: '#6c5a52', floor: 3.2, bay: 3.4, band: '#d5c6ad' },
  rowhouses: { wall: '#b5694f', win: '#2c3238', lit: '#ffc77e', roof: '#5a4c48', floor: 3.4, bay: 3.0 },
  brownstones: { wall: '#7d5544', win: '#2c3238', lit: '#ffc77e', roof: '#4f4440', floor: 3.4, bay: 3.0 },
  retail: { wall: '#d9cbb3', win: '#2d4152', lit: '#fff0c8', roof: '#8c8a86', floor: 4.5, bay: 4.0, awning: '#2f6f5e' },
  garage: { wall: '#9a9a95', win: '#3c3c3a', lit: '#e8e2c8', roof: '#7a7a76', floor: 3.0, bay: 6.0 },
  brutalist: { wall: '#aaa498', win: '#2f3438', lit: '#ffdcaa', roof: '#86817a', floor: 4.0, bay: 3.6, band: '#99938a' },
  civic: { wall: '#e6e0d2', win: '#4b5560', lit: '#ffe6bb', roof: '#a8a090', floor: 5.0, bay: 3.2, band: '#d4ccba' },
  civic_wide: { wall: '#e2dccd', win: '#4b5560', lit: '#ffe6bb', roof: '#a8a090', floor: 5.0, bay: 3.2, band: '#d4ccba' },
  terminal: { wall: '#c4ccd4', win: '#33485c', lit: '#fff0d0', roof: '#9098a0', floor: 5.0, bay: 4.0, glass: true },
  pavilion: { wall: '#b08a62', win: '#2e4458', lit: '#ffe0aa', roof: '#6a5a4a', floor: 5.0, bay: 4.0, glass: true },
  clubhouse: { wall: '#e6e0d2', win: '#3f4a55', lit: '#ffdca6', roof: '#7a4a3a', floor: 4.0, bay: 3.2 },
  stucco: { wall: '#e8d9bf', win: '#3a4652', lit: '#ffd59a', roof: '#b86a4a', floor: 3.4, bay: 3.2 },
  deco_mint: { wall: '#bfe3d0', win: '#3a4652', lit: '#ffdca6', roof: '#e9e6df', floor: 3.4, bay: 3.0, band: '#e9e6df' },
  deco_pink: { wall: '#f2c4c9', win: '#3a4652', lit: '#ffdca6', roof: '#e9e6df', floor: 3.4, bay: 3.0, band: '#e9e6df' },
  deco_yellow: { wall: '#f3dc8e', win: '#3a4652', lit: '#ffdca6', roof: '#e9e6df', floor: 3.4, bay: 3.0, band: '#e9e6df' },
  casino_tower: { wall: '#c9a54a', win: '#5a4310', lit: '#ffe9a8', roof: '#a8873a', floor: 3.4, bay: 2.2, glass: true },
  hangar: { wall: '#9aa3ab', win: '#3c4650', lit: '#e8e2c8', roof: '#7c858e', floor: 6.0, bay: 8.0 },
  deco_tower: { wall: '#e9e1cf', win: '#3a4652', lit: '#ffdca6', roof: '#a9a08c', floor: 3.6, bay: 2.8, band: '#c7bfa8' },
};
const ROW_COLORS = ['#b5694f', '#c98f5a', '#8f5d4b', '#d7c3a1', '#7b8a6a', '#a7584a', '#6f7f95', '#c7a774'];
const lookFor = (id: string): Look => LOOKS[id] || LOOKS[id.replace(/_w$/, '')] || LOOKS[id.replace(/_b$/, '')] || LOOKS.office_gray;

const texCache = new Map<string, { map: THREE.Texture; emis: THREE.Texture }>();
function facade(L: Look, seed = 0) {
  const key = L.wall + L.win + L.floor + L.bay + (L.glass ? 'g' : '') + seed;
  let t = texCache.get(key); if (t) return t;
  // one texture = 8 bays x 8 floors; buildings repeat it by their size
  const S = 512, c = document.createElement('canvas'), e = document.createElement('canvas'); c.width = c.height = e.width = e.height = S;
  const g = c.getContext('2d')!, ge = e.getContext('2d')!;
  g.fillStyle = L.wall; g.fillRect(0, 0, S, S); ge.fillStyle = '#000'; ge.fillRect(0, 0, S, S);
  const cw = S / 8, ch = S / 8; let r = 1234 + seed * 77;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let fy = 0; fy < 8; fy++) for (let bx = 0; bx < 8; bx++) {
    const x = bx * cw, y = fy * ch;
    if (L.glass) {
      const sh = 0.85 + rnd() * 0.3; g.fillStyle = shade(L.win, sh); g.fillRect(x + 1, y + 3, cw - 2, ch - 6);
      g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x + 1, y + 3, cw * 0.45, ch - 6);
    } else {
      const mx = cw * 0.22, my = ch * 0.2; g.fillStyle = shade(L.win, 0.9 + rnd() * 0.25); g.fillRect(x + mx, y + my, cw - mx * 2, ch - my * 1.7);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + mx, y + my, cw - mx * 2, 3);
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x + mx, y + ch - my * 0.7 - 3, cw - mx * 2, 3);
    }
    if (rnd() < 0.33) { ge.fillStyle = shade(L.lit, 0.7 + rnd() * 0.4); L.glass ? ge.fillRect(x + 1, y + 3, cw - 2, ch - 6) : ge.fillRect(x + cw * 0.22, y + ch * 0.2, cw * 0.56, ch * 0.66); }
  }
  if (L.band) { g.fillStyle = L.band; for (let fy = 0; fy < 8; fy++) g.fillRect(0, fy * ch, S, 4); }
  const map = new THREE.CanvasTexture(c), emis = new THREE.CanvasTexture(e);
  for (const x of [map, emis]) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; }
  t = { map, emis }; texCache.set(key, t); return t;
}
function shade(hex: string, k: number) { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); }

// ---------- car models ----------
// Procedural cars from art/cars3d.py (see src/ui/c3/carfx.ts): front faces +x, lengths in metres, the body
// paint is the material named 'paint'. paint: 'mat' means the game re-tints it; null keeps the livery.
const CARS: Record<string, { file: string; len: number; paint: 'mat' | null }> = {
  sedan: { file: 'rc_sedan', len: 4.85, paint: 'mat' }, suv: { file: 'rc_suv', len: 4.7, paint: 'mat' }, lux: { file: 'rc_lux', len: 5.15, paint: 'mat' },
  hatch: { file: 'rc_hatch', len: 4.25, paint: 'mat' }, coupe: { file: 'rc_coupe', len: 4.7, paint: 'mat' }, pickup: { file: 'rc_pickup', len: 5.8, paint: 'mat' },
  van: { file: 'rc_van', len: 5.1, paint: 'mat' }, taxi: { file: 'rc_taxi', len: 4.85, paint: null }, police: { file: 'rc_police', len: 4.85, paint: null },
  delivery: { file: 'rc_delivery', len: 6.4, paint: null }, ambulance: { file: 'rc_ambulance', len: 6.4, paint: null },
};
async function loadPacked(url: string): Promise<any> {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const j = await r.json(), bin = atob(j.glb), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new GLTFLoader().parseAsync(u8.buffer, '');
}
function deinter(a: any) {
  const n = a.count, k = a.itemSize, arr = new (a.array.constructor)(n * k);
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) arr[i * k + j] = a.data.array[i * a.data.stride + a.offset + j];
  return new THREE.BufferAttribute(arr, k, a.normalized);
}

// ---------- the module ----------
export class City3D {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); cam: THREE.PerspectiveCamera;
  sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight;
  colliders: { x0: number; z0: number; x1: number; z1: number }[] = [];
  winMats: THREE.MeshStandardMaterial[] = []; lampMat!: THREE.MeshStandardMaterial; poolMat!: THREE.MeshBasicMaterial;
  car: THREE.Object3D | null = null; carWheels: THREE.Object3D[] = [];
  head!: THREE.SpotLight; tail!: THREE.MeshStandardMaterial;
  ai: { o: THREE.Object3D; x: number; z: number; dx: number; dz: number; v: number; seg: number }[] = [];
  st: VehState = newVehState(); playerModel = 'sedan'; carFx: CarFx | null = null;
  camDist = 12; camPos = new THREE.Vector3(); ready = false;
  places: { id: string; name: string; x: number; z: number; ring: THREE.Mesh }[] = [];
  seaMat: THREE.MeshStandardMaterial | null = null; sandMat: THREE.MeshStandardMaterial | null = null;
  map: CityMap; water: { x0: number; x1: number; bridges: number[] } | null;
  base = '';
  constructor(canvas: HTMLCanvasElement, map: CityMap, opts: { base?: string; car?: string; color?: string; traffic?: number; peds?: number } = {}) {
    this.map = map; this.water = map.river || null;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.outputColorSpace = THREE.SRGBColorSpace;
    this.cam = new THREE.PerspectiveCamera(50, 1, 0.5, 2200);
    this.scene.fog = new THREE.Fog('#c9d6e2', 260, 900);
    try { const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (this.scene as any).environmentIntensity = 0.35; pm.dispose(); } catch { /* optional */ }
    this.hemi = new THREE.HemisphereLight('#dbe8ff', '#6d6a60', 0.9); this.scene.add(this.hemi);
    const s = this.sun = new THREE.DirectionalLight('#fff1dc', 2.6); s.castShadow = true; s.shadow.mapSize.set(2048, 2048);
    const sc = s.shadow.camera; sc.left = -110; sc.right = 110; sc.top = 110; sc.bottom = -110; sc.near = 10; sc.far = 600; s.shadow.bias = -0.0004; s.shadow.normalBias = 0.6;
    this.scene.add(s, s.target);
    this.build();
    this.base = opts.base || ''; this.loadCars(opts.car || 'sedan', opts.color || null, opts.traffic ?? 46).then(() => this.loadPeople(['rb_Business_Female_02', 'rb_Business_Female_03', 'rb_Business_Male_01', 'rb_Business_Male_02', 'rb_Business_Male_04', 'rb_Female_Adult_02', 'rb_Female_Adult_05', 'rb_Female_Adult_09', 'rb_Male_Adult_03', 'rb_Male_Adult_08', 'rb_Male_Adult_12'], opts.peds ?? 90)).catch(e => console.warn('3D extras failed', e));
  }
  // ---------- static city ----------
  build() {
    const M = this.map, Gd = M.grid, W = 18 + Gd.cols * Gd.pitch, H = 18 + Gd.rows * Gd.pitch;
    const add = (m: THREE.Object3D) => { this.scene.add(m); return m; };
    // asphalt
    const at = document.createElement('canvas'); at.width = at.height = 256; { const g = at.getContext('2d')!; g.fillStyle = '#44484e'; g.fillRect(0, 0, 256, 256); let r = 99; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
      for (let k = 0; k < 5000; k++) { const v = 50 + Math.floor(rnd() * 40); g.fillStyle = `rgba(${v},${v + 2},${v + 6},0.5)`; g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2); }
      for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(30,32,36,0.09)'; g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, 10 + rnd() * 30, 6 + rnd() * 14, rnd() * 3, 0, 7); g.fill(); } }
    const atex = new THREE.CanvasTexture(at); atex.wrapS = atex.wrapT = THREE.RepeatWrapping; atex.repeat.set(W / 24, H / 24); atex.colorSpace = THREE.SRGBColorSpace; atex.anisotropy = 8;
    const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: atex, roughness: 0.92 }));
    asphalt.rotation.x = -Math.PI / 2; asphalt.position.set(W / 2, 0, H / 2); asphalt.receiveShadow = true; add(asphalt);
    // countryside beyond the map edge, and a skyline of far-off buildings so the city doesn't just stop
    const field = new THREE.Mesh(new THREE.PlaneGeometry(W + 3000, H + 3000), new THREE.MeshStandardMaterial({ color: '#56744a', roughness: 1 }));
    field.rotation.x = -Math.PI / 2; field.position.set(W / 2, -0.6, H / 2); add(field);
    { let r = 4242; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
      const far = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#7d8794', roughness: 0.9 }), 260); let k = 0;
      const col = new THREE.Color();
      for (let t = 0; t < 260; t++) {
        const side = t % 4, u = rnd(), d = 70 + rnd() * 260, w = 18 + rnd() * 30, h = 10 + rnd() * rnd() * 90;
        const x = side === 0 ? -d : side === 1 ? W + d : u * W, z = side === 2 ? -d : side === 3 ? H + d : u * H;
        const mm = new THREE.Matrix4().compose(new THREE.Vector3(x, h / 2, z), new THREE.Quaternion(), new THREE.Vector3(w, h, w * (0.7 + rnd() * 0.6))); far.setMatrixAt(k, mm); far.setColorAt(k, col.setHSL(0.58, 0.08, 0.42 + rnd() * 0.2)); k++;
      }
      add(far); }
    // lane markings: dashed center lines on every road
    const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(3, 0.02, 0.22), new THREE.MeshStandardMaterial({ color: '#e8c560', roughness: 0.6 }), 4000);
    let n = 0; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i <= Gd.cols; i++) for (let z = 0; z < H; z += 7) { const x = i * Gd.pitch + Gd.road / 2; if (this.inRiver(x, z)) continue; m4.compose(new THREE.Vector3(x, 0.02, z + 1.5), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), one); dash.setMatrixAt(n++, m4); }
    for (let j = 0; j <= Gd.rows; j++) for (let x = 0; x < W; x += 7) { const z = j * Gd.pitch + Gd.road / 2; if (this.inRiver(x, z) && !this.water!.bridges.includes(j)) continue; m4.compose(new THREE.Vector3(x + 1.5, 0.02, z), q.identity(), one); dash.setMatrixAt(n++, m4); }
    dash.count = n; add(dash);
    const zeb = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.02, 3.2), new THREE.MeshStandardMaterial({ color: '#e9e7e0', roughness: 0.7 }), 9000); let zn = 0;
    for (let i = 0; i <= Gd.cols; i++) for (let j = 0; j <= Gd.rows; j++) {
      const ix = i * Gd.pitch + Gd.road / 2, iz = j * Gd.pitch + Gd.road / 2;
      if (this.inRiver(ix, iz)) continue;
      for (const [ox, oz, rot] of [[0, -Gd.road / 2 - 2, 0], [0, Gd.road / 2 + 2, 0], [-Gd.road / 2 - 2, 0, 1], [Gd.road / 2 + 2, 0, 1]] as [number, number, number][])
        for (let k = -6; k <= 6; k++) { if (zn >= 9000) break; const along = k * 1.25; m4.compose(new THREE.Vector3(ix + ox + (rot ? 0 : along), 0.03, iz + oz + (rot ? along : 0)), rot ? q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2) : q.identity(), one); zeb.setMatrixAt(zn++, m4); }
    }
    zeb.count = zn; add(zeb);
    // block plates: sidewalk, park grass, plaza
    const walk = new THREE.MeshStandardMaterial({ color: '#b9b6ae', roughness: 0.9 }), grass = new THREE.MeshStandardMaterial({ color: '#5f8a4c', roughness: 1 }), plaza = new THREE.MeshStandardMaterial({ color: '#d2cbbb', roughness: 0.9 });
    const curb = (x0: number, z0: number, w: number, d: number, mat: THREE.Material, h = 0.18) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x0 + w / 2, h / 2, z0 + d / 2); m.receiveShadow = true; add(m); return m; };
    const trees: [number, number, number][] = [];
    const lamps: [number, number][] = [];
    for (const b of M.blocks) {
      const x0 = Gd.road + b.i * Gd.pitch, z0 = Gd.road + b.j * Gd.pitch, B = Gd.block;
      if (b.kind === 'water') {
        // open water grows over the roads between water blocks and past the map edge, like the 2D map
        const wet = (i: number, j: number) => i < 0 || j < 0 || i >= Gd.cols || j >= Gd.rows || M.blocks.some(o => o.i === i && o.j === j && o.kind === 'water');
        const ext = (i: number, j: number) => (wet(i, j) ? (i < 0 || j < 0 || i >= Gd.cols || j >= Gd.rows ? 400 : Gd.road) : 0);
        // never flood a road row that carries a bridge
        const br = (row: number) => !!this.water && this.water.bridges.includes(row) && x0 + B > this.water.x0 && x0 < this.water.x1;
        const r = [x0 - ext(b.i - 1, b.j), z0 - (br(b.j) ? 0 : ext(b.i, b.j - 1)), x0 + B + ext(b.i + 1, b.j), z0 + B + (br(b.j + 1) ? 0 : ext(b.i, b.j + 1))];
        const wm = new THREE.Mesh(new THREE.PlaneGeometry(r[2] - r[0], r[3] - r[1]), this.seaMat ||= new THREE.MeshStandardMaterial({ color: '#2f5f7a', roughness: 0.15, metalness: 0.1 }));
        wm.rotation.x = -Math.PI / 2; wm.position.set((r[0] + r[2]) / 2, 0.1, (r[1] + r[3]) / 2); wm.receiveShadow = true; add(wm);
        this.colliders.push({ x0: r[0] + 1, z0: r[1] + 1, x1: r[2] - 1, z1: r[3] - 1 });
        continue;
      }
      for (const [cx, cz] of [[x0 - 2, z0 - 2], [x0 + B + 2, z0 - 2], [x0 - 2, z0 + B + 2], [x0 + B + 2, z0 + B + 2], [x0 + B / 2, z0 - 2], [x0 + B / 2, z0 + B + 2], [x0 - 2, z0 + B / 2], [x0 + B + 2, z0 + B / 2]]) lamps.push([cx, cz]);
      if (b.kind === 'park') {
        curb(x0, z0, B, B, walk); const g = new THREE.Mesh(new THREE.BoxGeometry(B - 6, 0.25, B - 6), grass); g.position.set(x0 + B / 2, 0.2, z0 + B / 2); g.receiveShadow = true; add(g);
        let r = b.i * 31 + b.j * 17; const rnd = () => ((r = (r * 16807 + 11) % 2147483647) / 2147483647);
        const mon = (b as any).monument || ((b as any).name === 'The Monument' ? 'obelisk' : null);
        for (let k = 0; k < (b.trees || 8); k++) { const tx = x0 + 6 + rnd() * (B - 12), tz = z0 + 6 + rnd() * (B - 12); if (mon && Math.hypot(tx - x0 - B / 2, tz - z0 - B / 2) < 18) continue; trees.push([tx, tz, 0.8 + rnd() * 0.5]); }
        if (mon) this.landmark(mon, x0 + B / 2, z0 + B / 2);
        continue;
      }
      curb(x0, z0, B, B, b.kind === 'plaza' ? plaza : (b.kind as string) === 'beach' ? (this.sandMat ||= new THREE.MeshStandardMaterial({ color: '#e3d3a4', roughness: 1 })) : walk);
      if ((b.kind as string) === 'beach' && (b as any).monument) this.landmark((b as any).monument, x0 + B / 2, z0 + B / 2);
      if (b.kind !== 'lots' || !b.lots) continue;
      b.lots.forEach((id, k) => {
        if (!id) return;
        let lx: number, lz: number, lw: number, ld: number;
        if (b.wide) { lx = x0; lz = z0 + k * B / 2; lw = B; ld = B / 2; } else { lx = x0 + (k % 2) * B / 2; lz = z0 + Math.floor(k / 2) * B / 2; lw = B / 2; ld = B / 2; }
        // street trees along the outer edges of each lot
        trees.push([lx + 3, lz + 3, 0.55], [lx + lw - 3, lz + ld - 3, 0.55]);
        this.building(id, lx, lz, lw, ld, b.i * 7 + b.j * 3 + k);
      });
    }
    for (const mg of M.megas) {
      const x0 = Gd.road + mg.i0 * Gd.pitch, z0 = Gd.road + mg.j0 * Gd.pitch, x1 = mg.i1 * Gd.pitch + Gd.pitch, z1 = mg.j1 * Gd.pitch + Gd.pitch;
      curb(x0, z0, x1 - x0, z1 - z0, mg.ground === 'park' ? grass : plaza);
      if (mg.model === 'pentagon') this.pentagon((x0 + x1) / 2, (z0 + z1) / 2, Math.min(x1 - x0, z1 - z0) * 0.42);
      else this.capitol((x0 + x1) / 2, (z0 + z1) / 2);
    }
    // river and bridges
    if (this.water) {
      const w = this.water, wm = new THREE.MeshStandardMaterial({ color: '#2f5f7a', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.92 });
      const r = new THREE.Mesh(new THREE.PlaneGeometry(w.x1 - w.x0, H + 400), wm); r.rotation.x = -Math.PI / 2; r.position.set((w.x0 + w.x1) / 2, 0.05, H / 2); add(r);
      const bank = new THREE.MeshStandardMaterial({ color: '#8a8c86' });
      for (const x of [w.x0, w.x1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1.2, H + 400), bank); m.position.set(x, 0.3, H / 2); add(m); }
      const deck = new THREE.MeshStandardMaterial({ color: '#4a4e54', roughness: 0.9 }), rail = new THREE.MeshStandardMaterial({ color: '#d8d4ca' });
      for (const j of w.bridges) {
        const z = j * Gd.pitch; const d = new THREE.Mesh(new THREE.BoxGeometry(w.x1 - w.x0 + 4, 0.6, Gd.road), deck); d.position.set((w.x0 + w.x1) / 2, 0.1, z + Gd.road / 2); d.receiveShadow = true; add(d);
        for (const zz of [z + 0.3, z + Gd.road - 0.3]) { const rl = new THREE.Mesh(new THREE.BoxGeometry(w.x1 - w.x0 + 4, 1.1, 0.35), rail); rl.position.set((w.x0 + w.x1) / 2, 0.75, zz); rl.castShadow = true; add(rl); }
        for (let k = 1; k < 4; k++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 6, 10), rail); p.position.set(w.x0 + (w.x1 - w.x0) * k / 4, -2.6, z + Gd.road / 2); add(p); }
      }
    }
    // trees (instanced): trunk + two-lobe crown
    const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.32, 3, 6), new THREE.MeshStandardMaterial({ color: '#5a4535' }), trees.length);
    const cr = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.4, 1), new THREE.MeshStandardMaterial({ color: '#4f7a3e', roughness: 1, flatShading: true }), trees.length * 2);
    trees.forEach(([x, z, s], k) => {
      m4.compose(new THREE.Vector3(x, 1.5 * s + 0.2, z), q.identity(), new THREE.Vector3(s, s, s)); tr.setMatrixAt(k, m4);
      m4.compose(new THREE.Vector3(x, 3.9 * s + 0.2, z), q.setFromEuler(new THREE.Euler(0, k, 0)), new THREE.Vector3(s, s * 0.9, s)); cr.setMatrixAt(k * 2, m4);
      m4.compose(new THREE.Vector3(x + 0.8 * s, 5.0 * s + 0.2, z + 0.4 * s), q.identity(), new THREE.Vector3(s * 0.7, s * 0.65, s * 0.7)); cr.setMatrixAt(k * 2 + 1, m4);
      cr.setColorAt(k * 2, new THREE.Color().setHSL(0.27 + (k % 5) * 0.012, 0.38, 0.33 + (k % 3) * 0.03)); cr.setColorAt(k * 2 + 1, new THREE.Color().setHSL(0.26, 0.36, 0.38));
      this.colliders.push({ x0: x - 0.5, z0: z - 0.5, x1: x + 0.5, z1: z + 0.5 });
    });
    tr.castShadow = cr.castShadow = true; add(tr); add(cr);
    // street lights: pole + glowing head (lit at night by emissive)
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.12, 6.5, 6), new THREE.MeshStandardMaterial({ color: '#2d3136', metalness: 0.6, roughness: 0.4 }), lamps.length);
    this.lampMat = new THREE.MeshStandardMaterial({ color: '#f2efe6', emissive: '#ffcf8a', emissiveIntensity: 0 });
    const headM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.22, 0.45), this.lampMat, lamps.length);
    lamps.forEach(([x, z], k) => { m4.compose(new THREE.Vector3(x, 3.25, z), q.identity(), one); pole.setMatrixAt(k, m4); m4.compose(new THREE.Vector3(x, 6.5, z), q.identity(), one); headM.setMatrixAt(k, m4); });
    pole.castShadow = true; add(pole); add(headM);
    // warm light pools on the ground under each lamp (additive, faded in at night)
    const pc = document.createElement('canvas'); pc.width = pc.height = 128; const pg = pc.getContext('2d')!;
    const gr = pg.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,200,130,1)'); gr.addColorStop(0.45, 'rgba(255,180,110,0.45)'); gr.addColorStop(1, 'rgba(255,170,100,0)');
    pg.fillStyle = gr; pg.fillRect(0, 0, 128, 128);
    this.poolMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pc), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(16, 16).rotateX(-Math.PI / 2), this.poolMat, lamps.length);
    lamps.forEach(([x, z], k) => { m4.compose(new THREE.Vector3(x, 0.22, z), q.identity(), one); pool.setMatrixAt(k, m4); });
    pool.renderOrder = 2; add(pool);
    // place markers
    for (const p of M.places) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.8, 40), new THREE.MeshBasicMaterial({ color: '#c9a23a', transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, 0.25, p.y); add(ring); this.places.push({ id: p.id, name: p.name, x: p.x, z: p.y, ring });
    }
  }
  inRiver(x: number, z: number) { const w = this.water; if (!w || x < w.x0 || x > w.x1) return false; const Gd = this.map.grid; const j = Math.floor(z / Gd.pitch); return !(w.bridges.includes(j) && z - j * Gd.pitch < Gd.road); }
  // ---------- tire marks: a ring buffer of dark quads behind the rear wheels ----------
  skids: THREE.InstancedMesh | null = null; skidN = 0; skidLast = { x: 0, z: 0 };
  skid(x: number, z: number, h: number) {
    if (Math.hypot(x - this.skidLast.x, z - this.skidLast.z) < 0.45) return; this.skidLast = { x, z };
    if (!this.skids) { this.skids = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.6, 0.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#111214', transparent: true, opacity: 0.55, depthWrite: false }), 600); this.skids.count = 0; this.skids.renderOrder = 1; this.scene.add(this.skids); }
    const fx = Math.cos(h), fz = Math.sin(h), m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -h);
    for (const side of [-0.8, 0.8]) {
      const px = x - fx * 1.5 - fz * side, pz = z - fz * 1.5 + fx * side;
      m.compose(new THREE.Vector3(px, this.st.y + 0.07, pz), q, new THREE.Vector3(1, 1, 1));
      this.skids.setMatrixAt(this.skidN % 600, m); this.skidN++;
    }
    this.skids.count = Math.min(600, this.skidN); this.skids.instanceMatrix.needsUpdate = true;
  }
  // ---------- landmarks ----------
  landmark(id: string, cx: number, cz: number) {
    const add = (g: THREE.BufferGeometry, color: string, x: number, y: number, z: number, opt: any = {}) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...opt })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; this.scene.add(m); return m; };
    const block = (r: number) => this.colliders.push({ x0: cx - r, z0: cz - r, x1: cx + r, z1: cz + r });
    if (id === 'obelisk') { add(new THREE.BoxGeometry(7, 2, 7), '#d8d2c4', cx, 1, cz); add(new THREE.CylinderGeometry(2.2, 3.4, 140, 4).rotateY(Math.PI / 4), '#ece6d8', cx, 71, cz); add(new THREE.ConeGeometry(2.3, 7, 4).rotateY(Math.PI / 4), '#ece6d8', cx, 144.5, cz); block(4); }
    else if (id === 'obs_tower') { add(new THREE.CylinderGeometry(1.2, 3.2, 150, 8), '#e9e6df', cx, 75, cz); add(new THREE.CylinderGeometry(15, 7, 6, 24), '#f0eee8', cx, 150, cz); add(new THREE.CylinderGeometry(4, 15, 3, 24), '#d9a441', cx, 154.5, cz, { metalness: 0.3 }); add(new THREE.CylinderGeometry(0.3, 0.3, 18, 6), '#c9c9c9', cx, 165, cz); block(4); }
    else if (id === 'rocket') { add(new THREE.CylinderGeometry(3, 3, 85, 16), '#f2f2ee', cx, 44, cz); add(new THREE.ConeGeometry(3, 12, 16), '#e9e6df', cx, 92.5, cz); for (const a of [0, 1, 2, 3]) add(new THREE.CylinderGeometry(1.4, 1.4, 30, 10), '#f2f2ee', cx + Math.cos(a * Math.PI / 2) * 4.6, 16, cz + Math.sin(a * Math.PI / 2) * 4.6); add(new THREE.CylinderGeometry(3.05, 3.05, 6, 16), '#1d1f23', cx, 60, cz); block(7); }
    else if (id === 'pier' || id === 'marina') {
      add(new THREE.BoxGeometry(id === 'pier' ? 8 : 50, 0.8, id === 'pier' ? 60 : 10), '#8b6b4a', cx, 0.6, cz);
      if (id === 'marina') for (let k = 0; k < 6; k++) { const bx = cx - 20 + k * 8; add(new THREE.BoxGeometry(2.6, 1.2, 8), '#f4f2ec', bx, 0.9, cz + 9); add(new THREE.CylinderGeometry(0.08, 0.08, 9, 4), '#d0d0d0', bx, 5.5, cz + 9); }
      else add(new THREE.CylinderGeometry(9, 9, 1.2, 24, 1, true), '#c0392b', cx, 14, cz - 20);
    }
  }
  corMats = new Map<string, THREE.MeshStandardMaterial>();
  corMat(c: string) { let m = this.corMats.get(c); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }); this.corMats.set(c, m); } return m; }
  building(id: string, x: number, z: number, w: number, d: number, seed: number) {
    if (id === 'state_capitol') { this.capitol(x + w / 2, z + d / 2); return; }
    const L = lookFor(id), dim = this.map.dims[id] || this.map.dims[id.replace(/_w$/, '')];
    const set = 3.5; let bw = w - set * 2, bd = d - set * 2;
    if (dim && /_w$/.test(id)) bw = Math.min(bw, d - set * 2);
    let h = dim ? Math.max(6, dim.top * 0.55) : 20;
    if (id === 'retail') h = 7 + (seed % 3) * 1.5; if (id.startsWith('rowhouses') || id === 'brownstones') h = 11 + (seed % 3);
    const bx = x + set + bw / 2, bz = z + set + bd / 2;
    const parts: [number, number, number, number, number][] = []; // cx, cz, w, d, h
    if (id.startsWith('rowhouses') || id === 'brownstones') { const n = 4; for (let k = 0; k < n; k++) parts.push([bx - bw / 2 + bw / n * (k + 0.5), bz, bw / n - 0.2, bd, h + ((seed + k) % 3) * 0.8]); }
    else if (L.glass && h > 45) { parts.push([bx, bz, bw, bd, h * 0.62], [bx, bz, bw * 0.78, bd * 0.78, h * 0.86], [bx, bz, bw * 0.56, bd * 0.56, h]); }
    else parts.push([bx, bz, bw, bd, h]);
    parts.forEach(([cx, cz, pw, pd, ph], k) => {
      const LL = id.startsWith('rowhouses') ? { ...L, wall: ROW_COLORS[(seed + k) % ROW_COLORS.length] } : L;
      const t = facade(LL, id.startsWith('rowhouses') ? (seed + k) % 4 : seed % 3);
      const wallM = new THREE.MeshStandardMaterial({ map: t.map, emissiveMap: t.emis, emissive: '#ffffff', emissiveIntensity: 0, roughness: L.glass ? 0.25 : 0.85, metalness: L.glass ? 0.35 : 0, envMapIntensity: 0.8 });
      this.winMats.push(wallM);
      const g = new THREE.BoxGeometry(pw, ph, pd);
      // tile the facade by real size: one texture covers 8 bays x 8 floors
      const uv = g.attributes.uv as THREE.BufferAttribute, nrm = g.attributes.normal as THREE.BufferAttribute;
      for (let v = 0; v < uv.count; v++) { const nx = Math.abs(nrm.getX(v)), ny = Math.abs(nrm.getY(v)); const span = nx > 0.5 ? pd : pw; if (ny > 0.5) { uv.setXY(v, 0, 0); continue; } uv.setXY(v, uv.getX(v) * span / (LL.bay * 8), uv.getY(v) * ph / (LL.floor * 8)); }
      const roof = new THREE.MeshStandardMaterial({ color: L.roof, roughness: 0.95 });
      const m = new THREE.Mesh(g, [wallM, wallM, roof, roof, wallM, wallM]); m.position.set(cx, ph / 2 + 0.18, cz); m.castShadow = m.receiveShadow = true; this.scene.add(m);
      // cornice on top and a darker storefront plinth at street level give each block a silhouette
      const cor = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.7, 0.7, pd + 0.7), this.corMat(L.band || L.roof)); cor.position.set(cx, ph + 0.5, cz); cor.castShadow = true; this.scene.add(cor);
      if (!L.glass && ph > 8) { const pl = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.3, 4.2, pd + 0.3), this.corMat(shade(L.wall, 0.55))); pl.position.set(cx, 2.3, cz); pl.receiveShadow = true; this.scene.add(pl); }
      // roof parapet and a mechanical box for texture on top
      if (ph > 15) { const box = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.3, 2.4, pd * 0.25), new THREE.MeshStandardMaterial({ color: '#8f9398' })); box.position.set(cx + pw * 0.15, ph + 1.4, cz - pd * 0.1); box.castShadow = true; this.scene.add(box); }
    });
    if (L.awning) { const a = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.6, 0.25, 1.8), new THREE.MeshStandardMaterial({ color: ['#2f6f5e', '#8e2f2a', '#2f4f7a', '#b07a2a'][seed % 4] })); a.position.set(bx, 3.4, z + set - 0.6); a.rotation.x = 0.25; a.castShadow = true; this.scene.add(a); }
    this.colliders.push({ x0: x + set - 0.3, z0: z + set - 0.3, x1: x + set + bw + 0.3, z1: z + set + bd + 0.3 });
  }
  pentagon(cx: number, cz: number, R: number) {
    const shape = new THREE.Shape(), hole = new THREE.Path();
    for (let k = 0; k <= 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2; const p = [Math.cos(a) * R, Math.sin(a) * R], ph = [Math.cos(a) * R * 0.45, Math.sin(a) * R * 0.45]; k ? shape.lineTo(p[0], p[1]) : shape.moveTo(p[0], p[1]); k ? hole.lineTo(ph[0], ph[1]) : hole.moveTo(ph[0], ph[1]); }
    shape.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(shape, { depth: 22, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#c9c2b2', roughness: 0.9 })); m.position.set(cx, 0.18, cz); m.castShadow = m.receiveShadow = true; this.scene.add(m);
    this.colliders.push({ x0: cx - R * 0.95, z0: cz - R * 0.95, x1: cx + R * 0.95, z1: cz + R * 0.95 });
  }
  capitol(cx: number, cz: number) {
    const white = new THREE.MeshStandardMaterial({ color: '#efeadf', roughness: 0.7 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(110, 22, 38), white); body.position.set(cx, 11, cz);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(14, 15, 18, 32), white); drum.position.set(cx, 31, cz);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), white); dome.position.set(cx, 40, cz);
    const lan = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.4, 8, 12), white); lan.position.set(cx, 57, cz);
    for (const m of [body, drum, dome, lan]) { m.castShadow = m.receiveShadow = true; this.scene.add(m); }
    this.colliders.push({ x0: cx - 56, z0: cz - 20, x1: cx + 56, z1: cz + 20 });
  }
  // ---------- cars ----------
  // Car prototypes: one loaded model per file, prepared once (shared materials, AI level of detail, wheels).
  protos = new Map<string, THREE.Object3D>();
  async proto(model: string) {
    const def = CARS[model] || CARS.sedan; let p = this.protos.get(def.file);
    if (!p) {
      const g = await loadPacked(this.base + def.file + '.json'); p = g.scene as THREE.Object3D;
      if (!this.protos.has(def.file)) { prepareCar(p, def.file, this.renderer); this.protos.set(def.file, p); } else p = this.protos.get(def.file)!;
    }
    return p!;
  }
  /** A car for the scene: AI level of detail by default (wheels drawn instanced), full = the player's car with live wheels and lamps. */
  makeCar(model: string, color: string | null, full = false) {
    const def = CARS[model] || CARS.sedan, src = this.protos.get(def.file)!;
    const w = cloneCar(src, def.paint ? color : null, full);   // these cars face +x, which is heading 0
    if (!this.carFx) this.carFx = new CarFx(this.scene);
    this.carFx.track(w); return w;
  }
  beam: THREE.Mesh | null = null;
  async setPlayerCar(model: string, color: string | null) {
    await this.proto(model);
    if (this.car) this.scene.remove(this.car);
    this.playerModel = CARS[model] ? model : 'sedan';
    this.car = this.makeCar(model, color, true); this.scene.add(this.car);
    const len = (this.car.userData.car?.len || 4.8) / 2;
    this.head = new THREE.SpotLight('#fff2d6', 0, 70, 0.45, 0.55, 1.2); this.head.position.set(len - 0.2, 0.8, 0); this.head.target.position.set(len + 22, -1.5, 0); this.car.add(this.head, this.head.target);
    // a soft pool of headlight on the road ahead (additive, only at night)
    if (!this.beam) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d')!;
      const gr = g.createRadialGradient(64, 128, 4, 64, 128, 128); gr.addColorStop(0, 'rgba(255,240,215,0.9)'); gr.addColorStop(0.5, 'rgba(255,236,205,0.35)'); gr.addColorStop(1, 'rgba(255,236,205,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      this.beam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      this.beam.renderOrder = 2;
    }
    this.beam.scale.set(16, 1, 7.5); this.beam.position.set(len + 8, 0.06, 0); this.car.add(this.beam);
    this.car.position.set(this.st.x, this.st.y, this.st.z); this.car.rotation.set(0, -this.st.h, 0, 'YZX');
  }
  async loadCars(model: string, color: string | null, n = 46) {
    // a simple stand-in car so you can drive the moment the street appears
    const ph = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.1, 1.9), new THREE.MeshStandardMaterial({ color: color || '#2f4a6b', roughness: 0.5 }));
    body.position.y = 0.75; const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 1.7), new THREE.MeshStandardMaterial({ color: '#2a3440', roughness: 0.3 })); cab.position.set(-0.2, 1.65, 0);
    ph.add(body, cab); this.car = ph; this.scene.add(ph); this.ready = true;
    try { await this.setPlayerCar(model, color); } catch (e) { console.warn('car model failed', e); }
    const mix = ['sedan', 'sedan', 'suv', 'hatch', 'taxi', 'van', 'pickup', 'sedan', 'suv', 'lux', 'delivery', 'police', 'coupe', 'ambulance'];
    const ok: string[] = [];
    await Promise.all([...new Set(mix)].map(async m => { try { await this.proto(m); ok.push(m); } catch (e) { console.warn('traffic model failed', m, e); } }));
    if (!ok.length) return;
    const tint = ['#a33b32', '#d9d6cf', '#1d1f23', '#8a9099', '#2f5d50', '#3d5677', '#c46a3c', '#e9e6df', '#2f4a6b', '#7a2230', '#5c6670', '#f1efe9'];
    for (let k = 0; k < n; k++) {
      let m = mix[k % mix.length]; if (!ok.includes(m)) m = ok[k % ok.length];
      const o = this.makeCar(m, CARS[m].paint != null ? tint[(k * 7) % tint.length] : null); this.scene.add(o);
      const a = { o, x: 0, z: 0, dx: 1, dz: 0, v: 8 + (k % 5) * 1.5, seg: 0 }; this.spawnAI(a, k); this.ai.push(a);
    }
  }
  spawnAI(a: any, k: number) {
    const Gd = this.map.grid; let r = k * 9301 + 49297; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (let t = 0; t < 20; t++) {
      const vert = rnd() < 0.5, line = Math.floor(rnd() * ((vert ? Gd.cols : Gd.rows) + 1)), along = rnd() * (vert ? Gd.rows : Gd.cols) * Gd.pitch;
      const dir = rnd() < 0.5 ? 1 : -1, c = line * Gd.pitch + Gd.road / 2, off = 2.6 * dir;
      a.dx = vert ? 0 : dir; a.dz = vert ? dir : 0; a.x = vert ? c - off : along; a.z = vert ? along : c + off;
      if (!this.inRiver(a.x, a.z)) return;
    }
  }
  stepAI(dt: number) {
    const Gd = this.map.grid, W = 18 + Gd.cols * Gd.pitch, H = 18 + Gd.rows * Gd.pitch;
    for (const a of this.ai) {
      // slow down behind the player or another car in the same lane
      let v = a.v; const ahead = (x: number, z: number) => { const rx = x - a.x, rz = z - a.z, along = rx * a.dx + rz * a.dz, side = Math.abs(rx * a.dz - rz * a.dx); return along > 0 && along < 9 && side < 2; };
      if (ahead(this.st.x, this.st.z)) v = 0; else for (const b of this.ai) if (b !== a && ahead(b.x, b.z)) { v = Math.min(v, 0.5 * b.v); break; }
      const px = a.x, pz = a.z; a.x += a.dx * v * dt; a.z += a.dz * v * dt;
      // at an intersection center line crossing, maybe turn right/left/straight
      const cross = (p0: number, p1: number) => { const c0 = Math.floor((p0 - Gd.road / 2) / Gd.pitch), c1 = Math.floor((p1 - Gd.road / 2) / Gd.pitch); return c0 !== c1 ? Math.max(c0, c1) * Gd.pitch + Gd.road / 2 : null; };
      const cx = a.dx ? cross(px, a.x) : null, cz = a.dz ? cross(pz, a.z) : null;
      if ((cx != null || cz != null) && Math.random() < 0.35) {
        const turnR = Math.random() < 0.5; const ndx = turnR ? -a.dz : a.dz, ndz = turnR ? a.dx : -a.dx;
        const lineX = cx != null ? cx : Math.round((a.x - Gd.road / 2) / Gd.pitch) * Gd.pitch + Gd.road / 2, lineZ = cz != null ? cz : Math.round((a.z - Gd.road / 2) / Gd.pitch) * Gd.pitch + Gd.road / 2;
        a.dx = ndx; a.dz = ndz; if (a.dx) a.z = lineZ + 2.6 * a.dx; else a.x = lineX - 2.6 * a.dz;
      }
      if (a.x < 5 || a.z < 5 || a.x > W - 5 || a.z > H - 5 || this.inRiver(a.x, a.z)) { a.dx = -a.dx; a.dz = -a.dz; if (a.dx) a.z += -5.2 * Math.sign(a.dx) * -1; else a.x -= -5.2 * Math.sign(a.dz) * -1; }
      a.o.position.set(a.x, 0.02, a.z); a.o.rotation.y = -Math.atan2(a.dz, a.dx);
    }
  }
  // ---------- player car: physics in c3/vehicle.ts ----------
  /** Deepest contact of a circle (one of the car's three) with buildings, the river, the city edge or AI cars. */
  carContact(x: number, z: number, R: number) {
    let best: { nx: number; nz: number; d: number } | null = null;
    const take = (nx: number, nz: number, d: number) => { if (d > 0 && (!best || d > best.d)) best = { nx, nz, d }; };
    for (const c of this.colliders) {
      if (x + R < c.x0 || x - R > c.x1 || z + R < c.z0 || z - R > c.z1) continue;
      const qx = Math.max(c.x0, Math.min(c.x1, x)), qz = Math.max(c.z0, Math.min(c.z1, z)), dx = x - qx, dz = z - qz, dd = Math.hypot(dx, dz);
      if (dd > 1e-6) { if (dd < R) take(dx / dd, dz / dd, R - dd); }
      else { const pl = x - c.x0, pr = c.x1 - x, pt = z - c.z0, pb = c.z1 - z, m = Math.min(pl, pr, pt, pb);
        if (m === pl) take(-1, 0, pl + R); else if (m === pr) take(1, 0, pr + R); else if (m === pt) take(0, -1, pt + R); else take(0, 1, pb + R); }
    }
    const w = this.water;
    if (w && x + R > w.x0 && x - R < w.x1) {
      const Gd = this.map.grid, j = Math.floor(z / Gd.pitch), z0 = j * Gd.pitch, z1 = z0 + Gd.road;
      if (w.bridges.includes(j) && z >= z0 && z <= z1) { if (x > w.x0 && x < w.x1) { take(0, 1, z0 - (z - R)); take(0, -1, (z + R) - z1); } }
      else if (x < (w.x0 + w.x1) / 2) take(-1, 0, x + R - w.x0); else take(1, 0, w.x1 - (x - R));
    }
    { const Gd = this.map.grid, W = 18 + Gd.cols * Gd.pitch, H = 18 + Gd.rows * Gd.pitch; take(1, 0, R + 1 - x); take(-1, 0, x + R - (W - 1)); take(0, 1, R + 1 - z); take(0, -1, z + R - (H - 1)); }
    for (const a of this.ai) {
      const o = a.o as THREE.Object3D; if (!o || !o.visible) continue;
      const ax = o.position.x, az = o.position.z; if (Math.abs(ax - x) > 6 || Math.abs(az - z) > 6) continue;
      const hh = -o.rotation.y, half = ((o.userData.car?.len || 4.8) / 2) - 0.95;
      for (const f of [half, 0, -half]) {
        const cx = ax + Math.cos(hh) * f, cz = az + Math.sin(hh) * f, dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
        if (d < R + 0.95 && d > 1e-4) take(dx / d, dz / d, R + 0.95 - d);
      }
    }
    return best as { nx: number; nz: number; d: number } | null;
  }
  drive(dt: number, k: { up: boolean; down: boolean; left: boolean; right: boolean; brake: boolean }, top = 22, acc = 8.5) {
    const s = this.st, sp = specFor(this.playerModel, top, acc), net = (this as any).net;
    const world: DriveWorld = { contact: (x, z, R) => this.carContact(x, z, R) };
    if (net && net.surfaceAt) world.surface = (x, z, y) => { const r = net.surfaceAt(x, z, y); return r ? r.y : null; };
    stepVehicle(s, sp, k, dt, world);
    // pedestrians step aside; the car slows instead of mowing them down
    for (const p of this.peds) { if (!p.on) continue; const q = p.o.position, dx = s.x - q.x, dz = s.z - q.z, d = Math.hypot(dx, dz); if (d < 2.4 && d > 0.01) { s.x = q.x + dx / d * 2.4; s.z = q.z + dz / d * 2.4; s.vx *= 0.5; s.vz *= 0.5; p.pause = Math.max(p.pause, 1.5); p.walk.weight = 0; p.idle.weight = 1; } }
    const fx = Math.cos(s.h), fz = Math.sin(s.h), vlat = -s.vx * fz + s.vz * fx;
    if (Math.abs(vlat) > 2.4 || (s.slip > 0.25 && s.speed > 0.5) || (s.hb > 0.6 && s.speed > 4)) this.skid(s.x, s.z, s.h);
    const car = this.car; if (!car) return;
    car.position.set(s.x, s.y, s.z); car.rotation.set(0, -s.h, s.grade, 'YZX');
    const u = car.userData, body = u.body as THREE.Object3D | null;
    if (body) { body.rotation.z = s.pitch; body.rotation.x = s.roll; body.position.y = u.body.userData.y0 + s.bob; }
    if (u.wheels) for (const w of u.wheels as THREE.Object3D[]) { w.rotation.y = w.userData.front ? -s.steer : 0; w.rotation.z = -(w.userData.front ? s.spinF : s.spinR); }
    if (u.tail) (u.tail as THREE.MeshStandardMaterial).emissiveIntensity = s.braking ? 1.7 : 0.35 + this.night() * 0.9;
  }
  night() { const h = this.lastHour < 0 ? 12 : this.lastHour; return Math.max(0, Math.min(1, h < 6 || h > 19.5 ? 1 : h > 17.5 ? (h - 17.5) / 2 : h < 7 ? (7 - h) : 0)); }
  // ---------- frame ----------
  wx = 0; // 0 clear .. 1 storm: greys the sky and dims the sun
  setHour(h: number) {
    const day = h >= 6.5 && h <= 18.5, t = (h - 6) / 13, el = Math.sin(Math.max(0.05, Math.min(0.95, t)) * Math.PI);
    const night = h < 6 || h > 19.5 ? 1 : h > 17.5 ? (h - 17.5) / 2 : h < 7 ? (7 - h) : 0;
    const dusk = Math.max(0, 1 - Math.abs(h - 18.3) / 1.4) + Math.max(0, 1 - Math.abs(h - 6.6) / 1.1);
    this.sun.intensity = (2.8 * el * (1 - night) + 0.05) * (1 - this.wx * 0.75); this.sun.color.set(dusk > 0.2 ? '#ffb27a' : '#fff1dc');
    this.hemi.intensity = 0.8 + 0.2 * (1 - night); this.hemi.color.set(night > 0.5 ? '#7d93d6' : '#dbe8ff');
    const sky = new THREE.Color(night > 0.5 ? '#0e1730' : '#bcd3ea').lerp(new THREE.Color('#f0a070'), Math.min(0.6, dusk * 0.6));
    if (this.wx > 0) sky.lerp(new THREE.Color(night > 0.5 ? '#1a2230' : '#8d97a3'), this.wx * 0.8);
    this.scene.background = sky; (this.scene.fog as THREE.Fog).color.copy(sky);
    this.renderer.toneMappingExposure = 1.05 + night * 0.1;
    for (const m of this.winMats) m.emissiveIntensity = night * 1.4;
    this.lampMat.emissiveIntensity = night * 3; this.poolMat.opacity = night * 0.75; if (this.head) this.head.intensity = night * 60;
    (this as any).sunAz = (t - 0.5) * 2.2;
  }
  frame(dt: number, keys: any, hour: number) { this.update(dt, keys); this.render(dt, hour); }
  update(dt: number, keys: any) { if (this.ready) { this.drive(dt, keys); this.stepAI(dt); } this.stepPeds(dt); }
  target: THREE.Mesh | null = null; lastHour = -9; lastWx = -1;
  setTarget(x: number | null, z = 0) {
    if (x == null) { if (this.target) this.target.visible = false; return; }
    if (!this.target) { this.target = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 120, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#f0c85a', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide })); this.scene.add(this.target); }
    this.target.visible = true; this.target.position.set(x, 60, z);
  }
  // adaptive quality: weak GPUs step down resolution, then shadows, to stay smooth
  q = { n: 0, sum: 0, level: 0, last: 0 };
  adapt() {
    // frames from a hidden or unfocused window (long gaps) say nothing about the GPU: skip them
    const now = performance.now(), q = this.q, gap = (now - q.last) / 1000; q.last = now;
    if (document.hidden || gap > 0.1 || gap <= 0) return; q.sum += gap; q.n++;
    if (q.n < 45) return; const avg = q.sum / q.n; q.n = 0; q.sum = 0;
    // and climb back up when there is headroom again
    if (avg < 1 / 55 && q.level > 0) { q.level--; if (q.level === 2) this.renderer.setPixelRatio(1); if (q.level === 1) { this.renderer.shadowMap.enabled = true; this.scene.traverse((o: any) => { if (o.material) [].concat(o.material).forEach((m: any) => (m.needsUpdate = true)); }); } if (q.level === 0) this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); this.renderer.domElement.width = 0; return; }
    if (avg > 1 / 32 && q.level < 3) {
      q.level++;
      if (q.level === 1) this.renderer.setPixelRatio(1);
      if (q.level === 2) { this.renderer.shadowMap.enabled = false; this.scene.traverse((o: any) => { if (o.material) [].concat(o.material).forEach((m: any) => (m.needsUpdate = true)); }); }
      if (q.level === 3) this.renderer.setPixelRatio(0.75);
      this.renderer.domElement.width = 0; // force a resize on the next frame
    }
  }
  render(dt: number, hour: number) {
    const cv = this.renderer.domElement, w = cv.clientWidth, hh = cv.clientHeight;
    if (!w || !hh) return;
    this.adapt();
    if (cv.width !== Math.floor(w * this.renderer.getPixelRatio()) || cv.height !== Math.floor(hh * this.renderer.getPixelRatio())) { this.renderer.setSize(w, hh, false); this.cam.aspect = w / hh; this.cam.updateProjectionMatrix(); }
    if (Math.abs(hour - this.lastHour) > 0.02 || this.wx !== this.lastWx) { this.setHour(hour); this.lastHour = hour; this.lastWx = this.wx; }
    const s = this.st; this.followCam(dt);
    if (this.carFx) this.carFx.update(dt, this.night(), this.cam);
    if (this.beam) (this.beam.material as THREE.MeshBasicMaterial).opacity = this.night() * 0.55;
    const az = (this as any).sunAz || 0; this.sun.position.set(s.x + Math.cos(az) * 120, 160, s.z + 90 + Math.sin(az) * 60); this.sun.target.position.set(s.x, 0, s.z);
    const t = performance.now() / 1000; for (const p of this.places) { (p.ring.material as THREE.MeshBasicMaterial).opacity = 0.55 + 0.35 * Math.sin(t * 3); }
    this.renderer.render(this.scene, this.cam);
  }
  // ---------- chase camera: spring follow that swings into turns, eases back with speed, avoids buildings ----------
  camYaw = 0; camLook = new THREE.Vector3(); camClip = 1; camFov = 50;
  followCam(dt: number) {
    const s = this.st, cam = this.cam, snap = this.camPos.lengthSq() === 0;
    const sp = Math.min(1, s.speed / 40), fwdV = s.vx * Math.cos(s.h) + s.vz * Math.sin(s.h);
    // heading the camera trails: the car's nose, swung toward the direction of travel when sliding forward
    let want = s.h; if (fwdV > 3) { const vh = Math.atan2(s.vz, s.vx); let dv = vh - s.h; dv = Math.atan2(Math.sin(dv), Math.cos(dv)); want += dv * 0.6; }
    let d = want - this.camYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    this.camYaw = snap ? want : this.camYaw + d * (1 - Math.exp(-dt * (2.6 + sp * 1.5)));
    const dist = this.camDist * 0.72 + 1.2 + sp * 2.4, hgt = this.camDist * 0.26 + 1.25 + sp * 0.3;
    const px = s.x, pz = s.z, cy = Math.cos(this.camYaw), sy = Math.sin(this.camYaw);
    let dx = -cy * dist, dz = -sy * dist;
    // pull in when a building stands between the car and the camera
    let tmin = 1;
    for (const c of this.colliders) {
      if (Math.max(px, px + dx) < c.x0 - 0.5 || Math.min(px, px + dx) > c.x1 + 0.5 || Math.max(pz, pz + dz) < c.z0 - 0.5 || Math.min(pz, pz + dz) > c.z1 + 0.5) continue;
      let t0 = 0, t1 = 1;
      for (const [p, q, lo, hi] of [[px, dx, c.x0 - 0.5, c.x1 + 0.5], [pz, dz, c.z0 - 0.5, c.z1 + 0.5]]) {
        if (Math.abs(q) < 1e-6) { if (p < lo || p > hi) { t0 = 2; break; } continue; }
        let a = (lo - p) / q, b = (hi - p) / q; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) break;
      }
      if (t0 <= t1 && t0 < tmin) tmin = t0;
    }
    const f = Math.max(0.3, tmin - 0.06);
    this.camClip = snap || f < this.camClip ? f : this.camClip + (f - this.camClip) * (1 - Math.exp(-dt * 1.5));
    dx *= this.camClip; dz *= this.camClip;
    const want3 = new THREE.Vector3(px + dx, s.y + hgt + (1 - this.camClip) * 2.2, pz + dz);
    if (snap) this.camPos.copy(want3); else this.camPos.lerp(want3, 1 - Math.exp(-dt * 9));
    // look a little ahead and into the turn
    const ahead = 3 + Math.min(10, Math.abs(fwdV) * 0.3), turn = Math.max(-3, Math.min(3, s.r * 3.5));
    const look = new THREE.Vector3(s.x + Math.cos(s.h) * ahead - Math.sin(s.h) * turn, s.y + 1.15, s.z + Math.sin(s.h) * ahead + Math.cos(s.h) * turn);
    if (snap) this.camLook.copy(look); else this.camLook.lerp(look, 1 - Math.exp(-dt * 7));
    cam.position.copy(this.camPos);
    if (s.bump > 0) { const b = s.bump * s.bump * 0.18; cam.position.x += (Math.random() - 0.5) * b; cam.position.y += (Math.random() - 0.5) * b; }
    cam.lookAt(this.camLook);
    const fov = 50 + sp * 8; if (Math.abs(fov - this.camFov) > 0.05) { this.camFov = fov; cam.fov = fov; cam.updateProjectionMatrix(); }
  }
  // ---------- pedestrians (Quaternius Ultimate Modular people, CC0) ----------
  peds: { o: THREE.Object3D; mix: THREE.AnimationMixer; walk: THREE.AnimationAction; idle: THREE.AnimationAction; x0: number; z0: number; B: number; t: number; dir: number; v: number; pause: number; on: boolean }[] = [];
  pedBlocks: { i: number; j: number }[] = [];
  async loadPeople(files: string[], n = 70) {
    const protos: { scene: THREE.Object3D; clips: THREE.AnimationClip[] }[] = [];
    await Promise.all(files.map(async f => {
      try {
        const g = await loadPacked(this.base.replace('car3d', 'people3d') + f + '.json');
        // the pack is flat-shaded with split faces: weld and smooth for a softer, less blocky look
        if (!f.startsWith('rb_')) g.scene.traverse((m: any) => { if (m.isSkinnedMesh) { const geo = m.geometry; geo.deleteAttribute('normal'); for (const k of Object.keys(geo.attributes)) { const a: any = geo.attributes[k]; if (a.isInterleavedBufferAttribute) geo.setAttribute(k, deinter(a)); } const w = mergeVertices(geo, 1e-4); w.computeVertexNormals(); m.geometry = w; m.castShadow = true; m.frustumCulled = false; [].concat(m.material).forEach((mt: any) => { mt.flatShading = false; mt.roughness = 0.8; mt.metalness = 0; }); } });
        const h = new THREE.Box3().setFromObject(g.scene).getSize(new THREE.Vector3()).y; g.scene.scale.setScalar(1.72 / h);
        protos.push({ scene: g.scene, clips: g.animations });
      } catch (e) { console.warn('ped model failed', f, e); }
    }));
    if (!protos.length) return;
    const lots = this.pedBlocks = this.map.blocks.filter(b => b.kind === 'lots' || b.kind === 'plaza'), Gd = this.map.grid;
    let r = 777; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < n && lots.length; k++) {
      const P = protos[k % protos.length], o = SkeletonUtils.clone(P.scene); this.scene.add(o);
      const mix = new THREE.AnimationMixer(o), clip = (nm: string) => P.clips.find(c => c.name === nm) || P.clips[0];
      const walk = mix.clipAction(clip('Walk')), idle = mix.clipAction(clip(rnd() < 0.5 ? 'Idle' : 'Idle_Neutral'));
      walk.play(); walk.time = rnd() * 2; idle.play(); idle.weight = 0;
      const b = lots[Math.floor(rnd() * lots.length)];
      this.peds.push({ o, mix, walk, idle, x0: Gd.road + b.i * Gd.pitch + 1.6, z0: Gd.road + b.j * Gd.pitch + 1.6, B: Gd.block - 3.2, t: rnd() * 4, dir: rnd() < 0.5 ? 1 : -1, v: 1.15 + rnd() * 0.4, pause: 0, on: true });
    }
  }
  // position on the loop around a block (perimeter parameter in metres)
  pedAt(p: any) {
    const L = p.B * 4, d = ((p.t % L) + L) % L, side = Math.floor(d / p.B), f = d - side * p.B;
    const pts = [[f, 0, 1, 0], [p.B, f, 0, 1], [p.B - f, p.B, -1, 0], [0, p.B - f, 0, -1]][side];
    return { x: p.x0 + pts[0], z: p.z0 + pts[1], dx: pts[2] * p.dir, dz: pts[3] * p.dir };
  }
  stepPeds(dt: number) {
    const cx = this.st.x, cz = this.st.z, h = this.lastHour < 0 ? 12 : this.lastHour;
    const dens = h < 6 ? 0.12 : h < 7.5 ? 0.4 : h < 19 ? 1 : h < 22 ? 0.55 : 0.2, N = this.peds.length;
    this.peds.forEach((p, k) => {
      const want = k < N * dens;
      // recycle walkers who fell far behind onto blocks around the player, so streets near you stay busy
      if (want && (Math.abs(p.x0 - cx) > 200 || Math.abs(p.z0 - cz) > 200)) {
        const Gd = this.map.grid, ci = Math.floor((cx - Gd.road) / Gd.pitch), cj = Math.floor((cz - Gd.road) / Gd.pitch);
        const opts = this.pedBlocks.filter(b => Math.abs(b.i - ci) <= 2 && Math.abs(b.j - cj) <= 2);
        if (opts.length) { const b = opts[Math.floor(Math.random() * opts.length)]; p.x0 = Gd.road + b.i * Gd.pitch + 1.6; p.z0 = Gd.road + b.j * Gd.pitch + 1.6; p.t = Math.random() * p.B * 4; }
      }
      const near = want && Math.abs(p.x0 - cx) < 200 && Math.abs(p.z0 - cz) < 200;
      if (near !== p.on) { p.on = near; p.o.visible = near; }
      if (!near) { p.t += p.dir * p.v * dt; return; }
      if (p.pause > 0) { p.pause -= dt; if (p.pause <= 0) { p.walk.weight = 1; p.idle.weight = 0; } }
      else { p.t += p.dir * p.v * dt; if (Math.random() < dt * 0.02) { p.pause = 2 + Math.random() * 5; p.walk.weight = 0; p.idle.weight = 1; } }
      const q = this.pedAt(p); p.o.position.set(q.x, 0.2, q.z); p.o.rotation.y = Math.atan2(q.dx, q.dz);
      p.mix.update(dt * (p.pause > 0 ? 1 : p.v / 1.3));
    });
  }
  dispose() { this.renderer.dispose(); this.scene.traverse((o: any) => { if (o.geometry) o.geometry.dispose(); }); }
  nearPlace(r = 9) { let best = null, bd = r; for (const p of this.places) { const d = Math.hypot(p.x - this.st.x, p.z - this.st.z); if (d < bd) { bd = d; best = p; } } return best; }
}
