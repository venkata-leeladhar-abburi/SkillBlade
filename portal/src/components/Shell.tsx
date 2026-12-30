import { Img } from "@/components/Img";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ME, SEASON, SUBMISSIONS } from "@/lib/data";
import { fmt, nextRank, rankOf } from "@/lib/rank";
import { PREVIEW } from "@/lib/preview";
import type { Role } from "@/lib/types";
import { XpBar } from "./Meters";
import { BellLink, NavLinks, type NavItem } from "./NavLinks";
import { ThemeButton, ThemeToggle } from "./ThemeToggle";
import { Avatar, College, Icon, RankEmblem, avatarTone } from "./ui";

const waiting = SUBMISSIONS.filter((s) => s.status === "waiting" && s.judge === "j-1").length;
const unassigned = SUBMISSIONS.filter((s) => s.status === "waiting" && !s.judge).length;

const NAV: Record<Role, { main: NavItem[]; more?: NavItem[]; bottom: NavItem[]; home: string }> = {
  player: {
    home: "/home",
    main: [
      { href: "/home", label: "Home", icon: "home" },
      { href: "/tribes", label: "Tribes", icon: "tribe" },
      { href: "/missions", label: "Missions", icon: "mission" },
      { href: "/arena", label: "Arena", icon: "arena" },
      { href: "/profile", label: "Profile", icon: "user" },
    ],
    more: [
      { href: "/leaderboard", label: "Leaderboards", icon: "board" },
      { href: "/notifications", label: "Notifications", icon: "bell" },
      { href: "/settings", label: "Settings", icon: "sliders" },
    ],
    bottom: [
      { href: "/home", label: "Home", icon: "home" },
      { href: "/tribes", label: "Tribes", icon: "tribe" },
      { href: "/missions", label: "Missions", icon: "mission" },
      { href: "/arena", label: "Arena", icon: "arena" },
      { href: "/profile", label: "Profile", icon: "user" },
    ],
  },
  judge: {
    home: "/judge",
    main: [
      { href: "/judge", label: "Judging queue", icon: "judge", count: waiting, exact: true },
      { href: "/judge/rubric", label: "SB-W100 guide", icon: "scroll" },
    ],
    bottom: [
      { href: "/judge", label: "Queue", icon: "judge", exact: true },
      { href: "/judge/rubric", label: "Rubric", icon: "scroll" },
    ],
  },
  admin: {
    home: "/admin",
    main: [
      { href: "/admin", label: "Dashboard", icon: "board", exact: true },
      { href: "/admin/players", label: "Players", icon: "team" },
      { href: "/admin/missions", label: "Missions", icon: "mission" },
      { href: "/admin/judging", label: "Judging", icon: "judge", count: unassigned },
      { href: "/admin/arena", label: "Arena", icon: "arena" },
      { href: "/admin/tribes", label: "Tribes", icon: "tribe" },
      { href: "/admin/seasons", label: "Seasons", icon: "cal" },
      { href: "/admin/announcements", label: "Announcements", icon: "bell" },
    ],
    bottom: [
      { href: "/admin", label: "Dashboard", icon: "board", exact: true },
      { href: "/admin/players", label: "Players", icon: "team" },
      { href: "/admin/missions", label: "Missions", icon: "mission" },
      { href: "/admin/judging", label: "Judging", icon: "judge" },
      { href: "/admin/tribes", label: "Tribes", icon: "tribe" },
    ],
  },
};

const ROLE_LABEL: Record<Role, string> = { player: "Player", judge: "Judge", admin: "Admin" };

export function seasonLine(now = new Date()) {
  const start = new Date(`${SEASON.starts}T00:00:00+05:30`);
  const days = Math.ceil((start.getTime() - now.getTime()) / 86400000);
  if (days > 1) return `Starts in ${days} days`;
  if (days === 1) return "Starts tomorrow";
  const week = Math.floor(-days / 7) + 1;
  return `Week ${week}`;
}

