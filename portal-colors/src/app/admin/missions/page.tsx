import type { Metadata } from "next";
import Link from "next/link";
import { Tabs } from "@/components/Tabs";
import { ButtonLink, Chip, Icon, MissionRankMark, PageHead, SampleTag, SkillTag } from "@/components/ui";
import { DRAFTS } from "@/lib/admin-data";
import { MISSIONS } from "@/lib/data";
import { timeLimit } from "@/lib/rank";

export const metadata: Metadata = { title: "Missions · Admin" };

export default function AdminMissions() {
  const published = MISSIONS.filter((m) => m.status !== "draft");
  const table = (
    <div className="cc !p-0">
      <div className="tbl-wrap">
        <table className="tbl">
          <caption className="sr">Published missions</caption>
          <thead>
            <tr>
              <th className="!pl-5 !pt-4">Mission</th>
              <th className="hidden !pt-4 sm:table-cell">Time</th>
              <th className="r !pt-4">XP</th>
              <th className="r hidden !pt-4 md:table-cell">Playing</th>
              <th className="r hidden !pt-4 md:table-cell">Finished</th>
              <th className="r !pr-5 !pt-4">
                <span className="sr">Edit</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {published.map((m) => (
              <tr key={m.id}>
                <td className="!pl-5">
                  <span className="flex items-center gap-3">
                    <MissionRankMark rank={m.rank} />
                    <span className="min-w-0">
                      <b className="block font-semibold">{m.title}</b>
                      <SkillTag skill={m.skill} />
                    </span>
                  </span>
                </td>
                <td className="z hidden text-[var(--fg2)] sm:table-cell">{timeLimit(m.minutes)}</td>
                <td className="r z text-[var(--gold-ink)]">{m.xp}</td>
                <td className="r z hidden md:table-cell">{m.playing}</td>
                <td className="r z hidden md:table-cell">{m.completed}</td>
                <td className="r !pr-5">
                  <Link href={`/admin/missions/${m.id}`} className="btn btn-ghost btn-sm">
                    <Icon name="edit" size="sm" />
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
  const drafts = (
    <ul className="rows">
      {DRAFTS.map((d) => (
        <li key={d.id}>
          <MissionRankMark rank={d.rank} />
          <span className="grow">
            <span className="t">{d.title}</span>
            <span className="s">
              Edited {d.edited} · +{d.xp} XP
            </span>
          </span>
          <SkillTag skill={d.skill} />
          <Chip tone="dim">Draft</Chip>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <PageHead
        title="Missions"
        lede="Real briefs for UX/UI Design and Full Stack Development. Each one uses the SB-W100 sheet."
        action={
          <span className="flex items-center gap-3">
            <SampleTag />
            <ButtonLink href="/admin/missions/new">
              <Icon name="plus" size="sm" />
              New mission
            </ButtonLink>
          </span>
        }
      />
      <Tabs
        label="Missions"
        tabs={[
          { id: "live", label: `Published · ${published.length}`, content: table },
          { id: "drafts", label: `Drafts · ${DRAFTS.length}`, content: drafts },
        ]}
      />
    </>
  );
}
