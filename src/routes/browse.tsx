import { createFileRoute } from "@tanstack/react-router";
import { Browse } from "@/components/bee/Screens";

export const Route = createFileRoute("/browse")({
  head: () => ({
    meta: [
      { title: "Browse — LoveBee" },
      { name: "description", content: "Browse your music by genre, artist, album and folder." },
      { property: "og:title", content: "Browse — LoveBee" },
      { property: "og:description", content: "Browse your music by genre, artist, album and folder." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Browse,
});
