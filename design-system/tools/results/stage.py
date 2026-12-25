"""The player's work on real devices, three scenes: stage, desk (desk-m) and port. Run through result.py.
The screens are laid in after the render, from the flat screen drawings, so small text stays crisp and the colours stay true."""
from bpy_extras.object_utils import world_to_camera_view
import numpy as np, json as _json
Q = __import__("mathutils").Quaternion; SCN = bpy.context.scene; V = SCN.view_settings; tau = math.tau
step = marble("stepm", .07, .9, (.44, .40, .32, 1), (.86, .845, .80, 1), True)
gold = metal("goldl", (1.0, .60, .20, 1), .20, .15, 5, scratches=False); alu = metal("alu", (.74, .72, .68, 1), .30, .08, 8, (.3, .29, .27, 1), False); dark = metal("graph", (.085, .09, .092, 1), .26, .15, 8, (.02, .02, .02, 1), False)
key = flat("keys", (.012, .013, .013, 1), .5, .1); cap = flat("caps", (.022, .023, .024, 1), .42, .1); pad = metal("pad", (.80, .78, .74, 1), .24, .05, 8, scratches=False)
FL = {}                                             # flat screens by name: used for the crisp pass and for the page
def screen(name, *a):
    o = device(*a); FL[name] = o; return o
def laptop(png, loc, rz, k, open_=-.24, D0=1.95, name="laptop"):
    W0, LH = 3.0, 1.988
    with group(loc, (0, 0, rz), k):
        prism(rrect(W0, D0, .11), .075, (0, 0, .0475), alu, .02, axis="Z"); prism(rrect(W0 - .30, .92, .05), .004, (0, .30, .0855), key, .001, axis="Z")
        y = .70
        for c, hh in ((14, .10), (13, .145), (13, .145), (12, .145), (11, .145)):
            y -= hh / 2 + .008; ww = (W0 - .38) / c
            for i in range(c): brick((ww - .024, hh - .016, .020), (-(W0 - .38) / 2 + ww * (i + .5), y, .096), cap, b=.12)
            y -= hh / 2 + .008
        for x, ww in ((-1.13, .34), (-.75, .30), (0, 1.08), (.75, .30), (1.13, .34)): brick((ww, .13, .020), (x, y - .078, .096), cap, b=.10)
        prism(rrect(1.12, .56, .05), .003, (0, -.58, .0855), key, .001, axis="Z"); prism(rrect(1.106, .546, .045), .004, (0, -.58, .0858), pad, .001, axis="Z")
        tube([(-1.2, .955, .10), (1.2, .955, .10)], .034, dark)
        with group((0, .965, .095), (open_, 0, 0)): screen(name, png, W0, LH, alu, .11, .045, GLOW, .055)
def phone(png, loc, rz, k, tilt=-.13, rest=True, rx=0.0, name="phone"):
    PH = metal("ph", (.86, .60, .26, 1), .20, .1, 9, scratches=False)
    with group(loc, (rx, 0, rz), k):
        if rest: box((.46, .34, .05), (0, .02, .025), gold, .012); box((.46, .035, .05), (0, -.10, .07), gold, .01)
        with group((0, -.02, .055), (tilt, 0, 0)):
            screen(name, png, .86, 1.80, PH, .135, .075, GLOW, .032); prism(rrect(.20, .052, .026), .004, (0, -.0475, 1.80 - .095), M("isl", color=(0, 0, 0, 1), rough=.2), .001)
            for z, h in ((1.30, .20), (1.05, .13)): box((.014, .03, h), (.434, 0, z), PH, .004)
# ── laurel: real bay leaves, a pointed oval with a mid rib and a soft wave ──
def leafmesh(mat, k=16, bend=.22, wave=.02, seed=0):
    v, f, n = [], [], 7
    for i in range(k + 1):
        t = i / k; w = .150 * (math.sin(math.pi * t ** .86) ** .82) * (1 - .25 * t) + .006; z = -bend * t * t + .12 * t
        for j in range(n): u = j / (n - 1) * 2 - 1; v.append((u * w, t, z + .34 * abs(u) ** 1.4 * w + wave * math.sin(t * 9 + seed + (0 if u > 0 else 1.6)) * abs(u) + (.016 * (1 - t) if j == 3 else 0)))
    for i in range(k):
        for j in range(n - 1): q = i * n + j; f.append((q, q + 1, q + n + 1, q + n))
    me = bpy.data.meshes.new("laurel"); me.from_pydata(v, [], f); me.update(); me.polygons.foreach_set("use_smooth", [True] * len(f)); me.materials.append(mat.m); return me
