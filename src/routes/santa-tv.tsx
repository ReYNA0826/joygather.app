import { createFileRoute } from "@tanstack/react-router";
import { requireSantaVipWeb } from "@/features/santa-vip/guard";
import { SantaTvPage } from "@/features/santa-vip/SantaTvPage";

// The Santa VIP big screen. Web only (never in the store apps); same sign-in as the app;
// the data itself is admin-only (RLS).
export const Route = createFileRoute("/santa-tv")({
  ssr: false,
  beforeLoad: ({ location }) => requireSantaVipWeb(location.href),
  head: () => ({
    meta: [
      { title: "Pantalla de Santa · JoyGather" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Page,
});

function Page() {
  const { ownerId } = Route.useRouteContext();
  return <SantaTvPage ownerId={ownerId} />;
}
