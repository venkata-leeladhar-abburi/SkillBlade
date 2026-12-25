import * as T from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/* The Skillblade Z, live. It stands in a rendered hall (design-system/tools/keyart/z-key.py, PART=plate) and is lit by that hall (PART=env),
   seen by the same camera, so picture and 3D meet exactly. Units and numbers are the ones of that script; its z is up, here y is up. */

const PARTS = [
  [424.5, 28.3, 1619.4, 28.3, 872.1, 774.6, 819.0, 470.8, 997.5, 289.9, 190.1, 289.9],
  [1490.8, 955.8, 667.1, 955.8, 764.5, 865.6, 719.3, 539.3, 52.6, 1226.6, 1210.3, 1226.6],
  [1118.6, 618.2, 1346.5, 618.2, 1124.7, 831.8, 894.7, 831.8],
  [567.1, 443.1, 776.7, 443.1, 597.6, 624.3, 383.9, 624.3],
];
/** Where each part goes when the light cuts through: the halves along the cut, the two gold plates out of it. */
const PUSH = [new T.Vector3(0.34, 0.2, 0.05), new T.Vector3(-0.34, -0.05, 0.05), new T.Vector3(0.62, -0.02, 0.5), new T.Vector3(-0.62, 0.2, 0.5)];
const TOP = 28.3;
const FOOT = 1226.6;
const H = 3;
const K = H / (FOOT - TOP);
const ZX = 0.45;
const BASE = 0.2;
const YAW = (17 * Math.PI) / 180;
const SPINE = 0.2; // slope of the cut
type P2 = [number, number];

function inset(p: P2[], d: number): P2[] {
  const n = p.length;
  return p.map((b, i) => {
    const a = p[(i + n - 1) % n];
    const c = p[(i + 1) % n];
    const u = new T.Vector2(b[0] - a[0], b[1] - a[1]).normalize();
    const v = new T.Vector2(c[0] - b[0], c[1] - b[1]).normalize();
    const mx = -u.y - v.y;
    const my = u.x + v.x;
    const k = d / Math.max(0.12, 1 + u.dot(v));
    return [b[0] + mx * k, b[1] + my * k];
  });
}
/** An outline carried through steps of (inset, depth): the rounded gold rim or the cut face inside it. */
function solid(outline: P2[], steps: P2[], front: boolean) {
  const n = outline.length;
  const rings = steps.map(([d, y]) => inset(outline, d).map(([x, z]) => [x, z, -y]));
  const v: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => v.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) quad(rings[k][i], rings[k][(i + 1) % n], rings[k + 1][(i + 1) % n], rings[k + 1][i]);
  const cap = (ring: number[][], flip: boolean) => {
    for (const f of T.ShapeUtils.triangulateShape(ring.map(([x, y]) => new T.Vector2(x, y)), [])) for (const i of flip ? [f[0], f[2], f[1]] : f) v.push(...ring[i]);
  };
  if (front) cap(rings[rings.length - 1], false);
  else cap(rings[0], true);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  return toCreasedNormals(g, 0.62);
}

/** A sliver of a sword along x: straight back, curved edge, a ridge that catches the light. */
function knife() {
  const n = 9;
  const p: number[] = [];
  const f: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const e = Math.min(1, t / 0.1) ** 0.8 * (1 - Math.max(0, (t - 0.3) / 0.7) ** 1.9);
    const top = 0.03 * Math.min(1, t / 0.06) * (1 - Math.max(0, (t - 0.72) / 0.28) ** 1.4);
    const bot = -0.09 * e;
    const h = 0.015 * (e * 0.9 + 0.06);
    const x = t - 0.35;
    p.push(x, top, 0, x, (top + bot) * 0.3, h, x, bot, 0, x, (top + bot) * 0.3, -h);
  }
  for (let i = 0; i < n; i++) for (let q = 0; q < 4; q++) f.push(i * 4 + q, i * 4 + 4 + q, i * 4 + 4 + ((q + 1) % 4), i * 4 + q, i * 4 + 4 + ((q + 1) % 4), i * 4 + ((q + 1) % 4));
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setIndex(f);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

