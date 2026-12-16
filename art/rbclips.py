# Exports the clip packs the 3D city's people share (assets/people3d/rb_clips_m.json and _f.json): a bare Rocketbox
# skeleton (MIT, Microsoft) carrying every motion the game plays, cleaned up by rbanim.py (in place, seamless loops,
# measured ground speed). Every Rocketbox rig uses the same Bip01 bone names, so the game retargets these onto any avatar.
# Run: /opt/bpyenv/bin/python -I rbclips.py --repo /tmp/rb/repo --out /tmp/rbclips [--g m]
import bpy, sys, os, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rbanim, glbslim

REPO = sys.argv[sys.argv.index('--repo') + 1]
OUT = sys.argv[sys.argv.index('--out') + 1]
GS = sys.argv[sys.argv.index('--g') + 1].split(',') if '--g' in sys.argv else ['m', 'f']
rbanim.setup(REPO); os.makedirs(OUT, exist_ok=True)

# game name: (Rocketbox clip, kind)
CLIPS = {
    'Idle': ('idle_neutral_01', 'idle'), 'Idle2': ('idle_neutral_02', 'idle'), 'Look': ('idle_look_around_01', 'idle'),
    'Wait': ('idle_waiting_01', 'idle'), 'Text': ('cell_phone_textmessage', 'idle'), 'Phone': ('cell_phone_talk_01', 'idle'),
    'Talk': ('gestic_talk_neutral_01', 'idle'), 'Talk2': ('gestic_talk_relaxed_01', 'idle'), 'Listen': ('gestic_listen_neutral_01', 'idle'),
    'Drink': ('drink_drinking', 'idle'), 'Work': ('work_table', 'idle'),
    'Sit': ('sit_chair_idle_neutral_01', 'idle'), 'SitTable': ('sit_table_idle_neutral_01', 'idle'),
    'SitDown': ('sit_down_chair_01', 'once'), 'StandUp': ('sit_stand_up_chair_01', 'once'),
    'Stroll': ('walk_stroll_01', 'loop'), 'Walk': ('walk_neutral_01', 'loop'), 'WalkFast': ('walk_fast_01', 'loop'),
    'Jog': ('run_slow_01', 'loop'), 'Run': ('run_neutral_01', 'loop'),
    'TurnL': ('turn_left_90', 'turn'), 'TurnR': ('turn_right_90', 'turn'),
}
REF = {'m': 'Business_Male_01', 'f': 'Business_Female_01'}
FINGERS = ('Finger', 'Toe')

def build(g):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
    av, meshes, _ = rbanim.import_avatar(REF[g])
    av.animation_data_create()
    meta = {}
    for name, (stem, kind) in CLIPS.items():
        r = rbanim.sample(av, stem, kind, g, max_s=9 if name in ('Idle', 'Sit', 'SitTable', 'Work') else 6)
        fr = r['frames']; n = len(fr)
        act = bpy.data.actions.new(name); av.animation_data.action = act
        try: av.animation_data.action_slot = act.slots.new('OBJECT', av.name) if hasattr(act, 'slots') else None
        except Exception: pass
        for pb in av.pose.bones: pb.rotation_mode = 'QUATERNION'
        # every other frame (15 per second) for the body, every fourth for fingers and toes; always the last frame
        for i in range(n):
            last = i == n - 1
            for pb in av.pose.bones:
                if pb.name not in fr[i]: continue
                step = 4 if any(k in pb.name for k in FINGERS) else 2
                if i % step and not last: continue
                loc, q = fr[i][pb.name]
                pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=i + 1)
                if pb.name == 'Bip01 Pelvis': pb.location = loc; pb.keyframe_insert('location', frame=i + 1)
        tr = av.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 1, act)
        av.animation_data.action = None
        meta[name] = {'speed': r['speed'], 'yaw': r['yaw'], 'dur': round(r['dur'], 3), 'loop': kind != 'once'}
        print(g, name, n, 'frames', meta[name], flush=True)
    for o in meshes: bpy.data.objects.remove(o, do_unlink=True)
    for o in bpy.context.scene.objects: o.select_set(o.type == 'ARMATURE')
    glb = os.path.join(OUT, 'rb_clips_' + g + '.glb')
    bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS',
                              export_force_sampling=False, export_optimize_animation_size=True, export_yup=True)
    glbslim.slim(glb, glb)
    b = open(glb, 'rb').read()
    json.dump({'glb': base64.b64encode(b).decode(), 'meta': meta}, open(os.path.join(OUT, 'rb_clips_' + g + '.json'), 'w'))
    print(g, 'pack', len(b) // 1024, 'KB', flush=True)

for g in GS: build(g)
