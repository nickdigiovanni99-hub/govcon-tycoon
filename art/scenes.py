# Builds every isometric scene in Blender: a background (floor, walls, flat decor, all shadows)
# plus one cut-out sprite per prop so the game can depth-sort props against characters.
# Writes assets/scenes/<scene>.webp, <scene>__<prop>.webp and scenes.json.
import bpy, math, os, sys, json, random
sys.path.insert(0, os.path.dirname(__file__))
from common import *
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else '/tmp/scenes'
ONLY = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
FAST = '--fast' in sys.argv
BARE = '--bare' in sys.argv  # office backgrounds with no workstations (and no workstation shadows)
EMPTY = '--empty' in sys.argv  # backgrounds with no furniture at all, for build mode
os.makedirs(OUT, exist_ok=True)
SPPM = int(sys.argv[sys.argv.index('--ppm') + 1]) if '--ppm' in sys.argv else 100  # background pixels per meter
R = math.radians

# ---------------- materials ----------------
def node_mat(name, build):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; build(nt, b); return m

def planks(name, c1, c2, w=0.18, l=1.2, rough=0.45):
    def build(nt, b):
        tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / l, 1 / w, 1)
        br = nt.nodes.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value = 1; br.inputs['Mortar Size'].default_value = 0.012; br.offset = 0.5
        br.inputs['Color1'].default_value = (*srgb_to_lin(c1), 1); br.inputs['Color2'].default_value = (*srgb_to_lin(c2), 1); br.inputs['Mortar'].default_value = (*srgb_to_lin(shade(c1, 0.55)), 1)
        br.inputs['Bias'].default_value = 0.0; br.inputs['Brick Width'].default_value = 1; br.inputs['Row Height'].default_value = 1
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 40; nz.inputs['Detail'].default_value = 4
        mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 0.15
        nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], br.inputs['Vector']); nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
        nt.links.new(br.outputs['Color'], mix.inputs[6]); nt.links.new(nz.outputs['Color'], mix.inputs[7]); nt.links.new(mix.outputs[2], b.inputs['Base Color'])
        b.inputs['Roughness'].default_value = rough
    return node_mat(name, build)

def tiles(name, c1, c2, size=0.6, mortar=0.01, rough=0.35):
    def build(nt, b):
        tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / size, 1 / size, 1)
        br = nt.nodes.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value = 1; br.offset = 0.0; br.inputs['Mortar Size'].default_value = mortar
        br.inputs['Color1'].default_value = (*srgb_to_lin(c1), 1); br.inputs['Color2'].default_value = (*srgb_to_lin(c2), 1); br.inputs['Mortar'].default_value = (*srgb_to_lin(shade(c1, 0.7)), 1)
        br.inputs['Brick Width'].default_value = 1; br.inputs['Row Height'].default_value = 1
        nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], br.inputs['Vector']); nt.links.new(br.outputs['Color'], b.inputs['Base Color'])
        b.inputs['Roughness'].default_value = rough
    return node_mat(name, build)

def noisy(name, c, amt=0.12, scale=60, rough=0.85):
    def build(nt, b):
        tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 6
        ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (*srgb_to_lin(shade(c, 1 - amt)), 1); ramp.color_ramp.elements[1].color = (*srgb_to_lin(shade(c, 1 + amt)), 1)
        nt.links.new(tc.outputs['Object'], nz.inputs['Vector']); nt.links.new(nz.outputs['Fac'], ramp.inputs[0]); nt.links.new(ramp.outputs[0], b.inputs['Base Color'])
        b.inputs['Roughness'].default_value = rough
    return node_mat(name, build)

def shade(c, k):
    if isinstance(c, str): c = hexc(c)
    return tuple(max(0, min(1, x * k)) for x in c)

GLASS = None
def glass():
    global GLASS
    if GLASS: return GLASS
    def build(nt, b):
        b.inputs['Base Color'].default_value = (*srgb_to_lin('#b9d6e6'), 1); b.inputs['Roughness'].default_value = 0.05
        b.inputs['Emission Color'].default_value = (*srgb_to_lin('#d9ecf7'), 1); b.inputs['Emission Strength'].default_value = 0.08; b.inputs['Coat Weight'].default_value = 0.5; b.inputs['Alpha'].default_value = 0.28
    GLASS = node_mat('glass', build); return GLASS

WOOD = lambda: mat('wood', '#9a6b43', 0.5)
OAK = lambda: mat('oak', '#c79b6b', 0.5)
WHITE = lambda: mat('white', '#f0eee8', 0.45)
OFFWHITE = lambda: mat('offwhite', '#e4e0d6', 0.6)
BLACK = lambda: mat('black', '#25272b', 0.4)
STEEL = lambda: mat('steel', '#a8adb3', 0.3, 0.8)
DARKSTEEL = lambda: mat('dsteel', '#4a4f55', 0.35, 0.7)
FABRIC = lambda c: mat('fab' + c, c, 0.85)
PLASTIC = lambda c: mat('pl' + c, c, 0.35)
SCREEN = lambda: mat('screen', '#1d2a3a', 0.15, emit=('#5d8fc4', 0.6))
LEAF = lambda: mat('leaf', '#4f7f4a', 0.6)
LEAF2 = lambda: mat('leaf2', '#3e6b3f', 0.6)

# ---------------- scene graph ----------------
class Scene:
    def __init__(s, sid, name, w, d, floor, wall_color='#e6e2da', wall_h=2.7, exterior=False):
        s.id, s.name, s.w, s.d, s.exterior = sid, name, w, d, exterior
        s.floor, s.wall_color, s.wall_h = floor, wall_color, wall_h
        s.props = []; s.decor = []; s.exits = []; s.spots = {}; s.windows = []; s.blocks = []
    def prop(s, kind, x, y, rot=0, pid=None, solid=True, **kw):
        pid = pid or f'{kind}{len(s.props)}'
        s.props.append(dict(kind=kind, x=x, y=y, rot=rot, id=pid, solid=solid, kw=kw)); return pid
    def deco(s, kind, x, y, rot=0, **kw): s.decor.append(dict(kind=kind, x=x, y=y, rot=rot, kw=kw))
    def exit(s, x0, y0, x1, y1, to, spawn, label): s.exits.append(dict(rect=[x0, y0, x1, y1], to=to, spawn=spawn, label=label))
    def spot(s, name, x, y, face='se'): s.spots[name] = dict(x=x, y=y, face=face)
    def window(s, wall, a, b, sill=0.8, top=2.3): s.windows.append((wall, a, b, sill, top))
    def block(s, x0, y0, x1, y1): s.blocks.append([x0, y0, x1, y1])

PROPS = {}
def prop_builder(fn): PROPS[fn.__name__] = fn; return fn

def group(objs, x, y, rot):
    root = bpy.data.objects.new('grp', None); link(root)
    for o in objs:
        if o.parent is None: o.parent = root
    root.location = (x, y, 0); root.rotation_euler = (0, 0, R(rot))
    return root

# ---- furniture library (built around the origin, front faces -y) ----
@prop_builder
def bed(color='#3e5f7a'):
    o = [box('bedframe', (1.6, 2.1, 0.32), (0, 0, 0), WOOD(), 0.03), box('mattress', (1.52, 2.0, 0.2), (0, 0, 0.32), WHITE(), 0.06),
         box('duvet', (1.56, 1.35, 0.08), (0, -0.33, 0.47), FABRIC(color), 0.05), box('headboard', (1.66, 0.08, 1.05), (0, 1.06, 0), WOOD(), 0.03)]
    for sx in (-0.38, 0.38): o.append(box('pillow', (0.6, 0.38, 0.13), (sx, 0.72, 0.52), WHITE(), 0.06))
    return o
@prop_builder
def nightstand():
    o = [box('ns', (0.45, 0.4, 0.5), (0, 0, 0), WOOD(), 0.02), cyl('lampbase', 0.06, 0.25, (0, 0, 0.5), BLACK()), cyl('shade', 0.13, 0.18, (0, 0, 0.72), mat('lampshade', '#efe6d2', 0.8, emit=('#ffd9a0', 1.5)), r2=0.1)]
    return o
@prop_builder
def desk(w=1.4, dd=0.7, laptop=False, monitors=0, color=None, legs=None):
    top = mat('desktop', color, 0.45) if color else WHITE()
    o = [box('top', (w, dd, 0.04), (0, 0, 0.72), top, 0.012)]
    for sx in (-1, 1):
        o.append(box('leg', (0.05, dd - 0.06, 0.72), (sx * (w / 2 - 0.04), 0, 0), legs() if legs else DARKSTEEL(), 0.01))
    if laptop:
        o.append(box('lap', (0.34, 0.24, 0.018), (0, -0.05, 0.76), STEEL(), 0.006))
        o.append(box('lapscr', (0.34, 0.012, 0.23), (0, 0.07, 0.775), SCREEN(), 0.004, rot=(R(-12), 0, 0)))
        o.append(cyl('mug', 0.04, 0.1, (0.4, -0.12, 0.76), mat('mug', '#c9a23a', 0.3)))
    for i in range(monitors):
        mx = (i - (monitors - 1) / 2) * 0.58
        o.append(box('mstand', (0.18, 0.14, 0.02), (mx, 0.12, 0.76), BLACK(), 0.005))
        o.append(box('mneck', (0.04, 0.03, 0.22), (mx, 0.16, 0.76), BLACK(), 0.005))
        o.append(box('mon', (0.56, 0.03, 0.33), (mx, 0.13, 0.92), BLACK(), 0.008))
        o.append(box('monscr', (0.52, 0.006, 0.29), (mx, 0.113, 0.94), SCREEN(), 0.002))
    if monitors:
        o.append(box('kb', (0.42, 0.14, 0.02), (0, -0.12, 0.76), mat('kb', '#d8d8d8', 0.5), 0.005))
    return o
@prop_builder
def office_chair(color='#2d3440'):
    o = [cyl('base', 0.27, 0.05, (0, 0, 0.04), BLACK(), verts=5), cyl('post', 0.03, 0.4, (0, 0, 0.06), STEEL()),
         box('seat', (0.48, 0.46, 0.08), (0, 0, 0.45), FABRIC(color), 0.04), box('back', (0.44, 0.07, 0.55), (0, 0.24, 0.55), FABRIC(color), 0.04)]
    return o
@prop_builder
def side_chair(color='#4a5563'):
    o = [box('seat', (0.44, 0.44, 0.06), (0, 0, 0.44), FABRIC(color), 0.025), box('back', (0.42, 0.05, 0.42), (0, 0.2, 0.5), FABRIC(color), 0.02)]
    for sx in (-0.19, 0.19):
        for sy in (-0.19, 0.19): o.append(cyl('leg', 0.015, 0.44, (sx, sy, 0), DARKSTEEL(), verts=8))
    return o
@prop_builder
def sofa(w=2.0, color='#6a7d8c'):
    f = FABRIC(color)
    o = [box('base', (w, 0.85, 0.42), (0, 0, 0.06), f, 0.06), box('back', (w, 0.22, 0.45), (0, 0.32, 0.42), f, 0.08)]
    for sx in (-1, 1): o.append(box('arm', (0.18, 0.85, 0.3), (sx * (w / 2 - 0.09), 0, 0.42), f, 0.07))
    n = 2 if w < 2.2 else 3
    for i in range(n): o.append(box('cush', ((w - 0.4) / n - 0.03, 0.6, 0.14), (-(w - 0.4) / 2 + (i + 0.5) * (w - 0.4) / n, -0.06, 0.46), f, 0.06))
    for sx in (-1, 1): o.append(cyl('foot', 0.025, 0.06, (sx * (w / 2 - 0.12), 0.3, 0), BLACK(), verts=8))
    return o
@prop_builder
def coffee_table():
    return [box('ct', (1.0, 0.55, 0.05), (0, 0, 0.38), OAK(), 0.015)] + [box('l', (0.04, 0.04, 0.38), (sx * 0.45, sy * 0.22, 0), BLACK(), 0.005) for sx in (-1, 1) for sy in (-1, 1)] + [box('book', (0.25, 0.18, 0.04), (0.2, 0.05, 0.43), mat('bk', '#9b3b33', 0.6), 0.008)]
@prop_builder
def kitchen(w=2.4):
    o = [box('cab', (w, 0.62, 0.86), (0, 0, 0), WHITE(), 0.01), box('ctop', (w + 0.02, 0.65, 0.04), (0, 0, 0.86), mat('stone', '#3a3d40', 0.3), 0.008),
         box('sink', (0.5, 0.38, 0.03), (-0.4, 0.02, 0.885), STEEL(), 0.01), cyl('tap', 0.015, 0.25, (-0.4, 0.22, 0.9), STEEL()),
         box('stove', (0.6, 0.5, 0.012), (0.5, 0, 0.9), BLACK(), 0.005)]
    for i in range(int(w / 0.6)): o.append(box('door', (0.56, 0.01, 0.78), (-w / 2 + 0.3 + i * 0.6, -0.315, 0.04), WHITE(), 0.004))
    o.append(box('upper', (w, 0.35, 0.7), (0, 0.15, 1.45), WHITE(), 0.01))
    return o
@prop_builder
def fridge():
    return [box('fr', (0.72, 0.7, 1.85), (0, 0, 0), STEEL(), 0.03), box('h', (0.03, 0.03, 0.6), (0.3, -0.37, 0.9), DARKSTEEL(), 0.008)]
