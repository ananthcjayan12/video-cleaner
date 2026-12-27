"""Sound for "Miniature story" reels (server/miniature.ts).
  join <job.json>   lines -> one conversation: {lines:[{i,who,file,from?,to?,gap,silent?,minPitch?}], out, place, tail}
  mix  <job.json>   voice + scored bed + effects: {voice, bed|null, duration, shots, sfx, assets, out}
"""
import json, os, subprocess, sys, wave
import numpy as np

def read(path, sr, channels=1):
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', path, '-ac', str(channels), '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).copy()
    return x if channels == 1 else x.reshape(-1, channels)

def write(path, y, sr):
    w = wave.open(path, 'wb'); w.setparams((1 if y.ndim == 1 else y.shape[1], 2, sr, 0, 'NONE', ''))
    w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()

def pitch(x, sr):
    """Median voice pitch in Hz: a woman's cloned voice that drops far below her own range is a bad take."""
    out = []; n = int(.05 * sr); win = np.abs(np.fft.rfft(np.hanning(n), 4 * n)) ** 2; ref = np.fft.irfft(win)[:n]
    for k in range(0, len(x) - n, int(.02 * sr)):
        s = x[k:k + n]; s = s - s.mean()
        if np.sqrt((s ** 2).mean()) < .02: continue
        a = np.fft.irfft(np.abs(np.fft.rfft(s * np.hanning(n), 4 * n)) ** 2)[:n]; a = a / a[0] / (ref / ref[0] + 1e-3)
        lo, hi = int(sr / 400), int(sr / 70); j = lo + a[lo:hi].argmax()
        near = [q for q in range(lo + 1, hi - 1) if a[q] > .88 * a[j] and a[q] >= a[q - 1] and a[q] >= a[q + 1]]
        if a[j] > .5: out.append(sr / (near[0] if near else j))
    return float(np.median(out)) if out else 0.

def join(job):
    sr = 24000; cache = {}; at = .25; parts = []; place = []; low = []
    def trim(x):
        h = 240; e = np.array([np.abs(x[k:k + h]).max() for k in range(0, len(x), h)]); k = np.where(e > .018)[0]
        x = x[max(0, k[0] * h - 480):(k[-1] + 1) * h + 1400].copy(); n = min(len(x), 480)
        x[:120] *= np.linspace(0, 1, 120); x[-n:] *= np.linspace(1, 0, n); return x
    for q in job['lines']:
        at += q['gap'] if place else 0
        if q.get('silent'):
            place.append(dict(i=q['i'], who=q['who'], start=round(at, 3), end=round(at + q['silent'], 3), silent=True)); at += q['silent']; continue
        if q['file'] not in cache: cache[q['file']] = read(q['file'], sr)
        x = cache[q['file']]
        if 'from' in q: x = x[int(q['from'] * sr):int(q['to'] * sr)]
        x = trim(x); x = x * (.13 / np.sqrt((x[np.abs(x) > .02] ** 2).mean()))
        p = pitch(x, sr)
        if q.get('minPitch') and p < q['minPitch']: low.append(dict(i=q['i'], pitch=round(p)))
        parts.append((at, x)); place.append(dict(i=q['i'], who=q['who'], start=round(at, 3), end=round(at + len(x) / sr, 3), pitch=round(p))); at += len(x) / sr
    y = np.zeros(int((at + job.get('tail', .7)) * sr), np.float32)
    for a, x in parts: k = int(a * sr); y[k:k + len(x)] += x
    y = np.tanh(y * 1.15) / 1.15; y *= .89 / np.abs(y).max(); write(job['out'], y, sr)
    # Loudness of each picture (30 a second), for the heads that move with the voice.
    hop = sr / 30; L = np.array([np.sqrt((y[int(i * hop):int((i + 1) * hop)] ** 2).mean() + 1e-9) for i in range(int(len(y) / hop))]); L = np.clip(L / np.percentile(L, 92), 0, 1)
    z = 0.; levels = []
    for q in L: z += (q - z) * (.6 if q > z else .3); levels.append(round(float(z), 3))
    json.dump(dict(place=place, duration=round(len(y) / sr, 3), levels=levels, low=low), open(job['place'], 'w'))

