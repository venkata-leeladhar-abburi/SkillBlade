import * as T from "three";
import { FOG, SKY, shared } from "./surface";

export const NOISE = /* glsl */ `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y); }
float fb(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return v; }`;
const PASS = /* glsl */ `varying vec3 vW; varying vec2 vU; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const add = { transparent: true, depthWrite: false, blending: T.AdditiveBlending } as const;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** The far view. It follows the camera, so it never gets closer. */
export function dome() {
  const m = new T.Mesh(
    new T.SphereGeometry(900, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { ...shared },
      vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.); }`,
      fragmentShader: `varying vec3 vD; ${SKY} void main(){ gl_FragColor = vec4(skyAt(normalize(vD), smoothstep(-.40, -.50, normalize(vD).y) * 7.), 1.); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = -10;
  return m;
}

export function lava(kind: "pool" | "fall" | "blaze" | "vein") {
  const body = {
    pool: `vec2 p = vW.xz * .30; p.y += uTime * .05; vec2 w = vec2(fb(p + uTime * .03), fb(p + 7.3 - uTime * .025)); float n = fb(p * 1.3 + w * 1.9); float cr = smoothstep(.36, .66, n); float vein = pow(1. - abs(fb(p * 2.3 + w * 2.6) * 2. - 1.), 7.); float e = max(1. - cr, vein * .85); vec3 c = mix(vec3(.014, .008, .007), vec3(1., .13, .012) * 2.3, smoothstep(.12, .62, e)); c += vec3(1., .52, .13) * 5.5 * pow(smoothstep(.48, 1., e), 2.);`,
    fall: `vec2 p = vec2(vU.x * 3.2, vU.y * 5.5 + uTime * .85); float n = fb(p * vec2(1.7, .8) + fb(p * 1.3) * 1.2); float s = fb(vec2(vU.x * 15., vU.y * 2.2 + uTime * 1.3)); float ed = smoothstep(0., .12, vU.x + (s - .5) * .13) * smoothstep(0., .12, 1. - vU.x + (s - .5) * .13); if (ed < .25) discard; float e = n * .75 + s * .5; vec3 c = mix(vec3(.55, .045, .004), vec3(1., .22, .022) * 2.8, smoothstep(.32, .6, e)); c += vec3(1., .60, .20) * 7. * pow(smoothstep(.52, .9, e), 2.); c += vec3(1., .45, .12) * 5. * smoothstep(.10, .0, vU.y);`,
    // a round fire that turns like the Blader mark
    blaze: `vec2 q = (vU - .5) * 2.; float r = length(q); float a = atan(q.y, q.x) + r * 2.6 - uTime * .22; vec2 p = vec2(cos(a), sin(a)) * r * 2.6; float n = fb(p + fb(p * 1.6 - uTime * .12) * 1.4 + 9.); float n2 = fb(p * 3.1 - uTime * .2); float e = n * 1.1 + n2 * .35 - .28 + (1. - r) * .55; vec3 c = mix(vec3(.10, .006, .001), vec3(1., .10, .004) * 2.4, smoothstep(.12, .68, e)); c += vec3(1., .40, .04) * 5.2 * pow(smoothstep(.46, 1.2, e), 2.); c += vec3(1., .62, .20) * 5. * exp(-r * r * 9.) * (.35 + uMix);`,
    // fire running through the cuts in the floor
    vein: `float t = 1. - vU.y; float w = abs(vU.x - .5) * 2.; float n = fb(vW.xz * 1.6 + vec2(uTime * .10, -uTime * .16)); float n2 = fb(vW.xz * 5. - uTime * .3); float on = smoothstep(uRun + .02, uRun - .10, t + (n2 - .5) * .10); float e = (n * .8 + n2 * .45) * (1.15 - w * w * .55); vec3 hot = mix(vec3(.55, .02, .001), vec3(1., .10, .003) * 2.7, smoothstep(.22, .62, e)); hot += vec3(1., .42, .05) * 6. * pow(smoothstep(.55, .95, e), 2.); hot += vec3(1., .7, .3) * 6. * exp(-pow((t - uRun) * 16., 2.)) * step(.001, uRun) * step(uRun, 1.02); vec3 c = mix(vec3(.012, .010, .010) + vec3(.35, .05, .008) * smoothstep(.62, .75, n2), hot, on);`,
  }[kind];
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...shared, uGain: { value: 1 }, uRun: { value: 0 } },
    vertexShader: PASS,
    fragmentShader: `varying vec3 vW; varying vec2 vU; uniform float uGain, uRun; ${SKY}${FOG}${NOISE} void main(){ ${body} gl_FragColor = vec4(fogged(c * uGain * (.72 + .55 * uMix), vW), 1.); }`,
  });
}
export const water = () =>
  new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { ...shared },
    vertexShader: PASS,
    fragmentShader: `varying vec3 vW; varying vec2 vU; ${SKY}${FOG}${NOISE} void main(){ float t = uTime; float s = fb(vec2(vU.x * 9., vU.y * 5. - t * 1.1)), q = fb(vec2(vU.x * 22., vU.y * 9. - t * 1.9)); float w = .5 - abs(vU.x - .5); float ed = smoothstep(.0, .16, w + (s - .55) * .22); float a = ed * smoothstep(.30, .62, s * .7 + q * .5) * (1. - smoothstep(.45, .98, vU.y)); vec3 c = mix(vec3(.42, .62, .54), vec3(1.25, 1.22, 1.08), smoothstep(.4, .75, s * .6 + q * .55)); gl_FragColor = vec4(fogged(c, vW), a * .94); }`,
  });

/** Long green banners with a gold border and the brand diamonds woven in. */
export const banner = () =>
  new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...shared },
    vertexShader: `varying vec3 vW; varying vec2 vU; uniform float uTime; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); float k = 1. - uv.y; float s = sin(uTime * 1.25 + uv.y * 5. + w.z * .5) * .16 + sin(uTime * 2.1 + uv.y * 9. + uv.x * 3. + w.z) * .06; w.x += sign(w.x) * k * (.10 + s) + sin(uv.x * 19. + uv.y * 2.) * .025; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vW; varying vec2 vU; uniform vec3 uSunA, uSunB, uUp; ${SKY}${FOG} void main(){ vec2 p = vec2((vU.x - .5) * 2.1, vU.y * 5.4); float tip = .55 * (1. - abs(p.x) / 1.05); float y = p.y - .55 + tip; if (y < 0.) discard; vec3 N = normalize(cross(dFdx(vW), dFdy(vW))); if (dot(N, cameraPosition - vW) < 0.) N = -N; vec3 sun = mix(uSunA, uSunB, uMix); float d = dot(N, uSunDir); vec3 L = uUp * (.8 + .2 * N.y) + sun * (max(d, 0.) * .9 + .5 * max(-d, 0.)); float e = min(y * .8, min(1.05 - abs(p.x), 5.4 - p.y)); float g = step(.05, e) * step(e, .13) + step(.17, e) * step(e, .19); vec2 q = vec2(p.x + p.y, p.x - p.y) * 1.55; vec2 f = abs(fract(q) - .5); float lat = step(.45, max(f.x, f.y)) + step(f.x + f.y, .13); float mid = p.y - 3.1; float dia = abs(p.x) * 1.25 + abs(mid) * .8; float in_ = step(.24, e); g += lat * in_ * step(.98, dia); g += step(abs(dia - .86), .045); float st = min(abs(p.x), abs(mid)) * 2.2 + max(abs(p.x), abs(mid)); g += step(st, .52) * step(.12, length(vec2(p.x, mid))); g = clamp(g, 0., 1.); vec3 c = mix(vec3(.010, .155, .050), vec3(.80, .52, .16), g) * L * (.92 + .08 * sin(vU.y * 900.)); gl_FragColor = vec4(fogged(c, vW), 1.); }`,
  });

/** Endless dust, embers, leaves or wind: a small box of particles that wraps round the camera. */
export function motes(kind: "ember" | "dust" | "leaf" | "gold" | "wind" | "petal", n: number) {
  const P = {
    ember: { box: [26, 15, 34], vel: [0.35, 1.5, 0.3], size: [1.2, 4.2], a: [1, 0.3, 0.05], b: [1, 0.72, 0.3], gain: 5, add: true },
    dust: { box: [26, 8, 30], vel: [0.22, 0.05, 0.12], size: [1.2, 4.5], a: [0.7, 0.68, 0.6], b: [1, 0.8, 0.5], gain: 0.55, add: true },
    leaf: { box: [40, 26, 60], vel: [2.6, -1.1, 3.2], size: [9, 22], a: [0.03, 0.30, 0.07], b: [0.72, 0.52, 0.10], gain: 1, add: false },
    petal: { box: [34, 22, 46], vel: [0.7, -0.75, 0.5], size: [5, 13], a: [1.25, 0.82, 0.26], b: [1.5, 1.42, 1.25], gain: 1, add: false },
    gold: { box: [24, 12, 32], vel: [0.12, 0.22, 0.1], size: [1.3, 4.6], a: [1, 0.62, 0.2], b: [1, 0.86, 0.5], gain: 3.2, add: true },
    wind: { box: [30, 18, 90], vel: [0, 0, 46], size: [1, 2], a: [1, 1, 0.9], b: [1, 0.95, 0.75], gain: 0.5, add: true },
  }[kind];
  const g = new T.InstancedBufferGeometry();
  const q = new T.PlaneGeometry(1, 1);
  g.index = q.index;
  g.setAttribute("position", q.attributes.position);
  const s = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i++) s[i] = Math.random();
  g.setAttribute("s", new T.InstancedBufferAttribute(s, 4));
  g.instanceCount = n;
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: P.add ? T.AdditiveBlending : T.NormalBlending,
    defines: { [kind === "petal" ? "LEAF" : kind.toUpperCase()]: "" },
    uniforms: { ...shared, uBox: { value: new T.Vector3(...P.box) }, uVel: { value: new T.Vector3(...P.vel) }, uSize: { value: new T.Vector2(...P.size) }, uA: { value: new T.Color(...P.a) }, uB: { value: new T.Color(...P.b) }, uGain: { value: P.gain }, uShow: { value: 1 } },
    vertexShader: `attribute vec4 s; uniform float uTime; uniform vec3 uBox, uVel; uniform vec2 uSize, uRes; varying vec2 vQ; varying float vF, vS; varying vec3 vW;
    void main(){ vec3 p = s.xyz * uBox + uVel * uTime * (.5 + s.w); p += vec3(sin(uTime * (.5 + s.x) + s.y * 40.), sin(uTime * (.4 + s.z) + s.x * 50.), cos(uTime * (.6 + s.y) + s.w * 30.)) * .55; p = mod(p - cameraPosition, uBox) - uBox * .5; vec3 e = abs(p) / (uBox * .5); vF = smoothstep(1., .72, max(e.x, max(e.y, e.z))) * smoothstep(.5, 1.6, length(p)); vS = s.w; vQ = position.xy * 2.; vec3 w = p + cameraPosition; vW = w; float z = mix(uSize.x, uSize.y, s.w * s.w) * .008; vec4 v = viewMatrix * vec4(w, 1.);
    #ifdef LEAF
      float a = uTime * (1.2 + s.x * 2.) + s.y * 6.3, b = uTime * (.9 + s.z) + s.x * 6.3; vec2 o = position.xy * vec2(1., .5); vec3 l = vec3(o.x * cos(a) - o.y * sin(a), (o.x * sin(a) + o.y * cos(a)) * cos(b), (o.x * sin(a) + o.y * cos(a)) * sin(b)); v.xyz += l * z * 2.; 
    #elif defined(WIND)
      v = viewMatrix * vec4(w + vec3(0., 0., position.y * (2.5 + 5. * s.w)), 1.); v.x += position.x * .022;
    #else
      v.xy += position.xy * z * 2.;
    #endif
    gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying vec2 vQ; varying float vF, vS; varying vec3 vW; uniform vec3 uA, uB; uniform float uGain, uShow; ${SKY}${FOG} void main(){ float a;
    #ifdef LEAF
      float r = abs(vQ.y) - (1. - vQ.x * vQ.x) * .8; if (r > 0. || uShow * vF < .3) discard; gl_FragColor = vec4(fogged(mix(uA, uB, step(.62, vS)) * (.8 + .5 * vQ.x) * uGain, vW), 1.); return;
    #elif defined(WIND)
      a = max(0., 1. - abs(vQ.x)) * max(0., 1. - vQ.y * vQ.y);
    #else
      a = pow(max(0., 1. - length(vQ)), 1.7);
    #endif
    a *= vF * uShow;
    #ifdef EMBER
      a *= .55 + .45 * sin(uTime * (6. + vS * 9.) + vS * 60.);
    #endif
    gl_FragColor = vec4(mix(uA, uB, vS) * uGain, a); }`,
  });
  const o = new T.Mesh(g, m);
  o.frustumCulled = false;
  o.renderOrder = 5;
  return o;
}

/** Soft lights: lanterns, braziers and stars near the ground. on[i] is how awake each one is. */
export function glows(at: number[][], color: T.ColorRepresentation, size: number, flame = false) {
  const n = at.length;
  const g = new T.InstancedBufferGeometry();
  const q = new T.PlaneGeometry(1, 1);
  g.index = q.index;
  g.setAttribute("position", q.attributes.position);
  g.setAttribute("at", new T.InstancedBufferAttribute(new Float32Array(at.flatMap((p) => [p[0], p[1], p[2], p[3] ?? 1])), 4));
  const on = new T.InstancedBufferAttribute(new Float32Array(n).fill(0), 1);
  on.setUsage(T.DynamicDrawUsage);
  g.setAttribute("on", on);
  g.instanceCount = n;
  const m = new T.ShaderMaterial({
    ...add,
    uniforms: { ...shared, uC: { value: new T.Color(color) }, uS: { value: size } },
    vertexShader: `attribute vec4 at; attribute float on; uniform float uS, uTime; varying vec2 vQ; varying float vO, vI; varying vec3 vW; void main(){ vQ = position.xy * 2.; vO = on; vI = at.x * 3.1 + at.z; vW = at.xyz; vec4 v = viewMatrix * vec4(at.xyz, 1.); ${flame ? "v.xyz += vec3(position.x * .95, (position.y + .32) * 1.75, 0.) * at.w * uS;" : "v.xy += position.xy * uS * at.w * (.94 + .06 * sin(uTime * 7. + vI)); v.z += .25;"} gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying vec2 vQ; varying float vO, vI; varying vec3 vW; uniform vec3 uC; uniform float uTime; ${NOISE} void main(){ if (vO < .01) discard; ${
      flame
        ? `vec2 p = vQ * .5 + .5; float n = fb(vec2(p.x * 3.2 + vI, p.y * 2.4 - uTime * 1.9)); float n2 = fb(vec2(p.x * 6. - vI, p.y * 4.4 - uTime * 3.)); float x = (p.x - .5) * 2. + (n - .5) * 1.05 * p.y; float w = .62 * pow(max(0., 1. - p.y), .62) * smoothstep(0., .13, p.y); float e = smoothstep(0., .34, w - abs(x) + (n2 - .5) * .34 * (p.y + .2)); vec3 c = mix(vec3(1., .10, .008) * 1.6, vec3(1., .52, .13) * 4.6, smoothstep(.15, .95, e * (1.2 - p.y * .8))); gl_FragColor = vec4(c * e * vO, 1.);`
        : `float r = length(vQ); float a = pow(max(0., 1. - r), 2.6) * .34 + exp(-r * r * 90.) * 2.8; gl_FragColor = vec4(uC * a * vO, 1.);`
    } }`,
  });
  const o = new T.Mesh(g, m);
  o.frustumCulled = false;
  o.renderOrder = 4;
  return { mesh: o, on };
}

/** Rendered cloud pictures hung in depth. They fade out before the camera reaches them. */
export function clouds(tex: T.Texture[], at: number[][], o: { tint?: [number, number, number]; tintB?: [number, number, number]; alpha?: number; near?: number; drift?: number } = {}) {
  const G = new T.Group();
  tex.forEach((map, k) => {
    const mine = at.filter((_, i) => i % tex.length === k);
    const g = new T.InstancedBufferGeometry();
    const q = new T.PlaneGeometry(1, 0.41);
    g.index = q.index;
    g.setAttribute("position", q.attributes.position);
    g.setAttribute("uv", q.attributes.uv);
    mine.sort((a, b) => a[2] - b[2]);
    g.setAttribute("at", new T.InstancedBufferAttribute(new Float32Array(mine.flatMap((p) => p.slice(0, 4))), 4));
    g.instanceCount = mine.length;
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...shared, uTex: { value: map }, uTA: { value: new T.Color(...(o.tint ?? [1, 1, 1])) }, uTB: { value: new T.Color(...(o.tintB ?? o.tint ?? [1, 1, 1])) }, uAl: { value: o.alpha ?? 0.9 }, uNear: { value: o.near ?? 10 }, uDr: { value: o.drift ?? 1 } },
      vertexShader: `attribute vec4 at; uniform float uTime, uDr; varying vec2 vU; varying vec3 vW; varying float vD; void main(){ float h = fract(sin(at.x * 12.9 + at.z * 78.2) * 43758.5); vU = h > .5 ? uv : vec2(1. - uv.x, uv.y); vec3 p = at.xyz; p.x += sin(uTime * .05 * uDr + h * 6.3) * at.w * .10; vec3 f = normalize(vec3(cameraPosition.x - p.x, 0., cameraPosition.z - p.z)), r = vec3(f.z, 0., -f.x); vec3 w = p + r * position.x * at.w + vec3(0., position.y * at.w, 0.); vW = w; vD = length(cameraPosition - p); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      fragmentShader: `varying vec2 vU; varying vec3 vW; varying float vD; uniform sampler2D uTex; uniform vec3 uTA, uTB; uniform float uAl, uNear; ${SKY}${FOG} void main(){ vec4 t = texture2D(uTex, vU); float a = t.a * uAl * smoothstep(uNear * .35, uNear * 1.5, vD); vec2 e = smoothstep(vec2(0.), vec2(.10, .16), vU) * smoothstep(vec2(0.), vec2(.10, .16), 1. - vU); a *= e.x * e.y; if (a < .004) discard; vec3 c = pow(t.rgb, vec3(2.2)) * mix(uTA, uTB, uMix); gl_FragColor = vec4(fogged(c, vW), a); }`,
    });
    const mesh = new T.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2 + k * 0.1;
    G.add(mesh);
  });
  return G;
}

