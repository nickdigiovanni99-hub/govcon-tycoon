// Fixed cameras and the graphics speed test (menu > Speed test). The same views, hour, month and weather every time,
// so screenshots line up between versions and numbers can be compared between computers.
import * as THREE from 'three';
import type { City3D } from '../city3d';
import { gfxLevel, postOn } from './gfx';
import { backendName } from '../gpu/renderer';

export interface View { id: string; label: string; hour: number; pos: [number, number, number]; look: [number, number, number]; rain?: number }
/** Metres in the D.C. map; hour is game time. */
export const VIEWS: View[] = [
  { id: 'avenue', label: 'Avenue, midday', hour: 13, pos: [118, 2.3, 372], look: [190, 3.4, 369] },
  { id: 'sidewalk', label: 'Sidewalk and shops', hour: 10, pos: [108, 1.7, 357.5], look: [140, 2.3, 350] },
  { id: 'golden', label: 'Avenue, golden hour', hour: 19.8, pos: [118, 1.8, 366], look: [190, 6, 372] },
  { id: 'night', label: 'Avenue at night', hour: 20.8, pos: [118, 2.3, 372], look: [190, 3.4, 369] },
  { id: 'rain', label: 'Night rain', hour: 20.8, pos: [118, 1.6, 366], look: [170, 2.5, 362], rain: 1 },
  { id: 'over', label: 'Over the rooftops', hour: 15, pos: [70, 46, 369], look: [230, 0, 369] },
];

/** Pin the city to one view. Returns a function that gives the camera, clock and weather back. */
export function holdView(c3: City3D, v: View): () => void {
  const c = c3 as any, sky = c.sky.dbg, was = { month: sky.month, wx: sky.wx, wet: c.surf?.wetOverride, follow: c.followCam, foot: c.foot, fov: c.cam.fov };
  sky.month = 5; sky.wx = { kind: v.rain ? 'rain' : 'clear', amt: v.rain || 0 }; if (c.surf) c.surf.wetOverride = v.rain || 0;
  if (c.foot) c.foot = null;
  c.followCam = () => { c.cam.position.set(...v.pos); c.cam.up.set(0, 1, 0); c.cam.lookAt(new THREE.Vector3(...v.look)); if (c.cam.fov !== 50) { c.cam.fov = 50; c.cam.updateProjectionMatrix(); } };
  return () => { sky.month = was.month; sky.wx = was.wx; if (c.surf) c.surf.wetOverride = was.wet; c.foot = was.foot; c.followCam = was.follow; c.cam.fov = was.fov; c.cam.updateProjectionMatrix(); c.lastHour = -1; };
}

export interface ViewResult { id: string; label: string; fps: number; low: number; calls: number; tris: number }
export interface BenchResult { gpu: string; api: string; level: string; post: boolean; width: number; height: number; views: ViewResult[]; date: string }
export function gpuName(r: THREE.WebGLRenderer): string {
  const b = (r as any).backend, info = b?.device?.adapterInfo;
  if (b?.isWebGPUBackend) return [info?.vendor, info?.architecture, info?.description].filter(Boolean).join(' ') || 'WebGPU device';
  const gl = r.getContext() as WebGL2RenderingContext, x = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
}

let running = false;
export const benchRunning = () => running;
/**
 * Draw every view for `secs` seconds at the current preset with adaptive quality off. Frames are timed from one
 * animation frame to the next, so a result can't exceed the screen's refresh rate; `low` is the slowest 5% of frames.
 */
export async function runBench(c3: City3D, onStep: (label: string, k: number, n: number) => void, secs = 4): Promise<BenchResult> {
  if (running) throw new Error('already running'); running = true;
  const c = c3 as any, r = c3.renderer, adapt = c.adapt, level = c.q.level, info = r.info, auto = info.autoReset, out: ViewResult[] = [];
  const frame = () => new Promise<number>(res => requestAnimationFrame(res));
  c.adapt = () => {}; c.q.level = 0; c.applyStep(); info.autoReset = false;
  try {
    for (const [k, v] of VIEWS.entries()) {
      onStep(v.label, k, VIEWS.length); const back = holdView(c3, v);
      try {
        const draw = (dt: number) => { info.reset(); c3.render(dt, v.hour); };
        for (let i = 0; i < 20; i++) { await frame(); draw(0.016); } // shaders compile and props load in
        const t: number[] = []; let last = await frame(); const end = last + secs * 1000;
        while (last < end) { draw(0.016); const now = await frame(); if (!document.hidden) t.push(now - last); last = now; }
        t.sort((a, b) => a - b); const mean = t.reduce((a, b) => a + b, 0) / (t.length || 1), tail = t.slice(Math.floor(t.length * 0.95)), slow = tail.reduce((a, b) => a + b, 0) / (tail.length || 1);
        out.push({ id: v.id, label: v.label, fps: t.length ? 1000 / mean : 0, low: t.length ? 1000 / slow : 0, calls: info.render.calls, tris: info.render.triangles });
      } finally { back(); }
    }
    return { gpu: gpuName(r), api: backendName(r), level: gfxLevel(), post: postOn(), width: r.domElement.width, height: r.domElement.height, views: out, date: new Date().toISOString().slice(0, 10) };
  } finally { c.adapt = adapt; c.q.level = level; c.q.n = c.q.sum = 0; c.applyStep(); info.autoReset = auto; running = false; }
}
export function benchText(b: BenchResult): string {
  return [`Graphics: ${b.level}, post effects ${b.post ? 'on' : 'off'}, ${b.width} x ${b.height}`, `Renderer: ${b.api}`, `GPU: ${b.gpu}`,
    ...b.views.map(v => `${v.label}: ${v.fps.toFixed(0)} fps, slowest ${v.low.toFixed(0)} (${v.calls} draws, ${(v.tris / 1e6).toFixed(1)}M triangles)`)].join('\n');
}
