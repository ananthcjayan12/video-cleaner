"""Still layers for a split-screen face beat in a hybrid reel (owner, 2026-12-09: designs "editorial", "overlap" and
"cinematic", picked per reel). hybrid_base.py lays the moving AI face under these with ffmpeg.

usage: <rembg venv python> -I split_layers.py jobs.json
jobs.json: {"fonts": dir, "jobs": [{"id", "design", "w", "h", "picture", "label", "words": [{"text", "at"}], "out": dir}]}
Prints one JSON line per job: {"id", "bg", "face": {x, y, w, h, mask, shade, zoom}, "card": {path, x, y, rise} | null,
"subs": [{path, x, y, from, to}]} (subtitle x/y are inside the face panel; from/to are seconds into the beat).

PIL with libraqm is needed for Malayalam (ffmpeg's drawtext breaks Malayalam letters), hence the rembg venv.
"""
import json
import math
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

LATIN = re.compile(r"[A-Za-z]")
# Malayalam letters (with the zero-width joiners) go in the Malayalam font even inside an English word such as
# "Clinic-കൾ": Comfortaa has no Malayalam, and PIL has no fallback, so they drew as empty boxes (2026-12-12).
MALAYALAM_RUN = re.compile(r"([\u0D00-\u0D7F\u200C\u200D]+)")
YELLOW, WHITE, TEAL = (255, 214, 10, 255), (255, 255, 255, 255), (0, 200, 180, 255)


class Fonts:
    def __init__(self, folder):
        self.folder, self.cache = Path(folder), {}

    def get(self, name, size, weight=None):
        key = (name, size, weight)
        if key not in self.cache:
            f = ImageFont.truetype(str(self.folder / name), size, layout_engine=ImageFont.Layout.RAQM)
            if weight:
                try:
                    f.set_variation_by_axes([weight])
                except Exception:
                    pass
            self.cache[key] = f
        return self.cache[key]


def rounded_mask(w, h, r, corners=(True, True, True, True)):
    m = Image.new("L", (w, h), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), r, fill=255, corners=corners)
    return m


def cover(img, w, h):
    s = max(w / img.width, h / img.height)
    r = img.resize((max(w, round(img.width * s)), max(h, round(img.height * s))), Image.LANCZOS)
    x, y = (r.width - w) // 2, (r.height - h) // 2
    return r.crop((x, y, x + w, y + h))


def shade(w, h, height, strength):
    """Dark gradient at the bottom of the face panel so the subtitle reads."""
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    g = Image.new("L", (1, height))
    g.putdata([int(255 * strength * (i / height) ** 1.6) for i in range(height)])
    band = Image.new("RGBA", (w, height), (0, 0, 0, 255))
    band.putalpha(g.resize((w, height)))
    out.alpha_composite(band, (0, h - height))
    return out


