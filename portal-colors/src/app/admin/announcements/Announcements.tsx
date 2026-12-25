"use client";

import { useState, type FormEvent } from "react";
import { FeedActions } from "@/components/FeedPost";
import { Button, Chip, Empty, Medal, Note, Panel, PanelHead } from "@/components/ui";
import type { Announcement, POSTS } from "@/lib/admin-data";
import { ago } from "@/lib/rank";

type Post = (typeof POSTS)[number];
type Decision = "open" | "hidden" | "kept";

const AUDIENCES = ["Everyone", "Tribe applicants", "UX/UI Design players", "Full Stack players", "Judges"];
const TITLE_MAX = 60;
const TEXT_MAX = 240;
const TONE = { Posted: "green", Scheduled: "gold", Cancelled: "dim" } as const;

/** The form is in India time, whatever the admin's computer is set to. */
const ist = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`);
const showTime = (d: Date) => d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export function Announcements({ sent, posts }: { sent: Announcement[]; posts: Post[] }) {
  const [list, setList] = useState(sent);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [audience, setAudience] = useState(AUDIENCES[0]);
  const [later, setLater] = useState(false);
  const [date, setDate] = useState("2027-01-01");
  const [time, setTime] = useState("10:00");
  const [errs, setErrs] = useState<{ title?: string; text?: string; when?: string }>({});
  const [ok, setOk] = useState<string | null>(null);
  const [calls, setCalls] = useState<Record<string, Decision>>(() => Object.fromEntries(posts.map((p) => [p.id, p.hidden ? "hidden" : "open"])));

  const scheduled = list.filter((a) => a.status === "Scheduled").length;
  const posted = list.filter((a) => a.status === "Posted").length;
  const waiting = Object.values(calls).filter((c) => c === "open").length;

  const patch = (id: string, p: Partial<Announcement>) => setList((l) => l.map((a) => (a.id === id ? { ...a, ...p } : a)));
  const decide = (id: string, d: Decision) => setCalls((c) => ({ ...c, [id]: d }));

  function send(e: FormEvent) {
    e.preventDefault();
    const at = later ? ist(date, time) : null;
    const next: typeof errs = {};
    if (title.trim().length < 5) next.title = "Write a title of at least 5 characters.";
    if (text.trim().length < 10) next.text = "Write a message of at least 10 characters.";
    if (at && !(at.getTime() > Date.now())) next.when = "Pick a date and time in the future.";
    setErrs(next);
    setOk(null);
    if (Object.keys(next).length) return;
    const when = at ? showTime(at) : "Just now";
    setList((l) => [{ id: `an-new-${l.length}`, title: title.trim(), audience, when, pinned: false, status: at ? "Scheduled" : "Posted" }, ...l]);
    setOk(`“${title.trim()}” ${at ? `is scheduled for ${when}` : "is posted"} (sample: nothing is sent yet).`);
    setTitle("");
    setText("");
  }

  return (
    <div className="grid gap-6">
      <Panel aria-labelledby="write-h">
        <PanelHead glyph="bell" tone="gold" id="write-h" title="Write an announcement" sub="Shown in the Arena feed with the Official mark" />
        <div role="status" className="empty:hidden">
          {ok ? (
            <Note tone="green" icon="check">
              {ok}
            </Note>
          ) : null}
        </div>
        <div className="an-write">
          <form className="an-fields" onSubmit={send} noValidate aria-labelledby="write-h">
            <div className="field">
              <label htmlFor="an-title">Title</label>
              <input id="an-title" className="inp" maxLength={TITLE_MAX} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Trials start on 29 December" aria-invalid={!!errs.title} aria-describedby="an-title-n" />
              <span id="an-title-n" className="an-count">
                {errs.title ? <span className="err">{errs.title}</span> : <span className="hint">One short line.</span>}
                <span className="hint num">
                  {title.length}/{TITLE_MAX}
                </span>
              </span>
            </div>
            <div className="field">
              <label htmlFor="an-text">Message</label>
              <textarea id="an-text" className="inp" maxLength={TEXT_MAX} value={text} onChange={(e) => setText(e.target.value)} placeholder="What changes, and what players should do." aria-invalid={!!errs.text} aria-describedby="an-text-n" />
              <span id="an-text-n" className="an-count">
                {errs.text ? <span className="err">{errs.text}</span> : <span className="hint">Say it in two or three sentences.</span>}
                <span className="hint num">
                  {text.length}/{TEXT_MAX}
                </span>
              </span>
            </div>
            <div className="field">
              <label htmlFor="an-who">Who sees it</label>
              <select id="an-who" className="inp" value={audience} onChange={(e) => setAudience(e.target.value)}>
                {AUDIENCES.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </div>
            <div className="seg justify-self-start" role="group" aria-label="When to send">
              <button type="button" aria-pressed={!later} onClick={() => setLater(false)}>
                Send now
              </button>
              <button type="button" aria-pressed={later} onClick={() => setLater(true)}>
                Schedule
              </button>
            </div>
            {later ? (
              <div className="grid gap-2">
                <div className="an-when">
                  <div className="field">
                    <label htmlFor="an-date">Date</label>
                    <input id="an-date" className="inp num" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={!!errs.when} />
                  </div>
                  <div className="field">
                    <label htmlFor="an-time">Time (IST)</label>
                    <input id="an-time" className="inp num" type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-invalid={!!errs.when} />
                  </div>
                </div>
                {errs.when ? <p className="text-[13.5px] text-[var(--ember-ink)]">{errs.when}</p> : null}
              </div>
            ) : null}
            <Button type="submit" block>
              {later ? "Schedule announcement" : "Post announcement"}
            </Button>
          </form>

          <section className="an-prev" aria-labelledby="prev-h">
            <h3 id="prev-h" className="lab">
              Preview in the Arena feed
            </h3>
            <div className="cc quiet post">
              <Medal glyph="bell" tone="gold" size="sm" />
              <div className="body">
                <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <b className={`font-semibold ${title.trim() ? "" : "ph"}`}>{title.trim() || "Your title"}</b>
                  <span className="chip gold">Official</span>
                </p>
                <p className={`mt-1 ${text.trim() ? "text-[var(--fg2)]" : "ph"}`}>{text.trim() || "Your message shows here as you type."}</p>
                <p className="meta mt-2">Just now</p>
              </div>
              <div className="contents" inert>
                <FeedActions item={{ id: "preview", kind: "official", who: "official", title, text, time: "Just now", likes: 0, comments: 0, glyph: "bell", tone: "gold" }} />
              </div>
            </div>
            <p className="text-[13.5px] text-[var(--fg3)]">Seen by: {audience}</p>
          </section>
        </div>
      </Panel>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel aria-labelledby="list-h">
          <PanelHead glyph="scroll" id="list-h" title="Sent and scheduled" sub={`${posted} posted · ${scheduled} scheduled`} />
          <ul className="rows">
            {list.map((a) => (
              <li key={a.id} className="an-row">
                <span className="grow who-said">
                  <span className="t">{a.title}</span>
                  <span className="block text-[13px] text-[var(--fg2)]">
                    {a.audience} · {a.when}
                    {a.pinned ? " · Pinned" : ""}
                  </span>
                </span>
                <span className="do">
                  <Chip tone={TONE[a.status]}>{a.status}</Chip>
                  {a.status === "Scheduled" ? (
                    <Button small variant="ghost" onClick={() => patch(a.id, { status: "Cancelled" })} aria-label={`Cancel ${a.title}`}>
                      Cancel
                    </Button>
                  ) : a.status === "Cancelled" ? (
                    <button type="button" className="btn-text" onClick={() => patch(a.id, { status: "Scheduled" })} aria-label={`Undo cancelling ${a.title}`}>
                      Undo
                    </button>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </Panel>

        <div id="reported">
          <Panel aria-labelledby="rep-h">
            <PanelHead glyph="shield" tone="steel" id="rep-h" title="Reported posts" sub={waiting ? `${waiting} waiting for a decision` : "Nothing waiting"} />
            {posts.length ? (
              <ul className="rows">
                {posts.map((p) => {
                  const d = calls[p.id];
                  return (
                    <li key={p.id} className="an-row">
                      <span className="grow who-said">
                        <span className="t">{p.text}</span>
                        <span className="block text-[13px] text-[var(--fg2)]">
                          {p.who} · {ago(p.when)} · {p.reports} report{p.reports === 1 ? "" : "s"}
                        </span>
                      </span>
                      {d === "open" ? (
                        <span className="flex gap-2">
                          <Button small variant="ghost" onClick={() => decide(p.id, "kept")} aria-label={`Keep the post by ${p.who}`}>
                            Keep
                          </Button>
                          <Button small variant="danger" onClick={() => decide(p.id, "hidden")} aria-label={`Hide the post by ${p.who}`}>
                            Hide
                          </Button>
                        </span>
                      ) : (
                        <span className="do">
                          <Chip tone={d === "hidden" ? "ember" : "green"}>{d === "hidden" ? "Hidden" : "Kept"}</Chip>
                          <button type="button" className="btn-text" onClick={() => decide(p.id, "open")} aria-label={`Undo the decision on the post by ${p.who}`}>
                            Undo
                          </button>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty glyph="shield" title="No reported posts">
                Posts and comments that players report show here.
              </Empty>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
