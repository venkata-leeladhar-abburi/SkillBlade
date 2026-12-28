"use client";

import { Img } from "@/components/Img";
import { useState } from "react";
import { art, type Quest } from "@/lib/game";
import { Groove, cx } from "./ui";

/** Daily quests. A finished quest's reward is claimed by tapping it (local state until the backend lands). */
export function Quests({ quests }: { quests: Quest[] }) {
  const [claimed, setClaimed] = useState<string[]>([]);
  return (
    <ul className="grid gap-2.5">
      {quests.map((q) => {
        const done = q.have >= q.need;
        const got = claimed.includes(q.id);
        return (
          <li key={q.id} className={cx("quest", got && "done")}>
            <Img className="art" src={art(q.art)} alt="" width={46} height={46} />
            <div className="min-w-0">
              <b>{q.title}</b>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex-1">
                  <Groove p={q.have / q.need} tone={done ? "gold" : undefined} thin label={`${q.title}: ${q.have} of ${q.need}`} />
                </div>
                <span className="num text-[13px] font-semibold text-[var(--fg3)]">
                  {q.have}/{q.need}
                  {q.unit ? ` ${q.unit}` : ""}
                </span>
              </div>
            </div>
            {done && !got ? (
              <button type="button" className="chest-btn shake" onClick={() => setClaimed((c) => [...c, q.id])} aria-label={`Claim ${q.reward.label}`}>
                <Img src={art(q.reward.art)} alt="" width={44} height={44} className="!w-11" />
                <span className="btn btn-main btn-sm !mb-0 !h-7 !px-2.5 !text-[11px]">Claim</span>
              </button>
            ) : (
              <span className="reward">
                <Img src={art(got ? "star" : q.reward.art)} alt="" width={40} height={40} className={cx(!done && "opacity-90")} />
                {got ? "Claimed" : q.reward.label}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
