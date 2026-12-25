"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cx } from "@/components/ui";
import type { BuildSpec } from "@/lib/duels";

/** One player's build: the same brief and the same facts, laid out the way that player chose. */
function Build({ s, look }: { s: BuildSpec; look: "a" | "b" }) {
  return (
    <div className={cx("bd", look, s.kind)}>
      <p className="bd-brand">{s.brand}</p>
      <div className="bd-head">
        <p className="bd-t">{s.title}</p>
        <p className="bd-p">{s.text}</p>
      </div>
      <div className="bd-main">
        {s.stars ? (
          <p className="bd-stars">
            {[1, 2, 3, 4, 5].map((i) => (
              <svg key={i} viewBox="0 0 24 24" data-on={i <= (s.stars ?? 0) || undefined}>
                <path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z" />
              </svg>
            ))}
          </p>
        ) : null}
        {s.field ? <p className="bd-field">{s.field}</p> : null}
        <ul className="bd-items">
          {s.items.map(([a, b], i) => (
            <li key={a} data-on={i === s.pick || undefined}>
              <span>{a}</span>
              {b ? <b>{b}</b> : null}
            </li>
          ))}
        </ul>
        {s.action ? <p className="bd-go">{s.action}</p> : null}
      </div>
    </div>
  );
}

/** Both builds in one frame, cut by a sword: drag it, use the arrow keys, or press a name. */
export function Compare({ spec, left, right }: { spec: BuildSpec; left: string; right: string }) {
  const [v, setV] = useState(50);
  const [slide, setSlide] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // the sword draws the cut once, when the builds come into view
  useEffect(() => {
    const el = box.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches || el.getBoundingClientRect().top < innerHeight * 0.6) return;
    setV(100);
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setSlide(true);
        setV((x) => (x === 100 ? 50 : x));
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const go = (x: number) => {
    setSlide(true);
    setV(x);
  };
  return (
    <div className={cx("cp", slide && "slide", v === 100 && "all-a", v === 0 && "all-b")} style={{ "--v": v / 100 } as CSSProperties}>
      <div className="cp-who">
        <button type="button" aria-pressed={v === 100} onClick={() => go(v === 100 ? 50 : 100)}>
          {left}
        </button>
        <button type="button" aria-pressed={v === 0} onClick={() => go(v === 0 ? 50 : 0)}>
          {right}
        </button>
      </div>
      <div className="cp-box" ref={box}>
        <div className="cp-view" aria-hidden="true">
          <Build s={spec} look="b" />
          <div className="cp-top">
            <Build s={spec} look="a" />
          </div>
        </div>
        <i className="cp-sword" aria-hidden="true" />
        <input
          type="range"
          min={0}
          max={100}
          value={v}
          aria-label="Move the sword between the two builds"
          aria-valuetext={v === 100 ? `All of ${left}` : v === 0 ? `All of ${right}` : `${v}% ${left}, ${100 - v}% ${right}`}
          onChange={(e) => {
            setSlide(false);
            setV(Number(e.target.value));
          }}
        />
      </div>
    </div>
  );
}
