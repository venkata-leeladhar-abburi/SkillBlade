// The women champions, cut out of the brand's illustrated posters. Old player names and numbers on the jackets are painted out with the cloth around them.
// swiftc -O cut.swift -o <tmp>/cut && node women.mjs <portal folder> <SB Assets folder> <tmp> [one id]
import { createRequire } from "module"; import { execFileSync } from "child_process"; import { mkdirSync } from "fs"; import { resolve } from "path";
const [, , portal, posters, tmp, only] = process.argv; const sharp = createRequire(resolve(portal, "x.js"))("sharp"); const out = `${portal}/public/champions`; mkdirSync(out, { recursive: true });
// crop on the poster; ink: keep the paint and glow around the player (light posters only); erase: lettering boxes [x0,y0,x1,y1,tilt] as shares of the crop; dark: lettering is darker than the cloth
const J = [
  { n: "meera", f: "46", crop: [480, 62, 430, 537], ink: 1, erase: [[.53, .60, .85, .76, .16, "dark"], [.15, .69, .34, .915, .1, "dark"]] },
  { n: "divya", f: "48", crop: [480, 42, 332, 545], ink: 1, erase: [[.60, .59, .99, .72, .05, "dark"], [.14, .64, .36, .82, .1, "dark"]] },
  { n: "anjali", f: "69", crop: [385, 120, 440, 690], ink: 1, erase: [] },
  { n: "sana", f: "70", crop: [440, 60, 398, 506], ink: 0, erase: [[.60, .61, .93, .745, .04, "light"], [.20, .695, .36, .92, .1, "light"]] },
  { n: "zoya", f: "43", crop: [330, 85, 485, 600], ink: 0, erase: [[.12, .62, .45, .80, -.08, "light"], [.55, .575, .78, .81, -.05, "light"]] },
];
const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
for (const { n, f, crop: [l, t, cw, ch], ink, erase } of J) { if (only && only !== n) continue;
  const base = await sharp(`${posters}/IMG-20261218-WA00${f}.jpg`).removeAlpha().extract({ left: l, top: t, width: cw, height: ch }).raw().toBuffer(); const lum = (i) => .3 * base[i * 3] + .59 * base[i * 3 + 1] + .11 * base[i * 3 + 2];
  // paint out lettering at poster size: find it against the local cloth, fill it smoothly from its edge, then lay the cloth's own grain back on top
  for (const [x0, y0, x1, y1, k, kind] of erase) { const X0 = Math.round(x0 * cw), X1 = Math.round(x1 * cw), Y0 = Math.round(y0 * ch), Y1 = Math.round(y1 * ch), hole = new Uint8Array(cw * ch);
    const vals = []; for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) vals.push(lum(y * cw + x)); vals.sort((a, b) => a - b); const med = vals[Math.floor(vals.length * (kind === "dark" ? .72 : .3))], cut = kind === "dark" ? med - 34 : med + 26;
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const L = lum(y * cw + x), i = (y * cw + x) * 3, sat = Math.max(base[i], base[i + 1], base[i + 2]) - Math.min(base[i], base[i + 1], base[i + 2]); if (kind === "dark" ? L < cut || (sat > 62 && L < med - 12) : L > cut) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (a * a + b * b < 11) { const q = (y + a) * cw + x + b; if (x + b < cw && x + b >= 0 && y + a < ch) hole[q] = 1; } }
    const c = Float32Array.from(base); const mean = [0, 0, 0]; let m = 0; for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const q = y * cw + x; if (!hole[q]) { m++; for (let p = 0; p < 3; p++) mean[p] += c[q * 3 + p]; } } for (let y = Y0 - 4; y < Math.min(ch, Y1 + 4); y++) for (let x = Math.max(0, X0 - 4); x < Math.min(cw, X1 + 4); x++) if (hole[y * cw + x]) for (let p = 0; p < 3; p++) c[(y * cw + x) * 3 + p] = mean[p] / m;
    for (let it = 0; it < 900; it++) for (let y = Math.max(1, Y0 - 4); y < Math.min(ch - 1, Y1 + 4); y++) for (let x = Math.max(1, X0 - 4); x < Math.min(cw - 1, X1 + 4); x++) { const q = y * cw + x; if (hole[q]) for (let p = 0; p < 3; p++) { const i = q * 3 + p; c[i] += 1.7 * ((c[i - 3] + c[i + 3] + c[i - cw * 3] + c[i + cw * 3]) / 4 - c[i]); } }
    const soft = await sharp(Buffer.from(c.map((v) => Math.max(0, Math.min(255, v)))), { raw: { width: cw, height: ch, channels: 3 } }).blur(2.4).raw().toBuffer(); const dy = Math.round((Y1 - Y0) * 1.02);
    for (let y = Math.max(0, Y0 - 4); y < Math.min(ch, Y1 + 4); y++) for (let x = Math.max(0, X0 - 4); x < Math.min(cw, X1 + 4); x++) { const q = y * cw + x; if (!hole[q]) continue; let g = q - dy * cw; if (g < 0 || hole[g]) g = q; for (let p = 0; p < 3; p++) { const gr = g === q ? 0 : Math.max(-16, Math.min(16, base[g * 3 + p] - soft[g * 3 + p])); base[q * 3 + p] = Math.max(0, Math.min(255, c[q * 3 + p] + gr * .7)); } } }
  const K = 3, w = cw * K, h = ch * K, src = `${tmp}/${n}.png`; await sharp(base, { raw: { width: cw, height: ch, channels: 3 } }).resize(w, h, { kernel: "lanczos3" }).sharpen({ sigma: 1.3, m1: .5, m2: 1.4 }).png().toFile(src); execFileSync(`${tmp}/cut`, [src, `${tmp}/${n}-m.png`]);
  const d = await sharp(src).removeAlpha().raw().toBuffer(), M = await sharp(`${tmp}/${n}-m.png`).resize(w, h).extractChannel(0).raw().toBuffer(), o = Buffer.alloc(w * h * 4);
  // where the player is, to let the paint live only near them
  let cx = 0, k = 0; for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) if (M[y * w + x] > 128) { cx += x; k++; } cx /= k;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, body = ease((M[i] / 255 - .3) / .5); let A = body, c = [d[i * 3], d[i * 3 + 1], d[i * 3 + 2]];
    if (ink) { const p = [0, 1, 2].map((q) => Math.min(1, c[q] / 250)), r = Math.hypot((x - cx) / (w * .52), (y - h * .56) / (h * .5)), a = Math.max(0, (1 - Math.min(...p) - .05) / .95) * ease((1.02 - r) / .3); A = Math.max(a, body); c = A > .003 ? p.map((v) => 255 * (v - (1 - A)) / A) : [255, 255, 255]; }
    const foot = ease((h - y) / (h * .1)), side = Math.min(ease(x / (w * .05)), ease((w - x) / (w * .05))); for (let q = 0; q < 3; q++) o[i * 4 + q] = Math.max(0, Math.min(255, c[q])); o[i * 4 + 3] = 255 * A * foot * Math.max(side, body * .0); }
  const r = await sharp(o, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 86, alphaQuality: 90, effort: 5 }).toFile(`${out}/${n}.webp`); console.log(n, r.width, r.height, Math.round(r.size / 1024) + " KB"); }
