import type { Metadata } from "next";
import Link from "next/link";
import { seasonLine } from "@/components/Shell";
import { ButtonLink, Chip, Icon, Medal, PageHead, Panel, PanelHead, SampleTag } from "@/components/ui";
import { WeekChart } from "@/components/Charts";
import { StatRow } from "@/components/StatRow";
import { ADMIN_LOG, APPLICATIONS, PLATFORM, POSTS, SIGNUPS_BY_DAY, SIGNUPS_PREV_BY_DAY } from "@/lib/admin-data";
import { MATCHES, SUBMISSIONS } from "@/lib/data";
import { fmt } from "@/lib/rank";
import type { Glyph, Tone } from "@/lib/types";

export const metadata: Metadata = { title: "Admin dashboard" };

export default function AdminHome() {
  const waiting = SUBMISSIONS.filter((s) => s.status === "waiting");
  const unassigned = waiting.filter((s) => !s.judge).length;
  const late = waiting.filter((s) => s.waitingHours >= 48).length;
  const newApps = APPLICATIONS.filter((a) => a.status === "new").length;
  const reported = POSTS.filter((p) => p.reports > 0 && !p.hidden).length;
  const live = MATCHES.filter((m) => m.status === "live").length;
  const scheduled = MATCHES.filter((m) => m.status === "scheduled").length;
  const oldest = Math.max(0, ...waiting.map((s) => s.waitingHours));
  const fresh = PLATFORM.players - PLATFORM.imported;
  const growth = Math.round(((PLATFORM.signupsWeek - PLATFORM.signupsPrev) / PLATFORM.signupsPrev) * 100);

  const attention: { glyph: Glyph; tone: Tone; title: string; text: string; href: string; cta: string; show: boolean }[] = [
    { glyph: "judge", tone: "gold", title: `${unassigned} hand-in${unassigned === 1 ? "" : "s"} without a judge`, text: "Assign so results land within 48 hours.", href: "/admin/judging", cta: "Assign", show: unassigned > 0 },
    { glyph: "hourglass", tone: "gold", title: `${late} late hand-in${late === 1 ? "" : "s"}`, text: "Waiting more than 48 hours.", href: "/admin/judging", cta: "Review", show: late > 0 },
    { glyph: "tribe", tone: "green", title: `${newApps} new tribe application${newApps === 1 ? "" : "s"}`, text: "Move to trial or decline before 28 December.", href: "/admin/tribes", cta: "Review", show: newApps > 0 },
    { glyph: "shield", tone: "steel", title: `${reported} reported post${reported === 1 ? "" : "s"}`, text: "Hide it or leave it up.", href: "/admin/announcements#reported", cta: "Moderate", show: reported > 0 },
  ];

  return (
    <>
      <PageHead title="Dashboard" lede={`Season 5 · ${seasonLine()} · 1 January to 31 March 2027`} action={<SampleTag />} />

      <div className="mb-6">
        <StatRow
          items={[
            {
              label: "Players",
              value: fmt(PLATFORM.players),
              href: "/admin/players",
              bar: {
                label: `${fmt(PLATFORM.imported)} from Seasons 1 to 4, ${fmt(fresh)} new`,
                of: PLATFORM.players,
                parts: [
                  { v: PLATFORM.imported, name: `${fmt(PLATFORM.imported)} from Seasons 1–4` },
                  { v: fresh, name: `${fmt(fresh)} new`, tone: "soft" },
                ],
              },
            },
            {
              label: "New this week",
              value: fmt(PLATFORM.signupsWeek),
              href: "/admin/players",
              bar: { label: `${PLATFORM.signupsWeek} this week, ${PLATFORM.signupsPrev} last week`, of: Math.max(PLATFORM.signupsWeek, PLATFORM.signupsPrev), parts: [{ v: PLATFORM.signupsWeek }], mark: PLATFORM.signupsPrev },
              tone: growth > 0 ? "good" : growth < 0 ? "warn" : undefined,
              note: growth ? `${Math.abs(growth)}% ${growth > 0 ? "more" : "fewer"} than last week (${PLATFORM.signupsPrev})` : "Same as last week",
            },
            {
              label: "Hand-ins waiting",
              value: waiting.length,
              href: "/admin/judging",
              bar: {
                label: `${waiting.length - unassigned} with a judge, ${unassigned} without`,
                of: waiting.length,
                parts: [
                  { v: waiting.length - unassigned },
                  { v: unassigned, tone: "warn" },
                ],
              },
              tone: late ? "late" : unassigned ? "warn" : undefined,
              note: waiting.length ? `${late ? `${late} late` : unassigned ? `${unassigned} without a judge` : "All have a judge"}, oldest ${oldest} h` : "Nothing to judge",
            },
            {
              label: "Live matches",
              value: live,
              href: "/admin/arena",
              bar: {
                label: `${live} live, ${scheduled} scheduled`,
                of: live + scheduled,
                parts: [
                  { v: live, name: `${live} live` },
                  { v: scheduled, name: `${scheduled} scheduled`, tone: "soft" },
                ],
              },
            },
          ]}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid min-w-0 content-start gap-6">
          <Panel aria-labelledby="att-h">
            <PanelHead glyph="bell" tone="gold" id="att-h" title="Needs attention" />
            <ul className="rows">
              {attention
                .filter((a) => a.show)
                .map((a) => (
                  <li key={a.title}>
                    <Medal glyph={a.glyph} tone={a.tone} size="xs" />
                    <span className="grow">
                      <span className="t">{a.title}</span>
                      <span className="block text-[13px] text-[var(--fg2)]">{a.text}</span>
                    </span>
                    <ButtonLink href={a.href} small variant="ghost">
                      {a.cta}
                    </ButtonLink>
                  </li>
                ))}
            </ul>
          </Panel>

          <Panel aria-labelledby="sign-h">
            <PanelHead glyph="user" id="sign-h" title="Sign-ups this week" sub={`${PLATFORM.signupsWeek} this week · ${PLATFORM.signupsPrev} last week (${growth > 0 ? "+" : ""}${growth}%)`} />
            <WeekChart label="Sign-ups per day this week" data={SIGNUPS_BY_DAY} prev={SIGNUPS_PREV_BY_DAY} />
          </Panel>

          <Panel aria-labelledby="log-h">
            <PanelHead glyph="scroll" tone="steel" id="log-h" title="Admin activity" sub="Every change is logged" />
            <ul className="grid gap-2">
              {ADMIN_LOG.map((l) => (
                <li key={l.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-[var(--rule2)] pb-2 text-[14px]">
                  <span>{l.what}</span>
                  <span className="meta">{l.when}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <aside className="grid content-start gap-6" aria-label="Shortcuts">
          <Panel aria-labelledby="quick-h">
            <PanelHead glyph="bolt" tone="gold" id="quick-h" title="Shortcuts" />
            <div className="grid gap-2">
              <ButtonLink href="/admin/missions/new" block>
                <Icon name="plus" size="sm" />
                New mission
              </ButtonLink>
              <ButtonLink href="/admin/arena" variant="ghost" block>
                <Icon name="cal" size="sm" />
                Schedule a match
              </ButtonLink>
              <ButtonLink href="/admin/announcements" variant="ghost" block>
                <Icon name="bell" size="sm" />
                Post an announcement
              </ButtonLink>
            </div>
          </Panel>
          <Panel aria-labelledby="season-h">
            <PanelHead glyph="cal" tone="gold" id="season-h" title="Season 5" sub={seasonLine()} />
            <ul className="grid gap-2 text-[14px]">
              {[
                { t: "Season 1–4 import", ok: true, s: `${fmt(PLATFORM.imported)} players` },
                { t: "Missions ready", ok: true, s: "10 published, 2 drafts" },
                { t: "Tribes selected", ok: false, s: "Trials 29–31 Dec" },
                { t: "Judges and admins named", ok: false, s: "Waiting for the founder" },
              ].map((c) => (
                <li key={c.t} className="flex items-center gap-3">
                  <Icon name={c.ok ? "check" : "hourglass"} size="sm" className={c.ok ? "text-[var(--green-ink)]" : "text-[var(--gold-ink)]"} />
                  <span className="flex-1">{c.t}</span>
                  <span className="meta">{c.s}</span>
                </li>
              ))}
            </ul>
            <Link href="/admin/seasons" className="btn-text !self-start">
              Season settings
            </Link>
          </Panel>
          <Panel quiet aria-labelledby="ver-h">
            <h2 id="ver-h" className="lab">
              Release 1
            </h2>
            <p className="text-[13.5px] text-[var(--fg2)]">Interface preview with sample data. Sign-in, saving and file uploads connect once the database is set up.</p>
            <span className="self-start">
              <Chip tone="dim">UI only</Chip>
            </span>
          </Panel>
        </aside>
      </div>
    </>
  );
}
