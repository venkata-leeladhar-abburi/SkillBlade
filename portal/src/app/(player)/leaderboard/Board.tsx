"use client";

import { Img } from "@/components/Img";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, ButtonLink, Empty, Icon } from "@/components/ui";
import { SKILLS } from "@/lib/rank";
import type { Player, Skill } from "@/lib/types";
import { Halls } from "./Halls";
import { Stage } from "./Stage";
import { Women, WomenBand } from "./Women";

type Tab = "xp" | "zp" | "season" | "tribes";
const TABS: [Tab, string][] = [
  ["xp", "XP · all seasons"],
  ["zp", "ZP rating"],
  ["season", "Season 5"],
  ["tribes", "Tribes"],
];

export function Board({ players, meId }: { players: Player[]; meId: string }) {
  const [tab, setTab] = useState<Tab>("xp");
  const [skill, setSkill] = useState<"all" | Skill>("all");
  const [college, setCollege] = useState("all");
  const colleges = Array.from(new Set(players.map((p) => p.college)));
  const zp = tab === "zp";
  const score = (p: Player) => (zp ? p.zp : p.xp);
  // which board is open lives in the address, so it can be shared and the back button works
  const ladies = useSearchParams().get("board") === "women";
  const women = players.filter((p) => p.women).toSorted((a, b) => score(b) - score(a));
  const open = (w: boolean) => {
    const url = new URL(window.location.href);
    if (w) url.searchParams.set("board", "women");
    else url.searchParams.delete("board");
    window.history.pushState(null, "", url);
  };
  const every = players.toSorted((a, b) => score(b) - score(a));
  const list = (ladies ? women : players).filter((p) => (skill === "all" || p.skills.includes(skill)) && (college === "all" || p.college === college)).toSorted((a, b) => score(b) - score(a));
  const view = `${tab}-${skill}-${college}`;

  return (
    <div className="lb-page">
      <fieldset className="lb-who">
        <legend className="sr">Whose board</legend>
        {[false, true].map((w) => (
          <label key={String(w)}>
            <input type="radio" name="board" checked={ladies === w} onChange={() => open(w)} />
            <span>
              {w ? "Women" : "All players"}
              <small className="num">{w ? women.length : players.length}</small>
            </span>
          </label>
        ))}
      </fieldset>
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
      ) : ladies ? (
        <Women key={`w-${view}`} list={list} overall={(id) => every.findIndex((p) => p.id === id) + 1} total={women.length} zp={zp} meId={meId} />
      ) : (
        <>
          <Stage key={`s-${view}`} top={list.slice(0, 3)} zp={zp} meId={meId} />
          <Halls key={`r-${view}`} list={list} zp={zp} meId={meId} />
          {women.length ? (
            <WomenBand>
              <p>
                {women.length} {women.length === 1 ? "woman" : "women"} on the board, led by {women[0].tag}.
              </p>
              <ButtonLink href="/leaderboard?board=women" variant="main">
                See the board
                <Icon name="arrow" size="sm" />
              </ButtonLink>
            </WomenBand>
          ) : null}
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
