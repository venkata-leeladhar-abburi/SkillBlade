// Finals → webp. node pack.mjs <picture.png> <name> [test]   ("test" writes to portal only, not to the review copy)
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path";
const root = path.resolve(import.meta.dirname, "../../.."), sharp = createRequire(root + "/portal/package.json")("sharp"), [png, name, test] = process.argv.slice(2);
for (const app of test ? ["portal"] : ["portal", "portal-colors"]) {
  const dir = path.join(root, app, "public/season"); fs.mkdirSync(dir, { recursive: true });
  const i = await sharp(png).flatten({ background: "#ECE9E0" }).webp({ quality: 88, effort: 6, smartSubsample: true }).toFile(path.join(dir, name + ".webp")); console.log(app, name, i.width + "x" + i.height, Math.round(i.size / 1024) + " KB");
}
