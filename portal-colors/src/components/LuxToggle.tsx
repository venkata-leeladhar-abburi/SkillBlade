"use client";

import { useEffect, useState } from "react";
import { LUX_KEY } from "@/lib/theme";

const OPTIONS = [
  { id: "now", label: "Now" },
  { id: "a", label: "A" },
  { id: "b", label: "B" },
];

/** Preview only: compare the current colours with designs A and B. */
export function LuxToggle() {
  const [lux, setLux] = useState("a");
  useEffect(() => setLux(document.documentElement.dataset.lux ?? "a"), []);
  return (
    <div className="seg" role="group" aria-label="Colour design" style={{ ["--n" as string]: 3 }}>
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={lux === o.id}
          onClick={() => {
            document.documentElement.dataset.lux = o.id;
            try {
              localStorage.setItem(LUX_KEY, o.id);
            } catch {}
            setLux(o.id);
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
