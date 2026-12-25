"""Big parts for the worlds: the basalt forge hall, the citadel beyond the Cloud Gate, and the great crown."""
from kit import *
import hero as H
import worlds as W

def hexcol(V, F, x, y, z0, z1, r, rnd, down=False):
    """One six sided basalt column, added to shared lists."""
    k = len(V); a0 = math.pi / 6; b = r * .10; t = rnd.uniform(-.05, .05) * r; u = rnd.uniform(-.05, .05) * r; s = -1 if down else 1; e, m = (z0, z1) if down else (z1, z0); r *= .985
    for z, rr, tilt in ((m, r, 0), (e - s * b, r, 1), (e, r - b, 1)):
        for i in range(6): a = a0 + i / 6 * math.tau; cx, cy = math.cos(a) * rr, math.sin(a) * rr; V.append((x + cx, y + cy, z + (cx * t + cy * u) * tilt))
    for j in range(2):
        for i in range(6): q = (i + 1) % 6; f = (k + j * 6 + i, k + j * 6 + q, k + j * 6 + 6 + q, k + j * 6 + 6 + i); F.append(f[::-1] if down else f)
    f = tuple(k + 12 + i for i in range(6)); F.append(f[::-1] if down else f)
def columns(V, F, m, w=1.0): o = H.mesh(V, F, m); o["w"] = w; return o

