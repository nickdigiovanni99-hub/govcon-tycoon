# Procedural, realistic-proportioned cars for the 3D city (exported as GLB for three.js).
# Each car: a lofted lower body with wheel arches cut out, a glass greenhouse with a painted roof, black pillars
# and window frames, chrome belt trim, real wheels (tyre, multi-spoke alloy, brake disc), lights, grille,
# plates, mirrors and bumpers. The body paint is a clear-coated material named 'paint' that the game re-tints.
# Front of the car faces +x, wheels on the ground at z = 0. Lengths in metres.
# Run: /opt/bpyenv/bin/python cars3d.py --out /tmp/cars3d [--only sedan,suv] [--preview]
import bpy, bmesh, sys, os, math
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--out') + 1]
ONLY = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
PREVIEW = '--preview' in sys.argv
os.makedirs(OUT, exist_ok=True)

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1,)
MATS = {}
def mat(name, col, rough=0.5, metal=0.0, coat=0.0, emit=None, alpha=1.0, trans=0.0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = 0.03
    if emit: b.inputs['Emission Color'].default_value = srgb(emit[0]); b.inputs['Emission Strength'].default_value = emit[1]
    if alpha < 1: b.inputs['Alpha'].default_value = alpha; m.blend_method = 'BLEND'
    MATS[name] = m; return m

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()

def obj_from(bm, name, mats):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for m in mats: me.materials.append(m)
    return ob

def smooth(ob, angle=40):
    for p in ob.data.polygons: p.use_smooth = True
    try:
        mod = ob.modifiers.new('ws', 'WEIGHTED_NORMAL'); mod.keep_sharp = True
    except Exception: pass
    try: bpy.context.view_layer.objects.active = ob; bpy.ops.object.shade_auto_smooth(angle=math.radians(angle))
    except Exception:
        try: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
        except Exception: pass

def loft(name, stations, ring_fn, mats, cap=True):
    """stations: list of x; ring_fn(x) -> list of (y, z) half ring from bottom centre to top centre (y >= 0)."""
    bm = bmesh.new(); rings = []
    for x in stations:
        half = ring_fn(x)
        pts = [(x, y, z) for y, z in half] + [(x, -y, z) for y, z in reversed(half[1:-1])]
        rings.append([bm.verts.new(p) for p in pts])
    n = len(rings[0])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i]))
    if cap:
        bm.faces.new(list(reversed(rings[0]))); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj_from(bm, name, mats)

def lerp(a, b, t): return a + (b - a) * t
def interp(table, t):
    """table: list of (t, value) sorted by t; smooth (cosine) interpolation."""
    if t <= table[0][0]: return table[0][1]
    for (t0, v0), (t1, v1) in zip(table, table[1:]):
        if t <= t1:
            u = (t - t0) / (t1 - t0); u = (1 - math.cos(u * math.pi)) / 2
            return v0 + (v1 - v0) * u
    return table[-1][1]

def box(name, size, loc, m, bevel=0.0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); ob = bpy.context.object; ob.name = name
    ob.scale = size; bpy.ops.object.transform_apply(scale=True)
    if bevel:
        mod = ob.modifiers.new('b', 'BEVEL'); mod.width = bevel; mod.segments = 3; mod.limit_method = 'ANGLE'
    ob.data.materials.append(m); smooth(ob, 35); return ob

def cyl(name, r, depth, loc, m, rot=(math.pi / 2, 0, 0), verts=32, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot); ob = bpy.context.object; ob.name = name
    if bevel:
        mod = ob.modifiers.new('b', 'BEVEL'); mod.width = bevel; mod.segments = 3; mod.limit_method = 'ANGLE'
    ob.data.materials.append(m); smooth(ob, 30); return ob

def tube(name, pts, r, m):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 2; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
    ob = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(ob); cu.materials.append(m)
    return ob

