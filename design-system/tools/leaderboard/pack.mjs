// Turn the hall and numeral renders into web files. node pack.mjs <portal folder> <renders folder>
import { createRequire } from "module"; import { statSync } from "fs"; import { resolve } from "path";
const [, , portal, dir] = process.argv; const sharp = createRequire(resolve(portal, "x.js"))("sharp"); const out = `${portal}/public/leaderboard`;
await sharp(`${dir}/hall.png`).webp({ quality: 82, effort: 6 }).toFile(`${out}/hall.webp`);
for (const n of [1, 2, 3]) await sharp(await sharp(`${dir}/num-${n}.png`).trim({ background: "#00000000", threshold: 1 }).png().toBuffer()).webp({ quality: 88, alphaQuality: 96, effort: 6 }).toFile(`${out}/num-${n}.webp`);
for (const f of ["hall", "num-1", "num-2", "num-3"]) { const m = await sharp(`${out}/${f}.webp`).metadata(); console.log(f, m.width, m.height, Math.round(statSync(`${out}/${f}.webp`).size / 1024) + " KB"); }
