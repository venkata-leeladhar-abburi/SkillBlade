import { Img } from "@/components/Img";
import type { Metadata } from "next";
import { Live } from "@/components/Live";
import { TribeBanner } from "@/components/TribeBanner";
import { ButtonLink, Icon, PageHead } from "@/components/ui";
import { ME, MY_APPLICATION, TRIBES, tribe } from "@/lib/data";
import "./tribes.css";

export const metadata: Metadata = { title: "Tribes" };

export default function Tribes() {
  const applied = ME.tribeStatus === "applied" ? tribe(MY_APPLICATION.tribe) : null;
  const steps = [
    { b: "Apply", s: applied ? `Sent ${MY_APPLICATION.sent}` : "Say why, and link your best work", st: applied ? "done" : "now" },
    { b: "Trial mission", s: `${MY_APPLICATION.trial}, a set brief`, st: applied ? "now" : undefined },
    { b: "Decision", s: `Coach and admin, ${MY_APPLICATION.decision}`, st: undefined },
    { b: "Weekly Wars", s: "Every week of Season 5", st: undefined },
  ];

  return (
    <>
      <PageHead title="Tribes" lede="Train together and fight Weekly Wars. Tribes pick their players, so apply with your best work." />

      {/* The two beasts face each other across the gap; each flag hangs on the outer side of its own card. */}
      <ul className="tw" aria-label="The two founding tribes">
        {TRIBES.map((t) => {
          const mine = applied?.id === t.id;
          return (
            <li key={t.id} className="tw-card" data-t={t.metal}>
              <Live />
              <div className="tw-beast">
                <Img src={`/tribes/page/beast-${t.id}.webp`} alt="" width={1250} height={1175} />
              </div>
              <div className="tw-flag">
                <TribeBanner t={t} />
              </div>
              <div className="tw-in">
                <h2>{t.name}</h2>
                <p className="tw-want">
                  <b className="num">{t.applicants}</b>
                  <span>
                    players applied
                    <br />
                    for <strong className="num">{t.spots} founding places</strong>
                  </span>
                </p>
                <p className="tw-when">
                  {mine ? (
                    <>
                      <Icon name="check" size="sm" />
                      You applied. Your trial is {MY_APPLICATION.trial.replace(" ", "\u00a0")}.
                    </>
                  ) : (
                    "Applications are open until 28\u00a0December."
                  )}
                </p>
                <ButtonLink href={`/tribes/${t.id}`} variant={mine ? "ghost" : "main"}>
                  {mine ? "Your application" : "View and apply"}
                  <Icon name="arrow" size="sm" />
                </ButtonLink>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="tw-two">
        <section aria-labelledby="app-h">
          <h2 id="app-h" className="h-sec">
            {applied ? "Your application" : "How selection works"}
          </h2>
          <ol className="tw-steps">
            {steps.map((x) => (
              <li key={x.b} data-s={x.st} aria-current={x.st === "now" ? "step" : undefined}>
                <b>
                  {x.b}
                  {x.st === "done" ? <Icon name="check" size="sm" label="done" /> : null}
                </b>
                <span>{x.s}</span>
              </li>
            ))}
          </ol>
          <p className="tw-note">{applied ? `Next: your trial mission for ${applied.name} opens on 29 December. ` : ""}Every applicant gets the same brief and the same rules. Not picked this time? Your XP and ZP stay, and you can apply again next season.</p>
        </section>

        <section aria-labelledby="war-h">
          <h2 id="war-h" className="h-sec">
            War table
          </h2>
          <ol className="tw-table">
            {TRIBES.map((t) => (
              <li key={t.id}>
                <Img src={t.crest} alt="" width={44} height={44} />
                <b>{t.name}</b>
                <span className="num">
                  <strong>0</strong> points
                </span>
              </li>
            ))}
          </ol>
          <p className="tw-note">Level until the first Weekly War on 1 January.</p>
        </section>
      </div>
    </>
  );
}
