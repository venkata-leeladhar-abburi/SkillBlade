import * as THREE from "three";
/* Skillblade kingdom kit: castle stone, forged metal, torches and relics. Brand colours for enamel, cloth and gold. */
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), ss = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const vn = (x, y, p) => { const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), m = (n) => ((n % p) + p) % p; return mix(mix(hash(m(xi), m(yi)), hash(m(xi + 1), m(yi)), u), mix(hash(m(xi), m(yi + 1)), hash(m(xi + 1), m(yi + 1)), u), v); };
const fbm = (u, v, f, o) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += a * vn(u * f, v * f, f); t += a; a *= 0.55; f *= 2; } return s / t; };

/* ── textures ── */
const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 16; return t; };
function pack(n, colour, height, rough, k) {
  const mk = () => { const c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d"), im = x.createImageData(n, n); return { c, x, im, q: im.data }; }, A = mk(), N = mk(), R = mk();
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, j = i * 4, w = (a) => (a + n) % n, nx = (height[y * n + w(x - 1)] - height[y * n + w(x + 1)]) * k, ny = (height[w(y + 1) * n + x] - height[w(y - 1) * n + x]) * k, l = Math.hypot(nx, ny, 1);
    A.q[j] = colour[i * 3]; A.q[j + 1] = colour[i * 3 + 1]; A.q[j + 2] = colour[i * 3 + 2]; N.q[j] = (nx / l * 0.5 + 0.5) * 255; N.q[j + 1] = (ny / l * 0.5 + 0.5) * 255; N.q[j + 2] = (1 / l * 0.5 + 0.5) * 255; R.q[j] = 255; R.q[j + 1] = rough[i] * 255; R.q[j + 2] = 0; A.q[j + 3] = N.q[j + 3] = R.q[j + 3] = 255;
  }
  for (const m of [A, N, R]) m.x.putImageData(m.im, 0, 0);
  return { map: tex(A.c, true), normalMap: tex(N.c), roughnessMap: tex(R.c) };
}
/** Castle stone. blocks: rows of cut ashlar per tile, 0 = one rough block. */
function stone(n, blocks, seed) {
  const col = new Float32Array(n * n * 3), h = new Float32Array(n * n), r = new Float32Array(n * n);
  const cols = blocks ? blocks / 2 : 1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, i = y * n + x, warp = (fbm(u, v, 10, 2) - 0.5) * 0.012;
    let e = 1, tone = 0.5, tilt = 0;
    if (blocks) { const ry = (v + warp) * blocks, ri = Math.floor(ry), rx = (u + warp) * cols + (ri % 2 ? 0.5 : 0) + (hash(ri + seed, 7) - 0.5) * 0.16, ci = Math.floor(rx), bx = rx - ci, by = ry - ri, m = ((ci % cols) + cols) % cols; const dx = Math.min(bx, 1 - bx) * (n / cols), dy = Math.min(by, 1 - by) * (n / blocks), rag = (fbm(u, v, 40, 2) - 0.5) * 9, d = Math.min(dx, dy) + rag; e = ss(2.5, 13, d); tone = hash(m * 13 + seed, ((ri % blocks) + blocks) % blocks); tilt = (hash(m + 3, ri + seed) - 0.5) * 7 + (bx - 0.5) * (hash(m, ri + 5) - 0.5) * 9; }
    const big = fbm(u, v, 5, 4), mid = fbm(u + 0.31, v, 22, 4), fine = vn(u * n / 2.2, v * n / 2.2, Math.floor(n / 2.2)), pit = ss(0.68, 0.8, fbm(u, v + 0.17, 46, 3)), crack = ss(0.014, 0.0, Math.abs(fbm(u + 0.5, v + 0.2, 6, 5) - 0.5)) * ss(0.5, 0.62, big);
    h[i] = e * 15 + tilt * e + big * 11 + mid * 12 + fine * 1.7 - pit * 3.5 - crack * 6;
    const b = (0.42 + 0.22 * (tone - 0.5) + 0.3 * (big - 0.5) + 0.3 * (mid - 0.5) + 0.07 * (fine - 0.5)) * mix(0.3, 1, e) * (1 - pit * 0.35) * (1 - crack * 0.5), moss = ss(0.56, 0.72, fbm(u + 0.7, v + 0.4, 7, 4)) * (1 - e * 0.55) * 0.4;
    col[i * 3] = 255 * b * mix(0.97, 0.5, moss); col[i * 3 + 1] = 255 * b * mix(1.0, 0.8, moss); col[i * 3 + 2] = 255 * b * mix(0.97, 0.5, moss); r[i] = 0.82 + 0.14 * mid;
  }
  return pack(n, col, h, r, 0.2);
}
/** Hammered, slightly worn metal: only a normal and roughness map. */
function hammered(n) {
  const col = new Float32Array(n * n * 3).fill(255), h = new Float32Array(n * n), r = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, i = y * n + x; const d = fbm(u, v, 16, 2), s = fbm(u, v, 60, 3); h[i] = d * 8 + s * 1.6; r[i] = 0.8 + 0.4 * (s - 0.5) + 0.2 * (d - 0.5); }
  return pack(n, col, h, r, 0.16);
}
let M;
export function materials() {
  if (M) return M;
  const wall = stone(1024, 8, 3), rock = stone(512, 0, 9), ham = hammered(512);
  const st = (t, rep, o = {}) => { const c = (x) => { const y = x.clone(); y.repeat.set(rep, rep); y.needsUpdate = true; return y; }; return new THREE.MeshStandardMaterial({ map: c(t.map), normalMap: c(t.normalMap), roughnessMap: c(t.roughnessMap), normalScale: new THREE.Vector2(1.35, 1.35), roughness: 1, metalness: 0, ...o }); };
  const mt = (color, rough, o = {}) => { const c = (x) => { const y = x.clone(); y.repeat.set(2, 2); return y; }; return new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: rough, normalMap: c(ham.normalMap), roughnessMap: c(ham.roughnessMap), normalScale: new THREE.Vector2(0.35, 0.35), side: 2, ...o }); };
  M = {
    wall: st(wall, 0.62), trim: st(rock, 1.5, { color: "#d9d6cc" }), rock: st(rock, 1.1), floor: st(wall, 0.5, { color: "#a9a69c" }),
    gold: mt("#E3AE3A", 0.44), goldHi: mt("#F4DC7A", 0.32), steel: mt("#c9cfcb", 0.36), blade: mt("#dfe4e1", 0.24, { flatShading: true, normalScale: new THREE.Vector2(0.08, 0.08) }), iron: mt("#69726d", 0.55), dark: new THREE.MeshStandardMaterial({ color: "#030504", roughness: 1 }),
    leather: new THREE.MeshStandardMaterial({ color: "#3F2908", roughness: 0.72 }), wood: new THREE.MeshPhysicalMaterial({ color: "#2b1a0b", roughness: 0.6, clearcoat: 0.25 }),
    velvet: new THREE.MeshPhysicalMaterial({ color: "#024B18", roughness: 0.95, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color("#259F3C"), side: 2 }), emerald: new THREE.MeshPhysicalMaterial({ color: "#097526", roughness: 0.06, metalness: 0, clearcoat: 1, ior: 1.58, emissive: "#056221", emissiveIntensity: 0.7, flatShading: true }),
    enamel: new THREE.MeshPhysicalMaterial({ color: "#024B18", roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12, side: 2 }),
  };
  return M;
}

