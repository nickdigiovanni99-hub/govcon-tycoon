# Renders the interiors' people from Microsoft's Rocketbox Avatar Library (MIT, github.com/microsoft/Microsoft-Rocketbox):
# realistic, textured humans driven by the library's motion-capture animations (cleaned up by rbanim.py, the same
# motion the 3D city plays).
# Per avatar, one strip per clip (idle, walk, sit, type, talk, drink), each with its se frames then its ne frames
# (sw/nw are mirrored in the game), plus a high-res portrait. Two kinds of subject:
#   --only A,B     whole people; each frame also gets a head mask (face and hair), so the game can put this head on
#                  another outfit
#   --bodies C,D   outfit donors without their heads; each frame gets a skin mask (hands, arms, legs), so the game can
#                  recolour the skin to match whoever wears the outfit
# Run: /opt/bpyenv/bin/python -I rbpeople.py --repo /tmp/rb/repo --out /tmp/rbout --only Business_Male_01 [--bodies Sports_Male_04 --masks /tmp/rbparts]
# Then rbpack.py crops and packs the strips into assets/rb2.
import bpy, bmesh, sys, os, math, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common, rbanim
from common import iso_camera, sun
import numpy as np
from PIL import Image
from mathutils import Vector

REPO = sys.argv[sys.argv.index('--repo') + 1]
OUT = sys.argv[sys.argv.index('--out') + 1]
arg = lambda k: [x for x in sys.argv[sys.argv.index(k) + 1].split(',') if x] if k in sys.argv else []
ONLY, BODIES = arg('--only'), arg('--bodies')
CLIPSEL = arg('--clips')
MASKS = sys.argv[sys.argv.index('--masks') + 1] if '--masks' in sys.argv else os.path.join(OUT, '..', 'parts')   # rbparts.py's skin masks
SAMPLES = int(sys.argv[sys.argv.index('--samples') + 1]) if '--samples' in sys.argv else 20
rbanim.setup(REPO); os.makedirs(OUT, exist_ok=True)

FW, FH, PPM, ANCHOR = 176, 344, 156, 304
PW, PH, PPPM, PANCHOR = 300, 600, 296, 572
DIRS = [('se', math.radians(90)), ('ne', math.radians(180))]
# game clip: (rbanim clip, kind, frames)
CLIPS = {'idle': ('idle_neutral_01', 'idle', 10), 'walk': ('walk_neutral_01', 'loop', 16), 'sit': ('sit_chair_idle_neutral_01', 'idle', 8),
         'type': ('sit_table_idle_neutral_01', 'idle', 10), 'talk': ('gestic_talk_neutral_01', 'idle', 10), 'drink': ('drink_drinking', 'idle', 10)}
if CLIPSEL: CLIPS = {k: v for k, v in CLIPS.items() if k in CLIPSEL}

def reset():
    sc = common.reset()
    sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
    sc.render.film_transparent = True; sc.render.compositor_device = 'CPU'
    w = sc.world; bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.55, 0.58, 0.62, 1); bg.inputs[1].default_value = 1.1
    sun(sc, energy=3.4, az=-120, el=50)
    # a soft fill from the camera side so faces are never in the dark
    l = bpy.data.lights.new('fill', 'AREA'); l.energy = 260; l.size = 4
    ob = bpy.data.objects.new('fill', l); sc.collection.objects.link(ob)
    ob.location = common.CAM_DIR * 6 + Vector((0, 0, 1)); ob.rotation_euler = (-common.CAM_DIR).to_track_quat('-Z', 'Y').to_euler()
    return sc

def aov_setup(sc, mesh, mode, mask_png=None):
    """Write a mask AOV beside the colour: 'hm' (head and hair) for people, 'sk' (bare skin) for outfit donors."""
    vl = sc.view_layers[0]; a = vl.aovs.add(); a.name = 'mk'; a.type = 'VALUE'
    mimg = bpy.data.images.load(mask_png) if mask_png else None
    if mimg: mimg.colorspace_settings.name = 'Non-Color'
    for m in mesh.data.materials:
        if not m or not m.use_nodes: continue
        nt = m.node_tree; key = m.name.split('_')[-1]
        ao = nt.nodes.new('ShaderNodeOutputAOV'); ao.aov_name = 'mk'
        if mode == 'head':
            if key == 'head': ao.inputs['Value'].default_value = 1.0
            elif key == 'opacity':
                # hair cards: the mask follows the card's alpha (the BSDF's alpha input)
                bs = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
                src = bs.inputs['Alpha'].links[0].from_socket if bs and bs.inputs['Alpha'].is_linked else None
                if src: nt.links.new(src, ao.inputs['Value'])
                else: ao.inputs['Value'].default_value = 1.0
            else: ao.inputs['Value'].default_value = 0.0
        else:
            if key == 'body' and mimg:
                t = nt.nodes.new('ShaderNodeTexImage'); t.image = mimg
                uv = nt.nodes.new('ShaderNodeUVMap'); nt.links.new(uv.outputs['UV'], t.inputs['Vector'])
                nt.links.new(t.outputs['Color'], ao.inputs['Value'])
            else: ao.inputs['Value'].default_value = 0.0
    ng = bpy.data.node_groups.new('comp', 'CompositorNodeTree'); sc.compositing_node_group = ng
    rl = ng.nodes.new('CompositorNodeRLayers')
    ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    go = ng.nodes.new('NodeGroupOutput'); ng.links.new(rl.outputs['Image'], go.inputs[0])
    fo = ng.nodes.new('CompositorNodeOutputFile'); fo.directory = OUT + '/_m/'; fo.file_name = 'mask'
    fo.format.media_type = 'IMAGE'; fo.format.file_format = 'PNG'; fo.format.color_mode = 'BW'
    fo.file_output_items.new('FLOAT', 'mk'); ng.links.new(rl.outputs['mk'], fo.inputs['mk'])
    return fo

