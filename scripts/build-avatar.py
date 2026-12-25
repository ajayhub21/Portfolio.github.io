"""Prepare Ajay's portrait for the live chat portrait (src/components/assistant/LivePortrait.tsx).

Crops the cut-out photo (design/source-images/ajay.png) to head and shoulders, corrects its cool
colour cast and cleans the edge. Nothing is redrawn: movement and expressions happen in the browser.
For speaking, smiling and laughing it packs the expression pictures (expressions/*.webp) with maps of
how each point of his face moves, so the browser can morph between them. For blinking it also fits his
real closed eyelids (eyes-closed.png, a strip cut from another photo) to the portrait, keeping their
creases and lashes but taking the light and colour of this picture.

Usage: python scripts/build-avatar.py     (needs Pillow, numpy and scipy)
"""

import os
from concurrent.futures import ProcessPoolExecutor
from functools import partial
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.interpolate import LinearNDInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "design" / "source-images" / "ajay.png"
TARGET = ROOT / "public" / "images" / "ajay-live.webp"

# The shader in src/lib/portraitShader.ts relies on this crop.
CROP = (620, 0, 1960, 1060)
SIZE = (804, 636)
LIDS_SOURCE = ROOT / "design" / "source-images" / "eyes-closed.png"
LIDS_TARGET = ROOT / "public" / "images" / "ajay-lids.webp"
# Area covered by the eyelid image (x0, y0, x1, y1) in the shader's coordinates, and that origin.
LIDS_AREA = (190, 335, 510, 415)
ORIGIN_X = 230
# Per eye: corners in the portrait (as in the shader), corner x in the closed-eye strip, three points
# on its lash line, and how much taller the lid is in the portrait.
EYES = (
    ((226, 376), (301, 388), (44, 112), ((41, 75), (77, 77.5), (112, 81)), 1.15),
    ((383, 392), (468, 394), (183, 244), ((182, 85), (212, 90), (240, 97)), 1.5),
)
EXPRESSIONS_SOURCE = ROOT / "design" / "source-images" / "expressions"
EXPRESSIONS_TARGET = ROOT / "public" / "images" / "ajay-expressions.webp"
MAPS_TARGET = ROOT / "public" / "images" / "ajay-expression-maps.webp"
# Face area kept from each expression picture, and the movement (in portrait pixels) a map can hold.
FACE_AREA = (150, 200, 550, 760)
MAP_RANGE = 128
# Lip outlines measured in the portrait and in each picture: both corners, five points along the edge
# of the upper lip, the same along the lower lip, five under it, and the soul patch (middle, tip).
MOUTH_AT_REST = (
    (262, 554), (378, 563),
    (280, 551.5), (300, 554.5), (318, 559), (340, 555), (360, 557.5),
    (280, 552.5), (300, 555.5), (318, 560), (340, 556), (360, 558.5),
    (280, 572), (300, 583), (320, 586), (340, 584), (360, 577),
    (314, 612), (318, 624),
)
MOUTHS = {
    "oh": (
        (272, 556), (377, 562),
        (288, 556), (305, 555), (327, 558), (344, 556.5), (359, 559.5),
        (288, 557), (306, 561), (326, 571), (345, 565), (359, 561.5),
        (286, 583), (305, 600), (324, 606.5), (343, 603), (361, 590),
        (325, 622), (326, 636),
    ),
    "ah": (
        (259, 553.5), (389, 565),
        (279.5, 549), (300, 547), (321.5, 549), (343, 550), (365, 553.5),
        (282.5, 574), (303, 586), (321, 591), (345, 588), (367, 577),
        (276, 597), (298, 616), (320, 621), (345, 619), (364, 603),
        (317, 634), (317, 648),
    ),
    "ee": (
        (256, 555.6), (395, 565),
        (278, 552), (298, 551), (320, 556.5), (343.5, 556), (367, 559.7),
        (284, 564.4), (300, 570), (320, 573.7), (343.5, 573.7), (365, 570),
        (278, 588.7), (298, 599), (320, 602.5), (342, 601), (361, 594),
        (318, 616), (320, 631),
    ),
    "laugh": (
        (253, 538.7), (407.5, 548),
        (278, 540), (300, 542.5), (323, 545.6), (348, 545), (376, 544),
        (279, 554), (300, 559), (323, 562), (348, 561), (376, 557.5),
        (275, 577), (297, 584.7), (320, 588), (345, 586), (370, 578),
        (317, 608), (319.4, 625),
    ),
    "kay": (
        (258, 551), (386, 564),
        (278, 548), (300, 550), (320, 553.5), (340, 553.5), (362, 555),
        (278, 562), (300, 569), (320, 573), (342, 572), (362, 568),
        (278, 583), (300, 595), (320, 598.5), (342, 596), (362, 588),
        (317, 616), (319, 630),
    ),
    "smile": (
        (256, 551), (388, 561),
        (279, 553), (300, 556), (318, 560), (341, 559), (362, 559.5),
        (279, 554), (300, 557), (318, 561), (341, 560), (362, 560.5),
        (279, 574), (300, 584), (320, 588), (342, 585), (363, 578),
        (316, 611), (318, 624),
    ),
}
LUMA = np.array([0.3, 0.59, 0.11])