def forge_hall(D, lava, fall, blaze, plane, sword, put, weigh, chain, glyph, R):
    TOP, X0, SUN, SR = 32.0, 13.6, Vector((0, 75, 12.6)), 8.8; falls = (15.0, 31.0, 47.0); nz = lambda a, b, s_: noise.noise(Vector((a * .16, b * .16, s_)))
    near = lambda y: min(abs(y - q) for q in falls)
    r = 1.12; dx, dy = r * 1.5, r * math.sqrt(3); V1, F1, V2, F2 = [], [], [], []
    for sd in (-1, 1):
        for i in range(5):
            for j in range(int(96 / dy)):
                x, y = sd * (X0 + i * dx), -18 + (j + .5 * (i % 2)) * dy; n = nz(y, i * 3, 5 + sd); nf = near(y)
                h = [(-.4 + 2.2 * n), (4.2 + 5.5 * n), (11 + 8 * n), (20 + 9 * n), TOP][i] + R.uniform(-.55, .55)
                if nf < 2.0: h = -3.0 if i < 2 else (15.2 if i == 2 else h + 3)
                elif nf < 3.8 and i < 3: h += 2.6
                lo = -3.0 if i < 2 else (-3.0 if nf < 2.6 else max(-3, h - 14)); hexcol(*((V1, F1) if i < 3 else (V2, F2)), x, y, min(lo, h - .5), min(h, TOP), r, R)
    r = 1.7; dx, dy = r * 1.5, r * math.sqrt(3)  # the roof hangs down in columns
    for i in range(-7, 8):
        for j in range(int(98 / dy)):
            x, y = i * dx, -18 + (j + .5 * (i % 2)) * dy; q = abs(x) / 15; z = TOP - 1.5 - 9.5 * q ** 2.4 - 4.5 * max(0, nz(x * 2, y * 2, 9)) - R.uniform(0, 1.4)
            if math.hypot(x, y - 56) < 4.0 or math.hypot(x, y - 22) < 3.2: continue
            hexcol(V2, F2, x, y, z, TOP + 2, r, R, True)
    r = 1.0; dx, dy = r * 1.5, r * math.sqrt(3)  # organ pipes round the furnace
    for i in range(-10, 11):
        for j in range(3):
            x, y = i * dx, 75.6 + (j + .5 * (abs(i) % 2)) * dy; q = SR + .35 + j * .5; h = math.sqrt(max(0, q * q - x * x))
            if abs(x) < q: hexcol(V1, F1, x, y, -3, SUN.z - h - R.uniform(0, .5), r, R); hexcol(V1, F1, x, y, SUN.z + h + R.uniform(0, .6), TOP + 1, r, R, True)
            else: hexcol(V1, F1, x, y, -3, TOP, r, R)
    for q in range(120):  # stumps in the fire
        x, y = R.choice((-1, 1)) * R.uniform(4.6, 13), R.uniform(9, 72)
        if math.hypot(x, y - 56) < 9.6 or near(y) < 2.4 and abs(x) > 10: continue
        for k in range(R.choice((1, 2, 3))): hexcol(V1, F1, x + R.uniform(-1, 1), y + R.uniform(-1, 1), -3, R.uniform(-1.65, .1), R.uniform(.45, .75), R)
    columns(V1, F1, "basalt", .55); columns(V2, F2, "basalt", .30)
    for p_, q_ in (((1, 104, 40), (21.4, 34, 14)), ((1, 104, 40), (-21.4, 34, 14)), ((44, 1, 40), (0, 80.5, 14))): o = box(p_, q_, "basalt", 0); o["w"] = .1
    # the gallery and the stair
    V, F = [], []; box((10.4, 11, .5), (0, -9.5, 7.25), "onyx", .05); box((10.6, .10, .10), (0, -4.02, 7.47), "gold", .02)
    N = 24
    for k in range(N): z = 7.5 - (k + 1) * 7.5 / N; y = -4 + (k + .5) * .5; box((8.4, .56, .34), (0, y + .03, z - .17), "onyx", .02); box((8.42, .05, .05), (0, y + .30, z - .015), "gold", .008)
    for sd in (-1, 1):
        for k in range(11): y = -13 + k * 1.35 if k < 7 else -4 + (k - 6.5) * 2.9; top = 8.6 if y < -4 else 8.6 - (y + 4) * .625; hexcol(V, F, sd * 5.15, y, -3, top, .78, R)
        for k in range(26): y = -14 + k * .9; top = 7.0 if y < -4 else 7.0 - (y + 4) * .625; hexcol(V, F, sd * (4.75 + .35 * (k % 2)), y, -3, max(-1, top), .62, R)
    # the black road: polished stone, gold lines, a border of gold studs
    y = 8.0; k = 0
    while y < 48.6:
        for sd in (-1, 1): box((2.55, 2.38, .30), (sd * 1.285, y + 1.2, -.15), "onyx", .010)
        y += 2.4; k += 1
    for sd in (-1, 1):
        box((.88, 41, .30), (sd * 3.06, 28.2, -.15), "onyx", .01); [box((.045, 41, .03), (sd * x, 28.2, .0), "gold", .004) for x in (2.60, 3.50)]; box((.42, 41, .62), (sd * 3.74, 28.2, -.05), "onyx", .05); box((.46, 41.02, .05), (sd * 3.74, 28.2, .16), "gold", .012)
        v, f = [], []
        for q in range(68): c = Vector((sd * 3.05, 8.4 + q * .60, .004)); n_ = len(v); v += [c + Vector(p) for p in ((-.25, 0, 0), (0, -.25, 0), (.25, 0, 0), (0, .25, 0), (0, 0, .07))]; f += [(n_ + i, n_ + (i + 1) % 4, n_ + 4) for i in range(4)]
        H.mesh(v, f, "gold")
        for q in range(48): hexcol(V, F, sd * (3.72 + .28 * (q % 2)), 7.6 + q * .86, -3, -.36, .50, R)
    v, f = [], []
    for q in range(17): c = Vector((0, 9.2 + q * 2.4, .003)); n_ = len(v); v += [c + Vector(p) for p in ((-.30, 0, 0), (0, -.46, 0), (.30, 0, 0), (0, .46, 0), (0, 0, .012))]; f += [(n_ + i, n_ + (i + 1) % 4, n_ + 4) for i in range(4)]
    H.mesh(v, f, "gold"); columns(V, F, "basalt", .6)
    # swords of the masters, hung over the fire
    for i, y in enumerate((11.5, 19.5, 27.5, 35.5, 43.5)):
        for sd in (-1, 1): L = 8.6 if i % 2 == 0 else 7.4; z = 2.4 + .8 * (i % 2); put(sword(L, "steel", "gold", .15), (sd * 7.6, y, z), (0, 0, .42 * sd)); [chain(sd * 7.6 + e * .55, y, z + L, TOP - 5, .21) for e in (-1, 1)]
    for q, y in enumerate(falls):
        for sd in (-1, 1): x = sd * 14.6; o = plane(((x, y - 1.75 * sd, -1.8), (x, y + 1.75 * sd, -1.8), (x + sd * .5, y + 1.6 * sd, 15.4), (x + sd * .5, y - 1.6 * sd, 15.4)), "f", fall, 6, 20); o.name = f"live_fall{q}{sd}"
    o = plane(((-3.0, 74.4, -1.8), (3.0, 74.4, -1.8), (2.4, 74.9, 4.2), (-2.4, 74.9, 4.2)), "live_fall9", fall, 6, 20)
    # bowls of fire
    for y in (10.0, 23.0, 36.0, 47.2):
        for sd in (-1, 1): x = sd * 3.74; hc = ([], []); hexcol(*hc, x, y, .1, 1.0, .40, R); columns(*hc, "onyx"); lathe([(0, 0), (.20, .02), (.50, .20), (.66, .46), (.68, .48), (.66, .52), (.54, .44), (0, .36)], (x, y, 1.0), mat("gold"), 24); D["fires"].append(three((x, y, 1.44)) + [1.05])
    # the anvil island with the mark cut into its floor
    for rr, z in ((9.4, -.30), (8.6, .0), (7.7, .22)): lathe([(0, z), (rr - .05, z), (rr, z - .05), (rr, z - .5), (0, z - .5)], (0, 56, 0), mat("onyx"), 6 * 16); lathe([(rr - .30, z + .004), (rr - .30, z + .02), (rr - .22, z + .02), (rr - .22, z + .004)], (0, 56, 0), mat("gold"), 96, False)
    V, F = [], []; [hexcol(V, F, math.cos(a) * 9.0, 56 + math.sin(a) * 9.0, -3, -.55, .75, R) for a in (i / 44 * math.tau for i in range(44))]; columns(V, F, "basalt", .6)
    v, f, uv = [], [], []; edge_ = []
    for q in range(4):
        a0 = q * math.pi / 2 + .5; L1, L2 = [], []
        for k in range(41):
            t = k / 40; a = a0 + t * 2.0; rad = 2.1 + 5.1 * t; w = 1.55 * math.sin(math.pi * min(1, t * .93 + .07)) ** .8 * (1 - t * .45); n_ = Vector((-math.sin(a + .55), math.cos(a + .55), 0)); c = Vector((math.cos(a) * rad, 56 + math.sin(a) * rad, .235)); A, B = c - n_ * w * .5, c + n_ * w * .5; L1.append(A); L2.append(B); v += [A, B]; uv += [(0, t), (1, t)]
            if k < 40: b = len(v) - 2; f.append((b, b + 2, b + 3, b + 1))
        tube([p + Vector((0, 0, .004)) for p in L1 + L2[::-1]], .030, mat("gold"), True, 1)
    me = bpy.data.meshes.new("vein"); me.from_pydata([tuple(p) for p in v], [], f); me.update(); lay = me.uv_layers.new(name="uv"); [setattr(lay.data[lp.index], "uv", uv[lp.vertex_index]) for lp in me.loops]; link(me, "live_vein", lava)
    lathe([(1.98, .225), (1.98, .25), (2.08, .25), (2.08, .225)], (0, 56, 0), mat("gold"), 64, False)
    hc = ([], []); hexcol(*hc, 0, 56, .1, 1.24, 1.55, R); columns(*hc, "onyx"); [lathe([(r_ - .02, 0), (r_ + .035, .01), (r_ + .035, .07), (r_ - .02, .08)], (0, 56, z), mat("gold"), 6, False) for r_, z in ((1.53, .34), (1.53, 1.02))]
    an = [(-1.75, 1.00), (-1.1, .86), (-.60, .70), (-.42, .48), (-.46, .24), (-.78, .11), (-.80, 0), (.80, 0), (.78, .11), (.46, .24), (.42, .48), (.68, .74), (.95, .84), (.95, 1.08), (-.68, 1.08)]; prism(an, .70, (0, 56, 1.24), mat("iron"), .04, 3); box((1.45, .74, .05), (.12, 56, 1.24 + .92), "gold", .012); D["blade"] = three((0, 56, 2.36))
    # the hammer
    hx = [(-1.45, -.42), (-1.25, -.66), (1.25, -.66), (1.45, -.42), (1.45, .42), (1.25, .66), (-1.25, .66), (-1.45, .42)]
    hb = [prism(hx, 1.7, (0, 56, 8.7), mat("steel"), .09, 3)] + [prism([(x - .13, -.74), (x + .13, -.74), (x + .13, .74), (x - .13, .74)], 1.86, (0, 56, 8.7), mat("gold"), .04, 2) for x in (-.98, .98)] + [box((.52, .52, 14), (0, 56, 16.2), "steel", .07)] + [box((.72, .72, .20), (0, 56, z), "gold", .05) for z in (9.6, 11.5, 14, 17)] + glyph("vortex", 1.15, (0, 55.12, 8.7), "gold", .10) + [H.ring(.66, .05, (0, 55.12, 8.7), "gold")]; live("hammer", hb, (0, 56, 8.04)); D["hammer"] = dict(up=8.6, down=2.52)
    V, F = [], []
    for sd in (-1, 1): hexcol(V, F, sd * 5.2, 59, -.3, TOP - 4, .62, R); [lathe([(.60, 0), (.72, .02), (.72, .22), (.60, .24)], (sd * 5.2, 59, z), mat("gold"), 6, False) for z in (.3, 5, 10, 15.8)]
    columns(V, F, "onyx", .7); box((11.2, .9, .9), (0, 59, 16.4), "steel", .08); box((11.3, .96, .14), (0, 59, 16.95), "gold", .03); box((1.3, 3.6, .7), (0, 57.4, 16.4), "steel", .06)
    # the furnace: a round fire behind the Blader mark
    n = 96; v = [tuple(SUN + Vector((0, 2.4, 0)))] + [tuple(SUN + Vector((math.cos(a) * (SR + 1), 2.4, math.sin(a) * (SR + 1)))) for a in (i / n * math.tau for i in range(n))]; me = bpy.data.meshes.new("bz"); me.from_pydata(v, [], [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)]); me.update(); lay = me.uv_layers.new(name="uv")
    for lp in me.loops: p = Vector(v[lp.vertex_index]) - SUN; lay.data[lp.index].uv = (p.x / (SR + 1) * .5 + .5, p.z / (SR + 1) * .5 + .5)
    link(me, "live_blaze", blaze); y = SUN.y - .9
    H.ring(SR, .42, (0, y, SUN.z), "gold", a=128, b=12); H.ring(SR + .85, .20, (0, y + .1, SUN.z), "steel", a=128, b=8); H.ring(SR - .75, .12, (0, y, SUN.z), "gold", a=128, b=8)
    for k in range(24): a = k / 24 * math.tau; o = H.quill((0, 0), 0, 1.5 if k % 2 else 2.4, .34, 0, 0, "gold", .22, .5); o.matrix_world = Matrix.Translation(SUN + Vector((math.cos(a) * (SR + .3), -.9, math.sin(a) * (SR + .3)))) @ Matrix.Rotation(-a, 4, "Y")
    live("mark", glyph("vortex", 2 * SR - 2.6, tuple(SUN + Vector((0, -.9, 0))), "steel", .55) + [H.ring(1.7, .16, tuple(SUN + Vector((0, -1.2, 0))), "gold", a=48)], tuple(SUN + Vector((0, -.9, 0)))); D["sunAt"] = three(tuple(SUN))
    plane(((-15, -16, -1.75), (15, -16, -1.75), (15, 82, -1.75), (-15, 82, -1.75)), "live_lava", lava, 26, 80)
    D["path"] = [three(p) for p in ((0, -8.6, 9.35), (0, -5, 9.3), (0, 1.5, 6.3), (0, 8.5, 2.05), (.7, 17, 1.75), (-.7, 27, 1.75), (.5, 36.5, 1.8), (0, 42, 2.1), (0, 45.6, 2.9))]; D["look"] = [three(p) for p in ((0, 22, 7.4), (0, 30, 6.8), (0, 36, 5.6), (-1.6, 30, 4.0), (2.8, 37, 5.2), (-2.4, 47, 6.0), (0, 62, 8.4), (0, 61, 5.6), (0, 60, 4.1))]

