import * as THREE from "three";

/* Flag cloth in texture pixels: 2048 wide, 2780 at the sides, 3480 at the tip. */
const W = 2048, SIDE = 2780, TIP = 3480, H = TIP;
const N = W * H;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a + (b - a) * t;
const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ss = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* Brand colours only (DESIGN.md) */
const LOOK = {
  green: {
    ground: "#056221", groundLo: "#024B18", velvet: "#011A08", velvetHi: "#01320F",
    crest: ["#056221", "#097526", "#259F3C", "#4CC468", "#4CC468", "#8AD99A"], edge: ["#8A5E14", "#E7CA56", "#FAEE9A"],
    word1: ["#B07A1C", "#E7CA56", "#FAEE9A"], word2: ["#B7BEB9", "#F5F5F0", "#FFFFFF"], crestMetal: 0.12, word2Metal: 0,
    braid: ["#6D4913", "#D29C27", "#F3DB7A"],
  },
  gold: {
    ground: "#D29C27", groundLo: "#B07A1C", velvet: "#080B09", velvetHi: "#141D17",
    crest: ["#8A5E14", "#D29C27", "#E7CA56", "#FAEE9A"], edge: ["#8A5E14", "#F3DB7A", "#FAEE9A"],
    word1: ["#030504", "#0E1511", "#1B261F"], word2: ["#030504", "#080B09", "#1B261F"], crestMetal: 0.45, word2Metal: 0,
    braid: ["#030504", "#0E1511", "#1B261F"],
  },
};

/* ── noise ── */
const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return mix(mix(hash(xi, yi), hash(xi + 1, yi), u), mix(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v); };