def strip_head(o):
    idx = {i for i, m in enumerate(o.data.materials) if m and m.name.endswith('_body')}
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index not in idx], context='FACES')
    bm.to_mesh(o.data); bm.free()

def render_subject(name, kind):
    t0 = time.time()
    sub = os.path.join(OUT, ('o_' if kind == 'body' else '') + name)
    if os.path.exists(os.path.join(sub, 'meta.json')) and '--force' not in sys.argv: print(name, 'already done', flush=True); return
    g = rbanim.gender(name); sc = reset()
    av, meshes, folder = rbanim.import_avatar(name); mesh = meshes[0]
    for m in bpy.data.materials:
        try: m.blend_method = 'HASHED'
        except Exception: pass
    root = bpy.data.objects.new('root', None); sc.collection.objects.link(root); av.parent = root
    sub = os.path.join(OUT, ('o_' if kind == 'body' else '') + name); os.makedirs(sub, exist_ok=True)
    if kind == 'body':
        mask = os.path.join(MASKS, 'mask_' + name + '.png')
        strip_head(mesh); fo = aov_setup(sc, mesh, 'skin', mask if os.path.exists(mask) else None)
    else: fo = aov_setup(sc, mesh, 'head')
    cam = iso_camera(sc, (0, 0, 0), FW, FH, PPM)
    def set_cam(w, h, ppm, anchor, elev=None):
        e = common.ELEV if elev is None else elev
        d = Vector((math.cos(e) * math.cos(common.AZ), math.cos(e) * math.sin(common.AZ), math.sin(e)))
        cam.location = d * 60; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
        sc.render.resolution_x = w; sc.render.resolution_y = h
        cam.data.ortho_scale = max(w, h) / ppm; cam.data.shift_x = 0; cam.data.shift_y = (anchor - h / 2) / max(w, h)
    tmp = os.path.join(OUT, '_tmp.png'); mtmp = os.path.join(OUT, '_m', 'mask.png')
    def shot():
        if os.path.exists(mtmp): os.remove(mtmp)
        sc.render.filepath = tmp; bpy.ops.render.render(write_still=True)
        c = np.asarray(Image.open(tmp).convert('RGBA'))
        mfile = mtmp if os.path.exists(mtmp) else next((os.path.join(OUT, '_m', f) for f in os.listdir(os.path.join(OUT, '_m')) if f.startswith('mask')), None)
        m = np.asarray(Image.open(mfile).convert('L')) if mfile else np.zeros(c.shape[:2], np.uint8)
        if mfile: os.remove(mfile)
        return c, m
    meta = {'g': g, 'clips': {}}
    set_cam(FW, FH, PPM, ANCHOR)
    idle = None
    for clip, (stem, ck, n) in CLIPS.items():
        r = rbanim.sample(av, stem, ck, g, max_s=9)
        fr = r['frames']
        if clip == 'idle': idle = fr
        span = r['cycle'] if ck == 'loop' and r['cycle'] else len(fr) - 1
        pick = [fr[int(round(span * i / n)) % len(fr)] for i in range(n)]
        col = np.zeros((FH, FW * n * 2, 4), np.uint8); msk = np.zeros((FH, FW * n * 2), np.uint8)
        for di, (d, rz) in enumerate(DIRS):
            root.rotation_euler = (0, 0, rz)
            for i, f in enumerate(pick):
                rbanim.apply(av, f); bpy.context.view_layer.update()
                c, m = shot(); x0 = (di * n + i) * FW
                col[:, x0:x0 + FW] = c; msk[:, x0:x0 + FW] = m
        Image.fromarray(col).save(os.path.join(sub, clip + '.png')); Image.fromarray(msk).save(os.path.join(sub, clip + '_m.png'))
        meta['clips'][clip] = {'n': n, 'dur': round(span / r['fps'], 3), 'speed': r['speed']}
        print(name, clip, n, 'frames', round(time.time() - t0, 1), 's', flush=True)
    # portrait: standing idle, nearly front on
    rbanim.apply(av, idle[0] if idle else rbanim.sample(av, 'idle_neutral_01', 'idle', g)['frames'][0]); bpy.context.view_layer.update()
    root.rotation_euler = (0, 0, math.radians(70)); set_cam(PW, PH, PPPM, PANCHOR, elev=math.radians(9))
    c, m = shot(); Image.fromarray(c).save(os.path.join(sub, 'portrait.png')); Image.fromarray(m).save(os.path.join(sub, 'portrait_m.png'))
    json.dump(meta, open(os.path.join(sub, 'meta.json'), 'w'))
    print(name, 'done', round(time.time() - t0, 1), 's', flush=True)

for n in BODIES: render_subject(n, 'body')
for n in ONLY: render_subject(n, 'head')
