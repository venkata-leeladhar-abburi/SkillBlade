"use client";

import { Img } from "@/components/Img";
import Link from "next/link";
import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";
import { Button, ButtonLink, College, Icon, ZpDelta, cx } from "@/components/ui";
import { XpBar } from "@/components/Meters";
import { MISSION_RANKS, RANKS, ZP_DRAW, ZP_LOSS, ZP_START, ZP_WIN, fmt, nextRank, rankOf, tierOf } from "@/lib/rank";
import type { MissionRank, Player } from "@/lib/types";

/** What one mission or duel is worth: the least and the most it can add. Mission bands come from the tier table. */
type Move = { key: string; label: string; pays: string; min: number; max: number; tier?: MissionRank };
const MISSIONS: Move[] = (Object.keys(MISSION_RANKS) as MissionRank[]).map((k) => {
  const [min, max] = MISSION_RANKS[k].band.match(/\d+/g)!.map(Number);
  return { key: k, label: MISSION_RANKS[k].name, pays: `+${min}–${max}`, min, max, tier: k };
});
const DUELS: Move[] = [
  { key: "win", label: "Win", pays: `+${ZP_WIN}`, min: ZP_WIN, max: ZP_WIN },
  { key: "draw", label: "Draw", pays: `+${ZP_DRAW}`, min: ZP_DRAW, max: ZP_DRAW },
  { key: "loss", label: "Loss", pays: `−${-ZP_LOSS}`, min: ZP_LOSS, max: ZP_LOSS },
];

/** A hall: one group of the board, with its own picture and colour. */
type Hall = { key: string; name: string; from: string; has: (p: Player) => boolean };
const WORLD: Record<string, string> = { elite: "court", rider: "sky", blader: "forge", challenger: "moor" };
const XP_HALLS: Hall[] = RANKS.toReversed().map((r) => ({ key: r.key, name: r.name, from: r.minXp ? `From ${fmt(r.minXp)} XP` : "Where everyone starts", has: (p) => rankOf(p).key === r.key }));
const ZP_HALLS: Hall[] = [
  { key: "gold", name: "2,100+", from: "2,100 ZP and up", has: (p) => p.zp >= 2100 },
  { key: "green", name: "2,050+", from: "2,050 to 2,099 ZP", has: (p) => p.zp >= 2050 && p.zp < 2100 },
  { key: "steel", name: "2,000+", from: "2,000 to 2,049 ZP", has: (p) => p.zp >= ZP_START && p.zp < 2050 },
  { key: "low", name: "Below", from: "Under 2,000 ZP", has: (p) => p.zp < ZP_START },
];

/** What still stands between a player and their next rank, in a few words. */
function toNext(p: Player) {
  const nx = nextRank(p);
  if (!nx) return "Highest rank";
  if (nx.xpLeft) return `${fmt(nx.xpLeft)} XP to ${nx.rank.name}`;
  if (nx.missionsLeft) return `${nx.missionsLeft} more ${nx.missionsLeft === 1 ? "mission" : "missions"} to ${nx.rank.name}`;
  return `${nx.sRankLeft} more S-Rank to ${nx.rank.name}`;
}

/** How far a player is: XP towards the next rank, or duels won and lost. */
export function Track({ p, zp }: { p: Player; zp: boolean }) {
  const played = p.wins + p.losses;
  return zp ? (
    <>
      <span className="hr-wl" aria-hidden="true" style={{ "--w": played ? p.wins / played : 0 } as CSSProperties} data-none={played ? undefined : ""} />
      <small className="num">{played ? `${p.wins} won, ${p.losses} lost` : "No duels yet"}</small>
    </>
  ) : (
    <>
      <XpBar p={p} key={rankOf(p).key} />
      <small className="num">{toNext(p)}</small>
    </>
  );
}

/**
 * The standings, one hall per rank (or per 50 ZP). Pass a gate and your row moves up into the next hall.
 * "Try a move" lets the player see where one mission or duel would put them.
 */