@prop_builder
def bookshelf(w=1.0, h=1.9, seed=1):
    random.seed(seed)
    o = [box('frame_l', (0.03, 0.32, h), (-w / 2, 0, 0), WOOD(), 0.005), box('frame_r', (0.03, 0.32, h), (w / 2, 0, 0), WOOD(), 0.005), box('back', (w, 0.02, h), (0, 0.15, 0), WOOD(), 0.003)]
    n = 5
    for i in range(n + 1):
        z = i * (h - 0.03) / n
        o.append(box('sh', (w, 0.32, 0.03), (0, 0, z), WOOD(), 0.003))
        if i < n:
            x = -w / 2 + 0.05
            while x < w / 2 - 0.08:
                bw = random.uniform(0.03, 0.07); bh = random.uniform(0.18, 0.3)
                o.append(box('book', (bw, 0.22, bh), (x + bw / 2, -0.02, z + 0.03), mat('bk' + str(random.randint(0, 5)), random.choice(['#7a2e2e', '#2f4a6b', '#c9a23a', '#3e6b4f', '#e8e2d6', '#4a3a5a']), 0.6), 0.004))
                x += bw + 0.005
    return o
@prop_builder
def plant(size=1.0, pot='#d9d4ca'):
    random.seed(int(size * 100))
    o = [cyl('pot', 0.17 * size, 0.38 * size, (0, 0, 0), mat('pot' + pot, pot, 0.6), r2=0.21 * size)]
    for i in range(9):
        a = random.uniform(0, 6.28); rr = random.uniform(0.02, 0.14) * size
        o.append(ellipsoid('leaf', (0.16 * size, 0.16 * size, 0.2 * size), (math.cos(a) * rr, math.sin(a) * rr, (0.5 + random.uniform(0, 0.45)) * size), random.choice([LEAF(), LEAF2()])))
    return o
@prop_builder
def tall_plant():
    o = [cyl('pot', 0.2, 0.45, (0, 0, 0), mat('potc', '#2f3236', 0.5), r2=0.23), cyl('trunk', 0.025, 1.1, (0, 0, 0.4), WOOD())]
    random.seed(7)
    for i in range(14):
        a = random.uniform(0, 6.28); z = random.uniform(1.0, 1.75)
        o.append(ellipsoid('lf', (0.2, 0.07, 0.04), (math.cos(a) * 0.18, math.sin(a) * 0.18, z), random.choice([LEAF(), LEAF2()]), rot=(random.uniform(-0.5, 0.5), random.uniform(-0.6, 0.6), a)))
    return o
@prop_builder
def treadmill():
    o = [box('base', (0.8, 1.9, 0.2), (0, 0, 0), mat('tmb', '#2a2c30', 0.4), 0.04), box('belt', (0.55, 1.6, 0.02), (0, 0.05, 0.2), mat('belt', '#141516', 0.8), 0.005)]
    for sx in (-0.36, 0.36): o.append(box('post', (0.05, 0.08, 1.2), (sx, -0.85, 0.15), DARKSTEEL(), 0.015))
    o += [box('console', (0.8, 0.3, 0.14), (0, -0.88, 1.25), mat('tmc', '#2a2c30', 0.4), 0.03, rot=(R(25), 0, 0)), box('tmscr', (0.36, 0.01, 0.12), (0, -0.98, 1.31), SCREEN(), 0.003, rot=(R(25), 0, 0))]
    return o
@prop_builder
def weight_rack(w=2.0):
    o = [box('rackbase', (w, 0.5, 0.08), (0, 0, 0), BLACK(), 0.01)]
    for sx in (-1, 0, 1): o.append(box('up', (0.05, 0.05, 0.85), (sx * (w / 2 - 0.05), 0, 0.08), DARKSTEEL(), 0.01))
    for row, z in ((0, 0.4), (1, 0.75)):
        o.append(box('tray', (w, 0.36, 0.03), (0, 0, z), DARKSTEEL(), 0.008, rot=(R(-8), 0, 0)))
        n = 7
        for i in range(n):
            x = -w / 2 + 0.17 + i * (w - 0.34) / (n - 1); r = 0.05 + 0.012 * i
            for sy in (-0.11, 0.11): o.append(cyl('db', r, 0.06, (x, sy, z + r + 0.02), BLACK(), rot=(R(90), 0, 0)))
            o.append(cyl('dbh', 0.015, 0.24, (x, 0.12, z + r + 0.02), STEEL(), rot=(R(90), 0, 0)))
    return o
@prop_builder
def bench_press():
    o = [box('bench', (0.32, 1.2, 0.08), (0, 0, 0.42), FABRIC('#26292e'), 0.03), box('bleg', (0.08, 0.08, 0.42), (0, -0.45, 0), DARKSTEEL(), 0.01), box('bleg2', (0.08, 0.08, 0.42), (0, 0.45, 0), DARKSTEEL(), 0.01)]
    for sx in (-0.5, 0.5): o.append(box('upr', (0.06, 0.06, 1.15), (sx, 0.5, 0), DARKSTEEL(), 0.01))
    o.append(cyl('bar', 0.016, 1.8, (-0.9, 0.48, 1.08), STEEL(), rot=(0, R(90), 0)))
    for sx in (-0.75, 0.75): o.append(cyl('plate', 0.22, 0.05, (sx, 0.48, 1.08), BLACK(), rot=(0, R(90), 0)))
    return o
@prop_builder
def water_cooler():
    return [box('wc', (0.34, 0.34, 1.0), (0, 0, 0), WHITE(), 0.03), cyl('jug', 0.15, 0.4, (0, 0, 1.0), glass())]
@prop_builder
def coffee_bar(w=3.2):
    o = [box('cb', (w, 0.7, 1.0), (0, 0, 0), mat('cbf', '#2f4a3e', 0.5), 0.02), box('cbt', (w + 0.06, 0.76, 0.05), (0, 0, 1.0), mat('cbtop', '#d9cbb3', 0.35), 0.01),
         box('esp', (0.6, 0.45, 0.42), (-w / 2 + 0.6, 0.08, 1.05), STEEL(), 0.04), box('espg', (0.5, 0.02, 0.1), (-w / 2 + 0.6, -0.16, 1.2), BLACK(), 0.01),
         box('case', (0.9, 0.5, 0.35), (0.3, -0.05, 1.05), glass(), 0.01), box('reg', (0.3, 0.25, 0.2), (w / 2 - 0.35, -0.05, 1.05), BLACK(), 0.02)]
    for i in range(5): o.append(ellipsoid('pastry', (0.06, 0.05, 0.03), (0.0 + i * 0.15, -0.05, 1.1), mat('pas', '#c98a4a', 0.6)))
    for i in range(4): o.append(cyl('cup', 0.035, 0.09, (-w / 2 + 1.1 + i * 0.1, 0.2, 1.05), WHITE()))
    return o
@prop_builder
def cafe_table(chairs=2):
    o = [cyl('ctop', 0.36, 0.035, (0, 0, 0.72), mat('marble', '#e9e6df', 0.25)), cyl('cpost', 0.03, 0.72, (0, 0, 0), BLACK()), cyl('cbase', 0.22, 0.03, (0, 0, 0), BLACK())]
    o.append(cyl('cupt', 0.035, 0.09, (0.08, -0.05, 0.755), WHITE()))
    return o
@prop_builder
def cafe_chair(color='#9a6b43'):
    o = [cyl('seat', 0.2, 0.05, (0, 0, 0.44), mat('cch' + color, color, 0.5))]
    for a in range(4): o.append(cyl('leg', 0.012, 0.44, (math.cos(a * 1.57 + 0.78) * 0.15, math.sin(a * 1.57 + 0.78) * 0.15, 0), BLACK(), verts=6))
    o.append(box('cback', (0.34, 0.03, 0.3), (0, 0.18, 0.55), mat('cch' + color, color, 0.5), 0.01))
    return o
@prop_builder
def podium():
    return [box('pod', (0.6, 0.5, 1.1), (0, 0, 0), WOOD(), 0.03), box('podtop', (0.66, 0.56, 0.04), (0, -0.03, 1.1), WOOD(), 0.01, rot=(R(-15), 0, 0)),
            cyl('mic', 0.008, 0.3, (0, 0.05, 1.12), BLACK(), rot=(R(-30), 0, 0)), cyl('seal', 0.15, 0.01, (0, -0.255, 0.65), mat('gold', '#c9a23a', 0.3, 0.6), rot=(R(90), 0, 0))]
@prop_builder
def chair_row(n=5, color='#2f3f5c'):
    o = []
    for i in range(n): o += [g for g in side_chair(color)] if False else []
    for i in range(n):
        x = (i - (n - 1) / 2) * 0.55
        for p in side_chair(color): p.location.x += x; o.append(p)
    return o
@prop_builder
def flag(color='#b22234'):
    o = [cyl('fbase', 0.15, 0.06, (0, 0, 0), mat('gold', '#c9a23a', 0.3, 0.6)), cyl('pole', 0.018, 2.3, (0, 0, 0.05), mat('gold', '#c9a23a', 0.3, 0.6)), ellipsoid('finial', (0.035, 0.035, 0.05), (0, 0, 2.38), mat('gold', '#c9a23a', 0.3, 0.6))]
    cl = box('cloth', (0.04, 0.8, 1.15), (0, 0.38, 1.05), mat('flag' + color, color, 0.7), 0.01)
    sd = cl.modifiers.new('wave', 'SIMPLE_DEFORM'); sd.deform_method = 'BEND'; sd.angle = R(25); sd.deform_axis = 'Z'
    o.append(cl)
    o.append(box('canton', (0.045, 0.34, 0.55), (0, 0.15, 1.6), mat('navyf', '#2b3a67', 0.7), 0.005))
    return o
@prop_builder
def security_desk():
    return [box('sd', (1.8, 0.7, 1.05), (0, 0, 0), mat('sdw', '#5b4636', 0.5), 0.02), box('sdt', (1.86, 0.76, 0.04), (0, 0, 1.05), mat('stone2', '#ddd6c8', 0.3), 0.01),
            box('sdm', (0.45, 0.04, 0.3), (0.4, 0.15, 1.1), BLACK(), 0.008), box('xray', (0.8, 1.5, 0.9), (-1.6, 0.2, 0), mat('xr', '#9aa3ab', 0.4, 0.3), 0.05)]
@prop_builder
def conf_table(w=2.6, dd=1.1, chairs=True):
    o = [box('ctop', (w, dd, 0.05), (0, 0, 0.72), mat('walnut', '#6b4a32', 0.35), 0.02), box('cbase', (w * 0.6, 0.35, 0.72), (0, 0, 0), BLACK(), 0.02)]
    if chairs:
        n = int(w / 0.8)
        for i in range(n):
            x = (i - (n - 1) / 2) * 0.8
            for sy, rz in ((-dd / 2 - 0.25, 0), (dd / 2 + 0.25, 180)):
                for p in office_chair('#3a4150'):
                    p.location = Vector(p.location); v = Vector((p.location.x, p.location.y, 0)); v.rotate(Euler((0, 0, R(rz)))) if False else None
                ch = office_chair('#3a4150'); g = group(ch, x, sy * -1 if False else sy, rz); o.append(g)
    return o
@prop_builder
def workstation(cube=True, color=None):
    o = desk(1.5, 0.75, monitors=2 if cube else 1)
    if cube:
        o.append(box('panel', (1.56, 0.05, 1.25), (0, 0.4, 0), mat('panelc', '#8a96a3', 0.85), 0.02))
        o.append(box('panel2', (0.05, 0.8, 1.25), (-0.78, 0, 0), mat('panelc', '#8a96a3', 0.85), 0.02))
    o.append(box('papers', (0.22, 0.3, 0.02), (0.55, -0.1, 0.76), WHITE(), 0.004))
    return o
@prop_builder
def reception(w=2.4):
    return [box('rc', (w, 0.75, 1.05), (0, 0, 0), WHITE(), 0.02), box('rct', (w + 0.1, 0.4, 0.04), (0, -0.2, 1.1), mat('walnut', '#6b4a32', 0.35), 0.01), box('rclogo', (0.8, 0.01, 0.2), (0, -0.385, 0.55), mat('gold', '#c9a23a', 0.3, 0.6), 0.004)]
@prop_builder
def glass_wall(length=3.0):
    return [box('gw', (length, 0.04, 2.5), (0, 0, 0), glass(), 0.005), box('gwf', (length, 0.06, 0.06), (0, 0, 2.47), DARKSTEEL(), 0.005)]
@prop_builder
def whiteboard():
    return [box('wb', (1.6, 0.04, 1.0), (0, 0, 1.0), WHITE(), 0.01), box('wbf', (1.66, 0.05, 1.06), (0, 0.01, 0.97), STEEL(), 0.01)]
@prop_builder
def printer():
    return [box('pr', (0.6, 0.55, 0.95), (0, 0, 0), mat('prc', '#d8d9db', 0.4), 0.03), box('prt', (0.4, 0.3, 0.02), (0, 0, 0.96), mat('prt', '#2a2c30', 0.4), 0.005)]

# ---- street furniture ----
@prop_builder
def tree(h=4.2, seed=1):
    random.seed(seed)
    o = [cyl('trunk', 0.11, h * 0.5, (0, 0, 0), mat('bark', '#5a4535', 0.9), r2=0.08), box('grate', (1.0, 1.0, 0.03), (0, 0, 0), DARKSTEEL(), 0.005)]
    o.append(crown((1.25, 1.25, 1.45), (0, 0, h * 0.78), mat('tf2', '#4f7a47', 0.8), seed))
    for i in range(3):
        a = random.uniform(0, 6.28)
        o.append(crown((0.75, 0.75, 0.7), (math.cos(a) * 0.7, math.sin(a) * 0.7, h * random.uniform(0.6, 0.75)), mat('tf1', '#5d8a50', 0.8), seed * 7 + i))
    return o
