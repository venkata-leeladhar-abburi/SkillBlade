import { Img } from "@/components/Img";
import Link from "next/link";
import { MissionArt } from "@/components/MissionArt";
import { Icon, TierTile, cx } from "@/components/ui";
import { MISSION_RANKS, SKILLS, timeLimit } from "@/lib/rank";
import type { Mission } from "@/lib/types";

const CTA: Record<Mission["status"], string> = { new: "Open brief", progress: "Continue", judging: "Hand-in", done: "View again", draft: "Open brief" };
const STAGES = ["Initiate", "Build", "Prove"];

/** Card design B: light paper like the Arena cards. The tier tile holds the picture and the words together, the reward is the big number,
 *  and the button sits beside it. The whole card is the link. */
export function MissionCardB({ m }: { m: Mission }) {
  const busy = m.status === "progress";
  const past = m.status === "done" || m.status === "judging";
  return (
    <Link href={`/missions/${m.id}`} className="mcb" data-t={m.rank} data-s={m.status}>
      <div className="mcb-pic">
        <MissionArt id={m.id} />
        {m.status === "done" && m.score ? (
          <span className="msn-score">
            <Img src={`/kingdom/crest-${m.score >= 85 ? "gold" : m.score >= 70 ? "green" : "steel"}.webp`} alt="" width={760} height={620} />
            <b className="num">{m.score}</b>
            <span className="sr">out of 100</span>
          </span>
        ) : null}
      </div>
      <div className="mcb-in">
        <p className="mcb-tier">
          <TierTile rank={m.rank} size={52} />
          <span className="sr">Tier {m.rank}, </span>
          <span>
            {MISSION_RANKS[m.rank].name} · {SKILLS[m.skill].short}
          </span>
        </p>
        <h3>{m.title}</h3>
        <p className="mcb-sum">{m.summary}</p>
        {busy || m.status === "judging" ? (
          <p className="mcb-steps" data-at={busy ? (m.stage ?? 1) : 4}>
            <i />
            <i />
            <i />
            <span className="num">{busy ? `Stage ${m.stage ?? 1} of 3, ${STAGES[(m.stage ?? 1) - 1]}` : "Handed in, a judge is scoring it"}</span>
          </p>
        ) : (
          <p className="mcb-facts num">
            <span>
              <Icon name="timer" size="sm" />
              {timeLimit(m.minutes)}
            </span>
            <span>
              <Icon name={m.team ? "team" : "user"} size="sm" />
              {m.team ? "Team of 3" : "Solo"}
            </span>
            <span>{m.playing} playing</span>
          </p>
        )}
        <div className="mcb-foot">
          <p className="num">
            <b>+{m.xp}</b> XP
            {m.status === "done" ? <small>earned</small> : null}
          </p>
          <span className={cx("btn", past ? "btn-ghost" : "btn-main")}>
            {CTA[m.status]}
            <Icon name="arrow" size="sm" />
          </span>
        </div>
      </div>
    </Link>
  );
}
