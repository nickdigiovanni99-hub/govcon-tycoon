// TSL twins of the smaller material patches: atmosphere, seasons, leaves, wind, decals, lamps, animals, room detail.
import * as THREE from 'three';
import { T, u, stage } from './core';
import { bvn, snHash, lum3 } from './noise';
import { ATM } from '../c3/sky';
import { SEASON } from '../c3/seasons';
const { If, Loop, float, vec2, vec3, mat3, mix, smoothstep, step, select, floor, abs, max, clamp, dot, normalize, length, sin, cos, pow, mod, positionGeometry, positionLocal, normalLocal, positionView, varying, attribute, texture, uv, Discard, cameraPosition } = T;

/** snow, wet ground and floodlights on everything (c3/sky.ts) */
export function atmosphereStage(m: THREE.Material) {
  stage(m, { key: 'atm', late: c => {
    const { wp, nW, col, rough, metal, emis } = c, up = nW.y, snow = u(ATM.uSnow), wet = u(ATM.uWet), fI = u(ATM.uFloodI), floods = u(ATM.uFlood);
    If(snow.greaterThan(0.001), () => {
      const n = bvn(wp.xz.mul(0.45)).mul(0.65).add(bvn(wp.xz.mul(3.1)).mul(0.35)).toVar(), dc = col.rgb;
      // roofs, ledges, cars, lawns; the streets and sidewalks stay clear (plowed and trodden)
      const lift = max(smoothstep(0.22, 0.3, wp.y), smoothstep(0.015, 0.06, dc.g.sub(max(dc.r, dc.b))).mul(smoothstep(0.04, 0.1, wp.y))).toVar();
      const a = snow.mul(smoothstep(0.42, 0.8, up)).mul(lift).mul(smoothstep(0.35, 0.62, n.add(snow.mul(0.45)))), b = snow.mul(0.25).mul(smoothstep(0.1, 0.4, up)).mul(lift).mul(n), s = max(a, b).toVar();
      col.rgb.assign(mix(col.rgb, vec3(0.86, 0.89, 0.94), s)); rough.assign(mix(rough, 0.72, s)); metal.assign(mix(metal, 0, s)); emis.mulAssign(s.mul(0.85).oneMinus());
    });
    If(wet.greaterThan(0.001), () => {
      const wu = wet.mul(smoothstep(0.55, 0.92, up)).toVar(), p = smoothstep(0.5, 0.78, bvn(wp.xz.mul(0.11)).mul(0.7).add(bvn(wp.xz.mul(0.53)).mul(0.3)));
      col.rgb.mulAssign(wu.mul(0.38).add(wet.mul(0.12)).oneMinus()); rough.assign(mix(rough, mix(0.32, 0.04, p), wu));
    });
    If(fI.greaterThan(0.001), () => {
      Loop(ATM.uFlood.value.length, ({ i }: any) => {
        const f = floods.element(i).toVar(), d = wp.xz.sub(f.xy).toVar(), r = length(d).toVar();
        If(f.z.greaterThan(0).and(r.lessThanEqual(f.z)).and(wp.y.lessThanEqual(f.w)), () => {
          const dir = d.div(max(r, 0.001)), hl = length(nW.xz).toVar();
          const face = clamp(select(hl.greaterThan(0.01), dot(nW.xz.div(max(hl, 0.001)), dir).mul(hl), 0).mul(0.85).add(0.2).add(max(up, 0).mul(0.25)), 0, 1);
          const fall = smoothstep(f.z.mul(0.55), f.z, r).oneMinus().mul(clamp(wp.y.div(f.w), 0, 1).mul(0.6).oneMinus());
          emis.addAssign(u(ATM.uFloodCol).mul(col.rgb).mul(face).mul(fall).mul(fI));
        });
      });
    });
  } });
}