def crown(r, loc, material, seed):
    import bmesh
    rnd = random.Random(seed)
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
    for v in bm.verts:
        k = rnd.uniform(0.88, 1.08); v.co.x *= r[0] * k; v.co.y *= r[1] * k; v.co.z *= r[2] * k
    me = bpy.data.meshes.new('crown'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('crown', me); bpy.context.scene.collection.objects.link(ob); ob.location = loc
    me.materials.append(material)
    for f in me.polygons: f.use_smooth = False
    return ob
@prop_builder
def lamp():
    return [cyl('lp', 0.05, 4.0, (0, 0, 0), mat('lampp', '#2b3036', 0.4, 0.5), r2=0.035), box('arm', (0.6, 0.06, 0.06), (0.25, 0, 3.95), mat('lampp', '#2b3036', 0.4, 0.5), 0.01),
            box('head', (0.4, 0.22, 0.1), (0.5, 0, 3.86), mat('lamph', '#2b3036', 0.4, 0.5), 0.03)]
@prop_builder
def bench():
    o = [box('bseat', (1.8, 0.45, 0.06), (0, 0, 0.42), WOOD(), 0.015), box('bback', (1.8, 0.06, 0.4), (0, 0.22, 0.55), WOOD(), 0.015)]
    for sx in (-0.75, 0.75): o.append(box('bl', (0.06, 0.45, 0.42), (sx, 0, 0), BLACK(), 0.01))
    return o
@prop_builder
def car(color='#3b5b7a', seed=0):
    p = mat('paint' + color, color, 0.2, 0.4, coat=1.0)
    o = [box('body', (1.8, 4.3, 0.62), (0, 0, 0.3), p, 0.1), box('cabin', (1.5, 2.2, 0.5), (0, 0.25, 0.9), p, 0.08), box('glass', (1.53, 2.0, 0.36), (0, 0.25, 0.98), mat('cglass', '#1c2732', 0.05), 0.04)]
    for sx in (-0.82, 0.82):
        for sy in (-1.35, 1.35): o.append(cyl('wheel', 0.34, 0.24, (sx - 0.12 * (1 if sx > 0 else -1) * 0, sy, 0.34), BLACK(), rot=(0, R(90), 0)))
    for sx in (-0.6, 0.6): o.append(box('hl', (0.3, 0.04, 0.1), (sx, -2.15, 0.65), mat('hlm', '#fff6dc', 0.2, emit=('#fff3cc', 0.6)), 0.02))
    return o
@prop_builder
def bus_stop():
    return [box('bsroof', (2.6, 1.3, 0.08), (0, 0, 2.4), DARKSTEEL(), 0.02), box('bsback', (2.6, 0.04, 2.0), (0, 0.6, 0.3), glass(), 0.005),
            box('bspost', (0.06, 0.06, 2.4), (-1.25, 0.6, 0), DARKSTEEL(), 0.01), box('bspost2', (0.06, 0.06, 2.4), (1.25, 0.6, 0), DARKSTEEL(), 0.01),
            box('bsad', (0.9, 0.05, 1.5), (1.0, 0.55, 0.5), mat('ad', '#c9a23a', 0.4, emit=('#f2d58a', 0.4)), 0.01), box('bsseat', (1.4, 0.4, 0.05), (-0.3, 0.35, 0.45), WOOD(), 0.01)]
@prop_builder
def planter(w=2.0):
    o = [box('pl', (w, 0.8, 0.5), (0, 0, 0), mat('conc', '#b8b2a7', 0.8), 0.04)]
    random.seed(int(w * 10))
    for i in range(int(w * 3)): o.append(ellipsoid('sh', (0.25, 0.25, 0.22), (random.uniform(-w / 2 + 0.25, w / 2 - 0.25), random.uniform(-0.2, 0.2), 0.55), random.choice([LEAF(), LEAF2(), mat('fl', '#c06a7a', 0.6)])))
    return o
@prop_builder
def fountain():
    st = mat('stonef', '#c9c2b3', 0.6)
    return [cyl('fb', 1.5, 0.45, (0, 0, 0), st, verts=40), cyl('fw', 1.38, 0.05, (0, 0, 0.36), mat('water', '#6fa3b8', 0.05, emit=('#a9d3e3', 0.15)), verts=40), cyl('fc', 0.2, 1.1, (0, 0, 0.3), st), cyl('fbowl', 0.55, 0.15, (0, 0, 1.2), st, r2=0.7)]
from mathutils import Euler

# ---------------- building the room shell ----------------
def floor_mat(kind):
    return {
        'oak': lambda: planks('f_oak', '#c49a6c', '#b88d60'), 'walnut': lambda: planks('f_wal', '#8a6446', '#7d5a3e'),
        'carpet': lambda: noisy('f_carpet', '#6b7480', 0.08, 120, 0.95), 'carpet_blue': lambda: noisy('f_carpetb', '#4f5f74', 0.08, 120, 0.95),
        'rubber': lambda: noisy('f_rubber', '#2e3136', 0.15, 200, 0.9), 'tile': lambda: tiles('f_tile', '#e9e3d6', '#ddd6c6', 0.5),
        'marble': lambda: tiles('f_marble', '#e8e4dc', '#d9d3c7', 1.0, 0.004, 0.2), 'concrete': lambda: noisy('f_conc', '#b4b0a8', 0.06, 30, 0.8),
        'carpet_ball': lambda: noisy('f_carpball', '#5a2630', 0.1, 160, 0.95),
    }[kind]()

def room_shell(S):
    fm = floor_mat(S.floor)
    box('floor', (S.w, S.d, 0.1), (S.w / 2, S.d / 2, -0.1), fm, 0.0)
    # thin dark plinth below the floor edge so the cutaway reads as a model
    box('plinth', (S.w + 0.13, S.d + 0.13, 0.3), (S.w / 2 - 0.065, S.d / 2 + 0.065, -0.4), mat('plinth', '#2a3340', 0.6), 0.0)
    wm = mat('wall' + S.wall_color, S.wall_color, 0.85); t = 0.14; H = S.wall_h
    base = mat('baseboard', '#f4f2ed', 0.4)
    def wall_run(axis, length, wins):
        # build wall pieces around windows: axis 'x' = back wall at y=d, 'y' = left wall at x=0
        segs = []; cur = 0
        for a, b, sill, top in sorted([(w[1], w[2], w[3], w[4]) for w in wins]):
            segs.append((cur, a, 0, H)); segs.append((a, b, 0, sill)); segs.append((a, b, top, H)); cur = b
            # glass and frame
            mid = (a + b) / 2; ln = b - a
            if axis == 'x':
                box('glass', (ln, 0.03, top - sill), (mid, S.d + t / 2, sill), glass(), 0.0)
                box('mull', (0.05, t + 0.02, top - sill), (mid, S.d + t / 2, sill), WHITE(), 0.005)
                box('sill', (ln + 0.1, t + 0.1, 0.04), (mid, S.d + t / 2 - 0.03, sill - 0.04), WHITE(), 0.008)
            else:
                box('glass', (0.03, ln, top - sill), (-t / 2, mid, sill), glass(), 0.0)
                box('mull', (t + 0.02, 0.05, top - sill), (-t / 2, mid, sill), WHITE(), 0.005)
                box('sill', (t + 0.1, ln + 0.1, 0.04), (-t / 2 + 0.03, mid, sill - 0.04), WHITE(), 0.008)
        segs.append((cur, length + (t if axis == 'x' else 0), 0, H))
        for a, b, z0, z1 in segs:
            if b - a < 1e-3 or z1 - z0 < 1e-3: continue
            if axis == 'x': box('wall', (b - a, t, z1 - z0), ((a + b) / 2 - (t if axis == 'x' and a == 0 else 0) / 2 * 0, S.d + t / 2, z0), wm, 0.0)
            else: box('wall', (t, b - a, z1 - z0), (-t / 2, (a + b) / 2, z0), wm, 0.0)
        if axis == 'x': box('bb', (length, 0.02, 0.1), (length / 2, S.d - 0.01, 0), base, 0.0)
        else: box('bb', (0.02, length, 0.1), (0.01, length / 2, 0), base, 0.0)
    wall_run('x', S.w, [w for w in S.windows if w[0] == 'back'])
    wall_run('y', S.d, [w for w in S.windows if w[0] == 'left'])
    box('corner', (t, t, H), (-t / 2, S.d + t / 2, 0), wm, 0.0)
    # wall cap: a dark top edge reads as a cut wall
    cap = mat('wallcap', '#33404f', 0.6)
    box('capx', (S.w + t, t, 0.03), (S.w / 2 - t / 2, S.d + t / 2, H), cap, 0.0)
    box('capy', (t, S.d, 0.03), (-t / 2, S.d / 2, H), cap, 0.0)

def penthouse_shell(S):
    """The penthouse's architecture: a building core with elevators, restrooms and stairs, structural columns,
    carpeted work neighbourhoods, a walnut executive row under the windows and a lobby with a brass inlay."""
    H = S.wall_h
    stone = mat('core_stone', '#3b3631', 0.45); panel = mat('core_wal', '#5a4130', 0.5); steel = mat('elev', '#b9bec4', 0.3, 0.35)
    brass = mat('brass', '#c9a23a', 0.3, 0.9); conc = mat('column', '#d8d4cc', 0.7); dark = mat('cap_dark', '#2a2e33', 0.6)
    glow = mat('exit_glow', '#d23b2f', 0.5, emit=('#ff4433', 2.0)); white_glow = mat('sign_glow', '#f4f1ea', 0.4, emit=('#fff4dc', 0.8))
    x0, y0, x1, y1 = 27.0, 18.0, 41.0, 30.0
    # core: walnut-panelled walls, stone base, dark cap
    box('core', (x1 - x0, y1 - y0, H), ((x0 + x1) / 2, (y0 + y1) / 2, 0), panel, 0.02)
    box('core_base', (x1 - x0 + 0.04, y1 - y0 + 0.04, 0.15), ((x0 + x1) / 2, (y0 + y1) / 2, 0), stone, 0.005)
    box('core_cap', (x1 - x0 + 0.06, y1 - y0 + 0.06, 0.05), ((x0 + x1) / 2, (y0 + y1) / 2, H), dark, 0.0)
    # three elevators on the lobby face, with brass frames and lit call buttons
    for ex in (30.5, 34.0, 37.5):
        box('elev_door', (1.3, 0.04, 2.4), (ex, y0 - 0.08, 0.15), steel, 0.004)
        box('elev_seam', (0.02, 0.045, 2.4), (ex, y0 - 0.085, 0.15), dark, 0.0)
        box('elev_frame', (1.6, 0.06, 2.65), (ex, y0 - 0.06, 0.12), brass, 0.004)
        box('elev_btn', (0.08, 0.03, 0.16), (ex + 1.0, y0 - 0.07, 1.1), white_glow, 0.003)
        box('elev_light', (0.5, 0.03, 0.08), (ex, y0 - 0.07, 2.85), white_glow, 0.003)
    box('lobby_stone', (12.0, 0.05, H - 0.15), (34.0, y0 - 0.025, 0.15), stone, 0.0)
    # restrooms on the north face, stairs east and west with lit exit signs
    for rx in (31.5, 36.5):
        box('wc_door', (1.0, 0.04, 2.2), (rx, y1 + 0.02, 0.15), mat('wc', '#d9d4ca', 0.5), 0.004)
        box('wc_sign', (0.28, 0.03, 0.28), (rx + 0.8, y1 + 0.03, 1.5), white_glow, 0.003)
    for sx, rz in ((x0 - 0.02, 0), (x1 + 0.02, 0)):
        box('stair_door', (0.04, 1.1, 2.2), (sx, 24.0, 0.15), mat('stairdoor', '#6d7278', 0.5, 0.3), 0.004)
        box('exit_sign', (0.03, 0.42, 0.16), (sx + (-0.03 if sx < 34 else 0.03), 24.0, 2.5), glow, 0.003)
    # structural columns in the aisles
    for cx, cy in ((15.75, 9.4), (15.75, 22.6), (52.25, 9.4), (52.25, 22.6), (22.0, 34.0), (46.0, 34.0)):
        box('col', (0.7, 0.7, H), (cx, cy, 0), conc, 0.01)
        S.block(cx - 0.4, cy - 0.4, cx + 0.4, cy + 0.4)
    # carpeted work neighbourhoods and the executive row in walnut
    cb = noisy('pent_carpet', '#4b5868', 0.07, 110, 0.95); cg = noisy('pent_carpet2', '#6b6f75', 0.07, 110, 0.95)
    for (ax, ay, bx, by, m) in ((6.6, 2.8, 25.0, 27.0, cb), (45.6, 2.8, 61.2, 27.0, cb), (15.4, 34.6, 52.8, 38.4, cg), (0.0, 28.4, 15.0, 38.4, cg)):
        box('carpet', (bx - ax, by - ay, 0.012), ((ax + bx) / 2, (ay + by) / 2, 0), m, 0.002)
    box('execfloor', (68.0, 6.6, 0.012), (34.0, 42.7, 0), planks('f_wal', '#8a6446', '#7d5a3e'), 0.0)
    # lobby: a brass ring inlaid in the stone and a lit company sign over the elevators
    bpy.ops.mesh.primitive_torus_add(major_radius=3.0, minor_radius=0.07, major_segments=72, minor_segments=8, location=(34.0, 8.6, 0.0))
    ring = bpy.context.active_object; ring.name = 'inlay'; ring.scale = (1, 1, 0.12); ring.data.materials.append(brass)
    box('sign_bar', (6.0, 0.06, 0.5), (34.0, y0 - 0.06, 3.05), dark, 0.01)
    box('sign_line', (5.6, 0.07, 0.05), (34.0, y0 - 0.08, 3.2), white_glow, 0.0)

def lighting(S):
    sc = bpy.context.scene
    if S.exterior:
        sun(sc, energy=4.2, az=-150, el=42, angle=3, color=(1.0, 0.95, 0.86))
        sc.world.node_tree.nodes['Background'].inputs[0].default_value = (*srgb_to_lin('#a9c4e0'), 1)
        sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0.9
    else:
        sun(sc, energy=2.6, az=-150, el=50, angle=10, color=(1.0, 0.96, 0.9))
        sc.world.node_tree.nodes['Background'].inputs[0].default_value = (*srgb_to_lin('#c9d3df'), 1)
        sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0.75

# ---------------- render one scene ----------------
def footprint(objs):
    bpy.context.view_layer.update()
    xs, ys, zs = [], [], []
    for o in objs:
        if o.type != 'MESH': continue
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c); xs.append(w.x); ys.append(w.y); zs.append(w.z)
    return [min(xs), min(ys), max(xs), max(ys)], max(zs)

