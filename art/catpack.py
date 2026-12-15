# Packs the build-mode catalog sprites into one atlas for the game: assets/catalog/catalog__atlas.webp + catalog.json
import json, os, sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
meta = json.load(open(f'{src}/catalog.json'))['items']
ims = [(k, Image.open(f"{src}/{v['img']}.png").convert('RGBA')) for k, v in meta.items()]
# trim transparent margins so the atlas stays small; shift the offsets to match
out = {}
trimmed = []
for k, im in ims:
    bb = im.getbbox() or (0, 0, 1, 1)
    trimmed.append((k, im.crop(bb), bb))
W = 4096; x = y = row = 0
for k, im, bb in sorted(trimmed, key=lambda t: -t[1].height):
    if x + im.width > W: x = 0; y += row + 2; row = 0
    v = meta[k]; out[k] = dict(a=[x, y, im.width, im.height], off=[round(v['off'][0] + bb[0], 1), round(v['off'][1] + bb[1], 1)], foot=v['foot'])
    x += im.width + 2; row = max(row, im.height)
atlas = Image.new('RGBA', (W, y + row))
for k, im, bb in trimmed: atlas.paste(im, tuple(out[k]['a'][:2]))
atlas.save(f'{dst}/catalog__atlas.webp', 'WEBP', quality=88, method=4)
json.dump(out, open(f'{dst}/catalog.json', 'w'), separators=(',', ':'))
print('atlas', atlas.size, os.path.getsize(f'{dst}/catalog__atlas.webp') // 1024, 'KB', len(out), 'sprites')
