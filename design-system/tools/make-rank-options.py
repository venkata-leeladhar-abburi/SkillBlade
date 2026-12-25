#!/usr/bin/env python3
"""Draws the two rank and tier emblem options as standalone SVG files.

A: the Blade Hierarchy poster emblems, redrawn as vector with flat metal facets.
B: the icon-set hex medallion with a solid rank glyph; tiers add plate, fins, crest, laurels, wings.

Run:  python3 design-system/tools/make-rank-options.py
Out:  design-system/assets/emblems/options/{a,b}/*.svg
"""
import math
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'emblems', 'options')
RIMS = os.path.join(ROOT, 'assets', 'ornaments')
LIGHT = (-math.sqrt(.5), -math.sqrt(.5))  # one light, from the top left


# ── geometry ──────────────────────────────────────────────────────────
def fmt(v):
    s = f"{v:.2f}".rstrip('0').rstrip('.')
    return '0' if s in ('', '-0') else s


def d_of(pts):
    return 'M' + ' '.join(f"{fmt(x)},{fmt(y)}" for x, y in pts) + 'Z'


def add(a, b): return (a[0] + b[0], a[1] + b[1])
def sub(a, b): return (a[0] - b[0], a[1] - b[1])
def mul(a, k): return (a[0] * k, a[1] * k)
def dot(a, b): return a[0] * b[0] + a[1] * b[1]
def lerp(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def unit(v):
    l = math.hypot(*v) or 1
    return (v[0] / l, v[1] / l)


def perp(v): return (-v[1], v[0])


def polar(c, r, deg):
    a = math.radians(deg)
    return (c[0] + r * math.cos(a), c[1] + r * math.sin(a))


def centroid(pts):
    return (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))


def mirror(pts, cx=120):
    return [(2 * cx - x, y) for x, y in pts]


def qbez(p0, c, p1, n=14):
    out = []
    for i in range(n + 1):
        t = i / n
        out.append(((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0],
                    (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1]))
    return out


def resample(poly, n):
    seg = [math.hypot(*sub(poly[i + 1], poly[i])) for i in range(len(poly) - 1)]
    total = sum(seg)
    out, acc, i = [], 0.0, 0
    for k in range(n + 1):
        target = total * k / n
        while i < len(seg) - 1 and acc + seg[i] < target:
            acc += seg[i]
            i += 1
        t = 0 if seg[i] == 0 else (target - acc) / seg[i]
        out.append(lerp(poly[i], poly[i + 1], min(max(t, 0), 1)))
    return out


def reg(c, r, n=6, start=-90):
    return [polar(c, r, start + 360 * k / n) for k in range(n)]


def gem_pts(c, w, h):
    x, y = c
    return [(x, y - h / 2), (x + w / 2, y), (x, y + h / 2), (x - w / 2, y)]


# ── metals (A) ────────────────────────────────────────────────────────
METALS = {
    'silver': dict(l1='#FFFFFF', l2='#E2E7E4', m='#B3BBB7', d1='#79827E', d2='#424A46', edge='#FFFFFF'),
    'steel':  dict(l1='#F2F7FB', l2='#C6D3DD', m='#8FA2B2', d1='#56697A', d2='#2A3744', edge='#F4F8FB'),
    'green':  dict(l1='#C2F3CB', l2='#62D47B', m='#25A443', d1='#0B6A27', d2='#053A15', edge='#F5F5F0'),
    'gold':   dict(l1='#FFF8D6', l2='#F6DB80', m='#DFB044', d1='#A5701A', d2='#5C3C0F', edge='#FFF5CF'),
    'pale':   dict(l1='#FFFCEE', l2='#FBEBB2', m='#EDCD72', d1='#B98B2B', d2='#6D4913', edge='#FFFBEA'),
}
ACCENT = '#D29C27'


def metal_defs():
    out = []
    for k, m in METALS.items():
        for name, a, b in (('L', m['l1'], m['l2']), ('M', m['l2'], m['m']), ('D', m['m'], m['d1']), ('K', m['d1'], m['d2'])):
            out.append(f'<linearGradient id="{k}{name}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>')
    return ''.join(out)


def tone(m, v):
    """Flat facet colour from how much a face turns to the light (-1 to 1)."""
    pal = [m['d2'], m['d1'], m['m'], m['l2'], m['l1']]
    return pal[max(0, min(4, round((v + 1) / 2 * 4)))]


def keyline(pts, w=2.4):
    return f'<path d="{d_of(pts)}" fill="none" stroke="#030504" stroke-width="{w}" stroke-linejoin="round"/>'


def edge(pts, m, op=.5, w=.9):
    return f'<path d="{d_of(pts)}" fill="none" stroke="{METALS[m]["edge"]}" stroke-opacity="{op}" stroke-width="{w}" stroke-linejoin="round"/>'


