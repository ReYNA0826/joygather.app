import { createFileRoute } from "@tanstack/react-router";
import { SantaGuestJoinPage } from "@/features/santa/GuestPages";

export const Route = createFileRoute("/santa/join/$code")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Amigo Secreto · JoyGather" },
      {
        name: "description",
        content: "Únete al Amigo Secreto solo con tu nombre, sin crear una cuenta.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: JoinRoute,
});

function JoinRoute() {
  return <SantaGuestJoinPage code={Route.useParams().code} />;
}