/* ── geometry helpers ── */
export function mesh(g, m, p, parent) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; if (p) o.position.copy(p); if (parent) parent.add(o); return o; }
export const lathe = (pts, seg = 72) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
function loft(rings) { const n = rings[0].length, p = [], idx = []; rings.forEach((r) => r.forEach((v) => p.push(v.x, v.y, v.z))); for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); idx.push(a, b, a + n, b, b + n, a + n); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(rings.flatMap((r, j) => r.flatMap((_, i) => [i / n, j / 4])), 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
const bevel = (shape, depth, b = 0.012, seg = 2, curve = 28) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: seg, curveSegments: curve });
/** Outline of a pointed arch, from bottom left over the point to bottom right. */
export function archPts(w, spring, base = 0, n = 26, k = 1.16) { const h = w / 2, R = w * k, cx = R - h, out = [V(-h, base)], a0 = Math.PI, a1 = Math.PI - Math.acos(cx / R); for (let i = 0; i <= n; i++) { const a = mix(a0, a1, i / n); out.push(V(cx + R * Math.cos(a), spring + R * Math.sin(a))); } const L = out.length; for (let i = L - 2; i >= 0; i--) out.push(V(-out[i].x, out[i].y)); return out; }
export const archTop = (w, spring, k = 1.16) => { const R = w * k, c = R - w / 2; return spring + Math.sqrt(R * R - c * c); };
/** Wall with arch openings and optional battlements, plus cut stones around each arch. */
export function wall(scene, { x0, x1, y0 = 0, y1, arches = [], merlon, depth = 0.5, z = 0 }) {
  const m = materials(), s = new THREE.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1);
  if (merlon) { const n = Math.round((x1 - x0) / merlon.w); const ww = (x1 - x0) / n; for (let i = n - 1; i >= 0; i--) { const a = x0 + i * ww, up = i % 2 === 0; const y = up ? y1 + merlon.h : y1; s.lineTo(a + ww, y); s.lineTo(a, y); } } else s.lineTo(x0, y1);
  s.closePath();
  for (const a of arches) { const p = new THREE.Path(archPts(a.w, a.spring, a.base ?? y0).map((q) => new THREE.Vector2(q.x + a.x, q.y))); p.closePath(); s.holes.push(p); }
  mesh(bevel(s, depth, 0.02, 2), m.wall, V(0, 0, z - depth), scene);
  if (merlon) { const n = Math.round((x1 - x0) / merlon.w), ww = (x1 - x0) / n; for (let i = 0; i < n; i += 2) mesh(bevel(rect(ww + 0.05, 0.05), depth + 0.09, 0.014), m.trim, V(x0 + (i + 0.5) * ww, y1 + merlon.h + 0.02, z - depth - 0.045), scene); }
  for (const a of arches) voussoirs(scene, a, z);
}
const rect = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.closePath(); return s; };
function voussoirs(scene, a, z) {
  const m = materials(), R = rng(Math.round(a.x * 77 + 91)), inn = archPts(a.w, a.spring, a.base ?? 0, 40), band = a.band ?? 0.13, out = archPts(a.w + band * 2, a.spring, a.base ?? 0, 40);
  const N = 5, half = Math.floor(inn.length / 2);
  const piece = (pts, dz) => { const c = pts.reduce((q, p) => q.add(p), V()).multiplyScalar(1 / pts.length), s = new THREE.Shape(pts.map((p) => new THREE.Vector2(c.x + (p.x - c.x) * 0.955 + a.x, c.y + (p.y - c.y) * 0.955))); const o = mesh(bevel(s, 0.12 + dz, 0.014, 2), m.trim, V(0, 0, z - 0.07), scene); o.material = m.trim; };
  for (const side of [0, 1]) for (let k = 0; k < 41; k += N) { const ix = (i) => (side ? inn.length - 1 - i : i), i0 = 1 + k, i1 = Math.min(half, 1 + k + N); if (i1 <= i0) continue; const p = []; for (let i = i0; i <= i1; i++) p.push(inn[ix(i)].clone()); for (let i = i1; i >= i0; i--) p.push(out[ix(i)].clone()); piece(p, R() * 0.03); }
  const n = Math.max(2, Math.round((a.spring - (a.base ?? 0)) / 0.2)), hh = (a.spring - (a.base ?? 0)) / n; for (const sd of [-1, 1]) for (let i = 0; i < n; i++) { const y = (a.base ?? 0) + i * hh, w = band * (i % 2 ? 1 : 1.45), x = sd * (a.w / 2); piece([V(x, y), V(x + sd * w, y), V(x + sd * w, y + hh), V(x, y + hh)], R() * 0.03); }
  // keystone
  const ty = archTop(a.w, a.spring), ks = [V(-0.05, ty - 0.035), V(0.05, ty - 0.035), V(0.085, ty + band * 1.55), V(-0.085, ty + band * 1.55)]; piece(ks, 0.07);
}
export const plinth = (scene, x, z, w, h) => { const m = materials(); for (const [ww, hh, y] of [[w, h * 0.22, 0], [w * 0.82, h * 0.56, h * 0.22], [w * 0.98, h * 0.22, h * 0.78]]) mesh(bevel(rect(ww - 0.03, hh - 0.03), ww - 0.03, 0.015), m.trim, V(x, y + hh / 2, z - ww / 2 + 0.015), scene); return h + 0.002; };

