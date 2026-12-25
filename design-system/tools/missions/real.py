"""Realistic mission pictures: the ten subjects of the Missions page, one photographic style.
blender -b --factory-startup -P real.py -- <mission id> <card|wide> <labels dir> <out.png> <spp> [scale]
Tier light: C neutral steel, B green dusk, A amber, S green and gold."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props import *; from props import _ico
what, shot, LAB, out, spp, *rest = sys.argv[sys.argv.index("--") + 1:]; K = float(rest[0]) if rest else 1.0
SIZE = {"card": (1440, 960), "wide": (2000, 860)}
W, H = SIZE[shot]; reset(int(W * K), int(H * K), int(spp), look="AgX - Medium High Contrast"); L = lambda n: os.path.join(LAB, n + ".png")
rn = random.Random(7); WARM, SOFT, COOL = (1, .60, .28), (1, .80, .56), (.72, .90, .86)

# ── materials ─────────────────────────────────────────────
def env(exr, s, rot=0.0, cam=(.004, .006, .005, 1), tint=None):
    """Bundled HDRI lights and reflects; the camera sees a plain dark ground instead."""
    world(exr=exr, strength=s, rot=rot); nt = bpy.context.scene.world.node_tree; h = M.__new__(M); h.m, h.nt, h.b = bpy.context.scene.world, nt, None
    bg = nt.nodes["Background"]; src = bg.inputs[0].links[0].from_socket; g = h.n("RGBToBW", 0, None, i0=src); col = h.mix(.75, src, h.mix(1.0, g, tint, "MULTIPLY")) if tint else src
    b2 = nt.nodes.new("ShaderNodeBackground"); b2.inputs[0].default_value = cam; nt.links.new(col, bg.inputs[0]); mx = nt.nodes.new("ShaderNodeMixShader"); nt.links.new(h.n("LightPath", 0), mx.inputs[0]); nt.links.new(bg.outputs[0], mx.inputs[1]); nt.links.new(b2.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], next(n for n in nt.nodes if n.type == "OUTPUT_WORLD").inputs[0])
def sky(lo, mid, hi, s=1.0, top=.7):
    nt = bpy.context.scene.world.node_tree; h = M.__new__(M); h.m, h.nt, h.b = bpy.context.scene.world, nt, None; d = h.n("SeparateXYZ", 2, None, i0=h.n("TexCoord", "Generated"))
    cl = h.noise(2.2, 6, .6, .4, h.n("Mapping", 0, None, Vector=h.n("TexCoord", "Generated"), Scale=(1, 1, 5))); c = h.ramp(h.math("ADD", h.rng(d, -.02, top, 0, 1), h.rng(cl, .35, .7, -.07, .07)), [(0, lo), (.3, mid), (1, hi)]); bg = nt.nodes["Background"]; nt.links.new(c, bg.inputs[0]); bg.inputs[1].default_value = s
def flat(name, c, rough=.5, var=.18, sc=3.0, bump=.05, **kw):
    """Painted or cast surface with faint mottling, so nothing is one flat colour."""
    m = M(name, **kw); n = m.noise(sc, 6, .6); f = m.noise(sc * 30, 3, .5); m.set(color=m.mix(m.rng(n, .3, .7, 0, 1), tuple(x * (1 - var) for x in c[:3]) + (1,), tuple(min(1, x * (1 + var)) for x in c[:3]) + (1,)), rough=m.math("ADD", m.rng(n, .3, .7, rough * .85, rough * 1.15), m.rng(f, .3, .7, -.03, .03))); m.bump(f, bump, .003); return m
def wood(name, a, b, axis=0, sc=1.0, rough=.42, coat=.12, info=True):
    m = M(name, coat=coat, coatr=.2); co = m.co("Object")
    if info: r = m.n("ObjectInfo", "Random"); co = m.n("VectorMath", 0, {"operation": "ADD"}, i0=co, i1=m.n("CombineXYZ", 0, None, X=m.math("MULTIPLY", r, 31.0), Y=m.math("MULTIPLY", r, 17.0), Z=m.math("MULTIPLY", r, 23.0)))
    s = [11 * sc] * 3; s[axis] = .75 * sc; v = m.n("Mapping", 0, None, Vector=co, Scale=tuple(s)); g = m.n("TexNoise", 0, None, Vector=v, Scale=1.0, Detail=9, Roughness=.62, Distortion=.7); s2 = [70 * sc] * 3; s2[axis] = 1.6 * sc; p = m.n("TexNoise", 0, None, Vector=m.n("Mapping", 0, None, Vector=co, Scale=tuple(s2)), Scale=1.0, Detail=4)
    c = m.mix(m.rng(g, .3, .7, 0, 1), a, b); c = m.mix(m.rng(p, .56, .72, 0, .45), c, tuple(x * .35 for x in a[:3]) + (1,))
    if info: c = m.mix(m.rng(r, 0, 1, 0, .35), c, tuple(x * .5 for x in a[:3]) + (1,))
    m.set(color=c, rough=m.rng(g, .3, .7, rough * .8, rough * 1.25)); m.bump(m.math("ADD", g, m.math("MULTIPLY", p, .5)), .12, .004); return m
def courses(name, a, b, mortar, bw, bh, gap, rough, plane="XZ", offset=.5, bump=.6, coat=0.0, wet=0.0, wob=.25):
    """Tiles, bricks or paving from one node graph: every unit gets its own shade and tilt."""
    m = M(name, coat=coat, coatr=.04); p = m.co("Object"); x, y, z = (m.n("SeparateXYZ", i, None, i0=p) for i in range(3)); v = m.n("CombineXYZ", 0, None, X=x, Y=z if plane == "XZ" else y) if plane != "YZ" else m.n("CombineXYZ", 0, None, X=y, Y=z)
    def br(o, c1, c2, c3): return m.n("TexBrick", o, {"offset": offset, "squash": 1.0}, Vector=v, Color1=c1, Color2=c2, Mortar=c3, Scale=1.0, Mortar_Size=gap, Mortar_Smooth=.15, Bias=0.0, Brick_Width=bw, Row_Height=bh)
    f = br(1, a, b, mortar); u = m.n("RGBToBW", 0, None, i0=br(0, (0, 0, 0, 1), (1, 1, 1, 1), (.5, .5, .5, 1))); n = m.noise(6, 8, .62); c = m.mix(u, a, b); c = m.mix(m.rng(n, .35, .7, 0, .45), c, tuple(q * .55 for q in a[:3]) + (1,)); c = m.mix(f, c, mortar)
    r = m.math("ADD", m.rng(n, .3, .7, rough * .7, rough * 1.4), m.math("MULTIPLY", f, .45), True); h = m.math("ADD", m.math("MULTIPLY", m.math("SUBTRACT", 1.0, f), 1.0), m.math("MULTIPLY", n, wob))
    if wet: w = m.math("MULTIPLY", m.rng(m.noise(.55, 5, .55, .4), .40, .60, 0, 1), wet); r = m.math("ADD", m.math("MULTIPLY", r, m.math("SUBTRACT", 1.0, w)), m.math("MULTIPLY", w, .05), True); c = m.mix(m.math("MULTIPLY", w, .5), c, (.004, .005, .005, 1)); h = m.math("MULTIPLY", h, m.math("SUBTRACT", 1.0, m.math("MULTIPLY", w, .8)))
    m.set(color=c, rough=r); m.bump(h, bump, .012); return m
def pane(name="pane", tint=(.92, .97, .94, 1), k=.05):
    """Window glass: clear, with a true edge-on reflection and no black shadow."""
    m = bpy.data.materials.new("glow_" + name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); h = M.__new__(M); h.m, h.nt, h.b = m, nt, None; t = nt.nodes.new("ShaderNodeBsdfTransparent"); t.inputs[0].default_value = tint; g = nt.nodes.new("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value = .02
    mx = nt.nodes.new("ShaderNodeMixShader"); nt.links.new(h.math("ADD", h.math("MULTIPLY", h.n("LayerWeight", 1, None, Blend=.18), .8), k, True), mx.inputs[0]); nt.links.new(t.outputs[0], mx.inputs[1]); nt.links.new(g.outputs[0], mx.inputs[2]); o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(mx.outputs[0], o.inputs[0]); return m
def glow(c, s, name="glow"): return M("glow_" + name, color=(0, 0, 0, 1), emit=(*c[:3], 1), es=s)
def picture(png, w, h, loc, rot=(0, 0, 0), rough=.6, es=0.0, coat=0.0, bend=0.0, name="print", dark=1.0):
    """A printed sheet facing -y; bend curls it like paper."""
    n = 24; me = bpy.data.meshes.new(name); v = [((i / n - .5) * w, -bend * math.sin(i / n * math.pi) + bend * .6 * (j / n) ** 2, (j / n - .5) * h) for j in range(n + 1) for i in range(n + 1)]; me.from_pydata(v, [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]); uv = me.uv_layers.new(name="uv")
    for l in me.loops: i, j = l.vertex_index % (n + 1), l.vertex_index // (n + 1); uv.data[l.index].uv = (i / n, j / n)
    m = tex(png, name, rough, es, coat, dark); o = link(me, name, m, loc); o.rotation_euler = rot; return o
def tex(png, name, rough=.6, es=0.0, coat=0.0, dark=1.0):
    m = M(("glow_" if es else "") + name, rough=rough, coat=coat, coatr=.1); t = m.nt.nodes.new("ShaderNodeTexImage"); t.image = img(png); t.interpolation = "Cubic"; m.nt.links.new(m.co("UV"), t.inputs[0]); c = m.mix(1.0, t.outputs[0], (dark, dark, dark, 1), "MULTIPLY"); m.set(color=c if not es else (0, 0, 0, 1))
    if es: m.set(emit=t.outputs[0], es=es)
    else: m.bump(m.noise(90, 4), .06, .002)
    return m
def wrap(png, r0, r1, z0, z1, a0, a1, loc, name="wrap", rough=.55):
    """Label around a cone, readable from -y."""
    n = 40; me = bpy.data.meshes.new(name); v = [(math.cos(a) * r, math.sin(a) * r, z) for r, z in ((r0, z0), (r1, z1)) for a in [a0 + (a1 - a0) * i / n for i in range(n + 1)]]; me.from_pydata(v, [], [(i, i + 1, i + n + 2, i + n + 1) for i in range(n)]); uv = me.uv_layers.new(name="uv")
    for l in me.loops: q = l.vertex_index; uv.data[l.index].uv = ((q % (n + 1)) / n, q // (n + 1))
    return link(me, name, tex(png, name, rough), loc)
def words(t, size, loc, mat, depth=.02, font="Bodoni 72.ttc", bevel=.002, rot=(math.pi / 2, 0, 0), align="CENTER"):
    c = bpy.data.curves.new("txt", "FONT"); c.body = t; c.size = size; c.extrude = depth; c.bevel_depth = bevel; c.align_x = align; c.align_y = "CENTER"
    try: c.font = bpy.data.fonts.load("/System/Library/Fonts/Supplemental/" + font, check_existing=True)
    except Exception as e: print("font", e)
    o = bpy.data.objects.new("txt", c); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; c.materials.append(mat.m if isinstance(mat, M) else mat); return o

# ── shared pieces ─────────────────────────────────────────
_cube = {}
def brick(size, loc, mat, rot=(0, 0, 0), b=.03):
    """Bevelled block from one shared mesh per material: thousands stay cheap."""
    m = mat.m if isinstance(mat, M) else mat
    if m.name not in _cube:
        x = .5; i = .5 - b; v = [(sx * (x if a == 0 else i), sy * (x if a == 1 else i), sz * (x if a == 2 else i)) for a in range(3) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]; import bmesh; bm = bmesh.new(); [bm.verts.new(q) for q in v]; bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.dissolve_limit(bm, angle_limit=.01, verts=bm.verts, edges=bm.edges); me = bpy.data.meshes.new("brick"); bm.to_mesh(me); bm.free(); me.materials.append(m); _cube[m.name] = me
    o = bpy.data.objects.new("brick", _cube[m.name]); bpy.context.collection.objects.link(o); o.location = loc; o.scale = size; o.rotation_euler = rot; return o
def lathe_at(p, loc, m, seg=64): return lathe(p, loc, m, seg)
def bokeh(n, y, x, z0, z1, cols, r=(.05, .12), es=6, seed=2):
    q = random.Random(seed); ms = [glow(c, es, f"bk{i}") for i, c in enumerate(cols)]
    for _ in range(n): o = ball(q.uniform(*r), (q.uniform(-x, x), y + q.uniform(-.8, .8), q.uniform(z0, z1)), q.choice(ms), seg=16); o.visible_diffuse = False
_leaf = {}
def leaves(c, rx, rz, n, mat, size=.12, seed=1, squash=1.0):
    """Loose foliage: curved leaves scattered through an ellipsoid shell."""
    if mat.m.name not in _leaf:
        v = []; f = []; k = 6
        for i in range(k + 1): t = i / k; w = math.sin(math.pi * min(1, t * 1.02)) ** .8 * .26; z = -.28 * t * t; v += [(-w, t, z + .06 * w), (0, t, z), (w, t, z + .06 * w)]
        for i in range(k): f += [(3 * i, 3 * i + 1, 3 * i + 4, 3 * i + 3), (3 * i + 1, 3 * i + 2, 3 * i + 5, 3 * i + 4)]
        me = bpy.data.meshes.new("leaf"); me.from_pydata(v, [], f); me.update(); me.polygons.foreach_set("use_smooth", [True] * len(f)); me.materials.append(mat.m); _leaf[mat.m.name] = me
    q = random.Random(seed)
    for _ in range(n):
        a, e, d = q.uniform(0, math.tau), math.asin(q.uniform(-.9, 1)), q.uniform(.35, 1) ** .5; o = bpy.data.objects.new("leaf", _leaf[mat.m.name]); bpy.context.collection.objects.link(o); o.location = (c[0] + math.cos(a) * math.cos(e) * rx * d, c[1] + math.sin(a) * math.cos(e) * rx * d * squash, c[2] + math.sin(e) * rz * d); s = size * q.uniform(.7, 1.25); o.scale = (s, s, s); o.rotation_euler = (q.uniform(-.7, .5), q.uniform(-.6, .6), a - math.pi / 2 + q.uniform(-.6, .6))
def leafmat():
    m = M("leafm", rough=.38, sss=.05, coat=.15); m.set(color=m.mix(m.n("ObjectInfo", "Random"), (.012, .062, .018, 1), (.045, .15, .038, 1))); return m
def potted(x, y, h, r, pot, lf, seed=1, z=0, n=170):
    lathe([(0, 0), (r * .72, 0), (r * .78, .02), (r, h * .36), (r * 1.04, h * .36), (r * 1.04, h * .40), (r * .93, h * .40), (r * .9, h * .34), (0, h * .34)], (x, y, z), pot, 64)
    for i in range(5): a = i * 1.3 + seed; tube([(x, y, z + h * .33), (x + math.cos(a) * r * .3, y + math.sin(a) * r * .3, z + h * .55), (x + math.cos(a) * r * .8, y + math.sin(a) * r * .8, z + h * .8)], .008, lf, res=2)
    leaves((x, y, z + h * .72), r * 1.45, h * .34, n, lf, h * .17, seed)
def chair(x, y, rz, wd, seat, k=1.0, z=0):
    """Bentwood café chair."""
    with group((x, y, z), (0, 0, rz), k):
        lathe([(0, .435), (.19, .435), (.205, .447), (.205, .462), (.185, .474), (0, .468)], (0, 0, 0), seat, 64); torus(.196, .014, (0, 0, .447), wd); torus(.155, .009, (0, 0, .20), wd)
        for a in (.75, 2.39, 3.9, 5.52): c, s = math.cos(a), math.sin(a); tube([(c * .15, s * .15, .44), (c * .165, s * .165, .22), (c * .215, s * .215, 0)], .0145, wd)
        P = [(-.17, .11, .45), (-.19, .16, .62), (-.19, .20, .78), (-.12, .225, .885), (0, .235, .915), (.12, .225, .885), (.19, .20, .78), (.19, .16, .62), (.17, .11, .45)]; tube(P, .0145, wd, res=8); tube([(-.10, .14, .45), (-.115, .18, .62), (-.07, .212, .76), (0, .22, .80), (.07, .212, .76), (.115, .18, .62), (.10, .14, .45)], .010, wd, res=6)
def mug(body, trim=None, latte=True, smoke=0.0, k=1.0, saucer=True):
    """Plain modern cup with a thick lip. Foot at z 0, about 1 wide."""
    if saucer: lathe([(0, .012), (.34, .012), (.36, 0), (.40, 0), (.42, .02), (.70, .085), (.775, .125), (.782, .14), (.765, .146), (.69, .115), (.42, .055), (.36, .05), (0, .05)], (0, 0, 0), body, 192)
    z = .05; o = [(0, .02), (.22, .02), (.235, 0), (.27, 0), (.28, .025), (.36, .09), (.45, .22), (.497, .38), (.515, .56), (.52, .66), (.514, .672), (.498, .672), (.488, .655), (.48, .54), (.455, .36), (.40, .20), (.30, .10), (0, .08)]; lathe(o, (0, 0, z), body, 224)
    P = [(.485, 0, z + .54), (.60, 0, z + .575), (.72, 0, z + .54), (.755, 0, z + .42), (.70, 0, z + .28), (.58, 0, z + .20), (.44, 0, z + .205)]; tube(P, .037, body, res=12, taper=lambda t: 1.12 - .35 * math.sin(math.pi * t))
    if trim: torus(.507, .0075, (0, 0, z + .671), trim, a=192)
    if latte:
        n = 128; me = bpy.data.meshes.new("cof"); R0 = .4835; v = [(0, 0, 0)] + [(math.cos(i / n * math.tau) * r, math.sin(i / n * math.tau) * r, zz) for r, zz in ((R0 * .96, 0), (R0 * 1.004, .009)) for i in range(n)]; me.from_pydata(v, [], [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + i, 1 + n + i, 1 + n + (i + 1) % n, 1 + (i + 1) % n) for i in range(n)]); uv = me.uv_layers.new(name="uv")
        for l in me.loops: q = me.vertices[l.vertex_index].co; uv.data[l.index].uv = (q.x / R0 / 2.06 + .5, q.y / R0 / 2.06 + .5)
        m = tex(L("latte"), "latte", .22, 0, .35, .62); link(me, "coffee", m, (0, 0, z + .588))
    if smoke: steam((.02, .06, z + .62), .95, 1.7, smoke, 1); steam((-.06, -.08, z + .62), .7, 1.25, smoke * .7, 4)
def beans(pts, k=.075, z=0):
    bn = M("bean", rough=.34, coat=.25, coatr=.2); bn.set(color=bn.mix(bn.noise(5), (.030, .011, .005, 1), (.105, .040, .015, 1))); me = _ico(48); q = random.Random(4)
    for v in me.vertices: x, y, zz = v.co; g = math.exp(-((x + .08 * math.sin(y * 3)) / .10) ** 2) * .34 if zz > 0 else 0; v.co = (x * .64, y * .95, (zz * .55 if zz > 0 else zz * .42) - g * .5)
    me.materials.append(bn.m)
    for x, y in pts: o = bpy.data.objects.new("bean", me); bpy.context.collection.objects.link(o); s = k * q.uniform(.85, 1.1); o.scale = (s,) * 3; o.location = (x, y, z + k * .42); o.rotation_euler = (q.uniform(-.5, .5), q.uniform(-.4, .4), q.uniform(0, 6))
def pendant(x, y, z, top, shade, inner, bulb, power, r=.22, col=WARM):
    tube([(x, y, top), (x, y, z + r * 1.05)], .008, shade, res=3); lathe([(.02, r * 1.05), (.045, r * 1.05), (.05, r * .82), (r * .42, r * .74), (r * .82, r * .42), (r, 0), (r * .985, 0)], (x, y, z), shade, 96); lathe([(r * .985, .002), (r * .80, r * .39), (r * .40, r * .71), (.02, r * .78)], (x, y, z), inner, 96); b = ball(r * .24, (x, y, z + r * .22), bulb, seg=24); b.visible_shadow = False; point((x, y, z + r * .1), power, col, r * .22)
def person(mat, hair, arms=0, kind=0, legs=True):
    """A standing figure seen from behind, 1.72 tall at the origin. Returns one joined mesh."""
    before = set(bpy.data.objects); E = lambda c, sx, sy, sz, m=mat: ball(1, c, m, seg=28)
    def ell(c, sx, sy, sz, m, rx=0): o = ball(1, c, m, seg=28); o.scale = (sx, sy, sz); o.rotation_euler.x = rx
    ell((0, 0, 1.585), .076, .095, .115, mat); ell((0, .012, 1.615), .086, .102, .105, hair)
    if kind == 1: ell((0, .055, 1.50), .092, .060, .165, hair)
    if kind == 2: ell((0, .10, 1.67), .042, .042, .042, hair)
    if kind == 3: ell((0, .07, 1.44), .035, .030, .19, hair)
    lathe([(0, 1.54), (.050, 1.53), (.052, 1.46), (.075, 1.43), (0, 1.42)], (0, 0, 0), mat, 24)
    o = lathe([(0, 1.455), (.07, 1.45), (.13, 1.425), (.185, 1.385), (.205, 1.33), (.200, 1.24), (.180, 1.12), (.168, 1.02), (.178, .92), (.186, .84), (.17, .80), (0, .80)], (0, 0, 0), mat, 40); o.scale = (1.06, .58, 1)
    for s in (-1, 1):
        ell((s * .188, 0, 1.372), .062, .062, .066, mat)
        if arms == 2 or (arms == 1 and s > 0): P = [(s * .195, 0, 1.37), (s * .255, -.03, 1.52), (s * .262, -.05, 1.63), (s * .235, -.07, 1.76), (s * .20, -.08, 1.90)]
        elif arms == 3 and s > 0: P = [(s * .195, 0, 1.37), (s * .27, .02, 1.24), (s * .28, -.08, 1.13), (s * .22, -.22, 1.20), (s * .16, -.30, 1.30)]
        else: P = [(s * .195, 0, 1.37), (s * .235, .02, 1.22), (s * .250, .02, 1.10), (s * .250, -.03, .96), (s * .240, -.05, .84)]
        tube(P, .046, mat, res=6, taper=lambda t: 1.12 - .45 * t); ell(P[-1], .036, .030, .055, mat)
        if legs: tube([(s * .085, 0, .84), (s * .095, .01, .62), (s * .10, .015, .45), (s * .105, .03, .25), (s * .11, .03, .06)], .078, mat, res=6, taper=lambda t: 1.08 - .42 * t); ell((s * .115, -.03, .04), .048, .115, .042, mat)
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); import bmesh; bm = bmesh.new(); new = [o for o in bpy.data.objects if o not in before]; idx = []
    for o in new:
        t = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); t.transform(o.matrix_world); n0 = len(bm.faces); bm.from_mesh(t); bm.faces.ensure_lookup_table(); h = o.data.materials[0].name == hair.m.name
        for f in bm.faces[n0:]: f.material_index = 1 if h else 0; f.smooth = True
        bpy.data.meshes.remove(t)
    bm.normal_update(); seed = kind * 7.3 + arms * 3.1
    for v in bm.verts:
        if v.link_faces and v.link_faces[0].material_index == 1: n = noise.noise((v.co.x * 34 + seed, v.co.y * 34, v.co.z * 26)); v.co += v.normal * (.006 + .020 * n)
    me = bpy.data.meshes.new("person"); bm.to_mesh(me); bm.free(); me.materials.append(mat.m); me.materials.append(hair.m); [bpy.data.objects.remove(o) for o in new]; return me
def crowd(n, x, y0, y1, dy, mats, h=1.0, seed=3, up=.45, z=0):
    q = random.Random(seed); hr = flat(f"hair{seed}", (.008, .007, .006, 1), .5); ms = [person(q.choice(mats), hr, a, k, False) for a, k in ((0, 0), (0, 1), (1, 0), (2, 0), (0, 2), (1, 1), (0, 3), (2, 2))]; y = y0
    while y < y1:
        k = -x + q.uniform(0, .4)
        while k < x: o = bpy.data.objects.new("man", q.choice(ms if q.random() < up * 2 else ms[:2])); bpy.context.collection.objects.link(o); s = h * q.uniform(.93, 1.07); o.scale = (s, s, s); o.location = (k, y + q.uniform(-.15, .15), z); o.rotation_euler = (0, 0, q.uniform(-.3, .3)); k += q.uniform(.46, .70)
        y += dy
def books(sd_axis, x, y0, y1, z, d, mats, gold, face=1, hmax=.40):
    """One shelf of books along y (sd_axis 'y') or x."""
    y = y0
    while y < y1 - .03:
        w = rn.uniform(.03, .085)
        if y + w > y1: break
        if rn.random() < .05: y += rn.uniform(.05, .16); continue
        h = rn.uniform(.62, .98) * hmax; ln = rn.choice((0, 0, 0, 0, .05, -.04)); m = rn.choice(mats); dp = d * rn.uniform(.8, 1); c = (x + rn.uniform(-.012, .012), y + w / 2, z + h / 2) if sd_axis == "y" else (y + w / 2, x + rn.uniform(-.012, .012), z + h / 2)
        brick((dp, w * .95, h) if sd_axis == "y" else (w * .95, dp, h), c, m, (ln, 0, 0) if sd_axis == "y" else (0, ln, 0), .05)
        if rn.random() < .4:
            for t in (.2, .82): brick((.004, w * .96, .008) if sd_axis == "y" else (w * .96, .004, .008), (c[0] + face * dp / 2, c[1], z + h * t) if sd_axis == "y" else (c[0], c[1] + face * dp / 2, z + h * t), gold)
        y += w

# ── the ten pictures ──────────────────────────────────────
def shopfront(build=False):
    """Brew & Bloom at dusk after rain. With build=True the fit-out crew is still at work."""
    sky((.34, .25, .14, 1), (.060, .115, .092, 1), (.014, .036, .034, 1), 1.0)
    tile = courses("gtile", (.004, .058, .019, 1), (.010, .105, .036, 1), (.012, .020, .015, 1), .15, .075, .006, .12, bump=.35, coat=.5); brk = courses("brk", (.060, .036, .026, 1), (.115, .062, .040, 1), (.075, .070, .062, 1), .23, .076, .011, .75, wob=.7, bump=.9)
    pave = courses("pave", (.050, .052, .050, 1), (.085, .087, .082, 1), (.012, .013, .012, 1), .62, .62, .010, .5, "XY", .5, .5, wet=1.0, wob=.5); road = flat("road", (.016, .018, .018, 1), .6, .4, 5, .5)
    n = road.noise(.5, 5, .55, .4); w = road.rng(n, .42, .56, 0, 1); road.set(rough=road.rng(w, 0, 1, .62, .05)); blk = flat("steelb", (.010, .012, .011, 1), .32, .3, 6, metal=.5); green = flat("paint", (.004, .050, .018, 1), .28, .15, 2, coat=.4); brass = metal("brass", F_GOLD, .22, .4, 5); oak = wood("oak", (.16, .080, .032, 1), (.36, .20, .09, 1), 2); oakh = wood("oakh", (.16, .080, .032, 1), (.36, .20, .09, 1), 0)
    white = flat("ivory", (.62, .59, .50, 1), .5); stucco = flat("stucco", (.30, .19, .10, 1), .85, .12, 2, .2); gl = pane(); lf = leafmat(); clay = flat("pot", (.020, .024, .022, 1), .55)
    box((40, 8, .3), (0, -3.9, -.15), pave, 0); box((40, .22, .16), (0, -7.95, -.09), flat("kerb", (.11, .115, .11, 1), .7), .02); box((40, 14, .1), (0, -15, -.21), road, 0)
    # building: brick above, tiled shop below, plain neighbours either side
    box((7.78, .5, 4.6), (0, .25, 6.35), brk, 0); [box((.14, .4, 8.6), (q * 3.84, .30, 4.3), brk, 0) for q in (-1, 1)]; box((7.62, .30, .98), (0, .17, 3.58), green, .01); box((7.9, .7, .16), (0, .1, 4.06), green, .02); box((7.9, .62, .08), (0, .12, 3.10), green, .015)
    for x in (-3.5, 3.5): box((.6, .5, 3.1), (x, .2, 1.55), tile, .0); box((.66, .56, .14), (x, .18, .07), clay, .01)
    for x in (-2.3, 0, 2.3):
        box((1.16, .2, 1.9), (x, .05, 5.7), blk, .01); box((1.0, .05, 1.74), (x, -.05, 5.7), flat("dusk", (.012, .02, .018, 1), .05, coat=1.0) if x else glow((1, .62, .30), .8, "lit"), 0); box((1.3, .4, .1), (x, -.05, 4.70), white, .01); box((.05, .08, 1.8), (x, -.09, 5.7), blk, 0); box((1.05, .08, .05), (x, -.09, 5.85), blk, 0)
    for s in (-1, 1):
        box((9, 1, 9.4), (s * 8.36, .55, 4.7), courses(f"nb{s}", (.050, .052, .046, 1), (.075, .078, .068, 1), (.05, .05, .045, 1), .23, .076, .010, .85, wob=.7, bump=.8), 0)
        for x in (6.0, 8.6) if s > 0 else (): box((1.5, .1, 2.0), (s * x, .04, 1.75), flat("shut", (.014, .022, .019, 1), .35), .01); [box((1.5, .03, .03), (s * x, -.03, .85 + k * .1), blk, 0) for k in range(19)]; box((1.1, .1, 1.7), (s * x, .04, 5.6), flat("nw", (.01, .015, .014, 1), .05, coat=1.0) if x < 7 else glow((1, .58, .26), .55, "nlit"), 0)
    # fascia and sign
    box((7.0, .24, .80), (0, -.02, 3.60), green, .015); box((6.86, .02, .66), (0, -.145, 3.60), green, .006)
    if not build: words("Brew & Bloom", .60, (-.35, -.185, 3.61), brass, .022, bevel=.005)
    else:
        words("Brew & Blo", .60, (-1.62 + .02, -.185, 3.61), brass, .022, bevel=.005, align="LEFT")
    for x in (-2.6, -.9, .9, 2.6): tube([(x, -.14, 4.02), (x, -.34, 4.18), (x, -.52, 4.12), (x, -.55, 4.04)], .012, blk); lathe([(.02, .10), (.05, .09), (.11, 0), (.105, 0), (.04, .08)], (x, -.55, 3.96), blk, 32); area((x, -.54, 3.99), (x, -.12, 3.58), .10, 11 if not build else 7, SOFT)
    # glazing
    a, b = -3.2, 1.05; dx0, dx1 = 1.25, 2.55; box((b - a, .22, .52), ((a + b) / 2, .02, .28), tile, .01); box((b - a + .06, .34, .06), ((a + b) / 2, -.02, .56), oakh, .01)
    for i in range(5): box((.055, .10, 2.55), (a + (b - a) * i / 4, 0, 1.82), blk, .006)
    for z in (.60, 2.35, 3.06): box((b - a, .10, .055), ((a + b) / 2, 0, z), blk, .006)
    box((b - a, .008, 2.5), ((a + b) / 2, 0, 1.82), gl, 0).visible_shadow = False
    for x in (b + .1, dx1 + .35, 3.17): box((.12, .16, 3.1), (x, 0, 1.55), blk, .008)
    box((2.1, .12, .07), (2.1, 0, 2.42), blk, .006); box((.25, .05, 2.4), (dx1 + .17, .0, 1.2), blk, 0)
    dx = (dx0 + dx1) / 2
    for x in (dx0 + .05, dx1 - .05): box((.10, .06, 2.3), (x, .03, 1.18), oak, .01)
    for z, hh in ((.14, .24), (2.28, .10), (1.05, .08)): box((dx1 - dx0 - .1, .06, hh), (dx, .03, z), oakh, .01)
    box((dx1 - dx0, .008, 2.2), (dx, .03, 1.2), gl, 0).visible_shadow = False; box((2.0, .008, .6), (2.1, 0, 2.74), gl, 0).visible_shadow = False; tube([(dx0 + .13, -.04, .85), (dx0 + .13, -.10, .92), (dx0 + .13, -.10, 1.35), (dx0 + .13, -.04, 1.42)], .014, brass); words("Open", .17, (dx, -.01, 1.62), white, .001, bevel=0) if not build else None
    # interior
    wt = courses("wt", (.60, .57, .49, 1), (.72, .69, .60, 1), (.34, .31, .26, 1), .20, .10, .006, .18, bump=.3); box((7, .1, 3.2), (0, 4.4, 1.6), wt if not build else stucco, 0); [box((.1, 4.4, 3.2), (s * 3.3, 2.2, 1.6), stucco, 0) for s in (-1, 1)]; box((7, 4.4, .06), (0, 2.2, 3.16), white, 0); box((7, 4.4, .06), (0, 2.2, .0), wood("fl", (.12, .06, .025, 1), (.26, .14, .06, 1), 1, .8), 0)
    if not build:
        gs = [M(f"bot{i}", color=c, rough=.12, coat=.6) for i, c in enumerate(((.62, .57, .46, 1), (.02, .13, .05, 1), (.10, .035, .012, 1), (.45, .24, .05, 1), (.03, .035, .035, 1)))]
        for z in (1.55, 2.0, 2.45):
            box((5.4, .26, .035), (-.3, 4.2, z), oakh, .005)
            for k in range(34):
                if rn.random() < .14: continue
                q = rn.uniform(.035, .065); hh = rn.uniform(.12, .30); lathe([(0, 0), (q, 0), (q, hh * .62), (q * .42, hh * .8), (q * .42, hh), (0, hh)], (-2.9 + k * .155, 4.18, z + .02), rn.choice(gs), 18)
        for k in range(44): box((.055, .05, .98), (-2.85 + k * .085, 2.40, .55), oak, .008)
        box((3.9, .75, .06), (-1.0, 2.75, 1.09), marble("ctop", .1, 2.4), .012); box((3.7, .6, 1.0), (-1.0, 2.76, .55), oak, 0)
        st = metal("chrome", (.62, .62, .60, 1), .14, .2, 4); box((.95, .42, .36), (-1.9, 2.85, 1.38), st, .03); box((.99, .46, .05), (-1.9, 2.85, 1.58), blk, .01); [lathe([(0, 0), (.04, 0), (.04, .12), (0, .12)], (-2.15 + i * .25, 2.62, 1.24), blk, 20) for i in range(3)]; [lathe([(0, 0), (.045, 0), (.05, .07), (0, .07)], (-2.2 + (i % 5) * .13, 2.85, 1.61 + (i // 5) * .072), white, 20) for i in range(10)]
        box((1.0, .5, .02), (.05, 2.75, 1.60), gl, 0); box((1.0, .02, .46), (.05, 2.50, 1.36), gl, 0); [ball(.055, (-.35 + (i % 7) * .13, 2.62 + (i // 7) * .13, 1.16), M(f"bun{i % 3}", color=((.42, .19, .055, 1), (.55, .30, .10, 1), (.20, .075, .025, 1))[i % 3], rough=.45), sz=.6, seg=20) for i in range(14)]
        for x in (-2.4, -1.2, 0): pendant(x, 1.9, 2.05, 3.1, green, white, glow((1, .74, .42), 22, "bulb"), 42, .21)
        pendant(2.0, 2.4, 2.25, 3.1, green, white, glow((1, .74, .42), 22, "bulb"), 34, .21)
        for x in (-2.6, -1.75, -.9): lathe([(0, .70), (.16, .70), (.17, .72), (.16, .75), (0, .75)], (x, .75, 0), oak, 40); [tube([(x + math.cos(t) * .10, .75 + math.sin(t) * .10, .71), (x + math.cos(t) * .19, .75 + math.sin(t) * .19, 0)], .011, blk) for t in (.8, 2.4, 3.9, 5.5)]
        box((3.6, .36, .05), (-1.6, .32, .98), oakh, .01); potted(.62, .5, .85, .15, clay, lf, 5, .6); picture(L("menu"), 1.25, .90, (1.9, 4.30, 1.9), rough=.8); box((1.33, .03, .98), (1.9, 4.33, 1.9), oakh, .006)
        area((-.6, 2.2, 3.05), (-.6, 3.6, 1.2), 2.6, 60, SOFT, size_y=1.0); area((0, 1.4, 3.0), (0, -1.6, 0), 3.0, 70, WARM, size_y=.8)
        # pavement: tables, planters, A-board, bicycle
        for x, y in ((-2.45, -1.75), (-.45, -1.95)):
            lathe([(0, 0), (.21, 0), (.20, .018), (.03, .045), (.022, .70), (0, .70)], (x, y, 0), blk, 40); lathe([(0, .70), (.31, .70), (.32, .712), (.31, .728), (0, .728)], (x, y, 0), marble("ttop", .08, 3), 72); torus(.318, .008, (x, y, .714), brass)
            with group((x + .07, y - .05, .728), (0, 0, .5), .11): mug(white, None, True)
            chair(x - .55, y + .05, 1.5, oak, oak); chair(x + .55, y + .02, -1.7, oak, oak)
            lathe([(0, 0), (.035, 0), (.035, .07), (.031, .07), (.031, .01), (0, .01)], (x - .12, y + .06, .728), pane("cup"), 24); point((x - .12, y + .06, .765), 1.0, (1, .5, .16), .015); ball(.012, (x - .12, y + .06, .765), glow((1, .55, .18), 30, "fl"), sz=1.8, seg=12)
        potted(3.45, -.55, 1.45, .27, clay, lf, 2, n=260); potted(1.02, -.45, 1.15, .22, clay, lf, 3, n=220); potted(-3.55, -.55, 1.5, .27, clay, lf, 4, n=260)
        with group((2.55, -1.75, 0), (.0, 0, -.32)):
            with group((0, -.24, 0), (-.20, 0, 0)): box((.66, .03, 1.02), (0, 0, .53), oak, .008); picture(L("menu"), .58, .86, (0, -.019, .56), rough=.85)
            with group((0, .24, 0), (.20, 0, 0)): box((.66, .03, 1.02), (0, 0, .53), oak, .008)
        awning(-3.25, 1.15, -.16, 3.06, .95, .40, 13)
        for i in range(2): torus(.33, .016, (4.35 + i * 1.02, -.62, .345), blk, (math.pi / 2, 0, 0)); torus(.31, .006, (4.35 + i * 1.02, -.62, .345), brass, (math.pi / 2, 0, 0)); [tube([(4.35 + i * 1.02, -.62, .345), (4.35 + i * 1.02 + math.cos(t) * .31, -.62, .345 + math.sin(t) * .31)], .0015, brass, res=1) for t in [k / 14 * math.tau for k in range(14)]]
        F = lambda *p: tube([(4.35 + x, -.62, z) for x, z in p], .015, green); F((0, .345), (.42, .33)); F((0, .345), (.32, .80)); F((.42, .33), (.32, .86)); F((.42, .33), (.86, .78)); F((.32, .78), (.84, .82)); F((.84, .90), (.88, .72), (1.02, .345)); tube([(5.19, -.86, .98), (5.24, -.72, .96), (5.19, -.62, .92), (5.24, -.52, .96), (5.19, -.38, .98)], .012, blk); box((.24, .12, .05), (4.66, -.62, .90), oak, .02)
        # blade sign
        sx, sy = 3.55, -.75; tube([(sx, .0, 2.88), (sx, -1.1, 2.88)], .018, blk); lathe([(0, -.03), (.33, -.03), (.35, 0), (.33, .03), (0, .03)], (sx, sy, 2.46), green, 96).rotation_euler.x = math.pi / 2; torus(.34, .02, (sx, sy, 2.46), brass, (math.pi / 2, 0, 0)); cupmark(.46, (sx + .0, sy - .045, 2.46), brass, .025); area((sx, sy - .9, 3.0), (sx, sy, 2.46), .25, 12, SOFT)
    else:
        for x in (-2.2, -.4, 1.9): tube([(x, 1.8, 3.1), (x, 1.8, 2.35)], .006, blk); ball(.055, (x, 1.8, 2.3), glow((1, .78, .46), 40, "bulb"), sz=1.25, seg=20); point((x, 1.8, 2.22), 95, WARM, .05)
        kraft = flat("kraft", (.30, .19, .09, 1), .8, .15, 1.5, .4); box((.98, .01, 1.1), (-2.62, .05, 1.16), kraft, 0); box((.98, .01, 1.72), (-.55, .05, 1.48), kraft, 0); ply = wood("ply", (.42, .27, .13, 1), (.60, .42, .23, 1), 0, .7, .6, 0)
        for k in range(5): box((1.9, .55, .025), (-.6, 1.5, .66 + k * .027), ply, 0)
        for x in (-1.3, .1): box((.05, .5, .62), (x, 1.5, .34), ply, 0)
        tube([(1.0, 2.6, 0), (1.35, 3.6, 2.6)], .02, brass); tube([(1.45, 2.6, 0), (1.8, 3.6, 2.6)], .02, brass)
        # scaffold, two lifts, with boards, ladder and netting
        pipe = metal("pipe", (.55, .56, .55, 1), .34, .8, 5); cl = flat("clamp", (.20, .12, .03, 1), .4, metal=.8); xs = (-3.9, -1.95, 0, 1.95, 3.9); y0, y1 = -1.55, -.60
        for x in xs:
            for y in (y0, y1): tube([(x, y, 0), (x, y, 6.6)], .026, pipe); box((.2, .2, .02), (x, y, .01), ply, 0)
            for z in (2.62, 4.75): tube([(x, y0 - .15, z), (x, y1 + .1, z)], .024, pipe); [box((.075, .085, .085), (x, y, z), cl, .015) for y in (y0, y1)]
        for z in (2.62, 3.12, 3.62, 4.75, 5.25, 5.75):
            for y in ((y0, y1) if z in (2.62, 4.75) else (y0,)): tube([(-4.3, y, z + .05), (4.3, y, z + .05)], .024, pipe)
        tube([(-3.9, y0 - .04, .2), (-1.95, y0 - .04, 2.6)], .022, pipe); tube([(3.9, y0 - .04, .2), (1.95, y0 - .04, 2.6)], .022, pipe)
        for z in (2.70, 4.83):
            for k in range(4): box((8.3, .215, .038), (0, y0 + .13 + k * .23, z), ply, .004)
        lx = 3.0; [tube([(lx + s * .19, y0 - .52, 0), (lx + s * .19, y0 + .04, 3.55)], .02, brass) for s in (-1, 1)]; [tube([(lx - .19, y0 - .52 + .56 * t, 3.55 * t), (lx + .19, y0 - .52 + .56 * t, 3.55 * t)], .014, brass) for t in [(k + .6) / 13 for k in range(13)]]
        words("om", .60, (1.35, y0 + .12, 2.97), brass, .022, bevel=.005, align="LEFT", rot=(math.pi / 2 - .22, 0, .05))
        net = bpy.data.materials.new("glow_net"); net.use_nodes = True; h = M.__new__(M); h.m, h.nt = net, net.node_tree; h.nt.nodes.clear(); h.b = None; d = h.nt.nodes.new("ShaderNodeBsdfTranslucent"); d.inputs[0].default_value = (.012, .15, .042, 1); d2 = h.nt.nodes.new("ShaderNodeBsdfDiffuse"); d2.inputs[0].default_value = (.006, .085, .024, 1); a1 = h.nt.nodes.new("ShaderNodeAddShader"); h.nt.links.new(d.outputs[0], a1.inputs[0]); h.nt.links.new(d2.outputs[0], a1.inputs[1]); t = h.nt.nodes.new("ShaderNodeBsdfTransparent"); mx = h.nt.nodes.new("ShaderNodeMixShader"); mx.inputs[0].default_value = .55; h.nt.links.new(t.outputs[0], mx.inputs[1]); h.nt.links.new(a1.outputs[0], mx.inputs[2]); o = h.nt.nodes.new("ShaderNodeOutputMaterial"); h.nt.links.new(mx.outputs[0], o.inputs[0])
        nx, nz = 90, 16; v = [(-4.1 + 8.2 * i / nx, y0 - .06 - .05 * math.sin(i * .9) * (1 - j / nz) - .03 * math.sin(i * .37 + j), 4.95 + 1.6 * j / nz - .10 * abs(math.sin(i / nx * math.pi * 4)) * (1 - (j / nz)) * -1) for j in range(nz + 1) for i in range(nx + 1)]; me = bpy.data.meshes.new("net"); me.from_pydata(v, [], [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nz) for i in range(nx)]); link(me, "net", net)
        for k, x in enumerate((-2.9, -2.45)): lathe([(0, 0), (.13, 0), (.145, .30), (.155, .30), (.15, .32), (.135, .31), (.13, .27), (0, .27)], (x, -2.35 - k * .2, 0), (white, green)[k], 48); disc(.133, (x, -2.35 - k * .2, .275), flat(f"pt{k}", ((.004, .07, .025, 1), (.62, .59, .5, 1))[k], .15))
        for k in range(6): box((2.4, .14, .045), (.1 + (k % 2) * .06, -2.55 + (k % 3) * .15, .03 + (k // 3) * .047), ply, .004)
        for x in (1.95, -4.6): lathe([(0, 0), (.20, 0), (.20, .025), (.135, .03), (.03, .62), (0, .62)], (x, -3.0, 0), flat("cone", (.55, .13, .012, 1), .5), 48); lathe([(.099, .22), (.072, .37), (.070, .37)], (x, -3.0, 0), white, 48)
        # flood light on a tripod
        tx, ty = 4.3, -3.2; [tube([(tx, ty, 1.25), (tx + math.cos(t) * .5, ty + math.sin(t) * .5, 0)], .014, brass) for t in (.4, 2.5, 4.6)]; tube([(tx, ty, 1.2), (tx, ty, 1.95)], .014, blk)
        with group((tx, ty, 2.05), (.25, 0, .95)): box((.42, .09, .30), (0, 0, 0), blk, .02); box((.36, .01, .24), (0, .05, 0), glow((1, .86, .62), 24, "flood"), 0)
        area((tx - .2, ty + .15, 2.1), (.2, -.6, 2.9), .35, 260, (1, .84, .60), spread=130); area((-5.5, -4.5, 3.2), (-1, -.6, 3.2), .8, 120, SOFT, spread=110)
    if shot == "wide":  # a wall lantern keeps the brick beside the title from going black
        for x in (-5.3, -9.2): tube([(x, .05, 3.35), (x, -.22, 3.42), (x, -.30, 3.30)], .014, blk); lathe([(0, .16), (.10, .14), (.16, 0), (.15, 0), (.09, .12)], (x, -.30, 3.12), blk, 40); ball(.05, (x, -.30, 3.12), glow((1, .74, .42), 18, "lan"), seg=20).visible_shadow = False; point((x, -.34, 3.02), 26, WARM, .05)
    area((-5, -9, 8), (0, 0, 2.5), 6, 330, COOL, visible=False); area((6, -8, 6.5), (1, 0, 3), 3, 120, COOL, visible=False); haze((.030, .055, .044, 1), 14, 40, .25, .30)
    if shot == "wide": camera((-3.75, -12.2, 1.45), (-3.75, 0, 1.92), 27)
    elif build: camera((-1.3, -11.6, 1.5), (-.05, 0, 2.42), 36)
    else: camera((0, -10.5, 1.5), (0, 0, 2.1), 40)

def drink():
    """The café's signature latte on wet slate."""
    env("interior", .16, 2.0, (.006, .008, .008, 1), (.92, .97, 1, 1)); sl = flat("slate", (.018, .020, .020, 1), .36, .45, 1.8, .25); box((14, 12, .3), (0, 2, -.15), sl, 0); body = flat("glaze", (.004, .036, .015, 1), .12, .35, 2.2, .02, coat=.8, coatr=.03); br = metal("br", F_GOLD, .18, .3, 5)
    mug(body, br, True, .085)
    st = metal("spoon", (.70, .70, .68, 1), .10, .15, 6, brushed=None)
    with group((1.02, -.42, .022), (0, 0, 1.12), 1.0): o = ball(.10, (-.36, 0, .0), st, .68, sz=.30); tube([(-.27, 0, .0), (-.12, 0, .03), (.2, 0, .035), (.52, 0, .0)], .014, st, taper=lambda t: .75 + .6 * t)
    q = random.Random(8); beans([(math.cos(a) * d, math.sin(a) * d * .8) for a, d in [(q.uniform(-2.7, -1.75), q.uniform(.95, 1.75)) for _ in range(17)] + [(q.uniform(-.9, -.35), q.uniform(1.15, 1.7)) for _ in range(6)]], .072)
    bokeh(34, 7.5, 6, .6, 5.0, ((1, .62, .30), (1, .80, .55), (.55, .85, .70)), (.05, .13), 5)
    area((-2.4, 2.8, 2.6), (0, 0, .4), 1.6, 210, (.93, .97, 1)); area((2.6, 1.6, 1.8), (0, 0, .5), .7, 90, SOFT, size_y=2); area((-.3, -2.2, 3.4), (0, 0, .5), 1.8, 80, (1, .97, .92)); area((-1.4, -3.4, 1.3), (0, 0, .35), 1.3, 34, (.96, .98, 1)); haze((.02, .02, .02, 1), 0, 0, 0, .35)
    camera((.0, -4.2, 2.95), (.05, -.12, .60), 68, fstop=2.2, focus=(0, -.25, .66))

