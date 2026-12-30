import { Img } from "@/components/Img";
import Link from "next/link";
import { CountUp } from "@/components/Motion";
import { College } from "@/components/ui";
import { fmt, rankOf } from "@/lib/rank";
import type { Player } from "@/lib/types";

/** The top three: a big player from the brand posters for each place, in front of the marble hall. The names sit under the picture, never on it. */
export function Stage({ top, zp, meId }: { top: Player[]; zp: boolean; meId: string }) {
  const unit = zp ? "ZP" : "XP";
  const score = (p: Player) => (zp ? p.zp : p.xp);
  return (
    <section className="ls on-dark" aria-label={`Top three, ${zp ? "ZP rating" : "XP in all seasons"}`}>
      <div className="ls-pic" aria-hidden="true">
        <Img className="ls-hall" src="/leaderboard/hall.webp" alt="" width={2200} height={1000} fetchPriority="high" />
        {top.map((p, i) => (
          <Img key={p.id} className={`ls-p a${i + 1}`} src={`/leaderboard/p${i + 1}.webp`} alt="" fetchPriority="high" />
        ))}
        {[1, 2, 3].map((n) => (
          <Img key={n} className={`ls-num n${n}`} src={`/leaderboard/num-${n}.webp`} alt="" />
        ))}
      </div>
      <ol className="ls-names">
        {[0, 1, 2].map((i) => {
          const p = top[i];
          if (!p)
            return (
              <li key={i} className={`p${i + 1} open`}>
                <b>Open</b>
                <span>No player here yet</span>
              </li>
            );
          return (
            <li key={p.id} className={`p${i + 1}`}>
              <span className="sr">Number {i + 1}: </span>
              <Link href={`/players/${p.id}`}>{p.tag}</Link>
              <span>{p.id === meId ? "You" : rankOf(p).name}</span>
              <div className="ls-col">
                <College name={p.college} />
              </div>
              <b className="num">
                <CountUp value={score(p)} ms={900} delay={200} />
                <small> {unit}</small>
              </b>
              {i > 0 ? <em className="num">{score(top[i - 1]) === score(p) ? "Level" : `${fmt(score(top[i - 1]) - score(p))} behind`}</em> : top[1] ? <em className="num">{score(p) === score(top[1]) ? "Level" : `${fmt(score(p) - score(top[1]))} ahead`}</em> : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
