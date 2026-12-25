import * as T from "three";
import { V } from "./version";

/**
 * One shader for every solid thing in the four places.
 * Shape and light come from Blender (baked light, two states), the surface itself is a tiling texture,
 * and reflections come from the place's own surroundings.
 */
export const BASE = "/ascent/realms/";

export const shared = {
  uTime: { value: 0 },
  uMix: { value: 0 },
  uEnv: { value: null as T.Texture | null },
  uEnvGain: { value: 1 },
  uFloor: { value: 0.2 }, // no corner is ever fully black
  uSkyA: { value: null as T.Texture | null },
  uSkyB: { value: null as T.Texture | null },
  uSkyGain: { value: new T.Vector2(2.5, 2.5) },
  uSkyOn: { value: 1 },
  uFog: { value: new T.Vector4(0.01, 1.4, 0, 0) }, // reach, curve, ground mist, mist height
  uFogCol: { value: new T.Color(0, 0, 0) },
  uSunDir: { value: new T.Vector3(0, 1, 0) },
  uSunA: { value: new T.Color(0, 0, 0) },
  uSunB: { value: new T.Color(0, 0, 0) },
  uUp: { value: new T.Color(0.4, 0.4, 0.4) },
  uDown: { value: new T.Color(0.2, 0.2, 0.2) },
  uPL: { value: Array.from({ length: 4 }, () => new T.Vector4(0, -999, 0, 1)) },
  uPC: { value: Array.from({ length: 4 }, () => new T.Color(0, 0, 0)) },
  uMirror: { value: null as T.Texture | null },
  uMirrorY: { value: -999 },
  uRes: { value: new T.Vector2(1, 1) },
};

export const SKY = /* glsl */ `
uniform sampler2D uSkyA, uSkyB; uniform vec2 uSkyGain; uniform float uMix, uSkyOn, uTime; uniform vec3 uFogCol, uSunDir;
vec2 eq(vec3 d){ return vec2(.5 + atan(d.x, -d.z) / 6.2831853, clamp((asin(clamp(d.y, -1., 1.)) + .5235988) / 2.0943951, .002, .998)); }
vec3 skyAt(vec3 d, float lod){ vec2 u = eq(d); vec3 a = pow(textureLod(uSkyA, u, lod).rgb, vec3(2.2)) * uSkyGain.x, b = pow(textureLod(uSkyB, u, lod).rgb, vec3(2.2)) * uSkyGain.y; return mix(a, b, uMix); }`;

export const FOG = /* glsl */ `
uniform vec4 uFog;
vec3 fogged(vec3 c, vec3 w){ vec3 v = w - cameraPosition; float d = length(v); v /= d; float low = exp(-max(0., w.y - uFog.w) * .55); float f = 1. - exp(-pow(d * uFog.x, uFog.y) - d * uFog.z * low);
  vec3 a = uSkyOn > .5 ? skyAt(normalize(vec3(v.x, max(v.y, .03), v.z)), 5.5) : uFogCol; return mix(c, a, clamp(f, 0., 1.)); }`;

