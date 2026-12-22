"""Draws the surface textures of the desk scene: desk mat, mouse pad, parquet.

    python3 textures.py <output folder>
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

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
    # 110 x 60 cm
    w, h, s = 2200, 1200, 2
    lines = contours(h * s, w * s, 430 * s, 0.215, 7.5 * s, seed=11)
    img = Image.fromarray(np.uint8(mix((226, 223, 217), (24, 24, 26), lines)))
    img.resize((w, h), Image.LANCZOS).save(OUT / "mat.png")


def mouse_pad():
    lines = contours(1024, 1024, 230, 0.3, 2.6, seed=5)
    save("pad.png", mix((24, 24, 26), (150, 108, 66), lines * 0.75))


def parquet():
    """Herringbone. Repeats every 3 x 56 cm."""
    rng = np.random.default_rng(3)
    n, repeat, size = 4, 3, 2016
    cells = 2 * n * repeat
    px = size // cells
    y, x = np.mgrid[0:size, 0:size]
    i, j = x // px, y // px
    k = (i - j) % (2 * n)
    flat = k < n
    # the cell where each plank starts identifies it
    oi = np.where(flat, i - k, i) % cells
    oj = np.where(flat, j, j - (2 * n - 1 - k)) % cells
    plank = oi * cells + oj
    along = np.where(flat, k * px + x % px, (2 * n - 1 - k) * px + y % px)
    across = np.where(flat, y % px, x % px)
    length = n * px

    tone = rng.uniform(0, 1, cells * cells)[plank]
    warm = rng.uniform(-1, 1, cells * cells)[plank]
    shift = rng.integers(0, 900, cells * cells)[plank]

    fibre = noise(256, 2048, 14, rng)
    fibre = np.asarray(Image.fromarray(fibre).resize((2048, 1536), Image.BICUBIC))
    grain = fibre[(across * 9 + shift) % 1536, (along // 3 + shift) % 2048]
    fine = noise(1200, 2048, 5, rng)[
        (across * 13 + shift) % 1200, (along // 6 + shift * 2) % 2048
    ]

    base = mix((150, 92, 46), (192, 130, 71), np.clip(tone, 0, 1))
    base[..., 0] += warm * 7
    base[..., 2] -= warm * 5
    base *= (1 + 0.055 * grain + 0.04 * fine)[..., None]

    edge = np.minimum.reduce([along, length - 1 - along, across, px - 1 - across])
    gap = np.clip(1 - edge / 2.2, 0, 1)
    base *= (1 - 0.62 * gap)[..., None]
    save("parquet.png", base)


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
