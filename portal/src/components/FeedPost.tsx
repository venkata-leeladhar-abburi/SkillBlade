"use client";

import Link from "next/link";
import { useState } from "react";
import type { FeedItem } from "@/lib/types";

/** Reactions from the MVP brief: Like, Support, Comment, Share. Local state only until the backend lands. */
export function FeedActions({ item }: { item: FeedItem }) {
  const [liked, setLiked] = useState(!!item.liked);
  const [support, setSupport] = useState(false);
  const [shared, setShared] = useState(false);
  return (
    <div className="acts">
      <button type="button" className="react" aria-pressed={liked} onClick={() => setLiked((v) => !v)}>
        <svg className="ic" aria-hidden="true">
          <use href="#i-heart" />
        </svg>
        <span className="num">{item.likes + (liked ? 1 : 0)}</span>
        <span className="sr">likes</span>
      </button>
      <button type="button" className="react" aria-pressed={support} onClick={() => setSupport((v) => !v)}>
        <svg className="ic" aria-hidden="true">
          <use href="#i-fire" />
        </svg>
        {support ? "Blades up" : "Support"}
      </button>
      <button type="button" className="react">
        <svg className="ic" aria-hidden="true">
          <use href="#i-comment" />
        </svg>
        <span className="num">{item.comments}</span>
        <span className="sr">comments</span>
      </button>
      <button type="button" className="react" aria-pressed={shared} onClick={() => setShared(true)}>
        <svg className="ic" aria-hidden="true">
          <use href={shared ? "#i-check" : "#i-share"} />
        </svg>
        {shared ? "Link copied" : "Share"}
      </button>
      {item.link ? (
        <Link href={item.link} className="react ml-auto">
          View
          <svg className="ic" aria-hidden="true">
            <use href="#i-arrow" />
          </svg>
        </Link>
      ) : null}
    </div>
  );
}
