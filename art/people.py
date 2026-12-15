# Renders the game's people as layered, recolourable sprite sheets.
# Per body type: one sheet per outfit (body + outfit + shoes) and one per hairstyle (hair only,
# with the body as a holdout so hair hidden behind the head is cut away).
# Sheet = 16 frames (se: idle, walk x6, sit; ne: same) of FW x FH, plus a portrait at the right.
# Channels: R = shade, G = part id * 20, B = 0, A = alpha. The game tints each part.
import bpy, sys, os, math, json, time, itertools
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import humans, mhlib
import numpy as np
from PIL import Image

OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else '/tmp/people'
ONLY = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
FAST = '--fast' in sys.argv
IDDIR = sys.argv[sys.argv.index('--ids') + 1] if '--ids' in sys.argv else '/tmp/mhid'
os.makedirs(OUT, exist_ok=True); TMP = '/tmp/people_tmp'; os.makedirs(TMP, exist_ok=True)

FW, FH, PPM, ANCHOR = 176, 344, 144, 304
PW, PH, PPPM, PANCHOR = 300, 600, 300, 572
HEAD = 1.3
def _shape(k, stomach=0.0, butt=0.0):
    """k > 0 adds fat (torso, hips, limbs, neck, face); k < 0 slims the frame."""
    d = 'incr' if k > 0 else 'decr'; a = abs(k); e = {}
    for t in ('torso/torso-scale-horiz', 'torso/torso-scale-depth', 'hip/hip-scale-horiz', 'hip/hip-scale-depth', 'neck/neck-scale-horiz', 'neck/neck-scale-depth'): e[f'{t}-{d}'] = a
    for side in ('l', 'r'):
        for limb in ('upperarm', 'lowerarm', 'upperleg', 'lowerleg'): e[f'armslegs/{side}-{limb}-fat-{d}'] = a
    e[f'head/head-fat-{d}'] = a * 0.8
    if stomach: e['stomach/stomach-pregnant-incr'] = stomach
    if butt: e['buttocks/buttocks-volume-incr'] = butt
    return e
BODIES = {
    'm_slim':  dict(gender=1, weight=0.0, extra=_shape(-0.35)), 'm_avg': dict(gender=1, weight=0.5, extra=_shape(0.08)),
    'm_heavy': dict(gender=1, weight=1.0, extra=_shape(0.55, 0.5)),
    'm_large': dict(gender=1, weight=1.0, extra=_shape(1.0, 1.0, 0.4)),
    'f_slim':  dict(gender=0, weight=0.0, extra=_shape(-0.35)), 'f_avg': dict(gender=0, weight=0.5, extra=_shape(0.08)),
    'f_heavy': dict(gender=0, weight=1.0, extra=_shape(0.55, 0.35, 0.4)),
    'f_large': dict(gender=0, weight=1.0, extra=_shape(1.0, 0.9, 0.7)),
}
OUTFITS = {  # id: (label, shoes)
    'male_elegantsuit01': ('Classic suit', 'shoes03'), 'toigo_male_double-breasted_suit': ('Double-breasted suit', 'shoes04'),
    'toigo_suit_with_jacket_and_bowtie': ('Bow tie suit', 'shoes03'), 'toigo_suit_with_dinner_jacket': ('Dinner jacket', 'shoes03'),
    'toigo_female_suit': ('Skirt suit', 'shoes04'), 'toigo_female_double-breasted_suit': ('Pantsuit', 'shoes04'),
    'female_elegantsuit01': ('Blouse and slacks', 'shoes04'), 'male_casualsuit03': ('Button-down and chinos', 'shoes02'),
    'male_casualsuit05': ('Sweater and jeans', 'shoes02'), 'male_casualsuit06': ('Polo and jeans', 'shoes01'),
    'male_casualsuit01': ('Henley and jeans', 'shoes05'), 'male_casualsuit02': ('Tee and jeans', 'shoes06'),
    'male_casualsuit04': ('Tank and jeans', 'shoes06'), 'female_casualsuit01': ('Casual top and jeans', 'shoes06'),
    'female_casualsuit02': ('Cardigan and jeans', 'shoes02'), 'female_sportsuit01': ('Gym wear', 'shoes06'),
    'toigo_halter_dress_midi': ('Halter dress', 'shoes04'), 'toigo_dress_with_tiered_skirt': ('Tiered dress', 'shoes04'),
    'toigo_cut_out_dress': ('Cocktail dress', 'shoes04'), 'male_worksuit01': ('Work overalls', 'shoes05'),
}
HAIRS = ['short01', 'short02', 'short03', 'short04', 'afro01', 'bob01', 'bob02', 'long01', 'ponytail01', 'braid01',
         'rehmanpolanski_hair_bun_brown', 'toigo_blunt_bob_with_bangs', 'toigo_curled_under_bob', 'culturalibre_hair_01',
         'culturalibre_hair_02', 'elvs_reverse_french_braid_bun']
