// Mission pictures → webp. node webp-real.mjs <png dir> [prefix]
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path";
const portal = path.resolve(import.meta.dirname, "../../../portal-colors"), sharp = createRequire(portal + "/package.json")("sharp"), out = portal + "/public/mission-art/real";
const [dir, tag = ""] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(dir).filter((f) => new RegExp(`^${tag}[a-z-]+-(card|wide)\\.png$`).test(f) && (tag || !f.startsWith("t-")))) await sharp(path.join(dir, f)).webp({ quality: 90, effort: 5 }).toFile(path.join(out, f.slice(tag.length).replace(".png", ".webp")));
console.log(fs.readdirSync(out).length, "files");