/* ── fire ── */
function flameTex(seed) { const w = 256, h = 512, c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), im = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = 1 - j / h, u = (i / w - 0.5) * 2, sway = (fbm(v * 0.7 + seed, seed, 5, 3) - 0.5) * 0.9 * v, wd = 0.5 * Math.pow(sat(v * 5.5), 0.55) * Math.pow(1 - v, 0.72) * (0.72 + 0.75 * fbm(u * 0.2 + seed, v * 1.2, 7, 4)); const d = sat(1 - Math.abs(u - sway) / (wd + 1e-4)), a = ss(0, 0.42, d) * ss(0, 0.05, v), hot = ss(0.1, 0.95, d) * (1.15 - v); const k = (j * w + i) * 4; im.data[k] = 255; im.data[k + 1] = 255 * sat(0.34 + 0.72 * hot); im.data[k + 2] = 255 * sat(-0.12 + 0.85 * hot * hot); im.data[k + 3] = 255 * a; } x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const glowTex = (() => { let t; return () => { if (t) return t; const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, "rgba(255,190,90,.62)"); g.addColorStop(0.3, "rgba(255,150,50,.2)"); g.addColorStop(1, "rgba(255,120,20,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }; })();
export function flame(scene, p, s, seed = 1, glow = 1) { for (const [k, o] of [[1, 1], [0.72, 0.9]]) { const m = new THREE.SpriteMaterial({ map: flameTex(seed * 0.37 + k), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o, toneMapped: false }); const f = new THREE.Sprite(m); f.scale.set(s * 0.62 * k, s * 1.25 * k, 1); f.position.copy(p).add(V(0, s * 0.52 * k, 0.02)); scene.add(f); } if (glow) { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85 * glow, toneMapped: false })); g.scale.setScalar(s * 5.5); g.position.copy(p).add(V(0, s * 0.45, 0.04)); scene.add(g); } }
export function torch(scene, x, y, z, { lit = true, s = 1, power = 1, shadow = true } = {}) {
  const m = materials(), g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  mesh(bevel(rect(0.07 * s, 0.24 * s), 0.02 * s, 0.006), m.iron, V(0, -0.1 * s, 0), g); for (const yy of [-0.19, -0.01]) mesh(new THREE.SphereGeometry(0.012 * s, 16, 12), m.gold, V(0, yy * s, 0.03 * s), g);
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, -0.14, 0.02), V(0, -0.17, 0.08), V(0, -0.1, 0.13), V(0, 0, 0.14)].map((v) => v.multiplyScalar(s))), 30, 0.012 * s, 10), m.iron, null, g);
  mesh(lathe([[0.0, -0.02], [0.03, -0.015], [0.034, 0.01], [0.05, 0.05], [0.074, 0.1], [0.08, 0.108], [0.074, 0.112], [0.05, 0.075], [0, 0.07]].map(([a, b]) => [a * s, b * s]), 40), m.iron, V(0, 0, 0.14 * s), g); mesh(new THREE.TorusGeometry(0.077 * s, 0.008 * s, 10, 40), m.gold, V(0, 0.108 * s, 0.14 * s), g).rotation.x = Math.PI / 2;
  if (lit) { flame(scene, V(x, y + 0.085 * s, z + 0.14 * s), 0.26 * s, x * 3 + 2.2); const l = new THREE.PointLight(0xff9a3c, 1.5 * power * s, 5, 1.8); l.position.set(x, y + 0.24 * s, z + 0.26 * s); if (shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.004; l.shadow.normalBias = 0.02; l.shadow.radius = 4; } scene.add(l); }
}

