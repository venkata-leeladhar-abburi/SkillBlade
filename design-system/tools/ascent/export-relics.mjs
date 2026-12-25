// Exports the kingdom relics (three.js) as GLB so Blender can path-trace them.
// Run: PLAYWRIGHT=<playwright-core folder> CHROME=<chrome> EXPORTER=<three/examples/jsm folder> node export-relics.mjs <out dir>
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), kingdom = path.resolve(here, "../kingdom"), pub = path.resolve(here, "../../../portal/public"), flags = path.resolve(here, "../tribe-flags"), out = process.argv[2];
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT);
const type = { js: "text/javascript", svg: "image/svg+xml", webp: "image/webp" };
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ["--headless=new", "--use-angle=metal", "--ignore-gpu-blocklist"] });
const jobs = { a1: "R.rockSword()", a2: "R.crossed()", a3: "R.pennant(f)", a4: "R.chalice()", a5: "R.brazier(true)", a6: "R.helm()", a7: "R.tribeShield(f)", a8: "null" };
const p = await b.newPage(); p.on("pageerror", (e) => console.log(String(e))); p.on("console", (m) => console.log(m.text().slice(0, 300)));
await p.route("http://kingdom.test/**", (r) => {
  const u = new URL(r.request().url()).pathname;
  if (u === "/") return r.fulfill({ contentType: "text/html", body: `<script type="importmap">{"imports":{"three":"/pub/lab/vendor/three/three.module.js"}}</script>` });
  const f = u.startsWith("/pub/") ? path.join(pub, u.slice(5)) : u.startsWith("/flags/") ? path.join(flags, u.slice(7)) : u.startsWith("/jsm/") ? path.join(process.env.EXPORTER, u.slice(5)) : path.join(kingdom, u.slice(1));
  return fs.existsSync(f) ? r.fulfill({ contentType: type[f.split(".").pop()], body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: "" });
});
await p.goto("http://kingdom.test/");
await p.evaluate(async () => {
  const img = async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; };
  const crest = async (n) => { const t = await (await fetch(`/flags/${n}.svg`)).text(), [, , w, h] = t.match(/viewBox="([^"]+)"/)[1].split(/[ ,]+/).map(Number); return { w, h, d: [...t.matchAll(/ d="([^"]+)"/g)].map((q) => q[1]).join(" ") }; };
  window.f = { z: await img("/pub/brand/skillblade-z.webp"), blader: await img("/pub/rank/blader-rank.svg"), dragon: await crest("dragon"), lion: await crest("lion") };
  window.S = await import("/scenes.js"); window.R = await import("/relics.js"); window.K = await import("/kit.js"); window.X = (await import("/jsm/exporters/GLTFExporter.js")).GLTFExporter;
  window.K.materials(); for (const [k, m] of Object.entries(window.K.materials())) m.name = k;
});
for (const [id, code] of Object.entries(jobs)) {
  const b64 = await p.evaluate(async ([id, code]) => {
    let o; if (id === "a8") { const T = await import("three"); o = new T.Group(); const c = R.crown(), q = R.cushion(); o.add(q); o.add(c); c.name = "crown"; q.name = "cushion"; } else o = (0, eval)(`(f)=>(${code})`)(f);
    if (Array.isArray(o)) o = o[0]; let n = 0;
    o.traverse((m) => { if (m.isMesh) { const a = Array.isArray(m.material) ? m.material : [m.material]; a.forEach((x) => { x.name ||= `m_${x.color?.getHexString?.()}_${x.metalness}_${(x.roughness ?? 0).toFixed(2)}`; }); n++; } });
    const buf = await new X().parseAsync(o, { binary: true, onlyVisible: true, maxTextureSize: 2048 });
    let s = ""; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); console.log(id, n, "meshes"); return btoa(s);
  }, [id, code]).catch((e) => (console.log(id, String(e).slice(0, 500)), ""));
  if (b64) fs.writeFileSync(path.join(out, `${id}.glb`), Buffer.from(b64, "base64"));
}
await b.close();
