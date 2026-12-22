// TSL twins of the facade window shader, the building atlas and the reflection sky (c3/facade.ts has the notes).
import * as THREE from 'three';
import { NodeMaterial } from 'three/webgpu';
import { T, u, stage, type Ctx } from './core';
import { bh21, sh21 } from './noise';
import { SURF } from '../c3/weathering';
const { If, float, vec2, vec3, vec4, mix, smoothstep, step, select, floor, fract, abs, max, min, clamp, dot, normalize, length, sin, pow, mod, dFdx, dFdy, cameraPosition, texture, uv, attribute, varying, positionLocal } = T;

const cool = (h2: any) => select(h2.lessThan(0.55), vec3(1, 0.72, 0.42), select(h2.lessThan(0.85), vec3(0.95, 0.9, 0.78), vec3(0.72, 0.84, 1)));
/** share of windows lit at this hour. mode 1: offices, 2: homes, otherwise the material's own share */
function litShare(mode: number, lit: number) {
  const hr = u(SURF.uHour), k = lit / 0.42;
  const pts: [number, number][] = mode === 1 ? [[0, 0.05], [6, 0.05], [7, 0.55], [18, 0.55], [19, 0.3], [21, 0.05], [24, 0.05]] : [[0, 0.45], [1, 0.45], [5, 0.3], [7, 0.45], [7.01, 0.35], [16.99, 0.35], [17, 0.6], [23, 0.6], [24, 0.45]];
  if (mode !== 1 && mode !== 2) return float(lit);
  let v: any = float(pts[0][1]); for (let i = 1; i < pts.length; i++) { const [a, x] = pts[i - 1], [b, y] = pts[i]; v = select(hr.greaterThanEqual(a), mix(x, y, clamp(hr.sub(a).div(b - a), 0, 1)), v); }
  return v.mul(k);
}
/** where a view ray leaves a unit room box: t per axis, with zero-length directions kept finite */
const safe = (d: any) => select(abs(d).lessThan(1e-4), select(d.greaterThan(0), 1e-4, -1e-4), d);

