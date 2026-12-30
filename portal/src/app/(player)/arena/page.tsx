import type { Metadata } from "next";
import { ButtonLink, College, Icon, PageHead, Panel, PanelHead, RankEmblem, SampleTag } from "@/components/ui";
import { RatingBand } from "@/components/RatingBand";
import { MATCHES, ME, player } from "@/lib/data";
import { SKILLS, ZP_DRAW } from "@/lib/rank";
import { Active } from "./Active";
import { FaceOff } from "./FaceOff";
import { Formats } from "./Formats";
import { NextTime } from "./NextTime";
import { Results } from "./Results";
import "./arena.css";

export const metadata: Metadata = { title: "Arena" };

/** "Today · 7:00 pm" -> the day word and the clock */
function startOf(when: string) {
  const [day, clock = ""] = when.split(" · ");
  const [, h = "0", m = "0", half] = clock.match(/(\d+):(\d+) (am|pm)/) ?? [];
  return { day, hour: (Number(h) % 12) + (half === "pm" ? 12 : 0), minute: Number(m) };
}

export default function Arena() {
  const mine = MATCHES.filter((m) => m.a === ME.id || m.b === ME.id);
  const history = mine.filter((m) => m.status === "done");
  const next = mine.find((m) => m.status === "scheduled");
  const others = MATCHES.filter((m) => !mine.includes(m));
  const played = ME.wins + ME.losses;
  const around = [...others.filter((m) => m.status === "live"), ...others.filter((m) => m.status === "judging"), ...others.filter((m) => m.status === "done")].slice(0, 3);
  // your own results first, then the newest of everyone else
  const latest = [...history, ...others.filter((m) => m.status === "done" && !around.includes(m))].slice(0, 4);

  return (
    <>
      <PageHead title="Arena" lede="Same brief, same clock, two builders. Judges score both entries without names. Rated matches move your ZP; XP is never lost." action={<SampleTag />} />

      <Active />

      {next ? (
        <section className="nx" aria-labelledby="up-h">
          <FaceOff
            me={ME}
            rival={player(next.a === ME.id ? next.b : next.a)}
            size="lg"
            mid={
              <>
                <h2 id="up-h">Your next duel</h2>
                <NextTime {...startOf(next.when)} />
              </>
            }
          >
            <div className="nx-foot">
              <div className="nx-what">
                <b>Build Duel · {SKILLS[next.skill].short}</b>
                <p>30 minutes to build. The brief stays sealed until you both press Ready. The room opens 15 minutes before.</p>
              </div>
              <dl className="nx-stake" aria-label="ZP at stake">
                <div className="win">
                  <dt>Win</dt>
                  <dd>+{next.zp}</dd>
                </div>
                <div>
                  <dt>Draw</dt>
                  <dd>+{ZP_DRAW}</dd>
                </div>
                <div className="loss">
                  <dt>Loss</dt>
                  <dd>−{next.zp}</dd>
                </div>
              </dl>
              <ButtonLink href="/arena/duel" variant="main">
                Open the duel room
                <Icon name="arrow" size="sm" />
              </ButtonLink>
            </div>
          </FaceOff>
        </section>
      ) : null}

      <div className="ar-two">
        <Panel aria-labelledby="zp-h">
          <PanelHead glyph="zp" tone="gold" id="zp-h" title="Your rating" sub={`Started at 2,000 · ${ME.since}`} />
          <RatingBand />
          <div className="foot">
            <ButtonLink href="/arena/duel" variant="ghost">
              <Icon name="target" size="sm" />
              Challenge a player
            </ButtonLink>
            <ButtonLink href="/arena/duel">
              Find a Build Duel
              <Icon name="arrow" size="sm" />
            </ButtonLink>
          </div>
        </Panel>

        <aside className="ar-now" aria-labelledby="live-h">
          <h2 id="live-h">Around the arena</h2>
          <ul>
            {around.map((m) => {
              const a = player(m.a);
              const b = player(m.b);
              const won = m.winner ? player(m.winner) : null;
              return (
                <li key={m.id} data-s={m.status}>
                  <p className="now-st">
                    <span>{m.status === "live" ? "Live" : m.status === "judging" ? "Being judged" : "Just finished"}</span>
                    {m.mode === "duel" ? "Build Duel" : "Standard Battle"} · {SKILLS[m.skill].short}
                  </p>
                  <p className="now-vs">
                    {[a, b].map((p, i) => (
                      <span key={p.id}>
                        {i ? <i className="sr">versus </i> : null}
                        <RankEmblem player={p} size={36} />
                        <b>{p.tag}</b>
                        <College name={p.college} plain />
                      </span>
                    ))}
                  </p>
                  {won ? (
                    <p className="now-res">
                      {won.tag} won, {Math.max(m.scoreA ?? 0, m.scoreB ?? 0)} to {Math.min(m.scoreA ?? 0, m.scoreB ?? 0)}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <p className="now-foot">Live matches stream on the Skill Blade HQ Discord.</p>
        </aside>
      </div>

      <section aria-labelledby="formats-h" className="ar-sec">
        <div className="ar-top">
          <h2 id="formats-h">Match formats</h2>
          <p>One is open to you. Three more to climb to.</p>
        </div>
        <div className="ar-row">
          <Formats me={ME} />
        </div>
      </section>

      <section aria-labelledby="hist-h" className="ar-sec">
        <div className="ar-top">
          <h2 id="hist-h">Latest results</h2>
          <p>
            {played ? `You have played ${played} rated ${played === 1 ? "match" : "matches"}` : "Your first result will show here"}
          </p>
        </div>
        <div className="ar-row">
          <Results meId={ME.id} matches={latest} />
        </div>
      </section>
    </>
  );
}
