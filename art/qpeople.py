# Renders the game's people from Quaternius' Ultimate Modular Men and Women packs (CC0,
# quaternius.com) as layered, recolourable sprite sheets in the same format as people.py:
# per body build, one sheet per outfit (face + outfit + shoes) and one per hairstyle (hair only,
# with the head and body as a holdout so hair hidden behind the head is cut away).
# Sheet = 16 frames (se: idle, walk x6, sit; ne: same) of FW x FH, plus a portrait at the right.
# Channels: R = shade, G = part id * 20, B = 0, A = alpha. The game tints each part.
# Run: /opt/bpyenv/bin/python qpeople.py --models <folder with Male/ and Female/ GLBs> --out /tmp/people4 [--only ids] [--fast]
import bpy, sys, os, math, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import common
import numpy as np
from PIL import Image
from mathutils import Vector, Quaternion

MODELS = sys.argv[sys.argv.index('--models') + 1]
OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else '/tmp/people4'
ONLY = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
FAST = '--fast' in sys.argv
os.makedirs(OUT, exist_ok=True); TMP = '/tmp/qpeople_tmp'; os.makedirs(TMP, exist_ok=True)

FW, FH, PPM, ANCHOR = 176, 344, 156, 304
PW, PH, PPPM, PANCHOR = 300, 600, 296, 572
IDS = {'skin': 1, 'brow': 2, 'eye': 3, 'shoe': 8, 'hair': 9}  # outfit regions are 5, 6, 7

# Girth multipliers on pose bones (x and z are the bone's cross-section). Scale inherits down
# the spine, so the chest undoes part of the belly.
BUILDS = {
    'slim':  dict(ab=0.86, to=1.0, ch=1.0, hip=0.88, leg=0.84, arm=0.86),
    'avg':   dict(ab=1.0, to=1.0, ch=1.0, hip=1.0, leg=1.0, arm=1.0),
    'heavy': dict(ab=1.22, to=1.06, ch=0.86, hip=1.2, leg=1.18, arm=1.08),
    'large': dict(ab=1.4, to=1.07, ch=0.8, hip=1.36, leg=1.32, arm=1.14),
}
FBUILDS = {**BUILDS, 'heavy': dict(ab=1.16, to=1.04, ch=0.9, hip=1.3, leg=1.24, arm=1.06), 'large': dict(ab=1.34, to=1.05, ch=0.84, hip=1.46, leg=1.36, arm=1.12)}
BODIES = {f'{g}_{b}': (g, (BUILDS if g == 'm' else FBUILDS)[b]) for g in 'mf' for b in ('slim', 'avg', 'heavy', 'large')}

