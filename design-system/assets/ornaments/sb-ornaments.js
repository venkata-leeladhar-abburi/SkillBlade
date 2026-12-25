/* Skillblade ornament library.
   One source for every ornament: faceted gold lit from the top left (like the Z),
   glossy enamel, cut gems, four-point glints, blade wings, laurels, frames and plates.
   Each function returns an SVG string. In the page: SBOrn.mount() fills [data-orn] elements.
   In Poster Studio: SBOrn.image(svg) gives an Image to draw on the canvas. */
(function (root) {
  'use strict';
  let UID = 0;
  const uid = () => 'sbo' + (++UID).toString(36);
  const r2 = (n) => Math.round(n * 100) / 100;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

  const METALS = {
    gold: ['#3A2507', '#6D4913', '#9A6A16', '#C8902C', '#E2B54A', '#F1D27A', '#FAE9A8', '#FFF8DC'],
    steel: ['#1C2220', '#3E4642', '#646D68', '#8E9691', '#B7BEB9', '#D7DCD9', '#EEF1EF', '#FFFFFF'],
    green: ['#010F05', '#01320F', '#024B18', '#056221', '#097526', '#259F3C', '#4CC468', '#9BE3AA'],
    ink: ['#000000', '#050706', '#0B0F0D', '#141A17', '#222A26', '#353E39', '#56605A', '#88918C']
  };
  const tone = (metal, t) => {
    const c = METALS[metal] || METALS.gold; t = Math.max(0, Math.min(1, t));
    const x = t * (c.length - 1), i = Math.min(c.length - 2, Math.floor(x)), f = x - i, a = rgb(c[i]), b = rgb(c[i + 1]);
    return 'rgb(' + a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(',') + ')';
  };
  const LT = (() => { const x = -0.42, y = -0.91, n = Math.hypot(x, y); return [x / n, y / n]; })();   /* towards the light */
  const facing = (nx, ny) => nx * LT[0] + ny * LT[1];
  const lit = (nx, ny, k = 1.15, base = 0.5) => Math.max(0, Math.min(1, base + 0.5 * k * facing(nx, ny)));

  /* geometry */
  const area = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  const normals = (P) => { const s = Math.sign(area(P)) || 1; return P.map((p, i) => { const q = P[(i + 1) % P.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [dy / l * s, -dx / l * s]; }); };
  const offset = (P, d) => {
    const N = normals(P), n = P.length, Ls = P.map((p, i) => [[p[0] + N[i][0] * d, p[1] + N[i][1] * d], [-N[i][1], N[i][0]]]);
    return P.map((_, i) => {
      const [p1, u1] = Ls[(i - 1 + n) % n], [p2, u2] = Ls[i];
      const det = u1[0] * -u2[1] - -u2[0] * u1[1];
      if (Math.abs(det) < 1e-9) return p2.slice();
      const bx = p2[0] - p1[0], by = p2[1] - p1[1], t = (bx * -u2[1] - -u2[0] * by) / det;
      return [p1[0] + u1[0] * t, p1[1] + u1[1] * t];
    });
  };
  const bbox = (P) => { const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; };
  const pts = (P) => P.map((p) => r2(p[0]) + ',' + r2(p[1])).join(' ');
  const poly = (P, fill, op) => `<polygon points="${pts(P)}" fill="${fill}" stroke="${fill}" stroke-width=".4" stroke-linejoin="round"${op != null ? ` opacity="${op}"` : ''}/>`;
  const mirrorX = (P, cx) => P.map((p) => [2 * cx - p[0], p[1]]).reverse();
  const mirrorY = (P, cy) => P.map((p) => [p[0], 2 * cy - p[1]]).reverse();
  const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const regular = (cx, cy, r, n, a0 = -Math.PI / 2, rx = r) => Array.from({ length: n }, (_, i) => { const a = a0 + i * 2 * Math.PI / n; return [cx + rx * Math.cos(a), cy + r * Math.sin(a)]; });
  const notched = (x, y, w, h, n) => [[x + n, y], [x + w, y], [x + w, y + h - n], [x + w - n, y + h], [x, y + h], [x, y + n]];

  /* faceted bevel: bands from the outer edge inwards. dir 1 = faces out, -1 = faces in, 0 = flat lip (t sets its tone) */
  const bevel = (P, bands, metal = 'gold') => {
    let out = '', d0 = 0, cur = P; const N = normals(P);
    for (const b of bands) {
      const nxt = offset(P, -(d0 + b.w)), m = b.metal || metal;
      for (let i = 0; i < P.length; i++) {
        const j = (i + 1) % P.length, n = N[i];
        const t = b.dir === 0 ? (b.t != null ? b.t : 0.62) + 0.1 * facing(n[0], n[1]) : lit(n[0] * b.dir, n[1] * b.dir, b.k || 1.15, b.base != null ? b.base : 0.5);
        out += poly([cur[i], cur[j], nxt[j], nxt[i]], tone(m, t));
      }
      cur = nxt; d0 += b.w;
    }
    return { svg: out, inner: cur };
  };
  /* bright hairline on the edges that face the light, dark hairline on the rest */
  const rim = (P, metal = 'gold', wl = 0.9) => {
    const N = normals(P); let s = '';
    P.forEach((p, i) => { const q = P[(i + 1) % P.length], f = facing(N[i][0], N[i][1]); if (f > 0.25) s += `<line x1="${r2(p[0])}" y1="${r2(p[1])}" x2="${r2(q[0])}" y2="${r2(q[1])}" stroke="${tone(metal, 1)}" stroke-width="${wl}" stroke-opacity="${r2(Math.min(0.9, f))}" stroke-linecap="round"/>`; });
    return s + `<polygon points="${pts(P)}" fill="none" stroke="#1A1003" stroke-opacity=".45" stroke-width=".7" stroke-linejoin="round"/>`;
  };
  const ENAMEL = {
    green: ['#33B454', '#0B6A27', '#023A13', '#010F05'], dark: ['#2A3630', '#131B17', '#080C0A', '#020302'],
    gold: ['#FFF4C2', '#E8C25C', '#B07A1C', '#5E3E0E'], steel: ['#F4F6F5', '#BCC3BF', '#6E7772', '#2E3532'],
    ink: ['#3A433E', '#151B18', '#070908', '#000000'], pearl: ['#FFFFFF', '#F6F5EF', '#E7E5DB', '#CFCBBE'], ember: ['#F3A27C', '#C24A26', '#6E1F0C', '#260904']
  };
  const enamel = (P, kind = 'green', gloss = 0.42) => {
    const id = uid(), C = ENAMEL[kind] || ENAMEL.green, b = bbox(P);
    return `<defs><radialGradient id="${id}e" cx="${r2(b.x + b.w * 0.5)}" cy="${r2(b.y + b.h * 0.16)}" r="${r2(Math.max(b.w, b.h) * 0.92)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C[0]}"/><stop offset=".36" stop-color="${C[1]}"/><stop offset=".74" stop-color="${C[2]}"/><stop offset="1" stop-color="${C[3]}"/></radialGradient>` +
      `<linearGradient id="${id}g" x1="0" y1="${r2(b.y)}" x2="0" y2="${r2(b.y + b.h * 0.55)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="${gloss}"/><stop offset=".55" stop-color="#fff" stop-opacity="${r2(gloss * 0.12)}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<clipPath id="${id}c"><polygon points="${pts(P)}"/></clipPath></defs>` +
      `<polygon points="${pts(P)}" fill="url(#${id}e)"/>` +
      (gloss ? `<g clip-path="url(#${id}c)"><ellipse cx="${r2(b.x + b.w / 2)}" cy="${r2(b.y - b.h * 0.05)}" rx="${r2(b.w * 0.78)}" ry="${r2(b.h * 0.42)}" fill="url(#${id}g)"/></g>` : '');
  };
  /* cut gem: a rhombus split into four lit facets plus a small table */
  const gem = (cx, cy, w, h, metal = 'green', bezel = true) => {
    let s = '';
    if (bezel) { const B = [[cx, cy - h / 2 - 3.2], [cx + w / 2 + 2.6, cy], [cx, cy + h / 2 + 3.2], [cx - w / 2 - 2.6, cy]]; s += bevel(B, [{ w: 1.8, dir: 1 }, { w: 1.4, dir: -1 }], 'gold').svg; }
    const T = [cx, cy - h / 2], R = [cx + w / 2, cy], Bt = [cx, cy + h / 2], Lf = [cx - w / 2, cy], C = [cx - w * 0.06, cy - h * 0.08];
    [[T, R], [R, Bt], [Bt, Lf], [Lf, T]].forEach(([a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); s += poly([a, b, C], tone(metal, lit(dy / l, -dx / l, 1.25, 0.52))); });
    const k = 0.26; s += poly([[C[0], C[1] - h * k / 2], [C[0] + w * k / 2, C[1]], [C[0], C[1] + h * k / 2], [C[0] - w * k / 2, C[1]]], tone(metal, 0.9), 0.85);
    return s;
  };
  /* four-point glint with eight lit facets and an optional soft glow */
  const star = (cx, cy, r, metal = 'gold', glow = 0, waist = 0.15, gr = r * 2.3) => {
    let s = '';
    if (glow) { const id = uid(); s += `<defs><radialGradient id="${id}"><stop offset="0" stop-color="#FFF6C8" stop-opacity="${glow}"/><stop offset=".35" stop-color="#E7CA56" stop-opacity="${r2(glow * 0.35)}"/><stop offset="1" stop-color="#E7CA56" stop-opacity="0"/></radialGradient></defs><circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(gr)}" fill="url(#${id})"/>`; }
    const tips = [[0, -r], [r, 0], [0, r], [-r, 0]].map(([x, y]) => [cx + x, cy + y]);
    const w = r * waist, ws = [[w, -w], [w, w], [-w, w], [-w, -w]].map(([x, y]) => [cx + x, cy + y]);
    for (let i = 0; i < 4; i++) {
      const a = tips[i], b = ws[i], c = tips[(i + 1) % 4];
      [[a, b], [b, c]].forEach(([p, q]) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); s += poly([p, q, [cx, cy]], tone(metal, lit(dy / l, -dx / l, 1.3, 0.62))); });
    }
    return s;
  };
  /* tapered ribbon along a centre line, shaded per segment */
  const ribbon = (C, w0, w1, metal = 'gold', k = 1.2) => {
    let s = ''; const n = C.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const p = C[Math.max(0, i - 1)], q = C[Math.min(n - 1, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, w = (w0 + (w1 - w0) * i / (n - 1)) / 2;
      L.push([C[i][0] + nx * w, C[i][1] + ny * w, nx, ny]); R.push([C[i][0] - nx * w, C[i][1] - ny * w]);
    }
    for (let i = 0; i < n - 1; i++) {
      const nx = L[i][2], ny = L[i][3];
      s += poly([C[i], C[i + 1], L[i + 1], L[i]], tone(metal, lit(nx, ny, k, 0.55)));
      s += poly([C[i], R[i], R[i + 1], C[i + 1]], tone(metal, lit(-nx, -ny, k, 0.55)));
    }
    return s;
  };
  /* blade: a long kite with a central ridge, two lit halves */
  const blade = (bx, by, ang, len, hw, metal = 'gold', shoulder = 0.22) => {
    const P = (x, y) => { const [rx, ry] = rot(x, y, ang); return [bx + rx, by + ry]; };
    const top = [P(0, -hw * 0.8), P(len * shoulder, -hw), P(len, 0)], bot = [P(0, hw * 0.8), P(len * shoulder, hw), P(len, 0)];
    const base = P(0, 0), tip = P(len, 0);
    const up = rot(0, -1, ang), dn = rot(0, 1, ang);
    return poly([top[0], top[1], tip, base], tone(metal, lit(up[0], up[1], 1.25, 0.56))) + poly([base, tip, bot[1], bot[0]], tone(metal, lit(dn[0], dn[1], 1.25, 0.56))) +
      `<line x1="${r2(base[0])}" y1="${r2(base[1])}" x2="${r2(tip[0])}" y2="${r2(tip[1])}" stroke="${tone(metal, 0.98)}" stroke-width=".6" stroke-opacity=".7"/>`;
  };
  const spiral = (cx, cy, r0, a0, turns, dirn = 1, n = 40) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), a = a0 + dirn * t * turns * 2 * Math.PI, r = r0 * Math.pow(0.18, t); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  const cub = (K, t) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * K[0][k] + 3 * u * u * t * K[1][k] + 3 * u * t * t * K[2][k] + t * t * t * K[3][k]); };
  const cubD = (K, t) => { const u = 1 - t; return [0, 1].map((k) => 3 * u * u * (K[1][k] - K[0][k]) + 6 * u * t * (K[2][k] - K[1][k]) + 3 * t * t * (K[3][k] - K[2][k])); };
  /* a filigree scroll: a cubic sweep that ends in a curl, tangent-continuous */
  const scroll = (K, r0, dirn = 1, turns = 1.15, n = 26) => {
    const P = Array.from({ length: n }, (_, i) => cub(K, i / (n - 1))), d = cubD(K, 1), l = Math.hypot(d[0], d[1]), T = [d[0] / l, d[1] / l];
    const rad = dirn > 0 ? [T[1], -T[0]] : [-T[1], T[0]], c = [P[n - 1][0] - r0 * rad[0], P[n - 1][1] - r0 * rad[1]], a0 = Math.atan2(rad[1], rad[0]);
    return P.concat(spiral(c[0], c[1], r0, a0, turns, dirn, 30).slice(1));
  };
  const bead = (cx, cy, r, metal = 'gold') => { const id = uid(); return `<defs><radialGradient id="${id}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${tone(metal, 1)}"/><stop offset=".45" stop-color="${tone(metal, 0.62)}"/><stop offset="1" stop-color="${tone(metal, 0.12)}"/></radialGradient></defs><circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(r)}" fill="url(#${id})"/>`; };
  const wrap = (vb, body, attrs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" ${attrs}>${body}</svg>`;

  /* ───── ornaments ───── */

  /* hex medallion: faceted rim, jewel set at the top, glossy enamel field */
  const hexMedal = (o = {}) => {
    const { enamel: en = 'green', metal = 'gold', jewel = true, inner = true } = o;
    const H = regular(100, 112, 100, 6);
    const b = bevel(H, [{ w: 7, dir: 1 }, { w: 2.4, dir: 0, t: 0.86 }, { w: 5, dir: -1 }, { w: 1.6, dir: 0, t: 0.04 }], metal);
    let s = enamel(b.inner, en) + b.svg + rim(H, metal);
    if (inner) s += `<polygon points="${pts(offset(b.inner, -7))}" fill="none" stroke="${tone(metal, 0.78)}" stroke-opacity=".38" stroke-width="1"/>`;
    if (jewel) s += gem(100, 15, 12, 17, en === 'gold' ? 'green' : en === 'steel' ? 'steel' : 'green') + gem(100, 209, 9, 12, 'gold', false);
    return wrap('0 0 200 224', s);
  };

  /* laurel: two branches of two-tone gold leaves, berries, a gem at the knot */
  const laurel = (o = {}) => {
    const { metal = 'gold', gemMetal = 'green', leaves = 9 } = o;
    const K = [[112, 214], [34, 212], [6, 118], [62, 34]];
    const B = (t) => cub(K, t), D = (t) => { const d = cubD(K, t), l = Math.hypot(d[0], d[1]); return [d[0] / l, d[1] / l]; };
    const leaf = (base, ax, L, w) => {
      const pr = [-ax[1], ax[0]], A = [], Bh = [], M = [];
      for (let i = 0; i <= 12; i++) { const s = i / 12, wp = w * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.8)), 0.85), p = [base[0] + ax[0] * L * s, base[1] + ax[1] * L * s]; M.push(p); A.push([p[0] + pr[0] * wp, p[1] + pr[1] * wp]); Bh.push([p[0] - pr[0] * wp, p[1] - pr[1] * wp]); }
      const hA = A.concat(M.slice().reverse()), hB = M.concat(Bh.slice().reverse());
      return poly(hA, tone(metal, lit(pr[0], pr[1], 1.3, 0.56))) + poly(hB, tone(metal, lit(-pr[0], -pr[1], 1.3, 0.56))) +
        `<polyline points="${pts(M)}" fill="none" stroke="${tone(metal, 0.12)}" stroke-width=".7" stroke-opacity=".55"/>`;
    };
    const side = (flip) => {
      const F = (p) => (flip ? [240 - p[0], p[1]] : p), Fd = (d) => (flip ? [-d[0], d[1]] : d);
      let s = ''; const C = Array.from({ length: 34 }, (_, i) => F(B(0.02 + i * 0.97 / 33)));
      s += ribbon(C, 5, 1.4, metal);
      for (let k = 0; k < leaves; k++) {
        const t = 0.1 + k * (0.86 / leaves), p = F(B(t)), d = Fd(D(t)), out = flip ? [-d[1], d[0]] : [d[1], -d[0]];
        const L = 31 - k * 1.25, aO = Math.atan2(d[1], d[0]) + (flip ? 1 : -1) * 0.72, aI = Math.atan2(d[1], d[0]) - (flip ? 1 : -1) * 0.5;
        const pI = F(B(t + 0.045));
        s += leaf([pI[0] - out[0] * 1.5, pI[1] - out[1] * 1.5], [Math.cos(aI), Math.sin(aI)], L * 0.78, L * 0.27);
        s += leaf([p[0] + out[0] * 1.5, p[1] + out[1] * 1.5], [Math.cos(aO), Math.sin(aO)], L, L * 0.3);
        if (k % 2 === 1 && k < leaves - 1) { const q = F(B(t + 0.02)); s += bead(q[0] + out[0] * 13, q[1] + out[1] * 13, 2.6, metal); }
      }
      const tp = F(B(1)); s += star(tp[0], tp[1] - 6, 8, metal, 0.5);
      return s;
    };
    return wrap('0 0 240 240', side(false) + side(true) + gem(120, 218, 16, 22, gemMetal));
  };

  /* blade wings: a cut gem in a ring, flanked by fanned blades and filigree scrolls (both sides lit from the same light) */
  const wings = (o = {}) => {
    const { metal = 'gold', gemMetal = 'green', w = 480 } = o;
    const cx = 240, cy = 75;
    const side = (sg) => {
      const X = (x) => cx + sg * (x - cx), M = (P) => P.map(([x, y]) => [X(x), y]), A = (ang) => (sg > 0 ? ang : Math.PI - ang);
      let s = '';
      s += blade(X(270), 66, A(-0.3), 150, 7.4, metal);
      s += blade(X(270), 84, A(0.3), 128, 6.6, metal);
      s += blade(X(272), 75, A(0), 200, 11, metal);
      s += ribbon(M(scroll([[268, 50], [292, 18], [338, 14], [356, 40]], 9, 1)), 8.4, 1.6, metal);
      s += ribbon(M(scroll([[268, 100], [292, 132], [332, 136], [346, 114]], 8, -1)), 7.6, 1.6, metal);
      s += bead(X(361), 47, 3.2, metal) + bead(X(350), 108, 2.8, metal) + gem(X(300), 75, 10, 13, 'gold', false);
      return s;
    };
    const R = regular(cx, cy, 40, 48), ring = bevel(R, [{ w: 4, dir: 1 }, { w: 1.4, dir: 0, t: 0.9 }, { w: 3, dir: -1 }, { w: 0.9, dir: 0, t: 0.04 }], metal);
    return wrap('0 0 480 150', side(-1) + side(1) + enamel(ring.inner, 'dark', 0.22) + ring.svg + rim(R, metal, 0.8) + gem(cx, cy, 34, 50, gemMetal) + star(cx - 11, cy - 17, 6, 'gold', 0.7), `width="${w}"`);
  };

  /* divider: a lit four-point star, small gems and tapering rules */
  const divider = (o = {}) => {
    const { metal = 'gold', w = 640 } = o;
    const id = uid(), cx = 320, cy = 28;
    let s = `<defs><linearGradient id="${id}r" x1="0" x2="1"><stop offset="0" stop-color="${tone(metal, 0.9)}"/><stop offset=".55" stop-color="${tone(metal, 0.55)}"/><stop offset="1" stop-color="${tone(metal, 0.45)}" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="${id}l" x1="1" x2="0"><stop offset="0" stop-color="${tone(metal, 0.9)}"/><stop offset=".55" stop-color="${tone(metal, 0.55)}"/><stop offset="1" stop-color="${tone(metal, 0.45)}" stop-opacity="0"/></linearGradient></defs>`;
    s += `<polygon points="${cx + 84},${cy - 2.2} ${cx + 312},${cy} ${cx + 84},${cy + 2.2}" fill="url(#${id}r)"/><polygon points="${cx - 84},${cy - 2.2} ${cx - 312},${cy} ${cx - 84},${cy + 2.2}" fill="url(#${id}l)"/>`;
    s += `<polygon points="${cx + 60},${cy - 7} ${cx + 200},${cy - 7.4} ${cx + 60},${cy - 6.4}" fill="url(#${id}r)" opacity=".55"/><polygon points="${cx - 60},${cy - 7} ${cx - 200},${cy - 7.4} ${cx - 60},${cy - 6.4}" fill="url(#${id}l)" opacity=".55"/>`;
    s += `<polygon points="${cx + 60},${cy + 7} ${cx + 200},${cy + 7.4} ${cx + 60},${cy + 6.4}" fill="url(#${id}r)" opacity=".55"/><polygon points="${cx - 60},${cy + 7} ${cx - 200},${cy + 7.4} ${cx - 60},${cy + 6.4}" fill="url(#${id}l)" opacity=".55"/>`;
    s += gem(cx + 46, cy, 9, 13, metal, false) + gem(cx - 46, cy, 9, 13, metal, false) + gem(cx + 72, cy, 6, 9, metal, false) + gem(cx - 72, cy, 6, 9, metal, false);
    s += star(cx, cy, 25, metal, 0.6, 0.15, 27.5);
    return wrap('0 0 640 56', s, `width="${w}"`);
  };

  /* lineup plate: faceted chevron with a gold number block; text is laid on top by the caller */
  const plate = (o = {}) => {
    const { w = 400, h = 72, side = 'right', metal = 'gold', field = 'green', tab = true } = o;
    const c = h / 2, P = side === 'right'
      ? [[14, 0], [w - c * 0.9, 0], [w, c], [w - c * 0.9, h], [14, h], [0, h - 14], [0, 14]]
      : [[c * 0.9, 0], [w - 14, 0], [w, 14], [w, h - 14], [w - 14, h], [c * 0.9, h], [0, c]];
    const b = bevel(P, [{ w: 3.2, dir: 1 }, { w: 1, dir: 0, t: 0.88 }, { w: 2.2, dir: -1 }, { w: 1, dir: 0, t: 0.04 }], metal);
    let s = enamel(b.inner, field, 0.3) + b.svg + rim(P, metal, 0.7);
    if (tab) {
      const tw = h * 1.05, x0 = side === 'right' ? 10 : w - 10 - tw, T = [[x0 + 10, 8], [x0 + tw, 8], [x0 + tw - 10, h - 8], [x0, h - 8]];
      const tb = bevel(T, [{ w: 2.6, dir: 1 }, { w: 1.6, dir: -1 }], 'gold');
      s += enamel(tb.inner, 'gold', 0.5) + tb.svg;
    }
    return wrap(`0 0 ${w} ${h}`, s, `width="${w}" height="${h}"`);
  };

  /* ribbon banner: faceted plate with folded tails */
  const banner = (o = {}) => {
    const { w = 800, h = 150, metal = 'gold', field = 'pearl', tail = 60 } = o;
    const t = tail, x0 = t, x1 = w - t, n = 22;
    const tailL = [[0, h * 0.22], [x0 + 18, h * 0.22], [x0 + 18, h * 0.96], [0, h * 0.96], [t * 0.42, h * 0.59]];
    const tailR = tailL.map(([x, y]) => [w - x, y]).reverse();
    const half = (T, up) => poly(up ? [T[0], T[1], [T[1][0], (T[1][1] + T[2][1]) / 2], [T[4][0], T[4][1]]] : [[T[4][0], T[4][1]], [T[1][0], (T[1][1] + T[2][1]) / 2], T[2], T[3]], tone(metal, up ? 0.62 : 0.34));
    const tailRR = [[w, h * 0.22], [x1 - 18, h * 0.22], [x1 - 18, h * 0.96], [w, h * 0.96], [w - t * 0.42, h * 0.59]];
    let s = half(tailL, true) + half(tailL, false) + half(tailRR, true) + half(tailRR, false) + poly([[x0, h * 0.86], [x0 + 18, h * 0.96], [x0 + 18, h * 0.86]], tone(metal, 0.08)) + poly([[x1, h * 0.86], [x1 - 18, h * 0.96], [x1 - 18, h * 0.86]], tone(metal, 0.06));
    const P = [[x0 + n, 0], [x1 - n, 0], [x1, n], [x1, h * 0.86 - n], [x1 - n, h * 0.86], [x0 + n, h * 0.86], [x0, h * 0.86 - n], [x0, n]];
    const b = bevel(P, [{ w: 6, dir: 1 }, { w: 2, dir: 0, t: 0.9 }, { w: 4, dir: -1 }, { w: 1.4, dir: 0, t: 0.05 }], metal);
    s += enamel(b.inner, field, field === 'pearl' ? 0 : 0.3) + b.svg + rim(P, metal);
    return wrap(`0 0 ${w} ${h}`, s, `width="${w}" height="${h}"`);
  };

  /* arch frame: a faceted gold arch (open inside) with a crest at the keystone */
  const arch = (o = {}) => {
    const { w = 420, h = 520, metal = 'gold', bw = 16 } = o;
    const R = w / 2, P = [];
    for (let i = 0; i <= 48; i++) { const a = Math.PI + i * Math.PI / 48; P.push([R + R * Math.cos(a), R + R * Math.sin(a)]); }
    P.push([w, h], [0, h]);
    const b = bevel(P, [{ w: bw * 0.45, dir: 1 }, { w: bw * 0.14, dir: 0, t: 0.9 }, { w: bw * 0.33, dir: -1 }, { w: bw * 0.08, dir: 0, t: 0.04 }], metal);
    return { svg: wrap(`0 0 ${w} ${h}`, b.svg + rim(P, metal, 1.2), `width="${w}" height="${h}"`), inner: b.inner };
  };

  /* Rank Card frame: faceted notched border, inner line, filigree corners, a crest seat at the top */
  const cardFrame = (o = {}) => {
    const { w = 390, h = 600, n = 22, metal = 'gold' } = o;
    const P = notched(0, 0, w, h, n);
    const b = bevel(P, [{ w: 5, dir: 1 }, { w: 1.6, dir: 0, t: 0.88 }, { w: 3.4, dir: -1 }, { w: 1.2, dir: 0, t: 0.04 }], metal);
    let s = b.svg + rim(P, metal);
    s += `<polygon points="${pts(offset(b.inner, -6))}" fill="none" stroke="${tone(metal, 0.8)}" stroke-opacity=".42" stroke-width=".8"/>`;
    /* crest seat: a faceted trapezoid rising from the top edge */
    const sw = 132, sx = (w - sw) / 2, seat = [[sx, 0], [sx + sw, 0], [sx + sw - 18, 16], [sx + 18, 16]];
    const sb = bevel(seat, [{ w: 2.4, dir: 1 }, { w: 1.6, dir: -1 }], metal); s += enamel(sb.inner, 'dark', 0.2) + sb.svg;
    /* small cut gems set into the two square corners */
    s += gem(w - 9, 9, 9, 9, 'green', false) + gem(9, h - 9, 9, 9, 'green', false);
    s += gem(w / 2, h - 2, 12, 16, 'green');
    return wrap(`0 0 ${w} ${h}`, s, `width="${w}" height="${h}"`);
  };

  /* ZP dial: 240 degree gauge with lit ticks */
  const dial = (o = {}) => {
    const { v = 0.5, metal = 'gold' } = o, cx = 120, cy = 120, R = 100, a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, id = uid();
    const arcPath = (r, s0, s1) => { const p0 = [cx + r * Math.cos(s0), cy + r * Math.sin(s0)], p1 = [cx + r * Math.cos(s1), cy + r * Math.sin(s1)]; return `M${r2(p0[0])} ${r2(p0[1])}A${r} ${r} 0 ${s1 - s0 > Math.PI ? 1 : 0} 1 ${r2(p1[0])} ${r2(p1[1])}`; };
    let s = `<defs><linearGradient id="${id}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#056221"/><stop offset=".6" stop-color="#259F3C"/><stop offset="1" stop-color="#E7CA56"/></linearGradient></defs>`;
    s += `<path d="${arcPath(R, a0, a1)}" fill="none" stroke="#0B100D" stroke-width="16" stroke-linecap="butt"/>`;
    s += `<path d="${arcPath(R, a0, a1)}" fill="none" stroke="${tone(metal, 0.5)}" stroke-opacity=".35" stroke-width="18" stroke-dasharray="1 0" stroke-linecap="butt" style="mix-blend-mode:normal" opacity=".25"/>`;
    s += `<path class="dial-v" d="${arcPath(R, a0, a0 + (a1 - a0) * v)}" fill="none" stroke="url(#${id})" stroke-width="12" stroke-linecap="butt"/>`;
    for (let i = 0; i <= 40; i++) { const a = a0 + (a1 - a0) * i / 40, big = i % 5 === 0, r0 = R + 13, r1 = R + (big ? 24 : 18); s += `<line x1="${r2(cx + r0 * Math.cos(a))}" y1="${r2(cy + r0 * Math.sin(a))}" x2="${r2(cx + r1 * Math.cos(a))}" y2="${r2(cy + r1 * Math.sin(a))}" stroke="${tone(metal, big ? 0.85 : 0.5)}" stroke-width="${big ? 1.8 : 1}"/>`; }
    const av = a0 + (a1 - a0) * v, nx = cx + R * Math.cos(av), ny = cy + R * Math.sin(av);
    s += `<g class="dial-n" transform="translate(${r2(nx)} ${r2(ny)}) rotate(${r2(av * 180 / Math.PI + 90)})">${gem(0, 0, 14, 24, 'gold')}</g>`;
    return wrap('-10 -10 260 230', s);
  };

  /* hex rim only (transparent centre), sized to a 200 x 200 box like the .gi clip-path */
  const hexRim = (o = {}) => {
    const { metal = 'gold' } = o, H = regular(100, 100, 100, 6);
    const b = bevel(H, [{ w: 5.4, dir: 1 }, { w: 1.8, dir: 0, t: 0.9 }, { w: 4.2, dir: -1 }, { w: 1.4, dir: 0, t: 0.03 }], metal);
    return wrap('0 0 200 200', b.svg + rim(H, metal, 1.1));
  };
  /* blade clasp: a double-ended blade with a ridge, for panel corners */
  const clasp = (o = {}) => {
    const { metal = 'gold' } = o;
    return wrap('0 0 60 14', blade(30, 7, 0, 29, 4.6, metal, 0.3) + blade(30, 7, Math.PI, 29, 4.6, metal, 0.3) + gem(30, 7, 7, 10, 'green', false));
  };
  const image = (svg) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  const API = { hexRim, clasp, hexMedal, laurel, wings, divider, plate, banner, arch, cardFrame, dial, star: (o = {}) => wrap('0 0 60 60', star(30, 30, o.r || 18, o.metal || 'gold', o.glow == null ? 0 : o.glow, 0.15, 29.5)), gem: (o = {}) => wrap('0 0 40 56', gem(20, 28, o.w || 22, o.h || 34, o.metal || 'green')), image, tone, METALS };
  API.mount = (rootEl = document) => rootEl.querySelectorAll('[data-orn]').forEach((el) => {
    if (el.dataset.ornDone) return; const fn = API[el.dataset.orn]; if (!fn) return;
    let o = {}; try { o = el.dataset.o ? JSON.parse(el.dataset.o) : {}; } catch (e) { o = {}; }
    const out = fn(o), svg = typeof out === 'string' ? out : out.svg;
    el.insertAdjacentHTML('afterbegin', svg.replace('<svg ', '<svg class="orn-svg" aria-hidden="true" focusable="false" '));
    el.dataset.ornDone = '1';
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SBOrn = API;
})(typeof window !== 'undefined' ? window : globalThis);
