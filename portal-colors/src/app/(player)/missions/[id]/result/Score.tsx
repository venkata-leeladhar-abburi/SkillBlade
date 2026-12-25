"use client";

import { useEffect, useRef } from "react";

/** The big score. Its ink level is the score itself, and it is poured in when the page opens. Without scripts it is simply full to the right level. */
export function Score({ n }: { n: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ms = 1900;
    let raf = 0;
    let t0 = 0;
    const set = (v: number) => el.style.setProperty("--s", String(v));
    const tick = (t: number) => {
      t0 ||= t;
      const k = Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      // the surface sways a little while it rises, then comes to rest
      set(k < 1 ? n * e + Math.sin(k * 15) * 2.6 * (1 - k) * Math.min(1, k * 4) : n);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const end = setTimeout(() => {
      cancelAnimationFrame(raf);
      set(n);
    }, ms + 500);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(end);
      set(n);
    };
  }, [n]);
  return (
    <span ref={ref} aria-hidden="true" data-n={n} style={{ "--s": n } as React.CSSProperties}>
      {n}
    </span>
  );
}
