"use client";

import { useEffect, useRef } from "react";
import "./live.css";

/** Makes the element it sits in come alive. It adds nothing you can see itself.
 *  --px / --py : where the pointer is, -1 to 1, eased. On touch screens the scroll position moves --py instead.
 *  data-seen   : "wait" until the element is on screen for the first time, then "go". Without scripts neither is set and everything stands in its final place. */
export function Live({ still = false }: { still?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current?.parentElement;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let near = false;
    const to = { x: 0, y: 0 };
    const at = { x: 0, y: 0 };
    const step = () => {
      at.x += (to.x - at.x) * 0.09;
      at.y += (to.y - at.y) * 0.09;
      const rest = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) < 0.002;
      if (rest) Object.assign(at, to);
      el.style.setProperty("--px", at.x.toFixed(4));
      el.style.setProperty("--py", at.y.toFixed(4));
      raf = rest ? 0 : requestAnimationFrame(step);
    };
    const go = (x: number, y: number) => {
      to.x = Math.max(-1, Math.min(1, x));
      to.y = Math.max(-1, Math.min(1, y));
      if (!raf) raf = requestAnimationFrame(step);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      el.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
      el.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
      el.dataset.glow = "";
      go(x * 2 - 1, y * 2 - 1);
    };
    const leave = () => {
      delete el.dataset.glow;
      go(0, 0);
    };
    const scroll = () => {
      if (!near) return;
      const r = el.getBoundingClientRect();
      go(0, ((r.top + r.height / 2) / innerHeight) * 2 - 1);
    };

    const box = el.getBoundingClientRect();
    if (box.top > innerHeight * 0.9) el.dataset.seen = "wait";
    // a large element counts as seen once a good part of the screen shows it
    const io = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
        if (el.dataset.seen !== "go" && (e.intersectionRatio > 0.35 || e.intersectionRect.height > innerHeight * 0.4)) el.dataset.seen = "go";
      },
      { threshold: [0, 0.2, 0.36, 0.6] },
    );
    io.observe(el);
    const touch = matchMedia("(hover: none)").matches;
    if (!still) {
      if (touch) addEventListener("scroll", scroll, { passive: true });
      else {
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", leave);
      }
    }
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      removeEventListener("scroll", scroll);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      for (const v of ["--px", "--py", "--gx", "--gy"]) el.style.removeProperty(v);
    };
  }, [still]);
  return <i ref={ref} hidden />;
}

/** Gold leaf and emerald chips drifting through the light of a picture. Draws only while it is on screen. */
export function Flecks({ n = 26 }: { n?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const g = c?.getContext("2d");
    if (!c || !g || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const css = getComputedStyle(document.documentElement);
    const hue = ["--color-au400", "--color-au500", "--color-au300", "--color-g500"].map((v) => css.getPropertyValue(v).trim() || "#D29C27");
    let w = 0;
    let h = 0;
    const size = () => {
      const d = Math.min(2, devicePixelRatio);
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * d;
      c.height = h * d;
      g.setTransform(d, 0, 0, d, 0, 0);
    };
    size();
    const R = (a: number, b: number) => a + Math.random() * (b - a);
    const P = Array.from({ length: n }, (_, i) => ({ x: Math.random(), y: Math.random(), z: R(0.35, 1), a: R(0, 6.3), s: R(0.4, 1.3), t: R(0, 6.3), c: hue[i % hue.length] }));
    let raf = 0;
    let last = 0;
    const draw = (t: number) => {
      const dt = Math.min(50, t - last) / 1000;
      last = t;
      g.clearRect(0, 0, w, h);
      for (const p of P) {
        p.y += dt * 0.035 * p.z;
        p.x += dt * 0.012 * Math.sin(t / 2600 + p.t);
        p.a += dt * p.s * 0.5;
        if (p.y > 1.04) Object.assign(p, { y: -0.04, x: Math.random() });
        const turn = Math.cos(t / 700 + p.t * 3); // the leaf turns and flashes when it faces the light
        const r = 2 + p.z * 4;
        g.save();
        g.translate(p.x * w, p.y * h);
        g.rotate(p.a);
        g.scale(1, 0.18 + 0.82 * Math.abs(turn));
        g.globalAlpha = Math.min(1, p.z * (0.45 + 0.55 * Math.abs(turn))) * Math.min(1, p.y * 8 + 0.1) * Math.min(1, (1 - p.y) * 5);
        g.fillStyle = p.c;
        g.beginPath();
        g.moveTo(-r, -r * 0.3);
        g.lineTo(r * 0.5, -r * 0.6);
        g.lineTo(r, r * 0.35);
        g.lineTo(-r * 0.4, r * 0.55);
        g.fill();
        g.restore();
      }
      raf = requestAnimationFrame(draw);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame((t) => ((last = t), draw(t)));
    });
    io.observe(c);
    const ro = new ResizeObserver(size);
    ro.observe(c);
    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [n]);
  return <canvas ref={ref} className="lv-flecks" aria-hidden="true" />;
}
