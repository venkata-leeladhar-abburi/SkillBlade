import { Img } from "@/components/Img";
import type { CSSProperties } from "react";
import Link from "next/link";
import { Live } from "@/components/Live";
import { Icon, cx } from "@/components/ui";
import { player } from "@/lib/data";
import { SKILLS } from "@/lib/rank";
import type { Match } from "@/lib/types";
import "./results.css";

/** A score in enamel and gold: each digit is one cell of a rendered strip (design-system/tools/arena/match.py). */
export function Score({ n, who, top }: { n: number; who: "you" | "rival"; top?: boolean }) {
  const digits = String(n).split("");
  return (
    <span className={cx("am-num", who, digits.length > 2 && "long")}>
      {top ? <Img className="am-crown" src="/arena/crown.webp" alt="" width={640} height={499} loading="lazy" /> : null}
      {digits.map((d, i) => (
        <i key={i} data-d={d} style={{ "--d": Number(d) } as CSSProperties} />
      ))}
    </span>
  );
}

/** Last matches in one row. You are always on the left, always in emerald, and both scores have the same size and the same light:
 *  a lost match is still your work. The winner is told by the crown and by name. */
export function Results({ meId, matches }: { meId: string; matches: Match[] }) {
  return (
    <ul className="am row-x">
      {matches.map((m) => {
        const home = m.a === meId;
        const opp = player(home ? m.b : m.a);
        const mine = (home ? m.scoreA : m.scoreB) ?? 0;
        const theirs = (home ? m.scoreB : m.scoreA) ?? 0;
        const won = m.winner === meId;
        return (
          <li key={m.id} className={cx("am-card", won && "won")}>
            <Live />
            <div className="am-pic" aria-hidden="true">
              <Img className="am-hall" src="/arena/match.webp" alt="" width={1200} height={900} loading="lazy" />
              <Score n={mine} who="you" top={won} />
              <Score n={theirs} who="rival" top={!won} />
            </div>
            <p className="am-who" aria-hidden="true">
              <b>You</b>
              <b>{opp.tag}</b>
            </p>
            <div className="am-in">
              <p className="am-res">
                <b>{won ? "You won" : `${opp.tag} won`}</b> by {Math.abs(mine - theirs)}
                <span className="sr">
                  {" "}
                  points. You {mine}, {opp.tag} {theirs}.
                </span>
              </p>
              <h3>{m.brief.replace(/-/g, "\u2011")}</h3>
              <p className="am-meta">
                {SKILLS[m.skill].short} · {m.when.split(" · ")[0]}
                <b>
                  {won ? "+" : "−"}
                  {m.zp} ZP
                </b>
              </p>
              <Link href={`/arena/matches/${m.id}`} className="am-link">
                {won ? "See the match" : "Read your feedback"}
                <span className="sr">, {m.brief}</span>
                <Icon name="arrow" size="sm" />
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
