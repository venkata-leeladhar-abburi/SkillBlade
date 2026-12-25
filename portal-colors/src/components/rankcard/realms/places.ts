import * as T from "three";
import { banner, birds, burst, clouds, glows, grass, lava, motes, shaft, water } from "./air";
import { clamp, smooth, type Scene3 } from "./engine";
import { shared, surface } from "./surface";

export type PlaceKey = "moor" | "forge" | "sky" | "court";
export interface Place {
  sky: string[];
  two: boolean; // light baked before and after the moment
  extra: string[];
  figure?: boolean;
  moment: "hold" | "strike";
  holdFor: number;
  seconds: number;
  fov: number;
  fovX?: number;
  walkBob?: boolean;
  exposure: number;
  sat: number;
  con: number;
  floor: number;
  rim: [number, number, number]; // the light that picks your blade out
  bloom: [number, number, number];
  envSteps?: number;
  envPoint?: [number, number, number];
  air(): void;
  build(s: Scene3): { frame(at: T.Vector3, to: T.Vector3): void; reached(): void; strike?(): boolean };
}
const C1 = "/ascent/cloud-1.webp";
const C4 = "/ascent/cloud-4.webp";
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const ease = (x: number) => 1 - (1 - clamp(x)) ** 3;
const fire = (o: T.Object3D | undefined, r: number, g: number, b: number) => uni(o, (u) => u.uGlow?.value.setRGB(r, g, b));
const uni = (o: T.Object3D | undefined, f: (u: T.ShaderMaterial["uniforms"], name: string) => void) => o?.traverse((m) => m instanceof T.Mesh && f((m.material as T.ShaderMaterial).uniforms, (m.material as T.Material).name));
const lights = (list: { p: number[]; c: number[]; r: number }[]) => {
  for (let i = 0; i < 4; i++) {
    const l = list[i];
    if (l) {
      shared.uPL.value[i].set(l.p[0], l.p[1], l.p[2], l.r);
      shared.uPC.value[i].setRGB(l.c[0], l.c[1], l.c[2]);
    } else shared.uPC.value[i].setRGB(0, 0, 0);
  }
};
/** The nearest lamps that are awake light what is around them. */
const nearest = (at: T.Vector3, src: number[][], on: (i: number) => number, c: number[], r: number, n = 3, flicker = 0) =>
  src
    .map((p, i) => ({ p, d: (p[0] - at.x) ** 2 + (p[2] - at.z) ** 2, k: on(i), i }))
    .filter((x) => x.k > 0.02)
    .sort((a, b) => a.d - b.d)
    .slice(0, n)
    .map((x) => ({ p: x.p, r, c: c.map((v) => v * x.k * (1 + flicker * Math.sin(shared.uTime.value * 11 + x.i * 2) * Math.sin(shared.uTime.value * 7.3 + x.i))) }));

