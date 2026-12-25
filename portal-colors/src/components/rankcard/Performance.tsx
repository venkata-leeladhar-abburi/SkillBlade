"use client";

import { useId, useState, type CSSProperties, type ReactNode } from "react";
import type { CardData } from "@/lib/performance";
import { Icon, cx } from "../ui";

export function Plate({ title, note, className, children }: { title: string; note?: ReactNode; className?: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className={cx("rk-plate", className)} aria-labelledby={id}>
      <div className="rk-plate-in">
        <header>
          <h2 id={id}>{title}</h2>
          {note ? <span>{note}</span> : null}
        </header>
        {children}
      </div>
    </section>
  );
}

const CX = 130;
const CY = 124;
const R = 80;
const LO = 40; // the web starts at 40 so real differences between strong scores can be seen
const pos = (i: number, n: number, r: number) => {
  const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
  return [CX + Math.cos(a) * r, CY + Math.sin(a) * r] as const;
};
const poly = (n: number, r: (i: number) => number) => Array.from({ length: n }, (_, i) => pos(i, n, r(i)).map((v) => v.toFixed(1)).join(",")).join(" ");

/** Performance DNA: the seven judged parts of SB-W100 as one shape. */
export function Dna({ d }: { d: CardData }) {
  const n = d.dna.length;
  if (!n) return <p className="rk-none">Shows after the first judged mission</p>;
  const rad = (v: number) => (R * Math.max(0, v - LO)) / (100 - LO);
  return (
    <svg className="rk-dna" viewBox="0 0 260 242" role="img" aria-label={`Performance DNA, out of 100: ${d.dna.map((x) => `${x.label} ${x.value}`).join(", ")}`}>
      {[0.25, 0.5, 0.75, 1].map((k) => (
        <polygon key={k} className={cx("web", k === 1 && "rim")} points={poly(n, () => R * k)} />
      ))}
      <g className="shape" key={d.id}>
        <polygon className="fill" points={poly(n, (i) => rad(d.dna[i].value))} />
        {[0.25, 0.5, 0.75].map((k) => (
          <polygon key={k} className="inweb" points={poly(n, (i) => rad(d.dna[i].value) * k)} />
        ))}
        {d.dna.map((x, i) => {
          const [a, b] = pos(i, n, rad(x.value));
          return (
            <g key={x.key}>
              <line className="inweb" x1={CX} y1={CY} x2={a} y2={b} />
              <circle className="dot" cx={a} cy={b} r="3.4" />
            </g>
          );
        })}
      </g>
      {d.dna.map((x, i) => {
        const [a, b] = pos(i, n, R + 11);
        const dx = a - CX;
        const anchor = Math.abs(dx) < 8 ? "middle" : dx > 0 ? "start" : "end";
        const top = i === 0;
        return (
          <g key={x.key} className="lb" textAnchor={anchor}>
            <text x={a} y={top ? b - 13 : b - 2}>
              {x.label}
            </text>
            <text className="v" x={a} y={top ? b + 5 : b + 15}>
              {x.value}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Skill DNA: thin bars. A skill without enough judged work is locked and says what opens it. */
export function SkillBars({ d }: { d: CardData }) {
  return (
    <ul className="rk-skills" key={d.id}>
      {d.skills.map((s, i) => (
        <li key={s.name} className={cx(s.value == null && "off")} style={{ "--v": (s.value ?? 0) / 100, "--i": i } as CSSProperties}>
          <span className="n">{s.name}</span>
          <b className="num">{s.value ?? <Icon name="lock" size="sm" />}</b>
          {s.value == null ? (
            <span className="how">{s.from}</span>
          ) : (
            <i role="img" aria-label={`${s.value} of 100, from ${s.from}`} title={`From ${s.from}`} />
          )}
        </li>
      ))}
    </ul>
  );
}

const W = 330;
const H = 126;

/** Performance timeline: the last judged builds, oldest first. Point at one to read what it was. */
export function Timeline({ d }: { d: CardData }) {
  const [on, setOn] = useState<number | null>(null);
  const g = useId();
  const n = d.builds.length;
  if (n < 2) return <p className="rk-none">Shows after two judged builds</p>;
  const lo = Math.floor((Math.min(...d.builds.map((b) => b.score)) - 8) / 10) * 10;
  const x = (i: number) => 22 + (i / (n - 1)) * (W - 44);
  const y = (v: number) => 100 - ((v - lo) / (100 - lo)) * 78;
  const line = d.builds.map((b, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(b.score).toFixed(1)}`).join("");
  const at = on ?? n - 1;
  const b = d.builds[at];
  return (
    <div className="rk-time" key={d.id} onPointerLeave={() => setOn(null)}>
      <div className="plot">
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <defs>
            <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--rk-mark)" stopOpacity=".42" />
              <stop offset="1" stopColor="var(--rk-mark)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <line className="base" x1="8" x2={W - 8} y1="104" y2="104" />
          <path className="area" d={`${line}L${x(n - 1)} 104L${x(0)} 104Z`} fill={`url(#${g})`} />
          <path className="line" d={line} pathLength={1} />
          {d.builds.map((q, i) => (
            <g key={i} className={cx("pt", i === at && "on")}>
              <line x1={x(i)} x2={x(i)} y1={y(q.score)} y2="104" />
              <circle cx={x(i)} cy={y(q.score)} r={i === at ? 5.5 : 4} />
              <text x={x(i)} y={y(q.score) - 11}>
                {q.score}
              </text>
              <text className="m" x={x(i)} y="121">
                {q.label}
              </text>
            </g>
          ))}
        </svg>
        {d.builds.map((q, i) => (
          <button key={i} type="button" style={{ left: `${(x(i) / W) * 100}%`, width: `${88 / n}%` }} aria-label={`${q.what}, ${q.score} of 100`} aria-pressed={i === at} onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} onClick={() => setOn(i)} />
        ))}
      </div>
      <p>
        <span>{b.what}</span>
        <b className="num">{b.score} of 100</b>
      </p>
    </div>
  );
}

export function Record({ d }: { d: CardData }) {
  return (
    <dl className="rk-record">
      {d.record.map((r) => (
        <div key={r.label}>
          <dt>{r.label}</dt>
          <dd>
            <b className="num">{r.value}</b>
            <span className="num">{r.note}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
