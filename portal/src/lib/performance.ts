/**
 * Everything a Rank Card shows about a player's performance.
 * SAMPLE DATA for everyone except the numbers that already live in data.ts. Skills without
 * enough judged work stay locked and say what opens them: a value is never guessed.
 */
import { MATCHES, MATRIX, MISSIONS, PLAYERS, scoreParts } from "./data";
import { SB_W100, SKILLS, nextRank, rankOf, tierOf, trackPos } from "./rank";
import type { Player, RankKey } from "./types";

export type CardKind = "blader" | "rider" | "elite";
/** Challengers carry the Blader card until they earn a rank of their own. */
export const cardKind = (r: RankKey): CardKind => (r === "challenger" ? "blader" : r);

export const PLACE: Record<CardKind, string> = { blader: "The Forge", rider: "The Cloud Gate", elite: "The Crown Court" };

export interface Skill {
  name: string;
  value: number | null;
  from: string;
}
export interface Build {
  label: string;
  what: string;
  score: number;
}
export interface CardData {
  id: string;
  kind: CardKind;
  tag: string;
  playerId: string;
  rank: string;
  roman: string;
  tier: number;
  element: string | null;
  discipline: string;
  college: string;
  since: string;
  xp: number;
  zp: number;
  global: number;
  track: number;
  overall: number | null;
  word: string;
  judged: number;
  dna: { key: string; label: string; value: number; pts: number; max: number }[];
  skills: Skill[];
  builds: Build[];
  record: { label: string; value: string; note: string }[];
  next: { kind: CardKind; name: string; xp: number; missions: number; sRank: number; done: number } | null;
}

const SHORT: Record<string, string> = { brief: "Brief", ia: "Structure", visual: "Visual", ux: "UX", content: "Content", technical: "Technical", polish: "Polish" };

interface Sheet {
  parts: Record<string, number>;
  skills: Skill[];
  builds: Build[];
}
const skill = (name: string, value: number | null, from: string): Skill => ({ name, value, from });
const build = (label: string, what: string, score: number): Build => ({ label, what, score });

const SHEETS: Record<string, Sheet> = {
  "p-cap-2": {
    parts: { brief: 13, ia: 12, visual: 14, ux: 13, content: 8, technical: 17, polish: 7 },
    skills: [skill("Design quality", 90, "6 judged hand-ins"), skill("Technical quality", 86, "4 judged hand-ins"), skill("Execution speed", 82, "15 timed builds"), skill("Problem solving", 84, "5 judged hand-ins"), skill("Teamwork", 79, "1 team mission"), skill("Leadership", null, "Opens with a tribe role")],
    builds: [build("Sep", "Clinic booking flow", 71), build("Oct", "Order status page", 76), build("Oct", "Fest ticket card", 80), build("Nov", "Menu item card", 79), build("Nov", "Café landing page", 85), build("Dec", "Table booking app", 88)],
  },
  "p-cap-3": {
    parts: { brief: 14, ia: 13, visual: 15, ux: 14, content: 9, technical: 17, polish: 9 },
    skills: [skill("Design quality", 96, "11 judged hand-ins"), skill("Technical quality", 85, "3 judged hand-ins"), skill("Execution speed", 91, "18 timed builds"), skill("Problem solving", 92, "8 judged hand-ins"), skill("Teamwork", 88, "2 team missions"), skill("Leadership", 84, "2 team missions led")],
    builds: [build("Aug", "Fest ticket card", 82), build("Sep", "Café landing page", 85), build("Oct", "Clinic booking flow", 88), build("Oct", "Campus fest app", 91), build("Nov", "Table booking app", 93), build("Dec", "Clinic home page", 86)],
  },
};

