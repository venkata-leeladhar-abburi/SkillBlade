import { Img } from "@/components/Img";
import Link from "next/link";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { MISSION_RANKS, RANKS, RANK_STOPS, SKILLS, fmt, initials, rankOf, trackPos } from "@/lib/rank";
import type { Glyph, IconName, MissionRank, Player, Skill, Tone } from "@/lib/types";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* ── Icons ── */
export function Icon({ name, size, className, label }: { name: IconName; size?: "sm" | "lg"; className?: string; label?: string }) {
  return (
    <svg className={cx("ic", name === "arrow" && "ic-arrow", size, className)} aria-hidden={label ? undefined : true} role={label ? "img" : undefined} aria-label={label}>
      <use href={`#i-${name}`} />
    </svg>
  );
}

/** Medallion: a g-* glyph in a faceted hex. Green = actions, gold = awards, steel = neutral or locked. */
export function Medal({ glyph, tone = "green", size, label }: { glyph: Glyph; tone?: Tone; size?: "xs" | "sm" | "md" | "lg" | "xl"; label?: string }) {
  return (
    <span className={cx("gi", tone !== "green" && tone, size)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <svg viewBox="0 0 24 24">
        <use href={`#g-${glyph}`} />
      </svg>
    </span>
  );
}

/** Rank emblem, option B (medallion), picked by the founder on 20 Dec 2026. */
export function RankEmblem({ player, rankKey, size = 48 }: { player?: Pick<Player, "xp" | "missions" | "sRank">; rankKey?: string; size?: number }) {
  const key = rankKey ?? (player ? rankOf(player).key : "challenger");
  const name = RANKS.find((r) => r.key === key)?.name ?? "Challenger";
  return <Img src={`/rank/${key}-rank.svg`} width={size} height={size} alt={`${name} rank`} style={{ width: size, height: size }} className="flex-none" />;
}

export function Avatar({ tag, tone = "green", size = 44 }: { tag: string; tone?: Tone | "ink"; size?: number }) {
  return (
    <span className={cx("av", tone !== "green" && tone)} style={{ "--s": `${size}px` } as CSSProperties} aria-hidden="true">
      <i>{initials(tag)}</i>
    </span>
  );
}

/** The college of a player, in gold so it stands out beside the name. `plain` drops the plate for tight rows. */
export function College({ name, plain }: { name: string; plain?: boolean }) {
  return (
    <span className={cx("col", plain && "plain")}>
      <Icon name="college" size="sm" />
      <span>{name}</span>
    </span>
  );
}

export function avatarTone(p: Pick<Player, "xp" | "missions" | "sRank">): Tone | "ink" {
  const k = rankOf(p).key;
  return k === "elite" ? "gold" : k === "rider" ? "green" : k === "blader" ? "ink" : "steel";
}

/* ── Buttons ── */
type BtnVariant = "primary" | "main" | "ghost" | "danger";
function btnClass(variant: BtnVariant = "primary", small?: boolean, block?: boolean) {
  return cx("btn", variant === "main" && "btn-main", variant === "ghost" && "btn-ghost", variant === "danger" && "btn-danger", small && "btn-sm", block && "btn-block");
}
export function ButtonLink({ href, variant, small, block, children, ...rest }: { href: string; variant?: BtnVariant; small?: boolean; block?: boolean; children: ReactNode } & Omit<ComponentProps<typeof Link>, "href" | "className">) {
  return (
    <Link href={href} className={btnClass(variant, small, block)} {...rest}>
      {children}
    </Link>
  );
}
export function Button({ variant, small, block, className, children, ...rest }: { variant?: BtnVariant; small?: boolean; block?: boolean } & ComponentProps<"button">) {
  return (
    <button type="button" className={cx(btnClass(variant, small, block), className)} {...rest}>
      {children}
    </button>
  );
}

/* ── Marks ── */
export function Chip({ tone, fill, children }: { tone?: "live" | "gold" | "green" | "dim" | "ember"; fill?: boolean; children: ReactNode }) {
  return <span className={cx("chip", tone, fill && "fill")}>{children}</span>;
}

/** Mission tier tile: the letter in a small plate with one cut corner. C steel, B green, A gold, S black with a gold edge. */
export function TierTile({ rank, size = 22 }: { rank: MissionRank; size?: number }) {
  return (
    <span className={cx("tt", rank)} style={{ "--s": `${size}px` } as CSSProperties} aria-hidden="true">
      <b>{rank}</b>
    </span>
  );
}

/** Mission tier: letter tile, with the tier name when asked. */
export function MissionRankMark({ rank, named, size }: { rank: MissionRank; named?: boolean; size?: number }) {
  return (
    <span className="mr" title={`Tier ${rank} · ${MISSION_RANKS[rank].name}`}>
      <TierTile rank={rank} size={size} />
      {named ? (
        <span className="nm" aria-hidden="true">
          {MISSION_RANKS[rank].name}
        </span>
      ) : null}
      <span className="sr">
        Tier {rank}, {MISSION_RANKS[rank].name}
      </span>
    </span>
  );
}

export function SkillTag({ skill }: { skill: Skill }) {
  return (
    <span className="meta inline-flex items-center gap-1.5">
      <Icon name={skill === "uxui" ? "brief" : "code"} size="sm" />
      {SKILLS[skill].short}
    </span>
  );
}

export function Groove({ p, tone, thin, label }: { p: number; tone?: "gold" | "ember"; thin?: boolean; label: string }) {
  const v = Math.max(0, Math.min(1, p));
  return (
    <div className={cx("groove", tone, thin && "thin")} style={{ "--p": v } as CSSProperties} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)}>
      <i />
    </div>
  );
}

