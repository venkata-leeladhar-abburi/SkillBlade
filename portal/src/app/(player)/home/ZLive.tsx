"use client";

import { Img } from "@/components/Img";
import { useEffect, useRef, useState } from "react";
import type { ZStage } from "./z-engine";

/** The season picture in the feed, alive: move to turn the Z and push the blades, press to strike it, or pause it.
 *  The still picture is there first and stays for reduced motion, data saver and devices without WebGL. */
export function ZLive() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ZStage | null>(null);
  const seen = useRef(false);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const off = useRef(false);
  off.current = paused;

  useEffect(() => {
    const el = box.current;
    const c = canvas.current;
    const net = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!el || !c || net?.saveData || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let gone = false;
    let asked = false;
    const run = () => (seen.current && !off.current && !document.hidden ? stage.current?.play() : stage.current?.stop());
    const load = () => {
      asked = true;
      import("./z-engine")
        .then(({ ZStage }) => ZStage.start(c, matchMedia("(max-width: 760px)").matches))
        .then((s) => {
          if (gone) return s.dispose();
          stage.current = s;
          setReady(true);
          run();
        })
        .catch(() => {}); // no WebGL: the still picture stays
    };
    const near = new IntersectionObserver(([e]) => e.isIntersecting && !asked && load(), { rootMargin: "500px" });
    const view = new IntersectionObserver(([e]) => ((seen.current = e.isIntersecting), run()), { threshold: 0.15 });
    const ro = new ResizeObserver(() => stage.current?.size());
    near.observe(el);
    view.observe(el);
    ro.observe(c);
    document.addEventListener("visibilitychange", run);
    return () => {
      gone = true;
      near.disconnect();
      view.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", run);
      stage.current?.dispose();
      stage.current = null;
    };
  }, []);

  useEffect(() => {
    if (paused) stage.current?.stop();
    else if (seen.current) stage.current?.play();
  }, [paused, ready]);

  const move = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    stage.current?.point(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  };
  return (
    <div className="hz" ref={box} data-live={ready || undefined}>
      <Img className="hz-hall" src="/season/z-hall.webp" alt="" width={2000} height={833} loading="lazy" />
      <canvas ref={canvas} aria-hidden="true" />
      <Img className="hz-still" src="/season/z-key.webp" alt="" width={2400} height={1000} loading="lazy" />
      {ready ? (
        <>
          <button
            type="button"
            className="hz-hit"
            aria-label="Strike the Z"
            onPointerMove={move}
            onPointerLeave={() => stage.current?.leave()}
            onClick={() => {
              setPaused(false);
              stage.current?.strike();
            }}
          />
          <button type="button" className="hz-pause" aria-label={paused ? "Play animation" : "Pause animation"} onClick={() => setPaused(!paused)}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path fill="currentColor" d={paused ? "M7 4.5v15l13-7.5z" : "M6 5h4v14H6zM14 5h4v14h-4z"} />
            </svg>
          </button>
        </>
      ) : null}
    </div>
  );
}
