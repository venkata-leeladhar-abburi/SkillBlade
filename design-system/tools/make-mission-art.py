"""Draws the ten mission scenes used on the portal's Missions page.

Run:  python3 -I design-system/tools/make-mission-art.py
Out:  portal/public/mission-art/<mission id>.svg   (600 x 720; the café street is 1400 x 720 for the wide banner)

One light source per scene, dark silhouettes in front, brand colours only.
To use painted art later, save a file with the same mission id and change the extension in MissionArt.
"""
import random
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "portal/public/mission-art"
OUT.mkdir(parents=True, exist_ok=True)

INK = "#030504"
# sky top, sky low, haze, light, light core
PAL = {
    "steel": ("#0A100D", "#33423B", "#8FA69B", "#D5E6DC", "#FFFFFF"),
    "green": ("#021207", "#07491D", "#259F3C", "#8AD99A", "#F1FFE9"),
    "gold": ("#0D0903", "#4A300B", "#B07A1C", "#F3DB7A", "#FFFBE6"),
    "onyx": ("#030504", "#0D2114", "#1C6B36", "#E7CA56", "#FFF8D2"),
}


class Scene:
    def __init__(self, name, pal, w=600, h=720):
        self.name, self.w, self.h, self.seed = name, w, h, random.Random(name)
        self.top, self.low, self.haze, self.light, self.core = PAL[pal]
        self.b, self.n, self.d = [], 0, []
        self.d.append(f'<linearGradient id="sky" x2="0" y2="1"><stop offset="0" stop-color="{self.top}"/><stop offset=".72" stop-color="{self.low}"/><stop offset="1" stop-color="{self.top}"/></linearGradient>')
        self.d.append('<filter id="b4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter><filter id="b14" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>')
        self.a(f'<rect width="{w}" height="{h}" fill="url(#sky)"/>')

    def a(self, s):
        self.b.append(s)

    def glow(self, x, y, rx, ry=None, c=None, o=1.0):
        self.n += 1
        c = c or self.haze
        self.d.append(f'<radialGradient id="g{self.n}"><stop offset="0" stop-color="{c}" stop-opacity="{o}"/><stop offset=".45" stop-color="{c}" stop-opacity="{o*.38:.3f}"/><stop offset="1" stop-color="{c}" stop-opacity="0"/></radialGradient>')
        self.a(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry or rx}" fill="url(#g{self.n})"/>')

    def grad(self, *stops, x2=0, y2=1):
        self.n += 1
        s = "".join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in stops)
        self.d.append(f'<linearGradient id="l{self.n}" x2="{x2}" y2="{y2}">{s}</linearGradient>')
        return f"url(#l{self.n})"

    def rect(self, x, y, w, h, f, rx=0, extra=""):
        self.a(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{f}" {extra}/>')

    def path(self, d, f="none", extra=""):
        self.a(f'<path d="{d}" fill="{f}" {extra}/>')

    def line(self, d, c, w=2, extra=""):
        self.a(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" {extra}/>')

    def beam(self, x, y, x1, x2, y2, o=.4, c=None):
        c = c or self.light
        f = self.grad((0, c, o), (1, c, 0))
        self.path(f"M{x-5} {y}L{x+5} {y}L{x2} {y2}L{x1} {y2}Z", f, 'filter="url(#b4)"')

    def dust(self, n, x0, y0, x1, y1, c=None):
        r = self.seed
        for _ in range(n):
            self.a(f'<circle cx="{r.uniform(x0,x1):.0f}" cy="{r.uniform(y0,y1):.0f}" r="{r.uniform(.8,2.8):.1f}" fill="{c or self.light}" opacity="{r.uniform(.2,.85):.2f}"/>')

    def person(self, x, y, s=1.0, f=INK, rim=None):
        """Standing figure seen from behind, feet at (x, y)."""
        e = f'stroke="{rim}" stroke-width="{1.2/s:.2f}" stroke-opacity=".45"' if rim else ""
        self.a(
            f'<g transform="translate({x} {y}) scale({s})" fill="{f}">'
            f'<path d="M-15 0L-13 -56H-2L-4 0ZM5 0L3 -56H14L17 -2L16 0Z"/>'                                   # legs
            f'<path d="M-18 -1Q-10 -8 -3 0ZM4 0Q12 -8 20 0Z"/>'                                              # shoes
            f'<path d="M-10 -146Q-25 -141 -27 -124L-34 -78L-26 -75L-19 -104L-25 -42Q0 -34 25 -44L19 -104L27 -76L35 -80L27 -124Q25 -141 10 -146Z" {e}/>'  # long coat, arms
            f'<path d="M-13 -146Q-16 -174 0 -175T13 -146Q0 -138 -13 -146Z" {e}/></g>'                        # hood
        )

    def crowd(self, y, n, s, f=INK, hands=.35, x0=-20, x1=None):
        r = self.seed
        x1 = x1 or self.w + 20
        for i in range(n):
            x = x0 + (x1 - x0) * i / (n - 1) + r.uniform(-9, 9) * s
            yy = y + r.uniform(-12, 12) * s
            self.a(f'<circle cx="{x:.0f}" cy="{yy:.0f}" r="{17*s:.1f}" fill="{f}"/><path d="M{x-36*s:.0f} {yy+90*s:.0f}Q{x-32*s:.0f} {yy+17*s:.0f} {x:.0f} {yy+16*s:.0f}Q{x+32*s:.0f} {yy+17*s:.0f} {x+36*s:.0f} {yy+90*s:.0f}Z" fill="{f}"/>')
            if r.random() < hands:
                dx = r.choice([-1, 1]) * 24 * s
                self.line(f"M{x+dx:.0f} {yy+38*s:.0f}L{x+dx*1.25:.0f} {yy-14*s:.0f}L{x+dx*1.05:.0f} {yy-54*s:.0f}", f, 10 * s, 'stroke-linecap="round" stroke-linejoin="round"')
        self.rect(0, y + 66 * s, self.w, self.h - y, f)

    def skyline(self, base, lo, hi, f, win=None, step=(38, 84)):
        r, x = self.seed, -10
        while x < self.w:
            w, h = r.randint(*step), r.randint(lo, hi)
            self.rect(x, base - h, w, h + 5, f)
            if win:
                for wy in range(base - h + 14, base - 16, 22):
                    for wx in range(x + 9, x + w - 12, 16):
                        if r.random() < .24:
                            self.rect(wx, wy, 6, 9, win, extra=f'opacity="{r.uniform(.25,.8):.2f}"')
            x += w + r.choice([0, 0, 5])

    def floor(self, y, cx, o=.5, f=INK):
        self.rect(0, y, self.w, self.h - y, f)
        self.glow(cx, y + 6, self.w * .42, 64, self.light, o)

    def save(self):
        g = '<filter id="gr"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .5 -.17"/></filter>'
        s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" width="{self.w}" height="{self.h}"><defs>{"".join(self.d)}{g}</defs>{"".join(self.b)}<rect width="{self.w}" height="{self.h}" filter="url(#gr)" opacity=".16"/></svg>'
        (OUT / f"{self.name}.svg").write_text(s)


GOLD, WARM, HOT = "#D29C27", "#F3DB7A", "#FFF8DA"


def cup(s, x, y, k, f, extra=""):
    s.a(f'<g transform="translate({x} {y}) scale({k})" fill="{f}" {extra}><path d="M-34 -20H30V6Q30 32 0 32H-6Q-34 32 -34 6Z"/><path d="M30 -12Q54 -12 50 6Q46 20 26 18" fill="none" stroke="{f}" stroke-width="7"/><path d="M-46 38H44L36 46H-38Z"/></g>')


def steam(s, x, y, k=1.0, c="#fff", o=.5):
    for dx, w in ((-18, 7), (4, 9), (24, 6)):
        s.line(f"M{x+dx*k} {y}c{-22*k} {-34*k} {24*k} {-52*k} 0 {-92*k}s{20*k} {-50*k} {-4*k} {-86*k}", c, w * k, f'stroke-linecap="round" opacity="{o}" filter="url(#b4)"')


def cafe_front(s, x, y, w=420, h=330, lit=True, sign=True):
    """Café facade: x,y = bottom left. Big window, door, scalloped awning, cup sign."""
    s.rect(x, y - h - 70, w, h + 70, "#04100A")
    s.rect(x - 12, y - h - 84, w + 24, 20, "#0A2214")
    glass = s.grad((0, HOT if lit else "#2C5B3C", 1), (.55, WARM if lit else "#15391F", 1), (1, GOLD if lit else "#0A2213", 1))
    s.rect(x + 26, y - h + 62, w - 170, h - 122, glass)
    s.rect(x + w - 118, y - h + 62, 88, h - 62, glass)
    if lit:  # inside: lamps, shelf, people
        for lx in (x + 78, x + 146, x + 214):
            s.line(f"M{lx} {y-h+62}V{y-h+92}", "#5C3D0C", 2.5)
            s.path(f"M{lx-15} {y-h+108}Q{lx} {y-h+82} {lx+15} {y-h+108}Z", "#4A300B")
            s.glow(lx, y - h + 112, 42, 30, "#FFFFFF", .8)
        s.person(x + 92, y - 60, .72, "#6D4913")
        s.person(x + 190, y - 60, .68, "#5C3D0C")
        s.rect(x + 40, y - 104, w - 200, 46, "#5C3D0C")
        s.rect(x + 34, y - 110, w - 188, 8, "#3A2707")
    for gx in (x + 26 + (w - 170) / 3, x + 26 + (w - 170) * 2 / 3):
        s.rect(gx - 3, y - h + 62, 6, h - 122, "#04100A")
    s.rect(x + w - 77, y - h + 62, 6, h - 62, "#04100A")
    s.rect(x + w - 118, y - h + 190, 88, 7, "#04100A")
    n, aw = 9, (w + 20) / 9  # awning
    for i in range(n):
        ax = x - 10 + i * aw
        f = "#F5F5F0" if i % 2 else "#097526"
        s.path(f"M{ax+10*(1-i/n*2):.1f} {y-h-4}L{ax+aw+10*(1-(i+1)/n*2):.1f} {y-h-4}L{ax+aw:.1f} {y-h+58}Q{ax+aw/2:.1f} {y-h+84} {ax:.1f} {y-h+58}Z", f)
    s.path(f"M{x-10} {y-h-4}H{x+w+10}V{y-h+66}H{x-10}Z", s.grad((0, "#000", .05), (1, "#000", .55)))
    if sign:
        s.line(f"M{x+8} {y-h-34}H{x-66}", "#0A2214", 7)
        s.glow(x - 46, y - h + 16, 90, 90, WARM, .55)
        s.a(f'<circle cx="{x-46}" cy="{y-h+16}" r="40" fill="#04100A" stroke="{WARM}" stroke-width="5"/>')
        cup(s, x - 48, y - h + 12, .5, WARM)


def lights(s, x0, y0, x1, y1, n, sag=70):
    s.line(f"M{x0} {y0}Q{(x0+x1)/2} {(y0+y1)/2+sag*2} {x1} {y1}", "#0A2214", 3)
    for i in range(1, n):
        t = i / n
        x = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * (x0 + x1) / 2 + t * t * x1
        y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * ((y0 + y1) / 2 + sag * 2) + t * t * y1
        s.glow(round(x), round(y + 9), 26, 26, WARM, .85)
        s.a(f'<circle cx="{x:.0f}" cy="{y+9:.0f}" r="5" fill="{HOT}"/>')


# 1 · Café street at night (wide)
s = Scene("cafe-landing-design", "green", 1400, 720)
s.glow(980, 330, 620, 420, "#259F3C", .75)
s.glow(735, 118, 190, 190, "#8AD99A", .4)
s.a('<circle cx="735" cy="118" r="40" fill="#E9FBE6" opacity=".9"/>')
s.skyline(560, 150, 330, "#05331A", "#8AD99A")
s.skyline(566, 70, 190, "#032110", WARM, (56, 118))
s.floor(560, 1060, .75, "#020A05")
cafe_front(s, 900, 566)
lights(s, 520, 170, 900, 190, 9)
s.line("M520 566V160", "#020A05", 12)
s.path("M500 160H540L532 132H508Z", "#020A05"); s.glow(520, 168, 90, 90, WARM, .6)
for tx in (770, 690):  # tables
    s.rect(tx - 34, 498, 68, 7, INK); s.rect(tx - 3, 498, 6, 72, INK); s.rect(tx - 20, 568, 40, 5, INK)
cup(s, 770, 484, .32, INK)
s.person(836, 604, 1.0, INK, "#8AD99A")
for y, w, o in ((590, 330, .5), (612, 260, .34), (640, 380, .2), (674, 230, .14)):
    s.rect(1090 - w / 2, y, w, 6, WARM, 3, f'opacity="{o}" filter="url(#b4)"')
s.dust(46, 420, 120, 1380, 520, "#CFF5D3")
s.save()

# 2 · Filter coffee, close up
s = Scene("cafe-hero-card", "steel")
s.glow(300, 250, 330, 330, "#C9DCD1", .85)
s.a('<circle cx="300" cy="235" r="176" fill="none" stroke="#F1FFF6" stroke-width="2" opacity=".5"/><circle cx="300" cy="235" r="206" fill="none" stroke="#F1FFF6" stroke-width="1" opacity=".3" stroke-dasharray="3 12"/>')
s.floor(438, 300, .6, "#070B09")
steam(s, 300, 178, 1.05, "#fff", .75)
m = s.grad((0, "#1A211D", 1), (.18, "#E9F1EC", 1), (.34, "#7C8882", 1), (.58, "#222A26", 1), (.82, "#AAB6AF", 1), (1, "#151A17", 1), x2=1, y2=0)
s.path("M170 384H430L404 452Q300 474 196 452Z", m)   # davara (saucer cup)
s.a('<ellipse cx="300" cy="384" rx="130" ry="20" fill="#0B0F0D"/><ellipse cx="300" cy="382" rx="130" ry="20" fill="none" stroke="#F1FFF6" stroke-width="3"/>')
s.path("M224 188H376L354 388Q300 402 246 388Z", m)    # tumbler
s.rect(216, 180, 168, 13, "#F1F6F3", 6)
s.a('<ellipse cx="300" cy="185" rx="78" ry="13" fill="#3A2207"/><ellipse cx="292" cy="183" rx="52" ry="7" fill="#C98B3A"/><ellipse cx="284" cy="182" rx="24" ry="3.5" fill="#F7E3B4"/>')
s.dust(26, 60, 60, 540, 420, "#fff")
s.save()

# 3 · Clinic door
s = Scene("clinic-booking", "gold")
s.glow(300, 300, 360, 380, GOLD, .7)
for x in (-10, 96, 416, 522):
    s.rect(x, 60, 86, 420, "#1B1204"); s.rect(x + 8, 74, 70, 392, s.grad((0, "#2B1C06", 1), (1, "#130C02", 1)))
s.rect(178, 150, 244, 330, "#0D0903"); s.path("M196 480V262Q196 166 300 166T404 262V480Z", s.grad((0, HOT, 1), (.5, WARM, 1), (1, GOLD, 1)))
s.rect(297, 166, 6, 314, "#3A2707"); s.rect(196, 300, 208, 6, "#3A2707")
for hx in (286, 314):
    s.rect(hx - 2, 350, 4, 44, "#3A2707")
s.floor(478, 300, .85, "#0A0702")
s.glow(300, 88, 130, 100, WARM, .9)
s.a(f'<circle cx="300" cy="88" r="58" fill="#0D0903" stroke="{WARM}" stroke-width="5"/>')
s.path("M272 76C268 54 288 50 300 60C312 50 332 54 328 76C326 92 322 98 319 116C317 126 309 126 307 114C305 102 295 102 293 114C291 126 283 126 281 116C278 98 274 92 272 76Z", HOT)
for bx, d in ((40, 1), (450, 1)):   # waiting chairs
    for i in range(2):
        cx = bx + i * 58
        s.path(f"M{cx} 402Q{cx+24} 394 {cx+48} 402V446H{cx}Z", INK); s.rect(cx, 446, 50, 9, INK); s.rect(cx + 6, 454, 4, 34, INK); s.rect(cx + 40, 454, 4, 34, INK)
s.person(252, 520, .98, INK, WARM)
s.path("M300 480L404 480L520 720H140L196 480Z", s.grad((0, WARM, .34), (1, WARM, 0)))
s.dust(24, 150, 130, 460, 460)
s.save()

# 4 · Giant ticket at the gate
s = Scene("event-ticket", "steel")
s.glow(300, 235, 340, 320, "#B9D3C5", .8)
for x1, x2 in ((-120, 40), (120, 230), (380, 500), (570, 740)):
    s.beam(300, -30, x1, x2, 560, .3, "#E9FFF1")
s.a('<g transform="rotate(-5 300 232)">')
s.glow(300, 232, 270, 230, "#4CC468", .5)
s.path("M168 72H432V208A24 24 0 0 0 432 256V402H168V256A24 24 0 0 0 168 208Z", s.grad((0, "#FFFFFF", 1), (1, "#C6D6CC", 1)))
s.path("M168 72H432V150H168Z", "#097526")
s.rect(190, 92, 130, 15, "#F5F5F0"); s.rect(190, 118, 84, 9, "#8AD99A")
s.path("M398 94l7 14 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z", WARM)
s.rect(190, 170, 150, 12, "#1B261F"); s.rect(190, 192, 100, 8, "#6E7672")
s.line("M196 232H404", "#6E7672", 3, 'stroke-dasharray="8 8"')
r = random.Random(7)
for i in range(11):
    for j in range(11):
        corner = (i < 3 and j < 3) or (i > 7 and j < 3) or (i < 3 and j > 7)
        if corner or r.random() < .5:
            s.rect(240 + i * 11, 262 + j * 11, 11.6, 11.6, "#0B0F0D")
for i, j in ((0, 0), (8, 0), (0, 8)):
    s.rect(240 + i * 11 + 9, 262 + j * 11 + 9, 15, 15, "#DDE8E1")
s.a("</g>")
s.rect(40, 316, 520, 5, "#4CC468", 2); s.glow(300, 318, 330, 34, "#4CC468", .85)
s.crowd(452, 9, 1.0, "#0A100D", .25)
s.crowd(520, 7, 1.3, INK, .2)
s.dust(30, 40, 30, 560, 400, "#fff")
s.save()

# 5 · Fest stage
s = Scene("fest-app", "onyx")
s.glow(300, 300, 380, 300, GOLD, .75)
s.rect(56, 92, 488, 16, "#0B0F0D"); s.rect(56, 112, 488, 5, "#0B0F0D")
for x in range(56, 540, 24):
    s.line(f"M{x} 108L{x+12} 92L{x+24} 108", "#0B0F0D", 3)
for i, x in enumerate((110, 200, 300, 400, 490)):
    t = (190, 250, 300, 350, 410)[i]
    s.beam(x, 118, t - 60, t + 60, 470, .62, WARM if i % 2 == 0 else "#4CC468"); s.a(f'<circle cx="{x}" cy="120" r="9" fill="{HOT}"/>')
for x in (40, 516):
    s.rect(x, 92, 44, 380, INK)
    for y in range(180, 440, 52):
        s.a(f'<circle cx="{x+22}" cy="{y}" r="16" fill="#111A15" stroke="#24332A" stroke-width="3"/>')
s.rect(196, 168, 208, 128, "#04120A", 4, f'stroke="{WARM}" stroke-width="3"')
for i, h in enumerate((30, 62, 44, 88, 70, 98, 54, 80, 36)):
    s.rect(214 + i * 19.5, 282 - h, 12, h, WARM if i % 3 == 0 else "#259F3C")
s.rect(84, 398, 432, 80, "#050B07"); s.rect(84, 396, 432, 5, WARM)
s.glow(300, 380, 130, 70, HOT, .8)
for x, k in ((226, .8), (300, .96), (374, .8)):
    s.person(x, 400, k, "#050B07", WARM)
s.line("M300 300L340 262", "#050B07", 9, 'stroke-linecap="round"')
r = s.seed
for _ in range(56):
    s.a(f'<rect x="{r.uniform(30,570):.0f}" y="{r.uniform(20,390):.0f}" width="5" height="10" fill="{r.choice([WARM,"#4CC468",HOT])}" opacity="{r.uniform(.5,1):.2f}" transform="rotate({r.randint(0,90)} 300 200)"/>')
s.crowd(470, 11, .85, "#07140C", .55)
s.crowd(536, 8, 1.15, INK, .5)
s.save()

# 6 · Menu board and dish
s = Scene("menu-card", "steel")
s.glow(300, 200, 330, 300, "#A9C2B5", .75)
s.beam(300, -10, 90, 510, 460, .5, "#FFFFFF")
for x in (196, 404):
    s.line(f"M{x} 0V78", "#0B0F0D", 5, 'stroke-dasharray="9 4"')
s.rect(150, 74, 300, 236, "#5C3D0C", 5); s.rect(162, 86, 276, 212, "#0C1510")
s.rect(186, 106, 118, 16, "#F5F5F0", 2); s.line("M186 134H414", "#4CC468", 3)
for i, (w, p) in enumerate(((104, 1), (132, 0), (90, 0), (120, 1))):
    y = 156 + i * 33
    s.a(f'<circle cx="192" cy="{y+5}" r="5.5" fill="none" stroke="#4CC468" stroke-width="2.4"/><circle cx="192" cy="{y+5}" r="2.2" fill="#4CC468"/>')
    s.rect(208, y, w, 10, "#DDE8E1", 2); s.line(f"M{218+w} {y+7}H374", "#6E7672", 2, 'stroke-dasharray="2 6"'); s.rect(382, y, 32, 10, WARM, 2)
s.floor(430, 300, .7, "#070B09")
m = s.grad((0, "#28302C", 1), (.22, "#F4F9F6", 1), (.45, "#8A9690", 1), (.75, "#28302C", 1), (1, "#9BA7A1", 1), x2=1, y2=0)
s.path("M196 420Q196 332 300 332T404 420Z", m); s.a('<circle cx="300" cy="326" r="11" fill="#E9F1EC"/>')
s.a('<ellipse cx="300" cy="424" rx="142" ry="16" fill="#D5E6DC"/><ellipse cx="300" cy="430" rx="142" ry="16" fill="#59655F"/>')
s.dust(20, 80, 40, 520, 400, "#fff")
s.save()

# 7 · Café being built
s = Scene("cafe-landing-build", "green")
s.glow(330, 260, 360, 320, "#259F3C", .8)
for i in range(0, 600, 40):
    s.line(f"M{i} 0V500", "#8AD99A", 1, 'opacity=".16"'); s.line(f"M0 {i}H600", "#8AD99A", 1, 'opacity=".16"')
s.floor(486, 320, .55, "#020A05")
s.a('<g transform="translate(18 118) scale(.75)">'); cafe_front(s, 150, 494, sign=False); s.a("</g>")
for x in (96, 226, 356, 486):
    s.rect(x, 170, 7, 320, "#010603")
for y in (208, 318, 420):
    s.rect(80, y, 430, 8, "#010603")
s.line("M99 318L229 208M229 420L359 318M359 208L489 318", "#010603", 4)
s.person(166, 208, .62, INK, "#8AD99A"); s.person(430, 318, .62, INK, "#8AD99A")
s.rect(530, 40, 14, 450, "#010603"); s.rect(150, 46, 440, 12, "#010603"); s.path("M537 6L300 48H590Z", "none", 'stroke="#010603" stroke-width="4"')
s.line("M300 58V96", "#010603", 4)
s.glow(300, 138, 120, 100, WARM, .85)
s.a(f'<circle cx="300" cy="138" r="44" fill="#04100A" stroke="{WARM}" stroke-width="5"/>'); cup(s, 297, 134, .56, WARM)
s.dust(26, 40, 40, 560, 460, "#CFF5D3")
s.save()

# 8 · Reserved table by the window
s = Scene("table-booking", "gold")
s.glow(300, 230, 350, 330, GOLD, .7)
s.path("M120 450V200Q120 50 300 50T480 200V450Z", s.grad((0, "#5C3D0C", 1), (.6, "#D29C27", 1), (1, HOT, 1)))
s.a('<circle cx="374" cy="180" r="34" fill="#FFFBE6"/>')
s.path("M120 392Q180 350 236 380T350 366T480 390V450H120Z", "#6D4913"); s.path("M120 420Q210 388 300 416T480 412V450H120Z", "#4A300B")
for x in (208, 297, 386):
    s.rect(x, 50, 6, 400, "#120C02")
s.rect(120, 236, 360, 6, "#120C02")
s.path("M96 460V196Q96 24 300 24T504 196V460H480V200Q480 50 300 50T120 200V460Z", "#120C02")
s.floor(456, 300, .6, "#0A0702")
s.line("M300 0V104", "#0A0702", 4); s.path("M246 146Q250 104 300 100T354 146Z", "#0A0702"); s.glow(300, 152, 140, 120, HOT, .9)
s.a('<ellipse cx="300" cy="352" rx="118" ry="17" fill="#0A0702"/>'); s.a(f'<ellipse cx="300" cy="348" rx="118" ry="15" fill="#2B1C06" stroke="{WARM}" stroke-width="2.5"/>')
s.rect(294, 360, 12, 128, "#0A0702"); s.a('<ellipse cx="300" cy="492" rx="56" ry="9" fill="#0A0702"/>')
s.path("M266 340L274 306H326L334 340Z", HOT); s.rect(284, 316, 32, 4, "#6D4913"); s.rect(288, 325, 24, 3, "#6D4913")
for d in (-1, 1):   # chairs
    X = lambda v: 300 + d * v
    s.path(f"M{X(186)} 262Q{X(172)} 254 {X(164)} 264L{X(158)} 394H{X(96)}V408H{X(104)}L{X(98)} 500H{X(108)}L{X(116)} 410H{X(160)}L{X(172)} 500H{X(182)}L{X(172)} 396Z", "#0A0702")
s.dust(24, 130, 80, 470, 340)
s.save()

# 9 · Order counter: placed, brewing, ready
s = Scene("order-tracker", "green")
s.glow(410, 250, 330, 300, "#259F3C", .8)
for x in range(0, 600, 60):
    for j, y in enumerate(range(60, 330, 34)):
        s.rect(x - (30 if j % 2 else 0) + 1, y, 57, 31, "#06341A", 1, 'opacity=".55"')
s.floor(392, 420, .4, "#020A05")
s.rect(0, 392, 600, 24, "#0B4E22"); s.rect(0, 392, 600, 5, "#8AD99A")
for i, (x, on) in enumerate(((118, .35), (300, .65), (482, 1))):
    c = WARM if i == 2 else "#4CC468"
    s.line(f"M{x} 0V96", INK, 5)
    s.beam(x, 130, x - 92, x + 92, 396, .55 * on, c)
    s.path(f"M{x-44} 138Q{x-40} 98 {x} 94T{x+44} 138Z", INK); s.glow(x, 142, 80 * on + 20, 50 * on + 12, HOT if i == 2 else "#8AD99A", on)
    s.path(f"M{x-34} 284H{x+34}L{x+25} 390H{x-25}Z", "#F5F5F0" if i == 2 else ("#8AD99A" if i == 1 else "#1C6B36"))
    s.path(f"M{x-29} 318H{x+29}L{x+26} 356H{x-26}Z", "#097526" if i else "#0A4A20"); s.rect(x - 39, 274, 78, 13, INK, 4)
steam(s, 300, 262, .55, "#E9FBE6", .5); steam(s, 482, 262, .8, "#fff", .85)
s.line("M168 330H238M352 330H420", "#8AD99A", 4, 'stroke-dasharray="3 11" stroke-linecap="round"')
s.dust(24, 300, 60, 580, 380, "#CFF5D3")
s.save()

# 10 · Library hall
s = Scene("library-system", "onyx")
s.glow(300, 240, 330, 330, GOLD, .8)
s.path("M214 400V190Q214 96 300 96T386 190V400Z", s.grad((0, HOT, 1), (.6, WARM, 1), (1, GOLD, 1)))
for x in (254, 297, 340):
    s.rect(x, 96, 5, 304, "#1E170A")
for y in (190, 270, 340):
    s.rect(214, y, 172, 5, "#1E170A")
s.path("M200 410V188Q200 80 300 80T400 188V410H386V190Q386 96 300 96T214 190V410Z", "#0B0F0D")
r = s.seed
for d in (-1, 1):   # shelves running to the window
    X = lambda v: 300 + d * v
    s.path(f"M{X(108)} 130L{X(310)} -60V640L{X(108)} 410Z", "#060A08")
    for row in range(7):
        t0, t1 = row / 7, (row + 1) / 7
        yn = lambda t: 136 + t * 268
        yf = lambda t: -46 + t * 660
        s.line(f"M{X(108)} {yn(t1):.0f}L{X(310)} {yf(t1):.0f}", "#3A2707", 4)
        n = 20
        for i in range(n):
            u0, u1 = (i / n) ** 1.5, ((i + .84) / n) ** 1.5
            hgt = r.uniform(.62, .9)
            x0, x1 = 112 + u0 * 200, 112 + u1 * 200
            bot = lambda u: yn(t1) + (yf(t1) - yn(t1)) * u - 3
            tp = lambda u: bot(u) - ((yn(t1) - yn(t0)) * (1 - u) + (yf(t1) - yf(t0)) * u) * hgt
            c = r.choice(["#0B4E22", "#1C6B36", "#8A5E14", "#24332A", "#02240C", "#D29C27", "#0A2F17"])
            s.path(f"M{X(x0):.0f} {bot(u0):.0f}V{tp(u0):.0f}L{X(x1):.0f} {tp(u1):.0f}V{bot(u1):.0f}Z", c, f'opacity="{.95-.4*u0:.2f}"')
s.path("M192 410H408L620 720H-20Z", s.grad((0, "#8A5E14", 1), (.35, "#2B1C06", 1), (1, INK, 1)))
s.path("M250 410H350L420 720H180Z", s.grad((0, HOT, .75), (.6, WARM, .12), (1, WARM, 0)))
s.glow(300, 408, 170, 40, HOT, .8)
s.line("M428 470L392 150M452 474L414 142", "#0B0F0D", 5)   # ladder
for t in range(1, 9):
    k = t / 9
    s.line(f"M{428-36*k:.0f} {470-320*k:.0f}L{452-38*k:.0f} {474-332*k:.0f}", "#0B0F0D", 4)
for x, y, k in ((300, 470, .9), (252, 452, .74), (346, 452, .74)):
    s.person(x, y, k, "#060A08", WARM)
s.dust(40, 180, 90, 420, 420, HOT)
s.save()
print("wrote", len(list(OUT.glob("*.svg"))), "scenes,", sum(f.stat().st_size for f in OUT.glob("*.svg")) // 1024, "KB")
