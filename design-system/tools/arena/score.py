"""Score pictures for the Arena results.
blender -b --factory-startup -P score.py -- <gold-l|gold-r|steel-l|steel-r|blade|win|loss|sides|crown> <out.png> <width> <spp>
gold/steel = one transparent strip, ten equal cells, so the page can write any score; -l and -r turn towards the blade in the middle.
sides      = small result cards: the winner's half is daylight, emerald and gold and has a step to stand on, the other half is dark stone. The page mirrors it.
crown      = the crown that sits on the winning score.
win/loss   = the stage: a half ring in points stands on the floor, its centre is the point of the blade. The page turns the blade over it.
Stage numbers for the page (parts of the width, picture is 2:1): see SCALE at the bottom of the file. pack.mjs cuts everything up."""
import sys, os
T = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); sys.path[:0] = [T + "/ascent", T + "/ascent/realms", T + "/keyart"]
import kit
from lib import *
import worlds as W, hero as H
import kit3 as K
what, out, w, spp = sys.argv[sys.argv.index("--") + 1:][:4]; w = int(w); digits = what[:4] in ("gold", "stee"); clear = digits or what in ("blade", "crown")
CELL, TALL = 1.36, 2.40
h = {"blade": round(w * 3.6), "win": round(w * .5), "loss": round(w * .5), "sides": w, "crown": round(w * .8)}.get(what) or round(w * TALL / (CELL * 10))
s = reset(w, h, int(spp), alpha=clear, exposure=0, look="AgX - Medium High Contrast", threads=int(os.environ.get("THREADS", 7)))
s.cycles.adaptive_threshold = .012
if clear: s.view_settings.view_transform = "Standard"; s.view_settings.look = "None"
FONT = bpy.data.fonts.load(T + "/../../portal/public/fonts/saira-extra-condensed-800-latin.woff2")

gold = metal("gold", F_GOLD, .15, .22, 3.0, scratches=False); steel = metal("blade", (.80, .81, .82, 1), .11, .12, 5, scratches=False); black = metal("black", (.045, .048, .050, 1), .22, .08, 4, scratches=False)
emer = M("emer", color=(.002, .115, .035, 1), rough=.16, coat=1.0, coatr=.03); gem = M("gem", color=(.005, .42, .11, 1), rough=.03, trans=.55, ior=1.6, coat=1, coatr=.02, emit=(0, .20, .05, 1), es=.35)
kit.MATS.clear(); kit.MATS.update(gold=gold, blade=steel, steel=steel, iron=black, enamel=emer, gem=gem, green=emer, leather=black)

def text(body, size, mt, loc, rot=(math.pi / 2, 0, 0), dep=.02, off=0.0, bev=0.0, res=0, mid=False):
    c = bpy.data.curves.new("n", "FONT"); c.body = body; c.font = FONT; c.align_x = "CENTER"; c.size = size; c.extrude = dep; c.bevel_depth = bev; c.bevel_resolution = res; c.offset = off; c.resolution_u = 32; c.materials.append(mt.m)
    if mid: c.align_y = "CENTER"
    o = bpy.data.objects.new("n", c); bpy.context.collection.objects.link(o); o.rotation_euler = rot; o.location = loc; return o

def slate(name, rough):
    """Dark honed stone: soft clouds, a few pale hairlines."""
    m = M(name); co = m.n("NewGeometry", "Position"); c = m.noise(.7, 9, .62, .6, co); v = m.math("ABSOLUTE", m.math("SUBTRACT", m.noise(.42, 7, .5, .8, co), .5))
    k = m.mix(m.rng(c, .32, .70, 0, 1), (.014, .019, .017, 1), (.040, .050, .046, 1)); m.set(color=m.mix(m.rng(v, 0, .004, .30, 0), k, (.16, .18, .17, 1)), rough=m.rng(c, .3, .7, rough, rough + .10), coat=.3, coatr=.06); return m

def ground(top, low):
    """Studio seen only in reflections: light from above, dark below."""
    nt = s.world.node_tree; q = M.__new__(M); q.m, q.nt, q.b = s.world, nt, None; z = q.n("SeparateXYZ", 2, None, i0=q.n("TexCoord", "Generated")); nt.links.new(q.ramp(q.rng(z, -.5, .9, 0, 1), [(0, low), (.45, tuple((a + b) * .3 for a, b in zip(top, low))[:3] + (1,)), (1, top)]), nt.nodes["Background"].inputs[0])

