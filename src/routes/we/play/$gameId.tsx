import { createFileRoute } from "@tanstack/react-router";
import { PlayPage } from "@/features/elephant/PlayerPages";

export const Route = createFileRoute("/we/play/$gameId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Elefante Blanco · Jugador · JoyGather" }, { name: "description", content: "Participa en Elefante Blanco desde tu teléfono sin crear una cuenta." }, { property: "og:title", content: "Elefante Blanco · Jugador · JoyGather" }, { property: "og:description", content: "Participa en tu partida sin crear una cuenta." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: PlayRoute,
});

function PlayRoute() {
  const { gameId } = Route.useParams();
  return <PlayPage gameId={gameId} />;
}
