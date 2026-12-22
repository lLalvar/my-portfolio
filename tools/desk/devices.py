"""Every object on and around the desk, measured from photos and data sheets.

Centimetres, y up, +z towards the chair, x = 0 in the middle of the desk.
"""

import math

import bmesh
import bpy
from mathutils import Matrix, Vector

from glove80 import glove80
from shapes import (
    PARTS,
    add,
    along,
    box,
    cable,
    curve,
    lathe,
    map_uv,
    no_underside,
    place,
    prism,
    rod,
    rounded,
    sheet,
    spring,
    text,
)

TOP = 75.4  # surface of the desk mat
HALF = 70  # half the width of the desk; mine is 120 cm, this one has more room
FRONT = (90, 0, 0)  # turns a spun shape so it faces the chair

SCREENS = {}  # name -> centre, normal, size; read by the web page


def cut(obj, *cutters):
    for c in cutters:
        mod = obj.modifiers.new("cut", "BOOLEAN")
        mod.object, mod.operation, mod.solver = c, "DIFFERENCE", "EXACT"
    graph = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(graph))
    # faces around a hole can have a hundred corners, and the exporter splits
    # those into triangles badly
    bm = bmesh.new()
    bm.from_mesh(mesh)
    big = [f for f in bm.faces if len(f.verts) > 4]
    bmesh.ops.triangulate(bm, faces=big, quad_method="BEAUTY", ngon_method="BEAUTY")
    bm.to_mesh(mesh)
    bm.free()
    obj.modifiers.clear()
    obj.data = mesh
    while len(mesh.materials) > 1:
        mesh.materials.pop()
    for c in cutters:
        for group in PARTS.values():
            if c in group:
                group.remove(c)
        bpy.data.objects.remove(c)
    return obj


def screen(name, w, h, m, bend=0):
    n = 40 if bend else 1
    pts = []
    for y in (-h / 2, h / 2):
        row = []
        for i in range(n + 1):
            x = -w / 2 + w * i / n
            z = 0
            if bend:
                x, z = bend * math.sin(x / bend), bend - bend * math.cos(x / bend)
            row.append((x, y, z))
        pts.append(row)
    sheet(name, pts, m, group=name, uv=lambda u, v: (u, v), facing=(0, 0, 1))
    SCREENS[name] = {
        "center": [round(c, 2) for c in m.translation],
        "normal": [round(c, 4) for c in (m.to_3x3() @ Vector((0, 0, 1))).normalized()],
        "width": w,
        "height": h,
    }


# ---------------------------------------------------------------- furniture


def desk():
    outline = rounded([(-HALF, -30), (HALF, -30), (HALF, 30), (-HALF, 30)], 3, 6)
    prism("black", outline, 2.5, place((0, 72.5, 0)), r=0.35)
    w = HALF - 0.4
    inner = rounded([(-w, -29.6), (w, -29.6), (w, 29.6), (-w, 29.6)], 2.8, 6)
    mat = prism("mat", inner, 0.4, place((0, 75, 0)), r=0.12)
    map_uv(mat, lambda p: ((p.x + HALF) / (2 * HALF), 1 - (p.z + 30) / 60))

    for x in (-48, 48):
        box("steel", (8, 50, 5.5), place((x, 47, -2)), r=0.35)
        box("steel", (7, 30, 4.5), place((x, 16, -2)), r=0.35)
        box("steel", (7.5, 3, 58), place((x, 2.6, 0)), r=0.6)
        for z in (-26, 26):
            rod("rubber", (x, 0, z), (x, 1.2, z), 2.2)
        box("steel", (6, 2.6, 52), place((x, 71.3, 0)), r=0.3)
    for z in (-6, 2):
        box("steel", (96, 4, 2.4), place((0, 70.2, z)), r=0.3)
    box("plastic", (14, 3, 7), place((56, 70.6, 26)), r=0.6)
    for i in range(5):
        rod("grey", (51.4 + i * 2.3, 70.6, 29.4), (51.4 + i * 2.3, 70.6, 29.8), 0.55)
    box("plastic", (60, 5, 11), place((0, 66, -20)), r=1)


def room():
    def warp(t, half):
        """Gives the middle of a surface most of the baked light's pixels."""
        a = abs(t)
        s = a / half * 0.36 if a < half else 0.36 + (a - half) / (800 - half) * 0.14
        return 0.5 + math.copysign(s, t)

    xs = sorted({*range(-800, 801, 50), *range(-250, 251, 25)})
    ys = [i * 12.5 for i in range(33)]
    zs = [-36 + i * 12.5 for i in range(25)] + [264 + i * 50 for i in range(1, 13)]

    def grid(mat, pts, light, facing):
        o = sheet(mat, pts, group="room", facing=facing)
        layer = o.data.uv_layers.new(name="light")
        for loop in o.data.loops:
            layer.data[loop.index].uv = light(o.data.vertices[loop.vertex_index].co)
        return o

    grid(
        "wall",
        [[(x, y, -36) for x in xs] for y in ys],
        lambda p: (warp(p.x, 250), 0.505 + p.y / 400 * 0.49),
        (0, 0, 1),
    )
    floor = grid(
        "parquet",
        [[(x, 0, z) for x in xs] for z in zs],
        lambda p: (
            warp(p.x, 250),
            0.495 - (p.z + 36) / 300 * 0.36
            if p.z < 264
            else 0.135 - (p.z - 264) / 600 * 0.13,
        ),
        (0, 1, 0),
    )
    map_uv(floor, lambda p: (p.x / 340, p.z / 340))
    # short pieces, since one long strip would squeeze everything else in the
    # baked light into a corner of the picture
    for x in range(-760, 800, 80):
        box("trim", (80, 8, 1.6), place((x, 4, -35.2)), r=0)