/** Challenger. A grey moor before sunrise, full of blades nobody has picked up yet. */
const moor: Place = {
  sky: ["moor-a", "moor-b"],
  two: true,
  extra: [C1, C4],
  moment: "hold",
  holdFor: 2.1,
  seconds: 11,
  fov: 50,
  walkBob: true,
  con: 1.3,
  floor: 0.2,
  sat: 1.6,
  rim: [2.2, 1.35, 1.1],
  exposure: 1.25,
  bloom: [0.32, 0.7, 1.1],
  air() {
    shared.uSkyGain.value.set(2.5, 1.75);
    shared.uFog.value.set(0.0125, 1.5, 0.012, 2);
    shared.uSunDir.value.set(0.13, 0.205, -0.965).normalize();
    shared.uSunA.value.setRGB(0.03, 0.03, 0.035);
    shared.uSunB.value.setRGB(2.7, 1.75, 0.9);
    shared.uUp.value.setRGB(0.34, 0.37, 0.4);
    shared.uDown.value.setRGB(0.12, 0.12, 0.11);
    shared.uMirrorY.value = -999;
    shared.uEnvGain.value = 1;
  },
  build(s) {
    const g = s.json.ground!;
    const h = (x: number, z: number) => {
      const u = clamp(x - g.x0, 0, g.nx - 1.001);
      const v = clamp(-z - g.y0, 0, g.ny - 1.001);
      const i = Math.floor(u);
      const j = Math.floor(v);
      const a = g.h[j * g.nx + i];
      const b = g.h[j * g.nx + i + 1];
      const c = g.h[(j + 1) * g.nx + i];
      const d = g.h[(j + 1) * g.nx + i + 1];
      return (a + (b - a) * (u - i)) * (1 - (v - j)) + (c + (d - c) * (u - i)) * (v - j);
    };
    const track = (z: number) => s.json.track![Math.round(clamp(-z - g.y0, 0, g.ny - 1))];
    s.root.add(
      grass(
        s.low ? 26000 : 84000,
        h,
        (x, z) => (z > -61 && Math.abs(x - track(z)) < 1.35 + Math.random() * 0.35) || Math.hypot(x, z + 68) < 3.7,
        () => {
          const z = rnd(12, -84);
          const r = Math.random() ** 1.7 * 22 * (Math.random() < 0.5 ? -1 : 1);
          return [track(Math.max(z, -61)) + r, z];
        },
      ),
    );
    const mist: number[][] = [];
    for (let i = 0; i < (s.low ? 14 : 26); i++) {
      const z = rnd(-6, -100);
      const sd = Math.random() < 0.5 ? -1 : 1;
      const x = sd * rnd(6, 34);
      mist.push([x, h(x, z) + rnd(0.6, 2.2), z, rnd(14, 30)]);
    }
    const fog = clouds([s.tex(C1), s.tex(C4)], mist, { tint: [0.5, 0.52, 0.54], tintB: [1.25, 0.9, 0.62], alpha: 0.42, near: 9 });
    s.root.add(fog);
    const lamps = s.json.lamps;
    const glow = glows(lamps, 0xffa04a, 1.9);
    s.root.add(glow.mesh);
    const lit = lamps.map(() => 0);
    const dust = motes("dust", s.low ? 60 : 150);
    s.root.add(dust, birds(s.low ? 9 : 16, [6, 22, -72], [9, 26], [0.02, 0.022, 0.024], 0.5));
    const sun = new T.Vector3();
    // your blade
    const bl = s.blade("found");
    const hold = new T.Group();
    const [bx, by, bz] = s.json.blade;
    bl.scale.setScalar(2.3);
    hold.position.set(bx, by + 1.42, bz);
    hold.rotation.set(0.05, 0.25, -0.08);
    hold.add(bl);
    s.root.add(hold);
    const halo = glows([[0, 0, 0, 1]], 0xffc070, 7);
    hold.add(halo.mesh);
    const ray = shaft(3.2, 12, [1, 0.72, 0.36], 0);
    ray.position.set(bx, by + 5.6, bz);
    s.root.add(ray);
    const spark = burst(140, [1, 0.62, 0.22], { speed: 4, fall: 3, life: 2.4 });
    spark.mesh.position.set(bx, by + 0.2, bz);
    s.root.add(spark.mesh);
    return {
      frame(at) {
        lamps.forEach((p, i) => {
          const near = p[2] > at.z - 9 ? 1 : 0;
          lit[i] += (near - lit[i]) * (1 - Math.exp(-3.2 * s.dt));
          glow.on.setX(i, lit[i] * (0.9 + 0.1 * Math.sin(s.time * 9 + i * 3)));
        });
        glow.on.needsUpdate = true;
        const d = s.done < 0 ? 0 : ease(s.done / 3.2);
        const rise = s.done < 0 ? 0.42 * s.hold ** 1.5 : 0.42 + d * 0.5;
        hold.position.y = by + 1.42 + rise + (s.done > 0 ? Math.sin(s.time * 1.3) * 0.03 : 0);
        hold.position.x = bx + (s.done < 0 ? Math.sin(s.time * 47) * 0.006 * s.hold : 0);
        hold.rotation.x = 0.05 * (1 - d);
        hold.rotation.z = -0.08 * (1 - d);
        hold.rotation.y = 0.25 * (1 - d) + (s.done > 0 ? Math.sin(s.time * 0.5) * 0.3 * d : 0);
        uni(bl, (u) => u.uRim.value.setRGB(2.6, 1.9, 1.1).multiplyScalar(0.6 + 1.1 * d));
        shared.uMix.value = clamp(Math.max(0.5 * smooth(0.12, 0.96, s.t) + 0.22 * s.hold, s.done < 0 ? 0 : 0.72 + 0.28 * d));
        s.tint(1 + 0.04 * d, 1, 1 - 0.14 * d);
        s.rays(sun.copy(shared.uSunDir.value).multiplyScalar(600).add(s.cam.position), 0.08 + 0.2 * shared.uMix.value, [1, 0.62, 0.3]);
        halo.on.setX(0, 0.12 * s.hold + d * 0.5);
        halo.on.needsUpdate = true;
        (ray.material as T.ShaderMaterial).uniforms.uGain.value = 0.25 * s.hold + d * 0.55;
        lights([...nearest(at, lamps, (i) => lit[i], [1.5, 0.75, 0.28], 1.25, 3, 0.08), { p: [bx, by + 1.6, bz + 0.8], c: [2.2 * d + s.hold, 1.4 * d + 0.55 * s.hold, 0.5 * d + 0.2 * s.hold], r: 1.7 }]);
      },
      reached() {
        spark.fire();
        s.flash("#ffce8a", 0.22);
        s.shake(0.5);
        s.sound("rise");
      },
    };
  },
};

