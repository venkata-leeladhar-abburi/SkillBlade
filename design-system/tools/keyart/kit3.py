"""Pieces shared by the key art scripts: the exact Skillblade Z as solid metal and enamel, mitred solids, cloth sheets, instancing, sky."""
import sys, os, json
T = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); sys.path[:0] = [T + "/ascent"]
from lib import *
import worlds as W
from mathutils import Quaternion

def start(aspect, look="AgX - Medium High Contrast", exposure=0.0, clamp=5):
    """Arguments after --: out.png width spp."""
    out, w, spp = sys.argv[sys.argv.index("--") + 1:][:3]; w = int(w)
    s = reset(w, round(w / aspect), int(spp), look=look, exposure=exposure, threads=int(os.environ.get("THREADS", 7)))
    s.cycles.sample_clamp_indirect = clamp; s.cycles.adaptive_threshold = .012; return s, out

def ccw(P): return P if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1])) > 0 else P[::-1]
def inset(P, d):
    """Mitred inset of a counter-clockwise outline."""
    r = []; n = len(P)
    for i in range(n):
        a, b, c = Vector(P[i - 1]), Vector(P[i]), Vector(P[(i + 1) % n]); u, v = (b - a).normalized(), (c - b).normalized(); m, k = Vector((-u.y, u.x)), Vector((-v.y, v.x)); q = b + (m + k) * (d / max(.12, 1 + m.dot(k))); r.append((q.x, q.y))
    return r
def solid(P, prof, mat, soft=.004, cap=(True, True), name="solid", loc=(0, 0, 0), seg=3):
    """Outline (x, z) carried through steps of (inset, y). First step is the back, last the front (-y)."""
    P = ccw([tuple(p) for p in P]); n = len(P); v, f = [], []
    for d, y in prof: v += [(x, y, z) for x, z in inset(P, d)]
    for k in range(len(prof) - 1): f += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for i in range(n)]
    if cap[0]: f.append(tuple(range(n))[::-1])
    if cap[1]: f.append(tuple(range((len(prof) - 1) * n, len(prof) * n)))
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update(); o = link(me, name, mat, loc)
    if soft: b = o.modifiers.new("b", "BEVEL"); b.width = soft; b.segments = seg; b.limit_method = "ANGLE"; b.angle_limit = math.radians(12); b.harden_normals = False; o.modifiers.new("w", "WEIGHTED_NORMAL").keep_sharp = True
    else:
        for p in me.polygons: p.use_smooth = False
    return o

def enamel(name="enamel", deep=(.001, .050, .014, 1), lit=(.012, .40, .085, 1), pat=None, rough=.20, bump=.35, dist=.01, scale=1.0):
    """Clear glass enamel over cut metal: the metal below carries the light, the coat stays smooth."""
    m = M(name, metal=.92, coat=1.0, coatr=.015); m.b.inputs["Coat IOR"].default_value = 1.6; c = m.noise(1.1 * scale, 5, .55, .5)
    m.set(color=m.mix(m.rng(c, .32, .70, 0, 1), deep, lit), rough=m.rng(m.noise(2.3 * scale, 5), .3, .7, rough * .8, rough * 1.4))
    if pat: m.bump(pat(m), bump, dist)
    return m

Z = json.load(open(T + "/../assets/logo/skillblade-z-outline.json")); _y = [q for p in Z["parts"] for q in p["pts"][1::2]]; Z0, Z1 = min(_y), max(_y)
def zmark(H, gold, green, leaf, depth=.17, loc=(0, 0, 0), rz=0.0, soft=.0016, push=None):
    """The logo from its own outline: H tall, standing on z = 0, facing -y. Rounded gold rims, cut emerald faces, two gold plates."""
    k = H / (Z1 - Z0); e = bpy.data.objects.new("Z", None); bpy.context.collection.objects.link(e); D = depth * H / 2; r = .0235 * H
    for i, p in enumerate(Z["parts"]):
        P = [((x - 836) * k, (Z1 - y) * k) for x, y in zip(p["pts"][::2], p["pts"][1::2])]; big = i < 2; dk = 1.0 if big else .72; d = D * dk
        a = [solid(P, [(.10 * r, d), (0, d - .1 * r), (0, -d + .30 * r), (.10 * r, -d + .06 * r), (.30 * r, -d - .12 * r), (.52 * r, -d - .17 * r), (.74 * r, -d - .10 * r), (.90 * r, -d + .08 * r), (r, -d + .30 * r), (r, -d + 1.4 * r)], gold, soft * H, (True, False), "rim")]
        w = (2.0 if big else 1.5) * r; a.append(solid(P, [(.95 * r, -d + 1.3 * r), (.95 * r, -d + .34 * r), (r + w * .55, -d - .02 * r), (r + w * .60, -d - .03 * r)], green if big else leaf, soft * H * .6, (False, True), "face"))
        for o in a:
            o.parent = e
            if push: o.location = push[i]
    e.location = loc; e.rotation_euler = (0, 0, rz); return e

