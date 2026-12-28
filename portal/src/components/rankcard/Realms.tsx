"use client";

import { Img } from "@/components/Img";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as Pe, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { CardData } from "@/lib/performance";
import { RANKS, fmt } from "@/lib/rank";
import { ButtonLink, Icon, cx } from "../ui";
import type { Journey, State } from "./realms/engine";
import type { PlaceKey } from "./realms/places";
import { soundscape } from "./realms/sound";

/** The four places, in the order a player reaches them. */
export const REALMS: { key: PlaceKey; place: string; still: string; act: string; end: string; wait: number }[] = [
  { key: "moor", place: "The Field of Blades", still: "/ascent/mountain.webp", act: "Hold to draw your blade", end: "Your blade is out of the ground", wait: 3 },
  { key: "forge", place: "The Forge", still: "/ascent/blader-world.webp", act: "Strike the iron", end: "Your blade is forged", wait: 3.6 },
  { key: "sky", place: "The Cloud Gate", still: "/ascent/rider-world.webp", act: "Hold to ride through", end: "You ride your blade", wait: 5.4 },
  { key: "court", place: "The Crown Court", still: "/ascent/elite-world.webp", act: "Hold to raise your blade", end: "Your blade wears the crown", wait: 5.6 },
];

/** Glyphs for the action medallion, drawn for the same 24 box and gold as the portal icons. */
const MARKS: Record<"walk" | PlaceKey, ReactNode> = {
  walk: <path d="M12 1.6 21 12l-3 2.7L12 8.2l-6 6.5L3 12ZM12 11.4l6.6 7.4-2.7 2.6L12 17.3l-3.9 4.1-2.7-2.6Z" />,
  moor: <use href="#g-sword" />,
  forge: <path transform="rotate(38 12 12)" d="M3.4 3.2 5.2 1.6h10.6l4.6 2.9v2.4l-4.6 1.9h-1.7v1h-1v11.4L12 22.8l-1.1-1.6V9.8h-1v-1H5.2L3.4 7.2Z" />,
  sky: <path fillRule="evenodd" d="M12 .4l2.7 6.2c.3.8 1.9 2.4 2.7 2.7L23.6 12l-6.2 2.7c-.8.3-2.4 1.9-2.7 2.7L12 23.6l-2.7-6.2c-.3-.8-1.9-2.4-2.7-2.7L.4 12l6.2-2.7c.8-.3 2.4-1.9 2.7-2.7ZM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z" />,
  court: <use href="#g-crown" />,
};
const HEX = "M0-56 48.5-28V28L0 56-48.5 28V-28Z";

/** What still stands between the player and a rank, in a few words. */
function distance(i: number, mine: number, d: CardData, missions: number, sRank: number) {
  if (i < mine) return "Reached";
  if (i === mine) return "Your rank";
  const r = RANKS[i];
  const xp = Math.max(0, r.minXp - d.xp);
  const ms = Math.max(0, r.missions - missions);
  const sr = Math.max(0, r.sRank - sRank);
  const p = [xp ? `${fmt(xp)} XP` : "", ms ? `${ms} mission${ms > 1 ? "s" : ""}` : "", sr ? `${sr} S-rank${sr > 1 ? "s" : ""}` : ""].filter(Boolean);
  return `${p.length > 1 ? `${p.slice(0, -1).join(", ")} and ${p[p.length - 1]}` : (p[0] ?? "0 XP")} away`;
}

/** Fetch a world before it is asked for. Skipped when the browser is set to save data. */
export function fetchWorld(i: number) {
  if (!REALMS[i]) return;
  new Image().src = `/ascent/start/${REALMS[i].key}${innerWidth <= innerHeight ? "-tall" : ""}.webp`;
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
  const low = matchMedia("(pointer: coarse)").matches || innerWidth < 900;
  import("./realms/engine").then((m) => m.preload(REALMS[i].key, low)).catch(() => {});
}