/** Blader. A hall of black columns inside the mountain, with a turning fire at its heart. Three strikes make the sword. */
const forge: Place = {
  sky: [],
  two: true,
  extra: [],
  moment: "strike",
  holdFor: 1,
  seconds: 14,
  fov: 56,
  walkBob: true,
  con: 1.14,
  floor: 0.16,
  sat: 1.5,
  rim: [1.5, 1.7, 2],
  exposure: 1.3,
  bloom: [0.26, 0.62, 1.5],
  envSteps: 6,
  air() {
    shared.uFog.value.set(0.0075, 1.5, 0.002, -1);
    shared.uFogCol.value.setRGB(0.07, 0.034, 0.018);
    shared.uSunDir.value.set(0, 1, 0);
    shared.uSunA.value.setRGB(0, 0, 0);
    shared.uSunB.value.setRGB(0, 0, 0);
    shared.uUp.value.setRGB(0.2, 0.24, 0.31);
    shared.uDown.value.setRGB(0.42, 0.14, 0.04);
    shared.uMirrorY.value = 0;
    shared.uEnvGain.value = 1.15;
  },
  build(s) {
    const pool = lava("pool");
    const fall = lava("fall");
    const blaze = lava("blaze");
    const vein = lava("vein");
    s.root.traverse((m) => {
      if (!(m instanceof T.Mesh)) return;
      if (m.name.startsWith("live_lava")) m.material = pool;
      if (m.name.startsWith("live_fall")) m.material = fall;
      if (m.name.startsWith("live_blaze")) m.material = blaze;
      if (m.name.startsWith("live_vein")) m.material = vein;
    });
    pool.uniforms.uGain.value = 0.62;
    const heart = new T.Vector3(...(s.json.sunAt as [number, number, number]));
    const fires = s.json.fires;
    const flame = glows(fires, 0xffffff, 1.15, true);
    const halo = glows(fires.map((f) => [f[0], f[1] + 0.5, f[2], 1]), 0xff7a2c, 2.4);
    s.root.add(flame.mesh, halo.mesh, motes("ember", s.low ? 110 : 300));
    [
      [-22, 0.15],
      [-56, 0.2],
    ].forEach(([z, k]) => {
      const m = shaft(7, 26, [0.5, 0.64, 0.95], k);
      m.position.set(0, 12, z);
      s.root.add(m);
    });
    const ham = s.node("live_hammer")!;
    const { up, down } = s.json.hammer!;
    const mark = s.node("live_mark")!;
    const [bx, by, bz] = s.json.blade;
    // the blade lies on the anvil, point to the right
    const bed = new T.Group();
    const lay = new T.Group();
    lay.rotation.set(0, 0, Math.PI / 2);
    bed.add(lay);
    const raw = s.blade("found");
    const fin = s.blade("forged");
    raw.scale.setScalar(1.6);
    fin.scale.setScalar(1.6);
    raw.rotation.y = fin.rotation.y = Math.PI / 2;
    fin.visible = false;
    lay.add(raw, fin);
    s.root.add(bed);
    const sparks = burst(s.low ? 180 : 460, [1, 0.36, 0.06], { speed: 9, up: 0.75 });
    sparks.mesh.position.set(bx, by + 0.05, bz);
    const ring = burst(s.low ? 70 : 180, [1, 0.42, 0.08], { speed: 14, up: 0.12, fall: 5, life: 0.9 });
    ring.mesh.position.copy(sparks.mesh.position);
    const flare = burst(s.low ? 120 : 320, [1, 0.55, 0.16], { speed: 10, up: 0.6, fall: 1.2, life: 3.2 });
    s.root.add(sparks.mesh, ring.mesh, flare.mesh);
    let since = 99;
    let heat = 0.72;
    let landed = true;
    let turn = 0;
    let run = 0;
    let open = 0;
    return {
      frame(at) {
        fires.forEach((_, i) => {
          flame.on.setX(i, 1);
          halo.on.setX(i, 0.7 + 0.15 * Math.sin(s.time * 9 + i * 2.2) * Math.sin(s.time * 5.7 + i));
        });
        flame.on.needsUpdate = halo.on.needsUpdate = true;
        since += s.dt;
        const FALL = 0.26;
        const y = since < FALL ? up - (up - down) * (since / FALL) ** 2.4 : since < FALL + 0.12 ? down : down + (up - down) * smooth(0, 1.15, since - FALL - 0.12);
        const e = ease(clamp((s.done - 0.8) / 3.6));
        ham.position.y = (since > 3 ? up + Math.sin(s.time * 0.7) * 0.05 : y) + e * 5;
        if (!landed && since >= FALL) {
          landed = true;
          s.hits++;
          sparks.fire();
          ring.fire();
          heat = 1.5;
          s.flash("#ff8a3c", 0.06 + 0.04 * s.hits);
          s.shake(1 + 0.5 * s.hits);
          s.sound("strike");
          if (s.hits >= 3) {
            raw.visible = false;
            fin.visible = true;
          }
        }
        // each strike sends fire a third of the way through the mark in the floor
        run += (s.hits * 0.36 - run) * (1 - Math.exp(-1.7 * s.dt));
        vein.uniforms.uRun.value = run;
        vein.uniforms.uGain.value = 0.42;
        open += (s.hits / 3 - open) * (1 - Math.exp(-1.4 * s.dt));
        heat += ((s.done > 1 ? 0 : 0.72) - heat) * (1 - Math.exp(-(s.done > 1 ? 1.1 : 1.5) * s.dt));
        uni(lay, (u, n) => (u.uHeat.value = n === "leather" || n === "gem" || n === "gold" ? 0 : n === "iron" && s.hits >= 3 ? heat * 0.4 : heat));
        fire(fin, 1.9 * e, 0.5 * e, 0.06 * e);
        uni(fin, (u) => (u.uEnvGain.value = 2 - 0.9 * e));
        shared.uMix.value = clamp(0.1 * smooth(0.5, 1, s.t) + s.hits * 0.17 + (s.done < 0 ? 0 : 0.4 * ease(s.done / 2.4)));
        // the finished sword stands up in front of the fire
        const tall = s.cam.aspect < 1 ? 2.3 : 3.3;
        bed.position.set(bx - 0.62 * (1 - e), by + 0.02 + e * 1.35 + (e > 0 ? Math.sin(s.time * 1.2) * 0.04 * e : 0), bz + e * 3);
        lay.scale.setScalar(1 + e * (tall / 1.6 - 1));
        lay.rotation.z = Math.PI / 2 + (Math.PI / 2) * e;
        raw.rotation.y = fin.rotation.y = Math.PI / 2 - (Math.PI / 2) * e + e * Math.sin(s.time * 0.55) * 0.35;
        flare.mesh.position.set(bx, bed.position.y + 1, bz + 1);
        turn += s.dt * (0.06 + 0.55 * open);
        mark.rotation.z = turn;
        mark.scale.setScalar(1 + 0.05 * e);
        blaze.uniforms.uGain.value = 0.26 + 0.1 * open + 0.5 * Math.exp(-Math.max(0, since - FALL) * 3) * (s.hits ? 1 : 0) - 0.17 * e;
        s.rays(heart, 0.12 + 0.16 * open - 0.14 * e, [1, 0.36, 0.07]);
        const k = 1 + 1.4 * Math.exp(-Math.max(0, since - FALL) * 4) * (s.hits ? 1 : 0);
        lights([
          ...nearest(at, fires.map((f) => [f[0], f[1] + 0.6, f[2]]), () => 1, [1.7, 0.8, 0.32], 1.25, 2, 0.16),
          { p: [bx, by + 0.7, bz + 0.5], c: [2.4 * heat * k, 0.85 * heat * k, 0.2 * heat * k], r: 1.5 },
          { p: [-1.5, 5.5, -50.5], c: [1.5 * e + 0.25, 1.5 * e + 0.28, 1.6 * e + 0.36], r: 3 },
        ]);
      },
      strike() {
        if (since < 0.95 || s.hits >= 3) return false;
        since = 0;
        landed = false;
        return true;
      },
      reached() {
        flare.fire();
        s.sound("rise");
      },
    };
  },
};

