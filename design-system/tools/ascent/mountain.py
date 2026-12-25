"""The Ascent: one mountain, four homes. blender -b -P mountain.py -- <out.png> <path.json> <w> <h> <spp> [cloud]
Also writes where the path runs in the picture (0-1), so the page can place the player on it."""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from bpy_extras.object_utils import world_to_camera_view as proj
import worlds as W
sys.path.insert(0, os.path.join(HERE, "realms")); import kit, hero as H, halls as HL, time
T0 = time.time(); tick = lambda n: print(f"T {time.time() - T0:6.1f}s {n}", flush=True)
_ICO = {}
def _rock(loc, size, mat, seed, squash=.7, sub=4):
    """Same stone as worlds.rock, built from numbers so a full scene stays quick."""
    o = kit.round_ball("ico", sub, 1, loc); off = Vector((seed * 3.1, seed * 1.7, seed))
    for v in o.data.vertices: d = v.co.normalized(); n = noise.fractal(d * 1.1 + off, .9, 2.1, 7) * .42; cell = noise.voronoi(d * 2.2 + off)[0][0]; k = 1 + n + cell * .22; v.co = Vector((d.x * k, d.y * k, d.z * k * squash)) * size
    o.data.materials.append(mat.m); return o
W.rock = _rock
out, pj, w, h, spp, *rest = sys.argv[sys.argv.index("--") + 1:]; w, h = int(w), int(h); R = random.Random(5)
# Path: Challenger's trailhead, the forge, the gate, the court. Three legs with switchbacks between.
STOPS = [Vector((-20.5, -2.0, .6)), Vector((-9.4, .6, 2.2)), Vector((4.2, 3.4, 5.9)), Vector((16.4, 7.0, 10.2))]
LEGS = [[(-18, -3.4, .8), (-15.4, -2.2, 1.1), (-13.2, -2.8, 1.5), (-11.2, -1.0, 1.9)], [(-7.0, -.8, 2.6), (-4.2, -2.0, 3.0), (-1.8, -.2, 3.7), (-1.0, 1.6, 4.4), (1.0, .9, 5.0), (2.8, 2.0, 5.5)], [(6.6, 2.2, 6.4), (9.2, 1.2, 7.0), (11.4, 2.8, 7.8), (11.2, 4.8, 8.6), (13.2, 4.6, 9.2), (15.0, 5.6, 9.8)]]
def spline(P, n):
    o = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(n): t = k / n; o.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return o + [P[-1]]
legs = [spline([STOPS[i], *[Vector(p) for p in LEGS[i]], STOPS[i + 1]], 22) for i in range(3)]; path = [p for l in legs for p in l]
from mathutils import kdtree
kd = kdtree.KDTree(len(path)); [kd.insert(Vector((p.x, p.y, 0)), i) for i, p in enumerate(path)]; kd.balance()
import numpy as np
PX, PY, PZ = (np.array([getattr(p, k) for p in path[::2]]) for k in "xyz")
PADS = [(-17.4, 1.5, 2.3, 1.75), (-9.4, 2.6, 2.6, 2.12), (4.5, 6.3, 2.5, 6.0), (16.4, 8.9, 3.2, 10.1)]
def height(x, y):
    h = land(x, y)
    for a, b, r, z in PADS: d = math.hypot(x - a, (y - b) * 1.15); t = min(1, max(0, (r + 1.7 - d) / 1.7)); h += (z - h) * t * t * (3 - 2 * t)
    return h
def land(x, y):
    """The mountain keeps the path as a ledge, falls away towards us and climbs behind it."""
    dx, dy = x - PX, y - PY; d2 = dx * dx + dy * dy; w = 1 / (d2 + .12) ** 2.2; sw = w.sum(); pz = float((w * PZ).sum() / sw); side = float((w * dy).sum() / sw); d = math.sqrt(float(d2.min()))
    ds = min(math.hypot(x - s.x, y - s.y - 1.0) for s in STOPS[1:]); d = min(d, max(0, ds - 1.5)); o = max(0, d - .75); rough = min(1, o / 2.6); k = math.tanh(side * .8)
    n = noise.ridged_multi_fractal(Vector((x * .085 + 4, y * .10, 2)), .95, 2.1, 9, 1, 2); f = noise.fractal(Vector((x * .5, y * .5, 7)), 1, 2.1, 7)
    up = max(0, k) * 5.2 * (1 - math.exp(-o / 6.5)) * (.35 + .65 * min(1, max(0, (x + 14) / 26))); down = min(0, k) * o * .62; back = -max(0, y - 13) * .8
    return pz - .06 + up + down + back + (n - 1.0) * 1.9 * rough * (.5 + .5 * min(1, o / 6)) + f * .42 * rough
