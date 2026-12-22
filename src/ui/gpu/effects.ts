// TSL twins of the stand-alone shaders: sky dome, lamp halos, manhole steam, car smoke, rain, snow and splashes.
import * as THREE from 'three';
import { T, shaderNode } from './core';
import { bvn, fbm5, h31 } from './noise';
const { If, Fn, float, vec2, vec3, vec4, mix, smoothstep, step, select, floor, fract, abs, max, clamp, dot, cross, normalize, length, sin, cos, pow, sqrt, exp, mod, positionGeometry, uv, attribute, varying, texture, cameraViewMatrix, cameraProjectionMatrix, modelViewMatrix } = T;

export const skyMaterial = (sm: THREE.ShaderMaterial) => shaderNode(sm, U => ({
  color: Fn(() => {
    const d = normalize(varying(positionGeometry, 'vDir')).toVar(), y = d.y, mu = dot(d, U.uSunDir).toVar(), mu01 = max(mu, 0).toVar(), up = max(y, 0).toVar();
    const col = mix(U.uHor, U.uZen, pow(clamp(y, 0, 1), 0.5)).toVar();
    // the horizon warms toward the sun (low sun) and the city glows orange at night
    col.addAssign(U.uSunCol.mul(exp(up.mul(-6))).mul(pow(max(mu.mul(0.5).add(0.5), 0), 5)).mul(0.55).mul(U.uSunVis)); col.addAssign(U.uGlow.mul(exp(up.mul(-9))));
    If(U.uStars.greaterThan(0.01).and(y.greaterThan(0)), () => {
      const p = d.mul(260).toVar(), c = floor(p).toVar(), h = h31(c).toVar();
      If(h.greaterThan(0.982), () => {
        const o = c.add(0.5).add(vec3(h31(c.add(1.3)), h31(c.add(2.7)), h31(c.add(5.1))).sub(0.5).mul(0.7)), tw = sin(U.uTime.mul(h.mul(6).add(1.5)).add(h.mul(80))).mul(0.35).add(0.65);
        col.addAssign(vec3(0.85, 0.9, 1).mul(smoothstep(0, 0.16, length(p.sub(o))).oneMinus()).mul(h.sub(0.982).mul(55)).mul(tw).mul(U.uStars).mul(smoothstep(0.02, 0.3, y)));
      });
    });
    // moon: a lit disc with its phase, and a soft halo
    const mm = dot(d, U.uMoonDir).toVar();
    If(U.uMoonVis.greaterThan(0.001), () => {
      const disc = smoothstep(0.99955, 0.9997, mm).toVar();
      If(disc.greaterThan(0), () => {
        const ax = normalize(cross(U.uMoonDir, select(abs(U.uMoonDir.y).lessThan(0.99), vec3(0, 1, 0), vec3(1, 0, 0)))).toVar(), ay = cross(ax, U.uMoonDir);
        const q = vec2(dot(d, ax), dot(d, ay)).div(0.0245).toVar(), z = sqrt(max(0, dot(q, q).oneMinus())), ph = U.uMoonPhase.mul(6.2832);
        const lit = smoothstep(-0.05, 0.1, dot(vec3(q, z), vec3(sin(ph), 0, cos(ph).negate())));
        col.assign(mix(col, vec3(1, 0.97, 0.9).mul(lit.mul(bvn(q.mul(3).add(7)).mul(0.18).add(0.82)).mul(2.4).add(0.05)), disc.mul(U.uMoonVis)));
      });
      col.addAssign(vec3(0.6, 0.68, 0.85).mul(pow(max(mm, 0), 300)).mul(0.25).mul(U.uMoonVis).mul(abs(U.uMoonPhase.sub(0.5)).mul(1.6).oneMinus()));
    });
    // clouds: a drifting fbm deck, thicker with the weather
    If(y.greaterThan(0), () => {
      const p = d.xz.div(y.add(0.06)).mul(0.8).add(vec2(0.006, 0.0022).mul(U.uTime)).toVar(), n = fbm5(p.mul(1.3)), n2 = fbm5(p.mul(3.1).add(4)).toVar();
      const cov = smoothstep(float(0.64).sub(U.uCloud.mul(0.52)), float(0.92).sub(U.uCloud.mul(0.46)), n.mul(0.8).add(n2.mul(0.25))).toVar();
      const cc = mix(U.uCloudShade, U.uCloudLit, clamp(n2.sub(0.5).mul(1.6).add(0.5).add(pow(mu01, 4).mul(0.6)), 0, 1)).add(U.uSunCol.mul(pow(mu01, 10)).mul(0.6).mul(U.uSunVis).mul(cov.mul(0.6).oneMinus()));
      col.assign(mix(col, cc, cov.mul(smoothstep(0, 0.08, y)).mul(0.96)));
    });
    // melt into the fog at the horizon so far geometry and sky meet without a seam
    col.assign(mix(U.uFogCol, col, smoothstep(-0.02, 0.16, y)));
    col.addAssign(U.uSunCol.mul(pow(mu01, 14).mul(0.28).add(pow(mu01, 380).mul(2.2))).mul(U.uSunVis));
    col.addAssign(U.uSunCol.mul(smoothstep(0.99985, 0.99993, mu)).mul(30).mul(U.uSunVis).mul(U.uCloud.mul(0.92).oneMinus()).mul(step(0, y.add(0.02))));
    col.addAssign(vec3(0.75, 0.8, 1).mul(U.uFlash).mul(smoothstep(-0.1, 0.4, y).mul(0.6).add(0.4)));
    return vec4(col, 1);
  })(),
}));