# ----------------------------------------------------------------- monitors


def frame(w, h, mat, m, depth=1.4, lip=0.25, bend=0):
    """Panel with a thin raised edge. The glass is at z = 0."""
    n = 40 if bend else 0
    at = lambda *p: m @ place(p)
    W, H = w + 1.5, h + 1.9
    y = -0.25

    def piece(size, pos, r):
        bm_obj = box(mat, size, place(pos), r=r, seg=2, cuts=n if size[0] > 10 else 0)
        if bend:
            bm = bmesh.new()
            bm.from_mesh(bm_obj.data)
            curve(bm, bend)
            bm.to_mesh(bm_obj.data)
            bm.free()
        bm_obj.data.transform(m)

    piece((W, H, depth), (0, y, -depth / 2 - 0.06), 0.3)
    piece((W, lip, 0.4), (0, y + H / 2 - lip / 2, 0), 0.08)
    piece((W, lip * 2.4, 0.4), (0, y - H / 2 + lip * 1.2, 0), 0.08)
    for s in (-1, 1):
        piece((lip, H, 0.4), (s * (W - lip) / 2, y, 0), 0.08)
    return at


def vesa(m, depth):
    box("steel", (11, 11, 0.6), m @ place((0, 0, -depth - 0.3)), r=0.25)
    rod("steel", (0, 0, -depth), (0, 0, -depth - 4), 2.4, m)


def monitors():
    # 34" curved, 1500R
    main = place((-5, TOP + 6.5 + 17.6, -17))
    screen("screen_main", 79.7, 33.3, main, bend=150)
    frame(79.7, 33.3, "plastic", main, depth=1.8, bend=150)
    box("plastic", (56, 24, 5), main @ place((0, 0, -3.2)), r=2.2)
    vesa(main, 5.6)

    # 27", mounted right above it and tipped forward a little
    top = place((-5, TOP + 6.5 + 35.2 + 18.2, -18.5), (5, 0, 0))
    screen("screen_top", 59.8, 33.6, top)
    frame(59.8, 33.6, "plastic", top, depth=1.2)
    box("plastic", (52, 26, 4), top @ place((0, 0, -2.8)), r=1.8)
    vesa(top, 4.8)

    # 29" upright, black in front and white behind
    side = place((48.5, TOP + 11 + 34.6, -13), (0, -22, 0))
    screen("screen_side", 28.6, 67.9, side)
    frame(28.6, 67.9, "plastic", side, depth=0.7, lip=0.2)
    box("white", (30.2, 69.9, 1.6), side @ place((0, -0.25, -1.5)), r=0.5)
    box("white", (20, 58, 3), side @ place((0, 0, -3)), r=1.4)
    text("grey", "LG", 1.1, side @ place((0, -34.55, 0.21), FRONT))

    light_bar(top @ place((0, 17.1, 0)))

    # pole for the two stacked monitors
    x, z = -5, -28
    rod("steel", (x, 73, z), (x, 160, z), 1.75)
    rod("plastic", (x, 160, z), (x, 160.8, z), 1.9)
    box("steel", (9, 1.2, 8), place((x, TOP + 0.6, z + 2)), r=0.3)
    box("steel", (8, 11, 3), place((x, 69, -32.2)), r=0.4)
    # the clamp holds the desk from below
    box("steel", (6, 1.4, 6.4), place((x, 64.6, z - 1.8)), r=0.3)
    rod("steel", (x, 62, z), (x, 72.2, z), 0.8)
    rod("steel", (x, 71.9, z), (x, 72.55, z), 2)
    for y, depth in ((main.translation.y, 22.6), (top.translation.y, 23.4)):
        rod("steel", (x, y - 3.2, z), (x, y + 3.2, z), 2.6)
        box("steel", (4.5, 4.5, 6), place((x, y, z + 2.6)), r=0.5)

    # gas-spring arm for the upright one
    back = side @ Vector((0, 0, -4.6))
    vesa(side, 4.4)
    rod("steel", (24, TOP, -26), (24, TOP + 1.4, -26), 5)
    rod("steel", (24, TOP, -26), (24, TOP + 13, -26), 2.3)
    arm("steel", (24, TOP + 13.5, -26), (45, TOP + 14.5, -30), 4.6)
    rod("steel", (45, TOP + 11, -30), (45, TOP + 19, -30), 2.6)
    arm("steel", (45, TOP + 18.5, -30), (back.x + 1.4, back.y, back.z - 3.4), 4.4)


def arm(mat, a, b, thick):
    frame_, length = along(a, b)
    box(mat, (thick, length + thick * 0.7, thick * 0.8), frame_ @ place((0, length / 2, 0)), r=thick * 0.36, seg=4)