def ribbon(e1, e2, m, kw=2.4, eop=.5):
    """A blade from two edges that run base to tip: split on its spine into a lit and a shaded facet."""
    mid = [lerp(a, b, .5) for a, b in zip(e1, e2)]
    whole = e1 + e2[::-1]
    fa = e1 + mid[::-1]
    fb = mid + e2[::-1]
    c = centroid(whole)
    lit, shade = (fa, fb) if dot(sub(centroid(fa), c), LIGHT) > 0 else (fb, fa)
    return (keyline(whole, kw) + f'<path d="{d_of(lit)}" fill="url(#{m}L)"/>'
            f'<path d="{d_of(shade)}" fill="url(#{m}D)"/>' + edge(whole, m, eop))


def gem(c, w, h, m, kw=2):
    x, y = c
    t, r, b, l = (x, y - h / 2), (x + w / 2, y), (x, y + h / 2), (x - w / 2, y)
    return (keyline([t, r, b, l], kw) +
            f'<path d="{d_of([t, l, c])}" fill="url(#{m}L)"/><path d="{d_of([t, c, r])}" fill="url(#{m}M)"/>'
            f'<path d="{d_of([l, b, c])}" fill="url(#{m}D)"/><path d="{d_of([c, b, r])}" fill="url(#{m}K)"/>' + edge([t, r, b, l], m, .45, .7))


def band(outer, inner, m, c, flip=False):
    """A faceted frame band between two closed outlines; each side is lit by the way it faces."""
    out = []
    n = len(outer)
    for k in range(n):
        q = [outer[k], outer[(k + 1) % n], inner[(k + 1) % n], inner[k]]
        v = dot(unit(sub(centroid(q), c)), LIGHT)
        out.append(f'<path d="{d_of(q)}" fill="{tone(METALS[m], -v if flip else v)}" stroke="{tone(METALS[m], -v if flip else v)}" stroke-width=".35" stroke-linejoin="round"/>')
    return ''.join(out)


def frame(outer_fn, m, c, t=6, lip=2.2):
    o, i1, i2 = outer_fn(0), outer_fn(t), outer_fn(t + lip)
    return keyline(o, 2.6) + band(o, i1, m, c) + band(i1, i2, m, c, flip=True) + keyline(i2, 1.4)


def plate(pts):
    return (f'<path d="{d_of(pts)}" fill="url(#plate)"/>')


# ── shared ornaments (A) ──────────────────────────────────────────────
def leaf(base, tip, w, m, bend=0.0, kw=2.0):
    d = unit(sub(tip, base))
    nrm = perp(d)
    midp = lerp(base, tip, .5)
    c1 = add(midp, mul(nrm, 2 * w + 2 * bend))
    c2 = add(midp, mul(nrm, -2 * w + 2 * bend))
    return ribbon(qbez(base, c1, tip, 10), qbez(base, c2, tip, 10), m, kw, .45)


def laurels(c, R, a0, a1, n, m, L=28, W=4.4):
    """Two mirrored laurel branches; angles run from the bottom (0) up the side."""
    out = []
    for side in (-1, 1):
        stem = [(c[0] + side * R * math.sin(math.radians(a)), c[1] + R * math.cos(math.radians(a)))
                for a in [a0 - 8 + (a1 - a0 + 8) * k / 30 for k in range(31)]]
        sd = f'M{" ".join(f"{fmt(x)},{fmt(y)}" for x, y in stem)}'
        out.append(f'<path d="{sd}" fill="none" stroke="#030504" stroke-width="4.2" stroke-linecap="round"/>')
        out.append(f'<path d="{sd}" fill="none" stroke="{METALS[m]["d1"]}" stroke-width="2" stroke-linecap="round"/>')
        for k in range(n):
            a = math.radians(a0 + (a1 - a0) * k / max(1, n - 1))
            base = (c[0] + side * R * math.sin(a), c[1] + R * math.cos(a))
            tang = unit((side * math.cos(a), -math.sin(a)))
            outw = unit(sub(base, c))
            for tilt, ln, wd in ((-24, L * .82, W * .86), (28, L, W)):
                t = math.radians(tilt)
                dirv = unit(add(mul(tang, math.cos(t)), mul(outw, math.sin(t))))
                out.append(leaf(base, add(base, mul(dirv, ln)), wd, m, bend=side * -.5))
    return ''.join(out)


WING_A = [((98, 74), (50, -9), 10.5), ((92, 82), (18, 4), 11), ((88, 92), (-4, 28), 11),
          ((85, 102), (-13, 58), 10.5), ((84, 112), (-12, 90), 9.5)]


