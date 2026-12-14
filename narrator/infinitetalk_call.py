"""
Render ONE talking-head clip on the DEPLOYED InfiniteTalk app (owner, 2026-12-14).

`modal run infinitetalk_modal.py::batch` creates a new ephemeral Modal app for every clip; three clips started in the
same second hit Modal's "App create rate limit exceeded". Modal's documented pattern for an outside server is to
deploy the app once (`modal deploy infinitetalk_modal.py::app`) and call its function by name:
https://modal.com/docs/guide/trigger-deployed-functions

Runs with the modal virtualenv's python; the account comes from MODAL_TOKEN_ID / MODAL_TOKEN_SECRET (or ~/.modal.toml).
Prints "call fc-..." when the call starts. Exit codes: 0 done, 3 the app is not deployed on this account, 1 any other
failure (the message is on stderr).

    python infinitetalk_call.py --image look.png --audio clip.wav --out clip.mp4 [--workflow workflow_api.json]
        [--prompt "..."] [--width 480 --height 832] [--audio-scale 0.8] [--natural | --no-natural]
"""
import argparse
import json
import pathlib
import signal
import subprocess
import sys
import time

import modal

APP_NAME = "infinitetalk"


def trim_to_audio(video: pathlib.Path, audio: pathlib.Path):
    """Same as infinitetalk_modal._trim_to_audio: the model renders in fixed chunks, so cut the video to the audio."""
    dur = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(audio)],
                         capture_output=True, text=True).stdout.strip()
    if not dur:
        return
    tmp = video.with_suffix(".trim.mp4")
    r = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(video), "-t", f"{float(dur) + 0.2:.2f}",
                        "-c:v", "libx264", "-crf", "18", "-preset", "fast", "-pix_fmt", "yuv420p",
                        "-c:a", "aac", "-b:a", "192k", str(tmp)])
    if r.returncode == 0:
        tmp.replace(video)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--image", required=True)
    ap.add_argument("--audio", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--workflow", default="workflow_api.json")
    ap.add_argument("--prompt", default="")
    ap.add_argument("--width", type=int, default=480)
    ap.add_argument("--height", type=int, default=832)
    ap.add_argument("--audio-scale", type=float, default=0.8)
    ap.add_argument("--natural", dest="natural", action="store_true", default=True)
    ap.add_argument("--no-natural", dest="natural", action="store_false")
    args = ap.parse_args()

    wf = json.loads(pathlib.Path(args.workflow).read_text())
    image, audio, out = pathlib.Path(args.image), pathlib.Path(args.audio), pathlib.Path(args.out)
    try:
        renderer = modal.Cls.from_name(APP_NAME, "Renderer")()
        call = renderer.render.spawn(wf, image.name, image.read_bytes(), audio.name, audio.read_bytes(), args.prompt,
                                     args.width, args.height, args.audio_scale, False, args.natural, None)
    except modal.exception.NotFoundError as error:
        print(f"NOT_DEPLOYED: {error}", file=sys.stderr)
        sys.exit(3)

    # The reel was stopped: cancel the call on Modal, so the GPU stops billing too.
    def stop(*_):
        try:
            call.cancel()
        finally:
            sys.exit(1)
    signal.signal(signal.SIGTERM, stop)
    signal.signal(signal.SIGINT, stop)

    print(f"call {call.object_id}", flush=True)
    started = time.time()
    video = call.get(timeout=3600)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(video)
    trim_to_audio(out, audio)
    print(f"rendered {audio.name} in {time.time() - started:.0f}s", flush=True)


if __name__ == "__main__":
    main()