IDS = {'skin': 1, 'brow': 2, 'eye': 3, 'shoe': 8, 'hair': 9}  # outfit regions are 5, 6, 7
FRAMES = [('idle', 0)] + [('walk', i / 6) for i in range(6)] + [('sit', 0)]
DIRS = [('se', math.radians(90)), ('ne', math.radians(180))]
OUTFIT_META = json.load(open(os.path.join(IDDIR, 'outfits.json')))

# ---------- materials ----------
def srgb_to_lin_v(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def tex_node(nt, path, closest=False, data=False):
    n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(path, check_existing=True)
    if data: n.image.colorspace_settings.name = 'Non-Color'
    if closest: n.interpolation = 'Closest'
    return n
def shade_mat(name, tex=None, alpha_tex=None, gray=True, base=0.8, rough=0.6):
    m = bpy.data.materials.new('s_' + name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough
    if tex:
        t = tex_node(nt, tex)
        if gray:
            bw = nt.nodes.new('ShaderNodeRGBToBW'); nt.links.new(t.outputs['Color'], bw.inputs[0])
            mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 1.15
            nt.links.new(bw.outputs[0], mul.inputs[0]); nt.links.new(mul.outputs[0], b.inputs['Base Color'])
        else: nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = (base, base, base, 1)
    if alpha_tex:
        a = tex_node(nt, alpha_tex); gt = nt.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = 0.45
        nt.links.new(a.outputs['Alpha'], gt.inputs[0]); nt.links.new(gt.outputs[0], b.inputs['Alpha'])
    return m
def id_mat(name, idv=None, idtex=None, alpha_tex=None):
    m = bpy.data.materials.new('i_' + name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = 1
    if idtex:
        t = tex_node(nt, idtex, closest=True, data=True)
        # texture stores region index 0..2 as 0..2/255; map to ids 5..7 with a stepped ramp
        sep = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(t.outputs['Color'], sep.inputs[0])
        ramp = nt.nodes.new('ShaderNodeValToRGB'); cr = ramp.color_ramp; cr.interpolation = 'CONSTANT'
        cr.elements[0].position = 0.0; cr.elements[0].color = (0, srgb_to_lin_v(100 / 255), 0, 1)
        cr.elements[1].position = 0.5 / 255; cr.elements[1].color = (0, srgb_to_lin_v(120 / 255), 0, 1)
        e = cr.elements.new(1.5 / 255); e.color = (0, srgb_to_lin_v(140 / 255), 0, 1)
        nt.links.new(sep.outputs['Red'], ramp.inputs[0]); nt.links.new(ramp.outputs['Color'], em.inputs['Color'])
    else: em.inputs['Color'].default_value = (0, srgb_to_lin_v(idv * 20 / 255), 0, 1)
    sh = em.outputs[0]
    if alpha_tex:
        a = tex_node(nt, alpha_tex); gt = nt.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = 0.45
        nt.links.new(a.outputs['Alpha'], gt.inputs[0])
        tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mix = nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(gt.outputs[0], mix.inputs[0]); nt.links.new(tr.outputs[0], mix.inputs[1]); nt.links.new(em.outputs[0], mix.inputs[2]); sh = mix.outputs[0]
    nt.links.new(sh, out.inputs['Surface'])
    return m
T = lambda f: os.path.join(mhlib.ROOT, 'textures', f)
def mats_for(kind, id):
    if kind == 'body': return shade_mat('skin', base=0.82, rough=0.5), id_mat('skin', IDS['skin'])
    if kind == 'eyebrows':
        c = mhlib.cat('eyebrows', id)['material']; return shade_mat('brow', alpha_tex=T(c['diffuse']), base=0.8), id_mat('brow', IDS['brow'], alpha_tex=T(c['diffuse']))
    if kind == 'eyeMesh': return shade_mat('eye', base=0.8, rough=0.2), id_mat('eye', IDS['eye'])
    if kind == 'shoes':
        c = mhlib.cat('shoes', id)['material']; return shade_mat('shoe_' + id, T(c['diffuse'])), id_mat('shoe', IDS['shoe'])
    if kind == 'outfits':
        c = mhlib.cat('outfits', id)['material']; dye = T(c.get('dye') or c['diffuse'])
        alpha = T(c['diffuse']) if c.get('alpha') == 'mask' else None
        return shade_mat('o_' + id, dye, alpha_tex=alpha), id_mat('o_' + id, idtex=os.path.join(IDDIR, id + '.png'), alpha_tex=alpha)
    if kind == 'hair':
        c = mhlib.cat('hair', id)['material']; dye = T(c.get('dye') or c['diffuse'])
        return shade_mat('h_' + id, dye, alpha_tex=T(c['diffuse'])), id_mat('h_' + id, IDS['hair'], alpha_tex=T(c['diffuse']))

# ---------- scene ----------
def setup(sc):
    sun(sc, energy=3.0, az=-120, el=50)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.42, 0.44, 0.47, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
    cam = iso_camera(sc, (0, 0, 0), FW, FH, PPM)
    sc.render.use_persistent_data = True
    return cam
def set_cam(sc, cam, w, h, ppm, anchor, elev=None):
    from mathutils import Vector
    import common
    e = common.ELEV if elev is None else elev
    d = Vector((math.cos(e) * math.cos(common.AZ), math.cos(e) * math.sin(common.AZ), math.sin(e)))
    cam.location = d * 60; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.render.resolution_x = w; sc.render.resolution_y = h
    cam.data.ortho_scale = max(w, h) / ppm; cam.data.shift_x = 0; cam.data.shift_y = (anchor - h / 2) / max(w, h)
def set_mode(sc, objs, mode):
    for ob in objs: ob.data.materials[0] = ob['m_' + mode]
    if mode == 'shade':
        sc.cycles.samples = 8 if FAST else 16; sc.cycles.use_denoising = True; sc.render.filter_size = 1.5
        sc.view_settings.view_transform = 'AgX'
        try: sc.view_settings.look = 'AgX - Base Contrast'
        except Exception: pass
    else:
        sc.cycles.samples = 1; sc.cycles.use_denoising = False; sc.render.filter_size = 0.01
        sc.view_settings.view_transform = 'Standard'
        try: sc.view_settings.look = 'None'
        except Exception: pass
def shot(sc, path):
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
    return np.asarray(Image.open(path).convert('RGBA'))
def pack(shade, ids):
    out = np.zeros_like(shade)
    out[..., 0] = shade[..., :3].mean(-1).astype(np.uint8)
    out[..., 1] = (np.rint(ids[..., 1] / 20) * 20).astype(np.uint8)
    out[..., 3] = shade[..., 3]
    out[out[..., 3] < 8] = 0
    return out

def render_body(bid):
    t0 = time.time()
    sc = reset(); cam = setup(sc)
    P = dict(age=0.5, muscle=0.5, proportions=0.5, height=0.5, **BODIES[bid])
    # one rig; a body copy per outfit (each outfit hides different skin), every outfit and hair
    r = humans.build(P, None, None, None, head_scale=HEAD, name='base')
    rig = r['rig']; bodyobjs = {}
    base_body = r['parts']['body']
    common = [r['parts']['eyebrows'], r['parts']['eyeMesh']]
    def mats(ob, kind, id):
        s, i = mats_for(kind, id); ob.data.materials.append(s); ob['m_shade'] = s; ob['m_id'] = i
    mats(base_body, 'body', None); mats(common[0], 'eyebrows', 'eyebrow001'); mats(common[1], 'eyeMesh', 'eyes')
    outfit_objs = {}
    for oid, (label, shoes) in OUTFITS.items():
        if ONLY and any(x in OUTFITS for x in ONLY) and oid not in ONLY: continue
        q = humans.build(P, oid, shoes, None, head_scale=HEAD, name='o_' + oid)
        # move this outfit's meshes onto the shared rig
        objs = []
        for k, ob in q['parts'].items():
            if k in ('eyebrows', 'eyeMesh'): bpy.data.objects.remove(ob); continue
            ob.parent = rig; ob.modifiers['rig'].object = rig
            mats(ob, 'body' if k == 'body' else k, None if k == 'body' else ob['proxy'][1]); objs.append(ob)
        bpy.data.objects.remove(q['rig'])
        outfit_objs[oid] = objs
    hair_objs = {}
    for hid in HAIRS:
        if ONLY and any(x in HAIRS for x in ONLY) and hid not in ONLY: continue
        P_, c = humans.proxy('hair', hid)
        pv = humans.to_bl(P_.fit(r['v']))
        ob = humans.make_mesh('hair_' + hid, pv, P_.faces, P_.uvs, P_.faceuv)
        ob['proxy'] = ('hair', hid)
        # weights: copy from the base rig's body by refs
        B = humans.base(); names = [b['name'] for b in B.bones]
        groups = {}
        for vi, (refs, ws) in enumerate(zip(P_.refs.tolist(), P_.w.tolist())):
            acc = {}
            for rr, w in zip(refs, ws):
                s, e = B.wOff[rr], B.wOff[rr + 1]
                for bi, bw in zip(B.wBone[s:e].tolist(), B.wVal[s:e].tolist()): acc[bi] = acc.get(bi, 0) + w * bw
            for bi, w in acc.items():
                if w < 1e-3: continue
                g = groups.get(bi) or ob.vertex_groups.new(name=names[bi]); groups[bi] = g; g.add([vi], w, 'REPLACE')
        ob.modifiers.new('rig', 'ARMATURE').object = rig; ob.parent = rig
        ob.location.z = base_body.location.z
        mats(ob, 'hair', hid); hair_objs[hid] = ob
    base_body.hide_render = True
    allobjs = [base_body] + common + [o for v in outfit_objs.values() for o in v] + list(hair_objs.values())
    print(bid, 'built', round(time.time() - t0, 1), 's', flush=True)
    # buffers
    sheets = {('o', k): np.zeros((PH, FW * 16 + PW, 4), np.uint8) for k in outfit_objs}
    sheets.update({('h', k): np.zeros((PH, FW * 16 + PW, 4), np.uint8) for k in hair_objs})
    def show(kind, key):
        for ob in allobjs: ob.hide_render = True; ob.is_holdout = False
        if kind == 'o':
            for ob in common + outfit_objs[key]: ob.hide_render = False
        else:
            hair_objs[key].hide_render = False
            for ob in common + outfit_objs['male_casualsuit02' if 'male_casualsuit02' in outfit_objs else next(iter(outfit_objs))]: ob.hide_render = False; ob.is_holdout = True
    views = [(d, rz, fi, kind, ph) for d, rz in DIRS for fi, (kind, ph) in enumerate(FRAMES)]
    views.append(('portrait', math.radians(70), 0, 'idle', 0))
    for vi, (d, rz, fi, kind, ph) in enumerate(views):
        rig.rotation_euler = (0, 0, rz); humans.pose(rig, kind, ph, head_scale=HEAD)
        if d == 'portrait': set_cam(sc, cam, PW, PH, PPPM, PANCHOR, elev=math.radians(9)); x0 = FW * 16; w, h = PW, PH
        else: set_cam(sc, cam, FW, FH, PPM, ANCHOR); x0 = (0 if d == 'se' else 8) * FW + fi * FW; w, h = FW, FH
        for (kind2, key), buf in sheets.items():
            show(kind2, key)
            layers = {}
            for mode in ('shade', 'id'):
                set_mode(sc, allobjs, mode); layers[mode] = shot(sc, f'{TMP}/{mode}.png')
            buf[:h, x0:x0 + w] = pack(layers['shade'], layers['id'])
        print(bid, f'view {vi + 1}/{len(views)}', round(time.time() - t0, 1), 's', flush=True)
    for (kind, key), buf in sheets.items():
        Image.fromarray(buf, 'RGBA').save(f'{OUT}/{bid}__{kind}_{key}.webp', 'WEBP', lossless=True, method=4)
    print(bid, 'done', round(time.time() - t0, 1), 's', flush=True)

for bid in BODIES:
    if ONLY and any(x in BODIES for x in ONLY) and bid not in ONLY: continue
    render_body(bid)
json.dump({'w': FW, 'h': FH, 'anchor': ANCHOR, 'ppm': PPM, 'pw': PW, 'ph': PH, 'panchor': PANCHOR, 'pppm': PPPM, 'frames': 8,
           'ids': {**IDS, 'outfit': [5, 6, 7]}, 'bodies': list(BODIES), 'hairs': HAIRS,
           'outfits': {k: {'label': v[0], 'colors': OUTFIT_META[k]['colors'], 'regions': OUTFIT_META[k]['regions']} for k, v in OUTFITS.items()}},
          open(f'{OUT}/people.json', 'w'), indent=1)
