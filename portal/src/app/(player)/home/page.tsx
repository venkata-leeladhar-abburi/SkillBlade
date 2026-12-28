import { Img } from "@/components/Img";
import "./home.css";
import type { Metadata } from "next";
import Link from "next/link";
import { FeedActions } from "@/components/FeedPost";
import { Band, BandCell, Swords } from "@/components/Band";
import { ZpDial, ZpStakes } from "@/components/Meters";
import { seasonLine } from "@/components/Shell";
import { Live } from "@/components/Live";
import { Avatar, ButtonLink, Groove, Icon, MissionRankMark, RankEmblem, SampleTag, SkillTag, XpTrack, avatarTone } from "@/components/ui";
import { FEED, MATCHES, ME, MISSIONS, PLAYERS, SEASON, TRIBES, player, tribe } from "@/lib/data";
import type { FeedItem } from "@/lib/types";
import { championOf } from "@/lib/champions";
import { SKILLS, ZP_DRAW, ZP_LOSS, ZP_WIN, ago, fmt, nextRank, rankOf, timeLimit } from "@/lib/rank";
import { placeAt, toPass } from "@/lib/standings";

import { ZLive } from "./ZLive";

export const metadata: Metadata = { title: "Home" };

const RANK_ART: Record<string, string> = {
  challenger: "/poster-art/rank-challenger.webp",
  blader: "/poster-art/rank-blader.webp",
  rider: "/poster-art/rank-rider.webp",
  elite: "/poster-art/rank-elite.webp",
};

/** Each rank's own world, for a rank-up post. */
const RANK_WORLD: Record<string, string> = { challenger: "/worlds/moor.webp", blader: "/worlds/forge.webp", rider: "/worlds/sky.webp", elite: "/worlds/court.webp" };

/** The picture that belongs to a feed post: its mission, the rank reached, the tribe's flag, or the season. */
const POST_ART: Record<string, { img: string; at?: string }> = {
  f3: { img: "/mission-art/real/clinic-booking-card.webp" },
  f4: { img: "/mission-art/real/table-booking-card.webp" },
  f5: { img: "/tribes/flag-green-greats.webp", at: "50% 34%" },
  f6: { img: "/mission-art/real/menu-card-card.webp" },
};
function postArt(f: FeedItem) {
  if (f.kind === "rankup") return { img: RANK_WORLD[rankOf(player(f.who)).key], at: "50% 46%" };
  return POST_ART[f.id];
}