const VERT = /* glsl */ `
attribute vec2 uv1; varying vec3 vW, vN; varying vec2 vU, vL;
uniform float uTime, uFlutter;
void main(){
  vU = vec2(uv.x, 1. - uv.y); vL = vec2(uv1.x, 1. - uv1.y); vec3 p = position; vec3 n = normal;
  #ifdef FLUTTER
    float k = pow(1. - vU.y, 1.3) * uFlutter; float a1 = vU.y * 9. + uTime * 6.2 + vU.x * 5., a2 = vU.y * 17. + uTime * 9.7 - vU.x * 9.; float s = sin(a1) * .085 + sin(a2) * .030; p += n * k * s; n = normalize(n + vec3(cos(a1) * .30, cos(a1) * .22 + cos(a2) * .14, 0.) * k);
  #endif
  vec4 w = vec4(p, 1.);
  #ifdef USE_INSTANCING
    w = instanceMatrix * w; n = mat3(instanceMatrix) * n;
  #endif
  w = modelMatrix * w; vW = w.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
varying vec3 vW, vN; varying vec2 vU, vL;
uniform sampler2D uMap, uNrm, uLmA, uLmB, uMirror, uMark; uniform samplerCube uEnv; uniform vec3 uTint, uRim, uSunA, uSunB, uUp, uDown, uEmit, uTrim; uniform vec2 uLs, uRes; uniform vec4 uPL[4]; uniform vec3 uPC[4];
uniform float uTile, uRough, uMetal, uF0, uBump, uMirrorY, uEnvGain, uHeat, uGlass, uFloor, uCol; uniform sampler2D uEtch; uniform vec3 uGlow;
${SKY}${FOG}
vec3 bend(vec3 N, vec3 t){ vec3 a = dFdx(vW), b = dFdy(vW); vec2 s = dFdx(vU), r = dFdy(vU); vec3 bp = cross(b, N), ap = cross(N, a), X = bp * s.x + ap * r.x, Y = bp * s.y + ap * r.y; float d = max(dot(X, X), dot(Y, Y)); float k = d == 0. ? 0. : inversesqrt(d); return normalize(X * (t.x * k) + Y * (t.y * k) + N * t.z); }
void main(){
  vec3 V = normalize(cameraPosition - vW), N0 = normalize(vN); if (dot(N0, V) < 0. && uGlass < .5) N0 = -N0;
  vec2 u = vU * uTile;
  #ifdef TRI
    // rough rock: three views of the stone blended by slope, so no face shows a seam
    vec3 w3 = pow(abs(N0), vec3(5.)); w3 /= w3.x + w3.y + w3.z; vec2 ux = vW.zy * uTile, uy = vW.xz * uTile, uz = vW.xy * uTile; vec3 al = (texture2D(uMap, ux).rgb * w3.x + texture2D(uMap, uy).rgb * w3.y + texture2D(uMap, uz).rgb * w3.z) * uTint, nr = texture2D(uNrm, ux).rgb * w3.x + texture2D(uNrm, uy).rgb * w3.y + texture2D(uNrm, uz).rgb * w3.z; u = uy + ux * .5;
  #else
    vec3 al = texture2D(uMap, u).rgb * uTint, nr = texture2D(uNrm, u).rgb;
  #endif
  vec3 big = texture2D(uMap, u * .173 + .37).rgb; al *= mix(1., clamp(dot(big, vec3(.33)) / max(.02, dot(textureLod(uMap, vec2(.5), 9.).rgb, vec3(.33))), .55, 1.5), .55);
  #ifdef TRIM
    float ed = min(min(vU.x, 1. - vU.x) * uTrim.x, vU.y * uTrim.y); float th = step(.014, ed) * step(ed, .052) * step(.22, max(abs(fract((vU.x * uTrim.x + vU.y * uTrim.y) * 26.) - .5), abs(fract((vU.x * uTrim.x - vU.y * uTrim.y) * 26.) - .5)) + .02);
    vec2 q = (vU - vec2(.5, .60)) * uTrim.xy / .5 + .5; vec4 mk = texture2D(uMark, q); if (uTrim.z > .5 && all(greaterThan(q, vec2(0.))) && all(lessThan(q, vec2(1.)))) th = max(th, mk.a * smoothstep(.05, .25, mk.r)); al = mix(al, vec3(.86, .56, .17), th);
  #endif
  float metal = uMetal; vec3 lit_ = vec3(0.);
  #ifdef ETCH
    vec2 eu = vec2(vU.x / .12 + .5, -vU.y / .95); vec3 et = eu.x > 0. && eu.x < 1. && eu.y > 0. && eu.y < 1. ? texture2D(uEtch, vec2((eu.x + uCol) / 3., 1. - eu.y)).rgb : vec3(0.); if (eu.y > 0. && eu.y < 1.) { float ax = abs(eu.x - .5); al *= mix(.34, 1.15, smoothstep(.24, .33, ax)); if (uCol > 1.5) al = mix(al, vec3(.012, .34, .10), smoothstep(.092, .080, ax) * smoothstep(.055, .065, eu.y) * smoothstep(.745, .73, eu.y)); }
    al = mix(al, vec3(1.1, .70, .24), et.r); al *= 1. - .75 * et.b; al = mix(al, vec3(.04), et.g); lit_ = uGlow * et.g; nr.xy = mix(nr.xy, vec2(.5), et.r); nr.xy += clamp(vec2(dFdx(et.r + et.b), dFdy(et.r + et.b)) * .06, -.05, .05);
  #endif
  vec2 nx = (nr.xy * 2. - 1.) * uBump; vec3 N = bend(N0, vec3(nx, sqrt(max(.05, 1. - dot(nx, nx))))); vec3 dn = fwidth(N); float ro = sqrt(clamp(pow(clamp(nr.b * uRough, .03, 1.), 2.) + min(.45, dot(dn, dn) * .7), 0., 1.));
  vec3 sun = mix(uSunA, uSunB, uMix);
  #ifdef LIT
    vec3 L = mix(pow(texture2D(uLmA, vL).rgb, vec3(2.2)) * uLs.x, pow(texture2D(uLmB, vL).rgb, vec3(2.2)) * uLs.y, uMix); L = max(L, mix(uDown, uUp, N0.y * .5 + .5) * uFloor); L *= clamp(1. + .85 * (dot(N, uSunDir) - dot(N0, uSunDir)), .35, 1.7);
  #else
    vec3 L = mix(uDown, uUp, N.y * .5 + .5) + sun * max(0., dot(N, uSunDir)) * .9;
  #endif
  float occ = clamp(dot(L, vec3(.33)) * 1.5 + .10, 0., 1.); vec3 hot = vec3(0.); float NV = clamp(dot(N, V), 0., 1.);
  for (int i = 0; i < 4; i++){ vec3 d = uPL[i].xyz - vW; float r2 = dot(d, d); float a = uPL[i].w * uPL[i].w / (r2 + uPL[i].w * uPL[i].w * .25) * smoothstep(uPL[i].w * 14., 0., sqrt(r2)); vec3 l = d * inversesqrt(r2), h = normalize(l + V); L += uPC[i] * a * max(0., dot(N, l)) * .5; hot += uPC[i] * a * pow(max(0., dot(N, h)), mix(220., 6., ro)) * (1.2 - ro); }
  vec3 F0 = mix(vec3(uF0), al, metal), F = F0 + (max(vec3(1. - ro), F0) - F0) * pow(1. - NV, 5.); vec3 R = reflect(-V, N); vec3 env = textureLod(uEnv, R, ro * 6.5).rgb * uEnvGain;
  #ifdef MIRROR
    float flat_ = smoothstep(.85, .97, N0.y) * smoothstep(.5, .2, abs(vW.y - uMirrorY)); if (flat_ > 0.){ vec2 s = gl_FragCoord.xy / uRes; s.x = 1. - s.x; s += (N.xz - N0.xz) * vec2(.10, .16); env = mix(env, textureLod(uMirror, s, ro * 5.).rgb, flat_); }
  #endif
  vec3 c = al * L * mix(1., .20, metal) + env * F * mix(occ, 1., .25 + .30 * metal) + hot * F * 3.;
  c += sun * F * pow(max(0., dot(R, uSunDir)), mix(420., 10., ro)) * (1.3 - ro) * 2.2 * occ;
  if (uGlass > .5){ float f = pow(1. - NV, 2.); c = uTint * (.35 + 1.8 * pow(max(0., dot(N0, V)), 3.)) + env * (.12 + f); }
  float heat = uHeat * smoothstep(.0, 1., 1. - .25 * nr.b); c = mix(c, vec3(1., .20, .022) * (1.1 + heat * 5.) + vec3(.9, .55, .16) * pow(heat, 4.) * 5., clamp(heat * 1.25, 0., .96));
  c += lit_ + uEmit + uRim * (pow(1. - NV, 2.2) + .10 + .5 * pow(max(0., dot(N, normalize(vec3(-.5, .55, .67)))), 6.)) * (al * .8 + .1); gl_FragColor = vec4(fogged(c, vW), 1.);
}`;