if digits:
    au = what.startswith("gold"); turn = -13 if what.endswith("l") else 13
    F0, low, lit = ((1.0, .74, .33, 1), (.86, .47, .115, 1), (1.0, .84, .50, 1)) if au else ((.50, .53, .54, 1), (.13, .145, .15, 1), (.80, .82, .83, 1))
    # satin face: fine upright brush marks, a slow cloud, light at the top and deep at the foot
    face = M("face", metal=1.0); co = face.co("Object"); z = face.n("SeparateXYZ", 1, None, i0=co); brush = face.n("TexNoise", 0, None, Vector=face.n("Mapping", 0, None, Vector=co, Scale=(70, 2.2, 20)), Scale=1.0, Detail=5, Roughness=.65); cloud = face.noise(1.1, 4, .5, .3, co)
    face.set(color=face.mix(face.rng(z, .05, 2.0, 0, 1), low, F0), rough=face.math("ADD", face.rng(cloud, .3, .7, .25, .33), face.rng(brush, .3, .7, -.04, .05))); face.bump(brush, .10, .004)
    edge = metal("edge", lit, .085, .03, 3.0, scratches=False); side = metal("side", tuple(c * .55 for c in F0[:3]) + (1,), .24, .25, 3.0, low, False); cut = metal("cut", tuple(c * .30 for c in F0[:3]) + (1,), .30, .2, 3.0, low, False)
    for i in range(10):
        r = (math.pi / 2, 0, math.radians(turn)); p = ((i - 4.5) * CELL, 0, 0)
        text(str(i), 4.2, side, p, r, .20)                                   # body
        text(str(i), 4.2, edge, p, r, .200, -.046, .046, 0)                  # wide polished chamfer
        text(str(i), 4.2, cut, p, r, .249, -.066)                            # thin dark groove inside it
        text(str(i), 4.2, edge, p, r, .250, -.112, .026, 0); text(str(i), 4.2, face, p, r, .279, -.112)  # raised face with its own small chamfer
    ground((1.25, 1.20, 1.10, 1) if au else (.95, .97, 1.0, 1), (.16, .13, .09, 1) if au else (.07, .075, .08, 1)); L = CELL * 10  # a bright room, so the faces read as polished metal and not as bronze
    K.reflector((0, -6.5, 7.5), (0, 0, 1.2), L * 2.4, 6.5, 3.4, (1, .98, .93, 1), math.pi / 2, (.05, .95), .10)
    K.reflector((0, -9, -1.2), (0, 0, 1.0), L * 2.4, 2.2, .7, (1, .95, .86, 1), math.pi / 2, (.1, .9), .2)
    for sd, e in ((-1, 5.5), (1, 3.0)): K.reflector((sd * 13, -5.5, 2.6), (0, 0, 1.0), 6, 7, e, (1, .97, .92, 1), 0, (.1, .9), .2)
    for x in range(-6, 7, 3): area((x - 1.6, -4.4, 5.2), (x, 0, 1.2), 1.8, 120, (1, .96, .88), visible=False)
    camera((0, -20, 1.75), (0, 0, 1.05), ortho=CELL * 10)
elif what == "blade":
    H.forged(); ground((.40, .41, .41, 1), (.03, .03, .03, 1))
    K.reflector((-2.6, -2.6, .4), (0, 0, -.3), 1.5, 4.5, 6.0, (1, .98, .94, 1), 0, (.1, .9), .2); K.reflector((2.4, -2.0, .2), (0, 0, -.3), .8, 4.0, 2.6, (.92, .97, 1, 1), 0, (.1, .9), .25); K.reflector((0, -3, 3.2), (0, 0, 0), 3, 1.6, 4.0)
    area((-1.6, -2.4, 1.2), (0, 0, -.3), .8, 40, (1, .97, .9), 1.8, visible=False)
    camera((0, -6, .1), (0, 0, -.34), ortho=1.42)
