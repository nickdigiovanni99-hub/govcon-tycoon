# Shared Blender helpers for GovCon Tycoon's isometric art pipeline (run with the bpy module).
import bpy, bmesh, math
from mathutils import Vector, Matrix

ELEV = math.radians(30)      # camera elevation above the ground plane
AZ = math.radians(-45)       # camera sits toward +x, -y
CAM_DIR = Vector((math.cos(AZ) * math.cos(ELEV), math.sin(AZ) * math.cos(ELEV), math.sin(ELEV)))
PPM = 72                      # screen pixels per meter at 1x


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    try:
        sc.view_settings.view_transform = 'AgX'
        sc.view_settings.look = 'AgX - Base Contrast'
    except Exception:
        pass
    world = bpy.data.worlds.new('w'); sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.62, 0.68, 0.78, 1); bg.inputs[1].default_value = 0.55
    return sc


def iso_camera(sc, target, w_px, h_px, ppm, name='cam'):
    cam = bpy.data.cameras.new(name); cam.type = 'ORTHO'
    cam.ortho_scale = max(w_px, h_px) / ppm
    cam.clip_start = 0.1; cam.clip_end = 1500
    ob = bpy.data.objects.new(name, cam); sc.collection.objects.link(ob)
    t = Vector(target)
    ob.location = t + CAM_DIR * 400
    ob.rotation_euler = (-CAM_DIR).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = ob
    sc.render.resolution_x = w_px; sc.render.resolution_y = h_px; sc.render.resolution_percentage = 100
    return ob


def sun(sc, energy=3.2, az=-140, el=48, angle=8, color=(1.0, 0.96, 0.9)):
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = energy; l.angle = math.radians(angle); l.color = color
    ob = bpy.data.objects.new('sun', l); sc.collection.objects.link(ob)
    d = Vector((math.cos(math.radians(az)) * math.cos(math.radians(el)), math.sin(math.radians(az)) * math.cos(math.radians(el)), math.sin(math.radians(el))))
    ob.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    return ob


def area(sc, loc, size=3, energy=300, color=(1, 0.97, 0.92)):
    l = bpy.data.lights.new('area', 'AREA'); l.energy = energy; l.size = size; l.color = color
    ob = bpy.data.objects.new('area', l); sc.collection.objects.link(ob); ob.location = loc
    return ob


_mats = {}
def mat(name, color, rough=0.55, metal=0.0, emit=None, alpha=1.0, coat=0.0):
    key = (name, tuple(color), rough, metal, emit, alpha)
    if key in _mats: return _mats[key]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*srgb_to_lin(color), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat
    if emit:
        b.inputs['Emission Color'].default_value = (*srgb_to_lin(emit[0]), 1); b.inputs['Emission Strength'].default_value = emit[1]
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        b.inputs['Transmission Weight'].default_value = 0.6
    _mats[key] = m
    return m


def flat(name, color):
    """Unlit flat color, used for ID passes."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*color, 1); e.inputs[1].default_value = 1
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0])
    return m


def hexc(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def srgb_to_lin(c):
    if isinstance(c, str): c = hexc(c)
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def link(ob, coll=None):
    (coll or bpy.context.scene.collection).objects.link(ob); return ob


def box(name, size, loc, material, bevel=0.02, segs=3, rot=(0, 0, 0), coll=None):
    """Bevelled box. size=(x,y,z), loc is the center of the bottom face."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co.x *= size[0]; v.co.y *= size[1]; v.co.z = (v.co.z + 0.5) * size[2]
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); link(ob, coll)
    ob.location = loc; ob.rotation_euler = rot
    me.materials.append(material)
    if bevel:
        md = ob.modifiers.new('bev', 'BEVEL'); md.width = min(bevel, min(size) * 0.45); md.segments = segs; md.limit_method = 'ANGLE'
        smooth(ob)
    return ob


def smooth(ob):
    for p in ob.data.polygons: p.use_smooth = True
    try:
        ob.data.set_sharp_from_angle(angle=math.radians(40))
    except Exception:
        pass


def ellipsoid(name, r, loc, material, subdiv=2, rot=(0, 0, 0), coll=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=1)
    for v in bm.verts: v.co.x *= r[0]; v.co.y *= r[1]; v.co.z *= r[2]
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); link(ob, coll); ob.location = loc; ob.rotation_euler = rot
    me.materials.append(material); smooth(ob)
    return ob


def cyl(name, r, h, loc, material, verts=24, rot=(0, 0, 0), coll=None, r2=None):
    """Cylinder (or cone if r2 given) standing on loc."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=verts, radius1=r, radius2=r if r2 is None else r2, depth=h)
    for v in bm.verts: v.co.z += h / 2
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); link(ob, coll); ob.location = loc; ob.rotation_euler = rot
    me.materials.append(material); smooth(ob)
    md = ob.modifiers.new('bev', 'BEVEL'); md.width = min(0.01, r * 0.3); md.segments = 2; md.limit_method = 'ANGLE'
    return ob


def capsule(name, r, length, material, coll=None, r_end=None):
    """Capsule hanging down from its origin (the joint) along -Z, radius r at the top and r_end at the bottom."""
    r_end = r if r_end is None else r_end
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=14, radius=1)
    for v in bm.verts:
        if v.co.z >= -1e-6:
            v.co.x *= r; v.co.y *= r; v.co.z *= r
        else:
            v.co.x *= r_end; v.co.y *= r_end; v.co.z = v.co.z * r_end - length
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); link(ob, coll)
    me.materials.append(material); smooth(ob)
    return ob


def text(name, body, size, loc, material, rot=(math.radians(90), 0, 0), extrude=0.005, align='CENTER', font=None, coll=None):
    cu = bpy.data.curves.new(name, 'FONT'); cu.body = body; cu.size = size; cu.extrude = extrude; cu.align_x = align
    if font: cu.font = font
    ob = bpy.data.objects.new(name, cu); link(ob, coll); ob.location = loc; ob.rotation_euler = rot
    cu.materials.append(material)
    return ob


def project(sc, cam, p):
    """World point -> pixel coords in the rendered image (y down)."""
    from bpy_extras.object_utils import world_to_camera_view
    co = world_to_camera_view(sc, cam, Vector(p))
    return (co.x * sc.render.resolution_x, (1 - co.y) * sc.render.resolution_y)


def proj_matrix(sc, cam):
    """Affine map (x,y,z)->(px,py): returns [[a,b,c,d],[e,f,g,h]]."""
    o = project(sc, cam, (0, 0, 0)); ex = project(sc, cam, (1, 0, 0)); ey = project(sc, cam, (0, 1, 0)); ez = project(sc, cam, (0, 0, 1))
    return [[ex[0] - o[0], ey[0] - o[0], ez[0] - o[0], o[0]], [ex[1] - o[1], ey[1] - o[1], ez[1] - o[1], o[1]]]


def render(path, samples=64, denoise=True):
    sc = bpy.context.scene
    sc.cycles.samples = samples
    sc.cycles.use_denoising = denoise
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