def sheet(fn, nu, nv, mat, thick=.0, name="cloth"):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(fn(i / (nu - 1), j / (nv - 1))) for j in range(nv) for i in range(nu)], [], [(j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu - 1)]); me.update(); o = link(me, name, mat)
    if thick: m = o.modifiers.new("s", "SOLIDIFY"); m.thickness = thick; m.offset = 0
    return o
def collect(fn, name):
    old = set(bpy.data.objects); fn(); c = bpy.data.collections.new(name)
    for o in set(bpy.data.objects) - old: [k.objects.unlink(o) for k in list(o.users_collection)]; c.objects.link(o)
    return c
def place(c, loc, rot=(0, 0, 0), k=1.0):
    e = bpy.data.objects.new("i", None); e.instance_type = "COLLECTION"; e.instance_collection = c; e.location = loc; e.scale = (k,) * 3 if not hasattr(k, "__len__") else k
    if isinstance(rot, Quaternion): e.rotation_mode = "QUATERNION"; e.rotation_quaternion = rot
    else: e.rotation_euler = rot
    bpy.context.collection.objects.link(e); return e
def copy(me, loc, rot, k): 
    o = bpy.data.objects.new("c", me); o.location = loc; o.scale = (k,) * 3 if not hasattr(k, "__len__") else k; o.rotation_euler = rot; bpy.context.collection.objects.link(o); return o
def paint(strength, low, mid, top, sun_dir=None, glow_c=(1, .78, .46, 1), glow_k=1.0, clouds=.6):
    """Procedural sky, seen and reflected."""
    s = bpy.context.scene; nt = s.world.node_tree; q = M.__new__(M); q.m, q.nt, q.b = s.world, nt, None; g = q.n("TexCoord", "Generated"); d = q.n("SeparateXYZ", 2, None, i0=g)
    c = q.ramp(q.rng(d, -.05, .75, 0, 1), [(0, low), (.10, low), (.38, mid), (1, top)]); cl = q.rng(q.noise(2.6, 11, .60, .5, q.n("Mapping", 0, None, Vector=g, Scale=(1, 1, 3.4))), .47, .70, 0, clouds); c = q.mix(cl, c, (1, .95, .86, 1))
    if sun_dir: a = q.n("VectorMath", 1, {"operation": "DOT_PRODUCT"}, i0=g, i1=tuple(Vector(sun_dir).normalized())); c = q.mix(q.math("MULTIPLY", q.math("POWER", q.rng(a, .5, 1, 0, 1), 2.4), glow_k, True), c, glow_c)
    bg = nt.nodes["Background"]; nt.links.new(c, bg.inputs[0]); bg.inputs[1].default_value = strength
def crom(P, t):
    """Smooth path through points, t in 0..1."""
    n = len(P) - 1; x = min(max(t, 0), .99999) * n; i = int(x); u = x - i; a, b, c, d = (Vector(P[max(0, i - 1)]), Vector(P[i]), Vector(P[i + 1]), Vector(P[min(n, i + 2)])); return .5 * ((2 * b) + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)
def only_glossy(o): o.visible_camera = o.visible_diffuse = o.visible_shadow = o.visible_transmission = False; return o
def reflector(loc, target, w, h, strength=4.0, color=(1, .97, .90, 1), angle=0.0, soft=(.2, .8), edge=.18, name="refl"):
    """A studio card seen only in reflections: light fades along one direction (angle) and softly at its borders."""
    m = M(name, color=(0, 0, 0, 1), rough=1, spec=0); p = m.co("Generated"); x, y = (m.math("SUBTRACT", m.n("SeparateXYZ", i, None, i0=p), .5) for i in (0, 1))
    g = m.math("ADD", m.math("MULTIPLY", x, math.cos(angle)), m.math("MULTIPLY", y, math.sin(angle))); g = m.n("MapRange", 0, {"interpolation_type": "SMOOTHERSTEP"}, i0=g, i1=soft[0] - .5, i2=soft[1] - .5, i3=0.0, i4=1.0)
    for q in (x, y): g = m.math("MULTIPLY", g, m.n("MapRange", 0, {"interpolation_type": "SMOOTHERSTEP"}, i0=m.math("ABSOLUTE", q), i1=.5, i2=.5 - edge, i3=0.0, i4=1.0))
    e = m.n("Emission", 0, None, Color=color, Strength=m.math("MULTIPLY", g, strength)); t = m.n("BsdfTransparent"); m.nt.links.new(m.n("MixShader", 0, None, i0=m.rng(g, 0, .15, 0, 1), i1=t, i2=e), m.nt.nodes["Material Output"].inputs[0])
    me = bpy.data.meshes.new(name); me.from_pydata([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [], [(0, 1, 2, 3)]); o = link(me, name, m, loc, False); o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return only_glossy(o)
def dark(loc, target, w, h, c=(.010, .013, .011, 1)):
    me = bpy.data.meshes.new("dark"); me.from_pydata([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [], [(0, 1, 2, 3)]); o = link(me, "dark", M("dark", color=(0, 0, 0, 1), rough=1, spec=0, emit=c, es=1), loc, False); o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return only_glossy(o)
