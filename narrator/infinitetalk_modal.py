"""
InfiniteTalk (talking-portrait video) on Modal, using ComfyUI + Kijai's WanVideoWrapper.

ONE-TIME SETUP (run these from the folder this file is in):
    pip install modal
    python3 -m modal setup                                 # already done if you're logged in
    modal run infinitetalk_modal.py::download_models       # ~35 GB, CPU only, 15-40 min

TEST IN THE BROWSER:
    modal serve infinitetalk_modal.py::ui_app
    -> open the "ui" link it prints, then Workflow > Browse > "infinitetalk_reels.json"
    -> upload your portrait + a short audio clip, press Run
    -> press Ctrl+C in the terminal when done (an open session keeps billing)

EXPORT THE WORKFLOW FOR BATCHING:
    In the browser: Workflow > Export (API)  -> save as  workflow_api.json  next to this file

PRACTIREEL (2026-12-14): the server deploys this app once per Modal account (modal deploy infinitetalk_modal.py::app)
and calls Renderer.render by name through infinitetalk_call.py, so no new app is made per clip.

BATCH RENDER A FOLDER OF AUDIO CLIPS:
    modal run infinitetalk_modal.py::batch --image monk.png --audio-dir hooks --out-dir renders
    optional: --prompt "..." --width 480 --height 832 --workflow workflow_api.json
"""

import json
import pathlib
import subprocess
import time
import uuid

import modal

# ----------------------------------------------------------------------------------
# SETTINGS
# ----------------------------------------------------------------------------------
GPU = ["L40S", "A100-80GB", "H100"]  # first free one wins (an L40S queue once took 20+ min); all fit the model without block swap
MAX_GPUS = 3          # GPUs at once: PractiReel sends a reel's 3 face clips together to the deployed app (2026-12-14)
DEFAULT_PROMPT = (
    "an elderly Indian monk with a calm expression speaking directly to the camera, "
    "natural lip movement, subtle head motion, soft warm light"
)
# Motion controls (lower = calmer face). audio_scale drives how strongly the voice moves the face.
AUDIO_SCALE = 0.8
AUDIO_CFG = 0.8            # audio guidance (workflow default 1.0); lower = less over-expressive face
SMOOTH_TRANSIENTS = False  # off (owner, 2026-12-11, setting B): its low-pass hides the consonants the lips follow
NATURAL_AUDIO_CFG = 2.0    # audio guidance for the natural face: InfiniteTalk's value with a speed LoRA (setting B)
# Setting B (owner, 2026-12-11), from the InfiniteTalk, lightx2v and WanVideoWrapper research, over Kijai's example:
# LCM, 4 steps, shift 5, which is what the lightx2v LoRA was distilled for. dpm++_sde at shift 11 smoothed the skin
# and let the face drift. sdpa replaces sageattention 1.0.6, which has a bug that weakens the start image. colormatch
# keeps the skin tone on the photo. Experiments pass --tweaks on top of these.
LIVE_TWEAKS = {"attention": "sdpa", "scheduler": "lcm", "steps": 4, "shift": 5, "colormatch": "mkl"}
CALM_NEGATIVE = ("exaggerated facial expressions, grimacing, raised eyebrows, wide open mouth, "
                 "head bobbing, fast head movement, overacting, ")
# ----------------------------------------------------------------------------------

COMFY = "/root/comfy/ComfyUI"
MODELS = "/models"

vol = modal.Volume.from_name("infinitetalk-models", create_if_missing=True)


def _patch_example_workflow():
    """Runs at image build time: makes Kijai's InfiniteTalk example ready for Linux + Reels."""
    src = pathlib.Path(
        f"{COMFY}/custom_nodes/ComfyUI-WanVideoWrapper/example_workflows/"
        "wanvideo_2_1_14B_I2V_InfiniteTalk_example_03.json"
    )
    wf = json.loads(src.read_text())
    for node in wf["nodes"]:
        vals = node.get("widgets_values")
        if isinstance(vals, list):
            # Windows paths -> Linux paths
            node["widgets_values"] = [v.replace("\\", "/") if isinstance(v, str) else v for v in vals]
        t, title = node["type"], node.get("title")
        if t == "INTConstant" and title == "Width":
            node["widgets_values"] = [480]           # vertical 9:16-ish for Reels/Shorts
        if t == "INTConstant" and title == "Height":
            node["widgets_values"] = [832]
        if t == "WanVideoTextEncodeCached":
            node["widgets_values"][2] = DEFAULT_PROMPT
        if t == "VHS_VideoCombine" and isinstance(vals, dict):
            vals["save_output"] = True
            vals["filename_prefix"] = "InfiniteTalk"
            vals.pop("videopreview", None)
    dst = pathlib.Path(f"{COMFY}/user/default/workflows/infinitetalk_reels.json")
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text(json.dumps(wf, indent=2))


