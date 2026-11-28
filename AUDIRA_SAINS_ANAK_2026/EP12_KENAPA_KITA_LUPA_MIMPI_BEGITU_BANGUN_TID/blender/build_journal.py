"""EP12 hero shot "journal": golden-morning felt bedroom, push-in to the dream book (AUDIRA stitched cover).
Build headless (does not touch the shared MCP bridge scene):
  blender -b --factory-startup -P build_journal.py
Saves journal.blend next to this file. Plate = opening of S8 payoff, VO 65.3-68.6 s (3.3 s @30 fps = 99 frames).
"""
import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, "F:/AUDIRA-ALL-SKILL/blender-mcp/scripts")
import scene_kit  # noqa: E402

GLB = "E:/ASET/ASSET-AUDIRA/downloads/glb"
FRAMES = 99

scene_kit.setup(hdri="warmStudio", fps=30, frames=FRAMES, engine="cycles", samples=96,
                transparent=False, catcher=False, clear=True)
scene = bpy.context.scene
scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.35 if "Background" in scene.world.node_tree.nodes else 1


def felt(name, color, fuzz=0.6):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = 1.0
    for k in ("Sheen Weight", "Sheen"):
        if k in b.inputs:
            b.inputs[k].default_value = 1.0
    if "Sheen Roughness" in b.inputs:
        b.inputs["Sheen Roughness"].default_value = 0.5
    if "Sheen Tint" in b.inputs and b.inputs["Sheen Tint"].type == "RGBA":
        b.inputs["Sheen Tint"].default_value = (1, 0.95, 0.85, 1)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 260.0
    noise.inputs["Detail"].default_value = 8.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = fuzz
    bump.inputs["Distance"].default_value = 0.004
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def load(rel, height, loc, rot_z=0.0, color=None):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f"{GLB}/{rel}")
    new = [o for o in bpy.data.objects if o not in before]
    root = bpy.data.objects.new(rel.split("/")[-1], None)
    scene.collection.objects.link(root)
    for o in new:
        if o.parent is None:
            o.parent = root
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in new if o.type == "MESH" for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    s = height / max(hi.z - lo.z, 1e-6)
    for o in new:
        if o.parent is root:
            o.location -= Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    root.scale = (s, s, s)
    root.location = loc
    root.rotation_euler.z = math.radians(rot_z)
    if color:
        mat = felt(f"felt_{root.name}", srgb(color))
        for o in new:
            if o.type == "MESH":
                o.data.materials.clear()
                o.data.materials.append(mat)
    bpy.context.view_layer.update()
    return root, (hi - lo) * s


def plane(name, size, loc, rot, color):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = (*size, 1)
    o.data.materials.append(felt(f"felt_{name}", srgb(color), fuzz=0.9))
    return o


# Room corner: warm oat wall, rust rug floor, teal side wall (hue contrast for the book).
plane("Floor", (8, 8), (0, 0, 0), (0, 0, 0), "#B9653F")
plane("WallBack", (8, 5), (0, 1.6, 2.5), (math.radians(90), 0, 0), "#E9C98C")
plane("WallLeft", (8, 5), (-2.2, 0, 2.5), (math.radians(90), 0, math.radians(90)), "#3E9C95")

table, tsize = load("prop/bedside-table-740c6b.glb", 0.62, (0.0, 0.6, 0.0), 0, "#8A5A3B")
top = tsize.z
book, bsize = load("ultra/lefthand-item-30f012.glb", 0.32, (0, 0, 0), 18, "#D8433A")
# GLB book stands upright: lay it flat (cover up), centred on the table top.
thick = bsize.y
book.rotation_euler.x = math.radians(90)
centre = Vector((0.02, 0.48, top + thick / 2))
off = Vector((0, -bsize.z / 2, 0))
off.rotate(book.rotation_euler.to_matrix() if False else __import__("mathutils").Euler((0, 0, math.radians(18))).to_matrix())
book.location = centre - off
load("ultra/floor-lamp-f0ba3f.glb", 1.55, (0.95, 1.05, 0.0), -20, "#F2B53B")
load("ultra/bookshelf-5e881a.glb", 1.7, (-1.6, 1.2, 0.0), 35, "#C8B48A")
clock, _ = load("prop/wall-clock-0c555c.glb", 0.36, (-0.55, 1.58, 1.55), 0, "#E79AA8")
clock.rotation_euler.x = math.radians(90)

# Stitched AUDIRA on the cover (gold wool thread look).
bpy.ops.object.text_add(location=(centre.x, centre.y, top + thick + 0.003))
txt = bpy.context.object
txt.data.body = "AUDIRA"
txt.data.align_x = "CENTER"
txt.data.align_y = "CENTER"
txt.data.size = 0.05
txt.data.extrude = 0.0015
txt.rotation_euler.z = math.radians(18)
txt.data.materials.append(felt("felt_gold_thread", srgb("#F2B53B"), fuzz=1.2))

# Light: low golden morning sun raking from the right window + warm lamp glow + cool rim.
for o in list(scene.objects):
    if o.type == "LIGHT":
        bpy.data.objects.remove(o, do_unlink=True)
sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
sun.data.energy = 3.2
sun.data.color = srgb("#FFD49A")
sun.data.angle = math.radians(6)
sun.rotation_euler = (math.radians(68), 0, math.radians(62))
scene.collection.objects.link(sun)
lamp = bpy.data.objects.new("LampGlow", bpy.data.lights.new("LampGlow", "POINT"))
lamp.data.energy = 120
lamp.data.color = srgb("#FFB868")
lamp.data.shadow_soft_size = 0.25
lamp.location = (0.9, 0.95, 1.45)
scene.collection.objects.link(lamp)
rim = bpy.data.objects.new("Rim", bpy.data.lights.new("Rim", "AREA"))
rim.data.energy = 60
rim.data.size = 1.5
rim.data.color = srgb("#BFD4FF")
rim.location = (-1.2, 1.4, 1.6)
scene.collection.objects.link(rim)
scene_kit.look_at(rim, Vector((0, 0.5, 0.7)))

# Camera: slow push-in + slight drop onto the book, eased.
cam = scene.camera
cam.data.lens = 40
cam.data.dof.use_dof = True
cam.data.dof.aperture_fstop = 2.8
target = bpy.data.objects.new("CamTarget", None)
scene.collection.objects.link(target)
target.location = (centre.x, centre.y, top + 0.04)
cam.data.dof.focus_object = target
con = cam.constraints.new("TRACK_TO")
con.target = target
con.track_axis = "TRACK_NEGATIVE_Z"
con.up_axis = "UP_Y"
for f, loc, tz in ((1, (0.5, -1.35, 1.2), top - 0.02), (FRAMES, (0.12, -0.38, 0.92), top + 0.03)):
    cam.location = loc
    cam.keyframe_insert("location", frame=f)
    target.location.z = tz
    target.keyframe_insert("location", frame=f)
for o in (cam, target):
    for fc in o.animation_data.action.fcurves if hasattr(o.animation_data.action, "fcurves") else []:
        for k in fc.keyframe_points:
            k.interpolation = "BEZIER"
            k.easing = "EASE_IN_OUT"

out = os.path.join(HERE, "journal.blend")
bpy.ops.wm.save_as_mainfile(filepath=out)
print("AUDIRA_SAVED", out, "table_top", round(top, 3), "book", [round(v, 3) for v in bsize])
