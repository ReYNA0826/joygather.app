import { createFileRoute } from "@tanstack/react-router";
import { PlansPage } from "@/features/billing/PlansPage";

export const Route = createFileRoute("/app/plans")({
  head: () => ({ meta: [{ title: "Planes · JoyGather" }, { name: "description", content: "Planes Gratis y Premium de JoyGather." }, { property: "og:title", content: "Planes · JoyGather" }, { property: "og:description", content: "Planes Gratis y Premium de JoyGather." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: PlansPage,
});
