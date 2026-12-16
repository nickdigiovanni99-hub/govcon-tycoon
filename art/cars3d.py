# Procedural, realistic-proportioned cars for the 3D city (exported as GLB for three.js).
#
# Every car is one lofted body shell: each cross-section runs from the underside over the rocker, the door
# bulge, a crisp shoulder (character) line and the beltline into a greenhouse with tumblehome and a crowned
# roof. Outside the greenhouse the same points collapse into a crowned hood / deck lid. Glass is flush with
# the body (faces of the shell get the glass material), pillars and window frames are black trim, door seams
# are hairline strips, wheel arches are cut with a boolean and lined. Lights, grille, intakes, diffusers and
# livery are "decal patches": grids of rays cast onto the finished shell, so they wrap around the corners.
# Wheels (tyre with sidewall bulge, alloy with spokes, barrel and brake disc) are four separate objects with
# their origin at the hub so the game can spin and steer them. A simple interior (tub, seats, dash, wheel)
# shows through the tinted glass.
#
# Conventions the game relies on (src/ui/city3d.ts):
#   front of the car faces +x, wheels stand on z = 0, lengths in metres;
#   object 'body' (origin at the centre of mass, the game pitches/rolls it), objects 'wheel_fl', 'wheel_fr',
#   'wheel_rl', 'wheel_rr' (origin at the hub, axle along Blender y);
#   material names: paint (re-tinted in game), trim, tyre, glass, alloy, head, tail, interior, plate, plus a few
#   fixed livery materials (lbred, lbblue, signw, cargo, stripe).
# Run: /opt/bpyenv/bin/python cars3d.py --out /tmp/cars3d [--only sedan,suv] [--preview] [--pack ../assets/car3d]
import bpy, bmesh, sys, os, math, json, base64
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT = sys.argv[sys.argv.index('--out') + 1]
ONLY = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
PREVIEW = '--preview' in sys.argv
PACK = sys.argv[sys.argv.index('--pack') + 1] if '--pack' in sys.argv else None
os.makedirs(OUT, exist_ok=True)

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1,)
MATS = {}
def mat(name, col, rough=0.5, metal=0.0, coat=0.0, emit=None, alpha=1.0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = 0.03
    if emit: b.inputs['Emission Color'].default_value = srgb(emit[0]); b.inputs['Emission Strength'].default_value = emit[1]
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: pass
    MATS[name] = m; return m

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()

def link(name, bm, mats, sharp=38):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for m in mats: me.materials.append(m)
    shade(ob, sharp); return ob

def shade(ob, angle=38):
    me = ob.data
    for p in me.polygons: p.use_smooth = True
    try: me.set_sharp_from_angle(angle=math.radians(angle))
    except Exception: pass

def clamp(x, a, b): return a if x < a else b if x > b else x
def lerp(a, b, t): return a + (b - a) * t
def sstep(a, b, x): t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def interp(table, t):
    """table: (t, value) pairs sorted by t; monotone cubic (PCHIP) so surfaces flow without plateaus at the keys."""
    if t <= table[0][0]: return table[0][1]
    if t >= table[-1][0]: return table[-1][1]
    xs = [a for a, _ in table]; ys = [b for _, b in table]; n = len(xs)
    d = [(ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]) for i in range(n - 1)]
    m = [d[0]] + [0.0 if d[i - 1] * d[i] <= 0 else 2 / (1 / d[i - 1] + 1 / d[i]) for i in range(1, n - 1)] + [d[-1]]
    for i in range(n - 1):
        if t <= xs[i + 1]:
            h = xs[i + 1] - xs[i]; u = (t - xs[i]) / h
            h00 = 2 * u ** 3 - 3 * u ** 2 + 1; h10 = u ** 3 - 2 * u ** 2 + u; h01 = -2 * u ** 3 + 3 * u ** 2; h11 = u ** 3 - u ** 2
            return h00 * ys[i] + h10 * h * m[i] + h01 * ys[i + 1] + h11 * h * m[i + 1]
    return ys[-1]

