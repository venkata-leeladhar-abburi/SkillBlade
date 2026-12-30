"use client";

import { Img } from "@/components/Img";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, ButtonLink, Empty, Icon } from "@/components/ui";
import { SKILLS } from "@/lib/rank";
import { rated } from "@/lib/standings";
import type { Player, Skill } from "@/lib/types";
import { Halls } from "./Halls";
import { Stage } from "./Stage";

type Tab = "xp" | "zp" | "season" | "tribes";
const TABS: [Tab, string][] = [
  ["xp", "XP · all seasons"],
  ["zp", "ZP rating"],
  ["season", "Season 5"],
  ["tribes", "Tribes"],
];

export function Board({ players: all, meId }: { players: Player[]; meId: string }) {
  const params = useSearchParams();
  const [tab, setTab] = useState<Tab>(params.get("tab") === "zp" ? "zp" : "xp");
  const [skill, setSkill] = useState<"all" | Skill>("all");
  const zp = tab === "zp";
  // the ZP board holds only players with a rated match
  const players = zp ? all.filter(rated) : all;
  const colleges = Array.from(new Set(all.map((p) => p.college))).toSorted();
  const [college, setCollege] = useState(() => colleges.find((c) => c === params.get("college")) ?? "all");
  const score = (p: Player) => (zp ? p.zp : p.xp);
  const list = players.filter((p) => (skill === "all" || p.skills.includes(skill)) && (college === "all" || p.college === college)).toSorted((a, b) => score(b) - score(a));
  const view = `${tab}-${skill}-${college}`;

  return (
    <div className="lb-page">
      <div className="lb-bar">
        <div className="seg" role="group" aria-label="Leaderboard">
          {TABS.map(([k, l]) => (
            <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>
              {l}
            </button>
          ))}
        </div>
        {tab === "xp" || zp ? (
          <>
            <label className="sr" htmlFor="lb-skill">
              Skill
            </label>
            <select id="lb-skill" className="inp !min-h-[40px] !w-auto !py-1.5 text-[14px]" value={skill} onChange={(e) => setSkill(e.target.value as "all" | Skill)}>
              <option value="all">All skills</option>
              <option value="uxui">{SKILLS.uxui.name}</option>
              <option value="fullstack">{SKILLS.fullstack.name}</option>
            </select>
            <label className="sr" htmlFor="lb-college">
              College
            </label>
            <select id="lb-college" className="inp !min-h-[40px] !w-auto !py-1.5 text-[14px]" value={college} onChange={(e) => setCollege(e.target.value)}>
              <option value="all">All colleges</option>
              {colleges.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </>
        ) : null}
      </div>

      {tab === "season" ? (
        <Soon art="/worlds/moor.webp" title="Season 5 starts 1 January" action={<ButtonLink href="/missions">Pick a mission<Icon name="arrow" size="sm" /></ButtonLink>}>
          Everyone starts level. This board counts only XP and ZP earned from 1 January. Your all-time totals stay on the other boards.
        </Soon>
      ) : tab === "tribes" ? (
        <Soon art="/poster-art/tribe-war.webp" title="Tribes are being selected" action={<ButtonLink href="/tribes">See the tribes<Icon name="arrow" size="sm" /></ButtonLink>}>
          Tribe standings start with the first Weekly War of Season 5.
        </Soon>
      ) : list.length === 0 ? (
        <div className="cc quiet">
          <Empty glyph="board" title="No players match" action={<Button variant="ghost" onClick={() => { setSkill("all"); setCollege("all"); }}>Clear filters</Button>}>
            Try another skill or college.
          </Empty>
        </div>
      ) : (
        <>
          <Stage key={`s-${view}`} top={list.slice(0, 3)} zp={zp} meId={meId} />
          <Halls key={`r-${view}`} list={list} zp={zp} meId={meId} />
        </>
      )}
    </div>
  );
}

/** A board that has not opened yet: words on the left, a clean picture on the right. */
function Soon({ art, title, children, action }: { art: string; title: string; children: string; action: React.ReactNode }) {
  return (
    <section className="lb-soon on-dark">
      <div>
        <h2>{title}</h2>
        <p>{children}</p>
        {action}
      </div>
      <Img src={art} alt="" />
    </section>
  );
}