def mix(job):
    sr = 48000; total = job['duration']; n = int(total * sr); fx = np.zeros(n + sr * 2); cache = {}; whoosh = 'Whoosh & Transitions/'
    def add(x, t, g):
        i = int(max(0, t) * sr); k = min(len(x), len(fx) - i)
        if k > 0: fx[i:i + k] += x[:k] * g
    def hit(name, t, v, longest=1.6):
        if name not in cache: x = read(os.path.join(job['assets'], name), sr); cache[name] = x / max(1e-6, np.abs(x).max())
        x = cache[name]; p = int(np.argmax(np.abs(x))); st = max(0, p - int(.3 * sr)); x = x[st:st + int(longest * sr)].copy(); q = min(len(x), int(.12 * sr)); x[-q:] *= np.linspace(1, 0, q); add(x, t - (p - st) / sr, v)
    for i, s in enumerate(job['shots']):
        if i and s.get('into', 'cut') != 'cut': hit(whoosh + ('Fast Whoosh.wav' if i % 2 else 'Simple Whoosh 1.wav'), s['at'] + .06, .2)
        for b in s.get('big', []):
            if b['at'] <= .1: continue
            if b.get('enter') == 'slam': hit('Impacts/Impact Hit 1.MP3', b['at'] + .05, .18, .7)
            else: hit('UI/pop sound.mp3', b['at'] + .03, .22)
        for p in s.get('props', []):
            for it in p.get('items', []): hit('UI/click button.mp3', it['at'], .4)
            if p['kind'] in ('tag', 'check', 'chat') and p['at'] > .1: hit('UI/pop sound.mp3', p['at'] + .03, .2)
            if p.get('toAt') and p['kind'] == 'counter': hit('UI/swipe.mp3', p['toAt'], .3)
    named = {'hit': ('Impacts/Impact Hit 1.MP3', .7, .28), 'ding': ('UI/chime.mp3', 1.4, .2), 'swish': (whoosh + 'Swish 2.mp3', 1, .3), 'deep': ('Impacts/Deep Hit.wav', 1.4, .36), 'notify': ('UI/notification 1.mp3', 1.4, .3), 'shutter': ('Camera FX/Camera Focus & Shutter.wav', 1.2, .34)}
    for q in job['sfx']:
        if q['name'] in named: f, longest, v = named[q['name']]; hit(f, q['at'], v, longest)
        elif q['name'] == 'low': t = np.arange(int(.7 * sr)) / sr; f = 73.4; add((np.sin(2 * np.pi * f * t) + .45 * np.sin(4 * np.pi * f * t) + .2 * np.sin(6 * np.pi * f * t)) * np.exp(-5 * t), q['at'], .36)
        elif q['name'] == 'buzz':
            t = np.arange(int(.17 * sr)) / sr
            for j, f in enumerate((150, 118)): add((np.sign(np.sin(2 * np.pi * f * t)) * .5 + np.sin(2 * np.pi * f * t) * .5) * np.minimum(1, t / .006) * np.minimum(1, (.17 - t) / .03), q['at'] + j * .22, .12)
    x = read(job['voice'], sr); x = np.pad(x, (0, max(0, n - len(x))))[:n]; y = (x * .95 + fx[:n] * .65)[:, None] * np.ones((1, 2))
    if job.get('bed'):
        b = read(job['bed'], sr, 2); b = np.pad(b, ((0, max(0, n - len(b))), (0, 0)))[:n]
        # About 9 dB under the voice in pauses (the bed is drawn there), 8 dB lower under words: quick down, slow up.
        talk = np.clip(np.convolve(np.abs(x), np.ones(4800) / 4800, 'same')[::480] / .05, 0, 1); hold = np.zeros(len(talk)); h = 0.
        for i, q in enumerate(talk): h = max(q, h - .01 / .6); hold[i] = h
        y = y + b * (10 ** (-8 * np.interp(np.arange(n), np.arange(len(hold)) * 480, hold) / 20))[:, None]
    write(job['out'], y / max(1, np.abs(y).max() / .98), sr)

{'join': join, 'mix': mix}[sys.argv[1]](json.load(open(sys.argv[2])))