/* ── relics, each about 1 unit tall, standing on y = 0 ── */
export function sword(L = 1, o = {}) {
  const m = materials(), g = new THREE.Group(), bw = o.w ?? 0.052, blade = L * 0.74; const rings = [];
  for (let i = 0; i <= 26; i++) { const t = i / 26, y = -t * blade, w = bw * (1 - 0.32 * t) * (t > 0.9 ? Math.max(0.02, (1 - t) / 0.1) ** 0.7 : 1), d = 0.013 * (1 - 0.4 * t) * (t > 0.9 ? Math.max(0.1, (1 - t) / 0.1) : 1), f = t < 0.66 ? 0.35 : 1; rings.push([V(-w, y, 0), V(-w * 0.32, y, d), V(0, y, d * f), V(w * 0.32, y, d), V(w, y, 0), V(w * 0.32, y, -d), V(0, y, -d * f), V(-w * 0.32, y, -d)]); }
  mesh(loft(rings), m.blade, null, g);
  const gw = 0.17; const gr = []; for (let i = 0; i <= 24; i++) { const u = (i / 24) * 2 - 1, e = Math.abs(u), h = 0.017 + 0.012 * e ** 3, d = 0.02 - 0.006 * e, y = -0.022 * e * e; gr.push([V(u * gw, y - h, -d), V(u * gw, y - h, d), V(u * gw, y + h, d), V(u * gw, y + h, -d)]); } mesh(loft(gr), m.gold, V(0, 0.012, 0), g); for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.031, 24, 18), m.goldHi, V(s * gw, -0.01, 0), g);
  mesh(new THREE.OctahedronGeometry(0.026, 0), m.emerald, V(0, 0.012, 0.022), g).scale.set(1, 1.2, 0.7);
  const gl = L * 0.17, gp = lathe(Array.from({ length: 60 }, (_, i) => { const t = i / 59; return [0.019 * (1 + 0.16 * Math.sin(t * Math.PI)) + 0.0022 * Math.sin(t * 74), 0.03 + t * gl]; }), 28); mesh(gp, m.leather, null, g);
  mesh(lathe([[0, 0], [0.02, 0], [0.026, 0.008], [0.02, 0.016], [0.034, 0.026], [0.042, 0.045], [0.034, 0.064], [0.014, 0.074], [0, 0.076]], 40), m.goldHi, V(0, 0.028 + gl, 0), g);
  g.userData = { blade, top: 0.1 + gl }; return g;
}
export function roundShield(R = 0.36) {
  const m = materials(), g = new THREE.Group(), prof = []; for (let i = 0; i <= 20; i++) { const t = i / 20; prof.push([R * 0.93 * t, 0.1 * (1 - t * t)]); }
  const face = mesh(lathe(prof, 96), m.enamel, null, g); face.rotation.x = Math.PI / 2;
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, pts = []; for (let i = 0; i <= 8; i++) { const t = 0.2 + (i / 8) * 0.72; pts.push(V(Math.cos(a) * R * 0.93 * t, Math.sin(a) * R * 0.93 * t, 0.1 * (1 - t * t) + 0.004)); } mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.011, 8), m.gold, null, g).scale.z = 1; }
  mesh(new THREE.TorusGeometry(R * 0.95, 0.03, 18, 110), m.gold, V(0, 0, 0.005), g); mesh(new THREE.TorusGeometry(R * 0.56, 0.009, 12, 90), m.goldHi, V(0, 0, 0.074), g);
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; mesh(new THREE.SphereGeometry(0.0115, 14, 10), m.goldHi, V(Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95, 0.034), g); }
  mesh(lathe([[0, 0.078], [0.03, 0.074], [0.058, 0.052], [0.074, 0.02], [0.098, 0.012], [0.1, 0], [0, 0]], 60), m.goldHi, V(0, 0, 0.088), g).rotation.x = Math.PI / 2;
  mesh(new THREE.OctahedronGeometry(0.034, 1), m.emerald, V(0, 0, 0.166), g); return g;
}
export function crossed(R = 0.36, L = 1.12) { const g = new THREE.Group(), s = roundShield(R); s.position.z = 0.05; g.add(s); for (const d of [-1, 1]) { const w = sword(L); w.position.set(d * 0.31 * (L / 1.12), 0.37 * (L / 1.12), -0.02 - d * 0.012); w.rotation.z = -d * 0.72; g.add(w); } return g; }
export function chalice() {
  const m = materials(), g = new THREE.Group();
  mesh(lathe([[0, 0], [0.21, 0], [0.22, 0.012], [0.212, 0.03], [0.18, 0.042], [0.15, 0.06], [0.08, 0.1], [0.045, 0.15], [0.036, 0.2], [0.05, 0.22], [0.072, 0.245], [0.076, 0.262], [0.07, 0.28], [0.048, 0.302], [0.034, 0.325], [0.036, 0.36], [0.075, 0.4], [0.15, 0.45], [0.205, 0.53], [0.226, 0.63], [0.232, 0.74], [0.246, 0.79], [0.25, 0.8], [0.244, 0.806], [0.234, 0.798], [0.218, 0.74], [0.212, 0.63], [0.19, 0.54], [0.12, 0.47], [0, 0.44]], 110), m.gold, null, g);
  for (const y of [0.672, 0.742]) mesh(new THREE.TorusGeometry(0.234, 0.007, 10, 100), m.goldHi, V(0, y, 0), g).rotation.x = Math.PI / 2;
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + 0.157; const e = mesh(new THREE.IcosahedronGeometry(0.023, 0), k % 2 ? m.goldHi : m.emerald, V(Math.sin(a) * 0.236, 0.707, Math.cos(a) * 0.236), g); e.lookAt(0, 0.707, 0); } for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.52; mesh(new THREE.IcosahedronGeometry(0.018, 0), m.emerald, V(Math.sin(a) * 0.077, 0.262, Math.cos(a) * 0.077), g); }
  for (const s of [-1, 1]) mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.225, 0.72, 0), V(s * 0.33, 0.76, 0), V(s * 0.385, 0.67, 0), V(s * 0.345, 0.55, 0), V(s * 0.24, 0.49, 0), V(s * 0.185, 0.505, 0)]), 60, 0.017, 14), m.gold, null, g);
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, pts = [V(Math.sin(a) * 0.09, 0.408, Math.cos(a) * 0.09), V(Math.sin(a) * 0.172, 0.462, Math.cos(a) * 0.172), V(Math.sin(a) * 0.217, 0.56, Math.cos(a) * 0.217)]; mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.011, 8), m.goldHi, null, g); }
  return g;
}
export function crown() {
  const m = materials(), g = new THREE.Group(), R = 0.32;
  mesh(lathe([[R - 0.02, 0], [R + 0.014, 0], [R + 0.02, 0.012], [R + 0.014, 0.026], [R, 0.032], [R + 0.002, 0.118], [R + 0.018, 0.126], [R + 0.022, 0.138], [R + 0.014, 0.15], [R - 0.012, 0.15], [R - 0.02, 0]], 130), m.gold, null, g);
  const leaf = new THREE.Shape(); leaf.moveTo(-0.07, 0); leaf.bezierCurveTo(-0.045, 0.06, -0.034, 0.08, -0.095, 0.115); leaf.bezierCurveTo(-0.1, 0.165, -0.04, 0.165, -0.03, 0.135); leaf.bezierCurveTo(-0.03, 0.19, -0.018, 0.23, 0, 0.27); leaf.bezierCurveTo(0.018, 0.23, 0.03, 0.19, 0.03, 0.135); leaf.bezierCurveTo(0.04, 0.165, 0.1, 0.165, 0.095, 0.115); leaf.bezierCurveTo(0.034, 0.08, 0.045, 0.06, 0.07, 0); const low = new THREE.Shape(); low.moveTo(-0.035, 0); low.quadraticCurveTo(-0.012, 0.06, 0, 0.13); low.quadraticCurveTo(0.012, 0.06, 0.035, 0);
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, big = k % 2 === 0, q = new THREE.Group(); q.rotation.y = a; const l = mesh(bevel(big ? leaf : low, 0.01, 0.007, 3), m.gold, V(0, 0.142, R - 0.006), q); l.rotation.x = 0.13; mesh(new THREE.SphereGeometry(big ? 0.024 : 0.019, 22, 16), m.goldHi, V(0, 0.142 + (big ? 0.278 : 0.142), R + (big ? 0.042 : 0.022)), q); const gem = mesh(big ? new THREE.IcosahedronGeometry(0.031, 0) : new THREE.SphereGeometry(0.017, 20, 14), big ? m.emerald : m.goldHi, V(0, 0.075, R + 0.008), q); gem.scale.z = 0.6; if (big) { mesh(new THREE.TorusGeometry(0.035, 0.005, 8, 32), m.goldHi, V(0, 0.075, R + 0.006), q); mesh(new THREE.OctahedronGeometry(0.018, 0), m.emerald, V(0, 0.255, R + 0.028), q); } g.add(q); }
  const cap = []; for (let i = 0; i <= 18; i++) { const t = i / 18; cap.push([R * 0.95 * Math.cos((t * Math.PI) / 2) ** 0.6, 0.1 + 0.17 * Math.sin((t * Math.PI) / 2)]); } const cg = lathe(cap, 90), p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getZ(i)); const f = 1 + 0.035 * Math.sin(a * 8) * sat(r * 3); p.setXYZ(i, p.getX(i) * f, p.getY(i) + 0.012 * Math.cos(a * 8) * sat(r * 3), p.getZ(i) * f); } cg.computeVertexNormals(); mesh(cg, m.velvet, null, g); return g;
}
export function cushion(w = 0.86) { const m = materials(), g = new THREE.Group(), n = 44, p = [], idx = [], h = 0.11; for (const s of [1, -1]) { const b = p.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1, v = (j / n) * 2 - 1, k = Math.pow((1 - u ** 4) * (1 - v ** 4), 0.42), pinch = 1 - 0.09 * (1 - Math.abs(Math.abs(u) - Math.abs(v))) * 0; const pull = 1 - 0.06 * ((1 - u * u) * (Math.abs(v) ** 6) + (1 - v * v) * (Math.abs(u) ** 6)); p.push(u * w * 0.5 * pull * pinch, h + s * h * k * (1 - 0.32 * Math.exp(-(u * u + v * v) * 5) * (s > 0)), v * w * 0.5 * pull); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = b + j * (n + 1) + i; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } } const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); q.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); q.setIndex(idx); q.computeVertexNormals(); mesh(q, m.velvet, null, g); const e = []; for (let i = 0; i <= 80; i++) { const t = (i / 80) * 4, s = Math.floor(t) % 4, f = (t % 1) * 2 - 1, pl = 1 - 0.06 * (1 - f * f), a = w * 0.5; e.push([V(f * a, h, -a * pl), V(a * pl, h, f * a), V(-f * a, h, a * pl), V(-a * pl, h, -f * a)][s]); } mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(e, true), 260, 0.012, 8, true), m.gold, null, g); for (const a of [-1, 1]) for (const b of [-1, 1]) { mesh(new THREE.SphereGeometry(0.026, 18, 14), m.goldHi, V(a * w * 0.51, h, b * w * 0.51), g); mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.1, 18), m.gold, V(a * w * 0.52, h - 0.065, b * w * 0.52), g); } return g; }
export function helm() {
  const m = materials(), g = new THREE.Group(), pr = [[0.245, 0], [0.262, 0.006], [0.262, 0.02], [0.25, 0.028], [0.256, 0.18], [0.262, 0.34], [0.252, 0.5], [0.226, 0.6], [0.16, 0.672], [0.07, 0.706], [0, 0.712]], b = lathe(pr, 120), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), x = p.getX(i), a = Math.atan2(x, z); p.setZ(i, z * 1.12 + (Math.abs(a) < 0.9 ? 0.05 * Math.cos((a / 0.9) * 1.57) : 0)); } b.computeVertexNormals(); mesh(b, m.steel, null, g);
  const fz = (x, y) => { const R = 0.258; return Math.sqrt(Math.max(0, R * R - x * x)) * 1.12 + 0.05 * Math.cos((Math.min(0.9, Math.asin(Math.min(1, Math.abs(x) / R))) / 0.9) * 1.57); };
  const strip = (pts, w, mat, dz) => mesh(loft(pts.map(([x, y], i) => { const q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)], tx = q[0] - o[0], ty = q[1] - o[1], l = Math.hypot(tx, ty), nx = -ty / l, ny = tx / l, z = fz(x, y) + dz; return [V(x + nx * w, y + ny * w, z - 0.012), V(x + nx * w * 0.8, y + ny * w * 0.8, z + 0.01), V(x - nx * w * 0.8, y - ny * w * 0.8, z + 0.01), V(x - nx * w, y - ny * w, z - 0.012)]; })), mat, null, g);
  const line = (x0, y0, x1, y1) => Array.from({ length: 21 }, (_, i) => [mix(x0, x1, i / 20), mix(y0, y1, i / 20)]);
  strip(line(-0.215, 0.41, 0.215, 0.41), 0.045, m.gold, 0.004); strip(line(0, 0.02, 0, 0.5), 0.032, m.gold, 0.007); for (const s of [-1, 1]) strip(line(s * 0.045, 0.415, s * 0.195, 0.415), 0.0135, m.dark, 0.013);
  for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (let c = 0; c < 4 - (r % 2); c++) { const x = s * (0.066 + c * 0.032 + (r % 2) * 0.016), y = 0.13 + r * 0.045; mesh(new THREE.SphereGeometry(0.0078, 12, 8), m.dark, V(x, y, fz(x, y) + 0.0), g); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (0.05 + i * 0.047); for (const y of [0.378, 0.443]) mesh(new THREE.SphereGeometry(0.0075, 12, 8), m.goldHi, V(x, y, fz(x, y) + 0.016), g); }
  mesh(new THREE.OctahedronGeometry(0.026, 0), m.emerald, V(0, 0.41, fz(0, 0.4) + 0.024), g).scale.z = 0.6;
  // plume
  const pm = new THREE.MeshPhysicalMaterial({ color: "#056221", roughness: 0.8, sheen: 1, sheenColor: new THREE.Color("#4CC468"), sheenRoughness: 0.4 }), R = rng(5); mesh(lathe([[0, 0], [0.026, 0], [0.032, 0.02], [0.02, 0.05], [0.024, 0.07], [0, 0.07]], 28), m.goldHi, V(0, 0.705, -0.02), g); for (let i = 0; i < 230; i++) { const a = (R() - 0.5) * 1.1, l = 0.3 + R() * 0.26, sp = (R() - 0.5) * 0.16; mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.765, -0.02), V(sp * 0.5 + a * 0.05, 0.86 + l * 0.12, -0.06), V(sp + a * 0.16, 0.86, -0.2 - l * 0.1), V(sp * 1.3 + a * 0.26, 0.74 - l * 0.35, -0.28 - l * 0.16)]), 12, 0.0055, 5), pm, null, g); }
  return g;
}
export function brazier(scene, at, s = 1, lit = true) {
  const m = materials(), g = new THREE.Group(); g.position.copy(at); g.scale.setScalar(s); scene.add(g);
  mesh(lathe([[0, 0.4], [0.12, 0.41], [0.24, 0.47], [0.31, 0.56], [0.335, 0.6], [0.345, 0.61], [0.335, 0.625], [0.31, 0.605], [0.2, 0.53], [0, 0.5]], 90), m.iron, null, g); mesh(new THREE.TorusGeometry(0.338, 0.016, 14, 100), m.gold, V(0, 0.612, 0), g).rotation.x = Math.PI / 2; mesh(new THREE.TorusGeometry(0.14, 0.012, 12, 60), m.gold, V(0, 0.42, 0), g).rotation.x = Math.PI / 2;
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + Math.PI / 6, c = Math.cos(a), d = Math.sin(a); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(c * 0.2, 0.46, d * 0.2), V(c * 0.13, 0.3, d * 0.13), V(c * 0.17, 0.12, d * 0.17), V(c * 0.27, 0.015, d * 0.27), V(c * 0.32, 0.03, d * 0.32)]), 40, 0.017, 10), m.iron, null, g); mesh(new THREE.SphereGeometry(0.03, 20, 14), m.goldHi, V(c * 0.32, 0.036, d * 0.32), g); }
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; mesh(new THREE.OctahedronGeometry(0.02, 0), k % 2 ? m.goldHi : m.emerald, V(Math.sin(a) * 0.292, 0.54, Math.cos(a) * 0.292), g); }
  const R = rng(11), coal = new THREE.MeshStandardMaterial({ color: "#120c08", roughness: 1, emissive: "#ff5a10", emissiveIntensity: lit ? 0.85 : 0, flatShading: true }); for (let k = 0; k < 46; k++) { const a = R() * 6.28, r = Math.sqrt(R()) * 0.26; mesh(new THREE.IcosahedronGeometry(0.03 + R() * 0.026, 0), coal, V(Math.cos(a) * r, 0.585 + (0.26 - r) * 0.16, Math.sin(a) * r), g); }
  if (lit) { for (const [x, h, q] of [[-0.14, 0.42, 1], [0.13, 0.46, 2], [0, 0.62, 3]]) flame(scene, at.clone().add(V(x * s, 0.6 * s, 0.06 * s + q * 0.02)), h * s, q + 0.4, q === 3 ? 0.8 : 0); const l = new THREE.PointLight(0xff9a3c, 2.2 * s, 5, 1.7); l.position.copy(at).add(V(0, 0.95 * s, 0.35)); scene.add(l); }
  return g;
}
export function anvil() { const m = materials(), g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(-0.26, 0); s.lineTo(0.26, 0); s.lineTo(0.25, 0.07); s.quadraticCurveTo(0.12, 0.1, 0.115, 0.17); s.quadraticCurveTo(0.12, 0.23, 0.25, 0.25); s.lineTo(0.27, 0.37); s.lineTo(-0.2, 0.37); s.quadraticCurveTo(-0.38, 0.365, -0.5, 0.335); s.quadraticCurveTo(-0.34, 0.27, -0.2, 0.25); s.quadraticCurveTo(-0.12, 0.22, -0.115, 0.17); s.quadraticCurveTo(-0.12, 0.1, -0.25, 0.07); s.closePath(); mesh(bevel(s, 0.2, 0.02, 4), m.iron, V(0, 0.02, -0.1), g); return g; }
export function boulder(R = 0.42, H = 0.3) { const m = materials(), g = new THREE.IcosahedronGeometry(1, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i), n = fbm(v.x * 0.21 + 0.5, v.y * 0.21 + v.z * 0.17 + 0.5, 6, 4), c = 0.72 + 0.6 * n; p.setXYZ(i, v.x * R * c, Math.max(-0.02, v.y * H * c + H * 0.45), v.z * R * c); } g.computeVertexNormals(); return mesh(g, m.rock); }
/** Curved heater shield or cloth: any canvas face, bent like the real thing. */
export function crestShield(face, w = 0.78, h = 0.96) {
  const m = materials(), g = new THREE.Group(), n = 60, geo = new THREE.PlaneGeometry(w, h, n, n), p = geo.attributes.position, z = (x, y) => 0.13 * (1 - (x / (w / 2)) ** 2) + 0.03 * (1 - ((y / h) * 2) ** 2); for (let i = 0; i < p.count; i++) p.setZ(i, z(p.getX(i), p.getY(i))); geo.computeVertexNormals();
  mesh(geo, new THREE.MeshPhysicalMaterial({ map: tex(face.c, true), normalMap: tex(face.n), metalnessMap: tex(face.m), roughnessMap: tex(face.m), metalness: 1, roughness: 1, clearcoat: 0.5, clearcoatRoughness: 0.2, alphaTest: 0.5, side: 2 }), V(0, h / 2, 0), g).castShadow = true;
  const pts = face.outline.map(([u, v]) => { const x = (u - 0.5) * w, y = (0.5 - v) * h; return V(x, y + h / 2, z(x, y)); }); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.1), 420, 0.02, 14, true), m.gold, null, g); for (let i = 0; i < pts.length; i += 7) mesh(new THREE.SphereGeometry(0.0125, 14, 10), m.goldHi, pts[i].clone().add(V(0, 0, 0.019)), g); return g;
}
export function shieldFace(d, vb) {
  const W = 800, H = 984, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"), P = new Path2D("M30 60 C190 84 300 60 400 24 C500 60 610 84 770 60 V470 C770 720 600 880 400 960 C200 880 30 720 30 470 Z"); x.fillStyle = "#024B18"; x.fill(P); x.save(); x.clip(P); x.fillStyle = "#011A08"; x.fillRect(400, 0, 400, 984); x.restore();
  const k = 640 / vb[1], ox = 400 - (vb[0] * k) / 2, oy = 130, cr = new Path2D(d); const hc = document.createElement("canvas"); hc.width = W; hc.height = H; const hx = hc.getContext("2d"); hx.fillStyle = "#000"; hx.fillRect(0, 0, W, H); hx.filter = "blur(5px)"; hx.setTransform(k, 0, 0, k, ox, oy); hx.fillStyle = "#fff"; hx.fill(cr, "evenodd"); const hd = hx.getImageData(0, 0, W, H).data; x.setTransform(k, 0, 0, k, ox, oy); x.fillStyle = "#E7CA56"; x.fill(cr, "evenodd"); x.setTransform(1, 0, 0, 1, 0, 0);
  const mkc = () => { const q = document.createElement("canvas"); q.width = W; q.height = H; return q; }, nC = mkc(), mC = mkc(), nx = nC.getContext("2d"), mx = mC.getContext("2d"), N = nx.createImageData(W, H), Q = mx.createImageData(W, H), hAt = (a, b) => hd[(Math.max(0, Math.min(H - 1, b)) * W + Math.max(0, Math.min(W - 1, a))) * 4] / 255; const cd = x.getImageData(0, 0, W, H).data;
  for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { const j = (b * W + a) * 4, gx = (hAt(a - 1, b) - hAt(a + 1, b)) * 7, gy = (hAt(a, b + 1) - hAt(a, b - 1)) * 7, l = Math.hypot(gx, gy, 1), gold = cd[j] > 150; N.data[j] = (gx / l * 0.5 + 0.5) * 255; N.data[j + 1] = (gy / l * 0.5 + 0.5) * 255; N.data[j + 2] = (1 / l * 0.5 + 0.5) * 255; Q.data[j + 1] = gold ? 70 : 90; Q.data[j + 2] = gold ? 255 : 0; N.data[j + 3] = Q.data[j + 3] = 255; } nx.putImageData(N, 0, 0); mx.putImageData(Q, 0, 0);
  const s = document.createElementNS("http://www.w3.org/2000/svg", "path"); s.setAttribute("d", "M30 60 C190 84 300 60 400 24 C500 60 610 84 770 60 V470 C770 720 600 880 400 960 C200 880 30 720 30 470 Z"); const T = s.getTotalLength(), outline = Array.from({ length: 140 }, (_, i) => { const p = s.getPointAtLength((i / 140) * T); return [p.x / W, p.y / H]; }); return { c, n: nC, m: mC, outline };
}
/** Hanging pennant on a rod. draw(ctx, w, h) paints the cloth. */
export function pennant(draw, w = 0.62, h = 0.98, tip = 0.16, ph = 0.6, { cw = 640, amp = 1, folds = 2 } = {}) {
  const m = materials(), g = new THREE.Group(), chh = Math.round((cw * h) / w), c = document.createElement("canvas"); c.width = cw; c.height = chh; const x = c.getContext("2d"); draw(x, cw, chh); const im = x.getImageData(0, 0, cw, chh); for (let i = 0; i < im.data.length; i += 4) { const px = (i / 4) % cw, py = Math.floor(i / 4 / cw), t = 0.93 + 0.1 * (((px ^ py) & 2) / 2) + (hash(px, py) - 0.5) * 0.1; for (let q = 0; q < 3; q++) im.data[i + q] *= t; } x.putImageData(im, 0, 0);
  const NU = Math.round(45 * folds), NV = 120, p = [], uv = [], idx = []; for (let j = 0; j <= NV; j++) { const s = j / NV, e = 0.25 + 0.75 * s; const xs = [0], zs = [0]; for (let i = 1; i <= NU; i++) { const u = (i - 0.5) / NU, a = amp * e * (0.62 * Math.sin(2 * Math.PI * folds * u + ph + s) + 0.2 * Math.sin(2 * Math.PI * folds * 2.3 * u + ph * 2)); xs.push(xs[i - 1] + (Math.cos(a) * w) / NU); zs.push(zs[i - 1] + (Math.sin(a) * w) / NU); } const tz = zs[NU]; for (let i = 0; i <= NU; i++) { const u = i / NU, len = h - tip + tip * (1 - Math.abs(2 * u - 1)), y = s * len; p.push(xs[i] - xs[NU] / 2, -y, zs[i] - tz * u); uv.push(u, 1 - y / h); if (i < NU && j < NV) { const k = j * (NU + 1) + i; idx.push(k, k + NU + 1, k + 1, k + 1, k + NU + 1, k + NU + 2); } } }
  const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); q.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals(); const t = tex(c, true); mesh(q, new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.86, sheen: 0.18, sheenColor: new THREE.Color("#056221"), sheenRoughness: 0.5, side: 2 }), null, g);
  const E = []; for (let j = 0; j <= NV; j += 4) E.push(V().fromArray(p, j * (NU + 1) * 3)); for (let i = 3; i <= NU; i += 3) E.push(V().fromArray(p, (NV * (NU + 1) + i) * 3)); for (let j = NV - 4; j >= 0; j -= 4) E.push(V().fromArray(p, (j * (NU + 1) + NU) * 3)); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(E), 300, 0.0065, 8), m.gold, null, g); mesh(new THREE.CylinderGeometry(0.018, 0.018, w + 0.16, 28), m.wood, V(0, 0.005, 0), g).rotation.z = Math.PI / 2; for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.034, 28, 20), m.goldHi, V(s * (w / 2 + 0.09), 0.005, 0), g); mesh(new THREE.SphereGeometry(0.022, 20, 14), m.goldHi, E[Math.floor(E.length / 2)].clone().add(V(0, -0.02, 0)), g); return g;
}