# ── Beyond the Cloud Gate ────────────────────────────────────────────────
OC = lambda a: math.cos(math.pi / 8) / math.cos((a % (math.pi / 4)) - math.pi / 8)
def roof8(x, y, z, r1, r0, h, m="tile", seg=40):
    """An eight sided temple roof with corners that lift."""
    v, f = [], []; n = 5
    for j in range(n + 1):
        t = j / n; r = r1 + (r0 - r1) * t; zz = h * (.30 * t + .70 * t ** 2.2)
        for i in range(seg): a = i / seg * math.tau; c = max(0, (OC(a) - .924) / .076); k = 1 + (OC(a) - 1) * .95; v.append((x + math.cos(a) * r * k * (1 + .05 * c * (1 - t) ** 3), y + math.sin(a) * r * k * (1 + .05 * c * (1 - t) ** 3), z + zz + h * .30 * c ** 2 * (1 - t) ** 2.5))
    for j in range(n):
        for i in range(seg): q = (i + 1) % seg; f.append((j * seg + i, j * seg + q, (j + 1) * seg + q, (j + 1) * seg + i))
    H.mesh(v, f, m, True); u = [(p[0], p[1], p[2] - h * .10) for p in v[:seg]]; w = [(x + (p[0] - x) * .70, y + (p[1] - y) * .70, z + .02 * h) for p in v[:seg]]; ff = []
    for i in range(seg): q = (i + 1) % seg; ff += [(i, seg + i, seg + q, q), (seg + i, 2 * seg + i, 2 * seg + q, seg + q)]
    H.mesh(v[:seg] + u + w, ff, "gold", False)
    for k in range(8): i = round(k / 8 * seg) % seg; tube([tuple(Vector(v[j * seg + i]) + Vector((0, 0, h * .03))) for j in range(n + 1)], max(.05, r1 * .018), mat("gold"), res=0).data.resolution_u = 2
