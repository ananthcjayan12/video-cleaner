"""Create an ElevenLabs instant voice from one reviewed diarized speaker in a local clip."""
import argparse
import itertools
import json
import os
import subprocess
import tempfile
import wave
from pathlib import Path

import requests


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('audio', type=Path)
    parser.add_argument('transcript', type=Path, help='ElevenLabs Scribe word timestamps with speaker IDs')
    parser.add_argument('speaker')
    parser.add_argument('name')
    parser.add_argument('--until', type=float, required=True, help='End of dialogue before credits or music')
    args = parser.parse_args()
    words = [w for w in json.loads(args.transcript.read_text())['words'] if w['type'] != 'spacing']
    runs = itertools.groupby(words, lambda w: (w.get('speaker_id'), w['type']))
    with tempfile.TemporaryDirectory() as tmp:
        pcm = Path(tmp) / 'mono.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-i', str(args.audio), '-ac', '1', '-ar', '24000', str(pcm)], check=True)
        sample = Path(tmp) / 'sample.wav'
        with wave.open(str(pcm)) as src, wave.open(str(sample), 'wb') as out:
            out.setparams(src.getparams())
            rate = src.getframerate()
            seconds = 0
            for (speaker, kind), group in runs:
                segment = list(group)
                start, end = segment[0]['start'], segment[-1]['end']
                if speaker != args.speaker or kind != 'word' or end > args.until or end - start < 1:
                    continue
                src.setpos(int(start * rate))
                out.writeframes(src.readframes(int((end - start) * rate)))
                out.writeframes(bytes(int(rate * 0.12) * 2))
                seconds += end - start
        if seconds < 10:
            parser.error('Too little isolated dialogue for this speaker.')
        key = os.environ.get('ELEVENLABS_API_KEY') or json.loads((Path.home() / '.video-cleaner/config.json').read_text())['elevenLabsApiKey']
        with sample.open('rb') as recording:
            result = requests.post('https://api.elevenlabs.io/v1/voices/add', headers={'xi-api-key': key},
                                   data={'name': args.name, 'remove_background_noise': 'true'},
                                   files={'files': ('sample.wav', recording, 'audio/wav')}, timeout=180)
        if not result.ok:
            raise SystemExit(f'Voice creation failed ({result.status_code}): {result.text[:350]}')
        print(json.dumps(result.json()))


if __name__ == '__main__':
    main()
