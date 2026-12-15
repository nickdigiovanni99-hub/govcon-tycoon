# Reads the CC0 MakeHuman data (as packaged by ara3d-data on npm) and builds bodies with numpy.
# Pack format: 'MHP1' + uint32 header length + JSON {meta, arrays[{name,type,offset,length}]} + binary blob.
import gzip, json, struct, os
import numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mh', 'assets')
DT = {'Float32Array': np.float32, 'Uint32Array': np.uint32, 'Uint16Array': np.uint16, 'Int16Array': np.int16, 'Uint8Array': np.uint8}

def read_pack(path):
    b = open(path, 'rb').read()
    if b[:2] == b'\x1f\x8b': b = gzip.decompress(b)
    assert b[:4] == b'MHP1'
    n = struct.unpack('<I', b[4:8])[0]
    h = json.loads(b[8:8 + n]); blob = b[8 + n:]
    arrays = {a['name']: np.frombuffer(blob, DT[a['type']], a['length'], a['offset']) for a in h['arrays']}
    return h['meta'], arrays

CATALOG = json.load(open(os.path.join(ROOT, 'catalog.json')))
def cat(kind, id): return next(x for x in CATALOG[kind] if x['id'] == id)

class Base:
    def __init__(self):
        m, a = read_pack(os.path.join(ROOT, 'base.pack'))
        self.meta = m
        self.v0 = a['positions'].reshape(-1, 3).astype(np.float64)
        self.faces = a['faceVerts'].reshape(-1, 4)
        self.faceuv = a['faceUVs'].reshape(-1, 4)
        self.uvs = a['uvs'].reshape(-1, 2)
        self.wOff, self.wBone, self.wVal = a['wOff'], a['wBone'], a['wVal']
        self.bones = m['bones']; self.joints = m['joints']
        tm, ta = read_pack(os.path.join(ROOT, 'targets.pack'))
        self.tmeta = tm['targets']
        idx = ta['idx']
        x = (ta['xlo'].astype(np.uint16) | (ta['xhi'].astype(np.uint16) << 8)).view(np.int16)
        y = (ta['ylo'].astype(np.uint16) | (ta['yhi'].astype(np.uint16) << 8)).view(np.int16)
        z = (ta['zlo'].astype(np.uint16) | (ta['zhi'].astype(np.uint16) << 8)).view(np.int16)
        self.t_idx, self.t_xyz = idx, np.stack([x, y, z], 1).astype(np.float32)

    def target(self, name):
        s, n, sc = self.tmeta[name]
        return np.cumsum(self.t_idx[s:s + n].astype(np.int64)), np.cumsum(self.t_xyz[s:s + n].astype(np.float64), 0) * sc  # indices and offsets are delta-coded

    def compose(self, gender=0.5, age=0.5, muscle=0.5, weight=0.5, height=0.5, proportions=0.5, race=(1/3, 1/3, 1/3), extra=None):
        """Weights follow MakeHuman's macro modifiers (apps/human.py)."""
        g = {'male': gender, 'female': 1 - gender}
        if age < 0.5:
            young = max(0.0, (age - 0.1875) * 3.2); a = {'child': max(0.0, min(1.0, 5.333 * age) - young), 'young': young, 'old': 0.0}
        else:
            old = max(0.0, age * 2 - 1); a = {'child': 0.0, 'young': 1 - old, 'old': old}
        def tri(v, lo, mid, hi):
            mx = max(0.0, v * 2 - 1); mn = max(0.0, 1 - v * 2); return {hi: mx, lo: mn, mid: 1 - (mx + mn)}
        mu = tri(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle')
        we = tri(weight, 'minweight', 'averageweight', 'maxweight')
        hmx = max(0.0, height * 2 - 1); hmn = max(0.0, 1 - height * 2)
        pid = max(0.0, proportions * 2 - 1); pun = max(0.0, 1 - proportions * 2)
        rc = dict(zip(('african', 'asian', 'caucasian'), race))
        v = self.v0.copy()
        def add(name, w):
            if w <= 1e-4 or name not in self.tmeta: return
            i, d = self.target(name); np.add.at(v, i, d * w)
        for gk, gv in g.items():
            for ak, av in a.items():
                for r, rv in rc.items(): add(f'macrodetails/{r}-{gk}-{ak}', gv * av * rv)
                for mk, mv in mu.items():
                    for wk, wv in we.items():
                        base = gv * av * mv * wv
                        add(f'macrodetails/universal-{gk}-{ak}-{mk}-{wk}', base)
                        add(f'macrodetails/height/{gk}-{ak}-{mk}-{wk}-maxheight', base * hmx)
                        add(f'macrodetails/height/{gk}-{ak}-{mk}-{wk}-minheight', base * hmn)
                        add(f'macrodetails/proportions/{gk}-{ak}-{mk}-{wk}-idealproportions', base * pid)
                        add(f'macrodetails/proportions/{gk}-{ak}-{mk}-{wk}-uncommonproportions', base * pun)
        for name, w in (extra or {}).items(): add(name, w)
        return v

    def joint(self, v, key): return v[self.joints[key]].mean(0)

class Proxy:
    def __init__(self, path):
        m, a = read_pack(path)
        self.meta = m
        self.refs = a['refs'].reshape(-1, 3).astype(np.int64)
        self.w = a['weights'].reshape(-1, 3).astype(np.float64)
        self.off = a['offsets'].reshape(-1, 3).astype(np.float64)
        fs = a["faceSizes"].astype(np.int64); fv = a['faceVerts']; fu = a['faceUVs']
        self.faces, self.faceuv, k = [], [], 0
        for n in fs: self.faces.append(fv[k:k + n].tolist()); self.faceuv.append(fu[k:k + n].tolist()); k += n
        self.uvs = a['uvs'].reshape(-1, 2)
        self.delete = a.get('deleteVerts', np.zeros(0, np.uint32))
    def fit(self, v):
        sc = np.ones(3)
        for ax, t in enumerate(self.meta.get('scale') or []):
            if t: i1, i2, den = t; sc[ax] = abs(v[i1][ax] - v[i2][ax]) / den
        return (v[self.refs] * self.w[..., None]).sum(1) + self.off * sc
