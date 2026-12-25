import type { CSSProperties } from "react";
import { RANK_STOPS, ROMAN, ZP_DRAW, ZP_LOSS, ZP_START, ZP_WIN, fmt, nextRank, tierOf, trackPos, zpDialPos } from "@/lib/rank";
import type { Player } from "@/lib/types";
import { CountUp } from "./Motion";
import { Icon, cx } from "./ui";

/* The XP fill grows with an expo ease-out; stops light up the moment the fill front reaches them. */
const FILL_DELAY = 0.25;
const FILL_TIME = 1.2;
const reach = (x: number, time = FILL_TIME) => FILL_DELAY + time * (x >= 1 ? 1 : Math.min(1, -Math.log2(1 - Math.max(0, x)) / 10));
const vars = (o: Record<string, string | number>) => o as CSSProperties;

/** XP meter: striped green fill on a slanted trough, diamond stops for each rank, the value tag and tier badges. */
export function XpMeter({ p, tiers = true }: { p: Player; tiers?: boolean }) {
  const t = tierOf(p);
  const nx = nextRank(p);
  const v = trackPos(p.xp);
  return (
    <div className="xpm" style={vars({ "--v": v, "--tag": `${reach(1)}s` })}>
      <div className="xpm-top">
        <p className="xpm-now">
          <b>
            <CountUp value={p.xp} ms={FILL_TIME * 1000} delay={FILL_DELAY * 1000} />
          </b>
          <span>
            XP · {t.rank.name} {t.roman}
          </span>
        </p>
        <p className="lab">{nx ? `${fmt(nx.xpLeft)} to ${nx.rank.name.replace(" Blader", "")}` : "Top rank"}</p>
      </div>
      <div className="xpm-bar">
        <div
          className="xpm-track"
          role="progressbar"
          aria-label="XP towards Elite Blader"
          aria-valuemin={0}
          aria-valuemax={1000}
          aria-valuenow={Math.min(p.xp, 1000)}
          aria-valuetext={`${fmt(p.xp)} XP, ${t.rank.name} ${t.roman}`}
        >
          <i className="xpm-fill" />
        </div>
        {v > 0.16 && v < 0.97 ? (
          <em className="xpm-val num" aria-hidden="true">
            {fmt(p.xp)}
          </em>
        ) : null}
        {RANK_STOPS.map((s) => {
          const on = p.xp >= s.xp;
          return (
            <span key={s.xp} className={cx("xpm-stop", on && "on")} style={vars({ "--p": s.at, "--d": `${on ? reach(v ? s.at / v : 0) : 0}s` })} aria-hidden="true">
              <s />
              <small>
                {s.label}
                <b className="num">{fmt(s.xp)}</b>
              </small>
            </span>
          );
        })}
      </div>
      {tiers ? <TierRow p={p} /> : null}
    </div>
  );
}

/** Tier badges I–V inside the current rank. */
export function TierRow({ p }: { p: Player }) {
  const t = tierOf(p);
  return (
    <div className="xpm-tiers" role="img" aria-label={`Tier ${t.roman} of V in ${t.rank.name}. ${t.rule}.${t.nextAt ? ` Next tier at ${fmt(t.nextAt)} XP.` : ""}`}>
      <span className="lab">Tier</span>
      <span className="thx-row" aria-hidden="true">
        {ROMAN.map((n, i) => (
          <span key={n} className={cx("thx", i + 1 < t.tier && "done", i + 1 === t.tier && "now")} style={vars({ "--i": i })}>
            <i>{n}</i>
          </span>
        ))}
      </span>
      <span className="xpm-note" aria-hidden="true">
        {t.rule}
        {t.nextAt ? ` · next at ${fmt(t.nextAt)}` : ""}
      </span>
    </div>
  );
}

/** Compact XP bar (sidebar): the current rank split into its five tiers, with a glowing gold knob. */
export function XpBar({ p }: { p: Player }) {
  const t = tierOf(p);
  const nx = nextRank(p);
  const f = nx ? Math.min(1, (p.xp - t.rank.minXp) / (nx.rank.minXp - t.rank.minXp)) : 1;
  return (
    <span
      className="xpb"
      role="progressbar"
      aria-label={nx ? `XP towards ${nx.rank.name}` : "Top rank reached"}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(f * 100)}
      style={vars({ "--f": f })}
    >
      <i />
      <s />
    </span>
  );
}