# Base face per gender: (pack, materials that belong to the face rather than the hair)
FACE = {'m': 'Suit', 'f': 'Suit'}
FACE_MATS = {'Skin': 'skin', 'Skin_Darker': 'skin', 'Eyebrows': 'brow', 'Eye': 'eye'}
# Hairstyles: id -> (gender, pack, hair materials, label)
HAIRS = {
    'm_side':   ('m', 'Suit', ['Hair'], 'Side part'),
    'm_tousled':('m', 'Casual_Hoodie', ['Hair'], 'Tousled'),
    'm_crop':   ('m', 'Casual_2', ['Hair'], 'Short crop'),
    'm_beard':  ('m', 'Adventurer', ['Hair'], 'Hair and beard'),
    'm_surf':   ('m', 'Beach', ['Hair'], 'Surfer'),
    'm_spikes': ('m', 'Punk', ['Red', 'Red_Dark'], 'Spikes'),
    'f_bob':    ('f', 'Casual', ['Hair_Brown', 'Hair_Blond'], 'Bob'),
    'f_bangs':  ('f', 'Suit', ['Hair_Brown', 'Hair_Blond'], 'Bangs'),
    'f_updo':   ('f', 'Formal', ['Red'], 'Updo'),
    'f_pony':   ('f', 'Adventurer', ['Hair_Brown'], 'Ponytail'),
    'f_side':   ('f', 'Punk', ['Pink', 'Hair_Brown'], 'Side sweep'),
    'f_long':   ('f', 'Soldier', ['Hair_Brown'], 'Long'),
    'f_sleek':  ('f', 'SciFi', ['Hair_Black'], 'Sleek'),
}
# Outfits: id -> (gender, label, kind, [(pack, part)], {material: region 5/6/7 or 'skin'/'shoe'})
OUTFITS = {
    'm_suit':     ('m', 'Business suit', 'business', [('Suit', 'Body'), ('Suit', 'Legs'), ('Suit', 'Feet')], {'Suit': 5, 'Suit.001': 5, 'White': 6, 'Tie': 7, 'Black': 'shoe'}),
    'm_shirt':    ('m', 'Shirt and slacks', 'business', [('Casual_2', 'Body'), ('Suit', 'Legs'), ('Suit', 'Feet')], {'LightBrown': 6, 'Suit.001': 5, 'Black': 'shoe'}),
    'm_tee':      ('m', 'Tee and jeans', 'casual', [('Casual_2', 'Body'), ('Casual_2', 'Legs'), ('Casual_2', 'Feet')], {'LightBrown': 5, 'LightBlue': 6, 'Red_Dark': 'shoe', 'White': 7}),
    'm_hoodie':   ('m', 'Hoodie and jeans', 'casual', [('Casual_Hoodie', 'Body'), ('Casual_2', 'Legs'), ('Casual_Hoodie', 'Feet')], {'Purple': 5, 'LightBlue': 6, 'White': 7}),
    'm_vest':     ('m', 'Vest and jeans', 'casual', [('Punk', 'Body'), ('Casual_2', 'Legs'), ('Suit', 'Feet')], {'Black': 5, 'White': 6, 'LightBlue': 7}),
    'm_field':    ('m', 'Field jacket', 'casual', [('Adventurer', 'Body'), ('Adventurer', 'Legs'), ('Adventurer', 'Feet')], {'Green': 5, 'LightGreen': 6, 'Brown': 7, 'Brown2': 7, 'Grey': 'shoe', 'Black': 'shoe'}),
    'm_beach':    ('m', 'Tank and shorts', 'active', [('Beach', 'Body'), ('Beach', 'Legs'), ('Beach', 'Feet')], {'LightBrown': 5, 'Red_Dark': 6, 'White': 7}),
    'm_gym':      ('m', 'Hoodie and shorts', 'active', [('Casual_Hoodie', 'Body'), ('Casual_Hoodie', 'Legs'), ('Casual_Hoodie', 'Feet')], {'Purple': 5, 'LightBlue': 6, 'White': 7}),
    'm_worker':   ('m', 'Hi-vis workwear', 'casual', [('Worker', 'Body'), ('Worker', 'Legs'), ('Worker', 'Feet')], {'Worker_Vest': 5, 'Worker_Yellow': 6, 'LightBrown': 7, 'Brown': 7, 'Brown2': 7, 'Grey': 'shoe', 'Black': 'shoe'}),
    'm_overalls': ('m', 'Overalls', 'casual', [('Farmer', 'Body'), ('Farmer', 'Pants'), ('Farmer', 'Feet')], {'LightBlue': 5, 'Beige': 6, 'Brown': 7, 'Brown2': 'shoe'}),
    'f_suit':     ('f', 'Pantsuit', 'business', [('Suit', 'Body'), ('Suit', 'Legs'), ('Suit', 'Feet')], {'Black': 5, 'White': 6}),
    'f_blouse':   ('f', 'Blouse and slacks', 'business', [('Casual', 'Body'), ('Suit', 'Legs'), ('Suit', 'Feet')], {'White': 6, 'Black': 5}),
    'f_dress':    ('f', 'Sundress', 'formal', [('Formal', 'Body'), ('Formal', 'Legs'), ('Formal', 'Feet')], {'LimeGreen': 5, 'Gold': 7, 'Red': 'shoe'}),
    'f_casual':   ('f', 'Tee and pants', 'casual', [('Casual', 'Body'), ('Casual', 'Legs'), ('Casual', 'Feet')], {'White': 5, 'Orange': 6, 'Grey': 'shoe'}),
    'f_jeans':    ('f', 'Tee and jeans', 'casual', [('Casual', 'Body'), ('Suit', 'Legs'), ('Casual', 'Feet')], {'White': 5, 'Black': 6, 'Grey': 'shoe'}),
    'f_punk':     ('f', 'Crop top', 'active', [('Punk', 'Body'), ('Punk', 'Legs'), ('Punk', 'Feet')], {'Pink': 5, 'Black': 6, 'Grey': 'shoe'}),
    'f_field':    ('f', 'Field gear', 'active', [('Adventurer', 'Body'), ('Adventurer', 'Legs'), ('Adventurer', 'Feet')], {'LightGreen': 5, 'Green': 5, 'White': 6, 'Brown2': 7, 'Brown_02': 7, 'Gold': 7}),
    'f_worker':   ('f', 'Hi-vis workwear', 'casual', [('Worker', 'Body'), ('Worker', 'Legs'), ('Worker', 'Feet')], {'Worker_Vest': 5, 'Worker_Yellow': 6, 'White': 7, 'Brown_02': 7, 'Brown2': 7, 'Black': 'shoe'}),
    'f_tactical': ('f', 'Tactical', 'casual', [('Soldier', 'Body'), ('Soldier', 'Legs'), ('Soldier', 'Feet')], {'Swat': 5, 'Black': 6, 'Grey': 7}),
}
FRAMES = [('idle', 0)] + [('walk', i / 6) for i in range(6)] + [('sit', 0)]
DIRS = [('se', math.radians(90)), ('ne', math.radians(180))]
JUNK = ('Icosphere', 'Pistol', 'Sword', 'Backpack')

