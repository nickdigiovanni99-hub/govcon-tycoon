# Exports Rocketbox avatars (MIT, Microsoft) as small animated GLBs for the 3D city's pedestrians:
# the avatar mesh with 512 px textures and two baked clips, 'Walk' (in place) and 'Idle'.
# Run: /opt/bpyenv/bin/python rb3d.py --repo /tmp/rb/repo --out /tmp/rb3d --only Business_Male_01,Female_Adult_03
import bpy, sys, os, math
REPO = sys.argv[sys.argv.index('--repo') + 1]
OUT = sys.argv[sys.argv.index('--out') + 1]
ONLY = sys.argv[sys.argv.index('--only') + 1].split(',')
A = os.path.join(REPO, 'Assets'); os.makedirs(OUT, exist_ok=True)
ANIMS = {'Walk': 'xy/{g}_walk_neutral_01', 'Idle': 'static/{g}_idle_neutral_01'}
# optional: --clips Walk,Idle,Run,Talk picks clips from ALL_ANIMS; --nomesh exports the skeleton and clips only
# (a clip pack the game retargets onto any avatar of that gender: every Rocketbox rig shares the Bip01 bone names)
ALL_ANIMS = {**ANIMS, 'Run': 'xy/{g}_run_neutral_01', 'Talk': 'static/{g}_gestic_talk_neutral_01'}
if '--clips' in sys.argv: ANIMS = {k: ALL_ANIMS[k] for k in sys.argv[sys.argv.index('--clips') + 1].split(',')}
NOMESH = '--nomesh' in sys.argv
SUFFIX = sys.argv[sys.argv.index('--suffix') + 1] if '--suffix' in sys.argv else ''

def find(name):
    for root, dirs, files in os.walk(os.path.join(A, 'Avatars')):
        if os.path.basename(root) == name: return root

def run(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    folder = find(name); g = 'f' if 'female' in name.lower() else 'm'
    bpy.ops.import_scene.fbx(filepath=os.path.join(folder, 'Export', name + '.fbx'))
    av = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE'][0]
    tex = os.path.join(folder, 'Textures')
    for im in list(bpy.data.images):
        if not im.filepath: continue
        im.filepath = os.path.join(tex, os.path.basename(im.filepath.replace('\\', '/'))); im.reload()
        if 'specular' in im.name.lower() or 'normal' in im.name.lower(): continue
        try: im.scale(512, 512)
        except Exception: pass
    # drop normal and specular maps: small files, and they barely show at street distance
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        nt = m.node_tree
        for n in list(nt.nodes):
            if n.type == 'TEX_IMAGE' and n.image and ('normal' in n.image.name.lower() or 'specular' in n.image.name.lower()): nt.nodes.remove(n)
            elif n.type == 'NORMAL_MAP': nt.nodes.remove(n)
    av.animation_data_create()
    for clip, path in ANIMS.items():
        before = set(bpy.data.objects)
        bpy.ops.import_scene.fbx(filepath=os.path.join(A, 'Animations', 'all_animations_max_motextr_' + path.format(g=g) + '.max.fbx'))
        src = [o for o in bpy.data.objects if o not in before and o.type == 'ARMATURE'][0]
        for o in [o for o in bpy.data.objects if o not in before and o is not src]: bpy.data.objects.remove(o, do_unlink=True)
        f0, f1 = [int(x) for x in src.animation_data.action.frame_range]
        if clip in ('Idle', 'Talk'): f1 = min(f1, f0 + (120 if clip == 'Idle' else 150))
        # keep the walk on the spot: pin the source hips over the origin every frame
        sc = bpy.context.scene
        for pb in av.pose.bones:
            for c in list(pb.constraints): pb.constraints.remove(c)
            if pb.name not in src.pose.bones: continue
            c = pb.constraints.new('COPY_ROTATION'); c.target = src; c.subtarget = pb.name
            if pb.name == 'Bip01 Pelvis': c = pb.constraints.new('COPY_LOCATION'); c.target = src; c.subtarget = pb.name; c.use_x = c.use_y = False
        # bake: evaluate each frame and key the avatar's pose
        act = bpy.data.actions.new(clip); av.animation_data.action = act
        try: av.animation_data.action_slot = act.slots.new('OBJECT', av.name) if hasattr(act, 'slots') else None
        except Exception: pass
        mats = {}
        for f in range(f0, f1 + 1):
            sc.frame_set(f); bpy.context.view_layer.update()
            mats[f] = {pb.name: pb.matrix.copy() for pb in av.pose.bones}
        for pb in av.pose.bones:
            for c in list(pb.constraints): pb.constraints.remove(c)
        av.animation_data.action = act
        for f in range(f0, f1 + 1):
            for pb in av.pose.bones:
                pb.matrix = mats[f][pb.name]; bpy.context.view_layer.update()
            for pb in av.pose.bones:
                pb.keyframe_insert('rotation_quaternion', frame=f - f0 + 1)
                if pb.name == 'Bip01 Pelvis': pb.keyframe_insert('location', frame=f - f0 + 1)
        tr = av.animation_data.nla_tracks.new(); tr.name = clip; tr.strips.new(clip, 1, act)
        av.animation_data.action = None
        bpy.data.objects.remove(src, do_unlink=True)
    if NOMESH:
        for o in [o for o in bpy.context.scene.objects if o.type == 'MESH']: bpy.data.objects.remove(o, do_unlink=True)
    for o in bpy.context.scene.objects: o.select_set(o.type in ('ARMATURE', 'MESH'))
    name_out = name + SUFFIX
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name_out + '.glb'), export_format='GLB', use_selection=True, export_animations=True,
                              export_animation_mode='NLA_TRACKS', export_image_format='JPEG', export_jpeg_quality=80, export_yup=True)
    print(name_out, os.path.getsize(os.path.join(OUT, name_out + '.glb')) // 1024, 'KB', flush=True)

for n in ONLY: run(n)
