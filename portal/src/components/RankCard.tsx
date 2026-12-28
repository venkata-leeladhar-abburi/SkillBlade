import { Img } from "@/components/Img";
import type { CSSProperties } from "react";
import { MISSIONS, scoreParts, tribe } from "@/lib/data";
import { SB_W100, SKILLS, tierOf } from "@/lib/rank";
import { RANK_ART } from "@/lib/rank-art";
import type { Player } from "@/lib/types";
import { SegBar } from "./Meters";
import { CountUp } from "./Motion";
import { TiltCard } from "./TiltCard";
import { Icon } from "./ui";

const ROW_LABEL: Record<string, string> = { ia: "Architecture" };

/** The collectible Rank Card: gold-framed, arch portrait, rank medal, name ribbon, numbers and judged performance. */
export function RankCard({ p }: { p: Player }) {
  const t = tierOf(p);
  const judged = MISSIONS.filter((m) => m.status === "done" && m.score);
  const rows = SB_W100.map((c) => {
    const avg = judged.length ? judged.reduce((s, m) => s + (scoreParts(m.id, m.score ?? 0)[c.key] ?? 0), 0) / judged.length : 0;
    return { key: c.key, label: ROW_LABEL[c.key] ?? c.label, pts: Math.round(avg), max: c.weight };
  });
  const total = judged.length ? Math.round(judged.reduce((s, m) => s + (m.score ?? 0), 0) / judged.length) : 0;
  const tr = p.tribe ? tribe(p.tribe) : null;

  return (
    <TiltCard className="tcard on-dark" label={`Rank Card for ${p.tag}`}>
      <span className="tc-holo" aria-hidden="true" />
      <span className="tc-line" aria-hidden="true" />
      <span className="glint tc-seal">
        <Img src="/brand/skillblade-z.webp" alt="Skillblade" width={76} height={58} />
      </span>
      <div className="tc-top">
        <span className="k">Rank card</span>
        <span className="num">{p.playerId}</span>
      </div>

      <div className="tc-por">
        <div className="tc-archfr">
          <div className="tc-arch">
            <Img src={RANK_ART[t.rank.key]} alt="" width={420} height={600} />
          </div>
        </div>
        <span className="tc-medal">
          <Img src="/orn/hex-medal-dark.svg" alt="" width={200} height={224} />
          <Img className="rk" src={`/rank/${t.rank.key}-${t.tier}.svg`} alt={`${t.rank.name} ${t.roman} emblem`} width={200} height={200} />
        </span>
        <span className="tc-tag">{tr ? tr.name : `Since ${p.since}`}</span>
      </div>

      <div className="tc-ribbon">
        <small>
          {t.rank.name} {t.roman}
          {p.element ? ` · ${p.element}` : ""}
        </small>
        <b>{p.tag}</b>
      </div>

      <dl className="tc-stats num">
        <div>
          <dt>XP</dt>
          <dd className="xp">
            <CountUp value={p.xp} ms={1100} delay={500} />
          </dd>
        </div>
        <div>
          <dt>ZP</dt>
          <dd className="zp">
            <CountUp value={p.zp} ms={1100} delay={600} />
          </dd>
        </div>
        <div>
          <dt>Global</dt>
          <dd>#{p.globalXp}</dd>
        </div>
      </dl>

      {judged.length ? (
        <>
          <div className="tc-mh">
            <span>
              Performance · SB-W100
              <i>
                Average of {judged.length} judged mission{judged.length === 1 ? "" : "s"}
              </i>
            </span>
            <b className="num">
              {total}
              <small> / 100</small>
            </b>
          </div>
          <ul className="tc-matrix num">
            {rows.map((r, i) => (
              <li key={r.key} style={{ "--i": i } as CSSProperties}>
                <span>{r.label}</span>
                <SegBar v={r.pts / r.max} i={i} label={`${r.label}: ${r.pts} of ${r.max}`} />
                <em aria-hidden="true">
                  {r.pts}
                  <small>/{r.max}</small>
                </em>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="tc-sub">Performance shows after your first judged mission</p>
      )}

      <div className="tc-foot">
        <div className="tags">
          {p.skills.map((s) => (
            <span key={s} className="chip">
              {SKILLS[s].short}
            </span>
          ))}
          {judged.length ? (
            <span className="chip green">
              <Icon name="check" size="sm" />
              Evaluated
            </span>
          ) : null}
        </div>
        <span className="qr" title="A verification QR is printed only once the record can be checked">
          QR<span className="sr"> code, added once the record can be checked</span>
        </span>
      </div>
    </TiltCard>
  );
}