def pass_scan():
    """A fest pass on its lanyard, read by the gate scanner."""
    env("night", .25, 0, (.004, .006, .006, 1)); y = 0; w, h = .76, 1.34; paper_ = flat("card", (.72, .70, .62, 1), .7)
    with group((0, 0, 0), (-.06, .10, -.24)):
        r = .055; cz = -h * .083
        def notch(d=0):
            p = [(w / 2, -h / 2)] + [(w / 2 + math.cos(t) * r, cz + math.sin(t) * r) for t in [math.pi * 1.5 - math.pi * i / 16 for i in range(17)]] + [(w / 2, h / 2), (-w / 2, h / 2)] + [(-w / 2 + math.cos(t) * r, cz + math.sin(t) * r) for t in [math.pi / 2 - math.pi * i / 16 for i in range(17)]] + [(-w / 2, -h / 2)]
            return p
        P = notch(); hole = [(math.cos(t) * .035, h / 2 - .055 + math.sin(t) * .012) for t in [-i / 24 * math.tau for i in range(24)]]; prism(P, .014, (0, 0, 0), paper_, .002, holes=[hole])
        me = bpy.data.meshes.new("face"); me.from_pydata([(x, -.0082, z) for x, z in P], [], [tuple(range(len(P)))]); uv = me.uv_layers.new(name="uv")
        for l in me.loops: x, z = P[l.vertex_index]; uv.data[l.index].uv = (x / w + .5, z / h + .5)
        me.update(); m = tex(L("ticket"), "tk", .75, 0, 0, .95); gz = m.n("SeparateXYZ", 2, None, i0=m.co("Object")); d = m.math("ABSOLUTE", m.math("SUBTRACT", gz, -.36)); m.set(emit=(.10, 1, .24, 1), es=m.math("ADD", m.rng(d, 0, .005, 14, 0), m.math("MULTIPLY", m.math("POWER", m.rng(d, 0, .05, 1, 0), 2.0), .35))); f = link(me, "face", m, smooth=False)
        if me.polygons[0].normal.y > 0: me.flip_normals()
        st = metal("clip", (.62, .62, .60, 1), .16, .3, 6); torus(.045, .007, (0, 0, h / 2 - .02), st, (0, math.pi / 2, 0)); box((.055, .03, .10), (0, 0, h / 2 + .075), st, .008)
        cl = flat("strap", (.004, .075, .026, 1), .8, .2, 20, .4); [tube([(s * .012, 0, h / 2 + .11), (s * .05, .03, h / 2 + .5), (s * .16, .10, h / 2 + 1.4)], .017, cl) for s in (-1, 1)]
    # scanner head, out of focus in front
    bokeh(60, 9, 6.5, .2, 4.4, ((.20, .85, .38), (1, .74, .36), (.90, .95, .90), (.12, .55, .26)), (.05, .17), 8, 5)
    for x, c in ((-3.2, (.16, .85, .34)), (-1.0, (.85, .95, .88)), (1.4, (1, .72, .34)), (3.4, (.16, .85, .34))): card((x, 6, 2.0), (1.5, 8), (math.pi / 2, .28 * (-1 if x > 0 else 1), 0), (*c, 1), .16, .4, (.5, .35), (.1, .8), x, "add")
    crowd(0, 3.4, 4.6, 6.8, .8, [flat("sil", (.010, .012, .011, 1), .7)], 1.0, 3, .5, -1.42); box((30, .1, 4), (0, 3.2, -2.52), flat("rail", (.006, .008, .007, 1), .8), 0); area((0, 10, 2.6), (0, 5, -.4), 5, 420, (.45, 1, .62), size_y=2)
    area((-1.6, -2.4, 1.6), (0, 0, 0), 1.0, 84, (1, .98, .94)); area((1.5, 1.2, .8), (0, 0, .1), .5, 40, (.30, 1, .45), size_y=1.6); area((-1.5, 1.3, .9), (0, 0, .1), .5, 46, (1, .80, .50), size_y=1.6); area((.3, -1.2, -.32), (0, 0, -.32), .5, .6, (.2, 1, .35)); haze((.01, .01, .01, 1), 0, 0, 0, .28)
    camera((0, -4.6, .0), (0, 0, .05), 84, fstop=.8, focus=(0, 0, 0))

