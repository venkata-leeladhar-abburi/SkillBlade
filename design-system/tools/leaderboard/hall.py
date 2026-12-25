"""The champions' hall: a pale marble wall with gold seams, and the metal 1, 2 and 3 that stand in front of the players.
blender -b -P hall.py -- <hall|1|2|3> <out.png> <width> <spp>
hall = the empty wall. A number = only that numeral, transparent, so the page can stand it on its name plate."""
import sys, os
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../ascent"); sys.path[:0] = [A, os.path.join(A, "realms")]
from lib import *
import kit, worlds as W
what, out, w, spp = sys.argv[sys.argv.index("--") + 1:][:4]; w = int(w); hall = what == "hall"
s = reset(w, round(w / 2.2) if hall else round(w * 1.3), int(spp), alpha=not hall, exposure=.1 if hall else -.1, look="AgX - Medium High Contrast" if hall else "AgX - High Contrast", threads=int(os.environ.get("THREADS", 6)))
gold = metal("gold", F_GOLD, .15, .30, 3.0, scratches=False)
if hall:
    white = W.marble("white", .10, 1.0, (.50, .46, .38, 1), (.80, .79, .75, 1), True); green = W.marble("deep", .05, .9, (.42, .30, .10, 1), (.004, .050, .018, 1), True)
    for i in range(-9, 10):  # tall ribs that step forward and back, a gold seam in each joint
        d = .16 * (i % 2); box((1.17, .5, 9), (i * 1.2, 3.4 - d, 3.5), white, .05); box((.03, .06, 9), (i * 1.2 + .6, 3.12, 3.5), gold, .006)
    box((40, .3, 9), (0, 3.8, 3.5), green, 0)
    box((40, .5, .5), (0, 3.05, -.35), green, .02); box((40, .52, .04), (0, 3.05, -.08), gold, .006)
    world((.80, .82, .78, 1), .42); area((-5, -3, 7.5), (-1, 3.4, 2.2), 2.2, 620, (1, .95, .86)); area((0, .6, 6.8), (0, 3.4, 2.4), 1.6, 260, (1, .93, .78)); area((6, -4, 4), (1, 3.4, 2), 4, 160, (.86, 1, .92))
    camera((0, -14, 2.1), (0, 3.4, 2.1), 36 * 17 / 10.2)
else:
    s.view_settings.view_transform = "Standard"; s.view_settings.look = "None"; s.view_settings.exposure = 0
    # Same finish as the crest on the first champion's coat: engraved metal leaf inside a thin polished rim. One metal for each place.
    F0, dark = {"1": ((1.0, .60, .16, 1), (.16, .060, .006, 1)), "2": ((.80, .82, .83, 1), (.10, .11, .115, 1)), "3": ((.86, .42, .17, 1), (.13, .042, .012, 1))}[what]
    rim = metal("rim", tuple(min(1, c * 1.12) for c in F0[:3]) + (1,), .24, .08, 3.0, scratches=False); side = metal("side", tuple(c * .55 for c in F0[:3]) + (1,), .30, .6, 3.0, dark, False)
    leaf = M("leaf", metal=1.0); co = leaf.co("Object"); warp = leaf.n("VectorMath", 0, {"operation": "ADD"}, i0=co, i1=leaf.n("TexNoise", 1, None, Vector=co, Scale=2.2, Detail=5))
    v = leaf.n("TexVoronoi", 0, {"feature": "DISTANCE_TO_EDGE"}, Vector=warp, Scale=5.5); fine = leaf.n("TexVoronoi", 0, {"feature": "DISTANCE_TO_EDGE"}, Vector=warp, Scale=19.0); cloud = leaf.noise(1.5, 7, .62, .5, co); grain = leaf.noise(42, 4, .6, 0, co)
    line = leaf.math("ADD", leaf.rng(v, 0, .022, 1, 0), leaf.math("MULTIPLY", leaf.rng(fine, 0, .05, 1, 0), .30), True); old = leaf.math("ADD", leaf.math("MULTIPLY", line, .42), leaf.rng(cloud, .42, .80, 0, .50), True)
    zz = leaf.n("SeparateXYZ", 1, None, i0=co); shade = leaf.rng(leaf.math("ADD", zz, leaf.math("MULTIPLY", cloud, .5)), .15, 2.15, 1, 0)  # light falls from the top, like on the crest
    leaf.set(color=leaf.mix(leaf.math("MULTIPLY", shade, .72), leaf.mix(old, F0, tuple(a * .35 + b * .65 for a, b in zip(F0, dark))), dark), rough=leaf.math("ADD", leaf.rng(cloud, .3, .7, .26, .42), leaf.math("MULTIPLY", line, .14), True)); leaf.bump(leaf.math("ADD", leaf.math("MULTIPLY", line, -1.0), leaf.math("MULTIPLY", grain, .30)), .30, .007)
    f = bpy.data.fonts.load(os.path.join(A, "../../assets/fonts/saira-extra-condensed-800-latin.woff2"))
    for off, dep, bev, res, mt in ((0, .16, .0, 0, side), (-.020, .164, .020, 0, rim), (-.040, .190, .002, 1, leaf)):
        c = bpy.data.curves.new("n", "FONT"); c.body = what; c.font = f; c.align_x = "CENTER"; c.size = 2 / .72; c.extrude = dep; c.bevel_depth = bev; c.bevel_resolution = res; c.offset = off; c.materials.append(mt.m)
        o = bpy.data.objects.new("n", c); bpy.context.collection.objects.link(o); o.rotation_euler = (math.pi / 2, 0, math.radians(-13)); o.location = (0, 0, .03)
    world((.13, .13, .125, 1), 1.0); area((-2.4, -4.2, 5.4), (0, 0, 1.5), 1.8, 210, (1, .95, .84)); area((3.2, 1.2, 3.4), (0, 0, 1.2), 1.0, 260, (1, .90, .70)); area((-4.5, -5, 1.2), (0, 0, 1.0), 2.0, 60, (1, .97, .92)); area((1.6, -9, 3.4), (0, 0, 1.1), 3.0, 70, (1, .98, .94))
    camera((0, -12, 1.5), (0, 0, 1.03), 36 * 12 / 2.4)
render(out)