def pagoda(x, y, z, R0, tiers, H0):
    for i in range(tiers):
        r, h = R0 * (1 - .135 * i), H0 * (1 - .06 * i); lathe([(0, 0), (r * .74, 0), (r * .74, h * .62), (0, h * .62)], (x, y, z), mat("lacquer"), 8, False); lathe([(r * .72, 0), (r * 1.02, 0), (r * 1.02, h * .05), (r * .72, h * .05)], (x, y, z), mat("stone" if i == 0 else "gold"), 8, False)
        for k in range(8):
            a = k / 8 * math.tau; cx, cy = x + math.cos(a) * r * .90, y + math.sin(a) * r * .90; lathe([(r * .042, 0), (r * .036, h * .60)], (cx, cy, z), mat("lacquer"), 10); [lathe([(r * .05, 0), (r * .05, h * .04)], (cx, cy, z + h * q), mat("gold"), 10) for q in (.03, .54)]
            b = (k + .5) / 8 * math.tau; rr = r * .74 * math.cos(math.pi / 8) + .02
            for q in range(3): c = Vector((x + math.cos(b) * rr, y + math.sin(b) * rr, z + h * .32)) + Vector((-math.sin(b), math.cos(b), 0)) * (q - 1) * r * .17; box((r * .012, r * .13, h * .36), tuple(c), "gold", 0, (0, 0, b))
        lathe([(r * .70, h * .60), (r * .98, h * .62), (r * 1.05, h * .70), (r * .70, h * .70)], (x, y, z), mat("gold"), 8, False); roof8(x, y, z + h * .64, r * 1.48, r * .60, h * .50); z += h * 1.02
    r = R0 * (1 - .135 * tiers); lathe([(0, 0), (r * .62, 0), (r * .5, r * .3), (r * .2, r * .5), (r * .28, r * .8), (r * .12, r * 1.0), (r * .20, r * 1.3), (r * .09, r * 1.5), (r * .14, r * 1.8), (r * .05, r * 2.0), (0, r * 3.6)], (x, y, z - H0 * .30), mat("gold"), 24); return z
