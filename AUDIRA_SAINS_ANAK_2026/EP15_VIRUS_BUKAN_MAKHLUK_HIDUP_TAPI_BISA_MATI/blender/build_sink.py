"""EP15 hero shot "sink": stainless kitchen sink full of iridescent soap foam, running tap, NANOFORGE look.
Build headless (does not touch the shared MCP bridge scene):
  blender -b --factory-startup -P build_sink.py
Saves sink.blend next to this file. Plate = S8 outro, VO 81.5-83.6 s (2.1 s @30 fps = 63 frames),
"...melawannya ada di wastafelmu: sabun." Camera pulls back and rises off the foam; last ~0.5 s the
top bubbles rush toward the lens. Cut to the AUDIRA outro card at 83.6.
"""
import math
import os
import random
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, "F:/AUDIRA-ALL-SKILL/blender-mcp/scripts")
import scene_kit  # noqa: E402

# Catalog asset (E:/ASET/ASSET-AUDIRA/downloads/glb/polyfork/), copied into the episode project.
SINK_GLB = os.path.join(HERE, "..", "project", "public", "models", "polyfork", "kitchen-sink-7ea438.glb")
FRAMES = 63
RUSH_START = 47           # last ~0.5 s: foam bubbles rush toward the lens
SINK_W = 3.2              # same size as the R3F version
random.seed(15)

scene_kit.setup(hdri="studio", fps=30, frames=FRAMES, engine="cycles", samples=64,
                transparent=False, catcher=False, clear=True)
scene = bpy.context.scene
for o in list(scene.objects):
    if o.type == "LIGHT":
        bpy.data.objects.remove(o, do_unlink=True)
cy = scene.cycles
cy.max_bounces, cy.glossy_bounces, cy.transmission_bounces, cy.transparent_max_bounces = 16, 8, 14, 16
cy.caustics_reflective = cy.caustics_refractive = False
cy.sample_clamp_indirect = 6.0


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


NAVY = srgb("#030815")

# World: camera sees flat NANOFORGE navy; reflections/lighting get a dim studio HDRI.
wnt = scene.world.node_tree
bg = next(n for n in wnt.nodes if n.type == "BACKGROUND")
bg.inputs["Strength"].default_value = 0.12
out = next(n for n in wnt.nodes if n.type == "OUTPUT_WORLD")
lp = wnt.nodes.new("ShaderNodeLightPath")
navy = wnt.nodes.new("ShaderNodeBackground")
navy.inputs["Color"].default_value = (*NAVY, 1)
mix = wnt.nodes.new("ShaderNodeMixShader")
wnt.links.new(lp.outputs["Is Camera Ray"], mix.inputs["Fac"])
wnt.links.new(bg.outputs["Background"], mix.inputs[1])
wnt.links.new(navy.outputs["Background"], mix.inputs[2])
wnt.links.new(mix.outputs["Shader"], out.inputs["Surface"])


def principled(name, color, **kw):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    for k, v in kw.items():
        key = k.replace("_", " ")
        if key in b.inputs:
            b.inputs[key].default_value = v
    return m, b


def thin_film(m, b, lo=250.0, hi=650.0, scale=3.0):
    """Soap-film iridescence: thin-film thickness varies over the surface (swirly noise)."""
    nt = m.node_tree
    if "Thin Film Thickness" not in b.inputs:
        return
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = 3.0
    rng = nt.nodes.new("ShaderNodeMapRange")
    rng.inputs["To Min"].default_value = lo
    rng.inputs["To Max"].default_value = hi
    nt.links.new(noise.outputs["Fac"], rng.inputs["Value"])
    nt.links.new(rng.outputs["Result"], b.inputs["Thin Film Thickness"])
    b.inputs["Thin Film IOR"].default_value = 1.33


# Materials ---------------------------------------------------------------------------------
steel, _ = principled("BrushedSteel", (0.78, 0.8, 0.84), Metallic=1.0, Roughness=0.2,
                      Anisotropic=0.6)
chrome, _ = principled("Chrome", (0.92, 0.93, 0.95), Metallic=1.0, Roughness=0.06)
granite, gb = principled("BlackGranite", srgb("#070A14"), Roughness=0.6, Specular_IOR_Level=0.15,
                         Coat_Weight=0.35, Coat_Roughness=0.03)