def feather_edges(root, tip, w, bow=-5.0, n=18):
    """A broad feather: full width for most of its length, then a pointed, blade-like tip."""
    d = unit(sub(tip, root))
    nrm = perp(d)
    if dot(nrm, (0, -1)) < 0:
        nrm = mul(nrm, -1)
    ln = math.hypot(*sub(tip, root))
    e1, e2 = [], []
    for i in range(n + 1):
        t = i / n
        spine = add(add(root, mul(d, ln * t)), mul(nrm, bow * math.sin(math.pi * t)))
        up = w * min(1, (1 - t) / .32) ** .55
        lo = w * min(1, (1 - t) / .42) ** .8
        e1.append(add(spine, mul(nrm, up)))
        e2.append(add(spine, mul(nrm, -lo)))
    return e1, e2


def wings(m):
    """Swept wings, one feather fan per side; upper feathers lie on top."""
    out = []
    for side in (-1, 1):
        for root, tip, w in WING_A[::-1]:
            if side == 1:
                root, tip = (240 - root[0], root[1]), (240 - tip[0], tip[1])
            e1, e2 = feather_edges(root, tip, w)
            out.append(ribbon(e1, e2, m, 2.6, .55))
    return ''.join(out)


def dashed_ring(c, r, color, op=.8, w=1.3, dash='16 6'):
    return f'<circle cx="{fmt(c[0])}" cy="{fmt(c[1])}" r="{fmt(r)}" fill="none" stroke="{color}" stroke-opacity="{op}" stroke-width="{w}" stroke-dasharray="{dash}"/>'


def poly_line(pts, color, op=.8, w=1.3, dash=None):
    da = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<path d="{d_of(pts)}" fill="none" stroke="{color}" stroke-opacity="{op}" stroke-width="{w}" stroke-linejoin="round"{da}/>'


# ── A: emblems ────────────────────────────────────────────────────────
C = (120, 120)


def diamond(off, a=62, b=84):
    d = a * b / math.hypot(a, b)
    k = (d - off) / d
    return [(120, 120 - b * k), (120 + a * k, 120), (120, 120 + b * k), (120 - a * k, 120)]


def challenger_core():
    s = [plate(diamond(7)), frame(diamond, 'silver', C)]
    s.append(poly_line(diamond(14), '#C9CFCB', .55, 1.1))
    s.append(gem((120, 30), 12, 22, 'silver'))
    s.append(gem((120, 210), 10, 16, 'silver'))
    s.append(gem((55, 120), 9, 9, 'silver', 1.6))
    s.append(gem((185, 120), 9, 9, 'silver', 1.6))
    # arrowhead: four facets around a ridge
    T, L, B, R, Cc = (120, 62), (92, 130), (120, 140), (148, 130), (120, 117)
    s.append(keyline([T, R, B, L], 2.6))
    s.append(f'<path d="{d_of([T, L, Cc])}" fill="url(#silverL)"/><path d="{d_of([T, Cc, R])}" fill="url(#silverM)"/>'
             f'<path d="{d_of([L, B, Cc])}" fill="url(#silverD)"/><path d="{d_of([Cc, B, R])}" fill="url(#silverK)"/>')
    s.append(edge([T, R, B, L], 'silver', .6))
    s.append(ribbon([(116, 138), (116, 178), (120, 194)], [(124, 138), (124, 178), (120, 194)], 'silver'))
    s.append(gem((120, 158), 18, 11, 'silver', 1.8))
    return ''.join(s)


def vortex_blades(c, r0, r1, wmax, sweep, start, n=4, steps=30):
    blades = []
    for k in range(n):
        a0 = start + k * 360 / n
        e1, e2 = [], []
        for i in range(steps + 1):
            t = i / steps
            ang = a0 + sweep * t
            ro = r0 + (r1 - r0) * t
            w = wmax * math.sin(math.pi * t ** .75) ** .9
            e1.append(polar(c, ro, ang))
            e2.append(polar(c, ro - w, ang))
        blades.append((e1, e2))
    return blades


def blader_core():
    s = [plate(reg(C, 80)), frame(lambda o: reg(C, 86 - o / math.cos(math.radians(30))), 'steel', C)]
    s.append(poly_line(reg(C, 76), ACCENT, .75, 1.1, '34 7'))
    s.append(dashed_ring(C, 64, '#9FB0BE', .45, 1, '9 6'))
    for e1, e2 in vortex_blades(C, 9, 60, 19, 165, -70):
        s.append(ribbon(e1, e2, 'steel', 2.4, .55))
    s.append(f'<circle cx="120" cy="120" r="7.5" fill="#050807" stroke="#030504" stroke-width="2"/>')
    s.append(gem((120, 31), 13, 22, 'steel'))
    s.append(gem((120, 209), 11, 18, 'steel'))
    return ''.join(s)


def ring_pts(c, r, n=48):
    return [polar(c, r, -90 + 360 * k / n) for k in range(n)]