elif what == "crown":
    red = M("cap", color=(.004, .16, .045, 1), rough=.6, sheen=.6, sheenr=.4, sheenc=(.1, .6, .25, 1))
    lathe([(.86, 0), (.93, .02), (.95, .08), (.90, .12), (.90, .30), (.95, .34), (.93, .40), (.86, .42)], (0, 0, 0), gold, 128)
    for i in range(48): a = i / 48 * math.tau; bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=.034, location=(math.cos(a) * .955, math.sin(a) * .955, .08)); bpy.context.object.data.materials.append(gold.m); bpy.ops.object.shade_smooth()
    N = 8
    for i in range(N):
        a = -math.pi / 2 + i / N * math.tau; big = i % 2 == 0; hh = 1.10 if big else .78; ww = .30 if big else .24
        P = [(-ww, 0), (ww, 0), (ww * .30, hh * .62), (ww * .16, hh * .80), (0, hh), (-ww * .16, hh * .80), (-ww * .30, hh * .62)]
        o = K.solid(P, [(.03, .03), (0, .015), (0, -.015), (.03, -.045)], gold, .004); o.location = (math.cos(a) * .90, math.sin(a) * .90, .36); o.rotation_euler = (0, 0, a + math.pi / 2)
        b = Vector((math.cos(a), math.sin(a), 0)) * .90 + Vector((0, 0, .36 + hh + .05)); bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=.10 if big else .075, location=b); bpy.context.object.data.materials.append(gold.m); bpy.ops.object.shade_smooth()
        kit.MATS["g2"] = gem; g = H.gem(.115 if big else .085, (0, 0, 0), "g2", .8, 1.2); g = g or bpy.context.object
        if g: g.location = (math.cos(a) * .965, math.sin(a) * .965, .21); g.rotation_euler = (g.rotation_euler[0], g.rotation_euler[1], a + math.pi / 2)
    ground((1.25, 1.20, 1.10, 1), (.16, .13, .09, 1)); K.reflector((-3.5, -5, 3), (0, 0, .7), 2.5, 6, 5, (1, .98, .93, 1), 0, (.1, .9), .2); K.reflector((3.5, -5, 2), (0, 0, .7), 1.2, 6, 3, (.95, 1, .97, 1), 0, (.1, .9), .2); area((-2, -4, 5), (0, 0, .6), 1.5, 160, (1, .95, .85), visible=False)
    camera((0, -12, 2.6), (0, 0, .82), ortho=2.4)
elif what == "sides":
    # x < 0 is the winner's side. The stones meet on a gold seam under the blade.
    day = W.marble("day", .20, .6, (.50, .45, .36, 1), (.88, .86, .81, 1), True); dayf = W.marble("dayf", .07, .5, (.46, .41, .32, 1), (.86, .84, .79, 1), True); night = slate("night", .34); nightf = slate("nightf", .12)
    zinc = metal("zinc", (.30, .32, .32, 1), .24, .15, 3, scratches=False); em = K.enamel("em", (.0008, .050, .015, 1), (.008, .34, .085, 1), None, .20); dull = M("dull", color=(.012, .015, .014, 1), rough=.22, coat=1, coatr=.05)
    for i in range(-5, 5):
        x = i * .94 + .47; l = x < 0; lathe([(.42, -.1), (.42, 7)], (x, 2.6, 0), day if l else night, 96); box((.035, .05, 7), (x + .47, 2.54, 3.5), gold if l or i == -1 else zinc, .006)
    for sd, wl, fl in ((-1, day, dayf), (1, night, nightf)): box((8, .3, 8), (sd * 4.0, 2.95, 3.5), wl, 0); box((8, 12, .4), (sd * 4.0, -3.1, -.2), fl, 0); box((8, .16, .22), (sd * 4.0, 2.12, .11), wl, .02)
    box((.05, 12, .02), (0, -3.1, .004), gold, .004)
    # the arch: emerald over the winner, black over the other
    R, B, Z0, Y = 1.92, .30, 1.20, .75
    def half(r0, r1, dep, mt, bev, sd): 
        a = [math.pi / 2 * i / 60 for i in range(61)]; o = [(r1, 0)] + [(math.cos(t) * r1, Z0 + math.sin(t) * r1) for t in a]; q = [(r0, 0)] + [(math.cos(t) * r0, Z0 + math.sin(t) * r0) for t in a]; P = [(sd * x, z) for x, z in o + q[::-1]]; prism(P if sd > 0 else P[::-1], dep, (0, Y, 0), mt, bev, 3)
    for sd, fill, ln in ((-1, em, gold), (1, dull, zinc)):
        half(R - B / 2, R + B / 2, .26, black, .01, sd); half(R - B / 2 + .03, R + B / 2 - .03, .30, fill, .004, sd)
        for r in (R - B / 2, R + B / 2): half(r - .024, r + .024, .35, ln, .018, sd)
        box((.52, .50, .10), (sd * R, Y, .05), black, .015); box((.48, .46, .035), (sd * R, Y, .115), ln, .01)
    kit.MATS["g2"] = gem; H.gem(.17, (0, Y - .16, Z0 + R), "g2", .8, 1.15); H.ring(.185, .024, (0, Y - .13, Z0 + R), "gold")
    # the step under the winning score
    box((1.98, .98, .30), (-1.13, 0, .15), day, .02); box((2.02, 1.02, .05), (-1.13, 0, .30), gold, .012); box((1.96, .96, .02), (-1.13, 0, .322), day, .004); box((1.72, .03, .12), (-1.13, -.487, .15), em, .004)
    lathe([(0, .030), (.15, .030), (.17, .022), (.19, 0)], (0, 0, 0), gold, 64); lathe([(0, .034), (.10, .034), (.10, 0)], (0, 0, 0), black, 48)
    ground((.55, .60, .66, 1), (.30, .27, .22, 1)); s.world.node_tree.nodes["Background"].inputs[1].default_value = .42
    area((-3.6, -4.2, 5.6), (-1.35, .8, 1.3), 1.0, 330, (1, .90, .72), spread=52, visible=False); area((-1.1, -2.6, 5.2), (-1.13, .2, .3), .6, 110, (1, .86, .62), spread=50, visible=False); area((4.6, -3.5, 4.5), (1.5, 1.6, 1.4), 1.6, 130, (.70, .86, 1), spread=60, visible=False)
    s.view_settings.exposure = .1
    D, WIDE, EYE, FOOT = 13, 4.7, 1.9, .125
    camera((0, -D, EYE), (0, 0, EYE), 36 * D / WIDE, shift=(0, .5 - FOOT - EYE / WIDE)); print("FEET, parts of width from the foot: winner", FOOT + .33 / WIDE, "other", FOOT, "x", .5 - 1.13 / WIDE)
