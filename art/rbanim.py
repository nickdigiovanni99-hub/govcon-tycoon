# Shared motion processing for the Rocketbox (MIT, Microsoft) avatars: loads an avatar, retargets a mocap clip onto
# it and cleans the motion up so the game can play it in place:
#  - the hips' travel is taken out (a straight-line fit, so the natural side-to-side sway stays) and reported as
#    the clip's ground speed, which the game uses to match foot speed to movement speed (no sliding feet);
#  - locomotion clips are cut to whole gait cycles that loop without a seam;
#  - idle and sitting loops get their last half second blended into their first frame, so they loop smoothly;
#  - turn-in-place clips have their heading taken out (reported as 'yaw'): the game turns the root instead.
# Used by rbclips.py (the 3D clip packs) and rbpeople.py (the interior sprite sheets), so both play the same motion.
import bpy, os, math
from mathutils import Matrix, Quaternion, Vector

A = None
def setup(repo):
    global A; A = os.path.join(repo, 'Assets')

def find_avatar(name):
    for root, dirs, files in os.walk(os.path.join(A, 'Avatars')):
        if os.path.basename(root) == name and os.path.exists(os.path.join(root, 'Export', name + '.fbx')): return root
    raise SystemExit('missing avatar ' + name)

def gender(name):
    n = name.lower(); return 'f' if n.startswith('female') or '_female' in n else 'm'

def anim_path(g, stem):
    for sub in ('static', 'xy', 'xyz'):
        p = os.path.join(A, 'Animations', 'all_animations_max_motextr_' + sub, g + '_' + stem + '.max.fbx')
        if os.path.exists(p): return p
    raise SystemExit('missing animation ' + g + '_' + stem)

def import_avatar(name):
    folder = find_avatar(name)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=os.path.join(folder, 'Export', name + '.fbx'))
    new = [o for o in bpy.data.objects if o not in before]
    av = [o for o in new if o.type == 'ARMATURE'][0]
    tex = os.path.join(folder, 'Textures')
    for im in bpy.data.images:
        if im.filepath and not os.path.exists(bpy.path.abspath(im.filepath)):
            im.filepath = os.path.join(tex, os.path.basename(im.filepath.replace('\\', '/'))); im.reload()
    return av, [o for o in new if o.type == 'MESH'], folder

