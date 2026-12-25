import { createFileRoute } from "@tanstack/react-router";
import { Lyrics } from "@/components/bee/Lyrics";

export const Route = createFileRoute("/lyrics")({
  head: () => ({
    meta: [
      { title: "Lyrics — BeeMusic" },
      { name: "description", content: "Read, add and edit lyrics for the song that is playing." },
      { property: "og:title", content: "Lyrics — BeeMusic" },
      { property: "og:description", content: "Read, add and edit lyrics for the song that is playing." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Lyrics,
});