gn = granite.node_tree
gnoise = gn.nodes.new("ShaderNodeTexNoise")
gnoise.inputs["Scale"].default_value = 90.0
gramp = gn.nodes.new("ShaderNodeValToRGB")
gramp.color_ramp.elements[0].color = (*srgb("#020308"), 1)
gramp.color_ramp.elements[1].color = (*srgb("#0C1120"), 1)
gn.links.new(gnoise.outputs["Fac"], gramp.inputs["Fac"])
gn.links.new(gramp.outputs["Color"], gb.inputs["Base Color"])

tile, tb = principled("NavyTile", srgb("#06102A"), Roughness=0.4, Coat_Weight=0.25)
tn = tile.node_tree
brick = tn.nodes.new("ShaderNodeTexBrick")
brick.offset = 0.0
brick.inputs["Scale"].default_value = 7.0
brick.inputs["Mortar Size"].default_value = 0.012
brick.inputs["Color1"].default_value = (*srgb("#071230"), 1)
brick.inputs["Color2"].default_value = (*srgb("#050E26"), 1)
brick.inputs["Mortar"].default_value = (*srgb("#03060E"), 1)
tbump = tn.nodes.new("ShaderNodeBump")
tbump.inputs["Strength"].default_value = 0.6
tn.links.new(brick.outputs["Color"], tb.inputs["Base Color"])
tn.links.new(brick.outputs["Fac"], tbump.inputs["Height"])
tn.links.new(tbump.outputs["Normal"], tb.inputs["Normal"])

# Foam: milky glossy film; clear bubbles: soap film (transmission, IOR ~1, thin-film iridescence).
foam, fb = principled("FoamFilm", (0.95, 0.97, 1.0), Roughness=0.04, Transmission_Weight=0.82,
                      IOR=1.15, Coat_Weight=1.0, Coat_Roughness=0.0, Specular_IOR_Level=0.8)
thin_film(foam, fb, 280, 720, 2.2)
bubble, bbsdf = principled("SoapBubble", (1, 1, 1), Roughness=0.0, Transmission_Weight=1.0,
                           IOR=1.02, Specular_IOR_Level=1.0)
thin_film(bubble, bbsdf, 200, 800, 1.6)
water, wb = principled("Water", (0.85, 0.95, 1.0), Roughness=0.02, Transmission_Weight=1.0, IOR=1.33)
wnt2 = water.node_tree
wtc = wnt2.nodes.new("ShaderNodeTexCoord")
wmap = wnt2.nodes.new("ShaderNodeMapping")
wnoise = wnt2.nodes.new("ShaderNodeTexNoise")
wnoise.inputs["Scale"].default_value = 6.0
wnoise.inputs["Detail"].default_value = 6.0
wbump = wnt2.nodes.new("ShaderNodeBump")
wbump.inputs["Strength"].default_value = 0.35
wnt2.links.new(wtc.outputs["Object"], wmap.inputs["Vector"])
wnt2.links.new(wmap.outputs["Vector"], wnoise.inputs["Vector"])
wnt2.links.new(wnoise.outputs["Fac"], wbump.inputs["Height"])
wnt2.links.new(wbump.outputs["Normal"], wb.inputs["Normal"])
for f, z in ((1, 0.0), (FRAMES, -2.4)):          # ripples run down the stream
    wmap.inputs["Location"].default_value[2] = z
    wmap.inputs["Location"].keyframe_insert("default_value", index=2, frame=f)

# Sink GLB -----------------------------------------------------------------------------------
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.abspath(SINK_GLB))
new = [o for o in bpy.data.objects if o not in before]
meshes = [o for o in new if o.type == "MESH"]
bpy.context.view_layer.update()
pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
root = bpy.data.objects.new("KitchenSink", None)
scene.collection.objects.link(root)
for o in new:
    if o.parent is None:
        o.parent = root
        o.location -= Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
S = SINK_W / (hi.x - lo.x)
root.scale = (S, S, S)
bpy.context.view_layer.update()
basin = max(meshes, key=lambda o: len(o.data.vertices))
for o in meshes:
    o.data.materials.clear()
    o.data.materials.append(steel if o is basin else chrome)
    for p in o.data.polygons:
        p.use_smooth = True
bb = [basin.matrix_world @ Vector(c) for c in basin.bound_box]
BX, BY = max(p.x for p in bb), max(p.y for p in bb)
RIM = max(p.z for p in bb)

