import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, College, Icon, PageHead, RankEmblem } from "@/components/ui";
import { MATCHES, ME, match, player } from "@/lib/data";
import { PART_NOTES, buildOf, split } from "@/lib/duels";
import { SB_W100, SKILLS, fmt } from "@/lib/rank";
import "../../arena.css";
import { Compare } from "./Compare";
import { Hall } from "./Hall";
import { Replay } from "./Replay";
import "./match.css";

export function generateStaticParams() {
  return MATCHES.map((m) => ({ id: m.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const m = match(id);
  return { title: m ? `${player(m.a).tag} vs ${player(m.b).tag}` : "Match" };
}

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const m = match(id);
  if (!m) notFound();
  const mine = m.a === ME.id || m.b === ME.id;
  // you always stand on the left
  const swap = m.b === ME.id;
  const a = player(swap ? m.b : m.a);
  const b = player(swap ? m.a : m.b);
  const mode = m.mode === "duel" ? "Build Duel · 30 min" : "Standard Battle · 60 min";

  if (m.status !== "done" || m.scoreA === undefined || m.scoreB === undefined) {
    const soon = { live: ["Building now", "Both players are building. Watch on the Skill Blade HQ Discord."], judging: ["Being judged", "Judges are scoring both entries without names."], scheduled: ["Not started yet", "The brief stays sealed until both players press Ready."], done: ["", ""] }[m.status];
    return (
      <>
        <PageHead named back={{ href: "/arena", label: "Arena" }} title={`${a.tag} vs ${b.tag}`} lede={`${mode} · ${SKILLS[m.skill].short} · ${m.when}`} />
        <section className="dz" aria-labelledby="dz-h">
          <Hall a={a} b={b} />
          <div className="dz-names">
            {[a, b].map((p, i) => (
              <div key={p.id} className={i ? "dz-side b" : "dz-side a"} style={{ order: i ? 2 : 0 }}>
                <b>{p.tag}</b>
                <College name={p.college} />
                <span>
                  <RankEmblem player={p} size={36} />
                  <i>{fmt(p.zp)} ZP</i>
                </span>
              </div>
            ))}
            <div className="dz-mid">
              <h2 id="dz-h">{soon[0]}</h2>
            </div>
          </div>
          <div className="dz-soon">
            <p>{soon[1]}</p>
            {mine && m.status === "scheduled" ? (
              <ButtonLink href="/arena/duel" variant="main">
                Open the duel room
                <Icon name="arrow" size="sm" />
              </ButtonLink>
            ) : null}
          </div>
        </section>
      </>
    );
  }

  const pa = swap ? split(m.scoreB, 11) : split(m.scoreA, 3);
  const pb = swap ? split(m.scoreA, 3) : split(m.scoreB, 11);
  const won = m.winner === a.id ? "a" : "b";
  const by = Math.abs(m.scoreA - m.scoreB);
  const parts = SB_W100.map((c, i) => {
    const n = PART_NOTES[c.key];
    const ahead = pa[i] >= pb[i];
    // your own page speaks to you; other matches tell what the stronger entry did well
    return { key: c.key, label: c.label, asks: c.asks, max: c.weight, a: pa[i], b: pb[i], note: mine && !ahead ? `Next time: ${n.next}` : n.strong };
  });
  const spec = buildOf(m.brief);

  return (
    <>
      <PageHead back={{ href: "/arena", label: "Arena" }} title="Match result" lede={`${m.brief} · ${mode} · ${SKILLS[m.skill].short} · ${m.when}`} />
      <Replay id={m.id} a={a} b={b} you={mine} won={won} by={by} zp={m.zp} parts={parts} />

      <div className={spec ? "dc" : "dc one"}>
        {spec ? (
          <section aria-labelledby="dc-h">
            <div className="dc-h">
              <h2 id="dc-h">Same brief, two builds</h2>
              <p>Drag the sword to compare</p>
            </div>
            <Compare spec={spec} left={a.tag} right={b.tag} />
          </section>
        ) : null}
        <section className="dc-side" aria-labelledby="jn-h">
          <div>
            <h2 id="jn-h">Judges’ note</h2>
            <p>Both entries answered the brief. The winning entry made the main action obvious within a second and handled the empty state; the other needed one more pass on spacing and contrast.</p>
          </div>
          <dl>
            <div>
              <dt>Judging</dt>
              <dd>Blind, no names shown</dd>
            </div>
            <div>
              <dt>Rated match</dt>
              <dd>±{m.zp} ZP</dd>
            </div>
          </dl>
          <div className="dc-go">
            <ButtonLink href="/arena/duel" variant="main">
              Play another duel
              <Icon name="arrow" size="sm" />
            </ButtonLink>
            <Link href="/arena" className="btn btn-ghost">
              Back to Arena
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
