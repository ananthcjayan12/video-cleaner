"""Where the head is in face-clip frames, so a split screen frames the face without cutting the head (owner, 2026-12-09).

usage: <rembg venv python> -I head_frame.py frame1.png [frame2.png ...]
Prints one JSON line per frame: {"file", "top", "x", "w"}: the top of the head (hair included), the head's centre
and its width, as fractions of the frame's height / width. A frame with no person found prints nothing.
"""
import json
import sys

from PIL import Image
from rembg import new_session, remove


def measure(session, path):
    im = Image.open(path).convert("RGB")
    w, h = im.size
    small = im.resize((max(1, w * 512 // h), 512)) if h > 512 else im
    sw, sh = small.size
    mask = remove(small, session=session, only_mask=True).load()
    rows = [[x for x in range(sw) if mask[x, y] > 128] for y in range(sh)]
    top = next((y for y, row in enumerate(rows) if len(row) > sw * 0.03), None)
    if top is None:
        return None
    # the head: rows just below its top (above the shoulders)
    band = [row for row in rows[top + int(sh * 0.03):top + int(sh * 0.09)] if row]
    if not band:
        return None
    widths = sorted(max(row) - min(row) for row in band)
    centre = sum((max(row) + min(row)) / 2 for row in band) / len(band)
    return {"top": round(top / sh, 4), "x": round(centre / sw, 4), "w": round(widths[len(widths) // 2] / sw, 4)}


def main():
    session = new_session("u2net_human_seg")
    for path in sys.argv[1:]:
        try:
            found = measure(session, path)
        except Exception as error:  # one bad frame must not stop the others
            print(f"head_frame: {path}: {error}", file=sys.stderr)
            continue
        if found:
            print(json.dumps({"file": path, **found}), flush=True)


if __name__ == "__main__":
    main()
