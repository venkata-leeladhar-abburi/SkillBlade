"use client";

import { useSyncExternalStore } from "react";
import { NOTICES } from "./data";
import type { Notice } from "./types";

/** Which notifications were opened. Kept until the page is reloaded, so the inbox and the sidebar badge always agree. Swap for the database later. */
let list: Notice[] = NOTICES;
const subs = new Set<() => void>();
const sub = (f: () => void) => (subs.add(f), () => void subs.delete(f));

export function markRead(id?: string) {
  list = list.map((n) => (!id || n.id === id ? { ...n, unread: false } : n));
  subs.forEach((f) => f());
}
export const useNotices = () => useSyncExternalStore(sub, () => list, () => NOTICES);