def smoothstep(lo, hi, v):
    t = np.clip((v - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def fill(image, hole):
    """Smoothly continue the colours around a hole across it (Laplace's equation)."""
    out = image.copy()
    out[hole] = image[~hole].mean(axis=0)
    for _ in range(1500):
        mean = (np.roll(out, 1, 0) + np.roll(out, -1, 0) + np.roll(out, 1, 1) + np.roll(out, -1, 1)) / 4
        out[hole] = mean[hole]
    return out


def closed_lids(portrait):
    """His closed eyelids, warped onto the portrait's eyes and relit to match it. RGBA."""
    x0, y0, x1, y1 = LIDS_AREA
    skin = portrait[y0:y1, x0 + ORIGIN_X : x1 + ORIGIN_X]
    strip = np.asarray(Image.open(LIDS_SOURCE).convert("RGB"), float) / 255
    # Even out the bedside light: divide by a blur that ignores the dark lashes.
    lum = strip @ LUMA
    bright = np.clip((lum - 0.75 * gaussian_filter(lum, 9)) / 0.1, 0.02, 1)
    light = np.dstack([gaussian_filter(strip[..., c] * bright, 6) for c in range(3)])
    light /= gaussian_filter(bright, 6)[..., None]
    detail = np.clip(strip / np.maximum(light, 0.05), 0.36, 1.12)
    detail = np.dstack([gaussian_filter(detail[..., c], 0.6) for c in range(3)])

    y, x = np.mgrid[y0:y1, x0:x1].astype(float)
    # Lashes, brows and creases around the eye must not bleed into the colour of the lid.
    tone = skin @ LUMA
    dark = tone < 0.93 * gaussian_filter(tone, 10)
    brow = tone < 0.3
    result, alpha = skin.copy(), np.zeros(x.shape)
    for left, right, (sx0, sx1), lash, stretch in EYES:
        half = (right[0] - left[0]) / 2
        t = (x - left[0]) / half - 1
        curve = np.maximum(0, 1 - t * t)
        line = left[1] + (right[1] - left[1]) * (t + 1) / 2
        shut = line + 2 + 4.5 * curve
        sx = sx0 + (x - left[0]) * (sx1 - sx0) / (right[0] - left[0])
        a, b, c = np.polyfit(*zip(*lash), 2)
        sy = a * sx * sx + b * sx + c + (y - shut) / stretch
        warped = np.dstack([map_coordinates(detail[..., k], [sy, sx], order=1, mode="nearest") for k in range(3)])

        top, bottom = line - 25 * curve - 4, line + 8 * curve + 8
        hole = (y > top) & (y < bottom) & (np.abs(t) < 1.22)
        # Lids catch more light than the shaded skin around them, as in the closed-eye photo.
        base = fill(skin, hole | dark | brow) * np.array([1.1, 1.02, 0.97])
        # A lid is a rounded surface: a touch lighter in the middle, darker into the corners.
        shape = 0.95 + 0.13 * curve * np.exp(-(((y - (top + shut) / 2) / 14) ** 2))
        lid = np.clip(base * warped * shape[..., None], 0, 1)
        mask = gaussian_filter(hole.astype(float), 2.2)
        mask = np.clip((mask - 0.3) / 0.6, 0, 1)
        result = result * (1 - mask[..., None]) + lid * mask[..., None]
        alpha = np.maximum(alpha, mask)
    return np.dstack([result, alpha])


def grade(rgb):
    """Correct the cool colour cast without touching the jacket or the tee."""
    # The jacket is the only strongly blue thing in the picture; leave its colour alone.
    # (His hair has blue highlights too, so only look below the ears.)
    rows = np.arange(rgb.shape[0])[:, None]
    jacket = gaussian_filter(smoothstep(0.16, 0.30, rgb[..., 2] - rgb[..., 0]) * (rows > 630), 2)
    # The white tee stays white as well.
    tee = smoothstep(0.62, 0.74, gaussian_filter(rgb.min(axis=2), 3)) * smoothstep(850, 890, rows)
    keep = np.maximum(jacket, tee)
    lum = rgb @ LUMA
    dark = smoothstep(0.14, 0.34, lum)

    # Warm the skin to match his other photos, and keep his hair black rather than navy.
    skin = rgb * np.array([1.07, 1.0, 0.85])
    grey = (skin @ LUMA)[..., None]
    skin = grey + (skin - grey) * (0.12 + 0.88 * dark)[..., None]
    # Open up the shaded side of the face a little.
    lift = np.clip((0.50 / np.maximum(gaussian_filter(lum, 35), 0.12)) ** 0.34, 0.95, 1.3)
    skin = skin * (1 + (lift - 1) * dark)[..., None]
    out = skin * (1 - keep[..., None]) + rgb * keep[..., None]
    out = np.clip((out - 0.5) * 1.06 + 0.51, 0, 1)
    return out


def load_expression(name):
    """An expression picture placed exactly over the portrait crop, with a mask of what is him."""
    im = Image.open(EXPRESSIONS_SOURCE / f"{name}.webp").convert("RGB").resize((1590, 1060), Image.LANCZOS)
    full = np.asarray(im, float) / 255
    h, w = CROP[3] - CROP[1], CROP[2] - CROP[0]
    placed = np.pad(full[20:, 125 : 125 + w], ((0, 20), (0, 0), (0, 0)), mode="edge")[:h]
    spread = placed.max(axis=2) - placed.min(axis=2)
    return placed, gaussian_filter(((spread > 0.05) | (placed.min(axis=2) < 0.6)).astype(float), 3) > 0.5


def track(neutral, target, points):
    """Where patches of skin, brow and beard moved to: returns matching (target, neutral) points."""
    fine = [gaussian_filter(a @ LUMA, 1.2) - gaussian_filter(a @ LUMA, 14) for a in (neutral, target)]
    a, b = (f[::2, ::2] for f in fine)
    size, found = 8, []
    for x, y in points:
        cx, cy = (x + ORIGIN_X) // 2, y // 2
        patch = a[cy - size : cy + size + 1, cx - size : cx + size + 1]
        if patch.std() < 0.012:
            continue
        area = b[cy - size - 25 : cy + size + 26, cx - size - 9 : cx + size + 10]
        views = np.lib.stride_tricks.sliding_window_view(area, patch.shape)
        flat = views - views.mean(axis=(2, 3), keepdims=True)
        own = patch - patch.mean()
        score = (flat * own).sum(axis=(2, 3)) / np.sqrt((flat**2).sum(axis=(2, 3)) * (own**2).sum() + 1e-9)
        dy, dx = np.unravel_index(score.argmax(), score.shape)
        if score[dy, dx] > 0.8:
            found.append((x, y, (dx - 9) * 2, (dy - 25) * 2))
    found = np.array(found, float)
    # Drop matches that disagree with their neighbours.
    keep = []
    for x, y, dx, dy in found:
        near = found[np.hypot(found[:, 0] - x, found[:, 1] - y) < 45]
        middle = np.median(near[:, 2:], axis=0)
        keep.append(len(near) > 2 and np.hypot(dx - middle[0], dy - middle[1]) < 6)
    found = found[np.array(keep)]
    return found[:, :2] + found[:, 2:], found[:, :2]


def expression(name, portrait, alpha):
    """One expression in the portrait's light, and the map that carries every point back to the portrait."""
    mouth = MOUTHS[name]
    x0, y0, x1, y1 = FACE_AREA
    y, x = np.mgrid[y0:y1, x0:x1].astype(float)
    window = np.s_[y0:y1, x0 + ORIGIN_X : x1 + ORIGIN_X]
    grid = [(px, py) for py in range(212, 752, 12) for px in range(164, 541, 12)]
    # Skip the lips: they change too much to track and are measured by hand.
    grid = [(px, py) for px, py in grid if not (235 < px < 405 and 536 < py < 602)]
    picture, person = load_expression(name)
    picture = grade(picture)
    moved, home = track(portrait, picture, grid)
    moved = np.vstack([moved, np.array(mouth, float)])
    home = np.vstack([home, np.array(MOUTH_AT_REST, float)])
    edge = [(ex, ey) for ex in range(x0 - 40, x1 + 41, 40) for ey in (y0 - 40, y1 + 40)]
    edge += [(ex, ey) for ey in range(y0, y1 + 1, 40) for ex in (x0 - 40, x1 + 40)]
    moved, home = np.vstack([moved, edge]), np.vstack([home, edge])
    back = LinearNDInterpolator(moved, home - moved)(x, y)
    lips = gaussian_filter(np.exp(-(((x - 325) / 95) ** 4) - ((y - 575) / 42) ** 4), 4)[..., None]
    back = np.dstack([gaussian_filter(back[..., c], 7) for c in (0, 1)]) * (1 - lips) + (
        np.dstack([gaussian_filter(back[..., c], 1.2) for c in (0, 1)]) * lips
    )

    # Give the picture the portrait's own light: compare the two away from the mouth.
    at = [y + back[..., 1], x + back[..., 0] + ORIGIN_X]
    rest = np.dstack([map_coordinates(portrait[..., c], at, order=1, mode="nearest") for c in range(3)])
    here = picture[window]
    inside = person[window] & (map_coordinates(alpha, at, order=1) > 0.95)
    weight = np.clip(gaussian_filter(inside.astype(float), 5) * 2 - 1, 0, 1) * (1 - 0.98 * lips[..., 0])
    light = [np.dstack([gaussian_filter(v[..., c] * weight, 26) for c in range(3)]) for v in (rest, here)]
    here = np.clip(here * np.clip(light[0] / np.maximum(light[1], 1e-3), 0.65, 1.5), 0, 1)

    # Use it inside the face only, fading out well before the outline.
    body = gaussian_filter(inside.astype(float), 9)
    oval = 1 - smoothstep(0.86, 1.02, (((x - 350) / 195) ** 4 + ((y - 480) / 270) ** 4) ** 0.25)
    mask = oval * smoothstep(0.8, 0.98, body)
    if name != "oh":  # his forehead stays still, so keep the real mark on it
        mask = mask * (1 - np.exp(-(((x - 337) / 34) ** 4) - ((y - 303) / 20) ** 4))
    print(f"{name}: tracked {len(moved) - len(edge) - len(mouth)} points")
    return here, np.dstack([back[..., 0] / MAP_RANGE + 0.5, back[..., 1] / MAP_RANGE + 0.5, mask])


def expressions(portrait, alpha):
    """Pack the expression pictures and their maps into two sheets."""
    with ProcessPoolExecutor(min(len(MOUTHS), os.cpu_count() or 1)) as pool:
        done = list(pool.map(partial(expression, portrait=portrait, alpha=alpha), MOUTHS))
    colours, maps = zip(*done)

    def sheet(cells, size, resample):
        out = Image.new("RGB", (size[0] * 2, size[1] * -(-len(cells) // 2)))
        for k, cell in enumerate(cells):
            tile = Image.merge("RGB", [
                Image.fromarray(np.float32(cell[..., c])).resize(size, resample).point(lambda v: v * 255 + 0.5).convert("L")
                for c in range(3)
            ])
            out.paste(tile, ((k % 2) * size[0], (k // 2) * size[1]))
        return out

    sheet(colours, (260, 364), Image.LANCZOS).save(EXPRESSIONS_TARGET, quality=86, method=6)
    sheet(maps, (134, 188), Image.BILINEAR).save(MAPS_TARGET, lossless=True, method=6)
    for target in (EXPRESSIONS_TARGET, MAPS_TARGET):
        print(target.name, f"{target.stat().st_size / 1024:.0f} KB")


def main():
    im = np.asarray(Image.open(SOURCE).convert("RGBA").crop(CROP), float) / 255
    rgb, alpha = im[..., :3], im[..., 3]

    out = grade(rgb)
    expressions(out, alpha)

    lids = (np.clip(closed_lids(out), 0, 1) * 255 + 0.5).astype(np.uint8)
    lids[..., 3] = np.maximum(lids[..., 3], 1)  # keep the colour of transparent pixels
    Image.fromarray(lids, "RGBA").save(LIDS_TARGET, quality=88, method=6, exact=True)
    print(LIDS_TARGET.name, f"{LIDS_TARGET.stat().st_size / 1024:.0f} KB")

    # Replace colours under the soft edge with those just inside it, so no old background shows.
    solid = (gaussian_filter(alpha, 1.5) > 0.97).astype(float)
    weight = np.maximum(gaussian_filter(solid, 5), 1e-3)[..., None]
    inside = np.dstack([gaussian_filter(out[..., c] * solid, 5) for c in range(3)]) / weight
    out = np.where(solid[..., None] > 0, out, np.clip(inside, 0, 1))
    alpha = np.clip((gaussian_filter(alpha, 1.0) - 0.42) / 0.5, 0, 1)

    data = np.dstack([out * alpha[..., None], alpha]).astype(np.float32)
    small = np.dstack([np.asarray(Image.fromarray(data[..., c]).resize(SIZE, Image.LANCZOS)) for c in range(4)])
    a = np.clip(small[..., 3:], 0, 1)
    straight = np.where(a > 0.004, small[..., :3] / np.maximum(a, 0.004), 0)
    pixels = (np.clip(np.dstack([straight, a]), 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(pixels, "RGBA").save(TARGET, quality=84, method=6, alpha_quality=90)
    print(TARGET.name, SIZE, f"{TARGET.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
