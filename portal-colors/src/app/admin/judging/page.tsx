import type { Metadata } from "next";
import { PageHead, SampleTag } from "@/components/ui";
import { JUDGES, PLAYERS, SUBMISSIONS } from "@/lib/data";
import { JudgingBoard } from "./JudgingBoard";

export const metadata: Metadata = { title: "Judging · Admin" };

export default function AdminJudging() {
  const names = Object.fromEntries(PLAYERS.map((p) => [p.id, p.tag]));
  return (
    <>
      <PageHead title="Judging" lede="Every hand-in waiting for a score. Assign a judge so results land within 48 hours. Both entries of a duel always go to the same judge." action={<SampleTag />} />
      <JudgingBoard subs={SUBMISSIONS} judges={JUDGES} names={names} />
    </>
  );
}
