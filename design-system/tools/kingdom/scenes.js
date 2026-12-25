import * as THREE from "three";
import * as K from "./kit.js";
import * as R from "./relics.js";
const { V } = K;
const RELIC = {
  a1: () => [R.rockSword(), 0, 1], a2: () => [R.crossed(), 0.6, 1.02], a3: (f) => [R.pennant(f), 1.2, 0.98], a4: () => [R.chalice(), 0, 1.24], a5: (f, lit) => [R.brazier(lit), 0, 1.02], a6: () => [R.helm(), 0, 1.1, -0.42], a7: (f) => [R.tribeShield(f), 0.0, 1.03, 0.14],
  a8: () => { const g = R.cushion(0.94); g.rotation.y = 0.5; const h = new THREE.Group(), c = R.crown(); c.position.y = 0.155; c.scale.setScalar(1.12); c.rotation.x = 0.07; h.add(g, c); return [h, 0, 0.88]; },
};
/** A relic cut out on its own, trimmed and stood on the bottom edge. The page draws whatever goes behind it. */
export function relic(id, files, sc = 1, lit = true) {
  const n = Math.round(1100 * sc), st = K.stage(n, n, { exposure: 1.12, env: 0.85, alpha: true }), s = st.scene;
  const [o, y, k, ry = 0] = RELIC[id](files, lit); o.position.set(0, y, 0); o.scale.setScalar(k); o.rotation.y += ry; s.add(o);
  if (id === "a5" && lit) { K.fire(s, V(0, 0.63, 0.02), 0.62, false); const l = new THREE.PointLight(0xff8a30, 2.4, 5, 1.7); l.position.set(0, 0.95, 0.4); s.add(l); }
  K.spot(s, V(-1.7, 3.2, 2.7), V(0, 0.65, 0), 0xfff0d4, 46, 0.3); K.spot(s, V(2.1, 1.5, 2.2), V(0, 0.6, 0), 0xffd9a0, 13, 0.34); K.spot(s, V(1.5, 2.3, -1.0), V(0, 0.7, 0), 0xdff5e4, 26, 0.45); K.spot(s, V(-1.6, 1.8, -1.0), V(0, 0.7, 0), 0xffe0a8, 20, 0.45);
  const c = st.out(K.camera(23, 1, V(0, 0.98, 4.2), V(0, 0.66, 0))), d = c.getContext("2d").getImageData(0, 0, n, n).data; let x0 = n, x1 = 0, y0 = n, y1 = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (d[(j * n + i) * 4 + 3] > 90) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
  const q = document.createElement("canvas"), m = Math.round(860 * sc), pad = m * 0.02, z = Math.min((m - pad * 2) / (x1 - x0), (m - pad * 2) / (y1 - y0), 1.05); q.width = q.height = m; const g = q.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(c, m / 2 - ((x0 + x1) / 2) * z, m - pad - y1 * z, n * z, n * z); return q;
}
/** One gatehouse. lit: torches burning and the hall inside glowing. dark: moonlight only. tall: the phone cut, same castle with the doorway centred and bare wall above it for the words. */
export function gate(id, lit, files, sc = 1, tall = false) {
  K.dim(0.62);
  let z0 = 0.16; const W = Math.round((tall ? 560 : 1080) * sc), H = Math.round((tall ? 824 : 640) * sc), st = K.stage(W, H, { exposure: lit ? 1.02 : 0.95, env: lit ? 0.5 : 0.3, alpha: true }), s = st.scene, ax = 0.86, x0 = tall ? ax - 0.9 : -1.72, x1 = tall ? ax + 0.9 : 1.72, y1 = tall ? 2.24 : 1.62;
  K.wall(s, { x0, x1, y0: -0.1, y1, arches: [{ x: ax, w: 1.0, spring: 0.5, base: -0.1, band: 0.12 }], merlon: { w: 0.265, h: 0.2 }, depth: 0.5 }); K.mesh(new K.Box(2, 2, 0.05), new THREE.MeshStandardMaterial({ color: '#04140a', roughness: 1 }), V(ax, 0.8, -0.53), s);
  for (const [y, h] of [[y1 - 0.02, 0.06], [0.0, 0.08]]) for (let x = x0; x < x1 - 0.02; x += 0.43) if (y > 1 || Math.abs(x + 0.215 - ax) > 0.62) K.mesh(new K.Box(0.42, h, 0.1), K.materials().trim, V(x + 0.215, y, 0.03), s);
  const top = K.plinth(s, ax, 0.42, 0.66, 0.1), put = (g, y, k, ry = 0) => { g.position.set(ax, top + y, z0); g.scale.multiplyScalar(k); g.rotation.y = ry; s.add(g); };
  // The symbol stands in front of a glowing doorway and carries the brightest light in the picture.
  const glow = document.createElement("canvas"); glow.width = glow.height = 256; const gx = glow.getContext("2d"), gr = gx.createRadialGradient(128, 138, 6, 128, 138, 128); for (const [o, c] of lit ? [[0, "#F3DB7A"], [0.22, "#D29C27"], [0.5, "#6D4913"], [0.8, "#1C1303"], [1, "#080B09"]] : [[0, "#8AD99A"], [0.28, "#259F3C"], [0.62, "#024B18"], [1, "#011A08"]]) gr.addColorStop(o, c); gx.fillStyle = gr; gx.fillRect(0, 0, 256, 256); const gt = new THREE.CanvasTexture(glow); gt.colorSpace = THREE.SRGBColorSpace;
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: gt, color: new THREE.Color().setScalar(lit ? 0.85 : 0.5) })); door.position.set(ax, 0.66, -0.49); s.add(door);
  if (id === "achievements") put(R.chalice(), 0, 1.16, 0.12);
  if (id === "projects") { put(K.anvil(), 0, 1.0, 0.25); const w = R.sword(1.08, 0.07); w.position.set(ax + 0.03, top + 0.94, z0 + 0.02); w.rotation.y = 0.3; w.scale.setScalar(0.9); s.add(w); }
  if (id === "matches") { z0 = 0.34; put(R.crossed(), 0.6, 0.98, -0.06); };
  K.torch(s, tall ? 0.09 : 0.07, 0.84, 0.02, { lit, s: 0.98, power: 0.95 }); K.torch(s, 1.62, 0.84, 0.02, { lit, s: 0.98, power: 0.95, shadow: false });
  K.spot(s, V(ax - 1.0, 1.9, 2.8), V(ax, 0.62, z0), 0xfff0d4, lit ? 44 : 30, 0.2); K.spot(s, V(ax + 1.1, 1.0, 2.6), V(ax, 0.55, z0), 0xffdca0, lit ? 22 : 13, 0.2);
  if (lit) K.sun(s, V(-3, 3.4, 2.4), V(0, 0.7, 0), 0xffe9c8, 0.75); else K.sun(s, V(-2.6, 3.4, 2.2), V(0, 0.7, 0), 0xcfe6d6, 1.0);
  return st.out(tall ? K.camera(16, W / H, V(ax, 1.297, 9.35), V(ax, 1.232, 0)) : K.camera(16, W / H, V(0, 0.98, 7.05), V(0, 0.915, 0)));
}
