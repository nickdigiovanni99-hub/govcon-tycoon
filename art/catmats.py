# Richer procedural materials and shape helpers for the build-mode catalog (art/catalog.py).
# Wood with real grain, woven fabric with a fine bump, leather, marble, brushed metal, ceramic, and
# lathe/tube/prism shapes so furniture reads as manufactured objects rather than stacked boxes.
import bpy, bmesh, math
from mathutils import Vector
import common
from common import srgb_to_lin, hexc, link, smooth, box, cyl, ellipsoid

_cache = {}
def _shade(c, k):
    if isinstance(c, str): c = hexc(c)
    return tuple(max(0, min(1, x * k)) for x in c)

def _new(name, key, build):
    if key in _cache:
        try:
            if _cache[key].name in bpy.data.materials: return _cache[key]
        except ReferenceError: pass
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; build(nt, b)
    _cache[key] = m; return m

def reset_cache(): _cache.clear()

def _bump(nt, b, height_out, strength=0.15, dist=0.002):
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength; bp.inputs['Distance'].default_value = dist
    nt.links.new(height_out, bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])

def _ramp(nt, fac_out, c1, c2):
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color = (*srgb_to_lin(c1), 1); r.color_ramp.elements[1].color = (*srgb_to_lin(c2), 1)
    nt.links.new(fac_out, r.inputs[0]); return r

def wood(c='#9a6b43', rough=0.45, scale=6.0, coat=0.15, along='X'):
    """Wood with growth rings stretched along one axis, plus fine pores."""
    def build(nt, b):
        tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = (0.35, 4.0, 4.0) if along == 'X' else (4.0, 0.35, 4.0)
        nt.links.new(tc.outputs['Object'], mp.inputs[0])
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.5; nz.inputs['Detail'].default_value = 3
        nt.links.new(mp.outputs[0], nz.inputs['Vector'])
        wv = nt.nodes.new('ShaderNodeTexWave'); wv.wave_type = 'RINGS'; wv.inputs['Scale'].default_value = scale
        wv.inputs['Distortion'].default_value = 6; wv.inputs['Detail'].default_value = 2
        nt.links.new(mp.outputs[0], wv.inputs['Vector'])
        r = _ramp(nt, wv.outputs['Fac'], _shade(c, 0.78), _shade(c, 1.08))
        b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = coat
        nt.links.new(r.outputs[0], b.inputs['Base Color'])
        fine = nt.nodes.new('ShaderNodeTexNoise'); fine.inputs['Scale'].default_value = 300
        nt.links.new(tc.outputs['Object'], fine.inputs['Vector']); _bump(nt, b, fine.outputs['Fac'], 0.05)
    return _new('wood' + c, ('wood', c, rough, scale, coat, along), build)

def fabric(c='#6a7d8c', rough=0.9, weave=900, sheen=0.4):
    """Upholstery: soft color mottling, a fine woven bump and a little sheen at grazing angles."""
    def build(nt, b):
        tc = nt.nodes.new('ShaderNodeTexCoord')
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 18; nz.inputs['Detail'].default_value = 4
        nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
        r = _ramp(nt, nz.outputs['Fac'], _shade(c, 0.9), _shade(c, 1.06)); nt.links.new(r.outputs[0], b.inputs['Base Color'])
        wv = nt.nodes.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = weave; wv.bands_direction = 'DIAGONAL'
        nt.links.new(tc.outputs['Object'], wv.inputs['Vector']); _bump(nt, b, wv.outputs['Fac'], 0.08, 0.001)
        b.inputs['Roughness'].default_value = rough
        try: b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Sheen Tint'].default_value = (*srgb_to_lin(_shade(c, 1.4)), 1)
        except Exception: pass
    return _new('fab' + c, ('fab', c, rough, weave), build)

def leather(c='#5a3a26', rough=0.42):
    def build(nt, b):
        tc = nt.nodes.new('ShaderNodeTexCoord')
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 6; nz.inputs['Detail'].default_value = 3
        nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
        r = _ramp(nt, nz.outputs['Fac'], _shade(c, 0.82), _shade(c, 1.12)); nt.links.new(r.outputs[0], b.inputs['Base Color'])
        vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 220
        nt.links.new(tc.outputs['Object'], vo.inputs['Vector']); _bump(nt, b, vo.outputs['Distance'], 0.12, 0.001)
        b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = 0.25
    return _new('lth' + c, ('lth', c, rough), build)

