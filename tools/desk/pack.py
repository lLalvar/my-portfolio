"""Turns the output of build.py into the files the page loads.

    python3 pack.py <work folder>
"""

import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image

WORK = Path(sys.argv[1])
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "desk"

# The brightest baked light that fits in the picture. Keep in step with
# LIGHT_RANGE in src/components/desk/bakedLight.ts.
LIGHT_RANGE = 2.0


def save(img, name, quality, small):
    """Saves a picture, and a smaller one that phones load."""
    img.save(OUT / f"{name}.webp", quality=quality, method=6)
    if small:
        img = img.resize((small, small * img.height // img.width), Image.LANCZOS)
        img.save(OUT / f"{name}-small.webp", quality=quality, method=6)


def light(name, size, quality, plain=False, small=None):
    v = np.clip(np.load(WORK / f"light-{name}.npy").astype(np.float32) / LIGHT_RANGE, 0, 1)
    v = np.where(v <= 0.0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - 0.055)
    # a little noise hides the steps between the 256 shades on a plain wall
    noise = np.random.default_rng(1).uniform(0, 1, v.shape[:2])[..., None]
    v = v * 255 + (noise if plain else 0.5)
    img = Image.fromarray(np.uint8(np.clip(v, 0, 255)))
    if img.width != size:
        img = img.resize((size, size), Image.LANCZOS)
    save(img, f"light-{name}", quality, small)


light("desk", 4096, 74, small=2048)
light("room", 2048, 97, plain=True, small=1024)
light("room-empty", 1024, 97, plain=True)
for name, quality, small in (("mat", 86, 1400), ("pad", 82, None), ("vent", 80, None), ("parquet", 74, 1024)):
    img = Image.open(WORK / "tex" / f"{name}.png")
    img.thumbnail((2048, 2048) if name == "parquet" else img.size, Image.LANCZOS)
    save(img, name, quality, small)
subprocess.run(
    ["pnpm", "dlx", "@gltf-transform/cli@4.5.1", "meshopt", WORK / "desk.glb",
     OUT / "desk.glb", "--quantize-texcoord", "16", "--quantize-position", "15"],
    check=True, stdout=subprocess.DEVNULL,
)
(ROOT / "src/components/desk/screens.json").write_text(
    (WORK / "screens.json").read_text()
)
# one of the monitors shows this code being written
code = (Path(__file__).with_name("devices.py")).read_text().splitlines()
first = next(i for i, line in enumerate(code) if line.startswith("def speaker("))
last = next(i for i in range(first, len(code)) if code[i].startswith("    if powered"))
(ROOT / "src/components/desk/ai/speaker.json").write_text(
    json.dumps({"file": "tools/desk/devices.py", "first": first + 1, "lines": code[first:last]}, indent=2) + "\n"
)
for f in sorted(OUT.iterdir()):
    print(f"{f.stat().st_size / 1024:8.0f} KB  {f.name}")
