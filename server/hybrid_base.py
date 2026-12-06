"""Hybrid AI reel base video (owner, 2026-12-02).

Stitches the director's segments into one silent picture track, auto/video.mp4, which then goes through the normal
Auto Reel finish (captions, motion graphics, camera kicks, sound). Each segment is rendered on its own by ffmpeg
(streamed, nothing decoded into Python memory), then the pieces are joined without re-encoding.

usage: hybrid_base.py segments.json out_dir W H dark_hex
segments.json: {"segments": [{"id", "kind": "talking|broll|stick|own", "mode": "full|blur|card" (talking: "full|split"), "start", "end",
                 "file": image or video, "offset": seconds into a stick render, "picture": split-screen picture,
                 own videos: "ownVideo": true, "clipStart", "color": ffmpeg colour filter, "wide": landscape/square}]}
Own photos are laid out like B-roll pictures (full / blur / card).

Picture cards (blur/card) float over the nearest AI face clip, blurred and darkened and looping (owner, 2026-12-02:
"just play blurred talking head video back"), sitting below the top graphics zone. Full pictures and stick scenes
come in with a short white flash; a split face beat shows a picture on top and the face below.
"""
import json
import subprocess
import sys
from pathlib import Path

FPS = 30


def run(args):
    subprocess.run(["ffmpeg", "-hide_banner", "-v", "error", "-y", *args], check=True)


def encode_args(out, frames):
    # every part in one format (TV range, BT.709): a JPEG card came out full-range yuvj420p, and the joined video then
    # changed format mid-stream, which broke the caption glass in the final step (2026-12-04). ffmpeg 8 converts to these.
    return ["-frames:v", str(frames), "-r", str(FPS), "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
            "-pix_fmt", "yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-an", str(out)]


def cover(w, h):
    return f"scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},setsar=1"


def push_in(w, h, frames, amount=0.08):
    # slow push-in on a still (zoompan needs a larger source to stay sharp)
    return (f"scale={w * 2}:{h * 2}:force_original_aspect_ratio=increase,crop={w * 2}:{h * 2},"
            f"zoompan=z='1+{amount}*on/{max(frames, 1)}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={w}x{h}:fps={FPS},setsar=1")


def face_bg(face, w, h, frames, bright=-0.1):
    """The nearest AI face clip, blurred and darkened, looping for the whole segment (input args, filter)."""
    return (["-stream_loop", "-1", "-i", face],
            f"{cover(w, h)},boxblur=16:1,eq=brightness={bright}:saturation=0.9,fps={FPS}")


FLASH = ",fade=in:st=0:d=0.17:color=white"


def segment(seg, out, w, h, dark, face=None, index=0):
    frames = seg_frames(seg)
    dur = frames / FPS
    kind, mode, src = seg["kind"], seg.get("mode") or "full", seg.get("file")
    if not src or not Path(src).exists():
        # missing picture or clip: the dark brand background (never a black hole in the reel)
        run(["-f", "lavfi", "-i", f"color=c={dark}:s={w}x{h}:r={FPS}", *encode_args(out, frames)])
        return
    if kind == "talking" and mode == "split" and seg.get("picture") and Path(seg["picture"]).exists():
        # split screen: the picture on top (slow push-in), the face below framed on the face, a thin white seam
        half = h // 2
        graph = (f"[0:v]{push_in(w, half, frames, 0.06)}[top];"
                 f"[1:v]scale={w}:-2,crop={w}:{half}:0:ih*0.16,unsharp=5:5:0.6,tpad=stop_mode=clone:stop_duration=2,fps={FPS}[face];"
                 f"[top][face]vstack,drawbox=x=0:y={half - 3}:w={w}:h=6:color=white:t=fill,setsar=1[v]")
        run(["-loop", "1", "-i", seg["picture"], "-i", src, "-filter_complex", graph, "-map", "[v]", *encode_args(out, frames)])
    elif kind == "talking":
        # 480x832 AI face -> full frame; holds its last frame if the clip is a little short
        run(["-i", src, "-vf", f"{cover(w, h)},unsharp=5:5:0.6,tpad=stop_mode=clone:stop_duration=2,fps={FPS}", *encode_args(out, frames)])
    elif kind == "own" and seg.get("ownVideo"):
        # the owner's own clip, muted (the voice-over plays): brought to about 1080 on its short side first (4K phone
        # video), colour converted to BT.709 SDR, then portrait clips fill the frame and wider ones sit full-width
        # over a blurred copy of themselves; holds its last frame if the beat runs a little past the clip
        pre = "scale=w='if(gt(iw,ih),-2,1080)':h='if(gt(iw,ih),1080,-2)'," + (seg.get("color") or "format=yuv420p") + f",fps={FPS}"
        hold = f"tpad=stop_mode=clone:stop_duration=3{FLASH}"
        src_args = ["-ss", f"{float(seg.get('clipStart') or 0):.3f}", "-i", src]
        if seg.get("wide"):
            graph = (f"[0:v]{pre},split[a][b];[a]{cover(w, h)},boxblur=24:2,eq=brightness=-0.22[bg];"
                     f"[b]scale={w}:-2,setsar=1[fg];[bg][fg]overlay=x=(W-w)/2:y=(H-h)/2,{hold},setsar=1[v]")
            run([*src_args, "-filter_complex", graph, "-map", "[v]", *encode_args(out, frames)])
        else:
            run([*src_args, "-vf", f"{pre},{cover(w, h)},{hold}", *encode_args(out, frames)])
    elif kind == "stick":
        run(["-ss", f"{seg.get('offset', seg['start']):.3f}", "-i", src, "-vf", f"{cover(w, h)},fps={FPS}{FLASH}", *encode_args(out, frames)])
    elif mode == "full":
        run(["-loop", "1", "-i", src, "-vf", push_in(w, h, frames) + (FLASH if index % 2 == 0 else ""), *encode_args(out, frames)])
    else:
        # card: the picture on a white-edged 4:5 card below the top graphics zone (top ~660 px of 1920), rising in;
        # behind it the nearest AI face clip blurred (blur: darker), or the picture blurred when there is no face clip
        cw = int(w * 0.685) // 2 * 2
        ch = int(cw * 1.25) // 2 * 2
        border = 8
        card = (f"[0:v]scale={cw}:{ch}:force_original_aspect_ratio=increase,crop={cw}:{ch},"
                f"pad={cw + 2 * border}:{ch + 2 * border}:{border}:{border}:white,"
                f"zoompan=z='1+0.04*on/{frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={cw + 2 * border}x{ch + 2 * border}:fps={FPS}[card]")
        if face and Path(face).exists():
            extra, chain = face_bg(face, w, h, frames, -0.12 if mode == "blur" else -0.06)
            inputs = ["-loop", "1", "-i", src, *extra]
            bg = f"[1:v]{chain}[bg]"
        else:
            bg = f"[1:v]{cover(w, h)},boxblur=28:2,eq=brightness=-0.18,fps={FPS}[bg]"
            inputs = ["-loop", "1", "-i", src, "-loop", "1", "-i", src]
        y = int(h * 0.344)
        rise = 90
        graph = (f"{card};{bg};[bg][card]overlay=x=(W-w)/2:y='{y}+{rise}*pow(max(0,1-t/0.3),2)':eval=frame:shortest=1,setsar=1[v]")
        run([*inputs, "-filter_complex", graph, "-map", "[v]", *encode_args(out, frames)])


