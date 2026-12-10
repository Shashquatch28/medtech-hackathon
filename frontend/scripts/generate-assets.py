#!/usr/bin/env python3
"""Generate the derived image assets used by the web app.

Run from the frontend folder:  python3 scripts/generate-assets.py
Needs Pillow only (no numpy). Inputs are the public-domain NEI fundus photos
in public/samples and the mock heatmaps in public/mocks; outputs go to
public/images/{fundus/round,pipeline} and src/app (icons).
"""
from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / "public"
ROUND = PUB / "images" / "fundus" / "round"
PIPE = PUB / "images" / "pipeline"
APP = ROOT / "src" / "app"

# sample photo -> (slug, matching mock heatmap)
CASES = {
    "sample-npdr.jpg": ("npdr", "heatmap-scr_001.png"),
    "sample-uncertain.jpg": ("uncertain", "heatmap-scr_002.png"),
    "sample-clean-retina.jpg": ("clean", "heatmap-scr_003.png"),
}
SIZE = 800


def square_crop(im: Image.Image) -> Image.Image:
    w, h = im.size
    s = min(w, h)
    left, top = (w - s) // 2, (h - s) // 2
    return im.crop((left, top, left + s, top + s))


def circle_mask(size: int, inset: float = 0.015, feather: float = 1.5) -> Image.Image:
    """Anti-aliased circular alpha mask (drawn 4x then downsampled)."""
    big = size * 4
    m = Image.new("L", (big, big), 0)
    pad = int(big * inset)
    ImageDraw.Draw(m).ellipse((pad, pad, big - pad, big - pad), fill=255)
    m = m.resize((size, size), Image.LANCZOS)
    return m.filter(ImageFilter.GaussianBlur(feather)) if feather else m


def ben_graham(im: Image.Image, sigma: float) -> Image.Image:
    """4*img - 4*GaussianBlur(img) + 128 (Graham, Kaggle DR 2015)."""
    blur = im.filter(ImageFilter.GaussianBlur(sigma))
    return ImageChops.subtract(im, blur, scale=0.25, offset=128)


def round_cases() -> None:
    ROUND.mkdir(parents=True, exist_ok=True)
    PIPE.mkdir(parents=True, exist_ok=True)
    mask = circle_mask(SIZE)
    for photo, (slug, heat) in CASES.items():
        src = square_crop(Image.open(PUB / "samples" / photo).convert("RGB")).resize((SIZE, SIZE), Image.LANCZOS)
        out = src.copy()
        out.putalpha(mask)
        out.save(ROUND / f"{slug}.webp", quality=88, method=6)

        hm = Image.open(PUB / "mocks" / heat).convert("RGBA")
        hm = square_crop(hm).resize((SIZE, SIZE), Image.LANCZOS)
        a = ImageChops.multiply(hm.getchannel("A"), mask)
        hm.putalpha(a)
        hm.save(ROUND / f"{slug}-heatmap.webp", quality=90, method=6)

        bg = ben_graham(src, sigma=SIZE / 30)
        bg.putalpha(circle_mask(SIZE, inset=0.04))
        bg.save(PIPE / f"ben-graham-{slug}.webp", quality=88, method=6)
        print("round", slug)

    # High-resolution normal eye for the landing hero / art.
    hd = Image.open(PUB / "images" / "fundus" / "fundus-photograph-of-normal-left-eye.jpg").convert("RGB")
    hd = square_crop(hd).resize((1200, 1200), Image.LANCZOS)
    hd.putalpha(circle_mask(1200, inset=0.02))
    hd.save(ROUND / "normal-hd.webp", quality=86, method=6)
    print("round normal-hd")


# ---------------------------------------------------------------- icons
INK = (11, 31, 51)
STOPS = [(0.0, (250, 204, 21)), (0.45, (228, 87, 46)), (1.0, (154, 42, 18))]


