import type { Metadata } from "next";
import { PageHead, SampleTag } from "@/components/ui";
import { PLAYERS } from "@/lib/data";
import { PlayersTable } from "./PlayersTable";

export const metadata: Metadata = { title: "Players" };

export default function AdminPlayers() {
  return (
    <>
      <PageHead title="Players" lede="Anyone can sign up with Google. Open a player to change their role, adjust XP with a reason, or suspend them." action={<SampleTag />} />
      <PlayersTable players={PLAYERS} />
    </>
  );
}
