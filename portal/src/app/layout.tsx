import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SITE_URL } from "@/lib/site";
import { SPRITE } from "@/lib/sprite";
import { THEME_INIT } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Skillblade · The Global Arena for Builders", template: "%s · Skillblade" },
  description: "Play. Build. Compete. Prove. Missions, rated matches, tribes and a Rank Card that shows what you can actually do.",
  metadataBase: new URL(SITE_URL),
  applicationName: "Skillblade",
  // the preview in WhatsApp, LinkedIn and X. The picture is app/opengraph-image.jpg, made from scripts/share/card.html
  openGraph: { type: "website", siteName: "Skillblade", locale: "en_IN" },
  twitter: { card: "summary_large_image" },
  // screens inside the app stay out of Google. The start page has its own rule in (entry)/page.tsx
  robots: { index: false, follow: false },
};

// "Starts in 4 days" and other dates are written into the page, so pages are rebuilt at most once an hour
export const revalidate = 3600;

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ECEBE3" },
    { media: "(prefers-color-scheme: dark)", color: "#030504" },
  ],
  colorScheme: "light dark",
  // lets the phone bar fill the strip under the home indicator; the shell keeps its content inside the safe area
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        {/* Runs while the HTML is parsed, before the first paint, so a saved dark theme never flashes light. */}
        <script id="sb-theme" dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
        <link rel="preload" href="/fonts/skillblade-edge.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/saira-extra-condensed-800-latin.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/saira-semi-condensed-700-latin.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/inter-latin.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body suppressHydrationWarning>
        <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: SPRITE }} />
        {children}
      </body>
    </html>
  );
}
