"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type CSSProperties, type MouseEvent } from "react";
import { isActive, type NavItem } from "./NavLinks";
import { Icon } from "./ui";

/** Screens with a running clock or a score sheet: one stray tap must not take you away. The Menu button stays. */
const FOCUS = /^\/(missions\/[^/]+\/play|judge\/(?!rubric)[^/]+)$/;

/** The three sides of the ring round the Missions blade: Initiate, Build, Prove. */
const RING = ["M30 1.5 58.6 18V51", "M58.6 51 30 67.5 1.4 51", "M1.4 51V18L30 1.5"];

/**
 * The phone bar. Up to five pages, always in the same place, under the thumb. Every other page is in the Menu.
 * `mission` turns the middle tab into the raised blade; its ring shows how far the running mission is.
 */
export function Dock({ items, label, blade, mission }: { items: NavItem[]; label: string; blade?: string; mission?: { title: string; stage: number } }) {
  const path = usePathname();
  // the plate moves on the tap, without waiting for the next page
  const [tap, setTap] = useState<{ from: string; to: string } | null>(null);
  if (FOCUS.test(path)) return null;

  const now = tap?.from === path ? tap.to : path;
  const at = items.findIndex((x) => isActive(now, x));
  const onBlade = at >= 0 && items[at].href === blade;

  const onClick = (e: MouseEvent, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (path === href) {
      e.preventDefault();
      const calm = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
      window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
    } else setTap({ from: path, to: href });
  };

  return (
    <nav className="dock" aria-label={label} data-blade={blade ? "" : undefined} style={{ "--n": items.length, "--i": Math.max(at, 0) } as CSSProperties}>
      <span className="dock-bg" aria-hidden="true" />
      <div className="dock-in">
        <span className="dock-plate" data-off={at < 0 || onBlade || undefined} aria-hidden="true" />
        {items.map((it, i) => (
          <Link key={it.href} href={it.href} aria-current={isActive(path, it) ? "page" : undefined} data-on={i === at || undefined} onClick={(e) => onClick(e, it.href)}>
            {it.href === blade ? (
              <span className="dock-hex">
                <svg viewBox="0 0 60 69" aria-hidden="true">
                  {mission ? RING.map((d, s) => <path key={d} d={d} pathLength={100} data-s={s + 1 < mission.stage ? "done" : s + 1 === mission.stage ? "now" : undefined} />) : null}
                  <path className="face" d="M30 6.8 54 20.6V48.4L30 62.2 6 48.4V20.6Z" />
                  <path className="cut" d="M30 6.8 54 20.6 6 48.4V20.6Z" />
                </svg>
                <Icon name={it.icon} />
              </span>
            ) : (
              <span className="dock-ic">
                <Icon name={it.icon} />
                {it.count ? <span className="count num" aria-hidden="true">{it.count}</span> : null}
              </span>
            )}
            <span className="dock-t">{it.short ?? it.label}</span>
            {it.count ? <span className="sr">, {it.count} new</span> : null}
            {it.href === blade && mission ? <span className="sr">, {mission.title} running, step {mission.stage} of 3</span> : null}
          </Link>
        ))}
      </div>
    </nav>
  );
}
