"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { College, Button, Icon, RankEmblem, cx } from "@/components/ui";
import type { Player } from "@/lib/types";
import { Score } from "../../Results";
import { Hall, type HallHandle } from "./Hall";

export interface Part {
  key: string;
  label: string;
  asks: string;
  max: number;
  a: number;
  b: number;
  /** what the judges said about this part */
  note: string;
}

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
const BEAT = 780;

/** The match, fought again: one strike for each judged part, both scores climb, then the crown lands. Press a part to see its strike. */
export function Replay({ id, a, b, you, won, by, zp, parts }: { id: string; a: Player; b: Player; you: boolean; won: "a" | "b"; by: number; zp: number; parts: Part[] }) {
  const all = parts.length;
  // the server sends the finished result; the replay starts from zero only where it can run
  const [done, setDone] = useState(all);
  const [run, setRun] = useState(false);
  const [sel, setSel] = useState(() => parts.reduce((m, p, i) => (Math.abs(p.a - p.b) > Math.abs(parts[m].a - parts[m].b) ? i : m), 0));
  const [pop, setPop] = useState<{ n: number; who: "a" | "b" | "" }>({ n: 0, who: "" });
  const best = useRef(sel);
  const hall = useRef<HallHandle>(null);
  const timer = useRef(0);
  const turn = useRef(0);
  const armed = useRef(false);

  const lead = useCallback((i: number) => Math.sign(parts[i].b - parts[i].a), [parts]);
  const land = useCallback((i: number) => setPop((p) => ({ n: p.n + 1, who: lead(i) < 0 ? "a" : lead(i) > 0 ? "b" : "" })), [lead]);
  const finish = useCallback(() => {
    turn.current++;
    clearTimeout(timer.current);
    armed.current = false;
    setRun(false);
    setDone(all);
    setSel(best.current);
  }, [all]);
  const play = useCallback(() => {
    const mine = ++turn.current;
    clearTimeout(timer.current);
    armed.current = false;
    setRun(true);
    setDone(0);
    let i = 0;
    const next = () => {
      if (turn.current !== mine) return;
      if (i === all) {
        timer.current = window.setTimeout(() => turn.current === mine && finish(), 350);
        return;
      }
      const at = i++;
      setSel(at);
      hall.current?.strike(lead(at), () => {
        if (turn.current !== mine) return;
        setDone(at + 1);
        land(at);
        timer.current = window.setTimeout(next, BEAT - 350);
      });
    };
    timer.current = window.setTimeout(next, 450);
  }, [all, finish, land, lead]);

  useIso(() => {
    let seen = false;
    try {
      seen = !!sessionStorage.getItem(`sb-match-${id}`);
      sessionStorage.setItem(`sb-match-${id}`, "1");
    } catch {}
    if (seen || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    armed.current = true;
    setRun(true);
    setDone(0);
    timer.current = window.setTimeout(() => armed.current && play(), 3500); // slow network: do not wait for the swords
    return () => {
      turn.current++;
      clearTimeout(timer.current);
    };
  }, [id, play]);

  const sum = (k: "a" | "b") => parts.slice(0, done).reduce((s, p) => s + p[k], 0);
  const pick = (i: number) => {
    if (run) finish();
    setSel(i);
    hall.current?.strike(lead(i), () => land(i));
  };
  const s = parts[sel];
  const nameA = you ? "You" : a.tag;
  const winner = won === "a" ? nameA : b.tag;
  const gap = Math.abs(s.a - s.b);
  const side = (p: Player, k: "a" | "b") => (
    <div className={cx("dz-side", k)}>
      <b>{p.tag}</b>
      <College name={p.college} />
      <span>
        <RankEmblem player={p} size={36} />
        {you ? (
          <i className="zp">
            {won === k ? "+" : "−"}
            {zp} ZP
          </i>
        ) : null}
      </span>
    </div>
  );

  return (
    <section className={cx("dz", run && "run")} aria-labelledby="dz-h">
      <Hall ref={hall} a={a} b={b} crown={run ? null : won} onLive={() => armed.current && play()}>
        {(["a", "b"] as const).map((k) => (
          <div key={k} className={cx("dz-score", k)} aria-hidden="true">
            <div key={pop.who === k ? pop.n : 0} className={pop.who === k ? "pop" : undefined}>
              <Score n={sum(k)} who={k === "a" ? "you" : "rival"} />
            </div>
          </div>
        ))}
      </Hall>

      <div className="dz-names">
        {side(a, "a")}
        <div className="dz-mid">
          <h2 id="dz-h">
            <span className={run ? "sr" : cx("dz-won", won)}>
              {winner} won <em>by {by}</em>
              <span className="sr">
                , {sum("a")} to {sum("b")}
              </span>
            </span>
            {run ? (
              <span className="dz-now" aria-hidden="true" key={sel}>
                {s.label}
              </span>
            ) : null}
          </h2>
          <Button variant="ghost" small onClick={run ? finish : play}>
            {run ? "Skip to the result" : "Watch it again"}
          </Button>
        </div>
        {side(b, "b")}
      </div>

      <div className="dz-parts">
        <ol className="dz-rows">
          {parts.map((p, i) => (
            <li key={p.key}>
              <button type="button" aria-pressed={i === sel} onClick={() => pick(i)} data-hit={i < done || undefined} aria-label={`${p.label}. ${nameA} ${p.a}, ${b.tag} ${p.b}, out of ${p.max}`}>
                <b className={cx(p.a >= p.b && "top")}>{p.a}</b>
                <i className="dz-bar a" style={{ "--n": p.a, "--m": p.max } as CSSProperties} />
                <span>{p.label}</span>
                <i className="dz-bar b" style={{ "--n": p.b, "--m": p.max } as CSSProperties} />
                <b className={cx(p.b >= p.a && "top")}>{p.b}</b>
              </button>
            </li>
          ))}
        </ol>
        <div className="dz-note" aria-live={run ? "off" : "polite"}>
          <div key={sel}>
            <h3>{s.label}</h3>
            <p className="dz-gap">
              {gap === 0 ? "Even" : `${s.a > s.b ? nameA : b.tag} led by ${gap}`} <span>of {s.max} points</span>
            </p>
            <p className="dz-asks">{s.asks}</p>
            <p className="dz-said">
              <Icon name="verify" size="sm" />
              <span>{s.note}</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
