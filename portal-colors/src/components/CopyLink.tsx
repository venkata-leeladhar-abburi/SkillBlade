"use client";

import { useState } from "react";

export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(`https://${url}`);
    } catch {
      /* clipboard blocked: the URL is still visible to copy by hand */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }
  return (
    <div className="flex items-stretch">
      <input className="inp !rounded-none num" readOnly value={url} aria-label="Rank Card link" onFocus={(e) => e.currentTarget.select()} />
      <button type="button" className="btn btn-sm !h-auto" onClick={copy}>
        <svg className="ic sm" aria-hidden="true">
          <use href={copied ? "#i-check" : "#i-copy"} />
        </svg>
        <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
      </button>
    </div>
  );
}
