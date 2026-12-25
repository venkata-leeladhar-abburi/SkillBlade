/* Skillblade · War Standards
   Real-time tribe banners: velvet, gold bullion, couched embroidery, fringe and tassels.
   One WebGL renderer draws every view, then copies each frame into that view's own 2D canvas,
   so the page keeps normal CSS layout and the text stays real HTML.
   Textures are woven at load on a 2D canvas: albedo, height (to a normal map), metal, roughness, sheen. */
import * as THREE from 'three';

const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)');
const DPR = () => Math.min(window.devicePixelRatio || 1, 2);
const STILL_T = 7.3;

/* ───────── small helpers ───────── */
function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gray = v => { const n = Math.round(Math.min(1, Math.max(0, v)) * 255); return `rgb(${n},${n},${n})`; };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const HAS_FILTER = typeof CanvasRenderingContext2D !== 'undefined' && 'filter' in CanvasRenderingContext2D.prototype;

function blurred(src, r) {
  const out = mk(src.width, src.height), o = out.getContext('2d');
  if (r <= 0.5) { o.drawImage(src, 0, 0); return out; }
  if (HAS_FILTER) { o.filter = `blur(${r.toFixed(2)}px)`; o.drawImage(src, 0, 0); o.filter = 'none'; return out; }
  let cur = src, f = 1;
  while (f * 2 <= r) { const n = mk(cur.width / 2, cur.height / 2); n.getContext('2d').drawImage(cur, 0, 0, n.width, n.height); cur = n; f *= 2; }
  o.imageSmoothingQuality = 'high'; o.drawImage(cur, 0, 0, out.width, out.height);
  return out;
}
/* paint `fill` (a colour, or a function drawing into the tile) only where `mask` has alpha */
function masked(mask, fill) {
  const c = mk(mask.width, mask.height), x = c.getContext('2d');
  if (typeof fill === 'function') { x.save(); fill(x, c.width, c.height); x.restore(); } else { x.fillStyle = fill; x.fillRect(0, 0, c.width, c.height); }
  x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.drawImage(mask, 0, 0);
  return c;
}
const patFill = tile => (x, w, h) => { x.fillStyle = x.createPattern(tile, 'repeat'); x.fillRect(0, 0, w, h); };
function dilate(mask, r) {
  const R = Math.ceil(r), c = mk(mask.width + 2 * R, mask.height + 2 * R), x = c.getContext('2d');
  for (let k = 0; k < 24; k++) {
    const a = k / 24 * Math.PI * 2;
    for (const rr of [r, r * 0.55]) x.drawImage(mask, R + Math.cos(a) * rr, R + Math.sin(a) * rr);
  }
  x.drawImage(mask, R, R);
  return { c, R };
}
/* diagonal twill: bands along x + y = k, shaded across the band like a round thread */
function diagTile(P, duty, bg, edge, hi) {
  P = Math.max(3, Math.round(P));
  const t = mk(P, P), x = t.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, P, P);
  const dw = P * duty;
  for (const k of [-P, 0, P, 2 * P]) {
    const g = x.createLinearGradient(k / 2, k / 2, (k + dw) / 2, (k + dw) / 2);
    g.addColorStop(0, edge); g.addColorStop(0.5, hi); g.addColorStop(1, edge);
    x.fillStyle = g; x.beginPath(); x.moveTo(k, 0); x.lineTo(k + dw, 0); x.lineTo(k + dw - P, P); x.lineTo(k - P, P); x.closePath(); x.fill();
  }
  return t;
}
const pathOf = pts => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
/* offset a simple polygon inward by d, mitred (from hall/blade.js) */
function inset(P, d) {
  const n = P.length; let a = 0;
  for (let i = 0; i < n; i++) { const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % n]; a += x1 * y2 - x2 * y1; }
  const s = a > 0 ? 1 : -1;
  const nrm = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1; return [s * -dy / L, s * dx / L]; };
  return P.map((p, i) => {
    const p0 = P[(i - 1 + n) % n], p2 = P[(i + 1) % n];
    const n1 = nrm(p0, p), n2 = nrm(p, p2), k = 1 + n1[0] * n2[0] + n1[1] * n2[1], m = k < 0.15 ? 0.15 : k;
    return [p[0] + d * (n1[0] + n2[0]) / m, p[1] + d * (n1[1] + n2[1]) / m];
  });
}
function edgeY(bottom, x) {
  for (let i = 0; i < bottom.length - 1; i++) {
    const [x0, y0] = bottom[i], [x1, y1] = bottom[i + 1];
    if (x >= x0 && x <= x1) return y0 + (y1 - y0) * ((x - x0) / (x1 - x0 || 1));
  }
  return bottom[bottom.length - 1][1];
}