def menu():
    """Menu board over a steel cloche on the pass."""
    env("interior", .22, .6, (.004, .005, .005, 1), (.9, .97, 1, 1)); wl = courses("wt2", (.030, .034, .033, 1), (.046, .051, .049, 1), (.012, .013, .013, 1), .30, .10, .006, .16, bump=.35, coat=.4); box((14, .1, 7), (0, 1.9, 2.5), wl, 0); tp = marble("dark", .10, 1.5, (.30, .29, .26, 1), (.012, .014, .013, 1)); box((14, 3.4, .16), (0, .3, -.08), tp, .02)
    oak = wood("wal", (.022, .010, .005, 1), (.070, .032, .014, 1), 0); w, h = 2.05, 1.47; zc = 2.12; picture(L("menu"), w, h, (0, 1.0, zc), rough=.75); [box((w - .02, .09, .10), (0, 1.0, zc + s * (h / 2 + .04)), oak, .010) for s in (-1, 1)]; ov = wood("wal2", (.022, .010, .005, 1), (.070, .032, .014, 1), 2); [box((.10, .09, h + .18), (s * (w / 2 + .04), 1.0, zc), ov, .014) for s in (-1, 1)]; ch = metal("chn", (.45, .45, .44, 1), .25, .5, 6); [chain(s * .8, 1.0, zc + h / 2 + .08, 4.4, ch, .012) for s in (-1, 1)]
    st = metal("cloche", (.66, .67, .66, 1), .055, .12, 3, scratches=False); R0 = .60; pr = [(R0 * 1.06, 0), (R0 * 1.06, .02), (R0 * 1.0, .035)] + [(R0 * math.cos(a) ** .82, .035 + .50 * math.sin(a)) for a in [i / 30 * math.pi / 2 for i in range(1, 30)]] + [(0, .535)]; lathe(pr, (0, -.05, .045), st, 256)
    lathe([(0, .52), (.035, .525), (.028, .56), (.045, .585), (.062, .62), (.055, .655), (.03, .672), (0, .675)], (0, -.05, .045), metal("knob", F_GOLD, .14, .3, 6), 64); lathe([(0, 0), (.60, 0), (.78, .018), (.80, .03), (.785, .038), (.60, .026), (0, .026)], (0, -.05, .01), st, 224)
    iv = flat("china", (.70, .67, .58, 1), .16, .06, 2, .01, coat=.6)
    with group((-1.13, .10, 0), (0, 0, 2.6), .36): mug(iv, None, True, 0)
    steam((-1.13, .12, .24), .36, .75, .28, 3)
    lf = leafmat(); lathe([(0, 0), (.10, 0), (.12, .05), (.115, .22), (.075, .30), (.085, .33), (.07, .33), (.06, .28), (0, .05)], (1.16, .25, 0), flat("vase", (.006, .045, .018, 1), .15, coat=.7), 72); [tube([(1.16, .25, .3), (1.16 + dx * .5, .25, .55), (1.16 + dx, .25 + dx * .3, .82)], .006, lf, res=2) for dx in (-.14, .03, .17)]; leaves((1.18, .27, .72), .22, .22, 34, lf, .15, 6)
    area((0, .15, 4.2), (0, 1.0, 1.9), .5, 85, SOFT, spread=95); area((0, -.6, 3.6), (0, -.05, .3), .45, 62, (1, .95, .88), spread=80); area((-2.6, -1.4, 1.8), (0, 0, .5), 1.0, 46, (.92, .97, 1), size_y=2.2); area((2.4, -.6, 1.4), (0, 0, .4), .5, 26, SOFT, size_y=1.8); haze((.01, .01, .01, 1), 0, 0, 0, .22)
    camera((0, -6.2, 1.55), (0, .3, 1.46), 62, fstop=3.2, focus=(0, .6, 1.2))

