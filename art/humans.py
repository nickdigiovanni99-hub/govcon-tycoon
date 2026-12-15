# Builds MakeHuman characters in Blender: morphed body, rig, clothes, hair, stylized proportions.
import bpy, bmesh, math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mhlib
from mathutils import Vector, Matrix

BASE = None
def base():
    global BASE
    if BASE is None: BASE = mhlib.Base()
    return BASE
PROXY = {}
def proxy(kind, id):
    key = (kind, id)
    if key not in PROXY:
        c = mhlib.cat(kind, id) if kind != 'eyeMesh' else None
        path = os.path.join(mhlib.ROOT, c['file'] if c else 'proxies/eyes_low-poly.pack')
        PROXY[key] = (mhlib.Proxy(path), c)
    return PROXY[key]

def to_bl(v):  # MakeHuman: decimetres, Y up, facing +Z  ->  Blender: metres, Z up, facing -Y
    return np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1) * 0.1

def make_mesh(name, verts, faces, uvs=None, faceuv=None, keep=None):
    me = bpy.data.meshes.new(name)
    if keep is not None:
        faces = [f for f in faces if all(keep[i] for i in f)]
    me.from_pydata([tuple(p) for p in verts], [], [tuple(f) for f in faces])
    if uvs is not None and faceuv is not None:
        uvl = me.uv_layers.new(name='UV')
        k = 0; fu = faceuv
        for poly, f in zip(me.polygons, fu):
            for li, ui in zip(poly.loop_indices, f): uvl.data[li].uv = (float(uvs[ui][0]), float(uvs[ui][1]))
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    return ob

def build(params, outfit=None, shoes=None, hair=None, head_scale=1.22, name='human'):
    """params: gender, age, muscle, weight, height, proportions. Returns dict of objects."""
    B = base()
    v = B.compose(**params)
    used0 = np.unique(B.faces)
    v[:, 1] -= v[used0, 1].min()  # feet on the ground
    used = np.zeros(len(v), bool); used[np.unique(B.faces)] = True
    hide = np.zeros(len(v), bool)
    parts = {}
    # clothes and hair first: they tell us which body verts to delete
    wear = []
    for kind, id in (('outfits', outfit), ('shoes', shoes)):
        if id: wear.append((kind, id))
    for kind, id in wear:
        P, c = proxy(kind, id); hide[P.delete.astype(np.int64)] = True
    keep = used & ~hide
    # body faces that keep any vert (MakeHuman deletes faces whose verts are all hidden)
    faces = [f for f, fu in zip(B.faces.tolist(), B.faceuv.tolist())]
    fl = [(f, fu) for f, fu in zip(B.faces.tolist(), B.faceuv.tolist()) if not all(hide[i] for i in f)]
    body = make_mesh(name + '_body', to_bl(v), [f for f, _ in fl], B.uvs, [fu for _, fu in fl])
    parts['body'] = body
    for kind, id in wear + ([('hair', hair)] if hair else []) + [('eyebrows', 'eyebrow001'), ('eyeMesh', 'eyes')]:
        P, c = proxy(kind, id)
        pv = P.fit(v)
        ob = make_mesh(f'{name}_{kind}', to_bl(pv), P.faces, P.uvs, P.faceuv)
        ob['proxy'] = (kind, id)
        parts[kind] = ob
    # skeleton
    arm = bpy.data.armatures.new(name + '_rig'); rig = bpy.data.objects.new(name + '_rig', arm)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
    J = lambda key: Vector(tuple(to_bl(B.joint(v, key)[None])[0]))
    eb = {}
    for b in B.bones:
        e = arm.edit_bones.new(b['name']); e.head = J(b['head']); e.tail = J(b['tail'])
        if (e.tail - e.head).length < 1e-4: e.tail = e.head + Vector((0, 0, 0.01))
        eb[b['name']] = e
    for b in B.bones:
        if b.get('parent'): eb[b['name']].parent = eb[b['parent']]
    bpy.ops.object.mode_set(mode='OBJECT')
    names = [b['name'] for b in B.bones]
    # weights: body from the CSR table, proxies by blending their three reference verts
    W = {}
    for vi in range(len(v)):
        s, e = B.wOff[vi], B.wOff[vi + 1]
        if e > s: W[vi] = list(zip(B.wBone[s:e].tolist(), B.wVal[s:e].tolist()))
    def assign(ob, vweights):
        groups = {}
        for vi, lst in enumerate(vweights):
            for bi, w in lst:
                if w < 1e-3: continue
                g = groups.get(bi) or ob.vertex_groups.new(name=names[bi]); groups[bi] = g
                g.add([vi], w, 'REPLACE')
        mod = ob.modifiers.new('rig', 'ARMATURE'); mod.object = rig
        ob.parent = rig
    assign(body, [W.get(i, []) for i in range(len(v))])
    for k, ob in parts.items():
        if k == 'body': continue
        P, _ = proxy(*ob['proxy'])
        vw = []
        for refs, ws in zip(P.refs.tolist(), P.w.tolist()):
            acc = {}
            for r, w in zip(refs, ws):
                for bi, bw in W.get(r, []): acc[bi] = acc.get(bi, 0) + w * bw
            vw.append(list(acc.items()))
        assign(ob, vw)
    # stylized proportions: bigger head, slightly bigger hands and feet
    pb = rig.pose.bones
    pb['head'].scale = (head_scale,) * 3
    for s in ('L', 'R'):
        pb['wrist.' + s].scale = (1.1,) * 3
    return dict(rig=rig, parts=parts, v=v)

