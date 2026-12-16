# Splits Rocketbox avatars (MIT, Microsoft) into parts the game can mix, so anyone can wear any outfit:
#   head_<id>.json  the head, face and hair of one person (head + opacity materials), with their skin colour
#   body_<id>.json  the clothed body of an outfit donor (body material), with a mask of its visible skin (hands, arms,
#                   legs) in texture space and the donor's skin colour, so the game can recolour the skin to match the head
# Every Rocketbox rig of a gender shares the Bip01 skeleton and proportions, so the parts line up on one skeleton.
# Run: /opt/bpyenv/bin/python -I rbparts.py --repo /tmp/rb/repo --out /tmp/rbparts --heads A,B --bodies C,D
import bpy, bmesh, sys, os, json, base64, io
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rbanim
import numpy as np
from PIL import Image
from mathutils import Vector

REPO = sys.argv[sys.argv.index('--repo') + 1]
OUT = sys.argv[sys.argv.index('--out') + 1]
arg = lambda k: [x for x in sys.argv[sys.argv.index(k) + 1].split(',') if x] if k in sys.argv else []
HEADS, BODIES = arg('--heads'), arg('--bodies')
rbanim.setup(REPO); os.makedirs(OUT, exist_ok=True)

SKIN_BONES = ('Hand', 'Finger', 'Forearm', 'UpperArm', 'Calf', 'Thigh', 'Neck', 'Foot', 'Toe', 'Clavicle', 'Spine2')

def kind_of(im):
    f = os.path.basename(im.filepath).lower()
    return 'normal' if 'normal' in f else 'specular' if 'specular' in f else 'color'

def tex_of(mat):
    for n in mat.node_tree.nodes:
        if n.type == 'TEX_IMAGE' and n.image and kind_of(n.image) == 'color': return n.image
    return None

def img_array(im):
    """The texture as an RGB(A) uint8 array, top row first, straight from its file."""
    p = bpy.path.abspath(im.filepath)
    return np.asarray(Image.open(p).convert('RGBA'))

def dominant_bone(o, v):
    best, bw = None, 0
    for g in v.groups:
        if g.weight > bw: bw = g.weight; best = o.vertex_groups[g.group].name
    return best or ''

def raster(mask, tris, ok):
    """Fill triangles (in UV, 0..1) into mask where ok(y, x) allows."""
    H, W = mask.shape
    for t in tris:
        P = np.array([[u * W, (1 - v) * H] for u, v in t])
        x0, y0 = np.floor(P.min(0)).astype(int); x1, y1 = np.ceil(P.max(0)).astype(int)
        x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(W - 1, x1), min(H - 1, y1)
        if x1 < x0 or y1 < y0: continue
        ys, xs = np.mgrid[y0:y1 + 1, x0:x1 + 1]; px = xs + 0.5; py = ys + 0.5
        (ax, ay), (bx, by), (cx, cy) = P
        d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(d) < 1e-9: continue
        l1 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / d
        l2 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / d
        inside = (l1 >= -0.02) & (l2 >= -0.02) & (1 - l1 - l2 >= -0.02)
        mask[ys[inside], xs[inside]] = True

def sample_uv(arr, uvs):
    H, W = arr.shape[:2]
    out = []
    for u, v in uvs:
        x = min(W - 1, max(0, int(u * W))); y = min(H - 1, max(0, int((1 - v) * H)))
        out.append(arr[y, x, :3])
    return np.array(out, np.float64)

def faces_of(o, mi):
    me = o.data; uv = me.uv_layers.active.data
    res = []
    for p in me.polygons:
        if p.material_index != mi: continue
        loops = list(p.loop_indices)
        for k in range(1, len(loops) - 1):
            res.append((p, [tuple(uv[loops[0]].uv), tuple(uv[loops[k]].uv), tuple(uv[loops[k + 1]].uv)]))
    return res

def mat_index(o, key):
    for i, m in enumerate(o.data.materials):
        if m and m.name.endswith('_' + key): return i
    return -1

def head_skin(o, mesh_mats):
    """Median colour of the face: front-facing head polygons between the chin and the brows."""
    hi = mat_index(o, 'head'); im = tex_of(o.data.materials[hi]); arr = img_array(im)
    mw = o.matrix_world; zs = [(mw @ v.co).z for v in o.data.vertices]; top = max(zs)
    uvs = []
    for p, tri in faces_of(o, hi):
        c = mw @ p.center; n = (mw.to_3x3() @ p.normal).normalized()
        if top - 0.2 < c.z < top - 0.08 and n.y < -0.6: uvs.append(tuple((Vector(tri[0]) + Vector(tri[1]) + Vector(tri[2])) / 3))
    s = sample_uv(arr, uvs)
    return [int(x) for x in np.median(s, 0)] if len(s) else [200, 160, 130]

