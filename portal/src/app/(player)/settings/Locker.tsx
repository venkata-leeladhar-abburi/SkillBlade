"use client";

import { Img } from "@/components/Img";
import { useEffect, useRef, useState } from "react";
import { Button, ButtonLink, Icon, SampleTag } from "@/components/ui";
import { SKILLS } from "@/lib/rank";
import type { Skill } from "@/lib/types";
import { Channel, Line, ThemePick, Toggle } from "./Controls";
import { DeleteAccount } from "./DeleteAccount";
import { Preview, type CardInfo } from "./Preview";
import { ELEMENTS, MOMENTS, START, YEARS, samePrefs, savePrefs, usePrefs, type MomentId, type Prefs } from "./prefs";

const SECTIONS = [
  { id: "account", label: "Account" },
  { id: "look", label: "Look" },
  { id: "privacy", label: "Privacy" },
  { id: "notifications", label: "Notifications" },
  { id: "help", label: "Help" },
  { id: "leave", label: "Log out or delete" },
];
const SKILL_ART: Record<Skill, { pic: string; text: string }> = {
  uxui: { pic: "/settings/nib.webp", text: "Screens, flows and prototypes" },
  fullstack: { pic: "/settings/key.webp", text: "Working pages and apps" },
};
const swap = <T,>(list: T[], v: T, on: boolean) => (on ? [...list.filter((x) => x !== v), v] : list.filter((x) => x !== v));

