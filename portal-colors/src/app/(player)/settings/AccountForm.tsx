"use client";

import { useRef, useState } from "react";
import { Button, Icon } from "@/components/ui";

type Data = { tag: string; name: string; college: string; year: string; skills: string[] };
const YEARS = ["1st year", "2nd year", "3rd year", "4th year", "Graduated"];
const same = (a: Data, b: Data) => a.tag === b.tag && a.name === b.name && a.college === b.college && a.year === b.year && [...a.skills].sort().join() === [...b.skills].sort().join();

export function AccountForm({ start, skills }: { start: Data; skills: { id: string; name: string }[] }) {
  const [kept, setKept] = useState(start);
  const [form, setForm] = useState(start);
  const [tried, setTried] = useState(false);
  const [saved, setSaved] = useState(false);
  const box = useRef<HTMLFormElement>(null);
  const dirty = !same(form, kept);
  const tag = form.tag.trim();
  // the same rules as sign-up
  const errors = {
    tag: tag.length < 3 ? "Use at least 3 characters." : /[^\p{L}\p{M}\p{N} _-]/u.test(tag) ? "Use letters, numbers, spaces, - or _ only." : "",
    name: form.name.trim() ? "" : "Add your real name.",
    college: form.college.trim() ? "" : "Add your college.",
    skills: form.skills.length ? "" : "Pick at least one.",
  };
  const err = (k: keyof typeof errors) => (tried ? errors[k] : "");
  const set = (p: Partial<Data>) => {
    setForm((f) => ({ ...f, ...p }));
    setSaved(false);
  };

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!dirty) return;
    setTried(true);
    const bad = (Object.keys(errors) as (keyof typeof errors)[]).find((k) => errors[k]);
    if (bad) {
      box.current?.querySelector<HTMLElement>(bad === "skills" ? 'input[type="checkbox"]' : `#set-${bad}`)?.focus();
      return;
    }
    const clean = { ...form, tag, name: form.name.trim(), college: form.college.trim() };
    setForm(clean);
    setKept(clean);
    setTried(false);
    setSaved(true);
  }

  const text = (k: "tag" | "name" | "college", label: string, hint?: string, more?: React.ComponentProps<"input">) => (
    <div className="field">
      <label htmlFor={`set-${k}`}>{label}</label>
      <input id={`set-${k}`} className="inp" value={form[k]} onChange={(e) => set({ [k]: e.target.value })} aria-invalid={!!err(k)} aria-describedby={hint || err(k) ? `set-${k}-h` : undefined} {...more} />
      {hint || err(k) ? (
        <span id={`set-${k}-h`} className={err(k) ? "err" : "hint"} role={err(k) ? "alert" : undefined}>
          {err(k) || hint}
        </span>
      ) : null}
    </div>
  );

  return (
    <form ref={box} className="set-form" noValidate onSubmit={save}>
      {text("tag", "Player name", "You can change it once per season.", { maxLength: 16, autoComplete: "nickname", spellCheck: false })}
      {text("name", "Real name", "Only admins and judges see this.", { autoComplete: "name" })}
      {text("college", "College", undefined, { autoComplete: "organization" })}
      <div className="field">
        <label htmlFor="set-year">Year</label>
        <select id="set-year" className="inp" value={form.year} onChange={(e) => set({ year: e.target.value })}>
          {YEARS.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
      </div>
      <fieldset aria-describedby={err("skills") ? "set-skills-h" : undefined}>
        <legend className="lab">Skills</legend>
        <div>
          {skills.map((s) => (
            <label key={s.id} className="check">
              <input type="checkbox" checked={form.skills.includes(s.id)} onChange={(e) => set({ skills: e.target.checked ? [...form.skills, s.id] : form.skills.filter((x) => x !== s.id) })} />
              <span className="ct">{s.name}</span>
            </label>
          ))}
        </div>
        {err("skills") ? (
          <p id="set-skills-h" className="set-bad" role="alert">
            {err("skills")}
          </p>
        ) : null}
      </fieldset>
      <div className="set-save" data-dirty={dirty ? "" : undefined}>
        <Button type="submit" variant="main" aria-disabled={!dirty}>
          Save changes
        </Button>
        {dirty ? (
          <button
            type="button"
            className="btn-text"
            onClick={() => {
              setForm(kept);
              setTried(false);
              box.current?.querySelector<HTMLElement>("#set-tag")?.focus();
            }}
          >
            Undo
          </button>
        ) : null}
        <p role="status">
          {dirty ? (
            "You have unsaved changes."
          ) : saved ? (
            <>
              <Icon name="check" size="sm" />
              Saved for this preview. It&apos;s sample data, so it resets when you leave the page.
            </>
          ) : null}
        </p>
      </div>
    </form>
  );
}
