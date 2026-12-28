import { Img } from "@/components/Img";
import type { CSSProperties, ReactNode } from "react";
import "./pic.css";
import { cx } from "./ui";

/** Page hero: words on a dark panel at the left, the picture clear at the right. On phones the picture goes on top. Words never sit on the picture. */
export function PicHero({ img, at = "60% 50%", kicker, title, art, className, children }: { img?: string; at?: string; kicker?: ReactNode; title: ReactNode; /** Own artwork instead of one picture, such as two champions face to face. */ art?: ReactNode; className?: string; children?: ReactNode }) {
  return (
    <section className={cx("pic-hero on-dark", className)}>
      <div className="pic-hero-art" aria-hidden="true">
        {art ?? <Img src={img} alt="" style={{ objectPosition: at }} />}
      </div>
      <div className="pic-hero-in">
        {kicker ? <p className="pic-k">{kicker}</p> : null}
        <h2>{title}</h2>
        {children}
      </div>
    </section>
  );
}

/** Card with a clear picture on top and the words under it. `off` is for something still locked: the picture keeps its colour but is quieter. */
export function PicCard({ img, at = "50% 50%", ratio = "16/9", off, className, children }: { img: string; at?: string; ratio?: string; off?: boolean; className?: string; children: ReactNode }) {
  return (
    <article className={cx("pic-card", className)} data-off={off ? "" : undefined}>
      <div className="pic-card-art" style={{ aspectRatio: ratio } as CSSProperties}>
        <Img src={img} alt="" loading="lazy" style={{ objectPosition: at }} />
      </div>
      <div className="pic-card-in">{children}</div>
    </article>
  );
}
