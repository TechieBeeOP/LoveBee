import { createFileRoute } from "@tanstack/react-router";
import { Equalizer } from "@/components/bee/Equalizer";

export const Route = createFileRoute("/equalizer")({
  head: () => ({
    meta: [
      { title: "Equalizer — LoveBee" },
      { name: "description", content: "8-band equalizer with presets, bass boost and virtualizer." },
      { property: "og:title", content: "Equalizer — LoveBee" },
      { property: "og:description", content: "8-band equalizer with presets, bass boost and virtualizer." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Equalizer,
});