/* ── exact distance transform (Felzenszwalb), distance to the outside ── */
function edt(mask, w, h) {
  const INF = 1e12, f = new Float64Array(Math.max(w, h)), d = new Float32Array(w * h), v = new Int32Array(Math.max(w, h)), z = new Float64Array(Math.max(w, h) + 1);
  const pass = (n, get, set) => {
    for (let i = 0; i < n; i++) f[i] = get(i);
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; set(q, (q - v[k]) ** 2 + f[v[k]]); }
  };
  for (let x = 0; x < w; x++) pass(h, (y) => (mask[y * w + x] > 0.5 ? 1e9 : 0), (y, r) => (d[y * w + x] = r));
  for (let y = 0; y < h; y++) { const o = y * w; pass(w, (x) => d[o + x], (x, r) => (d[o + x] = r)); }
  for (let i = 0; i < w * h; i++) d[i] = Math.sqrt(d[i]);
  return d;
}
function blur(a, w, h, r) {
  const t = new Float32Array(a.length), out = Float32Array.from(a);
  for (let it = 0; it < 2; it++) {
    for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let x = -r; x <= r; x++) s += out[o + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { t[o + x] = s / (2 * r + 1); s += out[o + Math.min(w - 1, x + r + 1)] - out[o + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { out[y * w + x] = s / (2 * r + 1); s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
  }
  return out;
}

/* ── path helpers ── */
function flatten(d, sx, sy, ox, oy) {
  const tok = d.match(/[MLCZ]|-?\d+(?:\.\d+)?/g); let i = 0, cmd = "", x = 0, y = 0, cur = null; const out = []; const num = () => +tok[i++];
  while (i < tok.length) {
    if (/[MLCZ]/.test(tok[i])) cmd = tok[i++];
    if (cmd === "Z") { if (cur) cur.push([...cur[0]]); cur = null; continue; }
    if (cmd === "M") { x = num(); y = num(); cur = [[x * sx + ox, y * sy + oy]]; out.push(cur); cmd = "L"; }
    else if (cmd === "L") { x = num(); y = num(); cur.push([x * sx + ox, y * sy + oy]); }
    else { const [a, b, c, e, f, g] = [num(), num(), num(), num(), num(), num()]; const n = Math.max(3, Math.ceil((Math.hypot(a - x, b - y) + Math.hypot(c - a, e - b) + Math.hypot(f - c, g - e)) * sx / 7)); for (let k = 1; k <= n; k++) { const t = k / n, m = 1 - t; cur.push([(m * m * m * x + 3 * m * m * t * a + 3 * m * t * t * c + t * t * t * f) * sx + ox, (m * m * m * y + 3 * m * m * t * b + 3 * m * t * t * e + t * t * t * g) * sy + oy]); } x = f; y = g; }
  }
  return out;
}

export async function makeTextures(kind, words, files) {
  const L = LOOK[kind];
  const alb = new Float32Array(N * 3), hgt = new Float32Array(N), rough = new Float32Array(N), metal = new Float32Array(N);
  const cv = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
  const maskOf = (draw) => { const c = cv(), x = c.getContext("2d", { willReadFrequently: true }); x.fillStyle = "#fff"; x.strokeStyle = "#fff"; draw(x); const q = x.getImageData(0, 0, W, H).data, m = new Float32Array(N); for (let i = 0; i < N; i++) m[i] = q[i * 4 + 3] / 255; return m; };

  /* 1 · ground: heavy twill with a tone-on-tone blade lattice woven in */
  const g0 = hex(L.groundLo), g1 = hex(L.ground);
  const lattice = maskOf((x) => {
    const s = 232;
    for (let r = -1; r < H / s + 1; r++) for (let c = -1; c < W / s + 1; c++) {
      x.save(); x.translate(c * s + (r & 1 ? s / 2 : 0), r * s * 0.86);
      for (const a of [Math.PI / 4, -Math.PI / 4]) { x.save(); x.rotate(a); x.beginPath(); x.moveTo(0, -72); x.lineTo(9, -46); x.lineTo(7, 30); x.lineTo(24, 36); x.lineTo(24, 43); x.lineTo(5, 43); x.lineTo(5, 68); x.lineTo(-5, 68); x.lineTo(-5, 43); x.lineTo(-24, 43); x.lineTo(-24, 36); x.lineTo(-7, 30); x.lineTo(-9, -46); x.closePath(); x.fill(); x.restore(); }
      x.restore();
    }
  });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, lat = lattice[i];
    const tw = lat > 0.5 ? (x - y) : (x + y); // the motif is woven the other way round, as in real damask
    const rib = 0.5 + 0.5 * Math.sin((tw * Math.PI * 2) / 7.5), th = vnoise(x / 3, y / 60) * 0.5 + vnoise(x / 60, y / 3) * 0.5;
    const blot = vnoise(x / 420, y / 420);
    const t = sat(0.28 + 0.32 * rib + 0.34 * (th - 0.5) + 0.3 * (blot - 0.5) + lat * 0.42);
    for (let k = 0; k < 3; k++) alb[i * 3 + k] = mix(g0[k] * 0.82, g1[k] * 1.04, t);
    hgt[i] = rib * 0.9 + th * 0.8 + lat * 0.7; rough[i] = 0.86 - lat * 0.24; metal[i] = 0;
  }

  /* 2 · velvet shield */
  const sh = new Path2D("M1024 210 C1200 285 1500 318 1772 296 V1130 C1772 1640 1420 1950 1024 2170 C628 1950 276 1640 276 1130 V296 C548 318 848 285 1024 210 Z");
  const shM = maskOf((x) => x.fill(sh)), shD = edt(shM, W, H);
  const v0 = hex(L.velvet), v1 = hex(L.velvetHi);
  for (let y = 190; y < 2190; y++) for (let x = 250; x < 1800; x++) {
    const i = y * W + x, m = shM[i]; if (!m) continue;
    const nap = vnoise(x / 2.2, y / 3.4), sweep = vnoise(x / 190 + y / 500, y / 260), glow = 1 - Math.hypot((x - 1024) / 900, (y - 1000) / 1100);
    const t = sat(0.12 + 0.3 * nap + 0.5 * (sweep - 0.5) + 0.5 * glow);
    for (let k = 0; k < 3; k++) alb[i * 3 + k] = mix(alb[i * 3 + k], mix(v0[k], v1[k], t), m);
    hgt[i] = mix(hgt[i], nap * 1.1 + 3 * ss(0, 26, shD[i]), m); rough[i] = mix(rough[i], 0.95, m); metal[i] = 0;
  }

  /* satin stitch: raised threads that run across each shape and catch light by direction */
  function satin(mask, ramp, { relief = 12, round = 34, metalV = 0, grooves = null, box = [0, 0, W, H], tatami = 0.9 }) {
    const [x0, y0, x1, y1] = box.map(Math.round), w = x1 - x0, h = y1 - y0;
    const m = new Float32Array(w * h), g = grooves && new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { m[y * w + x] = mask[(y + y0) * W + x + x0]; if (g) g[y * w + x] = grooves[(y + y0) * W + x + x0]; }
    const cut = g ? m.map((v, i) => v * (1 - g[i])) : m, d = edt(cut, w, h), sd = blur(d, w, h, 9);
    const rampC = ramp.map(hex), nz = new Float32Array(w * h); for (let i = 0; i < nz.length; i++) nz[i] = rnd();
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, a = cut[i]; if (a <= 0.01) continue;
      let gx = sd[i + 1] - sd[i - 1], gy = sd[i + w] - sd[i - w]; const gl = Math.hypot(gx, gy);
      // wide areas are filled with one slanted stitch, narrow ones with stitches from edge to edge
      const k = sat(gl * 1.1), fx = Math.cos(tatami), fy = Math.sin(tatami), sg = gx * fx + gy * fy < 0 ? -1 : 1;
      gx = mix(fx, (gx / (gl + 1e-5)) * sg, k); gy = mix(fy, (gy / (gl + 1e-5)) * sg, k); const l = Math.hypot(gx, gy) + 1e-5; gx /= l; gy /= l;
      let s = 0, c = 0; for (let q = -15; q <= 15; q++) { const xx = (x + gx * q * 1.5) | 0, yy = (y + gy * q * 1.5) | 0; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; s += nz[yy * w + xx]; c++; }
      const thread = sat(0.5 + (s / c - 0.5) * 4.6);
      const dome = Math.sqrt(1 - (1 - sat(d[i] / round)) ** 2);
      const catchL = Math.abs(gx * 0.52 - gy * 0.85); // threads across the light shine, threads along it fall dark
      const sideLit = k * ((sd[i + 1] - sd[i - 1]) * -0.5 + (sd[i + w] - sd[i - w]) * -0.62); // raised shape, light from top left
      const t = sat(0.2 + 0.4 * thread + 0.42 * catchL * catchL - sideLit * 0.3 + 0.1 * dome - 0.08) * (rampC.length - 1);
      const b = Math.min(rampC.length - 2, t | 0), f = t - b, j = (y + y0) * W + x + x0, cav = mix(0.55, 1, ss(0, 9, d[i])) * mix(0.74, 1, thread);
      for (let q = 0; q < 3; q++) alb[j * 3 + q] = mix(alb[j * 3 + q], mix(rampC[b][q], rampC[b + 1][q], f) * cav, a);
      hgt[j] = mix(hgt[j], 4 + relief * dome + thread * 2.6, a); rough[j] = mix(rough[j], 0.5 - thread * 0.12, a); metal[j] = mix(metal[j], metalV, a);
    }
    return { cut };
  }
  /* rope or cord laid along a line */
  function rope(polys, width, ramp, { twist = 1, relief = 14, metalV = 0.75 } = {}) {
    const C = ramp.map(hex), R = width / 2, bestA = new Map();
    for (const p of polys) {
      let run = 0;
      for (let s = 1; s < p.length; s++) {
        const [ax, ay] = p[s - 1], [bx, by] = p[s], len = Math.hypot(bx - ax, by - ay); if (len < 1e-3) continue;
        const ux = (bx - ax) / len, uy = (by - ay) / len;
        for (let y = Math.max(0, Math.floor(Math.min(ay, by) - R)); y <= Math.min(H - 1, Math.max(ay, by) + R); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - R)); x <= Math.min(W - 1, Math.max(ax, bx) + R); x++) {
          const px = x - ax, py = y - ay, al = Math.max(0, Math.min(len, px * ux + py * uy)), dx = px - ux * al, dy = py - uy * al, dd = Math.hypot(dx, dy); if (dd > R) continue;
          const i = y * W + x, o = bestA.get(i); if (o && o[0] <= dd) continue; bestA.set(i, [dd, run + al, (px * -uy + py * ux) / R]);
        }
        run += len;
      }
    }
    for (const [i, [dd, al, ac]] of bestA) {
      const a = sat((R - dd) * 0.8), prof = Math.sqrt(Math.max(0, 1 - ac * ac)), st = Math.abs(Math.sin(Math.PI * (al / (width * 0.72) + ac * 0.55 * twist))), strand = Math.pow(st, 0.55);
      const t = sat(0.12 + 0.62 * strand * prof + 0.34 * Math.max(0, -ac * 0.4 + 0.2)) * (C.length - 1), b = Math.min(C.length - 2, t | 0), f = t - b;
      for (let q = 0; q < 3; q++) alb[i * 3 + q] = mix(alb[i * 3 + q], mix(C[b][q], C[b + 1][q], f) * mix(0.5, 1, strand), a);
      hgt[i] = mix(hgt[i], 5 + relief * prof * (0.62 + 0.38 * strand), a); rough[i] = mix(rough[i], 0.42, a); metal[i] = mix(metal[i], metalV, a);
    }
  }
  /* soft contact shadow under raised work */
  function press(mask, r, k) { const b = blur(mask, W, H, r); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, s = b[Math.max(0, y - 9) * W + Math.max(0, x - 7)]; const f = 1 - k * sat(s) * (1 - mask[i]); alb[i * 3] *= f; alb[i * 3 + 1] *= f; alb[i * 3 + 2] *= f; } }

  press(maskOf((x) => { x.lineWidth = 40; x.stroke(sh); }), 14, 0.55);

  /* 3 · crest */
  const isG = kind === "green", vb = isG ? [1888, 2688] : [1968, 2664], ch = isG ? 1700 : 1660, k = ch / vb[1], ox = 1024 - (vb[0] * k) / 2 + (isG ? 12 : 0), oy = isG ? 286 : 342;
  const d = files.crest.match(/ d="([^"]+)"/)[1], P2 = new Path2D(d);
  const inCrest = (fn) => maskOf((x) => { x.setTransform(k, 0, 0, k, ox, oy); fn(x); });
  const crestM = inCrest((x) => x.fill(P2, "evenodd"));
  const seams = isG ? files.seams : [];
  const grooves = seams.length ? inCrest((x) => { x.lineCap = "round"; x.lineJoin = "round"; for (const [p, w] of seams) { x.lineWidth = w; x.stroke(new Path2D(p)); } }) : null;
  press(crestM, 16, 0.75);
  satin(crestM, L.crest, { relief: 15, round: 30, metalV: L.crestMetal, grooves, box: [ox - 20, oy - 20, ox + vb[0] * k + 20, oy + ch + 20], tatami: isG ? 1.05 : 0.9 });
  rope(flatten(d, k, k, ox, oy), 12, L.edge, { relief: 15 });
  if (isG) { // the eye: a lit gold bead with a dark slit
    satin(inCrest((x) => x.fill(new Path2D("M548 878 C566 812 632 786 684 764 C668 820 624 868 560 892 Z"))), L.edge, { relief: 12, round: 10, metalV: 0.5, box: [ox + 300 * k, oy + 600 * k, ox + 900 * k, oy + 1100 * k] });
  }

  /* 4 · shield rope and piping */
  const shPoly = (off) => { const q = document.createElementNS("http://www.w3.org/2000/svg", "path"); q.setAttribute("d", "M1024 210 C1200 285 1500 318 1772 296 V1130 C1772 1640 1420 1950 1024 2170 C628 1950 276 1640 276 1130 V296 C548 318 848 285 1024 210 Z"); const T = q.getTotalLength(), n = 700, out = []; for (let i = 0; i <= n; i++) { const p = q.getPointAtLength((i / n) * T); out.push([1024 + (p.x - 1024) * off, 1130 + (p.y - 1130) * off]); } return out; };
  const goldR = ["#6D4913", "#D29C27", "#FAEE9A"];
  rope([shPoly(1)], 38, goldR, { relief: 26 });
  rope([shPoly(0.945)], 9, goldR, { relief: 8 });

  /* 5 · name */
  const text = (t, y, font, sp) => maskOf((x) => { x.font = font; x.textAlign = "center"; x.letterSpacing = `${sp}px`; x.fillText(t, 1024 + sp / 2, y); });
  const w1 = text(words[0], 2350, '700 150px "Saira Semi Condensed"', 62);
  const big = words[1].length > 7 ? 420 : 452;
  const w2 = text(words[1], 2350 + big * 0.86, `800 ${big}px "Saira Extra Condensed"`, 8);
  press(w1, 8, 0.5); press(w2, 12, isG ? 0.6 : 0.3);
  satin(w1, L.word1, { relief: 8, round: 11, metalV: isG ? 0.5 : 0, box: [150, 2200, 1900, 2380], tatami: 0.35 });
  satin(w2, L.word2, { relief: 13, round: 22, metalV: L.word2Metal, box: [150, 2360, 1900, 2760], tatami: 0.35 });

  /* 6 · the Z at the tip, woven in its own colours, never recoloured */
  const zi = files.z, zw = 300, zh = (zw * zi.height) / zi.width, zc = cv(), zx = zc.getContext("2d", { willReadFrequently: true });
  zx.drawImage(zi, 1024 - zw / 2, 2905, zw, zh); const zq = zx.getImageData(0, 0, W, H).data, zm = new Float32Array(N); for (let i = 0; i < N; i++) zm[i] = zq[i * 4 + 3] / 255;
  press(zm, 9, 0.6);
  for (let y = 2890; y < 2920 + zh; y++) for (let x = 850; x < 1200; x++) { const i = y * W + x, a = zm[i]; if (!a) continue; const th = 0.5 + 0.5 * Math.sin((x * 0.5 + y) * 1.5); for (let q = 0; q < 3; q++) alb[i * 3 + q] = mix(alb[i * 3 + q], zq[i * 4 + q] * mix(0.9, 1.08, th), a); hgt[i] = mix(hgt[i], 9 + th * 2, a); rough[i] = mix(rough[i], 0.5, a); metal[i] = mix(metal[i], 0.2, a); }

  /* 7 · woven braid round the edge, a cord inside it */
  const inset = (o) => { const kx = (TIP - SIDE) / (W / 2), n = o * Math.sqrt(1 + kx * kx); return [[o, o * 0.9], [W - o, o * 0.9], [W - o, SIDE + kx * o - n], [1024, TIP - n], [o, SIDE + kx * o - n], [o, o * 0.9]]; };
  const BC = L.braid.map(hex), bw = 92, E = inset(bw / 2 + 4);
  for (let s = 1; s < E.length; s++) {
    const [ax, ay] = E[s - 1], [bx, by] = E[s], len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len, R = bw / 2;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by) - bw)); y < Math.min(H, Math.max(ay, by) + bw); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - bw)); x < Math.min(W, Math.max(ax, bx) + bw); x++) {
      const px = x - ax, py = y - ay, al = px * ux + py * uy, ac = (px * -uy + py * ux) / R; if (Math.abs(ac) > 1 || al < -R * (1 + ac * 0) || al > len + R) continue;
      // mitre: keep only the side of the corner that belongs to this edge
      const next = E[s + 1] || E[1], prev = E[s - 2] || E[E.length - 2];
      const dl = (qx, qy, rx, ry) => Math.abs((x - qx) * -(ry - qy) + (y - qy) * (rx - qx)) / Math.hypot(rx - qx, ry - qy);
      const me = Math.abs(ac * R); if ((al > len - bw * 1.2 && dl(bx, by, next[0], next[1]) < me) || (al < bw * 1.2 && dl(prev[0], prev[1], ax, ay) < me)) if (al > len || al < 0) continue;
      const i = y * W + x, edge = Math.abs(ac);
      const herr = Math.abs(((al / 30 + Math.abs(ac) * 1.15) % 1 + 1) % 1 - 0.5) * 2, rail = ss(0.74, 0.8, edge), bead = Math.abs(Math.sin((al * Math.PI) / 11));
      const fine = 0.5 + 0.5 * Math.sin(al * 1.25 + Math.abs(ac) * 40), mid = 1 - ss(0.03, 0.09, edge);
      const v = rail ? 0.35 + 0.65 * bead : sat(0.16 + 0.68 * ss(0.12, 0.62, herr) + 0.16 * fine - mid * 0.4);
      const t = v * (BC.length - 1), b = Math.min(BC.length - 2, t | 0), f = t - b;
      for (let q = 0; q < 3; q++) alb[i * 3 + q] = mix(BC[b][q], BC[b + 1][q], f) * mix(0.62, 1, v);
      hgt[i] = 6 + 9 * v; rough[i] = isG ? 0.42 : 0.55; metal[i] = isG ? 0.72 : 0.05;
    }
  }
  rope([inset(bw + 34)], 13, isG ? goldR : ["#030504", "#0E1511", "#1B261F"], { relief: 11, metalV: isG ? 0.75 : 0.05 });

  /* pack: colour, tangent-space normal, occlusion/roughness/metalness */
  const soft = blur(hgt, W, H, 10), mk = () => { const c = cv(), x = c.getContext("2d"), im = x.createImageData(W, H); return { c, x, im, q: im.data }; };
  const A = mk(), Nn = mk(), O = mk();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, j = i * 4, xa = x ? i - 1 : i, xb = x < W - 1 ? i + 1 : i, ya = y ? i - W : i, yb = y < H - 1 ? i + W : i;
    const occ = 1 - 0.42 * sat((soft[i] - hgt[i]) / 9);
    for (let q = 0; q < 3; q++) A.q[j + q] = Math.min(255, alb[i * 3 + q] * occ); A.q[j + 3] = 255;
    let nx = (hgt[xa] - hgt[xb]) * 0.34, ny = (hgt[yb] - hgt[ya]) * 0.34; const l = Math.hypot(nx, ny, 1);
    Nn.q[j] = (nx / l * 0.5 + 0.5) * 255; Nn.q[j + 1] = (ny / l * 0.5 + 0.5) * 255; Nn.q[j + 2] = (1 / l * 0.5 + 0.5) * 255; Nn.q[j + 3] = 255;
    O.q[j] = occ * 255; O.q[j + 1] = rough[i] * 255; O.q[j + 2] = metal[i] * 255; O.q[j + 3] = 255;
  }
  for (const m of [A, Nn, O]) m.x.putImageData(m.im, 0, 0);
  return { map: A.c, normal: Nn.c, orm: O.c };
}

