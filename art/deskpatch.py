# Office backgrounds that fill up as you hire: a bare background (no workstations, no their shadows) plus,
# per workstation, a patch of the full background holding that desk's shadow. The game draws the bare floor
# and then the patches for the desks you have people for.
# Usage: python3 art/deskpatch.py <bare-dir> <assets/scenes>
import sys, json, re
import numpy as np
from PIL import Image, ImageFilter
bare_dir, sc_dir = sys.argv[1], sys.argv[2]
meta = json.load(open(f'{sc_dir}/scenes.json'))
for sid in ['office_cowork', 'office_suite', 'office_floor', 'office_hq']:
    d = meta[sid]
    try: bare = Image.open(f'{bare_dir}/{sid}_bare.png').convert('RGBA')
    except FileNotFoundError: print('skip', sid); continue
    full = Image.open(f'{sc_dir}/{d["img"]}.webp').convert('RGBA')
    A = np.asarray(full).astype(np.int16); Bn = np.asarray(bare).astype(np.int16)
    diff = np.abs(A - Bn).max(axis=2) > 14
    m = Image.fromarray((diff * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(3))
    mask = np.asarray(m) > 0
    P = d['proj']
    def proj(x, y, z=0): return (P[0][0]*x + P[0][1]*y + P[0][2]*z + P[0][3], P[1][0]*x + P[1][1]*y + P[1][2]*z + P[1][3])
    desks = {}
    for p in d['props']:
        mt = re.fullmatch(r'(ws|ch)(\d+)', p['id'])
        if not mt: continue
        i = int(mt.group(2)); f = p['foot']
        pts = [proj(x, y) for x in (f[0], f[2]) for y in (f[1], f[3])]
        desks.setdefault(i, []).extend(pts)
    H, W = mask.shape; yy, xx = np.mgrid[0:H, 0:W]
    best = np.full((H, W), 1e9); owner = np.full((H, W), -1)
    for i, pts in desks.items():
        xs = [q[0] for q in pts]; ys = [q[1] for q in pts]
        x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        dx = np.maximum(0, np.maximum(x0 - xx, xx - x1)); dy = np.maximum(0, np.maximum(y0 - yy, yy - y1))
        dist = np.hypot(dx, dy); upd = dist < best; best[upd] = dist[upd]; owner[upd] = i
    owner[~mask] = -1; owner[best > 220] = -1
    patches = []; tiles = []
    for i in sorted(desks):
        sel = owner == i
        if not sel.any(): continue
        R = 10
        ys, xs = np.where(sel); x0, x1, y0, y1 = max(0, xs.min() - R), min(W, xs.max() + 1 + R), max(0, ys.min() - R), min(H, ys.max() + 1 + R)
        soft = np.asarray(Image.fromarray((sel[y0:y1, x0:x1] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(R / 2))).astype(np.float32) / 255
        crop = A[y0:y1, x0:x1].astype(np.uint8).copy(); crop[..., 3] = (crop[..., 3] * soft).astype(np.uint8)
        tiles.append((i, int(x0), int(y0), Image.fromarray(crop, 'RGBA')))
    # pack into one atlas row-wise
    W2 = 2048; x = y = rowh = 0; rects = []
    for i, px, py, im in tiles:
        if x + im.width > W2: x = 0; y += rowh + 2; rowh = 0
        rects.append((i, px, py, x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
    atlas = Image.new('RGBA', (W2, max(1, y + rowh)))
    for i, px, py, ax, ay, im in rects: atlas.paste(im, (ax, ay))
    atlas.save(f'{sc_dir}/{sid}__shadows.webp', quality=88)
    bare.save(f'{sc_dir}/{sid}_bare.webp', quality=88)
    d['bare'] = f'{sid}_bare'; d['shadows'] = f'{sid}__shadows'
    d['shadowRects'] = [dict(i=i, px=[px, py], a=[ax, ay, im.width, im.height]) for i, px, py, ax, ay, im in rects]
    print(sid, len(rects), 'patches, mask px', int(mask.sum()))
json.dump(meta, open(f'{sc_dir}/scenes.json', 'w'))
