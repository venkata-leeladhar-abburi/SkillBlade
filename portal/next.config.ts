import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";
// Vercel shows its comment toolbar on preview links, so testers can leave notes on the page
const live = process.env.VERCEL_ENV === "preview" ? " https://vercel.live" : "";

const csp = [
  "default-src 'self'",
  // Next.js writes small inline scripts into static pages; the 3D files are unpacked with WebAssembly in a worker
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:${dev ? " 'unsafe-eval'" : ""}${live}`,
  "worker-src 'self' blob:",
  `style-src 'self' 'unsafe-inline'${live}`,
  `img-src 'self' data: blob:${live && `${live} https://vercel.com`}`,
  `font-src 'self'${live && `${live} https://assets.vercel.com`}`,
  "media-src 'self' blob:",
  `connect-src 'self' blob: data:${dev ? " ws:" : ""}${live && `${live} wss://ws-us3.pusher.com`}`,
  `frame-src 'self'${live}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const keep = (source: string, value: string) => ({ source, headers: [{ key: "Cache-Control", value }] });
const YEAR = "public, max-age=31536000, immutable";
// a changed picture reaches everyone within a day; until then pages open from the browser's own copy
const DAY = "public, max-age=86400, stale-while-revalidate=604800";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // the floating dev button covered the "Preview as" switch in the sidebar
  devIndicators: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: csp },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
      ],
    },
    ...(dev
      ? []
      : [
          ...["arena", "art", "ascent", "brand", "champions", "fonts", "formats", "kingdom", "leaderboard", "mission-art", "notifications", "orn", "poster-art", "rank", "results", "season", "settings", "tribes", "worlds"].map((d) => keep(`/${d}/:file*`, DAY)),
          // the name carries a hash of the picture, see scripts/images.mjs
          keep("/r/:file*", YEAR),
        ]),
    // these files carry a version in their address, so a browser may keep them
    { source: "/ascent/realms/:file*", has: [{ type: "query", key: "v" }], headers: [{ key: "Cache-Control", value: YEAR }] },
  ],
};

export default nextConfig;
