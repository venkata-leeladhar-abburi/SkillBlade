"""The setting of the Women's board: an ivory marble wall with three cusped palace arches (jharokha), each with a fan of peacock feathers
inlaid around it in emerald, black stone and gold, the way stone is set into marble at Agra. The champions stand in the arches on the page.
blender -b --factory-startup -P arches.py -- <out.png> <width> <spp> [wide]
wide = the desktop stage (2.1 : 1), without it the phone stage (1.25 : 1). Same wall, wider arches."""
import sys, os
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../ascent"); sys.path[:0] = [A]
from lib import *
import worlds as W
out, w, spp = sys.argv[sys.argv.index("--") + 1:][:3]; w = int(w); WIDE = "wide" in sys.argv
s = reset(w, round(w / 2.1) if WIDE else round(w * .8), int(spp), exposure=.05, look="AgX - Medium High Contrast", threads=int(os.environ.get("THREADS", 7))); s.cycles.sample_clamp_indirect = 4
gold = metal("gold", F_GOLD, .17, .28, 3.0, scratches=False)
white = W.marble("white", .10, .8, (.56, .52, .44, 1), (.83, .81, .76, 1), True)
deep = M("deep", rough=.30, coat=.12, coatr=.2); P_ = deep.n("NewGeometry", "Position"); n = deep.noise(.9, 8, .6, .8, P_); v = deep.n("TexNoise", 0, None, Vector=P_, Scale=.75, Detail=9, Roughness=.62, Distortion=1.6); v = deep.math("ABSOLUTE", deep.math("SUBTRACT", v, .5)); deep.set(color=deep.mix(deep.rng(v, 0, .010, .55, 0), deep.mix(deep.rng(n, .35, .65, 0, 1), (.002, .060, .020, 1), (.006, .170, .058, 1)), (.42, .29, .09, 1)))
emer = M("emer", rough=.10, coat=1.0, coatr=.03); n = emer.noise(3.2, 6, .6, .4); emer.set(color=emer.mix(emer.rng(n, .3, .7, 0, 1), (.001, .075, .022, 1), (.004, .24, .07, 1)))
leafy = M("leafy", rough=.12, coat=1.0, coatr=.03); n = leafy.noise(4, 5, .6, .4); leafy.set(color=leafy.mix(leafy.rng(n, .3, .7, 0, 1), (.02, .22, .05, 1), (.07, .42, .12, 1)))
jet = M("jet", color=(.006, .008, .007, 1), rough=.08, coat=1.0, coatr=.02)
CENT = [(-1.74, .66, 1.52, .90), (0, .84, 1.78, 1.08), (1.74, .66, 1.52, .90)] if not WIDE else [(-2.46, .88, 1.36, .92), (0, 1.12, 1.62, 1.08), (2.46, .88, 1.36, .92)]  # x, half width, springing height, rise

def outline(cx, hw, sp, rise, off=0.0, cusp=True, n=22):
    """A pointed arch with nine cusps, from left foot to right foot."""
    P = []; K = 9; big = 260
    for i in range(big + 1):
        t = i / big; a = math.pi * (1 - t); base = Vector((math.cos(a) * (hw + off), math.sin(a) ** .92 * (rise + off)))
        point = max(0, 1 - abs(t - .5) / .10); base.y += .13 * point ** 1.7 * (1 + off * .2)  # the tip
        if cusp: f = abs(math.sin(math.pi * K * t)); d = (.085 * hw / .8) * (f ** .62 - 1.0) * min(1, t * 9 + .0, (1 - t) * 9); base += Vector((math.cos(a), math.sin(a))) * d
        P.append((cx + base.x, sp + base.y))
    return [(cx - hw - off, -.6)] + P + [(cx + hw + off, -.6)]

# ── the wall, open at the arches, on two depths ─────────
wall = [(-6, -.8), (6, -.8), (6, 5.4), (-6, 5.4)]
prism(wall, .34, (0, .17, 0), white, .012, 3, "wall", holes=[outline(*c)[::-1] for c in CENT])
for c in CENT:
    cx, hw, sp, rise = c
    o3 = outline(cx, hw, sp, rise); tube([(x, -.004, z) for x, z in o3[1:-1]], .015, gold, res=4)
    for sd in (-1, 1): tube([(cx + sd * (hw - .085 * hw / .8 * 0 ), -.004, -.6), (cx + sd * hw, -.004, sp)], .015, gold, res=4)
    # inside: a deeper, plain arch, then the emerald niche
    (box((14, .06, 6.4), (0, 1.25, 2.4), deep, 0) if cx == 0 else None)
    e = .06 if cx == 0 else .17; prism([(cx - hw - e, -.8), (cx + hw + e, -.8), (cx + hw + e, sp + rise + .3), (cx - hw - e, sp + rise + .3)], .16, (0, .62, 0), white, .012, 3, holes=[outline(cx, hw - .07, sp - .02, rise - .06, cusp=False)[::-1]])
    tube([(x, .53, z) for x, z in outline(cx, hw - .07, sp - .02, rise - .06, cusp=False)], .012, gold, res=4)
    area((cx, .95, sp + rise + .1), (cx, 1.25, sp - .2), .55, (46 if cx else 78) * (1.25 if WIDE else 1), (1, .90, .66), .2, visible=False)
    area((cx, .74, sp - .9), (cx, 1.25, sp + .1), hw * 1.1, 9 if cx else 14, (.86, 1, .80), .8, visible=False)  # a glow behind the head, so black hair reads

# ── inlay: a peacock feather, flush with the marble ─────
def drop(l, wd, n=40):  # a leaf shape along +z, foot at 0
    return [(math.sin(a) * wd * (math.sin(a / 2) ** .9), l * (.5 - .5 * math.cos(a))) for a in [i / n * math.tau for i in range(n)]]
