// Hash and value-noise functions, matching the GLSL ones the city's surfaces were tuned with.
import { T } from './core';
const { Fn, float, vec2, vec3, fract, dot, floor, mix, max, sin, cos } = T;
const fn = (name: string, type: string, args: [string, string][], body: (...a: any[]) => any) =>
  Fn((a: any[]) => body(...a)).setLayout({ name, type, inputs: args.map(([n, t]) => ({ name: n, type: t })) });
const hash2 = (name: string, a: number, b: number, k: number) => fn(name, 'float', [['p', 'vec2']], p => {
  const q = fract(p.mul(vec2(a, b))).toVar(); q.addAssign(dot(q, q.add(k))); return fract(q.x.mul(q.y));
});
const noise2 = (name: string, h: any) => fn(name, 'float', [['p', 'vec2']], p => {
  const i = floor(p).toVar(), g = fract(p).toVar(), f = g.mul(g).mul(float(3).sub(g.mul(2))).toVar();
  return mix(mix(h(i), h(i.add(vec2(1, 0))), f.x), mix(h(i.add(vec2(0, 1))), h(i.add(vec2(1, 1))), f.x), f.y);
});
/** surfaces */
export const sh21 = hash2('sh21', 233.34, 851.73, 23.45), svn = noise2('svn', sh21);
export const sfbm = fn('sfbm', 'float', [['p', 'vec2']], p => svn(p).mul(0.55).add(svn(p.mul(2.03).add(7.1)).mul(0.3)).add(svn(p.mul(4.11).add(3.7)).mul(0.15)));
/** windows, snow and sky */
export const bh21 = hash2('bh21', 123.34, 456.21, 45.32), bvn = noise2('bvn', bh21);
export const fbm5 = fn('fbm5', 'float', [['p', 'vec2']], p => {
  const q = vec2(p).toVar(), s = float(0).toVar();
  for (let i = 0, a = 0.5; i < 5; i++, a *= 0.5) { s.addAssign(bvn(q).mul(a)); q.assign(q.mul(2.03).add(vec2(1.7, 9.2))); }
  return s;
});
export const h31 = fn('h31', 'float', [['p', 'vec3']], p => { const q = fract(p.mul(0.1031)).toVar(); q.addAssign(dot(q, q.zyx.add(31.32))); return fract(q.x.add(q.y).mul(q.z)); });
/** foliage */
export const snHash = fn('snHash', 'float', [['p', 'vec3']], p => { const q = fract(p.mul(0.3183).add(0.1)).mul(17).toVar(); return fract(q.x.mul(q.y).mul(q.z).mul(q.x.add(q.y).add(q.z))); });
/** rotate hue in YIQ by a radians */
export const hueShift = fn('hueShift', 'vec3', [['c', 'vec3'], ['a', 'float']], (c, a) => {
  const Y = dot(c, vec3(0.299, 0.587, 0.114)).toVar(), I = dot(c, vec3(0.596, -0.274, -0.322)).toVar(), Q = dot(c, vec3(0.211, -0.523, 0.312)).toVar();
  const ca = cos(a), sa = sin(a), I2 = I.mul(ca).sub(Q.mul(sa)).toVar(), Q2 = I.mul(sa).add(Q.mul(ca)).toVar();
  return max(vec3(0), vec3(Y.add(I2.mul(0.956)).add(Q2.mul(0.621)), Y.sub(I2.mul(0.272)).sub(Q2.mul(0.647)), Y.sub(I2.mul(1.106)).add(Q2.mul(1.703))));
});
export const lum3 = (c: any) => dot(c, vec3(0.3, 0.59, 0.11));