def descend(o):
    out = [o]
    for c in o.children: out += descend(c)
    return out

def build_and_render(S, extra=None):
    sc = reset(); import common; common._mats.clear(); globals()['GLASS'] = None
    sc.cycles.max_bounces = 6
    lighting(S)
    if extra: extra()
    elif isinstance(S, Home): home_shell(S)
    elif not S.exterior: room_shell(S)
    if S.id == 'office_penthouse': penthouse_shell(S)
    for d in S.decor: group(PROPS[d['kind']](**d['kw']), d['x'], d['y'], d['rot'])
    prop_objs = []
    for p in S.props:
        g = group(PROPS[p['kind']](**p['kw']), p['x'], p['y'], p['rot'])
        objs = [o for o in descend(g) if o.type in ('MESH', 'FONT')]
        fp, top = footprint(objs)
        prop_objs.append((p, objs, fp, top))
    # camera framing: fit all corners of the scene including tall things
    pts = [(x, y, z) for x in (-0.3, S.w + 0.3) for y in (-0.3, S.d + 0.3) for z in (-0.4, S.wall_h if not S.exterior else S.sky)]
    for p, objs, fp, top in prop_objs: pts += [(fp[0], fp[1], top), (fp[2], fp[3], top), (fp[0], fp[3], top), (fp[2], fp[1], top)]
    right = Vector((-CAM_DIR.y, CAM_DIR.x, 0)).normalized(); up = CAM_DIR.cross(right).normalized() * -1
    up = right.cross(CAM_DIR).normalized()
    us = [Vector(p).dot(right) for p in pts]; vs = [Vector(p).dot(up) for p in pts]
    pad = 0.3
    wpx = int((max(us) - min(us) + 2 * pad) * SPPM); hpx = int((max(vs) - min(vs) + 2 * pad) * SPPM)
    cu = (max(us) + min(us)) / 2; cv = (max(vs) + min(vs)) / 2
    target = right * cu + up * cv
    cam = iso_camera(sc, target, wpx, hpx, SPPM)
    bpy.context.view_layer.update(); P = proj_matrix(sc, cam)
    samples = 16 if FAST else (40 if isinstance(S, Home) else 96)
    # background: props cast shadows but are invisible to the camera
    for p, objs, fp, top in prop_objs:
        for o in objs: o.visible_camera = False
    if EMPTY:
        for p, objs, fp, top in prop_objs:
            for o in objs: o.hide_render = True
        sc.render.film_transparent = not S.exterior; sc.render.use_border = False
        render(f'{OUT}/{S.id}_empty.png', samples)
        return None
    if BARE:
        import re as _re
        for p, objs, fp, top in prop_objs:
            if _re.fullmatch(r'(ws|ch)\d+', p['id']):
                for o in objs: o.hide_render = True
        sc.render.film_transparent = not S.exterior; sc.render.use_border = False
        render(f'{OUT}/{S.id}_bare.png', samples)
        return None
    sc.render.film_transparent = not S.exterior
    sc.render.use_border = False
    if not getattr(S, 'skip_bg', False): render(f'{OUT}/{S.id}.png', samples)
    out_props = []
    for p, objs, fp, top in prop_objs:
        for q, qo, _, _ in prop_objs:
            for o in qo: o.visible_camera = q is p
        # hide the room from the camera (it still lights and shadows the prop)
        for o in bpy.data.objects:
            if o.type in ('MESH', 'FONT') and o not in objs and not any(o in qo for _, qo, _, _ in prop_objs): o.visible_camera = False
        corners = [project(sc, cam, (x, y, z)) for x in (fp[0], fp[2]) for y in (fp[1], fp[3]) for z in (0, top)]
        x0 = max(0, min(c[0] for c in corners) - 4); x1 = min(wpx, max(c[0] for c in corners) + 4)
        y0 = max(0, min(c[1] for c in corners) - 4); y1 = min(hpx, max(c[1] for c in corners) + 4)
        sc.render.film_transparent = True
        sc.render.use_border = True; sc.render.use_crop_to_border = True
        sc.render.border_min_x = x0 / wpx; sc.render.border_max_x = x1 / wpx
        sc.render.border_min_y = 1 - y1 / hpx; sc.render.border_max_y = 1 - y0 / hpx
        render(f'{OUT}/{S.id}__{p["id"]}.png', 16 if FAST else 64)
        out_props.append(dict(id=p['id'], kind=p['kind'], x=p['x'], y=p['y'], foot=[round(v, 3) for v in fp], solid=p['solid'], img=f'{S.id}__{p["id"]}', px=[int(x0), int(y0)]))
        for o in bpy.data.objects:
            if o.type in ('MESH', 'FONT'): o.visible_camera = True
    return dict(id=S.id, name=S.name, w=S.w, d=S.d, exterior=S.exterior, img=S.id, size=[wpx, hpx], proj=P, props=out_props, exits=S.exits, spots=S.spots, blocks=S.blocks, ppm=SPPM, **({'doors': home_doors(S)} if isinstance(S, Home) else {}))

# ---------------- scene definitions ----------------
SCENES = []
def scene(fn): SCENES.append(fn); return fn

@scene
def apartment():
    S = Scene('apartment', 'Your apartment', 7, 6, 'oak', '#e7e1d6')
    S.window('left', 1.2, 3.0); S.window('back', 3.2, 5.2)
    S.deco('rug', 3.6, 2.6, 0, w=2.4, dd=1.7, color='#5f7586')
    S.prop('bed', 5.6, 4.7, 0, 'bed', color='#3e5f7a')
    S.prop('nightstand', 4.3, 5.6, 0, 'ns')
    S.prop('desk', 0.55, 4.3, 90, 'desk', w=1.4, dd=0.65, laptop=True)
    S.prop('office_chair', 1.25, 4.3, 90, 'chair')
    S.prop('kitchen', 0.4, 1.6, 270 + 180, 'kitchen', w=2.4)
    S.prop('fridge', 0.45, 3.2, 270 + 180, 'fridge')
    S.prop('sofa', 3.7, 1.0, 180, 'sofa', w=2.0, color='#7b6a8c')
    S.prop('coffee_table', 3.7, 2.4, 0, 'ctable')
    S.prop('bookshelf', 2.3, 5.75, 0, 'shelf', w=1.0)
    S.prop('plant', 6.5, 0.5, 0, 'plant', size=1.0)
    S.exit(4.85, -0.6, 6.05, 0.25, 'street', 'apartment_door', 'Leave for the street')
    S.spot('spawn', 5.45, 0.75); S.spot('sleep', 5.6, 3.2)
    return S

@scene
def gym():
    S = Scene('gym', 'Iron District Gym', 11, 8, 'rubber', '#4a4f57')
    S.window('back', 1.0, 4.0, 0.9, 2.4); S.window('back', 5.0, 8.0, 0.9, 2.4)
    S.deco('mirror', 0.08, 4.5, 0, length=5.0)
    for i, x in enumerate((1.6, 2.8, 4.0, 5.2)): S.prop('treadmill', x, 6.4, 0, f'tm{i}')
    S.prop('weight_rack', 0.45, 3.0, 270, 'rack', w=2.4)
    S.prop('bench_press', 3.2, 2.6, 0, 'bench')
    S.deco('mat', 7.6, 2.4, 0, w=3.0, dd=2.2)
    S.prop('water_cooler', 10.4, 7.5, 0, 'water')
    S.prop('plant', 10.4, 0.5, 0, 'plant', size=1.1, pot='#2f3236')
    S.exit(5.0, -0.6, 6.6, 0.25, 'street', 'gym_door', 'Leave the gym')
    S.spot('spawn', 5.8, 0.8); S.spot('coach', 7.2, 4.6, 'sw'); S.spot('npc', 8.3, 2.2, 'se')
    return S

@scene
def coffee():
    S = Scene('coffee', 'Daily Grind Coffee', 9, 7, 'tile', '#d7c4a5')
    S.window('left', 1.0, 3.2, 0.9, 2.4); S.window('back', 5.6, 8.2, 0.9, 2.4)
    S.deco('menuboard', 3.0, 6.98, 0)
    S.prop('coffee_bar', 3.2, 5.3, 0, 'bar', w=3.4)
    S.prop('cafe_table', 1.4, 1.6, 0, 't1'); S.prop('cafe_chair', 1.4, 2.25, 0, 'c1'); S.prop('cafe_chair', 1.4, 0.95, 180, 'c2', solid=False)
    S.prop('cafe_table', 6.6, 3.2, 0, 't2'); S.prop('cafe_chair', 6.0, 3.2, 270, 'c3'); S.prop('cafe_chair', 7.2, 3.2, 90, 'c4')
    S.prop('cafe_table', 4.4, 1.5, 0, 't3'); S.prop('cafe_chair', 5.0, 1.5, 90, 'c5')
    S.prop('plant', 8.4, 6.4, 0, 'plant', size=1.2, pot='#2f4a3e')
    S.prop('tall_plant', 0.5, 6.4, 0, 'tplant')
    S.exit(7.6, -0.6, 9.0, 0.25, 'street', 'coffee_door', 'Leave the coffee shop')
    S.spot('spawn', 8.2, 0.8); S.spot('barista', 3.2, 6.15, 'se'); S.spot('npc', 1.4, 2.25, 'se'); S.spot('seeker', 6.0, 3.2, 'se')
    return S

@prop_builder
def wine_wall(w=3.0):
    o = [box('ww', (w, 0.35, 2.2), (0, 0, 0), mat('wwood', '#4a3020', 0.5), 0.02)]
    for r in range(5):
        for c in range(int(w / 0.18)):
            if (r * 7 + c * 3) % 5 == 0: continue
            col = ['#3b0f14', '#26361f', '#4b1a1f', '#2b2a24'][(r + c) % 4]
            o.append(cyl('btl', 0.035, 0.3, (-w / 2 + 0.12 + c * 0.18, -0.12, 0.25 + r * 0.4), mat('btl' + col, col, 0.15), verts=10, rot=(R(90), 0, 0)))
    return o
@prop_builder
def rest_pendant():
    return [cyl('pcord', 0.006, 0.9, (0, 0, 2.0), BLACK(), verts=6), cyl('pshade', 0.2, 0.16, (0, 0, 1.86), mat('brass', '#b08a4a', 0.3, 0.7), r2=0.06, verts=16),
            cyl('pbulb', 0.05, 0.05, (0, 0, 1.84), mat('bulb', '#ffe2a8', 0.2, emit=('#ffd28a', 3.0)), verts=10)]
@prop_builder
def rest_table(seats=4):
    o = [box('dtop', (0.9 if seats <= 2 else 1.4, 0.8, 0.04), (0, 0, 0.74), mat('walnut', '#6b4a32', 0.35), 0.01), cyl('dpost', 0.04, 0.74, (0, 0, 0), BLACK(), verts=10),
         box('dfoot', (0.5, 0.5, 0.03), (0, 0, 0), BLACK(), 0.01), box('cloth', (0.5, 0.82, 0.006), (0, 0, 0.765), WHITE(), 0.002)]
    for sx in ((-0.22, 0.22) if seats > 2 else (0,)):
        for sy in (-0.24, 0.24):
            o.append(cyl('plate', 0.12, 0.012, (sx, sy, 0.77), WHITE(), verts=18)); o.append(cyl('glass', 0.03, 0.12, (sx + 0.12, sy * 0.6, 0.77), glass(), verts=10))
    o.append(cyl('candle', 0.025, 0.08, (0, 0, 0.77), mat('bulb', '#ffe2a8', 0.2, emit=('#ffd28a', 2.0)), verts=10))
    return o
@prop_builder
def rest_chair(color='#5a2b2b'):
    f = FABRIC(color)
    o = [box('dseat', (0.44, 0.44, 0.08), (0, 0, 0.42), f, 0.03), box('dback', (0.44, 0.06, 0.5), (0, 0.2, 0.5), f, 0.03)]
    for sx in (-0.18, 0.18):
        for sy in (-0.18, 0.18): o.append(box('dleg', (0.04, 0.04, 0.42), (sx, sy, 0), WOOD(), 0.005))
    return o

