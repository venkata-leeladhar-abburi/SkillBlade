import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHead, SampleTag } from "@/components/ui";
import { ME_ID, PLAYERS } from "@/lib/data";
import { Board } from "./Board";
import "./leaderboard.css";

export const metadata: Metadata = { title: "Leaderboards" };

export default async function Leaderboard({ searchParams }: PageProps<"/leaderboard">) {
  await searchParams; // the open board is in the address, so the server draws the right one at once
  return (
    <>
      <PageHead title="Leaderboards" lede="XP shows progress. ZP shows match rating. They're never added together, so each board means one thing." action={<SampleTag />} />
      <Suspense>
        <Board players={PLAYERS.filter((p) => p.role === "player")} meId={ME_ID} />
      </Suspense>
    </>
  );
}
