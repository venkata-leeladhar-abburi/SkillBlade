"use client";

import { useState, type FormEvent } from "react";
import { Button, Chip, Icon, Note, Panel, PanelHead, RankEmblem } from "@/components/ui";
import { fmt, rankOf } from "@/lib/rank";
import type { Player, Role } from "@/lib/types";

const ROLES: { v: Role; label: string; text: string }[] = [
  { v: "player", label: "Player", text: "Plays missions and matches" },
  { v: "judge", label: "Judge", text: "Scores hand-ins with SB-W100" },
  { v: "admin", label: "Admin", text: "Runs the whole platform" },
];

export function PlayerAdmin({ p }: { p: Player }) {
  const [role, setRole] = useState<Role>(p.role);
  const [savedRole, setSavedRole] = useState<Role>(p.role);
  const [xp, setXp] = useState(p.xp);
  const [delta, setDelta] = useState("");
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [suspend, setSuspend] = useState<"no" | "confirm" | "yes">("no");

  const d = Number(delta);
  const deltaOk = delta.trim() !== "" && Number.isInteger(d) && d !== 0 && xp + d >= 0;
  const reasonOk = reason.trim().length >= 10;
  const preview = deltaOk ? rankOf({ ...p, xp: xp + d }) : null;
  const changesRank = preview && preview.key !== rankOf({ ...p, xp }).key;

  function adjust(e: FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!deltaOk || !reasonOk) return;
    setXp((x) => x + d);
    setLog((l) => [`${d > 0 ? "+" : ""}${d} XP · ${reason.trim()}`, ...l]);
    setDelta("");
    setReason("");
    setTried(false);
  }

  return (
    <div className="grid content-start gap-6">
      <Panel aria-labelledby="role-h">
        <PanelHead glyph="shield" tone="gold" id="role-h" title="Role" sub="What this account can open" />
        <fieldset className="grid gap-2 sm:grid-cols-3">
          <legend className="sr">Role</legend>
          {ROLES.map((r) => (
            <label key={r.v} className="pick relative !items-start">
              <input type="radio" name="role" checked={role === r.v} onChange={() => setRole(r.v)} />
              <span>
                <b className="block font-semibold">{r.label}</b>
                <span className="text-[13px] text-[var(--fg2)]">{r.text}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <div className="foot">
          <span className="meta" aria-live="polite">
            {role === savedRole ? `Current role: ${ROLES.find((r) => r.v === savedRole)?.label}` : "Not saved"}
          </span>
          <Button small disabled={role === savedRole} onClick={() => setSavedRole(role)}>
            Save role
          </Button>
        </div>
      </Panel>

      <form className="cc" onSubmit={adjust} noValidate aria-labelledby="xp-h">
        <PanelHead glyph="xp" id="xp-h" title="Adjust XP" sub={`Now ${fmt(xp)} XP · ${rankOf({ ...p, xp }).name}`} />
        <div className="grid gap-4 sm:grid-cols-[160px_minmax(0,1fr)]">
          <div className="field">
            <label htmlFor="xp-d">Change</label>
            <input id="xp-d" className="inp num" inputMode="numeric" placeholder="+60 or -60" value={delta} onChange={(e) => setDelta(e.target.value.replace(/[^\d-]/g, ""))} aria-invalid={tried && !deltaOk} />
            {tried && !deltaOk ? <span className="err">{xp + d < 0 ? "XP can't go below 0." : "Enter a whole number, not 0."}</span> : null}
          </div>
          <div className="field">
            <label htmlFor="xp-r">Reason (the player sees this)</label>
            <input id="xp-r" className="inp" value={reason} onChange={(e) => setReason(e.target.value)} aria-invalid={tried && !reasonOk} placeholder="e.g. Season 4 import missed one mission" />
            {tried && !reasonOk ? <span className="err">Write a reason of at least 10 characters.</span> : null}
          </div>
        </div>
        {preview ? (
          <p className="flex items-center gap-2 text-[14px] text-[var(--fg2)]">
            <RankEmblem rankKey={preview.key} size={22} />
            After: {fmt(xp + d)} XP · {preview.name}
            {changesRank ? <Chip tone="gold">Rank changes</Chip> : null}
          </p>
        ) : null}
        <div className="foot">
          <span className="meta">XP and ZP are separate. This never touches ZP.</span>
          <Button type="submit" small>
            Apply change
          </Button>
        </div>
        {log.length ? (
          <ul className="grid gap-1.5 border-t border-[var(--rule2)] pt-3 text-[13.5px]">
            {log.map((l, i) => (
              <li key={i} className="flex items-center gap-2">
                <Icon name="check" size="sm" className="text-[var(--green-ink)]" />
                {l}
              </li>
            ))}
          </ul>
        ) : null}
      </form>

      <Panel aria-labelledby="sus-h">
        <PanelHead glyph="lock" tone="steel" id="sus-h" title="Suspend" sub="Blocks sign-in, matches and hand-ins" />
        {suspend === "yes" ? (
          <Note tone="ember" icon="alert">
            <span>
              <b>{p.tag} is suspended.</b> Their scores stay on record and they are hidden from leaderboards.{" "}
              <button type="button" className="btn-text !inline" onClick={() => setSuspend("no")}>
                Lift suspension
              </button>
            </span>
          </Note>
        ) : suspend === "confirm" ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[14px]">Suspend {p.tag}? You can lift it any time.</span>
            <Button variant="ghost" small onClick={() => setSuspend("no")}>
              Cancel
            </Button>
            <Button variant="danger" small onClick={() => setSuspend("yes")}>
              Suspend
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[14px] text-[var(--fg2)]">Use for cheating, abuse, or a broken rule after a warning.</span>
            <Button variant="danger" small onClick={() => setSuspend("confirm")}>
              Suspend player
            </Button>
          </div>
        )}
      </Panel>
    </div>
  );
}
