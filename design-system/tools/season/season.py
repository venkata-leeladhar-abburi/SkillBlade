"""Three pictures for the portal: the Season 5 gate, the empty throne of the Blade King Trials, and the 7:00 duel gong.
blender -b --factory-startup -P season.py -- <season|trials|call> <out.png> <width> <spp>"""
import sys, os
T = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); sys.path[:0] = [T + "/ascent", T + "/ascent/realms"]
import inspect, kit
from lib import *
import worlds as W, hero as H, halls as HL
what, out, w, spp = sys.argv[sys.argv.index("--") + 1:][:4]; w = int(w); R = random.Random(5); FONTS = os.path.normpath(T + "/../../portal/public/fonts/")
h = round(w * (2 / 3 if what == "season" else 5 / 8)); s = reset(w, h, int(spp), alpha=what == "call", exposure=0, threads=int(os.environ.get("THREADS", 7))); s.cycles.sample_clamp_indirect = 4

# ── materials (the hero kit looks them up by name) ─────────
gold = metal("gold", F_GOLD, .16, .30, 3.0, scratches=False); marble = W.marble("marble", .10, .5, (.50, .47, .42, 1), (.86, .85, .81, 1)); steel = metal("blade", (.74, .75, .76, 1), .13, .15, 5)
black = metal("black", (.045, .048, .050, 1), .24, .10, 4, scratches=False); emer = M("emer", color=(.002, .115, .035, 1), rough=.16, coat=1.0, coatr=.03)
n_ = emer.noise(2.2, 6, .6, .4); emer.set(color=emer.mix(emer.rng(n_, .3, .7, 0, 1), (.001, .062, .018, 1), (.004, .19, .055, 1)))
gem = M("gem", color=(.005, .42, .11, 1), rough=.03, trans=.55, ior=1.6, coat=1, coatr=.02, emit=(0, .20, .05, 1), es=.35)
silk = M("silk", color=(.004, .105, .030, 1), rough=.36, sheen=.5, sheenr=.35, sheenc=(.20, .62, .30, 1), aniso=.5)
ivory = M("ivory", color=(.80, .76, .66, 1), rough=.6, sheen=.4)
kit.MATS.clear(); kit.MATS.update(gold=gold, marble=marble, blade=steel, steel=steel, iron=black, enamel=emer, gem=gem, green=silk, leather=black)

def text(body, font, size, dep, bev, off, mat, loc, rz=0.0, fill=True, res=3, rot=None):
    c = bpy.data.curves.new("t", "FONT"); c.body = body; c.font = bpy.data.fonts.load(font, check_existing=True); c.align_x = "CENTER"; c.size = size; c.extrude = dep; c.bevel_depth = bev; c.bevel_resolution = res; c.offset = off; c.resolution_u = 24; c.materials.append(mat.m)
    if not fill: c.fill_mode = "NONE"
    o = bpy.data.objects.new("t", c); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot or (math.pi / 2, 0, rz); return o
def paint(strength, top, mid, low, sun_dir=None, glow_c=(1, .72, .36, 1), glow_k=1.0, clouds=.7, up=.75, tight=2.6):
    """Procedural sky, seen and reflected."""
    nt = s.world.node_tree; q = M.__new__(M); q.m, q.nt, q.b = s.world, nt, None; g = q.n("TexCoord", "Generated"); d = q.n("SeparateXYZ", 2, None, i0=g)
    c = q.ramp(q.rng(d, -.05, up, 0, 1), [(0, low), (.10, low), (.38, mid), (1, top)]); cl = q.rng(q.noise(2.6, 11, .60, .5, q.n("Mapping", 0, None, Vector=g, Scale=(1, 1, 3.4))), .47, .70, 0, clouds); c = q.mix(cl, c, (1, .80, .60, 1))
    if sun_dir: a = q.n("VectorMath", 1, {"operation": "DOT_PRODUCT"}, i0=g, i1=tuple(Vector(sun_dir).normalized())); c = q.mix(q.math("MULTIPLY", q.math("POWER", q.rng(a, .55, 1, 0, 1), tight), glow_k, True), c, glow_c); c = q.mix(q.rng(a, .985, .999, 0, 1), c, (5.0, 3.6, 1.9, 1))
    bg = nt.nodes["Background"]; nt.links.new(c, bg.inputs[0]); bg.inputs[1].default_value = strength
def collect(fn, name):
    """Build once, then place copies that share the mesh."""
    old = set(bpy.data.objects); fn(); c = bpy.data.collections.new(name)
    for o in set(bpy.data.objects) - old: [k.objects.unlink(o) for k in list(o.users_collection)]; c.objects.link(o)
    return c
def place(c, loc, rot=(0, 0, 0), k=1.0): e = bpy.data.objects.new("i", None); e.instance_type = "COLLECTION"; e.instance_collection = c; e.location = loc; e.rotation_euler = rot; e.scale = (k,) * 3; bpy.context.collection.objects.link(e); return e
def sheet(fn, nu, nv, mat, thick=.0, name="cloth"):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(fn(i / (nu - 1), j / (nv - 1))) for j in range(nv) for i in range(nu)], [], [(j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu - 1)]); me.update(); o = link(me, name, mat)
    if thick: m = o.modifiers.new("s", "SOLIDIFY"); m.thickness = thick; m.offset = 0
    return o

# ── the Skillblade Z, traced point by point from brand/skillblade-z.webp (picture pixels, y down) ──
Z_GREEN = ([(424, 30), (1619, 30), (862, 768), (825, 466), (1000, 290), (200, 290)], [(720, 540), (762, 862), (665, 955), (1491, 955), (1212, 1226), (54, 1226)]); Z_GOLD = ([(568, 443), (777, 443), (598, 624), (385, 624)], [(1120, 618), (1346, 618), (1125, 831), (897, 831)])
def z_unit(P, W_): return [((x - 836) / 1565 * W_, (628 - y) / 1565 * W_) for x, y in P]
def inset(P, d):
    """Move every side of a polygon inwards by d."""
    ar = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1])); P = P if ar > 0 else P[::-1]; o = []
    for i in range(len(P)):
        a, b, c = Vector(P[i - 1]), Vector(P[i]), Vector(P[(i + 1) % len(P)]); u, v = (b - a).normalized(), (c - b).normalized(); n1, n2 = Vector((-u.y, u.x)), Vector((-v.y, v.x)); m = (n1 + n2) / max(.12, 1 + n1.dot(n2)); o.append(tuple(b + m * d))
    return o
