/**
 * Makes smaller copies of the pictures, so a phone never downloads a desktop file.
 *   npm run images
 * Run it after adding or changing a .webp in public/. Copies go to public/r/ with a hash in the name
 * (browsers may keep them for a year), and src/lib/img-map.json lists them for components/Img.tsx.
 * scripts/image-widths.json holds how wide each picture is shown, in % of the screen, on a phone, a tablet and a
 * desktop (measured in a browser). A picture that is not in it counts as full width: never blurry, only heavier.
 * The original files are never changed.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = path.join(root, "public");
const out = path.join(pub, "r");
const WIDTHS = [96, 240, 480, 800, 1200, 1600];
// 3D textures are read by the engine at their own size, never by <Img>
const SKIP = ["r", "lab", "fonts", "ascent/realms", "ascent/draco"];

const walk = (dir) =>
  readdirSync(path.join(pub, dir), { withFileTypes: true }).flatMap((e) => {
    const p = path.posix.join(dir, e.name);
    if (SKIP.includes(p)) return [];
    return e.isDirectory() ? walk(p) : p.endsWith(".webp") ? [p] : [];
  });

const shown = JSON.parse(readFileSync(path.join(root, "scripts/image-widths.json"), "utf8"));
mkdirSync(out, { recursive: true });
const map = {};
const keep = new Set();
const jobs = walk("").sort();
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let f; (f = jobs.shift()); ) {
      const buf = readFileSync(path.join(pub, f));
      const { width } = await sharp(buf).metadata();
      const hash = createHash("sha1").update(buf).digest("hex").slice(0, 8);
      const made = [];
      for (const w of WIDTHS) {
        if (w > width * 0.85) break;
        const name = `${hash}-${w}.webp`;
        const to = path.join(out, name);
        if (!existsSync(to)) writeFileSync(to, await sharp(buf).resize(w, null, { kernel: "lanczos3" }).webp({ quality: 86, alphaQuality: 92, effort: 5, smartSubsample: true }).toBuffer());
        keep.add(name);
        made.push(w);
      }
      if (made.length) map[`/${f}`] = [hash, width, made.length, ...(shown[`/${f}`] ?? [])];
    }
  }),
);
for (const f of readdirSync(out)) if (!keep.has(f)) rmSync(path.join(out, f));
const sorted = Object.fromEntries(Object.entries(map).sort(([a], [b]) => (a < b ? -1 : 1)));
writeFileSync(path.join(root, "src/lib/img-map.json"), JSON.stringify(sorted).replaceAll('],"', '],\n"') + "\n");
console.log(`${Object.keys(map).length} pictures, ${keep.size} smaller copies`);
