# Build-mode furniture catalog: every buyable item rendered as a cut-out sprite at each rotation,
# under the same interior light and camera scale as the scenes, so it can be placed in any room.
# Writes /tmp/catalog/catalog__<item>_<rot>.png and catalog.json (pack with art/pack.py-style atlas step).
# Run: /opt/bpyenv/bin/python art/catalog.py --out /tmp/catalog [--fast] [--only id,id]
import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
import scenes as SC
from scenes import prop_builder, box, cyl, ellipsoid, mat, WOOD, OAK, WHITE, BLACK, STEEL, DARKSTEEL, FABRIC, SCREEN, LEAF, LEAF2, glass, desk, office_chair, side_chair, sofa, R
import random
import catmats
from catmats import wood as _wood, fabric as _fabric
# richer materials for the classic pieces too: real wood grain and woven upholstery
SC.WOOD = WOOD = lambda: _wood('#9a6b43', 0.45)
SC.OAK = OAK = lambda: _wood('#c79b6b', 0.45)
SC.FABRIC = FABRIC = lambda c: _fabric(c)
import catmore

# ---------- new furniture ----------
@prop_builder
def coffee_maker():
    return [box('cmc', (0.9, 0.55, 0.9), (0, 0, 0), mat('cmcab', '#3d4a57', 0.5), 0.02), box('cmt', (0.94, 0.58, 0.04), (0, 0, 0.9), mat('cmtop', '#d9cbb3', 0.35), 0.008),
            box('cme', (0.34, 0.32, 0.38), (-0.18, 0.05, 0.94), STEEL(), 0.03), box('cmg', (0.26, 0.02, 0.08), (-0.18, -0.12, 1.08), BLACK(), 0.008),
            cyl('cmgrinder', 0.07, 0.3, (0.2, 0.08, 0.94), BLACK()), cyl('cmcup', 0.04, 0.09, (0.25, -0.12, 0.94), WHITE()), cyl('cmcup2', 0.04, 0.09, (0.36, -0.1, 0.94), mat('mug', '#c9a23a', 0.3))]
@prop_builder
def tv_console(w=1.8):
    return [box('tvc', (w, 0.42, 0.5), (0, 0, 0), WOOD(), 0.02), box('tvs', (w * 0.82, 0.06, 0.78), (0, 0.06, 0.62), BLACK(), 0.012),
            box('tvscr', (w * 0.78, 0.01, 0.72), (0, 0.028, 0.65), SCREEN(), 0.004), box('tvneck', (0.2, 0.12, 0.12), (0, 0.06, 0.5), BLACK(), 0.01),
            box('sbar', (0.8, 0.12, 0.08), (0, -0.1, 0.5), BLACK(), 0.02)]
@prop_builder
def armchair(color='#8a6a4f'):
    f = FABRIC(color)
    return [box('acb', (0.85, 0.85, 0.42), (0, 0, 0.06), f, 0.06), box('acbk', (0.85, 0.2, 0.5), (0, 0.32, 0.42), f, 0.08),
            box('aca1', (0.16, 0.85, 0.3), (-0.34, 0, 0.42), f, 0.07), box('aca2', (0.16, 0.85, 0.3), (0.34, 0, 0.42), f, 0.07),
            box('accu', (0.52, 0.6, 0.13), (0, -0.06, 0.46), f, 0.06)] + [cyl('acf', 0.025, 0.06, (sx * 0.34, sy * 0.34, 0), BLACK(), verts=8) for sx in (-1, 1) for sy in (-1, 1)]
@prop_builder
def floor_lamp():
    return [cyl('flb', 0.16, 0.03, (0, 0, 0), BLACK()), cyl('flp', 0.018, 1.5, (0, 0, 0.03), DARKSTEEL()),
            cyl('fls', 0.22, 0.3, (0, 0, 1.45), mat('lampshade', '#efe6d2', 0.8, emit=('#ffd9a0', 1.5)), r2=0.16)]
