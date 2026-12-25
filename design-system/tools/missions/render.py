"""Mission art in three styles. blender -b -P render.py -- <relic|place|build> <cafe|ticket|library> <card|hero> <glb dir> <out.png> <w> <h> <spp> [screens dir]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props import *
import props
style, what, shot, glb, out, w, h, spp, *rest = sys.argv[sys.argv.index("--") + 1:]; w, h, spp = int(w), int(h), int(spp); scr = rest[0] if rest else ""; hero = shot == "hero"
def base(kind):
    """Load a baked world (bake.py) and set this shot's size and samples."""
    bpy.ops.wm.open_mainfile(filepath=os.path.join(glb, kind + ".blend")); s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = w, h; s.cycles.samples = spp; s.render.threads = int(os.environ.get("THREADS", 14))
if style in ("place", "photo"): reset(w, h, spp, look="AgX - High Contrast")
else: base(dict(relic="forge", build="court")[style])
bpy.context.scene.view_settings.exposure = dict(relic=-.1, place=.55, build=-.5, photo=.2)[style]
def drop(test):
    for o in [o for o in bpy.data.objects if test(o)]: bpy.data.objects.remove(o)

if style == "relic":
    P = Vector((0, 4.1, 0)); drop(lambda o: abs(o.location.x + 2.0) < .1 and abs(o.location.y - 4.3) < .05)  # the plinth takes the anvil's place
    drop(lambda o: o.type == 'LIGHT' and o.data.type == 'AREA' and o.location.z > 9)
    basalt = stone("plinth", (.010, .011, .012, 1), (.036, .038, .040, 1), 2.4, (.22, .55), .3, info=False); blk = metal("blk", (.105, .11, .118, 1), .23, .7, 5, (.03, .02, .01, 1)); gold = metal("goldr", F_GOLD, .18, .6, 5); gem = emerald()
    lathe([(0, .86), (.98, .86), (1.02, .83), (1.02, .74), (.94, .70), (.86, .66), (.82, .2), (.98, .1), (1.1, .06), (1.1, 0)], P, basalt, 160); torus(1.015, .018, P + Vector((0, 0, .785)), gold); torus(.80, .008, P + Vector((0, 0, .862)), gold); torus(.99, .02, P + Vector((0, 0, .09)), gold)
    top = P + Vector((0, 0, .86)); k = {"cafe": 1.0, "ticket": 1.12, "library": 1.05}[what]
    if what == "cafe":
        with group(top, (0, 0, -.28), k): cup(blk, gold, gem, .8, 0, gold)
    if what == "ticket":
        with group(top, (0, 0, -.32), k):
            box((1.12, .42, .16), (0, 0, .08), basalt, .03); box((1.14, .44, .03), (0, 0, .135), gold, .008)
            with group((0, 0, .10), (-.07, 0, 0)): ticket(blk, gold, gem)
    if what == "library":
        lea = stone("leather", (.0008, .0085, .003, 1), (.002, .024, .0075, 1), 9, (.28, .5), .22, info=False)
        with group(top + Vector((0, 0, .012)), (0, 0, .42), k): book(lea, gold, gem)
    c = top + Vector((0, 0, .52 if what == "cafe" else .80))
    area(c + Vector((-2.0, -2.6, 2.6)), c, 1.1, 42, (.90, .95, 1.0), spread=48); area(c + Vector((2.3, .9, .9)), c, .5, 80, (1, .52, .2), size_y=2.0); area(c + Vector((-2.1, 1.3, 1.0)), c, .4, 80, (1, .60, .28), size_y=2.0); area(c + Vector((.9, -3.2, .1)), c, 1.2, 26, (1, .86, .7)); area(c + Vector((-.5, -3.0, 2.2)), c, .22, 30, (1, 1, 1), size_y=1.8)
    dist = 5.2; z = c.z + (.42 if what == "cafe" else .30)
    if hero: camera((c.x, c.y - 5.4, z), (c.x, c.y, c.z + .06), 45, shift=(-.21, .0), fstop=2.0, focus=c - Vector((0, .3, 0)))
    else: camera((c.x, c.y - dist, z), (c.x, c.y, c.z + (.20 if what == "cafe" else .02)), 62 if what == "cafe" else 60, fstop=1.8, focus=c - Vector((0, .3, 0)))

if style == "place":
    {"cafe": cafe, "ticket": fest, "library": library}[what]()
    if what == "cafe": camera((.9, -4.2, 1.45), (.5, 5, 2.0), 29.5, shift=(-.155, .0)) if hero else camera((2.3, -4.3, 1.45), (1.15, 5, 2.12), 40)
    if what == "ticket": camera((0, -5.4, 1.35), (0, 6, 2.7), 30, shift=(-.2, 0)) if hero else camera((0, -5.0, 1.35), (0, 6.6, 3.55), 37)
    if what == "library": camera((0, -4.6, 1.75), (0, 5, 2.4), 30, shift=(-.2, 0)) if hero else camera((0, -3.6, 1.9), (0, 5, 2.55), 30)

