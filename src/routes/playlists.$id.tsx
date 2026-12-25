import { createFileRoute } from "@tanstack/react-router";
import { PlaylistScreen } from "@/components/bee/Screens";

export const Route = createFileRoute("/playlists/$id")({
  head: () => ({
    meta: [
      { title: "Playlist — BeeMusic" },
      { name: "description", content: "Play, shuffle and edit this playlist." },
      { property: "og:title", content: "Playlist — BeeMusic" },
      { property: "og:description", content: "Play, shuffle and edit this playlist." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlaylistScreen,
});
