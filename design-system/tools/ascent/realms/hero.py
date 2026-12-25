"""The hero pieces: sculpted sword parts and the hooded rider. Used by blades.py and scenes.py."""
from kit import *
import worlds as W
AVG.update(blade=(.55, .56, .57), enamel=(.01, .20, .06), leather=(.05, .03, .02), gem=(0, .3, .08), rune=(1, .5, .1), suit=(.03, .035, .03), cloak=(.02, .2, .06), hood=(.02, .2, .06), mantle=(.02, .2, .06), body=(.03, .03, .03), onyx=(.03, .03, .032))

def mesh(v, f, m, smooth=False, name="h"):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v], [], f); me.update(); return link(me, name, mat(m), smooth=smooth)

def blade(w, L, th, prof, fuller=.0, n=72, m="blade"):
    """Lofted blade, guard at z 0, point at -L. prof(t) = half width. Edge bevel, flat, fuller."""
    v, f = [], []
    for i in range(n + 1):
        t = i / n; a = max(.0004, w * prof(t)); z = -t * L; e = th * (1 - .5 * t) * min(1, (1 - t) / .07 + .05); fl = fuller if t < .74 else fuller * max(0, 1 - (t - .74) / .08)
        for sd in (1, -1): v += [(-a, 0, z), (-a * .72, -sd * e * .62, z), (-a * .30, -sd * e, z), (-a * .22, -sd * (e - fl), z), (a * .22, -sd * (e - fl), z), (a * .30, -sd * e, z), (a * .72, -sd * e * .62, z), (a, 0, z)]
    for i in range(n):
        for sd in (0, 8):
            for q in range(7): k = i * 16 + sd + q; F = (k, k + 1, k + 17, k + 16); f.append(F if sd else F[::-1])
    return mesh(v, f, m)

def quill(p, ang, L, w, bend, y, m, th=.006, tip=.75, n=16):
    """A metal feather with a ridge down the middle, lying in the x z plane."""
    v, f = [], []; x, z = p; ds = L / n
    for i in range(n + 1):
        t = i / n; a = ang + bend * t; k = max(.0002, w * math.sin(math.pi * min(1, .10 + .90 * t ** tip)) ** .75) if t < 1 else .0002; nx, nz = -math.sin(a), math.cos(a); h = th * (1 - .75 * t)
        v += [(x + nx * k, y, z + nz * k), (x + nx * k * .1, y - h, z + nz * k * .1), (x - nx * k, y, z - nz * k), (x + nx * k * .1, y + h, z + nz * k * .1)]; x += math.cos(a) * ds; z += math.sin(a) * ds
    for i in range(n):
        for q in range(4): r = (q + 1) % 4; f.append((i * 4 + q, i * 4 + r, i * 4 + 4 + r, i * 4 + 4 + q))
    f.append((0, 3, 2, 1)); return mesh(v, f, m)

def horn(P, r, m, flat=.7, seg=16, sub=6):
    """A sculpted arm: rings of changing size along a curve in the x z plane."""
    C = spline([(x, 0, z) for x, z in P], sub); N = len(C); v, f = [], []
    for i, c in enumerate(C):
        t = i / (N - 1) * (len(r) - 1); k = min(len(r) - 2, int(t)); q = t - k; q = q * q * (3 - 2 * q); rr = r[k] * (1 - q) + r[k + 1] * q; d = (C[min(N - 1, i + 1)] - C[max(0, i - 1)]).normalized(); nn = Vector((-d.z, 0, d.x))
        for j in range(seg): a = j / seg * math.tau; v.append(c + nn * math.cos(a) * rr + Vector((0, math.sin(a) * rr * flat, 0)))
    for i in range(N - 1):
        for j in range(seg): q = (j + 1) % seg; f.append((i * seg + j, i * seg + q, (i + 1) * seg + q, (i + 1) * seg + j))
    f += [tuple(range(seg))[::-1], tuple((N - 1) * seg + j for j in range(seg))]; return mesh(v, f, m, True)