export interface FacadeOpts { grid: THREE.Vector2; lit: number; mode: number; interior: THREE.Texture; cols: number; rows: number; lobby: number }
export function facadeStage(m: THREE.Material, o: FacadeOpts) {
  stage(m, {
    key: 'facade' + o.mode, ownGlow: true,
    color: c => { c.sh.grid = vec2(o.grid.x, o.grid.y); },
    emis: c => {
      if (!c.m.emissiveMap) return;
      const { wp, nW } = c, msk = texture(c.m.emissiveMap, uv()).r.toVar(), cu = uv().mul(c.sh.grid).toVar(), cell = floor(cu).toVar(), f = fract(cu).toVar();
      const bs = sh21(floor(wp.xz.sub(nW.xz.mul(0.8)).div(36)).add(0.5)).toVar();   // one seed per building
      const h = bh21(cell.add(bs.mul(91))).toVar(), h2 = bh21(cell.add(17.3).add(bs.mul(13))).toVar(), h3 = bh21(cell.mul(1.7).add(5.1).add(bs.mul(7))).toVar();
      if (o.mode < 0.5) { c.emis.mulAssign(msk.mul(step(h, o.lit)).mul(cool(h2)).mul(fract(h.mul(37.1)).mul(0.4).add(0.16))); return; }
      const V = normalize(wp.sub(cameraPosition)).toVar(), tan = vec3(nW.z, 0, nW.x.negate()), facing = dot(V, nW).negate().toVar();
      if (o.mode > 2.5) shop(c, o, msk, cell, f, h, V, tan, facing); else room(c, o, msk, f, h, h2, h3, V, tan, facing);
    },
  });
}
function shop(c: Ctx, o: FacadeOpts, msk: any, cell: any, f: any, h: any, V: any, tan: any, facing: any) {
  const isShop = o.mode < 3.5, sign = smoothstep(0.7, 0.92, msk).toVar(), pane = smoothstep(0.25, 0.5, msk).mul(sign.oneMinus()).toVar(), hr = u(SURF.uHour);
  const size = isShop ? [6.5, 4.4, 6] : [4.5, 4.8, 7], lo = isShop ? vec2(0, 0.05) : vec2(0, 0.03), hi = isShop ? vec2(1, 0.82) : vec2(1, 0.95), n = vec2(o.cols, o.rows);
  const d = vec3(dot(V, tan), V.y, max(1e-3, facing)).div(vec3(...size)).toVar();
  const tx = select(d.x.greaterThan(0), hi.x, lo.x).sub(f.x).div(safe(d.x)), ty = select(d.y.greaterThan(0), hi.y, lo.y).sub(f.y).div(safe(d.y)).toVar(), tz = float(1).div(d.z).toVar();
  const t = min(tx, min(ty, tz)).toVar(), hit = vec3(f, 0).add(d.mul(t)).toVar(), q = clamp(hit.xy.sub(lo).div(hi.sub(lo)), 0.004, 0.996).toVar();
  const id = isShop ? mod(cell.x, 8) : mod(cell.x, 2).add(o.lobby), at = vec2(mod(id, o.cols), float(o.rows - 1).sub(floor(id.div(o.cols)))).toVar();
  const gx = dFdx(f).div(n).toVar(), gy = dFdy(f).div(n).toVar(), far = max(length(gx), length(gy)).greaterThan(0.02).toVar(); gx.assign(select(far, vec2(0.002), gx)); gy.assign(select(far, vec2(0.002), gy));
  const tex = (k: any) => texture(o.interior, at.add(k).div(n)).grad(gx, gy).rgb;
  const back = tex(q), floorC = tex(vec2(q.x, 0.05)).mul(hit.z.mul(0.3).add(0.7)), side = tex(vec2(hit.z.mul(0.5).add(0.04), q.y)).mul(0.75);
  const ceil = mix(tex(vec2(0.5, 0.97)), vec3(0.8), step(0.35, fract(hit.z.mul(3))).mul(step(0.6, fract(hit.x.mul(3)))).mul(0.6).add(0.3));
  const inside = select(tz.lessThanEqual(t), back, select(ty.lessThanEqual(t), select(d.y.lessThan(0), floorC, ceil), side));
  // open late, some closed at night; by day the glass shows the room under the reflected sky
  const open = select(hr.greaterThanEqual(7).and(hr.lessThan(21.5)), 1, isShop ? step(h, 0.3) : 0.8).toVar(), glassy = pow(max(0, facing).oneMinus(), 3).mul(0.75).oneMinus(), dayK = clamp(c.glow.r, 0, 1).oneMinus();
  c.emis.assign(inside.mul(pane).mul(glassy).mul(mix(0.1, mix(0.85, 0.42, dayK), open)).add(c.col.rgb.mul(sign).mul(c.glow.r).mul(open.mul(0.7).add(0.5))));
  c.col.rgb.assign(mix(c.col.rgb, vec3(0.006, 0.008, 0.01), pane));
}
function room(c: Ctx, o: FacadeOpts, msk: any, f: any, h: any, h2: any, h3: any, V: any, tan: any, facing: any) {
  const office = o.mode < 1.5, share = litShare(o.mode, o.lit).toVar(), lit = step(h, share);
  const wc = office ? select(h2.lessThan(0.7), vec3(0.86, 0.93, 1), vec3(1, 0.9, 0.74)) : cool(h2);
  const d = vec3(dot(V, tan).div(3), V.y.div(3.6), max(1e-3, facing).div(3.4)).toVar();
  const tx = select(d.x.greaterThan(0), 1, 0).sub(f.x).div(safe(d.x)), ty = select(d.y.greaterThan(0), 1, 0).sub(f.y).div(safe(d.y)).toVar(), tz = float(1).div(d.z).toVar();
  const t = min(tx, min(ty, tz)).toVar(), hit = vec3(f, 0).add(d.mul(t)).toVar();
  const card = (office ? select(share.lessThan(0.12), 2, floor(h3.mul(2))) : floor(fract(h3.mul(3.7)).mul(5)).add(3)).toVar();
  const back = texture(o.interior, vec2(mod(card, 4), floor(card.div(4)).oneMinus()).add(clamp(hit.xy, 0.004, 0.996)).div(vec2(4, 2))).level(0).rgb;
  const wallC = office ? vec3(0.62, 0.64, 0.67) : vec3(0.62, 0.48, 0.32), floorC = office ? vec3(0.16, 0.17, 0.19) : vec3(0.26, 0.15, 0.08), ceilC = office ? vec3(0.95) : vec3(0.42, 0.36, 0.3);
  const ceilK = office ? step(0.5, fract(hit.x.mul(2).add(0.25))).mul(step(0.3, fract(hit.z.mul(1.5)))).mul(0.4).add(0.6) : hit.z.mul(0.4).oneMinus();
  const x = select(tz.lessThanEqual(t), back, select(ty.lessThanEqual(t), select(d.y.lessThan(0), floorC.mul(hit.z.mul(0.4).add(0.6)), ceilC.mul(ceilK)), wallC.mul(hit.z.mul(0.45).oneMinus()))).toVar();
  if (!office) { const tm = u(SURF.uSurfTime); x.addAssign(vec3(0.2, 0.35, 0.85).mul(sin(tm.mul(7).add(h.mul(50))).mul(sin(tm.mul(2.3).add(h.mul(20)))).mul(0.45).add(0.55)).mul(0.35).mul(select(card.equal(3), 1, 0))); } // TV glow
  If(h3.greaterThan(0.74).and(f.y.greaterThan(mix(0.9, 0.5, fract(h3.mul(7.3))))), () => { x.assign(vec3(0.72, 0.66, 0.55).mul(step(0.4, fract(f.y.mul(40))).mul(0.3).add(0.7))); }); // blinds
  c.emis.mulAssign(msk.mul(lit).mul(x).mul(wc).mul(fract(h.mul(37.1)).mul(0.5).add(0.85)));
}

