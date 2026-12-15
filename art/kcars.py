# Renders Kenney Car Kit models (CC0, www.kenney.nl) as 16-direction car sheets in the same
# framing as city.py's procedural cars. Each sheet is two rows: the full-colour render on top
# and a paint mask below (white = body paint the game may recolour).
# Run: /opt/bpyenv/bin/python kcars.py --kit <Car Kit GLB folder> --out /tmp/city [--only ids] [--fast]
import bpy, math, os, sys, json, time
sys.path.insert(0, os.path.dirname(__file__))
import city
from city import setup_scene, iso_camera, box, mat, link, R, CPPM, OUT, ONLY, FAST, TMP
import numpy as np
from PIL import Image

KIT = sys.argv[sys.argv.index('--kit') + 1]
# id: (kit file, length in metres, paint rule) ; paint rule: ('hue', h) recolours that hue, 'white' recolours the white body, None keeps the livery
KCARS = {
    'sedan':   ('sedan', 4.7, ('hue', 0.04)),
    'suv':     ('suv', 4.9, ('hue', 0.41)),
    'lux':     ('suv-luxury', 5.1, ('hue', 0.12)),
    'hatch':   ('hatchback-sports', 4.2, ('hue', 0.40)),
    'coupe':   ('sedan-sports', 4.6, 'white'),
    'pickup':  ('truck', 5.6, ('hue', 0.42)),
    'van':     ('van', 5.2, ('hue', 0.60)),
    'taxi':    ('taxi', 4.8, None),
    'police':  ('police', 4.9, None),
    'delivery':('delivery', 6.2, None),
    'ambulance':('ambulance', 6.0, None),
    'garbage': ('garbage-truck', 8.0, None),
    'fire':    ('firetruck', 9.0, None),
}

def mask_material(src, rule):
    """Emission white where the texture texel is body paint, black elsewhere."""
    img = src.node_tree.nodes['Image Texture'].image
    m = bpy.data.materials.new('mask_' + src.name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img; tx.interpolation = 'Closest'
    sep = nt.nodes.new('ShaderNodeSeparateColor'); sep.mode = 'HSV'; nt.links.new(tx.outputs['Color'], sep.inputs[0])
    def op(o, a, b=None, v=None):
        n = nt.nodes.new('ShaderNodeMath'); n.operation = o
        nt.links.new(a, n.inputs[0]) if not isinstance(a, float) else n.inputs[0].__setattr__('default_value', a)
        if b is not None: nt.links.new(b, n.inputs[1])
        if v is not None: n.inputs[1].default_value = v
        return n.outputs[0]
    H, S, V = sep.outputs[0], sep.outputs[1], sep.outputs[2]
    if rule == 'white':
        k = op('MULTIPLY', op('LESS_THAN', S, v=0.12), op('GREATER_THAN', V, v=0.82))
    else:
        h = rule[1]
        sat = op('GREATER_THAN', S, v=0.3)
        if h is None: k = sat
        else:
            d = op('ABSOLUTE', op('SUBTRACT', H, v=h))
            d = op('MINIMUM', d, op('SUBTRACT', 1.0, d)) if False else d
            k = op('MULTIPLY', sat, op('LESS_THAN', d, v=0.07))
    e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(k, e.inputs['Strength']); e.inputs['Color'].default_value = (1, 1, 1, 1)
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0])
    return m