def flat(pts, m, y, rot, at, d=.012):
    c, q = math.cos(rot), math.sin(rot); o = prism([(at[0] + x * c + z * q, at[1] - x * q + z * c) for x, z in pts], d, (0, y, 0), m, .003, 2, "inlay"); return o
def feather(at, rot, L, k=1.0, barbs=True):
    """at: foot on the wall, rot: lean from upright, L: length of the quill, k: size of the eye."""
    d = Vector((math.sin(rot), math.cos(rot))); p = lambda t, sx=0: (at[0] + d.x * t + d.y * sx, -.004, at[1] + d.y * t - d.x * sx)
    tube([p(0), p(L * .5), p(L + .04 * k)], .0075 * k ** .5, gold, res=3)
    if barbs:
        n = max(3, round(L / .042))
        for i in range(n):
            t = L * (.12 + .86 * i / (n - 1)); b = .058 * k * (.55 + .75 * i / (n - 1))
            for sd in (-1, 1): tube([p(t), p(t + b * .75, sd * b * .55), p(t + b * 1.6, sd * b * 1.0), p(t + b * 2.0, sd * b * .95)], .0048 * k ** .5, gold, res=2, taper=lambda u: 1 - .75 * u)
    e = Vector(p(L)[::2])
    for (l, wd, m, y, sh) in ((.36, .150, gold, -.001, 0), (.33, .134, emer, -.004, .012), (.235, .096, gold, -.007, .035), (.215, .085, leafy, -.010, .043), (.125, .054, gold, -.013, .068), (.108, .045, jet, -.016, .076)):
        flat(drop(l * k, wd * k), m, y, rot, (e.x + d.x * sh * k, e.y + d.y * sh * k))
def rim(cx, hw, sp, rise, t, off):
    a = math.pi * (1 - t); return (cx + math.cos(a) * (hw + off), sp + math.sin(a) ** .92 * (rise + off) + .13 * max(0, 1 - abs(t - .5) / .1) ** 1.7), math.atan2(math.cos(a), math.sin(a) + .22)
for cx, hw, sp, rise in CENT:
    for off, r in ((.085, .009), (.125, .0055)): tube([(x, -.006, z) for x, z in outline(cx, hw, sp, rise, off, cusp=False)], r, gold, res=3)
    if cx == 0:  # first place stands under the whole tail: three rows of eyes, the outer row the largest
        for row, (n, L, k, lo) in enumerate(((21, .46, 1.0, .05), (20, .23, .80, .075), (21, .06, .56, .05)) if WIDE else ((17, .52, 1.0, .055), (16, .27, .80, .085), (17, .075, .56, .055))):
            for i in range(n):
                t = lo + (1 - 2 * lo) * i / (n - 1); at, lean = rim(cx, hw, sp, rise, t, .13); mid = math.sin(math.pi * t); tip = (abs(at[0]) + math.sin(abs(lean)) * (L + .34 * k), at[1] + math.cos(lean) * (L + .34 * k));
                if WIDE and (tip[0] > 1.28 and tip[1] < 2.12 or tip[0] > 1.62 and tip[1] < 2.42 or tip[0] > 1.95 and tip[1] < 2.72 or tip[1] < 2.0): continue
                if not WIDE and (tip[0] > .98 and tip[1] < 2.62 or tip[0] > 1.36 and tip[1] < 2.86 or tip[1] < 2.2): continue
                feather(at, lean, L * (.62 + .38 * mid), k * (.80 + .20 * mid), row < 2)
    else:
        N = 14 if WIDE else 10
        for i in range(N + 1):
            t = .14 + .72 * i / N; at, lean = rim(cx, hw, sp, rise, t, .13)
            if (cx < 0 and t > .72) or (cx > 0 and t < .28): continue
            feather(at, lean, .10 if i % 2 else .035, .60 if i % 2 else .42, i % 2 == 1)
# slim columns between the arches, on lotus feet, and a gold cornice
for x in (-1.35, 1.35, -3.56, 3.56) if WIDE else (-.98, .98, -2.52, 2.52):
    r = .062; lathe([(0, -.8), (r, -.8), (r, 1.50), (r * 1.5, 1.52), (r * 1.5, 1.555), (r, 1.575), (r * 1.1, 1.62), (r * 1.9, 1.74), (r * 2.0, 1.77), (r * 1.9, 1.80), (0, 1.80)], (x, -.03, 0), white, 48); lathe([(r * 1.52, 1.522), (r * 1.60, 1.537), (r * 1.52, 1.553)], (x, -.03, 0), gold, 48); lathe([(r * 1.95, 1.765), (r * 2.06, 1.780), (r * 1.95, 1.795)], (x, -.03, 0), gold, 48)
    ball = lathe([(0, 1.80)] + [(.075 * math.sin(a) * (1.0), 1.90 - .10 * math.cos(a)) for a in [i / 16 * math.pi for i in range(1, 16)]] + [(0, 2.03)], (x, -.03, 0), gold, 40)

world((.80, .82, .78, 1), .34)
area((-4.6, -4.4, 6.2), (0, 0, 1.9), 1.7, 420, (1, .94, .84)); area((5, -5, 3), (.6, 0, 2), 3.4, 90, (.88, 1, .93)); area((0, -7, 1.0), (0, 0, 1.6), 3.5, 60, (1, .97, .92))
(camera((0, -15, 1.86), (0, 0, 1.86), 36 * 15 / 7.62) if WIDE else camera((0, -13, 2.02), (0, 0, 2.02), 36 * 13 / 5.2))
render(out)