def gem(r, loc, m="gem", sx=1.0, sz=1.0, face=-1, n=8):
    v = [(0, face * r * .55, 0)] + [(math.cos(i / n * math.tau) * r * .62 * sx, face * r * .5, math.sin(i / n * math.tau) * r * .62 * sz) for i in range(n)] + [(math.cos((i + .5) / n * math.tau) * r * sx, face * r * .12, math.sin((i + .5) / n * math.tau) * r * sz) for i in range(n)] + [(0, -face * r * .3, 0)]
    f = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)] + [(1 + i, 1 + (i + 1) % n, 1 + n + i) for i in range(n)] + [(1 + n + i, 1 + (i + 1) % n, 1 + n + (i + 1) % n) for i in range(n)] + [(1 + n + i, 1 + n + (i + 1) % n, 2 * n + 1) for i in range(n)]
    if face > 0: f = [q[::-1] for q in f]
    return mesh([(a + loc[0], b + loc[1], c + loc[2]) for a, b, c in v], f, m)

def ring(R0, r, loc, m, rot=(math.pi / 2, 0, 0), a=56, b=10):
    return round_ring(R0, r, a, b, loc, rot, mat(m).m)

def grip(L, r, m, top, wraps=13, lob=.10, wire=None):
    P = [(r * (1 + .16 * math.sin(math.pi * i / (wraps * 6))) * (1 - lob * abs(math.sin(i / 6 * math.pi)) ** 5), top + i / (wraps * 6) * L) for i in range(wraps * 6 + 1)]; o = [lathe([(0, top)] + P + [(0, top + L)], (0, 0, 0), mat(m), 24)]
    if wire:
        for s_ in (0, math.pi): o.append(tube([(math.cos(a) * r * 1.13, math.sin(a) * r * 1.13, top + L * .03 + L * .94 * i / 90) for i in range(91) for a in (i / 90 * math.tau * 4 + s_,)], .0013, mat(wire), res=1))
    return o
def cuff(z, r, m, h=.010): return lathe([(0, 0), (r * .8, 0), (r, h * .25), (r, h * .75), (r * .8, h), (0, h)], (0, 0, z), mat(m), 28)

def found():
    pr = lambda t: (1 - .22 * t) * min(1, ((1 - t) / .13)) ** .8
    o = [blade(.036, .95, .0066, pr, .0022, m="iron")]
    for sd in (-1, 1): o.append(horn([(0, 0), (sd * .05, -.002), (sd * .095, -.008), (sd * .128, -.020)], [.0125, .0095, .0085, .0125], "iron", .95)); o.append(ring(.0115, .003, (sd * .122, 0, -.018), "steel", (0, math.pi / 2, 0), 20, 6))
    o += [prism([(-.026, -.020), (0, -.036), (.026, -.020), (.022, .018), (-.022, .018)], .034, (0, 0, 0), mat("iron"), .004, 2)] + grip(.17, .0150, "leather", .018, 11, .16) + [cuff(.016, .019, "steel"), cuff(.186, .019, "steel"), lathe([(0, -.026), (.016, -.022), (.029, -.004), (.029, .006), (.016, .024), (0, .028)], (0, 0, .216), mat("iron"), 8, False)]
    for q in (-1, 1): o.append(prism([(0, -.013), (.009, 0), (0, .013), (-.009, 0)], .004, (0, q * .018, -.004), mat("steel"), .001, 1))
    return o

