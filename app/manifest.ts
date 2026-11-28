import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sollunga – tell your story once",
    short_name: "Sollunga",
    description: "Voice-first hospital visit in the patient's own language.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf7f1",
    theme_color: "#b45309",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