/** Tall moor grass: silver before sunrise, green and gold after. */
export function grass(n: number, ground: (x: number, z: number) => number, clear: (x: number, z: number) => boolean, spread: () => [number, number]) {
  const g = new T.InstancedBufferGeometry();
  const seg = 3;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= seg; i++) for (const sd of i === seg ? [0] : [-1, 1]) pos.push(sd * (1 - (i / seg) ** 1.6), i / seg, 0);
  for (let i = 0; i < seg - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  idx.push((seg - 1) * 2, (seg - 1) * 2 + 1, seg * 2);
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const a = new Float32Array(n * 4);
  const b = new Float32Array(n * 2);
  for (let i = 0, k = 0; i < n && k < n * 6; k++) {
    const [x, z] = spread();
    if (clear(x, z)) continue;
    a.set([x, ground(x, z), z, rnd(0, 6.28)], i * 4);
    b.set([rnd(0.28, 0.72) * (0.7 + 0.6 * Math.abs(Math.sin(x * 0.31) * Math.cos(z * 0.23))), Math.random()], i * 2);
    i++;
  }
  g.setAttribute("a", new T.InstancedBufferAttribute(a, 4));
  g.setAttribute("b", new T.InstancedBufferAttribute(b, 2));
  g.instanceCount = n;
  const m = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...shared },
    vertexShader: `attribute vec4 a; attribute vec2 b; uniform float uTime; varying float vH, vR; varying vec3 vW, vN; void main(){ float h = position.y; vec2 d = vec2(cos(a.w), sin(a.w)); float gust = sin(a.x * .21 + a.z * .13 - uTime * 1.3) * .5 + sin(a.x * .53 - a.z * .37 - uTime * 2.1) * .28 + sin(uTime * 3.7 + b.y * 40.) * .10; vec3 p = vec3(d.x * position.x, 0., d.y * position.x) * (.011 + .010 * b.y); vec2 lean = vec2(-d.y, d.x) * (.16 + .30 * b.y) + vec2(.30, .12) * (gust * .5 + .35); p.xz += lean * h * h * b.x; p.y += h * b.x * (1. - .22 * dot(lean, lean) * h); vec3 w = a.xyz + p; float near = length(w.xz - cameraPosition.xz); w.y -= smoothstep(.95, .35, near) * .6; vH = h; vR = b.y; vW = w; vN = normalize(vec3(-d.y, .55, d.x)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `varying float vH, vR; varying vec3 vW, vN; uniform vec3 uSunA, uSunB, uUp, uDown; ${SKY}${FOG} void main(){ vec3 V = normalize(cameraPosition - vW); vec3 silver = mix(vec3(.10, .105, .085), vec3(.46, .46, .38), vH), green = mix(vec3(.025, .055, .012), mix(vec3(.20, .30, .065), vec3(.50, .42, .14), step(.72, vR)), vH); float awake = smoothstep(0., 1., uMix * 1.4 - .35 + (vW.z + 60.) * -.004); vec3 al = mix(silver, green, awake) * (.7 + .6 * vR); vec3 sun = mix(uSunA, uSunB, uMix); float back = pow(max(0., dot(-V, uSunDir)), 5.); vec3 L = mix(uDown, uUp, .5 + .5 * vH) + sun * (.16 + .30 * abs(dot(vN, uSunDir)) + back * 1.7) * vH; gl_FragColor = vec4(fogged(al * L * mix(.45, 1., vH), vW), 1.); }`,
  });
  const o = new T.Mesh(g, m);
  o.frustumCulled = false;
  return o;
}

/** One shower of sparks. fire() starts it again. */
export function burst(n: number, color: [number, number, number], o: { speed?: number; fall?: number; life?: number; up?: number } = {}) {
  const g = new T.InstancedBufferGeometry();
  const q = new T.PlaneGeometry(1, 1);
  g.index = q.index;
  g.setAttribute("position", q.attributes.position);
  const d = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const a = rnd(0, 6.283);
    const e = Math.asin(rnd(-0.1, 1) ** 1) * 1;
    const s = (0.25 + Math.random() ** 2 * 1.1) * (o.speed ?? 9);
    d.set([Math.cos(a) * Math.cos(e) * s, (Math.sin(e) * (o.up ?? 0.8) + 0.12) * s, Math.sin(a) * Math.cos(e) * s, Math.random()], i * 4);
  }
  g.setAttribute("d", new T.InstancedBufferAttribute(d, 4));
  g.instanceCount = n;
  const m = new T.ShaderMaterial({
    ...add,
    uniforms: { ...shared, uT0: { value: -99 }, uC: { value: new T.Color(...color) }, uFall: { value: o.fall ?? 9.8 }, uLife: { value: o.life ?? 1.7 } },
    vertexShader: `attribute vec4 d; uniform float uTime, uT0, uFall, uLife; varying vec2 vQ; varying float vK; vec3 at(float t){ float k = (1. - exp(-t * 1.7)) / 1.7; return d.xyz * k + vec3(0., -.5 * uFall * t * t, 0.); } void main(){ float t = uTime - uT0; float l = uLife * (.35 + .65 * d.w); vK = t < 0. ? 0. : max(0., 1. - t / l); vec4 a = modelViewMatrix * vec4(at(t), 1.), b = modelViewMatrix * vec4(at(max(0., t - .028)), 1.); vec2 e = a.xy - b.xy; float L = length(e); e = L > 1e-4 ? e / L : vec2(1., 0.); vec2 s = vec2(-e.y, e.x); vQ = position.xy * 2.; vec4 v = mix(b, a, position.x + .5); v.xy += (s * position.y * .034 + e * position.x * .03) * (.5 + d.w); gl_Position = vK <= 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * v; }`,
    fragmentShader: `varying vec2 vQ; varying float vK; uniform vec3 uC; void main(){ float a = max(0., 1. - vQ.y * vQ.y) * max(0., 1. - vQ.x * vQ.x); gl_FragColor = vec4(mix(uC, vec3(1., .85, .6), vK * vK) * 9. * vK, a); }`,
  });
  const mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  return { mesh, fire: () => void (m.uniforms.uT0.value = shared.uTime.value) };
}

/** A shaft of light. */
export function shaft(w: number, h: number, color: [number, number, number], gain = 0.5) {
  const o = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.ShaderMaterial({ ...add, side: T.DoubleSide, uniforms: { ...shared, uC: { value: new T.Color(...color) }, uGain: { value: gain } }, vertexShader: `varying vec2 vU; varying vec3 vW; uniform float uTime; void main(){ vU = uv; vec3 o = (modelMatrix * vec4(0., position.y, 0., 1.)).xyz; vec3 f = normalize(vec3(cameraPosition.x - o.x, 0., cameraPosition.z - o.z)); vec3 w = o + vec3(f.z, 0., -f.x) * position.x * length(modelMatrix[0].xyz); vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`, fragmentShader: `varying vec2 vU; varying vec3 vW; uniform vec3 uC; uniform float uGain, uTime; ${NOISE} void main(){ float x = abs(vU.x - .5) * 2.; float a = pow(max(0., 1. - x), 2.2) * smoothstep(0., .25, vU.y) * smoothstep(0., .4, 1. - vU.y); a *= .65 + .5 * fb(vec2(vU.x * 7. + uTime * .06, vU.y * 1.4 - uTime * .05)); a *= smoothstep(1., 6., length(cameraPosition - vW)); gl_FragColor = vec4(uC * uGain * a, 1.); }` }),
  );
  o.renderOrder = 3;
  return o;
}

/** Birds turning in wide circles. */
export function birds(n: number, at: [number, number, number], r: [number, number], color: [number, number, number], size = 1) {
  const g = new T.InstancedBufferGeometry();
  // body, then two wings of two parts each: x is out along the wing
  g.setAttribute("position", new T.Float32BufferAttribute([0, 0, -0.5, 0, 0, 0.5, 0.45, 0, -0.1, 0.45, 0, 0.28, 1.15, 0, 0.32, 0, 0, -0.5, 0, 0, 0.5, -0.45, 0, -0.1, -0.45, 0, 0.28, -1.15, 0, 0.32], 3));
  g.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 5, 6, 7, 6, 8, 7, 7, 8, 9]);
  const s = new Float32Array(n * 4);
  for (let i = 0; i < s.length; i++) s[i] = Math.random();
  g.setAttribute("s", new T.InstancedBufferAttribute(s, 4));
  g.instanceCount = n;
  const m = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...shared, uAt: { value: new T.Vector3(...at) }, uR: { value: new T.Vector2(...r) }, uC: { value: new T.Color(...color) }, uS: { value: size } },
    vertexShader: `attribute vec4 s; uniform float uTime, uS; uniform vec3 uAt; uniform vec2 uR; varying vec3 vW; varying float vL; void main(){ float r = mix(uR.x, uR.y, s.x), a = s.y * 6.283 + uTime * (3.2 + s.z * 2.) / r; vec3 c = uAt + vec3(cos(a) * r, (s.z - .5) * uR.x * .7 + sin(uTime * .4 + s.w * 9.) * 1.4, sin(a) * r); vec3 f = vec3(-sin(a), 0., cos(a)), o = vec3(cos(a), 0., sin(a)); float fl = sin(uTime * (6. + s.w * 3.) + s.w * 40.) * smoothstep(-.5, .4, sin(uTime * .7 + s.x * 20.)); vec3 p = position * uS * (.7 + .5 * s.w); float w = abs(position.x); float y = (fl * w * .75 + .12 * w) * uS - w * w * .10 * uS; vec3 q = c + o * p.x - f * p.z + vec3(0., y, 0.); vL = .75 + .25 * fl; vW = q; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`,
    fragmentShader: `varying vec3 vW; varying float vL; uniform vec3 uC; ${SKY}${FOG} void main(){ gl_FragColor = vec4(fogged(uC * vL, vW), 1.); }`,
  });
  const o = new T.Mesh(g, m);
  o.frustumCulled = false;
  return o;
}
