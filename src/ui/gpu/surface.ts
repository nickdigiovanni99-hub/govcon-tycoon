// TSL twin of the weathering patch (c3/weathering.ts explains what each effect is; keep the two in step).
import * as THREE from 'three';
import { T, u, stage, type Ctx } from './core';
import { sh21, svn, sfbm, hueShift, lum3 } from './noise';
import { SURF, BRICK, MAX_LAMPS, type SurfKind } from '../c3/weathering';
const { Fn, If, Loop, Break, Continue, float, vec2, vec3, vec4, mix, smoothstep, step, select, floor, fract, abs, max, min, clamp, dot, normalize, sin, pow, sqrt, exp, reflect, cameraPosition, cameraViewMatrix, texture, uv, int, Discard, distance } = T;

const roadFrame = (wp: any) => {
  const pitch = u(SURF.uPitch), road = u(SURF.uRoad), h = road.mul(0.5);
  const g = wp.xz.sub(h).div(pitch).toVar(), gi = floor(g.add(0.5)).toVar(), gd = abs(g.sub(gi)).mul(pitch).toVar();
  const lat = float(99).toVar(), along = wp.x.add(wp.z).toVar(), seg = gi.add(vec2(0.25, 57.3)).toVar();
  If(gd.x.lessThan(h).and(gd.y.lessThan(h)), () => { /* junction box: its own age */ })
    .ElseIf(gd.y.lessThan(gd.x), () => { lat.assign(wp.z.sub(gi.y.mul(pitch).add(h))); along.assign(wp.x); seg.assign(vec2(floor(g.x), gi.y)); })
    .Else(() => { lat.assign(wp.x.sub(gi.x.mul(pitch).add(h))); along.assign(wp.z); seg.assign(vec2(gi.x, floor(g.y)).add(vec2(0.5, 31.7))); });
  return { lat, along, seg };
};
const wheelPath = (lat: any) => { const a = abs(lat); return select(a.lessThan(7), smoothstep(0.55, 1, abs(sin(a.mul(6.2832 / 3.4)))).mul(select(a.lessThan(3.5), 1, 0.35)), 0); };
const roadAge = (seg: any) => sh21(seg.mul(0.731).add(4.2));
/** mirror streaks of the nearest street lights on wet ground */
const lampGlints = Fn(([wp, rough]: any[]) => {
  const V = normalize(wp.sub(cameraPosition)), R = reflect(V, vec3(0, 1, 0)).toVar(), s = float(0).toVar(), lamps = u(SURF.uLamps), n = int(u(SURF.uLampN));
  Loop(MAX_LAMPS, ({ i }: any) => {
    If(i.greaterThanEqual(n), () => { Break(); });
    const L = lamps.element(i).sub(wp).toVar(), t = dot(L, R).toVar(); If(t.lessThanEqual(0), () => { Continue(); });
    const c = L.sub(R.mul(t)).toVar(), d2 = c.x.mul(c.x).add(c.z.mul(c.z)).add(c.y.mul(c.y).mul(0.05)), w = t.mul(rough.mul(0.06).add(0.008)).toVar();
    s.addAssign(exp(d2.negate().div(w.mul(w).add(0.0015))).mul(min(1, float(30).div(t.add(8)))));
  });
  return vec3(1, 0.72, 0.42).mul(s);
});

