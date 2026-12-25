"""Simulates the hooded cloak over a mannequin once and saves it. blender -b -P figure.py -- <out.blend> [preview.png]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
args = sys.argv[sys.argv.index("--") + 1:]
s = reset(620, 780, 32, exposure=.2)
# The player faces +y, so the camera at -y sees the back.
def ball(r, loc, sc=(1, 1, 1), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=28, radius=r, location=loc, rotation=rot); o = bpy.context.object; o.scale = sc; return o
parts = [ball(.108, (0, .015, 1.665), (.86, 1.02, 1.16)), ball(.075, (0, -.005, 1.5), (1, 1, 1.5)), ball(.19, (0, -.01, 1.3), (1.0, .62, 1.0)), ball(.17, (0, 0, 1.08), (.98, .66, 1.2)), ball(.17, (0, 0, .9), (1.05, .72, .9))]
for x in (-1, 1):
    parts += [ball(.098, (.2 * x, -.01, 1.405), (1.05, .95, .86)), ball(.06, (.255 * x, 0, 1.22), (1, 1, 2.7), (0, -.14 * x, 0)), ball(.05, (.31 * x, .07, .96), (1, 1, 2.6), (.3, -.06 * x, 0)), ball(.085, (.1 * x, 0, .55), (1, 1, 4.2)), ball(.07, (.1 * x, -.01, .2), (1, 1, 3))]
bpy.ops.object.select_all(action="DESELECT")
for p in parts: p.select_set(True)
bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); body = bpy.context.object; body.name = "body"
r = body.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = .014; sm = body.modifiers.new("s", "SMOOTH"); sm.iterations = 14; sm.factor = .6
col = body.modifiers.new("c", "COLLISION"); body.collision.thickness_outer = .012; body.collision.cloth_friction = 22
# Cloak: from the neckline to the hem, gathered at the neck so it falls in deep pleats, open at the front.
prof = [(1.475, .13, -.012), (1.462, .19, -.008), (1.44, .25, -.004), (1.40, .30, 0), (1.32, .335, 0), (1.2, .37, -.01), (1.0, .43, -.03), (.75, .5, -.05), (.45, .57, -.07), (.08, .66, -.09)]
def at(t):
    L = [0]
    for a, b in zip(prof, prof[1:]): L.append(L[-1] + math.hypot(a[0] - b[0], a[1] - b[1]))
    d = t * L[-1]
    for i in range(len(prof) - 1):
        if d <= L[i + 1] + 1e-9: f = (d - L[i]) / (L[i + 1] - L[i]); return [prof[i][k] * (1 - f) + prof[i + 1][k] * f for k in range(3)]
nu, nv = 168, 104; v, fc, uv = [], [], []
for j in range(nv):
    t = j / (nv - 1); z, R, yo = at(t); op = math.radians(26)
    for i in range(nu):
        u = i / (nu - 1); a = math.pi / 2 + op + u * (math.tau - 2 * op); g = max(0, min(1, (1.42 - z) / .5))
        k = 1 + (.085 * math.sin(a * 9 + 1.1 + .5 * math.sin(a * 2)) + .035 * math.sin(a * 21 + 2)) * g; sq = .70
        v.append((R * k * math.cos(a), yo + R * k * math.sin(a) * sq, z)); uv.append((u, 1 - t))
for j in range(nv - 1):
    for i in range(nu - 1): q = j * nu + i; fc.append((q, q + nu, q + nu + 1, q + 1))
me = bpy.data.meshes.new("cloak"); me.from_pydata(v, [], fc); L = me.uv_layers.new(name="uv")
for lp in me.loops: L.data[lp.index].uv = uv[lp.vertex_index]
cl = link(me, "cloak"); g = cl.vertex_groups.new(name="pin")
for i, p in enumerate(v):
    if p[2] > 1.45: g.add([i], 1, "REPLACE")
    elif p[2] > 1.40: g.add([i], .4, "REPLACE")
c = cl.modifiers.new("cloth", "CLOTH"); st = c.settings; st.quality = 6; st.mass = .42; st.air_damping = 1.2; st.tension_stiffness = st.compression_stiffness = 22; st.shear_stiffness = 9; st.bending_stiffness = .9; st.vertex_group_mass = "pin"; st.pin_stiffness = 1.0
cs = c.collision_settings; cs.collision_quality = 2; cs.distance_min = .008; cs.use_self_collision = True; cs.self_distance_min = .008; cs.self_friction = 8
END = 46; c.point_cache.frame_start = 1; c.point_cache.frame_end = END; s.frame_end = END
bpy.ops.object.effector_add(type="WIND", location=(-3, -2.2, .9), rotation=(0, math.radians(78), math.radians(28))); w = bpy.context.object; w.field.strength = 95; w.field.noise = 2.5; w.field.flow = .4
bpy.ops.object.effector_add(type="TURBULENCE", location=(0, 0, .6)); w2 = bpy.context.object; w2.field.strength = 16; w2.field.size = .55
for f in range(1, END + 1):
    s.frame_set(f)
    if f % 5 == 0: print('SIM', f, flush=True)
dg = bpy.context.evaluated_depsgraph_get(); new = bpy.data.meshes.new_from_object(cl.evaluated_get(dg)); bo = bpy.data.meshes.new_from_object(body.evaluated_get(dg)); new.name = "cloakmesh"; bo.name = "bodymesh"
for o in list(s.objects): bpy.data.objects.remove(o, do_unlink=True)
cloak = link(new, "cloak"); bodyo = link(bo, "body")
def sheet(name, nu, nv, fn):
    me = bpy.data.meshes.new(name); P = [fn(i / (nu - 1), j / (nv - 1)) for j in range(nv) for i in range(nu)]
    me.from_pydata(P, [], [(j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu - 1)]); L = me.uv_layers.new(name="uv")
    for lp in me.loops: q = lp.vertex_index; L.data[lp.index].uv = ((q % nu) / (nu - 1), (q // nu) / (nv - 1))
    o = link(me, name); so = o.modifiers.new("so", "SOLIDIFY"); so.thickness = .011; so.offset = 1; sb = o.modifiers.new("sb", "SUBSURF"); sb.levels = sb.render_levels = 1; return o
def lerp(tab, x):
    x = max(0, min(1, x)) * (len(tab) - 1); i = min(len(tab) - 2, int(x)); f = x - i; f = f * f * (3 - 2 * f) * .35 + f * .65; return [tab[i][k] * (1 - f) + tab[i + 1][k] * f for k in range(len(tab[0]))]
# Hood: a cut and sewn shape with a soft peak, a centre seam and folds resting on the collar. Turned a little to the right.
HOOD = [(1.455, .185, .175, .0), (1.49, .168, .168, -.004), (1.53, .150, .160, -.008), (1.58, .143, .164, -.012), (1.64, .147, .174, -.016), (1.70, .149, .182, -.020), (1.755, .143, .182, -.026), (1.805, .126, .170, -.036), (1.845, .098, .142, -.050), (1.873, .062, .102, -.066), (1.889, .028, .056, -.082), (1.893, .002, .004, -.094)]
turn = math.radians(-38)
def hood(u, w):
    z, rx, ry, yo = lerp(HOOD, w); rim = .088 - .03 * max(0, (1.6 - z) / .15); f = rim - yo; op = math.acos(max(-1, min(1, f / ry))) if ry > f else 0.0
    a = math.pi / 2 + op + u * (math.tau - 2 * op); back = max(0, -math.sin(a)); low = math.exp(-((z - 1.525) / .045) ** 2); top = max(0, 1 - abs(z - 1.76) / .16)
    d = .013 * math.sin((z - 1.45) * 88 + 1.7 * math.cos(a * 1.0 + .5) + .8 * math.sin(a * 2.2)) * low * (.35 + back) + .010 * math.sin(a * 5 + (z - 1.6) * 26) * max(0, min(1, (1.72 - z) / .12)) * (1 - low * .6)
    d += .011 * noise.fractal(Vector((math.cos(a) * 1.4, math.sin(a) * 1.4, z * 7)), 1, 2, 4) - .006 * math.exp(-((a - math.pi * 1.5) * rx / .006) ** 2) * (z > 1.55) + .010 * top * back * math.sin(z * 34)
    x, y = (rx + d) * math.cos(a), yo + (ry + d) * math.sin(a); s_ = max(0, min(1, (z - 1.46) / .08)); th = turn * s_
    return (x * math.cos(th) - y * math.sin(th), x * math.sin(th) + y * math.cos(th) - .004, z)
hoodo = sheet("hood", 190, 120, hood)
# Mantle: a short cape over the shoulders with its own border.
MAN = [(1.225, .372, .238), (1.27, .362, .232), (1.32, .346, .222), (1.37, .322, .206), (1.41, .288, .188), (1.44, .244, .170), (1.462, .196, .152), (1.478, .150, .132)]
def mantle(u, w):
    z, rx, ry = lerp(MAN, w); op = math.radians(24); a = math.pi / 2 + op + u * (math.tau - 2 * op); g = (1 - w) ** 1.1
    k = 1 + g * (.050 * math.sin(a * 8 + .6 + .7 * math.sin(a)) + .022 * math.sin(a * 17 + 1)) + .012 * noise.fractal(Vector((a * 2, z * 8, 3)), 1, 2, 4)
    return (rx * k * math.cos(a), -.012 + ry * k * math.sin(a), z - .035 * g * abs(math.cos(a)) ** 2 + .012 * g * math.sin(a * 8 + .6))
mano = sheet("mantle", 260, 50, mantle)
so = cloak.modifiers.new("so", "SOLIDIFY"); so.thickness = .009; so.offset = 0; sb = cloak.modifiers.new("sb", "SUBSURF"); sb.levels = sb.render_levels = 2
bpy.ops.wm.save_as_mainfile(filepath=args[0]); print("SIM DONE", [round(x, 2) for x in cloak.dimensions])
if len(args) > 1:
    m = M("c", color=(.03, .03, .032, 1), rough=.8, sheen=.6); cloak.data.materials.append(m.m); hoodo.data.materials.append(m.m); mano.data.materials.append(m.m); bodyo.data.materials.append(m.m)
    world((.05, .05, .05, 1), 1); area((-2.4, -2, 3), (0, 0, 1.2), 1.4, 160); area((2.4, 1.2, 2.2), (0, 0, 1.2), .8, 150)
    camera((0.62, -3.7, 1.5), (0.03, .3, 1.28), lens=50); render(args[1])
