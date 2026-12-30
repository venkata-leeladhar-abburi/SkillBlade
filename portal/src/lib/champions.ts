import type { Player } from "./types";

/** The poster figure that stands for a player when there is no photo of their own.
 *  img: cut-out with a clear background · w, h: its size · faces: the way the figure looks · on: the ground it reads best on */
export interface Champion {
  img: string;
  w: number;
  h: number;
  faces: "left" | "right";
  on: "light" | "dark" | "any";
}

const C = {
  crown: { img: "/leaderboard/p1.webp", w: 1340, h: 1124, faces: "left", on: "any" },
  cross: { img: "/leaderboard/p2.webp", w: 1146, h: 1332, faces: "right", on: "any" },
  wings: { img: "/leaderboard/p3.webp", w: 1002, h: 1212, faces: "left", on: "any" },
} satisfies Record<string, Champion>;

/** Figures seen from behind: they stand for anyone. */
const OF: Record<string, Champion> = {
  "p-alpha-2": C.cross,
  "p-cap-3": C.crown,
  "p-blader-2": C.crown,
  "p-blader-6": C.crown,
  "p-alpha-1": C.cross,
  "p-cap-1": C.crown,
};
export const CHAMPIONS = C;
export function championOf(p: Pick<Player, "id">): Champion {
  return OF[p.id] ?? C.wings;
}