/** The signed-in player: read from the missions and matches in data.ts. */
function mySheet(p: Player): Sheet {
  const done = MISSIONS.filter((m) => m.status === "done" && m.score);
  const parts = Object.fromEntries(SB_W100.map((c) => [c.key, Math.round(done.reduce((s, m) => s + (scoreParts(m.id, m.score ?? 0)[c.key] ?? 0), 0) / Math.max(1, done.length))]));
  const duels = MATCHES.filter((m) => m.status === "done" && (m.a === p.id || m.b === p.id)).toReversed();
  const [first, ...rest] = done.map((m, i) => build(i ? "Latest" : "First", m.title, m.score ?? 0));
  const opens: Record<string, string> = { "Problem solving": "Opens after 1 more hand-in", Teamwork: "Opens with a team mission", Leadership: "Opens with a tribe role" };
  return {
    parts,
    skills: MATRIX.map((m) => skill(m.name, m.state === "evaluated" ? m.value : null, m.state === "evaluated" ? m.from : opens[m.name])),
    builds: [first, ...duels.map((m) => { const mine = m.a === p.id; const opp = PLAYERS.find((x) => x.id === (mine ? m.b : m.a)); return build(m.when.split(" · ")[0], `Duel vs ${opp?.tag}`, (mine ? m.scoreA : m.scoreB) ?? 0); }), ...rest].filter(Boolean),
  };
}

const word = (v: number) => (v >= 90 ? "Exceptional" : v >= 80 ? "Strong" : v >= 70 ? "Good" : "Building");

export function cardData(p: Player, isMe = false): CardData {
  const t = tierOf(p);
  const nx = nextRank(p);
  const sheet = isMe ? mySheet(p) : SHEETS[p.id];
  const overall = !sheet ? null : isMe ? Math.round(MISSIONS.filter((m) => m.status === "done" && m.score).reduce((s, m, _, a) => s + (m.score ?? 0) / a.length, 0)) : Object.values(sheet.parts).reduce((a, b) => a + b, 0);
  const best = sheet ? Math.max(...sheet.builds.map((b) => b.score)) : 0;
  return {
    id: p.id,
    kind: cardKind(rankOf(p).key),
    tag: p.tag,
    playerId: p.playerId,
    rank: t.rank.name,
    roman: t.roman,
    tier: t.tier,
    element: p.element ?? null,
    discipline: p.skills.map((s) => SKILLS[s].short).join(" + "),
    college: p.college,
    since: p.since,
    xp: p.xp,
    zp: p.zp,
    global: p.globalXp,
    track: trackPos(p.xp),
    overall,
    word: overall == null ? "Not judged yet" : word(overall),
    judged: p.missions,
    dna: sheet ? SB_W100.map((c) => ({ key: c.key, label: SHORT[c.key], pts: sheet.parts[c.key], max: c.weight, value: Math.round((sheet.parts[c.key] / c.weight) * 100) })) : [],
    skills: sheet?.skills ?? [],
    builds: sheet?.builds ?? [],
    record: [
      { label: "Duels won", value: String(p.wins), note: `of ${p.wins + p.losses}` },
      { label: "Missions", value: String(p.missions), note: "accepted" },
      { label: "Best score", value: String(best || "–"), note: "of 100" },
      { label: "S-rank", value: String(p.sRank), note: "team projects" },
    ],
    next: nx ? { kind: cardKind(nx.rank.key), name: nx.rank.name, xp: nx.xpLeft, missions: nx.missionsLeft, sRank: nx.sRankLeft, done: Math.min(1, (p.xp - t.rank.minXp) / (nx.rank.minXp - t.rank.minXp)) } : null,
  };
}

/** What each rank opens. The first line of each is a rule from the briefs; card finishes are part of this design. */
export const OPENS: { key: RankKey; name: string; xp: number; needs: string; gives: string[] }[] = [
  { key: "challenger", name: "Challenger", xp: 0, needs: "Join Skillblade", gives: ["Missions and Build Duels", "Your first Rank Card"] },
  { key: "blader", name: "Blader", xp: 100, needs: "100 XP and 2 missions", gives: ["Official Skillblade player", "Black steel card, set in the Forge"] },
  { key: "rider", name: "Blade Rider", xp: 500, needs: "500 XP and 5 missions", gives: ["Standard Battles, 60 minutes, rated", "Emerald and gold card, set at the Cloud Gate"] },
  { key: "elite", name: "Elite Blader", xp: 1000, needs: "1,000 XP, 8 missions and 2 S-ranks", gives: ["The highest rank in Skillblade", "Marble and gold card, set in the Crown Court"] },
];

/** The last thing that changed on the signed-in player's card: the judged Menu item card mission (+60 XP). */
export const CARD_UPDATE = { id: "menu-card-judged", fromXp: 438, fromTier: 5, lines: ["+60 XP", "Menu item card, 84 of 100", "2 XP to Blade Rider"] };