@prop_builder
def dining_table():
    o = [box('dt', (1.6, 0.9, 0.05), (0, 0, 0.74), OAK(), 0.02)] + [box('dtl', (0.06, 0.06, 0.74), (sx * 0.72, sy * 0.38, 0), WOOD(), 0.01) for sx in (-1, 1) for sy in (-1, 1)]
    for sx in (-0.4, 0.4):
        for sy, rz in ((-0.7, 0), (0.7, 180)):
            ch = side_chair('#6b4a32'); o.append(SC.group(ch, sx, sy, rz))
    o.append(cyl('vase', 0.07, 0.22, (0, 0, 0.79), mat('vase', '#2f4a6b', 0.3)))
    return o
@prop_builder
def gaming_desk():
    o = desk(1.6, 0.75, monitors=2, color='#1c1f24', legs=BLACK)
    o.append(box('rgb', (1.6, 0.01, 0.02), (0, -0.375, 0.7), mat('rgb', '#7a3cff', 0.3, emit=('#9a5cff', 3.0)), 0.003))
    o.append(box('pc', (0.22, 0.45, 0.48), (0.62, 0.1, 0), mat('pcc', '#16181c', 0.3), 0.02))
    o.append(box('pcg', (0.005, 0.38, 0.4), (0.505, 0.1, 0.04), mat('pcglow', '#3cc8ff', 0.2, emit=('#3cc8ff', 2.0)), 0.002))
    return o
@prop_builder
def arcade():
    c = mat('arc', '#7a2230', 0.4)
    return [box('ab', (0.7, 0.75, 1.75), (0, 0, 0), c, 0.02), box('ascr', (0.56, 0.02, 0.45), (0, -0.37, 1.15), SCREEN(), 0.005, rot=(R(-10), 0, 0)),
            box('apanel', (0.66, 0.3, 0.05), (0, -0.48, 0.92), BLACK(), 0.01, rot=(R(15), 0, 0)), box('amarq', (0.66, 0.06, 0.2), (0, -0.36, 1.55), mat('marq', '#c9a23a', 0.3, emit=('#ffcf5a', 1.5)), 0.01)]
@prop_builder
def aquarium():
    return [box('aqs', (1.2, 0.45, 0.75), (0, 0, 0), BLACK(), 0.02), box('aqt', (1.16, 0.42, 0.55), (0, 0, 0.75), mat('aqw', '#4fa3c7', 0.05, emit=('#6fc3e7', 0.7), alpha=0.6), 0.01),
            box('aql', (1.2, 0.45, 0.05), (0, 0, 1.3), BLACK(), 0.01), ellipsoid('fish', (0.06, 0.02, 0.03), (0.2, 0, 1.0), mat('fish', '#ff8a3a', 0.3)), ellipsoid('fish2', (0.05, 0.02, 0.025), (-0.25, 0, 1.1), mat('fish2', '#ffd23a', 0.3))]
@prop_builder
def rug(w=2.4, dd=1.7, color='#5f7586'):
    return [box('rug', (w, dd, 0.015), (0, 0, 0), FABRIC(color), 0.004), box('rugin', (w - 0.3, dd - 0.3, 0.004), (0, 0, 0.015), FABRIC('#e4dccb'), 0.002)]
@prop_builder
def pool_table():
    return [box('ptb', (2.3, 1.3, 0.62), (0, 0, 0.1), WOOD(), 0.04), box('ptf', (2.1, 1.1, 0.03), (0, 0, 0.72), FABRIC('#1f6b45'), 0.005),
            box('ptr', (2.34, 1.34, 0.06), (0, 0, 0.7), mat('ptrail', '#5a3a26', 0.4), 0.02)] + [box('ptl', (0.14, 0.14, 0.1), (sx * 1.0, sy * 0.5, 0), WOOD(), 0.02) for sx in (-1, 1) for sy in (-1, 1)] + \
           [ellipsoid('ball', (0.03, 0.03, 0.03), (0.1 * i - 0.2, 0.05 * (i % 2), 0.78), mat('ball' + str(i), ['#f0eee8', '#c9a23a', '#2f4a6b', '#7a2230', '#25272b'][i], 0.2)) for i in range(5)]
