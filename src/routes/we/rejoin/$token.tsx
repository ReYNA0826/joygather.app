import { createFileRoute } from "@tanstack/react-router";
import { RejoinPage } from "@/features/elephant/PlayerPages";

export const Route = createFileRoute("/we/rejoin/$token")({
  ssr: false,
  head: () => ({ meta: [{ title: "Recuperar mi plaza · Elefante Blanco · JoyGather" }, { name: "description", content: "Vuelve a tu plaza de Elefante Blanco sin crear una cuenta." }, { property: "og:title", content: "Recuperar mi plaza · JoyGather" }, { property: "og:description", content: "Regresa a tu partida sin cuenta." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" }] }),
  component: RejoinRoute,
});

function RejoinRoute() {
  const { token } = Route.useParams();
  return <RejoinPage token={token} />;
}