export function AppShell({ role, children }: { role: Role; children: ReactNode }) {
  const nav = NAV[role];
  const r = rankOf(ME);
  const nx = nextRank(ME);
  return (
    <div className="shell">
      <a href="#main" className="sr focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 btn btn-main btn-sm">
        Skip to content
      </a>
      <aside className="sidebar" aria-label="Main">
        <Link className="brand" href={nav.home}>
          <span className="coin">
            <Img src="/brand/skillblade-z.webp" width={36} height={28} alt="" />
          </span>
          <Img className="word" src="/brand/skillblade-word-pearl.webp" width={132} height={11} alt="Skillblade" />
        </Link>

        {role === "player" ? (
          <Link href="/profile" className="side-me" aria-label={`Your profile: ${ME.tag}, ${r.name}, ${fmt(ME.xp)} XP`}>
            <span className="top">
              <Avatar tag={ME.tag} tone={avatarTone(ME)} size={46} />
              <span className="min-w-0">
                <b className="truncate">{ME.tag}</b>
                <span className="rk">
                  <RankEmblem player={ME} size={18} />
                  {r.name} · <span className="num">{fmt(ME.zp)} ZP</span>
                </span>
                <College name={ME.college} plain />
              </span>
            </span>
            <XpBar p={ME} />
            <span className="xp">
              <b className="num">{fmt(ME.xp)} XP</b>
              <span className="num">{nx ? `${fmt(nx.xpLeft)} to ${nx.rank.name}` : "Top rank"}</span>
            </span>
          </Link>
        ) : (
          <div className="px-2.5">
            <span className="chip gold fill">{ROLE_LABEL[role]} area</span>
          </div>
        )}

        <nav className="nav" aria-label={`${ROLE_LABEL[role]} navigation`}>
          {role === "player" ? <p className="nav-h" aria-hidden="true">Play</p> : null}
          <NavLinks items={nav.main} variant="side" />
        </nav>

        {nav.more ? (
          <nav className="nav" aria-label="More">
            <p className="nav-h" aria-hidden="true">More</p>
            <NavLinks items={nav.more} variant="side" />
          </nav>
        ) : null}

        <div className="foot">
          <Link href={role === "player" ? "/missions" : nav.home} className="side-season">
            <Img src="/poster-art/arena-gate.webp" alt="" width={248} height={112} sizes="290px" loading="lazy" />
            <span className="k">The road to Blade King</span>
            <b>{SEASON.name}</b>
            <span>{seasonLine()} · 1 Jan 2027</span>
          </Link>

          <div className="side-tools">
            <span className="lab">Theme</span>
            <ThemeToggle />
            {PREVIEW ? (
              <>
                <span className="lab">Preview as</span>
            <div className="seg" role="group" aria-label="Preview the portal as" style={{ ["--n" as string]: 3 } as CSSProperties}>
              {(["player", "judge", "admin"] as Role[]).map((r2) => (
                <Link key={r2} href={NAV[r2].home} aria-current={r2 === role ? "page" : undefined}>
                  {ROLE_LABEL[r2]}
                </Link>
              ))}
            </div>
              </>
            ) : null}
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="topbar">
          <Link href={nav.home} aria-label="Skillblade home">
            <span className="coin sm">
              <Img src="/brand/skillblade-z.webp" width={28} height={22} alt="" />
            </span>
          </Link>
          <span className="chip gold">
            S5 · {seasonLine()}
          </span>
          <span className="flex-1" />
          {role === "player" ? (
            <>
              <Link href="/leaderboard" className="btn-icon" aria-label="Leaderboards">
                <Icon name="board" />
              </Link>
              <BellLink />
            </>
          ) : (
            <span className="chip gold fill">{ROLE_LABEL[role]}</span>
          )}
          <ThemeButton />
          {PREVIEW ? (
            <details className="relative">
              <summary className="btn-icon list-none" aria-label="Preview as another role">
                <Icon name="menu" />
              </summary>
              <div className="cc quiet absolute right-0 top-12 z-40 w-56 gap-2 p-3">
                <span className="lab">Preview as</span>
                <div className="rows">
                  {(["player", "judge", "admin"] as Role[]).map((r2) => (
                    <Link key={r2} href={NAV[r2].home}>
                      <span className="t">{ROLE_LABEL[r2]}</span>
                    </Link>
                  ))}
                  {role === "player" ? (
                    <Link href="/settings">
                      <span className="t">Settings</span>
                    </Link>
                  ) : null}
                </div>
              </div>
            </details>
          ) : role === "player" ? (
            <Link href="/settings" className="btn-icon" aria-label="Settings">
              <Icon name="sliders" />
            </Link>
          ) : null}
        </header>
        <main id="main" className="main">
          <div className="page">{children}</div>
        </main>
      </div>

      <nav className="botnav" aria-label={`${ROLE_LABEL[role]} navigation`} style={{ gridTemplateColumns: `repeat(${nav.bottom.length}, minmax(0, 1fr))` } as CSSProperties}>
        <NavLinks items={nav.bottom} variant="bottom" />
      </nav>
    </div>
  );
}

