"use client";

import { useState, type FormEvent } from "react";
import { Button, Chip, Note, Panel, PanelHead } from "@/components/ui";
import { SKILLS, rankOf } from "@/lib/rank";
import type { Match, Player, Skill } from "@/lib/types";

const STATUS: Record<Match["status"], { t: string; tone: "live" | "gold" | "green" | "dim" }> = {
  scheduled: { t: "Scheduled", tone: "dim" },
  live: { t: "Live", tone: "live" },
  judging: { t: "Judging", tone: "gold" },
  done: { t: "Done", tone: "green" },
};

export function ArenaAdmin({ matches, players }: { matches: Match[]; players: Player[] }) {
  const tag = (id: string) => players.find((p) => p.id === id)?.tag ?? id;
  const [list, setList] = useState(matches);
  const [settling, setSettling] = useState<string | null>(null);
  const [settled, setSettled] = useState<Record<string, string>>({});

  // schedule form
  const [mode, setMode] = useState<Match["mode"]>("duel");
  const [skill, setSkill] = useState<Skill>("uxui");
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [date, setDate] = useState("2027-01-04");
  const [time, setTime] = useState("19:00");
  const [tried, setTried] = useState(false);
  const [ok, setOk] = useState<string | null>(null);

  const pool = players.filter((p) => p.role === "player" && p.skills.includes(skill));
  const riderOnly = (id: string) => {
    const p = players.find((x) => x.id === id);
    return p ? ["rider", "elite"].includes(rankOf(p).key) : true;
  };
  const errs = {
    a: a ? "" : "Pick player A.",
    b: !b ? "Pick player B." : a === b ? "Pick two different players." : "",
    rank: mode === "battle" && a && b && (!riderOnly(a) || !riderOnly(b)) ? "Standard Battles are for Blade Rider and above." : "",
  };

  function schedule(e: FormEvent) {
    e.preventDefault();
    setTried(true);
    if (Object.values(errs).some(Boolean)) return;
    const when = new Date(`${date}T${time}`).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    setList((l) => [{ id: `m-new-${l.length}`, mode, skill, a, b, brief: "Sealed until the match starts", status: "scheduled", when, zp: 18 }, ...l]);
    setOk(`${tag(a)} vs ${tag(b)} scheduled for ${when}. Both players are notified.`);
    setA("");
    setB("");
    setTried(false);
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <Panel className="!p-0 min-w-0" aria-labelledby="all-h">
        <div className="px-5 pt-5">
          <PanelHead glyph="arena" id="all-h" title="All matches" sub={`${list.filter((m) => m.status === "live").length} live · ${list.filter((m) => m.status === "scheduled").length} scheduled`} />
        </div>
        <div className="tbl-wrap">
          <table className="tbl">
            <caption className="sr">All matches</caption>
            <thead>
              <tr>
                <th className="!pl-5">Match</th>
                <th className="hidden md:table-cell">Format</th>
                <th>Status</th>
                <th className="r !pr-5">
                  <span className="sr">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.map((m) => (
                <tr key={m.id}>
                  <td className="!pl-5">
                    <b className="block font-semibold">
                      {tag(m.a)} vs {tag(m.b)}
                    </b>
                    <span className="meta">{m.when}</span>
                    {settled[m.id] ? <span className="block text-[13px] text-[var(--gold-ink)]">{settled[m.id]}</span> : null}
                  </td>
                  <td className="hidden text-[var(--fg2)] md:table-cell">
                    {m.mode === "duel" ? "Build Duel" : "Standard Battle"} · {SKILLS[m.skill].short}
                  </td>
                  <td>
                    <Chip tone={settled[m.id] ? "dim" : STATUS[m.status].tone}>{settled[m.id] ? "Settled" : m.status === "done" && m.scoreA !== undefined ? `${m.scoreA}–${m.scoreB}` : STATUS[m.status].t}</Chip>
                  </td>
                  <td className="r !pr-5">
                    {(m.status === "scheduled" || m.status === "live") && !settled[m.id] ? (
                      settling === m.id ? (
                        <span className="flex flex-wrap justify-end gap-2">
                          <Button small variant="ghost" onClick={() => { setSettled((s) => ({ ...s, [m.id]: "Cancelled · no ZP change" })); setSettling(null); }}>
                            Cancel match
                          </Button>
                          <Button small variant="ghost" onClick={() => { setSettled((s) => ({ ...s, [m.id]: `${tag(m.b)} didn't show · ${tag(m.a)} +18 ZP` })); setSettling(null); }}>
                            {tag(m.a)} wins
                          </Button>
                          <Button small variant="ghost" onClick={() => { setSettled((s) => ({ ...s, [m.id]: `${tag(m.a)} didn't show · ${tag(m.b)} +18 ZP` })); setSettling(null); }}>
                            {tag(m.b)} wins
                          </Button>
                        </span>
                      ) : (
                        <button type="button" className="btn-text" onClick={() => setSettling(m.id)}>
                          Settle no-show
                        </button>
                      )
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <form className="cc content-start xl:sticky xl:top-6 xl:self-start" onSubmit={schedule} noValidate aria-labelledby="sch-h">
        <PanelHead glyph="cal" tone="gold" id="sch-h" title="Schedule a match" sub="Rated · ±18 ZP" />
        {ok ? (
          <Note tone="green" icon="check">
            {ok}
          </Note>
        ) : null}
        <div className="seg self-start" role="group" aria-label="Format">
          <button type="button" aria-pressed={mode === "duel"} onClick={() => setMode("duel")}>
            Build Duel · 30 min
          </button>
          <button type="button" aria-pressed={mode === "battle"} onClick={() => setMode("battle")}>
            Standard · 60 min
          </button>
        </div>
        <div className="field">
          <label htmlFor="sc-skill">Skill</label>
          <select id="sc-skill" className="inp" value={skill} onChange={(e) => { setSkill(e.target.value as Skill); setA(""); setB(""); }}>
            <option value="uxui">{SKILLS.uxui.name}</option>
            <option value="fullstack">{SKILLS.fullstack.name}</option>
          </select>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
          {(
            [
              ["A", a, setA, errs.a],
              ["B", b, setB, errs.b],
            ] as const
          ).map(([k, v, setV, err]) => (
            <div key={k} className="field">
              <label htmlFor={`sc-${k}`}>Player {k}</label>
              <select id={`sc-${k}`} className="inp" value={v} onChange={(e) => setV(e.target.value)} aria-invalid={tried && !!err}>
                <option value="">Choose a player</option>
                {pool.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.tag} · {rankOf(p).name} · {p.zp.toLocaleString("en-IN")} ZP
                  </option>
                ))}
              </select>
              {tried && err ? <span className="err">{err}</span> : null}
            </div>
          ))}
        </div>
        {tried && errs.rank ? <p className="text-[13px] text-[var(--ember-ink)]">{errs.rank}</p> : null}
        <div className="grid grid-cols-2 gap-4">
          <div className="field">
            <label htmlFor="sc-date">Date</label>
            <input id="sc-date" className="inp num" type="date" min="2026-12-20" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="sc-time">Time (IST)</label>
            <input id="sc-time" className="inp num" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
        </div>
        <Button type="submit" block>
          Schedule and notify
        </Button>
      </form>
    </div>
  );
}
