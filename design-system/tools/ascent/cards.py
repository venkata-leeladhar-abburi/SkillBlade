"""Physical Rank Card frames. blender -b -P cards.py -- <blader|rider|elite> <front|back|gem|socket> <out.png> <scale> <spp>
Front has a real hole for the portrait; name plate, stat tray and five tier sockets are blank for live HTML text. 1 unit = 100 px on an 880 x 1320 card."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from worlds import marble
kind, part, out, sc, spp = sys.argv[sys.argv.index("--") + 1:][:5]; sc = float(sc)
W, H = 8.8, 13.2

def cut(x0, z0, x1, z1, c, all4=False):
    """Rectangle with the brand's 45 degree cuts at top left and bottom right."""
    p = [(x0, z0), (x1 - c, z0), (x1, z0 + c), (x1, z1), (x0 + c, z1), (x0, z1 - c)]
    return [(x0 + c, z0), (x1 - c, z0), (x1, z0 + c), (x1, z1 - c), (x1 - c, z1), (x0 + c, z1), (x0, z1 - c), (x0, z0 + c)] if all4 else p
def inset(d, c): k = d * .586; return cut(-W / 2 + d, -H / 2 + d, W / 2 - d, H / 2 - d, max(.02, c - k))
def ring(d0, d1, c, z, h, mat, bevel): return prism(inset(d0, c), h, (0, -z, 0), mat, bevel, 4, holes=[inset(d1, c)[::-1]])

def engraved(name, base, line, rough_b, rough_l, metal_b, metal_l, freq=2.3, coat=0.0):
    """Lozenge lattice cut into the band, with a bead in each lozenge: the same motif as the cloak border."""
    m = M(name); co = m.co("Object"); x, z = m.n("SeparateXYZ", 0, None, i0=co), m.n("SeparateXYZ", 1, None, i0=co)
    a = m.math("ABSOLUTE", m.math("SUBTRACT", m.math("FRACT", m.math("MULTIPLY", m.math("ADD", x, z), freq)), .5)); b = m.math("ABSOLUTE", m.math("SUBTRACT", m.math("FRACT", m.math("MULTIPLY", m.math("SUBTRACT", x, z), freq)), .5))
    lat = m.rng(m.math("MAXIMUM", a, b), .405, .435, 0, 1); bead = m.rng(m.math("MAXIMUM", a, b), .10, .14, 1, 0); g = m.math("MAXIMUM", lat, bead); smear = m.noise(.9, 7, .65, .5); gr = m.noise(30, 4)
    m.set(color=m.mix(g, base, line), metal=m.rng(g, 0, 1, metal_b, metal_l), rough=m.math("ADD", m.rng(g, 0, 1, rough_b, rough_l), m.rng(smear, .3, .7, -.07, .12)), coat=coat, coatr=.06); m.bump(m.math("ADD", g, m.math("MULTIPLY", gr, .08)), .7, .05); return m

s = reset(int(880 * sc), int(1320 * sc), int(spp), alpha=True, exposure=.15, look="AgX - High Contrast")
gold = metal("gold", F_GOLD, .17, .25, 1.2); steel = metal("steel", (.62, .635, .65, 1), .2, .3, 1.2, (.05, .05, .05, 1)); dark = metal("dark", (.05, .053, .056, 1), .3, .3, 1.0, (.004, .004, .004, 1))
enamel = M("enamel", color=(.0025, .085, .024, 1), rough=.16, coat=1.0, coatr=.03); fl = enamel.noise(1.3, 8, .6, .8); enamel.set(color=enamel.mix(fl, (.001, .030, .009, 1), (.006, .15, .042, 1))); enamel.bump(enamel.noise(.8, 3), .12, .1)
white = marble("white", .10, .23, (.44, .42, .39, 1)); 
if kind == "blader": rim, band, plate, tray, edge = steel, engraved("band", (.018, .019, .021, 1), (.60, .62, .64, 1), .34, .22, 1, 1), dark, dark, steel
if kind == "rider": rim, band, plate, tray, edge = gold, engraved("band", (.002, .06, .018, 1), F_GOLD, .16, .2, 0, 1, coat=.8), enamel, enamel, gold
if kind == "elite": rim, band, plate, tray, edge = gold, engraved("band", (.80, .78, .73, 1), F_GOLD, .2, .18, 0, 1, coat=.4), white, white, gold
C = 1.05

if part in ("front", "back"):
    ring(0, .17, C, .30, .5, rim, .075); ring(.15, .56, C, .16, .34, band, .02); ring(.54, .66, C, .27, .42, rim, .05)
if part == "front":
    D = .62; zt = -2.62  # the tray starts here; the portrait hole is above it
    body = [(-W / 2 + D, -H / 2 + D), (W / 2 - D - .72, -H / 2 + D), (W / 2 - D, -H / 2 + D + .72), (W / 2 - D, zt), (-W / 2 + D, zt)]
    prism(body, .24, (0, -.06, 0), tray, .01); box((W - 2 * D, .3, .06), (0, -.1, zt), edge, .02)
    for x in (-1.29, 1.29): box((.022, .06, 1.35), (x, -.19, -5.02), edge, .006)
    box((W - 2 * D - .5, .05, .022), (0, -.19, -4.12), edge, .006)
    # name plate, raised over the foot of the portrait
    p = cut(-3.72, -2.92, 3.72, -.92, .55); pi = cut(-3.60, -2.80, 3.60, -1.04, .50); prism(p, .34, (0, -.42, 0), edge, .05, holes=[pi[::-1]]); prism(cut(-3.62, -2.82, 3.62, -1.02, .50), .2, (0, -.40, 0), plate, .02)
    # five tier sockets
    for i in range(5):
        x = (i - 2) * .92; o = lathe([(.0, .0), (.21, .02), (.25, .10), (.29, .13), (.325, .10), (.34, .0)], (x, -.17, -3.52), edge, 6, False); o.rotation_euler = (math.pi / 2, math.pi / 2, 0)
        o = lathe([(0, .012), (.235, .05)], (x, -.18, -3.52), M("pit", color=(.004, .005, .005, 1), rough=.5), 6, False); o.rotation_euler = (math.pi / 2, math.pi / 2, 0)
