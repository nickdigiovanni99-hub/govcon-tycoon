# Exports the interiors as real 3D models for the 3D interior view (src/ui/interior3d.ts).
# The same Blender builders that render the 2D sprites (art/scenes.py, art/catalog.py) build the geometry here,
# so 2D and 3D always match. Procedural Cycles materials do not survive glTF, so each one is flattened to its
# average colour and tagged by kind in its name ('wood', 'planks', 'tiles', 'fabric', ...): the game adds
# matching canvas textures at load.
#
# Writes (glb base64-packed in JSON, like assets/car3d):
#   assets/scene3d/catalog.json   every build-mode piece, one node per catalog sprite id at rotation 0
#                                 ('face' pieces: one node per face, id_<face>)
#   assets/scene3d/<scene>.json   room shell + decor ('shell' node) and each fixed prop as node 'p:<id>'
# Run: /opt/bpyenv/bin/python art/export3d.py --out /tmp/s3 [--only catalog,gym,...]
# then: art/pack3d.sh /tmp/s3 assets/scene3d   (meshopt-compresses each .glb with gltf-transform and base64-packs it)
import sys, os, json, base64
sys.path.insert(0, os.path.dirname(__file__))
import catalog as CAT
import scenes as SC
import common, catmats
import bpy

OUT = SC.OUT
ONLY = SC.ONLY

def _upstream_colors(nt, sock, seen=None):
    """Colours that feed a socket: ramp stops, brick and mix colour inputs, RGB nodes."""
    seen = seen or set(); out = []; kinds = set()
    for l in sock.links:
        n = l.from_node
        if n.name in seen: continue
        seen.add(n.name)
        t = n.bl_idname
        if t == 'ShaderNodeValToRGB':
            out += [tuple(e.color[:3]) for e in n.color_ramp.elements]
        elif t == 'ShaderNodeTexBrick':
            kinds.add('brick'); out += [tuple(n.inputs['Color1'].default_value[:3]), tuple(n.inputs['Color2'].default_value[:3])]
        elif t == 'ShaderNodeRGB':
            out.append(tuple(n.outputs[0].default_value[:3]))
        if t in ('ShaderNodeTexWave',): kinds.add('wave')
        if t in ('ShaderNodeTexNoise',): kinds.add('noise')
        if t == 'ShaderNodeTexVoronoi': kinds.add('voronoi')
        for i in n.inputs:
            if i.is_linked:
                c, k = _upstream_colors(nt, i, seen); out += c; kinds |= k
            elif i.type == 'RGBA' and t in ('ShaderNodeMix', 'ShaderNodeMixRGB') and not i.is_linked:
                out.append(tuple(i.default_value[:3]))
    return out, kinds

def flatten():
    """Every node material becomes a plain Principled colour the glTF exporter understands."""
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        nt = m.node_tree; b = next((n for n in nt.nodes if n.bl_idname == 'ShaderNodeBsdfPrincipled'), None)
        if not b: continue
        bc = b.inputs['Base Color']; tag = ''
        if bc.is_linked:
            cols, kinds = _upstream_colors(nt, bc)
            if cols:
                c = [sum(x[i] for x in cols) / len(cols) for i in range(3)]
                bc.default_value = (*c, 1)
            for l in list(bc.links): nt.links.remove(l)
            tag = 'brick' if 'brick' in kinds else 'grain' if ('wave' in kinds or 'noise' in kinds) else 'tex'
        for name in ('Normal', 'Roughness', 'Metallic', 'Alpha', 'Emission Color'):
            s = b.inputs.get(name)
            if s and s.is_linked:
                for l in list(s.links): nt.links.remove(l)
        low = m.name.lower()
        kind = ('planks' if low.startswith(('f_oak', 'f_wal', 'f_')) and 'brick' in tag and ('oak' in low or 'wal' in low or 'plank' in low)
                else 'tiles' if 'brick' in tag and (low.startswith('f_') or 'tile' in low or 'marble' in low)
                else 'brick' if 'brick' in low
                else 'wood' if any(w in low for w in ('wood', 'oak', 'walnut', 'cherry', 'maple', 'teak', 'desktop'))
                else 'fabric' if any(w in low for w in ('fab', 'carpet', 'rug', 'velvet', 'wool', 'linen'))
                else 'leather' if 'leather' in low
                else 'marble' if 'marble' in low or 'stone' in low
                else '')
        if kind and not m.name.startswith(kind + ':'): m.name = kind + ':' + m.name
        if b.inputs['Alpha'].default_value < 0.99:
            try: m.surface_render_method = 'BLENDED'
            except Exception: m.blend_method = 'BLEND'

def export(path):
    flatten()
    # rounded edges: one bevel segment is enough at game distance and keeps the files small
    for o in bpy.data.objects:
        for md in getattr(o, 'modifiers', []):
            if md.type == 'BEVEL': md.segments = 1
            if md.type == 'SUBSURF': md.levels = min(md.levels, 1)
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.data.objects:
        if o.type in ('MESH', 'EMPTY', 'FONT'): o.select_set(True)
    # text objects become meshes so the exporter keeps them
    for o in [o for o in bpy.data.objects if o.type == 'FONT']:
        bpy.context.view_layer.objects.active = o
        try: bpy.ops.object.convert(target='MESH')
        except Exception: pass
    glb = path[:-5] + '.glb'
    bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                              export_cameras=False, export_normals=True, export_texcoords=False, export_lights=False, export_extras=False)
    print('wrote', glb, os.path.getsize(glb) // 1024, 'KB', flush=True)

def fresh():
    sc = common.reset(); common._mats.clear(); SC.GLASS = None; catmats.reset_cache(); return sc

def export_catalog():
    fresh(); n = 0
    for k, (b, kw, mode) in CAT.ITEMS.items():
        faces = (mode == 'face' or (isinstance(mode, tuple) and mode and mode[0] == 'face'))
        if faces:
            for r in CAT.FOUR:
                g = SC.group(SC.PROPS[b](face=r, **kw), 0, 0, 0); g.name = f'{k}_{r}'; n += 1
        else:
            g = SC.group(SC.PROPS[b](**kw), 0, 0, 0); g.name = k; n += 1
    print('catalog pieces', n, flush=True)
    export(os.path.join(OUT, 'catalog.json'))

def export_scene(fn):
    S = fn()
    if S.id == 'street': return
    fresh()
    shell = bpy.data.objects.new('shell', None); common.link(shell)
    before = set(bpy.data.objects)
    if isinstance(S, SC.Home): SC.home_shell(S)
    elif not S.exterior: SC.room_shell(S)
    if S.id == 'office_penthouse': SC.penthouse_shell(S)
    for d in S.decor: SC.group(SC.PROPS[d['kind']](**d['kw']), d['x'], d['y'], d['rot'])
    for o in set(bpy.data.objects) - before - {shell}:
        if o.parent is None: o.parent = shell
    for p in S.props:
        g = SC.group(SC.PROPS[p['kind']](**p['kw']), p['x'], p['y'], p['rot']); g.name = 'p:' + p['id']
    export(os.path.join(OUT, S.id + '.json'))

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    if not ONLY or 'catalog' in ONLY: export_catalog()
    for fn in SC.SCENES:
        if ONLY and fn.__name__ not in ONLY: continue
        export_scene(fn)