def order():
    """Placed, making, ready: three takeaway cups, each brighter than the last."""
    env("interior", .05, .6, (.002, .006, .004, 1), (.7, 1, .82, 1)); wl = courses("gt", (.003, .046, .016, 1), (.008, .090, .030, 1), (.006, .014, .009, 1), .30, .10, .006, .11, bump=.4, coat=.6); box((14, .1, 6), (0, 1.35, 2.2), wl, 0); wd = wood("counter", (.070, .030, .012, 1), (.20, .095, .040, 1), 0, .7, .30, .35, False); box((14, 2.6, .14), (0, .3, -.07), wd, .012); br = metal("br", F_GOLD, .2, .4, 6); gr = flat("enamel", (.004, .055, .019, 1), .14, .15, 2, .01, coat=.8); wh = flat("inn", (.70, .66, .55, 1), .4); lid = flat("lid", (.012, .013, .013, 1), .30, .2, 8); wl2 = flat("lidw", (.66, .64, .57, 1), .34, .08, 8)
    for i, (x, pw, es, word) in enumerate(((-1.28, 5, 3, "Placed"), (0, 24, 12, "Making"), (1.28, 78, 30, "Ready"))):
        pb = flat(f"cup{i}", ((.45, .28, .14, 1), (.45, .28, .14, 1), (.74, .71, .62, 1))[i], .62, .08, 14, .12); lathe([(0, 0), (.225, 0), (.235, .015), (.325, .86), (.325, .88), (0, .88)], (x, 0, 0), pb, 160); lathe([(.334, .865), (.352, .87), (.352, .90), (.334, .915), (.326, .955), (.30, .965), (.292, .945), (0, .94)], (x, 0, 0), wl2 if i == 2 else lid, 160); torus(.334, .012, (x, 0, .872), pb)
        f = lambda z: .2335 + (z - .015) / .845 * .0915 + .006; wrap(L("sleeve" if i != 1 else "sleeve-w"), f(.31), f(.59), .31, .59, -math.pi / 2 - .95, -math.pi / 2 + .95, (x, 0, 0), f"slv{i}"); sm = flat(f"band{i}", ((.0095, .178, .0193, 1), (.86, .84, .75, 1), (.0095, .178, .0193, 1))[i], .55, .03, 14, .1); lathe([(f(.26) - .002, .26), (f(.64) - .002, .64), (f(.64) - .008, .64)], (x, 0, 0), sm, 160)
        pendant(x, -.02, 2.02, 4.4, gr, wh, glow((1, .76, .44), es * 2, f"b{i}"), pw, .36, SOFT); box((.62, .10, .15), (x, -.66, .075), br, .008); words(word, .115, (x, -.713, .072), flat("ink", (.008, .010, .008, 1), .5), .001, "Georgia Bold.ttf", 0)
    steam((1.28, .02, .96), .46, .98, .62, 2); steam((0, .02, .96), .34, .6, .16, 5)
    area((2.6, -1.6, 2.2), (1.0, 0, .5), .8, 22, SOFT); area((1.0, -2.6, .7), (1.0, -.7, .07), .5, 5, SOFT); area((-3, -3.6, 2.6), (-.6, 0, .5), 1.8, 32, (.75, 1, .85)); haze((.005, .02, .01, 1), 0, 0, 0, .35)
    camera((0, -6.6, 1.30), (0, .2, 1.12), 56, fstop=3.5, focus=(0, -.2, .6))