def marble(c='#ece8e1', vein='#9a958c', rough=0.18):
    def build(nt, b):
        tc = nt.nodes.new('ShaderNodeTexCoord')
        wv = nt.nodes.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 1.6; wv.inputs['Distortion'].default_value = 14; wv.inputs['Detail'].default_value = 8
        nt.links.new(tc.outputs['Object'], wv.inputs['Vector'])
        r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = 0.0; r.color_ramp.elements[1].position = 0.12
        r.color_ramp.elements[0].color = (*srgb_to_lin(vein), 1); r.color_ramp.elements[1].color = (*srgb_to_lin(c), 1)
        nt.links.new(wv.outputs['Fac'], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
        b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = 0.5
    return _new('mrb' + c + vein, ('mrb', c, vein, rough), build)

def metal(c='#a8adb3', rough=0.28, brushed=True):
    def build(nt, b):
        b.inputs['Base Color'].default_value = (*srgb_to_lin(c), 1); b.inputs['Metallic'].default_value = 1.0
        b.inputs['Roughness'].default_value = rough
        if brushed:
            try: b.inputs['Anisotropic'].default_value = 0.6
            except Exception: pass
    return _new('met' + c, ('met', c, rough, brushed), build)

def paint(c, rough=0.4, coat=0.0, metal_=0.0):
    """Smooth painted or powder-coated surface with a hint of orange peel."""
    def build(nt, b):
        b.inputs['Base Color'].default_value = (*srgb_to_lin(c), 1); b.inputs['Roughness'].default_value = rough
        b.inputs['Coat Weight'].default_value = coat; b.inputs['Metallic'].default_value = metal_
        tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 120
        nt.links.new(tc.outputs['Object'], nz.inputs['Vector']); _bump(nt, b, nz.outputs['Fac'], 0.03, 0.001)
    return _new('pt' + c, ('pt', c, rough, coat, metal_), build)

def emit(c, strength=2.0, base=None):
    def build(nt, b):
        b.inputs['Base Color'].default_value = (*srgb_to_lin(base or c), 1); b.inputs['Roughness'].default_value = 0.4
        b.inputs['Emission Color'].default_value = (*srgb_to_lin(c), 1); b.inputs['Emission Strength'].default_value = strength
    return _new('em' + c, ('em', c, strength, base), build)

def screen(c='#5d8fc4', strength=0.8):
    def build(nt, b):
        tc = nt.nodes.new('ShaderNodeTexCoord'); gr = nt.nodes.new('ShaderNodeTexGradient'); nt.links.new(tc.outputs['Generated'], gr.inputs['Vector'])
        r = _ramp(nt, gr.outputs['Fac'], _shade(c, 0.55), _shade(c, 1.1))
        b.inputs['Base Color'].default_value = (0.02, 0.025, 0.035, 1); b.inputs['Roughness'].default_value = 0.08; b.inputs['Coat Weight'].default_value = 1.0
        nt.links.new(r.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = strength
    return _new('scr' + c, ('scr', c, strength), build)

def ceramic(c='#f4f2ee'):
    def build(nt, b):
        b.inputs['Base Color'].default_value = (*srgb_to_lin(c), 1); b.inputs['Roughness'].default_value = 0.12; b.inputs['Coat Weight'].default_value = 0.8
    return _new('cer' + c, ('cer', c), build)

def mirror():
    def build(nt, b):
        b.inputs['Base Color'].default_value = (0.85, 0.88, 0.9, 1); b.inputs['Metallic'].default_value = 1.0; b.inputs['Roughness'].default_value = 0.04
    return _new('mirror', ('mirror',), build)

def glassm(tint='#cfe3ee', alpha=0.25, frosted=False):
    def build(nt, b):
        b.inputs['Base Color'].default_value = (*srgb_to_lin(tint), 1); b.inputs['Roughness'].default_value = 0.35 if frosted else 0.04
        b.inputs['Alpha'].default_value = 0.7 if frosted else alpha; b.inputs['Coat Weight'].default_value = 0.6
        b.inputs['Emission Color'].default_value = (*srgb_to_lin(tint), 1); b.inputs['Emission Strength'].default_value = 0.05
    return _new('gl' + tint + str(frosted), ('gl', tint, alpha, frosted), build)

def water(c='#4f9fc0'):
    def build(nt, b):
        b.inputs['Base Color'].default_value = (*srgb_to_lin(c), 1); b.inputs['Roughness'].default_value = 0.03; b.inputs['Coat Weight'].default_value = 1
        b.inputs['Alpha'].default_value = 0.8
        tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 12
        nt.links.new(tc.outputs['Object'], nz.inputs['Vector']); _bump(nt, b, nz.outputs['Fac'], 0.25, 0.01)
    return _new('wat' + c, ('wat', c), build)

def plain(c, rough=0.5, metal_=0.0, coat=0.0):
    return common.mat('p' + c, c, rough, metal_, coat=coat)

# ---------------- shapes ----------------
def rbox(name, size, loc, material, r=0.04, segs=4, rot=(0, 0, 0)):
    """Box with a soft, cushion-like round-over."""
    return box(name, size, loc, material, r, segs, rot)

def lathe(name, prof, loc, material, segs=32, rot=(0, 0, 0), cap=True, arc=None):
    """Surface of revolution from a list of (radius, z) points, bottom to top. arc=(deg0, deg1) leaves it open."""
    bm = bmesh.new(); rings = []
    n = segs + 1 if arc else segs
    for (r, z) in prof:
        ring = []
        for i in range(n):
            a = math.radians(arc[0] + (arc[1] - arc[0]) * i / segs) if arc else 2 * math.pi * i / segs
            ring.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z)))
        rings.append(ring)
    for k in range(len(rings) - 1):
        for i in range(segs):
            j = (i + 1) % n
            bm.faces.new((rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]))
    if arc:
        for f in bm.faces: f.smooth = True
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
        ob = bpy.data.objects.new(name, me); link(ob); ob.location = loc; ob.rotation_euler = rot
        me.materials.append(material); smooth(ob)
        sd = ob.modifiers.new('thick', 'SOLIDIFY'); sd.thickness = 0.025; sd.offset = 0
        return ob
    if cap:
        if prof[0][0] > 1e-4: bm.faces.new(list(reversed(rings[0])))
        if prof[-1][0] > 1e-4: bm.faces.new(rings[-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); link(ob); ob.location = loc; ob.rotation_euler = rot
    me.materials.append(material); smooth(ob)
    return ob

def rod(name, a, b, r, material, verts=12):
    """Cylinder from point a to point b."""
    a = Vector(a); b = Vector(b); d = b - a
    ob = cyl(name, r, d.length, tuple(a), material, verts=verts)
    ob.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    return ob

def tube(name, pts, r, material, verts=12, joints=True):
    """A bent tube (chair frames, lamp arms, rails) as rod segments with round joints."""
    o = [rod(name, pts[i], pts[i + 1], r, material, verts) for i in range(len(pts) - 1)]
    if joints:
        for p in pts[1:-1]: o.append(ellipsoid(name + 'j', (r, r, r), p, material))
    return o

def prism(name, pts, z0, h, material, bevel=0.01, segs=2):
    """Extrude a 2D polygon (counter-clockwise points) upward from z0 by h."""
    bm = bmesh.new()
    bot = [bm.verts.new((x, y, 0)) for x, y in pts]; top = [bm.verts.new((x, y, h)) for x, y in pts]
    bm.faces.new(list(reversed(bot))); bm.faces.new(top)
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n; bm.faces.new((bot[i], bot[j], top[j], top[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); link(ob); ob.location = (0, 0, z0)
    me.materials.append(material)
    if bevel:
        md = ob.modifiers.new('bev', 'BEVEL'); md.width = bevel; md.segments = segs; md.limit_method = 'ANGLE'
    smooth(ob)
    return ob

def arc_pts(cx, cy, r, a0, a1, n=24):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]

def torus(name, R_, r, loc, material, rot=(0, 0, 0), seg=32, rseg=12):
    bm = bmesh.new(); rings = []
    for i in range(seg):
        a = 2 * math.pi * i / seg; ring = []
        for j in range(rseg):
            b = 2 * math.pi * j / rseg
            ring.append(bm.verts.new(((R_ + r * math.cos(b)) * math.cos(a), (R_ + r * math.cos(b)) * math.sin(a), r * math.sin(b))))
        rings.append(ring)
    for i in range(seg):
        for j in range(rseg):
            i2 = (i + 1) % seg; j2 = (j + 1) % rseg
            bm.faces.new((rings[i][j], rings[i2][j], rings[i2][j2], rings[i][j2]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); link(ob); ob.location = loc; ob.rotation_euler = rot
    me.materials.append(material); smooth(ob); return ob

def leaf(name, length, width, loc, yaw, pitch, material, curl=0.25):
    """A single curved leaf blade: a flattened, bent ellipsoid."""
    ob = ellipsoid(name, (length / 2, width / 2, width * 0.06), loc, material, rot=(0, pitch, yaw))
    md = ob.modifiers.new('bend', 'SIMPLE_DEFORM'); md.deform_method = 'BEND'; md.angle = curl; md.deform_axis = 'Y'
    return ob