/* ───────── emblems (24 grid, solid) ───────── */
const SWORD_T = 'M12 0.6 13.15 2.4V15.2H10.85V2.4Z M6.8 15.2H17.2L16.4 16.9H7.6Z M11.15 16.9H12.85V20.6H11.15Z M12 20.2 13.6 21.8 12 23.4 10.4 21.8Z';
function star8(cx, cy, R) {
  const p = new Path2D();
  for (let i = 0; i < 16; i++) {
    const a = (-90 + i * 22.5) * Math.PI / 180, r = i % 2 ? R * 0.3 : (i % 4 === 0 ? R : R * 0.58);
    const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
    i ? p.lineTo(x, y) : p.moveTo(x, y);
  }
  p.closePath(); return p;
}
function crownPath() {
  const p = new Path2D();
  p.moveTo(3.4, 16.4); p.lineTo(1.7, 7.0); p.lineTo(7.3, 11.3); p.lineTo(12, 3.8); p.lineTo(16.7, 11.3); p.lineTo(22.3, 7.0); p.lineTo(20.6, 16.4); p.closePath();
  p.rect(3.0, 17.3, 18.0, 3.7);
  for (const [x, y, r] of [[1.7, 6.0, 1.4], [12, 2.7, 1.55], [22.3, 6.0, 1.4]]) { p.moveTo(x + r, y); p.arc(x, y, r, 0, Math.PI * 2); }
  return p;
}
function crownJewels() {
  const p = new Path2D();
  for (const x of [7, 12, 17]) { p.moveTo(x + 1.25, 19.15); p.ellipse(x, 19.15, 1.25, 0.95, 0, 0, Math.PI * 2); }
  p.moveTo(12, 10.4); p.lineTo(13.5, 12.6); p.lineTo(12, 14.8); p.lineTo(10.5, 12.6); p.closePath();
  return p;
}
const GLYPH = {
  crown: x => x.fill(crownPath()),
  crownJewels: x => x.fill(crownJewels()),
  duel: x => { const s = new Path2D(SWORD_T); for (const a of [45, -45]) { x.save(); x.translate(12, 12); x.rotate(a * Math.PI / 180); x.translate(-12, -12); x.fill(s); x.restore(); } },
  star: x => x.fill(star8(12, 12, 11.5)),
};
function glyphMask(name, size) {
  const c = mk(size, size), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.scale(size / 24, size / 24); GLYPH[name](x);
  return c;
}
function crestMasks(img, w, h) {
  const c = mk(w, h), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data, lums = [];
  for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 160) lums.push((p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / 255);
  lums.sort((a, b) => a - b);
  const lo = lums[Math.floor(lums.length * 0.03)] ?? 0, hi = lums[Math.floor(lums.length * 0.97)] ?? 1;
  const m = new ImageData(c.width, c.height), L = new ImageData(c.width, c.height);
  for (let i = 0; i < p.length; i += 4) {
    const a = sstep(0.34, 0.66, p[i + 3] / 255) * 255;
    m.data[i] = m.data[i + 1] = m.data[i + 2] = 255; m.data[i + 3] = a;
    const l = Math.round(sstep(lo, hi, (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / 255) * 255);
    L.data[i] = L.data[i + 1] = L.data[i + 2] = l; L.data[i + 3] = a;
  }
  const mc = mk(c.width, c.height), lc = mk(c.width, c.height);
  mc.getContext('2d').putImageData(m, 0, 0); lc.getContext('2d').putImageData(L, 0, 0);
  return { mask: mc, lum: lc };
}

/* ───────── the loom: bake one banner ───────── */
const GOLD = { bg: '#7a5420', edge: '#c39650', hi: '#ffe8b4', flat: '#e6bf76' };
const ANTIQUE = { bg: '#3e2a0e', edge: '#86602c', hi: '#d6b474' };

function bake(spec, crests) {
  const ppu = spec.px / spec.w;                       /* pixels per world unit */
  const W = spec.px, BH = Math.round(ppu * spec.body), FH = Math.round(ppu * spec.fringe), H = BH + FH;
  const f = ppu / 1024, rnd = rng(spec.seed || 1);
  const L = {};
  for (const k of ['A', 'H', 'M', 'R', 'S']) { L[k + 'c'] = mk(W, H); L[k] = L[k + 'c'].getContext('2d'); }
  L.H.fillStyle = '#000'; L.H.fillRect(0, 0, W, H);
  L.M.fillStyle = '#000'; L.M.fillRect(0, 0, W, H);
  L.R.fillStyle = gray(0.88); L.R.fillRect(0, 0, W, H);
  L.S.fillStyle = '#000'; L.S.fillRect(0, 0, W, H);

  const T = {
    cord: diagTile(8 * f, 0.62, GOLD.bg, GOLD.edge, GOLD.hi),
    cordA: diagTile(8 * f, 0.62, ANTIQUE.bg, ANTIQUE.edge, ANTIQUE.hi),
    cordH: diagTile(8 * f, 0.62, '#000', '#555', '#fff'),
    braid: diagTile(13 * f, 0.5, '#94682f', '#d4a95e', '#fde8b2'),
    braidH: diagTile(13 * f, 0.5, '#1a1a1a', '#777', '#fff'),
    satin: diagTile(4.2 * f, 0.42, '#fff', '#b8b8b8', '#8c8c8c'),
    satinH: diagTile(4.2 * f, 0.46, '#000', '#3a3a3a', '#fff'),
    twist: diagTile(10 * f, 0.56, '#6e4a1c', '#bf924c', '#ffe6ae'),
    twistH: diagTile(10 * f, 0.56, '#000', '#444', '#fff'),
  };
  if (spec.silk) {
    const s = spec.silk;
    T.silkBraid = diagTile(11 * f, 0.5, s.lo, s.mid, s.hi);
    T.silkTwist = diagTile(9 * f, 0.56, s.lo, s.mid, s.hi);
  }

  /* one material layer through all five maps */
  const layer = (mask, x0, y0, o) => {
    L.A.drawImage(masked(mask, o.alb), x0, y0);
    L.M.drawImage(masked(mask, o.metal ? '#fff' : '#000'), x0, y0);
    L.R.drawImage(masked(mask, gray(o.rough)), x0, y0);
    L.S.drawImage(masked(mask, o.metal ? '#000' : (o.sheen || '#000')), x0, y0);
    if (o.h != null) L.H.drawImage(masked(o.blur ? blurred(mask, o.blur) : mask, gray(o.h)), x0, y0);
    if (o.ridge) { L.H.save(); L.H.globalCompositeOperation = 'lighter'; L.H.globalAlpha = o.ridgeA ?? 0.16; L.H.drawImage(masked(mask, patFill(o.ridge)), x0, y0); L.H.restore(); }
    if (o.groove) { L.H.save(); L.H.globalCompositeOperation = 'multiply'; L.H.globalAlpha = o.grooveA ?? 0.35; L.H.drawImage(masked(mask, (x, w, h) => x.drawImage(o.groove, 0, 0, w, h)), x0, y0); L.H.restore(); }
  };

  /* outline of the cloth */
  const sl = Math.round(0.05 * ppu);                  /* sleeve over the bar */
  let bottom;
  switch (spec.shape) {
    case 'tails3': { const yS = BH * 0.84; bottom = [[0, yS], [W / 6, BH], [W / 3, yS], [W / 2, BH], [2 * W / 3, yS], [5 * W / 6, BH], [W, yS]]; break; }
    case 'point': bottom = [[0, BH * 0.8], [W / 2, BH], [W, BH * 0.8]]; break;
    case 'swallow': bottom = [[0, BH], [W / 2, BH * 0.74], [W, BH]]; break;
    default: bottom = [[0, BH], [W, BH]];
  }
  const poly = [[0, 0], [W, 0], ...bottom.slice().reverse()];
  const body = pathOf(poly);

  /* 1 · velvet ground */
  L.A.save(); L.A.clip(body);
  L.A.fillStyle = spec.field; L.A.fillRect(0, 0, W, H);
  for (let i = 0; i < 30; i++) {                      /* crushed pile: long soft streaks down the drop */
    const x = rnd() * W, y = rnd() * BH, r = (0.08 + rnd() * 0.2) * W, light = rnd() > 0.5;
    L.A.save(); L.A.translate(x, y); L.A.scale(0.55, 1.6);
    const g = L.A.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, light ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.09)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    L.A.fillStyle = g; L.A.fillRect(-r, -r, 2 * r, 2 * r); L.A.restore();
  }
  L.A.restore();
  L.H.fillStyle = gray(0.2); L.H.fill(body);
  L.R.fillStyle = gray(spec.velvetRough ?? 0.86); L.R.fill(body);
  L.S.fillStyle = spec.sheen; L.S.fill(body);

  /* sleeve: the cloth turns over the bar; a stitched seam closes it */
  {
    L.A.save(); L.A.clip(body); L.A.fillStyle = 'rgba(0,0,0,.34)'; L.A.fillRect(0, 0, W, sl); L.A.restore();
    L.H.fillStyle = gray(0.32); L.H.fillRect(0, 0, W, sl);
    L.H.fillStyle = gray(0.06); L.H.fillRect(0, sl - 1.2 * f, W, 2.4 * f);
    const st = Math.max(3, 5 * f);
    L.A.fillStyle = spec.seam || 'rgba(230,200,140,.55)';
    for (let x = st; x < W - st; x += st * 2.2) L.A.fillRect(x, sl + 2 * f, st * 1.2, Math.max(1, 1.2 * f));
  }

  /* 2 · cut-velvet lattice with a semé of gold knots */
  const b = spec.border || {}, bm = (b.m ?? 0.038) * ppu, bw = (b.bw ?? 0.026) * ppu, cw = (b.cw ?? 0.006) * ppu;
  const bpoly = [[0, sl], [W, sl], ...bottom.slice().reverse()];
  if (spec.diaper) {
    const inner = pathOf(inset(bpoly, bm + bw + cw * 2.5));
    const sx = 0.115 * ppu, sy = 0.165 * ppu, knot = new Path2D();
    const lines = new Path2D();
    for (let j = -1; j * sy < BH + sy; j++) for (let i = -1; i * sx < W + sx; i++) {
      const cx = i * sx + (j % 2 ? sx / 2 : 0), cy = sl + j * sy;
      lines.moveTo(cx, cy - sy / 2); lines.lineTo(cx + sx / 2, cy); lines.lineTo(cx, cy + sy / 2); lines.lineTo(cx - sx / 2, cy); lines.closePath();
      const r = 0.0042 * ppu; knot.moveTo(cx + r, cy); knot.arc(cx, cy, r, 0, Math.PI * 2);
    }
    for (const [ctx, style, w] of [[L.A, 'rgba(0,0,0,.13)', 1.6 * f], [L.H, gray(0.1), 2.0 * f]]) {
      ctx.save(); ctx.clip(inner); ctx.strokeStyle = style; ctx.lineWidth = w; ctx.stroke(lines); ctx.restore();
    }
    const km = mk(W, H), kx = km.getContext('2d'); kx.save(); kx.clip(inner); kx.fillStyle = '#fff'; kx.fill(knot); kx.restore();
    layer(km, 0, 0, { alb: GOLD.flat, metal: true, rough: 0.3, h: 0.62, blur: 1.4 * f, ridge: T.satinH, ridgeA: 0.2 });
  }

  /* 3 · border: gold braid between two couched cords (or silk for plain flags) */
  {
    const strokeMask = (pts, lw) => { const c = mk(W, H), x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = lw; x.lineJoin = 'miter'; x.miterLimit = 8; x.stroke(pathOf(pts)); x.globalCompositeOperation = 'destination-in'; x.fill(body); return c; };
    const silk = spec.borderKind === 'silk';
    const band = strokeMask(inset(bpoly, bm + bw / 2), bw);
    const c1 = strokeMask(inset(bpoly, bm - cw * 0.55), cw), c2 = strokeMask(inset(bpoly, bm + bw + cw * 0.55), cw);
    if (silk) {
      layer(band, 0, 0, { alb: patFill(T.silkBraid), metal: false, rough: 0.5, sheen: spec.silk.sheen, h: 0.5, blur: bw * 0.22, ridge: T.braidH, ridgeA: 0.22 });
      for (const c of [c1, c2]) layer(c, 0, 0, { alb: patFill(T.silkTwist), metal: false, rough: 0.5, sheen: spec.silk.sheen, h: 0.62, blur: cw * 0.35, ridge: T.cordH, ridgeA: 0.25 });
    } else {
      layer(band, 0, 0, { alb: patFill(T.braid), metal: true, rough: 0.34, h: 0.52, blur: bw * 0.22, ridge: T.braidH, ridgeA: 0.22 });
      for (const c of [c1, c2]) layer(c, 0, 0, { alb: patFill(T.cord), metal: true, rough: 0.3, h: 0.68, blur: cw * 0.35, ridge: T.cordH, ridgeA: 0.26 });
    }
  }

  /* 4 · the emblems, couched and padded */
  for (const art of spec.art || []) {
    let mask, lum = null;
    const boxW = art.w * W, boxH = (art.h ?? art.w) * BH;
    if (art.crest) {
      const img = crests[art.crest], ar = img.naturalWidth / img.naturalHeight;
      let w = boxW, h = w / ar; if (h > boxH) { h = boxH; w = h * ar; }
      ({ mask, lum } = crestMasks(img, w, h));
    } else {
      const s = Math.min(boxW, boxH); mask = glyphMask(art.glyph, s);
    }
    const x0 = Math.round(W * art.x - mask.width / 2), y0 = Math.round(BH * art.y - mask.height / 2);
    const cwA = (art.cord ?? 0.0055) * ppu;
    if (art.cordKind && cwA > 0) {
      const { c: D, R } = dilate(mask, cwA);
      const tile = art.cordKind === 'antique' ? T.cordA : T.cord;
      layer(D, x0 - R, y0 - R, { alb: patFill(tile), metal: true, rough: 0.32, h: 0.55, blur: cwA * 0.5, ridge: T.cordH, ridgeA: 0.24 });
    }
    const fill = (x, w, h) => {
      x.fillStyle = art.fill; x.fillRect(0, 0, w, h);
      if (lum) {
        x.globalCompositeOperation = 'multiply'; x.globalAlpha = art.lumK ?? 0.6; x.drawImage(lum, 0, 0, w, h);
        x.globalCompositeOperation = 'screen'; x.globalAlpha = 0.18; x.drawImage(lum, 0, 0, w, h);
      }
      x.globalCompositeOperation = 'multiply'; x.globalAlpha = art.metal ? 0.36 : 0.3; patFill(T.satin)(x, w, h);
    };
    layer(mask, x0, y0, { alb: fill, metal: !!art.metal, rough: art.metal ? 0.3 : 0.44, sheen: art.sheen, h: art.raise ?? 0.86, blur: (art.pad ?? 0.008) * ppu, ridge: T.satinH, ridgeA: 0.15, groove: lum, grooveA: 0.4 });
  }

  /* 5 · fringe: bullion coils hanging straight down from the hem, under a braided heading */
  if (FH > 0) {
    const silk = spec.fringeKind === 'silk';
    const pitch = Math.max(4, 0.0115 * ppu), tw = pitch * 0.84;
    for (let x = pitch * 0.5; x < W; x += pitch) {
      const xx = x + (rnd() - 0.5) * pitch * 0.2, y0 = edgeY(bottom, Math.min(W, Math.max(0, xx))) - pitch * 1.2;
      const len = Math.min(H - y0 - 1, FH * (0.86 + rnd() * 0.12) + pitch * 1.2);
      const p = new Path2D(); p.roundRect(xx - tw / 2, y0, tw, len, tw / 2);
      L.A.save(); L.A.clip(p); patFill(silk ? T.silkTwist : T.twist)(L.A, W, H);
      const shade = L.A.createLinearGradient(xx - tw / 2, 0, xx + tw / 2, 0);
      shade.addColorStop(0, 'rgba(0,0,0,.45)'); shade.addColorStop(0.45, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,.5)');
      L.A.fillStyle = shade; L.A.fillRect(xx - tw, y0, tw * 2, len); L.A.restore();
      const g = L.H.createLinearGradient(xx - tw / 2, 0, xx + tw / 2, 0);
      g.addColorStop(0, gray(0.1)); g.addColorStop(0.5, gray(0.78)); g.addColorStop(1, gray(0.1));
      L.H.fillStyle = g; L.H.fill(p);
      L.H.save(); L.H.clip(p); L.H.globalCompositeOperation = 'lighter'; L.H.globalAlpha = 0.2; patFill(T.twistH)(L.H, W, H); L.H.restore();
      L.M.fillStyle = silk ? '#000' : '#fff'; L.M.fill(p);
      L.R.fillStyle = gray(silk ? 0.55 : 0.33); L.R.fill(p);
      L.S.fillStyle = silk ? spec.silk.sheen : '#000'; L.S.fill(p);
    }
    const head = mk(W, H), hx = head.getContext('2d');
    hx.strokeStyle = '#fff'; hx.lineWidth = pitch * 2.6; hx.lineJoin = 'round'; hx.lineCap = 'round';
    hx.beginPath(); bottom.forEach(([x, y], i) => (i ? hx.lineTo(x, y) : hx.moveTo(x, y))); hx.stroke();
    if (silk) layer(head, 0, 0, { alb: patFill(T.silkBraid), metal: false, rough: 0.5, sheen: spec.silk.sheen, h: 0.6, blur: pitch * 0.4, ridge: T.braidH, ridgeA: 0.22 });
    else layer(head, 0, 0, { alb: patFill(T.braid), metal: true, rough: 0.32, h: 0.64, blur: pitch * 0.4, ridge: T.braidH, ridgeA: 0.22 });
  }

  return finish(L, W, H, f, spec.pile ?? 0.026);
}

