import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "kiki ’27 — Yeni Yıl Evi",
    short_name: "kiki ’27",
    description: "31 Aralık 2026 → 2027. Aynı ekip, yeni ev, sabaha kadar.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0E0E0D",
    theme_color: "#0E0E0D",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
