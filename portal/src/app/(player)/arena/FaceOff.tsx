import { Img } from "@/components/Img";
import type { ReactNode } from "react";
import { Flecks, Live } from "@/components/Live";
import { College, RankEmblem, cx } from "@/components/ui";
import { fmt, rankOf } from "@/lib/rank";
import type { Player } from "@/lib/types";
import { Fighter } from "./Fighter";
import "./arena.css";

/** Match poster: two players face to face in the marble hall, which fades into one sheet of paper with their names on it.
 *  `mid` stands between the names (a time, a clock, VS). `children` go under them on the same sheet. No `rival` = a dark figure nobody knows yet. */
export function FaceOff({ me, rival, mid, meNote, rivalNote, unknown = "Unknown", size = "md", live, children }: { me: Player; rival?: Player | null; mid?: ReactNode; meNote?: ReactNode; rivalNote?: ReactNode; unknown?: string; size?: "lg" | "md"; live?: boolean; children?: ReactNode }) {
  const note = (p: Player) => (
    <span className="fo-note">
      <i>{rankOf(p).name}</i> <i>{fmt(p.zp)} ZP</i>
    </span>
  );
  return (
    <div className={cx("fo", size, live && "live")}>
      <Live />
      <div className="fo-pic" aria-hidden="true">
        <Img className="hall" src="/ascent/start/court.webp" alt="" width={1920} height={1080} />
        <Fighter player={me} look="right" className="l" />
        <Fighter key={rival?.id ?? "none"} player={rival} look="left" className="r" />
        {size === "lg" ? <Flecks n={30} /> : rival ? <Flecks n={18} /> : null}
      </div>
      <div className="fo-names">
        <div className="fo-side">
          <b>{me.tag}</b>
          <div>
            <College name={me.college} />
          </div>
          <span>
            <RankEmblem player={me} size={44} />
            {meNote ?? note(me)}
          </span>
        </div>
        <div className="fo-mid">
          {mid ?? (
            <span className="fo-vs">
              <span aria-hidden="true">VS</span>
              <span className="sr">versus</span>
            </span>
          )}
        </div>
        <div className="fo-side r">
          <b className={rival ? undefined : "un"}>{rival ? rival.tag : unknown}</b>
          {rival ? (
            <div>
              <College name={rival.college} />
            </div>
          ) : null}
          <span>
            {rival ? <RankEmblem player={rival} size={44} /> : null}
            {rivalNote ?? (rival ? note(rival) : null)}
          </span>
        </div>
      </div>
      {children}
    </div>
  );
}
