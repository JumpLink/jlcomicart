#!/usr/bin/env python3
"""Cut the frontal furniture paintings into tiles for the catalogue.

Usage: furniture.py <folder with shelf.png cabinet.png frames.png wall.png wall-floor.png counter.png drawer.png easel.png>
A shelf becomes <name>-row (one compartment, repeats downwards), -top (cornice) and -bay (a compartment
without the side posts). The -n versions leave out the middle, for narrow screens.
"""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageOps

SRC = Path(sys.argv[1]); OUT = Path(__file__).resolve().parent.parent / 'public/place'
OUT.mkdir(parents=True, exist_ok=True)

def save(im, name, w, q=82):
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(OUT / f'{name}.webp', quality=q)

def narrow(im, keep, blend=160):
    """Left and right part joined with a soft seam."""
    l = im.crop((0, 0, keep + blend, im.height)); r = im.crop((im.width - keep, 0, im.width, im.height))
    out = Image.new('RGB', (2 * keep, im.height)); out.paste(l, (0, 0))
    mask = Image.new('L', r.size, 255)
    for x in range(blend): mask.paste(round(255 * x / blend), (x, 0, x + 1, im.height))
    out.paste(r, (keep, 0), mask); return out

for name, left, right, top, rows, post in (('shelf', 0, 4672, 200, (1038, 1960), 520), ('cabinet', 92, 4588, 240, (1072, 1794), 560)):
    im = Image.open(SRC / f'{name}.png').convert('RGB')
    row = im.crop((left, rows[0], right, rows[1])); crown = im.crop((left, 0, right, top))
    save(row, f'{name}-row', 2000); save(narrow(row, 1050), f'{name}-row-n', 1000)
    save(crown, f'{name}-top', 2000); save(narrow(crown, 1050), f'{name}-top-n', 1000)
    save(row.crop((post, 0, post + 1300, row.height)), f'{name}-bay', 900)

frames = Image.open(SRC / 'frames.png').convert('RGB')
w = frames.width // 3
dark = frames.convert('L').point(lambda v: 255 if v < 235 else 0)
xs = [i for i, v in enumerate(dark.resize((frames.width, 1), Image.BOX).tobytes()) if v > 8]
runs, start = [], xs[0]
for a, b in zip(xs, xs[1:] + [10**9]):
    if b - a > 40: runs.append((start, a + 1)); start = b
for name, (x0, x1) in zip(('gold', 'carved', 'walnut'), [r for r in runs if r[1] - r[0] > 600]):
    box = dark.crop((x0, 0, x1, frames.height)).getbbox()
    im = frames.crop((x0, box[1], x1, box[3]))
    # A white margin joins all nooks around the ornaments, so that one flood fill reaches them.
    m = Image.new('RGB', (im.width + 8, im.height + 8), 'white'); m.paste(im, (4, 4))
    for c in ((0, 0), (m.width // 2, m.height // 2)): ImageDraw.floodfill(m, c, (255, 0, 255), thresh=90)
    m = m.crop((4, 4, 4 + im.width, 4 + im.height))
    r, g, b = m.split()
    hole = ImageChops.multiply(ImageChops.multiply(r.point(lambda v: 255 * (v == 255)), g.point(lambda v: 255 * (v == 0))), b.point(lambda v: 255 * (v == 255)))
    if name == 'carved':  # the frames in the rooms are browner
        hsv = ImageEnhance.Color(im).enhance(.78).convert('HSV'); hh, ss, vv = hsv.split()
        im = Image.merge('HSV', (hh.point(lambda v: min(255, v + 7) if v < 60 else v), ss, vv)).convert('RGB')
    inner = Image.new('L', im.size); c = hole.crop((200, 200, im.width - 200, im.height - 200)); inner.paste(c, (200, 200))
    print(name, im.size, 'opening', inner.getbbox())
    im.putalpha(ImageChops.invert(hole))
    save(im, f'frame-{name}', 900, 86)

wall = Image.open(SRC / 'wall.png').convert('RGB')
save(wall, 'wall', 2200, 78)
wall = Image.open(SRC / 'wall-floor.png').convert('RGB')
# Beside its mirror image the wall goes on without a seam.
long = Image.new('RGB', (wall.width * 2, wall.height)); long.paste(wall, (0, 0)); long.paste(ImageOps.mirror(wall), (wall.width, 0))
save(long, 'wall-long', 3600, 78)
save(Image.open(SRC / 'counter.png').convert('RGB'), 'counter', 2200, 78)
save(Image.open(SRC / 'drawer.png').convert('RGB'), 'drawer', 2000, 80)

# The easel: painted on magenta, the sheet on its board becomes a hole.
im = Image.open(SRC / 'easel.png').convert('RGB')
r, g, b = im.split()
pink = ImageChops.subtract(ImageChops.darker(r, b), g)  # how much of the backdrop is in a pixel
alpha = pink.point(lambda v: 255 - max(0, min(255, (v - 30) * 2)))
im = Image.merge('RGB', (ImageChops.subtract(r, pink), g, ImageChops.subtract(b, pink)))
grey = im.convert('L').point(lambda v: 255 if v > 196 else 0)
ImageDraw.floodfill(grey, (im.width // 2, int(im.height * .45)), 128)
sheet = grey.point(lambda v: 255 if v == 128 else 0).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.MinFilter(9))
im.putalpha(ImageChops.subtract(alpha, sheet))
box = alpha.point(lambda v: 255 if v > 128 else 0).getbbox(); im = im.crop(box); s = sheet.crop(box).getbbox()
print('easel', im.size, 'sheet inset %: top', *(round(v, 2) for v in (100 * s[1] / im.height, 100 - 100 * s[2] / im.width, 100 - 100 * s[3] / im.height, 100 * s[0] / im.width)))
save(im, 'easel', 1300, 86)
