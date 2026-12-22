"""Builds the desk in Blender. See README.md.

    blender -b --factory-startup -P build.py -- <work folder> preview [x,y,z tx,ty,tz fov name]...
    blender -b --factory-startup -P build.py -- <work folder> bake [size] [samples]
    blender -b --factory-startup -P build.py -- <work folder> empty <samples>
    blender -b --factory-startup -P build.py -- <work folder> check
"""

import json
import math
import sys
import time
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import devices  # noqa: E402
from check import inside_out, loose, unplugged  # noqa: E402
from shapes import PARTS, material  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1 :]
WORK, MODE, REST = Path(args[0]), args[1], args[2:]
PICTURES = HERE.parent.parent / "public" / "desk"
CM = 0.01

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
scene = bpy.context.scene


def materials():
    tex = WORK / "tex"
    material("black", "#1c1d1f", 0.42)
    material("black_gloss", "#141517", 0.18)
    material("plastic", "#1f2023", 0.5)
    material("steel", "#1d1e21", 0.38, 0.25)
    material("steel_light", "#b9bbbf", 0.3, 0.9)
    material("rubber", "#19191b", 0.85)
    material("grey", "#77797d", 0.6)
    material("white", "#e6e4df", 0.42)
    material("palm", "#e4e2dd", 0.34)
    material("cap", "#ebe7df", 0.55)
    material("switch", "#5a231a", 0.5)
    material("clear", "#86564a", 0.3)
    material("key", "#1a1b1d", 0.6)
    material("plate", "#202124", 0.55)
    material("housing", "#3a3b3f", 0.35)
    material("speaker", "#1e1f21", 0.62)
    material("cone", "#141416", 0.7)
    material("copper", "#b5694c", 0.36, 0.9)
    material("red", "#a32a22", 0.5)
    material("camera", "#1b1b1d", 0.55)
    material("wood", "#8a4f2c", 0.5)
    material("grille", "#7d776d", 0.45, 0.7)
    material("mouse", "#cfcec9", 0.5)
    material("case", "#1c1d1f", 0.5)
    material("glass", "#08090b", 0.06)
    material("usb", "#2a6fb5", 0.5)
    material("trim", "#efeeec", 0.5)
    material("diffuser", "#f6f5f2", 0.9)
    material("mat", "#ffffff", 0.75, texture=tex / "mat.png")
    material("pad", "#ffffff", 0.8, texture=tex / "pad.png")
    material("vent", "#ffffff", 0.5, texture=tex / "vent.png")
    material("parquet", "#ffffff", 0.32, texture=tex / "parquet.png")
    material("wall", "#e1e5e6", 0.95)
    for name, color in {
        "legend": "#6d655c",
        "silver": "#c9cacc",
        "dim": "#55565a",
        "key_legend": "#85878c",
        "led_green": "#3dff7c",
        "led_red": "#ff4a3a",
    }.items():
        material(name, color, 0.6)
    for name, file in {
        "screen_main": "screen-ruler",
        "screen_top": "screen-dashboard",
        "screen_side": "screen-steady-reps",
        "screen_tablet": "screen-edge-panels",
    }.items():
        m = material(name, "#000000", 0.2, texture=PICTURES / f"{file}.webp")
        nodes, links = m.node_tree.nodes, m.node_tree.links
        shader = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
        image = next(n for n in nodes if n.type == "TEX_IMAGE")
        links.new(image.outputs["Color"], shader.inputs["Emission Color"])
        links.remove(shader.inputs["Base Color"].links[0])
        shader.inputs["Base Color"].default_value = (0.005, 0.005, 0.005, 1)
        shader.inputs["Emission Strength"].default_value = 0.9


def join():
    """One object per group, turned into Blender's z-up metres."""
    world = Matrix.Scale(CM, 4) @ Matrix.Rotation(math.pi / 2, 4, "X")
    out = {}
    for name, parts in PARTS.items():
        bpy.ops.object.select_all(action="DESELECT")
        for o in parts:
            o.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        if len(parts) > 1:
            bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active
        o.name = o.data.name = name
        o.data.transform(world)
        if name == "desk":
            o.data.set_sharp_from_angle(angle=math.radians(38))
            mod = o.modifiers.new("n", "WEIGHTED_NORMAL")
            mod.keep_sharp = True
            bpy.ops.object.modifier_apply(modifier="n")
        out[name] = o
        print(name, len(o.data.polygons), "faces", len(o.data.materials), "materials")
    return out


def at(x, y, z):
    return Vector((x, -z, y)) * CM


def area(name, pos, target, size, power, color=(1, 1, 1)):
    light = bpy.data.lights.new(name, "AREA")
    light.shape, light.size, light.size_y = "RECTANGLE", size[0] * CM, size[1] * CM
    light.energy, light.color = power, color
    o = bpy.data.objects.new(name, light)
    o.location = at(*pos)
    o.rotation_euler = (at(*target) - at(*pos)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)


def lights():
    world = bpy.data.worlds.new("w")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.97, 0.98, 1, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.74
    scene.world = world
    # daylight from a tall window on the left
    area("window", (-430, 240, 430), (0, 80, -10), (300, 260), 215, (1, 0.98, 0.95))
    # the monitor's light bar and the fill light are on
    area("bar", (-5, 152, -13), (-5, 75, 12), (43, 2), 0.9, (1, 0.93, 0.82))
    area("fill", (-46.6, 139, -18.6), (0, 105, 60), (24, 16), 0.5)


def cycles(samples):
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "OPTIX"
    scene.cycles.device = "GPU"
    scene.cycles.samples = samples
    scene.cycles.max_bounces = 8
    scene.view_settings.view_transform = "Standard"


