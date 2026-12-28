"use client";

import { Img } from "@/components/Img";
import { PREVIEW } from "@/lib/preview";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MissionArt } from "@/components/MissionArt";
import { MissionCardB } from "./MissionCardB";
import { Empty, Icon, TierTile, cx } from "@/components/ui";
import { MISSION_RANKS, SKILLS, timeLimit } from "@/lib/rank";
import type { Mission, MissionRank, Skill } from "@/lib/types";

type Filters = { rank: "all" | MissionRank; skill: "all" | Skill; status: "all" | "new" | "mine" };
const TIERS: MissionRank[] = ["C", "B", "A", "S"];
const NONE: Filters = { rank: "all", skill: "all", status: "all" };

export function MissionLibrary({ missions, activeId }: { missions: Mission[]; activeId?: string }) {
  const [f, setF] = useState<Filters>(NONE);
  const filtered = f.skill !== "all" || f.rank !== "all" || f.status !== "all";
  // The active mission already has the banner, so the full list leaves it out. Filters show every match.
  const list = missions
    .filter((m) => (f.skill === "all" || m.skill === f.skill) && (f.rank === "all" || m.rank === f.rank) && (f.status === "all" || (f.status === "new") === (m.status === "new")) && (filtered || m.id !== activeId))
    .sort((a, b) => TIERS.indexOf(a.rank) - TIERS.indexOf(b.rank));

  // Preview only: two card designs to choose from. Remove the switch and the other card once one is picked.
  const [card, setCard] = useState<"a" | "b">("b");
  useEffect(() => {
    try {
      if (PREVIEW && localStorage.getItem("sb-card") === "a") setCard("a");
    } catch {}
  }, []);
  const show = (v: "a" | "b") => {
    setCard(v);
    try {
      localStorage.setItem("sb-card", v);
    } catch {}
  };

  const grid = useRef<HTMLUListElement>(null);
  const was = useRef<Map<string, DOMRect> | null>(null);
  const cards = () => [...(grid.current?.children ?? [])] as HTMLElement[];
  const pick = (next: Partial<Filters>) => {
    was.current = new Map(cards().map((el) => [el.dataset.id!, el.getBoundingClientRect()]));
    setF((v) => ({ ...v, ...next }));
  };
  // Cards that stay after a filter change glide to their new place.
  useLayoutEffect(() => {
    const before = was.current;
    was.current = null;
    if (!before || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const el of cards()) {
      const a = before.get(el.dataset.id!);
      const b = el.getBoundingClientRect();
      const from = a ? { transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` } : { opacity: 0.35 };
      el.animate([from, {}], { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
  }, [f]);

  return (
    <section aria-labelledby="lib-h" className="min-w-0">
      <div className="msn-top">
        <h2 id="lib-h" className="h-sec">
          Choose a mission
        </h2>
        <p className="num" aria-live="polite">
          {list.length} mission{list.length === 1 ? "" : "s"}
        </p>
        {PREVIEW ? <div className="msn-pick">
          <span>Card design</span>
          <Seg label="Card design" value={card} onChange={show} options={[["a", "A"], ["b", "B new"]]} />
        </div> : null}
      </div>
      <div className="msn-bar">
        <div className="msn-tiers" role="group" aria-label="Mission tier">
          <button type="button" aria-pressed={f.rank === "all"} onClick={() => pick({ rank: "all" })}>
            <b>All</b>
            <small>Every tier</small>
          </button>
          {TIERS.map((k) => (
            <button key={k} type="button" aria-pressed={f.rank === k} onClick={() => pick({ rank: k })}>
              <TierTile rank={k} size={30} />
              <span>
                <b>{MISSION_RANKS[k].name}</b>
                <small className="num">{MISSION_RANKS[k].time.split(" · ")[0]}</small>
              </span>
            </button>
          ))}
        </div>
        <div className="msn-segs">
          <Seg label="Skill" value={f.skill} onChange={(skill) => pick({ skill })} options={[["all", "All skills"], ["uxui", "UX/UI"], ["fullstack", "Full Stack"]]} />
          <Seg label="Status" value={f.status} onChange={(status) => pick({ status })} options={[["all", "All"], ["new", "New"], ["mine", "Mine"]]} />
        </div>
      </div>

      {list.length ? (
        <ul className="msn-grid" data-card={card} ref={grid}>
          {list.map((m) => (
            <li key={m.id} data-id={m.id}>
              {card === "b" ? <MissionCardB m={m} /> : <MissionCard m={m} />}
            </li>
          ))}
        </ul>
      ) : (
        <div className="cc quiet">
          <Empty
            glyph="mission"
            title="No missions match"
            action={
              <button type="button" className="btn-text" onClick={() => pick(NONE)}>
                Clear filters
              </button>
            }
          >
            Try another tier or skill. New missions are added every week of the season.
          </Empty>
        </div>
      )}
    </section>
  );
}

const CTA: Record<Mission["status"], string> = { new: "Open brief", progress: "Continue", judging: "View hand-in", done: "View again", draft: "Open brief" };

/** Framed card: a clear picture on top, everything needed to decide under it. The metal frame shows the tier. */
function MissionCard({ m }: { m: Mission }) {
  return (
    <Link href={`/missions/${m.id}`} className="q msn-card on-dark" data-t={m.rank} data-s={m.status}>
      <div className="q-in">
        <div className="msn-pic">
          <MissionArt id={m.id} />
          <span className="q-xp num">
            +{m.xp} <small>XP</small>
          </span>
          {m.status === "done" && m.score ? (
            <span className="msn-score">
              <Img src={`/kingdom/crest-${m.score >= 85 ? "gold" : m.score >= 70 ? "green" : "steel"}.webp`} alt="" width={760} height={620} />
              <b className="num">{m.score}</b>
              <span className="sr">out of 100</span>
            </span>
          ) : m.status === "judging" || m.status === "progress" ? (
            <span className="q-st num">
              <Icon name={m.status === "judging" ? "hourglass" : "bolt"} size="sm" />
              {m.status === "judging" ? "In judging" : `Stage ${m.stage ?? 1} of 3`}
            </span>
          ) : null}
        </div>
        <div className="q-body">
          <p className="q-tier">
            <TierTile rank={m.rank} size={26} />
            <span className="sr">Tier {m.rank}, </span>
            {MISSION_RANKS[m.rank].name} · {SKILLS[m.skill].short}
          </p>
          <h3>
            {m.title.split(" ").map((w, i) => (
              // Hyphenated words stay on one line.
              <span key={i} className="whitespace-nowrap">
                {i ? " " : ""}
                {w}
              </span>
            ))}
          </h3>
          <p className="q-sum">{m.summary}</p>
          <p className="q-facts num">
            <span>
              <Icon name="timer" size="sm" />
              {timeLimit(m.minutes)}
            </span>
            <span>
              <Icon name={m.team ? "team" : "user"} size="sm" />
              {m.team ? "Team of 3" : "Solo"}
            </span>
            <span>
              <Icon name="mission" size="sm" />
              {m.playing} playing
            </span>
          </p>
          <span className={cx("btn msn-go", m.status === "done" || m.status === "judging" ? "btn-ghost" : "btn-main")}>
            {CTA[m.status]}
            <Icon name="arrow" size="sm" />
          </span>
        </div>
      </div>
    </Link>
  );
}

function Seg<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}
