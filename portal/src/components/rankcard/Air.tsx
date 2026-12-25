"use client";

import { useEffect, useRef } from "react";
import type { CardKind } from "@/lib/performance";

/** What moves in the air of each place: sparks in the forge, leaves at the gate, gold dust in the court. */
const AIR = {
  blader: { n: 46, up: -1, speed: 46, size: [0.8, 2.2], hue: ["255,176,84", "255,122,38", "255,214,150"], life: 4.2 },
  rider: { n: 20, up: 1, speed: 26, size: [3, 6.5], hue: ["76,196,104", "37,159,60", "231,202,86"], life: 11 },
  elite: { n: 40, up: -0.35, speed: 14, size: [0.8, 2.4], hue: ["210,156,39", "231,202,86", "176,122,28"], life: 8 },
} as const;

export function Air({ kind }: { kind: CardKind }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const x = c?.getContext("2d");
    if (!c || !x || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const A = AIR[kind];
    let w = 0;
    let h = 0;
    const k = Math.min(devicePixelRatio, 1.5);
    const size = () => {
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * k;
      c.height = h * k;
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(c);
    const born = (first: boolean) => {
      const life = A.life * (0.6 + Math.random() * 0.8);
      const x0 = kind === "blader" ? w * (0.5 + Math.random() * 0.42) : Math.random() * w * 1.1;
      const y0 = kind === "blader" ? h * (0.42 + Math.random() * 0.4) : kind === "rider" ? -10 - Math.random() * h * 0.3 : Math.random() * h;
      return { x: x0, y: first && kind === "rider" ? Math.random() * h : y0, s: A.size[0] + Math.random() * (A.size[1] - A.size[0]), v: A.speed * (0.5 + Math.random()), c: A.hue[Math.floor(Math.random() * 3)], p: Math.random() * 6.3, life, t: first ? Math.random() * life : 0 };
    };
    const P = Array.from({ length: A.n }, () => born(true));
    let raf = 0;
    let last = 0;
    let seen = true;
    const tick = (now: number) => {
      raf = seen && !document.hidden ? requestAnimationFrame(tick) : 0;
      const dt = Math.min(0.033, (now - last) / 1000 || 0);
      last = now;
      x.setTransform(k, 0, 0, k, 0, 0);
      x.clearRect(0, 0, w, h);
      P.forEach((p, i) => {
        p.t += dt;
        p.x += Math.sin(p.p + p.t * 1.7) * 16 * dt - (kind === "rider" ? 14 * dt : 0);
        p.y += p.v * A.up * dt;
        if (p.t > p.life || p.y > h + 12) P[i] = born(false);
        const a = Math.sin(Math.min(1, p.t / p.life) * Math.PI);
        x.fillStyle = `rgba(${p.c},${(a * (kind === "rider" ? 0.8 : 0.95)).toFixed(3)})`;
        if (kind === "rider") {
          x.save();
          x.translate(p.x, p.y);
          x.rotate(p.p + p.t * 0.9);
          x.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(p.t * 1.6 + p.p)));
          x.beginPath();
          x.moveTo(-p.s, 0);
          x.quadraticCurveTo(0, -p.s * 0.75, p.s, 0);
          x.quadraticCurveTo(0, p.s * 0.75, -p.s, 0);
          x.fill();
          x.restore();
        } else {
          x.beginPath();
          x.arc(p.x, p.y, p.s, 0, 6.3);
          x.fill();
        }
      });
    };
    const wake = () => {
      if (!raf && seen && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      wake();
    });
    io.observe(c);
    document.addEventListener("visibilitychange", wake);
    wake();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", wake);
    };
  }, [kind]);
  return <canvas ref={ref} className="rk-air" aria-hidden="true" />;
}