def strip(o, keep):
    """Delete every face whose material is not in keep."""
    idx = {i for i, m in enumerate(o.data.materials) if m and any(m.name.endswith('_' + k) for k in keep)}
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index not in idx], context='FACES')
    loose = [v for v in bm.verts if not v.link_faces]; bmesh.ops.delete(bm, geom=loose, context='VERTS')
    bm.to_mesh(o.data); bm.free()

def prep_images(o, sizes):
    """Drop normal and specular maps (small files; they barely show at street distance), use one texture for colour
    and alpha, and scale textures down."""
    for m in o.data.materials:
        if not m or not m.use_nodes: continue
        nt = m.node_tree; key = m.name.split('_')[-1]
        bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        col = None
        for n in list(nt.nodes):
            if n.type == 'TEX_IMAGE' and n.image and kind_of(n.image) != 'color': nt.nodes.remove(n)
            elif n.type == 'NORMAL_MAP': nt.nodes.remove(n)
        for n in list(nt.nodes):
            if n.type != 'TEX_IMAGE' or not n.image: continue
            if col is None: col = n
            elif bsdf: nt.nodes.remove(n)
        if bsdf:
            for k in ('Specular IOR Level', 'Specular'):
                if k in bsdf.inputs and not bsdf.inputs[k].is_linked: bsdf.inputs[k].default_value = 0.3
            if col:
                nt.links.new(col.outputs['Color'], bsdf.inputs['Base Color'])
                if key == 'opacity': nt.links.new(col.outputs['Alpha'], bsdf.inputs['Alpha'])
        if col:
            sz = sizes.get(key, 512)
            if col.image.size[0] > sz: col.image.scale(sz, sz)

def export(o, av, path, meta):
    for x in bpy.context.scene.objects: x.select_set(x is o or x is av)
    glb = path + '.glb'
    bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_animations=False, export_image_format='JPEG',
                              export_jpeg_quality=82, export_yup=True)
    b = open(glb, 'rb').read(); os.remove(glb)
    meta['glb'] = base64.b64encode(b).decode()
    json.dump(meta, open(path + '.json', 'w'))
    print(os.path.basename(path), len(b) // 1024, 'KB', {k: v for k, v in meta.items() if k not in ('glb', 'mask')}, flush=True)

def do_head(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    av, meshes, _ = rbanim.import_avatar(name); o = meshes[0]
    skin = head_skin(o, None)
    strip(o, ('head', 'opacity'))
    prep_images(o, {'head': 512, 'opacity': 256})
    # opacity maps must keep their alpha: the exporter writes PNG for them when the material blends
    export(o, av, os.path.join(OUT, 'head_' + name), {'g': rbanim.gender(name), 'skin': skin})

def do_body(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    av, meshes, _ = rbanim.import_avatar(name); o = meshes[0]
    skin = head_skin(o, None)
    bi = mat_index(o, 'body'); im = tex_of(o.data.materials[bi]); arr = img_array(im)
    H, W = arr.shape[:2]
    # faces of the body that could be bare skin (hands, arms, legs, neck), by the bone that moves them most
    vg = o.data.vertices
    cand = []
    for p, tri in faces_of(o, bi):
        b = dominant_bone(o, vg[p.vertices[0]])
        if any(k in b for k in SKIN_BONES): cand.append(tri)
    region = np.zeros((H, W), bool); raster(region, cand, None)
    # within those, the pixels whose colour is close to the donor's own skin
    rgb = arr[:, :, :3].astype(np.float64); sk = np.array(skin, np.float64)
    lum = rgb.sum(2) + 1; chrom = rgb / lum[..., None]; skc = sk / (sk.sum() + 1)
    near = (np.abs(chrom - skc).sum(2) < 0.075) & (lum > sk.sum() * 0.35) & (lum < sk.sum() * 1.7)
    mask = region & near
    # tidy the mask: a 3 px dilate-erode closes speckles
    m8 = Image.fromarray((mask * 255).astype(np.uint8)).resize((256, 256), Image.BILINEAR)
    from PIL import ImageFilter
    m8 = m8.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
    buf = io.BytesIO(); m8.save(buf, 'PNG', optimize=True)
    m8.save(os.path.join(OUT, 'mask_' + name + '.png'))
    strip(o, ('body',))
    prep_images(o, {'body': 512})
    export(o, av, os.path.join(OUT, 'body_' + name), {'g': rbanim.gender(name), 'skin': skin, 'mask': base64.b64encode(buf.getvalue()).decode()})

for n in HEADS: do_head(n)
for n in BODIES: do_body(n)
