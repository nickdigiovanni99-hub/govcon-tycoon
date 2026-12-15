# Builds the character sprite set: every outfit x hair style, two facings, idle/walk/sit frames.
# Each frame is rendered twice: once with neutral white materials (shading) and once with flat ID colors.
# pack.py later merges them into sheets the game tints at runtime with skin, hair and outfit colors.
import bpy, math, os, sys, json, itertools
sys.path.insert(0, os.path.dirname(__file__))
from common import *

OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else '/tmp/chars'
ONLY = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None
os.makedirs(OUT, exist_ok=True)

IDS = {'skin': 1, 'hair': 2, 'top': 3, 'bottom_t': 4, 'trouser': 5, 'khaki': 6, 'jeans': 7, 'shoe': 8, 'shirt': 9, 'tie': 10, 'eye': 11, 'lip': 12}
OUTFITS = ['Suit', 'Blazer', 'Polo', 'Hoodie', 'Dress']
HAIRS = ['Short', 'Buzz', 'Side part', 'Long', 'Bun', 'Curly', 'Bald']

sc = reset()
sc.cycles.max_bounces = 4
W2, H2, PPM2, ANCHOR = 160, 256, 144, 236
cam = iso_camera(sc, (0, 0, 0), W2, H2, PPM2)
cam.data.shift_y = (ANCHOR - H2 / 2) / H2
sun(sc, energy=3.0, az=-150, el=50, angle=12)
fill = sun(sc, energy=0.6, az=20, el=20, angle=30, color=(0.75, 0.82, 1.0))

shade_mats = {k: mat('w_' + k, (0.82, 0.82, 0.82), rough=0.6) for k in IDS}
shade_mats['eye'] = mat('w_eye', (0.82, 0.82, 0.82), rough=0.25)
id_mats = {k: flat('id_' + k, srgb_to_lin((v * 20 / 255,) * 3)) for k, v in IDS.items()}

parts = []   # (object, id key, tags)
def reg(ob, key, tags=('all',)):
    parts.append((ob, key, set(tags))); return ob
def empty(name, loc, parent=None):
    e = bpy.data.objects.new(name, None); link(e); e.location = loc
    if parent: e.parent = parent
    return e
def parent(ob, p):
    ob.parent = p; return ob

root = empty('root', (0, 0, 0))
body = empty('body', (0, 0, 0), root)
M = shade_mats

# ---- torso and head (shared) ----
def torso_shape(name, key, w, d, z0, z1, tags, taper=0.86, bevel=0.09):
    ob = box(name, (w, d, z1 - z0), (0, 0, z0), M[key], bevel=bevel, segs=4)
    for v in ob.data.vertices:
        t = (v.co.z) / (z1 - z0)
        s = taper + (1 - taper) * min(1, t / 0.7) if t < 0.7 else 1 - (t - 0.7) / 0.3 * 0.1
        v.co.x *= s
        if t > 0.85: v.co.y *= 0.9
    sub = ob.modifiers.new('sub', 'SUBSURF'); sub.levels = 1; sub.render_levels = 2
    return reg(parent(ob, body), key, tags)

reg(parent(cyl('neck', 0.048, 0.13, (0, 0.005, 1.40), M['skin']), body), 'skin')
head = reg(parent(ellipsoid('head', (0.098, 0.108, 0.124), (0, 0, 1.605), M['skin']), body), 'skin')
reg(parent(ellipsoid('jaw', (0.075, 0.08, 0.06), (0, -0.018, 1.535), M['skin']), body), 'skin')
reg(parent(ellipsoid('nose', (0.013, 0.02, 0.026), (0, -0.1, 1.592), M['skin']), body), 'skin')
for sx in (-1, 1):
    reg(parent(ellipsoid('ear', (0.014, 0.025, 0.032), (sx * 0.093, 0.004, 1.6), M['skin']), body), 'skin')
    reg(parent(ellipsoid('eye', (0.012, 0.008, 0.012), (sx * 0.034, -0.093, 1.617), M['eye']), body), 'eye')
    reg(parent(box('brow', (0.034, 0.012, 0.009), (sx * 0.036, -0.094, 1.643), M['hair'], bevel=0.003), body), 'hair')
reg(parent(ellipsoid('lip', (0.022, 0.01, 0.006), (0, -0.095, 1.548), M['lip']), body), 'lip')

