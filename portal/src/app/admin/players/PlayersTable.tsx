"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { Avatar, Empty, Icon, RankEmblem, avatarTone } from "@/components/ui";
import { RANKS, SKILLS, fmt, rankOf } from "@/lib/rank";
import type { Player, RankKey } from "@/lib/types";

export function PlayersTable({ players }: { players: Player[] }) {
  const [q, setQ] = useState("");
  const [rank, setRank] = useState<"all" | RankKey>("all");
  const [role, setRole] = useState<"all" | Player["role"]>("all");
  const dq = useDeferredValue(q.trim().toLowerCase());

  const list = players.filter(
    (p) =>
      (!dq || p.tag.toLowerCase().includes(dq) || p.name.toLowerCase().includes(dq) || p.playerId.toLowerCase().includes(dq) || p.college.toLowerCase().includes(dq)) &&
      (rank === "all" || rankOf(p).key === rank) &&
      (role === "all" || p.role === role),
  );

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Icon name="search" size="sm" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--fg3)]" />
          <label htmlFor="pl-q" className="sr">
            Search players
          </label>
          <input id="pl-q" className="inp !pl-9" type="search" placeholder="Player name, real name, ID or college" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <label htmlFor="pl-rank" className="sr">
          Rank
        </label>
        <select id="pl-rank" className="inp !w-auto" value={rank} onChange={(e) => setRank(e.target.value as "all" | RankKey)}>
          <option value="all">All ranks</option>
          {RANKS.map((r) => (
            <option key={r.key} value={r.key}>
              {r.name}
            </option>
          ))}
        </select>
        <label htmlFor="pl-role" className="sr">
          Role
        </label>
        <select id="pl-role" className="inp !w-auto" value={role} onChange={(e) => setRole(e.target.value as "all" | Player["role"])}>
          <option value="all">All roles</option>
          <option value="player">Players</option>
          <option value="judge">Judges</option>
          <option value="admin">Admins</option>
        </select>
      </div>
      <p className="meta" aria-live="polite">
        Showing {list.length} of {players.length} sample players
      </p>

      {list.length ? (
        <div className="cc !p-0">
          <div className="tbl-wrap">
            <table className="tbl">
              <caption className="sr">Players</caption>
              <thead>
                <tr>
                  <th className="!pl-5 !pt-4">Player</th>
                  <th className="hidden !pt-4 lg:table-cell">Real name</th>
                  <th className="hidden !pt-4 md:table-cell">College</th>
                  <th className="hidden !pt-4 sm:table-cell">Skills</th>
                  <th className="r !pt-4">XP</th>
                  <th className="r hidden !pt-4 sm:table-cell">ZP</th>
                  <th className="r !pr-5 !pt-4">
                    <span className="sr">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id}>
                    <td className="!pl-5">
                      <span className="who">
                        <Avatar tag={p.tag} tone={avatarTone(p)} size={32} />
                        <span className="min-w-0">
                          <b>{p.tag}</b>
                          <small className="num">{p.playerId}</small>
                        </span>
                      </span>
                    </td>
                    <td className="hidden text-[var(--fg2)] lg:table-cell">{p.name}</td>
                    <td className="hidden text-[var(--fg2)] md:table-cell">{p.college}</td>
                    <td className="hidden text-[var(--fg2)] sm:table-cell">{p.skills.map((s) => SKILLS[s].short).join(", ")}</td>
                    <td className="r z">
                      <span className="inline-flex items-center gap-2">
                        <RankEmblem player={p} size={20} />
                        {fmt(p.xp)}
                      </span>
                    </td>
                    <td className="r z hidden sm:table-cell">{fmt(p.zp)}</td>
                    <td className="r !pr-5">
                      <Link href={`/admin/players/${p.id}`} className="btn btn-ghost btn-sm">
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="cc quiet">
          <Empty glyph="user" title="No players found" action={<button type="button" className="btn-text" onClick={() => { setQ(""); setRank("all"); setRole("all"); }}>Clear search</button>}>
            Check the spelling, or search by Player ID.
          </Empty>
        </div>
      )}
    </div>
  );
}
