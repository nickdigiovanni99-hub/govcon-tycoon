# Tints rendered shade+ID frames the same way the game does, for checking the look.
import sys, json, numpy as np
from PIL import Image
D = sys.argv[1]; tag = sys.argv[2]; out = sys.argv[3]
meta = json.load(open(f'{D}/meta.json'))
PAL = {1: '#c99272', 2: '#3a2618', 3: '#1f2b44', 4: '#1a2438', 5: '#2b2e33', 6: '#b9a27c', 7: '#3d5677', 8: '#1b1b1d', 9: '#f2f1ec', 10: '#7a2230', 11: '#1a1a1a', 12: '#a8645a'}
if len(sys.argv) > 4: PAL.update(json.loads(sys.argv[4]))
def hexrgb(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
REF = 196.0
def tint(prefix):
    s = np.asarray(Image.open(prefix + '_shade.png').convert('RGBA')).astype(float)
    i = np.asarray(Image.open(prefix + '_id.png').convert('RGBA')).astype(float)
    ids = np.rint(i[..., 0] / 20).astype(int)
    out = np.zeros_like(s)
    lum = s[..., :3].mean(-1)
    for k, c in PAL.items():
        m = ids == k
        out[m, :3] = np.clip(hexrgb(c)[None] * (lum[m, None] / REF) ** 1.0, 0, 255)
    out[..., 3] = s[..., 3]
    return Image.fromarray(out.astype(np.uint8), 'RGBA')
frames = []
for d in ('se', 'ne'):
    for f in range(len(meta['frames'])):
        frames.append(tint(f'{D}/{tag}_{d}_{f:02d}'))
w, h = meta['w'], meta['h']
sheet = Image.new('RGBA', (w * 10, h * 2 + 600), (225, 230, 236, 255))
for k, im in enumerate(frames): sheet.alpha_composite(im, ((k % 10) * w, (k // 10) * h))
p = tint(f'{D}/{tag}_portrait_se_00')
sheet.alpha_composite(p, (0, h * 2 + 20))
sheet.save(out)
