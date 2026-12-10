import type { MetadataRoute } from "next";
import { site } from "@/config/site";

/** "Add to home screen" on clinic phones: app name, icons, light theme, shortcuts. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${site.name}: DR screening`,
    short_name: site.name,
    description: site.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#f6f8fa",
    theme_color: "#ffffff",
    categories: ["medical", "health"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "New screening", url: "/screen", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Review queue", url: "/review", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
