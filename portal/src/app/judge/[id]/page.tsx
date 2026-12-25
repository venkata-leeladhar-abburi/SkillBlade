import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Chip, Icon, MissionRankMark, PageHead, Panel, PanelHead, SkillTag } from "@/components/ui";
import { SUBMISSIONS, mission } from "@/lib/data";
import { handInTitle } from "@/lib/judging";
import { ScoreSheet } from "./ScoreSheet";

export function generateStaticParams() {
  return SUBMISSIONS.map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const s = SUBMISSIONS.find((x) => x.id === id);
  return { title: s ? `Score · ${handInTitle(s).title}` : "Score" };
}

export default async function ScorePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = SUBMISSIONS.find((x) => x.id === id);
  if (!s) notFound();
  const h = handInTitle(s);
  const m = s.kind === "mission" ? mission(s.missionId) : undefined;
  const host = (u: string) => u.replace(/^https?:\/\//, "").replace(/\/$/, "");

  return (
    <>
      <PageHead
        named
        back={{ href: "/judge", label: "Judging queue" }}
        title={
          <span className="inline-flex items-center gap-4">
            {h.rank ? <MissionRankMark rank={h.rank} /> : null}
            {h.title}
          </span>
        }
        lede={`${h.kind} · handed in ${s.submittedAt}${s.waitingHours ? ` · waiting ${s.waitingHours} h` : ""}`}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 content-start gap-6 xl:sticky xl:top-6 xl:self-start">
          <Panel aria-labelledby="hb-h">
            <PanelHead glyph="brief" id="hb-h" title="The brief" sub={m ? `For: ${m.client}` : "Same brief for both entries"} action={<SkillTag skill={h.skill} />} />
            <div className="grid gap-2 text-[14.5px] leading-[1.6] text-[var(--fg2)]">
              {h.brief.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </div>
          </Panel>

          <Panel aria-labelledby="hw-h">
            <PanelHead glyph="scroll" tone="gold" id="hw-h" title={s.kind === "duel" ? `Entry ${s.entry}` : "Hand-in"} sub={s.kind === "duel" ? "Player hidden" : "Player shown after publish"} />
            <ul className="rows">
              <li>
                <Icon name="link" size="sm" className="text-[var(--gold-ink)]" />
                <span className="grow">
                  <span className="t">{host(s.liveUrl)}</span>
                  <span className="s">{s.liveUrl.includes("figma") ? "Figma" : "Live link"}</span>
                </span>
                <a href={s.liveUrl} target="_blank" rel="noreferrer noopener" className="btn btn-ghost btn-sm">
                  Open <Icon name="ext" size="sm" />
                  <span className="sr"> (opens in a new tab)</span>
                </a>
              </li>
              {s.github ? (
                <li>
                  <Icon name="github" size="sm" className="text-[var(--gold-ink)]" />
                  <span className="grow">
                    <span className="t">{host(s.github)}</span>
                    <span className="s">GitHub</span>
                  </span>
                  <a href={s.github} target="_blank" rel="noreferrer noopener" className="btn btn-ghost btn-sm">
                    Open <Icon name="ext" size="sm" />
                    <span className="sr"> (opens in a new tab)</span>
                  </a>
                </li>
              ) : null}
            </ul>
            <div className="thumbs">
              {Array.from({ length: s.shots }).map((_, i) => (
                <figure key={i} className="grid place-items-center text-[var(--fg3)]">
                  <span className="grid justify-items-center gap-1">
                    <Icon name="image" />
                    <span className="meta">Screenshot {i + 1}</span>
                  </span>
                </figure>
              ))}
            </div>
            {s.note ? (
              <div className="well">
                <p className="lab mb-1.5">Player&apos;s note</p>
                <p className="text-[var(--fg)]">{s.note}</p>
              </div>
            ) : (
              <p className="meta">No note</p>
            )}
            {m ? (
              <div className="flex flex-wrap gap-2">
                <Chip tone="dim">Needs {m.handIn.screenshots}+ images</Chip>
                <Chip tone="dim">GitHub {m.handIn.github}</Chip>
                <Chip tone="gold">+{m.xp} XP</Chip>
              </div>
            ) : (
              <Chip tone="gold">Rated · ±18 ZP</Chip>
            )}
          </Panel>
        </div>

        <ScoreSheet kind={s.kind} xp={m?.xp ?? null} published={s.status === "published" && s.score !== undefined ? { score: s.score } : null} />
      </div>
    </>
  );
}
