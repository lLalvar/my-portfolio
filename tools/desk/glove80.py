"""The split keyboard: MoErgo Glove80, white, with palm rests.

There is no public model of it. The keys are placed from photos, scaled to the
official sizes: one half is 186 mm wide, 206 mm deep and 60 mm high. The user's
own order of the thumb keys.
"""

import math

import bmesh
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

from shapes import add, cable, no_underside, place, rod, text

# Left half, in mm and degrees. The point is the middle of the top of the cap,
# from the D key: x to the thumb, y away from the chair, z up from the desk.
# name, left letter, right letter, x, y, z, pitch, roll, yaw
KEYS = [
    ("C6R1", "F1", "F10", -60.2, 40.6, 39.1, 27, -6, 0),
    ("C6R2", "= +", "- _", -59.7, 25.3, 30.4, 23, -6, 0),
    ("C6R3", "Tab", "\\ |", -58.9, 9.0, 24.4, 19, -6, 0),
    ("C6R4", "Esc", "' \"", -58.8, -7.9, 21.3, 2, -6, 0),
    ("C6R5", "` ~", "PgUp", -59.5, -25.3, 22.3, -10, -6, 0),
    ("C6R6", "", "PgDn", -61.0, -41.3, 26.5, -30, -6, 0),
    ("C5R1", "F2", "F9", -41.4, 39.9, 40.5, 31, -6, 0),
    ("C5R2", "1 !", "0 )", -40.6, 24.4, 32.3, 24, -6, 0),
    ("C5R3", "Q", "P", -40.1, 8.0, 25.9, 16, -6, 0),
    ("C5R4", "A", "; :", -40.4, -8.9, 22.9, 3, -6, 0),
    ("C5R5", "Z", "/ ?", -41.0, -25.9, 24.2, -12, -6, 0),
    ("C5R6", "Home", "] }", -42.7, -41.4, 29.7, -30, -6, 0),
    ("C4R1", "F3", "F8", -22.1, 45.7, 40.7, 42, -9, 0),
    ("C4R2", "2 @", "9 (", -20.5, 32.5, 29.0, 33, -9, 0),
    ("C4R3", "W", "O", -19.9, 16.9, 21.9, 16, -9, 0),
    ("C4R4", "S", "L", -20.1, -0.5, 19.8, -2, -9, 0),
    ("C4R5", "X", ". >", -21.1, -17.5, 22.8, -17, -9, 0),
    ("C4R6", "End", "[ {", -23.0, -32.6, 29.2, -35, -9, 0),
    ("C3R1", "F4", "F7", -3.4, 46.2, 41.0, 42, -14, 0),
    ("C3R2", "3 #", "8 *", -1.2, 33.2, 29.0, 33, -14, 0),
    ("C3R3", "E", "I", 0.1, 17.3, 21.9, 15, -14, 0),
    ("C3R4", "D", "K", 0.0, 0.0, 20.0, -3, -14, 0),
    ("C3R5", "C", ", <", -1.0, -17.5, 23.9, -16, -14, 0),
    ("C3R6", "←", "↓", -3.5, -32.3, 28.8, -35, -14, 0),
    ("C2R1", "F5", "F6", 13.4, 44.8, 49.0, 42, -18, 0),
    ("C2R2", "4 $", "7 &", 16.5, 31.4, 37.4, 31, -18, 0),
    ("C2R3", "R", "U", 18.6, 15.2, 31.1, 14, -18, 0),
    ("C2R4", "F", "J", 18.9, -1.9, 29.1, -1, -18, 0),
    ("C2R5", "V", "M", 17.3, -19.0, 31.8, -13, -18, 0),
    ("C2R6", "→", "↑", 14.1, -34.2, 36.5, -35, -18, 0),
    ("C1R2", "5 %", "6 ^", 33.2, 30.0, 45.6, 28, -28, 0),
    ("C1R3", "T", "Y", 35.1, 13.9, 39.5, 13, -28, 0),
    ("C1R4", "G", "H", 35.4, -3.6, 37.7, -0, -28, 0),
    ("C1R5", "B", "N", 33.7, -20.8, 39.8, -13, -28, 0),
    ("T1", "Shift", "Bksp", 57.1, -39.4, 49.2, 8, 0, -28),
    ("T2", "Layer", "Delete", 73.8, -50.3, 47.9, 8, 0, -39),
    ("T3", "Alt", "Shift", 87.6, -64.2, 46.6, 8, 0, -52),
    ("T4", "Alt", "Space", 38.2, -51.6, 45.7, 7, 0, -18),
    ("T5", "Control", "Enter", 57.2, -61.0, 43.8, 7, 0, -36),
    ("T6", "System", "Control", 72.8, -75.7, 42.1, 7, 0, -51),
]
ABOVE = 9.2  # top of a cap above the case
BAND = 8  # thickness of the case
FAN = (15, -122)  # the thumb keys stand on circles around this point