const FLOW = /* glsl */ `
attribute vec4 aWay;  // side * start, height in the stroke, length, width
attribute vec4 aRnd;
uniform float uFlow, uTime, uBurst, uKick;
uniform vec3 uHand;
uniform float uHandOn;
vec3 axis = vec3(cos(${SPINE}), sin(${SPINE}), 0.0), upw = vec3(-sin(${SPINE}), cos(${SPINE}), 0.0);
vec3 spot(float u, float a){ float w = .34 + .115 * pow(abs(u), 1.55); return vec3(${(ZX - 0.05).toFixed(3)}, ${(BASE + 1.52).toFixed(3)}, -1.05) + axis * u + upw * (a * w + .0175 * u * abs(u)) + vec3(0., 0., .05 * u * u); }
mat3 turn(vec3 d, float roll){ vec3 z = normalize(cross(d, vec3(0., 1., 0.001))), y = cross(z, d); float c = cos(roll), s = sin(roll); return mat3(d, y * c + z * s, z * c - y * s); }
vec3 gAt; mat3 gM; float gL;
void place(){
  float side = sign(aWay.x), run = fract(abs(aWay.x) + uFlow * (.6 + .8 * aRnd.x)), r = pow(run, .82) * 5.2, u = side * r, a = aWay.y;
  float loose = max(0., run - .45) * 1.5 + aRnd.w * .35;
  vec3 p = spot(u, a), d = normalize(spot(u + side * .06, a) - p);
  d = normalize(d + upw * (aRnd.y - .5) * (.12 + .6 * loose) + vec3(0., 0., (aRnd.z - .5) * (.15 + .9 * loose)));
  p += vec3(0., sin(uTime * .7 + aRnd.y * 40.) * .03 * (1. + loose), (aRnd.z - .5) * (.3 + 1.6 * loose));
  float near = 1. - smoothstep(1.5, 2.1, abs(p.x - ${ZX})); p.z = mix(p.z, min(p.z, -.6 - .3 * aRnd.z), near);
  // the strike throws every blade outwards and lets it glide back
  p += (d * (1.5 * aRnd.x + .4) + upw * (a * 1.4 + (aRnd.y - .5)) + vec3(0., 0., aRnd.z * 1.6)) * uKick;
  // the hand pushes the blades apart
  vec2 away = p.xy - uHand.xy; float push = exp(-dot(away, away) * 1.3) * uHandOn; p.xy += normalize(away + 1e-4) * push * .75; p.z += push * .35;
  gAt = p; gM = turn(d, (aRnd.w - .5) * (.9 + 5. * loose) + uTime * (aRnd.x - .5) * loose * 1.2 + push * 2.5 + uKick * (aRnd.y - .5) * 6.);
  gL = aWay.z * smoothstep(0., .10, run) * (1. - smoothstep(-.1, .06, run - mix(.22, 1.02, pow(aRnd.x * .5 + aRnd.z * .5, 1.5)))) * (1. - smoothstep(.86, 1., run)) * smoothstep(.0, .12, p.y);
}`;

const smooth = (a: number, b: number, dt: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k));

export class ZStage {
  private gl: T.WebGLRenderer;
  private scene = new T.Scene();
  private cam: T.PerspectiveCamera;
  private z = new T.Group();
  private parts: T.Object3D[][] = [[], [], [], []];
  private twin = new T.Group();
  private u = { uFlow: { value: 0 }, uTime: { value: 0 }, uBurst: { value: 9 }, uKick: { value: 0 }, uHand: { value: new T.Vector3() }, uHandOn: { value: 0 }, uCut: { value: 9 }, uSweep: { value: 9 } };
  private aim = new T.Vector2();
  private look = new T.Vector2();
  private hand = false;
  private open = 0;
  private speed = 0;
  private since = 0;
  private wait = 1.5;
  private shake = 0;
  private raf = 0;
  private last = 0;
  private flash: T.Sprite;
  private trash: { dispose(): void }[] = [];

