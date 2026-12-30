import type { Criterion, MissionRank, Player, RankKey, Skill } from "./types";

/** Player ranks, Player Guidebook p.5 and the MVP brief. XP and missions both count. */
export const RANKS: {
  key: RankKey;
  name: string;
  minXp: number;
  missions: number; // total accepted missions needed to hold this rank
  sRank: number;
  colour: string;
  meaning: string;
}[] = [
  { key: "challenger", name: "Challenger", minXp: 0, missions: 0, sRank: 0, colour: "#9AA19D", meaning: "New players entering the arena" },
  { key: "blader", name: "Blader", minXp: 100, missions: 2, sRank: 0, colour: "#0B0F0D", meaning: "Official Skillblade players" },
  { key: "rider", name: "Blade Rider", minXp: 500, missions: 5, sRank: 0, colour: "#259F3C", meaning: "Established project and competition experience" },
  { key: "elite", name: "Elite Blader", minXp: 1000, missions: 8, sRank: 2, colour: "#D29C27", meaning: "High achievement and demonstrated performance" },
];

export function rankOf(p: Pick<Player, "xp" | "missions" | "sRank">) {
  let r = RANKS[0];
  for (const rank of RANKS) {
    if (p.xp >= rank.minXp && p.missions >= rank.missions && p.sRank >= rank.sRank) r = rank;
  }
  return r;
}

export function nextRank(p: Pick<Player, "xp" | "missions" | "sRank">) {
  const cur = rankOf(p);
  const i = RANKS.findIndex((r) => r.key === cur.key);
  const next = RANKS[i + 1];
  if (!next) return null;
  return {
    rank: next,
    xpLeft: Math.max(0, next.minXp - p.xp),
    missionsLeft: Math.max(0, next.missions - p.missions),
    sRankLeft: Math.max(0, next.sRank - p.sRank),
  };
}

/** Position on the 0 → 1,000 XP track (stops at 0 / 100 / 500 / 1,000). */
export function trackPos(xp: number) {
  const stops = [0, 100, 500, 1000];
  if (xp >= 1000) return 1;
  for (let i = 0; i < stops.length - 1; i++) {
    if (xp < stops[i + 1]) return (i + (xp - stops[i]) / (stops[i + 1] - stops[i])) / 3;
  }
  return 1;
}

export const RANK_STOPS = [
  { at: 0, xp: 0, label: "Challenger" },
  { at: 1 / 3, xp: 100, label: "Blader" },
  { at: 2 / 3, xp: 500, label: "Blade Rider" },
  { at: 1, xp: 1000, label: "Elite" },
];

/** Mission tiers, from the tier table in design-system/index.html. */
export const MISSION_RANKS: Record<MissionRank, { name: string; time: string; band: string; example: string }> = {
  C: { name: "Sprint", time: "30 min", band: "50–100 XP", example: "One component" },
  B: { name: "Standard", time: "60 min", band: "100–200 XP", example: "A working feature or page" },
  A: { name: "Advanced", time: "3 hours", band: "200–350 XP", example: "A small project" },
  S: { name: "Project", time: "1 week · team", band: "350–500 XP", example: "A team product" },
};

export const SKILLS: Record<Skill, { name: string; short: string; glyph: "brief" | "code" }> = {
  uxui: { name: "UX/UI Design", short: "UX/UI", glyph: "brief" },
  fullstack: { name: "Full Stack Development", short: "Full Stack", glyph: "code" },
};

/** SB-W100, the single official rubric (100 points). Penalties come after scoring. */
export const SB_W100: Criterion[] = [
  { key: "brief", label: "Brief", weight: 15, asks: "Does it answer the brief and the user's goal?" },
  { key: "ia", label: "Info architecture", weight: 15, asks: "Is the content in the right order and easy to find?" },
  { key: "visual", label: "Visual", weight: 15, asks: "Type, colour, spacing and hierarchy." },
  { key: "ux", label: "UX", weight: 15, asks: "Can a first-time user do the main task without help?" },
  { key: "content", label: "Content", weight: 10, asks: "Real, clear copy. No lorem ipsum." },
  { key: "technical", label: "Technical", weight: 20, asks: "Works, responsive, accessible, clean build or file." },
  { key: "polish", label: "Polish", weight: 10, asks: "States, details and finish." },
];

export const ZP_START = 2000;
export const ZP_WIN = 18;
export const ZP_LOSS = -18;
export const ZP_DRAW = 5;

/** ZP dial range: start ± 400, so 2,000 sits in the middle. */
export const ZP_DIAL = { min: 1600, max: 2400 };
export const zpDialPos = (zp: number) => Math.min(1, Math.max(0, (zp - ZP_DIAL.min) / (ZP_DIAL.max - ZP_DIAL.min)));

export const ROMAN = ["I", "II", "III", "IV", "V"] as const;

/**
 * Tiers I–V inside each rank (design system, marked "Proposed"):
 * Challenger every 20 XP, Blader every 80 XP, Blade Rider every 100 XP, Elite every S-Rank win.
 */
export const TIER_STEP: Record<RankKey, number | null> = { challenger: 20, blader: 80, rider: 100, elite: null };

export function tierOf(p: Pick<Player, "xp" | "missions" | "sRank">) {
  const rank = rankOf(p);
  const step = TIER_STEP[rank.key];
  const raw = step ? Math.floor((p.xp - rank.minXp) / step) + 1 : p.sRank - rank.sRank + 1;
  const tier = Math.min(5, Math.max(1, raw));
  const nextAt = step && tier < 5 ? rank.minXp + tier * step : null;
  return { rank, tier, roman: ROMAN[tier - 1], step, nextAt, rule: step ? `Every ${step} XP` : "Every S-Rank win" };
}

export function fmt(n: number) {
  return n.toLocaleString("en-IN");
}

/** Sample times read "2 h" or "Yesterday": only amounts of time take "ago". */
export function ago(t: string) {
  return /^\d+ (min|h|days?|weeks?)$/.test(t) ? `${t} ago` : t;
}

export function timeLimit(minutes: number) {
  const days = Math.round(minutes / (60 * 24));
  if (days >= 7 && days % 7 === 0) return `${days / 7} week${days > 7 ? "s" : ""}`;
  if (days >= 1) return `${days} day${days > 1 ? "s" : ""}`;
  if (minutes > 60) return `${Math.round((minutes / 60) * 10) / 10} hrs`;
  return `${minutes} min`;
}

/** "Arjun R" is AR, and "Blader 12" is B12, so numbered players stay apart. */
export function initials(tag: string) {
  const numbered = tag.match(/^(\p{L}).*?(\d{1,2})$/u);
  if (numbered) return (numbered[1] + numbered[2]).toUpperCase();
  return tag.replace(/[^A-Za-z0-9 ]/g, "").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}