def forged():
    pr = lambda t: (.90 + .16 * math.exp(-((t - .03) / .03) ** 2) - .26 * t + .07 * math.sin(t * 5.4)) * min(1, ((1 - t) / .17)) ** .75
    o = [blade(.045, .95, .0082, pr, .0032)] + grip(.18, .0155, "leather", .034, 12, .12, "steel") + [cuff(.028, .021, "steel"), cuff(.212, .021, "steel")]
    for sd in (-1, 1):  # guard: two hooked arms that turn like the Blader mark
        o.append(horn([(0, .002), (sd * .05, .006), (sd * .105, -.004), (sd * .150, -.036), (sd * .160, -.072)], [.019, .013, .013, .009, .0012], "steel", .8)); o.append(quill((sd * .018, -.016), 0 if sd > 0 else math.pi, .115, .010, -.55 * sd, 0, "iron", .012)); o.append(quill((sd * .030, .012), (.35 if sd > 0 else math.pi - .35), .085, .009, .5 * sd, 0, "steel", .009))
    for q in (-1, 1): o += W.glyph("vortex", .066, (0, q * .019, -.004), mat("steel"), .010) + [ring(.037, .0036, (0, q * .018, -.004), "gold")]
    o.append(prism([(math.cos(a) * .036, -.004 + math.sin(a) * .036) for a in (i / 32 * math.tau for i in range(32))], .030, (0, 0, 0), mat("iron"), .003, 2)); o += [prism([(-.018, -.034), (0, -.086), (.018, -.034)], .021, (0, 0, 0), mat("steel"), .003, 2)]
    o += [lathe([(0, -.030), (.014, -.026), (.027, -.008), (.027, .008), (.014, .026), (0, .040)], (0, 0, .250), mat("steel"), 6, False), ring(.0275, .0022, (0, 0, .250), "gold", (0, 0, 0), 32, 6)]; return o

def wing(sd, y0):
    o = []; A = lambda a: a if sd > 0 else math.pi - a
    for k in range(7):  # long feathers: green enamel with a gold edge
        a = -.10 + k * .165; L = .335 - k * .030; p = (sd * (.020 + .004 * k), -.010 + .0065 * k); y = -y0 * (.004 + .0022 * k)
        o.append(quill(p, A(a), L, .0215 - k * .0010, .34 * sd, y, "gold", .0034)); o.append(quill((p[0] + sd * .012, p[1] + .0008), A(a + .004), L * .90, .0150 - k * .0007, .34 * sd, y, "enamel", .0072))
    for k in range(5):  # short feathers on top
        a = -.02 + k * .22; o.append(quill((sd * .016, -.006 + .006 * k), A(a), .165 - k * .017, .0150, .42 * sd, -y0 * (.020 - .001 * k), "gold", .0056))
    return o
def ridden():
    pr = lambda t: (.72 + .30 * min(1, max(0, (t - .05) / .06)) + .36 * math.sin(math.pi * min(1, t * 1.10)) ** 1.5 - .10 * t) * min(1, ((1 - t) / .26)) ** .78
    o = [blade(.052, .95, .0092, pr, .0034)] + grip(.19, .0155, "leather", .044, 14, .12, "gold") + [cuff(.036, .022, "gold", .012), cuff(.226, .022, "gold", .010)]
    for sd in (-1, 1):
        for y0 in (1, -1): o += wing(sd, y0)
        o.append(horn([(sd * .012, -.022), (sd * .09, -.040), (sd * .20, -.028), (sd * .30, .020), (sd * .362, .078)], [.013, .0115, .0095, .0065, .0008], "gold", .85))
    # the four point star of the Blade Rider, on both faces
    for q in (-1, 1):
        for k in range(4):
            a = k * math.pi / 2 + math.pi / 4; L = .082; o.append(quill((math.cos(a) * .012, math.sin(a) * .012), a, L, .0155, 0, q * .028, "blade", .011, .45)); o.append(quill((math.cos(a) * .016, math.sin(a) * .016), a, L * .66, .0085, 0, q * .033, "enamel", .010, .45))
        o += [ring(.0255, .0052, (0, q * .034, 0), "gold"), gem(.0205, (0, q * .034, 0), face=q)]
    o.append(prism([(math.cos(a) * .043, math.sin(a) * .043) for a in (i / 8 * math.tau + math.pi / 8 for i in range(8))], .056, (0, 0, 0), mat("gold"), .008, 3))
    o += [prism([(-.020, -.036), (0, -.150), (.020, -.036)], .0235, (0, 0, 0), mat("gold"), .003, 2), prism([(-.010, -.040), (0, -.118), (.010, -.040)], .0280, (0, 0, 0), mat("enamel"), .003, 2)]
    o += [lathe([(0, -.012), (.018, -.010), (.026, .004), (.020, .016), (.010, .026), (.006, .052), (0, .064)], (0, 0, .250), mat("gold"), 8, False)] + [gem(.0125, (0, q * .021, .254), face=q) for q in (-1, 1)]
    for sd in (-1, 1): o.append(quill((sd * .014, .250), math.pi / 2 - sd * .75, .050, .008, sd * .9, 0, "gold", .007))
    return o

