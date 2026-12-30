import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ProfileView } from "@/components/ProfileView";
import { Empty, PageHead, Panel } from "@/components/ui";
import { ME_ID, PLAYERS } from "@/lib/data";

export function generateStaticParams() {
  return PLAYERS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: PLAYERS.find((p) => p.id === id)?.tag ?? "Player" };
}

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (id === ME_ID) redirect("/profile");
  const p = PLAYERS.find((x) => x.id === id);
  if (!p) notFound();
  if (!p.publicCard) {
    return (
      <>
        <PageHead named back={{ href: "/leaderboard", label: "Leaderboards" }} title={p.tag} lede={p.college} />
        <Panel quiet>
          <Empty glyph="lock" title="This profile is private">
            {p.tag} hasn&apos;t made their Rank Card public. You can still meet them in the Arena.
          </Empty>
        </Panel>
      </>
    );
  }
  return <ProfileView p={p} isMe={false} />;
}
