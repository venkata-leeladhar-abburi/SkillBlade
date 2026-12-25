"use client";

import { useEffect, useLayoutEffect, useState } from "react";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Counts up to `value` once on mount (the result reveal). Shows the final value with reduced motion or no JS. */
export function CountUp({ value, ms = 900, delay = 150 }: { value: number; ms?: number; delay?: number }) {
  const [n, setN] = useState(value);
  useIso(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setN(0);
    let raf = 0;
    const t0 = performance.now() + delay;
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      const e = k === 1 ? 1 : 1 - Math.pow(2, -10 * k);
      setN(Math.round(value * e));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // timers still run where frames are paused, so the real number always lands
    const end = setTimeout(() => {
      cancelAnimationFrame(raf);
      setN(value);
    }, delay + ms + 60);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(end);
    };
  }, [value, ms, delay]);
  return <span className="num">{n.toLocaleString("en-IN")}</span>;
}

export function Switch({ label, defaultOn = false, onLabel, offLabel }: { label: string; defaultOn?: boolean; onLabel?: string; offLabel?: string }) {
  const [on, setOn] = useState(defaultOn);
  return (
    <span className="inline-flex items-center gap-3">
      <button type="button" role="switch" aria-checked={on} aria-label={label} className="switch" onClick={() => setOn((v) => !v)} />
      {onLabel || offLabel ? <span className="meta" aria-hidden="true">{on ? onLabel : offLabel}</span> : null}
    </span>
  );
}