TOWERS = {}
def tower(x, y, z, r, tiers, main=False):
    """Pagodas are built once, joined by material, then placed as copies: thousands of loose parts would take minutes."""
    k = (tiers, main); sc = bpy.context.scene
    if k not in TOWERS:
        b4 = set(sc.objects); pagoda(0, 0, 0, 5, tiers, 4.8 if main else 6.2); g = {}
        for o in set(sc.objects) - b4: g.setdefault(o.data.materials[0], []).append(o)
        TOWERS[k] = []
        for m, L in g.items(): o = merge(L, "tw", m); TOWERS[k].append(o.data); bpy.data.objects.remove(o)
    for me in TOWERS[k]: o = bpy.data.objects.new("tw", me); bpy.context.collection.objects.link(o); o.location = (x, y, z); o.scale = (r / 5,) * 3
def citadel(cx, y0, z0, island, torii, plane, R, PINES):
    """The sky city that waits past the gate."""
    X, Y = cx + 30, y0; zt = island(X, Y, z0, 48, 131, 34, deep=1.05); z = zt - .8
    for r, h in ((31, 3.6), (24, 3.4), (17.5, 3.0)): lathe([(0, 0), (r, 0), (r, h), (0, h)], (X, Y + 4, z), mat("stone"), 8, False); lathe([(r - .5, h), (r + .35, h), (r + .35, h + .45), (r - .5, h + .45)], (X, Y + 4, z), mat("gold"), 8, False); [lathe([(0, 0), (.32, 0), (.32, 1.7), (.55, 1.9), (0, 2.6)], (X + math.cos(a) * (r - .7) * OC(a), Y + 4 + math.sin(a) * (r - .7) * OC(a), z + h), mat("lacquer"), 8) for a in (i / 32 * math.tau for i in range(32))]; z += h
    for k in range(20): box((9 - k * .06, 1.0, .5), (X, Y - 36 + k * 1.05, zt - .4 + k * .52), "stone", .03)
    tower(X, Y + 4, z, 13.5, 5, True)
    for a in (-2.45, -.70, .75, 2.4): tower(X + math.cos(a) * 26, Y + 4 + math.sin(a) * 26, zt + 2.6, 5.2, 3)
    torii(X, Y - 38, zt - .3, 2.6, 0, True)
    for i, (dx, dy, dz, k, t) in enumerate(((-44, -46, -8, 15, 3), (-74, 6, 6, 22, 4), (78, -30, 4, 17, 3), (92, 26, 20, 20, 3), (-30, 60, 30, 16, 3), (-112, -40, 16, 17, 2), (44, -78, -14, 11, 0), (-20, -84, -10, 9, 0))):
        q = island(X + dx, Y + dy, z0 + dz, k, 150 + i, int(6 + k * .7), deep=1.6)
        if t: lathe([(0, 0), (k * .46, 0), (k * .46, 1.4), (0, 1.4)], (X + dx, Y + dy, q - .6), mat("stone"), 8, False); tower(X + dx, Y + dy, q + .7, k * .30, t)
        else: torii(X + dx, Y + dy, q - .1, 1.3, .3 * (-1) ** i, True)
        w = k * .13; s_ = -1 if dx > 0 else 1; x_ = X + dx + s_ * k * .5; y_ = Y + dy - k * .66; o = plane(((x_ - w, y_ - k * .22, q - 46), (x_ + w, y_ - k * .22, q - 46), (x_ + w * .8, y_, q - .3), (x_ - w * .8, y_, q - .3)), "wf", mat("cloth"), 3, 12); o.name = f"live_waterv{i}"
    for i, dx in enumerate((-21, 17, 30)): w = 3.4 - i * .5; q = Y - 42 + abs(dx) * .28; o = plane(((X + dx - w, q - 9, zt - 62), (X + dx + w, q - 9, zt - 62), (X + dx + w * .8, q, zt - .6), (X + dx - w * .8, q, zt - .6)), "wf", mat("cloth"), 3, 14); o.name = f"live_watervm{i}"
    # the great ring of the Blade Riders stands behind the city
    c = Vector((X, Y + 46, z0 + 48)); ob = [H.ring(50, 1.0, tuple(c), "gold", a=180, b=10), H.ring(45.5, .40, tuple(c), "gold", a=180, b=8), H.ring(47.8, .9, tuple(c), "lacquer", a=180, b=8)]
    for k in range(48): a = k / 48 * math.tau; o = box((.8, .8, 2.6), tuple(c + Vector((math.cos(a) * 47.8, -.6, math.sin(a) * 47.8))), "gold", 0); o.rotation_euler = (0, -a + math.pi / 2, 0); ob.append(o)
    for k in range(4):
        for m, L, w, th in (("gold", 30, 6.4, 1.6), ("enamel", 22, 3.8, 2.6)): a = k * math.pi / 2 + math.pi / 4; o = H.quill((0, 0), 0, L, w, 0, 0, m, th, .45); o.matrix_world = Matrix.Translation(c + Vector((math.cos(a) * 46, 0, math.sin(a) * 46))) @ Matrix.Rotation(-a, 4, "Y"); ob.append(o)
    live("ring", ob, tuple(c)); return zt

