"use client";

import { Img } from "@/components/Img";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { LEGS, STOPS } from "@/lib/ascent-path";
import { OPENS, type CardData } from "@/lib/performance";
import { RANKS, fmt } from "@/lib/rank";
import { Button, Icon, cx } from "../ui";
import { MapAir } from "./MapAir";
import { REALMS, Realms, fetchWorld } from "./Realms";

const VW = 2400;
const VH = 1150;

/** Where someone stands on the mountain: each leg of the path is one rank. */
function stand(track: number) {
  const t = Math.min(2.9999, track * 3);
  const leg = Math.floor(t);
  const pts = LEGS[leg];
  const len = pts.slice(1).map((p, i) => Math.hypot((p[0] - pts[i][0]) * VW, (p[1] - pts[i][1]) * VH));
  let left = len.reduce((a, b) => a + b, 0) * (t - leg);
  const walked = [...LEGS.slice(0, leg).flat()];
  for (let i = 0; i < len.length; i++) {
    walked.push(pts[i]);
    if (left <= len[i]) {
      const k = left / (len[i] || 1);
      const at = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
      return { at, walked: [...walked, at] };
    }
    left -= len[i];
  }
  return { at: pts[pts.length - 1], walked };
}
const toPath = (p: number[][]) => p.map(([x, y], i) => `${i ? "L" : "M"}${(x * VW).toFixed(0)} ${(y * VH).toFixed(0)}`).join("");

/** The Ascent: one mountain, four worlds. Choose a rank and the camera goes in. */
export function Ascent({ d, missions, sRank }: { d: CardData; missions: number; sRank: number }) {
  const mine = RANKS.findIndex((r) => r.name === d.rank);
  const map = useRef<HTMLDivElement>(null);
  const [inside, setInside] = useState(-1);
  const { at, walked } = stand(d.track);

  useEffect(() => {
    const el = map.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = at[0] * el.scrollWidth - el.clientWidth * 0.4;
  }, [d.track, d.id]);
  // the player's own world comes down quietly once the map is on screen
  useEffect(() => {
    const el = map.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        fetchWorld(mine);
      },
      { rootMargin: "120px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [mine]);

  return (
    <section className="rk-asc" aria-labelledby="asc-h">
      <div className="rk-asc-h">
        <h2 id="asc-h">Four worlds, one climb</h2>
        <Button variant="main" onPointerEnter={() => fetchWorld(mine)} onClick={() => setInside(mine)}>
          Step into {REALMS[mine].place}
          <Icon name="arrow" size="sm" />
        </Button>
      </div>
      <div className="rk-map" ref={map}>
        <div className={cx("rk-map-in", inside >= 0 && "dive")} style={inside >= 0 ? ({ "--ox": `${STOPS[inside][0] * 100}%`, "--oy": `${STOPS[inside][1] * 100 - 5}%` } as CSSProperties) : undefined}>
          <Img className="rk-mt" src="/ascent/mountain.webp" alt="" width={VW} height={VH} loading="lazy" />
          <MapAir paused={inside >= 0} />
          <svg viewBox={`0 0 ${VW} ${VH}`} aria-hidden="true" key={d.id}>
            <path className="glow" d={toPath(walked)} pathLength={1} />
            <path className="gone" d={toPath(walked)} pathLength={1} />
          </svg>
          {STOPS.map((s, i) => (
            <button key={OPENS[i].key} type="button" className={cx("rk-stop", `s${i}`, OPENS[i].key, i === mine && "mine")} style={{ left: `${s[0] * 100}%`, top: `${s[1] * 100}%` }} onPointerEnter={() => fetchWorld(i)} onFocus={() => fetchWorld(i)} onClick={() => setInside(i)} aria-label={`Step into ${REALMS[i].place}, ${OPENS[i].name}`}>
              <Img src={`/rank/${OPENS[i].key}-rank.svg`} alt="" width={44} height={44} />
              <span>
                <b>{OPENS[i].name}</b>
                <small className="num">{i < mine ? "Reached" : i === mine ? "Your rank" : `${fmt(Math.max(0, RANKS[i].minXp - d.xp))} XP away`}</small>
              </span>
              <i className="go" aria-hidden="true">
                <Icon name="arrow" size="sm" />
              </i>
            </button>
          ))}
          <span className="rk-me" style={{ left: `${at[0] * 100}%`, top: `${at[1] * 100}%` }}>
            <Img src={`/ascent/${d.kind}-portrait.webp`} alt="" width={960} height={1200} />
            <b>{d.tag}</b>
          </span>
        </div>
      </div>
      {inside >= 0 ? (
        <Realms
          start={inside}
          mine={mine}
          d={d}
          missions={missions}
          sRank={sRank}
          onClose={() => setInside(-1)}
        />
      ) : null}
    </section>
  );
}
