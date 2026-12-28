/**
 * Review tools for the team: the "Preview as" player/judge/admin switch and the mission card A/B switch.
 * Always on while developing. On a deployed site they are hidden, unless NEXT_PUBLIC_PREVIEW=1 is set there.
 */
export const PREVIEW = process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_PREVIEW === "1";