@scene
def restaurant():
    S = Scene('restaurant', 'Restaurant', 12, 9, 'walnut', '#c9b39a', 3.0)
    S.window('left', 1.0, 4.0, 0.7, 2.5); S.window('left', 5.0, 8.0, 0.7, 2.5)
    S.prop('wine_wall', 2.4, 8.78, 0, 'wine', w=3.6)
    S.prop('coffee_bar', 8.4, 7.8, 0, 'bar', w=4.6)
    S.prop('reception', 10.4, 2.2, 0, 'host', w=1.1)
    # booths along the windows: a sofa bench and a two-seat table
    for i, y in enumerate((1.6, 3.8, 6.0)):
        S.prop('sofa', 0.55, y, 90, f'booth{i}', w=1.6, color='#6b2d2d')
        S.prop('rest_table', 1.45, y, 90, f'bt{i}', seats=2)
        S.prop('rest_chair', 2.25, y, 270, f'bc{i}')
    # four-tops in the middle of the room
    k = 0
    for x, y in ((4.4, 2.2), (7.0, 2.2), (4.4, 5.2), (7.0, 5.2)):
        S.prop('rest_table', x, y, 0, f't{k}', seats=4)
        S.prop('rest_chair', x - 0.35, y - 0.65, 0, f'c{k}a'); S.prop('rest_chair', x + 0.35, y - 0.65, 0, f'c{k}b')
        S.prop('rest_chair', x - 0.35, y + 0.65, 180, f'c{k}c', solid=False); S.prop('rest_chair', x + 0.35, y + 0.65, 180, f'c{k}d', solid=False)
        k += 1
    for i, (x, y) in enumerate(((4.4, 2.2), (7.0, 2.2), (4.4, 5.2), (7.0, 5.2), (1.45, 1.6), (1.45, 3.8), (1.45, 6.0))):
        S.prop('rest_pendant', x, y, 0, f'pl{i}', solid=False)
    S.prop('plant', 11.4, 8.4, 0, 'plant', size=1.2, pot='#2f2a26'); S.prop('tall_plant', 11.4, 4.2, 0, 'tplant')
    S.exit(10.6, -0.6, 12.0, 0.25, 'street', 'restaurant_door', 'Leave the restaurant')
    S.spot('spawn', 11.2, 0.8); S.spot('host', 10.4, 2.9, 'se'); S.spot('waiter', 6.0, 3.7, 'se'); S.spot('bartender', 8.4, 8.5, 'se')
    for k, (x, y) in enumerate(((4.4, 2.2), (7.0, 2.2), (4.4, 5.2), (7.0, 5.2))):
        S.spot(f'd{k}a', x - 0.35, y - 0.65, 'ne'); S.spot(f'd{k}b', x + 0.35, y - 0.65, 'ne'); S.spot(f'd{k}c', x - 0.35, y + 0.65, 'sw'); S.spot(f'd{k}d', x + 0.35, y + 0.65, 'sw')
    for i, y in enumerate((1.6, 3.8, 6.0)): S.spot(f'b{i}a', 0.75, y, 'se'); S.spot(f'b{i}b', 2.25, y, 'nw')
    return S

@prop_builder
def cocktail_table():
    lin = mat('linen', '#f2efe8', 0.7)
    return [cyl('ctcloth', 0.36, 1.02, (0, 0, 0), lin, verts=24, r2=0.33), cyl('cttop', 0.38, 0.03, (0, 0, 1.02), lin, verts=24),
            cyl('ctglass', 0.03, 0.14, (0.12, 0.05, 1.05), glass(), verts=10), cyl('ctglass2', 0.03, 0.14, (-0.1, -0.1, 1.05), glass(), verts=10),
            cyl('ctcandle', 0.035, 0.07, (0, 0.08, 1.05), mat('bulb', '#ffe2a8', 0.2, emit=('#ffd28a', 2.0)), verts=10)]
@prop_builder
def chandelier():
    g = mat('brass', '#b08a4a', 0.3, 0.7)
    o = [cyl('chcord', 0.008, 0.6, (0, 0, 3.2), BLACK(), verts=6), cyl('chring', 0.5, 0.04, (0, 0, 3.05), g, verts=32), cyl('chhub', 0.12, 0.3, (0, 0, 3.0), g, verts=16)]
    for i in range(10):
        a = i * 0.628
        o.append(cyl('chbulb', 0.045, 0.1, (0.5 * math.cos(a), 0.5 * math.sin(a), 3.09), mat('bulb', '#ffe2a8', 0.2, emit=('#ffd28a', 4.0)), verts=8))
        o.append(cyl('chdrop', 0.012, 0.25, (0.38 * math.cos(a + 0.3), 0.38 * math.sin(a + 0.3), 2.8), glass(), verts=6))
    return o
@prop_builder
def stage(w=5.0, dd=2.2):
    return [box('stg', (w, dd, 0.4), (0, 0, 0), mat('stgwood', '#2b2420', 0.4), 0.02), box('stgskirt', (w + 0.02, 0.02, 0.38), (0, -dd / 2 - 0.005, 0.01), mat('navys', '#22345a', 0.6), 0.0),
            box('step', (1.0, 0.4, 0.2), (w / 2 - 0.8, -dd / 2 - 0.2, 0), mat('stgwood', '#2b2420', 0.4), 0.02)]
@prop_builder
def event_banner(title='GOVCON DC', w=5.0):
    o = [box('bnr', (w, 0.04, 1.1), (0, 0, 1.9), mat('navys', '#22345a', 0.6), 0.0), box('bnrline', (w, 0.045, 0.05), (0, 0, 2.05), mat('gold', '#c9a23a', 0.3, 0.6), 0.0)]
    o.append(text('bnrt', title, 0.3, (0, -0.03, 2.45), WHITE(), rot=(R(90), 0, 0)))
    o.append(text('bnrs', 'FEDERAL INDUSTRY ASSOCIATION', 0.12, (0, -0.03, 2.15), mat('gold', '#c9a23a', 0.3, 0.6), rot=(R(90), 0, 0)))
    return o
@prop_builder
def check_in(w=2.2):
    lin = mat('linen2', '#22345a', 0.7)
    o = [box('cki', (w, 0.7, 0.74), (0, 0, 0), lin, 0.01)]
    for i in range(6): o.append(box('tag', (0.09, 0.07, 0.005), (-w / 2 + 0.3 + i * 0.3, -0.1, 0.745), WHITE(), 0.0))
    return o

@scene
def ballroom():
    S = Scene('ballroom', 'Grand Ballroom', 16, 12, 'carpet_ball', '#d9cdb8', 3.6)
    S.window('left', 1.5, 5.0, 0.6, 3.0); S.window('left', 7.0, 10.5, 0.6, 3.0)
    S.prop('stage', 8.0, 10.6, 0, 'stage', w=5.0, dd=2.2)
    S.deco('event_banner', 8.0, 11.95, 0)
    S.prop('podium', 6.4, 10.8, 0, 'podium')
    S.prop('flag', 10.6, 11.4, 0, 'flag1', color='#b22234'); S.prop('flag', 11.2, 11.4, 0, 'flag2', color='#2b3a67')
    S.prop('coffee_bar', 14.4, 7.0, 90, 'bar', w=4.0)
    S.prop('check_in', 12.6, 1.4, 0, 'checkin', w=2.2)
    for i, (x, y) in enumerate(((3.0, 3.0), (6.0, 2.6), (9.0, 3.2), (4.2, 6.0), (7.4, 5.8), (10.6, 6.2), (3.0, 8.6), (11.6, 8.8))):
        S.prop('cocktail_table', x, y, 0, f'ct{i}')
    for i, (x, y) in enumerate(((4.5, 4.5), (8.5, 4.5), (4.5, 8.0), (8.5, 8.0), (12.0, 4.5))):
        S.prop('chandelier', x, y, 0, f'ch{i}', solid=False)
    S.prop('tall_plant', 0.6, 11.3, 0, 'p1'); S.prop('tall_plant', 15.4, 11.3, 0, 'p2'); S.prop('tall_plant', 15.4, 2.6, 0, 'p3')
    S.exit(14.2, -0.6, 16.0, 0.25, 'street', 'ballroom_door', 'Leave the ballroom')
    S.spot('spawn', 15.0, 0.8); S.spot('checkin', 12.6, 2.1, 'se'); S.spot('bartender', 15.2, 7.0, 'sw'); S.spot('speaker', 6.4, 10.2, 'se')
    for i, (x, y) in enumerate(((3.0, 3.0), (6.0, 2.6), (9.0, 3.2), (4.2, 6.0), (7.4, 5.8), (10.6, 6.2), (3.0, 8.6), (11.6, 8.8))):
        S.spot(f'm{i}a', x - 0.6, y - 0.1, 'ne'); S.spot(f'm{i}b', x + 0.55, y + 0.2, 'sw'); S.spot(f'm{i}c', x + 0.1, y - 0.65, 'nw')
    return S

@prop_builder
def elevator_bank(n=3):
    st = mat('brushed', '#a9adb3', 0.25, 0.9)
    o = [box('ebwall', (n * 1.5 + 0.4, 0.1, 3.4), (0, 0, 0), mat('stonew', '#3a3d42', 0.5), 0.0)]
    for i in range(n):
        x = (i - (n - 1) / 2) * 1.5
        o += [box('edoor', (1.1, 0.04, 2.2), (x, -0.06, 0), st, 0.0), box('eseam', (0.012, 0.045, 2.2), (x, -0.07, 0), BLACK(), 0.0),
              box('eind', (0.3, 0.02, 0.08), (x, -0.07, 2.4), mat('bulb', '#ffe2a8', 0.2, emit=('#ffb84a', 2.0)), 0.0),
              cyl('ebtn', 0.03, 0.01, (x + 0.7, -0.07, 1.15), mat('bulb', '#ffe2a8', 0.2, emit=('#ffffff', 1.5)), rot=(R(90), 0, 0), verts=10)]
    return o
@prop_builder
def directory_board():
    o = [box('dbp', (0.08, 0.5, 0.9), (0, 0, 0), DARKSTEEL(), 0.01), box('db', (0.9, 0.06, 1.2), (0, 0, 0.9), mat('navys', '#1d2433', 0.4), 0.01)]
    for r in range(7): o.append(box('dbl', (0.6, 0.065, 0.035), (0, 0, 1.0 + r * 0.15), mat('gold', '#c9a23a', 0.3, 0.6), 0.0))
    return o
@prop_builder
def turnstiles(n=4):
    o = []
    for i in range(n + 1):
        x = (i - n / 2) * 0.75
        o += [box('tsb', (0.2, 1.1, 1.0), (x, 0, 0), mat('brushed', '#a9adb3', 0.25, 0.9), 0.02), box('tsg', (0.22, 1.12, 0.03), (x, 0, 1.0), BLACK(), 0.005)]
        if i < n: o.append(box('tsflap', (0.5, 0.02, 0.4), (x + 0.37, 0, 0.6), glass(), 0.005))
    return o

@scene
def tower_lobby():
    S = Scene('tower_lobby', 'Tower lobby', 14, 10, 'marble', '#d8d4cc', 4.2)
    S.window('left', 1.0, 9.0, 0.2, 4.0)
    S.prop('elevator_bank', 8.6, 9.9, 0, 'elev', n=3)
    S.prop('turnstiles', 8.6, 6.4, 0, 'gates', n=4)
    S.prop('reception', 11.6, 4.0, 90, 'desk', w=2.4)
    S.prop('directory_board', 6.2, 4.6, 0, 'directory')
    S.prop('sofa', 1.0, 3.0, 90, 'sofa1', w=2.2, color='#3d4450'); S.prop('sofa', 1.0, 6.4, 90, 'sofa2', w=2.2, color='#3d4450')
    S.prop('coffee_table', 2.2, 3.0, 0, 'ct1'); S.prop('coffee_table', 2.2, 6.4, 0, 'ct2')
    S.prop('tall_plant', 0.6, 9.3, 0, 'p1'); S.prop('tall_plant', 13.4, 9.3, 0, 'p2'); S.prop('tall_plant', 13.4, 1.2, 0, 'p3')
    S.exit(4.2, -0.6, 6.4, 0.25, 'street', 'tower_door', 'Leave the building')
    S.spot('spawn', 5.3, 0.9); S.spot('frontdesk', 12.5, 4.0, 'sw'); S.spot('guard', 10.4, 6.0, 'sw'); S.spot('elevator', 8.6, 8.6, 'se')
    S.spot('w1', 1.5, 2.6, 'se'); S.spot('w2', 1.5, 6.8, 'se'); S.spot('w3', 7.0, 7.6, 'ne'); S.spot('w4', 4.6, 5.4, 'se'); S.spot('w5', 9.6, 7.8, 'ne')
    return S

@scene
def agency():
    S = Scene('agency', 'Federal Center', 13, 10, 'marble', '#e9e4d8', 3.4)
    S.window('left', 1.0, 3.6, 1.0, 3.0)
    S.deco('seal_wall', 6.5, 9.98, 0)
    S.deco('runner', 6.5, 4.5, 0, w=1.4, dd=7.0, color='#7a2230')
    S.prop('podium', 6.5, 8.2, 0, 'podium')
    S.prop('flag', 4.2, 9.3, 0, 'flag1', color='#b22234'); S.prop('flag', 8.8, 9.3, 0, 'flag2', color='#2b3a67')
    for i, y in enumerate((6.6, 5.6, 4.6)):
        S.prop('chair_row', 3.9, y, 0, f'rowl{i}', n=5); S.prop('chair_row', 9.1, y, 0, f'rowr{i}', n=5)
    S.prop('security_desk', 2.4, 1.3, 0, 'security')
    S.prop('tall_plant', 0.6, 9.3, 0, 'p1'); S.prop('tall_plant', 12.4, 9.3, 0, 'p2')
    S.exit(10.8, -0.6, 12.6, 0.25, 'street', 'agency_door', 'Leave the Federal Center')
    S.spot('spawn', 11.6, 0.9); S.spot('guard', 2.4, 2.1, 'se'); S.spot('co', 9.8, 7.8, 'sw'); S.spot('podium', 6.5, 7.4)
    return S

def office_scene(sid, name, w, d, floor, desks, extra):
    S = Scene(sid, name, w, d, floor, '#e4e6e8', 2.9)
    S.window('back', 1.0, w - 1.0, 0.7, 2.6); S.window('left', 1.0, d - 1.0, 0.7, 2.6)
    seats = []
    for i, (x, y) in enumerate(desks):
        S.prop('workstation', x, y, 270, f'ws{i}', cube=sid != 'cowork')
        S.prop('office_chair', x - 0.75, y, 270 + 180, f'ch{i}', solid=False)
        seats.append([x - 0.7, y])
    extra(S)
    S.spots['seats'] = [dict(x=a, y=b, face='se') for a, b in seats]
    return S