# ── The Crown ────────────────────────────────────────────────────────────
def _prof(t, K=((0, .62), (.10, .46), (.26, .70), (.44, 1.0), (.62, .90), (.80, .50), (.93, .17), (1, 0))):
    for (a, p), (b, q) in zip(K, K[1:]):
        if t <= b: s = (t - a) / (b - a); return p + (q - p) * (s * s * (3 - 2 * s) if a > .1 and b < .8 else s)
    return 0
def petal(L, w, h, n=30):
    """A sword leaf for the crown: a raised gold frame round an emerald panel with a ridge. Faces -y."""
    X = (-1, -.93, -.74, -.66, 0, .66, .74, .93, 1); Yg = (0, -.75, -.85, -.30, -.30, -.30, -.85, -.75, 0); v, f, v2, f2 = [], [], [], []; N = len(X)
    for i in range(n + 1):
        t = i / n; k = w * _prof(t); d = h * min(1, (1 - t) * 5) * (.6 + .4 * _prof(t)); v += [(k * x, d * y, t * L) for x, y in zip(X, Yg)] + [(0, d * .7, t * L)]
    M_ = N + 1
    for i in range(n):
        for q in range(M_): r = (q + 1) % M_; f.append((i * M_ + q, i * M_ + r, (i + 1) * M_ + r, (i + 1) * M_ + q))
    a, b = .13, .88
    for i in range(n + 1):
        t = a + (b - a) * i / n; k = w * _prof(t) * .60 * min(1, i / 3, (n - i) / 5) ** .7; d = h * (.6 + .4 * _prof(t)); v2 += [(-k, -d * .31, t * L), (0, -d * .95, t * L), (k, -d * .31, t * L)]
    for i in range(n): f2 += [(i * 3 + q, i * 3 + q + 1, i * 3 + q + 4, i * 3 + q + 3) for q in (0, 1)]
    return [H.mesh(v, f, "gold", False), H.mesh(v2, f2, "enamel", False)]
