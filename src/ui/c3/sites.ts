// Car places in the 3D city: gas stations (canopy over pump islands, a food mart, a price pylon) and the auto shop
// (service bays with roll-up doors, a car up on a lift, a tyre rack), built on the empty lots the places sit on
// (src/config/city.ts PLACES kinds 'gas' and 'mechanic'), plus the airport (airport.ts). Everything is merged into
// a handful of draw calls across all sites. Built before the street-life modules so their construction sites
// skip these lots (they look for empty lots without colliders).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { City3D } from '../city3d';
import { Kit, vcMat, shade, canvasTex, yawOf } from './streetkit';
import { Airport } from './airport';
import { gasPrice } from '../../sim/carcare';

export interface SiteDef { kind: 'gas' | 'mechanic'; name: string; i: number; j: number; k: number }
/** The car places on lots (kept in step with PLACES in src/config/city.ts). */
export const DC_SITES: SiteDef[] = [
  { kind: 'gas', name: 'Crystal City Fuel', i: 3, j: 1, k: 3 },
  { kind: 'gas', name: 'Rosslyn Gas & Go', i: 3, j: 7, k: 2 },
  { kind: 'gas', name: 'Capitol Hill Fuel', i: 12, j: 1, k: 3 },
  { kind: 'mechanic', name: 'Potomac Auto Care', i: 3, j: 7, k: 3 },
];

function sign(lines: { t: string; font: string; col: string; y: number }[], w: number, h: number, bg: string | CanvasGradient | null, draw?: (g: CanvasRenderingContext2D) => void) {
  return canvasTex(w, h, g => {
    if (bg) { g.fillStyle = bg as string; g.fillRect(0, 0, w, h); }
    draw?.(g); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const l of lines) { g.fillStyle = l.col; g.font = l.font; g.fillText(l.t, w / 2, l.y); }
  });
}