def crowned():
    pr = lambda t: (.98 + .20 * math.exp(-((t - .02) / .03) ** 2) - .20 * t) * min(1, ((1 - t) / .20)) ** .72
    o = [blade(.050, .95, .0098, pr, .0038)] + grip(.200, .0165, "green", .050, 15, .10, "gold") + [cuff(z, .0235, "gold", .011) for z in (.040, .144, .246)]
    for sd in (-1, 1):
        o.append(horn([(0, .004), (sd * .055, .004), (sd * .115, -.002), (sd * .172, -.018), (sd * .212, -.044)], [.026, .0165, .0135, .0150, .0095], "gold", .80))
        for z0, z1 in ((.030, -.002), (-.030, -.040)): o.append(horn([(sd * .020, z0), (sd * .070, z0 * .75), (sd * .125, (z0 + z1) * .5 - .004), (sd * .160, z1)], [.0085, .0060, .0050, .0010], "gold", .9))
        # finials: a lily with an emerald
        o += [quill((sd * .204, -.036), (-.62 if sd > 0 else math.pi + .62), .066, .0125, 0, 0, "gold", .012, .55), quill((sd * .206, -.034), (.35 if sd > 0 else math.pi - .35), .046, .0085, sd * 1.0, 0, "gold", .009, .55), quill((sd * .200, -.044), (-1.55 if sd > 0 else math.pi + 1.55), .046, .0085, -sd * 1.0, 0, "gold", .009, .55)]
        for q in (-1, 1): o += [gem(.0095, (sd * .206, q * .0075, -.041), face=q), ring(.0098, .0020, (sd * .206, q * .0080, -.041), "gold", a=24, b=6), gem(.0062, (sd * .115, q * .0100, -.002), face=q, sx=1.4), gem(.0045, (sd * .072, q * .0125, .003), face=q)]
        for x, r in ((.050, .0205), (.142, .0165)): o.append(ring(r, .0024, (sd * x, 0, .004 if x < .1 else -.010), "gold", (0, math.pi / 2, 0), 28, 6))
    for q in (-1, 1):  # sunburst round a large emerald
        o += [quill((math.cos(a) * .026, math.sin(a) * .026), a, .050 if k % 2 == 0 else .032, .0062, 0, q * .023, "gold", .007, .5) for k, a in ((k, k / 16 * math.tau + math.pi / 2) for k in range(16))]
        o += [gem(.0245, (0, q * .030, 0), face=q, sx=.86, sz=1.08, n=8), ring(.0262, .0046, (0, q * .029, 0), "gold")] + [lathe([(0, -.0032), (.0032, 0), (0, .0032)], (math.cos(k / 16 * math.tau) * .0335, q * .030, math.sin(k / 16 * math.tau) * .0335), mat("blade"), 8) for k in range(16)]
        # gold growing down the blade
        o += [quill((0, -.034), -math.pi / 2, .175, .0125, 0, q * .0088, "gold", .0040, .5), quill((0, -.050), -math.pi / 2, .110, .0055, 0, q * .0122, "enamel", .0036, .5)] + [quill((sd * .010, -.036), -math.pi / 2 + sd * .22, .115, .0085, -sd * .34, q * .0078, "gold", .0036, .5) for sd in (-1, 1)]
    o.append(prism([(math.cos(a) * .040, math.sin(a) * .040) for a in (i / 40 * math.tau for i in range(40))], .050, (0, 0, 0), mat("gold"), .006, 3))
    # the pommel is a crown
    Z = .266; o += [lathe([(0, -.010), (.014, -.008), (.021, .002), (.029, .008), (.029, .021), (.026, .024), (0, .024)], (0, 0, Z), mat("gold"), 40), lathe([(0, .020), (.024, .022), (.021, .040), (.011, .052), (0, .055)], (0, 0, Z), mat("enamel"), 24)] + [ring(.0295, .0020, (0, 0, Z + z), "gold", (0, 0, 0), 40, 6) for z in (.009, .021)]
    for k in range(8):
        a = k / 8 * math.tau; q = quill((0, 0), math.pi / 2, .040 if k % 2 == 0 else .028, .0085, 0, 0, "gold", .0045, .5); q.rotation_euler = (0, 0, a + math.pi / 2); q.location = (math.cos(a) * .0285, math.sin(a) * .0285, Z + .020); o.append(q); o.append(lathe([(0, -.0046), (.0046, 0), (0, .0046)], (math.cos(a) * .0285, math.sin(a) * .0285, Z + (.062 if k % 2 == 0 else .050)), mat("blade"), 10)); g = gem(.0052, (0, 0, 0), sx=.8, sz=1.1); g.rotation_euler = (0, 0, a + math.pi / 2); g.location = (math.cos(a) * .0290, math.sin(a) * .0290, Z + .0148); o.append(g)
    o.append(lathe([(0, 0), (.0065, .004), (.0065, .009), (0, .014)], (0, 0, Z + .053), mat("gold"), 16)); return o