def star(r, m="gold", th=.3): return [H.quill((0, 0), q * math.pi / 2, r, r * .20, 0, 0, m, r * th, .3, 6) for q in range(4)]
def great_crown(C, R0=21.0, z=0.0, band=6.6):
    """The whole court stands inside it. Built round C, band from z - band to z, spires leaning outwards above it."""
    o = []; bpy.context.view_layer.update()
    v, f = [], []; n = 160; pr = [(R0 - .8, 0), (R0 - .8, -band), (R0 + .1, -band), (R0 + .55, -band * .5), (R0 + .9, 0)]  # a band that swells outwards
    for i in range(n): a = i / n * math.tau; v += [(C[0] + math.cos(a) * r, C[1] + math.sin(a) * r, z + q) for r, q in pr]
    for i in range(n): q = (i + 1) % n; f += [(i * 5 + k, q * 5 + k, q * 5 + (k + 1) % 5, i * 5 + (k + 1) % 5) for k in range(5)]
    o.append(H.mesh(v, [t[::-1] for t in f], "gold", True))
    for q, r, dr in ((-band, .62, .15), (-.05, .78, .95), (-band + 1.15, .22, .40), (-1.25, .26, .85)): o.append(H.ring(R0 + dr, r, (*C, z + q), "gold", (0, 0, 0), 160, 10))
    at = lambda a, r, zz, tilt=0: Matrix.Translation((C[0] + math.cos(a) * r, C[1] + math.sin(a) * r, z + zz)) @ Matrix.Rotation(a + math.pi / 2, 4, "Z") @ Matrix.Rotation(tilt, 4, "X")
    mv = lambda x, y, zz: Matrix.Translation((x, y, zz))
    def add(ob, M_): ob.matrix_world = M_ @ ob.matrix_basis; o.append(ob)
    def pearl(r, M_): b = H.ball(r, (0, 0, 0)); b.data.materials.append(mat("marble").m); add(b, M_)
    mid = -band * .5 + .05
    for k in range(32):
        a = k / 32 * math.tau; P = at(a, R0 + .62, mid, .10)
        if k % 2 == 0: add(H.gem(1.75, (0, -.35, 0), sx=.80, sz=1.0), P); add(H.ring(1.62, .24, (0, -.12, 0), "gold", a=36, b=8), P); [add(H.quill((0, 0), q * math.pi / 2 + math.pi / 4, 2.5, .5, 0, 0, "gold", .3, .3, 8), P @ mv(0, -.05, 0)) for q in range(4)]
        else: add(H.gem(1.25, (0, -.2, 0), "blade", .9, 1.0, n=4), P); add(H.ring(1.22, .15, (0, -.05, 0), "gold", a=4, b=6), P)
        for dz in (1.35, -1.35): pearl(.22, at(a + math.tau / 64, R0 + .74 + dz * .10, mid + dz))
    for k in range(16):
        a = (k + .5) / 16 * math.tau; tall = k % 2 == 0; L = 21.0 if tall else 12.0; w = 2.15 if tall else 1.65; T = at(a, R0 + .30, -.4, .22)
        if abs(a - math.pi * 1.5) < .22: continue
        [add(b, T) for b in petal(L, w, .85)]; g1 = .44 * L
        add(H.gem(1.0 if tall else .8, (0, -1.0, 0), sx=.72, sz=1.35), T @ mv(0, 0, g1)); q = H.ring(.92 if tall else .74, .13, (0, 0, 0), "gold", a=36, b=8); add(q, T @ mv(0, -.80, g1) @ Matrix.Diagonal((.78, 1, 1.38, 1)))
        [add(b, T @ mv(0, 0, L + .1)) for b in star(1.9 if tall else 1.2)]; q = H.ball(.34 if tall else .24, (0, 0, 0)); q.data.materials.append(mat("gold").m); add(q, T @ mv(0, 0, L + .1))
        for sd in (-1, 1):  # scrolls that hold each leaf
            K = L * (.30 if tall else .34); P = [(sd * .5, 0), (sd * 1.7, K * .16), (sd * 2.9, K * .46), (sd * 3.05, K * .82), (sd * 2.35, K), (sd * 1.80, K * .86), (sd * 2.05, K * .70), (sd * 2.38, K * .76)]
            add(H.horn(P, [.46, .42, .34, .27, .22, .18, .16, .20], "gold", .9), T @ mv(0, -.35, 0)); q = H.ball(.34, (0, 0, 0)); q.data.materials.append(mat("gem").m); add(q, T @ mv(sd * 2.2, -.45, K * .84))
            add(H.quill((0, 0), math.pi / 2 - sd * .62, 3.0, .62, -sd * .7, 0, "gold", .35, .5, 12), T @ mv(sd * 1.2, -.5, 0)); add(H.quill((0, 0), math.pi / 2 - sd * 1.05, 2.4, .5, -sd * .6, 0, "enamel", .32, .5, 10), T @ mv(sd * 1.5, -.55, 0))
    return o
