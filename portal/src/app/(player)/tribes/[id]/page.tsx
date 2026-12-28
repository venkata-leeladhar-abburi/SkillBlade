import { Img } from "@/components/Img";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, Chip, Empty, Icon, PageHead, Panel, PanelHead } from "@/components/ui";
import { PicHero } from "@/components/Pic";
import { MY_APPLICATION, TRIBES, tribe } from "@/lib/data";
import { ApplyPanel } from "./ApplyPanel";
import "./tribe.css";

export function generateStaticParams() {
  return TRIBES.map((t) => ({ id: t.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: tribe(id)?.name ?? "Tribe" };
}

const ROLES = [
  { key: "coach", role: "Coach", count: 1, does: "Mentoring and team strategy" },
  { key: "leader", role: "Tribe Leader", count: 1, does: "Leads the tribe" },
  { key: "four", role: "Elite Four", count: 4, does: "Senior competitive players" },
  { key: "founding", role: "Founding members", count: 6, does: "Selected for Season 5" },
];

export default async function TribePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = tribe(id);
  if (!t) notFound();
  const mine = MY_APPLICATION.tribe === t.id;
  const rival = TRIBES.find((x) => x.id !== t.id);
  const facts = [
    { k: "Founding spots", v: t.spots, n: "None picked yet" },
    { k: "Applicants", v: t.applicants, n: `${Math.round((t.applicants / t.spots) * 10) / 10} for each spot` },
    { k: "Season points", v: 0, n: "Weekly Wars start 1 January" },
  ];

  return (
    <div className="tp" data-t={t.metal}>
      <PageHead back={{ href: "/tribes", label: "Tribes" }} title={t.name} lede={`${t.animal} · ${t.colour} · recruiting for Season 5`} />

      <PicHero
        className="tp-hero"
        kicker="Founding tribe"
        title={`${t.spots} places open`}
        art={
          <>
            <Img className="beast" src={`/tribes/page/beast-${t.id}.webp`} alt="" width={1250} height={1175} />
            <Img className="flag" src={`/tribes/page/flag-${t.id}.webp`} alt="" width={720} height={1068} />
          </>
        }
      >
        <p className="tp-about">{t.about}</p>
        {mine ? (
          <Chip tone="green" fill>
            <Icon name="check" size="sm" />
            You applied · trial {MY_APPLICATION.trial}
          </Chip>
        ) : null}
        <ButtonLink href="#apply" variant="main">
          {mine ? "Your application" : "Apply now"}
          <Icon name="arrow" size="sm" />
        </ButtonLink>
      </PicHero>
      <dl className="tp-facts on-dark">
        {facts.map((f) => (
          <div key={f.k}>
            <dt>{f.k}</dt>
            <dd>
              <b className="num">{f.v}</b>
              <span>{f.n}</span>
            </dd>
          </div>
        ))}
      </dl>

      <section className="tp-roster" aria-labelledby="roster-h">
        <header>
          <h2 id="roster-h">Roster</h2>
          <p>Being selected. Announced before 1 January.</p>
        </header>
        <div className="tp-line">
          {ROLES.map((r) => (
            <div key={r.key} className={`tp-role ${r.key}`}>
              <h3>{r.role}</h3>
              <p>{r.does}</p>
              <ol aria-label={`${r.role}, ${r.count} open`}>
                {Array.from({ length: r.count }, (_, i) => (
                  <li key={i}>
                    <Img className="crest" src={t.crest} alt="" width={120} height={120} loading="lazy" />
                    <Img className="who" src="/tribes/page/player.webp" alt="" width={724} height={699} loading="lazy" />
                    <span>
                      <b className="num">{r.count > 1 ? i + 1 : <Icon name="user" size="sm" />}</b>
                      Open
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <div className="tp-two">
        <div id="apply" className="tp-apply">
          <ApplyPanel tribeName={t.name} existing={mine ? { sent: MY_APPLICATION.sent, trial: MY_APPLICATION.trial, decision: MY_APPLICATION.decision } : null} />
        </div>
        <div className="grid min-w-0 content-start gap-6">
          <Panel aria-labelledby="who-h">
            <PanelHead glyph="team" id="who-h" title="Who can apply" />
            <ul className="tp-rules">
              {["Any player, any rank.", "One tribe application per season.", "Weekly War squads need 1,000 XP and 2 Standard Battles, plus selection."].map((x) => (
                <li key={x}>
                  <Icon name="check" size="sm" />
                  {x}
                </li>
              ))}
            </ul>
          </Panel>
          <Panel aria-labelledby="perf-h">
            <PanelHead glyph="trophy" tone="gold" id="perf-h" title="Season performance" />
            <Empty glyph="arena" title="No wars yet">
              Weekly War results, match history and achievements appear here once Season 5 starts.
            </Empty>
          </Panel>
        </div>
      </div>

      {rival ? (
        <Link href={`/tribes/${rival.id}`} className="tp-rival on-dark" data-t={rival.metal}>
          <Img src={`/tribes/page/beast-${rival.id}.webp`} alt="" width={1250} height={1175} loading="lazy" />
          <span>
            <small>The other tribe</small>
            <b>{rival.name}</b>
          </span>
          <i aria-hidden="true">
            <Icon name="arrow" />
          </i>
        </Link>
      ) : null}
    </div>
  );
}
