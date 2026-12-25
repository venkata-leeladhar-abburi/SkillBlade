/**
 * The 404 clouds. A pointer sweeps them away and they slowly drift back; sweep enough and the sky stays clear.
 * One small see-through shader over a picture, so the page needs no 3D download.
 */
const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `precision highp float;
uniform sampler2D uNoise, uMask; uniform vec2 uRes; uniform float uTime, uWin;
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return texture2D(uNoise, (i + f + .5) / 256.).r; }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * noise(p); p = p * 2.03 + 17.; a *= .5; } return s; }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; vec2 q = uv * vec2(uRes.x / uRes.y, 1.);
  vec2 d = vec2(uTime * .03, uTime * .008);
  float roll = fbm(q * 1.7 + d); vec2 w = q * 3.1 + d * 1.7 + roll * 1.5;
  float n = fbm(w); float up = fbm(w + vec2(-.16, .2));
  float open = texture2D(uMask, vec2(uv.x, 1. - uv.y)).r;
  float body = smoothstep(.1, .62, 1.06 + (n - .5) * 1.3 - open * 1.5 - uWin * 2.);
  float light = clamp(.58 + (n - up) * 2.1 + (roll - .5) * .5, 0., 1.);
  vec3 c = mix(vec3(.66, .78, .75), vec3(.985, .975, .94), light);
  float a = body * (.93 + .07 * light);
  gl_FragColor = vec4(c * a, a);
}`;
const W = 64;
const H = 64;

export interface Clouds {
  /** Sweep at a spot, 0 to 1 from the top left of the canvas. */
  to(x: number, y: number): void;
  clear(): void;
  stop(): void;
}

export function clouds(cv: HTMLCanvasElement, still: boolean, won: () => void): Clouds | null {
  const gl = cv.getContext("webgl", { antialias: false, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) return null;
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const grey = new Uint8Array(256 * 256).map(() => Math.random() * 256);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 256, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, grey);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.uniform1i(u("uNoise"), 0);
  gl.uniform1i(u("uMask"), 1);
  const res = u("uRes"), time = u("uTime"), win = u("uWin");

  const open = new Float32Array(W * H);
  const bytes = new Uint8Array(W * H);
  let spot: { x: number; y: number } | null = null;
  let raf = 0, last = performance.now(), t = 0, goal = 0, w = 0, dead = false;

  function sweep(x: number, y: number, power = 1) {
    const asp = cv.clientWidth / Math.max(1, cv.clientHeight);
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const d = Math.hypot(((i + 0.5) / W - x) * asp, (j + 0.5) / H - y);
        const k = Math.max(0, 1 - d / 0.24) * power;
        if (k > 0) open[j * W + i] = Math.max(open[j * W + i], Math.min(1, k * 1.7));
      }
  }
  function draw(dt: number) {
    t += still ? 0 : dt;
    const fade = goal || still ? 1 : Math.exp(-dt / 16);
    let sum = 0;
    for (let i = 0; i < open.length; i++) {
      open[i] *= fade;
      if (open[i] > 0.5) sum++;
      bytes[i] = open[i] * 255;
    }
    if (!goal && spot && sum / open.length > 0.4) {
      goal = 1;
      won();
    }
    w = still ? goal : Math.min(goal, w + dt / 2.2);
    gl!.viewport(0, 0, cv.width, cv.height);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.LUMINANCE, W, H, 0, gl!.LUMINANCE, gl!.UNSIGNED_BYTE, bytes);
    gl!.uniform2f(res, cv.width, cv.height);
    gl!.uniform1f(time, t + 40);
    gl!.uniform1f(win, w * w * (3 - 2 * w));
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }
  const size = () => {
    // clouds are soft, so they never need full retina pixels
    cv.width = Math.max(1, Math.round(cv.clientWidth));
    cv.height = Math.max(1, Math.round(cv.clientHeight));
    if (still) draw(0);
  };
  const tick = (now: number) => {
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!document.hidden) {
      // until someone starts sweeping, a slow wind opens a window onto the city
      if (!spot && !goal) sweep(0.5 + Math.sin(t * 0.45) * 0.1, 0.44 + Math.sin(t * 0.7) * 0.05, 0.85);
      draw(dt);
    }
    if (w < 1) raf = requestAnimationFrame(tick);
  };
  sweep(0.5, 0.44, 0.85);
  size();
  addEventListener("resize", size);
  if (!still) raf = requestAnimationFrame(tick);
  return {
    to(x, y) {
      // fill the way from the last spot, so a fast hand leaves no gaps
      const a = spot ?? { x, y };
      const n = Math.max(1, Math.ceil(Math.hypot(x - a.x, y - a.y) / 0.06));
      for (let i = 1; i <= n; i++) sweep(a.x + ((x - a.x) * i) / n, a.y + ((y - a.y) * i) / n);
      spot = { x, y };
      if (still) draw(0);
    },
    clear() {
      if (!goal) won();
      goal = 1;
      if (still) draw(0);
    },
    stop() {
      dead = true;
      cancelAnimationFrame(raf);
      removeEventListener("resize", size);
    },
  };
}
