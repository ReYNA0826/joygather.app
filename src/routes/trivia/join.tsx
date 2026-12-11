import { createFileRoute } from "@tanstack/react-router";
import { TriviaJoinPage } from "@/features/trivia/TriviaPages";

export const Route = createFileRoute("/trivia/join")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { code?: string } => (typeof s["code"] === "string" ? { code: s["code"] } : {}),
  head: () => ({
    meta: [
      { title: "Trivia · Unirme · JoyGather" },
      { name: "description", content: "Únete a una Trivia en vivo con el código del anfitrión. Sin cuenta." },
      { property: "og:title", content: "Trivia · JoyGather" },
      { property: "og:description", content: "Únete a una Trivia en vivo con el código del anfitrión. Sin cuenta." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: JoinRoute,
});

function JoinRoute() {
  const { code } = Route.useSearch();
  return <TriviaJoinPage initialCode={code ?? ""} />;
}