/** autumn colour, bare winter crowns and holiday lights (c3/seasons.ts) */
export function seasonStage(m: THREE.Material, branches: boolean) {
  const p = T.varyingProperty('vec3', 'vSnP'); // where the leaf sits before the wind moves it, so the pattern holds still
  stage(m, { key: 'season' + (branches ? 'b' : ''), placed: () => { p.assign(positionLocal); },
    color: c => {
      const col = c.col, fall = u(SEASON.uFall), bare = u(SEASON.uBare), l = dot(col.rgb, vec3(0.299, 0.587, 0.114)).toVar();
      const tree = snHash(floor(p.mul(0.08)).add(3.7)).toVar(), h = clamp(sin(dot(p, vec3(1.1, 1.7, 0.9))).mul(0.35).add(0.5).add(tree.sub(0.5).mul(0.3)), 0, 1);
      const f = mix(mix(vec3(0.95, 0.55, 0.12), vec3(0.85, 0.22, 0.08), h), vec3(0.75, 0.62, 0.18), step(0.7, tree)).mul(l.mul(1.6).add(0.55));
      col.rgb.assign(mix(col.rgb, f, fall.mul(tree.mul(0.25).add(0.75))));
      const k = branches ? mix(0.985, 0.86, smoothstep(35, 90, length(positionView))) : 0.86;
      Discard(bare.greaterThan(0).and(snHash(floor(p.mul(11))).lessThan(bare.mul(k))));
      col.rgb.assign(mix(col.rgb, vec3(0.3, 0.25, 0.2).mul(l.add(0.7)), bare));
    },
    emis: c => {
      c.emis.mulAssign(u(SEASON.uBare).oneMinus()); // the green lamp-lit glow is for leaves only
      const li = u(SEASON.uLights);
      If(li.greaterThan(0), () => {
        const k = snHash(floor(p.mul(4.5)).add(9.1)).toVar(), bulb = select(k.greaterThan(0.98), vec3(1, 0.12, 0.08), select(k.greaterThan(0.965), vec3(0.15, 0.9, 0.25), vec3(1, 0.62, 0.22)));
        c.emis.addAssign(bulb.mul(sin(u(SEASON.uTime).mul(k.mul(3).add(1.5)).add(k.mul(60))).mul(1.2).add(2.2)).mul(li).mul(step(0.88, k)));
      });
    } });
}

const sway = (t: any, base: number, amt: number, fine: boolean) => () => {
  const p = positionLocal, g = positionGeometry, k = max(0, g.y.sub(base)).mul(amt).toVar();
  const dx = sin(t.mul(1.3).add(p.x.mul(0.11)).add(p.z.mul(0.07))).add(fine ? sin(t.mul(3.7).add(g.z.mul(1.9))).mul(0.35) : sin(t.mul(3.1).add(p.z.mul(0.5))).mul(0.25)).mul(k);
  const dz = cos(t.mul(1.1).add(p.z.mul(0.09))).mul(0.6).add(fine ? cos(t.mul(3.1).add(g.x.mul(2.1))).mul(0.35) : 0).mul(k);
  positionLocal.addAssign(vec3(dx, 0, dz));
};
/** the sun as the leaves see it: set by Sky every frame */
export const SUN = { dir: { value: new THREE.Vector3(0, 1, 0) }, col: { value: new THREE.Color(0, 0, 0) } };
/** scanned street-tree leaves (c3/trees3d.ts) */
export function leafStage(m: THREE.Material, wind: { value: number }, night: { value: number }) {
  (m as any).mrtNode = T.mrt({ normal: T.vec4(T.packNormalToRGB(T.normalView), 0.25) }); // crowns carry their own baked shading
  stage(m, { key: 'leaf', oneSided: true, world: sway(u(wind), 2.6, 0.012, true),
    color: c => { c.col.rgb.assign(mix(c.col.rgb, vec3(lum3(c.col.rgb)).mul(vec3(1.08, 1.02, 0.8)), 0.32)); }, // the leaf photos are greener than leaves on a street
    emis: c => { c.emis.addAssign(c.col.rgb.mul(vec3(1, 0.86, 0.62)).mul(u(night)).mul(0.1)); },
    out: c => { // sun through the leaves, seen from the shaded side
      const thru = pow(max(0, dot(normalize(c.wp.sub(cameraPosition)), u(SUN.dir))), 2).mul(0.5).add(0.1);
      c.out.addAssign(c.col.rgb.mul(vec3(1.05, 1.15, 0.55)).mul(u(SUN.col)).mul(thru).mul(0.32).mul(c.vcol.r));
    } });
}
export function windStage(m: THREE.Material, t: { value: number }, amt: number) { stage(m, { key: 'wind' + amt, world: sway(u(t), 2, amt, false) }); }

/** one cell of the decal sheet per instance, with its own strength (c3/decals.ts) */
export function decalStage(m: THREE.MeshStandardMaterial, N: number) {
  stage(m, { key: 'decal', map: c => {
    const a = varying(attribute('aCell', 'vec2'), 'vCell'), k = floor(a.x.add(0.5));
    c.sh.decalA = a.y; return texture(m.map, uv().add(vec2(mod(k, N), float(N - 1).sub(floor(k.div(N))))).div(N));
  }, color: c => { c.col.a.mulAssign(c.sh.decalA); } });
}
export function lampStage(m: THREE.Material) { stage(m, { key: 'lamp', emis: c => { c.emis.mulAssign(c.vcol); } }); }

