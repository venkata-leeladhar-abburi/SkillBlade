import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";

/* Two live greatswords that fight the match again in the marble hall. The sword is the one from the Arena pictures
   (design-system/tools/arena/match.py, mode glb), lit by the season hall. It draws only while something moves. */

const HOLD = 3.35; // where the hand would be, from the tip
const smooth = (a: number, b: number, dt: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k));

type Sword = { g: T.Group; side: 1 | -1; a: number; v: number };

export class DuelStage {
  private gl: T.WebGLRenderer;
  private scene = new T.Scene();
  private cam = new T.PerspectiveCamera(20, 2, 1, 40);
  private rig = new T.Group();
  private swords: Sword[] = [];
  private leaf!: T.InstancedMesh;
  private bits: { p: T.Vector3; v: T.Vector3; r: T.Vector3; s: number }[] = [];
  private flash!: T.Sprite;
  private hot = 9; // seconds since the last clash
  private wind = -1; // seconds into the swing, -1 = at rest
  private lead = 0; // who drives the blow: -1 left, 1 right, 0 even
  private aim = new T.Vector2();
  private look = new T.Vector2();
  private still = 0;
  private raf = 0;
  private last = 0;
  private awake = true;
  private trash: { dispose(): void }[] = [];
  private onHit: (() => void) | null = null;

  private constructor(private canvas: HTMLCanvasElement, env: T.DataTexture, model: T.Object3D) {
    this.gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    this.gl.toneMapping = T.ACESFilmicToneMapping;
    this.gl.toneMappingExposure = 1.05;
    env.mapping = T.EquirectangularReflectionMapping;
    const pm = new T.PMREMGenerator(this.gl);
    this.scene.environment = pm.fromEquirectangular(env).texture;
    this.scene.environmentRotation.set(0, -Math.PI / 2, 0);
    env.dispose();
    pm.dispose();
    const sun = new T.DirectionalLight(new T.Color(1, 0.88, 0.7), 1.5);
    sun.position.set(-4, 6, 7);
    this.scene.add(sun, this.rig);
    this.forge(model);
    this.gold();
    this.size();
    this.pose();
  }

  static async start(canvas: HTMLCanvasElement) {
    const [env, model] = await Promise.all([new HDRLoader().loadAsync("/season/z-env.hdr"), new GLTFLoader().loadAsync("/arena/sword.glb")]);
    const s = new DuelStage(canvas, env, model.scene);
    await s.gl.compileAsync(s.scene, s.cam);
    s.step(0);
    return s;
  }

  private forge(model: T.Object3D) {
    const keep = <X extends { dispose(): void }>(x: X) => (this.trash.push(x), x);
    const mat = (color: T.Color, o: T.MeshPhysicalMaterialParameters) => keep(new T.MeshPhysicalMaterial({ color, side: T.DoubleSide, ...o }));
    const gold = mat(new T.Color(1, 0.62, 0.2), { metalness: 1, roughness: 0.2, envMapIntensity: 0.95 });
    const steel = mat(new T.Color(0.6, 0.69, 0.8), { metalness: 1, roughness: 0.14, envMapIntensity: 0.85 });
    const dark = mat(new T.Color(0.02, 0.025, 0.022), { metalness: 0.4, roughness: 0.4 });
    const grip = (c: T.Color) => mat(c, { metalness: 0.1, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25 });
    const gem = (c: T.Color) => mat(c, { metalness: 0.15, roughness: 0.06, clearcoat: 1, envMapIntensity: 1.8 });
    // the left player carries emerald, the right one black, like their numbers
    const kit = [
      { grip: grip(new T.Color(0.004, 0.17, 0.045)), gem: gem(new T.Color(0.01, 0.42, 0.12)) },
      { grip: grip(new T.Color(0.012, 0.014, 0.013)), gem: gem(new T.Color(0.012, 0.015, 0.014)) },
    ];
    model.updateMatrixWorld(true);
    for (const side of [-1, 1] as const) {
      const g = new T.Group();
      const own = kit[side < 0 ? 0 : 1];
      model.traverse((o) => {
        const m = o as T.Mesh;
        if (!m.isMesh) return;
        const n = (m.material as T.Material).name;
        const geo = side < 0 ? keep(m.geometry.clone().applyMatrix4(m.matrixWorld)) : m.geometry;
        if (side < 0) m.geometry = geo;
        g.add(new T.Mesh(geo, n.startsWith("gold") ? gold : n.startsWith("steel") ? steel : n.startsWith("grip") ? own.grip : n.startsWith("emerald") ? own.gem : dark));
      });
      // the hand is the pivot and the blade points up
      for (const c of g.children) c.position.y = -HOLD;
      const turn = new T.Group();
      turn.add(g);
      g.rotation.z = Math.PI;
      this.rig.add(turn);
      this.swords.push({ g: turn, side, a: 0, v: 0 });
    }
  }

