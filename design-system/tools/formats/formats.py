"""Match format pictures for the Arena: one 3D scene for each format. See README.md.
blender -b --factory-startup -P formats.py -- <duel|battle|wars> <work dir> <out.png> <spp> [scale]"""
import sys, os
import json, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../missions"))
from props import *
what, WORK, out, spp, *rest = sys.argv[sys.argv.index("--") + 1:]; K = float(rest[0]) if rest else 1.0
SC = reset(int(2000 * K), int(1250 * K), int(spp), look="AgX - High Contrast", exposure=dict(duel=.0, battle=.0, wars=-.05)[what], threads=7)
HERE = os.path.dirname(os.path.abspath(__file__)); rn = random.Random(11); pi, tau = math.pi, math.tau

# ── light and materials ───────────────────────────────────
def daylight(exr="courtyard", s=.9, rot=0.0, low=(1.0, .80, .52, 1), high=(.22, .46, .72, 1)):
    """An HDRI lights and reflects; the camera sees a clean warm sky."""
    world(exr=exr, strength=s, rot=rot); nt = SC.world.node_tree; h = M.__new__(M); h.m, h.nt, h.b = SC.world, nt, None
    d = h.n("SeparateXYZ", 2, None, i0=h.n("TexCoord", "Generated")); b2 = nt.nodes.new("ShaderNodeBackground"); nt.links.new(h.ramp(h.rng(d, 0, .42, 0, 1), [(0, low), (.45, tuple((a + b) / 2 for a, b in zip(low, high))), (1, high)]), b2.inputs[0]); b2.inputs[1].default_value = 1.0
    mx = nt.nodes.new("ShaderNodeMixShader"); nt.links.new(h.n("LightPath", 0), mx.inputs[0]); nt.links.new(nt.nodes["Background"].outputs[0], mx.inputs[1]); nt.links.new(b2.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], next(n for n in nt.nodes if n.type == "OUTPUT_WORLD").inputs[0])