/* height → normal map, maps → ORM, and colour bled into transparent texels so mips keep clean edges */
function finish(L, W, H, f, pile) {
  const N = W * H;
  const A = L.A.getImageData(0, 0, W, H).data, Hd = L.H.getImageData(0, 0, W, H).data;
  const Md = L.M.getImageData(0, 0, W, H).data, Rd = L.R.getImageData(0, 0, W, H).data, Sd = L.S.getImageData(0, 0, W, H).data;
  const hf = new Float32Array(N), rnd = rng(9);
  for (let j = 0, i = 0; j < N; j++, i += 4) hf[j] = Hd[i] / 255 + (Md[i] < 60 && A[i + 3] > 0 ? (rnd() - 0.5) * pile : 0);

  const alb = new Uint8Array(N * 4), nrm = new Uint8Array(N * 4), orm = new Uint8Array(N * 4), shn = new Uint8Array(N * 4);
  const s = 5.2 * f;
  for (let y = 0; y < H; y++) {
    const ya = y > 0 ? y - 1 : y, yb = y < H - 1 ? y + 1 : y, ro = (H - 1 - y) * W;   /* rows flipped: v = 1 at the top */
    for (let x = 0; x < W; x++) {
      const xa = x > 0 ? x - 1 : x, xb = x < W - 1 ? x + 1 : x, j = y * W + x, i = j * 4, o = (ro + x) * 4;
      const nx = (hf[y * W + xa] - hf[y * W + xb]) * s, ny = (hf[yb * W + x] - hf[ya * W + x]) * s, l = Math.sqrt(nx * nx + ny * ny + 1);
      nrm[o] = (nx / l * 0.5 + 0.5) * 255; nrm[o + 1] = (ny / l * 0.5 + 0.5) * 255; nrm[o + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[o + 3] = 255;
      orm[o] = 255; orm[o + 1] = Rd[i]; orm[o + 2] = Md[i]; orm[o + 3] = 255;
      shn[o] = Sd[i]; shn[o + 1] = Sd[i + 1]; shn[o + 2] = Sd[i + 2]; shn[o + 3] = 255;
      alb[o] = A[i]; alb[o + 1] = A[i + 1]; alb[o + 2] = A[i + 2]; alb[o + 3] = A[i + 3];
    }
  }
  /* bleed colour three texels into the clear area */
  let ok = new Uint8Array(N); for (let j = 0; j < N; j++) ok[j] = alb[j * 4 + 3] > 200 ? 1 : 0;
  for (let pass = 0; pass < 4; pass++) {
    const nx = ok.slice();
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const j = y * W + x; if (ok[j]) continue;
      let r = 0, g = 0, b = 0, c = 0, k;
      k = j - 1; if (ok[k]) { r += alb[k * 4]; g += alb[k * 4 + 1]; b += alb[k * 4 + 2]; c++; }
      k = j + 1; if (ok[k]) { r += alb[k * 4]; g += alb[k * 4 + 1]; b += alb[k * 4 + 2]; c++; }
      k = j - W; if (ok[k]) { r += alb[k * 4]; g += alb[k * 4 + 1]; b += alb[k * 4 + 2]; c++; }
      k = j + W; if (ok[k]) { r += alb[k * 4]; g += alb[k * 4 + 1]; b += alb[k * 4 + 2]; c++; }
      if (c) { alb[j * 4] = r / c; alb[j * 4 + 1] = g / c; alb[j * 4 + 2] = b / c; nx[j] = 1; }
    }
    ok = nx;
  }
  const tex = (data, srgb) => {
    const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.anisotropy = 8; t.needsUpdate = true; return t;
  };
  return { map: tex(alb, true), normal: tex(nrm, false), orm: tex(orm, false), shn: tex(shn, true), W, H };
}

