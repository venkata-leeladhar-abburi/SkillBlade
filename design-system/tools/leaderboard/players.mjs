// The three champions, cut out of the brand posters: the player stays solid, the paint strokes keep their soft edges, the paper goes.
// swiftc -O cut.swift -o <tmp>/cut && node players.mjs <portal folder> <SB Assets folder> <tmp>
import { createRequire } from "module"; import { execFileSync } from "child_process"; import { resolve } from "path";
const [, , portal, posters, tmp] = process.argv; const sharp = createRequire(resolve(portal, "x.js"))("sharp"); const out = `${portal}/public/leaderboard`;
// fade: how much of each edge melts away (left, right, top; the player never fades); hide: lettering to paint over (centre x, y, half width, half height, tilt), as shares of the picture
const J = [
  { n: "p1", f: `${posters}/IMG-20261218-WA0024.jpg`, crop: { left: 180, top: 500, width: 670, height: 562 }, paper: [253, 253, 252], fade: [.07, .07, .07], black: 12 },
  { n: "p2", f: `${portal}/public/poster-art/hero-blader.webp`, fade: [.16, 0, .06], flop: true },
  { n: "p3", f: `${portal}/public/poster-art/hero-rider.webp`, fade: [.14, 0, .2], patch: [.462, .392, .047, .058, .06] },
];
const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
for (const { n, f, crop, paper, fade: [fl, fr, ft], flop, patch, black = 0 } of J) {
  let s = sharp(f).removeAlpha(); if (crop) s = s.extract(crop); const a = await s.png().toBuffer({ resolveWithObject: true });
  const src = `${tmp}/${n}.png`; await sharp(a.data).resize(a.info.width * 2, null, { kernel: "lanczos3" }).sharpen({ sigma: 1.1, m1: .6, m2: 1.6 }).png().toFile(src);
  execFileSync(`${tmp}/cut`, [src, `${tmp}/${n}-m.png`]);
  const { data: d, info: { width: w, height: h } } = await sharp(src).raw().toBuffer({ resolveWithObject: true }); const m = await sharp(`${tmp}/${n}-m.png`).resize(w, h).extractChannel(0).raw().toBuffer();
  // sew over the name patch: borrow the plain sleeve just below it
  if (patch) { const [px, py, pw, ph, k] = patch, c = Buffer.from(d), dy = Math.round(h * ph * 2.3), dx = Math.round(-dy * .22);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = (y / h - py) / ph, u = (x / w - px + k * (y / h - py)) / pw, r = ease((1 - Math.max(Math.abs(u), Math.abs(v))) / .25); if (r > 0) for (let q = 0; q < 3; q++) { const i = (y * w + x) * 3 + q, g = ((y + dy) * w + x + dx) * 3 + q; d[i] = c[i] * (1 - r) + c[g] * r; } } }
  let pc = paper; if (!pc) { const t = [0, 0, 0]; let k = 0; for (let y = Math.round(h * .05); y < h * .25; y++) for (let x = 0; x < w * .3; x++, k++) for (let q = 0; q < 3; q++) t[q] += d[(y * w + x) * 3 + q]; pc = t.map((v) => v / k - 6); }
  if (black) for (let i = 0; i < d.length; i++) d[i] = Math.max(0, (d[i] - black) * 255 / (255 - black)); // settles the noise in the dark coat
  const o = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, c = [0, 1, 2].map((q) => Math.min(1, d[i * 3 + q] / pc[q])), body = Math.min(1, Math.max(0, (m[i] / 255 - .5) * 2));
    const edge = Math.max(Math.min(ease(x / w / fl), fr ? ease((1 - x / w) / fr) : 1), 0) * Math.max(body, ease(y / h / ft - .25)), A = Math.max(Math.max(0, (1 - Math.min(...c) - .03) / .97), body);
    for (let q = 0; q < 3; q++) o[i * 4 + q] = A > 0 ? Math.max(0, Math.min(255, 255 * (c[q] - (1 - A)) / A)) : 255; o[i * 4 + 3] = 255 * A * edge; }
  let z = sharp(o, { raw: { width: w, height: h, channels: 4 } }); if (flop) z = z.flop(); const r = await z.webp({ quality: 88, alphaQuality: 92, effort: 6 }).toFile(`${out}/${n}.webp`); console.log(n, r.width, r.height, Math.round(r.size / 1024) + " KB");
}
