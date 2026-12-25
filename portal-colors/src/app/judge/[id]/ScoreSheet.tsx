"use client";

import { useState, type FormEvent } from "react";
import { Button, ButtonLink, Chip, Groove, Icon, Panel, PanelHead } from "@/components/ui";
import { SB_W100 } from "@/lib/rank";

const STEPS = [0, 25, 50, 75, 100];
const REASONS = ["Late hand-in", "Broke a mission rule", "Missing a required item", "Undeclared AI use"];

interface Props {
  kind: "mission" | "duel";
  xp: number | null;
  published: { score: number } | null;
}

export function ScoreSheet({ kind, xp, published }: Props) {
  const [steps, setSteps] = useState<(number | null)[]>(() => SB_W100.map(() => (published ? 3 : null)));
  const [penalty, setPenalty] = useState(0);
  const [reason, setReason] = useState("");
  const [worked, setWorked] = useState("");
  const [improve, setImprove] = useState("");
  const [tried, setTried] = useState(false);
  const [state, setState] = useState<"edit" | "confirm" | "done">(published ? "done" : "edit");

  const pts = SB_W100.map((c, i) => (steps[i] === null ? 0 : Math.round((c.weight * STEPS[steps[i] as number]) / 100)));
  const raw = pts.reduce((a, b) => a + b, 0);
  const total = published ? published.score : Math.max(0, raw - penalty);
  const scored = steps.filter((s) => s !== null).length;

  const errs = {
    steps: scored < SB_W100.length ? `Score all ${SB_W100.length} parts (${SB_W100.length - scored} left).` : "",
    reason: penalty > 0 && !reason ? "Pick a reason for the penalty." : "",
    worked: worked.trim().length < 20 ? "Write at least one specific thing that worked." : "",
    improve: improve.trim().length < 20 ? "Write at least one specific thing to improve." : "",
  };
  const valid = Object.values(errs).every((e) => !e);

  function submit(e: FormEvent) {
    e.preventDefault();
    setTried(true);
    if (valid) setState("confirm");
  }

  if (state === "done") {
    return (
      <Panel live aria-labelledby="pub-h">
        <PanelHead glyph="verify" tone="gold" id="pub-h" title="Published" sub={kind === "duel" ? "Waiting for the other entry to be published" : "The player has been told"} />
        <p className="font-[family-name:var(--font-display)] text-[64px] font-extrabold leading-[.85] num">
          {total}
          <small className="ml-2 font-[family-name:var(--font-label)] text-[14px] tracking-[.14em] text-[var(--fg2)]">/ 100</small>
        </p>
        <ul className="grid gap-1.5 text-[14px] text-[var(--fg2)]">
          {kind === "mission" ? (
            <li className="flex items-center gap-2">
              <Icon name="check" size="sm" className="text-[var(--green-ink)]" /> +{xp} XP added to the player
            </li>
          ) : (
            <li className="flex items-center gap-2">
              <Icon name="check" size="sm" className="text-[var(--green-ink)]" /> When both entries are in, the higher score wins and ZP moves ±18
            </li>
          )}
          <li className="flex items-center gap-2">
            <Icon name="check" size="sm" className="text-[var(--green-ink)]" /> Feedback is on the player&apos;s result page
          </li>
        </ul>
        <div className="foot">
          <ButtonLink href="/judge" variant="ghost">
            Back to queue
          </ButtonLink>
          <ButtonLink href="/judge">
            Next hand-in
            <Icon name="arrow" size="sm" />
          </ButtonLink>
        </div>
      </Panel>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-6" aria-label="SB-W100 score sheet">
      <Panel aria-labelledby="sheet-h">
        <PanelHead glyph="judge" tone="gold" id="sheet-h" title="SB-W100 sheet" sub="Pick a step for each part" />
        <ol className="grid gap-5">
          {SB_W100.map((c, i) => (
            <li key={c.key} className="grid gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <span>
                  <b className="font-[family-name:var(--font-label)] text-[13px] font-bold uppercase tracking-[.1em]" id={`c-${c.key}`}>
                    {c.label}
                  </b>
                  <span className="block text-[13px] text-[var(--fg3)]">{c.asks}</span>
                </span>
                <span className="font-[family-name:var(--font-display)] text-[20px] font-extrabold num">
                  {steps[i] === null ? "–" : pts[i]}
                  <span className="text-[13px] text-[var(--fg2)]"> / {c.weight}</span>
                </span>
              </div>
              <div className="steps5" role="group" aria-labelledby={`c-${c.key}`}>
                {STEPS.map((pct, k) => (
                  <button key={pct} type="button" aria-pressed={steps[i] === k} aria-label={`${c.label} ${pct}%`} onClick={() => setSteps((s) => s.map((v, j) => (j === i ? k : v)))}>
                    {pct}%
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ol>
        {tried && errs.steps ? <p className="text-[13px] text-[var(--ember-ink)]">{errs.steps}</p> : null}
      </Panel>

      <Panel aria-labelledby="pen-h">
        <PanelHead glyph="shield" tone="steel" id="pen-h" title="Penalties" sub="Taken off after scoring" />
        <div className="grid gap-4 sm:grid-cols-[140px_minmax(0,1fr)]">
          <div className="field">
            <label htmlFor="pen-pts">Points off</label>
            <input id="pen-pts" className="inp num" type="number" min={0} max={50} inputMode="numeric" value={penalty} onChange={(e) => setPenalty(Math.max(0, Math.min(50, Number(e.target.value) || 0)))} />
          </div>
          <div className="field">
            <label htmlFor="pen-why">Reason</label>
            <select id="pen-why" className="inp" value={reason} onChange={(e) => setReason(e.target.value)} aria-invalid={tried && !!errs.reason}>
              <option value="">No penalty</option>
              {REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
            {tried && errs.reason ? <span className="err">{errs.reason}</span> : null}
          </div>
        </div>
      </Panel>

      <Panel aria-labelledby="fbk-h">
        <PanelHead glyph="scroll" id="fbk-h" title="Feedback" sub="The player reads this word for word" />
        <div className="field">
          <label htmlFor="fb-worked">What worked</label>
          <textarea id="fb-worked" className="inp" value={worked} onChange={(e) => setWorked(e.target.value)} aria-invalid={tried && !!errs.worked} placeholder="Be specific: name the screen, the part, the decision." />
          {tried && errs.worked ? <span className="err">{errs.worked}</span> : null}
        </div>
        <div className="field">
          <label htmlFor="fb-improve">What to improve</label>
          <textarea id="fb-improve" className="inp" value={improve} onChange={(e) => setImprove(e.target.value)} aria-invalid={tried && !!errs.improve} placeholder="One or two changes that would raise the score most." />
          {tried && errs.improve ? <span className="err">{errs.improve}</span> : null}
        </div>
      </Panel>

      <div className="cc sticky bottom-[76px] z-10 lg:bottom-4" aria-live="polite">
        <div className="flex flex-wrap items-center gap-4">
          <div className="min-w-[160px] flex-1">
            <span className="lab">Total</span>
            <p className="font-[family-name:var(--font-display)] text-[40px] font-extrabold leading-none num">
              {total}
              <small className="ml-1.5 font-[family-name:var(--font-label)] text-[12px] tracking-[.14em] text-[var(--fg2)]">/ 100</small>
              {penalty ? <span className="ml-3 text-[16px] text-[var(--ember-ink)]">−{penalty}</span> : null}
            </p>
            <Groove p={total / 100} tone="gold" thin label={`Total ${total} of 100`} />
          </div>
          {state === "confirm" ? (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[14px] text-[var(--fg2)]">Publish {total}/100? The player is told right away.</span>
              <Button variant="ghost" type="button" onClick={() => setState("edit")}>
                Keep editing
              </Button>
              <Button variant="main" type="button" onClick={() => setState("done")}>
                Publish
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Chip tone="dim">
                {scored}/{SB_W100.length} scored
              </Chip>
              <Button type="submit">Review and publish</Button>
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
