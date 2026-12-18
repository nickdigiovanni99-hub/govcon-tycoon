// Street furniture and clutter by district density (city detail bible, sections 6 and 8): bike racks with
// locked bikes, parking meters and pay stations, USPS collection boxes, planters, solar trash compactors,
// security bollards at federal buildings, rental scooters (some knocked over), shopping carts, bagged trash,
// litter (cups, cans, bags, boxes, paper), traffic cones, dumpsters, front yards with fences, and one
// construction site per district (tower crane, concrete frame, scaffold with netting, plywood hoarding,
// porta-potty, roll-off dumpster). roads.ts already places lamps, signals, signs, hydrants, benches, bins,
// news boxes, bus shelters, Mall bollards and street trees: nothing here duplicates those.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit, M4, Scatter, Districts, DENSITY, streetCtx, blob, vcMat, shade, yawOf, rng, chainLink, wallQuad, canvasTex, type StreetHost, type Side, type District, type V3 } from './streetkit';

// ---------- shapes (local +x faces the road unless noted) ----------
const G: Record<string, () => THREE.BufferGeometry> = {
  meter() {
    const k = new Kit();
    k.cyl(0, 0.6, 0, 0.035, 0.03, 1.2, '#3a3d3f', 8);
    k.box(0, 1.33, 0, 0.16, 0.3, 0.2, shade('#4b5054', '#2c2f31')); k.ell(0, 1.48, 0, 0.08, 0.06, 0.1, '#55595d', 10, 6);
    k.box(0.081, 1.38, 0, 0.005, 0.08, 0.12, '#1d2a2a'); k.box(0.082, 1.27, 0, 0.006, 0.05, 0.05, '#c9b45a');   // screen, card slot
    k.box(0, 1.53, 0, 0.17, 0.02, 0.21, '#c7c9c6');
    return k.build();
  },
  paystation() {
    const k = new Kit();
    k.box(0, 0.05, 0, 0.42, 0.1, 0.32, '#5a5d5e');
    k.box(0, 0.85, 0, 0.36, 1.5, 0.26, shade('#2f4f6f', '#1e3346')); k.box(0, 1.65, 0, 0.4, 0.1, 0.3, '#22384e');
    k.box(0.135, 1.25, 0, 0.01, 0.22, 0.17, '#0f1a1c'); k.box(0.135, 1.0, 0, 0.012, 0.12, 0.1, '#c6c8c4'); k.box(0.135, 1.5, 0, 0.01, 0.1, 0.2, '#e7e3d8');
    k.box(0, 1.72, 0, 0.05, 0.05, 0.3, '#1a1d1f');   // solar strip
    return k.build();
  },
  rack() { // inverted-U staple, plane along local x
    const k = new Kit(), pts: V3[] = [[-0.38, 0, 0], [-0.38, 0.6, 0], [-0.34, 0.8, 0], [-0.2, 0.86, 0], [0.2, 0.86, 0], [0.34, 0.8, 0], [0.38, 0.6, 0], [0.38, 0, 0]];
    k.tube(pts, 0.027, '#a9afb2', 18, 8);
    return k.build();
  },
  bike() { // bicycle along local x; frame colour comes from the instance colour
    const k = new Kit(), tyre = '#1a1a1a', fr = '#ffffff';
    for (const x of [-0.52, 0.52]) { k.add(new THREE.TorusGeometry(0.33, 0.022, 4, 18), M4(x, 0.35, 0), tyre); k.add(new THREE.TorusGeometry(0.3, 0.008, 3, 14), M4(x, 0.35, 0), '#9a9a9a'); k.cyl(x, 0.35, 0, 0.03, 0.03, 0.08, '#888', 8, Math.PI / 2); }
    const bb: V3 = [0, 0.3, 0], st: V3 = [-0.12, 0.82, 0], hd: V3 = [0.42, 0.85, 0];
    k.tube([[-0.52, 0.35, 0], bb], 0.016, fr, 2, 5); k.tube([bb, st], 0.019, fr, 2, 5); k.tube([st, hd], 0.018, fr, 2, 5); k.tube([bb, [0.4, 0.78, 0]], 0.022, fr, 2, 5);
    k.tube([[-0.52, 0.35, 0], st], 0.014, fr, 2, 5); k.tube([hd, [0.52, 0.35, 0]], 0.016, fr, 2, 5);
    k.cyl(-0.14, 0.92, 0, 0.012, 0.012, 0.16, '#777', 5); k.box(-0.16, 1.0, 0, 0.24, 0.05, 0.09, '#1c1c1c');
    k.cyl(0.43, 0.95, 0, 0.014, 0.014, 0.2, '#777', 5); k.cyl(0.43, 1.04, 0, 0.012, 0.012, 0.52, '#333', 5, Math.PI / 2);
    k.cyl(0, 0.3, 0, 0.07, 0.07, 0.02, '#555', 12, Math.PI / 2);
    return k.build();
  },
  mailbox() {
    const k = new Kit(), blue = shade('#24508f', '#163460');
    for (const [x, z] of [[-0.19, -0.21], [0.19, -0.21], [-0.19, 0.21], [0.19, 0.21]]) k.box(x, 0.12, z, 0.06, 0.24, 0.06, '#1d3d6c');
    k.box(0, 0.68, 0, 0.44, 0.88, 0.5, blue);
    k.add(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 16, 1, false, 0, Math.PI), M4(0, 1.12, 0, 0, 1, 1, 1, Math.PI / 2, 0).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)), blue);
    k.box(0.225, 0.98, 0, 0.02, 0.05, 0.36, '#163460'); k.box(0.23, 1.05, 0, 0.03, 0.1, 0.3, '#2a5aa0');   // pull-down chute
    k.box(0.226, 0.7, 0.13, 0.005, 0.16, 0.12, '#e9ecef'); k.box(0.226, 0.45, -0.05, 0.005, 0.07, 0.3, '#f0f0ee');   // eagle decal, label
    return k.build();
  },
  planter() {
    const k = new Kit(), c = shade('#b8b2a6', '#8a8479');
    k.box(0, 0.32, 0, 1.2, 0.64, 1.2, c); k.box(0, 0.66, 0, 1.26, 0.06, 1.26, '#c4beb2'); k.box(0, 0.62, 0, 1.08, 0.02, 1.08, '#3c2f25');
    const r = rng(55);
    for (const [x, y, z, s] of [[0, 1.0, 0, 0.5], [0.28, 0.85, 0.22, 0.32], [-0.3, 0.85, -0.2, 0.34], [0.25, 0.82, -0.3, 0.28], [-0.25, 0.83, 0.3, 0.3]]) {
      const g = blob(s, 2, (x, y, z) => 0.86 + 0.1 * Math.sin(x * 23 + z * 17) * Math.cos(y * 19) + r() * 0.06); g.scale(1, 0.85, 1);
      k.add(g, M4(x, y, z), (p, n) => new THREE.Color().setHSL(0.29, 0.42, 0.13 + 0.1 * Math.max(0, n.y)));
    }
    for (let q = 0; q < 10; q++) k.ell((r() - 0.5) * 0.9, 0.86 + r() * 0.3, (r() - 0.5) * 0.9, 0.05, 0.04, 0.05, q % 2 ? '#c9354a' : '#e9c43a', 5, 4);
    return k.build();
  },
  bigbelly() {
    const k = new Kit(), b = shade('#4b6a55', '#2f4537');
    k.box(0, 0.6, 0, 0.62, 1.2, 0.6, b); k.box(0, 1.24, 0.06, 0.66, 0.08, 0.66, '#3b5545');
    k.box(0, 1.34, -0.05, 0.6, 0.02, 0.56, '#16233a', 0, -0.3); k.box(0, 1.345, -0.05, 0.54, 0.01, 0.5, '#24365a', 0, -0.3);   // tilted solar panel
    k.box(0.312, 0.9, 0, 0.01, 0.28, 0.42, '#2a3a30'); k.box(0.318, 0.98, 0, 0.02, 0.04, 0.3, '#1b1f1c');   // hopper door
    k.box(0.312, 0.45, 0, 0.005, 0.16, 0.32, '#e8e5d8');
    return k.build();
  },
  fbollard() { const k = new Kit(); k.add(new THREE.CylinderGeometry(0.14, 0.14, 1.0, 10, 1, true), M4(0, 0.5, 0), '#c9cdcf'); k.add(new THREE.SphereGeometry(1, 10, 3, 0, Math.PI * 2, 0, Math.PI / 2), M4(0, 1.0, 0, 0, 0.14, 0.05, 0.14), '#d5d8da'); k.add(new THREE.CylinderGeometry(0.143, 0.143, 0.03, 10, 1, true), M4(0, 0.9, 0), '#7c8184'); return k.build(); },
  scooter() { // standing pose along local x; deck colour from instance colour
    const k = new Kit();
    k.box(0, 0.12, 0, 0.78, 0.05, 0.15, '#ffffff'); k.box(0, 0.095, 0, 0.7, 0.01, 0.13, '#222');
    for (const x of [-0.42, 0.42]) { k.add(new THREE.TorusGeometry(0.09, 0.03, 6, 14), M4(x, 0.1, 0), '#1a1a1a'); }
    k.tube([[0.38, 0.14, 0], [0.42, 0.6, 0], [0.45, 1.05, 0]], 0.02, '#2a2a2a', 4, 6);
    k.cyl(0.45, 1.06, 0, 0.016, 0.016, 0.5, '#2a2a2a', 6, Math.PI / 2); k.box(0.43, 0.85, 0, 0.04, 0.32, 0.07, '#ffffff');
    k.box(-0.42, 0.18, 0, 0.12, 0.04, 0.1, '#ffffff');
    return k.build();
  },
  cart() { // shopping cart along local x (handle at -x)
    const k = new Kit(), w = '#b9bfc2';
    const x0 = -0.45, x1 = 0.4, y0 = 0.42, y1 = 0.95, zb = 0.26, zt = 0.3;
    for (const s of [-1, 1]) { k.tube([[x0, y0, s * zb], [x1, y0 + 0.02, s * zb * 0.8]], 0.008, w, 1, 4); k.tube([[x0 - 0.06, y1, s * zt], [x1 + 0.04, y1, s * zt * 0.85]], 0.01, w, 1, 4); for (let q = 0; q <= 6; q++) { const t = q / 6; k.tube([[x0 + (x1 - x0) * t, y0 + 0.01, s * zb * (1 - 0.2 * t)], [x0 - 0.06 + (x1 + 0.1 - x0) * t, y1, s * zt * (1 - 0.15 * t)]], 0.005, w, 1, 3); } }
    for (let q = 0; q <= 5; q++) { const z = -0.26 + q * 0.104; k.tube([[x1, y0 + 0.02, z * 0.8], [x1 + 0.04, y1, z * 0.85]], 0.005, w, 1, 3); }
    for (let q = 0; q <= 5; q++) { const z = -0.26 + q * 0.104; k.tube([[x0, y0, z], [x1, y0 + 0.02, z * 0.8]], 0.005, w, 1, 3); }
    k.cyl(x0 - 0.14, y1 + 0.06, 0, 0.022, 0.022, 0.62, '#c8352e', 8, Math.PI / 2);   // handle
    for (const s of [-1, 1]) { k.tube([[x0 - 0.12, y1 + 0.05, s * 0.3], [x0 - 0.05, 0.12, s * 0.25]], 0.012, w, 1, 4); k.tube([[x1 - 0.05, y0, s * 0.2], [x1, 0.12, s * 0.2]], 0.012, w, 1, 4); k.tube([[x0 - 0.05, 0.12, s * 0.25], [x1, 0.12, s * 0.2]], 0.012, w, 1, 4); }
    for (const [x, z] of [[x0 - 0.05, -0.25], [x0 - 0.05, 0.25], [x1, -0.2], [x1, 0.2]]) k.cyl(x, 0.055, z, 0.055, 0.055, 0.03, '#222', 10, Math.PI / 2);
    return k.build();
  },
  cone() {
    const k = new Kit();
    k.box(0, 0.015, 0, 0.36, 0.03, 0.36, '#1d1d1d');
    k.cyl(0, 0.37, 0, 0.13, 0.025, 0.68, '#ee5a1c', 16);
    k.cyl(0, 0.42, 0, 0.098, 0.083, 0.08, '#f2f2ee', 16); k.cyl(0, 0.27, 0, 0.122, 0.107, 0.1, '#f2f2ee', 16);
    return k.build();
  },
  barrier() { // water-filled plastic barrier, along local z
    const k = new Kit(), c = shade('#f06a1c', '#b8460e');
    k.box(0, 0.25, 0, 0.45, 0.5, 1.8, c); k.box(0, 0.7, 0, 0.3, 0.4, 1.8, c); k.box(0, 0.93, 0, 0.18, 0.06, 1.7, '#f08a3c');
    k.box(0.16, 0.6, 0, 0.01, 0.12, 1.5, '#f4f4ef');
    return k.build();
  },
  dumpster() { // front-load commercial dumpster, lids on top, along local z
    const k = new Kit(), body = shade('#2f5a3e', '#1c3726');
    k.box(0, 0.62, 0, 1.15, 1.04, 1.85, body);
    k.box(0.02, 1.17, 0, 1.2, 0.06, 1.95, '#26492f');
    k.box(0.04, 1.215, -0.47, 1.2, 0.04, 0.92, '#1e2a24', 0, 0, -0.04); k.box(0.04, 1.215, 0.47, 1.2, 0.04, 0.92, '#1f2b25', 0, 0, -0.04);   // plastic lids
    for (const z of [-0.95, 0.95]) k.box(0, 0.62, z, 0.9, 0.18, 0.08, '#24452f');   // fork pockets
    for (const [x, z] of [[-0.45, -0.75], [0.45, -0.75], [-0.45, 0.75], [0.45, 0.75]]) k.cyl(x, 0.07, z, 0.07, 0.07, 0.05, '#222', 10, Math.PI / 2);
    k.box(0.582, 0.75, 0.3, 0.01, 0.3, 0.6, '#e8e2c8');   // hauler label
    return k.build();
  },
  rolloff() { // 20-yard roll-off container, along local z
    const k = new Kit(), body = shade('#2b5d8c', '#1b3d5d');
    k.box(0, 0.85, 0, 2.3, 1.5, 6.0, body);
    for (let q = -2; q <= 2; q++) for (const s of [-1, 1]) k.box(s * 1.17, 0.85, q * 1.2, 0.06, 1.5, 0.1, '#244e75');
    k.box(0, 1.62, 0, 2.38, 0.08, 6.05, '#214a70');
    k.box(0, 0.06, 0, 2.0, 0.12, 6.1, '#2a2a2a');
    // debris showing above the rim
    const r = rng(8); for (let q = 0; q < 16; q++) k.box((r() - 0.5) * 1.8, 1.55 + r() * 0.3, (r() - 0.5) * 5.4, 0.3 + r() * 0.9, 0.08 + r() * 0.15, 0.2 + r() * 1.2, ['#8a6a4a', '#9a9690', '#6b5a48', '#c8c2b4'][q % 4], r() * 3, (r() - 0.5) * 0.3);
    k.box(1.18, 1.0, 1.5, 0.02, 0.5, 2.2, '#f3f1ea');
    return k.build();
  },
  porta() {
    const k = new Kit(), b = shade('#2e64a8', '#1d4270');
    k.box(0, 0.06, 0, 1.12, 0.12, 1.12, '#1d3c62'); k.box(0, 1.15, 0, 1.08, 2.1, 1.08, b);
    k.ell(0, 2.24, 0, 0.6, 0.12, 0.6, '#e9ece9', 12, 6); k.cyl(-0.4, 2.35, -0.35, 0.05, 0.05, 0.4, '#d8dad8', 8);
    k.box(0.545, 1.12, 0, 0.01, 1.85, 0.82, '#2a5c9c'); k.box(0.555, 1.15, 0.3, 0.02, 0.12, 0.05, '#ddd'); k.box(0.553, 1.85, 0, 0.005, 0.1, 0.3, '#d8382d');
    return k.build();
  },
  trashbag() { // a lumpy black bag, gathered and tied at the top
    const k = new Kit(), r = rng(3);
    const g = blob(0.3, 3, (x, y, z) => { const t = Math.atan2(z, x); return (0.92 + 0.07 * Math.sin(t * 5 + y * 9) + 0.05 * Math.sin(x * 17 + z * 11) + r() * 0.015) * (y < 0 ? 0.95 : 1 - Math.max(0, y - 0.15) * 1.2); });
    g.scale(1, 0.85, 1); k.add(g, M4(0, 0.25, 0), '#141517');
    k.add(new THREE.ConeGeometry(0.05, 0.12, 7), M4(0, 0.52, 0), '#141517'); k.ell(0.03, 0.58, 0, 0.05, 0.025, 0.03, '#141517', 6, 4, 0, 0.5);
    return k.build();
  },
  cup() { const k = new Kit(); k.cyl(0, 0.0, 0, 0.04, 0.05, 0.14, '#f4f2ea', 10, Math.PI / 2 + 0.05); k.cyl(0, 0.0, 0.04, 0.05, 0.05, 0.03, '#2d6c4a', 10, Math.PI / 2); return k.build(); },
  can() { const k = new Kit(); k.cyl(0, 0, 0, 0.033, 0.033, 0.12, (p, n) => new THREE.Color(Math.abs(p.z) < 0.03 ? '#c43434' : '#c8c8c8'), 10, Math.PI / 2); return k.build(); },
  litterbag() { // white plastic bag, crumpled
    const k = new Kit(), r = rng(9), g = blob(0.12, 2, (x, y, z) => 0.7 + r() * 0.45);
    g.scale(1.3, 0.45, 1); g.translate(0, 0.04, 0); k.add(g, null, '#ecebe4'); return k.build();
  },
  box() { const k = new Kit(); k.box(0, 0.16, 0, 0.45, 0.32, 0.35, shade('#a87d4e', '#7a5a38')); k.box(0, 0.322, 0, 0.46, 0.005, 0.05, '#c9b48d'); return k.build(); },
  flatbox() { const k = new Kit(); k.box(0, 0.01, 0, 0.9, 0.02, 0.6, '#a2794d'); k.box(0.1, 0.022, 0, 0.3, 0.004, 0.2, '#6d5a40'); return k.build(); },
  paper() { const k = new Kit(); k.add(new THREE.PlaneGeometry(0.22, 0.3).rotateX(-Math.PI / 2), M4(0, 0.004, 0), '#f1efe6'); return k.build(); },
  pallet() { const k = new Kit(), w = shade('#b08d5e'); for (let q = 0; q < 7; q++) k.box(-0.5 + q * 0.166, 0.13, 0, 0.12, 0.02, 1.2, w); for (const z of [-0.55, 0, 0.55]) k.box(0, 0.07, z, 1.0, 0.1, 0.1, w); return k.build(); },
  cafe() { // bistro table with two chairs and a market umbrella (canopy colour from the instance colour)
    const k = new Kit(), iron = '#2a2c2e';
    k.cyl(0, 0.36, 0, 0.03, 0.03, 0.72, iron, 8); k.cyl(0, 0.02, 0, 0.22, 0.2, 0.04, iron, 12); k.cyl(0, 0.735, 0, 0.32, 0.32, 0.025, '#d9d6cf', 20);
    for (const s of [-1, 1]) {
      const z = s * 0.52; k.cyl(0, 0.45, z, 0.2, 0.2, 0.03, shade('#3b3f44'), 14);
      for (const [a, b] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) k.cyl(a, 0.22, z + b, 0.012, 0.012, 0.45, iron, 5);
      k.tube([[-0.16, 0.46, z + s * 0.16], [-0.12, 0.8, z + s * 0.2], [0.12, 0.8, z + s * 0.2], [0.16, 0.46, z + s * 0.16]], 0.012, iron, 10, 5);
    }
    k.cyl(0, 1.25, 0, 0.02, 0.02, 2.5, '#d8d2c2', 6);
    const can = new THREE.ConeGeometry(1.25, 0.5, 8, 1, true); k.add(can, M4(0, 2.35, 0), (p) => new THREE.Color(Math.abs(p.y - 2.1) < 0.04 ? '#cfcfcf' : '#ffffff'));
    k.add(new THREE.ConeGeometry(1.25, 0.5, 8, 1, true).scale(1, -1, 1), M4(0, 2.34, 0), '#d6d6d6');
    k.cyl(0, 2.62, 0, 0.04, 0.02, 0.08, '#d8d2c2', 6);
    return k.build();
  },
  aframe() { // sandwich board, panels face +x and -x
    const k = new Kit();
    for (const s of [-1, 1]) { k.box(s * 0.17, 0.48, 0, 0.03, 0.95, 0.62, '#2b2118', 0, 0, s * 0.18); k.box(s * 0.19, 0.5, 0, 0.012, 0.75, 0.5, (p) => new THREE.Color(p.y > 0.75 ? '#e8e2d0' : p.y > 0.55 ? '#c8a24a' : '#1c1f1e'), 0, 0, s * 0.18); }
    return k.build();
  },
  mattress() { // an old mattress: quilted ticking, piped edges, a stain
    const k = new Kit(), g = new THREE.BoxGeometry(1.4, 1.9, 0.22, 14, 18, 1);
    k.add(g, null, (p, n) => { if (Math.abs(n.z) < 0.5) return new THREE.Color('#9aa6b4'); const q = Math.abs(Math.sin(p.x * 11)) * Math.abs(Math.sin(p.y * 9.5)), st = Math.hypot(p.x - 0.25, p.y + 0.3) < 0.28 ? 0.78 : 1; return new THREE.Color(q > 0.25 ? '#e9e6dc' : '#b8c3cf').multiplyScalar(st * (0.92 + 0.08 * Math.sin(p.y * 40))); });
    for (const y of [-0.95, 0.95]) k.cyl(0, y, 0, 0.03, 0.03, 1.42, '#8794a3', 6, 0, Math.PI / 2);
    for (const x of [-0.7, 0.7]) k.cyl(x, 0, 0, 0.03, 0.03, 1.92, '#8794a3', 6);
    return k.build();
  },
  tire() { const k = new Kit(); k.add(new THREE.TorusGeometry(0.3, 0.1, 8, 20), M4(0, 0.1, 0, 0, 1, 1, 1, Math.PI / 2), '#1b1b1c'); k.cyl(0, 0.1, 0, 0.2, 0.2, 0.18, '#252526', 14); return k.build(); },
  drum() { const k = new Kit(), c = shade('#ffffff', '#9a9a9a'); k.cyl(0, 0.45, 0, 0.29, 0.29, 0.88, c, 16); for (const y of [0.3, 0.6]) k.cyl(0, y, 0, 0.3, 0.3, 0.03, '#cfcfcf', 16); k.cyl(0, 0.895, 0, 0.27, 0.27, 0.01, '#bdbdbd', 16); return k.build(); },
};

