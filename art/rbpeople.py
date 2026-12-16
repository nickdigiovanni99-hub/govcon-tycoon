# Renders the game's people from Microsoft's Rocketbox Avatar Library (MIT, github.com/microsoft/Microsoft-Rocketbox):
# realistic, textured humans driven by the library's motion-capture animations.
# One full-colour sheet per avatar: per direction (se, ne) an idle frame, a 12-frame walk cycle and a sit frame,
# then a high-res portrait at the right. sw/nw are mirrored in the game.
# Run: /opt/bpyenv/bin/python rbpeople.py --repo /tmp/rb/repo --out /tmp/rbout --only Business_Male_01,Female_Adult_03
import bpy, sys, os, math, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
from common import iso_camera, sun
import numpy as np
from PIL import Image
from mathutils import Vector

REPO = sys.argv[sys.argv.index('--repo') + 1]
OUT = sys.argv[sys.argv.index('--out') + 1]
ONLY = sys.argv[sys.argv.index('--only') + 1].split(',')
SAMPLES = 40
os.makedirs(OUT, exist_ok=True)
A = os.path.join(REPO, 'Assets')

FW, FH, PPM, ANCHOR = 176, 344, 156, 304
PW, PH, PPPM, PANCHOR = 300, 600, 296, 572
NWALK = 12
PER = 1 + NWALK + 1
DIRS = [('se', math.radians(90)), ('ne', math.radians(180))]
ANIMS = {'walk': 'xy/{g}_walk_neutral_01', 'idle': 'static/{g}_idle_neutral_01', 'sit': 'static/{g}_sit_chair_idle_neutral_01'}

def find_avatar(name):
    for root, dirs, files in os.walk(os.path.join(A, 'Avatars')):
        if os.path.basename(root) == name: return root
    raise SystemExit('missing avatar ' + name)

def reset():
    sc = common.reset()
    sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    w = sc.world; bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.55, 0.58, 0.62, 1); bg.inputs[1].default_value = 1.1
    sun(sc, energy=3.4, az=-120, el=50)
    # a soft fill from the camera side so faces are never in the dark
    l = bpy.data.lights.new('fill', 'AREA'); l.energy = 260; l.size = 4
    ob = bpy.data.objects.new('fill', l); sc.collection.objects.link(ob)
    ob.location = common.CAM_DIR * 6 + Vector((0, 0, 1)); ob.rotation_euler = (-common.CAM_DIR).to_track_quat('-Z', 'Y').to_euler()
    return sc

