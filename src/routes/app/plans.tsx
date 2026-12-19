import { createFileRoute, redirect } from "@tanstack/react-router";
import { PlansPage } from "@/features/billing/PlansPage";
import { isNativeApp } from "@/lib/platform";

export const Route = createFileRoute("/app/plans")({
  // The store apps ship without Plans for now: anyone who lands here inside the app goes home.
  beforeLoad: () => {
    if (isNativeApp()) throw redirect({ to: "/app", replace: true });
  },
  head: () => ({ meta: [{ title: "Planes · JoyGather" }, { name: "description", content: "Planes Gratis y Premium de JoyGather." }, { property: "og:title", content: "Planes · JoyGather" }, { property: "og:description", content: "Planes Gratis y Premium de JoyGather." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: PlansPage,
});
