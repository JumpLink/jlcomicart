#!/usr/bin/env python3
"""Export the room paintings and cut the empty picture frames out of them.

Usage: scenes.py <folder with street.png shop.png gallery.png study.png>
The works of art lie behind the painting and show through the holes, so they always fit the frame.
"""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

SRC = Path(sys.argv[1]); OUT = Path(__file__).resolve().parent.parent / 'public/scene'
# One point inside of every empty sheet, in percent of the painting.
SEEDS = {
  'street': [], 'shop': [(93, 30)],
  'gallery': [(23.9, 40), (34.4, 40), (44.7, 40), (55.2, 40), (65.7, 40), (76, 38), (70, 64, 188)],
  'study': [(23, 38), (32.2, 38), (50, 30)],
}
def hole(im, seed):
    """The sheet around the seed: flood fill at quarter size, closed and grown to just under the ink line."""
    small = im.resize((1360, 765)); limit = seed[2] if len(seed) > 2 else 128
    p = (int(seed[0] * 13.6), int(seed[1] * 7.65))
    # Ink lines and frames are far darker than the paper, whose stains and shadows are not.
    grey = small.convert('L').point(lambda v: 255 if v > limit else 0)
    ImageDraw.floodfill(grey, p, 128)
    m = grey.point(lambda v: 255 if v == 128 else 0)
    m = m.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(3))
    return m.resize(im.size, Image.BICUBIC)

for name, seeds in SEEDS.items():
    im = Image.open(SRC / f'{name}.png').convert('RGB')
    if seeds:
        mask = Image.new('L', im.size)
        for s in seeds:
            h = hole(im, s); b = h.getbbox()
            print(name, s, 'box %', [round(v * 100 / d, 2) for v, d in zip(b, im.size * 2)])
            mask = ImageChops.lighter(mask, h)
        im.putalpha(ImageChops.invert(mask))
    for suffix, w in (('', 2720), ('-s', 1440)):
        im.resize((w, w * 9 // 16), Image.LANCZOS).save(OUT / f'{name}{suffix}.webp', quality=82)
