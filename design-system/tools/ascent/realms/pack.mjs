// Raw pixels from Blender become webp. node pack.mjs <portal dir> <in.rgb> <w> <h> <out.webp> <out size> <quality>
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path";
const [, , portal, src, w, h, out, size, q] = process.argv; const sharp = createRequire(path.resolve(portal, "package.json"))("sharp");
const r = await sharp(fs.readFileSync(src), { raw: { width: +w, height: +h, channels: 3 } }).resize(+size || null).webp({ quality: +q || 82, effort: 5, smartSubsample: true }).toFile(out); console.log(path.basename(out), r.width + "x" + r.height, Math.round(r.size / 1024) + "KB");
