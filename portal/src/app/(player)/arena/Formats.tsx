import { Img } from "@/components/Img";
import type { CSSProperties, ReactNode } from "react";
import { ButtonLink, Icon, cx } from "@/components/ui";
import { MATCHES, SEASON } from "@/lib/data";
import { RANKS, fmt, rankOf } from "@/lib/rank";
import type { Player } from "@/lib/types";
import "./formats.css";

const TRIBE_XP = 1000;
const TRIBE_BATTLES = 2;

/** One format. All four have the same parts in the same places: picture, state, name, text, two facts, what it needs, one bar. */
function Format({ img, at, state, open, name, about, facts, need, children }: { img: string; at?: string; state: string; open?: boolean; name: string; about: string; facts: [string, string]; need: string; children: ReactNode }) {
  return (
    <li className={cx("af-card", open && "open")}>
      <div className="af-pic">
        <Img src={img} alt="" width={2000} height={1250} loading="lazy" style={{ objectPosition: at }} />
      </div>
      <div className="af-in">
        <p className="af-st">
          <Icon name={open ? "check" : "lock"} size="sm" />
          {state}
        </p>
        <h3>{name}</h3>
        <p className="af-about">{about}</p>
        <p className="af-facts">
          <b>{facts[0]}</b>
          <b>{facts[1]}</b>
        </p>
        <div className="af-foot">
          <p>{need}</p>
          {children}
        </div>
      </div>
    </li>
  );
}

/** Same size as the button. It fills up until the format opens. */
function Gate({ have, need, unit }: { have: number; need: number; unit: string }) {
  return (
    <div className="af-gate" style={{ "--p": Math.min(1, have / need) } as CSSProperties}>
      <span>
        <b>{fmt(have)}</b> of {fmt(need)} {unit}
      </span>
      <Icon name="lock" size="sm" />
    </div>
  );
}

/** The four match formats in one row. Every number comes from the player. */
export function Formats({ me }: { me: Player }) {
  const rider = RANKS.find((r) => r.key === "rider")!;
  const isRider = me.xp >= rider.minXp && me.missions >= rider.missions;
  const left = rider.missions - me.missions;
  const battles = MATCHES.filter((m) => m.mode === "battle" && m.status === "done" && (m.a === me.id || m.b === me.id)).length;
  const inTribe = me.tribeStatus === "member";
  const day = (o: Intl.DateTimeFormatOptions) => new Date(`${SEASON.ends}T00:00:00`).toLocaleDateString("en-IN", o);
  const pick = (
    <ButtonLink href="/arena/duel" variant="main">
      Choose a skill
      <Icon name="arrow" size="sm" />
    </ButtonLink>
  );

  return (
    <ol className="af row-x">
      <Format img="/formats/build-duel.webp" at="46% 50%" state="Open now" open name="Build Duel" about="Two players, one brief. The better build wins." facts={["30 min", "±18 ZP"]} need={`You can play this as a ${rankOf(me).name}`}>
        {pick}
      </Format>
      <Format img="/formats/standard-battle.webp" state={isRider ? "Open now" : "Opens next"} open={isRider} name="Standard Battle" about="One against one again, with a bigger brief." facts={["60 min", "±18 ZP"]} need={isRider ? "You can play this now" : left > 0 ? `Also needs ${left} more mission${left === 1 ? "" : "s"}` : `Opens at ${rider.minXp} XP`}>
        {isRider ? pick : <Gate have={me.xp} need={rider.minXp} unit="XP" />}
      </Format>
      <Format img="/formats/weekly-wars.webp" state="Later" name="Weekly Wars" about="Your tribe against another. Each win counts." facts={["Every week", "Tribe points"]} need={`Also needs ${inTribe ? "" : "a tribe and "}${Math.max(0, TRIBE_BATTLES - battles)} battles`}>
        <Gate have={me.xp} need={TRIBE_XP} unit="XP" />
      </Format>
      <Format img="/season/trials.webp" state="Season finale" name="Blade King Trials" about={`The best of ${SEASON.name} meet for the crown.`} facts={[day({ day: "numeric", month: "long" }), "One winner"]} need="The rules come before the finale">
        <div className="af-gate">
          <span>
            Opens in <b>{day({ month: "long", year: "numeric" })}</b>
          </span>
          <Icon name="lock" size="sm" />
        </div>
      </Format>
    </ol>
  );
}
