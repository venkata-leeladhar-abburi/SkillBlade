import type { ReactNode } from "react";
import { AppShell } from "@/components/Shell";

export default function PlayerLayout({ children }: { children: ReactNode }) {
  return <AppShell role="player">{children}</AppShell>;
}
