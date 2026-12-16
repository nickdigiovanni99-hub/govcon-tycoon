# Packs art/rbpeople.py renders into assets/rb: one webp sheet per avatar plus rb.json.
import sys, os, json
import numpy as np
from PIL import Image
SRC, DST = sys.argv[1], sys.argv[2]
FW, PER, PW = 176, 14, 300
os.makedirs(DST, exist_ok=True)
out = []
for f in sorted(os.listdir(SRC)):
    if not f.endswith('.png') or f.startswith('_'): continue
    n = f[:-4]; js = os.path.join(SRC, n + '.json')
    if not os.path.exists(js): continue
    m = json.load(open(js)); im = Image.open(os.path.join(SRC, f)).convert('RGBA'); a = np.asarray(im)
    px = FW * PER * 2; al = a[:, px:px + PW, 3]
    rows = np.where(al.max(1) > 40)[0]; top = int(rows[0]) if len(rows) else 50
    im.save(os.path.join(DST, n + '.webp'), 'WEBP', quality=86, method=4)
    out.append({'id': n, 'g': m['g'], 'biz': n.startswith('Business'), 'stride': m['stride'], 'top': top})
json.dump({'list': out}, open(os.path.join(DST, 'rb.json'), 'w'))
print(len(out), 'avatars', sum(os.path.getsize(os.path.join(DST, x)) for x in os.listdir(DST)) // 1024, 'KB')
