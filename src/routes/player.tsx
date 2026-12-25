import { createFileRoute } from "@tanstack/react-router";
import { Player } from "@/components/bee/Player";

export const Route = createFileRoute("/player")({
  head: () => ({
    meta: [
      { title: "Now Playing — BeeMusic" },
      { name: "description", content: "Full player with seek, volume, shuffle, repeat and quick actions." },
      { property: "og:title", content: "Now Playing — BeeMusic" },
      { property: "og:description", content: "Full player with seek, volume, shuffle, repeat and quick actions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Player,
});
