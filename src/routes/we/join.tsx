import { createFileRoute } from "@tanstack/react-router";
import { JoinGamePage } from "@/features/elephant/PlayerPages";

export const Route = createFileRoute("/we/join")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { code?: string } => (typeof s["code"] === "string" ? { code: s["code"] } : {}),
  head: () => ({
    meta: [
      { title: "Elefante Blanco · Unirme · JoyGather" },
      { name: "description", content: "Únete a una partida de Elefante Blanco con el código del anfitrión. Sin cuenta." },
      { property: "og:title", content: "Elefante Blanco · JoyGather" },
      { property: "og:description", content: "Únete a una partida de Elefante Blanco con el código del anfitrión. Sin cuenta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: JoinRoute,
});

function JoinRoute() {
  const { code } = Route.useSearch();
  return <JoinGamePage initialCode={code ?? ""} />;
}
