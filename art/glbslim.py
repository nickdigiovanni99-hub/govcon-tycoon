# Shrinks the animation data in a GLB (used for the Rocketbox clip packs): drops scale tracks, translation tracks other
# than the hips, and tracks that never move; keeps every `step`-th key (fingers and toes every 2*step-th); stores
# rotations as normalized int16 (allowed by core glTF 2.0 for animation outputs). Times stay float.
import json, struct, re
import numpy as np

CT = {5126: np.float32, 5122: np.int16, 5123: np.uint16, 5121: np.uint8, 5120: np.int8, 5125: np.uint32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def read_glb(b):
    L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L])
    o = 20 + L; BL = struct.unpack('<I', b[o:o + 4])[0]; bin_ = b[o + 8:o + 8 + BL]
    return j, bin_

def acc_data(j, bin_, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]
    n = NC[a['type']]; dt = CT[a['componentType']]
    off = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    arr = np.frombuffer(bin_, dt, a['count'] * n, off).reshape(a['count'], n).astype(np.float64)
    if a.get('normalized'): arr = arr / np.iinfo(dt).max
    return arr

def slim(path, out, step=2, keep_trans=('Pelvis',), slow=('Finger', 'Toe'), eps=1e-4, drop=r'^Bip01 [LRM][A-Z]'):
    j, bin_ = read_glb(open(path, 'rb').read())
    nodes = j['nodes']
    blobs = []; views = []; accs = []
    def add(arr, comp, typ, normalized=False, minmax=False):
        nonlocal blobs
        data = arr.astype(CT[comp]).tobytes()
        off = sum(len(x) for x in blobs); pad = (-off) % 4
        if pad: blobs.append(b'\0' * pad); off += pad
        blobs.append(data)
        views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(data)})
        a = {'bufferView': len(views) - 1, 'componentType': comp, 'count': len(arr), 'type': typ}
        if normalized: a['normalized'] = True
        if minmax: a['min'] = [float(arr.min())]; a['max'] = [float(arr.max())]
        accs.append(a); return len(accs) - 1
    # keep the non-animation accessors (skeleton nodes have none; meshes would): only animation packs are supported
    anims = []; tcache = {}
    for an in j['animations']:
        ch2, sm2 = [], []
        for ch in an['channels']:
            s = an['samplers'][ch['sampler']]; tgt = ch['target']; name = nodes[tgt['node']].get('name', '')
            if tgt['path'] == 'scale' or (drop and re.match(drop, name)): continue
            if tgt['path'] == 'translation' and not any(k in name for k in keep_trans): continue
            t = acc_data(j, bin_, s['input'])[:, 0]; v = acc_data(j, bin_, s['output'])
            if len(v) > 1 and np.abs(v - v[0]).max() < eps and tgt['path'] == 'rotation' and not name.startswith('Bip01 Pelvis'):
                # a bone that never moves in this clip: one key holds it
                t = t[:1]; v = v[:1]
            else:
                st = step * (2 if any(k in name for k in slow) else 1)
                idx = list(range(0, len(t), st))
                if idx[-1] != len(t) - 1: idx.append(len(t) - 1)
                t = t[idx]; v = v[idx]
            tb = t.astype(np.float32); key = tb.tobytes()
            ti = tcache.get(key)
            if ti is None: ti = tcache[key] = add(tb, 5126, 'SCALAR', minmax=True)
            if tgt['path'] == 'rotation':
                v = v / np.linalg.norm(v, axis=1, keepdims=True)
                vi = add(np.round(v * 32767), 5122, 'VEC4', normalized=True)
            else: vi = add(v.astype(np.float32), 5126, NC_INV[v.shape[1]])
            sm2.append({'input': ti, 'output': vi, 'interpolation': 'LINEAR'})
            ch2.append({'sampler': len(sm2) - 1, 'target': tgt})
        anims.append({'name': an['name'], 'channels': ch2, 'samplers': sm2})
    j2 = {k: v for k, v in j.items() if k not in ('animations', 'accessors', 'bufferViews', 'buffers')}
    j2['animations'] = anims; j2['accessors'] = accs; j2['bufferViews'] = views
    binb = b''.join(blobs); binb += b'\0' * ((-len(binb)) % 4)
    j2['buffers'] = [{'byteLength': len(binb)}]
    for s in j2.get('skins', []): s.pop('inverseBindMatrices', None)
    js = json.dumps(j2, separators=(',', ':')).encode(); js += b' ' * ((-len(js)) % 4)
    total = 12 + 8 + len(js) + 8 + len(binb)
    glb = struct.pack('<III', 0x46546C67, 2, total) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(binb), 0x004E4942) + binb
    open(out, 'wb').write(glb)
    return len(glb)

NC_INV = {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4'}

if __name__ == '__main__':
    import sys
    print(slim(sys.argv[1], sys.argv[2]) // 1024, 'KB')
