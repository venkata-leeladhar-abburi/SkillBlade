import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SPRITE } from "@/lib/sprite";
import { LUX_INIT, THEME_INIT } from "@/lib/theme";
import "./globals.css";
import "./lux-map.css";
import "./lux.css";

export const metadata: Metadata = {
  title: { default: "Skillblade · The Global Arena for Builders", template: "%s · Skillblade" },
  description: "Play. Build. Compete. Prove. Missions, rated matches, tribes and a Rank Card that shows what you can actually do.",
  icons: { icon: "/brand/skillblade-z.png" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ECEBE3" },
    { media: "(prefers-color-scheme: dark)", color: "#030504" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="light" data-lux="a" suppressHydrationWarning>
      <head>
        {/* Runs while the HTML is parsed, before the first paint, so a saved dark theme never flashes light. */}
        <script id="sb-theme" dangerouslySetInnerHTML={{ __html: THEME_INIT + ";" + LUX_INIT }} />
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
