// The crown coat without the trophy behind it, for when that player is second or third: the trophy belongs to first place.
// node crown-alone.mjs <portal folder> [out folder]
import { createRequire } from "module"; import { resolve } from "path"; import { mkdirSync } from "fs";
const [, , portal, dest] = process.argv; const sharp = createRequire(resolve(portal, "x.js"))("sharp"), out = dest || `${portal}/public/leaderboard/team`; mkdirSync(out, { recursive: true });
const { data, info: { width: w, height: h } } = await sharp(`${portal}/public/leaderboard/p1.webp`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const body = [.40,.30,.35,.33,.31,.355,.281,.382,.31,.392,.342,.413,.316,.432,.31,.462,.262,.492,.172,.525,.166,.56,.145,.655,.128,.70,.111,.738,.121,.758,.10,.84,.075,.94,.05,1.02,.935,1.02,.905,.92,.863,.76,.873,.735,.85,.69,.832,.63,.813,.527,.79,.518,.74,.505,.676,.465,.672,.435,.650,.415,.68,.392,.707,.381,.68,.36,.63,.32,.58,.30,.60,.2,.55,.06,.43,.06,.38,.2];
const head = [.33,.17,.35,.06,.40,.02,.48,0,.56,.01,.60,.06,.645,.16,.625,.30,.36,.30];
const mask = async (P, b) => { const s = []; for (let i = 0; i < P.length; i += 2) s.push(`${P[i] * w},${P[i + 1] * h}`); return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%"/><polygon points="${s.join(" ")}" fill="#fff"/></svg>`)).blur(b).extractChannel(0).raw().toBuffer(); };
const B = await mask(body, 2), H = await mask(head, 4);
for (let i = 0; i < w * h; i++) { const hot = Math.max(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]), dark = Math.min(1, Math.max(0, (120 - hot) / 70)); data[i * 4 + 3] *= Math.max(B[i], H[i] * dark) / 255; }
const r = await sharp(data, { raw: { width: w, height: h, channels: 4 } }).extract({ left: 60, top: 0, width: 1200, height: h }).webp({ quality: 88, alphaQuality: 92, effort: 5 }).toFile(`${out}/arjun.webp`); console.log(r.width, r.height, Math.round(r.size / 1024) + " KB");