@prop_builder
def bar_cart():
    o = [box('bct', (0.8, 0.45, 0.03), (0, 0, 0.85), mat('gold', '#c9a23a', 0.3, 0.6), 0.01), box('bcb', (0.8, 0.45, 0.03), (0, 0, 0.35), mat('gold', '#c9a23a', 0.3, 0.6), 0.01)]
    o += [cyl('bcl', 0.012, 0.85, (sx * 0.38, sy * 0.2, 0), mat('gold', '#c9a23a', 0.3, 0.6), verts=8) for sx in (-1, 1) for sy in (-1, 1)]
    o += [cyl('bot' + str(i), 0.04, 0.28, (-0.25 + i * 0.16, 0, 0.88), mat('bot' + str(i), ['#3e6b3f', '#7a2e2e', '#c98a4a', '#2f4a6b'][i], 0.15)) for i in range(4)]
    return o
@prop_builder
def vending():
    return [box('vm', (0.9, 0.8, 1.85), (0, 0, 0), mat('vmc', '#2b4f7a', 0.35), 0.03), box('vmg', (0.6, 0.02, 1.2), (-0.1, -0.4, 0.5), mat('vmgl', '#cfe4f2', 0.05, emit=('#e8f4ff', 0.8)), 0.005),
            box('vmp', (0.14, 0.02, 0.5), (0.33, -0.4, 0.9), BLACK(), 0.005)]
@prop_builder
def phone_booth():
    f = mat('pbf', '#2f3f5c', 0.5)
    return [box('pbb', (1.0, 1.0, 0.05), (0, 0, 0), f, 0.01), box('pbr', (1.0, 1.0, 0.08), (0, 0, 2.15), f, 0.02), box('pbk', (1.0, 0.06, 2.15), (0, 0.47, 0.05), f, 0.01),
            box('pbs1', (0.06, 1.0, 2.15), (-0.47, 0, 0.05), f, 0.01), box('pbs2', (0.06, 1.0, 2.15), (0.47, 0, 0.05), f, 0.01), box('pbg', (0.9, 0.03, 2.05), (0, -0.48, 0.07), glass(), 0.004),
            box('pbd', (0.6, 0.35, 0.03), (0, 0.25, 1.0), WOOD(), 0.008), box('pbst', (0.35, 0.35, 0.5), (0, 0.05, 0.05), FABRIC('#c9a23a'), 0.04)]
@prop_builder
def ping_pong():
    return [box('ppt', (2.7, 1.5, 0.04), (0, 0, 0.74), mat('ppg', '#1f4d7a', 0.4), 0.008), box('ppn', (0.02, 1.6, 0.15), (0, 0, 0.78), mat('ppnet', '#e8e8e8', 0.8), 0.003),
            box('ppline', (2.7, 0.02, 0.005), (0, 0, 0.78), WHITE(), 0.001)] + [box('ppl', (0.06, 0.06, 0.74), (sx * 1.15, sy * 0.6, 0), DARKSTEEL(), 0.01) for sx in (-1, 1) for sy in (-1, 1)]
@prop_builder
def standing_desk():
    o = desk(1.5, 0.75, monitors=2, color='#c79b6b', legs=BLACK)
    for x in o: x.location.z += 0.35
    o += [box('sdl', (0.06, 0.06, 1.07), (sx * 0.7, 0, 0), BLACK(), 0.01) for sx in (-1, 1)]
    return o
@prop_builder
def cubicle_pod():
    # a pair of facing workstations with a shared spine: the classic cube farm
    o = SC.PROPS['workstation'](cube=True)
    g = SC.group(SC.PROPS['workstation'](cube=True), 0, 1.6, 180); o.append(g)
    return o
@prop_builder
def private_office(face=0):
    # glass office: the far walls are full height, the near walls are a low cutaway so you can see in.
    # 'face' turns the desk, not the room, so the cutaway always faces the camera.
    def wall(L, x, y, rot, h):
        return SC.group([box('gw', (L, 0.04, h), (0, 0, 0), glass(), 0.005), box('gwf', (L, 0.06, 0.06), (0, 0, h - 0.03), DARKSTEEL(), 0.005)], x, y, rot)
    o = [wall(3.0, 0, 1.5, 0, 2.5), wall(3.0, -1.5, 0, 90, 2.5), wall(3.0, 1.5, 0, 90, 0.95), wall(1.7, -0.65, -1.5, 0, 0.95)]
    inner = desk(1.6, 0.75, laptop=True, monitors=1, color='#6b4a32', legs=BLACK)
    for x in inner: x.location.y += 0.6
    inner.append(SC.group(office_chair('#2d3440'), 0, -0.1, 180))
    o.append(SC.group(inner, 0, 0, face))
    return o
