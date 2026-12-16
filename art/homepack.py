# Packs the home backgrounds (art/scenes.py homes, rendered with --only home_...) into ONE webp sheet, to keep the
# published file count down, and merges their scenes.json entries (img 'homes' + bg rect) into assets/scenes.
# usage: python3 art/homepack.py /tmp/homes_final assets/scenes
import json, sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
meta = json.load(open(f'{src}/scenes.json')); homes = {k: v for k, v in meta.items() if k.startswith('home_')}
ims = sorted(((k, Image.open(f'{src}/{k}.png').convert('RGBA')) for k in homes), key=lambda t: -t[1].height)
W = 4200; x = y = row = 0; at = {}
for k, im in ims:
    if x + im.width > W: x = 0; y += row + 2; row = 0
    at[k] = [x, y, im.width, im.height]; x += im.width + 2; row = max(row, im.height)
sheet = Image.new('RGBA', (W, y + row))
for k, im in ims: sheet.paste(im, tuple(at[k][:2]))
sheet.save(f'{dst}/homes.webp', 'WEBP', quality=86, method=6)
out = json.load(open(f'{dst}/scenes.json'))
for k, v in homes.items():
    v.update(img='homes', atlas='homes', bg=at[k], props=[]); out[k] = v
json.dump(out, open(f'{dst}/scenes.json', 'w'), separators=(',', ':'))
print('packed', at, sheet.size)
