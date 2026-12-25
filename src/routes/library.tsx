import { createFileRoute } from "@tanstack/react-router";
import { Library } from "@/components/bee/Screens";

export const Route = createFileRoute("/library")({
  head: () => ({
    meta: [
      { title: "Library — LoveBee" },
      { name: "description", content: "Your songs, favourites, playlists and the files you added." },
      { property: "og:title", content: "Library — LoveBee" },
      { property: "og:description", content: "Your songs, favourites, playlists and the files you added." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Library,
});