# ---------------- posing ----------------
def _rot_world(rig, name, axis, ang):
    """Rotate a pose bone by ang (radians) about a world-space axis through its head."""
    pb = rig.pose.bones[name]
    bpy.context.view_layer.update()
    M = (rig.matrix_world @ pb.matrix).to_quaternion()
    from mathutils import Quaternion
    q = Quaternion(Vector(axis).normalized(), ang)
    local = M.inverted() @ q @ M
    pb.rotation_mode = 'QUATERNION'
    pb.rotation_quaternion = local @ pb.rotation_quaternion

def _aim(rig, name, target):
    pb = rig.pose.bones[name]
    bpy.context.view_layer.update()
    M = rig.matrix_world @ pb.matrix
    cur = (M.to_3x3() @ Vector((0, 1, 0))).normalized()
    q = cur.rotation_difference(Vector(target).normalized())
    axis, ang = q.to_axis_angle()
    _rot_world(rig, name, axis, ang)

def reset_pose(rig, head_scale=1.22):
    for pb in rig.pose.bones:
        pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
    rig.pose.bones['head'].scale = (head_scale,) * 3
    for s in ('L', 'R'):
        sx = 1 if s == 'L' else -1
        # relaxed arms: close to the body, elbows soft, forearms a touch forward
        _aim(rig, 'upperarm01.' + s, (0.11 * sx, 0.04, -1))
        _aim(rig, 'lowerarm01.' + s, (0.03 * sx, -0.30, -1))
        _rot_world(rig, 'clavicle.' + s, Vector((0, 1, 0)), -0.05 * sx)   # shoulders drop a little
        _relax_hand(rig, s)

def _relax_hand(rig, s, curl=0.32):
    """Fingers gently curled toward the palm instead of rigid and splayed."""
    sx = 1 if s == 'L' else -1
    for f in range(2, 6):
        for k, amt in ((1, 0.55), (2, 1.0), (3, 0.8)):
            n = f'finger{f}-{k}.{s}'
            if n in rig.pose.bones: _rot_world(rig, n, Vector((0, 1, 0)), sx * curl * amt)
    if f'finger1-2.{s}' in rig.pose.bones: _rot_world(rig, f'finger1-2.{s}', Vector((0, 1, 0)), sx * 0.2)

X = Vector((1, 0, 0))
def pose(rig, kind, t=0.0, head_scale=1.22):
    """kind: idle | walk (t in 0..1) | sit. Posed in the rig's own frame (facing -Y), then turned back."""
    rot = tuple(rig.rotation_euler); rig.rotation_euler = (0, 0, 0); rig.location.z = 0; rig.location.x = 0
    bpy.context.view_layer.update()
    try: _pose(rig, kind, t, head_scale)
    finally: rig.rotation_euler = rot; bpy.context.view_layer.update()

Y = Vector((0, 1, 0)); Z = Vector((0, 0, 1))
def _pose(rig, kind, t, head_scale):
    reset_pose(rig, head_scale)
    if kind == 'walk':
        ph = t * 2 * math.pi
        sw = math.sin(ph)
        # body: slight forward lean, hips and shoulders twist against each other, a gentle side sway
        _rot_world(rig, 'spine05', X, -0.05)
        _rot_world(rig, 'spine04', Z, 0.07 * sw)
        _rot_world(rig, 'spine02', Z, -0.05 * sw)
        _rot_world(rig, 'spine03', Y, 0.025 * math.cos(ph))
        _rot_world(rig, 'neck01', Z, -0.04 * sw)
        _rot_world(rig, 'head', X, 0.03)
        for s, sgn in (('L', 1), ('R', -1)):
            a = sw * sgn
            _rot_world(rig, 'upperleg01.' + s, X, -0.36 * a)             # thigh swing (a > 0: forward)
            knee = 0.1 + 0.66 * max(0.0, sgn * math.cos(ph)) ** 1.5      # knee lifts as the leg swings through
            _rot_world(rig, 'lowerleg01.' + s, X, knee)
            _rot_world(rig, 'foot.' + s, X, -0.22 * max(0.0, -a) + 0.12 * max(0.0, a))  # toe-off behind, heel strike ahead
            _rot_world(rig, 'upperarm01.' + s, X, 0.55 * a)              # arms counter-swing
            _rot_world(rig, 'lowerarm01.' + s, X, -0.12 - 0.30 * max(0, a))  # elbow bends more on the forward swing
        rig.location.z = 0.018 * abs(math.cos(ph)) - 0.006

    elif kind == 'idle':
        # weight on one leg: soft knee on the other, hips and shoulders tilt, head turned slightly
        _rot_world(rig, 'upperleg01.R', X, -0.1); _rot_world(rig, 'lowerleg01.R', X, 0.28); _rot_world(rig, 'foot.R', X, -0.12)
        _rot_world(rig, 'upperleg01.R', Y, 0.04); _rot_world(rig, 'upperleg01.L', Y, 0.04)
        _rot_world(rig, 'spine02', Y, 0.04); _rot_world(rig, 'spine04', Y, -0.07); _rot_world(rig, 'spine05', X, 0.02)
        _rot_world(rig, 'neck01', Z, 0.08); _rot_world(rig, 'head', Y, 0.04)

    elif kind == 'sit':
        bpy.context.view_layer.update()
        hip = (rig.matrix_world @ rig.pose.bones['upperleg01.L'].head).z - rig.location.z
        rig.location.z = 0.47 - hip
        for s in ('L', 'R'):
            _rot_world(rig, 'upperleg01.' + s, X, -1.45)
            _rot_world(rig, 'lowerleg01.' + s, X, 1.45)
            _rot_world(rig, 'upperarm01.' + s, X, -0.35)
            _rot_world(rig, 'lowerarm01.' + s, X, -0.9)
    bpy.context.view_layer.update()