/* ── studio ── */
export function stage(w, h, { ssaa = 2, exposure = 1, env = 0.5, alpha = false, bg = 0x050706 } = {}) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(w * ssaa, h * ssaa, false); r.setClearColor(bg, alpha ? 0 : 1); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = exposure; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), e = new THREE.Scene(); e.background = new THREE.Color(0x2c2a24); const card = (cw, ch, x, y, z, c, i) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); o.position.set(x, y, z); o.lookAt(0, 0, 0); e.add(o); }; card(4, 4, -5, 5, 3, "#fff1d6", 9); card(1.4, 7, 6, 1, 2, "#ffdfae", 7); card(9, 4, 0, -4, 5, "#8a6428", 1.8); card(7, 5, 0, 1, 7, "#6b6a5c", 1.1); card(1, 7, -7, 0, 1, "#ffffff", 5); card(6, 1, 0, 3, 8, "#ffffff", 2); scene.environment = new THREE.PMREMGenerator(r).fromScene(e, 0.02).texture; scene.environmentIntensity = env;
  return { scene, out(cam) { r.render(scene, cam); const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(r.domElement, 0, 0, w, h); r.dispose(); r.forceContextLoss(); return c; } };
}
export function camera(fov, aspect, from, to) { const c = new THREE.PerspectiveCamera(fov, aspect, 0.1, 60); c.position.copy(from); c.lookAt(to); return c; }
export function sun(scene, from, to, color, power, size = 2.4) { const l = new THREE.DirectionalLight(color, power); l.position.copy(from); l.target.position.copy(to); l.castShadow = true; l.shadow.mapSize.set(4096, 4096); Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.1, far: 14 }); l.shadow.normalBias = 0.012; l.shadow.bias = -0.0004; l.shadow.radius = 5; scene.add(l, l.target); }
export function spot(scene, from, to, color, power, angle = 0.5) { const l = new THREE.SpotLight(color, power, 0, angle, 0.7, 1.4); l.position.copy(from); l.target.position.copy(to); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0008; l.shadow.normalBias = 0.012; l.shadow.radius = 5; scene.add(l, l.target); }
export class Box extends THREE.ExtrudeGeometry { constructor(w, h, d) { const b = 0.008; super(rect(w - 2 * b, h - 2 * b), { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2 }); this.translate(0, 0, -d / 2 + b); } }
/** Tone the masonry down so what stands in front of it leads. */
export function dim(k) { const m = materials(); for (const n of ["wall", "trim"]) m[n].color.setScalar(k); }
/** A tall fire: many soft tongues, deep orange outside and pale only at the heart, with sparks above. */
export function fire(scene, at, s, glow = true) { const R = rng(21); for (let i = 0; i < 17; i++) { const e = (i / 16) * 2 - 1, h = s * (1.12 - 0.62 * e * e) * (0.72 + R() * 0.42), m = new THREE.SpriteMaterial({ map: flameTex(i * 0.71 + 0.3), color: i % 3 ? "#ff8a36" : "#ffd08a", blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: i % 3 ? 0.42 : 0.5, toneMapped: false }), f = new THREE.Sprite(m); f.scale.set(h * 0.58, h * 1.2, 1); f.position.copy(at).add(V(e * s * 0.36, h * 0.5 - 0.03, 0.05 + R() * 0.12)); scene.add(f); } if (glow) { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.42, toneMapped: false })); g.scale.setScalar(s * 3.4); g.position.copy(at).add(V(0, s * 0.4, 0)); scene.add(g); } for (let i = 0; i < 26; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.0022 + R() * 0.0032, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffb35a", toneMapped: false })); o.position.copy(at).add(V((R() - 0.5) * s * 0.9, s * (0.6 + R() * 0.85), R() * 0.2)); scene.add(o); } }
