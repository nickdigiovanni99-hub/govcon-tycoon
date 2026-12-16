# The big build-mode furniture library: ~130 more pieces for homes and offices.
# Every builder works around the origin with its front facing -y, z up (like scenes.py).
import math, random
from mathutils import Vector
import scenes as SC
from scenes import prop_builder, group, office_chair, side_chair, desk, R, glass
from common import box, cyl, ellipsoid, text
from catmats import mirror, wood, fabric, leather, marble, metal, paint, emit, screen, ceramic, glassm, water, plain, rbox, lathe, rod, tube, prism, arc_pts, torus, leaf

BLK = lambda: paint('#1e2024', 0.45)
CHROME = lambda: metal('#d9dde2', 0.08, False)
BRASS = lambda: metal('#c9a23a', 0.25)
ALU = lambda: metal('#b9bec4', 0.32)
WALNUT = lambda: wood('#6b4a32', 0.4)
OAKW = lambda: wood('#c79b6b', 0.45)
ASH = lambda: wood('#d9bf98', 0.5)
EBONY = lambda: wood('#3a2a20', 0.35)
WHITEP = lambda: paint('#f1efea', 0.35)
LEAFA = lambda: plain('#3f7a45', 0.55)
LEAFB = lambda: plain('#2f6338', 0.55)
LEAFC = lambda: plain('#5d8f4a', 0.6)
SOIL = lambda: plain('#3a2a1e', 0.95)

def shell(w, d, h, z0, m, t=0.025):
    """An open-fronted carcass: back, sides, top and bottom, so you can see what is inside."""
    return [box('back', (w, t, h), (0, d / 2 - t / 2, z0), m, 0.004), box('top', (w, d, t), (0, 0, z0 + h - t), m, 0.004), box('bot', (w, d, t), (0, 0, z0), m, 0.004),
            box('side', (t, d, h), (-w / 2 + t / 2, 0, z0), m, 0.004), box('side', (t, d, h), (w / 2 - t / 2, 0, z0), m, 0.004)]

def drop(o, names):
    """Remove objects (and their children) whose base name is in names; returns the rest."""
    import bpy
    keep = []
    for x in o:
        if x.name.split('.')[0] in names:
            for c in list(x.children_recursive) + [x]: bpy.data.objects.remove(c, do_unlink=True)
        else: keep.append(x)
    return keep

def legs4(x, y, h, r, m, taper=0.7, verts=12, splay=0.0):
    o = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            if splay:
                o.append(rod('leg', (sx * x, sy * y, h), (sx * (x + splay), sy * (y + splay), 0), r, m, verts))
            else:
                o.append(cyl('leg', r * taper, h, (sx * x, sy * y, 0), m, verts=verts, r2=r))
    return o

def cushions(n, w, d, h, z, y, m, gap=0.02, r=0.06):
    cw = (w - gap * (n - 1)) / n
    return [rbox('cush', (cw, d, h), (-w / 2 + cw / 2 + i * (cw + gap), y, z), m, r, 4) for i in range(n)]

def pillow(loc, size, m, rot=(0, 0, 0)):
    return ellipsoid('pil', (size[0] / 2, size[1] / 2, size[2] / 2), loc, m, rot=rot)

def books(x0, x1, y, z, seed, depth=0.2, hmin=0.16, hmax=0.27, lean=True):
    random.seed(seed); o = []; x = x0
    cols = ['#7a2e2e', '#2f4a6b', '#c9a23a', '#3e6b4f', '#e8e2d6', '#4a3a5a', '#b5651d', '#1f3b4d', '#d6c7a1']
    while x < x1 - 0.04:
        bw = random.uniform(0.025, 0.06); bh = random.uniform(hmin, hmax)
        if random.random() < 0.08: x += 0.06; continue
        o.append(box('book', (bw, depth, bh), (x + bw / 2, y, z), paint(random.choice(cols), 0.6), 0.004))
        x += bw + 0.004
    return o

def plant_ball(cx, cy, z, r, seed, n=14, m=None):
    random.seed(seed); o = []
    for i in range(n):
        a = random.uniform(0, 6.283); e = random.uniform(0.2, 1.2)
        o.append(leaf('lf', r * random.uniform(0.7, 1.0), r * 0.42, (cx + math.cos(a) * r * 0.5 * math.cos(e), cy + math.sin(a) * r * 0.5 * math.cos(e), z + r * 0.5 * math.sin(e)),
                      a, -e * 0.6, m or random.choice([LEAFA(), LEAFB(), LEAFC()])))
    return o

# ============================ SEATING ============================
@prop_builder
def k_sofa(w=2.1, color='#6a7d8c', legs='wood', n=None, low=False):
    f = fabric(color); lm = WALNUT() if legs == 'wood' else BLK()
    lh = 0.14 if not low else 0.08
    o = [rbox('base', (w, 0.9, 0.26), (0, 0, lh), f, 0.05), rbox('back', (w - 0.06, 0.2, 0.42), (0, 0.33, lh + 0.24), f, 0.08)]
    for sx in (-1, 1): o.append(rbox('arm', (0.17, 0.9, 0.36), (sx * (w / 2 - 0.085), 0, lh + 0.2), f, 0.07))
    n = n or (2 if w < 2.3 else 3)
    o += cushions(n, w - 0.36, 0.66, 0.15, lh + 0.25, -0.08, f)
    o += cushions(n, w - 0.38, 0.17, 0.42, lh + 0.36, 0.2, f, r=0.08)
    o.append(rbox('pil', (0.42, 0.13, 0.4), (-(w / 2 - 0.4), 0.12, lh + 0.4), fabric('#e8dfcf' if color != '#e8dfcf' else '#c0703a'), 0.06, 4, rot=(R(-14), 0, R(10))))
    o += legs4(w / 2 - 0.1, 0.36, lh, 0.025, lm, 0.6)
    return o

@prop_builder
def k_chesterfield(w=2.2, color='#5a2f22'):
    l = leather(color)
    o = [rbox('base', (w, 0.9, 0.3), (0, 0, 0.1), l, 0.05), rbox('back', (w, 0.22, 0.42), (0, 0.34, 0.38), l, 0.1)]
    for sx in (-1, 1):
        o.append(rbox('arm', (0.22, 0.9, 0.38), (sx * (w / 2 - 0.11), 0, 0.38), l, 0.1))
        o.append(cyl('roll', 0.12, 0.9, (sx * (w / 2 - 0.11), -0.45, 0.72), l, rot=(R(-90), 0, 0)))
    o += cushions(3, w - 0.44, 0.66, 0.14, 0.4, -0.08, l)
    for i in range(9):
        for j in range(2):
            o.append(ellipsoid('btn', (0.012, 0.012, 0.012), (-w / 2 + 0.35 + i * (w - 0.7) / 8, 0.23, 0.6 + j * 0.13), BRASS()))
    o += [cyl('foot', 0.035, 0.1, (sx * (w / 2 - 0.1), sy * 0.36, 0), EBONY(), r2=0.045) for sx in (-1, 1) for sy in (-1, 1)]
    return o

@prop_builder
def k_sectional(color='#8c8a83'):
    # an L-shaped sectional: a 2.6 m run with a chaise on the left
    f = fabric(color); o = k_sofa(2.6, color, 'black', 3)
    o.append(rbox('chaise', (0.85, 0.9, 0.26), (-0.875, -0.85, 0.14), f, 0.05))
    o.append(rbox('chc', (0.8, 0.85, 0.15), (-0.875, -0.85, 0.39), f, 0.06))
    o += [cyl('foot', 0.02, 0.14, (-0.875 + sx * 0.33, -1.2, 0), BLK()) for sx in (-1, 1)]
    return o

@prop_builder
def k_armchair_mid(color='#c0703a'):
    # mid-century lounge chair: walnut shell frame, tapered splayed legs, plump cushions
    f = fabric(color); w = WALNUT()
    o = [rbox('frame', (0.78, 0.76, 0.05), (0, 0, 0.3), w, 0.02), rbox('seat', (0.68, 0.66, 0.13), (0, -0.02, 0.35), f, 0.05),
         rbox('back', (0.68, 0.14, 0.5), (0, 0.3, 0.42), f, 0.06, rot=(R(-12), 0, 0))]
    for sx in (-1, 1): o.append(box('arm', (0.06, 0.66, 0.04), (sx * 0.38, -0.02, 0.6), w, 0.015))
    for sx in (-1, 1): o.append(box('armpost', (0.04, 0.04, 0.3), (sx * 0.38, -0.3, 0.3), w, 0.01))
    o += legs4(0.3, 0.28, 0.3, 0.022, w, 0.6, splay=0.04)
    return o

@prop_builder
def k_recliner(color='#4b3b33'):
    l = leather(color)
    o = [rbox('base', (0.9, 0.9, 0.42), (0, 0, 0.04), l, 0.08), rbox('back', (0.75, 0.3, 0.68), (0, 0.32, 0.4), l, 0.12, rot=(R(-10), 0, 0)),
         rbox('seat', (0.62, 0.62, 0.14), (0, -0.04, 0.44), l, 0.07), rbox('foot', (0.6, 0.42, 0.1), (0, -0.6, 0.3), l, 0.05, rot=(R(12), 0, 0))]
    for sx in (-1, 1): o.append(rbox('arm', (0.17, 0.85, 0.24), (sx * 0.38, 0.02, 0.42), l, 0.08))
    o.append(rbox('head', (0.6, 0.16, 0.2), (0, 0.36, 0.98), l, 0.08))
    return o

@prop_builder
def k_rocking(color='#e8e0cf'):
    w = OAKW(); o = []
    for sx in (-1, 1):
        pts = [(sx * 0.27, y, 0.05 + 0.25 * (y * y)) for y in [-0.45 + 0.09 * i for i in range(11)]]
        o += tube('rocker', pts, 0.018, w, joints=False)
        o.append(rod('fl', (sx * 0.27, -0.25, 0.08), (sx * 0.25, -0.22, 0.42), 0.018, w))
        o.append(rod('bl', (sx * 0.27, 0.25, 0.08), (sx * 0.25, 0.22, 0.42), 0.018, w))
        o.append(rod('bp', (sx * 0.25, 0.22, 0.42), (sx * 0.24, 0.34, 1.05), 0.016, w))
        o.append(box('arm', (0.05, 0.52, 0.025), (sx * 0.27, -0.02, 0.62), w, 0.01))
        o.append(rod('ap', (sx * 0.27, -0.24, 0.42), (sx * 0.27, -0.24, 0.62), 0.014, w))
    o.append(box('seat', (0.52, 0.5, 0.03), (0, 0, 0.42), w, 0.01))
    for i in range(7): o.append(rod('spindle', (-0.18 + i * 0.06, 0.24, 0.45), (-0.18 + i * 0.06, 0.32, 0.98), 0.008, w))
    o.append(box('crest', (0.5, 0.05, 0.08), (0, 0.33, 0.97), w, 0.015, rot=(R(-8), 0, 0)))
    o.append(rbox('pad', (0.46, 0.44, 0.06), (0, -0.01, 0.45), fabric(color), 0.03))
    return o

@prop_builder
def k_beanbag(color='#c0563a'):
    f = fabric(color, 0.75)
    return [ellipsoid('bb', (0.48, 0.46, 0.26), (0, 0, 0.24), f), ellipsoid('bbb', (0.42, 0.18, 0.28), (0, 0.24, 0.42), f, rot=(R(-20), 0, 0)),
            ellipsoid('dent', (0.3, 0.28, 0.08), (0, -0.05, 0.44), fabric(color, 0.8))]

@prop_builder
def k_ottoman(color='#2f4a6b', round_=True):
    f = fabric(color)
    if round_:
        o = [lathe('pouf', [(0.0, 0.0), (0.27, 0.0), (0.31, 0.06), (0.32, 0.2), (0.3, 0.38), (0.24, 0.42), (0.0, 0.43)], (0, 0, 0), f)]
        o.append(torus('seam', 0.315, 0.008, (0, 0, 0.21), fabric(color, 0.95)))
        return o
    o = [rbox('ott', (0.8, 0.55, 0.34), (0, 0, 0.08), f, 0.06)]
    o += legs4(0.33, 0.21, 0.08, 0.02, WALNUT())
    for i in range(3):
        for j in range(2): o.append(ellipsoid('btn', (0.012, 0.012, 0.01), (-0.2 + i * 0.2, -0.08 + j * 0.16, 0.42), f))
    return o

@prop_builder
def k_chaise(color='#d8cfc1'):
    f = fabric(color); o = [rbox('base', (0.7, 1.7, 0.22), (0, 0, 0.14), f, 0.06)]
    o.append(rbox('back', (0.7, 0.55, 0.16), (0, 0.6, 0.45), f, 0.07, rot=(R(-35), 0, 0)))
    o.append(rbox('arm', (0.16, 0.9, 0.24), (-0.27, 0.35, 0.34), f, 0.07))
    o.append(pillow((0.05, 0.62, 0.75), (0.45, 0.14, 0.3), fabric('#9a6b43'), rot=(R(-30), 0, 0)))
    o += legs4(0.3, 0.75, 0.14, 0.02, BRASS(), 0.7)
    return o

@prop_builder
def k_dining_chair(color='#c79b6b', fab=None):
    w = wood(color); o = legs4(0.19, 0.19, 0.45, 0.018, w, 0.7)
    o.append(rbox('seat', (0.44, 0.44, 0.05), (0, 0, 0.43), w, 0.015) if not fab else rbox('seat', (0.44, 0.44, 0.07), (0, 0, 0.43), fabric(fab), 0.03))
    for sx in (-1, 1): o.append(rod('bp', (sx * 0.19, 0.19, 0.45), (sx * 0.19, 0.24, 0.9), 0.016, w))
    o.append(box('rail', (0.42, 0.04, 0.12), (0, 0.235, 0.74), w, 0.015, rot=(R(-8), 0, 0)))
    for i in range(3): o.append(rod('sl', (-0.1 + i * 0.1, 0.215, 0.49), (-0.1 + i * 0.1, 0.235, 0.74), 0.009, w))
    return o

@prop_builder
def k_bar_stool(color='#2b2d31'):
    o = [lathe('seat', [(0, 0.72), (0.19, 0.72), (0.2, 0.75), (0.18, 0.78), (0, 0.79)], (0, 0, 0), leather(color)),
         cyl('post', 0.025, 0.72, (0, 0, 0), CHROME()), lathe('foot', [(0, 0), (0.22, 0), (0.2, 0.025), (0.05, 0.04), (0, 0.04)], (0, 0, 0), CHROME()),
         torus('ring', 0.15, 0.01, (0, 0, 0.3), CHROME())]
    o += [rod('sp', (0, 0, 0.3), (0.15 * math.cos(a), 0.15 * math.sin(a), 0.3), 0.008, CHROME()) for a in (0, 2.09, 4.19)]
    return o

@prop_builder
def k_gaming_chair(color='#c42b38'):
    a = leather('#18191c'); c = leather(color)
    o = [cyl('base', 0.3, 0.04, (0, 0, 0.06), BLK(), verts=5), cyl('gas', 0.03, 0.38, (0, 0, 0.08), CHROME()),
         rbox('seat', (0.52, 0.5, 0.1), (0, 0, 0.46), a, 0.04), rbox('back', (0.5, 0.12, 0.82), (0, 0.24, 0.55), a, 0.06, rot=(R(-8), 0, 0)),
         rbox('stripe', (0.16, 0.13, 0.8), (0, 0.235, 0.56), c, 0.03, rot=(R(-8), 0, 0))]
    for sx in (-1, 1):
        o.append(rbox('wing', (0.07, 0.16, 0.5), (sx * 0.24, 0.22, 0.85), c, 0.03, rot=(R(-8), 0, 0)))
        o.append(rbox('bol', (0.08, 0.46, 0.08), (sx * 0.24, -0.02, 0.52), c, 0.035))
        o.append(box('armp', (0.04, 0.04, 0.2), (sx * 0.29, 0.05, 0.5), BLK(), 0.01)); o.append(rbox('armr', (0.08, 0.26, 0.04), (sx * 0.29, 0.03, 0.7), BLK(), 0.015))
    for i in range(5): o.append(ellipsoid('caster', (0.03, 0.03, 0.03), (0.28 * math.cos(i * 1.2566), 0.28 * math.sin(i * 1.2566), 0.03), BLK()))
    o.append(pillow((0, 0.22, 1.18), (0.3, 0.1, 0.14), c))
    return o

@prop_builder
def k_entry_bench(color='#c79b6b'):
    w = wood(color); o = [box('top', (1.2, 0.38, 0.04), (0, 0, 0.44), w, 0.012), box('shelf', (1.1, 0.32, 0.025), (0, 0, 0.12), w, 0.008)]
    o += [box('leg', (0.04, 0.34, 0.44), (sx * 0.56, 0, 0), BLK(), 0.006) for sx in (-1, 1)]
    o.append(rbox('cush', (1.16, 0.36, 0.06), (0, 0, 0.48), fabric('#b8ad9a'), 0.03))
    for i, x in enumerate((-0.35, -0.1, 0.3)):
        o.append(box('shoe', (0.11, 0.27, 0.07), (x, -0.01, 0.145), leather(['#3a2a20', '#d7d2c8', '#2b3a55'][i]), 0.03))
    return o

@prop_builder
def k_egg_chair(color='#e8e2d6'):
    o = [lathe('shell', [(0.05, 0.3), (0.3, 0.35), (0.42, 0.55), (0.45, 0.8), (0.4, 1.1), (0.26, 1.3), (0.05, 1.36)], (0, 0, 0), WHITEP(), segs=36, arc=(-35, 215)),
         lathe('lining', [(0.05, 0.33), (0.28, 0.37), (0.4, 0.56), (0.425, 0.8), (0.38, 1.08), (0.24, 1.27), (0.05, 1.33)], (0, 0, 0), fabric(color), segs=36, arc=(-35, 215)),
         lathe('stand', [(0, 0), (0.32, 0), (0.3, 0.03), (0.04, 0.05), (0.04, 0.3), (0, 0.3)], (0, 0, 0), CHROME())]
    o.append(pillow((0, 0.12, 0.78), (0.4, 0.14, 0.35), fabric('#c0703a'), rot=(R(-15), 0, 0)))
    o.append(rbox('seat', (0.55, 0.45, 0.12), (0, -0.1, 0.45), fabric(color), 0.05))
    return o

@prop_builder
def k_floor_cushions():
    o = []
    for i, (x, y, c) in enumerate(((-0.35, 0.1, '#c0703a'), (0.3, 0.15, '#3f6f6a'), (0, -0.3, '#d9b44a'))):
        o.append(rbox('fc', (0.6, 0.6, 0.14), (x, y, 0), fabric(c), 0.06, rot=(0, 0, R(i * 17))))
    o.append(cyl('tray', 0.22, 0.03, (0.05, -0.05, 0.14), WALNUT()))
    o.append(cyl('teapot', 0.06, 0.1, (0.05, -0.05, 0.17), ceramic('#2f4a6b')))
    return o

@prop_builder
def k_massage_chair(color='#2a2b2f'):
    l = leather(color)
    o = [rbox('base', (0.85, 1.1, 0.4), (0, -0.05, 0), l, 0.1), rbox('seat', (0.55, 0.6, 0.14), (0, -0.05, 0.4), l, 0.06),
         rbox('back', (0.66, 0.35, 0.9), (0, 0.38, 0.4), l, 0.14, rot=(R(-20), 0, 0)), rbox('legrest', (0.5, 0.2, 0.5), (0, -0.55, 0.05), l, 0.08, rot=(R(-30), 0, 0))]
    for sx in (-1, 1): o.append(rbox('arm', (0.17, 0.85, 0.42), (sx * 0.36, 0.0, 0.3), l, 0.1))
    o.append(box('panel', (0.14, 0.02, 0.08), (0.36, -0.42, 0.72), screen('#7fd0ff'), 0.004))
    o.append(rbox('trim', (0.86, 1.0, 0.04), (0, 0, 0.38), metal('#c7c9cc', 0.3), 0.02))
    return o

# ============================ TABLES ============================
@prop_builder
def k_round_dining(chairs=4, top='#c79b6b'):
    w = wood(top)
    o = [cyl('top', 0.6, 0.04, (0, 0, 0.72), w, verts=48), lathe('ped', [(0.3, 0), (0.32, 0.03), (0.08, 0.1), (0.06, 0.6), (0.12, 0.72), (0, 0.72)], (0, 0, 0), w)]
    for i in range(chairs):
        a = i * 360 / chairs + 45; rr = 0.78
        o.append(group(k_dining_chair('#c79b6b', '#c9bfae'), rr * math.cos(R(a)), rr * math.sin(R(a)), a - 90))
    o.append(lathe('vase', [(0, 0), (0.05, 0), (0.07, 0.07), (0.03, 0.18), (0.035, 0.22), (0, 0.22)], (0, 0, 0.76), ceramic('#2f4a6b')))
    o += [ellipsoid('fl', (0.035, 0.035, 0.03), (0.04 * math.cos(a), 0.04 * math.sin(a), 1.02 + 0.03 * (a % 1)), plain(['#e8c547', '#e07a5f', '#f1efea'][int(a * 3) % 3])) for a in (0.0, 1.6, 3.1, 4.6, 5.8)]
    o += [rod('stem', (0, 0, 0.95), (0.04 * math.cos(a), 0.04 * math.sin(a), 1.02), 0.003, LEAFA()) for a in (0.0, 1.6, 3.1, 4.6)]
    return o

@prop_builder
def k_farm_table():
    w = wood('#a87b52', 0.55); o = [box('top', (2.2, 1.0, 0.06), (0, 0, 0.7), w, 0.01)]
    for i in range(5): o.append(box('plank', (2.2, 0.002, 0.003), (0, -0.5 + 0.2 * i, 0.76), plain('#4a3424'), 0.0))
    for sx in (-1, 1):
        o.append(box('trestle', (0.08, 0.8, 0.08), (sx * 0.85, 0, 0), w, 0.01)); o.append(box('tp', (0.1, 0.1, 0.62), (sx * 0.85, 0, 0.08), w, 0.01))
        o.append(box('tt', (0.08, 0.8, 0.06), (sx * 0.85, 0, 0.64), w, 0.01))
    o.append(box('stretch', (1.7, 0.06, 0.06), (0, 0, 0.3), w, 0.01))
    for sy, rz in ((-0.72, 180), (0.72, 0)):
        for x in (-0.65, 0, 0.65): o.append(group(k_dining_chair('#3a2a20'), x, sy, rz))
    o.append(box('runner', (1.6, 0.3, 0.004), (0, 0, 0.76), fabric('#d9d0bd'), 0.001))
    for x in (-0.4, 0.4): o.append(cyl('candle', 0.03, 0.18, (x, 0, 0.76), ceramic('#efe6d2')))
    o.append(lathe('bowl', [(0, 0), (0.06, 0), (0.15, 0.08), (0.16, 0.1), (0, 0.03)], (0, 0, 0.76), ceramic('#c4b59a')))
    o += [ellipsoid('fruit', (0.04, 0.04, 0.04), (0.05 * math.cos(a), 0.05 * math.sin(a), 0.83), plain(['#c0392b', '#e67e22', '#d4ac0d'][i % 3], 0.4)) for i, a in enumerate((0, 2, 4))]
    return o

