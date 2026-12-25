import * as T from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { dome } from "./air";
import { PLACES, type Place, type PlaceKey } from "./places";
import { BASE, coming, data, shared, surface, type Bake } from "./surface";
import { V } from "./version";

export type Phase = "load" | "walk" | "moment" | "done";
export interface State {
  place: PlaceKey;
  phase: Phase;
  t: number;
  hold: number;
  hits: number;
  load: number;
}
export interface Scene3 {
  low: boolean;
  still: boolean;
  root: T.Group;
  json: PlaceData;
  time: number;
  dt: number;
  t: number;
  cam: T.PerspectiveCamera;
  look: T.Vector2;
  hold: number;
  hits: number;
  done: number; // seconds since the moment was reached, -1 before
  blade(form: "found" | "forged" | "ridden" | "crowned"): T.Object3D;
  figure(): T.Object3D | null;
  node(name: string): T.Object3D | undefined;
  tex(name: string): T.Texture;
  tint(r: number, g: number, b: number): void;
  /** Light rays from a point in the world (or a far direction). Zero strength turns them off. */
  rays(at: T.Vector3, power: number, color?: [number, number, number]): void;
  /** Parts of the place that stay hidden until the right moment. */
  reveal(on: boolean): void;
  flash(color: string, power?: number): void;
  shake(power: number): void;
  sound(name: "strike" | "chime" | "rise" | "gate"): void;
}
export interface PlaceData {
  path: number[][];
  look: number[][];
  light: { a: number; b?: number };
  blade: number[];
  sunAt?: number[];
  city?: number[];
  fires: number[][];
  lamps: number[][];
  inst: Record<string, number[][]>;
  gates?: number[][];
  gate?: number[];
  hammer?: { up: number; down: number };
  ground?: { x0: number; y0: number; nx: number; ny: number; h: number[] };
  track?: number[];
}
const tmp = new T.Vector3();
const tmp2 = new T.Vector3();
const tmp3 = new T.Vector3();
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};

const GRADE = {
  uniforms: { tDiffuse: { value: null }, toneMappingExposure: { value: 1 }, uVig: { value: 1 }, uSat: { value: 1.18 }, uCon: { value: 1.16 }, uTime: shared.uTime, uFlash: { value: new T.Color(0, 0, 0) }, uTint: { value: new T.Color(1, 1, 1) }, uAsp: { value: 1 }, uSun: { value: new T.Vector3(0.5, 0.5, 0) }, uRay: { value: new T.Color(1, 0.8, 0.5) } },
  vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `varying vec2 vU; uniform sampler2D tDiffuse; uniform float uVig, uSat, uCon, uTime, uAsp; uniform vec3 uFlash, uTint, uSun, uRay;
#include <common>
#include <tonemapping_pars_fragment>
void main(){ vec3 c = texture2D(tDiffuse, vU).rgb; if (uSun.z > .003) { vec2 st = (uSun.xy - vU) * .92 / 22.; vec2 p = vU + st * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); float r = 0., k = 1.; for (int i = 0; i < 22; i++) { vec3 s = min(texture2D(tDiffuse, p).rgb, 5.); vec2 g = (p - uSun.xy) * vec2(uAsp, 1.); r += smoothstep(1., 3.6, dot(s, vec3(.30, .55, .15))) * k * exp(-dot(g, g) * 5.); k *= .955; p += st; } c += uRay * (r / 22.) * uSun.z; } c = max(c, 0.) * uTint + uFlash; c = AgXToneMapping(c); float l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, uSat), 0.); c = mix(c, l * vec3(1.10, 1.02, .78), smoothstep(.46, .82, l) * min(uSun.z * 4., 1.)); c = pow(c, vec3(1. / 2.2)); c = clamp((c - .5) * uCon + .5 - .008, 0., 1.); vec2 q = (vU - .5) * vec2(min(uAsp, 1.4), 1.2); c *= 1. - uVig * smoothstep(.36, 1.05, length(q)) * .62; c += (fract(sin(dot(gl_FragCoord.xy + uTime, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .016; gl_FragColor = vec4(c, 1.); }`,
};