export const haloMaterial = (sm: THREE.ShaderMaterial) => shaderNode(sm, U => {
  const P = attribute('aPos', 'vec4'), v = cameraViewMatrix.mul(vec4(P.xyz, 1)), dist = v.z.negate();
  const s = P.w.mul(U.uWet.mul(0.6).add(1)).mul(smoothstep(40, 260, dist).mul(1.2).add(1)), vA = varying(smoothstep(260, 520, dist).oneMinus().mul(smoothstep(1.5, 6, dist)), 'vA');
  const r = length(uv().sub(0.5)).mul(2).toVar(), g = exp(r.mul(r).mul(-9)).mul(0.9).add(exp(r.mul(-3.2)).mul(0.25));
  return { vertex: cameraProjectionMatrix.mul(vec4(v.xy.add(positionGeometry.xy.mul(s)), v.z.add(0.6), 1)), color: vec4(varying(attribute('aCol', 'vec3'), 'vCol').mul(g).mul(U.uI).mul(vA).mul(smoothstep(0.85, 1, r).oneMinus()), 1) };
});

/** Points as camera-facing quads: one instance per point, the point's attributes shared with the given geometry. */
export function pointQuads(g: THREE.BufferGeometry): THREE.InstancedBufferGeometry {
  const q = new THREE.PlaneGeometry(1, 1), o = new THREE.InstancedBufferGeometry(); o.index = q.index; o.setAttribute('position', q.attributes.position); o.setAttribute('uv', q.attributes.uv);
  for (const k in g.attributes) { const a = g.attributes[k] as THREE.BufferAttribute, b = new THREE.InstancedBufferAttribute(a.array as Float32Array, a.itemSize); b.setUsage(THREE.DynamicDrawUsage); o.setAttribute(k === 'position' ? 'pAt' : k, b); }
  o.instanceCount = g.attributes.position.count; return o;
}
const billboard = (at: any, size: any) => { const v = modelViewMatrix.mul(vec4(at, 1)); return cameraProjectionMatrix.mul(vec4(v.xy.add(positionGeometry.xy.mul(size)), v.z, 1)); };
export const steamMaterial = (sm: THREE.ShaderMaterial) => shaderNode(sm, U => {
  const p0 = attribute('pAt', 'vec3'), ph = attribute('aPh', 'float'), age = fract(U.uT.mul(0.22).add(ph)), sd = fract(sin(dot(p0.xz, vec2(12.9898, 78.233)).add(ph.mul(37))).mul(43758.5));
  const p = p0.add(vec3(sd.sub(0.5).mul(0.5).add(age.mul(2.4)).add(sin(U.uT.mul(0.9).add(ph.mul(20))).mul(0.5).mul(age)), age.mul(3.2).add(0.1), fract(sd.mul(7.3)).sub(0.5).mul(age.mul(1.6).add(0.4)).add(age.mul(0.8))));
  const dist = modelViewMatrix.mul(vec4(p, 1)).z.negate(), vA = smoothstep(90, 140, dist).oneMinus().mul(smoothstep(0, 0.15, age)).mul(age.oneMinus());
  const c = uv().sub(0.5), a = max(0, dot(c, c).mul(4).oneMinus()).toVar();
  return { vertex: billboard(p, select(vA.greaterThan(0), age.mul(4.2).add(0.9), 0)), color: vec4(vec3(0.86, 0.88, 0.9).mul(U.uLight), a.mul(a).mul(varying(vA, 'vA')).mul(0.22)) };
});
export const smokeMaterial = (sm: THREE.ShaderMaterial) => shaderNode(sm, U => ({
  vertex: billboard(attribute('pAt', 'vec3'), attribute('size', 'float')),
  color: vec4(vec3(varying(attribute('shade', 'float'), 'vS')).mul(U.light), texture(U.map, uv()).a.mul(varying(attribute('alpha', 'float'), 'vA'))),
}));