def _patch_wav2vec_hidden_states():
    """Runs at image build time.

    WanVideoWrapper's InfiniteTalk audio node reads `wav2vec2(...).hidden_states[1:]`
    (one tensor per encoder layer). With transformers 5.x that field is None because
    per-layer outputs are only captured by the library's own top-level model. Collect
    each encoder layer's output with forward hooks instead; works on any version.
    """
    import re

    path = pathlib.Path(f"{COMFY}/custom_nodes/ComfyUI-WanVideoWrapper/multitalk/nodes.py")
    src = path.read_text()
    call = re.search(r"^(?P<ind>[ \t]*)embeddings = wav2vec2\((?P<args>.*output_hidden_states=True)\)\s*$",
                     src, re.M)
    if not call:
        raise RuntimeError("wav2vec2 call not found in multitalk/nodes.py - wrapper changed, re-check the patch")
    ind = call.group("ind")
    hooked = "\n".join([
        f"{ind}_layer_outs = []",
        f"{ind}_hooks = [_l.register_forward_hook(lambda _m, _i, _o: _layer_outs.append("
        f"_o[0] if isinstance(_o, tuple) else _o)) for _l in wav2vec2.encoder.layers]",
        f"{ind}try:",
        f"{ind}    embeddings = wav2vec2({call.group('args')})",
        f"{ind}finally:",
        f"{ind}    for _h in _hooks:",
        f"{ind}        _h.remove()",
    ])
    src = src[:call.start()] + hooked + src[call.end():]
    old = "torch.stack(embeddings.hidden_states[1:], dim=1)"
    if old not in src:
        raise RuntimeError("hidden_states stack not found in multitalk/nodes.py - re-check the patch")
    src = src.replace(old, "torch.stack(embeddings.hidden_states[1:] "
                           "if getattr(embeddings, 'hidden_states', None) is not None else _layer_outs, dim=1)")
    path.write_text(src)
    print("patched", path)


NODES = [
    "https://github.com/kijai/ComfyUI-WanVideoWrapper",
    "https://github.com/Kosinkadink/ComfyUI-VideoHelperSuite",
    "https://github.com/kijai/ComfyUI-KJNodes",
    "https://github.com/kijai/ComfyUI-MelBandRoFormer",
]

image = (
    modal.Image.debian_slim(python_version="3.11")
    .apt_install("git", "ffmpeg", "libgl1", "libglib2.0-0")
    .pip_install("comfy-cli", "huggingface_hub", "requests")
    .run_commands("comfy --skip-prompt install --fast-deps --nvidia")
    .run_commands(
        *[f"cd {COMFY}/custom_nodes && git clone --depth 1 {url}" for url in NODES],
        *[
            f"cd {COMFY}/custom_nodes/{url.rsplit('/', 1)[1]} && "
            "(test -f requirements.txt && pip install -r requirements.txt || true)"
            for url in NODES
        ],
    )
    .pip_install("sageattention==1.0.6")  # faster attention; workflow uses "sageattn"
    # Newer ComfyUI no longer installs torchaudio, and torchaudio stopped at 2.11 (torch here is newer).
    # The nodes only use torchaudio.functional.resample (pure Python), so install it without deps.
    .run_commands(
        "pip install --no-deps torchaudio==2.11.0 --index-url https://download.pytorch.org/whl/cu126",
        "python -c \"import torch, torchaudio.functional as F; "
        "print('torchaudio ok', F.resample(torch.zeros(1, 16000), 16000, 8000).shape)\"",
    )
    # transformers 5.x no longer fills hidden_states for WanVideoWrapper's wav2vec subclass
    .run_function(_patch_wav2vec_hidden_states)
    # Models live in the Modal Volume; point ComfyUI's models folder at it
    .run_commands(f"rm -rf {COMFY}/models && ln -s {MODELS} {COMFY}/models")
    .run_function(_patch_example_workflow)
)

