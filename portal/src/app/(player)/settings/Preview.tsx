import { Img } from "@/components/Img";
import type { CSSProperties } from "react";
import { Live } from "@/components/Live";
import { Icon } from "@/components/ui";
import type { CardKind } from "@/lib/performance";
import { SKILLS, fmt } from "@/lib/rank";
import type { RankKey } from "@/lib/types";
import type { Prefs } from "./prefs";

export interface CardInfo {
  kind: CardKind;
  playerId: string;
  rank: string;
  rankKey: RankKey;
  roman: string;
  tier: number;
  xp: number;
  zp: number;
  overall: number | null;
}

/** The player's bay in the changing room. Everything in it follows the form at once: the name, the element, and the lights,
 *  which are on while the Rank Card is on show. */
export function Preview({ p, card }: { p: Prefs; card: CardInfo }) {
  const tag = p.tag.trim() || "Your name";
  const src = `/ascent/${card.kind}`;
  return (
    <section className="lk-me" aria-labelledby="lk-me-h" data-lit={p.publicCard ? "" : undefined}>
      <div className="lk-bay" aria-hidden="true">
        <Live />
        <Img src="/settings/locker-off.webp" alt="" width={1200} height={1800} />
        <Img className="on" src="/settings/locker.webp" alt="" width={1200} height={1800} />
        <div className="lk-card" key={p.element} data-kind={card.kind}>
          <span className="lk-win">
            <Img className="lk-place" src={`${src}-world.webp`} alt="" />
            <Img className="lk-em" src={`/rank/${card.rankKey}-rank.svg`} alt="" width={152} height={154} />
            <Img className="lk-el" src={`/settings/${p.element.toLowerCase()}.webp`} alt="" width={720} height={720} />
          </span>
          <Img className="lk-frame" src={`${src}-front.webp`} alt="" width={1056} height={1584} />
          <span className="lk-cname">
            <small>
              {card.rank} {card.roman} · {p.element}
            </small>
            <b style={tag.length > 7 ? { fontSize: `${Math.max(6.4, 100 / tag.length)}cqw` } : undefined}>{tag}</b>
          </span>
          <span className="lk-gems">
            {[1, 2, 3, 4, 5].map((n) => (n <= card.tier ? <Img key={n} src={`${src}-gem.webp`} alt="" style={{ "--i": n - 1 } as CSSProperties} /> : null))}
          </span>
          <span className="lk-cells num">
            {[
              [fmt(card.xp), "XP"],
              [card.overall ?? "–", "Overall"],
              [fmt(card.zp), "ZP"],
            ].map(([v, k]) => (
              <span key={k}>
                <b>{v}</b>
                <small>{k}</small>
              </span>
            ))}
          </span>
        </div>
      </div>
      <div className="lk-who">
        <h2 id="lk-me-h" style={{ "--n": Math.max(6, tag.length) } as CSSProperties}>
          {tag}
        </h2>
        <p className="lk-rank">
          <b>{card.rank}</b>
          <span className="num">{card.playerId}</span>
        </p>
        <p className="lk-sub">
          {[p.college.trim(), p.year, p.skills.map((s) => SKILLS[s].short).join(" and ")].filter(Boolean).join(" · ")}
        </p>
        <ul className="lk-seen">
          <li data-on={p.publicCard ? "" : undefined}>
            <Icon name={p.publicCard ? "eye" : "lock"} size="sm" />
            {p.publicCard ? "Anyone with your link sees this card" : "Only you see this card"}
          </li>
          <li data-on={p.boards || p.women ? "" : undefined}>
            <Icon name={p.boards || p.women ? "board" : "lock"} size="sm" />
            {p.boards ? (p.women ? "On the leaderboards and the women's board" : "On the leaderboards") : p.women ? "On the women's board only" : "Not on any leaderboard"}
          </li>
        </ul>
      </div>
    </section>
  );
}
