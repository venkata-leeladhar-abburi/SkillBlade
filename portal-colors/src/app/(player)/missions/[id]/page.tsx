import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink, Chip, Icon, MissionRankMark, PageHead, Panel, PanelHead, SkillTag } from "@/components/ui";
import { Band, BandBar, BandCell, BandLead } from "@/components/Band";
import { ME, MISSIONS, mission } from "@/lib/data";
import { MISSION_RANKS, SB_W100, SKILLS, fmt, nextRank, timeLimit } from "@/lib/rank";

export function generateStaticParams() {
  return MISSIONS.map((m) => ({ id: m.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: mission(id)?.title ?? "Mission" };
}

export default async function MissionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const m = mission(id);
  if (!m) notFound();
  const nx = nextRank(ME);
  const after = ME.xp + m.xp;
  const linkKind = m.handIn.link === "figma" ? "Figma link (view access)" : m.handIn.link === "live" ? "Live link (Vercel, Netlify or similar)" : "Live or Figma link";

  return (
    <>
      <PageHead
        named
        back={{ href: "/missions", label: "All missions" }}
        title={
          <span className="inline-flex items-center gap-4">
            <MissionRankMark rank={m.rank} />
            {m.title}
          </span>
        }
        lede={m.summary}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid min-w-0 content-start gap-6">
          <Panel aria-labelledby="brief-h">
            <PanelHead glyph="brief" id="brief-h" title="The brief" sub={`For: ${m.client}`} />
            <div className="grid gap-3 text-[15.5px] leading-[1.65] prose-w">
              {m.brief.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </div>
          </Panel>

          <div className="grid gap-6 md:grid-cols-2">
            <Panel aria-labelledby="deliver-h">
              <PanelHead glyph="target" id="deliver-h" title="What to make" level={2} />
              <ul className="grid gap-2">
                {m.deliverables.map((d) => (
                  <li key={d} className="flex gap-3">
                    <Icon name="check" size="sm" className="mt-1 text-[var(--green-ink)]" />
                    {d}
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel aria-labelledby="handin-h">
              <PanelHead glyph="scroll" id="handin-h" title="How to hand in" />
              <ul className="grid gap-2">
                <li className="flex gap-3">
                  <Icon name="link" size="sm" className="mt-1 text-[var(--gold-ink)]" />
                  {linkKind} <span className="chip dim ml-auto self-start">Required</span>
                </li>
                <li className="flex gap-3">
                  <Icon name="image" size="sm" className="mt-1 text-[var(--gold-ink)]" />
                  At least {m.handIn.screenshots} screenshot{m.handIn.screenshots > 1 ? "s" : ""} or mockup{m.handIn.screenshots > 1 ? "s" : ""}
                  <span className="chip dim ml-auto self-start">Required</span>
                </li>
                {m.handIn.github !== "no" ? (
                  <li className="flex gap-3">
                    <Icon name="github" size="sm" className="mt-1 text-[var(--gold-ink)]" />
                    GitHub repository link <span className="chip dim ml-auto self-start">{m.handIn.github === "required" ? "Required" : "Optional"}</span>
                  </li>
                ) : null}
                <li className="flex gap-3">
                  <Icon name="comment" size="sm" className="mt-1 text-[var(--gold-ink)]" />A short note, and say if you used AI
                </li>
              </ul>
            </Panel>
          </div>

          <Panel aria-labelledby="rules-h">
            <PanelHead glyph="shield" tone="steel" id="rules-h" title="Rules for this mission" />
            <ul className="grid gap-2">
              {m.rules.map((r) => (
                <li key={r} className="flex gap-3">
                  <span className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-[var(--color-au500)]" />
                  {r}
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <aside className="grid content-start gap-6" aria-label="Start this mission">
          <Panel live={m.status === "progress"} aria-labelledby="start-h">
            <PanelHead glyph="timer" tone="gold" id="start-h" title={m.status === "progress" ? "In progress" : m.status === "done" ? "Completed" : m.status === "judging" ? "Handed in" : "Ready when you are"} sub={`${MISSION_RANKS[m.rank].name} · ${SKILLS[m.skill].short}`} />
            <Band
              compact
              lead={
                <BandLead k="Reward" moves={<span>{m.status === "done" ? "Added to your XP" : "When a judge accepts it"}</span>}>
                  +{m.xp}
                  <small>XP</small>
                </BandLead>
              }
            >
              <BandCell k="Time" note="Clock runs in Build">
                <b className="num">{timeLimit(m.minutes)}</b>
              </BandCell>
              <BandCell k="Playing now" note={`${m.completed} finished`}>
                <b className="num">{m.playing}</b>
              </BandCell>
              {nx && m.status !== "done" ? (
                <BandCell className="wide" k={`Your road to ${nx.rank.name}`} note={after >= nx.rank.minXp ? `Enough XP for ${nx.rank.name}` : `${fmt(after)} of ${fmt(nx.rank.minXp)} XP after this mission`}>
                  <BandBar now={ME.xp} gain={m.xp} goal={nx.rank.minXp} label={`${fmt(ME.xp)} XP now, ${fmt(after)} of ${fmt(nx.rank.minXp)} after this mission`} />
                </BandCell>
              ) : null}
            </Band>
            <ol className="stages" aria-label="Mission stages">
              <li>
                <b>Initiate</b>
                <span>Read, plan</span>
              </li>
              <li>
                <b>Build</b>
                <span>Clock runs</span>
              </li>
              <li>
                <b>Prove</b>
                <span>Hand in</span>
              </li>
            </ol>
            {m.status === "done" ? (
              <ButtonLink href={`/missions/${m.id}/result`} variant="main" block>
                See your result · {m.score}/100
              </ButtonLink>
            ) : m.status === "judging" ? (
              <>
                <Chip tone="gold">Waiting for judging · usually within 48 h</Chip>
                <ButtonLink href={`/missions/${m.id}/play`} variant="ghost" block>
                  View your hand-in
                </ButtonLink>
              </>
            ) : (
              <ButtonLink href={`/missions/${m.id}/play`} block>
                {m.status === "progress" ? "Continue mission" : "Start mission"}
                <Icon name="arrow" size="sm" />
              </ButtonLink>
            )}
          </Panel>

          <Panel aria-labelledby="judge-h">
            <PanelHead glyph="judge" tone="gold" id="judge-h" title="How it's judged" sub="SB-W100 · out of 100" />
            <div className="rubric" aria-hidden="true">
              {SB_W100.map((c) => (
                <i key={c.key} style={{ ["--w" as string]: c.weight }} />
              ))}
            </div>
            <ul className="grid gap-1.5">
              {SB_W100.map((c) => (
                <li key={c.key} className="flex items-baseline justify-between gap-3 border-b border-[var(--rule2)] pb-1.5 text-[14px]">
                  <span>{c.label}</span>
                  <b className="font-[family-name:var(--font-display)] text-[17px] num">{c.weight}</b>
                </li>
              ))}
            </ul>
            <p className="text-[13px] text-[var(--fg3)]">Penalties (late, rules broken) come off after scoring.</p>
          </Panel>
        </aside>
      </div>
    </>
  );
}