/* ZP dial: a 270° gauge, centre (120,120), radius 100, from 135° clockwise. */
const A0 = 135;
const SWEEP = 270;
const C = 120;
const R = 100;
const DIAL_TIME = 1.3;
const at = (deg: number, r: number) => [C + r * Math.cos((deg * Math.PI) / 180), C + r * Math.sin((deg * Math.PI) / 180)];
const arc = (r: number, d0: number, d1: number) => {
  const [x0, y0] = at(d0, r);
  const [x1, y1] = at(d1, r);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${d1 - d0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
};

/** ZP rating dial with lit ticks and a gold gem pointer. */
export function ZpDial({ p, size = "full" }: { p: Player; size?: "full" | "mini" }) {
  const v = zpDialPos(p.zp);
  const av = A0 + SWEEP * v;
  const sv = zpDialPos(ZP_START);
  const id = `zpd-${p.id}-${size}`;
  const up = p.zpDelta >= 0;
  return (
    <figure className={cx("zpd m-0", size)} style={vars({ "--a": `${av}deg`, "--a0": `${A0}deg` })}>
      <svg viewBox="-10 -10 260 236" role="img" aria-label={`${fmt(p.zp)} ZP. Last rated match ${up ? "+" : "−"}${Math.abs(p.zpDelta)}. Every player starts at ${fmt(ZP_START)}.`}>
        <defs>
          <linearGradient id={`${id}-v`} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#056221" />
            <stop offset=".6" stopColor="#259F3C" />
            <stop offset="1" stopColor="#E7CA56" />
          </linearGradient>
          <radialGradient id={`${id}-g`}>
            <stop offset="0" stopColor="#FFF6C8" stopOpacity=".9" />
            <stop offset=".4" stopColor="#E7CA56" stopOpacity=".35" />
            <stop offset="1" stopColor="#E7CA56" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path className="zpd-base" d={arc(R, A0, A0 + SWEEP)} />
        <path className="zpd-arc" d={arc(R, A0, A0 + SWEEP)} stroke={`url(#${id}-v)`} pathLength={100} style={vars({ strokeDashoffset: 100 - v * 100 })} />
        {Array.from({ length: 41 }, (_, i) => {
          const f = i / 40;
          const big = i % 5 === 0;
          const [x1, y1] = at(A0 + SWEEP * f, R + 13);
          const [x2, y2] = at(A0 + SWEEP * f, R + (big ? 24 : 18));
          const on = f <= v;
          return (
            <line
              key={i}
              className={cx("zpd-tick", big && "big", on && "on")}
              x1={x1.toFixed(2)}
              y1={y1.toFixed(2)}
              x2={x2.toFixed(2)}
              y2={y2.toFixed(2)}
              style={on ? vars({ animationDelay: `${reach(v ? f / v : 0, DIAL_TIME)}s` }) : undefined}
            />
          );
        })}
        {(() => {
          const [x1, y1] = at(A0 + SWEEP * sv, R - 9);
          const [x2, y2] = at(A0 + SWEEP * sv, R + 9);
          return <line className="zpd-start" x1={x1.toFixed(2)} y1={y1.toFixed(2)} x2={x2.toFixed(2)} y2={y2.toFixed(2)} />;
        })()}
        <g className="zpd-needle">
          <circle cx={C + R} cy={C} r="22" fill={`url(#${id}-g)`} />
          <polygon points={`${C + R - 13},${C} ${C + R},${C - 7.5} ${C + R + 13},${C} ${C + R},${C + 7.5}`} fill="#1A1104" />
          <polygon points={`${C + R - 11},${C} ${C + R},${C - 6} ${C + R - 1},${C - 0.6}`} fill="#FFF6CC" />
          <polygon points={`${C + R},${C - 6} ${C + R + 11},${C} ${C + R - 1},${C - 0.6}`} fill="#E7CA56" />
          <polygon points={`${C + R + 11},${C} ${C + R},${C + 6} ${C + R - 1},${C - 0.6}`} fill="#8A5E14" />
          <polygon points={`${C + R},${C + 6} ${C + R - 11},${C} ${C + R - 1},${C - 0.6}`} fill="#C9962C" />
        </g>
      </svg>
      <div className="zpd-read" aria-hidden="true">
        <b className="num">
          <CountUp value={p.zp} ms={DIAL_TIME * 1000} delay={FILL_DELAY * 1000} />
        </b>
        <span className={cx("dl", up ? "up" : "down")}>
          <Icon name={up ? "up" : "down"} size="sm" />
          {Math.abs(p.zpDelta)} last match
        </span>
      </div>
      <figcaption className="zpd-cap">Start · {fmt(ZP_START)}</figcaption>
    </figure>
  );
}

/** What a rated match is worth. */
export function ZpStakes() {
  return (
    <p className="zps">
      <span className="up">
        <Icon name="up" size="sm" />
        {ZP_WIN} ZP win
      </span>
      <span className="down">
        <Icon name="down" size="sm" />
        {Math.abs(ZP_LOSS)} ZP loss
      </span>
      <span>+{ZP_DRAW} ZP draw</span>
    </p>
  );
}

/** Ten-segment bar (Rank Card performance rows). */
export function SegBar({ v, label, i = 0 }: { v: number; label: string; i?: number }) {
  return <i className="seg10" role="img" aria-label={label} style={vars({ "--v": Math.min(1, Math.max(0, v)), "--i": i })} />;
}
