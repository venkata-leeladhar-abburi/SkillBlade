"""Mission props and places: cup, ticket, book, café, fest gate, library, and devices that carry a real screen."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../ascent"))
from worlds import *
HERE = os.path.dirname(os.path.abspath(__file__))

class group:
    """Everything made inside the block hangs from one empty, so it can be placed as a unit."""
    def __init__(self, loc=(0, 0, 0), rot=(0, 0, 0), k=1): self.a = (loc, rot, k)
    def __enter__(self): self.before = set(bpy.data.objects); return self
    def __exit__(self, *_):
        e = bpy.data.objects.new("grp", None); bpy.context.collection.objects.link(e)
        for o in [o for o in bpy.data.objects if o not in self.before and o != e and o.parent is None]: o.parent = e
        e.location, e.rotation_euler, e.scale = self.a[0], self.a[1], (self.a[2],) * 3; self.e = e

def emerald(): return M("emerald", color=(.012, .42, .085, 1), trans=.8, ior=1.6, rough=.03, coat=1.0, coatr=.02, emit=(.0, .22, .045, 1), es=.35)
def _ico(seg):
    """Unit sphere mesh built once per detail level (bpy.ops gets slow in big scenes)."""
    v, f, n = [], [], seg // 2
    for j in range(n + 1):
        for i in range(seg): a, b = i / seg * math.tau, j / n * math.pi; v.append((math.sin(b) * math.cos(a), math.sin(b) * math.sin(a), math.cos(b)))
    for j in range(n):
        for i in range(seg): k = (i + 1) % seg; q = (j * seg + i, (j + 1) * seg + i, (j + 1) * seg + k, j * seg + k); f.append(q)
    me = bpy.data.meshes.new("sph"); me.from_pydata(v, [], f); me.validate(); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); return me
_sph = {}
def ball(r, loc, mat, squash=1, seg=32, sz=1):
    m = mat.m if isinstance(mat, M) else mat; key = (seg, m.name)
    if key not in _sph: _sph[key] = _ico(seg); _sph[key].materials.append(m)
    o = bpy.data.objects.new("ball", _sph[key]); bpy.context.collection.objects.link(o); o.location = loc; o.scale = (r, r * squash, r * sz); return o
def torus(R0, r, loc, mat, rot=(0, 0, 0), a=128, b=16):
    v = [((R0 + r * math.cos(q / b * math.tau)) * math.cos(p / a * math.tau), (R0 + r * math.cos(q / b * math.tau)) * math.sin(p / a * math.tau), r * math.sin(q / b * math.tau)) for p in range(a) for q in range(b)]
    f = [(p * b + q, ((p + 1) % a) * b + q, ((p + 1) % a) * b + (q + 1) % b, p * b + (q + 1) % b) for p in range(a) for q in range(b)]
    me = bpy.data.meshes.new("torus"); me.from_pydata(v, [], f); me.update(); o = link(me, "torus", mat, loc); o.rotation_euler = rot; return o
def rrect(w, h, r, n=10):
    p = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1): a = math.radians(a0 + 90 * i / n); p.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    return p
def disc(r, loc, mat, n=96):
    me = bpy.data.meshes.new("disc"); me.from_pydata([(math.cos(i / n * math.tau) * r, math.sin(i / n * math.tau) * r, 0) for i in range(n)], [], [tuple(range(n))]); me.update(); return link(me, "disc", mat, loc)

def steam(loc, w, h, s=.5, seed=0):
    m = bpy.data.materials.new("card_steam"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); q = M.__new__(M); q.m, q.nt, q.b = m, nt, None
    g = q.co("Generated"); x, y = q.n("SeparateXYZ", 0, None, i0=g), q.n("SeparateXYZ", 1, None, i0=g)
    st = q.n("Mapping", 0, None, Vector=q.co("Object"), Location=(seed * 3.7, seed * 1.9, seed), Scale=(2.6 / w, 1.5 / h, 1)); n = q.n("TexNoise", 0, None, Vector=st, Scale=1.0, Detail=3, Roughness=.45, Distortion=1.5)
    wisp = q.math("POWER", q.rng(q.math("ABSOLUTE", q.math("SUBTRACT", n, .5)), 0, .11, 1, 0), 2.2)
    dx = q.math("ABSOLUTE", q.math("SUBTRACT", x, .5)); side = q.rng(dx, .12, .46, 1, 0); up = q.math("MULTIPLY", q.rng(y, 0, .14, 0, 1), q.rng(y, .35, 1, 1, 0))
    k = q.math("MULTIPLY", q.math("MULTIPLY", wisp, side), up, True); e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (1, .95, .86, 1); nt.links.new(q.math("MULTIPLY", k, s), e.inputs[1])
    t = nt.nodes.new("ShaderNodeBsdfTransparent"); a = nt.nodes.new("ShaderNodeAddShader"); nt.links.new(t.outputs[0], a.inputs[0]); nt.links.new(e.outputs[0], a.inputs[1]); o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(a.outputs[0], o.inputs[0])
    me = bpy.data.meshes.new("steam"); me.from_pydata([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, h, 0), (-w / 2, h, 0)], [], [(0, 1, 2, 3)]); ob = link(me, "steam", None, loc); me.materials.append(m); ob.rotation_euler = (math.pi / 2, 0, 0); ob.visible_shadow = ob.visible_diffuse = ob.visible_glossy = False; return ob

# ── props ─────────────────────────────────────────────────
def cup(body, trim, gem=None, smoke=.55, beans=0, inner=None):
    """Café cup and saucer. About 1.6 wide, 1 tall, foot at z 0."""
    lathe([(0, 0), (.4, 0), (.42, .02), (.74, .085), (.80, .12), (.80, .135), (.73, .115), (.42, .05), (0, .05)], (0, 0, 0), body, 160); torus(.795, .014, (0, 0, .13), trim); torus(.44, .008, (0, 0, .062), trim)
    z = .05; out = [(0, 0), (.25, 0), (.27, .02), (.27, .05), (.225, .075), (.25, .115), (.36, .22), (.45, .38), (.50, .58), (.525, .80), (.52, .822), (.505, .822)]
    lathe(out, (0, 0, z), body, 200); lathe([(.505, .822), (.49, .78), (.465, .56), (.40, .34), (.25, .17), (0, .13)], (0, 0, z), inner or body, 160)
    torus(.514, .017, (0, 0, z + .822), trim); torus(.27, .016, (0, 0, z + .035), trim); torus(.515, .009, (0, 0, z + .70), trim); torus(.468, .009, (0, 0, z + .43), trim)
    cf = M("coffee", rough=.12, coat=.6, coatr=.04); p = cf.co("Object"); d = cf.n("VectorMath", 1, {"operation": "LENGTH"}, i0=p); sw = cf.n("TexNoise", 0, None, Vector=p, Scale=5, Detail=6, Distortion=2.5); cf.set(color=cf.mix(cf.rng(cf.math("ADD", d, cf.math("MULTIPLY", sw, .3)), .42, .62, 0, 1), (.022, .008, .003, 1), (.34, .13, .035, 1))); disc(.487, (0, 0, z + .735), cf)
    tube([(.485, 0, z + .70), (.66, 0, z + .80), (.84, 0, z + .70), (.83, 0, z + .47), (.66, 0, z + .33), (.42, 0, z + .32)], .042, trim, res=10); ball(.055, (.80, 0, z + .775), trim)
    # bloom emblem on the front: eight petals around a stone
    for k in range(8):
        a = k / 8 * math.tau + math.pi / 8; pts = [(math.cos(t / 20 * math.tau) * .036, math.sin(t / 20 * math.tau) * .056) for t in range(20)]; c, s = math.cos(a - math.pi / 2), math.sin(a - math.pi / 2); cx, cz = math.cos(a) * .088, math.sin(a) * .088
        o = prism([(cx + u * c - v * s, cz + u * s + v * c) for u, v in pts], .03, (0, -.487, z + .565), trim, .008); o.rotation_euler.x -= .13
    ball(.042, (0, -.505, z + .565), gem or trim, .6)
    if gem:
        for k in range(16):
            a = k / 16 * math.tau
            if abs(math.sin(a / 2 + math.pi / 4)) < 0: continue
            if math.cos(a + math.pi / 2) > .93: continue
            q = .492; zz = z + .565; torus(.030, .008, (math.cos(a) * q, math.sin(a) * q, zz), trim, (math.pi / 2 + .13, 0, a + math.pi / 2)); g = ball(.026, (math.cos(a) * q, math.sin(a) * q, zz), gem)
    if beans:
        bn = M("bean", rough=.32, coat=.3); bn.set(color=bn.mix(bn.noise(6), (.045, .016, .006, 1), (.13, .048, .016, 1))); rn = random.Random(4); me = None
        for k in range(beans):
            a = rn.uniform(-2.9, -.25); q = rn.uniform(.92, 1.5); 
            if me is None:
                me = _ico(40)
                for v in me.vertices:
                    x, y, zz = v.co; g = math.exp(-((x + .08 * math.sin(y * 3)) / .11) ** 2) * .34 if zz > 0 else 0; v.co = (x * .62, y * .95, (zz * .55 if zz > 0 else zz * .42) - g * .5)
                me.materials.append(bn.m)
            o = bpy.data.objects.new("bean", me); bpy.context.collection.objects.link(o); o.scale = (.075,) * 3; o.location = (math.cos(a) * q, math.sin(a) * q * .8, .03); o.rotation_euler = (rn.uniform(-.7, .7), rn.uniform(-.7, .7), rn.uniform(0, 6))
    if smoke: steam((0, .02, z + .80), .95, 1.5, smoke, 1); steam((.05, -.12, z + .80), .7, 1.15, smoke * .7, 4)

def ticket(body, trim, gem, w=.92, h=1.62):
    """Standing ticket: star panel, perforation, code panel. Foot at z 0."""
    zc = h / 2; cut = -h * .13; r = .075
    def outline(d=0):
        W, H = w / 2 - d, h / 2 - d; rr = r + d; p = []
        def arc(cx, cy, a0, a1, R0, n=12): return [(cx + math.cos(a0 + (a1 - a0) * i / n) * R0, cy + math.sin(a0 + (a1 - a0) * i / n) * R0) for i in range(n + 1)]
        q = math.pi / 2; c = .05
        p += [(W, -H + c), *[(w / 2 + math.cos(t) * rr, cut + math.sin(t) * rr) for t in [math.pi * 1.5 - math.pi * i / 14 for i in range(15)] if w / 2 + math.cos(t) * rr <= W + 1e-6], (W, H - c), (W - c, H), (-W + c, H), (-W, H - c)]
        p += [(-w / 2 + math.cos(t) * rr, cut + math.sin(t) * rr) for t in [q - math.pi * i / 14 for i in range(15)] if -w / 2 + math.cos(t) * rr >= -W - 1e-6]
        return p + [(-W, -H + c), (-W + c, -H), (W - c, -H)]
    prism(outline(.012), .07, (0, 0, zc), body, .006); prism(outline(0), .092, (0, 0, zc), trim, .006, holes=[outline(.034)[::-1]]); prism(outline(.055), .078, (0, 0, zc), trim, .003, holes=[outline(.063)[::-1]])
    for k in range(13): ball(.0135, ((k / 12 - .5) * (w - .27), -.036, zc + cut), trim)
    y = -.036; sz = zc + h * .215
    torus(.235, .012, (0, y, sz), trim, (math.pi / 2, 0, 0)); torus(.262, .005, (0, y, sz), trim, (math.pi / 2, 0, 0)); glyph("star", .40, (0, y, sz), trim, .05); ball(.036, (0, y - .045, sz), gem, .6)
    for i in range(24): a = i / 24 * math.tau; prism([(-.005, .28), (.005, .28), (.004, .315 if i % 2 else .335), (-.004, .315 if i % 2 else .335)], .016, (0, y, sz), trim, .001).rotation_euler.y = a
    for i, (L, t) in enumerate(((.50, .034), (.34, .018))): box((L, .022, t), (0, y, zc + h * .005 - i * .055), trim, .005)
    rn = random.Random(9); n = 15; c = .0268; base = zc - h * .315; g = [[rn.random() < .5 for _ in range(n)] for _ in range(n)]
    for (oy, ox) in ((0, 0), (0, n - 5), (n - 5, 0)):
        for i in range(-1, 6):
            for j in range(-1, 6):
                if 0 <= oy + i < n and 0 <= ox + j < n: g[oy + i][ox + j] = (0 <= i < 5 and 0 <= j < 5) and (i in (0, 4) or j in (0, 4) or (i == 2 and j == 2))
    for i in range(n):
        for j in range(n):
            if g[i][j]: box((c * .94, .02, c * .94), ((j - (n - 1) / 2) * c, y, base + ((n - 1) / 2 - i) * c), trim, .002, seg=1)

def book(cover, trim, gem, w=1.0, h=1.36, t=.30, ribbon=True):
    """Closed ledger standing upright, front board towards -y, spine at -x. Foot at z 0."""
    pg = M("pages", rough=.85); ln = pg.n("TexNoise", 0, None, Vector=pg.scaled((2, 160, 2)), Scale=1.0, Detail=3); pg.set(color=pg.mix(pg.rng(ln, .35, .65, 0, 1), (.36, .27, .15, 1), (.74, .64, .45, 1))); pg.bump(ln, .5, .01)
    zc = h / 2; box((w - .07, t - .06, h - .08), (.0, 0, zc), pg, .012); b = .04
    for s in (-1, 1): box((w, b, h), (.0, s * (t / 2), zc), cover, .014)
    sp = [(-math.sin(a / 12 * math.pi) * .085, math.cos(a / 12 * math.pi) * (t / 2 + b / 2)) for a in range(13)]; o = prism(sp + [(.03, -t / 2 - b / 2), (.03, t / 2 + b / 2)], h, (-w / 2 + .01, 0, zc), cover, .006, axis="Z")
    for z in (.16, .38, .62, .84):
        pp = [(x * 1.12 - .004, y * 1.03) for x, y in sp]; prism(pp + [(.02, -t / 2 - b / 2 - .006), (.02, t / 2 + b / 2 + .006)], .034, (-w / 2 + .01, 0, z * h), trim, .006, axis="Z")
    y = -t / 2 - b / 2 - .002
    for d, th in ((.075, .012), (.105, .005)): prism(rrect(w - 2 * d, h - 2 * d, .02), .016, (0, y, zc), trim, .003, holes=[rrect(w - 2 * d - 2 * th, h - 2 * d - 2 * th, .014)[::-1]])
    for sx in (-1, 1):
        for sz in (-1, 1): prism([(sx * a, sz * c) for a, c in ((w / 2 + .008, h / 2 + .008), (w / 2 - .22, h / 2 + .008), (w / 2 - .17, h / 2 - .07), (w / 2 - .09, h / 2 - .09), (w / 2 - .07, h / 2 - .17), (w / 2 + .008, h / 2 - .22))][:: sx * sz], .03, (0, y + .004, zc), trim, .006); ball(.018, (sx * (w / 2 - .07), y - .012, zc + sz * (h / 2 - .07)), trim, .7)
    for r, q in ((.25, .016), (.215, .006)): torus(r, q, (0, y - .002, zc + .02), trim, (math.pi / 2, 0, 0))
    # open-book mark in the centre
    for s in (-1, 1): prism([(s * a, c) for a, c in ((.008, -.085), (.05, -.062), (.10, -.062), (.145, -.08), (.145, .07), (.10, .09), (.05, .09), (.008, .065))][::s], .034, (0, y, zc + .0), trim, .008)
    ball(.034, (0, y - .02, zc + .145), gem, .6)
    for z in (.27, .73):
        box((.19, .03, .085), (w / 2 - .07, y + .002, z * h), trim, .008); box((.03, t + .07, .085), (w / 2 + .02, 0, z * h), trim, .008); ball(.026, (w / 2 - .115, y - .016, z * h), gem, .6)

def device(png, w, h, frame, r=.06, t=.05, glow=1.0, bez=.03):
    """A slab that carries a real screen. Foot at z 0, face towards -y."""
    zc = h / 2; blk = M("bezel", color=(.004, .004, .005, 1), rough=.12, coat=.5)
    prism(rrect(w, h, r), t, (0, 0, zc), frame, .010); prism(rrect(w - .022, h - .022, r - .011), .012, (0, -t / 2 - .001, zc), blk, .003)
    W, H = w - 2 * bez, h - 2 * bez; me = bpy.data.meshes.new("screen"); pts = rrect(W, H, max(.004, r - bez), 8); me.from_pydata([(x, 0, z) for x, z in pts], [], [tuple(range(len(pts)))]); uv = me.uv_layers.new(name="uv")
    for l in me.loops: x, z = pts[l.vertex_index]; uv.data[l.index].uv = (x / W + .5, z / H + .5)
    me.update(); s = M("glow_screen", color=(.0, .0, .0, 1), rough=.16, coat=.25, coatr=.05, spec=.35); tx = s.nt.nodes.new("ShaderNodeTexImage"); tx.image = img(png); tx.interpolation = "Cubic"; s.nt.links.new(s.co("UV"), tx.inputs[0]); s.set(emit=tx.outputs[0], es=glow); o = link(me, "screen", s, (0, -t / 2 - .0085, zc), False)
    if me.polygons[0].normal.y > 0: me.flip_normals()
    return o

# ── building parts ────────────────────────────────────────
def mats_gate():
    d = dict(st=stone("steps", (.045, .05, .047, 1), (.15, .16, .145, 1), 2.4, (.35, .9), .55, moss=(.012, .04, .012, 1)), fl=stone("floor", (.022, .026, .025, 1), (.075, .082, .076, 1), 1.6, (.25, .6), .3, wet=.95), lac=lacquer("lac", (.006, .115, .032, 1)), lach=lacquer("lach", (.006, .115, .032, 1), axis=0), wood=lacquer("wood", (.07, .036, .016, 1), axis=2), gold=metal("gold", F_GOLD, .2, .6, 4), tile=stone("tile", (.014, .032, .022, 1), (.04, .08, .055, 1), 3, (.2, .5), .3), ink=metal("ink", (.10, .105, .11, 1), .3, .6, 5))
    d["glow"] = M("glow", emit=(1, .56, .2, 1), es=9, color=(1, .6, .3, 1)); return d
def roof(cx, G, z, half, deep, D, rise=.95, up=.42, n=None):
    """Curved tile roof with its ridge along x."""
    def rz(x, t): return z + rise * (1 - t) ** 1.25 + up * (abs(x) / half) ** 2.6 * (t * .8 + .2)
    n = n or int(half * 10)
    for sd in (-1, 1):
        for i in range(n):
            x = -half + .1 + i * (2 * half - .2) / (n - 1); p = [(cx + x, G + sd * (.05 + deep * t), rz(x, t)) for t in [q / 9 for q in range(10)]]; tube(p, .06 * 1.05, D["tile"], res=4); ball(.064, p[-1], D["gold"], seg=14)
        for i in range(int(n * .7)): x = -half + .25 + i * (2 * half - .5) / (int(n * .7) - 1); tube([(cx + x, G, rz(x, 0) - .2), (cx + x, G + sd * (deep - .06), rz(x, 1) - .14)], .042, D["wood"], res=1)
        m = 40; v = [(cx - half + 2 * half * i / m, G + sd * (deep + .02) * t, rz(-half + 2 * half * i / m, t) - .05) for t in (0, .25, .5, .75, 1) for i in range(m + 1)]; me = bpy.data.meshes.new("deck"); me.from_pydata(v, [], [(j * (m + 1) + i, j * (m + 1) + i + 1, (j + 1) * (m + 1) + i + 1, (j + 1) * (m + 1) + i) for j in range(4) for i in range(m)]); o = link(me, "deck", D["tile"]); o.modifiers.new("s", "SOLIDIFY").thickness = .05
    tube([(cx - half - .08 + (2 * half + .16) * i / 24, G, rz(-half + 2 * half * i / 24, 0) + .1) for i in range(25)], .12, D["tile"], res=8)
    for sd in (-1, 1): ball(.17, (cx + sd * (half + .1), G, rz(half, 0) + .15), D["gold"])
def post(x, y, z, h, D, r=.17):
    box((r * 3, r * 3, .3), (x, y, z + .15), D["st"], .035); lathe([(0, 0), (r * 1.08, 0), (r, .3), (r * .92, h - .3), (0, h - .3)], (x, y, z + .3), D["lac"], 48)
    for q in (.04, h - .75): lathe([(r, 0), (r * 1.14, .01), (r * 1.16, .05), (r * 1.14, .11), (r, .12)], (x, y, z + .3 + q), D["gold"], 48)
def paper(x, y, z, r, D, power=9):
    """Round paper lantern with gold caps."""
    m = bpy.data.materials.get("glow_paper")
    if not m:
        q = M("glow_paper", color=(.9, .6, .3, 1), rough=.7); g = q.n("SeparateXYZ", 2, None, i0=q.co("Object")); rib = q.n("TexWave", 0, {"bands_direction": "Z"}, Vector=q.co("Object"), Scale=8.5); f = q.n("LayerWeight", 1, None, Blend=.35); q.set(emit=q.mix(f, (1, .50, .15, 1), (1, .22, .035, 1)), es=q.math("MULTIPLY", q.rng(rib, 0, 1, .75, 1.15), 2.3)); m = q.m
    o = ball(r, (x, y, z), m, sz=.86); o.visible_shadow = False
    for s in (-1, 1): lathe([(0, -.03), (.34 * r, -.03), (.36 * r, 0), (.34 * r, .03), (0, .03)], (x, y, z + s * r * .84), D["gold"], 24)
    if power: point((x, y, z), power, (1, .5, .18), r * .8)
def string(a, b, n, r, D, sag=.5, power=5):
    P = [tuple(a[i] + (b[i] - a[i]) * t - (sag * math.sin(math.pi * t) if i == 2 else 0) for i in range(3)) for t in [k / 24 for k in range(25)]]; tube(P, .012, D["ink"], res=2)
    for k in range(n): t = (k + .5) / n; x, y, z = [a[i] + (b[i] - a[i]) * t - (sag * math.sin(math.pi * t) if i == 2 else 0) for i in range(3)]; paper(x, y, z - r * 1.0, r, D, power)
def awning(x0, x1, y, z, deep, drop, n=12):
    a, b = M("cloth_g", color=(.006, .13, .035, 1), rough=.75, sheen=.3), M("cloth_i", color=(.66, .62, .52, 1), rough=.8, sheen=.3); w = (x1 - x0) / n
    for i in range(n):
        v = []; m = 8
        for j in range(m + 1): t = j / m; v += [(x0 + i * w, y - deep * t, z - drop * t - .05 * math.sin(math.pi * t)), (x0 + (i + 1) * w, y - deep * t, z - drop * t - .05 * math.sin(math.pi * t))]
        k = 8; L = len(v)
        for q in range(k + 1): u = q / k; v.append((x0 + (i + u) * w, y - deep - .005, z - drop - .14 - .06 * math.sin(math.pi * u)))
        f = [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(m)] + [(2 * m, *range(L, L + k + 1), 2 * m + 1)]
        me = bpy.data.meshes.new("aw"); me.from_pydata(v, [], f); me.update(); o = link(me, "aw", a if i % 2 == 0 else b, smooth=False); o.modifiers.new("s", "SOLIDIFY").thickness = .012
def cupmark(size, loc, mat, depth=.06):
    s = size; body = [(-.30, .16), (.22, .16), (.20, -.02), (.12, -.17), (.02, -.22), (-.10, -.22), (-.20, -.17), (-.28, -.02)]; prism([(a * s, b * s) for a, b in body][::-1], depth, loc, mat, s * .02)
    prism([(math.cos(t) * .13 * s + .23 * s, math.sin(t) * .11 * s + .03 * s) for t in [i / 28 * math.tau for i in range(28)]], depth * .9, loc, mat, s * .012, holes=[[(math.cos(t) * .075 * s + .23 * s, math.sin(t) * .058 * s + .03 * s) for t in [i / 28 * math.tau for i in range(28)]][::-1]])
    prism([(a * s, b * s) for a, b in ((-.36, -.29), (.30, -.29), (.24, -.35), (-.30, -.35))][::-1], depth, loc, mat, s * .01)
    for x in (-.17, -.03, .11): tube([(loc[0] + (x + .035 * math.sin(q * 1.6)) * s, loc[1], loc[2] + (.21 + q * .042) * s) for q in range(6)], s * .017, mat)
def night(moon=(-.42, .8, .34), stars=True):
    """Blue-green night with a moon, for the Cloud Gate after dark."""
    s = bpy.context.scene; nt = s.world.node_tree; bg = nt.nodes["Background"]; h = M.__new__(M); h.m = s.world; h.nt = nt; h.b = None
    g = h.n("TexCoord", "Generated"); d = h.n("SeparateXYZ", 2, None, i0=g); sky = h.ramp(h.rng(d, -.05, .6, 0, 1), [(0, (.085, .17, .125, 1)), (.25, (.032, .088, .070, 1)), (1, (.004, .016, .019, 1))])
    if stars: v = h.n("TexVoronoi", 0, None, Vector=g, Scale=110); sky = h.mix(h.math("MULTIPLY", h.rng(v, .02, .07, 1, 0), h.rng(d, .12, .4, 0, .8), True), sky, (.9, .95, .8, 1))
    nt.links.new(sky, bg.inputs[0]); bg.inputs[1].default_value = .8; D = Vector(moon).normalized(); sun(-D, 1.5, (.62, .92, .86), 2)
    if moon: m = M("glow_moon", color=(0, 0, 0, 1)); n = m.noise(.02, 8, .6); m.set(emit=m.mix(m.rng(n, .35, .65, 0, .5), (.95, .97, .84, 1), (.5, .62, .52, 1)), es=1.9); ball(26, D * 900, m)
def backdrop(D, trees, seed=5):
    global R
    nd = M("needle", rough=.7, sheen=.2); nd.set(color=nd.mix(nd.n("ObjectInfo", "Random"), (.010, .040, .018, 1), (.026, .075, .030, 1))); bark = stone("bark", (.02, .014, .01, 1), (.06, .045, .03, 1), 6); ms = [pine(nd, bark, 1, q, 30, 1.0) for q in (1, 2, 3)]; rn = random.Random(seed)
    for x, y, hh in trees: o = bpy.data.objects.new("pine", rn.choice(ms)); bpy.context.collection.objects.link(o); o.location = (x, y, -.3); o.scale = (hh * 1.05, hh * 1.05, hh); o.rotation_euler = (0, 0, rn.uniform(0, 6)); tube([(x, y, -.4), (x, y, hh * .94)], hh * .018, bark, res=2, taper=lambda t: 1.2 - t)
    far = stone("far", (.02, .04, .032, 1), (.06, .09, .07, 1), .02, (.8, 1), .6, info=False)
    for dist, amp, sd, w in ((60, 26, 3, 90), (130, 50, 8, 190), (260, 100, 15, 380)):
        terrain(-w, w, dist, dist + w * .5, 200, 60, lambda x, y, dist=dist, amp=amp, sd=sd, w=w: ridge(x, y, sd, w * .34, amp * .5) * math.sin(math.pi * min(1, (y - dist) / (w * .5) * .9 + .02)) - amp * .36 + (abs(x) / w) * amp * .5, far); card((0, dist - 4, -amp * .12), (w * 2.2, amp * .9), (math.pi / 2, 0, 0), (.16, .30, .22, 1), .9, 9 / w, (.05, .5), (.3, .62), sd)
    card((-3, 15, .9), (44, 6), (math.pi / 2, 0, 0), (.15, .28, .21, 1), .8, .22, (.1, .5), (.36, .7), 5)
def lantern(x, y, D, p=16):
    st, glow = D["st"], D["glow"]; lathe([(0, 0), (.36, 0), (.34, .14), (.17, .22), (.14, .9), (.2, .98), (.36, 1.06), (.36, 1.14), (0, 1.14)], (x, y, 0), st, 6, False)
    for a in range(6): an = a / 6 * math.tau + .52; box((.05, .05, .34), (x + math.cos(an) * .25, y + math.sin(an) * .25, 1.31), st, .01, (0, 0, an))
    lathe([(0, .02), (.16, .02), (.16, .3), (0, .3)], (x, y, 1.14), glow, 16); lathe([(0, .36), (.54, .34), (.5, .42), (.26, .56), (.1, .68), (.11, .74), (.04, .86), (0, .87)], (x, y, 1.14), st, 6, False); point((x, y, 1.32), p, (1, .55, .22), .1)

# ── places ────────────────────────────────────────────────
def cafe():
    """A lit tea-house café under a tiled roof."""
    D = mats_gate(); G = 5.4; st, lac, lach, wood, gold = D["st"], D["lac"], D["lach"], D["wood"], D["gold"]; night((-.75, .55, .34)); flags(-9, 9, -5, 4.0, D["fl"], .9)
    box((6.3, 3.6, .3), (0, G + .9, .1), st, .04); box((5.9, .4, .14), (0, G - 1.0, .06), st, .03)
    Z = .25; y = G - .55
    for x in (-2.75, -.95, .95, 2.75): post(x, y, Z, 3.05, D, .13)
    box((6.0, .24, .26), (0, y, Z + 3.0), lach, .02); box((6.0, .2, .16), (0, y, Z + 2.35), lach, .02)
    for sd in (-1, 1): box((.2, .3, .32), (sd * 3.05, y, Z + 3.0), gold, .02)
    # windows left and centre, door right
    for a, b in ((-2.62, -1.08), (-.82, .82)):
        w = b - a; box((w, .14, .72), ((a + b) / 2, y, Z + .36), lach, .02); box((w - .24, .16, .42), ((a + b) / 2, y - .01, Z + .37), wood, .02); box((w + .06, .34, .07), ((a + b) / 2, y - .06, Z + .76), wood, .015)
        for k in range(5): box((.04, .05, 1.52), (a + w * k / 4, y, Z + 1.54), wood, .006)
        for z in (1.32, 1.9): box((w, .045, .035), ((a + b) / 2, y, Z + z), wood, .006)
    for x in (1.09, 2.61): box((.09, .16, 2.3), (x, y, Z + 1.15), wood, .01)
    # noren curtain in the doorway
    cl = M("noren", color=(.006, .12, .033, 1), rough=.8, sheen=.4)
    for i in range(3):
        nu, nv = 14, 12; v = [(1.16 + (i + u / (nu - 1) * .96) * .47, y - .1 + .03 * math.sin(u * 1.1 + i) * (j / nv), Z + 2.26 - .78 * j / (nv - 1)) for j in range(nv) for u in range(nu)]; me = bpy.data.meshes.new("nr"); me.from_pydata(v, [], [(j * nu + u, j * nu + u + 1, (j + 1) * nu + u + 1, (j + 1) * nu + u) for j in range(nv - 1) for u in range(nu - 1)]); link(me, "nr", cl)
    cupmark(.62, (1.86, y - .16, Z + 1.86), M("print", color=(.80, .74, .60, 1), rough=.8), .012)
    awning(-2.72, .92, y - .1, Z + 2.52, .95, .42, 14)
    # inside: back wall, shelves with jars, counter, pendant lamps
    warm = stone("plaster", (.30, .17, .08, 1), (.50, .32, .17, 1), 1.5, (.7, .95), .2); box((5.8, .1, 3.1), (0, G + 2.4, Z + 1.5), warm, .0); box((.1, 3, 3.1), (-2.85, G + .9, Z + 1.5), warm, 0); box((.1, 3, 3.1), (2.85, G + .9, Z + 1.5), warm, 0); box((5.8, 3, .08), (0, G + .9, Z + 3.0), wood, 0); box((5.8, 3, .06), (0, G + .9, Z + .02), wood, 0)
    rn = random.Random(3); jars = [M(f"jar{i}", color=c, rough=.25, coat=.5) for i, c in enumerate(((.55, .50, .40, 1), (.02, .16, .05, 1), (.09, .035, .015, 1), (.5, .28, .06, 1)))]
    for z in (1.25, 1.75, 2.25):
        box((5.2, .3, .05), (0, G + 2.2, Z + z), wood, .01)
        for k in range(26): q = rn.uniform(.05, .085); hh = rn.uniform(.14, .32); lathe([(0, 0), (q, 0), (q, hh * .75), (q * .6, hh * .9), (q * .62, hh), (0, hh)], (-2.4 + k * .19, G + 2.18, Z + z + .025), rn.choice(jars), 20)
    box((3.4, .6, 1.0), (-.8, G + 1.3, Z + .5), lach, .02); box((3.6, .72, .07), (-.8, G + 1.3, Z + 1.03), wood, .015)
    for x in (-2.0, -.8, .4): tube([(x, G + .9, Z + 3.0), (x, G + .9, Z + 2.3)], .012, D["ink"]); lathe([(.04, .2), (.10, .16), (.24, 0), (.235, -.005), (.09, .14), (.03, .18)], (x, G + .9, Z + 2.12), gold, 40); ball(.06, (x, G + .9, Z + 2.13), D["glow"]); point((x, G + .9, Z + 2.02), 95, (1, .60, .27), .1)
    point((1.85, G + .9, Z + 2.4), 70, (1, .6, .27), .15); area((0, G + .3, Z + 2.9), (0, G + 1.8, Z + .8), 3, 60, (1, .66, .34), size_y=1)
    roof(0, y + .25, Z + 3.2, 3.55, 1.5, D)
    # round sign on a bracket
    sx = 3.62; tube([(2.9, y - .3, Z + 2.75), (sx + .45, y - .3, Z + 2.75)], .032, gold); tube([(2.9, y - .3, Z + 2.35), (3.2, y - .3, Z + 2.62), (3.45, y - .3, Z + 2.74)], .02, gold)
    for d in (-.18, .18): tube([(sx + d, y - .3, Z + 2.75), (sx + d, y - .3, Z + 2.36)], .012, gold)
    lathe([(0, -.035), (.44, -.035), (.46, 0), (.44, .035), (0, .035)], (sx, y - .3, Z + 1.95), D["ink"], 96).rotation_euler.x = math.pi / 2; torus(.45, .035, (sx, y - .3, Z + 1.95), gold, (math.pi / 2, 0, 0)); cupmark(.62, (sx, y - .36, Z + 1.95), gold, .05); area((sx - .5, y - 1.6, Z + 2.9), (sx, y - .3, Z + 1.9), .4, 30, (1, .8, .5))
    # tables outside
    cr, tr = M("china", color=(.8, .78, .7, 1), rough=.2, coat=.5), gold
    for x, yy in ((-2.1, 3.15), (.1, 3.0)):
        lathe([(0, 0), (.24, 0), (.22, .03), (.04, .06), (.035, .68), (0, .68)], (x, yy, 0), D["ink"], 40); lathe([(0, .68), (.40, .68), (.42, .70), (.40, .725), (0, .725)], (x, yy, 0), wood, 64); torus(.41, .012, (x, yy, .70), gold)
        with group((x - .08, yy - .06, .725), (0, 0, .6), .19): cup(cr, tr, None, .0)
        for s in (-1, 1): lathe([(0, 0), (.16, 0), (.13, .03), (.10, .22), (.13, .42), (.19, .45), (.19, .49), (0, .50)], (x + s * .72, yy + .12, 0), lac, 32); torus(.185, .012, (x + s * .72, yy + .12, .47), gold)
    steam((-2.18, 3.05, .9), .3, .7, .35, 2); steam((.02, 2.9, .9), .3, .7, .35, 6)
    lantern(3.55, 3.2, D, 18); string((-4.6, 2.4, 3.4), (-2.9, y - .8, 3.35), 4, .13, D, .3, 5); string((2.9, y - 1.3, 3.3), (5.4, 2.2, 3.5), 4, .13, D, .35, 5)
    backdrop(D, ((-5.4, 8.0, 5.6), (-7.4, 7.2, 6.8), (-9.8, 9.6, 7.8), (-3.6, 11, 6.4), (5.2, 8.6, 5.8), (7.0, 7.4, 7.0), (9.4, 10, 7.6), (3.2, 11.5, 6.6), (-13, 9, 8), (13, 9, 8), (0, 13, 6)))
    area((-4, -3, 5.5), (0, 4.8, 2.2), 3, 420, (.62, .95, .86)); area((4.5, 1.5, 5.5), (1, 5, 3.4), 1.6, 170, (.62, .95, .86)); area((.8, 1.2, 2.2), (.8, 5, 1.8), 2.2, 60, (1, .74, .46)); haze((.075, .17, .125, 1), 8, 200, .9, .36)

def fest():
    """The fest gate at night: a gold ticket in the ring, lantern strings, booths and fireworks."""
    D = mats_gate(); night(); G = 6.6; st, lac, lach, wood, gold = D["st"], D["lac"], D["lach"], D["wood"], D["gold"]; flags(-9, 9, -5, 11, D["fl"], .9)
    for k in range(3): box((6.4 - k * .1, .5, .16), (0, G - 1.4 + k * .42, .06 + k * .15), st, .03)
    box((6.4, 3, .3), (0, G + 1.0, .33), st, .03); Z = .45
    for x in (-2.15, 2.15): post(x, G, Z, 4.2, D, .23)
    for z, L, hh in ((4.2, 6.0, .32), (3.3, 5.0, .24)):
        box((L, .3, hh), (0, G, Z + z), lach, .025)
        for sd in (-1, 1): box((.24, .36, hh + .05), (sd * L / 2, G, Z + z), gold, .025)
    roof(0, G, Z + 4.45, 3.5, 1.6, D)
    with group((-.02, G - .46, Z + 2.55), (0, .14, 0), 1.26): ticket(metal("tkt", (.075, .085, .08, 1), .32, .4, 5), gold, emerald())
    torus(1.26, .055, (0, G - .34, Z + 3.6), gold, (math.pi / 2, 0, 0)); torus(1.38, .02, (0, G - .34, Z + 3.6), gold, (math.pi / 2, 0, 0)); area((-1.6, G - 3.4, 5.0), (0, G - .3, Z + 3.6), 1.6, 62, (1, .88, .66), spread=50); area((1.6, G - 2.8, 2.4), (0, G - .3, Z + 3.6), 1.4, 24, (1, .9, .7), spread=60)
    for sd in (-1, 1):
        for q, (y, h) in enumerate(((3.6, 3.9), (.6, 3.7))): lathe([(0, 0), (.09, 0), (.07, .1), (.05, h), (0, h)], (sd * 3.35, y, 0), lac, 20); ball(.09, (sd * 3.35, y, h), gold); 
        string((sd * 2.3, G - .3, 4.35), (sd * 3.35, 3.6, 3.85), 4, .17, D, .35, 7); string((sd * 3.35, 3.6, 3.85), (sd * 3.35, .6, 3.65), 4, .17, D, .45, 7)
        # booth
        bx = sd * 3.7; by = 5.0; box((1.7, 1.2, 1.0), (bx, by, .5), lach, .02); box((1.9, 1.4, .07), (bx, by, 1.04), wood, .015)
        for dx in (-.8, .8): box((.08, .08, 1.5), (bx + dx, by - .5, 1.75), wood, .01)
        box((1.7, .06, 1.6), (bx, by + .6, 1.8), stone("boothwall", (.3, .17, .08, 1), (.5, .3, .15, 1), 2), 0); awning(bx - .95, bx + .95, by - .45, 2.75, .7, .32, 8); point((bx, by, 2.2), 75, (1, .6, .26), .15)
        cupc = [M("p1", color=(.02, .2, .06, 1), rough=.3), M("p2", color=(.6, .35, .06, 1), rough=.3), M("p3", color=(.6, .56, .46, 1), rough=.4)]
        for k in range(9): ball(R.uniform(.06, .1), (bx - .7 + k * .17, by - .3 + R.uniform(-.1, .2), 1.14), R.choice(cupc), seg=16)
    for (x, z, r, c, n) in ((-6.6, 18.0, 4.2, (1, .58, .14, 1), 60), (6.4, 20.0, 3.4, (.16, 1, .30, 1), 54), (-.2, 24.0, 2.8, (1, .74, .34, 1), 46)):
        m = M("glow_fw", color=(0, 0, 0, 1), emit=c, es=3.2); rn = random.Random(int(r * 10)); y = 26
        for k in range(n):
            a = rn.uniform(0, math.tau); e = math.asin(rn.uniform(-1, 1)); d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))); L = r * rn.uniform(.85, 1.1)
            tube([tuple(Vector((x, y, z)) + d * L * t - Vector((0, 0, .22 * r * t * t))) for t in (.28, .5, .72, .9, 1)], .03, m, res=2, taper=lambda t: .25 + t)
    backdrop(D, ((-6.4, 9.4, 5.2), (-8.4, 8, 6.4), (-10.6, 11, 7.6), (6.4, 9.6, 5.4), (8.4, 8.2, 6.6), (10.8, 11, 7.8), (-14, 10, 8), (14, 10, 8)))
    area((-4, -3, 6), (0, 6, 3), 3, 240, (.62, .95, .86)); area((4.5, 2, 6), (0, 6.4, 4.4), 1.6, 220, (.62, .95, .86)); area((0, .8, 2.0), (0, 6, 3.6), 2.2, 45, (1, .74, .46)); haze((.075, .17, .125, 1), 10, 200, .85, .36)

def library():
    """A tall reading hall: shelves on both sides, an emerald window, a glowing ledger on a lectern."""
    D = mats_gate(); st, lac, lach, wood, gold = D["st"], D["lac"], D["lach"], D["wood"], D["gold"]; world((.006, .012, .010, 1), 1); mt = marble("mtile", .06, .8, info=True, base=(.10, .12, .105, 1), vein=(.35, .26, .11, 1)); md = marble("mdark", .06, 1.3, (.55, .42, .18, 1), (.006, .034, .015, 1), True)
    for j in range(20):
        for i in range(-5, 5): box((.994, .994, .1), (i + .5, -6 + j + .5, -.05), md if (i + j) % 2 else mt, .004)
    rn = random.Random(12); cols = [(.004, .055, .018, 1), (.008, .10, .03, 1), (.012, .012, .013, 1), (.10, .035, .014, 1), (.055, .02, .01, 1), (.34, .27, .16, 1), (.20, .11, .02, 1)]; cov = [stone(f"bk{i}", tuple(c * .7 for c in q[:3]) + (1,), q, 5, (.35, .7), .15) for i, q in enumerate(cols)]
    H = 6.2; X = 2.75; y0, y1 = -3.2, 9.6; bay = 1.6; ny = 8
    def bk(sd, x, y, z, w, h, d, m, lean=0):
        o = box((d, w, h), (x, y, z + h / 2), m, .008, (lean, 0, 0), 2)
        if rn.random() < .5: 
            for q in (.18, .82): box((.006, w * 1.02, .016), (x - sd * (d / 2 + .001), y, z + h * q), gold, .0)
    for sd in (-1, 1):
        box((.1, y1 - y0, H), (sd * (X + .42), (y0 + y1) / 2, H / 2), wood, 0)
        for k in range(ny + 1): y = y0 + k * bay; box((.5, .14, H), (sd * (X + .16), y, H / 2), lac, .015); lathe([(0, 0), (.085, 0), (.075, .1), (.07, H - .2), (0, H - .2)], (sd * (X - .12), y, .1), lac, 24); [torus(.08, .016, (sd * (X - .12), y, z), gold) for z in (.22, 2.95, H - .25)]
        for s in range(11):
            z = .32 + s * .54; box((.46, y1 - y0, .045), (sd * (X + .18), (y0 + y1) / 2, z - .025), lac, .006); box((.012, y1 - y0, .03), (sd * (X - .055), (y0 + y1) / 2, z - .025), gold, 0)
            for k in range(ny):
                y = y0 + k * bay + .10; end = y0 + (k + 1) * bay - .10
                while y < end - .03:
                    w = rn.uniform(.035, .10)
                    if y + w > end: break
                    if rn.random() < .05: y += rn.uniform(.06, .2); continue
                    h = rn.uniform(.30, .455); bk(sd, sd * (X + .14 + rn.uniform(-.02, .03)), y + w / 2, z, w - .004, h, .29, rn.choice(cov), rn.uniform(-.02, .02)); y += w
        box((.7, y1 - y0, .3), (sd * (X + .1), (y0 + y1) / 2, H + .1), lach, .03); box((.74, y1 - y0, .06), (sd * (X + .1), (y0 + y1) / 2, H - .04), gold, .01)
        # ladder
        lx = sd * (X - .55); ly = 3.6 if sd < 0 else 5.6
        for dy in (-.24, .24): tube([(lx, ly + dy, 0), (sd * (X - .1), ly + dy, 4.6)], .03, gold)
        for q in range(13): t = (q + .7) / 13.4; tube([(lx + (sd * (X - .1) - lx) * t, ly - .24, 4.6 * t), (lx + (sd * (X - .1) - lx) * t, ly + .24, 4.6 * t)], .02, wood)
    # ribs over the hall
    for k in range(0, ny + 1, 2):
        y = y0 + k * bay; P = [(math.cos(a) * (X + .1), y, H + .2 + math.sin(a) * 2.1) for a in [i / 24 * math.pi for i in range(25)]]; tube(P, .11, lac, res=6); tube([(x * .955, yy, z - .02) for x, yy, z in P], .02, gold)
    v = [(math.cos(i / 32 * math.pi) * (X + .3), yy, H + .25 + math.sin(i / 32 * math.pi) * 2.3) for yy in (y0 - 3, y1 + .5) for i in range(33)]; me = bpy.data.meshes.new("vault"); me.from_pydata(v, [], [(i, i + 1, i + 34, i + 33) for i in range(32)]); link(me, "vault", stone("vault", (.012, .03, .018, 1), (.03, .065, .04, 1), 1.2, (.6, .9), .2))
    # end wall and window
    wall(y1 + .5, -3.4, 3.4, 0, 9, stone("wallst", (.03, .036, .032, 1), (.10, .11, .095, 1), 2.0, (.5, .9), .5), arch=(0, 1.35, 3.6))
    gl = M("glow_glass", color=(0, 0, 0, 1)); p = gl.co("Object"); z = gl.n("SeparateXYZ", 2, None, i0=p); vv = gl.n("TexVoronoi", 1, None, Vector=p, Scale=2.6); gl.set(emit=gl.mix(gl.rng(z, -2.5, 2.8, 0, 1), (.02, .22, .06, 1), (.55, .95, .45, 1)), es=gl.math("MULTIPLY", gl.rng(gl.n("RGBToBW", 0, None, i0=vv), 0, 1, .6, 1.25), 2.1)); rr = 1.35 * 1.5; c = rr - 1.35; top = math.acos(c / rr); side = [(-c + math.cos(a) * rr, 3.6 + math.sin(a) * rr) for a in [i / 14 * top for i in range(15)]]; arch = [(1.35, 0)] + side + [(-x, z) for x, z in side[::-1]] + [(-1.35, 0)]
    prism(arch, .04, (0, y1 + .75, 0), gl, .002); prism([(4, -1), (4, 10), (-4, 10), (-4, -1)], .06, (0, y1 + .72, 0), D["ink"], .002, holes=[arch[::-1]])
    for x in (-.68, 0, .68): box((.05, .08, 6.4), (x, y1 + .6, 3.2), D["ink"], .008)
    for zz in (1.2, 2.2, 3.2, 4.2): box((2.8, .07, .045), (0, y1 + .6, zz), D["ink"], .008)
    torus(.5, .05, (0, y1 + .5, 4.35), gold, (math.pi / 2, 0, 0)); glyph("star", .8, (0, y1 + .46, 4.35), gold, .08)
    area((0, y1 + .3, 3.6), (0, 0, .4), 2.4, 260, (.55, 1, .55), size_y=4.6); card((0, 6.0, 3.0), (3.0, 7.5), (math.pi / 2 - .5, 0, 0), (.45, 1, .5, 1), .045, .8, (.4, .3), (.15, .8), 3, "add")
    # rug, lectern, ledger
    rug = M("rug", rough=.95, sheen=.5); q = rug.n("SeparateXYZ", 0, None, i0=rug.co("Object")); e = rug.math("ABSOLUTE", q); rug.set(color=rug.mix(rug.math("MULTIPLY", rug.rng(e, .74, .745, 0, 1), rug.rng(e, .84, .845, 1, 0)), (.004, .07, .02, 1), (.55, .33, .08, 1))); box((1.9, 11, .02), (0, 2.6, .012), rug, .004)
    ly = 3.4; lathe([(0, 0), (.52, 0), (.52, .06), (.44, .1), (.40, .16), (.14, .26), (.11, .5), (.16, .62), (.11, .74), (.13, 1.0), (.26, 1.12), (0, 1.12)], (0, ly, .02), lac, 64)
    for z, r in ((.10, .47), (.62, .165), (1.10, .25)): torus(r, .018, (0, ly, .02 + z), gold)
    with group((0, ly, 1.24), (.52, 0, 0), 1):
        box((1.16, .82, .05), (0, 0, 0), wood, .015); box((1.16, .05, .1), (0, -.42, .05), gold, .012); box((1.08, .74, .03), (0, 0, .045), cov[1], .01); pg = M("page", rough=.85, color=(.80, .70, .50, 1), emit=(1, .74, .38, 1), es=.55); tx = M("text", color=(.10, .05, .02, 1), rough=.9)
        for s in (-1, 1):
            n = 16; prof = [(s * .5 * i / n, .06 + .075 * math.sin(min(1, i / n * 1.25 + .06) * math.pi) ** .7 * (1 - .4 * i / n)) for i in range(n + 1)]; v = [(x, yy, zz) for yy in (-.34, .34) for x, zz in prof]; me = bpy.data.meshes.new("pg"); me.from_pydata(v, [], [(i, i + 1, i + n + 2, i + n + 1)[::s] for i in range(n)]); link(me, "pg", pg)
            for r in range(11): L = .32 if r % 5 != 4 else .2; box((L, .012, .003), (s * .27 - (0 if L > .3 else .06), .25 - r * .05, .127 - .012), tx, 0, (0, s * .10, 0))
        box((.05, .8, .004), (.03, -.10, .15), M("ribbon", color=(.02, .3, .08, 1), rough=.5), .001)
    point((0, ly - .1, 1.75), 26, (1, .72, .36), .15)
    for y in (0.6, 3.9, 7.2): tube([(0, y, 8.3), (0, y, 5.75)], .015, gold); paper(0, y, 5.5, .3, D, 46)
    for sd in (-1, 1):
        for y in (-1.6, 1.6, 4.8, 8.0): paper(sd * (X - .30), y, 2.95, .10, D, 15)
    area((-1.6, -5, 4.6), (0, 3, 1.5), 2.5, 130, (1, .86, .66)); haze((.03, .10, .05, 1), 7, 26, .4, .4)
