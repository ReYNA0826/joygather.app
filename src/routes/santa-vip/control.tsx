import { createFileRoute } from "@tanstack/react-router";
import { SantaVipControlRoom } from "@/features/santa-vip/ControlRoomPage";

export const Route = createFileRoute("/santa-vip/control")({
  head: () => ({
    meta: [
      { title: "Santa VIP · Cuarto de control · JoyGather" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Page,
});

function Page() {
  const { ownerId } = Route.useRouteContext();
  return <SantaVipControlRoom userId={ownerId} />;
}
