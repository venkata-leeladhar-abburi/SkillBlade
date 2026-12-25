"""Pictures for Notifications and Settings: objects on nothing but their own shadow (clear background), so they sit on any paper.
blender -b --factory-startup -P things.py -- <verdict|horn|chai|cup|dragon|lion|nib|key|fire|water|earth|air|locker|locker-off> <out.png> <spp> [scale]"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../missions"))
from props import *
what, out, spp, *rest = sys.argv[sys.argv.index("--") + 1:]; K = float(rest[0]) if rest else 1.0
ELEM = ("fire", "water", "earth", "air")
SIZE = {"nib": (1200, 900), "key": (1200, 900), "locker": (1200, 1800), "locker-off": (1200, 1800), **{e: (1080, 1080) for e in ELEM}}
W, H = SIZE.get(what, (2000, 1250)); CLEAR = "locker" not in what
reset(int(W * K), int(H * K), int(spp), alpha=CLEAR, look="AgX - Medium High Contrast", threads=7)

bpy.context.scene.cycles.adaptive_threshold = .012
BRASS = lambda r=.2, w=.35: metal("brass", (.98, .60, .20, 1), r, w, 5, scratches=False)
STEEL = lambda: metal("steel", (.50, .51, .52, 1), .24, .3, 6)
def black(name="blk", rough=.36, coat=.12, c=(.0055, .0065, .006, 1)):
    m = M(name, rough=rough, coat=coat, coatr=.18, color=c); m.bump(m.noise(160, 3), .05, .002); return m
def paperm(name, c, rough=.75, b=.10):
    m = M(name, rough=rough); n = m.noise(7, 8, .65); m.set(color=m.mix(m.rng(n, .3, .7, 0, 1), tuple(x * .90 for x in c[:3]) + (1,), c)); m.bump(m.math("ADD", m.noise(120, 5, .7), m.math("MULTIPLY", n, .4)), b, .004); return m
IVORY = (.80, .775, .70, 1)

def studio(sz=14):
    """Large daylight window at the left, soft fill at the right, dark cards for black edges in the metal."""
    world((.925, .895, .83, 1), .66)
    area((-5.5, -4.5, 6.5), (0, 0, .7), 4.2, 620, (1, .965, .90)); area((6, -3, 3.5), (0, 0, .8), 3, 120, (.93, .97, 1)); area((1.5, 5, 5), (0, 0, 1), 3, 260, (1, .97, .92))
    k = M("card", color=(.004, .005, .005, 1), rough=.9)
    for x, y in ((-3.6, -5.2), (4.4, -5.6)): o = box((.9, .05, 6), (x, y, 2.5), k, 0); o.visible_camera = o.visible_shadow = o.visible_diffuse = False
    p = box((sz * 3, sz * 3, .02), (0, 0, -.011), paperm("floor", IVORY), 0); p.is_shadow_catcher = True

def star(r, ri=.45, n=5, a0=90): return [(math.cos(math.radians(a0 + i * 180 / n)) * (r if i % 2 == 0 else r * ri), math.sin(math.radians(a0 + i * 180 / n)) * (r if i % 2 == 0 else r * ri)) for i in range(n * 2)]

if what == "verdict":
    # the judge's letter: a black envelope, the card already rising out of it, a green wax seal
    studio(); bk = paperm("env", (.0065, .008, .007, 1), .72, .16); bk2 = paperm("env2", (.012, .0145, .013, 1), .70, .16); iv = paperm("card", (.93, .895, .80, 1), .62, .05); bk.set(spec=.25); bk2.set(spec=.25); br = BRASS(.16, .15)
    wax = M("wax", color=(.006, .135, .035, 1), rough=.24, coat=.6, coatr=.12, sss=.12); wax.bump(wax.noise(3.5, 5), .22, .03)
    with group((0, 0, 0), (math.radians(-13), 0, math.radians(17)), 1.12):
        w, h = 2.7, 1.72
        box((w, .035, h), (0, .03, h / 2), bk, .012)
        box((w - .22, .022, 1.75), (0, 0, 1.42), iv, .006)                                   # the card, half out
        for q, d in ((.09, .010), (.125, .005)):
            ww, zt, zb = w - .22 - q * 2, 2.295 - q, .7; tube([(-ww / 2, -.013, zb), (-ww / 2, -.013, zt)], d, br, res=3); tube([(ww / 2, -.013, zb), (ww / 2, -.013, zt)], d, br, res=3); tube([(-ww / 2, -.013, zt), (ww / 2, -.013, zt)], d, br, res=3)
        for i in range(5): s = .115 if i != 2 else .165; prism(star(s), .03, ((i - 2) * .33, -.022, 1.97 + (.02 if i == 2 else 0)), br, .006)
        d = -.045
        prism([(-w / 2, 0), (w / 2, 0), (0, .98)], .02, (0, d + .012, 0), bk2, .006); prism([(-w / 2, 0), (-w / 2, h), (.10, .86)], .016, (0, d + .026, 0), bk, .005); prism([(w / 2, 0), (w / 2, h), (-.10, .86)], .016, (0, d + .026, 0), bk, .005)
        n = 90; P = [(math.cos(a) * r, math.sin(a) * r) for i in range(n) for a in [i / n * math.tau] for r in [.335 + .020 * math.sin(a * 3 + 1) + .014 * math.sin(a * 7)]]
        with group((0, d - .035, .90), (0, 0, 0), 1):
            prism(P, .09, (0, 0, 0), wax, .034, 6); torus(.245, .020, (0, -.043, 0), wax, (math.pi / 2, 0, 0)); tube([(-.115, -.05, .005), (-.03, -.05, -.085), (.135, -.05, .105)], .024, wax, res=5)
    camera((-.5, -10.5, 2.5), (-.02, 0, 1.13), 78, fstop=5.6, focus=(0, -.3, 1))

if what == "horn":
    # a brass bulb horn, the one every auto and cycle in India speaks with
    studio(); br = BRASS(.13, .22); rb = black("rubber", .46, .1, (.012, .013, .012, 1)); ins = metal("brassin", (.90, .50, .14, 1), .26, .3, 5, scratches=False)
    with group((-.15, 0, 1.52), (0, math.radians(-6), math.radians(36)), 1.0):
        prof = [(.105 + .82 * (t ** 3.0) + .28 * t * t, -1.95 * t) for t in [i / 40 for i in range(41)]]
        b = lathe(prof + [(1.325 - .09, -1.98), (1.21, -1.99), (1.185, -1.955)], (0, 0, 0), br, 192); b.rotation_euler = (0, math.radians(90), 0)
        i2 = lathe([(r * .955, z - .006) for r, z in reversed(prof[4:])], (0, 0, 0), ins, 192); i2.rotation_euler = (0, math.radians(90), 0)
        t = torus(1.205, .036, (-1.965, 0, 0), br, (0, math.radians(90), 0), 192, 20)
        N = 40; L = [(.0 + .22 * i / 4, 0, 0) for i in range(4)] + [(.55 + math.sin(a) * .44, -.20 * (i / N), -.44 + math.cos(a) * .44) for i in range(N + 1) for a in [i / N * math.tau]] + [(.75 + .2 * i, -.21, 0) for i in range(4)]
        tube(L, .098, br, res=14)
        for x, y in ((.02, 0), (1.22, -.21)): torus(.108, .032, (x, y, 0), br, (0, math.radians(90), 0), 96, 14)
        bulb = lathe([(0, 1.22), (.16, 1.20), (.33, 1.10), (.45, .93), (.485, .72), (.45, .50), (.34, .30), (.20, .17), (.155, .10), (.155, 0), (.10, 0)][::-1], (1.24, -.21, 0), rb, 128); bulb.rotation_euler = (0, math.radians(90), 0)
        for q in (.62, .72, .82): torus(.488 if q == .72 else .478, .012, (1.24 + q, -.21, 0), rb, (0, math.radians(90), 0), 128, 12)
    st = STEEL(); bl = black()
    lathe([(0, 0), (.62, 0), (.64, .03), (.62, .07), (.30, .11), (.11, .16), (.075, .28), (.07, .82), (0, .82)], (.42, .05, 0), bl, 128); torus(.625, .012, (.42, .05, .055), br); torus(.13, .028, (.42, .05, .80), br, a=96)
    camera((-2.2, -11.2, 2.3), (-.10, 0, 1.30), 74, fstop=9, focus=(-.9, -1.1, 1.4))

if what == "chai":
    # nothing left to read: a glass of cutting chai on a brass tray
    studio(); br = BRASS(.2, .3); g = M("glass", color=(.99, 1, .995, 1), trans=1, ior=1.45, rough=.0)
    lathe([(0, .055), (1.16, .055), (1.22, .07), (1.30, .17), (1.335, .185), (1.35, .165), (1.27, .025), (1.20, 0), (0, 0)], (0, 0, 0), br, 224); torus(1.05, .009, (0, 0, .057), br); torus(1.00, .005, (0, 0, .057), br)
    N = 240; gx, gz, k = -.18, .057, 1.34
    def wall(z, r, f): return [(math.cos(i / N * math.tau) * (r + f * abs(math.cos(i / N * math.tau * 6)) ** .7) * k, math.sin(i / N * math.tau) * (r + f * abs(math.cos(i / N * math.tau * 6)) ** .7) * k, z * k) for i in range(N)]
    rows = [wall(0, .30, .02), wall(.02, .345, .025), wall(.10, .355, .030), wall(.80, .455, .030), wall(.90, .485, 0), wall(1.22, .53, 0), wall(1.235, .522, 0), wall(1.225, .508, 0), wall(.90, .455, 0), wall(.13, .325, 0), wall(.12, .28, 0)]
    v = [p for r in rows for p in r]; f = [(a * N + i, a * N + (i + 1) % N, (a + 1) * N + (i + 1) % N, (a + 1) * N + i) for a in range(len(rows) - 1) for i in range(N)] + [tuple(range(N))[::-1], tuple((len(rows) - 1) * N + i for i in range(N))]
    me = bpy.data.meshes.new("glass"); me.from_pydata(v, [], f); me.update(); link(me, "glass", g, (gx, 0, gz))
    # the tea sits a hair inside the glass wall, so it reads warm brown and not black
    tea = M("tea", rough=.3, sss=.25); tn = tea.noise(3, 5, .6, 1.4); tc = tea.mix(tea.rng(tn, .35, .7, 0, 1), (.60, .235, .050, 1), (.70, .31, .078, 1)); tea.set(color=tc, emit=tc, es=.30)
    lathe([(r * k, z * k) for r, z in [(0, .112), (.30, .112), (.334, .135), (.462, .90), (.492, 1.07), (.486, 1.078), (0, 1.068)]], (gx, 0, gz), tea, 192)
    foam = M("foam", color=(.86, .58, .31, 1), rough=.4, sss=.3); r2 = random.Random(5)
    for i in range(150): a = r2.uniform(0, math.tau); r = .478 - r2.random() ** 3 * .16; ball(r2.uniform(.004, .013) * k, (gx + math.cos(a) * r * k, math.sin(a) * r * k, gz + 1.074 * k), foam, seg=14)
    bis = M("bis", rough=.7, sss=.1); bn = bis.noise(9, 7, .6); bis.set(color=bis.mix(bis.rng(bn, .3, .7, 0, 1), (.60, .33, .11, 1), (.80, .53, .23, 1))); bis.bump(bis.noise(60, 5), .25, .008)
    for x, y, z, rx, rz in ((.72, -.36, .105, 0, .42), (.76, -.30, .20, .05, .10)):
        with group((x, y, z), (0, rx, rz), .92):
            prism(rrect(.80, .50, .05), .085, (0, 0, 0), bis, .02, 4, axis="Z")
            for q in range(26): u = (q % 13 / 12 - .5) * .72; box((.034, .022, .02), (u, .222 if q < 13 else -.222, .043), bis, .006)
            for q in range(3): torus(.05, .008, ((q - 1) * .2, 0, .043), bis, a=48, b=10)
    camera((-1.0, -9.6, 3.0), (-.02, 0, .86), 88, fstop=7, focus=(-.1, -.5, 1.0))

if what in ("dragon", "lion"):
    # tribe news: the tribe's own crest, cut from metal and standing on a black foot
    studio(); br = BRASS(.17, .2); bl = black(); en = M("en", rough=.16, coat=1, coatr=.04, metal=.0); en.set(color=(.006, .15, .040, 1) if what == "dragon" else (.0055, .0065, .006, 1))
    import addon_utils; addon_utils.enable("io_curve_svg"); old = set(bpy.data.objects); bpy.ops.import_curve.svg(filepath=os.path.join(HERE, "../tribe-flags", what + ".svg")); new = [o for o in bpy.data.objects if o not in old and o.type == "CURVE"]
    bpy.context.view_layer.update(); P = [o.matrix_world @ Vector(c) for o in new for c in o.bound_box]; x0, x1, y0, y1 = min(p.x for p in P), max(p.x for p in P), min(p.y for p in P), max(p.y for p in P); q = 2.55 / (y1 - y0)
    def place(d, m, o, dy, flat=1.0):
        d.materials.clear(); d.materials.append(m.m); n = bpy.data.objects.new("crest", d); bpy.context.collection.objects.link(n)
        n.matrix_world = Matrix.Rotation(math.radians(16), 4, "Z") @ Matrix.Translation((0, dy, .34)) @ Matrix.Rotation(math.pi / 2, 4, "X") @ Matrix.Diagonal((q, q, q * flat, 1)) @ Matrix.Translation((-(x0 + x1) / 2, -y0, 0)) @ o.matrix_world; return n
    for o in new:
        sc = o.matrix_world.to_scale().x * q                                  # file units to scene units
        def line(r, m, dy, flat): d = o.data.copy(); d.dimensions = "3D"; d.fill_mode = "FULL"; d.extrude = 0; d.offset = 0; d.resolution_u = 8; d.bevel_depth = r / sc; d.bevel_resolution = 8; place(d, m, o, dy, flat)
        d = o.data.copy(); d.dimensions = "2D"; d.fill_mode = "BOTH"; d.resolution_u = 8; d.extrude = .055 / sc; d.bevel_depth = 0; place(d, en if what == "dragon" else br, o, -.030)
        line(.0165 if what == "dragon" else .011, br, -.085, 1.0); line(.050, bl, .055, 1.5)
        for i in range(len(o.data.splines)):                                  # the plate: every outline filled, small holes too
            d = o.data.copy(); [d.splines.remove(z) for z in [z for j, z in enumerate(d.splines) if j != i]]; d.dimensions = "2D"; d.fill_mode = "BOTH"; d.resolution_u = 6; d.extrude = .07 / sc; place(d, bl, o, .055)
        bpy.data.objects.remove(o)
    if what == "lion":
        with group((0, 0, 0), (0, 0, math.radians(16)), 1): prism([(math.sin(a) * .66, 1.66 + math.cos(a) * (.70 if math.cos(a) > 0 else .98)) for a in [i / 80 * math.tau for i in range(80)]], .10, (0, .055, 0), bl, .01)
    with group((0, 0, 0), (0, 0, math.radians(16)), 1):
        box((1.7, .62, .16), (0, 0, .08), bl, .035); box((1.74, .66, .022), (0, 0, .165), br, .006); box((1.36, .40, .13), (0, 0, .225), bl, .025)
    camera((-1.0, -11.0, 2.3), (0, 0, 1.43), 78, fstop=8, focus=(0, -.2, 1.5))

if what == "cup":
    # a match won: the brass cup on its black foot
    studio(); br = BRASS(.12, .2); bl = black(); ins = metal("ins", (.80, .44, .12, 1), .3, .4, 5, scratches=False)
    lathe([(0, 0), (.62, 0), (.64, .02), (.64, .26), (.62, .28), (.56, .28), (.54, .30), (.54, .44), (.52, .46), (0, .46)], (0, 0, 0), bl, 160); torus(.642, .012, (0, 0, .05), br); torus(.545, .010, (0, 0, .33), br)
    prof = [(0, .46), (.40, .46), (.42, .48), (.40, .52), (.22, .58), (.12, .70), (.085, .86), (.10, .94), (.17, .98), (.17, 1.02), (.10, 1.06), (.13, 1.13), (.36, 1.24), (.58, 1.46), (.70, 1.78), (.76, 2.16), (.80, 2.44), (.845, 2.47), (.845, 2.50), (.80, 2.505)]; lathe(prof, (0, 0, 0), br, 224); lathe([(.80, 2.505), (.755, 2.42), (.70, 2.10), (.64, 1.78), (.52, 1.50), (.30, 1.30), (0, 1.24)], (0, 0, 0), ins, 192)
    for z, r in ((2.20, .772), (2.12, .762), (1.40, .545)): torus(r, .014, (0, 0, z), br, a=192)
    for s in (-1, 1): tube([(s * .74, 0, 2.20), (s * .98, 0, 2.36), (s * 1.24, 0, 2.24), (s * 1.24, 0, 1.92), (s * 1.02, 0, 1.68), (s * .80, 0, 1.56), (s * .56, 0, 1.50)], .052, br, res=12, taper=lambda t: .75 + .55 * math.sin(math.pi * t)); ball(.075, (s * .98, 0, 2.33), br)
    lathe([(0, -.03), (.215, -.03), (.235, -.01), (.235, .01), (.20, .03), (.19, .018), (0, .018)], (0, -.735, 1.82), br, 96).rotation_euler = (math.pi / 2 + .10, 0, 0); o = prism(star(.135), .05, (0, -.775, 1.82), br, .010); o.rotation_euler = (math.pi / 2 + .10, 0, 0)
    camera((-1.2, -10.8, 2.7), (0, 0, 1.24), 82, fstop=9, focus=(0, -.6, 1.6))

if what in ELEM:
    # the four elements: four small jewels, each standing on the same black lacquer foot
    studio(); br = BRASS(.15, .15); bl = black("lac", .16, .8); T0 = .17
    lathe([(0, 0), (.90, 0), (.93, .02), (.93, .13), (.90, .16), (.80, T0), (0, T0)], (0, 0, 0), bl, 224); torus(.932, .013, (0, 0, .075), br, a=224); torus(.80, .008, (0, 0, T0), br, a=224)
    def skin(P, m, name="skin", closed=True, smooth=True):
        """P: rows of points."""
        n = len(P[0]); v = [p for r in P for p in r]; f = [(a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i) for a in range(len(P) - 1) for i in range(n if closed else n - 1)]
        me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update(); return link(me, name, m, (0, 0, 0), smooth)
    if what == "fire":
        em = M("ember", rough=.14, coat=1, coatr=.03, sss=.12); z = em.n("SeparateXYZ", 2, None, i0=em.co("Object")); g = em.ramp(em.rng(z, .15, 2.05, 0, 1), [(0, (.36, .010, .004, 1)), (.34, (.72, .045, .010, 1)), (.70, (.95, .20, .022, 1)), (1, (1, .50, .07, 1))]); em.set(color=g, emit=g, es=.16)
        def tongue(x, y, h, r, bow, tip, m, tw=2.4, ph=0.0, fl=.13, z0=T0 - .02):
            """A lick of flame: round below, one S curve up, folds that turn, a needle tip."""
            rows = []
            for i in range(97):
                t = i / 96; w = r * 2.05 * (t + .004) ** .55 * (1 - t) ** 1.25 * (1 + .18 * math.sin(t * 5)); cx = x + bow * math.sin(t * math.pi * 1.15) + tip * t ** 2.6; row = []
                for k in range(72):
                    a = k / 72 * math.tau; q = 1 + fl * (1 - (1 - abs(math.sin(1.5 * (a + ph + tw * t)))) ** 2 * 2) * min(1, t * 4); row.append((cx + math.cos(a) * w * q, y + math.sin(a) * w * q * .74, z0 + h * t))
                rows.append(row)
            return skin(rows, m, "tongue")
        tongue(.02, .06, 1.98, .62, .17, -.24, em, 2.6, .4); tongue(-.36, -.02, 1.18, .37, -.16, .16, em, -2.2, 1.0); tongue(.42, -.06, 1.40, .36, .17, -.20, em, 2.2, .2); tongue(.10, -.38, .86, .27, -.07, .10, br, 2.0, .3, .10)
    if what == "water":
        wa = M("aqua", color=(.36, .84, .76, 1), trans=1, ior=1.36, rough=.0); r0 = .60
        def drop(x, y, z0, h, r): pr = [(0, z0)] + [(r * 1.19 * math.sin(math.pi * t) * (1.18 - .98 * t ** .9), z0 + h * t) for t in [i / 80 for i in range(1, 80)]] + [(0, z0 + h)]; return lathe(pr, (x, y, 0), wa, 224)
        drop(0, 0, T0 + .12, 1.72, r0)
        pool = M("pool", color=(.20, .70, .60, 1), trans=1, ior=1.33, rough=.0); W0 = [(0, .0)] + [(r, .030 * math.cos(r * 24) * math.exp(-r * 1.4)) for r in [i / 160 * .78 for i in range(1, 161)]]
        lathe([(r, T0 + .045 + z) for r, z in W0] + [(.785, T0 + .03), (.785, T0 + .002)], (0, 0, 0), pool, 224)
        ball(.075, (.50, -.42, T0 + .30), wa, seg=64); ball(.045, (-.52, -.30, T0 + .46), wa, seg=64)
    if what == "earth":
        gm = M("em", color=(.010, .235, .062, 1), rough=.07, trans=.42, ior=1.58, coat=1, coatr=.02, emit=(0, .16, .035, 1), es=.16); R3 = random.Random(11)
        for x, y, r, h, n in ((.03, .10, .60, 1.80, 9), (-.47, -.12, .33, .98, 7), (.47, -.14, .32, 1.12, 7), (-.14, -.42, .27, .56, 7)):
            a0 = R3.random() * 6; L = [(1.0, 0), (.74, .30), (.44, .63), (.0, 1.0)]; rows = []
            for q, (k, t) in enumerate(L[:3]): rows.append([(x + math.cos(a0 + i / n * math.tau) * r * k * u, y + math.sin(a0 + i / n * math.tau) * r * k * u * .9, T0 - .01 + h * (t + (0 if q == 0 else R3.uniform(-.055, .055)))) for i in range(n) for u in [(1.10 if i % 2 else .86) * R3.uniform(.95, 1.05)]])
            top = (x + r * .06, y, T0 + h)
            def tri(rows, m, cap):
                v = [p for w in rows for p in w] + ([top] if cap else []); f = []
                for c in range(len(rows) - 1):
                    for i in range(n): p0, p1, p2, p3 = c * n + i, c * n + (i + 1) % n, (c + 1) * n + (i + 1) % n, (c + 1) * n + i; f += [(p0, p1, p2), (p0, p2, p3)]
                if cap: f += [((len(rows) - 1) * n + i, (len(rows) - 1) * n + (i + 1) % n, len(v) - 1) for i in range(n)]
                me = bpy.data.meshes.new("pk"); me.from_pydata(v, [], f); me.update(); o = link(me, "pk", m, (0, 0, 0), False); return o
            if h > 1.5: tri(rows, gm, False); tri(rows[2:], br, True)
            else: tri(rows, gm, True)
    if what == "air":
        iv = M("porc", color=(.88, .865, .81, 1), rough=.14, coat=.9, coatr=.03); N = 520; TURN = 3.9; A, B = [], []
        for i in range(N + 1):
            t = i / N; a = -math.pi * .62 + t * TURN * math.tau; r = .055 + .66 * t ** 1.35; z = T0 + .10 + 1.52 * t ** .86; wd = .30 * (math.sin(math.pi * min(1, .05 + t * .97)) ** .55) * (.38 + .62 * t); cx, cy = .13 * math.sin(t * 5.2), .05 * math.sin(t * 4)
            A.append((cx + math.cos(a) * r, cy + math.sin(a) * r, z - wd / 2)); B.append((cx + math.cos(a) * (r + wd * .34), cy + math.sin(a) * (r + wd * .34), z + wd / 2))
        rows = [[tuple(Vector(A[i]).lerp(Vector(B[i]), q / 8) + Vector((math.cos(-math.pi * .62 + i / N * TURN * math.tau), math.sin(-math.pi * .62 + i / N * TURN * math.tau), 0)) * .030 * math.sin(q / 8 * math.pi)) for i in range(N + 1)] for q in range(9)]
        o = skin(rows, iv, "wind", closed=False); m = o.modifiers.new("s", "SOLIDIFY"); m.thickness = .020; m.offset = 0
        for E in (A, B): tube(E[::2], .0125, br, res=5)
    camera((-1.5, -9.2, 3.0), (0, 0, .98), 104, fstop=9, focus=(0, -.3, 1))

if what == "nib":
    # design: a pen nib pulling a curve with its handles
    studio(); br = BRASS(.14, .2); bl = black(); gr = M("line", color=(.006, .20, .05, 1), rough=.22, coat=.7, coatr=.08); st = STEEL()
    with group((.42, .0, .95), (0, math.radians(38), math.radians(-12)), .92):
        S = [(0, -1.0), (.10, -.80), (.27, -.42), (.36, -.12), (.355, .10), (.28, .30), (.22, .42), (-.22, .42), (-.28, .30), (-.355, .10), (-.36, -.12), (-.27, -.42), (-.10, -.80)]
        c = [(math.cos(i / 24 * math.tau) * .075, .02 + math.sin(i / 24 * math.tau) * .075) for i in range(24)]
        prism(S, .13, (0, 0, 0), br, .045, 5, holes=(c, [(-.011, -.88), (.011, -.88), (.011, -.05), (-.011, -.05)]))
        lathe([(0, .38), (.25, .38), (.275, .42), (.275, .52), (.25, .56), (.245, .60), (.275, .66), (.30, 1.5), (.27, 1.62), (0, 1.62)], (0, 0, 0), bl, 96); torus(.272, .022, (0, 0, .60), br); torus(.296, .018, (0, 0, 1.42), br)
    tip = (-.185, 0, .17); P = [(-1.45, .15, .16), (-1.35, .15, .9), (-.65, .12, 1.0), (-.55, .06, .35), tip]; tube([(-1.45, .15, .10), (-1.42, .15, .62), (-1.02, .13, .95), (-.62, .10, .74), (-.52, .05, .35), (-.36, .02, .19), tip], .034, gr, res=8)
    box((.20, .20, .20), (-1.45, .15, .10), bl, .025); box((.17, .17, .17), (-1.03, .13, .905), bl, .02); tube([(-1.72, .13, .905), (-.34, .13, .905)], .011, st)
    for x in (-1.72, -.34): ball(.052, (x, .13, .905), br)
    camera((-.6, -9.5, 2.3), (-.02, 0, .86), 88, fstop=8, focus=(0, 0, .8))

if what == "key":
    # code: one heavy key from a builder's keyboard
    studio(); br = BRASS(.18, .2); bl = black("cap", .42, .15); gr = M("sw", color=(.006, .17, .045, 1), rough=.3, coat=.6, coatr=.1); st = STEEL()
    with group((0, 0, 0), (0, 0, math.radians(-24)), 1):
        box((1.9, 1.9, .20), (0, 0, .10), bl, .05); box((1.94, 1.94, .03), (0, 0, .15), br, .008); box((1.35, 1.35, .3), (0, 0, .33), gr, .05)
        import bmesh
        me = bpy.data.meshes.new("cap"); bm = bmesh.new(); lo = [bm.verts.new((x, y, 0)) for x, y in rrect(1.72, 1.72, .12, 6)]; hi = [bm.verts.new((x, y + .06, .78)) for x, y in rrect(1.26, 1.24, .16, 6)]; n = len(lo)
        [bm.faces.new((lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i])) for i in range(n)]; bm.faces.new(hi); bm.faces.new(lo[::-1]); bm.to_mesh(me); bm.free(); o = link(me, "cap", bl, (0, 0, .40), False); b = o.modifiers.new("b", "BEVEL"); b.width = .06; b.segments = 6; b.limit_method = "ANGLE"; b.angle_limit = math.radians(40)
        for p in me.polygons: p.use_smooth = True
        z = 1.195
        for s in (-1, 1): tube([(s * .25, .32, z), (s * .50, .06, z), (s * .25, -.20, z)][:3], .052, br, res=8)
        tube([(-.11, -.26, z), (.11, .38, z)], .052, br, res=8)
    camera((-.9, -8.6, 5.0), (0, 0, .56), 92, fstop=9, focus=(0, -.3, 1))

if what in ("locker", "locker-off"):
    # one bay of the changing room, lit or dark. The page hangs the live Rank Card on the two brass clips.
    ON = what == "locker"; world((.9, .9, .87, 1), .34 if ON else .17)
    mar = M("marble", rough=.26, coat=.3, coatr=.1); v = mar.noise(.55, 8, .58, 1.2); vn = mar.math("POWER", mar.rng(mar.math("ABSOLUTE", mar.math("SUBTRACT", v, .5)), 0, .05, 1, 0), 3.0); mar.set(color=mar.mix(mar.math("MULTIPLY", vn, .34), (.80, .775, .715, 1), (.40, .37, .31, 1)))
    bl, br, st = black("frame", .34, .12), BRASS(.18, .25), STEEL(); warm = M("glow_s", color=(0, 0, 0, 1), emit=(1, .82, .56, 1), es=11 if ON else .05)
    box((9, .1, 9), (0, 1.45, 3), mar, 0); box((9, 7, .1), (0, -1.6, -.05), mar, 0)
    W0, Z1, D, SH = 2.86, 5.42, 1.05, 4.36
    inn = paperm("inner", (.72, .69, .62, 1), .5, .04); box((W0, .05, Z1), (0, 1.36, Z1 / 2), inn, 0)
    for s in (-1, 1): box((.09, D, Z1 + .1), (s * (W0 / 2 + .045), 1.4 - D / 2, Z1 / 2 + .05), bl, .014); box((.028, .03, SH - 1.15), (s * (W0 / 2 - .09), 1.30, (SH + .95) / 2), warm, .008)
    box((W0 + .18, D, .09), (0, 1.4 - D / 2, Z1 + .1), bl, .014); box((W0, D - .06, .06), (0, 1.4 - D / 2, SH), bl, .012); box((W0 - .3, .03, .028), (0, 1.32, SH - .05), warm, .008); box((W0 - .3, .03, .028), (0, 1.32, Z1 + .03), warm, .008)
    z = SH + .03                                                             # shelf: cup, towels, books
    lathe([(0, 0), (.20, 0), (.21, .03), (.10, .07), (.045, .13), (.04, .22), (.07, .27), (.20, .36), (.27, .52), (.29, .70), (.275, .71), (.25, .52), (.16, .37), (0, .33)], (-.92, .80, z), br, 128)
    for s in (-1, 1): tube([(-.92 + s * .27, .80, z + .62), (-.92 + s * .42, .80, z + .64), (-.92 + s * .43, .80, z + .48), (-.92 + s * .30, .80, z + .36), (-.92 + s * .20, .80, z + .34)], .022, br, res=6)
    tw = M("towel", rough=.95, sheen=.6, sheenr=.4, sheenc=(.3, .8, .45, 1)); tw.set(color=(.006, .10, .028, 1)); tw.bump(tw.noise(110, 6, .8), .8, .02)
    tw2 = M("towel2", rough=.95, sheen=.5); tw2.set(color=(.78, .75, .68, 1)); tw2.bump(tw2.noise(110, 6, .8), .8, .02)
    for i, m in enumerate((tw, tw2, tw)): box((.84, .58, .15), (.04 + i * .012, .80, z + .08 + i * .152), m, .068, seg=6)
    for i, (h, c) in enumerate(((.74, (.0065, .0075, .007, 1)), (.66, (.005, .085, .024, 1)), (.78, (.66, .61, .50, 1)), (.70, (.0065, .0075, .007, 1)))): box((.115, .50, h), (.80 + i * .128, .82, z + h / 2), paperm(f"bk{i}", c, .5), .012); box((.117, .02, .02), (.80 + i * .128, .567, z + h * .82), br, .004)
    tube([(-W0 / 2 + .06, .78, SH - .30), (W0 / 2 - .06, .78, SH - .30)], .036, br, res=10)
    for s in (-1, 1): torus(W0 * 0 + .062, .013, (W0 / 2 * s - s * .08, .78, SH - .30), br, (0, math.pi / 2, 0), 64, 10)
    for s in (-1, 1):                                                        # clips for the card
        torus(.066, .013, (s * .62, .78, SH - .30), br, (0, math.pi / 2, 0), 64, 10); box((.022, .016, .20), (s * .62, .775, SH - .45), br, .004); box((.17, .05, .16), (s * .62, .77, SH - .60), br, .014)
    # drawer with a brass pull
    box((W0, D - .10, .86), (0, 1.4 - D / 2, .46), bl, .012); box((W0 - .16, .03, .66), (0, .355, .46), bl, .012); tube([(-.42, .34, .50), (-.42, .25, .50), (.42, .25, .50), (.42, .34, .50)][:4], .026, br, res=8); box((W0, D - .10, .03), (0, 1.4 - D / 2, .905), br, .006)
    for s in (-1, 1):
        with group((s * (W0 / 2 + .09), .33, 0), (0, 0, s * math.radians(-30)), 1): box((1.3, .06, Z1 + .1), (s * .65, 0, Z1 / 2 + .05), bl, .014); box((.018, .064, Z1 + .1), (s * .012, 0, Z1 / 2 + .05), br, .003)
    P = 1.0 if ON else .34
    area((-2.4, -6.5, 6.4), (0, .9, 2.2), 3.4, 420 * P, (1, .955, .88)); area((4, -4, 4), (0, 1, 2.2), 2, 80 * P, (.94, .97, 1))
    if not ON: area((0, -.55, 3.95), (0, .95, 2.05), .5, 62, (1, .80, .54), .3, spread=95); area((0, .45, Z1 - .02), (0, .9, SH), 1.6, 5, (1, .82, .56), .16)   # one small lamp stays on for the owner
    if ON: area((0, .45, SH - .12), (0, .9, 0), 2.4, 46, (1, .82, .56), .16); area((0, .45, Z1 - .02), (0, .9, SH), 2.4, 26, (1, .82, .56), .16)
    camera((0, -13.6, 2.72), (0, 0, 2.80), 87)

render(out)
