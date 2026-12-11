import { createFileRoute } from "@tanstack/react-router";
import { TriviaListPage } from "@/features/trivia/TriviaPages";

export const Route = createFileRoute("/app/trivia/")({
  head: () => ({ meta: [{ title: "Trivia · JoyGather" }, { name: "robots", content: "noindex" }] }),
  component: TriviaListPage,
});
