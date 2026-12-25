// Packs everything the browser needs. node pack-all.mjs <portal dir> <renders dir>
// add a list such as "forge,tiles" to pack only those.
// renders dir holds realms/ (scenes.py, blades.py), sky/ (pano.py) and tiles/ (tiles.py).
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path";
const [, , portal, src, only] = process.argv, want = (k) => !only || only.split(",").includes(k), sharp = createRequire(path.resolve(portal, "package.json"))("sharp"), out = path.join(portal, "public/ascent/realms"); fs.mkdirSync(out, { recursive: true });
const raw = async (f, w, h, name, size, quality) => { if (!fs.existsSync(f)) return; const r = await sharp(fs.readFileSync(f), { raw: { width: w, height: h, channels: 3 } }).resize(size).webp({ quality, effort: 5, smartSubsample: true }).toFile(path.join(out, name)); console.log(name, r.width, Math.round(r.size / 1024) + "KB"); };
if (want("tiles")) for (const t of ["rock", "stone", "basalt", "marble", "jade", "onyx", "turf", "moor", "metal", "lacquer"]) { await raw(`${src}/tiles/${t}-c.rgb`, 1024, 1024, `t-${t}-c.webp`, 1024, 80); await raw(`${src}/tiles/${t}-n.rgb`, 1024, 1024, `t-${t}-n.webp`, 1024, 84); }
for (const p of ["moor", "forge", "sky", "court"].filter(want)) {
  const d = JSON.parse(fs.readFileSync(`${src}/realms/${p}.data.json`));
  for (const s of ["a", "b"]) { const j = `${src}/realms/${p}-${s}.json`; if (!fs.existsSync(j)) continue; const { size, scale } = JSON.parse(fs.readFileSync(j)); (d.light ??= {})[s] = scale; await raw(`${src}/realms/${p}-${s}.rgb`, size, size, `${p}-${s}.webp`, size, 82); await raw(`${src}/realms/${p}-${s}.rgb`, size, size, `${p}-${s}-m.webp`, 1024, 80); }
  fs.writeFileSync(path.join(out, `${p}.json`), JSON.stringify(d)); fs.copyFileSync(`${src}/realms/${p}.glb`, path.join(out, `${p}.glb`));
}
for (const f of ["blades.glb", "figure.glb"]) if (fs.existsSync(`${src}/realms/${f}`)) fs.copyFileSync(`${src}/realms/${f}`, path.join(out, f));
if (want("skies")) for (const k of ["moor-a", "moor-b", "sky-a", "court-a", "court-b"]) { const f = `${src}/sky/${k}.rgb`; if (!fs.existsSync(f)) continue; const w = Math.round(Math.sqrt(fs.statSync(f).size)); await raw(f, w, w / 3, `sky-${k}.webp`, w, 84); await raw(f, w, w / 3, `sky-${k}-m.webp`, 2048, 80); }

// a new number every time, so no browser keeps an old picture next to a new model
fs.writeFileSync(path.join(portal, "src/components/rankcard/realms/version.ts"), `export const V = "?v=${Date.now().toString(36)}";\n`);
