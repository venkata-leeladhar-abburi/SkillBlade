import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/ui";
import { MISSIONS, mission } from "@/lib/data";
import { MissionEditor } from "../MissionEditor";

export function generateStaticParams() {
  return MISSIONS.map((m) => ({ id: m.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: `Edit · ${mission(id)?.title ?? "Mission"}` };
}

export default async function EditMission({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const m = mission(id);
  if (!m) notFound();
  return (
    <>
      <PageHead named back={{ href: "/admin/missions", label: "Missions" }} title={`Edit: ${m.title}`} lede={`${m.playing} playing now · ${m.completed} finished. Changes apply to new starts only.`} />
      <MissionEditor initial={m} isNew={false} />
    </>
  );
}
