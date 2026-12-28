"use client";

import { Img } from "@/components/Img";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export interface Gate {
  id: string;
  label: string;
  value: string;
  unit: string;
  note: string;
  content: ReactNode;
}

/** One picture of the gatehouse. Phones get the tall cut of the same castle, so the battlements and the doorway stay whole. */
function GateArt({ id, look }: { id: string; look: "" | "-dark" }) {
  return (
    <picture className={look ? undefined : "lit"}>
      <source media="(max-width:540px)" srcSet={`/kingdom/gate-${id}-tall${look}.webp`} width={560} height={824} />
      <Img src={`/kingdom/gate-${id}${look}.webp`} alt="" width={1080} height={640} />
    </picture>
  );
}

/** The three gates of the profile. They are WAI-ARIA tabs: the open gate has its torches lit. #achievements, #projects and #matches link straight in. */
export function Gates({ gates }: { gates: Gate[] }) {
  const [active, setActive] = useState(gates[0].id);
  const base = useId();
  const root = useRef<HTMLDivElement>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const read = (scroll: boolean) => {
      const id = location.hash.slice(1);
      if (!gates.some((g) => g.id === id)) return;
      setActive(id);
      if (scroll) root.current?.scrollIntoView({ block: "start" });
    };
    const onHash = () => read(true);
    read(true);
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function open(id: string) {
    setActive(id);
    history.replaceState(history.state, "", `#${id}`);
  }

  function onKey(e: KeyboardEvent, i: number) {
    const last = gates.length - 1;
    const to = e.key === "ArrowRight" ? (i === last ? 0 : i + 1) : e.key === "ArrowLeft" ? (i === 0 ? last : i - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : -1;
    if (to < 0) return;
    e.preventDefault();
    open(gates[to].id);
    refs.current[to]?.focus();
  }

  return (
    <div className="gates" ref={root}>
      <div className="gates-row" role="tablist" aria-label="Achievements, projects and matches">
        {gates.map((g, i) => (
          <button
            key={g.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            className="gate on-dark"
            id={`${base}-t-${g.id}`}
            aria-selected={active === g.id}
            aria-controls={`${base}-p-${g.id}`}
            tabIndex={active === g.id ? 0 : -1}
            onClick={() => open(g.id)}
            onKeyDown={(e) => onKey(e, i)}
          >
            <span className="gate-art" aria-hidden="true">
              <GateArt id={g.id} look="-dark" />
              <GateArt id={g.id} look="" />
            </span>
            <span className="gate-t">
              <b>{g.label}</b>
              <span className="gate-n num">
                {g.value}
                <small>{g.unit}</small>
              </span>
              <span className="gate-s">{g.note}</span>
            </span>
          </button>
        ))}
      </div>
      {gates.map((g) => (
        <div key={g.id} className="gate-room" role="tabpanel" id={`${base}-p-${g.id}`} aria-labelledby={`${base}-t-${g.id}`} hidden={active !== g.id} tabIndex={0}>
          {g.content}
        </div>
      ))}
    </div>
  );
}