# Spout tip = the front-most (min y) vertex of the tap mesh (largest non-basin mesh).
taps = sorted([o for o in meshes if o is not basin], key=lambda o: -len(o.data.vertices))
tip = None
if taps:
    vs = [taps[0].matrix_world @ v.co for v in taps[0].data.vertices]
    tip = min(vs, key=lambda v: (round(v.y, 2), v.z))

# Counter (four slabs around the basin) + tiled backsplash + cabinet front.
def box(name, x0, x1, y0, y1, z0, z1, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    o = bpy.context.object
    o.name = name
    o.scale = (x1 - x0, y1 - y0, z1 - z0)
    o.data.materials.append(mat)
    bpy.ops.object.modifier_add(type="BEVEL")
    o.modifiers[-1].width = 0.015
    o.modifiers[-1].segments = 3
    return o


TOP = RIM - 0.03
for n, a in (("CounterL", (-7, -BX, -3.2, 2.4)), ("CounterR", (BX, 7, -3.2, 2.4)),
             ("CounterF", (-BX, BX, -3.2, -BY)), ("CounterB", (-BX, BX, BY, 2.4))):
    box(n, a[0], a[1], a[2], a[3], TOP - 0.12, TOP, granite)
box("Cabinet", -7, 7, -3.15, 2.4, -3, TOP - 0.12, granite)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 2.4, TOP + 4), rotation=(math.radians(90), 0, 0))
wall = bpy.context.object
wall.name = "Backsplash"
wall.scale = (14, 8, 1)
wall.data.materials.append(tile)

# Foam mound --------------------------------------------------------------------------------
def sphere_mesh(name, mat, seg=40, rings=20):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=1)
    o = bpy.context.object
    me = o.data
    me.name = name
    for p in me.polygons:
        p.use_smooth = True
    me.materials.append(mat)
    bpy.data.objects.remove(o, do_unlink=True)
    return me


foam_me = sphere_mesh("FoamSphere", foam)
bub_me = sphere_mesh("BubbleSphere", bubble, 48, 24)
foam_col = bpy.data.collections.new("Foam")
scene.collection.children.link(foam_col)
IX, IY = BX * 0.94, BY * 0.9


def mound(x, y):
    u, v = min(1, abs(x) / IX), min(1, abs(y) / IY)
    return RIM + 0.05 + 0.38 * (1 - u * u) * (1 - v * v)


placed = []
radii = sorted((0.018 + 0.15 * random.random() ** 3.2 for _ in range(2600)), reverse=True)
for r in radii:
    for _ in range(40):
        x = random.uniform(-IX + r * 0.5, IX - r * 0.5)
        y = random.uniform(-IY + r * 0.5, IY - r * 0.5)
        z = mound(x, y) - r * 0.55 - random.random() ** 2 * 0.35
        p = Vector((x, y, z))
        if all((p - q).length > 0.82 * (r + s) for q, s in placed):
            placed.append((p, r))
            break
big = []
for i, (p, r) in enumerate(placed):
    clear = r > 0.07 and random.random() < 0.6
    o = bpy.data.objects.new(f"Foam{i:03d}", bub_me if clear else foam_me)
    o.location, o.scale = p, (r, r, r)
    foam_col.objects.link(o)
    if clear:
        big.append(o)

# Water stream from the spout down into the foam.
if tip is not None:
    z_end = mound(tip.x, tip.y) - 0.15
    length = tip.z - z_end
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.05, radius2=0.07,
                                    depth=length, location=(tip.x, tip.y, z_end + length / 2))
    st = bpy.context.object
    st.name = "WaterStream"
    st.data.materials.append(water)
    for p in st.data.polygons:
        p.use_smooth = True

# Camera -------------------------------------------------------------------------------------
cam = scene.camera
cam.data.lens = 24
cam.data.sensor_fit = "VERTICAL"
cam.data.clip_start = 0.02
cam.data.dof.use_dof = True
cam.data.dof.aperture_fstop = 4.0
target = bpy.data.objects.new("CamTarget", None)
scene.collection.objects.link(target)
cam.data.dof.focus_object = target
for c in list(cam.constraints):
    cam.constraints.remove(c)
con = cam.constraints.new("TRACK_TO")
con.target = target
con.track_axis = "TRACK_NEGATIVE_Z"
con.up_axis = "UP_Y"
CAM0, CAM1 = Vector((0.45, -2.1, RIM + 2.0)), Vector((0.25, -5.0, RIM + 5.3))
T0, T1 = Vector((0.05, 0.05, RIM + 0.25)), Vector((0.0, 0.25, RIM - 0.1))
for f, cl, tl in ((1, CAM0, T0), (FRAMES, CAM1, T1)):
    cam.location = cl
    cam.keyframe_insert("location", frame=f)
    target.location = tl
    target.keyframe_insert("location", frame=f)