@prop_builder
def lounge_set():
    o = SC.PROPS['sofa'](w=2.2, color='#3f6f6a')
    o.append(SC.group(SC.PROPS['coffee_table'](), 0, -1.0, 0))
    return o
@prop_builder
def rower():
    # a rowing machine: long rail, sliding seat, flywheel housing at the front, footplates
    o = [box('rail', (0.1, 2.0, 0.06), (0, 0.15, 0.2), DARKSTEEL(), 0.01), box('rfoot', (0.5, 0.08, 0.2), (0, 1.12, 0), BLACK(), 0.01),
         box('rleg', (0.08, 0.08, 0.2), (0, 0.9, 0), DARKSTEEL(), 0.01), box('seat', (0.3, 0.32, 0.06), (0, 0.45, 0.27), FABRIC('#26292e'), 0.02)]
    o.append(cyl('fly', 0.3, 0.16, (-0.08, -0.85, 0.36), mat('rowfly', '#2f5d8a', 0.35), rot=(0, R(90), 0)))
    o.append(box('rbase', (0.55, 0.3, 0.16), (0, -0.85, 0), BLACK(), 0.01))
    for sx in (-0.13, 0.13): o.append(box('plate', (0.12, 0.26, 0.03), (sx, -0.45, 0.28), BLACK(), 0.005, rot=(R(-50), 0, 0)))
    o.append(box('mon', (0.22, 0.04, 0.16), (0, -0.7, 0.95), SCREEN(), 0.01, rot=(R(20), 0, 0)))
    o.append(cyl('arm', 0.015, 0.45, (0, -0.72, 0.5), DARKSTEEL()))
    o.append(cyl('handle', 0.018, 0.5, (-0.25, -0.55, 0.42), BLACK(), rot=(0, R(90), 0)))
    return o
@prop_builder
def yoga_mat():
    m = mat('yogam', '#3f8f86', 0.85)
    return [box('ymat', (0.62, 1.6, 0.012), (0, 0.1, 0), m, 0.004), cyl('yroll', 0.07, 0.62, (-0.31, -0.76, 0.07), m, rot=(0, R(90), 0)),
            cyl('ybot', 0.04, 0.24, (0.18, 0.6, 0.012), mat('ybott', '#d8dde2', 0.3))]

