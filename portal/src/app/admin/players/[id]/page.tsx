import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar, PageHead, Panel, PanelHead, RankEmblem, avatarTone } from "@/components/ui";
import { StatRow } from "@/components/StatRow";
import { PLAYERS } from "@/lib/data";
import { SKILLS, ZP_START, fmt, nextRank, rankOf, zpDialPos } from "@/lib/rank";
import { PlayerAdmin } from "./PlayerAdmin";

export function generateStaticParams() {
  return PLAYERS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: `Manage ${PLAYERS.find((p) => p.id === id)?.tag ?? "player"}` };
}

export default async function AdminPlayer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = PLAYERS.find((x) => x.id === id);
  if (!p) notFound();
  const nx = nextRank(p);
  const games = p.wins + p.losses;

  return (
    <>
      <PageHead named back={{ href: "/admin/players", label: "Players" }} title={p.tag} lede={`${p.name} · ${p.playerId}`} />
      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="grid content-start gap-6">
          <Panel aria-labelledby="ap-h">
            <div className="flex items-center gap-4">
              <Avatar tag={p.tag} tone={avatarTone(p)} size={64} />
              <div className="min-w-0">
                <h2 id="ap-h" className="h-card">
                  {p.tag}
                </h2>
                <p className="meta mt-1 inline-flex items-center gap-2">
                  <RankEmblem player={p} size={18} />
                  {rankOf(p).name}
                </p>
              </div>
            </div>
            <StatRow
              bare
              cols={2}
              items={[
                {
                  label: "XP",
                  value: fmt(p.xp),
                  bar: { label: nx ? `${fmt(p.xp)} of ${fmt(nx.rank.minXp)} XP for ${nx.rank.name}` : "Top rank", of: nx?.rank.minXp ?? p.xp, parts: [{ v: p.xp }] },
                  note: nx ? (nx.xpLeft ? `${fmt(nx.xpLeft)} to ${nx.rank.name}` : `Enough for ${nx.rank.name}`) : "Top rank",
                },
                {
                  label: "ZP",
                  value: fmt(p.zp),
                  bar: { label: `${fmt(p.zp)} ZP, started at ${fmt(ZP_START)}`, of: 1, parts: [{ v: zpDialPos(p.zp) }], mark: zpDialPos(ZP_START) },
                  note: `${p.zp >= ZP_START ? "+" : "−"}${Math.abs(p.zp - ZP_START)} since start`,
                },
                {
                  label: "Missions",
                  value: p.missions,
                  bar: { label: nx ? `${p.missions} of ${nx.rank.missions} missions for ${nx.rank.name}` : "Top rank", of: nx?.rank.missions ?? p.missions, parts: [{ v: p.missions }] },
                  note: nx ? (nx.missionsLeft ? `${nx.missionsLeft} more for ${nx.rank.name}` : `Enough for ${nx.rank.name}`) : `${p.sRank} S-rank`,
                },
                {
                  label: "Record",
                  value: `${p.wins}–${p.losses}`,
                  bar: { label: `${p.wins} ${p.wins === 1 ? "win" : "wins"}, ${p.losses} ${p.losses === 1 ? "loss" : "losses"}`, of: games, parts: [{ v: p.wins }, { v: p.losses, tone: "rest" }] },
                  note: games ? `${Math.round((p.wins / games) * 100)}% win rate` : "No rated duels yet",
                },
              ]}
            />
          </Panel>
          <Panel aria-labelledby="det-h">
            <PanelHead glyph="user" tone="steel" id="det-h" title="Details" />
            <dl className="grid gap-2 text-[14px]">
              {[
                ["College", p.college],
                ["Year", p.year],
                ["Skills", p.skills.map((s) => SKILLS[s].name).join(", ")],
                ["Since", p.since],
                ["Sign-in", "Google"],
                ["Tribe", p.tribeStatus === "none" ? "None" : p.tribeStatus === "applied" ? "Applied" : p.tribeStatus === "trial" ? "On trial" : p.tribeStatus],
                ["Public Rank Card", p.publicCard ? "On" : "Off"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-[var(--rule2)] pb-2">
                  <dt className="text-[var(--fg2)]">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="text-[13.5px] text-[var(--fg2)]">Real name is visible to admins and judges only.</p>
          </Panel>
        </div>
        <PlayerAdmin p={p} />
      </div>
    </>
  );
}
