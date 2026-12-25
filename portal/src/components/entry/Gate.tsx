"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { cx } from "@/components/ui";
import { RANKS } from "@/lib/rank";
import { remember, useKnown } from "./player";
import { Logo, useStage } from "./Stage";

/** One door for everyone: new players go on to sign-up, returning players go Home. */
export function Gate({ season }: { season: string }) {
  const known = useKnown();
  const router = useRouter();
  const { show } = useStage();
  const [leaving, setLeaving] = useState(false);
  const rank = Math.max(0, RANKS.findIndex((r) => r.key === known?.rank));

  // new players see the Cloud Gate, returning players see the world of their own rank
  useEffect(() => {
    show({ kind: "one", at: known ? rank : 2 });
  }, [show, known, rank]);
  useEffect(() => {
    router.prefetch("/onboarding");
  }, [router]);

  // UI only: the real Google sign-in replaces this function
  function enter() {
    if (leaving) return;
    setLeaving(true);
    if (known) return router.push("/home");
    show({ kind: "all" });
    window.setTimeout(() => router.push("/onboarding"), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1150);
  }

  return (
    <main className={cx("en-panel", leaving && "leaving")}>
      <header className="en-head">
        <Logo />
      </header>
      <div className="en-body">
        {known ? (
          <>
            <h1>Welcome back, {known.tag}</h1>
            <p className="en-lead">Your {RANKS[rank].name} rank is waiting.</p>
          </>
        ) : (
          <>
            <h1>Prove what you can build</h1>
            <p className="en-lead">Timed missions, real judges, and one Rank Card that shows your skill.</p>
          </>
        )}
        <button type="button" className="en-google" onClick={enter} aria-busy={leaving}>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 0 1 9.77 24c0-1.6.27-3.14.76-4.59l-7.98-6.19A23.94 23.94 0 0 0 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
          Continue with Google
        </button>
        {known ? (
          <button type="button" className="en-link" onClick={() => remember(null)}>
            Not {known.tag}? Use another account
          </button>
        ) : (
          <p className="en-note">New here? The same button creates your player.</p>
        )}
      </div>
      {known ? null : <p className="en-foot">Played Seasons 1 to 4? Use the same email. Your XP and ZP carry into {season}.</p>}
    </main>
  );
}