if style == "photo":  # the café's own photo, used inside its page design
    world((.55, .50, .42, 1), .55); tb = M("table", rough=.38, coat=.2); g = tb.n("TexNoise", 0, None, Vector=tb.scaled((1.2, 14, 14)), Scale=1.6, Detail=9, Roughness=.6, Distortion=.6); tb.set(color=tb.mix(tb.rng(g, .3, .7, 0, 1), (.11, .045, .018, 1), (.34, .17, .075, 1))); tb.bump(g, .15, .01); box((14, 9, .2), (0, 1, -.1), tb, 0)
    box((16, .1, 9), (0, 5.4, 4), stone("pl", (.50, .43, .33, 1), (.66, .59, .47, 1), .6, (.8, 1), .1, info=False), 0); ivory = M("ivory", color=(.78, .74, .66, 1), rough=.2, coat=.6, coatr=.05); cup(ivory, metal("gp", F_GOLD, .2, .3, 5), None, .7, 26)
    area((-4.5, .5, 3.4), (0, 0, .4), 1.8, 520, (1, .87, .68), size_y=2.4); area((3, -2.5, 2), (0, 0, .4), 2, 50, (1, .95, .9)); camera((.5, -4.6, 1.75), (0, 0, .62), 62, fstop=1.6, focus=(0, -.4, .6))

if style == "build":
    bpy.context.view_layer.update(); roots = [o for o in bpy.data.objects if o.name.startswith("root_")]
    drop(lambda o: any((lambda p: p in roots)(q) for q in ([o] + [a for a in (o.parent, o.parent and o.parent.parent, o.parent and o.parent.parent and o.parent.parent.parent, o.parent and o.parent.parent and o.parent.parent.parent and o.parent.parent.parent.parent) if a])))
    gold = metal("goldd", F_GOLD, .15, .3, 5); ivory = M("ivory", color=(.80, .78, .72, 1), rough=.16, coat=.6, coatr=.04); gem = emerald(); mb = marble("mslot"); P = Vector((0, 6.0, .48)); S = lambda n: os.path.join(scr, n + ".png")
    if what == "cafe":
        with group(P + Vector((-.25, .25, 0)), (0, 0, .16)): box((2.0, .5, .12), (0, 0, .06), mb, .02); box((2.04, .54, .025), (0, 0, .10), gold, .006); 
        with group(P + Vector((-.25, .25, .10)), (-.05, 0, .16)): device(S("cafe-desktop"), 3.05, 1.95, gold, .07, .06, 1.35, .035)
        with group(P + Vector((1.12, -.62, .0)), (-.05, 0, -.22)): device(S("cafe-phone"), .80, 1.66, gold, .11, .07, 1.35, .03)
        with group(P + Vector((-1.28, -.95, .0)), (0, 0, -.5), .44): cup(ivory, gold, gem, .35)
        c = P + Vector((0, 0, 1.05))
    if what == "ticket":
        with group(P, (0, 0, .30)): box((.9, .5, .14), (0, .0, .07), mb, .02); box((.94, .54, .03), (0, 0, .12), gold, .006)
        with group(P + Vector((0, 0, .12)), (-.05, 0, .30)): device(S("ticket-phone"), 1.16, 2.42, gold, .16, .08, 1.35, .04)
        blk = metal("blk", (.105, .11, .118, 1), .23, .5, 5)
        with group(P + Vector((.98, -.55, .02)), (-.16, .12, -.42), .62): ticket(blk, gold, gem)
        c = P + Vector((.08, 0, 1.2))
    if what == "library":
        with group(P + Vector((.0, .25, 0)), (0, 0, .16)): box((2.0, .5, .12), (0, 0, .06), mb, .02); box((2.04, .54, .025), (0, 0, .10), gold, .006)
        with group(P + Vector((.0, .25, .10)), (-.05, 0, .16)): device(S("library-desktop"), 2.75, 1.95, gold, .09, .06, 1.35, .035)
        gl = stone("leather", (.0022, .040, .012, 1), (.008, .095, .03, 1), 9, (.3, .55), .2, info=False); iv = stone("leather2", (.40, .34, .24, 1), (.62, .55, .42, 1), 9, (.4, .6), .2, info=False); dk = stone("leather3", (.012, .012, .013, 1), (.03, .03, .032, 1), 9, (.3, .5), .2, info=False)
        for i, (m, r) in enumerate(((dk, .5), (iv, .3), (gl, .62))):
            with group(P + Vector((1.0, -.72 + .31, .11 + i * .20)), (math.pi / 2, 0, r), .56): book(m, gold, gem)
        c = P + Vector((.05, 0, 1.0))
    area(c + Vector((-2.6, -5.2, 2.2)), c, 2.2, 120, (1, .95, .86)); d = 6.2
    if hero: camera((c.x, c.y - 7.4, c.z + .42), c + Vector((0, 0, .10)), 41, shift=(-.20, .0), fstop=2.8, focus=c)
    else: camera((c.x - .1, c.y - 8.2, c.z + .5), c + Vector((0, 0, .30 if what != "ticket" else .16)), {"cafe": 65, "ticket": 80, "library": 71}[what], fstop=2.4, focus=c - Vector((0, .2, 0)))
if not hero: d = bpy.context.scene.camera.data; d.sensor_fit = "VERTICAL"; d.sensor_height = 36
render(out)