@prop_builder
def k_glass_coffee():
    o = [box('top', (1.2, 0.65, 0.015), (0, 0, 0.4), glassm('#d8e8ee', 0.35), 0.006), box('shelf', (1.1, 0.55, 0.02), (0, 0, 0.12), WALNUT(), 0.008)]
    for sx in (-1, 1):
        o += tube('frame', [(sx * 0.57, -0.3, 0), (sx * 0.57, -0.3, 0.4), (sx * 0.57, 0.3, 0.4), (sx * 0.57, 0.3, 0)], 0.012, BRASS())
    o.append(box('book', (0.3, 0.22, 0.04), (-0.25, 0.02, 0.14), paint('#2f4a6b', 0.6), 0.006)); o.append(box('book2', (0.26, 0.2, 0.03), (-0.24, 0.03, 0.18), paint('#e8e2d6', 0.6), 0.006))
    o.append(lathe('bowl', [(0, 0), (0.05, 0), (0.12, 0.06), (0, 0.02)], (0.3, 0, 0.415), ceramic('#1f1f1f')))
    return o

@prop_builder
def k_side_table(shape='round'):
    kind = shape
    if kind == 'round':
        o = [cyl('top', 0.25, 0.03, (0, 0, 0.55), marble(), verts=40), cyl('stem', 0.025, 0.55, (0, 0, 0), BRASS()), cyl('base', 0.18, 0.02, (0, 0, 0), BRASS(), verts=40)]
    else:
        w = WALNUT(); o = [box('top', (0.5, 0.5, 0.03), (0, 0, 0.55), w, 0.008), box('drawer', (0.46, 0.46, 0.15), (0, 0, 0.4), w, 0.01), box('knob', (0.05, 0.02, 0.02), (0, -0.24, 0.47), BRASS(), 0.005)]
        o += legs4(0.21, 0.21, 0.4, 0.018, w)
    o.append(cyl('mug', 0.04, 0.09, (0.08, -0.05, 0.58), ceramic('#c45a3c')))
    return o

@prop_builder
def k_console_table():
    w = WALNUT(); o = [box('top', (1.3, 0.38, 0.035), (0, 0, 0.8), w, 0.01), box('shelf', (1.2, 0.32, 0.025), (0, 0, 0.18), w, 0.008)]
    o += [box('leg', (0.04, 0.04, 0.8), (sx * 0.62, sy * 0.16, 0), BLK(), 0.004) for sx in (-1, 1) for sy in (-1, 1)]
    o.append(lathe('lamp', [(0, 0), (0.08, 0), (0.09, 0.05), (0.07, 0.25), (0.015, 0.32), (0, 0.32)], (-0.42, 0.02, 0.835), ceramic('#2c5b63')))
    o.append(lathe('shade', [(0.17, 0), (0.12, 0.2)], (-0.42, 0.02, 1.15), emit('#ffdcaa', 1.2, '#efe6d2'), cap=False))
    o.append(box('tray', (0.3, 0.18, 0.02), (0.3, 0, 0.835), BRASS(), 0.005)); o.append(cyl('candle', 0.04, 0.09, (0.25, 0, 0.855), ceramic('#efe6d2')))
    o.append(ellipsoid('basket', (0.2, 0.13, 0.1), (0.25, 0, 0.29), plain('#b08a5a', 0.9)))
    return o

@prop_builder
def k_bistro_set():
    o = [cyl('top', 0.33, 0.025, (0, 0, 0.72), marble('#f0ece4', '#a9a49a'), verts=40), cyl('post', 0.025, 0.72, (0, 0, 0), BLK()),
         lathe('base', [(0, 0), (0.22, 0), (0.2, 0.03), (0.04, 0.06), (0, 0.06)], (0, 0, 0), BLK())]
    for a in (30, 210): o.append(group(SC.PROPS['cafe_chair']('#2b2d31'), 0.6 * math.cos(R(a)), 0.6 * math.sin(R(a)), a - 90))
    o.append(cyl('cup', 0.035, 0.08, (0.1, 0.05, 0.745), ceramic()))
    return o

@prop_builder
def k_nesting_tables():
    o = []
    for (x, y, r, h, c) in ((0, 0, 0.3, 0.5, '#c79b6b'), (0.3, -0.18, 0.22, 0.4, '#1e2024')):
        m = wood(c) if c[1] == 'c' else BLK()
        o.append(cyl('top', r, 0.025, (x, y, h), m, verts=40))
        o += [rod('leg', (x + r * 0.7 * math.cos(a), y + r * 0.7 * math.sin(a), h), (x + r * 0.85 * math.cos(a), y + r * 0.85 * math.sin(a), 0), 0.012, BRASS()) for a in (0.5, 2.6, 4.7)]
    o.append(lathe('vase', [(0, 0), (0.04, 0), (0.06, 0.08), (0.02, 0.2), (0, 0.2)], (-0.05, 0, 0.525), ceramic('#d9cbb3')))
    return o

# ============================ DESKS ============================
def _monitor(x, y, z, w=0.56, h=0.33, curve=False):
    o = [box('mstand', (0.2, 0.16, 0.012), (x, y, z), ALU(), 0.004), box('mneck', (0.04, 0.025, 0.24), (x, y + 0.03, z), ALU(), 0.006),
         box('mon', (w, 0.025, h), (x, y, z + 0.12), BLK(), 0.006), box('monscr', (w - 0.03, 0.004, h - 0.03), (x, y - 0.013, z + 0.135), screen(), 0.002)]
    return o

def _deskstuff(x, y, z, seed=1):
    random.seed(seed)
    return [box('kb', (0.4, 0.13, 0.018), (x, y - 0.1, z), plain('#d8d8d8', 0.5), 0.005), ellipsoid('mouse', (0.03, 0.05, 0.015), (x + 0.3, y - 0.1, z + 0.01), plain('#d8d8d8', 0.4)),
            cyl('mug', 0.04, 0.095, (x - 0.42, y - 0.05, z), ceramic(random.choice(['#c9a23a', '#2f4a6b', '#c45a3c', '#f1efea'])))]

@prop_builder
def k_writing_desk(color='#6b4a32'):
    w = wood(color); o = [box('top', (1.2, 0.6, 0.03), (0, 0, 0.74), w, 0.008), box('apron', (1.14, 0.54, 0.1), (0, 0, 0.64), w, 0.008)]
    o.append(box('drawer', (0.5, 0.01, 0.07), (0, -0.27, 0.655), w, 0.004)); o.append(box('pull', (0.1, 0.015, 0.012), (0, -0.28, 0.685), BRASS(), 0.004))
    o += legs4(0.55, 0.25, 0.64, 0.022, w, 0.65)
    o.append(box('lap', (0.33, 0.23, 0.015), (0, -0.04, 0.77), ALU(), 0.005)); o.append(box('lapscr', (0.33, 0.01, 0.22), (0, 0.075, 0.775), screen(), 0.004, rot=(R(-15), 0, 0)))
    o.append(lathe('lamp', [(0, 0), (0.07, 0), (0.07, 0.015), (0.01, 0.02), (0.01, 0.35), (0, 0.35)], (0.45, 0.15, 0.77), BRASS()))
    o.append(lathe('shade', [(0.1, 0), (0.05, 0.1), (0, 0.11)], (0.45, 0.15, 1.05), paint('#2f4a3e', 0.4)))
    o.append(group(k_dining_chair('#6b4a32', '#7a2e2e'), 0, -0.55, 180))
    return o

@prop_builder
def k_l_desk(color='#e9e5dc', chair=True):
    t = paint(color, 0.35)
    o = [prism('top', [(-0.8, -0.35), (0.25, -0.35), (0.25, -1.15), (0.8, -1.15), (0.8, 0.35), (-0.8, 0.35)], 0.72, 0.035, t, 0.008)]
    for (x, y) in ((-0.77, -0.32), (-0.77, 0.32), (0.77, 0.32), (0.77, -1.12), (0.28, -1.12)): o.append(box('leg', (0.05, 0.05, 0.72), (x, y, 0), BLK(), 0.005))
    o += _monitor(-0.3, 0.15, 0.755) + _monitor(0.3, 0.15, 0.755) + _deskstuff(0, 0, 0.755)
    o.append(box('ped', (0.4, 0.55, 0.6), (0.55, -0.8, 0), paint('#c9c4ba', 0.4), 0.01))
    for z in (0.08, 0.28, 0.45): o.append(box('dpull', (0.01, 0.12, 0.015), (0.345, -0.8, z + 0.1), ALU(), 0.003))
    if chair: o.append(group(office_chair('#2d3440'), -0.2, -0.7, 180))
    return o

@prop_builder
def k_bench_desks(n=2, color='#e9e5dc', chair=True):
    # a benching row: n seats per side on a shared top with a low privacy screen down the spine
    t = paint(color, 0.35); L = 1.4 * n; o = [box('top', (L, 1.5, 0.03), (0, 0, 0.72), t, 0.008)]
    o.append(box('screen', (L - 0.1, 0.03, 0.38), (0, 0, 0.75), fabric('#8a96a3'), 0.01))
    for x in [(-L / 2 + 0.06), (L / 2 - 0.06)] + [(-L / 2 + 1.4 * i) for i in range(1, n)]:
        o.append(box('frame', (0.05, 1.4, 0.05), (x, 0, 0.67), metal('#d7d9dc', 0.3), 0.01))
        for sy in (-0.65, 0.65): o.append(box('leg', (0.05, 0.05, 0.67), (x, sy, 0), metal('#d7d9dc', 0.3), 0.01))
    for i in range(n):
        x = -L / 2 + 0.7 + i * 1.4
        for sy, rz in ((-1, 0), (1, 180)):
            sub = _monitor(0, 0.25, 0.75) + _deskstuff(0, 0.1, 0.75, i * 3 + (sy > 0)) + ([group(office_chair(['#2d3440', '#3f5e7a', '#6b4a32'][i % 3]), 0, -0.55, 180)] if chair else [])
            o.append(group(sub, x, sy * 0.47, rz))
    return o

@prop_builder
def k_cube(panel='#8a96a3', tall=1.35, top='#e9e5dc', chair=True):
    # a modern workstation cube: fabric panels with aluminum caps, L-shaped worksurface, storage pedestal
    pm = fabric(panel, 0.95); cap = ALU(); t = paint(top, 0.35)
    o = [box('pb', (1.62, 0.06, tall), (0, 0.78, 0), pm, 0.015), box('pl', (0.06, 1.6, tall), (-0.79, 0, 0), pm, 0.015),
         box('pr', (0.06, 1.0, tall * 0.8), (0.79, 0.3, 0), pm, 0.015)]
    o += [box('cap', (1.64, 0.07, 0.025), (0, 0.78, tall), cap, 0.008), box('capl', (0.07, 1.62, 0.025), (-0.79, 0, tall), cap, 0.008), box('capr', (0.07, 1.0, 0.025), (0.79, 0.3, tall * 0.8), cap, 0.008)]
    o.append(prism('top', [(-0.76, -0.05), (0.76, -0.05), (0.76, 0.75), (-0.76, 0.75)], 0.72, 0.03, t, 0.006))
    o.append(prism('ret', [(-0.76, -0.75), (-0.2, -0.75), (-0.2, -0.05), (-0.76, -0.05)], 0.72, 0.03, t, 0.006))
    o += _monitor(0.0, 0.45, 0.75, 0.6) + _deskstuff(0.0, 0.25, 0.75, 7)
    o.append(box('ped', (0.4, 0.55, 0.62), (0.5, 0.4, 0), paint('#b9b4aa', 0.4), 0.01))
    o.append(box('papers', (0.22, 0.3, 0.02), (-0.5, -0.4, 0.75), WHITEP(), 0.004)); o.append(box('photo', (0.12, 0.02, 0.09), (-0.6, 0.6, 0.75), BRASS(), 0.004, rot=(R(-10), 0, R(20))))
    if chair: o.append(group(office_chair('#2d3440'), 0.05, -0.25, 180))
    o += plant_ball(-0.6, 0.55, 0.85, 0.12, 4, 7)
    o.append(cyl('pot', 0.05, 0.1, (-0.6, 0.55, 0.75), ceramic()))
    return o

@prop_builder
def k_cube_quad(panel='#8a96a3', chair=True):
    return [group(k_cube(panel, 1.2, chair=chair), x, y, r) for (x, y, r) in ((-0.82, -0.82, 0), (0.82, -0.82, 0), (-0.82, 0.82, 180), (0.82, 0.82, 180))]

@prop_builder
def k_exec_desk2(chair=True):
    w = wood('#4a2f20', 0.3, coat=0.4); o = [box('top', (2.0, 0.9, 0.05), (0, 0, 0.73), w, 0.015), box('inlay', (1.2, 0.55, 0.003), (0, 0.05, 0.78), leather('#1f3b2f'), 0.001)]
    for sx in (-1, 1):
        o.append(box('ped', (0.5, 0.8, 0.71), (sx * 0.72, 0, 0.02), w, 0.012))
        for z in (0.1, 0.33, 0.55): o.append(box('dr', (0.44, 0.01, 0.18), (sx * 0.72, -0.405, z), w, 0.006)); o.append(box('pull', (0.12, 0.02, 0.015), (sx * 0.72, -0.415, z + 0.12), BRASS(), 0.004))
    o.append(box('modesty', (0.94, 0.04, 0.5), (0, 0.3, 0.2), w, 0.008))
    o += _monitor(0.25, 0.25, 0.78, 0.6)
    o.append(lathe('lamp', [(0, 0), (0.08, 0), (0.08, 0.02), (0.012, 0.03), (0.012, 0.32), (0, 0.32)], (-0.75, 0.25, 0.78), BRASS()))
    o.append(lathe('shade', [(0.03, 0), (0.12, 0.01), (0.12, 0.05), (0.03, 0.08)], (-0.75, 0.25, 1.08), paint('#1f3b2f', 0.3, 0.6)))
    o.append(box('pen', (0.22, 0.1, 0.03), (-0.2, -0.15, 0.78), BRASS(), 0.008))
    if chair: o.append(group(k_exec_chair(), 0, -0.85, 180))
    return o

@prop_builder
def k_exec_chair():
    l = leather('#1d1d1f')
    o = [cyl('base', 0.32, 0.05, (0, 0, 0.05), CHROME(), verts=5), cyl('gas', 0.03, 0.4, (0, 0, 0.08), CHROME()),
         rbox('seat', (0.56, 0.54, 0.12), (0, 0, 0.47), l, 0.05), rbox('back', (0.54, 0.14, 0.78), (0, 0.27, 0.58), l, 0.07, rot=(R(-8), 0, 0))]
    for sx in (-1, 1): o += tube('arm', [(sx * 0.3, 0.1, 0.5), (sx * 0.32, 0.05, 0.7), (sx * 0.32, -0.2, 0.7), (sx * 0.3, -0.22, 0.52)], 0.015, CHROME())
    for i in range(3): o.append(box('chan', (0.5, 0.02, 0.012), (0, 0.2 + 0.0, 0.75 + i * 0.16), l, 0.004, rot=(R(-8), 0, 0)))
    return o

@prop_builder
def k_sitstand(color='#c79b6b'):
    o = [box('top', (1.6, 0.8, 0.03), (0, 0, 1.08), wood(color), 0.01)]
    for sx in (-1, 1):
        o.append(box('col', (0.08, 0.06, 1.06), (sx * 0.65, 0, 0.02), paint('#e8e8e6', 0.35), 0.008)); o.append(box('foot', (0.08, 0.7, 0.04), (sx * 0.65, 0, 0), paint('#e8e8e6', 0.35), 0.01))
    o.append(box('beam', (1.25, 0.05, 0.06), (0, 0, 1.0), paint('#e8e8e6', 0.35), 0.008))
    o += _monitor(-0.3, 0.2, 1.11) + _monitor(0.3, 0.2, 1.11) + _deskstuff(0, 0.02, 1.11, 2)
    o.append(box('ctl', (0.1, 0.05, 0.03), (0.65, -0.4, 1.05), BLK(), 0.006))
    o.append(rbox('mat', (0.9, 0.6, 0.02), (0, -0.65, 0), paint('#2b2d31', 0.9), 0.01))
    return o

# ============================ BEDROOM ============================
@prop_builder
def k_bed(w=1.6, l=2.1, frame='#c79b6b', duvet='#e8e2d6', throw='#3e5f7a', up=None):
    fm = wood(frame) if not up else fabric(up)
    o = [box('frame', (w + 0.08, l, 0.28), (0, 0, 0.06), fm, 0.03), rbox('matt', (w, l - 0.08, 0.24), (0, -0.02, 0.32), WHITEP(), 0.05),
         rbox('duv', (w + 0.06, l * 0.7, 0.1), (0, -l * 0.15 - 0.02, 0.52), fabric(duvet), 0.05),
         rbox('fold', (w + 0.07, 0.25, 0.12), (0, l * 0.2 - 0.02, 0.53), fabric(duvet), 0.06),
         rbox('throw', (w + 0.1, 0.5, 0.04), (0, -l / 2 + 0.35, 0.6), fabric(throw), 0.02)]
    if up: o.append(rbox('head', (w + 0.16, 0.12, 1.15), (0, l / 2, 0.06), fm, 0.06))
    else: o.append(box('head', (w + 0.16, 0.06, 1.05), (0, l / 2, 0.06), fm, 0.02))
    np_ = 2 if w > 1.2 else 1
    for i in range(np_):
        x = 0 if np_ == 1 else (i - 0.5) * w * 0.5
        o.append(pillow((x, l / 2 - 0.28, 0.66), (w / np_ - 0.1, 0.34, 0.16), fabric('#f4f1ea')))
        o.append(pillow((x, l / 2 - 0.42, 0.66), (w / np_ - 0.2, 0.12, 0.3), fabric(throw), rot=(R(-20), 0, 0)))
    o += legs4(w / 2 - 0.02, l / 2 - 0.08, 0.06, 0.03, BLK() if up else wood(frame))
    return o

@prop_builder
def k_bunk():
    w = wood('#d9bf98'); o = []
    for sx in (-1, 1):
        for sy in (-1, 1): o.append(box('post', (0.07, 0.07, 1.7), (sx * 0.5, sy * 1.0, 0), w, 0.01))
    for z in (0.25, 1.15):
        o.append(box('rail', (1.06, 2.06, 0.1), (0, 0, z), w, 0.01)); o.append(rbox('m', (0.92, 1.92, 0.16), (0, 0, z + 0.1), WHITEP(), 0.04))
        o.append(rbox('duv', (0.96, 1.3, 0.07), (0, -0.3, z + 0.26), fabric('#3e6b4f' if z < 1 else '#c0703a'), 0.03))
        o.append(pillow((0, 0.75, z + 0.32), (0.6, 0.3, 0.13), fabric('#f4f1ea')))
    o.append(box('guard', (0.04, 1.3, 0.25), (-0.5, -0.2, 1.4), w, 0.01))
    for i in range(5): o.append(box('rung', (0.04, 0.35, 0.03), (0.55, -0.8, 0.3 + i * 0.27), w, 0.006))
    o += [box('lrail', (0.04, 0.04, 1.6), (0.55, -0.8 + d, 0.0), w, 0.006) for d in (-0.17, 0.17)]
    return o

@prop_builder
def k_dresser(color='#c79b6b', w=1.3):
    m = wood(color); o = [box('body', (w, 0.5, 0.82), (0, 0, 0.1), m, 0.012), box('top', (w + 0.02, 0.52, 0.03), (0, 0, 0.92), m, 0.008)]
    for r in range(3):
        for c in range(2):
            x = (c - 0.5) * w / 2
            o.append(box('dr', (w / 2 - 0.04, 0.01, 0.24), (x, -0.25, 0.14 + r * 0.26), m, 0.006))
            o.append(box('pull', (0.12, 0.02, 0.015), (x, -0.262, 0.26 + r * 0.26), BRASS(), 0.004))
    o += legs4(w / 2 - 0.06, 0.2, 0.1, 0.02, m, 0.6)
    o.append(box('mirror', (0.7, 0.03, 0.85), (0, 0.22, 0.95), mirror(), 0.005)); o.append(box('mframe', (0.76, 0.025, 0.91), (0, 0.235, 0.92), m, 0.01))
    o.append(cyl('jar', 0.05, 0.12, (-0.4, -0.05, 0.95), ceramic('#d6c7a1'))); o += plant_ball(0.45, 0, 1.08, 0.1, 9, 6)
    o.append(cyl('pot', 0.05, 0.11, (0.45, 0, 0.95), ceramic('#f1efea')))
    return o

@prop_builder
def k_wardrobe(color='#e9e5dc'):
    m = paint(color, 0.4); o = [box('body', (1.2, 0.6, 2.1), (0, 0, 0.05), m, 0.012), box('plinth', (1.16, 0.56, 0.05), (0, 0, 0), BLK(), 0.006)]
    for sx in (-1, 1):
        o.append(box('door', (0.58, 0.012, 2.04), (sx * 0.3, -0.302, 0.08), m, 0.005)); o.append(box('h', (0.015, 0.02, 0.35), (sx * 0.04, -0.315, 1.0), BRASS(), 0.006))
    o.append(box('crown', (1.24, 0.62, 0.04), (0, 0, 2.15), m, 0.01))
    o.append(box('box1', (0.4, 0.35, 0.22), (-0.3, 0, 2.19), plain('#b08a5a', 0.9), 0.01)); o.append(box('box2', (0.35, 0.3, 0.18), (0.25, 0.05, 2.19), plain('#d2b48c', 0.9), 0.01))
    return o

@prop_builder
def k_vanity():
    m = WHITEP(); o = [box('top', (1.0, 0.45, 0.03), (0, 0, 0.74), marble(), 0.006), box('apron', (0.95, 0.4, 0.14), (0, 0, 0.6), m, 0.008)]
    o += legs4(0.45, 0.18, 0.6, 0.018, BRASS(), 0.7)
    o.append(lathe('mirror', [(0, 0), (0.32, 0), (0.32, 0.01), (0, 0.01)], (0, 0.18, 1.3), mirror(), segs=48, rot=(R(90), 0, 0)))
    o.append(torus('mf', 0.33, 0.015, (0, 0.18, 1.3), BRASS(), rot=(R(90), 0, 0)))
    for i, c in enumerate(('#c45a3c', '#f1efea', '#c9a23a', '#7a2e2e')): o.append(cyl('bot', 0.022, 0.08 + i * 0.02, (-0.35 + i * 0.07, 0.05, 0.77), glassm(c, 0.7)))
    o.append(group([rbox('stool', (0.45, 0.35, 0.08), (0, 0, 0.42), fabric('#d8b4a6'), 0.04)] + legs4(0.18, 0.13, 0.42, 0.015, BRASS()), 0, -0.45, 0))
    return o

@prop_builder
def k_floor_mirror():
    return [box('frame', (0.62, 0.05, 1.75), (0, 0, 0.02), BRASS(), 0.02, rot=(R(-8), 0, 0)), box('glass', (0.54, 0.01, 1.67), (0, -0.03, 0.06), mirror(), 0.004, rot=(R(-8), 0, 0)),
            box('easel', (0.04, 0.04, 1.4), (0, 0.25, 0), BRASS(), 0.008, rot=(R(12), 0, 0))]

@prop_builder
def k_daybed():
    o = k_bed(0.95, 2.0, '#2b2d31', '#e8e2d6', '#c0703a')
    for sx in (-1, 1): o.append(box('end', (0.06, 1.0, 0.75), (0, sx * 1.0, 0.06), BLK(), 0.01, rot=(0, 0, R(90))))
    o.append(box('back', (1.0, 0.06, 0.75), (0, 1.0, 0.06), BLK(), 0.01))
    return o

