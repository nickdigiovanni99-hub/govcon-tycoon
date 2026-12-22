// Street trees fade out of the way of the walking camera: any tree whose trunk is near the camera, or that
// stands between the camera and the player, is shrunk to nothing until the camera moves on. Without this the
// over-the-shoulder view often ends up inside a crown, looking at bark and leaves.
import type { InstanceSet } from './instancer';

const CELL = 8;
interface Tree { group: InstanceSet[]; orig: Float32Array[]; i: number; x: number; z: number }
let trees: Tree[] = [], grid = new Map<number, number[]>(), hidden = new Set<number>();
const key = (i: number, j: number) => i * 73856093 ^ j * 19349663;
/** Called once by trees3d.ts: one group per tree shape, each with its trunk and crown sets (same order of instances in both). */
export function registerTrees(groups: InstanceSet[][]) {
  trees = []; grid.clear(); hidden.clear();
  for (const group of groups) {
    const orig = group.map(s => s.mat.slice()), s = group[0];
    for (let i = 0; i < s.n; i++) { const g = key(Math.floor(s.x[i] / CELL), Math.floor(s.z[i] / CELL)); let a = grid.get(g); if (!a) grid.set(g, a = []); a.push(trees.length); trees.push({ group, orig, i, x: s.x[i], z: s.z[i] }); }
  }
}
function set(k: number, show: boolean) {
  const t = trees[k], b = t.i * 16;
  t.group.forEach((s, n) => {
    const m = s.mat, o = t.orig[n];
    for (let e = 0; e < 11; e++) if (e !== 3 && e !== 7) m[b + e] = show ? o[b + e] : o[b + e] * 0.001;
    s.dirty = true;
  });
}
/** Each walking frame: cam is the camera position, (px, pz) the player. */
export function clearTreesFor(cx: number, cz: number, px: number, pz: number) {
  if (!trees.length) return;
  const want = new Set<number>();
  const x0 = Math.min(cx, px) - 3, x1 = Math.max(cx, px) + 3, z0 = Math.min(cz, pz) - 3, z1 = Math.max(cz, pz) + 3;
  const dx = px - cx, dz = pz - cz, L2 = dx * dx + dz * dz || 1;
  for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
    for (const k of grid.get(key(i, j)) || []) {
      const tx = trees[k].x, tz = trees[k].z;
      // distance from the tree to the camera-player segment
      const t = Math.max(0, Math.min(1, ((tx - cx) * dx + (tz - cz) * dz) / L2)), qx = cx + dx * t - tx, qz = cz + dz * t - tz;
      if (qx * qx + qz * qz < 2.6 * 2.6 && Math.hypot(tx - px, tz - pz) > 0.9) want.add(k);
    }
  }
  for (const k of hidden) if (!want.has(k)) { set(k, true); hidden.delete(k); }
  for (const k of want) if (!hidden.has(k)) { set(k, false); hidden.add(k); }
}
/** Back in the car: every tree returns. */
export function restoreTrees() { for (const k of hidden) set(k, true); hidden.clear(); }