/* ───────── wind: hanging folds, a travelling ripple and a slow swing from the bar ───────── */
const WIND = /* glsl */`
uniform float uTime; uniform float uGust; uniform float uDrop; uniform float uWidth; uniform float uSeed; uniform float uStiff; uniform float uLean; uniform float uFold;
vec3 windDisp(vec2 p, out float fz){
  float d = clamp(-p.y / uDrop, 0.0, 1.0);
  float pin = smoothstep(0.0, 0.1, d);
  float x = p.x / uWidth;
  float t = uTime + uSeed * 13.7;
  float g = 1.0 + uGust * 2.4;
  float folds = (sin(x * 11.0 + uSeed * 5.1) * 0.6 + sin(x * 21.0 + 1.7 + uSeed * 2.3) * 0.24 + sin(x * 5.2 + uSeed) * 0.38) * pin * (0.3 + 0.7 * d);
  float rip = (sin(x * 6.8 - t * 1.45 + d * 2.4) * 0.66 + sin(x * 12.5 + t * 1.05 - d * 3.1) * 0.3) * pow(d, 1.2) * g * uStiff;
  float sw = (sin(t * 0.52) * 0.65 + sin(t * 0.87 + 1.3) * 0.35) * pow(d, 1.5) * g * uStiff;
  fz = folds * 0.034 * uFold + rip * 0.024;
  float z = uWidth * (fz + sw * 0.045);
  float xs = uWidth * (sin(t * 0.41 + 0.7) * 0.011 * g * uStiff + uLean) * d * d;
  return vec3(xs, 0.0, z);
}
vec3 windNormal(vec2 p){
  float e = uWidth * 0.004, q;
  vec3 a = vec3(p.x - e, p.y, 0.0) + windDisp(vec2(p.x - e, p.y), q);
  vec3 b = vec3(p.x + e, p.y, 0.0) + windDisp(vec2(p.x + e, p.y), q);
  vec3 c = vec3(p.x, p.y - e, 0.0) + windDisp(vec2(p.x, p.y - e), q);
  vec3 d = vec3(p.x, p.y + e, 0.0) + windDisp(vec2(p.x, p.y + e), q);
  return normalize(cross(b - a, d - c));
}`;
function windify(mat, U, full) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + WIND + (full ? '\nvarying float vFold;' : ''))
      .replace('#include <begin_vertex>', 'float fz; vec3 transformed = position + windDisp(position.xy, fz);' + (full ? ' vFold = fz;' : ''));
    if (full) {
      sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = windNormal(position.xy);\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3( tangent.xyz );\n#endif');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vFold;')
        .replace('#include <map_fragment>', '#include <map_fragment>\nfloat foldAo = clamp(0.5 + vFold * 11.0, 0.0, 1.0);\ndiffuseColor.rgb *= mix(0.42, 1.0, foldAo);')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= mix(0.45, 1.0, foldAo);\nreflectedLight.indirectSpecular *= mix(0.55, 1.0, foldAo);');
    }
  };
  mat.customProgramCacheKey = () => 'sb-wind-' + (full ? 'full' : 'depth');
}

/* ───────── renderer, light room, shared materials ───────── */
let renderer, ENV, M = {};
const TIME = { value: STILL_T };
let bufW = 1, bufH = 1;

function buildEnv() {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0.028, 0.026, 0.022);
  const card = (w, h, pos, rad) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...rad), side: THREE.DoubleSide, toneMapped: false }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m); return m;
  };
  const win = new THREE.Group(); win.position.set(-3.6, 4.2, 4.8); win.lookAt(0, 0, 0); s.add(win);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.25), new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 3.6, 2.7), side: THREE.DoubleSide, toneMapped: false }));
    p.position.set((c - 1) * 1.45, (r - 0.5) * 1.5, 0); win.add(p);
  }
  card(1.4, 6, [5.6, 1.4, 3.2], [1.05, 0.98, 0.86]);
  card(2.6, 2.4, [-1.5, 2.4, 6.4], [2.3, 2.0, 1.55]);
  card(2.6, 2.4, [1.5, 2.4, 6.4], [2.0, 1.75, 1.35]);
  card(6.0, 0.7, [0, -0.9, 6.2], [0.7, 0.6, 0.45]);
  card(8, 1.6, [0, 6.5, 0.4], [0.62, 0.56, 0.5]);
  card(3, 4.2, [2.6, 2.1, -5.5], [1.5, 1.05, 0.55]);
  card(3, 3, [-5.6, 0.6, -2.2], [0.22, 0.72, 0.36]);
  card(10, 10, [0, -5, 0], [0.13, 0.085, 0.05]);
  const pm = new THREE.PMREMGenerator(renderer);
  const t = pm.fromScene(s, 0.012, 0.1, 40).texture; pm.dispose();
  return t;
}

