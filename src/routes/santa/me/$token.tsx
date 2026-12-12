import { createFileRoute } from "@tanstack/react-router";
import { SantaGuestPage } from "@/features/santa/GuestPages";

export const Route = createFileRoute("/santa/me/$token")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { nuevo?: 1 } =>
    s["nuevo"] === 1 || s["nuevo"] === "1" ? { nuevo: 1 } : {},
  head: () => ({
    meta: [
      { title: "Mi Amigo Secreto · JoyGather" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: GuestRoute,
});

function GuestRoute() {
  const { token } = Route.useParams();
  const { nuevo } = Route.useSearch();
  return <SantaGuestPage token={token} isNew={nuevo === 1} />;
}