def paint(name, c, rough=.3, coat=.6, **kw): return M(name, color=c, rough=rough, coat=coat, coatr=.06, **kw)
def clear(name="glass", tint=(.95, .985, .96, 1), k=.035, gain=.75):
    """Blown glass without refraction noise: clear in the middle, bright reflections at the rim."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); h = M.__new__(M); h.m, h.nt, h.b = m, nt, None; t = nt.nodes.new("ShaderNodeBsdfTransparent"); t.inputs[0].default_value = tint; g = nt.nodes.new("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value = .015
    mx = nt.nodes.new("ShaderNodeMixShader"); nt.links.new(h.math("ADD", h.math("MULTIPLY", h.n("LayerWeight", 1, None, Blend=.22), gain), k, True), mx.inputs[0]); nt.links.new(t.outputs[0], mx.inputs[1]); nt.links.new(g.outputs[0], mx.inputs[2]); o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(mx.outputs[0], o.inputs[0]); return m
def darkstone(name, base, vein, scale=.9, rough=.05):
    """Polished dark marble: nearly plain, a few hair-thin veins."""
    m = M(name); co = m.co("Object"); p = m.n("VectorMath", 0, {"operation": "ADD"}, i0=co, i1=m.n("TexNoise", 1, None, Vector=co, Scale=scale, Detail=8, Roughness=.6))
    v = m.rng(m.math("ABSOLUTE", m.math("SUBTRACT", m.noise(scale, 9, .55, .3, p), .5)), 0, .010, 1, 0); cl = m.noise(scale * 1.3, 6, .6, 0, co); v = m.math("MULTIPLY", v, m.rng(cl, .45, .62, 0, .8), True)
    m.set(color=m.mix(v, m.mix(m.rng(cl, .3, .7, 0, 1), base, tuple(c * 2.2 for c in base[:3]) + (1,)), vein), rough=m.rng(m.noise(9, 6), .3, .7, rough, rough + .08), coat=.3 if rough < .1 else 0, coatr=.04); return m
ivory = marble("ivory", .10, .9, (.50, .44, .34, 1), (.84, .81, .74, 1)); deep = darkstone("deep", (.003, .065, .022, 1), (.50, .36, .12, 1)); black = darkstone("black", (.007, .008, .0075, 1), (.42, .31, .13, 1))
gold = metal("gold", (1.0, .68, .27, 1), .17, .35, 3.0, scratches=False); brass = metal("brass", (.93, .62, .25, 1), .24, .5, 4.0); steel = metal("steel", (.62, .64, .66, 1), .20, .35, 5.0); dark = metal("dark", (.055, .060, .060, 1), .30, .3, 5.0, (.01, .01, .01, 1), False)
STONE = M("stone_far", color=(.62, .53, .40, 1), rough=.8); SHADE = M("shade_far", color=(.10, .085, .06, 1), rough=.9)
GRIP_G, GRIP_Y = paint("grip_g", (.003, .13, .036, 1), .45, .3), paint("grip_y", (.50, .22, .015, 1), .42, .3)

def inst(me, loc, rz=0.0, k=(1, 1, 1)):
    o = bpy.data.objects.new("i", me); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler.z = rz; o.scale = k; return o
def zmark(size, loc, rot=(0, 0, 0), depth=.03, enamel=None):
    """The Skillblade Z from its own outline: emerald enamel in a gold edge, two gold bars. size = width, faces -y."""
    J = json.load(open(os.path.join(HERE, "../../assets/logo/skillblade-z-outline.json"))); k = size / J["w"]; en = enamel or paint("zgreen", (.003, .17, .045, 1), .12, 1.0)
    with group(loc, rot) as g:
        for i, q in enumerate(J["parts"]):
            p = [((q["pts"][j] - J["w"] / 2) * k, (J["h"] / 2 - q["pts"][j + 1]) * k) for j in range(0, len(q["pts"]), 2)]; b = size * .012; prism(p, depth, (0, 0, 0), gold, b, 3)
            if i < 2: e = prism(p, depth * .5, (0, -depth * .32, 0), en, b * .3, 2); e.data.offset = -size * .030
    return g.e
_pet = {}
def petals(pts, k=.13):
    """Loose marigold petals."""
    if not _pet:
        for i, c in enumerate(((.95, .27, .008, 1), (1.0, .46, .02, 1), (.80, .15, .004, 1))):
            m = M(f"petal{i}", rough=.55, sheen=.2, sss=.12); m.set(color=m.mix(m.rng(m.n("TexNoise", 0, None, Vector=m.scaled((26, 2.5, 1)), Scale=1.0, Detail=3), .3, .7, 0, 1), c, tuple(x * .62 for x in c[:3]) + (1,))); v = []; N, Q = 12, 8
            for a in range(N + 1):
                t = a / N; w = .34 * math.sin(min(1, t * .86 + .10) * pi) ** .7
                for b in range(Q + 1): u = b / Q * 2 - 1; v.append((u * w, t - .06 * abs(u) ** 2 * t + .035 * math.cos(u * 9) * t ** 4, .16 * u * u * (1 - t * .4) + .30 * t * t * (.6 + .3 * i) + .03 * math.sin(u * 7) * t))
            me = bpy.data.meshes.new("petal"); me.from_pydata(v, [], [(a * (Q + 1) + b, a * (Q + 1) + b + 1, (a + 1) * (Q + 1) + b + 1, (a + 1) * (Q + 1) + b) for a in range(N) for b in range(Q)]); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.materials.append(m.m); _pet[i] = me
    for x, y, z in pts: s = k * rn.uniform(.75, 1.2); o = inst(_pet[rn.randrange(3)], (x, y, z + .006), rn.uniform(0, tau), (s, s, s)); o.rotation_euler.x = rn.uniform(-.12, .10)
def stadium(cy=0.0, R=24.0, rows=9, colon=5.2, k=1.0, z0=0.0):
    """Stepped marble seats, a crowd and an arcade on top. Always out of focus, so kept simple."""
    before = set(bpy.data.objects); p = [(R, 0), (R, 1.7), (R + .5, 1.75)]; r, z = R + .5, 1.75
    for _ in range(rows): p += [(r, z), (r + .95, z), (r + .95, z + .52)]; r += .95; z += .52
    p += [(r + 5, z)]; lathe([(a * k, b * k) for a, b in p], (0, cy, 0), STONE, 160); lathe([(R * k - .02, 1.45 * k), (R * k - .25, 1.45 * k), (R * k - .25, 1.75 * k), (R * k + .1, 1.75 * k)], (0, cy, 0), gold, 160)
    cr = r + 1.0; col = bpy.data.meshes.new("col"); q = [(.62, 0), (.62, .3), (.42, .42), (.36, colon * .8), (.56, colon * .88), (.6, colon)]
    c0 = lathe(q, (0, 0, -99), STONE, 20); n = 64
    arc = [(-1.2, 0), (-.95, 0)] + [(-.95 * math.cos(i / 14 * pi), 1.0 * math.sin(i / 14 * pi)) for i in range(1, 14)] + [(.95, 0), (1.2, 0), (1.2, 1.5), (-1.2, 1.5)]; w = cr * tau / n / 2.4; a0 = prism(arc, .9, (0, 0, -99), STONE, .02)
    for i in range(n):
        a = (i + .5) / n * tau; x, y = math.cos(a), math.sin(a)
        if y < -.35: continue
        inst(c0.data, (x * cr * k, cy + y * cr * k, z * k), a, (k,) * 3); b = (i + 1) / n * tau; o = inst(a0.data, (math.cos(b) * cr * k, cy + math.sin(b) * cr * k, (z + colon) * k), 0, (w * k, k, k)); o.rotation_euler = (pi / 2, 0, b - pi / 2)
    top = z + colon + 1.5; lathe([(cr - .6, top), (cr - .9, top), (cr - .9, top + .5), (cr + .9, top + .5)], (0, cy, 0), STONE, 160).scale = (k,) * 3; lathe([(cr - .92, top + .1), (cr - 1.0, top + .1), (cr - 1.0, top + .3), (cr - .92, top + .3)], (0, cy, 0), gold, 160)
    lathe([(cr + 1.6, z), (cr + 1.6, z + colon + 1.5)], (0, cy, 0), SHADE, 120).scale = (k,) * 3
    band = paint("band", (.004, .11, .033, 1), .35, .4)
    for j in range(1, rows, 3): rr = R + .5 + .95 * j; zz = 1.75 + .52 * j; lathe([(rr - .02, zz + .03), (rr - .02, zz + .47)], (0, cy, 0), band, 160).scale = (k,) * 3
    for i in range(1, 28):  # stairways up the stands
        a = (i / 28 + .5 / 28) * pi; run = .95 * rows; o = box((run * 1.12, .95, .3), (math.cos(a) * (R + .5 + run / 2), cy + math.sin(a) * (R + .5 + run / 2), 1.95 + .26 * rows), ivory, 0, (0, -math.atan2(.52, .95), a))
    for o in set(bpy.data.objects) - before: o.location.z += z0

def greatsword(gm, L=2.75, w=.17, gem=None):
    """Point down at z 0, blade L long, grip above. About L + 1.05 tall."""
    v, f = [], []; N = 60; sec = [(-1, 0), (-.94, .16), (-.34, 1), (-.22, .55), (.22, .55), (.34, 1), (.94, .16), (1, 0), (.94, -.16), (.34, -1), (.22, -.55), (-.22, -.55), (-.34, -1), (-.94, -.16)]; n = len(sec)
    for i in range(N + 1):
        t = i / N; ww = w * (min(1, (t / .13)) ** .75 if t < .13 else 1) * (.84 + .16 * t) + .0005; fl = min(1, max(0, (t - .30) / .06)); th = .036 * (.6 + .4 * t) * min(1, t / .06 + .05)
        for x, y in sec: v.append((x * ww, (y if abs(y) != .55 else (.55 * fl + .98 * (1 - fl)) * (1 if y > 0 else -1)) * th, t * L))
    for i in range(N):
        for j in range(n): f.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    me = bpy.data.meshes.new("blade"); me.from_pydata(v, [], f); me.update(); b = link(me, "blade", steel); b.modifiers.new("e", "EDGE_SPLIT").split_angle = math.radians(14)
    box((.36, .15, .20), (0, 0, L), gold, .03); G = [(-.86, 0, L - .13), (-.72, 0, L - .02), (-.42, 0, L + .03), (0, 0, L + .03), (.42, 0, L + .03), (.72, 0, L - .02), (.86, 0, L - .13)]
    tube(G, .062, gold, res=10, taper=lambda t: .80 + .55 * abs(t - .5) * 1.4)
    for s in (-1, 1): ball(.095, (s * .87, 0, L - .15), gold); torus(.066, .014, (s * .78, 0, L - .055), dark, (0, pi / 2 + s * .7, 0), 40, 10)
    g = [(0, L + .09), (.075, L + .09)] + [(.062 + .018 * math.sin(i / 60 * pi) + .007 * abs(math.sin(i / 60 * pi * 11)), L + .10 + .70 * i / 60) for i in range(61)] + [(0, L + .80)]; lathe(g, (0, 0, 0), gm, 40)
    for z in (.12, .45, .79): torus(.080, .015, (0, 0, L + z), gold, a=48, b=10)
    lathe([(0, 0), (.06, 0), (.07, .04), (.13, .09), (.155, .16), (.13, .23), (.06, .275), (.035, .31), (0, .315)], (0, 0, L + .79), gold, 48)
    for s in (-1, 1):
        if gem: ball(.062, (0, s * .080, L + .005), gem, .5); torus(.066, .013, (0, s * .080, L + .005), gold, (pi / 2, 0, 0), 40, 10); ball(.058, (0, s * .135, L + .95), gem, .55)

def ring(r0, r1, m, z=.004, loc=(0, 0, 0), h=.004): return lathe([(r0, z - h), (r0, z), (r1, z), (r1, z - h)], loc, m, 192)

# ── 1. Build Duel ─────────────────────────────────────────
def screen_mat(png, es):
    m = M("scr" + os.path.basename(png), color=(.0, .0, .0, 1), rough=.4, spec=.12); t = m.nt.nodes.new("ShaderNodeTexImage"); t.image = img(png); m.nt.links.new(m.co("UV"), t.inputs[0]); m.set(emit=t.outputs[0], es=es); return m
def laptop(png, trim, W=2.7, D=1.85, tilt=16, es=1.0):
    """Sits on z 0, faces -y."""
    body = metal("lap", (.10, .105, .105, 1), .32, .2, 6.0, (.02, .02, .02, 1), False); key = paint("key", (.012, .013, .013, 1), .45, 0)
    prism(rrect(W, D, .13), .075, (0, 0, .055), body, .018, axis="Z"); prism(rrect(W + .022, D + .022, .14), .022, (0, 0, .055), trim, .008, axis="Z")
    z = .0935; prism(rrect(W * .90, D * .47, .04), .006, (0, D * .165, z), dark, .001, axis="Z"); prism(rrect(W * .36, D * .30, .05), .006, (0, -D * .29, z), dark, .002, axis="Z"); prism(rrect(W * .36 + .02, D * .30 + .02, .055), .004, (0, -D * .29, z), trim, .001, axis="Z")
    kw, kd = W * .88 / 14, D * .45 / 5; kb = prism(rrect(kw * .86, kd * .86, .02, 3), .022, (0, 0, -50), key, .005, 2, axis="Z")
    for r in range(5):
        x = -W * .44
        for w in ([1] * 14 if r != 4 else [1, 1, 1, 1.4, 5.2, 1.4, 1, 1, 1]): inst(kb.data, (x + kw * w / 2, D * .165 + D * .225 - kd * (r + .5), z + .012), 0, ((w * kw - .14 * kw) / (.86 * kw), 1, 1)); x += kw * w
    with group((0, D / 2 - .02, .085), (-math.radians(tilt), 0, 0)):
        H = W * .625 + .10; prism(rrect(W, H, .13), .05, (0, 0, H / 2 + .03), body, .016); prism(rrect(W + .022, H + .022, .14), .018, (0, 0, H / 2 + .03), trim, .007); prism(rrect(W - .05, H - .05, .11), .008, (0, -.027, H / 2 + .03), paint("bez", (.004, .004, .004, 1), .2, .5), .002)
        w, h = W - .15, (W - .15) * .625; me = bpy.data.meshes.new("scr"); me.from_pydata([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name="uv")
        for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = c
        link(me, "scr", screen_mat(png, es), (0, -.0335, (H - h) / 2 + .035), False)
    tube([(-W * .40, D / 2 - .015, .085), (W * .40, D / 2 - .015, .085)], .034, trim, res=8)
def sector(r, a0, a1, y, m, n=64):
    v = [(0, 0, 0)] + [(math.sin(a0 + (a1 - a0) * i / n) * r, 0, math.cos(a0 + (a1 - a0) * i / n) * r) for i in range(n + 1)]; me = bpy.data.meshes.new("sec"); me.from_pydata(v, [], [(0, i + 1, i + 2) for i in range(n)]); return link(me, "sec", m, y, False)
def chess_clock():
    """Double timer, foot at z 0, dials towards -y. 2.0 wide."""
    W, H, D = 2.06, 1.12, .52; face = paint("dial", (.86, .83, .75, 1), .35, .5); ink = paint("ink", (.01, .011, .01, 1), .3, .4); front = paint("front", (.008, .010, .009, 1), .16, 1.0)
    prism(rrect(W, H, .20, 14), D, (0, 0, .10 + H / 2), brass, .05, 5); prism(rrect(W - .16, H - .16, .14, 14), .02, (0, -D / 2 - .004, .10 + H / 2), front, .006); prism(rrect(W + .14, D + .16, .10), .085, (0, 0, .058), brass, .022, axis="Z")
    for x in (-.85, .85):
        for y in (-.22, .22): ball(.055, (x, y, .02), dark)
    for s, c, press in ((-1, paint("wg", (.004, .27, .072, 1), .22, 1), 0), (1, paint("wy", (.93, .52, .05, 1), .22, 1), .055)):
        x, z, y = s * .485, .10 + H / 2, -D / 2 - .012; R = .405
        o = lathe([(0, 0), (R, 0), (R, .02), (0, .02)], (x, y, z), face, 96); o.rotation_euler.x = pi / 2; torus(R + .012, .042, (x, y - .02, z), brass, (pi / 2, 0, 0), 128, 20); torus(R - .028, .008, (x, y - .025, z), gold, (pi / 2, 0, 0), 96, 8)
        sector(R * .70, 0, pi, (x, y - .0225, z), c)
        for i in range(60):
            a = i / 60 * tau; big = i % 5 == 0; l = .062 if big else .026; r = R * .87 - l / 2; box((.018 if big else .006, .004, l), (x + math.sin(a) * r, y - .022, z + math.cos(a) * r), ink, 0, (0, a, 0))
        for a, l, w in ((pi, .29, .026), (0, .22, .034)): prism([(-w / 2, -.05), (w / 2, -.05), (w * .34, l * .8), (0, l), (-w * .34, l * .8)], .012, (x, y - .038, z), ink, .003).rotation_euler = (pi / 2, a, 0)
        ball(.036, (x, y - .045, z), gold, .7); top = .10 + H
        lathe([(0, .10), (.075, .10), (.075, -.02), (.11, -.02), (.11, .03), (.075, .04)], (x, 0, top), brass, 48); lathe([(0, .16), (.14, .155), (.165, .13), (.165, .08), (.14, .06), (0, .06)], (x, 0, top + .075 - press), c, 64); torus(.160, .012, (x, 0, top + .145 - press), gold, a=64, b=10)
    top = .10 + H; A = [(-.33, -.06), (.33, -.06), (.33, .10)] + [(.33 * math.cos(i / 24 * pi), .10 + .33 * math.sin(i / 24 * pi)) for i in range(1, 24)] + [(-.33, .10)]
    prism(A, .20, (0, 0, top), brass, .03, 5); prism([(x * .84, .02 + (z + .06) * .84 - .03) for x, z in A], .02, (0, -.102, top), front, .005); zmark(.44, (0, -.120, top + .165), depth=.030)
    ball(.05, (0, -D / 2 - .016, .10 + H * .5), emerald(), .6); torus(.056, .011, (0, -D / 2 - .016, .10 + H * .5), gold, (pi / 2, 0, 0), 48, 10)
satin = metal("satin", (.86, .87, .88, 1), .34, .1, 5.0)
def inlay_sword(x, y, a, gm, L=2.7, k_=1.0):
    with group((x, y, .010), (0, 0, a), k_):
        k = lambda p, m, z=0, b=.004: prism(p, .014, (0, 0, z), m, b, 2, axis="Z")
        k([(-.125, 0), (-.115, L * .86), (0, L), (.115, L * .86), (.125, 0)], satin); k([(-.018, .05), (-.018, L * .70), (.018, L * .70), (.018, .05)], dark, .004, .002); k([(-.42, .03), (-.36, -.07), (.36, -.07), (.42, .03), (.30, .035), (-.30, .035)], gold, .004); k([(-.055, -.07), (-.055, -.60), (.055, -.60), (.055, -.07)], gm, .002); k([(math.cos(t / 24 * tau) * .11, -.68 + math.sin(t / 24 * tau) * .11) for t in range(24)], gold, .004)
def duel():
    R = 4.3; lathe([(0, 0), (R, 0), (R + .05, -.05), (R + .05, -.26), (R - .15, -.40), (0, -.40)], (0, .2, 0), ivory, 224); torus(R + .05, .035, (0, .2, -.15), gold, a=224)
    ring(3.72, 3.92, deep, .004, (0, .2, 0)); [ring(r, r + .03, gold, .006, (0, .2, 0)) for r in (3.69, 3.92)]
    ring(0, 2.02, darkstone("honed", (.007, .008, .0075, 1), (.30, .22, .09, 1), .9, .34), .004, (0, -.95, 0)); [ring(r, r + w, gold, .006, (0, -.95, 0)) for r, w in ((2.02, .055), (1.90, .014))]
    for s, m in ((-1, GRIP_G), (1, GRIP_Y)): inlay_sword(s * 1.06, -2.42, s * .86, m, 2.55, 1.0)
    with group((-2.18, .55, 0), (0, 0, math.radians(43))): laptop(WORK + "/screen-green.png", metal("tg", (.02, .55, .16, 1), .22, .1, 4, scratches=False))
    with group((2.18, .55, 0), (0, 0, math.radians(-43))): laptop(WORK + "/screen-gold.png", gold)
    with group((0, -.42, .012), (0, 0, math.radians(-8)), 1.08): chess_clock()
    daylight("courtyard", .45, 1.2); stadium(14, 24, 8, z0=-8.2)
    petals([(rn.choice((-1, 1)) * rn.uniform(1.5, 3.3), rn.uniform(-3.4, -1.7), .008) for _ in range(20)] + [(rn.uniform(-1.0, 1.0), rn.uniform(-3.4, -2.7), .008) for _ in range(4)])
    sun((.78, .40, -.75), 4.2, (1, .90, .74), 3); area((-4, -5, 6), (0, 0, .6), 3, 260, (1, .96, .88)); area((5, -2, 3.5), (0, 0, .5), 2, 90, (1, .92, .78))
    camera((.8, -9.5, 3.05), (.03, 0, .66), 43, fstop=1.1, focus=(0, -.75, .8))

# ── 2. Standard Battle ────────────────────────────────────
def hourglass(H=4.3):
    """Foot at z 0. Brass frame, clear glass, emerald sand running through."""
    P = lambda z0, s, r: [(0, z0), (r, z0), (r + .03, z0 + s * .03), (r + .03, z0 + s * .12), (r - .02, z0 + s * .16), (r - .10, z0 + s * .19), (r - .10, z0 + s * .24), (r - .05, z0 + s * .28), (r - .07, z0 + s * .34), (r - .22, z0 + s * .40), (0, z0 + s * .40)]
    R = 1.22; lathe(P(0, 1, R), (0, 0, 0), brass, 160); lathe(P(H, -1, R)[::-1], (0, 0, 0), brass, 160); lathe([(0, 0), (.42, 0), (.44, .05), (.30, .10), (.12, .16), (.10, .22), (.15, .27), (.10, .36), (0, .40)], (0, 0, H - .001), gold, 96)
    for z in (.075, H - .075): torus(R + .03, .016, (0, 0, z), dark, a=160); [ball(.042, (math.cos(i / 28 * tau) * (R + .035), math.sin(i / 28 * tau) * (R + .035), z), gold, seg=16) for i in range(28)]
    for z in (.225, H - .225):  # gadrooned band
        for i in range(56): a = i / 56 * tau; o = ball(.05, (math.cos(a) * (R - .095), math.sin(a) * (R - .095), z), brass, seg=16); o.scale = (.045, .058, .075); o.rotation_euler.z = a
    for i in range(4):  # turned posts
        a = (i + .5) / 4 * tau; h = H - .60; pr = [(.05, 0), (.13, .0), (.13, .06), (.08, .10), (.11, .16), (.075, .22), (.06, .40), (.085, h * .30), (.065, h * .44), (.12, h * .47), (.135, h * .5), (.12, h * .53), (.065, h * .56), (.085, h * .70), (.06, h - .40), (.075, h - .22), (.11, h - .16), (.08, h - .10), (.13, h - .06), (.13, h), (.05, h)]
        lathe(pr, (math.cos(a) * 1.0, math.sin(a) * 1.0, .30), brass, 40)
    zc = H / 2; hh = zc - .42; f = lambda t: .045 + .80 * (math.sin(min(1, t * 1.12) ** 1.15 * pi / 2) ** 1.5) * (1 - .10 * max(0, (t - .82) / .18) ** 2)
    pts = [(f(abs(i / 60)) , zc + i / 60 * hh) for i in range(-60, 61)]; lathe(pts, (0, 0, 0), clear(), 192, sub=0)
    for z in (zc - hh, zc + hh): torus(f(1) + .01, .05, (0, 0, z), gold, a=128)
    torus(.085, .035, (0, 0, zc), gold, a=64)
    sand = M("sand", rough=.55, coat=.15); n = sand.noise(70, 3, .7); g = sand.n("TexVoronoi", 0, None, Vector=sand.co(), Scale=95.0); sand.set(color=sand.mix(sand.rng(n, .3, .7, 0, 1), (.001, .085, .020, 1), (.006, .27, .070, 1)), emit=(.0, .30, .07, 1), es=.07); sand.bump(sand.math("ADD", n, sand.math("MULTIPLY", g, .6)), .8, .012)
    k = .965; t1 = .60; up = [(0, zc + hh * t1 - .28)] + [(f(t1) * k * q, zc + hh * t1 - .28 * (1 - q) ** 1.1) for q in (.15, .3, .5, .7, .85, 1)] + [(f(t1 * (1 - j / 24)) * k, zc + hh * t1 * (1 - j / 24)) for j in range(1, 25)]; lathe(up[::-1], (0, 0, 0), sand, 128)
    zb = zc - hh; t2 = .66; lo = [(0, zb + .02)] + [(f(1 - j / 20 * (1 - t2)) * k, zb + .02 + hh * (1 - t2) * j / 20) for j in range(21)]; r2, z2 = lo[-1]; lo += [(r2 * q, z2 + .62 * (1 - q) ** 1.05) for q in (.9, .75, .55, .35, .18, .07)] + [(0, z2 + .615)]; lathe(lo, (0, 0, 0), sand, 128)
    tube([(0, 0, zc + .1), (0, 0, z2 + .55)], .022, sand, res=6)
    for _ in range(170): t = rn.random(); q = .02 + .07 * t * rn.random(); a = rn.random() * tau; ball(rn.uniform(.006, .013), (math.cos(a) * q, math.sin(a) * q, zc - (zc - z2 - .55) * t), sand, seg=8)
def battle():
    ring(0, 14, ivory, 0); ring(14, 40, STONE, -.01)
    for r0, r1, m, z in ((2.05, 2.75, deep, .006), (2.0, 2.06, gold, .010), (2.74, 2.80, gold, .010), (4.4, 4.46, gold, .008), (4.62, 5.3, black, .006), (5.3, 5.36, gold, .008)): ring(r0, r1, m, z)
    for i in range(24): a = i / 24 * tau; box((1.62, .025, .012), (math.cos(a) * 3.6, math.sin(a) * 3.6, .002), gold, 0, (0, 0, a))
    lathe([(0, .34), (1.62, .34), (1.66, .30), (1.66, .20), (1.86, .18), (1.90, .14), (1.90, 0)], (0, 0, 0), ivory, 192); torus(1.665, .018, (0, 0, .25), gold, a=192)
    with group((0, 0, .34)): hourglass(3.72)
    with group((0, 0, 0), (0, 0, -.09)): prism(rrect(.92, .74, .12), .10, (0, -1.27, 4.06 - .10), brass, .025, 4); prism(rrect(.80, .62, .08), .02, (0, -1.325, 3.96), paint("plaq", (.008, .010, .009, 1), .16, 1.0), .005); zmark(.62, (0, -1.345, 3.96), depth=.04)
    petals([(math.cos(a) * q, math.sin(a) * q, .012) for a, q in ((rn.uniform(-2.7, -.45), rn.uniform(2.1, 4.6)) for _ in range(34))], .17)
    for s, m in ((-1, GRIP_G), (1, GRIP_Y)):
        x = s * 2.55; lathe([(0, .16), (.40, .16), (.44, .12), (.44, .05), (.52, .03), (.52, 0)], (x, -.55, 0), black, 96); torus(.40, .02, (x, -.55, .155), gold, a=96); torus(.22, .035, (x, -.55, .17), gold, a=64)
        with group((x, -.55, -.12), (0, -s * math.radians(5), -s * math.radians(24)), 1.06): greatsword(m, 2.85, .20, emerald() if s < 0 else paint("amber", (.95, .45, .03, 1), .06, 1))
    daylight("courtyard", .42, 1.2); stadium(4, 24, 8, z0=-1.2)
    sun((.80, .42, -.72), 4.6, (1, .89, .72), 2.5); area((-4, -6, 6), (0, 0, 2), 3, 380, (1, .96, .88)); area((4.5, 3.5, 5), (0, 0, 2.2), 2, 420, (1, .90, .74)); area((0, 3.2, 1.2), (0, 0, 2.2), 1.6, 120, (.9, 1, .92))
    camera((-1.3, -12.8, 2.0), (0, 0, 2.20), 54.5, fstop=.9, focus=(0, -.6, 2.2))

# ── 3. Weekly Wars ────────────────────────────────────────
def blur(a, s):
    h, w = a.shape; fy, fx = np.fft.fftfreq(h)[:, None], np.fft.rfftfreq(w)[None]; return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (pi * s) ** 2 * (fx ** 2 + fy ** 2)), (h, w))
def shield(png, field, crest, rim, stud, W=1.62, T=1.72, B=-2.35, NX=760, NZ=980, seed=1, size=3.62, z0=-2.02, rise=.045, ray=.012):
    """Heater shield, crest raised out of the plate like beaten metal. Faces -y, crest from a 1000 x 1250 mask."""
    im = img(png); w, h = im.size; a = np.array(im.pixels[:], dtype=np.float32).reshape(h, w, 4)[..., 0]
    e = blur(a, 1.7); s1, s2 = blur(a, 9), blur(a, 26); pillow = np.clip(e, 0, 1) * (rise + .085 * np.clip(s1, 0, 1) ** 1.6 + .10 * np.clip(s2, 0, 1) ** 1.3); mask = np.clip((blur(a, 1.2) - .35) / .3, 0, 1)
    v = np.linspace(0, 1, NZ)[:, None]; u = np.linspace(-1, 1, NX)[None]; half = W * np.where(v > .52, 1.0 - .035 * ((v - .52) / .48) ** 2, np.sin(np.clip(v / .52, 0, 1) * pi / 2) ** .82); half = np.maximum(half, .004)
    x = u * half; z = B + v * (T - B) + (.13 * np.cos(u * pi * 1.0) - .13 + .10 * np.abs(u) ** 3) * v ** 6; Z0, S = (z0, size / h); px, py = x / S + w / 2, (z - Z0) / S
    def samp(f):
        i, j = np.clip(px, 0, w - 2), np.clip(py, 0, h - 2); i0, j0 = i.astype(int), j.astype(int); di, dj = i - i0, j - j0; r = f[j0, i0] * (1 - di) * (1 - dj) + f[j0, i0 + 1] * di * (1 - dj) + f[j0 + 1, i0] * (1 - di) * dj + f[j0 + 1, i0 + 1] * di * dj; return np.where((px < 0) | (px > w - 1) | (py < 0) | (py > h - 1), 0, r)
    hgt, mk = samp(pillow), samp(mask); cz = -.15; ang = np.arctan2(z - cz, x); rays = ray * np.abs(np.sin(ang * 24)) * np.clip(np.hypot(x, z - cz) / 1.2 - .1, 0, 1) * (1 - mk)
    surf = lambda X, Z: .30 * (X / W) ** 2 + .07 * ((Z - cz) / 2) ** 2; y = surf(x, z) - hgt - rays
    co = np.stack([x, y, z], -1).reshape(-1, 3); idx = np.arange(NX * NZ).reshape(NZ, NX); q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new("shield"); me.vertices.add(len(co)); me.vertices.foreach_set("co", co.ravel()); me.loops.add(q.size); me.loops.foreach_set("vertex_index", q.ravel()); me.polygons.add(len(q)); me.polygons.foreach_set("loop_start", np.arange(0, q.size, 4)); me.polygons.foreach_set("use_smooth", np.ones(len(q), bool)); me.update(calc_edges=True)
    at = me.attributes.new("crest", "FLOAT", "POINT"); at.data.foreach_set("value", mk.ravel().astype(np.float32)); hh = me.attributes.new("rise", "FLOAT", "POINT"); hh.data.foreach_set("value", np.clip(hgt / .2, 0, 1).ravel().astype(np.float32))
    m = M("plate" + str(seed)); k = m.n("Attribute", 2, {"attribute_name": "crest"}); up = m.n("Attribute", 2, {"attribute_name": "rise"}); n = m.noise(5, 6, .6); ham = m.n("TexVoronoi", 0, {"feature": "SMOOTH_F1"}, Vector=m.co(), Scale=13.0); fine = m.noise(60, 4, .6)
    fc = m.mix(m.rng(n, .3, .7, 0, 1), field["a"], field["b"]); cc = m.mix(m.rng(up, .15, .75, 0, 1), tuple(c * .42 for c in crest[:3]) + (1,), crest); line = m.math("MULTIPLY", m.math("MULTIPLY", k, m.math("SUBTRACT", 1.0, k)), 4.0, True)
    m.set(color=m.mix(line, m.mix(k, fc, cc), (.010, .008, .004, 1)), metal=m.n("Mix", 0, None, i0=k, i2=field["metal"], i3=1.0), rough=m.math("ADD", m.n("Mix", 0, None, i0=k, i2=field["rough"], i3=.20), m.rng(n, .3, .7, -.04, .08)), coat=field["coat"], coatr=.05); m.bump(m.math("ADD", m.math("MULTIPLY", ham, m.math("MULTIPLY", k, .7)), m.math("MULTIPLY", fine, .25)), .22, .02); link(me, "shield", m)
    # rim: follow the plate's own outline
    R_ = [(j, NX - 1) for j in range(NZ // 60, NZ, 14)]; T_ = [(NZ - 1, i) for i in range(NX - 1, -1, -14)]; L_ = [(j, 0) for j in range(NZ - 1, NZ // 60 - 1, -14)]; X, Y, Zz = x, surf(x, z), z; Y = np.broadcast_to(Y, x.shape); Zz = np.broadcast_to(z, x.shape)
    pt = [(float(X[j, i]), float(Y[j, i]), float(Zz[j, i])) for j, i in R_ + T_ + L_]; pt.append((0, float(surf(0, B)), B - .05)); tube(pt, .105, rim, True, 10); c0 = Vector((0, 0, -.1)); tube([tuple(c0 + (Vector(p) - c0) * .905 + Vector((0, -.012, 0))) for p in pt], .026, stud, True, 6)
    acc = 0
    for p, q_ in zip(pt, pt[1:]):
        acc += (Vector(p) - Vector(q_)).length
        if acc > .40: acc = 0; ball(.062, (q_[0], q_[1] - .085, q_[2]), stud, .8, 24)
    o = lathe([(0, .0), (.25, .0), (.27, .02), (.27, .06), (.25, .085), (.215, .085), (.205, .065), (0, .065)], (0, -.06, B + .22), rim, 96); o.rotation_euler.x = pi / 2  # the league's seal on the rim
    lathe([(0, 0), (.205, 0)], (0, -.06 - .067, B + .22), paint("seal", (.008, .010, .009, 1), .16, 1.0), 96).rotation_euler.x = pi / 2; zmark(.30, (0, -.06 - .078, B + .22), depth=.022)
def spears(side, m, cloth_m, n=9):
    lf = [(-.0, 0), (.10, .16), (.155, .34), (.12, .62), (0, 1.12), (-.12, .62), (-.155, .34), (-.10, .16)]
    for i in range(n):
        x = side * (.75 + i * .92 + rn.uniform(-.1, .1)); y = 7.5 + rn.uniform(-.8, 2.0); z = 2.75 + rn.uniform(-.25, .45) - i * .03
        with group((x, y, z), (0, side * -.10 + rn.uniform(-.05, .05), 0), 1.45):
            prism(lf, .06, (0, 0, 0), steel, .022, 2); lathe([(.03, -.10), (.075, -.08), (.075, .02), (.05, .10)], (0, 0, 0), gold, 24); tube([(0, 0, -.05), (0, 0, -6)], .04, dark, res=4)
            if i % 2 == 0:
                N = 26; v = []; 
                for a in range(N + 1):
                    t = a / N; hgt = .30 * (1 - t) + .015
                    for b in range(7): v.append((side * (.03 + 1.25 * t), .12 * math.sin(t * 7 + i) * t, -.42 + hgt * (b / 3 - 1) - .12 * t + .05 * math.sin(t * 6 + i)))
                me = bpy.data.meshes.new("pen"); me.from_pydata(v, [], [(a * 7 + b, a * 7 + b + 1, (a + 1) * 7 + b + 1, (a + 1) * 7 + b) for a in range(N) for b in range(6)]); link(me, "pen", cloth_m)
def soft_card(loc, w, h, col, es, kind, seed=0.0):
    """Camera facing card: a round glow, or drifting dust."""
    m = bpy.data.materials.new("card"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); q = M.__new__(M); q.m, q.nt, q.b = m, nt, None; g = q.n("Mapping", 0, None, Vector=q.co("UV"), Location=(-1, -1, 0), Scale=(2, 2, 2)); d = q.n("VectorMath", 1, {"operation": "LENGTH"}, i0=g); r = q.math("POWER", q.rng(d, 0, 1, 1, 0), 3.2 if kind == "glow" else 1.3)
    if kind == "dust": r = q.math("MULTIPLY", r, q.rng(q.n("TexNoise", 0, None, Vector=q.n("Mapping", 0, None, Vector=q.co("UV"), Location=(seed, seed * 2, 0), Scale=(w * .5, h * .5, 1)), Scale=1.0, Detail=7, Roughness=.58, Distortion=.6), .38, .68, 0, 1))
    t = nt.nodes.new("ShaderNodeBsdfTransparent"); e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = col; o = nt.nodes.new("ShaderNodeOutputMaterial")
    if kind == "glow": nt.links.new(q.math("MULTIPLY", r, es), e.inputs[1]); a = nt.nodes.new("ShaderNodeAddShader"); nt.links.new(t.outputs[0], a.inputs[0]); nt.links.new(e.outputs[0], a.inputs[1])
    else: e.inputs[1].default_value = 1.0; a = nt.nodes.new("ShaderNodeMixShader"); nt.links.new(q.math("MULTIPLY", r, es, True), a.inputs[0]); nt.links.new(t.outputs[0], a.inputs[1]); nt.links.new(e.outputs[0], a.inputs[2])
    nt.links.new(a.outputs[0], o.inputs[0]); me = bpy.data.meshes.new("card"); me.from_pydata([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name="uv")
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = c
    ob = link(me, "card", None, loc, False); me.materials.append(m); ob.visible_shadow = ob.visible_diffuse = ob.visible_glossy = False
def sparks(c, n=300):
    ms = [M(f"spark{i}", color=(0, 0, 0, 1), emit=col, es=e) for i, (col, e) in enumerate((((1, .62, .18, 1), 16), ((1, .80, .42, 1), 26), ((1, .42, .08, 1), 10)))]
    cs = []
    for m in ms: cu = bpy.data.curves.new("sp", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = .011; cu.bevel_resolution = 1; cu.materials.append(m.m); o = bpy.data.objects.new("sp", cu); bpy.context.collection.objects.link(o); o.visible_shadow = o.visible_diffuse = False; cs.append(cu)
    for _ in range(n):
        a = rn.uniform(0, tau); s = rn.random() ** 1.6 * 1.75 + .22; d = Vector((math.cos(a) * .62, -rn.uniform(.05, .5), math.sin(a) + .25)).normalized(); t0 = rn.uniform(.10, 1.0); l = rn.uniform(.10, .34); e_ = c + d * s * (t0 + l)
        if abs(e_.x) > .62 and e_.z < 1.45: continue  # keep the faces of both crests clean
        sp = rn.choice(cs).splines.new("POLY"); sp.points.add(5)
        for i in range(6): t = t0 + l * i / 5; p = c + d * s * t + Vector((0, 0, -.55 * t * t * s * .5)); sp.points[i].co = (*p, 1); sp.points[i].radius = (.15 + .85 * i / 5) * rn.uniform(.9, 1.1) * (1.25 - .5 * t)
def wars():
    F_G = dict(a=(.001, .070, .019, 1), b=(.003, .15, .042, 1), metal=.4, rough=.16, coat=1.0); F_Y = dict(a=(.24, .115, .007, 1), b=(.46, .235, .020, 1), metal=.75, rough=.24, coat=1.0)
    if os.environ.get("LION") == "black": F_Y = dict(a=(.010, .010, .009, 1), b=(.022, .021, .017, 1), metal=.3, rough=.18, coat=1.0)
    ty, tx, tr = math.radians(17), 0, math.radians(8)
    with group((-1.80, 0, 0), (0, tr, ty)): shield(WORK + "/mask-dragon.png", F_G, (.86, .88, .90, 1), steel, gold, seed=1)
    with group((1.80, 0, 0), (0, -tr, -ty)): shield(WORK + "/mask-lion.png", F_Y, (1.0, .70, .27, 1), gold, dark, seed=2, size=3.86, z0=-2.12, rise=.095, ray=.005)
    c = Vector((0, .02, .95)); sparks(c); soft_card((0, -.55, .95), 2.6, 2.6, (1, .74, .34, 1), 2.6, "glow"); soft_card((0, -.6, .95), .9, .9, (1, .93, .75, 1), 4.5, "glow"); point((0, -.7, .95), 60, (1, .66, .28), .12)
    spears(-1, steel, paint("pg", (.006, .24, .07, 1), .7, 0)); spears(1, steel, paint("py", (.85, .47, .06, 1), .7, 0))
    ring(0, 60, STONE, 0, (0, 0, -3.2)); stadium(8, 24, 9, z0=-7.6)
    for i, (x, y, z, w, h, s) in enumerate(((-3, 1.6, -1.7, 8, 3.2, .4), (3.2, 1.8, -1.6, 8, 3.2, .4), (-2.6, -1.6, -2.35, 6, 1.6, .22), (2.8, -1.7, -2.35, 6, 1.6, .22))): soft_card((x, y, z), w, h, (.95, .80, .58, 1), s, "dust", i * 3.7 + 1)
    daylight("courtyard", .42, 1.2); sun((.50, .72, -.75), 3.8, (1, .90, .74), 2.5); area((-5, -5, 5), (-1, 0, 0), 2.5, 420, (1, .97, .9)); area((5, -5, 4), (1.6, 0, 0), 2.5, 260, (1, .95, .86)); area((0, 3, 5), (0, 0, 0), 2, 300, (1, .88, .68))
    camera((0, -13, -.55), (0, 0, .06), 57, fstop=.75, focus=(0, -.3, .2))

dict(duel=duel, battle=battle, wars=wars)[what](); render(out)
