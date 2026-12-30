"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type CSSProperties, type DragEvent, type FormEvent } from "react";
import { Avatar, Button, ButtonLink, Groove, Icon, MissionRankMark, Note, Panel, PanelHead, SkillTag } from "@/components/ui";
import { timeLimit } from "@/lib/rank";
import type { Mission } from "@/lib/types";

type Stage = 1 | 2 | 3 | "sent";
interface Shot {
  name: string;
  url: string;
}

const PRESENCE = ["Blader 8", "Cap 7", "Alpha 1", "Cap 1", "Blader 12"];

function clockText(ms: number) {
  const s = Math.ceil(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}d ${String(h).padStart(2, "0")}h`;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function Workspace({ m }: { m: Mission }) {
  const initial: Stage = m.status === "judging" ? "sent" : m.status === "progress" ? (m.stage ?? 2) : 1;
  const [stage, setStage] = useState<Stage>(initial);
  const [agreed, setAgreed] = useState(false);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [done, setDone] = useState<boolean[]>(() => m.checklist.map((_, i) => m.status === "progress" && i < 4));
  const [notes, setNotes] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const total = m.minutes * 60_000;

  useEffect(() => {
    const t = Date.now();
    setNow(t);
    if (initial === 2) setEndsAt(t + 38 * 60_000);
    const iv = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(iv);
  }, [initial]);

  const left = endsAt && now ? Math.max(0, endsAt - now) : total;
  const over = stage === 2 && endsAt !== null && left === 0;
  const warn = !over && left < total * 0.15;

  function startClock() {
    setEndsAt(Date.now() + total);
    setStage(2);
  }

  function save() {
    setSaved(new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }));
  }

  const doneCount = done.filter(Boolean).length;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="grid min-w-0 content-start gap-6">
        <header className="flex flex-wrap items-center gap-4">
          <MissionRankMark rank={m.rank} />
          <div className="min-w-0 flex-1">
            <h1 className="h-page named !text-[36px]">{m.title}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
              <SkillTag skill={m.skill} />
              <span className="meta num">
                {timeLimit(m.minutes)} · +{m.xp} XP
              </span>
            </p>
          </div>
        </header>

        <ol className="stages" aria-label="Mission stages">
          {(["Initiate", "Build", "Prove"] as const).map((name, i) => {
            const n = (i + 1) as 1 | 2 | 3;
            const s = stage === "sent" || (typeof stage === "number" && stage > n) ? "done" : stage === n ? "now" : undefined;
            return (
              <li key={name} data-s={s} aria-current={s === "now" ? "step" : undefined}>
                <b>
                  0{n} {name}
                </b>
                <span>{n === 1 ? "Understand the brief" : n === 2 ? "Make the work" : "Hand in your proof"}</span>
              </li>
            );
          })}
        </ol>

        {stage === 1 ? (
          <Panel aria-labelledby="s1-h">
            <PanelHead glyph="brief" id="s1-h" title="Before the clock starts" sub="Read everything. The timer starts when you press Start." />
            <div className="well grid gap-2">
              {m.brief.map((p) => (
                <p key={p.slice(0, 20)}>{p}</p>
              ))}
            </div>
            <div>
              <p className="lab mb-2">Rules</p>
              <ul className="grid gap-1.5 text-[14.5px]">
                {m.rules.map((r) => (
                  <li key={r} className="flex gap-3">
                    <span className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-[var(--color-au500)]" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
            <label className="check">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              <span className="ct">I&apos;ve read the brief and the rules, and I&apos;ll build this myself.</span>
            </label>
            <div className="foot">
              <Link href={`/missions/${m.id}`} className="btn-text">
                Not now
              </Link>
              <Button onClick={startClock} disabled={!agreed} aria-describedby={agreed ? undefined : "start-why"}>
                <Icon name="timer" size="sm" />
                Start the clock · {timeLimit(m.minutes)}
              </Button>
            </div>
            {agreed ? null : (
              <p id="start-why" className="text-right text-[13px] text-[var(--fg3)]">
                Tick the box to start.
              </p>
            )}
          </Panel>
        ) : null}

        {stage === 2 ? (
          <Panel aria-labelledby="s2-h">
            <PanelHead glyph="code" id="s2-h" title="Build" sub={`${doneCount} of ${m.checklist.length} done · work in your own tools`} />
            {over ? (
              <Note tone="ember" icon="alert">
                <b>Time&apos;s up.</b> Hand in now. Late hand-ins can lose points under the rules.
              </Note>
            ) : null}
            <fieldset className="grid gap-2">
              <legend className="sr">Checklist</legend>
              {m.checklist.map((c, i) => (
                <label key={c} className="check todo">
                  <input type="checkbox" checked={done[i]} onChange={() => setDone((d) => d.map((v, j) => (j === i ? !v : v)))} />
                  <span className="ct">{c}</span>
                </label>
              ))}
            </fieldset>
            <div className="field">
              <label htmlFor="ws-notes">Your notes (only you see these)</label>
              <textarea id="ws-notes" className="inp" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ideas, links, what to check before handing in" />
            </div>
            <div className="foot">
              <span className="meta" aria-live="polite">
                {saved ? `Saved at ${saved}` : "Not saved yet"}
              </span>
              <div className="flex flex-wrap gap-3">
                <Button variant="ghost" onClick={save}>
                  Save progress
                </Button>
                <Button onClick={() => setStage(3)}>
                  Ready to hand in
                  <Icon name="arrow" size="sm" />
                </Button>
              </div>
            </div>
          </Panel>
        ) : null}

        {stage === 3 ? <HandInForm m={m} onBack={() => setStage(2)} onSent={() => setStage("sent")} /> : null}

        {stage === "sent" ? (
          <Panel live aria-labelledby="sent-h">
            <PanelHead glyph="verify" tone="gold" id="sent-h" title="Handed in" sub="Waiting for judging · usually within 48 hours" />
            <p className="text-[var(--fg2)]">A judge will score your work on SB-W100 and write feedback. You&apos;ll get a notification, and the XP lands when the result is published.</p>
            <div className="foot">
              <ButtonLink href="/missions" variant="ghost">
                Find another mission
              </ButtonLink>
              <ButtonLink href="/home">Back to Home</ButtonLink>
            </div>
          </Panel>
        ) : null}
      </div>

      <aside className="grid content-start gap-6 lg:sticky lg:top-6 lg:self-start" aria-label="Clock and players">
        <Panel live={stage === 2 && !over} aria-labelledby="clock-h">
          <h2 id="clock-h" className="lab">
            {stage === 1 ? "Time limit" : stage === "sent" ? "Clock stopped" : "Time left"}
          </h2>
          <p className={`clock ${over ? "over" : warn ? "warn" : ""}`} role="timer" aria-live="off">
            {stage === "sent" ? "Done" : clockText(left)}
          </p>
          <Groove p={stage === 1 ? 1 : left / total} tone={over ? "ember" : "gold"} label="Time left" />
          <p className="meta">{stage === 1 ? "Starts when you press Start" : stage === "sent" ? "Hand-in received" : `Ends after ${timeLimit(m.minutes)}`}</p>
        </Panel>

        <Panel aria-labelledby="who-h">
          <PanelHead glyph="team" id="who-h" title="On this mission" sub={`${m.playing} players right now`} level={2} />
          <div className="flex items-center">
            {PRESENCE.map((t, i) => (
              <span key={t} style={{ marginLeft: i ? -6 : 0 } as CSSProperties} title={t}>
                <Avatar tag={t} tone={i % 2 ? "ink" : "green"} size={36} />
              </span>
            ))}
            <span className="meta ml-3 num">+{Math.max(0, m.playing - PRESENCE.length)}</span>
          </div>
          <p className="text-[13px] text-[var(--fg3)]">Everyone builds alone. Questions about the brief go to the mission channel on Discord.</p>
        </Panel>
      </aside>
    </div>
  );
}

function HandInForm({ m, onBack, onSent }: { m: Mission; onBack: () => void; onSent: () => void }) {
  const id = useId();
  const [link, setLink] = useState("");
  const [gh, setGh] = useState("");
  const [shots, setShots] = useState<Shot[]>([]);
  const [note, setNote] = useState("");
  const [own, setOwn] = useState(false);
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const [over, setOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const shotsRef = useRef(shots);

  useEffect(() => {
    shotsRef.current = shots;
  }, [shots]);
  useEffect(() => () => shotsRef.current.forEach((s) => URL.revokeObjectURL(s.url)), []);

  const isUrl = (v: string) => /^https?:\/\/\S+\.\S+/.test(v.trim());
  const linkName = m.handIn.link === "figma" ? "Figma link" : m.handIn.link === "live" ? "Live link" : "Live or Figma link";
  const errors = {
    link: !link.trim() ? `Add your ${linkName.toLowerCase()}.` : !isUrl(link) ? "That doesn't look like a link. Start with https://" : m.handIn.link === "figma" && !/figma\.com/.test(link) ? "This mission needs a Figma link (figma.com)." : "",
    gh: m.handIn.github === "required" && !isUrl(gh) ? "Add your GitHub repository link." : gh && !isUrl(gh) ? "That doesn't look like a link." : "",
    shots: shots.length < m.handIn.screenshots ? `Add at least ${m.handIn.screenshots} image${m.handIn.screenshots > 1 ? "s" : ""}.` : "",
    own: own ? "" : "Confirm this is your own work.",
  };
  const valid = Object.values(errors).every((e) => !e);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const imgs = Array.from(list).filter((f) => f.type.startsWith("image/"));
    setShots((s) => [...s, ...imgs.map((f) => ({ name: f.name, url: URL.createObjectURL(f) }))].slice(0, 8));
  }
  function remove(i: number) {
    setShots((s) => {
      URL.revokeObjectURL(s[i].url);
      return s.filter((_, j) => j !== i);
    });
  }
  function onDrop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    addFiles(e.dataTransfer.files);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!valid) return;
    setSending(true);
    window.setTimeout(onSent, 900);
  }

  return (
    <form onSubmit={submit} noValidate className="cc" aria-labelledby="s3-h">
      <PanelHead glyph="scroll" tone="gold" id="s3-h" title="Hand in your proof" sub="Judges see exactly what you send here" />

      <div className="field">
        <label htmlFor={`${id}-link`}>{linkName}</label>
        <input id={`${id}-link`} className="inp" type="url" inputMode="url" placeholder={m.handIn.link === "figma" ? "https://www.figma.com/design/…" : "https://your-project.vercel.app"} value={link} onChange={(e) => setLink(e.target.value)} aria-invalid={tried && !!errors.link} aria-describedby={`${id}-link-h`} />
        <span id={`${id}-link-h`} className={tried && errors.link ? "err" : "hint"}>
          {tried && errors.link ? errors.link : m.handIn.link === "figma" ? "Set sharing to “Anyone with the link can view”." : "Make sure it opens without a login."}
        </span>
      </div>

      {m.handIn.github !== "no" ? (
        <div className="field">
          <label htmlFor={`${id}-gh`}>GitHub repository {m.handIn.github === "optional" ? "(optional)" : ""}</label>
          <input id={`${id}-gh`} className="inp" type="url" inputMode="url" placeholder="https://github.com/you/project" value={gh} onChange={(e) => setGh(e.target.value)} aria-invalid={tried && !!errors.gh} />
          {tried && errors.gh ? <span className="err">{errors.gh}</span> : <span className="hint">Public, or shared with the Skillblade judges.</span>}
        </div>
      ) : null}

      <div className="field">
        <span className="lab" id={`${id}-shots`}>
          Screenshots or mockups · at least {m.handIn.screenshots}
        </span>
        <label className={`drop ${over ? "over" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={onDrop}>
          <Icon name="upload" size="lg" />
          <span>
            <b className="text-[var(--fg)]">Drop images here</b> or choose files
          </span>
          <span className="text-[13px] text-[var(--fg3)]">PNG or JPG, up to 8 images</span>
          <input ref={fileRef} type="file" accept="image/*" multiple className="sr" aria-labelledby={`${id}-shots`} onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        </label>
        {shots.length ? (
          <div className="thumbs">
            {shots.map((s, i) => (
              <figure key={s.url} style={{ backgroundImage: `url(${s.url})` }}>
                <figcaption className="sr">{s.name}</figcaption>
                <button type="button" className="btn-icon !h-8 !w-8" aria-label={`Remove ${s.name}`} onClick={() => remove(i)}>
                  <Icon name="x" size="sm" />
                </button>
              </figure>
            ))}
          </div>
        ) : null}
        {tried && errors.shots ? <span className="err">{errors.shots}</span> : null}
      </div>

      <div className="field">
        <label htmlFor={`${id}-note`}>Note for the judge</label>
        <textarea id={`${id}-note`} className="inp" value={note} onChange={(e) => setNote(e.target.value)} placeholder="What you focused on, anything unfinished, and whether you used AI (and for what)." />
      </div>

      <label className="check">
        <input type="checkbox" checked={own} onChange={(e) => setOwn(e.target.checked)} aria-invalid={tried && !own} />
        <span className="ct">This is my own work, made for this mission, and I followed its rules.</span>
      </label>
      {tried && errors.own ? <span className="err text-[13px] text-[var(--ember-ink)]">{errors.own}</span> : null}

      <div className="foot">
        <button type="button" className="btn-text" onClick={onBack}>
          <Icon name="left" size="sm" />
          Back to build
        </button>
        <Button type="submit" variant="main" disabled={sending} aria-busy={sending}>
          {sending ? <Icon name="spin" size="sm" className="spin" /> : <Icon name="check" size="sm" />}
          {sending ? "Handing in" : "Hand in"}
        </Button>
      </div>
    </form>
  );
}
