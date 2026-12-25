import { createFileRoute } from "@tanstack/react-router";
import { GroupScreen } from "@/components/bee/Screens";

export const Route = createFileRoute("/group/$type/$name")({
  head: () => ({
    meta: [
      { title: "Collection — LoveBee" },
      { name: "description", content: "Songs grouped by artist, album, genre or folder." },
      { property: "og:title", content: "Collection — LoveBee" },
      { property: "og:description", content: "Songs grouped by artist, album, genre or folder." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GroupScreen,
});
