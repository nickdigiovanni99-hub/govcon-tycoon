// Scanned surface materials for the 3D city: CC0 colour, normal and roughness maps from Poly Haven, packed by
// art/pbr.py into assets/pbr. A material keeps its drawn canvas texture until the scans arrive, so nothing is
// ever black or missing; if a file fails to load the canvas simply stays.
import * as THREE from 'three';

const DIR = 'assets/pbr/';
const loader = new THREE.TextureLoader(), cache = new Map<string, Promise<THREE.Texture>>();

/** One texture from assets/pbr, repeating. Colour maps are sRGB; normal and roughness maps are data. */
export function pbrTexture(file: string, srgb = false): Promise<THREE.Texture> {
  let p = cache.get(file);
  if (!p) {
    p = loader.loadAsync(DIR + file + '.webp').then(t => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t;
    });
    cache.set(file, p);
  }
  return p;
}
const tiled = (t: THREE.Texture, metres: number) => { const k = t.clone(); k.repeat.set(1 / metres, 1 / metres); k.needsUpdate = true; return k; };

/** Swap a drawn material for a scan whose tile covers `metres` (the geometry's UVs are in metres). */
export async function applyScan(m: THREE.MeshStandardMaterial, name: string, metres: number, bump = 1) {
  try {
    const [c, n, r] = await Promise.all([pbrTexture(name + '_c', true), pbrTexture(name + '_n'), pbrTexture(name + '_r')]);
    m.map = tiled(c, metres); m.normalMap = tiled(n, metres); m.roughnessMap = tiled(r, metres);
    m.normalScale.set(bump, bump); m.roughness = 1; m.needsUpdate = true;
  } catch (e) { console.warn('surface scan missing', name, e); }
}
