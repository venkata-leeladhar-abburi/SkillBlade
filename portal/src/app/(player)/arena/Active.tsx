import { Img } from "@/components/Img";
import Link from "next/link";
import { Flecks, Live } from "@/components/Live";
import { Avatar, Icon, avatarTone } from "@/components/ui";
import { MATCHES, PLAYERS, SEASON } from "@/lib/data";
import { boardOf } from "@/lib/standings";
import { Score } from "./Results";
import "./active.css";

const SHOWN = 4;

/** How many players are active in the Arena, and the colleges they come from. The number stands on the podium of the hall;
 *  each college opens the ZP board with only its players. Every number is counted from the players and matches. */
export function Active() {
  const active = boardOf("zp");
  const building = MATCHES.filter((m) => m.status === "live").length * 2;
  const by = Map.groupBy(active, (p) => p.college);
  // most players first; on a tie, the college with the best placed player
  const colleges = [...by].toSorted((a, b) => b[1].length - a[1].length);
  return (
    <section className="ac on-dark" aria-labelledby="ac-h">
      <Live />
      <div className="ac-pic" aria-hidden="true">
        <Img className="ac-hall" src="/season/z-hall.webp" alt="" width={2000} height={833} fetchPriority="high" />
        <Score n={active.length} who="you" />
        <Flecks n={24} />
      </div>
      <div className="ac-in">
        <header>
          <h2 id="ac-h">
            <span className="sr">{active.length} </span>Active players
          </h2>
          {building ? (
            <p className="ac-live">
              <b>{building}</b> building now
            </p>
          ) : null}
          <p>
            Out of {PLAYERS.length} players. Active means a rated match in Season {SEASON.number - 1}.
          </p>
        </header>
        <ul>
          {colleges.slice(0, SHOWN).map(([name, players]) => (
            <li key={name}>
              <Link href={`/leaderboard?${new URLSearchParams({ tab: "zp", college: name })}`}>
                <Icon name="college" size="lg" />
                <b>{name}</b>
                <span className="ac-av" aria-hidden="true">
                  {players.slice(0, 5).map((p) => (
                    <Avatar key={p.id} tag={p.tag} tone={avatarTone(p)} size={38} />
                  ))}
                </span>
                <span className="ac-n">
                  <b>{players.length}</b> {players.length === 1 ? "player" : "players"}
                </span>
                <Icon name="arrow" size="sm" />
              </Link>
            </li>
          ))}
        </ul>
        {colleges.length > SHOWN ? (
          <Link href="/leaderboard?tab=zp" className="ac-more">
            {colleges.length - SHOWN} more colleges
          </Link>
        ) : null}
      </div>
    </section>
  );
}
