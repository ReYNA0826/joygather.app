import { createFileRoute } from "@tanstack/react-router";
import { TriviaHostPage } from "@/features/trivia/TriviaPages";

export const Route = createFileRoute("/app/trivia/$id")({
  head: () => ({ meta: [{ title: "Trivia · JoyGather" }, { name: "robots", content: "noindex" }] }),
  component: HostRoute,
});

function HostRoute() {
  const { id } = Route.useParams();
  return <TriviaHostPage id={id} />;
}
