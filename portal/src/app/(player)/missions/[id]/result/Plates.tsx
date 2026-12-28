"use client";

import { Img } from "@/components/Img";
import { useState } from "react";
import { Live } from "@/components/Live";
import { SB_W100 } from "@/lib/rank";

/* The slabs are real 3D pictures (design-system/tools/results/plates.py), drawn 100 units wide.
   One slab stands STEP units higher than the one under it, so any number of them stacks up exactly. */
const S = 100, STEP = 16.2, HALF = 28.5, REF = 5;
const SHORT: Record<string, string> = { ia: "Info order" };
const src = (n: string) => `/results/plate-${n}.webp`;

/** One tower: every slab is one point. Marble was won, glass is still open. It stands on a polished floor. */
function Tower({ won, max, best, next }: { won: number; max: number; best: boolean; next: boolean }) {
  const h = HALF * 2 + (max - 1) * STEP;
  const solid = best ? "green" : "ivory";
  const open = next ? "amber" : "glass";
  // the plate under the top one is finished too: it shows when the top one is lifted
  const kind = (i: number) => (i < won ? `${solid}${i >= won - 2 ? "-top" : ""}` : `${open}${i === max - 1 ? "-top" : ""}`);
  return (
    <span className="mrs-tw" aria-hidden="true">
      <svg viewBox={`0 0 ${S} ${h}`}>
        {Array.from({ length: max }, (_, i) => (
          <image key={i} href={src(kind(i))} width={S} height={S} y={h - HALF - S / 2 - i * STEP} style={{ "--i": i } as React.CSSProperties} className={i >= won ? "is-open" : i === won - 1 ? "is-top" : undefined} />
        ))}
      </svg>
      <svg className="mrs-mirror" viewBox={`0 0 ${S} ${REF * STEP}`}>
        {Array.from({ length: REF }, (_, k) => REF - 1 - k).map((k) => (
          <image key={k} href={src(won ? solid : open)} width={S} height={S} y={k * STEP - S / 2 - HALF + STEP} />
        ))}
      </svg>
    </span>
  );
}

/** Seven towers, 100 plates. Without `parts` nothing is judged yet and every plate is still open. */
export function Plates({ parts, best, next }: { parts?: Record<string, number>; best?: string; next?: string }) {
  const [sel, setSel] = useState(next ?? SB_W100[0].key);
  const c = SB_W100.find((x) => x.key === sel)!;
  const pts = parts?.[sel];
  const open = c.weight - (pts ?? 0);
  return (
    <div className="mrs-pl">
      <Live still />
      <div className="mrs-towers" role="group" aria-label="The seven parts of the score">
        {SB_W100.map((x, t) => (
          <button key={x.key} style={{ "--t": t } as React.CSSProperties} type="button" aria-pressed={sel === x.key} onClick={() => setSel(x.key)} aria-label={parts ? `${x.label}: ${parts[x.key]} of ${x.weight} points` : `${x.label}: up to ${x.weight} points`}>
            <Tower won={parts?.[x.key] ?? 0} max={x.weight} best={x.key === best} next={x.key === next} />
            <span className="mrs-tw-n"><b>{parts?.[x.key] ?? x.weight}</b>{parts ? <small>/{x.weight}</small> : null}</span>
            <span className="mrs-tw-l">{SHORT[x.key] ?? x.label}</span>
          </button>
        ))}
      </div>
      <p className="mrs-ask" aria-live="polite">
        <b>{c.label}</b> {c.asks} {pts === undefined ? <span>Worth {c.weight} points.</span> : <span>{open === 0 ? "Full marks." : `${open} ${open === 1 ? "plate" : "plates"} still open.`}</span>}
      </p>
    </div>
  );
}

/** The way to the next rank: one plate is one step, the plates this mission added are emerald. */
export function Stairs({ steps, had, now }: { steps: number; had: number; now: number }) {
  return (
    <>
      {Array.from({ length: steps }, (_, i) => (
        <Img key={i} src={src(i < had ? "ivory-top" : i < now ? "green-top" : "glass-top")} alt="" width={480} height={480} style={{ "--i": i } as React.CSSProperties} data-new={(i >= had && i < now) || undefined} />
      ))}
    </>
  );
}
