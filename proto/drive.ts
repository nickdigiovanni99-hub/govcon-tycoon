// Standalone Three.js driving prototype on the D.C. map.
import { City3D, CityMap } from '../src/ui/city3d';
import { GRID, RIVER, BLOCKS, MEGAS, PLACES } from '../src/config/city';

const bx0 = (i: number) => 18 + i * GRID.pitch, by0 = (j: number) => 18 + j * GRID.pitch;
function placeXY(p: any): [number, number] {
  if (typeof p.at === 'string') { const m = MEGAS.find(m => m.id === p.at)!; return [(bx0(m.i0) + bx0(m.i1) + 72) / 2, (by0(m.j0) + by0(m.j1) + 72) / 2]; }
  const [i, j, k] = p.at, b = BLOCKS.find(b => b.i === i && b.j === j);
  if (b?.wide) return [bx0(i) + 36, by0(j) + k * 36 + 18];
  return [bx0(i) + (k & 1) * 36 + 18, by0(j) + (k >> 1) * 36 + 18];
}
(async () => {
  const meta = await (await fetch('city.json')).json();
  const map: CityMap = { grid: GRID, river: RIVER, blocks: BLOCKS as any, megas: MEGAS as any, dims: meta.buildings, places: PLACES.map(p => { const [x, y] = placeXY(p); return { id: p.id, name: p.name, x, y }; }) };
  const cv = document.getElementById('c') as HTMLCanvasElement;
  const city = new City3D(cv, map, { base: 'car3d/', car: 'coupe', color: '#2f5d50' });
  (window as any).CITY = city; city.st.x = 99 + 2.6; city.st.z = 380; city.st.h = Math.PI / 2;
  const keys = { up: false, down: false, left: false, right: false, brake: false };
  const K: Record<string, keyof typeof keys> = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'brake' };
  addEventListener('keydown', e => { if (K[e.code]) { keys[K[e.code]] = true; e.preventDefault(); } });
  addEventListener('keyup', e => { if (K[e.code]) keys[K[e.code]] = false; });
  (window as any).KEYS = keys;
  let hour = +(new URLSearchParams(location.search).get('h') || 11);
  (window as any).setHourP = (h: number) => (hour = h);
  const hud = document.getElementById('hud')!;
  let last = performance.now(), fr = 0, acc = 0;
  (window as any).step = (dt: number, n = 1) => { for (let i = 0; i < n; i++) city.frame(dt, keys, hour); };
  if (new URLSearchParams(location.search).get('manual')) { (window as any).DONE = true; return; }
  const loop = (t: number) => {
    const dt = Math.min(0.05, (t - last) / 1000); last = t; fr++; acc += dt;
    city.frame(dt, keys, hour);
    if (acc > 0.5) { const p = city.nearPlace(); hud.textContent = `${Math.round(fr / acc)} fps  ${Math.round(Math.hypot(city.st.vx, city.st.vz) * 2.237)} mph  ${p ? 'Near ' + p.name : ''}`; fr = 0; acc = 0; }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