def tooth(size, loc, mat, depth=.05):
    P = [(0, .37), (.13, .43), (.27, .42), (.38, .30), (.39, .12), (.33, -.06), (.28, -.26), (.22, -.44), (.14, -.46), (.10, -.34), (.06, -.18), (0, -.12)]; P = P + [(-x, z) for x, z in P[1:-1]][::-1]; n = len(P); S = []
    for i in range(n):
        p0, p1, p2, p3 = (Vector(P[(i + k) % n]) for k in (-1, 0, 1, 2))
        for t in (0, .25, .5, .75): S.append(tuple(.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3)))
    prism([(x * size, z * size) for x, z in S][::-1], depth, loc, mat, .012)
def clinic():
    """The waiting room at Smile Point: timber, brass and one lit doorway."""
    world((.010, .007, .004, 1), 1); sl = wood("slat", (.10, .046, .018, 1), (.25, .125, .052, 1), 2, 1, .4); dk = flat("dkw", (.022, .013, .008, 1), .6); fl = courses("terr", (.20, .15, .10, 1), (.25, .19, .125, 1), (.08, .06, .04, 1), 1.2, 1.2, .004, .10, "XY", 0, .1, .4, wob=.02); br = metal("brass", F_GOLD, .2, .35, 5); wh = flat("plast", (.55, .44, .31, 1), .85, .05, 1.5, .1); lf = leafmat(); pot = flat("pot", (.30, .24, .17, 1), .6)
    box((14, 14, .2), (0, -2, -.1), fl, 0); box((14, 14, .1), (0, -2, 4.35), wh, 0); box((14, .3, 4.2), (0, 1.32, 2.0), dk, 0) if False else None
    hw, sp = 1.02, 1.95; N = 18; arch = [(hw * math.cos(a), sp + hw * math.sin(a)) for a in [i / N * math.pi for i in range(N + 1)]]
    # back wall with an arched opening, faced in slats
    prism([(6.5, -.02), (6.5, 4.4), (-6.5, 4.4), (-6.5, -.02), (-hw, -.02)] + arch[::-1] + [(hw, -.02)], .2, (0, 1.2, 0), dk, .002)
    x = -6.4
    while x < 6.4:
        if abs(x) > hw + .14: brick((.05, .05, 4.2), (x, 1.07, 2.15), sl)
        else: z0 = sp + math.sqrt(max(0, (hw + .16) ** 2 - x * x)); brick((.05, .05, 4.25 - z0), (x, 1.07, (4.25 + z0) / 2), sl)
        x += .083
    ro = hw + .24; outer = [(ro * math.cos(a), sp + ro * math.sin(a)) for a in [i / N * math.pi for i in range(N + 1)]]; prism([(ro, 0)] + outer + [(-ro, 0), (-hw - .02, 0)] + [(px * (hw + .02) / hw, sp + (pz - sp) * (hw + .02) / hw) for px, pz in arch[::-1]] + [(hw + .02, 0)], .10, (0, 1.03, 0), flat("arch", (.030, .017, .009, 1), .35, coat=.3), .008)
    tube([(hw + .06, .985, 0)] + [(px * (hw + .06) / hw, .985, sp + (pz - sp) * (hw + .06) / hw) for px, pz in arch] + [(-hw - .06, .985, 0)], .022, br, res=8)
    # lit room behind frosted doors
    fr = glow((1, .74, .42), 1.0, "frost"); q = fr.n("SeparateXYZ", 2, None, i0=fr.co("Object")); fr.set(emit=fr.mix(fr.rng(q, 0, 3, 0, 1), (1, .62, .28, 1), (1, .82, .56, 1)), es=fr.math("MULTIPLY", fr.math("MULTIPLY", fr.rng(q, 0, 2.6, .30, 1.05), fr.rng(fr.math("ABSOLUTE", fr.n("SeparateXYZ", 0, None, i0=fr.co("Object"))), 0, 1.0, 1.25, .45)), fr.rng(fr.math("SINE", fr.math("MULTIPLY", fr.n("SeparateXYZ", 0, None, i0=fr.co("Object")), 190.0)), -1, 1, .62, 1.18))); prism([(px * .99, pz) for px, pz in arch] + [(-hw * .99, .02), (hw * .99, .02)], .02, (0, 1.24, 0), fr, .001)
    for xx in (-hw + .03, -.032, .032, hw - .03): box((.05, .07, sp + (.98 if abs(xx) < .1 else 0)), (xx, 1.16, (sp + (.98 if abs(xx) < .1 else 0)) / 2), br, .006)
    for z in (.12, sp): box((2 * hw - .06, .06, .06 if z > 1 else .2), (0, 1.16, z), br, .006)
    [tube([(s * .12, 1.10, .92), (s * .12, 1.04, .98), (s * .12, 1.04, 1.42), (s * .12, 1.10, 1.48)], .015, br) for s in (-1, 1)]
    # sign
    lathe([(0, -.03), (.34, -.03), (.36, 0), (.34, .03), (0, .03)], (0, .98, 3.72), flat("sgn", (.016, .013, .010, 1), .4), 96).rotation_euler.x = math.pi / 2; torus(.36, .02, (0, .97, 3.72), br, (math.pi / 2, 0, 0)); tooth(.46, (0, .935, 3.72), glow((1, .90, .70), 3.4, "tooth"), .05); torus(.43, .012, (0, 1.03, 3.72), glow((1, .72, .36), 9, "ring"), (math.pi / 2, 0, 0))
    # chairs, table, plants
    lea = flat("lea", (.012, .075, .030, 1), .42, .2, 9, .25); oak = wood("leg", (.10, .046, .018, 1), (.25, .125, .052, 1), 2)
    for s in (-1, 1):
        for i, yy in enumerate((.35, -.95)):
            with group((s * (2.35 + i * .10), yy, 0), (0, 0, -s * (1.1 + i * .15)), 1.0):
                box((.62, .58, .15), (0, 0, .42), lea, .06, seg=5); box((.62, .13, .52), (0, .27, .70), lea, .06, (-.16, 0, 0), 5); [box((.05, .54, .05), (t * .34, .0, .60), oak, .015) for t in (-1, 1)]; [tube([(a * .29, b * .24, .37), (a * .33, b * .28, 0)], .019, oak) for a in (-1, 1) for b in (-1, 1)]; [tube([(t * .34, -.22, .60), (t * .34, -.24, .36)], .017, oak) for t in (-1, 1)]
        lathe([(0, 0), (.17, 0), (.17, .012), (.02, .03), (.02, .46), (.26, .46), (.265, .475), (.26, .49), (0, .49)], (s * 1.72, .52, 0), br, 72); potted(s * 3.25, .55, 1.75, .30, pot, lf, 3 + s, n=300)
    box((.18, .25, .02), (-1.70, .50, .50), flat("mag", (.02, .13, .05, 1), .3, coat=.5), .002, (0, 0, .4)); lathe([(0, 0), (.04, 0), (.045, .11), (.03, .16), (0, .16)], (1.72, .52, .49), flat("vs", (.6, .5, .36, 1), .3), 40)
    [box((12.6, .05, .02), (0, yy, 4.28), glow((1, .74, .44), 3.0, "cove"), 0) for yy in (.98,)]
    area((0, 1.0, 1.7), (0, -4, .3), 1.8, 150, (1, .66, .32), size_y=2.6); [area((s * 2.7, -.2, 3.9), (s * 2.4, -.3, .3), .3, 40, (1, .76, .48), spread=85, visible=False) for s in (-1, 1)]; area((0, -5, 3.6), (0, 1, 1.2), 3, 36, (1, .82, .6)); [area((s * 1.2, .5, 3.95), (s * 1.0, 1.1, 2.6), .2, 16, SOFT, spread=80) for s in (-1, 1)]; haze((.10, .055, .02, 1), 5, 16, .10, .30)
    camera((0, -6.4, 1.35), (0, 1, 1.86), 38, fstop=5.6, focus=(0, .8, 1.6))

