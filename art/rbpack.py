# Packs art/rbpeople.py renders into assets/rb2: per subject (person or outfit donor) and clip, one cropped webp strip
# (se frames, then ne frames) plus its mask strip (head mask for people, skin mask for outfit donors), a portrait,
# and assets/rb2/rb.json with every subject's clips, frame counts, durations and crop rectangles.
# Run: python3 rbpack.py /tmp/rbout ../assets/rb2 /tmp/rbparts
import sys, os, json
import numpy as np
from PIL import Image
SRC, DST = sys.argv[1], sys.argv[2]
PARTS = sys.argv[3] if len(sys.argv) > 3 else None   # rbparts.py output: skin colours
def skin_of(kind, name):
    try: return json.load(open(os.path.join(PARTS, kind + '_' + name + '.json')))['skin']
    except Exception: return None
FW, FH = 176, 344
PW, PH = 300, 600
os.makedirs(DST, exist_ok=True)
people, outfits = [], {}
for d in sorted(os.listdir(SRC)):
    sub = os.path.join(SRC, d); mf = os.path.join(sub, 'meta.json')
    if not os.path.isdir(sub) or not os.path.exists(mf): continue
    meta = json.load(open(mf)); donor = d.startswith('o_'); name = d[2:] if donor else d
    out = os.path.join(DST, d); os.makedirs(out, exist_ok=True)
    clips = {}
    for clip, cm in meta['clips'].items():
        col = np.asarray(Image.open(os.path.join(sub, clip + '.png')).convert('RGBA')); msk = np.asarray(Image.open(os.path.join(sub, clip + '_m.png')).convert('L'))
        n2 = col.shape[1] // FW
        # one crop rectangle for every frame of the clip (both directions), with a 2 px margin
        al = col[:, :, 3] > 8
        rows = np.where(al.any(1))[0]; cols_any = np.zeros(FW, bool)
        for k in range(n2): cols_any |= al[:, k * FW:(k + 1) * FW].any(0)
        cs = np.where(cols_any)[0]
        if not len(rows) or not len(cs): continue
        y0, y1 = max(0, rows[0] - 2), min(FH, rows[-1] + 3); x0, x1 = max(0, cs[0] - 2), min(FW, cs[-1] + 3)
        w, h = x1 - x0, y1 - y0
        strip = np.zeros((h, w * n2, 4), np.uint8); mstrip = np.zeros((h, w * n2), np.uint8)
        for k in range(n2):
            strip[:, k * w:(k + 1) * w] = col[y0:y1, k * FW + x0:k * FW + x1]
            mstrip[:, k * w:(k + 1) * w] = msk[y0:y1, k * FW + x0:k * FW + x1]
        Image.fromarray(strip).save(os.path.join(out, clip + '.webp'), 'WEBP', quality=72, method=6)
        m = Image.fromarray(mstrip)
        m.save(os.path.join(out, clip + '_m.webp'), 'WEBP', quality=60, method=6)
        clips[clip] = {'n': cm['n'], 'dur': cm['dur'], 'speed': cm.get('speed', 0), 'crop': [int(x0), int(y0), int(w), int(h)]}
    pc = Image.open(os.path.join(sub, 'portrait.png')).convert('RGBA'); pc.save(os.path.join(out, 'portrait.webp'), 'WEBP', quality=86, method=5)
    Image.open(os.path.join(sub, 'portrait_m.png')).convert('L').save(os.path.join(out, 'portrait_m.webp'), 'WEBP', quality=70, method=5)
    a = np.asarray(pc)[:, :, 3]; rows = np.where(a.max(1) > 40)[0]; top = int(rows[0]) if len(rows) else 50
    e = {'id': name, 'g': meta['g'], 'clips': clips, 'top': top, 'skin': skin_of('body' if donor else 'head', name)}
    if donor: outfits[name] = e
    else: e['biz'] = name.startswith('Business'); people.append(e)
json.dump({'fw': FW, 'fh': FH, 'list': people, 'outfits': outfits}, open(os.path.join(DST, 'rb.json'), 'w'), separators=(',', ':'))
tot = 0
for r, ds, fs in os.walk(DST):
    for f in fs: tot += os.path.getsize(os.path.join(r, f))
print(len(people), 'people', len(outfits), 'outfits', tot // 1024, 'KB')
