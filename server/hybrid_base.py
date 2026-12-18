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
come in with a short white flash.

Face beats (owner, 2026-12-09: "a smaller face shows fewer flaws", "proper, without cutting the head"): every face
beat but the last is a split screen in one of three designs the owner chose, picked per reel: "editorial", "overlap"
or "cinematic" (split_layers.py draws the still layers: background, panel shape, picture card, label, and the
subtitle inside the face panel, shown word by word; the normal captions are off there). The face is framed on the head
(measured once per clip with rembg, see head_frame.py). Every face beat has a slow push-in, and face beats take turns
between a medium and a closer framing, like a creator cutting between zoom levels.
"""
import zlib
import json
import subprocess
import sys
from pathlib import Path

FPS = 30
HEAD_SCRIPT = Path(__file__).with_name("head_frame.py")
LAYERS_SCRIPT = Path(__file__).with_name("split_layers.py")
FONTS = Path(__file__).resolve().parent.parent / "remotion" / "captions" / "public" / "fonts"
SPLIT_DESIGNS = ["editorial", "overlap", "cinematic"]
REMBG_PYTHON = Path.home() / ".video-cleaner" / "rembg-venv" / "bin" / "python"
# when the head can't be measured: a typical "face look" framing (head top 30% down, centred, a third of the width)
DEFAULT_HEAD = {"top": 0.3, "x": 0.5, "w": 0.33}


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
    """The face video behind a card, blurred and darkened, looping for the whole segment (input args, filter).
    face: a clip path, or (path, seconds): the camera recording from the moment this card starts, so the blurred face
    behind it is saying the very words heard (camera "face + pictures" reels, owner 2026-12-10)."""
    if isinstance(face, tuple):
        return (["-ss", f"{face[1]:.3f}", "-stream_loop", "-1", "-i", face[0]],
                f"{cover(w, h)},boxblur=16:1,eq=brightness={bright}:saturation=0.9,fps={FPS}")
    return (["-stream_loop", "-1", "-i", face],
            f"{cover(w, h)},boxblur=16:1,eq=brightness={bright}:saturation=0.9,fps={FPS}")


FLASH = ",fade=in:st=0:d=0.17:color=white"
# a build-up step fades in over the picture before it this fast (seconds)
BUILD_FADE = 0.45


def even(value):
    return max(2, int(value) // 2 * 2)


def dims(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                        "-of", "csv=p=0", str(path)], capture_output=True, text=True)
    try:
        cw, ch = (int(v) for v in r.stdout.strip().splitlines()[0].split(",")[:2])
        return cw, ch
    except (ValueError, IndexError):
        return 720, 1280


def split_layout(w, h):
    """Two rounded panels on the dark background: (margin, gap, panel width, top height, bottom height, radius)."""
    s = w / 1080
    m, gap = even(18 * s), even(14 * s)
    pw = even(w - 2 * m)
    top_h = even(h * 0.5 - m - gap / 2)
    return m, gap, pw, top_h, even(h - 2 * m - gap - top_h), int(34 * s)


def rounded_mask(path, w, h, r):
    if not path.exists():
        # white inside, black outside, a soft one-pixel edge on the corners
        corner = f"hypot(max(max({r}-X,X-(W-1-{r})),0),max(max({r}-Y,Y-(H-1-{r})),0))"
        run(["-f", "lavfi", "-i", f"color=c=white:s={w}x{h}", "-frames:v", "1",
             "-vf", f"format=gray,geq=lum='255*clip({r}+0.5-{corner},0,1)'", str(path)])
    return path


def head_of(seg):
    head = seg.get("head") or DEFAULT_HEAD
    return {k: float(head.get(k, DEFAULT_HEAD[k])) for k in DEFAULT_HEAD}


def face_framing(seg, src, pw, ph, zoom=1.0):
    """Crop (x, y, w, h in clip pixels) for a pw x ph panel with the whole head in it, plus the eye point to zoom on.
    Head about 40% of the panel's height (as wide as the clip allows), headroom 16% (clear of Instagram's top bar);
    odd face beats are 14% closer."""
    cw, ch = dims(src)
    head = head_of(seg)
    top, hx, head_h = head["top"] * ch, head["x"] * cw, head["w"] * cw * 1.35
    aspect = pw / ph
    crop_h = head_h / 0.40
    crop_w = crop_h * aspect
    if crop_w > cw:
        crop_w, crop_h = cw, cw / aspect
    if crop_h > ch:
        crop_h, crop_w = ch, ch * aspect
    zoom *= 1.14 if seg.get("faceIndex", 0) % 2 else 1.0
    crop_w, crop_h = crop_w / zoom, crop_h / zoom
    crop_w, crop_h = even(crop_w), even(crop_h)
    x = min(max(0, hx - crop_w / 2), cw - crop_w)
    y = min(max(0, top - 0.16 * crop_h), ch - crop_h)
    eyes = top + head_h * 0.5
    return int(x), int(y), crop_w, crop_h, (hx - x) / crop_w, (eyes - y) / crop_h


def push_on(pw, ph, frames, ax, ay, amount=0.045):
    """Slow push-in towards (ax, ay) of a moving picture (run at 2x so the zoom is smooth)."""
    ax, ay = min(max(ax, 0), 1), min(max(ay, 0), 1)
    return (f"scale={pw * 2}:{ph * 2}:flags=lanczos,"
            f"zoompan=z='1+{amount}*on/{max(frames, 1)}':x='(iw-iw/zoom)*{ax:.4f}':y='(ih-ih/zoom)*{ay:.4f}'"
            f":d=1:s={pw}x{ph}:fps={FPS},setsar=1")


def face_chain(seg, src, pw, ph, frames, zoom=1.0):
    """The AI face clip framed on the head for a pw x ph area, at 30 fps, with a slow push-in."""
    x, y, cw, ch, ax, ay = face_framing(seg, src, pw, ph, zoom)
    # tpad: hold the last frame if the clip is a little short; fps before zoompan so the lips stay in sync
    return (f"crop={cw}:{ch}:{x}:{y},tpad=stop_mode=clone:stop_duration=2,fps={FPS},"
            f"{push_on(pw, ph, frames, ax, ay)},unsharp=5:5:0.6")


def segment(seg, out, w, h, dark, face=None, index=0):
    frames = seg_frames(seg)
    dur = frames / FPS
    kind, mode, src = seg["kind"], seg.get("mode") or "full", seg.get("file")
    if not src or not Path(src).exists():
        # missing picture or clip: the dark brand background (never a black hole in the reel)
        run(["-f", "lavfi", "-i", f"color=c={dark}:s={w}x{h}:r={FPS}", *encode_args(out, frames)])
        return
    if kind == "talking" and mode == "split" and seg.get("layers"):
        split_designed(seg, src, out, frames)
    elif kind == "talking" and mode == "split" and seg.get("picture") and Path(seg["picture"]).exists():
        # fallback when the designed layers could not be drawn: face panel on top, picture panel below
        m, gap, pw, top_h, bottom_h, r = split_layout(w, h)
        masks = Path(out).parent
        top_mask = rounded_mask(masks / f"mask-{pw}x{top_h}-{r}.png", pw, top_h, r)
        bottom_mask = rounded_mask(masks / f"mask-{pw}x{bottom_h}-{r}.png", pw, bottom_h, r)
        graph = (f"[1:v]{face_chain(seg, src, pw, top_h, frames)},format=yuva420p[f0];[2:v]format=gray[mt];[f0][mt]alphamerge[face];"
                 f"[0:v]{push_in(pw, bottom_h, frames, 0.06)},format=yuva420p[p0];[3:v]format=gray[mb];[p0][mb]alphamerge[pic];"
                 f"[4:v][face]overlay=x={m}:y={m}[a];[a][pic]overlay=x={m}:y={m + top_h + gap},format=yuv420p,setsar=1[v]")
        run(["-loop", "1", "-i", seg["picture"], "-i", src, "-loop", "1", "-i", str(top_mask), "-loop", "1", "-i", str(bottom_mask),
             "-f", "lavfi", "-i", f"color=c={dark}:s={w}x{h}:r={FPS}", "-filter_complex", graph, "-map", "[v]", *encode_args(out, frames)])
    elif kind == "talking":
        # the AI face full screen (the call to action), framed as made, with a slow push-in towards the eyes
        cw, ch = dims(src)
        head = head_of(seg)
        ax, ay = head["x"], head["top"] + head["w"] * cw * 1.35 * 0.5 / ch
        chain = f"{cover(w, h)},tpad=stop_mode=clone:stop_duration=2,fps={FPS},{push_on(w, h, frames, ax, ay, 0.05)},unsharp=5:5:0.6"
        run(["-i", src, "-vf", chain, *encode_args(out, frames)])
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
    elif mode == "full" and seg.get("prev") and Path(seg["prev"]).exists():
        # a build-up step (owner, 2026-12-18): the same design with one change, fading in over the picture before it;
        # held still like the run's first picture, so nothing jumps
        graph = (f"[0:v]{cover(w, h)},fps={FPS},format=rgba[a];[1:v]{cover(w, h)},fps={FPS},format=rgba,fade=in:st=0:d={BUILD_FADE}:alpha=1[b];"
                 f"[a][b]overlay=shortest=1,format=yuv420p,setsar=1[v]")
        run(["-loop", "1", "-i", seg["prev"], "-loop", "1", "-i", src, "-filter_complex", graph, "-map", "[v]", *encode_args(out, frames)])
    elif mode == "full" and seg.get("buildStart"):
        # the first picture of a build-up run: still (its steps fade in over it), with the usual flash in
        run(["-loop", "1", "-i", src, "-vf", f"{cover(w, h)},fps={FPS}{FLASH}", *encode_args(out, frames)])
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
        if face and Path(face[0] if isinstance(face, tuple) else face).exists():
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


def split_designed(seg, src, out, frames):
    """A designed split beat: still layers from split_layers.py with the moving face (and its subtitle) under them."""
    lay = seg["layers"]
    face = lay["face"]
    fw, fh = even(face["w"]), even(face["h"])
    subs = lay.get("subs") or []
    inputs = ["-loop", "1", "-i", lay["bg"], "-i", src, "-loop", "1", "-i", face["mask"], "-loop", "1", "-i", face["shade"]]
    card = lay.get("card")
    if card:
        inputs += ["-loop", "1", "-i", card["path"]]
    first_sub = 5 if card else 4
    for sub in subs:
        inputs += ["-loop", "1", "-i", sub["path"]]
    graph = [f"[1:v]{face_chain(seg, src, fw, fh, frames, float(face.get('zoom') or 1))},format=rgba[f0]", "[f0][3:v]overlay=0:0[f1]"]
    last = "f1"
    for i, sub in enumerate(subs):
        to = min(float(sub["to"]), 9999.0)
        graph.append(f"[{last}][{first_sub + i}:v]overlay=x={int(sub['x'])}:y={int(sub['y'])}:enable='between(t,{float(sub['from']):.3f},{to:.3f})'[s{i}]")
        last = f"s{i}"
    graph.append(f"[{last}]format=yuva420p[fa];[2:v]format=gray,scale={fw}:{fh}[m];[fa][m]alphamerge[face]")
    graph.append(f"[0:v][face]overlay=x={int(face['x'])}:y={int(face['y'])}[a]")
    if card:
        rise = int(card.get("rise") or 0)
        graph.append(f"[a][4:v]overlay=x={int(card['x'])}:y='{int(card['y'])}+{rise}*pow(max(0,1-t/0.3),2)':eval=frame[b]")
        last = "b"
    else:
        last = "a"
    graph.append(f"[{last}]format=yuv420p,setsar=1[v]")
    run([*inputs, "-filter_complex", ";".join(graph), "-map", "[v]", *encode_args(out, frames)])


def prepare_splits(segments, work, out_dir, w, h):
    """Draw the still layers of every split face beat (one design per reel) with the rembg venv's Python."""
    splits = [s for s in segments if s["kind"] == "talking" and s.get("mode") == "split" and s.get("picture") and Path(s["picture"]).exists()]
    if not splits or not REMBG_PYTHON.exists():
        return
    project = Path(out_dir).resolve().parent
    design = SPLIT_DESIGNS[zlib.crc32(project.name.encode()) % len(SPLIT_DESIGNS)]
    try:
        words = json.loads((project / "transcript.json").read_text()).get("words") or []
    except (OSError, ValueError):
        words = []
    jobs = []
    for seg in splits:
        said = [x for x in words if seg["start"] - 0.05 <= float(x.get("start", -1)) < seg["end"] - 0.05]
        jobs.append({"id": seg["id"], "design": seg.get("design") or design, "w": w, "h": h, "picture": seg["picture"],
                     "label": seg.get("label") or "", "out": str(work / "split-layers"),
                     "words": [{"text": x["text"], "at": round(float(x["start"]) - seg["start"], 3)} for x in said]})
    spec = work / "split-layers.json"
    spec.write_text(json.dumps({"fonts": str(FONTS), "jobs": jobs}))
    try:
        r = subprocess.run([str(REMBG_PYTHON), "-I", str(LAYERS_SCRIPT), str(spec)], capture_output=True, text=True, timeout=600)
    except (OSError, subprocess.TimeoutExpired) as error:
        print(f"split layers skipped: {error}", file=sys.stderr)
        return
    if r.stderr.strip():
        print(r.stderr.strip()[-800:], file=sys.stderr)
    by_id = {s["id"]: s for s in splits}
    for line in r.stdout.splitlines():
        try:
            found = json.loads(line)
            by_id[found["id"]]["layers"] = found
        except (ValueError, KeyError):
            continue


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