def put(me, loc, rot, s): o = bpy.data.objects.new("pt", me); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; o.scale = (s, s, s); return o
LMS = [leafmesh(gold, bend=b, wave=w, seed=i * 1.7) for i, (b, w) in enumerate(((.18, .016), (.30, .022), (.10, .026)))]; lr = random.Random(5)
def branch(P, n, size, toward=Vector((0, -1, 0)), r=.022, end=.55):
    """A laurel branch along the points P: leaf pairs on both sides, a third row lifted towards the viewer, berries between."""
    P = [Vector(p) for p in P]; tube([tuple(p) for p in P], r, gold, taper=lambda t: 1.3 - t)
    for i in range(n):
        t = .03 + .95 * i / (n - 1); a = t * (len(P) - 1); j = min(int(a), len(P) - 2); p = P[j].lerp(P[j + 1], a - j); tan = (P[j + 1] - P[j]).normalized(); nrm = tan.cross(toward).normalized(); sz = size * (1 - (1 - end) * t ** 1.6)
        for side, lift, along, m in ((1, .10, 1.0, 1), (-1, .10, 1.0, 1), (.62, .46, 1.15, .86), (-.62, .46, 1.15, .86), (.95, -.25, .8, .9), (-.95, -.25, .8, .9)):
            d = (tan * along * lr.uniform(.9, 1.15) + nrm * side * lr.uniform(.72, .92) + toward * lift).normalized(); x = d.cross(toward).normalized(); zz = x.cross(d); o = bpy.data.objects.new("lf", lr.choice(LMS)); bpy.context.collection.objects.link(o); s = sz * m * lr.uniform(.9, 1.1)
            o.matrix_world = Matrix.Translation(p + tan * lr.uniform(-.02, .02)) @ Matrix((x, d, zz)).transposed().to_4x4() @ Matrix.Rotation(lr.uniform(-.35, .35), 4, "Y") @ Matrix.Diagonal((s, s, s, 1)); q = o.modifiers.new("s", "SOLIDIFY"); q.thickness = .016
        if i % 3 == 1:
            for sd in (-1, 1): ball(.036 * size / .5, tuple(p + nrm * sd * .07 + toward * .14), gold, seg=24)
    tip = P[-1]; d = (P[-1] - P[-2]).normalized(); o = bpy.data.objects.new("lf", LMS[0]); bpy.context.collection.objects.link(o); x = d.cross(toward).normalized(); o.matrix_world = Matrix.Translation(tip) @ Matrix((x, d, x.cross(d))).transposed().to_4x4() @ Matrix.Diagonal((size * end,) * 3 + (1,)); o.modifiers.new("s", "SOLIDIFY").thickness = .016
# ── marigold heads and loose petals ──
pm = [M(f"pet{i}", color=c, rough=.62, sss=.18, sheen=.3) for i, c in enumerate(((.90, .24, .010, 1), (.97, .40, .015, 1), (.78, .15, .006, 1)))]
def petal(mat, k=7):
    v, f = [], []
    for i in range(k + 1):
        t = i / k; w = .20 + .34 * t ** .8 - (.14 if i == k else 0); z = .22 * math.sin(t * 2.4)
        for j in range(7): u = j / 6 * 2 - 1; v.append((u * w, t, z + .12 * abs(u) + (.06 * math.sin(j * 2.6 + 1) if i > k - 2 else 0)))
    for i in range(k):
        for j in range(6): q = i * 7 + j; f.append((q, q + 1, q + 8, q + 7))
    me = bpy.data.meshes.new("petal"); me.from_pydata(v, [], f); me.update(); me.polygons.foreach_set("use_smooth", [True] * len(f)); me.materials.append(mat.m); return me
PM = [petal(m) for m in pm]; fr = random.Random(11)
def marigold(x, y, z, r, seed=0):
    q = random.Random(seed); G = 2.399963
    for i in range(230):
        t = i / 230; e = math.radians(2 + 86 * t); a = i * G; L = r * (.52 + .40 * (1 - t)); c = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))) * r * (.44 + .22 * t); o = put(PM[i % 2 if t < .75 else 2], (x + c.x, y + c.y, z + r * .34 + c.z * .95), (0, 0, 0), L * .56)
        d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e) * .9)).normalized(); o.rotation_euler = (d.to_track_quat("Y", "Z") @ Q((0, 1, 0), q.uniform(-.35, .35))).to_euler()