def import_anim(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    arm = [o for o in new if o.type == 'ARMATURE'][0]
    for o in new:
        if o is not arm: bpy.data.objects.remove(o, do_unlink=True)
    arm.hide_render = True
    return arm

# ---------- clip kinds ----------
# loop: cut to whole gait cycles. idle: blend the end into the start. once: play as is. turn: take out the heading.
def bones_in_order(av):
    out = []
    def walk(b):
        out.append(b.name)
        for c in b.children: walk(c)
    for b in av.data.bones:
        if b.parent is None: walk(b)
    return out

def sample(av, stem, kind, g, max_s=9.0):
    """Evaluate a mocap clip on the avatar. Returns {'fps', 'frames': [{bone: (loc, quat)}], 'speed', 'yaw', 'cycle'}."""
    sc = bpy.context.scene; fps = sc.render.fps / sc.render.fps_base
    src = import_anim(anim_path(g, stem))
    for pb in av.pose.bones:
        for c in list(pb.constraints): pb.constraints.remove(c)
        if pb.name not in src.pose.bones: continue
        c = pb.constraints.new('COPY_ROTATION'); c.target = src; c.subtarget = pb.name
        if pb.name == 'Bip01 Pelvis': c = pb.constraints.new('COPY_LOCATION'); c.target = src; c.subtarget = pb.name
    f0, f1 = [int(x) for x in src.animation_data.action.frame_range]
    arm = {}; order = bones_in_order(av)
    for f in range(f0, f1 + 1):
        sc.frame_set(f)
        arm[f] = {n: av.pose.bones[n].matrix.copy() for n in order}
    for pb in av.pose.bones:
        for c in list(pb.constraints): pb.constraints.remove(c)
    bpy.data.objects.remove(src, do_unlink=True)
    frames = list(range(f0, f1 + 1))
    hip = lambda f: arm[f]['Bip01 Pelvis'].translation
    # ---- choose the span ----
    cycle = None
    if kind == 'loop':
        # the lag at which the left foot, relative to the hips, repeats best: one gait cycle
        sig = [arm[f]['Bip01 L Foot'].translation - hip(f) for f in frames]
        n = len(sig); s0 = min(12, n // 6)
        def err(L):
            m = min(40, n - s0 - L)
            return sum((sig[s0 + i] - sig[s0 + L + i]).length_squared for i in range(m)) / max(1, m)
        lags = [L for L in range(int(0.6 * fps), int(1.6 * fps)) if s0 + L + 20 < n]
        L = min(lags, key=err) if lags else n - s0 - 1
        # start every gait at the same moment (left foot furthest forward), so blended gaits stay in step
        tr = hip(frames[-1]) - hip(frames[0]); tr.z = 0; tr = tr.normalized() if tr.length > 1e-6 else Vector((0, 1, 0))
        fwd = lambda k: (arm[frames[k]]['Bip01 L Foot'].translation - hip(frames[k])).dot(tr)
        cand = range(s0, min(n - L - 1, s0 + L)); s1 = max(cand, key=fwd) if len(cand) else max(0, min(s0, n - L - 1))
        cycle = L
        frames = frames[s1:s1 + L + 1]
    elif kind in ('idle', 'once', 'turn'):
        frames = frames[:int(max_s * fps) + 1]
    # ---- take out the hips' travel (straight-line fit) and report it as speed ----
    t = [(f - frames[0]) / fps for f in frames]; T = t[-1] or 1
    p0, p1 = hip(frames[0]), hip(frames[-1])
    if kind == 'loop':
        # least-squares line through the hips' ground track
        n = len(frames); mt = sum(t) / n
        mx = sum(hip(f).x for f in frames) / n; my = sum(hip(f).y for f in frames) / n
        vt = sum((ti - mt) ** 2 for ti in t) or 1
        vx = sum((ti - mt) * (hip(f).x - mx) for ti, f in zip(t, frames)) / vt
        vy = sum((ti - mt) * (hip(f).y - my) for ti, f in zip(t, frames)) / vt
        base = lambda i: Vector((mx + vx * (t[i] - mt), my + vy * (t[i] - mt), 0))
        speed = math.hypot(vx, vy); travel = math.atan2(vy, vx)
    else:
        mx = sum(hip(f).x for f in frames) / len(frames); my = sum(hip(f).y for f in frames) / len(frames)
        # one-shot clips (sit down, stand up) keep their travel, measured from where they start
        if kind == 'once': base = lambda i: Vector((p0.x, p0.y, 0))
        else: base = lambda i: Vector((mx, my, 0))
        speed = (p1 - p0).xy.length / T if kind == 'once' else 0.0; travel = None
    # ---- heading: walk clips face along their travel; turns lose their (linear) heading change ----
    def heading(f):
        # the facing, from the line between the hips
        lh, rh = arm[f]['Bip01 L Thigh'].translation, arm[f]['Bip01 R Thigh'].translation
        side = (lh - rh); return math.atan2(side.y, side.x)
    yaw = 0.0; rot = lambda i: Matrix.Identity(4)
    if kind == 'turn':
        h0, h1 = heading(frames[0]), heading(frames[-1]); yaw = math.atan2(math.sin(h1 - h0), math.cos(h1 - h0))
        rot = lambda i: Matrix.Rotation(-yaw * t[i] / T, 4, 'Z')
    elif kind == 'loop':
        # turn the clip so it walks straight ahead (the way the feet point at rest)
        bl = av.data.bones; fw = bl['Bip01 L Toe0'].head_local - bl['Bip01 L Foot'].head_local
        d = math.atan2(fw.y, fw.x) - travel; d = math.atan2(math.sin(d), math.cos(d))
        rot = lambda i: Matrix.Rotation(d, 4, 'Z')
    # ---- back to local (basis) transforms ----
    bones = av.data.bones
    out = []
    for i, f in enumerate(frames):
        R = rot(i); off = base(i)
        A_ = {}
        for n in order:
            m = R @ (Matrix.Translation(-off) @ arm[f][n])
            A_[n] = m
        fr = {}
        for n in order:
            b = bones[n]; rest = b.matrix_local
            if b.parent is None: local = rest.inverted() @ A_[n]
            else: local = (b.parent.matrix_local.inverted() @ rest).inverted() @ (A_[b.parent.name].inverted() @ A_[n])
            loc, q, _ = local.decompose(); fr[n] = (loc, q)
        out.append(fr)
    # ---- smooth loop for idles: blend the last half second into the first frame ----
    if kind == 'idle' and len(out) > fps * 2:
        K = int(fps * 0.6); start = K
        main = out[start:]; head = out[:start]
        n = len(main)
        for k in range(K):
            w = (k + 1) / K; w = w * w * (3 - 2 * w)
            a = main[n - K + k]; b = head[k]
            main[n - K + k] = {nm: (a[nm][0].lerp(b[nm][0], w), a[nm][1].slerp(b[nm][1], w)) for nm in a}
        main.append(out[start]); out = main
    # make sure quaternions don't flip between frames (smooth interpolation in the game)
    for nm in order:
        prev = None
        for fr in out:
            q = fr[nm][1]
            if prev is not None and prev.dot(q) < 0: q = -q; fr[nm] = (fr[nm][0], q)
            prev = q
    unit = av.matrix_world.to_scale().x   # armature units (cm) to metres
    return {'fps': fps, 'frames': out, 'speed': round(speed * unit, 3), 'yaw': round(yaw, 3), 'cycle': cycle, 'dur': (len(out) - 1) / fps}

def apply(av, fr):
    """Pose the avatar with one processed frame."""
    for n, (loc, q) in fr.items():
        pb = av.pose.bones.get(n)
        if not pb: continue
        pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = q
        pb.location = loc
