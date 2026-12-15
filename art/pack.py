# Packs shade+ID renders into compact sheets: R = shading, G = part id * 20, A = alpha.
import sys, os, json, numpy as np
from PIL import Image
SRC, DST = sys.argv[1], sys.argv[2]
os.makedirs(DST, exist_ok=True)
meta = json.load(open(f'{SRC}/meta.json'))
def frame(prefix):
    s = np.asarray(Image.open(prefix + '_shade.png').convert('RGBA'))
    i = np.asarray(Image.open(prefix + '_id.png').convert('RGBA'))
    ids = np.rint(i[..., 0] / 20).astype(np.int32); ids[i[..., 3] < 128] = 0
    # pixels with coverage but no id (anti-aliased rims): borrow the nearest id
    need = (s[..., 3] > 0) & (ids == 0)
    for _ in range(3):
        if not need.any(): break
        pad = np.pad(ids, 1)
        cand = np.stack([pad[1:-1, :-2], pad[1:-1, 2:], pad[:-2, 1:-1], pad[2:, 1:-1]]).max(0)
        ids = np.where(need, cand, ids); need = (s[..., 3] > 0) & (ids == 0)
    lum = s[..., :3].astype(np.float32).mean(-1)
    out = np.zeros(s.shape, np.uint8)
    out[..., 0] = np.clip(lum, 0, 255).astype(np.uint8); out[..., 1] = (ids * 20).astype(np.uint8); out[..., 3] = s[..., 3]
    out[out[..., 3] == 0] = 0
    return out
tags = sorted({f.rsplit('_se_', 1)[0] for f in os.listdir(SRC) if '_se_00_shade' in f and '_portrait' not in f})
n = len(meta['frames'])
for t in tags:
    fr = [frame(f'{SRC}/{t}_{d}_{k:02d}') for d in ('se', 'ne') for k in range(n)]
    Image.fromarray(np.concatenate(fr, 1), 'RGBA').save(f'{DST}/{t}.webp', lossless=True, method=6)
    Image.fromarray(frame(f'{SRC}/{t}_portrait_se_00'), 'RGBA').save(f'{DST}/{t}_p.webp', lossless=True, method=6)
json.dump({**meta, 'tags': tags}, open(f'{DST}/meta.json', 'w'))
print(len(tags), 'sheets')