# ── The rider ─────────────────────────────────────────────────────────────
def limb(a, b, r0, r1, n=6):
    a, b = Vector(a), Vector(b); o = []
    for i in range(n + 1): t = i / n; o.append(round_ball('uv', 20, r0 * (1 - t) + r1 * t, a.lerp(b, t)))
    return o
def ball(r, loc, sc=(1, 1, 1), rot=(0, 0, 0)):
    return round_ball('uv', 24, r, loc, rot, sc)
def fuse(objs, m, vox=.012, tris=6000, it=8):
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    r = o.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = vox; s_ = o.modifiers.new("s", "SMOOTH"); s_.iterations = it; s_.factor = .5; dg = bpy.context.evaluated_depsgraph_get(); n = len(o.evaluated_get(dg).data.polygons) * 2; d = o.modifiers.new("d", "DECIMATE"); d.ratio = min(1, tris / max(1, n)); o.data.materials.clear(); o.data.materials.append(mat(m).m); [setattr(p, "use_smooth", True) for p in o.data.polygons]; return o
def plate(a, b, r, m, prof=((0, .9), (.15, 1.12), (.5, 1.05), (.85, 1.0), (1, .85)), seg=14, wrap=1.0, face=0):
    """Armour wrapped round a limb from a to b."""
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); q = d.to_track_quat("Z", "Y"); L = (b - a).length; o = lathe([(r * k, t * L) for t, k in prof], (0, 0, 0), mat(m), seg); o.location = a; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = q; so = o.modifiers.new("s", "SOLIDIFY"); so.thickness = .012; return o
def cape(nu=96, nv=64, L=1.42, lift=1.0, m="cloak", w0=.50, w1=1.10):
    v, f, uv = [], [], []; y, z = -.115, 1.43
    for j in range(nv):
        t = j / (nv - 1); th = math.radians(8 + lift * 50 * t ** .85 - lift * 10 * math.sin(t * 5.2) * t); wd = w0 + (w1 - w0) * t ** .8; A = .010 + .062 * t ** 1.1
        for i in range(nu):
            u = i / (nu - 1); s_ = 2 * u - 1; fold = A * (math.sin(u * 27 + 1.2 * math.sin(t * 3.1 + 1)) + .42 * math.sin(u * 55 + 2 + t * 2)) + .03 * t * math.sin(t * 9 + u * 4); wrap = .15 * s_ * s_ * (1 - t) ** 1.2; hem = .035 * math.sin(u * 11 + 1) * t ** 4
            v.append((s_ * wd * .5 * (1 - .05 * math.sin(t * 6)), y + wrap - fold * math.cos(th) - hem * math.sin(th), z - fold * math.sin(th) * .9 - .05 * s_ * s_ * (1 - t) - hem * math.cos(th))); uv.append((u, 1 - t))
        ds = L / (nv - 1); y -= math.sin(th) * ds; z -= math.cos(th) * ds
    for j in range(nv - 1):
        for i in range(nu - 1): q = j * nu + i; f.append((q, q + 1, q + nu + 1, q + nu))
    o = mesh(v, f, m, True, m); lay = o.data.uv_layers.new(name="uv")
    for lp in o.data.loops: lay.data[lp.index].uv = uv[lp.vertex_index]
    return o