# outfits: torso
torso_shape('suit_torso', 'top', 0.38, 0.22, 0.92, 1.46, ['Suit', 'Blazer'])
reg(parent(box('suit_hem', (0.31, 0.2, 0.12), (0, 0, 0.84), M['top'], bevel=0.05), body), 'top', ['Suit', 'Blazer'])
reg(parent(box('shirt_v', (0.08, 0.02, 0.17), (0, -0.1, 1.27), M['shirt'], bevel=0.006, rot=(0, 0, 0)), body), 'shirt', ['Suit', 'Blazer'])
reg(parent(box('collar', (0.1, 0.1, 0.035), (0, -0.035, 1.435), M['shirt'], bevel=0.015), body), 'shirt', ['Suit', 'Blazer'])
reg(parent(box('tie', (0.035, 0.012, 0.25), (0, -0.117, 1.17), M['tie'], bevel=0.005), body), 'tie', ['Suit'])
for sx in (-1, 1):
    reg(parent(box('lapel', (0.05, 0.015, 0.2), (sx * 0.06, -0.112, 1.23), M['top'], bevel=0.006, rot=(0, sx * 0.25, 0)), body), 'top', ['Suit', 'Blazer'])
torso_shape('polo_torso', 'top', 0.37, 0.21, 0.9, 1.46, ['Polo'], taper=0.9)
reg(parent(box('polo_collar', (0.15, 0.13, 0.04), (0, -0.035, 1.44), M['top'], bevel=0.015), body), 'top', ['Polo'])
torso_shape('hood_torso', 'top', 0.4, 0.24, 0.86, 1.46, ['Hoodie'], taper=0.95, bevel=0.09)
reg(parent(ellipsoid('hood', (0.13, 0.07, 0.08), (0, 0.1, 1.45), M['top']), body), 'top', ['Hoodie'])
reg(parent(box('pocket', (0.22, 0.02, 0.11), (0, -0.12, 0.95), M['top'], bevel=0.02), body), 'top', ['Hoodie'])
torso_shape('dress_torso', 'top', 0.34, 0.2, 0.92, 1.46, ['Dress'], taper=0.82)
reg(parent(cyl('skirt', 0.16, 0.47, (0, 0, 0.52), M['top'], r2=0.145), body), 'top', ['Dress'])
skirt = [p for p in parts if p[0].name.startswith('skirt')][0][0]
for v in skirt.data.vertices:
    if v.co.z < 0.2: v.co.x *= 1.4; v.co.y *= 1.3
reg(parent(ellipsoid('pelvis', (0.16, 0.105, 0.1), (0, 0, 0.93), M['bottom_t']), body), 'bottom_t', ['Suit'])
reg(parent(ellipsoid('pelvis_b', (0.16, 0.105, 0.1), (0, 0, 0.93), M['trouser']), body), 'trouser', ['Blazer'])
reg(parent(ellipsoid('pelvis_k', (0.16, 0.105, 0.1), (0, 0, 0.93), M['khaki']), body), 'khaki', ['Polo'])
reg(parent(ellipsoid('pelvis_j', (0.16, 0.105, 0.1), (0, 0, 0.93), M['jeans']), body), 'jeans', ['Hoodie'])

# ---- limbs ----
LEG_KEY = {'Suit': 'bottom_t', 'Blazer': 'trouser', 'Polo': 'khaki', 'Hoodie': 'jeans', 'Dress': 'skin'}
limbs = {}
for side, sx in (('L', -1), ('R', 1)):
    sh = empty('sh' + side, (sx * 0.175, 0, 1.35), body)
    el = empty('el' + side, (0, 0, -0.25), sh)
    hip = empty('hip' + side, (sx * 0.088, 0, 0.94), body)
    kn = empty('kn' + side, (0, 0, -0.42), hip)
    an = empty('an' + side, (0, 0, -0.41), kn)
    limbs[side] = dict(sh=sh, el=el, hip=hip, kn=kn, an=an, sx=sx)
    # arms: long sleeves, short sleeves
    reg(parent(capsule('uarm', 0.046, 0.25, M['top'], r_end=0.044), sh), 'top', ['Suit', 'Blazer', 'Hoodie'])
    reg(parent(capsule('farm', 0.046, 0.23, M['top'], r_end=0.04), el), 'top', ['Suit', 'Blazer', 'Hoodie'])
    reg(parent(capsule('cuff', 0.039, 0.02, M['shirt'], r_end=0.039), el), 'shirt', ['Suit', 'Blazer']).location = (0, 0, -0.215)
    reg(parent(capsule('sleeve', 0.048, 0.12, M['top'], r_end=0.05), sh), 'top', ['Polo', 'Dress'])
    reg(parent(capsule('uarm_s', 0.042, 0.25, M['skin'], r_end=0.04), sh), 'skin', ['Polo', 'Dress'])
    reg(parent(capsule('farm_s', 0.04, 0.23, M['skin'], r_end=0.034), el), 'skin', ['Polo', 'Dress'])
    hand = reg(parent(ellipsoid('hand', (0.028, 0.038, 0.05), (0, -0.005, -0.27), M['skin']), el), 'skin')
    # legs per outfit
    for o, key in LEG_KEY.items():
        r0 = 0.072 if o != 'Dress' else 0.058
        reg(parent(capsule('thigh', r0, 0.42, M[key], r_end=r0 * 0.82), hip), key, [o])
        reg(parent(capsule('shin', r0 * 0.8, 0.41, M[key], r_end=r0 * 0.62), kn), key, [o])
    shoe = reg(parent(box('shoe', (0.085, 0.2, 0.075), (0, -0.045, -0.06), M['shoe'], bevel=0.03), an), 'shoe')