def cap(m):
    """All 80 caps are the same: soft edges and a hollow from front to back."""
    w, d, h = 1.73, 1.62, 0.52
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        s = 0.86 if v.co.y > 0 else 1
        v.co = Vector((v.co.x * w * s, v.co.y * h, v.co.z * d * s))
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.13, segments=2, profile=0.6, affect="EDGES")
    for at in (-0.4, -0.2, 0, 0.2, 0.4):
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(at, 0, 0), plane_no=(1, 0, 0))
    for v in bm.verts:
        if v.co.y > h / 2 - 0.02:
            v.co.y -= 0.075 * max(0, 1 - (v.co.x / 0.62) ** 2)
    no_underside(bm)
    add(bm, "cap", m @ place((0, -h / 2, 0)))


def switch(m):
    """What shows between a cap and the case: clear walls on a red foot."""
    for mat, size, height, y in (("switch", 1.44, 0.36, -0.07), ("clear", 1.3, 0.34, 0.26)):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            v.co = Vector((v.co.x * size, v.co.y * height, v.co.z * size))
        add(bm, mat, m @ place((0, y - ABOVE / 10, 0)))


def label(m, string):
    small, _, main = string.rpartition(" ")
    if small:  # "2 @" has the second sign above the first
        small, main = main, small
        text("legend", small, 0.3, m @ place((0, -0.035, -0.32)))
        text("legend", main, 0.42, m @ place((0, -0.045, 0.2)))
    elif string:
        size = 0.46 if len(string) == 1 else 0.33 if len(string) < 4 else 0.28 if len(string) < 7 else 0.235
        text("legend", string, size, m @ place((0, -0.03, 0)))


def solid(mat, top, down, m, bevel=0.05):
    """Closed block from its top faces, given as lists of corners."""
    bm = bmesh.new()
    corners = {}

    def corner(p):
        key = tuple(round(c, 3) for c in p)
        if key not in corners:
            corners[key] = bm.verts.new(p)
        return corners[key]

    faces = [bm.faces.new([corner(p) for p in face]) for face in top]
    rim = {e for f in faces for e in f.edges if len(e.link_faces) == 1}
    made = bmesh.ops.extrude_face_region(bm, geom=faces, use_keep_orig=True)["geom"]
    for v in made:
        if isinstance(v, bmesh.types.BMVert):
            v.co += down(v.co) if callable(down) else Vector(down)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel:
        edges = [e for e in rim if e.is_valid]
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=2, profile=0.5, affect="EDGES")
    return add(bm, mat, m)


