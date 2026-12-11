import { createFileRoute, notFound } from "@tanstack/react-router";
import { DesignPage } from "@/features/design/DesignPage";

export const Route = createFileRoute("/design")({
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw notFound();
  },
  head: () => ({
    meta: [
      { title: "Design system · JoyGather" },
      { name: "description", content: "JoyGather design tokens and components (development only)." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Design system · JoyGather" },
      { property: "og:description", content: "JoyGather design tokens and components." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DesignPage,
});
