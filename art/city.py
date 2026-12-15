# Builds the D.C. city map art in Blender: one sprite per building model (with its own baked
# ground shadow, via a shadow catcher) and 16-direction tintable car sheets.
# Writes <out>/b_<id>.webp, <out>/car_<id>.webp and <out>/city.json.
# Run: /opt/bpyenv/bin/python city.py --out /tmp/city [--only id,id] [--fast]
import bpy, bmesh, math, os, sys, json, random, time
sys.path.insert(0, os.path.dirname(__file__))
from common import *
from mathutils import Vector
import numpy as np
from PIL import Image

OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else '/tmp/city'
ONLY = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
FAST = '--fast' in sys.argv
NIGHT = '--night' in sys.argv   # night pass: same framing, moonlight, most windows lit; written as b_<id>_n.webp
os.makedirs(OUT, exist_ok=True)
TMP = OUT + '/_tmp'; os.makedirs(TMP, exist_ok=True)
BPPM = 20     # building pixels per meter (the map's 1x zoom)
CPPM = 40     # cars are rendered at 2x and drawn at half size
R = math.radians
SUN_AZ, SUN_EL = -20, 50

def lin(h): return srgb_to_lin(h)

# ---------- materials ----------
def node_mat(name, build):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; build(nt, b); return m

def facade_mat(name, wall, glass='#2c3e52', floor_h=3.6, bay=2.6, win_frac=0.62, lit=0.10, rough=0.75, base_h=0.0):
    if NIGHT: lit = min(0.34, lit * 1.5 + 0.1)
    """Walls with a window grid from a brick texture on (x + y, z): bricks are windows, mortar is wall."""
    def build(nt, b):
        tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs[0])
        add = nt.nodes.new('ShaderNodeMath'); add.operation = 'ADD'; nt.links.new(sep.outputs[0], add.inputs[0]); nt.links.new(sep.outputs[1], add.inputs[1])
        zz = nt.nodes.new('ShaderNodeMath'); zz.operation = 'SUBTRACT'; nt.links.new(sep.outputs[2], zz.inputs[0]); zz.inputs[1].default_value = base_h
        com = nt.nodes.new('ShaderNodeCombineXYZ')
        sx = nt.nodes.new('ShaderNodeMath'); sx.operation = 'DIVIDE'; nt.links.new(add.outputs[0], sx.inputs[0]); sx.inputs[1].default_value = bay
        sz = nt.nodes.new('ShaderNodeMath'); sz.operation = 'DIVIDE'; nt.links.new(zz.outputs[0], sz.inputs[0]); sz.inputs[1].default_value = floor_h
        nt.links.new(sx.outputs[0], com.inputs[0]); nt.links.new(sz.outputs[0], com.inputs[1])
        br = nt.nodes.new('ShaderNodeTexBrick'); br.offset = 0.0; br.squash = 1.0
        br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = 1; br.inputs['Row Height'].default_value = 1
        br.inputs['Mortar Size'].default_value = (1 - win_frac) / 2; br.inputs['Mortar Smooth'].default_value = 0.02
        nt.links.new(com.outputs[0], br.inputs['Vector'])
        # window glass varies per pane, a few lit
        nz = nt.nodes.new('ShaderNodeTexWhiteNoise'); nz.noise_dimensions = '2D'
        fl = nt.nodes.new('ShaderNodeVectorMath'); fl.operation = 'FLOOR'; nt.links.new(com.outputs[0], fl.inputs[0]); nt.links.new(fl.outputs[0], nz.inputs['Vector'])
        g1 = nt.nodes.new('ShaderNodeMix'); g1.data_type = 'RGBA'
        g1.inputs[6].default_value = (*lin(glass), 1); g1.inputs[7].default_value = (*lin(shade(glass, 1.6)), 1)
        nt.links.new(nz.outputs['Value'], g1.inputs['Factor'])
        cm = nt.nodes.new('ShaderNodeMix'); cm.data_type = 'RGBA'
        nt.links.new(br.outputs['Fac'], cm.inputs['Factor']); nt.links.new(g1.outputs[2], cm.inputs[6]); cm.inputs[7].default_value = (*lin(wall), 1)
        # light variation on the wall
        n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 0.4; nt.links.new(tc.outputs['Object'], n2.inputs['Vector'])
        mm = nt.nodes.new('ShaderNodeMix'); mm.data_type = 'RGBA'; mm.blend_type = 'MULTIPLY'; mm.inputs['Factor'].default_value = 0.12
        nt.links.new(cm.outputs[2], mm.inputs[6]); nt.links.new(n2.outputs['Color'], mm.inputs[7]); nt.links.new(mm.outputs[2], b.inputs['Base Color'])
        rg = nt.nodes.new('ShaderNodeMapRange'); rg.inputs['To Min'].default_value = 0.12; rg.inputs['To Max'].default_value = rough
        nt.links.new(br.outputs['Fac'], rg.inputs['Value']); nt.links.new(rg.outputs['Result'], b.inputs['Roughness'])
        # a few windows glow warm
        gt = nt.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = 1 - lit; nt.links.new(nz.outputs['Value'], gt.inputs[0])
        inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; nt.links.new(br.outputs['Fac'], inv.inputs[1])
        mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; nt.links.new(gt.outputs[0], mu.inputs[0]); nt.links.new(inv.outputs[0], mu.inputs[1])
        b.inputs['Emission Color'].default_value = (*lin('#ffb35c' if NIGHT else '#ffe2a8'), 1)
        st = nt.nodes.new('ShaderNodeMath'); st.operation = 'MULTIPLY'; st.inputs[1].default_value = 2.2 if NIGHT else 1.0
        nt.links.new(mu.outputs[0], st.inputs[0]); nt.links.new(st.outputs[0], b.inputs['Emission Strength'])
    return node_mat(name, build)

def curtain_mat(name, glass, mull='#c9d2da', floor_h=3.8, bay=1.6):
    """Glass curtain wall: reflective glass with thin mullions."""
    return facade_mat(name, mull, glass, floor_h, bay, win_frac=0.9, lit=0.05, rough=0.4)

def noisy(name, c, amt=0.12, scale=6, rough=0.85):
    def build(nt, b):
        tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale
        nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = amt
        mx.inputs[6].default_value = (*lin(c), 1); nt.links.new(nz.outputs['Color'], mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
        b.inputs['Roughness'].default_value = rough
    return node_mat(name, build)

def shade(h, k):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) for i in (0, 2, 4)]
    return '#' + ''.join(f'{max(0, min(255, int(v * k))):02x}' for v in c)

STONE = lambda: noisy('stone', '#e8e1d2', 0.1, 3, 0.7)
ROOF = lambda: noisy('roof', '#8d9399', 0.15, 2, 0.9)
DARK = lambda: mat('dark', '#2a2f36', 0.5)
METAL = lambda: mat('metal', '#a9b1ba', 0.35, 0.8)

# ---------- building parts ----------
def roof_stuff(w, d, z, seed=0, n=3):
    rnd = random.Random(seed)
    box('parapet_n', (w, 0.4, 1.0), (0, d / 2 - 0.2, z), ROOF(), 0.02); box('parapet_s', (w, 0.4, 1.0), (0, -d / 2 + 0.2, z), ROOF(), 0.02)
    box('parapet_e', (0.4, d, 1.0), (w / 2 - 0.2, 0, z), ROOF(), 0.02); box('parapet_w', (0.4, d, 1.0), (-w / 2 + 0.2, 0, z), ROOF(), 0.02)
    for i in range(n):
        bw, bd = rnd.uniform(2.5, 6), rnd.uniform(2.5, 5)
        box('hvac', (bw, bd, rnd.uniform(1.4, 2.6)), (rnd.uniform(-w / 2 + bw, w / 2 - bw), rnd.uniform(-d / 2 + bd, d / 2 - bd), z), METAL(), 0.08)

