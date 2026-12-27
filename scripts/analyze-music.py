#!/usr/bin/env python3
"""Measures every track of the music library (~/.video-cleaner/music/*.mp3) and writes measures.json and manifest.json beside them:
speed and beat position, loudness, energy per second, and the lifts (moments where the music suddenly opens up).
The tracks and their lists stay out of the repo (it is public). tracks.json there is written by hand: id (= file name), title,
artist, family, moods, bpm, ending (true = the track closes on a clean last note). server/music-director.ts reads manifest.json.
Usage: analyze-music.py [file.mp3 ...]   (needs numpy and ffmpeg)"""
import json, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np

HOME = os.environ.get('PRACTIREEL_MUSIC_DIR') or os.path.expanduser('~/.video-cleaner/music')
SR, HOP, N = 22050, 256, 1024

def run(args): return subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', *args], capture_output=True)

def measure(name):
    path = os.path.join(HOME, name)
    x = np.frombuffer(run(['-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']).stdout, np.float32)
    text = run(['-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr.decode()
    lufs = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', text)[-1]); peak = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', text)[-1])
    # Beat: the speed whose pulse lines up best with the note starts of the first two minutes.
    y = x[:SR * 120]; frames = np.lib.stride_tricks.sliding_window_view(y, N)[::HOP]
    spec = np.abs(np.fft.rfft(frames * np.hanning(N).astype(np.float32), axis=1)).astype(np.float32)
    on = np.maximum(0, np.diff(np.log1p(20 * spec), axis=0)).sum(1); del spec
    on = np.maximum(on - np.convolve(on, np.ones(87) / 87, 'same'), 0); fr = SR / HOP; t = np.arange(len(on))
    pulse = lambda b: (on * np.exp(-2j * np.pi * t * b / 60 / fr)).sum() / on.sum()
    bpms = np.arange(60, 181, .25); score = np.array([abs(pulse(b)) + .5 * abs(pulse(2 * b)) for b in bpms])
    order = np.argsort(-score); found = []
    for i in order:
        if all(abs(bpms[i] - b) > 3 for b, _ in found): found.append((float(bpms[i]), round(float(score[i]), 2)))
        if len(found) == 3: break
    db = lambda a: round(float(20 * np.log10(np.sqrt((a ** 2).mean()) + 1e-5)), 1)
    energy = [db(x[i:i + SR]) for i in range(0, len(x), SR)]
    half = np.array([db(x[i:i + SR // 4]) for i in range(0, len(x), SR // 4)])
    lifts = []
    for i in range(6, len(half) - 12):
        gain = half[i:i + 12].mean() - half[max(0, i - 12):i].mean()
        if gain >= 3 and half[i:i + 12].mean() > np.median(half) - 2: lifts.append((round(float(gain), 1), i / 4))
    kept = []
    for gain, at in sorted(lifts, reverse=True):
        if all(abs(at - k['at']) > 5 for k in kept): kept.append({'at': at, 'gain': gain})
    loud = np.where(np.abs(x) > .01)[0]
    return name, {'seconds': round(len(x) / SR, 2), 'lufs': lufs, 'peakDb': peak, 'pulses': found, 'starts': round(float(loud[0]) / SR, 2),
        'phase': {str(b): round(float((-np.angle(pulse(b)) / (2 * np.pi) % 1) * 60 / b), 3) for b in {found[0][0], 100.0}},
        'lifts': sorted(kept[:4], key=lambda k: k['at']), 'energy': energy}

if __name__ == '__main__':
    names = sys.argv[1:] or sorted(f for f in os.listdir(HOME) if f.endswith('.mp3'))
    out = os.path.join(HOME, 'measures.json'); saved = json.load(open(out)) if os.path.exists(out) else {}
    with ProcessPoolExecutor(3) as pool:
        for name, m in pool.map(measure, names):
            saved[name] = m; print(name, m['seconds'], m['lufs'], m['peakDb'], m['pulses'], 'start', m['starts'], 'lifts', [(l['at'], l['gain']) for l in m['lifts']], flush=True)
    json.dump(saved, open(out, 'w'), indent=1)
    # manifest.json: the hand-written list plus what was measured.
    manifest = []
    for track in json.load(open(os.path.join(HOME, 'tracks.json'))):
        m = saved.get(track['id'] + '.mp3')
        if not m: print('not measured:', track['id']); continue
        middle = sorted(m['energy'])[len(m['energy']) // 2]
        heard = [i for i, v in enumerate(m['energy']) if v > middle - 14]
        beat = 60 / track['bpm']; phase = m['phase'].get(str(float(track['bpm'])), m['phase'].get(str(m['pulses'][0][0]), 0))
        manifest.append({**{k: track[k] for k in ('id', 'title', 'artist', 'family', 'moods', 'bpm')}, 'file': track['id'] + '.mp3', 'seconds': m['seconds'],
            'firstBeat': round(phase % beat, 3), 'from': heard[0], 'to': min(m['seconds'], heard[-1] + 1), **({'ending': True} if track.get('ending') else {}), 'lifts': [l['at'] for l in m['lifts'] if l['at'] > 3], 'energy': m['energy']})
    json.dump(manifest, open(os.path.join(HOME, 'manifest.json'), 'w')); print(len(manifest), 'tracks in manifest.json')
