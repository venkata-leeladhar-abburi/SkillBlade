import { PLAYERS } from "./data";
import type { Player } from "./types";

type Board = "zp" | "xp";

/** Players on the global board, best first. */
export const boardOf = (by: Board) => PLAYERS.filter((p) => p.role === "player").toSorted((a, b) => b[by] - a[by]);

/** The place a player would hold with this many points. Level scores share the better place. */
export const placeAt = (points: number, id: string, by: Board = "zp", list: Player[] = boardOf(by)) => 1 + list.filter((p) => p.id !== id && p[by] > points).length;

/** The nearest player ahead, and the points needed to pass them. */
export function toPass(p: Player, by: Board, list: Player[] = boardOf(by)) {
  const above = list.filter((x) => x.id !== p.id && x[by] > p[by]).at(-1);
  return above ? { above, need: above[by] - p[by] + 1 } : null;
}