/** Blade Rider. You stand on your blade and fly through the gates. */
const sky: Place = {
  sky: ["sky-a"],
  two: false,
  extra: [C1, C4, "/ascent/realms/mark-rider.webp"],
  figure: true,
  moment: "hold",
  holdFor: 1.7,
  seconds: 19,
  fov: 58,
  fovX: 52,
  con: 1.26,
  floor: 0.3,
  sat: 1.62,
  rim: [0.5, 0.5, 0.4],
  exposure: 1.24,
  bloom: [0.2, 0.6, 1.5],
  envSteps: 8,
  air() {
    shared.uSkyGain.value.set(2.5, 2.5);
    shared.uFog.value.set(0.0029, 1.8, 0, 0);
    shared.uSunDir.value.set(-0.55, 0.62, 0.34).normalize();
    shared.uSunA.value.setRGB(3.0, 2.45, 1.6);
    shared.uSunB.value.setRGB(3.4, 2.7, 1.7);
    shared.uUp.value.setRGB(0.5, 0.66, 0.6);
    shared.uDown.value.setRGB(0.34, 0.38, 0.28);
    shared.uMirrorY.value = -999;
    shared.uEnvGain.value = 1.1;
  },
  build(s) {
    const wm = water();
    s.root.traverse((m) => m instanceof T.Mesh && m.name.startsWith("live_water") && (m.material = wm));
    uni(s.node("inst_pine0"), (u) => (u.uTint.value.setRGB(0.035, 0.115, 0.03), (u.uTile.value = 0)));
    uni(s.node("inst_pine1"), (u) => (u.uTint.value.setRGB(0.055, 0.14, 0.035), (u.uTile.value = 0)));
    const path = new T.CatmullRomCurve3(s.json.path.map((p) => new T.Vector3(...(p as [number, number, number]))));
    const all: number[][] = [];
    for (let i = 0; i < (s.low ? 46 : 96); i++) {
      const u = Math.random() * 1.08;
      const p = path.getPoint(Math.min(1, u));
      const side = Math.random() < 0.5 ? -1 : 1;
      const low = Math.random() < 0.72;
      all.push([p.x + side * (low ? rnd(0, 90) : rnd(30, 90)), p.y + (low ? rnd(-34, -15) : rnd(-6, 22)), p.z - (u > 1 ? rnd(10, 60) : 0) + rnd(-10, 10), rnd(34, 86)]);
    }
    s.root.add(clouds([s.tex(C1), s.tex(C4)], all, { tint: [1.7, 1.6, 1.35], alpha: 0.95, near: 22, drift: 3 }));
    const leaf = motes("leaf", s.low ? 40 : 110);
    const wind = motes("wind", s.low ? 30 : 70);
    s.root.add(leaf, wind);
    // gates wake as you pass: a ring of light where the rider should aim
    const gates = s.json.gates!;
    const aim = gates.map((g) => {
      const m = new T.Mesh(new T.TorusGeometry(2.1 * g[4], 0.055, 8, 72), new T.MeshBasicMaterial({ color: new T.Color(2.4, 1.7, 0.6), transparent: true, opacity: 0.6, depthWrite: false, blending: T.AdditiveBlending }));
      m.position.set(g[0], g[1], g[2]);
      m.rotation.y = g[3];
      s.root.add(m);
      const b = burst(s.low ? 60 : 130, [1, 0.8, 0.25], { speed: 11, up: 1, fall: 1, life: 1.5 });
      b.mesh.position.copy(m.position);
      s.root.add(b.mesh);
      return { m, b, z: g[2], hit: 0 };
    });
    const ride = new T.Group();
    const bl = s.blade("ridden");
    bl.scale.setScalar(4);
    bl.rotation.set(Math.PI / 2, 0, 0); // point forward, flat side up
    const flat = new T.Group();
    flat.add(bl);
    flat.position.set(0, 0, 1.9);
    ride.add(flat);
    const fig = s.figure();
    if (fig) {
      fig.traverse((m) => {
        if (!(m instanceof T.Mesh)) return;
        const n = (m.material as T.Material).name;
        const dims: Record<string, [number, number, number]> = { cloak: [2.7, 1.62, 1], mantle: [1.9, 0.34, 0], hood: [0.72, 0.46, 0] };
        if (!dims[m.userData.part]) return;
        void n;
        (m.material as T.Material).dispose();
        m.material = surface("green", { tile: 6, trim: dims[m.userData.part], mark: s.tex("/ascent/realms/mark-rider.webp"), flutter: m.userData.part === "cloak" ? 0.85 : 0 });
      });
      fig.scale.setScalar(1.12);
      fig.position.set(0, 0.05, 0.1);
      ride.add(fig);
    }
    const trail = new T.Mesh(
      new T.PlaneGeometry(0.62, 7, 1, 24).rotateX(-Math.PI / 2).translate(0, -0.05, 7.6),
      new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uTime: shared.uTime, uPow: { value: 1 } }, vertexShader: `varying vec2 vU; uniform float uTime; void main(){ vU = uv; vec3 p = position; float k = 1. - uv.y; p.x *= 1. - k * .5; p.x += sin(uTime * 3. - k * 5.) * .14 * k; p.y += sin(uTime * 2.3 - k * 4.) * .12 * k; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`, fragmentShader: `varying vec2 vU; uniform float uPow; void main(){ float k = vU.y; float x = abs(vU.x - .5) * 2.; gl_FragColor = vec4(mix(vec3(.2, .9, .35), vec3(1., .85, .4), smoothstep(.6, 0., x)) * uPow, k * k * pow(1. - x, 1.6) * .55); }` }),
    );
    ride.add(trail);
    s.root.add(ride);
    const star = s.node("live_star")!;
    const [gx, gy, gz, K] = s.json.gate!;
    const door = new T.Mesh(
      new T.PlaneGeometry(4.7 * K, 4.3 * K),
      new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...shared, uOpen: { value: 0 } }, vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, fragmentShader: `varying vec2 vU; uniform float uTime, uOpen; void main(){ vec2 p = (vU - .5) * 2.; float r = length(p); float a = atan(p.y, p.x); float ray = .55 + .45 * sin(a * 9. + uTime * .6) * sin(a * 14. - uTime * .8); float e = smoothstep(1., .82, abs(p.x)) * smoothstep(1., .82, abs(p.y)); float w = smoothstep(uOpen * 1.7, uOpen * 1.7 - .5, r); gl_FragColor = vec4(vec3(1., .86, .46) * (w * (.5 + ray * .6) * 1.7 + exp(-r * r * 9.) * uOpen * 3.), e * uOpen); }` }),
    );
    door.position.set(gx, gy, gz + 0.4);
    s.root.add(door);
    // what waits past the gate: a city in the sky, and the other riders on their way to it
    s.reveal(false);
    const [cx, cy, cz] = s.json.city!;
    const past = new T.Group();
    const low: number[][] = [];
    for (let i = 0; i < (s.low ? 30 : 64); i++) low.push([cx + rnd(-150, 150), cy + rnd(-52, -14), rnd(gz - 40, cz - 60), rnd(46, 110)]);
    past.add(clouds([s.tex(C1), s.tex(C4)], low, { tint: [1.8, 1.62, 1.3], alpha: 0.95, near: 20, drift: 2 }), birds(s.low ? 14 : 30, [cx - 14, cy + 22, cz + 60], [14, 40], [1.5, 1.45, 1.3], 0.9), motes("petal", s.low ? 40 : 120));
    const wing = trail.material as T.ShaderMaterial;
    const mates = ["steel", "gold", "green", "suit"].map((k) => s.node(`inst_mate${k}`) as T.InstancedMesh | undefined);
    const N = mates[0]?.count ?? 0;
    const tails = Array.from({ length: N }, () => {
      const m = new T.Mesh(trail.geometry, wing);
      past.add(m);
      return m;
    });
    // a warm light behind the great ring
    const glory = glows([[cx, cy + 40, cz - 60, 1]], 0xffc766, 330);
    past.add(glory.mesh);
    const dawn = new T.Vector3(cx, cy + 40, cz - 60);
    past.visible = false;
    s.root.add(past);
    // other riders, far off in the open sky: x, y, ahead. Never near or under your own rider
    const flock = [[34, 13, 58], [46, 17, 66], [58, 12, 74], [-40, 20, 70], [-52, 15, 80], [66, 22, 92], [-30, 27, 96], [40, 28, 104], [-64, 24, 110]];
    const ring = s.node("live_ring");
    const MM = new T.Matrix4();
    const QQ = new T.Quaternion();
    const EE = new T.Euler();
    const SS = new T.Vector3();
    const VV = new T.Vector3();
    let through = false;
    const off = new T.Vector2();
    const vel = new T.Vector2();
    let roll = 0;
    let boost = 0;
    const tgt = new T.Vector3();
    return {
      frame() {
        const rt = clamp(s.t + 0.018, 0, 1);
        const p = path.getPoint(rt);
        const q = path.getPoint(clamp(rt + 0.02));
        if (rt > 0.985) q.set(gx, gy - 1, gz);
        const go = s.done < 0 ? 0 : clamp(s.done / 2.2) ** 2;
        const far = s.done < 2.2 ? 0 : 1 - Math.exp(-(s.done - 2.2) / 9);
        p.lerp(tgt.set(gx, gy - 1 + 5 * far, gz - 46 - 34 * far), go);
        // past the gate: keep looking ahead, out over the open sky
        if (go > 0) q.set(p.x + (gx - p.x) * (1 - go), p.y + 0.4, Math.min(gz, p.z - 14));
        const steer = s.still ? 0 : 1 - go * 0.55;
        const wx = s.look.x * 4.4 * steer;
        const wy = -s.look.y * 2.7 * steer;
        const px = off.x;
        off.x += (wx - off.x) * (1 - Math.exp(-2.6 * s.dt));
        off.y += (wy - off.y) * (1 - Math.exp(-2.6 * s.dt));
        vel.x += ((off.x - px) / Math.max(s.dt, 0.004) - vel.x) * 0.15;
        roll += (clamp(-vel.x * 0.075, -0.6, 0.6) - roll) * (1 - Math.exp(-5 * s.dt));
        boost += ((s.done >= 0 ? (s.done > 2 ? 0.35 : 1.6) : s.hold) - boost) * (1 - Math.exp(-4 * s.dt));
        const yaw = Math.atan2(q.x - p.x, p.z - q.z);
        const sway = s.still ? 0 : 1;
        ride.position.set(p.x + off.x * Math.cos(yaw), p.y + off.y + Math.sin(s.time * 1.4) * 0.12 * sway, p.z + off.x * Math.sin(yaw));
        ride.rotation.set(clamp((q.y - p.y) * 0.05, -0.2, 0.2) + Math.sin(s.time * 1.1) * 0.02 * sway - boost * 0.1, -yaw, roll, "YXZ");
        const back = (s.cam.aspect < 1 ? 10.5 : 9) + boost * 1.4;
        const f = new T.Vector3(Math.sin(yaw), 0, -Math.cos(yaw));
        s.cam.position.set(ride.position.x - off.x * 0.38 * Math.cos(yaw), ride.position.y - off.y * 0.35 + 3.7, ride.position.z - off.x * 0.38 * Math.sin(yaw)).addScaledVector(f, -back);
        const side = s.cam.aspect < 1 ? 0 : 2.1;
        s.cam.position.x += Math.cos(yaw) * side;
        s.cam.position.z += Math.sin(yaw) * side;
        s.cam.lookAt(tgt.copy(ride.position).addScaledVector(f, 13).add(VV.set(0, -0.7 + smooth(0.8, 1, s.t) * 2.2, 0)));
        s.cam.rotateZ(roll * 0.28);
        // on the far side the camera swings out so you see yourself, the flock and the city together
        const hero = smooth(2.0, 6.5, s.done);
        if (hero > 0) {
          const slim = s.cam.aspect < 1;
          QQ.copy(s.cam.quaternion);
          VV.copy(s.cam.position);
          s.cam.position.lerp(tgt.set(ride.position.x + (slim ? -0.6 : -4.3), ride.position.y + (slim ? 3.4 : 1.9), ride.position.z + (slim ? 10.5 : 7.6)), hero);
          s.cam.lookAt(tgt.set(cx + (slim ? -4 : 12), cy + (slim ? 16 : 25), cz));
          QQ.slerp(s.cam.quaternion, hero);
          s.cam.quaternion.copy(QQ);
        }
        s.cam.fov += boost * 9;
        (wind.material as T.ShaderMaterial).uniforms.uShow.value = s.still ? 0 : through ? 0.12 : 0.45 + boost;
        (trail.material as T.ShaderMaterial).uniforms.uPow.value = 0.7 + boost * 1.4;
        aim.forEach((a) => {
          if (!a.hit && ride.position.z < a.z) {
            a.hit = s.time;
            a.b.fire();
            s.sound("gate");
          }
          if (a.hit && ride.position.z > a.z + 6) a.hit = 0;
          const k = a.hit ? clamp((s.time - a.hit) / 0.9) : 0;
          a.m.scale.setScalar(1 + k * 0.7);
          (a.m.material as T.MeshBasicMaterial).opacity = (a.hit ? 1 - k : 0.35 + 0.2 * Math.sin(s.time * 3)) * smooth(75, 45, Math.abs(ride.position.z - a.z));
        });
        star.rotation.z += s.dt * (0.15 + boost * 3.2);
        uni(star, (u) => u.uEmit.value.setRGB(1, 0.7, 0.25).multiplyScalar(0.06 + boost * 0.5));
        (door.material as T.ShaderMaterial).uniforms.uOpen.value = clamp(s.hold * 0.55 + (s.done < 0 ? 0 : 0.45 + s.done * 0.3));
        if (s.done > 1.35 && !through) {
          through = true;
          s.flash("#fff0c0", 1.9);
          s.reveal(true);
          past.visible = true;
          s.sound("chime");
        }
        if (through) {
          door.visible = false;
          if (ring) ring.rotation.z = s.time * 0.035;
          for (let i = 0; i < N; i++) {
            const f = flock[i];
            const w = s.time * 0.6 + i * 1.9;
            const run = (1 - Math.exp(-(s.done - 1.3) / 5)) * 26;
            VV.set(gx + f[0] + Math.sin(w) * 0.9, gy - 1 + f[1] + Math.sin(w * 1.3) * 0.6, gz - 50 - f[2] - run);
            EE.set(0.05 * Math.cos(w * 1.3), -0.1 + 0.08 * Math.cos(w), -0.22 * Math.cos(w));
            MM.compose(VV, QQ.setFromEuler(EE), SS.setScalar(1.12));
            mates.forEach((m) => m?.setMatrixAt(i, MM));
            tails[i].position.copy(VV);
            tails[i].rotation.copy(EE);
          }
          mates.forEach((m) => m && (m.instanceMatrix.needsUpdate = true));
        }
        s.cam.updateMatrixWorld();
        glory.on.setX(0, 0.62 * smooth(1.4, 4, s.done));
        glory.on.needsUpdate = true;
        s.tint(1 + 0.06 * go, 1 + 0.01 * go, 1 - 0.07 * go);
        s.rays(through ? dawn : VV.set(gx, gy, gz), through ? 0.3 : 0.7 * clamp(boost), [1, 0.82, 0.45]);
        fire(bl, 0.3 + 0.5 * boost, 1.5 + 1.6 * boost, 0.6 + 0.6 * boost);
        shared.uMix.value = 0;
        lights([{ p: [gx, gy, gz + 5], c: [2.4 * boost, 1.9 * boost, 0.8 * boost], r: 5 }]);
      },
      reached() {
        s.sound("rise");
      },
    };
  },
};