/** Yards with a fence where a dog can patrol (fauna.ts reads these). */
export interface Yard { x: number; y: number; z: number; ux: number; uz: number; ox: number; oz: number; len: number; depth: number; run?: boolean }
/** Places where a cat can nap: top of a dumpster, a stoop, a planter. */
export interface Perch { x: number; y: number; z: number; yaw: number; kind: string }

export class Clutter {
  scatter: Scatter; sites: THREE.Group;
  yards: Yard[] = []; perches: Perch[] = []; litter: V3[] = []; sitesAt: V3[] = [];
  /** café tables on the sidewalk (centre and yaw), for the people who sit at them (crowd.ts Patrons) */
  cafes: { x: number; y: number; z: number; yaw: number }[] = [];
  /** static one-off geometry, merged at the end: vertex-coloured paint, lawn, plywood, netting and chain-link quads */
  kk = { paint: new Kit(), matte: new Kit(), wood: new Kit(), netting: [] as THREE.BufferGeometry[], fence: [] as THREE.BufferGeometry[] };
  D: Districts;
  constructor(public host: StreetHost) {
    const { D, sides: all } = streetCtx(host); this.D = D;
    const net = host.net, sc = this.scatter = new Scatter(host.scene, 'clutter'), r = rng(9091);
    const metal = vcMat('metal'), paint = vcMat('paint'), matte = vcMat('matte'), plastic = vcMat('plastic'), steel = vcMat('steel');
    const K = (key: string, mat: THREE.Material, shadow = false, radius = 160) => sc.kind(key, G[key], mat, shadow, radius);
    K('meter', paint, false, 120); K('paystation', paint, false, 150); K('rack', steel, false, 110); K('bike', paint, false, 110); K('mailbox', paint, true, 160);
    K('planter', matte, true, 170); K('bigbelly', paint, false, 150); K('fbollard', steel, false, 150); K('scooter', plastic, false, 90); K('cart', steel, false, 100);
    K('cone', plastic, false, 130); K('barrier', plastic, false, 150); K('dumpster', paint, true, 170); K('trashbag', vcMat('paint'), false, 90);
    K('cup', plastic, false, 55); K('can', metal, false, 55); K('litterbag', plastic, false, 60); K('box', matte, false, 90); K('flatbox', matte, false, 70); K('paper', matte, false, 50);
    K('cafe', paint, true, 150); K('aframe', matte, false, 110); K('mattress', matte, false, 110); K('tire', matte, false, 110); K('drum', paint, false, 140);
    K('rolloff', paint, true, 260); K('porta', plastic, true, 200); K('pallet', matte, false, 150);
    const dens = (d: District) => DENSITY[d] || [0, 0];
    const ob = (x: number, z: number, rad: number, h = 1.2) => net.addObstacle(x - rad, z - rad, x + rad, z + rad, -1, h);
    const onRoadKerb = (sd: Side) => sd.e.cls === 'local';
    // construction sites first so the furniture leaves their frontage alone
    this.sites = new THREE.Group(); this.sites.name = 'construction'; host.scene.add(this.sites);
    this.construction(all, r);
    for (const sd of all) {
      const d = sd.dist; if (d === 'none') continue;
      const [cl, tr] = dens(d), c = cl / 10, t = tr / 10, len = sd.s1 - sd.s0;
      const rs = () => sd.s0 + 2 + r() * (len - 4);
      const place = (key: string, s: number, dd: number, zone: number, w: number, rad: number, yaw: number, col?: string, obstacle = 0) => {
        if (!sd.ok(s, dd, rad) || !sd.free(s, w, zone)) return null;
        const p = sd.spot(s, dd); sd.take(s, w, zone); sc.add(key, M4(p.x, p.y, p.z, yaw), col); if (obstacle) ob(p.x, p.z, rad, obstacle); return p;
      };
      const face = (p: { inx: number; inz: number }) => yawOf(p.inx, p.inz);
      const P0 = sd.spot(sd.s0, 0), fy = face(P0), along = yawOf(P0.dx, P0.dz);
      if (sd.mall || d === 'park') {
        // the Mall and park edges: some litter and the odd scooter only
        for (let q = 0; q < 2 + t * 3; q++) { const s = rs(), dd = 0.3 + r() * 3.4; if (sd.ok(s, dd, 0.1)) { const p = sd.spot(s, dd); this.dropLitter(p.x, p.y, p.z, r); } }
        if (r() < 0.4) { const s = rs(), p = sd.ok(s, 2.5, 0.4) ? sd.spot(s, 2.5) : null; if (p) sc.add('scooter', M4(p.x, p.y + 0.09, p.z, r() * 6.28, 1, 1, 1, 0, Math.PI / 2 * 0.94), ['#7bd34a', '#e33c3c', '#f2f2f2'][(r() * 3) | 0]); }
        continue;
      }
      const shopping = d === 'downtown' || d === 'tourist' || d === 'federal' || d === 'luxury';
      // parking: single meters along the kerb (residential, luxury) or a pay station per block face (downtown)
      if (d !== 'industrial' && d !== 'poor' && d !== 'federal' && r() < 0.85) {
        if (d === 'downtown' || d === 'tourist') place('paystation', sd.s0 + 6 + r() * 6, 0.5, 0, 0.4, 0.3, fy, undefined, 1.8);
        else for (let s = sd.s0 + 6; s < sd.s1 - 6; s += 6.4) place('meter', s, 0.42, 0, 0.25, 0.15, fy + (r() - 0.5) * 0.08);
      }
      // federal buildings: stainless security bollards along the kerb, a gap every 18 m for the fire lane
      if (d === 'federal') for (let s = sd.s0 + 5; s < sd.s1 - 5; s += 1.5) { if (((s - sd.s0) % 18) < 1.6) continue; place('fbollard', s, 0.55, 0, 0.2, 0.16, 0, undefined, 1.1); }
      // bike racks between the street trees, with some bikes locked to them
      const nRacks = Math.round(c * (shopping ? 2.2 : 1.2) * r());
      for (let q = 0; q < nRacks; q++) {
        const s = sd.s0 + 3 + 8 * (1 + Math.floor(r() * Math.max(1, (len - 8) / 8))) - 4;
        for (let u = 0; u < 2; u++) {
          const ss = s + u * 0.95, p = place('rack', ss, 1.45, 1, 0.45, 0.4, fy + Math.PI / 2); if (!p) break;
          if (r() < 0.55) { const flip = r() < 0.5 ? 0 : Math.PI; sc.add('bike', M4(p.x + p.dx * 0.12, p.y, p.z + p.dz * 0.12, fy + Math.PI / 2 + flip, 1, 1, 1, 0, 0.05), ['#2b2f33', '#9c2a2a', '#d9d6cf', '#2f5d8a', '#3f6b45', '#c8a23a'][(r() * 6) | 0]); }
        }
      }
      // a USPS collection box near one corner
      if (d !== 'industrial' && r() < (shopping ? 0.35 : 0.18)) { const s = r() < 0.5 ? sd.s0 + 2.5 : sd.s1 - 2.5; place('mailbox', s, 3.35, 3, 0.4, 0.35, fy, undefined, 1.3); }
      // planters on the frontage of nicer blocks
      if (d === 'luxury' || d === 'downtown' || d === 'federal' || d === 'tourist') for (let q = 0; q < Math.round(c * 4 * r()) + (d === 'luxury' ? 2 : 0); q++) { const p = place('planter', rs(), 3.25, 3, 0.75, 0.65, fy, undefined, 0.8); if (p) this.perches.push({ x: p.x, y: p.y + 0.68, z: p.z, yaw: r() * 6, kind: 'planter' }); }
      // solar trash compactor near a corner downtown
      if ((d === 'downtown' || d === 'tourist') && r() < 0.6) place('bigbelly', r() < 0.5 ? sd.s0 + 5.6 : sd.s1 - 5.6, 0.75, 0, 0.4, 0.33, fy, undefined, 1.3);
      // rental scooters: standing at the frontage, some knocked over across the walk
      const nSc = Math.round(c * (d === 'tourist' || d === 'downtown' ? 1.6 : 0.8) * r() + (r() < c * 0.3 ? 1 : 0));
      const scCol = () => ['#7bd34a', '#e33c3c', '#f2f2f2', '#2a2a2a', '#f08a1c'][(r() * 5) | 0];
      for (let q = 0; q < nSc; q++) {
        const s = rs();
        if (r() < 0.45) { const dd = 1.0 + r() * 2.4; if (sd.ok(s, dd, 0.5)) { const p = sd.spot(s, dd); sc.add('scooter', M4(p.x, p.y + 0.09, p.z, r() * 6.28, 1, 1, 1, 0, Math.PI / 2 * 0.95 * (r() < 0.5 ? 1 : -1)), scCol()); } }
        else place('scooter', s, 3.45, 3, 0.3, 0.45, along + (r() - 0.5) * 0.5 + (r() < 0.5 ? Math.PI : 0), scCol(), 0);
      }
      // sidewalk cafés and sandwich boards outside shops and hotels
      const shopAt = (s: number) => { const p = sd.spot(s, 6); return /^(retail|hotel|pavilion|deco|stucco)/.test(this.D.lot(p.x, p.z) || ''); };
      if ((d === 'tourist' || d === 'luxury' || d === 'downtown' || d === 'residential') && r() < (d === 'residential' ? 0.25 : 0.6)) {
        const s = rs(); if (shopAt(s)) { const n = 2 + Math.floor(r() * 3), col = ['#f2efe6', '#2f5d50', '#8a2a2a', '#1f3550', '#d9c08a'][(r() * 5) | 0];
          for (let q = 0; q < n; q++) { const ss = s + q * 2.5, yw = fy + Math.PI / 2 + (r() - 0.5) * 0.3, cp = place('cafe', ss, 2.95, 3, 1.2, 0.75, yw, col); if (!cp) break; this.cafes.push({ x: cp.x, y: cp.y, z: cp.z, yaw: yw }); } }
      }
      for (let q = 0; q < Math.round(c * 1.5 * r()); q++) { const s = rs(); if (shopAt(s)) place('aframe', s, 3.0, 3, 0.4, 0.4, along + (r() - 0.5) * 0.3, undefined, 0); }
      // dumped stuff in the poor blocks, drums and pallets in the industrial ones
      if (d === 'poor' && r() < 0.35) { const s = rs(); if (sd.ok(s, 3.7, 0.3) && sd.free(s, 0.8, 3)) { const p = sd.spot(s, 3.72); sd.take(s, 0.8, 3); sc.add('mattress', M4(p.x, p.y + 0.93, p.z, along, 1, 1, 1, (sd.sg > 0 ? 1 : -1) * 0.22, 0)); } }
      if ((d === 'poor' || d === 'industrial') && r() < 0.3) { const s = rs(), dd = 2.5 + r(); if (sd.ok(s, dd, 0.4)) { const p = sd.spot(s, dd); sc.add('tire', M4(p.x, p.y, p.z, r() * 6)); if (r() < 0.5) sc.add('tire', M4(p.x + 0.1, p.y + 0.2, p.z + 0.05, r() * 6)); } }
      if (d === 'industrial') for (let q = 0; q < 2 + r() * 3; q++) { const s = rs(); if (sd.ok(s, 3.4, 0.5) && sd.free(s, 0.7, 3)) { const p = sd.spot(s, 3.4); sd.take(s, 0.7, 3); if (r() < 0.5) sc.add('drum', M4(p.x, p.y, p.z, r() * 6), ['#2f5d9a', '#8a3a24', '#3d6b3a', '#c9c3b5'][(r() * 4) | 0]); else for (let u = 0; u < 1 + (r() * 4 | 0); u++) sc.add('pallet', M4(p.x, p.y + u * 0.15, p.z, along + (r() - 0.5) * 0.2)); } }
      // shopping carts in the poor and industrial blocks (one tipped over now and then)
      if ((d === 'poor' && r() < 0.6) || (d === 'industrial' && r() < 0.25)) {
        const s = rs(), dd = 1.8 + r() * 1.8;
        if (sd.ok(s, dd, 0.5)) { const p = sd.spot(s, dd), tip = r() < 0.3; sc.add('cart', M4(p.x, p.y + (tip ? 0.3 : 0), p.z, r() * 6.28, 1, 1, 1, tip ? Math.PI / 2 * 0.97 : 0, 0)); }
      }
      // bagged trash out on the frontage (pickup day), more of it where trash density is high
      if (r() < t * 0.75) {
        const s = rs(), kerb = sd.stoop(s), D0 = kerb ? 1.45 : 3.4, Z = kerb ? 1 : 3;
        if (sd.ok(s, D0, kerb ? 0.4 : 0.8) && sd.free(s, 1.1, Z)) {
          sd.take(s, 1.2, Z); const n = 2 + Math.round(r() * 6 * t);
          for (let q = 0; q < n; q++) { const p = sd.spot(s + (r() - 0.5) * (kerb ? 1.2 : 1.8), D0 - 0.25 + r() * 0.5); const sz = 0.75 + r() * 0.5; sc.add('trashbag', M4(p.x, p.y, p.z, r() * 6.28, sz, sz * (0.8 + r() * 0.3), sz, (r() - 0.5) * 0.3, (r() - 0.5) * 0.3), r() < 0.2 ? '#9aa3b0' : undefined); }
          if (r() < 0.5) { const p = sd.spot(s + 1.4, D0 - 0.1); sc.add('box', M4(p.x, p.y, p.z, r() * 6, 0.8 + r() * 0.6)); }
          const p = sd.spot(s, D0); this.litter.push([p.x, p.y, p.z]);
        }
      }
      // front-load dumpster in the parking lane (local streets) or on wide frontage, where trash runs high
      if (r() < t * 0.5 && d !== 'luxury') {
        const s = sd.s0 + 8 + r() * (len - 16);
        if (onRoadKerb(sd) && sd.free(s, 1.5, 9)) {
          const p = sd.spot(s, -1.15); sd.take(s, 1.6, 9); const y = p.y - 0.15;
          sc.add('dumpster', M4(p.x, y, p.z, along + Math.PI / 2 + (r() - 0.5) * 0.1)); ob(p.x, p.z, 1.0, 1.3);
          this.perches.push({ x: p.x, y: y + 1.24, z: p.z, yaw: along + (r() < 0.5 ? 0 : Math.PI), kind: 'dumpster' }); this.litter.push([p.x, y, p.z]);
        }
      }
      // cones: a stray one or a pair guarding something in the parking lane
      if (r() < (d === 'industrial' || d === 'poor' ? 0.35 : 0.12) && onRoadKerb(sd)) {
        const s = rs(); if (sd.free(s, 1.5, 9)) { sd.take(s, 1.5, 9); for (let q = 0; q < 1 + (r() * 3 | 0); q++) { const p = sd.spot(s + q * 1.6, -0.8 - r() * 1.2); const tip = r() < 0.15; sc.add('cone', M4(p.x, p.y - 0.15 + (tip ? 0.12 : 0), p.z, r() * 6, 1, 1, 1, tip ? 1.35 : 0, 0)); } }
      }
      // litter: in the gutter and scattered on the walk
      const nL = Math.round(t * 12 * (0.5 + r()));
      for (let q = 0; q < nL; q++) {
        const s = sd.s0 - 4 + r() * (len + 8), gutter = r() < 0.5, dd = gutter ? -0.12 - r() * 0.35 : 0.2 + r() * 3.6;
        const p = sd.spot(s, dd); if (!gutter && !sd.ok(s, dd, 0.05)) continue;
        this.dropLitter(p.x, gutter ? p.y - 0.15 : p.y, p.z, r);
      }
      // stoops and front yards with a fence (the dogs live behind these)
      if ((d === 'residential' || d === 'poor' || d === 'luxury') && r() < 0.55) this.yard(sd, r);
    }
    this.dogRuns(r);
    sc.finish(); this.buildStatic();
    const f = host.focus(); sc.update(f.x, f.z, true);
  }
  buildStatic() {
    const kk = this.kk, add = (g: THREE.BufferGeometry, mat: THREE.Material, shadow: boolean, order = 0) => { const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; m.renderOrder = order; this.sites.add(m); return m; };
    if (kk.paint.parts.length) add(kk.paint.build(false), vcMat('paint'), true);
    if (kk.matte.parts.length) add(kk.matte.build(false), vcMat('matte'), false);
    if (kk.wood.parts.length) {
      const ply = canvasTex(128, 128, g => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128); const rr = rng(5); for (let q = 0; q < 40; q++) { g.strokeStyle = `rgba(120,90,50,${0.08 + rr() * 0.12})`; g.lineWidth = 1 + rr() * 2; g.beginPath(); const y0 = rr() * 128; g.moveTo(0, y0); g.bezierCurveTo(40, y0 + rr() * 12 - 6, 90, y0 + rr() * 12 - 6, 128, y0); g.stroke(); } });
      ply.wrapS = ply.wrapT = THREE.RepeatWrapping;
      const geo = kk.wood.build(false), P = geo.attributes.position, U = geo.attributes.uv; for (let q = 0; q < P.count; q++) U.setXY(q, (P.getX(q) + P.getZ(q)) * 0.4, P.getY(q) * 0.4);
      add(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: ply, roughness: 0.9 }), true);
    }
    if (kk.netting.length) {
      const t = canvasTex(64, 64, g => { g.fillStyle = 'rgba(40,110,70,0.55)'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(20,70,40,0.85)'; for (let q = 0; q < 64; q += 4) { g.fillRect(q, 0, 1, 64); g.fillRect(0, q, 64, 1); } });
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
      add(mergeGeometries(kk.netting)!, new THREE.MeshStandardMaterial({ map: t, transparent: true, side: THREE.DoubleSide, roughness: 0.9, depthWrite: false }), false, 1);
    }
    if (kk.fence.length) add(mergeGeometries(kk.fence)!, chainLink(), false);
  }
  dropLitter(x: number, y: number, z: number, r: () => number) {
    const k = r(), key = k < 0.22 ? 'cup' : k < 0.4 ? 'can' : k < 0.58 ? 'litterbag' : k < 0.8 ? 'paper' : k < 0.9 ? 'flatbox' : 'box';
    const yo = key === 'cup' ? 0.045 : key === 'can' ? 0.033 : 0;
    const col = key === 'cup' ? (r() < 0.5 ? '#ffffff' : '#e8d2b0') : key === 'paper' ? ['#f1efe6', '#e8e2c8', '#d0dce8', '#f2c9c0'][(r() * 4) | 0] : undefined;
    this.scatter.add(key, M4(x, y + yo, z, r() * 6.28, key === 'box' ? 0.6 + r() * 0.5 : 1, 1, 1, 0, key === 'paper' || key === 'flatbox' ? (r() - 0.5) * 0.1 : 0), col);
    if (key !== 'paper') this.litter.push([x, y, z]);
  }
  /** fenced dog runs in a corner of some parks (not the Mall) */
  dogRuns(r: () => number) {
    const host = this.host, net = host.net, Gd = host.map.grid;
    for (const b of host.map.blocks) {
      if (b.kind !== 'park' || r() < 0.4) continue;
      const x0 = Gd.road + b.i * Gd.pitch, z0 = Gd.road + b.j * Gd.pitch, B = Gd.block;
      if (this.D.isMall(x0 + 30, z0 + 30, net)) continue;
      const W = 15, Dp = 10;
      for (const [cx, cz] of [[x0 + B - 6 - W / 2, z0 + 6 + Dp / 2], [x0 + 6 + W / 2, z0 + B - 6 - Dp / 2], [x0 + B - 6 - W / 2, z0 + B - 6 - Dp / 2], [x0 + 6 + W / 2, z0 + 6 + Dp / 2]]) {
        const pts: [number, number][] = [[-W / 2, -Dp / 2], [W / 2, -Dp / 2], [W / 2, Dp / 2], [-W / 2, Dp / 2]];
        if (!pts.every(([a, c]) => { const g = net.groundAt(cx + a, cz + c); return g && (g.kind === 'park' || g.kind === 'lot'); })) continue;
        if (host.colliders.some(c => c.x1 - c.x0 > 3 && c.x0 < cx + W / 2 && c.x1 > cx - W / 2 && c.z0 < cz + Dp / 2 && c.z1 > cz - Dp / 2)) continue;
        const y = net.walkableAt(cx, cz, 0.2)?.y ?? 0.15, k = this.kk.paint;
        for (let q = 0; q < 4; q++) {
          const [ax, az] = pts[q], [bx, bz] = pts[(q + 1) % 4], L = Math.hypot(bx - ax, bz - az), gate = q === 0;
          const segs: [number, number][] = gate ? [[0, 0.42], [0.55, 1]] : [[0, 1]];
          for (const [t0, t1] of segs) this.kk.fence.push(wallQuad(cx + ax + (bx - ax) * t0, cz + az + (bz - az) * t0, cx + ax + (bx - ax) * t1, cz + az + (bz - az) * t1, y, y + 1.4));
          for (let t = 0; t <= L; t += 2.5) k.cyl(cx + ax + (bx - ax) * t / L, y + 0.75, cz + az + (bz - az) * t / L, 0.03, 0.03, 1.5, '#9da3a6', 8);
          k.tube([[cx + ax, y + 1.42, cz + az], [cx + bx, y + 1.42, cz + bz]], 0.02, '#9da3a6', 2, 5);
        }
        this.kk.matte.box(cx, y + 0.012, cz, W - 0.2, 0.02, Dp - 0.2, (p) => new THREE.Color().setHSL(0.1, 0.25, 0.36 + 0.05 * Math.sin(p.x * 1.7) * Math.sin(p.z * 2.1)));   // worn-out dirt
        this.scatter.add('bigbelly', M4(cx - W / 2 + 0.8, y, cz - Dp / 2 - 0.7, 0));
        host.colliders.push({ x0: cx - W / 2, z0: cz - Dp / 2, x1: cx + W / 2, z1: cz + Dp / 2 });
        this.yards.push({ x: cx, y, z: cz, ux: 1, uz: 0, ox: 0, oz: 1, len: W - 0.8, depth: Dp - 0.8, run: true } as Yard);
        break;
      }
    }
  }
  /** a front yard behind a low fence where the building stands back from the sidewalk */
  yard(sd: Side, r: () => number) {
    const C = this.host.colliders, inB = (x: number, z: number) => C.some(c => x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1);
    const s = sd.s0 + 8 + r() * (sd.s1 - sd.s0 - 16), p = sd.spot(s, 4.05), ox = -p.inx, oz = -p.inz;
    let depth = 0; for (let d = 0.3; d < 9; d += 0.3) { if (inB(p.x + ox * d, p.z + oz * d) || !this.host.net.groundAt(p.x + ox * d, p.z + oz * d)) break; depth = d; }
    if (depth < 2.4) return;
    depth = Math.min(depth - 0.3, 6);
    const len = 7 + r() * 4, ux = p.dx, uz = p.dz, y = p.y;
    for (let q of [-len / 2, len / 2]) { const qx = p.x + ux * q + ox * depth * 0.5, qz = p.z + uz * q + oz * depth * 0.5; if (inB(qx, qz)) return; }
    const picket = r() < 0.5, k = this.kk.paint, col = picket ? '#ecebe4' : '#9da3a6';
    const A: V3 = [p.x - ux * len / 2, y, p.z - uz * len / 2], B: V3 = [p.x + ux * len / 2, y, p.z + uz * len / 2];
    const sidesPts: [V3, V3][] = [[A, B], [A, [A[0] + ox * depth, y, A[2] + oz * depth]], [B, [B[0] + ox * depth, y, B[2] + oz * depth]]];
    for (const [a, b] of sidesPts) {
      const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / 2.2));
      for (let q = 0; q <= n; q++) { const t = q / n; k.cyl(a[0] + (b[0] - a[0]) * t, y + 0.55, a[2] + (b[2] - a[2]) * t, 0.04, 0.04, 1.1, picket ? '#f1f0ea' : '#9da3a6', 6); }
      if (picket) {
        const m = Math.round(L / 0.16); for (let q = 0; q < m; q++) { const t = (q + 0.5) / m; k.box(a[0] + (b[0] - a[0]) * t, y + 0.5, a[2] + (b[2] - a[2]) * t, 0.07, 1.0, 0.02, shade('#f2f1ec', '#cfcdc4'), yawOf(b[0] - a[0], b[2] - a[2])); }
        for (const h of [0.25, 0.8]) k.tube([[a[0], y + h, a[2]], [b[0], y + h, b[2]]], 0.025, '#e4e3dc', 1, 4);
      } else { k.tube([[a[0], y + 1.1, a[2]], [b[0], y + 1.1, b[2]]], 0.02, col, 1, 5); this.kk.fence.push(wallQuad(a[0], a[2], b[0], b[2], y, y + 1.1)); }
    }
    // a lawn patch and a doormat path inside
    const lawn = this.kk.matte, gx = p.x + ox * depth / 2, gz = p.z + oz * depth / 2;
    lawn.box(gx, y + 0.01, gz, len - 0.2, 0.02, depth - 0.1, (pp, n) => new THREE.Color().setHSL(0.26, 0.35, 0.22 + 0.04 * Math.sin(pp.x * 3.1 + pp.z * 2.3)), yawOf(ux, uz));
    this.yards.push({ x: gx, y, z: gz, ux, uz, ox, oz, len: len - 0.6, depth: depth - 0.5 });
    sd.take(s, len / 2, 3);
  }
  /** One construction site per district: an empty lot gets a tower crane and a rising concrete frame; otherwise a
   *  facade renovation with scaffold, netting and a sidewalk shed. Hoarding, porta-potty, roll-off and cones either way. */
  construction(all: Side[], r: () => number) {
    const host = this.host, map = host.map, Gd = map.grid, net = host.net, done = new Set<District>();
    const k = this.kk.paint, wood = this.kk.wood, net2 = this.kk.netting;
    const crane = (cx: number, cy: number, cz: number, H: number, yaw: number) => {
      const yel = shade('#e9b51c', '#a77d0c'), s = 1.6;
      k.box(cx, cy + 0.6, cz, 5, 1.2, 5, '#a5a198');   // foundation block
      for (let y = 1.2; y < H; y += 2.4) {   // lattice mast
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(cx + a * s / 2, cy + y + 1.2, cz + b * s / 2, 0.14, 2.4, 0.14, yel);
        for (let f = 0; f < 4; f++) { const ang = f * Math.PI / 2, px = Math.cos(ang) * s / 2, pz = Math.sin(ang) * s / 2; k.box(cx + px, cy + y + 1.2, cz + pz, 0.07, 2.9, 0.07, yel, ang + Math.PI / 2, 0.59 * (f % 2 ? 1 : -1)); k.box(cx + px, cy + y, cz + pz, 0.07, 0.07, s, yel, ang); }
      }
      const top = cy + H, ux = Math.cos(yaw), uz = -Math.sin(yaw);
      k.box(cx, top + 0.9, cz, 2.2, 1.8, 2.2, '#d6d4cf'); k.box(cx + ux * 1.3, top + 1.0, cz + uz * 1.3, 1.4, 1.6, 1.3, '#e2e0da', yaw); k.box(cx + ux * 1.95, top + 1.1, cz + uz * 1.95, 0.05, 1.0, 1.1, '#3b4a56', yaw);   // cab and window
      const jib = 42, cj = 12;
      for (const [L, dir] of [[jib, 1], [cj, -1]] as [number, number][]) {
        for (let x = 0; x < L; x += 2.5) {
          const px = cx + ux * dir * (x + 1.25), pz = cz + uz * dir * (x + 1.25), sy = top + 2.2;
          for (const side of [-0.6, 0.6]) k.box(px - uz * side, sy, pz + ux * side, 2.5, 0.1, 0.1, yel, yaw);
          k.box(px, sy + 1.1, pz, 2.5, 0.1, 0.1, yel, yaw);
          for (const side of [-0.6, 0.6]) k.box(px - uz * side * 0.5, sy + 0.55, pz + ux * side * 0.5, 0.07, 1.4, 0.07, yel, yaw, 0, 0.9 * (x / 2.5 % 2 ? 1 : -1));
        }
      }
      k.box(cx, top + 4.2, cz, 0.9, 4.0, 0.9, yel);   // apex
      k.tube([[cx, top + 6.2, cz], [cx + ux * jib * 0.7, top + 3.4, cz + uz * jib * 0.7]], 0.03, '#333', 2, 4);
      k.tube([[cx, top + 6.2, cz], [cx - ux * cj * 0.9, top + 3.4, cz - uz * cj * 0.9]], 0.03, '#333', 2, 4);
      for (let q = 0; q < 4; q++) k.box(cx - ux * (cj - 1.5 - q * 0.9), top + 1.3, cz - uz * (cj - 1.5 - q * 0.9), 0.8, 1.8, 2.0, '#b8b4aa', yaw);   // counterweights
      // trolley, hook block and a load of rebar
      const hx = cx + ux * jib * 0.55, hz = cz + uz * jib * 0.55, hy = cy + H * 0.45;
      k.box(hx, top + 1.6, hz, 1.0, 0.4, 1.4, '#555', yaw); k.tube([[hx, top + 1.5, hz], [hx, hy + 0.6, hz]], 0.02, '#2a2a2a', 1, 4);
      k.box(hx, hy + 0.3, hz, 0.4, 0.6, 0.3, '#c9a31a'); for (let q = 0; q < 10; q++) k.box(hx + (q % 5 - 2) * 0.06, hy - 1.0, hz + ((q / 5) | 0) * 0.06, 0.03, 0.03, 4, '#6b4a33', yaw + Math.PI / 2);
      k.tube([[hx, hy, hz], [hx + 0.1, hy - 0.95, hz + 1.8]], 0.01, '#333', 1, 3); k.tube([[hx, hy, hz], [hx - 0.1, hy - 0.95, hz - 1.8]], 0.01, '#333', 1, 3);
    };
    const hoarding = (a: V3, b: V3, h = 2.45) => {
      const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / 1.22)), yaw = yawOf(b[0] - a[0], b[2] - a[2]);
      for (let q = 0; q < n; q++) {
        const t = (q + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, poster = r() < 0.12;
        wood.box(x, a[1] + h / 2, z, L / n - 0.01, h, 0.025, poster ? ['#e9e4d8', '#25313d', '#c23b2f', '#2f6b8a'][(r() * 4) | 0] : new THREE.Color().setHSL(0.09, 0.32 + r() * 0.08, 0.55 + r() * 0.08), yaw);
        if (poster) wood.box(x, a[1] + 1.4, z, L / n * 0.8, 1.0, 0.03, ['#f2c94c', '#ffffff', '#1d1d1d'][(r() * 3) | 0], yaw);
      }
      for (let q = 0; q <= Math.ceil(L / 2.44); q++) { const t = Math.min(1, q * 2.44 / L); k.box(a[0] + (b[0] - a[0]) * t, a[1] + h / 2, a[2] + (b[2] - a[2]) * t, 0.09, h + 0.05, 0.09, '#8a6b48', yaw); }
      k.box((a[0] + b[0]) / 2, a[1] + h + 0.02, (a[2] + b[2]) / 2, L, 0.06, 0.06, '#7a5d3e', yaw);
    };
    const scaffold = (a: V3, b: V3, ox: number, oz: number, H: number, shed: boolean) => {
      // tube-and-coupler scaffold 1.2 m deep in front of a facade (a-b along the facade, (ox, oz) toward the street)
      const L = Math.hypot(b[0] - a[0], b[2] - a[2]), yaw = yawOf(b[0] - a[0], b[2] - a[2]), bays = Math.max(1, Math.round(L / 2.4)), lifts = Math.round(H / 2);
      const tube = '#9aa0a3', plank = shade('#a88a5e');
      for (let q = 0; q <= bays; q++) for (const d of [0.25, 1.45]) { const t = q / bays, x = a[0] + (b[0] - a[0]) * t + ox * d, z = a[2] + (b[2] - a[2]) * t + oz * d; k.cyl(x, a[1] + H / 2, z, 0.024, 0.024, H, tube, 6); }
      for (let l = 1; l <= lifts; l++) {
        const y = a[1] + l * 2;
        for (const d of [0.25, 1.45]) k.box((a[0] + b[0]) / 2 + ox * d, y, (a[2] + b[2]) / 2 + oz * d, L, 0.048, 0.048, tube, yaw);
        k.box((a[0] + b[0]) / 2 + ox * 0.85, y - 0.03, (a[2] + b[2]) / 2 + oz * 0.85, L, 0.05, 1.1, plank, yaw);
        k.box((a[0] + b[0]) / 2 + ox * 1.45, y + 1.0, (a[2] + b[2]) / 2 + oz * 1.45, L, 0.04, 0.04, '#d9d33a', yaw);   // guard rail
      }
      // netting on the street face
      net2.push(wallQuad(a[0] + ox * 1.55, a[2] + oz * 1.55, b[0] + ox * 1.55, b[2] + oz * 1.55, a[1] + (shed ? 3.2 : 0.2), a[1] + H + 1));
      if (shed) { // sidewalk shed: green-painted plywood deck on posts with a parapet, walkway under it
        const w = 3.0;
        for (let q = 0; q <= bays; q++) { const t = q / bays; for (const d of [0.1, w]) k.box(a[0] + (b[0] - a[0]) * t + ox * d, a[1] + 1.5, a[2] + (b[2] - a[2]) * t + oz * d, 0.1, 3.0, 0.1, '#2f5e3a', yaw); }
        k.box((a[0] + b[0]) / 2 + ox * w / 2, a[1] + 3.05, (a[2] + b[2]) / 2 + oz * w / 2, L + 0.2, 0.12, w + 0.2, shade('#3a6b45', '#24452c'), yaw);
        k.box((a[0] + b[0]) / 2 + ox * (w + 0.1), a[1] + 3.45, (a[2] + b[2]) / 2 + oz * (w + 0.1), L + 0.2, 0.8, 0.05, '#3a6b45', yaw);
        for (let q = 0; q < bays; q += 3) k.box(a[0] + (b[0] - a[0]) * (q + 0.5) / bays + ox * (w + 0.13), a[1] + 3.45, a[2] + (b[2] - a[2]) * (q + 0.5) / bays + oz * (w + 0.13), 1.4, 0.5, 0.02, '#f2f2ee', yaw);
      }
    };
    const rolloff = (x: number, y: number, z: number, yaw: number) => { this.scatter.add('rolloff', M4(x, y, z, yaw)); net.addObstacle(x - 3, z - 3, x + 3, z + 3, -1, 1.8); this.perches.push({ x, y: y + 1.66, z, yaw, kind: 'rolloff' }); };
    const porta = (x: number, y: number, z: number, yaw: number) => { this.scatter.add('porta', M4(x, y, z, yaw)); net.addObstacle(x - 0.6, z - 0.6, x + 0.6, z + 0.6, -1, 2.4); };
    // ---- empty lots first: crane sites ----
    const lotDist = (b: any) => this.D.grid.get(b.i + ',' + b.j) as District;
    for (const b of map.blocks) {
      if (b.kind !== 'lots' || !b.lots || b.wide) continue;
      const d = lotDist(b); if (!d || done.has(d) || d === 'none' || d === 'park') continue;
      const kq = b.lots.findIndex((l: any) => !l); if (kq < 0) continue;
      const x0 = Gd.road + b.i * Gd.pitch, z0 = Gd.road + b.j * Gd.pitch, B = Gd.block;
      const lx0 = Math.max(x0 + (kq % 2) * B / 2, x0 + 4.2), lz0 = Math.max(z0 + Math.floor(kq / 2) * B / 2, z0 + 4.2), lx1 = Math.min(x0 + (kq % 2 + 1) * B / 2, x0 + B - 4.2), lz1 = Math.min(z0 + (Math.floor(kq / 2) + 1) * B / 2, z0 + B - 4.2);
      if (host.colliders.some(c => c.x0 < lx1 - 3 && c.x1 > lx0 + 3 && c.z0 < lz1 - 3 && c.z1 > lz0 + 3)) continue;
      done.add(d);
      const y = net.walkableAt((lx0 + lx1) / 2, (lz0 + lz1) / 2, 0)?.y ?? 0.15;
      // dirt pad, a rising frame (3 floors of slab and columns, the top one half-done), the crane in a corner
      k.box((lx0 + lx1) / 2, y + 0.02, (lz0 + lz1) / 2, lx1 - lx0, 0.04, lz1 - lz0, (p) => new THREE.Color().setHSL(0.08, 0.25, 0.3 + 0.05 * Math.sin(p.x * 0.7) * Math.cos(p.z * 0.9)));
      const fx0 = lx0 + 3, fz0 = lz0 + 3, fx1 = lx1 - 9, fz1 = lz1 - 3, conc = shade('#bdb9b0', '#8f8b83');
      for (let f = 0; f < 4; f++) {
        const yy = y + f * 3.6, part = f === 3 ? 0.5 : 1;
        if (f > 0) k.box(fx0 + (fx1 - fx0) * part / 2, yy, (fz0 + fz1) / 2, (fx1 - fx0) * part, 0.25, fz1 - fz0, conc);
        if (f < 3) for (let x = fx0; x <= fx1 + 0.01; x += (fx1 - fx0) / 3) for (let z = fz0; z <= fz1 + 0.01; z += (fz1 - fz0) / 3) k.box(x, yy + 1.8, z, 0.5, 3.6, 0.5, conc);
        if (f === 3) for (let x = fx0; x < fx0 + (fx1 - fx0) * 0.5; x += 0.6) for (let z = fz0; z <= fz1; z += (fz1 - fz0) / 3) k.box(x, yy + 0.7, z, 0.03, 1.4, 0.03, '#6b4a33');   // rebar
      }
      k.box(fx0 + 3, y + 7.2, (fz0 + fz1) / 2, 3, 14.4, 4, conc);   // stair core
      net2.push(wallQuad(fx0 - 0.4, fz0 - 0.4, fx1 + 0.4, fz0 - 0.4, y + 3.8, y + 11), wallQuad(fx1 + 0.4, fz1 + 0.4, fx0 - 0.4, fz1 + 0.4, y + 3.8, y + 11));
      crane(lx1 - 4.5, y, lz0 + 4.5, 34 + r() * 8, r() * 6.28);
      // hoarding on the street faces, chain-link elsewhere; materials, a trailer, porta-potties, a roll-off
      const cor: V3[] = [[lx0, y, lz0], [lx1, y, lz0], [lx1, y, lz1], [lx0, y, lz1]];
      for (let q = 0; q < 4; q++) {
        const a = cor[q], c2 = cor[(q + 1) % 4], mx = (a[0] + c2[0]) / 2, mz = (a[2] + c2[2]) / 2;
        const street = Math.min(Math.abs(mx - x0 - 4), Math.abs(mx - x0 - B + 4), Math.abs(mz - z0 - 4), Math.abs(mz - z0 - B + 4)) < 1;
        if (street) hoarding(a, c2); else this.kk.fence.push(wallQuad(a[0], a[2], c2[0], c2[2], y, y + 2.2));
      }
      porta(lx0 + 1.5, y, lz1 - 1.5, 0); porta(lx0 + 2.8, y, lz1 - 1.5, 0);
      k.box(lx1 - 4, y + 1.4, lz1 - 2.2, 7, 2.6, 2.4, shade('#e8e6df', '#b3b0a8')); for (let q = 0; q < 3; q++) k.box(lx1 - 6 + q * 2, y + 1.7, lz1 - 3.42, 0.9, 0.7, 0.03, '#3a4a55');   // site trailer
      for (let q = 0; q < 5; q++) this.scatter.add('pallet', M4(lx0 + 2 + (q % 3) * 1.3, y + 0.02 + ((q / 3) | 0) * 0.15, lz0 + 2, 0));
      rolloff(lx1 - 9, y, (lz0 + lz1) / 2, 0);
      host.colliders.push({ x0: lx0, z0: lz0, x1: lx1, z1: lz1 }); net.addObstacle(lx0, lz0, lx1, lz1, -1, 30);
      this.sitesAt.push([(lx0 + lx1) / 2, y, (lz0 + lz1) / 2]);
    }
    // ---- facade renovations for the districts with no empty lot ----
    for (const sd of all) {
      const d = sd.dist; if (done.has(d) || d === 'none' || d === 'park' || sd.mall || sd.e.cls !== 'local' && d !== 'downtown' && d !== 'federal') continue;
      const s = sd.s0 + (sd.s1 - sd.s0) * (0.3 + r() * 0.15), L = 14;
      let ok = true; for (let q = -L / 2; q <= L / 2; q += 2) if (!sd.ok(s + q, 3.0, 0.2)) ok = false;
      if (!ok) continue;
      // facade: first building wall behind the sidewalk
      const p = sd.spot(s, 4.0), ox = -p.inx, oz = -p.inz; let fd = -1;
      for (let dd = 0; dd < 6; dd += 0.25) if (host.colliders.some(c => { const x = p.x + ox * dd, z = p.z + oz * dd; return x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1; })) { fd = dd; break; }
      if (fd < 0) continue;
      done.add(d);
      const fx = p.x + ox * (fd + 0.1), fz = p.z + oz * (fd + 0.1), y = p.y;
      const a: V3 = [fx - p.dx * L / 2, y, fz - p.dz * L / 2], b: V3 = [fx + p.dx * L / 2, y, fz + p.dz * L / 2];
      const H = 10 + Math.round(r() * 3) * 2;
      // scaffold built out from the wall toward the street (ox reversed)
      scaffold(a, b, p.inx, p.inz, H, true);
      for (let q = -L / 2; q <= L / 2; q += 1) sd.take(s + q, 0.5, 3);
      // roll-off in the parking lane, cones and barriers around it, a porta-potty on the walk
      if (sd.e.cls === 'local') { const q = sd.spot(s + 4, -1.4); rolloff(q.x, q.y - 0.15, q.z, yawOf(q.dx, q.dz) + Math.PI / 2); sd.take(s + 4, 3.5, 9); for (const o of [-4.2, -3, 3, 4.2]) { const c = sd.spot(s + 4 + o, -1.0 - (Math.abs(o) > 4 ? 0.6 : 0)); this.scatter.add('cone', M4(c.x, c.y - 0.15, c.z, r() * 6)); } }
      const pp = sd.spot(s - L / 2 - 1.6, 3.2); if (sd.ok(s - L / 2 - 1.6, 3.2, 0.6)) porta(pp.x, pp.y, pp.z, yawOf(pp.inx, pp.inz));
      for (const o of [-L / 2 - 0.6, L / 2 + 0.6]) { const q = sd.spot(s + o, 2.2); this.scatter.add('barrier', M4(q.x, q.y, q.z, yawOf(q.dx, q.dz) + Math.PI / 2)); }
      this.sitesAt.push([fx, y, fz]);
    }
  }
  update(_dt: number) { const f = this.host.focus(); this.scatter.update(f.x, f.z); }
}
