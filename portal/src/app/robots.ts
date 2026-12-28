import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Nothing is blocked here: WhatsApp and LinkedIn must be able to read a page to show its preview, and Google must
// be able to read the "noindex" tag. Which pages may appear in search is decided by that tag, in layout.tsx.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE_URL}/sitemap.xml` };
}
