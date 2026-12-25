// Flat pictures the 3D scenes need (two laptop screens, two crest masks), and the final webp step.
// node prep.mjs prep <work dir>   |   node prep.mjs pack <in.png> <name> [portal|both]
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path";
const root = path.resolve(import.meta.dirname, "../../.."), sharp = createRequire(root + "/portal/package.json")("sharp");
const [cmd, a, b, where = "portal"] = process.argv.slice(2);
const bars = (x, y, w, gap, cols, seed) => { let s = "", r = seed; for (let i = 0; i < 17; i++) { r = (r * 73 + 41) % 101; const ind = [0, 1, 2, 2, 1, 2, 3, 3, 2, 1, 0, 0, 1, 2, 2, 1, 0][i] * 34; let cx = x + ind; for (let k = 0; k < 1 + (r % 3); k++) { r = (r * 37 + 17) % 101; const bw = 46 + r * 1.1; if (cx + bw > x + w) break; s += `<rect x="${cx}" y="${y + i * gap}" width="${bw}" height="17" rx="8" fill="${cols[(i + k + seed) % cols.length]}"/>`; cx += bw + 18; } } return s; };
const ui = (c, d, tint, soft, flip) => `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000"><rect width="1600" height="1000" fill="#0B0F0C"/><rect width="1600" height="56" fill="#161C17"/>${[c, "#F5F5F0", "#4A524C"].map((f, i) => `<circle cx="${36 + i * 34}" cy="28" r="10" fill="${f}"/>`).join("")}
${bars(44, 106, 540, 50, [c, "#EDEAE0", "#7E8A80", tint], flip ? 23 : 5)}
<g transform="translate(640 56)"><rect width="960" height="944" fill="#F7F4EA"/><rect x="48" y="38" width="120" height="34" rx="17" fill="${d}"/>${[0, 1, 2].map((i) => `<rect x="${560 + i * 100}" y="46" width="72" height="16" rx="8" fill="#C9C5B6"/>`).join("")}<rect x="858" y="38" width="60" height="34" rx="17" fill="#0E130F"/>
<rect x="48" y="112" width="864" height="372" rx="26" fill="${d}"/><circle cx="${flip ? 250 : 700}" cy="298" r="130" fill="${c}"/><circle cx="${flip ? 250 : 700}" cy="298" r="74" fill="${soft}"/><g transform="translate(${flip ? 450 : 96} 190)"><rect width="370" height="44" rx="12" fill="#F7F4EA"/><rect y="64" width="270" height="44" rx="12" fill="#F7F4EA"/><rect y="146" width="170" height="54" rx="27" fill="${tint}"/></g>
${[0, 1, 2].map((i) => `<g transform="translate(${48 + i * 296} 520)"><rect width="272" height="256" rx="22" fill="#FFFFFF" stroke="#E2DDCD" stroke-width="3"/><rect x="20" y="20" width="232" height="126" rx="14" fill="${[soft, c, "#0E130F"][flip ? 2 - i : i]}"/><rect x="20" y="168" width="170" height="20" rx="10" fill="#0E130F"/><rect x="20" y="204" width="120" height="16" rx="8" fill="#C9C5B6"/></g>`).join("")}
<g transform="translate(48 812)">${[60, 92, 74, 110, 84, 126, 98, 140, 118].map((h, i) => `<rect x="${i * 98}" y="${132 - h * 0.85}" width="70" height="${h}" rx="8" fill="${i % 3 == 2 ? d : c}"/>`).join("")}</g></g></svg>`;
if (cmd === "prep") {
  fs.mkdirSync(a, { recursive: true });
  await sharp(Buffer.from(ui("#1FA548", "#024B18", "#E7CA56", "#BFE6C8", false))).png().toFile(a + "/screen-green.png"); await sharp(Buffer.from(ui("#D99A1E", "#15120A", "#1FA548", "#F6DF9A", true))).png().toFile(a + "/screen-gold.png");
  const inner = (f) => fs.readFileSync(`${root}/portal/public/tribes/${f}.svg`, "utf8").replace(/<linearGradient[\s\S]*?<\/linearGradient>/, "").replace(/url\(#g\)/g, "#fff").replace(/<svg[^>]*viewBox="0 0 (\d+) (\d+)"[^>]*>|<\/svg>/g, "");
  const mask = (g) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1250"><rect width="1000" height="1250" fill="#000"/>${g}</svg>`)).removeAlpha().png();
  // dragon 1888 x 2688, lion 1968 x 2664 with a crown over the mane
  await mask(`<g transform="translate(112 90) scale(.41)">${inner("crest-dragon")}</g>`).toFile(a + "/mask-dragon.png");
  const crown = `<path fill="#fff" d="M352 176 L330 52 L408 112 L452 30 L500 96 L548 30 L592 112 L670 52 L648 176 Q500 150 352 176Z"/>${[[330, 42], [452, 20], [548, 20], [670, 42]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="#fff"/>`).join("")}<path d="M362 150 Q500 126 638 150" stroke="#000" stroke-width="9" fill="none"/>`;
  await mask(`<g transform="translate(146 172) scale(.36)">${inner("crest-lion")}</g>${crown}`).toFile(a + "/mask-lion.png");
} else {
  const base = sharp(a).resize(2000, 1250), glow = await base.clone().linear(2.2, -330).blur(20).toBuffer();  // a little lens bloom on the brightest parts
  const buf = await base.composite([{ input: glow, blend: "screen" }]).png().toBuffer();
  for (const p of where === "both" ? ["portal", "portal-colors"] : ["portal"]) { const d = `${root}/${p}/public/formats`; fs.mkdirSync(d, { recursive: true }); let q = 88; let o; do { o = await sharp(buf).webp({ quality: q, effort: 6 }).toBuffer(); q -= 2; } while (o.length > 600000); fs.writeFileSync(`${d}/${b}.webp`, o); console.log(d, b, Math.round(o.length / 1024) + " KB"); }
}
