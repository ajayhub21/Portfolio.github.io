"""Generate the optimized image assets served from /public.

Source photos live in design/source-images (not deployed). Run:

    python scripts/optimize-images.py

Outputs WebP images, the Open Graph card and touch icons into public/.
Requires Pillow (pip install pillow).
"""

from __future__ import annotations

import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "design" / "source-images"
OUT = ROOT / "public"
IMG = OUT / "images"

BG = (10, 10, 11)
TEXT = (237, 237, 236)
MUTED = (161, 161, 166)
ACCENT = (255, 122, 69)


def load(name: str) -> Image.Image:
    im = Image.open(SRC / name)
    im = ImageOps.exif_transpose(im)
    return im.convert("RGBA") if im.mode in ("P", "RGBA", "LA") else im.convert("RGB")


def save_webp(im: Image.Image, path: Path, quality: int = 78) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, "WEBP", quality=quality, method=6)
    print(f"  {path.relative_to(ROOT)}  {path.stat().st_size // 1024} KB  {im.size}")


def crop_ratio(im: Image.Image, ratio: float, focus_y: float = 0.4) -> Image.Image:
    """Crop to width/height ratio, keeping the horizontal centre and a vertical focus."""
    w, h = im.size
    if w / h > ratio:
        nw = int(h * ratio)
        left = (w - nw) // 2
        return im.crop((left, 0, left + nw, h))
    nh = int(w / ratio)
    top = int(max(0, min(h - nh, h * focus_y - nh / 2)))
    return im.crop((0, top, w, top + nh))


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    fonts = Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"
    candidates = (
        ["seguisb.ttf", "segoeuib.ttf", "arialbd.ttf"] if bold else ["segoeui.ttf", "arial.ttf"]
    )
    for name in candidates:
        if (fonts / name).exists():
            return ImageFont.truetype(str(fonts / name), size)
    return ImageFont.load_default(size)


def portrait() -> None:
    im = load("ajay2.png")
    for width in (400, 720):
        save_webp(im.resize((width, width), Image.LANCZOS), IMG / f"portrait-{width}.webp", 82)


def avatar() -> None:
    im = load("MyAvatar.png")
    im = crop_ratio(im, 1.0, focus_y=0.22)
    save_webp(im.resize((128, 128), Image.LANCZOS), IMG / "assistant-avatar.webp", 80)


# Hand-picked candid photos for the "Off the clock" strip, with descriptive alt text.
LIFE = [
    ("Screenshot 2026-05-10 222522.png", "boat", 0.45),
    ("Screenshot 2026-05-10 222929.png", "medals", 0.35),
    ("Screenshot 2026-05-10 222728.png", "seaside", 0.4),
    ("Screenshot 2026-05-10 223409.png", "bike", 0.5),
    ("Screenshot 2026-05-10 222558.png", "street", 0.4),
    ("Screenshot 2026-05-10 221612.png", "cafe", 0.4),
    ("Screenshot 2026-05-10 222902.png", "wings", 0.45),
    ("IMG_0666.jpg", "night", 0.35),
]


def life() -> None:
    for name, slug, focus in LIFE:
        im = crop_ratio(load(name).convert("RGB"), 4 / 5, focus)
        im = im.resize((480, 600), Image.LANCZOS)
        save_webp(im, IMG / "life" / f"{slug}.webp", 74)


def og_card() -> None:
    w, h = 1200, 630
    card = Image.new("RGB", (w, h), BG)

    glow = Image.new("RGB", (w, h), BG)
    ImageDraw.Draw(glow).ellipse((760, -260, 1460, 440), fill=(70, 32, 18))
    card = Image.blend(card, glow.filter(ImageFilter.GaussianBlur(160)), 1.0)

    draw = ImageDraw.Draw(card)
    for x in range(0, w, 48):
        draw.line([(x, 0), (x, h)], fill=(18, 18, 20))
    for y in range(0, h, 48):
        draw.line([(0, y), (w, y)], fill=(18, 18, 20))

    head = load("ajay2.png").resize((540, 540), Image.LANCZOS)
    card.paste(head, (680, 110), head)

    draw.rounded_rectangle((72, 72, 112, 112), radius=8, fill=ACCENT)
    draw.text((84, 74), "A", font=font(30, True), fill=BG)
    draw.text((128, 78), "Ajay R", font=font(28, True), fill=TEXT)

    draw.text((72, 230), "Frontend Developer", font=font(68, True), fill=TEXT)
    draw.text((72, 316), "React.js · TypeScript · Micro-frontends", font=font(34), fill=MUTED)
    draw.text((72, 520), "4+ years  ·  Chennai, India", font=font(26), fill=MUTED)
    draw.rectangle((72, 410, 168, 414), fill=ACCENT)

    path = OUT / "og-image.png"
    card.save(path, "PNG", optimize=True)
    print(f"  {path.relative_to(ROOT)}  {path.stat().st_size // 1024} KB")


def icons() -> None:
    for size, name in ((180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")):
        im = Image.new("RGB", (size, size), BG)
        d = ImageDraw.Draw(im)
        pad = size // 6
        d.rounded_rectangle((pad, pad, size - pad, size - pad), radius=size // 8, fill=ACCENT)
        f = font(int(size * 0.46), True)
        bbox = d.textbbox((0, 0), "A", font=f)
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
        d.text(((size - tw) / 2 - bbox[0], (size - th) / 2 - bbox[1]), "A", font=f, fill=BG)
        im.save(OUT / name, "PNG", optimize=True)
        print(f"  public/{name}")


if __name__ == "__main__":
    portrait()
    avatar()
    life()
    og_card()
    icons()
