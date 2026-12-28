"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Shown when a page breaks. Keeps the player in the app and gives a way on. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="mx-auto grid min-h-[70vh] max-w-xl content-center gap-4 p-6 text-center">
      <h1 className="h-sec">This page did not load</h1>
      <p>Nothing you saved is lost. Try again, or go back to Home.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" className="btn btn-main" onClick={reset}>Try again</button>
        <Link className="btn" href="/home">Go to Home</Link>
      </div>
      {error.digest ? <p className="num text-sm opacity-70">Error code {error.digest}</p> : null}
    </main>
  );
}
