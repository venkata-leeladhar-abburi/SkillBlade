"use client";

import type { ComponentPropsWithRef } from "react";
import MAP from "@/lib/img-map.json";

/** hash, full width, how many copies, then the width shown on a phone, a tablet and a desktop in vw */
type Entry = [string, number, number, number?, number?, number?];
const WIDTHS = [96, 240, 480, 800, 1200, 1600];

/**
 * Use this in place of <img>. Two reasons:
 * 1. The browser gets a list of sizes (made by scripts/images.mjs) and downloads the one that fits the screen.
 * 2. It is a client component on purpose. A plain <img> in a server component is preloaded for every page a
 *    visible link points to, so each page was also downloading the pictures of Home.
 */
export function Img({ src, sizes, alt = "", ...rest }: ComponentPropsWithRef<"img">) {
  const m = typeof src === "string" ? (MAP as unknown as Record<string, Entry>)[src] : undefined;
  if (!m) return <img src={src} alt={alt} {...rest} />;
  const [hash, full, n, phone, tablet, desk] = m;
  const set = [...WIDTHS.slice(0, n).map((w) => `/r/${hash}-${w}.webp ${w}w`), `${src} ${full}w`].join(", ");
  const w = Number(rest.width);
  // small icons say their size themselves; big pictures were measured on real screens (scripts/image-widths.json)
  const fit = sizes ?? (w && w <= 200 ? `${w}px` : phone ? `(max-width:540px) ${phone}vw, (max-width:1100px) ${tablet}vw, ${desk}vw` : "100vw");
  return <img {...rest} alt={alt} sizes={fit} srcSet={set} src={src} />;
}