# ---------- the catalog ----------
# id: (builder, kwargs, rotations)
FOUR = [0, 90, 180, 270]; TWO = [0, 90]; ONE = [0]
ITEMS = {
    'bed': ('bed', dict(color='#3e5f7a'), FOUR), 'nightstand': ('nightstand', {}, ONE), 'home_desk': ('desk', dict(w=1.4, dd=0.65, laptop=True), FOUR),
    'office_chair': ('office_chair', {}, FOUR), 'kitchen': ('kitchen', dict(w=2.4), FOUR), 'fridge': ('fridge', {}, FOUR),
    'sofa': ('sofa', dict(w=2.0, color='#7b6a8c'), FOUR), 'sofa_big': ('sofa', dict(w=2.6, color='#3f6f6a'), FOUR), 'coffee_table': ('coffee_table', {}, TWO),
    'bookshelf': ('bookshelf', dict(w=1.0), FOUR), 'plant': ('plant', dict(size=1.0), ONE), 'tall_plant': ('tall_plant', {}, ONE),
    'coffee_maker': ('coffee_maker', {}, FOUR), 'tv_console': ('tv_console', {}, FOUR), 'armchair': ('armchair', {}, FOUR), 'floor_lamp': ('floor_lamp', {}, ONE),
    'dining_table': ('dining_table', {}, TWO), 'gaming_desk': ('gaming_desk', {}, FOUR), 'arcade': ('arcade', {}, FOUR), 'aquarium': ('aquarium', {}, FOUR),
    'rug': ('rug', {}, TWO), 'treadmill': ('treadmill', {}, FOUR), 'bench_press': ('bench_press', {}, FOUR), 'pool_table': ('pool_table', {}, TWO), 'bar_cart': ('bar_cart', {}, TWO),
    'workstation': ('workstation', dict(cube=False), FOUR), 'cubicle': ('workstation', dict(cube=True), FOUR), 'cubicle_pod': ('cubicle_pod', {}, FOUR),
    'exec_desk': ('desk', dict(w=1.8, dd=0.8, laptop=True, color='#6b4a32', legs=BLACK), FOUR), 'standing_desk': ('standing_desk', {}, FOUR),
    'private_office': ('private_office', {}, 'face'), 'conf_table': ('conf_table', dict(w=2.6, dd=1.1), TWO), 'conf_big': ('conf_table', dict(w=4.0, dd=1.3), TWO),
    'coffee_bar': ('coffee_bar', dict(w=2.4), FOUR), 'printer': ('printer', {}, FOUR), 'whiteboard': ('whiteboard', {}, FOUR), 'reception': ('reception', dict(w=2.4), FOUR),
    'glass_wall': ('glass_wall', dict(length=2.0), TWO), 'water_cooler': ('water_cooler', {}, ONE), 'vending': ('vending', {}, FOUR), 'phone_booth': ('phone_booth', {}, FOUR),
    'ping_pong': ('ping_pong', {}, TWO), 'lounge_set': ('lounge_set', {}, FOUR),
    # home gym (treadmill and bench_press above are shared with the gym scene)
    'dumbbell_rack': ('weight_rack', dict(w=1.2), FOUR), 'rower': ('rower', {}, FOUR), 'yoga_mat': ('yoga_mat', {}, TWO),
}

from catalog_items import MORE
ITEMS.update(MORE)
_faces = lambda m: FOUR if m == 'face' else m[1]
def catalog_scene(only=None):
    ids = [k for k in ITEMS if not only or k in only]
    rots = lambda k: _faces(ITEMS[k][2]) if (ITEMS[k][2] == 'face' or isinstance(ITEMS[k][2], tuple)) else ITEMS[k][2]
    cells = [(k, r) for k in ids for r in rots(k)]
    cols = 10; sp = 7.0
    S = SC.Scene('catalog', 'Catalog', cols * sp, (len(cells) // cols + 1) * sp, 'oak', exterior=False)
    S.skip_bg = True
    for i, (k, r) in enumerate(cells):
        b, kw, mode = ITEMS[k]
        if mode == 'face' or isinstance(mode, tuple): S.prop(b, (i % cols) * sp + sp / 2, (i // cols) * sp + sp / 2, 0, f'{k}_{r}', face=r, **kw)
        else: S.prop(b, (i % cols) * sp + sp / 2, (i // cols) * sp + sp / 2, r, f'{k}_{r}', **kw)
    return S

if __name__ == '__main__':
    only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
    S = catalog_scene(only)
    import bpy
    catmats.reset_cache()
    def floor_only():
        # a neutral floor so metal and gloss reflect grey, not wood, and fit any room
        box('floor', (S.w, S.d, 0.1), (S.w / 2, S.d / 2, -0.1), SC.mat('catfloor', '#8d8b87', 0.6), 0.0)
    info = SC.build_and_render(S, floor_only)
    path = f'{SC.OUT}/catalog.json'
    meta = json.load(open(path))['items'] if os.path.exists(path) else {}
    P = info['proj']
    for p in info['props']:
        sx = P[0][0] * p['x'] + P[0][1] * p['y'] + P[0][3]; sy = P[1][0] * p['x'] + P[1][1] * p['y'] + P[1][3]
        f = p['foot']
        meta[p['id']] = dict(img=p['img'], off=[round(p['px'][0] - sx, 1), round(p['px'][1] - sy, 1)], foot=[round(f[0] - p['x'], 3), round(f[1] - p['y'], 3), round(f[2] - p['x'], 3), round(f[3] - p['y'], 3)])
    json.dump(dict(items=meta), open(path, 'w'))
    print('catalog done', len(info['props']), flush=True)
