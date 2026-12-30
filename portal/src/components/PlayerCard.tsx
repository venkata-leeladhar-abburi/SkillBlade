import { Img } from "@/components/Img";
import { MATRIX, MISSIONS } from "@/lib/data";
import { art } from "@/lib/game";
import { fmt, rankOf } from "@/lib/rank";
import type { Player } from "@/lib/types";
import { Icon, cx } from "./ui";
import { zpText } from "@/lib/standings";

/** Collectible player card: frame colour by rank, emblem breaking out of the art panel, a name plate and stat rows. */
export function PlayerCard({ p, isMe }: { p: Player; isMe?: boolean }) {
  const r = rankOf(p);
  const best = MATRIX.filter((m) => m.state === "evaluated").toSorted((a, b) => b.value - a.value)[0];
  const signature = isMe ? MISSIONS.filter((m) => m.status === "done").toSorted((a, b) => (b.score ?? 0) - (a.score ?? 0))[0] : undefined;
  const cls = r.key === "challenger" ? "" : r.key;
  return (
    <article className={cx("tcard", cls)} aria-label={`${p.tag}'s player card`}>
      <div className="art-panel">
        <span className="tag-top">{r.name}</span>
        <Img className="side-art" src={art("blades")} alt="" width={120} height={120} style={{ left: "-6%", bottom: "4%" }} />
        <Img className="side-art" src={art("xp")} alt="" width={120} height={120} style={{ right: "-4%", top: "10%", width: "26%" }} />
        <Img className="burst" src={`/rank/${r.key}-rank.svg`} alt={`${r.name} emblem`} width={220} height={220} style={{ bottom: "8%", width: "58%" }} />
      </div>
      <div className="nameplate">
        <b>{p.tag}</b>
        <span className="num">{p.playerId}</span>
      </div>
      <dl>
        <div>
          <dt>XP · progress</dt>
          <dd className="num">{fmt(p.xp)}</dd>
        </div>
        <div>
          <dt>ZP · rating</dt>
          <dd className="num">{zpText(p)}</dd>
        </div>
        {best ? (
          <div>
            <dt>Strength</dt>
            <dd>
              <span className="pill">
                {best.name} {best.value}
              </span>
            </dd>
          </div>
        ) : null}
        {signature ? (
          <div>
            <dt>Signature build</dt>
            <dd className="!text-[16px]">{signature.title}</dd>
          </div>
        ) : null}
        <div>
          <dt>Duel record</dt>
          <dd className="num">
            {p.wins}–{p.losses}
          </dd>
        </div>
      </dl>
      <p className="flex items-center justify-center gap-1.5 text-[12px] font-semibold opacity-80">
        <Icon name="verify" size="sm" />
        Evaluated by Skillblade judges · since {p.since}
      </p>
    </article>
  );
}
