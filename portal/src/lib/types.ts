export type Skill = "uxui" | "fullstack";
export type RankKey = "challenger" | "blader" | "rider" | "elite";
export type MissionRank = "C" | "B" | "A" | "S";
export type Tone = "green" | "gold" | "steel";

/** g-* medallion glyph names in the sprite (design-system chapter 08). */
export type Glyph =
  | "xp" | "zp" | "mission" | "arena" | "sword" | "shield" | "tribe" | "rank" | "timer" | "crown"
  | "trophy" | "medal" | "judge" | "board" | "target" | "gem" | "bolt" | "fire" | "user" | "team"
  | "scroll" | "hourglass" | "code" | "verify" | "brief" | "cal" | "bell" | "lock";

/** i-* line icon names in the sprite. */
export type IconName =
  | "xp" | "zp" | "mission" | "arena" | "sword" | "shield" | "tribe" | "rank" | "timer" | "crown"
  | "trophy" | "judge" | "board" | "user" | "brief" | "verify" | "fire" | "bolt" | "target" | "gem"
  | "medal" | "scroll" | "hourglass" | "lock" | "code" | "team" | "cal" | "bell" | "arrow" | "up"
  | "down" | "check" | "x" | "info" | "alert" | "copy" | "left" | "right" | "menu" | "spin"
  | "replay" | "ext" | "download" | "image" | "home" | "search" | "plus" | "sliders" | "logout"
  | "heart" | "college" | "comment" | "share" | "link" | "github" | "eye" | "edit" | "upload" | "flag";

export type Role = "player" | "judge" | "admin";
export type TribeId = "green-greats" | "yellow-mavericks";
export type TribeStatus = "none" | "applied" | "trial" | "member" | "declined";

export interface Player {
  id: string;
  tag: string; // player name, shown everywhere
  name: string; // real name
  playerId: string; // SB-CH-000231
  college: string;
  year: string;
  skills: Skill[];
  xp: number;
  zp: number;
  zpDelta: number; // last rated change
  missions: number; // accepted missions
  sRank: number; // accepted S-rank missions
  wins: number;
  losses: number;
  tribe: TribeId | null;
  tribeStatus: TribeStatus;
  tribeRole?: "Coach" | "Tribe Leader" | "Elite Four" | "Member";
  since: string; // first season
  element?: "Earth" | "Water" | "Air" | "Fire"; // chosen by the player, shown on the Rank Card
  role: Role;
  globalXp: number; // position on the global XP board
  globalZp: number | null; // null until the first rated match
  startZp?: number; // the rating a player began with, when it was not 2,000
  publicCard: boolean;
}

export interface HandIn {
  link: "live" | "figma" | "either";
  screenshots: number; // minimum images
  github: "required" | "optional" | "no";
}

export interface Mission {
  id: string;
  title: string;
  skill: Skill;
  rank: MissionRank;
  minutes: number; // time limit (S rank: 7 days in minutes)
  xp: number;
  team: boolean;
  summary: string;
  client: string; // who the brief is for
  brief: string[];
  deliverables: string[];
  handIn: HandIn;
  rules: string[];
  checklist: string[];
  playing: number; // players on it now
  completed: number;
  status: "new" | "progress" | "judging" | "done" | "draft";
  score?: number;
  stage?: 1 | 2 | 3;
  startedAt?: string;
}

export interface Criterion {
  key: string;
  label: string;
  weight: number;
  asks: string;
}

export interface Match {
  id: string;
  mode: "duel" | "battle";
  skill: Skill;
  a: string; // player id
  b: string;
  brief: string;
  status: "scheduled" | "live" | "judging" | "done";
  when: string;
  scoreA?: number;
  scoreB?: number;
  winner?: string;
  zp: number; // stake per side
}

export interface Tribe {
  id: TribeId;
  name: string;
  short: string;
  crest: string;
  metal: Tone;
  animal: string;
  colour: string;
  spots: number;
  applicants: number;
  status: "recruiting" | "full";
  about: string;
}

export interface FeedItem {
  id: string;
  kind: "rankup" | "match" | "mission" | "tribe" | "official" | "showcase";
  who: string; // player id or "official"
  title: string;
  text: string;
  time: string;
  likes: number;
  comments: number;
  liked?: boolean;
  glyph: Glyph;
  tone: Tone;
  link?: string;
}

export interface Notice {
  id: string;
  glyph: Glyph;
  tone: Tone;
  title: string;
  text: string;
  time: string;
  unread: boolean;
  href: string;
}

export interface Submission {
  id: string;
  kind: "mission" | "duel";
  missionId: string;
  player: string; // hidden from judges on duels
  entry: "A" | "B" | null;
  submittedAt: string;
  waitingHours: number;
  liveUrl: string;
  github?: string;
  shots: number;
  note: string;
  status: "waiting" | "published";
  judge: string | null;
  score?: number;
}