  private constructor(private canvas: HTMLCanvasElement, env: T.DataTexture, private small: boolean) {
    this.gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, stencil: true, powerPreference: "high-performance" });
    this.gl.toneMapping = T.ACESFilmicToneMapping;
    this.gl.toneMappingExposure = 0.82;
    env.mapping = T.EquirectangularReflectionMapping;
    const pm = new T.PMREMGenerator(this.gl);
    this.scene.environment = pm.fromEquirectangular(env).texture;
    this.scene.environmentRotation.set(0, -Math.PI / 2, 0);
    env.dispose();
    pm.dispose();
    this.cam = new T.PerspectiveCamera(((2 * Math.atan(9.05 / 2.4 / 2 / 13.6)) / Math.PI) * 180, 2.4, 1, 60);
    const sun = new T.DirectionalLight(new T.Color(1, 0.82, 0.58), 2.4);
    sun.position.set(-5, 7, 7);
    this.scene.add(sun);
    this.build();
    this.blades(small ? 1500 : 3600);
    this.flakes(small ? 160 : 340);
    this.cut();
    this.flash = this.glow();
    this.size();
  }

  static async start(canvas: HTMLCanvasElement, small: boolean) {
    const env = await new HDRLoader().loadAsync("/season/z-env.hdr");
    const s = new ZStage(canvas, env, small);
    await s.gl.compileAsync(s.scene, s.cam);
    s.step(0);
    return s;
  }

  private build() {
    const keep = <X extends { dispose(): void }>(x: X) => (this.trash.push(x), x);
    const gold = keep(new T.MeshPhysicalMaterial({ color: new T.Color(1, 0.6, 0.17), metalness: 1, roughness: 0.15, envMapIntensity: 1.1 }));
    const leaf = keep(new T.MeshPhysicalMaterial({ color: new T.Color(1, 0.6, 0.18), metalness: 1, roughness: 0.26, clearcoat: 0.6, clearcoatRoughness: 0.05, envMapIntensity: 1.2 }));
    const green = keep(new T.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.92, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.5 }));
    const pools = [[1010, 50, 380, 170, 1], [890, 440, 170, 190, 0.75], [725, 600, 150, 200, 0.8], [960, 985, 420, 130, 0.95], [1230, 1180, 330, 160, 0.55], [330, 1150, 300, 120, 0.25]];
    green.onBeforeCompile = (s) => {
      s.uniforms.uSweep = this.u.uSweep;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vO;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvO = position;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>\nvarying vec3 vO; uniform float uSweep;\nfloat h1(float x){ return fract(sin(x * 127.1) * 43758.5); }\nfloat n1(float x){ float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.), f * f * (3. - 2. * f)); }`)
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          float g = 0.; vec2 q;
          ${pools.map(([x, y, rx, ry, k]) => `q = (vO.xy - vec2(${((x - 836) * K).toFixed(4)}, ${((FOOT - y) * K).toFixed(4)})) / vec2(${(rx * K).toFixed(4)}, ${(ry * K).toFixed(4)}); g += exp(-dot(q, q)) * ${k.toFixed(2)};`).join("\n          ")}
          g = clamp(g, 0., 1.);
          diffuseColor.rgb = mix(mix(vec3(.0007, .022, .007), vec3(.002, .120, .030), smoothstep(0., .45, g)), vec3(.030, .56, .13), smoothstep(.45, 1., g));`,
        )
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nfloat fan = atan(vO.y - 3.9, vO.x - .4) * 150.; normal = normalize(normal + vec3((n1(fan) + .5 * n1(fan * 2.3) - .75) * .07, (n1(fan + 40.) - .5) * .03, 0.));")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nfloat band = vO.x * .55 + vO.y - uSweep; totalEmissiveRadiance += vec3(.10, .95, .32) * exp(-band * band * 14.) * .55;");
    };
    const mirror = (m: T.MeshPhysicalMaterial) => {
      const c = keep(m.clone());
      c.onBeforeCompile = m.onBeforeCompile;
      Object.assign(c, { transparent: true, opacity: 0.3, stencilWrite: true, stencilFunc: T.EqualStencilFunc, stencilRef: 1 });
      return c;
    };
    const dim = new Map([gold, leaf, green].map((m) => [m, mirror(m)]));
    const r = 0.0235 * H;
    PARTS.forEach((flat, i) => {
      const big = i < 2;
      let o: P2[] = [];
      for (let k = 0; k < flat.length; k += 2) o.push([(flat[k] - 836) * K, (FOOT - flat[k + 1]) * K]);
      if (T.ShapeUtils.area(o.map(([x, y]) => new T.Vector2(x, y))) < 0) o = o.reverse();
      const d = ((0.15 * H) / 2) * (big ? 1 : 0.72);
      const w = (big ? 2 : 1.5) * r;
      const rim = keep(solid(o, [[0.1 * r, d], [0, d - 0.1 * r], [0, -d + 0.3 * r], [0.1 * r, -d + 0.06 * r], [0.3 * r, -d - 0.12 * r], [0.52 * r, -d - 0.17 * r], [0.74 * r, -d - 0.1 * r], [0.9 * r, -d + 0.08 * r], [r, -d + 0.3 * r], [r, -d + 1.4 * r]], false));
      const face = keep(solid(o, [[0.95 * r, -d + 1.3 * r], [0.95 * r, -d + 0.34 * r], [r + w * 0.55, -d - 0.02 * r], [r + w * 0.6, -d - 0.03 * r]], true));
      for (const [root, pick] of [[this.z, (m: T.MeshPhysicalMaterial) => m], [this.twin, (m: T.MeshPhysicalMaterial) => dim.get(m)!]] as const) {
        const g = new T.Group();
        g.add(new T.Mesh(rim, pick(gold)), new T.Mesh(face, pick(big ? green : leaf)));
        if (root === this.twin) for (const m of g.children) m.renderOrder = -1;
        root.add(g);
        this.parts[i].push(g);
      }
    });
    this.z.position.set(ZX, BASE, 0);
    this.twin.position.set(ZX, BASE, 0);
    this.twin.scale.y = -1;
    // the polished disc: it only says where a reflection may be seen
    const top = new T.Mesh(keep(new T.CircleGeometry(2.62, 96)), keep(new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilZPass: T.ReplaceStencilOp })));
    top.rotation.x = -Math.PI / 2;
    top.position.set(ZX, BASE, -0.1);
    top.renderOrder = -2;
    this.scene.add(top, this.twin, this.z);
  }

  private blades(n: number) {
    const g = new T.InstancedBufferGeometry();
    const k = knife();
    g.setAttribute("position", k.getAttribute("position"));
    g.setAttribute("normal", k.getAttribute("normal"));
    const way = new Float32Array(n * 4);
    const rnd = new Float32Array(n * 4);
    const col = new Float32Array(n * 3);
    const c = new T.Color();
    // bristle lines: some heights of the stroke are full, some stay empty
    const lane = (a: number, s: number) => Math.sin(a * 9 + s) + 0.6 * Math.sin(a * 23 + s * 2) + 0.4 * Math.sin(a * 51);
    for (let i = 0; i < n; i++) {
      const s = Math.random() < 0.47 ? -1 : 1;
      let a = 0;
      do a = Math.random() * 2 - 1;
      while (lane(a, s) < -0.55 + Math.random() * 0.8);
      const lone = Math.random() < 0.09;
      way.set([s * (0.0001 + Math.random() * 0.9998), lone ? a * 1.9 : a, (lone ? 0.28 : 0.62 + Math.random() * 0.8) * Math.exp((Math.random() - 0.5) * 0.5), 0.32 + Math.random() ** 2 * 0.95], i * 4);
      rnd.set([Math.random(), Math.random(), Math.random(), lone ? 1 : Math.random() * 0.5], i * 4);
      const t = Math.random();
      if (t < 0.58) c.setRGB(0.03, 0.036, 0.033);
      else if (t < 0.93) c.setRGB(0.002, 0.2, 0.05);
      else c.setRGB(1, 0.58, 0.16);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("aWay", new T.InstancedBufferAttribute(way, 4));
    g.setAttribute("aRnd", new T.InstancedBufferAttribute(rnd, 4));
    g.setAttribute("aCol", new T.InstancedBufferAttribute(col, 3));
    const m = new T.MeshStandardMaterial({ metalness: 0.95, roughness: 0.16, side: T.DoubleSide, envMapIntensity: 1.25 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", `#include <common>\nattribute vec3 aCol; varying vec3 vCol;\n${FLOW}`)
        .replace("#include <beginnormal_vertex>", "place(); vCol = aCol; vec3 objectNormal = gM * normalize(normal / vec3(max(gL, .05), aWay.w, 1.));")
        .replace("#include <begin_vertex>", "vec3 transformed = gAt + gM * (position * vec3(gL, aWay.w * step(.02, gL), 1.));");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCol;").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = vCol;");
    };
    const mesh = new T.Mesh(g, m);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.trash.push(g, m, k);
  }

  /** Gold leaf: it hangs in the air, and a strike throws a new handful. */
  private flakes(n: number) {
    const g = new T.InstancedBufferGeometry();
    const p = new T.CircleGeometry(0.036, 5);
    g.index = p.index;
    g.setAttribute("position", p.getAttribute("position"));
    g.setAttribute("normal", p.getAttribute("normal"));
    const a = new Float32Array(n * 4);
    const b = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      a.set([(Math.random() - 0.5) * 10, Math.random() * 4.6, (Math.random() - 0.6) * 4, 0.4 + Math.random() ** 2 * 1.3], i * 4);
      b.set([Math.random(), Math.random(), Math.random(), Math.random() < 0.55 ? 1 : 0], i * 4);
    }
    g.setAttribute("aWay", new T.InstancedBufferAttribute(a, 4));
    g.setAttribute("aRnd", new T.InstancedBufferAttribute(b, 4));
    const m = new T.MeshStandardMaterial({ color: new T.Color(1, 0.6, 0.18), metalness: 1, roughness: 0.28, side: T.DoubleSide, envMapIntensity: 1.8 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
          attribute vec4 aWay, aRnd; uniform float uTime, uBurst;
          vec3 fAt; mat3 fM; float fS;
          void leaf(){
            vec3 r = aRnd.xyz - .5; float t = uTime * (.6 + aRnd.x) + aRnd.y * 40.;
            if (aRnd.w > .5) { // thrown by the strike
              float b = uBurst; fAt = vec3(${ZX}, 1.75, .35) + vec3(r.x * 9., r.y * 5. + 1.6, r.z * 5. + 1.) * (1. - exp(-b * 2.2)) * .8 - vec3(0., .55 * b * b, 0.); fS = aWay.w * 1.25 * (1. - smoothstep(1.2, 2.4, b)) * step(.001, b); t *= 5.;
            } else { fAt = vec3(aWay.x, mod(aWay.y - uTime * .07 * (.5 + aRnd.x), 4.6), aWay.z); fAt.x += sin(t * .5) * .25; fS = aWay.w * smoothstep(0., .5, fAt.y) * (1. - smoothstep(4., 4.6, fAt.y)); }
            float c = cos(t), s = sin(t), c2 = cos(t * .7 + 1.), s2 = sin(t * .7 + 1.);
            fM = mat3(c, 0., -s, 0., 1., 0., s, 0., c) * mat3(1., 0., 0., 0., c2, s2, 0., -s2, c2);
          }`,
        )
        .replace("#include <beginnormal_vertex>", "leaf(); vec3 objectNormal = fM * normal;")
        .replace("#include <begin_vertex>", "vec3 transformed = fAt + fM * position * fS;");
    };
    const mesh = new T.Mesh(g, m);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.trash.push(g, m, p);
  }

  /** The cut of light along the spine. */
  private cut() {
    const g = new T.PlaneGeometry(7.4, 0.5, 1, 1);
    const m = new T.ShaderMaterial({
      uniforms: this.u,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `varying vec2 vU; uniform float uCut;
        void main(){ float x = vU.x, y = abs(vU.y - .5) * 2.; float head = uCut * 3.4; float on = smoothstep(head, head - .04, x) * exp(-max(0., uCut - x * .3) * 3.2);
          float w = pow(max(0., sin(x * 3.1416)), 1.6); float core = exp(-pow(y / (.035 + .05 * w), 2.) * 1.4), halo = exp(-y * 5.) * .35;
          vec3 c = mix(vec3(1., .74, .34), vec3(1., .98, .9), core); float rest = .85 * exp(-pow(y / (.012 + .022 * w), 2.)) * pow(w, 1.5); float a = max((core + halo * (1. - y)) * w * on, rest); gl_FragColor = vec4(c * a * 1.6, a); }`,
    });
    const mesh = new T.Mesh(g, m);
    mesh.position.set(ZX - 0.05, BASE + 1.52, 0.42);
    mesh.rotation.z = SPINE;
    mesh.renderOrder = 5;
    this.scene.add(mesh);
    this.trash.push(g, m);
  }

  private glow() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d")!;
    const r = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,246,222,1)");
    r.addColorStop(0.25, "rgba(255,214,130,.45)");
    r.addColorStop(1, "rgba(255,190,90,0)");
    x.fillStyle = r;
    x.fillRect(0, 0, 128, 128);
    const t = new T.CanvasTexture(c);
    const m = new T.SpriteMaterial({ map: t, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0, toneMapped: false });
    const s = new T.Sprite(m);
    s.position.set(ZX, 1.75, 0.6);
    s.renderOrder = 6;
    this.scene.add(s);
    this.trash.push(t, m);
    return s;
  }

  size() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.gl.setPixelRatio(Math.min(devicePixelRatio, this.small ? 1.75 : 2));
    this.gl.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }

  /** Pointer in -1..1 over the picture. */
  point(x: number, y: number) {
    this.aim.set(x, y);
    this.hand = true;
  }
  leave() {
    this.aim.set(0, 0);
    this.hand = false;
  }
  strike() {
    this.u.uCut.value = 0;
    this.u.uBurst.value = 0;
    this.u.uSweep.value = -1.2;
    this.speed = 9;
    this.shake = 1;
    this.since = 0;
    this.wait = 7.5;
  }

  play() {
    if (this.raf) return;
    this.last = performance.now();
    const go = (t: number) => {
      this.raf = requestAnimationFrame(go);
      const dt = Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      this.step(dt);
    };
    this.raf = requestAnimationFrame(go);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  step(dt: number) {
    const u = this.u;
    this.since += dt;
    if (this.since > this.wait) this.strike();
    u.uTime.value += dt;
    // a stiff, slightly under-damped spring: the parts jump apart and slam home
    const force = (this.since < 0.16 && this.wait > 7 ? 60 : 0) - this.open * 42 - this.speed * 7.5;
    this.speed += force * dt;
    this.open = Math.max(-0.05, this.open + this.speed * dt);
    const kick = Math.max(0, this.open);
    u.uKick.value = smooth(u.uKick.value, kick * 0.55, dt, 9);
    u.uFlow.value += dt * (0.022 + kick * 0.16);
    u.uCut.value += dt * 1.5;
    u.uBurst.value += dt;
    u.uSweep.value += dt * 4.6;
    this.shake *= Math.exp(-dt * 6);

    this.look.x = smooth(this.look.x, this.aim.x, dt, 4);
    this.look.y = smooth(this.look.y, this.aim.y, dt, 4);
    u.uHandOn.value = smooth(u.uHandOn.value, this.hand ? 1 : 0, dt, 6);
    const half = Math.tan((this.cam.fov * Math.PI) / 360) * 14.2;
    u.uHand.value.set(this.cam.position.x + 0.15 + this.look.x * half * this.cam.aspect, 1.72 + this.look.y * half, -0.8);

    const t = u.uTime.value;
    const yaw = YAW + Math.sin(t * 0.55) * 0.2 * (1 - 0.7 * u.uHandOn.value) + this.look.x * 0.6;
    const tip = -this.look.y * 0.1;
    this.z.rotation.set(tip, yaw, 0);
    this.twin.rotation.set(-tip, yaw, 0);
    this.parts.forEach((pair, i) => {
      for (const g of pair) {
        g.position.copy(PUSH[i]).multiplyScalar(this.open);
        g.rotation.z = (i === 0 ? 0.05 : i === 1 ? -0.03 : i === 2 ? -0.5 : 0.5) * this.open;
        g.rotation.y = i > 1 ? this.open * 1.4 : 0;
      }
    });
    const fl = Math.exp(-u.uBurst.value * 5) * (u.uBurst.value < 5 ? 1 : 0);
    this.flash.material.opacity = fl * 0.95;
    this.flash.scale.setScalar(1.6 + (1 - fl) * 3.2);
    const j = this.shake * 0.035;
    this.cam.position.set(-0.35 + Math.sin(t * 71) * j, 1.25 + Math.sin(t * 57) * j, 13.6);
    this.cam.lookAt(0, 1.7, 0);
    this.gl.render(this.scene, this.cam);
  }

  dispose() {
    this.stop();
    for (const t of this.trash) t.dispose();
    this.scene.environment?.dispose();
    this.gl.dispose();
  }
}
