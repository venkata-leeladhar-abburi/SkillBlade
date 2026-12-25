import * as THREE from "three";
import * as K from "./kit.js";
import { crown, jewel, sword } from "./relics.js";
const { V, mesh, rng } = K;
const ex = (s, depth, b, seg = 4) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: seg, curveSegments: 40 });
/* Shield outline: flat shoulders, a small peak and one long point, like the shields on the Blade Hierarchy chart. */
const OUT = (k = 1) => { const s = new THREE.Shape(), p = (x, y) => [x * k, y * k + (1 - k) * 0.02]; s.moveTo(...p(0, 0.5)); s.lineTo(...p(0.13, 0.43)); s.lineTo(...p(0.4, 0.44)); s.lineTo(...p(0.45, 0.37)); s.lineTo(...p(0.42, 0.0)); s.quadraticCurveTo(...p(0.38, -0.27), ...p(0, -0.56)); s.quadraticCurveTo(...p(-0.38, -0.27), ...p(-0.42, 0.0)); s.lineTo(...p(-0.45, 0.37)); s.lineTo(...p(-0.4, 0.44)); s.lineTo(...p(-0.13, 0.43)); s.closePath(); return s; };
/* Chiselled metal: strips of points joined into sloping facets, so every side catches a different light. */
function strips(rows, closed) { const n = rows[0].length, p = rows.flat().flatMap((v) => [v.x, v.y, v.z]), idx = []; for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n, A = r * n + i, B = r * n + j, C = A + n, D = B + n; idx.push(A, B, C, B, D, C); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); return f; }
/** Ridge that runs round the shield between two sizes of its outline. */
const ridge = (a, b, h) => { const q = OUT(1).getPoints(30).slice(0, -1), at = (k, z) => q.map((p) => V(p.x * k, p.y * k + (1 - k) * 0.02, z)); return strips([at(a, 0), at((a + b) / 2, h), at(b, 0)], true); };
/** Blade-shaped plate with a raised spine: feather (curve > 0) or leaf (curve = 0). */
const plate = (L, w, curve, h) => { const n = 26, up = [], mid = [], lo = []; for (let i = 0; i <= n; i++) { const t = i / n, x = t * L, c = curve * t * t * L, e = curve ? (t < 0.6 ? 0.8 + 0.33 * t : 1 - ((t - 0.6) / 0.4) ** 2.2) * w * 0.5 : Math.sin(Math.PI * t ** 0.85) * w * 0.5; up.push(V(x, c + e, 0)); mid.push(V(x, c + e * 0.15, h * (1 - 0.75 * t * t))); lo.push(V(x, c - e, 0)); } return strips([up, mid, lo]); };
const frame = (a, b) => { const s = OUT(a); s.holes.push(new THREE.Path(OUT(b).getPoints(40).reverse())); return s; };
/** One wing of blade-shaped feathers, longest on top, each with a raised spine. */
function wing(mats, big) {
  const g = new THREE.Group(), rows = big ? [[7, 0.62, 0.105, 0], [5, 0.4, 0.085, 0.03]] : [[5, 0.44, 0.09, 0]];
  for (const [n, L, w, z] of rows) for (let i = 0; i < n; i++) { const t = i / (n - 1), l = L * (1 - 0.52 * t), q = new THREE.Group(); q.position.set(0.02 - t * 0.03, 0.2 - t * 0.36, z - i * 0.006); q.rotation.z = 0.86 - t * 0.98; mesh(plate(l, w * 1.05 * (1 - 0.2 * t), 0.3, 0.03), mats[(i + (z ? 1 : 0)) % 2], null, q); g.add(q); }
  return g;
}
/** Laurel branch along one side of the shield. */
function laurel(mat, hi) {
  const g = new THREE.Group(), at = (t) => { const a = -1.5 + t * 2.0; return V(0.56 * Math.cos(a), -0.06 + 0.6 * Math.sin(a), 0); }, pts = Array.from({ length: 30 }, (_, i) => at(i / 29)); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.008, 10), mat, null, g);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const t = 0.06 + (i / 9) * 0.92, p = at(t), d = at(t + 0.02).sub(at(t - 0.02)), q = new THREE.Group(); q.position.copy(p); q.rotation.z = Math.atan2(d.y, d.x) + s * 0.52; q.scale.setScalar(1 - 0.32 * t); const o = mesh(plate(0.155, 0.07, 0, 0.02), i % 2 ? mat : hi, null, q); o.rotation.x = s * 0.35; g.add(q); if (s > 0 && i % 3 === 1) { const b = mesh(new THREE.SphereGeometry(0.014, 18, 14), hi, p.clone().add(V(0.02, 0.01, 0.02)), g); b.castShadow = true; } }
  return g;
}
/** Score crest. The dark enamel field is left clear for the number, which the page sets as live text. */
export function crest(tier, sc = 1) {
  const n = Math.round(760 * sc), h = Math.round(620 * sc), st = K.stage(n, h, { alpha: true, env: 1.05, exposure: 1.1, ssaa: 3 }), s = st.scene, m = K.materials(), g = new THREE.Group(); s.add(g);
  const pol = (color, r) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: r, clearcoat: 0.35, clearcoatRoughness: 0.2, side: 2 }), main = tier === "steel" ? pol("#a9b0ac", 0.3) : pol("#F0A92E", 0.24), hi = tier === "steel" ? pol("#E6EAE7", 0.18) : pol("#FFD873", 0.16);
  const rim = new THREE.MeshPhysicalMaterial(tier === "steel" ? { color: "#E6EAE7", metalness: 0.55, roughness: 0.4, emissive: "#4A524E", emissiveIntensity: 0.55, side: 2 } : { color: "#F0BE4A", metalness: 0.6, roughness: 0.36, emissive: "#8A5E14", emissiveIntensity: 0.6, clearcoat: 0.6, clearcoatRoughness: 0.25, side: 2 });
  const band = new THREE.MeshPhysicalMaterial({ color: tier === "steel" ? "#202625" : tier === "gold" ? "#1C1303" : "#01320F", roughness: 0.3, clearcoat: 1, metalness: 0.3 }), line = (k, z, r, n, mat) => { const q = OUT(k).getSpacedPoints(n); q.pop(); for (const t of q) mesh(new THREE.SphereGeometry(r, 16, 12), mat, V(t.x, t.y, z), g); };
  mesh(ex(OUT(1.02), 0.04, 0.02), main, V(0, 0, -0.04), g); mesh(ex(frame(0.985, 0.8), 0.03, 0.004), band, V(0, 0, 0.03), g); line(0.905, 0.07, 0.0125, 62, hi);
  for (const [a, c, h] of [[1.08, 0.95, 0.036], [0.86, 0.755, 0.03]]) mesh(ridge(a, c, h), rim, V(0, 0, 0.058), g);
  const f = ex(OUT(0.78), 0.01, 0.002), fp = f.attributes.position; for (let i = 0; i < fp.count; i++) if (fp.getZ(i) > 0.005) fp.setZ(i, 0.012 + 0.02 * Math.max(0, 1 - Math.hypot(fp.getX(i), fp.getY(i)) * 2.2)); f.computeVertexNormals();
  mesh(f, new THREE.MeshPhysicalMaterial({ color: tier === "steel" ? "#141D17" : tier === "gold" ? "#01320F" : "#024B18", roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.16, metalness: 0.2 }), V(0, 0, 0.035), g);
  if (tier !== "steel") for (const d of [-1, 1]) { const L = laurel(tier === "gold" ? main : new THREE.MeshPhysicalMaterial({ color: "#0b8a33", metalness: 0.75, roughness: 0.32, clearcoat: 0.6, side: 2 }), hi); L.scale.x = d; L.position.z = 0.06; g.add(L); const w = wing([main, hi], tier === "gold"); w.scale.x = d; w.position.set(d * 0.4, 0.17, -0.07); g.add(w); }
  const j = jewel(tier === "gold" ? 0.044 : 0.036); j.position.set(0, 0.445, 0.09); if (tier !== "steel") g.add(j); const e = jewel(0.03); e.position.set(0, -0.475, 0.085); if (tier !== "steel") g.add(e);
  if (tier === "steel") for (const y of [0.44, -0.46]) mesh(new THREE.OctahedronGeometry(0.034, 0), hi, V(0, y, 0.09), g);
  if (tier === "gold") { const c = crown(); c.scale.setScalar(0.4); c.position.set(0, 0.5, 0.0); c.rotation.x = 0.16; g.add(c); }
  K.sun(s, V(-2.2, 3.2, 3.2), V(), 0xfff0d4, 3.4, 1.4); K.spot(s, V(2.4, 0.6, 2.4), V(), 0xffd9a0, 18, 0.4); K.spot(s, V(0, 2.4, -1.6), V(), 0xdff5e4, 18, 0.5);
  return st.out(K.camera(19.6, n / h, V(0, 0.07, 5.1), V(0, 0.07, 0)));
}
/** Sword hilt only, guard to pommel. The page draws the blade above it, so the point always sits at the score. */
export function hilt(part, sc = 1) {
  const W = Math.round(300 * sc), H = Math.round(270 * sc), st = K.stage(W, H, { alpha: true, env: 0.85, exposure: 1.12, ssaa: 3 }), s = st.scene, g = sword(1.1, 0.0001); g.rotation.z = Math.PI; s.add(g);
  K.sun(s, V(-2.4, 2, 3), V(), 0xfff4de, 2.5, 1.2); K.spot(s, V(2.2, 0.4, 2.2), V(0, 0, 0), 0xffe2b0, 8, 0.5); K.spot(s, V(1.2, 1, -2), V(), 0xdff5e4, 16, 0.6);
  const f = (2 * Math.atan(0.2 / 8) * 180) / Math.PI; g.position.y = 0.128; return st.out(K.camera(f, W / H, V(0, 0, 8), V(0, 0, 0)));
}
/** Ink stroke from the match posters: dry bristles on a slant, gold sparks and spatter, on a clear ground. */
export function ink(tone, sc = 1) {
  const W = Math.round(1000 * sc), H = Math.round(1100 * sc), c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"), im = x.createImageData(W, H), d = im.data;
  const P = { green: [[3, 5, 4], [1, 50, 15], [5, 98, 33], [37, 159, 60]], gold: [[28, 19, 3], [109, 73, 19], [176, 122, 28], [231, 202, 86]], steel: [[27, 38, 31], [74, 82, 78], [142, 150, 145], [201, 207, 203]] }[tone];
  const h = (i, j) => { const q = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return q - Math.floor(q); }, sm = (t) => t * t * (3 - 2 * t), no = (u, v) => { const i = Math.floor(u), j = Math.floor(v), a = sm(u - i), b = sm(v - j); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; }, fb = (u, v) => no(u, v) * 0.5 + no(u * 2.1 + 7, v * 2.1) * 0.28 + no(u * 4.3, v * 4.3 + 3) * 0.22, ss = (a, b, t) => sm(Math.max(0, Math.min(1, (t - a) / (b - a))));
  const A = -0.92, ca = Math.cos(A), sa = Math.sin(A);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const px = (i - W / 2) / W, py = (j - H * 0.47) / W, u = px * ca + py * sa, v = -px * sa + py * ca; let al = 0, tn = 0;
    for (const [o, w, L, k] of [[0, 0.2, 0.86, 1], [0.16, 0.085, 0.66, 2], [-0.17, 0.07, 0.74, 3], [0.255, 0.03, 0.5, 4], [-0.25, 0.026, 0.56, 5]]) { const vv = v - o - 0.05 * (fb(u * 2.2 + k * 9, k) - 0.5), br = fb(u * 2.6 + k * 5, vv * 74 + k * 31), rag = fb(u * 7, vv * 20 + k * 13), e = Math.abs(vv) / w, end = Math.abs(u + 0.03 * k - 0.04) / L; const m = 1.12 - e * e * 0.75 - end ** 3 * 1.0 + (br - 0.5) * 1.75 + (rag - 0.5) * 1.0, a = ss(0.36, 0.6, m) * ss(1.25, 0.8, end + (br - 0.5) * 0.5); if (a > al) { al = a; tn = 0.42 * br + 0.5 * fb(u * 3 + k, vv * 26) + 0.2 * (1 - e); } }
    const t = Math.max(0, Math.min(2.999, (tn - 0.3) * 4.4)), q = Math.floor(t), f = t - q, z = (j * W + i) * 4; for (let r = 0; r < 3; r++) d[z + r] = P[q][r] * (1 - f) + P[q + 1][r] * f; d[z + 3] = al * 255;
  }
  x.putImageData(im, 0, 0); const R = rng(tone.length * 91), along = (u, v) => [W / 2 + (u * ca - v * sa) * W, H * 0.47 + (u * sa + v * ca) * W], hot = tone === "steel" ? "230,234,231" : "243,219,122";
  for (let i = 0; i < 260; i++) { const u = (R() - 0.5) * 1.15, s = R() < 0.5 ? -1 : 1, v = s * (0.2 + R() ** 2 * 0.28), [a, b] = along(u, v), r = (0.8 + R() ** 5 * 8) * sc, g = P[1 + ((R() * 2) | 0)]; x.fillStyle = `rgba(${g},${0.4 + R() * 0.6})`; x.save(); x.translate(a, b); x.rotate(A); x.beginPath(); x.ellipse(0, 0, r * (1.4 + R() * 2.6), r, 0, 0, 7); x.fill(); x.restore(); }
  x.lineCap = "round"; for (let i = 0; i < 26; i++) { const u = (R() - 0.5) * 0.95, v = (R() - 0.5) * 0.44, L = 0.06 + R() * 0.24, [a, b] = along(u, v), [e, f] = along(u + L, v + (R() - 0.5) * 0.02), g = x.createLinearGradient(a, b, e, f); g.addColorStop(0, `rgba(${hot},0)`); g.addColorStop(0.7, `rgba(${hot},.9)`); g.addColorStop(1, `rgba(${hot},0)`); x.strokeStyle = g; x.lineWidth = (0.8 + R() * 1.5) * sc; x.beginPath(); x.moveTo(a, b); x.lineTo(e, f); x.stroke(); }
  for (let i = 0; i < 46; i++) { const [a, b] = along((R() - 0.5) * 1.05, (R() - 0.5) * 0.62), r = (1 + R() ** 3 * 4) * sc; x.fillStyle = `rgba(${hot},.95)`; x.beginPath(); x.arc(a, b, r * 0.55, 0, 7); x.fill(); const g = x.createRadialGradient(a, b, 0, a, b, r * 3.4); g.addColorStop(0, `rgba(${hot},.5)`); g.addColorStop(1, `rgba(${hot},0)`); x.fillStyle = g; x.beginPath(); x.arc(a, b, r * 3.4, 0, 7); x.fill(); }
  return c;
}