function noiseTex(size, lo, hi, seed) {
  const r = rng(seed), d = new Uint8Array(size * size * 4), g = new Float32Array(size * size);
  for (let o = 0; o < 4; o++) {                       /* value noise, four octaves, tiling */
    const cells = 4 << o, amp = 1 / (1 << o), v = [];
    for (let i = 0; i < cells * cells; i++) v.push(r());
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const fx = x / size * cells, fy = y / size * cells, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      const at = (a, b) => v[((b % cells) * cells) + (a % cells)];
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      g[y * size + x] += amp * ((at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx) * (1 - sy) + (at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx) * sy);
    }
  }
  for (let i = 0; i < size * size; i++) { const n = Math.min(1, g[i] / 1.875); const v = (lo + (hi - lo) * n) * 255; d[i * 4] = 255; d[i * 4 + 1] = v; d[i * 4 + 2] = 255; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
  return t;
}
function threadTex(n) {                               /* tassel skirt: vertical threads around the lathe */
  const w = 128, h = 8, c = new Uint8Array(w * h * 4), nm = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ph = (x / w) * n * Math.PI * 2, v = 0.5 + 0.5 * Math.cos(ph), i = (y * w + x) * 4;
    c[i] = 150 + 105 * v; c[i + 1] = 110 + 100 * v; c[i + 2] = 50 + 80 * v; c[i + 3] = 255;
    const nx = Math.sin(ph) * 0.7, l = Math.hypot(nx, 1);
    nm[i] = (nx / l * 0.5 + 0.5) * 255; nm[i + 1] = 128; nm[i + 2] = (1 / l * 0.5 + 0.5) * 255; nm[i + 3] = 255;
  }
  const mkT = (d, srgb) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
  return { map: mkT(c, true), normal: mkT(nm, false) };
}

function materials() {
  const gold = new THREE.Color().setRGB(0.98, 0.67, 0.25, THREE.LinearSRGBColorSpace);
  const rough = noiseTex(128, 0.55, 1.0, 3);
  M.gold = new THREE.MeshPhysicalMaterial({ color: gold, metalness: 1, roughness: 0.26, roughnessMap: rough, envMap: ENV, envMapIntensity: 1.4 });
  M.blade = new THREE.MeshPhysicalMaterial({ color: gold, metalness: 1, roughness: 0.16, roughnessMap: rough, envMap: ENV, envMapIntensity: 1.45 });
  M.goldSatin = new THREE.MeshPhysicalMaterial({ color: gold.clone().multiplyScalar(0.92), metalness: 1, roughness: 0.44, roughnessMap: rough, envMap: ENV, envMapIntensity: 1.25 });
  const th = threadTex(30);
  M.thread = new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setRGB(1, 0.8, 0.45, THREE.LinearSRGBColorSpace), map: th.map, normalMap: th.normal, metalness: 1, roughness: 0.4, envMap: ENV, envMapIntensity: 1.3 });
  M.pole = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#0b0d0a'), roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.12, envMap: ENV, envMapIntensity: 0.9 });
  M.leather = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#1a110b'), roughness: 0.62, sheen: 0.4, sheenColor: new THREE.Color('#5a3a22'), envMap: ENV, envMapIntensity: 0.5 });
  M.emerald = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#0d7a33'), roughness: 0.04, metalness: 0, clearcoat: 1, ior: 1.6, specularIntensity: 1, envMap: ENV, envMapIntensity: 1.6, flatShading: true, emissive: new THREE.Color('#063d18'), emissiveIntensity: 0.35 });
  M.wall = new THREE.ShadowMaterial({ opacity: 0.5, color: 0x000000 });
}

function bannerMaterials(tex, U) {
  const m = new THREE.MeshPhysicalMaterial({
    map: tex.map, normalMap: tex.normal, normalScale: new THREE.Vector2(1, 1),
    roughnessMap: tex.orm, metalnessMap: tex.orm, roughness: 1, metalness: 1,
    sheen: 1, sheenRoughness: 0.36, sheenColor: new THREE.Color(1, 1, 1), sheenColorMap: tex.shn,
    side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true, envMap: ENV, envMapIntensity: 1.3,
  });
  windify(m, U, true);
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex.map, alphaTest: 0.5, side: THREE.DoubleSide });
  windify(d, U, false);
  return { m, d };
}

/* ───────── parts ───────── */
function makeBanner(spec, tex, seed) {
  const total = spec.body + spec.fringe;
  const g = new THREE.PlaneGeometry(spec.w, total, Math.round(40 + 40 * spec.w), Math.round(30 + 60 * total));
  g.translate(0, -total / 2, 0);
  const U = { uTime: TIME, uGust: { value: 0 }, uDrop: { value: total }, uWidth: { value: spec.w }, uSeed: { value: seed }, uStiff: { value: spec.stiff ?? 1 }, uLean: { value: 0 }, uFold: { value: spec.fold ?? 1.2 } };
  const { m, d } = bannerMaterials(tex, U);
  const mesh = new THREE.Mesh(g, m);
  mesh.customDepthMaterial = d; mesh.castShadow = true; mesh.receiveShadow = true;
  return { mesh, U };
}
function lathe(pts, s, seg = 36) {
  const p = pts[0][1] > pts[pts.length - 1][1] ? pts.slice().reverse() : pts;   /* profile must climb, or the faces turn inside out */
  return new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r * s, y * s)), seg);
}
const FINIAL = [[0, 0], [1.3, 0], [1.3, 0.55], [1.0, 0.75], [1.0, 1.05], [1.75, 1.6], [2.0, 2.4], [1.7, 3.1], [0.95, 3.5], [0.7, 3.8], [0.95, 4.1], [0.4, 5.5], [0, 6.4]];
function crossbar(len, r) {
  const g = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 28), M.gold); rod.rotation.z = Math.PI / 2; g.add(rod);
  for (const sgn of [-1, 1]) {
    const f = new THREE.Mesh(lathe(FINIAL, r, 32), M.gold);
    f.rotation.z = -sgn * Math.PI / 2; f.position.x = sgn * len / 2; g.add(f);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function tassel(s, cordLen) {
  const pivot = new THREE.Group();
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0045 * s, 0.0045 * s, cordLen, 10), M.goldSatin);
  cord.position.y = -cordLen / 2; pivot.add(cord);
  const head = new THREE.Mesh(lathe([[0, 0], [0.9, -0.2], [1.6, -1.0], [1.9, -2.2], [1.5, -3.2], [1.0, -3.6], [1.25, -4.0], [1.05, -4.45], [0, -4.5]], 0.01 * s), M.gold);
  head.position.y = -cordLen; pivot.add(head);
  const skirt = new THREE.Mesh(lathe([[0, -4.3], [1.15, -4.35], [1.6, -5.0], [2.0, -7.0], [2.35, -10.6], [2.15, -11.0], [0, -11.2]], 0.01 * s, 40), M.thread);
  skirt.position.y = -cordLen; pivot.add(skirt);
  pivot.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return pivot;
}
function ridgedBlade(profile) {
  const pos = [];
  const P = profile.map(([y, w, t]) => ({ L: [-w, y, 0], F: [0, y, t], R: [w, y, 0], B: [0, y, -t] }));
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1];
    tri(a.L, a.F, b.L); tri(a.F, b.F, b.L);
    tri(a.F, a.R, b.F); tri(a.R, b.R, b.F);
    tri(a.L, b.L, a.B); tri(a.B, b.L, b.B);
    tri(a.R, a.B, b.R); tri(a.B, b.B, b.R);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
}
function bladeFinial() {
  const prof = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24, w = 0.05 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72)), 0.85); prof.push([u * 0.34, w, 0.003 + 0.017 * w / 0.05]); }
  const g = ridgedBlade(prof);
  const grp = new THREE.Group();
  const blade = new THREE.Mesh(g, M.blade); blade.position.y = 0.05; grp.add(blade);
  const sock = new THREE.Mesh(lathe([[0, 0], [1.25, 0], [1.25, 0.6], [1.7, 1.0], [1.9, 1.6], [1.4, 2.4], [0.9, 2.9], [1.1, 3.4], [0, 3.6]], 0.017), M.gold); grp.add(sock);
  grp.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return grp;
}
function sword() {
  const g = new THREE.Group();
  const prof = [];
  for (let i = 0; i <= 30; i++) { const y = i / 30, u = Math.max(0, (y - 0.8) / 0.2), w = 0.044 * (1 - 0.12 * y) * Math.sqrt(Math.max(0, 1 - u * u * (0.6 + 0.4 * u))); prof.push([y, Math.max(0, w), 0.002 + 0.011 * w / 0.044]); }
  const blade = new THREE.Mesh(ridgedBlade(prof), M.blade); g.add(blade);
  const gs = new THREE.Shape();
  gs.moveTo(-0.17, 0.012); gs.quadraticCurveTo(0, -0.02, 0.17, 0.012); gs.lineTo(0.19, -0.02); gs.quadraticCurveTo(0, -0.05, -0.19, -0.02); gs.lineTo(-0.17, 0.012);
  const gg = new THREE.ExtrudeGeometry(gs, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 3, curveSegments: 16 });
  gg.translate(0, 0, -0.01);
  const guard = new THREE.Mesh(gg, M.gold); g.add(guard);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.022, 0.2, 20), M.leather); grip.position.y = -0.13; g.add(grip);
  for (const y of [-0.035, -0.225]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.006, 10, 28), M.gold); ring.rotation.x = Math.PI / 2; ring.position.y = y; g.add(ring); }
  const cap = new THREE.Mesh(lathe([[0, 0], [1.6, 0.1], [2.4, -0.8], [2.6, -1.8], [1.8, -2.8], [0, -3.2]], 0.017), M.gold); cap.position.y = -0.235; g.add(cap);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), M.emerald); gem.scale.set(0.8, 1.15, 0.55); gem.position.set(0, -0.268, 0.03); g.add(gem);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function cordBetween(a, b, r) {
  const dir = new THREE.Vector3().subVectors(b, a), len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), M.goldSatin);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true; return m;
}
function keyLight(scene, pos, target, angle, intensity) {
  const k = new THREE.SpotLight(0xffd8a6, intensity, 0, angle, 0.75, 0);
  k.position.set(...pos); k.target.position.set(...target);
  k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.bias = -0.0004; k.shadow.normalBias = 0.02; k.shadow.radius = 5;
  k.shadow.camera.near = 1; k.shadow.camera.far = 14;
  scene.add(k, k.target); return k;
}

