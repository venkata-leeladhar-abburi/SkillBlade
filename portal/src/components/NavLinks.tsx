"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useNotices } from "@/lib/read";
import type { IconName } from "@/lib/types";

export interface NavItem {
  href: string;
  label: string;
  /** a shorter name for the phone bar */
  short?: string;
  icon: IconName;
  count?: number;
  exact?: boolean;
}

export function isActive(path: string, item: NavItem) {
  if (item.exact) return path === item.href;
  return path === item.href || path.startsWith(item.href + "/");
}

export function NavLinks({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const unread = useNotices().filter((n) => n.unread).length;
  return (
    <>
      {items.map((x) => (x.href === "/notifications" ? { ...x, count: unread } : x)).map((it) => (
        <Link key={it.href} href={it.href} aria-current={isActive(path, it) ? "page" : undefined}>
          <span className="nav-ic" aria-hidden="true">
            <svg className="ic">
              <use href={`#i-${it.icon}`} />
            </svg>
          </span>
          <span>{it.label}</span>
          {it.count ? (
            <span className="count num">
              {it.count}
              <span className="sr"> new</span>
            </span>
          ) : null}
        </Link>
      ))}
    </>
  );
}

/** The bell in the phone top bar, with a dot while something is unread. */
export function BellLink() {
  const unread = useNotices().filter((n) => n.unread).length;
  return (
    <Link href="/notifications" className="btn-icon relative" aria-label={`Notifications, ${unread} new`}>
      <svg className="ic" aria-hidden="true">
        <use href="#i-bell" />
      </svg>
      {unread ? <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-[var(--color-au500)]" /> : null}
    </Link>
  );
}
