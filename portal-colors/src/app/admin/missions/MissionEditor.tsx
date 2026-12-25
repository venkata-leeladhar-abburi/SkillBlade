"use client";

import { useState, type FormEvent } from "react";
import { Button, Chip, Icon, Medal, MissionRankMark, Note, Panel, PanelHead, SkillTag } from "@/components/ui";
import { MISSION_BANDS } from "@/lib/admin-data";
import { MISSION_RANKS, SB_W100, SKILLS, timeLimit } from "@/lib/rank";
import type { HandIn, Mission, MissionRank, Skill } from "@/lib/types";

type Draft = Pick<Mission, "title" | "skill" | "rank" | "minutes" | "xp" | "summary" | "client" | "handIn"> & {
  brief: string;
  deliverables: string[];
  rules: string[];
  checklist: string[];
};

const EMPTY: Draft = {
  title: "",
  skill: "uxui",
  rank: "C",
  minutes: 30,
  xp: 60,
  summary: "",
  client: "",
  brief: "",
  deliverables: [""],
  rules: ["Build it yourself, during the time limit.", "Say in your note if you used AI, and for what."],
  checklist: [""],
  handIn: { link: "figma", screenshots: 2, github: "no" },
};

export function MissionEditor({ initial, isNew }: { initial?: Mission; isNew: boolean }) {
  const [d, setD] = useState<Draft>(() =>
    initial
      ? { ...initial, brief: initial.brief.join("\n\n"), deliverables: initial.deliverables, rules: initial.rules, checklist: initial.checklist }
      : EMPTY,
  );
  const [tried, setTried] = useState(false);
  const [saved, setSaved] = useState<"draft" | "published" | null>(initial && initial.status !== "draft" ? "published" : null);

  const band = MISSION_BANDS[d.rank];
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  function setRank(r: MissionRank) {
    const b = MISSION_BANDS[r];
    setD((x) => ({ ...x, rank: r, minutes: b.minutes, xp: Math.min(b.max, Math.max(b.min, x.xp)) }));
  }
  function setSkill(s: Skill) {
    setD((x) => ({ ...x, skill: s, handIn: s === "uxui" ? { link: "figma", screenshots: 2, github: "no" } : { link: "live", screenshots: 1, github: "required" } }));
  }

  const errs = {
    title: d.title.trim().length < 4 ? "Give the mission a title." : "",
    summary: d.summary.trim().length < 20 ? "Write a one-line summary (20+ characters)." : "",
    client: d.client.trim() ? "" : "Who is the brief for? e.g. Brew & Bloom café",
    brief: d.brief.trim().length < 80 ? "The brief needs more detail (80+ characters)." : "",
    xp: d.xp < band.min || d.xp > band.max ? `${d.rank} rank XP must be ${band.min}–${band.max}.` : "",
    deliverables: d.deliverables.filter((x) => x.trim()).length ? "" : "Add at least one thing to make.",
  };
  const valid = Object.values(errs).every((e) => !e);

  function save(kind: "draft" | "published") {
    return (e?: FormEvent) => {
      e?.preventDefault();
      if (kind === "published") {
        setTried(true);
        if (!valid) return;
      } else if (!d.title.trim()) {
        setTried(true);
        return;
      }
      setSaved(kind);
    };
  }

  return (
    <form onSubmit={save("published")} noValidate className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="grid min-w-0 content-start gap-6">
        {tried && !valid ? (
          <Note tone="ember" icon="alert">
            <b>Fix {Object.values(errs).filter(Boolean).length} field{Object.values(errs).filter(Boolean).length === 1 ? "" : "s"} before publishing.</b> Drafts can be saved with just a title.
          </Note>
        ) : null}

        <Panel aria-labelledby="ed-basic">
          <PanelHead glyph="mission" id="ed-basic" title="Basics" />
          <div className="field">
            <label htmlFor="m-title">Title</label>
            <input id="m-title" className="inp" value={d.title} onChange={(e) => set("title", e.target.value)} placeholder="Café landing page" aria-invalid={tried && !!errs.title} />
            {tried && errs.title ? <span className="err">{errs.title}</span> : null}
          </div>
          <fieldset className="grid gap-2">
            <legend className="lab mb-2">Skill</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {(Object.keys(SKILLS) as Skill[]).map((s) => (
                <label key={s} className="pick relative">
                  <input type="radio" name="skill" checked={d.skill === s} onChange={() => setSkill(s)} />
                  <Medal glyph={SKILLS[s].glyph} tone={d.skill === s ? "gold" : "steel"} size="xs" />
                  <b className="font-semibold">{SKILLS[s].name}</b>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="grid gap-2">
            <legend className="lab mb-2">Mission rank</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(Object.keys(MISSION_RANKS) as MissionRank[]).map((r) => (
                <label key={r} className="pick relative !gap-3">
                  <input type="radio" name="rank" checked={d.rank === r} onChange={() => setRank(r)} />
                  <MissionRankMark rank={r} />
                  <span>
                    <b className="block font-semibold">{MISSION_RANKS[r].name}</b>
                    <span className="meta">{MISSION_RANKS[r].time}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field">
              <label htmlFor="m-time">Time limit (minutes)</label>
              <input id="m-time" className="inp num" type="number" min={10} value={d.minutes} onChange={(e) => set("minutes", Number(e.target.value) || 0)} />
              <span className="hint">
                {timeLimit(d.minutes)}. Default for {d.rank} rank: {MISSION_RANKS[d.rank].time}.
              </span>
            </div>
            <div className="field">
              <label htmlFor="m-xp">XP reward</label>
              <input id="m-xp" className="inp num" type="number" min={band.min} max={band.max} step={10} value={d.xp} onChange={(e) => set("xp", Number(e.target.value) || 0)} aria-invalid={tried && !!errs.xp} />
              {tried && errs.xp ? <span className="err">{errs.xp}</span> : <span className="hint">Allowed for {d.rank} rank: {MISSION_RANKS[d.rank].band}.</span>}
            </div>
          </div>
          {d.rank === "S" ? <Chip tone="gold">S rank missions are team missions</Chip> : null}
        </Panel>

        <Panel aria-labelledby="ed-brief">
          <PanelHead glyph="brief" id="ed-brief" title="Brief" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field">
              <label htmlFor="m-client">For (client)</label>
              <input id="m-client" className="inp" value={d.client} onChange={(e) => set("client", e.target.value)} placeholder="Brew & Bloom café, Vijayawada" aria-invalid={tried && !!errs.client} />
              {tried && errs.client ? <span className="err">{errs.client}</span> : null}
            </div>
            <div className="field">
              <label htmlFor="m-sum">One-line summary</label>
              <input id="m-sum" className="inp" value={d.summary} onChange={(e) => set("summary", e.target.value)} placeholder="Shown on the mission card" aria-invalid={tried && !!errs.summary} />
              {tried && errs.summary ? <span className="err">{errs.summary}</span> : null}
            </div>
          </div>
          <div className="field">
            <label htmlFor="m-brief">The brief</label>
            <textarea id="m-brief" className="inp !min-h-[160px]" value={d.brief} onChange={(e) => set("brief", e.target.value)} placeholder="Who the client is, what they need, who will use it, and any limits. Leave an empty line between paragraphs." aria-invalid={tried && !!errs.brief} />
            {tried && errs.brief ? <span className="err">{errs.brief}</span> : <span className="hint">{d.brief.trim().length} characters</span>}
          </div>
          <Lines label="What to make" items={d.deliverables} onChange={(v) => set("deliverables", v)} placeholder="Desktop and mobile home page" error={tried ? errs.deliverables : ""} />
        </Panel>

        <Panel aria-labelledby="ed-hand">
          <PanelHead glyph="scroll" tone="gold" id="ed-hand" title="What to hand in" />
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="field">
              <label htmlFor="m-link">Link</label>
              <select id="m-link" className="inp" value={d.handIn.link} onChange={(e) => set("handIn", { ...d.handIn, link: e.target.value as HandIn["link"] })}>
                <option value="figma">Figma link</option>
                <option value="live">Live link</option>
                <option value="either">Live or Figma</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="m-shots">Screenshots (minimum)</label>
              <input id="m-shots" className="inp num" type="number" min={1} max={8} value={d.handIn.screenshots} onChange={(e) => set("handIn", { ...d.handIn, screenshots: Math.max(1, Math.min(8, Number(e.target.value) || 1)) })} />
            </div>
            <div className="field">
              <label htmlFor="m-gh">GitHub</label>
              <select id="m-gh" className="inp" value={d.handIn.github} onChange={(e) => set("handIn", { ...d.handIn, github: e.target.value as HandIn["github"] })}>
                <option value="required">Required</option>
                <option value="optional">Optional</option>
                <option value="no">Not needed</option>
              </select>
            </div>
          </div>
        </Panel>

        <Panel aria-labelledby="ed-rules">
          <PanelHead glyph="shield" tone="steel" id="ed-rules" title="Rules and checklist" />
          <Lines label="Rules" items={d.rules} onChange={(v) => set("rules", v)} placeholder="A rule players must follow" />
          <Lines label="Player checklist (shown while building)" items={d.checklist} onChange={(v) => set("checklist", v)} placeholder="A step to tick off" />
        </Panel>
      </div>

      <aside className="grid content-start gap-6 xl:sticky xl:top-6 xl:self-start" aria-label="Preview and publish">
        <Panel aria-labelledby="ed-prev">
          <h2 id="ed-prev" className="lab">
            Card preview
          </h2>
          <div className="cc quiet">
            <div className="flex items-start gap-3">
              <MissionRankMark rank={d.rank} />
              <div className="min-w-0 flex-1">
                <h3 className="h-card">{d.title || "Untitled mission"}</h3>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-4">
                  <SkillTag skill={d.skill} />
                  <span className="meta num">{timeLimit(d.minutes)}</span>
                </p>
              </div>
              <span className="font-[family-name:var(--font-display)] text-[22px] font-extrabold leading-none text-[var(--gold-ink)] num">+{d.xp}</span>
            </div>
            <p className="text-[14px] text-[var(--fg2)]">{d.summary || "One-line summary"}</p>
          </div>
        </Panel>

        <Panel aria-labelledby="ed-judge">
          <PanelHead glyph="judge" tone="gold" id="ed-judge" title="Judging sheet" sub="SB-W100 · same for every mission" />
          <div className="rubric" aria-hidden="true">
            {SB_W100.map((c) => (
              <i key={c.key} style={{ ["--w" as string]: c.weight }} />
            ))}
          </div>
          <p className="text-[13px] text-[var(--fg2)]">{SB_W100.map((c) => `${c.label} ${c.weight}`).join(" · ")}</p>
        </Panel>

        <Panel live={saved === "published"} aria-labelledby="ed-pub">
          <PanelHead glyph={saved === "published" ? "verify" : "bolt"} tone="gold" id="ed-pub" title={saved === "published" ? "Published" : saved === "draft" ? "Draft saved" : isNew ? "Not saved yet" : "Draft"} sub={saved === "published" ? "Live in the mission library" : "Only admins can see drafts"} />
          <div className="grid gap-2">
            <Button type="submit" block>
              <Icon name="check" size="sm" />
              {saved === "published" ? "Update mission" : "Publish"}
            </Button>
            <Button type="button" variant="ghost" block onClick={save("draft")}>
              Save as draft
            </Button>
          </div>
        </Panel>
      </aside>
    </form>
  );
}

function Lines({ label, items, onChange, placeholder, error }: { label: string; items: string[]; onChange: (v: string[]) => void; placeholder: string; error?: string }) {
  return (
    <fieldset className="grid gap-2">
      <legend className="lab mb-2">{label}</legend>
      {items.map((it, i) => (
        <div key={i} className="flex gap-2">
          <label className="sr" htmlFor={`${label}-${i}`}>
            {label} {i + 1}
          </label>
          <input id={`${label}-${i}`} className="inp" value={it} placeholder={placeholder} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} />
          <button type="button" className="btn-icon flex-none" aria-label={`Remove ${label.toLowerCase()} ${i + 1}`} disabled={items.length === 1} onClick={() => onChange(items.filter((_, j) => j !== i))}>
            <Icon name="x" size="sm" />
          </button>
        </div>
      ))}
      {error ? <span className="text-[13px] text-[var(--ember-ink)]">{error}</span> : null}
      <button type="button" className="btn-text justify-self-start" onClick={() => onChange([...items, ""])}>
        <Icon name="plus" size="sm" />
        Add line
      </button>
    </fieldset>
  );
}
