import { createFileRoute } from "@tanstack/react-router";
import { Playlists } from "@/components/bee/Screens";

export const Route = createFileRoute("/playlists/")({
  head: () => ({
    meta: [
      { title: "Playlists — BeeMusic" },
      { name: "description", content: "Create, open and manage your playlists." },
      { property: "og:title", content: "Playlists — BeeMusic" },
      { property: "og:description", content: "Create, open and manage your playlists." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Playlists,
});
