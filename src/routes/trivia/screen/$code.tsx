import { createFileRoute } from "@tanstack/react-router";
import { TriviaScreenPage } from "@/features/trivia/TriviaPages";

export const Route = createFileRoute("/trivia/screen/$code")({
  ssr: false,
  head: () => ({ meta: [{ title: "Trivia · Pantalla · JoyGather" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: ScreenRoute,
});

function ScreenRoute() {
  const { code } = Route.useParams();
  return <TriviaScreenPage code={code} />;
}