export class Sites {
  c3: City3D; airport: Airport | null = null; lit: THREE.Material[] = [];
  constructor(c3: City3D) {
    this.c3 = c3;
    const dc = !!c3.net.plan.airport;
    if (dc) this.build(DC_SITES);
    if (c3.net.airport) { try { this.airport = new Airport(c3); } catch (e) { console.warn('airport failed', e); } }
  }
  build(defs: SiteDef[]) {
    const c3 = this.c3, Gd = c3.map.grid, K = 0.17;
    const conc = new Kit(), metal = new Kit(), paint = new Kit(), glass = new Kit();
    const glow: THREE.BufferGeometry[] = [], priceQ: THREE.BufferGeometry[] = [], martQ: THREE.BufferGeometry[] = [], shopQ: THREE.BufferGeometry[] = [], doorQ: THREE.BufferGeometry[] = [];
    for (const d of defs) {
      const b = c3.map.blocks.find((q: any) => q.i === d.i && q.j === d.j); if (!b || !b.lots || b.lots[d.k]) continue;   // the lot must be empty
      const x0 = Gd.road + d.i * Gd.pitch + (d.k % 2) * Gd.block / 2, z0 = Gd.road + d.j * Gd.pitch + Math.floor(d.k / 2) * Gd.block / 2, S = Gd.block / 2;
      const side = d.k < 2 ? 'S' : d.k === 3 ? 'E' : 'W';
      // local frame: u from the street edge into the lot, v along the street
      const [bx, bz, ix, iz] = side === 'E' ? [x0 + S, z0 + S / 2, -1, 0] : side === 'W' ? [x0, z0 + S / 2, 1, 0] : [x0 + S / 2, z0, 0, 1];
      const ax = -iz, az = ix;   // along
      const P = (u: number, v: number) => [bx + ix * u + ax * v, bz + iz * u + az * v] as [number, number];
      const yaw = yawOf(ix, iz);
      const box = (k: Kit, u: number, y: number, v: number, su: number, sy: number, sv: number, col: any) => { const [x, z] = P(u, v); k.box(x, y, z, su, sy, sv, col, yaw); };
      const collide = (u0: number, v0: number, u1: number, v1: number) => { const [xa, za] = P(u0, v0), [xb, zb] = P(u1, v1); c3.colliders.push({ x0: Math.min(xa, xb), z0: Math.min(za, zb), x1: Math.max(xa, xb), z1: Math.max(za, zb) }); };
      const quad = (list: THREE.BufferGeometry[], u: number, v: number, y: number, w: number, h: number, faceStreet = true) => {
        const [x, z] = P(u, v); list.push(new THREE.PlaneGeometry(w, h).rotateY(Math.atan2(faceStreet ? -ix : ix, faceStreet ? -iz : iz)).translate(x, y, z));
      };
      // forecourt slab
      box(conc, (4 + S) / 2, K + 0.02, 0, S - 4, 0.04, S - 0.2, '#b9b6ae');
      if (d.kind === 'gas') {
        // canopy on four columns, lit underneath
        box(metal, 14, 5.6, 0, 12, 0.7, 24, shade('#f4f4f2', '#9aa0a6'));
        box(paint, 14, 5.75, 0, 12.1, 0.35, 24.1, '#c8202f');
        for (const [u, v] of [[10, -8], [10, 8], [18, -8], [18, 8]]) { box(metal, u, 2.7, v, 0.45, 5.4, 0.45, '#d8dbde'); collide(u - 0.3, v - 0.3, u + 0.3, v + 0.3); }
        { const [x, z] = P(14, 0); for (let k = -1; k <= 1; k++) glow.push(new THREE.BoxGeometry(10, 0.04, 0.5).rotateY(yaw).translate(x + ax * k * 7, 5.23, z + az * k * 7)); }
        // pump islands, two pumps each
        for (const v of [-5, 5]) {
          box(conc, 14, K + 0.1, v, 8, 0.2, 1.4, '#cfcbc2'); collide(10, v - 0.7, 18, v + 0.7);
          for (const u of [11.5, 16.5]) {
            box(metal, u, K + 1.0, v, 0.9, 1.8, 0.7, shade('#eceef0', '#8d949b')); box(paint, u, K + 1.85, v, 0.95, 0.25, 0.75, '#c8202f');
            box(glass, u, K + 1.45, v + 0.36, 0.5, 0.35, 0.02, '#1b2a33'); box(glass, u, K + 1.45, v - 0.36, 0.5, 0.35, 0.02, '#1b2a33');
            box(metal, u - 0.3, K + 1.2, v + 0.42, 0.08, 0.5, 0.06, '#1d1f22'); box(metal, u + 0.3, K + 1.2, v - 0.42, 0.08, 0.5, 0.06, '#1d1f22');
          }
          box(paint, 9.6, K + 0.5, v, 0.3, 0.9, 0.3, '#f2c418'); box(paint, 18.4, K + 0.5, v, 0.3, 0.9, 0.3, '#f2c418');   // bollards
        }
        // food mart at the back
        box(conc, 30, K + 2.3, 0, 8, 4.6, 22, shade('#e2ddd2', '#a49f95')); collide(26, -11, 34, 11);
        box(paint, 25.9, K + 4.1, 0, 0.3, 0.9, 22.2, '#c8202f');
        box(glass, 25.95, K + 1.6, -3, 0.06, 2.6, 12, '#22323e');
        quad(martQ, 25.7, 0, K + 4.1, 14, 0.85);
        // price pylon at the corner
        box(metal, 5.5, 3.2, 15, 0.35, 6.4, 0.35, '#7d858c');
        box(metal, 5.5, 5.4, 15, 0.3, 3.2, 2.6, '#1d2024'); quad(priceQ, 5.33, 15, 5.4, 2.4, 3.0); quad(priceQ, 5.67, 15, 5.4, 2.4, 3.0, false);
        collide(5.2, 14.7, 5.8, 15.3);
      } else {
        // the shop: three service bays facing the street
        box(conc, 25, K + 3.3, 0, 18, 6.6, 28, shade('#d6cfc2', '#9b958b')); collide(16, -14, 34, 14);
        box(paint, 15.9, K + 5.9, 0, 0.3, 1.1, 28.2, '#1f4f8f');
        for (const [v, open] of [[-8.5, false], [0, true], [8.5, false]] as [number, boolean][]) {
          if (open) { box(glass, 16.05, K + 2.2, v, 0.04, 4.2, 5.8, '#14171a'); box(metal, 20, K + 1.4, v, 4.4, 0.14, 2.0, '#c33'); box(metal, 20, K + 0.7, v, 0.25, 1.4, 0.25, '#555');
            box(paint, 20, K + 2.1, v, 4.4, 1.0, 1.8, '#8a9099'); box(glass, 19.8, K + 2.85, v, 2.2, 0.6, 1.6, '#1d242c'); }
          else quad(doorQ, 15.88, v, K + 2.2, 5.8, 4.2);
        }
        quad(shopQ, 15.7, 0, K + 5.9, 22, 1.0);
        // tyre rack by the door
        for (let k = 0; k < 6; k++) { const [x, z] = P(15, -13 + (k % 3) * 0.8); metal.cyl(x, K + 0.35 + Math.floor(k / 3) * 0.7, z, 0.34, 0.34, 0.24, '#1a1b1d', 14, Math.PI / 2, 0, yaw); }
        collide(14.5, -13.5, 15.5, -11.2);
        box(conc, 30, K + 0.02, 18, 10, 0.04, 6, '#b0aca4');
      }
    }
    const add = (g: THREE.BufferGeometry, m: THREE.Material, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; c3.scene.add(o); return o; };
    if (conc.parts.length) add(conc.build(), vcMat('matte'));
    if (metal.parts.length) add(metal.build(), vcMat('metal'));
    if (paint.parts.length) add(paint.build(), vcMat('paint'));
    if (glass.parts.length) add(glass.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.6 }));
    const litMat = (t: THREE.Texture, rough = 0.5) => { const m = new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.12, roughness: rough }); this.lit.push(m); return m; };
    if (glow.length) { const m = new THREE.MeshBasicMaterial({ color: '#fffaf0' }); add(mergeGeometries(glow)!, m, false); }
    if (priceQ.length) {
      const reg = gasPrice('sedan'), pre = gasPrice('coupe');
      const t = sign([{ t: 'FUEL', font: '900 56px Arial, sans-serif', col: '#ffffff', y: 46 },
        { t: 'REGULAR', font: '700 30px Arial, sans-serif', col: '#ffffff', y: 118 }, { t: reg.toFixed(2) + '⁹', font: '800 72px "Courier New", monospace', col: '#ff3b2a', y: 172 },
        { t: 'PREMIUM', font: '700 30px Arial, sans-serif', col: '#ffffff', y: 238 }, { t: pre.toFixed(2) + '⁹', font: '800 72px "Courier New", monospace', col: '#ff3b2a', y: 292 }], 256, 320, '#111417',
        g => { g.fillStyle = '#c8202f'; g.fillRect(0, 0, 256, 90); });
      add(mergeGeometries(priceQ)!, litMat(t), false);
    }
    if (martQ.length) add(mergeGeometries(martQ)!, litMat(sign([{ t: 'FUEL  ·  FOOD MART  ·  ATM', font: '800 46px Arial, sans-serif', col: '#ffffff', y: 32 }], 1024, 64, '#c8202f')), false);
    if (shopQ.length) add(mergeGeometries(shopQ)!, litMat(sign([{ t: 'POTOMAC AUTO CARE', font: '800 48px Arial, sans-serif', col: '#ffffff', y: 22 }, { t: 'TIRES · BRAKES · OIL · BODY · PERFORMANCE', font: '700 16px Arial, sans-serif', col: '#cfe0ff', y: 52 }], 1024, 64, '#1f4f8f')), false);
    if (doorQ.length) add(mergeGeometries(doorQ)!, new THREE.MeshStandardMaterial({ map: canvasTex(128, 96, g => { g.fillStyle = '#d9dcdf'; g.fillRect(0, 0, 128, 96); g.fillStyle = '#b9bdc1'; for (let y = 0; y < 96; y += 6) g.fillRect(0, y, 128, 1.5); g.fillStyle = '#3a4650'; g.fillRect(10, 30, 108, 14); }), roughness: 0.5, metalness: 0.4 }), false);
  }
  update(dt: number) {
    const n = this.c3.night();
    for (const m of this.lit) (m as THREE.MeshStandardMaterial).emissiveIntensity = 0.12 + n * 1.3;
    this.airport?.update(dt);
  }
}