def rider_core():
    s = [plate(ring_pts(C, 80)), frame(lambda o: ring_pts(C, 86 - o), 'green', C, 5, 2)]
    s.append(dashed_ring(C, 75, ACCENT, .8, 1.2, '18 7'))
    # four-point star: two facets per arm, hole in the middle
    for th in (-90, 0, 90, 180):
        T = polar(C, 80, th)
        for sgn in (-1, 1):
            V = polar(C, 25, th + 45 * sgn)
            ctrl = polar(C, 38, th + 9 * sgn)
            edge_pts = qbez(T, ctrl, V, 14)
            arc = [polar(C, 13, th + 45 * sgn * (1 - j / 6)) for j in range(7)]
            poly = edge_pts + arc
            v = dot(unit(sub(centroid(poly), C)), LIGHT)
            fill = f'url(#green{"L" if v > .25 else "M" if v > -.25 else "D"})'
            s.append(keyline(poly, 2.4) + f'<path d="{d_of(poly)}" fill="{fill}"/>')
    for th in (-90, 0, 90, 180):
        T = polar(C, 80, th)
        arm = []
        for sgn in (-1, 1):
            V = polar(C, 25, th + 45 * sgn)
            pts = qbez(T, polar(C, 38, th + 9 * sgn), V, 14)
            arm.append(pts)
        s.append(f'<path d="{d_of(arm[0] + arm[1][::-1])}" fill="none" stroke="#F5F5F0" stroke-opacity=".7" stroke-width="1" stroke-linejoin="round"/>')
        # lens cut in each arm
        p0, p1 = polar(C, 38, th), polar(C, 60, th)
        nrm = perp(unit(sub(p1, p0)))
        mid = lerp(p0, p1, .5)
        lens = qbez(p0, add(mid, mul(nrm, 8)), p1, 8) + qbez(p1, add(mid, mul(nrm, -8)), p0, 8)[1:-1]
        s.append(f'<path d="{d_of(lens)}" fill="#050807" stroke="#0B6A27" stroke-width="1"/>')
    hub_o, hub_i = ring_pts(C, 19, 32), ring_pts(C, 13, 32)
    s.append(keyline(hub_o, 2.2) + band(hub_o, hub_i, 'silver', C, flip=True) + keyline(hub_i, 1.2))
    return ''.join(s)


def elite_core():
    s = [plate(reg(C, 80)), frame(lambda o: reg(C, 86 - o / math.cos(math.radians(30))), 'gold', C)]
    s.append(poly_line(reg(C, 76), '#E7CA56', .7, 1.1, '30 8'))
    # blade first, then guard, grip and pommel on top
    s.append(ribbon([(107, 98), (110.5, 186), (120, 214)], [(133, 98), (129.5, 186), (120, 214)], 'pale', 2.6, .6))
    s.append(f'<path d="M120,104 L120,182" stroke="#8A5E14" stroke-opacity=".55" stroke-width="1.6"/>')
    s.append(ribbon([(115, 50), (115, 84)], [(125, 50), (125, 84)], 'gold'))
    for y in range(54, 82, 5):
        s.append(f'<path d="M115,{y + 3} L125,{y}" stroke="#3F2909" stroke-opacity=".75" stroke-width="1.3"/>')
    for side in (-1, 1):
        top = [(120 + side * 12, 84), (120 + side * 36, 84), (120 + side * 50, 73)]
        bot = [(120 + side * 12, 97), (120 + side * 38, 97), (120 + side * 47, 87), (120 + side * 50, 73)]
        s.append(ribbon(resample(top, 16), resample(bot, 16), 'gold', 2.4, .55))
    blk = [(106, 82), (134, 82), (134, 99), (106, 99)]
    s.append(keyline(blk, 2.2) + f'<path d="{d_of([(106, 82), (134, 82), (106, 99)])}" fill="url(#goldL)"/><path d="{d_of([(134, 82), (134, 99), (106, 99)])}" fill="url(#goldD)"/>')
    s.append(gem((120, 90.5), 12, 14, 'green', 1.6))
    s.append(gem((120, 37), 17, 28, 'gold'))
    return ''.join(s)


CORES = {'challenger': (challenger_core, 'silver'), 'blader': (blader_core, 'steel'),
         'rider': (rider_core, 'green'), 'elite': (elite_core, 'gold')}
ORN = {'challenger': 'silver', 'blader': 'steel', 'rider': 'gold', 'elite': 'gold'}


def accent_frame(rank):
    if rank == 'challenger':
        h = reg(C, 94)
        return poly_line(h, ACCENT, .85, 1.3, '46 8') + ''.join(f'<circle cx="{fmt(x)}" cy="{fmt(y)}" r="2.4" fill="{ACCENT}"/>' for x, y in h)
    if rank == 'blader':
        return dashed_ring(C, 97, ACCENT, .8, 1.3, '22 6') + dashed_ring(C, 101, '#9FB0BE', .45, 1, '4 9')
    if rank == 'rider':
        return dashed_ring(C, 95, ACCENT, .85, 1.4, '26 7') + gem((120, 25), 10, 16, 'gold', 1.6) + gem((120, 215), 10, 16, 'gold', 1.6)
    h = reg(C, 96)
    return poly_line(h, '#E7CA56', .85, 1.3, '40 9') + ''.join(f'<circle cx="{fmt(x)}" cy="{fmt(y)}" r="2.4" fill="#E7CA56"/>' for x, y in h)


