# Splits each outfit texture into up to 3 colour regions (k-means in Lab) so players can recolour
# each part. Writes an ID texture per outfit and the original colours as defaults.
import json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mhlib
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
def lab(rgb):
    c = rgb / 255.0; c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.9505, 1.0, 1.089])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
def uv_mask(P, size):
    from PIL import ImageDraw
    m = Image.new('L', (size, size), 0); d = ImageDraw.Draw(m)
    for fu in P.faceuv:
        pts = [(float(P.uvs[i][0]) * size, (1 - float(P.uvs[i][1])) * size) for i in fu]
        d.polygon(pts, fill=255)
    return np.asarray(m) > 0
meta = {}
for o in mhlib.CATALOG['outfits'] + mhlib.CATALOG['shoes']:
    tex = os.path.join(mhlib.ROOT, 'textures', o['material']['diffuse'])
    im = Image.open(tex).convert('RGB'); S = 256
    px = np.asarray(im.resize((S, S), Image.BILINEAR)).astype(np.float64)
    P = mhlib.Proxy(os.path.join(mhlib.ROOT, o['file']))
    mask = uv_mask(P, S)
    L = lab(px); pts = L[mask]
    k = 3 if o in mhlib.CATALOG['outfits'] else 1
    rng = np.random.default_rng(1)
    C = pts[rng.choice(len(pts), k, replace=False)]
    for _ in range(25):
        lbl = ((pts[:, None] - C[None]) ** 2).sum(-1).argmin(1)
        C = np.array([pts[lbl == j].mean(0) if (lbl == j).any() else C[j] for j in range(k)])
    lbl = ((L[..., None, :] - C[None, None]) ** 2).sum(-1).argmin(-1)
    # merge clusters that are nearly the same colour, order by area (largest first)
    area = [(lbl[mask] == j).sum() for j in range(k)]
    order = list(np.argsort(area)[::-1])
    groups = []
    for j in order:
        if area[j] < 0.03 * mask.sum(): continue
        for g in groups:
            if np.linalg.norm(C[j] - C[g[0]]) < 14: g.append(j); break
        else: groups.append([j])
    remap = {}
    for gi, g in enumerate(groups):
        for j in g: remap[j] = gi
    for j in range(k):
        if j not in remap: remap[j] = int(np.argmin([np.linalg.norm(C[j] - C[g[0]]) for g in groups]))
    reg = np.vectorize(remap.get)(lbl)
    cols = []
    for gi in range(len(groups)):
        sel = mask & (reg == gi); cols.append('#%02x%02x%02x' % tuple(int(x) for x in np.median(px[sel], 0)))
    full = Image.fromarray(reg.astype(np.uint8)).resize(im.size, Image.NEAREST)
    full.save(os.path.join(OUT, o['id'] + '.png'))
    meta[o['id']] = {'regions': len(groups), 'colors': cols, 'name': o['name']}
    print(o['id'], len(groups), cols)
json.dump(meta, open(os.path.join(OUT, 'outfits.json'), 'w'), indent=1)