def srgb_to_lin_v(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def lin_to_hex(c):
    f = lambda v: max(0, min(255, round(255 * (v * 12.92 if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055))))
    return '#%02x%02x%02x' % tuple(f(v) for v in c[:3])
def shade_mat(name, base=0.8, rough=0.55):
    m = bpy.data.materials.new('s_' + name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (base, base, base, 1); b.inputs['Roughness'].default_value = rough
    return m
def id_mat(idv):
    n = f'i_{idv}'
    if n in bpy.data.materials: return bpy.data.materials[n]
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree
    for x in list(nt.nodes): nt.nodes.remove(x)
    out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (0, srgb_to_lin_v(idv * 20 / 255), 0, 1); nt.links.new(em.outputs[0], out.inputs['Surface'])
    return m
SHADE = {}
def shade_for(idv):
    if idv not in SHADE: SHADE[idv] = shade_mat(str(idv), base={3: 0.55, 2: 0.6}.get(idv, 0.8), rough={3: 0.15, 9: 0.45}.get(idv, 0.55))
    return SHADE[idv]

# ---------- loading parts ----------
CACHE = {}
def import_pack(g, pack):
    """Import a pack's GLB once; returns {part: mesh object} and its armature (kept hidden)."""
    key = (g, pack)
    if key in CACHE: return CACHE[key]
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, 'Male' if g == 'm' else 'Female', pack + '.glb'))
    new = [o for o in bpy.data.objects if o not in before]
    parts, arm = {}, None
    for o in new:
        if o.name.split('.')[0].startswith(JUNK): bpy.data.objects.remove(o); continue
        if o.type == 'ARMATURE': arm = o; continue
        if o.type == 'MESH': parts[o.name.split('.')[0].split('_')[-1]] = o
    for a in [x for x in bpy.data.actions]: a['pack'] = a.get('pack', pack)
    CACHE[key] = (parts, arm); return CACHE[key]

def split_by_materials(ob, keep, name):
    """Copy of mesh object ob with only the faces whose material name is in keep."""
    me = ob.data.copy(); new = ob.copy(); new.data = me; new.name = name
    bpy.context.scene.collection.objects.link(new)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me)
    names = [m.name.split('.')[0] if m else '' for m in me.materials]
    full = [m.name if m else '' for m in me.materials]
    kill = [f for f in bm.faces if not (names[f.material_index] in keep or full[f.material_index] in keep)]
    bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(me); bm.free()
    return new

