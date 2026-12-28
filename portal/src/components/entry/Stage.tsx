"use client";

import { Img } from "@/components/Img";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { cx } from "@/components/ui";

/** The four worlds, lowest rank first. mid = where the subject stands in the picture, 0 left to 1 right. */
export const WORLDS = [
  { key: "moor", place: "The Field of Blades", mid: 0.5 },
  { key: "forge", place: "The Forge", mid: 0.5 },
  { key: "sky", place: "The Cloud Gate", mid: 0.48 },
  { key: "court", place: "The Crown Court", mid: 0.53 },
] as const;

/** one: a single world fills the stage. open: one is wide, the other three are thin blades. all: four equal blades. */
export type View = { kind: "one" | "open"; at: number } | { kind: "all" };

/** Where the cuts between the worlds stand, in % of the stage. */
function cuts(v: View): number[] {
  if (v.kind === "all") return [0, 23.5, 47, 70.5, 100];
  if (v.kind === "one") return [0, 1, 2, 3, 4].map((i) => (i <= v.at ? 0 : 100));
  const thin = 11;
  return [0, 1, 2, 3, 4].map((i) => (i <= v.at ? i * thin : 100 - (4 - i) * thin));
}

/** The pictures on the right. Nothing is ever written on them. */
export function Stage({ view, onPick, children }: { view: View; onPick?: ((i: number) => void) | null; children?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(true);
  const x = cuts(view);
  const at = view.kind === "all" ? -1 : view.at;

  useEffect(() => {
    const net = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    setPaused(matchMedia("(prefers-reduced-motion: reduce)").matches || !!net?.saveData);
  }, []);

  function lean(e: PointerEvent) {
    if (e.pointerType !== "mouse" || !box.current) return;
    const r = box.current.getBoundingClientRect();
    box.current.style.setProperty("--px", String(((e.clientX - r.left) / r.width) * 2 - 1));
    box.current.style.setProperty("--py", String(((e.clientY - r.top) / r.height) * 2 - 1));
  }

  return (
    <div ref={box} className={cx("en-stage", `is-${view.kind}`, onPick && "can")} onPointerMove={lean}>
      {WORLDS.map((w, i) => (
        <div
          key={w.key}
          className={cx("en-cut", i === at && "on")}
          onClick={onPick ? () => onPick(i) : undefined}
          onPointerEnter={onPick ? (e) => e.pointerType === "mouse" && onPick(i) : undefined}
          style={
            {
              "--a": `${x[i]}%`,
              "--b": `${x[i + 1]}%`,
              "--g": x[i + 1] === 100 || x[i] === x[i + 1] ? "0px" : "var(--gap)",
              "--c": `calc(${(x[i] + x[i + 1]) / 2}cqw + ${x[i + 1] === 100 ? 4 : 8.5}cqh)`,
              "--mid": w.mid,
            } as CSSProperties
          }
        >
          <Scene world={w.key} play={i === at && !paused} need={i === at || view.kind !== "one"} />
        </div>
      ))}
      {children}
      {at >= 0 ? (
        <button type="button" className="en-pause" aria-label={paused ? "Play the moving picture" : "Pause the moving picture"} onClick={() => setPaused((p) => !p)}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d={paused ? "M6 3.5v13L16.5 10Z" : "M5 4h3.6v12H5zM11.4 4H15v12h-3.6z"} />
          </svg>
        </button>
      ) : null}
    </div>
  );
}

/** A picture first, then the same moment as a silent loop. The loop is only fetched for the world on show. */
function Scene({ world, play, need }: { world: string; play: boolean; need: boolean }) {
  const v = useRef<HTMLVideoElement>(null);
  const [seen, setSeen] = useState(false);
  const [film, setFilm] = useState<"" | "-m" | null>(null);
  const [runs, setRuns] = useState(false);
  useEffect(() => {
    if (need) setSeen(true);
  }, [need]);
  useEffect(() => {
    if (!play) return void v.current?.pause();
    let t = 0;
    const roll = () => {
      setFilm(matchMedia("(max-width: 900px)").matches ? "-m" : "");
      t = window.setTimeout(() => v.current?.play().catch(() => {}), 30);
    };
    // the form and the still picture come first, the film only after the page has loaded
    if (document.readyState === "complete") roll();
    else window.addEventListener("load", roll, { once: true });
    return () => {
      clearTimeout(t);
      window.removeEventListener("load", roll);
    };
  }, [play]);
  return (
    <div className="en-scene" aria-hidden="true">
      <div>
        {need || seen ? <Img src={`/worlds/${world}.webp`} alt="" width={1600} height={1200} fetchPriority={play ? "high" : undefined} /> : null}
        {film !== null ? (
          <video
            ref={(el) => {
              v.current = el;
              if (el) el.muted = true;
            }}
            className={cx(runs && "on")}
            src={`/worlds/${world}${film}.mp4`}
            muted
            loop
            playsInline
            preload="auto"
            tabIndex={-1}
            onPlaying={() => setRuns(true)}
          />
        ) : null}
      </div>
    </div>
  );
}

export function Logo() {
  return (
    <Link href="/" className="en-logo" aria-label="Skillblade, start page">
      <Img src="/brand/skillblade-z.webp" width={54} height={42} alt="" />
      <Img className="ink" src="/brand/skillblade-word-ink.webp" width={150} height={14} alt="" />
      <Img className="pearl" src="/brand/skillblade-word-pearl.webp" width={150} height={14} alt="" />
    </Link>
  );
}

interface Show {
  show(v: View): void;
  /** Lets a page react when someone picks a world on the stage. */
  onPick(f: ((i: number) => void) | null): void;
}
const Ctx = createContext<Show | null>(null);
export function useStage() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStage needs the entry layout");
  return s;
}

/** Form on the left, worlds on the right. It sits in the layout, so the worlds carry on from login into sign-up. */
export function Split({ children }: { children: ReactNode }) {
  const [view, setView] = useState<View>({ kind: "one", at: 2 });
  const [pick, setPick] = useState<((i: number) => void) | null>(null);
  const show = useCallback((v: View) => setView(v), []);
  const onPick = useCallback((f: ((i: number) => void) | null) => setPick(() => f), []);
  const ctx = useMemo(() => ({ show, onPick }), [show, onPick]);
  return (
    <div className="en">
      <Stage view={view} onPick={pick} />
      <Ctx.Provider value={ctx}>{children}</Ctx.Provider>
    </div>
  );
}
