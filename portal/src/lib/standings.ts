import { PLAYERS } from "./data";
import { fmt } from "./rank";
import type { Player } from "./types";

type Board = "zp" | "xp";

/** Active in the Arena: at least one rated match played. Only these players have a place on the ZP board. */
export const rated = (p: Pick<Player, "wins" | "losses">) => p.wins + p.losses > 0;

/** A rating to show: a dash until the first rated match. */
export const zpText = (p: Player) => (rated(p) ? fmt(p.zp) : "–");

/** Players on the global board, best first. */
export const boardOf = (by: Board) => PLAYERS.filter((p) => p.role === "player" && (by === "xp" || rated(p))).toSorted((a, b) => b[by] - a[by]);

/** The place a player holds, or would hold with other points. Reaching a level score puts you behind whoever had it first, as on the board. */
export const placeAt = (points: number, id: string, by: Board = "zp", list: Player[] = boardOf(by)) => {
  const now = list.findIndex((p) => p.id === id);
  return list[now]?.[by] === points ? now + 1 : 1 + list.filter((p) => p.id !== id && p[by] >= points).length;
};

/** The nearest player ahead, and the points needed to pass them. */
export function toPass(p: Player, by: Board, list: Player[] = boardOf(by)) {
  const above = list.filter((x) => x.id !== p.id && x[by] > p[by]).at(-1);
  return above ? { above, need: above[by] - p[by] + 1 } : null;
}