function wall(c: Ctx, kind: SurfKind, facade: boolean, brick: boolean, big: any, vert: any) {
  const { wp, nW, m, col, sh } = c, pitch = u(SURF.uPitch), wet = u(SURF.uWet);
  const q = wp.xz.sub(nW.xz.mul(0.8)).sub(u(SURF.uRoad)).toVar(), bi = floor(q.div(pitch)).toVar();
  const lot = bi.mul(3).add(floor(q.sub(bi.mul(pitch)).div(pitch.mul(0.4)))).toVar(), h1 = sh21(lot.add(0.37)).toVar(), h2 = sh21(lot.mul(1.71).add(9.2));
  const glassK = (facade && m.emissiveMap ? smoothstep(0.3, 0.7, texture(m.emissiveMap, uv()).r) : float(0)).toVar();
  const s = dot(wp.xz, vec2(nW.z.negate(), nW.x)).toVar();
  if (brick) {
    const k = sh.brickK = smoothstep(0.9, 0.955, texture(m.roughnessMap, uv()).g).mul(vert).toVar(), buv = vec2(s, wp.y).div(1.5);
    sh.brickN = texture(BRICK.uBrickN.value, buv).onRenderUpdate((_f: any, n: any) => { n.value = BRICK.uBrickN.value; }).xyz.mul(2).sub(1).toVar();
    const bc = texture(BRICK.uBrickC.value, buv).onRenderUpdate((_f: any, n: any) => { n.value = BRICK.uBrickC.value; }).rgb;
    col.rgb.mulAssign(mix(vec3(1), pow(bc.mul(2), vec3(1.25)), k)); col.rgb.assign(mix(col.rgb, vec3(lum3(col.rgb)), k.mul(0.22)));
  }
  const x = col.rgb.toVar();
  x.assign(mix(hueShift(x, h1.sub(0.5).mul(0.3)).mul(h2.mul(0.2).add(0.9)), x, glassK.mul(0.8)));
  x.mulAssign(big.mul(0.2).add(0.9));
  const lum = lum3(x).toVar();
  const run = svn(vec2(s.mul(2.7), wp.y.mul(0.06).add(h1.mul(9)))).mul(svn(vec2(s.mul(0.6).add(3), wp.y.mul(0.15))));
  const streak = smoothstep(0.35, 0.75, run).mul(vert).mul(big.mul(0.6).add(0.4)).toVar();
  if (facade && m.map && sh.grid) { // under each sill: a darker stain running down from the window corners
    const cu = uv().mul(sh.grid).toVar(), cf = fract(cu).toVar(), cy = cf.y.oneMinus().toVar();
    const below = select(cy.greaterThan(0.78), cy.sub(0.78).div(0.42), select(cy.lessThan(0.2), cy.add(0.22).div(0.42), 2));
    const colm = smoothstep(0.24, 0.3, cf.x).mul(smoothstep(0.7, 0.76, cf.x).oneMinus()), drip = svn(vec2(cu.x.mul(26), floor(cu.y).mul(3.1)));
    streak.addAssign(glassK.oneMinus().mul(colm).mul(smoothstep(0.35, 0.8, drip)).mul(max(0, below.oneMinus())).mul(0.9));
  }
  x.mulAssign(clamp(streak, 0, 1).mul(0.3).oneMinus());
  const base = smoothstep(0.2, svn(vec2(s.mul(0.35), 1)).mul(1.6).add(0.9), wp.y).oneMinus().toVar();
  x.assign(mix(x, x.mul(vec3(0.4, 0.36, 0.31)), base.mul(vert).mul(svn(vec2(s.mul(3), wp.y.mul(4))).mul(0.35).add(0.65))));
  const down = smoothstep(0.2, 0.8, nW.y.negate());
  if (kind === 'trim') {
    x.mulAssign(down.mul(0.45).add(smoothstep(0.5, 1, nW.y).mul(0.18).mul(big.add(0.5))).oneMinus());
    x.mulAssign(vert.mul(0.2).mul(smoothstep(8, 30, wp.y)).mul(smoothstep(0.45, 0.8, svn(vec2(s.mul(1.3), wp.y.mul(0.4))))).oneMinus());
  } else x.mulAssign(down.mul(0.35).oneMinus());
  const sunny = max(0, dot(normalize(nW.xz.add(1e-4)), normalize(u(SURF.uSunDir).xz))).mul(vert).mul(smoothstep(3, 40, wp.y));
  x.assign(mix(x, vec3(lum.mul(1.08).add(0.01)), sunny.mul(0.28).mul(glassK.oneMinus())));
  x.mulAssign(wet.mul(base.mul(0.2).add(0.1)).oneMinus());
  col.rgb.assign(x);
}
function asphalt(c: Ctx) {
  const { wp, col, sh } = c, wet = u(SURF.uWet), pud = u(SURF.uPuddle), { lat, along, seg } = roadFrame(wp);
  const age = roadAge(seg).toVar(), wheel = wheelPath(lat).toVar(), x = col.rgb.toVar(), lum = lum3(x).toVar();
  const fine = svn(wp.xz.mul(3.1)).toVar(), mid = sfbm(wp.xz.mul(0.35)), aged = smoothstep(0.25, 0.75, age);
  const fresh = vec3(0.028, 0.029, 0.032).mul(fine.mul(0.3).add(0.85)), old = vec3(lum).mul(vec3(1.55, 1.52, 1.47)).mul(mid.mul(0.3).add(0.85));
  x.assign(select(age.lessThan(0.25), mix(fresh, x, age.mul(2)), mix(x, old, aged.mul(0.85))));
  const hole = float(0).toVar();
  If(age.greaterThan(0.55), () => {
    const patchK = float(0).toVar(), pc = vec2(along.div(5.5), lat.div(2.4).add(0.5)).toVar(), pi = floor(pc).toVar(), pf = fract(pc).toVar(), ph = sh21(pi.add(seg.mul(3.3)));
    If(ph.lessThan(age.sub(0.55).mul(0.22)).and(svn(pi.mul(0.7).add(seg)).greaterThan(0.35)), () => {
      const e = min(pf, pf.oneMinus()).mul(vec2(5.5, 2.4)).toVar(), ed = min(e.x, e.y); patchK.assign(1);
      x.assign(mix(x, vec3(0.035, 0.036, 0.04).mul(fine.mul(0.2).add(0.9)), 0.9)); x.mulAssign(smoothstep(0.03, 0.09, ed).oneMinus().mul(0.55).oneMinus());
    });
    const cn = abs(sfbm(wp.xz.mul(0.3).add(seg)).sub(0.5));
    const crack = smoothstep(0.002, 0.007, cn).oneMinus().mul(patchK.oneMinus()).mul(smoothstep(0.6, 0.95, age)).mul(smoothstep(0.4, 0.6, svn(wp.xz.mul(0.08).add(seg.mul(2)))));
    x.mulAssign(crack.mul(0.6).oneMinus());
    const ph2 = svn(wp.xz.mul(0.55).add(seg.mul(7))).mul(wheel.mul(0.35).add(0.75)).toVar(), oldK = smoothstep(0.75, 1, age).toVar();
    hole.assign(smoothstep(0.86, 0.9, ph2).mul(oldK).mul(patchK.oneMinus()));
    const rim = smoothstep(0.82, 0.86, ph2).mul(hole.oneMinus()).mul(oldK);
    x.assign(mix(x, x.mul(1.35).add(0.01), rim.mul(0.6))); x.assign(mix(x, vec3(0.02, 0.019, 0.018).add(fine.mul(0.02)), hole));
  });
  x.mulAssign(wheel.mul(0.06).mul(age.sub(0.3)).add(1));
  const al = abs(lat), gutter = smoothstep(6.6, 8.4, al).mul(select(al.lessThan(9.2), 1, 0));
  const pm = sfbm(wp.xz.mul(0.11).add(13)).add(gutter.mul(0.16)).add(wheel.mul(0.07)).add(age.mul(0.08)).add(hole.mul(0.6));
  sh.pud = smoothstep(0, 0.16, pm.add(fine.sub(0.5).mul(0.04)).sub(float(0.97).sub(sqrt(pud).mul(0.3)))).mul(step(0.02, pud)).toVar(); sh.wetK = wet;
  x.mulAssign(max(wet, sh.pud).mul(0.35).add(sh.pud.mul(0.15)).oneMinus()); col.rgb.assign(x);
}
function paint(c: Ctx, big: any) {
  const { wp, col, sh } = c, { lat, seg } = roadFrame(wp), age = roadAge(seg).toVar(), wheel = wheelPath(lat).toVar();
  const wear = wheel.mul(age.mul(0.65).add(0.35)).add(smoothstep(0.6, 1, age).mul(0.25)).toVar();
  const grain = svn(wp.xz.mul(2.6)).mul(0.6).add(svn(wp.xz.mul(9).add(3.1)).mul(0.32)).add(svn(wp.xz.mul(31)).mul(0.08));
  wear.mulAssign(select(col.g.greaterThan(col.r.mul(1.6)), 0.35, 1)); // green bike lanes see few tyres
  Discard(grain.lessThan(wear.mul(0.8)));
  col.rgb.mulAssign(mix(1, 0.72, age.mul(0.7).add(wheel.mul(0.2))).mul(big.mul(0.08).add(0.92)));
  sh.wetK = u(SURF.uWet); sh.pud = null; col.rgb.mulAssign(sh.wetK.mul(0.25).oneMinus());
}
function walk(c: Ctx, kind: SurfKind, big: any, vert: any) {
  const { wp, nW, col, sh } = c, pud = u(SURF.uPuddle), up = step(0.5, nW.y).toVar(), x = col.rgb.toVar();
  x.mulAssign(big.mul(0.18).add(0.9)); x.mulAssign(smoothstep(0.55, 0.8, sfbm(wp.xz.mul(0.6).add(4))).mul(0.12).oneMinus());
  if (kind === 'kerb') x.mulAssign(vert.mul(0.25).mul(smoothstep(0, 0.2, wp.y).oneMinus()).oneMinus());
  const pm = sfbm(wp.xz.mul(0.16).add(3));
  sh.pud = smoothstep(0, 0.12, pm.sub(float(1.08).sub(pud.mul(0.3)))).mul(step(0.02, pud)).mul(up).toVar(); sh.wetK = u(SURF.uWet).mul(up.mul(0.25).add(0.75)).toVar();
  x.mulAssign(sh.wetK.mul(0.28).add(sh.pud.mul(0.12)).oneMinus()); col.rgb.assign(x);
}