else:
    win = what == "win"; rnd = random.Random(5)
    wall = W.marble("wall", .22, .6, (.50, .45, .36, 1), (.86, .84, .79, 1), True) if win else slate("wall", .34)
    floor = W.marble("floor", .07, .5, (.46, .41, .32, 1), (.84, .82, .77, 1), True) if win else slate("floor", .10)
    line = gold if win else metal("line", (.46, .48, .48, 1), .20, .15, 3, scratches=False)
    # round half columns, a slim seam of metal between them
    for i in range(-10, 11):
        lathe([(.60, -.1), (.60, 9)], (i * 1.32, 4.4, 0), wall, 96); box((.045, .06, 9), (i * 1.32 + .66, 4.32, 4.5), line, .008)
    box((40, .3, 10), (0, 4.75, 4.5), wall if win else black, 0)
    box((40, 16, .4), (0, -3.2, -.2), floor, 0); box((40, .22, .30), (0, 3.72, .15), wall, .03); box((40, .24, .035), (0, 3.72, .315), line, .008)
    # the half ring: R to the middle of the band, one point of the score is DEG degrees
    R, B, Y, DEG = 3.42, .46, .85, 1.6; band = K.enamel("band", (.0008, .035, .011, 1), (.005, .24, .062, 1), None, .20) if win else M("band", color=(.010, .013, .012, 1), rough=.18, coat=1, coatr=.03)
    A = [math.pi * i / 180 for i in range(181)]; arc = lambda r, a=A: [(math.cos(t) * r, math.sin(t) * r) for t in a]
    def hoop(r0, r1, dep, mt, bev, y=Y): prism(arc(r1) + arc(r0)[::-1], dep, (0, y, 0), mt, bev, 3)
    hoop(R - B / 2, R + B / 2, .34, black, .012); hoop(R - B / 2 + .04, R + B / 2 - .04, .37, band, .004)
    for r in (R - B / 2, R + B / 2): hoop(r - .035, r + .035, .44, line, .026)
    yf = Y - .19
    for p in range(-30, 31):
        a = math.radians(90 - p * DEG); big = p % 10 == 0; mid = p % 5 == 0
        if p == 0 or (big and abs(p) in (10, 20, 30)): continue
        L = .20 if mid else .09; q = box((.026 if mid else .014, .02, L), (math.cos(a) * (R - B / 2 + .06 + L / 2), yf, math.sin(a) * (R - B / 2 + .06 + L / 2)), line, .003); q.rotation_euler = (0, math.pi / 2 - a, 0)
    num = line if win else M("num", color=(.62, .65, .65, 1), rough=.55, emit=(.62, .66, .66, 1), es=.16)  # numbers stay readable at night
    for p in (-30, -20, -10, 10, 20, 30):
        a = math.radians(90 - p * DEG); text(str(abs(p)), .36, num, (math.cos(a) * R, yf, math.sin(a) * R), (math.pi / 2, math.pi / 2 - a, 0), .012, 0, .003, 1, True)
    kit.MATS["g2"] = gem if win else steel; H.gem(.15, (0, yf - .02, R), "g2", .8, 1.15); H.ring(.165, .02, (0, yf + .01, R), "gold" if win else "steel")
    for sd in (-1, 1):  # feet of the ring
        box((.86, .74, .13), (sd * R, Y, .065), black, .02); box((.80, .68, .05), (sd * R, Y, .15), line, .012)
    lathe([(0, .030), (.20, .030), (.23, .022), (.25, 0)], (0, 0, 0), line, 64); lathe([(0, .034), (.13, .034), (.13, 0)], (0, 0, 0), black, 48)  # plate the blade stands in
    if win:
        ground((.80, .86, .95, 1), (.62, .56, .47, 1)); s.world.node_tree.nodes["Background"].inputs[1].default_value = .62; sun((.60, .74, -.46), 5.2, (1, .87, .66), 1.0)
        for k in range(9): b = box((.26, .3, 18), (-19.5 + k * 3.1, -9, 6), black, 0); b.visible_camera = b.visible_glossy = False  # window bars cut the sunlight
        area((0, -5, 7), (0, 2, 1.5), 6, 160, (1, .96, .90), visible=False)
        # marigold petals that fell on the floor
        pt = [M(f"p{i}", color=c, rough=.55, sss=.25, sheen=.3) for i, c in enumerate(((.92, .30, .012, 1), (.98, .46, .02, 1), (.80, .16, .008, 1)))]
        def petal(m, k):
            n = 9; f = lambda u, v: Vector(((u - .5) * k * .72 * (math.sin(math.pi * (.10 + .84 * v)) ** .7), (v - .5) * k, k * (.42 * (v - .5) ** 2 + .30 * (u - .5) ** 2 + .035 * math.sin(u * 14 + v * 5)))); return K.sheet(f, n, n, m, .006, "petal")
        for i in range(120):
            x = rnd.uniform(-6, 6); y = rnd.choice((rnd.uniform(-1.7, -.35), rnd.uniform(1.5, 3.3), rnd.uniform(-1.7, 3.3)))
            if abs(x) < .45 and abs(y) < .5: continue
            o = petal(pt[rnd.randrange(3)], rnd.uniform(.09, .17)); o.location = (x, y, .012); o.rotation_euler = (rnd.uniform(-.25, .25), rnd.uniform(-.25, .25), rnd.uniform(0, 6.28))
        s.view_settings.exposure = .1
    else:
        ground((.16, .20, .23, 1), (.012, .014, .014, 1)); area((-7, -4, 8), (-2.0, 4.2, 1.8), 1.4, 900, (.76, .88, 1)); area((7, -5, 6), (2.5, 3.5, 1.2), 2.4, 320, (.86, .93, 1)); area((0, 3.0, 8.5), (0, 3.9, 2), 3, 180, (.80, .90, 1), visible=False)
        K.reflector((0, -7, 9), (0, .8, 2.4), 16, 5, 2.2, (.88, .95, 1, 1), math.pi / 2, (.05, .95), .2); s.view_settings.exposure = .55
    # level camera, so the ring stays a true circle in the picture: 9 units across at y = 0, floor line of y = 0 at 13% from the foot
    D, WIDE, EYE, FOOT = 13, 9.0, 1.75, .13
    camera((0, -D, EYE), (0, 0, EYE), 36 * D / WIDE, shift=(0, (.25 - FOOT * .5) - EYE / WIDE))
    k = D / (D + Y) / WIDE; print("SCALE ring centre y from foot", (FOOT * .5 + EYE / WIDE - EYE * k) , "radius", R * k, "band", B * k, "deg per point", DEG)
render(out)
