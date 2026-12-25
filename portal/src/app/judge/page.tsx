import type { Metadata } from "next";
import Link from "next/link";
import { Tabs } from "@/components/Tabs";
import { Chip, Empty, Icon, MissionRankMark, PageHead, SampleTag, SkillTag } from "@/components/ui";
import { StatRow } from "@/components/StatRow";
import { JUDGES, SUBMISSIONS } from "@/lib/data";
import { handInTitle } from "@/lib/judging";
import type { Submission } from "@/lib/types";

export const metadata: Metadata = { title: "Judging queue" };

const ME_JUDGE = JUDGES[0];

function Table({ list, done }: { list: Submission[]; done?: boolean }) {
  if (!list.length) {
    return (
      <div className="cc quiet">
        <Empty glyph="judge" title={done ? "Nothing published yet" : "Queue is clear"}>
          {done ? "Hand-ins you score and publish will be listed here." : "New hand-ins assigned to you appear here, oldest first."}
        </Empty>
      </div>
    );
  }
  return (
    <div className="cc !p-0">
      <div className="tbl-wrap">
        <table className="tbl">
          <caption className="sr">{done ? "Published hand-ins" : "Hand-ins waiting for you, oldest first"}</caption>
          <thead>
            <tr>
              <th className="!pl-5 !pt-4">Hand-in</th>
              <th className="hidden !pt-4 md:table-cell">Player</th>
              <th className="!pt-4">{done ? "Score" : "Waiting"}</th>
              <th className="r !pr-5 !pt-4">
                <span className="sr">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {list.map((s) => {
              const h = handInTitle(s);
              const late = s.waitingHours >= 48;
              return (
                <tr key={s.id}>
                  <td className="!pl-5">
                    <span className="flex items-center gap-3">
                      {h.rank ? <MissionRankMark rank={h.rank} /> : <span className="grid h-9 w-9 flex-none place-items-center border border-[var(--rule)] font-[family-name:var(--font-display)] text-[18px] font-extrabold text-[var(--gold-ink)]">{s.entry}</span>}
                      <span className="min-w-0">
                        <b className="block font-semibold">{h.title}</b>
                        <span className="flex flex-wrap items-center gap-x-3">
                          <span className="meta">{h.kind}</span>
                          <SkillTag skill={h.skill} />
                        </span>
                      </span>
                    </span>
                  </td>
                  <td className="hidden text-[var(--fg2)] md:table-cell">{s.kind === "duel" ? "Hidden" : "Shown after publish"}</td>
                  <td className="z">
                    {done ? (
                      <span className="text-[var(--gold-ink)]">{s.score}/100</span>
                    ) : late ? (
                      <Chip tone="ember">{s.waitingHours} h · late</Chip>
                    ) : (
                      <span>{s.waitingHours} h</span>
                    )}
                  </td>
                  <td className="r !pr-5">
                    <Link href={`/judge/${s.id}`} className={done ? "btn btn-ghost btn-sm" : "btn btn-sm"}>
                      {done ? "View" : "Score"}
                      <Icon name="right" size="sm" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function JudgeQueue() {
  const mine = SUBMISSIONS.filter((s) => s.judge === ME_JUDGE.id);
  const waiting = mine.filter((s) => s.status === "waiting").toSorted((a, b) => b.waitingHours - a.waitingHours);
  const published = mine.filter((s) => s.status === "published");
  const oldest = waiting[0]?.waitingHours ?? 0;
  const missions = waiting.filter((s) => s.kind === "mission").length;
  const average = published.length ? Math.round(published.reduce((n, s) => n + (s.score ?? 0), 0) / published.length) : 0;

  return (
    <>
      <PageHead title="Judging queue" lede={`Signed in as ${ME_JUDGE.name}. Score each hand-in on SB-W100 and write feedback the player can act on. Results are due within 48 hours.`} action={<SampleTag />} />

      <div className="mb-6">
        <StatRow
          items={[
            {
              label: "Waiting for you",
              value: waiting.length,
              bar: {
                label: `${missions} missions, ${waiting.length - missions} duel entries`,
                of: waiting.length,
                parts: [
                  { v: missions, name: `${missions} mission${missions === 1 ? "" : "s"}` },
                  { v: waiting.length - missions, name: `${waiting.length - missions} duel entries`, tone: "soft" },
                ],
              },
            },
            {
              label: "Oldest hand-in",
              value: oldest,
              unit: "h",
              bar: { label: `${oldest} of 48 hours used`, of: 48, parts: [{ v: oldest, tone: oldest >= 48 ? "warn" : undefined }] },
              tone: oldest >= 48 ? "late" : undefined,
              note: oldest >= 48 ? "Past the 48 hour limit" : waiting.length ? `${48 - oldest} h left to score it` : "Nothing waiting",
            },
            {
              label: "Published this week",
              value: published.length,
              bar: { label: average ? `Average score ${average} of 100` : "No scores yet", of: 100, parts: [{ v: average }] },
              note: average ? `Average score ${average} of 100` : "No scores yet",
            },
          ]}
        />
      </div>

      <Tabs
        label="Queue"
        tabs={[
          { id: "waiting", label: `Waiting · ${waiting.length}`, content: <Table list={waiting} /> },
          { id: "published", label: `Published · ${published.length}`, content: <Table list={published} done /> },
        ]}
      />

      <p className="mt-6 flex items-center gap-2 text-[13.5px] text-[var(--fg3)]">
        <Icon name="shield" size="sm" />
        Duel entries show as A and B. You never see who made them.
      </p>
    </>
  );
}
