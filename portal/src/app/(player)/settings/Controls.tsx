"use client";

import { Img } from "@/components/Img";
import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui";
import { THEME_KEY } from "@/lib/theme";

/** Wide switch that says On or Off in words, not only by colour. */
export function Toggle({ label, hint, on, set }: { label: string; hint?: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} aria-describedby={hint} className="lk-sw" onClick={() => set(!on)}>
      <span aria-hidden="true">{on ? "On" : "Off"}</span>
      <i aria-hidden="true" />
    </button>
  );
}

/** One line: what it is at the left, its control at the right. */
export function Line({ id, title, text, children }: { id: string; title: string; text: ReactNode; children: ReactNode }) {
  return (
    <div className="lk-line">
      <div>
        <h3>{title}</h3>
        <p id={id}>{text}</p>
      </div>
      {children}
    </div>
  );
}

const Mail = () => (
  <svg viewBox="0 0 24 24" className="ic sm" aria-hidden="true">
    <path d="M3 5.5h18v13H3zM3.5 6l8.5 7 8.5-7" />
  </svg>
);

/** App and Email, each its own button. */
export function Channel({ kind, of, on, set, fixed }: { kind: "app" | "mail"; of: string; on: boolean; set?: (v: boolean) => void; fixed?: boolean }) {
  const name = kind === "app" ? "App" : "Email";
  const icon = kind === "app" ? <Icon name="bell" size="sm" /> : <Mail />;
  if (fixed)
    return (
      <span className="lk-ch" data-fixed="">
        {icon}
        {name}
        <Icon name="lock" size="sm" />
        <span className="sr">, always on</span>
      </span>
    );
  return (
    <button type="button" className="lk-ch" aria-pressed={on} aria-label={`${of}: ${name}`} onClick={() => set?.(!on)}>
      {icon}
      {name}
      {on ? <Icon name="check" size="sm" /> : <i aria-hidden="true" />}
    </button>
  );
}

type Theme = "light" | "dark";

/** Two small working copies of the portal. The page changes the moment one is picked. */
export function ThemePick() {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    const el = document.documentElement;
    const look = () => setTheme(el.dataset.theme === "dark" ? "dark" : "light");
    look();
    // the switch in the sidebar can change it too
    const mo = new MutationObserver(look);
    mo.observe(el, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  function choose(t: Theme) {
    document.documentElement.dataset.theme = t;
    try {
      localStorage.setItem(THEME_KEY, t);
    } catch {}
  }
  return (
    <fieldset className="lk-themes">
      <legend className="sr">Theme</legend>
      {(
        [
          { id: "light", name: "Light", text: "Poster paper" },
          { id: "dark", name: "Dark", text: "Night arena" },
        ] as const
      ).map((t) => (
        <label key={t.id} className="lk-theme" data-look={t.id}>
          <input type="radio" name="theme" checked={theme === t.id} onChange={() => choose(t.id)} />
          <Mini />
          <span className="lk-tick" aria-hidden="true">
            <Icon name="check" size="sm" />
          </span>
          <span className="lk-cap">
            <b>{t.name}</b>
            <small>{t.text}</small>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

function Mini() {
  return (
    <span className="lk-mini" aria-hidden="true">
      <span className="m-side">
        <Img src="/brand/skillblade-z.webp" alt="" />
        <i className="on" />
        <i />
        <i />
        <i />
      </span>
      <span className="m-page">
        <b>Season 5</b>
        <span className="m-hero">
          <Img src="/notifications/cup-s.webp" alt="" />
          <span>
            <em>2,036</em>
            <i />
            <u />
          </span>
        </span>
        <span className="m-rows">
          <i />
          <i />
          <i />
        </span>
      </span>
    </span>
  );
}
