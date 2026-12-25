import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // the floating dev button covered the "Preview as" switch in the sidebar
  devIndicators: false,
  // these files carry a version in their address, so a browser may keep them
  headers: async () => [{ source: "/ascent/realms/:file*", has: [{ type: "query", key: "v" }], headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }],
};

export default nextConfig;
