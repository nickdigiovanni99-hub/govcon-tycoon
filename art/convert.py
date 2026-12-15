# Converts Blender scene renders to webp for the game, and writes the title image.
import json, os, sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
import shutil; shutil.rmtree(dst, ignore_errors=True); os.makedirs(dst, exist_ok=True)
d = json.load(open(f'{src}/scenes.json'))
for sid, s in d.items():
    Image.open(f"{src}/{s['img']}.png").save(f"{dst}/{s['img']}.webp", 'WEBP', quality=88, method=4)
    # pack props into one shelf atlas per scene
    ims = [(p, Image.open(f"{src}/{p['img']}.png").convert('RGBA')) for p in s['props']]
    W = 2048; x = y = row = 0
    for p, im in sorted(ims, key=lambda t: -t[1].height):
        if x + im.width > W: x = 0; y += row + 2; row = 0
        p['a'] = [x, y, im.width, im.height]; x += im.width + 2; row = max(row, im.height)
    atlas = Image.new('RGBA', (W, y + row))
    for p, im in ims: atlas.paste(im, tuple(p['a'][:2]))
    atlas.save(f"{dst}/{sid}__atlas.webp", 'WEBP', quality=90, method=4)
    s['atlas'] = f'{sid}__atlas'
json.dump(d, open(f'{dst}/scenes.json', 'w'), separators=(',', ':'))
if 'street' in d:
    s = d['street']; im = Image.open(f'{src}/street.png').convert('RGBA')
    for p in sorted(s['props'], key=lambda p: (p['foot'][0] + p['foot'][2]) - (p['foot'][1] + p['foot'][3])):
        im.alpha_composite(Image.open(f"{src}/{p['img']}.png").convert('RGBA'), tuple(p['px']))
    w, h = im.size
    im.convert('RGB').crop((0, int(h * 0.18), w, int(h * 0.82))).resize((1800, int(1800 * (h * 0.64) / w))).save(f'{dst}/title.webp', 'WEBP', quality=82)
print('ok', sum(os.path.getsize(f'{dst}/{f}') for f in os.listdir(dst)) // 1024, 'KB')
