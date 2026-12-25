import { useSyncExternalStore } from "react";
import type { RankKey, Skill } from "@/lib/types";

/** Who played last on this device. UI only: when real sign-in lands, this comes from the account. */
export interface Known {
  tag: string;
  skills: Skill[];
  rank: RankKey;
}
const KEY = "sb-player";
const EVENT = "sb-player";
let raw: string | null = null;
let value: Known | null = null;

function read(): Known | null {
  let s: string | null = null;
  try {
    s = localStorage.getItem(KEY);
  } catch {}
  if (s === raw) return value;
  raw = s;
  try {
    const p = s ? (JSON.parse(s) as Known) : null;
    value = p && typeof p.tag === "string" && Array.isArray(p.skills) ? p : null;
  } catch {
    value = null;
  }
  return value;
}
export function remember(p: Known | null) {
  try {
    if (p) localStorage.setItem(KEY, JSON.stringify(p));
    else localStorage.removeItem(KEY);
  } catch {}
  dispatchEvent(new Event(EVENT));
}
const subscribe = (f: () => void) => {
  addEventListener(EVENT, f);
  addEventListener("storage", f);
  return () => {
    removeEventListener(EVENT, f);
    removeEventListener("storage", f);
  };
};
export const useKnown = () => useSyncExternalStore(subscribe, read, () => null);
