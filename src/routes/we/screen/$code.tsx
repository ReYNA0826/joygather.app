import { createFileRoute } from "@tanstack/react-router";
import { ScreenPage } from "@/features/elephant/ScreenPage";

export const Route = createFileRoute("/we/screen/$code")({
  ssr: false,
  head: () => ({ meta: [{ title: "Elefante Blanco · Pantalla · JoyGather" }, { name: "description", content: "Pantalla de Elefante Blanco con regalos y resultados en vivo." }, { property: "og:title", content: "Elefante Blanco · Pantalla · JoyGather" }, { property: "og:description", content: "Regalos y resultados de la partida en vivo." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: ScreenRoute,
});

function ScreenRoute() {
  const { code } = Route.useParams();
  return <ScreenPage code={code} />;
}