# ============================ STORAGE ============================
@prop_builder
def k_sideboard(color='#6b4a32'):
    m = wood(color); o = [box('body', (1.8, 0.45, 0.62), (0, 0, 0.18), m, 0.012)]
    for i in range(4): o.append(box('door', (0.43, 0.012, 0.56), (-0.67 + i * 0.447, -0.226, 0.21), m, 0.004))
    for i in range(4): o.append(box('slat', (0.43, 0.004, 0.5), (-0.67 + i * 0.447, -0.234, 0.24), wood('#4a3424'), 0.002))
    o += legs4(0.82, 0.18, 0.18, 0.02, BRASS(), 0.6, splay=0.02)
    o.append(box('record', (0.32, 0.32, 0.12), (-0.5, 0, 0.8), BLK(), 0.02)); o.append(cyl('vinyl', 0.15, 0.005, (-0.5, 0, 0.92), plain('#111111')))
    o.append(lathe('vase', [(0, 0), (0.06, 0), (0.1, 0.12), (0.05, 0.3), (0.06, 0.34), (0, 0.34)], (0.5, 0, 0.8), ceramic('#c9a23a')))
    o.append(box('frame', (0.25, 0.03, 0.32), (0.1, 0.15, 0.8), BLK(), 0.006, rot=(R(-12), 0, 0)))
    return o

@prop_builder
def k_cube_shelf():
    m = WHITEP(); o = []
    for i in range(4): o.append(box('h', (1.2, 0.38, 0.03), (0, 0, i * 0.4), m, 0.004)); o.append(box('v', (0.03, 0.38, 1.23), (-0.6 + i * 0.4, 0, 0), m, 0.004))
    random.seed(5)
    for r in range(3):
        for c in range(3):
            x, z = -0.4 + c * 0.4, 0.03 + r * 0.4; k = random.randint(0, 3)
            if k == 0: o.append(box('bin', (0.34, 0.34, 0.32), (x, -0.01, z), fabric(random.choice(['#c9bfae', '#7a8c8a', '#3a3d40'])), 0.02))
            elif k == 1: o += books(x - 0.17, x + 0.17, 0, z, r * 3 + c)
            elif k == 2: o.append(lathe('v', [(0, 0), (0.06, 0), (0.07, 0.12), (0.02, 0.22), (0, 0.22)], (x, 0, z), ceramic(random.choice(['#2f4a6b', '#c45a3c', '#f1efea']))))
            else: o += plant_ball(x, 0, z + 0.18, 0.1, r + c, 6); o.append(cyl('pot', 0.06, 0.1, (x, 0, z), ceramic()))
    return o

@prop_builder
def k_ladder_shelf():
    w = WALNUT(); o = []
    for sx in (-1, 1): o.append(rod('rail', (sx * 0.35, -0.2, 0), (sx * 0.35, 0.15, 1.8), 0.02, w))
    for i in range(5):
        z = 0.15 + i * 0.36; y = -0.2 + 0.35 * z / 1.8; d = 0.36 - i * 0.05
        o.append(box('sh', (0.7, d, 0.025), (0, y - d / 2 + 0.17 + 0.0, z), w, 0.006))
        if i % 2 == 0: o += books(-0.3, 0.1, y - 0.0, z + 0.025, i + 20, d * 0.6)
        else: o += plant_ball(0.15, y, z + 0.16, 0.1, i, 6); o.append(cyl('pot', 0.05, 0.1, (0.15, y, z + 0.025), ceramic('#c45a3c')))
    return o

@prop_builder
def k_tall_cabinet(color='#e9e5dc', glass_=True):
    m = paint(color, 0.4); o = (shell(0.9, 0.42, 1.95, 0.05, m) if glass_ else [box('body', (0.9, 0.42, 1.95), (0, 0, 0.05), m, 0.01)]) + [box('plinth', (0.86, 0.38, 0.05), (0, 0, 0), BLK(), 0.006)]
    for sx in (-1, 1):
        o.append(box('door', (0.44, 0.012, 1.9), (sx * 0.225, -0.212, 0.07), glassm('#dfe9ee', 0.1) if glass_ else m, 0.004))
        o.append(box('h', (0.015, 0.02, 0.25), (sx * 0.03, -0.225, 1.0), BRASS(), 0.005))
    for i in range(4):
        z = 0.1 + i * 0.47; o.append(box('sh', (0.84, 0.36, 0.02), (0, 0, z), m, 0.004))
        if glass_:
            for k in range(3): o.append(lathe('dish', [(0, 0), (0.05, 0), (0.1, 0.03), (0.1, 0.04), (0, 0.01)], (-0.25 + k * 0.25, 0, z + 0.02 + 0.0), ceramic(['#f4f2ee', '#2f4a6b', '#c9a23a'][(i + k) % 3])))
    return o

@prop_builder
def k_file_cabinets(n=3):
    m = paint('#9aa3ab', 0.4, metal_=0.3); o = []
    for i in range(n):
        x = (i - (n - 1) / 2) * 0.48
        o.append(box('fc', (0.46, 0.62, 1.32), (x, 0, 0), m, 0.008))
        for k in range(4):
            o.append(box('dr', (0.42, 0.01, 0.3), (x, -0.31, 0.03 + k * 0.32), m, 0.004)); o.append(box('pull', (0.14, 0.025, 0.02), (x, -0.325, 0.25 + k * 0.32), ALU(), 0.005))
            o.append(box('label', (0.07, 0.005, 0.035), (x, -0.318, 0.29 + k * 0.32), WHITEP(), 0.001))
    o.append(box('binder', (0.08, 0.28, 0.3), (-0.3, 0, 1.32), paint('#2f4a6b', 0.5), 0.006)); o.append(box('binder2', (0.08, 0.28, 0.3), (-0.21, 0, 1.32), paint('#7a2e2e', 0.5), 0.006))
    o.append(box('tray', (0.32, 0.25, 0.06), (0.4, 0, 1.32), BLK(), 0.006))
    return o

@prop_builder
def k_lockers(n=4):
    m = paint('#3f5e7a', 0.35, metal_=0.3); o = []
    for i in range(n):
        x = (i - (n - 1) / 2) * 0.4
        o.append(box('lk', (0.39, 0.5, 1.85), (x, 0, 0), m, 0.006))
        for z in (1.55, 1.6, 1.65, 0.25, 0.3, 0.35): o.append(box('vent', (0.22, 0.005, 0.012), (x, -0.252, z), BLK(), 0.002))
        o.append(box('h', (0.025, 0.02, 0.12), (x + 0.13, -0.26, 0.95), ALU(), 0.005)); o.append(box('tag', (0.08, 0.005, 0.04), (x, -0.255, 1.4), WHITEP(), 0.001))
    o.append(box('bench', (n * 0.4, 0.3, 0.04), (0, -0.5, 0.42), wood('#d9bf98'), 0.01))
    o += [box('bl', (0.04, 0.26, 0.42), (sx * (n * 0.2 - 0.1), -0.5, 0), ALU(), 0.005) for sx in (-1, 1)]
    return o

@prop_builder
def k_shoe_rack():
    w = ASH(); o = []
    for z in (0, 0.25, 0.5):
        o.append(box('sh', (0.9, 0.3, 0.02), (0, 0, z + 0.05), w, 0.005))
    for sx in (-1, 1): o.append(box('side', (0.03, 0.3, 0.6), (sx * 0.45, 0, 0), w, 0.005))
    random.seed(3)
    for z in (0.07, 0.32):
        for k in range(3): o.append(rbox('shoe', (0.11, 0.26, 0.08), (-0.3 + k * 0.28, 0, z), leather(random.choice(['#3a2a20', '#d7d2c8', '#2b3a55', '#aa3333'])), 0.035))
    o.append(rbox('basket', (0.8, 0.28, 0.18), (0, 0, 0.6), plain('#b08a5a', 0.9), 0.03))
    return o

@prop_builder
def k_coat_rack():
    w = WALNUT(); o = [rod('pole', (0, 0, 0.03), (0, 0, 1.75), 0.022, w)]
    for a in (0, 120, 240):
        o.append(rod('foot', (0, 0, 0.25), (0.3 * math.cos(R(a)), 0.3 * math.sin(R(a)), 0), 0.018, w))
        o.append(rod('hook', (0, 0, 1.6), (0.14 * math.cos(R(a + 60)), 0.14 * math.sin(R(a + 60)), 1.72), 0.012, w))
    o.append(ellipsoid('coat', (0.2, 0.1, 0.45), (0.08, -0.05, 1.2), fabric('#6b5a45')))
    o.append(ellipsoid('scarf', (0.06, 0.06, 0.3), (-0.06, 0.06, 1.3), fabric('#7a2e2e')))
    o.append(ellipsoid('hat', (0.14, 0.14, 0.05), (-0.1, 0.1, 1.76), fabric('#2b2d31')))
    return o

@prop_builder
def k_bookcase(color='#3a2a20', w=1.6):
    m = wood(color, 0.4); o = [box('back', (w, 0.02, 2.1), (0, 0.17, 0), m, 0.003)]
    for sx in (-1, 0, 1): o.append(box('side', (0.035, 0.36, 2.1), (sx * w / 2, 0, 0), m, 0.006))
    for i in range(6):
        z = 0.08 + i * 0.4; o.append(box('sh', (w, 0.36, 0.03), (0, 0, z), m, 0.004))
        if i < 5:
            o += books(-w / 2 + 0.04, -0.03, -0.02, z + 0.03, i * 7 + 1)
            if i % 2: o += books(0.03, w / 2 - 0.04, -0.02, z + 0.03, i * 11)
            else:
                o.append(lathe('obj', [(0, 0), (0.06, 0), (0.08, 0.1), (0.03, 0.2), (0, 0.2)], (w / 4, 0, z + 0.03), ceramic(['#f1efea', '#2f4a6b', '#c9a23a'][i % 3])))
    o.append(box('crown', (w + 0.06, 0.4, 0.05), (0, 0, 2.1), m, 0.012))
    return o

# ============================ KITCHEN & APPLIANCES ============================
def _counter(w, top, cab, doors=True):
    o = [box('cab', (w, 0.6, 0.82), (0, 0, 0.08), cab, 0.006), box('kick', (w - 0.04, 0.55, 0.08), (0, 0.02, 0), BLK(), 0.004),
         box('top', (w + 0.02, 0.64, 0.04), (0, -0.01, 0.9), top, 0.006)]
    if doors:
        n = max(1, round(w / 0.6))
        for i in range(n):
            x = -w / 2 + (i + 0.5) * w / n
            o.append(box('door', (w / n - 0.01, 0.012, 0.6), (x, -0.302, 0.1), cab, 0.004)); o.append(box('drw', (w / n - 0.01, 0.012, 0.16), (x, -0.302, 0.72), cab, 0.004))
            o.append(box('bar', (0.22, 0.02, 0.012), (x, -0.315, 0.83), ALU(), 0.004))
    return o

@prop_builder
def k_range(color='#d9dde2'):
    st = metal(color, 0.25); o = [box('body', (0.76, 0.66, 0.9), (0, 0, 0), st, 0.01), box('cooktop', (0.76, 0.66, 0.02), (0, 0, 0.9), BLK(), 0.004)]
    for x in (-0.18, 0.18):
        for y in (-0.15, 0.15):
            o.append(torus('burner', 0.07, 0.012, (x, y, 0.925), metal('#333333', 0.4))); o.append(cyl('cap', 0.04, 0.015, (x, y, 0.92), BLK()))
            o += [rod('grate', (x - 0.12, y, 0.94), (x + 0.12, y, 0.94), 0.006, metal('#222222', 0.5))]
    o.append(box('door', (0.68, 0.02, 0.5), (0, -0.335, 0.18), st, 0.008)); o.append(box('win', (0.5, 0.01, 0.25), (0, -0.345, 0.3), glassm('#222222', 0.8), 0.004))
    o.append(rod('handle', (-0.28, -0.37, 0.74), (0.28, -0.37, 0.74), 0.012, CHROME()))
    for i in range(5): o.append(cyl('knob', 0.022, 0.03, (-0.28 + i * 0.14, -0.34, 0.83), BLK(), rot=(R(90), 0, 0)))
    o.append(box('back', (0.76, 0.06, 0.18), (0, 0.3, 0.9), st, 0.008))
    o.append(lathe('pot', [(0, 0), (0.1, 0), (0.11, 0.02), (0.11, 0.14), (0.115, 0.15), (0, 0.15)], (-0.18, -0.15, 0.93), metal('#c0c4c8', 0.2)))
    o.append(lathe('pan', [(0, 0), (0.11, 0), (0.13, 0.04), (0, 0.04)], (0.18, 0.15, 0.93), BLK())); o.append(rod('ph', (0.3, 0.15, 0.96), (0.5, 0.2, 0.98), 0.01, BLK()))
    return o

@prop_builder
def k_island():
    cab = paint('#2f4a5e', 0.4); top = marble()
    o = [box('cab', (2.2, 0.9, 0.86), (0, 0, 0.04), cab, 0.01), box('kick', (2.16, 0.86, 0.04), (0, 0, 0), BLK(), 0.004), box('top', (2.4, 1.1, 0.04), (0, -0.1, 0.9), top, 0.008)]
    for i in range(4): o.append(box('door', (0.52, 0.012, 0.66), (-0.81 + i * 0.54, 0.452, 0.12), cab, 0.004))
    o.append(box('sink', (0.5, 0.38, 0.02), (0.45, 0.1, 0.93), metal('#b0b5ba', 0.2), 0.008))
    o += tube('tap', [(0.45, 0.32, 0.94), (0.45, 0.32, 1.25), (0.45, 0.18, 1.3), (0.45, 0.12, 1.2)], 0.014, CHROME())
    o.append(box('board', (0.4, 0.25, 0.02), (-0.5, 0.05, 0.94), wood('#c79b6b'), 0.006))
    o += [ellipsoid('veg', (0.035, 0.035, 0.03), (-0.55 + i * 0.07, 0.05, 0.98), plain(['#c0392b', '#2e8b57', '#e67e22'][i % 3], 0.4)) for i in range(3)]
    o.append(lathe('bowl', [(0, 0), (0.07, 0), (0.15, 0.08), (0, 0.02)], (-0.1, -0.2, 0.94), ceramic('#f1efea')))
    o += [ellipsoid('lemon', (0.04, 0.035, 0.035), (-0.1 + 0.05 * math.cos(a), -0.2 + 0.05 * math.sin(a), 1.0), plain('#e8c547', 0.4)) for a in (0, 2.1, 4.2)]
    for x in (-0.7, 0, 0.7): o.append(group(k_bar_stool('#c79b6b'), x, -0.85, 0))
    return o

@prop_builder
def k_fridge2(color='#c0c4c8'):
    st = metal(color, 0.22); o = [box('body', (0.92, 0.75, 1.82), (0, 0, 0), st, 0.02)]
    for sx in (-1, 1):
        o.append(box('door', (0.455, 0.03, 1.15), (sx * 0.23, -0.38, 0.62), st, 0.008)); o.append(rod('h', (sx * 0.03, -0.42, 0.95), (sx * 0.03, -0.42, 1.55), 0.013, CHROME()))
    o.append(box('drawer', (0.91, 0.03, 0.55), (0, -0.38, 0.03), st, 0.008)); o.append(rod('dh', (-0.3, -0.42, 0.5), (0.3, -0.42, 0.5), 0.012, CHROME()))
    o.append(box('disp', (0.18, 0.01, 0.3), (-0.23, -0.4, 1.15), BLK(), 0.01)); o.append(box('dispscr', (0.08, 0.005, 0.04), (-0.23, -0.405, 1.38), emit('#7fd0ff', 1.5), 0.002))
    o.append(ellipsoid('mag', (0.03, 0.005, 0.03), (0.15, -0.4, 1.5), plain('#c0392b'))); o.append(box('note', (0.08, 0.003, 0.1), (0.25, -0.4, 1.42), WHITEP(), 0.001))
    return o

@prop_builder
def k_wine_fridge():
    o = [box('body', (0.6, 0.58, 0.86), (0, 0, 0.04), BLK(), 0.01), box('glass', (0.52, 0.01, 0.74), (0, -0.295, 0.1), glassm('#30353a', 0.45), 0.004),
         box('frame', (0.58, 0.02, 0.82), (0, -0.29, 0.06), metal('#888888', 0.3), 0.006), box('top', (0.62, 0.6, 0.03), (0, 0, 0.9), BLK(), 0.006)]
    for r in range(6):
        for c in range(4):
            o.append(cyl('bot', 0.035, 0.22, (-0.18 + c * 0.12, -0.18, 0.15 + r * 0.12), glassm(['#4a1020', '#d8d0a0', '#2a3a20'][(r + c) % 3], 0.85), rot=(R(90), 0, 0)))
    o.append(box('glow', (0.5, 0.4, 0.005), (0, 0, 0.84), emit('#bfe0ff', 1.2), 0.0))
    return o

@prop_builder
def k_coffee_station():
    o = _counter(1.2, wood('#c79b6b'), paint('#2b2d31', 0.4))
    e = metal('#c8cbcf', 0.2)
    o += [box('esp', (0.42, 0.38, 0.38), (-0.25, 0.05, 0.94), e, 0.04), box('espd', (0.3, 0.02, 0.06), (-0.25, -0.14, 1.08), BLK(), 0.01),
          cyl('gh', 0.03, 0.08, (-0.3, -0.18, 1.08), BLK(), rot=(R(90), 0, 0)), cyl('wand', 0.008, 0.15, (-0.07, -0.12, 1.02), CHROME()),
          lathe('grinder', [(0, 0), (0.08, 0), (0.08, 0.2), (0.06, 0.22), (0.09, 0.38), (0, 0.38)], (0.2, 0.05, 0.94), BLK()),
          lathe('hopper', [(0.04, 0), (0.08, 0.16), (0, 0.17)], (0.2, 0.05, 1.32), glassm('#6b4a32', 0.6))]
    for i in range(3): o.append(lathe('cup', [(0, 0), (0.03, 0), (0.045, 0.07), (0.04, 0.075), (0, 0.01)], (0.38 + i * 0.07, -0.15, 0.94), ceramic(['#f1efea', '#2f4a6b', '#c45a3c'][i])))
    o.append(box('shelf', (1.2, 0.25, 0.03), (0, 0.17, 1.55), wood('#c79b6b'), 0.005))
    for i in range(5): o.append(cyl('jar', 0.05, 0.16, (-0.45 + i * 0.22, 0.17, 1.58), glassm('#b08a5a', 0.6)))
    return o

@prop_builder
def k_drip_coffee():
    m = paint('#2b2d31', 0.35)
    o = [box('base', (0.26, 0.3, 0.05), (0, 0, 0), m, 0.02), box('tower', (0.26, 0.1, 0.38), (0, 0.1, 0), m, 0.02), box('head', (0.26, 0.3, 0.1), (0, 0, 0.36), m, 0.03),
         lathe('carafe', [(0, 0), (0.08, 0), (0.09, 0.05), (0.06, 0.14), (0.05, 0.16), (0, 0.16)], (0, -0.04, 0.05), glassm('#3a2416', 0.7)),
         box('btn', (0.03, 0.01, 0.02), (0.08, -0.15, 0.4), emit('#ff4a3a', 2), 0.004)]
    return o

@prop_builder
def k_kitchen_run(w=3.0, cab='#f1efea', top='#3a3d40'):
    # a full wall of kitchen: base cabinets with sink and range, uppers, a range hood and a backsplash
    cm = paint(cab, 0.35); tm = marble('#3a3d40', '#6a6d70', 0.3) if top == '#3a3d40' else marble(top)
    o = _counter(w, tm, cm)
    o.append(box('splash', (w, 0.015, 0.5), (0, 0.3, 0.94), ceramic('#e7e3da'), 0.002))
    for i in range(int(w / 0.15)):
        o.append(box('grout', (0.004, 0.017, 0.5), (-w / 2 + i * 0.15, 0.3, 0.94), plain('#cfc8b8'), 0.0))
    o.append(box('sink', (0.6, 0.42, 0.02), (-w / 2 + 0.6, 0, 0.93), metal('#b0b5ba', 0.2), 0.008))
    o += tube('tap', [(-w / 2 + 0.6, 0.24, 0.94), (-w / 2 + 0.6, 0.24, 1.22), (-w / 2 + 0.6, 0.1, 1.26), (-w / 2 + 0.6, 0.05, 1.18)], 0.013, CHROME())
    o.append(box('hob', (0.6, 0.5, 0.008), (w / 2 - 0.7, 0, 0.94), glassm('#111111', 0.95), 0.004))
    for x in (-0.13, 0.13):
        for y in (-0.11, 0.11): o.append(torus('ring', 0.07, 0.004, (w / 2 - 0.7 + x, y, 0.95), plain('#555555')))
    o.append(prism('hood', [(-0.32, -0.2), (0.32, -0.2), (0.32, 0.3), (-0.32, 0.3)], 1.55, 0.12, metal('#c0c4c8', 0.25), 0.01))
    o[-1].location.x = w / 2 - 0.7
    o.append(box('chim', (0.25, 0.25, 0.7), (w / 2 - 0.7, 0.18, 1.67), metal('#c0c4c8', 0.25), 0.006))
    for x0, x1 in ((-w / 2, w / 2 - 1.05), (w / 2 - 0.35, w / 2)):
        uw = x1 - x0
        if uw < 0.2: continue
        o.append(box('upper', (uw, 0.35, 0.72), ((x0 + x1) / 2, 0.13, 1.5), cm, 0.006))
        n = max(1, round(uw / 0.5))
        for i in range(n): o.append(box('ud', (uw / n - 0.01, 0.01, 0.7), (x0 + (i + 0.5) * uw / n, -0.045, 1.51), cm, 0.003))
    o.append(box('dw', (0.6, 0.012, 0.7), (-w / 2 + 1.25, -0.303, 0.1), metal('#c8cbcf', 0.25), 0.004))
    o.append(box('board', (0.35, 0.22, 0.02), (0.1, 0.05, 0.94), wood('#c79b6b'), 0.005))
    o.append(lathe('kettle', [(0, 0), (0.08, 0), (0.09, 0.05), (0.07, 0.16), (0.02, 0.2), (0, 0.2)], (0.45, 0.1, 0.94), paint('#c45a3c', 0.25, 0.6)))
    o.append(box('toaster', (0.28, 0.16, 0.18), (-0.15, 0.15, 0.94), metal('#c8cbcf', 0.2), 0.03))
    return o

@prop_builder
def k_pantry():
    m = paint('#f1efea', 0.35); o = [box('body', (0.9, 0.6, 2.2), (0, 0, 0), m, 0.008)]
    for sx in (-1, 1):
        o.append(box('d', (0.445, 0.012, 2.1), (sx * 0.225, -0.302, 0.05), m, 0.004)); o.append(box('h', (0.015, 0.02, 0.4), (sx * 0.04, -0.315, 0.9), ALU(), 0.005))
        for z in (0.4, 1.0, 1.6): o.append(box('panel', (0.36, 0.004, 0.45), (sx * 0.225, -0.31, z), m, 0.006))
    return o

