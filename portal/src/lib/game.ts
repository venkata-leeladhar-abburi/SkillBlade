/**
 * GAME LAYER: SAMPLE DATA AND PROPOSED RULES.
 * Streaks, quests, the weekly ladder, the Arena Road, stars and badges are proposals for the
 * founder to approve (docs/GAMIFICATION.md). Rewards are cosmetic or protective only: they
 * never add XP or ZP, and nothing here is sold.
 */
import { ME, MISSIONS, PLAYERS } from "./data";
import type { Mission, RankKey } from "./types";

export type Art =
  | "tile-done" | "tile-next" | "tile-gold" | "tile-locked" | "tile-night" | "chest" | "gift" | "mystery"
  | "trophy" | "flame" | "shield" | "bolt" | "crown" | "xp" | "zp" | "blades" | "star" | "star-empty"
  | "lock" | "banner" | "podium" | "code" | "pen" | "timer" | "medal" | "target" | "pencil" | "screen";

export const art = (n: Art) => `/art/${n}.webp`;

/* ── Stars from the judged SB-W100 score (Proposed) ── */
export function starsFor(score?: number) {
  if (score == null) return 0;
  if (score >= 85) return 3;
  if (score >= 70) return 2;
  return 1;
}

/* ── Blade streak (Proposed): one 10-minute drill or one mission session keeps it alive ── */
export type DayState = "done" | "guard" | "today" | "missed";
export const STREAK = {
  days: 6,
  best: 14,
  guards: 1,
  maxGuards: 2,
  extendedToday: false,
  resetsAt: "Midnight IST",
  /** last seven days, oldest first; today last */
  week: [
    { d: "Tue", s: "done" },
    { d: "Wed", s: "done" },
    { d: "Thu", s: "guard" },
    { d: "Fri", s: "done" },
    { d: "Sat", s: "done" },
    { d: "Sun", s: "done" },
    { d: "Mon", s: "today" },
  ] as { d: string; s: DayState }[],
  milestones: [7, 14, 30, 60, 100],
};

/* ── Daily quests (Proposed): reset at midnight IST; rewards never touch XP or ZP ── */
export interface Quest {
  id: string;
  title: string;
  art: Art;
  have: number;
  need: number;
  unit?: string;
  reward: { art: Art; label: string };
}
export const QUESTS: Quest[] = [
  { id: "q1", title: "Finish a 10-minute drill", art: "timer", have: 0, need: 1, reward: { art: "shield", label: "Streak guard" } },
  { id: "q2", title: "Spend 30 minutes on a mission", art: "target", have: 22, need: 30, unit: "min", reward: { art: "chest", label: "Chest" } },
  { id: "q3", title: "Give Blades up to 3 builds", art: "blades", have: 3, need: 3, reward: { art: "gift", label: "Card frame" } },
];

/* ── Weekly ladder (Proposed): 30 players ranked by XP earned this week ── */
export const DIVISIONS = [
  { key: "iron", name: "Iron" },
  { key: "steel", name: "Steel" },
  { key: "silver", name: "Silver" },
  { key: "gold", name: "Gold" },
  { key: "emerald", name: "Emerald" },
] as const;

const EXTRA = ["Nitya", "Rohan", "Fathima", "Akash", "Bhavana", "Chaitanya", "Deepak", "Esha", "Gopi", "Hima", "Imran", "Jahnavi", "Karthik", "Lasya", "Manoj"];
const weekXp = [212, 188, 176, 161, 150, 140, 132, 128, 120, 114, 106, 98, 92, 88, 80, 74, 70, 64, 60, 54, 50, 44, 40, 36, 30, 24, 20, 14, 10, 0];
const pool = [...PLAYERS.filter((p) => p.id !== ME.id).map((p) => ({ id: p.id, tag: p.tag, real: true })), ...EXTRA.map((t, i) => ({ id: `x-${i}`, tag: t, real: false }))].slice(0, 29);
const ladderPeople = [...pool.slice(0, 5), { id: ME.id, tag: ME.tag, real: true }, ...pool.slice(5)];

export const LADDER = {
  division: "Steel",
  next: "Silver",
  prev: "Iron",
  promote: 7,
  demote: 5,
  endsIn: "6 days",
  rows: ladderPeople.map((p, i) => ({ ...p, pos: i + 1, xp: weekXp[i] })),
};
export const myLadder = () => LADDER.rows.find((r) => r.id === ME.id)!;