# ---- hair ----
import bmesh
def hair_cap(name, scale, center, cut_front=1.66, cut_back=1.53, tags=()):
    ob = ellipsoid(name, (0.093 * scale[0], 0.102 * scale[1], 0.118 * scale[2]), center, M['hair'])
    bm = bmesh.new(); bm.from_mesh(ob.data)
    kill = []
    for v in bm.verts:
        wz = v.co.z + center[2]; wy = v.co.y + center[1]
        t = (wy + 0.105) / 0.21  # 0 front .. 1 back
        if wz < cut_front + (cut_back - cut_front) * max(0, min(1, t)): kill.append(v)
    bmesh.ops.delete(bm, geom=kill, context='VERTS')
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.01)
    bm.to_mesh(ob.data); bm.free(); smooth(ob)
    return reg(parent(ob, body), 'hair', tags)

hair_cap('h_short', (1.09, 1.08, 1.06), (0, 0.006, 1.618), 1.665, 1.52, ['Short'])
reg(parent(ellipsoid('h_short_top', (0.085, 0.09, 0.05), (0, -0.005, 1.7), M['hair']), body), 'hair', ['Short'])
hair_cap('h_buzz', (1.04, 1.04, 1.02), (0, 0.003, 1.607), 1.668, 1.54, ['Buzz'])
hair_cap('h_side', (1.1, 1.09, 1.07), (0, 0.006, 1.62), 1.66, 1.52, ['Side part'])
reg(parent(ellipsoid('h_side_sweep', (0.07, 0.085, 0.045), (-0.035, -0.035, 1.708), M['hair'], rot=(0, 0.35, 0)), body), 'hair', ['Side part'])
hair_cap('h_long', (1.11, 1.1, 1.07), (0, 0.008, 1.62), 1.665, 1.45, ['Long'])
reg(parent(box('h_long_back', (0.22, 0.07, 0.3), (0, 0.075, 1.3), M['hair'], bevel=0.03), body), 'hair', ['Long'])
for sx in (-1, 1):
    reg(parent(box('h_long_side', (0.035, 0.08, 0.24), (sx * 0.095, 0.01, 1.42), M['hair'], bevel=0.015), body), 'hair', ['Long'])
hair_cap('h_bun', (1.05, 1.05, 1.03), (0, 0.004, 1.61), 1.665, 1.53, ['Bun'])
reg(parent(ellipsoid('h_bun_ball', (0.055, 0.05, 0.05), (0, 0.095, 1.69), M['hair']), body), 'hair', ['Bun'])
hair_cap('h_curly', (1.12, 1.11, 1.08), (0, 0.006, 1.625), 1.66, 1.5, ['Curly'])
import random
random.seed(4)
for i in range(46):
    th = random.uniform(0, 2 * math.pi); ph = random.uniform(0.0, 1.25)
    p = Vector((math.sin(ph) * math.cos(th) * 0.105, math.sin(ph) * math.sin(th) * 0.115, math.cos(ph) * 0.125)) + Vector((0, 0.008, 1.62))
    t = (p.y + 0.105) / 0.21
    if p.z < 1.665 + (1.5 - 1.665) * max(0, min(1, t)): continue
    reg(parent(ellipsoid('curl', (0.036, 0.036, 0.034), tuple(p), M['hair']), body), 'hair', ['Curly'])

