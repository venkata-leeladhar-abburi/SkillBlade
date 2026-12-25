import { CHAMPIONS, championOf } from "@/lib/champions";
import type { Player } from "@/lib/types";

/** How a poster figure stands in her arch.
 *  b: where the body is in the picture · k: size against the others, so every head reads the same · r: width over height of the picture */
export interface Figure {
  img: string;
  b: number;
  k: number;
  r: number;
}

const T = "/leaderboard/team/";
const F: Record<string, Figure> = {
  [CHAMPIONS.star.img]: { img: `${T}meera.webp`, b: 0.47, k: 1.02, r: 0.8 },
  [CHAMPIONS.peacock.img]: { img: `${T}sana.webp`, b: 0.54, k: 0.97, r: 0.797 },
  [CHAMPIONS.gear.img]: { img: `${T}divya.webp`, b: 0.52, k: 1.04, r: 0.622 },
  [CHAMPIONS.storm.img]: { img: `${T}anjali.webp`, b: 0.5, k: 1.2, r: 0.638 },
  [CHAMPIONS.falcon.img]: { img: `${T}zoya.webp`, b: 0.44, k: 1.0, r: 0.808 },
};
const ALL = Object.keys(F);

/** One figure for each woman on the stage. Two players who share a figure never stand next to their double. */
export function figuresFor(top: Player[]): Figure[] {
  const own = top.map((p) => championOf(p).img as string);
  const used = new Set<string>();
  return own.map((mine) => {
    const free = ALL.filter((x) => !used.has(x));
    const img = F[mine] && !used.has(mine) ? mine : (free.find((x) => !own.includes(x)) ?? free[0]);
    used.add(img);
    return F[img];
  });
}
