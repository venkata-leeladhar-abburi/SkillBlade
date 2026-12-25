// Small repairs on Divya's cut-out after team.mjs: a round shoulder instead of a stepped one, and the green smudges left by the old poster taken out of the white coat.
// node team-fix.mjs <portal folder> <in divya.webp> <out divya.webp>   (run once on a fresh cut)
import { createRequire } from "module"; import { resolve } from "path"; import { readFileSync } from "fs";
const [, , portal, src, out] = process.argv; const sharp = createRequire(resolve(portal, "x.js"))("sharp");
const { data: d, info: { width: w, height: h } } = await sharp(readFileSync(src)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const svg = (s, b) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%"/>${s}</svg>`)).blur(b).extractChannel(0).raw().toBuffer();
const cut = await svg(`<path fill="#fff" d="M0 1010 L240 1010 C236 1046 206 1068 184 1112 C160 1160 146 1210 134 1290 L0 1290Z"/>`, 1.6);
const grey = await svg(`<ellipse cx="236" cy="1335" rx="80" ry="58" fill="#fff"/><circle cx="932" cy="1178" r="26" fill="#fff"/><circle cx="706" cy="1112" r="22" fill="#fff"/>`, 9);
const calm = await svg(`<ellipse cx="236" cy="1345" rx="46" ry="26" fill="#fff"/><circle cx="932" cy="1180" r="14" fill="#fff"/>`, 11);
for (let i = 0; i < w * h; i++) { const g = grey[i] / 255, c = calm[i] / 255; if (g > .01 || c > .01) { const m = Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); for (let p = 0; p < 3; p++) { let v = d[i * 4 + p] * (1 - g) + (m * .6 + 86) * g; v = v * (1 - c * .8) + 222 * c * .8; d[i * 4 + p] = Math.min(255, v); } } d[i * 4 + 3] *= 1 - cut[i] / 255; }
await sharp(d, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 90, alphaQuality: 94, effort: 5 }).toFile(out);