export function weatherStage(m: THREE.Material, kind: SurfKind, opts: { facade?: boolean; brick?: boolean }, id = '') {
  const isWall = kind === 'wall' || kind === 'trim', night = u(SURF.uNight), brick = !!opts.brick && !!(m as any).roughnessMap;
  stage(m, {
    key: 'surf:' + kind + (opts.facade ? 'F' : '') + (brick ? 'B' : '') + id,
    color: c => {
      const { wp, nW } = c, vert = abs(nW.y).oneMinus().toVar(), big = sfbm(wp.xz.mul(0.045).add(wp.y.mul(0.03))).toVar();
      if (isWall) wall(c, kind, !!opts.facade, brick, big, vert);
      else if (kind === 'asphalt') asphalt(c);
      else if (kind === 'paint') paint(c, big);
      else if (kind === 'decal') {
        c.sh.wetK = u(SURF.uWet).mul(step(0.5, nW.y)).toVar(); c.sh.pud = null;
        c.col.rgb.mulAssign(c.sh.wetK.mul(0.3).oneMinus()); c.col.a.mulAssign(smoothstep(110, 160, distance(wp, cameraPosition)).oneMinus());
      } else walk(c, kind, big, vert);
    },
    rough: c => {
      if (isWall) { c.rough.assign(mix(c.rough, c.rough.mul(0.6), u(SURF.uWet).mul(0.6))); return; }
      c.rough.assign(mix(c.rough, kind === 'asphalt' ? 0.15 : kind === 'paint' ? 0.2 : 0.3, c.sh.wetK)); if (c.sh.pud) c.rough.assign(mix(c.rough, 0.025, c.sh.pud));
    },
    normal: brick ? c => { // relief: raised brick faces, sunk mortar
      const bn = c.sh.brickN, w = vec3(c.nW.z.negate(), 0, c.nW.x).mul(bn.x).add(vec3(0, 1, 0).mul(bn.y)).mul(c.sh.brickK).mul(0.9);
      c.n = normalize(c.n.add(cameraViewMatrix.mul(vec4(w, 0)).xyz));
    } : isWall || kind === 'paint' || kind === 'decal' ? undefined : c => {
      const rp = c.wp.xz.mul(3), t = u(SURF.uSurfTime), k = u(SURF.uRain).mul(c.sh.pud).mul(0.12);
      const w = vec2(svn(rp.add(vec2(t.mul(1.7), 0))).sub(svn(rp.add(vec2(0, t.mul(1.9))).add(5))), svn(rp.mul(1.3).sub(t.mul(1.3))).sub(0.5)).mul(k);
      c.n = normalize(c.n.add(vec3(w.x, 0, w.y)));
    },
    out: isWall ? undefined : c => {
      const { wp, sh, out } = c, pud = sh.pud, wk = pud ? max(sh.wetK.mul(0.55), pud).toVar() : sh.wetK.mul(0.55).toVar();
      if (pud) { // puddles mirror the sky above the street
        const Vv = normalize(wp.sub(cameraPosition)).toVar(), ry = Vv.y.negate(), fres = pow(max(0, ry).oneMinus(), 5).mul(0.96).add(0.04), sk = u(SURF.uSky);
        const sky = mix(sk.mul(0.45), sk, smoothstep(0.05, 0.35, ry)).add(vec3(0.035, 0.028, 0.02).mul(night));
        out.assign(mix(out, sky, clamp(fres.mul(1.4), 0, 0.85).mul(pud)));
      }
      If(wk.greaterThan(0.01).and(night.greaterThan(0.01)), () => { out.addAssign(lampGlints(wp, pud ? mix(0.35, 0.02, pud) : float(0.35)).mul(wk).mul(night).mul(1.3)); });
    },
  });
}