/* ── scene ── */
export function render(kind, tex, [outW, outH], ssaa = 2) {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(outW * ssaa, outH * ssaa, false); r.setClearColor(0, 0);
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), aspect = outW / outH;
  const VH = 2.2, VW = VH * aspect, fov = 16, dist = VH / 2 / Math.tan((fov * Math.PI) / 360);
  const cam = new THREE.PerspectiveCamera(fov, aspect, 0.1, 40); cam.position.set(0, -0.86, dist); cam.lookAt(0, -0.86, 0);

  /* studio light: one big softbox top left, a strip on the right, dark room */
  const env = new THREE.Scene(); env.background = new THREE.Color(0x0b0d0c);
  const card = (w, h, x, y, z, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  card(5, 5, -5, 5, 4, "#fff6e6", 7); card(1.6, 7, 6, 1, 3, "#fff8ec", 5); card(8, 3, 0, -6, 4, "#ffe9c4", 0.8); card(9, 4, 0, 3, 8, "#ffffff", 1.1); card(1, 6, -7, 0, -2, "#ffffff", 4);
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(env, 0.03).texture; scene.environmentIntensity = 0.55;
  const key = new THREE.DirectionalLight(0xfff4e2, 3.9); key.position.set(-3.3, 1.5, 2.5); key.target.position.set(0, -0.9, 0); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, { left: -1.1, right: 1.1, top: 1.3, bottom: -1.3, near: 0.5, far: 9 }); key.shadow.normalBias = 0.006; key.shadow.bias = -0.0003; key.shadow.radius = 5;
  scene.add(key, key.target); const fill = new THREE.DirectionalLight(0xfff8ec, 0.4); fill.position.set(3, 0, 3); scene.add(fill);

  const T = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
  const isG = kind === "green";
  const clothMat = new THREE.MeshPhysicalMaterial({ map: T(tex.map, true), normalMap: T(tex.normal), normalScale: new THREE.Vector2(1.15, 1.15), roughnessMap: T(tex.orm), metalnessMap: T(tex.orm), roughness: 1, metalness: 1, sheen: 0.35, sheenRoughness: 0.55, sheenColor: new THREE.Color(isG ? "#259F3C" : "#E7CA56").multiplyScalar(0.35), side: THREE.DoubleSide, vertexColors: true });
  const brass = new THREE.MeshPhysicalMaterial({ color: "#D29C27", metalness: 1, roughness: 0.24, clearcoat: 0.3, clearcoatRoughness: 0.2 });
  const brassD = new THREE.MeshStandardMaterial({ color: "#8A5E14", metalness: 1, roughness: 0.38 });
  const wood = new THREE.MeshPhysicalMaterial({ color: "#1a0f07", roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const threadM = new THREE.MeshStandardMaterial({ color: "#D29C27", metalness: 0.55, roughness: 0.42 });
  const add = (g, m, f) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; f && f(o); scene.add(o); return o; };

  /* cloth: folds come from a tangent angle, so the weave never stretches */
  const NU = 260, NV = 420, CW = 1.06, side = (SIDE / W) * CW, tip = (TIP / W) * CW, top = -0.062, ph = isG ? 0.4 : 2.1;
  const pos = new Float32Array((NU + 1) * (NV + 1) * 3), uv = new Float32Array((NU + 1) * (NV + 1) * 2), col = new Float32Array(pos.length), idx = [];
  const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const row = [];
  for (let j = 0; j <= NV; j++) {
    const s = j / NV, env2 = 0.3 + 0.7 * S(0.02, 0.75, s), xs = [0], zs = [0];
    for (let i = 1; i <= NU; i++) {
      const u = (i - 0.5) / NU, e = 1 + 0.55 * S(0.3, 0.5, Math.abs(u - 0.5));
      const al = env2 * e * (0.66 * Math.sin(2 * Math.PI * 2.5 * u + ph + 0.5 * Math.sin(s * 2.4 + ph)) + 0.24 * Math.sin(2 * Math.PI * 5.2 * u + 1.3 * ph + s * 1.7) + 0.05 * Math.sin(2 * Math.PI * 11 * u + s * 6));
      xs.push(xs[i - 1] + (Math.cos(al) * CW) / NU); zs.push(zs[i - 1] + (Math.sin(al) * CW) / NU);
    }
    const cx = xs[NU] / 2, cz = zs.reduce((a, b) => a + b, 0) / (NU + 1), tilt = zs[NU] - zs[0];
    row.push(xs.map((x, i) => [x - cx, zs[i] - cz - tilt * (i / NU - 0.5)]));
  }
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const u = i / NU, s = j / NV, k = j * (NU + 1) + i, len = side + (tip - side) * (1 - Math.abs(2 * u - 1)), y = s * len;
    const sag = (1 - Math.abs(Math.cos(Math.PI * 4 * u))) * 0.02 * Math.exp(-s * 9), pull = Math.cos(Math.PI * 8 * u) * 0.007 * Math.exp(-s * 7);
    pos[k * 3] = row[j][i][0]; pos[k * 3 + 1] = top - y - sag; pos[k * 3 + 2] = row[j][i][1] + pull + 0.012 * Math.sin(s * 3.1);
    uv[k * 2] = u; uv[k * 2 + 1] = 1 - y / tip;
    const ao = 0.66 + 0.34 * S(-0.04, 0.018, row[j][i][1]) - 0.22 * Math.exp(-s * 34); col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = ao;
    if (i < NU && j < NV) idx.push(k, k + NU + 1, k + 1, k + 1, k + NU + 1, k + NU + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  add(g, clothMat);
  const at = (i, j) => new THREE.Vector3().fromArray(pos, (j * (NU + 1) + i) * 3);

  /* rolled edge */
  const edge = []; for (let j = 0; j <= NV; j += 6) edge.push(at(0, j)); for (let i = 2; i <= NU; i += 4) edge.push(at(i, NV)); for (let j = NV - 6; j >= 0; j -= 6) edge.push(at(NU, j));
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge), 900, 0.0052, 8), isG ? threadM : new THREE.MeshStandardMaterial({ color: "#0E1511", roughness: 0.6 }));

  /* bullion fringe: twisted gold strands along the two lower edges */
  const strand = new THREE.CylinderGeometry(0.0042, 0.0034, 1, 7, 26); { const p = strand.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), rr = Math.hypot(p.getX(i), p.getZ(i)) * (1 + 0.26 * Math.sin(a * 2 + y * 60)); p.setXYZ(i, Math.cos(a) * rr, y - 0.5, Math.sin(a) * rr); } strand.computeVertexNormals(); }
  const nF = 250, fr = new THREE.InstancedMesh(strand, threadM, nF * 2), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler();
  for (let L2 = 0; L2 < 2; L2++) for (let n = 0; n < nF; n++) { const f = ((n + 0.5) / nF) * NU, i = Math.min(NU - 1, f | 0), p = at(i, NV).lerp(at(i + 1, NV), f - i); p.z += L2 ? -0.005 : 0.003; p.y += 0.004; e3.set((rnd() - 0.5) * 0.08, 0, (rnd() - 0.5) * 0.1); q4.setFromEuler(e3); m4.compose(p, q4, new THREE.Vector3(1, 0.074 + rnd() * 0.007, 1)); fr.setMatrixAt(L2 * nF + n, m4); fr.setColorAt(L2 * nF + n, new THREE.Color().setScalar(0.72 + rnd() * 0.42)); }
  fr.castShadow = fr.receiveShadow = true; scene.add(fr);

  /* pole, collars and blade finials */
  const RR = 0.021, half = 0.575;
  add(new THREE.CylinderGeometry(RR, RR, half * 2, 48), wood, (o) => { o.rotation.z = Math.PI / 2; });
  const lathe = (pts, m, x, dir) => add(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 48), m, (o) => { o.rotation.z = dir > 0 ? -Math.PI / 2 : Math.PI / 2; o.position.x = x; });
  for (const dr of [-1, 1]) {
    lathe([[0.0, -0.03], [0.026, -0.03], [0.03, -0.024], [0.026, -0.018], [0.0265, 0], [0.036, 0.008], [0.038, 0.016], [0.034, 0.024], [0.022, 0.03], [0.018, 0.04], [0.026, 0.05], [0.0335, 0.066], [0.031, 0.084], [0.022, 0.108], [0.011, 0.134], [0.0, 0.158]], brass, dr * half, dr);
    lathe([[0.0225, -0.012], [0.0275, -0.008], [0.0275, 0.008], [0.0225, 0.012]], brass, dr * (half - 0.07), dr);
  }

  /* hanging loops of the same cloth, each with a brass stud */
  const loopM = new THREE.MeshPhysicalMaterial({ map: (() => { const t = T(tex.map, true); t.repeat.set(0.09, 0.05); t.offset.set(0.16, 0.18); return t; })(), normalMap: (() => { const t = T(tex.normal); t.repeat.set(0.09, 0.05); t.offset.set(0.16, 0.18); return t; })(), roughness: 0.85, side: 2 });
  for (let n = 0; n < 5; n++) {
    const u = 0.045 + (n * 0.91) / 4, c = at(Math.round(u * NU), 0), w = 0.088, Rl = RR + 0.006, pts = [];
    for (let a = 0; a <= 26; a++) { const t = -0.35 + (a / 26) * (Math.PI + 0.7); pts.push([Math.sin(t + Math.PI / 2) * Rl, Math.cos(t + Math.PI / 2) * -Rl]); }
    // front drop, over the pole, back drop
    const prof = [[c.z + 0.011, -0.118], [Rl + 0.0035, -0.05], [Rl + 0.001, -0.012]]; for (let a = 0; a <= 22; a++) { const t = (a / 22) * Math.PI; prof.push([Math.cos(t) * Rl, Math.sin(t) * Rl]); } prof.push([-Rl, -0.03], [-0.012, -0.09]);
    const vp = [], vu = [], vi = [], nx = 8; prof.forEach(([z, y], a) => { for (let b = 0; b <= nx; b++) { const f = b / nx - 0.5; vp.push(c.x + f * w * (1 - 0.06 * Math.exp(-((y - 0) ** 2) * 900)), y, z + 0.0025 * Math.cos(f * Math.PI)); vu.push(b / nx, a / prof.length); if (a && b) { const o = a * (nx + 1) + b; vi.push(o - nx - 2, o - nx - 1, o - 1, o - 1, o - nx - 1, o); } } });
    const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(vp, 3)); lg.setAttribute("uv", new THREE.Float32BufferAttribute(vu, 2)); lg.setIndex(vi); lg.computeVertexNormals(); add(lg, loopM);
    for (const sd of [-1, 1]) add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(prof.slice(0, 20).map(([z, y]) => new THREE.Vector3(c.x + (sd * w) / 2, y, z + 0.001))), 60, 0.0032, 8), isG ? threadM : new THREE.MeshStandardMaterial({ color: "#0E1511", roughness: 0.6 }));
    add(new THREE.SphereGeometry(0.0125, 32, 20), brass, (o) => { o.scale.z = 0.55; o.position.set(c.x, -0.093, c.z + 0.024); });
  }

  /* three-strand rope */
  const ropeAlong = (curve, turns, rad) => { for (let k = 0; k < 3; k++) { const n = turns * 14, P = [], fr2 = curve.computeFrenetFrames(n); for (let i = 0; i <= n; i++) { const a = (i / 14) * Math.PI * 2 + (k * Math.PI * 2) / 3, p = curve.getPointAt(i / n); p.addScaledVector(fr2.normals[i], Math.cos(a) * rad * 0.62).addScaledVector(fr2.binormals[i], Math.sin(a) * rad * 0.62); P.push(p); } add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), n * 2, rad * 0.62, 7), threadM); } };
  const hook = new THREE.Vector3(0, 0.186, 0);
  for (const dr of [-1, 1]) ropeAlong(new THREE.QuadraticBezierCurve3(new THREE.Vector3(dr * (half - 0.035), 0.024, 0), new THREE.Vector3(dr * 0.28, 0.092, 0.004), hook.clone().add(new THREE.Vector3(dr * 0.012, -0.004, 0))), 34, 0.0066);
  for (const dr of [-1, 1]) for (const o of [-0.007, 0.007]) add(new THREE.TorusGeometry(RR + 0.005, 0.006, 10, 40), threadM, (m) => { m.rotation.y = Math.PI / 2; m.position.x = dr * (half - 0.035) + o; });
  add(new THREE.TorusGeometry(0.019, 0.0048, 14, 48), brass, (o) => o.position.copy(hook).add(new THREE.Vector3(0, 0.014, 0)));
  /* tassels at both ends of the pole */
  for (const dr of [-1, 1]) {
    const x = dr * (half - 0.035), y0 = -0.03, len = 0.2, end = new THREE.Vector3(x + dr * 0.004, y0 - len, 0.03);
    ropeAlong(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, y0 + 0.01, 0.022), new THREE.Vector3(x, y0 - len * 0.5, 0.036), end), 16, 0.005);
    const head = add(new THREE.LatheGeometry([[0, 0.012], [0.009, 0.01], [0.016, 0], [0.0175, -0.012], [0.013, -0.022], [0.0105, -0.026], [0.0145, -0.031], [0.0145, -0.036], [0.011, -0.04]].map(([a, b]) => new THREE.Vector2(a, b)), 32), brassD); head.position.copy(end);
    const nT = 150, ts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0013, 0.001, 1, 5).translate(0, -0.5, 0), threadM, nT);
    for (let n = 0; n < nT; n++) { const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * 0.0125; e3.set(Math.sin(a) * rr * 7, 0, Math.cos(a) * rr * 7); q4.setFromEuler(e3); m4.compose(end.clone().add(new THREE.Vector3(Math.cos(a) * rr, -0.034, Math.sin(a) * rr)), q4, new THREE.Vector3(1, 0.115 + rnd() * 0.012, 1)); ts.setMatrixAt(n, m4); ts.setColorAt(n, new THREE.Color().setScalar(0.65 + rnd() * 0.5)); }
    ts.castShadow = ts.receiveShadow = true; scene.add(ts);
  }

  r.render(scene, cam);
  const half2 = document.createElement("canvas"); half2.width = outW; half2.height = outH; const x = half2.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(r.domElement, 0, 0, outW, outH);
  return half2;
}