/* ── The Arena Road: your missions as a map, with rank gates and chests ── */
export type NodeKind = "gate" | "mission" | "chest" | "mystery";
export type NodeState = "done" | "judging" | "now" | "open" | "locked";
export interface RoadNode {
  id: string;
  kind: NodeKind;
  state: NodeState;
  x: number; // % of the map width
  y: number; // % of the map height
  mission?: Mission;
  gate?: { rank: RankKey; name: string; xp: number };
  label?: string;
  sub?: string;
}
const m = (id: string) => MISSIONS.find((x) => x.id === id)!;

export const ROAD: RoadNode[] = [
  { id: "g-blader", kind: "gate", state: "done", x: 6, y: 75, gate: { rank: "blader", name: "Blader", xp: 100 }, label: "Blader", sub: "100 XP" },
  { id: "r1", kind: "mission", state: "done", x: 15, y: 58, mission: m("cafe-hero-card") },
  { id: "r2", kind: "mission", state: "done", x: 24, y: 77, mission: m("menu-card") },
  { id: "c1", kind: "chest", state: "done", x: 33, y: 57, label: "Chest", sub: "Opened" },
  { id: "r3", kind: "mission", state: "judging", x: 42, y: 76, mission: m("cafe-landing-build") },
  { id: "r4", kind: "mission", state: "now", x: 51, y: 58, mission: m("cafe-landing-design") },
  { id: "r5", kind: "mission", state: "open", x: 60, y: 77, mission: m("event-ticket") },
  { id: "c2", kind: "mystery", state: "locked", x: 68.5, y: 58, label: "Mystery box", sub: "After 2 more" },
  { id: "r6", kind: "mission", state: "open", x: 77, y: 77, mission: m("order-tracker") },
  { id: "r7", kind: "mission", state: "open", x: 85.5, y: 58, mission: m("clinic-booking") },
  { id: "g-rider", kind: "gate", state: "locked", x: 94, y: 75, gate: { rank: "rider", name: "Blade Rider", xp: 500 }, label: "Blade Rider", sub: "500 XP" },
];

/** Smooth path through the nodes (Catmull-Rom as cubic Béziers), in a 0–100 box. */
export function roadPath(nodes: { x: number; y: number }[]) {
  if (nodes.length < 2) return "";
  const p = nodes;
  let d = `M${p[0].x},${p[0].y}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2.x},${p2.y}`;
  }
  return d;
}

/* ── Badges: rarity is how few players hold one (Proposed) ── */
export type Rarity = "common" | "rare" | "epic" | "legendary";
export interface Badge {
  id: string;
  name: string;
  text: string;
  art: Art;
  rarity: Rarity;
  earned: string | null;
  held: string; // share of players who hold it
}
export const BADGES: Badge[] = [
  { id: "b1", name: "First blade", text: "Finished your first mission", art: "target", rarity: "common", earned: "Season 3", held: "71%" },
  { id: "b2", name: "First win", text: "Won a rated Build Duel", art: "blades", rarity: "common", earned: "Season 3", held: "58%" },
  { id: "b3", name: "Blader", text: "Reached Blader rank", art: "banner", rarity: "rare", earned: "Season 4", held: "34%" },
  { id: "b4", name: "Judge's pick", text: "Scored 80 or more on a mission", art: "medal", rarity: "rare", earned: "Season 5", held: "22%" },
  { id: "b5", name: "On the clock", text: "Handed in with 10 minutes to spare", art: "timer", rarity: "rare", earned: "Season 5", held: "19%" },
  { id: "b6", name: "Week of fire", text: "Kept a 7-day streak", art: "flame", rarity: "rare", earned: null, held: "17%" },
  { id: "b7", name: "Hat-trick", text: "Won three duels in a row", art: "bolt", rarity: "epic", earned: null, held: "8%" },
  { id: "b8", name: "Team player", text: "Finished an S-rank team mission", art: "gift", rarity: "epic", earned: null, held: "6%" },
  { id: "b9", name: "Selected", text: "Joined a founding tribe", art: "shield", rarity: "epic", earned: null, held: "4%" },
  { id: "b10", name: "Elite", text: "Reached Elite Blader", art: "crown", rarity: "legendary", earned: null, held: "1.2%" },
];
