"""Symbol of the Women of the Arena: a jewelled peacock. Every tail feather is a blade of gold filigree with an emerald in its eye.
blender -b --factory-startup -P peacock.py -- <out.png> <width> <spp>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit3 import *
s, out = start(1.6, look="AgX - High Contrast", exposure=.10); R = random.Random(9)

gold = metal("gold", F_GOLD, .15, .16, 2.6, scratches=False); fine = M("fine", metal=1.0, color=(1.0, .68, .25, 1), rough=.22)
rays_ = lambda m: m.n("TexNoise", 0, {"noise_dimensions": "1D"}, W=m.math("MULTIPLY", m.n("SeparateXYZ", 0, None, i0=m.co("Object")), 60.0), Detail=2, Roughness=.6)
green = enamel("green", (.0008, .050, .015, 1), (.006, .34, .085, 1), rays_, .18, .30, .006, 2.2); leafe = enamel("leafe", (.010, .22, .045, 1), (.050, .62, .16, 1), None, .16, scale=3); jet = M("jet", color=(.004, .006, .005, 1), rough=.07, coat=1, coatr=.02)
gem = M("gem", color=(.004, .50, .13, 1), trans=.45, ior=1.6, rough=.02, coat=1, coatr=.01, emit=(0, .34, .08, 1), es=.55)
onyx = W.marble("onyx", .035, 1.1, (.80, .56, .22, 1), (.004, .007, .005, 1), True)
def ball(r, loc, mat, sc=(1, 1, 1), seg=28):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc); o = bpy.context.object; o.scale = sc; o.data.materials.append(mat.m); bpy.ops.object.shade_smooth(); return o

# ── a feather: quill, filigree barbs, and an eye cut like the point of a blade ──
def blade(l, w, n=44, foot=0.0):
    """Leaf outline that ends in a sword point, foot at z = foot."""
    prof = lambda t: (math.sin(math.pi * min(1, t / .84) ** .92 * .5) if t < .46 else 1 - max(0, (t - .46) / .54) ** 1.75) ** .92
    a = [(w * prof(i / n), foot + l * i / n) for i in range(n + 1)]; return [(x, z) for x, z in a if x > 1e-4] + [(0, foot + l)] + [(-x, z) for x, z in reversed(a) if 1e-4 < x and z < foot + l - 1e-6] + [(0, foot)]
def feather(L, l, w, barbs=True, beads=True):
    """L: length to the foot of the eye, l and w: the eye."""
    k = l / .8; tube([(0, .02, 0), (0, .01, L * .5), (0, 0, L + .1 * k)], .017 * k ** .5, gold, res=4)
    if barbs:
        n = int((L * .62) / (.036 * k)); q = []
        for i in range(n):
            t = L * .38 + (L * .62 + .02) * i / (n - 1); g = i / (n - 1); b = w * (.55 + .62 * g)
            for sd in (-1, 1): q.append([(0, 0, t), (sd * b * .50, -.012, t + b * .38), (sd * b * .92, -.004, t + b * .95), (sd * b * .98, .012, t + b * 1.5)])
        c = bpy.data.curves.new("barbs", "CURVE"); c.dimensions = "3D"; c.bevel_depth = .0068 * k ** .5; c.bevel_resolution = 1; c.materials.append(fine.m)
        for P in q:
            sp = c.splines.new("NURBS"); sp.points.add(3); sp.order_u = 4; sp.use_endpoint_u = True; sp.resolution_u = 6
            for p, co, r in zip(sp.points, P, (1, 1, .8, .25)): p.co = (*co, 1); p.radius = r
        o = bpy.data.objects.new("barbs", c); bpy.context.collection.objects.link(o)
    def layer(l_, w_, up, y, mat, d, b): solid([(x, z) for x, z in blade(l_, w_, foot=L + up)], [(0, y + d), (0, y), (b, y - b * .7)], mat, 0)
    r = .030 * k; P = [(x, z) for x, z in blade(l, w, foot=L)]
    solid(P, [(0, .02), (0, -.016 * k), (.25 * r, -.046 * k), (.7 * r, -.050 * k), (r, -.022 * k), (r, .0)], gold, 0, (True, False)); solid(P, [(r * .9, .012), (r * .9, -.014 * k), (r * 1.8, -.022 * k)], green, 0)
    layer(l * .62, w * .60, l * .10, -.030 * k, gold, .02, .014 * k); layer(l * .55, w * .52, l * .125, -.048 * k, leafe, .02, .012 * k); layer(l * .40, w * .38, l * .150, -.062 * k, gold, .02, .010 * k); layer(l * .355, w * .325, l * .165, -.074 * k, jet, .02, .010 * k)
    ball(1, (0, -.082 * k, L + l * .30), gem, (w * .235, .050 * k, l * .100), 32); torus = lathe([(1.0, -.12), (1.13, 0), (1.0, .12), (.9, 0), (1.0, -.12)], (0, -.082 * k, L + l * .30), gold, 48); torus.rotation_euler = (math.pi / 2, 0, 0); torus.scale = (w * .245, l * .105, .10 * k)
    if beads:
        O = blade(l, w, 200, L); acc, last = 0, O[0]
        for p in O[1:]:
            acc += math.hypot(p[0] - last[0], p[1] - last[1]); last = p
            if acc > .058 * k: acc = 0; v = Vector((p[0], 0, p[1] - L - l * .42)).normalized() * .026 * k; ball(.0145 * k, (p[0] + v.x, -.012, p[1] + v.z), fine, (1, 1, 1), 12)

HUB = Vector((0, .55, 1.02)); rows = ((29, 2.92, .84, .225, 103, .46), (28, 2.32, .70, .188, 100, .30), (27, 1.79, .58, .150, 97, .15), (24, 1.33, .46, .118, 93, .02), (20, .93, .36, .090, 88, -.10))
for q, (n, L, l, w, span, y) in enumerate(rows):
    c = collect(lambda: feather(L, l, w, q < 4, q < 3), f"f{q}")
    for i in range(n):
        a = math.radians(-span + 2 * span * (i + (.0 if n % 2 else .0)) / (n - 1)); k = (1.0 if (i + q) % 2 == 0 else .955) * (1 + .010 * math.sin(i * 2.3)); drop = 1 - .10 * (abs(a) / math.radians(100)) ** 4
        place(c, tuple(HUB + Vector((0, y - .06 * (i % 2), 0))), (math.radians(-2.5 + q * .8), a, 0), k * drop)

# ── the body: one long curve from the breast to the head, set with overlapping scales ──
PB = [(.10, -.10, .30), (.08, -.42, .72), (.03, -.56, 1.20), (.02, -.50, 1.66), (.07, -.44, 2.04), (.06, -.50, 2.36), (-.05, -.60, 2.58)]
RB = [(0, .22), (.14, .46), (.30, .57), (.46, .42), (.62, .245), (.78, .172), (.92, .150), (1, .150)]
def rad(t):
    for (a, x), (b, y) in zip(RB, RB[1:]):
        if t <= b: u = (t - a) / (b - a); u = u * u * (3 - 2 * u); return x + (y - x) * u
    return RB[-1][1]
def frame(t):
    p = crom(PB, t); d = (crom(PB, min(1, t + .004)) - crom(PB, max(0, t - .004))).normalized(); sx = Vector((1, 0, 0)); sx = (sx - d * sx.dot(d)).normalized(); return p, d, sx, sx.cross(d)
sheet(lambda u, v: (lambda f: f[0] + (f[2] * math.cos(u * math.tau) + f[3] * math.sin(u * math.tau) * .86) * rad(v) * .985)(frame(v)), 97, 160, green, name="body")
def scale_():
    O = blade(1, .46, 26); solid([(x, z) for x, z in O], [(0, .05), (0, 0), (.035, -.045), (.075, -.045), (.10, -.01)], gold, 0, (True, False)); solid(O, [(.085, .03), (.085, -.012), (.22, -.055), (.40, -.075)], SM, 0)
SC = []
for SM in (green, leafe): SC.append(collect(scale_, f"sc{len(SC)}"))
t = .10; row = 0
while t < .955:
    p, d, sx, sy = frame(t); r = rad(t); size = .085 + .30 * r ** 1.12; n = max(9, round(math.tau * r * .94 / (size * .80)))
    for i in range(n):
        a = (i + .5 * (row % 2)) / n * math.tau
        if math.sin(a) > .55: continue   # the back is never seen
        out_ = (sx * math.cos(a) + sy * math.sin(a)).normalized(); pos = p + (sx * math.cos(a) + sy * math.sin(a) * .86) * r; long = (-d + out_ * .20).normalized(); nn = (out_ - long * out_.dot(long)).normalized(); xx = long.cross(-nn).normalized()   # local z = along, local -y = out
        q = Matrix((xx, -nn, long)).transposed().to_quaternion() if False else __import__("mathutils").Matrix((( -nn).cross(long), -nn, long)).transposed().to_quaternion()
        place(SC[1 if t > .60 and row % 3 == 0 else 0], tuple(pos + d * size * .5), q, size)
    t += size * .40 / 2.75; row += 1

# ── head, beak, crest ─────────────────────────────────────
HD = Vector((-.10, -.63, 2.665)); ball(.172, HD, green, (1.12, .92, .96), 48)
def horn(P, r, mat, n=40, flat=.8):
    Q = [crom(P, i / n) for i in range(n + 1)]; return tube([tuple(p) for p in Q], r, mat, res=10, taper=lambda u: max(.02, (1 - u) ** .72))
horn([HD + Vector(v) for v in ((-.10, -.02, .025), (-.23, -.03, .020), (-.36, -.04, -.025), (-.43, -.045, -.100))], .068, gold); horn([HD + Vector(v) for v in ((-.10, -.02, -.030), (-.21, -.03, -.045), (-.30, -.035, -.075), (-.345, -.04, -.105))], .050, gold)
ring = lathe([(.150, -.03), (.176, 0), (.150, .03), (.13, 0), (.150, -.03)], tuple(HD + Vector((-.085, 0, 0))), gold, 64); ring.rotation_euler = (0, math.pi / 2, 0)
for w_, h_, m, y in ((.092, .062, gold, -.150), (.070, .044, jet, -.160)): ball(1, tuple(HD + Vector((-.015, y, .030))), m, (w_, .022, h_), 32)
ball(.030, tuple(HD + Vector((-.018, -.182, .032))), gem, (1, .6, 1), 24)
horn([HD + Vector(v) for v in ((.05, -.150, .025), (.13, -.140, .015), (.21, -.10, -.04))], .020, gold)
for i in range(9):
    a = math.radians(-46 + 92 * i / 8 + 8); L = .40 + .10 * math.sin(math.pi * i / 8); b = HD + Vector((.02 + math.sin(a) * .06, .0, .140)); e = b + Vector((math.sin(a) * L, .01 * (i % 2), math.cos(a) * L)); m_ = (b + e) * .5 + Vector((.03, 0, .0)); tube([tuple(crom([b, m_, e], j / 10)) for j in range(11)], .0085, gold, res=4)
    q = solid([(x, z) for x, z in blade(.17, .050, 24)], [(0, .012), (0, -.008), (.010, -.020), (.017, -.010)], gold, 0); q.location = e; q.rotation_euler = (0, a, 0); q = ball(1, tuple(e + Vector((math.sin(a) * .070, -.014, math.cos(a) * .070))), gem, (.024, .016, .045), 20); q.rotation_euler = (0, a, 0)
# collar of gold and stones
for t_, k_ in ((.655, 1.10), (.700, 1.10)):
    p, d, sx, sy = frame(t_); r = rad(t_) * k_; tube([tuple(p + (sx * math.cos(a) + sy * math.sin(a) * .88) * r) for a in [i / 96 * math.tau for i in range(96)]], .018, gold, cyclic=True, res=8)
p, d, sx, sy = frame(.678); r = rad(.678) * 1.13
for i in range(15): a = -math.pi + math.pi * i / 14; q = ball(1, tuple(p + (sx * math.cos(a) + sy * math.sin(a) * .88) * r), gem if i % 2 == 0 else fine, (.034, .034, .036) if i % 2 == 0 else (.017,) * 3, 20)
q = solid([(x, -z) for x, z in blade(.34, .10, 40)], [(0, .02), (0, -.01), (.010, -.030), (.022, -.018)], gold, 0); q.location = p + sy * -r * .97 + Vector((0, -.02, -.05)); q.rotation_euler = (math.radians(14), 0, 0); q2 = ball(1, tuple(Vector(q.location) + Vector((0, -.030, -.135))), gem, (.056, .036, .098), 32); q2.rotation_euler = q.rotation_euler

# ── the wings: folded blades of gold and enamel ───────────
def wing_blade(): O = blade(1, .105, 60); solid(O, [(0, .03), (0, 0), (.016, -.030), (.030, -.030), (.040, -.012)], gold, 0, (True, False)); solid(O, [(.034, .02), (.034, -.012), (.085, -.030)], green, 0)
wb = collect(wing_blade, "wb")
for sd in (-1, 1):
    for i in range(9):
        u = i / 8; root = Vector((sd * (.50 - .06 * u), -.52 + .16 * u, 1.50 - .34 * u)); a = math.radians(180 - sd * (4 + 40 * (1 - u) ** 1.0)); place(wb, tuple(root + Vector((0, -.020 * (8 - i), 0))), (math.radians(4), a, sd * .32), (1.0, 1.0, .74 + .34 * math.sin(math.pi * (.25 + .6 * u))))
    for i in range(7): u = i / 6; place(SC[0], (sd * (.55 - .10 * u), -.66 + .10 * u, 1.62 - .36 * u), (0, math.radians(180 - sd * (18 + 14 * (1 - u))), sd * .35), .26)

# ── what it stands on: a black lotus with gold edges ──────
lathe([(0, .30), (.80, .30), (.86, .27), (.86, .22), (.98, .20), (1.04, .16), (1.04, .10), (1.20, .08), (1.24, .04), (1.24, 0)], (.05, -.10, 0), onyx, 192)
for r, z in ((.865, .245), (1.045, .13), (1.245, .03)): lathe([(r - .02, -.016), (r + .008, -.012), (r + .012, 0), (r + .008, .012), (r - .02, .016)], (.05, -.10, z), gold, 192)
pet = collect(lambda: scale_(), "pet")
for ring_, (n, r, z, tl, k) in enumerate(((16, .52, .28, 58, .52), (16, .40, .30, 34, .56))):
    for i in range(n): a = (i + .5 * ring_) / n * math.tau; place(pet, (.05 + math.sin(a) * r, -.10 - math.cos(a) * r, z), (math.radians(tl), 0, a), k)

# ── ground and light ─────────────────────────────────────
fl = M("floor", color=(.0022, .0060, .0038, 1), rough=.16, coat=.5, coatr=.08); box((60, 40, .1), (0, 0, -.05), fl, 0)
bk = M("back", rough=1, spec=0, color=(0, 0, 0, 1)); co = bk.co("Object"); d_ = bk.n("VectorMath", 1, {"operation": "LENGTH"}, i0=bk.n("VectorMath", 0, {"operation": "MULTIPLY"}, i0=co, i1=(.80, 0, 1.0))); bk.set(emit=bk.ramp(bk.rng(d_, 0, 5.4, 0, 1), [(0, (.004, .125, .040, 1)), (.45, (.0015, .040, .014, 1)), (1, (.0004, .0032, .0014, 1))]), es=1); box((60, .1, 30), (0, 5.5, 2.2), bk, 0)
world((.10, .14, .12, 1), .10); F = (0, 0, 2.0); dark((0, -18, 5), F, 60, 30, (.004, .008, .006, 1))
reflector((-6.5, -7.0, 6.0), F, 4.5, 7, 7.5, (1, .90, .72, 1), 0, (-.2, .9)); reflector((6.8, -6.5, 4.5), F, 2.2, 8, 6.0, (.92, 1, .94, 1), 0, (-.4, .2)); reflector((0, -9, 9), F, 9, 3, 4.5, (1, .93, .80, 1), math.pi / 2, (-.1, .9)); reflector((0, -9, -.4), F, 8, 1.2, 1.6, (1, .80, .5, 1))
for q in (area((-5.5, -7.0, 7.0), (0, 0, 2.2), 2.6, 900, (1, .91, .76)), area((5.5, -6.0, 4.0), (0, 0, 2.0), 2.0, 260, (.86, 1, .92)), area((-5.0, 3.5, 5.0), (0, .4, 2.4), 1.4, 420, (1, .84, .55)), area((5.0, 3.5, 5.0), (0, .4, 2.4), 1.4, 420, (.70, 1, .80)), area((-.8, -4.5, 3.8), (0, -.5, 1.9), .7, 80, (1, .95, .86))): q.visible_glossy = False
camera((0, -14, 2.55), (0, 0, 2.36), 36 * 14 / 8.35, fstop=2.0, focus=(0, -.3, 2.2)); render(out)