export interface Look {
  tex: string;
  tint?: [number, number, number];
  tile?: number;
  rough?: number;
  metal?: number;
  f0?: number;
  bump?: number;
  mirror?: boolean;
}
export const LOOKS: Record<string, Look> = {
  basalt: { tex: "basalt", tile: 0.16, rough: 1.3, bump: 0.16, f0: 0.03, tint: [0.62, 0.84, 1.16] },
  slab: { tex: "basalt", tile: 0.42, rough: 0.5, bump: 0.55, f0: 0.06, tint: [1.2, 1.18, 1.16], mirror: true },
  stone: { tex: "stone", tile: 0.45, bump: 0.9 },
  rock: { tex: "rock", tile: 0.17, bump: 1.1 },
  turf: { tex: "turf", tile: 0.22, bump: 0.8, f0: 0.02 },
  moor: { tex: "moor", tile: 0.2, bump: 0.8, f0: 0.02 },
  marble: { tex: "marble", tile: 0.2, rough: 0.75, bump: 0.25, f0: 0.05, mirror: true },
  jade: { tex: "jade", tile: 0.34, rough: 0.6, bump: 0.25, f0: 0.055, mirror: true },
  gold: { tex: "metal", tile: 0.7, metal: 1, rough: 0.7, bump: 0.14, tint: [1.12, 0.73, 0.26] },
  onyx: { tex: "onyx", tile: 0.16, rough: 0.85, bump: 0.05, f0: 0.075, tint: [1.15, 1.15, 1.2], mirror: true },
  blade: { tex: "metal", tile: 0.8, metal: 1, rough: 0.42, bump: 0.03, tint: [0.80, 0.82, 0.85] },
  enamel: { tex: "jade", tile: 2, rough: 0.6, bump: 0.05, f0: 0.07, tint: [0.35, 2.0, 0.9] },
  suit: { tex: "rock", tile: 3, rough: 0.7, bump: 0.35, tint: [0.10, 0.12, 0.10] },
  gem: { tex: "marble", bump: 0, tint: [0.01, 0.34, 0.1] },
  steel: { tex: "metal", tile: 0.5, metal: 1, rough: 0.8, bump: 0.2, tint: [0.60, 0.63, 0.67] },
  iron: { tex: "metal", tile: 0.7, metal: 1, rough: 1.7, bump: 0.35, tint: [0.3, 0.3, 0.31] },
  lacquer: { tex: "lacquer", tile: 0.5, rough: 1, bump: 0.6, f0: 0.05, tint: [0.007, 0.125, 0.04] },
  tile: { tex: "lacquer", tile: 0.6, rough: 1.2, bump: 0.7, f0: 0.05, tint: [0.03, 0.13, 0.08] },
  wood: { tex: "lacquer", tile: 0.7, rough: 1.6, bump: 0.6, tint: [0.12, 0.065, 0.032] },
  rope: { tex: "stone", tile: 3, rough: 1, bump: 1, tint: [1.5, 1, 0.36] },
  green: { tex: "stone", tile: 1, bump: 0.3, tint: [0.012, 0.29, 0.075] },
  cloth: { tex: "stone", tile: 1, bump: 0.2, tint: [2, 1.95, 1.85] },
  leather: { tex: "rock", tile: 9, rough: 0.9, bump: 0.7, tint: [0.16, 0.09, 0.05] },
  body: { tex: "stone", bump: 0, tint: [0.02, 0.03, 0.02] },
};