def light_bar(m):
    rod("black", (-22.5, 1.5, 1.6), (22.5, 1.5, 1.6), 1.15, m, seg=32)
    for s in (-1, 1):
        rod("plastic", (s * 22.4, 1.5, 1.6), (s * 22.9, 1.5, 1.6), 1.2, m, seg=32)
    box("black", (6.5, 2.9, 3.1), m @ place((0, 1.5, 1.2)), r=0.7)
    box("black", (5.5, 4.4, 1.6), m @ place((0, -0.4, -3)), r=0.5)
    box("black", (5, 0.8, 4.6), m @ place((0, 1.6, -1.2)), r=0.3)


# ----------------------------------------------------------------- speakers


def speaker(x, z, turn, powered):
    """Edifier MR5: 15.9 x 26.4 cm, copper cone, on a foam wedge."""
    base = place((x, TOP, z), (0, turn, 0))
    tilt = 4
    foam = prism(
        "rubber",
        rounded([(-7, -10), (7, -10), (7, 10.6), (-7, 10.6)], 0.8),
        1.5,
        r=0.2,
    )
    # the top of the wedge follows the bottom of the tilted speaker
    for v in foam.data.vertices:
        if v.co.y > 0.75:
            v.co.y += 0.45 + v.co.z * math.tan(math.radians(tilt))
    foam.data.transform(base)
    box("red", (13, 0.35, 0.3), base @ place((0, 1.2, 10.6)), r=0.08)
    m = base @ place((0, 1.9, 0), (-tilt, 0, 0))
    w, h, d = 15.9, 26.4, 24
    f = d / 2
    body = box("speaker", (w, h, d), m @ place((0, h / 2, 0)), r=0.7, seg=4)
    woofer, tweeter = (0, 10.1, f), (0, 20.6, f)
    outer = 1 if x > 0 else -1
    slot = prism(
        "speaker",
        rounded([(-7, -1.3), (7, -1.3), (7, 1.3), (-7, 1.3)], 1.25, 8),
        3,
        m @ place((outer * (w / 2 - 1.5), 3.6, -1), (0, 0, 0)) @ Matrix.Rotation(-outer * math.pi / 2, 4, "Z") @ Matrix.Rotation(math.pi / 2, 4, "Y"),
        r=0,
    )
    cut(
        body,
        lathe("speaker", [(0, -3), (5.7, -3), (5.7, 1), (0, 1)], m @ place(woofer, FRONT)),
        lathe("speaker", [(0, -1.2), (1.6, -1.2), (2.9, 1), (0, 1)], m @ place(tweeter, FRONT)),
        slot,
    )
    at = m @ place(woofer, FRONT)
    lathe("plastic", [(6.7, 0), (6.7, 0.12), (6.55, 0.2), (5.9, 0.2), (5.7, 0.1), (5.7, -0.5)], at, 72)
    lathe(
        "rubber",
        [(5.75, -0.35), (5.6, 0.0), (5.3, 0.22), (4.95, 0.2), (4.65, -0.05), (4.5, -0.4)],
        at,
        72,
    )
    lathe("cone", [(4.55, -0.4), (3.6, -0.95), (2.5, -1.5), (2.2, -1.6)], at, 72)
    lathe(
        "copper",
        [(2.62, -1.42), (2.5, -1.25), (2.1, -1.02), (1.5, -0.82), (0.8, -0.7), (0, -0.66)],
        at,
        64,
    )
    at = m @ place(tweeter, FRONT)
    lathe("plastic", [(3.3, 0), (3.25, 0.1), (3.0, 0.1), (2.4, -0.25), (1.65, -0.85), (1.6, -1.1), (0, -1.15)], at, 56)
    lathe("cone", [(1.35, -1.1), (1.2, -0.75), (0.8, -0.45), (0.4, -0.33), (0, -0.3)], at, 40)
    lathe("copper", [(1.55, -1.1), (1.52, -0.98), (1.38, -0.98), (1.35, -1.1)], at, 40)
    text("dim", "EDIFIER", 0.95, m @ place((0, 2.3, f + 0.02), FRONT))
    if powered:
        rod("copper", (5, 2.4, f - 0.2), (5, 2.4, f + 1.1), 0.75, m, bevel=0.18)
        text("led_green", ".", 2.6, m @ place((2.9, 2.9, f + 0.03), FRONT))


# ---------------------------------------------------------------- keyboards

