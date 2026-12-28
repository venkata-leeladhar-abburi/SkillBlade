"use client";

import { Img } from "@/components/Img";
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { cx } from "@/components/ui";
import type { Player } from "@/lib/types";
import { Fighter } from "../../Fighter";
import type { DuelStage } from "./duel-engine";

export interface HallHandle {
  strike: (lead: number, hit: () => void) => void;
}

/** The marble hall: both players in their arches, two live swords between them. Move to turn the swords, press to make them clash.
 *  A still pair of swords is there first and stays for reduced motion, data saver and devices without WebGL. */
export function Hall({ a, b, crown, children, ref, onLive }: { a: Player; b: Player; crown?: "a" | "b" | null; children?: ReactNode; ref?: Ref<HallHandle>; onLive?: (yes: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<DuelStage | null>(null);
  const said = useRef(onLive);
  said.current = onLive;
  const [live, setLive] = useState(false);

  useImperativeHandle(
    ref,
    () => ({
      strike: (lead, hit) => {
        if (!stage.current) return hit();
        // on a slow device the score does not wait for the picture
        let told = false;
        const once = () => {
          if (told) return;
          told = true;
          clearTimeout(late);
          hit();
        };
        const late = window.setTimeout(once, 520);
        stage.current.strike(lead, once);
      },
    }),
    [],
  );

  useEffect(() => {
    const el = box.current;
    const c = canvas.current;
    const net = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!el || !c || net?.saveData || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      said.current?.(false);
      return;
    }
    let gone = false;
    let seen = true;
    const run = () => stage.current?.on(seen && !document.hidden);
    import("./duel-engine")
      .then(({ DuelStage }) => DuelStage.start(c))
      .then((s) => {
        if (gone) return s.dispose();
        stage.current = s;
        setLive(true);
        run();
        said.current?.(true);
      })
      .catch(() => !gone && said.current?.(false)); // no WebGL: the still swords stay
    const io = new IntersectionObserver(([e]) => ((seen = e.isIntersecting), run()));
    const ro = new ResizeObserver(() => stage.current?.size());
    io.observe(el);
    ro.observe(c);
    document.addEventListener("visibilitychange", run);
    return () => {
      gone = true;
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", run);
      stage.current?.dispose();
      stage.current = null;
    };
  }, []);

  const move = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 2 - 1;
    const y = 1 - ((e.clientY - r.top) / r.height) * 2;
    stage.current?.point(x, y);
    box.current?.style.setProperty("--px", x.toFixed(3));
    box.current?.style.setProperty("--py", (-y).toFixed(3));
  };
  const leave = () => {
    stage.current?.point(0, 0);
    box.current?.style.setProperty("--px", "0");
    box.current?.style.setProperty("--py", "0");
  };
  return (
    <div className="dz-pic" ref={box} data-live={live || undefined}>
      <picture>
        <source media="(max-width: 760px)" srcSet="/arena/hall-m.webp" />
        <Img className="dz-hall" src="/arena/hall.webp" alt="" width={2400} height={1000} fetchPriority="high" />
      </picture>
      {([["a", a, "right"], ["b", b, "left"]] as const).map(([k, p, look]) => (
        <div key={k} className={cx("dz-arch", k)} aria-hidden="true">
          <div className="dz-in">
            <Fighter player={p} look={look} />
          </div>
          {crown === k ? <Img className="dz-crown" src="/arena/crown.webp" alt="" width={640} height={499} /> : null}
        </div>
      ))}
      <div className="dz-still" aria-hidden="true">
        <i />
        <i />
      </div>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
      {live ? <button type="button" className="dz-hit" aria-label="Clash the swords" onPointerMove={move} onPointerLeave={leave} onClick={() => stage.current?.strike(Math.random() < 0.5 ? -1 : 1)} /> : null}
    </div>
  );
}
