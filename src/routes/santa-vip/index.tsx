import { createFileRoute } from "@tanstack/react-router";
import { SantaVipHome } from "@/features/santa-vip/SantaVipHome";

export const Route = createFileRoute("/santa-vip/")({
  component: Page,
});

function Page() {
  const { ownerId } = Route.useRouteContext();
  return <SantaVipHome userId={ownerId} />;
}
