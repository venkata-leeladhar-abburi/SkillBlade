import type { CSSProperties } from "react";
import { ME } from "@/lib/data";
import { ZP_START, fmt } from "@/lib/rank";
import { boardOf, toPass } from "@/lib/standings";
import type { Player } from "@/lib/types";
import { Band, BandCell, BandLead, Ladder, LastMatch, Swords } from "./Band";
import { CountUp } from "./Motion";

const R = 34;
const RING = 2 * Math.PI * R;

/** Arena rating band: the rating, record as swords, win rate as a ring and the players just above and below. */
export function RatingBand({ p: who = ME }: { p?: Player }) {
  const games = who.wins + who.losses;
  const rate = Math.round((who.wins / Math.max(1, games)) * 100);
  const board = boardOf("zp");
  const at = board.findIndex((p) => p.id === who.id);
  const near = at < 0 ? [] : [at - 1, at, at + 1].filter((i) => i >= 0 && i < board.length);
  const pass = at < 0 ? null : toPass(who, "zp", board);
  const since = who.zp - (who.startZp ?? ZP_START);

  return (
    <Band
      cols={3}
      lead={
        <BandLead
          k="ZP rating"
          moves={
            <>
              {who.zpDelta ? <LastMatch d={who.zpDelta} /> : null}
              <span>
                {since >= 0 ? "+" : "−"}
                {Math.abs(since)} since {who.since}
              </span>
            </>
          }
        >
          <CountUp value={who.zp} ms={1000} delay={200} />
        </BandLead>
      }
    >
      <BandCell k="Record" note={games ? `${who.wins} ${who.wins === 1 ? "win" : "wins"}, ${who.losses} ${who.losses === 1 ? "loss" : "losses"}` : "No rated duels yet"}>
        <b className="num">
          {who.wins}–{who.losses}
        </b>
        <Swords wins={who.wins} losses={who.losses} />
      </BandCell>

      <BandCell k="Win rate" note={`${games} rated duel${games === 1 ? "" : "s"}`} className="rate">
        <span className="rb-ring">
          <svg viewBox="0 0 84 84" aria-hidden="true">
            <circle cx="42" cy="42" r={R} />
            <circle className="v" cx="42" cy="42" r={R} strokeDasharray={RING} style={{ "--full": RING, "--off": RING * (1 - rate / 100) } as CSSProperties} />
          </svg>
          <b className="num">
            {rate}
            <i>%</i>
          </b>
        </span>
      </BandCell>

      <BandCell k="Global ZP" note={at < 0 ? "Opens with the first rated duel" : pass ? `${fmt(pass.need)} ZP to pass ${pass.above.tag}` : "Top of the board"} className="place">
        <Ladder rows={near.map((i) => ({ id: board[i].id, n: i + 1, name: board[i].id === ME.id ? "You" : board[i].tag, college: board[i].college, points: board[i].zp, me: board[i].id === who.id }))} />
      </BandCell>
    </Band>
  );
}
