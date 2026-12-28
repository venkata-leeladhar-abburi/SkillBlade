import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Only the start page is public. Everything else is a player's, a judge's or an admin's own screen. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: SITE_URL, changeFrequency: "weekly", priority: 1 }];
}