# ---------- car types ----------
# t runs 0 (rear) .. 1 (front). zb: sill height, zt: top of the lower body (hood / belt / trunk line).
# gh: greenhouse (t from, t to, roof start, roof end, roof height, roof half-width scale).
TYPES = {
    'sedan':  dict(L=4.8, W=1.85, r=0.34, axle=(0.18, 0.78), zb=0.28, zt=[(0, 0.80), (0.04, 0.93), (0.16, 0.96), (0.30, 0.95), (0.70, 0.92), (0.86, 0.84), (0.97, 0.72), (1, 0.60)], gh=(0.20, 0.75, 0.38, 0.58, 1.44, 0.76)),
    'coupe':  dict(L=4.65, W=1.88, r=0.35, axle=(0.16, 0.80), zb=0.26, zt=[(0, 0.78), (0.04, 0.90), (0.15, 0.92), (0.70, 0.88), (0.86, 0.80), (0.97, 0.68), (1, 0.56)], gh=(0.12, 0.76, 0.38, 0.54, 1.32, 0.74)),
    'hatch':  dict(L=4.2, W=1.8, r=0.32, axle=(0.16, 0.81), zb=0.30, zt=[(0, 0.80), (0.04, 0.98), (0.7, 0.98), (0.95, 0.86), (1, 0.70)], gh=(0.03, 0.71, 0.14, 0.55, 1.47, 0.80)),
    'suv':    dict(L=4.85, W=1.92, r=0.39, axle=(0.17, 0.80), zb=0.40, zt=[(0, 0.95), (0.04, 1.12), (0.72, 1.12), (0.95, 1.02), (1, 0.85)], gh=(0.03, 0.73, 0.10, 0.60, 1.78, 0.84)),
    'lux':    dict(L=5.15, W=2.0, r=0.41, axle=(0.16, 0.80), zb=0.42, zt=[(0, 1.0), (0.04, 1.16), (0.72, 1.16), (0.95, 1.06), (1, 0.9)], gh=(0.03, 0.74, 0.08, 0.62, 1.88, 0.86)),
    'van':    dict(L=5.25, W=2.0, r=0.36, axle=(0.15, 0.78), zb=0.38, zt=[(0, 1.0), (0.03, 1.05), (0.85, 1.05), (0.97, 0.95), (1, 0.85)], gh=(0.02, 0.88, 0.04, 0.78, 2.05, 0.92), glassto=0.62),
    'pickup': dict(L=5.6, W=2.0, r=0.40, axle=(0.15, 0.80), zb=0.45, zt=[(0, 1.05), (0.02, 1.12), (0.72, 1.14), (0.95, 1.06), (1, 0.92)], gh=(0.40, 0.73, 0.44, 0.63, 1.90, 0.88), bed=(0.02, 0.38)),
    'box':    dict(L=6.3, W=2.2, r=0.42, axle=(0.16, 0.82), zb=0.45, zt=[(0, 1.1), (0.7, 1.1), (0.72, 1.1), (0.95, 1.08), (1, 0.95)], gh=(0.70, 0.90, 0.72, 0.84, 2.25, 0.92), cargo=(0.0, 0.68, 2.9)),
}
# game models: type, paint colour (re-tinted unless fixed), extras
CARS = {
    'sedan': ('sedan', '#3d5677', {}), 'coupe': ('coupe', '#7a2230', {}), 'hatch': ('hatch', '#c46a3c', {}), 'suv': ('suv', '#2f5d50', {}),
    'lux': ('lux', '#16181c', {}), 'van': ('van', '#d9d6cf', {}), 'pickup': ('pickup', '#8a9099', {}),
    'taxi': ('sedan', '#f2c12e', {'fixed': True, 'sign': 'taxi'}), 'police': ('sedan', '#f4f4f2', {'fixed': True, 'police': True}),
    'delivery': ('box', '#e9e6df', {'fixed': True, 'stripe': '#2f4a6b'}), 'ambulance': ('box', '#f4f4f2', {'fixed': True, 'stripe': '#c0302a', 'amb': True}),
}

