# Packs the build-mode catalog sprites into a few big atlas pages for the game:
# assets/catalog/catalog__atlas<i>.webp + catalog.json ({sprite: {a: [x, y, w, h], off, foot, i: page}}).
# Usage: python3 art/catpack.py <dst> <src dir> [<src dir> ...]   (each src has catalog.json + the PNGs)
import json, os, sys
from PIL import Image
dst, srcs = sys.argv[1], sys.argv[2:]
os.makedirs(dst, exist_ok=True)
meta = {}
for src in srcs:
    for k, v in json.load(open(f'{src}/catalog.json'))['items'].items(): meta[k] = dict(v, src=src)
# trim transparent margins so the atlas stays small; shift the offsets to match
trimmed = []
for k, v in meta.items():
    im = Image.open(f"{v['src']}/{v['img']}.png").convert('RGBA')
    bb = im.getbbox() or (0, 0, 1, 1)
    trimmed.append((k, im.crop(bb), bb))
W, H, PAD = 4096, 4096, 2
pages = [[]]; out = {}; x = y = row = 0
for k, im, bb in sorted(trimmed, key=lambda t: (-t[1].height, t[0])):
    if x + im.width > W: x = 0; y += row + PAD; row = 0
    if y + im.height > H: pages.append([]); x = y = row = 0
    v = meta[k]; i = len(pages) - 1
    out[k] = dict(a=[x, y, im.width, im.height], off=[round(v['off'][0] + bb[0], 1), round(v['off'][1] + bb[1], 1)], foot=v['foot'], i=i)
    pages[-1].append((k, im)); x += im.width + PAD; row = max(row, im.height)
for f in os.listdir(dst):
    if f.startswith('catalog__atlas'): os.remove(f'{dst}/{f}')
total = 0
for i, pg in enumerate(pages):
    h = max(out[k]['a'][1] + out[k]['a'][3] for k, _ in pg)
    atlas = Image.new('RGBA', (W, h))
    for k, im in pg: atlas.paste(im, tuple(out[k]['a'][:2]))
    atlas.save(f'{dst}/catalog__atlas{i}.webp', 'WEBP', quality=86, method=6)
    total += os.path.getsize(f'{dst}/catalog__atlas{i}.webp')
    print('page', i, atlas.size, os.path.getsize(f'{dst}/catalog__atlas{i}.webp') // 1024, 'KB')
json.dump(out, open(f'{dst}/catalog.json', 'w'), separators=(',', ':'))
print('atlas pages', len(pages), total // 1024, 'KB', len(out), 'sprites')