# ---- posing ----
def pose(kind, ph=0.0):
    a = 2 * math.pi * ph
    for side, L in limbs.items():
        s = 1 if side == 'L' else -1
        L['sh'].rotation_euler = (0, 0, 0); L['el'].rotation_euler = (0, 0, 0)
        L['hip'].rotation_euler = (0, 0, 0); L['kn'].rotation_euler = (0, 0, 0); L['an'].rotation_euler = (0, 0, 0)
        if kind == 'idle':
            L['sh'].rotation_euler = (math.radians(-4), L['sx'] * math.radians(-6) * -1, 0); L['el'].rotation_euler = (math.radians(-10), 0, 0)
        elif kind == 'walk':
            sw = math.sin(a + (0 if side == 'L' else math.pi))
            L['hip'].rotation_euler = (math.radians(-19) * sw, 0, 0)
            bend = max(0.0, math.sin(a + (0 if side == 'L' else math.pi) - math.pi / 2))
            L['kn'].rotation_euler = (math.radians(30) * bend, 0, 0)
            L['an'].rotation_euler = (math.radians(-10) * bend, 0, 0)
            L['sh'].rotation_euler = (math.radians(16) * sw, L['sx'] * math.radians(5), 0)
            L['el'].rotation_euler = (math.radians(-18 - 8 * max(0, -sw)), 0, 0)
        elif kind == 'sit':
            L['hip'].rotation_euler = (math.radians(-88), math.radians(-3) * L['sx'], 0)
            L['kn'].rotation_euler = (math.radians(88), 0, 0)
            L['sh'].rotation_euler = (math.radians(-38), L['sx'] * math.radians(4), 0)
            L['el'].rotation_euler = (math.radians(-55), 0, 0)
    body.location = (0, 0, 0.018 * abs(math.cos(a)) if kind == 'walk' else (-0.43 if kind == 'sit' else 0))
    body.rotation_euler = (math.radians(2) if kind == 'walk' else 0, 0, 0)

FRAMES = [('idle', 0)] + [('walk', i / 8) for i in range(8)] + [('sit', 0)]
DIRS = {'se': math.radians(90), 'ne': math.radians(180)}

def set_combo(outfit, hair):
    for ob, key, tags in parts:
        on = 'all' in tags or outfit in tags or hair in tags
        ob.hide_render = not on

def set_mode(mode):
    for ob, key, tags in parts:
        ob.data.materials[0] = (shade_mats if mode == 'shade' else id_mats)[key]
    if mode == 'shade':
        sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.render.filter_size = 1.5
        sc.view_settings.view_transform = 'AgX'
    else:
        sc.cycles.samples = 1; sc.cycles.use_denoising = False; sc.render.filter_size = 0.01
        sc.view_settings.view_transform = 'Standard'
        try: sc.view_settings.look = 'None'
        except Exception: pass

def render_set(prefix, frames, dirs, w, h, ppm, anchor):
    sc.render.resolution_x = w; sc.render.resolution_y = h
    cam.data.ortho_scale = max(w, h) / ppm
    cam.data.shift_x = 0; cam.data.shift_y = (anchor - h / 2) / max(w, h)
    for mode in ('shade', 'id'):
        set_mode(mode)
        if mode == 'shade':
            try: sc.view_settings.look = 'AgX - Base Contrast'
            except Exception: pass
        for d, rz in dirs.items():
            root.rotation_euler = (0, 0, rz)
            for fi, (kind, ph) in enumerate(frames):
                pose(kind, ph)
                sc.render.filepath = f'{prefix}_{d}_{fi:02d}_{mode}.png'
                bpy.ops.render.render(write_still=True)

combos = list(itertools.product(OUTFITS, HAIRS))
if ONLY: combos = [c for c in combos if f'{c[0]}|{c[1]}' == ONLY or c[0] == ONLY]
for outfit, hair in combos:
    set_combo(outfit, hair)
    tag = f"{outfit.lower().replace(' ', '')}_{hair.lower().replace(' ', '')}"
    render_set(f'{OUT}/{tag}', FRAMES, DIRS, W2, H2, PPM2, ANCHOR)
    # portrait: large idle three-quarter view
    render_set(f'{OUT}/{tag}_portrait', [('idle', 0)], {'se': math.radians(90 - 20)}, 300, 560, 300, 545)
    print('done', tag, flush=True)
json.dump({'ids': IDS, 'outfits': OUTFITS, 'hairs': HAIRS, 'frames': [f'{k}{i}' for i, (k, _) in enumerate(FRAMES)], 'w': W2, 'h': H2, 'anchor': ANCHOR, 'ppm': PPM2}, open(f'{OUT}/meta.json', 'w'))