/** The way onward: a small picture of the place, its name, and the gold end that says "go". */
function Onward({ label, name, pic, onClick }: { label: string; name: string; pic: string; onClick: () => void }) {
  return (
    <button type="button" className="rj-on" onClick={onClick}>
      <Img src={pic} alt="" width={96} height={72} />
      <span>
        <small>{label}</small>
        <b>{name}</b>
      </span>
      <i className="go" aria-hidden="true">
        <Icon name="arrow" size="sm" />
      </i>
    </button>
  );
}

/**
 * The journey itself: four places you walk through, one after another.
 * Scroll, drag, arrow keys or one button all move you forward. Each place ends in something you do.
 */
export function Realms({ start, mine, d, missions, sRank, onClose }: { start: number; mine: number; d: CardData; missions: number; sRank: number; onClose: () => void }) {
  const [at, setAt] = useState(start);
  const [to, setTo] = useState(start);
  const [veil, setVeil] = useState(true);
  const [s, setS] = useState<State | null>(null);
  const [moved, setMoved] = useState(false);
  const [sound, setSound] = useState(false);
  const [dead, setDead] = useState(false);
  const [touch] = useState(() => matchMedia("(pointer: coarse)").matches);
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const eng = useRef<Journey | null>(null);
  const snd = useRef<ReturnType<typeof soundscape> | null>(null);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const still = useRef(false);
  const go = useRef(start);

  const load = useCallback((i: number) => {
    if (go.current !== i) return;
    setAt(i);
    setS(null);
    if (!eng.current) return setVeil(false);
    eng.current.enter(REALMS[i].key).then(
      () => {
        if (go.current !== i) return;
        setVeil(false);
        if (!still.current) eng.current?.to(0.045);
        fetchWorld(i + 1);
      },
      () => setDead(true),
    );
  }, []);
  const travel = useCallback(
    (i: number) => {
      go.current = i;
      setTo(i);
      setVeil(true);
      setMoved(false);
      window.setTimeout(() => load(i), still.current ? 0 : 620);
    },
    [load],
  );

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    const over = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    still.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const low = matchMedia("(pointer: coarse)").matches || innerWidth < 900;
    snd.current = soundscape();
    box.current?.focus();
    let gone = false;
    go.current = start;
    const size = () => eng.current?.size();
    // let the zoom and the picture finish first: nothing heavy runs while something is moving
    const calm = new Promise((ok) => window.setTimeout(ok, still.current ? 0 : 900));
    Promise.all([import("./realms/engine"), calm]).then(([{ Journey }]) => {
      if (gone || !cv.current) return;
      const e = new Journey(cv.current, { low, still: still.current, change: setS, sound: (n) => snd.current?.play(n) });
      if (!e.ok) {
        setDead(true);
        return;
      }
      eng.current = e;
      if (process.env.NODE_ENV !== "production") (window as unknown as { __journey?: Journey }).__journey = e;
      load(start);
    }, () => setDead(true));
    addEventListener("resize", size);
    return () => {
      gone = true;
      go.current = -1;
      removeEventListener("resize", size);
      document.documentElement.style.overflow = over;
      eng.current?.dispose();
      eng.current = null;
      snd.current?.close();
      back?.focus({ preventScroll: true });
    };
  }, [start, load]);

  useEffect(() => snd.current?.place(sound ? REALMS[at].key : null), [sound, at]);

  // scroll moves you along the path
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const px = e.deltaY * (e.deltaMode === 1 ? 32 : 1);
      eng.current?.step(Math.max(-0.05, Math.min(0.05, px * 0.00042)));
      if (px > 0) setMoved(true);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  const phase = s?.phase ?? "load";
  const place = REALMS[at];
  const rank = RANKS[at];
  const open = at <= mine;
  const dist = distance(at, mine, d, missions, sRank);
  const ready = !veil && phase !== "load";
  // the one thing to press always has the keyboard
  useEffect(() => {
    if (!ready) return;
    // after the moment, wait for the end panel: the key may still be held down
    const id = window.setTimeout(() => box.current?.querySelector<HTMLElement>(".rj-do,.rj-done a,.rj-done button")?.focus({ preventScroll: true }), phase === "done" ? REALMS[at].wait * 1000 + 200 : 0);
    return () => clearTimeout(id);
  }, [ready, phase, at]);

  function press(on: boolean) {
    const e = eng.current;
    if (!e) return;
    if (phase === "walk") {
      if (still.current) {
        if (on) e.step(0.25);
      } else e.walk(on ? 1 : 0);
      if (on) setMoved(true);
    } else {
      e.walk(0);
      if (phase === "moment") {
        if (place.key === "forge") {
          if (on) e.strike();
        } else e.hold(on);
      }
    }
    if (!on) e.hold(false);
  }
  function keys(e: React.KeyboardEvent, down: boolean) {
    if (e.key === "Escape" && down) return onClose();
    if (e.key === "Tab" && down) {
      const f = [...(box.current?.querySelectorAll<HTMLElement>("button:not([disabled]),a[href]") ?? [])].filter((x) => x.offsetParent !== null);
      const i = f.indexOf(document.activeElement as HTMLElement);
      if (f.length && ((e.shiftKey && i <= 0) || (!e.shiftKey && i === f.length - 1))) {
        e.preventDefault();
        f[e.shiftKey ? f.length - 1 : 0].focus();
      }
      return;
    }
    const w = ["ArrowUp", "w", "W"].includes(e.key) ? 1 : ["ArrowDown", "s", "S"].includes(e.key) ? -1 : 0;
    if (!w) return;
    e.preventDefault();
    if (still.current) {
      if (down && !e.repeat) eng.current?.step(w * 0.25);
    } else eng.current?.walk(down ? w : 0);
    if (down && w > 0) setMoved(true);
  }
  function move(e: Pe) {
    const r = e.currentTarget.getBoundingClientRect();
    if (e.pointerType === "mouse") {
      eng.current?.point(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
      return;
    }
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    eng.current?.point(((e.clientX - r.left) / r.width) * 2 - 1, 0);
    eng.current?.step(((g.y - e.clientY) / r.height) * 0.5);
    if (g.y - e.clientY > 2) setMoved(true);
    g.y = e.clientY;
  }

  const doing = phase === "moment" ? place.act : "Hold to move forward";
  return createPortal(
    <div
      ref={box}
      className={cx("rj on-dark", `at-${place.key}`)}
      data-phase={phase}
      role="dialog"
      aria-modal="true"
      aria-label={`${place.place}, ${rank.name}`}
      tabIndex={-1}
      onKeyDown={(e) => keys(e, true)}
      onKeyUp={(e) => keys(e, false)}
      onPointerMove={move}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse" && !(e.target as HTMLElement).closest("button,a")) drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
      }}
      onPointerUp={() => {
        drag.current = null;
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
    >
      <canvas ref={cv} aria-hidden="true" />
      {dead ? <Img className="rj-still" src={place.still} alt="" /> : null}
      <i className="rj-edge" aria-hidden="true" />

      <header className="rj-top">
        <p>
          <Img src={`/rank/${rank.key}-rank.svg`} alt="" width={44} height={44} />
          <span>
            <b>{rank.name}</b>
            <small className="num">
              <Icon name={open ? "check" : "lock"} size="sm" />
              {dist}
            </small>
          </span>
        </p>
        <div>
          <button type="button" aria-pressed={sound} onClick={() => setSound((v) => !v)}>
            Sound {sound ? "on" : "off"}
          </button>
          <button type="button" onClick={onClose}>
            <Icon name="x" size="sm" />
            Leave
          </button>
        </div>
      </header>

      <h2 className={cx("rj-title", ready && !moved && phase === "walk" && "on")}>{place.place}</h2>

      {ready && (phase === "walk" || phase === "moment") ? (
        <div className="rj-act" key={`${at}-${phase}`}>
          <button
            type="button"
            className={cx("rj-do", phase === "moment" && "now")}
            style={{ "--h": phase === "moment" ? (place.key === "forge" ? (s?.hits ?? 0) / 3 : (s?.hold ?? 0)) : 0 } as CSSProperties}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              press(true);
            }}
            onPointerUp={() => press(false)}
            onPointerCancel={() => press(false)}
            onLostPointerCapture={() => press(false)}
            onBlur={() => press(false)}
            onContextMenu={(e) => e.preventDefault()}
            onKeyDown={(e) => {
              if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                e.preventDefault();
                press(true);
              }
            }}
            onKeyUp={(e) => (e.key === " " || e.key === "Enter") && press(false)}
          >
            <svg className="rj-ring" viewBox="-60 -60 120 120" aria-hidden="true">
              <path d={HEX} pathLength={100} className={cx(phase === "moment" && place.key === "forge" && "three")} />
              <path d={HEX} pathLength={100} className="fill" />
            </svg>
            <span className="gi" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <g filter="url(#f-glyph)">{MARKS[phase === "moment" ? place.key : "walk"]}</g>
              </svg>
              <i />
            </span>
            <span className="sr">{doing}</span>
          </button>
          {phase === "moment" ? <p>{doing}</p> : moved ? null : <p>{touch ? "Drag or hold to move forward" : "Scroll or hold to move forward"}</p>}
        </div>
      ) : null}

      {dead ? (
        <div className="rj-done now" role="status">
          <h3>{place.place}</h3>
          <p>This browser can&apos;t open the 3D world, so here is a picture of it.</p>
          <div>
            {at < 3 ? <Onward label="Next world" name={REALMS[at + 1].place} pic={`/worlds/${REALMS[at + 1].key}.webp`} onClick={() => travel(at + 1)} /> : <Onward label="Back to" name="The mountain" pic="/ascent/mountain.webp" onClick={onClose} />}
          </div>
        </div>
      ) : null}

      {ready && !dead && phase === "done" ? (
        <div className="rj-done" key={`done-${at}`} role="status" style={{ "--wait": `${place.wait}s` } as CSSProperties}>
          <h3>{rank.name}</h3>
          <p>{open ? place.end : `This is ${dist}`}.</p>
          <div>
            {open ? null : (
              <ButtonLink href="/missions" variant="main">
                Climb with a mission
              </ButtonLink>
            )}
            {at < 3 ? <Onward label="Next world" name={REALMS[at + 1].place} pic={`/worlds/${REALMS[at + 1].key}.webp`} onClick={() => travel(at + 1)} /> : <Onward label="Back to" name="The mountain" pic="/ascent/mountain.webp" onClick={onClose} />}
          </div>
        </div>
      ) : null}

      <nav className="rj-rail" aria-label="Places">
        {REALMS.map((r, i) => (
          <button key={r.key} type="button" className={cx(i <= mine && "open")} aria-current={i === at ? "step" : undefined} aria-label={`${r.place}, ${RANKS[i].name}`} onClick={() => i !== go.current && travel(i)} style={{ "--p": i < at ? 1 : i === at ? (s?.t ?? 0) : 0 } as CSSProperties}>
            <Img src={`/rank/${RANKS[i].key}-rank.svg`} alt="" width={34} height={34} />
          </button>
        ))}
      </nav>

      <div className={cx("rj-veil", veil && "on", dead && "off")} aria-live="polite">
        {/* the first view of the place as a picture. The live world takes over underneath, from the same spot. */}
        <picture key={to}>
          <source media="(max-aspect-ratio: 1/1)" srcSet={`/ascent/start/${REALMS[to].key}-tall.webp`} />
          <Img src={`/ascent/start/${REALMS[to].key}.webp`} alt="" />
        </picture>
        <i className="rj-edge" aria-hidden="true" />
        <b>{REALMS[to].place}</b>
        <span className="rj-load" style={{ "--v": s?.load ?? 0 } as CSSProperties} />
      </div>
    </div>,
    document.body,
  );
}