/* ───────── tribes and their flags ───────── */
const TRIBES = {
  gg: { field: '#022e15', sheen: '#34a65a', rim: 0x3ccf68, seam: 'rgba(140,220,160,.5)',
    silk: { lo: '#0b4a20', mid: '#25864a', hi: '#79d695', sheen: '#5fcf80' }, jewel: '#4fd27a', jewelSheen: '#a7f0bb' },
  ym: { field: '#120a04', sheen: '#93662a', rim: 0xffbf4d, seam: 'rgba(240,205,130,.5)',
    silk: { lo: '#5e400b', mid: '#b0842a', hi: '#f0cf74', sheen: '#e9c060' }, jewel: '#d8780f', jewelSheen: '#ffc879' },
};
function heroSpec(k) {
  const t = TRIBES[k];
  const art = k === 'gg'
    ? [{ crest: 'gg', x: 0.5, y: 0.47, w: 0.64, h: 0.52, fill: '#74e595', sheen: '#c4f7d1', lumK: 0.38, cordKind: 'gold', cord: 0.0048, pad: 0.009, raise: 0.86 }]
    : [{ crest: 'ym', x: 0.5, y: 0.47, w: 0.66, h: 0.54, fill: '#ffdc94', metal: true, lumK: 0.3, cordKind: 'antique', cord: 0.0055, pad: 0.008, raise: 0.86 }];
  return { w: 1.0, body: 1.5, fringe: 0.13, shape: 'tails3', px: 896, field: t.field, sheen: t.sheen, seam: t.seam, diaper: true, fringeKind: 'gold', art, fold: 2.3, seed: k === 'gg' ? 11 : 23 };
}
const ROLES = {
  leader: k => ({ w: 0.9, body: 1.28, fringe: 0.11, shape: 'tails3', px: 600, fringeKind: 'gold',
    art: [
      { glyph: 'crown', x: 0.5, y: 0.42, w: 0.6, fill: '#ffdc94', metal: true, cordKind: 'antique', cord: 0.005, pad: 0.007 },
      { glyph: 'crownJewels', x: 0.5, y: 0.42, w: 0.6, fill: TRIBES[k].jewel, sheen: TRIBES[k].jewelSheen, cord: 0, pad: 0.004, raise: 0.95 },
    ] }),
  coach: () => ({ w: 0.8, body: 1.06, fringe: 0.1, shape: 'point', px: 540, fringeKind: 'gold',
    art: [{ glyph: 'duel', x: 0.5, y: 0.44, w: 0.7, fill: '#ffdc94', metal: true, cordKind: 'antique', cord: 0.0048, pad: 0.007 }] }),
  elite: () => ({ w: 0.2, body: 1.0, fringe: 0, shape: 'swallow', px: 200, border: { m: 0.012, bw: 0.009, cw: 0.0028 },
    art: [{ glyph: 'star', x: 0.5, y: 0.26, w: 0.66, fill: '#ffdc94', metal: true, cordKind: 'antique', cord: 0.0026, pad: 0.004 }] }),
  members: k => ({ w: 0.68, body: 0.7, fringe: 0.1, shape: 'flat', px: 480, fringeKind: 'silk', borderKind: 'silk',
    art: [{ crest: k, x: 0.5, y: 0.53, w: 0.5, h: 0.66, fill: k === 'gg' ? '#74e595' : '#f0cf68', sheen: k === 'gg' ? '#c4f7d1' : '#fff3c4', lumK: 0.34, cord: 0, pad: 0.007 }] }),
};
function roleSpec(role, k) {
  const t = TRIBES[k], s = ROLES[role](k);
  return { ...s, field: t.field, sheen: t.sheen, seam: t.seam, silk: t.silk, seed: role.length * 7 + (k === 'gg' ? 1 : 2) };
}

/* ───────── views ───────── */
const views = [];
function addView(el, build) {
  const canvas = el.querySelector('canvas');
  const v = { el, canvas, ctx: canvas.getContext('2d'), visible: true, gust: 0.9, gustTarget: 0, ...build };
  views.push(v);
  new IntersectionObserver(es => { for (const e of es) v.visible = e.isIntersecting; if (v.visible) kick(); }, { rootMargin: '160px' }).observe(el);
  return v;
}

const FOV = 30, TAN = Math.tan(FOV / 2 * Math.PI / 180);