def scatter(n, fx, fy, fz, k=(.085, .13)):
    for _ in range(n): x, y = fx(), fy(); put(fr.choice(PM), (x, y, fz(x, y) + .016), (fr.uniform(-.15, .35), fr.uniform(-.3, .3), fr.uniform(0, tau)), fr.uniform(*k))
def wall(y, mat, w=16):
    WW, WH, WX, WZ = INK; me = bpy.data.meshes.new("wall"); me.from_pydata([(-w, 0, -2), (w, 0, -2), (w, 0, 12), (-w, 0, 12)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name="uv")
    for l in me.loops: q = me.vertices[l.vertex_index].co; uv.data[l.index].uv = ((q.x - WX) / WW + .5, (q.z - WZ) / WH + .5)
    me.update(); link(me, "wall", mat, (0, y, 0), False)
def fronds(loc, rz, n=17, L=1.5, k=1.0):
    """A palm leaf between the window and the wall: only its soft shadow shows."""
    with group(loc, (0, 0, rz), k):
        for i in range(n):
            for s in (-1, 1):
                t = i / n; b = Vector((t * 2.6, 0, .9 * math.sin(t * 2.2))); d = Vector((.55 + .5 * t, 0, s * (1 - .3 * t) - .25)).normalized(); l = L * (1 - .55 * t) * (.55 + .45 * min(1, t * 4)); nn = Vector((-d.z, 0, d.x)) * .05; me = bpy.data.meshes.new("fr"); me.from_pydata([tuple(b), tuple(b + d * l * .4 + nn), tuple(b + d * l), tuple(b + d * l * .4 - nn)], [], [(0, 1, 2, 3)]); o = link(me, "fr", key, smooth=False); o.visible_camera = o.visible_glossy = False
P_ = lambda n: os.path.join(SCR, n)

def paperwall():
    wl = M("wallp", rough=.82); t = wl.nt.nodes.new("ShaderNodeTexImage"); t.image = img(P_("ink.png")); t.interpolation = "Cubic"; t.extension = "CLIP"; wl.nt.links.new(wl.co("UV"), t.inputs[0])
    n = wl.noise(1.2, 7, .6); pap = wl.mix(wl.rng(n, .3, .7, 0, 1), (.80, .765, .69, 1), (.88, .855, .79, 1)); wl.set(color=wl.mix(t.outputs[1], pap, t.outputs[0]), rough=wl.math("SUBTRACT", .86, wl.math("MULTIPLY", t.outputs[1], .42))); wl.bump(wl.math("ADD", wl.noise(34, 5, .6), wl.math("MULTIPLY", t.outputs[1], .5)), .10, .01); return wl

GLOW = .85
if what == "stage":
    world((.80, .84, .88, 1), .30); V.exposure = .05; INK = (9.6, 6.4, .1, 2.15); wall(3.0, paperwall())
    floor = marble("floorm", .10, .55, (.46, .42, .34, 1), (.80, .785, .74, 1), True); box((30, 14, .2), (0, -3.4, -.1), floor, 0)
    for w, d, z0, y, x in ((5.9, 3.5, 0, .75, .55), (4.5, 2.3, .24, 1.15, .45)):
        box((w, d, .205), (x, y, z0 + .035 + .1025), step, .014); box((w - .03, d - .03, .035), (x, y, z0 + .0175), gold, .003)
    Z1, Z2 = .24, .48
    laptop(P_("ui-wide.png"), (.02, .92, Z2), .16, .92); phone(P_("ui-phone.png"), (1.42, -.30, Z1), -.20, 1.06)
    LC = Vector((.48, 2.35, 1.95)); R = 2.02
    for s in (-1, 1): branch([LC + Vector((s * math.sin(a) * R, 0, -math.cos(a) * R)) for a in [math.radians(4 + 150 * i / 40) for i in range(41)]], 34, .60)
    marigold(-1.30, -.50, Z1, .23, 1); marigold(-.92, -.72, Z1, .17, 2); marigold(2.35, .02, Z1, .18, 3); marigold(-2.35, -3.6, 0, .30, 4)
    zz = lambda x, y: Z1 if y > -.98 and -2.35 < x < 3.4 else 0
    scatter(16, lambda: fr.uniform(-2.2, -.4), lambda: fr.uniform(-1.6, -.4), zz); scatter(14, lambda: fr.uniform(.5, 3.2), lambda: fr.uniform(-1.7, -.6), zz); scatter(9, lambda: fr.uniform(-2.6, 3.0), lambda: fr.uniform(-3.4, -2.2), lambda x, y: 0, (.10, .16))
    sun((.70, .70, -.62), 4.6, (1, .82, .58), 1.6); fronds((-5.2, -3.0, 4.4), .3, k=1.35); fronds((-6.4, -2.2, 3.0), .1, k=1.1)
    area((5.0, -2.8, 3.4), (.5, .8, 1.2), 2.4, 70, (.88, .95, 1)); area((-3.2, -5.6, 3.0), (.4, .8, 1.2), 2.2, 80, (1, .93, .82)); area((.5, 1.7, 5.4), (.5, 2.4, 1.9), 1.6, 70, (1, .86, .62))
    camera((.95, -9.6, 2.30), (.12, .6, 1.52), 57, fstop=3.6, focus=(.9, .2, 1.2))
elif what in ("desk", "desk-m"):
    m_ = what == "desk-m"; GLOW = 0.0; world((.74, .80, .86, 1), .22); V.exposure = .10; INK = (1, 1, 0, 0)
    wl = M("plaster", rough=.88); n = wl.noise(.8, 8, .6); wl.set(color=wl.mix(wl.rng(n, .3, .7, 0, 1), (.62, .54, .42, 1), (.74, .67, .54, 1))); wl.bump(wl.math("ADD", wl.noise(5, 8, .65), wl.math("MULTIPLY", wl.noise(40, 4, .6), .25)), .22, .03); wall(3.6, wl)
    top = marble("deskm", .05, .8, (.50, .38, .16, 1), (.010, .012, .011, 1), True); blk = P_("ui-phone.png")
    if m_:
        box((9, 4.2, .16), (0, 1.0, -.08), top, .02); box((9, .06, .05), (0, -1.12, -.16), gold, .01)
        box((3.6, 1.7, 1.30), (0, 1.75, .65), marble("plinth", .07, .9, (.44, .40, .32, 1), (.86, .845, .80, 1), True), .02); box((3.62, 1.72, .035), (0, 1.75, 1.18), gold, .004)
        laptop(P_("ui-wide.png"), (0, 1.55, 1.30), 0, .72, open_=0.0, D0=1.5); phone(blk, (.07, -.35, 0), 0, 1.0, tilt=0.0)
        marigold(-.86, -.55, 0, .16, 1); marigold(.86, -.80, 0, .13, 2); scatter(12, lambda: fr.uniform(-1, 1), lambda: fr.uniform(-1.05, -.6), lambda x, y: 0, (.07, .10))
        camera((0, -11, 1.62), (0, 0, 1.62), 98, fstop=8, focus=(0, -.35, 1), shift=(0, -.02))
    else:
        box((16, 4.6, .16), (0, 1.2, -.08), top, .02); box((16, .06, .06), (0, -1.12, -.15), gold, .01)
        laptop(P_("ui-wide.png"), (-.72, .80, 0), 0, 1.0, open_=0.0, D0=1.95); phone(blk, (1.62, -.42, 0), 0, 1.02, tilt=0.0)
        with group((-2.98, .10, 0), (0, 0, .4), .62): davara()
        steam((-2.98, .06, .66), .5, .9, .16, 3)
        branch([Vector((2.55, .9, .06)) + Vector((.9 * t, -.9 * t, .05 * math.sin(t * 3))) * 1.5 for t in [i / 12 for i in range(13)]], 15, .40, toward=Vector((0, -.35, 1)).normalized())
        marigold(2.62, -.45, 0, .17, 1); marigold(-2.30, -.72, 0, .13, 2)
        scatter(10, lambda: fr.uniform(-3.4, -1.9), lambda: fr.uniform(-1.05, -.5), lambda x, y: 0, (.07, .10)); scatter(9, lambda: fr.uniform(2.1, 3.4), lambda: fr.uniform(-1.05, -.6), lambda x, y: 0, (.07, .10))
        camera((0, -11, 1.42), (0, 0, 1.42), 60, fstop=5.6, focus=(1.6, -.42, 1), shift=(0, -.055))
    sun((.80, .62, -.52), 4.2, (1, .80, .54), 1.4); fronds((-5.0, -2.4, 3.6), .2, k=1.3); fronds((-3.6, -1.8, 4.4), .35, k=1.2)
    area((4.6, -4.2, 3.6), (.3, .4, .8), 2.4, 90, (.88, .95, 1)); area((-3.6, -5.4, 2.6), (0, .5, .8), 2.2, 80, (1, .92, .80))
else:
    world((.70, .78, .84, 1), .25); V.exposure = .10
    top = marble("greenm", .05, .8, (.55, .42, .16, 1), (.003, .055, .020, 1), True); box((14, 14, .2), (0, 0, -.1), top, 0)
    phone(P_("ui-phone.png"), (.18, -.95, .05), -.42, 1.0, tilt=0.0, rest=False, rx=-math.pi / 2)
    branch([Vector((-1.75, -.9, .07)) + Vector((.55 * t + .25 * math.sin(t * 2.4), 2.5 * t, .10 * math.sin(t * 3))) for t in [i / 16 for i in range(17)]], 21, .46, toward=Vector((0, -.2, 1)).normalized())
    marigold(1.55, .75, 0, .25, 1); marigold(1.30, -.62, 0, .17, 2)
    scatter(16, lambda: fr.uniform(-1.6, 2.0), lambda: fr.uniform(-1.3, 1.6), lambda x, y: 0, (.08, .12))
    sun((.72, .30, -.66), 4.4, (1, .82, .58), 1.3); area((-2.4, 3.0, 3.0), (0, 0, 0), 1.6, 70, (1, .92, .80)); area((3.0, -2.8, 3.0), (0, 0, 0), 1.8, 60, (.88, .95, 1))
    camera((-.55, -3.55, 3.0), (.10, .02, 0), 62, fstop=3.2, focus=(.2, -.2, .1))

def rects():
    """Where each screen sits in the picture, in percent: the page lays the live project there."""
    bpy.context.view_layer.update(); r = {}
    for n, o in FL.items():
        q = [world_to_camera_view(SCN, SCN.camera, o.matrix_world @ v.co) for v in o.data.vertices]; x, y = [p.x for p in q], [p.y for p in q]; r[n] = dict(left=round(min(x) * 100, 3), top=round((1 - max(y)) * 100, 3), width=round((max(x) - min(x)) * 100, 3), height=round((max(y) - min(y)) * 100, 3))
    return r
def finish(path):
    render(path)
    if what.startswith("desk"): _json.dump(rects(), open(path[:-4] + ".json", "w")); print("RECTS", rects()); return
    # crisp screens: once with only the drawings lit, once plain white as the mask, then both laid over the picture
    for o in list(SCN.objects):
        if o.type == "LIGHT": bpy.data.objects.remove(o, do_unlink=True)
    for n in SCN.world.node_tree.nodes:
        if n.type == "BACKGROUND": n.inputs[1].default_value = 0; n.inputs[0].default_value = (0, 0, 0, 1)
    scr = set(o.data.materials[0].name for o in FL.values())
    for m in bpy.data.materials:
        if m.name in scr: b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Emission Strength"].default_value = 1; b.inputs["Specular IOR Level"].default_value = 0; b.inputs["Coat Weight"].default_value = 0; continue
        if not m.use_nodes: continue
        nt = m.node_tree; k = nt.nodes.new("ShaderNodeEmission"); k.inputs[0].default_value = (0, 0, 0, 1); out_ = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"); [nt.links.remove(l) for l in list(out_.inputs[0].links)]; nt.links.new(k.outputs[0], out_.inputs[0])
    V.view_transform = "Standard"; V.look = "None"; V.exposure = 0; c = SCN.cycles; c.use_denoising = False; c.samples = 160; c.use_adaptive_sampling = False; c.max_bounces = 0
    render(path[:-4] + "-s.png")
    for m in bpy.data.materials:
        if m.name in scr: b = m.node_tree.nodes["Principled BSDF"]; [m.node_tree.links.remove(l) for l in list(b.inputs["Emission Color"].links)]; b.inputs["Emission Color"].default_value = (1, 1, 1, 1)
    render(path[:-4] + "-m.png")
    def px(p): i = bpy.data.images.load(p); i.colorspace_settings.name = "Non-Color"; a = np.empty(len(i.pixels), np.float32); i.pixels.foreach_get(a); return i, a.reshape(-1, 4)
    I, A = px(path); _, S = px(path[:-4] + "-s.png"); _, Mk = px(path[:-4] + "-m.png"); k = Mk[:, :1]; lin_k = np.where(k <= .04045, k / 12.92, ((k + .055) / 1.055) ** 2.4)
    lin2 = lambda s: np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4); enc = lambda l: np.where(l <= .0031308, l * 12.92, 1.055 * np.maximum(l, 1e-9) ** (1 / 2.4) - .055)
    R = enc(lin2(A[:, :3]) * (1 - lin_k) + lin2(S[:, :3]) * TINT + 0); A[:, :3] = np.clip(R, 0, 1); I.pixels.foreach_set(A.ravel()); I.filepath_raw = path; I.file_format = "PNG"; I.save(); print("LAID", path)
TINT = np.array((.97, .955, .925), np.float32)
