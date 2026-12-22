"""Every object on and around the desk, measured from photos and data sheets.

Centimetres, y up, +z towards the chair, x = 0 in the middle of the desk.
"""

import math

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

from shapes import (
    ID,
    PARTS,
    add,
    along,
    box,
    cable,
    curve,
    lathe,
    map_uv,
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
    rod("steel", (x, 62, z), (x, 71, z), 0.8)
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

LEFT_KEYS = [
    ["F1", "F2", "F3", "F4", "F5", None],
    ["=", "1", "2", "3", "4", "5"],
    ["Tab", "Q", "W", "E", "R", "T"],
    ["Esc", "A", "S", "D", "F", "G"],
    ["`", "Z", "X", "C", "V", "B"],
    ["", "Home", "End", "<", ">", None],
]
RIGHT_KEYS = [
    [None, "F6", "F7", "F8", "F9", "F10"],
    ["6", "7", "8", "9", "0", "-"],
    ["Y", "U", "I", "O", "P", "\\"],
    ["H", "J", "K", "L", ";", "'"],
    ["N", "M", ",", ".", "/", "PgUp"],
    [None, "^", "v", "[", "]", "PgDn"],
]
LEFT_THUMB = ["Shift", "Ctrl", "Lower", "Bksp", "Del", "Alt"]
RIGHT_THUMB = ["Lower", "Ctrl", "Shift", "Alt", "Enter", "Space"]


def keycap(m, label, size=1.6):
    box("switch", (1.3, 0.7, 1.3), m @ place((0, -0.55, 0)), r=0.1, seg=1)
    box("cap", (size, 0.78, size), m, r=0.2, seg=2, taper=0.84)
    if label:
        s = 0.62 if len(label) == 1 else 0.36
        text("legend", label, s, m @ place((0, 0.42, 0)))


def glove80(side, x, z, turn):
    """One half of the split keyboard. side is -1 for the left hand."""
    base = place((x, TOP + 2.6, z), (0, turn, 0)) @ place((0, 0, 0), (0, 0, side * 7))
    flip = -side  # the outline below is drawn for the left hand
    keys, thumb = (LEFT_KEYS, LEFT_THUMB) if side < 0 else (RIGHT_KEYS, RIGHT_THUMB)
    stagger = [0.7, 0.6, 0, -0.45, 0, 0.35]
    pitch = 1.82

    def key_at(col, row):
        """Position in the curved well. col counts from the outer edge."""
        a = (row - 3.3) * 0.235
        r = 7.6
        cx = -7.2 + col * pitch
        lift = 0.055 * (col - 2.4) ** 2
        return (
            cx * flip,
            1.0 + r * (1 - math.cos(a)) * 1.05 + lift,
            -3.6 + r * math.sin(a) + stagger[min(max(int(round(col)), 0), 5)],
            a,
        )

    for row, line in enumerate(keys):
        for i, label in enumerate(line):
            if label is None:
                continue
            col = i if side < 0 else 5 - i
            px, py, pz, a = key_at(col, row)
            tip = (col - 2.4) * 3.2 * flip
            keycap(base @ place((px, py, pz), (-math.degrees(a), 0, tip)), label)

    # the shell under the keys follows the same curve
    rows = [-0.72 + i * 0.4 for i in range(17)]
    cols = [-0.6 + i * 0.2 for i in range(32)]

    def shell(col, row):
        px, py, pz, a = key_at(col, row)
        c = min(max(col, 0), 5)
        lo = int(c)
        t = c - lo
        s = stagger[lo] * (1 - t) + stagger[min(lo + 1, 5)] * t
        pz += s - stagger[min(max(int(round(col)), 0), 5)]
        return px, py - 0.62, pz

    def slab(mat, top, thick, low=-9):
        """Closed plate under a grid of points, with softened edges."""
        bm = bmesh.new()
        up = [[bm.verts.new(p) for p in row] for row in top]
        dn = [[bm.verts.new((p[0], max(p[1] - thick, low), p[2])) for p in row] for row in top]
        R, C = len(top), len(top[0])
        for g in (up, dn):
            for j in range(R - 1):
                for i in range(C - 1):
                    bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
        rim = [(0, i) for i in range(C)] + [(j, C - 1) for j in range(1, R)]
        rim += [(R - 1, i) for i in range(C - 2, -1, -1)] + [(j, 0) for j in range(R - 2, 0, -1)]
        edges = []
        for (a, b), (c, d) in zip(rim, rim[1:] + rim[:1]):
            bm.faces.new((up[a][b], up[c][d], dn[c][d], dn[a][b]))
            edges += [bm.edges.get((g[a][b], g[c][d])) for g in (up, dn)]
        # rounding only works when all faces already point the same way
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bmesh.ops.bevel(bm, geom=edges, offset=0.12, segments=2, profile=0.5, affect="EDGES")
        return add(bm, mat, base)

    body = [slab("white", [[shell(c, r) for c in cols] for r in rows], 1.5, -0.7)]

    def mirrored(pts):
        return [(px * flip, pz) for px, pz in (pts if flip > 0 else pts[::-1])]

    # The thumb keys fan around the palm, on a block that grows out of the
    # corner of the well.
    cx, cz, block = -1.2, 10.4, 1.6

    def fan(radius, deg):
        a = math.radians(deg)
        return cx + radius * math.sin(a), cz - radius * math.cos(a)

    arc = [19.5 + i * 31.5 / 12 for i in range(13)]
    outline = [fan(14.5, a) for a in arc] + [fan(10.35, a) for a in arc[::-1]]
    body.append(prism("white", mirrored(outline), block + 0.5, base @ place((0, -0.5, 0)), r=0.18))
    for i, label in enumerate(thumb):
        col, row = i % 3, i // 3
        px, pz = fan(13.4 - row * 1.85, 27 + col * 8.6 + row * 1.2)
        keycap(
            base @ place((px * flip, block + 0.6, pz), (0, (-14 - col * 13) * flip, 0)),
            label,
            1.55,
        )

    # the palm rest starts at the edge of the well and the thumb block and
    # slopes down to the front
    back = [shell(-0.6 + i * 0.4, rows[-1]) for i in range(15)]
    back = [(px * flip, py, pz) for px, py, pz in back]
    for i in range(10):
        px, pz = fan(10.35, 23.5 + i * 3)
        back.append((px, block, pz))
    corners = [Vector((-8.3, 11)), Vector((2.6, 10.6)), Vector((7.2, 4.9))]
    first = (corners[1] - corners[0]).length
    total = first + (corners[2] - corners[1]).length
    grid = []
    for j in range(9):
        t = j / 8
        row = []
        for i, (bx, by, bz) in enumerate(back):
            way = i / (len(back) - 1) * total
            f = (
                corners[0].lerp(corners[1], way / first)
                if way < first
                else corners[1].lerp(corners[2], (way - first) / (total - first))
            )
            y = (by - 0.12) * (1 - t) + 0.2 * t + 0.35 * math.sin(math.pi * t)
            row.append(((bx + (f.x - bx) * t) * flip, y, bz - 0.05 + (f.y - bz) * t))
        grid.append(row)
    body.append(slab("palm", grid, 1.0))

    # every foot is as long as it takes to reach the case above it
    trees = [
        BVHTree.FromPolygons(
            [v.co for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons]
        )
        for o in body
    ]
    for px, pz in ((-6.8, 9.6), (2.2, 9.2), (7.6, 1.6), (-7, -7.8), (1.6, -7.8)):
        foot = base @ Vector((px * flip, 0, pz))
        start = Vector((foot.x, TOP - 1, foot.z))
        hits = [t.ray_cast(start, Vector((0, 1, 0)))[0] for t in trees]
        end = min(h.y for h in hits if h) + 0.3
        rod("white", (foot.x, TOP, foot.z), (foot.x, end, foot.z), 0.5, seg=16)
        rod("grey", (foot.x, TOP, foot.z), (foot.x, TOP + 0.5, foot.z), 0.75, seg=16)


def black_keyboard(x, z, turn):
    m = place((x, TOP, z), (0, turn, 0)) @ place((0, 0, 0), (2.5, 0, 0))
    box("black", (37.6, 1.9, 13.4), m @ place((0, 1.2, 0)), r=0.5)
    wide = {
        2: [1.5] + [1] * 12 + [1.5],
        3: [1.75] + [1] * 11 + [2.25],
        4: [2.25] + [1] * 10 + [2.75],
        5: [1.25] * 3 + [6.25] + [1.25] * 4,
    }
    u = 1.94
    for row in range(6):
        x0 = -18.2
        for w in wide.get(row, [1] * 13 + [2]):
            box("key", (w * u - 0.22, 0.8, u - 0.22), m @ place((x0 + w * u / 2, 2.4, -5.1 + row * 2.03)), r=0.18, seg=1, taper=0.9)
            x0 += w * u
        for c in range(4):
            box("key", (u - 0.22, 0.8, u - 0.22), m @ place((x0 + 0.35 + u / 2 + c * u, 2.4, -5.1 + row * 2.03)), r=0.18, seg=1, taper=0.9)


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
    back = head - axis * 5.8
    d = Vector((0, -0.75, 0))
    cable(
        "rubber",
        [
            back,
            back - axis * 3 + Vector((0, -1, 0)),
            joint.lerp(elbow, 0.12) + d * 3.4,
            joint.lerp(elbow, 0.45) + d * 2.6,
            joint.lerp(elbow, 0.75) + d * 3,
            elbow + Vector((1.6, -3, 1)),
            elbow.lerp(foot, 0.5) + d * 3,
            foot + Vector((1.5, -2, 1.5)),
            (HALF + 5, 68, -18),
            (HALF + 3, 60, -26),
        ],
        0.32,
    )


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


def cables():
    c = lambda pts, r=0.28: cable("rubber", pts, r)
    # from the right half of the split keyboard, not plugged in
    c([(12.5, TOP + 3.6, 10.5), (10.6, TOP + 0.9, 8.6), (7.4, TOP + 0.24, 7), (4.6, TOP + 0.35, 5.8)], 0.24)
    plug = place((3.9, TOP + 0.4, 5.5), (0, 67, 0))
    box("plastic", (1.1, 0.75, 2.2), plug, r=0.2)
    box("steel_light", (0.8, 0.28, 1), plug @ place((0, 0, -1.4)), r=0.1)
    c([(17, TOP + 0.35, -7), (14, TOP + 0.35, -16), (6, TOP + 0.35, -22), (4, TOP + 0.35, -32), (6, 66, -33)])
    c([(39, TOP + 2.5, -12), (34, TOP + 0.4, -20), (30, TOP + 0.4, -30), (30, 66, -33)])
    # monitors to the tray
    for x, y in ((-8, 106), (-2, 104), (-6.4, 134)):
        c([(x, y, -23.5), (x - 1, y - 12, -30), (x - 0.5, 86, -31), (x, 74, -32.6), (x + 2, 66, -27)])
    # tray to the PC
    for i, (dx, sag) in enumerate(((0, 44), (3, 38), (7, 50), (11, 41))):
        c([(26 + dx * 0.4, 66, -22), (38 + dx, 57, -28), (54 + dx, sag, -31), (68 + dx * 0.5, 30 + i * 3, -31.5), (76 + i, 28 + i * 4, -29)], 0.36)


def build():
    room()
    desk()
    monitors()
    speaker(-53, 12, 20, powered=False)
    speaker(55, 13, -20, powered=True)
    glove80(-1, -12.5, 16.5, 4)
    glove80(1, 13.5, 17.5, -4)
    black_keyboard(-3, -4.6, -1)
    mouse_pad(31, 17)
    mouse(30, 14, -8)
    interface(38, -11, -24)
    phone(25.5, 0.5, -26)
    puck(-1, 7.6, 6, 5, 2.4, 10)
    puck(19.5, -7.5, 5.4, 4.6, 2.2)
    puck(33.5, 3.4, 4.6, 4.6, 0.8)
    left_arms()
    microphone()
    pc(80, -10)
    cables()
