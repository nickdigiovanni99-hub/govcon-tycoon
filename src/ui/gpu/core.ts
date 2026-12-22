// The WebGPU side of the 3D views. The game's materials stay ordinary three.js materials; each module that used to
// patch GLSL (onBeforeCompile) also registers a TSL "stage" here. When the new renderer runs, CityMaterial builds the
// shader from three's standard material plus those stages, in the same places the GLSL patches hook in:
//   local   before instancing (fauna rig)          placed  after instancing        world  after `placed` (wind)
//   map     replaces the base colour texture       color   after the vertex colour (discard, tints)
//   rough   after the roughness texture            emis    after the emissive term
//   late    before lighting (snow, wet, floods)    normal  the view-space normal
//   out     the lit colour (puddles, leaf glow)
// GPU.on is fixed when the page loads: every material is made for one renderer or the other, never both.
import * as THREE from 'three';
import { MeshStandardNodeMaterial, NodeMaterial } from 'three/webgpu';
import * as TSL from 'three/tsl';

/** TSL without the types: the node graph is dynamic and its typings fight every line. */
export const T = TSL as any;
const { uniform, uniformArray, float, vec3, diffuseColor, positionWorld, normalWorldGeometry, materialReference, vertexColor, positionLocal, positionPrevious } = T;

function pref(): string {
  try { const q = new URLSearchParams(location.search).get('gpu'); return q ?? localStorage.getItem('govcon-gpu') ?? ''; } catch { return ''; }
}
/** '1' = new renderer (WebGPU, or WebGL 2 where there is none), 'gl' = new renderer held to WebGL 2, '0' = the old renderer. */
const P = pref();
export const GPU = { on: P === '1' || P === 'gl', forceWebGL: P === 'gl' };

/** What the player picked in the menu (GPU.on also depends on whether the device started). */
export const gpuChosen = () => P === '1' || P === 'gl';
export function chooseGPU(on: boolean) { try { localStorage.setItem('govcon-gpu', on ? '1' : '0'); } catch { /* private mode */ } }

// ---------- uniforms shared with the GLSL side ----------
const uCache = new WeakMap<object, any>();
/** A node that follows a `{ value }` uniform object (number, vector, colour or an array of vectors). */
export function u(ref: { value: any }): any {
  let n = uCache.get(ref); if (n) return n;
  const v = ref.value;
  if (Array.isArray(v)) n = uniformArray(v, v[0].isVector4 ? 'vec4' : 'vec3');
  else n = uniform(v).setGroup(T.renderGroup).onRenderUpdate(() => ref.value);
  uCache.set(ref, n); return n;
}

// ---------- stages ----------
export interface Ctx {
  m: THREE.MeshStandardMaterial;
  /** world position and the un-flipped geometry normal in world space */
  wp: any; nW: any;
  col: any; rough: any; metal: any; emis: any; out: any; n: any;
  /** emissive colour x intensity, before any emissive texture */
  glow: any;
  vcol: any; sh: Record<string, any>;
}
type Hook = (c: Ctx) => void;
export interface Stage {
  key: string; local?: () => void; placed?: () => void; world?: () => void; map?: (c: Ctx) => any; mr?: (c: Ctx) => { rough: any; metal: any };
  color?: Hook; rough?: Hook; emis?: Hook; late?: Hook; normal?: Hook; out?: Hook;
  /** the stage applies the emissive texture itself */ ownGlow?: boolean;
  /** shade both sides with the vertex normal (leaf cards) */ oneSided?: boolean;
}
/** Add a stage to a material (in GLSL patch order). */
export function stage(m: THREE.Material, s: Stage) {
  const ud = m.userData as any, list: Stage[] = ud.stages ||= [];
  list.push(s); m.customProgramCacheKey = () => 'city:' + list.map(k => k.key).join('|'); m.needsUpdate = true;
}

/** Instances of this material travel (wheels, birds), so the temporal pass follows each one from frame to frame. */
export function moves(m: THREE.Material) { stage(m, { key: 'moves' }); }

