import bmesh
"""The four places behind the ranks. blender -b -P scenes.py -- <moor|forge|sky|court> <out dir> <atlas px> <spp> [draft]
Writes <place>.glb, <place>.data.json (camera path, lamps, fires, instances) and baked light <place>-a / <place>-b."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import worlds as W, hero as H, halls as HL
FIG = os.environ.get('FIGURE', os.path.join(HERE, '..', 'figure.blend'))
place, out, atlas, spp, *rest = sys.argv[sys.argv.index("--") + 1:]; atlas, spp = int(atlas), int(spp); R = random.Random(23); D = dict(fires=[], lamps=[], inst={}); s = begin(spp)
def tube(pts, r, m=None, cyclic=False, res=1):
    o = lib.tube(pts, r, m, cyclic, res); o.data.resolution_u = 2; return o
def weigh(objs, v):
    for o in objs: o["w"] = v
    return objs
def fix(me):
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
def new(before): return [o for o in bpy.context.scene.objects if o not in before]
def pave(x0, x1, y0, y1, z, size, m, keep=None, jit=.018, t=.22, gap=.016):
    y = y0; row = 0
    while y < y1 - .05:
        d = min(size * R.uniform(.8, 1.15), y1 - y); x = x0 - (row % 2) * size * .5
        while x < x1:
            w = size * R.uniform(.8, 1.5); a, b = max(x0, x), min(x1, x + w)
            if b - a > .15 and (not keep or keep((a + b) / 2, y + d / 2)): box((b - a - gap, d - gap, t), ((a + b) / 2, y + d / 2, z - t / 2 + R.uniform(-jit, jit)), m, .022, (R.uniform(-.006, .006), R.uniform(-.006, .006), 0))
            x += w
        y += d; row += 1
def arch(cx, y, z, hw, th, dp, m, k=1.25, n=14, sp=0):
    """Pointed arch ring as one solid, with straight legs of height sp."""
    r, r2 = hw * k * 1.2, hw * k * 1.2 + th; c = r - hw; A = math.acos(c / r); A2 = math.acos(c / r2); arc = lambda rr, a0: [(-c + math.cos(a0 * i / n) * rr, sp + math.sin(a0 * i / n) * rr) for i in range(n + 1)]
    q, Q = arc(r, A), arc(r2, A2); P = ([(hw + th, 0)] if sp else []) + Q + [(-a, b) for a, b in Q[::-1][1:]] + ([(-hw - th, 0), (-hw, 0)] if sp else []) + [(-a, b) for a, b in q] + q[::-1][1:] + ([(hw, 0)] if sp else [])
    return prism(P, dp, (cx, y, z), mat(m), .05, 1)
def inside_arch(x, z, cx, hw, sp, k=1.25, pad=0):
    r = hw * k * 1.2; c = r - hw; return abs(x - cx) < hw + pad if z < sp else (abs(x - cx) + c) ** 2 + (z - sp) ** 2 < (r + pad) ** 2
def chain(x, y, z0, z1, r=.16, m="iron"):
    t = round_ring(r, r * .27, 10, 5); me = t.data; me.materials.append(mat(m).m); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); bpy.data.objects.remove(t); n = int((z1 - z0) / (r * 1.7))
    for i in range(n): o = bpy.data.objects.new("ln", me); bpy.context.collection.objects.link(o); o.location = (x, y, z1 - i * r * 1.7); o.rotation_euler = (math.pi / 2, 0, (i % 2) * math.pi / 2 + R.uniform(-.1, .1)); o.scale = (.7, 1.12, 1)
def sword(L=1.0, m="iron", guard="iron", chip=0.0, ornate=0):
    """A great blade standing point down: tip at z = 0, pommel at the top. Units: L = blade length."""
    n = 24; v, f = [], []; w0 = .095 * L
    for i in range(n + 1):
        t = i / n; w = w0 * (.0 + 1.0 * min(1, (t / .16)) ** .75) * (1 + .10 * math.sin(t * 5.2 + .4)) if t > 0 else .001; th = .017 * L * min(1, t / .1 + .15); z = t * L; ch = chip * L * .012
        a, b = w + R.uniform(-ch, 0), w + R.uniform(-ch, 0); fl = th * (.42 if .14 < t < .97 else 1)
        v += [(-a, 0, z), (-w * .30, -th, z), (-w * .12, -fl, z), (w * .12, -fl, z), (w * .30, -th, z), (b, 0, z), (w * .30, th, z), (w * .12, fl, z), (-w * .12, fl, z), (-w * .30, th, z)]
    for i in range(n):
        for q in range(10): r = (q + 1) % 10; f.append((i * 10 + q, i * 10 + r, i * 10 + 10 + r, i * 10 + 10 + q))
    me = bpy.data.meshes.new("bl"); me.from_pydata(v, [], f); me.update(); o1 = link(me, "bl", mat(m), smooth=False); g = lambda k: [(x * L, z * L) for x, z in k]
    G = g([(-.03, -.045), (.03, -.045), (.12, -.032), (.20, -.045), (.275, -.095), (.262, -.02), (.20, .022), (.11, .034), (.05, .055), (-.05, .055), (-.11, .034), (-.20, .022), (-.262, -.02), (-.275, -.095), (-.20, -.045), (-.12, -.032)]); o2 = prism(G, .085 * L, (0, 0, L * 1.02), mat(guard), .012 * L, 2)
    o3 = lathe([(r * L, z * L) for r, z in ((0, 0), (.030, .01), (.036, .06), (.028, .10), (.036, .15), (.028, .20), (.036, .25), (.030, .31), (0, .32))], (0, 0, L * 1.06), mat(guard), 14); o4 = lathe([(r * L, z * L) for r, z in ((0, -.055), (.045, -.045), (.062, -.012), (.062, .012), (.045, .045), (0, .055))], (0, 0, L * 1.42), mat(guard), 18)
    return [o1, o2, o3, o4]
def put(objs, loc, rot=(0, 0, 0), k=1.0):
    e = bpy.data.objects.new("e", None); bpy.context.collection.objects.link(e)
    for o in objs: o.parent = e
    e.location = loc; e.rotation_euler = rot; e.scale = (k,) * 3; bpy.context.view_layer.update(); return objs
def lantern(x, y, z, k=1.0, m="stone"):
    lathe([(a * k, b * k) for a, b in ((0, 0), (.36, 0), (.34, .14), (.17, .22), (.14, .9), (.2, .98), (.36, 1.06), (.36, 1.14), (0, 1.14))], (x, y, z), mat(m), 6, False)
    for a in range(6): an = a / 6 * math.tau + .52; box((.05 * k, .05 * k, .36 * k), (x + math.cos(an) * .25 * k, y + math.sin(an) * .25 * k, z + 1.31 * k), m, .008, (0, 0, an))
    lathe([(a * k, b * k) for a, b in ((0, .36), (.54, .34), (.5, .42), (.26, .56), (.1, .68), (.11, .74), (.04, .86), (0, .87))], (x, y, z + 1.14 * k), mat(m), 6, False); D["lamps"].append(three((x, y, z + 1.31 * k)) + [round(k, 2)])
def glyph(kind, size, loc, m, depth=.12): return W.glyph(kind, size, loc, mat(m), depth)
def torus(R0, r, loc, m, rot=(math.pi / 2, 0, 0), a=128, b=10):
    return round_ring(R0, r, a, b, loc, rot, mat(m).m if isinstance(m, str) else m.m)
def plane(P, name, m, nu=1, nv=1):
    """Quad patch through 4 corners with 0-1 uv, kept as a live part."""
    a, b, c, d = [Vector(p) for p in P]; v = [(a * (1 - i / nu) + b * i / nu) * (1 - j / nv) + (d * (1 - i / nu) + c * i / nu) * j / nv for j in range(nv + 1) for i in range(nu + 1)]; me = bpy.data.meshes.new(name); me.from_pydata(v, [], [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]); me.update(); L = me.uv_layers.new(name="uv")
    for lp in me.loops: q = lp.vertex_index; L.data[lp.index].uv = ((q % (nu + 1)) / nu, (q // (nu + 1)) / nv)
    return link(me, name, m)
LIGHT = {}
def lights(state, fn):
    b = set(bpy.context.scene.objects); fn(); LIGHT[state] = [o for o in bpy.context.scene.objects if o not in b and o.type == "LIGHT"]
def sky(top, low, strength):
    nt = s.world.node_tree; bg = nt.nodes["Background"]; h = M.__new__(M); h.m = s.world; h.nt = nt; h.b = None; d = h.n("SeparateXYZ", 2, None, i0=h.n("TexCoord", "Generated"))
    for l in list(bg.inputs[0].links): nt.links.remove(l)
    nt.links.new(h.ramp(h.rng(d, -.15, .7, 0, 1), [(0, low + (1,)), (1, top + (1,))]), bg.inputs[0]); bg.inputs[1].default_value = strength

# ── Challenger: a field of blades waiting for their players ───────────────
def moor():
    px = lambda y: 2.6 * math.sin(y * .085) * min(1, max(0, (62 - y) / 14)) * min(1, max(0, (y + 6) / 14))
    def height(x, y):
        dx = abs(x - px(y)); r = math.hypot(x, y - 68); mound = 3.4 * (1 - min(1, r / 17)) ** 1.0; mound = 3.0 * (0.5 + .5 * math.cos(math.pi * min(1, r / 19))); side = max(0, abs(x) - 15) ** 1.35 * .055; n = noise.fractal(Vector((x * .06, y * .06, 3)), 1, 2.1, 6) * 1.7 + noise.fractal(Vector((x * .4, y * .4, 8)), 1, 2.1, 4) * .13; k = min(1, max(0, dx - 1.2) / 5); flat = min(1, max(0, r - 5) / 5)
        return mound + side + n * (.12 + .88 * k) * flat - max(0, y - 84) * .10
    bpy.context.view_layer.update(); weigh([W.terrain(-62, 62, -24, 112, 210, 230, height, mat("moor"))], .34)
    y = -8.0
    while y < 60: 
        x = px(y); an = math.atan2(px(y + .5) - x, .5); L = R.uniform(.75, 1.0)
        for q in (-.55, .55): w = R.uniform(.9, 1.2); box((w, L - .07, .2), (x + q * 1.05 + R.uniform(-.05, .05), y, height(x + q, y) + .02), "stone", .035, (R.uniform(-.03, .03), R.uniform(-.03, .03), -an + R.uniform(-.07, .07)))
        y += L
    for i, y in enumerate(range(-3, 58, 6)): sd = 1 if i % 2 else -1; x = px(y) + sd * 2.35; lantern(x, y, height(x, y) - .06, .92)
    # colossal stone blades; two of them cross over the path
    for (x, y, L, rx, ry, rz) in ((-7.4, 30, 17, -.05, .37, .15), (7.6, 31.5, 18, .04, -.36, -.1), (-17, 12, 15, .12, -.16, .5), (19, 21, 21, -.08, .13, -.4), (-24, 46, 24, .05, .1, .3), (22, 56, 17, .1, -.22, .2), (-13, 70, 13, -.1, -.12, .4), (34, 82, 30, 0, .06, .2), (-40, 84, 34, .03, -.07, -.1)):
        weigh(put(sword(L, "rock", "rock", 1.6), (x, y, height(x, y) - L * .20), (rx, ry, rz)), .8 if L < 25 else .4)
        for q in range(4): a = R.uniform(0, 6.28); rr = L * R.uniform(.09, .16); rock((x + math.cos(a) * rr, y + math.sin(a) * rr, height(x, y) + .05), R.uniform(.35, .95), "rock", int(x * 7 + q + 99), .7, 3)
    # the mound: a ring of standing stones and one rock with your blade in it
    zc = height(0, 68)
    for k in range(9):
        a = math.radians(-60 + k * 37.5); x, y = math.cos(a) * 7.2, 68 + math.sin(a) * 7.2
        if y < 62.6 or k == 4: continue  # leave the view behind the blade open
        o = rock((x, y, height(x, y) + 1.5), 1.0, "rock", 300 + k, 1.0, 4, .3); o.scale = (.62, .42, 2.0 + .5 * math.sin(k * 2.1)); o.rotation_euler = (0, R.uniform(-.08, .08), a + 1.57)
    o = rock((0, 68, zc + .30), 1.0, "rock", 402, .8, 5, .34); o.scale = (1.35, 1.0, .85); D["blade"] = three((0, 68, zc + .9)); lathe([(0, 0), (3.5, 0), (3.55, .06), (3.5, .16), (0, .16)], (0, 68, zc - .06), mat("stone"), 48)
    # hundreds of plain swords: one mesh, many places
    b = set(bpy.context.scene.objects); proto = merge(sword(.92, "iron", "iron", 1.0), "inst_sword", mat("iron").m); proto["inst"] = 1; I = []; n = 0
    while n < 330:
        x, y = R.uniform(-34, 34), R.uniform(-10, 90); d = abs(x - px(y)); r = math.hypot(x, y - 68)
        if (d < 2.6 and y < 62) or r < 8.6 or R.random() < max(0, abs(x) - 12) / 30: continue
        z = height(x, y); k = R.uniform(.85, 1.35); rot = (R.gauss(0, .13), R.gauss(0, .16), R.uniform(-1.0, 1.0)); o = bpy.data.objects.new("inst", proto.data); o["inst"] = 1; bpy.context.collection.objects.link(o); o.location = (x, y, z - .26 * k); o.rotation_euler = rot; o.scale = (k,) * 3; bpy.context.view_layer.update(); q = o.matrix_world.to_quaternion(); I.append(three((x, y, z - .26 * k)) + [round(q.x, 3), round(q.z, 3), round(-q.y, 3), round(q.w, 3), round(k, 2)]); n += 1
    proto.location = (0, 0, -400); D["inst"]["sword"] = I
    nx, ny = 125, 137; D["ground"] = dict(x0=-62, y0=-24, dx=1.0, dy=1.0, nx=nx, ny=ny, h=[round(height(-62 + i, -24 + j), 2) for j in range(ny) for i in range(nx)]); D["track"] = [round(px(y), 2) for y in range(-24, 113)]
    P = [(px(y), y, height(px(y), y) + h) for y, h in ((-9, 1.25), (0, 1.6), (10, 1.7), (20, 1.7), (30, 1.75), (40, 1.8), (50, 1.85), (57, 1.8), (61.6, 1.75))]; T = [(0, 14, 3.4), (2, 24, 4.6), (1.5, 34, 7), (.5, 44, 8.5), (0, 56, 5.5), (0, 64, 3.8), (0, 68, zc + 2.2), (0, 68, zc + 1.8), (0, 68, zc + 1.75)]; D["path"] = [three(p) for p in P]; D["look"] = [three(p) for p in T]
    lights("a", lambda: sun((.35, -.5, -.8), .22, (.8, .88, 1), 25)); lights("b", lambda: (sun((-.13, -.965, -.205), 5.2, (1, .66, .34), 1.2), sun((.4, .3, -.8), .3, (.8, .9, 1), 30)))
    D["sun"] = dict(dir=three((.13, .965, .205)))
    return dict(a=lambda: sky((.30, .34, .37), (.42, .43, .42), .62), b=lambda: sky((.26, .38, .46), (1.0, .70, .42), .75))

# ── Blader: the forge inside the mountain ─────────────────────────────────
def forge():
    lava = glow("lava", (1, .26, .035), 7.0); fall = glow("lavafall", (1, .30, .045), 9.0); blaze = glow("blaze", (1, .42, .12), 5.0)
    HL.forge_hall(D, lava, fall, blaze, plane, sword, put, weigh, chain, glyph, R)
    def base(k):
        for f in D["fires"]: point((f[0], -f[2], f[1] + .55), 150 * k, (1, .45, .16), .25)
        area((0, -14, 20), (0, 6, 6), 7, 3200, (.50, .68, 1)); area((0, 22, 27), (0, 24, 0), 6, 5200, (.50, .70, 1.0), spread=80); area((0, 56, 28), (0, 56, 0), 5, 3600, (.55, .74, 1.0), spread=50); area((0, 36, 16), (0, 76, 14), 8, 2600, (.6, .75, 1))
    lights("a", lambda: (base(1), area((0, 72, 12.6), (0, 40, 2), 13, 1500, (1, .52, .22)))); lights("b", lambda: (base(1.2), area((0, 72, 12.6), (0, 40, 2), 14, 9000, (1, .62, .30)), point((0, 54.5, 5.5), 900, (1, .60, .26), .5)))
    def st(k):
        def f(): sky((0, 0, 0), (0, 0, 0), 0); lava.set(es=7.0 * k); fall.set(es=10.0 * k); blaze.set(es=5 * k)
        return f
    return dict(a=st(.26), b=st(.40))

# ── Blade Rider: a flight through seven gates above the clouds ────────────
def torii(x, y, z, k, yaw=0, roof=True, star=False):
    b = set(bpy.context.scene.objects); g = mat("gold"); L = mat("lacquer")
    for sx in (-2.6, 2.6):
        box((1.1, 1.1, .5), (sx, 0, .25), "stone", .05); box((.86, .86, .28), (sx, 0, .62), "stone", .04); lathe([(0, 0), (.36, 0), (.33, 3), (.30, 5.6), (0, 5.6)], (sx, 0, .7), L, 28)
        for q in (.02, .62, 4.2): lathe([(.34, 0), (.39, .02), (.39, .18), (.34, .2)], (sx, 0, .72 + q), g, 28)
    for zz, LL, hh, dd in ((5.55, 7.6, .44, .46), (4.35, 6.2, .32, .32)):
        box((LL, dd, hh), (0, 0, zz), "lacquer", .03); [box((.3, dd + .07, hh + .07), (sd * LL / 2, 0, zz), "gold", .025) for sd in (-1, 1)]
    for q in (-1.6, 1.6): box((.2, .24, .8), (q, 0, 4.95), "lacquer", .015)
    if roof:
        rz = lambda x, t: 6.0 + 1.15 * (1 - t) ** 1.25 + .62 * (abs(x) / 4.7) ** 2.6 * (t * .8 + .2)
        for sd in (-1, 1):
            for i in range(24): xx = -4.5 + i * 9 / 23; p = [(xx, sd * (.05 + 2.1 * t), rz(xx, t)) for t in (0, .3, .6, .85, 1)]; tube(p[1:], .095, mat("tile"), res=1); lathe([(0, -.09), (.09, 0), (0, .09)], p[-1], g, 7)
            v = [(-4.62 + 9.24 * i / 20, sd * 2.18 * t, rz(-4.62 + 9.24 * i / 20, t) - .07) for t in (0, .33, .66, 1) for i in range(21)]; me = bpy.data.meshes.new("dk"); me.from_pydata(v, [], [(j * 21 + i, j * 21 + i + 1, (j + 1) * 21 + i + 1, (j + 1) * 21 + i) for j in range(3) for i in range(20)]); o = link(me, "dk", mat("wood")); so = o.modifiers.new("s", "SOLIDIFY"); so.thickness = .06
        tube([(-4.75 + 9.5 * i / 14, 0, rz(-4.75 + 9.5 * i / 14, 0) + .12) for i in range(15)], .17, mat("tile"), res=2); [lathe([(0, -.24), (.24, 0), (0, .24)], (sd * 4.78, 0, rz(4.75, 0) + .2), g, 12) for sd in (-1, 1)]
    rope = [] if not star else [(-2.35 + 4.7 * i / 12, -.3, 4.2 - .5 * math.sin(math.pi * i / 12)) for i in range(13)]
    if rope: tube(rope, .085, mat("rope"), res=1)
    for i in (3, 6, 9) if rope else (): lathe([(0, 0), (.07, -.03), (.06, -.16), (.12, -.62), (0, -.62)], rope[i], mat("rope"), 8)
    objs = new(b); put(objs, (x, y, z), (0, 0, yaw), k)
    if star: gl = glyph("star", 2.6, (0, 0, 0), "gold", .2) + [torus(1.62, .07, (0, 0, 0), "gold", a=64, b=8), torus(1.85, .03, (0, 0, 0), "gold", a=64, b=6)]; put(gl, (x, y - .5 * k, z + 4.95 * k), (0, 0, yaw), k); live("star", gl, (x, y - .5 * k, z + 4.95 * k))
def island(x, y, z, k, seed, trees=8, flat=.55, deep=1.5):
    """A piece of mountain that floats: grassy top, torn rock below."""
    n1, n2 = 56, 22; v, f = [], []; off = Vector((seed * 2.7, seed * 1.3, seed))
    def top(px, py): return .30 * noise.fractal(Vector((px * 1.3, py * 1.3, seed)), 1, 2, 4) * k * .35
    rad = lambda a: k * (1 + .32 * noise.fractal(Vector((math.cos(a) * 1.1, math.sin(a) * 1.1, seed * 3.3)), 1, 2, 4))
    for j in range(n2 + 1):
        t = j / n2
        for i in range(n1):
            a = i / n1 * math.tau; r0 = rad(a); prof = (1 - t) ** .62 * (1 + .10 * math.sin(t * 9)); d = Vector((math.cos(a), math.sin(a), 0)); spike = max(0, noise.fractal(Vector((math.cos(a) * 2.2, math.sin(a) * 2.2, seed)), 1, 2, 3)); r = r0 * prof * (1 + .20 * noise.fractal(Vector((d.x * 2.2, d.y * 2.2, t * 3)) + off, .9, 2.1, 5)); zz = -t ** 1.15 * k * deep * (.8 + .6 * spike); v.append((d.x * r, d.y * r, zz + (.02 if j == 0 else 0)))
    for j in range(n2):
        for i in range(n1): q = (i + 1) % n1; f.append((j * n1 + i, (j + 1) * n1 + i, (j + 1) * n1 + q, j * n1 + q))
    me = bpy.data.meshes.new("isl"); me.from_pydata([(a + x, b + y, c + z) for a, b, c in v], [], f); me.update(); o = link(me, "isl", mat("rock")); o["w"] = .6
    v, f = [(x, y, z + k * .09 + top(0, 0))], []; m2 = 12
    for j in range(1, m2 + 1):
        t = j / m2
        for i in range(n1): a = i / n1 * math.tau; r = rad(a) * t * 1.03; c, d = math.cos(a) * r, math.sin(a) * r; e = max(0, (t - .72) / .28); v.append((x + c, y + d, z + k * .09 * (1 - e ** 2 * 1.9) + top(c / k, d / k) * (1 - e) - e ** 3 * k * .05))
    for i in range(n1): f.append((0, 1 + i, 1 + (i + 1) % n1))
    for j in range(m2 - 1):
        for i in range(n1): q = (i + 1) % n1; f.append((1 + j * n1 + i, 1 + (j + 1) * n1 + i, 1 + (j + 1) * n1 + q, 1 + j * n1 + q))
    me = bpy.data.meshes.new("top"); me.from_pydata(v, [], f); me.update(); o = link(me, "top", mat("turf")); o["w"] = .6
    for q in range(trees):
        a = R.uniform(0, 6.28); r = rad(a) * R.uniform(.25, .84); px_, py_ = math.cos(a) * r, math.sin(a) * r; hh = R.uniform(2.6, 5.4) * (1 if k < 14 else 1.3); PINES.append((x + px_, y + py_, z + k * .09 + top(px_ / k, py_ / k) - .25, hh))
    for q in range(int(3 + k * .35)): a = R.uniform(0, 6.28); r = rad(a) * R.uniform(.5, .95); rock((x + math.cos(a) * r, y + math.sin(a) * r, z + k * .05), R.uniform(.4, 1.1) * (k / 8) ** .5, "rock", seed * 9 + q, .7, 3)
    return z + k * .09
PINES = []
def skyway():
    Y = [0, 34, 74, 114, 156, 198, 240, 292]; path = lambda y: Vector((15 * math.sin(y * .021), y, 34 + 7 * math.sin(y * .026 + .6)))
    gates = []
    for i, y in enumerate((38, 76, 114, 154, 196, 236)):
        p = path(y); k = 2.0 + .12 * i; t = path(y + 2) - path(y - 2); yaw = -math.atan2(t.x, t.y); base = p.z - 2.5 * k; nrm = Vector((math.cos(yaw), math.sin(yaw), 0))
        for sd in (-1, 1): q = p + nrm * sd * 2.6 * k; island(q.x, q.y, base - .55, 4.4, 40 + i * 2 + (sd > 0), 0, deep=2.3)
        torii(p.x, p.y, base - .1, k, yaw, roof=i % 2 == 1); gates.append(three((p.x, p.y, p.z)) + [round(yaw, 3), round(k, 2)])
        for sd in (-1, 1): q = p + nrm * sd * 3.6 * k; PINES.append((q.x, q.y + 1.0, base - .3, 3.2))
    for i, (dx, y, dz, k) in enumerate(((-19, 16, -4, 9), (17, 26, 5, 6), (24, 54, -8, 13), (-24, 62, 6, 10), (-15, 92, -11, 8), (27, 98, 7, 11), (-29, 128, -2, 15), (21, 140, -9, 8), (30, 172, 5, 14), (-20, 178, 10, 8), (-27, 212, -6, 13), (22, 222, 9, 9), (-34, 254, 4, 15), (33, 262, -5, 13), (-52, 90, 16, 20), (56, 150, 20, 24), (-60, 190, 14, 22), (60, 60, 12, 17))):
        p = path(y); zt = island(p.x + dx, y, p.z + dz - 3, k, i + 3, int(4 + k * 1.1))
        if i in (2, 6, 8, 12, 15): x0 = p.x + dx - math.copysign(k * .62, dx); w = k * .16; zz = zt - .25; d0 = -math.copysign(k * .42, dx); o = plane(((x0 + d0 * .9, y - w, zz - 44), (x0 + d0 * .9, y + w, zz - 44), (x0 + d0, y + w * .8, zz), (x0 + d0, y - w * .8, zz)), "wf", mat("cloth"), 3, 12); o.name = f"live_water{i}"
        if i in (3, 5, 10, 13): torii(p.x + dx * .9, y, zt - .1, .62, math.copysign(1.2, -dx), True)
        if i in (0, 2, 6, 8): lantern(p.x + dx * .72, y - 1.5, zt - .1, 1.5)
    # the Cloud Gate itself
    p = path(292); p = Vector((p.x, 292, p.z)); zt = island(p.x, 296, p.z - 13, 27, 77, 0, deep=1.3); K = 4.3; torii(p.x, 292, zt + 1.4, K, 0, True, True); D["gate"] = three((p.x, 292, zt + 1.4 + 2.4 * K)) + [K]
    for q in range(9): box((15 - q * .2, 1.0, .5), (p.x, 283.5 + q * .8, zt - .35 + q * .2), "stone", .04)
    for q in range(26):
        a = R.uniform(0, 6.28); r = R.uniform(15, 23); X, Yy = p.x + math.cos(a) * r, 296 + math.sin(a) * r * .9
        if abs(X - p.x) > 9: PINES.append((X, Yy, zt - .4, R.uniform(5, 9)))
    for sd in (-1, 1): [lantern(p.x + sd * 9.5, 279 + q * 5, zt - .2, 2.0) for q in range(3)]
    # past the gate: hidden until the rider flies through
    seen = set(bpy.context.scene.objects); np0 = len(PINES); zc = HL.citadel(p.x, 478, p.z - 24, island, torii, plane, R, PINES)
    for o in new(seen):
        if not o.name.startswith("live_"): o["g"] = "v"; o["w"] = .45
    D["city"] = three((p.x + 30, 478, zc)); VP = PINES[np0:]; del PINES[np0:]
    # strings of flags between the first gates
    for i, y in enumerate((52, 94, 134, 176, 216)):
        a = path(y) + Vector((-13, -6, 8)); b = path(y) + Vector((13, 8, 9)); L = [a.lerp(b, q / 20) - Vector((0, 0, 3.2 * math.sin(math.pi * q / 20))) for q in range(21)]; tube(L, .05, mat("rope"), res=1)
        for q in range(1, 20): c = L[q]; me = bpy.data.meshes.new("fl"); me.from_pydata([(c.x - .45, c.y, c.z), (c.x + .45, c.y, c.z), (c.x + .40, c.y + .22, c.z - 1.25), (c.x, c.y + .1, c.z - 1.55), (c.x - .40, c.y - .05, c.z - 1.25)], [], [(0, 4, 3, 2, 1)]); link(me, "fl", mat("green" if q % 2 else "gold"), smooth=False)
        for e in (a, b): island(e.x, e.y, e.z - 1.2, 1.5, 200 + i, 1, deep=2.0)
    nd = M("pine", color=(.05, .11, .035, 1), rough=.9); pm = [W.pine(nd, nd, 1, q, 13, .34) for q in (1, 2)]
    I = [[], []]
    for q, (x, y, z, hh) in enumerate(PINES):
        o = bpy.data.objects.new("inst", pm[q % 2]); o["inst"] = 1; bpy.context.collection.objects.link(o); w = hh * R.uniform(.95, 1.2); a = R.uniform(0, 6.28); o.location = (x, y, z); o.scale = (w, w, hh); o.rotation_euler = (0, 0, a); I[q % 2].append(three((x, y, z)) + [round(a, 2), round(w, 2), round(hh, 2)])
    for q in (0, 1): e = bpy.data.objects.new(f"inst_pine{q}", pm[q]); e["inst"] = 1; bpy.context.collection.objects.link(e); e.location = (0, 0, -900); D["inst"][f"pine{q}"] = I[q]
    pv = []
    for x, y, z, hh in VP: pv.append(three((x, y, z)) + [round(R.uniform(0, 6.28), 2), round(hh * 1.1, 2), round(hh, 2)])
    e = bpy.data.objects.new("inst_pinev", pm[0]); e["inst"] = 1; bpy.context.collection.objects.link(e); e.location = (0, 0, -900); D["inst"]["pinev"] = pv
    # other riders, light enough to fly in a flock
    b4 = set(bpy.context.scene.objects); fg = H.rider(FIG, True); bl = [H.blade(.052, .95, .0092, lambda t: (.8 + .3 * math.sin(math.pi * min(1, t * 1.1))) * min(1, (1 - t) / .26) ** .78, .003, 10)] + [H.quill((sd * .02, -.01 + q * .02), (.0 + q * .34) if sd > 0 else math.pi - q * .34, .34 - q * .05, .026, .34 * sd, 0, "gold" if q % 2 == 0 else "enamel", .006, n=6) for sd in (-1, 1) for q in range(4)]
    for o in bl: o.matrix_world = Matrix.Translation((0, -1.9, -.03)) @ Matrix.Rotation(math.pi / 2, 4, "X") @ Matrix.Scale(4, 4) @ o.matrix_world
    bpy.context.view_layer.update(); grp = {}
    for o in fg + bl: k_ = o.data.materials[0].name; grp.setdefault("green" if k_ in ("cloak", "hood", "mantle", "enamel") else "gold" if k_ == "gold" else "steel" if k_ == "blade" else "suit", []).append(o)
    for k_, L_ in grp.items(): q_ = merge(L_, f"inst_mate{k_}", mat(k_).m); q_["inst"] = 1; q_.location = (0, 0, -500); D["inst"][f"mate{k_}"] = [[0, -900 - q, 0, 0, 1, 1] for q in range(9)]; print("MATE", k_, len(q_.data.polygons))
    [bpy.data.objects.remove(o) for o in new(b4) if o.type == "EMPTY"]
    D["gates"] = gates; ys = [-6 + 268 * i / 26 for i in range(27)]; D["path"] = [three(path(y)) for y in ys]; D["look"] = [three(path(y + 20) * .75 + Vector((0, (y + 26) * .25, 36 * .25))) for y in ys]
    lights("a", lambda: (sun((.55, .34, -.62), 5.0, (1, .82, .55), 1.0), sun((-.2, -.7, -.4), .6, (1, .9, .7), 30))); D["sun"] = dict(dir=three((-.55, -.34, .62)))
    return dict(a=lambda: sky((.20, .42, .44), (.86, .80, .60), .85))

# ── Elite Blader: the Crown Court ─────────────────────────────────────────
COLUMNS = {}
def column(x, y, z, H=6.4, r=.46, m="marble"):
    k = (H, r, m); sc = bpy.context.scene
    if k not in COLUMNS:
        b4 = set(sc.objects); _column(0, 0, 0, H, r, m); g = {}; COLUMNS[k] = []
        for o in set(sc.objects) - b4: g.setdefault(o.data.materials[0], []).append(o)
        for mm, L in g.items(): o = merge(L, "col", mm); COLUMNS[k].append(o.data); bpy.data.objects.remove(o)
    for me in COLUMNS[k]: o = bpy.data.objects.new("col", me); bpy.context.collection.objects.link(o); o.location = (x, y, z)
    return z + .56 + H + .86
def _column(x, y, z, H=6.4, r=.46, m="marble"):
    fl = 20; n = fl * 3; zs = [0, .10, .3, H * .5, H - .3, H - .1, H]; v, f = [], []
    for zz in zs:
        t = zz / H; rr = r * (1 - .14 * t ** 1.6); fade = min(1, max(0, min(zz, H - zz) - .08) / .2)
        for i in range(n): k = 1 - (.10 if i % 3 else 0) * fade; a = i / n * math.tau; v.append((x + rr * k * math.cos(a), y + rr * k * math.sin(a), z + .56 + zz))
    for j in range(len(zs) - 1):
        for i in range(n): q = (i + 1) % n; f.append((j * n + i, j * n + q, (j + 1) * n + q, (j + 1) * n + i))
    me = bpy.data.meshes.new("col"); me.from_pydata(v, [], f); me.update(); link(me, "col", mat(m), smooth=False); box((1.36, 1.36, .22), (x, y, z + .11), m, .03); lathe([(0, 0), (.64, 0), (.67, .06), (.65, .13), (.56, .17), (.54, .22), (.6, .28), (.58, .34), (.48, .36)], (x, y, z + .22), mat(m), 32); lathe([(.49, 0), (.55, .02), (.55, .06), (.49, .08)], (x, y, z + .55), mat("gold"), 32)
    T = z + .56 + H; g = mat("gold"); lathe([(r * .84, 0), (r * .95, .02), (r * .95, .07), (r * .86, .10), (r * .9, .34), (r * 1.1, .58), (r * 1.32, .7), (0, .7)], (x, y, T), g, 32)
    for ring, (z0, L, o0) in enumerate(((.08, .34, .16), (.26, .40, .24))):
        for i in range(8):
            a = (i + ring * .5) / 8 * math.tau; vv, ff = [], []
            for q in range(7):
                t = q / 6; rad = r * .92 + o0 * t ** 2.2 + .05 * math.sin(t * math.pi); zz = z0 + L * math.sin(t * 1.9) / math.sin(1.9) - max(0, t - .75) * .4; ww = .15 * math.sin(math.pi * min(1, t * .85 + .1)) ** .7
                for sdd in (-1, 0, 1): aa = a + sdd * ww / rad; rr = rad + (.03 if sdd == 0 else 0); vv.append((x + rr * math.cos(aa), y + rr * math.sin(aa), T + zz))
            for q in range(6): ff += [(q * 3 + c, q * 3 + c + 1, q * 3 + c + 4, q * 3 + c + 3) for c in (0, 1)]
            me = bpy.data.meshes.new("lf"); me.from_pydata(vv, [], ff); me.update(); link(me, "lf", g)
    box((1.3, 1.3, .16), (x, y, T + .78), m, .025); return T + .86
def court():
    zt = 0; Zc = 2.0; C = (0, 66)
    # causeway: jade and marble squares, a gold line on each side
    for j in range(47):
        for i in range(-4, 4): x, y = i + .5, -6 + j + .5; box((.992, .992, .16), (x, y, -.08), "jade" if (i + j) % 2 == 0 and i not in (-1, 0) else "marble", .006)
    for x in (-4.12, 4.12): box((.24, 47, .22), (x, 17.5, -.07), "gold", .015); box((1.7, 47, .30), (x * 1.24, 17.5, -.10), "marble", .03)
    for x in (-2, 2): box((.05, 47, .02), (x, 17.5, .0), "gold", .003)
    weigh([box((11.6, 47.4, 1.6), (0, 17.5, -1.05), "marble", .10), box((9.4, 45, 1.6), (0, 17.5, -2.5), "marble", .3)], .5); box((11.9, 47.7, .16), (0, 17.5, -.42), "gold", .03)
    ys = [-3, 3, 9, 15, 21, 27, 33, 39]
    for y in ys:
        for sd in (-1, 1): T = column(sd * 5.1, y, 0)
    for sd in (-1, 1):
        box((1.15, 43.6, .55), (sd * 5.1, 18, T + .28), "marble", .04); box((1.34, 43.8, .12), (sd * 5.1, 18, T + .60), "gold", .02); box((1.6, 44, .42), (sd * 5.1, 18, T + .86), "marble", .05); box((1.2, 43.7, .06), (sd * 5.1, 18, T + .03), "gold", .01)
        for y in np.arange(-3, 39.1, 3): lathe([(0, 0), (.2, 0), (.24, .05), (.1, .16), (.2, .36), (.1, .52), (.04, .62), (0, .95)], (sd * 5.1, y, T + 1.07), mat("gold"), 12)
    for y in (-3, 15, 33): arch(0, y, T + 1.0, 4.9, .42, .5, "marble", .9, 16); arch(0, y - .02, T + 1.0, 4.72, .10, .56, "gold", .9, 16)
    # stair to the court
    for k in range(12): box((8.6 - k * .06, .74, .20), (0, 41.3 + k * .7, .08 + k * Zc / 12), "marble", .02); box((8.62 - k * .06, .035, .04), (0, 40.93 + k * .7, .165 + k * Zc / 12), "gold", .004)
    for sd in (-1, 1): box((1.2, 9.4, 2.3), (sd * 5.0, 45, .45), "marble", .06); column(sd * 5.1, 41.2, .4, 2.2, .34); column(sd * 5.1, 49.0, 1.6, 2.2, .34)
    # the round court
    def disc(r, z, m, t=.18, bev=.04, seg=96): o = lathe([(0, z), (r - bev, z), (r, z - bev), (r, z - t), (0, z - t)], (*C, 0), mat(m), seg); fix(o.data); return o
    weigh([disc(17.0, Zc - .02, "marble", .5)], 1); [weigh([disc(a, b, "marble", c, .2)], .5) for a, b, c in ((16.4, Zc - .5, 1.6), (13, Zc - 2.0, 1.8), (8, Zc - 3.7, 2.2))]
    for a, r in ((16.6, .1), (12.0, .07), (7.6, .10), (5.2, .05)): lathe([(a - r, Zc - .01), (a - r, Zc + .006), (a + r, Zc + .006), (a + r, Zc - .01)], (*C, 0), mat("gold"), 128, False)
    for k in range(24):  # jade rays in the floor
        a0 = k / 24 * math.tau; a1 = a0 + math.tau / 48; P = [(math.cos(a0) * 7.8, math.sin(a0) * 7.8), (math.cos(a0) * 11.8, math.sin(a0) * 11.8), (math.cos((a0 + a1) / 2) * 11.95, math.sin((a0 + a1) / 2) * 11.95), (math.cos(a1) * 11.8, math.sin(a1) * 11.8), (math.cos(a1) * 7.8, math.sin(a1) * 7.8)]; me = bpy.data.meshes.new("ray"); me.from_pydata([(p[0] + C[0], p[1] + C[1], Zc + .004) for p in P], [], [(0, 1, 2, 3, 4)]); link(me, "ray", mat("jade"), smooth=False)
    for k in range(16):
        a = math.radians(-90 + (k + .5) * 22.5)
        if abs(math.cos(a)) < .3 and math.sin(a) < 0: continue
        T2 = column(C[0] + math.cos(a) * 14.4, C[1] + math.sin(a) * 14.4, Zc, 7.4, .5)
    a0, a1 = math.radians(-58), math.radians(238); n = 80
    for r0, r1, z0, z1, m in ((13.8, 15.0, 0, .55, "marble"), (13.7, 15.1, .55, .67, "gold"), (13.5, 15.3, .67, 1.1, "marble")):
        v, f = [], []
        for i in range(n + 1): a = a0 + (a1 - a0) * i / n; v += [(C[0] + math.cos(a) * r, C[1] + math.sin(a) * r, T2 + z) for r, z in ((r0, z0), (r1, z0), (r1, z1), (r0, z1))]
        for i in range(n):
            for q in range(4): r = (q + 1) % 4; f.append((i * 4 + q, i * 4 + r, i * 4 + 4 + r, i * 4 + 4 + q))
        f += [(0, 1, 2, 3), (n * 4 + 3, n * 4 + 2, n * 4 + 1, n * 4)]; me = bpy.data.meshes.new("ent"); me.from_pydata(v, [], f); fix(me); link(me, "ent", mat(m), smooth=False)
    # dais and stone
    for r, z in ((4.4, .22), (3.6, .44), (2.8, .66)): disc(r, Zc + z, "marble", .22, .035, 72); lathe([(r - .02, Zc + z - .10), (r + .03, Zc + z - .09), (r + .03, Zc + z - .05), (r - .02, Zc + z - .04)], (*C, 0), mat("gold"), 96)
    lathe([(0, 0), (1.35, 0), (1.35, .10), (1.05, .20), (.80, .42), (.72, .72), (.80, .92), (1.0, 1.02), (1.0, 1.14), (.55, 1.20), (0, 1.20)], (*C, Zc + .66), mat("marble"), 8, False); [lathe([(0, -.05), (r, -.05), (r + .03, 0), (r, .05), (0, .05)], (*C, Zc + .66 + z), mat("gold"), 8, False) for r, z in ((1.37, .06), (.76, .62), (1.03, 1.08))]; D["blade"] = three((*C, Zc + 1.85))
    # rings: three round the blade, two round the whole court
    cz = Zc + 5.2
    for q, (r, t) in enumerate(((3.5, .07), (4.1, .055), (4.7, .045))):
        objs = [torus(r, t, (*C, cz), "gold", a=160, b=10)]
        for k in range(24): a = k / 24 * math.tau; objs.append(box((.05, .05, .34 if k % 2 else .20), (C[0] + math.cos(a) * r, C[1], cz + math.sin(a) * r), "gold", .012, (0, -a + math.pi / 2, 0)))
        for k in range(4): a = k / 4 * math.tau + .4 * q; objs.append(lathe([(0, -.2), (.16, 0), (0, .2)], (C[0] + math.cos(a) * r, C[1], cz + math.sin(a) * r), mat("gold"), 8))
        live(f"ring{q}", objs, (*C, cz))
    for q, (r, t) in enumerate(((22, .22), (26, .14))):
        objs = [torus(r, t, (*C, 9), "gold", a=220, b=10)]
        for k in range(48): a = k / 48 * math.tau; objs.append(box((.14, .14, 1.4 if k % 4 == 0 else .7), (C[0] + math.cos(a) * r, C[1], 9 + math.sin(a) * r), "gold", .02, (0, -a + math.pi / 2, 0)))
        live(f"halo{q}", objs, (*C, 9))
    # small temples adrift, and broken marble
    for x, y, z, k in ((-34, 6, -3, 1.6), (62, 38, 0, 1.9), (-46, 44, 6, 2.2), (52, 66, -4, 2.4), (-58, 92, 2, 2.6), (30, -8, -6, 1.3), (62, 112, 12, 2.6)):
        seen = set(bpy.context.scene.objects); HL.tempietto(0, 0, 0, 1, column, R); island(0, 0, -1.25, 7.0, 300 + int(y), 0, deep=1.25); weigh(put(new(seen), (x, y, z), (0, 0, 0), k), .28)
    # the great crown sleeps under the clouds until you raise your blade
    live("crown", HL.great_crown(C, 21.0, -1.6), (*C, 0))
    for k in range(5):  # water falls from the edge of the court
        a = math.radians(-90 + (k + 1) * 60); u = Vector((-math.sin(a), math.cos(a), 0)); e = Vector((C[0] + math.cos(a) * 17.1, C[1] + math.sin(a) * 17.1, Zc - .1)); f_ = Vector((math.cos(a), math.sin(a), 0)); o = plane((e - u * 2.3 + f_ * 1.6 - Vector((0, 0, 34)), e + u * 2.3 + f_ * 1.6 - Vector((0, 0, 34)), e + u * 1.8, e - u * 1.8), "wf", mat("cloth"), 3, 10); o.name = f"live_water{k}"
    # stone guards between the columns
    seen = set(bpy.context.scene.objects); kn = H.knight(FIG); one = merge(kn, "kn", mat("marble").m); [bpy.data.objects.remove(o) for o in new(seen) if o.type == "EMPTY"]; print("KNIGHT", len(one.data.polygons))
    for y in (6, 18, 30):
        for sd in (-1, 1): HL.urn(sd * 5.25, y, 0, R)
    for y in (0, 12, 24, 36):
        for sd in (-1, 1): o = bpy.data.objects.new("kn", one.data); bpy.context.collection.objects.link(o); o.location = (sd * 5.35, y, .44); o.scale = (1.32,) * 3; o.rotation_euler = (0, 0, sd * math.pi / 2); o["w"] = .8; lathe([(0, 0), (.72, 0), (.72, .10), (.62, .16), (.60, .36), (.68, .44), (0, .44)], (sd * 5.35, y, 0), mat("marble"), 8, False); lathe([(.60, 0), (.655, .01), (.655, .06), (.60, .07)], (sd * 5.35, y, .20), mat("gold"), 8, False)
    bpy.data.objects.remove(one)
    for y in ys[:-1]:  # laurel over every guard, banners over the outer side
        for sd in (-1, 1): HL.swag((sd * 4.62, y + .45, T - .10), (sd * 4.62, y + 5.55, T - .10), .95, R); o = plane(((sd * 5.75, y + 4.05, 3.0), (sd * 5.75, y + 1.95, 3.0), (sd * 5.75, y + 1.95, T + .1), (sd * 5.75, y + 4.05, T + .1)), "bn", mat("green"), 10, 22); o.name = f"live_banner{int(y) + 3}{'a' if sd > 0 else 'b'}"
    for y in ys:
        for sd in (-1, 1): D["lamps"].append(three((sd * 4.25, y, .30)) + [.5])
    for k in (-1, 1): D["lamps"].append(three((k * 5.1, 41.2, 3.75)) + [1]); D["lamps"].append(three((k * 5.1, 49.0, 4.95)) + [1])
    D["path"] = [three(p) for p in ((0, -11, 2.1), (0, -4, 1.9), (.4, 6, 1.8), (-.4, 16, 1.8), (.3, 27, 1.85), (0, 37, 1.95), (0, 45, 3.0), (0, 51.5, 3.9), (0, 56.2, 4.0))]; D["look"] = [three(p) for p in ((0, 20, 4.2), (0, 26, 4.2), (-1.5, 26, 4.0), (1.8, 34, 4.4), (0, 48, 5.0), (0, 60, 6.6), (0, 66, 7.6), (0, 66, 6.9), (0, 66, 6.2))]
    lights("a", lambda: sun((-.60, .30, -.60), 5.2, (1, .83, .58), .8)); D["sun"] = dict(dir=three((.60, -.30, .60)))
    def glory():
        sun((.26, -.93, -.27), 5.4, (1, .68, .34), 1.0); sun((-.35, .75, -.55), 1.5, (1, .86, .66), 14); point((C[0], C[1] - 1.8, Zc + 5), 1500, (1, .76, .42), .6)
        for l in D["lamps"]: point((l[0], -l[2], l[1] + .15), 16, (1, .66, .30), .10)
    lights("b", glory)
    return dict(a=lambda: sky((.16, .32, .50), (.95, .84, .66), .9), b=lambda: sky((.10, .26, .24), (1.25, .82, .44), 1.0))

STATES = dict(moor=moor, forge=forge, sky=skyway, court=court)[place](); draft = "draft" in rest
parts = static(); lv = [o for o in s.objects if o.name.startswith("live_") and o.parent is None]; ins = [o for o in s.objects if o.name.startswith("inst_")]
tri = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in s.objects if o.type == "MESH" and not (o.get("inst") and not o.name.startswith("inst_"))); print("TRIS", tri, flush=True)
if "geo" not in rest:
    unwrap(parts); print("UNWRAPPED", flush=True); D["light"] = {}
    for st, setup in STATES.items():
        if "only" in rest and st != rest[rest.index("only") + 1]: continue
        setup()
        for k, L in LIGHT.items():
            for o in L: o.hide_render = k != st
        for o in s.objects:
            if o.name.startswith(("live_banner", "live_ring", "live_halo", "live_water", "live_hammer", "live_crown")) or (st == "a" and o.name.startswith("live_vein")) or (o.parent and o.parent.name.startswith(("live_ring", "live_halo", "live_hammer", "live_crown"))): o.hide_render = True
        D["light"][st] = bake(parts, f"{out}/{place}-{st}", atlas)
for o in ins: o.location = (0, 0, 0); o.rotation_euler = (0, 0, 0)
json.dump(D, open(f"{out}/{place}.data.json", "w"), separators=(",", ":")); export(parts + lv + ins, f"{out}/{place}.glb")
