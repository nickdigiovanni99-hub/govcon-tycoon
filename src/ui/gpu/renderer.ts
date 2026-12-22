// Starts the new renderer and builds its post pipeline. The city canvas gets one renderer for the life of the page
// (WebGPU has to start asynchronously, and travelling between cities rebuilds the scene but keeps the device).
import * as THREE from 'three';
import { WebGPURenderer, PMREMGenerator, RenderPipeline } from 'three/webgpu';
import { ao } from 'three/examples/jsm/tsl/display/GTAONode.js';
import { bloom } from 'three/examples/jsm/tsl/display/BloomNode.js';
import { traa } from 'three/examples/jsm/tsl/display/TRAANode.js';
import { sharpen } from 'three/examples/jsm/tsl/display/SharpenNode.js';
import { CSMShadowNode } from 'three/examples/jsm/csm/CSMShadowNode.js';
import { T, u, GPU, CityMaterial } from './core';

let city: any = null;
/** Start the device while the title screen is up, on its own #world3d canvas. If it cannot start (or the player is in the city before it has), the page uses the old renderer. */
export async function startGPU(before: HTMLElement) {
  if (!GPU.on) return;
  const canvas = document.createElement('canvas'); canvas.id = 'world3d';
  try {
    const r = new WebGPURenderer({ canvas, antialias: true, powerPreference: 'high-performance', forceWebGL: GPU.forceWebGL }) as any;
    await r.init(); if (!GPU.on) { r.dispose(); return; }
    r.library.materialNodes.set('MeshStandardMaterial', CityMaterial);
    before.parentNode!.insertBefore(canvas, before); city = r;
  } catch (e) { console.warn('new renderer unavailable, using the old one', e); GPU.on = false; }
}
/** The city's renderer: the started device, or an ordinary WebGLRenderer. Settles which one this page uses. */
export function cityRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
  if (GPU.on && city && city.domElement === canvas) return city; GPU.on = false;
  return new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
}
export const releaseRenderer = (r: THREE.WebGLRenderer) => { if ((r as any) !== city) r.dispose(); };
export const pmremFor = (r: THREE.WebGLRenderer): THREE.PMREMGenerator => (r as any).isWebGPURenderer ? new PMREMGenerator(r as any) as any : new THREE.PMREMGenerator(r);
/** Start a new frame: shadow maps and post passes run once per frame, and the city may draw outside the browser's animation loop (the speed test does). */
export const nextFrame = (r: any) => { r._nodes?.nodeFrame?.update(); };
/** Which API is really in use, for the speed test. */
export function backendName(r: THREE.WebGLRenderer): string { const b = (r as any).backend; return !b ? 'WebGL (old renderer)' : b.isWebGPUBackend ? 'WebGPU' : 'WebGL 2'; }

/** Run `before` / `after` around each shadow-map pass of `scene`. */
export function hookShadowPass(r: any, scene: () => THREE.Object3D, before: () => void, after: () => void) {
  const orig = r.render.bind(r);
  r.render = (sc: any, cam: any) => { if (sc !== scene() || !cam.isOrthographicCamera) return orig(sc, cam); before(); try { return orig(sc, cam); } finally { after(); } };
}

/**
 * The sun's shadow in slices that grow with distance: about a centimetre per texel around the player, coarser far down
 * the street, so near shadows are crisp and far ones still exist. The slice count is fixed per page load; `tune`
 * applies a preset's map size and reach.
 */
export class SunCascades extends (CSMShadowNode as any as new (l: THREE.Light, o: any) => any) {
  key = '';
  constructor(light: THREE.DirectionalLight, cascades: number, size: number) {
    light.shadow.mapSize.set(size, size); // right from the first frame: a map resized while it is in use costs a dropped frame
    super(light, { cascades, maxFar: 200, mode: 'custom', lightMargin: 220, customSplitsCallback: (n: number, _near: number, _far: number, out: number[]) => { out.push(...(n === 3 ? [0.075, 0.28, 1] : n === 2 ? [0.2, 1] : [1])); } });
    this.fade = cascades > 1; (light.shadow as any).shadowNode = this;
  }
  /** Offsets in proportion to each slice's texel, or near shadows would come away from the things that cast them. */
  _updateShadowBounds() {
    super._updateShadowBounds();
    for (const l of this.lights) { const s = l.shadow, tx = (s.camera.right - s.camera.left) / s.mapSize.x; s.normalBias = Math.min(0.5, tx * 1.6); s.bias = -0.00015; }
  }
  tune(size: number, far: number, cam: THREE.PerspectiveCamera) {
    const key = [size, far, cam.fov.toFixed(1), cam.aspect.toFixed(3)].join(); if (key === this.key || !this.mainFrustum) return; this.key = key;
    this.maxFar = far; for (const l of this.lights) l.shadow.mapSize.set(size, size); this.updateFrustums();
  }
}
export interface PostOpts { ao: 'full' | 'half' | null; taa: boolean }
/** Scene, contact shading, bloom, tone mapping, then the colour grade in display space. */
export class Post {
  pipe: any; bloom: any; tint = { value: new THREE.Color(1, 1, 1) }; sat = { value: 1.06 }; con = { value: 1.05 }; vig = { value: 0.28 };
  constructor(r: any, scene: THREE.Scene, cam: THREE.PerspectiveCamera, o: PostOpts) {
    const { pass, mrt, output, velocity, vec3, vec4, mix, dot, smoothstep, screenUV, renderOutput, clamp } = T;
    const sp = pass(scene, cam, { samples: o.taa ? 0 : 4 });
    if (o.taa) sp.setMRT(mrt({ output, velocity, normal: vec4(T.packNormalToRGB(T.normalView), 1) }));
    let c = sp.getTextureNode('output'); const depth = sp.getTextureNode('depth');
    if (o.ao && o.taa) {
      const nt = sp.getTextureNode('normal'), a = ao(depth, T.sample((p: any) => T.unpackRGBToNormal(nt.sample(p))), cam) as any; a.resolutionScale = o.ao === 'half' ? 0.5 : 1;
      a.radius.value = 1.2; a.distanceExponent.value = 1.4; a.thickness.value = 1; a.scale.value = 1; a.samples.value = o.ao === 'half' ? 8 : 16; a.useTemporalFiltering = true;
      c = vec4(c.rgb.mul(mix(1, a.getTextureNode().r, nt.a)), c.a); // alpha: how much contact shading a surface takes
    }
    if (o.taa) c = traa(c, depth, sp.getTextureNode('velocity'), cam);
    this.bloom = bloom(c, 0.3, 0.45, 1.0);
    const lit = renderOutput(vec4(c.rgb.add(this.bloom.rgb), 1), THREE.ACESFilmicToneMapping, THREE.SRGBColorSpace);
    let x = lit.rgb.mul(u(this.tint)); x = mix(vec3(dot(x, vec3(0.2126, 0.7152, 0.0722))), x, u(this.sat)).sub(0.5).mul(u(this.con)).add(0.5);
    if (o.taa) x = (sharpen(vec4(clamp(x, 0, 1), 1) as any, 0.6) as any).rgb; // the temporal pass softens leaves, signs and brick; this brings the edges back
    const d = screenUV.sub(0.5); x = x.mul(smoothstep(0.25, 0.85, dot(d, d).mul(2.2)).mul(u(this.vig)).oneMinus());
    this.pipe = new RenderPipeline(r, vec4(clamp(x, 0, 1), 1)); this.pipe.outputColorTransform = false;
  }
  render() { this.pipe.render(); }
  dispose() { this.pipe.dispose(); }
}