def a_svg(rank, tier):
    core, metal = CORES[rank]
    orn = ORN[rank]
    back, mid = [], []
    if tier == 'rank':
        mid.append(laurels((120, 126), 98, 18, 146, 10, orn))
        body = (f'<circle cx="120" cy="120" r="84" fill="url(#plate)"/>' +
                frame(lambda o: ring_pts(C, 90 - o), orn if rank != 'blader' else 'steel', C, 4, 1.6))
        back.append(body)
    else:
        if tier >= 5:
            back.append(wings(orn))
        if tier >= 2:
            back.append(accent_frame(rank))
        if tier == 3:
            mid.append(laurels((120, 126), 98, 20, 64, 4, orn))
        if tier == 4:
            mid.append(laurels((120, 126), 98, 20, 124, 8, orn))
        if tier == 5:
            mid.append(laurels((120, 126), 98, 20, 98, 6, orn))
    aura = ''
    if tier == 'rank' or tier >= 4:
        aura = '<circle cx="120" cy="120" r="112" fill="url(#aura)"/>'
    return svg_wrap(f'{aura}<g filter="url(#sh)">{"".join(back)}{"".join(mid)}{core()}</g>', metal)


AURA = {'silver': '#E6EAE7', 'steel': '#A9BCD0', 'green': '#4CC468', 'gold': '#E7CA56'}


def svg_wrap(body, metal):
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -16 272 272" width="272" height="272">'
            f'<defs>{metal_defs()}'
            '<radialGradient id="plate" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#1A231E"/><stop offset=".6" stop-color="#0B110D"/><stop offset="1" stop-color="#040705"/></radialGradient>'
            f'<radialGradient id="aura" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="{AURA[metal]}" stop-opacity=".2"/><stop offset="1" stop-color="{AURA[metal]}" stop-opacity="0"/></radialGradient>'
            '<filter id="sh" x="-10%" y="-10%" width="120%" height="125%" color-interpolation-filters="sRGB"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".55"/></filter>'
            f'</defs>{body}</svg>')


# ── B: icon-style medallions ──────────────────────────────────────────
def rim(kind):
    src = open(os.path.join(RIMS, f'hex-rim-{kind}.svg')).read()
    return re.sub(r'^<svg[^>]*>|</svg>\s*$', '', src.strip())


ENAMEL = {
    'challenger': ['#4E5853', '#424B47', '#2C3330', '#3A423E', '#48514C', '#5A645F'],
    'blader':     ['#20262A', '#191E22', '#0D1013', '#15191C', '#1D2226', '#262D32'],
    'rider':      ['#0A6125', '#075119', '#043B14', '#07521E', '#0B6629', '#0E7530'],
    'elite':      ['#5E3E10', '#4A300B', '#2E1D06', '#3F2909', '#56390E', '#6E4A14'],
}
B_RIM = {'challenger': 'steel', 'blader': 'steel', 'rider': 'gold', 'elite': 'gold'}
B_SILVER = {'challenger': True, 'blader': True, 'rider': False, 'elite': False}


def glyph_challenger():
    a, b, t = 9.6, 10.8, 1.9
    d = a * b / math.hypot(a, b)
    k = (d - t) / d
    o = [(12, 12 - b), (12 + a, 12), (12, 12 + b), (12 - a, 12)]
    i = [(12, 12 - b * k), (12 - a * k, 12), (12, 12 + b * k), (12 + a * k, 12)]
    arrow = [(12, 6.2), (15.7, 12.9), (12.95, 12.0), (12.95, 17.0), (12, 18.6), (11.05, 17.0), (11.05, 12.0), (8.3, 12.9)]
    return f'<path fill-rule="evenodd" d="{d_of(o)}{d_of(i)}"/><path d="{d_of(arrow)}"/>'


def glyph_blader():
    out = []
    for e1, e2 in vortex_blades((12, 12), 1.2, 10.9, 3.4, 165, -70, steps=24):
        out.append(d_of(e1 + e2[::-1]))
    hub = [polar((12, 12), 1.9, a) for a in range(0, 360, 30)]
    return f'<path d="{"".join(out)}{d_of(hub)}"/>'


def glyph_rider():
    c = (12, 12)
    pts = []
    for k, th in enumerate((-90, 0, 90, 180)):
        T = polar(c, 11.2, th)
        Vn = polar(c, 4.3, th + 45)
        # straight leading edge, curved trailing edge: the star reads as spinning
        pts.append(T)
        pts += qbez(T, polar(c, 5.6, th + 20), Vn, 10)[1:]
    hole = [polar(c, 2.1, a) for a in range(0, 360, 20)][::-1]
    slots = ''
    return f'<path fill-rule="evenodd" d="{d_of(pts)}{d_of(hole)}"/>{slots}'


