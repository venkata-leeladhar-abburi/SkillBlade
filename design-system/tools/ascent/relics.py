"""Path-traced achievement relics. blender -b -P relics.py -- <glb dir> <out dir> <size> <spp> <ids>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
glb, out, size, spp, ids = sys.argv[sys.argv.index("--") + 1:][:5]; size = int(size); spp = int(spp)
#        y, scale, yaw
POSE = dict(a1=(0, 1, 0), a2=(.6, 1.02, 0), a3=(1.2, .98, 0), a4=(0, 1.24, 0), a5=(0, 1.02, 0), a6=(0, 1.1, -.42), a7=(0, 1.03, .14), a8=(0, .88, 0))

def fix(mat):
    """Turn an exported three.js material into a physical one, keeping its engraved normal map."""
    nt = mat.node_tree; b = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if not b: return
    h = M.__new__(M); h.m, h.nt, h.b = mat, nt, b; g = b.inputs
    def up(s): return s.links[0].from_socket if s.is_linked else None
    base = up(g["Base Color"]); name = mat.name.split(".")[0]; c = g["Base Color"].default_value[:]
    for n in nt.nodes:
        if n.type == "MIX" and base and n == base.node:
            for s in n.inputs:
                if s.type == "RGBA" and not s.is_linked and s.default_value[:3] != (1, 1, 1): c = s.default_value[:]
    metal_f = g["Metallic"].default_value if not g["Metallic"].is_linked else 1.0
    if g["Metallic"].is_linked:
        for n in nt.nodes:
            if n.type == "MATH" and n.name.startswith("Metallic"): metal_f = n.inputs[1].default_value
    sat = max(c[:3]) - min(c[:3]); green = c[1] > c[0] * 1.6 and c[1] > c[2] * 1.4
    g["Emission Strength"].default_value = 0
    if name == "emerald" or (green and g["Coat Weight"].default_value > .5 and metal_f < .5 and not g["Normal"].is_linked and g["Roughness"].default_value < .15):
        for l in list(g["Base Color"].links): nt.links.remove(l)
        h.set(color=(.012, .42, .085, 1), trans=.86, ior=1.6, rough=.02, coat=1.0, coatr=.02, emit=(.0, .2, .04, 1), es=.25); return
    if metal_f > .5:
        for l in list(g["Metallic"].links): nt.links.remove(l)
        g["Metallic"].default_value = 1; f0 = F_GOLD if sat > .12 else tuple(x * (1.0 if max(c[:3]) > .4 else .5) for x in F_STEEL[:3]) + (1,)
        smear = h.noise(5, 6, .65, .5); ao = h.n("AmbientOcclusion", 1, None, Distance=.03); dirt = h.rng(ao, .3, .9, .85, 0.0)
        col = f0
        if base and base.node.type in ("TEX_IMAGE", "MIX"):
            tex = base if base.node.type == "TEX_IMAGE" else next((s.links[0].from_socket for s in base.node.inputs if s.type == "RGBA" and s.is_linked), None)
            if tex: lum = h.n("RGBToBW", 0, None, i0=tex); col = h.mix(h.rng(lum, .12, .62, 0.0, 1.0), tuple(v * .12 for v in f0[:3]) + (1,), f0)
        col = h.mix(dirt, col, (.045, .028, .012, 1)); r0 = .17 if sat > .12 else .2
        h.set(color=col, rough=h.math("ADD", h.rng(smear, .3, .72, r0 * .7, r0 * 1.9), h.math("MULTIPLY", dirt, .4), True), coat=0.0)
    elif not g["Roughness"].is_linked: g["Roughness"].default_value = max(.18, g["Roughness"].default_value)

def load(i):
    s = reset(size, size, spp, alpha=True, exposure=.1); bpy.ops.import_scene.gltf(filepath=os.path.join(glb, i + ".glb"))
    top = [o for o in s.objects if o.parent is None]; y, k, ry = POSE[i]; e = bpy.data.objects.new("root", None); s.collection.objects.link(e)
    for o in top: o.parent = e
    e.location = (0, 0, y); e.scale = (k,) * 3; e.rotation_euler = (0, 0, ry)
    if i == "a8":
        for o in bpy.data.objects:
            if o.name.startswith("cushion"): o.rotation_mode = "XYZ"; o.rotation_euler.z += .5
            if o.name.startswith("crown"): o.location.z = .155; o.scale = (1.12,) * 3; o.rotation_mode = "XYZ"; o.rotation_euler.x += .07
    for m in bpy.data.materials:
        if m.use_nodes: fix(m)
    return e
def light():
    world((.012, .014, .013, 1), 1)
    area((-2.6, -2.4, 3.6), (0, 0, .6), 1.5, 210, (1, .93, .82)); area((2.9, -2.2, 1.6), (0, 0, .6), .5, 46, (1, .86, .66), size_y=2.4)
    area((1.8, 2.0, 2.6), (0, 0, .7), .7, 150, (.9, 1, .93), size_y=2.2); area((-2.0, 1.8, 1.8), (0, 0, .7), .5, 90, (1, .88, .66), size_y=2)
    area((0, -3.4, -.4), (0, 0, .5), 2.4, 14, (.8, .95, .85)); area((-.7, -4.4, 2.2), (0, 0, .7), .22, 34, (1, 1, 1), size_y=2.2)
if __name__ == "__main__":
    for i in ids.split(","):
        load(i); light()
        bpy.context.view_layer.update(); lo = Vector((9, 9, 9)); hi = -lo
        for o in bpy.context.scene.objects:
            if o.type == "MESH":
                for c in o.bound_box:
                    w = o.matrix_world @ Vector(c); lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
        mid = (lo + hi) / 2; span = max(hi.x - lo.x, hi.z - lo.z); print("BOX", i, lo, hi)
        camera((0, -4.9, mid.z + .42), mid, lens=36 / (span * 1.12) * 4.92 if span else 85)
        render(os.path.join(out, f"relic-{i}.png"))