@scene
def office_cowork():
    def extra(S):
        S.prop('desk', 8.6, 6.2, 0, 'mydesk', w=1.5, dd=0.7, laptop=True, color='#c79b6b', legs=BLACK)
        S.prop('office_chair', 8.6, 5.55, 180, 'mychair', solid=False)
        S.prop('coffee_bar', 2.0, 6.9, 0, 'bar', w=2.4)
        S.prop('sofa', 7.4, 1.0, 180, 'sofa', w=2.2, color='#3f6f6a')
        S.prop('tall_plant', 0.6, 0.6, 0, 'p1'); S.prop('plant', 9.4, 3.6, 0, 'p2', size=1.0)
        S.exit(4.2, -0.6, 5.8, 0.25, 'street', 'tower_door', 'Leave the office'); S.spot('spawn', 5.0, 0.8); S.spot('mydesk', 8.6, 5.5)
    return office_scene('office_cowork', 'Coworking space, Ballston Tower', 10, 8, 'oak', [(2.6, 2.2), (2.6, 3.6), (2.6, 5.0), (5.4, 2.2), (5.4, 3.6), (5.4, 5.0)], extra)

@scene
def office_suite():
    def extra(S):
        S.prop('glass_wall', 9.4, 7.9, 90, 'gwall', length=4.0); S.prop('glass_wall', 11.1, 5.9, 0, 'gwall2', length=3.4)
        S.prop('desk', 11.0, 8.6, 0, 'mydesk', w=1.8, dd=0.8, laptop=True, monitors=0, color='#6b4a32', legs=BLACK)
        S.prop('office_chair', 11.0, 9.3, 0, 'mychair', solid=False)
        S.prop('bookshelf', 12.6, 8.0, 270, 'shelf', w=1.2, seed=3)
        S.prop('conf_table', 2.6, 8.4, 0, 'conf', w=2.6, dd=1.1)
        S.prop('whiteboard', 0.08, 8.0, 270, 'wb', solid=False)
        S.prop('reception', 10.6, 2.0, 0, 'reception', w=2.4)
        S.prop('printer', 12.4, 4.6, 0, 'printer')
        S.prop('tall_plant', 0.6, 0.6, 0, 'p1'); S.prop('tall_plant', 12.4, 0.6, 0, 'p2')
        S.exit(7.2, -0.6, 8.8, 0.25, 'street', 'tower_door', 'Leave the office'); S.spot('spawn', 8.0, 0.8); S.spot('mydesk', 11.0, 9.25)
    desks = [(x, y) for x in (3.0, 5.6) for y in (2.0, 3.4, 4.8)] + [(8.2, 2.0), (8.2, 3.4), (8.2, 4.8)]
    return office_scene('office_suite', 'Office suite, Ballston Tower', 13, 10, 'carpet', desks, extra)

@scene
def office_floor():
    def extra(S):
        S.prop('glass_wall', 13.4, 10.9, 90, 'gwall', length=4.2); S.prop('glass_wall', 15.6, 8.8, 0, 'gwall2', length=4.4)
        S.prop('desk', 15.6, 11.6, 0, 'mydesk', w=1.8, dd=0.8, laptop=True, color='#6b4a32', legs=BLACK)
        S.prop('office_chair', 15.6, 12.3, 0, 'mychair', solid=False)
        S.prop('sofa', 16.4, 9.6, 180, 'esofa', w=2.0, color='#2f3f5c')
        S.prop('conf_table', 3.0, 11.6, 0, 'conf', w=3.4, dd=1.2)
        S.prop('glass_wall', 5.6, 11.2, 90, 'confwall', length=3.6)
        S.prop('coffee_bar', 15.0, 4.6, 0, 'bar', w=3.0)
        S.prop('sofa', 15.0, 1.4, 180, 'sofa', w=2.4, color='#3f6f6a'); S.prop('coffee_table', 15.0, 2.6, 0, 'ct')
        S.prop('reception', 9.8, 1.6, 0, 'reception', w=2.8)
        S.prop('printer', 12.0, 6.0, 0, 'printer')
        for i, (x, y) in enumerate(((0.6, 0.6), (17.4, 0.6), (0.6, 8.6), (12.6, 12.4))): S.prop('tall_plant', x, y, 0, f'p{i}')
        S.exit(6.0, -0.6, 8.0, 0.25, 'street', 'tower_door', 'Leave the office'); S.spot('spawn', 7.0, 0.8); S.spot('mydesk', 15.6, 12.25)
    desks = [(x, y) for x in (2.4, 4.9, 7.4, 9.9) for y in (2.6, 4.0, 5.4, 6.8, 8.2)]
    return office_scene('office_floor', 'Corporate floor, Ballston Tower', 18, 13, 'carpet_blue', desks, extra)

@scene
def office_hq():
    def extra(S):
        S.prop('glass_wall', 17.4, 12.9, 90, 'gwall', length=4.2); S.prop('glass_wall', 19.6, 10.8, 0, 'gwall2', length=4.4)
        S.prop('desk', 19.6, 13.6, 0, 'mydesk', w=2.0, dd=0.9, laptop=True, color='#4a3324', legs=BLACK)
        S.prop('office_chair', 19.6, 14.3, 0, 'mychair', solid=False)
        S.prop('sofa', 20.4, 11.6, 180, 'esofa', w=2.0, color='#2f3f5c'); S.prop('bookshelf', 21.6, 13.0, 270, 'shelf', w=1.4, seed=5)
        S.prop('conf_table', 3.4, 13.4, 0, 'conf', w=4.2, dd=1.3)
        S.prop('glass_wall', 6.6, 13.0, 90, 'confwall', length=3.8)
        S.prop('coffee_bar', 19.0, 6.4, 0, 'bar', w=3.4)
        S.prop('sofa', 19.0, 1.6, 180, 'sofa', w=2.6, color='#3f6f6a'); S.prop('coffee_table', 19.0, 2.8, 0, 'ct')
        S.prop('reception', 15.6, 1.6, 0, 'reception', w=3.2)
        S.prop('printer', 15.4, 8.2, 0, 'printer'); S.prop('printer', 15.4, 4.2, 0, 'printer2')
        for i, (x, y) in enumerate(((0.6, 0.6), (21.4, 0.6), (0.6, 10.8), (16.6, 14.4), (14.6, 0.6))): S.prop('tall_plant', x, y, 0, f'p{i}')
        S.exit(7.0, -0.6, 9.0, 0.25, 'street', 'tower_door', 'Leave headquarters'); S.spot('spawn', 8.0, 0.8); S.spot('mydesk', 19.6, 14.25)
    desks = [(x, y) for x in (2.4, 4.9, 7.4, 9.9, 12.4) for y in (2.8, 4.2, 5.6, 7.0, 8.4, 9.8)]
    return office_scene('office_hq', 'Headquarters', 22, 15, 'walnut', desks, extra)

# ---------------- homes: the housing ladder (studio is the apartment above) ----------------
# Each home is a furnished-by-you layout scene: only the shell is rendered (floors per room, full-height outer
# walls with windows at the back and left, cut-down partition walls with doorways, a balcony or yard), and the
# game puts catalog furniture on top. Partitions are low "walls down" stubs so nothing behind them is hidden.
HOMES = []
def home(fn): HOMES.append(fn); SCENES.append(fn); return fn

def brick(name, c1='#9a4f3a', c2='#8a4532', mortar='#cfc6b6', bw=0.22, bh=0.075):
    def build(nt, b):
        tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); comb = nt.nodes.new('ShaderNodeCombineXYZ')
        add = nt.nodes.new('ShaderNodeMath'); add.operation = 'ADD'
        nt.links.new(tc.outputs['Object'], sep.inputs[0]); nt.links.new(sep.outputs[0], add.inputs[0]); nt.links.new(sep.outputs[1], add.inputs[1])
        nt.links.new(add.outputs[0], comb.inputs[0]); nt.links.new(sep.outputs[2], comb.inputs[1])
        mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / bw, 1 / bh, 1); nt.links.new(comb.outputs[0], mp.inputs[0])
        br = nt.nodes.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value = 1; br.offset = 0.5; br.inputs['Mortar Size'].default_value = 0.06
        br.inputs['Color1'].default_value = (*srgb_to_lin(c1), 1); br.inputs['Color2'].default_value = (*srgb_to_lin(c2), 1); br.inputs['Mortar'].default_value = (*srgb_to_lin(mortar), 1)
        br.inputs['Bias'].default_value = 0.1; br.inputs['Brick Width'].default_value = 1; br.inputs['Row Height'].default_value = 1
        nt.links.new(mp.outputs[0], br.inputs['Vector']); nt.links.new(br.outputs['Color'], b.inputs['Base Color'])
        b.inputs['Roughness'].default_value = 0.85
    return node_mat(name, build)

def home_floor(kind):
    return {
        'deck': lambda: planks('f_deck', '#8d7a66', '#7e6c59', 0.14, 2.0, 0.7), 'grass': lambda: noisy('f_grass', '#5f8a47', 0.16, 25, 0.95),
        'pavers': lambda: tiles('f_pav', '#b9ab95', '#ad9f88', 0.45, 0.012, 0.85), 'stone': lambda: tiles('f_stone', '#d8d1c3', '#cdc5b5', 0.8, 0.008, 0.6),
        'herring': lambda: planks('f_her', '#b98a5c', '#a97c51', 0.12, 0.6), 'bath': lambda: tiles('f_bath', '#eef0f0', '#e4e7e8', 0.3, 0.006, 0.25),
        'carpet_warm': lambda: noisy('f_carpw', '#b5aa98', 0.06, 140, 0.97), 'kitchen': lambda: tiles('f_kit', '#d9d4ca', '#cbc4b7', 0.45, 0.006, 0.3),
    }.get(kind) or (lambda: floor_mat(kind))

class Home(Scene):
    def __init__(s, sid, name, w, d, floor, wall_color='#e9e4da', wall_h=2.75):
        super().__init__(sid, name, w, d, floor, wall_color, wall_h)
        s.zones = []      # (x0, y0, x1, y1, floor kind): rooms with their own floor
        s.parts = []      # cut-down partition walls (x0, y0, x1, y1): axis-aligned center lines
        s.outer = []      # full outer wall runs: (axis 'back'|'left', a, b, height, material kind, windows [(a, b, sill, top)])
        s.rails = []      # glass balcony rails (x0, y0, x1, y1)
        s.extras = []     # callables that add baked decor (pools, hedges)
        s.thresh = []
    def zone(s, x0, y0, x1, y1, kind): s.zones.append((x0, y0, x1, y1, kind))
    def wall(s, x0, y0, x1, y1, gaps=()):
        # a straight partition with doorway gaps [(a, b)] measured along it
        horiz = abs(y1 - y0) < 1e-6; a0, a1 = (x0, x1) if horiz else (y0, y1); cur = a0
        for g0, g1 in sorted(gaps) + [(a1, a1)]:
            if g0 - cur > 0.02:
                seg = (cur, y0, g0, y0) if horiz else (x0, cur, x0, g0); s.parts.append(seg)
                t = 0.07
                s.block(*((seg[0], y0 - t, seg[2], y0 + t) if horiz else (x0 - t, seg[1], x0 + t, seg[3])))
            if g1 > g0: s.thresh.append((x0, y0, g0, g1, horiz))
            cur = g1
    def run(s, axis, a, b, h=None, kind='wall', wins=()): s.outer.append((axis, a, b, h or s.wall_h, kind, list(wins)))
    def rail(s, x0, y0, x1, y1): s.rails.append((x0, y0, x1, y1))

LOW = 0.42  # partition stub height
def home_doors(S):
    # doorway gaps as floor rects (kept clear when the game unpacks your furniture after a move)
    return [[round(g0, 2), round(y0 - 0.6, 2), round(g1, 2), round(y0 + 0.6, 2)] if hz else [round(x0 - 0.6, 2), round(g0, 2), round(x0 + 0.6, 2), round(g1, 2)] for x0, y0, g0, g1, hz in S.thresh]