@prop_builder
def k_microwave_cart():
    w = ASH(); o = [box('top', (0.7, 0.45, 0.03), (0, 0, 0.9), w, 0.006), box('mid', (0.7, 0.45, 0.025), (0, 0, 0.45), w, 0.006), box('low', (0.7, 0.45, 0.025), (0, 0, 0.1), w, 0.006)]
    o += [box('leg', (0.035, 0.035, 0.93), (sx * 0.33, sy * 0.2, 0), BLK(), 0.004) for sx in (-1, 1) for sy in (-1, 1)]
    o += [box('mw', (0.5, 0.38, 0.3), (0, 0.02, 0.475), metal('#c8cbcf', 0.25), 0.02), box('mwd', (0.34, 0.01, 0.24), (-0.06, -0.17, 0.505), glassm('#111111', 0.8), 0.005),
          box('mwp', (0.1, 0.01, 0.24), (0.18, -0.17, 0.505), BLK(), 0.005)]
    o.append(box('toaster', (0.28, 0.16, 0.18), (-0.1, 0, 0.93), paint('#c45a3c', 0.3), 0.03))
    o.append(lathe('jar', [(0, 0), (0.06, 0), (0.06, 0.18), (0, 0.19)], (0.2, 0, 0.93), glassm('#b08a5a', 0.6)))
    o.append(rbox('basket', (0.5, 0.3, 0.2), (0, 0, 0.125), plain('#b08a5a', 0.9), 0.03))
    return o

@prop_builder
def k_bins():
    o = []
    for i, (c, lab) in enumerate((('#3a3d40', 'TRASH'), ('#2f6b9a', 'RECYCLE'), ('#4f7f4a', 'COMPOST'))):
        x = (i - 1) * 0.36
        o.append(rbox('bin', (0.32, 0.38, 0.72), (x, 0, 0), paint(c, 0.4), 0.03)); o.append(rbox('lid', (0.33, 0.39, 0.04), (x, 0, 0.72), paint(c, 0.3), 0.02))
        o.append(box('lab', (0.2, 0.005, 0.06), (x, -0.19, 0.55), WHITEP(), 0.002))
    return o

@prop_builder
def k_breakfast_bar():
    w = wood('#c79b6b'); o = [box('top', (1.6, 0.45, 0.04), (0, 0, 1.02), w, 0.008)]
    o += [rod('leg', (sx * 0.72, 0, 0), (sx * 0.72, 0, 1.02), 0.025, BLK()) for sx in (-1, 1)]
    o += [box('foot', (0.06, 0.4, 0.03), (sx * 0.72, 0, 0), BLK(), 0.006) for sx in (-1, 1)]
    o.append(rod('rest', (-0.72, -0.12, 0.25), (0.72, -0.12, 0.25), 0.012, BLK()))
    for x in (-0.45, 0.45): o.append(group(k_bar_stool('#2b2d31'), x, -0.55, 0))
    o.append(cyl('mug', 0.04, 0.095, (0.2, 0.05, 1.06), ceramic('#c9a23a')))
    return o

@prop_builder
def k_snack_wall():
    o = [box('back', (1.6, 0.02, 1.9), (0, 0.16, 0), wood('#d9bf98'), 0.004), box('top', (1.6, 0.35, 0.03), (0, 0, 1.9), wood('#d9bf98'), 0.004)]
    o += [box('side', (0.03, 0.35, 1.93), (sx * 0.8, 0, 0), wood('#d9bf98'), 0.004) for sx in (-1, 1)]
    random.seed(11)
    for r in range(5):
        z = 0.1 + r * 0.36; o.append(box('sh', (1.56, 0.33, 0.02), (0, 0, z), wood('#d9bf98'), 0.004))
        for c in range(6):
            x = -0.65 + c * 0.26
            o.append(lathe('jar', [(0, 0), (0.08, 0), (0.08, 0.24), (0.05, 0.26), (0, 0.26)], (x, -0.02, z + 0.02), glassm('#e8e2d6', 0.4)))
            o.append(cyl('snack', 0.07, 0.16, (x, -0.02, z + 0.03), plain(random.choice(['#c98a4a', '#e8c547', '#7a2e2e', '#3e6b3f', '#e07a5f', '#6b4a32']), 0.8)))
            o.append(cyl('lid', 0.06, 0.03, (x, -0.02, z + 0.27), WALNUT()))
    return o

@prop_builder
def k_kegerator():
    o = [box('body', (0.62, 0.65, 0.95), (0, 0, 0.05), metal('#b0b5ba', 0.25), 0.012), box('top', (0.64, 0.66, 0.03), (0, 0, 1.0), BLK(), 0.006),
         box('drip', (0.5, 0.15, 0.03), (0, -0.25, 1.03), CHROME(), 0.006), cyl('tower', 0.06, 0.35, (0, -0.05, 1.03), CHROME())]
    for i, c in enumerate(('#c9a23a', '#3a1f14', '#d8c26a')):
        x = (i - 1) * 0.12
        o.append(rod('tap', (x, -0.05, 1.3), (x, -0.16, 1.3), 0.012, CHROME())); o.append(cyl('handle', 0.016, 0.16, (x, -0.16, 1.3), paint(c, 0.4)))
    o += [cyl('caster', 0.03, 0.05, (sx * 0.25, sy * 0.25, 0), BLK()) for sx in (-1, 1) for sy in (-1, 1)]
    o.append(lathe('glass', [(0, 0), (0.03, 0), (0.04, 0.15), (0, 0.15)], (0.18, -0.25, 1.06), glassm('#d8a23a', 0.7)))
    return o

@prop_builder
def k_communal_table():
    w = wood('#a87b52', 0.5); o = [box('top', (3.2, 1.1, 0.06), (0, 0, 0.7), w, 0.01)]
    for sx in (-1, 1): o += tube('frame', [(sx * 1.4, -0.45, 0), (sx * 1.4, -0.45, 0.7), (sx * 1.4, 0.45, 0.7), (sx * 1.4, 0.45, 0)], 0.025, BLK())
    for sy, rz in ((-0.8, 0), (0.8, 180)):
        o.append(group([box('bench', (2.8, 0.35, 0.05), (0, 0, 0.42), w, 0.01)] + [box('bl', (0.05, 0.3, 0.42), (sx * 1.2, 0, 0), BLK(), 0.006) for sx in (-1, 1)], 0, sy, rz))
    o.append(box('lap', (0.33, 0.23, 0.015), (-0.8, -0.2, 0.76), ALU(), 0.005)); o.append(box('lapscr', (0.33, 0.01, 0.22), (-0.8, -0.09, 0.765), screen(), 0.004, rot=(R(-15), 0, 0)))
    o.append(cyl('mug', 0.04, 0.095, (0.6, 0.2, 0.76), ceramic('#c45a3c'))); o += plant_ball(0, 0, 0.92, 0.12, 2, 8)
    o.append(cyl('pot', 0.06, 0.12, (0, 0, 0.76), ceramic()))
    return o

# ============================ BATHROOM ============================
@prop_builder
def k_clawfoot():
    c = ceramic('#f4f2ee')
    o = [lathe('tub', [(0.0, 0.18), (0.3, 0.2), (0.38, 0.35), (0.4, 0.6), (0.43, 0.65), (0.36, 0.63), (0.33, 0.4), (0.0, 0.35)], (0, 0, 0), c, segs=40)]
    o[0].scale = (1.0, 2.0, 1.0)
    o.append(lathe('water', [(0, 0), (0.33, 0), (0, 0.001)], (0, 0, 0.55), water(), segs=40)); o[-1].scale = (1.0, 2.0, 1.0)
    o += [lathe('foot', [(0, 0), (0.05, 0), (0.03, 0.08), (0.04, 0.2), (0, 0.2)], (sx * 0.28, sy * 0.55, 0), BRASS()) for sx in (-1, 1) for sy in (-1, 1)]
    o += tube('tap', [(0, 0.82, 0.55), (0, 0.82, 0.8), (0, 0.72, 0.82)], 0.014, BRASS())
    o.append(rbox('towel', (0.3, 0.12, 0.06), (0.3, 0.3, 0.62), fabric('#e8e2d6'), 0.03, rot=(0, R(-60), 0)))
    return o

@prop_builder
def k_shower():
    g = glassm('#d8e8ee', 0.22); o = [box('tray', (1.0, 1.0, 0.08), (0, 0, 0), ceramic(), 0.02), box('drain', (0.08, 0.08, 0.004), (0, 0, 0.08), metal('#999999', 0.2), 0.001)]
    o.append(box('wallb', (1.0, 0.05, 2.1), (0, 0.48, 0.08), ceramic('#e7e3da'), 0.003)); o.append(box('walll', (0.05, 1.0, 2.1), (-0.48, 0, 0.08), ceramic('#e7e3da'), 0.003))
    for i in range(7):
        o.append(box('tile', (1.0, 0.052, 0.004), (0, 0.48, 0.08 + i * 0.3), plain('#cfc8b8'), 0.0)); o.append(box('tile', (0.052, 1.0, 0.004), (-0.48, 0, 0.08 + i * 0.3), plain('#cfc8b8'), 0.0))
    o.append(box('gf', (0.02, 0.95, 2.0), (0.49, 0, 0.08), g, 0.003)); o.append(box('gd', (0.6, 0.02, 2.0), (0.18, -0.49, 0.08), g, 0.003))
    o.append(rod('bar', (0.49, -0.49, 2.08), (0.49, 0.48, 2.08), 0.01, CHROME()))
    o += tube('arm', [(0, 0.46, 1.9), (0, 0.3, 2.0)], 0.012, CHROME()); o.append(cyl('head', 0.1, 0.02, (0, 0.3, 1.98), CHROME()))
    o.append(cyl('valve', 0.05, 0.03, (0, 0.46, 1.1), CHROME(), rot=(R(90), 0, 0)))
    o.append(box('niche', (0.3, 0.1, 0.02), (-0.2, 0.42, 1.2), marble(), 0.004))
    for i in range(3): o.append(cyl('bottle', 0.025, 0.14, (-0.3 + i * 0.07, 0.42, 1.22), plain(['#2f4a6b', '#e8e2d6', '#c45a3c'][i], 0.3)))
    return o

@prop_builder
def k_toilet():
    c = ceramic()
    o = [lathe('base', [(0.0, 0), (0.12, 0), (0.1, 0.2), (0.16, 0.38), (0, 0.38)], (0, -0.05, 0), c), lathe('bowl', [(0.0, 0.3), (0.18, 0.36), (0.19, 0.4), (0, 0.4)], (0, -0.08, 0), c),
         box('tank', (0.4, 0.18, 0.38), (0, 0.2, 0.38), c, 0.03), box('lid', (0.42, 0.2, 0.03), (0, 0.2, 0.76), c, 0.01), cyl('btn', 0.025, 0.01, (0, 0.2, 0.79), CHROME())]
    o[1].scale = (1.0, 1.3, 1.0); o[0].scale = (1.0, 1.25, 1.0)
    o.append(lathe('seat', [(0.14, 0.0), (0.19, 0.0), (0.19, 0.02), (0.14, 0.02)], (0, -0.08, 0.4), WHITEP())); o[-1].scale = (1.0, 1.3, 1.0)
    o.append(cyl('roll', 0.055, 0.1, (0.32, 0.1, 0.6), WHITEP(), rot=(0, R(90), 0)))
    return o

@prop_builder
def k_bath_vanity():
    w = wood('#6b4a32', 0.4); o = [box('cab', (1.0, 0.5, 0.55), (0, 0, 0.3), w, 0.008), box('top', (1.02, 0.52, 0.03), (0, 0, 0.85), marble(), 0.005)]
    for sx in (-1, 1): o.append(box('d', (0.48, 0.01, 0.5), (sx * 0.245, -0.252, 0.32), w, 0.004)); o.append(box('h', (0.1, 0.02, 0.012), (sx * 0.245, -0.262, 0.75), BRASS(), 0.004))
    o.append(lathe('basin', [(0, 0), (0.08, 0), (0.18, 0.1), (0.19, 0.13), (0.17, 0.13), (0, 0.03)], (0, 0, 0.88), ceramic(), segs=40))
    o += tube('tap', [(0, 0.2, 0.88), (0, 0.2, 1.12), (0, 0.1, 1.14)], 0.012, BRASS())
    o.append(box('mirror', (0.8, 0.03, 0.8), (0, 0.24, 1.25), mirror(), 0.01)); o.append(box('mf', (0.84, 0.025, 0.84), (0, 0.255, 1.23), BRASS(), 0.01))
    o.append(cyl('soap', 0.03, 0.14, (0.35, 0.1, 0.88), glassm('#c9a23a', 0.8)))
    o.append(box('sconce', (0.06, 0.06, 0.2), (0.48, 0.22, 1.5), emit('#ffdcaa', 2), 0.02))
    return o

@prop_builder
def k_towel_rack():
    o = tube('rack', [(-0.25, 0, 0), (-0.25, 0, 1.0), (0.25, 0, 1.0), (0.25, 0, 0)], 0.012, BRASS())
    o += [rod('bar', (-0.25, 0, z), (0.25, 0, z), 0.01, BRASS()) for z in (0.45, 0.75)]
    o += [lathe('foot', [(0, 0), (0.05, 0), (0, 0.02)], (sx * 0.25, 0, 0), BRASS()) for sx in (-1, 1)]
    o.append(box('towel', (0.46, 0.04, 0.55), (0, 0, 0.45), fabric('#e8e2d6', 0.95), 0.02)); o.append(box('towel2', (0.44, 0.045, 0.3), (0, 0.01, 0.6), fabric('#5f8f8a', 0.95), 0.02))
    return o

# ============================ LIGHTING ============================
@prop_builder
def k_arc_lamp():
    o = [box('base', (0.32, 0.32, 0.12), (0, 0, 0), marble('#f0ece4', '#b8b2a6'), 0.02)]
    pts = [(0, 0, 0.12), (0.05, 0, 1.0), (0.25, 0, 1.7), (0.55, 0, 2.0), (0.85, 0, 2.0), (1.1, 0, 1.85)]
    o += tube('arc', pts, 0.012, CHROME())
    o.append(lathe('shade', [(0.0, 0.25), (0.08, 0.24), (0.2, 0.08), (0.22, 0.0)], (1.1, 0, 1.55), CHROME(), cap=False))
    o.append(ellipsoid('bulb', (0.06, 0.06, 0.06), (1.1, 0, 1.6), emit('#fff0d0', 6)))
    return o

@prop_builder
def k_tripod_lamp():
    w = WALNUT(); o = []
    for a in (90, 210, 330): o.append(rod('leg', (0, 0, 1.15), (0.32 * math.cos(R(a)), 0.32 * math.sin(R(a)), 0), 0.015, w))
    o.append(lathe('shade', [(0.26, 0), (0.24, 0.35)], (0, 0, 1.1), emit('#ffd9a0', 1.2, '#efe6d2'), cap=False, segs=40))
    o.append(torus('rim', 0.26, 0.005, (0, 0, 1.1), BRASS()))
    return o

@prop_builder
def k_torchiere():
    return [lathe('base', [(0, 0), (0.15, 0), (0.15, 0.02), (0.02, 0.04), (0, 0.04)], (0, 0, 0), BLK()), cyl('pole', 0.012, 1.6, (0, 0, 0.03), BLK()),
            lathe('bowl', [(0.02, 0), (0.18, 0.12), (0.2, 0.14)], (0, 0, 1.62), glassm('#f1e7d0', 0.5, frosted=True), cap=False),
            cyl('glow', 0.17, 0.005, (0, 0, 1.75), emit('#fff0d0', 4))]

@prop_builder
def k_paper_lantern():
    o = [cyl('pole', 0.01, 1.2, (0, 0, 0.02), BLK()), cyl('base', 0.14, 0.02, (0, 0, 0), BLK())]
    o.append(ellipsoid('lantern', (0.26, 0.26, 0.3), (0, 0, 1.4), emit('#ffe2b0', 1.6, '#f4efe4')))
    for i in range(6): o.append(torus('rib', 0.26 * math.sqrt(max(0.01, 1 - ((i - 2.5) / 3.0) ** 2)), 0.003, (0, 0, 1.4 + (i - 2.5) * 0.09), plain('#d8ccb5')))
    return o

@prop_builder
def k_table_lamp():
    o = k_side_table('square')
    o.append(lathe('base', [(0, 0), (0.09, 0), (0.12, 0.12), (0.06, 0.3), (0.015, 0.32), (0, 0.32)], (-0.06, 0.06, 0.58), ceramic('#2c5b63')))
    o.append(lathe('shade', [(0.2, 0), (0.13, 0.22)], (-0.06, 0.06, 0.88), emit('#ffd9a0', 1.3, '#efe6d2'), cap=False))
    return o

@prop_builder
def k_neon_sign(word='OPEN', color='#ff4fa3'):
    bw = max(1.2, 0.21 * len(word) + 0.25)
    o = [box('board', (bw, 0.03, 0.45), (0, 0.02, 1.4), glassm('#ffffff', 0.15), 0.01)]
    t = text('neon', word, 0.32, (0, -0.01, 1.48), emit(color, 8), extrude=0.012); o.append(t)
    return o

@prop_builder
def k_pendant_set():
    # a hanging trio of pendants over nothing: it is placed above a table or island
    o = [box('canopy', (1.4, 0.1, 0.04), (0, 0, 2.6), BLK(), 0.01)]
    for x in (-0.5, 0, 0.5):
        o.append(rod('cord', (x, 0, 2.6), (x, 0, 1.75), 0.004, BLK()))
        o.append(lathe('shade', [(0.0, 0.25), (0.04, 0.25), (0.06, 0.2), (0.17, 0.02), (0.18, 0.0)], (x, 0, 1.5), BRASS(), cap=False))
        o.append(ellipsoid('bulb', (0.05, 0.05, 0.05), (x, 0, 1.53), emit('#fff0d0', 6)))
    return o

# ============================ DECOR ============================
def _canvas(w, h, seed):
    random.seed(seed); o = [box('canvas', (w, 0.04, h), (0, 0, 0), WHITEP(), 0.004)]
    pal = random.choice([['#c0703a', '#2f4a6b', '#e8c547', '#e8e2d6'], ['#3e6b4f', '#d9cbb3', '#1f3b4d', '#c45a3c'], ['#7a2e2e', '#d6c7a1', '#2b2d31', '#c9a23a']])
    for i in range(5):
        cw, ch = random.uniform(0.15, 0.5) * w, random.uniform(0.15, 0.5) * h
        o.append(box('blk', (cw, 0.005, ch), (random.uniform(-0.5, 0.5) * (w - cw), -0.021 - i * 0.001, random.uniform(0.05, 0.95) * (h - ch)), paint(pal[i % 4], 0.7), 0.002))
    return o

@prop_builder
def k_wall_art(w=1.2, h=0.9, seed=1, frame='#1e2024'):
    o = [box('frame', (w + 0.06, 0.035, h + 0.06), (0, 0.01, 1.07), paint(frame, 0.4), 0.006)]
    for p in _canvas(w, h, seed): p.location.z += 1.1; o.append(p)
    return o

@prop_builder
def k_gallery_wall():
    o = []; random.seed(8)
    for i, (x, z, w, h) in enumerate(((-0.6, 1.3, 0.45, 0.6), (-0.05, 1.55, 0.5, 0.38), (0.5, 1.3, 0.35, 0.45), (-0.05, 1.05, 0.5, 0.38), (0.55, 0.9, 0.3, 0.3), (-0.6, 0.85, 0.35, 0.35))):
        o.append(box('fr', (w + 0.04, 0.03, h + 0.04), (x, 0.01, z - 0.02), paint(['#1e2024', '#c9a23a', '#f1efea'][i % 3], 0.35), 0.005))
        o.append(box('mat', (w - 0.04, 0.005, h - 0.04), (x, -0.008, z + 0.0), WHITEP(), 0.001))
        for p in _canvas(w - 0.12, h - 0.12, i + 30)[1:3]: p.location.x += x; p.location.z += z + 0.04; p.location.y -= 0.0; o.append(p)
    return o

@prop_builder
def k_round_mirror():
    return [lathe('m', [(0, 0), (0.42, 0), (0.42, 0.01), (0, 0.01)], (0, 0.02, 1.45), mirror(), segs=48, rot=(R(90), 0, 0)),
            torus('f', 0.43, 0.02, (0, 0.02, 1.45), BRASS(), rot=(R(90), 0, 0), seg=48)]

@prop_builder
def k_wall_clock():
    o = [lathe('face', [(0, 0), (0.22, 0), (0.22, 0.03), (0, 0.03)], (0, 0.02, 1.7), WHITEP(), segs=48, rot=(R(90), 0, 0)),
         torus('rim', 0.225, 0.02, (0, 0.0, 1.7), WALNUT(), rot=(R(90), 0, 0), seg=48)]
    for i in range(12):
        a = i * 30; o.append(box('tick', (0.012, 0.005, 0.035), (0.18 * math.sin(R(a)), -0.012, 1.7 + 0.18 * math.cos(R(a)) - 0.017), BLK(), 0.001, rot=(0, R(a), 0)))
    o.append(box('hh', (0.014, 0.006, 0.1), (0, -0.016, 1.7), BLK(), 0.002, rot=(0, R(60), 0))); o.append(box('mh', (0.01, 0.006, 0.15), (0, -0.018, 1.7), BLK(), 0.002, rot=(0, R(-30), 0)))
    return o

@prop_builder
def k_globe():
    w = WALNUT()
    o = [lathe('stand', [(0, 0), (0.2, 0), (0.2, 0.03), (0.05, 0.06), (0.04, 0.6), (0, 0.6)], (0, 0, 0), w), torus('meridian', 0.27, 0.01, (0, 0, 0.9), BRASS(), rot=(R(90), R(23), 0))]
    o.append(ellipsoid('globe', (0.25, 0.25, 0.25), (0, 0, 0.9), paint('#3f6f8f', 0.3)))
    random.seed(2)
    for i in range(9):
        a = random.uniform(0, 6.28); e = random.uniform(-0.8, 0.9)
        o.append(ellipsoid('land', (0.07, 0.07, 0.05), (0.22 * math.cos(a) * math.cos(e), 0.22 * math.sin(a) * math.cos(e), 0.9 + 0.22 * math.sin(e)), paint('#c9b88a', 0.6)))
    return o

@prop_builder
def k_sculpture():
    o = [box('plinth', (0.4, 0.4, 0.9), (0, 0, 0), WHITEP(), 0.01)]
    o.append(torus('s1', 0.18, 0.05, (0, 0, 1.15), BRASS(), rot=(R(70), 0, R(30))))
    o.append(ellipsoid('s2', (0.08, 0.08, 0.08), (0, 0, 0.98), BRASS()))
    return o

@prop_builder
def k_flower_vase():
    o = [lathe('vase', [(0, 0), (0.08, 0), (0.12, 0.12), (0.06, 0.3), (0.07, 0.36), (0, 0.36)], (0, 0, 0), ceramic('#e8e2d6'))]
    random.seed(4)
    for i in range(9):
        a = random.uniform(0, 6.28); r = random.uniform(0.05, 0.18); h = random.uniform(0.6, 0.85)
        tip = (r * math.cos(a), r * math.sin(a), h)
        o.append(rod('stem', (0, 0, 0.3), tip, 0.004, LEAFA()))
        o.append(ellipsoid('bloom', (0.05, 0.05, 0.04), tip, plain(random.choice(['#e07a5f', '#f2cc8f', '#f4f1de', '#d16ba5']), 0.6)))
    o += plant_ball(0, 0, 0.45, 0.14, 3, 6)
    return o

@prop_builder
def k_pampas():
    o = [lathe('vase', [(0, 0), (0.12, 0), (0.16, 0.2), (0.08, 0.5), (0.09, 0.55), (0, 0.55)], (0, 0, 0), ceramic('#c4b59a'))]
    random.seed(6)
    for i in range(9):
        a = random.uniform(0, 6.28); r = random.uniform(0.1, 0.35); h = random.uniform(1.3, 1.7); tip = (r * math.cos(a), r * math.sin(a), h)
        o.append(rod('st', (0, 0, 0.5), tip, 0.005, plain('#b8a27a')))
        o.append(ellipsoid('plume', (0.05, 0.05, 0.18), tip, fabric('#e9dcc3', 1.0), rot=(math.atan2(r, h) * math.sin(a) * -1, math.atan2(r, h) * math.cos(a), 0)))
    return o

