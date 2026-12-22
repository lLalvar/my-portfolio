"""Mesh helpers. Everything is in centimetres with y up and +z towards the chair."""

import math
from collections import defaultdict

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

PARTS = defaultdict(list)  # group name -> objects
MATERIALS = {}


def material(name, color, rough=0.5, metal=0.0, texture=None, glow=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    shader = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    linear = [
        c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
        for c in (int(color[i : i + 2], 16) / 255 for i in (1, 3, 5))
    ]
    shader.inputs["Base Color"].default_value = (*linear, 1)
    shader.inputs["Roughness"].default_value = rough
    shader.inputs["Metallic"].default_value = metal
    if glow:
        shader.inputs["Emission Color"].default_value = (*linear, 1)
        shader.inputs["Emission Strength"].default_value = glow
    if texture:
        node = nodes.new("ShaderNodeTexImage")
        node.image = bpy.data.images.load(str(texture))
        links.new(node.outputs["Color"], shader.inputs["Base Color"])
    MATERIALS[name] = m
    return m


def place(pos=(0, 0, 0), rot=(0, 0, 0), scale=1):
    """rot is in degrees, applied as x, then y, then z of the parent."""
    return (
        Matrix.Translation(Vector(pos))
        @ Euler([math.radians(a) for a in rot], "XZY").to_matrix().to_4x4()
        @ Matrix.Scale(scale, 4)
    )


ID = Matrix.Identity(4)


def add(bm, mat, m=ID, group="desk", smooth=True, facing=None, check=None):
    mesh = bpy.data.meshes.new(mat)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if facing:
        # light is baked on the front only, and an open surface has no outside
        wrong = [f for f in bm.faces if f.normal.dot(Vector(facing)) < 0]
        bmesh.ops.reverse_faces(bm, faces=wrong)
    if check and not check(bm.faces):
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    for f in bm.faces:
        f.smooth = smooth
    bm.to_mesh(mesh)
    bm.free()
    mesh.transform(m)
    if m.determinant() < 0:
        mesh.flip_normals()
    mesh.materials.append(MATERIALS[mat])
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    obj = bpy.data.objects.new(mat, mesh)
    bpy.context.collection.objects.link(obj)
    PARTS[group].append(obj)
    return obj


def box(mat, size, m=ID, r=0.3, seg=3, taper=None, group="desk", cuts=0, bend=0):
    """Box centred on the origin, with rounded edges."""
    w, h, d = size
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * w, v.co.y * h, v.co.z * d))
        if taper and v.co.y > 0:
            v.co.x *= taper
            v.co.z *= taper
    if r:
        bmesh.ops.bevel(
            bm,
            geom=bm.edges[:],
            offset=min(r, w / 2.01, h / 2.01, d / 2.01),
            segments=seg,
            profile=0.5,
            affect="EDGES",
        )
    for i in range(1, cuts):
        bmesh.ops.bisect_plane(
            bm,
            geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
            plane_co=(-w / 2 + w * i / cuts, 0, 0),
            plane_no=(1, 0, 0),
        )
    if bend:
        curve(bm, bend)
    return add(bm, mat, m, group)


def no_underside(bm):
    """Drops the faces of a keycap that nobody can see."""
    bm.normal_update()
    down = [f for f in bm.faces if f.normal.y < -0.3]
    bmesh.ops.delete(bm, geom=down, context="FACES")


def curve(bm, radius):
    """Bends around the viewer, so the sides come forward."""
    for v in bm.verts:
        a, r = v.co.x / radius, radius - v.co.z
        v.co.x, v.co.z = r * math.sin(a), radius - r * math.cos(a)


def prism(mat, outline, height, m=ID, r=0.2, seg=3, group="desk", round_corners=0):
    """Upright block with the given (x, z) outline, from y = 0 to height."""
    bm = bmesh.new()
    pts = rounded(outline, round_corners) if round_corners else outline
    face = bm.faces.new([bm.verts.new((x, 0, z)) for x, z in pts])
    top = bmesh.ops.extrude_face_region(bm, geom=[face])["geom"]
    bmesh.ops.translate(
        bm, vec=(0, height, 0), verts=[v for v in top if isinstance(v, bmesh.types.BMVert)]
    )
    if r:
        rim = [
            e
            for e in bm.edges
            if abs(e.verts[0].co.y - e.verts[1].co.y) < 1e-6
        ]
        bmesh.ops.bevel(
            bm, geom=rim, offset=r, segments=seg, profile=0.5, affect="EDGES"
        )
    return add(bm, mat, m, group)


def rounded(pts, radius, steps=5):
    """Rounds the corners of an outline."""
    out = []
    n = len(pts)
    for i in range(n):
        p = Vector(pts[i])
        a, b = Vector(pts[i - 1]) - p, Vector(pts[(i + 1) % n]) - p
        ra = min(radius, a.length * 0.45)
        rb = min(radius, b.length * 0.45)
        s, e = p + a.normalized() * ra, p + b.normalized() * rb
        for k in range(steps + 1):
            t = k / steps
            q = s * (1 - t) ** 2 + p * 2 * t * (1 - t) + e * t**2
            out.append((q.x, q.y))
    return out