def rbox(name, size, loc, m, sub=2, rot=(0, 0, 0)):
    """A rounded box (cube + subdivision), for mirrors, seats, light bars."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); ob = bpy.context.object; ob.name = name
    ob.scale = size; bpy.ops.object.transform_apply(scale=True)
    if sub:
        b = ob.modifiers.new('b', 'BEVEL'); b.width = min(size) * 0.3; b.segments = 2
        s = ob.modifiers.new('s', 'SUBSURF'); s.levels = 1; s.render_levels = 1
    ob.data.materials.append(m); shade(ob, 50); return ob

def box(name, size, loc, m, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); ob = bpy.context.object; ob.name = name
    ob.scale = size; bpy.ops.object.transform_apply(scale=True)
    if bevel:
        b = ob.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'
    ob.data.materials.append(m); shade(ob, 35); return ob

def cyl(name, r, depth, loc, m, rot=(math.pi / 2, 0, 0), verts=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot); ob = bpy.context.object; ob.name = name
    ob.data.materials.append(m); shade(ob, 30); return ob

def plate(name, loc, facing, m):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=(math.pi / 2, 0, math.pi / 2 if facing > 0 else -math.pi / 2)); ob = bpy.context.object; ob.name = name
    ob.scale = (0.52, 0.12, 1); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.data.materials.append(m); return ob

# ---------- car types ----------
# t runs 0 (rear) .. 1 (front). top: the beltline / hood / deck-lid height. bot: underside (bumper lower edges
# rise at the ends). gh: greenhouse (rear glass base, roof rear, roof front, windshield base, roof height,
# roof half-width as a share of the body half-width). side: where side glass runs; bpil: black pillars (t);
# seams: door shut lines (t). cr: plan-view corner radius (x, y) in metres.
TYPES = {
    'sedan': dict(L=4.85, W=1.86, r=0.345, tw=0.235, rim=0.64, axle=(0.205, 0.79), cr=(0.5, 0.2),
                  top=[(0, 0.80), (0.025, 0.94), (0.07, 1.0), (0.2, 1.0), (0.4, 0.985), (0.66, 0.955), (0.8, 0.89), (0.92, 0.81), (0.975, 0.74), (1, 0.64)],
                  bot=[(0, 0.40), (0.03, 0.27), (0.09, 0.19), (0.9, 0.17), (0.965, 0.2), (1, 0.30)],
                  gh=(0.175, 0.37, 0.545, 0.70, 1.45, 0.71), side=(0.27, 0.655), bpil=[0.468], seams=[0.278, 0.468, 0.688],
                  head=(18, 52, -0.15, -0.115, -0.055, -0.03), tail=(16, 60, -0.15, -0.12, -0.04, -0.02), bar=True, spokes='twin5', chrome=True),
    'coupe': dict(L=4.70, W=1.89, r=0.35, tw=0.255, rim=0.68, axle=(0.19, 0.80), cr=(0.5, 0.22),
                  top=[(0, 0.78), (0.025, 0.91), (0.06, 0.96), (0.2, 0.955), (0.4, 0.93), (0.62, 0.89), (0.78, 0.83), (0.92, 0.74), (0.975, 0.67), (1, 0.56)],
                  bot=[(0, 0.37), (0.03, 0.24), (0.09, 0.16), (0.9, 0.145), (0.965, 0.18), (1, 0.27)],
                  gh=(0.13, 0.42, 0.555, 0.705, 1.33, 0.66), side=(0.33, 0.63), bpil=[], seams=[0.405, 0.69],
                  head=(16, 56, -0.12, -0.09, -0.05, -0.03), tail=(14, 62, -0.12, -0.1, -0.035, -0.02), bar=True, spokes='y10', caliper=True),
    'hatch': dict(L=4.25, W=1.80, r=0.33, tw=0.225, rim=0.62, axle=(0.185, 0.80), cr=(0.45, 0.2),
                  top=[(0, 0.86), (0.03, 0.97), (0.15, 0.985), (0.6, 0.965), (0.75, 0.92), (0.9, 0.83), (0.97, 0.74), (1, 0.62)],
                  bot=[(0, 0.42), (0.03, 0.28), (0.09, 0.19), (0.9, 0.175), (0.965, 0.21), (1, 0.31)],
                  gh=(0.012, 0.11, 0.52, 0.685, 1.48, 0.75), side=(0.215, 0.6), bpil=[0.47], seams=[0.225, 0.47, 0.70],
                  head=(20, 54, -0.16, -0.12, -0.06, -0.035), tail=(30, 66, -0.16, -0.12, -0.01, 0.0), bar=False, spokes='five', gw=14),
    'suv': dict(L=4.70, W=1.88, r=0.37, tw=0.235, rim=0.6, axle=(0.19, 0.80), cr=(0.42, 0.2),
                top=[(0, 0.98), (0.03, 1.08), (0.5, 1.085), (0.7, 1.06), (0.85, 1.0), (0.95, 0.93), (1, 0.80)],
                bot=[(0, 0.50), (0.03, 0.36), (0.1, 0.27), (0.9, 0.26), (0.965, 0.32), (1, 0.43)],
                gh=(0.012, 0.075, 0.575, 0.72, 1.70, 0.80), side=(0.095, 0.62), bpil=[0.47, 0.228], seams=[0.235, 0.47, 0.715],
                head=(20, 56, -0.16, -0.12, -0.06, -0.035), tail=(26, 66, -0.17, -0.13, -0.02, -0.01), bar=False, spokes='six', clad=True, gw=18),
    'lux': dict(L=5.15, W=2.0, r=0.40, tw=0.27, rim=0.66, axle=(0.17, 0.79), cr=(0.4, 0.18),
                top=[(0, 1.04), (0.03, 1.14), (0.6, 1.15), (0.75, 1.13), (0.88, 1.09), (0.97, 1.02), (1, 0.90)],
                bot=[(0, 0.52), (0.03, 0.38), (0.1, 0.28), (0.9, 0.27), (0.965, 0.33), (1, 0.44)],
                gh=(0.012, 0.06, 0.6, 0.735, 1.88, 0.84), side=(0.08, 0.64), bpil=[0.452, 0.235], seams=[0.24, 0.452, 0.72],
                head=(16, 50, -0.14, -0.12, -0.075, -0.06), tail=(22, 64, -0.15, -0.12, -0.03, -0.02), bar=True, gw=24, spokes='twin5', chrome=True, roofglass=True),
    'van': dict(L=5.10, W=1.99, r=0.36, tw=0.235, rim=0.6, axle=(0.175, 0.795), cr=(0.42, 0.22),
                top=[(0, 0.92), (0.03, 1.0), (0.6, 1.0), (0.75, 0.975), (0.86, 0.92), (0.96, 0.83), (1, 0.70)],
                bot=[(0, 0.46), (0.03, 0.33), (0.1, 0.22), (0.9, 0.21), (0.965, 0.27), (1, 0.37)],
                gh=(0.012, 0.055, 0.655, 0.80, 1.78, 0.86), side=(0.075, 0.69), bpil=[0.555, 0.30], seams=[0.31, 0.555, 0.77],
                head=(20, 56, -0.16, -0.12, -0.05, -0.03), tail=(28, 66, -0.17, -0.13, -0.02, -0.01), bar=False, spokes='five', gw=18),
    'pickup': dict(L=5.80, W=2.03, r=0.41, tw=0.265, rim=0.6, axle=(0.16, 0.79), cr=(0.35, 0.16),
                   top=[(0, 1.22), (0.02, 1.30), (0.4, 1.30), (0.7, 1.28), (0.85, 1.23), (0.96, 1.14), (1, 1.0)],
                   bot=[(0, 0.62), (0.03, 0.50), (0.1, 0.40), (0.9, 0.38), (0.965, 0.44), (1, 0.52)],
                   gh=(0.41, 0.43, 0.605, 0.73, 1.93, 0.86), side=(0.44, 0.65), bpil=[0.53], seams=[0.405, 0.445, 0.53, 0.712],
                   head=(14, 50, -0.20, -0.18, -0.06, -0.05), tail=(70, 88, -0.35, -0.35, -0.02, -0.02), bar=False, spokes='six', clad=True, bed=(0.012, 0.395), gw=30),
    'box': dict(L=6.40, W=2.20, r=0.42, tw=0.25, rim=0.55, axle=(0.18, 0.835), cr=(0.3, 0.16), cab=0.665,
                top=[(0.665, 1.22), (0.85, 1.21), (0.92, 1.17), (0.975, 1.06), (1, 0.92)],
                bot=[(0.665, 0.50), (0.9, 0.48), (0.965, 0.52), (1, 0.56)],
                gh=(0.665, 0.668, 0.835, 0.915, 2.32, 0.9), side=(0.70, 0.88), bpil=[], seams=[0.695, 0.878],
                head=(12, 46, -0.20, -0.18, -0.07, -0.06), tail=None, bar=False, spokes='steel', cargo=2.95, gw=30),
}
# game models: type, paint colour (re-tinted unless fixed), extras
CARS = {
    'sedan': ('sedan', '#3d5677', {}), 'coupe': ('coupe', '#7a2230', {}), 'hatch': ('hatch', '#c46a3c', {}), 'suv': ('suv', '#2f5d50', {}),
    'lux': ('lux', '#16181c', {}), 'van': ('van', '#d9d6cf', {}), 'pickup': ('pickup', '#8a9099', {}),
    'taxi': ('sedan', '#f2c12e', {'sign': True}), 'police': ('sedan', '#f4f4f2', {'police': True}),
    'delivery': ('box', '#e9e6df', {'stripe': '#2f4a6b'}), 'ambulance': ('box', '#f4f4f2', {'stripe': '#c0302a', 'amb': True}),
}

# half-ring point indices
P_UNDER, P_ROCK0, P_ROCK1, P_ROCK2, P_DOOR, P_CHAR0, P_CHAR1, P_SHO, P_BELT = range(9)
G0, G1, G2, G3, R0, R1, R2 = range(9, 16)
NHALF = 16

def build(model):
    tname, paint_col, ex = CARS[model]; T = TYPES[tname]
    L, W, r = T['L'], T['W'], T['r']
    x0 = -L / 2; X = lambda t: x0 + t * L
    t_lo = T.get('cab', 0.0)
    M = dict(
        paint=mat('paint', paint_col, rough=0.3, metal=0.5, coat=1.0), trim=mat('trim', '#0d0e10', rough=0.25),
        tyre=mat('tyre', '#1a1b1d', rough=0.9), glass=mat('glass', '#0a1118', rough=0.02, metal=0.0, alpha=0.55),
        alloy=mat('alloy', '#c2c6cc', rough=0.22, metal=1.0), head=mat('head', '#e8edf2', rough=0.05, emit=('#fff4e2', 1.5)),
        tail=mat('tail', '#7a0a10', rough=0.08, emit=('#ff1a14', 1.2)), interior=mat('interior', '#2a2b2e', rough=0.8),
        plate=mat('plate', '#eef0f2', rough=0.5))
    ML = list(M.values()); MI = {k: i for i, k in enumerate(M)}
    gb, gr0, gr1, gf, gz, grs = T['gh']
    ax = [X(a) for a in T['axle']]
    crx, cry = T['cr']

    def half_w(t, low=False):
        x = X(t); e = min(x - X(t_lo), X(1) - x)
        hw = W / 2 - cry + cry * math.sqrt(max(0.0, 1 - (1 - min(1.0, e / crx)) ** 2)) if e < crx else W / 2
        hw *= 1 - 0.025 * (2 * t - 1) ** 2
        if low: hw += sum(0.022 * math.exp(-((x - a) / 0.7) ** 2) for a in ax)
        return hw

    def rise(t):
        """0 outside the greenhouse, 1 under the roof."""
        if gb <= t < gr0: s = (t - gb) / max(1e-4, gr0 - gb); return 1 - (1 - s) ** 2
        if gr0 <= t <= gr1: return 1.0
        if gr1 < t <= gf: s = (gf - t) / max(1e-4, gf - gr1); return 1 - (1 - s) ** 1.45
        return 0.0

    def ring(t):
        hw, hl = half_w(t), half_w(t, True); zt = interp(T['top'], t); zb = interp(T['bot'], t); h = zt - zb
        pts = [(0, zb), (hl * 0.82, zb), (hl - 0.05, zb + 0.025), (hl - 0.012, zb + 0.10), (hl, zb + 0.42 * h),
               (hl + 0.008, zb + 0.66 * h), (hw - 0.016, zb + 0.695 * h), (hw - 0.03, zt - 0.025), (hw - 0.065, zt)]
        u = rise(t)
        roofz = gz - 0.035 * ((t - (gr0 + gr1) / 2) / max(0.05, (gr1 - gr0) / 2)) ** 2 if u >= 1 else gz
        H = u * (roofz - zt)
        gw = hw - 0.075; rw = hw * grs; rwe = lerp(gw - 0.05, rw, u ** 0.7)
        crown = 0.045 * (1 - u)   # hood / deck crown where there is no greenhouse
        def gp(f, wf, c):
            return (gw - (gw - rwe) * wf, zt + 0.012 + f * max(0.0, H - 0.012) + crown * c)
        pts += [gp(0, 0, 0.05), gp(0.30, 0.10, 0.25), gp(0.62, 0.32, 0.45), gp(0.93, 0.85, 0.6),
                (rwe - 0.06 * (0.4 + u), zt + 0.012 + max(0.0, H - 0.012) * 0.985 + crown * 0.8), (rwe * 0.55, zt + max(0.0, H) + 0.004 * u + crown * 0.95), (0, zt + H + 0.006 * u + crown)]
        return pts

    # materials per face: (t at the middle of the station span, half segment index)
    sg0, sg1 = T['side']
    def face_mat(t, seg):
        u = rise(t)
        if seg == P_UNDER: return 'tyre'
        if seg in (P_ROCK0, P_ROCK1): return 'tyre' if T.get('clad') else 'paint'
        if seg < P_BELT:
            for s in T['seams']:
                if abs(t - s) < 0.0011 and P_ROCK1 <= seg: return 'trim'
            return 'paint'
        in_side = sg0 <= t <= sg1
        if seg == P_BELT: return ('alloy' if T.get('chrome') else 'trim') if in_side else 'paint'
        if seg in (G0, G1, G2):
            if in_side:
                for b in T['bpil']:
                    if abs(t - b) < 0.012: return 'trim'
                return 'glass'
            if gr1 < t < gf and u > 0.02: return 'trim'           # mirror sail / A-pillar base
            if gb < t < gr0 and u > 0.02 and tname not in ('sedan', 'coupe'): return 'trim'
            return 'paint'
        if seg == G3: return 'paint'
        # roof surface
        if gr1 < t < gf - 0.004 and u > 0.0: return 'glass'
        if gb + 0.004 < t < gr0 and u > 0.0: return 'glass'
        if T.get('roofglass') and gr0 + 0.03 < t < gr1 - 0.02 and seg == R1 and False: return 'glass'
        return 'paint'

    # stations: dense uniform plus every boundary, plus the end rounding
    keys = {gb, gr0, gr1, gf, sg0, sg1} | {b - 0.012 for b in T['bpil']} | {b + 0.012 for b in T['bpil']}
    for s in T['seams']: keys |= {s - 0.0011, s + 0.0011}
    span = 1 - t_lo; n = int(span * L / 0.068)
    ts = {t_lo + span * i / n for i in range(n + 1)} | {k for k in keys if t_lo < k < 1}
    for e in (0.004, 0.012, 0.025, 0.045, 0.07, 0.10, 0.14, 0.19):
        ts |= {t_lo + e / L * 1.0, 1 - e / L} if t_lo == 0 else {1 - e / L}
    ts = sorted(ts)
    ts = [t for i, t in enumerate(ts) if i == 0 or t - ts[i - 1] > 1e-5]

    bm = bmesh.new(); rings = []
    half_of = list(range(NHALF)) + list(range(NHALF - 2, 0, -1))
    for t in ts:
        half = ring(t); x = X(t)
        pts = [(x, y, z) for y, z in half] + [(x, -y, z) for y, z in reversed(half[1:-1])]
        rings.append([bm.verts.new(p) for p in pts])
    nr = len(rings[0])
    for k, (a, b) in enumerate(zip(rings, rings[1:])):
        tm = (ts[k] + ts[k + 1]) / 2
        for i in range(nr):
            j = (i + 1) % nr
            f = bm.faces.new((a[i], a[j], b[j], b[i]))
            seg = min(half_of[i], half_of[j])
            f.material_index = MI[face_mat(tm, seg)]
    # end caps with a small chamfer ring so the nose and tail are not knife edges
    for end, ringv, sgn in ((0, rings[0], -1), (1, rings[-1], 1)):
        cz = sum(v.co.z for v in ringv) / nr
        inner = [bm.verts.new((v.co.x + sgn * 0.025, v.co.y * 0.93, cz + (v.co.z - cz) * 0.9)) for v in ringv]
        for i in range(nr):
            j = (i + 1) % nr; f = bm.faces.new((ringv[i], ringv[j], inner[j], inner[i])); f.material_index = MI['paint']
        f = bm.faces.new(inner); f.material_index = MI['paint']
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    body = link('body', bm, ML, 32)
    # pickup bed: a box cut from the rear of the body
    if 'bed' in T:
        b0, b1 = T['bed']; zt = interp(T['top'], 0.2)
        cut = box('bedcut', ((b1 - b0) * L, W - 0.16, 1.0), (X((b0 + b1) / 2), 0, zt - 0.48 + 0.5), M['tyre'])
        md = body.modifiers.new('bed', 'BOOLEAN'); md.object = cut; md.operation = 'DIFFERENCE'; md.solver = 'EXACT'
        try: md.material_mode = 'TRANSFER'
        except Exception: pass
        bpy.context.view_layer.objects.active = body; bpy.ops.object.modifier_apply(modifier='bed'); bpy.data.objects.remove(cut, do_unlink=True)
    # wheel arches: a cylinder cut whose faces become the black arch liner
    for a in ax:
        if T.get('cab') and a < X(t_lo): continue
        cut = cyl('arch', r + 0.058, W + 0.6, (a, 0, r + 0.01), M['tyre'], verts=40)
        md = body.modifiers.new('arch', 'BOOLEAN'); md.object = cut; md.operation = 'DIFFERENCE'; md.solver = 'EXACT'
        try: md.material_mode = 'TRANSFER'
        except Exception: pass
        bpy.context.view_layer.objects.active = body; bpy.ops.object.modifier_apply(modifier='arch'); bpy.data.objects.remove(cut, do_unlink=True)
    shade(body, 32)
    parts = [body]
    dg = bpy.context.evaluated_depsgraph_get(); bvh = BVHTree.FromObject(body, dg)

    def surf(o, d):
        hit = bvh.ray_cast(Vector(o), Vector(d).normalized(), 20)
        return hit if hit[0] is not None else None

    def patch(name, m, na, nb, ray, off=0.004):
        pb = bmesh.new(); grid = []
        for i in range(na + 1):
            row = []
            for j in range(nb + 1):
                o, d = ray(i / na, j / nb); h = surf(o, d)
                row.append(pb.verts.new(h[0] + h[1] * off) if h else None)
            grid.append(row)
        for i in range(na):
            for j in range(nb):
                q = (grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1])
                if all(q): pb.faces.new(q)
        bmesh.ops.recalc_face_normals(pb, faces=pb.faces)
        ob = link(name, pb, [m], 50); parts.append(ob); return ob

    xf, xr = X(1), X(t_lo) if not T.get('cab') else X(0)
    def corner(front, s, phi, z):
        ca = xf - 0.9 if front else X(t_lo) + 0.9
        a = math.radians(phi) if front else math.pi - math.radians(phi)
        dx, dy = math.cos(a), s * math.sin(a)
        return (ca + dx * 6, dy * 6, z), (-dx, -dy, 0)

    zf = interp(T['top'], 0.97); zrr = interp(T['top'], t_lo + 0.03)
    # headlights: a dark housing with a bright LED lens and a daytime-running strip, wrapping the corner
    p0, p1, zl0, zl1, zh0, zh1 = T['head']
    for s in (1, -1):
        patch('headhouse', M['trim'], 12, 3, lambda a, b: corner(True, s, lerp(p0 - 2, p1 + 3, a), zf + lerp(lerp(zl0, zl1, a) - 0.012, lerp(zh0, zh1, a) + 0.012, b)), 0.004)
        patch('headlens', M['head'], 12, 2, lambda a, b: corner(True, s, lerp(p0 + 3, p1 - 2, a), zf + lerp(lerp(zl0, zl1, a) + 0.025, lerp(zh0, zh1, a) - 0.004, b)), 0.007)
        # fog / indicator strip low on the bumper
        zb_f = interp(T['bot'], 0.98)
        patch('drl', M['head'], 6, 1, lambda a, b: corner(True, s, lerp(p1 - 16, p1 - 4, a), zb_f + 0.10 + 0.025 * b), 0.005)
    # grille and lower intake
    zbf = interp(T['bot'], 0.99)
    gtop = zf + (T['head'][4] if tname != 'pickup' else -0.02); gh_ = 0.17 if tname not in ('pickup', 'box', 'lux') else 0.32
    gwd = T.get('gw', p0 - 3)
    patch('grille', M['trim'], 12, 3, lambda a, b: corner(True, 1, lerp(-gwd, gwd, a), lerp(gtop - gh_, gtop, b)), 0.005)
    patch('intake', M['trim'], 10, 2, lambda a, b: corner(True, 1, lerp(-p1 + 14, p1 - 14, a), lerp(zbf + 0.03, zbf + 0.13, b)), 0.005)
    if T.get('chrome'):
        patch('grillebar', M['alloy'], 10, 1, lambda a, b: corner(True, 1, lerp(-gwd, gwd, a), gtop - gh_ * 0.45 + 0.02 * b), 0.007)
    # tail lights, an optional light bar across the boot, and the rear diffuser
    if T['tail']:
        q0, q1, tl0, tl1, th0, th1 = T['tail']
        for s in (1, -1):
            patch('tailhouse', M['trim'], 12, 3, lambda a, b: corner(False, s, lerp(q0 - 2, q1 + 2, a), zrr + lerp(lerp(tl0, tl1, a) - 0.01, lerp(th0, th1, a) + 0.01, b)), 0.004)
            patch('taillens', M['tail'], 12, 3, lambda a, b: corner(False, s, lerp(q0, q1, a), zrr + lerp(lerp(tl0, tl1, a), lerp(th0, th1, a), b)), 0.007)
        if T['bar']:
            patch('tailbar', M['tail'], 14, 1, lambda a, b: corner(False, 1, lerp(-q0, q0, a), zrr + lerp(tl0, th0, 0.55) + 0.022 * b), 0.007)
        zbr = interp(T['bot'], t_lo + 0.01)
        patch('diffuser', M['tyre'], 12, 2, lambda a, b: corner(False, 1, lerp(-q1 + 8, q1 - 8, a), lerp(zbr + 0.01, zbr + 0.11, b)), 0.004)
    # plates
    hp = surf((xf + 2, 0, zbf + 0.21), (-1, 0, 0)); parts.append(plate('plate_f', (hp[0].x + 0.012, 0, zbf + 0.21) if hp else (xf, 0, zbf + 0.21), 1, M['plate']))
    if not T.get('cab'):
        zp = zrr + (T['tail'][2] - 0.16 if T['tail'][2] > -0.2 else -0.5)
        if 'bed' in T: zp = interp(T['bot'], 0.02) + 0.22
        hp = surf((X(0) - 2, 0, zp), (1, 0, 0)); parts.append(plate('plate_r', (hp[0].x - 0.012, 0, zp) if hp else (X(0), 0, zp), -1, M['plate']))

    # mirrors on the A-pillar base, door handles at the shoulder line
    tm_ = gf - 0.22 * (gf - gr1); xm = X(tm_); ztm = interp(T['top'], tm_)
    for s in (1, -1):
        h = surf((xm, s * 4, ztm + 0.06), (0, -s, 0)); ym = h[0].y if h else s * (W / 2 - 0.08)
        parts.append(rbox('mirror', (0.13, 0.20, 0.12), (xm - 0.02, ym + s * 0.13, ztm + 0.10), M['paint'], rot=(0, 0, s * math.radians(-8))))
        parts.append(box('mstalk', (0.07, 0.10, 0.04), (xm, ym + s * 0.04, ztm + 0.06), M['trim']))
        parts.append(box('mglass', (0.01, 0.15, 0.085), (xm - 0.085, ym + s * 0.135, ztm + 0.10), M['alloy']))
        zh_ = interp(T['top'], 0.5) - 0.13
        for tdoor in ([T['seams'][-2] - 0.06, T['seams'][-3] - 0.04] if len(T['seams']) >= 3 else [T['seams'][-1] - 0.07]):
            h = surf((X(tdoor), s * 4, zh_), (0, -s, 0))
            if h: parts.append(rbox('handle', (0.17, 0.035, 0.035), (X(tdoor), h[0].y + s * 0.01, zh_), M['paint'] if not T.get('chrome') else M['alloy'], sub=1))
    # arch lips (plastic cladding) on SUVs and trucks
    if T.get('clad'):
        for a in ax:
            for s in (1, -1):
                h = surf((a, s * 4, r + 0.1), (0, -s, 0)); ys = (h[0].y if h else s * W / 2) - s * 0.02
                pts = [(a + math.cos(th) * (r + 0.1), ys + s * 0.035, r + 0.01 + math.sin(th) * (r + 0.1)) for th in [math.radians(8 + i * 164 / 18) for i in range(19)]]
                cu = bpy.data.curves.new('lip', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.045; cu.bevel_resolution = 1
                sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
                for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
                ob = bpy.data.objects.new('lip', cu); bpy.context.scene.collection.objects.link(ob); cu.materials.append(M['tyre']); parts.append(ob)
        # roof rails
        for s in (1, -1):
            pts = [(X(t), s * (half_w(t) * grs - 0.07), gz + 0.035) for t in [gr0 + 0.02 + i * (gr1 - gr0 - 0.06) / 10 for i in range(11)]]
            cu = bpy.data.curves.new('rail', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.018; cu.bevel_resolution = 1
            sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
            for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
            ob = bpy.data.objects.new('rail', cu); bpy.context.scene.collection.objects.link(ob); cu.materials.append(M['trim']); parts.append(ob)

    # interior: tub, seats, dash and steering wheel, a headliner; seen through the glass
    zbelt = interp(T['top'], (gr0 + gr1) / 2); zfl = interp(T['bot'], 0.5) + 0.22
    xi0 = X(max(gb, gr0 - 0.06)) + 0.05 if tname not in ('box',) else X(gb) + 0.05
    xi1 = X(gf) - 0.15; wi = W / 2 - 0.14
    ib = bmesh.new()
    vs = [ib.verts.new(p) for p in [(xi0, -wi, zfl), (xi1, -wi, zfl), (xi1, wi, zfl), (xi0, wi, zfl), (xi0, -wi, zbelt - 0.02), (xi1, -wi, zbelt - 0.02), (xi1, wi, zbelt - 0.02), (xi0, wi, zbelt - 0.02)]]
    for f in [(0, 1, 2, 3), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]: ib.faces.new([vs[i] for i in f])
    parts.append(link('tub', ib, [M['interior']], 30))
    parts.append(box('headliner', (max(0.2, X(gr1) - X(gr0) - 0.3), 2 * half_w(0.5) * grs - 0.3, 0.02), ((X(gr0) + X(gr1)) / 2, 0, gz - 0.13), M['interior']))
    seat = mat('seat', '#2a2b2e', rough=0.8)
    seat_rows = [X(gf) - 1.25] + ([X(gf) - 2.15] if tname not in ('coupe', 'box') and X(gf) - 2.15 > xi0 + 0.3 else [])
    if tname in ('van', 'lux') and X(gf) - 3.0 > xi0 + 0.3: seat_rows.append(X(gf) - 3.0)
    for k, xs in enumerate(seat_rows):
        for s in ((1, -1) if k == 0 else (1, 0, -1)):
            if k > 0 and s == 0: continue
            ys = s * (0.38 if k == 0 else 0.4); wseat = 0.5 if k == 0 else 0.62
            top_ = min(zfl + 1.06, gz - 0.16); bh = top_ - 0.2 - (zfl + 0.3)
            parts.append(box('seat', (0.5, wseat, 0.14), (xs, ys, zfl + 0.25), seat, bevel=0.04))
            parts.append(box('back', (0.13, wseat, bh), (xs - 0.28, ys, zfl + 0.3 + bh / 2), seat, rot=(0, math.radians(-14), 0), bevel=0.04))
            parts.append(box('rest', (0.1, wseat * 0.55, 0.15), (xs - 0.36, ys, top_ - 0.1), seat, rot=(0, math.radians(-14), 0), bevel=0.03))
    parts.append(box('dash', (0.45, 2 * wi, 0.22), (X(gf) - 0.2, 0, zbelt - 0.02), M['interior'], bevel=0.04))
    bpy.ops.mesh.primitive_torus_add(major_radius=0.19, minor_radius=0.022, major_segments=20, minor_segments=6, location=(X(gf) - 0.55, 0.38, zbelt + 0.12), rotation=(0, math.radians(-62), 0))
    sw = bpy.context.object; sw.data.materials.append(seat); shade(sw, 60); parts.append(sw)

    # ---- variants ----
    if 'bed' in T:
        b0, b1 = T['bed']; zt = interp(T['top'], 0.2)
        parts.append(box('bedliner', ((b1 - b0) * L - 0.02, W - 0.18, 0.03), (X((b0 + b1) / 2), 0, zt - 0.47), M['tyre']))
        for s in (1, -1): parts.append(box('bedrail', ((b1 - b0) * L, 0.07, 0.03), (X((b0 + b1) / 2), s * (W / 2 - 0.09), zt + 0.012), M['trim']))
        zrt = interp(T['top'], 0.01)
        for s in (1, -1):   # tall tail lights on the bed corners
            parts.append(box('tailv', (0.04, 0.1, 0.42), (X(0) + 0.02, s * (W / 2 - 0.07), zrt - 0.28), M['tail'], bevel=0.01))
    if T.get('cab'):
        c1 = X(T['cab']) - 0.12; cz = T['cargo']; zfloor = 2 * r + 0.12
        cargo_m = mat('cargo', paint_col, rough=0.45)
        parts.append(box('cargo', (c1 - X(0), W + 0.06, cz - zfloor), ((c1 + X(0)) / 2, 0, (cz + zfloor) / 2), cargo_m, bevel=0.03))
        parts.append(box('frame', (c1 - X(0) + 0.2, W - 0.5, 0.22), ((c1 + X(0)) / 2, 0, zfloor - 0.16), M['tyre']))
        parts.append(box('rearbumper', (0.12, W - 0.2, 0.14), (X(0) + 0.06, 0, 0.55), M['tyre'], bevel=0.02))
        for s in (1, -1):
            parts.append(box('tailb', (0.03, 0.16, 0.26), (X(0) - 0.016, s * (W / 2 - 0.12), 0.78), M['tail'], bevel=0.01))
            parts.append(box('skirtbox', (c1 - X(0) - 2 * r - 0.9, 0.04, 0.32), (X(0.45), s * (W / 2 - 0.08), zfloor - 0.2), M['tyre']))
        parts.append(box('doorseam', (0.006, 0.02, cz - zfloor - 0.1), (X(0) - 0.03, 0, (cz + zfloor) / 2), M['trim']))
        parts.append(box('doorhandle', (0.02, 0.06, 0.3), (X(0) - 0.04, 0.12, (cz + zfloor) / 2 - 0.2), M['alloy']))
        parts.append(plate('plate_r', (X(0) - 0.012, 0, 0.42), -1, M['plate']))
        # fenders over the rear wheels
        for s in (1, -1): parts.append(box('fender', (2 * r + 0.3, 0.3, 0.04), (ax[0], s * (W / 2 - 0.12), 2 * r + 0.06), M['tyre']))
        if ex.get('stripe'):
            stm = mat('stripe', ex['stripe'], 0.5)
            parts.append(box('stripe', (c1 - X(0) + 0.006, W + 0.075, 0.26), ((c1 + X(0)) / 2, 0, zfloor + 0.55), stm))
            if ex.get('amb'):
                parts.append(box('stripe2', (c1 - X(0) + 0.006, W + 0.075, 0.08), ((c1 + X(0)) / 2, 0, cz - 0.35), stm))
                for s in (1, -1):
                    parts.append(box('cross_h', (0.02 if False else 0.5, 0.01, 0.16), ((c1 + X(0)) / 2, s * (W / 2 + 0.04), zfloor + 1.15), stm))
                    parts.append(box('cross_v', (0.16, 0.01, 0.5), ((c1 + X(0)) / 2, s * (W / 2 + 0.04), zfloor + 1.15), stm))
                red, blue = mat('lbred', '#d01818', 0.2, emit=('#ff2020', 3.0)), mat('lbblue', '#1a3ad8', 0.2, emit=('#3050ff', 3.0))
                for s in (1, -1):
                    parts.append(rbox('beacon', (0.16, 0.16, 0.11), (c1 - 0.15, s * (W / 2 - 0.15), cz + 0.06), red if s > 0 else blue, sub=1))
                    parts.append(rbox('beaconr', (0.16, 0.16, 0.11), (X(0) + 0.15, s * (W / 2 - 0.15), cz + 0.06), red if s < 0 else blue, sub=1))
                parts.append(rbox('cabbar', (0.24, 1.3, 0.09), (X(gr0) + 0.35, 0, gz + 0.05), red, sub=1))
    if ex.get('sign'):
        sm = mat('signw', '#fff6d0', 0.3, emit=('#fff0b0', 1.2))
        parts.append(rbox('taxisign', (0.3, 0.75, 0.2), ((X(gr0) + X(gr1)) / 2, 0, gz + 0.11), sm, sub=1))
        chk = mat('trim', '#0d0e10')
        for s in (1, -1):
            patch('checker', chk, 24, 1, lambda a, b: ((X(lerp(0.3, 0.66, a)), s * 4, interp(T['top'], 0.48) - 0.20 + 0.06 * b), (0, -s, 0)), 0.005)
    if ex.get('police'):
        livery = mat('livery', '#121418', 0.3, 0.4, 0.8)
        for s in (1, -1):
            patch('livery', livery, 30, 6, lambda a, b: ((X(lerp(0.29, 0.69, a)), s * 4, lerp(interp(T['bot'], 0.5) + 0.06, interp(T['top'], 0.5) - 0.24, b)), (0, -s, 0)), 0.005)
        red, blue = mat('lbred', '#d01818', 0.2, emit=('#ff2020', 3.0)), mat('lbblue', '#1a3ad8', 0.2, emit=('#3050ff', 3.0))
        xc = (X(gr0) + X(gr1)) / 2 + 0.1
        parts.append(rbox('lightbar', (0.3, 1.25, 0.07), (xc, 0, gz + 0.06), M['trim'], sub=1))
        for s in (1, -1): parts.append(rbox('lb', (0.24, 0.52, 0.08), (xc, s * 0.3, gz + 0.12), red if s > 0 else blue, sub=1))
        parts.append(box('pushbar', (0.08, 0.9, 0.36), (xf + 0.08, 0, interp(T['bot'], 0.99) + 0.25), M['tyre'], bevel=0.02))

    # ---- wheels ----
    wheels = []
    for k, (a, nm) in enumerate(((ax[1], 'f'), (ax[0], 'r'))):
        for s, side in ((1, 'l'), (-1, 'r')):
            w = wheel(T, M, k == 0 and T.get('caliper'))
            w.location = (a, s * (W / 2 - T['tw'] / 2 - 0.03), r)
            if s < 0: w.rotation_euler = (0, 0, math.pi)
            w.name = 'wheel_' + nm + side; wheels.append(w)
    return parts, wheels

def lathe(bm, prof, steps, ang0=0.0):
    """Revolve (radius, y) profile points around the y axis; returns grid rows."""
    rows = []
    for i in range(steps):
        a = ang0 + 2 * math.pi * i / steps; c, s = math.cos(a), math.sin(a)
        rows.append([bm.verts.new((rho * c, y, rho * s)) for rho, y in prof])
    for i in range(steps):
        a, b = rows[i], rows[(i + 1) % steps]
        for j in range(len(prof) - 1): bm.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
    return rows

def wheel(T, M, caliper=False):
    r, tw = T['r'], T['tw']; rr = r * T['rim']; ho = tw / 2
    objs = []
    # tyre: bead, bulging sidewall, rounded shoulder, flat tread
    bm = bmesh.new()
    prof = [(rr + 0.005, ho - 0.02), (rr + 0.03, ho + 0.002), (lerp(rr, r, 0.55), ho + 0.012), (r - 0.03, ho - 0.002), (r - 0.008, ho - 0.025), (r, ho - 0.05),
            (r, -ho + 0.05), (r - 0.008, -ho + 0.025), (r - 0.03, -ho + 0.002), (lerp(rr, r, 0.55), -ho - 0.012), (rr + 0.03, -ho - 0.002), (rr + 0.005, -ho + 0.02)]
    lathe(bm, prof, 32); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    objs.append(link('tyre', bm, [M['tyre']], 50))
    # rim lip and barrel
    bm = bmesh.new()
    lathe(bm, [(rr - 0.03, ho - 0.035), (rr - 0.008, ho - 0.012), (rr + 0.012, ho - 0.016), (rr + 0.006, ho - 0.03)], 36)
    objs.append(link('lip', bm, [M['alloy']], 40))
    bm = bmesh.new(); lathe(bm, [(rr - 0.02, ho - 0.03), (rr - 0.02, -ho + 0.02), (0.06, -ho + 0.02)], 24)
    objs.append(link('barrel', bm, [M['trim']], 40))
    # brake disc (and a caliper on sporty cars: it spins with the wheel, which nobody notices at speed)
    objs.append(cyl('disc', rr - 0.05, 0.03, (0, -0.0, 0), mat('disc', '#6a6d72', 0.35, 0.9) if False else M['alloy'], rot=(math.pi / 2, 0, 0), verts=24))
    # spokes
    style = T['spokes']; hub_r = 0.07; dish = 0.035
    def spoke(ang, w0, w1, th):
        sb = bmesh.new(); c, s = math.cos(ang), math.sin(ang)
        def P(rad, off, y): return (c * rad - s * off, y, s * rad + c * off)
        v = [sb.verts.new(P(hub_r, -w0 / 2, ho - 0.035 - dish)), sb.verts.new(P(hub_r, w0 / 2, ho - 0.035 - dish)),
             sb.verts.new(P(rr - 0.012, w1 / 2, ho - 0.035)), sb.verts.new(P(rr - 0.012, -w1 / 2, ho - 0.035)),
             sb.verts.new(P(hub_r, -w0 / 2 * 0.8, ho - 0.035 - dish - th)), sb.verts.new(P(hub_r, w0 / 2 * 0.8, ho - 0.035 - dish - th)),
             sb.verts.new(P(rr - 0.012, w1 / 2 * 0.8, ho - 0.035 - th)), sb.verts.new(P(rr - 0.012, -w1 / 2 * 0.8, ho - 0.035 - th))]
        for f in [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]: sb.faces.new([v[i] for i in f])
        bmesh.ops.recalc_face_normals(sb, faces=sb.faces)
        objs.append(link('spoke', sb, [M['alloy']], 30))
    if style == 'twin5':
        for k in range(5):
            for d in (-0.13, 0.13): spoke(k * 2 * math.pi / 5 + d, 0.03, 0.035, 0.025)
    elif style == 'y10':
        for k in range(10): spoke(k * 2 * math.pi / 10, 0.028, 0.03, 0.02)
    elif style == 'five':
        for k in range(5): spoke(k * 2 * math.pi / 5, 0.05, 0.075, 0.025)
    elif style == 'six':
        for k in range(6): spoke(k * 2 * math.pi / 6, 0.045, 0.06, 0.03)
    elif style == 'steel':
        bm = bmesh.new(); lathe(bm, [(0.06, ho - 0.05), (rr * 0.6, ho - 0.07), (rr - 0.01, ho - 0.035)], 24)
        objs.append(link('dish', bm, [M['alloy']], 40))
    objs.append(cyl('hub', hub_r + 0.01, 0.03, (0, ho - 0.06 - dish * 0.5, 0), M['alloy'], verts=16))
    objs.append(cyl('cap', 0.03, 0.01, (0, ho - 0.04 - dish * 0.5, 0), M['trim'], verts=12))
    if caliper:
        cm = mat('caliper', '#b01818', 0.35)
        objs.append(box('caliper', (0.12, 0.05, 0.06), (-(rr - 0.08), ho - 0.1, 0.05), cm, bevel=0.01))
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        bpy.context.view_layer.objects.active = o
        for m in list(o.modifiers):
            try: bpy.ops.object.modifier_apply(modifier=m.name)
            except Exception: pass
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join()
    return bpy.context.object

def finish(parts, wheels, model):
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts:
        if p.type == 'CURVE':
            bpy.context.view_layer.objects.active = p; p.select_set(True); bpy.ops.object.convert(target='MESH'); p.select_set(False)
    for p in parts:
        if p.type == 'MESH':
            bpy.context.view_layer.objects.active = p
            for m in list(p.modifiers):
                try: bpy.ops.object.modifier_apply(modifier=m.name)
                except Exception: pass
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); car = bpy.context.object; car.name = 'body'
    # origin at the centre of mass so the game can pitch and roll the body around it
    bpy.context.scene.cursor.location = (0, 0, 0.6); bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    for w in wheels:
        bpy.ops.object.select_all(action='DESELECT'); w.select_set(True); bpy.context.view_layer.objects.active = w
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return car

def tri_count(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)

def preview(model, wheels):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = True
    sc.render.resolution_x = 760; sc.render.resolution_y = 440
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree
    bg = nt.nodes['Background']
    try:
        sky = nt.nodes.new('ShaderNodeTexSky'); nt.links.new(sky.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 0.08
        sky.sun_elevation = math.radians(35); sky.sun_rotation = math.radians(-60)
    except Exception:
        bg.inputs[0].default_value = (0.75, 0.8, 0.88, 1)
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = 3.0; l.angle = math.radians(3); so = bpy.data.objects.new('sun', l); sc.collection.objects.link(so); so.rotation_euler = (math.radians(50), 0, math.radians(-140))
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0)); bpy.context.object.data.materials.append(mat('ground', '#55585c', 0.85))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens = 55
    sc.view_settings.view_transform = 'AgX'
    for tag, d in (('', Vector((1.0, -0.95, 0.42))), ('_r', Vector((-1.0, -0.8, 0.5)))):
        d = d.normalized(); cam.location = d * 11.5 + Vector((0, 0, 0.55))
        cam.rotation_euler = (Vector((0, 0, 0.75)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(OUT, model + tag + '.png'); bpy.ops.render.render(write_still=True)

for model in [m for m in (ONLY or list(CARS)) if m in CARS]:
    reset(); parts, wheels = build(model)
    car = finish(parts, wheels, model)
    tris = tri_count(car) + sum(tri_count(w) for w in wheels)
    bpy.ops.object.select_all(action='DESELECT')
    for o in [car] + wheels: o.select_set(True)
    path = os.path.join(OUT, model + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
    print(model, 'tris', tris, os.path.getsize(path) // 1024, 'KB', flush=True)
    if PACK:
        with open(path, 'rb') as f: json.dump({'glb': base64.b64encode(f.read()).decode()}, open(os.path.join(PACK, 'rc_' + model + '.json'), 'w'))
    if PREVIEW: preview(model, wheels)