def lerp(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def iris_color(t: float):
    for (t0, c0), (t1, c1) in zip(STOPS, STOPS[1:]):
        if t <= t1:
            return lerp(c0, c1, (t - t0) / (t1 - t0))
    return STOPS[-1][1]


def logo_mark(size: int, full_bg: bool = False) -> Image.Image:
    """Same geometry as components/brand/logo.tsx (viewBox 40)."""
    s = size * 4
    u = s / 40
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if full_bg:
        d.rectangle((0, 0, s, s), fill=INK)  # iOS applies its own corner mask
    else:
        d.ellipse((u * 1, u * 1, u * 39, u * 39), fill=INK)
    # radial iris r=12
    r = 12 * u
    cx = cy = 20 * u
    iris = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    px = iris.load()
    for y in range(int(cy - r), int(cy + r) + 1):
        for x in range(int(cx - r), int(cx + r) + 1):
            dist = math.hypot(x - cx, y - cy) / r
            if dist <= 1:
                px[x, y] = (*iris_color(dist), 255)
    im.alpha_composite(iris)
    d = ImageDraw.Draw(im)
    pts = [(14.5 * u, 20.5 * u), (18.3 * u, 24.3 * u), (25.5 * u, 16.3 * u)]
    d.line(pts, fill="white", width=int(3 * u), joint="curve")
    for p in (pts[0], pts[-1]):
        rr = 1.5 * u
        d.ellipse((p[0] - rr, p[1] - rr, p[0] + rr, p[1] + rr), fill="white")
    return im.resize((size, size), Image.LANCZOS)


def icons() -> None:
    logo_mark(512).save(APP / "icon.png")
    logo_mark(180, full_bg=True).convert("RGB").save(APP / "apple-icon.png")
    ico = logo_mark(256)
    ico.save(APP / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    print("icons")


# ---------------------------------------------------------------- link preview + home-screen icons
FONT_DIRS = ["/usr/share/fonts/opentype/inter", "/usr/share/fonts/truetype/noto", "/usr/share/fonts/truetype/dejavu"]


def font(weight: str, size: int):
    from PIL import ImageFont
    names = {"semibold": ["Inter-SemiBold.otf", "NotoSans-SemiBold.ttf", "DejaVuSans-Bold.ttf"],
             "regular": ["Inter-Regular.otf", "NotoSans-Regular.ttf", "DejaVuSans.ttf"]}[weight]
    for d in FONT_DIRS:
        for n in names:
            f = Path(d) / n
            if f.exists():
                return ImageFont.truetype(str(f), size)
    return ImageFont.load_default()


def og_image() -> None:
    """1200x630 link preview (WhatsApp, Slack, X). Light, matches the app."""
    W, H = 1200, 630
    im = Image.new("RGB", (W, H), (255, 255, 255))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, W - 1, H - 1), outline=(226, 232, 240), width=2)
    # retina + heatmap, right side
    disc = Image.open(ROUND / "npdr.webp").convert("RGBA").resize((440, 440), Image.LANCZOS)
    heat = Image.open(ROUND / "npdr-heatmap.webp").convert("RGBA").resize((440, 440), Image.LANCZOS)
    disc = Image.alpha_composite(disc, Image.blend(Image.new("RGBA", heat.size, (0, 0, 0, 0)), heat, 0.85))
    ring = Image.new("RGBA", (472, 472), (0, 0, 0, 0))
    ImageDraw.Draw(ring).ellipse((0, 0, 471, 471), fill=(226, 232, 240, 255))
    im.paste(ring, (W - 472 - 72, (H - 472) // 2), ring)
    im.paste(disc, (W - 456 - 72, (H - 440) // 2), disc)
    # wordmark
    mark = logo_mark(64)
    im.paste(mark, (72, 72), mark)
    d.text((150, 80), "RetinaProof", font=font("semibold", 38), fill=INK)
    # headline
    d.text((72, 200), "See diabetic eye", font=font("semibold", 62), fill=INK)
    d.text((72, 272), "disease early.", font=font("semibold", 62), fill=INK)
    d.text((72, 344), "Know when the AI", font=font("semibold", 62), fill=(15, 118, 110))
    d.text((72, 416), "isn't sure.", font=font("semibold", 62), fill=(15, 118, 110))
    d.text((72, 524), "Point-of-care DR screening with a safety net", font=font("regular", 26), fill=(71, 85, 105))
    im.save(APP / "opengraph-image.jpg", quality=88, optimize=True, progressive=True)
    (APP / "opengraph-image.alt.txt").write_text("RetinaProof: diabetic retinopathy screening that knows when not to guess. Fundus photograph with a Grad-CAM heatmap.")
    print("og image")


def pwa_icons() -> None:
    out = PUB / "icons"
    out.mkdir(parents=True, exist_ok=True)
    for size in (192, 512):
        logo_mark(size).save(out / f"icon-{size}.png")
    # maskable: full-bleed ink with the mark inside the 80% safe zone
    m = Image.new("RGBA", (512, 512), (*INK, 255))
    inner = logo_mark(320)
    m.alpha_composite(inner, (96, 96))
    m.save(out / "maskable-512.png")
    print("pwa icons")


if __name__ == "__main__":
    round_cases()
    icons()
    og_image()
    pwa_icons()
