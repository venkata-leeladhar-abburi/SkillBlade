import { Img } from "@/components/Img";
import type { Metadata } from "next";
import { MissionArt } from "@/components/MissionArt";
import { ButtonLink, Icon, MissionRankMark, PageHead, SampleTag } from "@/components/ui";
import { ME, MISSIONS } from "@/lib/data";
import { RANKS, SKILLS, fmt, nextRank, timeLimit } from "@/lib/rank";
import { MissionLibrary } from "./MissionLibrary";
import "./missions.css";

export const metadata: Metadata = { title: "Missions" };

const STAGES = ["Initiate", "Build", "Prove"];

export default function Missions() {
  const list = MISSIONS.filter((m) => m.status !== "draft");
  const open = list.find((m) => m.status === "progress");
  const stage = open?.stage ?? 1;

  return (
    <>
      <PageHead title="Missions" lede="Pick a brief, build it before time runs out, and a judge scores it." action={<SampleTag />} />

      <div className="q-top msn-hero" data-solo={open ? undefined : ""}>
        {open ? (
          <section className="q-now on-dark" aria-labelledby="now-h">
            <MissionArt id={open.id} banner />
            <div className="q-now-in">
              <p className="q-k">You&apos;re on this mission</p>
              <h2 id="now-h">{open.title}</h2>
              <p className="q-meta">
                <MissionRankMark rank={open.rank} named />
                <span>{SKILLS[open.skill].short}</span>
                <span>{timeLimit(open.minutes)}</span>
                <span className="xp">+{open.xp} XP</span>
              </p>
              <ol className="q-steps" aria-label="Your progress on this mission">
                {STAGES.map((s, i) => {
                  const st = i + 1 < stage ? "done" : i + 1 === stage ? "now" : undefined;
                  return (
                    <li key={s} data-s={st} aria-current={st === "now" ? "step" : undefined}>
                      {s}
                      {st === "done" ? <Icon name="check" size="sm" label="done" /> : null}
                    </li>
                  );
                })}
              </ol>
              <ButtonLink href={`/missions/${open.id}/play`} variant="main">
                Continue mission
                <Icon name="arrow" size="sm" />
              </ButtonLink>
            </div>
          </section>
        ) : null}
        <NextReward />
      </div>

      <MissionLibrary missions={list} activeId={open?.id} />
    </>
  );
}

/** The rank emblem you are playing for, what is left to earn it, and a track that fills with every finished mission. */
function NextReward() {
  const nx = nextRank(ME);
  const goals = RANKS.filter((r) => r.missions > 0);
  const total = Math.max(...goals.map((r) => r.missions));
  const done = Math.min(ME.missions, total);
  const need = nx ? [nx.missionsLeft ? `${nx.missionsLeft} more mission${nx.missionsLeft === 1 ? "" : "s"}` : "", nx.xpLeft ? `${fmt(nx.xpLeft)} XP` : "", nx.sRankLeft ? `${nx.sRankLeft} Project win${nx.sRankLeft === 1 ? "" : "s"}` : ""].filter(Boolean).join(" and ") : "";
  return (
    <section className="mnx" aria-labelledby="run-h">
      {nx ? <Img className="mnx-prize" src={`/rank/${nx.rank.key}-rank.svg`} width={168} height={168} alt="" /> : null}
      <div className="mnx-t">
        <p className="k">Next rank</p>
        <h2 id="run-h">{nx ? nx.rank.name : "Top rank reached"}</h2>
        {nx ? <p className="need">{need} to go</p> : null}
      </div>
      <div className="mnx-run" role="img" aria-label={`${ME.missions} missions finished. ${goals.map((g) => `${g.name} needs ${g.missions}`).join(", ")}.`}>
        {Array.from({ length: total }, (_, i) => {
          const goal = goals.find((g) => g.missions === i + 1);
          return (
            <span key={i} className={i < done ? "on" : undefined}>
              {goal ? <Img src={`/rank/${goal.key}-rank.svg`} width={34} height={34} alt="" /> : null}
              <i />
              <small>{i + 1}</small>
            </span>
          );
        })}
      </div>
    </section>
  );
}