if part == "back":
    prism(inset(.62, C), .2, (0, -.04, 0), tray, .01)
    lat = engraved("lat", {"blader": (.012, .013, .014, 1), "rider": (.002, .045, .013, 1), "elite": (.78, .76, .71, 1)}[kind], {"blader": (.20, .21, .22, 1), "rider": (.55, .33, .09, 1), "elite": (.95, .66, .26, 1)}[kind], .3, .26, 0 if kind != "blader" else 1, 1, .62, .4)
    prism(inset(.95, C), .1, (0, -.13, 0), lat, .02, holes=[[(math.cos(a / 120 * math.tau) * 2.72, math.sin(a / 120 * math.tau) * 2.72) for a in range(120)][::-1]])
    for r, t in ((2.72, .11), (2.42, .035)):
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=t, major_segments=200, minor_segments=20, location=(0, -.2, 0), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(rim.m); bpy.ops.object.shade_smooth()
    for k in range(48):
        a = k / 48 * math.tau; o = box((.03 if k % 4 else .06, .07, .14 if k % 4 else .2), (math.cos(a) * 2.57, -.2, math.sin(a) * 2.57), rim, .008, (0, -a + math.pi / 2, 0))
if part == "plate":
    s.render.resolution_x, s.render.resolution_y = int(1200 * sc), int(900 * sc); box((14, .2, 12), (0, 0, 0), tray, 0)
if part == "gem":
    s.render.resolution_x = s.render.resolution_y = int(160 * sc * 2)
    m = M("gem", trans=.9, ior=1.7, rough=.0, coat=1, coatr=.0); m.set(color={"blader": (.86, .90, .96, 1), "rider": (.02, .60, .13, 1), "elite": (1, .62, .12, 1)}[kind], emit={"blader": (.5, .56, .66, 1), "rider": (0, .5, .1, 1), "elite": (1, .5, .05, 1)}[kind], es=.10)
    n = 6; t0, r1, g0, cu = .36, 1.0, 0.0, -.8; v, f = [], []
    for r, z, off in ((.52, .42, 0), (.84, .24, .5), (1.0, .02, 0), (1.0, -.06, 0), (.55, -.5, .5)):
        for i in range(n): a = (i + off) / n * math.tau + math.pi / 6; v.append((r * math.cos(a), r * math.sin(a), z))
    v.append((0, 0, -.82)); f.append(tuple(range(n)))
    for i in range(n):
        j = (i + 1) % n; f += [(i, n + i, j), (j, n + i, n + j), (n + i, 2 * n + i, 2 * n + j), (n + i, 2 * n + j, n + j), (2 * n + i, 3 * n + i, 3 * n + j, 2 * n + j), (3 * n + i, 4 * n + i, 3 * n + j), (3 * n + j, 4 * n + i, 4 * n + j), (4 * n + i, 5 * n, 4 * n + j)]
    me = bpy.data.meshes.new("gem"); me.from_pydata(v, [], f); me.update(); o = link(me, "gem", m, (0, 0, 0), False); o.rotation_euler = (math.pi / 2, 0, 0); b = o.modifiers.new("b", "BEVEL"); b.width = .012; b.segments = 2
    box((4, .1, 4), (0, 1.3, 0), M("pit", color=(.01, .01, .01, 1), rough=.4), 0).visible_camera = False

world((.02, .021, .022, 1), 1)
if part == "gem":
    camera((0, -9, 0), (0, 0, 0), ortho=2.3); area((-2.4, -2.6, 3.6), (0, 0, 0), .8, 620); area((3.0, -2.2, -1.4), (0, 0, 0), .5, 220); area((-3.2, -1.2, -2.2), (0, 0, 0), .5, 150); area((.5, 1.0, .9), (0, 0, 0), .4, 40)
else:
    camera((0, -40, 0), (0, 0, 0), ortho=H)
    area((-7.5, -9, 10), (-.5, 0, 1), 7, 2600, (1, .97, .92)); area((8, -7, 2), (1, 0, -1), 2.2, 700, (1, .90, .74), size_y=12); area((-9, -4, -3), (0, 0, -2), 1.6, 420, (.85, .93, 1), size_y=12); area((1.5, -16, 5), (0, 0, 0), 5, 900, (1, 1, 1), size_y=16, visible=kind == "blader"); area((0, -6, -12), (0, 0, -4), 8, 260, (1, .9, .75), size_y=2)
if part == "plate":  # a tile for text to sit on: keep the material, drop the reflections of the lamps
    for o in bpy.data.objects:
        if o.type == "LIGHT": o.visible_glossy = False
render(out)