def borrowed(blend, names, tris):
    with bpy.data.libraries.load(blend) as (src, dst): dst.objects = [n for n in names]
    L = []
    for o in dst.objects:
        k = o.name.split(".")[0]; bpy.context.collection.objects.link(o); o.data.materials.clear(); o.data.materials.append(mat(k).m)
        for md in list(o.modifiers):
            if md.type in ("SUBSURF", "SOLIDIFY"): o.modifiers.remove(md)
        d = o.modifiers.new("d", "DECIMATE"); d.ratio = min(1, tris[k] / (len(o.data.polygons) * 2)); L.append(o)
    return L
def rider(blend, low=False):
    """Standing on the blade: knees bent, weight forward, cape in the wind. Faces +y."""
    K = .25 if low else 1; hipz = .87; F, B = Vector((.035, .40, .09)), Vector((-.045, -.36, .09)); kf, kb = Vector((.135, .43, .52)), Vector((-.165, -.13, .47)); hf, hb = Vector((.085, .03, hipz)), Vector((-.085, -.03, hipz)); up = Vector((.0, .13, 1.40)); sf, sb = Vector((.205, .125, 1.385)), Vector((-.205, .095, 1.385)); ef, eb = Vector((.375, .20, 1.17)), Vector((-.41, -.03, 1.20)); wf, wb = Vector((.40, .43, 1.09)), Vector((-.56, -.22, 1.07))
    S = limb(hf, kf, .098, .066) + limb(kf, F, .066, .046) + limb(hb, kb, .098, .066) + limb(kb, B, .066, .046) + [ball(.158, (0, .0, hipz + .02), (1.05, .78, .8))] + limb((0, .01, hipz + .06), up, .140, .165) + limb(sf, ef, .066, .048) + limb(ef, wf, .048, .036) + limb(sb, eb, .066, .048) + limb(eb, wb, .048, .036) + [ball(.044, wf + Vector((0, .05, 0)), (1, 1.4, .8)), ball(.044, wb + Vector((-.03, -.04, 0)), (1.2, 1.2, .8)), ball(.075, (0, .15, 1.53), (1, 1, 1.3))]
    for c, yaw in ((F, .55), (B, -.75)): S += [ball(.062, c + Vector((0, 0, -.03)), (.9, 1, 1)), ball(.055, c + Vector((math.sin(yaw) * .11, math.cos(yaw) * .11, -.052)), (.92, 1.5, .62), (0, 0, -yaw))]
    O = [fuse(S, "suit", .016 if low else .011, int(9000 * K), 5)]
    sg = 8 if low else 18; P = lambda a, b, t0, t1: (a.lerp(b, t0), a.lerp(b, t1))
    for a, b, t0, t1, r in ((kf, F, .16, .90, .070), (kb, B, .16, .90, .070), (hf, kf, .30, .80, .098), (hb, kb, .30, .80, .098), (ef, wf, .12, .94, .054), (eb, wb, .12, .94, .054)): O.append(plate(*P(a, b, t0, t1), r, "gold" if r in (.070, .054) else "enamel", seg=sg))
    for k in (kf, kb): O.append(ball(.060, k + Vector((0, .035, .0)), (1, .75, 1.15))); O[-1].data.materials.append(mat("gold").m); [setattr(p, "use_smooth", True) for p in O[-1].data.polygons]
    O.append(lathe([(.150, 0), (.166, .012), (.166, .050), (.150, .062)], (0, .005, hipz + .06), mat("gold"), 28)); O[-1].scale = (1.03, .80, 1)
    for q in range(-3, 4): a = -math.pi / 2 + q * .42; t = prism([(-.058, 0), (.058, 0), (.066, -.17), (0, -.215), (-.066, -.17)], .010, (0, 0, 0), mat("enamel"), .003, 1); t.matrix_world = Matrix.Translation((math.cos(a) * .168, .005 + math.sin(a) * .134, hipz + .07)) @ Matrix.Rotation(a + math.pi / 2, 4, 'Z') @ Matrix.Rotation(-.22, 4, 'X') @ Matrix.Rotation(math.pi / 2, 4, 'X'); O.append(t)
    up_ = borrowed(blend, ["hood", "mantle"], dict(hood=int(6500 * K), mantle=int(5200 * K))); e = bpy.data.objects.new("lean", None); bpy.context.collection.objects.link(e); cp = cape(96 if not low else 40, 64 if not low else 20)
    for o in up_ + [cp]: o.parent = e
    e.rotation_euler = (-.13, 0, .10); e.location = (0, -.070, -.012); bpy.context.view_layer.update(); return O + up_ + [cp]