def seg_frames(seg):
    # exact frame count from the reel's start, so 20 segments never drift away from the voice
    return max(6, int(round(seg["end"] * FPS)) - int(round(seg["start"] * FPS)))


def frames_in(path):
    """Video frames actually in a file (counts packets, decodes nothing)."""
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries",
                        "stream=nb_read_packets", "-of", "csv=p=0", str(path)], capture_output=True, text=True)
    try:
        return int(r.stdout.strip().splitlines()[0].strip(","))
    except (ValueError, IndexError):
        return 0


def nearest_face(segments, seg):
    faces = [s for s in segments if s["kind"] == "talking" and s.get("file") and Path(s["file"]).exists()]
    if not faces:
        return None
    mid = (seg["start"] + seg["end"]) / 2
    return min(faces, key=lambda s: abs((s["start"] + s["end"]) / 2 - mid))["file"]


def main():
    seg_file, out_dir, w, h, dark = sys.argv[1], Path(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
    segments = json.loads(Path(seg_file).read_text())["segments"]
    parts = out_dir / "hybrid-parts"
    parts.mkdir(parents=True, exist_ok=True)
    listing = []
    for i, seg in enumerate(segments):
        out = parts / f"{seg['id']}.mp4"
        segment(seg, out, w, h, dark if dark.startswith("#") is False else "0x" + dark[1:], nearest_face(segments, seg), i)
        # a part with missing frames (e.g. a stick beat cut from past the end of the stick drawing) would freeze the
        # picture while the voice runs on (ERPNext part 2, 2026-12-06): stop here instead of making a broken reel
        want, got = seg_frames(seg), frames_in(out)
        if got < want - 1:
            sys.exit(f"hybrid part {seg['id']} ({seg['kind']}, {seg['start']:.2f}-{seg['end']:.2f} s) has {got} of {want} frames"
                     + (f"; the stick drawing has no picture at {seg.get('offset', seg['start']):.2f} s" if seg["kind"] == "stick" else ""))
        listing.append(f"file '{out}'")
    (parts / "list.txt").write_text("\n".join(listing) + "\n")
    video = out_dir / "video.mp4"
    run(["-f", "concat", "-safe", "0", "-i", str(parts / "list.txt"), "-c", "copy", str(video)])
    want, got = sum(seg_frames(s) for s in segments), frames_in(video)
    if abs(got - want) > 3:
        sys.exit(f"joined hybrid video has {got} frames ({got / FPS:.1f} s), expected {want} ({want / FPS:.1f} s)")
    print(json.dumps({"segments": len(segments), "duration": sum(s["end"] - s["start"] for s in segments)}))


if __name__ == "__main__":
    main()
