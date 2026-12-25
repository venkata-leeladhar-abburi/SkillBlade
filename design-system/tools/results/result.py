"""Pictures for the mission result page.
blender -b --factory-startup -P result.py -- coffee|stage|desk|desk-m|port <screens dir> <out.png> <spp> [scale]
coffee = the dish photo inside the sample project (filter coffee in a brass davara set).
stage  = the player's project on real devices, standing on the winners' steps (opening picture).
desk   = the same devices on the judge's table, seen straight on, screens off: the page lays the live project on them (desk-m = phone layout).
port   = close-up of the phone on green marble (portfolio picture)."""
import sys, os
H = os.path.dirname(os.path.abspath(__file__)); MI = os.path.join(H, "../missions"); sys.path.insert(0, MI)
a = sys.argv[sys.argv.index("--") + 1:]; what, SCR, out, spp, *rest = a; K = float(rest[0]) if rest else 1.0
# real.py keeps its materials and helpers above its scenes: load that part only.
sys.argv = sys.argv[:sys.argv.index("--") + 1] + [what, "card", SCR, out, spp, str(K)]
src = open(os.path.join(MI, "real.py")).read().split("# ── the ten pictures")[0]; __file__ = os.path.join(MI, "real.py"); exec(compile(src, __file__, "exec"))
SIZES = {"coffee": (1500, 1200), "stage": (2100, 1500), "desk": (2400, 1400), "desk-m": (1110, 2220), "port": (1800, 1200)}
W, HH = SIZES[what]; reset(int(W * K), int(HH * K), int(spp), look="AgX - Medium High Contrast", threads=int(os.environ.get("THREADS", 7)))

def davara():
    """Filter coffee in its brass bowl and tumbler."""
    br = metal("brass", (.90, .66, .34, 1), .17, .35, 4, (.10, .045, .010, 1)); br2 = metal("brassin", (.90, .68, .38, 1), .26, .3, 4)
    # davara: the wide bowl
    lathe([(0, .02), (.40, .02), (.42, 0), (.46, 0), (.50, .03), (.565, .14), (.60, .30), (.615, .36), (.70, .385), (.715, .397), (.70, .406), (.60, .378), (.585, .30), (.545, .15), (.48, .05), (0, .04)], (0, 0, 0), br, 224); torus(.592, .008, (0, 0, .262), br); torus(.60, .006, (0, 0, .292), br)
    # tumbler standing in it
    z = .045; lathe([(0, .02), (.24, .02), (.255, 0), (.28, 0), (.29, .02), (.315, .30), (.345, .66), (.375, .94), (.43, .985), (.438, .998), (.428, 1.006), (.365, .955), (.335, .66), (.30, .30), (.27, .05), (0, .05)], (0, 0, z), br, 224)
    for q, r in ((.60, .342), (.64, .3455)): torus(r, .006, (0, 0, z + q), br)
    # froth: a soft dome of fine bubbles, darker coffee at the rim
    fr = M("froth", rough=.55, sss=.25, coat=.15); co = fr.co("Object"); d = fr.n("VectorMath", 1, {"operation": "LENGTH"}, i0=co); sw = fr.n("TexNoise", 0, None, Vector=co, Scale=5, Detail=7, Distortion=2.0); f = fr.math("ADD", fr.math("MULTIPLY", d, 1.8), fr.math("MULTIPLY", sw, .55))
    fr.set(color=fr.ramp(f, [(0, (.72, .50, .29, 1)), (.45, (.62, .37, .17, 1)), (.72, (.36, .16, .055, 1)), (1, (.14, .05, .015, 1))])); v1 = fr.n("TexVoronoi", 0, None, Vector=co, Scale=42); v2 = fr.n("TexVoronoi", 0, None, Vector=co, Scale=95); fr.bump(fr.math("ADD", fr.math("MULTIPLY", v1, .6), v2), .5, .012)
    lathe([(0, .045), (.12, .043), (.24, .034), (.32, .018), (.372, -.01)], (0, 0, z + .955), fr, 128)
    rnd = random.Random(8); bb = M("bub", color=(.60, .38, .19, 1), rough=.12, trans=.35, coat=.6)
    for _ in range(46): t, r = rnd.uniform(0, math.tau), rnd.uniform(.20, .345); ball(rnd.uniform(.008, .019), (math.cos(t) * r, math.sin(t) * r, z + .955 + .04 * (1 - (r / .37) ** 2)), bb, seg=16)
    return br, z

def coffee():
    bpy.context.scene.cycles.glossy_bounces = 3; env("interior", .16, .6, (.006, .010, .008, 1), (.95, .98, 1, 1))
    tb = wood("table", (.020, .009, .004, 1), (.085, .038, .016, 1), 0, .8, .34, .3, False); box((12, 7, .2), (0, 1, -.1), tb, 0)
    box((14, .2, 7), (0, 3.6, 3), flat("wall", (.010, .034, .020, 1), .85, .35, 1.1, .3), 0)
    br, z = davara(); rnd = random.Random(8)
    # brass filter and a bowl of beans, soft in the background
    with group((1.12, 1.15, 0)):
        lathe([(0, 0), (.36, 0), (.37, .02), (.37, .56), (.385, .575), (.385, .60), (.35, .61), (.35, 1.12), (.375, 1.14), (.375, 1.17), (.20, 1.20), (.04, 1.24), (.03, 1.27), (.055, 1.30), (.055, 1.34), (0, 1.36)], (0, 0, 0), br, 160)
    beans([(rnd.uniform(-1.5, -.72), rnd.uniform(-.85, .30)) for _ in range(20)] + [(rnd.uniform(.72, 1.4), rnd.uniform(-.95, -.35)) for _ in range(12)], .075)
    steam((.02, .05, z + 1.0), .8, 1.3, .24, 3); steam((-.03, -.06, z + 1.0), .55, .95, .20, 7)
    area((-2.6, 1.6, 2.9), (0, 0, .7), 1.2, 190, (1, .86, .66), size_y=1.8); area((2.8, -1.8, 2.2), (0, 0, .6), 1.6, 46, (.92, .97, 1)); area((-.6, -3.2, 3.0), (0, 0, .9), .9, 70, (1, .93, .82)); area((1.6, 2.6, 2.6), (1.1, 1.1, .8), .8, 60, SOFT)
    camera((-.15, -4.5, 2.55), (.06, 0, .66), 62, fstop=2.0, focus=(0, -.35, .95)); bpy.context.scene.view_settings.exposure = .55

{"coffee": coffee}.get(what, lambda: None)()
if what != "coffee": exec(compile(open(os.path.join(MI, "../results/stage.py")).read(), "stage.py", "exec"))
(finish if what != "coffee" else render)(out)