def window_table():
    """The table by the arched window at golden hour, already reserved."""
    sky((1.0, .40, .09, 1), (.52, .33, .19, 1), (.045, .13, .13, 1), .72, .36); pl = flat("ochre", (.105, .058, .024, 1), .9, .14, 1.2, .25); fr = flat("frame", (.012, .010, .008, 1), .4); wd = wood("wd", (.045, .020, .009, 1), (.13, .062, .027, 1), 2); wh = wood("wdh", (.045, .020, .009, 1), (.13, .062, .027, 1), 0); br = metal("brass", F_GOLD, .2, .35, 5); gl = pane(k=.0)
    fl = M("floor", coat=.2, coatr=.15); box((12, 12, .1), (0, -3, -.05), wood("flb", (.050, .024, .010, 1), (.13, .065, .028, 1), 1, .8, .30, .3, False), 0)
    hw, sp = 1.42, 1.85; N = 28; arch = [(hw * math.cos(a), sp + hw * math.sin(a)) for a in [i / N * math.pi for i in range(N + 1)]]; sill = .62
    prism([(6, -.02), (6, 4.6), (-6, 4.6), (-6, -.02), (-hw, -.02), (-hw, sill)] + arch[::-1] + [(hw, sill), (hw, -.02)] if False else [(6, sill), (6, 4.6), (-6, 4.6), (-6, sill), (-hw, sill)] + arch[::-1] + [(hw, sill)], .42, (0, 1.6, 0), pl, .01); box((12, .42, sill + .02), (0, 1.6, sill / 2), pl, 0); box((12, .05, .60), (0, 1.36, .30), wh, .01); box((12, .09, .05), (0, 1.35, .62), wh, .012); box((2 * hw + .3, .5, .05), (0, 1.52, sill + .02), wh, .012); box((12, .06, .12), (0, 1.35, .06), wh, .012)
    R1 = hw - .03; tube([(R1, 1.62, sill)] + [(px * R1 / hw, 1.62, sp + (pz - sp) * R1 / hw) for px, pz in arch] + [(-R1, 1.62, sill)], .035, fr)
    for x in (-.47, .47): box((.04, .06, sp - sill + 1.33), (x, 1.62, (sp + sill + 1.33) / 2), fr, .004)
    for z in (1.24, sp): box((2 * hw - .05, .05, .035), (0, 1.62, z), fr, .004)
    # hills, far to near, and the sun
    ball(1.9, (11.5, 95, 7.6), glow((1, .62, .22), 16, "sun")); q = random.Random(3)
    for k, (d, a, c) in enumerate(((80, 9, (.40, .22, .11)), (55, 6, (.15, .125, .070)), (34, 3.6, (.040, .062, .034)), (20, 1.9, (.012, .026, .015)))):
        n = 160; w = d * 1.1; P = [(-w + 2 * w * i / n, a * (.55 + .55 * noise.noise((i / n * 5 + k * 9.1, 1.7, 0)) + .12 * noise.noise((i / n * 26 + k, 4, 0))) - 1) for i in range(n + 1)]; me = bpy.data.meshes.new("hill"); me.from_pydata([(x, d, z) for x, z in P] + [(x, d, -9) for x, _ in P], [], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)]); link(me, "hill", glow(c, 1.0, f"hill{k}"), smooth=False)
    # table for two
    ty = .35; lathe([(0, 0), (.26, 0), (.25, .02), (.045, .05), (.032, .70), (.10, .715), (0, .715)], (0, ty, 0), fr, 64); lathe([(0, .715), (.47, .715), (.485, .728), (.47, .745), (0, .745)], (0, ty, 0), wh, 160); torus(.481, .008, (0, ty, .728), br); chair(-.86, ty + .02, 1.62, wd, wd); chair(.86, ty + .02, -1.62, wd, wd)
    with group((0, ty - .18, .745), (0, 0, .06)): picture(L("reserved"), .27, .138, (0, -.018, .069), (-.22, 0, 0), .7, name="res"); picture(L("reserved"), .27, .138, (0, .020, .069), (.22, 0, math.pi), .7, name="resb")
    G = M("glow_glass", color=(1, 1, 1, 1), trans=1.0, ior=1.45, rough=.0); china = flat("china", (.72, .66, .54, 1), .2, .05, 2, .01, coat=.5); nap = flat("nap", (.006, .075, .026, 1), .85, .15, 12, .3)
    for s in (-1, 1):
        lathe([(0, .0), (.075, .0), (.115, .010), (.118, .014), (.074, .006), (0, .006)], (s * .29, ty - .02, .746), china, 96); box((.05, .15, .018), (s * .29, ty - .02, .760), nap, .006, (0, 0, .2 * s)); g = lathe([(0, 0), (.033, 0), (.034, .003), (.006, .010), (.0045, .085), (.012, .098), (.038, .135), (.042, .165), (.036, .205), (.0345, .205), (.040, .165), (.036, .137), (.010, .101), (0, .099)], (s * .155, ty + .16, .745), G, 64); g.visible_shadow = False
    j = lathe([(0, 0), (.036, 0), (.038, .075), (.035, .075), (.033, .008), (0, .008)], (0, ty + .10, .745), G, 48); j.visible_shadow = False; lathe([(0, .008), (.026, .008), (.026, .045), (0, .043)], (0, ty + .10, .745), flat("wax", (.72, .62, .42, 1), .5, sss=.3), 32); ball(.0065, (0, ty + .10, .806), glow((1, .55, .16), 60, "flame"), sz=2.1, seg=16); point((0, ty + .10, .81), 2.2, (1, .5, .16), .012)
    pendant(0, ty, 2.55, 4.6, fr, metal("inn", F_GOLD, .3, .3, 5), glow((1, .74, .40), 26, "bulb"), 30, .25)
    lf = leafmat(); pot = flat("pot", (.020, .026, .021, 1), .5); potted(-2.15, .95, 1.5, .27, pot, lf, 7, n=260); potted(2.2, .98, 1.15, .23, pot, lf, 9, n=200)
    for s in (-1, 1): lathe([(.0, .10), (.05, .10), (.085, 0), (.08, 0), (.045, .09)], (s * 1.98, 1.24, 2.35), br, 40); tube([(s * 1.98, 1.37, 2.36), (s * 1.98, 1.24, 2.5), (s * 1.98, 1.24, 2.45)], .009, br); point((s * 1.98, 1.24, 2.35), 7, WARM, .03)
    sun(Vector((-.17, -1, -.17)), 4.6, (1, .55, .20), 1.2); area((0, 1.9, 2.0), (0, -2, .4), 2.4, 60, (1, .62, .28), size_y=2.2); area((-2.5, -4.5, 3), (0, .4, .8), 2.4, 34, (1, .84, .64)); haze((.30, .17, .08, 1), 4, 40, .05, .16)
    camera((0, -4.5, 1.40), (0, 1, 1.44), 42, fstop=.75, focus=(0, .2, .8))

