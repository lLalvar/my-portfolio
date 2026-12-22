"""Finds parts that hang in the air and faces that point the wrong way."""

import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

TOUCH = 0.06  # centimetres


def inside_out(parts):
    """Parts with a face turned inwards. The page would show a hole there."""
    out = []
    for o in parts:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        closed = all(len(e.link_faces) == 2 for e in bm.edges)
        mixed = any(len(e.link_faces) == 2 and not e.is_contiguous for e in bm.edges)
        if mixed or (closed and bm.calc_volume(signed=True) < 0):
            out.append(o.name)
        bm.free()
    return out


def loose(parts):
    """Groups of parts that are not connected to the first one, the floor."""
    trees, boxes, points = [], [], []
    for o in parts:
        co = [v.co.copy() for v in o.data.vertices]
        trees.append(BVHTree.FromPolygons(co, [tuple(p.vertices) for p in o.data.polygons]))
        boxes.append([(min(p[k] for p in co), max(p[k] for p in co)) for k in range(3)])
        points.append(co)

    def inside(tree, p):
        ray, hits = Vector((0.31, 0.87, 0.38)).normalized(), 0
        while hits < 40 and (hit := tree.ray_cast(p, ray)[0]):
            p, hits = hit + ray * 1e-4, hits + 1
        return hits % 2 == 1

    def touch(a, b):
        if any(p[0] > q[1] + TOUCH or q[0] > p[1] + TOUCH for p, q in zip(boxes[a], boxes[b])):
            return False
        if trees[a].overlap(trees[b]):
            return True
        if inside(trees[a], points[b][0]) or inside(trees[b], points[a][0]):
            return True
        few, many = sorted((a, b), key=lambda i: len(points[i]))
        step = max(1, len(points[few]) // 400)
        return any(trees[many].find_nearest(p)[3] < TOUCH for p in points[few][::step])

    left, groups = set(range(len(parts))), []
    while left:
        todo = [min(left)]
        left.remove(todo[0])
        group = []
        while todo:
            i = todo.pop()
            group.append(i)
            found = [j for j in left if touch(i, j)]
            left.difference_update(found)
            todo += found
        groups.append(group)
    return [
        (
            [parts[i].name for i in group[:6]],
            [round((min(boxes[i][k][0] for i in group) + max(boxes[i][k][1] for i in group)) / 2, 1) for k in range(3)],
        )
        for group in groups[1:]
    ]


def unplugged(wires, parts):
    """Ends of cables that are not inside or against another part."""
    trees = [
        (o, BVHTree.FromPolygons([v.co for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons]))
        for o in parts
    ]
    out = []
    for own, *ends in wires:
        for end in ends:
            if not any(tree.find_nearest(end, 1.5)[0] for o, tree in trees if o not in own):
                out.append([round(v, 1) for v in end])
    return out
