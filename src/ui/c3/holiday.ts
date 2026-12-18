// Holiday dressing for the city, Dec 1 to Jan 6: a tall decorated tree on the Mall (lit after dark, with a star) and
// wreaths with red bows on the street lamps near the player. Built once, shown only in season.
import * as THREE from 'three';

export class Holiday {
  group = new THREE.Group(); bulbs: THREE.InstancedMesh; bulbMat: THREE.MeshBasicMaterial; star: THREE.Mesh; starMat: THREE.MeshStandardMaterial;
  t = 0; at: [number, number] | null = null;
  constructor(scene: THREE.Scene, spot: [number, number, number] | null) {
    this.group.visible = false; scene.add(this.group);
    const g = this.group;
    const needle = new THREE.MeshStandardMaterial({ color: 0x1f4a2c, roughness: 0.9 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 3, 10), new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 1 }));
    trunk.position.y = 1.5; g.add(trunk);
    // stacked cones, wider at the bottom, for a full fir silhouette ~18 m tall
    const tiers = 6, H = 16;
    for (let i = 0; i < tiers; i++) {
      const f = i / tiers, r = 6.2 * (1 - f * 0.82), h = H / tiers * 1.7;
      const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 18), needle); c.position.y = 3 + i * (H / tiers) + h / 2 - 0.5; c.castShadow = true; g.add(c);
    }
    // bulbs on a spiral around the cone
    const N = 260; this.bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }); // instance colours times a brightness above 1 so bloom picks them up
    this.bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 4), this.bulbMat, N);
    const m = new THREE.Matrix4(), col = new THREE.Color(), pal = [0xffd27a, 0xff4a3a, 0x4ad06a, 0x5aa0ff, 0xfff2d0];
    for (let i = 0; i < N; i++) {
      const f = i / N, y = 3.3 + f * (H - 0.8), r = 6.2 * (1 - ((y - 3) / H) * 0.82) * 0.86 + 0.15, a = f * Math.PI * 2 * 11;
      m.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r); this.bulbs.setMatrixAt(i, m);
      this.bulbs.setColorAt(i, col.setHex(pal[i % pal.length]));
    }
    g.add(this.bulbs);
    this.starMat = new THREE.MeshStandardMaterial({ color: 0xffd86a, emissive: 0xffc23a, emissiveIntensity: 0.4, metalness: 0.3, roughness: 0.3 });
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.55 : 1.3, a = i / 10 * Math.PI * 2 + Math.PI / 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
    this.star = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }), this.starMat); this.star.position.y = 3 + H + 0.9; g.add(this.star);
    // a low ring of gift boxes at the base
    const box = new THREE.BoxGeometry(1, 1, 1), wraps = [0xb3262e, 0x2f6fc0, 0xd9a441, 0x2e9e6a];
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.3, s = 0.7 + (i % 3) * 0.25, b = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: wraps[i % 4], roughness: 0.6 })); b.scale.setScalar(s); b.position.set(Math.cos(a) * 6.6, s / 2, Math.sin(a) * 6.6); b.rotation.y = a; g.add(b); }
    if (spot) { g.position.set(spot[0], spot[1], spot[2]); this.at = [spot[0], spot[2]]; }
  }
  /** on: 0..1 holiday season; night: 0..1 darkness */
  update(dt: number, on: number, night: number) {
    const vis = on > 0 && !!this.at; if (this.group.visible !== vis) this.group.visible = vis; if (!vis) return;
    this.t += dt; const tw = 0.85 + 0.15 * Math.sin(this.t * 2.3);
    this.bulbMat.color.setScalar(0.45 + night * 1.6 * tw);
    this.starMat.emissiveIntensity = 0.4 + night * 2.5;
    this.star.rotation.y += dt * 0.4;
  }
}
