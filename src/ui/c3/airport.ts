// Reagan National Airport, south of Crystal City (docs/city-plan.md; the roads and kerbed blocks come from
// RoadNet.airport, see airportLayout in src/config/cityplan.ts). Landside: the terminal with its glass curtain
// wall, a row of shallow roof domes, a departures canopy over the curb and hanging signs; a five-level parking
// garage and a surface lot full of cars; a big green guide sign over the access road. Airside, behind the
// chain-link fence: the apron with four gates, jet bridges and parked airliners, a taxiway, an east-west runway
// with markings and edge lights, the control tower and a windsock. Two airliners fly a loop: one lands from over
// the river and rolls out, one takes off and climbs out east over the city.
// Draw calls: ~22 for the whole complex (merged vertex-coloured kits, instanced cars, lights and planes).
import * as THREE from 'three';
import type { City3D } from '../city3d';
import { Kit, M4, vcMat, shade, canvasTex, chainLink, wallQuad, yawOf, type V3 } from './streetkit';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const G = 3.05;   // fuselage axis height on the ground (gear)

/** A twin-engine narrow-body airliner, +x forward, origin on the ground under the nose gear's mid point. */
function airliner(livery: string): THREE.BufferGeometry {
  const k = new Kit(), L = 37.6, half = L / 2, R = 1.98;
  // fuselage: a lathe profile (nose ellipse, straight barrel, tapering tail), axis along x
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 40; i++) {
    const x = -half + L * i / 40; let r = R;
    if (x > half - 5.8) { const t = (x - (half - 5.8)) / 5.8; r = R * Math.sqrt(Math.max(0, 1 - t * t)); }
    else if (x < -half + 12) { const t = (-half + 12 - x) / 12; r = R * (1 - 0.82 * Math.pow(t, 1.4)); }
    prof.push(new THREE.Vector2(Math.max(0.02, r), x));
  }
  const fus = new THREE.LatheGeometry(prof, 24).rotateZ(-Math.PI / 2);
  const white = new THREE.Color('#f3f4f6'), belly = new THREE.Color('#b9bec6'), stripe = new THREE.Color(livery), win = new THREE.Color('#1b2633');
  k.add(fus, M4(0, G, 0), (p) => {
    const y = p.y - G, x = p.x;
    if (y < -0.9) return belly;
    if (y > 0.25 && y < 0.62 && x > -half + 9 && x < half - 4.2 && Math.sin(x * Math.PI / 0.52) > 0.1) return win;
    if (x > half - 3.4 && y > 0.35 && y < 1.1 && Math.abs(p.z) < 1.3) return win;   // cockpit windows
    if (y > -0.75 && y < -0.35) return stripe;
    return white;
  });
  // the tail cone sweeps up: lift the last metres (a separate wedge reads as the APU cone)
  k.cyl(-half - 0.6, G + 0.9, 0, 0.12, 0.45, 2.2, '#d8dbe0', 10, 0, Math.PI / 2);
  // wings: swept, with dihedral; the planform extruded thin
  const wing = (span: number, root: number, tip: number, sweep: number, th: number) => {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(-root, 0); s.lineTo(-sweep - tip, span); s.lineTo(-sweep, span); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }).rotateX(Math.PI / 2);
  };
  for (const sg of [-1, 1]) {
    const w = wing(15.8, 6.6, 1.6, 7.2, 0.34); if (sg < 0) w.scale(1, 1, -1);
    k.add(w, M4(4.2, G - 0.95, sg * 1.6, 0, 1, 1, 1, sg * -0.085, 0), shade('#dfe2e6', '#9aa1aa'));
    // winglet
    k.box(4.2 - 7.2 - 1.2, G - 0.95 + 1.35 + 0.8, sg * 17.6, 1.2, 1.7, 0.12, livery);
    // engine on a pylon
    const ex = 5.6, ez = sg * 5.9, ey = G - 2.15;
    k.cyl(ex, ey, ez, 1.08, 1.0, 4.2, '#d9dce1', 18, 0, Math.PI / 2);
    k.cyl(ex + 2.11, ey, ez, 0.92, 0.92, 0.04, '#20252b', 18, 0, Math.PI / 2);
    k.cyl(ex - 2.4, ey, ez, 0.62, 0.35, 0.9, '#7d848c', 12, 0, Math.PI / 2);
    k.box(ex - 0.2, ey + 1.05, ez, 2.6, 0.9, 0.3, '#cfd3d8');
    // main gear
    k.cyl(0.2, 1.1, sg * 3.6, 0.12, 0.12, 2.2, '#3b3f45', 8);
    for (const dz of [-0.3, 0.3]) k.cyl(0.2, 0.56, sg * 3.6 + dz, 0.56, 0.56, 0.38, '#18191b', 14, Math.PI / 2);
  }
  // nose gear
  k.cyl(half - 5.2, 1.1, 0, 0.1, 0.1, 2.0, '#3b3f45', 8); k.cyl(half - 5.2, 0.38, 0, 0.38, 0.38, 0.42, '#18191b', 12, Math.PI / 2);
  // horizontal tail
  for (const sg of [-1, 1]) { const h = wing(6.1, 3.6, 1.3, 3.0, 0.22); if (sg < 0) h.scale(1, 1, -1); k.add(h, M4(-half + 6.2, G + 0.55, sg * 0.4, 0, 1, 1, 1, sg * -0.1, 0), '#e6e8eb'); }
  // fin in the airline's colour
  { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(-6.4, 0); s.lineTo(-8.6, 6.3); s.lineTo(-6.6, 6.3); s.closePath();
    k.add(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }), M4(-half + 8.6, G + 1.4, -0.15), livery); }
  return k.build();
}