def home_shell(S):
    wall_m = mat('wall' + S.wall_color, S.wall_color, 0.85); cap = mat('wallcap', '#33404f', 0.6); base = mat('baseboard', '#f4f2ed', 0.4)
    trim = mat('trim', '#f2efe8', 0.4); t = 0.14
    box('floor', (S.w, S.d, 0.1), (S.w / 2, S.d / 2, -0.1), home_floor(S.floor)(), 0.0)
    box('plinth', (S.w + 0.13, S.d + 0.13, 0.3), (S.w / 2 - 0.065, S.d / 2 + 0.065, -0.4), mat('plinth', '#2a3340', 0.6), 0.0)
    for i, (x0, y0, x1, y1, k) in enumerate(S.zones):
        box('zone', (x1 - x0, y1 - y0, 0.012), ((x0 + x1) / 2, (y0 + y1) / 2, -0.004 + i * 0.0004), home_floor(k)(), 0.0)
    mats = {'wall': wall_m, 'brick': brick('brickw'), 'garden': brick('brickg', '#8e5a45', '#7f4f3c', '#bfb5a3')}
    for axis, a, b, H, kind, wins in S.outer:
        wm = mats[kind]; cur = a; segs = []
        for wa, wb, sill, top in sorted(wins):
            segs += [(cur, wa, 0, H), (wa, wb, 0, sill), (wa, wb, top, H)]; cur = wb
            mid, ln = (wa + wb) / 2, wb - wa
            if axis == 'back':
                box('glass', (ln, 0.03, top - sill), (mid, S.d + t / 2, sill), glass(), 0.0)
                for k in range(1, max(2, int(ln / 1.1) + 1)):
                    box('mull', (0.05, t + 0.02, top - sill), (wa + ln * k / max(2, int(ln / 1.1) + 1), S.d + t / 2, sill), trim, 0.005)
                box('sill', (ln + 0.1, t + 0.1, 0.04), (mid, S.d + t / 2 - 0.03, sill - 0.04), trim, 0.008)
                box('head', (ln + 0.1, t + 0.04, 0.06), (mid, S.d + t / 2, top), trim, 0.005)
            else:
                box('glass', (0.03, ln, top - sill), (-t / 2, mid, sill), glass(), 0.0)
                for k in range(1, max(2, int(ln / 1.1) + 1)):
                    box('mull', (t + 0.02, 0.05, top - sill), (-t / 2, wa + ln * k / max(2, int(ln / 1.1) + 1), sill), trim, 0.005)
                box('sill', (t + 0.1, ln + 0.1, 0.04), (-t / 2 + 0.03, mid, sill - 0.04), trim, 0.008)
                box('head', (t + 0.04, ln + 0.1, 0.06), (-t / 2, mid, top), trim, 0.005)
        segs.append((cur, b, 0, H))
        for sa, sb, z0, z1 in segs:
            if sb - sa < 1e-3 or z1 - z0 < 1e-3: continue
            ext = t if (axis == 'back' and sb >= S.w - 1e-6) else 0
            if axis == 'back': box('wall', (sb - sa + ext, t, z1 - z0), ((sa + sb + ext) / 2, S.d + t / 2, z0), wm, 0.0)
            else: box('wall', (t, sb - sa, z1 - z0), (-t / 2, (sa + sb) / 2, z0), wm, 0.0)
        if kind == 'wall':
            if axis == 'back': box('bb', (b - a, 0.02, 0.1), ((a + b) / 2, S.d - 0.01, 0), base, 0.0)
            else: box('bb', (0.02, b - a, 0.1), (0.01, (a + b) / 2, 0), base, 0.0)
        if axis == 'back': box('cap', (b - a + (t if b >= S.w - 1e-6 else 0), t, 0.03), ((a + b) / 2, S.d + t / 2, H), cap, 0.0)
        else: box('cap', (t, b - a, 0.03), (-t / 2, (a + b) / 2, H), cap, 0.0)
    ch = min([r[3] for r in S.outer if (r[0] == 'back' and r[1] < 1e-6) or (r[0] == 'left' and r[2] >= S.d - 1e-6)] or [S.wall_h])
    box('corner', (t, t, ch), (-t / 2, S.d + t / 2, 0), wall_m, 0.0)
    box('cornercap', (t, t, 0.03), (-t / 2, S.d + t / 2, ch), cap, 0.0)
    pt = 0.12
    for x0, y0, x1, y1 in S.parts:
        if abs(y1 - y0) < 1e-6:
            box('part', (x1 - x0, pt, LOW), ((x0 + x1) / 2, y0, 0), wall_m, 0.0); box('pcap', (x1 - x0, pt, 0.025), ((x0 + x1) / 2, y0, LOW), cap, 0.0)
        else:
            box('part', (pt, y1 - y0, LOW), (x0, (y0 + y1) / 2, 0), wall_m, 0.0); box('pcap', (pt, y1 - y0, 0.025), (x0, (y0 + y1) / 2, LOW), cap, 0.0)
    thr = mat('thresh', '#6b4f38', 0.45)
    for x0, y0, g0, g1, horiz in S.thresh:
        if horiz: box('thr', (g1 - g0, pt + 0.02, 0.012), ((g0 + g1) / 2, y0, 0), thr, 0.002)
        else: box('thr', (pt + 0.02, g1 - g0, 0.012), (x0, (g0 + g1) / 2, 0), thr, 0.002)
    rail_m = mat('railsteel', '#3b4148', 0.35, 0.7)
    for x0, y0, x1, y1 in S.rails:
        horiz = abs(y1 - y0) < 1e-6; ln = (x1 - x0) if horiz else (y1 - y0)
        if horiz:
            box('rglass', (ln, 0.025, 0.95), ((x0 + x1) / 2, y0, 0.08), glass(), 0.0); box('rtop', (ln, 0.06, 0.05), ((x0 + x1) / 2, y0, 1.03), rail_m, 0.01)
            for k in range(int(ln / 1.5) + 2): box('rpost', (0.05, 0.05, 1.05), (x0 + min(ln, k * 1.5), y0, 0), rail_m, 0.005)
        else:
            box('rglass', (0.025, ln, 0.95), (x0, (y0 + y1) / 2, 0.08), glass(), 0.0); box('rtop', (0.06, ln, 0.05), (x0, (y0 + y1) / 2, 1.03), rail_m, 0.01)
            for k in range(int(ln / 1.5) + 2): box('rpost', (0.05, 0.05, 1.05), (x0, y0 + min(ln, k * 1.5), 0), rail_m, 0.005)
    # the front door: a mat and a dark frame line at the cut edge
    for e in S.exits:
        x0, _, x1, _ = e['rect']
        box('doormat', (x1 - x0 - 0.1, 0.6, 0.015), ((x0 + x1) / 2, 0.38, 0), noisy('doormat', '#4a4038', 0.1, 120, 0.95), 0.004)
        box('sillst', (x1 - x0 + 0.1, 0.16, 0.02), ((x0 + x1) / 2, 0.0, 0), mat('stonesill', '#9a948a', 0.5), 0.003)
    for fn in S.extras: fn()

