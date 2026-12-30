import { Img } from "@/components/Img";
import type { CSSProperties } from "react";
import { cx } from "@/components/ui";
import { CHAMPIONS, championOf, type Champion } from "@/lib/champions";
import type { Player } from "@/lib/types";

/** Where the head sits in each cut-out, as parts of the picture: x = centre, y = top of the hair, h = hair to chin.
 *  s: a close portrait has a larger head than a figure that shows the whole coat; this keeps both the same size on the stage. */
const HEAD: Record<string, { x: number; y: number; h: number; s?: number }> = {
  [CHAMPIONS.crown.img]: { x: 0.49, y: 0.015, h: 0.28 },
  [CHAMPIONS.cross.img]: { x: 0.53, y: 0.08, h: 0.17 },
  [CHAMPIONS.wings.img]: { x: 0.54, y: 0.005, h: 0.195 },
  [CHAMPIONS.star.img]: { x: 0.4, y: 0.03, h: 0.44, s: 1.62 },
  [CHAMPIONS.storm.img]: { x: 0.48, y: 0.045, h: 0.37, s: 1.62 },
  [CHAMPIONS.gear.img]: { x: 0.45, y: 0.08, h: 0.38, s: 1.62 },
  [CHAMPIONS.peacock.img]: { x: 0.44, y: 0.02, h: 0.46, s: 1.62 },
  [CHAMPIONS.falcon.img]: { x: 0.5, y: 0.02, h: 0.37, s: 1.62 },
};

/** One player's poster figure. The parent sets --head (head height), --top (top of the hair) and --cx (centre of the head).
 *  `look` turns the figure to face the other player. No player = a dark figure nobody knows yet. */
export function Fighter({ player, look, className }: { player?: Player | null; look: "left" | "right"; className?: string }) {
  const c: Champion = player ? championOf(player) : CHAMPIONS.wings;
  const h = HEAD[c.img] ?? { x: 0.5, y: 0.03, h: 0.3, s: 1 };
  const flip = c.faces !== look;
  return (
    <Img
      className={cx("fg", !player && "hid", (h.s ?? 1) > 1 && "bust", className)}
      src={c.img}
      alt=""
      width={c.w}
      height={c.h}
      data-flip={flip ? "" : undefined}
      style={{ "--hx": flip ? 1 - h.x : h.x, "--hy": h.y, "--hh": h.h, "--ar": c.w / c.h, "--hs": h.s ?? 1 } as CSSProperties}
    />
  );
}
