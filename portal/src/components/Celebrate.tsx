"use client";

import { Img } from "@/components/Img";
import { useEffect, useState, type CSSProperties } from "react";
import { art } from "@/lib/game";

const COLORS = ["#4CC468", "#F2C14E", "#259F3C", "#FAE08A", "#E0573A", "#FFFFFF"];

/** One short confetti burst when the result first shows. Skipped for reduced motion. */
export function Confetti({ count = 46 }: { count?: number }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setOn(true);
    const t = setTimeout(() => setOn(false), 4200);
    return () => clearTimeout(t);
  }, []);
  if (!on) return null;
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <i
          key={i}
          style={
            {
              "--x": `${(i * 37) % 100}%`,
              "--c": COLORS[i % COLORS.length],
              "--d": `${2.2 + ((i * 13) % 10) / 6}s`,
              "--dl": `${((i * 7) % 10) / 12}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** Stars land one by one after the score counts up. */
export function StarDrop({ n, delay = 1400 }: { n: number; delay?: number }) {
  return (
    <span className="inline-flex items-end gap-1" role="img" aria-label={`${n} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <Img
          key={i}
          src={art(i < n ? "star" : "star-empty")}
          alt=""
          width={64}
          height={64}
          className="reveal-in"
          style={{ width: i === 1 ? 72 : 56, height: i === 1 ? 72 : 56, marginBottom: i === 1 ? 10 : 0, animationDelay: `${delay + i * 220}ms` }}
        />
      ))}
    </span>
  );
}

/** Sealed chest: tap to open. Rewards are cosmetic only (Proposed). */
export function ChestReveal({ reward }: { reward: { name: string; text: string } }) {
  const [open, setOpen] = useState(false);
  return open ? (
    <div className="reveal-in grid justify-items-center gap-2 text-center" role="status">
      <Img src={art("gift")} alt="" width={110} height={110} className="art" />
      <b className="h-card">{reward.name}</b>
      <p className="meta max-w-[28ch]">{reward.text}</p>
    </div>
  ) : (
    <button type="button" className="chest-btn shake" onClick={() => setOpen(true)} aria-label="Open your reward chest">
      <Img src={art("chest")} alt="" width={120} height={120} />
      <span className="btn btn-main btn-sm !mb-1">Open chest</span>
    </button>
  );
}
