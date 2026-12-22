// Real-time 3D city (Three.js): procedural buildings on the city grid, roads with markings, river and
// bridges, parks, street lights, a drivable car with a simple tire model, AI traffic and a chase camera.
// The sim and desk know nothing about this module; it reads the same map data the 2D city used.
import * as THREE from 'three';
import { GPU } from './gpu/core';
import { cityRenderer, releaseRenderer, pmremFor, SunCascades } from './gpu/renderer';
import { sfx } from './audio';
import { G, gameDate, speedTicket } from '../api';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildRoadNet, type RoadNet } from './c3/roadnet';   // ROADS
import { buildRoads, type RoadsView } from './c3/roads';      // ROADS
import { Traffic, type AICar } from './c3/traffic';          // ROADS
import { Buildings } from './c3/buildings'; // [buildings module]
import { Landmarks } from './c3/landmarks'; // [buildings module]
import { newVehState, specFor, stepVehicle, VehState, DriveWorld } from './c3/vehicle';
import { CarSys } from './c3/carsys';
import { Sites } from './c3/sites'; // [cars] ownership sim link, damage looks, cameras, engine sound, dashboard
import { prepareCar, cloneCar, CarFx } from './c3/carfx';
import { type OnFoot, fixSkin } from './c3/onfoot';             // [onfoot]
import type { StreetEvents } from './c3/streetevents';          // [onfoot]
import { loadCrowd, stepCrowd, Patrons, type Ped } from './c3/crowd';
import { Air } from './c3/air'; import { Holiday } from './c3/holiday'; import { holidayLights } from './c3/seasons';                                       // falling leaves, petals, paper       // [chars] pedestrians
import { gfx, gfxLevel, setGfx, onGfx, type GfxLevel, type GfxPreset } from './c3/gfx';            // [perf] quality presets
import { updateInstances, installShadowHooks, onShadowPass } from './c3/instancer'; // [perf] instanced props, culling, shadow pass hooks
import { Surfaces } from './c3/weathering';                      // [surfaces]
import { Sky } from './c3/sky'; import { Weather3D } from './c3/weather3d'; import { Ambience } from './c3/ambience'; // [atmos]
import { Utilities } from './c3/utilities'; import { Clutter } from './c3/clutter'; import { Fauna } from './c3/fauna'; // [streetlife]

export interface CityMap {
  grid: { cols: number; rows: number; pitch: number; road: number; block: number };
  river?: { x0: number; x1: number; bridges: number[] } | null;
  blocks: { i: number; j: number; kind: string; lots?: (string | null)[]; wide?: boolean; trees?: number }[];
  megas: { id: string; model: string; i0: number; j0: number; i1: number; j1: number; ground: string }[];
  dims: Record<string, { fw: number; fd: number; top: number }>;
  places: { id: string; name: string; x: number; y: number }[];
}

