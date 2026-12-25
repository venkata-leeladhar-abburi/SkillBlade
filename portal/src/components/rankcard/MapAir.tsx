"use client";

import { useEffect, useRef } from "react";
import { STOPS } from "@/lib/ascent-path";

/** Where the landmarks stand in the picture (0 to 1): the sword in the stones and the burning wheel. */
const SWORD = [0.148, 0.62];
const WHEEL = [0.331, 0.61];

/** Life on the mountain: lights round the sword, a few sparks at the forge, spray and leaves at the gate, light over the court, birds between them. */
export function MapAir({ paused }: { paused: boolean }) {
  const off = useRef(paused);
  off.current = paused;
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const x = c?.getContext("2d");
    if (!c || !x || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let w = 0;
    let h = 0;
    const size = () => {
      const k = Math.min(devicePixelRatio, 1.5);
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * k;
      c.height = h * k;
      x.setTransform(k, 0, 0, k, 0, 0);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(c);
    const r = Math.random;
    const [, , gate, court] = STOPS;
    const sparks = Array.from({ length: 26 }, () => ({ p: r(), q: r(), s: 0.5 + r(), k: r() }));
    const motes = Array.from({ length: 30 }, () => ({ p: r(), q: r(), s: 0.5 + r(), k: r() }));
    const leaves = Array.from({ length: 26 }, () => ({ p: r(), q: r(), s: 0.5 + r(), k: r() }));
    const dust = Array.from({ length: 46 }, () => ({ p: r(), q: r(), s: 0.5 + r(), k: r() }));
    const birds = Array.from({ length: 9 }, (_, i) => ({ dx: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.011, dy: Math.ceil(i / 2) * 0.012 + r() * 0.006, f: r() * 6 }));
    let raf = 0;
    let seen = false;
    let last = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (!seen || off.current || document.hidden || now - last < 30) return;
      last = now;
      const t = now / 1000;
      x.clearRect(0, 0, w, h);
      const u = w / 1700;
      // light over the summit
      const cx0 = court[0] * w;
      const cy0 = (court[1] - 0.09) * h;
      const beam = x.createLinearGradient(cx0 - 60 * u, 0, cx0 + 60 * u, 0);
      const a = 0.2 + 0.05 * Math.sin(t * 0.9);
      beam.addColorStop(0, "rgba(243,219,122,0)");
      beam.addColorStop(0.5, `rgba(250,238,154,${a})`);
      beam.addColorStop(1, "rgba(243,219,122,0)");
      x.globalCompositeOperation = "lighter";
      x.fillStyle = beam;
      x.fillRect(cx0 - 60 * u, 0, 120 * u, cy0);
      for (const m of dust) {
        const k = (m.p + t * 0.028 * m.s) % 1;
        x.fillStyle = `rgba(243,219,122,${Math.sin(k * 3.14) * 0.75})`;
        x.beginPath();
        x.arc(cx0 + (m.q - 0.5) * 210 * u + Math.sin(t * 0.6 + m.k * 9) * 9, cy0 + 60 * u - k * 210 * u, (0.6 + m.k * 1.3) * u, 0, 7);
        x.fill();
      }
      // slow lights rise round the sword in the stones
      for (const m of motes) {
        const k = (m.p + t * 0.022 * m.s) % 1;
        x.fillStyle = `rgba(250,238,154,${Math.sin(k * 3.14) * 0.85})`;
        x.beginPath();
        x.arc((SWORD[0] + (m.q - 0.5) * 0.075) * w + Math.sin(t * 0.5 + m.k * 9) * 8, (SWORD[1] + 0.09) * h - k * 190 * u, (0.7 + m.k * 1.4) * u, 0, 7);
        x.fill();
      }
      // a few sparks off the forge wheel
      for (const m of sparks) {
        const k = (m.p + t * 0.11 * m.s) % 1;
        const px = (WHEEL[0] + (m.q - 0.5) * 0.05) * w + Math.sin(t * 1.6 + m.q * 20) * 12 * k + k * 24 * u;
        const py = (WHEEL[1] - 0.02) * h - k * 150 * u;
        x.fillStyle = `rgba(255,${120 + m.k * 90},50,${(1 - k) * 0.9})`;
        x.beginPath();
        x.arc(px, py, (0.6 + m.k * 1.2) * u, 0, 7);
        x.fill();
      }
      x.globalCompositeOperation = "source-over";
      for (const m of leaves) {
        const k = (m.p + t * 0.035 * m.s) % 1;
        const px = (gate[0] - 0.1 + k * 0.24) * w;
        const py = (gate[1] - 0.24 + m.q * 0.24 + k * 0.12) * h + Math.sin(t * 1.3 + m.k * 9) * 11;
        x.save();
        x.translate(px, py);
        x.rotate(t * m.s + m.k * 7);
        x.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(t * 1.7 + m.k * 9)));
        x.fillStyle = m.k > 0.6 ? "rgba(210,156,39,.95)" : "rgba(37,159,60,.95)";
        x.globalAlpha = Math.sin(k * 3.14);
        x.beginPath();
        x.ellipse(0, 0, 4.2 * u, 1.9 * u, 0, 0, 7);
        x.fill();
        x.restore();
      }
      // a flock crosses the valley
      const fx = ((t * 0.012) % 1.3) - 0.15;
      x.strokeStyle = "rgba(20,28,24,.72)";
      x.lineWidth = 1.7 * u;
      for (const b of birds) {
        const px = (fx - Math.abs(b.dx)) * w;
        const py = (0.25 + b.dx * 0.9 + 0.02 * Math.sin(t * 0.4 + b.f)) * h;
        const f = Math.sin(t * 7 + b.f) * 4 * u;
        x.beginPath();
        x.moveTo(px - 8 * u, py - f);
        x.quadraticCurveTo(px - 3 * u, py - 2 * u, px, py);
        x.quadraticCurveTo(px + 3 * u, py - 2 * u, px + 8 * u, py - f);
        x.stroke();
      }
    };
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting));
    io.observe(c);
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, []);
  return <canvas ref={ref} className="rk-map-air" aria-hidden="true" />;
}