app = modal.App("infinitetalk", image=image)
# The browser UI is a separate app, so a batch run never exposes (or wakes) a second GPU container.
ui_app = modal.App("infinitetalk-ui", image=image)

# ----------------------------------------------------------------------------------
# 1) DOWNLOAD MODELS ONCE INTO THE VOLUME
# ----------------------------------------------------------------------------------
# (repo, filename pattern, folder inside ComfyUI/models)
MODEL_FILES = [
    ("city96/Wan2.1-I2V-14B-480P-gguf", "wan2.1-i2v-14b-480p-Q8_0.gguf", "diffusion_models/WanVideo"),
    ("Kijai/WanVideo_comfy_GGUF", "*InfiniteTalk_Single*Q8*.gguf", "diffusion_models/WanVideo/InfiniteTalk"),
    ("Kijai/WanVideo_comfy", "Wan2_1_VAE_bf16.safetensors", "vae/wanvideo"),
    ("Kijai/WanVideo_comfy", "umt5-xxl-enc-bf16.safetensors", "text_encoders"),
    ("Comfy-Org/Wan_2.1_ComfyUI_repackaged", "clip_vision_h.safetensors", "clip_vision"),
    ("Kijai/WanVideo_comfy", "lightx2v_I2V_14B_480p_cfg_step_distill_rank64_bf16.safetensors",
     "loras/WanVideo/Lightx2v"),
    ("Kijai/MelBandRoFormer_comfy", "MelBandRoformer_fp16.safetensors", "diffusion_models/MelBandRoFormer"),
]


@app.function(volumes={MODELS: vol}, timeout=3 * 3600, cpu=4, memory=8192)
def download_models():
    import fnmatch
    import shutil

    from huggingface_hub import hf_hub_download, list_repo_files, snapshot_download

    cache = pathlib.Path(MODELS) / ".hf_tmp"
    for repo, pattern, sub in MODEL_FILES:
        files = list_repo_files(repo)
        matches = [f for f in files if fnmatch.fnmatch(f.rsplit("/", 1)[-1].lower(), pattern.lower())]
        if not matches:
            raise RuntimeError(f"No file matching {pattern} in {repo}. Files: {files[:50]}")
        remote = sorted(matches, key=len)[0]
        dest = pathlib.Path(MODELS) / sub / remote.rsplit("/", 1)[-1]
        if dest.exists():
            print(f"✓ already have {dest.name}")
            continue
        print(f"↓ {repo}/{remote}")
        path = hf_hub_download(repo, remote, local_dir=cache)
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(path, dest)
        vol.commit()

    # Audio model used by the workflow's "DownloadAndLoadWav2VecModel" node
    w2v = pathlib.Path(MODELS) / "transformers/TencentGameMate/chinese-wav2vec2-base"
    if not w2v.exists():
        print("↓ TencentGameMate/chinese-wav2vec2-base")
        snapshot_download("TencentGameMate/chinese-wav2vec2-base", ignore_patterns=["*.pt"], local_dir=w2v)

    shutil.rmtree(cache, ignore_errors=True)
    vol.commit()
    print("\nAll models ready:")
    subprocess.run(f"du -sh {MODELS}/* | sort -h", shell=True)


# ----------------------------------------------------------------------------------
# 2) BROWSER UI (modal serve)
# ----------------------------------------------------------------------------------
@ui_app.function(gpu=GPU, volumes={MODELS: vol}, memory=65536, max_containers=1,
              timeout=3600, scaledown_window=300)
@modal.concurrent(max_inputs=20)
@modal.web_server(8000, startup_timeout=300)
def ui():
    subprocess.Popen(f"cd {COMFY} && python main.py --listen 0.0.0.0 --port 8000", shell=True)


