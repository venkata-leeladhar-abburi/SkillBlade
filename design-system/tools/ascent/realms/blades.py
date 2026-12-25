"""Your blade in four forms (found, forged, ridden, crowned) and the hooded rider.
blender -b -P blades.py -- <out dir> <figure.blend> [preview]
Every blade hangs point down with its guard at the origin; 1 unit = 1 m, blade length .95."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import hero as H; from lib import render
out, blend, *rest = sys.argv[sys.argv.index("--") + 1:]; s = begin(1)
E4 = [live(n, fn()) for n, fn in (("found", H.found), ("forged", H.forged), ("ridden", H.ridden), ("crowned", H.crowned))]
R4 = live("figure", H.rider(blend), keep_uv=True)
for e in E4 + [R4]: print("TRIS", e.name, sum(sum(len(p.vertices) - 2 for p in c.data.polygons) for c in e.children), flush=True)
if "preview" not in rest: export(E4, out + "/blades.glb"); export([R4], out + "/figure.glb")
else:
    G = dict(blade=((.62, .63, .65), 1, .18), steel=((.5, .5, .52), 1, .3), iron=((.2, .2, .21), 1, .4), gold=((1, .70, .28), 1, .2), enamel=((.005, .16, .045), .0, .15), green=((.01, .12, .04), 0, .6), leather=((.05, .03, .02), 0, .6), gem=((0, .35, .09), 0, .03), suit=((.02, .025, .02), 0, .5), cloak=((.01, .15, .04), 0, .8), hood=((.01, .15, .04), 0, .8), mantle=((.01, .15, .04), 0, .8))
    for k, (c, m_, r) in G.items():
        if k in MATS: MATS[k].set(color=c + (1,), metal=m_, rough=r)
    s.cycles.use_denoising = True; s.cycles.samples = 20; s.cycles.max_bounces = 6; s.cycles.glossy_bounces = 4; s.render.resolution_x, s.render.resolution_y = 1500, 1000; world((.10, .12, .13, 1), 1)
    for i, e in enumerate(E4): e.location = ((i - 1.5) * .62, 0, .42)
    R4.location = (40, 0, 0); area((-3, -3, 3), (0, 0, 0), 2, 260); area((3, -2, 1), (0, 0, 0), .6, 120); area((0, -4, -2), (0, 0, 0), 3, 60); camera((0, -5, .1), (0, 0, .08), 72); render(out + "/pv-blades.png")
    for i, e in enumerate(E4): e.location = ((i - 1.5) * .62, 0, 0)
    camera((.62, -2.2, .28), (.62, 0, .02), 72); render(out + "/pv-guards.png")
    for x in E4: x.location = (0, 0, -90)
    r = E4[2]; r.location = (40, 1.9, 0); r.scale = (4,) * 3; r.rotation_euler = (math.pi / 2, 0, 0); R4.location = (40, .2, .05); s.render.resolution_x = 1000
    area((37, -3, 5), (40, 0, 1), 3, 500); area((44, 2, 3), (40, 0, 1), 1, 260); camera((41.6, -8, 4.0), (40, .4, .75), 78); render(out + "/pv-rider.png"); camera((46, 3.5, 1.6), (40, .2, .75), 78); render(out + "/pv-rider2.png")