def build(model):
    tname, paint_col, ex = CARS[model]; T = TYPES[tname]
    L, W, r, zb = T['L'], T['W'], T['r'], T['zb']
    x0 = -L / 2
    X = lambda t: x0 + t * L
    paint = mat('paint', paint_col, rough=0.32, metal=0.55, coat=1.0)
    plastic = mat('trim', '#15171a', rough=0.6)
    glass = mat('glass', '#0d1620', rough=0.04, metal=0.3)
    chrome = mat('chrome', '#d8dade', rough=0.12, metal=1.0)
    rubber = mat('tyre', '#18191b', rough=0.85)
    alloy = mat('alloy', '#b9bec6', rough=0.25, metal=1.0)
    disc = mat('disc', '#5a5d62', rough=0.45, metal=0.9)
    head = mat('headlight', '#f4f6fa', rough=0.05, emit=('#fff6e0', 2.0))
    tail = mat('taillight', '#8a0e12', rough=0.1, emit=('#ff2a20', 1.6))
    amber = mat('indicator', '#c87412', rough=0.1, emit=('#ff9a2a', 0.6))
    plate = mat('plate', '#eef0f2', rough=0.5)
    parts = []
    # ---- lower body ----
    ztab = T['zt']
    def half_w(t):
        end = min(t, 1 - t)
        return W / 2 * (0.80 + 0.20 * math.sin(min(1, end / 0.10) * math.pi / 2)) if end < 0.10 else W / 2
    def ring(x):
        t = (x - x0) / L; hw = half_w(t); zt = interp(ztab, t); b = zb if 0.02 < t < 0.98 else zb + 0.06
        rr = min(0.1, (zt - b) * 0.25)
        h = zt - b
        pts = [(0, b - 0.02), (hw * 0.84, b - 0.02), (hw - 0.05, b + rr * 0.4), (hw - 0.015, b + h * 0.22), (hw, b + h * 0.45), (hw - 0.01, b + h * 0.72),
               (hw - 0.035, zt - 0.07), (hw - 0.09, zt - 0.015), (hw * 0.55, zt + 0.01), (0, zt + 0.02)]
        return pts
    st = [X(t) for t in [0, 0.006, 0.015, 0.03] + [0.03 + i * (0.94 / 40) for i in range(1, 40)] + [0.97, 0.985, 0.994, 1.0]]
    body = loft('body', st, ring, [paint]); parts.append(body)
    # wheel arches: cut, the cut faces get dark liner
    for ax in T['axle']:
        cut = cyl('arch', r + 0.07, W + 0.4, (X(ax), 0, r), plastic, verts=40)
        mod = body.modifiers.new('arch', 'BOOLEAN'); mod.object = cut; mod.operation = 'DIFFERENCE'
        bpy.context.view_layer.objects.active = body; bpy.ops.object.modifier_apply(modifier='arch')
        bpy.data.objects.remove(cut, do_unlink=True)
    smooth(body, 50)
    # ---- greenhouse ----
    g0, g1, r0, r1, zr, rs = T['gh']
    def gh_ring(x):
        t = (x - x0) / L; hw = half_w(t) - 0.06; zt = interp(ztab, t) - 0.01
        if t <= r0: u = (t - g0) / max(1e-3, r0 - g0); top = zt + (zr - zt) * math.sin(min(1, max(0, u)) * math.pi / 2) ** 0.8
        elif t >= r1: u = (g1 - t) / max(1e-3, g1 - r1); top = zt + (zr - zt) * math.sin(min(1, max(0, u)) * math.pi / 2) ** 0.8
        else: top = zr
        top = max(top, zt + 0.015)
        rw = hw * rs
        return [(0, zt), (hw, zt), (lerp(hw, rw, 0.55), lerp(zt, top, 0.6)), (rw, top - 0.04), (rw - 0.1, top), (0, top + 0.01)]
    gst = [X(g0 + (g1 - g0) * i / 28) for i in range(29)]
    gh = loft('glass', gst, gh_ring, [glass, paint]); smooth(gh, 60); parts.append(gh)
    gto = T.get('glassto', 1.0)
    for pl in gh.data.polygons:
        c = pl.center; t = (c.x - x0) / L
        if pl.normal.z > 0.80 and r0 - 0.02 <= t <= r1 + 0.02: pl.material_index = 1
        elif tname in ('van',) and t < gto and abs(pl.normal.z) < 0.5 and c.z < zr - 0.2 and t > g0 + 0.05: pl.material_index = 1
    # window frames and pillars (black), chrome belt line
    for s in (1, -1):
        frame = []
        for i in range(29):
            x = gst[i]; rg = gh_ring(x); frame.append((x, s * rg[3][0], rg[3][1]))
        parts.append(tube('frame', frame, 0.035, plastic))
        belt = [(gst[i], s * (gh_ring(gst[i])[1][0] + 0.005), gh_ring(gst[i])[1][1] + 0.01) for i in range(29)]
        parts.append(tube('belt', belt, 0.014, chrome))
        # A, B and C pillars
        for tp in ([g0 + (r0 - g0) * 0.5, (r0 + r1) / 2, r1 + (g1 - r1) * 0.5] if tname not in ('van', 'box') else [(r0 + r1) / 2]):
            x = X(tp); rg = gh_ring(x)
            parts.append(tube('pillar', [(x, s * rg[1][0], rg[1][1]), (x, s * rg[2][0], rg[2][1]), (x, s * rg[3][0], rg[3][1])], 0.05, plastic))
        # mirror
        xm = X(r1 + (g1 - r1) * 0.55); zt_m = interp(ztab, (xm - x0) / L)
        parts.append(box('mirror', (0.16, 0.16, 0.11), (xm, s * (W / 2 + 0.08), zt_m + 0.12), paint, 0.03))
        # door handles
        for tp in ((r0 + r1) / 2 - 0.08, (r0 + r1) / 2 + 0.12):
            x = X(tp); zt_h = interp(ztab, tp)
            parts.append(box('handle', (0.16, 0.02, 0.03), (x, s * (W / 2 + 0.005), zt_h - 0.13), chrome, 0.008))
        # side skirt
        parts.append(box('skirt', (L * (T['axle'][1] - T['axle'][0]) - 2 * r - 0.25, 0.05, 0.08), (X((T['axle'][0] + T['axle'][1]) / 2), s * (W / 2 - 0.02), zb + 0.02), plastic, 0.02))
    # ---- wheels ----
    for ax in T['axle']:
        for s in (1, -1):
            y = s * (W / 2 - 0.13); x = X(ax)
            parts.append(cyl('tyre', r, 0.24, (x, y, r), rubber, verts=40, bevel=0.06))
            parts.append(cyl('rim', r * 0.66, 0.245, (x, y + s * 0.002, r), alloy, verts=36))
            parts.append(cyl('disc', r * 0.5, 0.2, (x, y - s * 0.02, r), disc, verts=24))
            for k in range(6):
                a = k * math.pi / 3
                sp = box('spoke', (0.05, 0.02, r * 0.55), (x + math.sin(a) * r * 0.3, y + s * 0.125, r + math.cos(a) * r * 0.3), alloy, 0.01, rot=(0, a, 0)); parts.append(sp)
            parts.append(cyl('hub', r * 0.14, 0.26, (x, y + s * 0.01, r), chrome, verts=16))
    # ---- front and rear ----
    zf = interp(ztab, 1.0); zr_ = interp(ztab, 0.0)
    for s in (1, -1):
        parts.append(box('headlight', (0.22, 0.36, 0.07), (L / 2 - 0.12, s * (W / 2 - 0.26), zf + 0.02), head, 0.02, rot=(0, math.radians(-28), 0)))
        parts.append(box('indicator', (0.04, 0.12, 0.05), (L / 2 - 0.05, s * (W / 2 - 0.08), zf - 0.2), amber, 0.01))
        parts.append(box('taillight', (0.08, 0.42, 0.08), (-L / 2 + 0.05, s * (W / 2 - 0.25), zr_ + 0.02), tail, 0.02, rot=(0, math.radians(20), 0)))
    parts.append(box('grille', (0.05, W * 0.42, 0.16), (L / 2 - 0.01, 0, zf - 0.24), plastic, 0.02))
    parts.append(box('lip_f', (0.12, W * 0.78, 0.07), (L / 2 - 0.1, 0, zb + 0.0), plastic, 0.03))
    parts.append(box('lip_r', (0.12, W * 0.78, 0.07), (-L / 2 + 0.1, 0, zb + 0.0), plastic, 0.03))
    parts.append(box('plate_f', (0.02, 0.5, 0.12), (L / 2 + 0.0, 0, zb + 0.22), plate))
    parts.append(box('plate_r', (0.02, 0.5, 0.12), (-L / 2, 0, zr_ - 0.28), plate))
    # ---- variants ----
    if 'bed' in T:
        b0, b1 = T['bed']; zt = interp(ztab, 0.2)
        parts.append(box('bed', (L * (b1 - b0) - 0.04, W - 0.2, 0.06), (X((b0 + b1) / 2), 0, zt - 0.02), plastic))
    if 'cargo' in T:
        c0, c1, ch = T['cargo']; box_col = mat('cargo', CARS[model][1], rough=0.5)
        parts.append(box('cargo', (L * (c1 - c0), W + 0.04, ch - zb - 0.3), (X((c0 + c1) / 2), 0, zb + 0.3 + (ch - zb - 0.3) / 2), box_col, 0.04))
        if ex.get('stripe'): parts.append(box('stripe', (L * (c1 - c0) + 0.005, W + 0.06, 0.2), (X((c0 + c1) / 2), 0, zb + 0.95), mat('stripe', ex['stripe'], 0.5), 0.0))
        if ex.get('amb'):
            for s in (1, -1): parts.append(box('beacon', (0.12, 0.14, 0.1), (X(c1) - 0.15, s * (W / 2 - 0.15), ch + 0.05), mat('red', '#d02020', 0.2, emit=('#ff3030', 2.0))))
    if ex.get('sign'):
        parts.append(box('taxisign', (0.25, 0.7, 0.18), (X((r0 + r1) / 2), 0, zr + 0.12), mat('signw', '#fff8dc', 0.3, emit=('#fff2b0', 0.8)), 0.04))
    if ex.get('police'):
        black = mat('livery', '#16181c', 0.35, 0.4, 0.8)
        for s in (1, -1): parts.append(box('door_livery', (L * 0.36, 0.01, 0.36), (X(0.5), s * (W / 2 + 0.004), zb + 0.42), black))
        parts.append(box('lightbar', (0.28, 1.1, 0.1), (X((r0 + r1) / 2), 0, zr + 0.08), plastic, 0.03))
        for s in (1, -1): parts.append(box('lb', (0.22, 0.44, 0.06), (X((r0 + r1) / 2), s * 0.27, zr + 0.15), mat('red' if s > 0 else 'blue', '#d02020' if s > 0 else '#2040e0', 0.2, emit=('#ff3030' if s > 0 else '#4060ff', 1.5)), 0.02))
    if ex.get('fixed'):
        pass
    return parts