def smooth(ob, angle=50):
    """Soften the low-poly facets (skin and cloth read better smooth at sprite size) but keep hard creases."""
    me = ob.data
    # Imported glTF meshes carry custom split normals that override smoothing; drop them first.
    if 'custom_normal' in me.attributes:
        me.attributes.remove(me.attributes['custom_normal'])
    elif getattr(me, 'has_custom_normals', False):
        with bpy.context.temp_override(object=ob, active_object=ob, selected_objects=[ob]):
            bpy.ops.mesh.customdata_custom_splitnormals_clear()
    # The packs export flat-shaded meshes with every face split apart; weld them so smoothing can work.
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    bm.to_mesh(me); bm.free()
    for pl in me.polygons: pl.use_smooth = True
    if not any(m.type == 'SUBSURF' for m in ob.modifiers):
        sub = ob.modifiers.new('soft', 'SUBSURF'); sub.levels = 1; sub.render_levels = 1
    try:
        ob.data.set_sharp_from_angle(angle=math.radians(angle))
    except Exception:
        pass

def attach(ob, rig):
    """Bind a part from another pack to this body's rig (same bone names and rest pose)."""
    smooth(ob)
    ob.parent = rig; ob.matrix_parent_inverse.identity()
    for md in ob.modifiers:
        if md.type == 'ARMATURE': md.object = rig
    ob.location = (0, 0, 0); ob.rotation_euler = (0, 0, 0)

def assign(ob, mapping, label):
    """Give each material slot a shade and id material. mapping: material base name -> id."""
    slots = []
    for i, m in enumerate(ob.data.materials):
        nm = m.name if m else ''; base = nm.split('.')[0]
        r = mapping.get(nm, mapping.get(base))
        if r is None: r = 'skin' if base.startswith('Skin') else 7
        idv = IDS[r] if isinstance(r, str) else r
        slots.append((i, idv, m))
    ob['slots'] = [s[1] for s in slots]
    return slots

def set_mode(objs, mode):
    for ob in objs:
        for i, idv in enumerate(ob['slots']):
            ob.data.materials[i] = shade_for(idv) if mode == 'shade' else id_mat(idv)
    sc = bpy.context.scene
    if mode == 'shade':
        sc.cycles.samples = 8 if FAST else 14; sc.cycles.use_denoising = True; sc.render.filter_size = 1.5
        sc.view_settings.view_transform = 'AgX'
        try: sc.view_settings.look = 'AgX - Base Contrast'
        except Exception: pass
    else:
        sc.cycles.samples = 1; sc.cycles.use_denoising = False; sc.render.filter_size = 0.01
        sc.view_settings.view_transform = 'Standard'
        try: sc.view_settings.look = 'None'
        except Exception: pass

# ---------- posing ----------
def get_action(name):
    acts = [a for a in bpy.data.actions if a.name.split('.')[0] == name]
    return acts[0] if acts else None

def apply_build(rig, b):
    pb = rig.pose.bones
    for n in ('Neck', 'UpperLeg.L', 'UpperLeg.R', 'Wrist.L', 'Wrist.R'): rig.data.bones[n].inherit_scale = 'NONE'
    pb['Abdomen'].scale = (b['ab'], 1, b['ab']); pb['Torso'].scale = (b['to'], 1, b['to']); pb['Chest'].scale = (b['ch'], 1, b['ch'])
    pb['Hips'].scale = (b['hip'], 1, b['hip'])
    for s in 'LR':
        pb['UpperLeg.' + s].scale = (b['leg'], 1, b['leg']); pb['UpperArm.' + s].scale = (b['arm'], 1, b['arm'])
        pb['Wrist.' + s].scale = (1, 1, 1)

def rot_world(rig, name, axis, ang):
    pb = rig.pose.bones[name]; bpy.context.view_layer.update()
    M = (rig.matrix_world @ pb.matrix).to_quaternion()
    q = Quaternion(Vector(axis).normalized(), ang)
    pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (M.inverted() @ q @ M) @ pb.rotation_quaternion