@prop_builder
def k_fireplace():
    o = [box('surround', (1.6, 0.35, 1.15), (0, 0, 0), marble('#f0ece4', '#a9a49a'), 0.01), box('mantel', (1.75, 0.42, 0.06), (0, -0.02, 1.15), marble('#f0ece4', '#a9a49a'), 0.01),
         box('firebox', (0.95, 0.05, 0.65), (0, -0.16, 0.18), BLK(), 0.005)]
    o.append(box('glow', (0.85, 0.02, 0.12), (0, -0.19, 0.22), emit('#ff7a2a', 6), 0.005))
    random.seed(1)
    for i in range(5): o.append(ellipsoid('flame', (0.06, 0.01, 0.14), (-0.3 + i * 0.15, -0.2, 0.36), emit('#ffb040', 5)))
    for x in (-0.25, 0.1): o.append(cyl('log', 0.05, 0.4, (x, -0.2, 0.25), wood('#5a3a26'), rot=(0, R(90), 0)))
    o.append(box('art', (0.8, 0.03, 0.6), (0, 0.12, 1.21), paint('#2f4a6b', 0.6), 0.008)); o.append(cyl('candle', 0.04, 0.2, (0.6, 0, 1.21), ceramic('#efe6d2')))
    return o

@prop_builder
def k_guitar():
    o = [rod('st1', (0, 0.1, 0), (0, 0.0, 0.6), 0.01, BLK()), rod('st2', (-0.12, -0.08, 0), (0, 0.0, 0.25), 0.01, BLK()), rod('st3', (0.12, -0.08, 0), (0, 0.0, 0.25), 0.01, BLK())]
    b = wood('#c98a4a', 0.3, coat=0.8)
    pts = []
    for i in range(48):
        t = 2 * math.pi * i / 48; z = 0.27 * math.sin(t); bulge = 0.19 if z < 0 else 0.15
        waist = 1 - 0.28 * math.exp(-((z - 0.02) / 0.05) ** 2)
        pts.append((bulge * math.cos(t) * waist, z))
    body = prism('body', pts, 0, 0.1, b, 0.015); body.rotation_euler = (R(80), 0, 0); body.location = (0, 0.03, 0.42); o.append(body)
    o.append(cyl('hole', 0.045, 0.01, (0, -0.075, 0.47), BLK(), rot=(R(80), 0, 0)))
    o.append(box('neck', (0.05, 0.03, 0.5), (0, 0.03, 0.72), WALNUT(), 0.005, rot=(R(10), 0, 0))); o.append(box('head', (0.07, 0.025, 0.16), (0, 0.065, 1.2), EBONY(), 0.005, rot=(R(15), 0, 0)))
    return o

@prop_builder
def k_turntable():
    o = k_sideboard('#c79b6b')
    o = drop(o, ('record', 'vinyl', 'vase'))
    o += [box('tt', (0.45, 0.35, 0.1), (-0.35, 0, 0.8), WALNUT(), 0.01), cyl('platter', 0.15, 0.015, (-0.38, 0, 0.9), BLK(), verts=40), cyl('label', 0.04, 0.017, (-0.38, 0, 0.9), paint('#c45a3c')),
          rod('arm', (-0.2, 0.12, 0.93), (-0.3, -0.08, 0.93), 0.005, CHROME())]
    for sx in (0.25, 0.65): o.append(box('spk', (0.2, 0.22, 0.34), (sx, 0, 0.8), WALNUT(), 0.01)); o.append(cyl('cone', 0.06, 0.01, (sx, -0.11, 0.9), BLK(), rot=(R(90), 0, 0)))
    o.append(box('crate', (0.4, 0.3, 0.3), (0, 0.6, 0), wood('#d9bf98'), 0.008))
    return o

@prop_builder
def k_piano():
    b = paint('#121214', 0.15, coat=1.0)
    o = [box('body', (1.5, 0.6, 1.25), (0, 0.1, 0), b, 0.01), box('keybed', (1.4, 0.28, 0.06), (0, -0.28, 0.7), b, 0.008), box('keys', (1.3, 0.16, 0.02), (0, -0.33, 0.76), ceramic('#f6f4ef'), 0.003)]
    for i in range(36):
        if i % 7 in (2, 6): continue
        o.append(box('bk', (0.012, 0.1, 0.02), (-0.63 + i * 0.036, -0.3, 0.78), BLK(), 0.002))
    o.append(box('lid', (1.5, 0.62, 0.03), (0, 0.1, 1.25), b, 0.006)); o.append(box('music', (0.6, 0.02, 0.25), (0, -0.12, 0.85), WHITEP(), 0.004, rot=(R(-12), 0, 0)))
    o += [box('leg', (0.06, 0.06, 0.7), (sx * 0.68, -0.35, 0), b, 0.01) for sx in (-1, 1)]
    o.append(group([box('bench', (0.8, 0.35, 0.05), (0, 0, 0.46), b, 0.01)] + legs4(0.35, 0.14, 0.46, 0.02, b), 0, -0.85, 0))
    o.append(cyl('candel', 0.05, 0.25, (0.55, 0.2, 1.28), BRASS()))
    return o

@prop_builder
def k_grand_piano():
    b = paint('#121214', 0.15, coat=1.0)
    pts = [(-0.75, -0.75), (0.75, -0.75), (0.75, 0.2)] + [(0.75 - 0.75 * (1 - math.cos(t)), 0.2 + 1.2 * math.sin(t)) for t in [i * math.pi / 16 for i in range(1, 9)]] + [(-0.75, 0.9)]
    o = [prism('body', pts, 0.62, 0.32, b, 0.01)]
    o.append(prism('lid', pts, 0.95, 0.02, b, 0.005)); o[-1].rotation_euler = (R(-28), 0, 0); o[-1].location = (0, -0.5, 1.0)
    o.append(box('keys', (1.3, 0.18, 0.02), (0, -0.84, 0.8), ceramic('#f6f4ef'), 0.003)); o.append(box('keybed', (1.4, 0.2, 0.1), (0, -0.84, 0.7), b, 0.006))
    for i in range(36):
        if i % 7 in (2, 6): continue
        o.append(box('bk', (0.012, 0.1, 0.02), (-0.63 + i * 0.036, -0.81, 0.82), BLK(), 0.002))
    o += [lathe('leg', [(0, 0), (0.05, 0), (0.06, 0.05), (0.04, 0.62), (0, 0.62)], loc, b) for loc in ((-0.65, -0.6, 0), (0.65, -0.6, 0), (-0.4, 0.85, 0))]
    o.append(group([box('bench', (0.8, 0.35, 0.05), (0, 0, 0.46), b, 0.01)] + legs4(0.35, 0.14, 0.46, 0.02, b), 0, -1.3, 0))
    return o

@prop_builder
def k_dog_bed():
    f = fabric('#8a7a66')
    o = [lathe('bed', [(0, 0), (0.42, 0), (0.45, 0.08), (0.42, 0.2), (0.33, 0.2), (0.32, 0.08), (0, 0.08)], (0, 0, 0), f, segs=40)]
    o[0].scale = (1.2, 1.0, 1.0)
    d = fabric('#c9a36a', 0.95)
    o += [ellipsoid('body', (0.25, 0.15, 0.12), (0, 0.02, 0.18), d), ellipsoid('head', (0.09, 0.08, 0.08), (0.22, -0.1, 0.2), d), ellipsoid('snout', (0.05, 0.04, 0.035), (0.3, -0.13, 0.18), d),
          ellipsoid('ear', (0.04, 0.02, 0.06), (0.2, -0.04, 0.26), fabric('#8a6a46', 0.95)), ellipsoid('nose', (0.015, 0.012, 0.012), (0.35, -0.14, 0.19), BLK())]
    o.append(torus('toy', 0.05, 0.018, (-0.35, -0.3, 0.02), paint('#e8443a', 0.4)))
    return o

@prop_builder
def k_cat_tree():
    s = fabric('#c9bfae', 0.98); o = [box('base', (0.6, 0.6, 0.05), (0, 0, 0), s, 0.01)]
    o += [cyl('post', 0.05, 1.2, (-0.15, -0.1, 0.05), plain('#b8a27a', 1.0)), cyl('post2', 0.05, 0.7, (0.18, 0.15, 0.05), plain('#b8a27a', 1.0))]
    o += [cyl('plat', 0.22, 0.04, (-0.15, -0.1, 1.25), s), cyl('plat2', 0.2, 0.04, (0.18, 0.15, 0.75), s), box('cave', (0.4, 0.4, 0.3), (0.1, 0.05, 0.05), s, 0.05)]
    o.append(cyl('door', 0.1, 0.01, (0.1, -0.155, 0.2), BLK(), rot=(R(90), 0, 0)))
    c = fabric('#4a4a4a', 0.95)
    o += [ellipsoid('cat', (0.16, 0.1, 0.08), (-0.15, -0.1, 1.33), c), ellipsoid('ch', (0.06, 0.06, 0.055), (-0.03, -0.14, 1.37), c),
          ellipsoid('e1', (0.015, 0.01, 0.025), (-0.01, -0.12, 1.42), c), ellipsoid('e2', (0.015, 0.01, 0.025), (-0.05, -0.12, 1.42), c)]
    o.append(ellipsoid('ball', (0.04, 0.04, 0.04), (0.2, 0.15, 0.6), paint('#e8443a', 0.4)))
    return o

@prop_builder
def k_trophy_case():
    o = k_tall_cabinet('#3a2a20', True)
    o = drop(o, ('dish',))
    for i in range(4):
        z = 0.12 + i * 0.47
        for k in range(3):
            x = -0.25 + k * 0.25
            o.append(lathe('cup', [(0, 0), (0.04, 0), (0.04, 0.03), (0.01, 0.05), (0.01, 0.12), (0.06, 0.16), (0.06, 0.24), (0, 0.22)], (x, 0, z + 0.02), BRASS()) if (i + k) % 2 == 0
                     else box('plaque', (0.14, 0.03, 0.18), (x, 0.05, z + 0.02), WALNUT(), 0.005, rot=(R(-10), 0, 0)))
    return o

@prop_builder
def k_world_map():
    o = [box('frame', (1.8, 0.04, 1.05), (0, 0.02, 0.95), BLK(), 0.006), box('sea', (1.72, 0.005, 0.97), (0, -0.002, 0.99), paint('#d9cbb3', 0.8), 0.001)]
    for (x, z, w, h) in ((-0.55, 1.55, 0.4, 0.28), (-0.4, 1.15, 0.18, 0.35), (0.05, 1.55, 0.25, 0.18), (0.1, 1.2, 0.25, 0.35), (0.45, 1.5, 0.45, 0.28), (0.6, 1.1, 0.18, 0.12)):
        o.append(ellipsoid('land', (w / 2, 0.004, h / 2), (x, -0.006, z), paint('#7a8c6a', 0.8)))
    for (x, z) in ((-0.5, 1.45), (0.1, 1.6), (0.55, 1.4)): o.append(ellipsoid('pin', (0.015, 0.02, 0.015), (x, -0.02, z), paint('#c0392b', 0.3)))
    return o

@prop_builder
def k_flag_stand(color='#b22234'):
    return SC.PROPS['flag'](color)

# ============================ PLANTS ============================
def _pot(r, h, m, soil=True):
    o = [lathe('pot', [(0, 0), (r * 0.8, 0), (r, h * 0.9), (r * 1.04, h), (r * 0.94, h), (r * 0.9, h * 0.95), (0, h * 0.95)], (0, 0, 0), m)]
    return o

@prop_builder
def k_snake_plant():
    o = _pot(0.16, 0.32, ceramic('#2b2d31')); random.seed(12)
    for i in range(12):
        a = random.uniform(0, 6.28); rr = random.uniform(0, 0.09); h = random.uniform(0.45, 0.8)
        b = box('blade', (0.07, 0.012, h), (rr * math.cos(a), rr * math.sin(a), 0.28), plain(random.choice(['#3e6b3f', '#4f7f4a', '#5d7d3a']), 0.5), 0.005, rot=(random.uniform(-0.15, 0.15), random.uniform(-0.15, 0.15), a))
        md = b.modifiers.new('tip', 'SIMPLE_DEFORM'); md.deform_method = 'TAPER'; md.factor = -1.6; md.deform_axis = 'Z'
        o.append(b)
    return o

@prop_builder
def k_monstera():
    o = _pot(0.22, 0.38, ceramic('#e8e2d6')); random.seed(13)
    for i in range(11):
        a = random.uniform(0, 6.28); h = random.uniform(0.7, 1.25); r = random.uniform(0.15, 0.4)
        tip = (r * math.cos(a), r * math.sin(a), h)
        o.append(rod('stem', (0, 0, 0.35), tip, 0.008, LEAFA()))
        o.append(leaf('leaf', 0.42, 0.36, tip, a, random.uniform(-0.6, 0.2), random.choice([LEAFA(), LEAFB()]), 0.5))
    return o

@prop_builder
def k_cactus_trio():
    o = []
    for i, (x, y, h) in enumerate(((-0.15, 0, 0.45), (0.12, 0.08, 0.3), (0.05, -0.15, 0.6))):
        for p in _pot(0.09, 0.15, ceramic(['#c45a3c', '#e8e2d6', '#2f4a6b'][i])): p.location = (x, y, 0); o.append(p)
        c = plain('#4f7f4a', 0.7)
        o.append(lathe('cac', [(0, 0), (0.05, 0), (0.06, h * 0.3), (0.055, h * 0.8), (0.03, h), (0, h)], (x, y, 0.13), c, segs=16))
        if h > 0.4: o += [ellipsoid('arm', (0.03, 0.03, 0.08), (x + 0.07, y, 0.13 + h * 0.55), c), ellipsoid('arm2', (0.03, 0.03, 0.07), (x - 0.07, y, 0.13 + h * 0.7), c)]
    return o

@prop_builder
def k_olive_tree():
    o = _pot(0.24, 0.45, paint('#d9d4ca', 0.85)); random.seed(14)
    o += tube('trunk', [(0, 0, 0.4), (0.03, 0, 0.9), (-0.02, 0.02, 1.3)], 0.035, wood('#8a7a66', 0.9), joints=True)
    for k in range(4):
        cx, cy, cz = random.uniform(-0.25, 0.25), random.uniform(-0.25, 0.25), random.uniform(1.3, 1.75)
        for j in range(26):
            a = random.uniform(0, 6.28); e = random.uniform(-0.5, 0.9); r = random.uniform(0.12, 0.24)
            o.append(leaf('ol', 0.17, 0.045, (cx + r * math.cos(a) * math.cos(e), cy + r * math.sin(a) * math.cos(e), cz + r * math.sin(e)), a, random.uniform(-0.5, 0.5), plain(random.choice(['#7d8f6a', '#93a37f', '#6b7d5a']), 0.6), 0.2))
    return o

@prop_builder
def k_palm():
    o = _pot(0.24, 0.45, ceramic('#2b2d31')); random.seed(15)
    for i in range(10):
        a = random.uniform(0, 6.28); h = random.uniform(1.1, 1.7); r = random.uniform(0.25, 0.5)
        tip = (r * math.cos(a), r * math.sin(a), h)
        o.append(rod('stem', (0, 0, 0.4), tip, 0.01, LEAFA()))
        for k in range(8):
            t = 0.4 + k * 0.08
            p = (tip[0] * (1 + t * 0.4), tip[1] * (1 + t * 0.4), h - t * 0.3)
            for s in (-1, 1): o.append(leaf('fr', 0.3, 0.05, p, a + s * 1.2, 0.5, LEAFB(), 0.3))
    return o

@prop_builder
def k_bonsai():
    o = [box('stand', (0.45, 0.35, 0.6), (0, 0, 0), WALNUT(), 0.01), box('tray', (0.38, 0.25, 0.06), (0, 0, 0.6), ceramic('#2f4a6b'), 0.01)]
    o += tube('tr', [(0, 0, 0.66), (0.05, 0, 0.75), (-0.05, 0.02, 0.85), (0.08, 0, 0.92)], 0.02, wood('#5a4a3a', 0.9))
    for (x, z, r) in ((0.08, 0.98, 0.1), (-0.08, 0.9, 0.08), (0.0, 1.03, 0.07)): o += plant_ball(x, 0, z, r, int(x * 100) + 50, 10, LEAFB())
    return o

@prop_builder
def k_planter_box(w=1.6):
    o = [box('box', (w, 0.4, 0.5), (0, 0, 0), wood('#8a6a4f', 0.8), 0.01), box('soil', (w - 0.06, 0.34, 0.02), (0, 0, 0.47), SOIL(), 0.002)]
    for i in range(int(w / 0.25)): o += plant_ball(-w / 2 + 0.15 + i * 0.25, 0, 0.62, 0.15, i + 60, 9)
    return o

@prop_builder
def k_fern_stand():
    o = [lathe('stand', [(0, 0), (0.18, 0), (0.12, 0.05), (0.04, 0.1), (0.04, 0.7), (0.15, 0.75), (0, 0.75)], (0, 0, 0), BLK())]
    for p in _pot(0.17, 0.25, ceramic('#f1efea')): p.location.z = 0.75; o.append(p)
    random.seed(16)
    for i in range(18):
        a = random.uniform(0, 6.28); o.append(leaf('fern', 0.45, 0.1, (0.18 * math.cos(a), 0.18 * math.sin(a), 1.05), a, 0.5, random.choice([LEAFA(), LEAFC()]), 0.8))
    return o

# ============================ RUGS ============================
@prop_builder
def k_round_rug(r=1.0, color='#c9bfae', ring='#2f4a6b'):
    return [cyl('rug', r, 0.012, (0, 0, 0), fabric(color, 0.98, 1600), verts=64), torus('ring', r * 0.82, 0.02, (0, 0, 0.01), fabric(ring, 0.98), seg=64, rot=(0, 0, 0)),
            torus('ring2', r * 0.5, 0.015, (0, 0, 0.01), fabric(ring, 0.98), seg=48)]

@prop_builder
def k_persian(w=2.6, d=1.8):
    o = [box('rug', (w, d, 0.012), (0, 0, 0), fabric('#7a2230', 0.98, 1600), 0.004), box('border', (w - 0.2, d - 0.2, 0.004), (0, 0, 0.012), fabric('#1f3b4d', 0.98), 0.002),
         box('field', (w - 0.4, d - 0.4, 0.004), (0, 0, 0.014), fabric('#8c2f3a', 0.98), 0.002)]
    o.append(lathe('medal', [(0, 0), (0.4, 0), (0, 0.003)], (0, 0, 0.018), fabric('#d9b44a', 0.98), segs=8)); o[-1].scale = (1.6, 1.0, 1.0)
    for sx in (-1, 1):
        for sy in (-1, 1): o.append(box('corner', (0.3, 0.3, 0.003), (sx * (w / 2 - 0.4), sy * (d / 2 - 0.4), 0.018), fabric('#d9cbb3', 0.98), 0.001, rot=(0, 0, R(45))))
    for sx in (-1, 1):
        for i in range(30): o.append(box('fringe', (0.06, 0.008, 0.004), (sx * (w / 2 + 0.03), -d / 2 + 0.05 + i * (d - 0.1) / 29, 0), fabric('#efe6d2'), 0.0))
    return o

@prop_builder
def k_shag(w=2.2, d=1.6, color='#e9e2d4'):
    o = [rbox('rug', (w, d, 0.03), (0, 0, 0), fabric(color, 1.0, 3000), 0.015)]
    return o

@prop_builder
def k_runner(w=0.8, d=2.6):
    o = [box('rug', (w, d, 0.01), (0, 0, 0), fabric('#2f4a6b', 0.98, 1600), 0.003)]
    for i in range(9): o.append(box('stripe', (w - 0.1, 0.04, 0.003), (0, -d / 2 + 0.2 + i * (d - 0.4) / 8, 0.01), fabric('#d9cbb3', 0.98), 0.001))
    return o

@prop_builder
def k_kilim(w=2.4, d=1.7):
    o = [box('rug', (w, d, 0.01), (0, 0, 0), fabric('#d9cbb3', 0.98, 1600), 0.003)]
    for i in range(7):
        for j in range(4):
            o.append(box('dia', (0.22, 0.22, 0.003), (-w / 2 + 0.3 + i * (w - 0.6) / 6, -d / 2 + 0.3 + j * (d - 0.6) / 3, 0.01), fabric(['#c0703a', '#2f4a6b', '#3e6b4f'][(i + j) % 3], 0.98), 0.0, rot=(0, 0, R(45))))
    return o

# ============================ ELECTRONICS & FUN ============================
@prop_builder
def k_media_wall():
    w = WALNUT(); o = [box('cons', (2.4, 0.45, 0.45), (0, 0, 0.1), w, 0.01), box('kick', (2.3, 0.4, 0.1), (0, 0, 0), BLK(), 0.004)]
    for i in range(4): o.append(box('slat', (0.58, 0.01, 0.4), (-0.9 + i * 0.6, -0.226, 0.12), wood('#4a3424'), 0.004))
    o += [box('tv', (1.85, 0.04, 1.06), (0, 0.12, 0.95), BLK(), 0.006), box('tvs', (1.81, 0.005, 1.02), (0, 0.098, 0.97), screen('#4f7fbf', 1.0), 0.002)]
    o.append(box('bar', (1.0, 0.1, 0.07), (0, -0.05, 0.56), fabric('#2b2d31'), 0.02))
    o.append(box('console', (0.3, 0.25, 0.07), (0.7, 0, 0.56), WHITEP(), 0.02)); o.append(box('cbox', (0.2, 0.18, 0.05), (-0.7, 0, 0.56), BLK(), 0.01))
    for sx in (-1, 1): o.append(box('spk', (0.22, 0.25, 1.0), (sx * 1.35, 0.05, 0), WALNUT(), 0.01)); o.append(box('grill', (0.18, 0.005, 0.85), (sx * 1.35, -0.076, 0.1), fabric('#2b2d31'), 0.004))
    return o

@prop_builder
def k_projector():
    o = [box('case', (2.4, 0.12, 0.12), (0, 0, 2.3), BLK(), 0.02), box('scr', (2.3, 0.01, 1.35), (0, -0.02, 0.95), plain('#f6f6f4', 0.9), 0.0)]
    o.append(box('img', (2.1, 0.003, 1.15), (0, -0.027, 1.05), screen('#6f9fd0', 0.6), 0.0))
    o.append(box('bar', (2.32, 0.03, 0.03), (0, -0.02, 0.92), BLK(), 0.006))
    return o

@prop_builder
def k_speakers():
    o = []
    for sx in (-1, 1):
        x = sx * 0.6
        o.append(box('st', (0.25, 0.25, 0.05), (x, 0, 0), BLK(), 0.01)); o.append(cyl('pole', 0.025, 0.55, (x, 0, 0.05), BLK()))
        o.append(box('spk', (0.22, 0.28, 0.36), (x, 0, 0.6), WALNUT(), 0.012))
        o.append(cyl('woof', 0.07, 0.012, (x, -0.14, 0.73), metal('#222222', 0.5), rot=(R(90), 0, 0))); o.append(cyl('tw', 0.025, 0.012, (x, -0.14, 0.88), metal('#c9a23a', 0.3), rot=(R(90), 0, 0)))
    return o

