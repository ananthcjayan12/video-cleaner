"""Cut the person out of a thumbnail scene so the headline can sit behind his head (stick-reel thumbnails).

Usage: python -I thumb_cutout.py <scene.jpg> <person.png>
Needs rembg (a separate venv: ~/.video-cleaner/rembg-venv, `pip install "rembg[cpu]"`; the u2net_human_seg model,
about 170 MB, downloads on first use). Prints {"headTop": y} (the first row of the person in the middle of the frame).
"""
import json
import sys

from PIL import Image, ImageFilter
from rembg import new_session, remove

im = Image.open(sys.argv[1]).convert('RGB')
out = remove(im, session=new_session('u2net_human_seg'), post_process_mask=True)
# Choke the edge 2 px and soften it: the outermost pixels still carry the wall behind, which shows as a light halo
# once the headline shade darkens the wall.
alpha = out.getchannel('A').filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
out.putalpha(alpha)
out.save(sys.argv[2])
w, h = alpha.size
px = alpha.load()
top = None
for y in range(h):
    if sum(1 for x in range(int(w * 0.2), int(w * 0.8), 2) if px[x, y] > 140) > 6:
        top = y
        break
print(json.dumps({'headTop': top}))
