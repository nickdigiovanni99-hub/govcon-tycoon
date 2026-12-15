# Tints and composites rendered people sheets the way the game does, for checking.
import sys, json, numpy as np
from PIL import Image
D, body, outfit, hair, out = sys.argv[1:6]
meta = json.load(open(f'{D}/people.json'))
def hexc(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
cols = meta['outfits'][outfit]['colors']
PAL = {1: hexc('#c58c6a'), 2: hexc('#3a2618'), 3: hexc('#2a2420'), 8: hexc('#1b1b1d'), 9: hexc('#3a2618')}
for i, c in enumerate(cols): PAL[5 + i] = hexc(c)
def tint(path):
    a = np.asarray(Image.open(path).convert('RGBA')).astype(float)
    ids = np.rint(a[..., 1] / 20).astype(int); lum = a[..., 0] / 196.0
    o = np.zeros_like(a)
    for k, c in PAL.items():
        m = ids == k; o[m, :3] = np.clip(c[None] * lum[m, None], 0, 255)
    o[..., 3] = a[..., 3]
    return Image.fromarray(o.astype(np.uint8), 'RGBA')
b = tint(f'{D}/{body}__o_{outfit}.webp')
if hair != '-': b.alpha_composite(tint(f'{D}/{body}__h_{hair}.webp'))
bg = Image.new('RGBA', b.size, (226, 230, 236, 255)); bg.alpha_composite(b); bg.convert('RGB').save(out)
