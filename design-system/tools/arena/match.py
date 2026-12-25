"""Your matches (Arena): one bright scene for every card, whoever won. Same sunlit marble and sword as the match format pictures.
blender -b --factory-startup -P match.py -- <scene|hall|hall-m|sword|glb|you|rival|crown> <out> <width> <spp>
scene = marble hall, sword in the middle, two equal plinths. you / rival = the digits 0 to 9 in ten equal cells: emerald for you, black for the other player, both in gold.
hall / hall-m = the same place for the match page, wide and for phones, without the sword: two live ones fight there (glb = that sword as a model). sword = one sword to drag across the two builds.
crown = the only thing that changes sides. Founder, 2026-12-25: a dark half, grey numbers and a lower step for the loser were rejected as discouraging."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); what, out, w, spp = sys.argv[sys.argv.index("--") + 1:][:4]; w = int(w); F = os.path.join(HERE, "../formats/formats.py")
sys.argv = [F, "--", "battle", "", out, spp]; mode = what; g = globals(); g["__file__"] = F; exec(compile(open(F).read().split("# ── 1. Build Duel")[0], F, "exec"), g)
sys.path.append(os.path.join(HERE, "../keyart")); import kit3 as K; what = mode
CELL, TALL = 1.36, 2.40
h = {"scene": round(w * .75), "crown": round(w * .78), "hall": round(w * 5 / 12), "hall-m": round(w * 1.2), "sword": round(w * 2.02)}.get(what) or round(w * TALL / (CELL * 10))
SC.render.resolution_x, SC.render.resolution_y = w, h; pic = what in ("scene", "hall", "hall-m"); SC.render.film_transparent = not pic; SC.render.image_settings.color_mode = "RGB" if pic else "RGBA"; SC.cycles.adaptive_threshold = .012; SC.view_settings.exposure = -.05 if pic else .0
gold = metal("gold", (1.0, .60, .165, 1), .12, .2, 3.0, scratches=False)
def studio(top, low, k, mid=.75):
    """Seen only in reflections: bright above, deep below, so gold gets light and dark and never looks like clay."""
    world(strength=k); nt = SC.world.node_tree; q = M.__new__(M); q.m, q.nt, q.b = SC.world, nt, None; z = q.n("SeparateXYZ", 2, None, i0=q.n("TexCoord", "Generated")); nt.links.new(q.ramp(q.rng(z, -.6, .8, 0, 1), [(0, low), (.22, tuple(c * 1.8 for c in low[:3]) + (1,)), (.40, tuple(c * mid for c in top[:3]) + (1,)), (.62, top), (1, tuple(c * .5 for c in top[:3]) + (1,))]), nt.nodes["Background"].inputs[0])

if what in ("you", "rival"):
    font = bpy.data.fonts.load(HERE + "/../../../portal/public/fonts/saira-extra-condensed-800-latin.woff2"); you = what == "you"
    face = K.enamel("face", (.0006, .052, .015, 1), (.004, .30, .075, 1), None, .16) if you else K.enamel("face", (.0035, .0045, .004, 1), (.016, .021, .018, 1), None, .16)
    z = face.n("SeparateXYZ", 1, None, i0=face.co("Object")); face.set(color=face.mix(face.rng(z, .1, 2.1, 0, 1), *(((.0010, .115, .030, 1), (.007, .50, .125, 1)) if you else ((.004, .005, .0045, 1), (.022, .028, .025, 1)))))
    def text(d, mt, dep, off, bev, x, y=0.0, res=5):
        c = bpy.data.curves.new("n", "FONT"); c.body = d; c.font = font; c.align_x = "CENTER"; c.size = 4.2; c.extrude = dep; c.offset = off; c.bevel_depth = bev; c.bevel_resolution = res; c.resolution_u = 32; c.materials.append(mt.m)
        o = bpy.data.objects.new("n", c); bpy.context.collection.objects.link(o); a = math.radians(-11 if you else 11); o.rotation_euler = (pi / 2, 0, a); o.location = (x + math.sin(a) * -y * -1, math.cos(a) * y, 0)
    for i in range(10):
        x = (i - 4.5) * CELL; text(str(i), gold, .10, -.030, .045, x)      # one round gold body
        text(str(i), face, .105, -.074, .028, x, -.036, 3)                 # one smooth enamel face, a little proud of it
    L = CELL * 10; studio((1.5, 1.40, 1.20, 1), (.22, .15, .07, 1), .9, .30)
    K.reflector((0, -6.5, 7.0), (0, 0, 1.2), L * 2.4, 5.5, 3.6, (1, .98, .93, 1), pi / 2, (.05, .95), .10); K.reflector((0, -9, -1.0), (0, 0, 1.0), L * 2.4, 1.6, .8, (1, .93, .80, 1), pi / 2, (.1, .9), .2)
    for s, e in ((-1, 5.0), (1, 5.0)): K.reflector((s * 13, -5.5, 2.6), (0, 0, 1.0), 5, 7, e, (1, .97, .92, 1), 0, (.1, .9), .2)
    for x in range(-6, 7, 2): area((x - 1.6, -5, 5.5), (x, 0, 1.2), 1.6, 130, (1, .95, .86), visible=False)
    camera((0, -20, 1.6), (0, 0, 1.05), ortho=CELL * 10)
elif what == "crown":
    # a crown you can read at thumbnail size: one solid gold wall, five wide points in front, pearls of gold on top, an emerald cap inside
    N, S = 8, 40; seg = N * S; vel = M("vel", color=(.002, .13, .036, 1), rough=.55, sheen=.7, sheenr=.35, sheenc=(.12, .7, .28, 1)); v, f = [], []; rows = 26
    def top(a): t = abs(((a / tau * N) % 1) - .5) * 2; return .46 + .62 * t ** 1.25                      # height of the wall: point at t = 1, valley at t = 0
    for i in range(seg):
        a = i / seg * tau; H = top(a)
        for j in range(rows + 1): t = j / rows; zz = t * H; r = .86 + .20 * (zz / 1.08) ** 1.5; v.append((math.sin(a) * r, -math.cos(a) * r, zz))
    n = rows + 1
    for i in range(seg):
        for j in range(rows): q = (i + 1) % seg; f.append((i * n + j, q * n + j, q * n + j + 1, i * n + j + 1))
    me = bpy.data.meshes.new("wall"); me.from_pydata(v, [], f); me.update(); o = link(me, "wall", gold); m = o.modifiers.new("t", "SOLIDIFY"); m.thickness = .075; m.offset = 0; b = o.modifiers.new("b", "BEVEL"); b.width = .02; b.segments = 3; b.limit_method = "ANGLE"
    for z0, r0, k in ((.03, .90, .055), (.36, .915, .042)): torus(r0, k, (0, 0, z0), gold, a=160, b=20)
    band = paint("band", (.002, .10, .028, 1), .14, 1.0); lathe([(.895, .07), (.902, .20), (.912, .325)], (0, 0, 0), band, 160)
    gem = emerald()
    for i in range(N):
        a = i / N * tau; r = 1.045; ball(.105, (math.sin(a) * r, -math.cos(a) * r, 1.14), gold)
        for d, k in ((a, .098), (a + pi / N, .062)):
            r = .925; e = ball(k, (math.sin(d) * r, -math.cos(d) * r, .20), gem if k > .09 else gold, 1.0); torus(k * 1.12, .02, (math.sin(d) * (r - .01), -math.cos(d) * (r - .01), .20), gold, (pi / 2, 0, d), 40, 10)
    ps = [(.84, .30)] + [(.84 * math.cos(i / 20 * pi / 2) * (1.0), .30 + .52 * math.sin(i / 20 * pi / 2)) for i in range(1, 21)]; c = lathe(ps, (0, 0, 0), vel, 160)
    for p in c.data.vertices: a = math.atan2(p.co.x, -p.co.y); p.co.z += .035 * math.cos(a * N) * math.hypot(p.co.x, p.co.y)
    studio((1.5, 1.40, 1.20, 1), (.22, .15, .07, 1), .9); K.reflector((-3.2, -5, 3.2), (0, 0, .6), 2.2, 6, 5.5, (1, .98, .93, 1), 0, (.1, .9), .2); K.reflector((3.4, -5, 2), (0, 0, .6), 1.0, 6, 4, (1, .98, .95, 1), 0, (.1, .9), .2); K.dark((1.5, -7, .8), (0, 0, .6), .5, 5)
    area((-2, -4, 5), (0, 0, .5), 1.4, 170, (1, .94, .82), visible=False); camera((0, -12, 2.3), (0, 0, .60), ortho=2.42)
elif what in ("sword", "glb"):
    steel = M("steel2", color=(.86, .87, .88, 1), metal=1.0, rough=.20); greatsword(GRIP_G, w=.185, gem=emerald())
    if what == "glb":
        ob = [o for o in bpy.data.objects if o.type in ("MESH", "CURVE")]; bpy.ops.object.select_all(action="DESELECT")
        for o in ob: o.select_set(True)
        bpy.context.view_layer.objects.active = ob[0]; bpy.ops.object.convert(target="MESH"); bpy.ops.object.join(); o = bpy.context.object
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_texcoords=False, export_yup=True); print("tris", sum(len(p.vertices) - 2 for p in o.data.polygons), [m.name for m in o.data.materials]); sys.exit()
    studio((1.5, 1.40, 1.20, 1), (.22, .15, .07, 1), .8, .6); K.reflector((-3, -5, 2), (0, 0, 2), 1.4, 7, 4.5, (1, .98, .93, 1), 0, (.1, .9), .2); K.reflector((3.4, -5, 2), (0, 0, 2), .8, 7, 3, (1, .98, .95, 1), 0, (.1, .9), .2)
    area((-2, -4, 6), (0, 0, 2.5), 1.4, 220, (1, .94, .82), visible=False); camera((0, -14, 1.95), (0, 0, 1.95), ortho=3.96)
else:
    WIDE = {"hall": 7.2}.get(what, 4.0); PX = 2.55 if what == "hall" else 1.12; AR, AZ = (.86, 2.45) if what == "hall-m" else (1.05, 1.55); arches = [i * 2.24 + 1.12 for i in range(-3, 3)] if what == "hall-m" else [i * 3.1 for i in range(-2, 3)]
    wall = marble("wall", .30, .7, (.70, .55, .34, 1), (.90, .80, .62, 1)); floor = marble("floor", .06, .6, (.50, .44, .34, 1), (.86, .83, .77, 1)); em = K.enamel("em", (.0008, .060, .017, 1), (.005, .28, .070, 1), None, .2)
    # a calm wall with three arches, out of focus
    Y = 3.6; arcs = []
    for x in arches: arcs.append([(x + AR, -.01)] + [(x + AR * math.cos(i / 40 * pi), AZ + AR * math.sin(i / 40 * pi)) for i in range(41)] + [(x - AR, -.01)])
    prism([(-12, -.02), (12, -.02), (12, 9), (-12, 9)], .5, (0, Y, 0), wall, .03, 3, holes=[a[::-1] for a in arcs]); box((24, .1, 10), (0, Y + 1.15, 4.5), wall, 0)
    for x in arches:
        tube([(x + (AR + .11) * math.cos(i / 60 * pi), Y - .27, AZ + (AR + .11) * math.sin(i / 60 * pi)) for i in range(61)], .03, gold, res=8)
        for s in (-1, 1): tube([(x + s * (AR + .11), Y - .27, 0), (x + s * (AR + .11), Y - .27, AZ)], .03, gold, res=8)
    box((24, .2, .25), (0, Y - .3, .125), wall, .02); box((24, .06, .03), (0, Y - .4, .265), gold, .008)
    box((24, 16, .4), (0, -2.5, -.2), floor, 0); ring(2.55, 2.75, em, .004, (0, .4, 0)); [ring(r, r + .03, gold, .006, (0, .4, 0)) for r in (2.52, 2.75)]
    for s in (-1, 1):
        x = s * PX; prism(rrect(1.56, .92, .10), .17, (x, 0, .085), wall, .016, axis="Z"); prism(rrect(1.60, .96, .11), .030, (x, 0, .172), gold, .010, axis="Z"); prism(rrect(1.54, .90, .09), .030, (x, 0, .195), wall, .008, axis="Z"); box((1.36, .02, .055), (x, -.462, .088), em, .004)
    if what == "scene":
        k = .60; steel = M("steel2", color=(.86, .87, .88, 1), metal=1.0, rough=.20)
        with group((0, 0, .10), (0, 0, 0), k): greatsword(GRIP_G, w=.185, gem=emerald())
        lathe([(0, .10), (.17, .10), (.19, .085), (.19, .055), (.25, .045), (.26, 0)], (0, 0, 0), black, 96); torus(.175, .012, (0, 0, .10), gold, a=96, b=12); torus(.245, .010, (0, 0, .045), gold, a=96, b=12)
    petals([(rn.uniform(-.55, .55) * WIDE, rn.uniform(-.9, -.55), 0) for _ in range(11)] + [(rn.uniform(-.6, .6) * WIDE, rn.uniform(.7, 2.6), 0) for _ in range(16)], .10)
    world(exr="courtyard", strength=.42, rot=1.2); sun((.62, .74, -.60), 4.6, (1, .80, .54), 1.2); area((-3, -5, 5), (0, .4, 1), 3, 240, (1, .97, .92), visible=False); K.reflector((-2.5, -6, 1.6), (0, 0, 1), 3, 6, 2.4, (1, .97, .9, 1), 0, (.1, .9), .2)
    for x in (-3.4, -1.2, 1.1, 3.5): b = box((.34, .3, 16), (x - 5.2, -6.2, 6), black, 0); b.visible_camera = b.visible_glossy = False  # soft bars of shadow on the wall
    D, EYE, FOOT = 14, 1.5, .32; HI = WIDE * h / w; BIG = max(WIDE, HI)
    camera((0, -D, EYE), (0, 0, EYE), 36 * D / BIG, fstop=.9, focus=(0, -.1, 1.0), shift=(0, (HI / 2 - FOOT - EYE) / BIG)); print("numbers stand at", (FOOT + .21) / WIDE, "of the width from the foot, x", .5 - PX / WIDE)
render(out)
