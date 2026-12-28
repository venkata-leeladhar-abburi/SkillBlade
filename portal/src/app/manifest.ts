import type { MetadataRoute } from "next";

/** Name, colours and icons when someone adds Skillblade to their phone's home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Skillblade",
    short_name: "Skillblade",
    description: "Timed missions, real judges, and one Rank Card that shows your skill.",
    start_url: "/home",
    display: "standalone",
    background_color: "#030504",
    theme_color: "#030504",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