@prop_builder
def k_jukebox():
    o = [box('body', (0.85, 0.6, 1.1), (0, 0, 0), wood('#6b2a20', 0.3, coat=0.8), 0.03)]
    o.append(cyl('arch', 0.425, 0.6, (0, 0.3, 1.1), wood('#6b2a20', 0.3, coat=0.8), rot=(R(90), 0, 0), verts=40))
    o.append(cyl('archglow', 0.38, 0.62, (0, 0.31, 1.1), emit('#ffb347', 3), rot=(R(90), 0, 0), verts=40))
    o.append(box('win', (0.6, 0.02, 0.4), (0, -0.305, 0.65), glassm('#ffe0a0', 0.4), 0.01))
    for i in range(5): o.append(box('tube', (0.04, 0.02, 0.8), (-0.4 + i * 0.2, -0.305, 0.2), emit(['#ff4f7a', '#ffd84f', '#4fd0ff'][i % 3], 4), 0.01))
    o.append(box('grill', (0.5, 0.01, 0.35), (0, -0.305, 0.2), CHROME(), 0.01))
    return o

@prop_builder
def k_pinball():
    o = [box('cab', (0.75, 1.4, 0.3), (0, 0, 0.65), paint('#1f3b8a', 0.3), 0.02, rot=(R(6), 0, 0)), box('pf', (0.66, 1.3, 0.01), (0, 0, 0.96), screen('#4fa3ff', 0.4), 0.002, rot=(R(6), 0, 0)),
         box('glass', (0.68, 1.32, 0.01), (0, 0, 0.98), glassm('#d8e8ee', 0.15), 0.002, rot=(R(6), 0, 0)),
         box('head', (0.75, 0.2, 0.7), (0, 0.65, 0.98), paint('#1f3b8a', 0.3), 0.02), box('bg', (0.66, 0.01, 0.55), (0, 0.545, 1.05), emit('#ff7ad0', 2.5, '#5a1f6b'), 0.004)]
    o += [box('leg', (0.06, 0.06, 0.7), (sx * 0.33, sy * 0.62, 0), CHROME(), 0.01) for sx in (-1, 1) for sy in (-1, 1)]
    for i in range(3): o.append(cyl('bumper', 0.05, 0.05, (-0.15 + i * 0.15, 0.3, 1.0), emit('#ffd84f', 3)))
    return o

@prop_builder
def k_foosball():
    o = [box('box', (1.2, 0.75, 0.25), (0, 0, 0.65), wood('#6b4a32', 0.35, coat=0.6), 0.02), box('field', (1.1, 0.68, 0.01), (0, 0, 0.7), fabric('#2e7d4a'), 0.002)]
    o += [box('leg', (0.08, 0.08, 0.65), (sx * 0.5, sy * 0.3, 0), BLK(), 0.01) for sx in (-1, 1) for sy in (-1, 1)]
    for i in range(8):
        x = -0.48 + i * 0.137; c = '#c0392b' if i in (0, 1, 3, 5) else '#2f6bd0'
        o.append(rod('rod', (x, -0.65, 0.82), (x, 0.65, 0.82), 0.008, CHROME()))
        o.append(cyl('handle', 0.025, 0.12, (x, -0.68, 0.82), BLK(), rot=(R(90), 0, 0)))
        for k in range(3 if i % 3 else 2): o.append(box('man', (0.03, 0.04, 0.12), (x, -0.2 + k * 0.2, 0.72), paint(c, 0.3), 0.01))
    o.append(ellipsoid('ball', (0.02, 0.02, 0.02), (0.1, 0.05, 0.72), WHITEP()))
    return o

@prop_builder
def k_air_hockey():
    o = [box('body', (2.0, 1.1, 0.75), (0, 0, 0), paint('#c0392b', 0.3), 0.03), box('field', (1.9, 1.0, 0.01), (0, 0, 0.75), WHITEP(), 0.002),
         box('railx', (2.0, 0.06, 0.06), (0, -0.52, 0.75), paint('#2b2d31', 0.3), 0.02), box('railx2', (2.0, 0.06, 0.06), (0, 0.52, 0.75), paint('#2b2d31', 0.3), 0.02),
         box('raily', (0.06, 1.1, 0.06), (-0.97, 0, 0.75), paint('#2b2d31', 0.3), 0.02), box('raily2', (0.06, 1.1, 0.06), (0.97, 0, 0.75), paint('#2b2d31', 0.3), 0.02), box('line', (0.01, 1.0, 0.003), (0, 0, 0.761), paint('#c0392b'), 0.0)]
    o += [torus('circ', 0.2, 0.004, (0, 0, 0.761), paint('#2f6bd0'))]
    o += [cyl('mallet', 0.05, 0.05, (sx * 0.7, 0, 0.76), paint('#e8c547', 0.3)) for sx in (-1, 1)] + [cyl('puck', 0.035, 0.01, (0.2, 0.15, 0.76), BLK())]
    o.append(box('score', (0.5, 0.15, 0.2), (0, 0.55, 0.8), BLK(), 0.01)); o.append(box('led', (0.4, 0.005, 0.1), (0, 0.475, 0.85), emit('#ff3a3a', 4), 0.001))
    return o

@prop_builder
def k_dartboard():
    o = [box('cab', (0.7, 0.1, 0.8), (0, 0.03, 1.3), wood('#4a2f20', 0.4), 0.01)]
    o.append(cyl('board', 0.23, 0.04, (0, -0.02, 1.7), BLK(), rot=(R(90), 0, 0), verts=40))
    for i, r in enumerate((0.2, 0.15, 0.1, 0.05)): o.append(torus('ring', r, 0.012, (0, -0.065, 1.7), paint('#c0392b' if i % 2 else '#2e7d4a', 0.5), rot=(R(90), 0, 0)))
    o.append(cyl('bull', 0.015, 0.005, (0, -0.065, 1.7), paint('#c0392b'), rot=(R(90), 0, 0)))
    for (x, z) in ((0.05, 1.75), (-0.08, 1.66)): o.append(rod('dart', (x, -0.065, z), (x + 0.02, -0.18, z + 0.02), 0.004, BRASS()))
    return o

@prop_builder
def k_poker_table():
    pts = arc_pts(-0.55, 0, 0.6, 90, 270, 16) + arc_pts(0.55, 0, 0.6, -90, 90, 16)
    o = [prism('rail', pts, 0.7, 0.08, leather('#1d1d1f'), 0.03), prism('felt', [(x * 0.85, y * 0.82) for x, y in pts], 0.76, 0.025, fabric('#1f6b45', 0.95), 0.005)]
    o.append(lathe('ped', [(0.4, 0), (0.42, 0.04), (0.12, 0.1), (0.1, 0.7), (0, 0.7)], (0, 0, 0), BLK()))
    random.seed(21)
    for i in range(6):
        a = R(i * 60); x, y = 0.75 * math.cos(a) * 1.3, 0.45 * math.sin(a)
        for k in range(random.randint(2, 6)): o.append(cyl('chip', 0.025, 0.006, (x * 0.85, y, 0.79 + k * 0.007), paint(random.choice(['#c0392b', '#1f3b8a', '#f1efea', '#1e2024']), 0.4)))
    for i in range(5): o.append(box('card', (0.06, 0.09, 0.002), (-0.2 + i * 0.1, 0, 0.79), WHITEP(), 0.001))
    for i in range(6):
        a = i * 60; o.append(group(k_dining_chair('#2b2d31', '#7a2e2e'), 1.05 * math.cos(R(a)) * 1.2, 0.8 * math.sin(R(a)), a - 90))
    return o