function buildStage(TEX) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 2, 0.1, 60);
  keyLight(scene, [-2.4, 3.5, 4.2], [0.2, -0.6, 0], 0.72, 3.9);
  const k2 = new THREE.SpotLight(0xffe2b8, 1.7, 0, 0.7, 0.8, 0); k2.position.set(3.0, 2.6, 3.8); k2.target.position.set(0.6, -0.6, 0); scene.add(k2, k2.target);
  const rimL = new THREE.DirectionalLight(TRIBES.gg.rim, 2.3); rimL.position.set(-4, 1.8, -2.6); scene.add(rimL);
  const rimR = new THREE.DirectionalLight(TRIBES.ym.rim, 2.0); rimR.position.set(4, 1.8, -2.6); scene.add(rimR);
  scene.add(new THREE.HemisphereLight(0x8a7a60, 0x0a0805, 0.35));
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), M.wall); wall.position.z = -0.62; wall.receiveShadow = true; scene.add(wall);

  const standards = {};
  for (const k of ['gg', 'ym']) {
    const sp = heroSpec(k), grp = new THREE.Group(), sgn = k === 'gg' ? -1 : 1;
    const b = makeBanner(sp, TEX.hero[k], k === 'gg' ? 0.13 : 0.71);
    b.mesh.position.set(0, -0.012, 0.04); grp.add(b.mesh);
    const bar = crossbar(sp.w + 0.1, 0.021); bar.position.set(0, -0.005, 0.04); grp.add(bar);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 5.0, 28), M.pole); pole.position.set(0, -2.1, -0.13); pole.castShadow = true; grp.add(pole);
    for (const y of [0.33, -0.06, -0.42]) { const band = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.035, 28), M.gold); band.position.set(0, y, -0.13); band.castShadow = true; grp.add(band); }
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.17), M.gold); arm.position.set(0, -0.005, -0.045); grp.add(arm);
    const fin = bladeFinial(); fin.position.set(0, 0.35, -0.13); fin.scale.setScalar(1.15); grp.add(fin);
    const tas = [];
    for (const s of [-1, 1]) { const t = tassel(1.25, 0.4); t.position.set(s * (sp.w / 2 + 0.035), -0.02, 0.05); grp.add(t); tas.push(t); }
    grp.rotation.y = -sgn * 0.17; grp.rotation.z = -sgn * 0.022;
    scene.add(grp);
    standards[k] = { grp, b, tas, sgn };
  }
  const swords = new THREE.Group();
  const sA = sword(), sB = sword();
  sA.rotation.z = 0.62; sB.rotation.z = -0.62; sA.position.z = 0.025; sB.position.z = -0.025;
  sA.position.y = sB.position.y = -0.42;
  swords.add(sA, sB); swords.scale.setScalar(0.78); swords.rotation.x = -0.32; swords.position.set(0, -0.58, 0.3); scene.add(swords);

  /* embers drifting up between the two kingdoms */
  const N = 120, pos = new Float32Array(N * 3), seed = new Float32Array(N * 4), r = rng(5);
  for (let i = 0; i < N; i++) { pos[i * 3] = (r() - 0.5) * 4.2; pos[i * 3 + 1] = -2.1 + r() * 0.6; pos[i * 3 + 2] = -0.2 + r() * 0.9; seed.set([r(), r(), r(), r()], i * 4); }
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); eg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const em = new THREE.ShaderMaterial({
    uniforms: { uTime: TIME, uScale: { value: 300 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aSeed; uniform float uTime; uniform float uScale; varying float vA; varying vec3 vC;
      void main(){ vec3 p = position; float life = fract(aSeed.x + uTime * (0.035 + 0.05 * aSeed.y));
        p.y += life * 2.9; p.x += sin(uTime * (0.5 + aSeed.z) + aSeed.w * 6.283) * 0.07 + life * 0.25 * (aSeed.z - 0.5);
        vA = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.55, 1.0, life)) * (0.55 + 0.45 * sin(uTime * 6.0 * (0.4 + aSeed.y) + aSeed.w * 20.0));
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = uScale * (0.35 + aSeed.y * 0.9) / -mv.z; vC = mix(vec3(1.0, 0.5, 0.14), vec3(1.0, 0.84, 0.45), aSeed.z); }`,
    fragmentShader: `varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); a *= a; gl_FragColor = vec4(vC * a * vA * 1.6, a * vA); }`,
  });
  const embers = new THREE.Points(eg, em); embers.frustumCulled = false; scene.add(embers);

  let hx = 0, ptr = { x: 0, y: 0 }, sm = { x: 0, y: 0 };
  return {
    scene, cam, em, standards,
    pointer(x, y) { ptr.x = x; ptr.y = y; },
    layout(aspect, hPx) {
      const top = 0.8, bot = -1.76, vh = (top - bot) * 1.05;
      const halfW = aspect < 1.3 ? 1.68 : 2.05;   /* phones: frame tighter so the flags fill the width */
      const Dv = (vh / 2) / TAN, Dh = halfW / (TAN * aspect), D = Math.max(Dv, Dh);
      const hw = D * TAN * aspect;
      hx = Math.max(1.0, hw * 0.44);
      standards.gg.grp.position.x = -hx; standards.ym.grp.position.x = hx;
      cam.aspect = aspect; cam.userData.D = D; cam.userData.mid = (top + bot) / 2 + (D - Dv) * TAN * 0.0;
      cam.updateProjectionMatrix();
      em.uniforms.uScale.value = hPx * 0.05;
    },
    update(t, dt, v) {
      const k = 1 - Math.exp(-dt * 2.5);
      sm.x += (ptr.x - sm.x) * k; sm.y += (ptr.y - sm.y) * k;
      const D = cam.userData.D, mid = cam.userData.mid;
      cam.position.set(sm.x * 0.16, mid + 0.05 - sm.y * 0.06, D); cam.lookAt(sm.x * 0.05, mid, 0);
      for (const key of ['gg', 'ym']) {
        const s = standards[key], g = s.b.U.uGust;
        g.value += ((v.gustOf?.[key] ?? 0) + v.gust - g.value) * (1 - Math.exp(-dt * 2.2));
        s.tas.forEach((p, i) => { p.rotation.z = Math.sin(t * 0.9 + i * 1.7 + s.sgn) * 0.05 * (1 + g.value); p.rotation.x = Math.sin(t * 0.7 + i) * 0.06 * (1 + g.value); });
      }
      sA.parent.rotation.y = Math.sin(t * 0.35) * 0.12; swords.position.y = -0.58 + Math.sin(t * 0.6) * 0.012;
    },
  };
}

function buildRole(role, TEX) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 0.8, 0.1, 40);
  keyLight(scene, [-1.15, 1.95, 3.0], [0.05, -0.62, 0], 0.6, 3.5);
  const fill = new THREE.SpotLight(0xffe6c2, 1.1, 0, 0.7, 0.9, 0); fill.position.set(1.5, 1.2, 2.6); fill.target.position.set(0, -0.6, 0); scene.add(fill, fill.target);
  const rim = new THREE.DirectionalLight(TRIBES.gg.rim, 1.6); rim.position.set(0, 1.4, -2.6); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0x8a7a60, 0x0a0805, 0.3));
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), M.wall); wall.position.z = -0.34; wall.receiveShadow = true; scene.add(wall);

  const ringY = 0.38, groups = {}, banners = {}, tassels = [];
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0075, 12, 32), M.gold); ring.position.set(0, ringY + 0.012, 0.04); ring.castShadow = true; scene.add(ring);
  function build(k) {
    const grp = new THREE.Group(); groups[k] = grp; banners[k] = [];
    /* shorter flags hang on longer cords, so every niche is filled and the cut of the flag tells the rank */
    const drop = { leader: 0, coach: 0.1, elite: 0.16, members: 0.27 }[role], top = ringY + drop;
    grp.position.y = -drop;
    if (role === 'elite') {
      const rodLen = 1.04, bar = crossbar(rodLen, 0.014); bar.position.set(0, 0, 0.04); grp.add(bar);
      for (let i = 0; i < 4; i++) {
        const sp = roleSpec('elite', k), b = makeBanner(sp, TEX[k].elite, 0.2 + i * 0.37);
        b.mesh.position.set((i - 1.5) * 0.248, -0.008, 0.04); grp.add(b.mesh); banners[k].push(b);
      }
      for (const s of [-1, 1]) grp.add(cordBetween(new THREE.Vector3(s * rodLen / 2.1, 0, 0.04), new THREE.Vector3(0, top, 0.04), 0.004));
    } else {
      const sp = roleSpec(role, k), b = makeBanner(sp, TEX[k][role], role === 'leader' ? 0.4 : role === 'coach' ? 0.9 : 1.6);
      b.mesh.position.set(0, -0.01, 0.04); grp.add(b.mesh); banners[k].push(b);
      const len = sp.w + 0.08, r = role === 'members' ? 0.014 : 0.018;
      const bar = crossbar(len, r); bar.position.set(0, 0, 0.04); grp.add(bar);
      for (const s of [-1, 1]) grp.add(cordBetween(new THREE.Vector3(s * (sp.w / 2 - 0.01), 0.005, 0.04), new THREE.Vector3(0, top, 0.04), 0.0042));
      if (role !== 'members') for (const s of [-1, 1]) { const t = tassel(role === 'leader' ? 1.05 : 0.95, role === 'leader' ? 0.34 : 0.28); t.position.set(s * (sp.w / 2 + 0.03), -0.012, 0.05); grp.add(t); tassels.push({ t, k }); }
    }
    scene.add(grp);
  }
  let tribe = 'gg';
  const setTribe = k => {
    if (!TEX[k][role]) return false;
    if (!groups[k]) build(k);
    tribe = k; for (const key in groups) groups[key].visible = key === k; rim.color.setHex(TRIBES[k].rim);
    return true;
  };
  setTribe('gg');
  return {
    scene, cam, setTribe,
    layout(aspect) {
      const vh = 1.86, D = (vh / 2) / TAN, cy = ringY + 0.03 - vh / 2;
      cam.aspect = aspect; cam.position.set(0, cy, D); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix();
    },
    update(t, dt, v) {
      for (const b of banners[tribe]) b.U.uGust.value += (v.gust + v.gustTarget - b.U.uGust.value) * (1 - Math.exp(-dt * 2.4));
      const g = banners[tribe][0].U.uGust.value;
      tassels.forEach(({ t: p, k }, i) => { if (k !== tribe) return; p.rotation.z = Math.sin(t * 0.95 + i * 1.9) * 0.05 * (1 + g); p.rotation.x = Math.sin(t * 0.72 + i) * 0.06 * (1 + g); });
    },
  };
}

/* ───────── frame loop ───────── */
let last = 0, running = false, T = STILL_T;
function renderView(v, dt) {
  const r = v.el.getBoundingClientRect(), dpr = DPR();
  const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
  if (v.canvas.width !== w || v.canvas.height !== h) { v.canvas.width = w; v.canvas.height = h; }
  if (w > bufW || h > bufH) { bufW = Math.max(bufW, w); bufH = Math.max(bufH, h); renderer.setSize(bufW, bufH, false); }
  v.layout(w / h, h);
  v.update(T, dt, v);
  renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h);
  renderer.render(v.scene, v.cam);
  v.ctx.clearRect(0, 0, w, h);
  v.ctx.drawImage(renderer.domElement, 0, bufH - h, w, h, 0, 0, w, h);
}
function frame(now) {
  const dt = Math.min(1 / 30, Math.max(0, (now - (last || now)) / 1000)); last = now;
  const still = REDUCE.matches;
  if (!still) T += dt; else T = STILL_T;
  TIME.value = T;
  for (const v of views) {
    v.gust += (0 - v.gust) * (1 - Math.exp(-dt * (still ? 60 : 0.9)));     /* the settle after load */
    if (v.visible) renderView(v, still ? 1 : dt);
  }
  if (!still && !document.hidden) requestAnimationFrame(frame); else running = false;
}
function kick() { if (running || !renderer) return; running = true; last = 0; requestAnimationFrame(frame); }

/* ───────── boot ───────── */
async function boot() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  } catch (e) { document.documentElement.classList.add('no-gl'); return; }
  renderer.setPixelRatio(1); renderer.setSize(2, 2, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setScissorTest(true); renderer.setClearColor(0x000000, 0);
  ENV = buildEnv(); materials();

  const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const [dragon, lion] = await Promise.all([load('../assets/tribes/crest-dragon-green.png'), load('../assets/tribes/crest-lion-gold.png')]);
  const crests = { gg: dragon, ym: lion };
  const breathe = () => new Promise(r => setTimeout(r, 0));
  const times = {}, timed = (name, fn) => { const a = performance.now(), out = fn(); times[name] = Math.round(performance.now() - a); return out; };
  const TEX = { hero: {}, gg: {}, ym: {} };
  TEX.hero.gg = timed('hero-gg', () => bake(heroSpec('gg'), crests)); await breathe();
  TEX.hero.ym = timed('hero-ym', () => bake(heroSpec('ym'), crests)); await breathe();

  const stageEl = document.querySelector('[data-view="stage"]');
  if (stageEl) {
    const st = buildStage(TEX);
    const v = addView(stageEl, st);
    v.gustOf = { gg: 0, ym: 0 };
    const host = stageEl.closest('.war') || stageEl;
    host.addEventListener('pointermove', e => {
      const r = stageEl.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 2 - 1, y = ((e.clientY - r.top) / r.height) * 2 - 1;
      st.pointer(x, y);
      v.gustOf.gg = x < -0.1 ? 0.8 : 0; v.gustOf.ym = x > 0.1 ? 0.8 : 0;
    });
    host.addEventListener('pointerleave', () => { st.pointer(0, 0); v.gustOf.gg = v.gustOf.ym = 0; });
    host.addEventListener('pointerdown', () => { v.gust = Math.max(v.gust, 0.9); kick(); });
  }
  running = true; requestAnimationFrame(frame);
  for (const role of ['leader', 'coach', 'elite', 'members']) { TEX.gg[role] = timed('gg-' + role, () => bake(roleSpec(role, 'gg'), crests)); await breathe(); }
  for (const el of $$('[data-view^="role-"]')) {
    const role = el.dataset.view.slice(5), rv = buildRole(role, TEX), v = addView(el, rv);
    const card = el.closest('.niche') || el;
    card.addEventListener('pointerenter', () => { v.gustTarget = 0.85; kick(); });
    card.addEventListener('pointerleave', () => { v.gustTarget = 0; });
    card.addEventListener('pointerdown', () => { v.gust = Math.max(v.gust, 0.9); kick(); });
  }
  const ymReady = (async () => { for (const role of ['leader', 'coach', 'elite', 'members']) { await breathe(); TEX.ym[role] = timed('ym-' + role, () => bake(roleSpec(role, 'ym'), crests)); } })();
  for (const b of $$('[data-tribe]')) b.addEventListener('click', async () => {
    const k = b.dataset.tribe;
    if (k === 'ym') await ymReady;
    $$('[data-tribe]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    document.querySelector('.court')?.setAttribute('data-tribe', k);
    for (const v of views) if (v.setTribe) { v.setTribe(k); v.gust = Math.max(v.gust, 0.6); }
    kick(); if (REDUCE.matches) requestAnimationFrame(frame);
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  REDUCE.addEventListener?.('change', () => kick());
  addEventListener('resize', () => { if (REDUCE.matches) requestAnimationFrame(frame); else kick(); });
  document.documentElement.classList.add('gl-ready');
  window.__standards = { renderer, views, times };
  kick();
}
boot().catch(err => { console.error(err); document.documentElement.classList.add('no-gl'); });
