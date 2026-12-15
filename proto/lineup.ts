import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
const W = 1400, H = 700;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.setPixelRatio(1);
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(r.domElement);
const sc = new THREE.Scene(); sc.background = new THREE.Color('#dfe6ee');
const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
const sun = new THREE.DirectionalLight('#fff4e0', 2.2); sun.position.set(4, 8, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -10; sun.shadow.camera.right = 10; sun.shadow.camera.top = 6; sun.shadow.camera.bottom = -6; sc.add(sun);
sc.add(new THREE.HemisphereLight('#ffffff', '#8a8f99', 0.6));
const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ color: '#c9ccd2' })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; sc.add(ground);
const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 100); cam.position.set(0, 2.2, 9.5); cam.lookAt(0, 0.9, 0);
const L = new GLTFLoader();
const list = (window as any).MODELS as [string, number, number][]; // url, x, scale
const mixers: THREE.AnimationMixer[] = [];
const info: string[] = [];
Promise.all(list.map(([u, x, s]) => L.loadAsync(u).then(g => {
  const o = g.scene; o.position.x = x; o.scale.setScalar(s); o.rotation.y = 0.25;
  o.traverse((m: any) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  sc.add(o);
  info.push(u + ': ' + g.animations.map(a => a.name).join(','));
  const idle = g.animations.find(a => /idle/i.test(a.name)) || g.animations[0];
  if (idle) { const mx = new THREE.AnimationMixer(o); mx.clipAction(idle).play(); mx.update(0.4); mixers.push(mx); }
}).catch(e => info.push(u + ' ERR ' + e)))).then(() => { r.render(sc, cam); (window as any).DONE = info; });