def ease(obj, mode="EASE_IN_OUT", interp="BEZIER"):
    act = obj.animation_data.action
    curves = act.fcurves if hasattr(act, "fcurves") else [fc for l in act.layers for s in l.strips
                                                          for cb in s.channelbags for fc in cb.fcurves]
    for fc in curves:
        for k in fc.keyframe_points:
            k.interpolation = interp
            k.easing = mode


ease(cam, "EASE_OUT", "SINE")
ease(target, "EASE_OUT", "SINE")

# Bubble rush: the biggest clear bubbles near the top of the mound fly past the lens.
scene.frame_set(FRAMES)
bpy.context.view_layer.update()
cmat = cam.matrix_world.copy()
fwd = (cmat.to_3x3() @ Vector((0, 0, -1))).normalized()
right = (cmat.to_3x3() @ Vector((1, 0, 0))).normalized()
up = (cmat.to_3x3() @ Vector((0, 1, 0))).normalized()
camp = cmat.translation
rushers = sorted(big, key=lambda o: -o.location.z)[:22]
for i, o in enumerate(rushers):
    p0 = o.location.copy()
    d = 0.25 + 0.9 * random.random()
    ang = random.uniform(0, 2 * math.pi)
    spread = 0.15 + 0.55 * random.random()
    p1 = camp + fwd * d + right * math.cos(ang) * spread * 0.6 + up * math.sin(ang) * spread
    start = RUSH_START + random.randint(-3, 3)
    o.location = p0
    o.keyframe_insert("location", frame=start)
    o.keyframe_insert("scale", frame=start)
    o.location = p1
    o.keyframe_insert("location", frame=FRAMES + random.randint(0, 3))
    s = o.scale.x * 1.25
    o.scale = (s, s, s)
    o.keyframe_insert("scale", frame=FRAMES)
    ease(o, "EASE_IN", "QUAD")
# A few loose bubbles drifting up through the frame the whole time (no empty air above the sink).
for i in range(14):
    r = random.uniform(0.04, 0.13)
    o = bpy.data.objects.new(f"Drift{i:02d}", bub_me)
    foam_col.objects.link(o)
    o.scale = (r, r, r)
    x, y = random.uniform(-1.8, 1.8), random.uniform(-1.2, 0.8)
    z0 = RIM + random.uniform(0.3, 1.6)
    o.location = (x, y, z0)
    o.keyframe_insert("location", frame=1)
    o.location = (x + random.uniform(-0.2, 0.2), y, z0 + random.uniform(0.5, 0.9))
    o.keyframe_insert("location", frame=FRAMES)
    ease(o, "EASE_IN_OUT", "LINEAR")

# Lights: soft warm key (orange side of the teal-orange grade), cyan + magenta rims, gold kicker.
def area(name, color, energy, size, loc, aim):
    o = bpy.data.objects.new(name, bpy.data.lights.new(name, "AREA"))
    o.data.color, o.data.energy, o.data.size = srgb(color), energy, size
    o.location = loc
    scene.collection.objects.link(o)
    scene_kit.look_at(o, aim)
    return o


AIM = (0, 0, RIM + 0.2)
area("KeyWarm", "#FFC58A", 420, 3.0, (2.6, -3.2, RIM + 4.2), AIM)
area("FillTeal", "#3FD6E0", 140, 4.0, (-4.2, -2.6, RIM + 2.4), AIM)
area("RimCyan", "#00E5FF", 1400, 1.6, (-3.0, 2.0, RIM + 2.6), AIM)
area("RimMagenta", "#FF2BD6", 1400, 1.6, (3.0, 2.0, RIM + 2.6), AIM)
area("KickGold", "#FFB547", 500, 0.8, (0.0, 2.1, RIM + 3.2), AIM)

scene.frame_set(1)
scene.render.motion_blur_shutter = 0.5
out_path = os.path.join(HERE, "sink.blend")
bpy.ops.wm.save_as_mainfile(filepath=out_path)
print("AUDIRA_SAVED", out_path, "scale", round(S, 3), "rim", round(RIM, 3), "basin", round(BX, 3), round(BY, 3),
      "tip", [round(v, 3) for v in tip] if tip is not None else None, "bubbles", len(placed), "rushers", len(rushers))
