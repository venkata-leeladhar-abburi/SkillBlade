import { Img } from "@/components/Img";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ME } from "@/lib/data";
import { ROAD, art, roadPath, starsFor, type RoadNode } from "@/lib/game";
import { fmt, nextRank } from "@/lib/rank";
import { RoadScroll } from "./RoadScroll";
import { Avatar, Groove, Icon, avatarTone, cx } from "./ui";

function Tile({ node }: { node: RoadNode }) {
  const { kind, state } = node;
  if (kind === "gate" || kind === "chest") return <Img className="tile" src={art(state === "locked" && kind === "gate" ? "tile-locked" : "tile-gold")} alt="" width={160} height={160} />;
  if (state === "done" || state === "judging") return <Img className="tile" src={art("tile-done")} alt="" width={160} height={160} />;
  if (state === "now") return <Img className="tile" src={art("tile-next")} alt="" width={160} height={160} />;
  return (
    <>
      <Img className="tile th-light" src={art("tile-locked")} alt="" width={160} height={160} />
      <Img className="tile th-dark" src={art("tile-night")} alt="" width={160} height={160} />
    </>
  );
}

function caption(node: RoadNode) {
  if (node.mission) {
    const m = node.mission;
    const sub =
      node.state === "done" ? `Score ${m.score}` : node.state === "judging" ? "Being judged" : node.state === "now" ? "In progress" : `+${m.xp} XP`;
    return { title: m.title, sub };
  }
  return { title: node.label ?? "", sub: node.sub ?? "" };
}

function NodeView({ node }: { node: RoadNode }) {
  const { title, sub } = caption(node);
  const style = { "--x": node.x, "--y": node.y } as CSSProperties;
  const href = node.mission ? (node.state === "now" ? `/missions/${node.mission.id}/play` : `/missions/${node.mission.id}`) : "/missions";
  const label = `${title}. ${sub}.`;
  return (
    <Link href={href} className={cx("node", node.kind, node.state === "open" || node.state === "locked" ? "locked" : undefined, node.state === "now" && "now")} style={style} aria-label={label}>
      <Tile node={node} />
      {node.kind === "gate" && node.gate ? <Img className="emb" src={`/rank/${node.gate.rank}-rank.svg`} alt="" width={72} height={72} /> : null}
      {node.kind === "chest" ? <Img className="prop" src={art("chest")} alt="" width={96} height={96} /> : null}
      {node.kind === "mystery" ? <Img className="prop" src={art("mystery")} alt="" width={96} height={96} /> : null}
      {node.state === "judging" ? <Img className="prop !w-[46%]" src={art("timer")} alt="" width={64} height={64} /> : null}
      {node.state === "done" && node.mission ? (
        <span className="stars" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <Img key={i} src={art(i < starsFor(node.mission!.score) ? "star" : "star-empty")} alt="" width={36} height={36} />
          ))}
        </span>
      ) : null}
      {node.state === "now" ? (
        <span className="pin" aria-hidden="true">
          <Avatar tag={ME.tag} tone={avatarTone(ME)} size={46} />
        </span>
      ) : null}
      <span className="cap" aria-hidden="true">
        <b>
          {node.mission ? <i className={cx("rk", node.mission.rank)}>{node.mission.rank}</i> : null}
          {title}
        </b>
        <span>{sub}</span>
      </span>
    </Link>
  );
}

/** The Arena Road: missions as a map, rank gates as checkpoints, chests between them. */
export function Road() {
  const path = roadPath(ROAD);
  const nowAt = ROAD.findIndex((n) => n.state === "now");
  const donePath = roadPath(ROAD.slice(0, nowAt + 1));
  const nx = nextRank(ME);
  const current = ROAD[nowAt]?.mission;
  const gate = ROAD.at(-1)?.gate;
  const from = 100;
  const to = gate?.xp ?? 500;

  return (
    <section className="road" aria-labelledby="road-h">
      <div className="road-hud">
        <div className="cc !gap-3 !p-4 sm:w-[340px]">
          <div>
            <span className="lab">Your Arena Road</span>
            <h2 id="road-h" className="h-sec mt-1">
              Road to {gate?.name ?? "the next rank"}
            </h2>
          </div>
          <div>
            <div className="g-lab">
              <span>
                <b className="num">{fmt(ME.xp)}</b> of {fmt(to)} XP
              </span>
              {nx ? (
                <span>
                  {nx.xpLeft ? `${fmt(nx.xpLeft)} XP` : null}
                  {nx.xpLeft && nx.missionsLeft ? " · " : null}
                  {nx.missionsLeft ? `${nx.missionsLeft} mission${nx.missionsLeft > 1 ? "s" : ""}` : null} to go
                </span>
              ) : null}
            </div>
            <Groove p={(ME.xp - from) / (to - from)} label={`XP towards ${gate?.name}`} />
          </div>
        </div>

        {current ? (
          <div className="cc !gap-3 !p-4 sm:w-[300px]">
            <div className="flex items-center gap-3">
              <Img src={art("tile-next")} alt="" width={52} height={52} className="art -my-1" />
              <div className="min-w-0">
                <span className="lab !text-[var(--green-ink)]">Up next · you are here</span>
                <p className="h-card truncate">{current.title}</p>
              </div>
            </div>
            <div className="g-lab !mb-0">
              <span>38 min left of 60</span>
              <b>Stage 2 of 3</b>
            </div>
            <Link href={`/missions/${current.id}/play`} className="btn btn-block">
              Continue
              <Icon name="arrow" size="sm" />
            </Link>
          </div>
        ) : null}
      </div>

      <RoadScroll>
        <div className="road-inner">
          <svg className="road-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path className="bed" d={path} vectorEffect="non-scaling-stroke" transform="translate(0 1.4)" />
            <path className="top" d={path} vectorEffect="non-scaling-stroke" />
            <path className="done" d={donePath} vectorEffect="non-scaling-stroke" />
            <path className="dash" d={path} vectorEffect="non-scaling-stroke" />
          </svg>
          <ol className="contents">
            {ROAD.map((n) => (
              <li key={n.id} className="contents">
                <NodeView node={n} />
              </li>
            ))}
          </ol>
        </div>
      </RoadScroll>

      <div className="road-legend" aria-label="How the road works">
        <span className="chip">
          <Img src={art("star")} alt="" width={18} height={18} /> Stars come from your judged score
        </span>
        <span className="chip proposed">Proposed</span>
      </div>
    </section>
  );
}