def preview():
    cycles(48)
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1200, 800
    cam = bpy.data.cameras.new("c")
    o = bpy.data.objects.new("c", cam)
    scene.collection.objects.link(o)
    scene.camera = o
    cam.clip_start = 0.02
    for i in range(0, len(REST), 4):
        pos, target, fov, name = REST[i : i + 4]
        p, t = (at(*map(float, v.split(","))) for v in (pos, target))
        o.location = p
        o.rotation_euler = (t - p).to_track_quat("-Z", "Y").to_euler()
        cam.angle = math.radians(float(fov))
        scene.render.filepath = str(WORK / f"{name}.png")
        bpy.ops.render.render(write_still=True)


def sharpen(o):
    """More of the light picture for the keyboards, the page comes close there."""
    small = {i for i, m in enumerate(o.data.materials) if m.name in ("cap", "white", "key")}
    bm = bmesh.from_edit_mesh(o.data)
    layer = bm.loops.layers.uv.active
    for face in bm.faces:
        if face.material_index in small:
            for loop in face.loops:
                loop[layer].uv *= 1.7
    bmesh.update_edit_mesh(o.data)


def pack(o):
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    sharpen(o)
    bpy.ops.uv.pack_islands(rotate=True, margin=0.0005, margin_method="FRACTION")


def overlap(o):
    """Selects the faces that lie on others in the light picture."""
    bpy.ops.uv.select_overlap()
    o.update_from_editmode()
    return sum(p.select for p in o.data.polygons)


def bake(size=4096, samples=512, only=None):
    """Light and shadow only, without the surface colours, one map per group.

    room-empty is the room before the desk is there, for the start of the page.
    """
    cycles(samples)
    scene.cycles.use_denoising = False
    for name in [only] if only else ("desk", "room", "room-empty"):
        o = bpy.data.objects[name.removesuffix("-empty")]
        # the two lamps are on the desk too
        for other in (*PARTS, "bar", "fill"):
            if other != "room":
                bpy.data.objects[other].hide_render = name == "room-empty"
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        uv = o.data.uv_layers
        if name == "desk":
            uv.active = uv.new(name="light")
            start = time.time()
            scene.tool_settings.use_uv_select_sync = True
            bpy.ops.object.mode_set(mode="EDIT")
            bpy.ops.mesh.select_all(action="SELECT")
            bpy.ops.uv.smart_project(
                angle_limit=math.radians(60), island_margin=0.0006, area_weight=0.6
            )
            pack(o)
            # Coils fold over themselves, and one side would paint the other
            # black. Those are cut into smaller pieces.
            if overlap(o):
                bpy.ops.uv.smart_project(angle_limit=math.radians(30), island_margin=0.0006)
                bpy.ops.mesh.select_all(action="SELECT")
                pack(o)
                print("faces that share a spot", overlap(o))
            bpy.ops.object.mode_set(mode="OBJECT")
            print("unwrapped in", round(time.time() - start), "s")
        else:
            uv.active = uv["light"]
        px = size if name == "desk" else 2048
        image = bpy.data.images.new(name, px, px, float_buffer=True, alpha=False)
        image.colorspace_settings.name = "Non-Color"
        for slot in o.material_slots:
            nodes = slot.material.node_tree.nodes
            node = nodes.new("ShaderNodeTexImage")
            node.image = image
            node.name = "bake"
            nodes.active = node
        start = time.time()
        bpy.ops.object.bake(
            type="DIFFUSE",
            pass_filter={"DIRECT", "INDIRECT"},
            margin=6,
            use_clear=True,
        )
        print("baked", name, "in", round(time.time() - start), "s")
        pixels = np.empty(px * px * 4, np.float32)
        image.pixels.foreach_get(pixels)
        pixels = pixels.reshape(px, px, 4)[::-1, :, :3]
        np.save(WORK / f"light-{name}.npy", pixels.astype(np.float16))
        for slot in o.material_slots:
            nodes = slot.material.node_tree.nodes
            nodes.remove(nodes["bake"])


def export():
    # textures are added on the page, so the file only carries names and shapes
    for m in bpy.data.materials:
        if m.use_nodes:
            for n in [n for n in m.node_tree.nodes if n.type == "TEX_IMAGE"]:
                m.node_tree.nodes.remove(n)
    bpy.ops.object.select_all(action="DESELECT")
    for name in PARTS:
        bpy.data.objects[name].select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(WORK / "desk.glb"),
        use_selection=True,
        export_yup=True,
        export_normals=True,
        export_tangents=False,
        export_animations=False,
    )
    (WORK / "screens.json").write_text(json.dumps(devices.SCREENS, indent=2) + "\n")


start = time.time()
materials()
devices.build()
solid = [*PARTS["room"], *(o for g, v in PARTS.items() if g not in ("room", "ink") for o in v)]
hanging, turned = loose(solid), inside_out(solid)
open_ends = unplugged(devices.WIRES, solid)
if open_ends:
    print("LOOSE cable ends at", open_ends)
if turned:
    print("INSIDE OUT", turned)
for names, where in hanging:
    print("LOOSE at", where, names)
if MODE == "check" or hanging or turned or open_ends:
    sys.exit(bool(hanging or turned or open_ends))
objects = join()
print("modelled in", round(time.time() - start), "s")
lights()
if MODE == "preview":
    preview()
elif MODE == "empty":
    bake(samples=int(REST[0]), only="room-empty")
else:
    bake(*(int(v) for v in REST))
    export()
