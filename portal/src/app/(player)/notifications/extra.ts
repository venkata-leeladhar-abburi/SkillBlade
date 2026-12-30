import type { Notice } from "@/lib/types";

/** What a notice is about. Each kind has its own object, photographed on clear ground, so it can stand on the page. */
export type Kind = "call" | "result" | "win" | "tribe" | "rank" | "official";
export type Extra = {
  kind: Kind;
  /** Wide picture for the opening. The object stands in its right part. */
  wide: string;
  /** Small one for the row. */
  pic: string;
  kicker: string;
  action: string;
  /** The one fact worth reading from across the room. */
  big?: string;
  unit?: string;
  /** Opening only: the headline beside the big fact, and the line under it. */
  head?: string;
  line?: string;
};

const LOOK: Record<Kind, Pick<Extra, "wide" | "pic" | "kicker" | "action">> = {
  call: { wide: "/season/call.webp", pic: "/notifications/call-s.webp", kicker: "Match reminder", action: "Go to the arena" },
  result: { wide: "/notifications/verdict.webp", pic: "/notifications/verdict-s.webp", kicker: "Mission result", action: "Read the feedback" },
  win: { wide: "/notifications/cup.webp", pic: "/notifications/cup-s.webp", kicker: "Match result", action: "See the match" },
  tribe: { wide: "/notifications/dragon.webp", pic: "/notifications/dragon-s.webp", kicker: "Tribe news", action: "See the tribe" },
  rank: { wide: "/rank/blader-rank.svg", pic: "/rank/blader-rank.svg", kicker: "Rank up", action: "See your Rank Card" },
  official: { wide: "/notifications/horn.webp", pic: "/notifications/horn-s.webp", kicker: "Official", action: "Open" },
};
const BY_GLYPH: Partial<Record<Notice["glyph"], Kind>> = { judge: "result", arena: "call", zp: "win", trophy: "win", tribe: "tribe", rank: "rank" };

/** Facts for the sample notices. With the database these come as fields of the notice itself. */
const FACTS: Record<string, Partial<Extra>> = {
  n1: { big: "84", unit: "of 100", head: "Your mission was judged", line: "Menu item card. You earned +60 XP. The judge left you feedback." },
  n2: { big: "7:00", unit: "pm", head: "Duel today against Blader 8", line: "UX/UI Build Duel. Be ready 5 minutes early." },
  n4: { big: "74–66", unit: "won", head: "You won a Build Duel" , line: "You beat Cap 1. +18 ZP." },
  n5: { action: "Go to Home" },
};

export function extraOf(n: Notice): Extra {
  const kind = BY_GLYPH[n.glyph] ?? "official";
  const x: Extra = { kind, ...LOOK[kind], ...FACTS[n.id] };
  if (kind === "tribe" && n.href.includes("yellow-mavericks")) return { ...x, wide: "/notifications/lion.webp", pic: "/notifications/lion-s.webp" };
  if (kind === "rank") {
    const key = ["elite", "rider", "blader"].find((k) => n.title.toLowerCase().includes(k)) ?? "challenger";
    return { ...x, wide: `/rank/${key}-rank.svg`, pic: `/rank/${key}-rank.svg` };
  }
  return x;
}

export const DAYS = ["Today", "Yesterday", "Earlier"] as const;
export const dayOf = (n: Notice): (typeof DAYS)[number] => (/^\d+ (min|h)$/.test(n.time) ? "Today" : n.time === "Yesterday" ? "Yesterday" : "Earlier");

/** A match today cannot wait, so it goes first. After that the newest unread one. */
export const topOf = (list: Notice[]) => list.find((n) => n.unread && dayOf(n) === "Today" && extraOf(n).kind === "call") ?? list.find((n) => n.unread);