export default function Home() {
  const r = rankOf(ME);
  const nx = nextRank(ME);
  const open = MISSIONS.find((m) => m.status === "progress");
  const duel = MATCHES.find((m) => m.status === "scheduled" && (m.a === ME.id || m.b === ME.id));
  const rival = duel ? player(duel.a === ME.id ? duel.b : duel.a) : null;
  const top = PLAYERS.toSorted((a, b) => b.xp - a.xp).slice(0, 5);
  const women = PLAYERS.filter((p) => p.women).toSorted((a, b) => b.xp - a.xp);
  const applied = ME.tribeStatus === "applied" ? tribe("green-greats") : null;
  const [ga, gb] = TRIBES;

  return (
    <div className="home-grid hm">
      <h1 className="sr">Home</h1>

      {/* Player hero: rank road + numbers + rank art */}
      <section className="cc hero a-hero" aria-label="Your progress">
        <div className="grid min-w-0 content-start gap-5">
          <div className="who-row">
            <RankEmblem player={ME} size={76} />
            <div className="min-w-0 flex-1">
              <p className="lab">Welcome back</p>
              <p className="name mt-1">{ME.tag}</p>
              <p className="meta num mt-2">
                {ME.playerId} · {r.name}
              </p>
            </div>
            <div className="rc-link">
              <ButtonLink href="/profile/rank-card" variant="ghost" small>
                Rank Card
                <Icon name="arrow" size="sm" />
              </ButtonLink>
            </div>
          </div>
          <XpTrack xp={ME.xp} player={ME} />
          {nx ? (
            <p className="text-[15px] text-[var(--fg2)]">
              <b className="text-[var(--fg)]">Next: {nx.rank.name}.</b> {nx.xpLeft ? <span className="num">{fmt(nx.xpLeft)} more XP</span> : null}
              {nx.xpLeft && nx.missionsLeft ? " and " : null}
              {nx.missionsLeft ? `${nx.missionsLeft} more mission${nx.missionsLeft > 1 ? "s" : ""}` : null} to rank up.
            </p>
          ) : null}
          <div className="hm-zp-h">
            <h2 className="sc-kick">ZP rating</h2>
            <ZpStakes />
          </div>
          <div className="hero-zp">
            <ZpDial p={ME} size="mini" />
            <div className="grid min-w-0 content-center gap-4">
              <Band compact>
                <BandCell k="Record" note={`${ME.wins} wins, ${ME.losses} losses`}>
                  <b className="num">
                    {ME.wins}–{ME.losses}
                  </b>
                  <Swords wins={ME.wins} losses={ME.losses} />
                </BandCell>
                <BandCell k="Global place">
                  <ul className="rb-places">
                    {(["zp", "xp"] as const).map((by) => {
                      const pass = toPass(ME, by);
                      return (
                        <li key={by}>
                          <b className="num">#{by === "zp" ? ME.globalZp : ME.globalXp}</b>
                          <span>
                            {by.toUpperCase()}
                            <small className="num">{pass ? `${fmt(pass.need)} to pass ${pass.above.tag}` : "Top of the board"}</small>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </BandCell>
              </Band>
            </div>
          </div>
        </div>
        <figure className="portrait m-0" aria-hidden="true">
          <Img src={RANK_ART[r.key]} alt="" width={420} height={600} />
          <figcaption className="plate">
            <b>{r.name}</b>
            <span>Your class · Season 5</span>
          </figcaption>
        </figure>
      </section>

      {/* Season */}
      <section className="hm-card hm-season" aria-labelledby="season-h">
        <div className="hm-pic grow lv">
          <Live />
          <Img src="/season/season-5.webp" alt="The golden number 5, gate of the Season 5 arena" width={1600} height={1067} />
        </div>
        <div className="hm-in">
          <div>
            <p className="hm-k num">{seasonLine()} · 1 Jan 2027</p>
            <h2 id="season-h" className="hm-blade">
              {SEASON.name}
            </h2>
          </div>
          <p className="hm-t">Your XP, ZP and history from Seasons 1 to 4 carry over. The season ends with the Blade King Trials.</p>
          <ol className="hm-ways" aria-label="Season path">
            {[
              ["mission", "Missions", "Earn XP"],
              ["arena", "Arena", "Win ZP"],
              ["trophy", "Trials", "Blade King"],
            ].map(([g, t, d], i) => (
              <li key={t} aria-current={i === 0 ? "step" : undefined}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <use href={`#g-${g}`} />
                </svg>
                <b>{t}</b>
                <span>{d}</span>
              </li>
            ))}
          </ol>
          <ButtonLink href="/missions" variant="main" block>
            Pick a mission
            <Icon name="arrow" size="sm" />
          </ButtonLink>
        </div>
      </section>

      {/* Next move */}
      {open ? (
        <section className="hm-card hm-next" aria-labelledby="next-h">
          <div className="hm-pic grow">
            <Img src={`/mission-art/real/${open.id}-card.webp`} alt="" />
          </div>
          <div className="hm-in">
            <div className="flex items-center justify-between gap-3">
              <h2 id="next-h" className="hm-k">
                Your next move
              </h2>
              <span className="chip live">Live</span>
            </div>
            <div>
              <h3 className="hm-h">{open.title}</h3>
              <p className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                <MissionRankMark rank={open.rank} />
                <SkillTag skill={open.skill} />
                <span className="meta num">
                  {timeLimit(open.minutes)} · +{open.xp} XP
                </span>
              </p>
            </div>
            <ol className="hm-steps" aria-label="Mission in progress, stage 2 of 3">
              <li data-s="done">
                <b>
                  Initiate <Icon name="check" size="sm" label="done" />
                </b>
                <span>Brief read</span>
              </li>
              <li data-s="now" aria-current="step">
                <b>Build</b>
                <span>4 of 6 done</span>
              </li>
              <li>
                <b>Prove</b>
                <span>Hand in</span>
              </li>
            </ol>
            <div>
              <div className="g-lab">
                <span>Time left</span>
                <b className="num">38 min of 60</b>
              </div>
              <Groove p={38 / 60} label="Time left: 38 of 60 minutes" />
            </div>
            <p className="hm-t">Next: finish the checklist</p>
            <ButtonLink href={`/missions/${open.id}/play`} block>
              Continue mission
              <Icon name="arrow" size="sm" />
            </ButtonLink>
          </div>
        </section>
      ) : (
        <section className="hm-card hm-next" aria-labelledby="next-h">
          <div className="hm-pic grow">
            <Img src="/worlds/forge.webp" alt="" />
          </div>
          <div className="hm-in">
            <h2 id="next-h" className="hm-h">
              Your next move
            </h2>
            <p className="hm-t">Pick a mission for your skill</p>
            <ButtonLink href="/missions" block>
              Browse missions
              <Icon name="arrow" size="sm" />
            </ButtonLink>
          </div>
        </section>
      )}

      {/* Next duel: a match poster, both players large, the time between them */}
      {duel && rival ? (
        <section className="hm-card hm-duel" aria-labelledby="duel-h">
          <div className="hm-vs">
            {[ME, rival].map((p, i) => {
              const c = championOf(p);
              return (
                <div key={p.id} className={i ? "hm-side r" : "hm-side"}>
                  <div className="hm-fig" data-w={p.women ? "" : undefined} aria-hidden="true">
                    <Img src={c.img} alt="" width={c.w} height={c.h} />
                  </div>
                  <p className="hm-name">
                    {i ? <span className="sr">versus </span> : null}
                    <b>{p.tag}</b>
                    <span className="num">
                      <RankEmblem player={p} size={26} />
                      {rankOf(p).name} · {fmt(p.zp)} ZP
                    </span>
                  </p>
                </div>
              );
            })}
            <div className="hm-when">
              <h2 id="duel-h" className="hm-k">
                Your next duel
              </h2>
              <p className="hm-time num">
                <b>{duel.when.match(/\d+:\d+/)?.[0]}</b>
                <span>
                  {duel.when.match(/[ap]m/)?.[0]} {duel.when.split(" · ")[0].toLowerCase()}
                </span>
              </p>
              <p className="hm-t">{SKILLS[duel.skill].short} Build Duel, 30 minutes. The brief opens when you are both ready.</p>
              <ButtonLink href="/arena/duel" variant="main">
                Open the duel room
                <Icon name="arrow" size="sm" />
              </ButtonLink>
            </div>
          </div>
          <dl className="hm-stakes" aria-label="What the result does to your ZP and place">
            {[
              ["Win", ZP_WIN],
              ["Draw", ZP_DRAW],
              ["Lose", ZP_LOSS],
            ].map(([k, d]) => {
              const z = ME.zp + Number(d);
              return (
                <div key={k} data-k={k}>
                  <dt>{k}</dt>
                  <dd className="num">
                    <b>#{placeAt(z, ME.id)}</b>
                    <span>
                      {fmt(z)} ZP
                      <small>
                        {Number(d) > 0 ? "+" : "−"}
                        {Math.abs(Number(d))}
                      </small>
                    </span>
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      ) : null}

      {/* Top 5 */}
      <section className="hm-card hm-top" aria-labelledby="top-h">
        <div className="hm-pic hm-champ lv" aria-hidden="true">
          <Live />
          <Img src="/season/trophy.webp" alt="" width={1600} height={1200} loading="lazy" />
        </div>
        <div className="hm-top-h">
          <h2 id="top-h" className="hm-h">
            Top 5 · XP
          </h2>
          <p className="hm-k">All seasons</p>
        </div>
        <ol>
          {top.map((p, i) => (
            <li key={p.id} data-me={p.id === ME.id ? "" : undefined}>
              <b className="n num">{i + 1}</b>
              <RankEmblem player={p} size={i ? 34 : 44} />
              <Link href={`/players/${p.id}`}>{p.tag}</Link>
              <span className="xp num">
                {fmt(p.xp)} <small>XP</small>
              </span>
              <i style={{ width: `${(p.xp / top[0].xp) * 100}%` }} aria-hidden="true" />
            </li>
          ))}
        </ol>
        <Link href="/leaderboard" className="hm-more">
          All leaderboards
          <Icon name="arrow" size="sm" />
        </Link>
      </section>

      {/* Women's board */}
      <section className="hm-card hm-women" aria-labelledby="women-h">
        <div className="hm-pic lv" aria-hidden="true">
          <Live />
          <Img src="/season/peacock.webp" alt="" width={2000} height={1250} loading="lazy" />
        </div>
        <div className="hm-in">
          <h2 id="women-h" className="hm-blade !mt-0">
            Women of the Arena
          </h2>
          <p className="hm-t">
            {women.length} women on the board. {women[0].tag} leads with {fmt(women[0].xp)} XP, and she leads the overall board too.
          </p>
          <Link href="/leaderboard?board=women" className="hm-link">
            See the women&apos;s board
            <Icon name="arrow" size="sm" />
          </Link>
        </div>
      </section>

      {/* Feed */}
      <section aria-labelledby="feed-h" className="a-feed grid content-start gap-3">
        <div className="flex items-end justify-between gap-3">
          <h2 id="feed-h" className="h-sec">
            Arena feed
          </h2>
          <SampleTag />
        </div>
        <ul className="hm-feed">
          {FEED.map((f, i) => {
            if (i === 0)
              return (
                <li key={f.id} className="hm-post hm-news">
                  <ZLive />
                  <div className="hm-news-in">
                    <p className="hm-date" aria-hidden="true">
                      <b>1</b>
                      <span>
                        January
                        <small className="num">2027</small>
                      </span>
                    </p>
                    <div className="hm-post-in">
                      <p className="by">
                        <Img src="/brand/skillblade-z.webp" alt="" width={30} height={30} />
                        <b>Skillblade</b>
                        <span className="hm-off">Official</span>
                        <span className="when">{ago(f.time)}</span>
                      </p>
                      <h3>{f.title}</h3>
                      <p className="hm-t">{f.text}</p>
                      <Link href="/tribes" className="hm-link">
                        Apply to a tribe
                        <Icon name="arrow" size="sm" />
                      </Link>
                    </div>
                    <FeedActions item={f} />
                  </div>
                </li>
              );
            const p = f.who === "official" ? null : player(f.who);
            const art = postArt(f);
            return (
              <li key={f.id} className={`hm-post${p ? "" : " on-dark"}`} data-kind={f.kind}>
                {art ? (
                  <div className="hm-post-art" aria-hidden="true">
                    <Img src={art.img} alt="" loading="lazy" style={{ objectPosition: art.at }} />
                  </div>
                ) : null}
                <div className="hm-post-in">
                  <p className="by">
                    {p ? <Avatar tag={p.tag} tone={avatarTone(p)} size={32} /> : <Img src="/brand/skillblade-z.webp" alt="" width={30} height={30} />}
                    {p ? <Link href={`/players/${p.id}`}>{p.tag}</Link> : <b>Skillblade</b>}
                    {p ? null : <span className="hm-off">Official</span>}
                    <span className="when">{ago(f.time)}</span>
                  </p>
                  <h3>{f.title}</h3>
                  <p className="hm-t">{f.text}</p>
                  <FeedActions item={f} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Tribes */}
      <section className="hm-card hm-tribe" aria-labelledby="tribe-h">
        <div className="hm-pic hm-flags">
          <Img src={`/tribes/flag-${ga.id}.webp`} alt={`${ga.name} flag`} width={1240} height={1840} loading="lazy" />
          <Img src={`/tribes/flag-${gb.id}.webp`} alt={`${gb.name} flag`} width={1240} height={1840} loading="lazy" />
        </div>
        <div className="hm-in">
          <div>
            <h2 id="tribe-h" className="hm-blade">
              Tribe Wars
            </h2>
            <p className="hm-k mt-2">
              {ga.name} vs {gb.name}
            </p>
          </div>
          <p className="hm-t">Two founding tribes, six spots each. Tribe players fight in Weekly Wars for their tribe&apos;s leaderboard.</p>
          {applied ? (
            <Link href={`/tribes/${applied.id}`} className="hm-applied">
              <Img src={applied.crest} alt="" width={34} height={34} />
              <span>
                <b>{applied.name}</b>
                <small>Applied · trials 29–31 Dec</small>
              </span>
              <Icon name="right" size="sm" />
            </Link>
          ) : null}
          <ButtonLink href="/tribes" variant="ghost" block>
            See the tribes
            <Icon name="arrow" size="sm" />
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
