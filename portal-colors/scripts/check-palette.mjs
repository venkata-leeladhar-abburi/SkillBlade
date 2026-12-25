// Fails if a design uses any colour outside the brand palette in DESIGN.md.
import { readFileSync } from "node:fs";
const ok = new Set("001206 011a08 01320f 024b18 056221 097526 259f3c 4cc468 8ad99a 3f2908 6d4913 8a5e14 b07a1c d29c27 e7ca56 f3db7a faee9a 7a5414 030504 080b09 0e1511 141d17 1b261f 8e9691 b7beb9 ecebe4 f5f5f0 d24a2f".split(" "));
const textOnly = new Set(["ae3318", "f08b74"]); // readable loss/error text the portal already uses
const shade = new Set(["000000", "ffffff"]); // shadow and sheen only
const map = readFileSync("src/app/lux-map.css", "utf8").split("\n").filter((l) => l.startsWith("[data-lux")).map((l) => l.replace(/--k-[0-9a-f]+/g, "")).join("\n");
const css = readFileSync("src/app/lux.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const bad = [...(map + css).matchAll(/#([0-9a-fA-F]{6})\b/g)].map((m) => m[1].toLowerCase()).filter((h) => !ok.has(h) && !textOnly.has(h) && !shade.has(h));
console.log(bad.length ? `Not brand colours: ${[...new Set(bad)].join(", ")}` : "Every colour in A and B is a brand colour.");
process.exit(bad.length ? 1 : 0);
