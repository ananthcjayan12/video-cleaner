"""Cut a head photo on a plain white background out to a transparent PNG (stick-reel face pack).

Usage: python3 -I face_cutout.py <input> <output>
Flood-fills the near-white background from every border pixel, makes it transparent, softens the edge by one pixel,
crops to the head and scales it to about 600 px wide (the size of the owner's own pack).
"""
import sys
from PIL import Image, ImageDraw, ImageFilter

src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
w, h = im.size
mark = (1, 254, 3)
work = im.copy()
for x in range(0, w, 8):
    for y in (0, h - 1):
        if sum(work.getpixel((x, y))) > 690:
            ImageDraw.floodfill(work, (x, y), mark, thresh=38)
for y in range(0, h, 8):
    for x in (0, w - 1):
        if sum(work.getpixel((x, y))) > 690:
            ImageDraw.floodfill(work, (x, y), mark, thresh=38)
mask = Image.new('L', (w, h), 255)
wp, mp = work.load(), mask.load()
for y in range(h):
    for x in range(w):
        if wp[x, y] == mark:
            mp[x, y] = 0
mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1))
out = im.convert('RGBA')
out.putalpha(mask)
box = mask.point(lambda v: 255 if v > 20 else 0).getbbox()
if not box:
    sys.exit('nothing left after removing the background')
out = out.crop(box)
scale = 600 / out.width
out = out.resize((600, max(1, round(out.height * scale))), Image.LANCZOS)
out.save(dst)
print(f'{dst} {out.size[0]}x{out.size[1]}')
