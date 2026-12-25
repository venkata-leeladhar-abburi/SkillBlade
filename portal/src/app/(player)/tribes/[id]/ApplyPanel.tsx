"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, Icon, Panel, PanelHead } from "@/components/ui";

interface Props {
  tribeName: string;
  existing: { sent: string; trial: string; decision: string } | null;
}

export function ApplyPanel({ tribeName, existing }: Props) {
  const [sent, setSent] = useState(existing);
  const [why, setWhy] = useState("");
  const [link, setLink] = useState("");
  const [free, setFree] = useState(false);
  const [tried, setTried] = useState(false);
  const done = useRef<HTMLParagraphElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const justSent = sent !== existing;

  // tell screen readers and keyboard users what happened: the form has gone, the application is in its place
  useEffect(() => {
    if (justSent) done.current?.focus();
  }, [justSent]);

  const errs = {
    why: why.trim().length < 20 ? "Tell the coach a little more (at least 20 characters)." : "",
    link: /^https?:\/\/\S+\.\S+/.test(link.trim()) ? "" : "Add a link to your best work.",
    free: free ? "" : "Confirm you can attend the trial.",
  };

  function submit(e: FormEvent) {
    e.preventDefault();
    setTried(true);
    const first = errs.why ? "ap-why" : errs.link ? "ap-link" : errs.free ? "ap-free" : "";
    if (first) return form.current?.querySelector<HTMLElement>(`#${first}`)?.focus();
    setSent({ sent: "Today", trial: "29–31 Dec", decision: "by 1 Jan 2027" });
  }

  if (sent) {
    return (
      <Panel live aria-labelledby="app-h">
        <PanelHead glyph="tribe" tone="gold" id="app-h" title="Your application" sub={`Sent ${sent.sent}`} />
        {justSent ? (
          <p className="tp-sent" ref={done} tabIndex={-1} role="status">
            <Icon name="check" size="sm" />
            Sent to {tribeName}.
          </p>
        ) : null}
        <ol className="tp-steps">
          {[
            { t: "Application received", s: sent.sent, state: "done" },
            { t: "Trial mission", s: sent.trial, state: "now" },
            { t: "Decision", s: sent.decision, state: "next" },
          ].map((step) => (
            <li key={step.t} data-s={step.state} aria-current={step.state === "now" ? "step" : undefined}>
              <i aria-hidden="true">
                <Icon name={step.state === "done" ? "check" : step.state === "now" ? "hourglass" : "flag"} size="sm" />
              </i>
              <b>
                {step.t}
                <span className="sr">{step.state === "done" ? " (done)" : step.state === "now" ? " (next step)" : ""}</span>
              </b>
              <span className="meta">{step.s}</span>
            </li>
          ))}
        </ol>
        <p className="text-[13.5px] text-[var(--fg2)]">Trial invites go out on 28 December. Whatever the decision, your XP, ZP and solo path stay the same.</p>
      </Panel>
    );
  }

  return (
    <form ref={form} className="cc" onSubmit={submit} noValidate aria-labelledby="apply-h">
      <PanelHead glyph="tribe" id="apply-h" title={`Apply to ${tribeName}`} sub="Takes two minutes" />
      <div className="field">
        <label htmlFor="ap-why">Why this tribe?</label>
        <textarea id="ap-why" className="inp" value={why} onChange={(e) => setWhy(e.target.value)} aria-invalid={tried && !!errs.why} aria-describedby={tried && errs.why ? "ap-why-e" : undefined} placeholder="What you want to learn, and what you bring to the team." />
        {tried && errs.why ? <span id="ap-why-e" className="err">{errs.why}</span> : null}
      </div>
      <div className="field">
        <label htmlFor="ap-link">Your best work</label>
        <input id="ap-link" className="inp" type="url" value={link} onChange={(e) => setLink(e.target.value)} aria-invalid={tried && !!errs.link} aria-describedby="ap-link-e" placeholder="https://" />
        {tried && errs.link ? <span id="ap-link-e" className="err">{errs.link}</span> : <span id="ap-link-e" className="hint">A Skillblade project, a Figma file or a live site.</span>}
      </div>
      <label className="check">
        <input id="ap-free" type="checkbox" aria-invalid={tried && !!errs.free} aria-describedby={tried && errs.free ? "ap-free-e" : undefined} checked={free} onChange={(e) => setFree(e.target.checked)} />
        <span className="ct">I can play the trial mission between 29 and 31 December.</span>
      </label>
      {tried && errs.free ? <span id="ap-free-e" className="err text-[13px] text-[var(--ember-ink)]">{errs.free}</span> : null}
      <Button type="submit" variant="main" block>
        Send application
      </Button>
    </form>
  );
}
