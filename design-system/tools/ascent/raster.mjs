// Rasterises SVG emblems to PNG textures for Blender. node raster.mjs <out dir> <size> <svg...>
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT); const [, , out, size, ...files] = process.argv;
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ["--headless=new"] }); const p = await b.newPage({ viewport: { width: +size, height: +size } });
for (const f of files) { const [src, name] = f.split("="); await p.setContent(`<style>*{margin:0}body{background:transparent}img{width:100vw;height:100vh;object-fit:contain}</style><img src="data:image/svg+xml;base64,${fs.readFileSync(src).toString("base64")}">`); await p.waitForTimeout(150); await p.screenshot({ path: path.join(out, (name || path.basename(src, ".svg")) + ".png"), omitBackground: true }); }
await b.close();