// ---------- textures ----------
function curtainWall(night: boolean) {
  // one tile = one 3 m bay x one 4 m floor: tinted glass with mullions, a spandrel band, ceiling lights at night
  return canvasTex(128, 128, g => {
    if (night) {
      g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#ffe1a8'; g.fillRect(6, 20, 116, 86); g.fillStyle = '#fff3d6'; for (let x = 14; x < 120; x += 26) g.fillRect(x, 22, 14, 4);
      g.fillStyle = '#000'; g.fillRect(60, 20, 6, 86);
      return;
    }
    const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#5f7c93'); gr.addColorStop(0.55, '#3b5266'); gr.addColorStop(1, '#2b3a49');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(60, 0); g.lineTo(0, 90); g.fill();
    g.fillStyle = '#b9c0c6'; g.fillRect(0, 0, 128, 18); g.fillStyle = '#9aa2a9'; g.fillRect(0, 106, 128, 22);
    g.fillStyle = '#d7dce0'; g.fillRect(0, 0, 6, 128); g.fillRect(122, 0, 6, 128); g.fillRect(60, 18, 6, 88); g.fillRect(0, 16, 128, 4); g.fillRect(0, 104, 128, 4);
  });
}
function signTex(lines: { t: string; font: string; col: string; y: number }[], w: number, h: number, bg: string, border?: string) {
  return canvasTex(w, h, g => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = Math.max(3, h * 0.04); g.strokeRect(g.lineWidth, g.lineWidth, w - g.lineWidth * 2, h - g.lineWidth * 2); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const l of lines) { g.fillStyle = l.col; g.font = l.font; g.fillText(l.t, w / 2, l.y); }
  });
}
function stallTex() {
  const t = canvasTex(256, 256, g => {
    g.fillStyle = '#3d3f42'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { const v = 50 + Math.random() * 30; g.fillStyle = `rgba(${v},${v},${v + 2},0.5)`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
    g.fillStyle = '#e8e6df'; for (let x = 0; x <= 256; x += 32) g.fillRect(x - 1.5, 0, 3, 96); for (let x = 0; x <= 256; x += 32) g.fillRect(x - 1.5, 160, 3, 96);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
/** a quad on a vertical wall with UVs in tiles (u along the wall / tile, v up / tile) */
function wall(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, tu: number, tv: number) {
  const g = wallQuad(x0, z0, x1, z1, y0, y1), L = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L, nz = (x1 - x0) / L;
  g.setAttribute('normal', new THREE.Float32BufferAttribute([nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz], 3));   // the face the winding shows
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, L / tu, 0, L / tu, (y1 - y0) / tv, 0, (y1 - y0) / tv], 2)); return g;
}
function flat(x0: number, z0: number, x1: number, z1: number, y: number, tu = 1, tv = 1) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / tu, uv.getY(i) * (z1 - z0) / tv);
  return g;
}