def glyph_elite():
    pommel = [(12, .8), (13.7, 3.1), (12, 5.6), (10.3, 3.1)]
    grip = [(11.05, 5.0), (12.95, 5.0), (12.95, 8.9), (11.05, 8.9)]
    guard = [(3.7, 7.5), (6.7, 8.9), (17.3, 8.9), (20.3, 7.5), (19.0, 10.7), (5.0, 10.7)]
    blade = [(9.7, 11.1), (14.3, 11.1), (13.5, 19.6), (12, 23.2), (10.5, 19.6)]
    slot = [(11.4, 12.4), (12.6, 12.4), (12.6, 17.6), (12, 18.8), (11.4, 17.6)]
    return (f'<path d="{d_of(pommel)}{d_of(grip)}{d_of(guard)}"/>'
            f'<path fill-rule="evenodd" d="{d_of(blade)}{d_of(slot[::-1])}"/>')


GLYPHS = {'challenger': glyph_challenger, 'blader': glyph_blader, 'rider': glyph_rider, 'elite': glyph_elite}

MC = (120, 112)   # medallion centre
MR = 70           # medallion vertex radius


def b_defs():
    return (
        '<linearGradient id="gg" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="22"><stop offset="0" stop-color="#FFF9DA"/><stop offset=".38" stop-color="#F8DF86"/><stop offset=".7" stop-color="#EBC151"/><stop offset="1" stop-color="#D19A2E"/></linearGradient>'
        '<linearGradient id="gs" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="22"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".42" stop-color="#E6EAE7"/><stop offset=".72" stop-color="#C2C9C4"/><stop offset="1" stop-color="#97A19B"/></linearGradient>'
        '<linearGradient id="og" gradientUnits="userSpaceOnUse" x1="0" y1="10" x2="0" y2="225"><stop offset="0" stop-color="#FFF9DA"/><stop offset=".35" stop-color="#F8DF86"/><stop offset=".68" stop-color="#EBC151"/><stop offset="1" stop-color="#C38C24"/></linearGradient>'
        '<linearGradient id="os" gradientUnits="userSpaceOnUse" x1="0" y1="10" x2="0" y2="225"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".4" stop-color="#E6EAE7"/><stop offset=".72" stop-color="#C2C9C4"/><stop offset="1" stop-color="#8E9893"/></linearGradient>'
        '<radialGradient id="vig" gradientUnits="userSpaceOnUse" cx="120" cy="107" r="86"><stop offset=".34" stop-color="#000602" stop-opacity="0"/><stop offset="1" stop-color="#000602" stop-opacity=".42"/></radialGradient>'
        # glyph filter, same values as f-glyph in the design system (24 grid)
        '<filter id="fg" x="-30%" y="-30%" width="160%" height="165%" color-interpolation-filters="sRGB">'
        '<feMorphology in="SourceAlpha" operator="dilate" radius=".5" result="dil"/>'
        '<feFlood flood-color="#010A04" flood-opacity=".85"/><feComposite in2="dil" operator="in" result="key"/>'
        '<feOffset in="dil" dy="1.1" result="dsa"/><feGaussianBlur in="dsa" stdDeviation=".45" result="dsb"/>'
        '<feFlood flood-color="#000" flood-opacity=".6"/><feComposite in2="dsb" operator="in" result="drop"/>'
        '<feGaussianBlur in="SourceAlpha" stdDeviation="1.8" result="gb"/>'
        '<feFlood flood-color="#FFE08A" flood-opacity=".22"/><feComposite in2="gb" operator="in" result="glow"/>'
        '<feOffset in="SourceAlpha" dx=".7" dy=".7" result="o1"/><feComposite in="SourceAlpha" in2="o1" operator="out" result="tl"/>'
        '<feFlood flood-color="#FFFFFF" flood-opacity=".7"/><feComposite in2="tl" operator="in" result="lite"/>'
        '<feOffset in="SourceAlpha" dx="-.7" dy="-.7" result="o2"/><feComposite in="SourceAlpha" in2="o2" operator="out" result="br"/>'
        '<feFlood flood-color="#2A1803" flood-opacity=".55"/><feComposite in2="br" operator="in" result="dark"/>'
        '<feMerge><feMergeNode in="glow"/><feMergeNode in="drop"/><feMergeNode in="key"/><feMergeNode in="SourceGraphic"/><feMergeNode in="dark"/><feMergeNode in="lite"/></feMerge></filter>'
        # the same filter scaled to the 240 box, for the tier ornaments
        '<filter id="fo" x="-20%" y="-20%" width="140%" height="145%" color-interpolation-filters="sRGB">'
        '<feMorphology in="SourceAlpha" operator="dilate" radius="1.4" result="dil"/>'
        '<feFlood flood-color="#010A04" flood-opacity=".88"/><feComposite in2="dil" operator="in" result="key"/>'
        '<feOffset in="dil" dy="3" result="dsa"/><feGaussianBlur in="dsa" stdDeviation="1.4" result="dsb"/>'
        '<feFlood flood-color="#000" flood-opacity=".6"/><feComposite in2="dsb" operator="in" result="drop"/>'
        '<feOffset in="SourceAlpha" dx="1.8" dy="1.8" result="o1"/><feComposite in="SourceAlpha" in2="o1" operator="out" result="tl"/>'
        '<feFlood flood-color="#FFFFFF" flood-opacity=".72"/><feComposite in2="tl" operator="in" result="lite"/>'
        '<feOffset in="SourceAlpha" dx="-1.8" dy="-1.8" result="o2"/><feComposite in="SourceAlpha" in2="o2" operator="out" result="br"/>'
        '<feFlood flood-color="#2A1803" flood-opacity=".6"/><feComposite in2="br" operator="in" result="dark"/>'
        '<feMerge><feMergeNode in="drop"/><feMergeNode in="key"/><feMergeNode in="SourceGraphic"/><feMergeNode in="dark"/><feMergeNode in="lite"/></feMerge></filter>'
        '<filter id="fn" x="-30%" y="-30%" width="160%" height="170%" color-interpolation-filters="sRGB">'
        '<feMorphology in="SourceAlpha" operator="dilate" radius=".8" result="dil"/>'
        '<feFlood flood-color="#010A04" flood-opacity=".9"/><feComposite in2="dil" operator="in" result="key"/>'
        '<feOffset in="SourceAlpha" dx=".9" dy=".9" result="o1"/><feComposite in="SourceAlpha" in2="o1" operator="out" result="tl"/>'
        '<feFlood flood-color="#FFFFFF" flood-opacity=".7"/><feComposite in2="tl" operator="in" result="lite"/>'
        '<feMerge><feMergeNode in="key"/><feMergeNode in="SourceGraphic"/><feMergeNode in="lite"/></feMerge></filter>'
        '<filter id="rs" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="2.5" stdDeviation="2.6" flood-color="#000" flood-opacity=".5"/></filter>'
    )


