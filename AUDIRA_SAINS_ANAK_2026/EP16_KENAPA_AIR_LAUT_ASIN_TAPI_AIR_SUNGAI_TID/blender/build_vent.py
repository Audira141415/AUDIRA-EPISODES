# Build the "vent" hero shot (51.78-55.70 s): felt seafloor diorama with two hot vents.
# Self-contained: starts from an empty scene and saves its own .blend (shared bridge).
import bpy, math, random
from mathutils import Vector

EP = "F:/AUDIRA-EPISODES/AUDIRA_SAINS_ANAK_2026/EP16_KENAPA_AIR_LAUT_ASIN_TAPI_AIR_SUNGAI_TID"
GLB = "E:/ASET/ASSET-AUDIRA/downloads/glb/"
FRAMES = 118  # round(3.92 s * 30 fps)
random.seed(16)

for _o in list(bpy.data.objects):
    bpy.data.objects.remove(_o, do_unlink=True)
sc = bpy.context.scene
sc.render.fps = 30
sc.frame_start, sc.frame_end = 1, FRAMES
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920


def felt(name, rgb, emit=0.0, ecol=None):
    """Wool-like material: matte base, sheen, fine noise bump (felt fibres)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = 0.95
    b.inputs["Sheen Weight"].default_value = 0.8
    b.inputs["Sheen Roughness"].default_value = 0.6
    if emit:
        b.inputs["Emission Color"].default_value = (*(ecol or rgb), 1)
        b.inputs["Emission Strength"].default_value = emit
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 180
    n.inputs["Detail"].default_value = 8
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.35
    nt.links.new(n.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def load(file, loc, scale, rotz, mat):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=GLB + file)
    new = [o for o in bpy.data.objects if o not in before]
    root = bpy.data.objects.new(file.split("/")[-1], None)
    sc.collection.objects.link(root)
    for o in new:
        if o.parent is None:
            o.parent = root
        if o.type == "MESH":
            o.data.materials.clear()
            o.data.materials.append(mat)
    # normalise size: largest dimension -> scale
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in new if o.type == "MESH" for c in o.bound_box]
    if pts:
        mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
        mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
        size = max(mx - mn)
        f = scale / size if size else 1
        root.scale = (f, f, f)
        root.location = Vector(loc) - Vector(((mn.x + mx.x) / 2 * f, (mn.y + mx.y) / 2 * f, mn.z * f))
    root.rotation_euler.z = rotz
    return root


SAND = felt("sand", srgb("#C9A46A"))
ROCK = felt("rock", srgb("#5B4A55"))
CORAL = felt("coral", srgb("#E0705A"))
CORAL2 = felt("coral2", srgb("#F2B04A"))
STAR = felt("star", srgb("#E8603A"))
FISH = felt("fish", srgb("#F08A2A"))
GLOW = felt("glow", srgb("#FF8A3A"), emit=6.0, ecol=srgb("#FF6A1A"))
PUFF = felt("puff", srgb("#E9E4DA"))

# Seafloor: subdivided plane with soft displacement
bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0))
floor = bpy.context.object
floor.data.materials.append(SAND)
mod = floor.modifiers.new("sub", "SUBSURF"); mod.levels = mod.render_levels = 5; mod.subdivision_type = "SIMPLE"
tex = bpy.data.textures.new("dunes", "CLOUDS"); tex.noise_scale = 2.5
d = floor.modifiers.new("disp", "DISPLACE"); d.texture = tex; d.strength = 0.35

# Vents (basalt chimneys) with glowing mouths
vents = [((-0.9, 1.2, 0), 2.4, 0.3), ((1.4, 2.6, 0), 1.8, 1.4)]
for (loc, h, rz) in vents:
    # Chimney: boulder stretched tall, stacked on a wider base boulder
    load("prop/basalt-boulder-a1929c.glb", loc, h * 0.75, rz + 1.0, ROCK)
    stack = load("prop/basalt-boulder-a1929c.glb", loc, h * 0.45, rz, ROCK)
    stack.scale = (stack.scale.x, stack.scale.y, stack.scale.z * 3.2)
    stack.location.z = h * 0.15
    bpy.context.view_layer.update()
    top = max((o.matrix_world @ Vector(c)).z for o in stack.children_recursive if o.type == "MESH" for c in o.bound_box)
    h = top
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.2, location=(loc[0], loc[1], h - 0.02))
    g = bpy.context.object; g.scale.z = 0.45; g.data.materials.append(GLOW)
    bpy.ops.object.light_add(type="POINT", location=(loc[0], loc[1], h + 0.2))
    L = bpy.context.object; L.data.energy = 120; L.data.color = (1, 0.55, 0.25); L.data.shadow_soft_size = 0.4
    # Rising felt puffs (stop-motion on twos)
    for k in range(14):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.2, segments=32, ring_count=16)
        bpy.ops.object.shade_smooth()
        p = bpy.context.object; p.data.materials.append(PUFF)
        ph = k / 14
        for f in range(1, FRAMES + 1, 2):
            u = (ph + f / 70) % 1.0
            p.location = (loc[0] + 0.25 * math.sin(u * 5 + k), loc[1] + 0.1 * math.cos(u * 4 + k), h + u * 3.6)
            s = 0.6 + 2.4 * u
            p.scale = (s, s, s * 0.85)
            p.keyframe_insert("location", frame=f); p.keyframe_insert("scale", frame=f)
        for fc in p.animation_data.action.fcurves if hasattr(p.animation_data.action, "fcurves") else []:
            for kp in fc.keyframe_points:
                kp.interpolation = "CONSTANT"

# Reef dressing
load("prop/brain-coral-head-7db21a.glb", (-2.4, 3.4, 0), 1.2, 0.4, CORAL)
load("prop/coral-pinnacle-0d9756.glb", (2.9, 4.5, 0), 2.2, 0.0, CORAL2)
load("prop/finger-leather-coral-a1ce23.glb", (-2.0, -0.6, 0), 0.9, 1.0, CORAL2)
load("prop/encrusted-reef-boulder-972d95.glb", (2.6, 0.2, 0), 1.0, 2.2, ROCK)
load("animal/starfish-772749.glb", (0.4, -0.5, 0.05), 0.55, 0.7, STAR)
fish = load("animal/clownfish-base.glb", (-1.8, 2.0, 2.6), 0.6, -0.2, FISH)
fish.keyframe_insert("location", frame=1)
fish.location.x += 2.4; fish.location.z += 0.4
fish.keyframe_insert("location", frame=FRAMES)

# Lights: soft blue-violet sky + warm key
w = bpy.data.worlds.new("deep"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs["Color"].default_value = (*srgb("#4A5296"), 1)
w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.9
bpy.ops.object.light_add(type="AREA", location=(-4, -3, 7)); k = bpy.context.object
k.data.energy = 900; k.data.size = 5; k.data.color = (1, 0.82, 0.62); k.rotation_euler = (math.radians(40), 0, math.radians(-50))
bpy.ops.object.light_add(type="AREA", location=(3, 6, 4)); r = bpy.context.object
r.data.energy = 400; r.data.size = 4; r.data.color = (0.6, 0.7, 1.0); r.rotation_euler = (math.radians(-60), 0, math.radians(160))

# Blue water haze via volume-free mist: world colour + fog pass approximated by a backdrop
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 14, 6), rotation=(math.radians(90), 0, 0))
bd = bpy.context.object; bd.data.materials.append(felt("backdrop", srgb("#4A5296"), emit=0.6, ecol=srgb("#5560A8")))

# Camera: slow push-in and slight rise toward the vents
cam_data = bpy.data.cameras.new("cam"); cam_data.lens = 30
cam = bpy.data.objects.new("cam", cam_data); sc.collection.objects.link(cam); sc.camera = cam
tgt = bpy.data.objects.new("tgt", None); sc.collection.objects.link(tgt)
tc = cam.constraints.new("TRACK_TO"); tc.target = tgt; tc.track_axis = "TRACK_NEGATIVE_Z"; tc.up_axis = "UP_Y"
for f, cp, tp in ((1, (0.9, -7.6, 1.2), (0.2, 2.0, 2.4)), (FRAMES, (0.3, -5.2, 1.5), (0.2, 2.0, 2.9))):
    cam.location = cp; tgt.location = tp
    cam.keyframe_insert("location", frame=f); tgt.keyframe_insert("location", frame=f)

bpy.ops.wm.save_as_mainfile(filepath=EP + "/blender/vent.blend")
print("AUDIRA_BUILD", len(bpy.data.objects), bpy.data.filepath)
