"""Pack ez-tree's leaf cards (MIT) for the 3D city: assets/pbr/leaf_<name>.webp. Run after `npm install`.

Colour is spread under the transparent edge, so mipmaps do not pull a dark or white rim into the leaves."""
from PIL import Image, ImageFilter
SRC = 'node_modules/@dgreenheck/ez-tree/src/lib/assets/leaves/%s_color.png'
for name in ('oak', 'ash'):
    im = Image.open(SRC % name).convert('RGBA').resize((512, 512), Image.LANCZOS)
    a = im.getchannel('A')
    under = Image.new('RGB', im.size, (74, 104, 44))
    for r in (24, 8, 3):  # premultiplied blur, divided back: wide first, then tighter on top
        c = Image.composite(im.convert('RGB'), Image.new('RGB', im.size), a).filter(ImageFilter.GaussianBlur(r))
        m = a.filter(ImageFilter.GaussianBlur(r))
        px, mx, ux = c.load(), m.load(), under.load()
        for y in range(512):
            for x in range(512):
                if mx[x, y] > 24:
                    ux[x, y] = tuple(min(255, v * 255 // mx[x, y]) for v in px[x, y])
    out = Image.composite(im.convert('RGB'), under, a.point(lambda v: 255 if v > 200 else 0))
    out.putalpha(a)
    out.save(f'assets/pbr/leaf_{name}.webp', quality=88, method=6, exact=True)
