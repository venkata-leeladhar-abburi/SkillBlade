import { Img } from "@/components/Img";
import { cx } from "./ui";

/** Missions with a rendered picture (design-system/tools/missions/real.py). Others fall back to the arena gate poster. */
const RENDERED = new Set(["cafe-landing-design", "cafe-hero-card", "clinic-booking", "event-ticket", "fest-app", "menu-card", "cafe-landing-build", "table-booking", "order-tracker", "library-system"]);
/** Only these also have the wide banner framing. */
const WIDE = new Set(["cafe-landing-design"]);

/** The mission's picture, 3:2. With `banner`, screens wider than a phone get the wide framing. */
export function MissionArt({ id, banner, className }: { id: string; banner?: boolean; className?: string }) {
  if (!RENDERED.has(id)) return <Img src="/poster-art/arena-gate.webp" alt="" className={cx("msn-art", className)} decoding="async" />;
  return (
    <picture className={cx("msn-art", className)}>
      {banner && WIDE.has(id) ? <source media="(min-width:701px)" srcSet={`/mission-art/real/${id}-wide.webp`} /> : null}
      <Img src={`/mission-art/real/${id}-card.webp`} alt="" width={1440} height={960} loading={banner ? "eager" : "lazy"} fetchPriority={banner ? "high" : undefined} decoding="async" />
    </picture>
  );
}