def with_shadow(card, blur, off, alpha):
    """card on a transparent sheet with its soft shadow; returns (sheet, pad) where the card sits at (pad, pad)."""
    pad = blur * 3 + max(abs(off[0]), abs(off[1]))
    sheet = Image.new("RGBA", (card.width + 2 * pad, card.height + 2 * pad), (0, 0, 0, 0))
    a = card.split()[3].point(lambda v: v * alpha // 255)
    blk = Image.new("RGBA", card.size, (0, 0, 0, 255))
    blk.putalpha(a)
    sheet.alpha_composite(blk, (pad + off[0], pad + off[1]))
    sheet = sheet.filter(ImageFilter.GaussianBlur(blur))
    sheet.alpha_composite(card, (pad, pad))
    return sheet, pad


def chip(fonts, text, s, fill, color):
    f = fonts.get("PlusJakartaSans-VF.ttf", round(32 * s), 800)
    box = ImageDraw.Draw(Image.new("RGBA", (4, 4))).textbbox((0, 0), text, font=f)
    px, py = round(24 * s), round(12 * s)
    img = Image.new("RGBA", (box[2] - box[0] + 2 * px, box[3] - box[1] + 2 * py), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((0, 0, img.width - 1, img.height - 1), img.height // 2, fill=fill)
    d.text((px - box[0], py - box[1]), text, font=f, fill=color)
    return img


# ---- subtitles: one picture per word said (said words full colour, the rest dimmed), like the glass captions ----

# One look for every design (owner, 2026-12-11, from Dr. Salima's reel): hand-drawn Chilanka for Malayalam, round
# Comfortaa Bold for English, white with English words in gold, no outline, a soft dark shadow. Both fonts are thin, so
# each word is thickened with a stroke in its own colour ("thicken" x size).
GOLD = (247, 194, 46, 255)
CAPTION = {"font": "Chilanka-Regular.ttf", "weight": None, "thicken": 0.025,
           "latinFont": "Comfortaa-VF.ttf", "latinWeight": 700, "latinThicken": 0.03,
           "size": 96, "fill": WHITE, "key": GOLD, "shadow": True}
STYLES = {"overlap": CAPTION, "editorial": CAPTION, "cinematic": CAPTION}


def word_runs(text, d, f, fk, ml_stroke, en_stroke):
    """[(text, font, stroke, dx)]: a Malayalam word is one run in the Malayalam font; a word with English letters is
    English font, except its Malayalam letters (a suffix like "-കൾ"), which keep the Malayalam font."""
    if not LATIN.search(text):
        return [(text, f, ml_stroke, 0.0)]
    runs, dx = [], 0.0
    for part in MALAYALAM_RUN.split(text):
        if not part:
            continue
        ml = bool(MALAYALAM_RUN.fullmatch(part))
        ff, stroke = (f, ml_stroke) if ml else (fk, en_stroke)
        runs.append((part, ff, stroke, dx))
        dx += d.textlength(part, font=ff)
    return runs


def runs_box(runs, d):
    """The ink box of a word's runs drawn side by side from x 0."""
    boxes = [d.textbbox((dx, 0), t, font=ff, stroke_width=st) for t, ff, st, dx in runs]
    return (math.floor(min(b[0] for b in boxes)), math.floor(min(b[1] for b in boxes)), math.ceil(max(b[2] for b in boxes)), math.ceil(max(b[3] for b in boxes)))


def lines_of(words, fonts, st, s, max_w):
    """Words -> up to 2 lines that fit max_w (smaller type if needed): [(font, [(word, font, width, box)])], gap."""
    for shrink in (1.0, 0.9, 0.8, 0.72, 0.64):
        base = round(st["size"] * s * shrink)
        f = fonts.get(st["font"], base, st["weight"])
        fk = fonts.get(st["latinFont"], base, st["latinWeight"])
        d = ImageDraw.Draw(Image.new("RGBA", (4, 4)))
        gap = round(base * 0.26)
        items = []
        ml_stroke = max(1, round(base * st["thicken"]))
        en_stroke = max(1, round(base * st["latinThicken"]))
        for w in words:
            runs = word_runs(w["text"], d, f, fk, ml_stroke, en_stroke)
            box = runs_box(runs, d)
            items.append((w, runs, box[2] - box[0], box, max(r[2] for r in runs)))
        lines, line, used = [], [], 0
        for it in items:
            if line and used + gap + it[2] > max_w:
                lines.append(line)
                line, used = [], 0
            used += (gap if line else 0) + it[2]
            line.append(it)
        if line:
            lines.append(line)
        if len(lines) <= 2:
            return lines, gap, base
    return lines[:2], gap, base


def subtitle_states(words, fonts, design, s, panel_w, out, prefix):
    """One transparent picture per word said; returns (pictures, width, height)."""
    st = STYLES[design]
    lines, gap, base = lines_of(words, fonts, st, s, int(panel_w * 0.86))
    stroke = max(it[4] for line in lines for it in line)
    line_h = round(base * 1.32)
    pad_x, pad_y = round(base * 0.7), round(base * 0.38)
    text_w = max(sum(it[2] for it in line) + gap * (len(line) - 1) for line in lines)
    width = min(panel_w, text_w + 2 * pad_x + 2 * stroke + 20)
    height = line_h * len(lines) + 2 * pad_y + 2 * stroke + 20
    flat = [it for line in lines for it in line]
    pictures = []
    for said in range(len(flat)):
        img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        if st.get("shadow"):
            sh = Image.new("RGBA", img.size, (0, 0, 0, 0))
        y = pad_y + stroke + 10
        n = 0
        for line in lines:
            lw = sum(it[2] for it in line) + gap * (len(line) - 1)
            x = (width - lw) / 2
            for w, runs, wd, box, _ in line:
                key = bool(LATIN.search(w["text"]))
                color = st["key"] if key else st["fill"]
                if n > said:
                    color = color[:3] + (140,)
                ty = y + (line_h - (box[3] - box[1])) / 2 - box[1]
                for text, ff, ws, dx in runs:
                    if st.get("shadow"):
                        ImageDraw.Draw(sh).text((x - box[0] + dx, ty + base * 0.06), text, font=ff, fill=(0, 0, 0, 160), stroke_width=ws, stroke_fill=(0, 0, 0, 160))
                    d.text((x - box[0] + dx, ty), text, font=ff, fill=color, stroke_width=ws, stroke_fill=color)
                x += wd + gap
                n += 1
            y += line_h
        if st.get("shadow"):
            sh = sh.filter(ImageFilter.GaussianBlur(7 * s))
            sh.alpha_composite(img)
            img = sh
        path = out / f"{prefix}-sub-{said:02d}.png"
        img.save(path)
        pictures.append(str(path))
    return pictures, width, height


def layers(job, fonts):
    w, h, design = int(job["w"]), int(job["h"]), job["design"]
    s = w / 1080
    out = Path(job["out"])
    out.mkdir(parents=True, exist_ok=True)
    prefix = f"{job['id']}-{design}"
    picture = Image.open(job["picture"]).convert("RGB")
    label = (job.get("label") or "").strip().upper()[:22]
    bg = Image.new("RGBA", (w, h), (11, 11, 12, 255))
    card = None
    if design == "editorial":
        # the face edge to edge on top (rounded bottom corners), the picture as a card on warm paper with a label
        bg = Image.new("RGBA", (w, h), (246, 240, 230, 255))
        fx, fy, fw, fh, r = 0, 0, w, round(1180 * h / 1920), round(64 * s)
        mask = rounded_mask(fw, fh, r, (False, False, True, True))
        sh, sub_center = shade(fw, fh, round(440 * s), 0.62), fh - round(170 * s)
        cw, ch = w - 2 * round(56 * s), h - fh - 2 * round(44 * s)
        pic = cover(picture, cw, ch).convert("RGBA")
        pic.putalpha(rounded_mask(cw, ch, round(36 * s)))
        if label:
            pic.alpha_composite(chip(fonts, label, s, (17, 17, 17, 235), (255, 255, 255, 255)), (round(28 * s), round(28 * s)))
        sheet, pad = with_shadow(pic, round(24 * s), (0, round(12 * s)), 90)
        card = (sheet, round(56 * s) - pad, fh + round(44 * s) - pad, round(70 * s))
        zoom = 1.0
    elif design == "overlap":
        # a tall face panel; the picture as a white-edged card, slightly tilted, overlapping its bottom
        fx = fy = round(12 * s)
        fw, fh, r = w - 2 * fx, round(1230 * h / 1920), round(44 * s)
        mask = rounded_mask(fw, fh, r)
        sh, sub_center = shade(fw, fh, round(480 * s), 0.6), fh - round(300 * s)
        cw, ch, b = round(900 * s), round(640 * s), round(10 * s)
        pic = cover(picture, cw, ch).convert("RGBA")
        pic.putalpha(rounded_mask(cw, ch, round(34 * s)))
        framed = Image.new("RGBA", (cw + 2 * b, ch + 2 * b), (0, 0, 0, 0))
        ImageDraw.Draw(framed).rounded_rectangle((0, 0, framed.width - 1, framed.height - 1), round(34 * s) + b, fill=(255, 255, 255, 255))
        framed.alpha_composite(pic, (b, b))
        tilted = framed.rotate(-2.5, resample=Image.BICUBIC, expand=True)
        sheet, pad = with_shadow(tilted, round(30 * s), (0, round(18 * s)), 150)
        card = (sheet, (w - tilted.width) // 2 - pad, fy + fh - round(70 * s) - pad, round(90 * s))
        zoom = 1.0
    else:
        # cinematic: black, thin teal glow around both panels, a tier/label chip on the picture
        bg = Image.new("RGBA", (w, h), (0, 0, 0, 255))
        fx = fy = round(22 * s)
        fw, fh, r = w - 2 * fx, round(1120 * h / 1920), round(40 * s)
        gap = round(22 * s)
        px_, py_, pw_, ph_ = fx, fy + fh + gap, fw, h - fy - fh - gap - fy
        glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        gd = ImageDraw.Draw(glow)
        for (x, y, ww, hh) in ((fx, fy, fw, fh), (px_, py_, pw_, ph_)):
            gd.rounded_rectangle((x - 3, y - 3, x + ww + 2, y + hh + 2), r + 2, outline=TEAL, width=max(2, round(4 * s)))
        bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(6 * s)))
        bg.alpha_composite(glow)
        mask = rounded_mask(fw, fh, r)
        sh, sub_center = shade(fw, fh, round(300 * s), 0.35), fh - round(125 * s)
        pic = cover(picture, pw_, ph_).convert("RGBA")
        pic.putalpha(rounded_mask(pw_, ph_, r))
        if label:
            pic.alpha_composite(chip(fonts, label, s * 1.15, YELLOW, (20, 14, 0, 255)), (round(30 * s), round(30 * s)))
        card = (pic, px_, py_, round(50 * s))
        zoom = 1.08
    bg_path, mask_path, shade_path = out / f"{prefix}-bg.png", out / f"{prefix}-mask.png", out / f"{prefix}-shade.png"
    bg.convert("RGB").save(bg_path)
    mask.save(mask_path)
    sh.save(shade_path)
    result = {"id": job["id"], "bg": str(bg_path),
              "face": {"x": fx, "y": fy, "w": fw, "h": fh, "mask": str(mask_path), "shade": str(shade_path), "zoom": zoom}, "card": None, "subs": []}
    if card:
        card_path = out / f"{prefix}-card.png"
        card[0].save(card_path)
        result["card"] = {"path": str(card_path), "x": card[1], "y": card[2], "rise": card[3]}
    words = [w for w in job.get("words") or [] if str(w.get("text", "")).strip()]
    if words:
        pictures, sw, shh = subtitle_states(words, fonts, design, s, fw, out, prefix)
        x, y = (fw - sw) // 2, sub_center - shh // 2
        times = [max(0.0, float(w["at"])) for w in words]
        for i, path in enumerate(pictures):
            result["subs"].append({"path": path, "x": x, "y": y, "from": 0.0 if i == 0 else times[i], "to": times[i + 1] if i + 1 < len(times) else 9999.0})
    return result


def main():
    spec = json.loads(Path(sys.argv[1]).read_text())
    fonts = Fonts(spec["fonts"])
    for job in spec["jobs"]:
        try:
            print(json.dumps(layers(job, fonts)), flush=True)
        except Exception as error:  # one beat failing must not stop the others (hybrid_base falls back for it)
            print(f"split_layers: {job.get('id')}: {error}", file=sys.stderr)


if __name__ == "__main__":
    main()
