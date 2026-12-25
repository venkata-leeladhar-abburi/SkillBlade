import { match, mission } from "./data";
import type { MissionRank, Skill, Submission } from "./types";

/** What a judge sees as the hand-in's title. Duel entries never carry a player name. */
export function handInTitle(s: Submission): { title: string; skill: Skill; rank: MissionRank | null; kind: string; brief: string[] } {
  if (s.kind === "duel") {
    const m = match(s.missionId);
    return {
      title: `${m?.brief ?? "Build Duel"} · Entry ${s.entry}`,
      skill: m?.skill ?? "uxui",
      rank: null,
      kind: "Build Duel",
      brief: ["Design the mobile screen where a student renews a monthly bus pass: pick the route, see the price for the month, pay, and show the new pass. One screen plus its confirmation. 30 minutes."],
    };
  }
  const m = mission(s.missionId);
  return { title: m?.title ?? s.missionId, skill: m?.skill ?? "uxui", rank: m?.rank ?? null, kind: "Mission", brief: m?.brief ?? [] };
}