if __name__ == "__main__":
    s = reset(w, h, int(spp), exposure=.06, look="AgX - High Contrast"); wd = s.world; nt = wd.node_tree; bg = nt.nodes["Background"]; q = M.__new__(M); q.m, q.nt, q.b = wd, nt, None
    g = q.n("TexCoord", "Generated"); d = q.n("SeparateXYZ", 2, None, i0=g); sky = q.ramp(q.rng(d, -.05, .5, 0, 1), [(0, (1.10, .62, .22, 1)), (.24, (1.05, .72, .34, 1)), (.44, (.74, .76, .50, 1)), (.68, (.62, .66, .46, 1)), (1, (.66, .60, .42, 1))]); cl = q.rng(q.noise(3.0, 12, .62, .3, q.n("Mapping", 0, None, Vector=g, Scale=(1, 1, 3))), .52, .72, 0, .8)
    dx = q.n("SeparateXYZ", 0, None, i0=g); nightf = q.math("MULTIPLY", q.rng(dx, 5, 6, 0, 1), q.rng(d, .0, .16, 0, 1), True); vs = q.n("TexVoronoi", 0, None, Vector=g, Scale=230.0); star = q.math("MULTIPLY", q.rng(vs, 0, .09, 1, 0), q.rng(q.noise(40, 2, .5, 0, g), .5, .62, 0, 1), True); night = q.mix(star, q.ramp(q.rng(d, 0, .4, 0, 1), [(0, (.30, .33, .24, 1)), (.35, (.045, .10, .075, 1)), (1, (.006, .022, .016, 1))]), (6, 5.4, 3.8, 1))
    nt.links.new(q.mix(nightf, q.mix(cl, sky, (1.25, .98, .62, 1)), night), bg.inputs[0]); bg.inputs[1].default_value = .8; sun((.72, .42, -.55), 6.4, (1, .80, .50), .7)
    rk = M("rock"); co = rk.co("Object"); up = rk.n("SeparateXYZ", 2, None, i0=rk.n("NewGeometry", "Normal")); z = rk.n("SeparateXYZ", 2, None, i0=co); n1 = rk.noise(.6, 12, .68, .4, co); n2 = rk.noise(4, 10, .7, 0, co); st = rk.n("TexNoise", 0, None, Vector=rk.scaled((.5, .5, 2.6)), Scale=1.0, Detail=9, Roughness=.62, Distortion=.8)
    c = rk.mix(rk.math("ADD", rk.math("MULTIPLY", n1, .6), rk.math("MULTIPLY", st, .4)), (.045, .046, .042, 1), (.26, .25, .22, 1)); e = rk.edge(.02, .49, .56); c = rk.mix(rk.math("MULTIPLY", e, .4), c, (.42, .40, .36, 1))
    gr = rk.math("MULTIPLY", rk.rng(up, .52, .78, 0, 1), rk.rng(rk.math("ADD", z, rk.math("MULTIPLY", n1, 5)), 7, 11, 1, 0), True); c = rk.mix(gr, c, rk.mix(n2, (.035, .070, .012, 1), (.16, .20, .040, 1))); sn = rk.math("MULTIPLY", rk.rng(up, .5, .72, 0, 1), rk.rng(rk.math("ADD", z, rk.math("MULTIPLY", n1, 6)), 12.2, 15.5, 0, 1), True); c = rk.mix(sn, c, (.86, .88, .90, 1))
    X = rk.math("ADD", rk.n("SeparateXYZ", 0, None, i0=co), rk.math("MULTIPLY", rk.math("SUBTRACT", rk.noise(.35, 5, .6, 0, co), .5), 9)); moor = rk.rng(X, -15.6, -13.6, 1, 0); fz = rk.math("MULTIPLY", rk.rng(X, -13.6, -11.6, 0, .82), rk.rng(X, -7.6, -5.2, 1, 0)); crown = rk.rng(X, 10.6, 13.2, 0, 1)
    c = rk.mix(rk.math("MULTIPLY", moor, rk.rng(up, .45, .7, .25, 1)), c, rk.mix(n2, (.075, .095, .022, 1), (.30, .27, .085, 1))); c = rk.mix(fz, c, rk.mix(rk.math("ADD", rk.math("MULTIPLY", n1, .5), rk.math("MULTIPLY", n2, .5)), (.020, .020, .021, 1), (.115, .108, .10, 1))); c = rk.mix(crown, c, rk.mix(rk.rng(n2, .35, .7, 0, 1), (.21, .185, .14, 1), (.56, .50, .40, 1)))
    rk.set(color=c, rough=rk.math("SUBTRACT", .92, rk.math("MULTIPLY", sn, .4))); rk.bump(rk.math("ADD", rk.math("ADD", n1, rk.math("MULTIPLY", n2, .5)), rk.math("MULTIPLY", st, .3)), .9, .22)
    W.terrain(-34, 34, -13, 26, 760, 440, height, rk)
    stn = W.stone("st", (.20, .20, .18, 1), (.46, .45, .40, 1), 3, (.5, .9), .5); basalt = W.stone("ba", (.05, .052, .055, 1), (.13, .13, .135, 1), 3, (.5, .9), .5); gold = metal("gold", F_GOLD, .2, .4, 4); lac = W.lacquer("lac", (.006, .125, .035, 1)); mb = W.marble("mb", .15, .8); glow = M("glow", color=(1, .5, .15, 1), emit=(1, .40, .09, 1), es=16); lamp = M("glow2", color=(1, .6, .3, 1), emit=(1, .52, .18, 1), es=26); roof = W.stone("rf", (.02, .045, .03, 1), (.06, .11, .075, 1), 4, (.35, .7), .3); steel = metal("steel", F_STEEL, .22, .4, 4)
    gem = M("gem", color=(.004, .30, .085, 1), rough=.05, coat=1.0, coatr=.02, spec=.8); blade_m = metal("bladem", F_STEEL, .14, .2, 5); iron_m = metal("ironm", (.30, .30, .30, 1), .35, .7, 5); wood = M("wood", color=(.09, .045, .02, 1), rough=.7)
    kit.MATS.update(basalt=basalt, onyx=basalt, stone=stn, marble=mb, gold=gold, steel=steel, iron=iron_m, blade=blade_m, lacquer=lac, enamel=lac, tile=roof, gem=gem, wood=wood, green=gem, jade=lac)
    tick("materials")
    for tr, mn in ((5, True), (3, False)): HL.tower(0, 0, -400, 1, tr, mn)
    tick("towers")
    # steps laid along the path
    L = 0
    for a, b in zip(path, path[1:]):
        seg = (b - a); L += seg.length
        if L > .26:
            L = 0; an = math.atan2(seg.y, seg.x); box((.24, .92 * R.uniform(.92, 1.08), .16), (a.x, a.y, a.z + .05), stn, .02, (0, 0, an + R.uniform(-.03, .03)), 2)
    for i in range(6, len(path) - 4, 11):
        a, b = path[i], path[i + 1]; t = (b - a).normalized(); sd = Vector((t.y, -t.x, 0)) * .66 * (1 if t.x > 0 else -1); p = a + sd; box((.13, .13, .42), (p.x, p.y, p.z + .2), stn, .02); box((.17, .17, .16), (p.x, p.y, p.z + .49), lamp, .02); box((.27, .27, .07), (p.x, p.y, p.z + .61), stn, .03); point((p.x, p.y - .12, p.z + .5), 7, (1, .55, .2), .06)
    tick("terrain+steps")
    # the forge: a hall of basalt columns round a burning wheel, as in the world behind it
    x, y, z0 = -9.4, 3.0, 2.1; RF = random.Random(11); SR, SZ = 1.42, z0 + 2.15; rr = .27; dx, dy = rr * 1.5, rr * math.sqrt(3); V, F = [], []
    for i in range(-9, 10):
        for j in range(7):
            cx, cy = x + i * dx, y + (j + .5 * (abs(i) % 2)) * dy; top = z0 + 5.5 - .036 * i * i - .10 * j + RF.uniform(-.42, .30) - (1.5 if abs(i) > 7 else 0); q = SR + .10 + j * .16; hh = math.sqrt(max(0, q * q - (cx - x) ** 2))
            if j < 3 and abs(cx - x) < q: HL.hexcol(V, F, cx, cy, z0 - 1.2, SZ - hh - RF.uniform(0, .10), rr, RF); HL.hexcol(V, F, cx, cy, SZ + hh + RF.uniform(0, .10), top, rr, RF, True); HL.hexcol(V, F, cx, cy + .02, top - .5, top, rr, RF)
            else: HL.hexcol(V, F, cx, cy, z0 - 1.2, top, rr, RF)
    for sd in (-1, 1):
        for k in range(17): a = k * .19; HL.hexcol(V, F, x + sd * (3.95 + .75 * math.sin(a * 2.1) + RF.uniform(-.2, .2)), y - .3 - k * .13 + RF.uniform(-.2, .2), z0 - 1.4, z0 + 2.3 - k * .13 + RF.uniform(-.3, .3), rr * RF.uniform(.75, 1.05), RF)
    HL.columns(V, F, "basalt")
    bz = M("glow_blaze", rough=.6); bg2 = bz.noise(1.3, 7, .60, 2.6); bz.set(color=(.02, .01, .008, 1), emit=bz.ramp(bg2, [(.32, (.34, .020, .0005, 1)), (.50, (1, .142, .002, 1)), (.70, (1, .37, .020, 1))]), es=.98)
    lathe([(0, 0), (SR + .1, 0), (SR + .1, .05), (0, .05)], (x, y + .20, SZ), bz, 96).rotation_euler = (math.pi / 2, 0, 0)
    H.ring(SR, .085, (x, y - .44, SZ), "gold", a=128, b=12); H.ring(SR + .17, .035, (x, y - .42, SZ), "steel", a=128, b=8); W.glyph("vortex", 2 * SR - .34, (x, y - .44, SZ), M("mark", color=(.018, .019, .022, 1), metal=.6, rough=.38), .12)
    for k in range(24): a = k / 24 * math.tau; L2 = .34 if k % 2 else .54; c0, s0 = math.cos(a), math.sin(a); r1 = SR + .05; prism([(c0 * r1 - s0 * .055, s0 * r1 + c0 * .055), (c0 * r1 + s0 * .055, s0 * r1 - c0 * .055), (c0 * (r1 + L2), s0 * (r1 + L2))], .05, (x, y - .44, SZ), gold, .006, 1)
    for k, (r3, zz) in enumerate(((2.5, .10), (2.15, .24), (1.8, .38))): lathe([(0, zz), (r3 - .02, zz), (r3, zz - .02), (r3, zz - .5), (0, zz - .5)], (x, y - 1.3, z0), basalt, 6); lathe([(r3 - .09, zz + .004), (r3 - .09, zz + .016), (r3 - .05, zz + .016), (r3 - .05, zz + .004)], (x, y - 1.3, z0), gold, 6, False)
    prism([(-.62, .40), (-.24, .30), (-.17, .18), (-.30, 0), (.30, 0), (.17, .18), (.26, .30), (.36, .42), (-.24, .42)], .30, (x, y - 1.5, z0 + .38), iron_m, .02)
    for sd in (-1, 1): lathe([(0, 0), (.16, 0), (.12, .5), (.30, .72), (.33, .84), (0, .80)], (x + sd * 1.75, y - 1.9, z0 + .05), basalt, 6, False); lathe([(0, 0), (.24, .02), (.12, .22), (0, .42)], (x + sd * 1.75, y - 1.9, z0 + .86), glow, 12); point((x + sd * 1.75, y - 2.2, z0 + 1.3), 26, (1, .46, .14), .12)
    point((x, y - 1.5, SZ), 90, (1, .34, .07), .6); point((x, y - 2.6, z0 + 1.2), 40, (1, .50, .18), .3)
    tick("forge")
    # the Cloud Gate: the pagoda inside its great ring, with a small gate on the path
    x, y, z0 = 4.5, 6.3, 6.0
    for r3, h3, zb in ((2.5, .34, -.1), (2.05, .34, .22)): lathe([(0, 0), (r3, 0), (r3, h3), (0, h3)], (x, y, z0 + zb), stn, 8, False); lathe([(r3 - .04, h3), (r3 + .05, h3), (r3 + .05, h3 + .05), (r3 - .04, h3 + .05)], (x, y, z0 + zb), gold, 8, False)
    HL.tower(x, y, z0 + .55, 1.42, 5, True)
    RZ, RR = z0 + 4.3, 4.35; H.ring(RR, .13, (x, y + 1.9, RZ), "gold", a=160, b=12); H.ring(RR - .30, .045, (x, y + 1.9, RZ), "gold", a=160, b=8); H.ring(RR - .15, .085, (x, y + 1.95, RZ), "lacquer", a=160, b=8)
    for k in range(48): a = k / 48 * math.tau; box((.05, .14, .32), (x + math.cos(a) * (RR - .15), y + 1.86, RZ + math.sin(a) * (RR - .15)), gold, .004, (0, math.pi / 2 - a, 0), 1)
    for a in (math.pi / 2, math.pi, 0):
        for w2, l2, mt, yy in ((.30, 1.35, gold, 1.9), (.19, 1.05, lac, 1.82)): c0, s0 = math.cos(a), math.sin(a); P2 = [(-.35, 0), (0, w2), (l2, 0), (0, -w2)]; prism([(c0 * (RR + u) - s0 * v2, s0 * (RR + u) + c0 * v2) for u, v2 in P2], .10, (x, y + yy, RZ), mt, .012, 2)
    def torii(x, y, z0, k):
        for sx in (-1.3, 1.3): box((.5 * k, .5 * k, .34 * k), (x + sx * k, y, z0 + .12 * k), stn, .02); lathe([(0, 0), (.19 * k, 0), (.165 * k, 2.7 * k), (0, 2.7 * k)], (x + sx * k, y, z0 + .2 * k), lac, 24); [lathe([(.18 * k, 0), (.21 * k, .02), (.21 * k, .12 * k), (.18 * k, .14 * k)], (x + sx * k, y, z0 + q2 * k), gold, 24) for q2 in (.5, 2.3)]
        for zz, LL in ((2.15, 3.2), (2.8, 3.9)): box((LL * k, .22 * k, .22 * k), (x, y, z0 + zz * k), lac, .015); [box((.16 * k, .26 * k, .26 * k), (x + sd * LL * k / 2, y, z0 + zz * k), gold, .015) for sd in (-1, 1)]
        for sd in (-1, 1):
            for q2 in range(26): xx = -2.35 + q2 * 4.7 / 25; lift = .34 * (abs(xx) / 2.35) ** 2.6; tube([(x + xx * k, y + sd * 1.15 * t * k, z0 + (3.1 + .62 * (1 - t) ** 1.25 + lift * (.2 + .8 * t)) * k) for t in (0, .25, .5, .75, 1)], .1 * k, roof, res=2)
        tube([(x + (-2.5 + 5 * q2 / 16) * k, y, z0 + (3.8 + .34 * (abs(-2.5 + 5 * q2 / 16) / 2.35) ** 2.6 * .3) * k) for q2 in range(17)], .11 * k, gold, res=4)
    torii(4.35, 3.95, 5.95, .52); point((x, y - 2.4, z0 + 2.4), 60, (1, .74, .40), .3)
    for sd in (-1, 1): HL.tower(x + sd * 3.0, y + .7, z0 + .02, .52, 3)
    tick("gate")
    # the Crown Court: a domed temple standing inside a giant crown
    x, y, z0 = 16.4, 8.9, 10.05; zt = z0 + .92
    for r3, zz in ((2.45, 0), (2.15, .15), (1.9, .30)): lathe([(0, zz), (r3 - .02, zz), (r3, zz - .02), (r3, zz - .5), (0, zz - .5)], (x, y, zt), mb, 96)
    for k in range(9): box((1.7 - k * .03, .30, .16), (x, y - 3.5 + k * .20, z0 + .02 + k * .115), mb, .012)
    for k in range(10):
        a = k / 10 * math.tau + .31; cx, cy = x + math.cos(a) * 1.55, y + math.sin(a) * 1.55; lathe([(0, 0), (.2, 0), (.2, .08), (.15, .12), (.125, 2.0), (0, 2.0)], (cx, cy, zt + .30), mb, 24); lathe([(.125, 0), (.15, .04), (.2, .2), (.21, .24), (0, .24)], (cx, cy, zt + 2.28), gold, 24)
    zr = zt + 2.52; lathe([(1.3, 0), (1.78, 0), (1.8, .06), (1.8, .26), (1.86, .3), (1.86, .38), (1.3, .38)], (x, y, zr), mb, 128); lathe([(1.8, 0), (1.84, .02), (1.84, .07), (1.8, .09)], (x, y, zr + .08), gold, 128); lathe([(1.6 * math.cos(t / 20 * math.pi / 2), 1.25 * math.sin(t / 20 * math.pi / 2)) for t in range(21)], (x, y, zr + .38), gold, 96); lathe([(0, .0), (.12, .02), (.05, .2), (.12, .34), (0, .95)], (x, y, zr + 1.6), gold, 32); point((x, y - .3, zt + 1.7), 200, (1, .72, .34), .3)
    kc = .150; crown = bpy.data.objects.new("crown", None); bpy.context.collection.objects.link(crown); crown.location = (x, y, zt + .02); crown.scale = (kc,) * 3
    for o in HL.great_crown((0, 0), 21.0, 0.0): o.parent = crown
    tick("court")
    # Challenger: a ring of old stones round a sword in the rock, with light falling on it
    cx, cy, cz = -17.4, 1.5, 1.75; RS = random.Random(21); old2 = W.stone("old2", (.10, .10, .085, 1), (.31, .29, .23, 1), 1.6, (.6, .95), .7, moss=(.07, .085, .02, 1))
    for r3, zz in ((1.75, .10), (1.35, .24), (.98, .38)): lathe([(0, zz), (r3 - .03, zz), (r3, zz - .03), (r3, zz - .6), (0, zz - .6)], (cx, cy, cz), old2, 14, False)
    for k in range(9):
        a = k / 9 * math.tau + .16; hh = RS.uniform(.75, 1.25) * (1.35 if math.sin(a) > .2 else .62); o = W.rock((0, 0, 0), 1, old2, k + 80, 1.0, 4); o.scale = (.34 * RS.uniform(.85, 1.15), .24, hh); o.location = (cx + math.cos(a) * 2.45, cy + math.sin(a) * 1.95, cz + hh * .72); o.rotation_euler = (RS.uniform(-.08, .08), RS.uniform(-.10, .10), a)
    for k in range(13): a = RS.uniform(0, 6.28); d3 = RS.uniform(.15, .62); W.rock((cx + math.cos(a) * d3, cy + math.sin(a) * d3, cz + .40 + (.62 - d3) * .45), RS.uniform(.20, .32), old2, k + 40, .8, 3)
    W.card((cx, cy + .3, cz + 8.4), (1.5, 13), (math.pi / 2, 0, 0), (1, .74, .30, 1), .42, .3, (.5, .22), (.05, .5), 3, "add"); W.card((cx, cy + .25, cz + 9.0), (.40, 10), (math.pi / 2, 0, 0), (1, .84, .46, 1), .85, .3, (.5, .25), (.05, .5), 5, "add"); point((cx - 1.6, cy - 3.0, cz + 5.4), 110, (1, .80, .44), .5)
    for sd in (-1, 1):  # two lamps where the climb begins
        lx, ly = -20.2 + sd * .62, -2.4 + sd * .1; lz = height(lx, ly); lathe([(0, 0), (.20, 0), (.18, .08), (.09, .12), (.08, .62), (.20, .70), (.20, .75), (0, .75)], (lx, ly, lz), old2, 6, False); box((.20, .20, .22), (lx, ly, lz + .86), lamp, .02); lathe([(0, .30), (.05, .26), (.32, .02), (.32, -.02), (0, -.02)], (lx, ly, lz + .99), old2, 6, False); point((lx, ly - .2, lz + .9), 12, (1, .58, .22), .06)
    tick("shrine")
    nd = M("needle", rough=.7); nd.set(color=nd.mix(nd.n("ObjectInfo", "Random"), (.035, .095, .030, 1), (.12, .21, .055, 1))); silver = M("silver", rough=.8); silver.set(color=(.10, .13, .045, 1)); burnt = M("burnt", color=(.008, .007, .006, 1), rough=.9); ms = [W.pine(nd, nd, 1, k, 15, .45) for k in (1, 2, 3, 4)]; cnt = 0
    for _ in range(9000):
        x, y = R.uniform(-30, 27), R.uniform(-12, 16); _, i, d = kd.find(Vector((x, y, 0))); zc = height(x, y); slope = abs(height(x + .4, y) - zc) + abs(height(x, y + .4) - zc)
        if d < 1.15 or slope > .62 or zc > 9.6 - R.uniform(0, 3.5) or min(math.hypot(x - a2, y - b2) - r2 for a2, b2, r2, _ in PADS) < 1.0 or -21 < x < -13.6 and y < 2.5 or noise.noise(Vector((x * .22, y * .22, 1))) < .06: continue
        zone = 0 if x < -14.2 else 1 if x < -3.6 else 2 if x < 11 else 3
        if R.random() > (.30, .55, 1, .30)[zone]: continue
        front = y < path[i].y
        if front and d < 2.7 and R.random() < .93: continue
        hh = R.uniform(.7, 1.25) if front and d < 2.6 else R.uniform(1.0, 2.1); o = bpy.data.objects.new("p", R.choice(ms)); bpy.context.collection.objects.link(o); o.location = (x, y, zc - .08); o.material_slots[0].link = "OBJECT"; o.material_slots[0].material = (silver if zone == 0 else nd).m; o.scale = (hh, hh, hh * R.uniform(.95, 1.25)); o.rotation_euler = (0, 0, R.uniform(0, 6)); cnt += 1
    print("PINES", cnt)
    tick("trees")
    # Challenger: a field of blades left in the ground, with three giants
    iron = metal("iron", (.36, .36, .35, 1), .38, .8, 5); old = W.stone("old", (.12, .125, .115, 1), (.36, .36, .32, 1), 1.4, (.6, .95), .6, moss=(.05, .06, .025, 1))
    def blade(k, loc, rot, mt, L=1.0, big=False):
        if big:
            G = [(-.02, -.10), (.02, -.10), (.075, -.075), (.15, -.06), (.215, .0), (.20, .045), (.15, -.005), (.085, .02), (0, .035), (-.085, .02), (-.15, -.005), (-.20, .045), (-.215, .0), (-.15, -.06), (-.075, -.075)]
            parts = [prism([(-.105, 0), (.105, 0), (.088, .5), (.095, .78 * L), (0, .98 * L), (-.095, .78 * L), (-.088, .5)], .055, (0, 0, 0), mt, .014, 2), prism([(-.02, .06), (.02, .06), (.012, .72), (-.012, .72)], .075, (0, 0, 0), mt, .006, 1), prism(G, .09, (0, 0, 0), mt, .012, 2), lathe([(0, -.36), (.030, -.35), (.036, -.24), (.028, -.13), (.034, -.08), (0, -.08)], (0, 0, 0), mt, 20), lathe([(0, -.05), (.05, -.035), (.066, 0), (.05, .035), (0, .05)], (0, 0, -.39), mt, 20)]
            e = bpy.data.objects.new("bl", None); bpy.context.collection.objects.link(e)
            for o in parts: o.parent = e
            e.location = loc; e.rotation_euler = (math.pi + rot[0], rot[1], rot[2]); e.scale = (k,) * 3; return
        o1 = prism([(-.055, 0), (.055, 0), (.048, .78 * L), (0, .92 * L), (-.048, .78 * L)], .03, (0, 0, 0), mt, .006, 1); o2 = box((.30, .05, .045), (0, 0, -.02), mt, .008, seg=1); o3 = box((.045, .045, .24), (0, 0, -.15), mt, .008, seg=1); e = bpy.data.objects.new("bl", None); bpy.context.collection.objects.link(e)
        for o in (o1, o2, o3): o.parent = e
        e.location = loc; e.rotation_euler = (math.pi + rot[0], rot[1], rot[2]); e.scale = (k,) * 3
    G3 = [(-.02, -.10), (.02, -.10), (.075, -.075), (.15, -.06), (.215, .0), (.20, .045), (.15, -.005), (.085, .02), (0, .035), (-.085, .02), (-.15, -.005), (-.20, .045), (-.215, .0), (-.15, -.06), (-.075, -.075)]
    hero = [prism([(-.085, 0), (.085, 0), (.070, .72), (0, .98), (-.070, .72)], .040, (0, 0, 0), blade_m, .010, 2), prism([(-.016, .05), (.016, .05), (.010, .70), (-.010, .70)], .056, (0, 0, 0), gold, .005, 1), prism(G3, .085, (0, 0, 0), gold, .012, 2), lathe([(0, -.34), (.026, -.33), (.031, -.23), (.026, -.13), (.031, -.08), (0, -.08)], (0, 0, 0), wood, 20), lathe([(0, -.05), (.045, -.035), (.060, 0), (.045, .035), (0, .05)], (0, 0, -.37), gold, 20)]
    e = bpy.data.objects.new("hero", None); bpy.context.collection.objects.link(e); e.location = (cx, cy - .05, cz + 4.35); e.rotation_euler = (math.pi, 0, .22); e.scale = (4.1,) * 3
    for o in hero: o.parent = e
    n = 0
    while n < 150:
        x, y = R.uniform(-29, -13.6), R.uniform(-7.5, 4.5); d = kd.find(Vector((x, y, 0)))[2]
        if d < .75 or math.hypot(x - cx, y - cy) < 3.5 or noise.noise(Vector((x * .3, y * .3, 9))) < -.18: continue
        k = R.uniform(.75, 1.15); blade(k, (x, y, height(x, y) + .78 * k), (R.uniform(-.16, .16), R.uniform(-.2, .2), R.uniform(-.7, .7)), iron); n += 1
    for x, y, k, t in ((-23.6, 3.4, 5.6, .20), (-28.0, .2, 4.4, -.16), (-13.6, 7.2, 5.4, -.15)): blade(k, (x, y, height(x, y) + .66 * k), (.10, t, .42), old, 1, True)
    gr1 = M("grass", rough=.8); gr1.set(color=gr1.mix(gr1.n("ObjectInfo", "Random"), (.060, .12, .012, 1), (.34, .31, .050, 1))); TU = []
    for sd4 in range(4):
        RT = random.Random(sd4); v, f = [], []
        for _ in range(26):
            a, d4, hh, ln = RT.uniform(0, 6.28), RT.uniform(0, .17), RT.uniform(.12, .30), RT.uniform(.02, .12); px, py = math.cos(a) * d4, math.sin(a) * d4; q = RT.uniform(0, 6.28); k = len(v); wx, wy = math.cos(q) * .008, math.sin(q) * .008; v += [(px - wx, py - wy, 0), (px + wx, py + wy, 0), (px + math.cos(a) * ln * .4, py + math.sin(a) * ln * .4, hh * .6), (px + math.cos(a) * ln, py + math.sin(a) * ln, hh)]; f += [(k, k + 1, k + 2), (k + 1, k + 3, k + 2)]
        me = bpy.data.meshes.new("tuft"); me.from_pydata(v, [], f); me.update(); me.materials.append(gr1.m); TU.append(me)
    cnt = 0
    for _ in range(110000):
        x, y = R.uniform(-27, 12), R.uniform(-11, 9); d = kd.find(Vector((x, y, 0)))[2]
        if d < .62 or noise.noise(Vector((x * .35, y * .35, 4))) < (-.40 if x < -13 else -.12): continue
        zc = land(x, y) if min(math.hypot(x - a2, y - b2) - r2 for a2, b2, r2, _ in PADS) > 2 else height(x, y)
        if abs(height(x + .25, y) - zc) > .22 or -13 < x < -6 and y > -1 or math.hypot(x - cx, y - cy) < 1.7: continue
        o = bpy.data.objects.new("t", R.choice(TU)); bpy.context.collection.objects.link(o); k = R.uniform(.55, 1.05) * (1.2 if x < -13 else 1); o.location = (x, y, zc - .02); o.scale = (k, k, k * R.uniform(.8, 1.3)); o.rotation_euler = (0, 0, R.uniform(0, 6)); cnt += 1
        if cnt > 34000: break
    print("GRASS", cnt); BO = [W.rock((0, -60, -40), 1, old2, 200 + q, .62, 4).data for q in range(5)]
    for _ in range(300):
        x, y = R.uniform(-27, 24), R.uniform(-11, 8); d = kd.find(Vector((x, y, 0)))[2]
        if d < .9 or min(math.hypot(x - a2, y - b2) - r2 for a2, b2, r2, _ in PADS) < .3: continue
        o = bpy.data.objects.new("b", R.choice(BO)); bpy.context.collection.objects.link(o); k = R.uniform(.07, .24) * (2.0 if R.random() < .08 else 1); o.location = (x, y, height(x, y) - k * .06); o.scale = (k,) * 3; o.rotation_euler = (R.uniform(-.4, .4), R.uniform(-.4, .4), R.uniform(0, 6))
    # a river of water leaves the gate
    def ribbon(P, w0, w1, mt, up=.07):
        v, f = [], []; P = spline([Vector(p) for p in P], 26)
        for i, p in enumerate(P):
            t = (P[min(i + 1, len(P) - 1)] - P[max(0, i - 1)]).normalized(); sd = Vector((t.y, -t.x, 0)).normalized(); w = (w0 + (w1 - w0) * i / len(P)) * (1 + .35 * noise.noise(Vector((i * .16, 3, 1))))
            for q in range(7): u = (q - 3) / 3; e = p + sd * u * w; v.append((e.x, e.y, height(e.x, e.y) + up + .05 * (1 - u * u)))
        for i in range(len(P) - 1):
            for q in range(6): f.append((i * 7 + q, i * 7 + q + 1, i * 7 + q + 8, i * 7 + q + 7))
        me = bpy.data.meshes.new("rib"); me.from_pydata(v, [], f); me.update(); return link(me, "rib", mt)
    tick("swords+grass")
    foam = M("foam", rough=.35); fn = foam.n("TexNoise", 0, None, Vector=foam.scaled((5, 1.1, 1.1)), Scale=1.6, Detail=9, Roughness=.7); foam.set(color=foam.mix(foam.rng(fn, .42, .62, 0, 1), (.16, .32, .27, 1), (.95, .97, .95, 1)))
    ribbon([(5.6, 1.7, 0), (6.4, .2, 0), (5.7, -1.8, 0), (6.9, -4, 0), (6.2, -6.6, 0), (7.4, -11, 0)], .15, .44, foam)
    for q, (x, y, a) in enumerate(((6.1, -2.1, 2.4), (6.6, -4.6, 3.0), (6.5, -7.2, 3.6))): W.card((x, y - .5, height(x, y) + .35), (a, a * .55), (math.pi / 2, 0, 0), (1, .98, .92, 1), .8, 1.2, (.4, .5), (.3, .65), 20 + q)
    # floating islands behind the gate
    top = W.stone("top", (.10, .11, .09, 1), (.30, .30, .25, 1), 1.2, (.6, 1), .8, moss=(.03, .085, .018, 1))
    for q, (x, y, z, k) in enumerate(((-1.6, 13, 12.2, 1.5), (3.4, 17, 15.4, 2.1), (9.2, 15, 13.4, 1.3), (-6.0, 19, 13.6, 1.2))):
        o = kit.round_ball("ico", 5, 1, (x, y, z))
        for vv in o.data.vertices:
            c0 = vv.co.copy(); m0 = 1 + .35 * noise.fractal(c0 * 1.6 + Vector((q * 5, 1, 2)), 1, 2, 6); vv.co = Vector((c0.x * k * m0, c0.y * k * m0, (c0.z * .22 if c0.z > 0 else -abs(c0.z) ** 1.5 * 1.7 * (1 + .4 * noise.noise(c0 * 5))) * k))
        for p2 in o.data.polygons: p2.use_smooth = True
        o.data.materials.append(top.m)
        if q in (0, 1, 3): HL.tower(x + .1, y - .1, z + .22 * k, .34 * k, 3)
        fl = bpy.data.meshes.new("fall"); w3 = .07 * k; fl.from_pydata([(x + w3 * (u - .5) * (2 + t * .5) + .35 * k, y - .62 * k - .10 * t, z + .10 * k - t * 1.05 * k) for t in range(5) for u in (0, 1)], [], [(t * 2, t * 2 + 1, t * 2 + 3, t * 2 + 2) for t in range(4)]); fl.update(); link(fl, "fall", foam)
        for r2 in range(int(7 * k)):
            a = R.uniform(0, 6.28); b = R.uniform(.42, .78) * k; t2 = bpy.data.objects.new("p", R.choice(ms)); bpy.context.collection.objects.link(t2); hh = R.uniform(.6, 1.15); t2.location = (x + math.cos(a) * b, y + math.sin(a) * b, z + .12 * k); t2.scale = (hh * .9, hh * .9, hh * 1.2)
    tick("islands")
    # small gates and banners on the way up
    for i in (int(len(legs[0]) + len(legs[1]) * .52), int(len(legs[0]) + len(legs[1]) * .74), int(len(legs[0]) + len(legs[1]) + len(legs[2]) * .16)):
        p0 = path[i]; t = (path[i + 1] - path[i - 1]).normalized(); an = math.atan2(t.y, t.x) + math.pi / 2; ax = Vector((math.cos(an), math.sin(an), 0))
        for sd in (-1, 1): lathe([(0, 0), (.07, 0), (.06, 1.5), (0, 1.5)], p0 + ax * sd * .62, lac, 16)
        box((1.75, .12, .11), p0 + Vector((0, 0, 1.5)), lac, .02, (0, 0, an)); box((1.45, .08, .08), p0 + Vector((0, 0, 1.24)), gold, .015, (0, 0, an))
    ban = [M("bang", color=(.006, .16, .045, 1), rough=.75), M("banb", color=(.55, .36, .08, 1), rough=.7)]; pole = M("pole", color=(.02, .015, .01, 1), rough=.6)
    for q, i in enumerate(range(len(legs[0]) + 30, len(legs[0]) + len(legs[1]) - 26, 17)):
        p0 = path[i] + Vector((0, .75, 0)); z0 = height(p0.x, p0.y); tube([(p0.x, p0.y, z0), (p0.x, p0.y, z0 + 1.9)], .022, pole, res=2); v = [(p0.x + u / 7 * .42, p0.y + .06 * math.sin(u * .9 + w * .5 + q), z0 + 1.85 - w / 9 * 1.1 - .04 * u / 7) for w in range(10) for u in range(8)]; me = bpy.data.meshes.new("ban"); me.from_pydata(v, [], [(w * 8 + u, w * 8 + u + 1, w * 8 + u + 9, w * 8 + u + 8) for w in range(9) for u in range(7)]); link(me, "ban", ban[q % 2])
    # columns and gold rings lead to the court
    for i in range(len(path) - 74, len(path) - 12, 12):
        p0 = path[i]; t = (path[i + 1] - path[i - 1]).normalized(); sd = Vector((t.y, -t.x, 0)) * .8
        for k2 in (-1, 1): e = p0 + sd * k2; z0 = p0.z - .3; lathe([(0, 0), (.17, 0), (.17, .08), (.11, .12), (.095, 1.5), (0, 1.5)], (e.x, e.y, z0), mb, 24); lathe([(.095, 0), (.12, .04), (.17, .15), (0, .16)], (e.x, e.y, z0 + 1.48), gold, 24)
    # climbers on the path
    robe = [M("robe%d" % q, color=c0, rough=.85) for q, c0 in enumerate(((.02, .022, .022, 1), (.008, .09, .03, 1), (.35, .33, .28, 1)))]
    for q, i in enumerate((14, 40, 58, 118, 150, 172, 236, 300, 330)):
        if i < len(path) - 6: p0 = path[i] + Vector((0, R.uniform(-.15, .15), .12)); lathe([(0, 0), (.15, 0), (.10, .26), (.085, .36), (.05, .41), (.075, .47), (.06, .56), (0, .6)], p0, robe[q % 3], 20)
    tick("props")
    far = W.stone("far", (.035, .060, .050, 1), (.27, .25, .18, 1), .03, (.8, 1), .6, info=False)
    for dist, amp, sd, ww in ((70, 34, 3, 130), (150, 74, 8, 260), (300, 130, 15, 520)): W.terrain(-ww, ww, dist, dist + ww * .5, 420, 90, lambda x, y, dist=dist, amp=amp, sd=sd, ww=ww: W.ridge(x, y, sd, ww * .3, amp * .5) * math.sin(math.pi * min(1, (y - dist) / (ww * .5) * .9 + .02)) - amp * .30, far)
    for k, (yy, zz, a, b) in enumerate(((28, -1, 130, 16), (62, 2, 240, 30), (140, 6, 420, 60))): W.card((k * 9, yy, zz), (a, b), (math.pi / 2, 0, 0), (.92, .62, .30, 1), .92, 9 / a, (.06, .5), (.34, .62), k + 3)
    gm = bpy.data.materials.new("card_sun"); gm.use_nodes = True; gt = gm.node_tree; gt.nodes.clear(); g3 = M.__new__(M); g3.m, g3.nt, g3.b = gm, gt, None  # the sun, low behind the great ring
    gr = g3.n("TexGradient", 1, {"gradient_type": "SPHERICAL"}, Vector=g3.co("Object")); pw = g3.math("ADD", g3.math("MULTIPLY", g3.math("POWER", gr, 2.2), 1.5), g3.math("MULTIPLY", g3.math("POWER", gr, 22), 14.0)); em = gt.nodes.new("ShaderNodeEmission"); em.inputs[0].default_value = (1, .70, .28, 1); gt.links.new(pw, em.inputs[1]); ad = gt.nodes.new("ShaderNodeAddShader"); gt.links.new(em.outputs[0], ad.inputs[0]); gt.links.new(gt.nodes.new("ShaderNodeBsdfTransparent").outputs[0], ad.inputs[1]); gt.links.new(ad.outputs[0], gt.nodes.new("ShaderNodeOutputMaterial").inputs[0])
    me = bpy.data.meshes.new("sun"); me.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)]); so = link(me, "sun", gm, (4.6, 60, 13.4)); so.scale = (34,) * 3; so.rotation_euler = (math.pi / 2, 0, 0); so.visible_shadow = so.visible_diffuse = so.visible_glossy = False
    W.haze((.86, .53, .22, 1), 52, 420, .84, .20); cam = camera((-1.4, -42, 9.6), (-1.4, 6, 6.6), lens=34.5)
    bpy.context.view_layer.update(); pt = lambda v: [round(proj(s, cam, v).x, 4), round(1 - proj(s, cam, v).y, 4)]
    crop = os.environ.get("CROP")
    tick("scene ready")
    if os.environ.get("SAVE"): bpy.ops.wm.save_as_mainfile(filepath=os.environ["SAVE"])
    if crop: a, b, c1, d1 = map(float, crop.split(",")); s.render.use_border = s.render.use_crop_to_border = True; s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = a, b, 1 - d1, 1 - c1
    json.dump(dict(legs=[[pt(p + Vector((0, 0, .15))) for p in l[::4] + [l[-1]]] for l in legs], stops=[pt(p) for p in STOPS]), open(pj, "w")); render(out)
