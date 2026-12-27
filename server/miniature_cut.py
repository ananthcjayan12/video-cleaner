"""Cut-outs for "Miniature story" reels: python miniature_cut.py <job.json>
job: [{raw, mask, out, neck:[x,y] | null, above:[[x0,y0,x1,y1]...]}], fractions of the picture. Writes <out>-head.png, <out>-body.png, <out>.json.
A figure on a flat grey background becomes a sticker with a white edge; head and body are two layers, split at the neck,
and hands or things above the neck stay with the body. No neck: the figure stays in one piece."""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

session = None
for job in json.load(open(sys.argv[1])):
    im = Image.open(job['raw']).convert('RGB'); a = np.asarray(im).astype(np.int16); H, W = a.shape[:2]
    if not os.path.exists(job['mask']):
        from rembg import new_session, remove
        session = session or new_session('u2net_human_seg'); remove(im, session=session, only_mask=True, post_process_mask=True).convert('L').save(job['mask'])
    M = np.asarray(Image.open(job['mask'])) > 128
    edge = np.concatenate([a[:12].reshape(-1, 3), a[-12:].reshape(-1, 3), a[:, :12].reshape(-1, 3), a[:, -12:].reshape(-1, 3)]); bg = np.median(edge, 0)
    # The background is one flat grey: colour difference keeps thin things in the hands that the person mask drops.
    d = nd.gaussian_filter(np.abs(a - bg).max(2).astype(np.float32), .6); K = np.clip((d - 13) / 26, 0, 1)
    lab, c = nd.label(d < 13); size = nd.sum(np.ones_like(d), lab, range(1, c + 1)); flat = nd.mean(d, lab, range(1, c + 1))
    hole = np.isin(lab, [i + 1 for i in range(c) if size[i] > 150 and flat[i] < 8]); near = nd.binary_dilation(hole, iterations=5); core = nd.binary_erosion(M, iterations=6)
    A = np.where(near, K, np.maximum(K, core)); lab, c = nd.label(A > .35); size = nd.sum(np.ones_like(d), lab, range(1, c + 1)); A = A * nd.binary_dilation(np.isin(lab, [i + 1 for i in range(c) if size[i] > max(size) * .01]), iterations=2)
    al = np.clip(A, .12, 1)[..., None]; rgb = np.clip((a - bg * (1 - al)) / al, 0, 255); rgb = np.where((A > .98)[..., None], a, rgb)
    P = 26; pad = lambda z: np.pad(z, ((P, P), (P, P)) + ((0, 0),) * (z.ndim - 2)); A = pad(A); rgb = pad(rgb); H2, W2 = A.shape
    e = np.clip(nd.gaussian_filter(nd.grey_dilation(np.where(A > .5, 1., 0.), footprint=np.hypot(*np.mgrid[-9:10, -9:10]) <= 9), 1.1), 0, 1); T = np.maximum(e, A); rgb = rgb * A[..., None] + 255 * (1 - A[..., None]); A = T
    ys, xs = np.where(A > .05); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; full = np.dstack([rgb, A * 255]).round().astype(np.uint8); h = y1 - y0
    X = (np.arange(W2) - P) / W; Y = (np.arange(H2) - P) / H; f = 26 / H; neck = [.5, .36]
    if job.get('neck'):
        nx, ny = job['neck']; hd = np.clip((ny + f - Y) / f, 0, 1)[:, None] * np.ones(W2); bd = np.clip((Y - (ny - 2 * f)) / f, 0, 1)[:, None] * np.ones(W2)
        for xa, ya, xb, yb in job.get('above') or []:
            box = lambda up: nd.gaussian_filter((((X >= xa) & (X <= xb))[None] & ((Y >= ya - up) & (Y <= max(yb, ny + 2 * f)))[:, None]).astype(np.float32), 3)
            hd = hd * (1 - box(0)); bd = np.maximum(bd, box(.02))
        neck = [round(float((nx * W + P - x0) / (x1 - x0)), 4), round(float((ny * H + P - y0) / h), 4)]
    else: hd = np.zeros((H2, W2)); bd = np.ones((H2, W2))
    name = os.path.basename(job['out'])
    for part, m in (('head', hd), ('body', bd)):
        o = full.copy(); o[..., 3] = (full[..., 3] * m).astype(np.uint8); Image.fromarray(o[y0:y1, x0:x1]).save(f"{job['out']}-{part}.png")
    json.dump({'head': f'{name}-head.png', 'body': f'{name}-body.png', 'w': int(x1 - x0), 'h': int(h), 'neck': neck}, open(f"{job['out']}.json", 'w'))