def block(w, d, h, m, z=0.0, cap='#8d9399', bevel=0.05):
    box('mass', (w, d, h), (0, 0, z), m, bevel)
    box('cap', (w + 0.3, d + 0.3, 0.5), (0, 0, z + h), noisy('cap' + cap, cap, 0.1, 2, 0.8), 0.04)

def storefront(w, d, h=4.5, color='#1e2a35', awning=None):
    box('store', (w + 0.05, d + 0.05, h), (0, 0, 0), facade_mat('storefront' + color, shade(color, 0.6), '#3b5268', 4.5, 3.2, 0.8, 0.35, 0.3), 0.02)
    if awning:
        for (sx, sy, ln, rot) in ((0, -d / 2 - 0.9, w * 0.8, 0), (w / 2 + 0.9, 0, d * 0.8, 90)):
            box('awn', (ln, 1.8, 0.12), (sx, sy, h - 1.0), mat('awn' + awning, awning, 0.6), 0.02, rot=(0, 0, R(rot)))

def office(w, d, h, wall, glass='#2c3e52', seed=0, base=True):
    if base: storefront(w, d, 5.0, '#1e2630')
    block(w, d, h - (5.0 if base else 0), facade_mat('off' + wall + glass, wall, glass, 3.6, 2.4), z=5.0 if base else 0)
    roof_stuff(w, d, h + 0.5, seed)

def tower(w, d, h, glass, seed=0, setback=True):
    storefront(w, d, 6.0, '#1b2128')
    m = curtain_mat('tw' + glass, glass)
    if setback:
        h1 = h * 0.7
        block(w, d, h1 - 6, m, z=6)
        box('mass2', (w * 0.72, d * 0.72, h - h1), (0, 0, h1 + 0.5), m, 0.05)
        box('cap2', (w * 0.72 + 0.3, d * 0.72 + 0.3, 0.6), (0, 0, h + 0.5), ROOF(), 0.04)
        roof_stuff(w * 0.72, d * 0.72, h + 1.1, seed, 2)
    else:
        block(w, d, h - 6, m, z=6); roof_stuff(w, d, h + 0.5, seed)
    # crown fins
    for i in range(6): box('fin', (0.3, 0.3, 3), (-w * 0.3 + i * w * 0.12, -d * 0.36 if setback else -d / 2 + 0.2, h + 0.6), METAL(), 0.02)

def rowhouses(w, d, seed=0):
    rnd = random.Random(seed); n = 6; cw = w / n
    cols = ['#a35a46', '#c9b79c', '#6f7e8a', '#b86b4b', '#e2d6bf', '#7a4a3a', '#5f7a6a', '#d1a57a']
    for i in range(n):
        c = cols[rnd.randrange(len(cols))]; hh = rnd.uniform(10, 14)
        x = -w / 2 + cw * (i + 0.5)
        box('rh', (cw - 0.1, d, hh), (x, 0, 0), facade_mat('rh' + c, c, '#2b3440', 3.4, cw / 2.0, 0.5, 0.15), 0.03)
        box('rhc', (cw + 0.1, d + 0.4, 0.5), (x, 0, hh), mat('cor' + c, shade(c, 0.7), 0.6), 0.02)
        box('stoop', (1.6, 1.6, 1.0), (x, -d / 2 - 0.8, 0), STONE(), 0.02)
        box('roofr', (cw - 0.3, d - 0.4, 0.3), (x, 0, hh), ROOF(), 0.02)

def civic(w, d, h, cols=10, wall='#ece6d8'):
    s = noisy('marble' + wall, wall, 0.08, 2, 0.55)
    box('podium', (w + 2, d + 2, 2.2), (0, 0, 0), s, 0.05)
    box('body', (w, d, h - 2.2), (0, 0, 2.2), facade_mat('civ' + wall, wall, '#2d3a48', 4.2, 3.0, 0.42, 0.05, 0.6), 0.05)
    box('entab', (w + 1.0, d + 1.0, 1.6), (0, 0, h), s, 0.05)
    box('roofc', (w - 1, d - 1, 1.4), (0, 0, h + 1.6), mat('copper', '#6f8f85', 0.6), 0.05)
    # portico on the camera-facing (-y) side
    pw = w * 0.5
    box('pstep', (pw + 4, 5, 2.2), (0, -d / 2 - 2.5, 0), s, 0.04)
    for i in range(cols):
        x = -pw / 2 + i * pw / (cols - 1)
        cyl('col', 0.55, h - 3.6, (x, -d / 2 - 3.2, 2.2), s, verts=20)
    box('pent', (pw + 2, 5, 1.6), (0, -d / 2 - 2.6, h - 1.4), s, 0.04)

def brutalist(w, d, h, wall='#bdb7ab'):
    c = noisy('conc' + wall, wall, 0.12, 4, 0.9)
    box('piloti', (w - 4, d - 4, 5), (0, 0, 0), facade_mat('lobby', '#3a3f45', '#41586b', 5, 4, 0.85, 0.3, 0.3), 0.02)
    box('body', (w, d, h - 5), (0, 0, 5), facade_mat('brut' + wall, wall, '#26313b', 3.6, 1.8, 0.45, 0.06, 0.9), 0.05)
    for i in range(8): box('fin', (0.8, 1.2, h - 5), (-w / 2 + 2 + i * (w - 4) / 7, -d / 2 - 0.5, 5), c, 0.02)
    roof_stuff(w, d, h + 0.5, 3, 4)

def apartments(w, d, h, wall='#d8d2c6', accent='#3b4a5a'):
    storefront(w, d, 4.5, '#262b31', awning='#2f6b4f')
    block(w, d, h - 4.5, facade_mat('apt' + wall, wall, '#2f3d4b', 3.2, 3.0, 0.55, 0.2), z=4.5)
    for f in range(int((h - 6) / 3.2)):
        z = 6 + f * 3.2
        for i in range(4):
            box('balc', (3.4, 1.2, 0.18), (-w / 2 + 4 + i * (w - 8) / 3, -d / 2 - 0.6, z), mat('balc' + accent, accent, 0.5), 0.02)
            box('balcg', (3.4, 0.06, 1.0), (-w / 2 + 4 + i * (w - 8) / 3, -d / 2 - 1.18, z + 0.18), mat('bglass', '#9fb6c4', 0.1, alpha=0.5), 0.0)
    roof_stuff(w, d, h + 0.5, 7, 2)

