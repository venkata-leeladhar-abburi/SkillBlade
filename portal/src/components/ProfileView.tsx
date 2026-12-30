import { Img } from "@/components/Img";
import Link from "next/link";
import { trophies } from "@/lib/achievements";
import { MATCHES, MATRIX, MISSIONS, MY_APPLICATION, SAMPLE_RESULT, player, scoreParts, tribe } from "@/lib/data";
import { HERO_ART } from "@/lib/rank-art";
import { MISSION_RANKS, SB_W100, SKILLS, fmt, nextRank, rankOf } from "@/lib/rank";
import type { Player } from "@/lib/types";
import type { CSSProperties } from "react";
import { Gates } from "./Gates";
import { RatingBand } from "./RatingBand";
import { TrophyRoom } from "./TrophyRoom";
import { ButtonLink, College, Empty, Icon, RankEmblem, SampleTag, XpTrack, ZpDelta, cx } from "./ui";
import { zpText } from "@/lib/standings";

const PART: Record<string, string> = { brief: "Answering the brief", ia: "Information architecture", visual: "Visual design", ux: "UX", content: "Content", technical: "Technical build", polish: "Polish" };

const SEASONS = [
  { s: "Season 5", note: "Starts 1 Jan. XP and ZP carry over", rec: "Next" },
  { s: "Season 4", note: "First season · +498 XP", rec: "1–0" },
];

/** The crest a score earns: winged gold from 85, laurel from 70, plain steel below. */
const crest = (n: number) => (n >= 85 ? "gold" : n >= 70 ? "green" : "steel");

