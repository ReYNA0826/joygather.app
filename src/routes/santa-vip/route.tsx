import { createFileRoute } from "@tanstack/react-router";
import { requireSantaVipWeb } from "@/features/santa-vip/guard";
import { SantaVipLayout } from "@/features/santa-vip/SantaVipLayout";

// Santa VIP: its own web area, outside the JoyGather app menu and never inside the store apps.
export const Route = createFileRoute("/santa-vip")({
  ssr: false,
  beforeLoad: ({ location }) => requireSantaVipWeb(location.href),
  head: () => ({
    meta: [{ title: "Santa VIP · JoyGather" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: SantaVipLayout,
});