export function Locker({ card }: { card: CardInfo }) {
  const kept = usePrefs();
  // null = the form shows exactly what is saved
  const [draft, setDraft] = useState<Prefs | null>(null);
  const [tried, setTried] = useState(false);
  const [saved, setSaved] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  const p = draft ?? kept;
  const dirty = !!draft && !samePrefs(draft, kept);
  const set = (x: Partial<Prefs>) => {
    setDraft({ ...p, ...x });
    setSaved(0);
  };

  const tag = p.tag.trim();
  // the same rules as sign-up
  const errors = {
    tag: tag.length < 3 ? "Use at least 3 characters." : /[^\p{L}\p{M}\p{N} _-]/u.test(tag) ? "Use letters, numbers, spaces, - or _ only." : "",
    name: p.name.trim() ? "" : "Add your real name.",
    college: p.college.trim() ? "" : "Add your college.",
    skills: p.skills.length ? "" : "Pick at least one.",
  };
  const err = (k: keyof typeof errors) => (tried ? errors[k] : "");

  function save(e?: React.FormEvent) {
    e?.preventDefault();
    if (!dirty) return;
    const bad = (Object.keys(errors) as (keyof typeof errors)[]).find((k) => errors[k]);
    if (bad) {
      setTried(true);
      form.current?.querySelector<HTMLElement>(bad === "skills" ? "[data-skills] input" : `#set-${bad}`)?.focus();
      return;
    }
    savePrefs({ ...p, tag, name: p.name.trim(), college: p.college.trim() });
    setDraft(null);
    setTried(false);
    setSaved(Date.now());
  }
  function undo() {
    setDraft(null);
    setTried(false);
    setSaved(0);
    document.getElementById("account-h")?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(0), 4000);
    return () => clearTimeout(t);
  }, [saved]);
  useEffect(() => {
    if (!dirty) return;
    const stop = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", stop);
    return () => removeEventListener("beforeunload", stop);
  }, [dirty]);

  const text = (k: "tag" | "name" | "college", label: string, hint?: string, more?: React.ComponentProps<"input">) => (
    <div className="field" data-big={k === "tag" ? "" : undefined}>
      <label htmlFor={`set-${k}`}>{label}</label>
      <input id={`set-${k}`} className="lk-in" value={p[k]} onChange={(e) => set({ [k]: e.target.value })} aria-invalid={!!err(k)} aria-describedby={hint || err(k) ? `set-${k}-h` : undefined} {...more} />
      {hint || err(k) ? (
        <span id={`set-${k}-h`} className={err(k) ? "err" : "hint"} role={err(k) ? "alert" : undefined}>
          {err(k) || hint}
        </span>
      ) : null}
    </div>
  );

  return (
    <div className="lk">
      <div className="lk-left">
        <h1 className="h-page">Settings</h1>
        <Preview p={p} card={card} />
      </div>

      <div className="lk-all">
        <div className="lk-top">
          <SectionMenu />
          <SampleTag />
        </div>

        <Section id="account" title="Account">
          <form ref={form} className="lk-form" noValidate onSubmit={save}>
            {text("tag", "Player name", "Everyone sees this. You can change it once per season.", { maxLength: 16, autoComplete: "nickname", spellCheck: false })}
            {text("name", "Real name", "Only admins and judges see this.", { autoComplete: "name", maxLength: 80 })}
            {text("college", "College", undefined, { autoComplete: "organization", maxLength: 80 })}
            <fieldset className="lk-years">
              <legend>Year</legend>
              <div>
                {YEARS.map((y) => (
                  <label key={y}>
                    <input type="radio" name="year" checked={p.year === y} onChange={() => set({ year: y })} />
                    <span>{y}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="lk-tiles two" data-skills="" aria-describedby={err("skills") ? "set-skills-h" : undefined}>
              <legend>Skills</legend>
              <div>
                {(Object.keys(SKILLS) as Skill[]).map((s) => (
                  <label key={s} className="lk-tile">
                    <input type="checkbox" checked={p.skills.includes(s)} onChange={(e) => set({ skills: swap(p.skills, s, e.target.checked) })} />
                    <Img src={SKILL_ART[s].pic} alt="" width={1200} height={900} />
                    <span className="lk-tick" aria-hidden="true">
                      <Icon name="check" size="sm" />
                    </span>
                    <span className="lk-cap">
                      <b>{SKILLS[s].name}</b>
                      <small>{SKILL_ART[s].text}</small>
                    </span>
                  </label>
                ))}
              </div>
              {err("skills") ? (
                <p id="set-skills-h" className="lk-bad" role="alert">
                  {err("skills")}
                </p>
              ) : null}
            </fieldset>
            <fieldset className="lk-tiles four">
              <legend>Element</legend>
              <div>
                {ELEMENTS.map((x) => (
                  <label key={x} className="lk-tile">
                    <input type="radio" name="element" checked={p.element === x} onChange={() => set({ element: x })} />
                    <Img src={`/settings/${x.toLowerCase()}.webp`} alt="" width={720} height={720} />
                    <span className="lk-tick" aria-hidden="true">
                      <Icon name="check" size="sm" />
                    </span>
                    <span className="lk-cap">
                      <b>{x}</b>
                    </span>
                  </label>
                ))}
              </div>
              <p className="hint">Shown on your Rank Card.</p>
            </fieldset>
          </form>
        </Section>

        <Section id="look" title="Look" text="Changes at once and stays in this browser.">
          <ThemePick />
        </Section>

        <Section id="privacy" title="Privacy">
          <Line id="p-card" title="Public Rank Card" text="Anyone with your link can see your card and public projects.">
            <Toggle label="Public Rank Card" hint="p-card" on={p.publicCard} set={(v) => set({ publicCard: v })} />
          </Line>
          <Line id="p-boards" title="Show me on leaderboards" text="Your player name, rank, XP and ZP.">
            <Toggle label="Show me on leaderboards" hint="p-boards" on={p.boards} set={(v) => set({ boards: v })} />
          </Line>
          <Line id="p-women" title="List me on the women's board" text="Your overall place never changes.">
            <Toggle label="List me on the women's board" hint="p-women" on={p.women} set={(v) => set({ women: v })} />
          </Line>
          <Line id="p-find" title="Let companies find me" text="Coming later. Nothing is shared until you turn this on.">
            <Toggle label="Let companies find me" hint="p-find" on={p.companies} set={(v) => set({ companies: v })} />
          </Line>
          <Line id="p-name" title="Real name" text="Never shown in public. Only admins and judges see it.">
            <span className="lk-fixed">
              <Icon name="lock" size="sm" />
              Always private
            </span>
          </Line>
        </Section>

        <Section id="notifications" title="Notifications" text="Pick where each one reaches you.">
          {MOMENTS.map((m) => (
            <div key={m.id} className="lk-line lk-mom" role="group" aria-labelledby={`m-${m.id}`}>
              <Img src={m.pic} alt="" width={640} height={400} loading="lazy" />
              <div>
                <h3 id={`m-${m.id}`}>{m.title}</h3>
                <p>{m.text}</p>
              </div>
              <span className="lk-chs">
                {m.app === "none" ? null : <Channel kind="app" of={m.title} fixed={m.app === "always"} on={p.app.includes(m.id)} set={(v) => set({ app: swap<MomentId>(p.app, m.id, v) })} />}
                <Channel kind="mail" of={m.title} on={p.mail.includes(m.id)} set={(v) => set({ mail: swap<MomentId>(p.mail, m.id, v) })} />
              </span>
            </div>
          ))}
        </Section>

        <Section id="help" title="Help">
          <Line id="h-tour" title="How Skillblade works" text="Ranks, points and fair play, in a few short screens.">
            <ButtonLink href="/onboarding?tour=1" variant="ghost">
              Replay the rules tour
            </ButtonLink>
          </Line>
        </Section>

        <Section id="leave" title="Log out or delete">
          <Line
            id="l-out"
            title="Log out"
            text={
              <>
                Signed in with Google. You can sign back in any time.
              </>
            }
          >
            <ButtonLink href="/" variant="ghost">
              <Icon name="logout" size="sm" />
              Log out
            </ButtonLink>
          </Line>
          <Line id="l-del" title="Delete account" text="We ask you to confirm first.">
            <DeleteAccount tag={kept.tag || START.tag} />
          </Line>
        </Section>

        <div className="lk-bar on-dark" data-show={dirty || saved ? "" : undefined}>
          <p role="status">
            {dirty ? (
              "Unsaved changes"
            ) : saved ? (
              <>
                <Icon name="check" size="sm" />
                Saved in this browser
              </>
            ) : null}
          </p>
          {dirty ? (
            <>
              <button type="button" className="lk-undo" onClick={undo}>
                Undo
              </button>
              <Button variant="main" onClick={() => save()}>
                Save
              </Button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Section({ id, title, text, children }: { id: string; title: string; text?: string; children: React.ReactNode }) {
  return (
    <section className="lk-sec" id={id} aria-labelledby={`${id}-h`}>
      <header>
        <h2 id={`${id}-h`} tabIndex={-1}>
          {title}
        </h2>
        {text ? <p>{text}</p> : null}
      </header>
      {children}
    </section>
  );
}

/** Jump line above the sections. It marks the one you are reading. */
function SectionMenu() {
  const [now, setNow] = useState(SECTIONS[0].id);
  useEffect(() => {
    const find = () => {
      const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      const passed = SECTIONS.filter((s) => (document.getElementById(s.id)?.getBoundingClientRect().top ?? 1e9) < innerHeight * 0.38);
      setNow((end ? SECTIONS[SECTIONS.length - 1] : (passed[passed.length - 1] ?? SECTIONS[0])).id);
    };
    find();
    addEventListener("scroll", find, { passive: true });
    return () => removeEventListener("scroll", find);
  }, []);
  return (
    <nav className="lk-menu" aria-label="Settings sections">
      {SECTIONS.map((s) => (
        <a key={s.id} href={`#${s.id}`} aria-current={now === s.id ? "true" : undefined}>
          {s.label}
        </a>
      ))}
    </nav>
  );
}
