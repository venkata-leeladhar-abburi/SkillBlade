import type { Metadata } from "next";
import { PageHead, SampleTag } from "@/components/ui";
import { MATCHES, PLAYERS } from "@/lib/data";
import { ArenaAdmin } from "./ArenaAdmin";

export const metadata: Metadata = { title: "Arena · Admin" };

export default function AdminArena() {
  return (
    <>
      <PageHead title="Arena" lede="All matches across both skills. Schedule a rated match, or settle one where a player didn't show up." action={<SampleTag />} />
      <ArenaAdmin matches={MATCHES} players={PLAYERS} />
    </>
  );
}
