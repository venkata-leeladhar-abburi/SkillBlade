"use client";

import { useSyncExternalStore } from "react";
import { ME } from "@/lib/data";
import { SKILLS } from "@/lib/rank";
import type { Skill } from "@/lib/types";

export const ELEMENTS = ["Earth", "Water", "Air", "Fire"] as const;
export type ElementName = (typeof ELEMENTS)[number];
export const YEARS = ["1st year", "2nd year", "3rd year", "4th year", "Graduated"];

/** The moments a player can hear about. `app: "always"` cannot be turned off, `"none"` has no app message. */
export type MomentId = "matches" | "results" | "tribe" | "official" | "weekly";
export const MOMENTS: { id: MomentId; title: string; text: string; pic: string; app: "choice" | "always" | "none"; mail: boolean }[] = [
  { id: "matches", title: "Match reminders", text: "15 minutes before a duel or battle.", pic: "/notifications/call-s.webp", app: "choice", mail: true },
  { id: "results", title: "Results and feedback", text: "When a judge publishes your score.", pic: "/notifications/verdict-s.webp", app: "choice", mail: true },
  { id: "tribe", title: "Tribe news", text: "Applications, trials and Weekly Wars.", pic: "/notifications/dragon-s.webp", app: "choice", mail: true },
  { id: "official", title: "Official", text: "Season rules and announcements. Always on in the app.", pic: "/notifications/horn-s.webp", app: "always", mail: true },
  { id: "weekly", title: "Email summary", text: "One email a week with your progress.", pic: "/notifications/chai-s.webp", app: "none", mail: true },
];

export interface Prefs {
  tag: string;
  name: string;
  college: string;
  year: string;
  skills: Skill[];
  element: ElementName;
  publicCard: boolean;
  boards: boolean;
  women: boolean;
  companies: boolean;
  app: MomentId[];
  mail: MomentId[];
}

export const START: Prefs = {
  tag: ME.tag,
  name: ME.name,
  college: ME.college,
  year: ME.year,
  skills: ME.skills,
  element: ME.element ?? "Water",
  publicCard: ME.publicCard,
  boards: true,
  women: ME.women ?? false,
  companies: false,
  app: ["matches", "results", "tribe"],
  mail: [],
};

/** SAMPLE ONLY: choices live in this browser. Swap load and savePrefs for the database later. */
const KEY = "sb-settings";
const text = (v: unknown, d: string, max = 80) => (typeof v === "string" && v.trim() ? v.slice(0, max) : d);
const flag = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
const pick = <T extends string>(v: unknown, all: readonly T[], d: T[]) => (Array.isArray(v) ? all.filter((x) => v.includes(x)) : d);

function read(raw: string | null): Prefs {
  if (!raw) return START;
  try {
    const v = JSON.parse(raw) as Partial<Record<keyof Prefs, unknown>>;
    const ids = MOMENTS.map((m) => m.id);
    const skills = pick(v.skills, Object.keys(SKILLS) as Skill[], START.skills);
    return {
      tag: text(v.tag, START.tag, 16),
      name: text(v.name, START.name),
      college: text(v.college, START.college),
      year: YEARS.find((y) => y === v.year) ?? START.year,
      skills: skills.length ? skills : START.skills,
      element: ELEMENTS.find((e) => e === v.element) ?? START.element,
      publicCard: flag(v.publicCard, START.publicCard),
      boards: flag(v.boards, START.boards),
      women: flag(v.women, START.women),
      companies: flag(v.companies, START.companies),
      app: pick(v.app, ids, START.app),
      mail: pick(v.mail, ids, START.mail),
    };
  } catch {
    return START;
  }
}

let was: string | null | undefined;
let now = START;
function snap() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return now;
  }
  if (raw !== was) {
    was = raw;
    now = read(raw);
  }
  return now;
}
const subs = new Set<() => void>();
const sub = (f: () => void) => {
  subs.add(f);
  addEventListener("storage", f);
  return () => {
    subs.delete(f);
    removeEventListener("storage", f);
  };
};

export function savePrefs(p: Prefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    now = p;
  }
  subs.forEach((f) => f());
}
export const usePrefs = () => useSyncExternalStore(sub, snap, () => START);

/** Same choices, in any order. */
export const samePrefs = (a: Prefs, b: Prefs) => (Object.keys(a) as (keyof Prefs)[]).every((k) => (Array.isArray(a[k]) ? [...(a[k] as string[])].sort().join() === [...(b[k] as string[])].sort().join() : a[k] === b[k]));
