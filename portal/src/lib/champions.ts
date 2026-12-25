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
  star: { img: "/champions/meera.webp", w: 1290, h: 1611, faces: "left", on: "light" },
  storm: { img: "/champions/anjali.webp", w: 1320, h: 2070, faces: "left", on: "any" },
  gear: { img: "/champions/divya.webp", w: 996, h: 1635, faces: "left", on: "light" },
  peacock: { img: "/champions/sana.webp", w: 1194, h: 1518, faces: "left", on: "dark" },
  falcon: { img: "/champions/zoya.webp", w: 1455, h: 1800, faces: "right", on: "dark" },
} satisfies Record<string, Champion>;

const OF: Record<string, Champion> = {
  "p-kiran": C.cross,
  "p-meera": C.star,
  "p-anjali": C.storm,
  "p-divya": C.gear,
  "p-sana": C.peacock,
  "p-zoya": C.falcon,
  "p-pooja": C.peacock,
  "p-lakshmi": C.storm,
  "p-arjun": C.crown,
  "p-vikram": C.wings,
};

export const CHAMPIONS = C;
export function championOf(p: Pick<Player, "id">): Champion {
  return OF[p.id] ?? C.wings;
}
