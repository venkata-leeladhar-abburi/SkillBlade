// Films one world from the Rank Card page as numbered pictures. loop.sh turns them into a loop. See README.md.
// Usage: node film.mjs <folder that contains playwright-core> <browser program> <output folder> <moor|forge|sky|court> [frames]
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const [lib, exe, out, world, count = "264"] = process.argv.slice(2);
/** settle: seconds to wait after the big moment. stand: where on the path the camera stays (default: the end). hide: parts that spoil the picture. */
const SHOTS = {
  moor: { settle: 6, stand: 0.78 },
  forge: { settle: 6 },
  sky: { settle: 9, hide: ["live_watervm0"] }, // this waterfall pokes through the grass
  court: { settle: 10 },
};
const shot = SHOTS[world];
const { chromium } = createRequire(resolve(lib) + "/")("playwright-core");
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ["--headless=new", "--use-angle=metal", "--enable-gpu"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
await page.goto(`${process.env.BASE ?? "http://localhost:4320"}/profile/rank-card`);
await page.locator(`.rk-stop.s${Object.keys(SHOTS).indexOf(world)}`).evaluate((b) => b.click());
await page.waitForFunction(() => window.__journey?.state.phase === "walk", null, { timeout: 90000 });
await page.evaluate(([world, shot]) => {
  const j = window.__journey;
  j.dead = true; // stop the live clock: from here every frame is drawn by hand
  j.dpr = 1;
  j.size();
  j.grade.uniforms.uVig.value = 0.3;
  for (let t = 0; t <= 1; t += 0.05) { j.debug(t); j.skip(0.1); }
  j.debug(1);
  j.skip(0.5);
  if (world === "forge") for (let i = 0; i < 3; i++) { j.strike(); j.skip(1.2); }
  else { j.hold(true); j.skip(4); j.hold(false); }
  j.skip(shot.settle);
  j.scene.traverse((o) => { if (shot.hide?.includes(o.name)) o.visible = false; });
  window.__draw = () => {
    if (shot.stand) j.want = j.state.t = shot.stand;
    j.frame(1 / 30);
    return document.querySelector(".rj canvas").toDataURL("image/jpeg", 0.95);
  };
  for (let i = 0; i < 40; i++) window.__draw();
}, [world, shot]);
const dir = join(out, world);
mkdirSync(dir, { recursive: true });
for (let i = 0; i < +count; i += 6) {
  const pics = await page.evaluate((n) => Array.from({ length: n }, () => window.__draw()), Math.min(6, +count - i));
  pics.forEach((d, k) => writeFileSync(join(dir, `${String(i + k).padStart(4, "0")}.jpg`), Buffer.from(d.split(",")[1], "base64")));
}
console.log(world, count, "frames");
await browser.close();
