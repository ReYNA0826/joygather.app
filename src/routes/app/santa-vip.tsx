import { createFileRoute, redirect } from "@tanstack/react-router";

// Old address: Santa VIP moved to its own web area (/santa-vip), outside the app menu.
export const Route = createFileRoute("/app/santa-vip")({
  beforeLoad: () => {
    throw redirect({ to: "/santa-vip/control" });
  },
});
