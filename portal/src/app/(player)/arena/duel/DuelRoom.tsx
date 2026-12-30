"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, ButtonLink, Groove, Icon, Medal } from "@/components/ui";
import { SKILLS, ZP_DRAW, ZP_LOSS, ZP_WIN, rankOf } from "@/lib/rank";
import { placeAt } from "@/lib/standings";
import type { Player, Skill } from "@/lib/types";
import { FaceOff } from "../FaceOff";
import "./duel.css";

type Phase = "pick" | "search" | "found" | "ready" | "live" | "sent";

const BRIEFS: Record<Skill, { title: string; text: string }> = {
  uxui: { title: "Coffee subscription sign-up", text: "Design the mobile screen where a café regular signs up for a weekly coffee subscription: choose beans, how often, pickup or delivery, and confirm. One screen plus its confirmation." },
  fullstack: { title: "Live search box", text: "Build a search box over the provided 200-item menu JSON. Results update as you type, show a no-results state, and keyboard arrows move through results. Deploy it." },
};

const DUEL_MS = 30 * 60_000;

/** Win, draw and loss: the change, the rating after it and the place on the board. */
function Stake({ me }: { me: Player }) {
  const rows = [
    { k: "Win", d: ZP_WIN, c: "win" },
    { k: "Draw", d: ZP_DRAW, c: undefined },
    { k: "Loss", d: ZP_LOSS, c: "loss" },
  ];
  return (
    <dl className="dr-stake">
      {rows.map((r) => (
        <div key={r.k} className={r.c}>
          <dt>{r.k}</dt>
          <dd>
            {r.d > 0 ? "+" : "−"}
            {Math.abs(r.d)}
          </dd>
          <dd>
            {(me.zp + r.d).toLocaleString("en-IN")} ZP
            <br />
            Place {placeAt(me.zp + r.d, me.id)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function DuelRoom({ me, rivals }: { me: Player; rivals: Player[] }) {
  const [phase, setPhase] = useState<Phase>("pick");
  const [skill, setSkill] = useState<Skill>(me.skills[0] ?? "uxui");
  const [how, setHow] = useState<"match" | "challenge">("match");
  const [target, setTarget] = useState<string>(rivals[0]?.id ?? "");
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [link, setLink] = useState("");
  /** 3, 2, 1 once the other player is ready too; 0 = still waiting for them */
  const [count, setCount] = useState(0);
  const [tried, setTried] = useState(false);
  const [shot, setShot] = useState("");
  const head = useRef<HTMLHeadingElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const first = useRef(true);

  const pool = rivals.filter((r) => r.skills.includes(skill));
  const opp = how === "challenge" ? pool.find((r) => r.id === target) ?? pool[0] : pool.toSorted((a, b) => Math.abs(a.zp - me.zp) - Math.abs(b.zp - me.zp))[0];

  // each step replaces the last one, so the keyboard and screen reader follow it to the new heading
  useEffect(() => {
    if (first.current) first.current = false;
    else head.current?.focus({ preventScroll: true });
    if (phase === "ready" || phase === "live" || phase === "sent") window.scrollTo({ top: 0 });
  }, [phase]);

  useEffect(() => {
    if (phase === "search") {
      const t = window.setTimeout(() => setPhase("found"), 2200);
      return () => window.clearTimeout(t);
    }
    if (phase === "ready") {
      const at = [3, 2, 1].map((n, i) => window.setTimeout(() => setCount(n), 1100 + i * 850));
      at.push(
        window.setTimeout(() => {
          setEndsAt(Date.now() + DUEL_MS);
          setPhase("live");
          setCount(0);
        }, 1100 + 3 * 850),
      );
      return () => at.forEach((t) => window.clearTimeout(t));
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== "live") return;
    setNow(Date.now());
    const iv = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(iv);
  }, [phase]);

  const left = endsAt ? Math.max(0, endsAt - now) : DUEL_MS;
  const mm = String(Math.floor(left / 60000)).padStart(2, "0");
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
  const brief = BRIEFS[skill];
  const linkOk = /^https?:\/\/\S+\.\S+/.test(link.trim());

  function handIn(e: FormEvent) {
    e.preventDefault();
    setTried(true);
    if (linkOk) setPhase("sent");
    else field.current?.focus();
  }

  const shown = phase === "pick" ? how === "challenge" : phase !== "search" || how === "challenge";
  const zp = (n: number) => `${n.toLocaleString("en-IN")} ZP`;
  const state: Record<Phase, [string, string] | null> = {
    pick: null,
    search: null,
    found: null,
    ready: ["Ready", count ? "Ready" : "Not ready yet"],
    live: ["Building", "Building"],
    sent: ["Entry handed in", "Waiting for both entries"],
  };
  const st = state[phase];

  return (
    <div className="dr" data-phase={phase} data-count={count || undefined}>
      <FaceOff
        me={me}
        rival={shown ? opp : null}
        unknown="Opponent"
        size="md"
        live={phase === "live"}
        meNote={st?.[0]}
        rivalNote={shown ? st?.[1] : phase === "search" ? "Searching…" : "Closest to your ZP"}
        mid={
          phase === "live" ? (
            <div className={left < DUEL_MS * 0.15 ? "dr-clock warn" : "dr-clock"}>
              <h2 id="dclock-h">Time left</h2>
              <p role="timer" aria-labelledby="dclock-h">
                {mm}:{ss}
              </p>
              <Groove p={left / DUEL_MS} thin tone="gold" label="Time left" />
            </div>
          ) : count ? (
            <b key={count} className="dr-count" aria-hidden="true">
              {count}
            </b>
          ) : phase === "search" || phase === "ready" ? (
            <Icon name="spin" size="lg" className="spin" />
          ) : phase === "sent" ? (
            <Icon name="check" size="lg" />
          ) : undefined
        }
      />

      {phase === "pick" || phase === "search" ? (
        <section className="dr-body" aria-labelledby="pick-h">
          <header className="dr-head">
            <h2 id="pick-h" ref={head} tabIndex={-1}>
              {phase === "search" ? "Looking for an opponent" : "Build Duel"}
            </h2>
            <p>30 minutes · rated · ±18 ZP</p>
          </header>
          <div className="dr-cols">
            <fieldset disabled={phase === "search"}>
              <legend>Skill</legend>
              <div className="dr-skills">
                {(Object.keys(SKILLS) as Skill[]).map((s) => (
                  <label key={s} className="pick relative">
                    <input type="radio" name="skill" checked={skill === s} onChange={() => setSkill(s)} />
                    <Medal glyph={SKILLS[s].glyph} tone={skill === s ? "green" : "steel"} size="sm" />
                    <b>{SKILLS[s].name}</b>
                    <i className="tick" aria-hidden="true">
                      <Icon name="check" size="sm" />
                    </i>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset disabled={phase === "search"}>
              <legend>Opponent</legend>
              <div className="seg" role="group" aria-label="How to find an opponent">
                <button type="button" aria-pressed={how === "match"} onClick={() => setHow("match")}>
                  Match me by ZP
                </button>
                <button type="button" aria-pressed={how === "challenge"} onClick={() => setHow("challenge")}>
                  Challenge a player
                </button>
              </div>
              {how === "challenge" ? (
                <div className="field">
                  <label htmlFor="duel-target">Player</label>
                  <select id="duel-target" className="inp" value={opp?.id ?? ""} onChange={(e) => setTarget(e.target.value)} aria-describedby="duel-target-h">
                    {pool.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.tag} · {r.college} · {rankOf(r).name} · {zp(r.zp)}
                      </option>
                    ))}
                  </select>
                  <span className="hint" id="duel-target-h">
                    They get a challenge notice and have 24 hours to accept a time.
                  </span>
                </div>
              ) : (
                <p className="dr-p">We look for a player in the same skill with the closest ZP who is online now.</p>
              )}
            </fieldset>
          </div>
          <div className="dr-foot">
            <p className="dr-fair">
              <b>Fair play:</b> both of you get the same brief at the same second. AI is allowed for copy ideas only; say so in your note. Names are hidden from the judges.
            </p>
            {phase === "search" ? (
              <>
                <p className="sr" role="status">
                  Looking for an opponent…
                </p>
                <Button variant="ghost" onClick={() => setPhase("pick")}>
                  Cancel
                </Button>
              </>
            ) : (
              <Button variant="main" disabled={!opp} onClick={() => setPhase("search")}>
                {how === "challenge" ? "Send challenge" : "Find opponent"}
                <Icon name="arrow" size="sm" />
              </Button>
            )}
          </div>
        </section>
      ) : null}

      {phase === "found" || phase === "ready" ? (
        <section className="dr-body" aria-labelledby="found-h">
          <header className="dr-head">
            <h2 id="found-h" ref={head} tabIndex={-1}>
              Opponent found
            </h2>
            <p>Build Duel · {SKILLS[skill].short} · 30 min</p>
          </header>
          <Stake me={me} />
          <div className="dr-foot end">
            {phase === "ready" ? (
              <p className="dr-wait" role="status">
                {count ? "Both ready. The brief opens now." : `Waiting for ${opp?.tag} to press Ready`}
              </p>
            ) : (
              <>
                <Button variant="ghost" onClick={() => setPhase("pick")}>
                  Decline
                </Button>
                <Button variant="main" onClick={() => setPhase("ready")}>
                  Ready
                  <Icon name="arrow" size="sm" />
                </Button>
              </>
            )}
          </div>
        </section>
      ) : null}

      {phase === "live" ? (
        <div className="dr-live">
          <section className="dr-body" aria-labelledby="brief-h">
            <header className="dr-head">
              <h2 id="brief-h" ref={head} tabIndex={-1}>
                {brief.title}
              </h2>
              <p>Build Duel brief · {SKILLS[skill].short}</p>
            </header>
            <p className="dr-brief">{brief.text}</p>
          </section>
          <form className="dr-body" onSubmit={handIn} noValidate aria-labelledby="duel-hand-h">
            <header className="dr-head">
              <h2 id="duel-hand-h">Hand in</h2>
              <p>Link plus one screenshot</p>
            </header>
            <div className="field">
              <label htmlFor="duel-link">{skill === "uxui" ? "Figma link" : "Live link"}</label>
              <input ref={field} id="duel-link" className="inp" type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" aria-invalid={tried && !linkOk} aria-describedby={tried && !linkOk ? "duel-link-e" : undefined} />
              {tried && !linkOk ? (
                <span className="err" id="duel-link-e" role="alert">
                  Add a link that starts with https://
                </span>
              ) : null}
            </div>
            <label className="drop">
              <Icon name={shot ? "check" : "upload"} size="lg" />
              <b className="text-[var(--fg)]">{shot || "Add a screenshot"}</b>
              <input type="file" accept="image/*" className="sr" onChange={(e) => setShot(e.target.files?.[0]?.name ?? "")} />
            </label>
            <div className="dr-foot">
              <p className="dr-p">You can hand in once</p>
              <Button type="submit" variant="main">
                <Icon name="check" size="sm" />
                Hand in
              </Button>
            </div>
          </form>
        </div>
      ) : null}

      {phase === "sent" ? (
        <section className="dr-body" aria-labelledby="dsent-h">
          <header className="dr-head">
            <h2 id="dsent-h" ref={head} tabIndex={-1}>
              Entry handed in
            </h2>
            <p>Waiting for both entries, then judging</p>
          </header>
          <div className="dr-foot">
            <p className="dr-fair">Judges score both entries side by side without names. The result and your ZP change usually arrive the same evening.</p>
            <ButtonLink href="/arena" variant="ghost">
              Back to Arena
            </ButtonLink>
            <ButtonLink href="/arena/matches/m-1208" variant="main">
              See a past result
              <Icon name="arrow" size="sm" />
            </ButtonLink>
          </div>
        </section>
      ) : null}
    </div>
  );
}
