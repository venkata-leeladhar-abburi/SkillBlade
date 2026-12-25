"use client";

import { useState } from "react";
import { Avatar, Button, Chip } from "@/components/ui";
import type { Application } from "@/lib/admin-data";

const TONE = { new: "dim", trial: "gold", accepted: "green", declined: "ember" } as const;
const LABEL = { new: "New", trial: "On trial", accepted: "Accepted", declined: "Declined" } as const;

export function Applications({ apps, names, tribes }: { apps: Application[]; names: Record<string, string>; tribes: Record<string, string> }) {
  const [list, setList] = useState(apps);
  const set = (id: string, status: Application["status"]) => setList((l) => l.map((a) => (a.id === id ? { ...a, status } : a)));
  return (
    <ul className="rows">
      {list.map((a) => (
        <li key={a.id} className="flex-wrap">
          <Avatar tag={names[a.player]} size={34} />
          <span className="grow min-w-[200px]">
            <span className="t">
              {names[a.player]} → {tribes[a.tribe]}
            </span>
            <span className="block text-[13px] text-[var(--fg2)]">{a.why}</span>
            <a href={a.link} target="_blank" rel="noreferrer noopener" className="text-[13px] !text-[var(--gold-ink)] !underline underline-offset-2">
              Best work<span className="sr"> (opens in a new tab)</span>
            </a>
          </span>
          <Chip tone={TONE[a.status]}>{LABEL[a.status]}</Chip>
          <span className="flex gap-2">
            {a.status === "new" ? (
              <Button small variant="ghost" onClick={() => set(a.id, "trial")}>
                Invite to trial
              </Button>
            ) : null}
            {a.status === "trial" ? (
              <Button small onClick={() => set(a.id, "accepted")}>
                Accept
              </Button>
            ) : null}
            {a.status === "new" || a.status === "trial" ? (
              <Button small variant="danger" onClick={() => set(a.id, "declined")}>
                Decline
              </Button>
            ) : (
              <button type="button" className="btn-text" onClick={() => set(a.id, "new")}>
                Undo
              </button>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