def nearest_face(segments, seg, face_bg=True, face_loop=None, face_video=None):
    """The face video behind a picture card: the nearest face clip of this reel, else the saved face loop from an
    earlier reel (owner, 2026-12-10: reels with no face moments), or none when the blurred face is switched off."""
    if not face_bg:
        return None
    if face_video and Path(face_video).exists():
        return (face_video, float(seg["start"]))
    faces = [s for s in segments if s["kind"] == "talking" and s.get("file") and Path(s["file"]).exists()]
    if not faces:
        return face_loop if face_loop and Path(face_loop).exists() else None
    mid = (seg["start"] + seg["end"]) / 2
    return min(faces, key=lambda s: abs((s["start"] + s["end"]) / 2 - mid))["file"]


def measure_heads(segments, work):
    """Head position in each face clip (its first frames), measured once with rembg and kept next to the clip."""
    faces = [s for s in segments if s["kind"] == "talking" and s.get("file") and Path(s["file"]).exists()]
    for i, seg in enumerate(faces):
        seg["faceIndex"] = i
    todo = []
    for seg in faces:
        cache = Path(seg["file"] + ".head.json")
        try:
            seg["head"] = json.loads(cache.read_text())
        except (OSError, ValueError):
            todo.append(seg)
    if not todo or not REMBG_PYTHON.exists():
        return
    frames = {}
    for seg in todo:
        still = work / f"{seg['id']}-head.png"
        try:
            run(["-ss", "0.2", "-i", seg["file"], "-frames:v", "1", str(still)])
            frames[str(still)] = seg
        except subprocess.CalledProcessError:
            pass
    try:
        r = subprocess.run([str(REMBG_PYTHON), "-I", str(HEAD_SCRIPT), *frames], capture_output=True, text=True, timeout=600)
    except (OSError, subprocess.TimeoutExpired) as error:
        print(f"head measuring skipped: {error}", file=sys.stderr)
        return
    for line in r.stdout.splitlines():
        try:
            found = json.loads(line)
            seg = frames[found["file"]]
        except (ValueError, KeyError):
            continue
        head = {"top": min(max(found["top"], 0.02), 0.7), "x": min(max(found["x"], 0.2), 0.8), "w": min(max(found["w"], 0.12), 0.8)}
        seg["head"] = head
        Path(seg["file"] + ".head.json").write_text(json.dumps(head))


def link_build_ups(segments):
    """Build-up runs (buildsOn = the segment a step continues): the step gets that picture as "prev", the run's first
    picture is marked so it is held still too."""
    by_id = {seg["id"]: seg for seg in segments}
    for seg in segments:
        before = by_id.get(seg.get("buildsOn") or "")
        if before and before.get("file") and seg.get("file"):
            seg["prev"] = before["file"]
            if not before.get("buildsOn"):
                before["buildStart"] = True


def main():
    seg_file, out_dir, w, h, dark = sys.argv[1], Path(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
    data = json.loads(Path(seg_file).read_text())
    segments = data["segments"]
    face_bg, face_loop, face_video = data.get("faceBg", True), data.get("faceLoop"), data.get("faceVideo")
    parts = out_dir / "hybrid-parts"
    parts.mkdir(parents=True, exist_ok=True)
    measure_heads(segments, parts)
    prepare_splits(segments, parts, out_dir, w, h)
    link_build_ups(segments)
    listing = []
    for i, seg in enumerate(segments):
        out = parts / f"{seg['id']}.mp4"
        segment(seg, out, w, h, dark if dark.startswith("#") is False else "0x" + dark[1:], nearest_face(segments, seg, face_bg, face_loop, face_video), i)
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