// ---------- building looks: procedural facades and building forms live in c3/facade.ts and c3/buildings.ts [buildings module] ----------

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
/** Adaptive quality steps on top of the preset: pixel ratio cap and shadow map cap. sky.ts drops contact shading at step 2, all post effects at step 4. */
const STEPS = [{ ratio: 9, shadow: 8192 }, { ratio: 1, shadow: 8192 }, { ratio: 0.85, shadow: 2048 }, { ratio: 0.75, shadow: 1024 }, { ratio: 0.65, shadow: 1024 }];
export class City3D {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); cam: THREE.PerspectiveCamera;
  sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight;
  colliders: { x0: number; z0: number; x1: number; z1: number }[] = [];
  winMats: THREE.MeshStandardMaterial[] = []; lampMat!: THREE.MeshStandardMaterial; poolMat!: THREE.MeshBasicMaterial;
  car: THREE.Object3D | null = null; carWheels: THREE.Object3D[] = [];
  head!: THREE.SpotLight; tail!: THREE.MeshStandardMaterial;
  ai: AICar[] = [];
  // ROADS: the road graph (surfaceAt / walkableAt / signal for every module), road meshes, AI traffic, the player's road height
  net!: RoadNet; roads: RoadsView | null = null; traffic: Traffic | null = null; carY = 0; roadT = 0;
  st: VehState = newVehState(); playerModel = 'sedan'; carFx: CarFx | null = null;
  camDist = 12; camPos = new THREE.Vector3(); ready = false;
  places: { id: string; name: string; x: number; z: number; ring: THREE.Mesh }[] = [];
  seaMat: THREE.MeshStandardMaterial | null = null; sandMat: THREE.MeshStandardMaterial | null = null;
  map: CityMap; water: { x0: number; x1: number; bridges: number[] } | null;
  base = '';
  // [onfoot] the player on foot (src/ui/c3/onfoot.ts) and street events; city.ts creates them. While on foot, st is the parked car.
  foot: OnFoot | null = null; events: StreetEvents | null = null;
  sky!: Sky; wx3!: Weather3D; amb!: Ambience; // [atmos]
  /** [onfoot] where the player is: the walker when on foot, otherwise the car */
  focus(): { x: number; z: number } { return this.foot && this.foot.active ? this.foot : this.st; }
  constructor(canvas: HTMLCanvasElement, map: CityMap, opts: { base?: string; car?: string; color?: string; traffic?: number; peds?: number } = {}) {
    this.map = map; this.water = map.river || null;
    const r = this.renderer = cityRenderer(canvas);
    r.setPixelRatio(Math.min(gfx().pixelRatio, window.devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.outputColorSpace = THREE.SRGBColorSpace;
    this.cam = new THREE.PerspectiveCamera(50, 1, 0.5, 2200);
    this.scene.fog = new THREE.Fog('#c9d6e2', 260, 900);
    try { const pm = pmremFor(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (this.scene as any).environmentIntensity = 0.35; pm.dispose(); } catch { /* optional */ }
    this.hemi = new THREE.HemisphereLight('#dbe8ff', '#6d6a60', 0.9); this.scene.add(this.hemi);
    const s = this.sun = new THREE.DirectionalLight('#fff1dc', 2.6); s.castShadow = true; s.shadow.mapSize.set(2048, 2048);
    const sc = s.shadow.camera; sc.left = -110; sc.right = 110; sc.top = 110; sc.bottom = -110; sc.near = 10; sc.far = 600; s.shadow.bias = -0.0004; s.shadow.normalBias = 0.6;
    this.scene.add(s, s.target);
    if (GPU.on) this.cascades = new SunCascades(s, gfxLevel() === 'low' ? 1 : 3, Math.min(2048, gfx().shadowMap || 1024));
    this.build();
    this.initPerf(); // [perf] presets, shadow pass hooks
    try { this.surf = new Surfaces(this); } catch (e) { console.warn('surfaces failed', e); } // [surfaces] weathering, decals, wet roads, steam
    this.sky = new Sky(this); this.wx3 = new Weather3D(this, this.sky); this.amb = new Ambience(this, this.wx3); // [atmos] sky, light by hour, weather, ambience
    this.carSys = new CarSys(this); // [cars]
    this.base = opts.base || ''; this.loadCars(opts.car || 'sedan', opts.color || null, opts.traffic ?? 46).then(() => this.loadPeople(['rb_Business_Female_02', 'rb_Business_Female_03', 'rb_Business_Male_01', 'rb_Business_Male_02', 'rb_Business_Male_04', 'rb_Female_Adult_02', 'rb_Female_Adult_05', 'rb_Female_Adult_09', 'rb_Male_Adult_03', 'rb_Male_Adult_08', 'rb_Male_Adult_12'], opts.peds ?? (gfxLevel() === 'low' ? 80 : gfxLevel() === 'high' ? 140 : 110))).catch(e => console.warn('3D extras failed', e));
  }
  cascades: SunCascades | null = null; // [gpu]
  surf: Surfaces | null = null; // [surfaces]
  carSys!: CarSys; sites: Sites | null = null; // [cars]
  // ---------- static city ----------
  bld!: Buildings; lm!: Landmarks; // [buildings module] merged buildings, landmarks, parks and trees
  util: Utilities | null = null; clutter: Clutter | null = null; fauna: Fauna | null = null; // [streetlife]
  build() {
    this.bld = new Buildings(this); this.lm = new Landmarks(this.bld); // [buildings module]
    const M = this.map, Gd = M.grid, W = 18 + Gd.cols * Gd.pitch, H = 18 + Gd.rows * Gd.pitch;
    const add = (m: THREE.Object3D) => { this.scene.add(m); return m; };
    // ROADS: the road network and everything on it (asphalt, paint, sidewalks, river, bridges, freeway, tunnel,
    // street furniture, the countryside around the map) come from src/ui/c3/roadnet.ts and roads.ts
    this.net = buildRoadNet(M); this.roads = buildRoads(this.scene, this.net);
    this.lampMat = this.roads.lampMat; this.poolMat = this.roads.poolMat;
    this.bld.farSkyline(W, H); // [buildings module] textured low-detail buildings beyond the map edge
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    // block plates: sidewalk, park grass, plaza
    const walk = new THREE.MeshStandardMaterial({ color: '#b9b6ae', roughness: 0.9 }), grass = new THREE.MeshStandardMaterial({ color: '#5f8a4c', roughness: 1 }), plaza = new THREE.MeshStandardMaterial({ color: '#d2cbbb', roughness: 0.9 });
    // ROADS: block plates stop 4 m inside the kerb; the kerbs and sidewalks around them come from roads.ts
    const curb = (x0: number, z0: number, w: number, d: number, mat: THREE.Material, h = 0.17) => this.bld.plate(x0 + 4, z0 + 4, x0 + w - 4, z0 + d - 4, h, mat); // [perf] merged per block
    const trees: [number, number, number][] = [];
    for (const b of M.blocks) {
      const x0 = Gd.road + b.i * Gd.pitch, z0 = Gd.road + b.j * Gd.pitch, B = Gd.block;
      // ROADS: water, seawalls and bridges are drawn by roads.ts; the road net decides where cars can go
      if (b.kind === 'water') continue;
      if (this.net.mallRect && x0 > this.net.mallRect[0] - 1 && x0 < this.net.mallRect[2] && z0 > this.net.mallRect[1] - 1 && z0 < this.net.mallRect[3]) continue; // ROADS: the Mall is one park (roads.ts)
      if (b.kind === 'park') {
        curb(x0, z0, B, B, walk);
        this.lm.park(b as any, x0, z0, B); // [buildings module] lawn, walks, park trees, monuments, Mall landmarks
        continue;
      }
      curb(x0, z0, B, B, b.kind === 'plaza' ? plaza : (b.kind as string) === 'beach' ? (this.sandMat ||= new THREE.MeshStandardMaterial({ color: '#e3d3a4', roughness: 1 })) : walk);
      if ((b.kind as string) === 'beach' && (b as any).monument) this.landmark((b as any).monument, x0 + B / 2, z0 + B / 2);
      if (b.kind !== 'lots' || !b.lots) continue;
      if (this.bld.dc && b.i === 11 && b.j === 5) { this.lm.station(x0, z0, B); continue; } // [buildings module] the rail station takes this block
      b.lots.forEach((id, k) => {
        if (!id) return;
        let lx: number, lz: number, lw: number, ld: number;
        if (b.wide) { lx = x0; lz = z0 + k * B / 2; lw = B; ld = B / 2; } else { lx = x0 + (k % 2) * B / 2; lz = z0 + Math.floor(k / 2) * B / 2; lw = B / 2; ld = B / 2; }
        this.building(id, lx, lz, lw, ld, b.i * 7 + b.j * 3 + k);
      });
    }
    for (const mg of M.megas) {
      const x0 = Gd.road + mg.i0 * Gd.pitch, z0 = Gd.road + mg.j0 * Gd.pitch, x1 = mg.i1 * Gd.pitch + Gd.pitch, z1 = mg.j1 * Gd.pitch + Gd.pitch;
      curb(x0, z0, x1 - x0, z1 - z0, mg.ground === 'park' ? grass : plaza);
      if (mg.model === 'pentagon') this.pentagon((x0 + x1) / 2, (z0 + z1) / 2, Math.min(x1 - x0, z1 - z0) * 0.42);
      else this.capitol((x0 + x1) / 2, (z0 + z1) / 2);
    }
    this.lm.finish(); // [buildings module] merge all building/landmark geometry per district and material, plant trees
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
    try { this.sites = new Sites(this); } catch (e) { console.warn('car sites failed', e); } // [cars] gas stations, the auto shop, the airport (before street life: it skips their lots)
    // [streetlife] power poles and wires, street clutter and construction, animals (src/ui/c3/utilities.ts, clutter.ts, fauna.ts)
    try { this.util = new Utilities(this); this.clutter = new Clutter(this); this.fauna = new Fauna(this, this.util, this.clutter); } catch (e) { console.warn('street life failed', e); }
    // place markers
    for (const p of M.places) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.12, 48), new THREE.MeshBasicMaterial({ color: '#e8c56a', transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, 0.25, p.y); add(ring); this.places.push({ id: p.id, name: p.name, x: p.x, z: p.y, ring });
    }
  }
  // ROADS: open water with no bridge or deck at height y
  inRiver(x: number, z: number, y = this.carY) { return !!this.net && (this.net.isWater(x, z) || (!!this.net.riverX && x > this.net.riverX[0] && x < this.net.riverX[1])) && !this.net.surfaceAt(x, z, y); }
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
  // ---------- landmarks and buildings: see c3/buildings.ts and c3/landmarks.ts [buildings module] ----------
  landmark(id: string, cx: number, cz: number) { this.lm.landmark(id, cx, cz); }
  building(id: string, x: number, z: number, w: number, d: number, seed: number) {
    if (id === 'state_capitol') { this.lm.capitol(x + w / 2, z + d / 2, 0.45); return; }
    this.bld.building(id, x, z, w, d, seed);
  }
  pentagon(cx: number, cz: number, R: number) { this.lm.pentagon(cx, cz, R); }
  capitol(cx: number, cz: number) { this.lm.capitol(cx, cz); }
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
      // feather every edge so the pool never shows a hard trapezoid outline (report bug 39)
      g.globalCompositeOperation = 'destination-in';
      const hx = g.createLinearGradient(0, 0, 128, 0); hx.addColorStop(0, 'rgba(0,0,0,0)'); hx.addColorStop(0.3, 'rgba(0,0,0,1)'); hx.addColorStop(0.7, 'rgba(0,0,0,1)'); hx.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = hx; g.fillRect(0, 0, 128, 128);
      const hy = g.createLinearGradient(0, 0, 0, 128); hy.addColorStop(0, 'rgba(0,0,0,0)'); hy.addColorStop(0.35, 'rgba(0,0,0,1)'); hy.addColorStop(0.92, 'rgba(0,0,0,1)'); hy.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = hy; g.fillRect(0, 0, 128, 128); g.globalCompositeOperation = 'source-over';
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
      const o = this.makeCar(m, CARS[m].paint != null ? tint[(k * 7) % tint.length] : null); this.scene.add(o); o.userData.model = m;
      if (!this.traffic) { this.traffic = new Traffic(this.net); this.traffic.onHonk = c => { if (Math.hypot(c.x - this.st.x, c.z - this.st.z) < 45) sfx('horn'); }; }
      this.ai.push(this.traffic.add(o, this.st.x, this.st.z, k)); // ROADS
    }
  }
  // ROADS: AI traffic follows the road graph (src/ui/c3/traffic.ts); signal heads and water animate with the same clock
  stepAI(dt: number) {
    this.roadT += dt;
    const walker = this.foot && this.foot.active ? [{ x: this.foot.x, y: this.carY, z: this.foot.z }] : []; // [onfoot] stop for the walker
    this.traffic?.step(dt, this.roadT, { x: this.st.x, y: this.carY, z: this.st.z, v: this.st.speed }, walker);
    this.roads?.update(this.roadT, dt, this.foot && this.foot.active ? this.foot.x : this.st.x, this.foot && this.foot.active ? this.foot.z : this.st.z);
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
    if (w && !this.net && x + R > w.x0 && x - R < w.x1) { // the road net (when present) decides water via surfaceAt
      const Gd = this.map.grid, j = Math.floor(z / Gd.pitch), z0 = j * Gd.pitch, z1 = z0 + Gd.road;
      if (w.bridges.includes(j) && z >= z0 && z <= z1) { if (x > w.x0 && x < w.x1) { take(0, 1, z0 - (z - R)); take(0, -1, (z + R) - z1); } }
      else if (x < (w.x0 + w.x1) / 2) take(-1, 0, x + R - w.x0); else take(1, 0, w.x1 - (x - R));
    }
    { const Gd = this.map.grid, W = 18 + Gd.cols * Gd.pitch, H = 18 + Gd.rows * Gd.pitch; const ap = this.net?.airport, inAp = ap && x > ap.land[0] && x < ap.land[2]; // [cars] the airport lies south of the map edge
      take(1, 0, R + 1 - x); take(-1, 0, x + R - (W - 1)); take(0, 1, inAp ? R + 1 - z + ap.land[1] : R + 1 - z); take(0, -1, z + R - (H - 1)); }
    for (const a of this.ai) {
      const o = a.o as THREE.Object3D; if (!o || !o.visible || (a as any).ghost) continue;
      if (Math.abs(o.position.y - this.st.y) > 2.5) continue; // ROADS: cars on another level (viaduct, tunnel)
      const ax = o.position.x, az = o.position.z; if (Math.abs(ax - x) > 6 || Math.abs(az - z) > 6) continue;
      const hh = -o.rotation.y, half = ((o.userData.car?.len || 4.8) / 2) - 0.95;
      for (const f of [half, 0, -half]) {
        const cx = ax + Math.cos(hh) * f, cz = az + Math.sin(hh) * f, dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
        if (d < R + 0.95 && d > 1e-4) take(dx / d, dz / d, R + 0.95 - d);
      }
    }
    return best as { nx: number; nz: number; d: number } | null;
  }
  /** Grip from the weather: rain and standing water cut it, lying snow cuts it a lot. */
  roadGrip() {
    const w = this.wx3 as any; if (!w) return 1;
    const g = 1 - 0.15 * Math.min(1, w.wet || 0) - 0.35 * Math.min(1, Math.max(w.cover || 0, w.snow || 0));
    if (g < 0.9 && !(this as any).gripTold && this.carSys) { (this as any).gripTold = true; this.carSys.toast(g < 0.75 ? 'Snow on the road: brake early, steer gently' : 'Wet roads: braking takes longer'); }
    if (g > 0.95) (this as any).gripTold = false;
    return g;
  }
  drive(dt: number, k: { up: boolean; down: boolean; left: boolean; right: boolean; brake: boolean }, top = 22, acc = 8.5) {
    const s = this.st, sp = specFor(this.playerModel, top, acc), net = (this as any).net;
    const world: DriveWorld = { contact: (x, z, R) => this.carContact(x, z, R) };
    world.grip = this.roadGrip();
    if (net && net.surfaceAt) world.surface = (x, z, y) => { const r = net.surfaceAt(x, z, y); return r ? r.y : null; };
    if (!(dt > 0) || !isFinite(dt)) return;
    this.carSys.input(k); // [cars] manual shifts, restarting the engine
    stepVehicle(s, sp, k, dt, world, this.carSys.mods());
    // never let a bad frame (NaN from a collision or a zero-length step) poison the car: that made it vanish and stop
    // responding until reload. Fall back to the last good state.
    const good = isFinite(s.x) && isFinite(s.z) && isFinite(s.y) && isFinite(s.h) && isFinite(s.vx) && isFinite(s.vz);
    if (!good) { const g = (this as any).lastGood; if (g) Object.assign(s, g, { vx: 0, vz: 0, vy: 0, r: 0, steer: 0, speed: 0, air: false }); else { s.y = 0; s.vx = s.vz = 0; } }
    else (this as any).lastGood = { x: s.x, z: s.z, y: s.y, h: s.h };
    this.carY = s.y; // ROADS: other modules read carY
    // pedestrians in the way freeze and get brushed past: they never pin the car (that used to make driving
    // 'stop working' when someone stood next to it); a fast hit only slows the car a little
    for (const p of this.peds as any[]) { if (!p.on) continue; const q = p.o.position, d = Math.hypot(s.x - q.x, s.z - q.z); if (d < 2.4) { if (s.speed > 4 && !p.bumped) { s.vx *= 0.85; s.vz *= 0.85; p.bumped = 1; } p.pause = Math.max(p.pause, 1.5); p.walk.weight = 0; p.idle.weight = 1; } else p.bumped = 0; }
    const fx = Math.cos(s.h), fz = Math.sin(s.h), vlat = -s.vx * fz + s.vz * fx;
    if (Math.abs(vlat) > 2.4 || (s.slip > 0.25 && s.speed > 0.5) || (s.hb > 0.6 && s.speed > 4)) this.skid(s.x, s.z, s.h);
    const car = this.car; if (!car) return;
    car.position.set(s.x, s.y, s.z); car.rotation.set(0, -s.h, s.grade, 'YZX');
    const u = car.userData, body = u.body as THREE.Object3D | null;
    if (body) { body.rotation.z = s.pitch; body.rotation.x = s.roll; body.position.y = u.body.userData.y0 + s.bob; }
    if (u.wheels) for (const w of u.wheels as THREE.Object3D[]) { w.rotation.y = w.userData.front ? -s.steer : 0; w.rotation.z = -(w.userData.front ? s.spinF : s.spinR); }
    if (u.tail) (u.tail as THREE.MeshStandardMaterial).emissiveIntensity = s.braking ? 1.7 : 0.35 + this.night() * 0.9;
    this.carSys.after(dt, sp); // [cars] wear, damage, breakdowns, smoke, engine sound
    this.enforce(dt);
  }
  // ---------- speed limits, speed cameras and police ----------
  limitMph = 25; cams: { x: number; y: number; z: number; last: number }[] | null = null; overT = 0; stopCool = 0;
  enforce(dt: number) {
    const net = (this as any).net, s = this.st; if (!net || !net.surfaceAt) return;
    const r = net.surfaceAt(s.x, s.z, s.y), e = r && r.edge;
    if (e) this.limitMph = e.struct === 'tunnel' ? 30 : ({ local: 25, avenue: 30, parkway: 40, freeway: 55, ramp: 35 } as any)[e.cls] || 25;
    (this.carSys as any).limit = e ? this.limitMph : (this.carSys as any).limit || 0;
    if (!this.carSys.owned || !this.carSys.owned()) return; // taxis and rentals: the driver's problem
    if (!this.cams) this.buildCams(net);
    const mph = Math.abs(s.speed) * 2.237, over = mph - this.limitMph, now = this.roadT;
    // speed cameras flash at 11+ over, like D.C.'s
    for (const c of this.cams!) if (Math.abs(c.x - s.x) < 14 && Math.abs(c.z - s.z) < 14 && Math.abs(c.y - s.y) < 4 && over > 10 && now - c.last > 60) {
      c.last = now; speedTicket('camera', mph, this.limitMph); this.camFlash();
    }
    // a police car that sees you 20+ over for a moment pulls you over
    this.stopCool = Math.max(0, this.stopCool - dt);
    const cop = over > 20 && (this.ai as any[]).some(a => a.o.userData.model === 'police' && Math.hypot(a.x - s.x, a.z - s.z) < 70);
    this.overT = cop ? this.overT + dt : 0;
    if (this.overT > 1.5 && this.stopCool <= 0) { this.overT = 0; this.stopCool = 180; speedTicket('police', mph, this.limitMph); s.vx *= 0.3; s.vz *= 0.3; sfx('bad'); }
  }
  buildCams(net: any) {
    this.cams = [];
    const poleM = new THREE.MeshStandardMaterial({ color: '#7d848c', roughness: 0.5, metalness: 0.4 }), boxM = new THREE.MeshStandardMaterial({ color: '#2a2e34', roughness: 0.6 });
    const pole = new THREE.CylinderGeometry(0.07, 0.07, 3.4, 8), box = new THREE.BoxGeometry(0.5, 0.45, 0.7);
    let k = 0;
    for (const e of net.edges) {
      if ((e.struct && e.struct !== 'grade') || (e.cls !== 'avenue' && e.cls !== 'parkway') || e.len < 60) continue;
      if ((k++ % 5) !== 2) continue;
      const q = net.at(e, e.len * 0.5, (e.width || 10) / 2 + 1.2), mid = net.at(e, e.len * 0.5, 0);
      const g = new THREE.Group(), p = new THREE.Mesh(pole, poleM), b = new THREE.Mesh(box, boxM);
      p.position.y = 1.7; b.position.set(0, 3.3, 0); g.add(p, b); g.position.set(q.x, q.y, q.z); g.rotation.y = -Math.atan2(q.dz, q.dx);
      this.scene.add(g); this.cams.push({ x: mid.x, y: mid.y, z: mid.z, last: -999 });
    }
  }
  camFlash() {
    let f = document.getElementById('camFlash');
    if (!f) { f = document.createElement('div'); f.id = 'camFlash'; f.style.cssText = 'position:fixed;inset:0;background:#fff;pointer-events:none;z-index:40;opacity:0;transition:opacity .5s'; document.body.appendChild(f); }
    f.style.transition = 'none'; f.style.opacity = '0.55'; requestAnimationFrame(() => { f!.style.transition = 'opacity .5s'; f!.style.opacity = '0'; });
  }
  night() { return this.sky ? this.sky.lightsOn : 0; } // [atmos] street lights on: c3/sky.ts
  // ---------- frame ----------
  wx = 0; // 0 clear .. 1 storm (set by city.ts); the 3D weather reads the game's weather itself (c3/weather3d.ts)
  setHour(h: number) { this.sky.setHour(h); } // [atmos] sun, moon, sky, fog, exposure and street lighting: c3/sky.ts
  frame(dt: number, keys: any, hour: number) { this.update(dt, keys); this.render(dt, hour); }
  update(dt: number, keys: any) { if (this.ready) { this.drive(dt, keys); this.stepAI(dt); } this.stepPeds(dt); }
  target: THREE.Mesh | null = null; lastHour = -9; lastWx = -1;
  // GPS line traced on the road ahead: a flat gold ribbon following the route
  routeMesh: THREE.Mesh | null = null;
  setRoute(pts: [number, number][] | null) {
    if (!pts || pts.length < 2) { if (this.routeMesh) this.routeMesh.visible = false; return; }
    const W = 0.9, pos: number[] = [], idx: number[] = []; let yh = this.st?.y ?? 0, len = 0;
    // resample so the ribbon follows hills and bridges, up to 1.2 km ahead
    const P: [number, number][] = [pts[0]];
    for (let i = 1; i < pts.length && len < 1200; i++) { const a = P[P.length - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / 6)); for (let k = 1; k <= n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); len += d; }
    for (let i = 0; i < P.length; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; let tx = b[0] - a[0], tz = b[1] - a[1]; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
      const g = this.net?.surfaceAt ? this.net.surfaceAt(P[i][0], P[i][1], yh + 1) : null; if (g) yh = g.y; const y = yh + 0.09;
      pos.push(P[i][0] - tz * W, y, P[i][1] + tx * W, P[i][0] + tz * W, y, P[i][1] - tx * W);
      if (i) { const o = i * 2; idx.push(o - 2, o - 1, o, o - 1, o + 1, o); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
    if (!this.routeMesh) { this.routeMesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#ffcf3f', transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.routeMesh.renderOrder = 3; this.routeMesh.frustumCulled = false; this.scene.add(this.routeMesh); }
    else { this.routeMesh.geometry.dispose(); this.routeMesh.geometry = geo; }
    this.routeMesh.visible = true;
  }
  setTarget(x: number | null, z = 0) {
    if (x == null) { if (this.target) this.target.visible = false; return; }
    if (!this.target) { this.target = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 120, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#f0c85a', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide })); this.scene.add(this.target); }
    this.target.visible = true; this.target.position.set(x, 60, z);
  }
  // adaptive quality: weak GPUs step down through STEPS to stay smooth, and back up when there is room
  q = { n: 0, sum: 0, level: 0, last: 0 };
  adapt() {
    // frames from a hidden or unfocused window (long gaps) say nothing about the GPU: skip them
    const now = performance.now(), q = this.q, gap = (now - q.last) / 1000; q.last = now;
    if (document.hidden || gap > 0.1 || gap <= 0) return; q.sum += gap; q.n++;
    if (q.n < 45) return; const avg = q.sum / q.n; q.n = 0; q.sum = 0;
    // climb back up when there is headroom again
    const to = avg < 1 / 55 ? q.level - 1 : avg > 1 / 32 ? q.level + 1 : q.level;
    if (to !== q.level && to >= 0 && to < STEPS.length) { q.level = to; this.applyStep(); }
  }
  /** One step of adaptive quality: resolution goes first, then contact shading, then shadow detail. Shadows never switch off. */
  applyStep() {
    const p = gfx(), st = STEPS[this.q.level], s = this.sun, size = p.shadowMap ? Math.min(p.shadowMap, st.shadow) : 0;
    this.renderer.setPixelRatio(Math.min(p.pixelRatio, window.devicePixelRatio || 1, st.ratio));
    if (size && !this.cascades && s.shadow.mapSize.x !== size) { s.shadow.mapSize.set(size, size); if (s.shadow.map) { s.shadow.map.dispose(); (s.shadow as any).map = null; } }
    this.renderer.domElement.width = 0; // force a resize on the next frame
  }
  render(dt: number, hour: number) {
    const cv = this.renderer.domElement, w = cv.clientWidth, hh = cv.clientHeight;
    if (!w || !hh) return;
    this.adapt();
    if (cv.width !== Math.floor(w * this.renderer.getPixelRatio()) || cv.height !== Math.floor(hh * this.renderer.getPixelRatio())) { this.renderer.setSize(w, hh, false); this.cam.aspect = w / hh; this.cam.updateProjectionMatrix(); }
    if (Math.abs(hour - this.lastHour) > 0.02 || this.wx !== this.lastWx) { this.setHour(hour); this.lastHour = hour; this.lastWx = this.wx; }
    const s = this.st; this.followCam(dt);
    const hidden = this.cullActors(); // [perf] far peds and AI cars are not drawn this frame
    if (this.carFx) this.carFx.update(dt, this.night(), this.cam);
    if (this.beam) { const n = this.night(), o = n < 0.35 ? 0 : Math.min(1, (n - 0.35) / 0.5) * 0.5; const m = this.beam.material as THREE.MeshBasicMaterial; m.opacity = o; this.beam.visible = o > 0.01; }
    if (this.foot) this.foot.frame(dt);   // [onfoot] walking camera replaces the chase camera; the driver sits in the car
    this.placeSun(); updateInstances(this.scene, this.cam, this.focus()); // [perf] tight shadow box, props and LODs near the player
    const t = performance.now() / 1000; for (const p of this.places) { (p.ring.material as THREE.MeshBasicMaterial).opacity = 0.42 + 0.18 * Math.sin(t * 2); }
    if (this.surf) this.surf.update(dt, hour); // [surfaces]
    this.util?.update(dt); this.clutter?.update(dt); this.fauna?.update(dt); // [streetlife]
    if (!this.air) { try { const net = (this as any).net; this.air = new Air(this.scene, () => { const m = (this.sky as any).dbg?.month; if (m != null) return m * 30.4 + 15; try { const d = gameDate(G.S.day); return (d.getTime() - new Date(d.getFullYear(), 0, 1).getTime()) / 864e5; } catch { return 170; } }, (x, z) => { const r = net?.walkableAt?.(x, z, 0.2); return r ? r.y : 0.2; }); } catch (e) { console.warn('air failed', e); this.air = false as any; } }
    if (this.holiday === null) { try { this.holiday = new Holiday(this.scene, this.treeSpot()); } catch (e) { console.warn('holiday failed', e); this.holiday = false as any; } }
    if (this.holiday) { let hl = 0; try { const m = (this.sky as any).dbg?.month; const gd = gameDate(G.S.day); hl = m != null ? holidayLights(m, 10) : holidayLights(gd.getMonth(), gd.getDate()); } catch { /* no game */ } this.holiday.update(dt, hl, (this as any).nightK || 0); }
    if (this.air) { const w = this.wx3 as any; this.air.update(dt, this.cam.position, w?.wet || 0, w?.snow || 0, w?.kind === 'storm' ? 2 : 1); }
    this.sky.update(dt); this.wx3.update(dt); this.amb.update(dt); // [atmos]
    this.carSys.lamps(); this.sites?.update(dt); // [cars] smashed headlights stay dark; sites and planes
    if (!this.sky.render()) this.renderer.render(this.scene, this.cam); // [atmos] optional bloom on high quality
    for (const o of hidden) o.visible = true;
  }
  // ---------- [perf] quality presets, shadows, actor culling ----------
  unGfx: (() => void) | null = null;
  initPerf() {
    installShadowHooks(this.renderer, this.scene);
    // only the sun casts, and among moving things only the player's car (AI cars have contact shadows, peds are small)
    const off: THREE.Object3D[] = [];
    onShadowPass(this.scene, () => {
      const hide = (o: THREE.Object3D) => { if (o.visible) { o.visible = false; off.push(o); } };
      for (const a of this.ai) if (a.o) hide(a.o as THREE.Object3D);
      for (const p of this.peds) hide(p.o);
      if (this.carFx) for (const w of this.carFx.wheelSets.values()) { hide(w.dark); hide(w.bright); }
    }, () => { for (const o of off) o.visible = true; off.length = 0; });
    this.unGfx = onGfx(p => this.applyGfx(p)); this.applyGfx(gfx());
  }
  /** Graphics preset for menus: 'low' | 'medium' | 'high' (saved in localStorage 'govcon-gfx'). */
  setQuality(level: GfxLevel) { setGfx(level); }
  quality(): GfxLevel { return gfx().level; }
  applyGfx(p: GfxPreset) {
    const r = this.renderer, s = this.sun, soft = p.softShadows ? THREE.PCFShadowMap : THREE.BasicShadowMap, on = p.shadowMap > 0;
    const recompile = r.shadowMap.type !== soft || r.shadowMap.enabled !== on;
    r.shadowMap.type = soft; r.shadowMap.enabled = on; s.castShadow = p.shadowMap > 0;
    const sc = s.shadow.camera; sc.left = sc.bottom = -p.shadowBox; sc.right = sc.top = p.shadowBox; sc.updateProjectionMatrix();
    if (recompile) this.scene.traverse((o: any) => { if (o.material) [].concat(o.material).forEach((m: any) => (m.needsUpdate = true)); });
    this.applyStep();
  }
  /** The sun's shadow box sits a little ahead of the camera around the player, snapped to whole shadow texels so it does not shimmer. */
  placeSun() {
    if (this.cascades) this.cascades.tune(Math.min(2048, gfx().shadowMap || 1024), gfx().shadowBox * 3, this.cam); // [gpu]
    const p = gfx(), f = this.focus(), az = (this as any).sunAz || 0, off = new THREE.Vector3(Math.cos(az) * 120, 160, 90 + Math.sin(az) * 60);
    const fw = new THREE.Vector3(); this.cam.getWorldDirection(fw); fw.y = 0; if (fw.lengthSq() > 1e-6) fw.normalize();
    const c = new THREE.Vector3(f.x + fw.x * p.shadowBox * 0.4, this.st.y, f.z + fw.z * p.shadowBox * 0.4);
    const dir = off.clone().normalize().negate(), right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, dir);
    const texel = (2 * p.shadowBox) / Math.max(256, p.shadowMap || 1024), a = Math.round(c.dot(right) / texel) * texel, b = Math.round(c.dot(up) / texel) * texel, d = c.dot(dir);
    c.copy(right).multiplyScalar(a).addScaledVector(up, b).addScaledVector(dir, d);
    this.sun.target.position.copy(c); this.sun.position.copy(c).add(off);
  }
  /** Hide far pedestrians and AI cars for this frame only (restored after rendering; their logic is untouched). */
  cullActors(): THREE.Object3D[] {
    const p = gfx(), c = this.cam.position, out: THREE.Object3D[] = [], pd = p.pedDist * p.pedDist, cd = p.carDist * p.carDist;
    for (const q of this.peds) { const o = q.o; if (o.visible && (o.position.x - c.x) ** 2 + (o.position.z - c.z) ** 2 > pd) { o.visible = false; out.push(o); } }
    for (const a of this.ai) { const o = a.o as THREE.Object3D; if (o && o.visible && (o.position.x - c.x) ** 2 + (o.position.z - c.z) ** 2 > cd) { o.visible = false; out.push(o); } }
    for (const q of this.places) { const o = q.ring; if (o.visible && (q.x - c.x) ** 2 + (q.z - c.z) ** 2 > 250 * 250) { o.visible = false; out.push(o); } }
    return out;
  }
  // ---------- chase camera: spring follow that swings into turns, eases back with speed, avoids buildings ----------
  camYaw = 0; camLook = new THREE.Vector3(); camClip = 1; camFov = 50;
  /** [cars] the driving cameras (chase near/far, hood, overhead) live in c3/carcam.ts; C cycles them */
  followCam(dt: number) { this.carSys.cam.update(dt); }
  /** the old high follow camera, now the 'overhead' mode */
  overheadCam(dt: number) {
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
    // ROADS: keep the camera under the freeway deck or the tunnel ceiling when the car is below one
    if (this.net && this.net.ceilingAt) { const c1 = this.net.ceilingAt(px, pz, s.y), c2 = this.net.ceilingAt(want3.x, want3.z, s.y), c = Math.min(c1 ?? 1e9, c2 ?? 1e9); if (c < 1e8) want3.y = Math.min(want3.y, c - 0.6); }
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
  // ---------- [chars] pedestrians: Rocketbox people (src/ui/c3/crowd.ts) ----------
  peds: Ped[] = [];
  pedBlocks: { i: number; j: number }[] = [];
  async loadPeople(_files: string[], n = 70) {
    const lots = this.pedBlocks = this.map.blocks.filter(b => b.kind === 'lots' || b.kind === 'plaza' || b.kind === 'park');   // [onfoot] parks too: strollers on the Mall
    this.peds = await loadCrowd(this.base, this.scene, lots, this.map.grid, n);
    // café patrons: their own small pool with other faces (seed), seated at tables near you
    try { const lv = gfxLevel(); this.patrons = new Patrons(await loadCrowd(this.base, this.scene, lots, this.map.grid, lv === 'low' ? 8 : lv === 'high' ? 24 : 16, undefined, 4242)); } catch (e) { console.warn('patrons failed', e); }
  }
  patrons: Patrons | null = null; air: Air | null = null; holiday: Holiday | null = null;
  /** A clear patch of the Mall lawn for the holiday tree: away from monuments and paths, or null if this city has no Mall. */
  treeSpot(): [number, number, number] | null {
    const net = (this as any).net, mr = net && net.mallRect; if (!mr) return null;
    const ok = (x: number, z: number) => { for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, g = net.groundAt(x + Math.cos(a) * 9, z + Math.sin(a) * 9); if (!g || g.kind !== 'mall') return false; } return true; };
    const zc = (mr[1] + mr[3]) / 2;
    for (const f of [0.36, 0.64, 0.3, 0.7, 0.42, 0.58, 0.22, 0.78]) for (const dz of [0, -14, 14]) { const x = mr[0] + (mr[2] - mr[0]) * f, z = zc + dz; if (ok(x, z)) { const g = net.groundAt(x, z); return [x, g ? g.y : 0.2, z]; } }
    return null;
  }
  // position on the loop around a block (perimeter parameter in metres)
  pedAt(p: any) {
    const L = p.B * 4, d = ((p.t % L) + L) % L, side = Math.floor(d / p.B), f = d - side * p.B;
    const pts = [[f, 0, 1, 0], [p.B, f, 0, 1], [p.B - f, p.B, -1, 0], [0, p.B - f, 0, -1]][side];
    return { x: p.x0 + pts[0], z: p.z0 + pts[1], dx: pts[2] * p.dir, dz: pts[3] * p.dir };
  }
  stepPeds(dt: number) {
    const h = this.lastHour < 0 ? 12 : this.lastHour, dens = h < 6 ? 0.12 : h < 7.5 ? 0.4 : h < 19 ? 1 : h < 22 ? 0.55 : 0.2;
    stepCrowd(this.peds, dt, this.focus(), this.cam.position, dens, this.pedBlocks, this.map.grid);
    if (this.patrons && this.clutter) { const d = this.air ? this.air.doy() : 170, warm = d < 60 || d > 330 ? 0.3 : d < 90 || d > 300 ? 0.65 : 1; this.patrons.step(dt, this.clutter.cafes, this.focus(), this.cam.position, h, Math.max((this.wx3 as any)?.rain || 0, (this.wx3 as any)?.snow || 0), warm); }
  }
  dispose() { this.amb?.dispose(); if (this.unGfx) this.unGfx(); releaseRenderer(this.renderer); this.scene.traverse((o: any) => { if (o.geometry) o.geometry.dispose(); }); }
  nearPlace(r = 9) { let best = null, bd = r; for (const p of this.places) { const d = Math.hypot(p.x - this.st.x, p.z - this.st.z); if (d < bd) { bd = d; best = p; } } return best; }
}