/** Bring the files of a place into the browser's cache while the player is still looking at the map. */
const fetched = new Set<string>();
export function preload(key: PlaceKey, low: boolean) {
  const P = PLACES[key];
  const m = low ? "-m" : "";
  const files = [`${key}.json`, `${key}.glb`, "blades.glb", P.figure ? "figure.glb" : "", `${key}-a${m}.webp`, P.two ? `${key}-b${m}.webp` : "", ...P.sky.map((n) => `sky-${n}${m}.webp`), "etch.webp"];
  for (const f of files) {
    if (!f || fetched.has(f)) continue;
    fetched.add(f);
    fetch(`${BASE}${f}${V}`, { priority: "low" } as RequestInit).then((r) => r.blob()).catch(() => fetched.delete(f));
  }
}

/** Runs one place at a time: loads it, walks the camera along its path and plays its moment. */
export class Journey {
  state: State = { place: "moor", phase: "load", t: 0, hold: 0, hits: 0, load: 0 };
  readonly ok: boolean;
  private r!: T.WebGLRenderer;
  private cam = new T.PerspectiveCamera(52, 1, 0.08, 1600);
  private scene = new T.Scene();
  private comp!: EffectComposer;
  private bloom!: UnrealBloomPass;
  private grade!: ShaderPass;
  private cube!: T.WebGLCubeRenderTarget;
  private cubeCam!: T.CubeCamera;
  private none!: T.CubeTexture;
  private mir: T.WebGLRenderTarget | null = null;
  private mirCam = new T.PerspectiveCamera();
  private gltf = new GLTFLoader();
  private blades: T.Object3D | null = null;
  private etch: T.Texture | null = null;
  private fig: T.Object3D | null = null;
  private place: Place | null = null;
  private ctx: Scene3 | null = null;
  private live: ReturnType<Place["build"]> | null = null;
  private trash: (() => void)[] = [];
  private pos = new T.CatmullRomCurve3();
  private aim = new T.CatmullRomCurve3();
  private want = 0;
  private walking = 0;
  private holding = false;
  private ptr = new T.Vector2();
  private look = new T.Vector2();
  private kick = 0;
  private flashC = new T.Color(0, 0, 0);
  private raf = 0;
  private last = 0;
  private run = 0;
  private envAt = -1;
  private slow = 0;
  private odd = false;
  private dpr = 1;
  private dead = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private o: { low: boolean; still: boolean; change: (s: State) => void; sound: (n: string) => void },
  ) {
    try {
      this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false });
      // asking the driver for shader logs stalls the page. Turn it on while changing shaders.
      this.r.debug.checkShaderErrors = false;
      this.ok = true;
    } catch {
      this.ok = false;
      return;
    }
    const d = new DRACOLoader().setDecoderPath("/ascent/draco/");
    this.gltf.setDRACOLoader(d);
    this.dpr = Math.min(devicePixelRatio, o.low ? 1.3 : 1.4);
    const rt = new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, samples: o.low ? 2 : 4 });
    this.comp = new EffectComposer(this.r, rt);
    this.comp.addPass(new RenderPass(this.scene, this.cam));
    this.bloom = new UnrealBloomPass(new T.Vector2(2, 2), 0.35, 0.65, 1);
    this.comp.addPass(this.bloom);
    this.grade = new ShaderPass(GRADE);
    this.comp.addPass(this.grade);
    this.cube = new T.WebGLCubeRenderTarget(o.low ? 128 : 256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
    this.cubeCam = new T.CubeCamera(0.3, 1500, this.cube);
    const px = new Uint8Array([30, 30, 30, 255]);
    this.none = new T.CubeTexture(Array.from({ length: 6 }, () => new T.DataTexture(px, 1, 1)) as unknown as HTMLImageElement[]);
    this.none.needsUpdate = true;
    shared.uEnv.value = this.none;
    if (!o.low) this.mir = new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
    this.size();
    this.raf = requestAnimationFrame(this.tick);
  }

  size = () => {
    if (!this.ok) return;
    const w = this.canvas.clientWidth || innerWidth;
    const h = this.canvas.clientHeight || innerHeight;
    this.r.setPixelRatio(this.dpr);
    this.r.setSize(w, h, false);
    this.comp.setPixelRatio(this.dpr);
    this.comp.setSize(w, h);
    this.mir?.setSize(Math.round((w * this.dpr) / 2.5), Math.round((h * this.dpr) / 2.5));
    shared.uRes.value.set(w * this.dpr, h * this.dpr);
    this.cam.aspect = w / h;
    this.grade.uniforms.uAsp.value = w / h;
  };

  private say(p: Partial<State>) {
    Object.assign(this.state, p);
    this.o.change({ ...this.state });
  }

  async enter(key: PlaceKey) {
    const run = ++this.run;
    this.say({ place: key, phase: "load", t: 0, hold: 0, hits: 0, load: 0.04 });
    this.clear();
    const P = PLACES[key];
    const low = this.o.low ? "-m" : "";
    let got = 0;
    const steps = 8;
    const step = <X>(p: Promise<X>) => p.then((v) => ((got += 1), run === this.run && this.say({ load: 0.04 + (0.9 * got) / steps }), v));
    const map = { wrapS: T.RepeatWrapping } as Partial<T.Texture>;
    const flat = { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: 4 } as Partial<T.Texture>;
    const [json, model, blades, fig, bake, sky, extra] = await Promise.all([
      step(fetch(`${BASE}${key}.json${V}`).then((r) => r.json() as Promise<PlaceData>)),
      step(this.gltf.loadAsync(`${BASE}${key}.glb${V}`)),
      step(this.blades ? Promise.resolve(this.blades) : this.gltf.loadAsync(`${BASE}blades.glb${V}`).then((g) => g.scene as T.Object3D)),
      step(!P.figure ? Promise.resolve(null) : this.fig ? Promise.resolve(this.fig) : this.gltf.loadAsync(`${BASE}figure.glb${V}`).then((g) => g.scene as T.Object3D)),
      step(Promise.all([data(`${key}-a${low}.webp`, flat), P.two ? data(`${key}-b${low}.webp`, flat) : null])),
      step(Promise.all(P.sky.map((n) => data(`sky-${n}${low}.webp`, map)))),
      step(Promise.all(P.extra.map((u) => new T.TextureLoader().loadAsync(u)))),
      step(this.etch ? Promise.resolve(this.etch) : data("etch.webp", { ...flat, anisotropy: 8 }).then((t) => (this.etch = t))),
    ]);
    if (run !== this.run || this.dead) {
      [...bake, ...sky, ...extra].forEach((t) => t?.dispose());
      return;
    }
    this.blades = blades;
    if (fig) this.fig = fig;
    const light: Bake = { a: bake[0], b: bake[1] ?? bake[0], sa: json.light.a, sb: json.light.b ?? json.light.a };
    const root = new T.Group();
    this.scene.add(root);
    if (sky.length) root.add(dome());
    const aniso = this.o.low ? 2 : 8;
    const mats = new Map<string, T.ShaderMaterial>();
    const mat = (name: string, lit: boolean) => {
      const id = name.split("__")[0].split(".")[0] + (lit ? "+" : "");
      if (!mats.has(id)) mats.set(id, surface(id.replace("+", ""), { bake: lit ? light : undefined, mirror: !this.o.low, aniso }));
      return mats.get(id)!;
    };
    const nodes = new Map<string, T.Object3D>();
    const protos = new Map<string, T.Mesh>();
    model.scene.updateMatrixWorld(true);
    model.scene.traverse((m) => {
      nodes.set(m.name, m);
      if (!(m instanceof T.Mesh)) return;
      const n = (m.material as T.Material).name;
      if (m.name.startsWith("inst_")) protos.set(m.name.slice(5), m);
      else m.material = mat(n, !m.name.startsWith("live_"));
    });
    protos.forEach((m) => m.removeFromParent());
    root.add(model.scene);
    for (const [k, m] of protos) {
      const list = json.inst[k] ?? [];
      const im = new T.InstancedMesh(m.geometry, mat((m.material as T.Material).name, false), list.length);
      const M = new T.Matrix4();
      const q = new T.Quaternion();
      list.forEach((p, i) => {
        if (p.length > 7) M.compose(new T.Vector3(p[0], p[1], p[2]), q.set(p[3], p[4], p[5], p[6]).normalize(), new T.Vector3(p[7], p[7], p[7]));
        else M.compose(new T.Vector3(p[0], p[1], p[2]), q.setFromAxisAngle(new T.Vector3(0, 1, 0), p[3]), new T.Vector3(p[4], p[5], p[4]));
        im.setMatrixAt(i, M);
      });
      im.frustumCulled = false;
      root.add(im);
      nodes.set(`inst_${k}`, im);
    }
    this.trash = [
      () => [...bake, ...sky, ...extra].forEach((t) => t?.dispose()),
      () => root.traverse((m) => {
        if (m instanceof T.Mesh) {
          if (!m.userData.keep) m.geometry.dispose();
          (Array.isArray(m.material) ? m.material : [m.material]).forEach((x: T.Material) => x.dispose());
        }
      }),
      () => this.scene.remove(root),
    ];
    // the air and the light of this place
    shared.uSkyOn.value = sky.length ? 1 : 0;
    shared.uSkyA.value = sky[0] ?? null;
    shared.uSkyB.value = sky[1] ?? sky[0] ?? null;
    shared.uMix.value = 0;
    P.air();
    this.bloom.strength = P.bloom[0];
    this.bloom.radius = P.bloom[1];
    this.bloom.threshold = P.bloom[2];
    this.grade.uniforms.toneMappingExposure.value = P.exposure;
    this.grade.uniforms.uSat.value = P.sat;
    (this.grade.uniforms.uTint.value as T.Color).setRGB(1, 1, 1);
    (this.grade.uniforms.uSun.value as T.Vector3).z = 0;
    this.grade.uniforms.uCon.value = P.con;
    shared.uFloor.value = P.floor;
    shared.uPL.value.forEach((v) => v.set(0, -999, 0, 1));
    this.pos.points = json.path.map((p) => new T.Vector3(...(p as [number, number, number])));
    this.aim.points = json.look.map((p) => new T.Vector3(...(p as [number, number, number])));
    const kept = (src: T.Object3D | null, pick?: string) => {
      const s = pick ? src?.getObjectByName(`live_${pick}`) : src;
      const col = ["forged", "ridden", "crowned"].indexOf(pick ?? "");
      if (!s) return null;
      const c = s.clone(true);
      c.position.set(0, 0, 0);
      c.traverse((m) => {
        if (m instanceof T.Mesh) {
          m.userData.keep = true;
          const n = (m.material as T.Material).name.split(".")[0];
          m.userData.part = n;
          m.material = n === "gem" ? surface("gold", { glass: true }) : n === "rune" ? surface("gold", { emit: 0xff7a18, tile: 2.4 }) : surface(n, { tile: n === "leather" ? 9 : n === "suit" ? 3 : 2.6, aniso, etch: n === "blade" && col >= 0 ? { map: this.etch!, col } : undefined });
          (m.material as T.ShaderMaterial).uniforms.uEnvGain = { value: 2 };
          (m.material as T.ShaderMaterial).uniforms.uRim.value.setRGB(...P.rim);
          if (n === "gem") (m.material as T.ShaderMaterial).uniforms.uTint.value.setRGB(0.01, 0.34, 0.1);
        }
      });
      return c;
    };
    const self = this;
    this.ctx = {
      low: this.o.low,
      still: this.o.still,
      root,
      json,
      time: 0,
      dt: 0,
      t: 0,
      cam: this.cam,
      look: this.look,
      hold: 0,
      hits: 0,
      done: -1,
      blade: (f) => kept(blades, f)!,
      figure: () => kept(fig),
      node: (n) => nodes.get(n),
      tex: (u) => extra[P.extra.indexOf(u)],
      tint: (r, g, b) => void (self.grade.uniforms.uTint.value as T.Color).setRGB(r, g, b),
      rays: (p, k, c) => {
        const v = tmp.copy(p).project(self.cam);
        const ahead = tmp2.copy(p).sub(self.cam.position).normalize().dot(self.cam.getWorldDirection(tmp3));
        (self.grade.uniforms.uSun.value as T.Vector3).set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, self.o.low ? k * 0.6 * clamp(ahead * 3 - 1) : k * clamp(ahead * 3 - 1));
        if (c) (self.grade.uniforms.uRay.value as T.Color).setRGB(...c);
      },
      reveal: (on) => nodes.forEach((m, n) => /__v|_waterv|pinev|_mate|^live_ring$/.test(n) && (m.visible = on)),
      flash: (c, p = 1) => void self.flashC.set(c).multiplyScalar(self.o.still ? p * 0.2 : p),
      shake: (p) => void (self.kick = self.o.still ? 0 : p),
      sound: (n) => self.o.sound(n),
    };
    this.place = P;
    this.live = P.build(this.ctx);
    this.want = 0;
    this.walking = 0;
    this.state.t = 0;
    this.look.set(0, 0);
    this.envAt = -1;
    this.slow = -60;
    if (!(await this.warm(run))) return;
    this.say({ load: 1, phase: "walk" });
  }

  /**
   * Get the graphics card ready in small steps. Drawing everything at once here used to freeze the page for seconds:
   * compile in the background first, then send pictures and shapes over one by one, with a pause for the browser in between.
   */
  private async warm(run: number) {
    const here = () => run === this.run && !this.dead;
    const rest = () => new Promise<void>((ok) => (document.hidden ? setTimeout(ok, 0) : requestAnimationFrame(() => setTimeout(ok, 0))));
    const main = this.comp.readBuffer;
    await Promise.all(coming);
    if (!here()) return false;
    this.scene.updateMatrixWorld(true);
    // same target as the real picture, or three.js would compile every surface a second time
    this.r.setRenderTarget(main);
    const compiled = this.r.compileAsync(this.scene, this.cam).catch(() => {});
    this.r.setRenderTarget(null);
    await compiled;
    if (!here()) return false;
    this.say({ load: 0.95 });

    const seen = new Set<T.Texture>();
    const parts: T.Object3D[] = [];
    this.scene.traverse((m) => {
      if (!(m instanceof T.Mesh || m instanceof T.Points || m instanceof T.Line)) return;
      parts.push(m);
      for (const x of Array.isArray(m.material) ? m.material : [m.material])
        for (const u of Object.values((x as T.ShaderMaterial).uniforms ?? {})) if (u?.value instanceof T.Texture && !u.value.isRenderTargetTexture && u.value.image) seen.add(u.value);
    });
    let spent = performance.now();
    const breathe = async () => {
      if (performance.now() - spent < 6) return;
      await rest();
      spent = performance.now();
    };
    for (const t of seen) {
      // unpack the picture on another thread, send it, then hand the original back
      const pic = t.source.data as unknown;
      const flip = t.flipY;
      const bits =
        pic instanceof HTMLImageElement && "createImageBitmap" in window
          ? await createImageBitmap(pic, { imageOrientation: flip ? "flipY" : "none", premultiplyAlpha: t.premultiplyAlpha ? "premultiply" : "none", colorSpaceConversion: "none" }).catch(() => null)
          : null;
      if (!here()) return bits?.close(), false;
      spent = performance.now();
      if (bits) {
        t.source.data = bits;
        t.flipY = false;
      }
      this.r.initTexture(t);
      if (bits) {
        t.source.data = pic;
        t.flipY = flip;
        bits.close();
      }
      await breathe();
      if (!here()) return false;
    }
    // each part once on its own, in a tiny corner of the picture
    const shown = parts.map((m) => [m, m.visible, m.frustumCulled, m.layers.mask] as const);
    const back = () => shown.forEach(([m, v, f, l]) => ((m.visible = v), (m.frustumCulled = f), (m.layers.mask = l)));
    const auto = this.r.autoClear;
    parts.forEach((m) => m.layers.set(30));
    const eye = this.cam.layers.mask;
    main.scissorTest = true;
    main.scissor.set(0, 0, 2, 2);
    for (const m of parts) {
      m.layers.set(0);
      m.frustumCulled = false;
      this.cam.layers.set(0);
      this.r.setRenderTarget(main);
      this.r.render(this.scene, this.cam);
      this.r.setRenderTarget(null);
      m.layers.set(30);
      await breathe();
      if (!here()) break;
    }
    main.scissorTest = false;
    this.cam.layers.mask = eye;
    this.r.autoClear = auto;
    back();
    if (!here()) return false;
    await rest();
    this.frame(0.016);
    await rest();
    return here();
  }

  private clear() {
    this.live = null;
    this.place = null;
    this.ctx = null;
    shared.uEnv.value = this.none;
    this.trash.forEach((f) => f());
    this.trash = [];
  }

  /** Move along the path. d is a share of the whole walk. */
  step(d: number) {
    if (this.state.phase === "load" || this.state.phase === "done") return;
    this.want = clamp(this.want + d);
  }
  to(t: number) {
    if (this.state.phase === "done") return;
    this.want = clamp(t);
    if (this.o.still) this.state.t = this.want;
  }
  /** Keep walking while a key or the walk button is held: 1 forward, -1 back, 0 stop. */
  walk(dir: number) {
    this.walking = dir;
  }
  point(x: number, y: number) {
    this.ptr.set(clamp(x, -1, 1), clamp(y, -1, 1));
  }
  hold(on: boolean) {
    this.holding = on;
  }
  strike() {
    const c = this.ctx;
    if (!c || this.state.phase !== "moment" || !this.live?.strike?.()) return;
    this.say({ hits: c.hits });
  }

  private mirror(y: number) {
    const m = this.mir;
    if (!m) return;
    const c = this.cam;
    const v = this.mirCam;
    const p = new T.Vector3().setFromMatrixPosition(c.matrixWorld);
    const f = new T.Vector3(0, 0, -1).applyQuaternion(c.quaternion);
    const u = new T.Vector3(0, 1, 0).applyQuaternion(c.quaternion);
    v.position.set(p.x, 2 * y - p.y, p.z);
    v.up.set(u.x, -u.y, u.z).negate();
    v.lookAt(p.x + f.x, 2 * y - p.y - f.y, p.z + f.z);
    v.projectionMatrix.copy(c.projectionMatrix);
    v.projectionMatrixInverse.copy(c.projectionMatrixInverse);
    v.updateMatrixWorld();
    const plane = new T.Plane(new T.Vector3(0, 1, 0), -y - 0.02).applyMatrix4(v.matrixWorldInverse);
    const cp = new T.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = v.projectionMatrix.elements;
    const q = new T.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    cp.multiplyScalar(2 / cp.dot(q));
    e[2] = cp.x;
    e[6] = cp.y;
    e[10] = cp.z + 1;
    e[14] = cp.w;
    const on = shared.uMirrorY.value;
    shared.uMirrorY.value = -999;
    shared.uMirror.value = null;
    this.r.setRenderTarget(m);
    this.r.clear();
    this.r.render(this.scene, v);
    this.r.setRenderTarget(null);
    shared.uMirror.value = m.texture;
    shared.uMirrorY.value = on;
  }

  private env(at: T.Vector3) {
    shared.uEnv.value = this.none;
    const on = shared.uMirrorY.value;
    shared.uMirrorY.value = -999;
    this.cubeCam.position.copy(at);
    this.cubeCam.update(this.r, this.scene);
    shared.uEnv.value = this.cube.texture;
    shared.uMirrorY.value = on;
  }

  private frame(dt: number) {
    const c = this.ctx;
    const P = this.place;
    const L = this.live;
    if (!c || !P || !L) return;
    const s = this.state;
    c.time += dt;
    c.dt = dt;
    shared.uTime.value = c.time;
    if (s.phase !== "load") {
      if (this.walking) this.want = clamp(this.want + (this.walking * dt) / P.seconds);
      const before = s.t;
      s.t = this.o.still ? this.want : damp(s.t, this.want, 2.6, dt);
      if (this.want >= 1 && s.t > 0.995) s.t = Math.min(1, s.t + dt * 0.02);
      if (Math.abs(before - s.t) > 0.0004) this.say({});
      if (s.phase === "walk" && s.t > 0.972) this.say({ phase: "moment" });
      else if (s.phase === "moment" && s.t < 0.94 && c.hits === 0) this.say({ phase: "walk", hold: 0 });
      if (s.phase === "moment" && P.moment === "hold") {
        c.hold = clamp(c.hold + (this.holding ? dt / P.holdFor : -dt * 0.7));
        if (Math.abs(c.hold - s.hold) > 0.004) this.say({ hold: c.hold });
        if (c.hold >= 1) this.finish();
      }
      if (s.phase === "moment" && P.moment === "strike" && c.hits >= 3) this.finish();
    }
    if (c.done >= 0) c.done += dt;
    c.t = s.t;
    const k = this.o.still ? 0 : 1;
    this.look.x = damp(this.look.x, this.ptr.x * k, 2.4, dt);
    this.look.y = damp(this.look.y, this.ptr.y * k, 2.4, dt);
    const at = this.pos.getPoint(s.t);
    const to = this.aim.getPoint(s.t);
    const a = this.cam.aspect;
    const tall = a < 1;
    this.cam.fov = tall ? Math.min(76, (2 * Math.atan(Math.tan(((P.fovX ?? 50) * Math.PI) / 360) / a) * 180) / Math.PI) : P.fov;
    this.cam.position.copy(at);
    this.cam.up.set(0, 1, 0);
    const pace = clamp(Math.abs(this.want - s.t) * 14) * k;
    if (P.walkBob) this.cam.position.y += Math.sin(c.time * 7.4) * 0.022 * pace + Math.sin(c.time * 0.9) * 0.012 * k;
    this.cam.lookAt(to);
    this.cam.rotateY(-this.look.x * 0.3);
    this.cam.rotateX(-this.look.y * 0.14);
    this.cam.updateMatrixWorld();
    L.frame(at, to);
    if (this.kick > 0.001) {
      this.cam.position.x += (Math.random() - 0.5) * this.kick * 0.16;
      this.cam.position.y += (Math.random() - 0.5) * this.kick * 0.16;
      this.cam.rotateZ((Math.random() - 0.5) * this.kick * 0.012);
      this.kick *= Math.exp(-6 * dt);
    }
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld();
    this.flashC.multiplyScalar(Math.exp(-3.4 * dt));
    (this.grade.uniforms.uFlash.value as T.Color).copy(this.flashC);
    // reflections follow the light of the place, a few times along the way
    const key = Math.round(shared.uMix.value * 7) + Math.round(s.t * (P.envSteps ?? 4)) * 10;
    if (key !== this.envAt) {
      this.envAt = key;
      this.env(P.envPoint ? new T.Vector3(...P.envPoint) : at.clone().lerp(to, 0.12));
    }
    const my = shared.uMirrorY.value;
    // the floor reflection is redrawn every second frame, which nobody can see
    if (this.mir && my > -900 && this.cam.position.y > my + 0.1 && (this.odd = !this.odd)) this.mirror(my);
    this.comp.render(dt);
  }

  private finish() {
    const c = this.ctx!;
    if (c.done >= 0) return;
    c.done = 0;
    this.live?.reached();
    this.walking = 0;
    this.want = 1;
    this.say({ phase: "done", hold: 1 });
  }

  private tick = (now: number) => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.tick);
    const raw = (now - this.last) / 1000;
    this.last = now;
    if (document.hidden || this.state.phase === "load") return;
    const dt = Math.min(raw, 1 / 24);
    this.frame(dt);
    // too slow for a while: draw fewer pixels before anything else goes
    this.slow = raw > 0.03 && raw < 0.5 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow > 70 && this.dpr > 0.9) {
      this.slow = 0;
      this.dpr = Math.max(0.86, this.dpr * 0.85);
      if (this.dpr < 1.05 && this.mir) {
        this.mir.dispose();
        this.mir = null;
        shared.uMirrorY.value = -999;
      }
      this.size();
    }
  };

  /** For checks: jump to a spot and draw one frame there. */
  debug(t: number, mix?: number) {
    this.want = this.state.t = t;
    if (mix !== undefined) shared.uMix.value = mix;
    this.frame(0.016);
    return { calls: this.r.info.render.calls, tris: this.r.info.render.triangles, dpr: this.dpr, tex: this.r.info.memory.textures };
  }

  /** For checks: let some seconds pass at once. */
  skip(sec: number) {
    for (let i = 0; i < sec * 24; i++) this.frame(1 / 24);
    return this.state.phase;
  }

  dispose() {
    this.dead = true;
    this.run++;
    cancelAnimationFrame(this.raf);
    if (!this.ok) return;
    this.clear();
    this.cube.dispose();
    this.mir?.dispose();
    this.comp.dispose();
    this.r.dispose();
  }
}
