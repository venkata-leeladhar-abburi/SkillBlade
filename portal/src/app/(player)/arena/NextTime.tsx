"use client";

import { useEffect, useState } from "react";

const two = (n: number) => String(n).padStart(2, "0");

/** The start time as the big number of the poster, with the time left under it.
 *  The day word is the match's own, so it always agrees with Home and Notifications; after the start the line under it says so. */
export function NextTime({ day, hour, minute }: { day: string; hour: number; minute: number }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const iv = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(iv);
  }, []);

  let left: number | null = null;
  if (now !== null) {
    const at = new Date(now);
    at.setHours(hour, minute, 0, 0);
    left = Math.max(0, Math.floor((at.getTime() - now) / 1000));
  }
  const s = left ?? 0;

  return (
    <>
      <p className="nt-time">
        <span className="nt-day">{day}</span>
        <b>
          {hour % 12 || 12}:{two(minute)}
          <i>{hour < 12 ? "AM" : "PM"}</i>
        </b>
      </p>
      <p className="nt-left" role="timer" aria-live="off" data-wait={left === null ? "" : undefined}>
        {left === 0 ? (
          <span>The duel room is open</span>
        ) : (
          <>
            <span>Starts in</span> <b>{two(Math.floor(s / 3600))}</b>
            <span>h</span> <b>{two(Math.floor(s / 60) % 60)}</b>
            <span>min</span> <b>{two(s % 60)}</b>
            <span>s</span>
          </>
        )}
      </p>
    </>
  );
}
