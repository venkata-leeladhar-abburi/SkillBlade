"""Key art for "Season 5 starts": the Skillblade Z, struck out of light in the marble arena.
blender -b --factory-startup -P z-key.py -- <out.png> <width> <spp>
PART=plate renders the empty arena behind the live 3D Z on Home; PART=env <out.hdr> renders the light around the Z for it."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit3 import *
s, out = start(2.0 if os.environ.get("PART") == "env" else 2.4, look="AgX - High Contrast", exposure=-.08); R = random.Random(11)
PART = os.environ.get("PART", ""); LIVE = PART in ("plate", "env")
SUN = (-.62, -.34, .60); paint(.95, (1, .74, .42, 1), (.98, .74, .48, 1), (.34, .52, .56, 1), SUN, glow_k=1.0)
sun([-c for c in SUN], 7.0, (1, .74, .44), .8)

gold = metal("gold", F_GOLD, .17, .22, 2.0, scratches=False); goldb = metal("goldb", (1.0, .70, .28, 1), .26, .15, 3.0, scratches=False)
marble = W.marble("marble", .14, .45, (.52, .48, .42, 1), (.84, .81, .75, 1)); floor = W.marble("floor", .035, .30, (.56, .50, .42, 1), (.80, .76, .69, 1), True); deep = W.marble("deep", .04, .8, (.62, .47, .2, 1), (.008, .040, .019, 1), True)
onyx = W.marble("onyx", .03, .9, (.75, .52, .20, 1), (.010, .012, .011, 1), True)
ZX, ZH, BASE = .45, 3.0, .20; RZ = math.radians(17); K_ = ZH / (Z1 - Z0); at_ = lambda x, y: ((x - 836) * K_, (Z1 - y) * K_)
def cut(m):  # fine engine-turned lines under the enamel, fanned like a watch dial
    p = m.co("Object"); x = m.n("SeparateXYZ", 0, None, i0=p); z = m.n("SeparateXYZ", 2, None, i0=p); a = m.math("ARCTAN2", m.math("SUBTRACT", z, 3.9), m.math("SUBTRACT", x, .4)); return m.n("TexNoise", 0, {"noise_dimensions": "1D"}, W=m.math("MULTIPLY", a, 160.0), Detail=2, Roughness=.6)
green = enamel("green", pat=cut, rough=.24, bump=.30, dist=.010)
def glows(m, pts):  # light pools in the logo's own places
    p = m.co("Object"); x = m.n("SeparateXYZ", 0, None, i0=p); z = m.n("SeparateXYZ", 2, None, i0=p); t = 0.0
    for px, py, rx, rz, k in pts:
        cx, cz = at_(px, py); q = m.math("ADD", m.math("POWER", m.math("DIVIDE", m.math("SUBTRACT", x, cx), rx * K_), 2.0), m.math("POWER", m.math("DIVIDE", m.math("SUBTRACT", z, cz), rz * K_), 2.0)); t = m.math("ADD", t, m.math("MULTIPLY", m.math("EXPONENT", m.math("MULTIPLY", q, -1.0)), k))
    return t
_g = glows(green, ((1010, 50, 380, 170, 1.0), (890, 440, 170, 190, .75), (725, 600, 150, 200, .8), (960, 985, 420, 130, .95), (1230, 1180, 330, 160, .55), (330, 1150, 300, 120, .25)))
green.set(color=green.ramp(_g, [(0, (.0007, .022, .007, 1)), (.45, (.002, .120, .030, 1)), (1.0, (.030, .56, .13, 1))]))
leaf = M("leaf", metal=1.0, color=(1.0, .70, .27, 1), coat=.6, coatr=.05); leaf.set(rough=leaf.rng(leaf.noise(3, 6), .3, .7, .20, .40)); leaf.bump(leaf.noise(7, 9, .62, .8), .16, .02)
ink = M("ink", color=(.0045, .0075, .006, 1), rough=.30, coat=.55, coatr=.10, aniso=.6); silk = M("silk", color=(.0025, .085, .024, 1), rough=.33, sheen=.45, sheenr=.35, sheenc=(.16, .60, .28, 1), aniso=.7, coat=.25, coatr=.2)
steel = metal("steel", (.050, .056, .055, 1), .20, .1, 4, scratches=False); glass = M("glass", color=(.003, .16, .045, 1), metal=.5, rough=.10, coat=1, coatr=.02)

# ── the Z ─────────────────────────────────────────────────
LIVE or zmark(ZH, gold, green, leaf, .15, (ZX, 0, BASE), RZ)

# black disc with gold lip, deep green ring in the floor
lathe([(0, BASE), (2.62, BASE), (2.66, BASE - .02), (2.66, .02), (2.7, 0)], (ZX, .1, 0), onyx, 256); lathe([(2.655, BASE - .055), (2.685, BASE - .05), (2.685, BASE - .025), (2.655, BASE - .02)], (ZX, .1, 0), gold, 256); lathe([(2.66, .0), (2.74, .0), (2.74, .035), (2.66, .05)], (ZX, .1, 0), gold, 256)
for i in range(-14, 15):
    for j in range(-9, 16): box((1.594, 1.594, .1), (i * 1.6, j * 1.6, -.05), floor, .004, seg=1)
for r0, r1, m in ((3.5, 4.1, deep), (3.44, 3.5, gold), (4.1, 4.16, gold)): lathe([(r0, .002), (r1, .002)], (ZX, .1, 0), m, 256)

# ── the arena: a curved arcade, open to the sky ───────────
C, r0, N = (0.6, 4.0), 13.5, 34; wd = 2 * r0 * math.sin(math.pi / N)
shade_ = M("shade", color=(.004, .050, .020, 1), rough=.5, coat=.3, coatr=.3)  # deep emerald behind the arches
def bay(hh, hw, spr):
    box((wd + .1, .05, hh), (0, .62, hh / 2), shade_, 0)
    a = [(-hw, 0)] + [(-hw * math.cos(i / 24 * math.pi), spr + hw * math.sin(i / 24 * math.pi)) for i in range(25)] + [(hw, 0)]
    prism([(-wd / 2 - .02, 0), (wd / 2 + .02, 0), (wd / 2 + .02, hh), (-wd / 2 - .02, hh)], 1.0, (0, 0, 0), marble, .02, 2, holes=[a[::-1]]); p2 = [(x * 1.13, z if z < spr else spr + (z - spr) * 1.13) for x, z in a]; prism(p2, .12, (0, -.54, 0), marble, .03, 2, holes=[a[::-1]]); prism([(x * 1.02, z if z < spr else spr + (z - spr) * 1.02) for x, z in a], .05, (0, -.60, 0), gold, .01, 2, holes=[a[::-1]])
    x = -wd / 2; lathe([(0, 0), (.42, 0), (.42, .16), (.34, .24), (.34, .32), (.28, .42), (.265, hh * .5), (.245, hh - .62), (0, hh - .62)], (x, -.62, 0), marble, 40); lathe([(.245, 0), (.28, .03), (.28, .08), (.25, .12), (.27, .22), (.38, .48), (.42, .54), (.42, .62), (0, .62)], (x, -.62, hh - .62), gold, 40)
def tier(z, hh, hw, spr):
    c = collect(lambda: bay(hh, hw, spr), f"bay{z}")
    for i in range(N):
        t = i / N * math.tau; x, y = C[0] + math.sin(t) * r0, C[1] - math.cos(t) * r0
        if y > C[1] - 4: place(c, (x, y, z), (0, 0, t + math.pi))
    lathe([(r0 + .6, 0), (r0 - .75, 0), (r0 - .75, .14), (r0 - .95, .26), (r0 - 1.05, .44), (r0 - 1.05, .56), (r0 + .6, .56)][::-1], (*C, z + hh), marble, 256); lathe([(r0 - .80, .12), (r0 - .86, .15), (r0 - .86, .20), (r0 - .8, .24)][::-1], (*C, z + hh), gold, 256)
tier(.5, 4.1, .88, 2.35); tier(5.16, 3.4, .78, 1.7); lathe([(r0 - .6, .5), (r0 - 1.3, .5), (r0 - 1.3, .25), (r0 - 1.75, .25), (r0 - 1.75, 0)], (*C, 0), marble, 256)

# ── the stroke: an ink mark torn out of blades ────────────
# A flat fan, narrow behind the Z, that opens and comes apart towards both sides.
AX = Vector((math.cos(.20), 0, math.sin(.20))); UP = Vector((-AX.z, 0, AX.x)); MID = Vector((ZX - .05, 1.05, BASE + 1.52))
def half(u): return .34 + .115 * abs(u) ** 1.55
def spot(u, a): return MID + AX * u + UP * (a * half(u) + .035 * u * abs(u) * .5) + Vector((0, -.050 * u * u, 0))
def heading(u, a): d = (spot(u + .05, a) - spot(u - .05, a)).normalized(); return d if u >= 0 else -d
def knife(m, L=1.0, w=.10, th=.016, back=.30, name="kn"):
    """A sliver of a sword: straight back, curved edge, a ridge that catches the light. Lies in x (length) and z (width)."""
    v, f = [], []; n = 14
    for i in range(n + 1):
        t = i / n; e = min(1, t / .10) ** .8 * (1 - max(0, (t - .30) / .70) ** 1.9); top = w * back * min(1, t / .06) * (1 - max(0, (t - .72) / .28) ** 1.4); bot = -w * e; r = (top + bot) * .30; h = th * (e * .9 + .06); x = (t - .35) * L; v += [(x, 0, top), (x, -h, r), (x, 0, bot), (x, h, r)]
    for i in range(n): f += [(i * 4 + q, i * 4 + (q + 1) % 4, i * 4 + 4 + (q + 1) % 4, i * 4 + 4 + q) for q in range(4)]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f + [(3, 2, 1, 0)]); me.materials.append(m.m); return me
def flake(m, seed):
    me = bpy.data.meshes.new("fl"); q = random.Random(seed); rim = [q.uniform(.55, 1.1) for _ in range(12)]; v = [(0, 0, 0)]
    for k in range(1, 4): v += [(math.cos(i / 12 * math.tau) * rim[i] * k / 3, math.sin(i / 12 * math.tau) * rim[i] * k / 3 * .7, q.uniform(-.055, .055) * k + .10 * (k / 3) ** 2 * math.sin(i / 12 * math.tau * 2 + seed)) for i in range(12)]
    f = [(0, 1 + i, 1 + (i + 1) % 12) for i in range(12)] + [(1 + (k - 1) * 12 + i, 1 + k * 12 + i, 1 + k * 12 + (i + 1) % 12, 1 + (k - 1) * 12 + (i + 1) % 12) for k in (1, 2) for i in range(12)]
    me.from_pydata(v, [], f); me.materials.append(m.m); [setattr(p, "use_smooth", True) for p in me.polygons]; return me
KN = {m: [knife(mt, 1, w, th, b) for w, th, b in ((.085, .014, .30), (.060, .012, .15), (.120, .016, .45))] for m, mt in (("steel", steel), ("glass", glass), ("gold", gold))}; FL = [flake(goldb, i) for i in range(6)]
q = random.Random(int(os.environ.get("SEED", 4)))
def shard(u, a, L, kind, wide=1.0, dy=0.0, loose=0.0):
    p = spot(u, a) + Vector((0, dy, 0)); d = heading(u, a); d = (d + UP * q.gauss(0, .035 + .16 * loose) + Vector((0, q.gauss(0, .05 + .30 * loose), 0))).normalized()
    if p.z < .06 + .1 * L * abs(d.z): return
    if abs(p.x - ZX) < 1.9 and p.y < .55: p.y = .55 + q.uniform(0, .3)
    e = d.to_track_quat("X", "Z").to_euler(); e.rotate_axis("X", q.gauss(0, .30 + 1.1 * loose) + (math.pi if q.random() < .5 else 0)); copy(q.choice(KN[kind]), p, e, (L, 1.0, L * wide))
def ink_at(u, a): # bristle lines: long streaks of full and empty paper
    return noise.noise(Vector((u * .42 + 3, a * 3.3, 1.5))) + .45 * noise.noise(Vector((u * .8, a * 9.0, 8.0)))
def kind(): r = q.random(); return "steel" if r < .66 else "glass" if r < .945 else "gold"
for i in range(0 if LIVE else 5200):
    sd = -1 if q.random() < .47 else 1; r = q.random() ** .80 * 4.7; u = sd * r; a = q.uniform(-1, 1); a = math.copysign(abs(a) ** .9, a); k = r / 4.7
    if ink_at(u, a) < -.34 + .80 * k ** 1.5 + .22 * abs(a) ** 4 or q.random() < .72 * k ** 2.2: continue
    shard(u, a, q.uniform(.55, 1.25) * (1 - .62 * k) * q.lognormvariate(0, .22), kind(), q.uniform(.45, 1.0) * (1 + .5 * k), q.uniform(-.10, .16), max(0, k - .45) * .9)
for i in range(0 if LIVE else 330): u = q.choice((-1, 1)) * q.uniform(1.3, 5.0); a = q.gauss(0, 1.05); a += math.copysign(.35, a); shard(u, a, min(.55, .30 * q.lognormvariate(0, .55)), kind(), q.uniform(.9, 1.6), q.gauss(-.1, .45), .8)   # loose blades
for i in range(0 if LIVE else 420): u = q.choice((-1, 1)) * q.uniform(.8, 5.0); p = spot(u, q.gauss(0, 1.0)) + Vector((0, q.gauss(-.1, .5), 0)); (p.z > .06 and (abs(p.x - ZX) > 1.9 or p.y > .5)) and copy(q.choice(FL), p, [q.uniform(0, 6.28) for _ in range(3)], .036 * q.lognormvariate(0, .55))
for i in range(60): copy(q.choice(FL), (q.gauss(ZX, 2.6), q.uniform(-3.6, -2.7), .012), (q.gauss(0, .12), q.gauss(0, .12), q.uniform(0, 6)), .034 * q.lognormvariate(0, .4))
for x, y, z, L, an, m, rl in () if LIVE else ((2.72, -6.8, 2.62, 1.05, .38, "steel", -.4), (2.52, -7.6, .78, .50, .10, "gold", .7), (3.05, -5.8, 1.25, .70, .22, "glass", .3)):  # near the lens
    o = copy(KN[m][2], (x, y, z), (rl, -an, .25 if x < 0 else -.25), (L, 1.4, L * 1.1))
    if x < 0: o.rotation_euler = (rl, -an + math.pi, -.25)

# the cut of light along the spine
lt = M("lt", color=(0, 0, 0, 1), emit=(1, .82, .46, 1), es=30); v, f = [], []; n = 160
for i in range(n + 1): u = -3.1 + 6.3 * i / n; c = spot(u, .05) + Vector((0, -.26, 0)); ww = .030 * math.sin(math.pi * i / n) ** 2.2 + .0006; v += [tuple(c - UP * ww), tuple(c + UP * ww)]; (i and f.append((2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i)))
me = bpy.data.meshes.new("slash"); me.from_pydata(v, [], f); LIVE or link(me, "slash", lt)
LIVE or W.card((ZX - .05, .72, MID.z), (4.6, .6), (math.pi / 2, -.20, 0), (1, .78, .40, 1), .50, .2, (.5, .5), (0, .2), 3, "add")

# ── light for the metal ───────────────────────────────────
dark((0, -17, 5), (0, 0, 2.5), 60, 26)
F = (ZX, 0, 1.8); n = Vector((math.sin(RZ), -math.cos(RZ), 0)); v = (Vector((-.35, -13.6, 1.12)) - Vector(F)).normalized(); rf = (2 * n.dot(v) * n - v).normalized(); side = Vector((-rf.y, rf.x, 0)).normalized()
at = lambda d, x, z: tuple(Vector(F) + rf * d + side * x + Vector((0, 0, z)))
reflector(at(9, .3, 2.35), F, 6.5, 3.6, 3.4, angle=math.radians(62), soft=(.25, .95)); reflector(at(9, -3.1, -.6), F, 3.0, 3.4, 1.2, (.9, 1, .94, 1), math.radians(200), (.2, .9)); reflector(at(9, 0, 7.5), F, 11, 4, 5, (1, .92, .78, 1), 0, (-.5, -.3))
reflector((-9, -4, 3), F, 3, 9, 5, (1, .9, .72, 1), 0, (-.5, -.3)); reflector((8, -3, 3), F, 2, 9, 4, (1, .95, .85, 1), 0, (-.5, -.3))
for q in (area((-5.0, -7.5, 6.5), F, 3.0, 380, (1, .94, .84)), area((5.5, -5.0, 3.0), F, 2.0, 90, (.92, 1, .95), 4), area((2.8, 2.8, 4.8), (ZX, .1, 2.2), 1.4, 200, (1, .84, .58))): q.visible_glossy = False
camera((-.35, -13.6, 1.25), (0, 0, 1.70), 36 * 13.6 / 9.05, fstop=.5, focus=(ZX, -.35, 1.8)); W.haze((1, .78, .52, 1), 16, 40, .09, .06)
if PART == "env":  # everything the gold and the enamel see, from the middle of the Z
    for o in bpy.data.objects:
        if o.name.startswith(("refl", "dark")): o.visible_camera = True
    c = s.camera; c.location = (ZX, -.6, 1.7); c.rotation_euler = (math.pi / 2, 0, 0); c.data.dof.use_dof = False; c.data.type = "PANO"; c.data.panorama_type = "EQUIRECTANGULAR"; s.render.image_settings.file_format = "HDR"; s.view_layers[0].cycles.use_denoising = True
render(out)