def glove80(side, x, z, turn, desk):
    """One half. side is -1 for the left hand."""
    flip = -side
    base = place((x, desk, z), (0, turn, 0))

    def at(px, py, pz):
        return Vector((px * flip / 10, pz / 10, -py / 10))

    columns, thumbs = {}, []
    for name, left, right, kx, ky, kz, pitch, roll, yaw in KEYS:
        m = base @ Matrix.Translation(at(kx, ky, kz))
        m = m @ place((0, 0, 0), (0, yaw * flip, 0)) @ place((0, 0, 0), (pitch, 0, 0)) @ place((0, 0, 0), (0, 0, -roll * flip))
        cap(m)
        switch(m)
        label(m, left if side < 0 else right)
        if name[0] == "C":
            # the point on the case under the key
            a = math.radians(pitch)
            columns.setdefault(int(name[1]), []).append(
                (kx, ky + ABOVE * math.sin(a), kz - ABOVE * math.cos(a), math.tan(a), math.tan(math.radians(-roll)))
            )
        else:
            thumbs.append((kx, ky, kz))

    # Every column is its own strip with one flat facet per key. The strips do
    # not line up, which gives the small steps of the real case.
    body = []
    rear = {6: 59.4, 5: 59.8, 4: 61, 3: 62, 2: 62, 1: 44}
    front = {6: -58.1, 5: -58.6, 4: -59.4, 3: -60.2, 2: -61, 1: -43}

    def border(c, row_y):
        """x between a column and the next one towards the thumb."""
        a, b = (sorted(columns[i], key=lambda k: abs(k[1] - row_y))[0][0] for i in (c, c - 1))
        return (a + b) / 2

    for c, keys in columns.items():
        profile = [(rear[c], keys[0][2] + (rear[c] - keys[0][1]) * keys[0][3])]
        for p, q in zip(keys, keys[1:]):
            y = (p[1] + q[1]) / 2
            if abs(p[3] - q[3]) > 0.05:
                cross = (q[2] - q[1] * q[3] - p[2] + p[1] * p[3]) / (p[3] - q[3])
                if q[1] < cross < p[1]:
                    y = cross
            profile.append((y, (p[2] + (y - p[1]) * p[3] + q[2] + (y - q[1]) * q[3]) / 2))
        # behind the last key the strip levels off, so the front edge is straight
        after = keys[-1][1] - 8.4
        profile.append((after, keys[-1][2] - 8.4 * keys[-1][3]))
        level = 27.6 + (6 - c) * 2.1 if c > 1 else keys[-1][2] - 14 * keys[-1][3]
        profile.append((front[c], level))
        lean = keys[0][4]
        rows = []
        for y, height in profile:
            mid = sorted(keys, key=lambda k: abs(k[1] - y))[0][0]
            outer = mid - 15.2 if c == 6 else border(c + 1, y)
            inner = mid + 13.6 if c == 1 else mid + 12 if c == 2 and y > 44 else border(c, y)
            rows.append([at(px, y, height + (px - mid) * lean) for px in (outer - 0.3, inner + 0.3)])
        faces = [(a[0], a[1], b[1], b[0]) for a, b in zip(rows, rows[1:])]
        body.append(solid("white", faces, (0, -BAND / 10, 0), base))

    def fan(radius, deg):
        a = math.radians(deg)
        return FAN[0] + radius * math.sin(a), FAN[1] + radius * math.cos(a)

    # the thumb keys stand on two steps, each a piece of a ring
    for near, far, first_near, first_far, last_near, last_far, start, fall, tilt, thick in (
        (61, 84.5, 1.5, 11, 64, 61.4, 38.2, 0.112, 0.12, 9.5),
        (83.5, 112, 18.5, 18.5, 61.4, 58.8, 42.9, 0.108, 0.14, 14),
    ):
        rows = []
        for i in range(13):
            pair = []
            for radius, first, last in ((near, first_near, last_near), (far, first_far, last_far)):
                deg = first + (last - first) * i / 12
                height = start - fall * deg + (radius - (near + far) / 2) * tilt
                pair.append(at(*fan(radius, deg), height))
            rows.append(pair)
        faces = [(a[0], a[1], b[1], b[0]) for a, b in zip(rows, rows[1:])]
        body.append(solid("white", faces, (0, -thick / 10, 0), base))
    # the wedge between the well and the first lower thumb key
    foot = [at(13, -61.4, 36), at(23.6, -38, 33), at(31, -40, 36), at(29.2, -61.4, 36)]
    peak = at(26, -44.5, 41)
    faces = [(a, b, peak) for a, b in zip(foot, foot[1:] + foot[:1])]
    body.append(solid("white", faces, (0, -0.7, 0), base, 0))

    # palm rest: two flat planes that meet in a crease
    outer, crease, hand = (-76.3, -59.6, 25.4), (15.8, -63, 35.6), (68, -98.4, 31)
    inner, corner = (41.2, -142, 24), (-76, -136.4, 11)
    n = (Vector(hand) - Vector(crease)).cross(Vector(inner) - Vector(crease))
    arc = []
    for i in range(1, 18):
        px, py = fan(58.6, 1 + i * 63 / 18)
        arc.append((px, py, crease[2] - (n.x * (px - crease[0]) + n.y * (py - crease[1])) / n.z))
    palm = [[at(*p) for p in (outer, crease, inner, corner)], [at(*p) for p in (crease, *arc, hand, inner)]]
    body.append(solid("palm", palm, (0, -0.55, 0), base, 0.09))
    # it hangs on the case with a tongue on each side, under the surface
    for (ax, ay, az), (bx, by, bz) in (((-55, -50, 17), (-55, -74, 21)), ((-10, -50, 25), (-10, -76, 26.6)), ((52, -76, 28), (44, -92, 27))):
        rod("white", at(ax, ay, az), at(bx, by, bz), 0.3, base, seg=12)

    # the black foam where it meets the thumb keys
    foam = []
    for px, py, height in arc:
        out = 59.7 / math.hypot(px - FAN[0], py - FAN[1])
        foam.append(at(FAN[0] + (px - FAN[0]) * out, FAN[1] + (py - FAN[1]) * out, height - 0.6))
    cable("rubber", foam, 0.11, base, raw=True)

    # legs, as long as it takes to reach what is above them
    trees = [
        BVHTree.FromPolygons([v.co for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons])
        for o in body
    ]
    for px, py in ((-66, 41.5), (35, 38), (-66, -47.5), (74, -47.5), (-66, -123.3), (35, -123.3)):
        foot = base @ at(px, py, 0)
        hits = [t.ray_cast(foot - Vector((0, 1, 0)), Vector((0, 1, 0)))[0] for t in trees]
        end = min(h.y for h in hits if h) + 0.3
        rod("white", (foot.x, desk, foot.z), (foot.x, desk + 0.5, foot.z), 0.6, seg=20)
        if end - desk > 1.6:
            rod("steel_light", (foot.x, desk + 0.4, foot.z), (foot.x, desk + 0.75, foot.z), 0.25, seg=12)
            rod("white", (foot.x, desk + 0.7, foot.z), (foot.x, end, foot.z), 0.6, seg=20)
        else:
            rod("white", (foot.x, desk + 0.4, foot.z), (foot.x, end, foot.z), 0.6, seg=20)
