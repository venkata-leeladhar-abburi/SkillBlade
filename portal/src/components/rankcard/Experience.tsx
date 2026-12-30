"use client";

import { Img } from "@/components/Img";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CARD_UPDATE, PLACE, type CardData, type CardKind } from "@/lib/performance";
import { fmt } from "@/lib/rank";
import { CountUp } from "../Motion";
import { Icon, SampleTag, cx } from "../ui";
import { Air } from "./Air";
import { Ascent } from "./Ascent";
import { LuxCard } from "./LuxCard";
import { Dna, Plate, Record, SkillBars, Timeline } from "./Performance";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
const SEEN = "sb-card-seen";
const KINDS: CardKind[] = ["blader", "rider", "elite"];
const NAME: Record<CardKind, string> = { blader: "Blader", rider: "Blade Rider", elite: "Elite" };
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Entry {
  d: CardData;
  missions: number;
  sRank: number;
}

/**
 * The Rank Card page. One stage, three places: the forge, the cloud gate and the crown court.
 * When something changed since the last visit the card waits face down, and one tap turns it over.
 */
export function Experience({ cards, children }: { cards: Entry[]; children: ReactNode }) {
  const [at, setAt] = useState(0);
  const [turns, setTurns] = useState(0);
  const [phase, setPhase] = useState<"boot" | "sealed" | "opening" | "open">("boot");
  const [news, setNews] = useState(false);
  const [run, setRun] = useState(0);
  const timers = useRef<number[]>([]);
  const later = useCallback((f: () => void, ms: number) => void timers.current.push(window.setTimeout(f, ms)), []);
  const { d, missions, sRank } = cards[at];
  const nx = d.next;

  useIso(() => {
    let seen: string | null = CARD_UPDATE.id;
    try {
      seen = localStorage.getItem(SEEN);
    } catch {}
    if (seen !== CARD_UPDATE.id) {
      setTurns(1);
      setPhase("sealed");
    } else setPhase("open");
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);

  function reveal() {
    if (phase !== "sealed") return;
    try {
      localStorage.setItem(SEEN, CARD_UPDATE.id);
    } catch {}
    setRun((n) => n + 1);
    setPhase("opening");
    setTurns((n) => n + (still() ? 1 : 3));
    later(() => setNews(true), still() ? 0 : 1700);
    later(() => setPhase("open"), still() ? 0 : 2600);
    later(() => setNews(false), 7900);
  }
  function seal() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setNews(false);
    setAt(0);
    setTurns((n) => (n % 2 ? n : n + 1));
    setPhase("sealed");
  }
  function go(i: number) {
    if (i === at) return;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setNews(false);
    setPhase("open");
    if (still()) {
      setTurns(0);
      setAt(i);
      return;
    }
    // the card spins once; the new one arrives while its back is showing
    setTurns((n) => n + (n % 2 ? 1 : 2));
    later(() => setAt(i), turns % 2 ? 0 : 420);
  }

  const mine = at === 0;
  const sealed = phase === "sealed";
  const need = nx ? [nx.xp ? `${fmt(nx.xp)} XP` : "", nx.missions ? `${nx.missions} mission${nx.missions === 1 ? "" : "s"}` : "", nx.sRank ? `${nx.sRank} S-rank project` : ""].filter(Boolean).join(" and ") : "";

  return (
    <div className="rkc" data-kind={d.kind} data-phase={phase}>
      <section className="rk-stage" aria-label={`${d.tag}'s Rank Card, ${PLACE[d.kind]}`}>
        <div className="rk-world" aria-hidden="true">
          {KINDS.map((k) => (
            <Img key={k} className={cx(k, k === d.kind && "on")} src={`/ascent/${k}-world.webp`} alt="" width={2000} height={1500} loading={k === "blader" ? "eager" : "lazy"} />
          ))}
          <i />
        </div>
        <Air kind={d.kind} />

        <header className="rk-top">
          <div>
            <Link href="/profile" className="rk-prof">
              <Icon name="left" size="sm" />
              Profile
            </Link>
            <h1>Rank Card</h1>
          </div>
          <div className="rk-pick" role="group" aria-label="Preview a card type">
            {cards.map((c, i) => (
              <button key={c.d.id} type="button" aria-pressed={i === at} onClick={() => go(i)}>
                {NAME[c.d.kind]}
              </button>
            ))}
          </div>
        </header>

        <div className="rk-hold">
          <LuxCard d={d} turns={turns} drop={run && mine && CARD_UPDATE.fromTier < d.tier ? d.tier : undefined} from={run && mine ? CARD_UPDATE.fromXp : undefined} count={`${d.id}-${run}`} flash={phase === "opening"}>
            {sealed ? (
              <button type="button" className="rk-seal" onClick={reveal}>
                <b>Your card changed</b>
                <span>Tap to turn it over</span>
              </button>
            ) : null}
            <ul className={cx("rk-news", news && "on")} role="status">
              {news ? CARD_UPDATE.lines.map((l, i) => <li key={l} style={{ "--i": i } as CSSProperties}>{l}</li>) : null}
            </ul>
          </LuxCard>
          <div className="rk-tools">
            <button type="button" onClick={() => (sealed ? reveal() : setTurns((n) => n + 1))}>
              <Icon name="replay" size="sm" />
              Turn card
            </button>
            {mine && !sealed ? (
              <button type="button" onClick={seal}>
                <Icon name="bolt" size="sm" />
                Replay reveal
              </button>
            ) : null}
            <Link href="/profile/rank-card/classic">Classic card</Link>
          </div>
        </div>

        <div className="rk-side">
          <div className="rk-figs" key={d.id}>
            <p>
              <span>Global rank</span>
              <b className="num">#{d.global}</b>
            </p>
            <p className="r">
              <span>Overall rating</span>
              <b>
                <CountUp value={d.overall ?? 0} ms={1200} delay={300} />
              </b>
              <em>{d.word}</em>
            </p>
          </div>

          <div className="rk-climb">
            <p>
              <b>{nx ? `${need} to ${nx.name}` : "Top rank reached"}</b>
              <span className="num">{fmt(d.xp)} XP</span>
            </p>
            <i role="progressbar" aria-label={nx ? `Progress to ${nx.name}` : "Top rank reached"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((nx?.done ?? 1) * 100)} style={{ "--v": nx?.done ?? 1 } as CSSProperties} key={d.id} />
          </div>

          <div className="rk-plates">
            <Plate title="Performance DNA" className="dna">
              <Dna d={d} />
            </Plate>
            <Plate title="Skill DNA" className="skills">
              <SkillBars d={d} />
            </Plate>
            <Plate title="Performance timeline" className="time">
              <Timeline d={d} />
            </Plate>
            <Plate title="Battle record" className="record">
              <Record d={d} />
            </Plate>
          </div>
          {mine ? null : (
            <p className="rk-sample">
              <SampleTag /> {d.tag}&apos;s card, to preview {NAME[d.kind]}
            </p>
          )}
        </div>
      </section>

      <Ascent d={d} missions={missions} sRank={sRank} />
      {children}
    </div>
  );
}