/** The airport's name from the city plan (Reagan National in D.C.). */
const apName = (c3: any) => (c3 && c3.net && c3.net.plan && c3.net.plan.airport && c3.net.plan.airport.name) || 'Reagan National Airport';
export class Airport {
  c3: City3D; root = new THREE.Group(); planes!: THREE.InstancedMesh; glassDay!: THREE.MeshStandardMaterial; lights: THREE.Material[] = []; t = 0;
  lay: NonNullable<City3D['net']['airport']>; strobe!: THREE.InstancedMesh;
  constructor(c3: City3D) {
    this.c3 = c3; this.lay = c3.net.airport!; this.root.name = 'airport'; c3.scene.add(this.root);
    this.build();
  }
  add(g: THREE.BufferGeometry, m: THREE.Material, cast = true, recv = true) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; this.root.add(o); return o; }
  build() {
    const A = this.lay, c3 = this.c3, K = 0.15;
    const conc = new Kit(), metal = new Kit(), dark = new Kit(), paint = new Kit();
    const col = (x0: number, z0: number, x1: number, z1: number) => c3.colliders.push({ x0, z0, x1, z1 });
    // ---------- ground inside the kerbed blocks ----------
    { const lot = A.blocks.lot, ter = A.blocks.terminal, gar = A.blocks.garage;
      const stall = new THREE.MeshStandardMaterial({ map: stallTex(), roughness: 0.92 });
      this.add(flat(lot[0] + 4, lot[1] + 4, lot[2] - 4, lot[3] - 4, K + 0.02, 16, 16), stall, false);
      const paving = new THREE.MeshStandardMaterial({ color: '#c9c3b6', roughness: 0.9 });
      this.add(mergeGeometries([flat(ter[0] + 4, ter[1], ter[2] - 4, ter[3] - 4, K + 0.02), flat(gar[0] + 4, gar[1], gar[2] - 4, gar[3] - 4, K + 0.02)])!, paving, false);
      // apron (concrete), taxiway and runway (asphalt)
      const ap = A.apron, rw = A.runway, rz = A.runwayZ, W = A.runwayW;
      this.add(flat(ap[0], ap[1], ap[2], ap[3], 0.03), new THREE.MeshStandardMaterial({ color: '#b3b0a8', roughness: 0.95 }), false);
      const asph = new THREE.MeshStandardMaterial({ color: '#3a3c3f', roughness: 0.93 });
      this.add(mergeGeometries([flat(rw[0], rz - W / 2, rw[1], rz + W / 2, 0.04), flat(rw[0] + 200, A.taxiZ - 11, rw[1] - 20, A.taxiZ + 11, 0.035),
        flat(60, A.taxiZ + 8, 90, ap[1] + 2, 0.034), flat(250, A.taxiZ + 8, 280, ap[1] + 2, 0.034), flat(-60, rz + 10, -30, A.taxiZ, 0.036), flat(300, rz + 10, 330, A.taxiZ, 0.036)])!, asph, false);
      // markings
      for (let x = rw[0] + 120; x < rw[1] - 120; x += 60) paint.box(x, 0.06, rz, 30, 0.02, 0.9, '#f1f0ea');
      for (const end of [rw[0] + 12, rw[1] - 12]) for (let z = -W / 2 + 4; z <= W / 2 - 4; z += 3.4) if (Math.abs(z) > 3) paint.box(end, 0.06, rz + z, 30, 0.02, 1.7, '#f1f0ea');   // piano keys
      for (const end of [rw[0] + 330, rw[1] - 330]) for (const z of [-7, 7]) paint.box(end, 0.06, rz + z, 45, 0.02, 4, '#f1f0ea');   // aiming points
      for (const z of [-W / 2 + 1, W / 2 - 1]) paint.box((rw[0] + rw[1]) / 2, 0.06, rz + z, rw[1] - rw[0] - 10, 0.02, 0.9, '#f1f0ea');
      paint.box((rw[0] + 200 + rw[1] - 20) / 2, 0.05, A.taxiZ, rw[1] - rw[0] - 220, 0.02, 0.3, '#e7b928');
      // gate lead-in lines
      for (const gx of [95, 140, 185, 230]) paint.box(gx, 0.05, -175, 0.25, 0.02, 80, '#e7b928');
    }
    // ---------- terminal ----------
    const T = A.terminal, H = 16;
    { const glass = this.glassDay = new THREE.MeshStandardMaterial({ map: curtainWall(false), emissiveMap: curtainWall(true), emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0, roughness: 0.12, metalness: 0.55 });
      for (const t of [glass.map!, glass.emissiveMap!]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      this.lights.push(glass);
      this.add(mergeGeometries([wall(T[0], T[3], T[2], T[3], K, H, 3, 4), wall(T[2], T[1], T[0], T[1], K, H, 3, 4), wall(T[2], T[3], T[2], T[1], K, H, 3, 4), wall(T[0], T[1], T[0], T[3], K, H, 3, 4)])!, glass);
      col(T[0], T[1], T[2], T[3]);
      // roof slab with a deep white fascia, and the row of shallow domes
      conc.box((T[0] + T[2]) / 2, H + 0.6, (T[1] + T[3]) / 2, T[2] - T[0] + 3, 1.2, T[3] - T[1] + 3, shade('#eceae4', '#a9a69f'));
      const dome = new THREE.SphereGeometry(1, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2);
      for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) {
        const x = T[0] + 10 + i * (T[2] - T[0] - 20) / 8, z = T[1] + 11 + j * (T[3] - T[1] - 22) / 2;
        conc.add(dome, M4(x, H + 1.2, z, 0, 8.4, 2.6, 8.4), shade('#f4f2ec', '#cfcac0'));
        conc.cyl(x, H + 1.25, z, 8.6, 8.6, 0.3, '#d8d4cb', 20);
      }
      // columns along the façade
      for (let x = T[0]; x <= T[2] + 0.1; x += 15) conc.box(x, H / 2, T[3] + 0.4, 0.9, H, 0.9, '#e7e4dd');
      // departures canopy over the curb, on steel columns along the sidewalk, lit underneath
      const cz0 = A.frontZ - 9 - 1.2, cz1 = T[3];
      metal.box((T[0] + T[2]) / 2, 6.8, (cz0 + cz1) / 2, T[2] - T[0] + 10, 0.5, cz1 - cz0 + 0.4, shade('#dfe3e6', '#8d949b'));
      metal.box((T[0] + T[2]) / 2, 7.15, cz0 + 0.2, T[2] - T[0] + 10, 0.4, 0.4, '#a7aeb5');
      for (let x = T[0] + 5; x <= T[2] - 4; x += 15) { metal.cyl(x, 3.4, cz0 + 1.4, 0.22, 0.22, 6.8, '#8f979f', 10); col(x - 0.3, cz0 + 1.1, x + 0.3, cz0 + 1.7); }
      const glow = new THREE.MeshBasicMaterial({ color: '#fff4dc' }); this.lights.push(glow);
      const strips: THREE.BufferGeometry[] = []; for (let z = cz1 + 1.5; z < cz0 - 0.5; z += 2.6) strips.push(new THREE.BoxGeometry(T[2] - T[0], 0.05, 0.25).translate((T[0] + T[2]) / 2, 6.53, z));
      this.add(mergeGeometries(strips)!, glow, false, false);
      // signs: the name on the fascia, hanging DEPARTURES boards under the canopy
      const nameT = signTex([{ t: apName(this.c3).toUpperCase(), font: '700 74px "Public Sans", Arial, sans-serif', col: '#1c2b44', y: 64 }], 2048, 128, '#eceae4');
      this.add(new THREE.PlaneGeometry(90, 5.6).translate((T[0] + T[2]) / 2, H + 0.6, T[3] + 1.55 + 0.02), new THREE.MeshStandardMaterial({ map: nameT, roughness: 0.6 }), false);
      const depT = signTex([{ t: 'DEPARTURES', font: '800 54px Arial, sans-serif', col: '#ffffff', y: 40 }, { t: 'Ticketing · Check-in · Gates 1-4', font: '600 28px Arial, sans-serif', col: '#c7d3e6', y: 92 }], 512, 128, '#1d3a66');
      const depM = new THREE.MeshStandardMaterial({ map: depT, roughness: 0.5, emissive: '#ffffff', emissiveMap: depT, emissiveIntensity: 0.15 }); this.lights.push(depM);
      const boards: THREE.BufferGeometry[] = [];
      for (let x = T[0] + 20; x < T[2] - 10; x += 45) for (const f of [1, -1]) boards.push(new THREE.PlaneGeometry(6, 1.5).rotateY(f > 0 ? 0 : Math.PI).translate(x, 5.6, cz0 - 2 + f * 0.03));
      this.add(mergeGeometries(boards)!, depM, false, false);
      for (let x = T[0] + 20; x < T[2] - 10; x += 45) { metal.box(x - 2.5, 6.2, cz0 - 2, 0.05, 0.8, 0.05, '#555'); metal.box(x + 2.5, 6.2, cz0 - 2, 0.05, 0.8, 0.05, '#555'); }
      // the airside face: jet bridges to the gates
      for (const gx of [95, 140, 185, 230]) {
        const ax = gx + 12, az = T[1] - 0.5, bx = gx + 3.2, bz = -143.5, L = Math.hypot(bx - ax, bz - az), yaw = yawOf(bx - ax, bz - az);
        metal.box((ax + bx) / 2, 4.6, (az + bz) / 2, L, 2.8, 2.6, shade('#cdd2d6', '#7f868d'), yaw);
        metal.box(ax, 4.6, az - 2, 4, 3.4, 4, '#b8bec4');   // rotunda
        metal.cyl((ax + bx) / 2 + 1, 1.6, (az + bz) / 2, 0.3, 0.3, 3.2, '#6d747b', 8);
        dark.box((ax + bx) / 2 + 1, 0.45, (az + bz) / 2, 1.6, 0.8, 1.2, '#2a2c2f');
      }
    }
    // ---------- parking garage ----------
    { const Gr = A.garage, lv = [0, 3.2, 6.4, 9.6, 12.8];
      for (const y of lv.slice(1)) conc.box((Gr[0] + Gr[2]) / 2, K + y, (Gr[1] + Gr[3]) / 2, Gr[2] - Gr[0], 0.36, Gr[3] - Gr[1], shade('#c8c4bb', '#8d8a84'));
      for (const y of lv.slice(1)) for (const [x0, z0, x1, z1] of [[Gr[0], Gr[1], Gr[2], Gr[1]], [Gr[0], Gr[3], Gr[2], Gr[3]], [Gr[0], Gr[1], Gr[0], Gr[3]], [Gr[2], Gr[1], Gr[2], Gr[3]]])
        conc.box((x0 + x1) / 2, K + y + 0.75, (z0 + z1) / 2, Math.max(0.3, x1 - x0), 1.1, Math.max(0.3, z1 - z0), shade('#d6d2c9', '#9a968e'));
      for (let x = Gr[0] + 1; x <= Gr[2] - 1 + 0.1; x += (Gr[2] - Gr[0] - 2) / 7) for (let z = Gr[1] + 1; z <= Gr[3] - 1 + 0.1; z += (Gr[3] - Gr[1] - 2) / 10) conc.box(x, K + 6.4, z, 0.6, 12.8, 0.6, '#bdb9b0');
      // stair and lift towers at two corners
      for (const [x, z] of [[Gr[0] + 3, Gr[3] - 3], [Gr[2] - 3, Gr[1] + 3]]) conc.box(x, K + 8, z, 6, 16, 6, shade('#a9a69f', '#77746e'));
      col(Gr[0], Gr[1], Gr[2], Gr[3]);
      const pT = signTex([{ t: 'P', font: '900 150px Arial, sans-serif', col: '#fff', y: 100 }, { t: 'PARKING', font: '800 40px Arial, sans-serif', col: '#fff', y: 205 }], 256, 256, '#1e55a8');
      const pM = new THREE.MeshStandardMaterial({ map: pT, emissive: '#ffffff', emissiveMap: pT, emissiveIntensity: 0.15 }); this.lights.push(pM);
      this.add(new THREE.PlaneGeometry(5, 5).rotateY(-Math.PI / 2).translate(Gr[0] - 0.4, K + 14.5, Gr[3] - 12), pM, false);
    }
    // ---------- parked cars: an instanced body and greenhouse (lot, garage decks) ----------
    { const spots: [number, number, number, number][] = [];   // x, y, z, yaw
      const lot = A.blocks.lot;
      for (let x = lot[0] + 8; x < lot[2] - 6; x += 2.75) for (const z of [lot[1] + 8.5, lot[1] + 24.5]) if (Math.random() < 0.72) spots.push([x, K + 0.02, z, Math.PI / 2]);
      const Gr = A.garage;
      for (const y of [3.2, 6.4, 9.6, 12.8]) for (let z = Gr[1] + 5; z < Gr[3] - 5; z += 2.7) for (const x of [Gr[0] + 5, Gr[2] - 5, Gr[0] + 24, Gr[2] - 24]) if (Math.random() < (y > 12 ? 0.35 : 0.7)) spots.push([x, K + y + 0.18, z, 0]);
      const bodyG = new THREE.BoxGeometry(4.5, 0.8, 1.8).translate(0, 0.62, 0), cabG = new THREE.BoxGeometry(2.4, 0.62, 1.62).translate(-0.25, 1.32, 0);
      const body = new THREE.InstancedMesh(bodyG, new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.4 }), spots.length);
      const cab = new THREE.InstancedMesh(cabG, new THREE.MeshStandardMaterial({ color: '#1d242c', roughness: 0.1, metalness: 0.5 }), spots.length);
      const pal = ['#d9d6cf', '#1d1f23', '#8a9099', '#a33b32', '#2f4a6b', '#e9e6df', '#5c6670', '#2f5d50', '#7a2230'];
      spots.forEach(([x, y, z, yaw], i) => { const m = M4(x, y, z, yaw); body.setMatrixAt(i, m); cab.setMatrixAt(i, m); body.setColorAt(i, new THREE.Color(pal[(i * 7) % pal.length])); });
      body.castShadow = true; body.receiveShadow = true; cab.castShadow = true; this.root.add(body, cab);
    }
    // ---------- guide sign over the access road ----------
    { const x = A.accessX, z = -12;
      metal.box(x - 10.5, 3.4, z, 0.4, 6.8, 0.4, '#8f979f'); metal.box(x + 10.5, 3.4, z, 0.4, 6.8, 0.4, '#8f979f'); metal.box(x, 6.6, z, 21.4, 0.4, 0.5, '#8f979f');
      const t = signTex([{ t: apName(this.c3), font: '700 64px "Public Sans", Arial, sans-serif', col: '#fff', y: 70 }, { t: '✈  Terminal  ·  Parking  ·  Rental Car Return', font: '600 40px Arial, sans-serif', col: '#fff', y: 160 }], 1024, 232, '#0f6a3a', '#ffffff');
      const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.08 }); this.lights.push(m);
      this.add(new THREE.PlaneGeometry(14, 3.2).translate(x, 6.6, z + 0.3), m, false);
    }
    // ---------- fence ----------
    { const F = A.fenceZ, q: THREE.BufferGeometry[] = [], seg = (x0: number, z0: number, x1: number, z1: number) => {
        q.push(wallQuad(x0, z0, x1, z1, 0, 2.6));
        const L = Math.hypot(x1 - x0, z1 - z0); for (let s = 0; s <= L; s += 3) metal.cyl(x0 + (x1 - x0) * s / L, 1.4, z0 + (z1 - z0) * s / L, 0.04, 0.04, 2.8, '#9aa0a5', 6);
        metal.tube([[x0, 2.75, z0], [x1, 2.75, z1]], 0.03, '#8a9095', 2, 4);
      };
      seg(A.apron[0], F, T[0], F); seg(T[2], F, A.land[2], F); seg(A.land[0] - 1, F, A.land[0] - 1, -1); seg(A.land[2], F, A.land[2], -1);
      seg(A.apron[0], F, A.apron[0], A.runwayZ + 30); seg(A.apron[0], A.runwayZ + 30, A.runway[0], A.runwayZ + 30);
      this.add(mergeGeometries(q)!, chainLink(), false, false);
    }
    // ---------- control tower and windsock ----------
    { const [x, z] = A.tower;
      conc.box(x, 3, z + 10, 22, 6, 14, shade('#d2cdc2', '#8f8b83'));
      conc.cyl(x, 23, z, 3.6, 3.0, 40, shade('#e1ddd4', '#a29e96'), 16);
      conc.cyl(x, 43.4, z, 4.6, 6.6, 1.2, '#d9d5cc', 8);
      dark.cyl(x, 46.5, z, 6.6, 7.6, 5, '#1f2c38', 8);
      conc.cyl(x, 49.4, z, 7.9, 7.4, 0.8, '#e8e5de', 8);
      metal.cyl(x, 53, z, 0.12, 0.12, 6.5, '#b0b5ba', 6);
      metal.cyl(80, 2.6, A.taxiZ + 24, 0.06, 0.06, 5.2, '#c9ced2', 6);
      paint.cyl(81.6, 5.1, A.taxiZ + 24, 0.45, 0.22, 3, '#ff6a1a', 10, 0, Math.PI / 2 - 0.15);
    }
    const mk = (k: Kit, m: THREE.Material, cast = true) => { if (k.parts.length) this.add(k.build(), m, cast); };
    mk(conc, vcMat('matte')); mk(metal, vcMat('metal')); mk(paint, vcMat('paint'), false);
    if (dark.parts.length) this.add(dark.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.7 }));
    // ---------- runway, taxiway and apron lights ----------
    { const pts: V3[] = [], blue: V3[] = [];
      for (let x = A.runway[0]; x <= A.runway[1]; x += 60) for (const z of [-A.runwayW / 2 - 1.5, A.runwayW / 2 + 1.5]) pts.push([x, 0.25, A.runwayZ + z]);
      for (let x = A.runway[0] + 200; x <= A.runway[1] - 20; x += 45) for (const z of [-12, 12]) blue.push([x, 0.2, A.taxiZ + z]);
      const lamp = (list: V3[], color: string) => {
        const m = new THREE.MeshBasicMaterial({ color }); const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), m, list.length);
        list.forEach((p, i) => im.setMatrixAt(i, M4(p[0], p[1], p[2]))); this.root.add(im); return im;
      };
      lamp(pts, '#fff6d8'); lamp(blue, '#3d7bff');
      // red obstruction light on the tower and white strobes on the moving planes
      this.strobe = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 5); this.strobe.frustumCulled = false; this.root.add(this.strobe);
    }
    // ---------- airliners: four at the gates, two flying the loop ----------
    // the livery colour sits in the vertex colours: the parked planes share one instanced geometry, the movers get their own
    const geos = ['#1f4fa3', '#c8202f', '#0e7c7b'].map(l => airliner(l));
    this.planes = new THREE.InstancedMesh(geos[0], vcMat('paint'), 4); this.planes.castShadow = true; this.planes.receiveShadow = true;
    [95, 140, 185, 230].forEach((gx, i) => this.planes.setMatrixAt(i, M4(gx, 0.03, -158.8, -Math.PI / 2)));
    this.root.add(this.planes);
    this.movers = [new THREE.Mesh(geos[1], vcMat('paint')), new THREE.Mesh(geos[2], vcMat('paint'))];
    for (const m of this.movers) { m.castShadow = true; m.matrixAutoUpdate = false; this.root.add(m); }
  }
  movers: THREE.Mesh[] = [];
  /** World position, heading and pitch of mover k at time t (s): a 90 s loop each, half a loop apart. */
  flight(k: number, t: number) {
    const A = this.lay, z = A.runwayZ, ph = ((t + k * 45) % 90 + 90) % 90;
    if (k === 0) {
      // arrival from the east over the river: 3 degree glideslope, flare, touchdown at x = 300, roll-out to taxi speed
      const vA = 68, x0 = 2700, xT = 300, tT = (x0 - xT) / vA;
      if (ph < tT) { const x = x0 - vA * ph, y = (x - xT) * Math.tan(3 * Math.PI / 180) + Math.max(0, 1 - (x - xT) / 300) * 0; return { x, y: Math.max(0.05, y), z, yaw: Math.PI, pitch: x - xT < 260 ? 0.07 : 0.035, on: true }; }
      const tr = ph - tT, a = 2.1, v = Math.max(12, vA - a * tr), s = tr < (vA - 12) / a ? vA * tr - a * tr * tr / 2 : (vA * vA - 144) / (2 * a) + 12 * (tr - (vA - 12) / a);
      const x = xT - s; return { x, y: 0.05, z, yaw: Math.PI, pitch: tr < 2.5 ? 0.06 * (1 - tr / 2.5) : 0, on: x > A.runway[0] + 300 && ph < 85, v };
    }
    // departure toward the east: line up, roll, rotate at 75 m/s, climb out over the river and the city
    const x0 = A.runway[0] + 200, a = 2.3;
    if (ph < 6) return { x: x0, y: 0.05, z, yaw: 0, pitch: 0, on: ph > 1 };
    const tr = ph - 6, tR = 75 / a;
    if (tr < tR) { const x = x0 + a * tr * tr / 2, rot = Math.max(0, (tr - tR + 2.5) / 2.5); return { x, y: 0.05, z, yaw: 0, pitch: rot * 0.12, on: true }; }
    const tc = tr - tR, xR = x0 + 75 * 75 / (2 * a), x = xR + 80 * tc, y = 0.05 + Math.min(tc * 6.5, 60 + tc * 9) * (1 - Math.exp(-tc * 0.8));
    return { x, y, z, yaw: 0, pitch: 0.17, on: x < 4200 };
  }
  update(dt: number) {
    this.t += dt;
    const n = this.c3.night(), day = 1 - n;
    for (const m of this.lights) {
      if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) { const s = m as THREE.MeshStandardMaterial; s.emissiveIntensity = s === this.glassDay ? n * 0.9 : 0.15 + n * 1.2; }
      else (m as THREE.MeshBasicMaterial).color.setScalar(0.75 + n * 0.25);
    }
    void day;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    let si = 0; const blink = Math.floor(this.t * 1.1) % 2 === 0 && (this.t * 1.1) % 1 < 0.12;
    for (let k = 0; k < 2; k++) {
      const f = this.flight(k, this.t), o = this.movers[k];
      o.visible = f.on;
      // pitch about the main gear (a little behind the middle), so rotation lifts the nose rather than sinking the tail
      e.set(0, f.yaw, f.pitch, 'YXZ'); q.setFromEuler(e); p.set(f.x, f.y, f.z);
      m4.compose(p, q, one); o.matrix.copy(m4); o.matrixWorldNeedsUpdate = true;
      if (f.on && blink) { const c = Math.cos(f.yaw), sn = Math.sin(f.yaw), lx = -3.6; for (const lz of [-17.7, 17.7]) this.strobe.setMatrixAt(si++, M4(f.x + lx * c + lz * sn, f.y + G + 0.4, f.z - lx * sn + lz * c)); }
    }
    if (Math.sin(this.t * 3) > 0) this.strobe.setMatrixAt(si++, M4(this.lay.tower[0], 56.4, this.lay.tower[1], 0, 0.7, 0.7, 0.7));
    this.strobe.count = si; this.strobe.instanceMatrix.needsUpdate = true;
    (this.strobe.material as THREE.MeshBasicMaterial).color.set(si && Math.sin(this.t * 3) > 0 && !blink ? '#ff2a1a' : '#ffffff');
  }
}