def medallion(rank):
    f = ENAMEL[rank]
    inner = reg(MC, MR * (1 - .128))
    facets = ''.join(f'<path d="{d_of([MC, inner[k], inner[(k + 1) % 6]])}" fill="{f[k]}" stroke="{f[k]}" stroke-width=".4"/>' for k in range(6))
    s = MR * 2 / 200
    g = MR * 2 * .58
    fill = 'gs' if B_SILVER[rank] else 'gg'
    return (f'<g filter="url(#rs)"><g transform="translate({fmt(MC[0] - MR)},{fmt(MC[1] - MR)}) scale({fmt(s)})">{rim(B_RIM[rank])}</g></g>'
            f'{facets}<path d="{d_of(inner)}" fill="url(#vig)"/>'
            f'<svg x="{fmt(MC[0] - g / 2)}" y="{fmt(MC[1] - g / 2)}" width="{fmt(g)}" height="{fmt(g)}" viewBox="0 0 24 24" overflow="visible">'
            f'<g fill="url(#{fill})" filter="url(#fg)">{GLYPHS[rank]()}</g></svg>')


def cut_rect(cx, cy, w, h, c):
    x0, x1, y0, y1 = cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2
    return [(x0 + c, y0), (x1 - c, y0), (x1, y0 + c), (x1, y1 - c), (x1 - c, y1), (x0 + c, y1), (x0, y1 - c), (x0, y0 + c)]


