import { Img } from "@/components/Img";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Flecks, Live } from "@/components/Live";
import { cx } from "@/components/ui";
import { fmt, rankOf, tierOf } from "@/lib/rank";
import type { Player } from "@/lib/types";
import { Track } from "./Halls";
import { figuresFor } from "./figures";
import "./women.css";

const nth = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;

/**
 * The Women's board: three palace arches, and first place stands under the whole peacock tail.
 * The names are under the picture, never on it. `overall` gives the place on the board of all players.
 */
export function Women({ list, overall, total, zp, meId }: { list: Player[]; overall: (id: string) => number; total: number; zp: boolean; meId: string }) {
  const unit = zp ? "ZP" : "XP";
  const score = (p: Player) => (zp ? p.zp : p.xp);
  const top = list.slice(0, 3);
  const rest = list.slice(3);
  const figs = figuresFor(top);
  return (
    <div className="wb-page">
      <section className="wb" aria-label={`Top three women, ${zp ? "ZP rating" : "XP in all seasons"}`}>
          <Live />
          <div className="wb-pic" aria-hidden="true">
            <picture>
              <source media="(max-width:719px)" srcSet="/leaderboard/arches.webp" />
              <Img className="wb-wall" src="/leaderboard/arches-wide.webp" alt="" fetchPriority="high" />
            </picture>
            <i className="wb-shine" />
            <Flecks n={22} />
            {top.map((p, i) => (
              <Img key={p.id} className={`wb-p a${i + 1}`} src={figs[i].img} alt="" fetchPriority="high" style={{ "--k": figs[i].k, "--b": figs[i].b, "--r": figs[i].r } as CSSProperties} />
            ))}
          </div>
          <ol className="wb-names">
            {[0, 1, 2].map((i) => {
              const p = top[i];
              return (
                <li key={p?.id ?? i} className={cx(`p${i + 1}`, p?.id === meId && "me")}>
                  <i className="num" aria-hidden="true">
                    {i + 1}
                  </i>
                  {p ? (
                    <>
                      <span className="sr">Number {i + 1}: </span>
                      <Link href={`/players/${p.id}`}>{p.tag}</Link>
                      <b className="num">
                        {fmt(score(p))}
                        <small> {unit}</small>
                      </b>
                      <span className="wb-meta">
                        {p.id === meId ? "You" : rankOf(p).name}, <span className="num">{nth(overall(p.id))}</span> overall
                      </span>
                    </>
                  ) : (
                    <>
                      <strong>Open</strong>
                      <span className="wb-meta">This arch is waiting for you</span>
                    </>
                  )}
                </li>
              );
            })}
          </ol>
      </section>

      <WomenBand>
        <p>
          {total} {total === 1 ? "woman" : "women"} on the board. Same missions, same duels, same points as everyone.
        </p>
        <p className="wb-how">
          Want to be listed here? You choose this in <Link href="/settings">Settings</Link>. It never changes your overall place.
        </p>
      </WomenBand>

      {rest.length ? (
        <section className="hl wb-rest" aria-labelledby="wb-r">
          <header className="hl-head">
            <h2 id="wb-r">Next in line</h2>
            <p>The first number is the place here. The overall place is the one on the board of all players.</p>
          </header>
          <ol className="hall-rows" start={4}>
            {rest.map((p, i) => {
              const n = i + 4;
              const t = tierOf(p);
              const above = list[n - 2];
              return (
                <li key={p.id} className={cx("hr", p.id === meId && "me")}>
                  <span className="hr-n num" aria-hidden="true">
                    {n}
                  </span>
                  <Img className="hr-em" src={`/rank/${t.rank.key}-${t.tier}.svg`} width={72} height={72} alt="" />
                  <span className="hr-who">
                    <span className="sr">Number {n}: </span>
                    <Link href={`/players/${p.id}`}>{p.tag}</Link>
                    {p.id === meId ? <i>You</i> : null}
                    <small>
                      {t.rank.name} {t.roman} · {p.college.replace("RGUKT ", "")}
                    </small>
                  </span>
                  <span className="hr-bar">
                    <Track p={p} zp={zp} />
                  </span>
                  <span className="wb-all num">
                    <b>{nth(overall(p.id))}</b>
                    <small>overall</small>
                  </span>
                  <span className="hr-val num">
                    <b>
                      {fmt(score(p))}
                      <small> {unit}</small>
                    </b>
                    <small>{score(above) === score(p) ? `Level with ${above.tag}` : `${fmt(score(above) - score(p) + 1)} to pass ${above.tag}`}</small>
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}
    </div>
  );
}

/** The peacock of the Women's board. On the board of all players it is the way in. */
export function WomenBand({ children }: { children: ReactNode }) {
  return (
    <section className="wb-band on-dark" aria-labelledby="wb-b">
      <Live />
      <div>
        <h2 id="wb-b">
          Women of <span>the Arena</span>
        </h2>
        {children}
      </div>
      <div className="wb-bird lv">
        <Img src="/season/peacock.webp" alt="" loading="lazy" />
      </div>
    </section>
  );
}