# ----------------------------------------------------------------------------------
# 3) BATCH RENDERER
# ----------------------------------------------------------------------------------
# scaledown_window 120 s (owner, 2026-12-15, warm GPU): PractiReel sends a reel's face clips one after another, so the
# machine stays up between them and the model is loaded once (server/modal-accounts.ts WARM_MS is a bit shorter).
@app.cls(gpu=GPU, volumes={MODELS: vol}, memory=65536, timeout=3600,
         scaledown_window=120, max_containers=MAX_GPUS)
class Renderer:
    @modal.enter()
    def start(self):
        import requests

        subprocess.Popen(f"cd {COMFY} && python main.py --listen 127.0.0.1 --port 8188", shell=True)
        for _ in range(300):
            try:
                if requests.get("http://127.0.0.1:8188/system_stats", timeout=2).ok:
                    return
            except Exception:
                pass
            time.sleep(1)
        raise RuntimeError("ComfyUI did not start")

    @modal.method()
    def render(self, workflow: dict, image_name: str, image_bytes: bytes,
               audio_name: str, audio_bytes: bytes, prompt: str, width: int, height: int,
               audio_scale: float = AUDIO_SCALE, smooth: bool = SMOOTH_TRANSIENTS, natural: bool = True,
               tweaks: dict | None = None) -> bytes:
        import requests

        inp = pathlib.Path(f"{COMFY}/input")
        inp.mkdir(exist_ok=True)
        (inp / image_name).write_bytes(image_bytes)
        (inp / audio_name).write_bytes(audio_bytes)

        prefix = f"batch_{uuid.uuid4().hex[:8]}"
        wf = json.loads(json.dumps(workflow))
        for node in wf.values():
            ct, ins, title = node.get("class_type"), node.get("inputs", {}), node.get("_meta", {}).get("title")
            if ct == "LoadImage":
                ins["image"] = image_name
            elif ct == "LoadAudio":
                ins["audio"] = audio_name
            elif ct == "WanVideoTextEncodeCached":
                if prompt:
                    ins["positive_prompt"] = prompt
                # natural (default here, owner's approved setting "A", 2026-12-01): no "calm" negatives, audio guidance 1.0.
                # The calm monk settings stay only in ~/story-reels (Ramayana).
                if not natural and CALM_NEGATIVE not in ins.get("negative_prompt", ""):
                    ins["negative_prompt"] = CALM_NEGATIVE + ins.get("negative_prompt", "")
            elif ct == "MultiTalkWav2VecEmbeds":
                ins["audio_scale"] = audio_scale
                ins["audio_cfg_scale"] = NATURAL_AUDIO_CFG if natural else AUDIO_CFG
                ins["smooth_transients"] = smooth
            elif ct == "INTConstant" and title == "Width":
                ins["value"] = width
            elif ct == "INTConstant" and title == "Height":
                ins["value"] = height
            elif ct == "WanVideoBlockSwap":
                ins["blocks_to_swap"] = 0          # whole model fits in 48 GB -> faster
            elif ct == "VHS_VideoCombine":
                ins["save_output"] = True
                ins["filename_prefix"] = prefix

        _apply_tweaks(wf, {**LIVE_TWEAKS, **(tweaks or {})})
        r = requests.post("http://127.0.0.1:8188/prompt",
                          json={"prompt": wf, "client_id": prefix}, timeout=30)
        if not r.ok:
            raise RuntimeError(f"ComfyUI rejected the workflow: {r.text[:2000]}")
        pid = r.json()["prompt_id"]
        t0 = time.time()

        while True:
            h = requests.get(f"http://127.0.0.1:8188/history/{pid}", timeout=30).json()
            if pid in h:
                status = h[pid].get("status", {})
                if status.get("status_str") == "error":
                    raise RuntimeError(json.dumps(status.get("messages", []))[:3000])
                if status.get("completed"):
                    print(f"rendered {audio_name} in {time.time() - t0:.0f}s on {GPU}")
                    break
            time.sleep(3)

        vids = sorted(pathlib.Path(f"{COMFY}/output").rglob(f"{prefix}*.mp4"))
        if not vids:
            raise RuntimeError("Finished but no MP4 found - is VHS_VideoCombine in the workflow?")
        with_audio = [v for v in vids if v.stem.endswith("-audio")]
        return (with_audio or vids)[-1].read_bytes()


