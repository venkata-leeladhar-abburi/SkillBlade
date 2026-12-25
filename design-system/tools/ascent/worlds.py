"""The three rank worlds. blender -b -P worlds.py -- <world> <shot> <figure.blend> <glb dir> <out.png> <w> <h> <spp>
world: forge | gate | court     shot: wide (backdrop, no figure) | portrait (figure from behind)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
R = random.Random(11)

# ── materials ─────────────────────────────────────────────
def stone(name, a, b, scale=2.2, rough=(.45, .95), bump=.5, wet=0.0, moss=None, info=True):
    m = M(name); co = m.co("Object")
    if info:
        rnd = m.n("ObjectInfo", "Random"); off = m.n("CombineXYZ", 0, None, X=m.math("MULTIPLY", rnd, 40.0), Y=m.math("MULTIPLY", rnd, 17.0)); co = m.n("VectorMath", 0, {"operation": "ADD"}, i0=co, i1=off)
    big = m.noise(scale * .7, 10, .62, .4, co); fine = m.noise(scale * 9, 10, .7, 0, co); pits = m.n("TexVoronoi", 0, None, Vector=co, Scale=scale * 7)
    crack = m.n("TexVoronoi", 0, {"feature": "DISTANCE_TO_EDGE"}, Vector=m.n("VectorMath", 0, {"operation": "ADD"}, i0=co, i1=m.n("TexNoise", 1, None, Vector=co, Scale=scale * 2.5, Detail=6)), Scale=scale * .8)
    ck = m.rng(crack, 0, .018, 0, 1); f = m.rng(m.math("ADD", big, m.math("MULTIPLY", fine, .35)), .45, .9, 0, 1)
    c = m.mix(f, a, b)
    if info: c = m.mix(m.rng(m.n("ObjectInfo", "Random"), 0, 1, 0, .35), c, tuple(x * .55 for x in a[:3]) + (1,))
    c = m.mix(m.rng(ck, 0, 1, .55, 0), c, (.01, .01, .01, 1)); ao = m.n("AmbientOcclusion", 1, None, Distance=.25); c = m.mix(m.rng(ao, .2, .8, .7, 0), c, tuple(x * .25 for x in a[:3]) + (1,))
    e = m.edge(.02, .5, .6); c = m.mix(m.math("MULTIPLY", e, .3), c, tuple(min(1, x * 1.9) for x in b[:3]) + (1,))
    r = m.rng(fine, .25, .75, rough[0], rough[1])
    if moss:
        up = m.n("SeparateXYZ", 2, None, i0=m.n("NewGeometry", "Normal")); mk = m.math("MULTIPLY", m.rng(up, .1, .8, 0, 1), m.rng(m.noise(scale * 1.6, 8, .7, 0, co), .42, .56, 0, 1), True)
        c = m.mix(mk, c, m.mix(fine, moss, tuple(x * 2.4 for x in moss[:3]) + (1,))); r = m.math("ADD", r, m.math("MULTIPLY", mk, .4), True)
    if wet:
        w = m.rng(m.noise(.9, 5, .55, .3, m.co("Object") if not info else m.n("NewGeometry", "Position")), .42, .6, 0, 1); w = m.math("MULTIPLY", w, wet); r = m.mix(w, r, (.06, .06, .06, 1)); r = m.n("RGBToBW", 0, None, i0=r); c = m.mix(m.math("MULTIPLY", w, .45), c, (.004, .004, .004, 1))
    m.set(color=c, rough=r); h = m.math("ADD", m.math("ADD", m.math("MULTIPLY", big, .8), m.math("MULTIPLY", fine, .35)), m.math("ADD", m.math("MULTIPLY", ck, .25), m.math("MULTIPLY", pits, .1)))
    m.bump(h, bump, .05); return m

def marble(name="marble", rough=.08, scale=1.1, vein=(.42, .40, .37, 1), base=(.86, .85, .82, 1), info=False):
    m = M(name); co = m.co("Object") if not info else m.n("NewGeometry", "Position")
    warp = m.n("TexNoise", 1, None, Vector=co, Scale=scale, Detail=8, Roughness=.62); p = m.n("VectorMath", 0, {"operation": "ADD"}, i0=co, i1=warp)
    v1 = m.math("ABSOLUTE", m.math("SUBTRACT", m.noise(scale * 1.1, 10, .55, .3, p), .5)); v2 = m.math("ABSOLUTE", m.math("SUBTRACT", m.noise(scale * 2.7, 8, .6, .2, p), .5))
    a = m.rng(v1, 0, .045, 1, 0); b = m.rng(v2, 0, .02, .45, 0); cloud = m.noise(scale * .8, 6, .6, 0, co)
    c = m.mix(m.rng(cloud, .35, .7, 0, .35), base, (.70, .69, .66, 1)); c = m.mix(m.math("MULTIPLY", a, m.rng(cloud, .4, .65, .1, .85)), c, vein); c = m.mix(b, c, (.72, .55, .28, 1))
    m.set(color=c, rough=m.rng(m.noise(9, 6), .3, .7, rough, rough + .14), sss=.06, coat=.25, coatr=.05); return m

def lacquer(name, col, chip=(.23, .13, .06, 1), axis=2):
    m = M(name); sc = [9, 9, 9]; sc[axis] = .7; grain = m.n("TexNoise", 0, None, Vector=m.scaled(tuple(sc)), Scale=5, Detail=9, Roughness=.65); wear = m.noise(3.2, 12, .74, .5); chips = m.math("MULTIPLY", m.rng(wear, .6, .635, 0, 1), m.rng(grain, .35, .6, .3, 1), True)
    e = m.edge(.03, .505, .56); chips = m.math("MAXIMUM", chips, m.math("MULTIPLY", e, m.rng(m.noise(14, 6), .4, .6, 0, 1), True))
    wood = m.mix(grain, chip, tuple(x * .35 for x in chip[:3]) + (1,)); paint = m.mix(m.rng(m.noise(1.5, 8), .3, .75, 0, .7), col, tuple(x * .4 for x in col[:3]) + (1,))
    m.set(color=m.mix(chips, paint, wood), rough=m.n("RGBToBW", 0, None, i0=m.mix(chips, m.rng(m.noise(6, 8), .3, .7, .16, .42), (.85, .85, .85, 1))), coat=.0); m.bump(m.math("ADD", m.math("MULTIPLY", grain, .35), m.math("MULTIPLY", m.math("SUBTRACT", 1.0, chips), .8)), .35, .02); return m

def fire_volume(name="fire", strength=26):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); h = M.__new__(M); h.m, h.nt, h.b = m, nt, None
    co = h.co("Generated"); x = h.n("SeparateXYZ", 0, None, i0=co); y = h.n("SeparateXYZ", 1, None, i0=co); z = h.n("SeparateXYZ", 2, None, i0=co)
    ob = h.co("Object"); st = h.n("Mapping", 0, None, Vector=ob, Scale=(1, 1, .42)); wob = h.n("TexNoise", 0, None, Vector=st, Scale=7, Detail=5, Roughness=.55, Distortion=1.2)
    dx = h.math("SUBTRACT", x, .5); dy = h.math("SUBTRACT", y, .5); d = h.math("SQRT", h.math("ADD", h.math("MULTIPLY", dx, dx), h.math("MULTIPLY", dy, dy)))
    d = h.math("ADD", d, h.math("MULTIPLY", h.math("SUBTRACT", wob, .5), h.rng(z, 0, 1, .18, .85))); rad = h.rng(z, 0, 1, .40, .02); f = h.math("SUBTRACT", rad, d); f = h.rng(f, 0, .22, 0, 1); f = h.math("MULTIPLY", f, h.rng(z, .0, .08, 0, 1))
    c = h.ramp(f, [(0, (1, .09, .005, 1)), (.45, (1, .26, .03, 1)), (1, (1, .62, .22, 1))]); e = nt.nodes.new("ShaderNodeEmission"); nt.links.new(c, e.inputs[0]); nt.links.new(h.math("MULTIPLY", h.math("POWER", f, 1.6), strength), e.inputs[1])
    o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(e.outputs[0], o.inputs["Volume"]); return m
def flame(loc, w, h, s=26):
    o = box((w, w, h), (loc[0], loc[1], loc[2] + h / 2), None, 0); o.data.materials.append(fire_volume(f"fire{loc}", s / w * .5)); o.visible_shadow = False; return o

def card(loc, size, rot, color, strength, noise_scale=1.2, soft=(.25, .5), cut=(.45, .75), seed=0.0, falloff="edge"):
    """Soft cloud or light sheet: transparent emission plane with noisy, feathered density."""
    m = bpy.data.materials.new("card"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); h = M.__new__(M); h.m, h.nt, h.b = m, nt, None
    g = h.co("Generated"); x, y = h.n("SeparateXYZ", 0, None, i0=g), h.n("SeparateXYZ", 1, None, i0=g); ob = h.n("Mapping", 0, None, Vector=h.co("Object"), Location=(seed * 7.1, seed * 3.3, seed))
    n = h.noise(noise_scale, 9, .58, .25, ob); ex = h.math("MULTIPLY", h.rng(x, 0, soft[0], 0, 1), h.rng(x, 1, 1 - soft[0], 0, 1)); ey = h.math("MULTIPLY", h.rng(y, 0, soft[1], 0, 1), h.rng(y, 1, 1 - soft[1], 0, 1))
    k = h.math("MULTIPLY", h.math("MULTIPLY", ex, ey), h.rng(n, cut[0], cut[1], 0, 1), True); k = h.math("POWER", k, 1.3)
    e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = color; e.inputs[1].default_value = strength; t = nt.nodes.new("ShaderNodeBsdfTransparent"); mx = nt.nodes.new("ShaderNodeMixShader" if falloff == "edge" else "ShaderNodeAddShader")
    if falloff == "edge": nt.links.new(k, mx.inputs[0]); nt.links.new(t.outputs[0], mx.inputs[1]); nt.links.new(e.outputs[0], mx.inputs[2])
    else: nt.links.new(h.math("MULTIPLY", k, strength), e.inputs[1]); nt.links.new(t.outputs[0], mx.inputs[0]); nt.links.new(e.outputs[0], mx.inputs[1])
    o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(mx.outputs[0], o.inputs[0])
    me = bpy.data.meshes.new("card"); a, b = size[0] / 2, size[1] / 2; me.from_pydata([(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0)], [], [(0, 1, 2, 3)]); ob = link(me, "card", None, loc); me.materials.append(m); ob.rotation_euler = rot
    ob.visible_shadow = ob.visible_diffuse = False; return ob

def haze(color, start, depth, amount=1.0, glow=.25, keep=()):
    """Aerial perspective: every surface fades to the air colour with distance from the camera. Then a soft glow."""
    if depth:
        for m in bpy.data.materials:
            if not m.use_nodes or m.name.startswith(("card", "fire", "glow")): continue
            nt = m.node_tree; out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
            if not out or not out.inputs[0].is_linked: continue
            src = out.inputs[0].links[0].from_socket; h = M.__new__(M); h.m, h.nt, h.b = m, nt, None
            f = h.math("MULTIPLY", h.math("POWER", h.rng(h.n("CameraData", 2), start, start + depth, 0, 1), .75), amount); e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = color; mx = nt.nodes.new("ShaderNodeMixShader")
            nt.links.new(f, mx.inputs[0]); nt.links.new(src, mx.inputs[1]); nt.links.new(e.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])
    s = bpy.context.scene; s.use_nodes = True; nt = s.node_tree; nt.nodes.clear(); rl = nt.nodes.new("CompositorNodeRLayers"); gl = nt.nodes.new("CompositorNodeGlare")
    try: gl.glare_type = "BLOOM"
    except Exception: gl.glare_type = "FOG_GLOW"
    for k, v in (("Threshold", 1.4), ("Strength", glow), ("Size", .55)):
        if k in gl.inputs: gl.inputs[k].default_value = v
    c = nt.nodes.new("CompositorNodeComposite"); nt.links.new(rl.outputs[0], gl.inputs[0]); nt.links.new(gl.outputs[0], c.inputs[0])

# ── props ─────────────────────────────────────────────────
def relic(glb, i, loc, k=1, rz=0, keep=None):
    import importlib; sys.argv = sys.argv[:sys.argv.index("--") + 1] + [glb, "", "10", "1", ""]; rel = importlib.import_module("relics")
    before = set(bpy.data.objects); mats = set(bpy.data.materials); bpy.ops.import_scene.gltf(filepath=os.path.join(glb, i + ".glb")); new = [o for o in bpy.data.objects if o not in before]
    for m in bpy.data.materials:
        if m not in mats and m.use_nodes: rel.fix(m)
    e = bpy.data.objects.new("root_" + i, None); bpy.context.collection.objects.link(e)
    for o in new:
        if o.parent is None: o.parent = e
    e.location = loc; e.scale = (k,) * 3; e.rotation_euler = (0, 0, rz); return e, new

def glyph(kind, size, loc, mat, depth=.12, rim=None):
    """The rank marks as solid forms: vortex (Blader), four-point star (Rider), sword (Elite)."""
    r = size / 2; out = []
    if kind == "vortex":
        for q in range(4):
            a0 = q * math.pi / 2; o, i = [], []
            for k in range(26):
                t = k / 25; a = a0 + t * 1.75; rad = r * (.12 + .86 * t ** .8); w = r * .23 * math.sin(math.pi * min(1, t * .93 + .07)) ** .8 * (1 - t * .45)
                o.append((math.cos(a) * rad - math.sin(a) * w * .5, math.sin(a) * rad + math.cos(a) * w * .5)); i.append((math.cos(a) * rad + math.sin(a) * w * .5, math.sin(a) * rad - math.cos(a) * w * .5))
            out.append(prism(o + i[::-1], depth, loc, mat, bevel=r * .035))
        out.append(prism([(math.cos(a / 40 * math.tau) * r * .17, math.sin(a / 40 * math.tau) * r * .17) for a in range(40)], depth * 1.25, loc, mat, bevel=r * .03))
    if kind == "star":
        p = []
        for k in range(8): a = k * math.pi / 4 + math.pi / 2; q = r * 1.05 if k % 2 == 0 else r * .33; p.append((math.cos(a) * q, math.sin(a) * q))
        # faceted star: a ridge along every arm
        me = bpy.data.meshes.new("star"); v = [(x, 0, z) for x, z in p] + [(0, -depth, 0), (0, depth, 0)]; f = [(k, (k + 1) % 8, 8) for k in range(8)] + [((k + 1) % 8, k, 9) for k in range(8)]; me.from_pydata(v, [], f); me.update(); o = link(me, "star", mat, loc, False); b = o.modifiers.new("b", "BEVEL"); b.width = size * .006; b.segments = 3; out.append(o)
    if rim: 
        bpy.ops.mesh.primitive_torus_add(major_radius=r * 1.12, minor_radius=r * .05, major_segments=128, minor_segments=20, location=loc, rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.data.materials.append(rim.m); bpy.ops.object.shade_smooth(); out.append(o)
        bpy.ops.mesh.primitive_torus_add(major_radius=r * 1.25, minor_radius=r * .022, major_segments=128, minor_segments=14, location=loc, rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.data.materials.append(rim.m); bpy.ops.object.shade_smooth(); out.append(o)
    return out

def chain(x, y, z0, z1, mat, r=.045):
    n = int((z1 - z0) / (r * 1.75)); bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=r * .26, major_segments=28, minor_segments=10); t = bpy.context.object; me = t.data; me.materials.append(mat.m); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); bpy.data.objects.remove(t)
    for i in range(n):
        o = bpy.data.objects.new("ln", me); bpy.context.collection.objects.link(o); o.location = (x + R.uniform(-.004, .004), y, z1 - i * r * 1.75); o.rotation_euler = (math.pi / 2, 0, (i % 2) * math.pi / 2 + R.uniform(-.12, .12)); o.scale = (.72, 1.12, 1)

def wall(y, x0, x1, z0, z1, mat, bw=.62, bh=.34, depth=.5, arch=None):
    """Coursed stone blocks around an optional arch opening: (cx, half width, spring height)."""
    z = z0; row = 0
    def inside(x, zz, pad=0):
        if not arch: return False
        cx, hw, sp = arch
        if zz < sp: return abs(x - cx) < hw + pad
        rr = hw * 1.5; c = rr - hw; dx = abs(x - cx) + c; return dx * dx + (zz - sp) ** 2 < (rr + pad) ** 2
    while z < z1:
        h = bh * R.uniform(.85, 1.15); x = x0 - (row % 2) * bw * .5
        while x < x1:
            w = bw * R.uniform(.75, 1.3)
            if not inside(x + w / 2, z + h / 2, .27): 
                o = box((w - .012, depth, h - .012), (x + w / 2, y + R.uniform(-.028, .028), z + h / 2), mat, .02, (R.uniform(-.008, .008), R.uniform(-.006, .006), R.uniform(-.01, .01)), 2)
            x += w
        z += h; row += 1
    if arch:
        cx, hw, sp = arch; rr = hw * 1.5; c = rr - hw; top = math.acos(c / rr); n = 9
        for sd in (-1, 1):
            zz = z0
            while zz < sp: hh = min(.36, sp - zz) if sp - zz > .12 else sp - zz; box((.3, depth + .12, hh - .012), (cx + sd * (hw + .13), y - .05, zz + hh / 2), mat, .022); zz += hh
            for k in range(n):
                a = (k + .5) / n * top; rx = -c + math.cos(a) * (rr + .13); rz = math.sin(a) * (rr + .13); box((.3, depth + .12, rr * top / n - .012), (cx + sd * rx, y - .05, sp + rz), mat, .022, (0, -a * sd, 0))
        box((.34, depth + .2, .44), (cx, y - .06, sp + math.sqrt(rr * rr - c * c) + .16), mat, .03)

def flags(x0, x1, y0, y1, mat, s=.9, z=0, jit=.012):
    y = y0; row = 0
    while y < y1:
        d = s * R.uniform(.8, 1.15); x = x0 - (row % 2) * s * .5
        while x < x1: w = s * R.uniform(.8, 1.5); box((w - .014, d - .014, .12), (x + w / 2, y + d / 2, z - .06 + R.uniform(-jit, jit)), mat, .014, (R.uniform(-.006, .006), R.uniform(-.006, .006), 0), 2); x += w
        y += d; row += 1

def rock(loc, size, mat, seed, squash=.7, sub=5):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1, location=loc); o = bpy.context.object; off = Vector((seed * 3.1, seed * 1.7, seed))
    for v in o.data.vertices:
        d = v.co.normalized(); n = noise.fractal(d * 1.1 + off, .9, 2.1, 7) * .42; cell = noise.voronoi(d * 2.2 + off)[0][0]; k = 1 + n + cell * .22; v.co = Vector((d.x * k, d.y * k, d.z * k * squash)) * size
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(mat.m); return o

def terrain(x0, x1, y0, y1, nx, ny, fn, mat, name="terrain"):
    v = [(x0 + (x1 - x0) * i / (nx - 1), y0 + (y1 - y0) * j / (ny - 1)) for j in range(ny) for i in range(nx)]; v = [(x, y, fn(x, y)) for x, y in v]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]); me.update(); return link(me, name, mat)

def ridge(x, y, seed, scale, amp, sharp=1.0):
    p = Vector((x / scale + seed, y / scale + seed * .7, seed)); a = noise.ridged_multi_fractal(p, .95, 2.05, 8, 1.0, 2.0) if sharp else noise.fractal(p, 1, 2, 8); return a * amp

def pine(mat_n, mat_t, h=4.0, seed=1, whorls=26, dens=1.0):
    rn = random.Random(seed); v, f = [], []; 
    for w in range(whorls):
        t = w / whorls; z = h * (.12 + .86 * t); L = h * .3 * (1 - t) ** .8 + .1; nb = max(4, int(9 * (1 - t * .5)))
        for b in range(nb):
            a = b / nb * math.tau + w * 1.1 + rn.uniform(-.25, .25); l = L * rn.uniform(.75, 1.12); dr = rn.uniform(.18, .42); seg = int(16 * dens * (1 - t * .5)) + 4
            for s in range(seg):
                u = (s + rn.random()) / seg; px, py, pz = math.cos(a) * l * u, math.sin(a) * l * u, z - l * dr * u + l * .16 * u * u
                for sd in (-1, 1, 0):
                    for q in range(2):
                        an = a + sd * rn.uniform(.5, 1.0); ln = l * .24 * (1.12 - u) * rn.uniform(.7, 1.3) + .04; wd = .012 + ln * .07; ex, ey, ez = px + math.cos(an) * ln, py + math.sin(an) * ln, pz - ln * rn.uniform(.05, .45)
                        k = len(v); v += [(px - math.sin(an) * wd, py + math.cos(an) * wd, pz), (px + math.sin(an) * wd, py - math.cos(an) * wd, pz), (ex, ey, ez)]; f.append((k, k + 1, k + 2))
    me = bpy.data.meshes.new("pine"); me.from_pydata(v, [], f); me.update(); me.materials.append(mat_n.m); return me

# ── worlds ────────────────────────────────────────────────
def forge(glb, shot):
    """Blader: the forge at the foot of the mountain. Basalt, black steel, fire."""
    world((.010, .013, .018, 1), 1); st = stone("basalt", (.022, .023, .025, 1), (.075, .076, .08, 1), 2.0, (.42, .85), .55); fl = stone("floor", (.018, .019, .021, 1), (.06, .06, .062, 1), 1.6, (.3, .7), .35, wet=.9)
    iron = metal("iron", (.30, .31, .33, 1), .34, .8, 5, (.03, .014, .006, 1)); steel = metal("steel", F_STEEL, .2, .5, 4, (.03, .02, .015, 1)); brass = metal("brass", F_GOLD, .24, .8, 6)
    wall(8.2, -17 if shot == "wide" else -7, 10 if shot == "wide" else 7, 0, 11.5 if shot == "wide" else 7.6, st, arch=(0, 1.55, 1.9)); flags(-17 if shot == "wide" else -7, 10, -6, 8, fl)
    # furnace behind the arch
    box((4.4, .3, 6), (0, 10.4, 3), stone("soot", (.01, .009, .008, 1), (.03, .025, .02, 1), 3), .02); box((.3, 2.4, 6), (-1.9, 9.4, 3), st, .02); box((.3, 2.4, 6), (1.9, 9.4, 3), st, .02)
    coal = M("coal"); n = coal.noise(5, 8, .7); coal.set(color=(.01, .008, .007, 1), rough=.9, emit=coal.ramp(n, [(.42, (0, 0, 0, 1)), (.55, (1, .10, .01, 1)), (.74, (1, .34, .06, 1))]), es=5)
    for k in range(110): rock((R.uniform(-1.5, 1.5), R.uniform(8.6, 10), .62 + R.uniform(0, .26)), R.uniform(.09, .2), coal, k, .8, 2)
    box((3.1, .34, .62), (0, 8.2, .31), st, .03)
    for k in range(11): box((.05, .05, 2.4), (-1.35 + k * .27, 8.28, 1.6), iron, .008) if k in (0, 10) else None
    for x, h in ((-.7, 1.7), (0, 2.4), (.75, 1.9)): flame((x, 9.3, .7), 1.15, h, 9)
    point((0, 8.7, 1.5), 620, (1, .36, .10), .5); point((0, 6.9, .8), 60, (1, .34, .09), .4)
    # the Blader mark in black steel over the arch
    glyph("vortex", 1.5, (0, 7.72, 5.15), steel, .2, iron)
    # side piers with braziers and chains
    if shot == "wide":
        for x in (-8.2, -12.6): box((.95, 1.0, 12), (x, 7.8, 6), st, .04); box((1.2, 1.25, .45), (x, 7.8, .22), st, .04); box((1.15, 1.2, .3), (x, 7.8, 3.1), st, .04)
        relic(glb, "a5", (-8.2, 5.4, 0), 1.25); flame((-8.2, 5.4, .72), .62, 1.15, 13); point((-8.2, 5.3, 1.35), 230, (1, .42, .14), .16)
    for x in (-3.5, 3.5):
        box((.95, 1.0, 12), (x, 7.8, 6), st, .04); box((1.2, 1.25, .45), (x, 7.8, .22), st, .04); box((1.15, 1.2, .3), (x, 7.8, 3.1), st, .04)
        relic(glb, "a5", (x * .98, 5.6, 0), 1.25); flame((x * .98, 5.6, .72), .62, 1.15, 13); point((x * .98, 5.5, 1.35), 210, (1, .42, .14), .16)
    for x, y, a, b in ((-2.35, 6.4, 3.1, 11), (-2.05, 5.8, 4.0, 11), (2.3, 6.2, 3.5, 11), (2.7, 5.2, 4.4, 11), (-5.2, 5, 3.4, 11), (5.4, 4.6, 3.0, 11), (-6.8, 4.6, 4.2, 11), (-9.6, 5.6, 3.6, 11)): chain(x, y, a, b, iron)
    # anvil with a blade across it
    an = [(-.62, .0), (-.3, .1), (-.18, .3), (-.3, .42), (-.95, .5), (-.55, .62), (.42, .62), (.46, .44), (.2, .36), (.18, .3), (.3, .1), (.42, 0)]; o = prism(an, .34, (-2.0 if shot == "wide" else 1.9, 4.3, .52), iron, .025); box((.8, .62, .52), (-2.05 if shot == "wide" else 1.85, 4.3, .26), lacquer("log", (.05, .028, .014, 1)), .05)
    relic(glb, "a2", (5.4, 7.75, 2.55), 1.9); relic(glb, "a2", (-5.4, 7.75, 2.55), 1.9)
    area((-1.2, 2.5, 9.5), (0, 2.6, 0), 1.7, 900, (.62, .76, 1.0), spread=40); area((0, -5.5, 5), (0, 3, 1.4), 4, 150, (.7, .8, 1.0)); area((-6, -1, 3.5), (0, .5, 1.2), 1.4, 240, (.8, .88, 1), size_y=3)
    card((-.35, 3.4, 4.6), (2.6, 9.0), (math.pi / 2, 0, .0), (.5, .64, .95, 1), .045, 1.1, (.4, .3), (.2, .8), 3, "add")
    haze((0, 0, 0, 1), 0, 0, glow=.35)

def gate(glb, shot):
    """Blade Rider: the Cloud Gate halfway up. Emerald lacquer, gold, mist, pines."""
    s = bpy.context.scene; nt = s.world.node_tree; bg = nt.nodes["Background"]; h = M.__new__(M); h.m = s.world; h.nt = nt; h.b = None
    d = h.n("SeparateXYZ", 2, None, i0=h.n("TexCoord", "Generated")); nt.links.new(h.ramp(h.rng(d, -.05, .55, 0, 1), [(0, (1.0, .80, .50, 1)), (.18, (.80, .78, .60, 1)), (.45, (.34, .52, .46, 1)), (1, (.10, .24, .25, 1))]), bg.inputs[0]); bg.inputs[1].default_value = .75
    sun((.52, .30, -.62), 5.5, (1, .84, .58), 1.0); sun((.2, -.9, -.32), 2.6, (1, .78, .48), 2); area((-7, -6, 6), (0, 1, 1), 5, 300, (.75, .95, .88))
    st = stone("steps", (.10, .105, .095, 1), (.30, .30, .265, 1), 2.4, (.5, .95), .6, moss=(.018, .05, .012, 1)); cliff = stone("cliff", (.07, .075, .068, 1), (.26, .26, .225, 1), .55, (.7, 1), .9, moss=(.016, .045, .012, 1), info=False)
    lac = lacquer("lac", (.006, .115, .032, 1)); lach = lacquer("lach", (.006, .115, .032, 1), axis=0); wood = lacquer("wood", (.06, .034, .016, 1), axis=1); gold = metal("gold", F_GOLD, .2, .7, 4); tile = stone("tile", (.018, .035, .026, 1), (.05, .09, .065, 1), 3, (.25, .6), .3)
    G = 5.6; Z = 1.44
    for k in range(9): 
        x = -2.6
        while x < 2.6: w = R.uniform(.7, 1.25); box((w - .012, .52, .2), (x + w / 2, 1.5 + k * .45, .06 + k * .18), st, .025, (R.uniform(-.008, .008), R.uniform(-.01, .01), R.uniform(-.008, .008)), 3); x += w
    flags(-3.2, 3.2, -6, 1.3, st, .85, 0, .02); flags(-3.2, 3.2, 5.4, 10, st, .85, Z + .12, .015)
    def ground(x, y): 
        a = max(0, abs(x) - 2.7); base = (0 if y < 1.4 else min(1, (y - 1.4) / 4.0) * Z); return base - .12 + min(a, 3) * .16 + noise.fractal(Vector((x * .55, y * .55, 2)), 1, 2, 7) * .34 * min(1, a) - max(0, y - 11) * 1.6 - max(0, a - 6) * .35
    terrain(-16, 16, -7, 16, 260, 200, ground, cliff)
    for x in (-2.15, 2.15):
        box((.95, .95, .55), (x, G, Z + .27), st, .05); box((.74, .74, .24), (x, G, Z + .66), st, .04); o = lathe([(0, 0), (.3, 0), (.29, .4), (.272, 2.4), (.255, 4.1), (0, 4.1)], (x, G, Z + .76), lac, 64); 
        for z in (.05, .55, 3.0): lathe([(.29, 0), (.325, .01), (.33, .05), (.325, .15), (.29, .16)], (x, G, Z + .78 + z), gold, 64)
    for z, L, hh, dd in ((4.05, 6.3, .34, .36), (3.12, 5.2, .26, .26)):
        box((L, dd, hh), (0, G, Z + z + .2), lach, .025)
        for sd in (-1, 1): box((.26, dd + .05, hh + .05), (sd * L / 2, G, Z + z + .2), gold, .025)
    for x in (-1.35, -.45, .45, 1.35): box((.16, .2, .6), (x, G, Z + 3.72), lac, .015)
    glyph("star", 1.7, (0, G - .34, Z + 3.72), gold, .11, gold)
    # roof: rafters, eaves, tiles with a gentle upward curve
    def rz(x, t): return Z + 4.55 + .95 * (1 - t) ** 1.25 + .5 * (abs(x) / 3.9) ** 2.6 * (t * .8 + .2)
    for sd in (-1, 1):
        for i in range(40):
            x = -3.75 + i * 7.5 / 39; p = [(x, G + sd * (.05 + 1.75 * t), rz(x, t)) for t in [q / 9 for q in range(10)]]; tube(p, .062, tile, res=5); 
            bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=.066, location=p[-1]); bpy.context.object.data.materials.append(gold.m); bpy.ops.object.shade_smooth()
        for i in range(27): x = -3.6 + i * 7.2 / 26; tube([(x, G, rz(x, 0) - .2), (x, G + sd * 1.72, rz(x, 1) - .14)], .045, wood, res=1)
        me = bpy.data.meshes.new("deck"); n = 40; v = [(-3.85 + 7.7 * i / n, G + sd * 1.82 * t, rz(-3.85 + 7.7 * i / n, t) - .05) for t in (0, .25, .5, .75, 1) for i in range(n + 1)]; me.from_pydata(v, [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(4) for i in range(n)]); o = link(me, "deck", tile); so = o.modifiers.new("s", "SOLIDIFY"); so.thickness = .05
    tube([(-3.95 + 7.9 * i / 24, G, rz(-3.95 + 7.9 * i / 24, 0) + .1) for i in range(25)], .13, tile, res=8)
    for sd in (-1, 1): bpy.ops.mesh.primitive_uv_sphere_add(radius=.19, location=(sd * 3.98, G, rz(3.95, 0) + .16)); bpy.context.object.data.materials.append(gold.m); bpy.ops.object.shade_smooth()
    area((-1.5, -1.5, 8.5), (0, G, Z + 3.7), 3, 420, (1, .93, .78)); area((2.5, .5, 6), (0, G, Z + 3.7), 1.2, 120, (1, .85, .6))
    # rope and tassels under the lower beam
    rope = M("rope", rough=.9); w = rope.n("TexWave", 0, None, Vector=rope.scaled(1), Scale=18, Distortion=1); rope.set(color=rope.mix(w, (.34, .22, .07, 1), (.72, .52, .2, 1))); rope.bump(w, .8, .02)
    tube([(-1.95 + 3.9 * i / 16, G - .28, Z + 3.02 - .42 * math.sin(math.pi * i / 16)) for i in range(17)], .065, rope)
    for x in (-1.0, 0, 1.0): z = Z + 3.02 - .42 * math.sin(math.pi * (x + 1.95) / 3.9); lathe([(0, 0), (.05, -.02), (.06, -.08), (.045, -.12), (.085, -.45), (.09, -.52), (0, -.52)], (x, G - .28, z), rope, 24)
    # stone lanterns
    glow = M("glow", emit=(1, .55, .2, 1), es=22, color=(1, .6, .3, 1))
    for x, y in ((-2.75, .9), (2.75, .9)):
        z0 = -.05; lathe([(0, 0), (.36, 0), (.34, .14), (.17, .22), (.14, .9), (.2, .98), (.36, 1.06), (.36, 1.14), (0, 1.14)], (x, y, z0), st, 6, False)
        for a in range(6): an = a / 6 * math.tau + .52; box((.05, .05, .34), (x + math.cos(an) * .25, y + math.sin(an) * .25, z0 + 1.31), st, .01, (0, 0, an))
        lathe([(0, .02), (.16, .02), (.16, .3), (0, .3)], (x, y, z0 + 1.14), glow, 16); lathe([(0, .36), (.54, .34), (.5, .42), (.26, .56), (.1, .68), (.11, .74), (.04, .86), (0, .87)], (x, y, z0 + 1.14), st, 6, False); point((x, y - .02, z0 + 1.32), 22, (1, .55, .22), .1)
    for k in range(34):
        sd = R.choice((-1, 1)); x = sd * R.uniform(3.2, 8); y = R.uniform(-3, 9); rock((x, y, ground(x, y) + .05), R.uniform(.16, .75) * (1.5 if k % 7 == 0 else 1), cliff, k + 3, .75, 5)
    # pines
    nd = M("needle", rough=.7, sheen=.2); nd.set(color=nd.mix(nd.n("ObjectInfo", "Random"), (.028, .085, .030, 1), (.07, .16, .05, 1))); bark = stone("bark", (.03, .02, .013, 1), (.10, .07, .045, 1), 6)
    ms = [pine(nd, bark, 1, q, 30, 1.0) for q in (1, 2, 3)]
    def tree(x, y, z, hh):
        o = bpy.data.objects.new("pine", R.choice(ms)); bpy.context.collection.objects.link(o); o.location = (x, y, z); o.scale = (hh * R.uniform(.9, 1.15),) * 2 + (hh,); o.rotation_euler = (0, 0, R.uniform(0, 6)); tube([(x, y, z - .2), (x, y, z + hh * .96)], hh * .018, bark, res=2, taper=lambda t: 1.2 - t)
    for x, y, hh in ((-5.6, 8.2, 4.6), (-7.6, 7.0, 5.6), (-9.6, 9.5, 6.4), (-6.6, 12, 5.0), (5.4, 9.4, 4.2), (7.2, 7.6, 5.2), (9.4, 10.5, 6.2), (-12, 7, 7), (12, 8, 7), (-4.6, 13, 3.6), (4.9, 13.5, 3.4), (-15, 11, 8)): tree(x, y, ground(x, y) - .1, hh)
    # layered ridges and cloud banks
    far = stone("far", (.05, .075, .062, 1), (.16, .19, .155, 1), .02, (.8, 1), .6, info=False)
    for dist, amp, sd, w in ((60, 24, 3, 90), (120, 44, 8, 190), (230, 84, 15, 380), (420, 150, 23, 700)):
        terrain(-w, w, dist, dist + w * .5, 240, 70, lambda x, y, dist=dist, amp=amp, sd=sd, w=w: ridge(x, y, sd, w * .34, amp * .5) * math.sin(math.pi * min(1, (y - dist) / (w * .5) * .9 + .02)) - amp * .42 + (abs(x) / w) * amp * .55, far)
        card((0, dist - 4, -amp * .16), (w * 2.2, amp * .95), (math.pi / 2, 0, 0), (.98, .88, .66, 1), .95, 9 / w, (.05, .5), (.3, .62), sd)
    card((-3, 14, .6), (40, 7), (math.pi / 2, 0, 0), (.96, .90, .74, 1), .85, .22, (.1, .5), (.38, .7), 5); card((6, 26, 3), (70, 12), (math.pi / 2, 0, 0), (.97, .88, .68, 1), .9, .13, (.1, .5), (.38, .68), 9)
    haze((.80, .80, .62, 1), 8, 330, .9, .22)

def court(glb, shot):
    """Elite Blader: the Crown Court on the summit. White marble, gold, open sky."""
    s = bpy.context.scene; nt = s.world.node_tree; bg = nt.nodes["Background"]; h = M.__new__(M); h.m = s.world; h.nt = nt; h.b = None
    g = h.n("TexCoord", "Generated"); d = h.n("SeparateXYZ", 2, None, i0=g); sky = h.ramp(h.rng(d, -.02, .6, 0, 1), [(0, (1, .86, .62, 1)), (.22, (.62, .74, .78, 1)), (1, (.12, .27, .44, 1))])
    cl = h.rng(h.noise(3.2, 12, .62, .3, h.n("Mapping", 0, None, Vector=g, Scale=(1, 1, 2.6))), .5, .68, 0, 1); nt.links.new(h.mix(cl, sky, (1, .96, .90, 1)), bg.inputs[0]); bg.inputs[1].default_value = .85
    sun((-.62, .22, -.62), 7.0, (1, .84, .58), .7); mb = marble(); mt = marble("mtile", .05, .8, info=True); md = marble("mdark", .06, 1.4, (.62, .47, .2, 1), (.012, .05, .024, 1), True); gold = metal("gold", F_GOLD, .16, .35, 3.5); goldb = metal("goldb", F_GOLD, .26, .6, 6)
    y = -6
    for j in range(17):
        for i in range(-8, 8):
            if math.hypot(i + .5, -6 + j + .5 - 6.2) > 2.9: box((.994, .994, .1), (i + .5, -6 + j + .5, -.05), md if (i + j) % 2 == 0 and abs(i + .5) > 2 else mt, .004)
    for a, r in ((3.15, .06), (2.3, .04)): lathe([(a - r, -.01), (a - r, .006), (a + r, .006), (a + r, -.01)], (0, 6.2, 0), gold, 160, False)
    for x in (-2, 2): box((.05, 12, .012), (x, -.4, .001), gold, .002)
    for k, (r, z) in enumerate(((3.1, .16), (2.55, .32), (2.0, .48))): lathe([(0, z), (r - .03, z), (r, z - .03), (r, z - .13), (r - .02, z - .16), (0, z - .16)], (0, 6.2, 0), mb, 160)
    # fluted columns
    def column(x, y, H=6.0, r=.42):
        fl = 24; n = fl * 10; me = bpy.data.meshes.new("col"); v, f = [], []; zs = [q / 40 * H for q in range(41)]
        for z in zs:
            t = z / H; rr = r * (1 - .14 * t ** 1.6); fade = min(1, min(z, H - z) / .16)
            for i in range(n): a = i / n * math.tau; q = abs(math.sin(a * fl / 2)); k = 1 - .085 * (q ** .7) * fade; v.append((rr * k * math.cos(a), rr * k * math.sin(a), z))
        for j in range(40):
            for i in range(n): f.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
        me.from_pydata(v, [], f); me.update(); link(me, "col", mb, (x, y, .52)); box((1.24, 1.24, .2), (x, y, .1), mb, .02)
        lathe([(0, 0), (.58, 0), (.61, .05), (.6, .12), (.52, .15), (.49, .2), (.54, .25), (.54, .3), (.45, .33), (0, .33)], (x, y, .2), mb, 96); lathe([(.46, 0), (.5, .015), (.5, .045), (.46, .06)], (x, y, .49), gold, 96)
        T = .52 + H; lathe([(.36, 0), (.41, .02), (.41, .06), (.37, .08), (.38, .3), (.46, .52), (.56, .62), (0, .62)], (x, y, T), goldb, 96)
        for ring, (n2, z0, L, out) in enumerate(((8, .06, .3, .16), (8, .22, .36, .22))):
            for i in range(n2):
                a = (i + ring * .5) / n2 * math.tau; p = []; m2 = 12; vv, ff = [], []
                for q in range(m2 + 1):
                    t = q / m2; rad = .385 + out * t ** 2.2 + (.05 * math.sin(t * math.pi)); z = z0 + L * math.sin(t * 1.9) / math.sin(1.9) * 1.0 - max(0, t - .8) * .35; ww = .12 * math.sin(math.pi * min(1, t * .85 + .1)) ** .7 * (1 + .12 * math.sin(t * 30))
                    for sdd in (-1, 0, 1): aa = a + sdd * ww / rad; rr = rad + (.02 if sdd == 0 else 0); vv.append((rr * math.cos(aa), rr * math.sin(aa), z))
                for q in range(m2):
                    for c in (0, 1): ff.append((q * 3 + c, q * 3 + c + 1, q * 3 + c + 4, q * 3 + c + 3))
                me = bpy.data.meshes.new("leaf"); me.from_pydata(vv, [], ff); me.update(); o = link(me, "leaf", gold, (x, y, T)); so = o.modifiers.new("s", "SOLIDIFY"); so.thickness = .014; sb = o.modifiers.new("u", "SUBSURF"); sb.levels = sb.render_levels = 1
        box((1.18, 1.18, .14), (x, y, T + .7), mb, .02)
    P = [(-3.6, 1.0), (3.6, 1.0), (-3.6, 4.4), (3.6, 4.4), (-3.6, 7.8), (3.6, 7.8), (-1.5, 10.4) if False else (-3.6, 11.0), (3.6, 11.0)]
    for x, y in P: column(x, y)
    for x in (-3.6, 3.6): 
        box((1.1, 12.4, .5), (x, 6, 7.56), mb, .03); box((1.24, 12.6, .1), (x, 6, 7.86), gold, .02); box((1.4, 12.8, .36), (x, 6, 8.1), mb, .04); box((1.14, 12.42, .05), (x, 6, 7.34), gold, .01)
    box((8.4, 1.1, .5), (0, 11.0, 7.56), mb, .03); box((8.6, 1.24, .1), (0, 11, 7.86), gold, .02); box((8.8, 1.4, .36), (0, 11, 8.1), mb, .04)
    # the Elite mark: a great gold sword standing in the dais
    e, new = relic(glb, "a1", (0, 6.2, .3), 3.4)
    for o in new:
        if o.type == "MESH":
            b = [o.matrix_world @ Vector(c) for c in o.bound_box]; bpy.context.view_layer.update(); b = [o.matrix_world @ Vector(c) for c in o.bound_box]; w = max(p.x for p in b) - min(p.x for p in b); top = max(p.z for p in b)
            nm = o.data.materials[0].name if o.data.materials else ""
            if nm.startswith("rock") or (top < 2.2 and not "gold" in nm.lower()): o.data.materials.clear(); o.data.materials.append(mb.m)
    glyph("star", .01, (0, 90, 0), gold)
    bpy.ops.mesh.primitive_torus_add(major_radius=1.62, minor_radius=.05, major_segments=160, minor_segments=20, location=(0, 6.75, 3.35), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.data.materials.append(gold.m); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_torus_add(major_radius=1.84, minor_radius=.02, major_segments=160, minor_segments=14, location=(0, 6.75, 3.35), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.data.materials.append(gold.m); bpy.ops.object.shade_smooth()
    for k in range(24): a = k / 24 * math.tau; o = box((.028, .028, .3 if k % 2 else .55), (math.cos(a) * (2.02 if k % 2 else 2.14), 6.75, 3.35 + math.sin(a) * (2.02 if k % 2 else 2.14)), gold, .006, (0, -a + math.pi / 2, 0))
    # white drapes between columns, clouds below the summit
    dr = M("drape", color=(.86, .84, .78, 1), rough=.75, sheen=.5, sss=.15)
    for sd in (-1, 1):
        for y0 in (2.7, 6.1, 9.4):
            nu, nv = 60, 70; v = []
            for j in range(nv):
                t = j / (nv - 1); z = 7.3 - 5.6 * t; pinch = 1 - .62 * math.exp(-((t - .52) / .16) ** 2)
                for i in range(nu): u = i / (nu - 1) - .5; v.append((sd * (3.75 + .1 * math.sin(u * 30 + 2 * t) * (.4 + .6 * pinch) + .05 * math.sin(u * 63)), y0 + u * 1.5 * pinch + (1 - pinch) * .5, z))
            me = bpy.data.meshes.new("dr"); me.from_pydata(v, [], [(j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu - 1)]); link(me, "dr", dr); tube([(sd * 3.72, y0 - .1 + .38 * math.cos(q / 12 * math.tau), 7.3 - 5.6 * .52 + .02 * math.sin(q)) for q in range(12)], .04, gold, True)
    far = stone("far", (.20, .24, .25, 1), (.62, .64, .62, 1), .02, (.8, 1), .6, info=False)
    for dist, amp, sd, w in ((90, 26, 4, 170), (210, 60, 9, 380)): terrain(-w, w, dist, dist + w * .5, 220, 60, lambda x, y, dist=dist, amp=amp, sd=sd, w=w: ridge(x, y, sd, w * .3, amp * .55) * math.sin(math.pi * min(1, (y - dist) / (w * .5) * .9 + .02)) - amp * .75, far)
    for q, (yy, zz, ww, hh) in enumerate(((16, -1.2, 60, 9), (34, -2, 120, 16), (80, -5, 260, 30))): card((q * 3, yy, zz), (ww, hh), (math.pi / 2, 0, 0), (1, .95, .88, 1), 1.05, 6 / ww, (.08, .5), (.32, .6), q + 2)
    area((-5, -7, 6), (0, 1, 1.5), 5, 200 if shot == "wide" else 40, (1, .94, .84)); area((5, -3, 3), (0, 1, 1), 2.5, 50 if shot == "wide" else 0, (.85, .92, 1))
    for q, x in enumerate((-1.9, .4)): card((x, 5.0, 4.2), (1.5, 10), (math.pi / 2, .52, 0), (1, .86, .6, 1), .10, .7, (.45, .25), (.1, .8), q + 6, "add")
    haze((.92, .90, .84, 1), 18, 420, .85, .15)

# ── the player ────────────────────────────────────────────
CLOTH = dict(forge=((.004, .0045, .005, 1), (.014, .015, .017, 1), (.78, .79, .80, 1), "blader-a", .58), gate=((.0015, .026, .008, 1), (.004, .072, .022, 1), F_GOLD, "rider-a", .6), court=((.50, .47, .41, 1), (.78, .75, .68, 1), (1.0, .56, .13, 1), "elite-a", .55))
def cloth(kind, name, lu, lv, emblem=None, hem=True):
    a, b, thread, em_name, rough = CLOTH[kind]; brocade = kind == "court" and name == "mantle"
    if brocade: a, b, rough = (.36, .17, .03, 1), (.86, .52, .13, 1), .42
    m = M("cloth_" + name, rough=rough, sheen=dict(forge=.12, gate=.35, court=.3)[kind], sheenr=.4, sheenc=(min(1, b[0] * 1.6), min(1, b[1] * 1.6), min(1, b[2] * 1.6), 1)); uv = m.co("UV"); u = m.n("SeparateXYZ", 0, None, i0=uv); v = m.n("SeparateXYZ", 1, None, i0=uv); mt = m.n("CombineXYZ", 0, None, X=m.math("MULTIPLY", u, lu), Y=m.math("MULTIPLY", v, lv))
    w1 = m.n("TexWave", 0, None, Vector=mt, Scale=95, Distortion=.7, Detail=2); w2 = m.n("TexWave", 0, {"bands_direction": "Y"}, Vector=mt, Scale=95, Distortion=.7, Detail=2); weave = m.math("MULTIPLY", w1, w2); wear = m.noise(5, 9, .65)
    base = m.mix(m.rng(wear, .35, .7, 0, 1), a, b); base = m.mix(m.math("MULTIPLY", weave, .35), base, b)
    ue = m.math("MULTIPLY", m.math("MINIMUM", u, m.math("SUBTRACT", 1.0, u)), lu); ed = m.math("MINIMUM", m.math("MULTIPLY", v, lv), ue) if hem else ue
    band = m.math("MULTIPLY", m.rng(ed, .010, .012, 0, 1), m.rng(ed, .040, .042, 1, 0)); line = m.math("MAXIMUM", m.math("MULTIPLY", m.rng(ed, .003, .004, 0, 1), m.rng(ed, .007, .008, 1, 0)), m.math("MULTIPLY", m.rng(ed, .045, .046, 0, 1), m.rng(ed, .049, .050, 1, 0)))
    # interlaced lozenges woven into the border
    chk = m.math("ABSOLUTE", m.math("SUBTRACT", m.math("FRACT", m.math("MULTIPLY", m.math("ADD", m.math("MULTIPLY", u, lu), m.math("MULTIPLY", v, lv)), 26)), .5)); ck2 = m.math("ABSOLUTE", m.math("SUBTRACT", m.math("FRACT", m.math("MULTIPLY", m.math("SUBTRACT", m.math("MULTIPLY", u, lu), m.math("MULTIPLY", v, lv)), 26)), .5))
    key = m.rng(m.math("MAXIMUM", chk, ck2), .36, .40, .12, 1); th = m.math("MAXIMUM", m.math("MULTIPLY", band, key), line); lum = None
    stitch = m.n("TexWave", 0, {"bands_direction": "DIAGONAL"}, Vector=mt, Scale=130, Distortion=2.0, Detail=2); tone = thread
    if emblem:
        cu, cv, size = emblem; q = m.n("CombineXYZ", 0, None, X=m.math("ADD", m.math("DIVIDE", m.math("MULTIPLY", m.math("SUBTRACT", u, cu), lu), size), .5), Y=m.math("ADD", m.math("DIVIDE", m.math("MULTIPLY", m.math("SUBTRACT", v, cv), lv), size), .5)); t = m.nt.nodes.new("ShaderNodeTexImage"); t.image = img(os.path.join(HERE, "tex", em_name + ".png")); t.extension = "CLIP"; m.nt.links.new(q, t.inputs[0])
        lum = m.n("RGBToBW", 0, None, i0=t.outputs[0]); em = m.math("MULTIPLY", t.outputs[1], m.rng(lum, .06, .22, 0, 1), True); th = m.math("MAXIMUM", th, em, True); tone = m.mix(m.rng(lum, .15, .8, 0, 1), tuple(x * .4 for x in thread[:3]) + (1,), thread)
    m.set(color=m.mix(th, base, tone), metal=m.math("MAXIMUM", m.math("MULTIPLY", th, .9), .72 if brocade else 0.0), rough=m.n("RGBToBW", 0, None, i0=m.mix(th, (rough,) * 3 + (1,), m.rng(stitch, 0, 1, .24, .5)))); m.bump(m.math("ADD", m.math("ADD", m.math("MULTIPLY", weave, .10), m.math("MULTIPLY", m.noise(28, 6), .10)), m.math("MULTIPLY", th, m.math("ADD", .5, m.math("MULTIPLY", stitch, .5)))), .55, .006); return m
def player(kind, blend):
    with bpy.data.libraries.load(blend) as (src, dst): dst.objects = ["cloak", "body", "hood", "mantle"]
    cl, bo, ho, ma = dst.objects
    for o in dst.objects: bpy.context.collection.objects.link(o); o.data.materials.clear()
    cl.data.materials.append(cloth(kind, "cloak", 2.7, 1.62, (.5, .60, .46)).m); ho.data.materials.append(cloth(kind, "hood", .72, .46, None, False).m); ma.data.materials.append(cloth(kind, "mantle", 1.9, .34).m)
    bo.data.materials.append(M("under", color=(.006, .006, .006, 1), rough=.9).m)
    import bmesh; bm = bmesh.new(); bm.from_mesh(cl.data); bmesh.ops.delete(bm, geom=[q for q in bm.verts if q.co.z > 1.35], context="VERTS"); bm.to_mesh(cl.data); bm.free()  # hidden under the mantle
    # clasp chain glints at the front edge are hidden from behind; a gold ring seats the hood on the mantle
    return cl

SHOTS = dict(  # location, target, lens
    forge=dict(wide=((0, -6.6, 1.9), (0, 6, 1.9), 30, (-.185, .10)), portrait=((.62, -3.7, 1.5), (.03, .3, 1.36), 74)),
    gate=dict(wide=((0, -6.8, 1.7), (0, 5, 1.7), 27, (-.185, .12)), portrait=((.62, -3.7, 1.42), (.03, .3, 1.38), 74)),
    court=dict(wide=((0, -6.4, 1.7), (0, 6, 1.7), 27, (-.185, .12)), portrait=((.62, -3.7, 1.42), (.03, .3, 1.38), 74)))
if __name__ == "__main__":
    kind, shot, blend, glb, out, w, h, spp = sys.argv[sys.argv.index("--") + 1:][:8]; w, h = int(w), int(h)
    reset(w, h, int(spp), exposure=dict(forge=.35, gate=.1, court=-.55)[kind], look="AgX - High Contrast"); sys.argv = sys.argv[:]
    {"forge": forge, "gate": gate, "court": court}[kind](glb, shot)
    loc, tg, lens, *sh = SHOTS[kind][shot]; camera(loc, tg, lens, shift=sh[0] if sh else (0, 0), fstop=(1.6 if shot == "portrait" else None), focus=(0, 0, 1.3) if shot == "portrait" else None)
    if shot == "portrait": 
        cam = bpy.context.scene.camera.data; cam.sensor_fit = "VERTICAL"; cam.sensor_height = 36; player(kind, blend)
        if kind == "forge": area((-2.2, 1.6, 2.6), (0, 0, 1.4), .7, 130, (1, .5, .2), size_y=1.6); area((2.4, 1.2, 2.4), (0, 0, 1.4), .6, 130, (.75, .85, 1), size_y=1.8); area((-1.6, -3.2, 2.6), (0, 0, 1.3), 1.0, 60, (.85, .9, 1))
        if kind == "gate": area((2.0, 1.8, 2.6), (0, 0, 1.4), .7, 190, (1, .82, .5), size_y=1.8); area((-2.4, -2.4, 2.4), (0, 0, 1.3), 1.2, 95, (1, .95, .85))
        if kind == "court": area((-2.0, 1.7, 2.6), (0, 0, 1.4), .6, 260, (1, .70, .32), size_y=1.8); area((2.6, .6, 1.6), (0, 0, 1.3), 1.0, 30, (.7, .82, 1))
    render(out)