def tempietto(x, y, z, k, column, R):
    lathe([(0, 0), (4.6, 0), (4.6, -.35), (5.0, -.35), (5.0, -.8), (0, -.8)], (x, y, z), mat("marble"), 48); lathe([(4.58, -.12), (4.68, -.10), (4.68, -.02), (4.58, 0)], (x, y, z), mat("gold"), 48); [column(x + math.cos(a) * 3.4, y + math.sin(a) * 3.4, z, 3.6, .30) for a in (i / 8 * math.tau for i in range(8))]
    t = z + .56 + 3.6 + .86; lathe([(2.9, 0), (4.0, 0), (4.0, .5), (4.15, .55), (4.15, .8), (0, .8)], (x, y, t), mat("marble"), 48); lathe([(3.7, 0), (3.6, .6), (3.2, 1.6), (2.4, 2.5), (1.3, 3.15), (.4, 3.4), (.36, 3.8), (.5, 4.0), (.2, 4.4), (0, 5.4)], (x, y, t + .8), mat("gold"), 48)
def swag(p, q, drop, R, n=44):
    """A laurel garland between two points."""
    p, q = Vector(p), Vector(q); d = (q - p).normalized(); v1, f1, v2, f2 = [], [], [], []; side = Vector((-d.y, d.x, 0))
    for i in range(n):
        t = i / (n - 1); c = p.lerp(q, t) - Vector((0, 0, drop * math.sin(math.pi * t))); tg = (d + Vector((0, 0, -drop * math.pi / (q - p).length * math.cos(math.pi * t)))).normalized() * (1 if t < .5 else -1)
        for k in range(3): V, F = (v2, f2) if (i + k) % 7 == 0 else (v1, f1); a = R.uniform(0, 6.28); o = (side * math.cos(a) + Vector((0, 0, 1)) * math.sin(a)); w = tg.cross(o).normalized() * .055; b = len(V); e = c + tg * .20 + o * .17; m_ = c + tg * .10 + o * .12; V += [c, m_ + w, e, m_ - w]; F += [(b, b + 1, b + 2), (b, b + 2, b + 3)]
    for V, F, m in ((v1, f1, "enamel"), (v2, f2, "gold")): H.mesh(V, F, m) if F else None

def urn(x, y, z, R):
    """A marble urn with a clipped laurel in it."""
    lathe([(0, 0), (.55, 0), (.55, .10), (.30, .20), (.22, .34), (.30, .44), (.58, .70), (.70, 1.02), (.74, 1.06), (.66, 1.10), (0, 1.02)], (x, y, z), mat("marble"), 28); lathe([(.70, 0), (.77, .02), (.77, .08), (.70, .10)], (x, y, z + 1.0), mat("gold"), 28); lathe([(.50, 1.0), (.52, 1.3), (.42, 1.9), (.24, 2.6), (0, 3.1)], (x, y, z), mat("enamel"), 14); v, f, v2, f2 = [], [], [], []
    for i in range(760):
        t = R.random() ** .8; h = 1.15 + 2.1 * t; r = .62 * (1 - t) ** .62 * (.86 + .2 * R.random()) + .02; a = R.uniform(0, 6.283); d = Vector((math.cos(a), math.sin(a), 0)); c = Vector((x, y, z + h)) + d * r; tg = (d * .6 + Vector((0, 0, 1))).normalized(); w = tg.cross(d).normalized() * .045; V, F = (v2, f2) if i % 17 == 0 else (v, f); b = len(V); V += [c, c + tg * .09 + w + d * .03, c + tg * .20 + d * .05, c + tg * .09 - w + d * .03]; F += [(b, b + 1, b + 2), (b, b + 2, b + 3)]
    H.mesh(v, f, "enamel"); H.mesh(v2, f2, "gold")
