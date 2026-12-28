"use client";

import { Img } from "@/components/Img";
import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import type { Trophy } from "@/lib/achievements";
import { Icon, cx } from "./ui";

/** Achievements as relics: pick one to see it large, how it was won or what is left. */
export function TrophyRoom({ items }: { items: Trophy[] }) {
  const [id, setId] = useState(items[0].id);
  const show = useRef<HTMLElement>(null);
  const t = items.find((x) => x.id === id) ?? items[0];
  const won = items.filter((x) => x.won).length;

  function pick(next: string) {
    setId(next);
    if (matchMedia("(max-width: 1023px)").matches) show.current?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  const go = t.link ? (
    <>
      {t.link.label}
      <Icon name="arrow" size="sm" />
    </>
  ) : null;

  return (
    <section className="tr" aria-label="Achievements">
      <header className="tr-head">
        <h2 className="h-sec">
          {won} of {items.length} won
        </h2>
      </header>

      <div className="tr-body">
        <article ref={show} className={cx("tr-show", t.field, !t.won && "locked")} aria-live="polite">
          <div className="tr-art">
            <span className="tr-bg" aria-hidden="true" />
            <Img key={t.img} className="tr-relic" src={t.img} alt="" width={860} height={860} />
          </div>
          <div className="tr-info">
            <p className="tr-st">
              <Icon name={t.won ? "check" : "lock"} size="sm" />
              {t.won ? `Won${t.when ? ` · ${t.when}` : ""}` : "Still to win"}
            </p>
            <h3>{t.name}</h3>
            <p className="tr-txt">{t.text}</p>
            {t.goal ? (
              <p className="tr-goal num" style={{ "--v": Math.min(1, t.goal.now / t.goal.of) } as CSSProperties}>
                <i aria-hidden="true" />
                {t.goal.label}
              </p>
            ) : null}
            {t.link ? (
              t.link.href.startsWith("#") ? (
                <a className="btn btn-main btn-sm" href={t.link.href}>
                  {go}
                </a>
              ) : (
                <Link className="btn btn-main btn-sm" href={t.link.href}>
                  {go}
                </Link>
              )
            ) : null}
          </div>
        </article>

        <ul className="tr-grid">
          {items.map((a) => (
            <li key={a.id}>
              <button type="button" className={cx("tr-card", a.field, !a.won && "locked")} aria-pressed={a.id === t.id} onClick={() => pick(a.id)}>
                <span className="tr-art">
                  <span className="tr-bg" aria-hidden="true" />
                  <Img className="tr-relic" src={a.img} alt="" width={860} height={860} loading="lazy" />
                </span>
                <span className="tr-cap">
                  <b>{a.name}</b>
                  {a.goal ? (
                    <span className="tr-goal num" style={{ "--v": Math.min(1, a.goal.now / a.goal.of) } as CSSProperties}>
                      <i aria-hidden="true" />
                      {a.goal.label}
                    </span>
                  ) : (
                    <span className="tr-when">
                      <Icon name="check" size="sm" />
                      {a.when ?? "Won"}
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
