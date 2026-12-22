"""Draws the surface textures of the desk scene: desk mat, mouse pad, parquet.

    python3 textures.py <output folder>
"""

import sys
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)


def noise(h, w, cell, rng):
    """Smooth random hills, about `cell` pixels wide."""
    gh, gw = int(h / cell) + 4, int(w / cell) + 4
    grid = Image.fromarray(rng.normal(size=(gh, gw)).astype(np.float32))
    big = grid.resize((int(gw * cell), int(gh * cell)), Image.BICUBIC)
    top, left = int(cell * 1.5), int(cell * 1.5)
    return np.asarray(big)[top : top + h, left : left + w]


def contours(h, w, cell, step, line, seed):
    """1 on a contour line of random hills, 0 elsewhere. Lines keep one width."""
    rng = np.random.default_rng(seed)
    hills = noise(h, w, cell, rng) + 0.35 * noise(h, w, cell * 0.55, rng)
    gy, gx = np.gradient(hills)
    slope = np.hypot(gx, gy) + 1e-6
    level = hills / step
    distance = np.abs(level - np.round(level)) * step / slope
    # flat hilltops would turn into blots
    return np.clip(line / 2 - distance + 0.5, 0, 1) * np.clip(slope * 2500, 0, 1)


def mix(a, b, t):
    a, b = np.array(a, np.float32), np.array(b, np.float32)
    return a + (b - a) * t[..., None]


def save(name, rgb, quality=90):
    Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).save(
        OUT / name, quality=quality
    )


def desk_mat():
    # 140 x 60 cm
    w, h, s = 2800, 1200, 2
    lines = contours(h * s, w * s, 430 * s, 0.215, 7.5 * s, seed=11)
    img = Image.fromarray(np.uint8(mix((226, 223, 217), (24, 24, 26), lines)))
    img.resize((w, h), Image.LANCZOS).save(OUT / "mat.png")


def mouse_pad():
    lines = contours(1024, 1024, 230, 0.3, 2.6, seed=5)
    save("pad.png", mix((24, 24, 26), (150, 108, 66), lines * 0.75))


def parquet():
    """Photographed herringbone, warmed up to the honey colour of my floor.

    "Herringbone Parquet" from polyhaven.com, CC0. Repeats every 340 cm.
    """
    photo = OUT / "herringbone.jpg"
    if not photo.exists():
        url = "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/herringbone_parquet/herringbone_parquet_diff_4k.jpg"
        ask = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        photo.write_bytes(urllib.request.urlopen(ask, timeout=60).read())
    img = Image.open(photo).convert("RGB").resize((3072, 3072), Image.LANCZOS)
    rgb = np.asarray(img).astype(np.float32)
    # large dark patches would show that the picture repeats
    s = 3072
    tiled = Image.fromarray(np.uint8(np.tile(rgb.mean(axis=2)[::8, ::8], (3, 3))))
    blur = np.asarray(tiled.filter(ImageFilter.GaussianBlur(26)).crop((s // 8, s // 8, s // 4, s // 4)).resize((s, s), Image.BICUBIC)).astype(np.float32)
    rgb *= ((blur.mean() / blur) ** 0.75)[..., None]
    grey = rgb.mean(axis=(0, 1))
    save("parquet.png", (rgb / grey) ** 1.05 * np.array((176, 133, 86), np.float32))


desk_mat()
mouse_pad()
parquet()


def vent():
    """Hexagonal holes of the PC case. Repeats."""
    s = 256
    y, x = np.mgrid[0:s, 0:s] / s * 8
    best = np.full((s, s), 9.0)
    for ox, oy in ((0, 0), (0.5, 0.5)):
        dx = np.abs((x - ox + 0.5) % 1 - 0.5)
        dy = np.abs((y * 0.5 - oy + 0.5) % 1 - 0.5) * 1.732
        best = np.minimum(best, np.maximum(dx, dx * 0.5 + dy * 0.866))
    hole = np.clip((0.40 - best) * 26, 0, 1)
    save("vent.png", mix((46, 47, 50), (6, 6, 7), hole))


vent()
