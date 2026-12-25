import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/ui";
import { MISSIONS, mission } from "@/lib/data";
import { Workspace } from "./Workspace";

export function generateStaticParams() {
  return MISSIONS.map((m) => ({ id: m.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: `Workspace · ${mission(id)?.title ?? "Mission"}` };
}

export default async function PlayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const m = mission(id);
  if (!m) notFound();
  return (
    <>
      <Link href={`/missions/${m.id}`} className="crumb">
        <Icon name="left" size="sm" />
        Mission page
      </Link>
      <Workspace m={m} />
    </>
  );
}
