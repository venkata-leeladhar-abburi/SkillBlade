"use client";

import { Img } from "@/components/Img";
import { useState } from "react";
import { Icon, cx } from "@/components/ui";
import { MenuCard } from "./MenuCard";

type Note = { n: number; ok: boolean; title: string; text: string; fixed?: string; at: string };

/** The judge's notes pinned to the exact places on the real, working project. The switch shows the same card with the suggested fix. */
const NOTES: Note[] = [
  { n: 1, ok: true, title: "Fits every screen", text: "The same card on a laptop and a phone, from 320 to 1440 wide. Nothing breaks.", at: "wide" },
  { n: 2, ok: false, title: "Veg mark is hard to see", text: "Dark green on a dark photo gets lost. Give it a light backing.", fixed: "A light backing, and the mark reads at a glance.", at: "veg" },
  { n: 3, ok: true, title: "Add button feels instant", text: "Press plus or minus on the phone. Both screens update at once.", at: "add" },
  { n: 4, ok: false, title: "No focus style", text: "People who use a keyboard can't see which button they are on.", fixed: "A clear ring shows which button is selected.", at: "focus" },
];

export function Feedback({ judge }: { judge: string }) {
  const [fixed, setFixed] = useState(false);
  const [count, setCount] = useState(2);
  const [on, setOn] = useState<number | null>(null);

  const pin = (at: string) => {
    const x = NOTES.find((q) => q.at === at)!;
    const done = fixed && !x.ok;
    return (
      <a href={`#mrs-note-${x.n}`} className={cx("mrs-pin", `at-${at}`)} data-ok={x.ok || done || undefined} data-on={on === x.n || undefined} aria-label={`Note ${x.n}: ${x.title}`} onClick={(e) => { e.preventDefault(); setOn(x.n); document.getElementById(`mrs-note-${x.n}`)?.focus({ preventScroll: window.innerWidth > 1100 }); }} onMouseEnter={() => setOn(x.n)} onMouseLeave={() => setOn(null)}>
        <i>{done ? <Icon name="check" size="sm" /> : x.n}</i>
      </a>
    );
  };

  return (
    <div className="mrs-fb">
      <div className="mrs-h">
        <div>
          <h2 id="fb-h">What the judge saw</h2>
          <p>Your real card, and it works. Press plus on the phone.</p>
        </div>
        <div className="mrs-seg" role="group" aria-label="Which version to show">
          <button type="button" aria-pressed={!fixed} onClick={() => setFixed(false)}>As you built it</button>
          <button type="button" aria-pressed={fixed} onClick={() => setFixed(true)}>With the fix</button>
        </div>
      </div>

      <div className="mrs-desk">
        <div className="mrs-set">
        <picture>
          <source media="(max-width:700px)" srcSet="/results/desk-m.webp" />
          <Img src="/results/desk.webp" alt="" width={2400} height={1400} loading="lazy" />
        </picture>
        <div className="mrs-lap">
          <MenuCard wide fixed={fixed} count={count} />
          {pin("wide")}
        </div>
        <div className="mrs-phone">
          <MenuCard fixed={fixed} count={count} setCount={setCount} />
          <b className="mrs-isle" aria-hidden="true" />
          {pin("veg")}
          {pin("add")}
          {pin("focus")}
        </div>
        </div>
      </div>

      <ol className="mrs-notes">
        {NOTES.map((x) => {
          const done = fixed && !x.ok;
          return (
            <li key={x.n} id={`mrs-note-${x.n}`} tabIndex={-1} data-ok={x.ok || done || undefined} data-on={on === x.n || undefined} onMouseEnter={() => setOn(x.n)} onMouseLeave={() => setOn(null)}>
              <span className="mrs-num" aria-hidden="true">{done ? <Icon name="check" size="sm" /> : x.n}</span>
              <div>
                <p className="mrs-tag">{x.ok ? "Worked" : done ? "Fixed" : "To improve"}</p>
                <h3>{x.title}</h3>
                <p>{done ? x.fixed : x.text}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mrs-sum">“Clean, readable code.” <span>{judge}</span></p>
    </div>
  );
}
