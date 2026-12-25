import { createFileRoute } from "@tanstack/react-router";
import { GlassSettings } from "@/components/bee/Glass";

export const Route = createFileRoute("/glass")({
  head: () => ({
    meta: [
      { title: "Glass and blur — LoveBee" },
      { name: "description", content: "Glass effect, blur, tint, background, refraction and depth." },
    ],
  }),
  component: GlassSettings,
});