  private gold() {
    const g = new T.CircleGeometry(0.042, 5);
    const m = new T.MeshStandardMaterial({ color: new T.Color(1, 0.6, 0.18), metalness: 1, roughness: 0.28, side: T.DoubleSide, envMapIntensity: 1.8 });
    this.leaf = new T.InstancedMesh(g, m, 130);
    this.leaf.frustumCulled = false;
    this.leaf.visible = false;
    for (let i = 0; i < 130; i++) this.bits.push({ p: new T.Vector3(), v: new T.Vector3(), r: new T.Vector3(), s: 0 });
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d")!;
    const r = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,248,228,1)");
    r.addColorStop(0.22, "rgba(255,218,140,.5)");
    r.addColorStop(1, "rgba(255,190,90,0)");
    x.fillStyle = r;
    x.fillRect(0, 0, 128, 128);
    const t = new T.CanvasTexture(c);
    const sm = new T.SpriteMaterial({ map: t, blending: T.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, opacity: 0, toneMapped: false });
    this.flash = new T.Sprite(sm);
    this.flash.renderOrder = 5;
    this.rig.add(this.leaf, this.flash);
    this.trash.push(g, m, t, sm, this.leaf);
  }

  size() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.gl.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.gl.setSize(w, h, false);
    this.cam.aspect = w / h;
    // wide: the crossed pair fills the middle arch. tall (phones): it stands above the scores, between the players
    const tall = w / h < 1.4;
    const high = tall ? 10 : 4.5;
    this.cam.fov = (2 * Math.atan(high / 2 / 14) * 180) / Math.PI;
    this.cam.updateProjectionMatrix();
    this.rig.position.y = tall ? 0.95 : -1.62;
    this.wake();
  }

  /** Pointer in -1..1 over the picture. */
  point(x: number, y: number) {
    this.aim.set(x, y);
    this.wake();
  }
  /** One blow. `lead` = the side that drives it; `hit` runs when steel meets steel. */
  strike(lead: number, hit?: () => void) {
    this.onHit?.();
    this.onHit = hit ?? null;
    this.lead = Math.sign(lead);
    this.wind = 0;
    this.wake();
  }

  /** Runs the loop only while it is allowed to (on screen) and something still moves. */
  on(yes: boolean) {
    this.awake = yes;
    if (yes) this.wake();
    else {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.onHit?.();
      this.onHit = null;
    }
  }
  private wake() {
    this.still = 0;
    if (this.raf || !this.awake) return;
    this.last = performance.now();
    const go = (t: number) => {
      const dt = Math.min(0.08, (t - this.last) / 1000);
      this.last = t;
      this.step(dt);
      this.raf = this.still > 0.6 ? 0 : requestAnimationFrame(go);
    };
    this.raf = requestAnimationFrame(go);
  }

  private burst() {
    const at = this.flash.position;
    this.bits.forEach((b, i) => {
      const a = Math.random() * 6.283;
      const f = 1.2 + Math.random() ** 2 * 5.2;
      b.p.copy(at);
      b.v.set(Math.cos(a) * f + this.lead * -1.4, Math.sin(a) * f * 0.75 + 1.3, (Math.random() - 0.35) * 3);
      b.r.set(Math.random() * 6, Math.random() * 6, 4 + Math.random() * 12);
      b.s = i % 5 === 0 ? 1.7 : 0.5 + Math.random();
    });
    this.leaf.visible = true;
    this.hot = 0;
  }

  /** a = how far each sword is drawn back from the crossed rest, in radians. */
  private pose() {
    const shove = Math.exp(-this.hot * 3.4) * Math.min(1, this.hot * 14) * this.lead;
    for (const s of this.swords) {
      const x = s.side * (1.02 + s.a * 0.55) - shove * 0.2;
      s.g.position.set(x, 0.62 + s.a * 0.1, s.side * -0.07);
      s.g.rotation.set(s.a * 0.35 + this.look.y * -0.05, s.side * (0.34 - s.a * 0.5) + this.look.x * 0.3, s.side * (0.6 - s.a) - shove * 0.09);
    }
    this.flash.position.set(-shove * 0.24, 0.62 + 1.02 / Math.tan(0.6), 0.25);
  }

  step(dt: number) {
    this.still += dt;
    if (this.wind >= 0) {
      this.still = 0;
      this.wind += dt;
      const t = this.wind;
      for (const s of this.swords) {
        // the leading sword is drawn further back and drives the other one
        const far = this.lead === s.side ? 1.05 : this.lead === 0 ? 0.8 : 0.5;
        s.a = t < 0.24 ? far * (1 - (1 - t / 0.24) ** 3) : far * (1 - ((t - 0.24) / 0.11) ** 2);
        s.v = 0;
      }
      if (t >= 0.35) {
        this.wind = -1;
        for (const s of this.swords) {
          s.a = 0;
          s.v = this.lead === s.side ? 0.6 : 2.1;
        }
        this.burst();
        this.onHit?.();
        this.onHit = null;
      }
    } else
      for (const s of this.swords) {
        s.v += (-s.a * 95 - s.v * 9) * dt;
        s.a = Math.max(0, s.a + s.v * dt);
        if (s.a === 0 && s.v < 0) s.v *= -0.35;
        if (s.a + Math.abs(s.v) > 0.01) this.still = 0;
      }
    this.hot += dt;
    if (this.hot < 1.9) this.still = 0;
    else this.leaf.visible = false;
    if (this.leaf.visible) {
      const o = new T.Object3D();
      const drag = Math.exp(-dt * 2.3);
      this.bits.forEach((b, i) => {
        b.v.multiplyScalar(drag);
        b.v.y -= dt * 2.6;
        b.p.addScaledVector(b.v, dt);
        o.position.copy(b.p);
        o.rotation.set(b.r.x + this.hot * b.r.z, b.r.y + this.hot * b.r.z * 0.6, 0);
        o.scale.setScalar(b.s * (1 - T.MathUtils.smoothstep(this.hot, 0.9, 1.85)));
        o.updateMatrix();
        this.leaf.setMatrixAt(i, o.matrix);
      });
      this.leaf.instanceMatrix.needsUpdate = true;
    }
    const lx = this.look.x;
    this.look.x = smooth(lx, this.aim.x, dt, 5);
    this.look.y = smooth(this.look.y, this.aim.y, dt, 5);
    if (Math.abs(this.look.x - this.aim.x) + Math.abs(this.look.y - this.aim.y) > 0.004) this.still = 0;
    this.pose();
    const f = Math.exp(-this.hot * 8);
    this.flash.material.opacity = f * 0.8;
    this.flash.scale.setScalar(0.8 + (1 - f) * 1.4);
    const j = Math.exp(-this.hot * 8) * 0.03;
    this.cam.position.set(Math.sin(this.hot * 90) * j, Math.sin(this.hot * 71) * j, 14);
    this.gl.render(this.scene, this.cam);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    for (const t of this.trash) t.dispose();
    this.scene.environment?.dispose();
    this.gl.dispose();
  }
}
