import type { ReactNode } from "react";

/** The black vertical tab from the "Mission card" poster: the word Mission and a big green number. */
export function MissionTab({ no }: { no: number }) {
  return (
    <span className="ms-tab">
      <span>Mission</span>
      <b>{String(no).padStart(2, "0")}</b>
    </span>
  );
}

/** Thin framed box with two cut corners, from the poster's Time limit and XP reward boxes. */
export function FrameBox({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="fb">
      <span className="fb-k">{label}</span>
      <b>{children}</b>
    </span>
  );
}
