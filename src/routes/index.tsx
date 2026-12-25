import { createFileRoute } from "@tanstack/react-router";
import { Home } from "@/components/bee/Home";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BeeMusic — Offline Music Player" },
      { name: "description", content: "Play your own songs offline with playlists, an 8-band equalizer, lyrics and five themes." },
      { property: "og:title", content: "BeeMusic — Offline Music Player" },
      { property: "og:description", content: "Play your own songs offline with playlists, an 8-band equalizer, lyrics and five themes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Home,
});
