import type { MissionRank, TribeId } from "./types";

/** Admin-only sample data. Replace with Supabase queries. */

export const PLATFORM = {
  players: 1284,
  signupsWeek: 96,
  signupsPrev: 71,
  activeToday: 212,
  liveMatches: 1,
  imported: 1188, // players carried over from Seasons 1–4
};

export const SIGNUPS_BY_DAY = [
  { d: "Mon", n: 9 },
  { d: "Tue", n: 14 },
  { d: "Wed", n: 11 },
  { d: "Thu", n: 18 },
  { d: "Fri", n: 16 },
  { d: "Sat", n: 21 },
  { d: "Sun", n: 7 },
];

/** Last week's sign-ups per day, Mon to Sun (sample; sums to PLATFORM.signupsPrev). */
export const SIGNUPS_PREV_BY_DAY = [8, 10, 9, 12, 11, 14, 7];

export interface Application {
  id: string;
  player: string;
  tribe: TribeId;
  sent: string;
  why: string;
  link: string;
  status: "new" | "trial" | "accepted" | "declined";
}

/** Tribes follow the colour of the Z on the posters. */
export const APPLICATIONS: Application[] = [
  { id: "ap-1", player: "p-cap-3", tribe: "yellow-mavericks", sent: "16 Dec", why: "Led two S-rank teams last season. I want to coach newer designers.", link: "https://www.figma.com/design/sample-cap-3", status: "trial" },
  { id: "ap-2", player: "p-blader-2", tribe: "green-greats", sent: "16 Dec", why: "Top of the ZP board. I want to build the tribe's war playbook.", link: "https://github.com/sample/blader-2", status: "trial" },
  { id: "ap-3", player: "p-cap-7", tribe: "yellow-mavericks", sent: "17 Dec", why: "I design and build. Tribes need both.", link: "https://table-booking.example.com", status: "new" },
  { id: "ap-4", player: "p-blader-12", tribe: "green-greats", sent: "17 Dec", why: "I want to train for Weekly Wars with a team.", link: "https://www.figma.com/design/sample-blader-12", status: "trial" },
  { id: "ap-5", player: "p-alpha-2", tribe: "yellow-mavericks", sent: "19 Dec", why: "I want to compete in Weekly Wars and learn from stronger designers.", link: "https://www.figma.com/design/sample-alpha-2", status: "new" },
  { id: "ap-6", player: "p-alpha-1", tribe: "yellow-mavericks", sent: "19 Dec", why: "Fast builder, 3–2 in duels. Looking for a team.", link: "https://search.example.com", status: "new" },
  { id: "ap-7", player: "p-blader-15", tribe: "green-greats", sent: "20 Dec", why: "First year, but I finish every mission I start.", link: "https://menu.example.com", status: "new" },
];

export const ADMIN_LOG = [
  { id: "l1", who: "Admin", what: "Published mission “Café landing page (build)”", when: "Today 10:12" },
  { id: "l2", who: "Admin", what: "Assigned Judge 02 to Order status page", when: "Yesterday 18:03" },
  { id: "l3", who: "Admin", what: "Moved Blader 12 to trial for Green Greats", when: "Yesterday 16:40" },
  { id: "l4", who: "Admin", what: "Adjusted XP for Blader 15: +60 (mission judged twice by mistake, reversed)", when: "18 Dec" },
];

export const POSTS = [
  { id: "f2", who: "Alpha 9", text: "Alpha 9 is now a Blade Rider", when: "4 h", reports: 0, hidden: false },
  { id: "f4", who: "Cap 7", text: "Shared a project: Table booking app", when: "Yesterday", reports: 0, hidden: false },
  { id: "c-77", who: "Player SB-CH-000199", text: "Comment: “judges are biased lol, this was rigged”", when: "Yesterday", reports: 3, hidden: false },
  { id: "c-71", who: "Player SB-CH-000187", text: "Comment: link to an outside giveaway", when: "2 days", reports: 5, hidden: true },
];

export interface Announcement {
  id: string;
  title: string;
  audience: string;
  when: string;
  pinned: boolean;
  status: "Posted" | "Scheduled" | "Cancelled";
}

export const ANNOUNCEMENTS: Announcement[] = [
  { id: "an-4", title: "Tribe trial briefs", audience: "Tribe applicants", when: "28 Dec", pinned: false, status: "Scheduled" },
  { id: "an-3", title: "Season 5 starts 1 January", audience: "Everyone", when: "20 Dec", pinned: true, status: "Posted" },
  { id: "an-2", title: "Green Greats are recruiting", audience: "Everyone", when: "18 Dec", pinned: false, status: "Posted" },
];

export const IMPORT_PREVIEW = [
  { playerId: "SB-BL-000231", tag: "Alpha 2", xp: 498, zp: 2018, missions: 4, s: 0, ok: true, note: "" },
  { playerId: "SB-EB-000012", tag: "Cap 3", xp: 1350, zp: 2036, missions: 13, s: 2, ok: true, note: "" },
  { playerId: "SB-BR-000163", tag: "Cap 2", xp: 950, zp: 2000, missions: 8, s: 1, ok: true, note: "" },
  { playerId: "SB-BL-000999", tag: "Unknown", xp: 120, zp: 2000, missions: 2, s: 0, ok: false, note: "No account with this Player ID yet. Kept until they sign up." },
  { playerId: "SB-BL-000208", tag: "Blader 15", xp: -20, zp: 1005, missions: 2, s: 0, ok: false, note: "XP can't be negative." },
];

export const MISSION_BANDS: Record<MissionRank, { min: number; max: number; minutes: number }> = {
  C: { min: 50, max: 100, minutes: 30 },
  B: { min: 100, max: 200, minutes: 60 },
  A: { min: 200, max: 350, minutes: 180 },
  S: { min: 350, max: 500, minutes: 7 * 24 * 60 },
};

export const DRAFTS = [
  { id: "draft-portfolio", title: "Student portfolio home page", skill: "uxui" as const, rank: "B" as MissionRank, xp: 140, edited: "Today" },
  { id: "draft-auth", title: "Sign-up and login flow", skill: "fullstack" as const, rank: "A" as MissionRank, xp: 260, edited: "Yesterday" },
];
