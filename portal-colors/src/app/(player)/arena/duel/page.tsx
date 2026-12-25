import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { ME, PLAYERS } from "@/lib/data";
import { DuelRoom } from "./DuelRoom";

export const metadata: Metadata = { title: "Duel room" };

export default function DuelPage() {
  const rivals = PLAYERS.filter((p) => p.id !== ME.id && p.role === "player");
  return (
    <>
      <PageHead back={{ href: "/arena", label: "Arena" }} title="Duel room" />
      <DuelRoom me={ME} rivals={rivals} />
    </>
  );
}