def garage(w, d, levels=4):
    c = noisy('gar', '#b9b4aa', 0.1, 3, 0.9)
    for i in range(levels + 1):
        box('deck', (w, d, 0.6), (0, 0, i * 3.2), c, 0.03)
        if i < levels:
            for x in (-w / 2 + 1, -w / 6, w / 6, w / 2 - 1):
                for y in (-d / 2 + 1, 0, d / 2 - 1): box('pier', (0.8, 0.8, 2.6), (x, y, i * 3.2 + 0.6), c, 0.02)
    box('ramp', (6, d - 4, 0.4), (w / 2 - 4, 0, levels * 3.2 + 0.6), DARK(), 0.02)
    for i in range(10): box('pcar', (2, 4.5, 1.3), (-w / 2 + 3 + (i % 5) * 5, -d / 4 + (i // 5) * 9, levels * 3.2 + 0.6), mat('pc%d' % (i % 4), ['#a33b32', '#d9d6cf', '#2f4a6b', '#32363b'][i % 4], 0.3, 0.4), 0.3)

def hotel(w, d, h):
    storefront(w, d, 6, '#2a2420', awning='#7a2230')
    block(w, d * 0.7, h - 6, facade_mat('hotel', '#e3d2b6', '#33404d', 3.2, 2.2, 0.5, 0.25), z=6)
    box('canopy', (10, 4, 0.4), (0, -d / 2 - 2, 4.5), mat('gold', '#c9a23a', 0.4, 0.6), 0.05)
    roof_stuff(w, d * 0.7, h + 0.5, 11, 2)

def retail(w, d):
    storefront(w, d, 7, '#22282e', awning='#8a3a22')
    box('roofret', (w + 0.2, d + 0.2, 0.6), (0, 0, 7), ROOF(), 0.04)
    roof_stuff(w, d, 7.6, 5, 4)

def capitol(w=110, d=56):
    s = noisy('capm', '#f2eee6', 0.06, 2, 0.5)
    box('terrace', (w + 20, d + 24, 3), (0, 0, 0), noisy('terr', '#e4ddcf', 0.08, 2, 0.7), 0.05)
    for sx in (-1, 1):
        box('wing', (w * 0.36, d, 18), (sx * w * 0.32, 0, 3), facade_mat('capw', '#f2eee6', '#2b3846', 5, 3.2, 0.36, 0.02, 0.5), 0.05)
        box('wingc', (w * 0.36 + 1, d + 1, 1.4), (sx * w * 0.32, 0, 21), s, 0.05)
        for i in range(8): cyl('wc', 0.6, 13, (sx * w * 0.32 - w * 0.15 + i * w * 0.3 / 7, -d / 2 - 1.5, 4.5), s, verts=16)
    box('center', (w * 0.3, d * 1.1, 22), (0, 0, 3), facade_mat('capc', '#f2eee6', '#2b3846', 5, 3.2, 0.36, 0.02, 0.5), 0.05)
    for i in range(10): cyl('cc', 0.7, 16, (-w * 0.12 + i * w * 0.24 / 9, -d * 0.55 - 2, 5), s, verts=16)
    box('ccap', (w * 0.3, 6, 2), (0, -d * 0.55 - 2, 21), s, 0.05)
    # dome: drum, colonnade, dome, lantern
    cyl('drum', 16, 8, (0, 0, 25), s, verts=64)
    for i in range(36):
        a = i / 36 * 2 * math.pi; cyl('dcol', 0.5, 9, (math.cos(a) * 17.5, math.sin(a) * 17.5, 33), s, verts=10)
    cyl('drum2', 15, 6, (0, 0, 42), s, verts=64)
    ellipsoid('dome', (15, 15, 15), (0, 0, 48), s, subdiv=4)
    cyl('lantern', 3, 7, (0, 0, 61), s, verts=24)
    ellipsoid('lantern_top', (3, 3, 2.4), (0, 0, 68), s, subdiv=2)
    cyl('statue', 0.8, 5, (0, 0, 69.5), mat('bronze', '#5a4a36', 0.4, 0.7), verts=8)

def obelisk():
    s = noisy('obm', '#efe9dc', 0.05, 1, 0.5)
    box('mound', (40, 40, 1.4), (0, 0, 0), mat('grassm', '#6f8f58', 0.9), 2.0)
    for i in range(16):
        a = i / 16 * 2 * math.pi
        cyl('pole', 0.12, 9, (math.cos(a) * 14, math.sin(a) * 14, 1.4), METAL(), verts=6)
        box('flag', (0.05, 1.8, 1.1), (math.cos(a) * 14, math.sin(a) * 14 + 0.9, 8.6), mat('flagc', '#b22234', 0.6), 0.0)
    bm = bmesh.new(); H = 92; b0, b1 = 8.5, 5.6
    vs = [bm.verts.new((sx * b0 / 2, sy * b0 / 2, 0)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [bm.verts.new((sx * b1 / 2, sy * b1 / 2, H)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    tip = bm.verts.new((0, 0, H + 7))
    for i in range(4):
        j = (i + 1) % 4; bm.faces.new((vs[i], vs[j], vs[4 + j], vs[4 + i])); bm.faces.new((vs[4 + i], vs[4 + j], tip))
    me = bpy.data.meshes.new('ob'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('obelisk', me); link(ob); ob.data.materials.append(s); ob.location = (0, 0, 1.4)

def pentagon(r=70, ring=22, h=22):
    s = noisy('pent', '#d9d3c4', 0.08, 2, 0.75)
    def ringmesh(name, ro, ri, z0, z1, wall, top):
        """A pentagonal ring built face by face (no booleans): outer and inner walls plus a flat top."""
        bm = bmesh.new(); ang = [math.radians(18 + 72 * k) for k in range(5)]
        P = lambda rad, z: [bm.verts.new((rad * math.cos(a), rad * math.sin(a), z)) for a in ang]
        ob_, ot, ib, it = P(ro, z0), P(ro, z1), P(ri, z0), P(ri, z1)
        for k in range(5):
            n = (k + 1) % 5
            f = bm.faces.new((ob_[k], ob_[n], ot[n], ot[k])); f.material_index = 0
            f = bm.faces.new((ib[n], ib[k], it[k], it[n])); f.material_index = 0
            f = bm.faces.new((ot[k], ot[n], it[n], it[k])); f.material_index = 1
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me); link(ob)
        ob.data.materials.append(wall); ob.data.materials.append(top); return ob
    def disc(name, rad, z, m):
        bm = bmesh.new(); vs = [bm.verts.new((rad * math.cos(math.radians(18 + 72 * k)), rad * math.sin(math.radians(18 + 72 * k)), z)) for k in range(5)]
        bm.faces.new(vs); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me); link(ob); ob.data.materials.append(m); return ob
    fac = facade_mat('pentf', '#d9d3c4', '#2b3644', 3.6, 2.0, 0.5, 0.04, 0.8)
    ringmesh('pent', r, r - ring, 0, h, fac, s)
    for k in (0.33, 0.66):
        rr = r - ring * k; ringmesh('roofline', rr, rr - 1.2, h, h + 1.2, ROOF(), ROOF())
    disc('court', r - ring + 0.01, 0.05, mat('grassp', '#6f8f58', 0.9))
    disc('lot', r + 26, -0.1, noisy('lotp', '#585c62', 0.08, 4, 0.9))

def terminal():
    # airport terminal: long low glass hall with a curved roof band and a control tower
    glass = facade_mat('term', '#d7dde3', '#3b5a78', 4.0, 3.2, 0.8, 0.15, 0.4)
    box('hall', (32, 20, 8), (0, 2, 0), glass, 0.05)
    box('roofband', (34, 22, 1.2), (0, 2, 8), mat('termroof', '#e9ecef', 0.5), 0.3)
    box('canopy', (30, 5, 0.4), (0, -10.5, 5), mat('canp', '#cfd5db', 0.5), 0.05)
    for x in (-12, -4, 4, 12): box('col', (0.5, 0.5, 5), (x, -12.5, 0), mat('colp', '#9aa3ab', 0.5), 0.02)
    box('towerbase', (4, 4, 22), (12, 8, 0), mat('twr', '#e3e6e9', 0.6), 0.1)
    box('cab', (7, 7, 3.6), (12, 8, 22), facade_mat('cab', '#cfd5db', '#22384e', 3.6, 1.2, 0.9, 0.3, 0.3), 0.2)
    box('cabroof', (8, 8, 0.6), (12, 8, 25.6), mat('cabr', '#555c63', 0.5), 0.1)
    box('curb', (34, 3, 0.25), (0, -14, 0), mat('curbp', '#bfb8a8', 0.9), 0.02)

def clubhouse():
    box('ch', (26, 16, 6), (0, 0, 0), facade_mat('club', '#efe7d6', '#3a4c5c', 3.0, 2.4, 0.6, 0.2), 0.05)
    box('chroof', (29, 19, 0.6), (0, 0, 6), mat('slate', '#3c4650', 0.7), 0.05)
    box('chroof2', (20, 10, 2.2), (0, 0, 6.6), mat('slate', '#3c4650', 0.7), 0.4)
    box('porch', (18, 5, 0.5), (0, -10, 0), WOOD_(), 0.02)
    for i in range(6): cyl('pc', 0.3, 5.5, (-8 + i * 3.2, -12.2, 0.5), mat('white', '#f4f1ea', 0.5), verts=12)
    for i, x in enumerate((-16, 16)): ellipsoid('shrub', (3, 3, 2), (x, -9, 1), mat('shrub', '#3f6f3a', 0.8))

def WOOD_(): return mat('woodd', '#8a6a4a', 0.6)

def pavilion():
    box('deck', (52, 28, 1.0), (0, 0, 0), WOOD_(), 0.03)
    box('hall', (34, 16, 7), (0, 2, 1), facade_mat('pav', '#2b3137', '#5a7387', 7, 3.0, 0.92, 0.6, 0.3), 0.05)
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    me = bpy.data.meshes.new('canopy'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('canopy', me); link(ob); ob.data.materials.append(mat('canw', '#f2efe8', 0.5)); ob.scale = (46, 24, 0.5); ob.location = (0, 0, 9.5); ob.rotation_euler = (R(4), 0, 0)
    for x in (-21, 21):
        for y in (-10, 10): cyl('post', 0.4, 8.5, (x, y, 1), DARK(), verts=10)
    for i in range(14): cyl('string', 0.12, 0.12, (-20 + i * 3.1, -11, 8.6), mat('bulb', '#fff2c4', 0.3, emit=('#ffd98a', 3)), verts=6)

def tree(h=9, seed=1, kind='round'):
    rnd = random.Random(seed)
    cyl('trunk', 0.35, h * 0.45, (0, 0, 0), mat('bark', '#4a3a2c', 0.9), verts=8)
    leaf = noisy('leaf%d' % (seed % 3), ['#4f7d3f', '#5b8a45', '#3f6b39'][seed % 3], 0.25, 1.5, 0.85)
    if kind == 'round':
        for i in range(5):
            ellipsoid('cr', (h * 0.32 * rnd.uniform(0.8, 1.1),) * 2 + (h * 0.28,), (rnd.uniform(-1, 1), rnd.uniform(-1, 1), h * 0.62 + rnd.uniform(-0.6, 1.0)), leaf, subdiv=2)
    else:
        for i in range(4): cyl('cone', h * (0.3 - i * 0.06), h * 0.3, (0, 0, h * 0.25 + i * h * 0.18), leaf, verts=10, r2=0.2)

def gov_tower(w, d, h, wall):
    """A plain federal office block (agency HQs outside the Triangle)."""
    storefront(w, d, 5, '#2b2f35')
    block(w, d, h - 5, facade_mat('gov' + wall, wall, '#2f3c49', 3.8, 2.2, 0.45, 0.05, 0.8), z=5)
    box('flagpole', (0.2, 0.2, 10), (0, -d / 2 - 3, 0), METAL(), 0.0); box('flag', (0.05, 2.6, 1.6), (0, -d / 2 - 1.7, 8.2), mat('flagc', '#b22234', 0.6), 0.0)
    roof_stuff(w, d, h + 0.5, 13, 3)

BUILDINGS = {
    # id: (builder, footprint w, d) -- footprints are the lot the sprite stands on, centred at the origin
    'tower_blue':   (lambda: tower(34, 34, 78, '#3f6f96', 1), 36, 36),
    'tower_teal':   (lambda: tower(34, 34, 62, '#3f7f7c', 2), 36, 36),
    'tower_dark':   (lambda: tower(34, 34, 70, '#2e3a48', 3, setback=False), 36, 36),
    'office_stone': (lambda: office(34, 34, 38, '#ddd3c0', seed=4), 36, 36),
    'office_brick': (lambda: office(34, 34, 28, '#9a5a46', '#2a3542', seed=5), 36, 36),
    'office_gray':  (lambda: office(34, 34, 34, '#9aa3ab', '#30404e', seed=6), 36, 36),
    'rowhouses':    (lambda: rowhouses(34, 14, 7), 36, 36),
    'apartments':   (lambda: apartments(34, 30, 32), 36, 36),
    'hotel':        (lambda: hotel(34, 34, 42), 36, 36),
    'retail':       (lambda: retail(34, 30), 36, 36),
    'garage':       (lambda: garage(34, 34, 4), 36, 36),
    'civic':        (lambda: civic(70, 32, 24), 72, 36),
    'civic_wide':   (lambda: civic(70, 32, 30, 14, '#e6dcc8'), 72, 36),
    'brutalist':    (lambda: brutalist(70, 32, 30), 72, 36),
    'gov_tower':    (lambda: gov_tower(34, 34, 40, '#cfc7b6'), 36, 36),
    'capitol':      (capitol, 150, 90),
    'obelisk':      (obelisk, 40, 40),
    'pentagon':     (pentagon, 190, 190),
    'clubhouse':    (clubhouse, 36, 36),
    'terminal':     (terminal, 36, 36),
    'pavilion':     (pavilion, 72, 36),
    'tree_a':       (lambda: tree(9, 1), 4, 4),
    'tree_b':       (lambda: tree(11, 2), 4, 4),
    'tree_c':       (lambda: tree(8, 3, 'cone'), 4, 4),
}

# ---------- regional styles: every city gets its own skyline ----------

def prism(name, w, d, h, loc, material, hip=0.0):
    """A gable (hip=0) or hipped roof: ridge along x, eaves at z=0, peak at z=h."""
    bm = bmesh.new(); hw, hd = w / 2, d / 2; r = hw - min(hw, hd) * hip
    v = [bm.verts.new(c) for c in ((-hw, -hd, 0), (hw, -hd, 0), (hw, hd, 0), (-hw, hd, 0), (-r, 0, h), (r, 0, h))]
    for f in ((0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (0, 3, 2, 1)): bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); link(ob); ob.location = loc; me.materials.append(material)
    return ob
def palm(h=12, seed=1):
    rnd = random.Random(seed)
    bark = noisy('palmbark', '#8a7558', 0.2, 6, 0.9)
    lean = rnd.uniform(-0.25, 0.25)
    for i in range(8):   # a gently curved trunk out of short tapered segments
        t = i / 8; cyl('pt', 0.32 - 0.1 * t, h / 8 + 0.05, (math.sin(t * 1.6) * lean * h * 0.3, 0, i * h / 8), bark, verts=8, r2=0.3 - 0.1 * t)
    top = (math.sin(1.6) * lean * h * 0.3, 0, h)
    frond = mat('frond%d' % (seed % 2), ['#4c7a33', '#5a8a3a'][seed % 2], 0.7)
    for k in range(9):
        a = k * 40 + rnd.uniform(-8, 8)
        box('frond', (4.6, 0.9, 0.08), (top[0] + math.cos(R(a)) * 2.1, top[1] + math.sin(R(a)) * 2.1, top[2] - 0.5), frond, 0.0, rot=(R(rnd.uniform(-10, 10)), R(22), R(a)))
    ellipsoid('coco', (0.6, 0.6, 0.5), top, mat('coco', '#5a4630', 0.8), subdiv=1)

def pine(h=14, seed=1):
    cyl('trunk', 0.35, h * 0.3, (0, 0, 0), mat('bark', '#4a3a2c', 0.9), verts=8)
    leaf = noisy('pine%d' % (seed % 2), ['#2f5a3c', '#3a6646'][seed % 2], 0.25, 1.5, 0.85)
    for i in range(5): cyl('cone', h * (0.24 - i * 0.04), h * 0.26, (0, 0, h * 0.18 + i * h * 0.15), leaf, verts=10, r2=0.15)

def deco_tower(w, d, h, wall='#d8cdb4', seed=0):
    """New York art deco: stacked setbacks to a spire."""
    storefront(w, d, 7, '#1d1a17', awning='#2b3a4a')
    m = facade_mat('deco' + wall, wall, '#26303a', 3.4, 1.6, 0.42, 0.12, 0.7)
    tiers = [(1.0, 0.45), (0.8, 0.25), (0.6, 0.15), (0.42, 0.1)]
    z = 7
    for f, hf in tiers:
        hh = (h - 7) * hf
        box('tier', (w * f, d * f, hh), (0, 0, z), m, 0.05)
        box('tcap', (w * f + 0.4, d * f + 0.4, 0.6), (0, 0, z + hh), STONE(), 0.03)
        z += hh + 0.6
    cyl('spire', 1.4, 18, (0, 0, z), METAL(), verts=12, r2=0.1)

def brownstones(w, d, seed=0):
    rnd = random.Random(seed); n = 5; cw = w / n
    for i in range(n):
        c = ['#6a4636', '#7b5240', '#5c3e31', '#8a6450'][rnd.randrange(4)]; hh = rnd.uniform(15, 19)
        x = -w / 2 + cw * (i + 0.5)
        box('bs', (cw - 0.1, d, hh), (x, 0, 0), facade_mat('bs' + c, c, '#222a33', 3.6, cw / 2.2, 0.5, 0.15), 0.03)
        box('bsc', (cw + 0.2, d + 0.6, 0.8), (x, 0, hh), mat('corn' + c, shade(c, 0.6), 0.6), 0.02)
        box('stoop', (2.0, 3.2, 1.8), (x, -d / 2 - 1.6, 0), mat('bstone', '#5a4032', 0.8), 0.02)
        box('roofb', (cw - 0.4, d - 0.6, 0.3), (x, 0, hh), ROOF(), 0.02)

def stucco(w, d, h, wall='#efe3cf', roof='#b5603f', seed=0):
    """Southern California: stucco walls, clay tile roofs, arcades."""
    tile = noisy('tile' + roof, roof, 0.18, 8, 0.8)
    box('body', (w, d, h), (0, 0, 0), facade_mat('stc' + wall, wall, '#2f3a44', 3.6, 3.2, 0.38, 0.08, 0.9), 0.05)
    # hipped tile roof out of two sloped slabs and a ridge
    box('eave', (w + 1.4, d + 1.4, 0.4), (0, 0, h), tile, 0.03)
    prism('tileroof', w + 1.2, d + 1.2, 5.5, (0, 0, h + 0.4), tile, hip=0.8)
    for i in range(6): box('arch', (0.9, 1.2, 4.5), (-w / 2 + 3 + i * (w - 6) / 5, -d / 2 - 0.6, 0), mat('arc' + wall, shade(wall, 0.9), 0.9), 0.04)
    box('arcroof', (w, 2.4, 0.4), (0, -d / 2 - 1.2, 4.5), tile, 0.02)

def deco_hotel(w, d, h, wall='#f3d9d2', trim='#3fa6a0'):
    """Miami Beach art deco: pastel, rounded corner, racing stripes, a vertical fin."""
    storefront(w, d, 5, '#203038', awning=trim)
    m = facade_mat('mdeco' + wall, wall, '#2c4652', 3.2, 2.6, 0.5, 0.1, 0.7)
    box('body', (w, d, h - 5), (0, 0, 5), m, 0.4)
    for z in range(8, int(h), 4): box('stripe', (w + 0.3, d + 0.3, 0.35), (0, 0, z), mat('trim' + trim, trim, 0.5), 0.15)
    box('fin', (1.2, 2.0, h - 2), (-w / 2 + 6, -d / 2 - 1.0, 5), mat('finw', '#fbf6ee', 0.6), 0.1)
    box('finc', (1.6, 2.4, 6), (-w / 2 + 6, -d / 2 - 1.0, h + 1), mat('trim' + trim, trim, 0.5), 0.1)
    box('capm', (w + 0.6, d + 0.6, 1.0), (0, 0, h), mat('capw', '#fbf6ee', 0.6), 0.2)
    roof_stuff(w, d, h + 1, 9, 2)

def glass_mid(w, d, h, glass='#4d6b78', seed=0):
    """Seattle / tech campus: low glass box with wood fins and a green roof."""
    box('body', (w, d, h), (0, 0, 0), curtain_mat('gm' + glass, glass, '#5b4a3a', 3.8, 1.4), 0.05)
    for i in range(14): box('wfin', (0.35, 0.8, h - 1), (-w / 2 + 1 + i * (w - 2) / 13, -d / 2 - 0.4, 0.5), mat('cedar', '#8a6040', 0.7), 0.02)
    box('green', (w - 2, d - 2, 0.6), (0, 0, h), noisy('sedum', '#6e8f4a', 0.3, 4, 0.9), 0.04)

def casino_tower(w=34, d=34, h=90):
    gold = curtain_mat('goldglass', '#b08a3a', '#e0c070', 3.6, 1.6)
    box('podium', (w + 2, d + 2, 9), (0, 0, 0), facade_mat('cpod', '#3a2a40', '#c79a3a', 4.5, 3, 0.7, 0.6, 0.3), 0.1)
    for k, (dx, dy, hh) in enumerate(((-6, 4, h), (6, 4, h * 0.85), (0, -7, h * 0.92))):
        cyl('wing', 7.5, hh - 9, (dx, dy, 9), gold, verts=24)
        cyl('crown', 7.8, 1.2, (dx, dy, hh), mat('crw', '#f2d98a', 0.3, 0.8, emit=('#f2c75a', 1.5)), verts=24)
    box('marquee', (20, 1.2, 4), (0, -d / 2 - 1.5, 6), mat('marq', '#ffcf5a', 0.3, emit=('#ffb830', 3)), 0.1)

def obs_tower():
    """An observation tower with a saucer top (Seattle's skyline marker)."""
    w = mat('obsw', '#ece9e2', 0.4, 0.3)
    for k in range(3):
        a = R(k * 120)
        cyl('leg', 0.9, 82, (math.cos(a) * 3, math.sin(a) * 3, 0), w, verts=10, r2=0.7)
    cyl('core', 1.4, 84, (0, 0, 0), w, verts=12)
    cyl('saucer', 12, 2.2, (0, 0, 84), mat('obsr', '#d6a43a', 0.4, 0.5), verts=40, r2=7)
    cyl('deck', 8, 3.5, (0, 0, 86.2), curtain_mat('obsg', '#3c5a70', '#cfd6dc', 3.5, 1.2), verts=40)
    cyl('lid', 8.6, 1, (0, 0, 89.7), w, verts=40, r2=3)
    cyl('needle', 0.4, 14, (0, 0, 90.7), METAL(), verts=8, r2=0.05)

def rocket():
    """A moon rocket standing on its pad (Huntsville's park landmark)."""
    wt = mat('rkw', '#f2f2ee', 0.4); bk = mat('rkb', '#1e1e22', 0.5)
    box('pad', (20, 20, 1.5), (0, 0, 0), noisy('padc', '#a8a49a', 0.1, 3, 0.9), 0.05)
    z = 1.5
    for (r, hh, m, r2) in ((5.0, 21, wt, 5.0), (5.0, 3, bk, 5.0), (5.0, 3, wt, 3.3), (3.3, 14, wt, 3.3), (3.3, 2.5, bk, 3.3), (3.3, 9, wt, 2.2), (2.2, 5, wt, 1.2), (0.5, 7, METAL(), 0.1)):
        cyl('stg', r, hh, (0, 0, z), m, verts=28, r2=r2); z += hh
    for k in range(4):
        a = R(45 + k * 90)
        box('finr', (0.5, 3.4, 6), (math.cos(a) * 5.5, math.sin(a) * 5.5, 1.5), bk, 0.05, rot=(0, 0, a))
    box('tower', (3, 3, z - 6), (9, 0, 1.5), mat('lut', '#c2412e', 0.6), 0.02)

def state_capitol():
    """A temple-front statehouse on a hill (Richmond)."""
    s = noisy('scm', '#f1ede4', 0.06, 2, 0.5)
    box('hill', (62, 40, 3), (0, 0, 0), noisy('lawn', '#6f8f4a', 0.25, 3, 0.9), 0.2)
    box('body', (40, 24, 16), (0, 0, 3), facade_mat('scf', '#f1ede4', '#2c3844', 4.2, 3.2, 0.35, 0.05, 0.6), 0.05)
    box('ped', (30, 6, 2.2), (0, -14.5, 3), s, 0.04)
    for i in range(6): cyl('col', 0.9, 13, (-12 + i * 4.8, -15, 5.2), s, verts=20)
    box('pedi', (30, 6, 2), (0, -14.5, 18.2), s, 0.04)
    g = prism('gable', 6, 30, 4.5, (0, -14.5, 20.2), s); g.rotation_euler = (0, 0, R(90))
    box('roofs', (40.6, 24.6, 1.6), (0, 0, 19), mat('copper2', '#6f8f85', 0.6), 0.05)

def ship_hangar(w=70, d=32):
    """Naval / air base hangar with a curved roof."""
    mt = noisy('hang', '#9aa1a6', 0.1, 4, 0.6)
    box('walls', (w, d, 8), (0, 0, 0), facade_mat('hangw', '#a7adb1', '#33404a', 4, 6, 0.2, 0.05, 0.7), 0.03)
    for i in range(10):
        t = i / 9
        box('rib', (w + 0.4, d / 9 + 0.1, 0.5), (0, -d / 2 + d * t, 8 + math.sin(t * math.pi) * 7), mt, 0.02, rot=(R((0.5 - t) * 70), 0, 0))
    box('door', (w * 0.7, 0.3, 7), (0, -d / 2 - 0.1, 0), mat('hdoor', '#5a6570', 0.5, 0.5), 0.0)
    box('star', (4, 0.1, 4), (w / 2 - 6, -d / 2 - 0.2, 4), mat('navy', '#26406b', 0.6), 0.0)

def lighthouse_pier():
    """Pier and lifeguard tower for beach landmarks."""
    wood = noisy('pierw', '#8d7458', 0.2, 6, 0.9)
    box('deck', (8, 60, 0.6), (0, 0, 3), wood, 0.02)
    for i in range(12):
        for sx in (-3.4, 3.4): cyl('pile', 0.3, 3, (sx, -28 + i * 5.1, 0), wood, verts=6)
    box('hut', (6, 6, 4), (0, 26, 3.6), mat('hutw', '#e8f1f2', 0.6), 0.05)
    box('hutr', (7, 7, 0.5), (0, 26, 7.6), mat('hutr', '#2d7d8a', 0.6), 0.05)

def marina_house():
    box('dock', (34, 10, 0.6), (0, -6, 0), noisy('dockw', '#9c8466', 0.2, 6, 0.9), 0.02)
    box('club', (20, 12, 6), (0, 8, 0), facade_mat('mcl', '#f5f2ea', '#2d4a5a', 3.4, 3.0, 0.55, 0.1, 0.6), 0.05)
    box('clubr', (22, 14, 0.6), (0, 8, 6), mat('mclr', '#26506a', 0.6), 0.05)
    for k, x in enumerate((-12, 0, 12)):
        hull = mat('hull%d' % k, ['#fbfbf8', '#e7eef2', '#f4efe6'][k], 0.3)
        box('boat', (3.4, 9, 1.6), (x, -14, -0.4), hull, 0.6)
        box('cabin', (2.4, 4, 1.4), (x, -13.5, 1.2), mat('cabg', '#2c3c48', 0.2), 0.3)
        if k == 1: cyl('mast', 0.15, 12, (x, -15, 1.2), METAL(), verts=6)

BUILDINGS.update({
    'palm_a':       (lambda: palm(12, 1), 4, 4),
    'palm_b':       (lambda: palm(15, 2), 4, 4),
    'pine_a':       (lambda: pine(14, 1), 4, 4),
    'pine_b':       (lambda: pine(18, 2), 4, 4),
    'deco_tower':   (lambda: deco_tower(34, 34, 96), 36, 36),
    'deco_tower_b': (lambda: deco_tower(34, 34, 74, '#c9c1b0'), 36, 36),
    'brownstones':  (lambda: brownstones(34, 16, 3), 36, 36),
    'stucco':       (lambda: stucco(32, 28, 9), 36, 36),
    'stucco_b':     (lambda: stucco(32, 28, 13, '#f2e9d8', '#a44f35'), 36, 36),
    'deco_pink':    (lambda: deco_hotel(32, 30, 22, '#f2bfb5'), 36, 36),
    'deco_mint':    (lambda: deco_hotel(32, 30, 18, '#bfe6d2', '#e07a5f'), 36, 36),
    'deco_yellow':  (lambda: deco_hotel(32, 30, 26, '#f6dc8e', '#3a7ca5'), 36, 36),
    'glass_mid':    (lambda: glass_mid(34, 32, 18), 36, 36),
    'glass_mid_b':  (lambda: glass_mid(34, 32, 26, '#3f5d6e'), 36, 36),
    'casino_tower': (casino_tower, 36, 36),
    'obs_tower':    (obs_tower, 36, 36),
    'rocket':       (rocket, 36, 36),
    'state_capitol':(state_capitol, 72, 36),
    'hangar':       (lambda: ship_hangar(70, 32), 72, 36),
    'pier':         (lighthouse_pier, 36, 36),
    'marina':       (marina_house, 36, 36),
})

def sun_dir():
    a, e = R(SUN_AZ), R(SUN_EL)
    return Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))

def setup_scene():
    sc = reset(); import common; common._mats.clear()
    if NIGHT:
        sun(sc, energy=0.35, az=SUN_AZ, el=SUN_EL, angle=3, color=(0.62, 0.72, 1.0))
        w = sc.world; w.node_tree.nodes['Background'].inputs[0].default_value = (0.16, 0.2, 0.34, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.35
    else:
        sun(sc, energy=3.4, az=SUN_AZ, el=SUN_EL, angle=3)
        w = sc.world; w.node_tree.nodes['Background'].inputs[0].default_value = (0.6, 0.68, 0.8, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.7
    sc.render.film_transparent = True; sc.cycles.max_bounces = 4
    return sc

def mesh_bounds():
    xs, ys, zs = [], [], []
    for o in bpy.data.objects:
        if o.type not in ('MESH', 'FONT') or o.get('catcher'): continue
        for c in o.bound_box:
            p = o.matrix_world @ Vector(c); xs.append(p.x); ys.append(p.y); zs.append(p.z)
    return min(xs), min(ys), 0.0, max(xs), max(ys), max(zs)

def render_building(bid):
    t0 = time.time()
    sc = setup_scene()
    fn, fw, fd = BUILDINGS[bid]
    fn(); bpy.context.view_layer.update()
    x0, y0, z0, x1, y1, z1 = mesh_bounds()
    # shadow catcher under it, big enough for the cast shadow
    sd = sun_dir(); L = z1 / math.tan(R(SUN_EL)); dx, dy = -sd.x / math.hypot(sd.x, sd.y) * L, -sd.y / math.hypot(sd.x, sd.y) * L
    gx0, gx1 = min(x0, x0 + dx), max(x1, x1 + dx); gy0, gy1 = min(y0, y0 + dy), max(y1, y1 + dy)
    pl = box('catcher', (gx1 - gx0 + 4, gy1 - gy0 + 4, 0.01), ((gx0 + gx1) / 2, (gy0 + gy1) / 2, -0.01), mat('cat', '#808080', 0.9), 0.0)
    pl['catcher'] = 1; pl.is_shadow_catcher = True
    bpy.context.view_layer.update()
    right = Vector((-CAM_DIR.y, CAM_DIR.x, 0)).normalized(); up = right.cross(CAM_DIR).normalized()
    pts = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (0, z1)] + [(x, y, 0) for x in (gx0, gx1) for y in (gy0, gy1)]
    us = [Vector(p).dot(right) for p in pts]; vs = [Vector(p).dot(up) for p in pts]
    pad = 1.0
    wpx = int((max(us) - min(us) + 2 * pad) * BPPM); hpx = int((max(vs) - min(vs) + 2 * pad) * BPPM)
    cu = (max(us) + min(us)) / 2; cv = (max(vs) + min(vs)) / 2
    cam = iso_camera(sc, right * cu + up * cv, wpx, hpx, BPPM)
    bpy.context.view_layer.update()
    o = project(sc, cam, (0, 0, 0))
    render(f'{TMP}/b.png', 12 if FAST else 48)
    im = Image.open(f'{TMP}/b.png').convert('RGBA')
    im.save(f'{OUT}/b_{bid}' + ('_n' if NIGHT else '') + '.webp', 'WEBP', quality=86, method=5)
    print('building', bid, im.size, round(time.time() - t0, 1), 's', flush=True)
    return dict(w=wpx, h=hpx, ox=round(o[0], 1), oy=round(o[1], 1), fw=fw, fd=fd, top=round(z1, 1))

# ---------- cars: shade + id sheets, 16 directions ----------
CAR_IDS = {'paint': 5, 'glass': 3, 'trim': 8, 'light': 2, 'tail': 7, 'sign': 9}
def car_parts(kind):
    """Returns [(object, part)] for a car of the given kind, nose toward -y, centred at the origin."""
    P = []
    def add(o, part): P.append((o, part))
    L, W, H, cab_l, cab_y, cab_h, glass_h = {
        'sedan': (4.7, 1.85, 0.72, 2.5, 0.25, 0.62, 0.48), 'suv': (4.9, 2.0, 0.95, 3.1, 0.35, 0.78, 0.6),
        'pickup': (5.6, 2.05, 0.95, 1.9, -0.55, 0.78, 0.56), 'coupe': (4.5, 1.9, 0.62, 2.0, 0.35, 0.52, 0.4),
        'hatch': (4.1, 1.8, 0.72, 2.4, 0.5, 0.66, 0.5), 'van': (5.2, 2.0, 1.0, 4.1, 0.5, 1.1, 0.6),
        'bus': (12.0, 2.55, 1.2, 11.2, 0.15, 1.6, 1.0), 'taxi': (4.8, 1.85, 0.72, 2.5, 0.25, 0.62, 0.48)}[kind]
    paint = mat('paint', '#b0b0b0', 0.25, 0.3, coat=1.0); g = mat('cglass', '#1a232c', 0.05, 0.2); trim = mat('trim', '#1b1d20', 0.6)
    def prof(name, pts, w, m, part, bev=0.06):
        bm = bmesh.new(); vs = [bm.verts.new((-w / 2, y, z)) for y, z in pts]; f = bm.faces.new(vs)
        r_ = bmesh.ops.extrude_face_region(bm, geom=[f])
        for v in [e for e in r_['geom'] if isinstance(e, bmesh.types.BMVert)]: v.co.x += w
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me); link(ob); ob.data.materials.append(m)
        bv = ob.modifiers.new('b', 'BEVEL'); bv.width = bev; bv.segments = 3; bv.limit_method = 'ANGLE'
        for pl in me.polygons: pl.use_smooth = True
        add(ob, part); return ob
    h = L / 2
    PROF = {
        'sedan': ([(-h, .36), (-h, .72), (-h + .2, .82), (-1.0, .96), (-.55, 1.0), (1.45, 1.0), (h - .15, .92), (h, .7), (h, .38)], [(-.62, .98), (-.02, 1.42), (.95, 1.42), (1.6, .98)]),
        'taxi':  ([(-h, .36), (-h, .72), (-h + .2, .82), (-1.0, .96), (-.55, 1.0), (1.45, 1.0), (h - .15, .92), (h, .7), (h, .38)], [(-.62, .98), (-.02, 1.42), (.95, 1.42), (1.6, .98)]),
        'coupe': ([(-h, .34), (-h, .62), (-1.2, .84), (-.5, .9), (1.4, .9), (h, .78), (h, .38)], [(-.55, .88), (.15, 1.24), (.75, 1.24), (1.75, .88)]),
        'hatch': ([(-h, .36), (-h, .72), (-h + .2, .82), (-.95, .98), (-.55, 1.02), (h - .1, 1.02), (h, .9), (h, .38)], [(-.6, 1.0), (0.0, 1.45), (1.6, 1.45), (h - .05, 1.0)]),
        'suv':   ([(-h, .45), (-h, .95), (-h + .3, 1.12), (-1.3, 1.22), (h - .1, 1.22), (h, 1.1), (h, .45)], [(-1.25, 1.2), (-.7, 1.82), (h - .15, 1.82), (h - .05, 1.2)]),
        'pickup':([(-h, .45), (-h, .95), (-h + .3, 1.12), (-1.5, 1.22), (h, 1.22), (h, .45)], [(-1.45, 1.2), (-.95, 1.84), (.25, 1.84), (.35, 1.2)]),
        'van':   ([(-h, .4), (-h, 1.0), (-h + .5, 1.3), (h, 1.3), (h, .4)], [(-h + .5, 1.28), (-h + 1.0, 2.25), (h - .05, 2.25), (h - .05, 1.28)]),
        'bus':   ([(-h, .45), (-h, 1.4), (h, 1.4), (h, .45)], [(-h + .05, 1.38), (-h + .2, 2.9), (h - .05, 2.9), (h - .05, 1.38)]),
    }
    body_pts, gh = PROF[kind]
    prof('body', body_pts, W, paint, 'paint', 0.1)
    prof('glass', gh, W * 0.88, g, 'glass', 0.05)
    top = max(z for _, z in gh); ys = [y for y, z in gh if z == top]
    box('roof', (W * 0.86, max(ys) - min(ys) + 0.1, 0.07), (0, (max(ys) + min(ys)) / 2, top - 0.02), paint, 0.03)
    add(bpy.data.objects['roof'], 'paint')
    if kind == 'pickup':
        add(box('bed', (W - 0.3, 2.3, 0.05), (0, 1.5, 1.0), trim, 0.0), 'trim')
    if kind in ('van', 'bus'):
        n = int(L / 1.4)
        for i in range(1, n): add(box('pillar', (W * 0.9, 0.12, 1.2 if kind == 'bus' else 0.9), (0, -h + i * L / n, 1.5 if kind == 'bus' else 1.35), paint, 0.0), 'paint')
    if kind == 'taxi': add(box('sign', (0.9, 0.3, 0.26), (0, 0.45, 1.42), mat('signm', '#f4f1ea', 0.4), 0.05), 'sign')
    if kind == 'bus': add(box('busstripe', (W + 0.02, L - 0.6, 0.25), (0, 0, 0.8), mat('stripe', '#c9a23a', 0.5), 0.02), 'tail')
    clear, H = 0.36, 0.5
    wr = 0.36 if kind not in ('suv', 'pickup', 'bus') else 0.44
    for sy in ((-L / 2 + 0.95, L / 2 - 0.95) if kind != 'bus' else (-L / 2 + 2.2, L / 2 - 2.8)):
        for sx in (-W / 2 + 0.1, W / 2 - 0.1):
            add(cyl('wheel', wr, 0.28, (sx - 0.14 * (1 if sx < 0 else -1) + (0.14 if sx < 0 else -0.14), sy, wr), trim, verts=18, rot=(0, R(90), 0)), 'trim')
            add(cyl('hub', wr * 0.55, 0.3, (sx, sy, wr), METAL(), verts=12, rot=(0, R(90), 0)), 'trim')
    for sx in (-W / 2 + 0.35, W / 2 - 0.35):
        add(box('hl', (0.42, 0.06, 0.14), (sx, -L / 2 - 0.01, clear + H - 0.2), mat('hlm', '#fff6dc', 0.2, emit=('#fff3cc', 1.0)), 0.02), 'light')
        add(box('tl', (0.42, 0.06, 0.14), (sx, L / 2 + 0.01, clear + H - 0.1), mat('tlm', '#b3221a', 0.3, emit=('#ff4433', 0.6)), 0.02), 'tail')
    add(box('grille', (W * 0.5, 0.05, 0.2), (0, -L / 2 - 0.01, clear + 0.12), trim, 0.02), 'trim')
    add(box('bumperf', (W + 0.04, 0.22, 0.18), (0, -L / 2, clear - 0.02), trim, 0.06), 'trim'); add(box('bumperr', (W + 0.04, 0.22, 0.18), (0, L / 2, clear - 0.02), trim, 0.06), 'trim')
    return P, L, W

def id_material(name, idv):
    import common
    v = common.srgb_to_lin_v(idv * 20 / 255) if hasattr(common, 'srgb_to_lin_v') else ((idv * 20 / 255) / 12.92 if idv * 20 / 255 <= 0.04045 else (((idv * 20 / 255) + 0.055) / 1.055) ** 2.4)
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (v, v, v, 1); e.inputs[1].default_value = 1
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0]); return m

def render_car(kind):
    t0 = time.time()
    sc = setup_scene()
    parts, L, W = car_parts(kind)
    root = bpy.data.objects.new('carroot', None); link(root)
    for o, p in parts:
        o.parent = root
        o['m_shade'] = o.data.materials[0].name; o['m_id'] = id_material('id_' + p + o.name, CAR_IDS[p]).name
    pl = box('catcher', (30, 30, 0.01), (0, 0, -0.01), mat('cat', '#808080', 0.9), 0.0); pl.is_shadow_catcher = True
    span = max(L, W) * 1.0 + 0.6
    fw = int(span * 0.7071 * 2 * CPPM * 0.98) // 2 * 2 + 16
    fh = int((span * 0.3536 * 2 + 2.4 * 0.866) * CPPM) // 2 * 2 + 8
    cam = iso_camera(sc, (0, 0, 0), fw, fh, CPPM)
    # put the car's ground centre at (fw/2, oy)
    oy = fh - int(span * 0.3536 * CPPM) - 6
    cam.data.shift_y = (oy - fh / 2) / max(fw, fh)
    bpy.context.view_layer.update()
    sheet = np.zeros((fh, fw * 16, 4), np.uint8)
    for i in range(16):
        root.rotation_euler.z = R(-i * 22.5)   # frame i: heading i*22.5 degrees clockwise from screen-north... see city.json 'carDirs'
        bpy.context.view_layer.update()
        layers = {}
        for mode in ('shade', 'id'):
            for o, p in parts: o.data.materials[0] = bpy.data.materials[o['m_' + mode]]
            pl.hide_render = mode == 'id'
            if mode == 'shade':
                sc.view_settings.view_transform = 'AgX'; sc.cycles.samples = 8 if FAST else 24; sc.cycles.use_denoising = True; sc.render.filter_size = 1.5
            else:
                sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.cycles.samples = 1; sc.cycles.use_denoising = False; sc.render.filter_size = 0.01
            sc.render.filepath = f'{TMP}/{mode}.png'; bpy.ops.render.render(write_still=True)
            layers[mode] = np.asarray(Image.open(f'{TMP}/{mode}.png').convert('RGBA'))
        sh, idl = layers['shade'], layers['id']
        out = np.zeros_like(sh)
        out[..., 0] = sh[..., :3].mean(-1).astype(np.uint8)
        body = idl[..., 3] > 8
        out[..., 1] = np.where(body, (np.rint(idl[..., 1] / 20) * 20), 0).astype(np.uint8)
        # shadow pixels (catcher alpha with no car id) keep id 0 and a dark shade
        out[..., 3] = sh[..., 3]
        out[~body, 0] = 0
        out[out[..., 3] < 6] = 0
        sheet[:, i * fw:(i + 1) * fw] = out
        try:
            if sc.view_settings.view_transform == 'Standard': sc.view_settings.look = 'None'
        except Exception: pass
    Image.fromarray(sheet, 'RGBA').save(f'{OUT}/car_{kind}.webp', 'WEBP', lossless=True, method=4)
    print('car', kind, fw, fh, round(time.time() - t0, 1), 's', flush=True)
    return dict(w=fw, h=fh, ox=fw // 2, oy=oy, len=L, wid=W, ppm=CPPM)

CARS = ['sedan', 'suv', 'pickup', 'coupe', 'hatch', 'van', 'bus', 'taxi']

if __name__ == '__main__':
    meta = json.load(open(f'{OUT}/city.json')) if os.path.exists(f'{OUT}/city.json') else {'ppm': BPPM, 'buildings': {}, 'cars': {}}
    meta['ppm'] = BPPM; meta['sun'] = [SUN_AZ, SUN_EL]
    for k in ([] if NIGHT else CARS):
        if ONLY and k not in ONLY: continue
        meta['cars'][k] = render_car(k); json.dump(meta, open(f'{OUT}/city.json', 'w'), indent=1)
    for k in BUILDINGS:
        if ONLY and k not in ONLY: continue
        if NIGHT and k.split('_')[0] in ('tree', 'palm', 'pine'): continue
        r = render_building(k)
        if NIGHT: meta['buildings'].setdefault(k, r)['night'] = 1
        else: meta['buildings'][k] = {**r, **({'night': 1} if meta['buildings'].get(k, {}).get('night') else {})}
        json.dump(meta, open(f'{OUT}/city.json', 'w'), indent=1)
    print('city done', flush=True)
