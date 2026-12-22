"""Download CC0 surface scans from Poly Haven and pack them for the 3D city (assets/pbr).

  python3 art/pbr.py [--out assets/pbr]

Each set becomes <name>_c.webp (colour), <name>_n.webp (OpenGL normal) and <name>_r.webp (ambient occlusion,
roughness, metalness in R, G, B). Colours are evened out (large blotches would repeat visibly on a street) and moved
to a target average, so the weathering shaders (src/ui/c3/weathering.ts) keep working from the tone they were tuned to.
Needs Pillow and network access to api.polyhaven.com and dl.polyhaven.org.
"""
import argparse, io, json, os, urllib.request
from PIL import Image, ImageChops, ImageFilter, ImageStat

# name: (Poly Haven id, target average colour, keep = how much of the large-scale variation survives, saturation)
SETS = {
    'asphalt': ('asphalt_04', (76, 78, 82), 0.25, 0.6),
    'walk': ('concrete_pavement', (170, 165, 155), 0.6, 0.7),
    'paver': ('herringbone_pavement', (138, 80, 64), 0.7, 0.6),
    'brick': ('factory_brick', (128, 128, 128), 0.5, 0.35),   # neutral grey: multiplied over each facade's own colour
    'bark': ('bark_brown_02', (112, 100, 86), 0.5, 0.45),
}


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'asset-fetch/1.0'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def image(url):
    return Image.open(io.BytesIO(get(url))).convert('RGB')


def even(im, target, keep, sat):
    """Flatten slow colour drift (wrapping, so the tile still repeats), then shift the average to `target`."""
    grey = im.convert('L').convert('RGB')
    im = Image.blend(grey, im, sat)
    w, h = im.size
    wrap = Image.new('RGB', (w * 2, h * 2))
    for x in (-w // 2, w // 2, w * 3 // 2):
        for y in (-h // 2, h // 2, h * 3 // 2):
            wrap.paste(im, (x, y))
    slow = wrap.filter(ImageFilter.GaussianBlur(w / 12)).crop((w // 2, h // 2, w // 2 + w, h // 2 + h))
    mean = tuple(int(v) for v in ImageStat.Stat(im).mean)
    flat = Image.blend(slow, Image.new('RGB', (w, h), mean), keep)  # what to take away
    detail = ImageChops.subtract(im, flat, 1, 128)
    base = Image.new('RGB', (w, h), target)
    return ImageChops.add(detail, base, 1, -128)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default='assets/pbr')
    out = ap.parse_args().out
    os.makedirs(out, exist_ok=True)
    for name, (pid, target, keep, sat) in SETS.items():
        files = json.loads(get('https://api.polyhaven.com/files/' + pid))
        url = lambda k: files[k]['1k']['jpg']['url']
        even(image(url('Diffuse')), target, keep, sat).save(f'{out}/{name}_c.webp', quality=88, method=6)
        image(url('nor_gl')).save(f'{out}/{name}_n.webp', quality=90, method=6)
        image(url('arm')).resize((512, 512), Image.LANCZOS).save(f'{out}/{name}_r.webp', quality=82, method=6)
        print(name, pid)


if __name__ == '__main__':
    main()
