"use client";

import { useState } from "react";
import { Chip, Empty, MissionRankMark, SkillTag } from "@/components/ui";
import { StatRow } from "@/components/StatRow";
import { handInTitle } from "@/lib/judging";
import type { Submission } from "@/lib/types";

type Filter = "all" | "unassigned" | "late";

export function JudgingBoard({ subs, judges, names }: { subs: Submission[]; judges: { id: string; name: string; load: number }[]; names: Record<string, string> }) {
  const [assign, setAssign] = useState<Record<string, string>>(() => Object.fromEntries(subs.map((s) => [s.id, s.judge ?? ""])));
  const [filter, setFilter] = useState<Filter>("all");
  const [flash, setFlash] = useState<string | null>(null);

  const waiting = subs.filter((s) => s.status === "waiting");
  const shown = waiting
    .filter((s) => (filter === "unassigned" ? !assign[s.id] : filter === "late" ? s.waitingHours >= 48 : true))
    .toSorted((a, b) => b.waitingHours - a.waitingHours);

  function change(s: Submission, judge: string) {
    // Duel entries from the same match go to the same judge, so both are scored side by side.
    const pair = s.kind === "duel" ? waiting.filter((x) => x.missionId === s.missionId).map((x) => x.id) : [s.id];
    setAssign((a) => ({ ...a, ...Object.fromEntries(pair.map((id) => [id, judge])) }));
    setFlash(judge ? `${judges.find((j) => j.id === judge)?.name} assigned${pair.length > 1 ? " to both entries" : ""}` : "Judge removed");
    window.setTimeout(() => setFlash(null), 2200);
  }

  return (
    <div className="grid gap-6">
      <StatRow
        items={judges.map((j) => {
          const mine = waiting.filter((s) => assign[s.id] === j.id);
          const old = Math.max(0, ...mine.map((s) => s.waitingHours));
          return {
            label: j.name,
            value: mine.length,
            unit: "waiting",
            bar: { label: `${mine.length} of ${waiting.length} waiting hand-ins`, of: waiting.length, parts: [{ v: mine.length }] },
            tone: old >= 48 ? ("late" as const) : undefined,
            note: mine.length ? `Oldest ${old} h of 48` : "Free to take more",
          };
        })}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="seg" role="group" aria-label="Filter hand-ins">
          {(
            [
              ["all", `All · ${waiting.length}`],
              ["unassigned", `No judge · ${waiting.filter((s) => !assign[s.id]).length}`],
              ["late", `Late · ${waiting.filter((s) => s.waitingHours >= 48).length}`],
            ] as [Filter, string][]
          ).map(([k, l]) => (
            <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>
              {l}
            </button>
          ))}
        </div>
        <span className="meta" role="status">
          {flash ?? ""}
        </span>
      </div>

      {shown.length ? (
        <div className="cc !p-0">
          <div className="tbl-wrap">
            <table className="tbl">
              <caption className="sr">Hand-ins waiting for judging</caption>
              <thead>
                <tr>
                  <th className="!pl-5 !pt-4">Hand-in</th>
                  <th className="hidden !pt-4 md:table-cell">Player</th>
                  <th className="!pt-4">Waiting</th>
                  <th className="!pr-5 !pt-4">Judge</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((s) => {
                  const h = handInTitle(s);
                  return (
                    <tr key={s.id}>
                      <td className="!pl-5">
                        <span className="flex items-center gap-3">
                          {h.rank ? <MissionRankMark rank={h.rank} /> : <Chip tone="gold">Duel</Chip>}
                          <span className="min-w-0">
                            <b className="block font-semibold">{h.title}</b>
                            <SkillTag skill={h.skill} />
                          </span>
                        </span>
                      </td>
                      <td className="hidden text-[var(--fg2)] md:table-cell">{names[s.player]}</td>
                      <td className="z">{s.waitingHours >= 48 ? <Chip tone="ember">{s.waitingHours} h · late</Chip> : `${s.waitingHours} h`}</td>
                      <td className="!pr-5">
                        <label className="sr" htmlFor={`as-${s.id}`}>
                          Judge for {h.title}
                        </label>
                        <select id={`as-${s.id}`} className="inp !min-h-[36px] !w-[150px] !py-1.5 text-[14px]" value={assign[s.id]} onChange={(e) => change(s, e.target.value)} aria-invalid={!assign[s.id]}>
                          <option value="">No judge</option>
                          {judges.map((j) => (
                            <option key={j.id} value={j.id}>
                              {j.name}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="cc quiet">
          <Empty glyph="judge" title="Nothing here">
            {filter === "late" ? "No hand-in has waited more than 48 hours." : filter === "unassigned" ? "Every hand-in has a judge." : "No hand-ins are waiting."}
          </Empty>
        </div>
      )}
    </div>
  );
}