/** Profile: who the player is and what comes next beside their class art, then three gates for achievements, projects and matches. */
export function ProfileView({ p, isMe }: { p: Player; isMe: boolean }) {
  const nx = nextRank(p);
  const rank = rankOf(p);
  const strongest = MATRIX.reduce((b, m) => Math.max(b, m.value), 0);
  const applied = isMe && p.tribeStatus === "applied" ? tribe(MY_APPLICATION.tribe) : null;
  const matches = MATCHES.filter((m) => m.status === "done" && (m.a === p.id || m.b === p.id));
  const projects = isMe ? MISSIONS.filter((m) => m.status === "done") : MISSIONS.filter((m) => m.skill === p.skills[0]).slice(0, 2);
  const best = projects.reduce((b, m) => Math.max(b, m.score ?? 80), 0);
  const items = trophies(p, isMe);
  const won = items.filter((t) => t.won).length;
  const need = nx ? [nx.xpLeft ? `${nx.xpLeft} XP` : "", nx.missionsLeft ? `${nx.missionsLeft} more mission${nx.missionsLeft === 1 ? "" : "s"}` : "", nx.sRankLeft ? `${nx.sRankLeft} S-rank` : ""].filter(Boolean).join(" and ") : "";

  const projectRoom = (
    <div className="grid gap-8">
      {projects.length ? (
        <ul className="ch-list">
          {projects.map((m) => {
            const score = m.score ?? 80;
            const parts = scoreParts(m.id, score);
            const rows = SB_W100.map((c) => ({ k: c.key, f: (parts[c.key] ?? 0) / c.weight })).toSorted((a, b) => b.f - a.f);
            const body = (
              <>
                <span className={cx("ch-crest", crest(score))}>
                  <Img src={`/kingdom/crest-${crest(score)}.webp`} alt="" width={760} height={620} />
                  <b className="num">
                    {score}
                    <small>of 100</small>
                  </b>
                </span>
                <span className="ch-main">
                  <span className="ch-k">
                    {MISSION_RANKS[m.rank].name} · {SKILLS[m.skill].short}
                  </span>
                  <b className="ch-t">{m.title}</b>
                  <span className="ch-for">For {m.client.split(",")[0]}</span>
                  <span className="ch-notes">
                    <span>
                      <i>Strongest</i>
                      {PART[rows[0].k]}
                    </span>
                    <span>
                      <i>Work on</i>
                      {PART[rows[rows.length - 1].k]}
                    </span>
                  </span>
                  {m.id === SAMPLE_RESULT.missionId ? <q className="ch-q">{SAMPLE_RESULT.worked}</q> : null}
                  {isMe ? (
                    <span className="ch-go">
                      Result and feedback
                      <Icon name="arrow" size="sm" />
                    </span>
                  ) : null}
                </span>
              </>
            );
            return (
              <li key={m.id}>
                {isMe ? (
                  <Link className="charter" href={`/missions/${m.id}/result`}>
                    {body}
                  </Link>
                ) : (
                  <div className="charter">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty glyph="trophy" title="No public projects yet" />
      )}

      <section aria-labelledby="mx-h" className="mx">
        <header className="tr-head">
          <h2 id="mx-h" className="h-sec">
            Judged skills
          </h2>
          <SampleTag />
        </header>
        <ul className="on-dark">
          {MATRIX.map((m) => {
            const on = m.state === "evaluated";
            return (
              <li key={m.name} className={cx(!on && "off", on && m.value === strongest && "top")} style={{ "--v": on ? m.value / 100 : 0.62 } as CSSProperties}>
                <span className="mx-rack">
                  <span className="mx-blade">
                    {on ? (
                      <b className="num">
                        {m.value}
                        <small className="sr"> of 100</small>
                      </b>
                    ) : (
                      <b>
                        <Icon name="lock" size="sm" />
                        <span className="sr">Not scored yet</span>
                      </b>
                    )}
                    <i aria-hidden="true" />
                  </span>
                </span>
                <Img src="/kingdom/hilt-gold.webp" alt="" width={300} height={270} />
                <span className="mx-n">{m.name}</span>
                <span className="mx-f">{m.from}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );

  const matchRoom = (
    <div className="grid gap-8">
      <RatingBand p={p} />
      <div className="mt-row">
        <section aria-labelledby="lm-h">
          <h2 id="lm-h" className="h-sec">
            Latest matches
          </h2>
          {matches.length ? (
            <ul className="mt-list">
              {matches.map((m) => {
                const mine = m.a === p.id;
                const opp = player(mine ? m.b : m.a);
                const w = m.winner === p.id;
                return (
                  <li key={m.id}>
                    <Link href={`/arena/matches/${m.id}`} className={cx("mt", w && "won")}>
                      <span className="mt-r">{w ? "Won" : "Lost"}</span>
                      <span className="mt-w">
                        <b>vs {opp.tag}</b>
                        <span>
                          {opp.college} · {m.brief} · {m.when.split(" · ")[0]}
                        </span>
                      </span>
                      <span className="mt-s num">
                        {mine ? m.scoreA : m.scoreB}–{mine ? m.scoreB : m.scoreA}
                      </span>
                      <ZpDelta v={w ? m.zp : -m.zp} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty glyph="arena" title="No matches yet" />
          )}
        </section>
        {isMe ? (
          <section aria-labelledby="se-h">
            <h2 id="se-h" className="h-sec">
              Seasons
            </h2>
            <ol className="se-list">
              {SEASONS.map((s) => (
                <li key={s.s}>
                  <b>{s.s}</b>
                  <span>{s.note}</span>
                  <em className="num">{s.rec}</em>
                </li>
              ))}
            </ol>
          </section>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className="pf">
      <section className="cc ph" aria-labelledby="pf-h">
        <div className="ph-in">
          <p className="ph-col">
            <College name={p.college} />
            <span className="lab">{p.year}</span>
          </p>
          <h1 id="pf-h" style={{ "--n": Math.max(6, p.tag.length) } as CSSProperties}>
            <RankEmblem player={p} size={96} />
            {p.tag}
          </h1>
          <p className="ph-s">
            {p.skills.map((s) => SKILLS[s].name).join(" and ")}
            {applied ? <b> · Applied to {applied.name}</b> : null}
          </p>
          <dl className="ph-n on-dark">
            <div>
              <dt>XP</dt>
              <dd className="num">{fmt(p.xp)}</dd>
            </div>
            <div>
              <dt>ZP</dt>
              <dd className="num">{zpText(p)}</dd>
            </div>
            <div>
              <dt>Global</dt>
              <dd className="num">#{p.globalXp}</dd>
            </div>
          </dl>
          <XpTrack xp={p.xp} player={p} />
          <div className="ph-f">
            <p>
              <b>{nx ? `Next: ${nx.rank.name}` : "Top rank reached"}</b>
              {need ? <span className="num">{need} to go</span> : null}
            </p>
            <div className="ph-go">
              {isMe ? (
                <>
                  <ButtonLink href="/profile/rank-card" variant="main" small>
                    Rank Card
                    <Icon name="arrow" size="sm" />
                  </ButtonLink>
                  <ButtonLink href="/settings" variant="ghost" small>
                    <Icon name="edit" size="sm" />
                    Edit profile
                  </ButtonLink>
                </>
              ) : (
                <ButtonLink href="/arena/duel" variant="main">
                  <Icon name="sword" size="sm" />
                  Challenge
                </ButtonLink>
              )}
            </div>
          </div>
        </div>
        {/* The Elite jacket is printed "Blader 2", so everyone else gets a crop without the name. */}
        <figure className={cx("ph-art", rank.key, p.tag === "Blader 2" && "named")} aria-hidden="true">
          <span>
            <Img src={HERO_ART[rank.key]} alt="" width={573} height={666} />
          </span>
          <figcaption>
            <b>{rank.name}</b>
            <span>{isMe ? "Your class" : "Class"} · Season 5</span>
          </figcaption>
        </figure>
      </section>

      <Gates
        gates={[
          { id: "achievements", label: "Achievements", value: String(won), unit: `of ${items.length} won`, note: won < items.length ? `${items.length - won} left to win` : "All won", content: <TrophyRoom items={items} /> },
          { id: "projects", label: "Projects", value: String(projects.length), unit: "judged", note: projects.length ? `Best score ${best}` : "None yet", content: projectRoom },
          { id: "matches", label: "Matches", value: `${p.wins}–${p.losses}`, unit: "won–lost", note: p.wins + p.losses ? `${Math.round((p.wins / (p.wins + p.losses)) * 100)}% win rate` : "First match waiting", content: matchRoom },
        ]}
      />
    </div>
  );
}