export class CityMaterial extends MeshStandardNodeMaterial {
  static get type() { return 'CityMaterial'; }
  ctx!: Ctx;
  get stages(): Stage[] { return (this.userData as any).stages || []; }
  run(k: 'color' | 'rough' | 'emis' | 'late' | 'normal' | 'out') { for (const s of this.stages) s[k]?.(this.ctx); }
  setupPosition(b: any) {
    const motion = b.needsPreviousData(), st = this.stages, bends = st.some(s => s.local || s.placed || s.world);
    // last frame's position for the temporal pass. Props are packed again as the camera moves, so an instance slot can hold a
    // different tree each frame: instances count as standing still unless their material is marked with moves()
    const still = b.object.isInstancedMesh && !st.some(s => s.key === 'moves');
    const bend = (f: () => void) => { if (!motion || still || !bends) { f(); return; } const at = positionLocal.toVar(); f(); positionPrevious.addAssign(positionLocal.sub(at)); };
    bend(() => { for (const s of st) s.local?.(); });
    const p = super.setupPosition(b);
    bend(() => { for (const s of st) s.placed?.(); for (const s of st) s.world?.(); });
    if (motion && still) positionPrevious.assign(positionLocal);
    return p;
  }
  setupDiffuseColor(b: any) {
    if (!this.stages.length) return super.setupDiffuseColor(b);
    const hasV = this.vertexColors && b.geometry.hasAttribute('color'), inst = b.object.instanceColor;
    let vcol = hasV ? vertexColor().rgb : vec3(1); if (inst) vcol = vcol.mul(T.instanceColor ?? vec3(1));
    const c = this.ctx = { m: this as any, wp: positionWorld, nW: normalWorldGeometry, col: diffuseColor, vcol, sh: {} } as Ctx;
    for (const s of this.stages) if (s.map) this.colorNode = s.map(c);
    super.setupDiffuseColor(b);
    this.run('color');
  }
  setupVariants(...a: any[]) {
    if (this.stages.length) {
      const c = this.ctx, mr = this.stages.find(s => s.mr)?.mr!(c);
      c.rough = float(mr ? mr.rough : T.materialRoughness).toVar(); c.metal = float(mr ? mr.metal : T.materialMetalness).toVar();
      this.run('rough');
      c.glow = materialReference('emissive', 'color').mul(materialReference('emissiveIntensity', 'float'));
      c.emis = vec3(this.stages.some(s => s.ownGlow) || !this.emissiveMap ? c.glow : T.materialEmissive).toVar();
      this.run('emis'); this.run('late');
      this.roughnessNode = c.rough; this.metalnessNode = c.metal; this.emissiveNode = c.emis;
    }
    (super.setupVariants as any)(...a);
  }
  setupNormal(b?: any): any {
    if (!this.stages.length) return (super.setupNormal as any)(b);
    const base = this.stages.some(s => s.oneSided) ? T.normalViewGeometry : (super.setupNormal as any)(b);
    if (!this.stages.some(s => s.normal)) return base;
    this.ctx.n = vec3(base); this.run('normal'); return this.ctx.n; // an expression, not a variable: it is built inside the normal sub-graph
  }
  setupLighting(b: any) {
    const o = (super.setupLighting as any)(b); if (!this.stages.some(s => s.out)) return o;
    this.ctx.out = vec3(o).toVar(); this.run('out'); return this.ctx.out;
  }
}

/**
 * A ShaderMaterial's stand-in: `build` gives the clip-space vertex position and the fragment colour as nodes. The
 * returned material keeps the `uniforms` object, so the code that drives it does not care which renderer is running.
 */
export function shaderNode(sm: THREE.ShaderMaterial, build: (U: Record<string, any>) => { vertex?: any; position?: any; color: any }): THREE.ShaderMaterial {
  const m = new NodeMaterial() as any, U: Record<string, any> = {};
  for (const k in sm.uniforms) { const v = sm.uniforms[k].value; if (v && v.isTexture) U[k] = v; else U[k] = u(sm.uniforms[k]); }
  for (const k of ['side', 'transparent', 'depthWrite', 'depthTest', 'blending', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits'] as const) m[k] = sm[k];
  const r = build(U); if (r.vertex) m.vertexNode = r.vertex; if (r.position) m.positionNode = r.position;
  m.colorNode = r.color; if (sm.transparent) m.mrtNode = T.mrt({ velocity: T.vec4(0), normal: T.vec4(0) }); // see-through effects leave the motion and shape of what is behind them
  m.fog = false; m.lights = false; m.uniforms = sm.uniforms; m.name = sm.name; sm.dispose();
  return m;
}