def lathe(mat, profile, m=ID, seg=48, group="desk"):
    """Spins (radius, height) points around the y axis."""
    bm = bmesh.new()
    rings = []
    for r, y in profile:
        if r < 1e-5:
            rings.append([bm.verts.new((0, y, 0))])
        else:
            rings.append(
                [
                    bm.verts.new(
                        (
                            r * math.cos(2 * math.pi * k / seg),
                            y,
                            r * math.sin(2 * math.pi * k / seg),
                        )
                    )
                    for k in range(seg)
                ]
            )
    for a, b in zip(rings, rings[1:]):
        for k in range(seg):
            n = (k + 1) % seg
            quad = [a[k % len(a)], a[n % len(a)], b[n % len(b)], b[k % len(b)]]
            unique = list(dict.fromkeys(quad))
            if len(unique) > 2:
                bm.faces.new(unique)
    outward = None
    if profile[0][0] > 1e-5 or profile[-1][0] > 1e-5:

        def outward(faces):
            """Open shapes face up and out, like a speaker cone or a lens."""
            total = 0
            for f in faces:
                c = f.calc_center_median()
                side = Vector((c.x, 0, c.z)).normalized()
                total += f.calc_area() * (f.normal.y + 0.5 * f.normal.dot(side))
            return total > 0

    return add(bm, mat, m, group, check=outward)


def along(p0, p1):
    """Frame at p0 whose y axis points at p1, and the distance."""
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    return Matrix.Translation(p0) @ d.to_track_quat("Y", "Z").to_matrix().to_4x4(), d.length


def rod(mat, p0, p1, r, m=ID, seg=24, bevel=0.12, r2=None, group="desk"):
    frame, length = along(p0, p1)
    r2 = r if r2 is None else r2
    b = min(bevel, r * 0.5, r2 * 0.5, length / 3)
    return lathe(
        mat,
        [(0, 0), (r - b, 0), (r, b), (r2, length - b), (r2 - b, length), (0, length)],
        m @ frame,
        seg,
        group,
    )


def smooth_path(points, steps=8):
    pts = [Vector(p) for p in points]
    pts = [pts[0] * 2 - pts[1], *pts, pts[-1] * 2 - pts[-2]]
    out = []
    for i in range(1, len(pts) - 2):
        a, b, c, d = pts[i - 1 : i + 3]
        for k in range(steps):
            t = k / steps
            out.append(
                0.5
                * (
                    2 * b
                    + (c - a) * t
                    + (2 * a - 5 * b + 4 * c - d) * t**2
                    + (3 * b - a - 3 * c + d) * t**3
                )
            )
    out.append(pts[-2])
    return out


def cable(mat, points, r=0.25, m=ID, seg=8, steps=8, group="desk", raw=False):
    path = [Vector(p) for p in points] if raw else smooth_path(points, steps)
    bm = bmesh.new()
    rings = []
    side = Vector((0, 0, 1))
    for i, p in enumerate(path):
        t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        side = side - t * side.dot(t)
        if side.length < 1e-4:
            side = t.orthogonal()
        side.normalize()
        up = t.cross(side)
        rings.append(
            [
                bm.verts.new(
                    p
                    + side * r * math.cos(2 * math.pi * k / seg)
                    + up * r * math.sin(2 * math.pi * k / seg)
                )
                for k in range(seg)
            ]
        )
    for a, b in zip(rings, rings[1:]):
        for k in range(seg):
            bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    bm.faces.new(rings[0])
    bm.faces.new(rings[-1])
    return add(bm, mat, m, group)


def spring(mat, p0, p1, r=0.55, wire=0.09, turns=26, m=ID):
    frame, length = along(p0, p1)
    n = turns * 9
    pts = [
        (
            r * math.cos(2 * math.pi * k / 9),
            length * k / n,
            r * math.sin(2 * math.pi * k / 9),
        )
        for k in range(n + 1)
    ]
    return cable(mat, pts, wire, m @ frame, seg=4, raw=True)


def sheet(mat, points, m=ID, group="desk", uv=None, facing=None):
    """Surface through a grid of points."""
    bm = bmesh.new()
    rows = [[bm.verts.new(p) for p in row] for row in points]
    layer = bm.loops.layers.uv.new("UVMap")
    for j in range(len(rows) - 1):
        for i in range(len(rows[0]) - 1):
            f = bm.faces.new(
                (rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i])
            )
            if uv:
                for loop, (a, b) in zip(
                    f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))
                ):
                    loop[layer].uv = uv(a / (len(rows[0]) - 1), b / (len(rows) - 1))
    return add(bm, mat, m, group, facing=facing)


def map_uv(obj, fn):
    """Sets the texture coordinates from each corner's position."""
    mesh = obj.data
    layer = mesh.uv_layers[0]
    for loop in mesh.loops:
        layer.data[loop.index].uv = fn(mesh.vertices[loop.vertex_index].co)


_letters = {}


def text(mat, string, size, m=ID, bold=False):
    """Flat lettering in the x/z plane, centred, read from +z. Never lit."""
    key = (string, bold)
    if key not in _letters:
        c = bpy.data.curves.new("t", "FONT")
        c.body = string
        c.align_x, c.align_y = "CENTER", "CENTER"
        c.resolution_u = 2
        c.offset = 0.02 if bold else 0
        o = bpy.data.objects.new("t", c)
        _letters[key] = bpy.data.meshes.new_from_object(o)
        bpy.data.objects.remove(o)
    mesh = _letters[key].copy()
    mesh.transform(m @ Matrix.Scale(size, 4) @ Matrix.Rotation(-math.pi / 2, 4, "X"))
    mesh.materials.clear()
    mesh.materials.append(MATERIALS[mat])
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    obj = bpy.data.objects.new("text", mesh)
    bpy.context.collection.objects.link(obj)
    PARTS["ink"].append(obj)
    return obj
