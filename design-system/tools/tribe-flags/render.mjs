// Bakes the two tribe flags. Run: node design-system/tools/tribe-flags/render.mjs [out dir] [scale]
// Needs Playwright (set PLAYWRIGHT to its folder) and a Chrome (set CHROME to its executable).
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), pub = path.resolve(here, "../../../portal/public");
const out = process.argv[2] || path.join(pub, "tribes"), scale = +(process.argv[3] || 1);
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "playwright-core");
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--headless=new", "--use-angle=metal", "--ignore-gpu-blocklist"] });
const SEAMS = JSON.parse(fs.readFileSync(path.join(here, "dragon-seams.json"), "utf8"));
const type = { js: "text/javascript", svg: "image/svg+xml", webp: "image/webp", woff2: "font/woff2" };
const flags = [["green", "flag-green-greats", ["GREEN", "GREATS"], "dragon"], ["gold", "flag-yellow-mavericks", ["YELLOW", "MAVERICKS"], "lion"]];
await Promise.all(flags.map(async ([kind, file, words, crest]) => {
  const page = await browser.newPage(); page.on("pageerror", (e) => console.log(kind, String(e))); page.on("console", (m) => m.type() === "error" && console.log(kind, m.text()));
  await page.route("http://flag.test/**", (r) => { const u = new URL(r.request().url()).pathname; if (u === "/") return r.fulfill({ contentType: "text/html", body: `<script type="importmap">{"imports":{"three":"/pub/lab/vendor/three/three.module.js"}}</script><style>@font-face{font-family:"Saira Extra Condensed";font-weight:800;src:url(/pub/fonts/saira-extra-condensed-800-latin.woff2)}@font-face{font-family:"Saira Semi Condensed";font-weight:700;src:url(/pub/fonts/saira-semi-condensed-700-latin.woff2)}</style>` }); const f = u.startsWith("/pub/") ? path.join(pub, u.slice(5)) : path.join(here, u.slice(1)); return fs.existsSync(f) ? r.fulfill({ contentType: type[f.split(".").pop()], body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: "" }); });
  await page.goto("http://flag.test/");
  const url = await page.evaluate(async ([kind, words, crest, seams, scale]) => {
    await Promise.all([document.fonts.load('800 40px "Saira Extra Condensed"'), document.fonts.load('700 40px "Saira Semi Condensed"')]);
    const z = new Image(); z.src = "/pub/brand/skillblade-z.webp"; await z.decode();
    const { makeTextures, render } = await import("/flag.js");
    const tex = await makeTextures(kind, words, { crest: await (await fetch(`/${crest}.svg`)).text(), seams, z });
    return render(kind, tex, [Math.round(1240 * scale), Math.round(1840 * scale)], 2).toDataURL("image/webp", 0.9);
  }, [kind, words, crest, SEAMS, scale]);
  const buf = Buffer.from(url.split(",")[1], "base64"); fs.writeFileSync(path.join(out, `${file}.webp`), buf); console.log(file, `${Math.round(buf.length / 1024)} KB`);
}));
await browser.close();