# Caps of the Redragon by row: how far the row is from the rear edge, then the
# letters, width in units and Russian letter of each cap. None is a gap.
F_ROW = ["Esc", 1, *("F1", "F2", "F3", "F4"), 0.5, *("F5", "F6", "F7", "F8"), 0.5, *("F9", "F10", "F11", "F12")]
MAIN = [
    (0.42, F_ROW),
    (2.62, [("`", 1, "Ё"), "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "=", ("Backspace", 2)]),
    (4.52, [("Tab", 1.5), *zip("QWERTYUIOP[]", [1] * 12, "ЙЦУКЕНГШЩЗХЪ"), ("\\", 1.5)]),
    (6.43, [("CapsLk", 1.75), *zip("ASDFGHJKL;'", [1] * 11, "ФЫВАПРОЛДЖЭ"), ("Enter", 2.25)]),
    (8.34, [("Shift", 2.25), *zip("ZXCVBNM,./", [1] * 10, "ЯЧСМИТЬБЮ,"), ("Shift", 2.75)]),
    (10.24, [("Ctrl", 1.25), ("Win", 1.25), ("Alt", 1.25), ("", 6.25), ("Alt", 1.25), ("Fn", 1.25), ("Menu", 1.25), ("Ctrl", 1.25)]),
]
NAVIGATION = [
    (0.42, ["PrtSc", "ScrLk", "Pause"]),
    (2.62, ["Ins", "Home", "PgUp"]),
    (4.52, ["Del", "End", "PgDn"]),
    (8.34, [1, "↑"]),
    (10.24, ["←", "↓", "→"]),
]
NUMPAD = [
    (2.62, ["Num", "/", "*", "-"]),
    (4.52, ["7", "8", "9", ("+", 1, "", 2)]),
    (6.43, ["4", "5", "6"]),
    (8.34, ["1", "2", "3", ("Enter", 1, "", 2)]),
    (10.24, [("0", 2), "."]),
]


def low_cap(w, d, m):
    """Low keycap: steep at the back, sloping at the front."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        up = v.co.y > 0
        x = v.co.x * (w - 0.44 * up)
        z = v.co.z * d
        if up:
            z = -d / 2 + 0.05 if z < 0 else d / 2 - 0.34
        v.co = Vector((x, 0.4 * up, z))
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.09, segments=2, profile=0.5, affect="EDGES")
    no_underside(bm)
    add(bm, "key", m)


def black_keyboard(x, z, turn):
    """Redragon K535 Apas: 43.47 x 12.36 cm, low caps that float over a plate.

    All sizes are measured from product pictures, see README.md.
    """
    w, d, pitch = 43.47, 12.36, 1.905
    base = place((x, TOP, z), (0, turn, 0))
    slope = math.atan((1.43 - 0.76) / d)
    plate = base @ place((0, 1.095, 0), (math.degrees(slope), 0, 0))
    edge = rounded([(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)], 0.32)

    # the walls lean in towards the bottom, the top follows the plate
    tray = prism("case", edge, 1, r=0)
    for v in tray.data.vertices:
        t = v.co.y
        v.co.x *= 1 - (1 - t) * 0.65 / (w / 2)
        v.co.z *= 1 - (1 - t) * 0.65 / (d / 2)
        v.co.y = 0.12 + t * (1.095 - 0.12 - 0.12 - v.co.z * math.tan(slope))
    tray.data.transform(base)
    prism("plate", edge, 0.14, plate @ place((0, -0.14, 0)), r=0.05, seg=2)
    for px in (-17, 17):
        for pz in (-4.4, 4.7):
            box("rubber", (2.4, 0.2, 1), base @ place((px, 0.1, pz)), r=0.05, seg=1)

    def key(left, back, units, label, russian="", rows=1):
        cw, cd = units * pitch - 0.105, rows * pitch - 0.105
        at = plate @ place((left + cw / 2 - w / 2, 0, back + cd / 2 - d / 2))
        for sx in (-(units - 1) * 0.3, (units - 1) * 0.3) if units > 2 else (0,):
            box("housing", (1.36, 0.46, 1.36), at @ place((sx * pitch, 0.23, 0)), r=0)
        low_cap(cw, cd, at @ place((0, 0.42, 0)))
        top = at @ place((0, 0.838, -0.145))
        if len(label) > 1 or units > 1:
            size = 0.3 if len(label) > 1 else 0.42
            text("key_legend", label, size, top @ place((0, 0, -0.3 if rows == 1 else 0)))
        elif label:
            text("key_legend", label, 0.42, top @ place((-0.26, 0, -0.3)))
        if russian:
            text("key_legend", russian, 0.32, top @ place((0.26, 0, 0.26)))

    for start, block in ((0.36, MAIN), (29.41, NAVIGATION), (35.6, NUMPAD)):
        for back, caps in block:
            left = start
            for cap in caps:
                if isinstance(cap, (int, float)):
                    left += cap * pitch
                    continue
                label, *rest = [cap] if isinstance(cap, str) else cap
                units, russian, rows = [*rest, *(1, "", 1)[len(rest) :]]
                key(left, back, units, label, russian, rows)
                left += units * pitch

    # glossy strip with three lamps over the number pad
    strip = plate @ place((39.34 - w / 2, 0, 1.27 - d / 2))
    box("black_gloss", (7.44, 0.12, 1.68), strip @ place((0, 0.05, 0)), r=0.03, seg=1)
    for px, sign in ((-2.42, "1"), (0.01, "A"), (2.42, "↓")):
        text("key_legend", sign, 0.34, strip @ place((px, 0.13, -0.2)))
    text("led_red", ".", 0.7, strip @ place((-2.42, 0.13, 0.3)))


# --------------------------------------------------------------- small things


def mouse(x, z, turn):
    """MX Master 3S, pale grey: tall at the back, with a thumb rest on the left."""
    m = place((x, TOP + 0.18, z), (0, turn, 0))
    N, K = 72, 26

    def height(px, pz):
        """Arched along its length, falling off to the right hand side."""
        along_ = 4.9 * math.exp(-(((pz - 1.6) / 6.4) ** 2)) - 0.1
        return along_ * (1 - 0.045 * px) + 0.25

    rings = []
    for k in range(K + 1):
        rho = math.sin(k / K * math.pi / 2)
        row = []
        for i in range(N + 1):
            th = 2 * math.pi * i / N
            c, s = math.cos(th), math.sin(th)
            thumb = 1.75 * math.exp(-((math.atan2(s, -c) - 0.12) ** 2) / 0.32)
            px = (3.55 + thumb) * math.copysign(abs(c) ** 0.82, c) * rho
            pz = 6.2 * math.copysign(abs(s) ** 0.86, s) * rho
            # the thumb rest stays low, the shell rises behind it
            wall = max(0, 1 - rho**3.2) ** 0.42
            if px < -2.6:
                wall *= 1 - 0.62 * min(1, (-2.6 - px) / 1.1) ** 0.8
            row.append((px, 0.15 + height(px, pz) * wall, pz))
        rings.append(row)
    sheet("mouse", rings, m)

    y = height(0, -3.6)
    rod("steel_light", (-0.42, y - 0.3, -3.6), (0.42, y - 0.3, -3.6), 1.05, m, seg=40)
    rod("plastic", (-0.62, y - 0.42, -3.6), (0.62, y - 0.42, -3.6), 1.0, m, seg=40)
    for side in (-1, 1):
        seam = [(side * 0.12, height(0, z_) + 0.0, z_) for z_ in (-2.3, -1.6, -0.9, -0.2)]
        cable("plastic", seam, 0.05, m, seg=5)


def mouse_pad(x, z):
    pts = []
    for i in range(72):
        a = 2 * math.pi * i / 72
        r = 10.6 + 2.6 * max(0, math.sin(a)) ** 3
        pts.append((r * math.cos(a) * (1 - 0.1 * max(0, math.sin(a))), r * math.sin(a)))
    m = place((x, TOP, z))
    o = prism("pad", pts, 0.35, m, r=0.12)
    map_uv(o, lambda p: ((p.x - x) / 27 + 0.5, (p.z - z) / 27 + 0.5))
    rest = [[(0, 0, 0)] * 41 for _ in range(9)]
    for j in range(9):
        for i in range(41):
            a = math.pi * i / 40
            t = j / 8
            r = 12.6 - 4.2 * t
            rest[j][i] = (r * math.cos(a) * 0.86, 0.1 + 1.7 * (math.sin(math.pi * t) * abs(math.sin(a))) ** 0.75, r * math.sin(a))
    sheet("rubber", rest, m)


def interface(x, z, turn):
    """Behringer UMC202HD."""
    m = place((x, TOP, z), (0, turn, 0))
    box("black", (18.5, 4.4, 12), m @ place((0, 2.6, 0)), r=0.35)
    for px in (-7.5, 7.5):
        for pz in (-4.5, 4.5):
            rod("rubber", (px, 0, pz), (px, 0.6, pz), 0.8, m)
    box("steel_light", (18.7, 4.6, 0.5), m @ place((0, 2.6, 6)), r=0.15)
    box("black", (18, 3.9, 0.4), m @ place((0, 2.6, 6.2)), r=0.1)
    text("silver", "behringer", 1.5, m @ place((0, 4.83, 1.5)))
    prism("silver", [(-1.5, -0.6), (0, -3.2), (1.5, -0.6)], 0.03, m @ place((0, 4.8, 0)), r=0)
    prism("black", [(-1.0, -0.85), (0, -2.55), (1.0, -0.85)], 0.04, m @ place((0, 4.81, 0)), r=0)
    for px in (-7.2, -3.4):
        lathe("steel_light", [(1.35, 0), (1.35, 0.3), (1.15, 0.35), (1.1, 0.1), (0, 0.1)], m @ place((px, 2.6, 6.35), FRONT), 32)
    for px in (-0.4, 1.8, 4.2, 6.8):
        rod("plastic", (px, 2.4, 6.2), (px, 2.4, 7.4), 0.72, m, seg=24)
    text("led_red", ".", 2.2, m @ place((7.9, 3.9, 6.42), FRONT))


def phone(x, z, turn):
    """Phone on a folding wireless charger."""
    m = place((x, TOP, z), (0, turn, 0))
    prism("black", rounded([(-4.2, -4.5), (4.2, -4.5), (4.2, 4.5), (-4.2, 4.5)], 2.6, 8), 0.9, m, r=0.3)
    tilt = m @ place((0, 0.9, 2.2), (-24, 0, 0))
    box("black", (5, 9, 0.9), tilt @ place((0, 4.6, -0.9)), r=0.4)
    box("steel", (7.2, 14.8, 0.8), tilt @ place((0, 8.1, 0)), r=0.38, seg=4)
    prism("glass", rounded([(-3.35, -7.15), (3.35, -7.15), (3.35, 7.15), (-3.35, 7.15)], 0.7), 0.04, tilt @ place((0, 8.1, 0.4), FRONT), r=0)


def puck(x, z, w, d, h, turn=0):
    pts = rounded([(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)], min(w, d) * 0.42, 8)
    prism("black_gloss", pts, h, place((x, TOP, z), (0, turn, 0)), r=h * 0.42, seg=5)


# --------------------------------------------------------------- arms and gear


def scissor(points):
    """Spring arm made of two parallel rods between joints."""
    for a, b in zip(points, points[1:]):
        a, b = Vector(a), Vector(b)
        side = (b - a).cross(Vector((0, 0, 1))).normalized() * 0.9
        for s in (-1, 1):
            rod("steel", a + side * s, b + side * s, 0.42, seg=12)
        n = (b - a).normalized()
        up = Vector((0, 0, 0.6))
        spring("steel_light", a + n * 3 + up, a + n * 13 + up)
        # the pins that hold the ends of the spring
        for d in (3, 13):
            p = a + n * d + up * 0.6
            rod("steel", p - side * 1.2, p + side * 1.2, 0.3, seg=12)
    for p in points:
        p = Vector(p)
        rod("steel", p - Vector((0, 0, 1.1)), p + Vector((0, 0, 1.1)), 1.7, seg=24)
        rod("steel_light", p + Vector((0, 0, 1.1)), p + Vector((0, 0, 1.4)), 0.5, seg=12)


def clamp(x, z):
    box("steel", (5, 1, 6), place((x, TOP + 0.5, z)), r=0.3)
    box("steel", (5, 9, 1.2), place((x, 71.5, -31.2)), r=0.3)
    rod("steel", (x, TOP + 1, z), (x, TOP + 4, z), 1.6)


def left_arms():
    # tablet: POCO Pad X1 in its case, 11.2" 3:2
    clamp(-50, -28)
    m = place((-66, TOP + 43, 2), (-4, 26, 0))
    box("rubber", (18.4, 26.2, 1.2), m @ place((0, 0, -0.65)), r=0.55, seg=4)
    box("black_gloss", (17.2, 25, 0.3), m @ place((0, 0, -0.06)), r=0.1)
    screen("screen_tablet", 15.75, 23.6, m @ place((0, 0, 0.12)))
    box("plastic", (7, 5, 2.2), m @ place((0, 0, -2.2)), r=0.6)
    back = m @ Vector((0, 0, -3.6))
    scissor([(-50, TOP + 4.5, -28), (-58, TOP + 27, -27), tuple(back + Vector((0, 0, -6)))])
    rod("steel_light", back + Vector((0, 0, -6)), m @ Vector((0, 0, -2.4)), 0.7)

    # fill light
    clamp(-38, -28)
    m = place((-47, TOP + 64, -20), (0, 20, 0))
    box("black", (26.5, 18.5, 2), m @ place((0, 0, -1.2)), r=0.9)
    box("diffuser", (25.4, 17.4, 1.2), m, r=0.55, seg=4)
    back = m @ Vector((0, -9.5, -1.2))
    scissor([(-38, TOP + 4.5, -28), (-54, TOP + 26, -28), (back.x, back.y - 5, back.z - 2)])
    rod("steel_light", (back.x, back.y - 5, back.z - 2), m @ Vector((0, -8.4, -1.2)), 0.7)

    camera(place((-45, TOP + 44.5, -17), (0, 14, 0)))


def camera(m):
    """Sony ZV-E10 in a cage with a wooden handle."""
    box("camera", (11.5, 6.4, 3.6), m, r=0.7, seg=4)
    lathe(
        "camera",
        [(3.15, 0), (3.15, 2.6), (3.0, 2.8), (3.0, 4.6), (2.85, 4.8), (2.5, 4.8), (2.2, 4.1), (1.6, 3.8), (0, 3.7)],
        m @ place((0.9, -0.1, 1.6), FRONT),
        56,
    )
    lathe("glass", [(1.7, 3.85), (1.2, 4.05), (0.6, 4.15), (0, 4.18)], m @ place((0.9, -0.1, 1.6), FRONT), 40)
    lathe("copper", [(3.02, 3.4), (3.06, 3.5), (3.02, 3.6)], m @ place((0.9, -0.1, 1.6), FRONT), 56)
    text("silver", "SONY", 0.8, m @ place((-3.6, 2.3, 1.82), FRONT))
    for y in (-3.6, 3.6):
        box("steel", (13.1, 0.9, 3.4), m @ place((0, y, 0)), r=0.25)
    for px in (-6.1, 6.1):
        box("steel", (0.9, 8.1, 3.4), m @ place((px, 0, 0)), r=0.25)
    box("wood", (2.6, 9.2, 3.6), m @ place((-7.7, -0.4, 0)), r=1.1, seg=4)
    # ball head under the cage
    rod("steel", (0, -5, 0), (0, -3.9, 0), 1.9, m)
    lathe("steel_light", [(0, -1.2), (0.6, -1.04), (1.04, -0.6), (1.2, 0), (1.04, 0.6), (0.6, 1.04), (0, 1.2)], m @ place((0, -5.8, 0)), 32)
    rod("steel", (0, -6, 0), (0, -9, -3), 1.1, m)
    a, b = m @ Vector((0, -9, -3)), Vector((-28, TOP + 16, -29))
    rod("steel", a, b, 0.8)
    rod("steel", b, (-28, TOP, -28), 0.8)


def microphone():
    """RODE PodMic on a boom arm that comes in from the right."""
    head = Vector((63, TOP + 41, 17))
    axis = Vector((-0.72, 0.2, 0.62)).normalized()
    m = Matrix.Translation(head) @ axis.to_track_quat("Y", "Z").to_matrix().to_4x4()
    lathe(
        "black",
        [(0, -5.8), (2.0, -5.8), (2.35, -5.4), (2.6, -4), (2.9, -2.4), (3.05, -1.4), (3.05, 0.4), (2.95, 0.5), (0, 0.5)],
        m,
        56,
    )
    grille = [(2.9, 0.4), (2.95, 1.5), (2.95, 3.6), (2.8, 4.5), (2.4, 5.3), (1.7, 5.9), (0.9, 6.2), (0, 6.3)]
    lathe("grille", grille, m, 56)
    for y in (0.6, 1.9, 3.2, 4.4):
        r = 3.12 if y < 4 else 2.98
        lathe("black", [(r - 0.2, y - 0.22), (r, y - 0.18), (r, y + 0.18), (r - 0.2, y + 0.22)], m, 56)
    # yoke
    down = Vector((0.18, -1, 0.05)).normalized()
    sideways = axis.cross(down).normalized()
    down = sideways.cross(axis).normalized()
    if down.y > 0:
        down = -down
    pts = [head + sideways * 3.9]
    for i in range(13):
        a = math.pi * i / 12
        pts.append(head + sideways * 3.9 * math.cos(a) + down * (1.5 + 3.4 * math.sin(a)))
    pts.append(head - sideways * 3.9)
    cable("black", pts, 0.42, seg=10, raw=True)
    for s in (-1, 1):
        rod("black", head + sideways * 3 * s, head + sideways * 4.7 * s, 0.9, seg=20)
    joint = head + down * 5.6
    rod("black", head + down * 4.6, joint + down * 1.6, 1.0, seg=20)

    elbow = Vector((88, TOP + 27, 2))
    foot = Vector((HALF + 2.5, TOP + 14, -14))
    rod("steel", joint + down, elbow, 1.35)
    rod("steel", elbow, foot, 1.5)
    rod("steel", elbow - Vector((0, 2.2, 0)), elbow + Vector((0, 2.2, 0)), 2.1)
    rod("steel", (foot.x, TOP - 8, foot.z), (foot.x, foot.y + 2, foot.z), 1.5)
    box("steel", (6, 8, 5), place((HALF + 1.6, 72.6, foot.z)), r=0.5)
    # The XLR cable is tied to the arm, comes down the post and goes behind the
    # speaker to the front of the audio interface.
    back = head - axis * 5.7
    rod("plastic", back + axis * 0.4, back - axis * 4.6, 0.95, seg=24)
    rod("steel_light", back - axis * 0.1, back - axis * 0.5, 1.0, seg=24)
    start, below = joint + down, Vector((0, -1.75, 0))
    along_arm = [start.lerp(elbow, t) + below for t in (0.2, 0.5, 0.8)]
    along_post = [elbow.lerp(foot, t) + below * 1.1 for t in (0.3, 0.75)]
    for t in (0.22, 0.5, 0.78):
        at, n = start.lerp(elbow, t), (elbow - start).normalized()
        rod("rubber", at - n * 0.7 + below * 0.2, at + n * 0.7 + below * 0.2, 1.72, seg=24)
    jack, out = interface_at(-3.4, 6.4), interface_at(-3.4, 11.2)
    wire(
        [
            back - axis * 4.4,
            back - axis * 7.5 + Vector((0, -1.6, 0)),
            *along_arm,
            elbow + Vector((0.4, -3, 0.6)),
            *along_post,
            foot + Vector((-1.9, -3, 0.6)),
            (foot.x - 1.9, TOP + 3.6, foot.z + 0.6),
            (67, TOP + 0.8, -12),
            (61, TOP + 0.36, -9.6),
            (52, TOP + 0.36, -7),
            (47, TOP + 0.36, -1.4),
            (41, TOP + 0.36, 1),
            (34.5, TOP + 0.36, 0.6),
            (30.8, TOP + 1.3, 0.2),
            out,
        ],
        0.32,
        plugs=False,
    )
    rod("plastic", jack - (out - jack) * 0.06, out + (out - jack) * 0.06, 0.95, seg=24)
    rod("steel_light", jack, jack.lerp(out, 0.14), 1.0, seg=24)


# ----------------------------------------------------------------------- PC


def pc(x, z):
    """Abkoncore Helios 500: 22.5 x 47 x 44 cm, angled front corners."""
    m = place((x, 0, z))
    w, d = 11.25, 22
    outline = [(-w, -d), (w, -d), (w, d - 8), (w - 5.2, d), (-w + 5.2, d), (-w, d - 8)]
    prism("case", outline, 45, m @ place((0, 2, 0)), r=0.35)
    for px in (-8, 8):
        for pz in (-17, 11):
            box("rubber", (4, 2.4, 6), m @ place((px, 1.2, pz)), r=0.4)
    box("glass", (11.6, 43.6, 0.5), m @ place((0, 24.5, d + 0.06)), r=0.15)
    box("glass", (0.5, 40, 32), m @ place((-w - 0.06, 24.5, -4.5)), r=0.15)
    # mesh vents on the angled corners
    for s in (-1, 1):
        turn = math.degrees(math.atan2(8, 5.2))
        at = m @ place((s * (w - 2.6), 0, d - 4), (0, s * turn, 0))
        for y, h in ((34.5, 15), (12, 13)):
            vent = box("vent", (5.6, h, 0.6), at @ place((0, y, 0.12)), r=0.2)
            map_uv(vent, lambda p: ((p.x + p.z) / 6, p.y / 6))
            box("case", (6.6, 0.8, 1.3), at @ place((0, y - h / 2 - 0.4, 0.2)), r=0.2)
    top = box("vent", (17, 0.5, 27), m @ place((0, 47.1, -5)), r=0.2)
    map_uv(top, lambda p: (p.x / 9, p.z / 9))
    for i, mat in enumerate(("black", "black", "usb", "usb")):
        box("steel_light", (1.5, 0.12, 0.8), m @ place((0.4 + i * 2.2, 47.04, 11.6)), r=0.05, seg=1)
        box(mat, (1.25, 0.14, 0.5), m @ place((0.4 + i * 2.2, 47.06, 11.6)), r=0.04, seg=1)
    box("steel_light", (2.2, 0.3, 1.8), m @ place((-8, 47.1, 11.6)), r=0.1)
    for px in (-5.2, -3):
        rod("plastic", (px, 46.9, 11.6), (px, 47.25, 11.6), 0.6, m)


# where each wire starts and ends, so check.py can see that it is plugged in
WIRES = []


def wire(points, r=0.28, plugs=True):
    """A cable. Both ends have to be inside something, plugs come with it."""
    points = [Vector(p) for p in points]
    own = [cable("rubber", points, r)]
    if plugs:
        for a, b in ((points[0], points[1]), (points[-1], points[-2])):
            own.append(rod("plastic", a, a + (b - a).normalized() * 2, r * 2, seg=16))
    WIRES.append((own, points[0], points[-1]))


def interface_at(px, pz, y=2.6):
    """A point on the audio interface, seen from its middle."""
    return place((INTERFACE[0], TOP + y, INTERFACE[1]), (0, INTERFACE[2], 0)) @ Vector((px, 0, pz))


def cables():
    """Everything ends in a device or in the tray under the desk."""
    lying, over, under = TOP + 0.36, (73.6, -31.4), (67.4, -30)

    def to_tray(x, end):
        """Over the rear edge of the desk and into the tray from behind."""
        return [(x, lying, -28.6), (x, *over), (x + (end - x) * 0.4, *under), (end, 66, -24.8)]

    # keyboard
    wire([(-6, TOP + 0.75, -10.4), (-5.6, TOP + 0.7, -13.4), (-2, lying, -18), (3, lying, -23), *to_tray(4, 6)], 0.2)
    # audio interface
    wire([interface_at(2, -5.6), interface_at(2.2, -8.6), (39, lying, -24), *to_tray(35, 28)], 0.2)
    # Speakers: sound from the interface, power, and the cable between the two.
    right, left = Vector((59, TOP + 8, 2.3)), Vector((-57, TOP + 8, 1.3))
    wire([right, right + Vector((1, -0.4, -3)), (59, TOP + 1, -5.4), (54, lying, -14.6), interface_at(6, -9.4, 1.4), interface_at(6, -5.6)], 0.2)
    wire([right + Vector((3, -2, 1)), right + Vector((4, -2.6, -2)), (63, TOP + 0.9, -6), (58, lying, -20), *to_tray(52, 29)], 0.24)
    wire([left, left + Vector((-1, -0.4, -3)), (-57, TOP + 0.8, -7), (-49, lying, -18), (-44, lying, -28.6), (-44, *over), (-42, 64, -29.6), (-34, 63.6, -25), (-29, 65.5, -21)], 0.24)
    # monitors
    for x, y in ((-10, 106), (0, 104), (-9, 134)):
        wire([(x, y, -22.4), (x, y - 1.4, -26), (x + 0.4, y - 12, -30.6), (x + 1, 86, -31.4), (x + 1.4, 74, -32), (x + 2, 67.4, -30), (x + 2, 66, -24.8)])
    wire([(48, 110, -17), (47.6, 107, -21), (46, 98, -28), (46.6, 84, -31.4), (45, 74, -32), (38, 67, -30), (29, 66, -23.6)])
    # tray to the back of the PC
    for i, (dx, sag) in enumerate(((0, 44), (3, 38), (7, 50), (11, 41))):
        wire([(25 + i * 1.3, 66, -24.8), (38 + dx, 58, -29), (54 + dx, sag, -32.6), (68 + dx * 0.4, 30 + i * 3, -34.6), (76 + i * 2, 29 + i * 4, -34.8), (77 + i * 2, 29.5 + i * 4, -31.6)], 0.34, plugs=False)


# audio interface: x, z, turn
INTERFACE = (38, -11, -24)


def build():
    room()
    desk()
    monitors()
    speaker(-53, 12, 20, powered=False)
    speaker(55, 13, -20, powered=True)
    glove80(-1, -16.5, 12.2, 5, TOP)
    glove80(1, 12.6, 12.6, -5, TOP)
    black_keyboard(-5, -4.6, -1)
    mouse_pad(31, 17)
    mouse(30, 14, -8)
    interface(*INTERFACE)
    phone(25.5, 0.5, -26)
    puck(-1, 7.6, 6, 5, 2.4, 10)
    puck(20.4, -7.6, 5.4, 4.6, 2.2)
    puck(34.5, 3.9, 4.6, 4.6, 0.8)
    left_arms()
    microphone()
    pc(80, -10)
    cables()