@prop_builder
def k_dj_booth():
    o = [box('booth', (1.6, 0.7, 0.95), (0, 0, 0), paint('#1e2024', 0.35), 0.02), box('led', (1.56, 0.01, 0.05), (0, -0.355, 0.6), emit('#4fd0ff', 5), 0.002),
         box('top', (1.62, 0.72, 0.04), (0, 0, 0.95), BLK(), 0.006)]
    for sx in (-1, 1): o.append(box('deck', (0.4, 0.35, 0.06), (sx * 0.45, 0, 0.99), plain('#333333', 0.4), 0.01)); o.append(cyl('plat', 0.15, 0.015, (sx * 0.45, 0, 1.05), BLK(), verts=32))
    o.append(box('mixer', (0.35, 0.35, 0.07), (0, 0, 0.99), plain('#2a2a2a', 0.4), 0.01))
    for i in range(8): o.append(cyl('knob', 0.012, 0.02, (-0.12 + (i % 4) * 0.08, -0.08 + (i // 4) * 0.12, 1.06), emit(['#ff4f7a', '#4fd0ff'][i % 2], 2)))
    o.append(box('lap', (0.33, 0.23, 0.015), (0, 0.15, 1.06), ALU(), 0.005, rot=(R(10), 0, 0)))
    return o

@prop_builder
def k_vr_mat():
    o = [rbox('mat', (2.0, 2.0, 0.015), (0, 0, 0), paint('#2b2d31', 0.9), 0.006)]
    for sx in (-1, 1):
        for sy in (-1, 1): o.append(box('c', (0.25, 0.04, 0.003), (sx * 0.85, sy * 0.95, 0.015), emit('#4fd0ff', 2), 0.0)); o.append(box('c', (0.04, 0.25, 0.003), (sx * 0.95, sy * 0.85, 0.015), emit('#4fd0ff', 2), 0.0))
    o.append(box('head', (0.18, 0.1, 0.1), (0.7, -0.7, 0.015), WHITEP(), 0.03))
    return o

@prop_builder
def k_gaming_couch():
    o = k_sofa(2.0, '#2b3a55', 'black', 2, True)
    o.append(box('pad', (0.15, 0.1, 0.04), (0.3, -0.15, 0.42), BLK(), 0.02)); o.append(box('pad2', (0.15, 0.1, 0.04), (-0.4, -0.2, 0.42), WHITEP(), 0.02))
    return o

# ============================ GYM ============================
@prop_builder
def k_spin_bike():
    f = paint('#1e2024', 0.35); acc = paint('#c0392b', 0.3)
    o = [box('foot', (0.55, 0.08, 0.06), (0, -0.45, 0), f, 0.02), box('foot2', (0.55, 0.08, 0.06), (0, 0.45, 0), f, 0.02)]
    o += tube('frame', [(0, -0.45, 0.06), (0, -0.25, 0.55), (0, 0.15, 0.55), (0, 0.45, 0.06)], 0.035, acc)
    o.append(rod('post', (0, 0.15, 0.55), (0, 0.22, 1.0), 0.025, CHROME())); o.append(rbox('seat', (0.16, 0.28, 0.06), (0, 0.22, 1.0), leather('#111111'), 0.025))
    o.append(rod('hpost', (0, -0.25, 0.55), (0, -0.35, 1.1), 0.025, CHROME()))
    o += tube('bars', [(-0.22, -0.3, 1.12), (-0.2, -0.38, 1.12), (0.2, -0.38, 1.12), (0.22, -0.3, 1.12)], 0.016, BLK())
    o.append(cyl('fly', 0.22, 0.05, (-0.025, -0.38, 0.38), CHROME(), rot=(0, R(90), 0), verts=40)); o.append(cyl('hub', 0.07, 0.06, (-0.03, -0.38, 0.38), f, rot=(0, R(90), 0)))
    o.append(cyl('crank', 0.06, 0.08, (-0.04, 0.0, 0.42), BLK(), rot=(0, R(90), 0)))
    for s in (-1, 1): o.append(box('pedal', (0.1, 0.06, 0.02), (s * 0.12, 0.0 + s * 0.1, 0.42 - s * 0.1), BLK(), 0.006))
    o.append(box('screen', (0.15, 0.03, 0.1), (0, -0.36, 1.18), screen('#7fd0ff'), 0.01, rot=(R(30), 0, 0)))
    return o

@prop_builder
def k_elliptical():
    f = paint('#2b2d31', 0.35)
    o = [box('rail', (0.12, 1.7, 0.1), (0, 0, 0), f, 0.02), box('base', (0.6, 0.35, 0.35), (0, -0.7, 0), f, 0.06), cyl('fly', 0.18, 0.1, (0, -0.7, 0.35), ALU(), rot=(0, R(90), 0), verts=40)]
    for s in (-1, 1):
        o.append(rbox('pedal', (0.15, 0.4, 0.04), (s * 0.15, 0.1 + s * 0.1, 0.25 + s * 0.05), BLK(), 0.015))
        o.append(rod('arm', (s * 0.15, 0.1 + s * 0.1, 0.27), (s * 0.18, -0.6, 1.5 + s * 0.05), 0.02, CHROME()))
        o.append(rod('ahand', (s * 0.18, -0.6, 1.5 + s * 0.05), (s * 0.2, -0.5, 1.6), 0.02, BLK()))
    o.append(rod('mast', (0, -0.7, 0.35), (0, -0.75, 1.35), 0.04, f)); o.append(box('console', (0.35, 0.12, 0.22), (0, -0.78, 1.35), f, 0.03, rot=(R(25), 0, 0)))
    o.append(box('scr', (0.25, 0.01, 0.12), (0, -0.84, 1.42), screen('#7fd0ff'), 0.003, rot=(R(25), 0, 0)))
    return o

@prop_builder
def k_power_rack():
    s = paint('#1e2024', 0.4); o = []
    for sx in (-1, 1):
        for sy in (-1, 1): o.append(box('up', (0.07, 0.07, 2.2), (sx * 0.6, sy * 0.55, 0), s, 0.01))
        o.append(box('top', (0.07, 1.17, 0.07), (sx * 0.6, 0, 2.13), s, 0.01)); o.append(box('bot', (0.07, 1.17, 0.07), (sx * 0.6, 0, 0), s, 0.01))
        for i in range(18): o.append(cyl('hole', 0.008, 0.075, (sx * 0.6, -0.55, 0.3 + i * 0.09), plain('#555555'), rot=(R(90), 0, 0)))
        o.append(box('j', (0.08, 0.15, 0.05), (sx * 0.6, -0.62, 1.35), s, 0.01))
    o.append(box('front', (1.27, 0.07, 0.07), (0, -0.55, 2.13), s, 0.01)); o.append(box('back', (1.27, 0.07, 0.07), (0, 0.55, 2.13), s, 0.01))
    o.append(rod('pull', (-0.65, -0.55, 2.25), (0.65, -0.55, 2.25), 0.016, CHROME()))
    o.append(rod('bar', (-1.05, -0.62, 1.4), (1.05, -0.62, 1.4), 0.016, CHROME()))
    for sx in (-1, 1):
        for k, (r, c) in enumerate(((0.225, '#1f3b8a'), (0.2, '#c0392b'))): o.append(cyl('plate', r, 0.05, (sx * (0.75 + k * 0.055), -0.62, 1.4), paint(c, 0.4), rot=(0, R(90), 0), verts=40))
    o.append(box('platform', (1.5, 1.6, 0.03), (0, 0, 0), wood('#c79b6b', 0.7), 0.005))
    o.append(group(SC.PROPS['bench_press'](), 0, 0.05, 0))
    return o

@prop_builder
def k_kettlebells():
    o = [box('shelf', (1.2, 0.4, 0.04), (0, 0, 0.3), BLK(), 0.006), box('shelf2', (1.2, 0.4, 0.04), (0, 0, 0.0), BLK(), 0.006)]
    o += [box('leg', (0.04, 0.38, 0.34), (sx * 0.58, 0, 0), BLK(), 0.006) for sx in (-1, 1)]
    for i in range(5):
        x = -0.45 + i * 0.22; r = 0.07 + i * 0.008
        for z in (0.04, 0.34):
            o.append(ellipsoid('kb', (r, r, r * 0.95), (x, 0, z + r * 0.9), paint(['#1e2024', '#c0392b', '#2f6bd0', '#e8c547', '#3e6b4f'][i] if z > 0.1 else '#1e2024', 0.45)))
            o.append(torus('hdl', r * 0.55, 0.012, (x, 0, z + r * 1.9), BLK(), rot=(R(90), 0, 0)))
    return o

@prop_builder
def k_punching_bag():
    o = [rod('pole', (0, 0.35, 0), (0, 0.35, 2.3), 0.04, BLK()), box('base', (0.6, 0.6, 0.15), (0, 0.35, 0), BLK(), 0.03), rod('arm', (0, 0.35, 2.25), (0, -0.05, 2.25), 0.03, BLK())]
    o += [rod('chain', (0, -0.05, 2.25), (sx * 0.1, -0.05, 1.9), 0.006, CHROME()) for sx in (-1, 1)]
    o.append(lathe('bag', [(0, 0), (0.15, 0.0), (0.18, 0.06), (0.18, 0.95), (0.15, 1.0), (0, 1.0)], (0, -0.05, 0.85), leather('#7a1f1f'), segs=32))
    o.append(torus('band', 0.182, 0.01, (0, -0.05, 1.6), leather('#111111')))
    return o

@prop_builder
def k_cable_machine():
    s = paint('#2b2d31', 0.4); o = []
    for sx in (-1, 1):
        o.append(box('tower', (0.25, 0.3, 2.2), (sx * 0.9, 0, 0), s, 0.02)); o.append(box('stack', (0.16, 0.12, 0.6), (sx * 0.9, -0.16, 0.1), plain('#222222', 0.4), 0.004))
        for i in range(10): o.append(box('plate', (0.17, 0.13, 0.008), (sx * 0.9, -0.16, 0.12 + i * 0.06), CHROME(), 0.002))
        o.append(cyl('pulley', 0.06, 0.04, (sx * 0.9, -0.22, 1.9), ALU(), rot=(R(90), 0, 0)))
        o.append(rod('cable', (sx * 0.9, -0.25, 1.85), (sx * 0.7, -0.6, 1.1), 0.004, BLK())); o.append(box('grip', (0.12, 0.03, 0.03), (sx * 0.7, -0.6, 1.1), BLK(), 0.01))
    o.append(box('top', (2.05, 0.3, 0.1), (0, 0, 2.2), s, 0.02)); o.append(rod('pull', (-0.6, -0.15, 2.1), (0.6, -0.15, 2.1), 0.016, CHROME()))
    o.append(box('base', (2.05, 0.5, 0.05), (0, -0.1, 0), s, 0.01))
    return o

@prop_builder
def k_stair_climber():
    f = paint('#1e2024', 0.4)
    o = [box('base', (0.8, 1.1, 0.12), (0, 0, 0), f, 0.03)]
    for i in range(5): o.append(box('step', (0.6, 0.25, 0.04), (0, 0.35 - i * 0.18, 0.15 + i * 0.2), plain('#333333', 0.7), 0.01)); o.append(box('riser', (0.6, 0.02, 0.2), (0, 0.23 - i * 0.18, 0.15 + i * 0.2), f, 0.004))
    for sx in (-1, 1): o.append(box('side', (0.06, 1.1, 1.3), (sx * 0.36, 0, 0.12), f, 0.02)); o.append(rod('rail', (sx * 0.36, 0.5, 1.15), (sx * 0.36, -0.55, 1.55), 0.025, CHROME()))
    o.append(box('console', (0.5, 0.15, 0.3), (0, -0.55, 1.45), f, 0.03, rot=(R(25), 0, 0))); o.append(box('scr', (0.35, 0.01, 0.15), (0, -0.62, 1.55), screen('#7fd0ff'), 0.003, rot=(R(25), 0, 0)))
    return o

@prop_builder
def k_pullup_station():
    s = paint('#1e2024', 0.4); o = []
    for sx in (-1, 1):
        o.append(box('up', (0.07, 0.07, 2.2), (sx * 0.45, 0.2, 0), s, 0.01)); o.append(box('foot', (0.08, 0.9, 0.06), (sx * 0.45, 0, 0), s, 0.01))
        o.append(rod('dip', (sx * 0.3, 0.2, 1.2), (sx * 0.3, -0.25, 1.2), 0.018, CHROME())); o.append(rbox('pad', (0.08, 0.3, 0.06), (sx * 0.3, 0.25, 1.3), leather('#111111'), 0.02))
    o.append(rod('bar', (-0.6, 0.0, 2.15), (0.6, 0.0, 2.15), 0.016, CHROME())); o.append(box('back', (0.83, 0.06, 0.5), (0, 0.24, 1.0), leather('#111111'), 0.02))
    return o

@prop_builder
def k_stretch_zone():
    o = [rbox('mat1', (0.62, 1.7, 0.012), (-0.4, 0, 0), paint('#6b4ea0', 0.85), 0.004), rbox('mat2', (0.62, 1.7, 0.012), (0.4, 0, 0), paint('#3f8f86', 0.85), 0.004)]
    o.append(ellipsoid('ball', (0.33, 0.33, 0.33), (0.6, 0.85, 0.33), paint('#c0392b', 0.3)))
    o += [cyl('roller', 0.07, 0.45, (-0.75, 0.6, 0.07), paint('#2b2d31', 0.8), rot=(0, R(90), 0)), box('block', (0.22, 0.12, 0.08), (0.1, -0.7, 0.012), paint('#d9bf98', 0.8), 0.02)]
    return o

@prop_builder
def k_sauna():
    w = wood('#d9a86a', 0.7, along='X')
    o = [box('floor', (2.0, 1.6, 0.06), (0, 0, 0), w, 0.004), box('back', (2.0, 0.08, 2.2), (0, 0.76, 0), w, 0.004), box('side', (0.08, 1.6, 2.2), (-0.96, 0, 0), w, 0.004),
         box('side2', (0.08, 1.6, 2.2), (0.96, 0, 0), w, 0.004), box('roof', (2.0, 1.6, 0.06), (0, 0, 2.2), w, 0.004), box('door', (0.7, 0.04, 2.0), (0.5, -0.78, 0.06), glassm('#e8c896', 0.4), 0.004),
         box('front', (1.26, 0.06, 2.15), (-0.35, -0.77, 0.05), w, 0.004)]
    for i in range(14): o.append(box('plank', (2.0, 0.004, 0.005), (0, 0.72, 0.15 + i * 0.15), plain('#8a5a2a'), 0.0))
    o.append(box('bench1', (1.8, 0.5, 0.06), (0, 0.45, 0.45), w, 0.008)); o.append(box('bench2', (1.8, 0.4, 0.06), (0, 0.55, 0.9), w, 0.008))
    o.append(box('heater', (0.4, 0.35, 0.5), (0.6, -0.3, 0.06), metal('#666666', 0.4), 0.02))
    for i in range(9): o.append(ellipsoid('rock', (0.06, 0.05, 0.04), (0.5 + (i % 3) * 0.1, -0.4 + (i // 3) * 0.1, 0.6), plain('#555555', 0.9)))
    o.append(box('glow', (1.8, 0.02, 0.03), (0, 0.7, 2.1), emit('#ffb060', 4), 0.004))
    return o

# ============================ OFFICE SYSTEMS ============================
@prop_builder
def k_pod2(color='#3f6f6a'):
    # a two-person meeting pod: felt shell, glass front, facing benches and a small table
    sh = fabric(color, 0.95); o = [box('floor', (1.8, 1.4, 0.06), (0, 0, 0), plain('#4a4f55'), 0.01)]
    o += [box('back', (1.8, 0.07, 2.2), (0, 0.67, 0.06), sh, 0.02), box('side', (0.07, 1.4, 2.2), (-0.87, 0, 0.06), sh, 0.02), box('roof', (1.8, 1.4, 0.08), (0, 0, 2.26), sh, 0.02),
          box('glass', (1.0, 0.03, 2.1), (0.36, -0.69, 0.1), glassm('#d8e8ee', 0.2), 0.004), box('door', (0.05, 1.3, 2.1), (0.87, 0, 0.1), glassm('#d8e8ee', 0.2), 0.004),
          box('fpost', (0.75, 0.06, 2.2), (-0.5, -0.68, 0.06), sh, 0.01)]
    o.append(box('table', (0.6, 0.5, 0.03), (0, 0.05, 0.72), wood('#c79b6b'), 0.008)); o.append(cyl('tleg', 0.03, 0.72, (0, 0.05, 0), BLK()))
    for sx in (-1, 1): o.append(rbox('bench', (0.45, 0.9, 0.45), (sx * 0.58, 0.1, 0), fabric('#2b2d31'), 0.04)); o.append(rbox('br', (0.12, 0.9, 0.5), (sx * 0.8, 0.1, 0.45), fabric('#2b2d31'), 0.04))
    o.append(box('screen', (0.7, 0.03, 0.4), (0, 0.63, 1.2), BLK(), 0.006)); o.append(box('ss', (0.66, 0.005, 0.36), (0, 0.613, 1.22), screen(), 0.002))
    o.append(box('light', (1.4, 0.05, 0.02), (0, 0, 2.24), emit('#fff3dc', 3), 0.004))
    return o

@prop_builder
def k_focus_pod():
    o = k_pod2('#7a8c8a')
    o = drop(o, ('bench', 'br', 'table', 'tleg', 'screen', 'ss'))
    o.append(box('desk', (1.4, 0.5, 0.03), (-0.1, 0.4, 0.74), wood('#c79b6b'), 0.006)); o += _monitor(-0.1, 0.5, 0.77) + _deskstuff(-0.1, 0.35, 0.77, 4)
    o.append(group(office_chair('#2d3440'), -0.1, -0.15, 180))
    return o

@prop_builder
def k_room(L=3.0, D=3.0, wall='drywall', face=0, room='office', door=(0.2, 1.5)):
    kind = room
    # a walk-in room: far walls full height, near walls cut away low so you can see inside;
    # 'face' turns only the contents so the cutaway always faces the camera
    hw, hd = L / 2, D / 2
    if wall == 'drywall': wm, H, low = paint('#e8e4dc', 0.7), 2.6, 0.95
    elif wall == 'wood': wm, H, low = wood('#6b4a32', 0.45, along='X'), 2.6, 0.95
    else: wm, H, low = glass(), 2.5, 0.95
    def W(l, x, y, r, h, m=wm):
        return group([box('w', (l, 0.1 if wall != 'glass' else 0.04, h), (0, 0, 0), m, 0.006), box('cap', (l, 0.12, 0.04), (0, 0, h), paint('#3a3f45', 0.5), 0.006)], x, y, r)
    o = [W(L, 0, hd, 0, H), W(D, -hw, 0, 90, H), W(D, hw, 0, 90, low)]
    d0, d1 = door
    o.append(W(d0 + hw, (-hw + d0) / 2, -hd, 0, low))
    if hw - d1 > 0.05: o.append(W(hw - d1, (d1 + hw) / 2, -hd, 0, low))
    if wall != 'glass':
        o.append(box('base', (L, 0.02, 0.1), (0, hd - 0.06, 0), paint('#3a3f45', 0.5), 0.004))
        o.append(group(k_wall_art(1.0, 0.7, 3 if kind == 'office' else 7), -0.6, hd - 0.06, 0))
    else:
        o.append(box('frost', (L, 0.045, 0.15), (0, hd, 1.2), glassm('#ffffff', 0.5, True), 0.002))
    inner = []
    if kind == 'office':
        inner = desk(1.6, 0.75, laptop=True, monitors=1, color='#6b4a32', legs=BLK)
        for x in inner: x.location.y += 0.6
        inner.append(group(office_chair('#2d3440'), 0, -0.1, 180))
        inner.append(group(side_chair('#4a5563'), -0.4, -0.9, 180)); inner.append(group(side_chair('#4a5563'), 0.4, -0.9, 180))
        o.append(group(k_bookcase('#6b4a32', 0.9), -hw + 0.25, 0.3, -90))
    elif kind == 'exec':
        inner = [group(k_exec_desk2(), 0, 0.5, 0), group(k_armchair_mid('#5a3a26'), -0.7, -0.75, 150), group(k_armchair_mid('#5a3a26'), 0.7, -0.75, 210)]
    elif kind == 'conf':
        inner = [group(SC.PROPS['conf_table'](L - 1.4, 1.1), 0, 0.05, 0)]
        inner.append(box('tv', (1.4, 0.04, 0.8), (0, hd - 0.12, 1.1), BLK(), 0.006)); inner.append(box('tvs', (1.36, 0.005, 0.76), (0, hd - 0.142, 1.12), screen('#4f7fbf', 1.0), 0.002))
    elif kind == 'phone':
        inner = [group([box('sh', (0.9, 0.35, 0.03), (0, 0, 0.95), wood('#c79b6b'), 0.006)], 0, hd - 0.25, 0), group(SC.PROPS['cafe_chair']('#2b2d31'), 0, 0.2, 180)]
    o.append(group(inner, 0, 0, face))
    return o

@prop_builder
def k_huddle(color='#3f6f6a'):
    o = [box('top', (1.6, 0.9, 0.04), (0, -0.1, 1.02), wood('#c79b6b'), 0.01), box('panel', (1.6, 0.06, 1.8), (0, 0.38, 0), fabric(color), 0.02)]
    o += [rod('leg', (sx * 0.7, -0.1, 0), (sx * 0.7, -0.1, 1.02), 0.03, BLK()) for sx in (-1, 1)]
    o.append(box('tv', (1.2, 0.04, 0.7), (0, 0.33, 1.15), BLK(), 0.006)); o.append(box('tvs', (1.16, 0.005, 0.66), (0, 0.308, 1.17), screen(), 0.002))
    for x in (-0.5, 0.0, 0.5): o.append(group(k_bar_stool('#2b2d31'), x, -0.75, 0))
    o.append(box('lap', (0.33, 0.23, 0.015), (-0.3, -0.2, 1.06), ALU(), 0.005)); o.append(box('lapscr', (0.33, 0.01, 0.22), (-0.3, -0.09, 1.065), screen(), 0.004, rot=(R(-15), 0, 0)))
    return o

@prop_builder
def k_round_meet():
    o = [cyl('top', 0.6, 0.04, (0, 0, 0.72), WHITEP(), verts=48), lathe('ped', [(0.3, 0), (0.32, 0.02), (0.05, 0.06), (0.05, 0.72), (0, 0.72)], (0, 0, 0), CHROME())]
    for i in range(4):
        a = i * 90 + 45; o.append(group(office_chair(['#3f6f6a', '#c0703a', '#2d3440', '#c9a23a'][i]), 0.85 * math.cos(R(a)), 0.85 * math.sin(R(a)), a - 90))
    o.append(box('pad', (0.2, 0.28, 0.01), (0.15, 0.1, 0.76), WHITEP(), 0.002)); o.append(cyl('mug', 0.04, 0.09, (-0.2, -0.1, 0.76), ceramic('#2f4a6b')))
    return o

@prop_builder
def k_conf_setup(w=3.6):
    # a full conference room setup: boat-shaped table, chairs, a wall display on a stand, credenza
    tm = wood('#4a2f20', 0.3, coat=0.4)
    pts = arc_pts(-w / 2 + 0.55, 0, 0.55, 90, 270, 10) + arc_pts(w / 2 - 0.55, 0, 0.55, -90, 90, 10)
    o = [prism('top', pts, 0.72, 0.05, tm, 0.012), box('base', (w * 0.55, 0.4, 0.72), (0, 0, 0), BLK(), 0.02)]
    o.append(box('port', (0.3, 0.12, 0.01), (0, 0, 0.77), ALU(), 0.003))
    n = int((w - 1.0) / 0.75)
    for i in range(n):
        x = (i - (n - 1) / 2) * 0.75
        for sy, rz in ((-0.85, 0), (0.85, 180)): o.append(group(k_exec_chair(), x, sy, rz + 180))
    o.append(group(k_exec_chair(), -w / 2 - 0.35, 0, 90))
    o.append(box('stand', (1.6, 0.4, 0.06), (w / 2 + 0.9, 0, 0), BLK(), 0.01)); o.append(box('mast', (0.12, 0.08, 1.2), (w / 2 + 0.9, 0.1, 0), BLK(), 0.01))
    o.append(box('tv', (0.05, 1.7, 1.0), (w / 2 + 0.9, 0, 1.0), BLK(), 0.008)); o.append(box('tvs', (0.005, 1.66, 0.96), (w / 2 + 0.87, 0, 1.02), screen('#4f7fbf', 1.0), 0.002))
    o.append(box('cam', (0.04, 0.2, 0.05), (w / 2 + 0.88, 0, 2.02), BLK(), 0.01))
    for i in range(n): o.append(box('pad', (0.2, 0.28, 0.006), ((i - (n - 1) / 2) * 0.75, -0.3, 0.77), WHITEP(), 0.002))
    o.append(group([cyl('pot', 0.04, 0.08, (0, 0, 0), ceramic())] + plant_ball(0, 0, 0.12, 0.08, 3, 6), 0, 0.2, 0)); o[-1].location.z = 0.77
    return o

@prop_builder
def k_tv_cart():
    o = [box('base', (0.8, 0.6, 0.05), (0, 0, 0.06), BLK(), 0.01), rod('mast', (0, 0, 0.1), (0, 0, 1.7), 0.04, BLK()), box('shelf', (0.4, 0.3, 0.02), (0, -0.1, 1.0), BLK(), 0.005)]
    o += [cyl('caster', 0.04, 0.06, (sx * 0.35, sy * 0.25, 0), BLK()) for sx in (-1, 1) for sy in (-1, 1)]
    o += [box('tv', (1.4, 0.05, 0.8), (0, -0.05, 1.15), BLK(), 0.006), box('tvs', (1.36, 0.005, 0.76), (0, -0.077, 1.17), screen('#4f7fbf', 1.0), 0.002),
          box('bar', (0.8, 0.08, 0.08), (0, -0.07, 1.05), BLK(), 0.02), box('cam', (0.2, 0.06, 0.05), (0, -0.07, 1.96), BLK(), 0.01)]
    return o

@prop_builder
def k_mobile_whiteboard():
    o = [box('board', (1.5, 0.03, 1.0), (0, 0, 0.85), WHITEP(), 0.006), box('frame', (1.56, 0.035, 1.06), (0, 0.005, 0.82), ALU(), 0.008)]
    for sx in (-1, 1): o.append(rod('leg', (sx * 0.8, 0, 0.1), (sx * 0.8, 0, 1.9), 0.018, ALU())); o.append(box('foot', (0.06, 0.6, 0.04), (sx * 0.8, 0, 0.06), ALU(), 0.01))
    o += [cyl('caster', 0.035, 0.06, (sx * 0.8, sy * 0.27, 0), BLK()) for sx in (-1, 1) for sy in (-1, 1)]
    o.append(box('tray', (0.6, 0.06, 0.02), (0, -0.04, 0.83), ALU(), 0.004))
    for i, c in enumerate(('#c0392b', '#1f3b8a', '#1e2024')): o.append(cyl('marker', 0.01, 0.12, (-0.15 + i * 0.05, -0.05, 0.86), paint(c), rot=(0, R(90), 0)))
    random.seed(9)
    for i in range(6): o.append(box('scribble', (random.uniform(0.2, 0.6), 0.002, 0.012), (random.uniform(-0.4, 0.3), -0.016, 1.0 + i * 0.13), paint(random.choice(['#c0392b', '#1f3b8a', '#1e2024'])), 0.0))
    o.append(box('note', (0.08, 0.002, 0.08), (0.55, -0.017, 1.6), paint('#f5e05a'), 0.0)); o.append(box('note2', (0.08, 0.002, 0.08), (0.45, -0.017, 1.55), paint('#ff9aa8'), 0.0))
    return o

@prop_builder
def k_flipchart():
    o = [rod('l1', (0, -0.1, 1.6), (-0.3, -0.35, 0), 0.015, ALU()), rod('l2', (0, -0.1, 1.6), (0.3, -0.35, 0), 0.015, ALU()), rod('l3', (0, -0.05, 1.6), (0, 0.35, 0), 0.015, ALU())]
    o.append(box('pad', (0.7, 0.02, 0.95), (0, -0.2, 0.8), WHITEP(), 0.004, rot=(R(-10), 0, 0)))
    o.append(box('txt', (0.4, 0.003, 0.04), (0, -0.33, 1.55), paint('#1f3b8a'), 0.0, rot=(R(-10), 0, 0)))
    for i in range(4): o.append(box('line', (0.5, 0.003, 0.015), (0, -0.3 - i * 0.01, 1.4 - i * 0.12), paint('#1e2024'), 0.0, rot=(R(-10), 0, 0)))
    return o

@prop_builder
def k_reception2():
    # a curved reception desk with a stone top, slatted wood front and a logo wall behind
    pts_o = arc_pts(0, 0.9, 1.6, 200, 340, 24); pts_i = list(reversed(arc_pts(0, 0.9, 1.0, 200, 340, 24)))
    o = [prism('front', pts_o + pts_i, 0.0, 1.05, wood('#6b4a32', 0.45, along='Y'), 0.01), prism('top', [(x * 1.0, y) for x, y in arc_pts(0, 0.9, 1.68, 200, 340, 24)] + list(reversed(arc_pts(0, 0.9, 1.3, 200, 340, 24))), 1.05, 0.04, marble(), 0.006)]
    o.append(prism('work', arc_pts(0, 0.9, 1.3, 200, 340, 24) + list(reversed(arc_pts(0, 0.9, 0.95, 200, 340, 24))), 0.74, 0.03, WHITEP(), 0.004))
    o.append(group(_monitor(0, 0, 0.77, 0.5), 0, 0.05, 180))
    o.append(group(office_chair('#2d3440'), 0, 0.5, 0))
    o.append(box('logo', (1.2, 0.02, 0.25), (0, 1.1, 1.6), BRASS(), 0.004)); o.append(box('wall', (2.6, 0.08, 2.4), (0, 1.2, 0), wood('#3a2a20', 0.4), 0.006))
    o.append(lathe('vase', [(0, 0), (0.06, 0), (0.08, 0.1), (0.03, 0.25), (0, 0.25)], (-1.0, -0.05, 1.09), ceramic('#2b2d31')))
    o += plant_ball(-1.0, -0.05, 1.42, 0.12, 5, 8)
    return o

@prop_builder
def k_waiting_chairs(n=3):
    o = [box('beam', (n * 0.62, 0.08, 0.05), (0, 0.05, 0.35), CHROME(), 0.01)]
    for sx in (-1, 1): o.append(box('leg', (0.06, 0.55, 0.35), (sx * (n * 0.31 - 0.1), 0.05, 0), CHROME(), 0.01))
    for i in range(n):
        x = (i - (n - 1) / 2) * 0.62
        o.append(rbox('seat', (0.55, 0.5, 0.08), (x, 0, 0.4), leather('#2b2d31'), 0.03)); o.append(rbox('back', (0.55, 0.08, 0.45), (x, 0.25, 0.48), leather('#2b2d31'), 0.03, rot=(R(-8), 0, 0)))
    o.append(box('table', (0.3, 0.4, 0.03), (n * 0.31 + 0.2, 0.05, 0.45), wood('#c79b6b'), 0.005)); o.append(box('tl', (0.28, 0.38, 0.45), (n * 0.31 + 0.2, 0.05, 0.0), CHROME(), 0.006))
    o.append(box('mag', (0.2, 0.26, 0.01), (n * 0.31 + 0.2, 0.05, 0.485), paint('#c0392b', 0.5), 0.002))
    return o

@prop_builder
def k_copier():
    b = paint('#e8e6e1', 0.4)
    o = [box('base', (0.65, 0.7, 0.55), (0, 0, 0.06), b, 0.02), box('body', (0.65, 0.7, 0.45), (0, 0, 0.61), b, 0.02), box('lid', (0.6, 0.55, 0.06), (0, 0.05, 1.06), plain('#3a3d40', 0.4), 0.01),
         box('adf', (0.45, 0.35, 0.08), (0, 0.1, 1.12), plain('#3a3d40', 0.4), 0.02), box('panel', (0.3, 0.12, 0.05), (0.15, -0.35, 1.0), plain('#3a3d40', 0.4), 0.01, rot=(R(25), 0, 0)),
         box('scr', (0.16, 0.005, 0.08), (0.15, -0.39, 1.03), screen('#7fd0ff', 1.2), 0.002, rot=(R(25), 0, 0))]
    for i in range(3): o.append(box('tray', (0.6, 0.012, 0.15), (0, -0.352, 0.1 + i * 0.17), b, 0.004)); o.append(box('h', (0.2, 0.02, 0.02), (0, -0.362, 0.2 + i * 0.17), plain('#888888'), 0.004))
    o.append(box('out', (0.35, 0.35, 0.03), (-0.45, 0.0, 0.8), plain('#3a3d40', 0.4), 0.006)); o.append(box('paper', (0.21, 0.29, 0.02), (-0.45, 0.0, 0.83), WHITEP(), 0.002))
    o += [cyl('caster', 0.025, 0.06, (sx * 0.28, sy * 0.3, 0), BLK()) for sx in (-1, 1) for sy in (-1, 1)]
    return o

@prop_builder
def k_server_rack(n=2):
    o = []
    random.seed(17)
    for i in range(n):
        x = (i - (n - 1) / 2) * 0.62
        o.append(box('rack', (0.6, 1.0, 2.0), (x, 0, 0), paint('#1a1c1f', 0.4, metal_=0.3), 0.01))
        o.append(box('door', (0.56, 0.02, 1.9), (x, -0.51, 0.05), glassm('#20262c', 0.6), 0.004))
        for k in range(14):
            z = 0.15 + k * 0.12
            o.append(box('unit', (0.5, 0.01, 0.09), (x, -0.49, z), plain('#2b2f35', 0.4), 0.003))
            for j in range(random.randint(2, 7)): o.append(box('led', (0.012, 0.005, 0.008), (x - 0.2 + j * 0.03, -0.496, z + 0.06), emit(random.choice(['#3aff7a', '#3aff7a', '#ffb43a', '#3ab4ff']), 6), 0.0))
        o.append(box('vent', (0.5, 0.01, 0.08), (x, -0.505, 1.9), plain('#222222'), 0.002))
    o.append(box('tray', (n * 0.62, 0.3, 0.05), (0, 0, 2.2), metal('#888888', 0.4), 0.005))
    for k in range(6): o.append(rod('cable', (-0.4 + k * 0.15, 0.1, 2.2), (-0.4 + k * 0.15, 0.1, 2.0), 0.012, paint(['#2f6bd0', '#e8c547', '#c0392b'][k % 3])))
    return o

@prop_builder
def k_shredder():
    return [box('body', (0.45, 0.32, 0.6), (0, 0, 0), plain('#2b2d31', 0.4), 0.02), box('head', (0.47, 0.34, 0.12), (0, 0, 0.6), plain('#1e2024', 0.4), 0.02),
            box('slot', (0.3, 0.01, 0.01), (0, 0, 0.72), BLK(), 0.0), box('win', (0.3, 0.005, 0.3), (0, -0.162, 0.15), glassm('#888888', 0.5), 0.002),
            box('led', (0.02, 0.01, 0.01), (0.18, -0.12, 0.72), emit('#3aff7a', 4), 0.0)]

@prop_builder
def k_mail_shelves():
    w = wood('#c79b6b'); o = [box('back', (1.2, 0.02, 1.6), (0, 0.15, 0.75), w, 0.003)]
    for i in range(6): o.append(box('h', (1.2, 0.32, 0.02), (0, 0, 0.75 + i * 0.32), w, 0.003))
    for i in range(5): o.append(box('v', (0.02, 0.32, 1.6), (-0.6 + i * 0.3, 0, 0.75), w, 0.003))
    random.seed(19)
    for r in range(5):
        for c in range(4):
            if random.random() < 0.6: o.append(box('env', (0.22, 0.25, random.uniform(0.02, 0.1)), (-0.45 + c * 0.3, 0, 0.77 + r * 0.32), paint(random.choice(['#f1efea', '#d9bf98', '#e8e2d6']), 0.8), 0.003))
            o.append(box('tag', (0.1, 0.005, 0.025), (-0.45 + c * 0.3, -0.162, 0.75 + r * 0.32), WHITEP(), 0.0))
    o.append(box('cab', (1.2, 0.4, 0.75), (0, 0, 0), paint('#9aa3ab', 0.4), 0.008))
    o.append(box('box', (0.4, 0.3, 0.25), (-0.5, -0.45, 0), plain('#b08a5a', 0.9), 0.006)); o.append(box('box2', (0.3, 0.25, 0.2), (-0.5, -0.45, 0.25), plain('#c8a070', 0.9), 0.006))
    return o

@prop_builder
def k_bulletin():
    o = [box('cork', (1.2, 0.03, 0.8), (0, 0.01, 1.1), plain('#b08a5a', 0.95), 0.004), box('frame', (1.26, 0.035, 0.86), (0, 0.015, 1.07), wood('#6b4a32'), 0.006)]
    random.seed(23)
    for i in range(9):
        o.append(box('note', (random.uniform(0.12, 0.22), 0.003, random.uniform(0.1, 0.2)), (random.uniform(-0.45, 0.45), -0.007, random.uniform(1.15, 1.7)), paint(random.choice(['#f1efea', '#f5e05a', '#ff9aa8', '#9ad0ff']), 0.8), 0.0, rot=(0, random.uniform(-0.15, 0.15), 0)))
    return o

@prop_builder
def k_lectern():
    w = wood('#6b4a32', 0.4)
    o = [box('base', (0.6, 0.45, 0.06), (0, 0, 0), w, 0.01), box('col', (0.45, 0.32, 1.0), (0, 0, 0.06), w, 0.02), box('top', (0.65, 0.5, 0.04), (0, -0.05, 1.08), w, 0.01, rot=(R(-15), 0, 0))]
    o += tube('mic', [(0.2, 0.05, 1.12), (0.2, 0.0, 1.3), (0.15, -0.12, 1.38)], 0.005, BLK()); o.append(ellipsoid('mh', (0.015, 0.015, 0.03), (0.15, -0.12, 1.38), BLK()))
    o.append(cyl('seal', 0.14, 0.01, (0, -0.165, 0.6), BRASS(), rot=(R(90), 0, 0)))
    return o

@prop_builder
def k_nap_pod():
    o = [rbox('base', (0.85, 1.9, 0.3), (0, 0, 0.32), WHITEP(), 0.14, 5), rbox('bed', (0.66, 1.5, 0.12), (0, -0.12, 0.6), leather('#2b2d31'), 0.05),
         rbox('legs', (0.5, 0.7, 0.18), (0, -0.55, 0.62), leather('#2b2d31'), 0.06, rot=(R(8), 0, 0))]
    o.append(lathe('dome', [(0.44, 0.0), (0.44, 0.15), (0.4, 0.4), (0.28, 0.6), (0.05, 0.7)], (0, 0.25, 0.6), WHITEP(), segs=24, arc=(170, 370), rot=(R(-90), 0, 0)))
    o.append(lathe('dlin', [(0.41, 0.0), (0.41, 0.15), (0.37, 0.38), (0.25, 0.56), (0.05, 0.66)], (0, 0.25, 0.6), fabric('#3f6f8f'), segs=24, arc=(170, 370), rot=(R(-90), 0, 0)))
    o.append(pillow((0, 0.4, 0.76), (0.4, 0.2, 0.1), fabric('#e8e2d6')))
    o.append(lathe('ped', [(0.3, 0), (0.33, 0.03), (0.14, 0.1), (0.12, 0.32), (0, 0.32)], (0, 0, 0), CHROME()))
    o.append(box('panel', (0.14, 0.02, 0.08), (0.36, 0.2, 0.95), screen('#7fd0ff'), 0.004))
    return o

@prop_builder
def k_espresso_cart():
    w = WALNUT(); o = [box('top', (1.0, 0.55, 0.04), (0, 0, 0.92), marble(), 0.008), box('body', (0.96, 0.5, 0.75), (0, 0, 0.17), w, 0.01)]
    o += [lathe('wheel', [(0, 0), (0.08, 0), (0.08, 0.04), (0, 0.04)], (sx * 0.4, sy * 0.2, 0.08), BLK(), rot=(0, R(90), 0)) for sx in (-1, 1) for sy in (-1, 1)]
    o += [box('esp', (0.45, 0.4, 0.42), (-0.2, 0.05, 0.96), paint('#c0392b', 0.25, 0.6, 0.3), 0.04), box('espd', (0.3, 0.02, 0.06), (-0.2, -0.16, 1.12), CHROME(), 0.01),
          cyl('gh', 0.03, 0.08, (-0.25, -0.2, 1.1), BLK(), rot=(R(90), 0, 0)), lathe('grinder', [(0, 0), (0.07, 0), (0.07, 0.2), (0.09, 0.35), (0, 0.35)], (0.25, 0.05, 0.96), CHROME())]
    for i in range(4): o.append(lathe('cup', [(0, 0), (0.03, 0), (0.04, 0.07), (0, 0.01)], (0.2 + (i % 2) * 0.08, -0.15 + (i // 2) * 0.0, 0.96 + (i // 2) * 0.07), ceramic()))
    return o

@prop_builder
def k_micro_station():
    o = _counter(1.8, paint('#d9d4ca', 0.3), paint('#7a8c8a', 0.4))
    for x in (-0.55, 0.0):
        o += [box('mw', (0.5, 0.38, 0.3), (x, 0.06, 0.94), metal('#c8cbcf', 0.25), 0.02), box('mwd', (0.34, 0.01, 0.24), (x - 0.06, -0.135, 0.97), glassm('#111111', 0.8), 0.005)]
    o.append(box('toaster', (0.28, 0.16, 0.18), (0.55, 0.1, 0.94), paint('#e8e6e1', 0.3), 0.03))
    o.append(lathe('kettle', [(0, 0), (0.08, 0), (0.09, 0.05), (0.07, 0.16), (0.02, 0.2), (0, 0.2)], (0.75, 0.1, 0.94), metal('#c8cbcf', 0.2)))
    o.append(box('sign', (0.4, 0.01, 0.25), (0, 0.31, 1.4), WHITEP(), 0.004)); o.append(box('signt', (0.3, 0.004, 0.03), (0, 0.305, 1.5), paint('#c0392b'), 0.0))
    return o

@prop_builder
def k_glass_fridge():
    o = shell(0.75, 0.7, 2.0, 0, BLK(), 0.04) + [box('door', (0.69, 0.02, 1.75), (0, -0.355, 0.15), glassm('#d8e8ee', 0.08), 0.004),
         box('top', (0.75, 0.02, 0.22), (0, -0.355, 1.75), emit('#4fd0ff', 1.5, '#1e2024'), 0.004)]
    o += [box('jamb', (0.04, 0.04, 2.0), (sx * 0.355, -0.33, 0), BLK(), 0.006) for sx in (-1, 1)]
    random.seed(29)
    for r in range(5):
        z = 0.2 + r * 0.32; o.append(box('sh', (0.65, 0.6, 0.01), (0, 0, z), glassm('#ffffff', 0.4), 0.002))
        for c in range(6): o.append(cyl('can', 0.03, 0.12 if r % 2 else 0.2, (-0.25 + c * 0.1, -0.15, z + 0.01), paint(random.choice(['#c0392b', '#2f6bd0', '#e8c547', '#3e6b4f', '#f1efea', '#e07a5f']), 0.3, 0.3, 0.5)))
    o.append(box('glow', (0.65, 0.6, 0.005), (0, 0, 1.85), emit('#e8f4ff', 2), 0.0))
    return o

@prop_builder
def k_tea_bar():
    o = _counter(1.4, wood('#c79b6b'), paint('#3e6b4f', 0.4))
    o.append(box('boiler', (0.3, 0.3, 0.45), (-0.4, 0.1, 0.94), metal('#c8cbcf', 0.2), 0.03)); o.append(cyl('tap', 0.012, 0.06, (-0.4, -0.08, 1.05), CHROME(), rot=(R(90), 0, 0)))
    for i in range(6): o.append(cyl('tin', 0.045, 0.14, (0.0 + (i % 3) * 0.12, 0.1 + (i // 3) * 0.1, 0.94), paint(['#c0392b', '#e8c547', '#3e6b4f', '#2f4a6b', '#c9a23a', '#f1efea'][i], 0.3, 0.3, 0.5)))
    o.append(rbox('fruitbowl', (0.3, 0.3, 0.05), (0.5, 0.0, 0.94), wood('#8a6a4f'), 0.02))
    o += [ellipsoid('apple', (0.04, 0.04, 0.04), (0.45 + (i % 2) * 0.09, -0.05 + (i // 2) * 0.09, 1.02), plain(['#c0392b', '#8cbf3f', '#e8c547'][i % 3], 0.4)) for i in range(4)]
    return o

# ============================ OUTDOOR / BALCONY ============================
@prop_builder
def k_patio_set():
    t = metal('#2b2d31', 0.4, False)
    o = [cyl('top', 0.5, 0.025, (0, 0, 0.72), glassm('#cfd8dc', 0.5), verts=40), torus('rim', 0.5, 0.015, (0, 0, 0.73), t)]
    o += [rod('leg', (0.35 * math.cos(a), 0.35 * math.sin(a), 0.72), (0.42 * math.cos(a), 0.42 * math.sin(a), 0), 0.015, t) for a in (0.8, 2.4, 3.9, 5.5)]
    o.append(rod('umb', (0, 0, 0), (0, 0, 2.3), 0.02, wood('#c79b6b')))
    o.append(lathe('canopy', [(0.0, 0.35), (1.1, 0.0), (1.12, -0.03)], (0, 0, 2.0), fabric('#e8e2d6', 0.9), segs=8, cap=False))
    for i in range(4):
        a = i * 90 + 45
        o.append(group([cyl('seat', 0.22, 0.04, (0, 0, 0.44), fabric('#3f6f6a'))] + legs4(0.15, 0.15, 0.44, 0.012, t) +
                       [box('back', (0.4, 0.03, 0.4), (0, 0.2, 0.48), t, 0.01, rot=(R(-10), 0, 0))], 0.82 * math.cos(R(a)), 0.82 * math.sin(R(a)), a - 90))
    return o

@prop_builder
def k_adirondack(color='#e8e2d6'):
    w = paint(color, 0.6)
    o = []
    for i in range(6): o.append(box('slat', (0.09, 0.55, 0.025), (-0.25 + i * 0.1, -0.05, 0.38), w, 0.006, rot=(R(-8), 0, 0)))
    for i in range(5): o.append(box('back', (0.1, 0.025, 0.85), (-0.22 + i * 0.11, 0.3, 0.35), w, 0.006, rot=(R(-25), 0, R((i - 2) * 3))))
    for sx in (-1, 1):
        o.append(box('arm', (0.16, 0.75, 0.025), (sx * 0.38, -0.05, 0.62), w, 0.006))
        o.append(box('fleg', (0.05, 0.05, 0.62), (sx * 0.36, -0.38, 0), w, 0.006)); o.append(box('runner', (0.05, 0.85, 0.08), (sx * 0.3, 0.0, 0.2), w, 0.006, rot=(R(-12), 0, 0)))
    return o

@prop_builder
def k_grill():
    b = paint('#1e2024', 0.35)
    o = [box('cart', (1.1, 0.55, 0.75), (0, 0, 0.1), b, 0.02), box('lid', (0.7, 0.5, 0.3), (0, 0, 0.85), metal('#b0b5ba', 0.25), 0.1),
         box('shelfL', (0.35, 0.5, 0.03), (-0.72, 0, 0.83), metal('#b0b5ba', 0.3), 0.006), box('shelfR', (0.35, 0.5, 0.03), (0.72, 0, 0.83), metal('#b0b5ba', 0.3), 0.006),
         rod('handle', (-0.25, -0.3, 1.05), (0.25, -0.3, 1.05), 0.014, CHROME())]
    for i in range(4): o.append(cyl('knob', 0.025, 0.03, (-0.3 + i * 0.2, -0.28, 0.75), BLK(), rot=(R(90), 0, 0)))
    o += [lathe('wheel', [(0, 0), (0.08, 0), (0.08, 0.05), (0, 0.05)], (sx * 0.45, 0.25, 0.08), BLK(), rot=(0, R(90), 0)) for sx in (-1, 1)]
    o.append(cyl('tank', 0.15, 0.4, (0.3, 0.0, 0.12), WHITEP()))
    o.append(box('board', (0.3, 0.22, 0.02), (0.72, 0, 0.86), wood('#c79b6b'), 0.005)); o.append(rod('tongs', (-0.85, -0.1, 0.87), (-0.6, 0.1, 0.87), 0.008, CHROME()))
    return o

@prop_builder
def k_hammock():
    w = wood('#a87b52', 0.6)
    o = [box('base', (0.08, 3.0, 0.08), (0, 0, 0), w, 0.01)]
    for sy in (-1, 1): o += tube('arc', [(0, sy * 1.5, 0.04), (0, sy * 1.55, 0.6), (0, sy * 1.35, 1.2)], 0.035, w)
    pts = [(0, -1.2 + 0.12 * i, 0.95 - 0.45 * math.sin(math.pi * i / 20)) for i in range(21)]
    for i in range(20):
        a, b_ = pts[i], pts[i + 1]
        o.append(box('cloth', (0.85, 0.13, 0.012), ((a[0] + b_[0]) / 2, (a[1] + b_[1]) / 2, (a[2] + b_[2]) / 2), fabric(['#c0703a', '#e8e2d6', '#3f6f6a'][(i // 3) % 3], 0.95), 0.004, rot=(math.atan2(b_[2] - a[2], b_[1] - a[1]), 0, 0)))
    for sy in (-1, 1):
        for sx in (-1, 1): o.append(rod('rope', (sx * 0.42, sy * 1.2, 0.95), (0, sy * 1.35, 1.2), 0.005, plain('#d9cbb3')))
    o.append(pillow((0, -1.05, 0.78), (0.4, 0.15, 0.3), fabric('#e8c547'), rot=(R(-30), 0, 0)))
    return o

@prop_builder
def k_fire_pit():
    o = [lathe('pit', [(0, 0), (0.55, 0), (0.6, 0.05), (0.6, 0.35), (0.5, 0.4), (0.42, 0.38), (0.42, 0.2), (0, 0.2)], (0, 0, 0), plain('#7a756c', 0.9), segs=40)]
    for i in range(16):
        a = i * 22.5; o.append(box('stone', (0.2, 0.14, 0.12), (0.52 * math.cos(R(a)), 0.52 * math.sin(R(a)), 0.35), plain(['#8a857c', '#6f6a62'][i % 2], 0.9), 0.03, rot=(0, 0, R(a + 90))))
    for i in range(4): o.append(cyl('log', 0.04, 0.5, (0, 0, 0.25), wood('#5a3a26', 0.9), rot=(0, R(90), R(i * 45))))
    for i in range(6): o.append(ellipsoid('flame', (0.05, 0.05, 0.2), (0.12 * math.cos(i), 0.12 * math.sin(i), 0.4), emit('#ff9a30', 6)))
    o.append(cyl('ember', 0.3, 0.01, (0, 0, 0.22), emit('#ff5a1a', 4)))
    return o

@prop_builder
def k_herb_garden():
    w = wood('#8a6a4f', 0.8); o = [box('box', (1.2, 0.5, 0.35), (0, 0, 0.45), w, 0.008), box('soil', (1.14, 0.44, 0.02), (0, 0, 0.78), SOIL(), 0.002)]
    o += legs4(0.55, 0.2, 0.45, 0.03, w, 1.0)
    for i in range(5): o += plant_ball(-0.45 + i * 0.22, 0, 0.88, 0.1, 70 + i, 9, plain(['#5d8f4a', '#7da35a', '#3e6b3f'][i % 3], 0.6))
    o.append(cyl('can', 0.08, 0.2, (0.45, -0.4, 0), metal('#6f9a8a', 0.4))); o.append(rod('spout', (0.5, -0.4, 0.15), (0.68, -0.4, 0.25), 0.012, metal('#6f9a8a', 0.4)))
    return o

@prop_builder
def k_hot_tub():
    o = [box('cab', (2.1, 2.1, 0.6), (0, 0, 0), wood('#5a4636', 0.7), 0.04)]
    for (sx, sy, l, d) in ((0, -1, 2.15, 0.2), (0, 1, 2.15, 0.2), (-1, 0, 0.2, 2.15), (1, 0, 0.2, 2.15)):
        o.append(box('wall', (l, d, 0.3), (sx * 0.975, sy * 0.975, 0.6), wood('#5a4636', 0.7), 0.02)); o.append(box('rim', (l + 0.01, d + 0.01, 0.04), (sx * 0.975, sy * 0.975, 0.9), paint('#d9d4ca', 0.3), 0.015))
    for i in range(6): o.append(box('seat', (0.5, 0.35, 0.05), ((i % 3 - 1) * 0.55, (i // 3 * 2 - 1) * 0.62, 0.6), paint('#d9d4ca', 0.3), 0.03))
    o.append(box('water', (1.75, 1.75, 0.02), (0, 0, 0.8), water('#4fb0d0'), 0.004))
    o.append(box('glow', (1.6, 1.6, 0.02), (0, 0, 0.7), emit('#6fd0ff', 2), 0.05)); random.seed(5)
    for i in range(8): o.append(ellipsoid('bubble', (0.04, 0.04, 0.01), (random.uniform(-0.6, 0.6), random.uniform(-0.6, 0.6), 0.8), WHITEP()))
    o.append(box('steps', (0.8, 0.4, 0.35), (0, -1.25, 0), wood('#5a4636', 0.7), 0.02))
    o.append(rbox('towel', (0.4, 0.3, 0.06), (0.7, -0.85, 0.9), fabric('#e8e2d6'), 0.03))
    return o

@prop_builder
def k_lounger(color='#e8e2d6'):
    t = wood('#a87b52', 0.6)
    o = [box('frame', (0.7, 2.0, 0.06), (0, 0, 0.25), t, 0.01), rbox('pad', (0.65, 1.4, 0.08), (0, -0.25, 0.31), fabric(color), 0.04),
         rbox('back', (0.65, 0.6, 0.08), (0, 0.65, 0.42), fabric(color), 0.04, rot=(R(-40), 0, 0)), box('bk', (0.7, 0.6, 0.04), (0, 0.67, 0.3), t, 0.01, rot=(R(-40), 0, 0))]
    o += legs4(0.3, 0.85, 0.25, 0.025, t, 1.0)
    o.append(rbox('towel', (0.5, 0.3, 0.03), (0, -0.6, 0.39), fabric('#3f8fbf'), 0.015))
    return o

@prop_builder
def k_bike():
    f = paint('#2f6b9a', 0.3, 0.6, 0.4); o = []
    for y in (-0.5, 0.5):
        o.append(torus('tire', 0.33, 0.02, (0, y, 0.35), BLK(), rot=(0, R(90), 0))); o.append(torus('rim', 0.3, 0.008, (0, y, 0.35), CHROME(), rot=(0, R(90), 0)))
        for k in range(8): o.append(rod('spoke', (0, y, 0.35), (0, y + 0.3 * math.cos(k * 0.785), 0.35 + 0.3 * math.sin(k * 0.785)), 0.002, CHROME()))
    o += tube('fr', [(0, -0.5, 0.35), (0, -0.05, 0.38), (0, 0.15, 0.8), (0, -0.4, 0.8), (0, -0.5, 0.35)], 0.018, f)
    o.append(rod('st', (0, -0.05, 0.38), (0, 0.15, 0.8), 0.018, f)); o.append(rod('fork', (0, 0.5, 0.35), (0, 0.42, 0.85), 0.015, f))
    o.append(rod('post', (0, -0.4, 0.8), (0, -0.45, 0.92), 0.012, CHROME())); o.append(rbox('saddle', (0.1, 0.25, 0.04), (0, -0.45, 0.92), leather('#111111'), 0.02))
    o += tube('bars', [(-0.25, 0.38, 0.95), (0, 0.42, 0.92), (0.25, 0.38, 0.95)], 0.012, BLK())
    o.append(rod('kick', (0.05, -0.05, 0.38), (0.15, -0.1, 0.0), 0.008, CHROME()))
    return o

# ============================ WALLS, PARTITIONS, DOORS ============================
@prop_builder
def k_drywall(L=2.0, color='#e8e4dc'):
    return [box('wall', (L, 0.12, 2.6), (0, 0, 0), paint(color, 0.7), 0.006), box('base', (L, 0.14, 0.1), (0, 0, 0), paint('#3a3f45', 0.5), 0.004),
            box('cap', (L, 0.13, 0.03), (0, 0, 2.6), paint('#3a3f45', 0.5), 0.004)]

@prop_builder
def k_brick_half(L=2.0):
    random.seed(3)
    o = [box('cap', (L + 0.02, 0.26, 0.04), (0, 0, 1.06), wood('#6b4a32'), 0.008)]
    for r in range(14):
        off = 0.11 if r % 2 else 0
        x = -L / 2 + off
        while x < L / 2 - 0.02:
            bw = min(0.22, L / 2 - x)
            o.append(box('brick', (bw - 0.012, 0.24, 0.065), (x + bw / 2, 0, r * 0.0757), plain(random.choice(['#8b4a35', '#9a543c', '#7a3f2e']), 0.85), 0.004))
            x += bw
    o.append(box('mortar', (L - 0.01, 0.22, 1.06), (0, 0, 0), plain('#c8c0b0', 0.95), 0.0))
    return o

@prop_builder
def k_half_wall_planter(L=2.0):
    o = [box('wall', (L, 0.35, 0.9), (0, 0, 0), wood('#c79b6b', 0.5, along='X'), 0.01), box('soil', (L - 0.06, 0.29, 0.02), (0, 0, 0.88), SOIL(), 0.002)]
    for i in range(int(L / 0.22)): o += plant_ball(-L / 2 + 0.12 + i * 0.22, 0, 1.0, 0.13, i + 90, 8)
    return o

@prop_builder
def k_glass_door(L=1.2):
    g = glass()
    return [box('frameL', (0.05, 0.08, 2.4), (-L / 2, 0, 0), BLK(), 0.004), box('frameR', (0.05, 0.08, 2.4), (L / 2, 0, 0), BLK(), 0.004), box('head', (L + 0.05, 0.08, 0.08), (0, 0, 2.32), BLK(), 0.004),
            box('door', (L * 0.5, 0.02, 2.25), (L / 4 - 0.05, -0.15, 0.03), g, 0.003, rot=(0, 0, R(-35))), rod('handle', (-0.05, -0.2, 0.9), (-0.05, -0.2, 1.3), 0.012, CHROME())]

@prop_builder
def k_wood_door(L=1.1, color='#6b4a32'):
    w = wood(color, 0.45, along='Y'); f = paint('#f1efea', 0.4)
    o = [box('jambL', (0.1, 0.16, 2.2), (-L / 2, 0, 0), f, 0.006), box('jambR', (0.1, 0.16, 2.2), (L / 2, 0, 0), f, 0.006), box('head', (L + 0.1, 0.16, 0.12), (0, 0, 2.2), f, 0.006)]
    d = box('door', (L - 0.12, 0.045, 2.17), (0, 0, 0.0), w, 0.006)
    g = group([d, box('panel', (L - 0.4, 0.05, 0.7), (0, 0, 1.2), w, 0.02), box('panel2', (L - 0.4, 0.05, 0.7), (0, 0, 0.25), w, 0.02),
               lathe('knob', [(0, 0), (0.03, 0.0), (0.035, 0.04), (0, 0.05)], (L / 2 - 0.16, -0.05, 1.0), BRASS(), rot=(R(90), 0, 0))], 0, 0, 0)
    g.location = (-L / 2 + 0.06, 0, 0); g.rotation_euler = (0, 0, R(-60))
    for c in g.children: c.location.x += (L - 0.12) / 2
    o.append(g)
    return o

@prop_builder
def k_folding_screen():
    o = []
    for i in range(4):
        a = (1 if i % 2 else -1) * 20
        x = -0.75 + i * 0.5
        o.append(group([box('frame', (0.48, 0.04, 1.75), (0, 0, 0.05), WALNUT(), 0.008), box('panel', (0.4, 0.045, 1.6), (0, 0, 0.12), fabric('#e9dcc3', 0.95), 0.004)] +
                       [box('lat', (0.4, 0.05, 0.015), (0, 0, 0.3 + k * 0.3), WALNUT(), 0.003) for k in range(5)], x, 0, a))
    return o

@prop_builder
def k_acoustic_panel(L=1.6, color='#3f6f6a'):
    o = [box('panel', (L, 0.06, 1.6), (0, 0, 0.12), fabric(color, 0.98), 0.025)]
    o += [box('foot', (0.06, 0.45, 0.04), (sx * (L / 2 - 0.15), 0, 0), ALU(), 0.01) for sx in (-1, 1)]
    o += [box('post', (0.04, 0.04, 0.14), (sx * (L / 2 - 0.15), 0, 0.02), ALU(), 0.005) for sx in (-1, 1)]
    for i in range(5): o.append(box('groove', (0.008, 0.065, 1.5), (-L / 2 + (i + 1) * L / 6, 0, 0.17), fabric(color, 1.0), 0.0))
    return o

@prop_builder
def k_shelf_divider():
    w = OAKW(); o = []
    for i in range(5): o.append(box('h', (1.6, 0.35, 0.025), (0, 0, i * 0.45), w, 0.004))
    for i in range(5): o.append(box('v', (0.025, 0.35, 1.825), (-0.8 + i * 0.4, 0, 0), w, 0.004))
    random.seed(31)
    for r in range(4):
        for c in range(4):
            x, z = -0.6 + c * 0.4, 0.025 + r * 0.45; k = (r * 4 + c) % 4
            if k == 0: o += books(x - 0.17, x + 0.15, 0, z, r * 5 + c)
            elif k == 1: o += plant_ball(x, 0, z + 0.2, 0.1, r * 4 + c, 7); o.append(cyl('pot', 0.06, 0.1, (x, 0, z), ceramic()))
            elif k == 2: o.append(lathe('v', [(0, 0), (0.05, 0), (0.08, 0.1), (0.03, 0.25), (0, 0.25)], (x, 0, z), ceramic(['#2f4a6b', '#c45a3c', '#e8e2d6'][c % 3])))
    return o

@prop_builder
def k_stanchions():
    o = []
    for x in (-1.0, 0.0, 1.0):
        o.append(lathe('post', [(0, 0), (0.17, 0), (0.17, 0.03), (0.03, 0.05), (0.025, 0.95), (0.04, 1.0), (0, 1.0)], (x, 0, 0), BRASS()))
    for x0 in (-1.0, 0.0):
        pts = [(x0 + 0.1 * i, 0, 0.95 - 0.12 * math.sin(math.pi * i / 10)) for i in range(11)]
        o += tube('rope', pts, 0.022, fabric('#7a1f2a', 0.6), joints=True)
    return o