def pose(root, rig, kind, t, build, fwd):
    """Pose with the root turned to face -Y (so world axes match people.py's conventions), then turn back."""
    sc = bpy.context.scene
    rz = root.rotation_euler.z; root.rotation_euler.z = 0; rig.location = (0, 0, 0)
    ad = rig.animation_data
    for pb in rig.pose.bones: pb.location = (0, 0, 0); pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (1, 0, 0, 0); pb.scale = (1, 1, 1)
    if kind in ('idle', 'walk', 'sit'):
        act = get_action('Walk' if kind == 'walk' else 'Idle_Neutral')
        ad.action = act
        try: ad.action_slot = act.slots[0]
        except Exception: pass
        f0, f1 = act.frame_range
        sc.frame_set(int(round(f0 + 18)) if kind != 'walk' else int(round(f0 + (f1 - f0) * t)))
        ad.action = None   # keep the evaluated pose, edit freely
    else:
        ad.action = None
    apply_build(rig, build)
    for n in ('Root', 'Body'):
        if n in rig.pose.bones: rig.pose.bones[n].location = (0, 0, 0) if kind != 'walk' else (0, 0, rig.pose.bones[n].location.z)
    X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
    if kind == 'sit':
        bpy.context.view_layer.update()
        hip = (rig.matrix_world @ rig.pose.bones['UpperLeg.L'].head).z
        for s in 'LR':
            rot_world(rig, 'UpperLeg.' + s, X, -1.45 * fwd)
            rot_world(rig, 'LowerLeg.' + s, X, 1.45 * fwd)
            rot_world(rig, 'UpperArm.' + s, X, -0.3 * fwd)
            rot_world(rig, 'LowerArm.' + s, X, -0.8 * fwd)
        rig.location.z = 0.47 - hip
    # look up a little: the camera is high and these heads tilt down
    rot_world(rig, 'Head', X, 0.1 * fwd)
    root.rotation_euler.z = rz; bpy.context.view_layer.update()

# ---------- one body build ----------
def set_cam(sc, cam, w, h, ppm, anchor, elev=None):
    e = common.ELEV if elev is None else elev
    d = Vector((math.cos(e) * math.cos(common.AZ), math.cos(e) * math.sin(common.AZ), math.sin(e)))
    cam.location = d * 60; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.render.resolution_x = w; sc.render.resolution_y = h
    cam.data.ortho_scale = max(w, h) / ppm; cam.data.shift_x = 0; cam.data.shift_y = (anchor - h / 2) / max(w, h)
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