def soft_crown(r, loc, material, seed):
    import bmesh
    rnd = random.Random(seed)
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1)
    for v in bm.verts:
        k = 1 + 0.09 * math.sin(v.co.x * 7 + seed) * math.cos(v.co.y * 6 - seed) + rnd.uniform(-0.03, 0.03)
        v.co.x *= r[0] * k; v.co.y *= r[1] * k; v.co.z *= r[2] * k
    me = bpy.data.meshes.new('crown'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('crown', me); bpy.context.scene.collection.objects.link(ob); ob.location = loc
    me.materials.append(material)
    for f in me.polygons: f.use_smooth = True
    return ob
LEAFM = lambda n, c: noisy(n, c, 0.22, 14, 0.9)
def shrub(x, y, r=0.45, seed=1, flower=None):
    rnd = random.Random(seed)
    for i in range(3):
        a = rnd.uniform(0, 6.28); k = rnd.uniform(0.7, 1.0)
        soft_crown((r * k, r * k, r * 0.85 * k), (x + math.cos(a) * r * 0.4, y + math.sin(a) * r * 0.4, r * 0.75), LEAFM('hedge', '#47703c') if i else LEAFM('hedge2', '#55803f'), seed * 5 + i)
    if flower:
        for i in range(5): ellipsoid('fl', (0.05, 0.05, 0.04), (x + rnd.uniform(-r, r) * 0.7, y + rnd.uniform(-r, r) * 0.7, r * 1.35), mat('flw' + flower, flower, 0.6))

def yard_tree(x, y, h=3.6, seed=3):
    cyl('trunk', 0.09, h * 0.55, (x, y, 0), mat('bark', '#5a4535', 0.9), r2=0.06)
    soft_crown((1.05, 1.05, 1.0), (x, y, h * 0.8), LEAFM('tf2', '#4f7a47'), seed)
    soft_crown((0.7, 0.7, 0.65), (x + 0.45, y - 0.3, h * 0.66), LEAFM('tf1', '#5d8a50'), seed + 7)

@home
def home_1bed():
    S = Home('home_1bed', 'One-bedroom, The Corcoran', 10, 7, 'oak', '#e8e2d6')
    S.zone(0, 3.7, 2.9, 7, 'kitchen'); S.zone(6.5, 3.0, 10, 7, 'carpet_warm'); S.zone(6.5, 0, 10, 3.0, 'bath')
    S.wall(6.5, 0, 6.5, 7, gaps=[(1.0, 1.95), (4.6, 5.6)]); S.wall(6.5, 3.0, 10, 3.0)
    S.run('left', 0, 7, wins=[(1.0, 3.0, 0.8, 2.35)]); S.run('back', 0, 10, wins=[(3.3, 5.7, 0.8, 2.35), (7.4, 9.4, 0.8, 2.35)])
    S.exit(3.6, -0.6, 4.8, 0.25, 'street', 'apartment_door', 'Leave for the street')
    S.spot('spawn', 4.2, 0.8); S.spot('sleep', 8.0, 4.3)
    return S

@home
def home_condo():
    S = Home('home_condo', 'Two-bedroom condo, Wharf Residences', 13, 9, 'herring', '#ebe7df', 2.85)
    S.zone(0, 0, 3.4, 5.5, 'stone'); S.zone(0, 5.5, 4.0, 9, 'carpet_warm'); S.zone(4.0, 5.5, 6.5, 9, 'bath'); S.zone(6.5, 5.5, 11, 9, 'carpet_warm'); S.zone(11, 0, 13, 9, 'deck')
    S.wall(0, 5.5, 11, 5.5, gaps=[(2.5, 3.45), (4.8, 5.7), (7.3, 8.3)]); S.wall(4.0, 5.5, 4.0, 9); S.wall(6.5, 5.5, 6.5, 9)
    S.wall(11, 0, 11, 9, gaps=[(1.4, 3.4), (6.6, 7.6)])
    S.run('left', 0, 9, wins=[(3.7, 5.2, 0.35, 2.6), (6.2, 8.4, 0.35, 2.6)])
    S.run('back', 0, 11, wins=[(0.5, 3.5, 0.25, 2.6), (7.1, 10.5, 0.25, 2.6)])
    S.run('back', 11, 13, h=0.08, kind='wall'); S.rail(11.05, 8.98, 13, 8.98)
    S.rail(13.0, 0.0, 13.0, 9.0)
    S.exit(5.0, -0.6, 6.2, 0.25, 'street', 'apartment_door', 'Leave for the street')
    S.spot('spawn', 5.6, 0.8); S.spot('sleep', 8.8, 6.3)
    return S

@home
def home_row():
    S = Home('home_row', 'Capitol Hill rowhouse', 9, 14, 'walnut', '#ece6da', 2.9)
    S.zone(0, 6, 4.5, 10.5, 'kitchen'); S.zone(5.5, 0, 9, 2.4, 'bath'); S.zone(5.5, 2.4, 9, 6, 'carpet_warm'); S.zone(0, 10.5, 9, 14, 'pavers'); S.zone(0.15, 13.05, 9, 14, 'grass')
    S.wall(0, 6, 9, 6, gaps=[(1.8, 3.5), (6.4, 7.3)]); S.wall(5.5, 0, 5.5, 6, gaps=[(0.7, 1.6), (4.4, 5.3)]); S.wall(5.5, 2.4, 9, 2.4)
    S.wall(0, 10.5, 9, 10.5, gaps=[(5.4, 6.9)])
    S.run('left', 0, 10.5, kind='brick'); S.run('left', 10.5, 14, h=1.9, kind='garden'); S.run('back', 0, 9, h=1.9, kind='garden')
    S.block(0, 13.0, 9, 14)
    def yard():
        for i, x in enumerate((0.7, 2.0, 3.4, 6.2, 7.6)): shrub(x, 13.5, 0.42, i + 1, '#d9a8b8' if i % 2 else None)
        yard_tree(8.3, 13.3, 3.4, 5)
    S.extras.append(yard)
    S.exit(1.0, -0.6, 2.2, 0.25, 'street', 'apartment_door', 'Leave for the street')
    S.spot('spawn', 1.6, 0.8); S.spot('sleep', 7.2, 3.3)
    return S

@home
def home_house():
    S = Home('home_house', 'House in Kalorama', 18, 14, 'oak', '#ece8df', 3.0)
    S.zone(0, 8.5, 5.5, 14, 'marble'); S.zone(0, 0, 4.5, 3.5, 'rubber'); S.zone(0, 3.5, 4.5, 8.5, 'walnut'); S.zone(9.5, 8.5, 14, 14, 'carpet_warm')
    S.zone(12, 8.5, 14, 11, 'bath'); S.zone(11, 4.5, 14, 8.5, 'carpet_warm'); S.zone(14, 0, 18, 6.5, 'stone'); S.zone(14, 6.5, 18, 14, 'grass')
    S.wall(0, 8.5, 14, 8.5, gaps=[(6.0, 9.0), (9.9, 10.8)]); S.wall(9.5, 8.5, 9.5, 14)
    S.wall(12, 8.5, 12, 11, gaps=[(9.35, 10.3)]); S.wall(12, 11, 14, 11)
    S.wall(4.5, 0, 4.5, 8.5, gaps=[(1.4, 2.4), (5.4, 6.4)]); S.wall(0, 3.5, 4.5, 3.5)
    S.wall(11, 4.5, 11, 8.5); S.wall(11, 4.5, 14, 4.5, gaps=[(12.0, 12.9)])
    S.wall(14, 0, 14, 14, gaps=[(1.2, 2.9), (12.0, 13.1)])
    S.run('left', 0, 14, wins=[(0.6, 2.9, 0.8, 2.5), (4.3, 7.7, 0.8, 2.5), (9.4, 12.6, 0.8, 2.5)])
    S.run('back', 0, 14, wins=[(5.9, 9.1, 0.4, 2.55), (10.3, 13.5, 0.8, 2.5)])
    S.run('back', 14, 18, h=1.6, kind='garden')
    S.block(15.0, 8.0, 17.4, 12.4); S.block(14, 13.2, 18, 14)
    def yard():
        stone = mat('coping', '#d9d3c6', 0.5)
        box('pool', (2.4, 4.4, 0.02), (16.2, 10.2, 0.0), mat('poolw', '#4f9fbf', 0.04, emit=('#8fd0e6', 0.18)), 0.0)
        for (sx, sy, lx, ly) in ((16.2, 7.95, 2.7, 0.15), (16.2, 12.45, 2.7, 0.15), (14.9, 10.2, 0.15, 4.65), (17.5, 10.2, 0.15, 4.65)):
            box('coping', (lx, ly, 0.06), (sx, sy, 0.0), stone, 0.01)
        for i, x in enumerate((14.6, 15.6, 16.6, 17.5)): shrub(x, 13.55, 0.42, i + 11, '#e8d27a' if i % 2 else None)
        for i, y in enumerate((7.2, 8.6, 10.0, 11.4)): shrub(17.6, y, 0.34, i + 21, '#f0f0f0' if i % 2 else None)
    S.extras.append(yard); S.block(17.2, 6.8, 18, 12.0)
    S.exit(6.6, -0.6, 8.0, 0.25, 'street', 'apartment_door', 'Leave for the street')
    S.spot('spawn', 7.3, 0.8); S.spot('sleep', 11.2, 12.2)
    return S

# ---- decor builders (flat things baked into backgrounds) ----
@prop_builder
def rug(w=2, dd=1.5, color='#5f7586'):
    return [box('rug', (w, dd, 0.015), (0, 0, 0), noisy('rug' + color, color, 0.1, 90, 0.95), 0.004)]
@prop_builder
def mat_(w=3, dd=2):
    return [box('mat', (w, dd, 0.02), (0, 0, 0), mat('gmat', '#3d434c', 0.9), 0.005)]
PROPS['mat'] = lambda w=3, dd=2: [box('mat', (w, dd, 0.02), (0, 0, 0), mat('gmat', '#3a4f6a', 0.9), 0.005)]
@prop_builder
def runner(w=1.4, dd=6, color='#7a2230'):
    return [box('runner', (w, dd, 0.012), (0, 0, 0), noisy('run' + color, color, 0.08, 90, 0.95), 0.003)]
@prop_builder
def mirror(length=5.0):
    return [box('mirror', (0.03, length, 1.8), (0, 0, 0.4), mat('mir', '#cfd9e0', 0.02, 1.0), 0.0), box('mirf', (0.05, length + 0.06, 0.05), (0.01, 0, 2.2), DARKSTEEL(), 0.0)]
@prop_builder
def menuboard():
    o = [box('mb', (2.4, 0.05, 1.0), (0, 0, 1.6), mat('chalk', '#1f2a27', 0.8), 0.01), box('mbf', (2.5, 0.06, 1.1), (0, 0.01, 1.55), WOOD(), 0.01)]
    o.append(text('mbt', 'DAILY GRIND', 0.16, (0, -0.04, 2.3), WHITE(), rot=(R(90), 0, 0)))
    for i in range(4): o.append(box('line', (0.9, 0.01, 0.03), (-0.55 + (i % 2) * 1.1, -0.03, 1.75 + (i // 2) * 0.25), mat('chalkl', '#e6e0d0', 0.8), 0.002))
    return o
@prop_builder
def seal_wall():
    g = mat('gold', '#c9a23a', 0.3, 0.6)
    o = [cyl('sealbg', 0.75, 0.04, (0, -0.02, 2.2), mat('navys', '#22345a', 0.5), rot=(R(90), 0, 0), verts=48), cyl('sealring', 0.8, 0.03, (0, 0.0, 2.2), g, rot=(R(90), 0, 0), verts=48)]
    o.append(ellipsoid('eagle', (0.3, 0.03, 0.22), (0, -0.07, 2.2), g))
    o.append(text('fc', 'FEDERAL CENTER', 0.2, (0, -0.03, 1.1), mat('navys', '#22345a', 0.5), rot=(R(90), 0, 0)))
    return o

# ---- exterior: the street ----
def facade(x0, x1, depth, height, color, name, door_x, kind):
    """A building along the back of the street; front face at y = y_front."""
    yf = 12.0
    wall = mat('fac' + color, color, 0.75)
    trim = mat('trim' + color, shade(color, 0.75) if kind != 'glass' else '#2c3e4f', 0.6)
    b = box('bld_' + name, (x1 - x0, depth, height), ((x0 + x1) / 2, yf + depth / 2, 0), wall, 0.02)
    box('roofcap', (x1 - x0 + 0.1, depth + 0.1, 0.25), ((x0 + x1) / 2, yf + depth / 2, height), trim, 0.02)
    # windows grid on the front
    floors = int((height - 1.0) // 3.2)
    win = glass() if kind == 'glass' else mat('win', '#2b3d50', 0.08, emit=('#9ec3d9', 0.12))
    if kind == 'glass':
        for i in range(int((x1 - x0) / 1.2)):
            box('mullv', (0.06, 0.06, height - 0.4), (x0 + 0.6 + i * 1.2, yf - 0.03, 0.2), trim, 0.005)
        box('curtain', (x1 - x0 - 0.2, 0.04, height - 4.0), ((x0 + x1) / 2, yf - 0.02, 3.6), glass(), 0.0)
        for f in range(int(height / 3.6)): box('band', (x1 - x0 - 0.2, 0.08, 0.12), ((x0 + x1) / 2, yf - 0.05, 3.6 + f * 3.6), trim, 0.005)
    else:
        n = max(2, int((x1 - x0) / 1.6))
        for f in range(1, floors + 1):
            z = 1.0 + f * 3.0 if kind != 'civic' else 2.0 + f * 3.0
            if z + 1.6 > height - 0.4: break
            for i in range(n):
                x = x0 + (i + 0.5) * (x1 - x0) / n
                box('w', (0.9, 0.06, 1.5), (x, yf - 0.02, z), win, 0.01)
                box('wsill', (1.05, 0.14, 0.08), (x, yf - 0.06, z - 0.08), trim, 0.01)
    # storefront and door
    if kind == 'store':
        box('storewin', (x1 - x0 - 1.6, 0.05, 2.0), ((x0 + x1) / 2, yf - 0.03, 0.5), win, 0.0)
        box('awning', (x1 - x0 - 0.6, 1.2, 0.08), ((x0 + x1) / 2, yf - 0.6, 2.8), mat('awn' + name, '#2f6b4f' if 'Coffee' in name else '#c9a23a', 0.6), 0.02, rot=(R(-12), 0, 0))
    if kind == 'civic':
        for i in range(6):
            cyl('col', 0.28, 6.0, (x0 + 1.0 + i * (x1 - x0 - 2.0) / 5, yf - 1.2, 0.6), mat('marblec', '#efebe2', 0.4))
        box('steps', (x1 - x0 - 0.6, 2.2, 0.6), ((x0 + x1) / 2, yf - 1.2, 0), mat('marblec', '#efebe2', 0.4), 0.02)
        box('pediment', (x1 - x0 - 0.2, 2.6, 1.0), ((x0 + x1) / 2, yf - 1.2, 6.6), mat('marblec', '#efebe2', 0.4), 0.02)
    door = mat('door', '#2c3138', 0.4)
    box('door', (1.4, 0.08, 2.4), (door_x, yf - 0.04, 0.0 if kind != 'civic' else 0.6), glass() if kind in ('glass', 'store') else door, 0.01)
    box('doorframe', (1.6, 0.12, 2.55), (door_x, yf - 0.02, 0.0 if kind != 'civic' else 0.6), trim, 0.01)
    sign_mat = mat('sign', '#f4f1ea', 0.4, emit=('#fff7e0', 0.3))
    sy = 3.3 if kind != 'civic' else 7.8
    text('sign_' + name, name.upper(), 0.38 if kind != 'civic' else 0.5, ((x0 + x1) / 2, yf - (0.08 if kind != 'civic' else 2.55), sy), sign_mat if kind != 'civic' else mat('navys', '#22345a', 0.5))

def street_extra():
    S = STREET
    ground = mat('grass', '#6f8f58', 0.9)
    box('ground', (S.w + 8, S.d + 8, 0.1), (S.w / 2, S.d / 2, -0.1), ground, 0.0)
    box('road', (S.w + 8, 5.0, 0.02), (S.w / 2, 6.5, -0.01), noisy('asphalt', '#4a4d52', 0.06, 40, 0.9), 0.0)
    for i in range(int((S.w + 8) / 3)): box('lane', (1.6, 0.12, 0.005), (-4 + i * 3, 6.5, 0.012), mat('paint', '#e9e4d2', 0.6), 0.0)
    walk = tiles('f_walk', '#cfc9bd', '#c6bfb2', 1.0, 0.012, 0.8)
    box('walk_n', (S.w + 8, 3.0, 0.14), (S.w / 2, 10.5, 0), walk, 0.02)
    box('walk_s', (S.w + 8, 2.0, 0.14), (S.w / 2, 3.0, 0), walk, 0.02)
    for i in range(6): box('xwalk', (0.5, 4.6, 0.006), (22.6 + i * 0.8, 6.5, 0.014), mat('paint', '#e9e4d2', 0.6), 0.0)
    box('plaza', (12, 4, 0.1), (24, 13.9, 0), tiles('f_plaza', '#d8d2c4', '#cfc8b8', 1.2, 0.01, 0.8), 0.0) if False else None
    facade(0.0, 7.0, 7.0, 13.0, '#a85f45', 'The Ellington', 3.5, 'brick')
    facade(7.6, 13.6, 6.0, 7.0, '#3c424b', 'Iron District Gym', 10.6, 'store')
    facade(14.2, 19.4, 5.0, 6.5, '#e5d7bc', 'Daily Grind Coffee', 16.8, 'store')
    facade(20.0, 28.4, 8.0, 9.5, '#ece7dc', 'Federal Center', 24.2, 'civic')
    facade(29.0, 36.0, 7.0, 19.0, '#8fb0c4', 'Ballston Tower', 32.5, 'glass')

@scene
def office_penthouse():
    """Top floor of a downtown tower: 68 x 46 m, glass on two sides, about ten times the headquarters floor."""
    S = Scene('office_penthouse', 'Penthouse headquarters', 68, 46, 'marble', '#e9e6df', 3.8)
    for i in range(45): S.window('back', 0.5 + i * 1.5, 0.5 + i * 1.5 + 1.42, 0.12, 3.62)
    for i in range(30): S.window('left', 0.5 + i * 1.5, 0.5 + i * 1.5 + 1.42, 0.12, 3.62)
    S.block(27.0, 18.0, 41.0, 30.0)
    S.exit(31.0, 17.1, 37.0, 17.95, 'street', 'tower_door', 'Take the elevator down')
    S.spot('spawn', 34.0, 16.2)
    return S

STREET = None
@scene
def street():
    global STREET
    S = Scene('street', 'Clarendon Boulevard', 36, 12, 'concrete', exterior=True); STREET = S
    S.sky = 19.5; S.wall_h = 0
    for i, (x, y) in enumerate(((2.0, 9.6), (9.0, 9.6), (19.6, 9.6), (28.8, 9.6), (35.0, 9.6), (5.5, 2.6), (14.0, 2.6), (27.5, 2.6))):
        S.prop('tree', x, y, 0, f'tree{i}', h=4.0 + (i % 3) * 0.5, seed=i)
    for i, x in enumerate((6.0, 17.6, 31.0)): S.prop('lamp', x, 9.3, 0, f'lamp{i}')
    S.prop('bench', 12.0, 10.9, 180, 'bench1'); S.prop('bench', 27.0, 10.9, 180, 'bench2')
    S.prop('bus_stop', 15.6, 3.0, 180, 'busstop')
    S.prop('car', 4.0, 5.2, 90, 'car1', color='#a33b32'); S.prop('car', 31.0, 7.8, 270, 'car2', color='#2f4a6b'); S.prop('car', 9.5, 7.8, 270, 'car3', color='#d9d6cf')
    S.prop('planter', 22.0, 2.6, 0, 'planter1', w=2.4); S.prop('fountain', 33.0, 2.6, 0, 'fountain')
    S.exit(2.8, 11.4, 4.2, 12.3, 'apartment', 'spawn', 'Go home to The Ellington')
    S.exit(9.9, 11.4, 11.3, 12.3, 'gym', 'spawn', 'Enter Iron District Gym')
    S.exit(16.1, 11.4, 17.5, 12.3, 'coffee', 'spawn', 'Enter Daily Grind Coffee')
    S.exit(23.4, 10.2, 25.0, 11.2, 'agency', 'spawn', 'Enter the Federal Center')
    S.exit(31.8, 11.4, 33.2, 12.3, 'office', 'spawn', 'Enter Ballston Tower')
    S.spot('apartment_door', 3.5, 11.0, 'sw'); S.spot('gym_door', 10.6, 11.0, 'sw'); S.spot('coffee_door', 16.8, 11.0, 'sw'); S.spot('agency_door', 24.2, 9.8, 'sw'); S.spot('tower_door', 32.5, 11.0, 'sw')
    S.block(-1, 12.0, 37, 20); S.block(20.0, 10.6, 28.4, 12.0)
    S.block(-1, 4.0, 37, 9.0)   # the road: cross only at the crosswalk
    S.blocks[-1] = [-1, 4.05, 22.3, 8.95]; S.block(27.4, 4.05, 37, 8.95)
    return S

if __name__ == '__main__':
    meta = {}
    if os.path.exists(f'{OUT}/scenes.json'): meta = json.load(open(f'{OUT}/scenes.json'))
    for fn in SCENES:
        if ONLY and fn.__name__ not in ONLY: continue
        S = fn()
        info = build_and_render(S, street_extra if S.id == 'street' else None)
        if info is None: print('bare/empty done', S.id, flush=True); continue
        meta[S.id] = info
        json.dump(meta, open(f'{OUT}/scenes.json', 'w'))
        print('scene done', S.id, flush=True)
