// Cuts the renders of score.py for the page: node pack.mjs <folder with gold-l.png, gold-r.png, steel-l.png, steel-r.png, blade.png, win.png, loss.png>
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { mkdirSync, statSync } from "node:fs";
const at = fileURLToPath(new URL("../../../portal/", import.meta.url));
const sharp = createRequire(at)("sharp");
const [dir, out = at + "public/arena"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const put = async (img, name, o) => { const f = `${out}/${name}.webp`; const i = await img.webp({ effort: 6, ...o }).toFile(f); console.log(name, i.width, i.height, Math.round(statSync(f).size / 1024) + " KB"); };
// digits: keep only the height the numbers use, so a cell is exactly as tall as a digit
for (const m of ["gold-l", "gold-r", "steel-l", "steel-r"]) {
  const src = sharp(`${dir}/${m}.png`); const { info } = await src.clone().trim({ background: "#0000", threshold: 4 }).toBuffer({ resolveWithObject: true });
  const { width } = await src.metadata(); const top = -info.trimOffsetTop;
  await put(sharp(`${dir}/${m}.png`).extract({ left: 0, top, width, height: info.height }), `digits-${m}`, { quality: 88, alphaQuality: 92 });
}
await put(sharp(`${dir}/blade.png`).trim({ background: "#0000", threshold: 4 }), "blade", { quality: 90, alphaQuality: 92 });
await put(sharp(`${dir}/win.png`), "stage-win", { quality: 88 });
await put(sharp(`${dir}/loss.png`), "stage-loss", { quality: 88 });
