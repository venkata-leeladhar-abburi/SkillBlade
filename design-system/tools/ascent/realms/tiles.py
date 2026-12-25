"""Seamless surface textures, made from periodic noise. blender -b -P tiles.py -- <out dir>
<name>-c = colour, <name>-n = normal x, normal y, roughness."""
import sys, numpy as np
out = sys.argv[sys.argv.index("--") + 1]; S = 1024; Y, X = np.mgrid[0:S, 0:S] / S
def grad(px, seed, x=X, y=Y, py=None):
    py = py or px; r = np.random.default_rng(seed); a = r.random((py, px)) * 2 * np.pi; gx, gy = np.cos(a), np.sin(a); u, v = (x * px) % px, (y * py) % py; i, j = np.floor(u).astype(int) % px, np.floor(v).astype(int) % py; f, g = u - np.floor(u), v - np.floor(v)
    d = lambda ii, jj, ff, gg: gx[jj % py, ii % px] * ff + gy[jj % py, ii % px] * gg; s, t = f * f * f * (f * (f * 6 - 15) + 10), g * g * g * (g * (g * 6 - 15) + 10)
    return (d(i, j, f, g) * (1 - s) + d(i + 1, j, f - 1, g) * s) * (1 - t) + (d(i, j + 1, f, g - 1) * (1 - s) + d(i + 1, j + 1, f - 1, g - 1) * s) * t
def fbm(p, seed, o=6, r=.5, x=X, y=Y, py=None):
    v = 0; a = 1; n = 0
    for k in range(o):
        if p * 2 ** k > S // 2: break
        v = v + a * grad(p * 2 ** k, seed + k, x, y, py * 2 ** k if py else None); n += a; a *= r
    return v / n * 1.6
def cells(n, seed, x=X, y=Y):
    r = np.random.default_rng(seed); px, py = r.random((n, n)), r.random((n, n)); u, v = (x % 1) * n, (y % 1) * n; i, j = np.floor(u).astype(int), np.floor(v).astype(int); d1 = np.full(u.shape, 9.); d2 = d1.copy()
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1): a, b = (i + di) % n, (j + dj) % n; d = np.hypot(i + di + px[b, a] - u, j + dj + py[b, a] - v); d2 = np.where(d < d1, d1, np.minimum(d2, d)); d1 = np.minimum(d1, d)
    return d1, d2 - d1
step = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: np.asarray(a) * (1 - t[..., None]) + np.asarray(b) * t[..., None]
def save(name, col, h, rough, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; l = np.sqrt(dx * dx + dy * dy + 1); n = np.stack([-dx / l * .5 + .5, -dy / l * .5 + .5, np.clip(rough, 0, 1)], -1)
    enc = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8); c = np.clip(col, 0, 1); c = np.where(c < .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
    open(f"{out}/{name}-c.rgb", "wb").write(enc(c)[::-1].tobytes()); open(f"{out}/{name}-n.rgb", "wb").write(enc(n)[::-1].tobytes()); print("TILE", name, flush=True)
wx, wy = fbm(3, 90, 5), fbm(3, 97, 5)
# weathered rock and dressed stone
def stone(name, a, b, dark, seed, crack=1.0, k=120, ro=(.62, .95)):
    big = fbm(3, seed, 8, .58); fine = fbm(24, seed + 20, 6, .62); _, e = cells(5, seed, X + wx * .10, Y + wy * .10); _, e2 = cells(13, seed + 1, X + wx * .06, Y + wy * .06); ck = 1 - (1 - step(e, 0, .035)) * step(fbm(3, seed + 9), -.05, .25) * crack; ck2 = 1 - (1 - step(e2, 0, .05)) * step(fbm(4, seed + 11), .05, .3) * crack * .7
    pit = step(fine, -.55, -.25); h = big * .55 + fine * .20 + (ck - 1) * .20 + (ck2 - 1) * .10 + (pit - 1) * .08; t = step(big * .7 + fine * .55, -.5, .55); c = mix(a, b, t); c = mix(c, dark, (1 - ck * ck2) * .8); c = mix(c, dark, (1 - pit) * .5); c *= (1 + fbm(2, seed + 5, 3)[..., None] * .22); save(name, c, h, ro[0] + (ro[1] - ro[0]) * step(fine * .6 + big * .5, -.4, .4), k)
stone("rock", (.17, .165, .15), (.36, .345, .31), (.06, .058, .052), 11, .8, 150)
stone("stone", (.17, .17, .155), (.44, .43, .39), (.05, .05, .045), 41, .55, 80)
stone("basalt", (.020, .020, .021), (.115, .110, .105), (.004, .004, .004), 71, .8, 120, (.30, .72))
# marble: soft clouds, long dark veins and a few threads of gold
def vein(p, seed, w, amt): u, v = X + fbm(2, seed, 7, .55) * amt, Y + fbm(2, seed + 7, 7, .55) * amt; return 1 - step(np.abs(grad(p, seed + 3, u, v) + .35 * grad(p * 2, seed + 4, u, v)), 0, w)
def marble(name, base, cloud, v1, v2, seed):
    cl = fbm(2, seed, 6, .55); a = vein(2, seed + 10, .045, .16) * step(cl, -.35, .4); b = vein(4, seed + 30, .02, .12) * .6; g = vein(3, seed + 50, .010, .14) * step(fbm(3, seed + 60), 0, .3); soft = vein(2, seed + 10, .16, .16) * .35
    c = mix(base, cloud, step(cl, -.4, .6)); c = mix(c, v1, np.clip(a * .75 + soft * step(cl, -.3, .5), 0, 1)); c = mix(c, v1, b * .5); c = mix(c, v2, g * .8); save(name, c, fbm(40, seed, 3) * .02 - a * .01, .10 + .12 * step(fbm(6, seed + 2, 5), -.3, .4), 40)
marble("marble", (.84, .83, .79), (.68, .67, .63), (.34, .33, .30), (.60, .40, .13), 120)
marble("jade", (.014, .062, .032), (.035, .13, .07), (.10, .26, .16), (.62, .44, .14), 180)
# onyx: polished black stone with a few threads of gold
marble("onyx", (.010, .010, .011), (.030, .031, .033), (.075, .078, .080), (.80, .50, .15), 240)
# turf: matted grass seen from above; moor: dry silver grass and earth
def turf(name, a, b, soil, seed):
    s1 = fbm(48, seed, 4, .7, X + fbm(8, seed + 3) * .02, Y, 20); s2 = fbm(20, seed + 1, 4, .7, X, Y + fbm(8, seed + 4) * .02, 52); big = fbm(4, seed + 2, 6); t = np.clip(.5 + s1 * .8 + s2 * .7, 0, 1); c = mix(a, b, t); c = mix(c, soil, step(big + s1 * .5, .12, .48) * .85); save(name, c, s1 * .5 + s2 * .5 + big * .4, np.full_like(X, .93), 90)
turf("turf", (.020, .055, .010), (.11, .20, .045), (.10, .085, .055), 230); turf("moor", (.09, .088, .058), (.38, .36, .25), (.13, .115, .085), 260)
# hammered metal: smears, scratches, pits (colour is a multiplier)
sm = fbm(3, 300, 7, .6); sc = 1 - step(np.abs(grad(3, 310, X, Y, 170)), 0, .03) * 1.0; sc2 = 1 - step(np.abs(grad(150, 311, X, Y, 2)), 0, .025); pit = step(fbm(40, 320, 4), .28, .5); sc = sc * step(fbm(5, 321), .0, .3); wear = step(sm, -.4, .5)
save("metal", mix((.62, .60, .56), (1, 1, 1), np.clip(wear * .9 + .1 - pit * .4, 0, 1)), sm * .10 - pit * .05 - sc * .02 - sc2 * .008, .17 + .24 * (1 - wear) + pit * .25 + sc * .10, 50)
# lacquered wood: grain under worn paint
gr = fbm(60, 330, 4, .6, X + fbm(4, 331) * .01, Y, 3); w = step(fbm(5, 340, 7, .7), .30, .36)
save("lacquer", mix(mix((.75, .75, .75), (1, 1, 1), step(fbm(3, 341), -.4, .4)), (.55, .30, .16), w), gr * .06 + (1 - w) * .10, .22 + w * .6 + gr * .05, 60)
