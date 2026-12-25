import { ACHIEVEMENTS, MATCHES, MY_APPLICATION, SAMPLE_RESULT, tribe } from "./data";
import { RANKS, fmt, rankOf } from "./rank";
import type { Player } from "./types";

export interface Trophy {
  id: string;
  name: string;
  text: string;
  won: boolean;
  when: string | null;
  goal: { now: number; of: number; label: string } | null;
  link: { href: string; label: string } | null;
  img: string;
  field: "green" | "gold";
}

/** Card colour behind each relic, picked so the relic stands off it. */
const FIELD: Record<string, "green" | "gold"> = { a1: "green", a2: "gold", a3: "gold", a4: "green", a5: "green", a6: "gold", a7: "gold", a8: "gold" };

/** Rated wins in a row, newest first. */
function streak(id: string) {
  const done = MATCHES.filter((m) => m.status === "done" && (m.a === id || m.b === id));
  const lost = done.findIndex((m) => m.winner !== id);
  return lost < 0 ? done.length : lost;
}

/** What a player has won, what is left, how far along they are and where the proof is. */
export function trophies(p: Player, isMe: boolean): Trophy[] {
  const rank = RANKS.findIndex((r) => r.key === rankOf(p).key);
  const elite = RANKS[3];
  const run = streak(p.id);
  const applied = isMe && p.tribeStatus === "applied";
  const won: Record<string, boolean> = { a1: p.missions > 0, a2: p.wins > 0, a3: rank >= 1, a4: true, a5: run >= 3, a6: p.sRank > 0, a7: p.tribeStatus === "member", a8: rank >= 3 };
  const goal: Record<string, Trophy["goal"]> = {
    a5: { now: run, of: 3, label: `${run} of 3 wins` },
    a6: { now: p.sRank, of: 1, label: `${p.sRank} of 1 team mission` },
    a7: { now: applied ? 1 : 0, of: 2, label: applied ? `Applied to ${tribe(MY_APPLICATION.tribe)?.name ?? "a tribe"}` : "Not in a tribe yet" },
    a8: { now: p.xp, of: elite.minXp, label: `${fmt(p.xp)} of ${fmt(elite.minXp)} XP` },
  };
  const link: Record<string, Trophy["link"]> = {
    a1: { href: "#projects", label: "See your projects" },
    a2: { href: "#matches", label: "See your matches" },
    a3: { href: "/profile/rank-card", label: "Open Rank Card" },
    a4: { href: `/missions/${SAMPLE_RESULT.missionId}/result`, label: `See the ${SAMPLE_RESULT.score}/100 result` },
    a5: { href: "/arena/duel", label: "Find a duel" },
    a6: { href: "/missions", label: "Browse missions" },
    a7: { href: "/tribes", label: applied ? "See your application" : "See the tribes" },
    a8: { href: "/missions", label: "Earn more XP" },
  };
  return ACHIEVEMENTS.map((a) => ({
    id: a.id,
    name: a.name,
    text: a.id === "a8" ? `Reach Elite Blader: ${fmt(elite.minXp)} XP, ${elite.missions} missions and ${elite.sRank} S-rank` : a.text,
    won: won[a.id],
    when: isMe ? a.earned : null,
    goal: won[a.id] ? null : goal[a.id],
    link: isMe ? link[a.id] : null,
    img: `/kingdom/relic-${a.id}${a.id === "a5" && !won.a5 ? "-cold" : ""}.webp`,
    field: FIELD[a.id],
  }));
}