def numeral_paths(n, cx, cy, h=13):
    """Roman numerals drawn from straight strokes, so they need no font."""
    seq = {1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V'}[n]
    wI, wV, gap = 4.8, 14.0, 2.9
    total = sum(wI if ch == 'I' else wV for ch in seq) + gap * (len(seq) - 1)
    x = cx - total / 2
    y0, y1 = cy - h / 2, cy + h / 2
    out = []
    for ch in seq:
        if ch == 'I':
            out.append(d_of([(x, y0), (x + wI, y0), (x + wI, y1), (x, y1)]))
            x += wI + gap
        else:
            m = x + wV / 2
            out.append(d_of([(x, y0), (x + 4.9, y0), (m, y0 + h * .6), (x + wV - 4.9, y0), (x + wV, y0), (m + 2.3, y1), (m - 2.3, y1)]))
            x += wV + gap
    return ''.join(out)


def b_plate(rank, tier):
    fill = 'os' if B_SILVER[rank] else 'og'
    outer = cut_rect(120, 192, 72, 30, 9)
    inner = cut_rect(120, 192, 64, 22, 6.5)
    return (f'<g filter="url(#fo)"><path d="{d_of(outer)}" fill="url(#{fill})"/></g>'
            f'<path d="{d_of(inner)}" fill="{ENAMEL[rank][2]}"/>'
            f'<g fill="url(#{fill})" filter="url(#fn)"><path d="{numeral_paths(tier, 120, 192, 14.5)}"/></g>')


def b_fins():
    left = [(66, 98), (44, 98), (26, 112), (44, 126), (66, 126)]
    slot = [(58, 106), (46, 106), (40, 112), (46, 118), (58, 118)]
    return d_of(left) + d_of(slot[::-1]) + d_of(mirror(left)) + d_of(mirror(slot)[::-1])


def b_crest():
    g = [(120, 9), (132, 27), (124, 34), (124, 46), (116, 46), (116, 34), (108, 27)]
    return d_of(g)


def angular_leaf(base, dirv, L, W):
    nrm = perp(dirv)
    p = lambda t, w: add(add(base, mul(dirv, L * t)), mul(nrm, W * w))
    return [base, p(.28, 1), p(.68, .9), p(1, 0), p(.68, -.9), p(.28, -1)]


def b_laurels(a1=116, n=5):
    out = []
    c, R = (120, 116), 86
    for side in (-1, 1):
        a0 = 34
        stem_o, stem_i = [], []
        for k in range(25):
            a = math.radians(a0 - 6 + (a1 - a0 + 6) * k / 24)
            stem_o.append((c[0] + side * (R + 1.7) * math.sin(a), c[1] + (R + 1.7) * math.cos(a)))
            stem_i.append((c[0] + side * (R - 1.7) * math.sin(a), c[1] + (R - 1.7) * math.cos(a)))
        out.append(d_of(stem_o + stem_i[::-1]))
        for k in range(n):
            a = math.radians(a0 + (a1 - a0) * k / (n - 1))
            base = (c[0] + side * R * math.sin(a), c[1] + R * math.cos(a))
            tang = unit((side * math.cos(a), -math.sin(a)))
            outw = unit(sub(base, c))
            for tilt, ln, wd in ((30, 27, 6.6), (-26, 20, 5.2)):
                t = math.radians(tilt)
                dirv = unit(add(mul(tang, math.cos(t)), mul(outw, math.sin(t))))
                out.append(d_of(angular_leaf(base, dirv, ln, wd)))
    return ''.join(out)


WING_B = [((68, 84), 24, 70, 14), ((68, 102), 13, 62, 13), ((68, 120), 2, 52, 12)]


def b_wings():
    """Flat stacked wings at the sides, where the fins were: the fins grow into wings at tier V."""
    out = []
    for side in (-1, 1):
        for root, ang, ln, w in WING_B:
            if side == 1:
                root = (240 - root[0], root[1])
            a = math.radians(ang)
            d = (side * math.cos(a), -math.sin(a))
            nrm = perp(d)
            if dot(nrm, (0, -1)) < 0:
                nrm = mul(nrm, -1)
            p = lambda t, s, r=root, d=d, ln=ln, nrm=nrm: add(add(r, mul(d, ln * t)), mul(nrm, s))
            out.append(d_of([p(0, w / 2), p(1, w / 2), p(1 - w / ln, -w / 2), p(0, -w / 2)]))
    return ''.join(out)


def b_laurels_low():
    return b_laurels(a1=92, n=4)


def b_svg(rank, tier):
    fill = 'os' if B_SILVER[rank] else 'og'
    if tier == 'rank':
        body = medallion(rank)
        vb = f'{MC[0] - MR - 6} {MC[1] - MR - 6} {MR * 2 + 12} {MR * 2 + 14}'
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{MR * 2 + 12}" height="{MR * 2 + 14}"><defs>{b_defs()}</defs>{body}</svg>'
    behind = []
    if tier >= 5:
        behind.append(b_wings())
    if 2 <= tier <= 4:
        behind.append(b_fins())
    if tier == 4:
        behind.append(b_laurels())
    if tier == 5:
        behind.append(b_laurels_low())
    if tier >= 3:
        behind.append(b_crest())
    orn = f'<g filter="url(#fo)"><path fill-rule="evenodd" fill="url(#{fill})" d="{"".join(behind)}"/></g>' if behind else ''
    body = orn + medallion(rank) + b_plate(rank, tier)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><defs>{b_defs()}</defs>{body}</svg>'


def main():
    for opt in ('a', 'b'):
        os.makedirs(os.path.join(OUT, opt), exist_ok=True)
    count = 0
    for rank in ('challenger', 'blader', 'rider', 'elite'):
        for tier in ('rank', 1, 2, 3, 4, 5):
            name = f'{rank}-rank.svg' if tier == 'rank' else f'{rank}-{tier}.svg'
            for opt, fn in (('a', a_svg), ('b', b_svg)):
                with open(os.path.join(OUT, opt, name), 'w') as fh:
                    fh.write(fn(rank, tier))
                count += 1
    print(f'wrote {count} files to {OUT}')


if __name__ == '__main__':
    main()