export const dropMaterial = (sm: THREE.ShaderMaterial) => shaderNode(sm, U => {
  const seed = attribute('aSeed', 'vec4'), snow = step(0.5, U.uSnow), half = U.uBox.mul(0.5), g = positionGeometry;
  const vert = Fn(() => {
    const p = seed.xyz.mul(U.uBox).add(U.uVel.mul(U.uTime).mul(seed.w.mul(0.4).add(0.8))).toVar();
    p.addAssign(vec3(sin(U.uTime.mul(0.9).add(seed.w.mul(40))), 0, cos(U.uTime.mul(0.7).add(seed.w.mul(23)))).mul(0.7).mul(snow));
    p.assign(mod(p.sub(U.uCam).add(half), U.uBox).add(U.uCam).sub(half));
    const a = cameraViewMatrix.mul(vec4(p, 1)).toVar(), b = cameraViewMatrix.mul(vec4(p.sub(normalize(U.uStreak).mul(U.uLen)), 1)).toVar();
    const sd = b.xy.sub(a.xy).toVar(), sl = length(sd).toVar(), dir = select(sl.greaterThan(1e-4), sd.div(max(sl, 1e-4)), vec2(0, 1)).toVar(), v = mix(a, b, g.y.add(0.5)).toVar(), w = U.uWidth.mul(fract(seed.w.mul(13)).mul(0.6).add(0.7));
    const xy = v.xy.add(vec2(dir.y.negate(), dir.x).mul(g.x).mul(w)).add(dir.mul(g.y).mul(w).mul(snow));
    const vis = step(seed.w, U.uAmt).mul(smoothstep(0.4, 2.5, a.z.negate())).mul(smoothstep(U.uBox.x.mul(0.32), U.uBox.x.mul(0.5), length(p.xz.sub(U.uCam.xz))).oneMinus()).toVar();
    vA.assign(vis); return select(vis.greaterThan(0), cameraProjectionMatrix.mul(vec4(xy, v.z, 1)), vec4(2, 2, 2, 1));
  });
  const vA = T.varyingProperty('float', 'vDropA'), q = varying(g.xy.add(0.5), 'vQ');
  const a = select(snow.greaterThan(0.5), smoothstep(0.35, 1, length(q.sub(0.5)).mul(2)).oneMinus(), abs(q.x.sub(0.5)).mul(2).oneMinus().mul(smoothstep(0, 0.35, q.y)).mul(q.y.oneMinus().mul(0.55).add(0.45)));
  return { vertex: vert(), color: vec4(U.uCol, a.mul(U.uAlpha).mul(vA)) };
});
export const splashMaterial = (sm: THREE.ShaderMaterial) => shaderNode(sm, U => {
  const seed = attribute('aSeed', 'vec4'), g = positionGeometry, c = U.uTime.div(seed.z.mul(0.2).add(0.42)).add(seed.w), ph = fract(c), o = fract(seed.xy.add(vec2(0.618, 0.4142).mul(floor(c)))).mul(2).sub(1);
  const s = ph.mul(0.38).add(0.12), wp = vec3(U.uCam.x.add(o.x.mul(U.uR)).add(g.x.mul(s)), U.uGround.add(0.05), U.uCam.z.add(o.y.mul(U.uR)).add(g.z.mul(s)));
  const vA = varying(step(seed.w, U.uAmt).mul(smoothstep(U.uR.mul(0.6), U.uR, length(o).mul(U.uR)).oneMinus()), 'vA'), vP = varying(ph, 'vPh'), r = length(varying(g.xz, 'vQ')).mul(2).toVar();
  const ring = smoothstep(0, 0.18, abs(r.sub(0.75))).oneMinus().mul(vP.oneMinus()).add(smoothstep(0, 0.35, r).oneMinus().mul(smoothstep(0, 0.35, vP).oneMinus()).mul(1.2));
  return { vertex: cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(wp, 1)), color: vec4(U.uCol, ring.mul(U.uAlpha).mul(vA)) };
});

