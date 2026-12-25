import { createFileRoute } from "@tanstack/react-router";
import { Queue } from "@/components/bee/Screens";

export const Route = createFileRoute("/queue")({
  head: () => ({
    meta: [
      { title: "Queue — BeeMusic" },
      { name: "description", content: "See what plays next, reorder songs and remove them from the queue." },
      { property: "og:title", content: "Queue — BeeMusic" },
      { property: "og:description", content: "See what plays next, reorder songs and remove them from the queue." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Queue,
});
