// Live 3D preview for the character creator: your founder in 3D, idling, with drag to rotate and wheel to zoom.
// Falls back to the 2D portrait if WebGL or the models are not available.
import * as THREE from 'three';
import { makePerson, clipPack, Motion } from './c3/people3d';
import { rbOf } from './sprites';
import { rbBody } from '../config/rboutfits';

const BASE = 'assets/car3d/';
let R: THREE.WebGLRenderer | null = null, scene: THREE.Scene, cam: THREE.PerspectiveCamera;
let holder: THREE.Group, mo: Motion | null = null, cur = '', raf = 0, last = 0, yaw = 0.35, dist = 4.3, spin = 0.25, dragging = false, failed = false;
let host: HTMLCanvasElement | null = null;

function avatarOf(look: any): [string, string, string, number] {
  const a = rbOf(look || {}), g = a ? a.g : String((look && look.body) || 'm')[0] === 'f' ? 'f' : 'm';
  const id = a ? a.id : /^(Business|Male|Female)_/.test((look && look.rb) || '') ? look.rb : g === 'f' ? 'Business_Female_01' : 'Business_Male_01';
  return [id, g, (look && look.rbo) || '', Math.max(0.9, Math.min(1.1, (look && look.ht) || 1))];
}

function init(cv: HTMLCanvasElement): boolean {
  if (R && host === cv) return true;
  if (failed) return false;
  try {
    R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: false });
  } catch { failed = true; return false; }
  host = cv;
  R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  R.setSize(cv.width, cv.height, false);
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(30, cv.width / cv.height, 0.1, 50);
  scene.add(new THREE.HemisphereLight(0xeef3ff, 0x3a3328, 1.4));
  const key = new THREE.DirectionalLight(0xfff2e0, 2.4); key.position.set(2.5, 4, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fc4ff, 1.4); rim.position.set(-3, 3, -3); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(0.75, 48), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.002; scene.add(floor);
  holder = new THREE.Group(); scene.add(holder);
  // drag to rotate, wheel to zoom
  let px = 0;
  cv.style.cursor = 'grab'; cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', e => { dragging = true; px = e.clientX; spin = 0; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; });
  cv.addEventListener('pointermove', e => { if (!dragging) return; yaw += (e.clientX - px) * 0.012; px = e.clientX; });
  const up = () => { dragging = false; cv.style.cursor = 'grab'; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); dist = Math.max(1.4, Math.min(5.2, dist * (e.deltaY > 0 ? 1.08 : 0.92))); }, { passive: false });
  cv.title = 'Drag to turn, scroll to zoom';
  return true;
}

async function load(look: any) {
  const [id, g, outfit, ht] = avatarOf(look), body = rbBody(id, outfit || null), key = id + '/' + body + '/' + ht;
  if (key === cur) return; cur = key;
  const [p, pack] = await Promise.all([makePerson(BASE, id, body, { shadow: false }), clipPack(BASE, g)]);
  if (cur !== key) return;
  holder.clear(); p.o.scale.setScalar(ht); holder.add(p.o);
  mo = new Motion(p.o, pack, ht, 0.3); mo.variants = true;
}

function frame(ts: number) {
  if (!R || !host || !host.isConnected || host.offsetParent === null) { raf = 0; return; }
  const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016; last = ts;
  if (!dragging) yaw += spin * dt;
  holder.rotation.y = yaw;
  const h = 0.88 + (4.3 - dist) * 0.25; // zoomed in looks at the face
  cam.position.set(0, h + 0.15, dist); cam.lookAt(0, h, 0);
  if (mo) mo.update(dt, 0, 0);
  R.render(scene, cam);
  raf = requestAnimationFrame(frame);
}

/** Show the look in 3D on this canvas. Returns false if 3D is not available here (use the 2D portrait instead). */
export function show3dLook(cv: HTMLCanvasElement, look: any): boolean {
  if (!cv || !init(cv)) return false;
  load(look).catch(e => { console.warn('3D preview failed', e); failed = true; cur = ''; });
  if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
  return !failed;
}
export const look3dFailed = () => failed;
