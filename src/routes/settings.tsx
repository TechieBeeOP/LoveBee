import { createFileRoute } from "@tanstack/react-router";
import { SettingsScreen } from "@/components/bee/Screens";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — LoveBee" },
      { name: "description", content: "Choose a theme, dark mode, sleep timer and manage your LoveBee library." },
      { property: "og:title", content: "Settings — LoveBee" },
      { property: "og:description", content: "Choose a theme, dark mode, sleep timer and manage your LoveBee library." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsScreen,
});
