import type { Metadata } from "next";
import { SEASON } from "@/lib/data";
import { LAUNCHED, SITE_URL } from "@/lib/site";
import { Gate } from "@/components/entry/Gate";

export const metadata: Metadata = {
  title: { absolute: "Skillblade: skill missions, duels and ranks for student builders" },
  description: "Timed UX/UI and full stack missions, scored by real judges. Win duels, join a tribe and earn a Rank Card that shows what you can build.",
  alternates: { canonical: "/" },
  robots: { index: LAUNCHED, follow: LAUNCHED },
};

const ABOUT = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${SITE_URL}/#org`, name: "Skillblade", url: SITE_URL, logo: `${SITE_URL}/brand/icon-512.png` },
    { "@type": "WebSite", name: "Skillblade", url: SITE_URL, publisher: { "@id": `${SITE_URL}/#org` } },
  ],
};

export default function Welcome() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ABOUT) }} />
      <Gate season={SEASON.name} />
    </>
  );
}
