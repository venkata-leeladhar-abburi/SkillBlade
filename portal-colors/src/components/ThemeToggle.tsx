"use client";

import { useEffect, useState } from "react";
import { THEME_KEY as KEY } from "@/lib/theme";

type Theme = "light" | "dark";

function apply(t: Theme) {
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem(KEY, t);
  } catch {}
}

const Sun = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="4.2" />
    <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
  </svg>
);
const Moon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
  </svg>
);

function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);
  return [
    theme,
    (t) => {
      apply(t);
      setTheme(t);
    },
  ];
}

/** Light / Dark switch (sidebar and Settings). */
export function ThemeToggle({ className }: { className?: string }) {
  const [theme, set] = useTheme();
  return (
    <div className={`seg theme-seg ${className ?? ""}`} role="group" aria-label="Colour theme" style={{ ["--n" as string]: 2 }}>
      <button type="button" aria-pressed={theme === "light"} onClick={() => set("light")}>
        <Sun />
        Light
      </button>
      <button type="button" aria-pressed={theme === "dark"} onClick={() => set("dark")}>
        <Moon />
        Dark
      </button>
    </div>
  );
}

/** One icon button for the phone top bar. */
export function ThemeButton() {
  const [theme, set] = useTheme();
  const next: Theme = theme === "dark" ? "light" : "dark";
  return (
    <button type="button" className="btn-icon theme-seg" onClick={() => set(next)} aria-label={`Switch to ${next} theme`}>
      {theme === "dark" ? <Sun /> : <Moon />}
    </button>
  );
}