/** Elite Blader. White marble and gold above everything. Raise the blade and the crown rises round you. */
const court: Place = {
  sky: ["court-a", "court-b"],
  two: true,
  extra: [C1, C4],
  moment: "hold",
  holdFor: 2.3,
  seconds: 13,
  fov: 54,
  walkBob: true,
  con: 1.3,
  floor: 0.2,
  sat: 1.56,
  rim: [1.9, 1.6, 1.1],
  exposure: 0.95,
  bloom: [0.2, 0.6, 1.6],
  air() {
    shared.uSkyGain.value.set(2.5, 1.9);
    shared.uFog.value.set(0.0026, 1.8, 0, 0);
    shared.uSunDir.value.set(0.6, 0.6, 0.3).normalize();
    shared.uSunA.value.setRGB(3.2, 2.6, 1.8);
    shared.uSunB.value.setRGB(3.6, 2.2, 1.05);
    shared.uUp.value.setRGB(0.6, 0.68, 0.78);
    shared.uDown.value.setRGB(0.5, 0.46, 0.4);
    shared.uMirrorY.value = 0;
    shared.uEnvGain.value = 1.15;
  },
  build(s) {
    const flag = banner();
    const wm = water();
    s.root.traverse((m) => {
      if (!(m instanceof T.Mesh)) return;
      if (m.name.startsWith("live_banner")) m.material = flag;
      if (m.name.startsWith("live_water")) m.material = wm;
    });
    const puffs: number[][] = [];
    for (let i = 0; i < (s.low ? 44 : 92); i++) {
      const z = rnd(20, -170);
      const sd = Math.random() < 0.5 ? -1 : 1;
      const near = z > -40 ? 15 : z > -96 ? 34 : 0;
      puffs.push([sd * rnd(near, 110), rnd(-26, -9), z, rnd(30, 70)]);
    }
    s.root.add(clouds([s.tex(C1), s.tex(C4)], puffs, { tint: [1.75, 1.65, 1.45], tintB: [2.1, 1.35, 0.72], alpha: 0.95, near: 14, drift: 2 }));
    const gold = motes("gold", s.low ? 50 : 150);
    const petal = motes("petal", s.low ? 40 : 130);
    s.root.add(gold, petal, birds(s.low ? 12 : 26, [0, 24, -92], [30, 62], [1.4, 1.3, 1.1], 0.55));
    const lamps = s.json.lamps;
    const glow = glows(lamps.map((l) => [l[0], l[1] + 0.05, l[2], l[3]]), 0xffb050, 2.1);
    s.root.add(glow.mesh);
    const [bx, by, bz] = s.json.blade;
    const hold = new T.Group();
    const bl = s.blade("crowned");
    hold.add(bl);
    s.root.add(hold);
    const halo = glows([[0, 0, 0, 1]], 0xffc668, 7);
    hold.add(halo.mesh);
    const ray = shaft(9, 60, [1, 0.8, 0.42], 0);
    ray.position.set(bx, by + 29, bz);
    s.root.add(ray);
    const pop = burst(s.low ? 160 : 420, [1, 0.74, 0.28], { speed: 15, up: 1, fall: 1.6, life: 3.6 });
    pop.mesh.position.set(bx, by + 6, bz);
    s.root.add(pop.mesh);
    const crown = s.node("live_crown")!;
    const rings = [0, 1, 2].map((i) => s.node(`live_ring${i}`)!);
    const halos = [0, 1].map((i) => s.node(`live_halo${i}`)!);
    const ringY = rings[0].position.y;
    const DAY = new T.Vector3(0.6, 0.6, 0.3).normalize();
    const DUSK = new T.Vector3(-0.26, 0.27, -0.93).normalize();
    const sun = new T.Vector3();
    const q0 = new T.Quaternion();
    const p0 = new T.Vector3();
    // the way the camera takes at the end: out between the columns and round, until the sun stands behind the crown
    const crane = new T.CatmullRomCurve3([new T.Vector3(0, 4, -56.2), new T.Vector3(1.5, 6, -50), new T.Vector3(9, 13, -40), new T.Vector3(20, 14, -29), new T.Vector3(29, 9.5, -17)]);
    let spin = 0;
    let fired = false;
    crown.visible = false;
    // smooth, calm gold everywhere in the court
    s.root.traverse((o) => o instanceof T.Mesh && (o.material as T.Material).name === "gold" && uni(o, (u) => u.uBump && (u.uBump.value = 0.1)));
    uni(crown, (u, n) => n === "gold" && ((u.uTile.value = 0.12), (u.uBump.value = 0.05), (u.uRough.value = 0.85)));
    return {
      frame(at) {
        const D = s.done;
        const d = D < 0 ? 0 : ease(D / 4.2);
        const m = D < 0 ? 0.3 * s.hold : 0.3 + 0.7 * smooth(0, 3.2, D);
        const rise = D < 0 ? 0 : smooth(0.6, 6.2, D);
        const back = D < 0 ? 0 : smooth(0.5, 7.5, D);
        shared.uMix.value = m;
        shared.uSunDir.value.copy(DAY).lerp(DUSK, smooth(0.2, 0.8, m)).normalize();
        s.tint(1 + 0.05 * m, 1, 1 - 0.1 * m);
        // the crown climbs out of the clouds
        crown.visible = D >= 0;
        crown.position.y = -30 * (1 - rise);
        crown.rotation.y = (1 - rise) * 0.5;
        if (D > 0 && D < 5.5) s.shake(0.35 * (1 - rise) + 0.05);
        spin += s.dt * (0.22 + s.hold * 1.7) * (1 - d * 0.75);
        rings.forEach((r, i) => {
          const k = 1 - d;
          r.position.y = ringY + 11 * rise;
          r.scale.setScalar(1 + 0.75 * rise);
          r.visible = i === 0 || rise < 0.5;
          r.rotation.set((spin * (0.9 - i * 0.22) + i * 1.1) * k + rise * (1.2 + i * 0.35), (spin * (0.5 + i * 0.2) * (i % 2 ? -1 : 1) + i) * k, s.time * 0.12 * (i % 2 ? -1 : 1));
          uni(r, (u) => u.uEmit.value.setRGB(1, 0.62, 0.2).multiplyScalar(0.12 * m));
        });
        halos.forEach((h, i) => {
          // the two great rings lie down and close round the band of the crown
          h.rotation.set((0.24 + rise * 1.33) * (i ? -1 : 1) + Math.sin(s.time * 0.05 + i) * 0.06 * (1 - rise), 0.2 * (i ? 1 : -1) * (1 - rise), s.time * 0.03 * (i ? -1 : 1));
          h.position.y = 9 - rise * (i ? 18.5 : 9.5);
          h.scale.setScalar(1 + rise * (i ? -0.23 : 0.01));
        });
        // your sword grows until it stands over the court
        const size = (s.cam.aspect < 1 ? 2.7 : 3.3) + 17 * rise;
        bl.scale.setScalar(size);
        hold.position.set(bx, by + 0.12 + 0.62 * size + (D < 0 ? 0.55 * s.hold ** 1.4 : 0.55 + 1.2 * ease(D / 2.6) + 1.4 * rise) + (D > 0 ? Math.sin(s.time * 0.9) * 0.07 : 0), bz);
        hold.rotation.y = d * Math.PI * 2 + (D > 4 ? Math.sin((D - 4) * 0.35) * 0.22 : 0);
        if (D > 1.1 && !fired) {
          fired = true;
          pop.fire();
          s.flash("#ffe2a0", 0.5);
          s.sound("chime");
        }
        halo.on.setX(0, 0.1 * s.hold + 0.25 * d);
        halo.on.needsUpdate = true;
        (ray.material as T.ShaderMaterial).uniforms.uGain.value = 0.08 * s.hold + 0.16 * d;
        (gold.material as T.ShaderMaterial).uniforms.uShow.value = 0.35 + 0.65 * m;
        (petal.material as T.ShaderMaterial).uniforms.uShow.value = m;
        uni(bl, (u) => {
          u.uRim.value.setRGB(1.9, 1.6, 1.1).multiplyScalar(0.35 - 0.15 * m);
          u.uEnvGain.value = 1.5 - 0.75 * m;
        });
        fire(bl, 0.4 + 2.2 * m, 2 + 0.2 * m, 0.8 - 0.35 * m);
        lamps.forEach((_, i) => glow.on.setX(i, m * (0.9 + 0.1 * Math.sin(s.time * 8 + i * 2))));
        glow.on.needsUpdate = true;
        if (back > 0) {
          q0.copy(s.cam.quaternion);
          s.cam.position.lerp(crane.getPoint(back), smooth(0, 0.25, back));
          s.cam.position.x += Math.sin(D * 0.14) * 1.5 * back;
          if (s.cam.aspect < 1) s.cam.position.lerp(p0.set(44, 12, 4), 0.75 * back);
          s.cam.lookAt((s.cam.aspect < 1 ? 0 : -3) * back, 6 + (s.cam.aspect < 1 ? -10 : 2.5) * back, -66);
          s.cam.rotateY(-s.look.x * 0.12);
          s.cam.rotateX(-s.look.y * 0.06);
          q0.slerp(s.cam.quaternion, smooth(0, 0.3, back));
          s.cam.quaternion.copy(q0);
          s.cam.updateMatrixWorld();
        }
        s.rays(sun.copy(shared.uSunDir.value).multiplyScalar(700).add(s.cam.position), D < 0 ? 0 : 0.3 * m, [1, 0.72, 0.36]);
        shared.uMirrorY.value = at.z > -47 && D < 0 ? 0 : 2;
        shared.uUp.value.setRGB(0.6 + 0.02 * m, 0.68 - 0.12 * m, 0.78 - 0.3 * m);
        shared.uDown.value.setRGB(0.5 + 0.1 * m, 0.46 - 0.06 * m, 0.4 - 0.16 * m);
        lights([...nearest(at, lamps, () => m, [1.3, 0.8, 0.36], 1.1, 2), { p: [bx, hold.position.y + 0.4, bz + 1.6], c: [2.4 * d + s.hold, 1.8 * d + 0.7 * s.hold, 0.9 * d + 0.3 * s.hold], r: 3 + 3 * rise }]);
      },
      reached() {
        fired = false;
        s.sound("rise");
      },
    };
  },
};

export const PLACES: Record<PlaceKey, Place> = { moor, forge, sky, court };
