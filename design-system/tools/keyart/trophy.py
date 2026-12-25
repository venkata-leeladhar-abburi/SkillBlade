"""The Skillblade season trophy: two enamelled blades rise, open like a flame around an emerald and cross.
blender -b --factory-startup -P trophy.py -- <out.png> <width> <spp>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit3 import *
s, out = start(4 / 3, look="AgX - High Contrast", exposure=-.10)
SUN = (-.62, -.42, .60); paint(.95, (1, .74, .42, 1), (.98, .74, .48, 1), (.34, .52, .56, 1), SUN, glow_k=1.0)

gold = metal("gold", F_GOLD, .13, .16, 2.4, scratches=False)
white = W.marble("white", .16, .8, (.50, .46, .38, 1), (.82, .80, .75, 1), True); slab = W.marble("slab", .05, .5, (.52, .47, .40, 1), (.84, .82, .77, 1), True); onyx = W.marble("onyx", .035, 1.15, (.85, .60, .26, 1), (.008, .010, .009, 1))
lines = lambda m: m.n("TexNoise", 0, {"noise_dimensions": "1D"}, W=m.math("MULTIPLY", m.n("SeparateXYZ", 1, None, i0=m.co("UV")), 420.0), Detail=2, Roughness=.6)
green = enamel("green", (.0008, .045, .013, 1), (.006, .28, .065, 1), lines, .22, .25, .006, 1.4)
core = M("core", color=(.001, .26, .055, 1), trans=.74, ior=1.62, rough=.012, coat=1, coatr=.01, emit=(0, .26, .055, 1), es=.16)

def edge(P, W_, twist, th=.052, n=260, name="blade"):
    """A sword blade swept along a path: polished bevels, a step, and an enamel channel on both faces."""
    X = [(-1, 0), (-.56, 1), (-.52, .70), (.52, .70), (.56, 1), (1, 0), (.56, -1), (.52, -.70), (-.52, -.70), (-.56, -1)]; v, f, mi, uv = [], [], [], []; k = len(X)
    for i in range(n + 1):
        t = i / n; p = crom(P, t); d = (crom(P, min(1, t + .003)) - crom(P, max(0, t - .003))).normalized(); N = Vector((0, -1, 0)); N = (N - d * N.dot(d)).normalized(); S = d.cross(N); a = twist(t); N, S = N * math.cos(a) + S * math.sin(a), S * math.cos(a) - N * math.sin(a); w = max(.0006, W_(t)); h = th * min(1, w / .10) ** .8
        q = max(0, min(1, (t - .05) / .03)) * max(0, min(1, (.86 - t) / .10)); v += [tuple(p + S * x * w + N * h * (y if abs(y) != .70 else (1 - .30 * q) * math.copysign(1, y))) for x, y in X]
        if i:
            for j in range(k): g = (j + 1) % k; f.append(((i - 1) * k + j, (i - 1) * k + g, i * k + g, i * k + j)); mi.append(1 if j in (2, 7) and .06 < t < .85 else 0); uv.append([(tt, (x_ + 1) / 2) for tt, x_ in ((t - 1 / n, X[j][0]), (t - 1 / n, X[g][0]), (t, X[g][0]), (t, X[j][0]))])
    f += [tuple(range(k))[::-1], tuple(n * k + j for j in range(k))]; mi += [0, 0]; uv += [[(0, 0)] * k] * 2
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update(); o = link(me, name, gold); me.materials.append(green.m); L = me.uv_layers.new()
    for p, m_, u in zip(me.polygons, mi, uv): p.material_index = m_; [setattr(L.data[l], "uv", c) for l, c in zip(p.loop_indices, u)]
    o.modifiers.new("e", "EDGE_SPLIT").split_angle = math.radians(24); return o

PZ = 1.22  # top of the plinth
# ── the two blades ────────────────────────────────────────
def path(sd): return [(sd * .10, sd * -.05, PZ + .24), (sd * -.10, sd * -.10, PZ + .46), (sd * -.62, sd * -.05, PZ + .86), (sd * -.90, 0, PZ + 1.42), (sd * -.74, sd * .06, PZ + 2.02), (sd * -.20, sd * .11, PZ + 2.56), (sd * .30, sd * .10, PZ + 3.02), (sd * .52, sd * .02, PZ + 3.62)]
bw = lambda t: .085 + .135 * math.sin(math.pi * min(1, t / .92) ** .9) ** 1.2
wd = lambda t: bw(t) if t < .80 else bw(.8) * (1 - ((t - .80) / .20)) ** .72
for sd in (-1, 1): edge(path(sd), wd, lambda t, sd=sd: sd * (.62 * math.sin(t * math.pi * 1.15 + .2) - .10))

# ── the emerald flame ─────────────────────────────────────
def crystal(rings, n, mat):
    v, f = [(0, 0, rings[0][1])], []
    for q, (r, z) in enumerate(rings[1:-1]): v += [(math.cos((i + .5 * (q % 2)) / n * math.tau) * r, math.sin((i + .5 * (q % 2)) / n * math.tau) * r, z) for i in range(n)]
    v.append((0, 0, rings[-1][1])); m = len(rings) - 2
    f += [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)]
    for q in range(m - 1):
        a, b = 1 + q * n, 1 + (q + 1) * n
        for i in range(n):
            j = (i + 1) % n; f += [(a + i, a + j, b + i), (a + j, b + j, b + i)] if q % 2 == 0 else [(a + i, a + j, b + j), (a + i, b + j, b + i)]
    a = 1 + (m - 1) * n; f += [(a + i, a + (i + 1) % n, len(v) - 1) for i in range(n)]
    me = bpy.data.meshes.new("gem"); me.from_pydata(v, [], f); me.update(); o = link(me, "gem", mat, smooth=False); b = o.modifiers.new("b", "BEVEL"); b.width = .006; b.segments = 2; return o
g = crystal([(0, -.52), (.16, -.42), (.34, -.20), (.43, .06), (.38, .34), (.24, .66), (.11, .90), (0, 1.10)], 10, core); g.location = (0, 0, PZ + 1.24); g.rotation_euler = (0, 0, .16)
# calyx of small blades that holds it, knop and stem
def leafm():
    v, f = [], []; n = 18
    for i in range(n + 1): t = i / n; r = .10 + .34 * math.sin(t * 1.75); z = .62 * t ** .95; w = .070 * math.sin(math.pi * (.16 + .84 * t)) ** .8 if t < 1 else .0005; v += [(r, -w, z), (r - .020 * (1 - t * .6), 0, z), (r, w, z), (r + .024 * (1 - t * .6), 0, z)]
    for i in range(n):
        for q in range(4): j = (q + 1) % 4; f.append((i * 4 + q, i * 4 + j, i * 4 + 4 + j, i * 4 + 4 + q))
    me = bpy.data.meshes.new("lf"); me.from_pydata(v, [], f); me.update(); me.materials.append(gold.m); return me
lf = leafm()
for i in range(12): a = (i + .5) / 12 * math.tau; copy(lf, (0, 0, PZ + .48), (0, 0, a), (1, 1, 1) if i % 2 == 0 else (1.10, 1, .78))
lathe([(0, 0), (.44, 0), (.46, .02), (.46, .05), (.43, .07), (.30, .10), (.20, .17), (.155, .27), (.15, .34), (.20, .37), (.215, .40), (.20, .43), (.14, .46), (.12, .54), (.15, .60), (0, .62)], (0, 0, PZ), gold, 160)
lathe([(.155, 0), (.19, .02), (.20, .055), (.19, .09), (.155, .11)], (0, 0, PZ + .345), green, 128)
for z, r in ((.345, .19), (.455, .185)): lathe([(r - .03, -.012), (r + .014, -.010), (r + .020, 0), (r + .014, .010), (r - .03, .012)], (0, 0, PZ + z), gold, 128)
for i in range(40): a = i / 40 * math.tau; bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=10, radius=.017, location=(math.cos(a) * .405, math.sin(a) * .405, PZ + .082)); o = bpy.context.object; o.data.materials.append(gold.m); bpy.ops.object.shade_smooth()

# ── the plinth: black marble, cut corners, gold lines, the Z ─
def octa(h, c): return [(-h + c, -h), (h - c, -h), (h, -h + c), (h, h - c), (h - c, h), (-h + c, h), (-h, h - c), (-h, -h + c)]
def block(z0, z1, a, b, c, mat, soft=.012):
    A, B = octa(a, c), octa(b, c); me = bpy.data.meshes.new("bl"); me.from_pydata([(x, y, z0) for x, y in A] + [(x, y, z1) for x, y in B], [], [(i, (i + 1) % 8, 8 + (i + 1) % 8, 8 + i) for i in range(8)] + [tuple(range(8))[::-1], tuple(range(8, 16))]); me.update(); o = link(me, "bl", mat); b_ = o.modifiers.new("b", "BEVEL"); b_.width = soft; b_.segments = 4; o.modifiers.new("w", "WEIGHTED_NORMAL"); return o
block(0, .13, 1.02, 1.02, .22, onyx, .018); block(.13, .165, .955, .955, .20, gold, .008); block(.165, .22, .90, .88, .19, onyx, .008); block(.22, 1.03, .80, .74, .17, onyx, .012); block(1.03, 1.06, .765, .765, .172, gold, .008); block(1.06, 1.17, .82, .84, .18, onyx, .014); block(1.17, 1.20, .80, .80, .18, gold, .008); block(1.20, PZ, .70, .70, .16, onyx, .008)
leafg = M("leafg", metal=1.0, color=(1.0, .70, .28, 1), rough=.24); z_ = zmark(.52, gold, leafg, leafg, .12, (0, -.775, .355), 0); z_.rotation_euler = (-math.atan2(.06, .81), 0, 0)

# ── the arena: round steps, a sunlit arcade under open sky, gold leaf in the air ─
floor = W.marble("floor", .035, .30, (.56, .50, .42, 1), (.80, .76, .69, 1), True); deep = W.marble("deep", .04, .8, (.62, .47, .2, 1), (.008, .040, .019, 1), True)
for r, z in ((1.72, 0), (2.45, -.17), (3.25, -.34)): lathe([(0, z), (r - .03, z), (r, z - .03), (r, z - .17), (r + .02, z - .17)], (0, 0, 0), slab, 256); lathe([(r - .004, z - .075), (r + .014, z - .070), (r + .014, z - .050), (r - .004, z - .045)], (0, 0, 0), gold, 256)
for i in range(-14, 15):
    for j in range(-8, 17): box((1.594, 1.594, .1), (i * 1.6, j * 1.6, -.56), floor, .004, seg=1)
for q0, q1, m in ((4.0, 4.7, deep), (3.94, 4.0, gold), (4.7, 4.76, gold)): lathe([(q0, -.505), (q1, -.505)], (0, 0, 0), m, 256)
C, r0, N = (0.6, 4.0), 13.5, 34; ww = 2 * r0 * math.sin(math.pi / N); warm = W.marble("warm", .14, .45, (.52, .48, .42, 1), (.84, .81, .75, 1))
shade_ = M("shade", color=(.004, .050, .020, 1), rough=.5, coat=.3, coatr=.3)  # deep emerald behind the arches
def bay(hh, hw, spr):
    box((ww + .1, .05, hh), (0, .62, hh / 2), shade_, 0)
    a = [(-hw, 0)] + [(-hw * math.cos(i / 24 * math.pi), spr + hw * math.sin(i / 24 * math.pi)) for i in range(25)] + [(hw, 0)]
    prism([(-ww / 2 - .02, 0), (ww / 2 + .02, 0), (ww / 2 + .02, hh), (-ww / 2 - .02, hh)], 1.0, (0, 0, 0), warm, .02, 2, holes=[a[::-1]]); p2 = [(x * 1.13, z if z < spr else spr + (z - spr) * 1.13) for x, z in a]; prism(p2, .12, (0, -.54, 0), warm, .03, 2, holes=[a[::-1]])
    x = -ww / 2; lathe([(0, 0), (.42, 0), (.42, .16), (.34, .24), (.34, .32), (.28, .42), (.265, hh * .5), (.245, hh - .62), (0, hh - .62)], (x, -.62, 0), warm, 40); lathe([(.245, 0), (.28, .03), (.28, .08), (.25, .12), (.27, .22), (.38, .48), (.42, .54), (.42, .62), (0, .62)], (x, -.62, hh - .62), gold, 40)
def tier(z, hh, hw, spr):
    c = collect(lambda: bay(hh, hw, spr), f"bay{z}")
    for i in range(N):
        t = i / N * math.tau; x, y = C[0] + math.sin(t) * r0, C[1] - math.cos(t) * r0
        if y > C[1] - 4: place(c, (x, y, z), (0, 0, t + math.pi))
    lathe([(r0 + .6, 0), (r0 - .75, 0), (r0 - .75, .14), (r0 - .95, .26), (r0 - 1.05, .44), (r0 - 1.05, .56), (r0 + .6, .56)][::-1], (*C, z + hh), warm, 256); lathe([(r0 - .80, .12), (r0 - .86, .15), (r0 - .86, .20), (r0 - .8, .24)][::-1], (*C, z + hh), gold, 256)
tier(-.1, 4.1, .88, 2.35); tier(4.56, 3.4, .78, 1.7)
R = random.Random(5); leafm_ = metal("conf", (1.0, .70, .28, 1), .22, .2, 3, scratches=False); emc = M("emc", color=(.004, .20, .055, 1), metal=.4, rough=.2, coat=1)
def scrap(m, sd):
    q = random.Random(sd); me = bpy.data.meshes.new("sc"); n = 8; w = q.uniform(.22, .34); v = []
    for i in range(n + 1): u = i / n - .5; a = u * q.uniform(1.2, 2.4); v += [(math.sin(a) * .5, -w / 2, math.cos(a) * .5 - .5), (math.sin(a) * .5, w / 2, math.cos(a) * .5 - .5)]
    me.from_pydata(v, [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]); me.materials.append(m.m); [setattr(p, "use_smooth", True) for p in me.polygons]; return me
SC = [scrap(leafm_, i) for i in range(4)] + [scrap(emc, 9)]
for i in range(330):
    x, y, z = R.uniform(-5, 5), R.uniform(-3.5, 5), R.uniform(.4, 6.2)
    if abs(x) < 1.25 and y < .9: continue
    copy(R.choice(SC), (x, y, z), [R.uniform(0, 6.28) for _ in range(3)], .13 * R.lognormvariate(0, .35))
for i in range(70):
    a, r = R.uniform(0, 6.28), R.uniform(1.15, 4.2); z = 0 if r < 1.7 else -.17 if r < 2.43 else -.34 if r < 3.22 else -.51
    copy(R.choice(SC), (math.cos(a) * r, math.sin(a) * r, z + .02), (R.gauss(0, .12), R.gauss(0, .12), R.uniform(0, 6)), .12 * R.lognormvariate(0, .3))
sun([-c for c in SUN], 6.2, (1, .77, .48), .8)

dark((0, -13, 4), (0, 0, 2), 40, 20, (.05, .052, .046, 1)); F = (0, 0, 2.6)
reflector((-5.5, -5.5, 4.5), F, 2.6, 7, 5.5, (1, .95, .86, 1), 0, (-.2, .9)); reflector((5.8, -4.5, 3.2), F, 1.5, 7, 4.2, (.96, 1, .97, 1), 0, (-.5, -.3)); reflector((.8, -9, 6.5), F, 5, 2.6, 3.0, (1, .96, .88, 1), math.pi / 2, (-.1, .9)); reflector((0, -9, .2), F, 1.0, 1.5, 1.6)
for a in (area((-4.0, -5.5, 6.0), F, 2.4, 330, (1, .95, .86)), area((4.5, -4, 3), F, 2, 110, (.92, 1, .95)), area((2.0, 2.0, 4.8), (0, 0, 2.8), .8, 90, (1, .9, .7))): a.visible_glossy = False
camera((-.9, -13.2, 1.75), (0, 0, 2.30), 36 * 13.2 / 6.95, fstop=.42, focus=(0, -.4, 2.4)); W.haze((1, .78, .52, 1), 16, 40, .07, .05); render(out)