def facets(P, steps, mats, back=None, gap=0.0):
    """A blade plate. steps = [(inset, height)...] from the outline inwards; mats[i] covers the band between two steps, the last one the middle. Faces -y."""
    rings = [inset(P, gap + d) for d, _ in steps]; n = len(P); v, f, mi = [], [], []
    for r, (_, z) in zip(rings, steps): v += [(x, -z, y) for x, y in r]
    for k in range(len(steps) - 1):
        for i in range(n): f.append((k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i)); mi.append(k)
    f.append(tuple((len(steps) - 1) * n + i for i in range(n))); mi.append(len(steps) - 1)
    if back is not None:
        q = len(v); v += [(x, back, y) for x, y in rings[0]]; [f.append((q + i, q + (i + 1) % n, (i + 1) % n, i)) or mi.append(len(steps)) for i in range(n)]; f.append(tuple(q + i for i in range(n))[::-1]); mi.append(len(steps))
    me = bpy.data.meshes.new("plate"); me.from_pydata(v, [], f); me.update(); o = link(me, "plate", None, smooth=False)
    for m in mats: me.materials.append(m.m)
    for p_, i in zip(me.polygons, mi): p_.material_index = i
    b = o.modifiers.new("b", "BEVEL"); b.width = .022; b.segments = 2; b.limit_method = "ANGLE"; b.angle_limit = math.radians(12); return o

# ── marigolds ─────────────────────────────────────────────
FLOWER, LEAF, PETAL = [], [], []
def flowers():
    for i, c in enumerate(((.92, .20, .006, 1), (.98, .42, .015, 1), (.85, .12, .004, 1))):
        m = M(f"mari{i}", color=c, rough=.72, sss=.12, sheen=.3); me = bpy.data.meshes.new("pom"); v, fc = [], []  # layered ruffled petals
        for ring, (n, a0) in enumerate(((18, .05), (18, .32), (15, .60), (13, .88), (9, 1.14), (5, 1.38))):
            for k in range(n):
                for sg in (1, -1):
                    t = (k + ring * .5) / n * math.tau; e = lambda th, dt, r: (r * math.cos(th) * math.cos(t + dt), r * math.cos(th) * math.sin(t + dt), sg * r * math.sin(th) * .8); q = len(v); dd = 3.0 / n; v += [e(a0, 0, .45), e(a0, -dd, .90), e(a0 + .10, -dd * .5, 1.04), e(a0 + .14, 0, .98), e(a0 + .10, dd * .5, 1.04), e(a0, dd, .90)]; fc += [(q, q + 1, q + 2, q + 3), (q, q + 3, q + 4, q + 5)]
        me.from_pydata(v, [], fc); me.materials.append(m.m); FLOWER.append(me)
        pt = bpy.data.meshes.new("pt"); pt.from_pydata([(-.5, 0, .14), (-.2, -.36, 0), (.35, -.30, .03), (.6, 0, .18), (.35, .30, .02), (-.2, .36, 0), (.05, 0, -.10)], [], [(6, k, (k + 1) % 6) for k in range(6)]); pt.materials.append(m.m); [setattr(q, "use_smooth", True) for q in pt.polygons]; PETAL.append(pt)
    leafm = M("mango", color=(.015, .12, .02, 1), rough=.4, coat=.3); lf = bpy.data.meshes.new("ml"); lf.from_pydata([(0, 0, 0), (-.16, .02, -.38), (0, -.05, -.42), (.16, .02, -.38), (0, 0, -1)], [], [(0, 1, 2), (0, 2, 3), (1, 4, 2), (2, 4, 3)]); lf.materials.append(leafm.m); LEAF.append(lf)