/** the merged building atlas: wrap the repeating UVs inside one cell of the sheet, keep the per-window lights */
export function atlasStage(m: THREE.MeshStandardMaterial, uIn: number, uPad: number, uMax: number) {
  const S = (c: Ctx) => {
    if (c.sh.at) return c.sh.at;
    const a = varying(attribute('aAtl', 'vec4'), 'vAtl'), v = uv(), gx = dFdx(v).mul(uIn).toVar(), gy = dFdy(v).mul(uIn).toVar(), gl = max(length(gx), length(gy)).toVar(), k = min(1, float(uMax).div(max(gl, 1e-6))).toVar();
    const p = a.xy.add(uPad).add(fract(v).mul(uIn)).toVar(), gX = gx.mul(k), gY = gy.mul(k);
    const data = texture(m.roughnessMap, p).grad(gX, gY).toVar();
    return c.sh.at = { a, data, map: texture(m.map, p).grad(gX, gY) };
  };
  stage(m, {
    key: 'atlas', ownGlow: true,
    map: c => vec4(m.color.r, m.color.g, m.color.b, 1).mul(S(c).map),
    mr: c => ({ rough: S(c).data.g.mul(m.roughness), metal: S(c).data.b.mul(m.metalness) }),
    emis: c => {
      const { a, data } = S(c), lit = varying(attribute('aLit', 'float'), 'vLitA'), cell = floor(uv().mul(a.zw)).toVar(), h = bh21(cell).toVar(), h2 = bh21(cell.add(17.3));
      const win = select(a.w.lessThan(1.5), c.col.rgb.mul(1.6), cool(h2).mul(step(h, lit)).mul(fract(h.mul(37.1)).mul(0.4).add(0.16))); // ground floors show the shop, not a blank panel
      c.emis.mulAssign(data.r.mul(select(a.z.greaterThan(0.5), win, c.vcol.mul(lit).mul(0.7))));
    },
  });
}

/** the gradient sky behind the glass reflections */
export function envSkyMaterial(): THREE.Material {
  const m = new NodeMaterial() as any, p = varying(normalize(positionLocal), 'vP'), y = p.y;
  const top = vec3(0.32, 0.5, 0.78), hor = vec3(0.86, 0.9, 0.94), gnd = vec3(0.24, 0.24, 0.23);
  const c = select(y.greaterThan(0), mix(hor, top, pow(max(y, 0), 0.55)), mix(hor.mul(0.7), gnd, pow(max(y.negate(), 0), 0.4)));
  const sun = pow(max(0, dot(p, normalize(vec3(0.5, 0.6, 0.3)))), 200);
  m.fragmentNode = vec4(c.add(vec3(4, 3.6, 3).mul(sun)), 1); m.side = THREE.BackSide; m.depthWrite = false; m.fog = false; return m;
}