/** Rank road: the four ranks with their emblems, names and XP, and where the player is now. */
export function XpTrack({ xp, player }: { xp: number; player?: Pick<Player, "xp" | "missions" | "sRank"> }) {
  const p = trackPos(xp);
  const leg = Math.min(2, Math.floor(p * 3 + 1e-6)); // the gap between two badges the player is in
  const cur = rankOf(player ?? { xp, missions: 99, sRank: 9 });
  const curI = RANKS.findIndex((r) => r.key === cur.key);
  const short: Record<string, string> = { elite: "Elite" };
  return (
    <div className="road" style={{ "--p": p, "--leg": leg } as CSSProperties}>
      <div className="rail" role="progressbar" aria-label="XP towards Elite Blader" aria-valuemin={0} aria-valuemax={1000} aria-valuenow={Math.min(xp, 1000)} aria-valuetext={`${fmt(xp)} XP, rank ${cur.name}`}>
        <i />
      </div>
      {p > 0.02 && p < 0.98 && !RANK_STOPS.some((s) => s.xp === xp) ? (
        <span className="knob" aria-hidden="true">
          <span className="num">{fmt(xp)} XP</span>
          <i />
        </span>
      ) : null}
      {RANKS.map((r, i) => {
        const state = i < curI ? "done" : i === curI ? "now" : i === curI + 1 ? "next" : "locked";
        return (
          <div key={r.key} className={cx("stop", state)}>
            <span className="em">
              <Img src={`/rank/${r.key}-rank.svg`} width={60} height={60} alt="" />
            </span>
            <b>{short[r.key] ?? r.name}</b>
            <small className="num">{fmt(r.minXp)} XP</small>
            <span className="st">
              {state === "done" ? (
                <>
                  <Icon name="check" size="sm" />
                  Passed
                </>
              ) : state === "now" ? (
                <>
                  <span className="wide">You are</span> here
                </>
              ) : state === "next" ? (
                "Next"
              ) : (
                <>
                  <Icon name="lock" size="sm" />
                  Locked
                </>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ── Panels ── */
export function Panel({ children, className, quiet, live, as = "section", style, ...rest }: { children: ReactNode; className?: string; quiet?: boolean; live?: boolean; as?: "section" | "div" | "article" | "li"; style?: CSSProperties } & Record<`aria-${string}`, string | undefined>) {
  const Tag = as;
  return (
    <Tag className={cx("cc", quiet && "quiet", live && "live", className)} style={style} {...rest}>
      {children}
    </Tag>
  );
}

export function PanelHead({ glyph, tone, title, sub, action, id, level = 2 }: { glyph?: Glyph; tone?: Tone; title: ReactNode; sub?: ReactNode; action?: ReactNode; id?: string; level?: 2 | 3 }) {
  const H = level === 2 ? "h2" : "h3";
  return (
    <div className={cx("cc-head", glyph && "tabbed")}>
      {glyph ? (
        <span className={cx("cc-tab", tone !== "green" && tone)} aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <use href={`#g-${glyph}`} />
          </svg>
        </span>
      ) : null}
      <div className="cc-title">
        <div>
          <H id={id}>{title}</H>
          {sub ? <p>{sub}</p> : null}
        </div>
        {action}
      </div>
    </div>
  );
}

/** Forged plate: for big moments only (Rank Card, results, rank-up, tribe crests). */
export function Plate({ crest, crestTone = "gold", tone, className, children, style }: { crest?: Glyph | ReactNode; crestTone?: Tone; tone?: "green" | "steel" | "goldfield"; className?: string; children: ReactNode; style?: CSSProperties }) {
  return (
    <div className={cx("fc", tone, className)} style={style}>
      {crest ? <div className="fc-crest">{typeof crest === "string" ? <Medal glyph={crest as Glyph} tone={crestTone} size="lg" /> : crest}</div> : null}
      {children}
    </div>
  );
}

/** `named`: the title is a player or mission name, so it stays in the present heading font instead of the logo font. */
export function PageHead({ title, lede, back, action, named }: { title: ReactNode; named?: boolean; lede?: ReactNode; back?: { href: string; label: string }; action?: ReactNode }) {
  return (
    <header className="phead">
      <div className="min-w-0">
        {back ? (
          <Link href={back.href} className="crumb">
            <Icon name="left" size="sm" />
            {back.label}
          </Link>
        ) : null}
        <h1 className={cx("h-page", named && "named")}>{title}</h1>
        {lede ? <p className="lede">{lede}</p> : null}
      </div>
      {action ? <div className="flex flex-wrap gap-3">{action}</div> : null}
    </header>
  );
}

export function Empty({ glyph, title, children, action }: { glyph: Glyph; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty" role="status">
      <Medal glyph={glyph} tone="steel" size="md" />
      <h3 className="h-card">{title}</h3>
      {children ? <p>{children}</p> : null}
      {action}
    </div>
  );
}

export function Note({ tone, icon = "info", children }: { tone?: "green" | "ember"; icon?: IconName; children: ReactNode }) {
  return (
    <div className={cx("note", tone)}>
      <Icon name={icon} size="sm" className="mt-0.5" />
      <div>{children}</div>
    </div>
  );
}

export function ZpDelta({ v }: { v: number }) {
  if (v === 0) return <span className="flat num">±0</span>;
  return (
    <span className={cx(v > 0 ? "up" : "down", "num inline-flex items-center gap-0.5")}>
      <Icon name={v > 0 ? "up" : "down"} size="sm" />
      {v > 0 ? "+" : "−"}
      {Math.abs(v)}
    </span>
  );
}

export function SampleTag() {
  return (
    <span className="sample">
      <Icon name="info" size="sm" />
      Sample data
    </span>
  );
}

export { cx };