META = {'outfits': {}, 'hairs': {}}
def render_body(bid):
    t0 = time.time(); CACHE.clear()
    g, build = BODIES[bid]
    sc = reset()
    sun(sc, energy=3.0, az=-120, el=50)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.42, 0.44, 0.47, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
    cam = iso_camera(sc, (0, 0, 0), FW, FH, PPM)
    SHADE.clear()
    # the rig: the face pack's armature
    fparts, rig = import_pack(g, FACE[g])
    rig.animation_data_create()
    # which way does it face? the foot bone points at the toes
    fb = rig.data.bones['Foot.L']; toe = (rig.matrix_world.to_3x3() @ (fb.tail_local - fb.head_local)); toe.z = 0; toe.normalize()
    root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
    rig.parent = root; rig.matrix_parent_inverse.identity(); rig.location = (0, 0, 0)
    rig.rotation_euler.z = math.atan2(-1, 0) - math.atan2(toe.y, toe.x) + rig.rotation_euler.z
    fwd = 1
    head = fparts['Head']
    face = split_by_materials(head, list(FACE_MATS), 'face'); attach(face, rig)
    assign(face, FACE_MATS, 'face')
    allobjs = [face]
    outfit_objs = {}
    for oid, (og, label, kind, parts, mapping) in OUTFITS.items():
        if og != g: continue
        if ONLY and any(x in OUTFITS for x in ONLY) and oid not in ONLY: continue
        objs = []
        for pk, part in parts:
            pparts, _ = import_pack(g, pk)
            src = pparts[part]
            ob = src.copy(); ob.data = src.data.copy(); ob.name = f'{oid}_{part}'; sc.collection.objects.link(ob)
            attach(ob, rig); assign(ob, mapping, oid); objs.append(ob)
            for m in src.data.materials:
                if not m: continue
                r = mapping.get(m.name, mapping.get(m.name.split('.')[0]))
                if isinstance(r, int):
                    b = m.node_tree.nodes.get('Principled BSDF') if m.node_tree else None
                    if b: META['outfits'].setdefault(oid, {'g': og, 'label': label, 'kind': kind, 'colors': {}})['colors'].setdefault(str(r), lin_to_hex(b.inputs['Base Color'].default_value))
        outfit_objs[oid] = objs; allobjs += objs
    hair_objs = {}
    for hid, (hg, pk, mats, label) in HAIRS.items():
        if hg != g: continue
        if ONLY and any(x in HAIRS for x in ONLY) and hid not in ONLY: continue
        pparts, _ = import_pack(g, pk)
        hob = split_by_materials(pparts['Head'], mats, 'hair_' + hid); attach(hob, rig)
        hob['slots'] = [IDS['hair']] * len(hob.data.materials)
        hair_objs[hid] = hob; allobjs.append(hob)
        META['hairs'][hid] = {'g': hg, 'label': label}
    # hide every imported original
    for (gg, pk), (pp, a) in CACHE.items():
        for o in pp.values(): o.hide_render = True
        if a is not rig: a.hide_render = True
    print(bid, 'built', round(time.time() - t0, 1), 's', flush=True)
    sheets = {('o', k): np.zeros((PH, FW * 16 + PW, 4), np.uint8) for k in outfit_objs}
    sheets.update({('h', k): np.zeros((PH, FW * 16 + PW, 4), np.uint8) for k in hair_objs})
    holdout_outfit = next(iter(outfit_objs))
    def show(kind, key):
        for ob in allobjs: ob.hide_render = True; ob.is_holdout = False
        face.hide_render = False
        if kind == 'o':
            for ob in outfit_objs[key]: ob.hide_render = False
        else:
            face.is_holdout = True; hair_objs[key].hide_render = False
            for ob in outfit_objs[holdout_outfit]: ob.hide_render = False; ob.is_holdout = True
    views = [(d, rz, fi, kind, ph) for d, rz in DIRS for fi, (kind, ph) in enumerate(FRAMES)]
    views.append(('portrait', math.radians(70), 0, 'idle', 0))
    for vi, (d, rz, fi, kind, ph) in enumerate(views):
        root.rotation_euler = (0, 0, rz); pose(root, rig, kind, ph, build, fwd)
        if d == 'portrait': set_cam(sc, cam, PW, PH, PPPM, PANCHOR, elev=math.radians(9)); x0 = FW * 16; w_, h_ = PW, PH
        else: set_cam(sc, cam, FW, FH, PPM, ANCHOR); x0 = (0 if d == 'se' else 8) * FW + fi * FW; w_, h_ = FW, FH
        for (kind2, key), buf in sheets.items():
            show(kind2, key)
            layers = {}
            for mode in ('shade', 'id'):
                set_mode(allobjs, mode); layers[mode] = shot(sc, f'{TMP}/{mode}.png')
            buf[:h_, x0:x0 + w_] = pack(layers['shade'], layers['id'])
        print(bid, f'view {vi + 1}/{len(views)}', round(time.time() - t0, 1), 's', flush=True)
    for (kind, key), buf in sheets.items():
        Image.fromarray(buf, 'RGBA').save(f'{OUT}/{bid}__{kind}_{key}.webp', 'WEBP', lossless=True, method=4)
    print(bid, 'done', round(time.time() - t0, 1), 's', flush=True)

for bid in BODIES:
    if ONLY and any(x in BODIES for x in ONLY) and bid not in ONLY: continue
    render_body(bid)
    json.dump({'w': FW, 'h': FH, 'anchor': ANCHOR, 'ppm': PPM, 'pw': PW, 'ph': PH, 'panchor': PANCHOR, 'pppm': PPPM, 'frames': 8, 'src': 'quaternius',
               'ids': {**IDS, 'outfit': [5, 6, 7]}, 'bodies': list(BODIES), 'hairs': META['hairs'], 'outfits': META['outfits']},
              open(f'{OUT}/people.json', 'w'), indent=1)
