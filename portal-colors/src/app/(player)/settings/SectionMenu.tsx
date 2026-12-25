"use client";

import { useEffect, useState } from "react";

/** Jump menu beside the sections. It marks the section you are reading. */
export function SectionMenu({ sections }: { sections: { id: string; label: string }[] }) {
  const [now, setNow] = useState(sections[0].id);
  useEffect(() => {
    const find = () => {
      const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      const passed = sections.filter((s) => (document.getElementById(s.id)?.getBoundingClientRect().top ?? 1e9) < innerHeight * 0.38);
      setNow((end ? sections[sections.length - 1] : (passed[passed.length - 1] ?? sections[0])).id);
    };
    find();
    addEventListener("scroll", find, { passive: true });
    return () => removeEventListener("scroll", find);
  }, [sections]);
  return (
    <nav className="set-menu" aria-label="Settings sections">
      {sections.map((s) => (
        <a key={s.id} href={`#${s.id}`} aria-current={now === s.id ? "true" : undefined}>
          {s.label}
        </a>
      ))}
    </nav>
  );
}
