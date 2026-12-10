import type { MetadataRoute } from "next";

/** Name and icons for "Add to Home screen" on Android; iOS reads app/apple-icon.png instead. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Courtly",
    short_name: "Courtly",
    description: "Find a Court, see who's there and what Pickup Game is on, and join.",
    start_url: "/",
    background_color: "#0a0a0a",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      // Full-bleed, the pin inside the safe zone, so Android can crop it to any shape.
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