def put(me, p, k, rot): o = bpy.data.objects.new("f", me); o.location = p; o.scale = (k,) * 3; o.rotation_euler = rot; bpy.context.collection.objects.link(o); return o
def spin(): return [R.uniform(0, 6.28) for _ in range(3)]
def pom(p, r, m): put(FLOWER[m], p, r, spin())
def leafs(p, k, n=3): [put(LEAF[0], p, k, (R.uniform(-.1, .25), (i - (n - 1) / 2) * .5, R.uniform(-.3, .3))) for i in range(n)]
def garland(p, q, drop, r=.095):
    p, q = Vector(p), Vector(q); L = (q - p).length * (1 + 2.2 * (drop / (q - p).length) ** 2); n = max(3, int(L / (r * 1.45)))
    for i in range(n + 1): t = i / n; pom(p.lerp(q, t) - Vector((0, 0, 4 * drop * t * (1 - t))), r * R.uniform(.92, 1.1), 0 if (i // 4) % 2 == 0 else 1)
def tassel(p, L, r=.10):
    n = int(L / (r * 1.5)); [pom(Vector(p) - Vector((0, 0, i * r * 1.5)), r * (1 if i < n - 1 else 1.5), 0 if (i // 3) % 2 == 0 else 1) for i in range(n)]; leafs(Vector(p) - Vector((0, 0, n * r * 1.5)), .30)
def rays(loc, size, color, k, seed, inner=.1, freq=2.6, name="cardrays"):
    """Light fanning out from one point: additive, brighter near the source."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); q = M.__new__(M); q.m, q.nt, q.b = m, nt, None; g = q.co("Object"); x, z = q.n("SeparateXYZ", 0, None, i0=g), q.n("SeparateXYZ", 1, None, i0=g)
    r = q.math("SQRT", q.math("ADD", q.math("MULTIPLY", x, x), q.math("MULTIPLY", z, z))); dv = q.n("CombineXYZ", 0, None, X=q.math("DIVIDE", x, r), Y=q.math("DIVIDE", z, r), Z=seed); n = q.n("TexNoise", 0, None, Vector=dv, Scale=freq, Detail=5, Roughness=.62)
    f = q.math("MULTIPLY", q.math("POWER", q.rng(r, 0, size / 2, 1, 0), 1.7), q.math("ADD", inner, q.rng(n, .46, .72, 0, 1))); e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = color; nt.links.new(q.math("MULTIPLY", f, k), e.inputs[1]); t = nt.nodes.new("ShaderNodeBsdfTransparent"); ad = nt.nodes.new("ShaderNodeAddShader"); nt.links.new(t.outputs[0], ad.inputs[0]); nt.links.new(e.outputs[0], ad.inputs[1]); o_ = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(ad.outputs[0], o_.inputs[0])
    a = size / 2; me = bpy.data.meshes.new("cr"); me.from_pydata([(-a, -a, 0), (a, -a, 0), (a, a, 0), (-a, a, 0)], [], [(0, 1, 2, 3)]); me.materials.append(m); o = link(me, "cr", None, loc); o.rotation_euler = (math.pi / 2, 0, 0); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False

# ── 1. Season 5: a numeral forged from blades, in front of a sun of blades ──
FIVE = ([(.3, 10), (6.6, 10), (5.0, 8.0), (2.2, 8.0)], [(.3, 10), (2.2, 8.0), (2.2, 6.4), (.1, 4.4)], [(.1, 4.4), (2.2, 6.4), (4.75, 6.4), (5.95, 5.35), (4.95, 4.4)], [(5.95, 5.35), (7.15, 4.3), (7.15, 2.0), (5.95, .95), (4.95, 2.0), (4.95, 4.4)], [(5.95, .95), (4.75, 0), (1.5, 0), (-.15, 1.25), (-.55, 3.1), (1.95, 2.0), (4.95, 2.0)])
def season():
    s.view_settings.look = "AgX - High Contrast"; s.view_settings.exposure = float(os.environ.get("EV", .1)); flowers()
    SUN = (.0594, 1, .0812); paint(.62, (.006, .060, .055, 1), (.34, .150, .075, 1), (1, .34, .07, 1), SUN, (1.6, .72, .20, 1), 1.0, .40, .42, 7.0)  # the sun stands exactly behind the 5
    sb = H.ball(5.2, (-1.7 + 59.4, -27 + 1000, 4.5 + 81.2)); sb.data.materials.append(M("glowsun", color=(0, 0, 0, 1), emit=(1, .80, .50, 1), es=60).m); sb.visible_diffuse = sb.visible_glossy = sb.visible_shadow = False
    sun((-.30, -.86, -.34), 8.0, (1, .62, .28), .8)
    fl_ = W.marble("mtile", .075, .30, (.40, .37, .32, 1), (.84, .81, .75, 1), True); deep = W.marble("mdark", .05, .6, (.45, .32, .10, 1), (.004, .035, .014, 1), True); bs = metal("bsteel", (.060, .064, .068, 1), .17, .06, 2.2, scratches=False); grind = metal("grind", (.16, .17, .175, 1), .20, .06, 2.2, scratches=False); pol = metal("pol", (1.0, .69, .27, 1), .11, .10, 3.0, scratches=False)
    jewel = M("jewel", rough=.07, coat=1, coatr=.02, trans=.0, spec=.7); q = jewel.noise(1.1, 7, .6, 1.2); jewel.set(color=jewel.mix(jewel.rng(q, .3, .7, 0, 1), (.0008, .050, .016, 1), (.004, .24, .070, 1)), emit=(.0, .16, .045, 1), es=.10)
    def slab(r, z, m, t=.3, bev=.03, seg=256, y=0): return lathe([(0, z), (r - bev, z), (r, z - bev), (r, z - t), (0, z - t)], (0, y, 0), m, seg)
    slab(60, 0, fl_, .1)
    ringf = lambda a, b, m, z=.012: lathe([(a, -.01), (a, z), (b, z), (b, -.01)], (0, 1.2, 0), m, 256, False)
    ringf(7.5, 8.5, deep, .006)
    for a in (7.42, 8.5, 8.0, 13.5): ringf(a, a + (.08 if a != 8.0 else .03), pol, .012)
    for k in range(60): a = k / 60 * math.tau; q = [(-.07, 7.62), (0, 7.52 + (.80 if k % 5 == 0 else .40)), (.07, 7.62)][::-1]; prism([(x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a) + 1.2) for x, y in q], .02, (0, 0, .004), pol, .002, 1, axis="Z")
    for k in range(24): a = (k + .5) / 24 * math.tau; box((.03, 26, .012), (math.cos(a) * 21.6, 1.2 + math.sin(a) * 21.6, .001), pol, .002, (0, 0, a - math.pi / 2))
    # dais
    top = 0
    for k, r in enumerate((6.6, 5.95, 5.3)): top += .34; slab(r, top, marble, .34, .03, 256, 1.2); lathe([(r - .012, -.12), (r + .022, -.115), (r + .022, -.07), (r - .012, -.065)], (0, 1.2, top), pol, 256)
    box((7.9, 2.9, .62), (.1, 1.0, top + .31), bs, .04); box((8.0, 3.0, .07), (.1, 1.0, top + .60), pol, .014); box((8.0, 3.0, .07), (.1, 1.0, top + .05), pol, .014); Z0 = top + .64
    # the numeral
    e = bpy.data.objects.new("five", None); bpy.context.collection.objects.link(e); old = set(bpy.data.objects)
    for P in FIVE:
        P = [(x - 3.3, z) for x, z in P]; facets(P, [(0, .60), (.10, .80), (.12, .77), (.38, 1.02), (.40, 1.10), (.455, 1.10), (.47, 1.0), (.82, 1.34)], [pol, bs, grind, pol, pol, pol, jewel, jewel, bs], 1.0, .045)
    B = [(.3, 10), (6.6, 10), (5.0, 8.0), (2.2, 8.0), (2.2, 6.4), (4.75, 6.4), (7.15, 4.3), (7.15, 2.0), (4.75, 0), (1.5, 0), (-.15, 1.25), (-.55, 3.1), (1.95, 2.0), (4.95, 2.0), (4.95, 4.4), (.1, 4.4)]; prism(inset([(x - 3.3, z) for x, z in B], .16), 1.4, (0, .12, 0), pol, .01, 2)
    for o in set(bpy.data.objects) - old: o.parent = e
    e.location = (.1, .55, Z0); e.rotation_euler = (0, 0, math.radians(-13)); HZ = Z0 + 5.3; HY = 3.3
    # the sun of blades
    def bl():
        n = 40; L = 1; v, f = [], []
        for i in range(n + 1):
            t = i / n; wd = (.72 + .28 * math.sin(min(1, t / .75) * math.pi * .5)) * min(1, (1 - t) / .24) ** .9 if t < 1 else .001; v += [(-wd, 0, t), (-wd * .55, -.6 * min(1, (1 - t) * 6), t), (0, -1.0 * min(1, (1 - t) * 6), t), (wd * .55, -.6 * min(1, (1 - t) * 6), t), (wd, 0, t), (0, .8 * min(1, (1 - t) * 6), t)]
        for i in range(n): f += [(i * 6 + k, i * 6 + (k + 1) % 6, i * 6 + 6 + (k + 1) % 6, i * 6 + 6 + k) for k in range(6)]
        me = bpy.data.meshes.new("b"); me.from_pydata(v, [], f); [me.materials.append(m.m) for m in (pol, steel, bs)]; return me
    shape = bl(); alt = shape.copy(); 
    for i, p_ in enumerate(shape.polygons): p_.material_index = 0
    for i, p_ in enumerate(alt.polygons): p_.material_index = 0 if i % 6 in (0, 3) else 1
    N = 48
    for k in range(N):
        a = k / N * math.tau; kind = k % 4; me, L, wd = (alt, 2.9, .27) if kind == 0 else (shape, 1.45, .13) if kind % 2 else (shape, 2.3, .19); r0 = 6.15
        if k in (0, 1, N - 1): continue
        o = bpy.data.objects.new("ray", me); bpy.context.collection.objects.link(o); o.location = (math.sin(a) * r0, HY, HZ + math.cos(a) * r0); o.rotation_euler = (0, a, 0); o.scale = (wd, .10, L)
        if kind == 0: g = H.gem(.19, (0, 0, 0), sx=.8, sz=1.3); g.location = (math.sin(a) * 6.0, HY - .24, HZ + math.cos(a) * 6.0); g.rotation_euler = (0, a, 0); q = H.ring(.20, .035, (0, 0, 0), "gold", (math.pi / 2, 0, 0)); q.location = (math.sin(a) * 6.0, HY - .22, HZ + math.cos(a) * 6.0)
    for r, t, m in ((6.0, .17, "gold"), (5.62, .05, "gold"), (6.34, .045, "gold")): H.ring(r, t, (0, HY, HZ), m, a=256, b=20)
    MZ = HZ + 6.35; c40 = [(math.cos(i / 96 * math.tau), math.sin(i / 96 * math.tau)) for i in range(96)]; prism([(x * 1.28, z * 1.28) for x, z in c40], .34, (0, HY - .12, MZ), bs, .05, 4); H.ring(1.27, .085, (0, HY - .30, MZ), "gold", a=160, b=16); H.ring(1.10, .025, (0, HY - .30, MZ), "gold", a=160, b=10)
    for P, m in [(P, emer) for P in Z_GREEN] + [(P, gold) for P in Z_GOLD]: P = z_unit(P, 1.62); Q = inset(P, .042); prism(P, .16, (0, HY - .34, MZ), pol, .012, 3, holes=[Q[::-1]]); prism(Q, .10, (0, HY - .34, MZ), m, .004, 2)
    for sd in (-1, 1): box((.5, .5, 5.0), (sd * 4.6, HY + .3, HZ - 6.2), bs, .05); box((.56, .56, .08), (sd * 4.6, HY + .3, top + .2), pol, .01)
    # arena: we stand inside, two storeys of arches wrap round us
    C, r0, N = (0, -3.0), 25.0, 52; wdt = 2 * r0 * math.sin(math.pi / N)
    def tier(z, hh, hw, spr):
        a = [(-hw, .0)] + [(-hw * math.cos(t), spr + hw * math.sin(t)) for t in (i / 24 * math.pi for i in range(25))] + [(hw, 0)]
        def bay():
            prism([(-wdt / 2 - .05, 0), (wdt / 2 + .05, 0), (wdt / 2 + .05, hh), (-wdt / 2 - .05, hh)], 1.3, (0, .4, 0), marble, .012, 2, holes=[a[::-1]])
            p2 = [(q[0] * 1.13, q[1] if q[1] <= 0 else (q[1] if q[1] < spr else spr + (q[1] - spr) * 1.13)) for q in a]; prism(p2, .10, (0, -.28, 0), gold, .02, 2, holes=[a[::-1]]); box((.34, .36, .46), (0, -.32, spr + hw + .10), marble, .03)
            lathe([(0, 0), (.36, 0), (.36, .12), (.27, .2), (.27, .3), (.23, hh * .5), (.215, hh - .5), (0, hh - .5)], (-wdt / 2, -.35, 0), marble, 28); lathe([(.21, 0), (.24, .03), (.24, .09), (.24, .18), (.33, .42), (.36, .5), (0, .5)], (-wdt / 2, -.35, hh - .5), gold, 24)
        c = collect(bay, f"bay{z}")
        for i in range(N):
            t = i / N * math.tau; x, y = C[0] + math.sin(t) * r0, C[1] + math.cos(t) * r0
            if y > -14: place(c, (x, y, z), (0, 0, -t))
        lathe([(r0 + 1, 0), (r0 - .55, 0), (r0 - .55, .16), (r0 - .7, .24), (r0 - .82, .42), (r0 - .82, .56), (r0 + 1, .56)], (*C, z + hh), marble, 256); lathe([(r0 - .56, .08), (r0 - .64, .11), (r0 - .64, .19), (r0 - .56, .2)], (*C, z + hh - .02), gold, 256)
    tier(1.4, 3.9, .98, 1.95); tier(5.86, 2.9, .84, 1.30); lathe([(r0 + 1, 1.4), (r0 - 1.0, 1.4), (r0 - 1.0, .95), (r0 - 1.7, .95), (r0 - 1.7, .48), (r0 - 2.4, .48), (r0 - 2.4, 0), (r0 + 1, 0)], (*C, 0), marble, 256)
    # marigolds: swags on the plinth, two bowls, petals on the floor and in the air
    xs = [-3.7, -1.17, 1.37, 3.9]
    for a, b in zip(xs, xs[1:]): garland((a, -.60, top + .60), (b, -.60, top + .60), .24, .125)
    for x in xs: tassel((x, -.64, top + .60), .52, .12)
    for sd in (-1, 1):
        X, Yp = sd * 7.6, -3.2; lathe([(0, 0), (.62, 0), (.62, .10), (.50, .14), (.42, .26), (.36, .40), (.33, 1.5), (.40, 1.66), (.52, 1.74), (.52, 1.86), (0, 1.86)], (X, Yp, 0), bs, 96); [lathe([(r - .02, 0), (r + .02, .012), (r + .02, .05), (r - .02, .062)], (X, Yp, z), pol, 96) for r, z in ((.62, .03), (.37, .42), (.52, 1.77))]
        lathe([(0, 0), (.30, 0), (.30, .05), (.13, .14), (.13, .24), (.46, .42), (.76, .74), (.82, .80), (.86, .86), (.78, .86), (0, .74)], (X, Yp, 1.86), pol, 128)
        for i in range(95): a = i * 2.39996; q = (i / 95) ** .5 * .84; pom((X + math.cos(a) * q, Yp + math.sin(a) * q, 2.62 + .62 * (1 - (q / .9) ** 2) ** .8), .165, (0, 1, 0, 2, 1)[i % 5])
    for i in range(230): r_, a = 9.5 * R.uniform(0, 1) ** .5, R.uniform(0, 6.28); put(R.choice(PETAL), (math.cos(a) * r_, -9.5 + math.sin(a) * r_ * .7, .045), R.uniform(.09, .15), (R.uniform(-.3, .3), R.uniform(-.3, .3), R.uniform(0, 6)))
    for i in range(170): put(R.choice(PETAL), (R.uniform(-11, 11), R.uniform(-17, 5), R.uniform(.5, 14)), R.uniform(.08, .16), spin())
    dust = M("glowdust", color=(0, 0, 0, 1), emit=(1, .62, .22, 1), es=5); dm = bpy.data.meshes.new("d"); dm.from_pydata([(0, 0, 1), (1, 0, 0), (0, 1, 0), (-1, 0, 0), (0, -1, 0), (0, 0, -1)], [], [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 1), (5, 2, 1), (5, 3, 2), (5, 4, 3), (5, 1, 4)]); dm.materials.append(dust.m)
    for i in range(520): a = R.uniform(0, 6.28); q = 2 + 10 * R.uniform(0, 1) ** .7; put(dm, (math.cos(a) * q, R.uniform(-15, 4), max(.3, HZ - 1 + math.sin(a) * q)), R.uniform(.008, .026), spin()).visible_shadow = False
    # light
    rays((.35, 7, 7.2), 52, (1, .42, .10, 1), .60, 3.3, .04, 3.4); rays((.2, -1.4, 6.9), 40, (1, .52, .18, 1), .10, 8.1, .0, 4.0, "cardrays2")
    for q, (x, y, z, ww, hh, st) in enumerate(((0, 32, 4, 110, 12, .42), (-15, 14, 1.4, 26, 3.4, .30), (15, 14, 1.4, 26, 3.4, .30))): W.card((x, y, z), (ww, hh), (math.pi / 2, 0, 0), (1, .52, .22, 1), st, 5 / ww, (.25, .5), (.36, .72), q + 2)
    area((-10, -16, 12), (0, 0, 5), 5, 1500, (1, .92, .80), size_y=12); area((11, -12, 9), (0, 0, 6), 2.2, 1500, (.80, .93, 1), size_y=12); area((0, -24, 3), (0, 0, 5), 9, 260, (.72, .90, 1)); area((-7, 3.2, 14), (0, .6, 7), 2.5, 900, (1, .74, .42))
    camera((-1.7, -27, 4.1), (.15, 0, 6.15), 39.5, fstop=.8, focus=(0, -.4, 6)); W.haze((1, .42, .14, 1), 36, 60, .20, .45)

# ── 2. The empty throne ───────────────────────────────────
def trials():
    s.view_settings.exposure = .15; world((.86, .80, .68, 1), .26)
    white = W.marble("white", .12, .8, (.50, .46, .38, 1), (.82, .80, .75, 1), True); floor = W.marble("fl", .05, .6, info=True); deep = W.marble("deep", .05, .9, (.42, .30, .10, 1), (.004, .050, .018, 1), True)
    velvet = M("velvet", color=(.003, .072, .022, 1), rough=.8, sheen=1.0, sheenr=.3, sheenc=(.10, .50, .20, 1))
    for i in range(-7, 8):
        for j in range(-8, 5): box((1.19, 1.19, .1), (i * 1.2, j * 1.2, -.05), deep if (i + j) % 2 else floor, .005)
    # marble dais, four round steps
    TZ = 0
    for k, r in enumerate((4.3, 3.65, 3.0, 2.35)): TZ = .24 * (k + 1); lathe([(0, TZ), (r - .03, TZ), (r, TZ - .03), (r, TZ - .22), (r - .02, TZ - .24), (0, TZ - .24)], (0, .4, 0), marble, 200); lathe([(r, -.075), (r + .012, -.07), (r + .012, -.045), (r, -.04)], (0, .4, TZ), gold, 200)
    # apse: ribs of pale marble with gold seams, two columns, an opening for the light above
    for i in range(-13, 14):
        a = i / 13 * 1.35; r = 6.1 + .14 * (i % 2); x, y = math.sin(a) * r, .6 + math.cos(a) * r * .80; box((.66, .4, 9), (x, y, 4.4), white, .04, (0, 0, -a)); b = a + .052; box((.03, .05, 9), (math.sin(b) * 5.95, .6 + math.cos(b) * 5.95 * .80, 4.4), gold, .004, (0, 0, -b))
    kit.AVG["marble"] = kit.AVG["marble"]
    src = open(T + "/ascent/realms/scenes.py").read(); a = src.index("def _column"); ns = dict(globals()); ns["mat"] = kit.mat; ns["box"] = lambda size, loc, m, bevel=.02, rot=(0, 0, 0): box(size, loc, kit.mat(m) if isinstance(m, str) else m, bevel, rot); exec(src[a:src.index("def court():")], ns)
    for x in (-4.9, 4.9): ns["_column"](x, 2.4, 0, 6.6, .46)
    # throne: black steel frame, gold mouldings, emerald velvet
    B = [(-.98, 0), (-1.02, 2.45), (-1.16, 2.62), (-1.10, 2.95), (-.78, 3.15), (-.52, 3.62), (0, 4.25), (.52, 3.62), (.78, 3.15), (1.10, 2.95), (1.16, 2.62), (1.02, 2.45), (.98, 0)]; Yb = 1.25
    def ins(P, k, cz=2.0): return [(x * k, cz + (z - cz) * k) for x, z in P]
    prism(B[::-1], .34, (0, Yb, TZ), black, .05, 4); V = [(-.72, .95), (-.76, 2.45), (-.60, 2.95), (-.34, 3.28), (0, 3.62), (.34, 3.28), (.60, 2.95), (.76, 2.45), (.72, .95)]
    tube([(x * 1.0, Yb - .19, TZ + z) for x, z in [(-1.0, .1)] + B[1:-1] + [(1.0, .1)]], .030, gold)
    def edge(P, r, y): c = bpy.data.curves.new("e", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 5; q = c.splines.new("POLY"); q.points.add(len(P) - 1); q.use_cyclic_u = True; [setattr(q.points[i], "co", (x, y, TZ + z, 1)) for i, (x, z) in enumerate(P)]; c.materials.append(gold.m); o = bpy.data.objects.new("e", c); bpy.context.collection.objects.link(o)
    edge(V, .038, Yb - .19); inside = lambda x, z: min(((b[0] - a_[0]) * (z - a_[1]) - (b[1] - a_[1]) * (x - a_[0])) / math.hypot(b[0] - a_[0], b[1] - a_[1]) for a_, b in zip(V[::-1], V[::-1][1:] + V[::-1][:1]))
    nu, nv = 150, 260; v, f = [], []; ok = lambda x, z: inside(x, z) > -.012  # tufted velvet
    G = {}
    for j in range(nv):
        for i in range(nu):
            x, z = -.78 + 1.56 * i / (nu - 1), .93 + 2.71 * j / (nv - 1); d = inside(x, z)
            if d < -.012: continue
            p, q = (x / .30 + z / .36), (x / .30 - z / .36); t = (abs(math.sin(p * math.pi / 2)) * abs(math.sin(q * math.pi / 2))) ** .45; G[i, j] = len(v); v.append((x, -.10 * t * min(1, max(0, d) / .10) ** .5, z))
    for (i, j), k in G.items():
        if (i + 1, j) in G and (i, j + 1) in G and (i + 1, j + 1) in G: f.append((k, G[i + 1, j], G[i + 1, j + 1], G[i, j + 1]))
    me = bpy.data.meshes.new("tuft"); me.from_pydata(v, [], f); me.update(); link(me, "tuft", velvet, (0, Yb - .175, TZ))
    for a in range(-6, 7):
        for b in range(-2, 24):
            x, z = (a + b) * .30, (b - a) * .36 * 1.0
            if .95 < z < 3.6 and inside(x, z) > .07: H.ball(.022, (x, Yb - .185, TZ + z)).data.materials.append(gold.m)
    # sunburst of blades at the top, one emerald
    for k in range(13): a = math.pi * (.5 + (k - 6) / 6 * .62); L = .95 if k % 2 == 0 else .62; o = H.quill((math.cos(a) * .20, math.sin(a) * .20), a, L, .062, 0, 0, "gold" if k % 2 == 0 else "blade", .03, .6); o.location = (0, Yb - .10, TZ + 4.02)
    g = H.gem(.235, (0, 0, 0), sx=.9, sz=1.05); g.location = (0, Yb - .26, TZ + 4.02); o = H.ring(.235, .040, (0, Yb - .24, TZ + 4.02), "gold"); prism([(math.cos(i / 40 * math.tau) * .30, math.sin(i / 40 * math.tau) * .30) for i in range(40)], .22, (0, Yb - .13, TZ + 4.02), black, .03)
    for sd in (-1, 1): lathe([(0, 0), (.07, .0), (.09, .06), (.05, .12), (.10, .26), (.07, .40), (0, .62)], (sd * 1.13, Yb, TZ + 2.93), gold, 32)
    # seat, arms, legs
    box((2.05, 1.65, .62), (0, .45, TZ + .33), black, .05); box((2.12, 1.72, .07), (0, .45, TZ + .06), gold, .015); box((2.12, 1.72, .06), (0, .45, TZ + .64), gold, .015)
    for x in (-.5, .5): prism([(x - .40, TZ + .15), (x + .40, TZ + .15), (x + .40, TZ + .53), (x - .40, TZ + .53)], .03, (0, -.385, 0), emer, .01); edge([(x - .40, .15), (x + .40, .15), (x + .40, .53), (x - .40, .53)], .016, -.40)
    c = box((1.62, 1.45, .24), (0, .42, TZ + .80), velvet, .11, seg=6); SZ = TZ + .92
    for sd in (-1, 1):
        x = sd * .98; box((.24, 1.50, .15), (x, .42, TZ + 1.45), black, .045); box((.17, 1.30, .07), (x, .44, TZ + 1.545), velvet, .03); box((.20, .22, .80), (x, -.24, TZ + 1.02), black, .03); o = lathe([(0, -.15), (.17, -.15), (.19, -.12), (.19, .12), (.17, .15), (0, .15)], (x, -.38, TZ + 1.46), gold, 48); o.rotation_euler = (0, math.pi / 2, 0); o2 = H.gem(.10, (0, 0, 0)); o2.location = (x, -.585, TZ + 1.46); o3 = H.ring(.105, .022, (x, -.572, TZ + 1.46), "gold")
        prism([(-.05, .72), (.05, .72), (.05, 1.36), (-.05, 1.36)], .02, (x, -.355, TZ), gold, .008); [tube([(x, .1 + q * .28, TZ + .66), (x, .1 + q * .28, TZ + 1.40)], .022, gold) for q in range(4)]
    # the crown on its cushion
    def pil(u, v): a, b = u * 2 - 1, v * 2 - 1; e = max(0, (1 - a ** 4) * (1 - b ** 4)) ** .42; k = 1 - .10 * (a * a) * (1 - b * b) * 0; return (a * .60 * (1 - .10 * (1 - b * b)) * k + 0, b * .56 * (1 - .10 * (1 - a * a)), e * .15 - .035 * math.exp(-(a * a + b * b) * 3))
    for sg in (1, -1): o = sheet(lambda u, v, sg=sg: (lambda p: (p[0], p[1], p[2] * sg))(pil(u, v)), 60, 60, ivory); o.location = (0, .22, SZ + .10); o.rotation_euler.z = .0
    for sx in (-1, 1):
        for sy in (-1, 1): lathe([(0, 0), (.035, .02), (.03, .05), (.045, .06), (.055, .20), (0, .20)], (sx * .62, .22 + sy * .56, SZ + .07), gold, 20).rotation_euler = (math.pi - .5 * sy * 0, sx * .9, 0)
    CK = .0285; code = inspect.getsource(HL.great_crown).replace("if abs(a - math.pi * 1.5) < .22: continue", ""); exec(code, HL.__dict__); old = set(bpy.data.objects); HL.great_crown((0, 0)); e = bpy.data.objects.new("crown", None); bpy.context.collection.objects.link(e)
    for o in set(bpy.data.objects) - old - {e}: o.parent = e
    e.scale = (CK,) * 3; e.location = (0, .20, SZ + .19 + 6.6 * CK); e.rotation_euler = (-.05, 0, math.tau / 32)
    lathe([(0, .30), (.18, .28), (.36, .18), (.46, .02), (.48, -.08)], (0, .20, SZ + .19 + 6.6 * CK - .02), velvet, 64)
    # the guard of honour
    sw = collect(H.crowned, "sword")
    for sd in (-1, 1):
        for k, (x, y) in enumerate(((1.75, -.75), (2.15, -1.80), (2.55, -2.85), (2.95, -3.90))):
            dd = math.hypot(x, y - .4); z = .96 if dd < 2.35 else .72 if dd < 3.0 else .48 if dd < 3.65 else .24 if dd < 4.3 else 0; place(sw, (sd * x, y, z + 1.62), (0, 0, -sd * .32), 1.85)
    # runner up the steps
    st = [(-9.5, .012)] + [p for k, r in enumerate((4.3, 3.65, 3.0, 2.35)) for p in ((.4 - r - .02, .24 * k + .012), (.4 - r - .02, .24 * (k + 1) + .014))] + [(-.3, TZ + .014)]
    for x0, x1, m, d in ((-.85, .85, silk, 0), (-.78, -.72, gold, .004), (.72, .78, gold, .004)): me = bpy.data.meshes.new("run"); me.from_pydata([(x, y - d, z + d) for y, z in st for x in (x0, x1)], [], [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(len(st) - 1)]); link(me, "run", m, smooth=False)
    # daylight from above
    d = bpy.data.lights.new("sp", "SPOT"); d.energy = 9000; d.color = (1, .87, .66); d.spot_size = math.radians(26); d.spot_blend = .35; d.shadow_soft_size = .16; o = bpy.data.objects.new("sp", d); bpy.context.collection.objects.link(o); o.location = (-4.2, -4.6, 9.5); o.rotation_euler = (Vector((0, .3, 2.2)) - o.location).to_track_quat("-Z", "Y").to_euler()
    area((-4, -7, 6), (0, 0, 2), 4, 300, (1, .95, .86)); area((5.5, -4, 4), (0, .5, 2), 3, 260, (.90, 1, .95)); area((0, 3.6, 8.6), (0, 4.6, 2), 3.5, 420, (1, .92, .76)); area((-2.8, 2.6, 5), (0, 1.2, 3), 1.2, 160, (1, .88, .66)); area((2.8, 2.6, 5), (0, 1.2, 3), 1.2, 160, (1, .88, .66))
    for q, (x, wd, k) in enumerate(((-1.55, 2.5, .26), (-.9, 1.1, .20))): W.card((x, .1 - q * .3, 4.9), (wd, 10), (math.pi / 2, .36, 0), (1, .90, .68, 1), k, .5, (.42, .22), (.0, .7), q + 6, "add")
    camera((1.15, -10.4, 2.05), (.0, .4, 2.86), 43.5); W.haze((1, .95, .86, 1), 0, 0, 1, .22)

# ── 3. The duel gong ──────────────────────────────────────
def call():
    s.view_settings.look = "AgX - Medium High Contrast"; s.view_settings.exposure = .1; world((.925, .895, .83, 1), .80)
    nt = s.world.node_tree; q = M.__new__(M); q.m, q.nt, q.b = s.world, nt, None; d = q.n("SeparateXYZ", 2, None, i0=q.n("TexCoord", "Generated")); refl = q.ramp(q.rng(d, -.5, .8, 0, 1), [(0, (.30, .22, .12, 1)), (.40, (.10, .075, .045, 1)), (.62, (.42, .36, .27, 1)), (1, (1, .96, .88, 1))]); nt.links.new(q.mix(q.n("LightPath", "Is Glossy Ray"), (.925, .895, .83, 1), refl), nt.nodes["Background"].inputs[0])
    brass = M("brass", metal=1.0); q = brass.co("Object"); x, y, z = (brass.n("SeparateXYZ", i, None, i0=q) for i in range(3)); r = brass.math("SQRT", brass.math("ADD", brass.math("MULTIPLY", x, x), brass.math("MULTIPLY", y, y)))  # turned on a lathe, hammered
    grooves = brass.n("TexNoise", 0, {"noise_dimensions": "1D"}, W=brass.math("MULTIPLY", r, 60.0), Detail=5, Roughness=.7); ham = brass.n("TexVoronoi", 0, None, Vector=q, Scale=13.0); cl = brass.noise(1.6, 7, .62, .4)
    brass.set(color=brass.mix(brass.rng(cl, .35, .75, 0, 1), (.94, .62, .235, 1), (.72, .40, .12, 1)), rough=brass.math("ADD", brass.rng(cl, .3, .7, .20, .31), brass.rng(grooves, .4, .7, -.03, .07))); brass.bump(brass.math("ADD", brass.math("MULTIPLY", grooves, .35), brass.math("MULTIPLY", ham, .9)), .22, .012)
    pol = metal("pol", (1.0, .70, .29, 1), .13, .15, 3, scratches=False); ink = M("ink", color=(.006, .0065, .006, 1), rough=.22, coat=1, coatr=.04); face = M("face", metal=1.0, color=(.97, .74, .36, 1), rough=.27); fn = face.n("TexNoise", 0, {"noise_dimensions": "1D"}, W=face.math("MULTIPLY", face.math("SQRT", face.math("ADD", face.math("POWER", face.n("SeparateXYZ", 0, None, i0=face.co()), 2.0), face.math("POWER", face.n("SeparateXYZ", 1, None, i0=face.co()), 2.0))), 90.0), Detail=4, Roughness=.7); face.bump(fn, .10, .004)
    e = bpy.data.objects.new("gong", None); bpy.context.collection.objects.link(e); old = set(bpy.data.objects); RG = 1.72
    # the gong, facing +z here and turned to the viewer below
    lathe([(0, .055), (.17, .055), (.20, .04), (.205, .0), (1.02, .0), (1.05, .02), (1.08, .02), (1.10, 0), (1.60, -.02), (1.68, -.05), (1.72, -.12), (1.72, -.34), (1.69, -.36), (1.66, -.34), (1.66, -.14), (1.58, -.08), (0, -.06)], (0, 0, 0), brass, 256)
    lathe([(1.02, .012), (1.045, .034), (1.085, .034), (1.11, .012)], (0, 0, 0), pol, 256); lathe([(1.555, -.012), (1.575, .012), (1.60, .012), (1.62, -.02)], (0, 0, 0), pol, 256); lathe([(0, .008), (1.02, .008)], (0, 0, 0), face, 200)
    lathe([(1.115, .000), (1.55, -.0105), (1.55, .004), (1.115, .010)], (0, 0, 0), ink, 256)  # black enamel ring
    for k in range(60):
        a = math.pi / 2 - k / 60 * math.tau; big = k % 5 == 0; L = .085 if big else .045; rr = 1.52 - L / 2; box((L, .022 if big else .009, .014), (math.cos(a) * rr, math.sin(a) * rr, .010), pol, .002, (0, 0, a))
    F = FONTS + "/saira-semi-condensed-700-latin.woff2"
    for k in range(1, 13):
        a = math.pi / 2 - k / 12 * math.tau; rr = 1.285; seven = k == 7
        if seven: lathe([(0, .012), (.150, .012), (.158, .006), (.158, 0)], (math.cos(a) * rr, math.sin(a) * rr, .004), emer, 64); lathe([(.150, .010), (.158, .024), (.172, .024), (.180, .006)], (math.cos(a) * rr, math.sin(a) * rr, .004), pol, 64)
        o = text(str(k), F, .29, .006, .003, 0, pol, (0, 0, 0), rot=(0, 0, 0)); bpy.context.view_layer.update(); b = [Vector(c) for c in o.bound_box]; cx = (min(p.x for p in b) + max(p.x for p in b)) / 2; cy = (min(p.y for p in b) + max(p.y for p in b)) / 2; o.location = (math.cos(a) * rr - cx, math.sin(a) * rr - cy, .018)
    def hand(k, L, wd, z, tail):  # leaf shaped hand pointing at k o'clock
        P = [(-wd * .35, -tail), (wd * .35, -tail), (wd * .28, 0), (wd * .42, L * .30), (wd, L * .62), (wd * .30, L * .84), (0, L), (-wd * .30, L * .84), (-wd, L * .62), (-wd * .42, L * .30), (-wd * .28, 0)]; o = prism(P, .030, (0, 0, z), ink, .006, 3, axis="Z"); o.rotation_euler = (0, 0, -k / 12 * math.tau); o = prism([(x * .42, y) for x, y in ((-wd, L * .60), (0, L * .36), (wd, L * .60), (0, L * .80))], .012, (0, 0, z + .014), pol, .003, 2, axis="Z"); o.rotation_euler = (0, 0, -k / 12 * math.tau)
    for k in range(48): a = (k + .5) / 48 * math.tau; L0, L1 = (.30, .93) if k % 2 == 0 else (.46, .80); q = [(L0, 0), (L0 + (L1 - L0) * .35, -.020), (L1, 0), (L0 + (L1 - L0) * .35, .020)]; prism([(x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)) for x, y in q], .014, (0, 0, .010), pol, .003, 2, axis="Z")
    hand(7, .84, .085, .090, .16); hand(12, 1.42, .062, .135, .22); lathe([(0, .185), (.05, .182), (.085, .160), (.09, .07), (0, .07)], (0, 0, 0), pol, 64)
    for a in (math.pi * .5 - .42, math.pi * .5 + .42): lathe([(.035, -.01), (.05, .008), (.06, .008), (.07, -.02)], (math.cos(a) * 1.655, math.sin(a) * 1.655, -.03), pol, 32)
    for o in set(bpy.data.objects) - old: o.parent = e
    GZ = 2.25; e.location = (0, .10, GZ); e.rotation_euler = (math.pi / 2 - .085, 0, 0)  # just struck: it still swings back
    # frame: two black steel posts, a curved top beam, feet
    XP = 2.18; TOP = 4.62
    for sd in (-1, 1):
        box((.17, .17, TOP - .15), (sd * XP, 0, (TOP - .15) / 2 + .12), black, .025); box((.30, 1.65, .13), (sd * XP, 0, .065), black, .03); [lathe([(0, 0), (.09, 0), (.11, .05), (.06, .12), (0, .13)], (sd * XP, y, .12), pol, 40) for y in (-.70, .70)]
        for z in (.30, TOP - .32): box((.21, .21, .05), (sd * XP, 0, z), pol, .012)
        for y in (-1, 1): tube([(sd * XP, y * .62, .13), (sd * XP, y * .30, .40), (sd * XP, y * .10, .95)], .035, black)
    bm = [(-2.75 + 5.5 * i / 24, TOP - .06 + .26 * abs(i / 12 - 1) ** 2.6) for i in range(25)]; prism([(x, z - .11) for x, z in bm] + [(x, z + .11) for x, z in bm[::-1]], .24, (0, 0, 0), black, .03, 3); prism([(x, z + .105) for x, z in bm] + [(x, z + .15) for x, z in bm[::-1]], .28, (0, 0, 0), pol, .012, 2)
    for sd in (-1, 1): o = lathe([(0, 0), (.13, 0), (.15, .04), (.10, .10), (0, .16)], (sd * 2.75, 0, TOP + .20), pol, 48); o.rotation_euler = (0, sd * math.pi / 2, 0)
    box((4.3, .10, .10), (0, 0, .42), black, .02)
    cord = M("cord", color=(.004, .13, .037, 1), rough=.5, sheen=.6, sheenc=(.2, .6, .3, 1)); wv = cord.n("TexWave", 0, {"bands_direction": "DIAGONAL"}, Vector=cord.co(), Scale=14.0); cord.bump(wv, .5, .01)
    for sd in (-1, 1):
        X = sd * math.sin(.42) * 1.655; Zg = GZ + math.cos(.42) * 1.655; [tube([(X, .10 + y, Zg + .0), (X + sd * .02, .06 + y, Zg + .4), (X + sd * .03, y, TOP - .15), (X + sd * .03, y, TOP + .10)], .028, cord) for y in (-.05, .02)]; [H.ring(.165, .036, (X + sd * (.03 + (q - 1) * .062), 0, TOP - .03), "green", (0, math.pi / 2, 0)) for q in range(3)]
    # green silk tie on the beam
    X0 = -1.62; zb = TOP - .02
    for q in range(5): o = H.ring(.185, .050, (X0 + (q - 2) * .062, 0, zb), "green", (0, math.pi / 2 + (q - 2) * .05, 0)); o.scale = (1.0, 1.0, 1.0)
    def tail(u, v, L, x0, ph, wd, lean): fold = math.sin(u * 15 + ph) * (.030 + .035 * v); return (X0 + x0 + (u - .5) * (.10 + wd * min(1, v * 1.8) ** .8) + lean * v * v, -.21 - .03 * v + fold + .05 * math.sin(v * 5 + ph), zb + .03 - L * v - .16 * (u - .5) * v)
    for L, x0, ph, wd, ln in ((1.75, -.05, .3, .30, -.10), (1.30, .07, 2.0, .28, .16)): sheet(lambda u, v, a=(L, x0, ph, wd, ln): tail(u, v, *a), 50, 90, silk, .008)
    for sd in (-1, 1):  # bow
        def loop(u, v, sd=sd): a = u * math.tau; k = math.sin(a / 2); wdth = .06 + .15 * k ** 1.2; return (X0 + sd * .56 * k ** 1.1, -.24 - .10 * math.sin(a) + .015 * math.sin(v * 16), zb + (v - .5) * 2 * wdth - .10 * k + .05 * math.sin(a))
        sheet(loop, 60, 26, silk, .010)
    kn = H.ball(.105, (X0, -.255, zb), (1.0, .75, 1.15)); kn.data.materials.append(silk.m)
    # mallet leaning on the frame, its felt still by the rim
    a, b = Vector((2.62, -.95, .20)), Vector((1.62, -.42, 1.62)); d = (b - a).normalized(); tube([a, b], .042, black); rt = d.to_track_quat("Z", "Y").to_euler()
    o = lathe([(0, -.22), (.17, -.22), (.215, -.17), (.225, 0), (.215, .17), (.17, .22), (0, .22)], b + d * .16, ivory, 64); o.rotation_euler = rt
    for z in (-.10, .10): o = lathe([(.222, -.016), (.235, -.010), (.235, .010), (.222, .016)], b + d * (.16 + z), kit.MATS["green"], 64); o.rotation_euler = rt
    o = lathe([(0, .21), (.09, .21), (.10, .24), (.06, .29), (0, .30)], b + d * .16, pol, 40); o.rotation_euler = rt; o = lathe([(0, 0), (.05, 0), (.065, .05), (.05, .12), (0, .12)], a - d * .06, pol, 32); o.rotation_euler = rt
    # studio: reflections with edges, soft shadow on ivory
    bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.is_shadow_catcher = True; bpy.context.object.data.materials.append(M("iv", color=(.84, .80, .72, 1), rough=.9).m)
    for x, wd in ((-5.2, 1.0), (-3.4, .5), (4.6, 1.4)): o = box((wd, .02, 7), (x, -9.5, 3.5), M(f"flag{x}", color=(.02, .018, .012, 1), rough=1), 0); o.visible_camera = False; o.visible_shadow = False; o.visible_diffuse = False
    area((-4.5, -5.5, 7.5), (0, 0, 2.2), 2.6, 620, (1, .96, .88)); area((4.5, -3.5, 5), (0, 0, 2.4), 1.6, 160, (1, .93, .80)); area((1.5, 4, 6), (0, 0, 2.6), 2.0, 260, (1, .93, .80)); area((0, -9, 1.2), (0, 0, 2), 3, 90, (1, .98, .94))
    camera((-1.75, -13.2, 2.75), (0, 0, 2.52), 51, shift=(-.155, 0))

dict(season=season, trials=trials, call=call)[what](); render(out)