def _apply_tweaks(wf: dict, tweaks: dict):
    """Settings over the exported workflow: LIVE_TWEAKS always, then a test's --tweaks.
    keys: attention, scheduler, steps, shift, cfg, audio_cfg, smooth, colormatch, lora_strength, no_lora."""
    for node in wf.values():
        ct, ins = node.get("class_type"), node.get("inputs", {})
        if ct == "WanVideoModelLoader":
            if "attention" in tweaks:
                ins["attention_mode"] = tweaks["attention"]
            if tweaks.get("no_lora"):
                ins.pop("lora", None)
        elif ct == "WanVideoSampler":
            for key in ("scheduler", "steps", "shift", "cfg"):
                if key in tweaks:
                    ins[key] = tweaks[key]
        elif ct == "MultiTalkWav2VecEmbeds":
            if "audio_cfg" in tweaks:
                ins["audio_cfg_scale"] = tweaks["audio_cfg"]
            if "smooth" in tweaks:
                ins["smooth_transients"] = bool(tweaks["smooth"])
        elif ct == "WanVideoImageToVideoMultiTalk" and "colormatch" in tweaks:
            ins["colormatch"] = tweaks["colormatch"]
        elif ct == "WanVideoLoraSelect" and "lora_strength" in tweaks:
            ins["strength"] = tweaks["lora_strength"]


def _trim_to_audio(video: pathlib.Path, audio: pathlib.Path):
    """The model renders in fixed-size chunks, so videos run ~2 s past the audio. Cut them to the audio length."""
    import shutil
    if not shutil.which("ffmpeg"):
        return
    dur = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                          str(audio)], capture_output=True, text=True).stdout.strip()
    if not dur:
        return
    tmp = video.with_suffix(".trim.mp4")
    r = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(video), "-t", f"{float(dur) + 0.2:.2f}",
                        "-c:v", "libx264", "-crf", "18", "-preset", "fast", "-pix_fmt", "yuv420p",
                        "-c:a", "aac", "-b:a", "192k", str(tmp)])
    if r.returncode == 0:
        tmp.replace(video)


@app.local_entrypoint()
def batch(image: str, audio_dir: str, out_dir: str = "renders",
          workflow: str = "workflow_api.json", prompt: str = DEFAULT_PROMPT,
          width: int = 480, height: int = 832,
          audio_scale: float = AUDIO_SCALE, smooth: bool = SMOOTH_TRANSIENTS, natural: bool = True,
          tweaks: str = "", gpu: str = "", timeout: int = 0):
    wf = json.loads(pathlib.Path(workflow).read_text())
    if "nodes" in wf:
        raise SystemExit("That's the normal workflow file. In ComfyUI use Workflow > Export (API) instead.")

    img = pathlib.Path(image)
    clips = sorted(p for p in pathlib.Path(audio_dir).iterdir()
                   if p.suffix.lower() in {".mp3", ".wav", ".m4a", ".flac", ".ogg"})
    if not clips:
        raise SystemExit(f"No audio files in {audio_dir}")
    out = pathlib.Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)

    todo = [c for c in clips if not (out / f"{c.stem}.mp4").exists()]
    print(f"{len(clips)} clips, {len(clips) - len(todo)} already rendered, {len(todo)} to go on {GPU}")

    print(f"audio_scale={audio_scale} smooth_transients={smooth}")
    extra = json.loads(tweaks) if tweaks else None
    if extra:
        print(f"tweaks={extra}")
    args = [(wf, img.name, img.read_bytes(), c.name, c.read_bytes(), prompt, width, height, audio_scale, smooth, natural, extra)
            for c in todo]
    options = {**({"gpu": gpu} if gpu else {}), **({"timeout": timeout} if timeout else {})}
    renderer = (Renderer.with_options(**options) if options else Renderer)()
    for clip, video in zip(todo, renderer.render.starmap(args, return_exceptions=True)):
        if isinstance(video, Exception):
            print(f"✗ {clip.name}: {video}")
            continue
        dst = out / f"{clip.stem}.mp4"
        dst.write_bytes(video)
        _trim_to_audio(dst, clip)
        print(f"✓ {out / (clip.stem + '.mp4')}")