def knight(blend, m="marble"):
    """A stone guard: hooded, cloaked, both hands on a sword that stands before it. Faces +y."""
    L = borrowed(blend, ["cloak", "hood", "mantle"], dict(cloak=16000, hood=6000, mantle=5000))
    for o in L: q = o.modifiers.new("t", "SOLIDIFY"); q.thickness = .046; q.offset = 0
    O = [fuse(L, m, .016, 9500, 5)]  # thick stone cloth, closed on every side
    O.append(lathe([(.33, 0), (.34, .03), (.27, .5), (.21, .95), (.19, 1.2), (.17, 1.42), (0, 1.46)], (0, 0, .06), mat(m), 20)); O.append(ball(.095, (0, .02, 1.64), (.9, 1, 1.2)))
    for sd in (-1, 1): A = [Vector((sd * .19, .02, 1.36)), Vector((sd * .27, .17, 1.10)), Vector((sd * .05, .335, 1.115))]; S = limb(A[0], A[1], .070, .055, 4) + limb(A[1], A[2], .055, .042, 4) + [ball(.050, (sd * .015, .345, 1.13), (1.1, 1, .9))]; O.append(fuse(S, m, .016, 900, 4))
    pr = lambda t: (1 - .25 * t) * min(1, ((1 - t) / .16)) ** .8; sw = [blade(.052, .98, .016, pr, .005, 14, m), prism([(-.20, -.014), (-.21, .006), (-.16, .018), (.16, .018), (.21, .006), (.20, -.014)], .040, (0, 0, 0), mat(m), .006, 1), lathe([(.018, 0), (.022, .08), (.018, .16), (0, .16)], (0, 0, .01), mat(m), 10), lathe([(0, -.03), (.034, 0), (0, .034)], (0, 0, .19), mat(m), 10)]
    for o in sw: o.location = o.location + Vector((0, .36, .99))
    O += sw
    for o in O:
        o.data.materials.clear(); o.data.materials.append(mat(m).m)
    return O
