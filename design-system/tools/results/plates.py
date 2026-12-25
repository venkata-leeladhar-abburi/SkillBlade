"""The score plates: one hexagon slab, rendered straight on in a fixed isometric view so the page can stack any number of them.
blender -b --factory-startup -P plates.py -- <out dir> <spp> [px]      writes ivory|green|glass|amber (-top = with the Z on it)"""
import sys, os, json
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, "../missions"))
from props import *
OUT, spp, *rest = sys.argv[sys.argv.index("--") + 1:]; PX = int(rest[0]) if rest else 480
SC = reset(PX, PX, int(spp), alpha=True, look="AgX - High Contrast", exposure=.1, threads=7); pi, tau = math.pi, math.tau
SC.cycles.film_transparent_glass = True
T, EL = .40, math.radians(29)                      # slab height and camera height: one slab = T*cos(EL) up on screen
world(exr="studio", strength=.55, rot=.7)
ivory = marble("ivory", .12, 1.5, (.50, .44, .34, 1), (.86, .83, .76, 1)); gold = metal("gold", (1.0, .70, .30, 1), .20, .2, 3.0, scratches=False)
green = M("em", color=(.003, .20, .045, 1), rough=.10, coat=1.0, coatr=.03, spec=.7); green.set(color=green.mix(green.rng(green.noise(1.6, 7, .6), .3, .7, 0, 1), (.002, .13, .030, 1), (.006, .27, .065, 1)))
def clear(name, tint, k, gain, blend, hue=(1, 1, 1, 1)):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); h = M.__new__(M); h.m, h.nt, h.b = m, nt, None; t = nt.nodes.new("ShaderNodeBsdfTransparent"); t.inputs[0].default_value = tint; g = nt.nodes.new("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value = .06; g.inputs[0].default_value = hue
    mx = nt.nodes.new("ShaderNodeMixShader"); nt.links.new(h.math("ADD", h.math("MULTIPLY", h.n("LayerWeight", 1, None, Blend=blend), gain), k, True), mx.inputs[0]); nt.links.new(t.outputs[0], mx.inputs[1]); nt.links.new(g.outputs[0], mx.inputs[2]); o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(mx.outputs[0], o.inputs[0]); m2 = M.__new__(M); m2.m = m; return m2
glass = clear("glass", (1, 1, 1, 1), .06, .55, .3); amber = clear("amber", (1.0, .86, .55, 1), .16, .7, .35, (1, .74, .34, 1)); silver = metal("silver", (.80, .83, .82, 1), .22, .1, 4, scratches=False)
def hexa(r): return [(r * math.cos(i * pi / 3), r * math.sin(i * pi / 3)) for i in range(6)]
def slab(body, rim, z=0.0, cam=True):
    L = [prism(hexa(1.0), T - .07, (0, 0, z + .07 + (T - .07) / 2), body, .035, 4, axis="Z"), prism(hexa(.985), .07, (0, 0, z + .035), rim, .012, 2, axis="Z")]
    for o in L: o.visible_camera = cam
    return L
def ring(mat, z, r=.80, w=.03):
    return [prism(hexa(r), .012, (0, 0, z + .001), mat, .004, 1, axis="Z", holes=[hexa(r - w)])]
def zmark(size, z, en):
    J = json.load(open(os.path.join(H, "../../assets/logo/skillblade-z-outline.json"))); k = size / J["w"]; L = []
    for i, q in enumerate(J["parts"]):
        p = [((q["pts"][j] - J["w"] / 2) * k, (J["h"] / 2 - q["pts"][j + 1]) * k) for j in range(0, len(q["pts"]), 2)]; L.append(prism(p, .035, (0, 0, z + .015), en if i < 2 else gold, .008, 2, axis="Z"))
    return L
def clearall(L):
    for o in L: bpy.data.objects.remove(o, do_unlink=True)
area((-3.4, -2.6, 4.2), (0, 0, .2), 1.6, 190, (1, .93, .80)); area((3.6, -3.0, 1.6), (0, 0, .1), 1.4, 46, (.86, .96, 1)); back = area((.4, 3.6, 3.0), (0, 0, .3), 1.6, 90, (1, .95, .86)); back.visible_glossy = False  # its mirror image burnt out half of every top
sky = area((0, 4.6, 3.4), (0, 0, .2), 8, 230, (1, .95, .88)); sky.visible_diffuse = False  # a wide, soft sky instead: gold shines and glass reads clear
area((-.2, -5, .8), (0, 0, .2), 2.4, 26, (1, 1, 1))
D = 8; camera((0, -D * math.cos(EL), .2 + D * math.sin(EL)), (0, 0, .2), 85, ortho=2.16)
JOBS = [("ivory", ivory, gold), ("green", green, gold), ("glass", glass, silver), ("amber", amber, gold)]
only = os.environ.get("ONLY")
for name, b, r in JOBS:
    for top in (0, 1):
        n = name + ("-top" if top else "")
        if only and n not in only.split(","): continue
        L = slab(b, r)
        if name in ("ivory", "green"):
            L += slab(b, r, -T, False)
            if not top: L += slab(b, r, T, False)
        if top: L += ring(gold if name != "glass" else silver, T) + (zmark(1.02, T, green if name == "ivory" else gold) if name in ("ivory", "green") else [])
        render(os.path.join(OUT, n + ".png")); clearall(L)