export function Halls({ list, zp, meId }: { list: Player[]; zp: boolean; meId: string }) {
  const [move, setMove] = useState<Move | null>(null);
  const [all, setAll] = useState(false);
  const unit = zp ? "ZP" : "XP";
  const score = (p: Player) => (zp ? p.zp : p.xp);
  const real = list.find((p) => p.id === meId);

  // the player's own numbers after the move, at the least it can pay
  const after = (p: Player, add: number): Player =>
    zp
      ? { ...p, zp: p.zp + add, zpDelta: add, wins: p.wins + (move?.key === "win" ? 1 : 0), losses: p.losses + (move?.key === "loss" ? 1 : 0) }
      : { ...p, xp: p.xp + add, missions: p.missions + 1, sRank: p.sRank + (move?.tier === "S" ? 1 : 0) };
  const me = real && move ? after(real, move.min) : real;
  const rows = me && move ? list.map((p) => (p.id === meId ? me : p)).toSorted((a, b) => score(b) - score(a) || (a.id === meId ? 1 : b.id === meId ? -1 : 0)) : list;
  const place = (v: number) => list.filter((p) => p.id !== meId && score(p) >= v).length + 1;
  const now = list.findIndex((p) => p.id === meId) + 1;
  const at = rows.findIndex((p) => p.id === meId) + 1;
  const best = real && move ? place(score(real) + move.max) : at;

  // long boards: the first ten, then the places around the player
  const cut = !all && rows.length > 16;
  const placed = rows.map((p, i) => ({ p, n: i + 1, above: rows[i - 1] }));
  const halls = (zp ? ZP_HALLS : XP_HALLS)
    .map((h) => {
      const inside = placed.filter(({ p }) => h.has(p));
      const show = inside.filter(({ n }) => !cut || n <= 10 || Math.abs(n - at) <= 1);
      return { ...h, count: inside.length, show, hidden: inside.length - show.length };
    })
    .filter((h) => h.count > 0);

  // rows glide to their new place
  const box = useRef<HTMLDivElement>(null);
  const tops = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = new Map<string, number>();
    box.current?.querySelectorAll<HTMLElement>("[data-p]").forEach((el) => {
      const id = el.dataset.p!;
      const y = el.offsetTop;
      const was = tops.current.get(id);
      next.set(id, y);
      if (was !== undefined && was !== y && !still) el.animate([{ transform: `translateY(${was - y}px)` }, { transform: "none" }], { duration: 750, easing: "cubic-bezier(.16,1,.3,1)" });
    });
    tops.current = next;
  });

  const pick = (m: Move) => {
    const same = move?.key === m.key;
    setMove(same ? null : m);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // measured from the layout, not the moving row, so the page follows it to its new place
    requestAnimationFrame(() => {
      const el = box.current?.querySelector<HTMLElement>(`[data-p="${meId}"]`);
      if (!el || !box.current) return;
      const y = box.current.getBoundingClientRect().top + window.scrollY + el.offsetTop - (window.innerHeight - el.offsetHeight) * 0.42;
      window.scrollTo({ top: y, behavior: still ? "auto" : "smooth" });
    });
  };
  const newRank = real && me && !zp && rankOf(me).key !== rankOf(real).key ? rankOf(me).name : null;
  const above = !move && at > 1 ? rows[at - 2] : null;

  return (
    <section className="hl" aria-labelledby="hl-h">
      <header className="hl-head">
        <h2 id="hl-h">{zp ? "Who rates highest" : "The four ranks"}</h2>
        <p>{zp ? `Everyone starts at ${fmt(ZP_START)} ZP. A win adds ${ZP_WIN} and a loss takes ${-ZP_LOSS}.` : "Each rank has its own hall. Earn XP, finish missions and you move up into the next one."}</p>
      </header>

      <div className="hl-wrap">
        <div className="hl-all" ref={box}>
          {halls.map((h) => (
            <section key={h.key} className={cx("hall", h.key)} aria-labelledby={`hall-${h.key}`}>
              <header className="hall-side">
                {zp ? (
                  <div className="hall-crest">
                    <div>
                      <Img src={`/kingdom/crest-${h.key === "low" ? "steel" : h.key}.webp`} alt="" loading="lazy" />
                      <h3 id={`hall-${h.key}`} className="num">{h.name}</h3>
                    </div>
                  </div>
                ) : (
                  <Img className="hall-pic" src={`/worlds/${WORLD[h.key]}.webp`} alt="" loading="lazy" />
                )}
                <div className="hall-plate">
                  {zp ? null : (
                    <>
                      <Img src={`/rank/${h.key}-rank.svg`} width={54} height={54} alt="" />
                      <h3 id={`hall-${h.key}`}>{h.name}</h3>
                    </>
                  )}
                  <p className="num">{h.from}</p>
                </div>
              </header>
              <ol className="hall-rows">
                {h.show.map(({ p, n, above }) => {
                  const mine = p.id === meId;
                  const t = tierOf(p);
                  return (
                    <li key={p.id} data-p={p.id} className={cx("hr", n <= 3 && `t${n}`, mine && "me", mine && move && "trying")}>
                      <span className="hr-n num" aria-hidden="true">
                        {n}
                      </span>
                      <Img className="hr-em" src={`/rank/${t.rank.key}-${t.tier}.svg`} width={72} height={72} alt="" />
                      <span className="hr-who">
                        <span className="sr">Number {n}: </span>
                        <Link href={`/players/${p.id}`}>{p.tag}</Link>
                        {mine ? <i>You</i> : null}
                        <small>
                          {t.rank.name} {t.roman}
                        </small>
                        <College name={p.college} />
                      </span>
                      <span className="hr-bar">
                        <Track p={p} zp={zp} />
                      </span>
                      <span className="hr-fact num">
                        {zp ? (
                          <>
                            <ZpDelta v={p.zpDelta} />
                            <small>last duel</small>
                          </>
                        ) : (
                          <>
                            <b>{p.missions}</b>
                            <small>{p.missions === 1 ? "mission" : "missions"}</small>
                          </>
                        )}
                      </span>
                      <span className="hr-val num">
                        <b>
                          {fmt(score(p))}
                          <small> {unit}</small>
                        </b>
                        <small>{!above ? "In the lead" : score(above) === score(p) ? `Level with ${above.tag}` : `${fmt(score(above) - score(p) + 1)} to pass ${above.tag}`}</small>
                      </span>
                    </li>
                  );
                })}
                {h.hidden ? (
                  <li className="hall-more">
                    <button type="button" className="btn-text" onClick={() => setAll(true)}>
                      Show {h.hidden} more
                    </button>
                  </li>
                ) : null}
              </ol>
            </section>
          ))}
        </div>

      {real ? (
        <div className="rk-try on-dark">
          <p className="rk-you">
            <b className="num">#{at}</b>
            <span aria-live="polite">
              {move ? (
                <>
                  <strong>{at < now ? `Up ${now - at} ${now - at === 1 ? "place" : "places"}` : at > now ? `Down ${at - now} ${at - now === 1 ? "place" : "places"}` : "Same place"}</strong>
                  {newRank ? `You'd be ${/^[AE]/.test(newRank) ? "an" : "a"} ${newRank}.` : best < at ? `A top score takes you to #${best}.` : `You'd have ${fmt(score(me!))} ${unit}.`}
                  {newRank && best < at ? ` A top score takes you to #${best}.` : ""}
                </>
              ) : (
                <>
                  <strong>{above ? `${fmt(score(above) - score(real) + 1)} ${unit} to pass ${above.tag}` : "You're on top"}</strong>
                  {zp ? "See what your next duel would do." : "See what your next mission would do."}
                </>
              )}
            </span>
          </p>
          <div className="rk-moves" role="group" aria-label={zp ? "Try a duel result" : "Try a mission tier"}>
            {(zp ? DUELS : MISSIONS).map((m) => (
              <button key={m.key} type="button" aria-pressed={move?.key === m.key} onClick={() => pick(m)}>
                <b>{m.label}</b>
                <span className="num">
                  {m.pays} {unit}
                </span>
              </button>
            ))}
          </div>
          <div className="rk-go">
            <ButtonLink href={zp ? "/arena" : "/missions"} variant="main">
              {zp ? "Find a duel" : "Pick a mission"}
              <Icon name="arrow" size="sm" />
            </ButtonLink>
          </div>
        </div>
      ) : null}
      </div>
      {real ? null : (
        <p className="rk-none">You&apos;re not on this board. Clear the filters to see your place.</p>
      )}
      {all && rows.length > 16 ? (
        <Button variant="ghost" onClick={() => setAll(false)}>
          Show fewer
        </Button>
      ) : null}
    </section>
  );
}