def render_kcar(cid):
    t0 = time.time()
    fn, L, rule = KCARS[cid]
    sc = setup_scene()
    bpy.ops.import_scene.gltf(filepath=os.path.join(KIT, fn + '.glb'))
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    root = bpy.data.objects.new('carroot', None); link(root)
    # bounds in kit units, then scale to the real length
    xs, ys, zs = [], [], []
    from mathutils import Vector
    for o in meshes:
        for c in o.bound_box: p = o.matrix_world @ Vector(c); xs.append(p.x); ys.append(p.y); zs.append(p.z)
    klen = max(ys) - min(ys); kwid = max(xs) - min(xs)
    # the kit's cars are stubby toys: keep a real width and stretch the body lengthwise only,
    # so the wheels stay round
    WREAL = min(2.5, max(1.9, L * 0.4)); s = WREAL / kwid; stretch = max(1.0, (L / klen) / s)
    cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    for o in meshes:
        if o.parent is None:
            o.location = ((o.location.x - cx), (o.location.y - cy) * stretch, o.location.z - min(zs)); o.parent = root
            if not o.name.startswith('wheel'): o.scale = (o.scale.x, o.scale.y * stretch, o.scale.z)
    root.scale = (s, s, s)
    W = kwid * s
    shade_mats = {o.name: o.data.materials[0] for o in meshes}
    mask_mats = {o.name: (mask_material(o.data.materials[0], rule) if rule else None) for o in meshes}
    black = mat('kblack', '#000000'); 
    pl = box('catcher', (30, 30, 0.01), (0, 0, -0.01), mat('cat', '#808080', 0.9), 0.0); pl.is_shadow_catcher = True
    span = max(L, W) + 0.6
    fw = int(span * 0.7071 * 2 * CPPM * 0.98) // 2 * 2 + 16
    fh = int((span * 0.3536 * 2 + 3.4 * 0.866) * CPPM) // 2 * 2 + 8
    cam = iso_camera(sc, (0, 0, 0), fw, fh, CPPM)
    oy = fh - int(span * 0.3536 * CPPM) - 6
    cam.data.shift_y = (oy - fh / 2) / max(fw, fh)
    bpy.context.view_layer.update()
    sheet = np.zeros((fh * 2, fw * 16, 4), np.uint8)
    for i in range(16):
        root.rotation_euler.z = R(-i * 22.5) + R(OFFSET)
        bpy.context.view_layer.update()
        for o in meshes: o.data.materials[0] = shade_mats[o.name]
        pl.hide_render = False
        sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast' if hasattr(sc.view_settings, 'look') else 'None'
        try: sc.view_settings.look = 'AgX - Medium High Contrast'
        except Exception: sc.view_settings.look = 'None'
        sc.cycles.samples = 8 if FAST else 32; sc.cycles.use_denoising = True; sc.render.filter_size = 1.5
        sc.render.filepath = f'{TMP}/kshade.png'; bpy.ops.render.render(write_still=True)
        shp = np.asarray(Image.open(f'{TMP}/kshade.png').convert('RGBA')).copy()
        shp[shp[..., 3] < 6] = 0
        sheet[:fh, i * fw:(i + 1) * fw] = shp
        if rule:
            for o in meshes: o.data.materials[0] = mask_mats[o.name]
            pl.hide_render = True
            sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
            sc.cycles.samples = 4; sc.cycles.use_denoising = False; sc.render.filter_size = 1.0
            sc.render.filepath = f'{TMP}/kmask.png'; bpy.ops.render.render(write_still=True)
            mk = np.asarray(Image.open(f'{TMP}/kmask.png').convert('RGBA'))
            m = (mk[..., :3].mean(-1) * (mk[..., 3] / 255)).astype(np.uint8)
            sheet[fh:, i * fw:(i + 1) * fw, 0] = m; sheet[fh:, i * fw:(i + 1) * fw, 3] = 255
    Image.fromarray(sheet, 'RGBA').save(f'{OUT}/car_{cid}.webp', 'WEBP', lossless=True, method=4)
    print('kcar', cid, fw, fh, round(time.time() - t0, 1), 's', flush=True)
    return dict(w=fw, h=fh, ox=fw // 2, oy=oy, len=L, wid=round(W, 2), ppm=CPPM, kit=1, tint=1 if rule else 0)

OFFSET = float(sys.argv[sys.argv.index('--offset') + 1]) if '--offset' in sys.argv else 0.0
if __name__ == '__main__':
    meta = json.load(open(f'{OUT}/city.json'))
    for k in KCARS:
        if ONLY and k not in ONLY: continue
        meta['cars'][k] = render_kcar(k)
        json.dump(meta, open(f'{OUT}/city.json', 'w'), indent=1)
