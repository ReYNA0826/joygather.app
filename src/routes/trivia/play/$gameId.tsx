import { createFileRoute } from "@tanstack/react-router";
import { TriviaPlayPage } from "@/features/trivia/TriviaPages";

export const Route = createFileRoute("/trivia/play/$gameId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Trivia · JoyGather" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: PlayRoute,
});

function PlayRoute() {
  const { gameId } = Route.useParams();
  return <TriviaPlayPage gameId={gameId} />;
}
