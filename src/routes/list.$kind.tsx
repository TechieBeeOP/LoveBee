import { createFileRoute } from "@tanstack/react-router";
import { ListScreen } from "@/components/bee/Screens";

export const Route = createFileRoute("/list/$kind")({
  head: () => ({
    meta: [
      { title: "Songs — BeeMusic" },
      { name: "description", content: "Song lists: all songs, favourites, most played, history and recently added." },
      { property: "og:title", content: "Songs — BeeMusic" },
      { property: "og:description", content: "Song lists: all songs, favourites, most played, history and recently added." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ListScreen,
});
