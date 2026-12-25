// Bakes the kingdom artwork for the profile page.
// Run: PLAYWRIGHT=<playwright-core folder> CHROME=<chrome executable> node design-system/tools/kingdom/render.mjs [out dir] [scale] [names, comma separated]
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), pub = path.resolve(here, "../../../portal/public"), flags = path.resolve(here, "../tribe-flags");
const out = process.argv[2] || path.join(pub, "kingdom"), scale = +(process.argv[3] || 1), only = process.argv[4]?.split(",");
fs.mkdirSync(out, { recursive: true });
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "playwright-core");
const jobs = [...["achievements", "projects", "matches"].flatMap((g) => [[`gate-${g}`, g, true], [`gate-${g}-dark`, g, false], [`gate-${g}-tall`, g, true], [`gate-${g}-tall-dark`, g, false]]), ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => [`relic-a${n}`, `a${n}`, true]), ["relic-a5-cold", "a5", false], ...["gold", "green", "steel"].flatMap((t) => [[`crest-${t}`, t], [`ink-${t}`, t]]), ["hilt-gold", "gold"]].filter((j) => !only || only.some((o) => j[0].startsWith(o)));
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--headless=new", "--use-angle=metal", "--ignore-gpu-blocklist"] });
const type = { js: "text/javascript", svg: "image/svg+xml", webp: "image/webp" };
const lanes = [[], [], []]; jobs.forEach((j, i) => lanes[i % 3].push(j));
await Promise.all(lanes.filter((l) => l.length).map(async (lane) => {
  const page = await browser.newPage(); page.on("pageerror", (e) => console.log(String(e))); page.on("console", (m) => m.type() === "error" && !/404/.test(m.text()) && console.log(m.text().slice(0, 400)));
  await page.route("http://kingdom.test/**", (r) => { const u = new URL(r.request().url()).pathname; if (u === "/") return r.fulfill({ contentType: "text/html", body: `<script type="importmap">{"imports":{"three":"/pub/lab/vendor/three/three.module.js"}}</script>` }); const f = u.startsWith("/pub/") ? path.join(pub, u.slice(5)) : u.startsWith("/flags/") ? path.join(flags, u.slice(7)) : path.join(here, u.slice(1)); return fs.existsSync(f) ? r.fulfill({ contentType: type[f.split(".").pop()], body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: "" }); });
  await page.goto("http://kingdom.test/");
  await page.evaluate(async () => { const img = async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; }; const crest = async (n) => { const t = await (await fetch(`/flags/${n}.svg`)).text(), [, , w, h] = t.match(/viewBox="([^"]+)"/)[1].split(/[ ,]+/).map(Number); return { w, h, d: [...t.matchAll(/ d="([^"]+)"/g)].map((q) => q[1]).join(" ") }; }; window.files = { z: await img("/pub/brand/skillblade-z.webp"), blader: await img("/pub/rank/blader-rank.svg"), dragon: await crest("dragon"), lion: await crest("lion") }; window.S = await import("/scenes.js"); window.C = await import("/crest.js"); });
  for (const [name, a, lit] of lane) { const t = Date.now(); const url = await page.evaluate(([n, a, lit, k]) => (/^(crest|ink|hilt)-/.test(n) ? C[n.split("-")[0]](a, k) : n.startsWith("gate") ? S.gate(a, lit, files, k, n.includes("tall")) : S.relic(a, files, k, lit)).toDataURL("image/webp", 0.88), [name, a, lit, scale]); const b = Buffer.from(url.split(",")[1], "base64"); fs.writeFileSync(path.join(out, `${name}.webp`), b); console.log(name, `${Math.round(b.length / 1024)} KB`, `${Date.now() - t} ms`); }
}));
await browser.close();
