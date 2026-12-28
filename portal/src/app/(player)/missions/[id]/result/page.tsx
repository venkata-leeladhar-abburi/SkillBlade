import { Img } from "@/components/Img";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Live } from "@/components/Live";
import { MissionArt } from "@/components/MissionArt";
import { Switch } from "@/components/Motion";
import { ButtonLink, Icon, RankEmblem } from "@/components/ui";
import { ME, MISSIONS, SAMPLE_RESULT, mission, scoreParts } from "@/lib/data";
import { RANKS, SB_W100, SKILLS, fmt, nextRank, rankOf } from "@/lib/rank";
import type { Mission } from "@/lib/types";
import { Feedback } from "./Feedback";
import { Score } from "./Score";
import { Plates, Stairs } from "./Plates";
import "./result.css";

export function generateStaticParams() {
  return MISSIONS.map((m) => ({ id: m.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: `Result · ${mission(id)?.title ?? "Mission"}` };
}

const VERDICTS: [number, string, string][] = [
  [90, "Outstanding work", "Almost nothing left to fix."],
  [80, "Strong work", "It does the job and feels good to use."],
  [70, "Good work", "The idea is clear. A few details hold it back."],
  [60, "A solid start", "The base is there. The notes show what to fix."],
  [0, "Keep building", "Read the notes, then try again."],
];

/** Plates between two ranks on the stairs. */
const STEPS = 20;

/** Highest and lowest part by share of its own maximum. On a tie: the first strong one, the last weak one. */
function ends(parts: Record<string, number>) {
  const share = SB_W100.map((c) => ({ ...c, pts: parts[c.key] ?? 0, p: (parts[c.key] ?? 0) / c.weight }));
  return { best: share.reduce((a, b) => (b.p > a.p ? b : a)), next: share.reduce((a, b) => (b.p <= a.p ? b : a)) };
}

function Crumb({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className="crumb">
      <Icon name="left" size="sm" />
      {children}
    </Link>
  );
}

/** Not judged yet: the mission's own picture and the 100 plates, all still open. */
function Waiting({ m }: { m: Mission }) {
  const judging = m.status === "judging";
  const doing = m.status === "progress";
  const steps = judging
    ? [["Handed in", "done"], ["Judge is scoring", "now"], ["Your result", ""]]
    : [["Build", doing ? "now" : ""], ["Hand in", ""], ["Your result", ""]];
  return (
    <div className="mrs">
      <section className="mrs-hero mrs-wait">
        <div className="mrs-words">
          <Crumb href={`/missions/${m.id}`}>Mission page</Crumb>
          <h1 className="h-page">{judging ? "With the judge" : "No result yet"}</h1>
          <p className="mrs-name">{m.title}</p>
          <p className="mrs-verdict-s">
            {judging ? "A judge is scoring your work now. It usually takes less than 48 hours. We'll send you a notification." : doing ? "You're building this one now. Hand it in to get a score and notes from a judge." : "Build this one and hand it in. A judge scores it and writes you notes."}
          </p>
          <ol className="mrs-steps">
            {steps.map(([t, s]) => (
              <li key={t} data-s={s || undefined} aria-current={s === "now" ? "step" : undefined}>
                <i aria-hidden="true">{s === "done" ? <Icon name="check" size="sm" /> : null}</i>
                {t}
              </li>
            ))}
          </ol>
          <div className="mrs-go">
            <ButtonLink href={judging ? "/missions" : doing ? `/missions/${m.id}/play` : `/missions/${m.id}`} variant="main">
              {judging ? "Next mission" : doing ? "Continue" : "See the mission"}
              <Icon name="arrow" size="sm" />
            </ButtonLink>
          </div>
        </div>
        <div className="mrs-pic"><MissionArt id={m.id} banner /></div>
      </section>

      <section className="mrs-score on-dark" aria-labelledby="score-h">
        <div className="mrs-score-w">
          <div>
            <h2 id="score-h">100 plates to win</h2>
            <p>Every plate is one point. The judge turns the ones you earn into marble. Tap a tower to see what counts.</p>
          </div>
        </div>
        <Plates />
      </section>
    </div>
  );
}

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const m = mission(id);
  if (!m) notFound();
  if (m.status !== "done") return <Waiting m={m} />;

  // Sample: every finished mission shows the same published project and notes, with its own score.
  const score = m.score ?? SAMPLE_RESULT.score;
  const parts = scoreParts(m.id, score);
  const { best, next } = ends(parts);
  const [, verdict, line] = VERDICTS.find(([min]) => score >= min)!;
  const nx = nextRank(ME);
  const before = ME.xp - m.xp;
  const from = rankOf(ME).minXp;
  const goal = nx?.rank.minXp ?? RANKS[RANKS.length - 1].minXp;
  const step = Math.max(1, goal - from) / STEPS;
  const at = (xp: number) => Math.min(STEPS, Math.max(0, Math.round((xp - from) / step)));
  const now = at(ME.xp);
  const had = Math.min(at(before), now);

  return (
    <div className="mrs">
      <section className="mrs-hero">
        <div className="mrs-words">
          <Crumb href="/missions">Missions</Crumb>
          <h1 className="h-page">Your result</h1>
          <p className="mrs-name">{m.title}</p>
          <p className="mrs-big" role="img" aria-label={`Score ${score} out of 100`}>
            <Score n={score} />
            <small aria-hidden="true">/100</small>
          </p>
          <p className="mrs-verdict">{verdict}</p>
          <p className="mrs-verdict-s">{line}</p>
          <p className="mrs-facts">
            <b>+{m.xp} XP</b>
            <span>{SAMPLE_RESULT.judge}, {SAMPLE_RESULT.judgedAt}</span>
          </p>
          <div className="mrs-go">
            <ButtonLink href="/missions" variant="main">
              Next mission
              <Icon name="arrow" size="sm" />
            </ButtonLink>
            <ButtonLink href="/profile/rank-card" variant="ghost">
              <Icon name="share" size="sm" />
              Share
            </ButtonLink>
          </div>
        </div>
        <div className="mrs-pic lv">
          <Live />
          <Img src="/results/stage.webp" width={2100} height={1500} alt="Your menu card on a laptop and a phone, on marble steps with a gold laurel" fetchPriority="high" />
        </div>
      </section>

      <section className="mrs-score on-dark" aria-labelledby="score-h">
        <div className="mrs-score-w">
          <div>
            <h2 id="score-h">{score} of 100 plates won</h2>
            <p>Every plate is one point. Tap a tower to see what it means.</p>
            {SAMPLE_RESULT.penalties ? <p>{SAMPLE_RESULT.penalties} points taken off as a penalty.</p> : null}
          </div>
          <dl>
            <div data-tone="best">
              <dt>Strongest</dt>
              <dd>{best.label} <span>{best.pts} of {best.weight}</span></dd>
            </div>
            <div data-tone="next">
              <dt>Win these next</dt>
              <dd>{next.label} <span>{next.weight - next.pts} open</span></dd>
            </div>
          </dl>
        </div>
        <Plates parts={parts} best={best.key} next={next.key} />
      </section>

      <section aria-labelledby="fb-h">
        <Feedback judge={SAMPLE_RESULT.judge} />
      </section>

      <section className="mrs-xp" aria-labelledby="xp-h">
        <div className="mrs-xp-w">
          <h2 id="xp-h">{nx ? `Closer to ${nx.rank.name}` : "Top rank"}</h2>
          <p className="mrs-xp-n">
            <b>{fmt(ME.xp)}</b>
            <em>XP</em>
          </p>
          <p className="mrs-xp-t">
            This mission laid <b>{now - had} {now - had === 1 ? "step" : "steps"}</b>.{" "}
            {nx ? <>You need <b>{fmt(nx.xpLeft)} more XP</b>{nx.missionsLeft ? <> and <b>{nx.missionsLeft} more {nx.missionsLeft === 1 ? "mission" : "missions"}</b></> : null}.</> : null}
          </p>
        </div>
        <div className="mrs-stair" role="img" aria-label={`${fmt(ME.xp)} of ${fmt(goal)} XP. This mission added ${m.xp}.`} style={{ "--n": STEPS, "--had": had, "--now": now } as React.CSSProperties}>
          <Live still />
          <Stairs steps={STEPS} had={had} now={now} />
          <span className="mrs-plus" aria-hidden="true">+{m.xp}</span>
          {nx ? <span className="mrs-goal"><RankEmblem rankKey={nx.rank.key} size={190} /></span> : null}
        </div>
      </section>

      <section className="mrs-port" aria-labelledby="port-h">
        <div className="mrs-frame">
          <Live />
          <Img src="/results/port.webp" alt="" loading="lazy" width={1800} height={1200} />
        </div>
        <div className="mrs-pub">
          <h2 id="port-h">On your profile</h2>
          <p className="mrs-pub-n"><b>{m.title}</b><span>{SKILLS[m.skill].name}, scored {score}</span></p>
          <p>Anyone with your Rank Card can see this project. Switch it off to keep it to yourself.</p>
          <Switch label="Show on public Rank Card" defaultOn onLabel="Public" offLabel="Private" />
        </div>
      </section>
    </div>
  );
}
