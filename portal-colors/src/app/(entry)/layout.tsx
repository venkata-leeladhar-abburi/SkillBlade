import type { ReactNode } from "react";
import { Split } from "@/components/entry/Stage";
import "@/components/entry/entry.css";

export default function EntryLayout({ children }: { children: ReactNode }) {
  return <Split>{children}</Split>;
}
