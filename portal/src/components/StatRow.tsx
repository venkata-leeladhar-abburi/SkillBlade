import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Icon, cx } from "./ui";

type Tone = "good" | "warn" | "late";
export interface Stat {
  label: string;
  value: ReactNode;
  unit?: string;
  /** Thin bar under the number. Named parts are listed in the line below it. */
  bar?: { label: string; of: number; parts: { v: number; name?: string; tone?: "soft" | "rest" | "warn" }[]; mark?: number };
  note?: ReactNode;
  tone?: Tone;
  href?: string;
}

const ICON: Record<Tone, "up" | "alert"> = { good: "up", warn: "alert", late: "alert" };

/** Admin and judge numbers: label, figure, one thin bar, one plain line. No game art. */
export function StatRow({ items, cols = items.length, bare }: { items: Stat[]; cols?: number; bare?: boolean }) {
  return (
    <dl className={cx("ast", bare && "bare")} data-c={cols} style={{ "--c": cols } as CSSProperties}>
      {items.map((s) => (
        <div key={s.label} className={cx(s.href && "go")}>
          <dt>
            {s.href ? (
              <Link href={s.href}>
                {s.label}
                <Icon name="right" size="sm" />
              </Link>
            ) : (
              s.label
            )}
          </dt>
          <dd className="v num">
            {s.value}
            {s.unit ? <small>{s.unit}</small> : null}
          </dd>
          {s.bar ? (
            <dd className="m" role="img" aria-label={s.bar.label}>
              {s.bar.parts.map((p, i) => (p.v > 0 ? <i key={i} className={p.tone} style={{ "--p": Math.min(1, p.v / Math.max(1, s.bar!.of)) } as CSSProperties} /> : null))}
              {s.bar.mark !== undefined ? <u style={{ "--p": Math.min(1, s.bar.mark / Math.max(1, s.bar.of)) } as CSSProperties} /> : null}
            </dd>
          ) : null}
          <dd className={cx("n", s.tone)}>
            {s.tone ? <Icon name={ICON[s.tone]} size="sm" /> : null}
            {s.bar?.parts.some((p) => p.name) ? (
              <span className="key">
                {s.bar.parts.map((p) =>
                  p.name ? (
                    <span key={p.name}>
                      <i className={p.tone} aria-hidden="true" />
                      {p.name}
                    </span>
                  ) : null,
                )}
              </span>
            ) : null}
            {s.note ? <span>{s.note}</span> : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}