const loader = new T.TextureLoader();
const cache = new Map<string, T.Texture>();
/** Tiling pictures still on their way. A place waits for them, so nothing pops in later. */
export const coming = new Set<Promise<void>>();
/** Tiling textures are shared between places and stay in memory. */
export function tiling(name: string, srgb: boolean, max: number) {
  let t = cache.get(name);
  if (!t) {
    let done = () => {};
    const p = new Promise<void>((ok) => (done = ok)).then(() => void coming.delete(p));
    coming.add(p);
    t = loader.load(BASE + name + V, done, undefined, done);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
    t.anisotropy = max;
    cache.set(name, t);
  }
  return t;
}
export async function data(name: string, opt: Partial<T.Texture> = {}) {
  const t = await loader.loadAsync(BASE + name + V);
  t.colorSpace = T.NoColorSpace;
  Object.assign(t, opt);
  t.needsUpdate = true;
  return t;
}
const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
blank.needsUpdate = true;

export interface Bake {
  a: T.Texture;
  b: T.Texture;
  sa: number;
  sb: number;
}
export function surface(key: string, o: { bake?: Bake; tile?: number; mirror?: boolean; aniso?: number; trim?: [number, number, number]; mark?: T.Texture; flutter?: number; emit?: T.ColorRepresentation; glass?: boolean; etch?: { map: T.Texture; col: number }; side?: T.Side } = {}) {
  const l = LOOKS[key] ?? LOOKS.stone;
  const defines: Record<string, string> = {};
  if (o.bake) defines.LIT = "";
  if (o.mirror && l.mirror) defines.MIRROR = "";
  if (o.trim) defines.TRIM = "";
  if (o.flutter) defines.FLUTTER = "";
  if (o.etch) defines.ETCH = "";
  if (key === "rock") defines.TRI = "";
  const an = o.aniso ?? 4;
  return new T.ShaderMaterial({
    name: key,
    defines,
    side: o.side ?? T.DoubleSide,
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      ...shared,
      uMap: { value: tiling(`t-${l.tex}-c.webp`, true, an) },
      uNrm: { value: tiling(`t-${l.tex}-n.webp`, false, an) },
      uLmA: { value: o.bake?.a ?? blank },
      uLmB: { value: o.bake?.b ?? blank },
      uLs: { value: new T.Vector2(o.bake?.sa ?? 1, o.bake?.sb ?? 1) },
      uTint: { value: new T.Color(...(l.tint ?? [1, 1, 1])) },
      uTile: { value: o.tile ?? l.tile ?? 0.4 },
      uRough: { value: l.rough ?? 1 },
      uMetal: { value: l.metal ?? 0 },
      uF0: { value: l.f0 ?? 0.04 },
      uBump: { value: l.bump ?? 0.6 },
      uEmit: { value: new T.Color(o.emit ?? 0) },
      uRim: { value: new T.Color(0, 0, 0) },
      uTrim: { value: new T.Vector3(...(o.trim ?? [1, 1, 0])) },
      uMark: { value: o.mark ?? blank },
      uFlutter: { value: o.flutter ?? 0 },
      uGlass: { value: o.glass ? 1 : 0 },
      uHeat: { value: 0 },
      uEtch: { value: o.etch?.map ?? blank },
      uCol: { value: o.etch?.col ?? 0 },
      uGlow: { value: new T.Color(0, 0, 0) },
    },
  });
}
