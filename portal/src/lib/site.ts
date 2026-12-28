/**
 * The address of the live site. Vercel fills it in; set NEXT_PUBLIC_SITE_URL once there is a custom domain.
 * It is written into the pages when they are built. After renaming the site in Vercel, redeploy, or WhatsApp and
 * LinkedIn keep looking for the preview picture at the old address.
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:4320");

/** Launch switch for Google: set NEXT_PUBLIC_LAUNCHED=1 on Vercel and the start page may appear in search. */
export const LAUNCHED = process.env.NEXT_PUBLIC_LAUNCHED === "1";