def stage():
    """Main stage on fest night: three students show the app to the crowd."""
    world((.004, .007, .006, 1), 1); blk = flat("rig", (.012, .013, .013, 1), .4, metal=.6); al = metal("truss", (.50, .52, .52, 1), .3, .6, 5); dk = flat("deck", (.014, .016, .015, 1), .25, .3, 2, .1); sil = flat("sil", (.010, .012, .011, 1), .75, .3, 5)
    Z = 1.35; W2 = 6.6; box((2 * W2, 6, Z), (0, 12, Z / 2), blk, .01); box((2 * W2, 6, .05), (0, 12, Z + .02), dk, 0); box((2 * W2, .03, .06), (0, 8.98, Z - .03), glow((1, .72, .26), 9, "lip"), 0); box((2 * W2, .2, 9), (0, 15.2, 4.5), flat("drape", (.006, .012, .009, 1), .9), 0)
    picture(L("stage"), 7.2, 3.6, (0, 14.6, 4.35), es=1.55, name="led"); box((7.5, .12, 3.9), (0, 14.75, 4.35), blk, .02)
    def truss(a, b, w=.34):
        a, b = Vector(a), Vector(b); d = (b - a); L_ = d.length; d.normalize(); u = d.orthogonal().normalized(); v = d.cross(u); C = [(u * i + v * j) * w / 2 for i, j in ((1, 1), (1, -1), (-1, -1), (-1, 1))]; [tube([tuple(a + c), tuple(b + c)], .028, al, res=3) for c in C]; n = int(L_ / w)
        for k in range(n):
            for q in range(4): tube([tuple(a + d * w * k + C[q]), tuple(a + d * w * (k + 1) + C[(q + 1) % 4])], .013, al, res=1)
    truss((-W2, 9.4, 0), (-W2, 9.4, 7.4)); truss((W2, 9.4, 0), (W2, 9.4, 7.4)); truss((-W2, 9.4, 7.4), (W2, 9.4, 7.4)); truss((-W2 + .6, 13.4, 6.9), (W2 - .6, 13.4, 6.9))
    for s in (-1, 1):  # speaker stacks
        for k in range(6): box((.95, .7, .42), (s * (W2 + 1.0), 9.2 + k * .03, 5.9 - k * .45), blk, .03, (.03 * k, 0, 0)); [lathe([(0, .02), (.10, 0), (.15, .03), (.155, 0)], (s * (W2 + 1.0) + t * .24, 8.84 + k * .03, 5.9 - k * .45), dk, 32).__setattr__("rotation_euler", (math.pi / 2, 0, 0)) for t in (-1, 1)]
        for k in range(2): box((1.1, .9, 1.1), (s * (W2 + 1.0), 9.2, .56 + k * 1.12), blk, .03); torus(.40, .03, (s * (W2 + 1.0), 8.73, .56 + k * 1.12), dk, (math.pi / 2, 0, 0))
    G, A, Wt = (.10, 1, .28), (1, .70, .26), (.92, 1, .90)
    for i, (x, c, a) in enumerate([(-5.4, G, .42), (-3.9, A, .30), (-2.4, G, .20), (-.8, Wt, .06), (.8, Wt, -.06), (2.4, G, -.20), (3.9, A, -.30), (5.4, G, -.42)]):
        y = 9.4 if i % 2 else 13.2; z = 7.1 if i % 2 else 6.6; lathe([(0, 0), (.16, 0), (.18, .1), (.14, .34), (0, .36)], (x, y, z - .28), blk, 32); ball(.13, (x, y, z - .30), glow(c, 45, f"hd{i}"), sz=.5, seg=20); ln = 7.2; b = card((x + math.sin(a) * ln / 2, y - .6, z - .3 - math.cos(a) * ln / 2), (1.9, ln), (math.pi / 2, -a, 0), (*c, 1), .30 if abs(x) > 3 else .10, .35, (.5, .5), (.02, .7), i, "add"); o = area((x, y, z - .35), (x + math.sin(a) * 6, y - 1.6, 1.2), .25, 260, c, spread=40)
    for i, x in enumerate((-5.6, -4.2, 4.2, 5.6)): c = (G, A)[i % 2]; ball(.11, (x, 14.0, Z + .12), glow(c, 45, f"fl{i}"), seg=20); card((x * .82, 13.8, Z + 3.0), (1.5, 6.5), (math.pi / 2, (.28 if x > 0 else -.28), 0), (*c, 1), .30, .35, (.5, .5), (.02, .7), i + 20, "add")
    ch = metal("chr", (.62, .63, .62, 1), .16, .3, 5); shell = flat("drum", (.006, .10, .034, 1), .2, .1, 3, .02, coat=.8); skin = flat("skin", (.66, .63, .55, 1), .5); cym = metal("cym", F_GOLD, .24, .4, 7); Y = 11.6; F0 = Z + .045
    def drum(x, y, z, r, h, rot=(0, 0, 0)):
        with group((x, y, F0 + z), rot): lathe([(0, 0), (r, 0), (r, h), (0, h)], (0, 0, 0), shell, 56); disc(r * .97, (0, 0, h + .004), skin); torus(r, .014, (0, 0, h), ch); torus(r, .014, (0, 0, 0), ch)
    drum(0, Y - .35, .36, .36, .44, (math.pi / 2, 0, 0)); drum(-.30, Y - .30, .78, .19, .20, (.35, 0, 0)); drum(.18, Y - .30, .78, .19, .20, (.35, 0, 0)); drum(.78, Y - .1, .16, .27, .40); drum(-.72, Y - .1, .50, .22, .16)
    for x, y, z, r in ((-1.05, Y, 1.02, .24), (-.62, Y + .15, 1.42, .28), (.70, Y + .15, 1.40, .30), (1.15, Y, 1.16, .26)): tube([(x, y, F0), (x, y, F0 + z)], .012, ch, res=2); o = lathe([(0, .022), (.04, .02), (r, 0), (r, -.004), (0, .012)], (x, y, F0 + z), cym, 72); o.rotation_euler = (.22, .06, 0)
    for x in (-2.5, 0, 2.5): lathe([(0, 0), (.16, 0), (.15, .02), (.02, .035), (0, .035)], (x, 9.7, F0), blk, 32); tube([(x, 9.7, F0), (x, 9.7, F0 + 1.42)], .012, ch, res=2); tube([(x, 9.7, F0 + 1.40), (x + .02, 9.45, F0 + 1.52)], .024, blk, res=2); ball(.045, (x + .02, 9.42, F0 + 1.535), ch, seg=20)
    for x in (-3.6, -1.3, 1.3, 3.6): box((.62, .42, .34), (x, 9.35, F0 + .15), blk, .03, (.5, 0, 0))
    for x in (-3.3, 3.3):
        for k in range(2): box((.78, .42, .62), (x, 12.2, F0 + .32 + k * .64), blk, .03); box((.68, .01, .50), (x, 11.985, F0 + .32 + k * .64), dk, .004)
    crowd(0, 9.5, 1.8, 8.0, .72, [sil, flat("silg", (.006, .020, .010, 1), .8), flat("silw", (.026, .025, .022, 1), .8)], 1.0, 5, .45); q = random.Random(12)
    for k in range(20): px, py, pz = -6.2 + k * .65 + q.uniform(-.2, .2), q.uniform(3.6, 7.4), q.uniform(1.80, 1.98); box((.082, .010, .165), (px, py, pz), blk, .004, (.08, q.uniform(-.15, .15), 0)); box((.074, .002, .150), (px, py - .0065, pz), glow(((.55, 1, .68), (1, .84, .58), (.92, 1, .95))[k % 3], 1.5, f"ph{k % 3}"), 0, (.08, 0, 0))
    box((60, 30, .1), (0, 0, -.05), dk, 0)
    cf = [glow(c, 1.6, f"cf{i}") for i, c in enumerate(((1, .72, .24), (.12, .9, .3), (.95, .95, .88)))]; q = random.Random(2)
    for _ in range(190): brick((q.uniform(.04, .09), .004, q.uniform(.025, .05)), (q.uniform(-7, 7), q.uniform(4.5, 11), q.uniform(2.0, 7.4)), q.choice(cf), tuple(q.uniform(0, 3) for _ in range(3)))
    area((0, 7.4, 6.6), (0, 10.2, 2.4), .9, 95, (1, .90, .74), spread=46); area((0, 13.6, 4.3), (0, 5, 1.4), 6.4, 260, (.45, 1, .55), size_y=3); area((0, 9.6, 6.6), (0, 4, 1.4), 5, 60, (1, .74, .40)); haze((.012, .045, .024, 1), 4, 26, .28, .50)
    camera((0, -4.6, 2.45), (0, 10, 3.55), 38, fstop=.5, focus=(0, 11, 3))

