"use client";

import { Img } from "@/components/Img";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { CardData } from "@/lib/performance";
import { fmt } from "@/lib/rank";
import { cx } from "../ui";

const SRC = "/ascent";

/** XP that climbs from the old total to the new one, right after the card lands face up. */
function Rise({ from, to }: { from: number; to: number }) {
  const [n, setN] = useState(from);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(to);
      return;
    }
    let raf = 0;
    const t0 = performance.now() + 1700;
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 1100));
      setN(Math.round(from + (to - from) * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [from, to]);
  return <>{fmt(n)}</>;
}

/** The front: a frame rendered with real light, a portrait seen through its window, and live text on the blank plates. */
export function CardFace({ d, tier = d.tier, from, drop, count }: { d: CardData; tier?: number; from?: number; drop?: number; count?: string }) {
  return (
    <>
      <span className="rk-win">
        <Img className="rk-por" src={`${SRC}/${d.kind}-portrait.webp`} alt="" width={960} height={1200} />
        <span className="rk-shade" />
        <Img className="rk-z" src="/brand/skillblade-z.webp" alt="Skillblade" width={84} height={65} />
        <span className="rk-id num">{d.playerId}</span>
      </span>
      <Img className="rk-frame" src={`${SRC}/${d.kind}-front.webp`} alt="" width={1056} height={1584} />
      <span className="rk-name">
        <small>
          {d.rank} {d.roman}
          {d.element ? ` · ${d.element}` : ""}
        </small>
        <b style={d.tag.length > 7 ? { fontSize: "11cqw" } : undefined}>{d.tag}</b>
      </span>
      <span className="rk-gems" role="img" aria-label={`Tier ${tier} of 5`}>
        {[1, 2, 3, 4, 5].map((n) => (n <= tier ? <Img key={n} className={cx(n === drop && "rk-new")} src={`${SRC}/${d.kind}-gem.webp`} alt="" width={160} height={160} style={{ "--i": n - 1 } as CSSProperties} /> : null))}
      </span>
      <dl className="rk-cells num">
        <div>
          <dt>XP</dt>
          <dd>{from == null ? fmt(d.xp) : <Rise key={count} from={from} to={d.xp} />}</dd>
        </div>
        <div>
          <dt>Overall</dt>
          <dd>{d.overall ?? "–"}</dd>
        </div>
        <div>
          <dt>ZP</dt>
          <dd>{fmt(d.zp)}</dd>
        </div>
      </dl>
    </>
  );
}

/**
 * The collectible card. It leans toward the pointer, and the portrait slides behind the frame,
 * so the window has real depth. `turns` is the number of half turns: odd shows the back.
 */
export function LuxCard({ d, turns, drop, from, count, flash, children }: { d: CardData; turns: number; drop?: number; from?: number; count?: string; flash?: boolean; children?: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const back = Math.abs(turns % 2) === 1;

  useEffect(() => {
    const el = root.current;
    if (!el || !matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) - 0.5;
      const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty("--x", x.toFixed(3));
        el.style.setProperty("--y", y.toFixed(3));
        el.dataset.lit = "";
      });
    };
    const leave = () => {
      cancelAnimationFrame(raf);
      el.style.setProperty("--x", "0");
      el.style.setProperty("--y", "0");
      delete el.dataset.lit;
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div ref={root} className="rk-card" data-kind={d.kind} data-flash={flash ? "" : undefined}>
      <div className="rk-tilt">
        <div className="rk-turn" style={{ transform: `rotateY(${turns * 180}deg)` }}>
          <article className="rk-face" aria-label={`Rank Card: ${d.tag}, ${d.rank} ${d.roman}`} aria-hidden={back} inert={back}>
            <CardFace d={d} drop={drop} from={from} count={count} />
            <span className="rk-sheen" aria-hidden="true" />
          </article>
          <div className="rk-face rk-back" aria-hidden={!back} inert={!back}>
            <Img className="rk-frame" src={`${SRC}/${d.kind}-back.webp`} alt="" width={704} height={1056} />
            <Img className="rk-backz" src="/brand/skillblade-z.webp" alt="Skillblade" width={210} height={162} />
            <span className="rk-sheen" aria-hidden="true" />
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}