def import_anim(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    arm = [o for o in new if o.type == 'ARMATURE'][0]
    for o in new:
        if o is not arm: bpy.data.objects.remove(o, do_unlink=True)
    arm.hide_render = True
    return arm

def render_avatar(name):
    t0 = time.time()
    folder = find_avatar(name)
    g = 'f' if name.lower().startswith('female') or '_female' in name.lower() else 'm'
    sc = reset()
    bpy.ops.import_scene.fbx(filepath=os.path.join(folder, 'Export', name + '.fbx'))
    av = [o for o in sc.objects if o.type == 'ARMATURE'][0]
    tex = os.path.join(folder, 'Textures')
    for im in bpy.data.images:
        if im.filepath: im.filepath = os.path.join(tex, os.path.basename(im.filepath.replace('\\', '/'))); im.reload()
    # the opacity mesh (lashes, hair cards) needs alpha blending to look right
    for m in bpy.data.materials:
        try: m.blend_method = 'HASHED'
        except Exception: pass
    root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
    av.parent = root
    anims = {k: import_anim(os.path.join(A, 'Animations', 'all_animations_max_motextr_' + v.format(g=g) + '.max.fbx')) for k, v in ANIMS.items()}
    for a in anims.values(): a.parent = root
    def drive(src):
        for pb in av.pose.bones:
            for c in list(pb.constraints): pb.constraints.remove(c)
            if pb.name not in src.pose.bones: continue
            c = pb.constraints.new('COPY_ROTATION'); c.target = src; c.subtarget = pb.name
            if pb.name == 'Bip01 Pelvis':
                c = pb.constraints.new('COPY_LOCATION'); c.target = src; c.subtarget = pb.name
    def pin(src):
        # keep the hips over the origin (in the root's frame) so the walk plays on the spot
        src.delta_location = (0, 0, 0); bpy.context.view_layer.update()
        p = root.matrix_world.inverted() @ (src.matrix_world @ src.pose.bones['Bip01 Pelvis'].head)
        src.delta_location = (-p.x, -p.y, 0); bpy.context.view_layer.update()
    # one walk cycle: the lag at which the left foot, relative to the hips, repeats best
    wk = anims['walk']; f0, f1 = [int(x) for x in wk.animation_data.action.frame_range]
    root.rotation_euler = (0, 0, 0)
    sig, hips = [], []
    for f in range(f0, min(f1, f0 + 160)):
        sc.frame_set(f); wk.delta_location = (0, 0, 0); bpy.context.view_layer.update()
        pel = wk.matrix_world @ wk.pose.bones['Bip01 Pelvis'].head
        ft = wk.matrix_world @ wk.pose.bones['Bip01 L Foot'].head
        sig.append(list(ft - pel)); hips.append(pel.copy())
    sig = np.array(sig); n = len(sig)
    if n < 110: start, best = 0, n - 1   # the clip is a single loop
    else:
        start = 12
        best = min(range(24, 60), key=lambda L: float(((sig[start:start + 40] - sig[start + L:start + L + 40]) ** 2).mean()))
    print('clip frames', n, flush=True)
    stride = (hips[start + best] - hips[start]).length
    print(name, 'walk cycle', best, 'frames', round(stride, 2), 'm', flush=True)
    cam = iso_camera(sc, (0, 0, 0), FW, FH, PPM)
    def set_cam(w, h, ppm, anchor, elev=None):
        e = common.ELEV if elev is None else elev
        d = Vector((math.cos(e) * math.cos(common.AZ), math.cos(e) * math.sin(common.AZ), math.sin(e)))
        cam.location = d * 60; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
        sc.render.resolution_x = w; sc.render.resolution_y = h
        cam.data.ortho_scale = max(w, h) / ppm; cam.data.shift_x = 0; cam.data.shift_y = (anchor - h / 2) / max(w, h)
    sheet = np.zeros((PH, FW * PER * 2 + PW, 4), np.uint8)
    frames = [('idle', f0 + 30)] + [('walk', f0 + start + best * i / NWALK) for i in range(NWALK)] + [('sit', None)]
    views = [(d, rz, fi, k, f) for d, rz in DIRS for fi, (k, f) in enumerate(frames)] + [('portrait', math.radians(70), 0, 'idle', f0 + 30)]
    tmp = os.path.join(OUT, '_tmp.png')
    for d, rz, fi, k, f in views:
        src = anims[k]; drive(src)
        if f is None: f0s, f1s = src.animation_data.action.frame_range; f = int(f0s + 20)
        root.rotation_euler = (0, 0, rz)
        sc.frame_set(int(f), subframe=f - int(f)); pin(src)
        if d == 'portrait': set_cam(PW, PH, PPPM, PANCHOR, elev=math.radians(9)); x0, w_, h_ = FW * PER * 2, PW, PH
        else: set_cam(FW, FH, PPM, ANCHOR); x0, w_, h_ = ((0 if d == 'se' else PER) + fi) * FW, FW, FH
        sc.render.filepath = tmp; bpy.ops.render.render(write_still=True)
        im = np.asarray(Image.open(tmp).convert('RGBA')); sheet[:h_, x0:x0 + w_] = im
    Image.fromarray(sheet).save(os.path.join(OUT, name + '.png'))
    meta = {'g': g, 'cycle': best, 'stride': round(stride, 3)}
    json.dump(meta, open(os.path.join(OUT, name + '.json'), 'w'))
    print(name, 'done', round(time.time() - t0, 1), 's', flush=True)

for n in ONLY: render_avatar(n)
