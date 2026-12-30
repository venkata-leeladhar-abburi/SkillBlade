import { Img } from "@/components/Img";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { placeAt } from "@/lib/standings";
import { ZP_DRAW, ZP_LOSS, ZP_WIN, fmt } from "@/lib/rank";
import type { Player } from "@/lib/types";
import { Icon, cx } from "./ui";

const vars = (o: Record<string, string | number>) => o as CSSProperties;

/**
 * Arena band: how player stats look everywhere. A coloured plate holds the one number that matters,
 * then black cells each show what a number means (swords, a ladder, a bar), with one plain line under it.
 * `compact` fits inside cards, `split` keeps the plate beside a single cell. Leave `lead` out for the black cells alone.
 */
export function Band({ lead, children, compact, split, cols = 2 }: { lead?: ReactNode; children: ReactNode; compact?: boolean; split?: boolean; cols?: number }) {
  return (
    <div className={cx("rb-c", compact && "sm", split && "sm split", !lead && "bare")}>
      <div className="rb on-dark">
        {lead}
        <dl className="rb-stats" style={vars({ "--cols": cols })}>
          {children}
        </dl>
      </div>
    </div>
  );
}

export function BandLead({ k, children, moves, art = "/poster-art/arena-gate.webp", tone }: { k: string; children: ReactNode; moves?: ReactNode; art?: string; tone?: "gold" }) {
  return (
    <div className={cx("rb-now", tone)}>
      <Img src={art} alt="" className={art.includes("crest") ? "crest-art" : undefined} />
      <div className="rb-lead">
        <p className="rb-k">{k}</p>
        <p className="rb-big">{children}</p>
      </div>
      {moves ? <p className="rb-moves num">{moves}</p> : null}
    </div>
  );
}

export function BandCell({ k, children, note, className }: { k: string; children: ReactNode; note?: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <dt className="rb-k">{k}</dt>
      <dd>
        {children}
        {note ? <small className="num">{note}</small> : null}
      </dd>
    </div>
  );
}

/** One sword per rated duel: green for a win, grey for a loss. */
export function Swords({ wins, losses }: { wins: number; losses: number }) {
  const games = wins + losses;
  const row = games ? Math.ceil(games / Math.ceil(games / 12)) : 1; // even rows, never one sword alone
  return (
    <span className="rb-blades" style={vars({ "--row": row })} aria-hidden="true">
      {Array.from({ length: games }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" className={cx(i < wins && "won")} style={vars({ "--i": Math.min(i, 12) })}>
          <use href="#g-sword" />
        </svg>
      ))}
    </span>
  );
}

/** The players just above and below, with you in gold. */
export function Ladder({ rows }: { rows: { id: string; n: number; name: string; college?: string; points: number; me?: boolean }[] }) {
  return (
    <ol className="rb-ladder">
      {rows.map((r) => (
        <li key={r.id} className={cx(r.me && "me")}>
          <b className="num">#{r.n}</b>
          <span>
            {r.me ? r.name : <Link href={`/players/${r.id}`}>{r.name}</Link>}
            {r.college ? <small>{r.college}</small> : null}
          </span>
          <span className="num">{fmt(r.points)}</span>
        </li>
      ))}
    </ol>
  );
}

/** Progress to a goal. `gain` is the part you are about to earn, shown in gold. */
export function BandBar({ now, gain = 0, goal, label }: { now: number; gain?: number; goal: number; label: string }) {
  const at = Math.min(1, now / goal);
  const to = Math.min(1, (now + gain) / goal);
  return (
    <span className="rb-bar" role="img" aria-label={label} style={vars({ "--p": at, "--g": to - at })}>
      <i />
      {gain ? <i className="gain" /> : null}
    </span>
  );
}

/** Player figures. 5.2 draws five whole figures and a fifth of the next. */
export function Heads({ n, empty }: { n: number; empty?: boolean }) {
  return (
    <span className={cx("rb-heads", empty && "vacant")} aria-hidden="true">
      {Array.from({ length: Math.ceil(n) }, (_, i) => (
        <svg key={i} viewBox="0 0 20 24" style={vars({ "--f": Math.min(1, n - i) })}>
          <path d="M10 2.2a4.6 4.6 0 1 1 0 9.2 4.6 4.6 0 0 1 0-9.2ZM1.8 22c0-5 3.4-8.2 8.2-8.2s8.2 3.2 8.2 8.2Z" />
        </svg>
      ))}
    </span>
  );
}

/** What the next rated duel does to a rating and a place. */
export function DuelOutcomes({ p }: { p: Player }) {
  const rows = [
    { k: "Win", d: ZP_WIN, c: "up" },
    { k: "Draw", d: ZP_DRAW, c: "" },
    { k: "Loss", d: ZP_LOSS, c: "down" },
  ];
  return (
    <div className="rb-out on-dark">
      <dl>
        {rows.map((r) => (
          <div key={r.k} className={r.c}>
            <dt>{r.k}</dt>
            <dd className="num">
              <b>
                {r.d > 0 ? "+" : "−"}
                {Math.abs(r.d)}
              </b>
              <span>{fmt(p.zp + r.d)} ZP</span>
              <span>#{placeAt(p.zp + r.d, p.id)}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** "↑ 18 last match" */
export function LastMatch({ d }: { d: number }) {
  return (
    <span className={d >= 0 ? "up" : "down"}>
      <Icon name={d >= 0 ? "up" : "down"} size="sm" />
      {Math.abs(d)} last match
    </span>
  );
}
