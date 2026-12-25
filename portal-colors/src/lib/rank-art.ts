/** Class art stands in for the portrait until the player adds an approved photo. */
export const RANK_ART: Record<string, string> = {
  challenger: "/poster-art/rank-challenger.webp",
  blader: "/poster-art/rank-blader.webp",
  rider: "/poster-art/rank-rider.webp",
  elite: "/poster-art/rank-elite.webp",
};

/** Wider crops of the same players for the profile hero. */
export const HERO_ART: Record<string, string> = { ...RANK_ART, blader: "/poster-art/hero-blader.webp", rider: "/poster-art/hero-rider.webp" };
