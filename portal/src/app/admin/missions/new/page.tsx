import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { MissionEditor } from "../MissionEditor";

export const metadata: Metadata = { title: "New mission" };

export default function NewMission() {
  return (
    <>
      <PageHead back={{ href: "/admin/missions", label: "Missions" }} title="New mission" lede="Write it like a real client brief. Players should know exactly what to make and what to hand in." />
      <MissionEditor isNew />
    </>
  );
}