/** animals: wings, head, legs and tail move about their pivots in the vertex stage (c3/fauna.ts) */
export function rigStage(m: THREE.Material, uTime: { value: number }, o: { rate: number; stride: number; peck: number; headRate: number; nod: number; wag: number }) {
  const rx = (a: any) => { const c = cos(a), s = sin(a); return mat3(vec3(1, 0, 0), vec3(0, c, s), vec3(0, s.negate(), c)); };
  const rz = (a: any) => { const c = cos(a), s = sin(a); return mat3(vec3(c, s, 0), vec3(s.negate(), c, 0), vec3(0, 0, 1)); };
  const ry = (a: any) => { const c = cos(a), s = sin(a); return mat3(vec3(c, 0, s.negate()), vec3(0, 1, 0), vec3(s, 0, c)); };
  stage(m, { key: 'rig' + Object.values(o).join(','), local: () => {
    const rig = attribute('aRig', 'vec4'), an = attribute('aAnim', 'vec4'), part = rig.x, pv = rig.yzw, d = positionLocal.sub(pv).toVar(), t = u(uTime);
    const ph = an.x, fly = an.y, walk = an.z, amp = an.w, p = positionLocal, n = normalLocal;
    If(part.greaterThan(0.5).and(part.lessThan(1.5)), () => {          // wing: folded along the body on the ground, flapping in the air
      const R = rx(select(pv.z.greaterThanEqual(0), -1, 1).mul(sin(t.mul(o.rate).add(ph)).mul(0.95).mul(amp).add(0.1))).toVar();
      const fold = vec3(d.x.mul(0.85).sub(abs(d.z).mul(0.55)), d.y.add(abs(pv.z).mul(0.25)).sub(abs(d.z).mul(0.08)), pv.z.mul(0.85).add(d.z.mul(0.05)));
      p.assign(pv.add(mix(fold, R.mul(d), fly))); If(fly.greaterThan(0.5), () => { n.assign(R.mul(n)); });
    }).ElseIf(part.greaterThan(1.5).and(part.lessThan(2.5)), () => {   // head: pecks / grazes / barks when still, nods when walking
      const k = fly.oneMinus().mul(walk.oneMinus()), R = rz(pow(max(0, sin(t.mul(o.headRate).mul(amp.mul(3).add(1)).add(ph.mul(3)))), 6).mul(k).mul(-o.peck)).toVar();
      p.assign(pv.add(R.mul(d)).add(vec3(sin(t.mul(o.stride).add(ph)), cos(t.mul(o.stride * 2).add(ph)).mul(0.4), 0).mul(walk).mul(o.nod))); n.assign(R.mul(n));
    }).ElseIf(part.greaterThan(2.5).and(part.lessThan(4.5)), () => {   // legs: two diagonal pairs swing about the hip
      const R = rz(sin(t.mul(o.stride).add(ph).add(select(part.greaterThan(3.5), Math.PI, 0))).mul(0.6).mul(walk)).toVar(); p.assign(pv.add(R.mul(d))); n.assign(R.mul(n));
    }).ElseIf(part.greaterThan(4.5).and(part.lessThan(5.5)), () => {   // tail: sway, faster when excited (amp)
      const R = ry(sin(t.mul(o.wag).mul(amp.mul(3).add(1)).add(ph)).mul(amp.mul(0.35).add(0.25))).toVar(); p.assign(pv.add(R.mul(d))); n.assign(R.mul(n));
    });
  } });
}

/** triplanar detail on flat-coloured furniture and walls (interior3d.ts) */
export function triplanarStage(m: THREE.Material, tex: THREE.Texture, sc: number, key: string) {
  stage(m, { key: 'tp-' + key, color: c => {
    const bw = pow(abs(c.nW), vec3(4)).toVar(); bw.divAssign(bw.x.add(bw.y).add(bw.z)); const p = c.wp.mul(sc);
    const v = texture(tex, p.zy).r.mul(bw.x).add(texture(tex, p.xz).r.mul(bw.y)).add(texture(tex, p.xy).r.mul(bw.z));
    c.col.rgb.mulAssign(v.mul(0.8).add(0.6));
  } });
}