def preview(model):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = True
    sc.render.resolution_x = 900; sc.render.resolution_y = 560; sc.render.film_transparent = False
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.75, 0.8, 0.88, 1); bg.inputs[1].default_value = 1.0
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = 3.5; l.angle = math.radians(5); so = bpy.data.objects.new('sun', l); sc.collection.objects.link(so); so.rotation_euler = (math.radians(45), 0, math.radians(-130))
    bpy.ops.mesh.primitive_plane_add(size=40); bpy.context.object.data.materials.append(mat('ground', '#7a7d80', 0.8))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens = 50; d = Vector((1.0, -0.85, 0.55)).normalized(); cam.location = d * 13 + Vector((0, 0, 0.6))
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.view_settings.view_transform = 'AgX'
    sc.render.filepath = os.path.join(OUT, model + '.png'); bpy.ops.render.render(write_still=True)

for model in (ONLY or list(CARS)):
    reset(); parts = build(model)
    # join into one object per material group is not needed: glTF keeps them as primitives of one mesh if joined
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts:
        if p.type == 'CURVE':
            bpy.context.view_layer.objects.active = p; p.select_set(True); bpy.ops.object.convert(target='MESH'); p.select_set(False)
    for p in bpy.context.scene.objects:
        if p.type == 'MESH':
            bpy.context.view_layer.objects.active = p
            for m in list(p.modifiers):
                try: bpy.ops.object.modifier_apply(modifier=m.name)
                except Exception: pass
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]; bpy.ops.object.join(); car = bpy.context.object; car.name = model
    tris = sum(len(p.vertices) - 2 for p in car.data.polygons)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, model + '.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
    print(model, 'tris', tris, os.path.getsize(os.path.join(OUT, model + '.glb')) // 1024, 'KB', flush=True)
    if PREVIEW: preview(model)
