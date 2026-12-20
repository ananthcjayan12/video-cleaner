"""Remake a reel in another language, step 2: take each picked frame from the finished reel and paint out the caption
box on it with LaMa (ONNX, CPU), so the picture can be used again in the new language's reel.

    ~/.video-cleaner/lama-venv/bin/python -I scripts/remake/erase.py <reel.mp4> <picks.json> <out dir>

picks.json comes from pick-frames.mts. Writes <out>/<id>.png (1080x1920) for every pick and <out>/erased.json.
Only the caption's own pixels (grown a little) are replaced; the rest of the frame is the reel's own picture.
"""
import json
import os
import subprocess
import sys

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageFilter

MODEL = os.path.expanduser('~/.video-cleaner/models/lama/lama_fp32.onnx')
W, H = 1080, 1920
CAPTION_Y = round(H * 0.651)  # where the reel's composer puts the 1080x300 caption band (server/index.ts composeReel)
SIZE = 512


def frame_at(video, t, out):
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', video, '-ss', f'{t:.3f}', '-frames:v', '1', out], check=True)
    return Image.open(out).convert('RGB')


def caption_mask(pngs):
    # The whole caption card (its box, not only its letters), with a margin: the card in the reel can be a frame
    # bigger or smaller than this re-render (entry animation), which left a ghost of the letters otherwise.
    full = Image.new('L', (W, H), 0)
    for png in pngs:
        box = Image.open(png).getchannel('A').point(lambda v: 255 if v > 0 else 0).getbbox()
        if box:
            x0, y0, x1, y1 = box
            full.paste(255, (max(0, x0 - 28), max(0, CAPTION_Y + y0 - 28), min(W, x1 + 28), min(H, CAPTION_Y + y1 + 28)))
    return full


def inpaint(session, image, mask):
    box = mask.getbbox()
    if not box:
        return image
    x0, y0, x1, y1 = box
    side = min(W, max(SIZE, (x1 - x0) + 160, (y1 - y0) + 160))
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    left = max(0, min(W - side, cx - side // 2))
    top = max(0, min(H - side, cy - side // 2))
    crop = (left, top, left + side, top + side)
    img = image.crop(crop).resize((SIZE, SIZE), Image.LANCZOS)
    msk = mask.crop(crop).resize((SIZE, SIZE), Image.NEAREST)
    a = (np.asarray(img, dtype=np.float32) / 255.0).transpose(2, 0, 1)[None]
    m = (np.asarray(msk, dtype=np.float32) > 127).astype(np.float32)[None, None]
    out = session.run(None, {'image': a, 'mask': m})[0][0].transpose(1, 2, 0)
    if out.max() <= 1.5:
        out = out * 255.0
    filled = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).resize((side, side), Image.LANCZOS)
    result = image.copy()
    soft = mask.crop(crop).filter(ImageFilter.GaussianBlur(3))
    result.paste(filled, (left, top), soft)
    return result


def main():
    video, picks_file, out_dir = sys.argv[1:4]
    os.makedirs(out_dir, exist_ok=True)
    picks = json.load(open(picks_file))
    # One processor only: the server is shared with live client reels (owner, 2026-12-19).
    opts = ort.SessionOptions(); opts.intra_op_num_threads = 1; opts.inter_op_num_threads = 1
    session = ort.InferenceSession(MODEL, opts, providers=['CPUExecutionProvider'])
    done = []
    for pick in picks:
        raw = os.path.join(out_dir, f"{pick['id']}.raw.png")
        image = frame_at(video, pick['t'], raw)
        if pick.get('masks'):
            image = inpaint(session, image, caption_mask(pick['masks']))
        out = os.path.join(out_dir, f"{pick['id']}.png")
        image.save(out)
        os.remove(raw)
        done.append({**pick, 'file': out})
        print(pick['id'], 'erased' if pick.get('masks') else 'clean', flush=True)
    json.dump(done, open(os.path.join(out_dir, 'erased.json'), 'w'), indent=1, ensure_ascii=False)


if __name__ == '__main__':
    main()
