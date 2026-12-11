import { createFileRoute } from "@tanstack/react-router";
import { SantaVipControlRoom } from "@/features/santa-vip/ControlRoomPage";

export const Route = createFileRoute("/app/santa-vip")({
  head: () => ({
    meta: [
      { title: "Santa VIP · Cuarto de control · JoyGather" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: SantaVipControlRoom,
});
