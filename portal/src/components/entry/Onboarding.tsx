"use client";

import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button, ButtonLink, Icon, Medal, RankEmblem, cx } from "@/components/ui";
import { RANKS, SKILLS, ZP_LOSS, ZP_START, ZP_WIN, fmt } from "@/lib/rank";
import type { Skill } from "@/lib/types";
import { remember } from "./player";
import { Logo, WORLDS, useStage } from "./Stage";

type Step = "name" | "skill" | "study" | "done" | "mission" | "judge" | "points" | "ranks";
/** Sign-up: one world opens for each question, then all four stand open. */
const JOIN: Step[] = ["name", "skill", "study", "done"];
/** The rules: one world, one rule. */
const RULES: Step[] = ["mission", "judge", "points", "ranks"];
const YEARS = ["1st", "2nd", "3rd", "4th", "Graduated"];
const DOES: Record<Skill, string> = { uxui: "Screens and flows in Figma", fullstack: "Working web apps" };

interface Form {
  tag: string;
  name: string;
  college: string;
  year: string;
  skills: Skill[];
}

export function Onboarding({ tour }: { tour: boolean }) {
  const [step, setStep] = useState<Step>(tour ? "mission" : "name");
  const [form, setForm] = useState<Form>({ tag: "", name: "", college: "", year: "", skills: [] });
  const [tried, setTried] = useState(false);
  const { show, onPick } = useStage();
  const [rank, setRank] = useState(-1);
  const box = useRef<HTMLElement>(null);
  const first = useRef(true);
  const id = useId();
  const tag = form.tag.trim();
  const list = RULES.includes(step) ? RULES : JOIN;
  const at = list.indexOf(step);

  const errors = {
    tag: tag.length < 3 ? "Use at least 3 characters." : "",
    name: form.name.trim() ? "" : "Add your real name.",
    skills: form.skills.length ? "" : "Pick at least one.",
    college: form.college.trim() ? "" : "Add your college.",
    year: form.year ? "" : "Pick your year.",
  };
  // how far the answers so far allow someone to go
  const reach = useRef(0);
  reach.current = errors.tag || errors.name ? 0 : errors.skills ? 1 : errors.college || errors.year ? 2 : 3;

  const climb = step === "done" || step === "ranks";
  useEffect(() => {
    if (climb) show(rank < 0 ? { kind: "all" } : { kind: "open", at: rank });
    else show({ kind: "open", at });
  }, [show, at, climb, rank]);
  useEffect(() => {
    onPick(climb ? setRank : null);
    return () => onPick(null);
  }, [climb, onPick]);

  useEffect(() => {
    setTried(false);
    setRank(-1);
    if (first.current) {
      first.current = false;
      if (!tour) return;
    }
    // each step opens with the keyboard already in the right place
    const t = window.setTimeout(() => box.current?.querySelector<HTMLElement>("[data-first]")?.focus({ preventScroll: true }), 60);
    box.current?.scrollTo(0, 0);
    return () => clearTimeout(t);
  }, [step, tour]);

  useEffect(() => {
    if (step === "done") remember({ tag, skills: form.skills, rank: "challenger" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // the browser's back button walks one step back
  const move = useCallback((s: Step) => {
    history.pushState(null, "", `${location.pathname}${location.search}#${s}`);
    setStep(s);
  }, []);
  useEffect(() => {
    const pop = () => {
      const h = location.hash.slice(1) as Step;
      if (tour) return setStep(RULES.includes(h) ? h : "mission");
      const i = RULES.includes(h) ? 3 : JOIN.indexOf(h);
      setStep(i >= 0 && i <= reach.current ? h : "name");
    };
    addEventListener("popstate", pop);
    return () => removeEventListener("popstate", pop);
  }, [tour]);

  const next = () => move(list[at + 1]);
  function submit(e: FormEvent, ok: boolean) {
    e.preventDefault();
    setTried(true);
    if (ok) return next();
    requestAnimationFrame(() => box.current?.querySelector<HTMLElement>("[aria-invalid='true'] input,input[aria-invalid='true']")?.focus());
  }
  const toggle = (s: Skill) => setForm((f) => ({ ...f, skills: f.skills.includes(s) ? f.skills.filter((x) => x !== s) : [...f.skills, s] }));
  const err = (k: keyof typeof errors) => (tried ? errors[k] : "");
  const mission = form.skills[0] === "fullstack" ? "/missions/menu-card" : "/missions/cafe-hero-card";

  const nav = (label: string, submits = false) => (
    <div className="en-nav">
      <Button variant="main" type={submits ? "submit" : "button"} onClick={submits ? undefined : next} data-first={submits ? undefined : true}>
        {label}
        <Icon name="arrow" size="sm" />
      </Button>
      {at > 0 || (list === RULES && !tour) ? (
        <button type="button" className="en-back" onClick={() => history.back()}>
          Back
        </button>
      ) : null}
    </div>
  );

  return (
    <main ref={box} className="en-panel">
      <header className="en-head">
        <Logo />
        {step === "done" ? null : (
          <p className="num">
            {at + 1} of {list === RULES ? 4 : 3}
          </p>
        )}
      </header>

      {step === "name" ? (
        <form className="en-body" key="name" noValidate onSubmit={(e) => submit(e, !errors.tag && !errors.name)}>
          <h1>Choose your player name</h1>
          <Field label="Player name" hint="Shown on your Rank Card and leaderboards." error={err("tag")} id={`${id}-tag`}>
            <input id={`${id}-tag`} data-first value={form.tag} maxLength={16} autoComplete="nickname" autoCapitalize="words" spellCheck={false} onChange={(e) => setForm({ ...form, tag: e.target.value })} aria-invalid={!!err("tag")} aria-describedby={`${id}-tag-h`} />
          </Field>
          <Field label="Real name" hint="Private. Only judges and admins see it." error={err("name")} id={`${id}-name`}>
            <input id={`${id}-name`} value={form.name} autoComplete="name" onChange={(e) => setForm({ ...form, name: e.target.value })} aria-invalid={!!err("name")} aria-describedby={`${id}-name-h`} />
          </Field>
          {nav("Continue", true)}
        </form>
      ) : null}

      {step === "skill" ? (
        <form className="en-body" key="skill" noValidate onSubmit={(e) => submit(e, !errors.skills)}>
          <h1 id={`${id}-sk`}>What do you build?</h1>
          <div className="en-pick" role="group" aria-labelledby={`${id}-sk`} aria-invalid={!!err("skills")}>
            {(Object.keys(SKILLS) as Skill[]).map((s, i) => (
              <label key={s}>
                <input type="checkbox" data-first={i ? undefined : true} checked={form.skills.includes(s)} onChange={() => toggle(s)} />
                <Medal glyph={SKILLS[s].glyph} tone={form.skills.includes(s) ? "green" : "steel"} size="md" />
                <span>
                  <b>{SKILLS[s].name}</b>
                  {DOES[s]}
                </span>
                <i aria-hidden="true">
                  <Icon name="check" size="sm" />
                </i>
              </label>
            ))}
          </div>
          <p className={cx("en-hint", err("skills") && "bad")} role={err("skills") ? "alert" : undefined}>
            {err("skills") || "Pick one, or both."}
          </p>
          {nav("Continue", true)}
        </form>
      ) : null}

      {step === "study" ? (
        <form className="en-body" key="study" noValidate onSubmit={(e) => submit(e, !errors.college && !errors.year)}>
          <h1>Where do you study?</h1>
          <Field label="College" error={err("college")} id={`${id}-college`}>
            <input id={`${id}-college`} data-first list={`${id}-colleges`} value={form.college} onChange={(e) => setForm({ ...form, college: e.target.value })} aria-invalid={!!err("college")} aria-describedby={`${id}-college-h`} />
            <datalist id={`${id}-colleges`}>
              {["RGUKT Ongole", "RGUKT Nuzvid", "RGUKT Basar", "RGUKT RK Valley"].map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <fieldset className="en-years" aria-invalid={!!err("year")}>
            <legend>Year</legend>
            <div>
              {YEARS.map((y) => (
                <label key={y}>
                  <input type="radio" name="year" value={y} checked={form.year === y} onChange={() => setForm({ ...form, year: y })} />
                  <span>{y}</span>
                </label>
              ))}
            </div>
            <p className={cx("en-hint", err("year") && "bad")} role={err("year") ? "alert" : undefined}>
              {err("year")}
            </p>
          </fieldset>
          {nav("Create my player", true)}
        </form>
      ) : null}

      {step === "done" ? (
        <section className="en-body" key="done">
          <h1>You&apos;re in, {tag || "Player"}</h1>
          <p className="en-lead">Four worlds, one for every rank. You start in the first.</p>
          <Climb at={rank} pick={setRank} />
          <div className="en-nav">
            <ButtonLink href={mission} variant="main" data-first>
              Start first mission
              <Icon name="arrow" size="sm" />
            </ButtonLink>
            <button type="button" className="en-back" onClick={() => move("mission")}>
              How it works
            </button>
          </div>
        </section>
      ) : null}

      {step === "mission" ? (
        <section className="en-body" key="mission">
          <h1>Take a mission</h1>
          <p className="en-lead">Pick a brief, start the clock, and build it in time.</p>
          {nav("Next")}
        </section>
      ) : null}
      {step === "judge" ? (
        <section className="en-body" key="judge">
          <h1>Get judged</h1>
          <p className="en-lead">A real judge scores your work out of 100 and tells you why.</p>
          {nav("Next")}
        </section>
      ) : null}
      {step === "points" ? (
        <section className="en-body" key="points">
          <h1>XP climbs. ZP fights.</h1>
          <Points />
          {nav("Next")}
        </section>
      ) : null}
      {step === "ranks" ? (
        <section className="en-body" key="ranks">
          <h1>Climb four ranks</h1>
          <Climb at={rank} pick={setRank} />
          <div className="en-nav">
            <ButtonLink href={tour ? "/settings" : mission} variant="main" data-first>
              {tour ? "Back to Settings" : "Start first mission"}
              <Icon name="arrow" size="sm" />
            </ButtonLink>
            <button type="button" className="en-back" onClick={() => history.back()}>
              Back
            </button>
          </div>
        </section>
      ) : null}
    </main>
  );
}

function Field({ label, hint, error, id, children }: { label: string; hint?: string; error: string; id: string; children: ReactNode }) {
  return (
    <div className="en-field">
      <label htmlFor={id}>{label}</label>
      {children}
      <p id={`${id}-h`} className={cx("en-hint", error && "bad")} role={error ? "alert" : undefined}>
        {error || hint}
      </p>
    </div>
  );
}

/** The four ranks. Picking one opens its world on the right. */
function Climb({ at, pick }: { at: number; pick: (i: number) => void }) {
  return (
    <ol className="en-climb">
      {RANKS.map((r, i) => (
        <li key={r.key}>
          <button type="button" aria-pressed={i === at} onClick={() => pick(i === at ? -1 : i)}>
            <RankEmblem rankKey={r.key} size={46} />
            <span>
              <b>{r.name}</b>
              {WORLDS[i].place}
            </span>
            <small className="num">
              {i ? `${fmt(r.minXp)} XP` : "You start here"}
              {i ? <span>{`${r.missions} missions${r.sRank ? `, ${r.sRank} S-rank` : ""}`}</span> : null}
            </small>
          </button>
        </li>
      ))}
    </ol>
  );
}

/** Try it once and the difference is clear: XP only goes up, ZP moves both ways. */
function Points() {
  const [xp, setXp] = useState(0);
  const [zp, setZp] = useState(ZP_START);
  const [last, setLast] = useState("");
  const play = (dx: number, dz: number, say: string) => {
    setXp((v) => v + dx);
    setZp((v) => v + dz);
    setLast(say);
  };
  return (
    <>
      <dl className="en-pts">
        <div>
          <dt>XP</dt>
          <dd className="num" key={`x${xp}`}>
            {fmt(xp)}
          </dd>
          <dd>Never lost</dd>
        </div>
        <div>
          <dt>ZP</dt>
          <dd className="num" key={`z${zp}`}>
            {fmt(zp)}
          </dd>
          <dd>Your match rating</dd>
        </div>
      </dl>
      <div className="en-try" role="group" aria-label="Try it">
        <button type="button" onClick={() => play(60, 0, "XP goes up. ZP stays.")}>
          Finish a mission
        </button>
        <button type="button" onClick={() => play(0, ZP_WIN, `ZP goes up by ${ZP_WIN}.`)}>
          Win a duel
        </button>
        <button type="button" onClick={() => play(0, ZP_LOSS, `ZP drops by ${-ZP_LOSS}. Your XP is safe.`)}>
          Lose a duel
        </button>
      </div>
      <p className="en-hint" aria-live="polite">
        {last || "Try one."}
      </p>
    </>
  );
}