def hall():
    """The college library in late sun: tall oak shelves, a long table, green reading lamps."""
    world((.020, .013, .007, 1), 1); oak = wood("oak", (.085, .038, .015, 1), (.21, .105, .043, 1), 2, .8, .38, .15); oy = wood("oaky", (.085, .038, .015, 1), (.21, .105, .043, 1), 1, .8, .38, .15); oh = wood("oakh", (.085, .038, .015, 1), (.21, .105, .043, 1), 0, .8, .38, .15); br = metal("brass", F_GOLD, .2, .35, 5); pl = flat("plas", (.34, .25, .15, 1), .9, .08, 1, .15); blk = flat("ironb", (.012, .012, .011, 1), .4)
    fl = courses("parq", (.075, .034, .014, 1), (.17, .084, .035, 1), (.018, .009, .004, 1), .11, .9, .0025, .34, "XY", .37, .2, .35, wob=.05); box((12, 30, .1), (0, 5, -.05), fl, 0)
    cols = [(.005, .055, .020, 1), (.010, .100, .034, 1), (.014, .014, .015, 1), (.11, .030, .014, 1), (.060, .024, .012, 1), (.42, .34, .21, 1), (.24, .13, .030, 1), (.020, .030, .045, 1), (.50, .45, .34, 1)]; bk = [flat(f"bk{i}", c, .5, .2, 9, .2) for i, c in enumerate(cols)]
    H_ = 4.75; X = 2.65; y0, y1 = -3.0, 11.8; bay = 1.85; n = 8
    for s in (-1, 1):
        box((.06, y1 - y0, H_), (s * (X + .44), (y0 + y1) / 2, H_ / 2), oy, 0); box((.56, y1 - y0, .12), (s * (X + .18), (y0 + y1) / 2, .06), oy, .01); box((.62, y1 - y0, .20), (s * (X + .16), (y0 + y1) / 2, H_ + .06), oy, .03); box((.70, y1 - y0, .05), (s * (X + .15), (y0 + y1) / 2, H_ + .18), oy, .015)
        for k in range(n + 1): box((.46, .055, H_), (s * (X + .20), y0 + k * bay, H_ / 2), oak, .006); box((.05, .13, H_), (s * (X - .04), y0 + k * bay, H_ / 2), oak, .012)
        for j in range(10):
            z = .14 + j * .455; box((.44, y1 - y0, .032), (s * (X + .20), (y0 + y1) / 2, z), oy, .004)
            for k in range(n): books("y", s * (X + .16), y0 + k * bay + .08, y0 + (k + 1) * bay - .08, z + .017, .27, bk, br, -s, .41)
        tube([(s * (X - .14), y0, 3.42), (s * (X - .14), y1, 3.42)], .018, br); ly = 2.3 if s < 0 else 5.2; P0, P1 = Vector((s * (X - .72), 0, 0)), Vector((s * (X - .13), 0, 3.6)); [tube([(P0.x, ly + d, 0), (P1.x, ly + d, 3.6)], .026, oak) for d in (-.22, .22)]; [tube([(P0.x + (P1.x - P0.x) * t, ly - .22, 3.6 * t), (P0.x + (P1.x - P0.x) * t, ly + .22, 3.6 * t)], .017, oak) for t in [(q + .7) / 12 for q in range(11)]]
        box((.4, y1 - y0, 3), (s * (X + .55), (y0 + y1) / 2, H_ + 1.6), pl, 0)
        for k in range(0, n + 1, 2): lathe([(.0, .10), (.05, .10), (.085, 0), (.08, 0), (.045, .09)], (s * (X - .24), y0 + k * bay, 3.95), br, 32); tube([(s * (X - .05), y0 + k * bay, 3.95), (s * (X - .18), y0 + k * bay, 4.12), (s * (X - .24), y0 + k * bay, 4.05)], .009, br); ball(.028, (s * (X - .24), y0 + k * bay, 3.965), glow((1, .74, .4), 26, "sc"), seg=14); point((s * (X - .24), y0 + k * bay, 3.93), 11, WARM, .03)
    # vaulted ceiling with ribs
    m = 32; vv = [(math.cos(i / m * math.pi) * (X + .4), yy, 5.9 + math.sin(i / m * math.pi) * 1.55) for yy in (y0 - 3, y1 + .3) for i in range(m + 1)]; me = bpy.data.meshes.new("vault"); me.from_pydata(vv, [], [(i, i + 1, i + m + 2, i + m + 1) for i in range(m)]); link(me, "vault", pl)
    for k in range(0, n + 1): tube([(math.cos(a) * (X + .34), y0 + k * bay, 5.86 + math.sin(a) * 1.5) for a in [i / 24 * math.pi for i in range(25)]], .055, oh, res=5)
    # end wall and the tall window
    hw, sp, sill = 1.38, 3.55, .95; N = 28; arch = [(hw * math.cos(a), sp + hw * math.sin(a)) for a in [i / N * math.pi for i in range(N + 1)]]; prism([(3.4, sill), (3.4, 8), (-3.4, 8), (-3.4, sill), (-hw, sill)] + arch[::-1] + [(hw, sill)], .4, (0, y1 + .2, 0), pl, .01); box((6.8, .4, sill), (0, y1 + .2, sill / 2), oh, 0); box((3.2, .5, .06), (0, y1 + .1, sill + .02), oh, .012)
    g = glow((1, .8, .45), 1, "gw"); q = g.n("SeparateXYZ", 2, None, i0=g.co("Object")); nn = g.noise(.8, 5, .6); g.set(emit=g.mix(g.rng(q, .9, 5, 0, 1), (1, .60, .22, 1), (1, .86, .58, 1)), es=g.math("MULTIPLY", g.rng(nn, .3, .7, .75, 1.25), 2.3)); box((3.0, .02, 4.4), (0, y1 + .5, 3.0), g, 0)
    for x in (-.69, 0, .69): box((.045, .07, 4.0), (x, y1 + .22, 2.95), blk, .004)
    for z in (1.6, 2.25, 2.9, sp, 4.2): box((2 * hw, .06, .032), (0, y1 + .22, z), blk, .004)
    tube([(hw, y1 + .2, sill)] + [(px, y1 + .2, pz) for px, pz in arch] + [(-hw, y1 + .2, sill)], .045, blk)
    # long table with lamps, open books and a check-out laptop
    ty0, ty1 = 1.6, 7.4; box((1.15, ty1 - ty0, .06), (0, (ty0 + ty1) / 2, .77), oy, .012); box((.95, ty1 - ty0 - .3, .10), (0, (ty0 + ty1) / 2, .69), oy, .006); [box((.09, .09, .72), (sx * .44, yy, .36), oak, .012) for sx in (-1, 1) for yy in (ty0 + .2, (ty0 + ty1) / 2, ty1 - .2)]
    sh = M("shade", color=(.004, .16, .045, 1), rough=.08, coat=.9, coatr=.03, emit=(.01, .42, .10, 1), es=.55)
    for yy in (2.75, 4.4, 6.1):
        lathe([(0, 0), (.095, 0), (.10, .012), (.03, .035), (.012, .05), (.012, .33), (0, .33)], (0, yy, .80), br, 48); s_ = tube([(-.17, yy, 1.16), (.17, yy, 1.16)], .062, sh, res=10); s_.scale = (1, 1, 1); box((.30, .05, .006), (0, yy, 1.093), glow((1, .82, .52), 16, "lamp"), 0); area((0, yy, 1.085), (0, yy, .8), .28, 9, SOFT, size_y=.06)
    pg = flat("page", (.70, .62, .46, 1), .85, .06, 4, .05)
    for x, yy, r in ((-.28, 2.2, .15), (.30, 3.4, -.2), (-.27, 5.1, .1)):
        with group((x, yy, .80), (0, 0, r), .30):
            box((1.08, .74, .03), (0, 0, .015), bk[1], .01)
            for s in (-1, 1): p = [(s * .5 * i / 16, .035 + .075 * math.sin(min(1, i / 16 * 1.25 + .06) * math.pi) ** .7 * (1 - .4 * i / 16)) for i in range(17)]; v = [(a, yy_, zz) for yy_ in (-.34, .34) for a, zz in p]; me = bpy.data.meshes.new("pg"); me.from_pydata(v, [], [(i, i + 1, i + 18, i + 17)[::s] for i in range(16)]); link(me, "pg", pg)
    for x, yy, k in ((.33, 2.15, 4), (-.33, 3.7, 5), (.34, 5.3, 3)): [box((.20 - i * .008, .27, .042), (x, yy, .823 + i * .044), bk[(i * 3 + k) % 9], .005, (0, 0, .25 * math.sin(i * 2.2 + k))) for i in range(k)]
    for sx in (-1, 1):
        for yy in (2.4, 3.8, 5.2, 6.6): chair(sx * .92, yy, -sx * 1.57 + (.12 if yy == 3.8 else 0), oak, oak)
    area((0, y1 - .1, 3.2), (0, 0, .6), 2.4, 230, (1, .68, .34), size_y=3.8, spread=120, visible=False); [card((x, 6.6, 2.75), (1.25, 9.5), (math.pi / 2 - .98, 0, x * .05), (1, .66, .30, 1), .060, .5, (.4, .3), (.1, .8), x, "add") for x in (-.85, 0, .85)]
    for yy in (0, 4.2, 8.4): tube([(0, yy, 7.4), (0, yy, 4.75)], .010, br); torus(.36, .018, (0, yy, 4.7), br); [(ball(.042, (math.cos(t) * .36, yy + math.sin(t) * .36, 4.77), glow((1, .76, .42), 20, "ch"), seg=14)) for t in [i / 8 * math.tau for i in range(8)]]; point((0, yy, 4.55), 48, WARM, .25)
    area((-1.6, -4.6, 4.2), (0, 3, 1.2), 2.4, 70, (1, .88, .70)); haze((.42, .22, .085, 1), 6, 22, .16, .35)
    camera((.0, -2.6, 1.86), (0, 6, 1.98), 28)

{"cafe-landing-design": shopfront, "cafe-landing-build": lambda: shopfront(True), "cafe-hero-card": drink, "event-ticket": pass_scan, "menu-card": menu, "order-tracker": order, "clinic-booking": clinic, "table-booking": window_table, "fest-app": stage, "library-system": hall}[what]()
d = bpy.context.scene.camera.data
# Lens and vertical shift per picture. Nothing covers a card picture, so the subject fills it.
FRAME = {"cafe-hero-card": (59, .015), "event-ticket": (70, 0), "menu-card": (44, -.015), "order-tracker": (52, -.055), "clinic-booking": (33, .03), "table-booking": (41, -.045), "cafe-landing-design": (47, 0), "cafe-landing-build": (44, -.01), "fest-app": (50, .045), "library-system": (28, 0)}
if shot == "card": d.lens, d.shift_y = FRAME[what]
bpy.context.scene.view_settings.exposure = {"cafe-landing-design": 1.2, "cafe-landing-build": .85, "cafe-hero-card": .3, "event-ticket": .35, "menu-card": .6, "order-tracker": .8, "clinic-booking": .55, "table-booking": .85, "fest-app": .4, "library-system": .3}[what]
render(out)
